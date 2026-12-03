import { test, expect } from '@playwright/test';

test('batterijscenario toont fysieke resultaten zonder fictieve besparing of terugverdientijd', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { afgeleid } = await import('/js/energie/model.js');
    const { WATALS_SOORTEN, WATALS_STANDAARD } = await import('/js/energie/analyse-watals-soorten.js');
    const uurAfname = Array(24).fill(0); uurAfname[18] = 4;
    const uurTerug = Array(24).fill(0); uurTerug[12] = 4;
    const data = afgeleid({ dagen: [{ id: 'synthetisch', datum: '2026-01-01', afname: 4, terug: 4, uurAfname, uurTerug }], contracten: [], weer: [], maanden: [], zon: [], uitgesloten: [] });
    const host = document.createElement('section'); host.id = 'test-scenario';
    host.append(WATALS_SOORTEN.find(s => s.key === 'batterij').resultaat(data, WATALS_STANDAARD, '2026-01-01', '2026-01-02'));
    document.body.prepend(host);
  });
  const host = page.locator('#test-scenario');
  await expect(host).toContainText('1 van 2 dagen bruikbaar');
  await expect(host).toContainText('geen volledig periodetotaal');
  await expect(host).toContainText('1 zonder contract');
  await expect(host.locator('.kpi').filter({ has: page.locator('.kpi-titel').filter({ hasText: /^Met saldering \(nu\)$/ }) }).locator('.kpi-waarde')).toHaveText('–');
  await expect(host.locator('.kpi').filter({ has: page.locator('.kpi-titel').filter({ hasText: /^Vanaf 2027$/ }) }).locator('.kpi-waarde')).toHaveText('–');
  await expect(host.locator('.kpi').filter({ has: page.locator('.kpi-titel').filter({ hasText: /^Terugverdientijd$/ }) }).locator('.kpi-waarde')).toHaveText('–');
  await expect(host.locator('.kpi').filter({ has: page.locator('.kpi-titel').filter({ hasText: /^Uit de batterij gebruikt$/ }) }).locator('.kpi-waarde')).toHaveText(/2 kWh/);
});

test('dynamisch scenario toont dekking en kosten alleen voor volledig geprijsde dagen', async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto('/');
  await page.evaluate(async () => {
    const { APP } = await import('/js/config.js');
    const { afgeleid } = await import('/js/energie/model.js');
    const { WATALS_SOORTEN, WATALS_STANDAARD } = await import('/js/energie/analyse-watals-soorten.js');
    const dagen = ['2026-01-01', '2026-01-02'].map(datum => {
      const uurAfname = Array(24).fill(0); uurAfname[18] = 3;
      const uurTerug = Array(24).fill(0); uurTerug[12] = 2;
      return { id: datum, datum, afname: 3, terug: 2, uurAfname, uurTerug };
    });
    const uren = Object.fromEntries(Array.from({ length: 24 }, (_, i) => ['2026-01-01T' + String(i).padStart(2, '0'), i === 12 ? -0.2 : 0.1]));
    localStorage.setItem(APP.storagePrefix + ':beursprijzen', JSON.stringify({ uren, klaar: ['2026-01'] }));
    const data = afgeleid({ dagen, contracten: [{ id: 'c', van: '2026-01-01', stroomEb: 0.1, stroomLevering: { winterNormaal: 0.2, winterDalDag: 0.2, winterDalNacht: 0.2 }, terug: { regeling: 'perKwh', vergoeding: 0.05, kostenPerKwh: 0 } }], weer: [], maanden: [], zon: [], uitgesloten: [] });
    const host = document.createElement('section'); host.id = 'test-dynamisch';
    host.append(WATALS_SOORTEN.find(s => s.key === 'dynamisch').resultaat(data, WATALS_STANDAARD, '2026-01-01', '2026-01-02')); document.body.prepend(host);
  });
  const host = page.locator('#test-dynamisch');
  await expect(host).toContainText('1 van 2 dagen bruikbaar');
  await expect(host).toContainText('1 zonder volledige beursprijzen');
  await expect(host.getByRole('rowheader', { name: 'Bruikbare dagen', exact: true })).toBeVisible();
  const waarde = (titel) => host.locator('.kpi').filter({ has: page.getByText(titel, { exact: true }).and(page.locator('.kpi-titel')) }).locator('.kpi-waarde');
  await expect(waarde('Je eigen contract')).toHaveText(/0,80/);
  await expect(waarde('Dynamisch')).toHaveText(/1,18/);
  await expect(waarde('Teruggeleverd bij negatieve prijs')).toHaveText('2 kWh');
});

test('warmtepomp toont gedeeltelijke dekking zonder jaarraming of terugverdientijd', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { afgeleid } = await import('/js/energie/model.js');
    const { WATALS_SOORTEN, WATALS_STANDAARD } = await import('/js/energie/analyse-watals-soorten.js');
    const dagen = [], weer = [];
    for (let i = 1; i <= 20; i++) {
      const datum = '2025-12-' + String(i).padStart(2, '0'), tgem = i - 5;
      dagen.push({ id: datum, datum, gas: 1 + 0.2 * Math.max(0, 12 - tgem) }); weer.push({ id: datum, datum, tgem });
    }
    dagen.push({ id: '2026-01-01', datum: '2026-01-01', gas: 5 }, { id: '2026-01-02', datum: '2026-01-02', gas: 4 });
    weer.push({ id: '2026-01-01', datum: '2026-01-01', tgem: 0 });
    const data = afgeleid({ dagen, weer, contracten: [{ id: 'c', van: '2025-01-01', stroomEb: 0.3, gasLevering: 1.5 }], maanden: [], zon: [], uitgesloten: [] });
    const host = document.createElement('section'); host.id = 'test-warmtepomp';
    host.append(WATALS_SOORTEN.find(s => s.key === 'warmtepomp').resultaat(data, WATALS_STANDAARD, '2026-01-01', '2026-01-02')); document.body.prepend(host);
  });
  const host = page.locator('#test-warmtepomp');
  await expect(host).toContainText('1 van 2 dagen bruikbaar');
  await expect(host).toContainText('1 zonder temperatuur');
  await expect(host).toContainText('geen jaarraming');
  await expect(host.getByRole('rowheader', { name: 'Bruikbare dagen', exact: true })).toBeVisible();
  const waarde = (titel) => host.locator('.kpi').filter({ has: page.getByText(titel, { exact: true }).and(page.locator('.kpi-titel')) }).locator('.kpi-waarde');
  await expect(waarde('Terugverdientijd')).toHaveText('–');
  await expect(waarde('Extra stroom')).not.toHaveText('–');
});
