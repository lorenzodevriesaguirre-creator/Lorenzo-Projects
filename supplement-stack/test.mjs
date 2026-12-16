import assert from 'node:assert/strict';
import { plan, scenarios } from './dist/data.js';
import {
  buildHydration,
  hydrationPrefs,
  waterTotal,
  foodTotal,
  nextPeriod,
  intakeSnapshot,
  previousDate,
  hydrationStore,
} from './dist/hydration-plan.js';
import { drawHydration } from './dist/hydration-chart.js';
const prefs = hydrationPrefs();
const expected = [2000, 2450, 2000, 2450, 2000, 2400, 2400];
for (const [i, s] of scenarios.entries())
  for (const early of [false, true])
    for (const evening of [false, true]) {
      const events = plan(s.id, { early, evening });
      const graph = buildHydration(s.id, prefs, events);
      assert.equal(waterTotal(graph.water), expected[i]);
      assert.equal(foodTotal(graph.meals), 880);
      assert.equal(
        graph.meals.reduce((total, m) => total + m.milk, 0),
        450,
      );
      assert.equal(
        graph.meals.reduce((total, m) => total + m.solid, 0),
        430,
      );
      assert.equal(graph.meals.find((m) => m.id === 'dinner').at, graph.gym ? 1060 : 1000);
      assert.equal(graph.meals.find((m) => m.id === 'kiwi').at, 855);
      assert.equal(graph.reduced, 1170);
      const all = graph.markers.flatMap((m) => m.doses.map((d) => [d.id, m.at]));
      assert.deepEqual(
        all,
        events.flatMap((e) => e.doses.map((d) => [d.id, e.minute])),
      );
      if (s.id === 'sunday-tyro')
        assert.deepEqual(
          all.filter(([id]) => id === 'tyrosine'),
          [['tyrosine', early ? 450 : 690]],
        );
      assert.equal(nextPeriod(graph, 1289), undefined);
      assert.equal(nextPeriod(graph, 1229).ml, 50);
    }
const adjusted = buildHydration(
  'double',
  { ...prefs, activity: 'rest', bed: 1260, dinnerRest: 980, dinnerMilk: 300 },
  plan('double', { early: false, evening: true }),
);
assert.equal(adjusted.reduced, 1140);
assert.equal(waterTotal(adjusted.water), 2000);
assert.equal(adjusted.meals.at(-1).at, 980);
assert.equal(foodTotal(adjusted.meals), 925);
assert.equal(adjusted.markers.filter((m) => m.caffeine).length, 2);
const sunday = buildHydration(
  'single',
  { ...prefs, activity: 'sunday', duration: 75, extra: 50, sundayStart: 810 },
  plan('single', { evening: true }),
);
assert.deepEqual(sunday.gym, { start: 810, end: 885 });
assert.equal(
  sunday.water.filter((item) => item.kind === 'exercise').reduce((a, b) => a + b.ml, 0),
  650,
);
assert.equal(nextPeriod(sunday, 820).kind, 'exercise');
const storage = {
  getItem() {
    return this.saved;
  },
  setItem(k, v) {
    this.saved = v;
  },
};
let store = hydrationStore(storage);
store.prefs.bottle = 750;
const day = store.day('2026-12-5');
day.water.push({ at: 500, ml: 250 });
day.meals.breakfast = { ...sunday.meals[0] };
store.save();
store = hydrationStore(storage);
assert.equal(store.prefs.bottle, 750);
assert.deepEqual(store.day('2026-12-6'), { water: [], meals: {} });
assert.equal(previousDate(new Date(2026, 11, 6, 8)), '2026-12-5');
assert.deepEqual(intakeSnapshot(sunday, store.day('2026-12-5')), {
  planned: 2450,
  estimated: 3330,
  recorded: 250,
  loggedCombined: 535,
});
for (const mode of ['distribution', 'cumulative', 'breakdown'])
  assert.ok(drawHydration(mode, sunday, day, 280).length > 100);
console.log(
  'Passed seven scenarios, 28 supplement combinations, meal totals, activity overrides, sleep timing, logging and rollover.',
);

import {
  read,
  decode,
  today,
  taken,
  forecast,
  waterPlan,
  caffeineAt,
  previous,
  shift,
  units,
} from './dist/store.js';
import { dayKey, entries, total } from './dist/data.js';
import { amount } from './dist/model.js';
import { fitCapsules } from './dist/carry.js';
const date = new Date(2026, 11, 12, 11);
const legacy = {
  getItem(k) {
    if (k === 'lorenzo-stack-v2')
      return JSON.stringify({
        prefs: { half: 7, early: true },
        days: { '2026-12-12': { checks: { d3: true }, packed: {}, id: 'double' } },
      });
    if (k === 'lorenzo-hydration-v1')
      return JSON.stringify({
        prefs: { bottle: 700 },
        days: { '2026-12-12': { water: [{ ml: 325, at: 500 }], meals: {} } },
      });
  },
};
const state = read(legacy, date),
  current = today(state, date);
assert.equal(state.prefs.half, 7);
assert.equal(current.d.checks.k2, true);
assert.equal(current.record.water[0].ml, 325);
assert.equal(state.h.bottle, 700);
for (let i = 0; i < 7; i++) {
  const id = scenarios[i].id;
  current.d.id = id;
  assert.equal(units(current.d).filter((x) => x.carry).length, [2, 3, 3, 4, 0, 2, 3][i]);
  assert.equal(total(entries(plan(id, state.prefs)), 'caffeine'), [100, 200, 100, 200, 0, 100, 100][i]);
  const p = waterPlan(state, current.d, current.record, date);
  assert.equal(p.target, expected[i]);
  assert.ok(p.recorded + waterTotal(p.remaining) <= p.target);
}
current.d.id = 'double';
current.d.checks['caff-am'] = true;
current.d.actual['caff-am'] = 500;
assert.equal(total(forecast(current.d, 600), 'caffeine'), 100);
current.d.actual['caff-am'] = 450;
assert.match(units(current.d).find((x) => x.id === 'caff-noon').review, /bedtime/);
current.d.half = 5;
assert.equal(total(forecast(current.d, 700), 'caffeine'), 100);
assert.equal(total(forecast(current.d, 600), 'caffeine'), 200);
assert.equal(taken(current.d).at(-1).minute, 450);
for (const half of [2, 5, 9]) {
  const formula = (dose, u, ka, ke) =>
    ((dose * ka) / (ka - ke)) * (Math.exp(-ke * u) - Math.exp(-ka * u));
  const calc = (m) => formula(100, (1290 - m) / 60, Math.log(2) / 0.2, Math.log(2) / half);
  state.prefs.half = half;
  assert.ok(
    Math.abs(caffeineAt(state, date, forecast(current.d, 600), 1290) - calc(450) - calc(690)) < 1e-9,
  );
  assert.equal(amount(200, 1 / 6, 0.25, 1.2, 1 / 6), 0);
  assert.ok(
    Math.abs(
      amount(200, 1, 0.25, 1.2, 1 / 6) - formula(200, 5 / 6, Math.log(2) / 0.25, Math.log(2) / 1.2),
    ) < 1e-9,
  );
}
state.prefs.carryover = true;
assert.equal(previous(state, shift(date, 1)).list[0].minute, -990);
for (let i = 1; i <= 35; i++) {
  const next = today(state, shift(date, i));
  assert.deepEqual(next.record.water, []);
  assert.deepEqual(next.d.checks, {});
  assert.equal(next.d.id, ['rest', 'sunday', 'double', 'single', 'double', 'single', 'double'][i % 7]);
}
const restored = decode(JSON.stringify(state));
assert.equal(restored.days[dayKey(date)].actual['caff-am'], 450);
assert.equal(restored.hdays[dayKey(date)].water[0].ml, 325);
assert.throws(() => decode('{}'));
assert.equal(fitCapsules(19.4, 6.5, 2, 16.5, 19).segments.length, 2);
assert.ok(fitCapsules(19.4, 6.5, 2, 10, 10).gap < 0);
console.log(
  'PASS migration, 35 rollovers, local backup, carry, repeat dosing, lag, half-lives, logged times and bedtime.',
);
