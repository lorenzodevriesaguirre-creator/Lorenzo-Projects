// Accept explicit quantities, never a % daily value or IU as mg. Keep unknowns absent.
const fields={
  fat:['g','total fat|脂質|^fat|(?<=, )fat'],protein:['g','protein|たんぱく質|タンパク質'],
  carbs:['g','(?:total )?carbohydrates?|炭水化物'],fiber:['g','(?:dietary )?fib(?:er|re)|食物繊維'],
  sat:['g','saturated fat|(?:of which )?saturates|飽和脂肪酸'],mono:['g','monounsaturated fat'],poly:['g','polyunsaturated fat'],
  trans:['g','trans fat|トランス脂肪酸'],sugar:['g','(?:total )?sugars?|糖類'],added:['g','added sugars?'],
  cholesterol:['mg','cholesterol|コレステロール'],caffeine:['mg','caffeine|カフェイン'],
  na:['mg','sodium|ナトリウム'],ca:['mg','calcium|カルシウム'],mg:['mg','magnesium|マグネシウム'],
  fe:['mg','iron|鉄分?'],potassium:['mg','potassium|カリウム'],p:['mg','phosphorus|(?<!コ)リン'],
  zn:['mg','zinc|亜鉛'],cu:['mg','copper|銅'],mn:['mg','manganese|マンガン'],se:['ug','selenium|セレン'],
  iodine:['ug','iodine|ヨウ素'],cr:['ug','chromium|クロム'],mo:['ug','molybdenum|モリブデン'],
  b1:['mg','thiamin[e]?|ビタミンB1'],b2:['mg','riboflavin|ビタミンB2'],b3:['mg','niacin|ナイアシン'],
  b5:['mg','pantothenic acid|パントテン酸'],b7:['ug','biotin|ビオチン'],choline:['mg','choline'],
  dha:['mg','DHA'],epa:['mg','EPA']
};
for(const [key,unit] of Object.entries({a:'ug',c:'mg',d:'ug',e:'mg',k:'ug',b1:'mg',b2:'mg',b3:'mg',b5:'mg',b6:'mg',b7:'ug',b12:'ug'}))
  fields[key]=[unit, (fields[key]?fields[key][1]+'|':'')+(key.startsWith('b')?key+'|':'')+'(?:vitamin|vit[.]?|ビタミン) *'+key];
const normalize=text=>text.normalize('NFKC')
  .replace(/([ぁ-んァ-ヶ一-龯ー])[ \t]+(?=[ぁ-んァ-ヶ一-龯ー])/gu,'$1')
  .replace(/1[ \t]+(?=袋|食|個|包装)/g,'1')
  .replace(/([0-9])[ \t]*m[ \t]+g\b/gi,'$1mg');
export function parseLabel(text) {
  const line=normalize(text).replace(/μg|mcg/gi,'ug').replace(/(\d),(\d{3})\b/g,'$1$2').replace(/(\d),(\d)/g,'$1.$2');
  const values={},factor={g:1,mg:1000,ug:1000000};
  for(const [key,[unit,names]] of Object.entries(fields)){
    const source=key==='sugar'?line.replace(/added[ \t]+sugars?/gi,''):line;
    const matches=[...source.matchAll(new RegExp('(?:^|[^a-z])(?:'+names+')[ \\t:]*([0-9]+(?:[.][0-9]+)?) *([um]?g)(?![a-z])','gim'))];
    if(matches.length!==1)continue;
    const m=matches[0];
    const amount=+m[1]*factor[unit]/factor[m[2].toLowerCase()];
    if(Number.isFinite(amount))values[key]=+amount.toFixed(6);
  }
  const unique=regex=>{const found=[...line.matchAll(regex)];return found.length===1?+found[0][1]:null};
  const energy=unique(/([\d.]+)\s*kcal\b/gi)??unique(/\bcalories[ :]+(\d+(?:\.\d+)?)\b(?!\s*%)/gi);
  if(Number.isFinite(energy))values.kcal=energy;
  const salt=unique(/(?:食塩相当量|\bsalt)\s*:?\s*([\d.]+)\s*g/gi);
  if(Number.isFinite(salt)&&values.na==null)values.na=Math.round(salt*1000/2.54);
  const added=unique(/includes\s+([\d.]+)\s*g\s+added sugars?/gi);
  if(Number.isFinite(added))values.added=added;
  const folate=unique(/folate[ :]*([\d.]+)\s*ug\s*DFE/gi);
  if(Number.isFinite(folate))values.b9=folate;
  return values;
}
export function bases(text){
  return [...new Set([...normalize(text).matchAll(/(?:\bper\b|serving size|serv[.] size|1食分?|1袋|1包装|1個)(?:[ \t:_]*(?:\d+ +[a-z]+s?)?[^\d\n]{0,8})(\d+(?:[.,]\d+)?)\s*g\b|(\d+(?:[.,]\d+)?)\s*g(?:当たり|あたり)/gi)].map(m=>Number((m[1]||m[2]).replace(',','.'))))];
}
export function labelledGrams(text){
  const all=bases(text);
  return all.length===1 && all[0]>0 && all[0]<=20000 ? all[0]:null;
}
export function badPanel(v){
  if(Object.values(v).some(x=>!Number.isFinite(x)||x<0))return true;
  const mass=keys=>keys.reduce((n,k)=>n+(v[k]||0),0);
  if(v.kcal>950 || mass(['protein','fat','carbs','water'])>106)return true;
  if(v.fat!=null && mass(['sat','mono','poly','trans'])>v.fat+1.5)return true;
  if(v.sugar>v.carbs+1 || v.added>v.sugar+1)return true;
  return Object.entries(v).some(([k,n])=> n > (k==='kcal'?950:
      ['protein','fat','carbs','water','fiber','sugar','added','sat','mono','poly','trans','la','ala','his','ile','leu','lys','met','phe','thr','trp','val'].includes(k)?100:
      ['a','d','k','b7','b9','b12','se','iodine','cr','mo','retinol','folic'].includes(k)?1e8:1e5));
}
export function gtin(raw){
  const s=raw.normalize('NFKC').replace(/[\s-]/g,'');
  if(!/^(?:\d{8}|\d{12,14})$/.test(s)||/^0+$/.test(s)||[...s].reverse().reduce((n,d,i)=>n+Number(d)*(i%2?3:1),0)%10)throw Error('Enter a valid product number. Check the last digit.');
  return s;
}
