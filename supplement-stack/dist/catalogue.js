// A public product query is chosen from this list. Never pass a raw meal,
// free-text note, health detail, image, or model instruction to name search.
import {gtin,badPanel} from './label.js?v=21u';
import {compatible} from './composition.js?v=21u';
const titles=['Nutella Ferrero','Nutella Biscuits','Kinder Bueno','Kinder Bueno White','Kinder Chocolate','Kinder Country','Oreo Original','Lotus Biscoff','KitKat Original','Twix Original','Snickers Original','Mars Bar','Ritz Original','Pringles Original','Pringles Sour Cream and Onion','Pocky Chocolate','Pocky Strawberry','Lindt Excellence 70%','Haribo Goldbears','Toblerone Milk Chocolate','Nature Valley Oats and Honey','Coca-Cola Zero Sugar','Coca-Cola Original Taste','Pepsi Max','Red Bull Energy Drink','Red Bull Sugarfree','Alpro Soya Original','Oatly Barista Edition','Skyr Natural Arla','Fage Total 0%','Fage Total 5%','Babybel Original','Philadelphia Original','Yakult Original','Meiji Milk Chocolate','Calbee Jagabee','Calbee Jagarico Salad','Kikkoman Soy Sauce','CLIF Bar Chocolate Chip','CLIF Bar Energy Bar Chocolate Chip','CLIF Bar Crunchy Peanut Butter','CLIF Bar White Chocolate Macadamia Nut'];
const key=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9% ]+/g,' ').trim().split(/\s+/).sort().join(' ');
const allowed=new Map(titles.map(x=>[key(x),x]));
const records=new Map();
let nextSearch=0;
export function commercialName(name){return allowed.get(key(name))}
export async function nameEvidence(name,signal,send=fetch){
  const query=commercialName(name);
  if(!query||signal?.aborted)return;
  const saved=records.get(query);
  if(saved?.expires>Date.now())return structuredClone(saved.value);
  if(Date.now()<nextSearch)return;
  nextSearch=Date.now()+6500;
  const url=new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q',query);url.searchParams.set('page_size','10');
  url.searchParams.set('fields','code,product_name,brands,quantity,nutriments,product_quantity_unit');
  const controller=new AbortController(),stop=()=>controller.abort();
  const timer=setTimeout(stop,6000);
  signal?.addEventListener('abort',stop,{once:true});
  try{
    const response=await send(url.href,{signal:controller.signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(!response.ok){if(response.status===429)nextSearch=Date.now()+60000;return}
    const data=await response.json();
    if(!Array.isArray(data.hits)||data.timed_out||signal?.aborted)return;
    const rows=[];
    for(const row of data.hits){
      if(key(row.product_name)!==key(query)||!row.nutriments)continue;
      let code;try{code=gtin(row.code)}catch{continue}
      const values={};
      for(const [k,v] of Object.entries({protein:'proteins',fat:'fat',carbs:'carbohydrates',kcal:'energy-kcal'})){
        const amount=row.nutriments[v+'_100g'];
        if(Number.isFinite(amount)&&amount>=0)values[k]=amount;
      }
      if(Object.keys(values).length!==4||badPanel(values))continue;
      rows.push({code,values});
    }
    const value={query,rows};
    records.set(query,{value,expires:Date.now()+900000});
    return structuredClone(value);
  }catch{return}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
}
// A community result can support a provider estimate but it cannot establish
// a market or a formulation on name alone. Require one matching GTIN and a
// fresh product response. Only fill gaps and identify all added fields.
export async function applyEvidence(item,lookup,signal){
  if(!lookup||item.code||item.published||item.basisUnit||item.barcode||item.noAutoMatch)return;
  const result=await nameEvidence(item.name,signal);
  if(!result||signal?.aborted)return;
  const hits=result.rows.filter(x=>compatible(item.values,x.values,4));
  if(hits.length!==1)return;
  const record=await lookup(hits[0].code,signal).catch(()=>null);
  if(!record||record.basisUnit||signal?.aborted||!compatible(item.values,record.values,4)||key(record.name)!==key(item.name))return;
  const keys=Object.keys(record.values).filter(k=>item.values[k]==null&&record.values[k]>0);
  const values={...record.values,...item.values};
  if(badPanel(values))return;
  for(const k of keys)item.values[k]=values[k];
  item.estimated=[...new Set([...(item.estimated||[]),...keys])];
  item.source+=' · Possible match · '+record.source;
  item.url=record.url;
  return record.url;
}
