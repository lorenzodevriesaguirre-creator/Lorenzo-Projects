// Supplemental estimates only for unchanged, newly entered single-food SR rows.
// The original composition tables, recipes, saved entries and products stay intact.
import {supplementalRows} from './trace-reference.js?v=20j';
const jp='https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html';
export async function referenceGaps(item,lookup,fromSearch=false){
 const row=supplementalRows[item?.code];
 if(!Array.isArray(row)||typeof item.code!=='string'||!item.values||
    !(item.note==='Weighed · '+row[0]||fromSearch&&item.note==null&&item.name===row[0])||item.source!=='USDA SR Legacy · '+item.code+' · '+row[0]||
    !Number.isFinite(item.grams)||item.grams<=0||item.grams>20000||
    ['basisUnit','servings','ml','manual','typed','barcode','published','printed','scanned','noAutoMatch',
     'confirmed','confirmedKeys','upperBounds','unquantified','traces','conflicts','providerEstimate',
     'restaurant','menu','label','spelling','brand','product','package','receipt','ingredients',
     'referenceOnly','modified','unconfirmed','verifiedColumn','calculated','partial'].some(k=>item[k]!=null))return item;
 const us=item.match?.method==='US sample mean'&&item.match.keys?.length===1&&item.match.keys[0]==='iodine'&&
   item.estimated?.length===1&&item.estimated[0]==='iodine'&&item.match.observed?.iodine?.n>0;
 if((item.match||item.estimated)&&!us)return item;
 const base=await lookup(item.code,true);
 if(!base||item.source!==base.source||base.code!==item.code||
    Object.keys(item.values).length!==Object.keys(base.values).length+(us?1:0)||
    !Object.keys(base.values).every(k=>base.values[k]===item.values[k]))return item;
 if(us){
   const {usIodine}=await import('./us-iodine.js?v=20n');
   const sample=usIodine(item.code,row[0]);
   if(!sample||sample.iodine!==item.values.iodine||item.match.code!=='iodine'+sample.dbId)return item;
 }
 const values={...item.values};
 const added=Object.keys(row[2]).filter(k=>!(k in values)&&row[2][k]>0);
 if(!added.length)return item;
 for(const key of added)values[key]=row[2][key];
 return {...item,values,estimated:[...(item.estimated||[]),...added],extraKeys:added,extraTable:item.code};
}
export function traceInfo(x,key){
 if(!x?.extraTable||x.extraTable!==x.code||x.manual?.includes?.(key)||!x.extraKeys?.includes?.(key)||!x.estimated?.includes?.(key))return;
 const row=supplementalRows[x.code];
 if(!Array.isArray(row)||x.source!=='USDA SR Legacy · '+x.code+' · '+row[0])return;
 const value=x.values?.[key];
 if(value>0&&row[1]&&row[2][key]===value)return {source:'MEXT Japan 2023 · '+row[1].slice(2),url:jp};
}
