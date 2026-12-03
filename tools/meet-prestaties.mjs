import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { leesHomeWizard } from '../js/energie/import-homewizard.js';
import { zetHomeWizard } from '../js/energie/importeren.js';
import { afgeleid, initialData } from '../js/energie/model.js';
import { reeks } from '../js/energie/analyse.js';

function csvMetKwartierstanden(dagen) {
  const regels = ['time,import t1,import t2,export t1,export t2'];
  const start = Date.UTC(2020, 0, 1);
  for (let kwartier = 0; kwartier <= dagen * 96; kwartier++) {
    const tijd = new Date(start + kwartier * 900_000).toISOString().slice(0, 19).replace('T', ' ');
    regels.push(`${tijd},${kwartier / 16},0,0,0`);
  }
  return regels.join('\n');
}

function meet(f) {
  const begin = performance.now();
  const waarde = f();
  return { waarde, ms: performance.now() - begin };
}

function meetGeschiedenis(dagen, csv) {
  const data = initialData();
  const csvLezen = meet(() => leesHomeWizard(csv));
  const verwerken = meet(() => zetHomeWizard(data, csvLezen.waarde, 'synthetisch.csv'));
  const opbouw = meet(() => afgeleid(data));
  const a = opbouw.waarde;
  const aggregatie = meet(() => reeks(a, 'afname', 'maand', a.eerste, a.laatste));

  assert.equal(csvLezen.waarde.ongeldig.aantal, 0);
  assert.equal(a.dagen.length, dagen);
  assert.equal(aggregatie.waarde.totaal.v, dagen * 6);
  return [csvLezen.ms, verwerken.ms, opbouw.ms, aggregatie.ms];
}

console.log(`Node ${process.version} · ${process.platform} ${process.arch}`);
for (const dagen of [365, 1826]) {
  const csv = csvMetKwartierstanden(dagen);
  meetGeschiedenis(dagen, csv);
  const metingen = Array.from({ length: 5 }, () => meetGeschiedenis(dagen, csv));
  const namen = ['CSV lezen', 'Import verwerken', 'Analyse opbouwen', 'Maandreeks berekenen'];
  console.log(`\n${dagen} dagen · ${dagen * 96 + 1} CSV-gegevensregels`);
  for (const [index, naam] of namen.entries()) {
    const tijden = metingen.map((meting) => meting[index]).sort((a, b) => a - b);
    console.log(`${naam}: ${tijden[2].toFixed(1)} ms mediaan, ${tijden.at(-1).toFixed(1)} ms maximum`);
  }
}
