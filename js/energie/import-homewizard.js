// Import van een HomeWizard CSV-export (P1-meter, per kwartier of per dag).
//
// De export bevat meterstanden (oplopende tellerstanden), geen verbruik.
// Verbruik per uur = stand aan het begin van het volgende uur − stand aan het
// begin van dit uur. Ontbrekende standen (wifi weg, zomertijd) worden gelijk
// verdeeld over de tussenliggende uren, dus er gaat nooit verbruik verloren.

import { addDays, daysBetween } from './tijd.js';

const round3 = (v) => Math.round(v * 1000) / 1000;

function splitRegel(line, sep) {
  return line.split(sep).map((s) => s.trim().replace(/^"|"$/g, ''));
}

function getal(s, decimaalKomma) {
  if (s == null || s === '') return null;
  const v = Number(decimaalKomma ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(v) ? v : null;
}

function geldigeTijd(tijd, datumControle) {
  if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]) ([01]\d|2[0-3]):[0-5]\d/.test(tijd || '')) {
    return false;
  }
  const datum = tijd.slice(0, 10);
  // Alleen de kalendercontrole hergebruiken binnen deze import. De syntactische
  // controle van uur/minuut blijft per regel verplicht, ook bij dezelfde dag.
  if (datumControle.datum !== datum) {
    datumControle.datum = datum;
    datumControle.geldig = addDays(datum, 0) === datum;
  }
  return datumControle.geldig;
}

/**
 * Leest de CSV-tekst. Geeft { soort, dagen, onvolledig, gatDagen, vanaf, tot }
 * of gooit een fout met een begrijpelijke melding.
 */
export function leesHomeWizard(tekst) {
  const regels = tekst.replace(/^﻿/, '').split(/\r?\n/);
  const kopIndex = regels.findIndex((regel) => regel.trim());
  if (kopIndex < 0 || !regels.some((regel, index) => index > kopIndex && regel.trim())) {
    throw new Error('Het bestand is leeg.');
  }
  const kopregel = regels[kopIndex];
  const sep = kopregel.includes(';') && !kopregel.includes(',') ? ';' : ',';
  const decimaalKomma = sep === ';';
  const kop = splitRegel(kopregel, sep).map((k) => k.toLowerCase());
  const kol = (naam) => kop.findIndex((k) => k.startsWith(naam));

  const iTijd = kol('time');
  // Hoogste vermogen per fase per kwartier (alleen stroom). Negatief = teruglevering op die fase.
  const iFase = ['l1 max', 'l2 max', 'l3 max'].map(kol);
  const pieken = new Map(); // datum → { f: [W, W, W], t: 'hh:mm', som }
  let soort; let kolommen;
  if (kol('import t1') >= 0) {
    soort = 'stroom';
    kolommen = [[kol('import t1'), kol('import t2')], [kol('export t1'), kol('export t2')]];
  } else if (kol('total gas') >= 0) {
    soort = 'gas';
    kolommen = [[kol('total gas')]];
  } else {
    throw new Error('Dit lijkt geen HomeWizard-export van de P1-meter (stroom of gas).');
  }
  if (iTijd < 0) throw new Error('De kolom "time" ontbreekt.');

  // Eerste meterstand per uur ("yyyy-mm-dd hh").
  const standen = new Map();
  const tijden = new Set();
  const ongeldig = { aantal: 0, voorbeelden: [] };
  let dubbeleTijden = 0; let leeg = 0; let gegevensregels = 0;
  const datumControle = { datum: null, geldig: false };
  const fout = (nr) => { ongeldig.aantal++; if (ongeldig.voorbeelden.length < 5) ongeldig.voorbeelden.push(`regel ${nr}`); };
  for (let nr = kopIndex + 1; nr < regels.length; nr++) {
    const regel = regels[nr];
    if (!regel.trim()) continue;
    gegevensregels++;
    const v = splitRegel(regel, sep);
    const tijd = v[iTijd];
    if (!geldigeTijd(tijd, datumControle)) { fout(nr + 1); continue; }
    const waarden = kolommen.map((groep) => {
      let som = 0;
      for (const i of groep) {
        if (i < 0) continue;
        const g = getal(v[i], decimaalKomma);
        if (g == null) return null;
        som += g;
      }
      return som;
    });
    if (waarden.some((w) => w == null)) {
      // Lege meterstand (bijv. gas wordt niet elk kwartier gemeten) is normaal; tekst is een fout.
      const cellen = kolommen.flat().filter((i) => i >= 0).map((i) => v[i]);
      if (cellen.some((c) => c != null && c !== '')) fout(nr + 1); else leeg++;
      continue;
    }
    if (soort === 'stroom' && iFase.some((i) => i >= 0)) {
      const f = iFase.map((i) => Math.max(0, (i >= 0 ? getal((v[i] || '').replace(/^'/, ''), decimaalKomma) : 0) || 0));
      const datum = tijd.slice(0, 10);
      const p = pieken.get(datum) || { f: [0, 0, 0], t: null, som: 0, hoogste: -1 };
      const hoogste = Math.max(...f);
      if (hoogste > p.hoogste) { p.hoogste = hoogste; p.t = tijd.slice(11, 16); }
      p.f = p.f.map((w, i) => Math.max(w, f[i]));
      p.som = Math.max(p.som, f[0] + f[1] + f[2]);
      pieken.set(datum, p);
    }
    const tijdSleutel = tijd.slice(0, 16);
    if (tijden.has(tijdSleutel)) dubbeleTijden++; else tijden.add(tijdSleutel);
    const uurSleutel = tijd.slice(0, 13);
    if (!standen.has(uurSleutel)) standen.set(uurSleutel, waarden);
  }
  if (!standen.size) {
    if (ongeldig.aantal) {
      throw new Error(`Er staan geen geldige meterstanden in dit bestand. ${ongeldig.aantal} ` +
        `afgewezen: ${ongeldig.voorbeelden.join(', ')}.`);
    }
    throw new Error('Er staan geen meterstanden in dit bestand.');
  }

  const res = standenNaarDagen(standen, soort);
  if (pieken.size) {
    for (const d of res.dagen) {
      const p = pieken.get(d.datum);
      if (p && p.hoogste >= 0) d.piek = { f: p.f.map(Math.round), t: p.t, som: Math.round(p.som) };
    }
  }
  return { ...res, regels: gegevensregels, ongeldig, dubbeleTijden, leeg };
}

/**
 * Zet meterstanden per uur om in verbruik per dag (met 24 uurwaarden, voor stroom en gas).
 * `standen`: Map "yyyy-mm-dd hh" → [stand afname, stand teruglevering] (stroom)
 * of [stand gas] (gas), met de stand aan het begin van dat uur.
 * Gedeeld door de HomeWizard- en de Vattenfall-import.
 */
export function standenNaarDagen(standen, soort) {
  const aantal = soort === 'stroom' ? 2 : 1;
  const sleutels = [...standen.keys()].sort();
  const eersteDag = sleutels[0].slice(0, 10);
  const index = (s) => daysBetween(eersteDag, s.slice(0, 10)) * 24 + Number(s.slice(11, 13));
  const laatsteIdx = index(sleutels[sleutels.length - 1]);
  const eersteIdx = index(sleutels[0]);

  // Verbruik per uur-slot, met verdeling over gaten.
  const perUur = new Map(); // idx → [waarden]
  const gatIdx = new Set();
  let teruglopend = false;
  for (let k = 0; k < sleutels.length - 1; k++) {
    const a = index(sleutels[k]); const b = index(sleutels[k + 1]);
    const va = standen.get(sleutels[k]); const vb = standen.get(sleutels[k + 1]);
    const stappen = b - a;
    const diff = va.map((x, i) => {
      const d = vb[i] - x;
      if (d < 0) { teruglopend = true; return 0; }
      return d / stappen;
    });
    for (let i = a; i < b; i++) {
      perUur.set(i, diff);
      if (stappen > 2) gatIdx.add(i);
    }
  }

  const dagen = [];
  const onvolledig = [];
  const gatDagen = [];
  const aantalDagen = Math.floor(laatsteIdx / 24) + 1;
  for (let d = 0; d < aantalDagen; d++) {
    const datum = addDays(eersteDag, d);
    const start = d * 24;
    if (start < eersteIdx || start + 24 > laatsteIdx) { onvolledig.push(datum); continue; }
    const uren = [];
    let gat = false;
    for (let h = 0; h < 24; h++) {
      uren.push(perUur.get(start + h) || Array(aantal).fill(0));
      if (gatIdx.has(start + h)) gat = true;
    }
    if (gat) gatDagen.push(datum);
    if (soort === 'stroom') {
      const uurAfname = uren.map((u) => round3(u[0]));
      const uurTerug = uren.map((u) => round3(u[1]));
      dagen.push({
        datum,
        afname: round3(uren.reduce((s, u) => s + u[0], 0)),
        terug: round3(uren.reduce((s, u) => s + u[1], 0)),
        uurAfname, uurTerug, gat,
      });
    } else {
      dagen.push({ datum, gas: round3(uren.reduce((s, u) => s + u[0], 0)), uurGas: uren.map((u) => round3(u[0])), gat });
    }
  }
  if (!dagen.length) throw new Error('Er staat geen enkele volledige dag in dit bestand.');
  return {
    soort, dagen, onvolledig, gatDagen, teruglopend,
    vanaf: dagen[0].datum, tot: dagen[dagen.length - 1].datum,
  };
}
