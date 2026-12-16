import assert from 'node:assert/strict';
import { interpret, estimate } from './netlify/lib/meal-model.mjs';
import { menuFor } from './netlify/lib/menu-data.mjs';
import { reviewedMeal, kcalRange, cleanLink } from './dist/meal-review.js';
import { references } from './dist/food-guide.js';
import { describe } from './dist/recognition.js';
import { nutritionSum } from './dist/meals.js';
import meal from './netlify/functions/meal.mjs';
function item(reference, grams, extra = {}) {
  return { reference, name: reference, grams, lowGrams: grams, highGrams: grams, ...extra };
}
function output(items, url) {
  return {
    output_text: JSON.stringify({ title: 'Lunch', items }),
    output: url
      ? [{ type: 'web_search_call', status: 'completed', action: { sources: [{ url }] } }]
      : [],
  };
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
const verified = await reviewedMeal(interpret(output([entry], url), true));
assert.equal(verified.items[0].url, url);
assert.equal(interpret(output([entry]), true).items[0].reference, 'estimate');
assert.equal(interpret(output([entry], 'https://other.test/'), true).items[0].url, undefined);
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
let repairs = 0;
const repaired = await estimate({ description: 'Check serving size' }, true, {
  responses: {
    async create(req) {
      if (!repairs++) return { ...output([], url), output_text: '' };
      assert.equal(req.tools, undefined);
      return output([entry]);
    },
  },
});
assert.equal(repaired.meal.items[0].url, url);
assert.equal(repairs, 2);
let calls = 0;
await estimate(
  { description: 'meal', forceSearch: true, image: 'photo', previous: 'prior', correction: 'half' },
  true,
  {
    responses: {
      async create(req) {
        assert.equal(req.store, false);
        assert.equal(req.input[0].content[1].image_url, 'photo');
        assert.ok(req.input[0].content[0].text.includes('half'));
        if (!calls++) {
          assert.equal(req.tool_choice, 'required');
          throw { status: 400 };
        }
        assert.equal(req.tools, undefined);
        return output([entry]);
      },
    },
  },
);
assert.equal(calls, 2);
const req = (body, origin = 'https://example.org') =>
  new Request('https://example.org/.netlify/functions/meal', {
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
process.env.MEAL_DEVICE_SECRET = 'test';
process.env.OPENAI_BASE_URL = 'https://example.org/';
process.env.OPENAI_API_KEY = 'unused';
assert.equal((await meal(req({}))).status, 401);
assert.equal((await meal(req({ pin: '1234' }))).status, 401);
assert.equal((await meal(req({}, 'https://external.org'))).status, 403);
console.log(
  'PASS quantity arithmetic, ranges, Japanese food tables, menu serving fractions, source attribution, corrections, unsupported search, access guards',
);
