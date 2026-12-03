import { test, expect } from '@playwright/test';

test('WP5.2: synchronisatiedetails tonen echte mutatietijd, geen verzonnen bevestiging en behouden lokale kluis',async({page})=>{
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/');
  const setup=page.locator('#form-setup-new'),pw='Synthetische wind molen haven 2026';
  await setup.locator('[name=password]').fill(pw);
  await setup.locator('[name=confirm]').fill(pw);
  await setup.getByRole('button',{name:'Kluis aanmaken',exact:true}).click();
  await expect(page.locator('#screen-app')).toBeVisible();
  await page.getByRole('navigation',{name:'Schermen',exact:true}).getByRole('button',{name:'Invoer',exact:true}).click();
  const csv=['time,import t1,import t2,export t1,export t2',...Array.from({length:25},(_,i)=>new Date(Date.UTC(2026,0,1,i)).toISOString().slice(0,19).replace('T',' ')+','+i+',0,0,0')].join('\n');
  await page.locator('#bestand-inlezen').setInputFiles({name:'synthetisch.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await expect(page.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom');
  const before=await page.evaluate(async()=>{
    const v=await import('/js/core/vault.js'),m=await import('/js/energie/model.js');
    await v.flush();return {revision:v.getRevision(),mutation:new Date(m.getMutationTimestamp(v.getData())).toISOString(),data:v.getData()};
  });
  await page.locator('#btn-sync').click();
  const dialog=page.getByRole('dialog',{name:'Synchronisatie',exact:true});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Laatst bevestigd',{exact:true})).toBeVisible();
  await expect(dialog.locator('dd').first()).toHaveText('Onbekend');
  await expect(dialog.getByText('Laatste bekende gegevensmutatie',{exact:true})).toBeVisible();
  await expect(dialog.locator('dd').nth(1).locator('time')).toHaveAttribute('datetime',before.mutation);
  await expect(dialog.getByRole('button',{name:'Synchronisatie instellen',exact:true})).toBeVisible();
  await dialog.getByRole('button',{name:'Sluiten',exact:true}).click();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(async()=>{const v=await import('/js/core/vault.js');return {revision:v.getRevision(),data:v.getData()}})).toEqual({revision:before.revision,data:before.data});
});
