// EA-06: structurele grenscontrole, geen automatische datacorrectie.
// De datakwaliteitsengine blijft verantwoordelijk voor verdachte meetwaarden.
const collections = ['dagen', 'weer', 'maanden', 'contracten', 'importen', 'analyses', 'uitgesloten', 'zon'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const timestamp = value => Number.isFinite(value) && value >= 0;
const optionalNumber = value => value == null || Number.isFinite(value);
const optionalObject = value => value == null || object(value);
const optionalText = value => value == null || typeof value === 'string';
const day = value => {
  if (typeof value !== 'string' || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const y = Number(value.slice(0, 4)), m = Number(value.slice(5, 7)), d = Number(value.slice(8, 10));
  // Identiek aan de eerdere UTC-roundtrip, inclusief de afwijzing van
  // 0000–0099 door Date.UTC (die jaren als 1900–1999 interpreteert).
  if (y < 100 || m < 1 || m > 12 || d < 1) return false;
  const max = m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28)
    : ([4, 6, 9, 11].includes(m) ? 30 : 31);
  return d <= max;
};
const month = value => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const hours = value => value == null || (Array.isArray(value) && value.length === 24 && value.every(Number.isFinite));
const numbers = (record, keys) => keys.every(key => optionalNumber(record[key]));

function validRecord(key, r) {
  // Tombstones mogen minimale records zijn; hun identiteit/tijd blijft intact.
  if (!object(r) || typeof r.id !== 'string' || !r.id.trim() || !timestamp(r.updatedAt)) return false;
  if (r.deleted === true) return true;
  if (r.createdAt != null && !timestamp(r.createdAt)) return false;
  if (r.deleted != null && typeof r.deleted !== 'boolean') return false;
  switch (key) {
    case 'dagen':
      return day(r.datum) && numbers(r, ['afname','terug','gas'])
        && ['uurAfname','uurTerug','uurGas'].every(k => hours(r[k]))
        && (r.piek == null || (object(r.piek) && Array.isArray(r.piek.f) && r.piek.f.length === 3
          && r.piek.f.every(Number.isFinite) && optionalText(r.piek.t)));
    case 'weer': return day(r.datum) && numbers(r, ['tgem','tmin','tmax']);
    case 'maanden': return month(r.maand) && numbers(r, ['zon','termijn']);
    case 'zon': return day(r.datum) && optionalNumber(r.zon);
    case 'contracten':
      return day(r.van) && (r.tot == null || r.tot === '' || day(r.tot))
        && optionalText(r.naam) && numbers(r, ['stroomEb','gasLevering','gasEb'])
        && ['stroomLevering','vastStroom','vastGas','terug'].every(k => optionalObject(r[k]));
    case 'importen':
      return optionalText(r.soort) && optionalText(r.bestand) && optionalObject(r.rapport) && optionalObject(r.herstel);
    case 'analyses': return optionalText(r.naam) && optionalObject(r.config);
    case 'uitgesloten': return day(r.van) && day(r.tot) && optionalText(r.reden);
    default: return false;
  }
}

/** Controleer ook oude payloads vóór migrate; geen velden aanvullen of verwijderen. */
export function validatePayload(data) {
  if (!object(data)) return false;
  if (data.schema != null && (!Number.isSafeInteger(data.schema) || data.schema < 1)) return false;
  // De oorspronkelijke energiecollecties identificeren de app. Een willekeurige
  // lege of vreemde kluis mag niet als een nieuwe energieadministratie verschijnen.
  if (!Array.isArray(data.dagen) || !Array.isArray(data.contracten)) return false;
  for (const key of collections) {
    const records = data[key];
    if (records == null) continue; // oude schema's worden door migrate aangevuld
    if (!Array.isArray(records)) return false;
    const ids = new Set();
    for (const r of records) {
      if (!validRecord(key, r) || ids.has(r.id)) return false;
      ids.add(r.id);
    }
  }
  const i = data.instellingen;
  return i == null || (object(i) && optionalText(i.plaats) && numbers(i, ['lat','lon'])
    && (i.updatedAt == null || timestamp(i.updatedAt)));
  // De Core-schema/version gate blijft verantwoordelijk voor toekomstige schema's.
}
