// One photographed plate. Require exact cooked food names, an explicit
// consumed total and enough named weights to determine every share.
import {badPanel} from './label.js?v=21u';
const clean=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().trim().replace(/ +/g,' '):'';
const cooked=[
 /^(?:(?:oven )?(?:roast|roasted|baked|grilled) chicken(?: breast)?|pollo arrosto|petto di pollo alla griglia|ローストチキン)$/,
 /^(?:(?:oven )?(?:roast|roasted|baked|grilled) turkey(?: breast)?|tacchino arrosto|ローストターキー)$/,
 /^(?:(?:grilled|baked|steamed) salmon|salmone alla griglia|焼き鮭)$/,
 /^(?:(?:(?:cooked|steamed|boiled) )?(?:white|brown) rice|riso (?:bianco|integrale) cotto|ご飯|白ご飯|玄米ご飯)$/,
 /^(?:steamed broccoli|boiled broccoli|broccoli al vapore|蒸しブロッコリー)$/,
 /^(?:steamed carrots|boiled carrots|carote al vapore|蒸しにんじん)$/,
 /^(?:boiled potatoes|baked potatoes|patate lesse|ゆでじゃがいも)$/,
 /^(?:boiled eggs?|hard boiled eggs?|uova sode|ゆで卵)$/
];
const locked=['manual','typed','confirmedKeys','published','printed','scanned','traces','upperBounds','unquantified','conflicts'];
const neutralNote=t=>!t||/^(?:piece|portion|serving|bowl|scoop|plate|1 piece|1 bowl|(?:1|one) (?:serving|portion)|una porzione|1人前)$/.test(clean(t));
const visualEstimate=x=>x?.providerEstimate===true&&
 (!x.reference||x.reference==='estimate')&&!x.code&&unlocked(x);
const unlocked=x=>!x.url&&!x.receipt&&!x.verifiedColumn&&
 !x.userWeight&&x.mealMass==null&&x.shareMass==null&&!x.restaurant&&!x.product&&!x.productCheck&&!x.checkProduct&&
 !x.brand&&!x.ingredients&&!x.barcode&&!x.label&&!x.noAutoMatch&&!x.basisReviewed&&!x.edited&&
 !x.modified&&!x.noEstimate&&!x.portionConflict&&!x.uncertain&&!x.portionEdited&&!x.unconfirmed&&!x.confirmed&&!x.yieldEstimate&&!x.yieldReview&&
 x.servings==null&&x.ml==null&&!x.basisUnit&&!x.unresolved&&
 locked.every(k=>!x[k]||Array.isArray(x[k])&&!x[k].length)&&
 (!x.match||/^USDA (?:SR|FNDDS|FoodData Central)\b/.test(x.match.source))&&
 (!x.estimated||Array.isArray(x.estimated))&&Number.isFinite(x.grams)&&x.grams>0&&x.values;
// The food table determines nutrient density, never how much the person ate.
// Restrict this path to unaltered cooked records and an exact named portion.
function cookedRecord(x){
 if(!x?.code||x.providerEstimate||x.referenceCorrected||x.match||x.reference||
    !x.source?.startsWith?.('USDA SR Legacy · '+x.code+' · ')||!unlocked(x))return false;
 const n=clean(x.name);
 if(x.code==='15237')return cooked[2].test(n)&&!/^steamed /.test(n);
 if(x.code==='20453')return cooked[3].test(n)&&!/brown|integrale|玄米/.test(n);
 if(x.code==='05064')return /^(?:oven )?(?:roast|roasted|baked) chicken breast$/.test(n);
 if(x.code==='01129')return cooked[7].test(n);
 return false;
}
const safeItem=x=>(cookedRecord(x)||visualEstimate(x)&&(!x.source||x.source==='AI estimate · recipe and portion'))&&
 neutralNote(x.note)&&neutralNote(x.portion)&&
 ['kcal','protein','carbs','fat'].every(k=>Number.isFinite(x.values[k]))&&x.values.kcal>0&&!badPanel(x.values);

function parse(caption){
 if(typeof caption!=='string'||caption.length>300||/[\n\r]/.test(caption))return;
 const s=clean(caption).replace(/[.。]$/u,'');
 const en=s.match(/^i (?:ate|consumed) ([1-9]\d{1,3}) ?(?:g|grams) (?:in )?total(?:,? including |: *)(.+)$/);
 const it=s.match(/^ho mangiato ([1-9]\d{1,3}) ?(?:g|grammi) in totale(?:,? di cui |: *)(.+)$/);
 const ja=s.match(/^合計([1-9]\d{1,3})g食べました[。、]うち(.+)$/);
 const header=en||it||ja;
 if(!header||Number(header[1])>3000)return;
 const parts=header[2].split(en?/ and |, */:it?/ e |, */:/と|、/);
 const weights=new Map();
 for(const part of parts){
   const pair=ja?part.match(/^([^0-9]+)([1-9]\d{0,3})g$/):
     part.match(en?/^([1-9]\d{0,3}) ?(?:g|grams) ([a-z ]+)$/:/^([1-9]\d{0,3}) ?(?:g|grammi) (?:di )?([a-z ]+)$/);
   const after=!ja&&!pair&&part.match(en?/^([a-z ]+) ([1-9]\d{0,3}) ?(?:g|grams)$/:/^([a-z ]+) ([1-9]\d{0,3}) ?(?:g|grammi)$/);
   if(!pair&&!after)return;
   const name=after?after[1]:pair[ja?1:2],g=Number(after?after[2]:pair[ja?2:1]);
   if(weights.has(name)||g<5)return;
   weights.set(name,g);
 }
 return {total:Number(header[1]),weights};
}

export function fitPlateWeights(meal,caption,photos=1){
 if(photos!==1)return;
 const parsed=parse(caption);
 if(!parsed)return;
 const {total,weights}=parsed,{items,review}=meal||{};
 if(!review||meal.edited||meal.modified||meal.brand||meal.barcode||meal.label||meal.source||
    review.edited||review.modified||review.steakYield||review.boneWarning||review.webUnavailable||
    !Array.isArray(items)||items.length<2||items.length>6||weights.size<items.length-1||
    weights.size>items.length||meal.menuChoices||meal.restaurant||review.local||review.searched||review.links?.length||
    review.restaurantLookup||review.productLookup||review.assumption||
    review.question&&!/^Are the estimated portions right\? Edit any amounts below\.$/.test(review.question)||
    !items.every(safeItem))return;
 const names=items.map(x=>clean(x.name));
 const groups=names.map(n=>cooked.findIndex(re=>re.test(n)));
 if(groups.includes(-1)||new Set(groups).size!==items.length||[...weights.keys()].some(k=>!names.includes(k)))return;
 // Reject obviously incompatible panels, including breaded meat and raw grain.
 if(items.some(({values:v},i)=>groups[i]<=2?(v.carbs>1||v.protein<15||v.protein>40):
    groups[i]===3?(v.carbs<14||v.carbs>42||v.fat>4):false))return;
 const title=clean(meal.name);
 const words=new Set(names.join(' ').split(' '));
 if(title&&!title.split(' ').every(w=>words.has(w)||/^(?:meal|lunch|dinner|plate|with|and|e|con|pranzo|cena|夕食|昼食)$/.test(w)))return;
 const rest=total-[...weights.values()].reduce((s,g)=>s+g,0);
 if(weights.size===items.length?rest!==0:rest<5)return;
 const revised=[];
 for(const [i,x] of items.entries()){
   const userWeight=weights.has(names[i]),g=weights.get(names[i])??rest;
   const lo=x.low??x.grams,hi=x.high??x.grams;
   if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo<=0||lo>x.grams||hi<x.grams||
      g<x.grams*.6||g>x.grams*1.5||lo<hi&&(g<lo||g>hi))return;
   revised.push({...x,grams:g,low:g,high:g,userWeight,mealMass:total,shareMass:g,
     note:(userWeight?'Stated amount · ':'Remainder of '+total+' g · ')+g+' g',
     estimated:[...new Set([...(x.estimated||[]),...Object.keys(x.values)])]});
 }
 const assumption=rest?'Using the stated weights. The remaining '+rest+' g is assigned to '+items[names.findIndex(n=>!weights.has(n))].name+'. Nutrition is estimated.':
   'Using the stated ingredient weights. Nutrition is estimated.';
 return {...meal,items:revised,review:{...review,assumption,question:''}};
}

// Treat a photographed remainder as evidence about a serving. It is not
// another helping. Work before the normal mass fit overwrites portion notes.
const untouched=/\b(?:leftovers? only|only leftovers?|wholly left|uneaten|not eaten|not consumed|not used|untouched|left over only|left on (?:the )?plate|discarded|returned uneaten|all left|left in full|none eaten|did not eat|not part of (?:the )?intake|non mangiat[oa]|non consumat[oa]|intatt[oa]|solo avanzi)\b|食べ残しのみ|残した分|未摂取|食べていない|手つかず/iu;
const remainderOnly=/\b(?:only (?:the )?(?:leftovers?|remains|remainder|uneaten (?:portion|food))|(?:leftovers?|remains|remainder) only|nothing (?:was )?eaten|only (?:the )?(?:after|final) (?:image|plate|photo)|no food (?:was )?(?:consumed|eaten)|solo (?:gli )?avanzi)\b|残りだけ|食べ残しのみ/iu;
const beverage=/^(?:(?:(?:a |one )?(?:separate )?(?:cup|glass|bottle|can|mug) of )?(?:plain |tap |still |sparkling |mineral |bottled |iced |hot |cold |black |green |brewed |unsweetened |diet |regular |fresh )*(?:water|drinking water|seltzer|coffee|tea|soda|juice|orange juice|apple juice|cola|lemonade|soft drink|cappuccino|iced latte|café latte|milk|whole milk|green tea|sports drink|acqua|tè|caffè|水|お茶|コーヒー))(?: \((?:glass|drink|separate|bottle)\))?$/iu;
const beverageNote=/\b(?:drink|separate beverage|glass of water|water glass|beverage on (?:the )?side)\b/iu;
// "Partially uneaten" does not establish that the whole item was left.
const partialRemainder=/\b(?:partly|partially|mostly|nearly|almost|half|quarter|third|some|part of|not (?:all|entirely|fully)|did not eat all|(?:not eaten|not consumed) in full|parzialmente|in parte)\b|\d\s*%|[¼½¾⅓⅔]|\d\s*[⁄/]\s*\d|一部|半分/iu;
const mixedIntoFood=/\b(?:mix|powder|ingredient|used in|cooked in|soup|blended|(?:mixed|stirred|folded) (?:in|into)|added to|used to cook)\b/iu;
const foodTarget=/\b(?:food only|food alone|solid food|food weight|food total|weight of (?:the )?food|weighed food|(?:ate|consumed) .{1,32} of (?:the |this )?food|excluding (?:the )?(?:drink|water)|peso (?:netto )?del cibo|solo cibo)\b|食べ物だけ|飲み物を除く/iu;
export const foodOnlyWeight=text=>foodTarget.test(clean(text))||
 /\b(?:food (?:alone )?weighed|of my food|di cibo)\b/iu.test(clean(text));
function removePhotoContext(s,views){
  if(views!==2)return s;
  const context=/^(?:(?:photos?|images?|pictures?|views?|pics?) (?:1 (?:is |shows )?(?:the )?before[ ,;.:]+(?:and )?(?:(?:photo|image|pic|view) )?2 (?:is |shows )?(?:the )?after|1 (?:is )?the original (?:plate|meal),? (?:photo )?2 (?:is )?(?:the )?leftovers)|before(?: and |\/)after(?: (?:photos|images|meal|plate|pictures))?|prima e dopo|食前と食後)$/iu;
  const chunks=s.split(/(?<!\d)[.。;:]\s*|(?<=g)[.。;:]\s*/u).filter(Boolean);
  if(chunks.length===2){
    if(context.test(chunks[0]))return chunks[1];
    if(context.test(chunks[1]))return chunks[0];
  }
  const grouped=s.match(/^(photo 1 (?:is )?before[,; ]+(?:photo )?2 (?:is )?after)[.,;:] +(.*)$/iu);
  if(grouped&&context.test(grouped[1]))return grouped[2];
  return s;
}
const grams='([1-9]\\d{0,4}(?:[.,]\\d{1,2})?)\\s*(?:g|grams?|grammi)';
const weighedLeft=[
 // Accept two direct food weights only. A plate, wrapper or tray can
 // include tare. An unqualified “before” photo alone supplies no mass.
 new RegExp('^(?:the |my )?(?:meal|food|portion) weighed '+grams+' (?:before(?: (?:eating|i ate))?|initially)[.,; ]+(?:and |but )?i left '+grams+'(?: uneaten)?$','i'),
 new RegExp('^(?:the |my )?(?:meal|food|portion) weighed '+grams+' (?:before(?: (?:eating|i ate))?|initially)[.,; ]+'+grams+' (?:was |were )?(?:left|remaining|uneaten)$','i'),
 new RegExp('^(?:il (?:mio )?(?:pasto|cibo)|la (?:mia )?porzione) pesava '+grams+' (?:prima di mangiare|all[’\x27]inizio)[.,; ]+(?:ne )?ho (?:lasciato|avanzato) '+grams+'$','i'),
 new RegExp('^食事前の(?:料理|食事)は *'+grams+'[、。 ,]+(?:食べ残しは *'+grams+')$','i'),
 new RegExp('^'+grams+' (?:served|on the plate|initially)[,; ]+(?:i )?'+grams+' (?:left|left over|remaining|uneaten)$','i'),
 new RegExp('^(?:i was )?served '+grams+'[,; ]+(?:i )?left '+grams+'$','i'),
 new RegExp('^'+grams+' served[,; ]+(?:i )?left '+grams+'$','i'),
 new RegExp('^served '+grams+'[,; ]+'+grams+' (?:left|left over|remaining|uneaten)$','i'),
 new RegExp('^serviti '+grams+'[,; ]+avanzati '+grams+'$','i'),
 new RegExp('^'+grams+'のうち'+grams+'残した$','i')
];
function clarify(meal,question){
  return {question:{name:'',items:[],review:{...meal.review,question,assumption:meal.review.assumption||''}}};
}
// A caption may name the dish more generally than the photo estimate.
// Only match one explicit dish. A side never shares its weight.
// A statement about one named item cannot determine the other servings.
// Resolve the complete caption, keeping the original sequence of components.
// Fractions apply to the stated starting mass only, never to estimated grams.
function scopedWeight(meal,text){
 if(meal.items.length<2||meal.items.length>6||meal.edited||meal.modified||meal.review?.edited||
    meal.review?.modified||meal.review?.productLookup||meal.review?.searched||
    /[#\n\r]|\b(?:except|without|raw|dry|uncooked|drained|shared?|split|total|including|about|estimated|approximately|before|after|bone|leftovers?|each|both)\b/u.test(text))return;
 const masses=[];
 const line=text.replace(/\b([1-9]\d{0,3}(?:[.,]\d{1,2})?) *(?:g|grams?|grammi)\b/g,(_,g)=>{
    masses.push(Number(g.replace(',','.')));return '#';
 });
 if(!masses.length||masses.some(g=>g>4000))return;
 const weighed=line.match(/^i weighed (?:only |just )?(?:the )?([a-z -]{2,42}?) *:? #,? (?:plus|and|with) (.+)$/u);
 const served=line.match(/^(?:a |the |my )?# ([a-z -]{2,42}?)[,;] i (?:only )?(?:ate|consumed|finished) (.+?) (?:and|but|plus) (?:ate )?((?:all |an entire |the whole ).+)$/u);
 const leading=line.match(/^i (?:ate|consumed|finished) (half|a quarter|one third|three quarters) (?:of )?(?:the |a |my )?# ([a-z -]{2,42}?) (?:and|but|plus) ((?:all |an entire |the whole ).+)$/u);
 if(!weighed&&!served&&!leading)return;
 const subject=weighed?.[1]||served?.[1]||leading[2];
 const sides=(weighed?.[2]||served?.[3]||leading[3]).split(/, | and | plus /u)
   .map(s=>s.replace(/^(?:all (?:of )?|an entire |the whole )?(?:the |my |a |an )?/u,''));
 if(sides.length!==meal.items.length-1)return;
 const type=name=>[
    /^(?:cooked |steamed |boiled )?(?:white |brown |jasmine |basmati )?rice$/,
    /^(?:baked |grilled |roasted )?chicken(?: breast)?$/,
    /^(?:steamed |roasted |boiled )?broccoli$/,
    /^(?:grilled |baked )?salmon$/,
    /^(?:(?:grilled |roast )?(?:chicken|turkey|beef|vegetable|veggie|tuna) )?wrap$/,
    /^(?:(?:grilled |roast )?(?:chicken|turkey|beef|tuna|ham|cheese) )?sandwich$/,
    /^(?:french )?fries$/, /^(?:side |green |garden )?salad$/,
    /^(?:boiled |roasted |mashed )?potatoes$/, /^(?:cooked |boiled )?pasta$/
 ].findIndex(re=>re.test(name));
 const matches=(name,item)=>type(name)!==-1&&type(name)===type(item)&&
   (name===item||['rice','chicken','broccoli','salmon','wrap','sandwich','fries','salad','potatoes','pasta'].includes(name));
 const names=[subject,...sides];
 const rows=names.map(s=>meal.items.filter(x=>matches(s,clean(x.name))));
 if(rows.some(r=>r.length!==1)||new Set(rows.flat()).size!==meal.items.length)return;
 const x=rows[0][0];
 if(!visualEstimate(x)||meal.items.some(p=>p.modified||p.edited||p.confirmed||p.userWeight||
    /\b(?:raw|uncooked|portion conflict|as sold|before cooking|bone|package|shared)\b/i.test(p.note||'')))return;
 let g=masses[0];
 if(served||leading){
   const share=served?.[2]??leading[1];
   if(share==='#'&&masses.length===2&&masses[1]<=g)g=masses[1];
   else{
     const m=share.match(/^(half|one third|a quarter|one quarter|three quarters)(?: (?:of )?(?:the |my )?([a-z -]+))?$/u);
     if(!m||masses.length!==1||m[2]&&!matches(m[2],clean(x.name)))return;
     g*={'half':.5,'one third':1/3,'a quarter':.25,'one quarter':.25,'three quarters':.75}[m[1]];
   }
 }else if(masses.length!==1)return;
 g=Math.round(g*1000)/1000;
 if(!(g>=.1&&g<=4000))return;
 const items=meal.items.map(p=>p===x?{...x,grams:g,low:g,high:g,userWeight:true,note:'Stated amount · '+g+' g'}:p);
 const review={...meal.review};
 if(/^Are the estimated portions right\?/.test(review.question||''))review.question='';
 return {meal:{...meal,items,review},caption:'',note:'Using '+g+' g for '+x.name+'. Other portions are estimates.'};
}

function partialDish(meal,text){
 if(meal.edited||meal.modified||meal.review?.edited||meal.review?.modified||meal.review?.productLookup||
    meal.review?.searched||/[#\n\r]/.test(text))return;
 const amounts=[];
 const line=text.replace(/\b(\d{1,5}(?:[.,]\d{1,3})?) *(kg|grams?|g)\b/g,(all,n,u)=>{
   if(/^[1-9]\d*[.,]\d{3}$/.test(n))return all;
   amounts.push(Math.round(Number(n.replace(',','.'))*(u==='kg'?1e6:1e3))/1e3);
   return '#';
 });
 const part=line.match(/^(?:(?:a|the|my) )?# (sandwich|wrap)[,; ]+(?:(?:but|and) )?(.+)$/);
 if(!part||!/\b(?:ate|eaten|consumed|left|remaining|uneaten)\b/.test(part[2]))return;
 const [,food,claim]=part;
 const ate=/^(?:(?:only )?# (?:(?:was|were) )?(?:eaten|consumed)|i (?:only )?(?:ate|consumed) (?:only )?#)$/.test(claim);
 const left=/^(?:(?:only )?# (?:(?:was|were) )?(?:left|remaining|uneaten)|i left (?:only )?#)$/.test(claim);
 const [served,n]=amounts;
 const g=ate?n:Math.round((served-n)*1000)/1000;
 if(!(ate||left)||amounts.length!==2||served>20000||n>served||!(g>=.1))
   return clarify(meal,'How many grams of the '+food+' did you eat?');
 const matches=name=>clean(name)===food||/^[a-z -]+$/.test(clean(name))&&clean(name).endsWith(' '+food)&&
   !/\b(?:with|plus|meal|combo|fries|chips|raw|half|shared|without|extra|side|two|second)\b/.test(clean(name));
 const found=meal.items.filter(x=>matches(x.name));
 if(found.length!==1)return clarify(meal,'Which ingredients made up the '+g+' g of '+food+' you ate?');
 const item=found[0];
 if(!visualEstimate(item)||item.source&&!['Estimate','AI estimate · recipe and portion'].includes(item.source)||
    /\b(?:raw|edited|resized|shared|as sold|before cooking|package)\b/i.test((item.note||'')+' '+(item.portion||'')))return;
 const items=meal.items.map(x=>x===item?{...x,grams:g,low:g,high:g,userWeight:true,note:'Stated amount · '+g+' g'}:x);
 const review={...meal.review};
 if(items.length===1&&/^Are the estimated portions right\?/.test(review.question||''))review.question='';
 return {meal:{...meal,items,review},caption:'',note:'Using '+g+' g of '+food+' eaten. Nutrition is estimated.'};
}
// A separate, explicit statement about the total eaten can accompany
// a dish description. Keep the full caption everywhere except mass fitting.
// Never use a component, served, shared or package weight as a meal total.
const consumedTotal=/^(?:i (?:ate|consumed) \d+(?:[.,]\d{1,2})? *(?:g|grams?) (?:in )?total|ho mangiato (?:in totale \d+(?:[.,]\d{1,2})? *(?:g|grammi)|\d+(?:[.,]\d{1,2})? *(?:g|grammi) in totale)|合計 *\d+(?:[.,]\d{1,2})? *g *食べました)$/iu;
function dishTotal(s){
 const parts=s.split(/(?<!\d)[.;。]\s*|\.(?!\d)\s*/u);
 if(parts.length!==2)return;
 let total=parts.find(p=>consumedTotal.test(p));
 let dish=parts.find(p=>p!==total);
 if(!total){
   // A weight without an explicit intake verb applies only if the user
   // separately confirms eating all the food and excluding the container.
   const net=/^(?:the )?food (?:weighed|was) ([1-9]\d{0,4}(?:[.,]\d{1,2})?) *(?:g|grams?),? (?:excluding|without) (?:the |my )?(?:dish|plate|bowl|container)$/u;
   const measure=parts.find(p=>net.test(p));
   dish=parts.find(p=>p!==measure);
   if(!measure||!/^i (?:ate|finished) (?:this|the|my) (?:entire|whole) (?:dish|plate|bowl|meal) (?:of|with) /u.test(dish))return;
   total='i ate '+measure.match(net)[1]+' g total';
 }
 if(!dish||!/^(?:(?:i (?:had|ate|finished)|my (?:breakfast|lunch|dinner|snack|meal) (?:was|consisted of)|ho mangiato|(?:il mio pranzo|la mia cena) era) [\p{L}][\p{L}, '\-]+|[\p{L}、]+を食べました)$/u.test(dish))return;
 if(/\b(?:not|no|except|excluding|without|minus|only|half|quarter|third|left|leftovers?|shared?|sharing|split|uneaten|served|saved|someone|extra|part|piece of my|separate|second|another|before|after|plate weight|including|raw|uncooked|drinks?|water|beer|juice|soda|milk|coffee|tea|restaurant|menu|package|label|weight|net|gross|bone|bones|inedible|packaging|unsure|unclear|hidden|unknown|meno|senza|solo|met[aà]|avanzat[oi]|crudo|acqua|caffe|caffè|bevanda|al netto)\b|半分|飲|残|以外|生の|不明|骨|除く/iu.test(dish))return;
 return total;
}
export function consumedViews(meal,caption,views){
 if(!views||typeof caption!=='string'||caption.length>320||!meal?.items?.length||meal.review?.local||
    meal.menuChoices||meal.review?.restaurantLookup||meal.review?.links?.length||
    meal.items.some(x=>x.userWeight||x.servings||x.ml||x.basisUnit||x.barcode||x.restaurant||x.product||x.verifiedColumn||x.checkProduct||
     locked.some(k=>x[k]===true||x[k]?.length)||!Number.isFinite(x.grams)))return;
 const raw=clean(caption).replace(/[.。]$/u,'');
 let text=removePhotoContext(raw,views);
 // A composition reference may supply nutrient densities for an estimated
 // plate. It does not establish the total the user ate. Only pass through
 // the explicit total to the existing guarded fitter for these rows.
 const paired=views===2&&text!==raw&&consumedTotal.test(text);
 const total=paired?text:views===1?dishTotal(raw):undefined;
 const sourced=meal.items.some(x=>!x.providerEstimate||x.url);

 // Accept only explicit served and remaining amounts. A destination
 // phrase like “left for work” or a portion of a bag cannot qualify.
 const named=text.match(new RegExp('^'+grams+' (?:served|on (?:my |the )?plate)[ ,;]+(?:and )?(?:i )?left '+grams+' (?:of (?:the )?)?([a-zà-ÿ ]{2,40})$','i'));
 const pair=weighedLeft.map(p=>p.exec(text)).find(Boolean)||
   text.match(new RegExp('^(?:i was |i had )?'+grams+' (?:was |were )?(?:served|on (?:my |the )?plate)[ ,;]+(?:and |but )?(?:i )?(?:left )?'+grams+' (?:was |were )?(?:left|left over|uneaten|remaining|remained)$','i'))||
   text.match(new RegExp('^(?:i was )?served '+grams+'[ ,;]+(?:and |but )?(?:i )?left '+grams+'(?: uneaten| on the plate)?$','i'))||
   named?.slice(0,3);
 const simple=pair?.slice(1).map(x=>Number(x.replace(',','.')));
 if(simple){
   const [served,left]=simple;
   if(served>20000||served-left<.1)return clarify(meal,'What food did you eat, and how much was actually eaten?');
   text=served+'g served, '+left+'g left';
 }
 const remainder=meal.items.filter(x=>{
   const note=clean(x.note).replace(/^\[[\d,\s]+\]\s*/u,'');
   if(/\b(?:already deducted|already subtracted|excluded|after subtracting|net eaten|ate the leftovers|eaten portion|after removing|excluding)\b/iu.test(note))return false;
   const positive=t=>untouched.test(clean(t).replace(/\b(?:nothing|none|no food|no leftovers?) (?:was |were )?left (?:on (?:the )?(?:plate|dish)|over)\b/giu,''));
   return positive(note)||positive(x.name)||!!pair&&/^(?:leftovers?|remainder|after photo|remaining portion)(?: only)?[.!]?$/iu.test(note);
 });
 // A food table supplies nutrient density, not proof the food was
 // eaten. Never rescale an explicitly uneaten row into the net amount.
 if(sourced){
   const ordinary=meal.items.every(x=>!x.confirmed&&!x.edited&&!x.modified&&!x.portionConflict&&
     !x.brand&&!x.label&&(x.providerEstimate&&!x.url||x.code&&/^(?:fdc)?\d{5,9}$/.test(String(x.code))));
   if(remainder.length&&pair&&(!ordinary||meal.edited||meal.modified||meal.review?.edited||meal.review?.modified))
     return clarify(meal,'Which portions were eaten, and how much was left?');
   if(!remainder.length&&!total||remainder.length&&!pair)return;
 }
 const only=/\b(?:i (?:ate|finished|had) (?:the |my )?leftovers?|leftover (?:rice|chicken|pizza|food) (?:i )?ate)\b/i.test(text);
 if(!only&&remainder.some(x=>partialRemainder.test(x.name+' '+(x.note||''))))
   return clarify(meal,'Which foods were partly eaten, and how much of each was left?');
 if(!only&&(remainder.length===meal.items.length||!remainder.length&&remainderOnly.test(meal.review?.assumption||'')))
   return clarify(meal,'Only the remainder is clear. What foods and amounts did you eat?');
 if(only)return;
 if(views===1&&!remainder.length){
   const dish=scopedWeight(meal,text)??partialDish(meal,text);
   if(dish)return dish;
 }
 const explicitDrink=x=>/\b(?:separate|separately|outside (?:the )?(?:food|weight|total)|measured (?:drink|beverage)|not part of (?:the )?(?:food|meal|mass|total)|not included in (?:the )?(?:food|weight|total))\b/iu.test(x.note||'');
 const foodWeight=foodOnlyWeight(text),additional=!!pair||/\b(?:ate|eaten|edible weight|meal total|food|weighed)\b|食べた|mangiato/iu.test(text);
 const separate=meal.items.filter(x=>!remainder.includes(x)&&(foodWeight||additional&&explicitDrink(x))&&
   !mixedIntoFood.test(x.name+' '+(x.note||''))&&
   (beverage.test(clean(x.name).replace(/(?:^separate | \((?:separate |side )?(?:drink|beverage|glass)\)$| (?:in a |in the )?(?:glass|cup|bottle)$)/gu,''))||
   /^(?:glass of )?(?:plain |still |sparkling |mineral |drinking )?water(?: \(.+\)| glass| bottle)?$/iu.test(clean(x.name))||
   beverageNote.test(x.note||'')));
 if(sourced&&separate.length)return remainder.length?
   clarify(meal,'Which items were included in the food weight?'):undefined;
 if(!pair&&!remainder.length&&!separate.length){
   if(!total||meal.edited||meal.modified||meal.review?.edited||meal.review?.modified||
       meal.items.some(x=>x.edited||x.modified||x.confirmed||x.servings!=null||x.portionConflict||
          !mixedIntoFood.test(x.note||'')&&(beverage.test(clean(x.name))||beverageNote.test(x.note||''))))return;
   return {meal,caption:total,paired};
 }
 const kept=meal.items.filter(x=>!remainder.includes(x)&&!separate.includes(x));
 if(!kept.length)return clarify(meal,'What food was included in the measured portion?');
 const messages=[];
 if(remainder.length)messages.push('Uneaten portions excluded.');
 if(separate.length)messages.push('Weight applied to food only. Check the separate drink amount.');
 // Already-consumed shares retain their proportions. Subtract a measured
 // leftover from a single matching served component only when every weight
 // balances on both sides. Match preparation exactly, never by substring.
 const keptMass=kept.reduce((a,x)=>a+x.grams,0);
 if(pair&&named&&(
      remainder.some(x=>clean(x.name)!==named[3])||
      kept.filter(x=>clean(x.name)===named[3]).length!==1&&Math.abs(keptMass-(simple[0]-simple[1]))>=.005))
   return clarify(meal,'Which food did you leave, and how much of it?');
 if(pair&&remainder.length&&Math.abs(keptMass-(simple[0]-simple[1]))>=.005&&
    (Math.abs(remainder.reduce((s,x)=>s+x.grams,0)-simple[1])>=.005||
     kept.length>1&&(remainder.length!==1||!kept.some(x=>clean(x.name)===clean(remainder[0].name)))))
   return clarify(meal,'How much of each food was left after eating?');
 let deducted=false;
 if(pair&&(named&&!remainder.length||remainder.length===1&&Math.abs(remainder[0].grams-simple[1])<.005)&&
    Math.abs(keptMass-simple[0])<.005&&kept.length>1){
   const matches=kept.filter(x=>clean(x.name)===(named?.[3]||clean(remainder[0].name)));
   const x=matches[0];
   if(matches.length===1&&x.grams>=simple[1]){
      deducted=true;
      const delta=x.grams-simple[1];
      if(delta<.01)kept.splice(kept.indexOf(x),1);
      else kept[kept.indexOf(x)]={...x,grams:delta,low:Math.min(delta,Math.max(.01,(x.low||x.grams)-simple[1])),high:Math.max(delta,(x.high||x.grams)-simple[1])};
   }
 }
 // A named remainder cannot be spread across the other foods. If the
 // model already returned the net amount, leave those shares untouched.
 if(pair&&(named||remainder.length)&&!deducted&&kept.length>1&&
    Math.abs(keptMass-(simple[0]-simple[1]))>=.005)
   return clarify(meal,named?'How much of the '+named[3]+' was on your plate before you ate?':'How much of each food did you eat?');
 return {caption:text,meal:{...meal,items:kept},note:messages.join(' '),paired:!!pair,separate};
}
