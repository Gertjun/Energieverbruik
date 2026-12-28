// Echte browserupdate op dezelfde origin/scope, met een bestaande synthetische kluis.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';

import { chromium } from '@playwright/test';
import { csvMetKwartierstanden } from '../tools/prestatie-fixture.mjs';
assert.ok(process.argv[2], 'Vaste baseline-checkout vereist');
const candidate = process.cwd(), baseline = resolve(process.argv[2]);
const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css',
  '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png' };
const versie = async (map, veld) => (await readFile(resolve(map, 'js/config.js'), 'utf8')).match(new RegExp('\\b' + veld + ": '([^']+)'"))[1];
const [oud, nieuw] = await Promise.all([baseline, candidate].map(async map => ({ app: await versie(map, 'version'), core: await versie(map, 'coreVersion') })));
assert.notEqual(oud.app, nieuw.app, 'Baseline en kandidaat moeten van versie verschillen');
let root = baseline;
const server = createServer(async (req,res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  if (pathname === '/energie/test-install.html') {
    res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end('<!doctype html><title>Synthetische installatie</title>');
    return;
  }
  const path = pathname.startsWith('/energie/') ? pathname.slice('/energie/'.length) || 'index.html' : '';
  const type = mime[extname(path)];
  if (!type || !/^[a-zA-Z0-9._/-]+$/.test(path) || path.split('/').includes('..')) {
    res.writeHead(404).end(); return;
  }
  try {
    const bytes=await readFile(resolve(root,path));
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser, context;
try {
  const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser=await chromium.launch(executablePath?{executablePath}:{});
  const origin='http://127.0.0.1:'+server.address().port, scope=origin+'/energie/';
  context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'allow'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const oldCache='shell:/energie/:'+oud.app, newCache='shell:/energie/:'+nieuw.app, sibling='shell:/sibling/:9.9.9';
  const password='Synthetic upgrade password 42';
  const version=()=>page.locator('[data-app-version]').first().textContent();
  const awaitVersion=expected=>page.waitForFunction(v=>document.querySelector('[data-app-version]')?.textContent==='v'+v,expected);
  // Installatie apart stabiliseren; geen valse updatebanner bij eerste installatie.
  await page.goto(scope+'test-install.html');
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');});
  await page.waitForFunction(async()=>{
    const reg=await navigator.serviceWorker.getRegistration();
    return Boolean(reg?.active?.state==='activated' && navigator.serviceWorker.controller && !reg.installing && !reg.waiting);
  },null,{timeout:30000});
  await page.goto(scope);
  await awaitVersion(oud.app);
  await page.locator('#form-setup-new').waitFor();
  assert.equal(await page.locator('#update-banner').isVisible(),false);
  const setup=page.locator('#form-setup-new');
  await setup.locator('[name=password]').fill(password);
  await setup.locator('[name=confirm]').fill(password);
  await setup.locator('[type=submit]').click();
  const nav=naam=>page.getByRole('navigation',{name:'Schermen',exact:true}).getByRole('button',{name:naam,exact:true});
  const upload=async(name,csv)=>{
    await nav('Invoer').click();
    await page.locator('#bestand-inlezen').setInputFiles({name,mimeType:'text/csv',buffer:Buffer.from(csv)});
    await page.locator('.rapport-blok').getByText('Importrapport HomeWizard stroom',{exact:true}).waitFor();
  };
  await upload('synthetisch-oud.csv',csvMetKwartierstanden(3));
  const snapshot=async()=>page.evaluate(async()=>{
    const v=await import('/energie/js/core/vault.js');
    await v.flush();const d=v.getData();
    return {schema:d.schema,dagen:d.dagen,importen:d.importen};
  });
  const before=await snapshot();
  assert.equal(before.schema,5);assert.ok(before.dagen.length>=3);assert.equal(before.importen.length,1);
  assert.ok(before.dagen.some(d=>d.datum==='2020-01-01'));
  await page.evaluate(async name=>{
    const cache=await caches.open(name);
    await cache.put('/sibling/index.html',new Response('sibling-marker'));
  },sibling);
  assert.ok((await page.evaluate(()=>caches.keys())).includes(oldCache));
  await page.locator('#btn-lock').click();
  await page.locator('#form-unlock').waitFor();

  // Wissel alleen de geserveerde bron; origin, scope, browser en lokale kluis blijven.
  root=candidate;
  await page.evaluate(async()=>{
    const reg=await navigator.serviceWorker.getRegistration();
    await reg.update();
  });
  await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.getRegistration())?.waiting),null,{timeout:30000});
  await page.locator('#update-btn').waitFor({state:'visible'});
  assert.equal(await version(),'v'+oud.app);
  await page.locator('#update-btn').click();
  await awaitVersion(nieuw.app);
  await page.locator('#form-unlock').waitFor();
  await page.waitForFunction(async({oldCache,newCache,sibling})=>{
    const keys=await caches.keys();
    return !keys.includes(oldCache)&&keys.includes(newCache)&&keys.includes(sibling);
  },{oldCache,newCache,sibling},{timeout:30000});
  assert.equal(await page.evaluate(async name=>(await (await caches.open(name)).match('/sibling/index.html')).text(),sibling),'sibling-marker');
  const workerVersion=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{navigator.serviceWorker.removeEventListener('message',onMessage);reject(Error('Geen worker-versie'));},10000);
    function onMessage(e){if(e.data?.type==='VERSION'){clearTimeout(timeout);navigator.serviceWorker.removeEventListener('message',onMessage);resolve(e.data.version);}}
    navigator.serviceWorker.addEventListener('message',onMessage);
    navigator.serviceWorker.controller.postMessage({type:'GET_VERSION'});
  }));
  assert.equal(workerVersion,nieuw.app);
  const unlock=async()=>{
    await page.locator('#form-unlock [name=password]').fill(password);
    await page.locator('#form-unlock [type=submit]').click();
    await page.locator('#screen-app').waitFor();
  };
  await unlock();assert.deepEqual(await snapshot(),before);
  await page.locator('#btn-lock').click();await page.locator('#form-unlock').waitFor();

  await context.setOffline(true);
  await page.reload({waitUntil:'load'});
  await awaitVersion(nieuw.app);await unlock();
  assert.deepEqual(await snapshot(),before);
  // Een tweede, niet-overlappend HomeWizard-dagbestand offline importeren.
  const second=['time,import t1,import t2,export t1,export t2',...Array.from({length:25},(_,i)=>new Date(Date.UTC(2026,0,1,i)).toISOString().slice(0,19).replace('T',' ')+','+i+',0,0,0')].join('\n');
  await upload('synthetisch-nieuw.csv',second);
  const after=await snapshot();
  assert.equal(after.importen.length,2);
  assert.deepEqual(after.importen.find(x=>x.id===before.importen[0].id),before.importen[0]);
  for(const record of before.dagen)assert.deepEqual(after.dagen.find(x=>x.id===record.id),record);
  assert.ok(after.dagen.some(x=>x.datum==='2026-01-01'));
  await nav('Overzicht').click();
  await page.locator('.app-root .kpi').filter({has:page.getByText('Stroom afgenomen',{exact:true}).and(page.locator('.kpi-titel'))}).locator('.kpi-waarde').getByText('24,0 kWh',{exact:true}).waitFor();
  await page.locator('#btn-lock').click();await page.locator('#form-unlock').waitFor();
  await page.reload({waitUntil:'load'});await unlock();
  assert.deepEqual(await snapshot(),after);
  assert.deepEqual(errors,[]);
  console.log(`PASS Energie: ${oud.app}/Core${oud.core} → ${nieuw.app}/Core${nieuw.core}, updatebanner, echte worker/cache, bestaande kluis, sibling-cache en offline import/herstart`);
} finally {
  await context?.close();
  await browser?.close();
  await new Promise(r=>server.close(r));
}
