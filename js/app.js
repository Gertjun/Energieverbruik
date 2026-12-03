// =============================================================
//  Energieverbruik — app-specifieke code
// =============================================================
// Schermen: Overzicht, Invoer, Historie, Analyse. De navigatie en het scherm Instellingen zijn van de
// schil (core/nav.js); de eigen instellingenpagina's (tarieven, gegevens, weergave) vult renderSettings().

import { h, today } from './core/dom.js';
import { getRevision, isUnlocked } from './core/vault.js';
import { SCHEMA, initialData, migrate, merge, afgeleidVoorRevisie, wisAfgeleid, upsert, weerId, getMutationTimestamp } from './energie/model.js';
import { haalTemperaturen } from './energie/weer.js';
import { zorgVoorSolarEdge } from './energie/solaredge-auto.js';
import { renderOverzicht, BREED_SCHERM } from './energie/scherm-overzicht.js';
import { renderInvoer } from './energie/scherm-invoer.js';
import { renderHistorie } from './energie/scherm-historie.js';
import { renderAnalyse } from './energie/scherm-analyse.js';
import { renderInstellingen } from './energie/scherm-instellingen.js';

const SCHERMEN = [
  { id: 'overzicht', label: 'Overzicht', icon: ['M4 20V10M10 20V4M16 20v-7M22 20H2'] },
  { id: 'invoer', label: 'Invoer', icon: ['M12 5v14M5 12h14'] },
  { id: 'historie', label: 'Historie', icon: ['M4 6h16M4 12h16M4 18h16'] },
  { id: 'analyse', label: 'Analyse', icon: ['M3 17l6-6 4 4 8-8M15 7h6v6'] },
];

// Schermtoestand (niet opgeslagen in de kluis). staat.tab is het scherm van de schil (ctx.screen);
// een scherm mag staat.tab zelf zetten en opnieuw() aanroepen om naar een ander scherm te gaan.
const staat = { tab: null, periode: 'maand', historieMaand: null, open: null };
// Lokale presentatievoorkeur, niet onderdeel van de versleutelde administratie.
const PRIVACY_KEY = 'energieverbruik:privacy';
let privacy = false;
try { privacy = localStorage.getItem(PRIVACY_KEY) === '1'; } catch { /* sessievoorkeur */ }

function privacyKnop(ververs) {
  return h('button', { type: 'button', class: 'btn btn-ghost', 'aria-pressed': String(privacy),
    'data-herfocus': 'privacy', onClick: () => {
      privacy = !privacy;
      try { localStorage.setItem(PRIVACY_KEY, privacy ? '1' : '0'); } catch { /* sessievoorkeur */ }
      document.body.classList.toggle('energie-privacy', privacy);
      if (privacy) {
        // Ook eerder gerenderde, nu verborgen app-instellingen leegmaken.
        for (const section of document.querySelectorAll('#dlg-settings [data-app-page]')) section.replaceChildren();
        const toast = document.getElementById('toast');
        if (toast) { toast.hidden = true; toast.textContent = ''; }
      }
      ververs();
    } }, 'Privacymodus');
}
function privacyInhoud(ververs) {
  return h('section', { class: 'card kaart pwa-visual', 'aria-label': 'Privacymodus actief' },
    privacyKnop(ververs), h('p', { role: 'status' }, 'Persoonlijke gegevens zijn verborgen. Schakel privacymodus uit om ze te bekijken of te bewerken.'));
}
let laatsteRoot = null; let laatsteCtx = null;
const opnieuw = () => {
  if (!laatsteRoot || !isUnlocked() || schermApp?.hidden) return;
  if (staat.tab && staat.tab !== laatsteCtx.screen) laatsteCtx.go(staat.tab); // de schil tekent dan opnieuw
  else app.render(laatsteRoot, laatsteCtx);
};

// Wordt het venster breder of smaller dan de grens voor de brede schermen (1200 px), dan opnieuw tekenen
// (bijv. venster verkleind of iPad gedraaid): het Overzicht kiest dan een andere indeling, grafieken een andere breedte.
window.matchMedia?.(BREED_SCHERM).addEventListener?.('change', () => opnieuw());

// Zijbalk in- of uitgeklapt (core/nav.js zet de class nav-collapsed op #screen-app): grafieken opnieuw op maat.
const schermApp = document.getElementById('screen-app');
const zijbalkIngeklapt = () => schermApp?.classList.contains('nav-collapsed') ?? false;
if (schermApp) new MutationObserver(() => {
  if (schermApp.hidden || !isUnlocked()) {
    wisAfgeleid();
    laatsteRoot = null;
    laatsteCtx = null;
    return;
  }
  if (zijbalkIngeklapt() !== staat.zijbalkIn) opnieuw();
}).observe(schermApp, { attributes: true, attributeFilter: ['class', 'hidden'] });

function huidigeAfleiding(ctx) {
  return afgeleidVoorRevisie(getRevision(), () => ctx.data);
}

// ---------- Temperaturen automatisch aanvullen ----------

let weerBezig = false; let weerLaatstePoging = 0;

function zorgVoorWeer(ctx, a) {
  if (weerBezig || !a.eerste || !navigator.onLine) return;
  if (!staat.weerOpnieuw && Date.now() - weerLaatstePoging < 30 * 60_000) return;
  const gisteren = new Date(Date.now() - 86_400_000);
  const grens = `${gisteren.getFullYear()}-${String(gisteren.getMonth() + 1).padStart(2, '0')}-${String(gisteren.getDate()).padStart(2, '0')}`;
  const nodig = [...a.perDag.keys()].filter((d) => d <= grens && !a.weer.has(d));
  staat.weerOpnieuw = false;
  if (!nodig.length) return;
  weerBezig = true; weerLaatstePoging = Date.now();
  const loc = a.data.instellingen || {};
  haalTemperaturen(nodig, { lat: loc.lat ?? 51.44, lon: loc.lon ?? 5.48 }, today())
    .then(async (lijst) => {
      staat.weerFout = null;
      if (lijst.length) await ctx.update((d) => { for (const w of lijst) upsert(d.weer, weerId(w.datum), w); });
    })
    .catch((err) => { staat.weerFout = err.message === 'Failed to fetch' ? 'geen verbinding met de weerdienst' : err.message; opnieuw(); })
    .finally(() => { weerBezig = false; });
}

export const app = {
  schemaVersion: SCHEMA,
  initialData,
  migrate,
  merge,
  getMutationTimestamp,

  screens: SCHERMEN,

  /** Eigen instellingenpagina's (tarieven, gegevens, weergave) in het instellingenscherm van de schil. */
  renderSettings(pagina, el, ctx) {
    if (!isUnlocked() || schermApp?.hidden) { wisAfgeleid(); return; }
    const weer = () => app.renderSettings(pagina, el, ctx);
    const privacyWeer = () => { opnieuw(); weer(); };
    if (privacy) { el.replaceChildren(privacyInhoud(privacyWeer)); return; }
    const a = huidigeAfleiding(ctx);
    el.replaceChildren(privacyKnop(privacyWeer), ...renderInstellingen(pagina, a, staat, weer, ctx).filter(Boolean));
  },

  render(root, ctx) {
    const focus = staat.tab === ctx.screen && root.contains(document.activeElement)
      ? document.activeElement.getAttribute('data-herfocus') : null;
    laatsteRoot = root; laatsteCtx = ctx;
    if (!isUnlocked() || schermApp?.hidden) { wisAfgeleid(); return; }
    const a = huidigeAfleiding(ctx);
    // Eerste keer zonder gegevens: begin bij Invoer.
    if (!staat.gestart) {
      staat.gestart = true;
      if (!a.eerste && ctx.screen === 'overzicht') { ctx.go('invoer'); return; }
    }
    if (staat.tab !== ctx.screen) { staat.tab = ctx.screen; staat.open = null; }
    document.body.classList.add('energie-app');
    document.body.classList.toggle('energie-privacy', privacy);
    staat.zijbalkIn = zijbalkIngeklapt();
    // Vóór het tekenen zetten: grafieken rekenen hun breedte uit met het scherm en de zijbalk (grafiek.js).
    document.body.dataset.scherm = staat.tab;
    document.body.classList.toggle('zijbalk-in', staat.zijbalkIn);
    staat.indeling = 'standaard'; // het Overzicht zet hier zijn brede indeling in
    staat.titelExtra = null; // een scherm kan hier iets rechts naast de titel zetten
    if (privacy) {
      document.body.dataset.indeling = 'standaard';
      root.replaceChildren(privacyInhoud(opnieuw));
      if (focus === 'privacy') root.querySelector('[data-herfocus="privacy"]')?.focus({ preventScroll: true });
      // Privacy verandert uitsluitend presentatie; automatische gegevensaanvulling blijft werken.
      zorgVoorWeer(ctx, a);
      zorgVoorSolarEdge(ctx, opnieuw);
      return;
    }
    let inhoud;
    if (staat.tab === 'invoer') inhoud = renderInvoer(a, staat, opnieuw, ctx);
    else if (staat.tab === 'historie') inhoud = renderHistorie(a, staat, opnieuw, ctx);
    else if (staat.tab === 'analyse') inhoud = renderAnalyse(a, staat, opnieuw, ctx);
    else inhoud = renderOverzicht(a, staat, opnieuw);
    // Brede indeling van het Overzicht: de inhoud mag dan breder worden (zie app.css).
    document.body.dataset.indeling = staat.tab === 'overzicht' ? staat.indeling : 'standaard';
    // Een scherm kan iets rechts boven de inhoud zetten (staat.titelExtra); de titel zelf staat in de kopbalk.
    const kop = staat.titelExtra ? h('div', { class: 'scherm-kop' }, h('div', { class: 'scherm-kop-rechts' }, staat.titelExtra)) : null;
    root.replaceChildren(h('div', { class: 'button-row energie-privacy-bediening' }, privacyKnop(opnieuw)), ...[kop, ...inhoud].filter(Boolean));
    // Herstel uitsluitend expliciet gemarkeerde, stabiele bediening op dezelfde pagina.
    if (focus) {
      const doel = [...root.querySelectorAll('[data-herfocus]')].find((el) => el.getAttribute('data-herfocus') === focus && !el.disabled);
      if (doel && doel.getClientRects().length) doel.focus({ preventScroll: true });
    }
    zorgVoorWeer(ctx, a);
    zorgVoorSolarEdge(ctx, opnieuw);
  },
};
