import {csv} from './util.js?v=10';
import {bases,badPanel,gtin} from './label.js?v=13';
import {batch,enrich,countMicro,matchIngredients} from './composition.js?v=17';
import {labelledGrams} from './label.js?v=13';
import { time, sources, supplements } from './data.js?v=7e';
import { doses, taken } from './store.js?v=17';
import {
  slots,
  mealTitle,
  mealId,
  plannedMeal,
  dayFoods as rawFoods,
  moisture,
  nutritionSum,
  setTiming,
  number as n,
  escapeText as esc,
} from './meals.js?v=17';
import {
  coverage,
  supplementValues,
  nutrients,
  references,
  guides,
  vitamins,
  minerals,
  fatty,
} from './references.js?v=17';
import {
  describe,
  search,
  imageFile,
  thumb,
  barcode,
  product,
  readLabel,readPanels,
  parseLabel,
} from './recognition.js?v=17';

import { icon } from './visual.js?v=9';
import { requestMeal, connected, planningEstimate, kcalRange, cleanLink } from './meal-review.js?v=17';
import { shift, cleanDate, parseDate } from './store.js?v=17';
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
  `<select id="nt-${id}" aria-label="${({slot:'Meal',lang:'Label language',order:'Sort foods',mode:'Nutrient references',filter:'Filter nutrients',sex:'Sex',system:'Reference system'})[id] || id}">${Object.entries(opts)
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
  'Resistance training · Morton et al.': 'https://pubmed.ncbi.nlm.nih.gov/28698222/',
  'Protein & exercise':
    'https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/',
  'MEXT · Japan, 2023 (translated entries)':
    'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html',
  'USDA FoodData Central · FNDDS 2021–23': 'https://fdc.nal.usda.gov/download-datasets/',
  'USDA SR Legacy · 2018': 'https://fdc.nal.usda.gov/download-datasets/',
  'Health Canada · caffeine': 'https://www.canada.ca/en/health-canada/services/food-nutrition/food-safety/food-additives/caffeine-foods.html',
  'EU reference intakes · Annex XIII': 'https://eur-lex.europa.eu/eli/reg/2011/1169/2018-01-01/eng',
  'EFSA · EPA and DHA': 'https://www.efsa.europa.eu/sites/default/files/2017_09_DRVs_summary_report.pdf',
  'Macronutrient ranges · DRI': 'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html',
  'Amino acid allowances · Chapter 10': 'https://doi.org/10.17226/10490',
  'Saturated and trans fats · WHO': 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
  'FDA Daily Values': 'https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels',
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
const groupMarks=[
 'M12 12V3a9 9 0 1 0 9 9Zm4-9v5h5a7 7 0 0 0-5-5Z',
 'M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
 'm3 9 4-6h10l4 6-9 12ZM3 9h18m-9 12L8 9l4-6 4 6-4 12',
 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM9 15q0 3 3 3',
 'M6 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm17 1a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-7 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 8l5 7m4 0 5-6',
 'M13 2 4 14h7l-1 8 10-13h-8Z'
];
const groups=[
  ['Macronutrients',['protein','carbs','fat','fiber','sugar','added']],
  ['Vitamins',vitamins],
  ['Minerals',minerals],
  ['Fats & cholesterol',[...fatty,'cholesterol']],
  ['Amino acids',['his','ile','leu','lys','met','phe','thr','trp','val']],
  ['Stimulants',['caffeine']]
];
// The personal training goal is separate from the population reference and label DV.
const trainingProtein = p => p.training && p.age >= 18 && p.age <= 50 && p.weight >= 35 && p.weight <= 150
  ? Math.round(p.weight * 16) / 10 : null;
const progressRate = percent => percent == null ? '—' : percent > 0 && percent < 1 ? '&lt;1%' :
  percent > 99 && percent < 100 ? '&lt;100%' : n(Math.round(percent)) + '%';
// Progress uses a fixed daily reference, independent of how many meals are logged.
// The combined requirements below are shared, never assigned to each member.
export function guideFor(r,p,mode='personal'){
  const {id,dv,personal,kind}=r;
  const adult=p.age>=19;
  const daily=dv||(id==='cholesterol'?300:null);
  const reference=(value,basis,type='reference',detail='')=>({value,basis,type,detail});
  const fda=()=>reference(daily,'FDA DV',['added','sat','na','cholesterol'].includes(id)?'limit':'reference');
  if(mode==='dv'&&daily)return fda();
  if(id==='protein' && mode==='personal' && trainingProtein(p))
    return reference(trainingProtein(p),'Muscle gain goal','reference',
      '1.6 g/kg × '+n(p.weight)+' kg. Includes rest days. '+link('https://pubmed.ncbi.nlm.nih.gov/28698222/','Morton et al.'));
  if(personal)return reference(personal,kind);
  if(daily)return fda();
  const amino={his:14,ile:19,leu:adult?42:44,lys:adult?38:40,thr:adult?20:21,trp:5,val:24};
  if(amino[id])return reference(amino[id]*p.weight/1000,'US RDA');
  if(id==='met'||id==='phe'){
    const pair=id==='met'?'Methionine + cysteine':'Phenylalanine + tyrosine';
    return reference((id==='met'?19:adult?33:35)*p.weight/1000,pair,'shared','This is the share supplied by '+r.label.toLowerCase()+' alone. The other amino acid can cover part of the same requirement.');
  }
  if(id==='epa'||id==='dha')return reference(250,'EPA + DHA','shared','EFSA uses one daily reference for both omega-3s. Each percentage shows that nutrient’s contribution to the pair.');
  if(id==='mono'||id==='poly')return reference(78,'Total fat DV','shared','This shows the share of the FDA total fat reference supplied by this type of fat. There is no separate target here.');
  if(id==='sugar')return p.age>=18?reference(90,'EU adult RI','comparison','The EU label reference covers all sugars, including those in fruit and milk. It is not an intake goal.'):reference(130,'Carbohydrate RDA','shared','Share of the daily carbohydrate reference supplied by sugars.');
  if(id==='trans')return reference(2000*.01/9,'WHO · 2,000 kcal','limit','WHO recommends less than 1% of energy from trans fat. This comparison uses a standard 2,000 kcal day.');
  if(id==='caffeine')return reference(p.age>=18?400:2.5*p.weight,'Health Canada','limit','This general ceiling includes food, drinks and logged doses. Sensitivity and medication can lower your tolerance.');
  // The European profile has no absolute value for some nutrients.
  const us=references({...p,system:'us'});
  return reference(us.target[id],'US '+us.type(id));
}
function nutrientRow(r, mode, items,expanded,ref,energy) {
  const {id, label, unit, food, sup, total, personal, ul}=r;
  const display=v=>v==null?'—':n(v)+' '+unit;
  const inferred=items.some(x=>x.match?.keys?.includes(id));
  const contributors=items.map(item=>({
    name:(item.match?.keys?.includes(id)?'≈ ':'')+item.name,value:nutritionSum([item],id).value
  })).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  const {value:target,basis,type,detail}=r.guide;
  const percent=total==null||!target?null:100*total/target;
  const limited=type==='limit';
  const basisLabel=({AI:'Adequate intake',RDA:'Daily allowance',PRI:'Reference intake','EU adult RI':'EU adult reference'})[basis]||basis;
  const width=Math.min(100,percent||0);
  const brief=v=>v<10?n(v):n(Math.round(v*10)/10);
  const rate=progressRate(percent);
  const notes=[limited?percent>=100?'Limit reached':'Daily limit':type==='shared'?'Share of '+basis:type==='comparison'?basis:'',
    total!=null&&r.partial?'Partial':''].filter(Boolean);
  const amountText=total==null?'—':brief(total);
  const unitShort=unit.split(' ')[0];
  const share=total>0?(food||0)/total:0;
  const amountClass=total==null?'unreported':r.review||limited&&percent>=100?'nwarn':'';
  const upper=ul?'UL '+n(ul)+' '+r.limitUnit:'';
  const split=`<span class="nut-track" aria-hidden="true"><span style="width:${width}%"><i style="width:${100*share}%"></i><i style="width:${100*(1-share)}%"></i></span></span>`;
  const missing=items.filter(x=>!Number.isFinite(x.values?.[id])).map(x=>esc(x.name||'Unspecified food'));
  const gap=type==='reference'&&id!=='na'&&!r.partial&&total!=null&&total<target?target-total:null;
  const range=macros.includes(id)?ref.ranges[macros.indexOf(id)]:({sat:'≤10%',trans:'<1%',...(!ref.eu?{ala:'0.6–1.2%',la:'5–10%'}:{})})[id];
  const shareInfo=range?.includes('%')&&total!=null&&energy.value>0&&!energy.partial?
    `<p>${pct(total*(['protein','carbs'].includes(id)?4:9)*100/energy.value)} of logged calories · Guide ${range}</p>`:'';
  return `<details class="nmetric" data-nutrient="${id}" ${expanded.has(id)?'open':''}><summary>
    <span class="nut-total${percent>=9999.5?' big-rate':''}"><b>${label}</b><span>${inferred?'<span class="sr-only">Estimated </span><i class="estimated-mark" aria-hidden="true">≈</i>':''}${amountText} <small>/ ${brief(target)} ${unitShort}</small></span><strong class="${amountClass}">${rate}</strong></span>
    ${split}
    ${notes.length||r.review?`<span class="nut-foot"><small>${notes.join(' · ')}</small>${r.review?`<small class="nwarn">Review · ${upper}</small>`:''}</span>`:''}
    <span class="sr-only">${basisLabel}. Food ${display(food)}, supplements ${display(sup)}</span></summary>
    <div class="nut-details"><div class="nut-key"><span>Food <b>${display(food)}</b></span><span>Supplements <b>${display(sup)}</b></span></div>
    ${inferred?'<p class="estimated-note">≈ Includes food estimates</p>':''}
    ${row(limited?'Limit · '+basisLabel:basisLabel,display(target))}
    ${gap!=null?row(basis==='Muscle gain goal'?'To goal':'Below reference by',display(gap)):''}
    ${id==='d'&&total!=null?row('Logged in IU',n(Math.round(total*40))+' IU'):''}
    ${ul?`<p class="${r.review?'nwarn':''}">Upper limit · ${n(ul)} ${r.limitUnit} · ${r.scope}</p>`:''}
    ${detail?'<p>'+detail+'</p>':''}${shareInfo}
    ${missing.length?'<p>Missing data · '+missing.join(', ')+'</p>':''}
    ${contributors.length ? '<h3>Food sources</h3>' +
      contributors.map(item => row(esc(item.name), display(item.value))).join('') : ''}
    ${personal && mode==='dv' && personal!==target ? row(r.kind,display(personal)) : ''}
    ${guides[id]&&!detail?'<p>'+guides[id]+'</p>':''}
    ${r.review ? '<p class="nwarn">Check the source and serving size with a clinician.</p>' : ''}
    </div></details>`;
}
// Recompute older unmatched items on demand, without altering the stored
// recipe, sending logs to a service, or adding another portion to the diary.
const recovered=new WeakMap();
function dayFoods(record){
  const day=rawFoods(record);
  day.items=day.items.map(x=>recovered.get(x)||x);
  return day;
}
function analysis(record) {
  const {items,meals}=dayFoods(record);
  const kcal=nutritionSum(items,'kcal');
  const shares=macros.map((key,i)=>{
    const nutrient=nutritionSum(items,key);
    return kcal.value>0 && !kcal.partial && !nutrient.partial && nutrient.value!=null
      ? pct(nutrient.value*[4,4,9][i]*100/kcal.value) : '—';
  });
  const multiple=meals.length>1;
  const rows=multiple ? meals.slice().sort((a,b)=>a.at-b.at).map(m=>
    `<tr><th scope="row">${esc(m.recipe?.name||mealTitle(m.id))}</th>${macros.map(key=>`<td>${amount(m.recipe?.items||[],key)}</td>`).join('')}</tr>`).join('') : '';
  return {title:multiple?'Macros by meal':'Calorie split',table:`<table class="meal-macros"><thead><tr><th>${multiple?'Meal (g)':''}</th><th>Protein</th><th>Carbs</th><th>Fat</th></tr></thead>
    <tbody>${rows}</tbody><tfoot><tr><th scope="row">Calorie share</th>${shares.map(v=>`<td>${v}</td>`).join('')}</tr></tfoot></table>`};
}
export function nutritionView(root, api) {
  const closedGroups=new Set();
  let undo, selectedRows=[], nutrientQuery='', expandedKeys=new Set();
  const portionSize=items=>items.length===1 && items[0].ml!=null
    ? n(items[0].ml)+' ml' : n(items.reduce((a,x)=>a+x.grams,0))+' g';
  const labelKey=k=>nutrients[k]?.[0]||({kcal:'Energy',water:'Water'}[k]||k);
  const estimateKey=(x,k)=>x.match?.keys?.includes(k);
  const remember=()=>{undo=structuredClone(draft)};
  let view = 'meals',
    draft,
    id,
    at,
    actual,
    pictures = [],
    description = '',
    results = [],
    library = [],
    savedMeals = new Set(),
    notice = '',
    labelData,
    revision = 0;
  let retryCode='';
  let mode = 'personal',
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
    goals: 'Muscle gain, recovery, concentration, general health and sleep',
    ...settings().profile,
    weight: ctx().state.h.weight,
  });
  const field = (key) => root.querySelector('#nt-' + key);
  const val = (key) => field(key)?.value;
  const top = () => !root.hidden && document.getElementById('viewport').scrollTo(0, 0);
  function reset() {
    pending?.abort();
    retryCode='';
    undo = pending = prevEditor = null;
    keepPhoto = needsCode = false;
    extraId = correction = '';
    intent = 'new';
    diaryOffset = 0;
    returnTo = 'meals';
    replacing = null;
    view = 'meals';
    draft = null; pictures = [];
    notice = description = '';
    results = [];
    revision++;
  }
  function show(page) {
    const changed=page!==root.dataset.view;
    view = page;
    revision++;
    render();
    top();
    if(changed)api.reveal(root,tabs[page]?0:4);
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
      const items=await matchIngredients(draft.items,draft.items.length===1?[{text:draft.name}]:[]);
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
      ${breakdown ? `<details class="macro-detail"><summary>${breakdown.title}</summary>${breakdown.table}</details>` : ''}</div>`;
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
      const mealItems=logged&&recipe?.items?.map(x=>recovered.get(x)||x);
      const covered=mealItems && [...vitamins,...minerals].filter(k=>mealItems.some(x=>Number.isFinite(x.values?.[k]))).length;
      const nutrientsNote=mealItems ? (covered ? covered+'/'+(vitamins.length+minerals.length)+' vitamins & minerals' : 'Micronutrients unavailable') : '';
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
      const content = `${thumbnail(recipe) || `<i class="food-symbol f-${symbol}">${icon(symbol,20)}</i>`}<span><b>${esc(label)}</b><small>${time(m.at)}${detail ? ' · ' + esc(detail) : ''}</small>${nutrientsNote?`<small class="coverage-line">${esc(nutrientsNote)}</small>`:''}</span>`;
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
      ${dayOverview(items, meals.length ? meals.length + (meals.length === 1 ? ' entry' : ' entries') : 'No entries', !history && items.length ? analysis(record) : '')}
      ${
        history
          ? btn('today', 'Back to today', '', 'nchip')
          : `<div class="log-actions">
        ${btn('add', icon('add', 19) + 'Log meal', '', 'primary')}
        ${btn('snack', icon('snack',18)+'Snack', '', 'nchip')}${btn('library',icon('bookmark',17)+'Saved', '', 'nchip')}
      </div>`
      }
      ${high.length ? btn('alerts', icon('info', 16) + 'Review ' + high.map((x) => x.label).join(', ') + icon('next', 14), '', 'review-link') : ''}
      ${
        entries.length
          ? `<h2 class="food-heading">Food log</h2><div class="nbox nlist">${entries
              .sort((a, b) => b.at - a.at)
              .map((m) => entry(m, true))
              .join('')}</div>`
          : history
            ? '<p>No meals logged this day.</p>'
            : ''
      }
      ${history || !planned.length ? '' : `<h2 class="food-heading">Planned<small>${planned.length} left</small></h2><div class="nbox nlist">${planned.map((m) => entry(m, false)).join('')}</div>`}`;
  }
  function dashboard() {
    const context=ctx(), history=diaryOffset!==0;
    const date=shift(context.date,diaryOffset), dateKey=dayKey(date);
    const record=history?(context.state.hdays[dateKey]||{}):context.record,
      day=history?context.state.days[dateKey]:context.day, p=profile();
    const { items } = dayFoods(record);
    const supps=supplementValues(day,record.supplements);
    for(const x of day?taken(day):[])if(x.supplement==='caffeine')supps.caffeine=(supps.caffeine||0)+x.amount;
    const rows=coverage(items,supps,p,mode);
    for(const r of rows){
      if(r.id==='caffeine')r.label='Caffeine';
      r.guide=guideFor(r,p,mode);
    }
    const filters = {
      all: 'All nutrients',partial:'Partial data',missing:'Food gaps',matched:'Estimates',
      vit: 'Vitamins',
      b: 'B vitamins',
      min: 'Minerals',
      fat: 'Fatty acids',
      low: 'Below target',
      high: 'Review limits',
      sup: 'Supplemented',
    };
    const empty=rows.every(r=>r.total==null);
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
            x.guide.type==='reference' &&
            x.amount < x.guide.value &&
            !['na', 'sat', 'added'].includes(x.id),
          high: x.review || (x.guide.type==='limit' && x.amount>=x.guide.value),
          sup: x.sup > 0,
        })[filter],
    );
    selectedRows=matches;
    const energy=nutritionSum(items,'kcal');
    const ref=references(p);
    const sections=groups.map(([name,keys],i)=>{
      const rows=keys.map(id=>matches.find(r=>id===r.id)).filter(Boolean);
      return rows.length?`<section class="nut-section nbox"><h3><button data-do="group" data-arg="${i}" aria-controls="nut-set-${i}" aria-expanded="${!closedGroups.has(i)}"><svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="${groupMarks[i]}"/></svg>${name}<small>${rows.length}</small>${icon('down',18)}</button></h3><div id="nut-set-${i}" ${closedGroups.has(i)?'hidden':''}>${rows.map(r=>nutrientRow(r,mode,items,expandedKeys,ref,energy)).join('')}</div></section>`:'';
    }).join('');
    return `<div class="nut-head"><div class="review-meta">${date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})} ${history?btn('present','Today'):''}</div><div class="nutrient-person">${p.system === 'eu' ? 'EFSA' : 'US DRI'} · ${p.age} · ${p.sex === 'm' ? 'Male' : 'Female'}</div></div>
    <div class="nut-filters"><div class="nfields">${select('mode', { personal: 'Personal', dv: 'FDA DV' }, mode)}${select('filter', filters, filter)}</div>
    <label class="nut-search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span class="sr-only">Find nutrient</span><input type="search" id="nt-nutquery" value="${esc(nutrientQuery)}" placeholder="Find a nutrient"></label></div>
    <div class="nut-list"><div class="nut-key"><span>Food</span><span>Supplements</span><small id="nt-count" role="status"></small></div>${empty?`<p class="nut-empty">No intake logged ${history?'on this day':'today'}. The amounts after the slash are your daily references.</p>`:''}${sections}<p id="nt-nothing" hidden>No matches. Try another name or change the filter.</p></div>
    <div class="nbox nut-tools">
    <details class="coverage-key"><summary>How to read coverage</summary>
    <p>Blue shows food and mint shows supplements. ≈ marks a database estimate. Partial totals exclude unknown amounts. The percentage compares your logged total with the reference after the slash. The bar fills at 100%. Stay below limits. Shared references show one nutrient’s contribution to a group. A dash means unknown. Partial totals omit missing data.</p></details>
    ${history?'':fold(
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
    )}
    ${referenceLinks}
    ${btn('exportN','Export CSV','','text')}</div>`;
  }
  function visibleRows(){
    const q=nutrientQuery.trim().toLowerCase();
    const name=x=>x.toLowerCase().replace(/vitamin |·|[- ]/g,'').replace(/fibre/g,'fiber');
    const term=name(q);
    return selectedRows.filter(x=>{
      if(!q)return true;
      if(/^b\d+$/.test(term))return x.id===term;
      if(/^vitamin +[a-z]$/.test(q))return term==='b'?/^b\d+$/.test(x.id):x.id===term;
      return x.label.toLowerCase().includes(q)||term&&(name(x.label).includes(term)||x.id===term);
    });
  }
  function filterRows(){
    const ids=new Set(visibleRows().map(r=>r.id));
    for(const el of root.querySelectorAll('[data-nutrient]'))el.hidden=!ids.has(el.dataset.nutrient);
    for(const group of root.querySelectorAll('.nut-section'))group.hidden=!group.querySelector('[data-nutrient]:not([hidden])');
    field('nothing').hidden=!!ids.size;
    root.querySelector('[data-do=exportN]').disabled=!ids.size;
    field('count').textContent=ids.size?ids.size+(ids.size===1?' nutrient':' nutrients'):'No results';
    for(const btn of root.querySelectorAll('[data-do=group]')){
      const content=root.querySelector('#'+btn.getAttribute('aria-controls'));
      content.hidden=filter==='all'&&!nutrientQuery.trim()&&closedGroups.has(+btn.dataset.arg);
      btn.setAttribute('aria-expanded',String(!content.hidden));
      btn.querySelector('small').textContent=content.querySelectorAll('[data-nutrient]:not([hidden])').length;
    }
  }
  root.addEventListener('toggle',e=>{
    const key=e.target.dataset?.nutrient;
    if(key&&root.contains(e.target))expandedKeys[e.target.open?'add':'delete'](key);
  },true);
  function profileView() {
    const p = profile();
    return `<div class="nbox profile-box"><h3>${icon('settings',18)}Personal details</h3><div class="nfields">${num('age', 'Age · 14–50', p.age, 14, 50)}<label>Sex${select('sex', { m: 'Male', f: 'Female' }, p.sex)}</label>
      ${num('height', 'Height · cm', p.height, 90, 250)}${num('weight', 'Weight · kg', p.weight, 35, 150)}</div>

      <label>References${select('system', { us: 'US · National Academies', eu: 'Europe · EFSA (18+)' }, p.system)}</label>
      </div><div class="nbox profile-box"><h3>${icon("gym",18)}Preferences</h3><label class="nline">Resistance training<input id="nt-training" type="checkbox" ${p.training ? 'checked' : ''}></label>

      <p>Adjusts protein in Nutrients for ages 18+.</p>

      <details class="personal-notes"><summary>Personal notes</summary>${input('range','Usual weight range',p.range)}${input('days','Usual training days',p.days)}
      <label>Goals<textarea id="nt-goals" rows="2">${esc(p.goals||"")}</textarea></label></details>
      ${btn('saveProfile', 'Save profile', '', 'primary')}</div>`;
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
    savedMeals = new Set(recipes);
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
    return `<label class="nut-search">${icon("meal",18)}<span class="sr-only">Search meals & ingredients</span><input id="nt-library" type="search" placeholder="Search meals & ingredients"></label><div id="nt-list" class="nbox nlist">${libraryRows('')}</div>`;
  }
  function libraryRows(q) {
    let previous='';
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
          const fav=saved().includes(recipe);
          const heading=fav?'Favourites':savedMeals.has(recipe)?'Meals & snacks':'Ingredients';
          const section=previous===heading?'':'<h3 class="saved-head">'+heading+'</h3>';
          previous=heading;
          return `${section}<div class="nmeal">${btn('reuse', `${thumbnail(recipe)||'<i class="saved-icon">'+icon(fav?'bookmark':heading==='Ingredients'?'snack':'meal',18)+'</i>'}<span><b>${esc(recipe.name)}</b><small>${energy(recipe.items)} · ${recipe.items.length===1 ? portionSize(recipe.items) : recipe.items.length+' ingredients'}</small></span>`, i, 'nopen')}${saved().includes(recipe) ? btn('unsave', 'Remove', saved().indexOf(recipe)) : ''}</div>`;
        })
        .filter(Boolean)
        .slice(0, 75)
        .join('') || '<p>No saved items match. Try an ingredient.</p>'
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
    // Compare unlike units only after normalising by their label daily values.
    const compactNames={b1:'B1',b2:'B2',b3:'B3',b5:'B5',b6:'B6',b9:'Folate',b12:'B12',a:'Vit. A',d:'Vit. D',k:'Vit. K',e:'Vit. E',c:'Vit. C'};
    const ranked=micro.concat('fiber').map(key=>{
      const [label,,dv]=nutrients[key];
      const total=nutritionSum(items,key);
      return [key,compactNames[key]||label,dv>0?(total.value||0)/dv:0];
    }).filter(r=>r[2]>0).sort((a,b)=>b[2]-a[2]);
    const samples=ranked.slice(0,3);
    const calcium=ranked.find(([id])=>id==='ca');
    if(calcium && calcium[2]>=.1 && !samples.includes(calcium)) samples.splice(2,1,calcium);
    const unresolved=items.filter(x=>countMicro(x)===0);
    return `<section class="food-profile"><div class="profile-bits" ${samples.length?"":"hidden"}>${samples.map(([key,label])=>{
      const {value,partial}=nutritionSum(items,key);
      return `<div><small>${label}</small><b>${items.some(x=>x.match?.keys?.includes(key))?'≈ ':''}${n(value)} ${nutrients[key][1]}${partial?'*':''}</b></div>`;
    }).join('')}</div><details><summary>Vitamins & minerals · ${counts}/${micro.length}</summary>
    <p>For this portion · ≈ estimated · * partial · — unknown. Reported zeros count toward coverage.</p>${summaries}</details>
    ${unresolved.length ? `<p class="profile-gap">No verified micronutrients for ${unresolved.map(x=>esc(x.name)).join(', ')}. ${unresolved.some(x=>x.noAutoMatch)?'Estimates removed.':'A clearer label or ingredient list may help.'}</p>`:''}
    ${items.filter(x=>x.scanned?.length).map(x=>`<small>${esc(x.name)} · Read from photo · Check ${esc(x.scanned.map(labelKey).join(', '))} against the package.</small>`).join('')}
    ${items.map((x,i)=>{
      if(x.published?.length&&cleanLink(x.url))return `<small>${link(esc(x.url),esc(x.name)+' ↗')} · Manufacturer label · ${esc(x.published.map(labelKey).join(', '))}</small>`;
      if(x.match){
        const m=x.match;
        const count=m.keys.filter(k=>micro.includes(k)).length;
        const origin=m.method|| (m.code?'Food estimate':'Ingredient estimate');
        const detail=esc(x.name);
        const countText=count+' vitamin and mineral estimate'+(count===1?'':'s');
        return `<details class="match-info"><summary>${items.length>1?detail+" · ": ""}${esc(origin)}${items.length===1?" · "+m.keys.length+" values":""}</summary>
          <small>${esc(m.name||x.name)} · ${countText}</small>
          <small>${esc(m.source)} ${cleanLink(m.url)?link(esc(m.url),'Source ↗'):''}</small>
          ${fold('Estimated nutrients', '<p>'+esc(m.keys.map(labelKey).join(', '))+'</p>')}
          ${btn('unmatch','Remove estimates',i,'nchip')}</details>`;
      }
      return '';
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
        ? 'Web search unavailable'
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
    const category=draft.kind==='snack'?'Snack':mealTitle(id);
    return `<div class="review-meta">${draft.name?.trim().toLowerCase()===category.toLowerCase()?'Portion':category} · ${portionSize(draft.items)}</div><div class="review-title">${thumbnail(draft)}
      <label><span class="sr-only">Meal name</span><textarea maxlength="90" rows="1" id="nt-name" placeholder="Name your meal">${esc(draft.name)}</textarea></label>
      ${draft.image ? btn('clearImage', icon('close', 16) + '<span class="sr-only">Remove thumbnail</span>') : ''}</div>
      ${draft.items.length ? `<div id="nt-total">${totals()}</div>` : ''}
      ${
        draft.items.length
          ? `
        <p id="nt-duplicates" class="nwarn" ${dup?'':'hidden'}>Duplicate portions. Check quantities.</p>

        ${review?.question ? '<p class="nwarn question">'+esc(review.question)+'</p>' : ''}
        <div class="eaten">${input('actual', 'Eaten at', clock(actual ?? ctx().now), 'time')}
          ${btn('confirm', title, '', 'primary')}</div>
        <div class="review-actions">${btn('revise',icon('edit',16)+(review?.question?' Answer question':' Correct estimate'))+btn('newMeal','Replace meal')}</div>`
          : btn('newMeal', 'Choose food', '', 'primary')
      }
      ${sourcesFor(review)}
      ${review?.assumption ? `<p class="nassumption">${esc(review.assumption)}</p>` : ''}
      <div class="review-heading"><h2>Portions</h2>${btn('more', icon('add', 17) + ' Add')}</div>
      ${undo?btn('undoPortion','Undo portion change','','nchip'):''}
      ${draft.items.length>1?fold('Resize recipe',input('multiple','Serving multiple',1,'number','min="0.01" step="any" inputmode="decimal"')+btn('scale','Apply to all portions','','nchip')):''}
      <div class="nbox nlist portions">
      ${
        draft.items
          .map((item, i) => {
            const unit = item.servings ? 'serv' : item.ml != null ? 'ml' : 'g',
              url = cleanLink(item.url);
            return `<div class="portion">
          <div class="portion-line">
            <button type="button" data-do="detail" data-arg="${i}" class="portion-name" aria-expanded="false"><span>${esc(item.name)} ${icon('down', 14)}</span>
            <small id="nt-part${i}">${energy([item])}${item.note && item.note !== item.grams + ' g' && item.note !== item.name ? ' · ' + esc(item.note) : ''}</small></button>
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
      ${id === 'dinner' && draft.original ? '<p>Chicken weight is raw.</p>' : ''}`;
  }
  const roundPortion = (v) => Math.round(v * 100) / 100;
  const itemData = (x) =>
    Object.entries(nutrients)
      .filter(([k]) => x.values[k] != null)
      .map(([k, [name, unit]]) => row(name, (estimateKey(x,k)?'≈ ':'')+n((x.values[k] * x.grams) / 100) + ' ' + unit))
      .join('');
  const file = (key, text, camera = false) =>
    `<label class="nchip" tabindex="0" role="button">${text}<input hidden type="file" id="nt-${key}" accept="image/*" ${key==='upload'?'multiple':''} ${camera ? 'capture="environment"' : ''}></label>`;
  const cameraIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
  const uploadIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.7"/><path d="M3 17l5-4 4 3 5-6 4 4"/></svg>';
  function identify() {
    const picture=pictures[0];
    const revise = intent === 'correct';
    const slotChoices = Object.fromEntries(Object.entries(slots).filter(([k]) => !meal(k)?.logged));
    const pairing = needsCode || !connected();
    if (pending)
      return `<div class="nbox working" role="status">
      ${picture ? `<img src="${thumb(picture)}" alt="Meal">` : ''}
      <h2>Analysing your meal…</h2><p>Reading labels, comparing ingredients and checking portions.</p>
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
        ${picture ? `<div class="photo-grid">${pictures.map((c,i)=>`<div class="preview"><img alt="Meal photo ${i+1}" src="${thumb(c)}"><b>${i+1}</b>${btn('clearPhoto',icon('close',17)+'<span class="sr-only">Remove photo '+(i+1)+'</span>',String(i))}</div>`).join('')}</div>` : ''}
        <textarea id="nt-desc" aria-label="${revise ? 'Correction' : 'Describe your meal'}" maxlength="${revise ? 600 : 1500}" placeholder="${revise ? 'e.g. I only ate half the rice and had no sauce.' : 'What did you eat? Include portions and brand if known.'}">${esc(revise ? correction : description)}</textarea>
        <small class="photo-count">${pictures.length===6?'6 / 6 photos':(pictures.length?pictures.length+' / 6 photos · ':'Up to 6 photos · ')+'Front, back or multiple dishes'}</small>
        <div class="attachments" ${pictures.length===6?"hidden":""}>${file('camera', cameraIcon + ' Camera', true)}${file('upload', uploadIcon + ' Photos')}</div>
      </div>
      ${picture ? `<div class="menu-mode"><label class="keep"><input type="checkbox" id="nt-keep" ${keepPhoto ? 'checked' : ''}>Save first thumbnail</label></div>` : ''}
      ${
        pairing
          ? `<div class="pair" id="nt-pair">
        ${input('pin', 'Device code · first AI scan', '', 'password', 'inputmode="numeric" pattern="[0-9]*" maxlength="10" autocomplete="off" placeholder="10 digits"')}
        <small>Saved on this device.</small></div>`
          : ''
      }
      <div id="nt-status" role="status">${esc(notice)}</div>
      ${btn('analyze', revise ? 'Update estimate' : 'Estimate meal', '', 'primary')}
      <details class="privacy"><summary>How meal analysis works</summary>
        <p><b>What’s sent</b> Estimates and corrections send your text, compressed photos and label details through Cloudflare to Google Gemini. Google may review free-tier inputs and use them to improve its products.</p>
        <p><b>Product lookup</b> Readable codes may be checked with Open Food Facts. Food lookup requests a web search via Tavily when available.</p>
        <p><b>Missing nutrients</b> We check each ingredient against food tables. Similar foods and reconstructed recipes give estimates. Unsupported values stay blank. Check the sources in your result. Removing estimates keeps the original label values.</p>
        ${link('https://ai.google.dev/gemini-api/terms', 'Gemini terms ↗')}</details>
      ${
        revise
          ? ''
          : `<div class="nbox nlist shortcuts">
        ${intent === 'new' && plan(id) ? btn('usual', icon('clock', 18) + 'Use usual ' + mealTitle(id).toLowerCase() + icon('next', 16)) : ''}
        ${!picture?btn('weigh',icon('timeline',18)+'Weighed list · offline'+icon('next',16)):''}
        ${pictures.length===1?select('photoLang',{eng:'English label',jpn:'Japanese label'},'eng')+btn('readPhoto','Read this label on device'+icon('next',16)):''}
        ${btn('lookup', icon('add', 18) + 'Find food' + icon('next', 16))}
        ${btn('pick', icon('meal', 18) + 'Saved & recent' + icon('next', 16))}
        ${btn('scan', cameraIcon + 'Barcode or label' + icon('next', 16))}
      </div>`
      }`;
  }
  function lookup() {
    return `<div class="nbox">${input('query', 'Food name or code', '', 'search', 'placeholder="e.g. chicken breast roasted"')}
    <div class="find-tools">${select('order',{match:'Best match',rich:'Most nutrients'},'match')}${btn('search', 'Search', '', 'primary')}</div>${btn('manual', '＋ Enter label')}<small id="nt-searchCount" role="status"></small><div id="nt-matches"></div></div>`;
  }
  function scan() {
    return `<div class="nbox"><h3 class="food-step">${icon("analytics",18)}Barcode</h3>${input('code', 'Product number', '', 'text', 'inputmode="numeric" placeholder="Type or scan a barcode"')}
      <div class="nfields">${file('bars', 'Scan barcode') + btn('fetch', 'Look up', '', 'nchip')}</div>
      <p>Only the barcode goes to Open Food Facts.</p><div id="nt-status" role="status"></div></div><div class="nbox"><h3 class="food-step">${cameraIcon}Nutrition panel</h3>
      ${select('lang', { eng: 'English label', jpn: 'Japanese label' }, 'eng')}
      ${file('ocr', 'Scan nutrition label') + btn('manual', 'Enter manually')}
      ${pasteBox()}
      <p>Check units and serving size.</p></div>`;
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
    <h3 class="food-step">${icon('edit',17)}Product & portion</h3>${input('label', 'Name', '', 'text', 'maxlength="90"')}
    ${input('source', 'Source / product', supp ? 'Supplement label' : text ? 'Scanned label' : 'Package label')}
    <div class="nfields">${num('basis', supp ? 'Units per serving' : 'Label weight · g', supp ? 1 : labelledGrams(text) ?? (bases(text).length?'':100), 0.01)}${num('portion', supp ? 'Units taken' : 'Portion · g', supp ? 1 : labelledGrams(text) ?? (bases(text).length?'':100), 0.01)}</div>
    </div><div class="nbox"><h3 class="food-step">${icon("nutrition",17)}${supp?'Amounts per serving':'Amounts on label'}</h3><p>Use the units shown. Leave unknowns blank.</p>
    ${supp ? '' : '<div class="nfields">'+fields.slice(0,8).join('')+'</div>'}
    ${[1,2,0,3,4,5].map(index=>{
      const [name,keys]=groups[index];
      const inputs=entries.map(([key],i)=>(supp || i>=8) && keys.includes(key)?fields[i]:'').join('');
      return inputs ? fold(name,'<div class="nfields">'+inputs+'</div>') : '';
    }).join('')}
    ${btn('addLabel', supp ? 'Log supplement' : 'Add ingredient', '', 'primary')}</div>`;
  }
  function fitName() {
    const name = field('name');
    if (!name) return;
    name.style.height = 'auto';
    name.style.height = name.scrollHeight + 'px';
  }
  const pendingRecovery=new WeakSet();
  function recoverDay(){
    const dateKey=dayKey(shift(ctx().date,diaryOffset));
    const record=ctx().state.hdays[dateKey];
    const queue=[];
    for(const {recipe} of Object.values(record?.meals||{})){
      if(!Array.isArray(recipe?.items))continue;
      for(const x of recipe.items){
        if(!x?.values || x.noAutoMatch || x.code || x.match || x.published || recovered.has(x) || pendingRecovery.has(x))continue;
        pendingRecovery.add(x);
        const hint=recipe.items.length===1 ? recipe.name : '';
        queue.push(enrich(x,'',hint).then(updated=>{
          recovered.set(x,updated);
          return x!==updated;
        }).catch(()=>false).finally(()=>pendingRecovery.delete(x)));
      }
    }
    if(queue.length)Promise.all(queue).then(changed=>{
      if(changed.some(Boolean) && ['meals','coverage'].includes(view) && !root.hidden &&
          dayKey(shift(ctx().date,diaryOffset))===dateKey && ctx().state.hdays[dateKey]===record){
        const focused=root.contains(document.activeElement) ? document.activeElement : null;
        const id=focused?.id, cursor=focused?.selectionStart;
        render();
        if(id){
          const input=document.getElementById(id);
          input?.focus({preventScroll:true});
          if(cursor!=null)input?.setSelectionRange?.(cursor,cursor);
        }
      }
    });
  }
  function render() {
    if(view==='coverage'||view==='meals')recoverDay();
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
      scan: 'Barcode or label',
      label: labelData?.supp ? 'Supplement label' : 'Nutrition label',
    };
    const head = tabs[view]
      ? `<div class="diary-heading"><h1>Nutrition</h1>${btn('profile', icon('settings', 17) + 'Profile')}</div>
       <div class="ntabs">${Object.entries(tabs)
         .map(([k, name]) => btn(k, name, '', view === k ? 'nactive' : ''))
         .join('')}</div>`
      : `<div class="sub-nav">${btn('back', icon('back', 20) + '<span class="sr-only">Back</span>')}<h2>${headings[view]}</h2></div>`;
    // Keep the device code only across edits to the same composer.
    const code = view === 'identify' && !pending ? val('pin') : null;
    root.dataset.view=view;
    root.innerHTML = head + views[view]();
    if(view==="coverage")filterRows();
    if ((code||retryCode) && field('pin')) field('pin').value = code||retryCode;
    if(!pending)retryCode='';
    fitName();
    root.querySelector('.nactive')?.setAttribute('aria-current', 'page');
  }
  function startInput(purpose) {
    intent = purpose;
    notice = correction = '';
    if (purpose !== 'correct') {
      pictures = [];
      keepPhoto = false;
      description = '';
    }
    results = [];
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
    if (keepPhoto && pictures.length) draft.image = thumb(pictures[0]);
    results = [];
    notice = '';
    show('edit');
  }
  async function analyze() {
    const picture=pictures[0];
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
    const images=pictures.slice();
    const ticket = ++revision;
    const controller = new AbortController();
    retryCode=pin||'';
    pending = controller;
    render();
    top();
    const timer = setTimeout(() => controller.abort(), 155000);
    try {
      const result = await requestMeal({
        description,
        forceSearch: true,
        photos: images,
        lookupProduct: product,
        readPanels: images.length ? ()=>readPanels(images,controller.signal) : null,
        correction: revise ? correction : '',
        recipe: revise ? draft : null,
        pin,
        signal: controller.signal,
      });
      if (ticket !== revision || !api.refreshClock()) return;
      needsCode = false;
      retryCode='';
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
        pictures = [];
        description = '';
      }
      submitItems(result);
    } catch (e) {
      if (ticket !== revision) return;
      pending = null;
      needsCode = !!e.pair;
      if(needsCode)retryCode='';
      notice = controller.signal.aborted
        ? 'The scan timed out. Try again.'
        : e instanceof TypeError
          ? 'Connection unavailable. Use saved meals or food search.'
          : e.message;
      render();
      if(!root.hidden)field('status')?.scrollIntoView({block:'nearest'});
    } finally {
      controller.abort();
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
      const page = returnTo, offset=diaryOffset;
      reset();diaryOffset=offset;
      return show(page);
    }
    if (view === 'identify') {
      if (draft.items.length) return show('edit');
      reset();
      return show('meals');
    }
    const fromEdit = replacing != null;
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
    commit(prev?.logged ? 'Meal updated' : 'Meal logged');
    if (!prev?.logged) api.confirmLog?.();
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
    pictures = [];
    description = notice = '';
    results = [];
    show('edit');
  }
  let replacing = null;
  async function findFoods(query) {
    const ticket = ++revision;
    if (!query.trim()) return;
    field('matches').textContent = 'Searching…';
    let list;
    try{ list=await search(query) }catch{ if(ticket===revision)field('matches').textContent='Food tables unavailable. Reopen online or enter the label manually.';return; }
    if (ticket !== revision) return;
    const candidates = describe(query).filter((x) => x.name && x.grams);
    const exact=x=>x?.name?.toLowerCase()===query.trim().toLowerCase();
    results = candidates.some(exact) && !exact(list[0]) ? [...candidates,...list] : [...list.slice(0,1),...candidates,...list.slice(1)];
    results=results.filter((x,i,a)=>a.findIndex(y=>y.code===x.code&&y.grams===x.grams)===i);
    if(val('order')==='rich')results.sort((a,b)=>countMicro(b)-countMicro(a));
    field('searchCount').textContent=results.length+(results.length===1?' result':' results')+(results.length?' · Vitamins & minerals':'');
    field('matches').innerHTML =
      results
        .map((x, i) =>
          btn(
            'choose',
            `<span><b>${esc(x.name)}</b><small>${n(x.grams)} g · ${energy([x])}</small><small>${esc(x.source.split(' · ')[0])} · ${countMicro(x)}/${vitamins.length + minerals.length}</small></span>${icon('add',20)}`,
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
    } else { const ticket=++revision; const checked=await enrich(item,'',labelData.text); if(ticket===revision)append([checked]); }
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
    const destination=returnTo, offset=diaryOffset;
    reset(); view=destination; diaryOffset=offset;
    api.commit(); top(); api.toast('Profile updated');
  }
  async function act(action, arg) {
    const { state, day, record, water, now } = ctx();
    if (Object.hasOwn(tabs,action)) {
      if(action===view){top();return;}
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
      case 'group':{
        const content=root.querySelector('#nut-set-'+arg);
        content.hidden=!content.hidden;
        if(filter==='all'&&!nutrientQuery.trim())closedGroups[content.hidden?'add':'delete'](+arg);
        root.querySelector('[aria-controls="nut-set-'+arg+'"]').setAttribute('aria-expanded',String(!content.hidden));
        return;
      }
      case 'exportN':{
        const date=cleanDate(shift(ctx().date,diaryOffset)),items=dayFoods(state.hdays[dayKey(shift(ctx().date,diaryOffset))]).items;
        return csv('nutrients-'+date,[['Date','Nutrient','Unit','Food','Supplements','Combined','Reference','Basis','Type','Percent','Food coverage','Matched estimate'],...visibleRows().map(r=>[date,r.label,r.unit,r.food,r.sup,r.total,r.guide.value,r.guide.basis,r.guide.type,r.total==null?'':Math.round(r.total*1000/r.guide.value)/10,r.food==null?'unknown':r.partial?'partial':'reported',items.some(x=>estimateKey(x,r.id))?'yes':'no'])]);
      }
      case 'alerts':
        nutrientQuery='';
        filter = 'high';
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
        pictures = [];
        description = '';
        return show('edit');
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
        results = [];
        notice = '';
        return show(action);
      case 'saveProfile':
        return updateProfile();
      case 'reuse': {
        const recipe = library[arg];
        if (!recipe) return;
        if (view === 'pick') {
          const ticket=++revision,copy=structuredClone(recipe);
          copy.items=await matchIngredients(copy.items,copy.items.length===1?[{text:copy.name}]:[]);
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
        if(x.published)x.published=x.published.filter(key=>key!==k);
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
        revision++; pictures.splice(Number(arg),1); notice='';
        results = [];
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
        const text=await readLabel(pictures[0],val('photoLang'));
        if(ticket===revision)manual(false,text);return;
      }
      case 'analyze':
        return analyze();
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
        for(const k of item.match.keys)if(!item.manual?.includes(k))delete item.values[k];
        delete item.match;
        item.noAutoMatch=true;
        return render();
      }
      case 'order':return;
      case 'choose':return append([results[arg]]);
    }
  }
  function error(e) {
    const message = String(e.message || '');
    const friendly = /^(Product|Lookup limit|No compatible|Enter a valid|No label|Wait a moment)/.test(
      message,
    )
      ? message
      : 'Scan unavailable. Try a clearer image or enter the label manually.';
    if (field('status')) {
      field('status').textContent = friendly;
      if(!root.hidden) field('status').scrollIntoView({block:'nearest'});
    }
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
      const question=root.querySelector('.question');
      if(question){
        question.remove();
        const revise=root.querySelector('[data-do=revise]');
        if(revise) revise.innerHTML=icon('edit',16)+' Correct estimate';
      }
      field('part' + i).textContent = energy([x]) + ' · Edited portion';
      field('values' + i).innerHTML = itemData(x);
      root.querySelector('.review-meta').textContent=(draft.kind==='snack'?'Snack':mealTitle(id))+' · '+portionSize(draft.items);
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
      filter = val('filter');
      return render();
    }
    const file = el.files?.[0];
    if (!file) return;
    const ticket = ++revision;
    if (field('status')) field('status').textContent = 'Reading on device…';
    try {
      if(el===field('camera')||el===field('upload')){
        const files=Array.from(el.files);
        el.value='';
        let skipped=0;
        const next=pictures.slice();
        const submit=root.querySelector('[data-do=analyze]');
        if(submit)submit.disabled=true;
        for(const f of files){
          if(next.length>=6){skipped++;continue}
          try{next.push(await imageFile(f))}catch{skipped++}
          if(ticket!==revision)return;
        }
        pictures=next;
        notice=skipped?skipped+' skipped. Use up to 6 readable photos.':'';
        results=[];
        return render();
      }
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
  return { refresh, editing, edit, reset, isMainTab:()=>!!tabs[view], add: () => act('add') };
}
