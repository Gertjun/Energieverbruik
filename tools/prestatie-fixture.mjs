// WP5.17: identieke, volledig synthetische invoer voor Node en browser.
export function csvMetKwartierstanden(dagen) {
  const regels = ['time,import t1,import t2,export t1,export t2'];
  const start = Date.UTC(2020, 0, 1);
  for (let kwartier = 0; kwartier <= dagen * 96; kwartier++) {
    const tijd = new Date(start + kwartier * 900_000).toISOString().slice(0, 19).replace('T', ' ');
    regels.push(`${tijd},${kwartier / 16},0,0,0`);
  }
  return regels.join('\n');
}
