// Independent OCR check for a single associated nutrition panel. Every
// recovered quantity is printed explicitly and remains a reviewable estimate.
import {panelFromText} from './product-proof.js?v=21n';
import {badPanel} from './label.js?v=21u';
import {nutrients} from './references.js?v=21n';

const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[μµ]/g,'u')
 .replace(/\bmcg\b/g,'ug').replace(/[ \t]+/g,' ').trim();
const rows=s=>norm(s).split(/[\n\r]+/).map(r=>r.trim()).filter(Boolean);
const near=(a,b,t=.001)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t+1e-6;
const core=['kcal','fat','protein','carbs','na'];
const protectedFields=['manual','typed','scanned','printed','upperBounds','traces','calculated','published','confirmedKeys','unquantified','panelMinerals'];
const protectedKey=(item,k)=>item.values[k]!=null||protectedFields.some(field=>item[field]===true||item[field]?.includes?.(k));
const heading=/^nutrition (facts|information)\b/;
const fixedLabels={
 'calories':'kcal','total fat':'fat','fat, total':'fat','protein':'protein','total carbohydrate':'carbs','total carbohydrates':'carbs','carbohydrate':'carbs','sodium':'na',
 'total sugars':'sugar','dietary fiber':'fiber','includes':'added',
 'iron':'fe','calcium':'ca','potassium':'potassium','magnesium':'mg','zinc':'zn','phosphorus':'p','selenium':'se','iodine':'iodine','copper':'cu','manganese':'mn',
 'vitamin a':'a','vitamin k':'k','vitamin e':'e','folate':'b9','choline':'choline',
 'molybdenum':'mo','chromium':'cr','vitamin d':'d','vitamin d3':'d','vitamin c':'c','vitamin b1':'b1','vitamin b2':'b2','vitamin b6':'b6','vitamin b12':'b12',
 'thiamin':'b1','thiamine':'b1','riboflavin':'b2','biotin':'b7','pantothenic acid':'b5','niacin':'b3'
};
const fieldNames=new RegExp('^('+Object.keys(fixedLabels).sort((a,b)=>b.length-a.length).join('|')+')(?=[: (0-9<≤]|$)');
const gramKeys=['carbs','fat','protein','sugar','added','fiber'];
const number='(0|[1-9]\\d{0,4})(\\.\\d{1,4})?';
const amount=new RegExp('^'+number+'\\s*(mg|mcg|ug|g|kcal)\\b');
const percentage=/^\(?\s*(\d{1,3}(?:\.\d+)?)\s*%\s*\)?[*†‡]*/;
function readAmount(s,k){
 const hit=amount.exec(s);
 if(!hit)return;
 const unit=hit[3]==='mcg'?'ug':hit[3];
 const target=k==='kcal'?'kcal':gramKeys.includes(k)?'g':nutrients[k]?.[1]==='µg'?'ug':'mg';
 if(unit!==target)return;
 const value=Number(hit[1]+(hit[2]||''));
 return {value,step:hit[2]?10**(1-hit[2].length):1,rest:s.slice(hit[0].length).trim()};
}
function measurements(body){
 const map=new Map();
 for(let i=0;i<body.length;i++){
  const match=fieldNames.exec(body[i]);
  if(!match)continue;
  const k=fixedLabels[match[1]];
  let text=body[i].slice(match[1].length).trim().replace(/^:\s*/,'');
  if(k==='kcal'&&!text)text=body[i+1]||'';
  // Never select one of two competing rows, even when only one is legible.
  map.set(k,map.has(k)?null:{text,next:body[i+1]||''});
 }
 return map;
}
// %DV can veto a likely missing decimal. A percentage never supplies a
// nutrient quantity. Market reference values and rounding rules differ.
function plausible(k,n,pct){
 const reference=nutrients[k]?.[2];
 if(!reference||n<0||n>reference*3)return false;
 if(pct==null)return true;
 const ratio=100*n/reference;
 return ratio<=pct*3+4&&pct<=ratio*3+4;
}
function usAmount(rec,k){
 if(!rec)return;
 let {text,next}=rec;
 if(k==='kcal'&&/^\d{1,3}$/.test(text))text+=' kcal';
 // Only explicit equivalent units are comparable to the diary. Do not
 // turn a generic IU, RE, µg folic acid or %DV into a diary amount.
 if(k==='a'||k==='b9'){
   const form=k==='a'?'rae':'dfe';
   const m=/^(\d{1,4}(?:\.\d{1,3})?)\s*ug\s+(rae|dfe)\b(.*)$/.exec(text);
   if(!m||m[2]!==form)return;
   const tail=m[3].trim();
   const rest=k==='b9'?tail.replace(/^\(\d+(?:\.\d+)?\s*ug folic acid\)\s*/,''):tail;
   const pct=percentage.exec(rest);
   if(rest&&(!pct||pct[0]!==rest))return;
   return plausible(k,+m[1],pct?+pct[1]:null)?+m[1]:undefined;
 }
 const z=readAmount(text,k);
 if(!z)return;
 let tail=z.rest;
 if(k==='added'){
  if(!/^added sugars?\b/.test(tail))return;
  tail=tail.replace(/^added sugars?\b/,'').trim();
 }
 const pct=percentage.exec(tail||next);
 if(tail&&(!pct||pct[0].length!==tail.length))return;
 if(!core.includes(k)&&!gramKeys.includes(k)&&!plausible(k,z.value,pct?+pct[1]:null))return;
 return z.value;
}
function usPortion(lines,item,n,unit,others){
 const pos=lines.findIndex(x=>/^serving size\b/.test(x));
 if(pos<0)return false;
 const inline=lines[pos].replace(/^serving size\s*:?\s*/,'');
 const candidates=inline?[inline]:[lines[pos-1],lines[pos+1]].filter(Boolean);
 const portions=candidates.filter(line=>/\d/.test(line)&&!/\bservings? per (?:pack|container)/.test(line));
 if(portions.length!==1)return false;
 const portion=portions[0];
 if(/(?:\b(?:about|approx|or|to|per)\b|[~<>±–-])/.test(portion))return false;
 const sizes=[...portion.matchAll(/(?:^|[ (])(\d+(?:\.\d+)?)\s*(ml|g)\b/g)];
 const count=norm(item.note).match(/^(?:one|1) ([a-z]+)$/);
 if(count&&/^\d+\s+[a-z]+/.test(portion)&&!portion.startsWith('1 '+count[1]+' '))return false;
 if(sizes.length)return sizes.length===1&&near(+sizes[0][1],n)&&sizes[0][2]===unit;
 // A damaged final "g" can resemble 9. Only a matching *counted*
 // serving, front weight and all five independent totals qualify. No mass
 // is reconstructed from the damaged text or written back to the item.
 const fronts=others.flatMap(lines=>lines.flatMap(r=>[...r.matchAll(/\((\d+(?:\.\d+)?)\s*g\) ([a-z]+)s\b/g)]));
 return unit==='g'&&n>=10&&Number.isInteger(n)&&count&&item.servings===1&&item.low===n&&item.high===n&&
  /^(?:bar|packet|bag|biscuit|cookie|piece|pouch|cup|slice|container)$/.test(count[1])&&
  portion==='1 '+count[1]+' ('+n+'9)'&&fronts.length===1&&
  near(+fronts[0][1],n)&&fronts[0][2]===count[1];
}
function us(lines,item,n,unit,others){
 if(!lines.some(x=>/^(?:amount )?per serving\b/.test(x))||
    !lines.some(x=>/^%\s*daily value\b/.test(x))||
    lines.some(x=>/per (?:100|pack(?:age)?\b)|servings? per package\s*(?:and|\/)/.test(x))||
    !usPortion(lines,item,n,unit,others))return;
 const data=measurements(lines);
 if(!core.every(k=>near(usAmount(data.get(k),k),item.values[k]*n/100)))return;
 const result={};
 for(const [k,rec] of data){
  if(core.includes(k))continue;
  const v=usAmount(rec,k);
  if(v!=null)result[k]=v;
 }
 if(result.sugar!=null&&(result.sugar>item.values.carbs*n/100||
     item.values.sugar!=null&&!near(item.values.sugar*n/100,result.sugar)))delete result.sugar;
 if(result.sugar==null||result.added>result.sugar||item.values.sugar==null&&protectedKey(item,'sugar'))delete result.added;
 if(result.fiber>item.values.carbs*n/100)delete result.fiber;
 return result;
}
// A first and a per-100 column must independently spell out both
// amounts and units. Never supply lost decimal places or missing digits.
function pair(rec,k,n){
 if(!rec||['kcal','added','sugar','fiber'].includes(k))return;
 const text=rec.text.replace(/^\(vitamin (b\d+)\)\s*/, (all,b)=>b===k?'':all);
 const x=readAmount(text,k);
 if(!x)return;
 const pct=percentage.exec(x.rest);
 const y=readAmount(x.rest.slice(pct?.[0].length||0).trim(),k);
 if(!y)return;
 // Some packages place a separate marketing column to the right.
 // A third value, a range or a preparation qualifier is ambiguous.
 const tail=y.rest.replace(/^b\d+[,b&\d ]+$/,'');
 if(tail&&(!/^[a-z][a-z &’']{0,46}$/.test(tail)||/\b(?:less|with|more|under|over|or|per|from|approximately|about)\b/.test(tail)))return;
 if(!near(x.value,y.value*n/100,(x.step+y.step*n/100)/2))return;
 if(!core.includes(k)&&!plausible(k,x.value,pct?+pct[1]:null))return;
 return x.value;
}
function australia(lines,item,n,unit){
 const serving=lines.find(x=>/^serving size\b/.test(x))?.match(/^serving size\s*:?\s*(\d+(?:\.\d+)?)\s*(g|ml)\b(?:\s*\((\d+ [a-z]+)\))?(?:\s+servings? [a-z]+ (?:pack|package|container)\s*:?\s*\d+)?$/);
 if(!serving||!near(+serving[1],n)||serving[2]!==unit||n===100)return;
 const note=norm(item.note);
 const counted=serving[3]&&(note===serving[3]||note==='1 serving ('+serving[3]+')')&&
  item.servings===1&&item.low===n&&item.high===n;
 if(serving[3]&&!counted&&/\d+ [a-z]+\)/.test(note))return;
 const headers=lines.filter(x=>/\bper (?:serve|serving)\b/.test(x));
 if(headers.length!==1)return;
 const h=headers[0].match(/^(?:quantity |average quantity )?per serv(?:e|ing) (?:quantity |average quantity )?per (100\s*(?:g|ml)|1009)$/);
 if(!h)return;
 const damaged=h[1]==='1009';
 if(damaged?(unit!=='g'||!counted):h[1].replace(' ','')!=='100'+unit)return;
 const data=measurements(lines.slice(lines.indexOf(headers[0])+1));
 if(!near(pair(data.get('na'),'na',n),item.values.na*n/100)||!(item.values.na>0))return;
 let corroboration=0;
 for(const k of ['fat','protein','carbs']){
  const x=pair(data.get(k),k,n);
  if(x==null)continue;
  if(!near(x,item.values[k]*n/100))return;
  corroboration++;
 }
 const result={};
 for(const [k,rec]of data){
  if(core.includes(k))continue;
  const v=pair(rec,k,n);
  if(v!=null)result[k]=v;
 }
 if((damaged||!corroboration)&&(!counted||Object.keys(result).length<2))return;
 return result;
}
// Brazilian dual columns. The declared 100 g/ml value, same-unit portion,
// and %VD must corroborate each other. IN 75/2020 annex II for general
// foods is used only to validate a printed value, never to derive one.
const brText=s=>s.normalize('NFD').replace(/\p{M}/gu,'');
const brHeader=s=>/^informa(?:gc|c)ao nutricional$/.test(brText(s));
const brFields=new Map([
 ['calcio',['ca',1000]],['ferro',['fe',14]],['magnesio',['mg',420]],['vitamina c',['c',100]]
]);
function brazil(lines,item,n,unit){
 if(!Number.isInteger(n)||n===100||n>1000)return;
 const text=lines.map(brText);
 if(text.some(x=>/\b(?:preparad[oa]|consumo apos|reconstituid[ao]|infantil|criancas|suplemento|gestantes|diluido|adicao de leite)\b/.test(x)))return;
 const portions=text.filter(x=>/^porcao\b/.test(x));
 if(portions.length!==1||!new RegExp('^porcao\\s*:?\\s*'+n+'\\s*'+unit+'(?: \\([^()]{1,40}\\))?$').test(portions[0]))return;
 const heads=text.filter(x=>/%\s*vd\b/.test(x));
 if(heads.length!==1||!/^100\s*(?:ml|g)/.test(heads[0]))return;
 // A divider touching the l in ml may be read as a second l.
 const structure=new RegExp('^100\\s*'+unit+'(?:\\s*[|l]\\s*| )'+n+'\\s*'+unit+'\\s*\\|?\\s*%\\s*vd\\*?$');
 if(!structure.test(heads[0]))return;
 const start=text.indexOf(heads[0]);
 if(start<=text.indexOf(portions[0]))return;
 const number=/^(?:0|[1-9]\d{0,3})(?:[.,]\d{1,2})?$/;
 function cells(line){
   const columns=line.replace(/^[|\[]\s*/,'').replace(/\s*[|\]]$/,'').split(/\s*\|\s*/);
   if(!columns.every(x=>number.test(x)))return;
   return columns.map(x=>Number(x.replace(',','.')));
 }
 const fields=new Map(),duplicates=new Set();
 for(let j=start+1;j<text.length;j++){
   const hit=text[j].match(/^(valor energetico|calcio|ferro|magnesio|vitamina c)\s*\((kcal|mg)\)\s*(.*)$/);
   if(!hit)continue;
   const [,name,u,inline]=hit;
   if(fields.has(name))duplicates.add(name);
   fields.set(name,u===(name==='valor energetico'?'kcal':'mg')?cells(inline||text[j+1]||''):null);
 }
 const energy=fields.get('valor energetico');
 if(duplicates.has('valor energetico')||!energy||energy.length<2||energy.length>3||!(item.values.kcal>0)||
    !near(energy[0],item.values.kcal,.51)||!near(energy[1],item.values.kcal*n/100,.51))return;
 const out={};
 for(const [name,[k,reference]] of brFields){
   const row=fields.get(name);
   if(!row||duplicates.has(name)||row.length!==3)continue;
   const [basis,amount,pct]=row;
   if(!(basis>0&&amount>0&&pct>0&&pct<=100)||!near(basis*n/100,amount,.05)||
       !near(amount*100/reference,pct,.51))continue;
   out[k]=amount;
 }
 return out;
}

// On a paired front/back read we only trust one package declaration.
// The OCR and independent portion reading have to agree on the basis,
// all four macros and sodium. Scaling happens after this comparison.
function regionalPanel(panels,item,n,unit){
 const declaration=/(?:valori|informazioni|dichiarazione)\s+nutrizional[ei]\b|栄養成分(?:表示)?/iu;
 const which=panels.map((s,i)=>typeof s==='string'&&declaration.test(s)?i:-1).filter(i=>i>=0);
 if(!which.length)return;
 if(which.length!==1||panels.some(s=>s!=null&&(typeof s!=='string'||s.length>6500)))return false;
 const i=which[0],raw=panels[i].normalize('NFKC');
 if(panels.some((s,j)=>j!==i&&/(?:nutrition facts|supplement facts|serving size|エネルギー|食塩相当量|(?:\d+)\s*kcal|carboidrati|proteine\s+\d)/iu.test(s)))return false;
 if((raw.match(new RegExp(declaration,'giu'))||[]).length!==1||
   /(?:supplement facts|nutrition facts|nutrition information|調理後|調理時|牛乳を|栄養機能食品.*栄養成分.*栄養成分|ゆでた後|調製後|希釈後|溶かした|(?:per|a)\s+porzion[ei]\b|ricostituit[oa]|preparat[oa]\b|integrator[ei]\b|≦|未満|以上|以下|[<>≤≥~〜～]|[0-9]\s*[-–]\s*[0-9])/iu.test(raw))return false;
 const table=panelFromText(raw);
 if(!table||table.unit!==unit||table.manufacturerEstimate)return false;
 const {quantity,values}=table;
 if(quantity!==100&&!near(quantity,n))return false;
 if(!core.every(k=>near(values[k],item.values[k]*quantity/100,k==='na'?.51:.001)))return false;
 const result={};
 for(const [k,v]of Object.entries(values)){
   if(core.includes(k)||!Number.isFinite(v)||v<0)continue;
   const dv=nutrients[k]?.[2];
   if(!dv||v>dv*3)continue;
   if(Number.isFinite(item.values[k])&&!near(v,item.values[k]*quantity/100,.005))return false;
   if(['a','d','k','c','b1','b2','b3','b5','b6','b7','b12','ca','fe','zn','cu','mn','p','potassium','mg','se','cr','mo','iodine'].includes(k))
     result[k]=v*n/quantity;
 }
 return {i,result};
}
export function applyPanelMinerals(item,{panels=[]}={}){
 if(!item?.providerEstimate||!item.values||item.userWeight||item.match||item.code||item.barcode||
    item.confirmed||item.published?.length||item.published===true||item.basisUnit==='serving'||item.servings!=null&&item.servings!==1||
    !Array.isArray(panels)||!panels.length||panels.length>6||
    !/^(?:Label or values provided|AI estimate · label read twice|Package estimate)/.test(item.source||''))return item;
 const unit=item.basisUnit||'g',n=unit==='ml'?item.ml:item.grams;
 if(!['ml','g'].includes(unit)||!Number.isFinite(n)||n<1||n>2000||
    unit==='ml'&&!near(item.grams,n)||unit==='g'&&item.ml!=null||
    core.some(k=>item.upperBounds?.includes?.(k)||item.traces?.includes?.(k))||!core.every(k=>Number.isFinite(item.values[k])))return item;
 const regional=regionalPanel(panels,item,n,unit);
 if(regional===false)return item;
 if(regional)return keepReadings(item,n,regional.i,regional.result);
 const tables=[],others=[];
 for(const [i,text] of panels.entries()){
  if(!text)continue;
  if(typeof text!=='string'||text.length>6500)return item;
  const lines=rows(text);
  const headers=lines.filter(x=>heading.test(x)||brHeader(x));
  if(!headers.length){
   if(lines.some(x=>/^(?:serving size|supplement facts|total carbohydrate)\b/.test(x)))return item;
   others.push(lines);continue;
  }
  if(headers.length!==1)return item;
  const end=lines.findIndex((x,j)=>j>lines.indexOf(headers[0])&&/^(?:(?:ingredients|contains|allergens)\b|[*†]\s*(?:the )?%\s*daily value)/.test(x));
  const body=lines.slice(lines.indexOf(headers[0]),end>lines.indexOf(headers[0])?end:undefined);
  if(!brHeader(body[0])&&body.filter(x=>/^serving size\b/.test(x)).length!==1||
     body.some(x=>/\b(?:prepared|with milk|as consumed|per container and|per pack and|supplement facts|as cooked)\b/.test(x)))return item;
  tables.push({i,body});
 }
 if(tables.length!==1)return item;
 const [{i,body}]=tables;
 const result=(brHeader(body[0])?brazil:body[0].startsWith('nutrition facts')?us:australia)(body,item,n,unit,others);
 return keepReadings(item,n,i,result);
}
function keepReadings(item,n,i,result){
 if(!result)return item;
 const values={...item.values},keys=[],panelPhotos={...item.panelPhotos};
 for(const [k,v]of Object.entries(result)){
  if(protectedKey(item,k)||!Number.isFinite(v)||v<0)continue;
  values[k]=v*100/n;keys.push(k);panelPhotos[k]=[i+1];
 }
 if(!keys.length||badPanel(values))return item;
 const merge=k=>[...new Set([...(Array.isArray(item[k])?item[k]:[]),...keys])];
 return {...item,values,panelPhotos,panelMinerals:merge('panelMinerals'),scanned:merge('scanned'),estimated:merge('estimated'),
  checkProduct:true,source:item.source+' · OCR estimate'};
}
