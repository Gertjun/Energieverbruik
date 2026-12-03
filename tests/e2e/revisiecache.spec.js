import {test,expect} from '@playwright/test';

test('WP5.17: periodes gebruiken actuele revisie na wijziging, lock en heropening',async({page})=>{
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/');
  const setup=page.locator('#form-setup-new'),pw='Synthetische wind molen haven 2026';
  await setup.locator('[name=password]').fill(pw);
  await setup.locator('[name=confirm]').fill(pw);
  await setup.getByRole('button',{name:'Kluis aanmaken',exact:true}).click();
  await expect(page.locator('#screen-app')).toBeVisible();
  const nav=name=>page.getByRole('navigation',{name:'Schermen',exact:true}).getByRole('button',{name,exact:true});
  await nav('Invoer').click();
  const csv=['time,import t1,import t2,export t1,export t2',...Array.from({length:49},(_,i)=>new Date(Date.UTC(2026,0,1,i)).toISOString().slice(0,19).replace('T',' ')+','+i+',0,0,0')].join('\n');
  await page.locator('#bestand-inlezen').setInputFiles({name:'synthetisch.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await expect(page.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom');
  await nav('Overzicht').click();
  const root=page.locator('.app-root');
  await root.getByRole('tab',{name:'Dag',exact:true}).click();
  const kpi=root.locator('.kpi').filter({has:page.getByText('Stroom afgenomen',{exact:true}).and(page.locator('.kpi-titel'))}).locator('.kpi-waarde');
  await expect(kpi).toHaveText('24,0 kWh');
  await root.getByRole('button',{name:'Vorige dag',exact:true}).click();
  await expect(kpi).toHaveText('24,0 kWh');
  await page.evaluate(async()=>{
    const v=await import('/js/core/vault.js'),m=await import('/js/energie/model.js');
    const d=v.getData();m.upsert(d.dagen,m.dagId('2026-01-01'),{afname:12,uurAfname:Array(24).fill(.5)});
    await v.setData(d);await v.flush();
  });
  // Een nieuwe render op dezelfde pagina moet een gewijzigde revisie zien.
  await root.getByRole('button',{name:'Volgende dag',exact:true}).click();
  await root.getByRole('button',{name:'Vorige dag',exact:true}).click();
  await expect(kpi).toHaveText('12,0 kWh');
  await page.locator('#btn-lock').click();
  await expect(page.locator('#screen-lock')).toBeVisible();
  await expect(root).toBeEmpty();
  const unlock=page.locator('#form-unlock');
  await unlock.locator('[name=password]').fill(pw);
  await unlock.locator('[type=submit]').click();
  await expect(page.locator('#screen-app')).toBeVisible();
  await nav('Overzicht').click();
  await root.getByRole('tab',{name:'Dag',exact:true}).click();
  // De periodetoestand mag behouden blijven; kies expliciet de eerste dag.
  const next=root.getByRole('button',{name:'Volgende dag',exact:true});
  if(await next.isEnabled())await next.click();
  await root.getByRole('button',{name:'Vorige dag',exact:true}).click();
  await expect(kpi).toHaveText('12,0 kWh');
});
