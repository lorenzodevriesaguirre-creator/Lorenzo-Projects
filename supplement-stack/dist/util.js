import {time} from './data.js?v=7e';
export const when=m=>time(m)+(m>=1440?' +1d':'');
// A time input loses the calendar day. Keep an untouched stored minute even if
// the bedtime setting has since changed. A new time still needs a future check.
export function entryMinute(raw, endOfDay, overnight, previous) {
  if (!Number.isInteger(raw) || raw >= 1440) return raw;
  if (Number.isInteger(previous) && previous % 1440 === raw) return previous;
  return overnight && raw + 1440 <= endOfDay ? raw + 1440 : raw;
}
export function csv(name,rows){
  const escape=x=>{
    let s=String(x??'');
    if(typeof x==='string' && /^[\s]*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  const blob=new Blob(['\ufeff'+rows.map(row=>row.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.download=name+'.csv';a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export function selection(date,key,value){
  try{
    const name='lorenzo-analysis-v10';
    let data=JSON.parse(sessionStorage.getItem(name)||'{}');
    if(data?.date!==date)data={date};
    if(value!==undefined)data[key]=value;
    sessionStorage.setItem(name,JSON.stringify(data));
    return data[key]??{};
  }catch{return {}}
}
