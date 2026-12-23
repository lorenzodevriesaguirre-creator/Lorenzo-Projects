import {directReview,artworkMeal,finishSources} from './meal-sources.js?v=18c';
import {measuresFor} from './household.js?v=18c';
import {selectionFrom} from './order-review.js?v=18';
import {resolveList} from './resolver.js?v=18';
import {portionFactor,amountFor,estimatedField,niacinFor,needsConversion} from './meals.js?v=18';
import {panelInfo} from './label.js?v=18';
import {csv} from './util.js?v=10';
import {bases,badPanel,gtin} from './label.js?v=18';
import {batch,enrich,countMicro,matchIngredients} from './composition.js?v=18';
import {labelledGrams} from './label.js?v=18';
import { time, sources, supplements } from './data.js?v=7e';
import { doses, taken } from './store.js?v=18';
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
} from './meals.js?v=18';
import {
  coverage,
  supplementValues,
  nutrients,
  references,
  guides,
  vitamins,
  minerals,
  fatty,
} from './references.js?v=18';
import {
  describe,
  search,
  imageFile,
  thumb,
  barcode,
  product,
  readLabel,readPanels,
  parseLabel,
} from './recognition.js?v=18c';

import { icon } from './visual.js?v=9';
import { requestMeal, connected, planningEstimate, kcalRange, cleanLink } from './meal-review.js?v=18c';
import { shift, cleanDate, parseDate } from './store.js?v=18';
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
  `<select id="nt-${id}" aria-label="${({slot:'Meal',lang:'Label language',measure:'Label units',photoLang:'Photo label language',order:'Sort foods',mode:'Nutrient references',filter:'Filter nutrients',sex:'Sex',system:'Reference system'})[id] || id}">${Object.entries(opts)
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
  const { value, partial } = nutritionSum(items, 'kcal');
  return (value==null?'—':Math.round(value))+' kcal'+(partial&&value!=null?'*':'');
}
const link = (href, name) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${name}</a>`;
const referenceLinks = fold(
  'References & interpretation',
  `<p>RDA and European PRI cover nearly all healthy people in an age group. AI is used when evidence is limited. FDA DV is a label comparison. UL is a long-term upper limit. A single day cannot establish deficiency or predict health benefits.</p>
<p>US references change at 19. EFSA uses adult values from 18. Some European references depend on energy, phytate or different vitamin forms. Those comparisons are omitted. B6 merits review across systems, especially with long-term supplementation. Discuss high intakes with your clinician.</p>
<p>USDA values use edible weights. Cooking changes yield and water. Choose the entry that matches how you weighed the food. The original routine retains your moisture estimates. Modified foods use database water and your milk setting.</p>
${Object.entries({
  'Anses. 2025. Table de composition nutritionnelle des aliments Ciqual': 'https://doi.org/10.57745/RDMHWY',
  'Japan, UK and Swiss food tables':'./world-sources.txt',
  'Matvaretabellen 2026 · Norwegian Food Safety Authority':'https://www.matvaretabellen.no',
  'Norwegian table sources and licence':'./norway-sources.txt',
  'Niacin equivalents':'https://ods.od.nih.gov/factsheets/Niacin-HealthProfessional/',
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
  if(id==='mono'||id==='poly')return reference(null,'No separate target','none','The bar shows the split between food and supplements.');
  if(id==='sugar')return p.age>=18?reference(90,'EU adult RI','comparison','The EU label reference covers all sugars, including those in fruit and milk. It is not an intake goal.'):reference(130,'Carbohydrate RDA','shared','Share of the daily carbohydrate reference supplied by sugars.');
  if(id==='trans')return reference(2000*.01/9,'WHO · 2,000 kcal','limit','WHO recommends less than 1% of energy from trans fat. This comparison uses a standard 2,000 kcal day.');
  if(id==='caffeine')return reference(p.age>=18?400:2.5*p.weight,'Health Canada','limit','This general ceiling includes food, drinks and logged doses. Sensitivity and medication can lower your tolerance.');
  // The European profile has no absolute value for some nutrients.
  const us=references({...p,system:'us'});
  return reference(us.target[id],'US '+us.type(id));
}
const estimateKey=(x,k)=>estimatedField(x,k)||!!(k==='b3'&&amountFor(x,'b3')!=null&&needsConversion(x)&&estimatedField(x,'trp'));
function nutrientRow(r, mode, items,expanded,ref,energy) {
  const {id, label, unit, food, sup, total, personal, ul}=r;
  const display=v=>v==null?'—':n(v)+' '+unit;
  const inferred=items.some(x=>estimateKey(x,id));
  const contributors=items.map(item=>({
    name:(estimateKey(item,id)?'≈ ':'')+item.name,value:id==='b3'?niacinFor(item):amountFor(item,id)
  })).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  const {value:target,basis,type,detail}=r.guide;
  const percent=total==null||!target?null:100*total/target;
  const limited=type==='limit';
  const basisLabel=({AI:'Adequate intake',RDA:'Daily allowance',PRI:'Reference intake','EU adult RI':'EU adult reference'})[basis]||basis;
  const width=target?Math.min(100,percent||0):total>0?100:0;
  const brief=v=>v<10?n(v):n(Math.round(v*10)/10);
  const rate=target?progressRate(percent):'—';
  const notes=[limited?percent>=100?'Limit reached':'Daily limit':type==='shared'?'Share of '+basis:type==='comparison'||type==='none'?basis:'',
    total!=null&&r.partial?'Partial':''].filter(Boolean);
  const amountText=total==null?'—':brief(total);
  const unitShort=unit.split(' ')[0];
  const share=total>0?(food||0)/total:0;
  const amountClass=total==null?'unreported':r.review||limited&&percent>=100?'nwarn':'';
  const upper=ul?'UL '+n(ul)+' '+r.limitUnit:'';
  const split=`<span class="nut-track" aria-hidden="true"><span style="width:${width}%"><i style="width:${100*share}%"></i><i style="width:${100*(1-share)}%"></i></span></span>`;
  const missing=items.filter(x=>!Number.isFinite(x.values?.[id])||(id==='b3'&&needsConversion(x)&&amountFor(x,'trp')==null)).map(x=>esc(x.name||'Unspecified food'));
  const gap=type==='reference'&&id!=='na'&&!r.partial&&total!=null&&total<target?target-total:null;
  const range=macros.includes(id)?ref.ranges[macros.indexOf(id)]:({sat:'≤10%',trans:'<1%',...(!ref.eu?{ala:'0.6–1.2%',la:'5–10%'}:{})})[id];
  const shareInfo=range?.includes('%')&&macros.every(k=>!nutritionSum(items,k).partial)&&total!=null&&energy.value>0&&!energy.partial&&!r.partial?
    `<p>${pct(total*(['protein','carbs'].includes(id)?4:9)*100/energy.value)} of logged calories · Guide ${range}</p>`:'';
  return `<details class="nmetric" data-nutrient="${id}" ${expanded.has(id)?'open':''}><summary>
    <span class="nut-total${percent>=9999.5?' big-rate':''}"><b>${label}</b><span>${inferred?'<span class="sr-only">Estimated </span><i class="estimated-mark" aria-hidden="true">≈</i>':''}${amountText} <small>${target?'/ '+brief(target)+' ':''}${unitShort}</small></span><strong class="${amountClass}">${rate}</strong></span>
    ${split}
    ${notes.length||r.review?`<span class="nut-foot"><small>${notes.join(' · ')}</small>${r.review?`<small class="nwarn">Review · ${upper}</small>`:''}</span>`:''}
    <span class="sr-only">${basisLabel}. Food ${display(food)}, supplements ${display(sup)}</span></summary>
    <div class="nut-details"><div class="nut-key"><span>Food <b>${display(food)}</b></span><span>Supplements <b>${display(sup)}</b></span></div>
    ${inferred?'<p class="estimated-note">≈ Includes food estimates</p>':''}
    ${target?row(limited?'Limit · '+basisLabel:basisLabel,display(target)):''}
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
  day.meals=day.meals.map(m=>m.recipe?{...m,recipe:{...m.recipe,items:m.recipe.items.map(x=>recovered.get(x)||x)}}:m);
  return day;
}
function analysis(record) {
  const {items,meals}=dayFoods(record);
  const kcal=nutritionSum(items,'kcal');
  const complete=macros.every(k=>!nutritionSum(items,k).partial);
  const shares=macros.map((key,i)=>{
    const nutrient=nutritionSum(items,key);
    return complete && kcal.value>0 && !kcal.partial && !nutrient.partial && nutrient.value!=null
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
  const assumedPortion=x=>!x.userWeight&&!x.basisUnit&&!x.servings&&!/^(Label|Menu nutrition)/.test(x.source)&&x.note!=='Edited portion'&&(x.low>0&&x.low<x.grams||x.high>x.grams||x.providerEstimate||x.household||/^Recipe estimate/.test(x.note||''));
  const portionSize=items=>{
    const unit=x=>x.basisUnit==='serving'?'servings':x.ml!=null?'ml':'g';
    const totals={};
    for(const x of items){const u=unit(x);totals[u]=(totals[u]||0)+(u==='servings'?x.servings:x.ml??x.grams);}
    return Object.entries(totals).map(([u,v])=>(items.some(x=>unit(x)===u&&assumedPortion(x))?'≈ '+n(v>10?Math.round(v):Math.round(v*10)/10||v):n(v))+' '+(u==='servings'&&v===1?'serving':u)).join(' + ');
  };
  const labelKey=k=>nutrients[k]?.[0]||({kcal:'Energy',water:'Water'}[k]||k);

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
  let retryRevision=-1;
  let retryCode='',menuDraft,chosenDishes=new Set();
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
  let inputBefore, previousInput, pendingLookup;
  const inputState=()=>({description,pictures:pictures.slice(),keepPhoto});
  function restoreInput(state){
    description=state?.description||'';
    pictures=state?.pictures?.slice()||[];
    keepPhoto=!!state?.keepPhoto;
    notice=correction=retryCode='';
    inputBefore=null;
    intent='new';
  }
  function snapshotAnalysis(){
    prevEditor=structuredClone(draft);
    previousInput=inputBefore;
    inputBefore=null;
  }
  const localOnly=items=>items.length>12||items.some(x=>x.basisUnit&&x.basisUnit!=='g'||!Number.isFinite(x.grams)||x.grams<=0);
  const servingText=x=>x.basisUnit==='serving'&&Number.isFinite(x.values?.kcal)?' · '+n(x.values.kcal)+' kcal per serving':'';
  function cancelPending(){
    if(retryRevision===revision){
      const button=root.querySelector('[data-do="analyze"]');
      if(button)button.textContent=intent==='correct'?'Update estimate':'Estimate meal';
    }
    revision++;
    pending?.abort();
    pendingLookup?.abort();
    pending=pendingLookup=null;
  }
  // Top-level navigation hides this view without discarding the draft.
  // Cancel outstanding requests before they can begin a second lookup.
  function suspend(){
    const busy=!!pending;
    cancelPending();
    retryCode='';
    if(busy||root.querySelector('[data-do="analyze"]:disabled')){
      notice='';
      render();
    }else if(field('status'))field('status').textContent='';
  }
  new MutationObserver(()=>{if(root.hidden)suspend()}).observe(root,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('pagehide',suspend);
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
    cancelPending();
    labelData = null;
    inputBefore=previousInput=null;
    retryCode='';
    undo = pending = prevEditor = null;
    menuDraft=null;chosenDishes.clear();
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
  }
  const positions=new Map();
  function show(page, returning=false) {
    const previous=root.dataset.view;
    const viewport=document.getElementById('viewport');
    if(previous && !root.hidden && page!==previous && !returning) positions.set(previous,viewport.scrollTop);
    const changed=page!==root.dataset.view;
    cancelPending();
    view = page;
    render();
    top();
    if(changed && !root.hidden){
      const toast=document.getElementById('toast');
      if(toast && !toast.querySelector('button'))toast.replaceChildren();
      if(returning) viewport.scrollTop=positions.get(page) || 0;
      const heading=root.querySelector('h1');
      if(heading){
        heading.tabIndex=-1;
        heading.setAttribute('aria-label',tabs[page]?'Nutrition, '+tabs[page]:heading.textContent);
        heading.focus({preventScroll:true});
      }
      api.reveal(root,tabs[page]?0:4);
    }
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
      (id === 'lunch' ? (ctx().water.routine.lunch ?? settings().times?.lunch ?? 750) : ctx().now);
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
    <p>Logged amount → higher scenario. Macros and nutrient coverage use usual portions. Modelled 80th percentile using a triangular range from low, usual and high portion sizes. This assumes portions vary together. Actual odds are unknown. * Partial data.</p></details>`;
  }
  function dayOverview(items, label, breakdown) {
    const values = macros.map((key, i) => (nutritionSum(items, key).value || 0) * [4, 4, 9][i]);
    const sum = values.reduce((a, b) => a + b, 0);
    const total = nutritionSum(items, 'kcal');
    const display =
      total.value != null
        ? Math.round(total.value).toLocaleString('en-US')
        : items.length
          ? '—'
          : '0';
    const incomplete = total.partial || macros.some(key => nutritionSum(items, key).partial);
    return `<div class="diary-energy">
      <div class="energy-count"><b>${display}</b><span>kcal${total.partial ? '*' : ''}</span><small>${label}</small></div>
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
      ${incomplete ? '<small>* Partial total · Missing amounts excluded</small>' : ''}${planningView(items)}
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
    const skipped = water.mealRows.filter(m=>!m.logged&&m.skipped);
    const planned = water.mealRows.filter((m) => !m.logged&&!m.skipped);
    if (!meal('lunch'))
      (day.mealSkip?.lunch?skipped:planned).push({ id: 'lunch', skipped:!!day.mealSkip?.lunch, at: day.routine?.lunch ?? settings().times?.lunch ?? 750 });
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
            ? energy(mealItems)
            : 'Water only · Add details'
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
      ${history || !planned.length ? '' : `<h2 class="food-heading">Planned<small>${planned.length} left</small></h2><div class="nbox nlist">${planned.map((m) => entry(m, false)).join('')}</div>`}
      ${history || !skipped.length?'':fold('Skipped today · '+skipped.length,skipped.map(m=>entry(m,false)).join(''))}`;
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
    <div class="nut-list"><div class="nut-key"><span>Food</span><span>Supplements</span><small id="nt-count" role="status"></small></div>${empty?`<p class="nut-empty">No intake logged ${history?'on this day':'today'}. Bars show progress toward your references.</p>`:''}${sections}<p id="nt-nothing" hidden>No matches. ${btn('clearNutrients','Reset search','','nchip')}</p></div>
    <div class="nbox nut-tools">
    <details class="coverage-key"><summary>How to read coverage</summary>
    <p>Blue shows food and mint shows supplements. ≈ marks a database estimate. Partial totals exclude unknown amounts. The percentage compares your logged total with the reference after the slash. The bar fills at 100%. Stay below limits. Shared references show one nutrient’s contribution to a group. A dash means unknown.</p></details>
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
    const name=x=>x.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/vitamin |[^a-z0-9]/gu,'').replace(/fibre/g,'fiber');
    const term=name(q);
    const aliases={b1:'thiamine thiamin',b2:'riboflavin',b3:'niacin',b5:'pantothenic acid',b6:'pyridoxine p5p',b7:'biotin',b9:'folate folic acid 5mthf',b12:'cobalamin methylcobalamin',potassium:'kalium',na:'sodium salt',ca:'calcium',zn:'zinc',fe:'iron',mg:'magnesium',fiber:'fibre'};
    return selectedRows.filter(x=>{
      if(!q)return true;
      if(term.length>1&&name(aliases[x.id]||"").includes(term))return true;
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
          const estimated=items.some(x=>estimateKey(x,r.id));
          return row(r.label,r.food==null?'—':(estimated?'≈ ':'')+n(r.food)+' '+r.unit+(r.partial?' *':''));
        }).join(''));
    }).join('');
    // Compare unlike units only after normalising by their label daily values.
    const compactNames={b1:'B1',b2:'B2',b3:'B3',b5:'B5',b6:'B6',b9:'Folate',b12:'B12',a:'Vit. A',d:'Vit. D',k:'Vit. K',e:'Vit. E',c:'Vit. C'};
    const ranked=micro.concat('fiber').map(key=>{
      const [label,,dv]=nutrients[key];
      const total=rows.find(r=>r.id===key);
      return [key,compactNames[key]||label,dv>0?(total?.food||0)/dv:0];
    }).filter(r=>r[2]>0).sort((a,b)=>b[2]-a[2]);
    const samples=ranked.slice(0,3);
    const calcium=ranked.find(([id])=>id==='ca');
    if(calcium && calcium[2]>=.1 && !samples.includes(calcium)) samples.splice(2,1,calcium);
    const unresolved=items.filter(x=>countMicro(x)===0);
    const missingPanel=counts>0&&counts<4&&items.every(x=>x.source?.startsWith('Menu nutrition')&&!x.match);
    const visibleMicro=(value,key)=>{
      const estimated=items.some(x=>estimateKey(x,key));
      const summary=estimated?Number(value.toPrecision(3)):value;
      return value>=100&&/^(?:mg|µg|mcg)\b/.test(nutrients[key][1])?n(Math.round(value)):n(summary);
    };
    return `<section class="food-profile"><div class="profile-bits" ${samples.length?"":"hidden"}>${samples.map(([key,label])=>{
      const {food:value,partial}=rows.find(r=>r.id===key);
      return `<div><small>${label}</small><b>${items.some(x=>estimateKey(x,key))?'≈ ':''}${visibleMicro(value,key)} ${nutrients[key][1]}${partial?'*':''}</b></div>`;
    }).join('')}</div><details><summary>Vitamins & minerals · ${counts}/${micro.length}</summary>
    <p>For this portion · ≈ estimated · * partial · — unknown. Reported zeros count toward coverage.</p>${summaries}</details>
    ${missingPanel?'<small class="micro-gap">Only values published for this serving are shown.</small>':''}
    ${unresolved.length ? `<p class="profile-gap">No verified micronutrients for ${unresolved.map(x=>esc(x.name)).join(', ')}. ${unresolved.some(x=>x.noAutoMatch)?'No generic estimates applied.':'A clearer label or ingredient list may help.'}</p>`:''}
    ${items.filter(x=>x.scanned?.length).map(x=>{
      const photos=[...new Set(x.scanned.flatMap(k=>Array.isArray(x.panelPhotos?.[k])?x.panelPhotos[k]:[]))]
        .filter(i=>Number.isInteger(i)&&i>=1&&i<=6).sort((a,b)=>a-b);
      const where=photos.length?(photos.length===1?'Photo ':'Photos ')+photos.join(', '):'Read from photo';
      const check=draft.review?.question&&/check.*package/i.test(draft.review.question)?'':' · Check the label';
      return `<small>${items.length>1?esc(x.name)+' · ':''}${where} · ${esc(x.scanned.map(labelKey).join(', '))}${check}</small>`;
    }).join('')}
    ${items.map((x,i)=>{
      const published=x.published?.length&&cleanLink(x.url)? `<details class="match-info"><summary>${x.source?.startsWith('Menu nutrition')?'Published menu':'Manufacturer label'}${items.length>1?' · '+(i+1):''} · ${x.published.length} values</summary><small>${link(esc(x.url),esc(x.name)+' ↗')}</small><small>${esc(x.published.map(labelKey).join(', '))}</small></details>`:'';
      if(x.match){
        const m=x.match;
        const count=m.keys.filter(k=>micro.includes(k)).length;
        const origin=m.method|| (m.code?'Food estimate':'Ingredient estimate');
        const detail=esc(x.name);
        const countText=count+' vitamin and mineral estimate'+(count===1?'':'s');
        return published+`<details class="match-info"><summary>${items.length>1?detail+" · ": ""}${esc(origin)}${items.length===1?" · "+m.keys.length+" values":""}</summary>
          <small>${esc(m.name||x.name)} · ${countText}</small><small>Estimated from a similar food. Actual ingredients and amounts may differ.</small>
          <small>${esc(m.source)} ${cleanLink(m.url)?link(esc(m.url),'Source ↗'):''}${cleanLink(m.densityURL)?' · '+link(esc(m.densityURL),'Density ↗'):''}</small>
          ${fold('Estimated nutrients', '<p>'+esc(m.keys.map(labelKey).join(', '))+'</p>')}
          ${btn('unmatch','Remove estimates',i,'nchip')}</details>`;
      }
      return published;
    }).join('')}</section>`;
  }
  function totals() {
    const old = meal(id);
    const water =
      old &&
      ((draft.original && !old.logged) ||
        (old.logged && JSON.stringify(draft.items) === JSON.stringify(old.recipe?.items)))
        ? {...old,unknown:old.unknown??moisture(draft,ctx().state.h).unknown}
        : moisture(draft, ctx().state.h);
    const range = kcalRange(draft.items);
    return (
      dayOverview(
        draft.items,
        range ? `${range[0]}–${range[1]} kcal` : draft.items.every(x=>x.basisUnit==='serving'&&x.source?.startsWith('Menu nutrition')) ? 'Menu' : draft.items.every(x=>x.published?.includes('kcal'))?'Label':draft.review ? 'Estimate' : 'Total',
      ) +
      profileSummary(draft.items) +
      `<small class="nmoisture">${water.unknown && !water.milk && !water.solid ? 'Dietary water unknown' : water.milk + water.solid + ' ml dietary water' + (water.unknown ? ' · partial' : '')}</small>`
    );
  }
  function sourcesFor(review) {
    if (!review) return '';
    const links = (review.links || []).map(cleanLink).filter(Boolean);
    const hasMenu = draft.items.some((x) => x.source?.startsWith('Menu nutrition'));
    const receipts=draft.items.filter(x=>x.receipt&&!x.manual?.length&&Number.isFinite(x.receipt.checked)&&
      x.receipt.checked<=Date.now()+60000&&Date.now()-x.receipt.checked<7*3600*1000);
    const current=draft.items.filter(x=>x.restaurant||x.published?.length);
    const checks=review.checks||[];
    const live=receipts.length&&current.length===receipts.length&&current.every(x=>receipts.includes(x));
    const liveText=live?(receipts.some(x=>x.receipt.via==='reader')?'Menu matched · indexed copy':receipts.every(x=>x.receipt.kind==='pdf')?'Menu document checked':hasMenu?'Menu checked online':'Label checked online'):'';
    const status=liveText||(checks.some(x=>x.state==='changed')?'Listing changed':checks.some(x=>x.state==='saved')?'Saved source · offline or unavailable':draft.items.some(x=>x.receipt)?'Saved source':'');
    const venue=review.restaurantLookup;
    const diningNote=venue&&!hasMenu&&!draft.items.some(x=>x.published?.length)?({
      dish:venue?.modified?'Base dish listed · changes estimated':'Dish listed online · nutrition estimated',
      venue:'Venue found · recipe estimated',
      menu:'Menu opened · recipe estimated',
      saved:'Saved menu link · recipe estimated',
      limit:'Search limit reached · recipe estimated',
      unavailable:'Search unavailable · recipe estimated',
      unmatched:'No reliable menu match · recipe estimated',
    })[venue.state]:'';
    const confirmation=review.productLookup?.matched?"Manufacturer values agree · portion estimated":review.productLookup?"Brand page found · check package":"";
    const note = status||confirmation||diningNote|| (review.local && !hasMenu && !draft.items.some(x=>x.published?.length)?'Matched on device':review.catalogue?'Open Food Facts · possible match':draft.items.some(x=>x.published?.length)?'Manufacturer label':hasMenu
      ? 'Menu nutrition'
      : review.webUnavailable
        ? 'Web search unavailable'
        : review.searched
          ? 'Food search · check sources'
          : '');
    const listed = new Set(draft.items.filter(x=>x.published?.length).map(x=>cleanLink(x.url)?.href));
    const display = [...new Map(links.filter(url=>!listed.has(url.href)).map(url=>[url.href,url])).values()].slice(0,5);
    const missing=review.webUnavailable && !diningNote && !live && !status && note!=='Web search unavailable';
    if (!display.length && !missing && (!note || note==='Manufacturer label')) return '';
    return `<div class="meal-evidence">${note && note!=='Manufacturer label' ? `<small>${note}</small>` : ''}
      ${missing?'<small>Web search unavailable</small>':''}
      ${display.map((url,i) => link(esc(url.href), esc(url.hostname.replace(/^www\./, ''))+(display.length>1?' '+(i+1):'')+' ↗')).join('')}</div>`;
  }
  function measureOptions(item,i){
    const measures=measuresFor(item);
    if(!measures)return '';
    const choices=Object.entries(measures).map(([name,g],j)=>'<option value="'+j+'">'+esc(name)+' · '+n(g)+' g</option>').join('');
    return fold('Household measures',
      '<div class="measure-line"><label>Unit<select id="nt-unit'+i+'">'+choices+'</select></label>'+
      num('units'+i,'Amount',1,.01,100)+'</div>'+
      '<div class="nline"><small>USDA estimate</small>'+btn('useUnit','Apply',i,'nchip')+'</div>');
  }
  function editor() {
    const old = meal(id);
    const logged = old?.logged;
    const review = draft.review;
    const direct=localOnly(draft.items)||(review?.local&&review?.estimated&&!connected());
    const title = logged
      ? 'Save changes'
      : 'Log ' + (slots[id] || (draft.kind === 'snack' ? 'snack' : 'meal')).toLowerCase();
    const dup=draft.items.some((x,i,a)=>a.slice(0,i).some(y=>x.name.trim().toLowerCase()===y.name.trim().toLowerCase()&&x.basisUnit===y.basisUnit&&portionFactor(x)===portionFactor(y)));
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
        <div class="review-actions">${(direct ? btn('portions',icon('edit',16)+' Edit portions') : btn('revise',icon('edit',16)+(review?.question&&!review.local&&review.question.includes('?')?' Answer question':' Correct estimate')))+btn('newMeal','Replace meal')}</div>`
          : btn('newMeal', 'Choose food', '', 'primary')
      }
      ${sourcesFor(review)}
      ${review?.assumption && !review.local ? `<p class="nassumption">${esc(review.assumption)}</p>` : ''}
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
            <small id="nt-part${i}">${energy([item])}${assumedPortion(item)?' · Estimated portion':''}${item.note && item.note !== item.grams + ' g' && item.note !== item.name ? ' · ' + esc(item.note) : ''}${servingText(item)}</small></button>
            <label><input aria-describedby="nt-part${i}" aria-label="${esc(item.name)} in ${unit==='serv'?'servings':unit}" type="number" inputmode="decimal" data-qty="${i}" step="any" min=".01" max="${item.basisUnit==='serving'?100:20000}" value="${roundPortion(item.servings ?? item.ml ?? item.grams)}">${unit}</label>
          </div>
          <div id="nt-info${i}" class="portion-info" hidden>
            <div class="nline">${btn('replace', 'Replace', i) + btn('delete', 'Remove', i)}</div>
            <small>${esc(item.source)}</small>
            ${item.manual?.length?'<small>Edited here · '+esc(item.manual.map(labelKey).join(', '))+'</small>':''}
            ${item.typed?.length?'<small>Typed panel · '+esc(item.typed.map(labelKey).join(', '))+'</small>':''}
            ${measureOptions(item,i)}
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
                  ? `<div class="nfields">${btn('plan', 'Plan for today') + btn('default', 'Set as default')}</div>${ctx().day.vacation?'<p>The default meal applies to all days. Its time applies to vacations only.</p>':''}`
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
    '<small>For '+esc(portionSize([x]))+' · '+(x.basisUnit==='serving'?'per-serving source':x.basisUnit==='ml'?'source per 100 ml':'source per 100 g')+'</small>'+
    Object.entries(nutrients)
      .filter(([k]) => x.values[k] != null)
      .map(([k, [name, unit]]) => row(name, (estimateKey(x,k)?'≈ ':'')+n(k==='b3'?niacinFor(x):amountFor(x,k)) + ' ' + unit))
      .join('');
  const file = (key, text, camera = false) =>
    `<label class="nchip" tabindex="0" role="button">${text}<input hidden type="file" id="nt-${key}" accept="image/*" ${key==='upload'?'multiple':''} ${camera ? 'capture="environment"' : ''}></label>`;
  const cameraIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
  const uploadIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.7"/><path d="M3 17l5-4 4 3 5-6 4 4"/></svg>';
  function menuSelection(){
    const group=menuDraft.items[0]?.restaurant;
    const place=({JP:'Japan',IT:'Italy',PH:'Philippines',US:'United States',GB:'United Kingdom',AU:'Australia'})[group?.market];
    const n=chosenDishes.size;
    return `<section class="menu-choices" aria-labelledby="nt-dish-title">
      <div class="menu-intro"><div><small>${place||'Menu'}</small>
      <h2 id="nt-dish-title">${esc(menuDraft.name)}</h2></div>${btn('menuBack','Edit input','','nchip')}</div>
      <p class="menu-prompt">${menuDraft.review.question==='Which dishes did you order?'?'':esc(menuDraft.review.question)}</p>
      <div class="nbox menu-items" role="group" aria-labelledby="nt-dish-title">${menuDraft.items.map((item,i)=>{
        const title=item.name.replace(item.restaurant.chain+' ','');
        const {kcal,protein,fat,carbs}=item.values;
        return `<label><input type="checkbox" data-dish="${i}" ${chosenDishes.has(i)?'checked':''}>
          <span><strong>${esc(title)}</strong><small>${[protein,carbs,fat].map((x,j)=>[ 'P','C','F' ][j]+' '+(Number.isFinite(x)?Math.round(x*10)/10+' g':'—')).join(' · ')}</small></span>
          <b>${item.calculated?.includes('kcal')?'≈ ':''}${Math.round(kcal)}<small>kcal</small></b></label>`;
      }).join('')}</div>
      <small>${menuDraft.review.direct?'Menu checked online':'Saved menu'} · Per serving, before custom changes</small>
      <div class="order-select"><button class="primary" type="button" id="nt-dishes" aria-live="polite" data-do="menuSubmit" ${n?'':'disabled'}>Review order${n?' · '+n:''}</button></div>
      </section>`;
  }
  function identify() {
    const picture=pictures[0];
    const revise = intent === 'correct';
    const slotChoices = Object.fromEntries(Object.entries(slots).filter(([k]) => !meal(k)?.logged));
    const pairing = needsCode || !connected();
    if(menuDraft&&!pending)return menuSelection();
    if (pending)
      return `<div class="nbox working" role="status">
      ${picture ? `<img src="${thumb(picture)}" alt="Meal">` : ''}
      <h2>Analysing your meal…</h2><p>Reading labels, comparing ingredients and checking portions.</p>
      <div class="nprogress" aria-hidden="true"></div>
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
        <textarea id="nt-desc" aria-label="${revise ? 'Correction' : 'Describe your meal'}" maxlength="${revise ? 600 : 1500}" placeholder="${revise ? 'e.g. I only ate half the rice and had no sauce.' : 'Describe a meal or your order. Include the restaurant and country if you know them.'}">${esc(revise ? correction : description)}</textarea>
        <small class="photo-count">${pictures.length===6?'6 / 6 photos':(pictures.length?pictures.length+' / 6 photos · ':'Up to 6 photos · ')+'Labels, menus or dishes'}</small>
        <div class="attachments" ${pictures.length===6?"hidden":""}>${file('camera', cameraIcon + ' Camera', true)}${file('upload', uploadIcon + ' Photos')}</div>
      </div>
      ${picture ? `<div class="menu-mode"><label class="keep"><input type="checkbox" id="nt-keep" ${keepPhoto ? 'checked' : ''}>Save first thumbnail</label></div>` : ''}
      ${
        pairing
          ? `<div class="pair" id="nt-pair">
        <label for="nt-pin">AI device code<small>${picture||revise?'For AI analysis':'Optional for known foods'}</small></label>
        <input id="nt-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="10" autocomplete="off" placeholder="10 digits"></div>`
          : ''
      }
      <div id="nt-status" role="status" aria-live="polite" aria-atomic="true"></div>
      ${btn('analyze', retryRevision===revision ? 'Retry AI' : revise ? 'Update estimate' : 'Estimate meal', '', 'primary')}
      <details class="privacy"><summary>Sources & privacy</summary>
        <p><b>What’s sent</b> Weighed foods are checked on this device first. AI estimates and corrections send your text, compressed photos and label details through Cloudflare to Google Gemini. Google may review free-tier inputs and use them to improve its products.</p>
        <p><b>Product lookup</b> Recognised product names from a fixed list and readable barcodes may be checked with Open Food Facts. Only the catalogue name or number is sent there. Menu and label checks request a public product or chain ID from this site. Tavily may receive a public menu or product link, a product name, or the restaurant, locality and dish. The menu search sends no photos or full meal descriptions to Tavily.</p>
        <p><b>Missing nutrients</b> We check each ingredient against food tables. Similar foods and reconstructed recipes give estimates. Unsupported values stay blank. Check the sources in your result. Removing estimates keeps the original label values.</p>
        ${link('https://ai.google.dev/gemini-api/terms', 'Gemini terms ↗')}</details>
      ${
        revise
          ? ''
          : `<div class="nbox nlist shortcuts">
        ${intent === 'new' && plan(id) ? btn('usual', icon('clock', 18) + 'Use usual ' + mealTitle(id).toLowerCase() + icon('next', 16)) : ''}
        ${!picture?btn('weigh',icon('timeline',18)+'Match offline only'+icon('next',16)):''}
        ${pictures.length===1?select('photoLang',{eng:'English label',jpn:'Japanese label'},'eng')+btn('readPhoto','Read this label on device'+icon('next',16)):''}
        ${btn('lookup', icon('add', 18) + 'Find food' + icon('next', 16))}
        ${btn('pick', icon('meal', 18) + 'Saved & recent' + icon('next', 16))}
        ${btn('scan', cameraIcon + 'Barcode or label' + icon('next', 16))}
      </div>`
      }`;
  }
  function lookup() {
    return `<div class="nbox">${input('query', 'Search food tables offline', '', 'search', 'placeholder="Food name or database code"')}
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
    const info=panelInfo(text);
    const volume=info.ml.length===1&&!info.grams.length;
    const basis=info.ambiguous?'':volume?info.ml[0]:info.grams.length===1?info.grams[0]:'';
    const entries = Object.entries(
      supp ? nutrients : { kcal: ['Energy', 'kcal'], water: ['Water', 'g'], ...nutrients },
    );
    const fields = entries.map(([key, [label, unit]]) =>
      num('val-' + key, label + ' · ' + unit, values[key] ?? ''),
    );
    return `<div class="nbox">${text ? fold('Recognised text', `<pre>${esc(text)}</pre>`) : ''}
    ${!supp&&text&&(!basis||info.issues?.length)?'<p class="nwarn">Check the units and serving. Use one column only. '+esc(info.issues.join(' '))+'</p>':''}
    <h3 class="food-step">${icon('edit',17)}Product & portion</h3>${input('label', 'Name', '', 'text', 'maxlength="90"')}
    ${input('source', 'Source / product', supp ? 'Supplement label' : text ? 'Scanned label' : 'Package label')}
    ${supp?'':select('measure',{g:'Grams (g)',ml:'Millilitres (ml)'},volume?'ml':'g')}
    <div class="nfields">${num('basis',supp?'Units per serving':'Label amount',supp?1:basis,.01)}${num('portion',supp?'Units taken':'Consumed',supp?1:'',.01)}</div>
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
      identify:menuDraft?'Choose your dishes':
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
      : `<div class="sub-nav">${btn('back', icon('back', 20) + '<span class="sr-only">Back</span>')}<h1>${headings[view]}</h1></div>`;
    // Keep the device code only across edits to the same composer.
    const code = view === 'identify' && !pending ? val('pin') : null;
    root.dataset.view=view;
    root.innerHTML = head + views[view]();
    // Insert asynchronous messages after the live region is in the tree.
    const status=field('status');
    if(status&&view==='identify'&&notice){
      const message=notice;
      requestAnimationFrame(()=>{if(status.isConnected&&!status.textContent&&notice===message)status.textContent=message});
    }
    if(view==="coverage")filterRows();
    if ((code||retryCode) && field('pin')) field('pin').value = code||retryCode;
    if(!pending)retryCode='';
    fitName();
    root.querySelector('.nactive')?.setAttribute('aria-current', 'page');
  }
  function startInput(purpose) {
    if(purpose==='correct'&&localOnly(draft.items))return act('portions');
    inputBefore=inputState();
    intent = purpose;
    menuDraft=null;chosenDishes.clear();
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
      (id === 'lunch' ? (ctx().water.routine.lunch ?? settings().times?.lunch ?? 750) : ctx().now);
  }
  function submitItems(recipe) {
    snapshotAnalysis();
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
  function checkCorrection(result){
    // A reply with only the changed ingredient cannot safely supersede a
    // whole meal. Keep the original whenever a portion cannot be identified.
    const key=x=>x.name.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
    const available=new Set(result.items);
    for(const old of draft.items){
      const candidates=[...available].filter(x=>key(x)===key(old));
      if(candidates.length>1)throw Error('Several portions have the same name. Edit them individually in Portions.');
      const revised=candidates[0];
      if(!revised)throw Error('The correction omitted a food. Your original meal is unchanged. Remove or replace foods in Portions.');
      available.delete(revised);
      // A quantity change never replaces a confirmed or labelled profile.
      const protectedProfile=old.confirmed||['manual','typed','scanned','published','printed','upperBounds','traces','confirmedKeys','unquantified'].some(k=>old[k]===true||old[k]?.length);
      if(protectedProfile){
        const factor=revised.grams/old.grams;
        const copy=structuredClone(old);
        for(const k of ['grams','ml','low','high','servings'])if(copy[k]!=null)copy[k]*=factor;
        if(copy.high>20000)copy.high=20000;
        if((copy.servings!=null&&!(copy.servings>=.01&&copy.servings<=100))||(copy.ml!=null&&!(copy.ml>=.01&&copy.ml<=20000)))throw Error('Check the portion size. Your original meal is unchanged.');
        if(factor!==1)copy.note='Edited portion';
        result.items[result.items.indexOf(revised)]=copy;
      }
    }
  }
  async function analyze() {
    const picture=pictures[0];
    if (pending||pendingLookup||root.hidden) return;
    const revise = intent === 'correct';
    if(revise&&localOnly(draft.items))return back();
    const retryAI=retryRevision===revision;
    const pin = val('pin');
    const status = field('status');
    if (revise ? !correction.trim() && !picture : !description.trim() && !picture) {
      status.textContent = revise ? 'Describe what to change.' : 'Add a photo or describe the meal.';
      return;
    }
    if(!revise){
      const initial=++revision;
      status.textContent='Checking food tables…';
      let local;
      const digits=description.normalize('NFKC').trim().replace(/^(?:barcode|jan|upc|ean|gtin)\s*:?\s*/i,'');
      if(!picture&&/^(?:\d[ -]?){7,13}\d$/.test(digits)){
        try{
          const code=gtin(digits);
          status.textContent='Looking up the product…';
          await lookupCode(code,initial);
        }catch(e){if(initial===revision)status.textContent=e.message;}
        return;
      }
      const cached=picture?artworkMeal(pictures,description):null;
      const localBoard=pictures.length===1&&!cached&&pin!=null&&!/^\d{10}$/.test(pin);
      if(!picture||cached||localBoard){
        const controller=new AbortController();
        pending=controller;
        try{
          const options={signal:controller.signal,pin,allowRecipe:pin!=null&&!/^\d{10}$/.test(pin)};
          const run=localBoard?import('./menu-camera.js?v=18c').then(m=>m.readMenu(pictures,description,controller.signal)).then(b=>b&&finishSources(b,options))
            :cached?finishSources(cached,options):directReview(description,options);
          const indicator=setTimeout(()=>{
            if(initial===revision&&pending===controller){retryCode=pin||''; render();top();}
          },250);
          try{local=await run}finally{clearTimeout(indicator)}
        }catch(e){
          if(!controller.signal.aborted&&initial===revision)status.textContent='Check the meal description and quantity.';
        }finally{
          if(pending===controller){pending=null;if(!local&&initial===revision&&!field('desc'))render();}
        }
      }
      if(initial!==revision||!api.refreshClock())return;
      if(local){
        if(local.menuChoices&&local.items.length){
          menuDraft=local;chosenDishes.clear();retryCode='';render();top();return;
        }
        if(!local.items.length){notice=local.review.question;render();return}
        description='';retryCode='';
        return submitItems(local);
      }
    }
    if (pin != null && !/^\d{10}$/.test(pin)) {
      field('status').textContent = 'Include a weight or portion for each food, or enter your device code for AI.';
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
        retryAI,description,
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
      if(result.menuChoices&&result.items.length){
        menuDraft=result;chosenDishes.clear();render();top();return;
      }
      if (!result.items.length) {
        notice = result.review.question || 'What did you eat and how much?';
        render();
        return;
      }
      if (revise) {
        checkCorrection(result);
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
      if(e.retryAI===true)retryRevision=revision;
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
    cancelPending();
    render();
  }
  function back() {
    if (pending) return stop();
    if(menuDraft){menuDraft=null;chosenDishes.clear();render();top();return;}
    if (view === 'library') return show('meals',true);
    if (view === 'label' && labelData?.origin) {
      // Back from a nested label form returns to its actual parent. Keep
      // the replacement index until the user also leaves the lookup.
      const { page, fields, pasteOpen, searched } = labelData.origin;
      labelData = null;
      show(page,true);
      for (const [key,value] of Object.entries(fields)) field(key).value = value;
      if (page === 'scan') {
        field('paste').closest('details').open = pasteOpen;
        if (fields.paste) field('parsed').textContent = Object.keys(parseLabel(fields.paste)).length+' fields recognised';
      }
      if (page === 'lookup' && searched) renderMatches();
      document.getElementById('viewport').scrollTop = positions.get(page) || 0;
      return;
    }
    if (view === 'edit' || view === 'profile' || (labelData?.supp && view === 'label')) {
      const page = returnTo, offset=diaryOffset;
      reset();diaryOffset=offset;
      return show(page,true);
    }
    if (view === 'identify') {
      if (draft.items.length) {
        restoreInput(inputBefore);
        return show('edit',true);
      }
      reset();
      return show('meals',true);
    }
    const fromEdit = replacing != null;
    replacing = null;
    results = [];
    return show(fromEdit ? 'edit' : 'identify',true);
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
  function append(items,review) {
    undo=null;
    if (!items.length) return;
    snapshotAnalysis();
    draft.original = false;
    if (replacing != null) draft.items.splice(replacing, 1, ...structuredClone(items));
    else if (intent === 'replace')
      draft = { kind: draft.kind, name: items[0].name, items: structuredClone(items) };
    else {
      if (!draft.items.length) draft.name = items[0].name;
      draft.items.push(...structuredClone(items));
    }
    if(review)draft.review=review;
    else delete draft.review;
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
    const candidates = await resolveList(query).catch(()=>null) || [];
    if(ticket!==revision)return;
    results = [...candidates,...list];
    results=results.filter((x,i,a)=>a.findIndex(y=>(x.code?y.code===x.code:y.name===x.name&&y.basisUnit===x.basisUnit&&y.servings===x.servings)&&y.grams===x.grams)===i);
    if(val('order')==='rich')results.sort((a,b)=>countMicro(b)-countMicro(a));
    renderMatches();
  }
  function renderMatches() {
    field('searchCount').textContent=results.length+(results.length===1?' result':' results')+(results.length?' · Vitamins & minerals':'');
    field('matches').innerHTML =
      results
        .map((x, i) =>
          btn(
            'choose',
            `<span><b>${esc(x.name)}</b><small>${portionSize([x])} · ${energy([x])}</small><small>${esc(x.source.split(' · ')[0])} · ${countMicro(x)}/${vitamins.length + minerals.length}</small></span>${icon('add',20)}`,
            i,
            'nline',
          ),
        )
        .join('') || '<p>No match. Try a shorter name or enter a label.</p>';
  }
  async function lookupCode(code, ticket) {
    if(ticket!==revision||root.hidden)return;
    pendingLookup?.abort();
    const controller=new AbortController();
    const {signal}=controller;
    pendingLookup=controller;
    try{
      code=gtin(code);
      const cached=settings().products?.[code];
      const age=Date.now()-cached?.fetchedAt;
      const item=age>=0&&age<7*86400000?structuredClone(cached):await product(code,signal);
      if(ticket!==revision||signal.aborted||root.hidden)return;
      const chosen=await finishSources({items:[item],review:{links:item.url?[item.url]:[],local:true}},{signal});
      if(ticket!==revision||signal.aborted||root.hidden)return;
      const checked=await enrich(chosen.items[0]);
      if(ticket!==revision||signal.aborted||root.hidden)return;
      (settings().products ??= {})[code] = item;
      append([checked],intent!=='add'&&replacing==null?chosen.review:undefined);
      api.commit();
    }catch(e){
      if(ticket===revision&&!signal.aborted)throw e;
    }finally{
      if(pendingLookup===controller)pendingLookup=null;
    }
  }
  function manual(supp = false, text = '') {
    const origin = !supp && ['scan','lookup','identify'].includes(view) ? {
      page:view,
      fields:Object.fromEntries(['code','lang','paste','query','order','photoLang'].filter(k=>field(k)).map(k=>[k,val(k)])),
      pasteOpen:field('paste')?.closest('details')?.open,
      searched:!!field('searchCount')?.textContent,
    } : null;
    labelData = { supp, text, values: parseLabel(text), origin };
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
      ...(val('measure')==='ml'?{ml:portion,basisUnit:'ml',noAutoMatch:true}:{}),
      typed:Object.keys(values),values,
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
        return csv('nutrients-'+date,[['Date','Nutrient','Unit','Food','Supplements','Combined','Reference','Basis','Type','Percent','Food coverage','Matched estimate','Estimate sources'],...visibleRows().map(r=>[date,r.label,r.unit,r.food,r.sup,r.total,r.guide.value,r.guide.basis,r.guide.type,r.total==null||!r.guide.value?'':Math.round(r.total*1000/r.guide.value)/10,r.food==null?'unknown':r.partial?'partial':'reported',items.some(x=>estimateKey(x,r.id))?'yes':'no', [...new Set(items.filter(x=>estimateKey(x,r.id)).map(x=>x.match?.source||x.source))].join(' | ')])]);
      }
      case 'clearNutrients':
        nutrientQuery='';filter='all';closedGroups.clear();render();field('nutquery').focus();return;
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
      case 'portions': {
        const target=root.querySelector('[data-qty]');
        target?.scrollIntoView({block:'center'});
        target?.focus({preventScroll:true});
        target?.select();
        return;
      }
      case 'revise':
        return startInput('correct');
      case 'more':
        return startInput('add');
      case 'newMeal':
        return startInput('replace');
      case 'restore':
        draft = prevEditor;
        undo=null;
        prevEditor = null;
        restoreInput(previousInput);
        previousInput=null;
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
        if(!Number.isFinite(factor)||factor<=0||draft.items.some(x=>(x.servings??x.ml??x.grams)*factor<.01||(x.servings??x.ml??x.grams)*factor>(x.basisUnit==='serving'?100:20000)||x.grams*factor>20000))return api.toast('Check the serving multiple.');
        remember();
        for(const item of draft.items){
          for(const key of ['grams','servings','ml','low','high'])if(item[key]!=null)item[key]*=factor;
          if(item.high!=null)item.high=Math.min(20000,item.high);
          item.note='Resized portion';
        }
        draft.original=false;return render();
      }
      case 'undoPortion': if(undo){draft=undo;undo=null;render()}return;
      case 'useUnit': {
        const x=draft.items[arg],rows=measuresFor(x);
        const chosen=rows&&Object.entries(rows)[+val('unit'+arg)];
        const count=+val('units'+arg);
        if(!chosen||!Number.isFinite(count)||count<.01||count>100)return api.toast('Check the number of units.');
        const [name,per]=chosen;
        const g=Math.round(count*per*1000)/1000;
        if(g<.01||g>20000)return api.toast('Check the portion size.');
        const target=root.querySelector('[data-qty="'+arg+'"]');
        if(!target||!x.grams||x.ml!=null)return;
        target.value=String(g);
        delete target.dataset.undo;
        // Use the same validation, live totals and undo as direct gram edits.
        target.dispatchEvent(new Event('input',{bubbles:true}));
        if(!target.validity.valid||Math.abs(x.grams-g)>.001)return;
        x.household=true;
        x.estimated=[...new Set([...(x.estimated||[]),...Object.keys(x.values)])];
        x.note=count+' × '+per+' g · '+name;
        render();
        const again=root.querySelector('[data-do="detail"][data-arg="'+arg+'"]');
        again?.focus({preventScroll:true});
        again?.scrollIntoView({block:'center'});
        return;
      }
      case 'correctField':{
        const x=draft.items[arg],k=val('nut'+arg),v=val('fix'+arg);
        const values={...x.values,[k]:+v/portionFactor(x)};
        if(!v||+v<0||!Number.isFinite(+v)||!(portionFactor(x)>0)||(x.basisUnit!=='serving'&&badPanel(values)))return api.toast('Check the amount and units for this portion.');
        remember();x.values=values;
        x.manual=[...new Set([...(x.manual||[]),k])];
        delete x.receipt;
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
          draft.items.some((x) => !(x.basisUnit==='serving'?x.servings>=.01&&x.servings<=100:x.basisUnit==='ml'?x.ml>=.01&&x.ml<=20000:x.grams>0&&x.grams<=20000)) ||
          [...root.querySelectorAll('[data-qty]')].some((e) => !e.value || !e.validity.valid)
        )
          return api.toast('Check the meal name and portions.');
        if (pending) return;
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
        try{
          const result=await directReview(description,{online:false,allowRecipe:true});
          if(!result?.items?.length)throw Error('Include a weight or portion for each food, such as 35 g Brie and one banana.');
          if(ticket===revision){description='';submitItems(result)}
        }
        catch(e){if(ticket===revision)field('status').textContent=e.message}
        return;
      }
      case 'parse': return manual(false,val('paste'));
      case 'readPhoto': {
        const ticket=++revision;field('status').textContent='Reading on device…';
        const text=await readLabel(pictures[0],val('photoLang'));
        if(ticket===revision)manual(false,text);return;
      }
      case 'menuBack':
        menuDraft=null;chosenDishes.clear();render();top();field('desc')?.focus();return;
      case 'menuSubmit':{
        if(!menuDraft||pending)return;
        const selection=selectionFrom(menuDraft,[...chosenDishes]);
        if(!selection)return;
        const ticket=++revision,ctrl=new AbortController();
        pending=ctrl;render();
        try{
          const recipe=await finishSources(selection,{signal:ctrl.signal});
          if(ticket!==revision||!api.refreshClock())return;
          menuDraft=null;chosenDishes.clear();pending=null;
          return submitItems(recipe);
        }catch(e){
          if(ticket===revision){pending=null;render();api.toast('Review the selected dishes.')}
        }finally{if(pending===ctrl)pending=null}
        return;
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
        remember();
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
    if(el.dataset.dish!=null&&menuDraft){
      if(el.checked&&chosenDishes.size>=12){el.checked=false;api.toast('Choose up to 12 dishes.');return;}
      if(el.checked)chosenDishes.add(+el.dataset.dish);
      else chosenDishes.delete(+el.dataset.dish);
      const submit=field('dishes');
      submit.disabled=!chosenDishes.size;
      submit.textContent='Review order'+(chosenDishes.size?' · '+chosenDishes.size:'');
      return;
    }
    if (el === field('library')) field('list').innerHTML = libraryRows(el.value);
    if (el === field('name')) {
      draft.name = el.value;
      fitName();
    }
    if (el === field('time')) at = minute(el.value);
    if (el === field('actual')) actual = minute(el.value);
    if (el === field('desc')) {
      // Caption edits cancel pending analysis, but never interrupt photo decoding.
      if(!root.querySelector('[data-do="analyze"]:disabled')){
        cancelPending();notice='';if(field('status'))field('status').textContent='';
      }
      if (intent === 'correct') correction = el.value;
      else description = el.value;
    }
    if (el.dataset.qty != null) {
      const i = el.dataset.qty,
        x = draft.items[i],
        v = +el.value;
      el.setCustomValidity('');
      if(!el.value||!el.validity.valid||!(v>0)||v>20000||(x.basisUnit==='serving'&&v>100))return;
      const prior=x.servings??x.ml??x.grams;
      const factor=v/prior;
      if(!Number.isFinite(factor)||factor<=0||x.grams*factor>20000||x.ml*factor>20000){
        el.setCustomValidity('Check the portion size.');return;
      }
      if(!undo||el.dataset.undo!=='active'){
        remember();
        for(const q of root.querySelectorAll('[data-qty]'))delete q.dataset.undo;
        el.dataset.undo='active';
      }
      draft.original=false;
      if(x.basisUnit==='serving')x.servings=v;
      else if (x.servings != null) {
        x.gramsPerServing ??= x.grams / x.servings;
        x.servings = v;
        x.grams = x.gramsPerServing * v;
        if(x.ml!=null)x.ml*=factor;
      } else if (x.ml != null) {
        const ratio=x.basisUnit==='ml'?1:x.grams/x.ml;
        x.ml = v;
        x.grams = v*ratio;
      } else x.grams = v;
      if(x.low!=null)x.low=Math.min(x.grams,x.low*factor);
      if(x.high!=null)x.high=Math.min(20000,Math.max(x.grams,x.high*factor));
      x.note = 'Edited portion';
      if(x.household)delete x.household;
      if(draft.review){
        draft.review.assumption='';
        if(!draft.review.question?.includes('unverified'))draft.review.question='';
      }
      root.querySelector('.nassumption')?.remove();
      const question=root.querySelector('.question');
      if(question&&!draft.review?.question){
        question.remove();
        const revise=root.querySelector('[data-do=revise]');
        if(revise) revise.innerHTML=icon('edit',16)+' Correct estimate';
      }
      field('part' + i).textContent = energy([x]) + ' · Edited portion'+servingText(x);
      field('values' + i).innerHTML = itemData(x);
      root.querySelector('.review-meta').textContent=(draft.kind==='snack'?'Snack':mealTitle(id))+' · '+portionSize(draft.items);
      if(!root.querySelector('[data-do=undoPortion]'))root.querySelector('.review-heading').insertAdjacentHTML('afterend',btn('undoPortion','Undo portion change','','nchip'));
      const duplicates=draft.items.some((x,i,a)=>a.slice(0,i).some(y=>x.name.trim().toLowerCase()===y.name.trim().toLowerCase()&&x.basisUnit===y.basisUnit&&portionFactor(x)===portionFactor(y)));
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
        for(const key of ['camera','upload'])if(field(key))field(key).disabled=true;
        for(const f of files){
          if(next.length>=6){skipped++;continue}
          try{next.push(await imageFile(f))}catch{skipped++}
          if(ticket!==revision)return;
        }
        const typing=field('desc')===document.activeElement;
        const caret=typing?[field('desc').selectionStart,field('desc').selectionEnd]:null;
        pictures=next;
        notice=skipped?skipped+' skipped. Use up to 6 readable photos.':'';
        results=[];
        render();
        if(typing&&field('desc')){
          field('desc').focus({preventScroll:true});
          field('desc').setSelectionRange(...caret);
        }
        return;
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
    // Returning from a main tab preserves the editable draft.
    if (!editing() || !root.childElementCount) render();
    else if (view === 'edit' && field('total')) field('total').innerHTML = totals();
  }
  return { refresh, editing, edit, reset, isMainTab:()=>!!tabs[view], add: () => act('add') };
}
