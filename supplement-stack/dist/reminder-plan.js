import { applyDay } from './adaptive.js?v=21n';
import { recommended } from './data.js?v=7e';
import { cleanDate, units, waterPlan } from './store.js?v=21n';

export function pendingTimes(day, water, choices) {
  const volumes = new Map();
  const minutes = new Map();
  function add(at, kind) {
    minutes.set(at, (minutes.get(at) || 0) | kind);
  }
  if (choices.water) {
    for (const w of water.remaining) {
      if (w.at >= water.now && !w.warning && w.at>=(water.routine?.wake??0) &&
          w.at<(water.routine?.bed??2880) && (w.to??w.at)<=(water.routine?.bed??2880)) {
        add(w.at, 1);
        volumes.set(w.at, (volumes.get(w.at) || 0) + w.ml);
      }
    }
  }
  if (choices.pills) {
    for (const item of units(day)) {
      if (
        item.minute >= water.now &&
        !item.review &&
        !item.extra &&
        !day.checks[item.id] &&
        !day.skip[item.id]
      )
        add(item.minute, 2);
    }
  }
  return [...minutes].sort(([a], [b]) => a - b).map(([at, mask]) => [at, mask, volumes.get(at) ?? 0]);
}

// Send only local times, categories and optional water amounts. Index 7
// overrides the active date and can extend into the following morning.
export function reminderPlan(state, day, water, choices, now) {
  const days = Array.from({ length: 7 }, (_, weekday) => {
    const date = new Date(2026, 0, 4 + weekday, 0, 0);
    const template = {
      ...state.prefs,
      id: recommended(date),
      bed: state.h.bed,
      checks: {},
      skip: {},
      actual: {},
    };
    applyDay(state, template, { meals: {} });
    const plan = waterPlan(state, template, { water: [], other: [], meals: {} }, date);
    return pendingTimes(template, plan, choices);
  });
  days.push(pendingTimes(day, water, choices));
  // The version distinguishes current intentional times from old unmarked
  // templates. No wake time, vacation flag or other preferences are sent.
  return { scheduleVersion: 18, date: cleanDate(now), zone: Intl.DateTimeFormat().resolvedOptions().timeZone, days };
}
