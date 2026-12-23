// The browser and the edge function build the same closed public directory.
// A request contains one publisher key. It has no meal text, portion or URL.
const feeds=['mc','bk','findus','cameo','rana'];
const fields='kcal protein fat sat carbs sugar fiber salt na'.split(' ');
const same=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;
export function italianSources(rows,descriptors){
 const sources=new Map(),items=new Map();
 for(const row of rows){
  const [i,,,,,code,,,,,url]=row,feed=feeds[i];
  // Keep a saved-only entry for sites that require interactive verification.
  if(!feed)continue;
  const [chain,,,menu]=descriptors[i];
  const id=feed==='bk'?'it-bk':'it-'+feed+'-'+code;
  if(!/^it-[a-z0-9-]{1,90}$/.test(id))throw Error('Unknown public ID');
  if(!sources.has(id))sources.set(id,{id,feed,url,rows:[]});
  const src=sources.get(id);
  if(src.url!==url||items.has(chain+'/'+code))throw Error('Duplicate public ID');
  src.rows.push(row);
  items.set(chain+'/'+code,{id,menu,row});
 }
 function lookup(item){
  const r=item?.restaurant;
  if(r?.market!=='IT'||item.basisUnit!=='serving')return;
  const entry=items.get(r.chain+'/'+r.id);
  if(!entry||r.menuUrl!==entry.menu)return;
  const [,name,,size,milk,,,,,,url]=entry.row;
  if(r.dish!==name||r.size!==size||r.milk!==milk||item.url!==url)return;
  return entry;
 }
 function check(item,data,reused){
  const changed={state:'changed'};
  const entry=lookup(item);
  if(!entry||data.id!==entry.id||data.url!==item.url||data.kind!=='italian')return changed;
  const [,name,,,,code,portion,expected]=entry.row;
  const values=data.rows?.[code];
  if(!Object.hasOwn(data.rows||{},code)||!Array.isArray(values)||values.length!==fields.length)return changed;
  if(data.portions?.[code]!==portion||data.names?.[code]!==name)return changed;
  // Verify every declaration, including salt, and all corresponding saved
  // values. Never replace user edits or turn a reformulation into a merge.
  for(const [j,key] of fields.entries()){
   if(!(values[j]===null&&expected[j]===null)&&!same(values[j],expected[j]))return changed;
   if(key==='salt'||values[j]===null)continue;
   if(!same(item.values?.[key],values[j]))return changed;
  }
  if(values[8]===null&&values[7]!==null&&!same(item.values?.na,values[7]*400))return changed;
  return {state:'panel',stamp:{id:entry.id,checked:data.checked,reused,kind:'italian'}};
 }
 return {sources,idFor:item=>lookup(item)?.id,check};
}
