import {rankedSpelling} from './identities.js?v=18';
import {exactFood} from './composition.js?v=18';
import {officialDrink,namedDrink} from './evidence.js?v=18';

import menu from './menu-jp.js?v=18';
const restaurant=/\bzetteria\b|ゼッテリア/i;
export function servingsFor(text){
  const plain=text.normalize('NFKC').toLowerCase().trim();
  if(!restaurant.test(plain))return;
  // Only remove standalone lookup requests and explicit no-side notes.
  // An unrecognised modifier, missing size or extra food invalidates a row.
  const key=plain.replace(/^(?:i (?:had|ate|ordered) )/,'')
    .replace(/(?:^|\s)(?:(?:at|from) )?zetteria(?:['’]s)?(?: in japan| japan)?(?=\s|[.]|$)/,' ')
    .replace(/ゼッテリア(?:の)?/,'')
    .replace(/[.]\s*(?:please )?(?:look up|check|search for) (?:the )?(?:official )?(?:japanese )?(?:menu|nutrition)(?: for the whole burger)?(?=\.|$)/,'')
    .replace(/(?:[.]?\s*no (?:fries|sides|toppings or sides))?[.]?$/,'')
    .replace(/\bsupreme\s+(?=beef burger)/,'')
    .replace(/zeppin (double|triple) /,'$1 zeppin ')
    .replace(/(zeppin |^|kids )cheese burger/,'$1cheeseburger')
    .replace(/french fries/,'fries').replace(/\s+/g,' ').trim();
  const m=key.match(/^(?:(one|two|half|a|an|\d+(?:\.\d+)?)\s*(?:[x×]\s*)?)?(.+)$/);
  if(!m)return;
  const rowFor=name=>menu.find(([jp,en])=>jp.toLowerCase()===name.replace(/\s+/g,'')||en.toLowerCase()===name.replace(/burgers$/,'burger'));
  const exact=rowFor(key);
  const n=exact?1:({one:1,two:2,half:.5,a:1,an:1})[m[1]]??Number(m[1]||1);
  if(!(n>=.01&&n<=100))return;
  const row=exact||rowFor(m[2]);
  if(!row)return;
  const [jp,en,kcal,protein,fat,carbs,salt]=row;
  return {name:'Zetteria '+en,basisUnit:'serving',servings:n,noAutoMatch:true,calculated:['na'],
    values:{kcal,protein,fat,carbs,na:salt*1000/2.54},source:'Menu nutrition · Zetteria Japan · '+jp+' · 16 Dec 2026 · '+salt+' g salt per serving, sodium calculated',
    note:'One menu serving · weight unpublished',url:'https://images.zensho.co.jp/materials/zetteria/allergen/nutrition.pdf'};
}
export function menuOrder(text){
  if(!restaurant.test(text))return;
  const pieces=text.split(/\s*(?:\s+(?:and|with|plus)\s+|[+,、;])\s*/i);
  if(pieces.length>12||pieces.some(x=>!x))return;
  const rows=pieces.map((part,i)=>servingsFor(i&&!restaurant.test(part)?'Zetteria '+part:part));
  if(rows.every(Boolean))return rows;
}
const qty=String.raw`(?:(\d+)\s*(?:x|×)\s*)?(\d+(?:[.,]\d+|\/\d+)?|[.]\d+)\s*(kilogram(?:me)?s?|kg|gram(?:me)?s?|g|oz|ounces?|lb[s]?|pounds?|グラム|キログラム)`;
const front=new RegExp('^'+qty+'(?:\\s+(?:of\\s+)?|(?=[ぁ-龯ァ-ヿ]))(.+)$','iu');
const back=new RegExp('^(.+?)(?:\\s+|(?<=[ぁ-龯ァ-ヿ]))'+qty+'$','iu');
function portion(s){
  const a=front.exec(s), b=!a&&back.exec(s);
  if(!a&&!b)return;
  const [count='1',amount,unit,raw]=a?a.slice(1):[...b.slice(2),b[1]];
  if(/^[1-9]\d*,\d{3}$/.test(amount))return;
  const [n,d=1]=amount.replace(',','.').split('/').map(Number);
  const factor=/^k|^キ/i.test(unit)?1000:/^o/i.test(unit)?28.349523125:/^[lp]/i.test(unit)?453.59237:1;
  const grams=Number(count)*n*factor/d;
  if(!(grams>=.01&&grams<=20000))return;
  const name=raw.trim();
  if(!name||/^[+.-]|\d\s*[-–—]|\d(?![\d%])|\b(?:whole pack|and a|except|half|quarter|double portion|two|three|large|small|one|left|about|each)\b/i.test(name)&&! /^(?:fdc|jp|uk|ch|no|fr)?\d+$/i.test(name))return;
  return {grams,name};
}
// Split only where both sides are independently measurable. A conjunction
// inside a dish (e.g. ham and cheese sandwich) belongs to its identity.
export async function resolveList(raw,{strict=false,spell=true}={}){
  // NFKC turns 1½ into 11⁄2, inflating a portion to 5½. Retain the
  // boundary and combine a whole number only with a proper fraction.
  if(typeof raw!=='string'||raw.length>2500)return;
  let text=raw.replace(/([0-9０-９])(?=[¼½¾⅐-⅞])/gu,'$1 ').normalize('NFKC')
    .replace(/(\d+)[ \t]+(\d+)[⁄/](\d+)(?=\s*(?:kg|g|oz|ounce|lb|pound|グラム|キログラム))/gi,
      (all,w,n,d)=>Number(n)>0&&Number(n)<Number(d)?String(Number(w)+Number(n)/Number(d)):all).trim().replace(/⁄/g,'/').replace(/^(?:for (?:breakfast|lunch|dinner|a snack)[, ]+)?(?:i (?:ate|had)|i've eaten|ho mangiato)\s+/i,'')
    .replace(/^[•*]\s*/gm,'').replace(/\s*\(([\d.,/]+\s*(?:g|kg|grams?|oz|lb))\)/gi,' $1')
    .replace(/^(\d+(?:[.]\d+)?\s*(?:kg|g|oz|lb))\s*\n(?=[a-zぁ-龯ァ-ヿ])/gim,'$1 ');
  if(!text||text.length>2500||/\b(?:per |serving size|kcal|calories|protein:|fluid ounces?)|栄養成分|食塩相当量/i.test(text))return;
  if(!strict&&/^\d{13}$/.test(text)){const drink=officialDrink(text);if(drink)return [drink]}
  if(/(?:^|[,;、+])\s*\+|(?:[,;、+])\s*$/.test(text))return;
  if(!strict){const order=menuOrder(text);if(order)return order}
  const chunks=text.split(/\s*(?:\r?\n|;|、|\+|(?<!\d),|,(?!\d))\s*/u).filter(Boolean);
  if(!chunks.length||chunks.length>40)return;
  const result=[];
  for(const chunk of chunks){
    const parts=chunk.split(/\s+and\s+/i);
    for(let i=0;i<parts.length;){
      let found=false;
      for(let end=Math.min(i+4,parts.length);end>i;end--){
        const pending=parts.slice(i,end).join(' and ');
        const menuItem=!strict&&(servingsFor(pending)||namedDrink(pending));
        if(menuItem){result.push(menuItem);found=true;i=end;break}
        const match=portion(pending);
        if(!match)continue;
        const {name,grams}=match;
        let hit=await exactFood(name,strict);
        let correction;
        if(!hit&&!strict&&spell){
          const guess=rankedSpelling(name);
          if(guess){
            const candidate=await exactFood(guess.phrase);
            if(candidate?.code.replace(/^fdc/,'')===guess.code){hit=candidate;correction=guess.phrase;}
          }
        }
        if(!hit||hit.basisUnit==='ml')continue;
        const item={...hit,grams,name:correction||name,note:correction?'Spelling estimate for “'+name+'” · '+hit.name:'Weighed · '+hit.name};
        if(correction){item.estimated=Object.keys(item.values);item.spelling=name;}
        if(['01077','01211'].includes(hit.code))Object.assign(item,{milk:true,ml:grams*240/244});
        result.push(item);
        found=true;i=end;break;
      }
      if(!found||result.length>40)return;
    }
  }
  return result.length?result:undefined;
}
export async function localReview(text){
  const items=await resolveList(text);
  if(!items)return;
  const title=items.map(x=>x.name).join(' + ');
  return {name:title.length<=84?title:items[0].name.slice(0,55)+' + '+(items.length-1)+' more',items,
    review:{local:true,searched:false,question:items.some(x=>x.spelling)?'Check the corrected food names below.':'',links:[...new Set(items.map(x=>x.url).filter(Boolean))].slice(0,5),assumption:'Matched on this device. Check the foods and quantities before logging.'}};
}
