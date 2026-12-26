import { calendarMap } from './backup.js?v=21n';
import { loggedMinute, applyDay, adaptWater, doseSchedule, nightEnd } from './adaptive.js?v=21n';
import { load, openDay, exposure } from './model.js?v=7e';
import {
  dayKey,
  entries,
  plan,
  scenario,
  defaultPrefs,
  TIMES,
  clock,
  recommended,
} from './data.js?v=7e';
import { hydrationStore, hydrationPrefs, cleanTrip, sweatSummary } from './hydration-plan.js?v=18';

export const KEY = 'lorenzo-planner-v3';
export const shift = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
export const cleanDate = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
export const parseDate = (s) =>
  new Date(...s.split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))), 12);
const minute = (n) => Number.isInteger(n) && n >= 0 && n < 2880;
const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const fail = () => {
  throw new Error('Invalid backup');
};
const validTimes = (times) => obj(times) && Object.keys(TIMES).every((key) => minute(times[key]));
export function decode(raw) {
  const x = JSON.parse(raw);
  if (x?.version !== 3 || ![x.days, x.hdays, x.h, x.prefs, x.options].every(obj)) fail();
  for (const [key, initial] of Object.entries(defaultPrefs))
    if (typeof initial !== typeof x.prefs[key]) fail();
  if (
    !validTimes(x.prefs.times) ||
    !['light', 'dark', 'system'].includes(x.options.theme) ||
    typeof x.options.medicine !== 'string'
  )
    fail();
  for (const [key, item] of Object.entries(x.days)) {
    if (
      !/^\d{4}-\d{1,2}-\d{1,2}$/.test(key) ||
      !scenario(item.id) ||
      !obj(item.checks) ||
      !obj(item.packed)
    )
      fail();
    if (item.times && !validTimes(item.times)) fail();
    if (item.actual && (!obj(item.actual) || !Object.values(item.actual).every(minute))) fail();
    for (const map of [item.moves, item.waterMoves]) {
      if (
        map &&
        (!obj(map) ||
          Object.values(map).some(
            (v) =>
              !obj(v) ||
              !minute(v.at) ||
              (map === item.waterMoves && (!Number.isInteger(v.ml) || v.ml < 1 || v.ml > 5000)),
          ))
      )
        fail();
    }
    if (
      item.amounts &&
      (!obj(item.amounts) ||
        Object.values(item.amounts).some((n) => !Number.isFinite(n) || n <= 0 || n > 1e6))
    )
      fail();
    if (
      item.offsets &&
      (!obj(item.offsets) ||
        Object.values(item.offsets).some((o) => !Number.isInteger(o) || Math.abs(o) > 900))
    )
      fail();
    if (item.assumed && (!obj(item.assumed) || !Object.values(item.assumed).every(minute))) fail();
    for (const key of ['routine','inactiveRoutine']) {
      if (item[key]==null) continue;
      if (!obj(item[key])) fail();
      const input = item[key];
      const clean = hydrationPrefs(input);
      const routine = item[key] = {};
      for (const k of [
        'activity',
        'wake',
        'bed',
        'breakfast',
        'kiwiTime',
        'weekdayStart',
        'sundayStart',
        'duration',
        'extra',
        'heat',
        'bathroom',
      ])
        if (k in input) routine[k] = clean[k];
      for (const k of ['dinner', 'evening']) if (minute(input[k])) routine[k] = input[k];
      for (const [k,v] of Object.entries(input)) {
        if (/^(lunch|extra[0-9a-z]+)$/.test(k) && minute(v)) routine[k]=v;
      }
      if (['light', 'normal', 'hard'].includes(input.intensity))
        routine.intensity = input.intensity;
      if (['normal', 'heavy'].includes(input.sweat)) routine.sweat = input.sweat;
    }
    if (item.skip && !obj(item.skip)) fail();
    if (item.activityToday) {
      if (!obj(item.activityToday)) fail();
      const clean = hydrationPrefs(item.activityToday);
      item.activityToday = Object.fromEntries(
        ['activity', 'weekdayStart', 'sundayStart', 'duration', 'extra'].map((k) => [k, clean[k]]),
      );
    }
    if (item.bed !== undefined && !minute(item.bed)) fail();
  }
  for (const [key, item] of Object.entries(x.hdays)) {
    if (
      !/^\d{4}-\d{1,2}-\d{1,2}$/.test(key) ||
      !Array.isArray(item.water) ||
      !obj(item.meals) ||
      !Array.isArray(item.other ?? [])
    )
      fail();
    for (const drink of [...item.water, ...(item.other ?? [])])
      if (!minute(drink.at) || !Number.isInteger(drink.ml) || drink.ml < 1 || drink.ml > 5000) fail();
    for (const meal of Object.values(item.meals))
      if (!minute(meal.at) || ![meal.milk, meal.solid].every(Number.isFinite)) fail();
    if (
      item.training &&
      (!minute(item.training.start) ||
        !minute(item.training.end) ||
        item.training.end <= item.training.start ||
        (item.training.measurements!=null && !sweatSummary(item.training.measurements,item.training.end-item.training.start)))
    )
      fail();
    if (item.sleep !== undefined && !['clear', 'once', 'more'].includes(item.sleep)) fail();
    if (item.energy !== undefined && ![1, 2, 3, 4, 5].includes(item.energy)) fail();
  }
  if (!validTimes(x.prefs.times) || Object.keys(x.prefs.times).length !== 4) fail();
  if (x.stock) {
    if (!obj(x.stock)) fail();
    for (const item of Object.values(x.stock)) {
      if (
        typeof item.from !== 'string' ||
        !/^[0-9]{4}-[0-9]{1,2}-[0-9]{1,2}$/.test(item.from) ||
        !Number.isFinite(item.amount)
      )
        fail();
    }
  }
  x.h = { ...hydrationPrefs(x.h), fixedDinner: x.h.fixedDinner === true };
  if (x.options.trip != null) {
    if(!obj(x.options.trip)) fail();
    x.options.trip = cleanTrip(x.options.trip);
  }
  if (nightEnd(x.h.bed, x.h.wake) - x.h.wake < 120) fail();
  const validated = load({ getItem: (key) => (key === 'lorenzo-stack-v2' ? raw : null) }, new Date());
  x.prefs = { ...validated.prefs, times: x.prefs.times, fixedBreakfast: !!x.prefs.fixedBreakfast };
  x.days = calendarMap(x.days);
  x.hdays = calendarMap(x.hdays);
  return x;
}
export function read(storage, now) {
  const raw = storage?.getItem(KEY);
  if (raw) return decode(raw);
  const s = load(storage, now);
  const h = hydrationStore(storage);
  s.prefs.times = { ...TIMES };
  for (const day of Object.values(s.days)) {
    day.packed ||= {};
    day.checks ||= {};
    day.early = s.prefs.early;
    day.evening = s.prefs.evening;
    day.times = { ...TIMES };
    day.bed = h.prefs.bed;
  }
  return {
    ...s,
    h: h.prefs,
    hdays: h.days,
    version: 3,
    options: { theme: 'dark', medicine: '', reminders: false },
  };
}
export function today(s, now) {
  const d = openDay(s, now);
  d.weekday = now.getDay();
  d.actual ||= {};
  d.skip ||= {};
  const record = (s.hdays[dayKey(now)] ??= { water: [], meals: {} });
  for (const x of entries(plan('tyro-double', { ...d, evening: true }))) {
    if (d.checks[x.id] && d.actual[x.id] == null) (d.assumed ??= {})[x.id] ??= x.minute;
  }
  applyDay(s, d, record);
  record.other ||= [];
  record.bedtime = d.bed;
  record.reduced = d.bed - 120;
  return { d, record };
}
export function schedule(d) {
  return doseSchedule(d);
}
// Keep an already logged item visible when a scenario removes its slot.
export function doses(d) {
  const base = entries(schedule(d));
  const extras = entries(plan('tyro-double', { ...d, evening: true })).filter(
    (item) => d.checks[item.id] && !base.some((x) => x.id === item.id),
  );
  return [...base, ...extras.map((item) => ({ ...item, extra: true }))];
}
export const units = (d) => doses(d).filter((item) => item.id !== 'k2');
const checkedDoses = (d, at) =>
  doses(d)
    .filter((item) => d.checks[item.id])
    .map((item) => ({
      ...item,
      logged: true,
      ...(d.actual?.[item.id] == null ? {assumed:true} : {}),
      amount: d.amounts?.[item.id] ?? item.amount,
      minute: at(d, item.id) ?? item.minute,
    }))
    .sort((a, b) => a.minute - b.minute);
export const taken = (d) => checkedDoses(d, loggedMinute);
export const wallDoses = (d) => d ? checkedDoses(d, (day, id) => day.actual?.[id] ?? day.assumed?.[id]) : [];
export function forecast(d, now, onlyLogged = false) {
  const later = onlyLogged
    ? []
    : doses(d).filter(
        (item) => !d.checks[item.id] && !d.skip?.[item.id] && !item.review && item.minute >= now,
      );
  return [...taken(d), ...later].sort((a, b) => a.minute - b.minute);
}
// Offset in Date.getTimezoneOffset() minutes at a saved wall time, including
// overnight minutes. Use the earlier repeated time and advance over a DST gap.
function wallOffset(date, minute, zone, fallback) {
  if (typeof zone !== 'string' || !zone) return fallback;
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    });
    const wall = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 0, minute);
    const offsetAt = (ms) => {
      const p = Object.fromEntries(fmt.formatToParts(ms).map(part => [part.type, +part.value]));
      return (ms - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)) / 60000;
    };
    const before = offsetAt(wall - 86400000);
    const offset = offsetAt(wall + before * 60000);
    return offset === before || offsetAt(wall + offset * 60000) === offset ? offset : before;
  } catch { return fallback; } // Old or unrecognised IANA identifier.
}
function savedOffset(d, date, id) {
  const at = d.actual?.[id];
  if (at == null) return;
  return d.offsets?.[id] ?? wallOffset(date, at, d.zones?.[id]);
}
// Bedtime has no zone of its own. Use the last recorded dose's zone, then
// its fixed offset. Legacy logs without either stay on their saved clock.
export function historyDoses(s, date) {
  const priorDate = shift(date, -1);
  const day = s.days[dayKey(date)];
  const prior = s.prefs.carryover && s.days[dayKey(priorDate)];
  const stamped = (d, when) => wallDoses(d).map(dose => ({
    dose, offset: savedOffset(d, when, dose.id), zone: d.zones?.[dose.id],
  }));
  const current = stamped(day, date), earlier = stamped(prior, priorDate);
  // Compare instants, not local clock readings, when the user travelled.
  const latest = list => list.filter(x => x.offset != null)
    .sort((a,b) => (b.dose.minute + b.offset) - (a.dose.minute + a.offset))[0];
  const last = latest(current) ?? latest(earlier);
  const target = wallOffset(date, day?.bed ?? 1290, last?.zone, last?.offset);
  const project = (list, start) => list.map(({dose, offset}) => ({
    ...dose, minute: start + dose.minute + (offset == null ? 0 : offset - target),
  })).sort((a,b) => a.minute - b.minute);
  return {
    current: project(current, 0),
    historical: project(earlier.filter(x => x.dose.supplement === 'caffeine'), -1440),
  };
}
export function previous(s, now) {
  if (!s.prefs.carryover) return { list: [], label: 'Excluded' };
  const prev = shift(now, -1),
    d = s.days[dayKey(prev)];
  const earlier = d ? wallDoses(d) : s.options?.vacation ? [] : entries(plan(recommended(prev), s.prefs));
  const offset =
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()) -
      new Date(prev.getFullYear(), prev.getMonth(), prev.getDate())) /
    60000;
  return {
    list: earlier
      .filter((x) => x.supplement === 'caffeine')
      .map((x) => {
        // The two offsets already account for DST. Only legacy or assumed
        // entries need the old local midnight-to-midnight interval.
        const saved = d && savedOffset(d, prev, x.id);
        const minute = saved == null ? x.minute - offset : x.minute - 1440 + saved - now.getTimezoneOffset();
        return { ...x, minute };
      }).sort((a,b) => a.minute - b.minute),
    label: d ? 'Yesterday’s logged caffeine' : s.options?.vacation ? 'No previous log' : 'Assumed weekday plan, no record',
  };
}
export function stats(d) {
  const planned = units(d).filter((x) => !x.extra);
  const done = planned.filter((x) => d.checks[x.id]).length;
  return { done, count: planned.length, percent: Math.round((100 * done) / planned.length) };
}
export function waterPlan(s, d, record, now, minute = clock(now)) {
  const markers = forecast(d, minute).map((item) => ({ minute: item.minute, doses: [item] }));
  return adaptWater(s, d, record, minute, markers);
}
export function caffeineAt(s, now, list, t) {
  return exposure([...previous(s, now).list, ...list], 'caffeine', t, s.prefs.half);
}
