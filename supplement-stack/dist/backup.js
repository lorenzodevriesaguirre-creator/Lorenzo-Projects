// Apply additional validation only to a user-selected import. Existing local
// records still use their original version-3 decoder, without a bulk rewrite.
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const valid=(ok,area)=>{if(!ok)throw Object.assign(Error('Check '+area+' in this backup.'),{area})};
const positive=n=>Number.isFinite(n)&&n>0&&n<=20000;
function portion(item,area){
  valid(object(item)&&typeof item.name==='string'&&object(item.values),area);
  valid(item.basisUnit==null||['g','ml','serving'].includes(item.basisUnit),area);
  if(item.basisUnit==='serving')valid(positive(item.servings)&&item.servings<=100,area);
  else if (item.basisUnit!=='ml' || item.grams!=null) valid(positive(item.grams),area);
  if(item.basisUnit==='ml'||item.ml!=null)valid(positive(item.ml),area);
  if(item.servings!=null)valid(positive(item.servings),area);
  for(const v of Object.values(item.values))valid(v===null||Number.isFinite(v)&&v>=0&&v<1e10,area);
  for(const list of ['typed','manual','scanned','published','estimated','traces','upperBounds']){
    if(item[list]!=null)valid(Array.isArray(item[list])&&item[list].every(k=>typeof k==='string'),area);
  }
  for(const k of ['url','source','note'])if(item[k]!=null)valid(typeof item[k]==='string',area);
  if(item.match?.partial!=null)valid(Array.isArray(item.match.partial)&&item.match.partial.every(k=>typeof k==='string'),area);
  if(item.match?.url!=null)valid(typeof item.match.url==='string',area);
  if(item.match)valid(object(item.match)&&Array.isArray(item.match.keys)&&item.match.keys.every(k=>typeof k==='string'),area);
}
function recipe(x,area){
  // The legacy portion sliders allowed all ingredients to be set to zero.
  const moistureOnly = area === 'logged meals' && x?.original === true;
  valid(object(x)&&typeof x.name==='string'&&Array.isArray(x.items)&&(x.items.length||moistureOnly),area);
  if(x.image!=null)valid(typeof x.image==='string'&&x.image.length<=2000000,area);
  if(x.review!=null)valid(object(x.review),area);
  if(x.review?.links!=null)valid(Array.isArray(x.review.links)&&x.review.links.every(t=>typeof t==='string'),area);
  for(const food of x.items)portion(food,area);
}
// Both calendar spellings have been accepted for version 3. Use the same keys
// as dayKey() so that valid imports can be read and exported a second time.
export function calendarMap(dict){
  const keys=Object.keys(dict);
  if(!keys.some(k=>/-0\d/.test(k)))return dict;
  const normalized={};
  for(const key of keys){
    valid(/^\d{4}-\d{1,2}-\d{1,2}$/.test(key),'calendar dates');
    const [year,month,day]=key.split('-');
    const canonical=year+'-'+Number(month)+'-'+Number(day);
    valid(!Object.hasOwn(normalized,canonical),'duplicate dates');
    normalized[canonical]=dict[key];
  }
  return normalized;
}
export function inspectBackup(state){
  const days=new Map();
  for(const dict of [state.days,state.hdays]){
    for(const key of Object.keys(calendarMap(dict))){
      const [year,month,day]=key.split('-').map(Number);
      const dt=new Date(Date.UTC(year,month-1,day));
      valid(dt.getUTCDate()===day&&dt.getUTCMonth()===month-1&&dt.getUTCFullYear()===year,'calendar dates');
      const iso=dt.toISOString().slice(0,10);
      valid(!days.has(iso)||days.get(iso)===key,'duplicate dates');
      days.set(iso,key);
    }
  }
  for(const d of Object.values(state.days)){
    valid([d.checks,d.packed].every(map=>Object.values(map).every(b=>typeof b==='boolean'||b===1||b===0)),'daily checks');
    for(const x of Object.values(d.foodPlan??{}))if(x!=null)recipe(x,'meal plans');
  }
  for(const h of Object.values(state.hdays)){
    for(const m of Object.values(h.meals)){
      valid(m.milk>=0&&m.solid>=0,'meal moisture');
      if(m.recipe!=null)recipe(m.recipe,'logged meals');
    }
    valid(Array.isArray(h.supplements??[]),'supplements');
    for (const x of h.supplements ?? []) {
      portion(x, 'supplements');
      if (x.at != null) valid(Number.isInteger(x.at) && x.at >= 0 && x.at < 2880, 'supplement time');
    }
  }
  const n=state.nutrition;
  if(n!=null){
    valid(object(n)&&Array.isArray(n.saved??[])&&object(n.defaults??{})&&object(n.products??{}),'food library');
    for(const x of n.saved??[])recipe(x,'saved foods');
    for(const x of Object.values(n.defaults??{}))if(x!=null)recipe(x,'usual meals');
    for(const x of Object.values(n.products??{}))portion(x,'saved products');
  }
  const dates=[...days.keys()].sort();
  return dates.length?dates.length+' saved day'+(dates.length===1?'':'s')+' · '+dates[0]+(dates.length>1?' to '+dates.at(-1):''):'no saved days';
}
export function restoreChecked(storage,key,expected,backup){
  if(storage.getItem(key)!==expected)throw Error('Records changed. Reload before restoring.');
  inspectBackup(backup);
  const next=JSON.stringify({...backup,days:calendarMap(backup.days),hdays:calendarMap(backup.hdays)});
  storage.setItem(key,next);
  if(storage.getItem(key)!==next)throw Error('Restore could not be verified.');
}
