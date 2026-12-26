// Final local checks for the assistant's serving interpretation. Never
// modify a package, menu panel, edited amount, item count or known volume.
const norm=t=>String(t||'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/[^a-z0-9ぁ-龯 ]/gu,' ').replace(/\s+/g,' ').trim();
const anchored=x=>x?.basisUnit||x?.servings||x?.ml||x?.barcode||x?.restaurant||x?.verifiedColumn||
  x?.receipt||x?.checkProduct||x?.yieldReview||x?.yieldEstimate||
  ['published','manual','typed','scanned','confirmedKeys','printed'].some(k=>x?.[k]?.length)||
  /^(?:Label|Manufacturer|User entry|Menu nutrition|Open Food Facts)/i.test(x?.source||'');
// Values copied from a menu, label, earlier edit, or verified serving cannot
// be resized by a free-text weight, even if the model returned a single row.
const weightLocked=x=>anchored(x)||x?.userWeight||x?.unconfirmed||x?.confirmed||
  ['printed','manual','typed','published','scanned','confirmedKeys','upperBounds','traces','unquantified'].some(k=>x?.[k]===true||x?.[k]?.length)||
  /product label|nutrition label/i.test(x?.source||'')||
  /^(?:Edited|Resized) portion\b/.test(x?.note||'')||
  /\b(?:raw weight|before cooking|bone.in|with bone|including shell|whole package|as sold|drained weight)\b/i.test(x?.name+' '+x?.note);
const mass=/(?<![\d.,/-])(\d{1,5}(?:[.,]\d{1,3})?)\s*(kg|g|gram(?:s|mi|mo)?|グラム)(?![a-z])/giu;
const uncertain=/\b(?:roughly|around|about|estimated|maybe|approximately|approx|circa|quasi|about|half|split|sharing|shared|ate part|left|remaining|leftover|scoop|slices|each|serving|pack|packet|bottle|jar|menu|per|nutritional|protein|carbs|fat|sugar|fibre|fiber|dry|frozen|raw|uncooked|before cooking|unpeeled|bone|boneless|shell|brisket|steak|ribeye|filet|fillet|tenderloin|striploin)\b|約|ずつ|あたり|当たり|半分|骨|残|[×/~±<>]|(?:\d|g)\s*[-–—x]\s*\d|(?:と|\b(?:and|plus|with|con|e))\s+\d/iu;
function explicitMass(text){
 if(uncertain.test(text))return;
 const amounts=[...text.normalize('NFKC').matchAll(mass)];
 if(amounts.length!==1||/^[1-9]\d*[.,]\d{3}$/u.test(amounts[0][1]))return;
 const [,n,unit]=amounts[0],grams=Number(n.replace(',','.'))*(unit.toLowerCase()==='kg'?1000:1);
 return grams>=.1&&grams<=20000?grams:0;
}
// A gram value alone need not describe the food in this photo. Accept only
// a complete meal statement or an unqualified weight paired with its own food.
function statedFoodMass(caption,item,photo){
 const value=String(caption||'').normalize('NFKC').trim().toLowerCase();
 if(!value||value.length>240||/[?%~±<>×]/.test(value)||portionDoubt(value))return;
 const grams=explicitMass(value);
 if(!grams)return;
 const incipit=/^(?:(?:i (?:ate|consumed|weighed|had)|ho (?:consumato|mangiato|pesato))\s+|私が食べた(?:のは|分は)\s*)/iu;
 const end=/(?:を?食べ(?:た|ました))$/u;
 const s=value.replace(/[。.！!]$/,'').trim();
 if(photo&&!incipit.test(s)&&!end.test(s))return;
 const phrase=s.replace(incipit,'').replace(end,'').trim();
 const [measure]=phrase.matchAll(mass);
 if(!measure||measure.index!==0&&measure.index+measure[0].length!==phrase.length)return;
 const label=phrase.replace(measure[0],'').trim().replace(/^(?:of |di |の)/iu,'').replace(/を$/,'').trim();
 if(!label||/[0-9,.;:\/~+=]/.test(label)||/\b(?:no|not|without|except|excluding|side|sides|less|under|up to|only|maximum|pack(?:age)?|plate|tray|left|rest|shared|meno|oltre|senza|piatto|avanzi)\b|以外|以上|未満|以下|まで|残|抜き|皿|容器|含む/iu.test(label))return;
 const name=String(item.name||'').normalize('NFKC').toLowerCase().trim();
 if(label===name||label==='パスタ'&&name==='pasta')return grams;
}
function named(x,y){
 const strip=t=>norm(t).replace(/\b(?:a|the|total|entire|whole|dish|combined|one|portion|meal|all|ingredients|full|serving|recipe|including|complete)\b/g,' ').replace(/\s+/g,' ').trim();
 const a=strip(x),b=strip(y?.split('|').at(-1));
 return a.length>=4&&a===b;
}
function componentsOnly(meal){
 const {items,review}=meal;
 if(items.length<3||items.some(weightLocked))return;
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
  if(items.length<2||review.restaurantLookup||items.some(weightLocked))return;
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


// A standalone statement about this serving can exclude a separate
// estimated extra. Never subtract a guessed amount from a mixed dish.
const extras=[
  ['oil',/^(?:oil|(?:extra virgin )?(?:olive|vegetable|cooking|canola|sunflower|sesame) oil|olio|olio di oliva|olio evo|油|オリーブオイル)$/u],
  ['sauce',/^(?:(?:house|dipping|side|extra|tomato|soy|hot|barbecue|bbq) )?sauce$|^(?:salsa|ソース)$/u],
  ['dressing',/^(?:(?:salad|house|caesar) )?dressing$|^(?:condimento|ドレッシング)$/u],
  ['butter',/^(?:(?:unsalted|salted) )?butter$|^(?:burro|バター)$/u],
  ['mayo',/^(?:mayo|mayonnaise|maionese|マヨネーズ|マヨ)$/u]
];
const noIntake=/^(?:(?:i (?:did not|didn't) eat (?:any(?:thing)?|this|it|any of (?:it|this))|nothing (?:was )?eaten|no food eaten|non ho mangiato (?:niente|nulla)|何も食べていません|食べていない|何も食べなかった)(?:[.,!] *(?:this (?:photo|picture) is )?(?:for )?reference(?: only)?)?)[.!。]?$/iu;
function selectionReview(meal,caption,photos){
 const text=caption.normalize('NFKC').trim();
 if(noIntake.test(text)){
   meal.items=[];
   meal.review.question='Nothing to log. Add a meal when you eat it.';
   return;
 }
 if(meal.items.length<2||meal.review.restaurantLookup||meal.review.local||meal.menuChoices||
   meal.items.some(x=>weightLocked(x)||x.mealMass||x.code||!x.providerEstimate))return;
 const omit=text.match(/^(?:no|without(?: the)?|hold the|senza(?: la| il)?|i (?:did not|didn't) (?:have|eat|use)(?: any| the)?) +([\p{L} ]{2,30})[!.]?$/iu)||
  text.match(/^(?:i left (?:the )?|(?:the )?)([\p{L} ]{2,24}?)(?: was)? untouched[!.]?$/iu)||
  text.match(/^([ぁ-龯ー]{1,15})(?:抜き|なし)(?:で)?[。.]?$/u);
 if(!omit)return;
 const term=norm(omit[1]),group=extras.find(([,re])=>re.test(term));
 if(!group)return;
 const [kind,identity]=group;
 const generic=[kind,'olio','油','salsa','ソース','condimento','ドレッシング','burro','バター','maionese','マヨ','マヨネーズ'].includes(term);
 const excluded=meal.items.filter(x=>generic?identity.test(norm(x.name)):term===norm(x.name));
 if(!excluded.length)return;
 if(photos>1||excluded.length!==1||meal.items.some(x=>!Number.isFinite(x.values?.kcal))){
   meal.review.question='Which portions should exclude the '+kind+'?';
   return;
 }
 meal.items=meal.items.filter(x=>x!==excluded[0]);
 meal.review.assumption=('Excluded the separate '+kind+' portion. '+(meal.review.assumption||'')).trim().slice(0,400);
}
function statedWeight(meal,x,grams){
 if(x.userWeight&&x.grams===grams&&x.low===grams&&x.high===grams)return;
 meal.items[0]={...x,grams,low:grams,high:grams,userWeight:true,note:'Stated amount · '+grams+' g'};
 if(x.grams!==grams)meal.review.assumption='Using your stated '+grams+' g. The recipe and nutrient values are estimates.';
}
export function portionReview(meal,caption='',photos=0){
 if(!meal?.items?.length||!meal.review)return meal;
 const {review}=meal;
 componentsOnly(meal);
 selectionReview(meal,caption,photos);
 if(!meal.items.length)return meal;
 removeOmission(meal,caption,photos);
 if(!photos)statedList(meal,caption);
 const x=meal.items[0],one=meal.items.length===1;
 const grams=one&&!review.restaurantLookup&&!review.local&&!meal.menuChoices&&!weightLocked(x)&&
   (consumedMass(caption)?.grams??statedFoodMass(caption,x,photos)??
     (!photos&&x.providerEstimate&&!x.url&&!x.product&&!x.brand?namedIntake(caption,x):undefined));
 // Do not accept the entire weight as intake by default when the text clearly
 // distinguishes the amount bought, left or shared. Never convert mL to grams.
 if(!photos&&!grams&&one&&!weightLocked(x)&&x.providerEstimate&&!x.url&&!x.product&&!x.brand&&
    !review.local&&!review.restaurantLookup&&!review.question&&!meal.menuChoices&&
    typeof caption==='string'&&caption.length<=240&&
    /\d\s*(?:kg|g|grams?|grammi|ml|グラム|ミリリットル)(?![a-z])/iu.test(caption.normalize('NFKC'))&&
    (portionDoubt(caption.replace(/\b(?:leftovers?|combined|takeaway|each|half[ -]and[ -]half)\b|\d+\s*%\s*(?:cocoa|milk|fat|dark|chocolate|cacao)\b/giu,''))||
      /\b(?:except for|only \d+|thirds|quarters|share was|my portion|amount consumed|half of|only ate|but ate|diviso|mia parte)\b|飲んだ分|飲んだ量|食べた分|のうち|残った|食べ残し/iu.test(caption)||
      /\bstarted (?:out )?with\b.*\b(?:ate|had|consumed)\b|\b(?:my|personal) (?:share|part|portion)|\b(?:divis[oaie]|dividendo|dividere|spartit[oaie]|a metà|in parti uguali|metà per uno|a testa|ho mangiato solo)\b|取り分|分けた|分けました/iu.test(caption))){
   review.question='Does the amount shown match what you actually had?';
 }
 if(grams){
   statedWeight(meal,x,grams);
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

// The single # stands for a checked food weight. A plate, side dish,
// volume, another diner or a second quantity invalidates the whole rule.
// Always compute from the stated total, even if the model already divided it.
function statedFraction(text,grams){
  const t=text.replace(/⁄/gu,'/').replace(/(?:\.|。) */gu,' ')
    .replace(/\b(?:two thirds|due terzi)\b|[3三]分の[2二]/gu,'2/3')
    .replace(/\b(?:(?:one|a) third|un terzo)\b|[3三]分の[1一]/gu,'1/3')
    .replace(/\b(?:three quarters|tre quarti)\b|[4四]分の[3三]/gu,'3/4')
    .replace(/\b(?:(?:one|a) quarter|un quarto)\b|[4四]分の[1一]/gu,'1/4')
    .replace(/\bhalf\b|metà|半分/gu,'1/2');
  const fraction=t.match(/[123]\/[234]/u)?.[0];
  const f={'1/2':.5,'1/3':1/3,'2/3':2/3,'1/4':.25,'3/4':.75}[fraction];
  if(!f||t.includes('@'))return;
  const line=t.replace(fraction,'@');
  if(line.startsWith('i left ')&&line.includes('took the rest home'))return;
  const english=/^i (?:ate|consumed|finished|had|left) (?:exactly )?@ of (?:a |the |my )?# (?:meal|portion|serving|dish)$/u.test(line);
  const rest=/^i (?:(?:ate|consumed|finished|left) (?:(?:the )?(?:other|remaining) )?@(?: of (?:my|the) (?:meal|portion|serving))?(?: and took the rest home)?|took @ (?:of )?(?:my|the) (?:meal|portion|serving) home and ate the rest) (?:the |my )?(?:whole|full|original|entire|complete) (?:meal|portion|serving) (?:was|weighed) #$/u.test(line);
  const italian=/^ho (?:mangiato|consumato|lasciato) (?:solo )?(?:i |la )?@ (?:della (?:porzione|pietanza)|del pasto) (?:da|di) #$/u.test(line);
  const japanese=/^(?:# ?の(?:料理|食事)(?:を|のうち)|(?:料理|食事)は(?:全部で|合計) ?# ?)@(?:を|だけ|だけを)?(?:残し(?:た|ました)|食べ(?:た|ました))$/u.test(line);
  if(!english&&!rest&&!italian&&!japanese)return;
  const uneaten=/^(?:i (?:left|took)|ho lasciato) |残し/u.test(line);
  const n=Math.round(grams*(uneaten?1-f:f)*1000)/1000;
  if(n>=.1)return {grams:n,split:true};
}


// Only a complete statement about the edible meal can constrain every part.
// A lone "200 g chicken" in a mixed plate must never resize its sides.
export function consumedMass(input){
  if(typeof input!=='string'||input.length>240)return;
  const amounts=[];
  const text=edibleStatement(input).normalize('NFKC').toLowerCase().trim().replace(/[!。.]$/,'')
    .replace(mass,(all,n,u)=>{
      if(/^[1-9]\d*[.,]\d{3}$/.test(n))return all;
      const g=Math.round(Number(n.replace(',','.'))*(u==='kg'?1000:1)*1000)/1000;
      if(g<.1||g>20000)return all;
      amounts.push(g);
      return '#';
    }).replace(/[\s,:：、]+/gu,' ').trim()
    .replace(/^(?:(?:for|at) (?:breakfast|lunch|dinner|supper)|(?:a|per) (?:colazione|pranzo|cena)) (?=i (?:ate|consumed|had|finished)|ho (?:mangiato|consumato))/u,'')
    .replace(/^(?:朝食|昼食|夕食|昼ごはん|晩ご飯)(?:で|に|は) *(?=食べた|合計|全部で|#)/u,'')
    .replace(/^(?:i (?:had|finished) |i (?:ate|consumed) (?:exactly|precisely) )(?=#)/u,'i ate ')
    .replace(/^(?:ho consumato |ho (?:mangiato|consumato) (?:esattamente|in tutto|complessivamente) )(?=#)/u,'ho mangiato ');
  const [g,left]=amounts;
  if(/\b(?:including the (?:plate|container)|gross weight)\b|(?:[?？])/.test(input))return;
  if((input.includes('#')||input.includes('＃')))return;
  if(amounts.length===2&&/^(?:# served # left|(?:i was )?served #(?: and|[.])? (?:i )?left #|# served i left #|serviti # avanzati #|#のうち#残した)$/.test(text)&&g-left>=.1)
    return {grams:Math.round((g-left)*1000)/1000,split:true};
  if(amounts.length!==1)return;
  if(/^(?:(?:(?:i )?(?:ate|consumed|weighed) |ho mangiato )?# (?:total|in total|in totale|totali)|(?:i ate|i consumed|ho mangiato) (?:a total of |in totale )?#|(?:total eaten|total consumed|edible weight|net food weight|whole meal|meal total|totale mangiato|peso netto del cibo) #|(?:合計|全部で|食べた量) ?#(?:を?食べた)?|#を?食べた)$/.test(text))
    return {grams:g};
  if(/^(?:(?:i )?(?:ate|consumed) # (?:of (?:the |this |my )?(?:meal|food) )?(?:total|in total)|(?:i )?(?:ate|consumed) (?:a total of )?# of (?:the |this |my )?(?:meal|food)|(?:total (?:edible )?(?:meal |food )?weight|weighed food|food only) #|ho mangiato # (?:in tutto|in totale)|(?:食べたのは|食べた量は) ?#(?:です|でした)?)$/iu.test(text))return {grams:g};
  if(/^(?:(?:ho )?mangiato (?:in totale )?#(?: in totale| di cibo)?|(?:(?:in totale|in tutto|complessivamente) ho (?:mangiato|consumato)|peso totale del pasto|peso del cibo|peso totale) #|(?:全部で|合計|食べた分は|食べたのは|食べた量は|食べた量|実際に食べた量は|食事の総重量は) ?#(?:でした|です|食べました|を?食べた|を?食べました)?|#(?:だけ)?を?食べました|(?:i )?(?:ate|consumed) # (?:in all|altogether|of food|of food in total))$/iu.test(text))
    return {grams:g};
  if(/^(?:i (?:ate|consumed) # (?:of (?:it|this|that|the whole dish)|of (?:the |this |my )?(?:lunch|dinner|breakfast|dish|meal|food) in total)|(?:in total|altogether) i (?:ate|consumed|had) #|(?:the |my )?(?:food|meal|portion|serving|edible portion) (?:alone )?weighed #(?: (?:in )?total)?|(?:the )?(?:food|meal|net|total edible) weight (?:was )?#|(?:i ate|i consumed) # (?:net|total) (?:without the plate|excluding the plate|food only)|(?:ho mangiato|ho consumato) # (?:di cibo in totale|complessivi|netti)|(?:合計で|食べたのは合計|食べた量は合計|全部で) ?#(?:です|でした|食べました|を食べた)?|#(?:だけ)?食べた)$/u.test(text))
    return {grams:g};
  const exact=statedFraction(text,g);
  if(exact)return exact;
  // The whole portion and the fraction must both be explicit.
  const share=text.match(/^(?:ho (mangiato|consumato|lasciato|portato a casa) (?:solo )?(metà|un terzo|due terzi|un quarto|tre quarti) (?:della (?:porzione|pietanza)|del (?:piatto|pasto)) (?:da|di) #|(?:la porzione|il (?:piatto|pasto)) (?:pesava|era di) # (?:e )?(?:ne )?ho (?:mangiato|consumato) (metà|un terzo|due terzi|un quarto|tre quarti))$/u);
  if(share){
    const fraction={'metà':.5,'un terzo':1/3,'due terzi':2/3,'un quarto':.25,'tre quarti':.75}[share[2]||share[3]];
    const amount=g*(/^(?:lasciato|portato a casa)$/.test(share[1])?1-fraction:fraction);
    if(amount>=.1)return {grams:Math.round(amount*1000)/1000,split:true};
  }
  // Equal leftovers can precede a whole-meal measurement. A portion of
  // one component, a shared table, or another claim must not fit this form.
  if(g>=.2 && /^i (?:took (?:exactly )?half (?:of it )?home|ate (?:exactly )?half(?: of it)?|left half(?: of it)?) (?:and )?(?:the |my )?(?:whole|full|original) (?:meal|portion|dish|serving|bowl|wrap|sandwich) (?:was|weighed) #$/u.test(text))
    return {grams:g/2,split:true};
  // A precise original weight and explicit equal share. A bare 'half' is
  // insufficient, since a model may already have applied it.
  if(/^(?:(?:i )?(?:ate|finished|left|took home) (?:exactly )?half of (?:the |a |my )?# (?:meal|portion|serving|wrap|sandwich|bowl)|(?:the )?(?:whole |full )?(?:portion|meal|serving|wrap|sandwich) (?:was |weighed )?# (?:and )?i (?:took (?:exactly )?half (?:of it )?home|ate (?:exactly )?half|left half)|# (?:meal|portion|serving|total) (?:i )?(?:ate half|took half home|left half)|ho mangiato metà (?:della porzione da|di) #|#の半分を?食べ(?:た|ました)|#のうち半分(?:食べた|残した))$/iu.test(text)&&g>=.2)
    return {grams:g/2,split:true};
  const namedShare=text.match(/^(?:i (?:ate|consumed|finished|left) )(half|one third|a third|a quarter|one quarter|three quarters|1[⁄/]2|1[⁄/]3|1[⁄/]4|3[⁄/]4|[1-9]\d?(?:\.\d+)? ?%)(?: of it)? (?:and )?(?:the |my )?(?:whole|full|original) (?:meal|portion|dish|serving|bowl|wrap|sandwich) (?:was|weighed) #$/u);
  if(namedShare){
    const s=namedShare[1].replace('⁄','/').replace(/^a third$/,'one third');
    const f={'half':.5,'one third':1/3,'a quarter':.25,'one quarter':.25,'three quarters':.75,'1/2':.5,'1/3':1/3,'1/4':.25,'3/4':.75}[s]??Number.parseFloat(s)/100;
    const amount=g*(text.startsWith('i left ')?1-f:f);
    if(amount>=.1)return {grams:Math.round(amount*1000)/1000,split:true};
  }
  const part=text.replace(/⁄/gu,'/').replace(/(\d) %/gu,'$1%').match(/^(?:i (?:ate|consumed|left) )?(half|one third|a quarter|one quarter|three quarters|1\/2|1\/3|1\/4|3\/4|[1-9]\d?%) of (?:a |the |my )?# (?:meal|portion|serving|wrap|bowl|sandwich)$/);
  if(!part)return;
  const f={'half':.5,'one third':1/3,'a quarter':.25,'one quarter':.25,'three quarters':.75,'1/2':.5,'1/3':1/3,'1/4':.25,'3/4':.75}[part[1]]??Number.parseInt(part[1],10)/100;
  const eaten=g*(text.startsWith('i left ')?1-f:f);
  if(eaten>=.1)return {grams:Math.round(eaten*1000)/1000,split:true};
}

// The individual shares remain estimates. Never substitute a model's
// ingredient guess for a measured ingredient or scale a menu/label.
export function fitConsumed(meal,caption){
  const measured=consumedMass(caption);
  if(!measured||!meal?.review||!meal?.items?.length||meal.review?.restaurantLookup||meal.review?.local||meal.menuChoices)return;
  const {items}=meal, {grams,split}=measured;
  if(items.some(x=>weightLocked(x)||!Number.isFinite(x.grams)||x.grams<.01))return;
  const factor=grams/items.reduce((s,x)=>s+x.grams,0);
  if(!(factor>0&&Number.isFinite(factor)))return;
  const single=items.length===1;
  const revised=items.map(x=>{
    const g=x.grams*factor;
    const lo=single?g:x.low>0&&x.low<x.grams?Math.max(.01,x.low*factor):g;
    const hi=single?g:x.high>x.grams?Math.min(grams,x.high*factor):g;
    return {...x,grams:g,low:lo,high:hi,userWeight:single,
      ...(single?{}:{mealMass:grams,shareMass:g}),
      note:single?'Stated amount · '+grams+' g':'Estimated share of '+grams+' g',
      estimated:[...new Set([...(x.estimated||[]),...Object.keys(x.values||{})])]};
  });
  if(revised.some(x=>x.grams<.01||x.grams>20000))return;
  const review={...meal.review};
  if(/^Are the estimated portions right\?/.test(review.question||''))review.question='';
  review.assumption=single?'Using '+grams+' g eaten. Nutrient values are estimates.':
    'Using '+grams+' g eaten. Ingredient shares are estimated.'+(split?' Assumes an even share of each ingredient.':'');
  const prior=meal.review.assumption;
  if(prior&&!/\d\s*(?:g|kg|grams?|oz)\b|Using \d|\b(?:half|fraction|leftover)\b/i.test(prior))
    review.assumption=(review.assumption+' '+prior).slice(0,400);
  if(!single&&(factor<.45||factor>2.2||split||revised.every(x=>x.low===x.high)))
    review.question||='Were the ingredient proportions similar? Check portions if they differed.';
  return {...meal,items:revised,review};
}

// For a weighed total, simultaneously taking every ingredient's high or low
// would violate mass conservation. Allocate remaining grams to the leanest
// or densest ingredient first, respecting its interval. Ignore stale constraints.
export function constrainedSpan(items,key){
  const target=items[0]?.mealMass;
  if(!Number.isFinite(target)||target<=0||items.length<2||
    items.some(x=>x.mealMass!==target||x.shareMass!==x.grams||anchored(x)||!Number.isFinite(x.values?.[key])||
      !(x.low>0&&x.low<=x.grams&&x.grams<=x.high&&x.high<=target))||
    Math.abs(items.reduce((s,x)=>s+x.grams,0)-target)>.0001)return;
  const rows=items.slice().sort((a,b)=>a.values[key]-b.values[key]);
  const extreme=list=>{
    let free=Math.max(0,target-list.reduce((s,x)=>s+x.low,0));
    return list.reduce((total,x)=>{
      const more=Math.min(free,x.high-x.low);
      free-=more;
      return total+(x.low+more)*x.values[key]/100;
    },0);
  };
  return [extreme(rows),extreme(rows.reverse())];
}

// Permit unrelated meal-time and photographic context as separate sentences.
// Never discard a quantity, exclusion, correction, or location to force a match.
function edibleStatement(text){
  const parts=text.normalize('NFKC').toLowerCase().trim()
    .split(/(?:[。!?\n;]|(?<!\d)\.|\.(?!\d))\s*/u).map(s=>s.trim()).filter(Boolean);
  if(parts.length<2||/[?]/.test(text))return text;
  const filler=/^(?:(?:this|that|it) (?:was|is) (?:my )?(?:breakfast|lunch|dinner|snack|meal)(?: today)?|(?:my |for )?(?:breakfast|lunch|dinner|snack)|(?:the |my )?whole (?:meal|breakfast|lunch|dinner|dish)|(?:photo|lighting) (?:is|was) (?:dark|dim|poor)|(?:same|one) (?:meal|plate|dish)(?: from (?:another|different) angle)?|(?:the )?(?:plate|bowl) (?:is )?(?:excluded|not included)|(?:food only|no plate|without the plate)|(?:era )?(?:il mio pranzo|la mia cena|pranzo|cena|colazione)|(?:写真は)?(?:朝食|昼食|夕食|昼ごはん|夜ご飯)(?:です|でした)?|皿を除く)$/iu;
  const remaining=parts.filter(p=>!filler.test(p));
  if(remaining.length===2&&remaining.some(p=>/^i (?:ate (?:exactly )?half(?: of it)?|left half(?: of it)?|took (?:exactly )?half (?:of it )?home)$/iu.test(p)))return remaining.join(' ');
  return remaining.length===1?remaining[0]:text;
}

// A named item's starting weight is not an eaten amount. Accept only a
// complete statement about one matching food, using the caption as the
// source of the new amount. Never multiply the provider's guessed weight.
function namedIntake(caption,item){
  if(typeof caption!=='string'||caption.length>180||/[#＃@＠?？]/u.test(caption))return;
  const amounts=[];
  const input=caption.normalize('NFKC').toLowerCase().trim().replace(/[!.。]$/u,'')
    .replace(/⁄/gu,'/').replace(mass,(all,n,u)=>{
      if(/^[1-9]\d*[.,]\d{3}$/.test(n))return all;
      const g=Number(n.replace(',','.'))*(u==='kg'?1000:1);
      if(g<.1||g>20000)return all;
      amounts.push(g);
      return '#';
    }).replace(/[\s,:、]+/gu,' ').trim();
  const [g,left]=amounts;
  const name=String(item.name||'').normalize('NFKC').toLowerCase().trim();
  if(!g||!name||name.length>68||/[^ \p{L}\p{M}’'-]/u.test(name)||
     /\b(?:and|or|with|plus|raw|uncooked|before|bone|shell|pack|bottle|jar|weighed|net|left|ate|total|half|without)\b|生の|骨付き|容器|食べ|残し/u.test(name))return;
  if(!input.includes(name))return;
  const s=input.replace(name,'@');
  const valid=n=>n>=.1&&n<=20000?Math.round(n*1000)/1000:undefined;
  if(amounts.length===2){
    // Only a complete statement about this one matching item can choose
    // between initial weight and intake. Never rescale an already correct share.
    if(left<=g&&/^(?:(?:un |una |il |la )?@ da # (?:ma )?ne ho mangiat[oaie] (?:solo )?#|(?:my|the) @ was #[.]? i (?:only )?(?:ate|consumed) #|#の@を#(?:だけ)?食べ(?:た|ました))$/u.test(s))return valid(left);
    if(/^(?:a |an |my |the )?# @ with # (?:left|remaining|uneaten)$/u.test(s))return valid(g-left);
    if(/^(?:(?:a |an )?# (?:of )?@(?:[.]? (?:and )?(?:i )?left| except for) #(?: uneaten)?|#の?@を#残し(?:た|ました)|@#のうち#残し(?:た|ました)|(?:un |una )?@ da # ne ho lasciat[oi] #)$/u.test(s))return valid(g-left);
    if(left<=g&&/^(?:(?:a |an )?# @ (?:but )?only # eaten|(?:i )?started (?:out )?with # (?:of )?@(?:[.]? (?:but |and )?(?:i )?(?:only )?(?:ate|consumed) (?:only )?#)(?: of it)?|(?:ho )?iniziato con # (?:di )?@ (?:ma )?(?:ne )?ho mangiat[oaie] (?:solo )?#|@#のうち#(?:だけ)?食べ(?:た|ました))$/u.test(s))return valid(left);
  }
  if(amounts.length!==1)return;
  if(/^(?:my (?:share|portion) (?:was # (?:of )?@|of (?:the )?@ (?:was|weighed) #)|i ate (?:exactly )?# of (?:a |an )?shared @|la mia (?:parte|porzione) di @ (?:era (?:di )?|pesava )?#|@の取り分は#)$/u.test(s))return valid(g);
  const share=s.match(/^(?:(?:i )?(?:ate|had|consumed) (?:only )?(half|one third|a third|a quarter|one quarter|two thirds|three quarters|1\/[234]|[23]\/[34]) of (?:a |an |the )?# @|ho mangiato (?:solo )?(metà|un terzo|un quarto|due terzi|tre quarti) di (?:un |una )?@ da #|#の?@を(半分|[234]分の[123])(?:だけ)?食べ(?:た|ました))$/u);
  if(!share)return;
  const f=share[1]||share[2]||share[3];
  const jp=f.match(/^(\d)分の(\d)$/u);
  const ratio=jp?+jp[2]/+jp[1]:f.includes('/')?+f[0]/+f[2]:
    ({half:.5,'one third':1/3,'a third':1/3,'a quarter':.25,'one quarter':.25,'two thirds':2/3,'three quarters':.75,'metà':.5,'un terzo':1/3,'un quarto':.25,'due terzi':2/3,'tre quarti':.75,'半分':.5})[f];
  return ratio>0&&ratio<1?valid(g*ratio):undefined;
}


function portionDoubt(caption){
  return /\b(?:half|quarter|third|split|shared|took home|takeaway|only part|some left|left(?:overs?)?|remaining|remainder|rest of|didn.t finish|part of|less than|most of|fraction|each|combined|between us|mezz[ao]|un (?:terzo|quarto)|due terzi|tre quarti|avanzi|lasciat[oaie]|avanzat[aeio]|rimast[aeio]|solo una parte|condivis[ao])\b|\bmetà(?!\p{L})|[%¼½¾⅓⅔]|(?:\d+\s*[⁄/]\s*\d+)|半分|半量|割(?:だけ|食)|残し|残り|分の|一部|シェア/iu.test(caption);
}

// Do not multiply guesses when a model could already have applied "half".
// Text can tell us how much was used. It doesn't prove that the model
// counted it, or counted it only once. Keep estimates intact for review.
function extraConflict(items,text,assumption){
 if(!items.length)return false;
 const caption=text.toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/gu,' ');
 const quantities=/(?<![\p{L}\d./⁄-])(\d+(?:[.,]\d+)?|one|two|half|a) *(g|grams?|gramm[io]|tsp|tbsp|teaspoons?|tablespoons?|ml)\b *(?:(?:of|di) )?((?:extra virgin )?(?:olive |vegetable |cooking |canola |sunflower |sesame )?oil|olio(?: di oliva| d'oliva| evo)?|mayo(?:nnaise)?|maionese|(?:unsalted |salted )?butter|burro|(?:salad )?dressing|condimento|(?:soy )?sauce|salsa)\b/gu;
 const claims=[...caption.matchAll(quantities)].map(([,n,u,k])=>[n,u,k]);
 for(const [,k,n,u] of caption.matchAll(/(オリーブオイル|マヨネーズ|バター|ドレッシング|ソース|油) *(\d+(?:[.,]\d+)?) *(g|グラム|ml)(?![a-z])/gu))claims.push([n,u,k]);
 const seen=new Set();
 for(const [n,u,k] of claims){
   const kind=extras.find(([,re])=>re.test(norm(k)))||(/^olio /u.test(k)&&extras[0]);
   if(!kind)continue;
   const [family,identity]=kind;
   const rows=items.filter(x=>identity.test(norm(x.name))||family==='oil'&&norm(x.name)==='olio d oliva');
   if(seen.has(family)||rows.length!==1)return true;
   seen.add(family);
   const row=rows[0],name=norm(row.name);
   const olive=s=>/^(?:(?:extra virgin )?olive oil|olio (?:di oliva|d oliva|evo)|オリーブオイル)$/u.test(s);
   if(olive(norm(k))!==olive(name))return true;
   const count=({one:1,two:2,half:.5,a:1})[n]??Number(n.replace(',','.'));
   const gram=/^(?:g|grams?|gramm[io]|グラム)$/u.test(u);
   // Compare only. FNDDS 2710186 provides 14 g per US tablespoon of olive
   // oil. Never assign a measured mass from a spoon or a volume.
   const target=gram?count:olive(name)&&u!=='ml'?count*14/(/^(?:tsp|tea)/u.test(u)?3:1):NaN;
   if(!(target>0)||!Number.isFinite(row.grams)||Math.abs(row.grams-target)>(gram ? .005 : .75))return true;
   const context=[assumption,...items.filter(x=>x!==row).map(x=>x.name+' '+(x.note||''))].join(' ');
   if(/\b(?:oil|olio|butter|burro|mayo(?:nnaise)?|maionese|dressing|condimento|sauce|salsa)\b|オイル|マヨネーズ|バター|ドレッシング|ソース|油/iu.test(context))return true;
 }
 return false;
}

// Prefer one high-value question over silent correction or a row per warning.
export function photoReview(meal,caption='',photos=0,dim=false){
  if(!photos||!meal?.items?.length||meal.menuChoices||meal.review?.local||
    meal.items.some(x=>anchored(x)||x.confirmed||x.unconfirmed||/product label|nutrition label/i.test(x.source||'')))return meal;
  const text=caption.normalize('NFKC').trim();
  const result=fitConsumed(meal,text)??meal;
  const review=result.review;
  if(!review||review.restaurantLookup||review.question&&!/^Are the estimated portions right\?/.test(review.question))return result;
  // Only after menu, package and photo grouping have settled can one
 // named visual estimate be reconciled with an explicit eaten weight.
 const single=photos===1&&result.items.length===1&&result.items[0];
 if(single&&!weightLocked(single)&&single.providerEstimate&&!single.url&&!single.product&&!single.brand&&
    !review.productLookup&&!review.searched&&!review.links?.length){
    const grams=namedIntake(text,single);
    if(grams)statedWeight(result,single,grams);
 }
 const massKnown=result.items.every(x=>x.mealMass||x.userWeight);
  // A size cue changes what to ask, never the food weight. A diameter
  // does not give depth or density, and two views are not two servings.
  const pair=photos>1&&/\b(?:before (?:and |& )?after|before\s*\/\s*after|before\b.{0,76}\bafter|served\b.{0,58}\b(?:remaining|leftovers?)|prima e dopo)\b|食前.{0,36}食後|食べる前.{0,38}食べた後/iu.test(text);
  const ownShare=/\b(?:my (?:portion|share) only|only my (?:portion|share)|ate (?:all|everything|the whole (?:meal|plate|portion))|nothing left|no leftovers|mangiato tutto)\b|完食|全部食べ/iu.test(text);
  const shareCue=text.replace(/\b(?:no leftovers?|nothing left|(?:on|to) (?:the )?left|left (?:side|plate|photo|image)|half[- ]and[- ]half)\b/giu,'');
  // Finishing one component does not settle the portion of another.
  // A full and partial cue together warrant review, never automatic scaling.
  const mixedShare=ownShare&&result.items.length>1&&
    /\b(?:half|quarters?|thirds?|most of|only part|left (?:the|some|most)|except|un terzo|un quarto|tranne)\b|\bmetà(?!\p{L})|\d+\s*[⁄/]\s*\d+|半分|半量|分の|残し/iu.test(shareCue);
  const uncertainShare=mixedShare||!ownShare&&(portionDoubt(shareCue)||/\b(?:started (?:out )?with|but (?:only )?ate|my (?:part|portion|share)|share was|divis[oaie]|spartit[oaie]|in parti uguali|a testa|mia parte|mia porzione)\b|取り分|分けた|分けました/iu.test(text))&&!result.items.some(x=>x.userWeight);
  const same=photos===2&&/\b(?:(?:two|2|different) (?:angles|views)|(?:top|overhead|above|front) (?:and|plus|&) (?:the )?side(?: view)?|second angle|due angolazioni)\b|別角度|違う角度/iu.test(text)||/\b(?:same (?:food|plate|meal|wrap|dish)|different (?:angle|view)s? of (?:one|the same)|one (?:plate|meal)|stess[ao] (?:piatto|pietanza))\b|同じ(?:皿|料理|食事)/iu.test(text);
  const different=/\b(?:different (?:meals|dishes|plates|foods)|separate (?:plates|meals|dishes)|both (?:dishes|plates)|two (?:dishes|plates|meals)|piatti (?:diversi|separati)|due piatti)\b|別々|別の(?:皿|料理)|二皿|両方/iu.test(text);
  const detail=(text+' '+result.name+' '+(review.assumption||'')+' '+result.items.map(x=>x.name).join(' ')).toLowerCase();
  const dressing=/\b(?:dressing|oil|mayo(?:nnaise)?|sauce|butter|condimento|olio|salsa)\b|ドレッシング|ソース|油/iu;
  const disputed=/\b(?:hard to (?:see|judge|tell|estimate)|can(?:not|.t) (?:tell|determine|estimate)|difficult to (?:see|judge|estimate)|not (?:specified|clear|known|shown|visible)|poor lighting|blurry|out of frame|blocked|too dark|unseen|impossible to see|hidden|occluded|obscured|unknown|unclear|not sure|uncertain|cannot see|underneath|unsure|under the|may contain|might (?:have|include)|can.t see|not visible|not explicitly identified|nascost[ao]|copert[ao]|non si vede|non so|incert[ao])\b|隠れ|見えない|不明|わから/iu;
  // Remove only the specific extra that was already excluded or measured.
  // "No butter" does not settle a separate uncertainty about cooking oil.
  const known=new Set();
  const extrasOnly=/(?:\b(?:no|without|senza) (?:the |any |extra |la |il )?|(?:\d+|one|two|half) *(?:tsp|tbsp|teaspoons?|tablespoons?|g|ml)\b *(?:of )?(?:(?:extra virgin |olive |soy |salad )*))\b(oil|butter|dressing|sauce|mayo(?:nnaise)?|olio|burro|salsa|condimento)\b|(ドレッシング|油|ソース|バター)(?:抜き|なし)/giu;
  const remainder=text.replace(extrasOnly,(_,en,jp)=>{known.add((en||jp).toLowerCase());return ' '});
  const unresolved=s=>s.replace(/\b(?:oil|butter|dressing|sauce|mayo(?:nnaise)?|olio|burro|salsa|condimento)\b|ドレッシング|油|ソース|バター/giu,k=>known.has(k.toLowerCase())?' ':k);
  const possibleFat=remainder+' '+unresolved(review.assumption||'');
  const uncertainOil=(disputed.test(possibleFat)||/\b(?:possibly|possible|maybe|might|unspecified|unsure|how much|uncertain amount|unmeasured|on the side|not included|may be|some added)\b/iu.test(possibleFat))&&
    (dressing.test(possibleFat)||(!dressing.test(text)&&dressing.test(unresolved(detail))));
  const selection=/\b(?:not (?:my|mine)|for (?:him|her|someone else|them)|(?:only|just) (?:my|mine)|(?:partner|friend|sister|brother|guest)(?:.s| ate| drank)|belongs? to|someone else.s|(?:my|a) (?:friend|partner|brother|sister|wife|husband|guest)(?:.s| had| ate| ordered| got)|their (?:plate|meal|food)|i (?:only )?ate (?:just |only )?the (?:left|right|first|second))\b|友人の|友達が|del mio amico/iu.test(text)||/\b(?:only (?:the )?(?:first|second|third|last|left|right|one)|(?:first|second|third|last) (?:plate |one )?(?:is|was) mine|for (?:my |a )?(?:friend|partner|brother|sister)|not mine|i only ate|solo (?:il|la|quello|quella)|per (?:il |la )?mi[oa] amic[oa])\b|(?:自分|私)の分|だけ食べ|友達の/iu.test(text);
  // Finishing one's own plate does not mean a companion's food was eaten.
  const excluded=/\b(?:not (?:my|mine)|for (?:my |a )?(?:friend|partner|brother|sister|wife|husband|guest|him|her|someone else|them)|(?:friend|partner|brother|sister|wife|husband|guest)(?:.s| ate| drank| had| got| ordered)|belongs? to|someone else.s|their (?:plate|meal|food)|(?:del|per il) mio amico|(?:della|per la) mia amica)\b|友達[がの]|友人[がの]/iu.test(text);
  // Only disregard explicit viewpoint tags when comparing repeated views.
  // Two identical foods can still represent separate servings.
  const names=result.items.map(x=>norm(String(x.name).replace(/\s*[(\[](?:(?:top|side|overhead|front|second|first) (?:view|angle)|(?:photo|image|angle|view) [1-6])[)\]]\s*$/iu,'')));
  const duplicated=new Set(names).size<names.length;
  const grams=result.items.reduce((s,x)=>s+x.grams,0);
  const amounts=[...text.matchAll(mass)];
  const claimed=explicitMass(text);
  const cue=/\b(?:total|ate|eaten|consumed|net|finished|whole meal|weighed|totale|mangiat[oaie])\b|食べ|合計/iu.test(text);
  let question;
  const sizing=/\b(?:scale|depth|size|perspective|angle|distance|plate diameter|portion size|reference (?:object|point))\b|縮尺|大きさ|dimensioni/iu;
  const rescale=sizing.test(detail)&&(disputed.test(detail)||/\b(?:without|no|missing|lack of|lacks|no clear) (?:a |any |reliable |clear |visible |size |known )*(?:reference|scale|object)\b/iu.test(detail));
  const diameter=/(?:\d|\b(?:eight|nine|ten|eleven|twelve))\s*[- ]?(?:cm|mm|centimet(?:er|re)s?|inches|inch|in\b|["″]|センチ)|\b(?:standard|credit|bank) card\b/iu.test(text);
  if((excluded||selection&&!ownShare)&&(result.items.length>1||photos>1))question='Which items did you eat? Remove any that belonged to someone else.';
  else if(photos>1&&!different&&duplicated&&(same&&(!pair||ownShare)||pair&&ownShare&&!massKnown))question='Is the repeated portion a second serving?';
  else if(!massKnown&&pair&&!ownShare)question=dim||rescale
    ?'The views are hard to compare. How much of each food was left?'
    :'How much did you eat of each food? A rough fraction is enough.';
  else if(!massKnown&&uncertainShare)question='How much did you eat of each item? Check that the portions show only your share.';
  else if(!massKnown&&amounts.length&&cue&&(!claimed||Math.abs(grams-claimed)>.05))
    question='Is that weight for all the food you ate or just one ingredient?';
  else if(photos>1&&!pair&&(!same&&!different||same&&duplicated||different&&result.items.length===1))
    question=different?'Which foods belong to the other plate?':same?'Is the repeated portion a second serving?':'Do these photos show one meal from different angles or separate servings?';
  else if(extraConflict(result.items,text,review.assumption))question='Check Portions. Is the added ingredient counted exactly once?';
  else if(uncertainOil)question='Was oil or dressing included, and roughly how much?';
  else if(!massKnown&&disputed.test(detail)&&(dim||/\b(?:obscured|occluded|dark|dim|too dark|lighting|out of frame|blocked|hard to tell|not visible|cannot see|blurry|hidden|hard to see|out of view)\b/iu.test(detail))&&!rescale)
    question='What food is hidden or hard to see in the photo?';
  else if(!massKnown&&rescale&&!diameter&&!amounts.length)
    question='What was the plate size or serving size? An estimate is fine.';
  else if(!massKnown&&!text&&photos===1&&!result.items.some(weightLocked)){
    // Give priority to the component whose bounds change energy the most.
    // Never multiply a guessed share or treat a broad interval as precision.
    const impact=x=>x.low>0&&x.low<=x.grams&&x.high>=x.grams&&x.values?.kcal>0
      ?(x.high-x.low)*x.values.kcal/100:0;
    const main=result.items.reduce((a,b)=>impact(a)>=impact(b)?a:b);
    const visual=main.providerEstimate&&impact(main)>=180&&!main.product&&!main.url&&!main.brand&&
      !review.productLookup&&!review.searched&&!review.links?.length&&typeof main.name==='string';
    if(visual&&/^[\p{L} ’'-]{2,36}$/u.test(main.name))
      question='How much of the '+main.name+' did you eat? A count or fraction is enough.';
    // Do not repeat a long list or attribute its uncertainty to one component.
    else if(visual&&single&&/[\p{L}]/u.test(main.name))
      question='How much of this meal did you eat? A rough fraction is enough.';
  }
  if(question)review.question=question;
  return result;
}

// A total or leftover weight describes quantity, not food identity. Preserve
// named dishes even when their weight and the consumed fraction are clear.
export function mealWeightOnly(caption){
  return !!consumedMass(caption)&&!(/\b(?:wrap|bowl|sandwich)\b/iu.test(caption.normalize('NFKC')));
}
