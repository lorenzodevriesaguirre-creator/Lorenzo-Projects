import assert from 'node:assert/strict';
import { read, today, waterPlan, forecast, taken, units, decode } from './dist/store.js';
import { dayKey, scenarios, total } from './dist/data.js';
import { localDay } from './dist/adaptive.js';
import { exposure, amount } from './dist/model.js';
import { foodTotal, waterTotal, intakeSnapshot } from './dist/hydration-plan.js';
import { reminderPlan } from './dist/reminder-plan.js';
import { drawHydration } from './dist/hydration-chart.js';

const date = new Date(2026, 11, 14, 7);
let n = 0;
for (const { id } of scenarios) {
  const state = read(null, date);
  const { d, record } = today(state, date);
  d.id = id;
  const derive = (minute) => {
    today(state, date);
    const p = waterPlan(state, d, record, date, minute);
    assert.deepEqual(p, waterPlan(state, d, record, date, minute));
    assert.equal(p.forecast, p.recorded + waterTotal(p.remaining));
    assert.equal(intakeSnapshot(p, record).planned, p.forecast);
    assert.equal(new Set(p.remaining.map((w) => w.slot)).size, p.remaining.length);
    assert.equal(new Set(units(d).map((x) => x.id)).size, units(d).length);
    assert(p.water.every((w) => w.ml > 0 && w.at >= 0 && w.at < 2880 && (!w.to || w.to > w.at)));
    assert.equal(foodTotal(p.meals), intakeSnapshot(p, record).estimated - p.forecast);
    assert(p.remaining.every((w) => !w.skipped && w.index < 0 && (w.to ?? w.at) >= minute));
    assert(
      p.remaining.every(
        (w) => w.manual || w.at < p.reduced || ['exercise', 'recovery'].includes(w.kind) || w.ml <= 50,
      ),
    );
    n++;
    return p;
  };
  const original = structuredClone(state.h);
  assert.equal(
    derive(0).target,
    [2000, 2450, 2000, 2450, 2000, 2400, 2400][scenarios.findIndex((x) => x.id === id)],
  );
  d.routine = { wake: 475, breakfast: 510, activity: 'rest' };
  assert.equal(derive(475).meals[0].at, 510);
  assert.equal(d.times.breakfast, 510);
  d.actual.creatine = 460;
  d.checks.creatine = true;
  d.amounts = { creatine: 4 };
  record.meals.breakfast = { at: 480, milk: 220, solid: 55 };
  assert.equal(derive(480).meals[0].at, 480);
  assert.equal(d.times.breakfast, 480);
  assert.equal(taken(d)[0].minute, 460);
  assert.equal(total(forecast(d, 480), 'creatine'), 4);
  for (const weekdayStart of [630, 900, 1080, 1170, 1330]) {
    Object.assign(d.routine, { activity: 'weekday', weekdayStart });
    const p = derive(510);
    assert.equal(p.gym.start, weekdayStart);
    assert(p.remaining.some((w) => w.kind === 'exercise' && w.at === weekdayStart));
    assert(p.remaining.some((w) => w.kind === 'recovery' && w.at >= p.gym.end));
    assert(p.remaining.some((w) => w.name === 'Before training' && w.at === weekdayStart - 45));
  }
  d.routine.dinner = 1001;
  assert.equal(derive(510).meals.at(-1).at, 1001);
  d.routine.activity = 'rest';
  assert(!derive(510).gym);
  assert(!derive(510).remaining.some((w) => w.kind === 'exercise'));
  record.water = [{ id: '1', at: 540, ml: 500 }];
  assert(derive(540).remaining.every((w) => w.at >= 615));
  record.water[0].ml = 350;
  assert.equal(derive(541).recorded, 350);
  record.water = [];
  assert.equal(derive(541).recorded, 0);
  record.water = [{ ml: 2500, at: 540 }];
  assert.equal(derive(541).remaining.length, 0);
  record.water = [];
  d.mealSkip = { kiwi: true };
  assert(!derive(600).meals.some((m) => m.id === 'kiwi'));
  d.moves = { mg: { at: 1210, locked: true } };
  d.waterMoves = { dinner: { at: 1235, ml: 200, locked: true } };
  for (const bed of [1260, 1290, 1350, 1380, 1410, 30]) {
    d.routine.bed = bed;
    const p = derive(660);
    assert.equal(p.reduced, (bed < 475 ? 1440 : 0) + bed - 120);
    assert.equal(d.times.evening, p.reduced + 60);
    assert.equal(units(d).find((x) => x.id === 'mg').minute, 1210);
    assert(p.remaining.some((x) => x.at === 1235 && x.locked));
  }
  assert.equal(localDay(state, new Date(2026, 11, 15, 0, 15)).minute, 1455);
  assert.equal(localDay(state, new Date(2026, 11, 15, 0, 31)).minute, 31);
  d.routine = { activity: 'weekday', weekdayStart: 840 };
  record.training = { start: 856, end: 910 };
  const finished = derive(912);
  assert.equal(finished.gym.end, 910);
  assert(!finished.remaining.some((x) => x.kind === 'exercise'));
  delete record.training;
  d.id = 'tyro-double';
  d.actual['caff-am'] = 565;
  d.amounts['caff-am'] = 85;
  d.checks['caff-am'] = true;
  d.skip.tyrosine = true;
  const p = derive(600);
  const upcoming = forecast(d, 600);
  assert.equal(total(upcoming, 'caffeine'), 85);
  assert.equal(total(upcoming, 'tyrosine'), 0);
  assert.equal(exposure(upcoming, 'caffeine', d.bed, 5), amount(85, (d.bed - 565) / 60, 0.2, 5));
  assert(!reminderPlan(state, d, p, { pills: true }, date).days[7].some(([at]) => at === 690));
  d.id = 'sunday-tyro';
  d.skip.tyrosine = false;
  d.checks.tyrosine = true;
  d.actual.tyrosine = 450;
  state.prefs.early = false;
  derive(600);
  assert.equal(total(forecast(d, 600), 'tyrosine'), 500);
  assert.equal(total(forecast(d, 600), 'caffeine'), 85);
  assert.deepEqual(state.h, original);
  const recovered = decode(JSON.stringify(state));
  assert.equal(recovered.days[dayKey(date)].amounts['caff-am'], 85);
  assert.deepEqual(today(recovered, new Date(2026, 11, 15, 6)).d.checks, {});
  d.id = id;
  d.checks = {};
  d.actual = {};
  d.moves = {};
  d.waterMoves = {};
  record.meals = {};
  for (let i = 0; i < 180; i++) {
    const now = 345 + ((i * 211) % 1080);
    const bed = 1150 + ((i * 31) % 290);
    d.routine = {
      wake: 300 + (i % 160),
      bed,
      activity: ['rest', 'weekday', 'sunday'][i % 3],
      duration: 15 + ((i * 37) % 346),
      weekdayStart: 360 + ((i * 137) % 1080),
      sundayStart: 520 + ((i * 101) % 900),
      breakfast: 330 + ((i * 23) % 260),
      dinner: 890 + ((i * 71) % 350),
      extra: (i % 5) * 150 - 300,
    };
    record.water = Array.from({ length: i % 9 }, (_, k) => ({
      at: (331 + k * 73) % now,
      ml: 75 + ((k * 101 + i * 13) % 450),
    }));
    const plan = derive(now);
    assert(plan.forecast <= Math.max(plan.target, plan.recorded));
    if (i % 17 === 0)
      for (const mode of ['distribution', 'cumulative', 'breakdown'])
        assert(!/NaN|Infinity/.test(drawHydration(mode, plan, record, 285)));
  }
}
console.log(
  'PASS',
  n,
  'adaptive plans, manual locks, dose edits, skipped meals, actual exercise, overnight routing, idempotence and graphs',
);

const beforeTravel = process.env.TZ;
process.env.TZ = 'Asia/Manila';
const travel = new Date(2026, 11, 14, 12);
const s = read(null, travel);
const { d: traveler, record: drinks } = today(s, travel);
traveler.checks['caff-am'] = true;
traveler.actual['caff-am'] = 450;
traveler.offsets = { 'caff-am': travel.getTimezoneOffset() };
drinks.water.push({ ml: 450, at: 450, offset: travel.getTimezoneOffset() });
process.env.TZ = 'Asia/Tokyo';
assert.equal(taken(traveler)[0].minute, 510);
assert.equal(waterPlan(s, traveler, drinks, travel).water[0].at, 510);
assert.equal(traveler.actual['caff-am'], 450);
assert.equal(drinks.water[0].at, 450);
assert.equal(
  reminderPlan(s, traveler, waterPlan(s, traveler, drinks, travel), { water: true, pills: true }, travel)
    .zone,
  'Asia/Tokyo',
);
if (beforeTravel) process.env.TZ = beforeTravel;
else delete process.env.TZ;
console.log('PASS timezone changes preserve raw logs and update local projections');
