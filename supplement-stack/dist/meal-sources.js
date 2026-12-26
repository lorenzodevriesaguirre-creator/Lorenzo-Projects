import {localOnly} from './dining-language.js?v=21u';
import {indusBowl} from './indus.js?v=18c';
import {officialPackage,visualPackage,weighedPackage} from './package-match.js?v=21u';
import {packageSentence,packageMarkets} from './package-portions.js?v=21u';
import {officialDrink} from './evidence.js?v=21u';
import {resolveOrder,mentionedChains} from './restaurants.js?v=18';
import {mealFor} from './order-review.js?v=21s';
import {localReview} from './resolver.js?v=21u';
import {refreshSources} from './food-web.js?v=21u';
import {compatible,exactFood,fill} from './composition.js?v=21u';
import {vitamins,minerals} from './references.js?v=21n';
import {badPanel} from './label.js?v=21u';
import {localDining} from './philippines.js?v=21u';

const clean=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const keys=new Set([...vitamins,...minerals,'choline','ala','la','epa','dha','tryptophan','trp','his','ile','leu','lys','met','phe','thr','val','fiber','sat','mono','poly','retinol']);
// Candidate lists describe comparable preparations. Only a matching data
// row can supply an estimate. The names of foods alone never supply a value.
function sameFamily(item){
  if(item.noAutoMatch||item.match||item.code||item.restaurant||item.fortified||!item.values)return;
  // The available reference tables are per 100 g. Volume-only packages
  // use grams as a legacy amount mirror, not a measured mass.
  if(item.basisUnit&&item.basisUnit!=='g'||item.ml>0&&item.basisUnit!=='g')return;
  const name=clean(item.name).replace(/[‐‑–—]/g,'-');
  const v=item.values;
  if(!['kcal','carbs','fat'].every(k=>Number.isFinite(v[k])&&v[k]>=0)||v.kcal<=0)return;
  const missingProtein=v.protein==null;
  if(!missingProtein&&(!Number.isFinite(v.protein)||v.protein<0))return;
  const ingredients=Array.isArray(item.ingredients)?item.ingredients.map(x=>x?.name||x).join(' '):item.ingredients;
  const text=name+' '+clean(ingredients);
  if(/\b(?:fortifi\w*|enriched|vitamin\w*|angereichert|verrijkt|arricchit[ao]|enriquecid[ao]|mineral blend|added calcium|calcium carbonate|calcium phosphate|iron added|ferrous|folic acid|imitation|sugar[ -]?free|dairy[ -]?free|non[ -]?dairy|vegan|veganer?|lactose[ -]?free|laktosefrei|plant[ -]?based|supplement|formula|isolate|shake|powder|infant|substitute|alcohol|low[- ]sodium|meal replacement|electrolytes?)\b|植物性|不使用|強化|ビタミン/.test(text))return;
  if(/\b(?:creatine|whey isolate|milk[ -]?free|dairy alternative|dairy substitute|plant milk|veganistisch|ferro aggiunto|zusatz von vitaminen|calcium enriched|lecithin blend)\b/.test(text))return;
  if(/\b(?:cheesecake|brownies?|cake bars?|pastry|ice-cream|toppings?|drizzled|dipped|flagel|panino|panini|hot dog|coated|breaded|crackers?|glazed|sundae|crepes?|infused|meal-replacement|reduced[ -]fat|sugar[ -]reduced|without|minus|extra protein|gluten[ -]?free|glutenfrei|lactosevrij|protein bar|dusted|frosting|icing|mix|starter|filling|stuffed|filled|sandwich|bagel|pizza|burger|soup|wrap|dip|pudding|mousse|ice cream|icecream|wafer|cookies?|biscuit|cake|muffin|cereal|granola|m[uü]sli|smoothie|milkshake|flavoured water|homemade|recipe)\b|サンド|アイス|クッキー|ケーキ/.test(name))return;
  const family=(group,...codes)=>({group,codes});
  const sweet=/chocola|schokolad|cacao|kakao|toffee|cookie|caramel|cocoa|チョコ/.test(name);
  if(/\b(?:cream cheese|philadelphia\b.*soft cheese|frischk[aä]se|roomkaas|formaggio fresco spalmabile)\b|クリームチーズ/.test(name)){
    if(sweet||/chive|herb|kraut|kräuter|knoblauch|garlic|onion|pepper|jalape|tuna|berries|paste|veggie|olive|flavo[u]?r|smoked|salmon|goat|ziege|snøfrisk|fruit|berry|almond|whipped|\b(?:light|reduced|lite|sauce|with|mit|met|aux|and|con)\b/.test(name))return;
    if(v.fat<18||v.fat>39||v.carbs>7||!missingProtein&&(v.protein<3.5||v.protein>10))return;
    // For a specifically identified plain spread, three declarations can
    // constrain the reference. Do not infer the missing protein.
    if(missingProtein&&(v.kcal<9*v.fat+4*v.carbs-5||v.kcal>9*v.fat+4*v.carbs+48))return;
    if(missingProtein&&!/\b(?:original|plain|natur(?:el)?|nature|classic|full fat)\b/.test(name))return;
    return family('cream','uk12551','ch14207','no01150','01017');
  }
  if(missingProtein)return;
  if(/\b(?:skyr|greek(?:[ -]style)? yo(?:gurt|ghurt)|yogh?urt greek(?:[ -]style)?|(?:high[ -])?protein\b.*\byo(?:gurt|ghurt)|griechischer joghurt|griekse yoghurt)\b/.test(name)){
    if(sweet||/drink|drik|creatine|whey|with cream|kefir|coconut|kokos|oat|nuss|nuts?|quark|crunch|chia|soy|soja|hafer|almond|goat|honey|split pot/.test(name))return;
    if(v.fat>=7&&v.fat<=11&&v.carbs<=5.5&&v.protein>=4&&v.protein<7&&!/skyr|protein/.test(name))return family('dairy','uk12555','no01335');
    if(v.protein<7||v.protein>12||v.fat>6||v.carbs>15)return;
    const vanilla=/vanilla|vanille|vanilje|vaniglia/.test(name),berry=/strawberry|erdbeer|jordbær|aardbei|fragola/.test(name);
    const fruit=berry||/blueberr|raspberr|himbeer|hindbær|frambo|cranberr|peach|mango|lemon|zitrone|passion|cherr|kirsch|banana|banane|fruit|berries|beeren/.test(name);
    if(!vanilla&&!fruit){
      if(v.carbs>5.2||!/natural|natur\b|plain|original|unsweetened|creamy|naturel|naturell|bianco/.test(name))return;
      return family('dairy',v.fat<.8?'01256':v.fat<3.2?'01287':'01293');
    }
    if(v.fat>=3)return;
    if(vanilla&&v.carbs>=7)return family('flavoured',v.fat<.8?'01286':'01297');
    if(berry&&v.carbs>=9)return family('flavoured',v.fat<.8?'01285':'01284');
    if(v.fat>1||v.protein<8)return;
    const primary=/banana|banane/.test(name)?'no01306':/raspberr|himbeer|hindbær|frambo/.test(name)?'no01307':'no01233';
    return family('cultured',primary);
  }
  if(!sweet&&/\b(?:kefir|kéfir)\b/.test(name)&&/plain|natural|natur\b|mild|organic|low fat|lowfat|fettarm/.test(name)&&!/fruit|berry|water|coconut|goat|vanil/.test(name)&&v.carbs<6.5)
    return family('dairy',v.fat<2?'01289':'no01084');
  const compound=/\b(?:with|mit|met|con|plus|and|assorted|blend|spread|flavou?red|variety|spiced|seasoned)\b|[+&]/.test(name.replace(/\bgreen & black['’]?s\b/,''));
  if(sweet&&(compound||/\b(?:drink|malt|candies|coffee|mint|macadamia|coconut|pieces|bites|truffles?|popcorn|fruit|orange|cherry|cranberries|raisins?|crispies|cinnamon|chips?|milkshake|sesame|pistachio|pecan)\b/.test(name)))return;
  if(/\b(?:milk chocolate|hi milk)\b|ミルクチョコレート/.test(name)&&!/nut|almond|pistachio|truffle|chip|caramel|bar with|spread|bites|yo[g]|crunch|peanut|raisins?|coconut|filled|sesame|アーモンド/.test(name))return family('cocoa','19120');
  if(/(?:white chocolate|ホワイトチョコレート)/.test(name)&&!/nut|truffle|chip|caramel|bar with|spread|berry|matcha|crunch|抹茶/.test(name))return family('cocoa','19087');
  if(/meiji.*almond chocolate|アーモンドチョコレート/.test(name)&&!/matcha|meltykiss|抹茶/.test(name))return family('cocoa','19132');
  if(/cacao|dark chocolate|zartbitter|cioccolato fondente|カカオ/.test(name)&&!/crunch|nut|berry|milk|orange|mint|almond|chips?|truffle|spread|butter|beverage|drink|fruit|raisins?|sea salt|クランチ/.test(name)){
    const percentages=[...name.matchAll(/(?:^|\s|[^\d.,])(\d{2})\s*%/g)];
    const pct=percentages.length===1?Number(percentages[0][1]):0;
    if(pct>=45&&pct<=85)return family('cocoa',pct>=70?'19904':pct>=60?'19903':'19902');
  }
  if(compound||/\b(?:cinnamon|cups?|whey|candy|caramel|raisins?|coating|raisins|fudge|coconut|pecan|sprinkles|syrup|jalapeño|bbq|bacon|salmon|shrimp|lemon|basil)\b/.test(name))return;
  if(/\b(?:peanut butter|pindakaas|erdnussmus|erdnussbutter|manteiga de amendoim|burro di arachidi)\b/.test(name)&&!sweet&&!/oat|reduced|bar\b|sauce|chip|honey|jelly|jam|almond|hazelnut|coconut|omega|protein/.test(name)&&v.fat>=42&&v.protein>=18)
    return family('nuts',...(/crunchy|chunky/.test(name)?['16097','16397']:['uk14892','ch751','no06559','16167','16398']));
  if(!sweet&&!/mix|butter|spread|caramel|flavo[u]?r|honey|coated|oil[- ]roast|crusted|smoked|spiced|bbq|salted caramel|truffle|milk|drink|chips/.test(name)&&v.fat>40){
    if(/\b(?:raw )?almonds?\b/.test(name)&&!/peanut|hazelnut|cashew/.test(name))return family('nuts',/roasted/.test(name)?'12063':'12061');
    if(/\b(?:dry[ -]roasted|roasted) peanuts\b/.test(name))return family('nuts',/unsalted/.test(name)?'16390':'16090');
    if(/\b(?:raw|dry[ -]roasted) cashews?\b/.test(name))return family('nuts',/roasted/.test(name)?'12085':'12087');
    if(/\b(?:walnuts|walnut halves)\b/.test(name)&&!/roasted|almond|peanut/.test(name))return family('nuts','12155');
    if(/\braw pistachios\b/.test(name))return family('nuts','12151');
  }
  if(/\b(?:tomato ketchup|tomatenketchup|heinz ketchup)\b/.test(name)&&!/reduced|less|curry|spicy|light/.test(name))return family('condiment','11935');
  if(/\b(?:mayonnaise|mayonaise|maionese)\b/.test(name)&&!/garlic|mustard|dijon|light|reduced|truffle|olive|ketchup|chilli|chili|chive|salad|eggless|aioli/.test(name)&&v.fat>=73&&v.fat<=83&&v.protein>=.5&&v.protein<=2)
    return family('mayo','no08009');
  if(!sweet&&!/fruit|raisins?|coconut|walnut|seed|sesame|cheese|stuffed|herb|garlic|olive|tuna|toasted|crouton|chips/.test(name)){
    if(/\b(?:rye crisp ?bread|crisp ?bread rye|knäckebrot roggen|roggenknäckebrot|ryvita dark rye|rugknækbrød)\b/.test(name))
      return family('grain','no05396','no05148','uk11822','18216');
    if(/\b(?:pumpernickel|roggenvollkornbrot|volkoren roggebrood)\b/.test(name))return family('grain','no05184');
    if(/\b(?:dark rye bread|wholegrain rye bread|rye sourdough bread|sourdough rye bread|roggenbrot|rugbrød)\b/.test(name))
      return family('grain','ch830','ch846','no05273');
    if(/\bciabatt(?:a|in|ini)\b/.test(name))return family('grain','uk11969','18029');
  }
  if(!sweet&&!/protein|baked|reduced|low fat|sweet potato|lentil|popped (?:chips|crisps)|veggie|chickpea|cheese|chicken|honey|coated|kettle corn/.test(name)){
    if(/\b(?:potato chips|chipsfrisch|potato crisps|kartoffelchips|patatine fritte in busta)\b|ポテトチップス/.test(name)&&!/corn|rice|tortilla/.test(name))return family('chips','19411','no06007');
    if(/\b(?:corn tortilla chips|tortilla chips|mais tortilla chips)\b/.test(name)&&!/doritos|nacho|salsa|lime/.test(name))return family('chips','no12017','ch932','2708202');
    if(/\b(?:rice cakes?|rijstwafels|reiswaffeln|gallette di riso)\b/.test(name)&&!/yog|corn|seed|multigrain/.test(name))return family('grain','no05194','2708162');
    if(/\b(?:hard pretzels?|pretzel sticks|salzstangen)\b/.test(name)&&!/soft|butter/.test(name))return family('grain','19047');
    if(/\bair[ -]popped popcorn\b/.test(name)&&!/butter|caramel|sugar/.test(name))return family('grain','19034');
  }
  if(!sweet&&!/sauce|herb|garlic|chive|smoked|flavo[u]?r|cheese snack|spread|slices|processed|truffle|oil|feta style|light|reduced|veggie|cracker|sticks|crisps|nuts|fruit|goat|buffalo/.test(name)){
    const cheeses={brie:'01006',camembert:'01007',cheddar:'01009',edam:'01018',feta:'01019',gouda:'01022',mozzarella:'01026',parmesan:'01033'};
    const selected=Object.keys(cheeses).filter(t=>new RegExp('\\b'+t+'\\b').test(name));
    if(selected.length===1&&v.protein>12&&v.carbs<6)return family('dairy',cheeses[selected[0]]);
    if(/\bcottage cheese\b/.test(name)&&v.carbs<6)return family('dairy',v.fat<1.5?'01016':v.fat<3?'01015':'01012');
  }
  if(/\b(?:whole milk|full fat milk|vollmilch|latte intero)\b/.test(name)&&!sweet&&!/drink|flavo[u]?r|condensed|evaporated|goat|oat|soy|coconut|almond|tea|coffee|latté|yog|cereal/.test(name)&&v.protein>=2.8&&v.protein<=4&&v.fat>=3&&v.fat<4.5)
    return family('dairy','01211');
  if(/\b(?:chocolate milk|kakaomilch|chocolademelk)\b/.test(name)&&!/\b(?:hot|protein|soy|oat|almond|shake|coffee|bar)\b/.test(name)&&v.protein>=3&&v.protein<=4.7&&v.fat<=2)
    return family('flavoured','no01008');
  if(/\b(?:100\s*%|pure|freshly squeezed) *(?:apple|orange) juice\b/.test(name)&&!/blend|mango|pineapple|carrot|smoothie|sparkling|drink|added|calcium|cocktail/.test(name)&&v.protein<1.5&&v.fat<.6)
    return family('juice',/apple/.test(name)?'ch568':/squeezed/.test(name)?'no06682':'ch576');
}
const variablePackageFields=new Set(['na','d','folic','retinol','iodine','epa','dha','la','ala','mono','poly','sat','fiber']);
const limitedProfiles={
  // Compare the cultured milk base only. Fruit vitamins, B12 and iodine
  // differ considerably between the individual Nordic skyr preparations.
  cultured:['ca','mg','p','potassium','zn','b1','b2','b6','b3'],
  mayo:['ca','mg','p','potassium','zn','b1','b2','b6','b12','se','fe','cu'],
  juice:['ca','mg','p','potassium','zn','cu','mn','b1','b2','b6'],
};
function packageCompatible(record,values,group){
  const baseline=record.values;
  if(compatible(baseline,values,group==='cream'&&values.protein==null?3:4))return true;
  // Compare like dairy solids when only the amount of added fruit sugars
  // differs. Keep the pack's exact carbohydrate, sugar and energy values.
  if(group!=='cultured'||![baseline,values].every(v=>Number.isFinite(v.sugar)&&v.sugar<=v.carbs+.1))return false;
  const withoutSugar=v=>({...v,kcal:v.kcal-v.sugar*4,carbs:v.carbs-v.sugar});
  return Math.abs(baseline.protein-values.protein)<=1.8&&Math.abs(baseline.fat-values.fat)<=.6&&
    Math.abs(baseline.sugar-values.sugar)<=5&&Math.abs(baseline.carbs-values.carbs)<=5&&
    compatible(withoutSugar(baseline),withoutSugar(values),4);
}
export async function packageProfile(item){
  if(!item||!item.values||!Number.isFinite(item.grams)||item.grams<=0)return item;
  const profile=sameFamily(item);if(!profile)return item;
  const original=Object.fromEntries(Object.entries(item.values).filter(([,n])=>n!=null));
  if(badPanel(original))return item;
  const {group,codes}=profile;
  let record,best=Infinity;
  for(const code of codes){
    const candidate=await exactFood(code);
    if(!candidate||candidate.noAutoMatch||!packageCompatible(candidate,original,group))continue;
    // Only rank records already screened for food type, fat band and label.
    const score=['kcal','protein','fat','carbs'].reduce((s,k)=>original[k]==null?s:
      s+Math.abs(original[k]-candidate.values[k])/Math.max(k==='kcal'?50:5,original[k],candidate.values[k]),0);
    if(score<best){record=candidate;best=score}
  }
  if(!record)return item;
  const protectedKeys=['manual','typed','scanned','printed','confirmedKeys','upperBounds','traces','unquantified','estimated','published','calculated'];
  const reserved=k=>Object.hasOwn(item.values,k)||protectedKeys.some(f=>item[f]===true||
    (Array.isArray(item[f])?item[f].includes(k):item[f]&&typeof item[f]==='object'&&Object.hasOwn(item[f],k)));
  const allowed=limitedProfiles[group];
  const permitted={};
  for(const [k,v] of Object.entries(record.values)){
    if(!keys.has(k)||variablePackageFields.has(k)||reserved(k)||!Number.isFinite(v)||v<=0)continue;
    if(allowed&&!allowed.includes(k))continue;
    if((k==='a'&&reserved('retinol'))||(k==='b9'&&reserved('folic')))continue;
    if(group==='grain'&&['b1','b2','b3','b9','fe','ca'].includes(k))continue;
    if(group==='flavoured'&&['a','c','e','k','b9'].includes(k))continue;
    if(group==='chips'&&['c','e','k'].includes(k))continue;
    if(group==='cream'&&original.protein==null&&!minerals.includes(k)&&!vitamins.includes(k))continue;
    if(k==='trp'&&reserved('b3'))continue;
    if(k==='b3'&&record.niacinEquivalent&&item.niacinEquivalent===false)continue;
    permitted[k]=v;
  }
  const result=fill({...item,values:original},{...record,values:permitted});
  if(!result.match||badPanel(result.values))return item;
  result.values={...result.values,...item.values};
  result.match.method='similar-food';
  if(!result.match.url&&/^\d{5}$/.test(record.code))result.match.url='https://fdc.nal.usda.gov/download-datasets/';
  if(result.match.keys.includes('b3')&&record.niacinEquivalent)result.match.niacinEquivalent=true;
  return result;
}
export function artworkMeal(photos,description=''){
  if(!photos?.length||photos.length>6)return;
  // Only exact catalogue art. Let mixed views, other packaging, portions,
  // recipes and instructions continue to the normal image workflow.
  const raw=clean(description).replace(/[.!]$/,'');
  if(raw&&!/^(?:i (?:ate|drank|had) )?(?:one|1) (?:full |whole )?(?:carton|bar|bottle|pot|pack|tub)(?: of each)?$/.test(raw))return;
  if(photos.length>1&&raw&&!raw.endsWith('of each'))return;
  const direct=photos.map(visualPackage);
  if(direct.some(x=>!x?.barcode)||new Set(direct.map(x=>x.barcode)).size!==direct.length)return;
  const items=direct.map(r=>officialDrink(r.barcode)||officialPackage(r.barcode));
  if(items.some(x=>!x))return;
  for(const x of items){
    x.checkProduct=true;x.identification='artwork';
    x.note=raw?'One pack · from photo':'Full pack shown · adjust amount';
  }
  return mealFor(items,raw?'Check each package against the photo.':'One full package is shown for review. Adjust the amount you ate.');
}
// US means apply to an unaltered single USDA SR preparation only. A volume,
// product, manually corrected or inferred profile cannot establish this identity.
async function iodineReference(item){
  if(!/^(\d{5})$/.test(item.code)||typeof item.source!=='string'||
     !item.source.startsWith('USDA SR Legacy · '+item.code+' · ')||
     !Number.isFinite(item.grams)||item.grams<=0||item.grams>20000||
     !item.values||Object.hasOwn(item.values,'iodine')||
     item.basisUnit||item.ml!=null||item.servings!=null||item.spelling||item.match||item.brand||
     item.restaurant||item.menu||item.package||item.product||item.label||item.referenceOnly||item.receipt||
     item.verifiedColumn||item.noAutoMatch||item.modified||item.ingredients||item.confirmed||item.unconfirmed||
     ['estimated','manual','scanned','printed','typed','traces','upperBounds','unquantified',
      'calculated','conflicts','confirmedKeys'].some(k=>item[k]&&(!Array.isArray(item[k])||item[k].length)))return item;
  const {usIodine}=await import('./us-iodine.js?v=20n');
  const sample=usIodine(item.code,item.source.split(' · ').slice(2).join(' · '));
  if(!sample)return item;
  // Require all original fields, including zero, to match their source.
  const base=await exactFood(item.code,true);
  if(!base||base.source!==item.source||base.code!==item.code||
     Object.keys(base.values).length!==Object.keys(item.values).length||
     !Object.keys(base.values).every(k=>item.values[k]===base.values[k]))return item;
  const {min,max,n,iodine,url,source,description,dbId}=sample;
  return {...item,values:{...item.values,iodine},estimated:['iodine'],
    match:{method:'US sample mean',name:description,code:'iodine'+dbId,keys:['iodine'],url,
      source:source+' · '+n+' samples · '+min+'–'+max+' µg/100 g observed',
      observed:{iodine:{min,max,n,unit:'µg/100 g'}}}};
}

// Search results are new catalogue entries. Apply the same per-100 g evidence
// as direct weighed input, without reinterpreting a query as the food identity.
export async function searchReferences(item){
 if(!/^\d{5}$/.test(item?.code)||typeof item.source!=='string'||typeof item.name!=='string'||
    item.providerEstimate||item.edited||item.published||item.partial||item.source!=='USDA SR Legacy · '+item.code+' · '+
      (item.note?.startsWith?.('Weighed · ')?item.note.slice('Weighed · '.length):item.name)||
    item.note!=null&&!item.note?.startsWith?.('Weighed · '))return item;
 const enriched=await iodineReference(item);
 try{
   const {referenceGaps}=await import('./trace-food.js?v=20j');
   return await referenceGaps(enriched,exactFood,true);
 }catch{return enriched}
}
export async function finishSources(meal,options={}){
  if(!meal?.items?.length)return meal;
  const sourced=await refreshSources(meal,options);
  options.signal?.throwIfAborted();
  if(sourced.menuChoices)return sourced;
  const items=await Promise.all(sourced.items.map(async item=>{
    try{
      if(item.restaurant){
        const {menuNutrients}=await import('./menu-nutrients.js?v=21n');
        return await menuNutrients(item);
      }
      if(!item.published&&!item.barcode&&!item.providerEstimate)
        return sourced.review?.local?await iodineReference(item):item;
      return await packageProfile(item);
    }catch{return item}
  }));
  options.signal?.throwIfAborted();
  return {...sourced,items};
}
export function packagedOrder(text){
  if(typeof text!=='string')return;
  const raw=text.normalize('NFKC').replace(/^(?:i (?:had|ate|drank)|i've eaten)\s+/i,'').replace(/[.!。]+$/,'').trim();
  if(!raw||raw.length>400||/\b(?:without|left|uneaten|only half|rather than|minus|part of|less than|excluding)\b/i.test(raw))return;
  const whole=packageSentence(raw);
  if(whole)return [whole];
  const entries=raw.split(/\s*(?:[+;、]|\s+and\s+(?=(?:\d|(?:an?|one|two|three|four|five|half|meiji|arla|kinder|haribo)\b)))\s*/i);
  if(entries.length>8||entries.some(s=>!s))return;
  const items=[];
  const scopes=packageMarkets(entries);
  if(!scopes)return;
  for(const [i,part] of entries.entries()){
    const market=scopes[i];
    const withMarket=t=>market?market+' '+t:t;
    const count=part.match(/^(?:(one|a|an|two|half(?: of)?|\d+(?:\.\d+)?)\s*(?:[×x]\s*|\s+))(.+)$/i);
    const one=packageSentence(part,market)||weighedPackage(withMarket(part));
    if(one){items.push(one);continue}
    if(!count) return;
    const n=({one:1,a:1,an:1,two:2,half:.5,'half of':.5})[count[1].toLowerCase()]??Number(count[1]);
    if(!(n>=.01&&n<=20))return;
    const unit=weighedPackage(withMarket(count[2]).replace(/ (?:bars?|packets?|packs?|bottles?|pots?|cartons?)$/i,''));
    if(!unit||!unit.barcode||unit.grams*n>20000||unit.grams*n<.01)return;
    unit.grams*=n;
    if(unit.ml)unit.ml*=n;
    if(n!==1)unit.note=n+' × labelled package';
    items.push(unit);
  }
  return items;
}
// A published serving applies only to an unmodified, complete order.
// Never promote a trimmed search snippet to a whole bowl without checking
// the full description, including quantity and location.
export function bowlReview(text,lookup){
  if(typeof text!=='string'||text.length>280||!text.trim())return;
  const caption=text.normalize('NFKC').trim();
  const local=/\bindus folk\b/i.test(caption);
  const area=/\bmarina bay link mall\b/i.test(caption)?'Marina Bay Link Mall':/\bsingapore\b/i.test(caption)?'Singapore':'';
  if(!lookup&&!local)return;
  const place=lookup||{venue:'Indus Folk',area};
  const dish=caption.replace(/^(?:at |from )?indus folk\b(?: (?:at )?marina bay link mall)?(?: (?:in )?singapore)?[, ]+/i,'')
    .replace(/^(?:i )?(?:ordered|ate|had|finished) /i,'')
    .replace(/ (?:from |at )?indus folk(?: (?:at )?marina bay link mall)?(?: (?:in )?singapore)?[., ]*$/i,'');
  const bowl=indusBowl({...place,dish,caption});
  if(!bowl)return;
  const meal=mealFor([bowl]);
  meal.name=bowl.venue+' · '+bowl.name;
  return meal;
}
export async function localVenue(text,panels=[]){
  if(typeof text!=='string'||!text.trim())return;
  const clues=panels.filter(s=>typeof s==='string').flatMap(s=>s.split(/[\r\n]/)).map(s=>s.trim()).filter(Boolean);
  const context=[text,...clues].join(' ');
  if(!/\b(?:la[. -]*chicks?|pablo|cartel)\b/i.test(context)||
    /\b(?:california|los angeles|america|australia|usa|united states|japan|tokyo|italy|italia|korea|canada|spain|mexico|madrid|london|england|new york|singapore|hong kong|bangkok)\b|(?:¥|£|€|\$\s*\d)/iu.test(context))return;
  const requested=text.match(/\bcombo\s*(?:no[. ]*)?#?\s*([1-9])\b/i)?.[1];
  const seen=new Set([...clues.join(' ').matchAll(/\bcombo\s*(?:no[. ]*)?#?\s*([1-9])\b/ig)].map(m=>m[1]));
  if(requested&&seen.size&&!seen.has(requested))return;
  return localDining(text,{panels:clues.filter(s=>/\b(?:la[. -]*chicks?|pablo|cartel)\b/i.test(s)).slice(0,12),market:'PH'});
}
// The publisher's national page and its nutrition guide give different
// carbohydrate and saturated fat values for the same serving. Do not let
// a search snippet or macro arithmetic decide between conflicting panels.
const contested=[{
  brand:"Hungry Jack's",market:/\b(?:australia|australian|au|melbourne|sydney|brisbane|perth)\b/i,
  name:/\b(?:bbq|barbecue|barbeque)\s+cheese\s*burger(s)?\b/i,
  menu:'https://www.hungryjacks.com.au/menu/whopper-sup-sup-beef/bbq-cheeseburger',
  guide:'https://www.hungryjacks.com.au/Upload/HJ/Media/Media/Nutritional-Guide-17-February-2026-Final-Whopper-Beef-Nutritionals.pdf#page=2',
  title:'BBQ Cheeseburger'
}];
function conflictingSource(text){
 const names=mentionedChains(text),normalized=text.normalize('NFKC');
 const item=contested.find(r=>names.includes(r.brand)&&r.name.test(normalized)&&r.market.test(normalized));
 if(!item)return;
 return {name:item.title,items:[],review:{local:true,searched:false,links:[item.menu,item.guide],
   question:item.brand+' gives different nutrition figures for the '+item.title+'. Can you share the label for your order?'}};
}
export async function directReview(text,options={}){
  if(typeof text!=='string'||!text.trim()||text.length>1500)return;
  if(/^\s*(?:i (?:bought|purchased)|ho comprato|ho acquistato)\b/iu.test(text))return;
  if(localOnly(text))options={...options,online:false};
  const disputed=conflictingSource(text);
  if(disputed)return disputed;
  const bowl=bowlReview(text);
  if(bowl)return bowl;
  const order=resolveOrder(text)||packagedOrder(text);
  let result=order?.length?mealFor(order):undefined;
  if(!result)result=await localVenue(text);
  // Normalize only full-width number and unit glyphs. Preserve vulgar
  // fractions (NFKC could turn 1½ into 11⁄2) until the portion parser.
  const weighedText=text.replace(/[０-９ＧｇＯｏＺｚ．＋]/gu,ch=>ch.normalize('NFKC')).replace(/　/gu,' ');
  if(!result&&/(?:ounces?|oz|オンス)/iu.test(weighedText)){
    const {ambiguousDrinkOunces}=await import('./drink-units.js?v=20n');
    if(ambiguousDrinkOunces(weighedText))return {name:'',items:[],
      review:{local:true,searched:false,links:[],question:'Is the drink in fluid ounces or ounces by weight? You can enter ml or g instead.'}};
  }
  // Prefer a qualified MEXT drink or bread over an English alias into a
  // US recipe. Do not displace a product, menu or mixed-food order.
  if(!result&&!options.productsOnly&&/\d/.test(weighedText)&&/[ぁ-龯ァ-ヿ]/u.test(text)&&!mentionedChains(text).length){
    const {bakeryFallback}=await import('./bakery-adapter.js?v=21u');
    result=await bakeryFallback(weighedText,exactFood,'JP');
  }
  if(!result&&!options.productsOnly)result=await localReview(text);
  if(!result&&!options.productsOnly&&!mentionedChains(text).length){
    if(/\d\s*(?:kg|g|grammi)\b/iu.test(text.normalize('NFKC'))){
      const {regionalReview}=await import('./regional-table.js?v=20n');
      result=regionalReview(text);
    }
    if(!result){
      const {householdReview}=await import('./household.js?v=21u');
      result=await householdReview(text);
    }
    if(!result&&/\d/.test(weighedText)){
      const {bakeryFallback,drinkByVolume}=await import('./bakery-adapter.js?v=21u');
      result=await bakeryFallback(weighedText,exactFood)||await drinkByVolume(weighedText,exactFood);
      options.signal?.throwIfAborted();
    }
    // Only use the interactive choice after an offline or unsuccessful lookup.
    // No part of this local normalization becomes a search query.
    // This normalized text must never be placed in a web or model request.
    if(!result&&!options.skipVenueVolume&&(options.allowRecipe||options.online===false)&&
       (/\d *ml\b/iu.test(weighedText)||options.cafePrompt)){
      const {venueIntent}=await import('./dining-language.js?v=21u');
      const typed=weighedText.replace(/\b([1-9]\d{1,3})(?=ml\b)/giu,'$1 ');
      const venue=venueIntent(typed);
      if(venue?.kind==='venue'&&venue.area){
        const candidate=await cafeAtVenue(typed,venue,options.signal,!!options.cafePrompt);
        if(candidate?.items?.some(x=>x.ml>0)||options.cafePrompt&&
           (candidate?.cafeChoice||candidate?.review?.question&&!candidate.items.length||
            candidate?.items?.length&&candidate.items.every(x=>x.inputUnit==='g')))return candidate;
      }
    }
    if(!result&&(options.allowRecipe||options.online===false||globalThis.navigator?.onLine===false)){
      const {ordinaryRecipe}=await import('./ordinary-recipes.js?v=21u');
      result=await ordinaryRecipe(text);
    }
  }
  if(!result&&/zetteria|ゼッテリア/i.test(text))result=await localReview(text);
  if(!result)return;
  // Text for an unknown restaurant may look like a generic food, but
  // a restaurant portion cannot be inferred from a database serving.
  if(mentionedChains(text).length&&!result.items.some(x=>x.restaurant||x.source?.startsWith('Menu nutrition')))return;
  // A full-sentence request or a mixed food list can take the local
  // resolver path. Give it the same canonical menu proof and partial
  // profile as the short order only if every published field agrees.
  if(result.review?.local&&result.items.some(x=>!x.restaurant&&x.source?.startsWith('Menu nutrition · Zetteria Japan · '))){
    for(const [i,x] of result.items.entries()){
      if(x.restaurant||x.basisUnit!=='serving'||!x.source?.startsWith('Menu nutrition · Zetteria Japan · ')||
         x.url!=='https://images.zensho.co.jp/materials/zetteria/allergen/nutrition.pdf'||x.match||
         x.typed?.length||x.scanned?.length||x.manual?.length||!Number.isFinite(x.servings)||x.servings<.01||x.servings>100)continue;
      const exact=resolveOrder(x.name,{market:'JP'});
      if(exact?.length!==1||exact[0].name!==x.name||exact[0].restaurant?.chain!=='Zetteria'||
         Object.keys(x.values).length!==Object.keys(exact[0].values).length||
         !Object.keys(x.values).every(k=>x.values[k]===exact[0].values[k]))continue;
      result.items[i]={...exact[0],servings:x.servings};
    }
  }
  const resolved=await finishSources(result,options);
  if(!resolved.review?.local||resolved.review.estimated||resolved.menuChoices||
      !resolved.items.some(x=>x.note?.startsWith('Weighed · ')&&x.source?.startsWith('USDA SR Legacy · ')))return resolved;
  try{
    const {referenceGaps}=await import('./trace-food.js?v=20j');
    const items=await Promise.all(resolved.items.map(item=>referenceGaps(item,exactFood)));
    options.signal?.throwIfAborted();
    return {...resolved,items};
  }catch{
    options.signal?.throwIfAborted();
    return resolved;
  }
}

// Only after an unresolved venue search and an unavailable model. Require
// the original, unmodified food phrase. Never use a stripped lookup token to
// infer a weight, dairy content, ingredient omission or consumed fraction.
export async function cafeAtVenue(caption,intent,signal,offer=false){
  signal?.throwIfAborted();
  if(intent?.kind!=='venue'||!intent.area||!intent.venue||typeof caption!=='string'||
      caption.length>240||mentionedChains(caption).length||localOnly(caption))return;
  const text=caption.normalize('NFKC').trim().replace(/[.!。]+$/u,'').replace(/[‘’]/gu,"'");
  const counter=text.match(/^i (?:went to|stopped at) ([^.;!?]{3,72})\. i (?:had|ate|got|drank|ordered) ([^.;!?]{2,106})$/iu);
  const italian=offer&&text.match(/^(?:da|al|alla|presso) (.{2,72}?)\s*,? (?:ho )?(?:preso|mangiato|bevuto|ordinato) (.{2,100})$/iu);
  const tail=text.match(/^(?:(?:i|we) (?:had|drank|ate|got|ordered) |(?:ho|abbiamo) (?:preso|mangiato|bevuto|ordinato) )?(.{2,106}?) (?:at|from|da|al|alla|presso) (.+)$/iu);
  const first=text.match(/^(?:at |from |i went to )?(.{2,72}?)(?:,? (?:and )?(?:i )?(?:had|drank|ate|got|ordered) |: )(.{2,100})$/iu);
  const japanese=text.match(/^(.{2,54}?)で([^。、]{2,60}?)(?:を(?:食べた|飲んだ|食べました|飲みました|注文した|注文しました))?$/u);
  const [raw,venue]=italian?[italian[2],italian[1]]:counter?[counter[2],counter[1]]:tail?[tail[1],tail[2]]:first?[first[2],first[1]]:japanese?[japanese[2],japanese[1]]:[];
  const norm=s=>s.toLowerCase().replace(/[‘’]/gu,"'").replace(/\s+/gu,' ').trim();
  if(!raw||![intent.venue+' in '+intent.area,intent.venue+', '+intent.area,
    intent.venue+' a '+intent.area,intent.area+'の'+intent.venue].some(x=>norm(x)===norm(venue)))return;
  // A measured order for several diners is not a personal intake.
  // Test the sentence subject, not a word in the venue or product name.
  if(tail&&/^(?:we (?:had|drank|ate|got|ordered)|abbiamo (?:preso|mangiato|bevuto|ordinato)) /iu.test(text)){
    if(offer)return {name:'',items:[],review:{local:true,searched:false,links:[],
      question:'Which items did you have, and how much of each?'}};
    return;
  }
  const food=raw.replace(/^(?:an?|un|una|one) (?=[\p{L}\d])/iu,'');
  const {bakeryFallback,drinkByVolume}=await import('./bakery-adapter.js?v=21u');
  const beverage=await drinkByVolume(food,exactFood);
  if(beverage){
    signal?.throwIfAborted();
    beverage.review.assumption='No verified menu nutrition. Using your volume and a US survey recipe.';
    return beverage;
  }
  let meal=await bakeryFallback(food,exactFood);
  if(!meal&&/\d *ml\b/iu.test(food)){
    // A measured drink must not swallow an accompanying snack. Use the
    // whole written order or ask for the missing quantity, never half a bill.
    const parts=food.split(/\s+(?:and|plus|e)\s+|\s*\+\s*|,\s+/iu)
      .map(s=>s.replace(/^(?:an?|un|una|one) (?=\d)/iu,''));
    if(parts.length>=2&&parts.length<=3&&parts.every(s=>
      /^(?:[1-9]\d{0,3} *(?:g|ml) +\p{L}.*|\p{L}.*? [1-9]\d{0,3} *(?:g|ml))$/iu.test(s))){
      const pieces=[];
      for(const s of parts){
        const one=/\d *ml\b/iu.test(s)?await drinkByVolume(s,exactFood):await bakeryFallback(s,exactFood);
        signal?.throwIfAborted();
        if(one?.items?.length!==1)return;
        pieces.push(one.items[0]);
      }
      return {name:pieces.map(x=>x.name).join(' + '),items:pieces,
        review:{local:true,estimated:true,searched:false,links:[...new Set(pieces.map(x=>x.url).filter(Boolean))],
          assumption:'No verified menu nutrition. Drink weights and nutrients use food table estimates.',
          question:'Check the recipe and extras for each item.'}};
    }
  }
  if(!meal){
    // Split only between independently measured foods. An incomplete
    // order must never silently lose its second item or split a single
    // measured portion among guesses. Keep each original food's source.
    const parts=food.split(/\s+(?:and|plus|e|et|y|und|&)\s+|\s*\+\s*|,\s+|(?<=g)と(?=\d)/iu)
      .map(p=>p.replace(/^(?:an?|un|una|one) (?=\d)/iu,''));
    if(parts.length>=2&&parts.length<=3&&parts.every(p=>
       /^(?:\d+(?:\.\d+)?\s*g(?: +|(?=[ぁ-龯ァ-ヿ]))\p{L}.*|\p{L}.*? \d+(?:\.\d+)?\s*g)$/iu.test(p))){
      const entries=[];
      for(const p of parts){
        signal?.throwIfAborted();
        const piece=await bakeryFallback(p,exactFood);
        if(!piece?.items?.length)return;
        entries.push(piece);
      }
      meal={name:entries.map(e=>e.name).join(' + '),items:entries.flatMap(e=>e.items),
        review:{...entries[0].review,links:[...new Set(entries.flatMap(e=>e.review.links))]}};
    }
  }
  signal?.throwIfAborted();
  if(meal){
    meal.review.question='Estimated from the weights you entered. Check the recipe and any extras.';
    meal.review.assumption='No verified menu nutrition. Used a food composition table for the same type of food.';
    meal.items=meal.items.map(x=>({...x,note:'Café estimate · '+x.note.replace(/^Estimate · /u,'')}));
    return meal;
  }
  if(offer&&!/\b(?:we|our|shared|split|abbiamo|diviso)\b|シェア|分け/iu.test(text)){
    const {cafeChoice}=await import('./bakery-adapter.js?v=21u');
    const choice=await cafeChoice(raw,exactFood,signal);
    signal?.throwIfAborted();
    if(choice)return choice;
  }
  const {cafeQuestion}=await import('./cafe-question.js?v=20n');
  signal?.throwIfAborted();
  const question=cafeQuestion(food);
  if(question)return {name:'',items:[],review:{local:true,searched:false,links:[],question}};
}
