// Matvaretabellen 2026. Norwegian Food Safety Authority, CC BY 4.0.
// See norway-sources.txt for the edition, nutrient bases and transformations.
import table from './norway-data.js?v=18';
const {rows,metrics,methods}=table;
export const norwayCount=Object.keys(rows).length;
const referenceOnly=new Set(['no08264','no08008','no08030','no12117','no10137','no10136','no10135','no12115','no12114']);
const names=new Map(),specific=new Map(),searchable=new Map();
const aliases={
 no01307:['raspberry Skyr','Skyr raspberry','bringebærskyr','Skyr med bringebær'],
 no01306:['banana Skyr','Skyr banana','bananskyr','Skyr med banan'],
 no01233:['flavoured Skyr with sweetener','flavored Skyr with sweetener','artificially sweetened flavoured Skyr'],
 no01117:['Snøfrisk cream cheese','Snøfrisk naturell','Snøfrisk goat cream cheese'],
 no01260:['Snøfrisk chanterelle cream cheese','Snøfrisk kantarell'],
 no01257:['Snøfrisk dill cream cheese','Snøfrisk dill'],
 no01258:['Snøfrisk red onion and thyme cream cheese','Snøfrisk rødløk og timian'],
 no01269:['Norwegian Philadelphia cream cheese','Philadelphia kremost'],
 no01271:['Norwegian Philadelphia light cream cheese','Philadelphia lett kremost'],
 no01150:['plain cream cheese Norway','Norwegian plain cream cheese'],
 no01036:['Kesam 1%','Kesam 1% fat','Kesam 1% fett'],
 no01226:['Kesam 7%','Kesam 7% fat','Kesam 7% fett'],
};
function id(raw){
 const t=typeof raw==='string'?raw.normalize('NFKC').trim().toLowerCase():'';
 const m=/^(?:no|norway|matvaretabellen)\s*(\d{2})[.]?(\d{3})$/.exec(t);
 return m?'no'+m[1]+m[2]:undefined;
}
// Keep percentages and digits. An exact key may be used only if the entire
// normalized name identifies a single food in both languages combined.
function words(s){
 return s.normalize('NFKC').toLowerCase().replace(/(\d),(?=\d)/g,'$1.').replace(/\s*%/g,'%')
  .replace(/[\s,;()_–—-]+/gu,' ').trim();
}
const fold=s=>s.replace(/ø/g,'o').replace(/æ/g,'ae').replace(/å/g,'a').normalize('NFD').replace(/\p{M}/gu,'');
function add(bucket,name,code){
 if(!bucket.has(name))bucket.set(name,code);
 else if(bucket.get(name)!==code)bucket.set(name,null);
}
for(const [code,[en,nb]] of Object.entries(rows)){
 const labels=[en,nb,...(aliases[code]||[])].map(words);
 searchable.set(code,[...new Set(labels.map(fold))]);
 if(referenceOnly.has(code))continue;
 for(const t of labels)add(names,t,code);
 for(const t of labels.slice(2))add(specific,t,code);
}
function decode(code,detail=false){
 const row=rows[code];
 if(!row)return;
 const [name,native,slug,measurements,references]=row;
 const fields=measurements.split(','),refs=references.split(',');
 const values={},estimated=[],calculated=[],upperBounds=[],sources=[];
 for(let i=0;i<metrics.length;i++){
  if(!refs[i])continue;
  const [label,unit,field,k]=metrics[i];
  const [sourceId,description,kind]=methods[Number(refs[i])];
  const n=fields[i]===''?undefined:Number(fields[i]);
  if(detail)sources.push({field,label,unit,sourceId,description,kind,...(n===undefined?{}:{amount:n})});
  if(!k)continue;
  if(kind==='bound'){upperBounds.push(k);continue}
  if(!Number.isFinite(n))continue;
  values[k]=k==='epa'||k==='dha'?Math.round(n*1e9)/1e6:n;
  if(kind==='estimate'||k==='e')estimated.push(k);
  if(kind==='calculation')calculated.push(k);
 }
 // Published lipid subfractions exceed total fat in two specific records.
 // Preserve the raw source facts in norwayDetails only, never renormalise them.
 const conflicts=code==='no05398'?['sat','mono','poly','la','ala']:
   code==='no13066'?['fat','sat','mono','poly','la','ala','epa','dha']:[];
 for(const k of conflicts)delete values[k];
 const raw=code.slice(2,4)+'.'+code.slice(4);
 const source='Matvaretabellen 2026 · Norwegian Food Safety Authority · '+raw+' · Available carbs, excluding fibre'+('e'in values?' · E as α-TE':'');
 return {code,name,native,grams:100,source,url:'https://www.matvaretabellen.no/en/'+slug,values,
  niacinEquivalent:Number.isFinite(values.b3),estimated:estimated.filter(k=>k in values),
  calculated:calculated.filter(k=>k in values),upperBounds,
  ...(conflicts.length?{conflicts,note:'Conflicting fat figures withheld. Check the label.'}:{}),
  ...(referenceOnly.has(code)?{referenceOnly:true,noAutoMatch:true,note:'Supplement reference per 100 g. Check the actual label and dose.'}:{}),
  ...(detail?{sources}:{})};
}
export function norwayFood(code){return decode(id(code))}
export function norwayDetails(code){return decode(id(code),true)}
export function norwayMatch(text,specificOnly=false){
 if(typeof text!=='string'||text.length>300)return;
 const code=id(text)||((specificOnly?specific:names).get(words(text)));
 if(!code||referenceOnly.has(code)||specificOnly&&!id(text)&&names.get(words(text))!==code)return;
 return decode(code);
}
export function norwaySearch(text,limit=20){
 if(typeof text!=='string'||text.length>300||!Number.isFinite(limit)||limit<1)return [];
 const q=fold(words(text));if(!q)return [];
 const byCode=norwayFood(text);
 if(byCode)return byCode.referenceOnly?[]:[byCode];
 const tokens=q.split(' '),ranking=[];
 for(const [code,labels] of searchable){
  if(referenceOnly.has(code))continue;
  let best=Infinity;
  for(const s of labels){
   if(s===q){best=0;break}
   const parts=s.split(' ');
   if(!tokens.every(t=>parts.some(p=>p===t||t.length>=3&&p.startsWith(t))))continue;
   const complete=tokens.every(t=>parts.includes(t));
   best=Math.min(best,(complete?1:3)+(s.startsWith(q+' ')?0:.6)+s.length/1000);
  }
  if(Number.isFinite(best))ranking.push([best,code]);
 }
 return ranking.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])).slice(0,Math.min(60,Math.floor(limit))).map(([,code])=>decode(code));
}
