import test from 'node:test';
import assert from 'node:assert/strict';
import {
  maandVakjes,
  prijsSleutel,
  uurTarief,
  cop,
  opvallend,
  batterij, dynamisch, warmtepomp,
} from '../../js/energie/analyse-watals.js';

test('maandVakjes knipt de eerste en laatste maand af op de gekozen periode', () => {
  const result = maandVakjes('2026-01-20', '2026-03-05');
  assert.deepEqual(result.map(({ maand, van, tot }) => ({ maand, van, tot })), [
    { maand: '2026-01', van: '2026-01-20', tot: '2026-01-31' },
    { maand: '2026-02', van: '2026-02-01', tot: '2026-02-28' },
    { maand: '2026-03', van: '2026-03-01', tot: '2026-03-05' },
  ]);
});

test('prijsSleutel gebruikt een tweecijferig uur', () => {
  assert.equal(prijsSleutel('2026-10-01', 5), '2026-10-01T05');
  assert.equal(prijsSleutel('2026-10-01', 15), '2026-10-01T15');
});

test('uurTarief telt levering en energiebelasting op en behandelt ontbrekende tarieven als nul', () => {
  const contract = { stroomLevering: { winterNormaal: 0.2 }, stroomEb: 0.1 };
  assert.ok(Math.abs(uurTarief(contract, '2026-01-05', 0) - 0.3) < 1e-12);
  assert.equal(uurTarief(null, '2026-01-05', 0), 0);
  assert.equal(uurTarief({}, '2026-01-05', 0), 0);
});

test('COP wordt begrensd op realistische minimum- en maximumwaarden', () => {
  assert.equal(cop(0, 'vloerverwarming'), 3.3);
  assert.equal(cop(0, 'radiatoren'), 2.6999999999999997);
  assert.equal(cop(-30, 'radiatoren'), 1.8);
  assert.equal(cop(50, 'vloerverwarming'), 5);
});

test('opvallend herkent een afwijkende stroomdag ten opzichte van dezelfde weekdagen', () => {
  const referentie = [
    '2025-11-10', '2025-11-17', '2025-11-24', '2025-12-01',
    '2025-12-08', '2025-12-15', '2025-12-22', '2025-12-29',
  ];
  const perDag = new Map(referentie.map((datum) => [datum, { dag: { afname: 3 } }]));
  perDag.set('2026-01-05', { dag: { afname: 10, opmerking: 'Testdag' } });

  const result = opvallend({ perDag }, '2026-01-05', '2026-01-05', { maat: 'afname' });

  assert.equal(result.bekeken, 1);
  assert.equal(result.dagen.length, 1);
  assert.deepEqual(
    {
      datum: result.dagen[0].datum,
      waarde: result.dagen[0].waarde,
      verwacht: result.dagen[0].verwacht,
      verschil: result.dagen[0].verschil,
      opmerking: result.dagen[0].opmerking,
    },
    {
      datum: '2026-01-05',
      waarde: 10,
      verwacht: 3,
      verschil: 7,
      opmerking: 'Testdag',
    },
  );
});

test('opvallend negeert dagen zonder voldoende vergelijkingsdagen', () => {
  const perDag = new Map([
    ['2026-01-05', { dag: { afname: 10 } }],
    ['2025-12-29', { dag: { afname: 3 } }],
    ['2025-12-22', { dag: { afname: 3 } }],
  ]);
  const result = opvallend({ perDag }, '2026-01-05', '2026-01-05', { maat: 'afname' });
  assert.equal(result.bekeken, 0);
  assert.deepEqual(result.dagen, []);
});

const dag1 = '2026-01-01', dag2 = '2026-01-02', dag3 = '2026-01-03';
const uren = (waarden) => Object.assign(Array(24).fill(0), waarden);
const stroomdag = (af = {}, te = {}, extra = {}) => ({ uurAfname: uren(af), uurTerug: uren(te), ...extra });
const basis = { van: '2025-01-01', stroomEb: 0.1, stroomLevering: { winterNormaal: 0.2, winterDalDag: 0.2, winterDalNacht: 0.2, zomerNormaal: 0.2, zomerDalWeek: 0.2, zomerDalWeekend: 0.2 }, gasLevering: 1.2, gasEb: 0.3, vastGas: { levering: 0.2, netbeheer: 0.8 } };
const contract = { ...basis, terug: { regeling: 'perKwh', vergoeding: 0.05, kostenPerKwh: 0 } };
const saldering = { ...basis, van: '2024-01-01', tot: '2024-12-31', terug: { regeling: 'saldering' } };
const model = (dagen, contracten = [saldering, contract], weer = []) => ({ perDag: new Map(dagen.map(([datum, dag]) => [datum, { dag }])), contracten, weer: new Map(weer), profielen: {}, laatste: dagen.at(-1)?.[0] });
const bijna = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b);
const params = { kwh: 10, kw: 2, rendement: 0.81 };
test('batterij: nulcapaciteit laat afname en teruglevering onveranderd', () => {
  const r = batterij(model([[dag1, stroomdag({ 18: 4 }, { 12: 4 })]]), dag1, dag1, { ...params, kwh: 0 });
  assert.equal(r.totaal.geladen, 0); assert.equal(r.totaal.ontladen, 0); assert.equal(r.cycli, 0);
  bijna(r.totaal.naVoor, r.totaal.naNa);
});
test('batterij: 2 kW begrenst laden, 81% rendement geeft 1,62 kWh terug', () => {
  const r = batterij(model([[dag1, stroomdag({ 18: 4 }, { 12: 4 })]]), dag1, dag1, params);
  bijna(r.totaal.geladen, 2); bijna(r.totaal.ontladen, 1.62);
  bijna(r.totaal.naVoor - r.totaal.naNa, 1.62 * 0.3 - 2 * 0.05);
  bijna(r.cycli, 1.62 / 9);
});
test('batterij: ontbrekende dag verbreekt de laadtoestand en tariefdekking is apart', () => {
  const r = batterij(model([[dag1, stroomdag({}, { 12: 4 })], [dag3, stroomdag({ 18: 4 })]], []), dag1, dag3, params);
  assert.equal(r.totaal.dagen, 2); assert.equal(r.geenUren, 1); assert.equal(r.geenContract, 2);
  assert.equal(r.totaal.dagenNa, 0); assert.equal(r.totaal.ontladen, 0);
});
test('batterij: ontbrekende terugleverreeks is geen nul zonder expliciet dagtotaal', () => {
  const r = batterij(model([[dag1, { uurAfname: uren({ 18: 4 }) }], [dag2, { uurAfname: uren({ 18: 4 }), terug: 0 }], [dag3, stroomdag({}, { 12: 4 }, { gat: true })]]), dag1, dag3, params);
  assert.equal(r.totaal.dagen, 1); assert.equal(r.geenUren, 2);
});
const prijzen = (datums, prijs = 0.1) => new Map(datums.flatMap(d => Array.from({ length: 24 }, (_, i) => [prijsSleutel(d, i), prijs])));
const dynParams = { opslag: 0.02, terugOpslag: 0.02, btw: 0.21 };
test('dynamisch: negatieve beursprijs blijft negatief bij afname en teruglevering', () => {
  const p = prijzen([dag1]); p.set(prijsSleutel(dag1, 12), -0.2);
  const r = dynamisch(model([[dag1, stroomdag({ 18: 3 }, { 12: 2 })]]), dag1, dag1, p, dynParams);
  bijna(r.totaal.dyn, 3 * ((0.1 + 0.02) * 1.21 + 0.1) - 2 * (-0.2 - 0.02));
  bijna(r.totaal.vast, 3 * 0.3 - 2 * 0.05); assert.equal(r.totaal.negatief, 2);
});
test('dynamisch: ontbrekende uurprijs, contract en uurgegevens apart geteld', () => {
  const p = prijzen([dag1, dag2]); p.delete(prijsSleutel(dag1, 5));
  const r = dynamisch(model([[dag1, stroomdag()], [dag2, stroomdag()]], [{ ...contract, tot: dag1 }]), dag1, dag3, p, dynParams);
  assert.equal(r.geenPrijs, 1); assert.equal(r.geenContract, 1); assert.equal(r.geenUren, 1); assert.equal(r.totaal.dagen, 0);
});
test('dynamisch: klokwisseldagen niet als 24 volledig geprijsde uren tellen', () => {
  for (const datum of ['2026-03-29', '2026-10-25']) {
    const r = dynamisch(model([[datum, stroomdag()]]), datum, datum, prijzen([datum]), dynParams);
    assert.equal(r.klokdagen, 1); assert.equal(r.totaal.dagen, 0);
  }
});
function warmModel() {
  const dagen = [], weer = [];
  for (let i = 1; i <= 20; i++) {
    const datum = '2025-12-' + String(i).padStart(2, '0');
    const tgem = i - 5; dagen.push([datum, { gas: 1 + 0.2 * Math.max(0, 12 - tgem) }]); weer.push([datum, { tgem }]);
  }
  dagen.push([dag1, { gas: 5 }], [dag2, { gas: 4 }], [dag3, { gas: 3 }]); weer.push([dag1, { tgem: 0 }], [dag2, { tgem: 10 }]);
  return model(dagen, [contract], weer);
}
test('warmtepomp: hybride vermogen en werkelijk warmte/stroom-rendement', () => {
  const r = warmtepomp(warmModel(), dag1, dag3, { type: 'hybride', kw: 1, afgifte: 'laag' });
  assert.ok(r.fit); assert.equal(r.totaal.dagen, 2); assert.equal(r.geenTemperatuur, 1);
  const w1 = Math.min(20, (5 - Math.min(5, r.fit.vast)) * 8.8);
  const w2 = Math.min(20, (4 - Math.min(4, r.fit.vast)) * 8.8);
  bijna(r.totaal.wpWarmte, w1 + w2);
  bijna(r.totaal.kwh, w1 / 3.3 + w2 / 4.1);
  bijna(r.totaal.scop, (w1 + w2) / (w1 / 3.3 + w2 / 4.1));
});
test('warmtepomp: volledig elektrisch telt warm water en vermeden vaste gaskosten mee', () => {
  const r = warmtepomp(warmModel(), dag1, dag2, { type: 'volledig', kw: 0, afgifte: 'laag' });
  assert.ok(r.fit); bijna(r.totaal.gasWeg, 9); bijna(r.totaal.vastGas, 2);
  bijna(r.totaal.gasEuro, 9 * 1.5);
  bijna(r.totaal.kwh, (5 - r.fit.vast) * 8.8 / 3.3 + (4 - r.fit.vast) * 8.8 / 4.1 + 2 * r.fit.vast * 8.8 / 2.5);
});
test('warmtepomp: geen stooklijn geeft geen berekend totaal', () => {
  const r = warmtepomp(model([[dag1, { gas: 5 }]], [contract], [[dag1, { tgem: 0 }]]), dag1, dag1, { type: 'hybride', kw: 4, afgifte: 'laag' });
  assert.equal(r.fit, null); assert.equal(r.totaal, null);
});
