import { dayKey, defaultPrefs, recommended, scenario } from './data.js?v=7e';
const KEY = 'lorenzo-stack-v2';
export function load(storage, now) {
  let saved = {},
    legacy = {};
  try {
    saved = JSON.parse(storage.getItem(KEY)) || {};
  } catch {}
  try {
    legacy = JSON.parse(storage.getItem('lorenzo-stack-v1')) || {};
  } catch {}
  const prefs = { ...defaultPrefs };
  for (const key of Object.keys(prefs)) {
    const value = saved.prefs?.[key] ?? legacy[key];
    if (typeof value === typeof prefs[key] && (typeof value !== 'number' || Number.isFinite(value)))
      prefs[key] = value;
  }
  for (const [key, min, max] of [
    ['half', 2, 9],
    ['diameter', 10, 32],
    ['depth', 10, 42],
    ['tyLength', 9, 35],
    ['tyWidth', 3, 15],
  ]) {
    prefs[key] = Math.min(max, Math.max(min, prefs[key]));
  }
  const days =
    saved.days && typeof saved.days === 'object' && !Array.isArray(saved.days) ? saved.days : {};
  const key = dayKey(now);
  if (!days[key] && legacy.date === key && scenario(legacy.id))
    days[key] = { id: legacy.id, checks: legacy.checks || {}, packed: {} };
  return { prefs, days };
}
export function openDay(state, date) {
  const key = dayKey(date);
  let day = state.days[key];
  if (!day || !scenario(day.id))
    day = state.days[key] = { id: recommended(date), checks: {}, packed: {} };
  day.checks ||= {};
  day.packed ||= {};
  if (day.checks.d3 || day.checks.k2) day.checks.d3 = day.checks.k2 = true;
  return day;
}
export function amount(dose, elapsedHours, absorption, elimination, lag = 0) {
  const u = elapsedHours - lag;
  if (u <= 0) return 0;
  const ka = Math.LN2 / absorption,
    ke = Math.LN2 / elimination;
  if (Math.abs(ka - ke) < 1e-9) return dose * ka * u * Math.exp(-ke * u);
  return ((dose * ka) / (ka - ke)) * (Math.exp(-ke * u) - Math.exp(-ka * u));
}
export function exposure(list, id, minute, half = 5) {
  return list.reduce((sum, dose) => {
    if (dose.supplement !== id) return sum;
    const hours = (minute - dose.minute) / 60;
    return (
      sum +
      (id === 'caffeine'
        ? amount(dose.amount, hours, 0.2, half)
        : amount(dose.amount, hours, 0.25, 65 / 60, 1 / 6))
    );
  }, 0);
}
