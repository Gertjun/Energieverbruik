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
