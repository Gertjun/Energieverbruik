import { test, expect } from '@playwright/test';

// Uitsluitend synthetische gegevens; GitHub is nagebootst.
const OUD = 'Synthetische wind molen haven 2026', NIEUW = 'Synthetische zon dijk polder 2026';
const settings = { owner: 'synthetisch', repo: 'synthetisch', branch: 'main', path: 'energieverbruik/vault.json', token: 'synthetisch' };

/** Begrens verkeer tot de app en één nagebootst kluisbestand, gedeeld door alle apparaten. */
async function isoleer(context, remote) {
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname !== 'api.github.com') return route.abort();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    const json = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() === 'GET') {
      return remote.content ? json(200, { sha: 'sha-' + remote.versie, encoding: 'base64', content: remote.content }) : json(404, {});
    }
    const body = request.postDataJSON();
    if (remote.content && body.sha !== 'sha-' + remote.versie) return json(409, {});
    remote.content = body.content;
    remote.versie++;
    return json(200, { content: { sha: 'sha-' + remote.versie } });
  });
}
const sync = page => page.evaluate(async settings => {
  const [{ syncNow }, vault, model] = await Promise.all([import('/js/core/sync.js'), import('/js/core/vault.js'), import('/js/energie/model.js')]);
  const result = await syncNow({ settings, merge: model.merge, migrate: model.migrate, schemaVersion: model.SCHEMA });
  await vault.flush();
  return result;
}, settings);
const datums = page => page.evaluate(async () => {
  const vault = await import('/js/core/vault.js');
  return vault.getData().dagen.filter(d => !d.deleted).map(d => d.datum).sort();
});
const csv = dag => ({ name: 'synthetisch-' + dag + '.csv', mimeType: 'text/csv', buffer: Buffer.from(
  ['time,import t1,import t2,export t1,export t2', ...Array.from({ length: 25 }, (_, i) =>
    new Date(Date.parse(dag + 'T00:00:00Z') + i * 3_600_000).toISOString().slice(0, 19).replace('T', ' ') + ',' + i + ',0,0,0')].join('\n')) });
async function importeer(page, dag) {
  await page.getByRole('button', { name: 'Invoer', exact: true }).click();
  await page.locator('#bestand-inlezen').setInputFiles(csv(dag));
}
async function ontgrendel(page, wachtwoord) {
  const form = page.locator('#form-unlock');
  await form.locator('[name="password"]').fill(wachtwoord);
  await form.locator('button[type="submit"]').click();
}

test('wachtwoord wijzigen tijdens een lopende import behoudt de import, lokaal en op een tweede apparaat', async ({ browser }) => {
  const remote = { content: null, versie: 0 };
  const contextA = await browser.newContext(), contextB = await browser.newContext();
  try {
    await isoleer(contextA, remote);
    await isoleer(contextB, remote);
    const a = await contextA.newPage(), b = await contextB.newPage();
    await a.goto('/');
    const setup = a.locator('#form-setup-new');
    await setup.locator('[name="password"]').fill(OUD);
    await setup.locator('[name="confirm"]').fill(OUD);
    await setup.getByRole('button', { name: 'Kluis aanmaken' }).click();
    await importeer(a, '2026-01-01');
    await expect(a.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom');
    await sync(a);

    // Tweede apparaat opent dezelfde kluis en wijzigt intussen ook iets.
    await b.goto('/');
    await b.evaluate(async ({ envelope, wachtwoord }) => {
      const vault = await import('/js/core/vault.js');
      await vault.importEnvelope(JSON.parse(envelope), wachtwoord);
      await vault.flush();
    }, { envelope: Buffer.from(remote.content, 'base64').toString(), wachtwoord: OUD });
    await b.reload();
    await ontgrendel(b, OUD);
    await importeer(b, '2026-03-01');
    await expect(b.locator('.rapport-blok')).toContainText('Importrapport HomeWizard stroom');

    // Houd de versleuteling van de import vast en wijzig dan het wachtwoord via het echte formulier.
    await a.evaluate(() => {
      const real = crypto.subtle.encrypt.bind(crypto.subtle);
      window.wachtend = [];
      window.laatLos = () => { crypto.subtle.encrypt = real; window.wachtend.splice(0).forEach(f => f()); };
      crypto.subtle.encrypt = async (...args) => {
        const result = await real(...args);
        await new Promise(resolve => window.wachtend.push(resolve));
        return result;
      };
    });
    await importeer(a, '2026-02-01');
    await a.waitForFunction(() => window.wachtend.length > 0);
    await a.evaluate(({ oud, nieuw }) => {
      const form = document.querySelector('#form-password');
      form.elements.current.value = oud;
      form.elements.next.value = nieuw;
      form.elements.confirm.value = nieuw;
      form.requestSubmit();
    }, { oud: OUD, nieuw: NIEUW });
    // Pas loslaten als het nieuwe wachtwoord is ingesteld; waitForFunction wacht niet op een async controle.
    await expect.poll(() => a.evaluate(async () => (await import('/js/core/vault.js')).getSyncMeta().keyDirty)).toBe(true);
    expect(await a.evaluate(async () => (await import('/js/core/vault.js')).getStorageStatus().pending)).toBe(true);
    await a.evaluate(() => window.laatLos());
    await expect(a.getByText('Wachtwoord gewijzigd.', { exact: false })).toBeVisible();
    await a.evaluate(async () => (await import('/js/core/vault.js')).flush());

    // Herstart: alleen het nieuwe wachtwoord werkt en de import is er nog.
    await a.reload();
    await ontgrendel(a, OUD);
    await expect(a.locator('#screen-app')).toBeHidden();
    await expect(a.locator('#lock-error')).toBeVisible();
    await ontgrendel(a, NIEUW);
    await expect(a.locator('#screen-app')).toBeVisible();
    expect(await datums(a)).toEqual(['2026-01-01', '2026-02-01']);

    // Gelijktijdige wijzigingen van beide apparaten komen samen.
    await sync(a);
    await sync(b);
    await sync(a);
    const alles = ['2026-01-01', '2026-02-01', '2026-03-01'];
    expect(await datums(a)).toEqual(alles);
    expect(await datums(b)).toEqual(alles);
    await b.reload();
    await ontgrendel(b, NIEUW);
    await expect(b.locator('#screen-app')).toBeVisible();
    expect(await datums(b)).toEqual(alles);

    // Een tweede tabblad opent na vergrendelen met het nieuwe wachtwoord dezelfde gegevens.
    const tab = await contextA.newPage();
    await tab.goto('/');
    await a.locator('#btn-lock').click();
    await expect(a.locator('#screen-lock')).toBeVisible();
    await ontgrendel(tab, NIEUW);
    await expect(tab.locator('#screen-app')).toBeVisible();
    expect(await datums(tab)).toEqual(alles);
  } finally {
    await contextA.close();
    await contextB.close();
  }
});
