import { food, nutritionSum, round } from './meals.js?v=7c';
import { pantry } from './pantry.js?v=7c';
import { references } from './food-guide.js?v=7c';
import { survey } from './survey.js';
import { japaneseFoods } from './japan.js';

// The verified Worker origin is pinned before release.
const modelPath = 'https://lorenzo-meal-analysis.lorenzodevriesaguirre.workers.dev/meal';
export const accessFlag = 'lorenzo-meal-token-v2';
export function connected() {
  try {
    return Number(localStorage.getItem(accessFlag)?.split('.')[0]) > Date.now();
  } catch {
    return false;
  }
}

export function japaneseItem(code, grams) {
  const row = japaneseFoods[code];
  return {
    code,
    name: row.name,
    grams,
    values: { ...row.values },
    source:
      'MEXT · Standard Tables of Food Composition in Japan 2023 · ' + code.slice(2) + ' · ' + row.native,
    url: 'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html',
  };
}

export function cleanLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && url.host.includes('.')) return url;
  } catch {
    return;
  }
}

async function ingredient(part, previous) {
  const { name, grams, reference, values, low, high, portion, url } = part;
  const code = Object.hasOwn(references, reference) ? references[reference] : null;
  let item;
  if (part.previousIndex != null) {
    const original = previous?.items[part.previousIndex];
    if (!original) throw Error('Try describing the whole meal again.');
    const ratio = grams / original.grams;
    return {
      ...original,
      grams,
      low,
      high,
      note: portion,
      ...(original.servings ? { servings: round(original.servings * ratio) } : {}),
      ...(original.ml != null ? { ml: round(original.ml * ratio) } : {}),
    };
  }
  if (code) {
    if (japaneseFoods[code]) item = japaneseItem(code, grams);
    else if (survey[code]) {
      const record = survey[code];
      item = {
        code,
        name,
        grams,
        values: { ...record.values },
        source: 'USDA FoodData Central · FNDDS · ' + record.name,
        url: 'https://fdc.nal.usda.gov/food-details/' + code.slice(3) + '/nutrients',
      };
    } else {
      const row = pantry[code] ?? (await import('./foods.js?v=7c')).default[code];
      item = food(code, grams, name, row);
    }
    if (['01211', '01077'].includes(code)) {
      item.milk = true;
      item.ml = round((grams * 240) / 244);
    }
  } else {
    const basis = Object.fromEntries(Object.entries(values).map(([key, v]) => [key, (v * 100) / grams]));
    item = {
      grams,
      values: basis,
      source:
        reference === 'menu'
          ? 'Menu nutrition · check serving size and market'
          : reference === 'label'
            ? 'Label or values provided · check serving size'
            : 'AI estimate · recipe and portion',
    };
    if (reference === 'menu' && cleanLink(url)) item.url = url;
  }
  return {
    ...item,
    name,
    low,
    high,
    note: portion,
    ...(part.servings ? { servings: part.servings } : {}),
  };
}
export async function reviewedMeal(result, previous) {
  const items = await Promise.all(result.items.map((part) => ingredient(part, previous)));
  const { title, assumption, question, searched, links, webUnavailable } = result;
  return {
    name: title || 'Meal',
    items,
    review: {
      assumption,
      question,
      searched,
      webUnavailable,
      links: [
        ...new Set([
          ...items
            .map((x) => x.url)
            .filter((url) => url && !url.includes('mext.go.jp') && !url.includes('fdc.nal.usda.gov')),
          ...links,
        ]),
      ].slice(0, 5),
    },
  };
}
// Treat the summed plausible bounds and usual value as one triangular
// distribution. This deliberately allows portion errors to move together.
export function planningEstimate(items, key) {
  const { value, partial } = nutritionSum(items, key);
  if (value == null) return;
  let low = 0,
    high = 0;
  for (const item of items) {
    const perGram = item.values?.[key] / 100;
    if (!Number.isFinite(perGram)) continue;
    const fixed = item.servings || /^(Label|Menu nutrition)/.test(item.source);
    low += perGram * (!fixed && item.low > 0 && item.low < item.grams ? item.low : item.grams);
    high += perGram * (!fixed && item.high > item.grams && item.high <= 20000 ? item.high : item.grams);
  }
  if (high - value < 1e-8) return;
  const span = high - low;
  const quantile =
    value - low >= 0.8 * span
      ? low + Math.sqrt(0.8 * span * (value - low))
      : high - Math.sqrt(0.2 * span * (high - value));
  if (quantile <= value) return;
  return { value, upper: quantile, partial };
}

export function kcalRange(items) {
  if (!items.length || items.some((x) => x.values.kcal == null)) return;
  const by = (key) =>
    Math.round(
      nutritionSum(
        items.map((x) => ({ ...x, grams: x[key] ?? x.grams })),
        'kcal',
      ).value,
    );
  const low = by('low'),
    high = by('high');
  if (high > low) return [low, high];
}

// Pass a re-encoded image without EXIF, GPS or the original filename.
function jpeg(source) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 1152 / Math.max(source.width, source.height));
  canvas.width = Math.max(1, Math.round(source.width * ratio));
  canvas.height = Math.max(1, Math.round(source.height * ratio));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.82, 0.65, 0.46]) {
    const encoded = canvas.toDataURL('image/jpeg', quality);
    if (encoded.length <= 1100000) return encoded;
  }
  throw Error('Try cropping the photo a little closer.');
}
const messages = {
  gateway: 'AI is unavailable. You can still search foods or scan a label.',
  pair: 'Enter your device code to use AI.',
  allowance: 'The free scan allowance has been used. Saved meals and food search still work.',
  quota: 'AI quota reached. Use your food library or try later.',
  input: 'Add a description or a clear photo of your meal.',
  image: 'Try a smaller photo.',
  portions: 'The portion sizes were unclear. Include the serving size or a clearer photo.',
  timeout: 'The analysis took too long. Your input is still here.',
};
export async function requestMeal({ description, photo, forceSearch, correction, recipe, pin, signal }) {
  const previous = recipe
    ? JSON.stringify({
        name: recipe.name,
        portions: recipe.items
          .slice(0, 12)
          .map((x, i) => [
            'existing' + i,
            x.name.slice(0, 60),
            x.grams + ' g',
            x.values.kcal != null
              ? Math.round((x.values.kcal * x.grams) / 100) + ' kcal'
              : 'unknown kcal',
            x.servings ? x.servings + ' servings' : '',
          ]),
      }).slice(0, 1500)
    : '';
  const payload = {
    description,
    correction,
    previous,
    forceSearch,
    pin,
    image: photo ? jpeg(photo) : '',
  };
  if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/meal$/.test(modelPath))
    throw Error(messages.gateway);
  try {
    payload.token = localStorage.getItem(accessFlag);
  } catch {}
  const response = await fetch(modelPath, {
    credentials: 'omit',
    redirect: 'error',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !Array.isArray(data.items)) {
    if (response.status === 401)
      try {
        localStorage.removeItem(accessFlag);
      } catch {}
    const message =
      messages[data.error] ??
      (response.status === 429
        ? 'Please wait a minute before trying again.'
        : 'Couldn’t analyse this meal. Your description is still here.');
    throw Object.assign(Error(message), { pair: response.status === 401 });
  }
  try {
    if (data.token) localStorage.setItem(accessFlag, data.token);
  } catch {}
  return reviewedMeal(data, recipe);
}
