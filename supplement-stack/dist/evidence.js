// Data per bottle from Meiji's own Japanese labels. Follow each JAN link below.
// Skip ranged vitamin D, fibre and B2 declarations. 糖質 is not 糖類.
import {panelInfo,badPanel,gtin} from './label.js?v=21u';
const compact=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/([ぁ-ヿ一-龯ー])\s+(?=[ぁ-ヿ一-龯ー])/gu,'$1');
const macro=['kcal','protein','fat','carbs'];
const meiji='https://www.meiji.co.jp/products/sports/';
// JAN, variant, ml, flavour identifier, kcal, protein, carbs, sugars, salt, calcium, extra B vitamins.
const products=[
 ['4902705014541','Cocoa',200,/ココア|cocoa/,103,15,10.8,9.7,.26,476],
 ['4902705018099','Banana',200,/バナナ|banana/,103,15,10.8,9.7,.26,476],
 ['4902705014558','Vanilla',200,/バニラ|vanilla/,103,15,10.8,9.2,.26,476],
 ['4902705033863','Milk',200,/ミルク風味|milk flavou?r|plain milk/,102,15,10.6,9,.26,476],
 ['4902705127555','Strawberry',200,/イチゴ|strawberry/,102,15,10.7,9,.26,476],
 ['4902705128842','Bitter chocolate',200,/ビターショコラ|bitter chocolate/,105,15,11.3,null,.26,477],
 ['4902705068087','Chocolate',200,/チョコレート|(?<!bitter )chocolate/,107,20,6.9,5.9,.19,600],
 ['4902705095465','Caramel',200,/キャラメル|caramel/,107,20,6.8,5.9,.19,600],
 ['4902705099425','Strawberry',200,/ストロベリー|strawberry/,107,20,6.9,5.9,.2,600],
 ['4902705131552','Pineapple mix',200,/パインミックス|pineapple mix/,106,20,6.7,5.9,.19,600],
 ['4902705128538','Almond',200,/アーモンド|almond/,108,20,7.1,6.1,.2,600],
 ['4902705099531','Yellow vegetable',200,/yellow vegetable/,102,15,11.7,null,.17,427],
 ['4902705098633','Cocoa',430,/ココア|cocoa/,191,30,18.1,16.1,.38,964,{b1:.55,b2:.9,b3:6.5,b6:.5}],
 ['4902705128804','Café latte',430,/カフェラテ|caf[eé] latte/,193,30,18.5,15.3,.48,964,{b2:.9,b3:6.5,b6:.5}],
 ['4902705133051','Fruit mix',430,/フルーツミックス|fruit mix/,135,20,15.8,null,.47,500,{b1:.5,b3:5.4,fiber:4.1}],
].map(([code,title,size,flavor,kcal,protein,carbs,sugar,salt,ca,extra])=>({
  code,title:'SAVAS '+title,size,flavor,
  values:{kcal,protein,carbs,fat:0,...(sugar==null?{}:{sugar}),na:salt*1000/2.54,ca,b6:.65,...extra}
}));
const byCode=new Map(products.map(p=>[p.code,p]));
const officialSource=p=>'Meiji · '+p.title+' '+p.size+' ml';
const scaled=(p,n)=>Object.fromEntries(Object.entries(p.values).map(([key,v])=>[key,v*n]));
export function officialDrink(code) {
  const p=byCode.get(code);
  if(!p)return;
  // grams is the legacy numeric portion field. basisUnit controls display and arithmetic.
  return {name:p.title+' '+p.values.protein+' g · '+p.size+' ml',barcode:code,basisUnit:'ml',
    ml:p.size,grams:p.size,checkProduct:true,values:scaled(p,100/p.size),published:Object.keys(p.values),
    url:meiji+code+'.html',source:officialSource(p),note:'One bottle · check volume',fetchedAt:Date.now()};
}
export function published(item,context=''){
  const name=compact([item.name,item.barcode,item.note,context].join(' '));
  if(/\bsoy\b|vegan|oat milk|豆乳|植物性|powder|パウダー|ジュニア|junior|shape.?beauty|whey|dairy.free/.test(name))return item;
  const codes=new Set([...name.matchAll(/(?<!\d)\d{8,}(?!\d)/g)].map(m=>m[0]));
  if(item.barcode)try{codes.add(gtin(item.barcode))}catch{return item}
  if(codes.size>1||codes.size&&!byCode.has([...codes][0]))return item;
  if(!codes.size&&!/\b[sz]avas\b|ザバス/.test(name))return item;
  const flavors=new Set(products.filter(p=>p.flavor.test(name)).map(p=>p.title));
  if(flavors.size>1||!flavors.size&&!codes.size)return item;
  const sizes=new Set([...name.matchAll(/(?<![\d.])(\d+)\s*ml\b/g)].map(m=>+m[1]));
  const candidates=[];
  for(const p of products){
    if(codes.size&&!codes.has(p.code)||flavors.size&&!flavors.has(p.title))continue;
    if(!codes.size&&!sizes.has(p.size)||sizes.size&&!sizes.has(p.size)&&!item.ml)continue;
    // An explicit count + volume in the portion can survive a missing count
    // in the structured response. Never treat the estimated mass as volume.
    const single=item.providerEstimate && item.servings==null && sizes.size===1 &&
      /^(?:1|one) (?:full )?(?:bottle|carton)\s*\(?\d+\s*ml\)?$/.test(compact(item.note).trim());
    const g=item.grams, servings=item.ml>0?item.ml/p.size:item.servings??(single?1:undefined);
    if(!g||!(servings>0)||!Number.isFinite(servings))continue;
    const values=scaled(p,100*servings/g);
    const known=macro.filter(k=>Number.isFinite(item.values[k]));
    const conflicts=known.filter(k=>Math.abs(item.values[k]-values[k])>Math.max(k==='kcal'?3:.55,values[k]*.09));
    // A model may infer energy from a wrong carbohydrate guess. Require
    // named brand, line, flavour, one pack size, matching protein and fat,
    // plus plausible energy before using the Japanese manufacturer's label.
    // Never relax the conflict check for an actual label or manual observation.
    const modelOnly=item.providerEstimate===true&&!item.confirmed&&!item.noAutoMatch&&
      !['typed','manual','scanned','printed','confirmedKeys','published'].some(k=>item[k]===true||item[k]?.length);
    const carton=modelOnly&&sizes.size===1&&sizes.has(p.size)&&flavors.size===1&&
      /meiji|明治/.test(name)&&/milk protein|ミルクプロテイン/.test(name)&&
      known.length===4&&conflicts.includes('carbs')&&conflicts.every(k=>k==='carbs'||k==='kcal')&&
      !/\b(?:us|usa|uk|canada|europe|korea|australia)\b/.test(name)&&
      Math.abs(item.values.protein-values.protein)*g/100<=.5*servings&&
      Math.abs(item.values.kcal-values.kcal)<=values.kcal*.12&&item.values.fat===0;
    if(known.length<2||conflicts.length&&!carton)continue;
    if(carton||!badPanel({...values,...item.values}))candidates.push({p,values,servings,carton});
  }
  if(candidates.length!==1)return item;
  const [{p,values,servings,carton}]=candidates;
  const add=Object.keys(values).filter(k=>item.values[k]==null);
  // Promote an explicitly model-only inference to the single compatible
  // manufacturer record. Never overwrite an independent measurement. Preserve
  // measured totals under the new volume denominator, including a measured zero.
  if(item.providerEstimate===true && !item.confirmed && !item.published && !item.noAutoMatch){
    const selected=officialDrink(p.code);
    const volume=item.ml>0?item.ml:p.size*servings;
    if(!(volume>0&&volume<=20000))return item;
    const keep=new Set(['typed','manual','scanned','printed','confirmedKeys'].flatMap(k=>Array.isArray(item[k])?item[k]:[]));
    if(['typed','manual','scanned','printed'].some(k=>item[k]===true))return item;
    for(const key of keep){
      if(Number.isFinite(item.values[key]))selected.values[key]=item.values[key]*item.grams/volume;
      else delete selected.values[key];
    }
    if(badPanel(selected.values))return item;
    const {low,high,servings:count,providerEstimate,...saved}=item;
    selected.published=selected.published.filter(k=>!keep.has(k));
    return {...saved,...selected,name:item.name,ml:volume,grams:volume,
      note:volume+' ml · '+p.size+' ml per bottle',checkProduct:!!carton||!count&&!item.ml,
      source:keep.size?[item.source,selected.source].filter(Boolean).join(' · '):selected.source};
  }
  if(!add.length)return item;
  return {...item,values:{...values,...item.values},published:add,source:[item.source,officialSource(p)].filter(Boolean).join(' · '),url:meiji+p.code+'.html'};
}
export function panel(text,item){
  const {grams,ml,values,ambiguous}=panelInfo(text);
  if(ambiguous||!Object.keys(values).length)return;
  let basis=grams[0];
  if(ml.length){
    const volumes=new Set([...compact(item.note).matchAll(/(\d+(?:\.\d+)?)\s*ml\b/g)].map(m=>+m[1]));
    const volume=item.ml??(volumes.size===1?[...volumes][0]:null);
    if(!(volume>0&&item.grams>0))return;
    basis=ml[0]*item.grams/volume;
  }else if(item.basisUnit==='ml')return;
  if(!basis)return;
  const per100=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v*100/basis]));
  if(!badPanel(per100))return per100;
}
const terms=s=>new Set(compact(s).match(/[a-z]{3,}|[ァ-ヿー]{2,}|[一-龯]{2,}/gu)?.filter(t=>!['and','the','with','pack','one','mini','per','calories','total','fat','food','nutrition','label','protein','carbs','serving','ingredients','sugar','sodium','calcium','energy','size'].includes(t))||[]);
function uniqueOwner(items,text){
  const keys=terms(text),scores=items.map(x=>[...terms(x.name)].filter(t=>keys.has(t)).length);
  const top=Math.max(...scores);
  return top && scores.filter(n=>n===top).length===1?scores.indexOf(top):-1;
}
// A raw IU, RE or folate figure copied into a model mass field cannot
// establish µg, RAE or DFE. Never discard an independently verified value.
// This only runs for the uniquely linked product with agreeing macros.
function checkUnitEvidence(x,text,read){
  const line=text.normalize('NFKC').toLowerCase().replace(/μ/g,'u');
  const fields=[
    ['d',/(?:vitamin[ae]?|vit\.?|ビタミン) *d[23]? *[:=]? *\d+(?:[.,]\d+)? *i\.?u\.?(?![a-z])/u],
    ['e',/(?:vitamin[ae]?|vit\.?|ビタミン) *e *[:=]? *\d+(?:[.,]\d+)? *i\.?u\.?(?![a-z])/u],
    ['a',/(?:vitamin[ae]?|vit\.?|ビタミン) *a *[:=]? *\d+(?:[.,]\d+)? *(?:i\.?u\.?|ug|mcg)(?![a-z]| *rae)/u],
    ['b9',/(?:folate|folic acid|folati|acido folico|葉酸) *[:=]? *\d+(?:[.,]\d+)? *(?:ug|mcg)(?![a-z]| *dfe)/u]
  ];
  for(const [k,pattern] of fields){
    if(read[k]!=null||x.values[k]==null||!pattern.test(line)||
      ['published','manual','typed','scanned','printed','confirmedKeys','calculated'].some(key=>x[key]===true||x[key]?.includes?.(k)))continue;
    delete x.values[k];
    x.unquantified=[...new Set([...(x.unquantified||[]),k])];
  }
}
// Attach evidence to an item only when its identity or nutrition uniquely
// links it to that panel. Never share a dinner-level ingredient list.
export function associate(items,description,photos,panels,compatible,correction){
  const contexts=items.map(()=>[]), owners=photos.map(()=>[]), invalid=new Set();
  for(const [i,item] of items.entries()){
    const m=item.note?.match(/\[(?:photos?\s*)?(\d+(?:\s*[, +]\s*\d+)*)\]/i);
    if(m&&photos.length){
      const ids=new Set(m[1].match(/\d+/g).map(Number));
      if([...ids].some(n=>!owners[n-1]))invalid.add(i);
      else for(const n of ids)owners[n-1].push(i);
      item.note=item.note.replace(m[0],'').trim();
    }
  }
  // Keep line-wrapped nutrient labels with their heading, ignoring lines
  // with several product owners rather than applying one panel to a meal.
  const chunks=[];
  if(items.length===1)chunks.push(description);
  else for(const line of description.split(/\n|;|\s+\+\s+/)){
    if(!line.trim())continue;
    if(uniqueOwner(items,line)<0&&chunks.length&&/^\s*(?:per |serving size|calories|ingredients?|nutrition|原材料|栄養|1袋|1本)|^[^\d]{1,26}\s+\d+(?:[.,]\d+)?\s*(?:m?g|μg|kcal)\b/i.test(line))chunks[chunks.length-1]+='\n'+line;
    else chunks.push(line);
  }
  for(const line of chunks){
    if(!line)continue;
    const i=items.length===1?0:uniqueOwner(items,line);
    if(i<0)continue;
    const x=items[i], typed=panel(line,x);
    if(items.length>1&&typed&&!compatible(x.values,typed))continue;
    contexts[i].push(line);
    if(typed&&!correction&&!x.code&&!x.match&&!badPanel({...x.values,...typed})){
      Object.assign(x.values,typed);
      x.typed=Object.keys(typed);
      x.source=[x.source,'Typed panel'].filter(Boolean).join(' · ');
    }
  }
  const linked=items.map(()=>[]), proposals=items.map(()=>new Map());
  for(const [j,ids] of owners.entries()){
    const text=String(panels[j]||'').slice(0,4000);
    const eligible=items.map((x,i)=>({x,i,read:panel(text,x)})).filter(({x,read})=>read&&compatible(x.values,read));
    const named=uniqueOwner(items,text);
    const index=eligible.length===1?eligible[0].i:named;
    // An explicit photo assignment also applies to a single returned item.
    // Another unclaimed view can be a different purchase, even with similar macros.
    if(items.length===1&&owners.some(v=>v.includes(0))&&!ids.includes(0))continue;
    const owner=items.length===1?0:ids.length===1?ids[0]:index;
    if(owner<0||!items[owner]||ids.length>1&&!ids.includes(owner))continue;
    if(invalid.has(owner)||index!==-1&&index!==owner||named!==-1&&named!==owner)continue;
    const panelDetails=panelInfo(text);
    if(panelDetails.ambiguous)continue;
    if(panel(text,items[owner])&&!eligible.some(e=>e.i===owner))continue;
    linked[owner].push(j);
    const x=items[owner];
    if(text)contexts[owner].push(compact(text));
    const read=eligible.find(e=>e.i===owner)?.read;
    if(!read||x.code||x.match||correction||eligible.length>1&&named!==owner)continue;
    if(!['kcal','protein','carbs'].some(k=>read[k]>0&&x.values[k]>0))continue;

    checkUnitEvidence(x,text,read);
    const keys=Object.keys(read).filter(k=>x.values[k]==null);
    if(keys.length&&!badPanel({...read,...x.values})){
      for(const key of keys){
        const known=proposals[owner].get(key);
        if(!known)proposals[owner].set(key,{value:read[key],photos:[j+1],ne:panelDetails.niacinEquivalent});
        else if(key==='b3'&&known.ne!==panelDetails.niacinEquivalent)known.conflict=true;
        else if(Math.abs(known.value-read[key])>1e-6)known.conflict=true;
        else known.photos.push(j+1);
      }
    }
  }
  for(const [i,prop] of proposals.entries()){
    const item=items[i], entries=[...prop].filter(([,v])=>!v.conflict);
    const values={...item.values,...Object.fromEntries(entries.map(([key,p])=>[key,p.value]))};
    if(!entries.length||badPanel(values))continue;
    item.values=values;
    if(entries.some(([k])=>k==='b3'))item.niacinEquivalent=!!prop.get('b3').ne;
    item.scanned=[...new Set([...(item.scanned||[]),...entries.map(([k])=>k)])];
    item.panelPhotos={...item.panelPhotos,...Object.fromEntries(entries.map(([key,p])=>[key,p.photos]))};
  }
  return contexts.map((v,i)=>({text:v.join('\n'),views:linked[i].map(j=>photos[j])}));
}

// Resolve only complete manufacturer names and explicit carton sizes.
// A 200 ml strawberry carton has two formulations. Require protein strength.
export function namedDrink(text){
 const raw=String(text).normalize('NFKC').trim().toLowerCase().replace(/[.]$/,'');
 if(!/\bsavas\b|ザバス/.test(raw))return;
 const m=raw.match(/^(?:(one|two|half|a|1|2|3)\s*(?:(?:cartons?|bottles?) of |[x×]\s*)?)?(.+)$/);
 if(!m)return;
 const count=({one:1,two:2,half:.5,a:1})[m[1]]??Number(m[1]||1);
 // Preserve a Japanese flavour suffix when it distinguishes the plain
 // milk variant from the product line. A leading plus can be part of the
 // variant name. Additional food names still fail the exact comparison.
 const clean=m[2].replace(/ミルク風味/g,'plain milk').replace(/meiji|明治|savas|ザバス|milk protein|ミルクプロテイン|fat 0|脂肪0|風味|flavou?r|cartons?|bottles?|[()・]/g,' ').replace(/\s+/g,' ').trim().replace(/^[+]\s*(?=yellow vegetable\b)/,'');
 const sizes=[...clean.matchAll(/(200|430)\s*ml/g)];
 const protein=[...clean.matchAll(/(15|20|30)\s*g(?: protein)?/g)];
 if(sizes.length!==1||protein.length>1)return;
 const remaining=clean.replace(sizes[0][0],' ').replace(protein[0]?.[0]??'\u0000',' ').replace(/\s+/g,' ').trim();
 const choices=products.filter(p=>
   p.size===+sizes[0][1]&&(!protein.length||p.values.protein===+protein[0][1])&&
   (p.title.toLowerCase()==='savas '+remaining||new RegExp('^(?:'+p.flavor.source+')$','u').test(remaining)));
 if(choices.length!==1)return;
 const row=officialDrink(choices[0].code);
 row.grams=row.ml*=count;row.note=choices[0].size+' ml per bottle';
 return row;
}
