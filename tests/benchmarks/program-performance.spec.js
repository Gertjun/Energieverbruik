import { test, expect } from '@playwright/test';
import { csvMetKwartierstanden } from '../../tools/prestatie-fixture.mjs';
import { performance } from 'node:perf_hooks';
const baseURL='http://127.0.0.1:4173';
const password='Synthetische wind molen haven 2026';
for(const dagen of [365,1826]){
test('WP5.17: vergelijk versleutelde import en periodestappen '+dagen+' dagen',async({browser},info)=>{
  // Allow the complete five paired runs on slower WebKit CI runners.
  if(info.project.name==='telefoon' && dagen===1826) test.setTimeout(300000);
  const csv=Buffer.from(csvMetKwartierstanden(dagen)),samples={baseline:[],candidate:[]};
  const options=Object.fromEntries(['viewport','deviceScaleFactor','isMobile','hasTouch','userAgent','screen'].filter(k=>info.project.use[k]!==undefined).map(k=>[k,info.project.use[k]]));
  async function measure(variant,i){
    console.log('WP5.17 SAMPLE '+info.project.name+' '+dagen+' '+variant+' '+(i+1));
    const context=await browser.newContext({...options,baseURL,serviceWorkers:'block',timezoneId:'Europe/Amsterdam'});
    let primaryError;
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
      const titel=root.locator('.tijd-nav h2');
      const eindTitel=await titel.textContent();
      const periodMs=[];
      for(let j=0;j<13;j++){
        t=performance.now();
        await terug.click();
        await expect(kpi).toHaveText('6,0 kWh');
        await page.locator('.app-root').evaluate(el=>el.offsetHeight);
        const ms=performance.now()-t;
        // De KPI is op iedere synthetische dag gelijk; bewijs daarom ook
        // expliciet dat werkelijk naar de vorige dag is genavigeerd.
        await expect(titel).not.toHaveText(eindTitel);
        await expect(vooruit).toBeEnabled();
        await vooruit.click();
        await expect(kpi).toHaveText('6,0 kWh');
        await expect(titel).toHaveText(eindTitel);
        if(j>=3)periodMs.push(ms);
      }
      await expect(vooruit).toBeDisabled();
      // Apart diagnostisch pad, na de oorspronkelijke gebruikersmeting.
      // Directe DOM-klik gebruikt de echte app-handler, maar zonder
      // Playwright actionability/scroll/IPC. Meet synchrone handler en
      // geforceerde layout afzonderlijk; geen vervanging van periodMs.
      const diagnostic=await root.evaluate(async el=>{
        const vault=await import(new URL('js/core/vault.js',location.href).href);
        await vault.flush();
        const revisionBefore=vault.getRevision();
        const startTitle=el.querySelector('.tijd-nav h2').textContent;
        const readKpi=()=>[...el.querySelectorAll('.kpi')].find(x=>x.querySelector('.kpi-titel')?.textContent==='Stroom afgenomen')?.querySelector('.kpi-waarde')?.textContent;
        const readTitle=()=>el.querySelector('.tijd-nav h2').textContent;
        const records=[];
        for(let j=0;j<13;j++){
          const back=el.querySelector('.tijd-nav button[aria-label="Vorige dag"]');
          if(!back||back.disabled)throw Error('Vorige dag niet beschikbaar');
          const start=performance.now();
          back.click();
          const rendered=performance.now();
          void el.offsetHeight;
          const laidOut=performance.now();
          const previousTitle=readTitle();
          const next=el.querySelector('.tijd-nav button[aria-label="Volgende dag"]');
          if(previousTitle===startTitle||readKpi()!=='6,0 kWh'||!next||next.disabled)throw Error('Dagstap niet equivalent');
          next.click();
          void el.offsetHeight;
          if(readTitle()!==startTitle||readKpi()!=='6,0 kWh')throw Error('Dagreset niet equivalent');
          if(j>=3)records.push({handlerMs:rendered-start,layoutMs:laidOut-rendered,directMs:laidOut-start,previousTitle});
        }
        if(vault.getRevision()!==revisionBefore)throw Error('Presentatieactie muteert kluis');
        const median=key=>{const a=records.map(x=>x[key]).sort((a,b)=>a-b);return(a[4]+a[5])/2};
        return {handlerMs:median('handlerMs'),layoutMs:median('layoutMs'),directMs:median('directMs'),records,revisionBefore,startTitle};
      });
      await expect(titel).toHaveText(eindTitel);
      await expect(vooruit).toBeDisabled();
      const nodes=await root.evaluate(el=>el.querySelectorAll('*').length);
      expect(errors).toEqual([]);
      const sorted=periodMs.slice().sort((a,b)=>a-b);
      return {startupMs,setupMs,importMs,periodMs:(sorted[4]+sorted[5])/2,periodSamples:periodMs,handlerMs:diagnostic.handlerMs,layoutMs:diagnostic.layoutMs,directMs:diagnostic.directMs,diagnostic,nodes,requests:requests.length,requestPaths:requests,external:requests.filter(u=>u.startsWith('http')).length,day:await kpi.textContent()};
    }catch(error){primaryError=error;throw error}
    finally{
      try{await context.close()}catch(error){
        if(!primaryError)throw error;
        console.warn('WP5.17 cleanup after measurement failure:',error.message);
      }
    }
  }
  for(let i=0;i<5;i++)for(const variant of i%2===0?['baseline','candidate']:['candidate','baseline'])samples[variant].push(await measure(variant,i));
  const summary={};
  for(const [variant,values] of Object.entries(samples)){
    summary[variant]={};
    for(const k of ['startupMs','setupMs','importMs','periodMs','handlerMs','layoutMs','directMs','nodes','requests','external']){
      const t=values.map(v=>v[k]).sort((a,b)=>a-b);summary[variant][k]={min:t[0],median:t[2],max:t[4]};
    }
  }
  const reviewRequired=Object.keys(summary.baseline).filter(k=>k.endsWith('Ms')?summary.candidate[k].median>1.1*summary.baseline[k].median:['requests','external'].includes(k)&&summary.candidate[k].median>summary.baseline[k].median);
  console.log('WP5.17 BROWSER '+JSON.stringify({profile:info.project.name,dagen,summary,reviewRequired}));
  await info.attach('performance-evidence',{body:JSON.stringify({dagen,summary,reviewRequired,samples},null,2),contentType:'application/json'});
});
}
