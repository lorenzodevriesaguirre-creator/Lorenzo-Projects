// Anses. 2025. Table de composition nutritionnelle des aliments Ciqual.
// https://doi.org/10.57745/RDMHWY · Licence Ouverte. Per 100 g edible food.
// The original source cells are kept separately from all app conversions.
import rows,{ciqualGrades,ciqualHeaders} from './ciqual-data.js?v=18';

const byCode = new Map(rows.map(row=>['fr'+row[6],row]));
export const ciqualCount = byCode.size;
const credit='Anses. 2025. Table de composition nutritionnelle des aliments Ciqual';
const download=id=>'https://ciqual.anses.fr/exports_excel/food_item_'+id+'_details.xlsx';
// EU label energy pairs with N × 6.25 protein. Ciqual also gives a distinct
// Jones pair. Direct sodium and vitamin totals take priority over constituents.
const columns = {
  kcal:10,water:13,protein:15,carbs:16,fat:17,sugar:18,fiber:26,
  sat:31,mono:32,poly:33,la:43,ala:44,epa:46,dha:47,cholesterol:48,
  ca:50,cu:52,fe:53,iodine:54,mg:55,mn:56,p:57,potassium:58,se:59,na:60,zn:61,
  retinol:63,d:65,e:69,c:72,b1:73,b2:74,b3:75,b5:76,b6:77,b9:78,b12:82
};
// No unseen qualifiers are stripped. Leave the default entries for common
// unqualified cheeses intact. French variants remain available in the library.
const names = {
  fr12110:['Comté','fromage de Comté','fromage Comté','コンテチーズ'],
  fr12105:['Beaufort','fromage de Beaufort','fromage Beaufort'],
  fr12020:['Brie','brie français','brie de France'],
  fr12021:['Brie de Meaux'],
  fr12001:['Camembert','camembert français','camembert de France'],
  fr12045:['Reblochon','reblochon français','reblochon de France'],
  fr12500:['Roquefort','roquefort français','roquefort de France'],
  fr12115:['Emmental','emmental français','emmenthal français','emmental de France','French Emmenthal'],
  fr12119:['Ossau-Iraty','Ossau Iraty'],
  fr12834:['Crottin de Chavignol'],
  fr12522:["Fourme d'Ambert"],
  fr12521:["Bleu d'Auvergne","fromage bleu d'Auvergne",'Auvergne blue cheese'],
};
const preserve=new Set(['fr12020','fr12001','fr12045','fr12500','fr12115']);
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase()
  .replace(/([a-z\u00c0-\u024f]+)/gu,s=>s.normalize('NFD').replace(/[\u0300-\u036f]/gu,''))
  .replace(/[’‘]/g,"'").replace(/[‐‑–-]/g,' ').replace(/\s+/g,' ').trim();
const lookup=new Map(), searchable=[];
for(const [code,[title,...aliases]] of Object.entries(names)){
  const row=byCode.get(code);
  const base=[title,title+' cheese'];
  const terms=[...aliases,'French '+title,'French '+title+' cheese',title+' Ciqual','Ciqual '+title];
  if(!preserve.has(code))terms.push(...base);
  for(const phrase of terms)lookup.set(normalize(phrase),code);
  searchable.push([code,[...new Set([...base,...terms,row[7]].map(normalize))]]);
}
const canonical=value=>String(value??'').trim().toLowerCase();
export function ciqualOriginal(code){
  const row=byCode.get(canonical(code));
  if(row)return {source:credit,url:download(row[6]),headers:ciqualHeaders.slice(),row:row.slice()};
}
export function ciqualFood(value){
  const code=canonical(value), row=byCode.get(code);
  if(!row)return;
  const values={},traces=[],upperBounds=[],unquantified=[],limits={},estimated=[];
  for(const [key,index] of Object.entries(columns)){
    // These twelve cheeses are unfortified. Natural food folate has a
    // one-to-one DFE basis. Use explicit DFE where it is already reported.
    const s=row[key==='b9' && row[index]==='-' ? 79 : index];
    if(s==='-')continue;
    if(s==='traces'){traces.push(key);continue;}
    const m=/^(<\s*)?(\d+(?:,\d+)?)$/.exec(s);
    if(!m){unquantified.push(key);continue;}
    const number=Number(m[2].replace(',','.'));
    const amount=key==='epa'||key==='dha'?Math.round(number*1e9)/1e6:number;
    if(m[1]){upperBounds.push(key);limits[key]=amount;continue;}
    values[key]=amount;
    // Grade D represents the publisher's lower-confidence observations.
    if(ciqualGrades[row[6]][key]==='D')estimated.push(key);
  }
  const name=(preserve.has(code)?'French ':'')+names[code][0]+' cheese';
  return {code,name,native:row[7],grams:100,values,niacinEquivalent:false,
    source:credit+' · '+row[6]+' · EU label basis',url:download(row[6]),
    traces,upperBounds,unquantified,estimated,...(upperBounds.length?{limits}:{})};
}
export function ciqualMatch(query){
  const text=normalize(query);
  return ciqualFood(lookup.get(text)??text);
}
export function ciqualSearch(query,limit=12){
  const text=normalize(query);
  if(text.length<3||text.length>240||limit<1)return [];
  const direct=ciqualMatch(text);
  const hits=[];
  if(direct)hits.push(direct);
  const terms=text.split(' ');
  for(const [code,aliases] of searchable){
    if(code===direct?.code||hits.length>=limit)continue;
    if(aliases.some(a=>terms.every(w=>a.includes(w))))hits.push(ciqualFood(code));
  }
  return hits;
}
