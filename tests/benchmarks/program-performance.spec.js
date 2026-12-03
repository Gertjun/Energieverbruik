import { test, expect } from '@playwright/test';
import { csvMetKwartierstanden } from '../../tools/prestatie-fixture.mjs';
import { performance } from 'node:perf_hooks';
const baseURL='http://127.0.0.1:4173';
const password='Synthetische wind molen haven 2026';
for(const dagen of [365,1826]){
test('WP5.17: vergelijk versleutelde import en periodestappen '+dagen+' dagen',async({browser},info)=>{
  const csv=Buffer.from(csvMetKwartierstanden(dagen)),samples={baseline:[],candidate:[]};
  const options=Object.fromEntries(['viewport','deviceScaleFactor','isMobile','hasTouch','userAgent','screen'].filter(k=>info.project.use[k]!==undefined).map(k=>[k,info.project.use[k]]));
  async function measure(variant,i){
    console.log('WP5.17 SAMPLE '+info.project.name+' '+dagen+' '+variant+' '+(i+1));
    const context=await browser.newContext({...options,baseURL,serviceWorkers:'block',timezoneId:'Europe/Amsterdam'});
    try{
      const page=await context.newPage(), requests=[], errors=[];
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{const u=new URL(r.url());requests.push(u.origin===baseURL?u.pathname.replace(/^\/.perf-baseline\//,'/'):u.origin+u.pathname)});
      await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
      let t=performance.now();
      await page.goto(variant==='baseline'?'/.perf-baseline/index.html':'/index.html',{waitUntil:'load'});
      const setup=page.locator('#form-setup-new');
      await expect(setup).toBeVisible();
      const startupMs=performance.now()-t;
      await setup.locator('[name="password"]').fill(password);
      await setup.locator('[name="confirm"]').fill(password);
      t=performance.now();
      await setup.getByRole('button',{name:'Kluis aanmaken',exact:true}).click();
      await expect(page.locator('#screen-app')).toBeVisible();
      const setupMs=performance.now()-t;
      const nav=naam=>page.getByRole('navigation',{name:'Schermen',exact:true}).getByRole('button',{name:naam,exact:true});
      await nav('Invoer').click();
      t=performance.now();
      await page.locator('#bestand-inlezen').setInputFiles({name:'synthetisch.csv',mimeType:'text/csv',buffer:csv});
      await expect(page.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom',{timeout:30000});
      const importMs=performance.now()-t;
      await nav('Overzicht').click();
      const root=page.locator('.app-root');
      const periode=root.getByRole('tablist',{name:'Periode',exact:true});
      await periode.getByRole('tab',{name:'Dag',exact:true}).click();
      const kpi=root.locator('.kpi').filter({has:page.getByText('Stroom afgenomen',{exact:true}).and(page.locator('.kpi-titel'))}).locator('.kpi-waarde');
      await expect(kpi).toHaveText('6,0 kWh');
      const terug=root.locator('.tijd-nav').getByRole('button',{name:'Vorige dag',exact:true});
      const vooruit=root.locator('.tijd-nav').getByRole('button',{name:'Volgende dag',exact:true});
      const periodMs=[];
      for(let j=0;j<13;j++){
        t=performance.now();
        await terug.click();
        await expect(kpi).toHaveText('6,0 kWh');
        await page.locator('.app-root').evaluate(el=>el.offsetHeight);
        const ms=performance.now()-t;
        await vooruit.click();
        await expect(kpi).toHaveText('6,0 kWh');
        if(j>=3)periodMs.push(ms);
      }
      await expect(vooruit).toBeDisabled();
      const nodes=await root.evaluate(el=>el.querySelectorAll('*').length);
      expect(errors).toEqual([]);
      const sorted=periodMs.slice().sort((a,b)=>a-b);
      return {startupMs,setupMs,importMs,periodMs:(sorted[4]+sorted[5])/2,periodSamples:periodMs,nodes,requests:requests.length,requestPaths:requests,external:requests.filter(u=>u.startsWith('http')).length,day:await kpi.textContent()};
    }finally{await context.close()}
  }
  for(let i=0;i<5;i++)for(const variant of i%2===0?['baseline','candidate']:['candidate','baseline'])samples[variant].push(await measure(variant,i));
  const summary={};
  for(const [variant,values] of Object.entries(samples)){
    summary[variant]={};
    for(const k of ['startupMs','setupMs','importMs','periodMs','nodes','requests','external']){
      const t=values.map(v=>v[k]).sort((a,b)=>a-b);summary[variant][k]={min:t[0],median:t[2],max:t[4]};
    }
  }
  const reviewRequired=Object.keys(summary.baseline).filter(k=>k.endsWith('Ms')?summary.candidate[k].median>1.1*summary.baseline[k].median:['requests','external'].includes(k)&&summary.candidate[k].median>summary.baseline[k].median);
  console.log('WP5.17 BROWSER '+JSON.stringify({profile:info.project.name,dagen,summary,reviewRequired}));
  await info.attach('performance-evidence',{body:JSON.stringify({dagen,summary,reviewRequired,samples},null,2),contentType:'application/json'});
});
}
