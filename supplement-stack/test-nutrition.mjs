import assert from 'node:assert/strict';
import { scenarios } from './dist/data.js';
import { read, today, waterPlan, decode } from './dist/store.js';
import { plannedMeal, dayFoods, setTiming, moisture, nutritionSum } from './dist/meals.js';
import { supplementValues, coverage, references } from './dist/references.js';
import { describe, parseLabel } from './dist/recognition.js';
const profile = { age: 18, sex: 'm', weight: 57.5, system: 'us' };
const when = new Date(2026, 11, 15, 5);
for (const { id } of scenarios) {
  const state = read(null, when);
  const { d, record } = today(state, when);
  d.id = id;
  const plan = () => waterPlan(state, today(state, when).d, record, when);
  assert.equal(
    plan().mealRows.reduce((sum, m) => sum + m.milk + m.solid, 0),
    880,
  );
  assert.equal(dayFoods(record).items.length, 0);
  setTiming(state, d, 'breakfast', 510, false, false);
  assert.equal(plan().mealRows[0].at, 510);
  assert.equal(d.times.breakfast, 510);
  const breakfast = plannedMeal(state, d, 'breakfast');
  assert.equal(moisture(breakfast, state.h).milk, 225);
  record.meals.breakfast = { id: 'breakfast', at: 470, recipe: breakfast, milk: 225, solid: 60 };
  d.foodPlan = { lunch: { items: describe('150 g rice, 100 g raw salmon') } };
  setTiming(state, d, 'lunch', 755, false, false);
  assert.equal(plan().mealRows[1].at, 755);
  assert.equal(d.times.breakfast, 470);
  assert.equal(dayFoods(record).items.length, 3);
  assert.equal(decode(JSON.stringify(state)).hdays['2026-12-15'].meals.breakfast.at, 470);
  for (const key of ['d3', 'k2', 'mg', 'b']) d.checks[key] = true;
  const sup = supplementValues(d);
  assert.equal(sup.d, 125);
  assert.equal(sup.k, 100);
  assert.equal(sup.mg, 210);
  assert.equal(sup.b6, 10);
  const rows = coverage(breakfast.items, sup, profile);
  assert.ok(rows.find((x) => x.id === 'd').review);
  assert.equal(rows.find((x) => x.id === 'mg').basis, 210);
  assert.ok(!rows.find((x) => x.id === 'b9').review);
  d.amounts = { b: 0.5 };
  assert.equal(supplementValues(d).b6, 5);
  d.checks.b = false;
  assert.equal(supplementValues(d).b6, undefined);
  assert.equal(today(state, new Date(2026, 11, 16, 5)).record.meals.breakfast, undefined);
}
assert.equal(references(profile).target.ca, 1300);
assert.equal(references({ ...profile, age: 19 }).target.ca, 1000);
assert.equal(references({ ...profile, system: 'eu' }).ul.b6, 12);
assert.equal(coverage([], {}, profile, 'dv').find((x) => x.id === 'mg').target, 420);
assert.ok(nutritionSum([{ grams: 80, values: {} }], 'dha').value === null);
assert.equal(describe('ご飯150g 焼き鮭100g')[0].grams, 150);
assert.deepEqual(
  describe('burger, extra 150 g Angus patty, sweet potato fries and 30 g ketchup').map((x) => x.grams),
  [180, 150, 130, 30],
);
assert.notEqual(
  describe('100 g raw chicken')[0].values.protein,
  describe('100 g grilled chicken')[0].values.protein,
);
assert.equal(parseLabel('エネルギー 99 kcal たんぱく質 12 g').protein, 12);
console.log(
  'PASS nutrition for seven scenarios, logging, portions, water, timing, DRI, DV, UL, Japanese and restaurant entries',
);
