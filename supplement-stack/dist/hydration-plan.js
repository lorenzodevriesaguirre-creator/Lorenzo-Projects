import { dayKey, time, TIMES, BED } from './data.js?v=7e';

const activities = {
  school: 'School · no gym',
  weekday: 'Weekday gym',
  rest: 'Rest day',
  sunday: 'Sunday gym',
};
export const defaults = {
  single: 'school',
  double: 'weekday',
  'tyro-single': 'school',
  'tyro-double': 'weekday',
  rest: 'rest',
  vacation: 'rest',
  sunday: 'sunday',
  'sunday-tyro': 'sunday',
};
const school = [
  ['breakfast', 150],
  [450, 250],
  [570, 300],
  [690, 300],
  [780, 250],
  ['kiwi', 250],
];
const evening = [
  ['dinner', 150],
  [1110, 150],
  ['evening', 50],
];
const nonGym = [...school, [945, 200], ['dinner', 150], [1110, 100], ['evening', 50]];
export const templates = {
  school: nonGym,
  weekday: [...school, ['training', 600], ...evening],
  rest: nonGym,
  sunday: [
    ['breakfast', 150],
    [480, 300],
    [600, 300],
    [690, 250],
    ['pretraining', 200],
    ['training', 600],
    ['recovery', 300],
    ['dinner', 150],
    [1110, 100],
    ['evening', 50],
  ],
};
export const foods = {
  tortilla: ['Tortilla at breakfast', 'wraps', 1],
  mozzarella: ['Mozzarella', 'g', 80],
  kiwi: ['Kiwi', 'fruit', 1],
  chicken: ['Chicken breast, raw weight', 'g', 375],
  dinnerWrap: ['Tortilla at dinner', 'wraps', 1],
  marinara: ['Marinara', 'tbsp', 6],
  slaw: ['Coleslaw', 'tbsp', 2.5],
};
export const settings = {
  weight: [57.5, 35, 150, 0.1],
  bottle: [500, 100, 1500, 1],
  extra: [0, -600, 600, 10],
  duration: [120, 15, 360, 1],
  breakfastMilk: [250, 0, 2000, 1],
  dinnerMilk: [250, 0, 2000, 1],
  milkMoisture: [90, 0, 100, 0.1],
  breakfastSolid: [60, 0, 1500, 1],
  kiwiSolid: [65, 0, 1500, 1],
  dinnerSolid: [305, 0, 2500, 1],
};
export const timings = {
  wake: [355, 0, 1020],
  breakfast: [355, 0, 1380],
  kiwiTime: [855, 0, 1439],
  dinnerRest: [1000, 0, 1439],
  dinnerGym: [1060, 0, 1439],
  weekdayStart: [900, 0, 1439],
  sundayStart: [780, 0, 1439],
  bed: [BED, 0, 1439],
};
const minmax = (n, min, max) => Math.min(max, Math.max(min, n));
export const waterTotal = (items) => items.reduce((sum, item) => sum + item.ml, 0);
export const foodTotal = (meals) => meals.reduce((sum, meal) => sum + meal.milk + meal.solid, 0);
export const displayMl = (n) => `${Math.round(n).toLocaleString('en-US')} ml`;
export { activities };

export function hydrationPrefs(raw = {}) {
  const prefs = {};
  for (const [key, [value, min, max]] of Object.entries({ ...settings, ...timings })) {
    prefs[key] = Number.isFinite(raw[key]) ? minmax(raw[key], min, max) : value;
  }
  for (const [key, [, , value]] of Object.entries(foods))
    prefs[key] = Number.isFinite(raw[key]) ? minmax(raw[key], 0, 5000) : value;
  prefs.activity = Object.hasOwn(activities, raw.activity) ? raw.activity : 'auto';
  prefs.heat = ['cool', 'moderate', 'hot'].includes(raw.heat) ? raw.heat : 'moderate';
  prefs.bathroom = raw.bathroom === true;
  prefs.intensity = ['hard', 'light'].includes(raw.intensity) ? raw.intensity : 'normal';
  prefs.sweat = raw.sweat === 'heavy' ? 'heavy' : 'normal';
  prefs.fixedDinner = raw.fixedDinner === true;
  return prefs;
}
export function buildHydration(id, prefs, supplementEvents) {
  const activity = prefs.activity === 'auto' ? defaults[id] : prefs.activity;
  const gym = activity === 'weekday' || activity === 'sunday';
  const start = activity === 'sunday' ? prefs.sundayStart : prefs.weekdayStart;
  const end = start + prefs.duration;
  const bedtime = prefs.bed;
  const reduced = bedtime - 120;
  const wake = Math.min(prefs.wake, reduced);
  const dinner = gym ? prefs.dinnerGym : prefs.dinnerRest;
  // A single percentage converts milk volume to water. The solid estimates
  // scale with the entered portions. The dinner solid estimate is a blended baseline.
  const scaleBreakfast = (prefs.tortilla + prefs.mozzarella / 80) / 2;
  const scaleDinner =
    (prefs.chicken / 375 + prefs.dinnerWrap + prefs.marinara / 6 + prefs.slaw / 2.5) / 4;
  const milk = (volume) => Math.round((volume * prefs.milkMoisture) / 100);
  const meals = [
    {
      id: 'breakfast',
      name: 'Breakfast',
      at: prefs.breakfast,
      milk: milk(prefs.breakfastMilk),
      solid: Math.round(prefs.breakfastSolid * scaleBreakfast),
    },
    {
      id: 'kiwi',
      name: 'Kiwi',
      at: prefs.kiwiTime,
      milk: 0,
      solid: Math.round(prefs.kiwiSolid * prefs.kiwi),
    },
    {
      id: 'dinner',
      name: 'Dinner',
      at: dinner,
      milk: milk(prefs.dinnerMilk),
      solid: Math.round(prefs.dinnerSolid * scaleDinner),
    },
  ];
  const markers = supplementEvents
    .filter((event) => event.doses.length)
    .map((event) => ({
      at: event.minute,
      caffeine: event.doses.some((dose) => dose.supplement === 'caffeine'),
      name: event.doses.map((dose) => dose.name).join(', '),
      doses: event.doses.map((dose) => ({
        id: dose.id,
        name: dose.name,
        amount: dose.amount,
        supplement: dose.supplement,
      })),
    }));
  const shifts = {
    breakfast: prefs.breakfast,
    kiwi: prefs.kiwiTime,
    dinner,
    evening: prefs.evening ?? TIMES.evening,
    pretraining: Math.max(0, start - 45),
    recovery: end + 15,
  };
  let movedEarlier = 0;
  const water = templates[activity]
    .flatMap(([slot, ml]) => {
      if (slot === 'training') {
        const volume = ml + prefs.extra;
        const hours = [];
        for (let at = start; at < end; at += 60) {
          const to = Math.min(at + 60, end);
          const value =
            Math.round((volume * (to - start)) / (end - start)) -
            Math.round((volume * (at - start)) / (end - start));
          hours.push({
            slot: 'training-' + hours.length,
            at,
            to,
            ml: value,
            kind: 'exercise',
            name: 'Training',
          });
        }
        return hours;
      }
      const original = shifts[slot] ?? slot;
      const routine = slot !== 'evening' && slot !== 'recovery';
      const shifted = routine && original >= reduced;
      const at = shifted ? Math.max(wake, reduced - 30 - 20 * movedEarlier++) : Math.max(wake, original);
      const name =
        slot === 'evening'
          ? 'For evening supplements or thirst'
          : slot === 'recovery'
            ? 'After training'
            : shifted
              ? 'Moved earlier'
              : slot === 'pretraining'
                ? 'Before training'
                : 'Routine';
      return [
        {
          slot: String(slot),
          at,
          ml,
          kind: slot === 'evening' ? 'as-needed' : slot === 'recovery' ? 'recovery' : 'routine',
          name,
        },
      ];
    })
    .filter((item) => item.ml > 0)
    .sort((a, b) => a.at - b.at);
  return { activity, wake, bedtime, reduced, gym: gym ? { start, end } : null, water, meals, markers };
}
export function nextPeriod(plan, minute) {
  // Past entries never become a deficit. Later routine volumes do not carry forward.
  return plan.water.find(
    (item) =>
      item.at < plan.bedtime && item.at >= plan.wake && (item.to ? item.to > minute : item.at >= minute),
  );
}
export function previousDate(now) {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return dayKey(yesterday);
}

export function hydrationStore(storage) {
  const key = 'lorenzo-hydration-v1';
  let saved = {};
  try {
    saved = JSON.parse(storage?.getItem(key)) || {};
  } catch {}
  const prefs = hydrationPrefs(saved.prefs);
  const days = saved.days && typeof saved.days === 'object' ? saved.days : {};
  function day(date) {
    if (!Object.hasOwn(days, date)) days[date] = { water: [], meals: {} };
    return days[date];
  }
  function save() {
    try {
      storage?.setItem(key, JSON.stringify({ prefs, days }));
    } catch {}
  }
  return { prefs, days, day, save };
}
export function intakeSnapshot(plan, day, minute = Infinity) {
  const byTime = (item) => item.at <= minute;
  const planned = plan.water.reduce(
    (sum, item) =>
      sum +
      item.ml *
        (item.to ? minmax((minute - item.at) / (item.to - item.at), 0, 1) : Number(byTime(item))),
    0,
  );
  // The actual series uses only recorded water and explicitly logged meals.
  return {
    planned,
    recorded: waterTotal(day.water.filter(byTime)),
    estimated: planned + foodTotal(plan.meals.filter(byTime)),
    loggedCombined:
      waterTotal(day.water.filter(byTime)) + foodTotal(Object.values(day.meals).filter(byTime)),
  };
}
export const periodTime = (item) => (item.to ? `${time(item.at)}–${time(item.to)}` : time(item.at));
