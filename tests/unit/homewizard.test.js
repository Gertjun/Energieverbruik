import test from 'node:test';
import assert from 'node:assert/strict';
import { leesHomeWizard } from '../../js/energie/import-homewizard.js';

function csvMetUurstanden() {
  const regels = ['time,import t1,import t2,export t1,export t2'];
  for (let uur = 0; uur <= 24; uur++) {
    const dag = uur === 24 ? '2026-01-02' : '2026-01-01';
    const tijd = `${dag} ${String(uur % 24).padStart(2, '0')}:00:00`;
    regels.push(`${tijd},${uur},0,0,0`);
  }
  return regels.join('\n');
}

test('HomeWizard-uurstanden worden omgezet naar 24 uurwaarden en dagtotalen', () => {
  const result = leesHomeWizard(csvMetUurstanden());
  assert.equal(result.soort, 'stroom');
  assert.equal(result.dagen.length, 1);
  assert.equal(result.dagen[0].datum, '2026-01-01');
  assert.equal(result.dagen[0].afname, 24);
  assert.equal(result.dagen[0].terug, 0);
  assert.equal(result.dagen[0].uurAfname.length, 24);
  assert.equal(result.dagen[0].uurAfname.reduce((sum, value) => sum + value, 0), 24);
  assert.equal(result.vanaf, '2026-01-01');
  assert.equal(result.tot, '2026-01-01');
});

test('HomeWizard-import geeft een begrijpelijke fout bij een onbekend CSV-formaat', () => {
  assert.throws(
    () => leesHomeWizard('datum,waarde\n2026-01-01,12'),
    /Dit lijkt geen HomeWizard-export/,
  );
});

test('HomeWizard-import weigert een bestand zonder meterstanden', () => {
  assert.throws(
    () => leesHomeWizard('time,import t1,import t2,export t1,export t2\n'),
    /Het bestand is leeg/,
  );
});
test('HomeWizard telt ongeldige kalenderdagen, uren en minuten als afwijzing', () => {
  const csv = [
    csvMetUurstanden(),
    '2026-02-29 00:00:00,999,0,0,0',
    '2026-01-02 24:00:00,999,0,0,0',
    '2026-01-01 02:60:00,999,0,0,0',
  ].join('\n');
  const result = leesHomeWizard(csv);
  assert.deepEqual(result.ongeldig, {
    aantal: 3, voorbeelden: ['regel 27', 'regel 28', 'regel 29'],
  });
  assert.equal(result.dagen.length, 1);
  assert.equal(result.dagen[0].afname, 24);
  assert.deepEqual(result.gatDagen, []);
});

test('HomeWizard behoudt een geldige schrikkeldag en rapporteert ontbrekende uren', () => {
  const result = leesHomeWizard([
    'time,total gas',
    '2028-02-29 00:00:00,100',
    '2028-03-01 00:00:00,112',
  ].join('\n'));
  assert.equal(result.ongeldig.aantal, 0);
  assert.equal(result.dagen[0].datum, '2028-02-29');
  assert.equal(result.dagen[0].gas, 12);
  assert.deepEqual(result.gatDagen, ['2028-02-29']);
});

test('HomeWizard rapporteert fysieke regelnummers bij lege regels in de CSV', () => {
  const csv = ['', csvMetUurstanden(), '  ', '2026-01-02 24:00:00,999,0,0,0', ''].join('\r\n');
  const result = leesHomeWizard(csv);
  assert.equal(result.regels, 26);
  assert.deepEqual(result.ongeldig, { aantal: 1, voorbeelden: ['regel 29'] });
  assert.equal(result.dagen[0].afname, 24);
});

test('HomeWizard beschrijft afwijzingen als er geen geldige meterstanden zijn', () => {
  const csv = 'time,total gas\n\n2026-02-29 00:00:00,1\n2026-02-28 99:00:00,2';
  assert.throws(() => leesHomeWizard(csv),
    /geen geldige meterstanden.*2 afgewezen: regel 3, regel 4/);
});

test('HomeWizard laat lege gasmetingen buiten de afgewezen regels', () => {
  assert.throws(() => leesHomeWizard('time,total gas\n2026-01-01 00:00:00,'),
    { message: 'Er staan geen meterstanden in dit bestand.' });
});

test('WP5.17: hergebruik kalendercontrole behoudt afwijzingen per fysieke regel en tijd', () => {
  const csv = [
    csvMetUurstanden(),
    '2026-02-29 00:00:00,999,0,0,0',
    '2026-02-29 00:15:00,999,0,0,0',
    '2026-01-01 01:60:00,999,0,0,0',
    '2026-01-01 01:00:00,1,0,0,0',
    '2026-02-29 00:30:00,999,0,0,0',
    '2026-01-01 24:00:00,999,0,0,0',
    '2026-01-01 02:00:00,2,0,0,0',
  ].join('\n');
  const result = leesHomeWizard(csv);
  assert.deepEqual(result.ongeldig, {
    aantal: 5, voorbeelden: ['regel 27', 'regel 28', 'regel 29', 'regel 31', 'regel 32'],
  });
  assert.equal(result.dubbeleTijden, 2);
  assert.deepEqual(result.dagen, leesHomeWizard(csvMetUurstanden()).dagen);
  assert.equal(result.regels, 32);
});

test('WP5.17: kalendercontrole heeft geen toestand tussen verschillende imports', () => {
  const geldig = 'time,total gas\n2028-02-29 00:00:00,100\n2028-03-01 00:00:00,112';
  const ongeldig = 'time,total gas\n2100-02-29 00:00:00,1\n2100-02-29 00:15:00,2';
  const eerste = leesHomeWizard(geldig);
  assert.throws(() => leesHomeWizard(ongeldig), /2 afgewezen: regel 2, regel 3/);
  assert.deepEqual(leesHomeWizard(geldig), eerste);
});
