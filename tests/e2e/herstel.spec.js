import { test, expect } from '@playwright/test';

test('ontgrendelde lokale kluis: import terugdraaien, opnieuw importeren en offline heropenen', async ({ page, context }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const wachtwoord = 'Synthetische wind molen haven 2026';
  const setup = page.locator('#form-setup-new');
  await setup.locator('[name="password"]').fill(wachtwoord);
  await setup.locator('[name="confirm"]').fill(wachtwoord);
  await setup.getByRole('button', { name: 'Kluis aanmaken' }).click();
  await page.getByRole('button', { name: 'Invoer', exact: true }).click();
  const bestand = { name: 'synthetisch-herstel.csv', mimeType: 'text/csv', buffer: Buffer.from(['time,import t1,import t2,export t1,export t2', ...Array.from({ length: 25 }, (_, i) => new Date(Date.UTC(2026, 0, 1, i)).toISOString().slice(0, 19).replace('T', ' ') + ',' + i + ',0,0,0')].join('\n')) };
  const upload = () => page.locator('#bestand-inlezen').setInputFiles(bestand);
  const rapport = page.locator('.rapport-blok');
  await upload();
  await expect(rapport).toContainText('Importrapport HomeWizard stroom');
  page.once('dialog', d => d.accept());
  await rapport.getByRole('button', { name: 'Import ongedaan maken', exact: true }).click();
  await expect(rapport).toContainText('Teruggedraaid');
  await page.getByRole('button', { name: 'Overzicht', exact: true }).click();
  await expect(page.locator('.app-root')).toContainText('Nog geen gegevens');
  await page.getByRole('button', { name: 'Invoer', exact: true }).click();
  await upload();
  await expect(rapport).toContainText('Importrapport HomeWizard stroom');
  await page.getByRole('button', { name: 'Overzicht', exact: true }).click();
  const kpi = page.locator('.app-root .kpi').filter({ has: page.getByText('Stroom afgenomen', { exact: true }).and(page.locator('.kpi-titel')) }).locator('.kpi-waarde');
  await expect(kpi).toHaveText('24,0 kWh');
  await page.getByRole('button', { name: 'Historie', exact: true }).click();
  await expect(page.locator('.tabel-dagen tbody .jaar-rij td').first()).toHaveText('24,0');
  await page.getByRole('button', { name: 'Overzicht', exact: true }).click();
  await context.setOffline(true);
  try {
    await page.locator('#btn-lock').click();
    await expect(page.locator('#screen-lock')).toBeVisible();
    const unlock = page.locator('#form-unlock');
    await unlock.locator('[name="password"]').fill(wachtwoord);
    await unlock.locator('button[type="submit"]').click();
    await expect(page.locator('#screen-app')).toBeVisible();
    await page.getByRole('button', { name: 'Overzicht', exact: true }).click();
    await expect(kpi).toHaveText('24,0 kWh');
  } finally { await context.setOffline(false); }
});
