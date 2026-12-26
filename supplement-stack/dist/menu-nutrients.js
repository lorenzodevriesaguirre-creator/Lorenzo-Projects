// Official menu records remain per serving. Estimates using references from
// another market are flagged as such. No estimated macros, weights, salt or water.
import {restaurantCandidates} from './restaurants.js?v=18';
import {keys as srKeys, pantry} from './pantry.js?v=7e';

const macro=['kcal','protein','fat','carbs'];
const dairy='ca mg p zn b2 b5 b12';
const dairyMinerals='ca mg p zn b2';
const meat='fe mg p potassium zn b2 b6 b12';
const potato='mg p potassium';
const vegetable='ca mg p potassium fe zn cu mn b1 b2 b6 b9 c k';
const grains='mg p potassium zn mn cu b1 b6';
const beans='mg p potassium fe zn cu mn b1 b6 b9';
const chicken='mg p potassium zn b2 b6 b12 se';
const branded='ca fe mg p potassium zn cu mn se b1 b2 b3 b5 b6 b12';
const egg='fe mg p potassium zn b2 b5 b6 b9 b12';
const tableUS='https://fdc.nal.usda.gov/download-datasets/';
const AFCD='https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/data-files';
const shortNames={
  jp01088:'Cooked white rice',jp11272:'Cooked minced beef',jp12005:'Cooked whole egg (boiled reference)',
  jp13003:'Whole milk',jp13005:'Reduced-fat milk',jp13006:'Skimmed milk',jp13040:'Processed cheese',
  jp14017:'Butter',jp17036:'Tomato ketchup',jp07150:'Apple juice from concentrate',
  uk12596:'Whole milk',uk12313:'Semi-skimmed milk',uk12307:'Skimmed milk',uk19491:'Grilled beef patty',
  '01004':'Blue cheese','01025':'Monterey Jack','01253':'American cheese','01056':'Sour cream',
  '01082':'Low-fat milk (1%)','05749':'Grilled chicken breast','09019':'Unsweetened apple sauce',
  '21143':'Chick-fil-A strips','21144':'Chick-fil-A hash browns','21526':'Chick-fil-A chicken sandwich',
  '10085':'Braised pork shoulder','10862':'Cooked bacon','07953':'Cooked pork sausage',
  '05013':'Cooked chicken (roasted reference)',
  '20445':'White rice','20037':'Brown rice',
  '18364':'Wheat flour tortilla','2707826':'Corn taco shell',
  '11251':'Romaine lettuce','11253':'Green leaf lettuce','11529':'Fresh tomato','16015':'Cooked black beans',
  '16043':'Cooked pinto beans','25028':'Corn tortilla chips','2705975':'Breaded chicken breast',
  '2705713':'Colby Jack cheese','2709461':'French fries'
};
// Food Standards Australia New Zealand, AFCD release 3. Per 100 g solids,
// F000679, regular-fat mince, stir-fried without added fat. Minerals only.
// The cooked mince is a proxy for the beef component, never a brand-specific analysis.
const australianBeef={name:'Cooked beef mince',source:'AFCD 3 · F000679 · adapted from © Food Standards Australia New Zealand (CC BY 4.0)',url:AFCD,
 values:{protein:29.5,fat:16.4,kcal:1108/4.184,fe:2.55,mg:27,p:246,potassium:421,zn:5.97}};
const australianCheese={name:'Processed cheddar',source:'AFCD 3 · F002428 · adapted from © Food Standards Australia New Zealand (CC BY 4.0)',url:AFCD,
 values:{protein:18.2,fat:23.9,ca:588,mg:26,zn:2.85,b2:.3,b12:1}};
const close=(x,y,tol)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=tol+1e-7;
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const present=(a,k)=>Object.hasOwn(a,k);
const fmt=n=>Number(n.toFixed(2));
const cache=new Map();
function row({chain,market,dish,size='',milk=''}){
  const key=JSON.stringify([chain,market,dish,size,milk]);
  if(!cache.has(key)){
    const [candidate]=restaurantCandidates({chain,market,name:dish,size,milk});
    const r=candidate?.item?.restaurant;
    cache.set(key,candidate?.exact&&r.chain===chain&&r.market===market&&r.dish===dish&&r.size===size&&r.milk===milk?candidate.item:null);
  }
  return cache.get(key);
}
function official(item){
  const r=item?.restaurant;
  if(!r||typeof r!=='object'||!item.values||typeof item.values!=='object'||Array.isArray(item.values)||
    item.basisUnit!=='serving'||item.noAutoMatch!==true||item.match||item.code||item.grams!=null||item.ml!=null||
    !Number.isFinite(item.servings)||item.servings<.01||item.servings>100||
    ['manual','typed','scanned','estimated'].some(k=>item[k]!=null&&(!Array.isArray(item[k])||item[k].length))||
    !['chain','market','dish','size','milk','id','date'].every(k=>typeof r[k]==='string'&&r[k].length<=240)) return;
  const canonical=row(r);
  if(!canonical || !['source','url','name','note','referenceGrams'].every(k=>item[k]===canonical[k]) ||
    !['id','date','menuUrl','referenceGrams'].every(k=>r[k]===canonical.restaurant[k]) ||
    !same(r.ingredients??[],canonical.restaurant.ingredients??[])||
    !same(item.published,canonical.published)||!same(item.calculated,canonical.calculated)||
    !Object.entries(canonical.values).every(([k,v])=>present(item.values,k)&&item.values[k]===v))return;
  return canonical;
}
async function reference(code){
  if(code==='F000679')return australianBeef;
  if(code==='F002428')return australianCheese;
  if(/^(jp|uk)/.test(code))return (await import('./world.js?v=21n')).worldFood(code);
  const fndds=code.length===7;
  const mod=fndds?await import('./fndds.js?v=10'):null;
  const raw=fndds?mod.default[code]:pantry[code]??(await import('./foods.js?v=7e')).default[code];
  if(!raw)return;
  const values=Object.fromEntries((fndds?mod.columns:srKeys).map((key,i)=>[key,raw[i+1]]));
  return {name:raw[0],values,source:(fndds?'USDA FNDDS 2021–23 · ':'USDA SR Legacy · ')+code,
    url:fndds?'https://fdc.nal.usda.gov/food-details/'+code+'/nutrients':tableUS};
}
// Evidence units are internal factors against a table row, never serving weights.
// Component sums are partial even if the component itself is a very close match.
async function component(code,fields,factor,how){
  if(!(factor>0&&factor<=20))return;
  const ref=await reference(code);
  if(!ref)return;
  return {ref,fields:fields.split(' '),factor,how,code};
}
function apply(item,parts,partial=true){
  const selected=parts.filter(Boolean);
  if(!selected.length)return item;
  const values={...item.values},keys=[];
  const protectedFields=new Set(['published','calculated','manual','scanned','typed','estimated','traces','upperBounds','unquantified'].flatMap(k=>item[k]??[]));
  for(const key of new Set(selected.flatMap(p=>p.fields))){
    if(present(item.values,key)||protectedFields.has(key))continue;
    const total=selected.reduce((sum,p)=>{
      const v=p.ref.values[key];
      return p.fields.includes(key)&&v>0&&Number.isFinite(v)?sum+v*p.factor:sum;
    },0);
    if(!(total>=.0005&&Number.isFinite(total)))continue;
    values[key]=Number(total.toPrecision(3));
    keys.push(key);
  }
  if(!keys.length)return item;
  const source=selected.map(p=>(p.code.startsWith('jp')?p.ref.source.split(' · ').slice(0,2).join(' · '):p.ref.source)+' · '+p.how).join(' + ');
  const match={keys,source,url:selected[0].ref.url,
    name:selected.map(p=>shortNames[p.code]||p.ref.name).join(' + '),
    method:partial?'Ingredient estimate · partial':'Food estimate',
    references:selected.map(p=>({code:p.code,url:p.ref.url,method:p.how})),
    ...(partial?{partial:[...keys]}:{})};
  return {...item,values,match};
}
function aligns(v,ref,factor,energy=.20,protein=.23,carbs=.24,fat=.30){
  // Small absolute tolerances account for rounded menu panels.
  return macro.every((k,i)=>close(v[k],ref[k]*factor,Math.max([6,1,1.5,1.3][i],v[k]*[energy,protein,fat,carbs][i])));
}
async function weighed(c,code,fields,anchor,limits=[]){
  const g=c?.referenceGrams;
  if(!g)return;
  const ref=await reference(code);
  if(!ref)return;
  const v=c.values,t=ref.values;
  const factor=anchor?v[anchor]/t[anchor]:g/100;
  if(!close(factor,g/100,.25*g/100)||!aligns(v,t,factor,...limits))return;
  return component(code,fields,factor,anchor?fmt(v[anchor])+' g '+anchor+' equivalent, checked against '+fmt(g)+' g serving':fmt(g)+' g menu serving');
}
const sibling=(r,dish,size='',milk='')=>row({chain:r.chain,market:r.market,dish,size,milk});
const diff=(a,b,k)=>a.values[k]-b.values[k];
const sizeDelta=(a,b)=>a?.referenceGrams-b?.referenceGrams;
const changeFits=(a,b,targets,tolerances)=>a&&b&&macro.every((k,i)=>close(diff(a,b,k),targets[i],tolerances[i]));

// Compare the same drink and size with the three named dairy substitutions.
// The JP control uses the chain's published plain milk variants. Require the
// corresponding changes in protein, fat, carbohydrate and energy independently.
async function starbucks(c){
  const r=c.restaurant,jp=r.market==='JP';
  const types=jp?['milk','low_fat','non_fat']:['whole','semi-skimmed','skimmed'];
  const index=types.indexOf(r.milk);
  if(index<0||(!jp&&r.market!=='GB'))return;
  const drinks=types.map(m=>sibling(r,r.dish,r.size,m));
  if(drinks.some(x=>!x))return;
  const ids=jp?['jp13003','jp13005','jp13006']:['uk12596','uk12313','uk12307'];
  const ref=await Promise.all(ids.map(reference));
  const base=jp?types.map(m=>sibling(r,'Milk(Iced)','Tall',m)):ref;
  if(base.some(x=>!x))return;
  const factor=diff(drinks[0],drinks[2],'fat')/diff(base[0],base[2],'fat');
  if(!(factor>0&&factor<(jp?2:6)))return;
  for(const j of [1,2]){
    for(const k of macro){
      const error=jp?(k==='kcal' ? .02 : .002):(k==='kcal' ? 1.2+factor*1.2 : .14+factor*.03);
      if(!close(diff(drinks[0],drinks[j],k),factor*diff(base[0],base[j],k),error))return;
    }
  }
  const measured=base[index].values;
  if(macro.some(k=>measured[k]*factor>c.values[k]+(jp ? .02 : k==='kcal'?6:.5)))return;
  const equivalent=measured.protein*factor;
  if(equivalent<1)return;
  const how=jp?'Dairy substitutions vs Tall iced milk · '+fmt(equivalent)+' g milk protein equivalent':
    'Dairy substitution difference · '+fmt(diff(drinks[0],drinks[2],'fat'))+' g fat between whole and skimmed';
  return component(ids[index],jp?dairyMinerals:dairy,equivalent/ref[index].values.protein,how);
}
// Yoshinoya Japan nutrition sheet 266, pages 4–5. The regular or large rice
// panel plus the matching topping-alone panel must reconcile with the bowl.
// Unallocated sauce/protein and other sizes are deliberately left unresolved.
async function yoshinoya(c){
  const r=c.restaurant;
  if(r.market!=='JP'||r.date!=='2026-12-16')return;
  const i=['Regular','Large','Extra large'].indexOf(r.size);
  const sides=({'Beef Bowl':[[281,13.5,22.9,5.2],[344,16.6,28,6.5],[532,25.6,43.3,9.9]],
    'Pork Bowl':[[233,8.9,18,6.5],[288,11.1,21.9,8.7],[465,17.9,35.9,13]]})[r.dish];
  if(i<0||!sides)return;
  const rice=i===0?[343,5.5,.7,81.6]:[468,7.5,.9,111.3];
  if(!macro.every((k,j)=>close(c.values[k],sides[i][j]+rice[j],[11,.7,.1,1.7][j])))return;
  const ref=await reference('jp01088');
  const factor=rice[3]/ref.values.carbs;
  if(!macro.every((k,j)=>close(ref.values[k]*factor,rice[j],[1,.1,.1,.1][j])))return;
  return component('jp01088',grains,factor,'Rice only · '+rice[3]+' g carbohydrate equivalent from side panels, menu pp. 4–5');
}

// No serving masses are published for these sandwiches. Accept only the
// incremental protein of one named ingredient, independently checked against
// the other two same-menu pairs. Omit cheese phosphorus (variable salts).
async function zetteria(c){
  const r=c.restaurant;
  // The single, double and triple plain beef layers provide two
  // independent serving differences. No cheese or sauce substitutions.
  // Estimate only the beef contribution, with protein as the scale.
  // A patty's actual weight, its iron and B12 remain unknown. See the
  // 16 cooked-patty sensitivity comparisons in test-menu-nutrients.
  const burgers=['ZEPPIN Beef Burger','Double ZEPPIN Beef Burger','Triple ZEPPIN Beef Burger'];
  if(burgers.includes(r.dish)){
    const layer=burgers.map(name=>sibling(r,name));
    if(!layer.every(Boolean)||layer.some(x=>x.restaurant.id!=='p1:'+['絶品ビーフバーガー','ダブル絶品ビーフバーガー','トリプル絶品ビーフバーガー'][burgers.indexOf(x.restaurant.dish)]))return;
    const permit=i=>changeFits(layer[i],layer[i-1],[245.5,12.95,19.45,2.05],[.6,.06,.06,.06]);
    if(!permit(1)||!permit(2))return;
    const delta=Math.min(diff(layer[1],layer[0],'protein'),diff(layer[2],layer[1],'protein'));
    const grams=delta*(1+burgers.indexOf(r.dish));
    if(!(grams>0&&c.values.protein>=grams+4&&c.values.protein<=grams+6))return;
    const ref=await reference('jp11272');
    return component('jp11272','mg potassium p zn cu se b6',grams/ref.values.protein,
      'Beef only · assumes '+fmt(delta)+' g protein per patty from the smaller of two menu differences. Sauce may contribute. Iron and B12 vary too much to include.');
  }
  const cheese=[['Cheeseburger','Hamburger'],['Kids Cheeseburger','Kids Hamburger'],
    ['Cheddar Roast Beef Burger','Roast Beef Burger']];
  const eggs=[['Morning Egg Muffin','Morning Muffin'],['BLT Egg Sandwich','BLT Sandwich'],
    ['Tamateri Burger','Teriyaki Beef Burger']];
  for(const [pairs,code,fields,target,label] of [
    [cheese,'jp13040','ca mg zn b2 b5 b12',[51,3.15,4.1,.45],'Cheese'],
    [eggs,'jp12005',egg,[76.5,6.15,5.15,.35],'Egg'],
  ]){
    const pair=pairs.find(([dish])=>r.dish===dish);
    if(!pair||!pairs.every(([a,b])=>changeFits(sibling(r,a),sibling(r,b),target,[1,.1,.1,.1])))continue;
    const p=diff(c,sibling(r,pair[1]),'protein');
    const ref=await reference(code),factor=p/ref.values.protein;
    if(changeFits(c,sibling(r,pair[1]),macro.map(k=>ref.values[k]*factor),[12,.05,.6,.4]))
      return component(code,fields,factor,label+' only · '+fmt(p)+' g protein equivalent vs '+pair[1]);
  }
}
async function japanWhopper(c){
  const r=c.restaurant,n=r.dish,find=name=>sibling(r,name);
  const jr=n.endsWith(' Jr'),suffix=jr?' Jr':'',plain=find('Whopper'+suffix);
  const cheese=find('Whopper Cheese'+suffix),double=find('Double Whopper Cheese'+suffix);
  const g=sizeDelta(double,cheese);
  if(n==='Mushroom Whopper'||n==='Double Mushroom Whopper'){
    const a=find('Double Mushroom Whopper'),b=find('Mushroom Whopper');
    if(sizeDelta(a,b)===80&&changeFits(a,b,[237,19.1,17.9,0],[1,.1,.1,.1]))
      return component('jp11272',meat,c===a?1.6:.8,'Beef · 80 g difference between single and double mushroom burgers');
  }
  if(!plain||g!==(jr?32:80)||!changeFits(double,cheese,jr?[95,8.5,6.8,0]:[235,18.5,17.8,.1],[1,.1,.1,.1]))return;
  if(jr&&[plain,cheese,double].includes(c))
    return component('jp11272',meat,(c===double?2:1)*g/100,'Beef · 32 g difference between single and double Jr burgers');
  if(/^(Smoky BBQ|Teriyaki|Spicy) Whopper( Jr)?$/.test(n)&&
     Math.abs(sizeDelta(c,plain))<=7&&changeFits(c,plain,[0,0,0,0],[13,.2,.2,2.7]))
    return component('jp11272',meat,g/100,'Beef · '+g+' g per patty from matched Whopper sizes, sauce excluded');
  if(n==='Bacon Cheese Whopper'+suffix&&sizeDelta(c,cheese)===(jr?7:15)&&
     changeFits(c,cheese,jr?[34,2.2,2.8,.1]:[68,4.4,5.5,.3],[1,.1,.1,.1]))
    return component('jp11272',meat,g/100,'Beef · '+g+' g per patty from matching Whopper Cheese variants');
}
async function japaneseBurger(c){
  const r=c.restaurant;
  if(r.market!=='JP')return [];
  const mc=r.chain==="McDonald's";
  const bk=r.chain==='Burger King';
  if(r.chain==='KFC'&&['Original Chicken Cheese Burger','Premium Cheese Burger'].includes(r.dish)){
    const plain=sibling(r,r.dish.replace(' Cheese',''));
    if(sizeDelta(c,plain)===12&&changeFits(c,plain,[44.5,2.45,3.65,.45],[1,.1,.1,.1]))
      return [await component('jp13040','mg zn b5 b12',.12,'Cheese only · 12 g difference from plain burger')];
  }
  if(r.chain==='MOS Burger'&&r.dish.endsWith('Cheeseburger')){
    const base=r.dish.replace('Cheeseburger',r.dish.includes('MOS')?'Burger':'Hamburger');
    const plain=sibling(r,base);
    if(plain&&close(sizeDelta(c,plain),15,.01)&&close(diff(c,plain,'protein'),3,.1)&&
       close(diff(c,plain,'fat'),4.4,.1)&&close(diff(c,plain,'ca'),86,1))
      return [await component('jp13040','mg zn b5 b12',.15,'Cheese only · 15 g change vs '+base)];
  }
  if(!mc&&!bk)return [];
  const parts=[],name=r.dish.replace(/^Bai /,'');
  const find=n=>sibling(r,n);
  // The official Yoru Mac variants double patties. Non-meat fillings and
  // patties with unverified cooking methods are excluded.
  if(mc&&['Hamburger','Cheeseburger','Egg Cheese Burger','Bacon Lettuce Burger','Double Cheeseburger','Big Mac'].includes(name)&&r.ingredients?.includes('ビーフパティ')){
    const a=find('Bai '+name),b=find(name);
    const n=['Double Cheeseburger','Big Mac'].includes(name)?2:1;
    if(a&&b&&same(a.restaurant.ingredients,b.restaurant.ingredients)&&sizeDelta(a,b)===34*n&&
        close(diff(a,b,'protein'),7.6*n,.2)&&close(diff(a,b,'kcal'),99*n,1)&&Math.abs(diff(a,b,'carbs'))<=.2){
      const g=sizeDelta(a,b)*(name===r.dish?1:2);
      parts.push(await component('jp11272',meat,g/100,'Beef · '+g+' g from paired Bai and standard menu weights'));
    }
  }
  if(mc&&['Egg Cheese Burger','Sausage Egg Muffin'].includes(name)&&r.ingredients?.includes('タマゴ')){
    const b=find(name==='Sausage Egg Muffin'?'Sausage Muffin':'Cheeseburger');
    const a=find(name);
    if(a&&b&&sizeDelta(a,b)===50&&diff(a,b,'kcal')===80&&close(diff(a,b,'protein'),6.5,.1)&&close(diff(a,b,'fat'),5.5,.1))
      parts.push(await component('jp12005',egg,.5,'Egg · 50 g difference from the egg-free version'));
  }
  // Identical single, double and triple Whoppers isolate a cooked beef patty.
  if(bk&&name.includes('Whopper'))parts.push(await japanWhopper(c));
  if(bk&&['Hamburger','Cheeseburger','Double Cheeseburger','Bacon Double Cheeseburger'].includes(name)){
    // A double adds both beef and cheese. Remove the difference for a
    // second cheese slice and require agreement with the Jr patty.
    const a=find('Double Cheeseburger'),b=find('Cheeseburger'),d=find('Hamburger');
    const j=find('Double Whopper Cheese Jr'),k=find('Whopper Cheese Jr');
    if(a&&b&&d&&j&&k&&sizeDelta(a,b)-sizeDelta(b,d)===32&&sizeDelta(j,k)===32&&
       macro.every((m,i)=>close(diff(a,b,m)-diff(b,d,m),diff(j,k,m),[1,.2,.2,.1][i]))&&
       (!name.startsWith('Bacon')||(sizeDelta(c,a)===15&&changeFits(c,a,[69,4.4,5.5,.3],[1,.1,.1,.1])))){
      const g=name.includes('Double')?64:32;
      parts.push(await component('jp11272',meat,g/100,'Beef · '+g+' g after removing the cheese difference, checked against Jr'));
    }
  }
  if(bk&&/^(?:(?:Double|Triple) )?Whopper(?: Cheese)?$/.test(r.dish)){
    const base=r.dish.replace(/^(?:Double|Triple) /,'');
    const rows=[base,'Double '+base,'Triple '+base].map(find);
    if(rows.every(Boolean)&&rows.slice(1).every((x,i)=>sizeDelta(x,rows[i])===80&&
      close(diff(x,rows[i],'protein'),18.5,.1)&&close(diff(x,rows[i],'fat'),17.8,.1)&&Math.abs(diff(x,rows[i],'carbs'))<=.2)){
      const g=(rows.indexOf(c)+1)*80;
      if(g)parts.push(await component('jp11272',meat,g/100,'Beef · '+g+' g from single, double and triple weights'));
    }
  }
  if(mc&&name==='McGriddles Sausage & Egg'&&r.ingredients?.includes('タマゴ')&&r.ingredients.includes('チェダースライスチーズ')){
    const b=find('McGriddles Sausage'),a=find('Sausage Egg Muffin'),d=find('Sausage Muffin');
    const plain=find('Hamburger'),cheese=find('Cheeseburger');
    if(sizeDelta(c,b)===65&&sizeDelta(a,d)===50&&sizeDelta(cheese,plain)===14&&
       changeFits(c,b,macro.map(k=>diff(a,d,k)+diff(cheese,plain,k)),[2,.3,.2,.3])){
      parts.push(await component('jp12005',egg,.5,'Egg · 50 g from matched muffin pair, checked against sausage-only McGriddles'));
      parts.push(await component('jp13040','ca mg zn b2 b5 b12',.14,'Cheese · 14 g slice, checked with the egg difference'));
    }
  }
  if((mc||bk)&&['Cheeseburger','Double Cheeseburger','Whopper Cheese','Double Whopper Cheese','Triple Whopper Cheese',
       'Whopper Cheese Jr','Double Whopper Cheese Jr','Egg Cheese Burger'].includes(name)){
    const variant=name.endsWith('Whopper Cheese')?name:name.endsWith('Whopper Cheese Jr')?'Whopper Cheese Jr':'Cheeseburger';
    const a=find(variant),b=find(variant==='Cheeseburger'?'Hamburger':variant.replace(' Cheese',''));
    const g=sizeDelta(a,b);
    if(a&&b&&(mc?g===14&&r.ingredients?.includes('チェダースライスチーズ'):[11,22].includes(g))&&
        close(diff(a,b,'protein'),g*.21,.3)&&close(diff(a,b,'fat'),g*.29,.4)){
      const grams=g*(name==='Double Cheeseburger'?2:1);
      // Processing salts make phosphorus especially variable between cheeses.
      parts.push(await component('jp13040','ca mg zn b2 b5 b12',grams/100,'Cheese · '+grams+' g from matched cheese and plain variants'));
    }
  }
  return parts;
}
async function hungryJacks(c){
  const r=c.restaurant;
  const parts=[];
  if(r.market!=='AU')return parts;
  const a=sibling(r,'Whopper Double'),b=sibling(r,'Whopper');
  if(['Whopper','Whopper Double','Whopper Cheese'].includes(r.dish)&&a&&b&&sizeDelta(a,b)===79&&
      close(diff(a,b,'protein'),19.3,.1)&&close(diff(a,b,'carbs'),0,.1)){
    const p=diff(a,b,'protein')*(r.dish==='Whopper Double'?2:1);
    parts.push(await component('F000679','fe mg p potassium zn',p/australianBeef.values.protein,
      'Beef · '+fmt(p)+' g protein equivalent from Whopper pair'));
  }
  // The single cheeseburger differs from the hamburger by one cheese slice.
  // The same delta doubles on Whopper Cheese. The Double Whopper Cheese
  // published weight does not reconcile and is intentionally not inferred.
  const cheese=sibling(r,'Cheeseburger'),plain=sibling(r,'Hamburger');
  const slices={'Cheeseburger':1,'Cheeseburger Double':2,'Cheeseburger Triple':3,'Whopper Cheese':2}[r.dish];
  if(slices&&cheese&&plain&&sizeDelta(cheese,plain)===11&&close(diff(cheese,plain,'protein'),2.3,.1)&&
      close(diff(cheese,plain,'fat'),2.9,.1)&&
      (r.dish!=='Whopper Cheese'||(sizeDelta(c,b)===22&&close(diff(c,b,'protein'),4.6,.1)&&close(diff(c,b,'fat'),5.8,.1)))){
    parts.push(await component('F002428','ca mg zn b2 b12',slices*.11,
      'Cheese · '+slices*11+' g from the single-slice menu difference'));
  }
  return parts;
}


// Compare a named filling with an identical order without that filling. Its
// change in weight AND each macronutrient must agree with the standalone
// component. Sodium is excluded here so that it can serve as a separate check.
async function isolate(c,base,side,ratio=1){
  if(!base||!side||!close(sizeDelta(c,base),side.referenceGrams*ratio,1)||
     !changeFits(c,base,macro.map(k=>side.values[k]*ratio),[11,1.2,1.2,1.6]))return;
  const [part]=await chick(side);
  if(!part)return;
  const label=side.restaurant.dish+' · '+sizeDelta(c,base)+' g difference vs '+base.restaurant.dish;
  return {...part,factor:part.factor*ratio,how:label};
}
async function chickenDishes(c){
  const r=c.restaurant,n=r.dish,find=(dish,size)=>sibling(r,dish,size);
  const salad=n.match(/^(Cobb|Spicy Southwest|Market) Salad with (Nuggets|Grilled Nuggets|Chick-n-Strips|Grilled Filet(?: \(Cold\))?)$/);
  if(salad){
    const base=find(salad[1]+' Salad with No Chicken');
    const side=salad[2].replace(' (Cold)','');
    const size=side.includes('Nuggets')?'8 ct':side==='Chick-n-Strips'?'3 ct':'';
    return [await isolate(c,base,find(side,size))];
  }
  const scramble=n.match(/^(Hash Brown Scramble (?:Bowl|Burrito) with )(Nuggets|Grilled Filet|Spicy Chicken|Sausage|Bacon|No Meat)( – no hash browns?)?$/);
  if(scramble){
    const [,prefix,kind,without]=scramble,parts=[];
    if(!without){
      const base=find(n+' – no hash browns')||find(n+' – no hash brown');
      const side=find('Hash Browns','Small');
      if(side&&sizeDelta(c,base)===43)
        parts.push(await isolate(c,base,side,43/side.referenceGrams));
    }
    const base=find(prefix+'No Meat'+(without?' – no hash browns':''));
    const named={'Nuggets':['Nuggets','8 ct',53],'Grilled Filet':['Grilled Breakfast Filet','',50],
      'Spicy Chicken':['Spicy Breakfast Filet','',71],'Sausage':['Sausage','',32],'Bacon':['Bacon','',20]}[kind];
    if(named){
      const [dish,size,g]=named,side=find(dish,size);
      if(side&&sizeDelta(c,base)===g)parts.push(await isolate(c,base,side,g/side.referenceGrams));
    }
    return parts;
  }
  // Matched sausage and bacon versions of two different sandwiches give
  // the same change as swapping the individual side portions.
  const pair=n.match(/^(Bacon|Sausage), Egg & Cheese (Muffin|Biscuit)$/);
  if(pair){
    const sausage=find('Sausage'),bacon=find('Bacon');
    if(sausage&&bacon&&['Muffin','Biscuit'].every(kind=>{
      const a=find('Sausage, Egg & Cheese '+kind),b=find('Bacon, Egg & Cheese '+kind);
      return sizeDelta(a,b)===sizeDelta(sausage,bacon)&&
        changeFits(a,b,macro.map(k=>diff(sausage,bacon,k)),[10,1,1,1]);
    })){
      const side=find(pair[1]),[part]=await chick(side);
      if(part)return [{...part,how:pair[1]+' only · '+side.referenceGrams+' g side, verified by both sandwich swaps'}];
    }
  }
  return [];
}
async function chick(c){
  const r=c.restaurant,n=r.dish;
  if(r.market!=='US')return [];
  if(n==='Grilled Nuggets'&&['12 ct','30 ct'].includes(r.size)){
    const side=sibling(r,n,'8 ct'),f=c.referenceGrams/side?.referenceGrams;
    if(side&&aligns(c.values,side.values,f,.06,.06,.12,.12)){
      const [part]=await chick(side);
      if(part)return [{...part,factor:part.factor*f,how:c.referenceGrams+' g serving · matched against 8 grilled nuggets'}];
    }
    return [];
  }
  // USDA historical entries for these exact US products. Reject substantial
  // shifts in the current menu macros. The restaurant's own nutrient fields win.
  const historical={'Chicken Sandwich':'21526','Chick-n-Strips':'21143','Hash Browns':'21144'}[n];
  if(historical){
    const part=await weighed(c,historical,n==='Hash Browns'?'mg p potassium zn cu mn b1 b2 b3 b5 b6':branded);
    if(part)part.how+=' · historical US recipe, may vary';
    return [part];
  }
  const one={
    'Bacon':['10862','mg potassium zn b1 b2 b3 b6 b12'],
    'Sausage':['07953','mg potassium zn b1 b2 b3 b6 b12'],
    'Tomato':['11529',vegetable],
    'Lettuce':['11253',vegetable],
    '1% Milk':['01082',dairy],
    'American Cheese':['01253',dairy],
    'Blue Cheese Crumbles':['01004',dairy],
    'Colby Jack Cheese':['2705713',dairy],
    'Buddy Fruits Apple Sauce':['09019','mg p potassium cu'],
    'Grilled Nuggets':['05749',chicken,'protein'],
    'Grilled Filet':['05749',chicken,'protein'],
    'Grilled Breakfast Filet':['05749',chicken,'protein'],
    'Waffle Potato Fries':['2709461',potato,undefined,[.15,.25,.2,.3]],
  }[n];
  if(one)return [await weighed(c,...one)];
  // Skinless chicken breast with coating. Keep the estimates confined to
  // muscle-associated nutrients when menu breading contributes extra carbs.
  if(['Filet','Breakfast Filet','Spicy Breakfast Filet','Nuggets'].includes(n)){
    const g=c.referenceGrams,v=c.values;
    const ref=await reference('2705975');
    if(g&&close(v.kcal/g,ref.values.kcal/100,.16)&&close(v.protein/g,ref.values.protein/100,.045)&&
       close(v.fat/g,ref.values.fat/100,.022)&&close(v.carbs/g,ref.values.carbs/100,.06))
      return [await component('2705975',chicken,Math.min(g/100,v.protein/ref.values.protein),
        fmt(g)+' g menu serving, limited by protein')];
  }
  const groups=n.match(/^(Deluxe Sandwich|Spicy Deluxe Sandwich|Grilled Chicken Club) with (No Cheese|American|Colby Jack|Pepper Jack)$/);
  if(!groups)return chickenDishes(c);
  const [,base,kind]=groups,find=name=>sibling(r,name);
  const plain=find(base+' with No Cheese'),parts=[];
  if(base!=='Grilled Chicken Club'){
    const plainChicken=find(base.startsWith('Spicy')?'Spicy Chicken Sandwich':'Chicken Sandwich');
    const tomato=find('Tomato'),lettuce=find('Lettuce');
    if(plainChicken&&tomato&&lettuce&&sizeDelta(plain,plainChicken)===tomato.referenceGrams+lettuce.referenceGrams&&
      diff(plain,plainChicken,'kcal')===tomato.values.kcal+lettuce.values.kcal&&
      Math.abs(diff(plain,plainChicken,'protein'))<=.1&&Math.abs(diff(plain,plainChicken,'fat'))<=.1){
      // Keep the paired ingredient weights distinct from the whole sandwich.
      if(base==='Deluxe Sandwich'){
        const [part]=await chick(plainChicken);
        if(part)parts.push(part);
      }
      for(const x of [tomato,lettuce]){
        const [part]=await chick(x);
        if(part){part.how=x.restaurant.dish+' · '+x.referenceGrams+' g, Deluxe vs plain';parts.push(part);}
      }
    }
  }
  const cheese=['American','Colby Jack'].includes(kind)&&find(kind+' Cheese');
  if(cheese&&sizeDelta(c,plain)===cheese.referenceGrams&&macro.every((k,i)=>
    close(diff(c,plain,k),cheese.values[k],[10,1,1,1][i]))){
    const [part]=await chick(cheese);
    if(part){part.how=kind+' · '+cheese.referenceGrams+' g, with vs without cheese';parts.push(part);}
  }
  return parts;
}

async function usMexican(c){
  const r=c.restaurant;
  if(r.market!=='US')return;
  if(r.dish==='Crispy Corn Tortilla'||r.dish.startsWith('Flour Tortilla (')){
    const corn=r.dish==='Crispy Corn Tortilla';
    const code=corn?'2707826':'18364';
    const ref=await reference(code),v=c.values,f=v.carbs/ref.values.carbs;
    // The two flour shell sizes also need to agree with each other. Avoid
    // flour fortification and processing salts whose levels vary by recipe.
    if(!corn){
      const a=sibling(r,'Flour Tortilla (burrito)'),b=sibling(r,'Flour Tortilla (taco)');
      if(!a||!b||!aligns(a.values,b.values,4,.05,.05,.06,.15))return;
    }
    if(aligns(v,ref.values,f,.1,.12,.1,.18))
      return component(code,corn?'mg p potassium zn cu b1':'mg potassium zn se b5',f,
        v.carbs+' g carbohydrate equivalent · shell only');
  }
  if(/^Cilantro-Lime (White|Brown) Rice$/.test(r.dish)){
    // Rice hydration varies. Use a carbohydrate equivalent, requiring
    // agreement with protein, fibre and energy after the fat difference.
    // No inference of fortification, oil type, water or actual rice grams.
    const brown=r.dish.includes('Brown'),code=brown?'20037':'20445';
    const ref=await reference(code),v=c.values,t=ref.values,f=v.carbs/t.carbs;
    const fatDelta=v.fat-f*t.fat;
    if(c.referenceGrams&&close(f,c.referenceGrams/100,.26*c.referenceGrams/100)&&
       close(v.protein,t.protein*f,.35)&&close(v.fiber,t.fiber*f,.5)&&fatDelta>=0&&fatDelta<=5&&
       close(v.kcal,t.kcal*f+9*fatDelta,10))
      return component(code,brown?'mg p potassium zn cu':'p potassium zn',f,
        'Rice only · '+v.carbs+' g carbohydrate equivalent, seasoning excluded');
  }
  // Meat cuts are unspecified. Compare only fields with limited variation
  // between candidate cuts. The cut in the table is a reference, not a claim
  // about the kitchen's recipe.
  if(['Chicken','Carnitas'].includes(r.dish)){
    const part=r.dish==='Chicken'?await weighed(c,'05013','mg p','protein'):
      await weighed(c,'10085','mg p potassium b1 b6','protein');
    if(part)part.how+=' · cut unspecified';
    return part;
  }
  const one={
    'Black Beans':['16015',beans,'protein'],
    'Pinto Beans':['16043',beans,'protein'],
    'Cheese':['01025',dairy],
    'Sour Cream':['01056',dairyMinerals,undefined,[.18,.25,.23,.25]],
    'Romaine Lettuce (tacos)':['11251',vegetable],
    'Chips (regular)':['25028',grains],
    'Chips (large)':['25028',grains],
  }[r.dish];
  if(one)return weighed(c,...one);
}
async function fiveGuys(c){
  const r=c.restaurant;
  if(r.market==='GB'&&r.dish==='Beef Burger Patty'){
    const ref=await reference('uk19491');
    const factor=c.values.protein/ref.values.protein;
    if(aligns(c.values,ref.values,factor,.17,.1,.1,.2))
      return component('uk19491',meat,factor,fmt(c.values.protein)+' g beef protein equivalent');
  }
  if(r.market==='US'&&r.dish==='Fries'){
    // Carbohydrate normalisation accounts for concentration. Keep only
    // minerals in the potato and never infer the composition of frying oil.
    return weighed(c,'2709461',potato,'carbs',[.10,.30,.10,.16]);
  }
  if(r.market==='US'&&r.dish==='Cajun Fries'){
    const plain=sibling(r,'Fries',r.size);
    if(sizeDelta(c,plain)===5&&changeFits(c,plain,[14,0,0,3],[1,.1,.1,.1])){
      const part=await fiveGuys(plain);
      if(part)part.how='Potato only · equivalent plain '+r.size.toLowerCase()+' fries, 5 g seasoning difference excluded';
      return part;
    }
  }
}
async function japanSide(c){
  const r=c.restaurant;
  if(r.market!=='JP')return;
  const mc=r.chain==="McDonald's";
  if(mc&&r.dish==='Minute Maid Apple100%')return weighed(c,'jp07150','mg p potassium cu mn');
  if(mc&&r.dish==='Ketchup')return weighed(c,'jp17036','mg p potassium cu mn');
  if(mc&&r.dish==='Butter')return weighed(c,'jp14017','a e');
  // MEXT fries and nuggets failed the KFC Japan within-market mineral check.
  // Never use another chain's published panel as a replacement.
}

// Italy. See tools/italian-menu-evidence.md for companion checks and limits.
// All factors are nutrient ratios. No assumed serving or ingredient weights.
// Foreign restaurant composites estimate selected fields only. Keep the rest
// unknown even if an unverified generic profile has a longer list.
const italyProfiles={
  'hamburger':['uk19544','potassium','Carne 100% bovina'],
  'cheeseburger':['uk19545','potassium mn','Carne 100% bovina'],
  'double-cheeseburger':['21344','mg p potassium zn mn','Carne 100% bovina'],
  'big-mac':['uk19493','mg p','Salsa Big Mac'],
  'mcchicken':['21355','mg zn','Petto di pollo impanato'],
  'filet-o-fish':['21232','mg p potassium zn cu mn','Merluzzo impanato'],
  'chicken-mcnuggets-x4':['uk18501','mg zn b2'],
  'chicken-mcnuggets-x6':['uk18501','mg zn b2'],
  'chicken-mcnuggets-x9':['uk18501','mg zn b2'],
  'patate-regolari':['uk13486','mg p potassium zn b5'],
  'patatine':['uk13486','mg p potassium zn b5'],
  'patatine-grandi':['uk13486','mg p potassium zn b5']
};
async function italyEstimate(item,c){
  const r=c.restaurant,v=c.values;
  if(!["McDonald's",'Burger King'].includes(r.chain)||item.modified||item.checkProduct||item.barcode||
    ['confirmedKeys','conflicts','printed','traces','upperBounds','unquantified'].some(k=>
      item[k]!=null&&(!Array.isArray(item[k])||item[k].length)))return item;
  let part;
  if(r.chain==="McDonald's"&&r.id==='snack-di-parmigiano-reggiano'){
    // CREA, Table 2019, Parmigiano Reggiano DOP. Original numeric values
    // per 100 g. Carbohydrate is trace and does not enter the projection.
    const ref={name:'Parmigiano Reggiano DOP',source:'CREA Alimenti e Nutrizione 2019 · 166000',
      url:'https://www.alimentinutrizione.it/tabelle-nutrizionali/166000',
      values:{kcal:397,protein:32.4,fat:29.7,ca:1159,mg:43,p:691,potassium:102,zn:4,b2:.37}};
    const factor=v.protein/ref.values.protein;
    if(v.carbs!==0||!close(v.fat,ref.values.fat*factor,.3)||!close(v.kcal,397*factor,3))return item;
    part={ref,code:'it166000',fields:['ca','mg','p','potassium','zn','b2'],factor,
      how:'Italy · '+fmt(v.protein)+' g cheese protein equivalent'};
  }else if(r.chain==='Burger King'&&['double_whopper','triple_whopper'].includes(r.id)){
    // Identical listed ingredients. The published extra patty changes
    // protein and fat together, with no change in carbohydrate.
    const a=sibling(r,'Double Whopper'),b=sibling(r,'Triple Whopper');
    if(!a||!b||!same(a.restaurant.ingredients,b.restaurant.ingredients)||
      !a.restaurant.ingredients?.includes('Carne alla griglia')||
      !close(sizeDelta(b,a),83,.01)||!changeFits(b,a,[225,17,17,0],[1,.2,.2,.2]))return item;
    const protein=diff(b,a,'protein')*(r.id==='double_whopper'?2:3);
    if(protein>=v.protein||!close(v.protein-protein,9,.3))return item;
    const ref=await reference('uk19491');
    part=await component('uk19491','mg p potassium zn b2',protein/ref.values.protein,
      'UK · beef only · '+fmt(protein)+' g protein equivalent from the two Italian panels');
  }else{
    const bk=r.chain==='Burger King';
    const spec=bk?(r.id==='hamburger'?['uk19544','mg potassium mn','Carne alla griglia']:null):italyProfiles[r.id];
    if(!spec)return item;
    const [code,fields,ingredient]=spec;
    if(ingredient&&!r.ingredients?.includes(ingredient))return item;
    if(code==='uk18501'){
      const count=Number(r.id.split('-x')[1]);
      if(r.size!==count+' ct'||!macro.every((k,i)=>close(v[k]/count,[43.7,2.75,2.08,3.45][i],[.4,.12,.09,.1][i])))return item;
    }
    const ref=await reference(code),factor=v.kcal/ref.values.kcal;
    // Independent check: use the protein, fat and carbohydrate ratios as
    // alternative anchors. All must be within 25% of the energy ratio.
    if(!(factor>0&&factor<4)||!macro.slice(1).every(k=>close(v[k]/ref.values[k],factor,.25*factor)))return item;
    if(c.referenceGrams&&!close(c.referenceGrams/100,factor,.10*factor))return item;
    part=await component(code,fields,factor,(code.startsWith('uk')?'UK':'US')+
      ' · similar recipe at '+fmt(v.kcal)+' kcal, checked against all three macros');
  }
  const result=apply(item,[part]);
  if(result!==item){
    const origin=part.code==='it166000'?'Italian food estimate':'Cross-market estimate';
    result.match.method=origin+' · partial';
    result.match.source=origin+' · partial · '+result.match.source;
  }
  return result;
}

// Keep a malformed or unavailable reference from blocking a verified menu log.
export async function menuNutrients(item){
  try{
    const c=official(item);
    if(!c)return item;
    const {chain,market,dish}=c.restaurant;
    if(market==='IT')return await italyEstimate(item,c);
    if(chain==='Starbucks')return apply(item,[await starbucks(c)],!/^(?:Kids' )?Milk\((?:Hot|Iced)\)$/.test(dish));
    if(chain==='Yoshinoya')return apply(item,[await yoshinoya(c)]);
    if(chain==="Hungry Jack's")return apply(item,await hungryJacks(c));
    if(chain==='Chick-fil-A')return apply(item,await chick(c),dish.includes(' with ')||dish.includes(', Egg & Cheese '));
    if(chain==='Chipotle')return apply(item,[await usMexican(c)],/(?:Beans|Rice|Chicken|Carnitas)$/.test(dish));
    if(chain==='Five Guys')return apply(item,[await fiveGuys(c)],dish==='Cajun Fries');
    if(market==='JP'){
      if(chain==='Zetteria')return apply(item,[await zetteria(c)]);
      const side=await japanSide(c);
      if(side)return apply(item,[side],false);
      return apply(item,await japaneseBurger(c));
    }
  }catch{}
  return item;
}
