import { pantry, keys } from './pantry.js?v=7e';
export const slots = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  kiwi: 'Afternoon snack',
  dinner: 'Dinner',
};
export const mealTitle = (id) => slots[id] || 'Extra meal';
export const timingKey = (id) => (id === 'kiwi' ? 'kiwiTime' : id);
export const round = (n) => Math.round(n * 100) / 100;
export const number = (n) =>
  n == null ? '—' : n > 0 && n < 0.01 ? '<0.01' : round(n).toLocaleString('en-US');
export const mealId = (id) => Object.hasOwn(slots, id) || /^extra[0-9a-z]+$/.test(id);
export const escapeText = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export function food(code, grams, name, row = pantry[code]) {
  const values = {};
  keys.forEach((key, i) => {
    if (row[i + 1] != null) values[key] = row[i + 1];
  });
  return {
    code,
    name: name || row[0],
    source: 'USDA SR Legacy · ' + code + ' · ' + row[0],
    values,
    grams: round(grams),
  };
}
export function original(id, h) {
  const milk = (amount) => ({
    ...food('01211', (amount * 244) / 240, 'Whole milk · unfortified'),
    milk: true,
    ml: amount,
  });
  const wrap = (n) => food('18970', 49 * n, 'Flour tortilla');
  const defaults = {
    breakfast: [wrap(h.tortilla), food('01026', h.mozzarella, 'Mozzarella'), milk(h.breakfastMilk)],
    kiwi: [food('09148', 69 * h.kiwi, 'Green kiwi')],
    dinner: [
      food('05062', h.chicken, 'Chicken breast · raw'),
      wrap(h.dinnerWrap),
      food('06931', 16.5 * h.marinara, 'Marinara'),
      food('21420', (191 / 16) * h.slaw, 'Coleslaw'),
      milk(h.dinnerMilk),
    ],
  };
  const items = defaults[id]?.filter((x) => x.grams > 0);
  return items ? { name: mealTitle(id), items, original: true } : null;
}
export function plannedMeal(s, d, id) {
  return d.foodPlan?.[id] ?? s.nutrition?.defaults?.[id] ?? original(id, s.h);
}
export function nutritionSum(items, key) {
  let known = 0,
    sum = 0;
  for (const item of items) {
    const v = item.values?.[key];
    if (Number.isFinite(v)) {
      sum += (v * item.grams) / 100;
      known++;
    }
  }
  return { value: known ? sum : null, partial: known !== items.length || items.some(x=>x.match?.keys?.includes(key) && x.match.partial?.includes(key)) };
}
export function moisture(meal, h) {
  let milk = 0,
    solid = 0,
    unknown = false;
  for (const item of meal.items) {
    if (item.milk) milk += ((item.ml ?? (item.grams * 240) / 244) * h.milkMoisture) / 100;
    else if (item.values.water != null) solid += (item.values.water * item.grams) / 100;
    else unknown = true;
  }
  return { milk: Math.round(milk), solid: Math.round(solid), unknown };
}
// Keep legacy moisture settings until a recipe is changed. Recorded portions always win.
export function mealSchedule(rows, s, d, r, record) {
  const ids = new Set([
    ...rows.map((m) => m.id),
    'lunch',
    ...Object.keys(s.nutrition?.defaults || {}),
    ...Object.keys(d.foodPlan || {}),
    ...Object.keys(record.meals),
  ]);
  const result = [];
  for (const id of ids) {
    if (!mealId(id)) continue;
    const base = rows.find((m) => m.id === id);
    const actual = record.meals[id];
    const recipe = actual?.recipe ?? plannedMeal(s, d, id);
    if (!recipe && !actual) continue;
    const timeKey = timingKey(id);
    let at = base?.at ?? d.routine?.[timeKey] ?? s.nutrition?.times?.[id] ?? 750;
    if (!base && r.bed >= 1440 && at <= r.bed - 1440) at += 1440;
    const water = recipe && !recipe.original ? moisture(recipe, r) : base;
    result.push({
      id,
      name:
        base?.name || (recipe?.kind === 'snack' || recipe?.name === 'Snack' ? 'Snack' : mealTitle(id)),
      at,
      milk: water?.milk ?? 0,
      solid: water?.solid ?? 0,
      unknown: water?.unknown,
      ...actual,
      logged: !!actual,
      skipped: !!d.mealSkip?.[id] && !actual,
    });
  }
  return result.sort((a, b) => a.at - b.at);
}
export function logRecipe(s, d, id) {
  const meal = plannedMeal(s, d, id);
  return meal ? { recipe: structuredClone(meal) } : {};
}
export function setTiming(s, d, id, at, permanent, gym) {
  d.routine ||= {};
  const k = timingKey(id);
  if (!permanent) {
    d.routine[k] = at;
    return;
  }
  delete d.routine[k];
  if (id === 'dinner') {
    s.h[gym ? 'dinnerGym' : 'dinnerRest'] = at;
    if (gym) s.h.fixedDinner = true;
  } else if (id === 'breakfast') {
    s.h.breakfast = s.prefs.times.breakfast = at;
    s.prefs.fixedBreakfast = false;
  } else if (id === 'kiwi') s.h.kiwiTime = at;
  else {
    s.nutrition ||= {};
    (s.nutrition.times ||= {})[id] = at;
  }
}
export function dayFoods(record) {
  const meals = Object.values(record?.meals || {});
  const items = meals.flatMap((m) => m.recipe?.items ?? [{}]);
  return { meals, items };
}
