// USDA Table of Cooking Yields for Meat and Poultry, Release 1, p. 34.
// Broiled or grilled beef steaks, all grades, trimmed to 1/8 inch fat.
// Percent cooked weight / raw weight. Min/max are observed samples,
// not confidence limits, edible bone fractions, or nutrient retention.
const table = 'https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/usda_cookingyields_meatpoultry.pdf#page=36';
const cuts = [
  {name:'top loin', id:'13910', n:20, mean:82, min:76, max:91,
    pattern:/\b(?:strip ?loin|top loin|(?:new york|ny) strip|strip steak|contre filet)\b/u},
  {name:'tenderloin', id:'13918', n:19, mean:80, min:71, max:86,
    pattern:/\b(?:tenderloin|fillet steak|filet steak|filet mignon|beef filet mignon|beef filet|beef fillet|filet of beef|fillet of beef|filetto di manzo)\b|ヒレステーキ|フィレステーキ/u}
];
const bone = /\b(?:bone in|in bone|on (?:the )?bone|with (?:the )?bone|including (?:the )?bone|t ?bone|porterhouse|tomahawk|fiorentina|con osso|con hueso)\b|骨付/u;
const boneless = /\b(?:boneless|bone free|off (?:the )?bone|without (?:the )?bone|deboned|no bone|senza osso|sin hueso)\b|骨なし/u;
const other = /\b(?:pork|pig|poultry|veal|chicken|turkey|tuna|salmon|fish|cod|seafood|lamb|duck|venison|bison|horse|buffalo|kangaroo|tofu|seitan|vegan|plant based|meatless|vegetarian|hamburger|burger|sandwich|wrap|pie|curry|wellington|kebab|stew|stir fry|chopped|ground|battered|breaded|fried|sauteed|pork loin|tartare?|carpaccio|sashimi|sous vide|braised|slow cooked|smoked|roast(?:ed)?|baked|boiled|seared)\b|鶏|豚|タルタル|生肉|揚げ/u;
const cooked = /\b(?:cooked|grilled|chargrilled|broiled|barbecued|bbq|griddled|alla griglia)\b|グリル|焼き/u;
const grill = /\b(?:grilled|grilling|chargrilled|broiled|broiling|alla griglia)\b|グリル/u;
const labels = ['typed','printed','manual','scanned','confirmedKeys','published','traces','upperBounds','unquantified','conflicts'];
const protectedPortion = x => labels.some(k=>x[k]===true||x[k]?.length)||
  x.verified||x.verifiedColumn||x.verifiedWeight||x.edited||x.userEdited||x.amountEdited||
  x.servings||x.ml||x.barcode||x.basisUnit||x.restaurant||x.referenceGrams||x.checkProduct||
  /(?:label|menu nutrition|verified|package|manufacturer|user entered|manual)/i.test(x.source||'')||
  /\b(?:edited|printed|scanned|weighed by|verified|nutrition facts|label)\b/i.test(x.note||'');
const clean = s => String(s||'').normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/gu,'').normalize('NFC').replace(/[-‐‑–—]/gu,' ').replace(/\s+/gu,' ').trim();
const weight = /(?<![\d.,/])(\d{1,4}(?:[.,]\d{1,3})?)\s*(kg|grams?|g|ounces?|oz|pounds?|lbs?|グラム)(?![a-z])/gu;
const round = n => Math.round(n*10)/10;
const close = (a,b) => Math.abs(a-b) <= .55;
const flags = /\b(?:raw|uncooked|boneless|beef|grilled|broiled|steaks?|angus|wagyu|prime|choice|plain|edible|cooked|chargrilled|weight|before|after|cooking|grilling|pre|post|of|the|weighed|at|was|listed|as|a|dry aged)\b|グリル|牛肉|骨なし/gu;
function adjacent(line, measure, cut) {
  const start = measure.index, end = start + measure[0].length;
  const between = cut.index >= end ? line.slice(end,cut.index) : line.slice(cut.index+cut[0].length,start);
  return between.length <= 65 && !/[\p{L}\d]/u.test(between.replace(flags,''));
}
// Fractions and multiples must agree with the already-served portion.
// Never infer a share from the amount printed for a full order.
function share(line) {
  if (/\b(?:split|shared|sharing|left|leftovers|thirds?|part|percent|each|other half|half each|two of us|between)\b|%/u.test(line)) return;
  if (/\b(?:half(?: of)?|1\/2) (?:of )?(?:a |the |my )?(?:\d|boneless|grilled|steak|filet|fillet|strip|tenderloin)/u.test(line)) return .5;
  if (/\b(?:quarter|1\/4) (?:of )?(?:a |the |my )?(?:\d|boneless|grilled|steak|filet|fillet|strip|tenderloin)/u.test(line)) return .25;
  const count = /\b([234])\s*[x×]\s*\d/u.exec(line);
  if (count) return Number(count[1]);
  if (/\b(?:half|quarter|two|three|four|double|steaks)\b|\d\/\d|\d\s*[x×]|\b\d+ \d+|半分/u.test(line)) return;
  return 1;
}
function statedBasis(line, measure) {
  // Grilled describes a method. It does not say when the food was weighed.
  const marked = (line.slice(0,measure.index)+' weight '+line.slice(measure.index+measure[0].length)).replace(/\s+/g,' ');
  const before = /\b(?:raw weight|weight raw|weight uncooked|uncooked weight|before (?:being )?(?:cooking|grilling|broiling|grilled)|pre ?(?:cooking|grill|cook) weight|peso a crudo)\b|調理前|焼く前/u.test(marked);
  const after = /\b(?:cooked weight|weight cooked(?! (?:to|medium|rare|well|on|over|with))|after (?:being )?(?:cooking|grilling|broiling|grilled)|post ?(?:grill|cook|cooking) weight|peso a cotto)\b|調理後|焼いた後/u.test(marked);
  return before&&after ? 'conflict' : before ? 'raw' : after ? 'cooked' : 'unspecified';
}

// Only the caption can establish a weight or whether it was raw/cooked.
// Never take this from provider titles, search snippets or menu alternatives.
// Mutates only the current editable review and returns it synchronously.
export function applyYield(meal, caption, result) {
  const review = meal?.review;
  if (!review || review.local || review.steakYield || result?.lookup?.kind==='product' ||
      !Array.isArray(meal.items) || typeof caption!=='string' || !caption || caption.length>1600) return meal;
  const line = clean(caption);
  const weights = Array.from(line.matchAll(weight));
  if (weights.length!==1 || /\d\s*(?:to|or)\s*\d|(?:^|[\s\d])[-‐‑–—−]\s*\d|[¼½¾]/iu.test(caption) ||
      /\b(?:label|printed|scanned|verified|nutrition facts|per 100|per serving|packaged)\b/u.test(line)) return meal;
  const measure = weights[0], unit = measure[2];
  const amount = Number(measure[1].replace(',','.'))*(unit==='kg'?1000:
    /^(?:oz|ounce)/.test(unit)?28.349523125:/^(?:lb|pound)/.test(unit)?453.59237:1);
  if (!(amount>=20 && amount<=2000) || /[\d/]/u.test(line[measure.index-1]||'')) return meal;
  const proteins = meal.items.filter(x=>x&&(/\b(?:steaks?|rib ?eye|porterhouse|tomahawk|t ?bone)\b|ステーキ/u.test(clean(x.name))||
    cuts.some(c=>c.pattern.test(clean(x.name)))));
  if (proteins.length!==1) return meal;
  const x = proteins[0];
  if (protectedPortion(x) || !Number.isFinite(x.grams) || !(x.grams>0) ||
      !Number.isFinite(x.values?.kcal) || !Number.isFinite(x.values?.protein)) return meal;
  const description = clean(x.name+' '+(x.source||''));
  if (other.test(description) || other.test(line) || /\b(?:raw|uncooked)\b/.test(description)) return meal;
  const portion = clean(x.note);
  if (bone.test(line+' '+description+' '+portion)) {
    if (boneless.test(line) || /\b(?:edible meat only|excluding bone|bone removed)\b/u.test(line)) return meal;
    review.question ||= 'How much cooked steak did you eat, excluding the bone?';
    return meal;
  }
  const candidates = cuts.filter(c=>c.pattern.test(line));
  if (candidates.length!==1) return meal;
  const cut = candidates[0];
  if (!cut.pattern.test(clean(x.name)) || cuts.some(c=>c!==cut && c.pattern.test(description)) ||
      /\b(?:top loin|tenderloin)\b/u.test(line) && !/\b(?:beef|steak|steaks|angus|wagyu)\b/u.test(line+' '+description) ||
      !adjacent(line,measure,cut.pattern.exec(line))) return meal;
  if (/\b(?:uncooked|raw)\b/u.test(line) && !grill.test(line+' '+description)) return meal;
  // Cooked composition must already be available. No change to nutrients
  // per 100 g, sauces, cooking fat, other dishes or the listed serving note.
  if (!cooked.test(description) && !/\bFNDDS\b/i.test(x.source||'')) return meal;
  const factor = share(line);
  if (!factor) return meal;
  const stated = amount*factor;
  // A raw side or cooked topping does not establish the steak's basis.
  const steak = line.split(/\b(?:with|plus|alongside|served with|topped with|accompanied by)\b/u)[0];
  if (!cut.pattern.test(steak) || steak.length<measure.index+measure[0].length) return meal;
  const basis = statedBasis(steak,measure);
  if (basis==='conflict' || /\b(?:not (?:raw|cooked|boneless)|raw or cooked|cooked or raw)\b/u.test(line)) return meal;
  const same = close(x.grams,stated);
  const lower = round(stated*cut.min/100), upper = round(stated*cut.max/100);
  const estimated = round(stated*cut.mean/100);
  if (!same && (basis==='cooked' || x.grams<lower || x.grams>upper)) return meal;
  if (basis==='cooked') {
    x.low = x.high = x.grams;
    return meal;
  }
  const explicit = basis==='raw' && boneless.test(steak) && grill.test(steak+' '+description);
  if (basis==='raw' && !explicit) {
    review.question ||= 'Was the steak boneless and grilled? What was its cooked edible weight?';
    return meal;
  }
  // A listed size may be pre-grill or served weight. Preserve the given
  // figure in that case and show the alternative as a conditional scenario.
  if (explicit && same) x.grams = estimated;
  x.low = Math.min(lower,x.grams);
  x.high = explicit ? Math.max(upper,x.grams) : Math.max(round(stated),x.grams);
  const amountText = round(stated)+' g'+(factor!==1?' for your share':'');
  const interval = lower+'–'+upper+' g';
  const note = explicit ?
    amountText+' raw. Using ≈'+round(x.grams)+' g cooked. USDA grilled '+cut.name+' samples imply '+interval+'.' :
    'Showing '+round(x.grams)+' g cooked provisionally. If '+amountText+' was boneless before grilling, USDA '+cut.name+' samples imply '+interval+' cooked.';
  if (!explicit) review.question ||= 'Was the steak weighed before or after grilling?';
  review.estimated = true;
  review.assumption = [note,review.assumption].filter(Boolean).join(' ');
  review.steakYield = {basis,cut:cut.name,reference:cut.id,samples:cut.n,
    listedGrams:round(amount),share:factor,rawScenario:{low:lower,mean:estimated,high:upper},url:table};
  review.links = [...new Set([...(Array.isArray(review.links)?review.links:[]),table])];
  return meal;
}
