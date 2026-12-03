import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { csvMetKwartierstanden } from './prestatie-fixture.mjs';

const baseline = process.argv[2];
if (!baseline) throw Error('Gebruik: node tools/meet-prestaties.mjs <exacte baseline-checkout>');
async function modules(root) {
  const load = path => import(pathToFileURL(resolve(root, 'js/energie', path)).href);
  const [hw, imp, model, analyse] = await Promise.all(['import-homewizard.js','importeren.js','model.js','analyse.js'].map(load));
  return { leesHomeWizard: hw.leesHomeWizard, zetHomeWizard: imp.zetHomeWizard, afgeleid: model.afgeleid, initialData: model.initialData, reeks: analyse.reeks };
}
const varianten = { baseline: await modules(baseline), candidate: await modules('.') };
function meet(f) {
  const begin = performance.now(), waarde = f();
  return { waarde, ms: performance.now() - begin };
}
function meetGeschiedenis(m, dagen, csv) {
  const data = m.initialData();
  const csvLezen = meet(() => m.leesHomeWizard(csv));
  const verwerken = meet(() => m.zetHomeWizard(data, csvLezen.waarde, 'synthetisch.csv'));
  const opbouw = meet(() => m.afgeleid(data)), a = opbouw.waarde;
  const aggregatie = meet(() => m.reeks(a, 'afname', 'maand', a.eerste, a.laatste));
  assert.equal(csvLezen.waarde.ongeldig.aantal, 0);
  assert.equal(a.dagen.length, dagen);
  assert.equal(aggregatie.waarde.totaal.v, dagen * 6);
  // Identieke relevante bron-, dag- en maandwaarden; geen vergelijking van
  // willekeurige import-ID's of administratieve tijdstempels.
  const dagwaarden = xs => xs.map(d => ({datum:d.datum,afname:d.afname,terug:d.terug,uurAfname:d.uurAfname,uurTerug:d.uurTerug,bron:d.bron}));
  const output = {import:dagwaarden(csvLezen.waarde.dagen),stored:dagwaarden(data.dagen),
    eerste:a.eerste,laatste:a.laatste,maand:aggregatie.waarde.vakjes.map(v=>({van:v.van,tot:v.tot,v:v.v,n:v.n})),totaal:aggregatie.waarde.totaal.v};
  const digest = createHash('sha256').update(JSON.stringify(output)).digest('hex');
  return {csvMs:csvLezen.ms,importMs:verwerken.ms,analyseMs:opbouw.ms,maandMs:aggregatie.ms,digest};
}
const results = [];
console.log(`Node ${process.version} · ${process.platform} ${process.arch}`);
for (const dagen of [365,1826]) {
  const csv=csvMetKwartierstanden(dagen), samples={baseline:[],candidate:[]};
  for (const m of Object.values(varianten)) meetGeschiedenis(m,dagen,csv);
  for (let i=0;i<5;i++) for (const key of i%2===0?['baseline','candidate']:['candidate','baseline']) samples[key].push(meetGeschiedenis(varianten[key],dagen,csv));
  const digest=samples.baseline[0].digest;
  for (const sample of [...samples.baseline,...samples.candidate]) assert.equal(sample.digest,digest,'Dagwaarden/uurverdeling/bronprioriteit/maandreeks wijken af');
  const summary={};
  for (const [key,values] of Object.entries(samples)) {
    summary[key]={};
    for (const metric of ['csvMs','importMs','analyseMs','maandMs']) {
      const t=values.map(v=>v[metric]).sort((a,b)=>a-b);
      summary[key][metric]={min:t[0],median:t[2],max:t[4]};
    }
  }
  const reviewRequired=Object.keys(summary.baseline).filter(k=>summary.candidate[k].median>1.1*summary.baseline[k].median);
  const result={dagen,regels:dagen*96+1,digest,summary,reviewRequired,samples};
  results.push(result);
  console.log('WP5.17 NODE '+JSON.stringify({...result,samples:undefined}));
}
writeFileSync('performance-node.json',JSON.stringify(results,null,2));
