// Search local food tables, and fill gaps only. All values are per 100 g edible weight.
import {pantry} from './pantry.js?v=7e';
import {food} from './meals.js?v=7e';
import {japaneseFoods} from './japan.js';
import {nutrients,vitamins,minerals} from './references.js?v=10';
const micro = [...vitamins,...minerals];
export const countMicro = item => micro.filter(k=>Number.isFinite(item.values?.[k])).length;
export const sparse = item => !item.code && !item.match && countMicro(item)<12;
const norm = text => text.normalize('NFKC').toLowerCase()
  .replace(/\b(crisps|potato crisps)\b/g,'potato chips').replace(/\bchoc\b/g,'chocolate')
  .replace(/\byoghurt\b/g,'yogurt').replace(/\b(sweets|candies)\b/g,'candy')
  .replace(/\b(biscuits?)\b/g,'cookie').replace(/\bpeaches\b/g,'peach')
  .replace(/\b(berr|cherr|strawberr|blueberr)ies\b/g,'$1y')
  .replace(/\b(\w{3,}[^s])s\b/g,'$1').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words = s => [...new Set(norm(s).split(' ').filter(x=>x && !['a','an','the','of','and','with','snack','food','piece','serving','portion'].includes(x)))];
const signature = a => a.slice().sort().join(' ');
const aliases = new Map();
for(const [id,phrases] of Object.entries({
  '09040':'banana|raw banana|バナナ','12061':'almond|raw almond|アーモンド','09421':'medjool dates',
  '19120':'milk chocolate|milk chocolate bar|ミルクチョコレート','19905':'dark chocolate','19904':'dark chocolate 70 85 cacao',
  '2707909':'chocolate chip cookie','2707945':'oatmeal cookie','2707946':'oatmeal raisin cookie',
  '2709422':'plain potato chips|potato chips|ポテトチップス','19411':'salted potato chips|plain salted potato chips',
  '2710359':'gummy bears|gummy candy|gummies|グミ','2710360':'hard candy','2710367':'fruit snacks',
  '2710289':'chocolate hazelnut spread|nutella','2709205':'dried mango','2709207':'dried peach|ドライピーチ',
  '2707487':'salted almonds','19806':'unsalted air popped popcorn','19034':'air popped popcorn',
  '12155':'walnuts','12087':'raw cashews','12151':'raw pistachios','19047':'salted pretzels',
  '16090':'dry roasted salted peanuts','16390':'unsalted dry roasted peanuts','16098':'peanut butter',
  '09148':'green kiwi|kiwi fruit|kiwi','09316':'strawberries','09050':'blueberries',
  '19116':'marshmallows','19108':'jelly beans','2705630':'vanilla ice cream',
  '21237':'big mac|mcdonald s big mac','2706092':'chicken nuggets',
  '2708162':'rice cake','01293':'whole milk greek yogurt','01256':'nonfat greek yogurt',
  '01129':'boiled egg|hard boiled egg','01128':'fried egg','05064':'roasted chicken breast'
})) for(const phrase of phrases.split('|')) aliases.set(signature(words(phrase)),id);
let catalog;
async function build() {
  const [{default:sr},{default:fd,columns}]=await Promise.all([import('./foods.js?v=7e'),import('./fndds.js?v=10')]);
  const rows=[];
  for(const [id,r] of [...Object.entries(pantry),...Object.entries(sr),...Object.entries(fd),...Object.entries(japaneseFoods)]){
    const name=r.name||r[0], terms=words(name);
    rows.push({id,name,terms,sig:signature(terms),get(){
      if (!Array.isArray(r)) return {name,code:id,values:{...r.values},grams:100,source:'MEXT Japan 2023 · '+id.slice(2)+' · '+name,url:'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html'};
      if (id.length===5) return food(id,100,null,r);
      return {name,code:'fdc'+id,grams:100,source:'USDA FNDDS · '+id+' · '+name,
        url:'https://fdc.nal.usda.gov/food-details/'+id+'/nutrients',
        values:Object.fromEntries(columns.flatMap((k,i)=>r[i+1]==null?[]:[[k,r[i+1]]]))};
    }});
  }
  return rows;
}
export async function matches(name,limit=8,auto=false) {
  const terms=words(name),sig=signature(terms),alias=aliases.get(sig);
  if(!sig)return [];
  const rows=await (catalog ||= build());
  const list=[];
  for(const r of rows){
    const exact=r.id===alias||r.sig===sig||r.id===name;
    if(!exact && (auto || !terms.every(t=>r.terms.includes(t)))) continue;
    const rank=r.id===alias?-3:exact?-2:r.terms.length;
    list.push({r,rank});
  }
  list.sort((a,b)=>a.rank-b.rank);
  if(auto && list.length>1 && list[0].rank===list[1].rank)return [];
  return list.slice(0,limit).map(({r})=>r.get());
}
export function compatible(a,b) {
  const fields=['kcal','fat','protein','carbs'];
  let tests=0;
  for(const k of fields){
    if(!Number.isFinite(a[k])||!Number.isFinite(b[k]))continue;
    if(Math.abs(a[k]-b[k])>Math.max(k==='kcal'?12:2.5,Math.max(a[k],b[k])*(k==='kcal'?.18:.32)))return false;
    tests++;
  }
  return tests>=2;
}
export function fill(item,record) {
  const values={...item.values}, keys=[];
  for(const [k,v] of Object.entries(record.values)){
    if(values[k]!=null||!Number.isFinite(v)||v<0)continue;
    if(!Object.hasOwn(nutrients,k)&&!['retinol','folic','water','kcal'].includes(k))continue;
    if(['sugar','added','fiber'].includes(k)&&v>values.carbs+.1)continue;
    if(['sat','mono','poly','trans'].includes(k)&&v>values.fat+.1)continue;
    if(k==='water' && v+(values.fat||0)+(values.protein||0)+(values.carbs||0)>104)continue;
    if((k==='folic' && item.values.b9!=null)||(k==='retinol' && item.values.a!=null))continue;
    values[k]=v;
    keys.push(k);
  }
  if(!keys.length)return item;
  return {...item,values,match:{keys,source:record.source,url:record.url}};
}
export async function enrich(item) {
  if(!sparse(item))return item;
  const [best]=await matches(item.name,1,true);
  return best && compatible(item.values,best.values) ? fill(item,best):item;
}
// For mixed foods accept only recognised ingredients and a mass/energy-consistent recipe.
export function composite(item,parts) {
  if(!parts.length||parts.some(x=>!x.code || !(x.grams>0)))return item;
  const weight=parts.reduce((s,x)=>s+x.grams,0);
  if(Math.abs(weight-100)>5)return item;
  const values={};
  for(const k of Object.keys(parts[0].values)){
    if(parts.every(x=>Number.isFinite(x.values[k])))
      values[k]=parts.reduce((s,x)=>s+x.grams*x.values[k],0)/weight;
  }
  if(!compatible(item.values,values) || countMicro({values})<8)return item;
  return fill(item,{values,source:'Ingredient estimate · '+parts.map(x=>x.grams+' g '+x.source).join(' + ')});
}
const weight=String.raw`(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|kilogram(?:me)?s?|grams?|grammes?|g|oz|ounces?)`;
const first=new RegExp('^'+weight+'(?:\\s+of)?\\s+(.+)$','i');
const last=new RegExp('^(.+?)\\s+'+weight+'$','i');
export async function batch(text){
  const lines=text.normalize('NFKC').split(/\r?\n/);
  const items=[],failed=[];
  for(const [index,line] of lines.entries()){
    if(!line.trim())continue;
    const a=first.exec(line.trim()),b=a?null:last.exec(line.trim());
    const [count,qty,unit,name]=a?a.slice(1):b?[...b.slice(2),b[1]]:[];
    const grams=Number(count??1)*Number(qty?.replace(',','.'))*(/^k/i.test(unit)?1000:/^o/i.test(unit)?28.349523125:1);
    const [hit]=name && grams>=.01 && grams<=20000 ? await matches(name,1,true):[];
    if(!hit||items.length>=40){failed.push(index+1);continue}
    const item={...hit,grams,note:parseFloat(grams.toFixed(4))+' g · weighed'};
    if(['01077','01211'].includes(item.code))Object.assign(item,{milk:true,ml:grams*240/244});
    items.push(item);
  }
  if(failed.length||!items.length)throw Error((failed.length?'Check line '+failed.join(', ')+'. ':'')+'Use one exact food and weight per line, up to 40 lines. Try “30 g almonds”.');
  return items;
}
