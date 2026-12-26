import { clockLabel as when } from './analytics.js?v=21n';
import { time, quantity } from './data.js?v=7e';
import { displayMl, foodTotal, intakeSnapshot, periodTime, waterTotal } from './hydration-plan.js?v=18';

const labels = {
  water: 'Plain water',
  milk: 'Milk moisture',
  solid: 'Solid-food moisture',
  exercise: 'Training water',
  caffeine: 'Caffeine',
  sleep: 'Final 2 hours',
  supplement: 'Other supplements',
  planned: 'Projected water',
  recorded: 'Logged water',
  combined: 'Projected + meals',
  loggedCombined: 'Logged + meals',
};
const v = (key) => `var(--h-${key})`;
const dot = (key, label = labels[key]) =>
  `<span class="h-key"><i style="background:${v(key)}"></i>${label}</span>`;
// Keep each clock and its am/pm suffix together even on a narrow screen.
const windowLabel=(name,start,end)=>{
  const clock=t=>'<span style="white-space:nowrap">'+when(t)+'</span>';
  return '<span role="img" aria-label="'+name+' · '+when(start)+'–'+when(end)+'">'+name+'<br>'+clock(start)+'–<wbr>'+clock(end)+'</span>';
};
const ticksTotal = 4;
function svgFrame(plan, width, topValue) {
  const w = Math.max(246, Math.floor(width)),
    h = 204,
    top = 14,
    bottom = 167,
    left = 42,
    right = w - 13;
  const x = (minute) => left + ((right - left) * (minute - plan.wake)) / (plan.bedtime - plan.wake);
  const y = (value) => bottom - ((bottom - top) * value) / topValue;
  const guides = Array.from({ length: ticksTotal + 1 }, (_, index) => {
    const value = Math.round((topValue * index) / ticksTotal);
    return `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}" stroke="var(--line)"/><text x="${left - 5}" y="${y(value) + 4}" text-anchor="end">${value}</text>`;
  }).join('');
  const hours = Array.from({ length: Math.ceil(plan.bedtime/60) }, (_, i) => 60 * i).filter(
    (t) =>
      t > plan.wake + ((plan.bedtime - plan.wake) * (plan.bedtime>=1440?110:79)) / (right - left) &&
      t < plan.bedtime - ((plan.bedtime - plan.wake) * (plan.bedtime>=1440?110:79)) / (right - left) &&
      (w > 500 ? t % 180 === 0 : t % 240 === 0),
  );
  const spaced=[];
  for(const t of hours)if(!spaced.length || x(t)-x(spaced.at(-1))>=61)spaced.push(t);
  if(!spaced.length && right-left>(plan.bedtime>=1440 ? 196 : 162))spaced.push(Math.round((plan.wake+plan.bedtime)/2));
  const axis = [plan.wake, ...spaced, plan.bedtime]
    .map(
      (t, i, a) =>
        `<text x="${x(t)}" y="195" text-anchor="${i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle'}">${time(t).replace(':00', '')}${t>=1440?' +1d':''}</text>`,
    )
    .join('');
  const shade = (from, to, key, opacity) => {
    const a = Math.max(plan.wake, from),
      b = Math.min(plan.bedtime, to);
    return b > a
      ? `<rect x="${x(a)}" y="${top}" width="${x(b) - x(a)}" height="${bottom - top}" fill="${v(key)}" opacity="${opacity}" />`
      : '';
  };
  const bands =
    (plan.gym ? shade(plan.gym.start, plan.gym.end, 'exercise', 0.12) : '') +
    shade(plan.reduced, plan.sleepAt ?? plan.bedtime, 'sleep', 0.17);
  const rule = `<line id="h-cursor-line" x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" pointer-events="none"/>`;
  return {
    x,
    y,
    left,
    right,
    w,
    bottom,
    wrap: (contents, label) =>
      `<svg class="h-svg" viewBox="0 0 ${w} ${h}" data-left="${left}" data-right="${right}" data-view="${w}" role="img" aria-label="${label} in millilitres">${bands}${guides}${plan.now >= plan.wake && plan.now <= plan.bedtime ? `<line x1="${x(plan.now)}" x2="${x(plan.now)}" y1="14" y2="167" stroke="var(--accent)" stroke-dasharray="2 3"/>` : ''}${axis}<g data-plot>${contents}</g>${rule}</svg>`,
  };
}
const gridMax = (n, step) => Math.max(step, Math.ceil(n / step) * step);
function inWindow(plan, minute) {
  return minute >= plan.wake && minute <= plan.bedtime;
}
function distribution(plan, width) {
  const max = gridMax(
    Math.max(...plan.water.map((item) => item.ml), ...plan.meals.map((meal) => meal.milk + meal.solid)),
    100,
  );
  const frame = svgFrame(plan, width, max);
  const { x, y, left, right, bottom } = frame;
  const bar = (cx, dy, w, h, key, logged) =>
    `<rect x="${Math.max(left, Math.min(right - w, cx))}" y="${dy}" width="${w}" height="${h}" rx="1.3" fill="${v(key)}" fill-opacity="${logged ? 1 : 0.1}" stroke="${v(key)}" stroke-width="1.3"/>`;
  const events = plan.water
    .filter((item) => item.at <= plan.bedtime && (item.to ?? item.at) >= plan.wake)
    .map((item) => {
      const at = item.to
        ? (Math.max(plan.wake, item.at) + Math.min(item.to, plan.bedtime)) / 2
        : item.at;
      const key = item.kind === 'exercise' || item.kind === 'recovery' ? 'exercise' : 'water';
      return `<g><title>${periodTime(item)} · ${displayMl(item.ml)} · ${item.name}</title>${bar(x(at) - 5, y(item.ml), 7, bottom - y(item.ml), key, item.logged)}</g>`;
    });
  for (const meal of plan.meals.filter((item) => inWindow(plan, item.at))) {
    const base = Math.max(left + 8, x(meal.at) + 2),
      top = y(meal.solid + meal.milk);
    events.push(
      `<g><title>${time(meal.at)} · ${meal.name} · milk ${displayMl(meal.milk)} · solids ${displayMl(meal.solid)}</title>${bar(base, y(meal.solid), 7, bottom - y(meal.solid), 'solid', meal.logged)}${bar(base, top, 7, y(meal.solid) - top, 'milk', meal.logged)}</g>`,
    );
  }
  for (const marker of plan.markers.filter((item) => inWindow(plan, item.at))) {
    events.push(
      `<circle cx="${x(marker.at)}" cy="10" r="3.6" fill-opacity="${marker.logged ? 1 : 0}" stroke="${v(marker.caffeine ? 'caffeine' : 'supplement')}" fill="${v(marker.caffeine ? 'caffeine' : 'supplement')}"><title>${time(marker.at)} · ${marker.name}</title></circle>`,
    );
  }
  const legend = [
    'water',
    'milk',
    'solid',
    ...(plan.gym ? ['exercise'] : []),
    'supplement',
    ...(plan.markers.some((item) => item.caffeine) ? ['caffeine'] : []),
    'sleep',
  ];
  return (
    '<p class="chart-unit">ml · Filled logged · Outline planned</p>' +
    frame.wrap(events.join(''), 'Drinking periods and meal moisture') +
    `<div class="h-legend">${legend.map((key) => dot(key)).join('')}</div>`
  );
}
function cumulative(plan, day, width, focus) {
  const last = intakeSnapshot(plan, day, plan.bedtime);
  const now = plan.now ?? plan.bedtime;
  const hasWater = day.water.some(w=>w.at<=now);
  const hasLog = hasWater || Object.values(day.meals).some(m=>m.at<=now);
  const frame = svgFrame(plan, width, gridMax(Math.max(...Object.values(last)), 500));
  const { x, y } = frame;
  const minutes = [
    plan.wake,
    plan.now ?? plan.bedtime,
    plan.bedtime,
    ...plan.water.flatMap((item) => [item.at, item.to || item.at]),
    ...plan.meals.map((item) => item.at),
    ...day.water.map((item) => item.at),
    ...Object.values(day.meals).map((item) => item.at),
  ];
  const sample = [...new Set(minutes.filter((t) => inWindow(plan, t)))].sort((a, b) => a - b);
  const lines = ['estimated', 'planned', 'loggedCombined', 'recorded'];
  const colors = {
    estimated: 'solid',
    planned: 'water',
    loggedCombined: 'exercise',
    recorded: 'recorded',
  };
  const names = {
    estimated: 'combined',
    planned: 'planned',
    loggedCombined: 'loggedCombined',
    recorded: 'recorded',
  };
  if(!lines.includes(focus))focus='';
  const plotted = lines.filter(k=>(!focus||focus===k)&&(k==='recorded'?hasWater:k==='loggedCombined'?hasLog:true))
    .map((key) => {
      let path = `M ${x(sample[0])} ${y(intakeSnapshot(plan, day, sample[0] - 0.001)[key])}`;
      for (const t of sample) {
        if ((key === 'loggedCombined' || key === 'recorded') && t > now) break;
        const before = intakeSnapshot(plan, day, t - 0.001)[key],
          after = intakeSnapshot(plan, day, t)[key];
        path += ` L ${x(t)} ${y(before)} L ${x(t)} ${y(after)}`;
      }
      const end=Math.min(now,plan.bedtime);
      const measured=key==='recorded'?day.water.length:key==='loggedCombined'&&(day.water.length||Object.keys(day.meals).length);
      const dot=measured&&end>=plan.wake?`<circle cx="${x(end)}" cy="${y(intakeSnapshot(plan,day,end)[key])}" r="3.4" fill="${v(colors[key])}" stroke="var(--surface)"/>`:'';
      return `<path d="${path}"  fill="none" stroke="${v(colors[key])}" stroke-width="2" ${key === 'planned' || key === 'estimated' ? 'stroke-dasharray="5 3"' : ''}/>${dot}`;
    })
    .join('');
  return (
    `<p class="chart-unit">${focus?'Showing '+labels[names[focus]].toLowerCase()+' · ml':'Millilitres'}</p>` +
    frame.wrap(plotted, 'Cumulative estimated and logged water').replace('<svg ', '<svg tabindex="0" aria-keyshortcuts="ArrowLeft ArrowRight Home End PageUp PageDown" ') +
    (!hasWater?`<p class="caption">${hasLog?'Meal moisture logged · no plain water logged':'No water or meal logs yet'}</p>`:'') +
    `<div class="h-legend">${lines.map(key=>`<button class="water-key" data-water-line="${key}" aria-label="${focus===key?'Show all water lines':'Isolate '+labels[names[key]]}" aria-pressed="${focus===key}">${dot(colors[key],labels[names[key]])}</button>`).join('')}${plan.gym?dot('exercise',windowLabel((plan.gym.logged?'Logged':'Planned')+' training',plan.gym.start,plan.gym.end)):''}${dot('sleep',windowLabel('Taper',plan.reduced,plan.sleepAt??plan.bedtime))}</div>`
  );
}
function breakdown(plan, day) {
  const sources = (water, meals) => [
    ['water', water],
    ['milk', meals.reduce((sum, item) => sum + item.milk, 0)],
    ['solid', meals.reduce((sum, item) => sum + item.solid, 0)],
  ];
  const grouped = [
    ['Logged', sources(waterTotal(day.water), Object.values(day.meals))],
    ['Projection', sources(waterTotal(plan.water), plan.meals)],
  ];
  const total = (rows) => rows.reduce((sum, [, value]) => sum + value, 0);
  // Use largest remainders so the displayed percentages sum to 100%.
  const share = rows => {
    const sum=total(rows);
    if(!sum)return rows.map(()=>'—');
    const exact=rows.map(([,value])=>value*100/sum),whole=exact.map(Math.floor);
    const missing=100-whole.reduce((a,b)=>a+b,0);
    const order=exact.map((n,i)=>i).sort((a,b)=>(exact[b]-whole[b])-(exact[a]-whole[a]));
    for(const i of order.slice(0,missing))whole[i]++;
    return whole.map(n=>n+'%');
  };
  const max = Math.max(...grouped.map(([, rows]) => total(rows)), 1);
  const other=waterTotal(day.other||[]);
  return grouped.map(([label,rows]) => {
    const meals=label==='Logged'?Object.values(day.meals):plan.meals;
    const missing=meals.filter(m=>m.unknown).length;
    const hasData=meals.length || (label==='Logged'?day.water.length:plan.water.length);
    const percentages=share(rows);
    const amount=total(rows);
    return `<section class="h-source"><div class="section-title"><h3>${label}</h3><strong>${!hasData?'—':missing&&!amount?'Unknown':(missing?'≥ ':'')+displayMl(amount)}</strong></div>
      <div class="h-stack" aria-hidden="true">${rows.map(([key,value])=>`<i style="width:${100*value/max}%;background:${v(key)}"></i>`).join('')}</div>
      <div class="h-legend">${rows.map(([key,value],i)=>{
        const partial = key==='solid' && missing;
        const unknown = !hasData || (partial && !value) || (label==='Logged' && key==='water' && !day.water.length) || (key!=='water' && !meals.length);
        const volume = unknown?'—':(partial?'≥ ':'')+displayMl(value).replace(' ',' ');
        return dot(key,`<span>${labels[key]}</span><b>${volume}</b><small>${unknown?'—':percentages[i]}</small>`);
      }).join('')}</div>
      ${missing?`<p class="caption">Partial moisture · ${missing} of ${meals.length} meals incomplete. Shares use known amounts.</p>`:''}
    </section>`;
  }).join('') + (other ? `<p class="caption">Other beverages · ${displayMl(other)} by volume. The schedule considers them separately. Their water content is unknown.</p>` : '');
}
export function drawHydration(mode, plan, day, width, focus='') {
  if (mode === 'breakdown') return breakdown(plan, day);
  if (mode === 'cumulative') return cumulative(plan, day, width, focus);
  return distribution(plan, width);
}
export function chartReadout(mode, plan, day, minute, focus="") {
  if (mode === 'cumulative') {
    const cutoff=Math.min(minute,plan.now??minute);
    const logged=intakeSnapshot(plan,day,cutoff),projected=intakeSnapshot(plan,day,minute);
    const water=day.water.filter(w=>w.at<=cutoff);
    const drinks=(day.other||[]).filter(w=>w.at<=cutoff);
    const meals=Object.values(day.meals).filter(m=>m.at<=cutoff);
    const latest=items=>Math.max(...items.map(x=>x.at));
    const mostRecent=latest(water);
    const last=water.filter(x=>x.at===mostRecent);
    const milk=meals.reduce((a,b)=>a+b.milk,0);
    const partial=meals.some(x=>x.unknown);
    const estimatePartial=plan.meals.some(m=>m.at<=minute&&m.unknown);
    const cell=(key,value,missing,unknown)=>`<b${key===focus?' style="color:var(--accent);text-decoration:underline"':''}>${missing?'—':unknown&&!value?'?':(unknown?'≥ ':'')+displayMl(value)}</b>`;
    const active=plan.water.find(x=>x.kind==='exercise'&&x.at<=minute&&x.to>minute&&!x.logged);
    return `<span>Plain water</span>${cell('recorded',logged.recorded,!water.length)}${cell('planned',projected.planned)}
      <span>With meals</span>${cell('loggedCombined',logged.loggedCombined,!meals.length&&!water.length,partial)}${cell('estimated',projected.estimated,false,estimatePartial)}
      ${minute>cutoff?`<small>Logs through ${when(cutoff)} · later values are projections.</small>`:''}
      ${meals.length?`<small>Milk ${displayMl(milk)} · Food ${partial&&foodTotal(meals)===milk?'unknown':(partial?'≥ ':'')+displayMl(foodTotal(meals)-milk)}${partial?' · partial':''} · Last meal ${when(latest(meals))}</small>`:''}
      ${last.length?`<small>Last water · ${when(last[0].at)} · ${displayMl(waterTotal(last))}</small>`:''}
      ${drinks.length?`<small>Other drinks · ${displayMl(waterTotal(drinks))} by volume</small>`:''}
      ${active?`<small>Training · ${displayMl(active.ml*(minute-active.at)/(active.to-active.at))} of ${displayMl(active.ml)} projected across the interval.</small>`:''}`;
  }
  const items = [
    ...plan.water.map((item) => ({
      at: item.at,
      to: item.to,
      when: periodTime(item),
      text: `${item.logged ? 'Logged' : 'Planned'} ${displayMl(item.ml)} water${item.kind === 'as-needed' ? ' (example, as needed)' : ''}`,
    })),
    ...plan.meals.map((item) => ({
      at: item.at,
      when: time(item.at),
      text: `${item.name} · ${displayMl(foodTotal([item]))} estimated`,
    })),
    ...plan.markers.map((item) => ({
      at: item.at,
      when: time(item.at),
      text: `${item.doses.map((dose) => `${dose.name} ${quantity(dose.amount, dose.supplement)}`).join(', ')}`,
    })),
  ];
  const distance = (item) =>
    minute >= item.at && minute <= (item.to ?? item.at)
      ? 0
      : Math.min(Math.abs(item.at - minute), Math.abs((item.to ?? item.at) - minute));
  const closest = Math.min(...items.map(distance));
  const groups = new Map();
  for (const item of items) {
    if (distance(item) !== closest) continue;
    if (!groups.has(item.when)) groups.set(item.when, []);
    groups.get(item.when).push(item.text);
  }
  return Array.from(groups, ([when, entries]) => {
    const prefix = when === time(minute) ? '' : when + ' · ';
    return prefix + entries.join('<br>');
  }).join('<br>');
}
