// Product identities are deliberately narrower than categories. Never use
// a fortified competitor's profile as the basis for an unknown protein drink.
import {parseLabel,labelledGrams,badPanel} from './label.js?v=13';
const compact=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/([ぁ-ヿ一-龯ー])\s+(?=[ぁ-ヿ一-龯ー])/gu,'$1');
const macro=['kcal','protein','fat','carbs'];
const savas200={kcal:103,protein:15,carbs:10.8,fat:0,sugar:9.7,na:260/2.54,ca:476,b6:.65};
const meiji='https://www.meiji.co.jp/products/sports/';
const products=[
 ['4902705014541','SAVAS Cocoa',200,/ココア|cocoa/,savas200],
 ['4902705018099','SAVAS Banana',200,/バナナ|banana/,{...savas200}],
 ['4902705098633','SAVAS Cocoa',430,/ココア|cocoa/,{kcal:191,protein:30,carbs:18.1,fat:0,sugar:16.1,na:380/2.54,ca:964,b1:.55,b2:.9,b3:6.5,b6:.50}],
];
export function published(item,context=''){
  const name=compact([item.name,item.barcode,item.note,context].join(' '));
  if(/soy|vegan|oat milk|豆乳|植物性|powder|パウダー/.test(name))return item;
  for(const [code,title,size,flavor,profile] of products){
    if(!name.includes(code)){
      if(!/\b[sz]avas\b|ザバス/.test(name)||!flavor.test(name)||!new RegExp('(?:^|[^0-9])'+size+'\\s*ml').test(name))continue;
      if(/ココア|cocoa/.test(name)&&/バナナ|banana/.test(name))continue;
    }
    const g=item.grams, servings=item.servings>0?item.servings:g/size;
    // Anchor the ml conversion to the measured serving mass if given.
    if(!g||Math.abs(g/servings-size)>size*.07)continue;
    const values=Object.fromEntries(Object.entries(profile).map(([k,v])=>[k,v*100*servings/g]));
    const known=macro.filter(k=>item.values[k]!=null);
    if(known.length<2||known.some(k=>Math.abs(item.values[k]-values[k])>Math.max(k==='kcal'?3:.55,values[k]*.09)))continue;
    const add=Object.keys(values).filter(k=>item.values[k]==null);
    if(!add.length||badPanel({...values,...item.values}))return item;
    return {...item,values:{...values,...item.values},published:add,source:item.source+' · Meiji '+title+' '+size+' ml',url:meiji+code+'.html'};
  }
  return item;
}
export function panel(text,item){
  const t=compact(text);
  const ml=[...new Set(Array.from(t.matchAll(/(?:per\s*|1本\s*[(]?\s*|serving size\s*:?\s*)([0-9.]+)\s*ml|([0-9.]+)\s*ml\s*[)]?\s*(?:当たり|あたり)/g),m=>Number(m[1]||m[2])))];
  let basis=labelledGrams(t);
  if(ml.length){
    if(basis||ml.length!==1)return;
    const vol=item.ml||Number(compact(item.note).match(/(\d+(?:\.\d+)?)\s*ml/)?.[1]);
    if(!vol||Math.abs(item.grams/vol-1)>.12)return;
    basis=ml[0]*item.grams/vol;
  }
  if(!basis)return;
  const values=Object.fromEntries(Object.entries(parseLabel(t)).map(([k,v])=>[k,v*100/basis]));
  if(!badPanel(values)&&Object.keys(values).length)return values;
}
const terms=s=>new Set(compact(s).match(/[a-z]{3,}|[ァ-ヿー]{2,}|[一-龯]{2,}/gu)?.filter(t=>!['and','the','with','pack','one','mini','per','calories','total','fat','food'].includes(t))||[]);
function uniqueOwner(items,text){
  const keys=terms(text),scores=items.map(x=>[...terms(x.name)].filter(t=>keys.has(t)).length);
  const top=Math.max(...scores);
  return top && scores.filter(n=>n===top).length===1?scores.indexOf(top):-1;
}
// Attach evidence to an item only when its identity or nutrition uniquely
// links it to that panel. Never share a dinner-level ingredient list.
export function associate(items,description,photos,panels,compatible,correction){
  const contexts=items.map(()=>[]), owners=photos.map(()=>[]);
  for(const [i,item] of items.entries()){
    const m=item.note?.match(/\[(?:photos?\s*)?([1-6](?:\s*[, +]\s*[1-6])*)\]/i);
    if(m&&photos.length){
      for(const n of new Set(m[1].match(/\d/g)))if(owners[n-1])owners[n-1].push(i);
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
    if(typed&&!correction&&!x.code&&!badPanel({...x.values,...typed})){
      Object.assign(x.values,typed);
      x.typed=Object.keys(typed);
      x.source+=' · includes typed panel';
    }
  }
  const linked=items.map(()=>[]);
  for(const [j,ids] of owners.entries()){
    const text=String(panels[j]||'').slice(0,4000);
    const eligible=items.map((x,i)=>({x,i,read:panel(text,x)})).filter(({x,read})=>read&&compatible(x.values,read));
    const named=uniqueOwner(items,text);
    const index=eligible.length===1?eligible[0].i:named;
    const owner=items.length===1?0:ids.length===1?ids[0]:index;
    if(owner<0||!items[owner]||ids.length>1&&!ids.includes(owner))continue;
    if(index!==-1&&index!==owner)continue;
    linked[owner].push(j);
    const x=items[owner];
    if(text)contexts[owner].push(compact(text));
    const read=eligible.find(e=>e.i===owner)?.read;
    if(!read||x.code||x.match||correction||eligible.length>1&&named!==owner)continue;
    if(!['kcal','protein','carbs'].some(k=>read[k]>0&&x.values[k]>0))continue;
    if(named!==-1&&named!==owner&&ids.length!==1)continue;
    const keys=Object.keys(read).filter(k=>x.values[k]==null);
    if(keys.length&&!badPanel({...read,...x.values})){
      x.values={...read,...x.values}; x.scanned=[...x.scanned||[],...keys];
    }
  }
  return contexts.map((v,i)=>({text:v.join('\n'),views:linked[i].map(j=>photos[j])}));
}
