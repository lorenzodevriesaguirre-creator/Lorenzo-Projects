import {csv} from './util.js?v=10';
import {bases,badPanel,gtin} from './label.js?v=10';
import {batch,compatible,fill,enrich,countMicro,matchIngredients} from './composition.js?v=12';
import {labelledGrams} from './label.js?v=10';
import { time, sources, supplements } from './data.js?v=7e';
import { doses } from './store.js?v=7e';
import {
  slots,
  mealTitle,
  mealId,
  plannedMeal,
  dayFoods,
  moisture,
  nutritionSum,
  setTiming,
  number as n,
  escapeText as esc,
} from './meals.js?v=7e';
import {
  coverage,
  supplementValues,
  nutrients,
  references,
  guides,
  vitamins,
  minerals,
  fatty,
} from './references.js?v=10';
import {
  describe,
  search,
  imageFile,
  thumb,
  classify,
  barcode,
  product,
  readLabel,
  parseLabel,
} from './recognition.js?v=12';

import { icon } from './visual.js?v=9';
import { requestMeal, connected, planningEstimate, kcalRange, cleanLink } from './meal-review.js?v=12';
import { shift, cleanDate, parseDate } from './store.js?v=7e';
import { dayKey } from './data.js?v=7e';
const tabs = { meals: 'Diary', coverage: 'Nutrients' };
const macros = ['protein', 'carbs', 'fat'];
const paints = ['var(--accent)', 'var(--aqua)', 'var(--macro-fat)'];
const title = (k) => nutrients[k][0];
const btn = (act, label, arg = '', cls = '') =>
  `<button type="button" data-do="${act}" data-arg="${esc(arg)}" class="${cls}">${label}</button>`;
const input = (id, label, value, type = 'text', props = '') =>
  `<label>${label}<input id="nt-${id}" type="${type}" value="${esc(value)}" ${props}></label>`;
const num = (id, label, value, min = 0, max = 1000000) =>
  input(id, label, value, 'number', `min="${min}" max="${max}" step="any" inputmode="decimal"`);
const select = (id, opts, value) =>
  `<select id="nt-${id}" aria-label="${id}">${Object.entries(opts)
    .map(([k, label]) => `<option value="${k}" ${value === k ? 'selected' : ''}>${label}</option>`)
    .join('')}</select>`;
const row = (a, b) => `<div class="nline"><span>${a}</span><strong>${b}</strong></div>`;
const fold = (name, html) => `<details><summary>${name}</summary>${html}</details>`;
const clock = (m) => [Math.floor(m / 60) % 24, m % 60].map((x) => String(x).padStart(2, '0')).join(':');
const minute = (value) => (value ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : NaN);
const thumbnail = (recipe) =>
  /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(recipe?.image)
    ? `<img alt="" src="${recipe.image}">`
    : '';
const amount = (items, k) => {
  const { value, partial } = nutritionSum(items, k);
  return (value == null ? '—' : Math.round(value * 10) / 10) + (partial && value != null ? '*' : '');
};
function energy(items) {
  const estimate = planningEstimate(items, 'kcal');
  const { value, partial } = nutritionSum(items, 'kcal');
  return estimate
    ? `≈${Math.round(estimate.upper)} kcal${estimate.partial ? '*' : ''}`
    : `${value == null ? '—' : Math.round(value)} kcal${partial && value != null ? '*' : ''}`;
}
const bars = (v, color = 'var(--accent)', marker = 0) =>
  `<span class="nbar"><i style="width:${Math.min(100, v || 0)}%;background:${color}"></i>${marker ? `<b style="left:${marker}%"></b>` : ''}</span>`;
const link = (href, name) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${name}</a>`;
const referenceLinks = fold(
  'References & interpretation',
  `<p>RDA and European PRI cover nearly all healthy people in an age group. AI is used when evidence is limited. FDA DV is a label comparison. UL is a long-term upper limit. A single day cannot establish deficiency or predict health benefits.</p>
<p>US references change at 19. EFSA uses adult values from 18. Some European references depend on energy, phytate or different vitamin forms. Those comparisons are omitted. B6 merits review across systems, especially with long-term supplementation. Discuss high intakes with your clinician.</p>
<p>USDA values use edible weights. Cooking changes yield and water. Choose the entry that matches how you weighed the food. The original routine retains your moisture estimates. Modified foods use database water and your milk setting.</p>
${Object.entries({
  'US dietary references':
    'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html',
  'European references': 'https://multimedia.efsa.europa.eu/drvs/index.htm',
  'FDA Daily Values':
    'https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels',
  'NIH nutrient fact sheets': 'https://ods.od.nih.gov/factsheets/list-all/',
  'Protein & exercise':
    'https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/',
  'MEXT · Japan, 2023 (translated entries)':
    'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html',
  'USDA FoodData Central · FNDDS 2021–23': 'https://fdc.nal.usda.gov/download-datasets/',
  'USDA SR Legacy · 2018': 'https://fdc.nal.usda.gov/download-datasets/',
  'Open Food Facts · ODbL': 'https://world.openfoodfacts.org/data',
  'Nutricost D3 + K2': sources.d3Label,
  'Methylated B · half serving': sources.bLabel,
  'NOW magnesium': sources.magLabel,
  'Vitamin D limits': sources.d3Limit,
  'EFSA B6 limits': sources.b6Limit,
})
  .map(([label, url]) => link(url, label))
  .join('')}`,
);
const pct = (v) => (v == null ? '—' : n(Math.round(v * 10) / 10) + '%');
function nutrientRow(r, mode, only, items,week,expanded) {
  const { id, label, unit, food, sup, total, target, personal, ul, percent } = r;
  const display = (v) => (v == null ? '—' : n(v) + ' ' + unit);
  const inferred=items.some(x=>x.match?.keys?.includes(id));
  const contributors = items
    .map(item => ({ name: (item.match?.keys?.includes(id)?'≈ ':'')+item.name, value: nutritionSum([item], id).value }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)
    ;
  const scaled = target && mode !== 'amount';
  const before = food != null && scaled ? (100 * food) / target : null;
  const scale = scaled ? Math.max(125, Math.min(180, percent || 0)) : null;
  const upper = ul ? `UL ${n(ul)} ${r.limitUnit}` : '';
  const line = (value, pc, color, name) =>
    `<div class="ncompare"><small>${name}</small><span>${display(value)}</span>${scaled ? `<strong>${pct(pc)}</strong>` : ''}</div>${scaled ? bars((pc * 100) / scale, color, 10000 / scale) : ''}`;
  const limited = ['added', 'sat', 'na'].includes(id);
  const gap =
    personal && !limited && r.amount != null && !r.partial && mode !== 'dv'
      ? Math.max(0, personal - r.amount)
      : null;
  const missing=items.filter(x=>!Number.isFinite(x.values?.[id])).map(x=>esc(x.name||'Unspecified food'));
  const highest=Math.max(...week.map(d=>d.rows[id]?.amount||0),0.001);
  const trend=week.map(d=>{
    const r=d.rows[id];
    return `<div><span>${d.label}</span><i><b style="width:${100*(r?.amount||0)/highest}%"></b></i><span>${display(r?.amount)}${r?.partial&&r.amount!=null?'*':''}</span></div>`
  }).join('');
  return `<details class="nmetric" data-nutrient="${id}" ${expanded.has(id)?'open':''}><summary><span class="nline"><b>${label}</b><small class="${r.review ? 'nwarn' : ''}">${r.review ? 'Review · ' : ''}${upper} ›</small></span>
    ${line(food, before, 'var(--aqua)', 'Food')}
    ${only || total === food ? '' : line(total, percent, 'var(--accent)', 'Combined')}
    <small>${target ? `${mode === 'dv' ? 'DV' : r.kind} ${display(target)}` : 'Quantity only'}${food==null?' · No food data':r.partial?' · Partial':''}${inferred?' · Estimated':''}</small>
    </summary>
    ${missing.length?'<p>Missing food data · '+missing.join(', ')+'</p>':''}
    <h3>Last seven days</h3><div class="week-trend">${trend}</div><small>* Partial · — unknown</small>
    ${contributors.length ? '<h3>Top food sources</h3>' +
      contributors.map(item => row(esc(item.name), display(item.value))).join('') : ''}
    ${!only && sup !== 0 ? row('Supplement contribution', display(sup)) : ''}
    ${personal && mode === 'dv' ? row(r.kind, display(personal)) : ''}${r.dv && mode !== 'dv' ? row('FDA DV', display(r.dv)) : ''}
    ${gap != null ? row('Gap in logged intake', display(gap)) : ''}
    ${id === 'd' && r.amount != null ? row('Vitamin D', n(r.amount * 40) + ' IU') : ''}
    ${ul ? `<p>${upper} · ${r.scope}</p>` : ''}
    ${id === 'b6' ? '<p>US UL at 18 is 80 mg. EFSA uses 12 mg for adults. Check total B6 across products.</p>' : ''}
    ${percent > 180 && scaled ? fold('Full scale', bars((before * 100) / percent, 'var(--aqua)', 10000 / percent) + (only || total === food ? '' : bars(100, 'var(--accent)', 10000 / percent))) : ''}
    <p>${guides[id] || (fatty.includes(id) ? 'Fat composition varies with cooking oils and the type of food.' : 'Use the recorded amount alongside your overall diet.')}</p>
    ${r.review ? '<p class="nwarn">The recorded amount reaches the upper limit. Review the source and serving size with a clinician.</p>' : ''}
    </details>`;
}
function analysis(record, profile) {
  const { items, meals } = dayFoods(record);
  const ref = references(profile);
  const sum = (k) => nutritionSum(items, k).value;
  const kcal = sum('kcal');
  const metricChart = (entries, unit) => {
    const max = Math.max(1, ...entries.map((x) => x[1] || 0));
    return entries
      .map(([name, v, extra], i) =>
        fold(
          row(esc(name), v == null ? '—' : n(v) + ' ' + unit) + bars((v * 100) / max, paints[i % 3]),
          extra,
        ),
      )
      .join('');
  };
  const fatRows = (keys) =>
    metricChart(
      keys.map((k) => [
        title(k),
        sum(k),
        `<p>${guides[k] || 'Known amounts from logged ingredients.'}</p>` +
          meals.map((m) => row(esc(m.recipe?.name || mealTitle(m.id)), amount(m.recipe?.items || [], k))).join(''),
      ]),
      nutrients[keys[0]][1],
    );
  return `<div class="nbox">${macros
      .map((k, i) => {
        const v = sum(k),
          share = kcal && v != null ? ((v * [4, 4, 9][i]) / kcal) * 100 : null;
        return fold(
          row(title(k), pct(share)) + bars(share, paints[i]),
          row('Reference range', ref.ranges[i]) +
            meals.map((m) => row(esc(m.recipe?.name || mealTitle(m.id)), amount(m.recipe?.items || [], k) + ' g')).join(''),
        );
      })
      .join('')}
    <p>Energy shares use 4 / 4 / 9 kcal per gram. Rounding, fibre and missing fields can change the sum. * Partial data.</p>
    ${profile.training && profile.age >= 18 ? `<p>Adult athlete protein context · ${n(profile.weight * 1.2)}–${n(profile.weight * 2)} g/day at ${n(profile.weight)} kg. This range is separate from the population reference.</p>` : ''}</div>
    <h2>Meals</h2><div class="nbox">${
      !meals.length
        ? '<p>Log a meal to see its contribution.</p>'
        : metricChart(
            meals.map((m) => [
              m.recipe?.name || mealTitle(m.id),
              nutritionSum(m.recipe?.items || [], 'kcal').value,
              (m.recipe?.items || []).map((item) => row(esc(item.name), energy([item]))).join('') +
                btn('edit', 'Edit meal', m.id),
            ]),
            'kcal',
          )
    }</div>
    <div class="nbox">${fold('Fatty acids', fatRows(['sat', 'mono', 'poly', 'trans', 'ala', 'la']) + fatRows(['epa', 'dha']))}
    ${fold('Dietary water · ' + n(meals.reduce((a, m) => a + m.milk + m.solid, 0)) + ' ml', meals.map((m) => row(mealTitle(m.id), m.milk + ' ml milk + ' + m.solid + ' ml food' + (m.unknown ? '*' : ''))).join('') + btn('water', 'Open hydration'))}
    </div>`;
}
export function nutritionView(root, api) {
  let undo, selectedRows=[], nutrientQuery='', expandedKeys=new Set();
  const mass=items=>n(items.reduce((a,x)=>a+x.grams,0));
  const labelKey=k=>nutrients[k]?.[0]||({kcal:'Energy',water:'Water'}[k]||k);
  const estimateKey=(x,k)=>x.match?.keys?.includes(k);
  const remember=()=>{undo=structuredClone(draft)};
  let view = 'meals',
    draft,
    id,
    at,
    actual,
    picture,
    description = '',
    results = [],
    library = [],
    guess = [],
    notice = '',
    labelData,
    revision = 0;
  let mode = 'personal',
    only = false,
    filter = 'all';
  let correction = '',
    keepPhoto = false,
    needsCode = false,
    pending = null;
  let intent = 'new',
    extraId = '',
    diaryOffset = 0,
    returnTo = 'meals',
    prevEditor = null;
  const ctx = api.context;
  const settings = () => (ctx().state.nutrition ??= {});
  const profile = () => ({
    age: 18,
    height: 168,
    sex: 'm',
    system: 'us',
    training: true,
    days: 'Mon, Wed, Fri, Sun',
    range: '55–60 kg',
    goals: 'Recovery, concentration, general health and sleep',
    ...settings().profile,
    weight: ctx().state.h.weight,
  });
  const field = (key) => root.querySelector('#nt-' + key);
  const val = (key) => field(key)?.value;
  const top = () => !root.hidden && document.getElementById('viewport').scrollTo(0, 0);
  function reset() {
    pending?.abort();
    undo = pending = prevEditor = null;
    keepPhoto = needsCode = false;
    extraId = correction = '';
    intent = 'new';
    diaryOffset = 0;
    returnTo = 'meals';
    replacing = matching = null;
    view = 'meals';
    draft = picture = null;
    notice = description = '';
    results = guess = [];
    revision++;
  }
  function show(page) {
    view = page;
    revision++;
    render();
    top();
  }
  function commit(message) {
    reset();
    api.commit();
    top();
    api.toast(message);
  }
  const saved = () => (settings().saved ??= []);
  const plan = (slot) => plannedMeal(ctx().state, ctx().day, slot);
  const meal = (slot) => ctx().water.mealRows.find((m) => m.id === slot);
  async function edit(slot, recipe) {
    reset();
    extraId = 'extra' + crypto.randomUUID().replaceAll('-', '');
    id = slot || extraId;
    const old = meal(id);
    at =
      old?.at ??
      (id === 'lunch' ? (ctx().day.routine?.lunch ?? settings().times?.lunch ?? 750) : ctx().now);
    actual = old?.logged ? old.at : null;
    draft = structuredClone(
      recipe || old?.recipe || (old?.logged ? null : plan(id)) || { name: mealTitle(id), items: [] },
    );
    // Recheck older unmatched entries on the editable copy only.
    if(draft.items.some(x=>!x.code&&!x.match&&!x.noAutoMatch)){
      const ticket=++revision;
      const items=await matchIngredients(draft.items);
      if(ticket!==revision)return;
      draft.items=items;
    }
    show(draft.items.length ? 'edit' : 'identify');
  }
  function planningView(items) {
    const rows = [
      ['kcal', 'Energy', 'kcal'],
      ['sat', 'Saturated fat', 'g'],
      ['na', 'Sodium', 'mg'],
      ['added', 'Added sugar', 'g'],
      ['trans', 'Trans fat', 'g'],
    ].flatMap(([key, name, unit]) => {
      const estimate = planningEstimate(items, key);
      if (!estimate) return [];
      const format = (value) =>
        value.toLocaleString('en-US', { maximumFractionDigits: unit === 'g' ? 1 : 0 });
      const usual = format(estimate.value),
        higher = format(estimate.upper);
      if (usual === higher) return [];
      return [
        { key, higher, line: row(name, `${usual} → ${higher} ${unit}${estimate.partial ? '*' : ''}`) },
      ];
    });
    if (!rows.length) return '';
    const title = 'How portions affect this estimate';
    return `<details class="planning"><summary>${title}</summary>${rows.map((r) => r.line).join('')}
    <p>Usual → displayed high estimate. Macros and nutrient coverage use usual portions. Modelled 80th percentile using a triangular range from low, usual and high portion sizes. This assumes portions vary together. Actual odds are unknown. * Partial data.</p></details>`;
  }
  function dayOverview(items, label, breakdown) {
    const values = macros.map((key, i) => (nutritionSum(items, key).value || 0) * [4, 4, 9][i]);
    const sum = values.reduce((a, b) => a + b, 0);
    const total = nutritionSum(items, 'kcal');
    const higher = planningEstimate(items, 'kcal');
    const display =
      total.value != null
        ? Math.round(higher?.upper ?? total.value).toLocaleString('en-US')
        : items.length
          ? '—'
          : '0';
    const incomplete = total.partial || macros.some(key => nutritionSum(items, key).partial);
    const high = higher && Math.round(higher.upper) !== Math.round(total.value);
    return `<div class="diary-energy">
      <div class="energy-count"><b>${display}</b><span>kcal${total.partial ? '*' : ''}</span><small>${high ? 'High estimate' : label}</small></div>
      <svg aria-hidden="true" class="macro-ring" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="10"/>
        ${sum ? values.map((value,i) => {
          if(!value) return '';
          const start = 100 * values.slice(0,i).reduce((x,y)=>x+y,0)/sum;
          const part = 100 * value / sum;
          const gap = part===100?0:Math.min(1.05,part*.12);
          return `<circle fill="none" cx="60" cy="60" r="52" stroke="${paints[i]}" stroke-width="10" transform="rotate(-90 60 60)" pathLength="100" stroke-dasharray="${part-gap} 100" stroke-dashoffset="${-start-gap/2}"/>`;
        }).join('') : ''}</svg>
      <div class="energy-facts">${macros.map((key, i) => `<div><small><i class="ndot" style="background:${paints[i]}"></i>${['Protein', 'Carbs', 'Fat'][i]}</small><b>${items.length ? amount(items, key) : '0'} g</b></div>`).join('')}</div>
      ${high ? `<small>Usual portions · ${Math.round(total.value).toLocaleString('en-US')} kcal</small>` : ''}${incomplete ? '<small>* Partial total · — unknown</small>' : ''}${planningView(items)}
      ${breakdown ? `<details class="macro-detail"><summary>Macro & meal breakdown</summary>${breakdown}</details>` : ''}</div>`;
  }
  function overview() {
    const { date, water, record, day, state } = ctx();
    const focus = shift(date, diaryOffset);
    const history = diaryOffset !== 0;
    const selected = history ? state.hdays[dayKey(focus)] : record;
    const { items, meals } = dayFoods(selected);
    const high = history
      ? []
      : coverage(items, supplementValues(day, record.supplements), profile()).filter((r) => r.review);
    const planned = water.mealRows.filter((m) => !m.logged);
    if (!meal('lunch'))
      planned.push({ id: 'lunch', at: day.routine?.lunch ?? settings().times?.lunch ?? 750 });
    planned.sort((a, b) => a.at - b.at);
    const entries = history
      ? Object.entries(selected?.meals || {}).map(([id, m]) => ({ ...m, id }))
      : water.mealRows.filter((m) => m.logged);
    const entry = (m, logged) => {
      const recipe = logged ? m.recipe : plan(m.id);
      const type = slots[m.id] || (recipe?.kind === 'snack' ? 'Snack' : 'Extra meal');
      const label = recipe?.name || type;
      let detail = '';
      if (logged) detail = type === label ? '' : type;
      else if (m.skipped) detail = 'Skipped';
      else if (!recipe) detail = '';
      else
        detail =
          recipe.name === type
            ? recipe.items.length > 1
              ? recipe.items.length + ' ingredients'
              : recipe.items[0]?.name
            : type;
      const action = history ? 'repeat' : 'edit';
      const control = history
        ? 'Reuse'
        : logged
          ? recipe
            ? energy(recipe.items)
            : 'Add details'
          : m.skipped
            ? 'Edit'
            : recipe
              ? 'Log'
              : 'Add food';
      const symbol = {breakfast:'morning',lunch:'midday',kiwi:'snack',dinner:'sleep'}[m.id] || (recipe?.kind==='snack'?'snack':'meal');
      const content = `${thumbnail(recipe) || `<i class="food-symbol f-${symbol}">${icon(symbol,20)}</i>`}<span><b>${esc(label)}</b><small>${time(m.at)}${detail ? ' · ' + esc(detail) : ''}</small></span>`;
      if (history && !recipe)
        return `<div class="nmeal"><span>${content}</span><small>Water only</small></div>`;
      if (!logged && !m.skipped && recipe)
        return `<div class="nmeal">${btn(action, content, m.id, 'nopen')}${btn('quick', control, m.id, 'nquick')}</div>`;
      const suffix = `<span class="entry-action">${control}</span>`;
      return `<div class="nmeal">${btn(action, content + suffix, m.id, 'nopen')}</div>`;
    };
    const dateText = focus.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    return `<div class="day-nav">${btn('past', icon('back', 17) + '<span class="sr-only">Previous day</span>')}
       <label class="diary-date">${icon('calendar',16)}${history ? dateText : 'Today, ' + dateText}<input type="date" aria-label="Choose diary date" id="nt-date" max="${cleanDate(date)}" value="${cleanDate(focus)}"></label>
       ${history ? btn('next', icon('next', 17) + '<span class="sr-only">Next day</span>') : '<span></span>'}</div>
      ${dayOverview(items, meals.length ? meals.length + (meals.length === 1 ? ' entry' : ' entries') : 'No entries', !history && items.length ? analysis(record, profile()) : '')}
      ${
        history
          ? btn('today', 'Back to today', '', 'nchip')
          : `<div class="log-actions">
        ${btn('add', icon('add', 19) + 'Log meal', '', 'primary')}
        ${btn('snack', '＋ Snack', '', 'nchip')}${btn('library', 'Saved', '', 'nchip')}
      </div>`
      }
      ${high.length ? btn('alerts', icon('info', 16) + 'Review ' + high.map((x) => x.label).join(', ') + icon('next', 14), '', 'review-link') : ''}
      ${
        entries.length
          ? `<h2>Food log</h2><div class="nbox nlist">${entries
              .sort((a, b) => b.at - a.at)
              .map((m) => entry(m, true))
              .join('')}</div>`
          : history
            ? '<p>No meals logged this day.</p>'
            : ''
      }
      ${history || !planned.length ? '' : `<h2>Planned</h2><div class="nbox nlist">${planned.map((m) => entry(m, false)).join('')}</div>`}`;
  }
  function dashboard() {
    const context=ctx(), history=diaryOffset!==0;
    const date=shift(context.date,diaryOffset), dateKey=dayKey(date);
    const record=history?(context.state.hdays[dateKey]||{}):context.record,
      day=history?context.state.days[dateKey]:context.day, p=profile();
    const { items } = dayFoods(record);
    const rows = coverage(
      items,
      supplementValues(day, record.supplements),
      p,
      mode,
      only,
    );
    const filters = {
      all: 'All nutrients',partial:'Partial data',missing:'Missing food data',matched:'Includes estimates',
      vit: 'Vitamins',
      b: 'B vitamins',
      min: 'Minerals',
      fat: 'Fatty acids',
      low: 'Below reference',
      high: 'Review upper limit',
      sup: 'Supplemented',
    };
    const matches = rows.filter(
      (x) =>
        ({
          all: true,partial:x.partial&&x.food!=null,missing:x.food==null,matched:items.some(item=>estimateKey(item,x.id)),
          vit: vitamins.includes(x.id),
          b: /^b\d/.test(x.id),
          min: minerals.includes(x.id),
          fat: fatty.includes(x.id),
          low:
            x.amount != null &&
            x.personal &&
            x.amount < x.personal &&
            !['na', 'sat', 'added'].includes(x.id),
          high: x.review,
          sup: x.sup > 0,
        })[filter],
    );
    const week=Array.from({length:7},(_,i)=>{
      const d=shift(date,i-6),key=dayKey(d),r=context.state.hdays[key]||{};
      const daily=i===6?rows:coverage(dayFoods(r).items,supplementValues(context.state.days[key],r.supplements),p,mode,only);
      return {label:d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric'}),rows:Object.fromEntries(daily.map(row=>[row.id,row]))};
    });
    selectedRows=matches;
    return `<div class="review-meta">${date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})} ${history?btn('present','Today'):''}</div><div class="nutrient-person">${p.system === 'eu' ? 'EFSA' : 'US DRI'} · ${p.age} · ${p.sex === 'm' ? 'Male' : 'Female'}</div>
    <div class="nfields">${select('mode', { personal: 'Personal', dv: 'FDA DV', amount: 'Amounts' }, mode)}${select('scope', { both: 'Food + stack', food: 'Food only' }, only ? 'food' : 'both')}</div>
    ${select('filter', filters, filter)}
    ${input('nutquery','Find nutrient',nutrientQuery,'search','placeholder="e.g. iron or B12"')}
    <div class="section-title"><small id="nt-count" role="status"></small>${btn('exportN','Export CSV','','text')}</div>
    ${items.some(x=>x.match)?'<p class="caption">Estimated values include matched foods. Open the meal to check the source.</p>':''}
    <details class="coverage-key"><summary>How to read coverage</summary>
    <p>The tick marks 100%. A second bar appears when supplements change the total. A dash means unknown. Partial totals omit missing values. Upper limits check all logged supplements, even in Food only.</p></details>
    ${history?'':`<div class="nbox">${fold(
      'Supplement breakdown',
      doses(day)
        .map((x) =>
          row(
            esc(x.name || x.id),
            day.checks[x.id]
              ? n(day.amounts?.[x.id] ?? x.amount) +
                  ' ' +
                  esc(supplements[x.supplement].unit) +
                  ' · logged'
              : day.skip?.[x.id]
                ? 'Skipped'
                : 'Planned',
          ),
        )
        .join('') +
        (record.supplements || [])
          .map((x, i) => row(esc(x.name), btn('removeSup', 'Remove', i)))
          .join('') +
        '<p>B complex uses half the two-capsule label per capsule. Magnesium includes elemental magnesium from both labels. Check your bottle for formulation changes.</p>' +
        btn('supp', '＋ Log another supplement'),
    )}</div>`}
    <div class="nbox">${matches.map((r) => nutrientRow(r, mode, only, items,week,expandedKeys)).join('') || '<p>No matching entries.</p>'}</div>${referenceLinks}`;
  }
  function visibleRows(){
    const q=nutrientQuery.trim().toLowerCase();
    return selectedRows.filter(x=>!q||x.label.toLowerCase().includes(q)||x.id===q);
  }
  function filterRows(){
    const ids=new Set(visibleRows().map(r=>r.id));
    for(const el of root.querySelectorAll('[data-nutrient]'))el.hidden=!ids.has(el.dataset.nutrient);
    field('count').textContent=ids.size+' of '+selectedRows.length+' nutrients';
  }
  root.addEventListener('toggle',e=>{
    const key=e.target.dataset?.nutrient;
    if(key&&root.contains(e.target))expandedKeys[e.target.open?'add':'delete'](key);
  },true);
  function profileView() {
    const p = profile();
    return `<div class="nbox"><div class="nfields">${num('age', 'Age · 14–50', p.age, 14, 50)}<label>Sex${select('sex', { m: 'Male', f: 'Female' }, p.sex)}</label>
      ${num('height', 'Height · cm', p.height, 90, 250)}${num('weight', 'Weight · kg', p.weight, 35, 150)}</div>
      ${input('range', 'Usual range', p.range)}
      <label>References${select('system', { us: 'US · National Academies', eu: 'Europe · EFSA (18+)' }, p.system)}</label>
      <label class="nline">Resistance training<input id="nt-training" type="checkbox" ${p.training ? 'checked' : ''}></label>
      ${input('days', 'Usual training days', p.days)}${input('goals', 'Goals', p.goals)}
      <p>Weight also updates Hydration. Set a specific gym session in your daily routine.</p>
      ${btn('saveProfile', 'Save profile', '', 'primary')}</div>${referenceLinks}`;
  }
  function collect() {
    const { state } = ctx();
    const recent = Object.keys(state.hdays)
      .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
      .map(key => state.hdays[key])
      .flatMap((r) =>
        Object.values(r.meals)
          .map((m) => m.recipe)
          .filter(Boolean),
      );
    const recipes = [...saved(), ...Object.keys(slots).map(plan).filter(Boolean), ...recent];
    const foods = [...Object.values(settings().products || {}), ...recipes.flatMap((r) => r.items)];
    const seen = new Set();
    return [...recipes, ...foods.map((i) => ({ name: i.name, items: [i] }))].filter((x) => {
      const key = x.name + JSON.stringify(x.items);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  function libraryView() {
    library = collect();
    return `${input('library', 'Search meals & ingredients', '', 'search')}<div id="nt-list" class="nbox nlist">${libraryRows('')}</div>`;
  }
  function libraryRows(q) {
    return (
      library
        .map((recipe, i) => {
          if (
            ![recipe.name, ...recipe.items.map((item) => item.name)]
              .join(' ')
              .toLowerCase()
              .includes(q.toLowerCase())
          )
            return '';
          return `<div class="nmeal">${btn('reuse', `${thumbnail(recipe)}<span><b>${esc(recipe.name)}</b><small>${saved().includes(recipe) ? 'Favourite · ' : ''}${energy(recipe.items)} · ${recipe.items.length} ${recipe.items.length === 1 ? 'ingredient' : 'ingredients'}</small></span>`, i, 'nopen')}${saved().includes(recipe) ? btn('unsave', 'Remove', saved().indexOf(recipe)) : ''}</div>`;
        })
        .filter(Boolean)
        .slice(0, 75)
        .join('') || '<p>No matching meals. Try another name or log a meal in Diary.</p>'
    );
  }
  function profileSummary(items) {
    const micro=[...vitamins,...minerals];
    const counts=micro.filter(k=>items.some(x=>Number.isFinite(x.values?.[k]))).length;
    const groups=[['Vitamins',vitamins],['Minerals',minerals],['Fibre, sugars & fats',['fiber','sugar','added','cholesterol',...fatty]],['Amino acids',['his','ile','leu','lys','met','phe','thr','trp','val']],['Other',['caffeine']]];
    const rows=coverage(items,{},profile(),'amount',true);
    const summaries=groups.map(([name,keys])=>{
      const entries=rows.filter(r=>keys.includes(r.id));
      return fold(name+' · '+entries.filter(r=>r.food!=null).length+'/'+keys.length,
        entries.map(r=>{
          const estimated=items.some(x=>x.match?.keys?.includes(r.id));
          return row(r.label,r.food==null?'—':(estimated?'≈ ':'')+n(r.food)+' '+r.unit+(r.partial?' *':''));
        }).join(''));
    }).join('');
    const samples=[['fiber','Fibre'],['na','Sodium'],['potassium','Potassium'],['ca','Calcium'],['fe','Iron'],['mg','Magnesium'],['c','Vitamin C']].filter(([k])=>items.some(x=>x.values[k]!=null)).slice(0,3);
    return `<section class="food-profile"><div class="profile-bits">${samples.map(([key,label])=>{
      const {value,partial}=nutritionSum(items,key);
      return `<div><small>${label}</small><b>${items.some(x=>x.match?.keys?.includes(key))?'≈ ':''}${n(value)} ${nutrients[key][1]}${partial?'*':''}</b></div>`;
    }).join('')}</div><details><summary>Nutrient profile · ${counts}/${micro.length} vitamins & minerals</summary>
    <p>Values for this portion. * Partial sum · ≈ matched estimate · — unavailable. Counts include reported zeros.</p>${summaries}</details>
    ${items.filter(x=>x.scanned?.length).map(x=>`<small>Read from photo · Check ${esc(x.scanned.map(labelKey).join(', '))} against the package.</small>`).join('')}
    ${items.map((x,i)=>{
      if(x.match){
        const m=x.match;
        const count=m.keys.filter(k=>micro.includes(k)).length;
        const origin=m.method|| (m.code?'Selected match':'Ingredient estimate');
        const detail=m.name?esc(m.name):esc(x.name);
        return `<details class="match-info"><summary>${esc(origin)} · ${detail}</summary>
          <small>${esc(x.name)} · ${count} vitamin and mineral estimates</small>
          <small>${esc(m.source)} ${cleanLink(m.url)?link(esc(m.url),'Source ↗'):''}</small>
          <p>${esc(m.keys.map(labelKey).join(', '))}</p>
          ${btn('unmatch','Remove estimates',i,'nchip')}</details>`;
      }
      if(countMicro(x)===micro.length)return '';
      const note=x.noAutoMatch?'Estimates removed':x.code?'Some nutrients are unavailable':'No close match';
      return `<small>${note} · ${esc(x.name)}</small>${btn('match','Find nutrient match',i,'nchip')}`;
    }).join('')}</section>`;
  }
  function totals() {
    const old = meal(id);
    const water =
      old &&
      ((draft.original && !old.logged) ||
        (old.logged && JSON.stringify(draft.items) === JSON.stringify(old.recipe?.items)))
        ? old
        : moisture(draft, ctx().state.h);
    const range = kcalRange(draft.items);
    return (
      dayOverview(
        draft.items,
        range ? `${range[0]}–${range[1]} kcal` : draft.review ? 'Estimate' : 'Total',
      ) +
      profileSummary(draft.items) +
      `<small class="nmoisture">${water.unknown && !water.milk && !water.solid ? 'Dietary water unknown' : water.milk + water.solid + ' ml dietary water' + (water.unknown ? ' · partial' : '')}</small>`
    );
  }
  function sourcesFor(review) {
    if (!review) return '';
    const links = (review.links || []).map(cleanLink).filter(Boolean);
    const hasMenu = draft.items.some((x) => x.source?.startsWith('Menu nutrition'));
    const note = hasMenu
      ? 'Menu nutrition'
      : review.webUnavailable
        ? 'No web result · check food matches'
        : review.searched
          ? 'Food search · check sources'
          : '';
    const display = links.slice(0, 5);
    return `<div class="meal-evidence">${note ? `<small>${note}</small>` : ''}
      ${display.map((url) => link(esc(url.href), esc(url.hostname.replace(/^www\./, '')))).join('')}</div>`;
  }
  function editor() {
    const old = meal(id);
    const logged = old?.logged;
    const review = draft.review;
    const title = logged
      ? 'Save changes'
      : 'Log ' + (slots[id] || (draft.kind === 'snack' ? 'snack' : 'meal')).toLowerCase();
    const dup=draft.items.some((x,i,a)=>a.slice(0,i).some(y=>x.name.trim().toLowerCase()===y.name.trim().toLowerCase()&&x.grams===y.grams));
    return `<div class="review-meta">${draft.kind==='snack'?'Snack':mealTitle(id)} · ${mass(draft.items)} g</div><div class="review-title">${thumbnail(draft)}
      <label><span class="sr-only">Meal name</span><textarea maxlength="90" rows="1" id="nt-name" placeholder="Name your meal">${esc(draft.name)}</textarea></label>
      ${draft.image ? btn('clearImage', icon('close', 16) + '<span class="sr-only">Remove thumbnail</span>') : ''}</div>
      ${draft.items.length ? `<div id="nt-total">${totals()}</div>` : ''}
      ${
        draft.items.length
          ? `
        <p id="nt-duplicates" class="nwarn" ${dup?'':'hidden'}>Two identical portions. Check the quantities before logging.</p>
        ${review?.question ? btn('revise', esc(review.question) + ' ›', '', 'question') : ''}
        <div class="eaten">${input('actual', 'Eaten at', clock(actual ?? ctx().now), 'time')}
          ${btn('confirm', title, '', 'primary')}</div>
        <div class="review-actions">${btn('revise', icon('edit', 16) + ' Correct estimate') + btn('newMeal', 'Replace meal')}</div>`
          : btn('newMeal', 'Choose food', '', 'primary')
      }
      ${sourcesFor(review)}
      ${review?.assumption ? `<p class="nassumption">${esc(review.assumption)}</p>` : ''}
      <div class="review-heading"><h2>Portions</h2>${btn('more', icon('add', 17) + ' Add')}</div>
      ${undo?btn('undoPortion','Undo portion change','','nchip'):''}
      ${draft.items.length?fold('Resize recipe',input('multiple','Serving multiple',1,'number','min="0.01" step="any" inputmode="decimal"')+btn('scale','Apply to all portions','','nchip')):''}
      <div class="nbox nlist portions">
      ${
        draft.items
          .map((item, i) => {
            const unit = item.servings ? 'serv' : item.ml != null ? 'ml' : 'g',
              url = cleanLink(item.url);
            return `<div class="portion">
          <div class="portion-line">
            <button type="button" data-do="detail" data-arg="${i}" class="portion-name" aria-expanded="false"><span>${esc(item.name)} ${icon('down', 14)}</span>
            <small id="nt-part${i}">${energy([item])}${item.note && item.note !== item.grams + ' g' ? ' · ' + esc(item.note) : ''}</small></button>
            <label><input aria-label="${esc(item.name)} in ${unit}" type="number" inputmode="decimal" data-qty="${i}" step="any" min=".01" max="20000" value="${roundPortion(item.servings ?? item.ml ?? item.grams)}">${unit}</label>
          </div>
          <div id="nt-info${i}" class="portion-info" hidden>
            <div class="nline">${btn('replace', 'Replace', i) + btn('delete', 'Remove', i)}</div>
            <small>${esc(item.source)}</small>
            ${item.manual?.length?'<small>Edited here · '+esc(item.manual.map(labelKey).join(', '))+'</small>':''}
            ${item.typed?.length?'<small>Typed panel · '+esc(item.typed.map(labelKey).join(', '))+'</small>':''}
            ${fold('Correct a nutrient',select('nut'+i,Object.fromEntries(['kcal','water',...Object.keys(nutrients)].map(k=>[k,labelKey(k)+' · '+(nutrients[k]?.[1]||(k==='kcal'?'kcal':'g'))])), 'kcal')+num('fix'+i,'Amount in this portion','')+btn('correctField','Update amount',i,'nchip'))}
            ${url ? link(esc(url.href), esc(url.hostname) + ' ↗') : item.barcode ? link('https://world.openfoodfacts.org/product/' + encodeURIComponent(item.barcode), 'Open Food Facts ↗') : ''}
            ${fold('All nutrients', `<div id="nt-values${i}">${itemData(item)}</div>`)}
          </div></div>`;
          })
          .join('') || '<p>Add a food to log this meal.</p>'
      }</div>
      <div class="nbox nlist other-actions">
      ${draft.items.length ? btn('save', icon('add', 16) + ' Save to favourites') : ''}
      ${prevEditor?.items.length ? btn('restore', 'Undo last analysis') : ''}
      ${
        logged
          ? ''
          : fold(
              'Meal time & defaults',
              input('time', 'Planned for', clock(at), 'time') +
                (draft.items.length
                  ? `<div class="nfields">${btn('plan', 'Plan for today') + btn('default', 'Set as default')}</div>`
                  : '') +
                (plan(id) ? btn('resetMeal', 'Use default meal') : '') +
                (old && !['breakfast', 'kiwi', 'dinner'].includes(id)
                  ? btn('removePlan', 'Remove plan')
                  : ''),
            )
      }
      ${logged ? btn('undoLog', 'Remove from log') : old ? btn('skip', old.skipped ? 'Restore meal' : 'Skip today') : ''}
      </div>
      ${id === 'dinner' && draft.original ? '<p>Chicken weight is raw. Edit the portion for today.</p>' : ''}`;
  }
  const roundPortion = (v) => Math.round(v * 100) / 100;
  const itemData = (x) =>
    Object.entries(nutrients)
      .filter(([k]) => x.values[k] != null)
      .map(([k, [name, unit]]) => row(name, (estimateKey(x,k)?'≈ ':'')+n((x.values[k] * x.grams) / 100) + ' ' + unit))
      .join('');
  const file = (key, text, camera = false) =>
    `<label class="nchip" tabindex="0" role="button">${text}<input hidden type="file" id="nt-${key}" accept="image/*" ${camera ? 'capture="environment"' : ''}></label>`;
  const cameraIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
  const uploadIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.7"/><path d="M3 17l5-4 4 3 5-6 4 4"/></svg>';
  function identify() {
    const revise = intent === 'correct';
    const slotChoices = Object.fromEntries(Object.entries(slots).filter(([k]) => !meal(k)?.logged));
    const pairing = needsCode || !connected();
    if (pending)
      return `<div class="nbox working" role="status">
      ${picture ? `<img src="${thumb(picture)}" alt="Meal">` : ''}
      <h2>Analysing your meal…</h2><p>Checking portions, labels and nutrient sources.</p>
      <div class="nprogress"></div>
      ${btn('stop', 'Cancel')}</div>`;
    return `${
      intent === 'new'
        ? `<div class="slot-select">${select('slot', { ...slotChoices, extra: 'Extra meal', snack: 'Snack' }, slots[id] ? id : draft.kind === 'snack' ? 'snack' : 'extra')}
        ${input('actual', 'Eaten at', clock(actual ?? ctx().now), 'time')}</div>`
        : ''
    }
      ${revise ? `<p>${esc(draft.review?.question || draft.name)}</p>` : ''}
      <div class="nbox composer">
        ${picture ? `<div class="preview"><img alt="Your meal" src="${picture.toDataURL('image/jpeg', 0.7)}">${btn('clearPhoto', icon('close', 17) + '<span class="sr-only">Remove photo</span>')}</div>` : ''}
        <textarea id="nt-desc" aria-label="${revise ? 'Correction' : 'Describe your meal'}" maxlength="${revise ? 600 : 1500}" placeholder="${revise ? 'e.g. I only ate half the rice and had no sauce.' : 'Describe a meal or snack, or add a photo. Include the portion and restaurant if known.'}">${esc(revise ? correction : description)}</textarea>
        <div class="attachments">${file('camera', cameraIcon + ' Camera', true)}${file('upload', uploadIcon + ' Photos')}</div>
      </div>
      ${picture ? `<div class="menu-mode"><label class="keep"><input type="checkbox" id="nt-keep" ${keepPhoto ? 'checked' : ''}>Save thumbnail</label></div>` : ''}
      ${
        pairing
          ? `<div class="pair" id="nt-pair">
        ${input('pin', 'Device code · first AI scan', '', 'password', 'inputmode="numeric" pattern="[0-9]*" maxlength="10" autocomplete="off" placeholder="10 digits"')}
        <small>Enter your 10-digit code once per device. Saved meals work offline.</small></div>`
          : ''
      }
      <div id="nt-status" role="status">${esc(notice)}</div>
      ${btn('analyze', revise ? 'Update estimate' : 'Estimate meal', '', 'primary')}
      <details class="privacy"><summary>How meal analysis works</summary>
        <p>Estimate and Update send this description, compressed photo and corrections through Cloudflare to Google Gemini. Google may review free-tier inputs and use them to improve products. Food lookup requests a web search via Tavily when available. Incomplete items may receive an additional ingredient check. Each ingredient is matched automatically. Missing values from similar foods are estimates. Removing an estimate keeps the original label values. Check the sources shown with the result.</p>
        ${link('https://ai.google.dev/gemini-api/terms', 'Gemini terms ↗')}</details>
      ${
        revise
          ? ''
          : `<div class="nbox nlist shortcuts">
        ${intent === 'new' && plan(id) ? btn('usual', icon('clock', 18) + 'Use usual ' + mealTitle(id).toLowerCase() + icon('next', 16)) : ''}
        ${!picture?btn('weigh','Use weighed list offline'+icon('next',16)):''}
        ${picture?select('photoLang',{eng:'English label',jpn:'Japanese label'},'eng')+btn('readPhoto','Read this label on device'+icon('next',16)):''}
        ${btn('lookup', icon('add', 18) + 'Search or enter food' + icon('next', 16))}
        ${btn('pick', icon('meal', 18) + 'Saved & recent' + icon('next', 16))}
        ${btn('scan', cameraIcon + 'Barcode or label' + icon('next', 16))}
        ${picture ? btn('local', uploadIcon + 'On-device suggestions' + icon('next', 16)) : ''}
      </div>`
      }
      ${guess.length ? `<p>On-device matches · select a food to check its portion.</p>${guess.map((name, i) => btn('guess', esc(name), i, 'nchip')).join('')}` : ''}`;
  }
  function lookup() {
    return `<div class="nbox">${matching==null?'':'<p>Choose a food with the same preparation. Only missing values are estimated. Your portions and label values stay unchanged.</p>'}${input('query', 'Food name or code', '', 'search', 'placeholder="e.g. chicken breast roasted"')}
    ${select('order',{match:'Best match',rich:'Most nutrients'},'match')}${btn('search', 'Search', '', 'primary')}${matching==null?btn('manual', '＋ Enter a label manually'):''}<small id="nt-searchCount" role="status"></small><div id="nt-matches"></div></div>`;
  }
  function scan() {
    return `<div class="nbox">${input('code', 'Open Food Facts barcode', '', 'text', 'inputmode="numeric"')}
      <div class="nfields">${file('bars', 'Scan barcode') + btn('fetch', 'Look up', '', 'nchip')}</div>
      <p>Only the product number goes to Open Food Facts. Check the values per 100 g.</p>
      ${select('lang', { eng: 'English label', jpn: 'Japanese label' }, 'eng')}
      ${file('ocr', 'Scan nutrition label') + btn('manual', 'Enter manually')}
      ${pasteBox()}
      <p>Photograph the label straight on. Confirm the units and serving size after scanning.</p><div id="nt-status" role="status"></div></div>`;
  }
  function pasteBox(){
    return fold('Paste label text','<textarea id="nt-paste" aria-label="Nutrition panel" placeholder="Per 100 g…"></textarea><p id="nt-parsed" role="status"></p>'+btn('parse','Use panel','','nchip'));
  }
  function labelEditor() {
    const { supp, values, text } = labelData;
    const entries = Object.entries(
      supp ? nutrients : { kcal: ['Energy', 'kcal'], water: ['Water', 'g'], ...nutrients },
    );
    const fields = entries.map(([key, [label, unit]]) =>
      num('val-' + key, label + ' · ' + unit, values[key] ?? ''),
    );
    return `<div class="nbox">${text ? fold('Recognised text', `<pre>${esc(text)}</pre>`) : ''}
    ${!supp && bases(text).length>1?'<p class="nwarn">Multiple weights found. Use just one column and enter its weight.</p>':''}
    ${input('label', 'Name', '', 'text', 'maxlength="90"')}
    ${input('source', 'Source / product', supp ? 'Supplement label' : text ? 'Scanned label' : 'Package label')}
    <div class="nfields">${num('basis', supp ? 'Units per serving' : 'Label weight · g', supp ? 1 : labelledGrams(text) ?? (bases(text).length?'':100), 0.01)}${num('portion', supp ? 'Units taken' : 'Portion · g', supp ? 1 : labelledGrams(text) ?? (bases(text).length?'':100), 0.01)}</div>
    <p>Enter amounts per labelled serving. Leave unknowns blank. Use µg for D, µg DFE for folate. Check each scanned value.</p>
    <div class="nfields">${fields.slice(0, 8).join('')}</div>
    ${fold('More nutrients', `<div class="nfields">${fields.slice(8).join('')}</div>`)}
    ${btn('addLabel', supp ? 'Log supplement' : 'Add ingredient', '', 'primary')}</div>`;
  }
  function fitName() {
    const name = field('name');
    if (!name) return;
    name.style.height = 'auto';
    name.style.height = name.scrollHeight + 'px';
  }
  function render() {
    const views = {
      meals: overview,
      coverage: dashboard,
      library: libraryView,
      edit: editor,
      pick: libraryView,
      profile: profileView,
      identify,
      lookup,
      scan,
      label: labelEditor,
    };
    const headings = {
      profile: 'Profile',
      pick: 'Saved & recent',
      library: 'Saved & recent',
      edit: 'Review meal',
      identify:
        { correct: 'Correct estimate', replace: 'Replace meal', add: 'Add food' }[intent] ||
        (draft?.kind === 'snack' ? 'Log a snack' : 'Log a meal'),
      lookup: 'Find food',
      scan: 'Scan',
      label: 'Nutrition label',
    };
    const head = tabs[view]
      ? `<div class="diary-heading"><h1>Nutrition</h1>${btn('profile', icon('settings', 17) + 'Profile')}</div>
       <div class="ntabs">${Object.entries(tabs)
         .map(([k, name]) => btn(k, name, '', view === k ? 'nactive' : ''))
         .join('')}</div>`
      : `<div class="sub-nav">${btn('back', icon('back', 20) + '<span class="sr-only">Back</span>')}<h2>${headings[view]}</h2></div>`;
    // Keep the device code only across edits to the same composer.
    const code = view === 'identify' && !pending ? val('pin') : null;
    root.innerHTML = head + views[view]();
    if(view==="coverage")filterRows();
    if (code && field('pin')) field('pin').value = code;
    fitName();
    root.querySelector('.nactive')?.setAttribute('aria-current', 'page');
  }
  function startInput(purpose) {
    intent = purpose;
    notice = correction = '';
    if (purpose !== 'correct') {
      picture = null;
      keepPhoto = false;
      description = '';
    }
    results = guess = [];
    show('identify');
  }
  function slotChange(slot) {
    id = slots[slot] ? slot : extraId;
    const kind = slot === 'snack' ? 'snack' : 'meal';
    draft = { name: kind === 'snack' ? 'Snack' : mealTitle(id), kind, items: [] };
    at =
      meal(id)?.at ??
      (id === 'lunch' ? (ctx().day.routine?.lunch ?? settings().times?.lunch ?? 750) : ctx().now);
  }
  function submitItems(recipe) {
    undo=null;
    if (intent === 'add') {
      draft.items.push(...recipe.items);
      draft.original = false;
      if (recipe.review) draft.review = recipe.review;
    } else {
      draft = { ...recipe, kind: draft.kind, original: false };
    }
    if (keepPhoto && picture) draft.image = thumb(picture);
    guess = results = [];
    notice = '';
    show('edit');
  }
  async function analyze() {
    if (pending) return;
    const revise = intent === 'correct';
    const pin = val('pin');
    const status = field('status');
    if (revise ? !correction.trim() && !picture : !description.trim() && !picture) {
      status.textContent = revise ? 'Describe what to change.' : 'Add a photo or describe the meal.';
      field('desc').focus();
      return;
    }
    if (pin != null && !/^\d{10}$/.test(pin)) {
      status.textContent = 'Enter the 10-digit code to enable AI, or use food search below.';
      field('pin').focus();
      return;
    }
    const language=val('photoLang')||'eng';
    const image=picture;
    const ticket = ++revision;
    const controller = new AbortController();
    pending = controller;
    render();
    top();
    const timer = setTimeout(() => controller.abort(), 95000);
    try {
      const result = await requestMeal({
        description,
        forceSearch: true,
        photo: image,
        readPanel:image?()=>readLabel(image,language):null,
        correction: revise ? correction : '',
        recipe: revise ? draft : null,
        pin,
        signal: controller.signal,
      });
      if (ticket !== revision || !api.refreshClock()) return;
      needsCode = false;
      pending = null;
      if (!result.items.length) {
        notice = result.review.question || 'What did you eat and how much?';
        render();
        return;
      }
      prevEditor = structuredClone(draft);
      if (revise) {
        description = (description + '\nCorrection: ' + correction).slice(-1500);
        if (!picture && draft.image) result.image = draft.image;
      }
      if (intent === 'add') {
        picture = null;
        description = '';
      }
      submitItems(result);
    } catch (e) {
      if (ticket !== revision) return;
      pending = null;
      needsCode = !!e.pair;
      notice = controller.signal.aborted
        ? 'The scan timed out. Try again.'
        : e instanceof TypeError
          ? 'Connection unavailable. Use saved meals or food search.'
          : e.message;
      render();
    } finally {
      clearTimeout(timer);
    }
  }
  function stop() {
    pending?.abort();
    pending = null;
    revision++;
    render();
  }
  function back() {
    if (pending) return stop();
    if (view === 'library') return show('meals');
    if (view === 'edit' || view === 'profile' || (labelData?.supp && view === 'label')) {
      const page = returnTo;
      reset();
      return show(page);
    }
    if (view === 'identify') {
      if (draft.items.length) return show('edit');
      reset();
      return show('meals');
    }
    const fromEdit = replacing != null || matching != null;
    matching=null;
    replacing = null;
    results = [];
    return show(fromEdit ? 'edit' : 'identify');
  }
  root.addEventListener('change', (event) => {
    if (event.target.id !== 'nt-date' || !event.target.value) return;
    const selected = parseDate(event.target.value);
    const date = ctx().date;
    const stamp = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    if (selected && Number.isFinite(stamp(selected))) {
      diaryOffset = Math.min(0, (stamp(selected) - stamp(date)) / 86400000);
      render();
    }
  });
  function historyStep(step) {
    diaryOffset = Math.min(0, diaryOffset + step);
    render();
  }
  function log(slot, recipe, when) {
    const { record, state, day, now } = ctx();
    const prev = meal(slot);
    if (!recipe?.items.length || !Number.isInteger(when) || when < 0 || when > now)
      return api.toast('Check the food and actual time.');
    const keep = prev?.logged && prev.at === when;
    const w = prev && recipe.original && !prev.logged ? prev : moisture(recipe, state.h);
    if (prev?.logged && JSON.stringify(recipe.items) === JSON.stringify(prev.recipe?.items))
      Object.assign(w, { milk: prev.milk, solid: prev.solid });
    record.meals[slot] = {
      id: slot,
      recipe: structuredClone(recipe),
      at: keep ? record.meals[slot].at : when,
      offset: keep ? record.meals[slot].offset : new Date().getTimezoneOffset(),
      milk: w.milk,
      solid: w.solid,
      unknown: w.unknown,
    };
    if (day.mealSkip) delete day.mealSkip[slot];
    commit('Meal logged');
  }
  function append(items) {
    undo=null;
    if (!items.length) return;
    draft.original = false;
    if (replacing != null) draft.items.splice(replacing, 1, ...structuredClone(items));
    else if (intent === 'replace')
      draft = { kind: draft.kind, name: items[0].name, items: structuredClone(items) };
    else {
      if (!draft.items.length) draft.name = items[0].name;
      draft.items.push(...structuredClone(items));
    }
    delete draft.review;
    replacing = null;
    picture = null;
    description = notice = '';
    results = guess = [];
    show('edit');
  }
  let replacing = null, matching = null;
  async function findFoods(query) {
    const ticket = ++revision;
    if (!query.trim()) return;
    field('matches').textContent = 'Searching…';
    let list;
    try{ list=await search(query) }catch{ if(ticket===revision)field('matches').textContent='Food tables unavailable. Reopen online or enter the label manually.';return; }
    if (ticket !== revision) return;
    const candidates = describe(query).filter((x) => x.name && x.grams);
    results = matching!=null ? list : [...list.slice(0,1),...candidates,...list.slice(1)];
    results=results.filter((x,i,a)=>a.findIndex(y=>y.code===x.code&&y.grams===x.grams)===i);
    if(val('order')==='rich')results.sort((a,b)=>countMicro(b)-countMicro(a));
    field('searchCount').textContent=results.length+' results';
    field('matches').innerHTML =
      results
        .map((x, i) =>
          btn(
            'choose',
            `<span>${esc(x.name)}<small>${n(x.grams)} g · ${energy([x])}</small><small>${esc(x.source.split(' · ')[0])} · ${countMicro(x)}/27 vitamins & minerals</small></span>＋`,
            i,
            'nline',
          ),
        )
        .join('') || '<p>No match. Try a shorter name or enter a label.</p>';
  }
  async function lookupCode(code, ticket) {
    code=gtin(code);
    const item = settings().products?.[code] ?? (await product(code));
    if (ticket !== revision) return;
    (settings().products ??= {})[code] = item;
    const checked=await enrich(item);
    if(ticket!==revision)return;
    append([checked]);
    api.commit();
  }
  function manual(supp = false, text = '') {
    labelData = { supp, text, values: parseLabel(text) };
    show('label');
  }
  async function submitLabel() {
    const basis = +val('basis'),
      portion = +val('portion'),
      values = {};
    for (const field of root.querySelectorAll('[id^="nt-val-"]'))
      if (field.value !== '') {
        const key = field.id.slice(7);
        values[key] = (field.valueAsNumber * 100) / basis;
      }
    if (
      !val('label').trim() ||
      !Object.keys(values).length ||
      basis <= 0 ||
      portion <= 0 ||
      Object.values(values).some((x) => !Number.isFinite(x) || x < 0) ||
      values.water > 100
    )
      return api.toast('Check name, serving size and values.');
    const item = {
      name: val('label').trim(),
      grams: portion,
      values,
      source: val('source') || 'User entry',
    };
    if (!labelData.supp && (badPanel(values)||basis>20000||portion>20000))return api.toast('Check weights, nutrient units and totals on the label.');
    if (labelData.supp) {
      (ctx().record.supplements ??= []).push({ ...item, at: ctx().now });
      view = 'coverage';
      api.commit();
      top();
    } else { const ticket=++revision; const checked=await enrich(item); if(ticket===revision)append([checked]); }
  }
  function updateProfile() {
    const p = {
      age: +val('age'),
      weight: +val('weight'),
      height: +val('height'),
      sex: val('sex'),
      system: val('system'),
      days: val('days'),
      range: val('range'),
      goals: val('goals'),
      training: field('training').checked,
    };
    if (
      !Number.isInteger(p.age) ||
      p.age < 14 ||
      p.age > 50 ||
      (p.system === 'eu' && p.age < 18) ||
      p.weight < 35 ||
      p.weight > 150 ||
      p.height < 90 ||
      p.height > 250
    )
      return api.toast('Check the profile range. EFSA is available from 18.');
    ctx().state.h.weight = p.weight;
    settings().profile = p;
    commit('Profile updated');
  }
  async function act(action, arg) {
    const { state, day, record, water, now } = ctx();
    if (tabs[action]) {
      
      const offset=diaryOffset; reset();diaryOffset=offset;
      return show(action);
    }
    if (['add', 'quick', 'edit'].includes(action)) replacing = null;
    switch (action) {
      case 'back':
        return back();
      case 'stop':
        return stop();
      case 'present': diaryOffset=0;return render();
      case 'past':
        return historyStep(-1);
      case 'next':
        return historyStep(1);
      case 'today':
        return historyStep(-diaryOffset);
      case 'repeat': {
        const recipe = state.hdays[dayKey(shift(ctx().date, diaryOffset))]?.meals?.[arg]?.recipe;
        if (recipe) return edit(null, { ...recipe, original: false });
        return;
      }
      case 'exportN':{
        const date=cleanDate(shift(ctx().date,diaryOffset)),items=dayFoods(state.hdays[dayKey(shift(ctx().date,diaryOffset))]).items;
        return csv('nutrients-'+date,[['Date','Nutrient','Unit','Scope','Food','Selected amount','Food coverage','Matched estimate'],...visibleRows().map(r=>[date,r.label,r.unit,only?'Food':'Food and stack',r.food,r.amount,r.food==null?'unknown':r.partial?'partial':'reported',items.some(x=>estimateKey(x,r.id))?'yes':'no'])]);
      }
      case 'alerts':
        nutrientQuery='';
        filter = 'high';
        only = false;
        return show('coverage');
      case 'detail': {
        const info = field('info' + arg);
        info.hidden = !info.hidden;
        root
          .querySelector('button[data-do="detail"][data-arg="' + arg + '"]')
          .setAttribute('aria-expanded', String(!info.hidden));
        return;
      }
      case 'usual':
        return edit(id);
      case 'revise':
        return startInput('correct');
      case 'more':
        return startInput('add');
      case 'newMeal':
        return startInput('replace');
      case 'restore':
        draft = prevEditor;
        prevEditor = null;
        picture = null;
        description = '';
        return show('edit');
      case 'water':
        return api.go('hydration');
      case 'edit':
        return edit(arg);
      case 'library':
        return show('library');
      case 'snack':return edit(null,{name:'Snack',kind:'snack',items:[]});
      case 'add': {
        const slot = now < 630 ? 'breakfast' : now < 915 ? 'lunch' : 'dinner';
        if (!meal(slot)?.logged && !meal(slot)?.skipped)
          return edit(slot, { name: mealTitle(slot), items: [] });
        return edit();
      }
      case 'quick':
        if (!ctx().record.meals[arg]) return log(arg, plan(arg), now);
        return;
      case 'profile':
        returnTo = view;
        return show('profile');
      case 'pick':
      case 'identify':
      case 'scan':
      case 'lookup':
        results = guess = [];
        notice = '';
        return show(action);
      case 'saveProfile':
        return updateProfile();
      case 'reuse': {
        const recipe = library[arg];
        if (!recipe) return;
        if (view === 'pick') {
          const ticket=++revision,copy=structuredClone(recipe);
          copy.items=await matchIngredients(copy.items);
          if(ticket===revision)submitItems(copy);
          return;
        }
        const clone = structuredClone(recipe);
        clone.original = false;
        edit(null, clone);
        returnTo = 'library';
        return;
      }
      case 'unsave':
        saved().splice(+arg, 1);
        api.commit();
        if (view === 'pick') render();
        return api.toast('Removed from favourites');
      case 'skip':
        (day.mealSkip ??= {})[id] = !day.mealSkip[id];
        return commit('Today’s plan updated');
      case 'undoLog':
        delete record.meals[id];
        return commit('Log removed');
      case 'removePlan':
        if (settings().defaults?.[id] && !confirm('Remove this default from future days too?')) return;
        delete day.foodPlan?.[id];
        delete settings().defaults?.[id];
        delete day.routine?.[id];
        delete settings().times?.[id];
        return commit('Plan removed');
      case 'resetMeal': {
        const recipe = plannedMeal(state, {}, id) ?? plan(id);
        draft = structuredClone(recipe);
        return render();
      }
      case 'replace':
        replacing = +arg;
        return show('lookup');
      case 'scale': {
        const factor=+val('multiple');
        if(!Number.isFinite(factor)||factor<=0||draft.items.some(x=>x.grams*factor<.01||x.grams*factor>20000))return api.toast('Check the serving multiple.');
        remember();
        for(const item of draft.items){
          for(const key of ['grams','servings','ml','low','high'])if(item[key]!=null)item[key]*=factor;
          item.note='Resized portion';
        }
        draft.original=false;return render();
      }
      case 'undoPortion': if(undo){draft=undo;undo=null;render()}return;
      case 'correctField':{
        const x=draft.items[arg],k=val('nut'+arg),v=val('fix'+arg);
        const values={...x.values,[k]:+v*100/x.grams};
        if(!v||x.grams<=0||badPanel(values))return api.toast('Check the amount and units for this portion.');
        remember();x.values=values;
        x.manual=[...new Set([...(x.manual||[]),k])];
        if(x.scanned)x.scanned=x.scanned.filter(key=>key!==k);
        if(x.typed)x.typed=x.typed.filter(key=>key!==k);
        if(x.match){x.match.keys=x.match.keys.filter(key=>key!==k);if(!x.match.keys.length)delete x.match;}
        draft.original=false;return render();
      }
      case 'delete':
        remember();
        delete draft.review;
        draft.items.splice(+arg, 1);
        draft.original = false;
        return render();
      case 'confirm':
      case 'plan':
      case 'default':
      case 'save': {
        if (
          !mealId(id) ||
          !draft.name.trim() ||
          !draft.items.length ||
          draft.items.some((x) => !(x.grams > 0 && x.grams <= 20000)) ||
          [...root.querySelectorAll('[data-qty]')].some((e) => !e.value || !e.validity.valid)
        )
          return api.toast('Check the meal name and portions.');
        if (action === 'save') {
          const copy = structuredClone(draft);
          copy.original = false;
          const previous = saved().findIndex(item => item.name === copy.name && JSON.stringify(item.items) === JSON.stringify(copy.items));
          if (previous >= 0) saved().splice(previous, 1);
          saved().unshift(copy);
          api.commit();
          return api.toast('Saved for quick add');
        }
        if (action === 'confirm') {
          let when = actual ?? now;
          if (now >= 1440 && when < 1440 && when <= now - 1440) when += 1440;
          return log(id, draft, when);
        }
        if (!Number.isInteger(at)) return api.toast('Set a time.');
        const permanent = action === 'default';
        if (permanent) {
          (settings().defaults ??= {})[id] = structuredClone(draft);
          delete day.foodPlan?.[id];
        } else (day.foodPlan ??= {})[id] = structuredClone(draft);
        if (at !== meal(id)?.at || permanent)
          setTiming(state, day, id, at % 1440, permanent, !!water.gym);
        if (day.mealSkip) delete day.mealSkip[id];
        return commit(permanent ? 'Default updated' : 'Planned today');
      }
      case 'clearImage':
        delete draft.image;
        return render();
      case 'clearPhoto':
        picture = null;
        guess = [];
        return render();
      case 'weigh': {
        const ticket=++revision;
        try{const items=await batch(description);if(ticket===revision)append(items)}
        catch(e){if(ticket===revision)field('status').textContent=e.message}
        return;
      }
      case 'parse': return manual(false,val('paste'));
      case 'readPhoto': {
        const ticket=++revision;field('status').textContent='Reading on device…';
        const text=await readLabel(picture,val('photoLang'));
        if(ticket===revision)manual(false,text);return;
      }
      case 'analyze':
        return analyze();
      case 'local': {
        const ticket = ++revision;
        field('status').textContent = 'Checking this photo on your device…';
        const names = await classify(picture);
        if (ticket !== revision) return;
        guess = names;
        notice = '';
        render();
        root.querySelector('[data-do=guess]')?.scrollIntoView({ block: 'center' });
        return;
      }
      case 'guess': {
        const name = guess[arg];
        show('lookup');
        field('query').value = name;
        return findFoods(name);
      }
      case 'manual':
        return manual();
      case 'supp':
        return manual(true);
      case 'removeSup':
        record.supplements.splice(+arg, 1);
        return api.commit();
      case 'addLabel':
        return submitLabel();
      case 'fetch':
        field('status').textContent = 'Looking up…';
        return lookupCode(val('code').trim(), ++revision);
      case 'search':
        return findFoods(val('query'));
      case 'unmatch': {
        const item=draft.items[arg];
        for(const k of item.match.keys)delete item.values[k];
        delete item.match;
        item.noAutoMatch=true;
        return render();
      }
      case 'match': {
        matching=+arg;
        show('lookup');
        field('query').value=draft.items[arg].name;
        return findFoods(field('query').value);
      }
      case 'order':return;
      case 'choose':
      case 'acceptMatch': {
        if(matching!=null){
          const item=draft.items[matching];
          const next=fill(item,results[arg]);
          if(next===item)return api.toast('No extra nutrients in this record.');
          if(action==='choose'){
            const ref=results[arg];
            field('matches').innerHTML=`<h3>${esc(ref.name)}</h3><p>Per 100 g · yours / match</p>
              ${['kcal',...macros].map(k=>row(labelKey(k),n(item.values[k])+' / '+n(ref.values[k]))).join('')}
              <p>${compatible(item.values,ref.values)?'Similar energy or macros.':'Check carefully. The macros differ or there is too little information.'}</p>
              <p>Estimates for ${esc(next.match.keys.map(labelKey).join(', '))}</p>
              ${btn('acceptMatch','Use missing values',arg,'primary')}${btn('search','Back to results')}`;
            return;
          }
          remember();
          delete next.noAutoMatch;
          draft.items[matching]=next;
          matching=null;
          results=[];
          return show('edit');
        }
        return append([results[arg]]);
      }
    }
  }
  function error(e) {
    const message = String(e.message || '');
    const friendly = /^(Product|Lookup limit|No compatible|Enter a valid|No label|Wait a moment)/.test(
      message,
    )
      ? message
      : 'Scan unavailable. Try a clearer image or enter the label manually.';
    if (field('status')) field('status').textContent = friendly;
    else api.toast(friendly);
  }
  root.addEventListener('click', (e) => {
    e.stopPropagation();
    const el = e.target.closest('[data-do]');
    if (el && api.refreshClock()) act(el.dataset.do, el.dataset.arg).catch(error);
  });
  root.addEventListener('input', (e) => {
    e.stopPropagation();
    const el = e.target;
    if(el===field('nutquery')){nutrientQuery=el.value;filterRows()}
    if(el===field('paste'))field('parsed').textContent=Object.keys(parseLabel(el.value)).length+' fields recognised';
    if(el===field('query')){revision++;results=[];field('matches').innerHTML='';field('searchCount').textContent=''}
    if (el === field('library')) field('list').innerHTML = libraryRows(el.value);
    if (el === field('name')) {
      draft.name = el.value;
      fitName();
    }
    if (el === field('time')) at = minute(el.value);
    if (el === field('actual')) actual = minute(el.value);
    if (el === field('desc')) {
      if (intent === 'correct') correction = el.value;
      else description = el.value;
    }
    if (el.dataset.qty != null) {
      undo=null;
      const i = el.dataset.qty,
        x = draft.items[i],
        v = +el.value;
      draft.original = false;
      if (x.servings != null) {
        x.gramsPerServing ??= x.grams / x.servings;
        x.servings = v;
        x.grams = x.gramsPerServing * v;
      } else if (x.ml != null) {
        x.ml = v;
        x.grams = (v * 244) / 240;
      } else x.grams = v;
      delete x.low;
      delete x.high;
      x.note = 'Edited portion';
      if (draft.review) draft.review.question = draft.review.assumption = '';
      root.querySelector('.nassumption')?.remove();
      root.querySelector('.question')?.remove();
      field('part' + i).textContent = energy([x]) + ' · Edited portion';
      field('values' + i).innerHTML = itemData(x);
      root.querySelector('.review-meta').textContent=(draft.kind==='snack'?'Snack':mealTitle(id))+' · '+mass(draft.items)+' g';
      root.querySelector('[data-do=undoPortion]')?.remove();
      const duplicates=draft.items.some((x,i,a)=>a.slice(0,i).some(y=>x.name.trim().toLowerCase()===y.name.trim().toLowerCase()&&x.grams===y.grams));
      field('duplicates').hidden=!duplicates;
      const open=[...field('total').querySelectorAll('details')].map(d=>d.open);
      field('total').innerHTML = totals();
      field('total').querySelectorAll('details').forEach((d,i)=>d.open=!!open[i]);
    }
  });
  root.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label[role=button]')) {
      e.preventDefault();
      e.target.querySelector('input').click();
    }
    if (e.key === 'Enter' && e.target === field('query')) findFoods(val('query')).catch(error);
  });
  root.addEventListener('change', async (e) => {
    e.stopPropagation();
    const el = e.target;
    if(el===field('order'))return findFoods(val('query'));
    if (el === field('keep')) keepPhoto = el.checked;
    if (el === field('slot')) {
      slotChange(el.value);
      render();
      return;
    }
    if (el.tagName === 'SELECT' && view === 'coverage') {
      mode = val('mode');
      only = val('scope') === 'food';
      filter = val('filter');
      return render();
    }
    const file = el.files?.[0];
    if (!file) return;
    const ticket = ++revision;
    if (field('status')) field('status').textContent = 'Reading on device…';
    try {
      const canvas = await imageFile(file);
      if (ticket !== revision) return;
      if (el === field('bars')) {
        const code = await barcode(canvas);
        if (ticket !== revision) return;
        field('code').value = code;
        await lookupCode(code, ticket);
      } else if (el === field('ocr')) {
        const text = await readLabel(canvas, val('lang'));
        if (ticket === revision) manual(false, text);
      } else {
        picture = canvas;
        notice = '';
        guess = results = [];
        render();
      }
    } catch (e) {
      if (ticket === revision) error(e);
    }
  });
  function editing() {
    return !tabs[view] && view !== 'library';
  }
  function refresh() {
    // Returning from a main tab must not recreate form fields or interrupt a scan.
    if (!editing() || !root.childElementCount) render();
    else if (view === 'edit' && field('total')) field('total').innerHTML = totals();
  }
  return { refresh, editing, edit, reset, add: () => act('add') };
}
