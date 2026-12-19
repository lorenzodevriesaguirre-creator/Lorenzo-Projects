import assert from 'node:assert/strict';
import { interpret, estimate } from './netlify/lib/meal-model.mjs';
import { menuFor } from './netlify/lib/menu-data.mjs';
import { reviewedMeal, kcalRange, cleanLink } from './dist/meal-review.js';
import { references } from './dist/food-guide.js';
import { describe } from './dist/recognition.js';
import { nutritionSum } from './dist/meals.js';
import worker from './worker/index.mjs';
import { createHmac } from 'node:crypto';
import { planningEstimate } from './dist/meal-review.js';
function item(reference, grams, extra = {}) {
  return { reference, name: reference, grams, lowGrams: grams, highGrams: grams, ...extra };
}
function output(items) {
  return { title: 'Lunch', items };
}
const result = await reviewedMeal(
  interpret(
    output([
      item('Hamburger steak (mixed meat)', 150),
      item('Japanese rice (cooked)', 100, { lowGrams: 75, highGrams: 125 }),
    ]),
    true,
  ),
);
assert.equal(nutritionSum(result.items, 'kcal').value, 451.5);
assert.deepEqual(kcalRange(result.items), [413, 491]);
assert.equal(result.items[0].code, 'jp18050');
for (const text of ['hamburger steak', 'hamburger stake', 'ハンバーグステーキ']) {
  const found = describe(text);
  assert.equal(found.length, 1);
  assert.equal(found[0].code, 'jp18050');
}
for (const reference in references) {
  const meal = await reviewedMeal(interpret(output([item(reference, 100)]), true));
  assert.ok(Number.isFinite(meal.items[0].values.kcal), reference);
}
const menu = menuFor({ description: 'Volks Japan' });
const half = interpret(
  output([item('Hamburg lunch with demi-glace and garnish', 140, { servings: 0.5 })]),
  true,
  menu,
);
assert.equal(half.items[0].values.kcal, 350.5);
assert.equal(half.items[0].values.protein, 11.65);
const url = 'https://www.mcdonalds.co.jp/products/1210/';
const entry = item('menu', 220, { sourceUrl: url, kcal: 525, protein: 26.1, fat: 28.1, carbs: 41.9 });
const verified = await reviewedMeal(interpret(output([entry]), true, null, [{ url }]));
assert.equal(verified.items[0].url, url);
assert.equal(interpret(output([entry]), true).items[0].reference, 'estimate');
assert.equal(
  interpret(output([entry]), true, null, [{ url: 'https://other.test/' }]).items[0].url,
  undefined,
);
assert.equal(cleanLink('javascript:alert(1)'), undefined);
assert.throws(() => interpret(output([item('estimate', 12, { kcal: 590 })]), true));
assert.throws(() => interpret(output([item('menu', -32)]), true));
assert.equal(nutritionSum(verified.items, 'b12').value, null);
assert.equal(Math.round(nutritionSum(verified.items, 'kcal').value), 525);
verified.items[0].grams /= 2;
assert.equal(nutritionSum(verified.items, 'kcal').value, 262.5);
const jpMenu = menuFor({ description: 'Big Mac from McDonald’s in Tokyo' });
const japanBurger = interpret(output([item('Big Mac', 220, { servings: 1 })]), true, jpMenu).items[0];
assert.equal(japanBurger.values.kcal, 525);
assert.equal(japanBurger.url, url);
assert.equal(menuFor({ description: "McDonald's London UK" }), null);
const fries = await reviewedMeal(
  interpret(output([item('Sweet potato fries, fast food / restaurant', 150)]), true),
);
assert.equal(nutritionSum(fries.items, 'kcal').value, 457.5);
const modified = await reviewedMeal(
  interpret(output([item('existing0', 150), item('existing1', 50)]), true),
  result,
);
assert.equal(nutritionSum(modified.items, 'kcal').value, 373.5);
assert.equal(nutritionSum(result.items, 'kcal').value, 451.5);
const recipe = interpret(output([item('recipePer100g', 130, { kcal: 200, protein: 12 })]), true);
assert.equal(recipe.items[0].values.kcal, 260);
assert.equal(recipe.items[0].values.protein, 15.6);

const measure = planningEstimate(result.items, 'kcal');
assert.equal(measure.value, 451.5);
assert.ok(Math.abs(measure.upper - (490.5 - Math.sqrt(0.2 * 78 * 39))) < 1e-8);
assert.equal(planningEstimate(verified.items, 'kcal'), undefined);
for (const key of ['kcal', 'sat', 'na', 'trans', 'added']) {
  const test = { grams: 100, low: 80, high: 150, values: { [key]: 100 } };
  const high = planningEstimate([test, { values: {}, grams: 1 }], key);
  assert.ok(high.upper > 100 && high.upper < 150 && high.partial);
  assert.equal(planningEstimate([{ ...test, source: 'Label or values provided' }], key), undefined);
  assert.equal(planningEstimate([{ ...test, high: 100 }], key), undefined);
}
const env = {
  MEAL_DEVICE_SECRET: crypto.randomUUID(),
  GEMINI_API_KEY: 'fixture',
  TAVILY_API_KEY: 'fixture',
  LIMITER: { limit: async () => ({ success: true }) },
};
const payload = {
  description: 'Big Mac in Tokyo',
  image: 'data:image/jpeg;base64,/9j/AA==',
  correction: 'half',
};
const modelReply = (data) =>
  Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] });
const calls = [];
const answer = await estimate(payload, env, async (endpoint, init) => {
  const req = JSON.parse(init.body);
  calls.push(new URL(endpoint).hostname);
  if (endpoint.includes('api.tavily.com')) {
    assert.equal(req.query, 'burger nutrition');
    return Response.json({ results: [{ url, title: 'Menu', content: 'Burger' }] });
  }
  assert.equal(req.contents[0].parts[1].inlineData.data, '/9j/AA==');
  assert.match(req.contents[0].parts[0].text, /half/);
  if (calls.length === 1) return modelReply({ ...output([entry]), searchQuery: 'burger nutrition' });
  assert.match(req.contents[0].parts[2].text, /Menu/);
  return modelReply(output([entry]));
});
assert.equal(answer.items[0].url, url);
assert.deepEqual(calls, [
  'generativelanguage.googleapis.com',
  'api.tavily.com',
  'generativelanguage.googleapis.com',
]);
const origin = 'https://lorenzosupplementstack.netlify.app';
const run = (body, source = origin) =>
  worker.fetch(
    new Request('https://test.invalid/meal', {
      method: 'POST',
      headers: { origin: source, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    env,
  );
assert.equal((await run({}, 'https://other.test')).status, 403);
assert.equal((await run({})).status, 401);
const pin = createHmac('sha256', env.MEAL_DEVICE_SECRET)
  .update('pair-v1')
  .digest()
  .readUInt32BE()
  .toString()
  .padStart(10, '0');
const saved = globalThis.fetch;
try {
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com');
    return modelReply(output([item('Japanese rice (cooked)', 100)]));
  };
  const first = await run({ pin, description: '100g cooked rice' });
  assert.equal(first.status, 200);
  const { token } = await first.json();
  assert.ok(token);
  assert.equal((await run({ token, image: payload.image })).status, 200);
  assert.equal((await run({ token: token + 'x', description: 'rice' })).status, 401);
  let tries = 0;
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com');
    tries++;
    return new Response(null, { status: 429 });
  };
  assert.equal((await run({ token, description: 'rice' })).status, 429);
  assert.equal(tries, 2);
} finally {
  globalThis.fetch = saved;
}
console.log(
  'Meal calculations, P80, menu provenance, Worker access and simulated provider responses passed.',
);

const cooked = await reviewedMeal(interpret(output([item('friedEgg', 50), item('oliveOil', 5)]), true));
assert.equal(Math.round(nutritionSum(cooked.items, 'kcal').value), 116);
assert.equal(interpret(output([item('friedEgg', 100)]), true).items[0].reference, 'friedEgg');
