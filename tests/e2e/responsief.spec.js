import { test, expect } from '@playwright/test';

test('ontgrendeld Overzicht en Analyse behouden bediening op smalle en brede schermen', async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const setup = page.locator('#form-setup-new');
  await setup.locator('[name="password"]').fill('Synthetische wind molen haven 2026');
  await setup.locator('[name="confirm"]').fill('Synthetische wind molen haven 2026');
  await setup.getByRole('button', { name: 'Kluis aanmaken' }).click();
  await page.getByText('Invoer', { exact: true }).click();
  const standen = Array.from({ length: 49 }, (_, i) => {
    const datum = new Date(Date.UTC(2026, 0, 1, i)).toISOString().slice(0, 19).replace('T', ' ');
    return datum + ',' + i + ',0,0,0';
  });
  await page.locator('#bestand-inlezen').setInputFiles({ name: 'synthetisch.csv', mimeType: 'text/csv', buffer: Buffer.from(['time,import t1,import t2,export t1,export t2', ...standen].join('\n')) });
  await expect(page.locator('.rapport-blok')).toContainText('Importrapport');
  await page.getByText('Overzicht', { exact: true }).click();
  const root = page.locator('.app-root');
  const periode = root.getByRole('tablist', { name: 'Periode', exact: true });
  const dag = periode.getByRole('tab', { name: 'Dag' });
  await dag.focus(); await page.keyboard.press('Enter');
  await expect(dag).toBeFocused();
  await expect(dag).toHaveAttribute('aria-selected', 'true');
  const lijst = root.getByRole('tablist', { name: 'Weergave Stroom afgenomen', exact: true }).getByRole('tab', { name: 'Lijst' });
  await lijst.focus(); await page.keyboard.press('Enter');
  await expect(lijst).toBeFocused();
  await expect(lijst).toHaveAttribute('aria-selected', 'true');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(periode).toBeVisible();
    if (width <= 390) {
      expect((await dag.boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect((await lijst.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    expect(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBeTruthy();
  }
  const indeling = root.getByRole('tablist', { name: 'Indeling Overzicht' });
  await indeling.getByRole('tab', { name: 'Naast elkaar' }).click();
  await expect(root.locator('.overzicht-raster')).toBeVisible();
  await indeling.getByRole('tab', { name: 'Grafiek en lijst' }).click();
  await expect(root.locator('.samen').first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(indeling).toHaveCount(0);
  await expect(lijst).toHaveAttribute('aria-selected', 'true');
  await page.getByText('Analyse', { exact: true }).click();
  const tegel = root.getByRole('radio', { name: /Jaarprognose/ });
  await tegel.focus(); await page.keyboard.press('Enter');
  const dicht = root.locator('.soort-dicht');
  await expect(dicht).toBeFocused();
  await expect(dicht).toContainText('Jaarprognose');
  await page.keyboard.press('Enter');
  await expect(tegel).toBeFocused();
  await expect(tegel).toHaveAttribute('aria-checked', 'true');
  expect(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBeTruthy();
});

test('Overzicht toont geen fictief saldo zonder volledige meet- en tariefdekking', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { afgeleid } = await import('/js/energie/model.js');
    const { renderOverzicht } = await import('/js/energie/scherm-overzicht.js');
    const a = afgeleid({ dagen: [{ datum: '2026-01-01', afname: 0, terug: 0 }], contracten: [], weer: [], maanden: [{ maand: '2026-01', termijn: 10000 }], zon: [], uitgesloten: [] });
    const host = document.createElement('section'); host.id = 'test-termijn';
    host.append(...renderOverzicht(a, { periode: 'maand' }, () => {})); document.body.prepend(host);
  });
  const kaart = page.locator('#test-termijn .kaart').filter({ has: page.getByRole('heading', { name: 'Termijnen en werkelijke kosten' }) });
  await expect(kaart).toContainText('Onvoldoende meet- of tariefdekking');
  await expect(kaart.locator('.kpi').filter({ hasText: 'Berekende kosten' }).locator('.kpi-waarde')).toHaveText('–');
  await expect(kaart.locator('.kpi').filter({ hasText: 'Verwacht saldo' }).locator('.kpi-waarde')).toHaveText('–');
  await expect(page.locator('#test-termijn .kaart').filter({ has: page.getByRole('heading', { name: 'Gas', exact: true }) })).toContainText('Geen gegevens voor deze grootheid');
});

test('perioden over jaargrens en mobiele Historie en Instellingen blijven bereikbaar', async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const setup = page.locator('#form-setup-new');
  await setup.locator('[name="password"]').fill('Synthetische wind molen haven 2026');
  await setup.locator('[name="confirm"]').fill('Synthetische wind molen haven 2026');
  await setup.getByRole('button', { name: 'Kluis aanmaken', exact: true }).click();
  const nav = naam => page.getByRole('navigation', { name: 'Schermen', exact: true }).getByRole('button', { name: naam, exact: true });
  await nav('Invoer').click();
  const standen = Array.from({ length: 97 }, (_, i) => new Date(Date.UTC(2025, 11, 30, i)).toISOString().slice(0, 19).replace('T', ' ') + ',' + i + ',0,0,0');
  await page.locator('#bestand-inlezen').setInputFiles({ name: 'jaargrens.csv', mimeType: 'text/csv', buffer: Buffer.from(['time,import t1,import t2,export t1,export t2', ...standen].join('\n')) });
  await expect(page.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom');
  await nav('Overzicht').click();
  const root = page.locator('.app-root');
  const periode = root.getByRole('tablist', { name: 'Periode', exact: true });
  const tijd = root.locator('.tijd-nav');
  const stroom = root.locator('.kpi').filter({ has: page.getByText('Stroom afgenomen', { exact: true }).and(page.locator('.kpi-titel')) }).locator('.kpi-waarde');
  for (const [naam, vorige, volgende, verwacht] of [
    ['Dag', 'Vorige dag', 'Volgende dag', '24,0 kWh'],
    ['Week', 'Vorige week', 'Volgende week', '96,0 kWh'],
    ['Maand', 'Vorige maand', 'Volgende maand', '48,0 kWh'],
    ['Jaar', 'Vorig jaar', 'Volgend jaar', '48,0 kWh'],
  ]) {
    await periode.getByRole('tab', { name: naam, exact: true }).click();
    const terug = tijd.getByRole('button', { name: vorige, exact: true });
    const vooruit = tijd.getByRole('button', { name: volgende, exact: true });
    await expect(stroom).toHaveText(verwacht);
    await expect(vooruit).toBeDisabled();
    if (naam === 'Week') { await expect(terug).toBeDisabled(); continue; }
    await terug.click();
    await expect(vooruit).toBeEnabled();
    await expect(stroom).toHaveText(naam === 'Dag' ? '24,0 kWh' : '48,0 kWh');
    await tijd.getByRole('button', { name: 'Naar nu', exact: true }).click();
    await expect(vooruit).toBeDisabled();
    await expect(stroom).toHaveText(verwacht);
  }
  await nav('Historie').click();
  const maand = root.locator('.maand-nav');
  await maand.getByRole('button', { name: 'Vorige maand', exact: true }).click();
  await expect(maand.getByRole('heading')).toHaveText(/december 2025/i);
  const vooruit = maand.getByRole('button', { name: 'Volgende maand', exact: true });
  expect((await vooruit.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await vooruit.click();
  const rij = root.locator('.tabel-dagen tbody tr[tabindex]').first();
  await rij.focus(); await page.keyboard.press('Space');
  await expect(root.locator('#historie-dag-titel')).toBeFocused();
  await root.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await expect(rij).toBeFocused();
  await expect(root.getByRole('region', { name: 'Daggegevens per maand', exact: true })).toBeVisible();
  expect(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBeTruthy();
  await nav('Instellingen').click();
  const menu = page.locator('#settings-menu');
  await menu.locator('button[data-page="tarieven"]').click();
  const tarieven = page.locator('#settings-tarieven');
  await tarieven.locator('details.contract summary').first().click();
  await expect(tarieven.getByRole('button', { name: 'Opslaan', exact: true })).toBeVisible();
  expect(await tarieven.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBeTruthy();
  await page.locator('#btn-settings-back').click();
  await menu.locator('button[data-page="gegevens"]').click();
  const gegevens = page.locator('#settings-gegevens');
  await expect(gegevens.getByRole('button', { name: 'CSV per dag', exact: true })).toBeEnabled();
  expect(await gegevens.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBeTruthy();
  await page.locator('#btn-settings-back').click();
  await menu.locator('button[data-page="weergave"]').click();
  const weergave = page.locator('#settings-weergave');
  const modus = weergave.getByRole('tablist', { name: 'Licht of donker', exact: true });
  for (const [naam, key] of [['Licht', 'licht'], ['Donker', 'donker'], ['Zwart', 'zwart']]) {
    const tab = modus.getByRole('tab', { name: naam, exact: true });
    await tab.click();
    await expect(page.locator('html')).toHaveAttribute('data-modus', key);
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    expect((await tab.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await weergave.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBeTruthy();
  }
});
