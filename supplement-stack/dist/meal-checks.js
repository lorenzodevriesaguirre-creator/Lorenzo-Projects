// Final local checks for the assistant's serving interpretation. Never
// modify a package, menu panel, edited amount, item count or known volume.
const norm=t=>String(t||'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/[^a-z0-9ぁ-龯 ]/gu,' ').replace(/\s+/g,' ').trim();
const anchored=x=>x?.basisUnit||x?.servings||x?.ml||x?.barcode||x?.restaurant||x?.verifiedColumn||
  x?.receipt||x?.checkProduct||x?.yieldReview||x?.yieldEstimate||
  ['published','manual','typed','scanned','confirmedKeys','printed'].some(k=>x?.[k]?.length)||
  /^(?:Label|Manufacturer|User entry|Menu nutrition|Open Food Facts)/i.test(x?.source||'');
const mass=/(?<![\d.,/-])(\d{1,5}(?:[.,]\d{1,3})?)\s*(kg|g|gram(?:s|mi|mo)?|グラム)(?![a-z])/giu;
const uncertain=/\b(?:roughly|around|about|estimated|maybe|approximately|approx|circa|quasi|about|half|split|sharing|shared|ate part|left|remaining|leftover|scoop|slices|each|serving|pack|packet|bottle|jar|menu|per|nutritional|protein|carbs|fat|sugar|fibre|fiber|dry|frozen|raw|uncooked|before cooking|unpeeled|bone|boneless|shell|brisket|steak|ribeye|filet|fillet|tenderloin|striploin)\b|約|ずつ|あたり|当たり|半分|骨|残|[×/~±<>]|(?:\d|g)\s*[-–—x]\s*\d|(?:と|\b(?:and|plus|with|con|e))\s+\d/iu;
function explicitMass(text){
 if(uncertain.test(text))return;
 const amounts=[...text.normalize('NFKC').matchAll(mass)];
 if(amounts.length!==1||/\d,\d{3}(?!\d)/.test(amounts[0][1]))return;
 const [,n,unit]=amounts[0],grams=Number(n.replace(',','.'))*(unit.toLowerCase()==='kg'?1000:1);
 return grams>=.1&&grams<=20000?grams:0;
}
function named(x,y){
 const strip=t=>norm(t).replace(/\b(?:a|the|total|entire|whole|dish|combined|one|portion|meal|all|ingredients|full|serving|recipe|including|complete)\b/g,' ').replace(/\s+/g,' ').trim();
 const a=strip(x),b=strip(y?.split('|').at(-1));
 return a.length>=4&&a===b;
}
function componentsOnly(meal){
 const {items,review}=meal;
 if(items.length<3||items.some(anchored))return;
 for(let i=0;i<items.length;i++){
   const x=items[i];
   if(!x.grams||!x.values?.kcal||!named(x.name,meal.name))continue;
   const rest=items.filter(y=>y!==x);
   if(rest.some(y=>!(y.grams>0)||!Number.isFinite(y.values?.kcal)||y.unconfirmed))continue;
   const weight=rest.reduce((s,y)=>s+y.grams,0);
   if(Math.abs(weight-x.grams)>Math.max(1,x.grams*.035))continue;
   const sums=['kcal','carbs','fat','protein'].filter(k=>rest.every(y=>Number.isFinite(y.values[k]))&&Number.isFinite(x.values[k]));
   const agrees=sums.filter(k=>{
     const total=x.values[k]*x.grams/100;
     const parts=rest.reduce((s,y)=>s+y.values[k]*y.grams/100,0);
     return Math.abs(total-parts)<=Math.max(k==='kcal'?10:1.2,total*.17);
   });
   if(agrees.length<3||agrees.length!==sums.length||!agrees.includes('kcal'))continue;
   const totalLabel=/\b(?:total|combined|all ingredients|whole dish|complete meal|including|entire meal)\b/i.test(x.name+' '+x.note);
   if(!totalLabel&&!/\b(?:salad|omelette|omelet|pizza|bowl|sandwich|burger|taco|soup|pasta|wrap|stew|curry|roll|burrito)\b/i.test(x.name))continue;
   // All available aggregate fields agree with the component batch by mass.
   // Eliminate the duplicate on the draft only, before the user saves it.
   meal.items=rest;
   review.excludedTotal=true;
   review.assumption=['Ingredients counted once. The matching dish total was excluded.',review.assumption].filter(Boolean).join(' ').slice(0,400);
   break;
 }
}
// Accept a list only when each user-written weight has one unique
// counterpart, regardless of the order returned by the model. Never
// split quantities across inferred ingredients or restaurant variants.
function statedList(meal,caption){
  const {items,review}=meal;
  if(items.length<2||review.restaurantLookup||items.some(x=>anchored(x)||x.unconfirmed))return;
  const source=caption.normalize('NFKC').trim()
    .replace(/^(?:for (?:breakfast|lunch|dinner|a snack)[, ]+)?(?:i (?:ate|had|weighed|finished)|i've eaten|ho mangiato)\s+/iu,'')
    .replace(/[.。]$/,'');
  const parts=source.split(/\s*(?:[+;、\n]|(?<!\d),|,(?!\d)|\s+(?:and|plus|e)\s+)\s*/iu);
  if(parts.length!==items.length||parts.some(s=>!s.trim()))return;
  const weights=new Map();
  for(const part of parts){
    const grams=explicitMass(part);
    if(!grams||/\d,\d{3}(?!\d)/.test(part))return;
    const matches=[...part.matchAll(mass)];
    if(matches.length!==1)return;
    const m=matches[0];
    if(m.index!==0&&m.index+m[0].length!==part.length)return;
    const name=norm(part.replace(m[0],'').trim().replace(/^(?:of |di |の)/iu,''));
    if(!name||weights.has(name))return;
    weights.set(name,grams);
  }
  if(new Set(items.map(x=>norm(x.name))).size!==items.length||items.some(x=>!weights.has(norm(x.name))))return;
  let changed=false;
  meal.items=items.map(x=>{
    const grams=weights.get(norm(x.name));
    if(x.grams!==grams)changed=true;
    return {...x,grams,low:grams,high:grams,userWeight:true,note:'Stated amount · '+grams+' g'};
  });
  if(changed)review.assumption='Using your stated weights. The recipe and nutrient values are estimates.';
}

// Reconcile only an explicit request to omit a single standalone ingredient
// in a single restaurant order. Never subtract from a composite or a label.
const exclusions=[
 ['sour cream','sour cream|panna acida|サワークリーム'],
 ['rice','rice|steamed rice|white rice|steamed white rice|cooked rice|cooked white rice|white rice cooked|plain rice|brown rice|riso|riso bianco|ライス|ご飯|ごはん'],
 ['onion','onion|onions|red onion|red onions|raw onion|cipolla|cipolle|玉ねぎ|たまねぎ|オニオン'],
 ['mayonnaise','mayo|mayonnaise|maionese|マヨネーズ|マヨ'],
 ['cheese','cheese|cheddar cheese|cheddar|mozzarella|american cheese|sliced cheese|formaggio|チーズ'],
 ['bacon','bacon|cooked bacon|fried bacon|bacon strips|ベーコン'],
 ['pickles','pickle|pickles|dill pickles|gherkin|gherkins|cetriolini|ピクルス'],
 ['lettuce','lettuce|shredded lettuce|iceberg lettuce|lattuga|レタス'],
 ['tomato','tomato|tomatoes|tomato slice|sliced tomatoes|pomodoro|pomodori|トマト'],
 ['fries','fries|french fries|patatine fritte|フライドポテト']
].map(([name,list])=>[name,list.split('|')]);
function removeOmission(meal,caption,photos){
 if(photos||!meal.review.restaurantLookup||meal.items.length<2||meal.items.some(anchored)||
    /\b(?:and|e|y|et)\s+(?!(?:i |we )?(?:ate|had|ordered|got|ho mangiato|ho ordinato)\b)/iu.test(caption)||
    /[+&;]|\b(?:also|two|both|one of|second|another|one with|separate|combo|shared|instead|except|substitute|plus|first|mix|extra|double order|half of one|altra|due)\b|別の|一つは|二つ|[2-9]\s*(?:orders?|portions?|個|つ)/iu.test(caption))return;
 const omit=caption.trim().match(/(?:^|[\s,.!])(?:no|without(?: the)?|hold the|senza(?: la| il| lo| i| le)?)\s+([\p{L} ]{2,28})[.!,]?\s*$/iu)||
   caption.trim().match(/(?:[。、\s]|^)([ぁ-龯ー]{2,18})(?:抜き|なし)(?:で)?[。.]?$/u);
 if(!omit)return;
 const phrase=norm(omit[1]);
 // A request for one specific cheese or preparation does not exclude
 // other cheeses or preparations. Broader groups require a generic term.
 const group=exclusions.find(([,terms])=>terms.includes(phrase));
 if(!group)return;
 const [name,terms]=group;
 const all=phrase===name||['mayo','formaggio','チーズ','maionese','マヨネーズ','riso','ライス','ご飯','ごはん','cipolla','玉ねぎ','tomatoes','onions'].includes(phrase);
 const found=meal.items.filter(item=>all?terms.includes(norm(item.name)):norm(item.name)===phrase);
 if(found.length!==1||found[0].userWeight||found[0].unconfirmed)return;
 const rest=meal.items.filter(item=>item!==found[0]);
 if(!rest.length||rest.some(x=>!x.grams||x.unconfirmed||!x.values||!Number.isFinite(x.values.kcal)))return;
 // Never silently choose between a bundled meal and its parts.
 if(rest.some(x=>named(x.name,meal.name)||terms.some(t=>(' '+norm(x.name)+' ').includes(' '+t+' '))))return;
 meal.items=rest;
 meal.review.modified=true;
 meal.review.assumption=('Excluded '+phrase+' as requested. '+(meal.review.assumption||'')).trim().slice(0,400);
}


export function portionReview(meal,caption='',photos=0){
 if(!meal?.items?.length||!meal.review)return meal;
 const {review}=meal;
 componentsOnly(meal);
 removeOmission(meal,caption,photos);
 if(!photos)statedList(meal,caption);
 const x=meal.items[0],one=meal.items.length===1;
 const grams=one&&!review.restaurantLookup&&explicitMass(caption);
 if(grams&&!anchored(x)&&!x.unconfirmed&&
    (!photos||/\b(?:weighed|ate|finished|consumed|mangiato|just|exactly)\b|食べ/i.test(caption))&&
    !/(?: and | with | plus | con | on | & | \+ |[、,] )/i.test(caption)&&
    !/\b(?:restaurant|ordered|menu|special|size|packaging|container|tray)\b/i.test(caption)&&
    !/\b(?:raw weight|before cooking|with bone|incl(?:udes)? (?:shell|bone)|drained weight)\b/i.test(x.note||'')){
   if(!x.userWeight||x.grams!==grams||x.low!==grams||x.high!==grams){
     meal.items[0]={...x,grams,low:grams,high:grams,userWeight:true,note:'Stated amount · '+grams+' g'};
     if(x.grams!==grams)review.assumption='Using your stated '+grams+' g. The recipe and nutrient values are estimates.';
   }
 }
 if(meal.items.some(y=>!anchored(y)&&/\b(?:deep[ -]?fried|fried|pan[ -]?fried|saut[eé]ed|crispy|fritto|fritta|fritti|frita|frito)\b|揚げ|唐揚げ/iu.test(y.name))&&
    !/\b(?:oils?|fats?|butter|fried in|olio)\b|揚げ油/iu.test(review.assumption||'')){
   review.assumption=['Cooking fat is estimated.',review.assumption].filter(Boolean).join(' ').slice(0,400);
 }
 if(review.restaurantLookup){
   const stated=/\b(?:raw|uncooked|cooked weight|pre.?cook|pre.?grill|after grilling|before grilling|edible portion|meat only|peso (?:crudo|cotto))\b|焼く前|焼いた後/iu.test(caption);
   const rawGuess=meal.items.some(y=>!anchored(y)&&/\b(?:raw (?:weight|portion)|uncooked weight|pre.?grill weight)\b/i.test(y.name+' '+y.note));
   if(rawGuess&&!stated){
     review.question||='Is the listed weight before or after cooking?';
     review.assumption='The listed weight may refer to the raw portion. This estimate assumes it does.';
   }
   const hasBone=meal.items.some(y=>!anchored(y)&&/\b(?:with (?:the )?bone|bone[ -]in|including bone|bone included|on the bone|con osso)\b/.test(norm(y.name+' '+y.note))&&!/\b(?:meat only|estimated edible|edible (?:weight|portion)|bone excluded|excludes bone|excluding (?:the )?bone)\b/.test(norm(y.note)));
   if(hasBone){
     review.question||='How much did you eat without the bone?';
     review.assumption='Bone weight is uncertain. Edit the edible amount before saving.';
     review.boneWarning=true;
   }
 }
 const guessed=meal.items.some(y=>!anchored(y)&&!y.userWeight&&y.grams>0&&y.low===y.grams&&y.high===y.grams);
 if(guessed&&!review.local&&!review.question){
   review.question='Are the estimated portions right? Edit any amounts below.';
 }
 return meal;
}
