import {inspectBackup,restoreChecked} from './backup.js?v=21n';
import { waterExport, waterMoments } from './analytics.js?v=21n';
import { exposure as loggedExposure } from './model.js?v=7e';
import {csv,selection,when,entryMinute} from './util.js?v=21n';
import {intakeSnapshot, routineDefaults, tripSetting} from './hydration-plan.js?v=18';
import { logRecipe } from './meals.js?v=21n';
import { nutritionView } from './nutrition.js?v=21u';
import { reveal, selectTab, notify, retire, dismiss, prepareSheet, intakeChange, refreshPlot, restoreFocus, focusInView, presentTheme } from './motion.js?v=19m';
import { localDay, nightEnd, loggedMinute } from './adaptive.js?v=21n';
import { routineEditor, saveRoutine, moveForm, volume } from './routine-ui.js?v=21n';
import { notificationSettings, setupPhone } from './notifications.js?v=18';
import { reminderPlan } from './reminder-plan.js?v=21n';
import {
  clock,
  dayKey,
  entries,
  ids,
  plan,
  planId,
  vacation,
  quantity,
  recommended,
  scenario,
  scenarios,
  supplements,
  time,
  total,
  sources,
} from './data.js?v=7e';
import { carryMarkup, renderCarry, setupCarry } from './carry.js?v=18';
import { graphMarkup, setupGraphs, trackPlot } from './graphs.js?v=21n';
import {
  activities,
  foodTotal,
  waterTotal,
  displayMl as ml,
  periodTime,
  hydrationPrefs,
} from './hydration-plan.js?v=18';
import { chartReadout, drawHydration } from './hydration-chart.js?v=21n';
import {
  preferences,
  referencesMarkup,
  isoTime,
  parseTime,
  sleepLabels,
  readingHistory,
} from './hydration-ui.js?v=21n';
import { safety, review } from './information.js?v=18';
import { icon, logo, horizon } from './visual.js?v=9';
import {
  KEY,
  read,
  decode,
  today,
  shift,
  cleanDate,
  parseDate,
  units,
  taken,
  forecast,
  previous,
  historyDoses,
  wallDoses,
  stats,
  waterPlan,
  caffeineAt,
  schedule,
} from './store.js?v=21n';

const $ = (id) => document.getElementById(id);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const dark = matchMedia('(prefers-color-scheme:dark)');
const titles = {
  home: 'Home',
  timeline: 'Timeline',
  nutrition: 'Nutrition',
  carry: 'Carry',
  analytics: 'Analytics',
  settings: 'Settings',
};
const pages = Object.keys(titles);
const panels = { kinetics: 'Kinetics', hydration: 'Water', history: 'History' };
const detailed = { carry: 'School carry' };
const pretty = (date, options) => date.toLocaleDateString('en-US', options);
const shortDate = (date) => pretty(date, { month: 'short', day: 'numeric' });
const weekdays = (date) => pretty(date, { weekday: 'long' });
const compact = (n) => n.toLocaleString('en-US');
const choose = (values, value) =>
  Object.entries(values)
    .map(([key, label]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${label}</option>`)
    .join('');
const escape = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const btn = (action, label, name) =>
  `<button class="square" data-action="${action}" aria-label="${label}">${icon(name)}</button>`;
const countDown = (at) => {
  const m = at - nowMin;
  if (m <= 0) return 'Now';
  return `in ${m >= 60 ? Math.floor(m / 60) + 'h ' : ''}${m % 60 ? (m % 60) + 'm' : ''}`.trim();
};
let now = new Date(),
  nowMin = clock(now),
  key = dayKey(now);
let storage,
  state,
  locked = false,
  savedCopy,
  conflict = false;
try {
  storage = window.localStorage;
  savedCopy = storage.getItem(KEY);
  state = read(storage, now);
} catch {
  state = read(null, now);
  locked = true;
}
const hasOriginal = locked && typeof savedCopy === 'string' && savedCopy.length > 0;
const { prefs, options, h } = state;
let session = localDay(state, now);
key = dayKey(session.date);
nowMin = session.minute;
let zone = now.getTimezoneOffset(), zoneName=Intl.DateTimeFormat().resolvedOptions().timeZone;
let restoring = false;
let undoPlan;

let { d: day, record } = today(state, session.date);
let water = waterPlan(state, day, record, now, nowMin);
const savedPanel = selection(key, 'page').panel;
let active = 'home',
  panel = Object.hasOwn(panels, savedPanel) ? savedPanel : 'kinetics',
  weekOffset = 0,
  selected = session.date,
  
  waterCursor = selection(key,'water').cursor??null,
  waterFocus=selection(key,'water').focus||'';
let toastTimer;
function toast(message, undo) {
  const toast = $('toast');
  const replacing = toast.hasChildNodes();
  toast.textContent = $('save-warning').hidden ? message : 'Temporary copy · ' + message;
  if (undo) {
    const button = document.createElement('button');
    button.textContent = 'Undo';
    button.onclick = () => {
      const keyboard = button.matches(':focus-visible');
      toast.replaceChildren();
      undo(keyboard);
    };
    toast.append(button);
  }
  notify(toast, replacing);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => retire(toast), undo ? 4700 : 2800);
}
function storageWarning() {
  const warning = $('save-warning');
  warning.hidden = false;
  warning.innerHTML = conflict
    ? 'Another tab updated your records. This copy is paused. <button data-action="export">Export copy</button><button data-action="reload">Load latest</button>'
    : 'Changes are temporary. <button data-action="export">Export copy</button>' +
      (locked ? 'Open Settings to restore a backup.' : '<button data-action="retry-save">Retry</button>');
}
function save() {
  if (locked || conflict) return storageWarning();
  try {
    if (storage.getItem(KEY) !== savedCopy) {
      conflict = true;
      return storageWarning();
    }
    const next = JSON.stringify(state);
    if (next !== savedCopy) storage.setItem(KEY, next);
    savedCopy = next;
    $('save-warning').hidden = true;
  } catch {
    return storageWarning();
  }
  phone.sync();
}
function sync() {
  ({ d: day, record } = today(state, session.date));
  water = waterPlan(state, day, record, now, nowMin);
}
function persist() {
  const before = water;
  sync();
  if (before.now === water.now && !restoring) {
    const changed = before.remaining.filter(
      (old) =>
        !old.manual &&
        !record.water.some((v) => v.slot === old.slot) &&
        !day.waterMoves?.[old.slot] &&
        !water.remaining.some((v) => v.slot === old.slot && v.ml === old.ml && v.at === old.at),
    );
    const doses = before.markers
      .flatMap((x) => x.doses)
      .filter(
        (x) =>
          !x.logged &&
          !day.checks[x.id] &&
          !day.skip[x.id] &&
          !day.moves?.[x.id] &&
          x.id !== 'k2' &&
          units(day).some((n) => n.id === x.id && n.minute !== x.minute),
      );
    if (changed.length || doses.length) undoPlan = { changed, doses };
  }

  save();
}
function appearance() {
  const light = presentTheme(options.theme);
  for (const sid of ids)
    document.documentElement.style.setProperty(
      '--graph-' + sid,
      supplements[sid][light ? 'color' : 'dark'],
    );
  if (active === 'home')
    document.body.dataset.phase =
      nowMin < 330 || nowMin >= 1140 ? 'night' : nowMin < 480 || nowMin >= 990 ? 'twilight' : 'day';
}
const carryList = () => entries(schedule(day)).filter((x) => x.carry && !day.skip[x.id] && !day.checks[x.id]);
$('carry').innerHTML = `<div id="school-kit">${carryMarkup()}</div><div id="trip-kit" hidden></div>`;
$('kinetics').innerHTML = graphMarkup();
const paint = setupCarry($('carry'), () => ({ list: carryList(), prefs }));
const updateGraphs = setupGraphs($('kinetics'), (comparison, basis) => ({
  list: basis === 'plan' ? entries(schedule(day)) : forecast(day, nowMin, basis === 'logged'),
  planned: entries(schedule(day)),
  recent: Array.from({length:28}, (_,i)=>{
    const date=shift(session.date,i-27), record=state.days[dayKey(date)];
    return {date:shortDate(date), doses:wallDoses(record)};
  }),
  wake: water.routine.wake,
  bed: day.bed,
  prefs,
  prev: previous(state, session.date),
  now: nowMin,
  id: planId(day),
  comparison: scenario(comparison) ? entries(plan(comparison, day)) : null,
}), refreshPlot, focusInView);
function renderGraphs(){$('kinetics').dataset.day=key;updateGraphs()}
$('nav').innerHTML = pages
  .filter((page) => !['carry', 'settings'].includes(page))
  .map((page) => `<button data-go="${page}">${icon(page, 23)}${titles[page]}</button>`)
  .join('');
$('analysis-tabs').innerHTML = Object.entries(panels)
  .map(([page, label]) => `<button data-go="${page}">${label}</button>`)
  .join('');
function header() {
  const home = active === 'home';
  const title = active === 'carry' && day.vacation ? 'Travel kit' : detailed[active] || titles[active];
  const scheduleName = scenario(planId(day)).name;
  const scenarioButton = `<button class="scenario" data-action="scenario" aria-haspopup="dialog"><i></i>${scheduleName === 'Sunday' ? 'Sunday plan' : scheduleName}${icon('down', 16)}</button>`;
  if (active === 'carry' || active === 'settings') {
    $('mast').innerHTML = `<div class="subhead"><div class="back-heading"><button data-go="home" aria-label="Back to Home">${icon('back',22)}</button><h1>${title}</h1></div>${active === 'carry' ? scenarioButton : ''}</div>`;
    return;
  }
  $('mast').innerHTML = home
    ? `<div class="brand-row"><span class="brand">${logo}Lorenzo Stack</span>
    <div class="clock"><button data-go="carry" aria-label="${day.vacation ? 'Travel kit' : 'School carry'}">${icon('bag', 19)}<span>${day.vacation ? 'Kit' : 'Carry'}</span></button><button data-go="settings" aria-label="Settings">${icon('gear',21)}</button></div></div>
    <div class="hero-copy">${horizon}<div class="eyebrow">${weekdays(session.date)}${nowMin>=1440?' · Overnight':''}</div><h1>${pretty(session.date, { month: 'long', day: 'numeric' })}</h1><div class="day-actions">${scenarioButton}<button class="edit-day" data-action="activity" aria-label="Edit today’s routine">${icon('edit',16)}Edit routine</button></div></div>`
    : `<div class="subhead"><h1${active === 'analytics' ? ' aria-label="Analytics, '+panels[panel]+'"' : ''}>${title}</h1>${active === 'analytics' && panel === 'history' ? (dayKey(selected) === key ? '' : '<button class="text" data-action="today">Today</button>') : scenarioButton}</div>`;
}
function scenarioSheet() {
  const regular = scenarios.map((item) => {
    const selected = !day.vacation && day.id === item.id;
    const hint = recommended(session.date) === item.id ? '<small>Today’s default</small>' : '';
    return `<button class="choice" data-scenario="${item.id}" aria-pressed="${selected}">
      <span>${item.name}${hint}</span>${selected ? icon('check') : ''}</button>`;
  });
  modal(
    'Choose a schedule',
    `<button class="trip-choice" data-action="vacation" role="switch" aria-checked="${day.vacation}">
      <span>Vacation<small>Creatine, D3 + K2, B complex and magnesium</small></span><i></i>
    </button>
    <p class="caption">${day.vacation ? 'Choosing a daily plan below ends vacation.' : 'Vacation · Wake at '+time(routineDefaults(state,true).wake)+' local time, every day until switched off.'}</p>
    <div class="section-title"><h3>Today only</h3></div>
    <div class="list">${regular.join('')}</div>`,
  );
}
function modal(title, content) {
  $('toast').replaceChildren();
  const sheet = $('sheet');
  prepareSheet(sheet);
  sheet.innerHTML = `<header class="section-title"><h2 id="sheet-title">${title}</h2>${btn('close', 'Close', 'close')}</header>${content}`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function ring(type, ratio) {
  return `<span class="ring ${type}"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="31"/><circle cx="36" cy="36" r="31" pathLength="100" stroke-dasharray="${Math.min(100, ratio * 100)} 100" transform="rotate(-90 36 36)"/></svg>${icon(type, 28)}</span>`;
}
function quickWater() {
  return `<div class="quick" role="group" aria-label="Log water">${[...new Set([150, 250, h.bottle])].map((n) => `<button data-ml="${n}" aria-label="Log ${n} ml water">+${n} ml</button>`).join('')}<button data-action="drink" aria-label="Custom drink">Custom</button></div>`;
}
const doseName = (item) =>
  item.id === 'd3'
    ? 'D3 + K2'
    : item.id === 'creatine'
      ? 'Creatine monohydrate'
      : item.id === 'mg'
        ? 'Magnesium glycinate'
        : item.id === 'b'
          ? 'Methylated B complex'
          : supplements[item.supplement].name;
const doseQty = (item) =>
  item.id === 'd3' ? '5,000 IU + 100 mcg' : quantity(item.amount, item.supplement);
function logButton(data, label, done) {
  return `<button class="log-button" ${data} aria-label="${done ? 'Undo' : 'Log'} ${label}" aria-pressed="${!!done}">
    ${done ? icon('check', 19) : icon('add',16)+'Log'}</button>`;
}
function doseRow(item, d = day, date = key) {
  const done = d.checks[item.id],
    skipped = d.skip?.[item.id];
  const name = item.id === 'd3' ? 'D3 + K2' : item.id==='mg'?'Elemental magnesium':supplements[item.supplement].name;
  const role = item.id==='thea-night'?'Optional':'Planned';
  const stamp = done
    ? d.actual?.[item.id] == null
      ? 'Logged · time assumed'
      : `${active === 'timeline' ? 'Logged' : 'Logged ' + when(d.actual[item.id])} · ${quantity(d.amounts?.[item.id] ?? item.amount, item.supplement)}${item.id === 'd3' ? ' + ' + quantity(d.amounts?.k2 ?? 100, 'k2') : ''}`
    : skipped
      ? 'Skipped'
      : role + ' · ' + doseQty(item);
  const scheduled = active === 'analytics' && !done ? `${when(item.minute)} · ` : '';
  const editOnly =
    !!item.review || (!done && item.carry && item.minute < nowMin) || skipped || date !== key;
  const details = `${item.locked && !done ? 'Locked · ' : item.manual && !done ? 'Manual · ' : ''}${(item.review || (date === key && item.minute < nowMin && item.carry)) && !done && !skipped ? 'Review · ' : ''}${scheduled}${stamp}${item.extra ? ' · earlier scenario' : ''}`;
  return `<div class="dose ${done ? 'done' : ''}" data-date="${date}">
    <button data-dose="${item.id}" class="row-main" aria-label="${name}, ${details}. Edit time or details">
      <span class="glyph" style="--tint:var(--graph-${item.supplement})">${icon(['caffeine','magnesium'].includes(item.supplement) ? 'tablet' : 'pill', 21)}</span>
      <span>${name}${editOnly ? '' : icon('next', 13)}<small>${details.replace(/ (mg|mcg|IU|g|capsule)\b/g,' $1').replaceAll(' + ', ' + ')}</small></span>
      ${editOnly ? '<span class="edit-action">Edit</span>' : ''}
    </button>
    ${editOnly ? '' : logButton(`data-check="${item.id}"`, name, done)}</div>`;
}
function progress() {
  const { done, count } = stats(day);
  return `<div class="progress"><button data-go="timeline" data-filter="pill">${ring('pill', done / count)}<span>Supplements<strong data-count="${done}">${done}<em> / ${count}</em></strong></span></button>
    <button data-go="hydration">${ring('water', water.recorded / water.target)}<span>Water<strong><span id="water-number">${compact(water.recorded)}</span><em> ml</em></strong></span></button></div>`;
}
function eventsOfDay() {
  const events = [];
  for (const group of schedule(day)) {
    for (const item of group.doses.filter((x) => x.id !== 'k2')) {
      const at = loggedMinute(day, item.id) ?? item.minute;
      let block = events.find((e) => e.at === at && e.title === group.title);
      if (!block) {
        block = { at, type: 'pill', title: group.title, items: [] };
        events.push(block);
      }
      block.items.push(item);
    }
  }
  for (const item of units(day).filter((x) => x.extra))
    events.push({
      at: loggedMinute(day, item.id) ?? item.minute,
      type: 'pill',
      title: 'Earlier scenario',
      items: [item],
    });
  for (const m of water.mealRows) events.push({ at: m.at, title: m.name, type: 'meal', meal: m });
  for (const w of water.periods)
    events.push({
      ...w,
      type: 'water',
      title:
        w.kind === 'exercise'
          ? 'Training water'
          : w.kind === 'recovery'
            ? 'Recovery water'
            : w.name === 'Before training'
              ? 'Pre-gym water'
              : 'Water',
    });
  const linked = new Set(water.periods.map((w) => w.index));
  for (const kind of ['water', 'other']) {
    record[kind].forEach((drink, index) => {
      if (kind === 'water' && linked.has(index)) return;
      events.push({
        at: water.record[kind][index].at,
        title: ml(drink.ml) + (kind === 'other' ? ' beverage' : ' water'),
        type: 'logged',
        kind,
        index,
      });
    });
  }
  if (water.gym) events.push({ at: water.gym.start, to: water.gym.end, title: 'Gym', type: 'gym' });
  events.push({ at: day.bed, title: 'Bedtime', type: 'sleep' });
  return events.sort((a, b) => a.at - b.at);
}
function eventTitle(e) {
  if (e.type === 'water')
    return `${e.title} · ${ml(e.ml)}${e.kind === 'as-needed' ? ' as needed' : e.to ? ' over session' : ''}`;
  if (e.type === 'pill')
    return e.items
      .filter((x) => !day.checks[x.id] && !day.skip[x.id])
      .map(doseName)
      .join(' + ');
  return e.title;
}
function home() {
  const events = eventsOfDay();
  const next = events.find((e) => e.type === 'pill' && e.at >= nowMin && pendingEvent(e));
  const upcoming = next
    ? events
        .filter((e) => e.type === 'pill' && e.at === next.at)
        .flatMap((e) => e.items)
        .filter((item) => !item.review && !day.checks[item.id] && !day.skip[item.id])
    : [];
  const nextWater = water.next;
  const later = events
    .filter(
      (e) =>
        e.at >= nowMin &&
        !(e.type === 'pill' && e.at === next?.at) &&
        e.type !== 'water' &&
        e.type !== 'logged' &&
        pendingEvent(e),
    )
    .slice(0, 3);
  const summary = stats(day);
  const bedtimeCaffeine = caffeineAt(state, session.date, forecast(day, nowMin), day.bed);
  const nextBlock = next
    ? `<div class="section-title next-title"><h2>Next dose${upcoming.length > 1 ? 's' : ''}</h2><time>${icon('clock',15)}${time(next.at)}<span>${countDown(next.at)}</span></time></div>
       <div class="surface group next-doses">${upcoming.map((x) => doseRow(x)).join('')}</div>`
    : `<button class="agenda surface day-status" data-go="timeline" data-filter="pill">${icon(summary.done === summary.count ? 'check' : 'timeline')}<span>${summary.done === summary.count ? 'All doses logged' : 'No upcoming doses'}</span>${icon('next',16)}</button>`;
  const showReminder = water.routine.bathroom && nowMin >= day.bed - 30 && nowMin < day.bed;
  const expanded = $('home').querySelector('#why')?.open;
  const flags = units(day).filter(
    (x) =>
      !day.checks[x.id] &&
      !day.skip[x.id] &&
      (x.review || (x.supplement === 'caffeine' && x.minute < nowMin)),
  );
  const reasons = [
    ...new Set([
      ...water.reasons,
      ...flags.map((x) => doseName(x) + ' · ' + (x.review || 'Time passed. No catch-up suggested.')),
      ...water.remaining.filter((x) => x.warning).map((x) => time(x.at) + ' · ' + x.warning),
    ]),
  ];
  const first = flags.find((x) => x.minute >= nowMin) ?? flags[0];
  $('home').innerHTML = `${progress()}
 <div class="water-shortcut hydration-box">
   <button class="water-next" data-go="timeline" data-filter="water" ${nextWater ? `data-at="${nextWater.at}"` : ""}>
     <strong>${icon('water',17)}${nextWater?.to ? 'Training' : 'Next drink'}</strong><span>${nextWater ? `${periodTime(nextWater)} · ${ml(nextWater.ml)}${nextWater.kind === 'as-needed' ? ' if needed' : ''}` : 'None planned'}</span>${icon('next',14)}
   </button>
   ${quickWater()}
 </div>
 <div class="routine-line">${day.paused ? '<p class="caption">Adaptive timing paused</p>' : ''}
 ${first ? `<button class="review-dose" data-date="${key}" data-dose="${first.id}">${icon('info',18)}Review ${doseName(first)} · ${time(first.minute)} ${icon('next', 16)}</button>` : ''}
</div>
    ${showReminder ? '<p class="notice">Bathroom reminder before bed</p>' : ''}
    <div class="columns">
    <div>${nextBlock}
    </div><div>${later.length ? `<div class="section-title later-title"><h2>Later today</h2></div>` : ''}
      <div class="surface group later-list">${later.length ? later.map((e) => `<button class="agenda" data-go="timeline" data-at="${e.at}"><i class="event-symbol e-${e.type}">${icon(e.type, 19)}</i><span>${eventTitle(e)}</span><time>${time(e.at)}</time></button>`).join('') : `<button class="agenda" data-go="history">${icon('calendar')}<span>Review your week</span>${icon('next', 16)}</button>`}</div>
      <div class="surface group home-details" ${!reasons.length && bedtimeCaffeine < 0.05 && later.some(e=>e.type==="sleep") ? "hidden":""}>
      ${later.some(e => e.type === 'sleep') ? '' : `<div class="day-summary">${icon('sleep',18)}Bedtime<time>${time(day.bed)}</time></div>`}
 ${reasons.length ? `<details id="why" ${expanded ? 'open' : ''}><summary>Plan adjustments</summary>
 ${reasons.map((x) => `<p>${x}</p>`).join('')}
 </details>` : ''}
      ${bedtimeCaffeine >= 0.05 ? `<button class="agenda" data-go="kinetics">${icon('analytics')}<span>Bedtime caffeine <small>Logged + upcoming</small></span>~${bedtimeCaffeine.toFixed(1)} mg</button>` : ''}</div>
    </div></div>`;
}
function totals(d) {
  const items = entries(schedule(d)),
    logged = taken(d);
  return `<details><summary>Daily totals</summary><table role="table" class="dose-summary"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Supplement</th><th role="columnheader" scope="col">Plan</th><th role="columnheader" scope="col">Logged</th></tr></thead><tbody role="rowgroup">${ids.map((id) => `<tr role="row"><td role="cell">${supplements[id].name}</td><td role="cell">${quantity(total(items, id), id)}</td><td role="cell">${quantity(total(logged, id), id)}</td></tr>`).join('')}</tbody></table><p class="caption">Magnesium shows the separate tablets. Each B capsule adds 10 mg on the cited label.</p></details>`;
}
// Keep the split fixed while the user works. A minute tick must never fold
// the row under their finger. Now and tab entry bring it up to date.
let timelineFilter = 'all';
let showEarlier = false;
let timelineStart = 0;
let timelinePosition;
function pendingEvent(e) {
  if (e.type === 'gym' && record.training) return false;
  if (e.skipped || e.warning || e.meal?.skipped) return false;
  if (e.items) return e.items.some((x) => !x.review && !day.checks[x.id] && !day.skip[x.id]);
  if (e.meal) return !record.meals[e.meal.id];
  if (e.type === 'water') return e.index < 0;
  return e.type !== 'logged';
}

function agendaGroups() {
  const groups = [];
  for (const event of eventsOfDay()) {
    const type = event.type === 'logged' ? 'water' : event.type;
    if (timelineFilter !== 'all' && timelineFilter !== type) continue;
    if (groups.at(-1)?.at !== event.at) groups.push({ at: event.at, events: [] });
    groups.at(-1).events.push(event);
  }
  return groups;
}

function focusDay(filter = 'all') {
  timelineFilter = filter;
  showEarlier = false;
  // Show the entire short supplement list, including morning checks.
  if (filter === 'pill') showEarlier = true;

}

function agendaRow(e) {
  if (e.items) return e.items.map((item) => doseRow(item)).join('');
  const type = e.type === 'logged' ? 'water' : e.type;
  const color = { gym: 'h-exercise', water: 'aqua', meal: 'h-solid', sleep: 'h-sleep' }[type];
  let title = e.title,
    detail = '',
    action = '',
    control = '',
    done = false;
  if (e.meal) {
    const saved = record.meals[e.meal.id];
    done = !!saved;
    const recipe = saved?.recipe ?? e.meal.recipe;
    const name = recipe?.name;
    detail = [saved ? 'Logged' : e.meal.skipped ? 'Skipped' : '',
      name && name !== title ? escape(name) : ''].filter(Boolean).join(' · ');
    action = `data-edit-meal="${e.meal.id}"`;
    control = e.meal.skipped ? '' : logButton(`data-meal="${e.meal.id}"`, e.title, done);
  } else if (type === 'water') {
    done = e.index >= 0;
    if (done) {
      const kind = e.type === 'logged' ? e.kind : 'water';
      const drink = record[kind][e.index];
      title = kind === 'other' ? 'Other drink' : 'Water';
      detail = `${ml(drink.ml)} · Logged`;
      action = `data-drink="${kind}" data-index="${e.index}" data-date="${key}"`;
    } else {
      const timing = e.to ? ` by ${time(e.to)}` : e.kind === 'as-needed' ? ' as needed' : '';
      detail =
        (e.skipped ? 'Skipped · ' : e.locked ? 'Locked · ' : e.manual ? 'Manual · ' : '') +
        ml(e.ml) +
        timing +
        (e.warning ? ' · Review' : '');
      action = `data-log="${e.ml}" data-at="${e.at}" data-period="${e.slot}"`;
      control =
        e.skipped || e.warning
          ? ''
          : logButton(`data-ml="${e.ml}" data-period="${e.slot}"`, ml(e.ml) + ' water', false);
    }
  } else if (type === 'gym') {
    done = !!record.training;
    detail = (done ? 'Completed · ' : 'Until ') + time(e.to);
    action = 'data-action="activity"';
  } else if (type === 'sleep') {
    action = 'data-action="bedtime"';
  }
  return `<div class="dose ${done ? 'done' : ''}">
    <button class="row-main" ${action}>
      <span class="glyph" style="--tint:var(--${color})">${icon(type, 19)}</span>
      <span>${title}${control ? icon('next', 13) : ''}${detail ? `<small>${detail}</small>` : ''}</span>
      ${control ? '' : `<span class="edit-action">${done ? icon('check', 16) : ''} Edit</span>`}
    </button>${control}</div>`;
}

function agendaStop(group, next) {
  const { at, events } = group;
  const ongoing = events.some((e) => e.to && at <= nowMin && nowMin < e.to && pendingEvent(e));
  const current = group === next;
  const overdue = at < nowMin && events.some(e=>e.items?.some(x=>!day.checks[x.id] && !day.skip[x.id]) || (e.meal && !record.meals[e.meal.id] && !e.meal.skipped));
  const status = ongoing
    ? 'In progress'
    : current
      ? at === nowMin
        ? 'Now'
        : 'Up next · ' + countDown(at)
      : overdue ? 'Not logged' : '';
  const done = events.every(e => {
    if (e.items) return e.items.every(x => day.checks[x.id]);
    if (e.meal) return !!record.meals[e.meal.id];
    if (e.type === 'gym') return !!record.training;
    return e.type === 'logged';
  });
  return `<article data-minute="${at}" class="moment ${overdue && !ongoing ? 'unlogged' : ''} ${current || ongoing ? 'current' : ''} ${done ? 'finished' : ''}">
    <div class="when"><time datetime="${isoTime(at)}">${time(at)}</time>${status ? `<span>${status}</span>` : ''}</div>
    <div class="stop-rows">${events.map(agendaRow).join('')}</div>
    </article>`;
}

function updateTimelineClock() {
  const label = $('timeline-clock');
  if (!label) return;
  label.textContent = time(nowMin);
  label.parentElement.setAttribute('aria-label', 'Jump to now, ' + time(nowMin));
}
function timeline() {
  const groups = agendaGroups();
  const next = groups.find((g) => g.at >= nowMin && g.events.some(pendingEvent));
  const running = groups.find(g => g.events.some(e => e.to && e.at <= nowMin && nowMin < e.to && pendingEvent(e)));
  timelineStart = Math.max(0,Math.min(nowMin - 15, running?.at ?? nowMin));
  const earlier = groups.filter((g) => g.at < timelineStart);
  const later = groups.slice(earlier.length);
  const expanded = showEarlier;
  const filters = { all: 'All', pill: 'Doses', meal: 'Meals', water: 'Water' };
  const showDoses = timelineFilter === 'pill' || timelineFilter === 'all';
  const unseen = earlier.flatMap(g=>g.events).reduce((n,e)=>n+(e.items?.filter(x=>!day.checks[x.id]&&!day.skip[x.id]).length || (e.meal&&!record.meals[e.meal.id]&&!e.meal.skipped ? 1 : 0)),0);
  const earlierCount = earlier.flatMap(g => g.events).reduce((n,e) => n + (e.items?.length ?? 1),0);
  const mealInfo = `<span>${Object.keys(record.meals).length} logged</span><button class="text" data-action="new-meal">${icon('add',16)} ${nutrition.editing() ? 'Resume entry' : 'Add meal'}</button>`;
  const summary = stats(day);
  const info = timelineFilter === 'meal' ? mealInfo :
    timelineFilter === 'water'
      ? `<span>${ml(water.recorded)} logged</span><button class="text" data-action="drink">${icon('add', 16)} Add drink</button>`
      : timelineFilter === 'pill'
        ? `<span>${summary.done} of ${summary.count} logged</span><button class="text" data-action="routine">Edit routine</button>`
        : `<span>${summary.done}/${summary.count} doses · ${ml(water.recorded)} water</span><button class="text" data-action="activity">Edit routine</button>`;
  const saved = all('#timeline .day-tools details').map((x) => x.open);
  // Keep the bar mounted across filter changes so a second tap starts from
  // the current highlight position and leaves the active control in place.
  if (!$('timeline-events')) $('timeline').innerHTML = `<div class="day-bar">
      <div class="segment" role="group" aria-label="Show events">${Object.entries(filters)
        .map(
          ([id, label]) =>
            `<button data-show="${id}" aria-controls="timeline-events">${label}</button>`,
        )
        .join('')}</div>
      <button class="text now-button" data-action="now">Now<time id="timeline-clock"></time></button></div>
    <div id="timeline-events"></div>`;
  updateTimelineClock();
  for (const filter of all('#timeline [data-show]')) {
    filter.setAttribute('aria-pressed', filter.dataset.show === timelineFilter);
  }
  $('timeline-events').innerHTML = `
    ${info ? `<div class="day-info">${info}</div>` : ''}
    ${earlier.length ? `<button class="earlier" data-action="earlier" aria-expanded="${expanded}" aria-controls="earlier-list">${icon('down', 16)}${expanded ? 'Hide earlier' : 'Earlier today'}<span>${!expanded && unseen ? unseen+' not logged' : earlierCount+(earlierCount===1?' entry':' entries')}</span></button>` : ''}
    <div class="flow" id="earlier-list" ${expanded ? '' : 'hidden'}>${earlier.map((g) => agendaStop(g, next)).join('')}</div>
    <div class="flow" id="upcoming">${later.map((g) => agendaStop(g, next)).join('')}</div>
    ${!later.length ? `<p class="day-end">${groups.length ? 'Nothing else scheduled today.' : 'No scheduled entries today.'}</p>` : ''}
    <div class="surface group day-tools" ${timelineFilter === 'meal' ? 'hidden' : ''}>
      ${timelineFilter === 'water' ? `<button class="agenda" data-go="hydration">${icon('water')}<span>Water analysis</span>${icon('next', 16)}</button>` : showDoses ? totals(day) : ''}
      ${showDoses && otherDoses(day).length ? `<button data-action="other-dose" class="text extra-log">${icon("add",17)}Log extra dose</button>` : ''}
      ${showDoses && (Object.values(day.checks).some(Boolean)||Object.values(day.skip||{}).some(Boolean)) ? '<button data-action="reset" class="text reset-log">Clear supplement log</button>' : ''}
    </div>`;
  all('#timeline .day-tools details').forEach((x, i) => (x.open = !!saved[i]));
}
function jump(at) {
  const viewport = $('viewport');
  if (at !== undefined && +at < timelineStart && !showEarlier) {
    showEarlier = true;
    timeline();
  }
  const stop =
    at !== undefined
      ? document.querySelector(`[data-minute="${at}"]`)
      : document.querySelector('#upcoming .current') || document.querySelector('#upcoming .moment');
  if (!stop) {
    viewport.scrollTop = 0;
    return;
  }
  const top = stop.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;
  const bar = document.querySelector('.day-bar');
  const inset = parseFloat(getComputedStyle(bar).top) + bar.offsetHeight;
  viewport.scrollTop = top < Math.min(viewport.clientHeight * 0.45, 300) ? 0 : top - inset - 8;
}

function renderPack() {
  const items = carryList();
  const n = items.filter((x) => day.packed[x.id]).length;
  $('packing').hidden = !items.length;
  $('packing').querySelector('summary').innerHTML = `${icon('timeline',18)}Packing list <span aria-live="polite" aria-atomic="true">${n} of ${items.length}</span>`;
  $('packed').innerHTML =
    items
      .map(
        (x) =>
          `<label class="option"><input type="checkbox" data-pack="${x.id}" ${day.packed[x.id] ? 'checked' : ''}>${doseName(x)} · ${time(x.minute)}</label>`,
      )
      .join('') || '<p class="caption">Nothing to carry today</p>';
}
function records(date) {
  const r = state.hdays[date];
  if (!r) return '';
  return ['water', 'other']
    .flatMap((type) => (r[type] || []).map((v, i) => ({ ...v, type, i })))
    .sort((a, b) => b.at - a.at)
    .map(
      (v) =>
        `<button class="agenda" data-drink="${v.type}" data-index="${v.i}" data-date="${date}">${icon('water', 17)}<span>${ml(v.ml)} · ${v.type === 'other' ? 'Other drink' : 'Water'}</span>${when(v.at)} ${icon('edit', 16)}</button>`,
    )
    .join('');
}
function editDrink(date = key, type = 'water', index = -1, amount = '', at = nowMin, period) {
  const current = state.hdays[date]?.[type]?.[index];
  modal(
    current ? 'Edit drink' : 'Log a drink',
    `<form id="drink-form" data-type="${type}" data-index="${index}" data-date="${date}">
    <label class="field">Drink<select name="kind">${choose({ water: 'Plain water', other: 'Other beverage' }, type)}</select></label>
    <div class="fields"><label class="field">Volume (ml)<input min="1" max="5000" required type="number" inputmode="numeric" name="ml" value="${current?.ml ?? amount}"></label>
    <label class="field">Time<input type="time" name="at" required max="${date === key && nowMin < 1440 ? isoTime(nowMin) : '23:59'}" value="${isoTime(current?.at ?? Math.min(at, nowMin))}"></label></div>
    <p class="caption">${current ? (current.source === 'schedule' || current.slot ? 'Timeline entry' : 'Manual entry') + ' · ' : ''}Log milk with meals.</p>
    <button class="primary">Save drink</button>${current ? '<button class="text" name="remove" formnovalidate>Delete entry</button>' : ''}</form>`,
  );
  if (period) $('drink-form').dataset.period = period;
}
function editMeal(id) {
  const saved = record.meals[id];
  const meal = water.mealRows.find((m) => m.id === id);
  modal(
    meal.name,
    `<p class="caption">${saved ? 'Logged at' : 'Planned for'} ${when(meal.at)} · ${meal.unknown && !meal.milk && !meal.solid ? 'Unknown moisture' : (meal.unknown ? '≥ ' : '~') + ml(foodTotal([saved || meal]))} from food and milk</p>
    <form id="meal-form" data-id="${id}"><label class="field">Actual time
      <input type="time" name="at" required max="${nowMin < 1440 ? isoTime(nowMin) : '23:59'}" value="${isoTime(saved?.at ?? nowMin)}"></label>
      <div class="fields">${volume('milk', 'Water from milk (ml)', meal.milk)}${volume('solid', 'Water from food (ml)', meal.solid)}</div>
      <button class="primary">${saved ? 'Save entry' : 'Log meal'}</button>
      ${saved ? '<button class="text" name="remove" formnovalidate>Remove entry</button>' : '<button class="text" name="skip" formnovalidate>' + (meal.skipped ? 'Unskip meal' : 'Skip meal') + '</button>'}</form>
 <button class="text" type="button" data-food-edit="${id}">Edit ingredients</button>
 <button class="text" data-action="activity">Change meal time</button>`,
  );
}
function waterUI() {
  $('hydration').innerHTML =
    `<div class="section-title water-head"><div id="water-summary"></div><button class="square" data-expand="hydration" aria-label="Expand chart"></button></div>
    <h2>Cumulative water intake</h2>
    <div id="h-plot"></div>
    <div id="h-cursor-panel"><div class="section-title"><label for="h-cursor">Chart time</label><button id="water-live" class="text">Now</button><output id="h-time"></output></div>
    <input type="range" id="h-cursor"><div class="water-data"><span></span><span>Logged</span><span>Projected</span><div id="h-readout"></div></div>
    <div class="water-nav"><button id="earlier-event" class="text">‹ Previous log</button><button id="later-event" class="text">Next log ›</button></div></div>
    <div class="section-title sources-title"><h2>Water sources</h2><button class="text" data-action="drink">${icon('add',16)} Add drink</button></div>
    <div id="source-bars"></div>
    <details id="logs"><summary>Drinks & meals</summary><div id="drink-list"></div><div id="meal-list"></div></details>
    <details><summary>Sleep & energy</summary><div id="feedback"></div></details>
    ${referencesMarkup()}<button id="water-export" class="text">Export water CSV</button>`;
  $('water-live').onclick=()=>{waterCursor=null;readWater()};
  for(const [id,sign] of [['earlier-event',-1],['later-event',1]])$(id).onclick=()=>{
    const next=waterEvent(sign);
    if(next!=null){waterCursor=next;readWater()}
  };
  $('water-export').onclick=()=>{
    csv('water-'+key,waterExport(key,water,water.record,+$('h-cursor').value,waterFocus));
  };
  $('h-plot').onkeydown=e=>{
    if(!e.target.matches('.h-svg')) return;
    const t=+$('h-cursor').value,step=e.shiftKey?15:1;
    const next={ArrowLeft:t-step,ArrowRight:t+step,Home:water.wake,End:water.bedtime,
      PageUp:waterEvent(-1),PageDown:waterEvent(1)}[e.key];
    if(Number.isFinite(next)){
      e.preventDefault();
      waterCursor=Math.max(water.wake,Math.min(water.bedtime,next));
      readWater();
    }
  };
  $('h-plot').onclick=e=>{
    const line=e.target.closest('[data-water-line]')?.dataset.waterLine;
    if (line) {
      waterFocus = waterFocus === line ? '' : line;
      plotWater();
      $('h-plot').querySelector('[data-water-line="' + line + '"]').focus({preventScroll:true});
      refreshPlot($('h-plot'));
    }
  };
  trackPlot($('hydration'), $('h-plot'), '.h-svg', (svg, clientX, bounds) => {
    const x = ((clientX - bounds.left) * svg.dataset.view) / bounds.width;
    const frac = (x - svg.dataset.left) / (svg.dataset.right - svg.dataset.left);
    waterCursor = Math.round(water.wake + Math.max(0,Math.min(1,frac)) * (water.bedtime - water.wake));
    const nearest=waterEvents().sort((a,b)=>Math.abs(waterCursor-a)-Math.abs(waterCursor-b))[0];
    const tolerance=6*svg.dataset.view*(water.bedtime-water.wake)/(bounds.width*(svg.dataset.right-svg.dataset.left));
    if(nearest!=null && Math.abs(nearest-waterCursor)<=tolerance)waterCursor=nearest;
    readWater();
    const v=intakeSnapshot(water,water.record,waterCursor);
    const projected=waterCursor>water.now;
    const incomplete=(projected?water.meals:Object.values(water.record.meals)).some(m=>m.at<=waterCursor&&m.unknown);
    const hasLog=water.record.water.some(x=>x.at<=waterCursor)||Object.values(water.record.meals).some(x=>x.at<=waterCursor);
    return when(waterCursor)+' · '+(projected?'Projected':hasLog?'Logged':'No logs')+
      (projected||hasLog?' · '+ml(projected?v.planned:v.recorded)+' plain · '+(incomplete?'≥ ':'')+ml(projected?v.estimated:v.loggedCombined)+' with meals':'');
  });
  $('h-cursor').oninput = (e) => {
    waterCursor = +e.target.value;
    readWater();
  };
  let width;
  new ResizeObserver(() => {
    if ($('h-plot').clientWidth !== width) {
      width = $('h-plot').clientWidth;
      if (width) plotWater();
    }
  }).observe($('h-plot'));
}
waterUI();
function waterEvents(){
  return waterMoments(water.record).filter(t=>t>=water.wake&&t<=water.bedtime);
}
function waterEvent(sign){
  const t=+$('h-cursor').value,events=waterEvents();
  return (sign<0?events.reverse():events).find(x=>(x-t)*sign>0);
}
function readWater() {
  const { wake, bedtime } = water;
  const cursor = Math.max(wake, Math.min(bedtime, Number.isFinite(waterCursor)?waterCursor:nowMin));
  const slider = $('h-cursor');
  slider.min = wake;
  slider.max = bedtime;
  slider.value = cursor;
  slider.style.setProperty('--fraction', (slider.value - slider.min) * 100 / Math.max(1, slider.max - slider.min) + '%');
  slider.setAttribute('aria-valuetext', when(cursor));
  $('h-time').textContent = when(cursor);
  $('water-live').hidden=waterCursor==null;
  $('earlier-event').disabled=waterEvent(-1)==null;
  $('later-event').disabled=waterEvent(1)==null;
  $("earlier-event").parentElement.hidden=$("earlier-event").disabled && $("later-event").disabled;
  selection(key,'water',{cursor:waterCursor,focus:waterFocus});
  $('h-readout').innerHTML = chartReadout('cumulative', water, water.record, cursor,waterFocus);
  const line = $('h-cursor-line');
  if (line) {
    const { left, right } = line.closest('svg').dataset;
    const x = +left + ((right - left) * (cursor - wake)) / (bedtime - wake);
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
  }
}
function plotWater() {
  const chartFocused=document.activeElement?.matches('#h-plot .h-svg');
  $('h-plot').innerHTML = drawHydration('cumulative', water, water.record, $('h-plot').clientWidth,waterFocus);
  $('source-bars').innerHTML = drawHydration('breakdown', water, water.record);
  if(chartFocused)$('h-plot').querySelector('.h-svg')?.focus({preventScroll:true});
  readWater();
}
function hydration() {
  const next = water.next;
  // Widen the visual window only. Keep adaptive planning, original wake and bedtime unchanged.
  const times=waterMoments(water.record);
  water={...water,wake:Math.min(water.wake,...times),bedtime:Math.max(water.bedtime,...times)};
  $('water-summary').innerHTML =
    `<div class="water-stats"><div><span>Water logged</span><strong>${water.record.water.length?ml(water.recorded):'—'}</strong></div>
      <div><span>Still planned</span><strong>${ml(Math.max(0, water.forecast - water.recorded))}</strong></div></div>
    ${next ? `<button class="text h-next" data-go="timeline" data-filter="water" data-at="${next.at}">Next · ${periodTime(next)} · ${ml(next.ml)}${next.kind==='as-needed'?' if needed':''} ${icon('next',14)}</button>` : ''}`;
  $('drink-list').innerHTML = records(key);
  $('meal-list').innerHTML = water.mealRows
    .map(
      (m) =>
        `<label class="option"><input type="checkbox" data-meal="${m.id}" ${m.skipped ? 'disabled' : ''} ${record.meals[m.id] ? 'checked' : ''}>${m.name} · ${m.skipped ? 'Skipped' : m.unknown && !m.milk && !m.solid?'Water unknown':(m.unknown?'≥ ':'~') + ml(m.milk + m.solid)}</label><button class="text" data-edit-meal="${m.id}" aria-label="Edit ${m.name}">Edit</button>`,
    )
    .join('');
  const optional=waterTotal(water.remaining.filter(w=>w.kind==='as-needed'));
  const training=waterTotal(water.remaining.filter(w=>w.kind==='exercise'));
  const delta=water.forecast-water.target;
  $('h-total-water').textContent = [
    `Base plan · ${ml(water.target)} plain water. Projection · ${ml(water.forecast)} (${delta>0?'+':''}${ml(delta)}).`,
    `Taper · ${when(water.reduced)}–${when(water.sleepAt)}. No catch-up for missed breaks.`,
    water.routine.adaptive?'Recent drinks affect timing and size for 75 minutes.':'Automatic adjustments paused. Conflicting reminders stay off.',
    water.remaining.some(w=>w.warning)?'Drinks awaiting review are excluded.':'',
    optional?`Includes ${ml(optional)} as needed.`:'',
    water.gym?`Training still planned · ${ml(training)}. Extra setting · ${water.routine.extra>0?'+':''}${ml(water.routine.extra)}.`:'',
    ...water.reasons,
  ].filter(Boolean).join(' ');
  const prev = state.hdays[dayKey(shift(session.date, -1))];
  $('feedback').innerHTML =
    `<div class="fields"><label class="field">Bathroom trips last night<select id="sleep">${choose({ '': 'Unrecorded', ...sleepLabels }, prev?.sleep)}</select></label>
    <label class="field">Energy today<select id="energy">${choose({ '': 'Unrecorded', 1: '1 · Low', 2: '2', 3: '3', 4: '4', 5: '5 · High' }, String(record.energy ?? ''))}</select></label></div>
    <p class="caption">${readingHistory(state.hdays)}</p>`;
  plotWater();
}
// A wide trends table scrolls inside its own bounds. Keep it out of the
// keyboard sequence when all four columns fit.
const trendObserver = typeof ResizeObserver === 'function' && new ResizeObserver(entries => {
  for (const {target} of entries) target.tabIndex = target.scrollWidth > target.clientWidth + 1 ? 0 : -1;
});
function historyView() {
  if (trendObserver) trendObserver.disconnect();
  const end = shift(session.date, -weekOffset * 7);
  const week = Array.from({ length: 7 }, (_, i) => shift(end, i - 6));
  const trendsOpen=$('week-trends')?.open;
  const showYear=week[0].getFullYear()!==session.date.getFullYear();
  const stamp=date=>showYear?shortDate(date)+', '+date.getFullYear():shortDate(date);
  const rows = week.map(date=>{
    const k=dayKey(date),d=state.days[k],r=state.hdays[k];
    const doses=d?taken(d):[],summary=d?stats(d):null;
    const meals=Object.values(r?.meals||{});
    return {date,k,summary,plan:d,doses,extras:d?units(d).filter(x=>x.extra).length:0,
      water:r?.water?.length?waterTotal(r.water):null,other:r?.other?.length?waterTotal(r.other):null,
      moisture:meals.length?foodTotal(meals):null,partial:meals.some(m=>m.unknown),energy:r?.energy,sleep:sleepLabels[r?.sleep]};
  });
  const done=rows.reduce((a,v)=>a+(v.summary?.done||0),0);
  const count=rows.reduce((a,v)=>a+(v.summary?.count||0),0);
  const drinks=rows.filter(x=>x.water!=null);
  const weekly=rows.flatMap(row=>row.doses);
  const volume=(n,partial=false)=>n==null?'—':partial&&!n?'Unknown':(partial?'≥ ':'')+ml(n);
  const sum=name=>rows.some(r=>r[name]!=null)?rows.reduce((a,r)=>a+(r[name]||0),0):null;
  const days = rows.map(({date,k,summary,water,other}) => {
    const label=stamp(date)+', '+(summary?summary.percent+'% logged':'no saved plan')+', '+(water==null?'no plain water log':ml(water)+' plain water')+(other!=null?', '+ml(other)+' other drinks':'');
    return `<button aria-label="${label}" data-day="${k}" aria-pressed="${dayKey(selected)===k}">${weekdays(date).slice(0,1)}<b style="--progress:${summary?.percent||0}%">${date.getDate()}</b><small>${summary?summary.percent+'%':'–'}</small></button>`;
  });
  const k = dayKey(selected),
    d = state.days[k],
    r = state.hdays[k];
  const logs = records(k);
  const dayRows=rows.find(x=>x.k===k);
  const mealLogs=Object.values(r?.meals||{});
  const {current, historical}=historyDoses(state,selected);
  const half=Number.isFinite(d?.half)&&d.half>=2&&d.half<=9?d.half:prefs.half;
  const bedtimeAmount=d?loggedExposure([...historical,...current],'caffeine',d.bed??1290,half):null;
  const emptyDay = !d && !logs && !Object.keys(r?.meals||{}).length && !r?.sleep && !r?.energy;
  const showCaffeine = d && (historical.length || total(current, 'caffeine') > 0);
  $('history').innerHTML =
    `<div class="section-title">${btn('prev', 'Previous week', 'back')}<h3><span>${stamp(week[0])}</span> – <span>${stamp(end)}</span></h3>${weekOffset ? btn('next', 'Next week', 'next') : '<span style="width:44px"></span>'}</div>
    <div class="week">${days.join('')}</div>

    <h3 class="week-title">Week totals</h3>
    <div class="weekly"><span>Doses<b>${count?done+' / '+count:'—'}</b></span><span>Plain water<b>${volume(sum('water'))}</b></span><span>Caffeine<b>${weekly.length?total(weekly,'caffeine')+' mg':'—'}</b></span></div>
    <p class="caption">Water logged on ${drinks.length}/7 days. Caffeine from supplements only.${sum('other')!=null?' Other drinks · '+ml(sum('other'))+'.':''}${sum('moisture')!=null?' Meal water · '+volume(sum('moisture'),rows.some(x=>x.partial))+'.':''}</p>
    <div class="section-title daily-log"><h2>Daily log</h2><input aria-label="Choose record date" type="date" id="record-date" value="${cleanDate(selected)}" max="${cleanDate(session.date)}"></div>
    <div id="history-entries">
    ${
      d
        ? `<h3 class="log-plan">${icon('pill',16)}${scenario(planId(d)).name} · ${stats(d).done} of ${stats(d).count} planned doses logged${dayRows?.extras?' · '+dayRows.extras+' additional':''}</h3><p class="caption" ${showCaffeine ? '' : 'hidden'}>Supplement caffeine · ${total(current,'caffeine')} mg · ≈ ${bedtimeAmount>0&&bedtimeAmount<.1?'&lt;0.1':bedtimeAmount.toFixed(1)} mg at bedtime · ${half} h model · logs only${historical.length?' including yesterday':''}</p>
        ${units(d)
      .map((x) => doseRow(x, d, k))
      .join('')}${totals(d)}`
        : emptyDay ? '<p class="caption">No entries for this day</p>' : ''
    }
    <div class="section-title"><h3 class="log-drinks">${icon('water',16)}${r?.other?.length ? "Drinks" : "Water"}${logs ? " · "+ml(waterTotal(r?.water||[])+waterTotal(r?.other||[])) : emptyDay?"":" · No drinks logged"}</h3><button class="text" data-add-past="${k}">Add drink</button></div>${logs || ''}
    <p class="caption">${[Object.keys(r?.meals||{}).length?'Meal water · '+volume(foodTotal(mealLogs),mealLogs.some(m=>m.unknown))+(mealLogs.some(m=>m.unknown)?' · partial':''):'',r?.energy?'Energy '+r.energy+'/5':'',sleepLabels[r?.sleep]].filter(Boolean).join(' · ')}</p>
    </div>
    <details id="week-trends" ${trendsOpen?'open':''}><summary>Daily trends</summary>
    <div class="trend-scroll" role="region" aria-label="Weekly records" tabindex="0"><table class="trend-grid"><thead><tr><th>Day</th><th>Water</th><th>Meal water</th><th>Caffeine</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${shortDate(x.date)}</td><td>${volume(x.water)}</td><td>${volume(x.moisture,x.partial)}</td><td>${x.doses.length?total(x.doses,'caffeine')+' mg':'—'}</td></tr>`).join('')}</tbody></table>
    </div>
    <p class="caption">≥ Partial meal water · — No log. Dose progress counts scheduled doses. Additional doses appear in intake totals.</p>
    ${rows.map(x=>{
      const amounts=ids.filter(id=>total(x.doses,id)>0).map(id=>supplements[id].name+' '+quantity(total(x.doses,id),id));
      const notes=[x.summary?x.summary.done+'/'+x.summary.count+' scheduled · '+x.extras+' additional':'No plan',
        x.energy?'Energy '+x.energy+'/5':'',x.sleep,x.other!=null?volume(x.other)+' other drinks':'',...amounts].filter(Boolean);
      if(notes.length===1&&!x.summary&&x.water==null&&x.moisture==null)return '';
      return `<p class="caption"><b>${shortDate(x.date)}</b> · ${notes.join(' · ')}</p>`;
    }).join('')}
    <button class="text" id="week-export">Export week CSV</button></details>`;
  const trends = $('week-trends').querySelector('.trend-scroll');
  if (trendObserver) trendObserver.observe(trends);
  // Touch WebKit does not always scroll a focusable overflow region on
  // arrow keys. Move one column and keep the date pinned in view.
  trends.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta || trends.scrollWidth <= trends.clientWidth) return;
    event.preventDefault();
    trends.scrollLeft += delta * Math.round(trends.scrollWidth / 4);
  };
  $('week-export').onclick=()=>csv('history-'+cleanDate(end),[
    ['Date','Routine','Scheduled doses','Scheduled logged','Additional logs','Plain water ml','Other beverages ml','Meal water ml','Partial meal','Energy /5','Sleep',...ids.map(id=>supplements[id].name+' ('+supplements[id].unit+')')],
    ...rows.map(x=>[cleanDate(x.date),x.plan?planId(x.plan):null,x.summary?.count,x.summary?.done,x.plan?x.extras:null,
      x.water,x.other,x.moisture,x.moisture!=null?x.partial:null,x.energy,x.sleep,...ids.map(id=>x.doses.length?total(x.doses,id):null)])
  ]);
}
const canVibrate = typeof navigator.vibrate === 'function';
const feedbackKey = 'lorenzo-log-haptics';
function confirmLog() {
  if (!canVibrate || !$('log-haptics')?.checked || !$('save-warning').hidden) return;
  try { navigator.vibrate(10); } catch { /* Optional device feedback. */ }
}
function settingsUI() {
  $('settings').innerHTML =
    `<div class="surface group preferences">
    <h2 class="pref-title">${icon("midday",19)}${canVibrate ? 'Appearance & feedback' : 'Appearance'}</h2>
    <div class="segment">${['dark', 'light', 'system'].map((theme) => `<button data-theme-choice="${theme}">${theme[0].toUpperCase() + theme.slice(1)}</button>`).join('')}</div>
    ${canVibrate ? '<label class="option"><input id="log-haptics" type="checkbox">Vibrate when logging</label>' : ''}
    </div><div class="surface group preferences">
    ${notificationSettings}</div><div class="section-title"><h2 class="pref-title">${icon("clock",19)}<span id="routine-default-title">Routine defaults</span></h2></div><div class="surface group"><p class="caption" id="trip-default-note" hidden>Vacation times and training stay separate. Bottle size and food portions apply to every day.</p><details><summary>Supplement times</summary><div class="fields">${Object.entries(
      {
        breakfast: 'Morning stack',
        morning: 'Morning focus',
        midday: 'Midday focus',
        evening: 'Evening stack',
      },
    )
      .map(([id, label]) => `<label class="field">${label}<input type="time" data-slot="${id}"></label>`)
      .join('')}</div>
      <label class="option"><input type="checkbox" data-pref="evening">Evening L-theanine</label>
      <label class="option"><input type="checkbox" data-pref="early">Early Sunday tyrosine</label>
      <p class="caption">Local time · <span id="zone-name">${escape(zoneName)}</span></p>
    </details>${preferences()}
    <details><summary>Inventory & refills</summary><p class="caption">Enter remaining stock. Logging a dose updates the balance and refill date.</p><div id="stock"></div></details>
    </div>
    <div class="section-title"><h2 class="pref-title">${icon("info",19)}Health &amp; safety</h2></div>
    <div class="surface group"><details><summary>Prescription review</summary><label class="field">Medication names, optional<input type="text" id="medication" maxlength="200" autocomplete="off" value="${escape(options.medicine)}"></label>
    <div id="review"></div><p class="caption">Included in backups. Check interactions with a pharmacist.</p></details>
    ${safety()}</div>
    <div class="section-title"><h2 class="pref-title">${icon("bookmark",19)}Your data</h2></div><div class="surface group"><p class="caption device-note">Logs are stored on this device.</p>
    ${hasOriginal ? '<button class="agenda" data-action="export-original"><span>Save unreadable original</span>'+icon('next', 16)+'</button>' : ''}
    <button class="agenda" data-action="export"><span>${locked ? 'Save temporary copy' : 'Export local backup'}</span>${icon('next', 16)}</button>
    <button class="agenda" data-action="import"><span>Restore backup</span>${icon('next', 16)}</button><input hidden type="file" accept=".json,application/json" id="restore">
    <p id="offline" class="caption"></p><p class="caption">Build ${escape(new URL(import.meta.url).searchParams.get("v")||"local")}</p></div>`;
}
settingsUI();
if (canVibrate) {
  const feedback = $('log-haptics');
  try { feedback.checked = storage.getItem(feedbackKey) === '1'; } catch {}
  feedback.onchange = () => {
    try { storage.setItem(feedbackKey, feedback.checked ? '1' : '0'); } catch {}
  };
}
const phone = setupPhone((choices) => reminderPlan(state, day, water, choices, session.date), toast, () => !conflict && !locked && $('save-warning').hidden);

function controls() {
  const base=routineDefaults(state,day.vacation);
  $('routine-default-title').textContent=day.vacation?'Vacation defaults':'Routine defaults';
  $('trip-default-note').hidden=!day.vacation;
  for (const input of all('[data-pref]')) {
    const v = prefs[input.dataset.pref];
    if (input.type === 'checkbox') input.checked = v;
    else input.value = v;
  }
  for (const input of all('[data-hpref]')) {
    const v = base[input.dataset.hpref];
    if (input.type === 'checkbox') input.checked = v;
    else input.value = input.type === 'time' ? isoTime(v) : v;
  }
  for (const input of all('[data-slot]')) {
    const name=input.dataset.slot;
    const focus=['morning','midday'].includes(name);
    input.closest('label').hidden=day.vacation&&focus;
    input.value=isoTime(focus?prefs.times[name]:name==='breakfast'?base.breakfastDose:base.evening);
  }
  for (const button of all('[data-theme-choice]'))
    button.setAttribute('aria-pressed', options.theme === button.dataset.themeChoice);
  $('review').innerHTML = review(options.medicine);
  $('reminders').checked = options.reminders;
  for (const input of all('[data-pref="evening"],[data-pref="early"]')) {
    input.closest('label').hidden = day.vacation;
  }
}
const nutrition = nutritionView($('nutrition'), {
  context: () => ({state,day,record,water,now:nowMin,date:session.date,key}),
  commit() { persist(); draw(); },
  modal, toast, go, refreshClock, confirmLog, reveal, selectTab, restoreFocus, focusInView,
});
function restoreControl(root, data) {
  const fields = Object.keys(data);
  const match = fields.length && Array.from(root.querySelectorAll('button')).find(button =>
    fields.every(field => button.dataset[field] === data[field]));
  const fallback = root.querySelector('[data-show][aria-pressed=true], .progress [data-filter=pill], [data-action=now]');
  restoreFocus(root, match, fallback);
}
// Background updates must not send a keyboard user back to the first tab
// stop. Restore after any scroll anchoring, and only if focus actually fell out.
function rememberControl(panel) {
  const focus = document.activeElement;
  if (!focus.matches('button:focus-visible,summary:focus-visible')) return;
  const root = $('mast').contains(focus) ? $('mast') : panel;
  if (!root.contains(focus)) return;
  const summary = focus.tagName === 'SUMMARY' ? all('summary', root).indexOf(focus) : -1;
  // WebKit may scroll to the start when the focused node is detached.
  const scroller = focus.closest('.expanded') || $('viewport');
  const scroll = scroller.scrollTop;
  return () => {
    if (focus.isConnected || document.activeElement !== document.body) return;
    if (scroller.scrollTop !== scroll) scroller.scrollTop = scroll;
    if (summary >= 0) restoreFocus(root, all('summary', root)[summary]);
    else restoreControl(root, focus.dataset);
  };
}
function draw() {
  const restore = rememberControl($(active));
  header();
  controls();
  appearance();
  if (active === 'home') home();
  if (active === 'settings') stockSummary();
  if (active === 'nutrition') nutrition.refresh();
  if (active === 'timeline') timeline();
  if (active === 'carry') {
    $('school-kit').hidden = day.vacation;
    $('trip-kit').hidden = !day.vacation;
    if (day.vacation) {
      // Travel is an overlay. Packing must never mark a supplement as taken.
      const groups=schedule(day).map(g=>({...g,doses:g.doses.filter(x=>x.id!=='k2'&&!day.skip[x.id])}));
      const upcoming=entries(groups).filter(x=>!day.checks[x.id]);
      const packed=upcoming.filter(x=>day.packed['trip-'+x.id]).length;
      const ratio=upcoming.length?packed/upcoming.length:0;
      $('trip-kit').innerHTML = `<div class="trip-progress"><div>${icon('bag',20)}Today’s kit</div><b aria-live="polite" aria-atomic="true">${upcoming.length?packed+' of '+upcoming.length+' packed':'Nothing to pack'}</b>
        ${upcoming.length?'<span aria-hidden="true"><i style="transform:scaleX('+ratio+')"></i></span>':''}</div>
        <p class="caption">Vacation stays on until you switch it off. Your regular plan resumes that day.</p>`+
        groups.filter(g=>g.doses.length).map(group=>{
          const rows=group.doses.map(item=>day.checks[item.id]?doseRow(item):
            `<label class="option"><input type="checkbox" data-pack="trip-${item.id}" ${day.packed['trip-'+item.id]?'checked':''}>${doseName(item)} · ${doseQty(item)}</label>`);
          return `<div class="section-title"><h2>${group.title}</h2><time>${time(group.minute)}</time></div>
            <div class="surface group">${rows.join('')}</div>`;
        }).join('')+`<button class="text" data-go="timeline" data-filter="pill">Review supplement log</button>`;
    } else {
      renderCarry($('carry'), carryList(), prefs);
      paint();
      renderPack();
    }
  }
  if (active === 'analytics') {
    for (const id in panels) $(id).hidden = panel !== id;
    selection(key, 'page', { panel });
    for (const b of all('#analysis-tabs button')){
      b.setAttribute('aria-pressed', b.dataset.go===panel);
      b.setAttribute('aria-controls',b.dataset.go);
      $(b.dataset.go).setAttribute('aria-label',panels[b.dataset.go]);
      $(b.dataset.go).setAttribute('role','region');
    }
    if (panel === 'kinetics') renderGraphs();
    if (panel === 'hydration') hydration();
    if (panel === 'history') historyView();
  }
  for (const b of all('[data-expand]')) {
    b.innerHTML = icon(b.closest('.expanded') ? 'close' : 'expand');
    b.setAttribute('aria-label', b.closest('.expanded') ? 'Close chart' : 'Expand chart');
    b.setAttribute('aria-expanded', !!b.closest('.expanded'));
  }
  restore?.();
}
function go(route, at, filter) {
  const previous = active;
  const oldPanel=panel;
  const full = document.querySelector('.expanded');
  if (full) expand(full.id);

  if (Object.hasOwn(panels, route)) {
    panel = route;
    route = 'analytics';
  }
  if (!pages.includes(route)) return;
  const resume =
    route === 'timeline' &&
    active !== 'timeline' &&
    !filter &&
    at === undefined &&
    timelinePosition?.key === key &&
    timelinePosition.scenario === planId(day) &&
    Math.abs(timelinePosition.at - nowMin) < 10;
  if (active === 'timeline' && route !== 'timeline') {
    timelinePosition = { key, scenario: planId(day), at: nowMin, scroll: $('viewport').scrollTop };
  }
  if (route === 'timeline' && !resume) focusDay(filter ?? (at === undefined ? timelineFilter : 'all'));
  const changedPage = active !== route;
  if (changedPage) lastDoseTap = lastMealTap = undefined;
  active = route;
  document.body.dataset.page = active;
  for (const page of pages) $(page).hidden = active !== page;
  for (const b of all('#nav button')) {
    if (['carry', 'settings'].includes(active) && b.dataset.go === 'home') b.setAttribute('aria-current', 'location');
    else if (b.dataset.go === active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  draw();
  $('viewport').scrollTo(0, resume ? timelinePosition.scroll : 0);
  if (route === 'timeline' && at !== undefined) jump(at);
  if (changedPage || oldPanel!==panel) {
    if(!$('toast').querySelector('button')) $('toast').replaceChildren();
    const heading=(active==='nutrition'?$('nutrition'):$('mast')).querySelector('h1');
    if(heading) {
      heading.tabIndex=-1;

      if (active === 'timeline' && $('viewport').scrollTop > 0) {
        restoreFocus($('timeline'), $('timeline').querySelector('[data-show][aria-pressed=true]'), heading);
      } else heading.focus({preventScroll:true});
    }
  }
  if (changedPage) {
    const nested = id => id === 'carry' || id === 'settings';
    reveal($(active), nested(active) ? 1 : nested(previous) && active === 'home' ? -1 : 0);
  } else if (active === 'analytics' && oldPanel !== panel) {
    const tab = id => $('analysis-tabs').querySelector('[data-go="' + id + '"]');
    selectTab(tab(oldPanel), tab(panel));
    reveal($(panel));
  }
}
// Offer missing identifiers for records only, never append them to recommendations.
function otherDoses(d) {
  const existing = new Set(units(d).map((x) => x.id));
  return entries(plan('tyro-double', { ...d, evening: true })).filter(
    (x) => x.id !== 'k2' && !existing.has(x.id),
  );
}
const doseFields = ['checks','actual','amounts','assumed','offsets','zones','skip'];
function captureDoses(d, ids) {
  const snapshot = doseFields.map(field => [field, { ...d[field] }]);
  return (keyboard) => {
    for (const [field, values] of snapshot) {
      if (!ids) d[field] = values;
      else for (const id of ids) {
        if (Object.hasOwn(values,id)) (d[field] ??= {})[id] = values[id];
        else if (d[field]) delete d[field][id];
      }
    }
    persist();
    intakeChange($('home'), 'pill', draw);
    if (keyboard) restoreControl($(active), ids?.length ? {check:ids[0]} : {});
  };
}
function mark(date, id, value, skip = false, amount, k2) {
  const d = state.days[date];
  const adding = value != null && !d.checks[id];
  d.actual ||= {};
  d.skip ||= {};
  const base = units(d).find((x) => x.id === id) ?? otherDoses(d).find((x) => x.id === id);
  d.amounts ??= {};
  d.zones ??= {};
  d.offsets ??= {};
  for (const doseId of id === 'd3' ? ['d3', 'k2'] : [id]) {
    d.checks[doseId] = value != null;
    if (value != null) {
      if (d.actual[doseId] !== value || d.offsets[doseId]==null) {
        const instant=parseDate(date);
        instant.setHours(0,value,0,0);
        d.offsets[doseId]=instant.getTimezoneOffset();
        d.zones[doseId]=Intl.DateTimeFormat().resolvedOptions().timeZone;
      }
      d.actual[doseId] = value;
      d.amounts[doseId] = doseId === 'k2' ? (k2 ?? 100) : (amount ?? base.amount);

    } else {
      delete d.actual[doseId];
      delete d.amounts[doseId];
      delete d.zones[doseId];
      delete d.offsets[doseId];
      if (d.assumed) delete d.assumed[doseId];
    }
    d.skip[doseId] = skip;
  }
  persist();
  intakeChange($('home'), 'pill', draw);
  if (adding) confirmLog();
}
function doseSheet(date, id) {
  const d = state.days[date],
    item = units(d).find((x) => x.id === id) ?? otherDoses(d).find((x) => x.id === id);
  if (!item) return;
  const unplanned = item.extra || !units(d).some((x) => x.id === id);
  const initial = entries(plan(planId(d),{...d,times:prefs.times})).find(x=>x.id===id)?.minute;
  const original = initial!=null&&initial!==item.minute?' · Originally '+time(initial):'';
  const t =
    d.actual?.[id] ??
    (date !== key ? item.minute : d.checks[id] ? Math.min(item.minute, nowMin) : nowMin);
  const earlier = taken(d).filter((x) => x.supplement === item.supplement && id !== x.id);
  const linkId = {
    caffeine: 'caffeine',
    theanine: 'theanine',
    tyrosine: 'tyrosine',
    creatine: 'creatine',
    d3: 'd3Label',
    b: 'bLabel',
    magnesium: 'magLabel',
  }[item.supplement];
  modal(
    doseName(item),
    `<p>${unplanned ? 'Outside today’s scenario · record only' : doseQty(item) + ' · Planned ' + time(item.minute) + original}</p><p class="caption">${[item.name !== doseName(item) && item.name, item.note].filter(Boolean).join(' · ')}</p>
    ${earlier.length ? `<p class="warning">Already logged · ${earlier.map((x) => quantity(x.amount, x.supplement) + ' at ' + time(x.minute)).join(', ')}. Check for a duplicate before logging.</p>` : ''}
    ${!d.checks[id] && date === key && (item.review || item.minute < nowMin) ? `<p class="warning">${item.review || 'The planned time passed.'} Review or skip. No catch-up dose.</p>` : ''}
    ${!unplanned && date === key && !d.checks[id] && !d.skip?.[id] ? `<details><summary>Move or lock dose</summary>${moveForm(id, item.minute, d.moves?.[id])}</details>` : ''}
    <form id="dose-form"  data-date="${date}" data-id="${id}"><label class="field">Actual time · ${shortDate(parseDate(date))}<input type="time" name="at" required max="${date === key && nowMin < 1440 ? isoTime(nowMin) : '23:59'}" value="${isoTime(t)}"></label>
    <div class="fields"><label class="field">Taken (${supplements[item.supplement].unit})<input name="amount" type="number" inputmode="decimal" min="0.01" max="1000000" step="0.01" required value="${d.amounts?.[id] ?? item.amount}"></label>${id === 'd3' ? volume('k2', 'K2 (mcg)', d.amounts?.k2 ?? 100, 100000, 1) : ''}</div>
    <div class="time-choices">
      ${!unplanned && (date !== key || item.minute < nowMin) ? `<button type="button" class="text" data-set-time="${isoTime(item.minute)}">Use ${time(item.minute)}</button>` : ''}
      ${date === key ? `<button type="button" class="text" data-set-time="${isoTime(nowMin)}">Now</button>` : ''}
    </div>
    <button class="primary">${d.checks[id] ? 'Save entry' : 'Log as taken'}</button>
    ${unplanned && !d.checks[id] ? '' : `<button class="text" name="skip" formnovalidate>${d.checks[id] || d.skip?.[id] ? 'Clear entry' : 'Mark skipped'}</button>`}</form>

    <a href="${sources[linkId]}">Product or study reference</a>${review(options.medicine)}${safety(item.supplement==='b')}`,
  );
}
function activitySheet() {
  routineEditor(modal, state, day, water, record, nowMin, undoPlan);
}
function addDrink(date, type, ml, at, slot, old, from) {
  const r = (state.hdays[date] ??= { water: [], meals: {} });
  const drink = {
    ...old, ml, at, id: old?.id ?? crypto.randomUUID(),
    source: old?.source ?? (slot ? 'schedule' : 'manual'),
  };
  if (old?.at !== at) {
    const instant = parseDate(date);
    instant.setHours(0, at, 0, 0);
    drink.offset = instant.getTimezoneOffset();
    drink.zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  if (type === 'water' && slot) drink.slot = slot;
  else delete drink.slot;
  if (old) r[from].splice(r[from].indexOf(old), 1);
  (r[type] ??= []).push(drink);
  r[type].sort((a, b) => a.at - b.at);
  return drink;
}
let pending, restoreSnapshot;
let restoreRequest = 0;
function download(original = false) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([original ? savedCopy : JSON.stringify(state)], { type: 'application/json' }));
  a.download = `Lorenzo-${original ? 'unreadable-original-' : ''}${cleanDate(now)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('restore').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const request = ++restoreRequest;
  e.target.value = '';
  try {
    if (file.size > 6000000) throw Error();
    pending=null;
    const snapshot = storage.getItem(KEY);
    const raw = await file.text();
    if (request !== restoreRequest) return;
    if (conflict || savedCopy !== snapshot || storage.getItem(KEY) !== snapshot) {
      conflict = true;
      return storageWarning();
    }
    restoreSnapshot = snapshot;
    const candidate=decode(raw);
    const span=inspectBackup(candidate);
    pending=candidate;
    modal(
      'Restore local data?',
      `<p>This replaces this device’s routine and logs with ${span}.</p>
       ${hasOriginal ? '<p>The stored records could not be read. Save the original file before replacing them.</p><button class="text" data-action="export-original">Save unreadable original</button>' : ''}
       <button class="text" data-action="export">${locked ? 'Save temporary copy' : 'Save current backup first'}</button>
       <button class="primary" data-action="restore">Restore these records</button>`,
    );
  } catch(error) {
    if (request !== restoreRequest) return;
    pending=null;
    toast(error.area?error.message:'Choose a valid Lorenzo Stack JSON backup.');
  }
};
$('sheet').addEventListener('cancel', e => {
  if (!e.cancelable) return;
  e.preventDefault();
  dismiss(e.currentTarget);
});
$('sheet').onsubmit = (e) => {
  e.preventDefault();
  if (e.currentTarget.hasAttribute('data-closing')) return;
  const form = e.target,
    f = form.elements,
    ds = form.dataset,
    action = e.submitter?.name;
  const rawTime = f.at ? parseTime(f.at.value) : 0;
  const editingDay = state.days[ds.date ?? key];
  const oldDrink = form.id === 'drink-form' && +ds.index >= 0
    ? state.hdays[ds.date][ds.type][+ds.index] : null;
  const priorAt = form.id === 'dose-form' ? editingDay?.actual?.[ds.id]
    : form.id === 'meal-form' ? record.meals[ds.id]?.at : oldDrink?.at;
  const actualAt = entryMinute(rawTime, editingDay?.endOfDay, nowMin >= 1440 || (ds.date && ds.date !== key), priorAt);
  if (
    f.at &&
    (ds.date ?? key) === key &&
    actualAt !== priorAt && actualAt > nowMin &&
    action !== 'skip' &&
    action !== 'remove'
  ) {
    f.at.setCustomValidity('Choose a time that has passed.');
    f.at.reportValidity();
    f.at.oninput = () => f.at.setCustomValidity('');
    return;
  }
  let added = false, undoRemoval;
  if (form.id === 'drink-form') {
    if (action === 'remove' && oldDrink) {
      const drinks = state.hdays[ds.date][ds.type];
      drinks.splice(+ds.index, 1);
      undoRemoval = () => {
        if (drinks.includes(oldDrink) || (oldDrink.id && drinks.some(d => d.id === oldDrink.id))) return;
        drinks.splice(+ds.index, 0, oldDrink);
        persist();
        intakeChange($('home'), 'water', draw);
      };
    } else if (action !== 'remove') {
      added = !oldDrink;
      addDrink(ds.date, f.kind.value, +f.ml.value, actualAt, ds.period || oldDrink?.slot, oldDrink, ds.type);
    }
  }
  if (form.id === 'meal-form') {
    day.mealSkip ??= {};
    if (action === 'remove') undoRemoval = removeMeal(ds.id);
    else if (action === 'skip') day.mealSkip[ds.id] = !day.mealSkip[ds.id];
    else {
      added = !record.meals[ds.id];
      day.mealSkip[ds.id] = false;
      record.meals[ds.id] = {
        ...record.meals[ds.id],
        ...(record.meals[ds.id] ? {} : logRecipe(state, day, ds.id)),
        id: ds.id,
        at: actualAt,
        offset:
          record.meals[ds.id]?.at === actualAt
            ? record.meals[ds.id].offset
            : new Date().getTimezoneOffset(),
        ...mealMoisture(ds.id, +f.milk.value, +f.solid.value),
      };
    }
  }
  if (form.id === 'dose-form') {
    $('sheet').close();
    const d = state.days[ds.date];
    const skip = action === 'skip';
    const undo=captureDoses(d,ds.id==='d3'?['d3','k2']:[ds.id]);
    const message=skip?(d.checks[ds.id]||d.skip?.[ds.id]?'Entry cleared':'Skipped'):'Entry recorded';
    mark(
      ds.date,
      ds.id,
      skip ? null : actualAt,
      skip && !d.checks[ds.id] && !d.skip?.[ds.id],
      +f.amount.value,
      f.k2 ? +f.k2.value : undefined,
    );
    toast(message,undo);
    return;
  }
  if (form.id === 'activity-form' || form.id === 'training-form') {
    if (!saveRoutine(form, action, state, day, record, nowMin)) return;
    restoring = action === 'resetDay' || action === 'resetVacation';
    if (restoring) undoPlan = null;
  }
  if (form.id === 'move-form') {
    const map = (day[ds.kind] ??= {});
    if (action === 'clear') delete map[ds.id];
    else {
      const at = parseTime(f.when.value);
      map[ds.id] = {
        at: day.bed >= 1440 && at <= day.bed - 1440 ? at + 1440 : at,
        locked: f.fixed.checked,
        ...(f.ml
          ? {
              ml: +f.ml.value,
              skipped: action === 'skip' ? !map[ds.id]?.skipped : !!map[ds.id]?.skipped,
            }
          : {}),
      };
    }
  }
  $('sheet').close();
  persist();
  if (form.id === 'drink-form') intakeChange($('home'), 'water', draw);
  else draw();
  if (added) confirmLog();
  if (undoRemoval) toast(form.id === 'drink-form' ? 'Drink removed' : 'Meal removed', undoRemoval);
  restoring = false;
};
function selectDate(date) {
  if (isNaN(date)) return;
  const oldDay = dayKey(selected), oldWeek = weekOffset;
  const trigger = document.activeElement;
  const stamp = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  // A session that runs past midnight still ends its strip on the active day.
  const elapsed = stamp(session.date) - stamp(date);
  if (elapsed < 0) {
    $('record-date').value = cleanDate(selected);
    return;
  }
  weekOffset = Math.floor(elapsed / 604800000);
  selected = date;
  header();
  historyView();
  const current = $('history').querySelector('[data-day][aria-pressed=true]');
  if (oldDay !== dayKey(date)) {
    if (oldWeek !== weekOffset) reveal($('history').querySelector('.week'), oldWeek - weekOffset);
    else reveal($('history-entries'));
  }
  if (trigger?.dataset.day) focusInView(current);
  else if (trigger?.id === 'record-date') focusInView($('record-date'));
  else if (['prev', 'next', 'today'].includes(trigger?.dataset.action)) {
    const button = $('history').querySelector('[data-action="' + trigger.dataset.action + '"]');
    focusInView(button || current);
  }
}
function expand(id) {
  const el = $(id),
    full = el.classList.toggle('expanded');
  const keyboard = document.activeElement.matches(':focus-visible');
  document.body.classList.toggle('full', full);
  for (const covered of [$('mast'), $('analysis-tabs'), $('toast')]) covered.inert = full;
  if (full) el.scrollTop = 0;
  const b = el.querySelector('[data-expand]');
  b.innerHTML = icon(full ? 'close' : 'expand');
  b.setAttribute('aria-label', full ? 'Close chart' : 'Expand chart');
  b.setAttribute('aria-expanded', full);
  if (id === 'kinetics') renderGraphs();
  else plotWater();
  if (keyboard || !full) focusInView(b.hidden && id === 'kinetics' ? $('basis') : b);
  refreshPlot(el);
}
// Preserve a removed custom recipe through the same short window as Undo.
// A delayed toast must never mutate a different day or replace a later edit.
let removedMeal, lastMealTap;
function removeMeal(id) {
  const meals = record.meals;
  const previous = meals[id];
  if (!previous) return;
  delete meals[id];
  const restore = keyboard => {
    if (meals !== record.meals || meals[id]) return;
    removedMeal = null;
    meals[id] = previous;
    persist();
    draw();
    if (keyboard) restoreControl($(active), {meal:id});
  };
  removedMeal = {meals, id, restore, until: performance.now() + 4700};
  return restore;
}
function mealMoisture(id, milk, solid) {
  const row = water.mealRows.find(m => m.id === id);
  // Keeping the suggested partial amount is not a new measurement.
  return {milk, solid, unknown: !!row?.unknown && row.milk === milk && row.solid === solid};
}
function meal(id, input) {
  const meals = record.meals;
  const tap = performance.now();
  if (meals[id]) {
    if (lastMealTap?.entry === meals[id] && tap - lastMealTap.at < 410) {
      if (input?.type === 'checkbox') input.checked = true;
      return;
    }
    const restore = removeMeal(id);
    persist();
    draw();
    toast('Meal removed', restore);
    return;
  }
  if (removedMeal?.meals === meals && removedMeal.id === id && tap < removedMeal.until) {
    removedMeal.restore();
    toast('Meal restored');
    return;
  }
  const m = water.mealRows.find(x => x.id === id);
  if (!m || m.skipped) return;
  const entry = meals[id] = {
    ...logRecipe(state, day, id), id, at: nowMin,
    offset: new Date().getTimezoneOffset(),
    milk: m.milk, solid: m.solid, unknown: !!m.unknown,
  };
  lastMealTap = {entry, at:tap};
  persist();
  draw();
  confirmLog();
  toast('Meal logged', keyboard => {
    if (meals[id] !== entry || meals !== record.meals) return;
    delete meals[id];
    persist();
    draw();
    if (keyboard) restoreControl($(active), {meal:id});
  });
}
// Clicking Log rerenders the same location as Undo. Ignore an accidental
// second tap on that replacement. The explicit toast undo stays available.
let lastDoseTap;
function refreshClock() {
  if (dayKey(localDay(state, new Date()).date) !== key) {
    tick();
    return false;
  }
  if (nowMin !== localDay(state, new Date()).minute) tick();
  return true;
}
document.addEventListener('click', (event) => {
  if (!refreshClock()) {
    event.preventDefault();
    return;
  }
  const button = event.target.closest('button');
  if (!button || (button.form && button.type === 'submit')) return;
  if (button.closest('#sheet[data-closing]')) return;
  const a = button.dataset;
  if (a.go) {
    if (a.go === 'timeline' && active === 'timeline' && button.closest('#nav')) {
      focusDay();
      timeline();
      $('viewport').scrollTo(0, 0);
      return;
    }
    if (a.go === 'nutrition' && active === 'nutrition') {
      if (nutrition.editing()) return;
      if (nutrition.isMainTab()) { $('viewport').scrollTo(0,0); return; }
      nutrition.reset();
    }
    go(a.go, a.at, a.filter);
    return;
  }
  if (a.setTime) {
    const field = button.form.elements.at;
    field.value = a.setTime;
    return;
  }
  if (a.show) {
    const previous = timelineFilter;
    const changed=timelineFilter!==a.show;
    focusDay(a.show);
    timeline();
    $('viewport').scrollTop = 0;
    if (changed) {
      const tab = id => $('timeline').querySelector('[data-show="' + id + '"]');
      selectTab(tab(previous), tab(a.show));
      reveal($('timeline-events'));
    }
    document.querySelector(`[data-show="${a.show}"]`).focus({ preventScroll: true });
    return;
  }
  if (a.action === 'new-meal') {
    go('nutrition');
    if (!nutrition.editing()) nutrition.add();
    return;
  }
  if (a.foodEdit) {
    if (nutrition.editing()) {
      $('sheet').close();
      go('nutrition');
      return toast('Finish your open entry first.');
    }
    $('sheet').close();
    go('nutrition');
    nutrition.edit(a.foodEdit);
    return;
  }
  if (a.scenario || a.action === 'vacation') {
    const position = $('viewport').scrollTop;
    undoPlan = null;
    restoring = true;
    options.vacation = a.action === 'vacation' && !day.vacation;
    if (a.scenario) day.id = a.scenario;
    $('sheet').close();
    persist();
    restoring = false;
    go(active);
    if(active==='carry' && a.scenario) $('viewport').scrollTop = position;
    if(a.scenario)toast(scenario(day.id).name+' · Today');
    if (a.action === 'vacation') toast(day.vacation ? 'Vacation on · every day' : 'Back to ' + scenario(day.id).name);
    return;
  }
  if (a.check || a.dose) {
    const date = button.closest('[data-date]').dataset.date;
    const d = state.days[date],
      id = a.check || a.dose;
    if (a.dose || date !== key) return doseSheet(date, id);
    const tap=performance.now();
    if(lastDoseTap?.date===date&&lastDoseTap.id===id&&tap-lastDoseTap.at<410)return;
    $('toast').replaceChildren();
    const done = d.checks[id];
    const current = units(d).find((x) => x.id === id);
    if (!current) return;
    if (!done && (current.review || (current.carry && current.minute < nowMin)))
      return doseSheet(date, id);
    if (!done && taken(d).some((x) => x.supplement === current.supplement)) return doseSheet(date, id);
    const undo = captureDoses(d, id === 'd3' ? ['d3','k2'] : [id]);
    lastDoseTap={date,id,at:tap};
    mark(date, id, done ? null : nowMin);
    toast(done ? 'Entry removed' : `Logged at ${time(nowMin)}`, undo);
    return;
  }
  if (a.ml) {
    if (a.period && !water.periods.some((w) => w.slot === a.period && !w.skipped)) return;
    const page = active;
    const drink = addDrink(key, 'water', +a.ml, nowMin, a.period);
    persist();
    intakeChange($('home'), 'water', draw);
    confirmLog();
    toast(`${ml(+a.ml)} logged at ${time(nowMin)}`, (undoByKeyboard) => {
      const index = record.water.indexOf(drink);
      if (index < 0) return;
      record.water.splice(index, 1);
      persist();
      intakeChange($('home'), 'water', draw);
      if (undoByKeyboard) restoreControl($(active), page === active ? a : {});
    });
    return;
  }
  if (a.meal) return meal(a.meal);
  if (a.editMeal) return editMeal(a.editMeal);
  if (a.log) {
    const w = water.periods.find((w) => w.slot === a.period);
    if (!w) return;
    modal(
      'Water · ' + time(w.at),
      `<p class="caption">${w.name} · ${ml(w.ml)}${w.warning ? ' · ' + w.warning : ''}</p>
 <button class="primary" data-add-period="${w.slot}">Log drink</button>${moveForm(w.slot, w.at, day.waterMoves?.[w.slot], w.ml)}`,
    );
    return;
  }
  if (a.addPeriod) {
    const w = water.periods.find((w) => w.slot === a.addPeriod);
    if (w) editDrink(key, 'water', -1, w.ml, nowMin, w.slot);
    return;
  }
  if (a.drink) return editDrink(a.date, a.drink, +a.index);
  if (a.addPast) return editDrink(a.addPast);
  if (a.day) return selectDate(parseDate(a.day));
  if (a.expand) return expand(a.expand);
  if (a.themeChoice) {
    const prior = document.querySelector('[data-theme-choice][aria-pressed=true]');
    options.theme = a.themeChoice;
    persist();
    draw();
    selectTab(prior, button);
    return;
  }
  switch (a.action) {
    case 'other-dose':
      modal(
        'Record only',
        `<p class="caption">Only record doses already taken.</p><div data-date="${key}">${otherDoses(
          day,
        )
          .map(
            (x) =>
              `<button class="choice" data-dose="${x.id}">${doseName(x)} ${x.id === 'caff-noon' ? '· second slot' : ''} ${icon('next', 16)}</button>`,
          )
          .join('')}</div>`,
      );
      break;
    case 'scenario':
      scenarioSheet();
      break;
    case 'activity':
      activitySheet();
      break;
    case 'drink':
      editDrink();
      break;
    case 'close':
      dismiss($('sheet'));
      break;
    case 'earlier':
      showEarlier = !showEarlier;
      timeline();
      if (showEarlier) reveal($('earlier-list'));
      document.querySelector('.earlier')?.focus({ preventScroll: true });
      break;
    case 'undo-plan':
      if (!undoPlan) return;
      for (const w of undoPlan.changed) (day.waterMoves ??= {})[w.slot] ??= { at: w.at, ml: w.ml };
      for (const x of undoPlan.doses) (day.moves ??= {})[x.id] ??= { at: x.minute };
      undoPlan = null;
      $('sheet').close();
      persist();
      draw();
      toast('Prior suggestions restored as manual entries.');
      break;
    case 'routine':
    case 'bedtime':
      activitySheet();
      break;
    case 'now':
      focusDay(timelineFilter);
      showEarlier = false;
      timeline();
      jump();
      break;
    case 'today':
      selectDate(session.date);
      break;
    case 'prev':
      selectDate(shift(selected, -7));
      break;
    case 'next':
      selectDate(shift(selected, 7));
      break;
    case 'retry-save':
      save();
      if ($('save-warning').hidden) toast('Changes saved');
      break;
    case 'reload':
      modal('Load latest records?', '<p>This discards temporary edits in this tab.</p><button data-action="export" class="text">Export this copy first</button><button class="primary" data-action="confirm-reload">Load latest</button>');
      break;
    case 'confirm-reload':
      location.reload();
      break;
    case 'export-original':
      if (hasOriginal) download(true);
      break;
    case 'export':
      download();
      break;
    case 'import':
      $('restore').click();
      break;
    case 'restore':
      try {
        if(!pending||conflict||storage.getItem(KEY)!==restoreSnapshot){
          toast('Records changed. Reopen the backup to continue.');break;
        }
        restoreChecked(storage,KEY,restoreSnapshot,pending);
        location.reload();
      } catch {
        toast('Could not save backup');
      }
      break;
    case 'reset':
      modal(
        'Clear today’s supplement log?',
        '<p>This clears today’s supplement times, quantities and skips. It keeps your schedule, meals and drinks.</p><button class="primary" data-action="confirm-reset">Clear supplement log</button>',
      );
      break;
    case 'confirm-reset': {
      const undo = captureDoses(day);
      for (const field of doseFields) day[field] = {};
      persist();
      $('sheet').close();
      draw();
      toast('Supplement log cleared',undo);
      break;
    }
  }
});
document.addEventListener('change', (event) => {
  const el = event.target,
    a = el.dataset;
  if (a.stock) {
    const note = $('balance-' + a.stock);
    const valid = el.validity;
    // In a number input an unfinished exponent can read as the empty
    // string. Only a valid, deliberate clear should remove the balance.
    if (!valid.valid) {
      el.setAttribute('aria-invalid', 'true');
      note.textContent = valid.rangeUnderflow ? 'Minimum 0'
        : valid.rangeOverflow ? 'Maximum 99,999'
        : valid.stepMismatch ? (a.stock === 'creatine' ? 'Use 0.1 g steps' : 'Use whole units')
        : 'Enter a number';
      return;
    }
    el.removeAttribute('aria-invalid');
    state.stock ||= {};
    if (!el.value) delete state.stock[a.stock];
    else state.stock[a.stock] = { from: key, amount: +el.value + stockUse(taken(day), a.stock) };
    save();
    // Rebuilding every input on blur interrupts the next tap or Tab.
    const { estimate, unit } = stockBalance(a.stock);
    note.textContent = estimate || unit;
    return;
  }
  if (a.pack) {
    day.packed[a.pack] = el.checked;
    save();
    // Keep the checkbox mounted so focus and sequential entry survive a tap.
    const kit = day.vacation ? $('trip-kit') : $('packing');
    const boxes = Array.from(kit.querySelectorAll('input[data-pack]'));
    const count = boxes.filter(input => input.checked).length;
    if (day.vacation) {
      kit.querySelector('.trip-progress b').textContent = count + ' of ' + boxes.length + ' packed';
      kit.querySelector('.trip-progress i').style.transform = 'scaleX(' + count / boxes.length + ')';
    } else {
      kit.querySelector('summary span').textContent = count + ' of ' + boxes.length;
    }
    return;
  }
  if (a.meal) return meal(a.meal, el);
  if (el.id === 'record-date') {
    if (el.value) return selectDate(parseDate(el.value));
    el.value = cleanDate(selected);
    return;
  }
  if (el.id === 'comparison') return;
  if (a.pref) {
    if (el.type === 'checkbox') prefs[a.pref] = el.checked;
    else if (el.value && el.validity.valid) prefs[a.pref] = el.valueAsNumber;
    else toast('Check the allowed range.');
  } else if (a.slot) {
    if (el.value) {
      if(day.vacation) {
        (options.trip??={})[a.slot==='breakfast'?'breakfastDose':'evening']=parseTime(el.value);
      } else {
        prefs.times[a.slot] = parseTime(el.value);
        if (a.slot === 'breakfast') prefs.fixedBreakfast = true;
      }
      if (a.slot === 'evening' && day.routine) delete day.routine.evening;
    } else controls();
  } else if (a.hpref) {
    if (!el.validity.valid || (!el.value && el.type !== 'checkbox')) {
      toast('Check the value and allowed range.');
      controls();
      return;
    }
    const value =
      el.type === 'number'
        ? el.valueAsNumber
        : el.type === 'time'
          ? parseTime(el.value)
          : el.type === 'checkbox'
            ? el.checked
            : el.value;
    if (typeof value === 'number' && !Number.isFinite(value)) {
      controls();
      return;
    }
    const trip=day.vacation && tripSetting(a.hpref);
    const base=trip?routineDefaults(state,true):h;
    const updated = hydrationPrefs({ ...base, [a.hpref]: value });
    const hours=nightEnd(updated.bed, updated.wake) - updated.wake;
    if (hours < 120 || (trip && hours>1320)) {
      toast('Use a waking window of 2 to 22 hours.');
      controls();
      return;
    }
    if (trip) {
      const profile=options.trip??={};
      profile[a.hpref]=updated[a.hpref];
      if(a.hpref==='bed')profile.evening=(value-base.bed+base.evening+1440)%1440;
      if(a.hpref==='breakfast')delete profile.breakfastDose;
      if(a.hpref==='dinnerGym')profile.fixedDinner=true;
    } else {
    if (a.hpref === 'bed' && value !== h.bed)
      prefs.times.evening =
        (prefs.times.evening + nightEnd(value, h.wake) - nightEnd(h.bed, h.wake) + 1440) % 1440;
    if (a.hpref === 'breakfast') {
      prefs.fixedBreakfast = false;
      prefs.times.breakfast = value;
    }
    if (a.hpref === 'dinnerGym') updated.fixedDinner = true;
    Object.assign(h, updated);
    }
    if (day.routine) {
      delete day.routine[a.hpref];
      if ((a.hpref === 'dinnerGym' && water.gym) || (a.hpref === 'dinnerRest' && !water.gym))
        delete day.routine.dinner;
    }
    if (['activity', 'weekdayStart', 'sundayStart', 'duration', 'extra'].includes(a.hpref))
      delete day.activityToday;
  } else if (el.id === 'medication') options.medicine = el.value;
  else if (el.id === 'reminders') options.reminders = el.checked;
  else if (el.id === 'energy') {
    if (el.value) record.energy = +el.value;
    else delete record.energy;
  } else if (el.id === 'sleep') {
    const r = (state.hdays[dayKey(shift(session.date, -1))] ??= { water: [], meals: {} });
    if (el.value) r.sleep = el.value;
    else delete r.sleep;
  } else return;
  persist();
  draw();
});
$('kinetic-settings').oninput = (e) => {
  if (e.target.dataset.pref === 'half') {
    prefs.half = e.target.valueAsNumber;
    renderGraphs();
  }
};
function tick() {
  const before = nowMin;
  now = new Date();
  session = localDay(state, now);
  nowMin = session.minute;
  const changedZone = zone !== now.getTimezoneOffset() || zoneName!==Intl.DateTimeFormat().resolvedOptions().timeZone;
  if(changedZone){zoneName=Intl.DateTimeFormat().resolvedOptions().timeZone;$('zone-name').textContent=zoneName;}
  zone = now.getTimezoneOffset();
  if (dayKey(session.date) !== key) {
    key = dayKey(session.date);
    undoPlan = null;
    nutrition.reset();
    selected = session.date;
    weekOffset = 0;
    waterCursor = null;waterFocus='';panel='kinetics';selection(key,'page',{panel});
    timelineFilter = 'all';
    $('toast').replaceChildren();
    $('sheet').close();
    const expanded = document.querySelector('.expanded');
    if (expanded) expand(expanded.id);
    persist();
    go('home');
    return;
  }
  if (before === nowMin && !changedZone) return;
  sync();
  phone.sync();
  if (
    options.reminders &&
    !phone.on() &&
    units(day).some((x) => x.minute === nowMin && !x.review && !day.checks[x.id] && !day.skip[x.id])
  )
    toast('Scheduled supplements · Check your timeline');
  if ($('sheet').open || document.activeElement.matches('input, select')) {
    if (active === 'timeline') updateTimelineClock();
    return;
  }
  if (active === 'home') {
    const oldTop = $('viewport').scrollTop;
    draw();
    $('viewport').scrollTop = oldTop;
  }
  const restore = active === 'timeline' || active === 'analytics'
    ? rememberControl($(active === 'analytics' ? panel : active)) : null;
  if (active === 'analytics' && panel === 'kinetics') renderGraphs();
  if (active === 'analytics' && panel === 'hydration') hydration();
  if (active === 'timeline') {
    const anchor = all('#timeline .moment').find(el => el.offsetHeight && el.getBoundingClientRect().bottom > 80);
    const top = anchor?.getBoundingClientRect().top;
    timeline();
    if (anchor && $('viewport').scrollTop > 100) {
      const updated = document.querySelector(`#timeline [data-minute="${anchor.dataset.minute}"]`);
      if (updated?.offsetHeight) $('viewport').scrollTop += updated.getBoundingClientRect().top - top;
    }
  }
  restore?.();
}
setInterval(tick, 10000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick();
});
window.addEventListener('pageshow', tick);
window.addEventListener('storage', (e) => {
  if ((e.key !== KEY && e.key !== null) || e.newValue === savedCopy) return;
  if (!$('sheet').open && !nutrition.editing() && $('save-warning').hidden &&
      !document.activeElement.matches('input, textarea, select')) return location.reload();
  conflict = true;
  storageWarning();
});
dark.addEventListener('change', () => {
  appearance();
  if (active === 'carry' && !day.vacation) paint();
});
document.addEventListener('keydown', (e) => {
  const full = document.querySelector('.expanded');
  if (e.key === 'Escape' && full && !$('sheet').open && !e.defaultPrevented) {
    e.preventDefault();
    expand(full.id);
  }
});
let start;
$('analysis-tabs').addEventListener('touchstart', (e) => (start = e.touches.length===1?e.touches[0]:null), {
  passive: true,
});
$('analysis-tabs').addEventListener('touchend', (e) => {
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  start=null;
  const target=Object.keys(panels)[Object.keys(panels).indexOf(panel)+Math.sign(-dx)];
  if(target&&Math.abs(dx)>Math.max(45,Math.abs(dy)*1.25))go(target);
});
save();
go('home');
$('launch').remove();
if ('serviceWorker' in navigator) {
  function openReminder(event) {
    if (event.test) {
      go('settings');
      $('phone').open = true;
      return;
    }
    const at =
      event.date === cleanDate(new Date()) ? event.minute + (nowMin >= 1440 ? 1440 : 0) : undefined;
    go('timeline', undefined, 'all');
    if (Number.isInteger(at)) {
      if (at < timelineStart) {
        showEarlier = true;
        timeline();
      }
      jump(at);
    }
  }
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'open-reminder') {
      tick();
      openReminder(e.data);
    }
  });
  const query = new URLSearchParams(location.search);
  if (query.has('reminder')) {
    openReminder({
      test: query.get('reminder') === 'test',
      date: query.get('date'),
      minute: Number(query.get('reminder')),
    });
    history.replaceState(null, '', '/');
  }
  navigator.serviceWorker
    .register('./sw.js?v=21u', { updateViaCache: 'none' })
    .then(() => {
      navigator.serviceWorker.ready.then(() => ($('offline').textContent = 'Offline access ready'));
    })
    .catch(() => ($('offline').textContent = 'Offline cache unavailable'));
}

function stockUse(list, id) {
  const size = {
    creatine: 1,
    d3: 5000,
    b: 1,
    magnesium: 100,
    caffeine: 100,
    theanine: 200,
    tyrosine: 500,
  };
  return total(list, id) / size[id];
}
function stockBalance(id) {
  const unit =
    id === 'creatine' ? 'g' : id === 'magnesium' ? 'tablets' : id === 'd3' ? 'softgels' : 'capsules';
  const label = id === 'd3' ? 'D3 + K2' : supplements[id].name;
  const saved = state.stock?.[id];
  let value = '',
    estimate = '';
  if (saved) {
    const used = Object.entries(state.days).reduce(
      (sum, [date, d]) =>
        sum + (parseDate(date) >= parseDate(saved.from) ? stockUse(taken(d), id) : 0),
      0,
    );
    value = Math.max(0, +((saved.amount - used).toFixed(6)));
    let balance = value;
    for (let i = 0; i < 120; i++) {
      const date = shift(session.date, i);
      const expected =
        i === 0
          ? forecast(day, nowMin).filter((x) => !day.checks[x.id])
          : entries(plan(day.vacation ? vacation.id : recommended(date), prefs));
      balance -= stockUse(expected, id);
      if (balance < 0) {
        estimate = 'Refill by ' + shortDate(date);
        break;
      }
    }
    if (value === 0) estimate = 'Out of stock';
    else if (day.vacation && !entries(schedule(day)).some((item) => item.supplement === id))
      estimate = 'Paused on vacation';
    else if (!estimate) estimate = id === 'tyrosine' ? 'As scheduled manually' : 'Covers 120 days';
  }
  return { label, value, estimate, unit };
}
function stockSummary() {
  const rows = ids.filter(id => id !== 'k2').map(id => {
    const {label, value, estimate, unit} = stockBalance(id);
    return `<label class="stock-row"><span>${label}<small id="balance-${id}" aria-live="polite">${estimate || unit}</small></span>
      <input aria-label="${label} remaining in ${unit}" aria-describedby="balance-${id}" data-stock="${id}" type="number" inputmode="${id==='creatine'?'decimal':'numeric'}" min="0" step="${id === 'creatine' ? 0.1 : 1}" max="99999" value="${value}" placeholder="–"></label>`;
  });
  $('stock').innerHTML = rows.join('');
}
