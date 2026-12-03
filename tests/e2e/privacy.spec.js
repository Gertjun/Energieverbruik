import { test, expect } from '@playwright/test';

test('WP5.7: privacymodus verwijdert persoonlijke scherminhoud en bewaart de kluis', async ({ page }) => {
  const pw = 'Synthetische wind molen haven 2026';
  await page.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
  await page.addInitScript(() => localStorage.setItem('energieverbruik:bio-offer-dismissed', '1'));
  await page.goto('/');
  const setup = page.locator('#form-setup-new');
  await setup.locator('[name=password]').fill(pw);
  await setup.locator('[name=confirm]').fill(pw);
  await setup.getByRole('button', { name: 'Kluis aanmaken', exact: true }).click();
  await expect(page.locator('#screen-app')).toBeVisible();
  const nav = naam => page.getByRole('navigation', { name: 'Schermen', exact: true }).getByRole('button', { name: naam, exact: true });
  await nav('Invoer').click();
  const csv = ['time,import t1,import t2,export t1,export t2', ...Array.from({ length: 49 }, (_, i) =>
    new Date(Date.UTC(2026,0,1,i)).toISOString().slice(0,19).replace('T',' ') + ',' + i + ',0,0,0')].join('\n');
  await page.locator('#bestand-inlezen').setInputFiles({ name: 'synthetisch-privacy.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom');
  await nav('Overzicht').click();
  const root = page.locator('#app-root');
  const privacy = root.getByRole('button', { name: 'Privacymodus', exact: true });
  await expect(root.locator('.kpi-waarde').first()).toBeVisible();
  await expect(root.getByRole('button', { name: /^Grafiek vergroten:/ }).first()).toBeVisible();
  const snapshot = () => page.evaluate(async () => {
    const v = await import('/js/core/vault.js');
    await v.flush(); return { data: v.getData(), revision: v.getRevision() };
  });
  const before = await snapshot();
  await nav('Instellingen').click();
  await page.locator('#settings-menu button[data-page="gegevens"]').click();
  await expect(page.locator('#settings-gegevens').getByRole('button', { name: 'CSV per dag', exact: true })).toBeVisible();
  await page.locator('#btn-settings-back').click();
  await page.locator('#settings-menu button[data-page="backup"]').click();
  await expect(page.locator('#btn-export-plain')).toBeVisible();
  await page.locator('#btn-settings-back').click();
  await nav('Overzicht').click();
  await privacy.click();
  await expect(privacy).toHaveAttribute('aria-pressed', 'true');
  const afgeschermd = async () => {
    await expect(root.getByRole('region', { name: 'Privacymodus actief', exact: true })).toBeVisible();
    await expect(root.locator('svg, input, select, textarea, table, .kpi-waarde, .grafiek-info, dialog')).toHaveCount(0);
    await expect(root.getByRole('button', { name: /^Grafiek vergroten:/ })).toHaveCount(0);
  };
  await afgeschermd();
  await expect(page.locator('#settings-gegevens').getByRole('button', { name: 'CSV per dag', exact: true, includeHidden: true })).toHaveCount(0);
  for (const naam of ['Historie', 'Analyse', 'Invoer', 'Overzicht']) {
    await nav(naam).click(); await afgeschermd();
  }
  await nav('Instellingen').click();
  const menu = page.locator('#settings-menu');
  for (const pagina of ['tarieven', 'gegevens', 'weergave']) {
    await menu.locator('button[data-page="' + pagina + '"]').click();
    const section = page.locator('#settings-' + pagina);
    await expect(section.getByRole('region', { name: 'Privacymodus actief', exact: true })).toBeVisible();
    await expect(section.locator('input, select, textarea, table, svg')).toHaveCount(0);
    await page.locator('#btn-settings-back').click();
  }
  await menu.locator('button[data-page="backup"]').click();
  await expect(page.locator('#btn-export-plain')).toBeHidden();
  await expect(page.locator('#btn-export')).toBeVisible();
  await page.locator('#btn-settings-back').click();
  await nav('Overzicht').click();
  expect(await snapshot()).toEqual(before);
  await page.getByRole('button', { name: 'Vergrendelen', exact: true }).click();
  await expect(page.locator('#screen-lock')).toBeVisible();
  await page.reload();
  const unlock = page.locator('#form-unlock');
  await unlock.locator('[name=password]').fill(pw);
  await unlock.getByRole('button', { name: 'Ontgrendelen', exact: true }).click();
  await afgeschermd();
  await privacy.click();
  await expect(privacy).toHaveAttribute('aria-pressed', 'false');
  await nav('Overzicht').click();
  await expect(root.locator('.kpi-waarde').first()).toBeVisible();
  expect((await snapshot()).data).toEqual(before.data);
});
