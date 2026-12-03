import test from 'node:test';
import assert from 'node:assert/strict';
import { jaarPrognose } from '../../js/energie/analyse.js';
import { gasPrognose } from '../../js/energie/analyse-gasprognose.js';
import { afgeleid } from '../../js/energie/model.js';
import { addDays, eachDay } from '../../js/energie/tijd.js';

const contract = (van, tot = '') => ({ id: van, van, tot, stroomEb: 0.2, gasLevering: 1 });
function fixture(dagen, contracten, weer = []) {
  return afgeleid({ dagen: dagen.map((x) => ({ ...x, id: x.datum })), contracten,
    weer: weer.map((x) => ({ ...x, id: x.datum })), maanden: [], zon: [], uitgesloten: [] });
}
test('jaarprognose onderscheidt nulverbruik van ontbrekende gasreferentie', () => {
  const p = jaarPrognose(fixture([{ datum: '2026-01-01', afname: 0, terug: 0 }], [contract('2026-01-01')]));
  assert.equal(p.ontbrekend.afname, 0);
  assert.equal(p.ontbrekend.terug, 0);
  assert.equal(p.totaal.echt.afname + p.totaal.geschat.afname, 0);
  assert.equal(p.ontbrekend.gas, 365);
  assert.equal(p.ontbrekend.kosten, 365);
  assert.equal(p.maanden[0].ontbrekend.gas, 31);
  assert.equal(p.ontbrekend.zonderContract, 0);
});
test('jaarprognose bewaart de volledig gedekte synthetische referentie', () => {
  const p = jaarPrognose(fixture([{ datum: '2026-01-01', afname: 4, terug: 0, gas: 2 }], [contract('2026-01-01')]));
  assert.equal(p.ontbrekend.kosten, 0);
  assert.equal(p.ontbrekend.gas, 0);
  assert.equal(p.totaal.echt.afname + p.totaal.geschat.afname, 1460);
  assert.equal(p.totaal.echt.gas + p.totaal.geschat.gas, 730);
  assert.ok(Math.abs(p.totaal.echt.kosten + p.totaal.geschat.kosten - 1022) < 1e-8);
  assert.ok(Math.abs(p.totaal.geschat.kostenGas + p.totaal.geschat.kostenStroom - p.totaal.geschat.kosten) < 1e-8);
});
test('jaarprognose markeert ontbrekende contractdagen inclusief schrikkeldag', () => {
  const p = jaarPrognose(fixture([{ datum: '2024-01-01', afname: 4, terug: 0, gas: 0 }], [contract('2024-03-01')]));
  assert.equal(p.ontbrekend.zonderContract, 60);
  assert.equal(p.ontbrekend.kosten, 60);
  assert.equal(p.ontbrekend.gas, 0);
  assert.equal(p.maanden[1].ontbrekend.kosten, 29);
  assert.equal(p.maanden[2].ontbrekend.kosten, 0);
});
function gasFixture(contracten, januari = []) {
  const dagen = []; const weer = [];
  for (let i = 0; i < 21; i++) {
    const datum = addDays('2025-12-01', i);
    const tgem = i % 12;
    dagen.push({ datum, gas: 1 + 0.2 * (18 - tgem) });
    weer.push({ datum, tgem });
  }
  return fixture([...dagen, ...januari], contracten, weer);
}
test('gasprognose toont geen volledig totaal, band of kosten bij ontbrekende temperatuur', () => {
  const p = gasPrognose(gasFixture([contract('2025-01-01')]), '7', '2026-01-01', { voorspelling: { '2026-01-01': 5 } });
  assert.ok(p.fit);
  assert.equal(p.onbekend, 6);
  assert.equal(p.onbekendToekomst, 6);
  assert.equal(p.totaal, null);
  assert.equal(p.band, null);
  assert.equal(p.kostenCompleet, false);
  assert.ok(p.dagen[0].gas > 0);
  assert.equal(p.dagen[1].gas, null);
});
test('gasprognose met volledig weer maar ontbrekend contract behoudt verbruik', () => {
  const voorspelling = Object.fromEntries([...eachDay('2026-01-01', '2026-01-07')].map((d) => [d, 5]));
  const p = gasPrognose(gasFixture([contract('2025-01-01', '2025-12-31')]), '7', '2026-01-01', { voorspelling });
  assert.equal(p.onbekend, 0);
  assert.equal(p.zonderContract, 7);
  assert.equal(p.kostenCompleet, false);
  assert.ok(p.totaal > 0);
  assert.ok(p.band[0] <= p.totaal && p.totaal <= p.band[1]);
});
test('gasprognose telt geschatte verstreken dagen niet dubbel in de bandbreedte', () => {
  const voorspelling = Object.fromEntries([...eachDay('2026-01-01', '2026-01-31')].map((d) => [d, 5]));
  const p = gasPrognose(gasFixture([contract('2025-01-01')], [{ datum: '2026-01-01', gas: 0 }]), 'maand', '2026-01-31', { voorspelling });
  assert.equal(p.onbekend, 0);
  assert.equal(p.dagen[0].gas, 0);
  assert.equal(p.kostenCompleet, true);
  assert.ok(p.band[0] <= p.totaal && p.totaal <= p.band[1]);
  assert.ok(Math.abs(p.som.kosten - p.totaal) < 1e-8);
});
