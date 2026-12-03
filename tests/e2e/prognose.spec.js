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
