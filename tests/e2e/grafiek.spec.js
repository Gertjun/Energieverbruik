import { test, expect } from '@playwright/test';

test('alle zes grafiektypen delen één toetsenbordstop en behouden aanwijzen', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { staafGrafiek, stapelGrafiek, zonGrafiek, heatmap, puntenGrafiek, lijnenGrafiek } = await import('/js/energie/grafiek.js');
    const fmt = String; const labels = ['Eerste', 'Tweede', 'Derde'];
    const host = document.createElement('section'); host.id = 'test-grafieken';
    host.append(
      staafGrafiek({ labels, waarden: [0, null, 3], fmt }),
      stapelGrafiek({ labels, delen: [{ naam: 'Gas', soort: 'gas', waarden: [1, 2, 3] }], fmt }),
      zonGrafiek({ labels, korteLabels: labels, reeksen: [{ naam: '2026', kleur: 0, waarden: [{ zon: 1 }, null, { zon: 3 }] }], fmtKwh: fmt, fmtPct: fmt, fmtAs: fmt }),
      heatmap({ rijen: [{ label: 'Eerste', kort: 'E', waarden: Array(24).fill(0) }, { label: 'Tweede', kort: 'T', waarden: null }, { label: 'Derde', kort: 'D', waarden: Array(24).fill(3) }], fmt }),
      puntenGrafiek({ punten: [{ label: 'Eerste', x: 1, y: 1 }, { label: 'Tweede', x: 2, y: 2 }, { label: 'Derde', x: 3, y: 3 }], fmtX: fmt, fmtY: fmt, naamX: 'X', naamY: 'Y' }),
      lijnenGrafiek({ reeksen: [{ naam: '2026', kleur: 0, waarden: Array.from({ length: 366 }, (_, i) => i === 1 ? null : i) }], fmt, xLabel: (i) => 'Dag ' + i }),
    ); document.body.prepend(host);
  });
  await page.setViewportSize({ width: 320, height: 700 });
  const grafieken = page.locator('#test-grafieken .grafiek-bedienbaar');
  await expect(grafieken).toHaveCount(6);
  await expect(page.locator('#test-grafieken [tabindex="0"]')).toHaveCount(6);
  const staaf = grafieken.nth(0);
  await staaf.focus();
  await expect(staaf).toBeFocused();
  await expect(staaf.locator('.grafiek-info')).toContainText('Eerste: 0');
  await page.keyboard.press('ArrowRight');
  await expect(staaf.locator('.grafiek-info')).toContainText('Tweede: geen gegevens');
  await page.keyboard.press('End');
  await expect(staaf.locator('.grafiek-info')).toContainText('Derde: 3');
  await staaf.locator('.g-hit').first().dispatchEvent('click');
  await page.keyboard.press('ArrowRight');
  await expect(staaf.locator('.grafiek-info')).toContainText('Tweede: geen gegevens');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Grafiek vergroten: Deze periode', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(grafieken.nth(1)).toBeFocused();
  for (const i of [1, 2, 4]) {
    const g = grafieken.nth(i); await g.focus(); await page.keyboard.press('End');
    await expect(g.locator('.grafiek-info')).toContainText('Derde');
  }
  const hm = grafieken.nth(3); await hm.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
  await expect(hm.locator('.grafiek-info')).toContainText('Tweede, 01:00–02:00: geen gegevens');
  await page.keyboard.press('ArrowDown'); await expect(hm.locator('.grafiek-info')).toContainText('Derde, 01:00–02:00: 3');
  const lijn = grafieken.nth(5); await lijn.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
  await expect(lijn.locator('.grafiek-info')).toContainText('Dag 1: 2026 –');
  await expect(lijn.locator('.g-kruis')).toHaveAttribute('visibility', 'visible');
  await page.keyboard.press('End'); await expect(lijn.locator('.grafiek-info')).toContainText('Dag 365');
  const knoppen = page.locator('#test-grafieken button[aria-haspopup="dialog"]');
  await expect(knoppen).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await knoppen.nth(i).click();
    const dialog = page.locator('#test-grafieken dialog[open]');
    await expect(dialog).toBeVisible();
    const vergroot = dialog.locator('.grafiek-bedienbaar');
    await expect(vergroot).toHaveCount(1);
    await vergroot.focus();
    await page.keyboard.press('End');
    const laatste = await vergroot.locator('.grafiek-info').textContent();
    await dialog.getByRole('button', { name: 'Sluiten', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await grafieken.nth(i).focus();
    await page.keyboard.press('End');
    await expect(grafieken.nth(i).locator('.grafiek-info')).toHaveText(laatste);
  }
});
