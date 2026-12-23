// First-party Singapore signature bowl panels checked 23 December 2026.
// Per menu serving, never per 100 g. Ingredient lists are descriptors only.
// Keep declared energy even if rounding or fibre changes the macro total.
import {lookupVenue} from './venue-directory.js?v=18c';

const venue = 'Indus Folk';
const {market, area, branch, url, locationURL} = lookupVenue({venue,area:'Singapore'});
const published = Object.freeze(['kcal','protein','fat','cholesterol','carbs','sugar','fiber','na']);
const notes = {
  bowl:'One standard bowl · portions may vary',
  curry:'One curry serving · base excluded',
  'variant-unclear':'One shared panel · chicken or paneer unspecified'
};
function panel(name, scope, data, descriptors) {
  const values = Object.freeze(Object.fromEntries(published.map((key,i)=>[key,data[i]])));
  return Object.freeze({
    name, venue, area, branch, market, url, locationURL, scope, values, published,
    ingredients:Object.freeze(descriptors.split('|')), basisUnit:'serving', servings:1,
    noAutoMatch:true, source:'Menu nutrition · Indus Folk Singapore · '+name,
    note:notes[scope]
  });
}
export const indusBowls = Object.freeze([
  panel('The Power Bowl','variant-unclear',[456,45,11,87,44.6,8.7,11.7,136],
    'chicken or paneer|quinoa|green peas|chickpeas|almonds|beetroot'),
  panel('The Garden Bowl','bowl',[303,12.8,6.4,0,53,6.2,11.2,65],
    'shami kebab|sorghum|carrot|hyacinth beans|seeds|sweet potato'),
  panel('The Pure Bowl','bowl',[476,23.5,10.3,0,76.7,11.9,16.5,243],
    'soya chaap|sorghum|carrot|chickpeas|chilli sauce|beetroot'),
  panel('The Coastal Bowl','bowl',[459,44.1,9.5,64,51.5,6.9,13.2,156],
    'tandoori sea bass|quinoa|broccoli|yogurt chutney|chickpeas|carrot|hyacinth beans'),
  panel('The Bold Bowl','bowl',[459,31.8,17.3,82,44.2,2.2,6,106],
    'mutton bhuna|broccoli|basmati rice|almonds|kidney beans|mint chutney'),
  panel('Butter Chicken Bowl','curry',[344,33.2,22,147,4.8,1.5,1.3,293],
    'chicken|fenugreek leaves|tomato|cashew cream'),
  panel('Vegan Soya Chaap Bowl','curry',[405,25,16.8,0,43,3.1,6.4,553],
    'soya chaap|cashews|tomato|onion|spices'),
  panel('Palak Paneer Bowl','curry',[348,20.2,27.6,70,8.1,4.4,1.1,242],
    'spinach|ghee|paneer|cumin'),
  panel('Butter Paneer Masala Bowl','curry',[430,25.3,33.7,81,10.7,6.2,1.8,298],
    'paneer|cream|tomato|cashews|spices')
]);

const normalize = text => text.normalize('NFKC').toLowerCase().trim()
  .replace(/[.,]+$/u,'').replace(/[, ]+/gu,' ');
const curryOnly = / (?:curry only|no base|without (?:a |the )?base)$/u;
function identify(text) {
  const order = normalize(text).replace(/^(?:(?:1|one|a|the) )?(?:(?:whole|full) )?/u,'');
  const scope = curryOnly.test(order) ? 'curry' : 'bowl';
  const dish = order.replace(curryOnly,'');
  return indusBowls.find(row=>row.scope===scope &&
    normalize(row.name).replace(/^the /u,'')===dish);
}

// The dish must include all order qualifiers. If it came from a search
// request, also pass the raw caption so omitted changes fail closed.
function captionAgrees(caption, row) {
  if (typeof caption !== 'string' || caption.length>280) return false;
  const order = normalize(caption)
    .replace(/^(?:at |from )?indus folk\b(?: (?:at )?marina bay link mall)?(?: (?:in )?singapore)? /u,'')
    .replace(/^(?:i )?(?:ordered|ate|had|finished) /u,'')
    .replace(/ (?:from |at )?indus folk(?: (?:at )?marina bay link mall)?(?: (?:in )?singapore)?$/u,'');
  return identify(order)===row;
}
export function indusBowl(input) {
  if (lookupVenue(input)?.url!==url || typeof input.dish!=='string' || input.dish.length>100 ||
      (input.servings!==undefined && input.servings!==1) || input.modified || input.modifiers?.length) return;
  const row = identify(input.dish);
  if (!row || (input.caption!==undefined && !captionAgrees(input.caption,row))) return;
  return {
    ...row, values:{...row.values}, published:[...row.published], ingredients:[...row.ingredients],
    name:row.name+(row.scope==='curry'?' · Curry only':'')
  };
}
