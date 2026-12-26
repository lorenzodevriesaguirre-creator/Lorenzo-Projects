import {weighedBakery,weighedCoffeeParts} from './bakery-reference.js?v=20n';
// MEXT edible weight profiles. Do not use jp16049 (dry sweetened powder)
// for a prepared mug of cocoa. Canned, brewed and milk drinks differ.
export const japanCafeRows=[
  ['jp16045','ブラックコーヒー|無糖ブラックコーヒー|ドリップコーヒー|japanese black coffee','Brewed black coffee.'],
  ['jp16064','無糖缶コーヒー|缶コーヒー無糖|japanese unsweetened canned coffee','Canned unsweetened coffee.'],
  ['jp16047','加糖ミルク入りコーヒー飲料|乳成分入り加糖コーヒー飲料|japanese sweetened coffee drink with milk','Sweetened milk-containing coffee beverage.'],
  ['jp13007','コーヒー牛乳|japanese coffee milk','Coffee-flavoured dairy drink.'],
  ['jp16037','煎茶|せん茶|brewed sencha','Sencha infusion.'],
  ['jp16040','ほうじ茶|焙じ茶|brewed hojicha','Roasted tea infusion.'],
  ['jp16041','玄米茶|brewed genmaicha','Roasted rice tea infusion.'],
  ['jp16055','麦茶|brewed mugicha','Barley tea infusion.'],
  ['jp01026','角形食パン|角食パン|square shokupan','Untoasted square shokupan.'],
  ['jp01174','角形食パンのトースト|toasted square shokupan','Toasted square shokupan.'],
  ['jp01209','クロワッサン|プレーンクロワッサン','Regular croissant.']
];
const jp=new Map();
for(const [code,names,note] of japanCafeRows)for(const key of names.split('|'))jp.set(key,{code,note});
const jpEnglish=new Map([['black coffee','ブラックコーヒー'],['brewed coffee','ドリップコーヒー'],['unsweetened canned coffee','無糖缶コーヒー'],['coffee milk','コーヒー牛乳'],['plain croissant','クロワッサン']]);
function mass(text){
  const a=/^(\d+(?:\.\d{1,2})?) *(g|oz)(?: +|(?=[ぁ-龯ァ-ヿ]))(.+)$/iu.exec(text);
  const b=!a&&/^(.+?)(?: +|(?<=[ぁ-龯ァ-ヿ]))(\d+(?:\.\d{1,2})?) *(g|oz)$/iu.exec(text);
  if(!a&&!b)return;
  const [n,unit,name]=a?a.slice(1):[b[2],b[3],b[1]];
  const grams=+n*(unit.toLowerCase()==='oz'?28.349523125:1);
  if(grams>=.01&&grams<=20000)return {grams,name};
}
function japaneseParts(text){
  const parts=text.split(/ *\+ */).map(mass);
  if(parts.length>3||parts.some(x=>!x))return;
  const [{name,grams},...extras]=parts;
  const hit=jp.get(name);
  if(!hit||extras.length&&hit.code!=='jp16045')return;
  const out=[{...hit,name,grams}];
  const seen=new Set();
  for(const row of extras){
    const milk=['普通牛乳','牛乳'].includes(row.name);
    if(!milk&&row.name!=='上白糖'||seen.has(milk))return;
    seen.add(milk);
    out.push({...row,code:milk?'jp13003':'jp03003',note:milk?'Ordinary dairy milk.':'Japanese white sugar.'});
  }
  return out;
}
// USDA FNDDS 2021–23, food_portion.csv, "1 fl oz" rows. NIST kitchen
// approximation of 30 ml per fluid ounce. Only explicit finished drink
// volumes qualify. A café cup, a size name or bare ounces never do.
const flOz=new Map([
 ...['2705472','2705473','2705474','2705483','2705484','2705485','2710466','2710467'].map(id=>[id,31]),
 ...['2710375','2710378','2710386','2710387','2710452','2710472','2710473','2710475','2710488','2710489','2710490','2710492'].map(id=>[id,30])
]);
const otherDrinks=new Map([
 ['espresso',['2710378','Plain espresso.']],['エスプレッソ',['2710378','Plain espresso.']],
 ['caffè espresso',['2710378','Plain espresso.']],['caffè latte',['2710386','Dairy latte.']],
 ['カフェラテ',['2710386','Dairy latte.']],['カプチーノ',['2710472','Dairy cappuccino.']],
 ['skim milk cappuccino',['2710473','Nonfat dairy cappuccino.']],
 ['decaf cappuccino',['2710475','Decaffeinated dairy cappuccino.']]
]);
function drinkSource(name){
 const row=weighedBakery(name,100);
 const [id,note]=row?[row.code,row.note]:(otherDrinks.get(name)||[]);
 const per=flOz.get(id);
 return per&&{id,note,per};
}
export async function drinkByVolume(raw,exactFood){
 if(typeof raw!=='string'||raw.length>120||/[\n\r\t¼½¾⅐-⅞]/u.test(raw))return;
 const text=raw.normalize('NFKC').toLowerCase().trim().replace(/ +/g,' ')
  .replace(/^(?:i (?:drank|had|finished)|ho bevuto) (?:a |un |una )?/u,'')
  .replace(/(?:を飲みました|を飲んだ)?[.。]?$/u,'');
 const first=text.match(/^([1-9]\d{1,3}) *ml(?: (?:of |di )?|(?=[ぁ-龯ァ-ヿ]))(.+)$/u);
 const last=!first&&text.match(/^(.+?)(?: |(?<=[ぁ-龯ァ-ヿ]))([1-9]\d{1,3}) *ml$/u);
 if(!first&&!last)return;
 const ml=Number(first?first[1]:last[2]),name=first?first[2]:last[1];
 if(ml>1500)return;
 const {id,note,per}=drinkSource(name)||{};
 if(!per||ml<(id==='2710378'?10:35))return;
 const ref=await exactFood(id,true);
 if(ref?.code!=='fdc'+id||!ref.source?.startsWith('USDA FNDDS · '+id+' · ')||
    ref.basisUnit||!['kcal','protein','carbs','fat'].every(k=>Number.isFinite(ref.values?.[k])))return;
 // Preserve the input unit across portion edits. The nutrient basis
 // remains per 100 g, and the corresponding drink weight is estimated.
 const item={...ref,name,ml,inputUnit:'ml',grams:ml*per/30,estimated:Object.keys(ref.values),household:true,
    note:'Estimate · '+note+' USDA portion ≈ '+per+' g per 30 ml.'};
 return {name,items:[item],review:{local:true,searched:false,estimated:true,
   question:'Check the recipe and any extras.',
   assumption:'Using your volume. Drink weight and nutrients are estimated from a US survey recipe.',
   links:[ref.url].filter(Boolean)}};
}

// Run last, only on wholly unresolved unbranded food text. Supply the market
// separately when known. Never strip a menu, brand or modifier.
export async function bakeryFallback(raw,exactFood,market=''){
  if(typeof raw!=='string'||raw.length>180||typeof exactFood!=='function'||
     !/^[a-zA-ZèÈéÉ0-9. \t%+ぁ-龯ァ-ヿー-]+$/u.test(raw))return;
  const text=raw.trim().toLowerCase().replace(/[ \t]+/g,' ');
  // A drink in "oz" may mean volume. No conversion to edible weight
  // without an unambiguous solid. Ingredient splits require explicit g.
  if(/\doz\b|\d\s+oz\b/i.test(text)&&/(?:coffee|cocoa|tea|t[èe] (?:nero|verde)|cappuccino|latte|chocolate(?: drink)?$|milk|コーヒー|茶|牛乳|ココア|[+])/iu.test(text))return;
  const single=mass(text);
  const regional=['','JP'].includes(market)&&japaneseParts(text);
  let parts=regional||weighedCoffeeParts(text,market);
  if(!parts&&single){
    const {name,grams}=single;
    const row=market==='JP'?jp.get(jpEnglish.get(name)):weighedBakery(name,grams,market);
    if(row)parts=[{...row,grams,name}];
  }
  if(!parts)return;
  if(/\d\s*oz/i.test(text)&&parts.some(p=>/^jp16|^jp13|^2710|^27054/.test(p.code)))return;
  const items=[];
  for(const {code,grams,name,note} of parts){
    const local=code.startsWith('jp');
    const hit=await exactFood(code,!local);
    if(!hit||hit.code!==(local||code.length===5?code:'fdc'+code)||hit.basisUnit||
       !Number.isFinite(hit.values?.kcal)||!['protein','carbs','fat'].every(k=>
         Number.isFinite(hit.values?.[k])||local&&hit.traces?.includes(k)))return;
    items.push({...hit,grams,name,inputUnit:'g',note:'Estimate · '+note,estimated:Object.keys(hit.values)});
  }
  return {name:items.map(x=>x.name).join(' + '),items,
    review:{local:true,searched:false,estimated:true,
      question:'Check preparation and additions under Portions.',
      assumption:'Food composition estimates at the supplied weights.',
      links:[...new Set(items.map(x=>x.url).filter(Boolean))]}};
}

// A single portion question for a drink with an optional counted food.
// The survey portion is offered for review only. A choice is never a meal.
export async function cafeChoice(food,exactFood,signal){
 if(typeof food!=='string'||food.length>106||/[\r\n\t¼½¾⅐-⅞]/u.test(food))return;
 const s=food.normalize('NFKC').trim().toLowerCase().replace(/ +/gu,' ');
 const parts=s.split(/\s+(?:and|plus|e)\s+|, +|(?<=[ぁ-龯ァ-ヿー]|ml|g)と(?=[ぁ-龯ァ-ヿー])/u)
    .map(t=>t.replace(/^(?:an?|one|un|una|uno|1) /u,''));
 if(!parts.length||parts.length>2||parts.some(t=>!t))return;
 let drink,name,snack,drinkIndex,choices;
 for(const [i,part] of parts.entries()){
   if(/\d/u.test(part)){
     if(/(?:^|\d) *g(?: +|$|(?=[ぁ-龯ァ-ヿ]))/iu.test(part)){
       if(snack||parts.length!==2||/\b(?:oz|ml)\b/iu.test(part))return;
       const selected=await bakeryFallback(part.replace(/(\d) *g (?:of|di) /u,'$1 g '),exactFood);
       if(selected?.items?.length!==1||selected.items[0].inputUnit!=='g')return;
       const item=selected.items[0];
       if(!/\b(?:croissant|bagel|muffin|brownie|sandwich|biscuit|cookie|scone)\b|クロワッサン|マフィン|サンドイッチ/u.test(item.name))return;
       snack=item;signal?.throwIfAborted();continue;
     }
     if(name)return;
     const candidate=await drinkByVolume(part,exactFood);
     if(!candidate)return;
     drink=candidate.items[0];name=drink.name;drinkIndex=i;
   }else if(drinkSource(part)){
     if(name)return;
     name=part;drinkIndex=i;
   }else{
     if(snack||!part.match(/^[\p{L}]+(?:[ ’'-][\p{L}]+)*$/u))return;
     // Only one singular, named café portion. Never infer a count for plural foods.
     const sized=part.match(/^(mini|miniature|small|medium|regular|large) (.+)$/u);
     const kind=sized?sized[2]:part;
     if(!/^(?:plain croissant|croissant|chocolate croissant|cheese croissant|plain scone|scone|blueberry muffin|ブルーベリーマフィン|muffin ai mirtilli|muffin al cioccolato|chocolate chip muffin|chocolate muffin|chocolate chip cookie|plain bagel|whole wheat bagel|ham sandwich|turkey sandwich|club sandwich|クロワッサン|ハムサンド|ハムサンドイッチ|チョコマフィン|クラブサンド|panino al prosciutto cotto|panino al tacchino|bagel integrale)$/u.test(kind))return;
     const {menuMeasure,measuresFor}=await import('./household.js?v=21u');
     const result=await menuMeasure(kind,1);
     if(result?.items?.length!==1||!result.items[0].household)return;
     snack=result.items[0];
     choices=Object.entries(measuresFor(snack)||{})
       .map(([term,grams])=>({term,grams,size:term.replace(/ (croissant|cookie)$/u,'').replace(/^mini(?:ature)?(?:[/]slider)?$/u,'mini')}))
       .filter(x=>/^(mini|small|medium|regular|large)$/.test(x.size))
       .sort((a,b)=>a.grams-b.grams);
     if(sized){
       const match=choices.find(x=>x.size===sized[1].replace(/^miniature$/u,'mini'));
       if(!match)return;
       snack={...snack,grams:match.grams,note:match.term+' · '+match.grams+' g'};
     }
     if(!choices.some(x=>x.grams===snack.grams))choices=undefined;
   }
   signal?.throwIfAborted();
 }
 if(!name&&!snack||drink&&(!snack||snack.inputUnit==='g'))return;
 const min=name&&drinkSource(name).id==='2710378'?10:35;
 const question=!name||drink?choices?.length>1?'Which size was closest?':'Use a typical serving?':
   snack?'How much '+name+' did you drink?':'What size was the drink?';
 return {name:'',items:[],review:{question,local:true,estimated:true,searched:false,links:[]},
   // Not stored or sent. Only apply when the user explicitly chooses this portion.
   cafeChoice:{name,min,drink,snack,drinkIndex,choices}};
}
export async function reviewChoice(choice,volume,exactFood,selected){
 const {name,min,drink,drinkIndex,choices}=choice;
 let {snack}=choice;
 if(selected!=null){
   const size=choices?.find(x=>x.grams===selected);
   if(!size||!snack)return;
   snack={...snack,grams:size.grams,note:size.term+' · '+size.grams+' g'};
 }
 if(name&&!drink&&(!Number.isInteger(volume)||volume<min||volume>1500))return;
 const item=drink||name&&(await drinkByVolume(volume+' ml '+name,exactFood))?.items[0];
 if(name&&(!item?.ml||!item?.grams)||!name&&!snack)return;
 const items=!name?[snack]:snack?(drinkIndex===0?[item,snack]:[snack,item]):[item];
 return {name:items.map(x=>x.name).join(' + '),items,review:{
   local:true,estimated:true,searched:false,
   links:items.map(x=>x.url).filter(Boolean),
   question:'Check the recipe and any extras.',
   assumption:'No verified menu nutrition. Portions and nutrients use USDA estimates.'}};
}
