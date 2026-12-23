import {csv,selection,when as time} from './util.js?v=10';
import { bLabel, ids, supplements, scenarios, vacation, quantity, total, sources } from './data.js?v=7e';
import { exposure } from './model.js?v=7e';

// Rounded figure readings are joined only within the measured interval.
const tyrosinePlasma = [
  [0, 69],
  [1, 150],
  [2, 154],
  [3, 142],
  [4, 130],
  [6, 120],
  [8, 110],
];
const tyrosineRelative = tyrosinePlasma.map(([hour, value]) => [
  hour,
  (100 * (value - 69)) / (154 - 69),
]);
export const reference = {
  tyrosine: {
    points: tyrosineRelative,
    unit: '% of peak rise',
    top: 100,
    caption:
      'Glaeser et al., 1979, Fig. 1 · oral 100 mg/kg in fasting adults. Approximate figure readings, normalized to the peak above baseline. A later study showed dose and age effects. The study dose was much higher than 500 mg. No personal curve or elimination half-life is inferred.',
    link: sources.tyrosine,
    more: sources.tyrosineFollowup,
  },
  creatine: {
    points: [
      [0, 30],
      [1, 795],
      [2, 455],
      [3, 335],
      [4, 305],
      [5, 165],
      [6, 170],
      [7, 175],
    ],
    unit: 'µmol/L plasma',
    top: 800,
    caption:
      'Harris et al., 1992 · 5 g creatine monohydrate in solution, three adults. Mean peak of 795 µmol/L at 1 hour and approximate remaining points from Figure 1A in Kreider et al. No adjustment to 5.5 g. Plasma clearance does not describe muscle stores.',
    link: sources.creatineFigure,
    more: sources.creatine,
  },
  k2: {
    points: [
      [0, 0],
      [2, 0.3],
      [3, 0.5],
      [3.5, 1.5],
      [4, 1.8],
      [4.5, 4],
      [5, 8.5],
      [5.5, 13.5],
      [6, 16],
      [6.5, 16.2],
      [7, 15.5],
      [7.5, 14],
      [8, 12],
      [12, 5],
      [24, 6],
    ],
    unit: 'ng/mL above baseline',
    top: 20,
    caption:
      'MK-7 Study I, Fig. 4d · 1 mg oral MK-7 in fasting healthy adults, with approximate baseline-adjusted mean values. This study dose was 10× the reported 100 mcg. The curve is a reference for that study formulation and dose.',
    link: sources.k2Study,
  },
};
const profileNotes = {
  caffeine: `This estimates the absorbed caffeine still circulating from the doses shown, in dose-equivalent mg. It omits food and drinks. The default half-life is 5 hours. <a href="https://pubmed.ncbi.nlm.nih.gov/6832208/">Oral absorption</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/35280254/">Individual variability</a>`,
  theanine: `A 10-minute delay, 15-minute absorption half-life and 65-minute elimination half-life come from a study of 25–100 mg in water. A separate 100 mg capsule study found a peak around 48 minutes. The 200 mg model is an extrapolation. <a href="${sources.theanine}">Human data</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/23096008/">Capsule study</a>`,
  d3: `The 5,000 IU daily study measured cholecalciferol and 25(OH)D over days and weeks, so this daily chart shows intake. <a href="${sources.d3Study}">Human study</a>`,
  b: `In six adults given 50 mg thiamin HCl, plasma thiamin peaked around 53 minutes after the oral dose. This timing applies only to the <a href="https://pubmed.ncbi.nlm.nih.gov/8436160/">B1 study</a>. <a href="https://pubmed.ncbi.nlm.nih.gov/33255787/">Folate form</a> and <a href="https://pubmed.ncbi.nlm.nih.gov/39683551/">B12 dose</a> affect absorption. Studies of <a href="https://pubmed.ncbi.nlm.nih.gov/8604671/">riboflavin</a> and <a href="https://pubmed.ncbi.nlm.nih.gov/34229268/">B6 vitamers</a> used different preparations. The chart shows the capsule taken.`,
  magnesium: `The track refers to elemental magnesium from the separate NOW supplement. A <a href="${sources.magStudy}">comparative human study</a> found no significant plasma change from baseline for its bisglycinate preparation at the sampled times. Intake is shown for this tablet and window.`,
};
const refDose={creatine:'5 g',k2:'1 mg MK-7',tyrosine:'100 mg/kg'};
const extraStudy={
  creatine:'<a href="https://pubmed.ncbi.nlm.nih.gov/8828669/">Muscle loading over weeks</a>',
  k2:'<a href="https://pubmed.ncbi.nlm.nih.gov/23140417/">Lower-dose study</a> · MK-7 remained detectable for up to 48 hours after 420 µg with breakfast.'
};
function recordTrail(recent,sid){
  if(!recent?.length)return '';
  const amounts=recent.map(r=>total(r.doses,sid)),max=Math.max(...amounts);
  const count=amounts.filter(v=>v>0).length;
  const week=amounts.slice(-7).filter(v=>v>0);
  const avg=week.length?'7-day average · '+quantity(week.reduce((a,b)=>a+b)/week.length,sid)+' per logged day ('+week.length+'/7)':'No logs in the past 7 days';
  const label=count+' of 28 days logged · '+quantity(amounts.reduce((a,b)=>a+b,0),sid);
  return `<div class="record-trail"><b>${label}</b><div role="img" aria-label="${label}">${amounts.map((a,i)=>`<i title="${recent[i].date} · ${a?quantity(a,sid):'No log'}" style="height:${a?a/max*100:8}%;background:${a?seriesColor(sid):'var(--line)'}"></i>`).join('')}</div><span>${recent[0].date} to today · logs only</span><br>${avg}</div>`;
}
function capsule(count){
  if(!count)return '';
  return `<dl class="capsule">${bLabel.map(([label,n,u])=>`<dt>${label}</dt><dd>${(n*count).toLocaleString('en-US')} ${u}</dd>`).join('')}</dl><a href="${sources.bLabel}">Capsule label</a>`;
}
const modelIds = ['caffeine', 'theanine'];
const number = (value) => value.toLocaleString('en-US',{maximumFractionDigits:2});
const seriesColor = (id) => `var(--graph-${id})`;
let START = 360,
  BED = 1290,
  sleepAt = 1290;
let sampleMinutes = [];
const bedtime = (items, half) => exposure(items, 'caffeine', sleepAt, half);
const amountAt = (list, id, t) =>
  total(
    list.filter((dose) => dose.minute <= t),
    id,
  );
const originAt = (list, id) => list.find((dose) => dose.supplement === id)?.minute;

export function interpolate(points, x) {
  if (!points.length || x < points[0][0] || x > points.at(-1)[0]) return null;
  const index = points.findIndex((point) => point[0] >= x);
  if (index === 0 || points[index][0] === x) return points[index][1];
  const [a, y] = points[index - 1],
    [b, z] = points[index];
  return y + ((z - y) * (x - a)) / (b - a);
}
function referencePoints(id, list) {
  const origin = originAt(list, id);
  if (origin === undefined) return [];
  const points = reference[id].points.map(([hours, value]) => [origin + hours * 60, value]);
  if (points.at(-1)[0] > BED)
    return [...points.filter(([t]) => t < BED), [BED, interpolate(points, BED)]];
  return points;
}
function stepPoints(list, id, normalized, base = list) {
  if (normalized && !total(base, id)) return [];
  const denom = normalized ? total(base, id) / 100 : 1;
  let running = 0;
  const points = [[START, 0]];
  for (const dose of list.filter((dose) => dose.supplement === id)) {
    points.push([dose.minute, running / denom]);
    running += dose.amount;
    points.push([dose.minute, running / denom]);
  }
  points.push([BED, running / denom]);
  return points;
}
const poly = (points, x, y) =>
  points.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('');
function chart({ curves, max, unit, title, width, compact, now, band, doses }) {
  const w = Math.max(255, Math.floor(width)),
    h = compact ? (w>520?215:172) : 230,
    left = 45,
    right = 14,
    bottom = h - 27,
    top = 22;
  const dx = w - left - right;
  const x = (t) => left + (dx * (t - START)) / (BED - START);
  const y = (v) => bottom - ((bottom - top) * v) / max;
  const grid = (curves[0].id==='b'?[0,1]:[0, 0.25, 0.5, 0.75, 1])
    .map(
      (r) =>
        `<line x1="${left}" x2="${w - right}" y1="${y(max * r)}" y2="${y(max * r)}" stroke="var(--line)"/><text x="${left - 5}" y="${y(max * r) + 3}" text-anchor="end">${Number((max * r).toFixed(2))}</text>`,
    )
    .join('');
  // Label whole hours, reserving room for the true start and end on narrow phones.
  const interior = [];
  const span = BED - START;
  const space = span > 1440 ? 84 : 61;
  const step = [30,60,120,180,240,360,480,720,1440].find(n => n * dx / span >= space) || 1440;
  const margin = (BED>=1440 ? 110 : 79) * span / dx;
  for(let t=Math.ceil((START+margin)/step)*step;t<=BED-margin;t+=step)interior.push(t);
  if(!interior.length && dx>(BED>=1440 ? 196 : 162) && span>30)interior.push(Math.round((START+BED)/2));
  const ticks=[START,...interior,BED].map(t=>[t,time(t).replace(':00','')]);
  const labels = ticks
    .map(
      ([t, label], i) =>
        `<text x="${x(t)}" y="${h - 6}" text-anchor="${i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}">${label}</text>`,
    )
    .join('');
  const bandPath = band
    ? `<path d="${poly(band, x, y)}Z" style="fill:${seriesColor('caffeine')};fill-opacity:.17"/>`
    : '';
  const paths = curves
    .filter((line) => line.points.length > 1)
    .map(
      ({ id, points, kind, compare }) =>
        `<path data-series="${id}" data-kind="${kind}" stroke="${seriesColor(id)}" stroke-width="${compare ? 1.65 : 2.1}" opacity="${compare ? 0.76 : 1}" ${compare ? 'stroke-dasharray="9 3 1 3" data-comparison="true"' : kind === 'reference' ? 'stroke-dasharray="5 4"' : ''} d="${poly(points, x, y)}"/>`,
    )
    .join('');
  const dots=curves.filter(l=>l.kind==='reference'&&!l.compare&&l.points.length).map(l=>{
    const origin=l.points[0][0];
    return reference[l.id].points.filter(([h])=>origin+h*60<=BED).map(([h,v])=>`<circle data-sample="${h}" cx="${x(origin+h*60)}" cy="${y(v)}" r="2.6" fill="${seriesColor(l.id)}"><title>+${h} h · ${number(v)} ${unit}</title></circle>`).join('');
  }).join('');
  const peaks = curves
    .filter((l) => !l.compare && l.kind !== 'intake')
    .map((line) => {
      const best = line.points.reduce((max, p) => (p[1] > max[1] ? p : max), [0, 0]);
      if (!best[1] || best[0] === START || best[0] === BED) return '';
      if (
        line.kind === 'reference' &&
        best[1] < Math.max(...reference[line.id].points.map((point) => point[1]))
      )
        return '';
      return `<circle cx="${x(best[0])}" cy="${y(best[1])}" r="4" fill="${seriesColor(line.id)}" stroke="var(--surface)" stroke-width="1.6"><title>${time(best[0])} · ${number(best[1])} ${unit}</title></circle>`;
    })
    .join('');
  const relevant = doses.filter((d) => curves.some((l) => l.id === d.supplement));
  const symbols = relevant
    .map((d, i) => {
      const offset = relevant.slice(0, i).filter((a) => a.minute === d.minute).length;
      return `<circle cx="${x(d.minute) + offset * 7}" cy="9" r="3" stroke="${seriesColor(d.supplement)}" fill="${d.logged ? seriesColor(d.supplement) : 'var(--surface)'}"><title>${time(d.minute)} · ${quantity(d.amount, d.supplement)}</title></circle>`;
    })
    .join('');
  return `<svg tabindex="0" aria-keyshortcuts="ArrowLeft ArrowRight Home End" class="chart ${compact ? 'compact' : ''}" data-left="${left}" data-width="${dx}" data-viewwidth="${w}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}, ${unit}, from ${time(START)} to ${time(BED)}">
  ${grid}${labels}${bandPath}${paths}${dots}${peaks}${symbols}
  <line x1="${x(sleepAt)}" x2="${x(sleepAt)}" y1="8" y2="${bottom}" stroke="var(--graph-d3)" stroke-width="2"><title>Bedtime ${time(sleepAt)}</title></line>
  ${now >= START && now <= BED ? `<line x1="${x(now)}" x2="${x(now)}" y1="${top}" y2="${bottom}" stroke="var(--separation)" stroke-width="1.3" stroke-dasharray="2 3"><title>Current time: ${time(now)}</title></line>` : ''}
  <circle data-selected-point data-max="${max}" data-top="${top}" data-bottom="${bottom}" r="4.1" fill="var(--series)" stroke="var(--surface)" stroke-width="1.6" visibility="hidden"/>
  <line data-cursor x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="var(--ink)" stroke-width="1" opacity=".57"/>
  </svg>`;
}
function legendCheckbox(id) {
  return `<label class="option"><input type="checkbox" data-series-toggle="${id}" checked><span class="swatch" style="--series:${seriesColor(id)}"></span>${supplements[id].name}</label>`;
}
export function graphMarkup() {
  return `    <div class="section-title"><select id="basis" aria-label="Dose basis"><option value="forecast">Logged + upcoming</option><option value="plan">Full plan</option><option value="logged">Logged only</option></select><button class="square" data-expand="kinetics" aria-label="Expand chart"></button></div>
    <p class="caption" id="basis-note"></p>


    <div id="chart-reader"><div class="section-title"><label for="cursor"><strong>Chart time</strong></label><button class="text" id="follow-now">Now</button><output id="cursor-time" for="cursor"></output></div>
    <input id="cursor" type="range" min="${START}" max="${BED}" step="1" value="${START}">
    </div>
    <div class="k-tools graph-guide"><details><summary>Chart key</summary><p class="axis-key" id="chart-key"></p><small>Drag a chart or tap a dose to change the time.</small></details><button class="text" data-at-bed>Bedtime</button></div>
    <div id="charts"></div>
    <p id="bed-summary" class="status"></p><details class="graph-filters">
      <summary>Compare and filter</summary>
      <label class="option"><input type="checkbox" id="overnight"> Extend through the night</label>
      <label class="field">Compare with<select id="comparison"><option value="">No comparison</option>${[...scenarios, vacation].map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <div class="legend" aria-label="Supplement visibility">${ids.map(legendCheckbox).join('')}</div>
      <button class="text" id="show-all">Show all supplements</button>
      <button class="text" data-chart-csv>Export visible readings</button>
    </details>
    <details id="dose-tracks"><summary>Dose timeline</summary><div id="dose-tracks-body"></div></details>
    <details id="kinetic-settings"><summary>Model settings</summary>
      <label class="field">Caffeine elimination half-life <output id="half-value"></output><input data-pref="half" type="range" min="2" max="9" step=".1"></label>
      <label class="option"><input data-pref="sensitivity" type="checkbox"> Show caffeine sensitivity range (2–9 h)</label>
      <label class="option"><input data-pref="carryover" type="checkbox"> Include previous-day caffeine</label>
      <p id="carryover-label" class="caption"></p>
    </details>
    <details class="notes"><summary>Sources and methods</summary>
      <p>Exposure models use first-order absorption and elimination. Caffeine uses an illustrative 0.2 h absorption half-life, zero lag and 100% bioavailability. The 5 h elimination default is adjustable. The shaded band tests half-lives of 2 to 9 hours. It is a sensitivity analysis, not a confidence interval. <a href="${sources.caffeineOpinion}">EFSA caffeine review</a></p>
      <p>L-theanine uses a 0.25 h absorption half-life, a 65-minute elimination half-life and a 10-minute lag. These are illustrative assumptions including 100% bioavailability. The cited study tested 25–100 mg in water, below the 200 mg capsule here. <a href="${sources.theanine}">FDA human PK review</a></p>
      <p>Modelled dose-equivalent amounts are estimates, not personal blood measurements, biological effects or tissue stores. Caffeine and L-theanine share the same units but their amounts do not measure comparable effects. Research profiles report group means from different doses and populations.</p>
    </details>`;
}

export function setupGraphs(root, getData) {
  let cursor = START,
    visible = new Set(ids),
    seriesComparison = '';
  let currentData,
    followNow = true,
    tooltipTimer;
  const tooltip = document.createElement('div');
  tooltip.className = 'floating-readout';
  tooltip.hidden = true;
  root.append(tooltip);
  const area = root.querySelector('#charts'),
    slider = root.querySelector('#cursor');
  let dayId;
  const basis=root.querySelector('#basis'),overnight=root.querySelector('#overnight');
  function restoreDate(date){
    const saved=selection(date,'kinetics');
    dayId=date;
    visible=new Set(Array.isArray(saved.ids)?ids.filter(k=>saved.ids.includes(k)):ids);
    for(const el of root.querySelectorAll('[data-series-toggle]'))el.checked=visible.has(el.dataset.seriesToggle);
    followNow=!Number.isFinite(saved.cursor);cursor=saved.cursor??START;
    basis.value=['plan','logged'].includes(saved.basis)?saved.basis:'forecast';
    overnight.checked=!!saved.night;
    root.querySelector('#comparison').value=saved.compare||'';
    seriesComparison=root.querySelector('#comparison').value;
  }
  function valueAt(sid,doses,t){
    const {prev,prefs}=currentData;
    if(modelIds.includes(sid))return exposure(sid==='caffeine'?[...prev.list,...doses]:doses,sid,t,prefs.half);
    if(reference[sid])return interpolate(referencePoints(sid,doses),t);
    return amountAt(doses,sid,t);
  }
  const units=sid=>reference[sid]?.unit||supplements[sid].unit;
  function exportSeries(){
    const {list,other,shownIds}=currentData;
    const rows=[['Date','Clock','Minute','Supplement','Selection','Curve','Study dose','Unit','Value']];
    const times=[...new Set([...sampleMinutes,cursor,sleepAt,...[...list,...(other||[])].map(x=>x.minute)])].sort((a,b)=>a-b);
    for(const sid of shownIds)for(const t of times)for(const group of [list,...(other?[other]:[])])
      rows.push([dayId,time(t),t,supplements[sid].name,group===list?basis.value:seriesComparison,reference[sid]?'Study':modelIds.includes(sid)?'Model':'Intake',refDose[sid],units(sid),valueAt(sid,group,t)]);
    csv('kinetics-'+dayId,rows);
  }
  function curvesFor(doses, id, prefs, carry, kind, compare = false) {
    let points;
    if (kind === 'model')
      points = sampleMinutes.map((t) => [
        t,
        exposure(id === 'caffeine' ? [...carry, ...doses] : doses, id, t, prefs.half),
      ]);
    if (kind === 'reference') points = referencePoints(id, doses);
    if (kind === 'intake') points = stepPoints(doses, id, false);
    return { id, kind, points, compare };
  }
  function updateCursor() {
    if (!currentData) return;
    const { list, other, prev, prefs } = currentData;
    slider.value = cursor;
    slider.style.setProperty('--fraction', (slider.value - slider.min) * 100 / Math.max(1, slider.max - slider.min) + '%');
    slider.setAttribute('aria-valuetext', time(cursor));
    root.querySelector('#cursor-time').textContent = time(cursor);
    root.querySelector('[data-at-bed]').setAttribute('aria-pressed',String(cursor===sleepAt));
    for (const marker of area.querySelectorAll('[data-cursor]')) {
      const chart = marker.closest('svg');
      const position = +chart.dataset.left + ((cursor - START) / (BED - START)) * chart.dataset.width;
      marker.setAttribute('x1', position);
      marker.setAttribute('x2', position);
      const point=chart.querySelector('[data-selected-point]');
      const sid=chart.closest('[data-profile]').dataset.profile;
      const value=valueAt(sid,list,cursor);
      const {max,top,bottom}=point.dataset;
      const valid=Number.isFinite(value)&&value>=0&&value<=+max&&chart.querySelector('path[data-series]:not([data-comparison])');
      point.setAttribute('visibility',valid?'visible':'hidden');
      if(valid){
        point.setAttribute('cx',position);
        point.setAttribute('cy',bottom-(bottom-top)*value/max);
      }
    }
    const {shownIds} = currentData;
    root.querySelector('#follow-now').hidden = followNow || currentData.now < START || currentData.now > BED;
    for(const sid of shownIds){
      const main=valueAt(sid,list,cursor),compare=other?valueAt(sid,other,cursor):null;
      const read=v=>v==null?'Outside study window':(reference[sid]||modelIds.includes(sid)?'≈ ':'')+number(v)+' '+units(sid);
      const delta=main==null||compare==null?'':'<span>Δ '+number(main-compare)+' '+units(sid)+'</span>';
      const valueRow=area.querySelector('[data-read="'+sid+'"]');
      valueRow.innerHTML='<time>'+time(cursor)+'</time><strong>'+read(main)+'</strong>'+
        (other?'<div class="compare-row"><span>Comparison · '+read(compare)+'</span>'+delta+'</div>':'');
      const doses=area.querySelector('[data-split="'+sid+'"]');
      if(doses)doses.innerHTML=(sid==='caffeine'?[...prev.list,...list]:list).filter(x=>x.supplement===sid).map(d=>`<div>${d.minute<0?'Previous day':time(d.minute)} · ${quantity(d.amount,sid)} → ≈ ${number(exposure([d],sid,cursor,prefs.half))} mg</div>`).join('');
    }
    selection(dayId,'kinetics',{ids:[...visible],cursor:followNow?null:cursor,basis:basis.value,compare:seriesComparison,night:overnight.checked});
  }
  function render() {
    tooltip.hidden = true;
    const date=root.dataset.day;
    if(dayId!==date)restoreDate(date);
    const open=new Set([...area.querySelectorAll('details[open]')].map(d=>d.closest('.profile').dataset.profile));
    const { list, prefs: settings, prev, now, comparison, wake, bed, planned, recent } = getData(
      seriesComparison,
      root.querySelector('#basis').value,
    );
    const prefs = settings;
    sleepAt = bed;
    START = Math.min(wake, ...[...list, ...(comparison || [])].map((d) => d.minute));
    const allDoses = [...list, ...(comparison || [])];
    const available = ids.filter(sid => (
      allDoses.some(d=>d.supplement===sid && d.amount>0) ||
      (sid === 'caffeine' && prev.list.some(d=>d.amount>0))
    ));
    // A filter from another plan or basis must not blank an otherwise populated screen.
    // Preserve deliberate filter choices while the available tracks stay unchanged.
    const changedTracks = !currentData || currentData.available.join() !== available.join();
    if (changedTracks && available.length && visible.size && !available.some(id=>visible.has(id))) {
      visible=new Set(ids);
      for (const field of root.querySelectorAll('[data-series-toggle]')) field.checked=true;
    }
    BED = Math.max(bed, START + 1, ...allDoses.map(d =>
      d.minute + (modelIds.includes(d.supplement) && visible.has(d.supplement) ? 60 : 0)
    ));
    if(overnight.checked)BED=Math.max(BED,wake+1440,...allDoses.filter(d=>visible.has(d.supplement)&&reference[d.supplement]).map(d=>d.minute+reference[d.supplement].points.at(-1)[0]*60));
    sampleMinutes = Array.from({ length: Math.ceil((BED - START) / 3) }, (_, i) => START + i * 3).concat(
      BED,
    );
    if (followNow) cursor = now;
    slider.min = START;
    slider.max = BED;
    cursor = Math.min(BED, Math.max(START, cursor));
    root.querySelector('#basis-note').textContent = {
      forecast: '● Logged   ○ Upcoming · Missed or flagged doses excluded',
      plan: 'Scheduled times only · Includes missed and skipped doses',
      logged: '',
    }[root.querySelector('#basis').value];

    root.querySelector('#basis-note').hidden = basis.value === 'logged' || !available.length;
    const other = comparison;
    const note = root.querySelector('#basis-note');
    if (other) {
      const tag = document.createElement('span');
      tag.className = 'comparison-label';
      tag.textContent = 'Dashed comparison · ' + root.querySelector('#comparison').selectedOptions[0].textContent;
      note.append(tag);
      note.hidden = false;
    }
    const activeIds = available.filter(sid=>visible.has(sid));
    for(const field of root.querySelectorAll('[data-series-toggle]'))
      field.closest('label').hidden=!available.includes(field.dataset.seriesToggle);
    root.querySelector('.graph-filters .legend').hidden = available.length<2 && activeIds.length===available.length;
    const modeled = modelIds.filter(sid => activeIds.includes(sid));
    const shownIds = activeIds;
    currentData = {list, prefs, prev, other, planned, now, shownIds, available};
    const width = area.clientWidth || 350;
    const meta = { width, now, doses: list };
    const polysets = (sid, kind) => [
      curvesFor(list, sid, prefs, prev.list, kind),
      ...(other ? [curvesFor(other, sid, prefs, prev.list, kind, true)] : []),
    ];

    const capBand =
      prefs.sensitivity && modeled.includes('caffeine')
        ? [
            ...sampleMinutes.map((t) => [t, exposure([...prev.list, ...list], 'caffeine', t, 9)]),
            ...sampleMinutes
              .slice()
              .reverse()
              .map((t) => [t, exposure([...prev.list, ...list], 'caffeine', t, 2)]),
          ]
        : null;
    const roundMax = (lines, band) =>
      Math.max(
        25,
        Math.ceil(
          Math.max(
            0,
            ...lines.flatMap((line) => line.points.map((point) => point[1])),
            ...(band || []).map((point) => point[1]),
          ) / 25,
        ) * 25,
      );
    const administration = () => {
      const lines = activeIds.map(sid => {
        const events = [list, ...(other ? [other] : [])].flatMap((doses, i) =>
          doses.filter(d => d.supplement === sid).map(d => ({...d, comparison: i === 1})));
        const markers = events.map(d => `<span class="event-mark ${d.logged ? '' : 'pending-dose'} ${d.comparison ? 'compare' : ''}" style="left:${100*(d.minute-START)/(BED-START)}%"></span>`).join('');
        const stamps = events.map(d => `<span>${d.comparison ? 'Comparison · ' : d.logged ? '● ' : '○ '}${time(d.minute)} · ${quantity(d.amount,sid)}</span>`).join('');
        return `<div class="track-row"><span>${supplements[sid].name}</span><div aria-hidden="true" class="event-band" style="--series:${seriesColor(sid)}">${markers}</div><small>${stamps}</small></div>`;
      });
      return `<div class="track-events"><div class="track-scale"><span>${time(START)}</span><span>${time(BED)}</span></div>${lines.join('')}</div>`;
    };
    const hiddenItems = allDoses.some(d=>!visible.has(d.supplement)) ||
      (prev.list.length && !visible.has('caffeine'));
    const restore = '<button class="text" data-restore-series>Show all supplements</button>';
    const fullPlan = root.querySelector('#basis').value !== 'plan' && planned.some(d=>
      visible.has(d.supplement)) ?
      '<button class="text" data-view-plan>View full plan</button>' : '';
    if (!shownIds.length) {
      const hidden = !!available.length && (!visible.size || hiddenItems);
      root.querySelector('[data-expand=kinetics]').hidden = !root.classList.contains('expanded');
      area.innerHTML = `<div class="caption chart-empty">${hidden ? 'The current filters hide all available doses.' : 'No doses in this view yet.'}
        ${hidden ? restore : fullPlan}</div>`;
    } else {
      root.querySelector('[data-expand=kinetics]').hidden = false;
      area.innerHTML =
        shownIds.map((sid) => {
            const kind =
              modelIds.includes(sid)
                ? 'model'
                : reference[sid]
                  ? 'reference'
                  : 'intake';
            const lines = polysets(sid, kind);
            const unit =
              kind === 'model'
                ? 'dose-equivalent mg'
                : kind === 'reference'
                  ? reference[sid].unit
                  : `${supplements[sid].unit} intake`;
            const max =
              kind === 'model'
                ? roundMax(lines, sid === 'caffeine' ? capBand : null)
                : kind === 'reference'
                  ? reference[sid].top
                  : Math.max(total(list, sid), total(other || [], sid), 1);
            const ref = reference[sid];
            const note =
              kind === 'reference'
                ? `${ref.caption} <a href="${ref.link}">Study figure</a>${ref.more ? ` · <a href="${ref.more}">Related research</a>` : ''}`
                : profileNotes[sid] || '';
            const carryOnly=!total(list,sid)&&sid==='caffeine'&&prev.list.length;
            const compareOnly=!total(list,sid)&&!carryOnly&&total(other||[],sid)>0;
            const noDose=carryOnly?'<p class="caption">Carryover only · '+prev.label+'</p>':'';
            const heading=ref ? 'Study · '+refDose[sid] : kind==='model'?'Model · mg':'Intake · '+supplements[sid].unit;
            const stamps=list.filter(x=>x.supplement===sid).map(x=>`<button class="text" data-jump="${x.minute}" aria-label="${x.logged?'Logged':basis.value==='plan'?'Planned':'Upcoming'} ${quantity(x.amount,sid)} at ${time(x.minute)}">${x.logged?'● ':'○ '}${quantity(x.amount,sid)} at ${time(x.minute)}</button>`).join('');
            const peak=kind==='model'?lines[0].points.reduce((a,b)=>b[1]>a[1]?b:a):null;
            const info=ref?`<p>Study values · ${ref.unit} · approximate figure readings from a single dose. Times start at the first dose shown.</p><table class="study-table"><thead><tr><th>Hours</th><th>${ref.unit}</th></tr></thead><tbody>${ref.points.map(([h,v])=>`<tr><td>+${h}</td><td>${number(v)}</td></tr>`).join('')}</tbody></table>`:kind==='model'?`<div class="dose-split" data-split="${sid}"></div>`:'';
            const solo=shownIds.length===1?'Show all':'Isolate';
            return `<section class="profile" data-profile="${sid}" style="--series:${seriesColor(sid)}"><div class="chart-title"><h2>${supplements[sid].name}</h2><small>${heading}</small></div>
            <div class="profile-value" data-read="${sid}"></div>
            ${stamps?'<div class="stamp">'+stamps+'</div>':''}
          ${chart({ ...meta, curves: lines, max, unit, title: supplements[sid].name, compact: true, band: kind === 'model' && sid === 'caffeine' ? capBand : null })}
          <div class="k-tools"><small>${compareOnly?"Comparison dose only":peak&&peak[1]>0?((peak[0]===START||peak[0]===BED?'High in view':'Peak')+' · '+number(peak[1])+' mg at '+time(peak[0])):ref?'Study · '+ref.unit:kind==='model'?'No exposure in view':'Cumulative intake'}</small><button class="text" ${available.length<2?"hidden":""} data-solo="${sid}" aria-label="${solo} · ${supplements[sid].name}">${solo}</button></div>
          ${noDose}${note ? `<details ${open.has(sid)?'open':''}><summary>${kind === 'reference' ? 'Study details' : sid==='b'?'Capsule contents & research':'About this track'}</summary>${info}<p class="caption">${note} ${extraStudy[sid]||''}</p>${sid==='b'?capsule(total(list,sid)):''}${recordTrail(recent,sid)}</details>` : ''}</section>`;
          })
          .join('') || '<p class="caption">Choose a supplement to display a graph.</p>';
    }
    root.querySelector('.k-tools').hidden=!shownIds.length;
    root.querySelector('#chart-reader').hidden = !shownIds.length;
    root.querySelector('#chart-key').hidden = !shownIds.length;
    root.querySelector('#bed-summary').hidden = !modeled.includes('caffeine');
    root.querySelector('#dose-tracks').hidden = !activeIds.length || (activeIds.length < 2 && !other);
    root.querySelector('#show-all').hidden = shownIds.length<2 || !hiddenItems;
    root.querySelector('[data-chart-csv]').hidden = !shownIds.length;
    root.querySelector('#dose-tracks-body').innerHTML = administration();
    const keys = [];
    if (modeled.length) keys.push(['model', 'Model']);
    if (modeled.length || shownIds.some(sid=>reference[sid]))keys.push(['peak','Peak']);
    if (shownIds.some(sid=>reference[sid])) keys.push(['reference', 'Study']);
    if (shownIds.some(sid=>!modelIds.includes(sid)&&!reference[sid])) keys.push(['intake', 'Intake']);
    keys.push(['dose', 'Dose'], ['bed', 'Bedtime']);
    if (now >= START && now <= BED) keys.push(['now', 'Now']);
    if (capBand) keys.push(['band', '2–9 h range']);
    if (other) keys.push(['compare', 'Comparison'],['delta','Δ Selection minus comparison']);
    root.querySelector('#chart-key').innerHTML = keys
      .map(([key, label]) => `<span><i class="key-${key}"></i>${label}</span>`)
      .join('');
    root.querySelector('[data-pref="half"]').style.setProperty('--fraction',(prefs.half-2)*100/7+'%');
    root.querySelector('#half-value').textContent = `${prefs.half} hours`;
    root.querySelector('#carryover-label').hidden=!prefs.carryover;
    root.querySelector('#carryover-label').textContent = `Previous day · ${prev.label}.`;
    const all = [...prev.list, ...list];
    root.querySelector('#bed-summary').textContent =
      `Bedtime caffeine · ~${bedtime(all, prefs.half).toFixed(1)} mg${prefs.sensitivity ? ` · ${number(bedtime(all, 2))}–${number(bedtime(all, 9))} mg across 2–9 h` : ''}${other ? ` · comparison ${bedtime([...prev.list, ...other], prefs.half).toFixed(1)} mg` : ''}.`;
    updateCursor();
  }
  root.addEventListener('click', (event) => {
    const target=event.target.closest('button');
    if(target?.hasAttribute('data-chart-csv'))return exportSeries();
    if(target?.hasAttribute('data-at-bed')||target?.dataset.jump){
      followNow=false;cursor=Number(target.dataset.jump??sleepAt);updateCursor();return;
    }
    if(target?.dataset.solo){
      const sid=target.dataset.solo;
      visible=new Set(currentData.shownIds.length===1?ids:[sid]);
      for(const el of root.querySelectorAll('[data-series-toggle]'))el.checked=visible.has(el.dataset.seriesToggle);
      render();
      const focused=area.querySelector('[data-profile="'+sid+'"]');
      focused?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
      return;
    }
    if (event.target.closest('#follow-now')) {
      followNow = true;
      render();
      return;
    }
    if (event.target.closest('[data-view-plan]')) {
      root.querySelector('#basis').value = 'plan';
      render();
      return;
    }
    const button = event.target.closest('#show-all,[data-restore-series]');
    if (!button) return;
    {
      visible = new Set(ids);
      for (const checkbox of root.querySelectorAll('[data-series-toggle]')) checkbox.checked = true;
    }
    render();
  });
  root.addEventListener('change', (event) => {
    if (event.target.id === 'basis'||event.target===overnight) render();
    const id = event.target.dataset.seriesToggle;
    if (id) {
      if (event.target.checked) visible.add(id);
      else visible.delete(id);
      render();
    }
    if (event.target.id === 'comparison') {
      seriesComparison = event.target.value;
      render();
    }
  });
  slider.addEventListener('input', () => {
    followNow = false;
    cursor = +slider.value;
    updateCursor();
  });
  function moveCursor(event) {
    const svg = event.target.closest('.chart');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !svg.isConnected) return;
    const local = ((event.clientX - rect.left) * svg.dataset.viewwidth) / rect.width;
    const ratio = Math.min(1, Math.max(0, (local - svg.dataset.left) / svg.dataset.width));
    followNow = false;
    cursor = Math.round(START + ratio * (BED - START));
    const { list, other, prev, prefs, planned } = currentData;
    const trackIds = [
      ...new Set([...svg.querySelectorAll('[data-series]')].map((p) => p.dataset.series)),
    ];
    const nearest = [...list,...(other || [])]
      .filter((x) => trackIds.includes(x.supplement))
      .sort((a, b) => Math.abs(a.minute - cursor) - Math.abs(b.minute - cursor))[0];
    if (nearest && Math.abs(nearest.minute - cursor) < ((BED - START) * 5) / rect.width)
      cursor = nearest.minute;
    updateCursor();
    const lines = [time(cursor)];
    for (const sid of trackIds) {
      const kind = svg.querySelector('[data-series="' + sid + '"]').dataset.kind;
      const value = (items, base) => {
        if (kind === 'model')
          return (
            number(
              exposure(sid === 'caffeine' ? [...prev.list, ...items] : items, sid, cursor, prefs.half),
            ) + ' mg est.'
          );
        if (kind === 'reference') {
          const point = interpolate(referencePoints(sid, items), cursor);
          return point == null ? '–' : number(point) + ' ' + reference[sid].unit + ' · study';
        }
        const current = amountAt(items, sid, cursor);
        return quantity(current, sid);
      };
      lines.push(
        supplements[sid].name + ' ' + value(list, planned) + (other ? ' / ' + value(other, other) : ''),
      );
    }
    const markers = list.filter((item) => item.minute === cursor && trackIds.includes(item.supplement));
    for (const item of markers)
      lines.push(
        supplements[item.supplement].name + ' dose · ' + quantity(item.amount, item.supplement),
      );
    tooltip.textContent = lines.join('\n');
    tooltip.hidden = false;
    tooltip.style.top =
      Math.max(
        12,
        Math.min(innerHeight - tooltip.offsetHeight - 14, rect.top - tooltip.offsetHeight + 20),
      ) + 'px';
    tooltip.style.left =
      Math.max(
        10,
        Math.min(innerWidth - tooltip.offsetWidth - 10, event.clientX - tooltip.offsetWidth / 2),
      ) + 'px';
    clearTimeout(tooltipTimer);
    tooltipTimer = setTimeout(() => (tooltip.hidden = true), 2200);
  }
  area.addEventListener('pointerdown', (event) => {
    event.target.closest('.chart')?.setPointerCapture(event.pointerId);
    moveCursor(event);
  });
  let queued;
  area.addEventListener('pointermove', (event) => {
    if(event.buttons!==1)return;
    if (!queued)
      requestAnimationFrame(() => {
        moveCursor(queued);
        queued = null;
      });
    queued = event;
  });
  area.addEventListener('keydown',event=>{
    if(!event.target.matches('.chart'))return;
    const step=event.shiftKey?30:5;
    const t={ArrowLeft:cursor-step,ArrowRight:cursor+step,Home:START,End:BED}[event.key];
    if(!Number.isFinite(t))return;
    event.preventDefault();followNow=false;cursor=Math.max(START,Math.min(BED,t));updateCursor();
  });
  let lastWidth = 0;
  new ResizeObserver(() => {
    const width = area.clientWidth;
    if (width && width !== lastWidth) render();
    lastWidth = width;
  }).observe(area);
  return render;
}
