// Same-origin checks of fixed, public publisher records. A meal never
// leaves the device through this interface. Cache records by public ID.
import {directory} from './publisher-index.js?v=18';
import {badPanel} from './label.js?v=21u';
import italyRows,{italyDescriptors} from './italy-data.js?v=18';
import {italianSources} from './italian-web.js?v=18';
const italy=italianSources(italyRows,italyDescriptors);
const ids=new Map([
  ["McDonald's/JP",'jp-mcd'],['MOS Burger/JP','jp-mos'],['Yoshinoya/JP','jp-yoshi'],
  ['Starbucks/JP','jp-starbucks'],['Starbucks/GB','uk-starbucks'],['Chick-fil-A/US','us-cfa'],
  ['KFC/JP','jp-kfc'],['Burger King/JP','jp-bk'],['Five Guys/US','us-fg'],['Five Guys/GB','uk-fg'],["Hungry Jack's/AU",'au-hj'],
  ['Chipotle/US','us-chipotle'],['Zetteria/JP','jp-zetteria']
]);
const records=new Map();
const timeToLive=7*3600*1000;
const macros=['kcal','protein','fat','carbs'];
export function sourceFor(item){
  const menu=item?.restaurant;
  if(menu?.market==='IT')return italy.idFor(item);
  if(menu&&item.basisUnit==='serving')return ids.get(menu.chain+'/'+menu.market);
  if(item?.basisUnit==='serving'&&item.url==='https://images.zensho.co.jp/materials/zetteria/allergen/nutrition.pdf')return 'jp-zetteria';
  if(item?.published?.length&&Object.hasOwn(directory,item.url))return directory[item.url];
  if(item?.published?.length&&/^\d{8,14}$/.test(item.barcode)&&/^https:\/\/www\.arla(?:foods\.(?:co\.uk|de)|\.dk)\//.test(item.url))return 'arla-'+item.barcode;
  if(item?.published?.length&&/^\d{8,14}$/.test(item.barcode)&&item.url?.startsWith('https://www.meiji.co.jp/products/'))return 'meiji-'+item.barcode;
}
const isFresh=t=>Number.isFinite(t)&&t<=Date.now()+60000&&Date.now()-t<timeToLive;
export function resetSources(){records.clear()}
async function load(id,send,signal){
  const cached=records.get(id);
  if(cached&&isFresh(cached.checked))return {data:cached,reused:true};
  const controller=new AbortController(),abort=()=>controller.abort();
  const italian=italy.sources.has(id);
  const timer=setTimeout(abort,italian?9600:6600);
  signal?.addEventListener('abort',abort,{once:true});
  try{
    const response=await send((italian?'/italian-sources/':'/source-data/')+id,{signal:controller.signal,referrerPolicy:'no-referrer',redirect:'error',credentials:'omit'});
    if(!response.ok||response.redirected||!response.headers.get('content-type')?.includes('application/json'))return;
    const data=await response.json();
    if(!data||data.id!==id||data.version!==1||!isFresh(data.checked)||controller.signal.aborted)return;
    if(records.size>=90)records.delete(records.keys().next().value);
    records.set(id,data);
    return {data,reused:false};
  }catch{return}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}

// The reader is only for the fixed Italian feed that cannot be checked
// directly from the host. The request contains neither meal text nor photos.
// At most one batch per meal. A missing page keeps its saved status.
const production='https://lorenzosupplementstack.netlify.app';
function readerAuth(pin,token){
 const origin=globalThis.location?.origin;
 if(origin&&origin!==production)return;
 if(!token&&origin===production)try{token=localStorage.getItem('lorenzo-meal-token-v2')}catch{}
 if(typeof token==='string'&&/^\d{13}\.[\da-f]{64}$/.test(token)&&Number(token.split('.')[0])>Date.now())return {token};
 if(typeof pin==='string'&&/^\d{10}$/.test(pin))return {pin};
}
async function indexedTables(ids,send,signal,auth){
 const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,15800);
 signal?.addEventListener('abort',abort,{once:true});
 const found=new Map();
 try{
  signal?.throwIfAborted();
  const res=await send('/menu-search',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
    referrerPolicy:'strict-origin',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({publisherIds:ids,...auth}),signal:controller.signal});
  if(!res.ok||res.redirected||!res.headers.get('content-type')?.includes('application/json'))return found;
  const result=await res.json();
  if(controller.signal.aborted||result?.version!==1||!Array.isArray(result.panels)||result.panels.length>ids.length)return found;
  for(const id of ids){
   const matches=result.panels.filter(x=>x?.id===id);
   if(matches.length!==1)continue;
   const data=matches[0];
   if(data.version!==1||data.kind!=='italian'||data.via!=='reader'||data.url!==italy.sources.get(id).url||!isFresh(data.checked))continue;
   if(records.size>=90)records.delete(records.keys().next().value);
   records.set(id,data);
   found.set(id,{data,reused:data.reused===true});
  }
 }catch{}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 return found;
}

function menuNumbers(data,item){
  const {restaurant:r}=item;
  if(!r||!r.id)return;
  let key=r.id;
  if(data.kind==='coffee'){
    if(data.url!=='https://product.starbucks.co.jp/allergy/json/nutritions.json')return;
    key=[r.id,r.size?.toUpperCase()||'STANDARD',r.milk||''].join('/');
  }else if(data.url!==r.menuUrl)return;
  if(!data.rows||!Object.hasOwn(data.rows,key))return;
  return data.rows[key];
}
const valid=v=>Number.isFinite(v)&&v>=0&&v<=100000;
const allowed=new Set('kcal protein fat carbs fiber sat sugar trans cholesterol na potassium ca fe mg p zn b1 b2 b3 b6 b12 c d caffeine'.split(' '));
const same=(a,b)=>Math.abs(a-b)<=.00001;
function compare(item,data,id,reused){
  if(italy.sources.has(id))return italy.check(item,data,reused);
  const stamp={id,checked:data.checked,reused,kind:data.kind};
  if(data.kind==='pdf'){
    if(data.url!==(item.restaurant?.menuUrl||item.url)||!/^([a-f\d]){64}$/.test(data.digest)||data.unchanged!==true)return {state:'changed'};
    return {state:'document',stamp};
  }
  let fields,ratio=1;
  if(data.pack){
    const {code,unit,size,values}=data.pack;
    if(String(code)!==String(item.barcode)||unit!==(item.basisUnit||'g')||!(size>0&&size<=20000)||data.url!==item.url)return {state:'changed'};
    fields=values;ratio=100/size;
  }else fields=menuNumbers(data,item);
  const declared=macros.filter(k=>data.kind!=='confectionery'||valid(fields?.[k]));
  if(!fields||declared.length<2||!declared.every(k=>valid(fields[k])))return {state:'changed'};
  const output={};
  for(const [key,value] of Object.entries(fields)){
    if(allowed.has(key)&&valid(value))output[key]=value*ratio;
  }
  if(output.na==null&&valid(fields.salt))output.na=fields.salt*(data.kind==='arla'||data.kind==='confectionery'?400:1000/2.54)*ratio;
  if(item.basisUnit!=='serving'&&badPanel(output))return {state:'changed'};
  // A newly reformulated product needs review. A changed package could be
  // older stock or a different market. Keep the two panels separate.
  if(!declared.every(k=>Number.isFinite(item.values[k])&&same(item.values[k],output[k])))return {state:'changed'};
  if(Object.keys(output).some(k=>item.published?.includes(k)&&Number.isFinite(item.values[k])&&!same(item.values[k],output[k])))return {state:'changed'};
  const additions=[],values={...item.values};
  const protectedField=k=>['typed','manual','scanned','printed','confirmedKeys'].some(f=>item[f]===true||item[f]?.includes(k));
  for(const [key,value] of Object.entries(output)){
    if(protectedField(key))continue;
    if(values[key]==null||item.estimated?.includes(key)||item.published?.includes(key)){
      values[key]=value;
      if(!item.published?.includes(key)&&!(key==='na'&&fields.salt!=null))additions.push(key);
    }
  }
  const published=[...new Set([...(item.published||[]),...additions])];
  const patch={values,published};
  if(item.estimated)patch.estimated=item.estimated.filter(k=>!additions.includes(k));
  if(item.match?.keys&&additions.length)patch.match={...item.match,keys:item.match.keys.filter(k=>!additions.includes(k))};
  if(output.na!=null&&fields.salt!=null&&!protectedField('na')&&same(values.na,output.na)){
    patch.calculated=[...new Set([...(item.calculated||[]),'na'])];patch.published=published.filter(k=>k!=='na');
  }
  return {state:'panel',patch,stamp};
}
// Fetch once per chain for multi-item meals. The saved snapshot survives a
// network error. A fresh receipt is attached only after full comparison.
export async function refreshSources(meal,{signal,pin,token,online:permitted=true,send=globalThis.location?.protocol?.startsWith('http')?globalThis.fetch:undefined}={}){
  signal?.throwIfAborted();
  if(!meal?.items?.length)return meal;
  const groups=new Map();
  for(const [i,item] of meal.items.entries()){
    const key=sourceFor(item);
    if(!key)continue;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i);
  }
  if(!groups.size)return meal;
  const items=meal.items.slice(),report=[];
  const tasks=[...groups.entries()];
  const online=permitted&&send&&globalThis.navigator?.onLine!==false;
  const auth=online&&readerAuth(pin,token);
  const ids=auth?[...groups.keys()].filter(id=>italy.sources.get(id)?.feed==='mc'&&!isFresh(records.get(id)?.checked)).slice(0,5):[];
  const batch=ids.length?indexedTables(ids,send,signal,auth):null;
  const until=Date.now()+11700;
  async function worker(){
    while(tasks.length){
      signal?.throwIfAborted();
      const [id,positions]=tasks.shift();
      const found=ids.includes(id)?(await batch).get(id):
        online&&Date.now()<until?await load(id,send,signal):null;
      signal?.throwIfAborted();
      for(const pos of positions){
        const item=items[pos];
        const state=found?compare(item,found.data,id,found.reused):{state:'saved'};
        if(state.stamp&&found.data.via==='reader')state.stamp.via='reader';
        const {receipt,...copy}=item;
        items[pos]=state.stamp?{...copy,...state.patch,receipt:state.stamp}:copy;
        report.push({pos,id,state:state.state,checked:state.stamp?.checked,cache:state.stamp?.reused});
      }
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  const confirmed=report.filter(x=>x.state==='panel'||x.state==='document');
  const review={...meal.review,checks:report.sort((a,b)=>a.pos-b.pos)};
  if(confirmed.length===meal.items.length){
    // Search and direct manufacturer checks are tracked independently.
    review.webUnavailable=false;
    review.direct=true;
  }else if(review.direct){
    delete review.direct;
  }
  if(report.some(x=>x.state==='changed'))review.question='The current listing differs from the saved edition. Check the item and serving before logging.';
  return {...meal,review,items};
}
