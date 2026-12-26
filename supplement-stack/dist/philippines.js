// Food identities from the PH menu links below. No manufacturer nutrition
// facts or weighed restaurant portions are claimed. Mass ranges are editable
// serving scenarios, not confidence intervals. Each code is a generic food.
import {exactFood} from './composition.js?v=21u';

const LA='LA Chicks', PABLO='Pablo Bistro', CARTEL='Cartel Deli', BOTH='Pablo & Cartel';
const src={
  la:'https://lachicks.com.ph/',
  combo:'https://lachicks.com.ph/wp-content/uploads/2025/06/COMBO.png',
  sides:'https://lachicks.com.ph/wp-content/uploads/2025/06/SIDES.png',
  branch:'https://www.foodpanda.ph/restaurant/ijyo/la-chicks-three-central-makati-ijyo',
  bgc:'https://www.foodpanda.ph/restaurant/txft/la-chicks-central-square-bgc-txft',
  hotel:'https://www.picassomakati.com/boutique-hotel-dining',
  joint:'https://www.pabloycartel.com/',
  menu:'https://www.spot.ph/eatdrink/the-latest-eat-drink/111065/pablo-bistro-menu-price-guide-best-dishes-a2793-20250214',
  steak:'https://primer.com.ph/food/cuisines/spanish/pablo-bistro/',
  fillings:'https://www.restaurants10.com/PH/Makati/1287688217922719/Cartel-Deli',
  choice:'https://www.kingtolentino.com/blog/cartel-makati',
  deli:'https://www.tatlerasia.com/dining/cartel-deli',
  rice:'https://i.fnri.dost.gov.ph/fct/library/report/2982',
  fried:'https://i.fnri.dost.gov.ph/fct/library/report/3201',
  yield:'https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/USDA_CookingYields_MeatPoultry.pdf#page=34',
  bone:'https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf#page=11',
  usda:'https://fdc.nal.usda.gov/download-datasets/',
};
// [FNDDS 2021–23 or SR Legacy, edible grams, smaller, larger, display name].
// USDA food_portion.csv supplies units. E.g. 50 g tender, 52 g roll,
// 85 g drumstick, 110 g thigh, 21 g cheddar slice and 15 g dip tablespoon.
const food={
  tender:[2706099,50,35,80,'Fried chicken tender'],
  thigh:[2706050,110,85,145,'Fried chicken thigh · meat and skin'],
  leg:[2706023,85,60,110,'Fried drumstick · meat and skin'],
  fillet:[2706047,100,90,125,'Fried chicken thigh fillet'],
  bun:[2707657,52,40,68,'Sandwich bun'],
  slaw:[2709814,28,14,55,'Coleslaw topping'],
  coleslaw:[2709814,110,55,150,'Coleslaw'],
  garlic:[2707627,40,37,74,'Garlic toast'],
  rice:[20445,160,80,240,'Chicks rice · plain rice reference'],
  smashed:[2709461,110,70,145,'Smashed potatoes · fried potato reference'],
  mac:[2708812,115,80,180,'White cheddar mac and cheese'],
  chili:[2706374,64,32,95,'Chili con carne'],
  cheddarSauce:[2705808,28,14,56,'Cheddar sauce'],
  pickles:[2710078,40,21,80,'Dill pickles'],
  frickles:[2710098,60,28,112,'Fried pickles'],
  // Sweet and tangy is the only description. A generic sandwich dressing
  // is a scenario, never a statement that this venue uses a particular recipe.
  chicks:[2710207,28,7,55,'Chicks sauce · dressing estimate'],
  spread:[2710207,14,5,28,'Chicks sauce on sandwich · dressing estimate'],
  honey:[2710281,20,7,40,'Wild honey'],
  gravy:[2707149,30,15,60,'Black pepper gravy'],
  ranch:[2710212,30,15,57,'Ranch'],
  tea:[2710515,372,279,512,'Southern sweet tea'],
  chocolate:[2705508,405,224,526,'Chocolate milkshake'],
  vanilla:[2705509,405,224,526,'Vanilla milkshake'],
  iceChocolate:[2705643,75,50,100,'Chocolate ice cream sandwich'],
  iceVanilla:[2705642,75,50,100,'Vanilla ice cream sandwich'],
  fries:[2709462,110,70,145,'French fries'],
  salad:[2709792,70,35,105,'Side salad · greens only'],
  mashed:[11934,120,75,200,'Mashed potatoes'],
  toast:[2707611,80,58,118,'Toasted bread'],
  baguette:[2707610,82,64,152,'Baguette'],
  brisket:[13367,90,60,135,'Smoked Wagyu · cooked brisket reference'],
  cheddar:[2705709,21,14,42,'Cheddar'],
  aioli:[2710204,14,5,28,'Aioli · mayonnaise reference'],
  herb:[2710203,14,5,28,'Chimichurri · oil and vinegar reference'],
  bravas:[2710247,15,5,30,'Bravas · tomato sauce reference'],
  chicken:[2705968,105,60,135,'Grilled chicken'],
  lettuce:[2709789,8,4,16,'Lettuce'],
  tomato:[2709719,20,10,40,'Tomato'],
  tortilla:[2707824,45,33,71,'Flour tortilla'],
  club:[2706997,145,125,290,'Club sandwich · generic restaurant recipe'],
  pastrami:[2706183,56,28,90,'Pastrami'],
  salami:[2706195,28,14,56,'Salami'],
  ham:[2706206,28,14,56,'Ham'],
  serrano:[2705879,28,14,56,'Jamón serrano · dry-cured ham reference'],
  pepper:[2709801,20,10,40,'Red bell pepper'],
  oil:[2710186,7,3,14,'Olive oil'],
  cheese:[2705709,21,14,42,'Cheese · cheddar reference'],
  beef:[23573,113,85,170,'Beef patty'],
  bacon:[2705885,16,8,32,'Bacon'],
  pickle:[2710078,14,7,28,'Pickle slices'],
  salmon:[15077,56,28,85,'Smoked salmon'],
  muffin:[2707698,58,45,92,'English muffin · assumed base'],
  eggs:[2707154,100,50,120,'Poached eggs'],
  hollandaise:[2710171,32,16,48,'Hollandaise'],
  salmonSteak:[15209,150,85,225,'Grilled salmon'],
  butter:['01001',7,3,14,'Butter'],
  asparagus:[11012,80,45,120,'Cooked asparagus'],
  broccoli:[11091,80,45,120,'Cooked broccoli'],
};
const round=n=>Math.round(n*100)/100;
// Philippine DOST-FNRI PhilFCT A020, well-milled boiled rice per 100 g.
// Only the rice component is captured. Keep the plain rice salt value from
// being misread as the sodium content of the seasoned restaurant side.
const boiledRice={kcal:129,protein:2.1,carbs:29.7,fat:.2,water:67.6,fiber:.4,sugar:.1,
  ca:11,p:36,fe:.6,retinol:0,a:0,b1:.02,b2:.02,b3:.5,c:0,sat:.05,mono:.06,poly:.05,cholesterol:0};
function localRice(x){
  const values={...boiledRice};
  const keys=['mg','zn','cu','mn','potassium','se','b5','b6','choline','trp'].filter(k=>x.values[k]>0);
  for(const k of keys)values[k]=x.values[k];
  return {code:'phA020',values,url:src.rice,source:'DOST-FNRI PhilFCT · A020 · Well-milled boiled rice',
    match:{code:x.code,keys,url:src.usda,source:x.source,name:'Additional rice nutrients',method:'Food estimate'}};
}
function portion(key,count=1,group=''){
  const [id,g,lo,hi,name]=food[key];
  return {key,count,id,group,name,g:g*count,lo:lo*count,hi:hi*count};
}
const parts=(names,group='')=>names.split(' ').map(key=>portion(key,1,group));
const many=(names,group='')=>()=>parts(names,group);
const sauce=new Set(['chicks','spread','ranch','honey','gravy','aioli','herb','bravas','hollandaise','cheddarSauce']);
const sandwich=many('fillet bun slaw spread','Chicken sandwich');
const dirty=()=>[...parts('smashed chili cheddarSauce','Dirty potatoes'),portion('tender',.5,'Dirty potatoes')];
const combos=[
  null,
  ()=>[portion('tender',2),...parts('garlic smashed chicks')],
  ()=>[...sandwich(),...parts('smashed chicks')],
  many('thigh leg rice chicks'),
  ()=>[portion('tender'),...sandwich(),...parts('smashed chicks')],
];
const venues=[
  [LA,/\bl\s*a\s*chicks\b/],
  [BOTH,/\bpablo\s+(?:(?:and|y|by)\s+)?cartel(?:\s+deli)?\b/],
  [PABLO,/\bpablo\s*bistro\b/],
  [CARTEL,/\bcartel(?:\s+coffee)?\s*deli\b/],
];
function clean(str){
  if(/(?:^|\s)[\-−]\d/.test(str))return 'unsupported negative quantity';
  return str.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[’']/g,'').replace(/½/g,' half ').replace(/&/g,' and ')
    .replace(/\b1\s*[\/⁄]\s*2\b/g,' half ').replace(/\b1\s*[\/⁄]\s*4\b/g,' quarter ')
    .replace(/\b1\s*[\/⁄]\s*3\b/g,' third ').replace(/\bl\.\s*a\./g,'la ')
    .replace(/\b(?:number|no\.)\s*(?=[1-9]\b)/g,'#')
    .replace(/\bone of (?:the )?/g,'1 ').replace(/\btwo of (?:the )?/g,'2 ')
    .replace(/\b(?:first|second|third|fourth) combo\b/g,v=>'combo '+(' first second third fourth'.split(' ').indexOf(v.split(' ')[0])))
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine)\b/g,w=>String(' one two three four five six seven eight nine'.split(' ').indexOf(w)))
    .replace(/\b([1-9])[\s-]*(?:pcs?|pieces?|x)\b/g,'$1 ')
    .replace(/\bice[- ]cream/g,'ice cream').replace(/[-–—_,!?:;+\n\r()\[\]]/g,' ')
    .replace(/\.(?!\d)/g,' ').replace(/\s+/g,' ').trim();
}
function identify(s){
  const matched=[];
  for(const [key,re] of venues){
    if(re.test(s)){matched.push(key);s=s.replace(new RegExp(re.source,'g'),' ')}
  }
  if(!matched.length&&/\b(?:makati|salcedo|leviste|picasso)\b/.test(s)){
    if(/\bpablo\b/.test(s)){matched.push(PABLO);s=s.replace(/\bpablo\b/,' ')}
    if(/\bcartel\b/.test(s)){matched.push(CARTEL);s=s.replace(/\bcartel\b/,' ')}
  }
  return {matched,s};
}
const locations=/\b(?:the philippines|philippines|philippine|ph|manila|makati(?: city)?|salcedo(?: village)?|leviste(?: street)?|the picasso|picasso|metro manila|three central|3 central|central square|bgc|bonifacio global city|taguig|naia(?: terminal [1-4])?|trinoma|alabang|festival mall|pasay|2 ecomm? center|branch)\b/g;
const filler=/\b(?:i|we|me|my|for|went to|ordered|ate|had|got|eating|bought|took|finished|just|a|an|the|lunch|dinner|breakfast|brunch|today|yesterday|last night|tonight|this morning|this afternoon|earlier|takeout|take out|dine in|there|please|log|from|at|in|on|of|and|plus|with|along|to|included|also|including|meal|order)\b/g;
const trim=s=>s.replace(/\s+/g,' ').trim();
const residual=s=>trim(s.replace(filler,' '));
function shares(s){
  let value=1;
  const take=(match,q)=>{
    if(value!==1)value=NaN;
    else if(/^\d$/.test(q))value=1/Number(q);
    else value=1/({half:2,quarter:4,third:3}[q]||NaN);
    return ' ';
  };
  s=s.replace(/\b(?:split|shared|sharing)(?: it| this| the meal)?(?: equally)? (?:between|among|by|for) ([2-9])(?: of us| people| ways?)?(?: equally)?\b/g,take)
    .replace(/\b(?:shared|split)(?: it)? ([2-9]) ways?(?: equally)?\b/g,take)
    .replace(/\b(?:i ate|i had|i finished|my share was|we split it in) (?:a )?(half|quarter|third)$/g,take)
    .replace(/\b(?:split|shared)(?: it| this)?(?: equally)? with (?:a|1|my) (?:friend|partner|sibling|brother|sister)(?: equally)?\b/g,m=>take(m,'2'))
    .replace(/\b(?:half|quarter|third)(?: of)? (?=(?:a |the |my |an |1 )?(?:combo|#|(?:\d+ ?(?:g|kg) )?(?:an? )?(?:rib ?eye|steak|strip ?loin|tenderloin|txuleton|fried chicken sandwich|chicken sandwich|smoked |brisket|wagyu|grilled chicken|club|italiano|espanol|meal|order)\b))/g,m=>take(m,m.split(' ')[0]));
  return {s,value};
}
// Match exclusions before additions. Check the requested ingredient really
// belongs to the parsed order. Unresolved substitutions go back to review.
const options=[
  ['dirty',/dirty (?:smashed )?potatoes?/],['smashed',/(?:smashed )?(?:potatoes?|spuds)/],
  ['mac',/(?:white (?:cheddar )?|cheddar )?mac(?:aroni)? (?:and |n )?cheese/],
  ['rice',/(?:(?:chicks|white|plain|jasmine) )?rice/],['fries',/(?:french )?fries/],
  ['salad',/(?:side |green )?salad/],['mashed',/mashed potatoes?/],
  ['garlic',/(?:garlic )?toast/],['slaw',/(?:cole ?slaw|slaw)/],
  ['frickles',/(?:fried pickles?|frickles?)/],['pickles',/(?:dill )?pickles?/],
  ['chicks',/chicks sauce/],['ranch',/ranch(?: sauce)?/],['honey',/(?:wild )?honey/],
  ['gravy',/(?:black pepper )?gravy/],['aioli',/aioli/],['herb',/chimichurri/],
  ['bravas',/(?:spicy )?bravas(?: sauce)?/],['sauce',/(?:the )?sauces?/],
  ['bread',/(?:buns?|bread)/],['cheese',/(?:(?:white )?cheddar(?: cheese)?|cheese)/],
  ['tomato',/tomato(?:es)?/],['lettuce',/(?:lettuce|greens)/],
  ['bacon',/bacon/],['butter',/butter/],['asparagus',/asparagus/],['broccoli',/broccoli/],
  ['tea',/(?:southern )?sweet tea/],['chocolate',/chocolate milk ?shake/],['vanilla',/vanilla milk ?shake/],
  ['iceChocolate',/chocolate ice cream sandwich/],['iceVanilla',/vanilla ice cream sandwich/],
  ['tender',/(?:(?:fried )?chicken )?(?:tenders?|strips?)/],
];
const optionPattern=options.map(([,re])=>re.source).join('|');
const optionKey=word=>options.find(([,re])=>new RegExp('^(?:'+re.source+')$').test(word))?.[0];
const matchedKey=(key,p)=>key==='sauce'?sauce.has(p.key):
  key==='bread'?['bun','toast','baguette'].includes(p.key):
  key==='cheese'?['cheese','cheddar','cheddarSauce'].includes(p.key):
  key==='slaw'?['slaw','coleslaw'].includes(p.key):
  key==='pickles'?['pickle','pickles'].includes(p.key):
  key==='chicks'?['spread','chicks'].includes(p.key):p.key===key;
function modifiers(s){
  const changes=[];
  const edit=(word,action)=>{changes.push({action,key:optionKey(word)});return ' '};
  const item='('+optionPattern+')';
  s=s.replace(new RegExp('\\b(?:swap|replace|substitute) (?:the )?'+item+' (?:for|with) '+item+'\\b','g'),(_,a,b)=>edit(a,'no')+edit(b,'add'))
     .replace(new RegExp('\\b'+item+' instead of (?:the )?'+item+'\\b','g'),(_,a,b)=>edit(b,'no')+edit(a,'add'))
     .replace(new RegExp('\\b(?:no|without|skip|remove|hold|minus|left out|didnt eat|didnt have|didnt use|did not eat|did not use) (?:any |the )?'+item+'\\b','g'),(_,a)=>edit(a,'no'))
     .replace(new RegExp('\\b(?:half|light) (?:of )?(?:my |the )?'+item+'\\b','g'),(_,a)=>edit(a,'half'))
     .replace(new RegExp('\\b(?:add|added|extra|another|double) (?:an? |side of )?'+item+'\\b','g'),(_,a)=>edit(a,'add'));
  return {s:trim(s),changes};
}

const sideLA=new Set('dirty smashed garlic rice slaw mac pickles frickles chicks ranch gravy honey tea chocolate vanilla iceChocolate iceVanilla tender'.split(' '));
const sideDeli=new Set('fries salad mashed rice butter asparagus broccoli bacon tomato lettuce cheese aioli herb pickles'.split(' '));
function finish(order,s,edits,allowed){
  if(!order)return;
  const {items}=order;
  s=residual(s.replace(/\b(?:side of|side order of|side order|on the side)\b/g,' '));
  s=s.replace(new RegExp('\\b(?:([1-9]) )?('+optionPattern+')\\b','g'),(_,count,name)=>{
    const key=optionKey(name);
    // Standalone mentions following a combo can restate a bundled component.
    // Require an explicit "extra" or a quantity to add a duplicate portion.
    if(items.some(p=>matchedKey(key,p))){
      if(!count&&key==='slaw'&&items.some(p=>p.key==='slaw'))return ' ';
      return ' unresolved ';
    }
    edits.push({action:'add',key,count:Number(count||1)});
    return ' ';
  });
  if(trim(s))return;
  for(const {action,key,count=1} of edits){
    const exists=items.some(p=>matchedKey(key,p));
    if(action==='add'){
      if(!allowed.has(key)||count>4&&key!=='tender')return;
      if(key==='dirty'){for(let i=0;i<count;i++)items.push(...dirty())}
      else items.push(portion(key==='slaw'?'coleslaw':key,count,'Side'));
    }else if(exists){
      for(let i=items.length-1;i>=0;i--){
        if(!matchedKey(key,items[i]))continue;
        if(action==='no')items.splice(i,1);
        else for(const k of ['g','lo','hi','count'])items[i][k]/=2;
      }
    }else if(!order.optional?.includes(key))return;
  }
  if(!items.length||items.length>24)return;
  return order;
}
function laOrder(s,edits,branch){
  if(/\b(?:small|medium|large|regular) (?:vanilla|ube|chocolate|southern|sweet tea|potatoes|smashed|coleslaw|mac)\b/.test(s))return;
  const heat=s.match(/\b(?:extra hot|hot|medium|mild|naked|no heat)\b/g);
  if(heat?.length>1)return;
  s=trim(s.replace(/\b(?:extra hot|hot|medium|mild|naked|no heat|original|nashville|a la carte|ala carte|alacarte|spicy)\b/g,' '));
  const order={venue:LA,name:'Sides',items:[],links:[src.la,branch,src.sides]};
  const {items}=order;
  const numbers=[];
  s=s.replace(/(?:\bcombo(?: set)?\s*#?\s*|#\s*)([1-4])\b/g,(_,n)=>{numbers.push(Number(n));return ' '});
  if(numbers.length>3||numbers.length>1&&edits.length)return;
  const combo=numbers.length>0;
  if(combo){
    order.combo=numbers.length===1?numbers[0]:undefined;
    order.combos=numbers;
    order.name=numbers.map(n=>'Combo '+n).join(' + ');order.links.unshift(src.combo);
    for(const index of numbers){
      const group=combos[index]();
      if(numbers.length>1)for(const p of group)p.group='Combo '+index;
      items.push(...group);
    }
  }else{
    const burger=s.match(/\b(?:([1-4]) )?(?:(?:fried )?chicken )?(?:sandwich(?:es)?|burgers?)\b/);
    if(burger&&!/\bice cream\b/.test(s)){
      const count=Number(burger[1]||1);
      for(let i=0;i<count;i++)items.push(...sandwich());
      order.name=count===1?'Fried chicken sandwich':count+' fried chicken sandwiches';
      s=s.replace(burger[0],' ');
    }
    const tenders=s.match(/\b(?:([1-9]) )?(?:(?:fried )?chicken )?(tenders?|strips?)\b/);
    if(tenders&&(!burger||tenders[1])){
      const n=Number(tenders[1]||(!tenders[2].endsWith('s')?1:0));
      if(!n)return;
      items.push(portion('tender',n));
      if(!burger)order.name=n+(n===1?' fried tender':' fried tenders');
      if([3,9].includes(n))items.push(portion('chicks'));
      if(n===9)items.push(...parts('ranch gravy honey'));
      s=s.replace(tenders[0],' ');
    }
    if(!items.length&&/\b(?:2 (?:bone in )?fried chicken|(?:bone in )?fried chicken 2)\b/.test(s)){
      s=s.replace(/\b(?:2 (?:bone in )?fried chicken|(?:bone in )?fried chicken 2)\b/,' ');
      items.push(...parts('thigh leg chicks'));
      order.name='Two-piece fried chicken';
    }
    if(!items.length&&/\b(?:smashed potatoes|potatoes)\b/.test(s)&&!/\bdirty\b/.test(s)){
      items.push(portion('chicks'));
    }
  }
  if(!finish(order,s,edits,sideLA))return;
  if(items.some(p=>p.group==='Dirty potatoes'))order.name=combo?order.name:'Dirty smashed potatoes';
  if(order.name==='Sides'&&items.length===1)order.name=items[0].name.split(' · ')[0];
  const has=k=>items.some(p=>p.key===k);
  if(has('smashed'))order.links.push(src.fried);
  if(has('rice'))order.links.push(src.rice);
  if(heat?.length)order.heat=heat[0];
  order.note=[
    combo?'Combo contents follow the Philippine menu.':'Selected food follows the Philippine menu.',
    has('fillet')?'Thigh fillet and sweet bun estimated separately.':'',
    has('thigh')?'Chicken weights exclude bones.':'',
    has('chicks')||has('spread')?'Sweet, tangy sauce uses a generic dressing.':'',
    has('rice')?'Jasmine rice uses plain cooked rice. Seasoning is unknown.':'',
    has('smashed')?'Fried potatoes stand in for the smashed side.':'',
    heat?.length?'Heat level does not change the reference portion.':'',
  ].filter(Boolean).join(' ');
  order.question=has('chicks')||has('spread')?'How much of the sauce did you eat?':has('smashed')?'How much of the potato side did you eat?':'Are these portions close to what you ate?';
  return order;
}
// The venue publishes plate weights, without specifying raw vs cooked.
// Use the corresponding published cooking yield. Include the possibility
// of a cooked menu weight in the upper scenario. Bone weight never becomes
// edible steak. USDA table 3 gives 7–10 oz cooked lean and fat per raw lb.
function steakOrder(s,edits,venue){
  if(venue===CARTEL)return;
  const cuts=[
    [/\b(?:rib ?eye bone in )?(?:txuleton|chuleton|bone in rib ?eye|rib ?eye bone in)\b/,'Txuleton',23188,1000,8.5/16,7/16,10/16],
    [/\b(?:rib ?eye|rib steak)\b/,'Rib-eye',23197,500,.84,.75,1],
    [/\b(?:tenderloin|filet mignon)\b/,'Tenderloin',13442,200,.78,.69,1],
    [/\b(?:strip ?loin|new york strip)\b/,'Striploin',23391,null,.78,.69,1],
    [/\bsteak\b/,'Steak · cut unknown',2705824,null,.78,.69,1],
  ];
  const cut=cuts.find(([re])=>re.test(s));
  if(!cut)return;
  const [re,name,id,menu,yieldRate,low,high]=cut;
  const weight=s.match(/\b(\d{1,4}(?:\.\d{1,2})?)\s*(kg|grams?|g|oz|ounces?)\b/);
  const cooked=/\b(?:cooked weight|cooked|after cooking|edible)\b/.test(s);
  const raw=/\b(?:raw|before cooking|uncooked)\b/.test(s);
  if((cooked&&raw)||(!weight&&(raw||cooked))||(cooked&&id===23188&&!/\bedible\b/.test(s)))return;
  const grams=weight?Number(weight[1])*(weight[2]==='kg'?1000:weight[2].startsWith('o')?28.349523125:1):menu;
  if(!grams||grams<20||grams>1800||id===2705824&&grams>600)return;
  const assume=!cooked&&!raw;
  s=s.replace(re,' ').replace(/\b(?:grilled|prime|steaks?|beef|medium rare|medium well|well done|medium|rare|cooked weight|cooked|after cooking|edible|raw|before cooking|uncooked|weight)\b/g,' ');
  if(weight)s=s.replace(weight[0],' ');
  const piece={key:'steak',id,count:1,g:cooked?grams:grams*yieldRate,lo:cooked?grams:grams*low,
    hi:cooked?grams:grams*(raw&&id!==23188?(id===23197?.92:.88):high),name:name+' · edible cooked steak'};
  const items=[piece];
  const plate=id===23197&&!/\b(?:only|alone|just the steak|no sides|without sides)\b/.test(s);
  s=s.replace(/\b(?:only|alone|no sides|without sides)\b/g,' ');
  if(plate){
    items.push(...parts('fries salad','Plate sides'));
    // Listed plate sides can be restated, without doubling their portions.
    s=s.replace(/\b(?:french )?fries\b/,' ').replace(/\b(?:side |green )?salad\b/,' ');
  }
  const order={venue:PABLO,name,items,optional:['sauce','fries','salad'],links:[src.menu,src.hotel,id===23188?src.bone:src.yield],
    note:round(grams)+' g '+(weight?'requested':'listed')+' weight. '+
      (cooked?'Using your edible cooked amount.':id===23188?'Allowing for bone, trimming and cooking.':
      'Using about '+Math.round(yieldRate*100)+'% after grilling.'+(assume?' The high end allows a cooked menu weight.':'')),
    question:assume?'Was the steak weighed before or after grilling, and what share did you eat?':'Does this match your share and sides?'};
  if(plate){order.links.unshift(src.steak);order.note+=' The listed sides are fries and salad.'}
  return finish(order,s,edits,sideDeli);
}
const deliMenu=[
  [/\b(?:smoked )?(?:wagyu )?(?:beef )?brisket (?:sandwich|baguette)\b/,'Smoked Wagyu brisket','toast brisket cheddar herb aioli',src.fillings],
  [/\bgrilled chicken (?:sandwich|baguette)\b/,'Grilled chicken sandwich','toast chicken lettuce tomato bravas',src.fillings],
  [/\b(?:club(?:house)? sandwich|the club)\b/,'Club sandwich','club',src.menu],
  [/\bitaliano(?: sandwich| baguette)?\b/,'Italiano','baguette salami ham pepper cheese',src.deli],
  [/\b(?:espanol|jamon serrano)(?: sandwich| baguette)?\b/,'Español','baguette serrano tomato oil',src.deli,CARTEL],
  [/\bpastrami sandwich\b/,'Pastrami sandwich','toast pastrami',src.choice,CARTEL],
  [/\b(?:us |black )?(?:angus )?(?:beef )?(?:cheese ?burger|burger)\b/,'Cheeseburger','bun beef cheese bacon pickle tomato lettuce',src.fillings],
  [/\b(?:smoked )?salmon eggs? benedict\b/,'Salmon eggs Benedict','muffin salmon eggs hollandaise',src.fillings,CARTEL],
  [/\bgrilled salmon\b/,'Grilled salmon','salmonSteak',src.menu,PABLO],
];
function deliOrder(s,edits,venue){
  // No verified menu-board wrap was found. Require the user's explicit
  // preparation and filling. Never infer a wrap from a restaurant name.
  const wrap=s.match(/\b(grilled|fried|crispy) chicken (?:tortilla )?wrap\b/);
  if(wrap){
    if(venue===BOTH)return;
    const grilled=wrap[1]==='grilled';
    const order={venue,name:grilled?'Grilled chicken wrap':'Fried chicken wrap',
      items:[portion('tortilla'),grilled?portion('chicken'):portion('tender',2)],optional:['cheese','sauce'],
      links:[src.hotel,src.usda],note:'Your description supplies the filling. This wrap has no verified menu recipe.',
      question:'Were there other fillings, sauce or sides?'};
    return finish(order,s.replace(wrap[0],' '),edits,sideDeli);
  }
  const found=deliMenu.find(([re])=>re.test(s));
  if(!found)return;
  const [pattern,name,recipe,source,only]=found;
  if(only&&venue!==BOTH&&venue!==only)return;
  if(only)venue=only;
  const items=parts(recipe);
  const order={venue,name,items,links:[source,src.hotel,src.joint],optional:['salad','fries']};
  if(venue!==CARTEL)order.links.push(src.menu);
  if(name==='Smoked Wagyu brisket'){order.links.push(src.choice);order.note='Cooked brisket approximates the smoked Wagyu. Fat and salt can differ substantially.'}
  else if(recipe==='club')order.note='One generic restaurant club sandwich. The exact fillings are unverified.';
  else if(recipe==='salmonSteak')order.note='Grilled salmon only. The plate size and accompaniments are unknown.';
  else order.note='Generic portions for the named sandwich ingredients.';
  s=s.replace(pattern,' ');
  if(name==='Salmon eggs Benedict')order.note='Poached eggs and smoked salmon with hollandaise. English muffin assumed.';
  const explicit=/\b(?:fries|salad|no sides|without sides|only|alone)\b/.test(s)||edits.some(e=>['salad','fries'].includes(e.key));
  s=s.replace(/\b(?:no sides|without sides|only|alone)\b/g,' ');
  if(venue===CARTEL&&!explicit&&['Grilled chicken sandwich','Club sandwich','Cheeseburger','Salmon eggs Benedict'].includes(name)){
    items.push(portion('fries'));
    if(name==='Salmon eggs Benedict')items.push(portion('salad'));
    order.note+=' Includes the listed sides.';
  }
  order.question=venue===BOTH?'Was this from Pablo Bistro or Cartel Deli, and which sides did you eat?':
    !explicit&&!items.some(p=>p.key==='fries')?'Did you also eat a side, such as fries or salad?':'How much of the meal did you eat?';
  return finish(order,s,edits,sideDeli);
}


function parse(raw,venue){
  const {s:body,matched}=identify(clean(raw));
  const names=new Set([venue,...matched].filter(Boolean));
  if(names.size!==1)return;
  const [name]=names;
  const branch=/\b(?:bgc|central square|taguig|bonifacio global city)\b/.test(body)?src.bgc:src.branch;
  const words=trim(body.replace(locations,' '));
  const {s:shared,value}=shares(words);
  if(!(value>0&&value<=1))return;
  const {s,changes}=modifiers(trim(shared));
  if(value!==1&&/\b(?:half|quarter|third)\b/.test(words)&&
     /\b(?:fries|salad|side|plus|extra)\b/.test(words)&&!/\b(?:meal|order|combo)\b/.test(words))return;
  const order=name===LA?laOrder(s,changes,branch):
    steakOrder(s,[...changes],name)??deliOrder(s,changes,name);
  if(!order)return;
  order.share=value;
  return order;
}
function venueFrom(raw){
  const s=clean(raw),{matched}=identify(s);
  return matched.length===1?matched[0]:undefined;
}
async function estimate(order){
  const {combo,venue,items:spec,share,heat}=order;
  const items=await Promise.all(spec.map(async p=>{
    const ref=await exactFood(String(p.id),true);
    const x=p.key==='rice'?localRice(ref):ref;
    if(!x||!Number.isFinite(x.values?.kcal))throw new Error('Missing reference');
    const grams=round(p.g*share),low=round(p.lo*share),high=round(p.hi*share);
    if(!(grams>0&&grams<20000))throw new Error('Unsupported amount');
    const name=(p.count>1&&p.key==='tender'?p.count+' × ':'')+p.name;
    const note=[p.group,low!==high?low+'–'+high+' g':'',share<1?'1/'+Math.round(1/share)+' share':''].filter(Boolean).join(' · ');
    return {...x,values:{...x.values},grams,low,high,name,note,url:x.url||src.usda,
      source:'Estimate · '+x.source,noAutoMatch:true,estimated:Object.keys(x.values)};
  }));
  const heading=venue+' · '+order.name;
  const assumption=[share<1?'Equal share of 1 in '+Math.round(1/share)+'.':'',
    order.note,'Editable portion ranges use food-table servings.'].filter(Boolean).join(' ');
  return {name:heading,items,review:{assumption,question:order.question,links:[...new Set(order.links)],
    venue,market:'PH',share,...(combo?{combo}:{}),...(order.combos?{combos:order.combos}:{}),...(heat?{heat}:{}),estimated:true}};
}
export async function localDining(text,{panels=[],venue='',market=''}={}){
  if(typeof text!=='string'||text.length>500||typeof venue!=='string'||venue.length>120||
    typeof market!=='string'||!/^(?:ph|phl|philippines)?$/i.test(market.trim()))return;
  try{
    const known=venueFrom(venue);
    if(venue.trim()&&!known)return;
    if(!Array.isArray(panels)||panels.length>12||panels.some(p=>typeof p!=='string'))return;
    const clues=[...new Set(panels.filter(s=>s.trim()&&s.length<=500).map(clean))];
    const typed=identify(clean(text));
    const venues=new Set([known,...typed.matched,...clues.flatMap(s=>identify(s).matched)].filter(Boolean));
    if(venues.size!==1)return;
    const [key]=venues;
    const requested=residual(typed.s.replace(locations,' '));
    // A board with several options cannot identify the user's order.
    // An explicit order supplies the item. OCR can supply a venue cue.
    let order=requested?parse(text,key):undefined;
    if(!requested&&clues.length===1&&panels.every(p=>p.length<=500)){
      const single=clues[0];
      if((single.match(/\bcombo\b/g)||[]).length>1||/\b(menu|choose|options|available|sides|promo|free)\b/.test(single))return;
      order=parse(single,key);
    }
    if(order)return await estimate(order);
  }catch{}
}
