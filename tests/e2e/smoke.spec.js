import { test, expect } from '@playwright/test';

test('de PWA toont het eerste kluisinstelscherm', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const response = await page.goto('/');
  expect(response?.ok()).toBeTruthy();
  await expect(page).toHaveTitle('Energieverbruik');
  await expect(page.locator('#screen-setup')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#form-setup-new button[type="submit"]')).toHaveText('Kluis aanmaken');
  await expect(page.locator('[data-app-name]').first()).toHaveText('Energieverbruik');
  expect(pageErrors).toEqual([]);
});
test('Invoer toont HomeWizard-afwijzingen met de regelnummers uit het CSV-bestand', async ({ page }) => {
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
    return route.abort();
  });
  await page.goto('/');
  const setup = page.locator('#form-setup-new');
  const wachtwoord = 'Synthetische wind molen haven 2026';
  await setup.locator('[name="password"]').fill(wachtwoord);
  await setup.locator('[name="confirm"]').fill(wachtwoord);
  await setup.getByRole('button', { name: 'Kluis aanmaken' }).click();
  await page.getByText('Invoer', { exact: true }).click();

  const uurstanden = Array.from({ length: 24 }, (_, uur) =>
    `2026-01-01 ${String(uur).padStart(2, '0')}:00:00,${uur},0,${uur >= 3 ? 1 : 0},0`);
  await page.locator('#bestand-inlezen').setInputFiles({
    name: 'synthetische-homewizard.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from([
      'time,import t1,import t2,export t1,export t2',
      ...uurstanden, '', '2026-01-02 00:00:00,24,0,1,0',
      '2026-02-29 00:00:00,999,0,0,0',
    ].join('\n')),
  });
  const rapport = page.locator('.rapport-blok');
  await expect(rapport).toContainText('Importrapport HomeWizard stroom');
  await expect(rapport).toContainText('Regels zonder geldige tijd of meterstand: 1. Bijvoorbeeld regel 28.');

  await page.setViewportSize({ width: 320, height: 700 });
  await rapport.getByRole('button', { name: 'Alle controles bekijken' }).click();
  const afwijking = page.locator('.melding').filter({ hasText: 'Bron teruglevering: HomeWizard' }).first();
  await expect(afwijking).toContainText('Waarschijnlijk fout');
  const dag = afwijking.getByRole('button', { name: /1 jan/ });
  await expect(dag).toBeVisible();
  expect((await dag.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await dag.focus();
  await page.keyboard.press('Enter');
  const titel = page.locator('#historie-dag-titel');
  await expect(titel).toHaveText(/1 januari 2026/);
  await expect(titel).toBeFocused();
  await page.getByText('Invoer', { exact: true }).click();

  await page.locator('#bestand-inlezen').setInputFiles({
    name: 'ongeldige-homewizard.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('time,total gas\n\n2026-02-29 00:00:00,1\n2026-02-28 99:00:00,2'),
  });
  await expect(page.locator('.import-melding .form-error')).toContainText(
    'geen geldige meterstanden in dit bestand. 2 afgewezen: regel 3, regel 4.',
  );
  await expect(rapport).toHaveCount(0);
});

test('een oudere import zonder rapport toont geen verzonnen aantallen of controles', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { importRapport } = await import('/js/energie/scherm-controle.js');
    const voorbeeld = { id: 'legacy', soort: 'excel', bestand: 'synthetisch-oud.xlsx' };
    const rapport = importRapport(voorbeeld, {}, () => {}, {});
    const host = document.createElement('section');
    host.id = 'test-historisch-rapport';
    host.append(rapport);
    document.body.prepend(host);
  });
  const rapport = page.locator('#test-historisch-rapport');
  await expect(rapport).toContainText('synthetisch-oud.xlsx');
  await expect(rapport).toContainText('Voor deze import is geen rapport vastgelegd.');
  await expect(rapport).toContainText('Voor deze import zijn geen herstelgegevens beschikbaar.');
  await expect(rapport.locator('.rapport-getallen')).toHaveCount(0);
  await expect(rapport.getByRole('button', { name: 'Import ongedaan maken' })).toHaveCount(0);
  await expect(rapport).not.toContainText('Niets overgeslagen');
});

test('Overzicht maakt ontbrekende meetdagen en een ontbrekend contract zichtbaar', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { initialData, afgeleid, upsert, dagId } = await import('/js/energie/model.js');
    const { renderOverzicht } = await import('/js/energie/scherm-overzicht.js');
    const data = initialData();
    data.contracten = [{ van: '2024-01-03', tot: '', stroomEb: 0.1 }];
    for (const datum of ['2024-01-01', '2024-01-03']) {
      upsert(data.dagen, dagId(datum), { datum, afname: 4, terug: 0 });
    }
    upsert(data.dagen, dagId('2024-01-02'), { datum: '2024-01-02', opmerking: 'Alleen een opmerking' });
    const host = document.createElement('section');
    host.id = 'test-periode-dekking';
    host.append(...renderOverzicht(afgeleid(data), { periode: 'maand' }, () => {}));
    document.body.prepend(host);
  });
  const overzicht = page.locator('#test-periode-dekking');
  await expect(overzicht).toContainText('Er zijn meetgegevens voor 2 van 3 dagen in deze periode.');
  await expect(overzicht).toContainText('Het kostentotaal is daarom niet beschikbaar.');
});
