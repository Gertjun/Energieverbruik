import { test, expect } from '@playwright/test';

test('jaarprognose toont geen fictieve gaskosten of afrekening bij ontbrekende gasreferentie', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { afgeleid } = await import('/js/energie/model.js');
    const { SOORTEN } = await import('/js/energie/analyse-soorten.js');
    const a = afgeleid({ dagen: [{ datum: '2026-01-01', afname: 0, terug: 0 }], contracten: [{ van: '2026-01-01', tot: '', stroomEb: 0.2 }], weer: [], maanden: [{ maand: '2026-01', termijn: 10000 }], zon: [], uitgesloten: [] });
    const host = document.createElement('section'); host.id = 'test-prognose';
    host.append(SOORTEN.find((s) => s.key === 'prognose').resultaat(a));
    document.body.prepend(host);
  });
  const p = page.locator('#test-prognose');
  await expect(p).toContainText('Ontbrekende dagwaarden: stroom 0, teruglevering 0, gas 365');
  await expect(p.locator('.kpi').filter({ has: page.getByText('Gas', { exact: true }) }).locator('.kpi-waarde')).toHaveText('–');
  await expect(p.locator('.kpi').filter({ has: page.getByText('Stroom afgenomen', { exact: true }) }).locator('.kpi-waarde')).toHaveText('0 kWh');
  await expect(p).toContainText('Kostengrafiek niet beschikbaar');
  await expect(p.getByText('Verwacht terug', { exact: true })).toHaveCount(0);
  await expect(p.getByText('Verwacht bijbetalen', { exact: true })).toHaveCount(0);
});

test('gasprognose bewaart dagdetail maar toont geen volledig totaal bij ontbrekend weer', async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto('/');
  await page.evaluate(async () => {
    const { APP } = await import('/js/config.js');
    const { today } = await import('/js/core/dom.js');
    const { addDays } = await import('/js/energie/tijd.js');
    const { afgeleid } = await import('/js/energie/model.js');
    const { gasPrognoseSoort } = await import('/js/energie/analyse-gasprognose.js');
    const nu = today(), dagen = [], weer = [];
    for (let i = 21; i >= 1; i--) {
      const datum = addDays(nu, -i), tgem = i % 12;
      dagen.push({ id: datum, datum, gas: 1 + 0.2 * (18 - tgem) }); weer.push({ id: datum, datum, tgem });
    }
    const plek = '51.44,5.48';
    localStorage.setItem(APP.storagePrefix + ':weervoorspelling', JSON.stringify({ opgehaald: Date.now(), plek, t: { [nu]: 5 } }));
    localStorage.setItem(APP.storagePrefix + ':normaaltemperatuur', JSON.stringify({ jaar: nu.slice(0,4), plek, t: {} }));
    const data = afgeleid({ dagen, weer, contracten: [{ id: 'c', van: addDays(nu, -30), gasLevering: 1 }], maanden: [], zon: [], uitgesloten: [] });
    const host = document.createElement('section'); host.id = 'test-gasprognose';
    host.append(gasPrognoseSoort.resultaat(data, { gpHorizon: '7' })); document.body.prepend(host);
  });
  const host = page.locator('#test-gasprognose');
  await expect(host).toContainText('Ontbrekende dagen: 6');
  const waarde = titel => host.locator('.kpi').filter({ has: page.getByText(titel, { exact: true }).and(page.locator('.kpi-titel')) }).locator('.kpi-waarde');
  await expect(waarde('Verwacht')).toHaveText('–');
  await expect(waarde('Gaskosten (variabel)')).toHaveText('–');
  const rijen = host.locator('tbody tr');
  await expect(rijen).toHaveCount(8);
  await expect(rijen.nth(1).locator('td').last()).not.toHaveText('–');
  await expect(rijen.nth(2).locator('td').last()).toHaveText('–');
});
