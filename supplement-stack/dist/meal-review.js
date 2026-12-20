import {compatible,matchBreakdown,matchIngredients,sparse} from './composition.js?v=12';
import {badPanel,parseLabel,labelledGrams} from './label.js?v=10';
import { food, nutritionSum, round } from './meals.js?v=7e';
import { pantry } from './pantry.js?v=7e';
import { references } from './food-guide.js?v=7e';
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
        values: { ...record.values, ...Object.fromEntries(['epa','dha'].filter(k=>record.values[k]!=null).map(k=>[k,record.values[k]*1000])) },
        source: 'USDA FoodData Central · FNDDS · ' + record.name,
        url: 'https://fdc.nal.usda.gov/food-details/' + code.slice(3) + '/nutrients',
      };
    } else {
      const row = pantry[code] ?? (await import('./foods.js?v=7e')).default[code];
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
          ...(links || []),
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
  const ratio = Math.min(1, 1600 / Math.max(source.width, source.height));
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
export async function requestMeal({ description, photo, forceSearch = true, correction, recipe, pin, signal, readPanel }) {
  const started=Date.now();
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
  const instructions='Read all visible text including brand, weight, nutrition panel, serving size and ingredients. Honour written corrections. Search official sources for the exact product and market. Prefer matching food references or split recipes into weighed database ingredients. For each ingredient use its closest common food name in English, correcting typos and omitting packaging sizes. Keep brand in title. Preserve preparation, flavour, fat level and dietary alternatives. Keep single foods intact. Check totals and avoid duplicate ingredients.';
  const annotated=[description,instructions].join('\n');
  const payload = {
    description: annotated.length<=1500 ? annotated : description,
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
  const meal=await reviewedMeal(data,recipe);
  const basis=labelledGrams(description);
  if(basis && meal.items.length===1 && !correction && ['label','estimate'].includes(data.items[0].reference)){
    const item=meal.items[0];
    const values=Object.fromEntries(Object.entries(parseLabel(description)).map(([k,v])=>[k,v*100/basis]));
    if(!badPanel({...item.values,...values}) && Object.keys(values).length){
      Object.assign(item.values,values);
      item.typed=Object.keys(values);
      item.source+=' · includes typed panel';
    }else if(Object.keys(values).length)meal.review.question='Check the label basis and units before saving.';
  }
  // OCR supplements a single recognised panel only when its gram basis and
  // at least two common nutrition values agree with the original analysis.
  if(Date.now()-started<70000&&photo&&readPanel&&!signal?.aborted&&!correction&&meal.items.length===1&&data.items[0].reference==='label'){
    let timer;
    try{
      const text=await Promise.race([readPanel(),new Promise(resolve=>timer=setTimeout(()=>resolve(''),14000))]);
      const weight=labelledGrams(text);
      const x=meal.items[0];
      if(weight){
        const read=Object.fromEntries(Object.entries(parseLabel(text)).map(([k,v])=>[k,v*100/weight]));
        if(compatible(x.values,read)&&!badPanel({...read,...x.values})){
          const keys=Object.keys(read).filter(k=>x.values[k]==null);
          if(keys.length){x.values={...read,...x.values};x.scanned=keys;}
        }
      }
    }catch{}finally{clearTimeout(timer)}
  }
  meal.items=await matchIngredients(meal.items);
  // One bounded second pass. Accept only database-backed ingredient mixtures
  // consistent with the original portion. A failed lookup cannot erase a meal.
  const missing=meal.items.filter(x=>sparse(x)&&x.values.kcal!=null);
  const deadline=Math.min(Date.now()+20000,started+89000);
  for(const x of missing.slice(0,3)){
    if(signal?.aborted || Date.now()>=deadline) break;
    const extra=new AbortController();
    const stop=()=>extra.abort();
    signal?.addEventListener('abort',stop,{once:true});
    const timer=setTimeout(stop,deadline-Date.now());
    const query='Search for the product ingredients. For a single food predict the closest generic equivalent and use its common English name, even if it has no exact reference key. Preserve preparation, flavour, fat level and dietary alternatives. For a mixed dish break it down into separate ingredients with their common names. Return exactly 100 g in total. Do not invent nutrients. Return no items if ambiguous. Food: '+JSON.stringify(x.name)+'; prepared per 100 g: '+JSON.stringify(Object.fromEntries(['kcal','protein','carbs','fat'].map(k=>[k,x.values[k]])))+'; context: '+meal.name;
    try {
      const check=await fetch(modelPath,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
        headers:{'Content-Type':'application/json'},signal:extra.signal,
        body:JSON.stringify({description:query.slice(0,1500),forceSearch:true,token:data.token||payload.token,pin: data.token||payload.token ? undefined:pin})});
      if(check.status===429 || check.status===401)break;
      if(check.ok){
        const result=await check.json();
        const parts=await reviewedMeal(result);
        const updated=await matchBreakdown(x,parts.items);
        if(updated!==x){
          meal.items[meal.items.indexOf(x)]=updated;
          meal.review.links=[...new Set([...meal.review.links,...parts.review.links])].slice(0,6);
          meal.review.searched ||= parts.review.searched;
        }
      }
     }catch{ break; }
    finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
  }
  if(signal?.aborted && signal.reason?.name!=='TimeoutError')throw signal.reason;
  return meal;
}
