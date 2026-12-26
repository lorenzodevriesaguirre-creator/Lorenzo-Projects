import {clockLabel as time, doseTime, calendarDay, adjacent, studyStatus, capsuleDetails, logSummary} from './analytics.js?v=21n';
import {csv,selection} from './util.js?v=21n';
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
    unit: '% of peak plasma rise',
    top: 100,
    caption:
      'Glaeser et al., 1979, Fig. 1 · oral 100 mg/kg in fasting adults. Approximate figure readings, normalized to the peak above baseline. A later study showed dose and age effects. The curve is normalized from approximately 69 to 154 nmol/mL. No personal curve or elimination half-life is inferred.',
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
      'Harris et al., 1992 · 5 g creatine monohydrate in solution, three adults. Mean peak of 795 µmol/L at 1 hour and approximate remaining points from Figure 2A in Kreider et al. No adjustment to 5.5 g. Plasma clearance does not describe muscle stores.',
    link: sources.creatineFigure.replace('-f001','-f002'),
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
      [48, 4.1],
      [72, 2.6],
    ],
    unit: 'ng/mL above baseline',
    top: 20,
    caption:
      'MK-7 Study I, Fig. 4d · 1 mg oral MK-7 in fasting healthy adults, with approximate baseline-adjusted mean values. The plotted means combine five participants. The curve is a reference for that study formulation and dose.',
    link: sources.k2Study,
  },
};
const profileNotes = {
  caffeine: `This estimates the absorbed caffeine still circulating from the doses shown, in dose-equivalent mg. It omits food and drinks. The default half-life is 5 hours. <a href="https://pubmed.ncbi.nlm.nih.gov/6832208/">Oral absorption</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/35280254/">Individual variability</a>`,
  theanine: `A 10-minute delay, 15-minute absorption half-life and 65-minute elimination half-life come from a study of 25–100 mg in water. A crossover study of 12 adults found a peak around 48 minutes after 100 mg by capsule or tea. Three participants also tested 200 mg. This model extrapolates timing from the lower doses in water. <a href="${sources.theanine}">Human data</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/23096008/">Capsule study</a>`,
  d3: `One microgram equals 40 IU. The 5,000 IU daily study measured cholecalciferol and 25(OH)D over days and weeks, so this daily chart shows intake. <a href="${sources.d3Study}">Human study</a> · <a href="https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/">D3 units</a>`,
  b: 'Component amounts are derived from the saved product label. Check that your formulation matches.',
  magnesium: `The track refers to elemental magnesium from the separate NOW glycinate tablet. Its amount excludes compound weight. A <a href="${sources.magStudy}">comparative human study</a> found no significant plasma change from baseline for its bisglycinate preparation at the sampled times. Intake is shown for this tablet and window.`,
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
function studyTable(sid, list, other) {
  const ref = reference[sid];
  const doses = list.filter(d=>d.supplement===sid).sort((a,b)=>a.minute-b.minute);
  const origin = originAt(doses.length ? doses : other || [],sid);
  if (!Number.isFinite(origin)) return '';
  const dose = doses[0] || other.find(x=>x.supplement===sid && x.minute===origin);
  const [peakHour,peak] = ref.points.reduce((a,b)=>a[1] > b[1] ? a : b);
  const lastHour = ref.points.at(-1)[0];
  const ratio = sid==='k2' && dose.amount ? ' · '+number(1000/dose.amount)+'× the first dose' : '';
  return `<p>${doses.length?'First dose':'Comparison'} · ${quantity(dose.amount,sid)}. Study · ${refDose[sid]}${ratio}.
    ${doses.length>1||other?.filter(d=>d.supplement===sid).length>1?'Each profile starts with the first dose only. Later doses do not add another study curve.':''}</p>
    <p>Group mean · 0–${lastHour} h · ${doseTime(dose)} to ${time(origin+lastHour*60)}.<br>
    Highest sample · ≈ ${number(peak)} ${ref.unit} at +${peakHour} h${origin+peakHour*60>BED?' · outside view':''}.</p>
    <table class="study-table"><thead><tr><th>Sample</th>${sid==='tyrosine'?'<th>nmol/mL</th>':''}<th>${ref.unit}</th></tr></thead><tbody>${ref.points.map(([h,v],i)=>{
      const t=origin+h*60;
      return `<tr><td>${t<=BED?`<button class="text" data-jump="${t}">+${h} h · ${time(t)}</button>`:`+${h} h · ${time(t)}<br>Outside view`}</td>${sid==='tyrosine'?'<td>'+tyrosinePlasma[i][1]+'</td>':''}<td>${number(v)}</td></tr>`
    }).join('')}</tbody></table>`;
}
const modelIds = ['caffeine', 'theanine'];
const number = value => value > 0 && value < .01 ? '<0.01' : value < 0 && value > -.01 ? '>−0.01' : value.toLocaleString('en-US',{maximumFractionDigits:2});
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
const originAt = (list, id) => list.filter(d=>d.supplement===id).sort((a,b)=>a.minute-b.minute)[0]?.minute;

export function interpolate(points, x) {
  if (!points.length || x < points[0][0] || x > points.at(-1)[0]) return null;
  const index = points.findIndex((point) => point[0] >= x);
  if (index === 0 || points[index][0] === x) return points[index][1];
  const [a, y] = points[index - 1],
    [b, z] = points[index];
  return y + ((z - y) * (x - a)) / (b - a);
}
export function samplePoints(id,list) {
  const origin = originAt(list,id);
  return origin===undefined ? [] : reference[id].points.map(([h,v])=>[origin+h*60,v]);
}
function referencePoints(id,list) {
  const points=samplePoints(id,list);
  if (!points.length || points.at(-1)[0]<=BED) return points;
  return [...points.filter(([t])=>t<BED),[BED,interpolate(points,BED)]];
}
export function stepPoints(list,id,start=START,end=BED) {
  const times=[...new Set(list.filter(d=>d.supplement===id).map(d=>d.minute))].sort((a,b)=>a-b);
  let running = 0;
  const points = [[start,0]];
  for(const t of times) {
    points.push([t,running]);
    running += total(list.filter(d=>d.minute===t),id);
    points.push([t,running]);
  }
  points.push([end,running]);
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
      return `<circle cx="${x(d.minute) + offset * 7}" cy="9" r="3" stroke="${seriesColor(d.supplement)}" fill="${d.logged ? seriesColor(d.supplement) : 'var(--surface)'}"><title>${doseTime(d)} · ${quantity(d.amount, d.supplement)}</title></circle>`;
    })
    .join('');
  return `<svg tabindex="0" aria-keyshortcuts="ArrowLeft ArrowRight Home End PageUp PageDown" class="chart ${compact ? 'compact' : ''}" data-left="${left}" data-width="${dx}" data-viewwidth="${w}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}, ${unit}, from ${time(START)} to ${time(BED)}">
  ${grid}${labels}<g data-plot>${bandPath}${paths}${dots}${peaks}${symbols}</g>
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
    <div class="k-tools graph-guide"><details><summary>Chart key</summary><p class="axis-key" id="chart-key"></p><small>Drag a chart or tap a dose. Page Up and Page Down jump between doses.</small></details><button class="text" data-at-bed>Bedtime</button></div>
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

// Touch-down is ambiguous on a scrollable chart. Commit a tap on release and
// start scrubbing only after horizontal intent. Leave vertical pans to the page.
export function trackPlot(panel, host, selector, read) {
  const tip = document.createElement('div');
  tip.className = 'floating-readout';
  tip.setAttribute('aria-hidden', 'true');
  panel.append(tip);
  tip.hidden = true;
  let active, frame, timer;
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    if (timer) clearTimeout(timer);
    frame = timer = active = null;
    if (!tip.hidden) tip.hidden = true;
  }
  function display(svg, clientX) {
    if (!svg.isConnected) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const text = read(svg, clientX, rect);
    if (!text) return;
    if (tip.textContent !== text) tip.textContent = text;
    tip.hidden = false;
    const full = panel.classList.contains('expanded');
    const header = full && panel.querySelector('[data-expand]')?.closest('.section-title');
    const upper = header ? header.getBoundingClientRect().bottom + 6 : 10;
    const bottom = (full ? innerHeight : document.getElementById('viewport').getBoundingClientRect().bottom) - 8;
    const x = Math.max(10, Math.min(innerWidth - tip.offsetWidth - 10, clientX - tip.offsetWidth / 2));
    const height = tip.offsetHeight;
    // Draw above the finger, or below the graph when the header occupies the space.
    let y = rect.top - height + 10;
    if (y < upper && rect.bottom + height <= bottom) y = rect.bottom;
    tip.style.top = Math.round(Math.max(upper, Math.min(bottom - height, y))) + 'px';
    tip.style.left = Math.round(x) + 'px';
  }
  function expire() {
    clearTimeout(timer);
    timer = setTimeout(reset, 2100);
  }
  function sample() {
    frame = null;
    if (!active) return;
    const {svg, x} = active;
    display(svg, x);
    active.last = x;
  }
  host.addEventListener('pointerdown', e => {
    const svg = e.target.closest(selector);
    if (!svg || e.button !== 0 || !e.isPrimary) return;
    active = {svg, id:e.pointerId, start:e.clientX, y:e.clientY, x:e.clientX, drag:e.pointerType !== 'touch'};
    if (e.isTrusted) svg.setPointerCapture?.(e.pointerId);
    if (active.drag) sample();
  });
  host.addEventListener('pointermove', e => {
    if (!active) {
      // A mouse can enter the plot with the primary button already down.
      if (e.buttons === 1 && e.pointerType !== 'touch') {
        const svg = e.target.closest(selector);
        if (svg) { display(svg, e.clientX); expire(); }
      }
      return;
    }
    if (active.id !== e.pointerId) return;
    active.x = e.clientX;
    if (!active.drag) {
      const dx = Math.abs(e.clientX - active.start), dy = Math.abs(e.clientY - active.y);
      if (Math.max(dx, dy) < 6) return;
      if (dy >= dx) return reset();
      active.drag = true;
    }
    if (!frame) frame = requestAnimationFrame(sample);
  });
  host.addEventListener('pointerup', e => {
    if (active?.id !== e.pointerId) return;
    if (frame) cancelAnimationFrame(frame);
    active.x = e.clientX;
    if (active.last !== active.x) sample();
    active = frame = null;
    expire();
  });
  host.addEventListener('pointercancel', reset);
  host.addEventListener('lostpointercapture', () => { if (active) reset(); });
  // A fixed readout must never outlive the plot it describes.
  for (const name of ['pointerdown','keydown','scroll','visibilitychange']) {
    document.addEventListener(name, reset, {capture:true, passive:true});
  }
  window.addEventListener('resize', reset, {passive:true});
  return reset;
}

// This real, session-only view setting can use WebKit's native switch.
// Keep record selection, reminders and model parameters as ordinary inputs.
function overnightSwitch(input) {
  if (!('switch' in input)) return;
  input.switch = true;
  // WebKit 321591: a scroll or cancelled touch can end with a click even
  // outside the switch. Never cancel a touch or synthesize an activation.
  let start, moved, ignoreUntil = 0;
  const passive = {passive: true};
  input.parentElement.addEventListener('touchstart', event => {
    ignoreUntil = 0;
    start = event.target === input && event.touches[0];
    moved = event.touches.length !== 1;
  }, passive);
  function track(event) {
    const point = event.changedTouches[0];
    if (!start || !point || moved) return;
    moved = Math.abs(point.clientY - start.clientY) > 10 ||
      Math.abs(point.clientX - start.clientX) > input.offsetWidth + 8;
  }
  input.addEventListener('touchmove', track, passive);
  function finish(event) {
    track(event);
    if (moved || event.type === 'touchcancel') ignoreUntil = performance.now() + 500;
    start = null;
  }
  input.addEventListener('touchend', finish, passive);
  input.addEventListener('touchcancel', finish, passive);
  input.addEventListener('keydown', () => { ignoreUntil = 0; });
  input.addEventListener('click', event => {
    if (performance.now() < ignoreUntil) event.preventDefault();
    ignoreUntil = 0;
  });
}

export function setupGraphs(root, getData, refreshPlot = () => {}, focusInView = el => el?.focus()) {
  let cursor = START,
    visible = new Set(ids),
    seriesComparison = '';
  // Clamping a filtered view should not discard the time the user selected.
  let currentData, requestedMinute, followNow = true;
  const area = root.querySelector('#charts'),
    slider = root.querySelector('#cursor');
  const resetPointer = trackPlot(root, area, '.chart', moveCursor);
  let dayId;
  const basis=root.querySelector('#basis'),overnight=root.querySelector('#overnight');
  overnightSwitch(overnight);
  const filters = overnight.closest('.graph-filters');
  function restoreDate(date){
    const saved=selection(date,'kinetics');
    dayId=date;
    visible=new Set(Array.isArray(saved.ids)?ids.filter(k=>saved.ids.includes(k)):ids);
    for(const el of root.querySelectorAll('[data-series-toggle]'))el.checked=visible.has(el.dataset.seriesToggle);
    followNow=!Number.isFinite(saved.cursor);
    requestedMinute = followNow ? null : saved.cursor;
    cursor = requestedMinute ?? START;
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
    const {list,other,shownIds,shownDoses}=currentData;
    const {prefs,prev}=currentData;
    const rows=[['Routine','Date','Clock','Minute','Supplement','Selection','Curve','Study dose','Unit','Value','Status','Elapsed h','Source','Half-life h','Absorption half-life h','Lag min','Carryover','2 h bound','9 h bound','Intake','Intake unit']];
    const times=new Set([...sampleMinutes.filter((_,i)=>i%3===0),BED,cursor,sleepAt,...shownDoses.map(x=>x.minute)]);
    const groups=[list,...(other?[other]:[])];
    for (const id of shownIds.filter(id=>reference[id])) for(const group of groups)
      for(const [minute] of samplePoints(id,group)) if(minute<=BED)times.add(minute);
    const ordered=[...times].filter(t=>t>=START&&t<=BED).sort((a,b)=>a-b);
    for(const sid of shownIds) for(const group of groups) {
      const model=modelIds.includes(sid),study=reference[sid],caffeine=sid==='caffeine';
      const points=study?samplePoints(sid,group):[];
      const bounds=caffeine&&prefs.sensitivity;
      for (const t of ordered) {
        const intake=amountAt(group,sid,t);
        const hasDose=total(group,sid)>0||(caffeine&&prev.list.length>0);
        const status=!hasDose?'No dose':study?studyStatus(points,t):model?'Modelled':'Cumulative';
        const start=[dayId,calendarDay(dayId,t),time(t),t,supplements[sid].name,group===list?basis.value:seriesComparison];
        rows.push([...start,study?'Study':model?'Model':'Intake',refDose[sid],units(sid),hasDose?valueAt(sid,group,t):null,status,
          points.length?(t-points[0][0])/60:null,study?.link||(caffeine?'https://pubmed.ncbi.nlm.nih.gov/35280254/':sid==='theanine'?sources.theanine:''),
          model?(caffeine?prefs.half:65/60):null,model?(caffeine ? .2 : .25):null,model?(caffeine?0:10):null,caffeine?prev.label:null,
          bounds?exposure([...prev.list,...group],sid,t,2):null,bounds?exposure([...prev.list,...group],sid,t,9):null,intake,supplements[sid].unit]);
        if(sid==='b' && (t===cursor||t===BED||group.some(x=>x.supplement==='b'&&x.minute===t)))
          for(const [label,n,u] of bLabel)rows.push([...start.slice(0,4),label,start[5],'Ingredient',null,u,n*intake,'Cumulative',null,sources.bLabel,null,null,null,null,null,null,n*intake,u]);
      }
    }
    csv('kinetics-'+dayId,rows);
  }
  function curvesFor(doses, id, prefs, carry, kind, compare = false) {
    let points;
    if(!total(doses,id) && !(id==='caffeine'&&carry.length))
      return {id,kind,points:[],compare};
    if (kind === 'model')
      points = sampleMinutes.map((t) => [
        t,
        exposure(id === 'caffeine' ? [...carry, ...doses] : doses, id, t, prefs.half),
      ]);
    if (kind === 'reference') points = referencePoints(id, doses);
    if (kind === 'intake') points = stepPoints(doses, id);
    return { id, kind, points, compare };
  }
  function updateCursor(manual = true) {
    if (manual && !followNow) requestedMinute = cursor;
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
      const read=(v,group)=>{
        const status=reference[sid]?studyStatus(samplePoints(sid,group),cursor):'';
        if(v==null) return status;
        if(!total(group,sid)&&!(sid==='caffeine'&&prev.list.length))return 'No dose';
        return (reference[sid]||modelIds.includes(sid)?'≈ ':'')+number(v)+' '+units(sid)+(sid==='d3'?' · '+number(v/40)+' mcg':'')+(status?' · '+status:'');
      };
      const delta=main==null||compare==null||(!total(list,sid)||!total(other,sid))&&!(sid==='caffeine'&&prev.list.length)?'':'<span>Selection − plan · '+number(main-compare)+' '+units(sid)+'</span>';
      const valueRow=area.querySelector('[data-read="'+sid+'"]');
      valueRow.innerHTML='<time>'+time(cursor)+'</time><strong>'+read(main,list)+'</strong>'+
        (other?'<div class="compare-row"><span>Comparison plan · '+read(compare,other)+'</span>'+delta+'</div>':'');
      const doses=area.querySelector('[data-split="'+sid+'"]');
      if(doses)doses.innerHTML=(sid==='caffeine'?[...prev.list,...list]:list).filter(x=>x.supplement===sid).map(d=>{
        const status=prev.list.includes(d)?prev.label:d.logged?'Logged':basis.value==='plan'?'Plan':'Upcoming';
        const result=cursor<d.minute?'Due later':sid==='theanine'&&cursor-d.minute<10?'Awaiting absorption':'≈ '+number(exposure([d],sid,cursor,prefs.half))+' mg';
        return `<div>${status} · ${doseTime(d)} · ${quantity(d.amount,sid)} → ${result}</div>`;
      }).join('');
      if(sid==='caffeine'&&prefs.sensitivity&&total([...prev.list,...list],sid)){
        const endpoints=[2,9].map(h=>number(exposure([...prev.list,...list],sid,cursor,h)));
        valueRow.insertAdjacentHTML('beforeend',`<small>2–9 h half-lives · ${endpoints.join('–')} mg</small>`);
      }
      if(sid==='magnesium' && amountAt(list,'b',cursor)){
        const extra=amountAt(list,'b',cursor)*bLabel.find(([name])=>name==='Magnesium')[1];
        valueRow.insertAdjacentHTML('beforeend',`<small>Tablet + B complex (${number(extra)} mg) · ${number(main+extra)} mg elemental</small>`);
      }
      if(sid==='b'){
        const panel=area.querySelector('[data-capsule]');
        const week=currentData.recent?.slice(-7).reduce((sum,r)=>sum+total(r.doses,'b'),0);
        if(panel && panel.dataset.amounts!==[main,compare].join(',')){
          panel.dataset.amounts=[main,compare].join(',');
          panel.innerHTML=capsuleDetails(main,total(list,sid),compare,week,time(cursor),sources.bLabel);
        }
        if(panel)panel.querySelector('[data-component-time]').textContent=time(cursor);
      }
    }
    selection(dayId,'kinetics',{ids:[...visible],cursor:followNow?null:requestedMinute,basis:basis.value,compare:seriesComparison,night:overnight.checked});
  }
  function render(keepFilters = false) {
    // Replacing a long plot list can reset WebKit's scroll position or move
    // the controls by several charts. Anchor the filter block while in use.
    const scroller = root.closest('.expanded, #viewport');
    const scroll = scroller?.scrollTop;
    const top = scroller && (keepFilters || scroll > 0) ? filters.getBoundingClientRect().top : null;
    const hold = top !== null && (keepFilters || top < scroller.getBoundingClientRect().bottom);
    resetPointer();
    const date=root.dataset.day;
    // A timestamp can belong to several supplements. Keep keyboard focus
    // within the same profile, including its expanded study and source links.
    const focused = document.activeElement;
    const profile = area.contains(focused) && focused.closest('[data-profile]');
    const summaryIndex = profile && focused.matches('summary')
      ? Array.from(profile.querySelectorAll('summary')).indexOf(focused) : -1;
    if(dayId!==date)restoreDate(date);
    const trails=new Set([...area.querySelectorAll('[data-log-trail][open]')].map(d=>d.closest('.profile').dataset.profile));
    const open=new Set([...area.querySelectorAll('details[open]')].map(d=>d.closest('.profile').dataset.profile));
    const { list, prefs: settings, prev: prior, now, comparison, wake, bed, planned, recent } = getData(
      seriesComparison,
      root.querySelector('#basis').value,
    );
    const prev=basis.value==='logged'&&prior.list.some(d=>!d.logged)?{list:prior.list.filter(d=>d.logged),label:'No prior logs'}:prior;
    const prefs = settings;
    sleepAt = bed;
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
    // Hidden events must not shift the chart grid or add private times to the CSV.
    const shownDoses = allDoses.filter(d => visible.has(d.supplement));
    START = Math.min(wake, ...shownDoses.map(d => d.minute));
    BED = Math.max(bed, START + 1, ...shownDoses.map(d =>
      d.minute + (modelIds.includes(d.supplement) ? 60 : 1)
    ));
    if(overnight.checked)BED=Math.max(BED,wake+1440,...shownDoses.filter(d=>reference[d.supplement]).map(d=>d.minute+Math.min(24,reference[d.supplement].points.at(-1)[0])*60));
    sampleMinutes = Array.from({length:BED-START+1},(_,i)=>START+i);
    cursor = followNow ? now : requestedMinute ?? cursor;
    slider.min = START;
    slider.max = BED;
    cursor = Math.min(BED, Math.max(START, cursor));
    root.querySelector('#basis-note').textContent = {
      forecast: '●\u00a0Logged   ○\u00a0Upcoming\nMissed or flagged doses excluded',
      plan: 'Scheduled times only · Includes missed and skipped doses',
      logged: '',
    }[root.querySelector('#basis').value];

    root.querySelector('#basis-note').hidden = basis.value === 'logged' || !available.length;
    const other = comparison;
    const note = root.querySelector('#basis-note');
    if(available.includes('caffeine')&&visible.has('caffeine')){
      note.hidden=false;
      if(note.textContent)note.append(document.createElement('br'));
      note.append('Caffeine from supplements only'+(prev.list.length?' · '+prev.label:''));
    }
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
    currentData = {list, prefs, prev, other, planned, now, shownIds, shownDoses, available,recent};
    const width = area.clientWidth || 350;
    const meta = { width, now, doses: list };
    const polysets = (sid, kind) => [
      curvesFor(list, sid, prefs, prev.list, kind),
      ...(other ? [curvesFor(other, sid, prefs, prev.list, kind, true)] : []),
    ];

    const capBand =
      prefs.sensitivity && modeled.includes('caffeine') && total([...prev.list,...list],'caffeine')>0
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
        const stamps = events.map(d => `<span>${d.comparison ? 'Comparison plan · ' : d.logged ? '● ' : '○ '}${doseTime(d)} · ${quantity(d.amount,sid)}</span>`).join('');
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
            const stamps=list.filter(x=>x.supplement===sid).map(x=>`<button class="text" data-jump="${x.minute}" aria-label="${x.logged?'Logged':basis.value==='plan'?'Planned':'Upcoming'} ${quantity(x.amount,sid)} at ${doseTime(x)}">${x.logged?'● ':'○ '}${quantity(x.amount,sid)} at ${doseTime(x)}</button>`).join('');
            const peak=kind==='model'&&lines[0].points.length?lines[0].points.reduce((a,b)=>b[1]>a[1]?b:a):null;
            const info=ref?studyTable(sid,list,other):kind==='model'?`<div class="dose-split" data-split="${sid}"></div>`:'';
            const solo=shownIds.length===1?'Show all':'Isolate';
            return `<section class="profile" data-profile="${sid}" style="--series:${seriesColor(sid)}"><div class="chart-title"><h2>${supplements[sid].name}</h2><small>${heading}</small></div>
            ${ref?'<small class="study-context">Study average · not adjusted to your dose</small>':''}
            <div class="profile-value" data-read="${sid}"></div>
            ${stamps?'<div class="stamp">'+stamps+'</div>':''}
          ${chart({ ...meta, curves: lines, max, unit, title: supplements[sid].name, compact: true, band: kind === 'model' && sid === 'caffeine' ? capBand : null })}
          <div class="k-tools"><small>${compareOnly?"Comparison dose only":peak&&peak[1]>0?((peak[0]===START||peak[0]===BED?'High in view':'Peak')+' · '+number(peak[1])+' mg at '+time(peak[0])):ref?'Study · '+ref.unit:kind==='model'?'No exposure in view':'Cumulative intake'}</small><button class="text" ${available.length<2?"hidden":""} data-solo="${sid}" aria-label="${solo} · ${supplements[sid].name}">${solo}</button></div>
          ${noDose}${note ? `<details ${open.has(sid)?'open':''}><summary>${kind === 'reference' ? 'Study details' : sid==='b'?'Capsule contents & research':'About this track'}</summary>${info}<p class="caption">${note} ${extraStudy[sid]||''}</p>${sid==='b'?'<div data-capsule></div>':''}${recordTrail(recent,sid)}${logSummary(recent,sid)}</details>` : ''}</section>`;
          })
          .join('') || '<p class="caption">Choose a supplement to display a graph.</p>';
    }
    for (const sid of trails) {
      const trail=area.querySelector('[data-profile="'+sid+'"] [data-log-trail]');
      if(trail)trail.open=true;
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
      `Bedtime caffeine · ~${number(bedtime(all,prefs.half))} mg${prev.list.length?' · '+number(bedtime(prev.list,prefs.half))+' mg prior + '+number(bedtime(list,prefs.half))+' mg today':''}${overnight.checked?' · next wake '+time(wake+1440)+' ≈ '+number(exposure(all,'caffeine',wake+1440,prefs.half))+' mg':''}${prefs.sensitivity ? ` · ${number(bedtime(all, 2))}–${number(bedtime(all, 9))} mg across 2–9 h` : ''}${other ? ` · comparison ${bedtime([...prev.list, ...other], prefs.half).toFixed(1)} mg` : ''}.`;
    if(!total(all,'caffeine')&&other&&total(other,'caffeine'))root.querySelector('#bed-summary').textContent =
      'Comparison plan only · bedtime ≈ '+number(bedtime(other,prefs.half))+' mg'+(overnight.checked?' · next wake '+time(wake+1440)+' ≈ '+number(exposure(other,'caffeine',wake+1440,prefs.half))+' mg':'');
    updateCursor(false);
    if (profile && document.activeElement === document.body) {
      const current = area.querySelector('[data-profile="' + profile.dataset.profile + '"]');
      if (current) {
        const target = summaryIndex >= 0 ? current.querySelectorAll('summary')[summaryIndex]
          : focused.matches('svg.chart') ? current.querySelector('svg.chart')
          : focused.matches('a') ? Array.from(current.querySelectorAll('a')).find(el => el.href === focused.href)
          : Array.from(current.querySelectorAll('button')).find(el =>
              el.dataset.jump === focused.dataset.jump && el.dataset.solo === focused.dataset.solo);
        target?.focus({preventScroll:true});
      }
    }
    if (hold) {
      const delta = filters.getBoundingClientRect().top - top;
      if (Math.abs(delta) > .5) scroller.scrollTop += delta;
    } else if (scroll && scroller.scrollTop !== scroll) scroller.scrollTop = scroll;
  }
  // Discrete series changes get a brief emphasis. Leave direct manipulation
  // (cursor, scrubbing, half-life slider), resizes and clock refreshes immediate.
  function changeSelection(origin) {
    render(origin && filters.contains(origin));
    refreshPlot(area);
  }
  root.addEventListener('click', (event) => {
    const target=event.target.closest('button');
    if(target?.hasAttribute('data-chart-csv'))return exportSeries();
    if(target?.hasAttribute('data-at-bed')||target?.dataset.jump){
      followNow=false;cursor=Number(target.dataset.jump??sleepAt);updateCursor();return;
    }
    if(target?.dataset.solo){
      const sid=target.dataset.solo;
      const anchor=target.getBoundingClientRect().top;
      visible=new Set(currentData.shownIds.length===1?ids:[sid]);
      for(const el of root.querySelectorAll('[data-series-toggle]'))el.checked=visible.has(el.dataset.seriesToggle);
      render();
      focusInView(area.querySelector('[data-profile="'+sid+'"] [data-solo]'),anchor);
      refreshPlot(area);
      return;
    }
    if (event.target.closest('#follow-now')) {
      followNow = true;
      render();
      return;
    }
    const button = event.target.closest('#show-all,[data-restore-series],[data-view-plan]');
    if (!button) return;
    const keyboard = button.matches(':focus-visible');
    if (button.hasAttribute('data-view-plan')) basis.value = 'plan';
    else {
      visible = new Set(ids);
      for (const checkbox of root.querySelectorAll('[data-series-toggle]')) checkbox.checked = true;
    }
    changeSelection(button);
    if (keyboard) {
      const destination = button.id === 'show-all' ? filters.querySelector('summary')
        : slider.closest('[hidden]') ? basis : slider;
      focusInView(destination);
    }
  });
  root.addEventListener('change', (event) => {
    if (event.target.id === 'basis'||event.target===overnight) changeSelection(event.target);
    const id = event.target.dataset.seriesToggle;
    if (id) {
      if (event.target.checked) visible.add(id);
      else visible.delete(id);
      changeSelection(event.target);
    }
    if (event.target.id === 'comparison') {
      seriesComparison = event.target.value;
      changeSelection(event.target);
    }
  });
  slider.addEventListener('input', () => {
    followNow = false;
    cursor = +slider.value;
    updateCursor();
  });
  function moveCursor(svg, clientX, rect) {
    const local = ((clientX - rect.left) * svg.dataset.viewwidth) / rect.width;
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
        if(!total(items,sid)&&!(sid==='caffeine'&&prev.list.length))return 'No dose';
        if (kind === 'model')
          return (
            number(
              exposure(sid === 'caffeine' ? [...prev.list, ...items] : items, sid, cursor, prefs.half),
            ) + ' mg est.'
          );
        if (kind === 'reference') {
          const point = interpolate(referencePoints(sid, items), cursor);
          const status=studyStatus(samplePoints(sid,items),cursor);
          return point == null ? status : number(point) + ' ' + reference[sid].unit + ' · '+status;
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
        supplements[item.supplement].name + ' dose · ' + quantity(item.amount, item.supplement) +
          (item.assumed === true ? ' (time assumed)' : ''),
      );
    return lines.join('\n');
  }
  area.addEventListener('keydown',event=>{
    if(!event.target.matches('.chart'))return;
    const step=event.shiftKey?30:5;
    const events=[...currentData.list,...(currentData.other||[])].filter(d=>currentData.shownIds.includes(d.supplement)).map(d=>d.minute);
    const t={ArrowLeft:cursor-step,ArrowRight:cursor+step,Home:START,End:BED,PageUp:adjacent(events,cursor,-1),PageDown:adjacent(events,cursor,1)}[event.key];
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
