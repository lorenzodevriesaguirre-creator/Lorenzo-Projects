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
// Serving records have no measured mass. Keep their values per unit and
// legacy database records per 100 g. Never infer a beverage density.
export function portionFactor(x){
  if(!x||x.basisUnit!=null&&!['serving','ml','g'].includes(x.basisUnit))return NaN;
  const serving=x.basisUnit==='serving';
  const amount=serving?x.servings:x.basisUnit==='ml'?x.ml:x.grams;
  return Number.isFinite(amount)&&amount>0?amount/(serving?1:100):NaN;
}
// A manual change replaces evidence for one field only. The source for
// every neighbouring field, including a printed zero, must remain intact.
export function correctValue(item,key,stored){
  if(typeof key!=='string'||!/^[a-z][a-z0-9]*$/i.test(key)||!item?.values||
     (stored!==null&&(!Number.isFinite(stored)||stored<0||stored>=1e10)))return false;
  if(stored===null)delete item.values[key];
  else item.values[key]=stored;
  const forget=(obj,k)=>{
    if(!obj)return;
    if(Array.isArray(obj[k])){
      obj[k]=obj[k].filter(name=>name!==key);
      if(!obj[k].length)delete obj[k];
    }else if(obj[k]&&typeof obj[k]==='object'&&Object.hasOwn(obj[k],key)){
      delete obj[k][key];
      if(!Object.keys(obj[k]).length)delete obj[k];
    }
  };
  for(const flag of ['manual','published','printed','scanned','typed','partial','estimated',
    'traces','upperBounds','unquantified','conflicts','confirmedKeys','calculated','panelPhotos','extraKeys'])forget(item,flag);
  if(!item.extraKeys)delete item.extraTable;
  for(const source of ['match','verifiedColumn']){
    const obj=item[source];
    if(!obj||!Array.isArray(obj.keys))continue;
    forget(obj,'partial');
    forget(obj,'keys');
    if(!obj.keys)delete item[source];
  }
  delete item.receipt;
  const flag=stored===null?'unquantified':'manual';
  item[flag]=[...(Array.isArray(item[flag])?item[flag]:[]),key];
  return true;
}
export function amountFor(x,key){
  const value=x?.values?.[key];
  if(!Number.isFinite(value)||value<0)return null;
  const amount=value*portionFactor(x);
  return Number.isFinite(amount)?amount:null;
}
export const estimatedField=(x,key)=>!x.manual?.includes(key) && (x.match?.keys?.includes(key)||x.estimated?.includes(key)||false);
// One mg NE corresponds to 60 mg of dietary tryptophan. National tables
// that report NE already include that contribution. Keep raw values intact.
export const needsConversion=x=>!x.niacinEquivalent&&!x.match?.niacinEquivalent&&!x.manual?.includes('b3');
export function niacinFor(x){
  const n=amountFor(x,'b3');
  return n==null?null:n+(needsConversion(x)?(amountFor(x,'trp')??0)*1000/60:0);
}
export function nutritionSum(items, key) {
  let known = 0,
    sum = 0;
  for (const item of items) {
    const v = amountFor(item,key);
    if (Number.isFinite(v)) {
      if(!Number.isFinite(sum+v))return {value:null,partial:true};
      sum += v;
      known++;
    }
  }
  return { value: known ? sum : null, partial: known !== items.length || items.some(x=>x.partial?.includes?.(key)||x.match?.keys?.includes(key) && x.match.partial?.includes(key)) };
}
export function moisture(meal, h) {
  let milk = 0,
    solid = 0,
    unknown = false;
  for (const item of meal.items) {
    if (!item.manual?.includes?.('water') && (item.partial?.includes?.('water') ||
        (item.match?.keys?.includes?.('water') && item.match.partial?.includes?.('water')))) unknown=true;
    if(item.basisUnit){const water=amountFor(item,'water');if(water==null)unknown=true;else solid+=water;}
    else if (item.milk) milk += ((item.ml ?? (item.grams * 240) / 244) * h.milkMoisture) / 100;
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
    let at = base?.at ?? d.routine?.[timeKey] ?? (d.vacation?s.options?.trip?.[timeKey]:null) ?? s.nutrition?.times?.[id] ?? 750;
    if (!base && r.bed >= 1440 && at <= r.bed - 1440) at += 1440;
    const water = recipe && !recipe.original ? moisture(recipe, r) : base;
    result.push({
      id,
      name:
        base?.name || (recipe?.kind === 'snack' || recipe?.name === 'Snack' ? 'Snack' : mealTitle(id)),
      at,
      milk: water?.milk ?? 0,
      solid: water?.solid ?? 0,
      unknown: !!water?.unknown || !!(recipe?.original && !recipe.items.length),
      ...actual,
      logged: !!actual,
      skipped: !!d.mealSkip?.[id] && !actual,
    });
  }
  return result.sort((a, b) => a.at - b.at);
}
export function logRecipe(s, d, id) {
  const meal = plannedMeal(s, d, id);
  if (meal?.original && !meal.items.length) return { unknown: true };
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
  if (d.vacation && s.options) {
    const trip=s.options.trip??={};
    if (id==='dinner') {
      trip[gym?'dinnerGym':'dinnerRest']=at;
      if(gym) trip.fixedDinner=true;
    } else {
      trip[k]=at;
      if(id==='breakfast') delete trip.breakfastDose;
    }
    return;
  }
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
