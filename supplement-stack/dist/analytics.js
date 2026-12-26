import { bLabel, quantity, total, time } from './data.js?v=7e';
import { foodTotal, waterTotal, intakeSnapshot } from './hydration-plan.js?v=18';

export function clockLabel(minute) {
  const offset = Math.floor(minute / 1440);
  return time(((minute % 1440) + 1440) % 1440) + (offset ? ' ' + (offset > 0 ? '+' : '') + offset + 'd' : '');
}
export function doseTime(dose) {
  return clockLabel(dose.minute) + (dose.assumed === true ? ' (time assumed)' : '');
}
export function calendarDay(key, minute) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + Math.floor(minute / 1440))).toISOString().slice(0, 10);
}
export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a,b) => a-b);
  return (sorted[Math.floor((values.length - 1)/2)] + sorted[Math.floor(values.length/2)])/2;
}
export function adjacent(times, minute, dir) {
  const available = times.filter(t => (t-minute)*dir > 0);
  if (available.length) return dir < 0 ? Math.max(...available) : Math.min(...available);
}
export function studyStatus(points, t) {
  if (!points.length) return 'No dose';
  if (t < points[0][0]) return 'Before study dose';
  if (t > points.at(-1)[0]) return 'After final sample';
  return points.some(([x]) => x === t) ? 'Study sample' : 'Interpolated';
}
const bSources = [
  ['8436160','In six adults, plasma thiamin peaked around 53 minutes after oral thiamin HCl (50 mg).'],
  ['8604671','Free riboflavin was tested separately from the phosphate form listed here.'],
  ['38093631','The label specifies niacinamide. Nicotinic acid kinetics cannot be assumed.'],
  ['1011047','Pantothenate in urine and blood responded differently to dietary changes.'],
  ['34229268','Pyridoxamine data cannot establish absorption of this P5P dose.'],
  ['30715102','Biotin can interfere with some lab tests. Tell your clinician about supplements before testing.'],
  ['16151461','DFE describes folate equivalents. It does not specify the physical mass of 5-MTHF.'],
  ['39683551','B12 uptake depends on dose. The labelled amount alone cannot predict absorption.'],
];
const format = n => n.toLocaleString('en-US',{maximumFractionDigits:4});
export function capsuleDetails(at, daily, comparison, week, clock, labelUrl) {
  const group = i => i < 8 ? 'B vitamins' : i === 8 || i === 19 ? 'Other compounds' : 'Minerals';
  const value = (n,u,count) => format(n * count) + ' ' + u;
  const limits = {
    'B vitamins':'Plasma concentrations and urinary losses vary by form and dose.',
    'Minerals':'The log does not measure mineral absorption, excretion or tissue stores.',
    'Other compounds':'The label cannot establish circulating choline or inositol levels.',
  };
  return `<p>Label intake · <span data-component-time>${clock}</span> · ${format(at)} of ${format(daily)} capsules in the selection. Zero logged intake does not indicate depleted stores.</p>` +
    ['B vitamins','Minerals','Other compounds'].map(name =>
      `<h3>${name}</h3><p>${limits[name]}</p><dl class="capsule">` +
      bLabel.map(([label,n,u],i) => {
        if (group(i) !== name) return '';
        const evidence = bSources[i];
        const notes = [];
        if (daily !== at) notes.push('Day · ' + value(n,u,daily));
        if (comparison != null) notes.push('Plan at cursor · ' + value(n,u,comparison));
        if (week) notes.push('7 days logged · ' + value(n,u,week));
        return `<dt>${label}</dt><dd>${value(n,u,at)}</dd>` +
          (notes.length ? `<dt style="grid-column:1/-1"><small>${notes.join(' · ')}</small></dt>` : '') +
          (evidence ? `<dt style="grid-column:1/-1"><small>${evidence[1]} <a href="https://pubmed.ncbi.nlm.nih.gov/${evidence[0]}/">Study</a></small></dt>` : '');
      }).join('')+'</dl>').join('') +
    `<a href="${labelUrl}">Capsule label</a> · <a href="https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/">DFE</a> · <a href="https://ods.od.nih.gov/factsheets/Biotin-HealthProfessional/">Biotin and tests</a>`;
}
export function logSummary(recent,id) {
  if (!recent?.length) return '';
  const rows=recent.map(r=>({...r,doses:r.doses.filter(x=>x.supplement===id).sort((a,b)=>a.minute-b.minute)}));
  const amounts=rows.map(r=>total(r.doses,id));
  const latest=rows.findLast(r=>r.doses.length);
  const measure=n=>quantity(n,id);
  const describe=dose=>doseTime(dose)+' · '+measure(dose.amount);
  const week=(items,title)=>{
    const log=items.filter(v=>v>0);
    return `${title} · ${log.length}/${items.length} days · ${log.length?measure(log.reduce((a,b)=>a+b))+' total · median '+measure(median(log))+' · range '+measure(Math.min(...log))+'–'+measure(Math.max(...log)):'no logs'}`;
  };
  return `<details data-log-trail><summary>Daily amounts · ${rows.length} days</summary><p>${latest?'Last log · '+latest.date+' · '+describe(latest.doses.at(-1)):'No records for this supplement.'}</p>
    <p>${week(amounts.slice(-7),'Last 7 days including today')}<br>${week(amounts.slice(-14,-7),'Prior week')}<br>Only logged days enter the median and range.</p>
    <table class="study-table"><thead><tr><th>Date</th><th>Doses</th><th>Total</th></tr></thead><tbody>${rows.reverse().map(r=>`<tr><td>${r.date}</td><td>${r.doses.map(describe).join('<br>') || '—'}</td><td>${r.doses.length?measure(total(r.doses,id)):'—'}</td></tr>`).join('')}</tbody></table></details>`;
}
export function waterMoments(day) {
  return [...new Set([...day.water,...(day.other||[]),...Object.values(day.meals)].map(m=>m.at))].sort((a,b)=>a-b);
}
export function waterExport(key, plan, day, cursor, focus) {
  const anchors = [plan.wake,plan.bedtime,plan.sleepAt,plan.gym?.start,plan.gym?.end,plan.reduced,plan.now,cursor];
  const times = [...new Set([...anchors,...plan.water.flatMap(x=>[x.at,x.to]),...plan.meals.map(m=>m.at),...waterMoments(day)])].filter(Number.isFinite).sort((a,b)=>a-b);
  const rows=[['Routine','Date','Clock','Minute','Status','Focus','Anchors','Logged plain ml','Projected plain ml','Logged with meals ml','Projected with meals ml','Other beverages ml','Logged milk ml','Logged food ml','Complete meals','Partial meals','Projected milk ml','Projected food ml','Projected partial meals']];
  const events=['Start','Chart end','Bedtime','Training start','Training end','Taper','Now','Cursor'];
  for(const t of times){
    const observed=t<=plan.now;
    const v=intakeSnapshot(plan,day,t);
    const meals=Object.values(day.meals).filter(m=>m.at<=t);
    const projected=plan.meals.filter(m=>m.at<=t);
    const milk=meals.reduce((a,m)=>a+m.milk,0),pmilk=projected.reduce((a,m)=>a+m.milk,0);
    const actual=val=>observed?val:null;
    const liquids=day.water.filter(w=>w.at<=t),other=(day.other||[]).filter(w=>w.at<=t);
    rows.push([key,calendarDay(key,t),clockLabel(t),t,observed?'Through now':'Projection',focus||'All',
      events.filter((_,i)=>anchors[i]===t).join(' + '),actual(liquids.length?v.recorded:null),v.planned,
      actual(meals.length||liquids.length?v.loggedCombined:null),v.estimated,actual(other.length?waterTotal(other):null),
      actual(meals.length?milk:null),actual(meals.length?foodTotal(meals)-milk:null),
      actual(meals.filter(m=>!m.unknown).length),actual(meals.filter(m=>m.unknown).length),pmilk,
      foodTotal(projected)-pmilk,projected.filter(m=>m.unknown).length]);
  }
  return rows;
}
