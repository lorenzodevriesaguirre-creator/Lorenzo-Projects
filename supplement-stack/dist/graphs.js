import { ids, supplements, scenarios, vacation, quantity, time, total, sources } from './data.js?v=7e';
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
  d3: `The 5,000 IU daily study measured cholecalciferol and 25(OH)D over days and weeks, so this daily chart shows intake. <a href="${sources.d3Study}">Human study</a>`,
  b: `Each ingredient has distinct kinetics. Studies of <a href="https://pubmed.ncbi.nlm.nih.gov/8604671/">riboflavin</a> and <a href="https://pubmed.ncbi.nlm.nih.gov/34229268/">B6 vitamers</a> used different preparations. The chart shows the capsule taken.`,
  magnesium: `The track refers to elemental magnesium from the separate NOW supplement. A <a href="${sources.magStudy}">comparative human study</a> found no significant plasma change from baseline for its bisglycinate preparation at the sampled times. Intake is shown for this tablet and window.`,
};
const modelIds = ['caffeine', 'theanine'];
const number = (value) => Number(value.toFixed(value < 10 ? 1 : 0)).toString();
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
    h = compact ? 162 : 230,
    left = 45,
    right = 14,
    bottom = h - 24,
    top = 22;
  const dx = w - left - right;
  const x = (t) => left + (dx * (t - START)) / (BED - START);
  const y = (v) => bottom - ((bottom - top) * v) / max;
  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map(
      (r) =>
        `<line x1="${left}" x2="${w - right}" y1="${y(max * r)}" y2="${y(max * r)}" stroke="var(--line)"/><text x="${left - 5}" y="${y(max * r) + 3}" text-anchor="end">${Number((max * r).toFixed(2))}</text>`,
    )
    .join('');
  const divisions = w < 365 ? 3 : w < 540 ? 4 : 6;
  const ticks = Array.from({ length: divisions + 1 }, (_, i) => {
    const t =
      i === 0
        ? START
        : i === divisions
          ? BED
          : Math.round((START + ((BED - START) * i) / divisions) / 30) * 30;
    return [t, time(t).replace(':00', '')];
  });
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
        `<path data-series="${id}" data-kind="${kind}" stroke="${seriesColor(id)}" stroke-width="${compare ? 1.4 : 2.1}" opacity="${compare ? 0.56 : 1}" ${compare ? 'stroke-dasharray="3 4" data-comparison="true"' : kind === 'reference' ? 'stroke-dasharray="5 4"' : ''} d="${poly(points, x, y)}"/>`,
    )
    .join('');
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
  return `<svg class="chart ${compact ? 'compact' : ''}" data-left="${left}" data-width="${dx}" data-viewwidth="${w}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}, ${unit}, from ${time(START)} to ${time(BED)}">
  ${grid}${labels}${bandPath}${paths}${peaks}${symbols}
  <line x1="${x(sleepAt)}" x2="${x(sleepAt)}" y1="8" y2="${bottom}" stroke="var(--graph-d3)" stroke-width="2"><title>Bedtime ${time(sleepAt)}</title></line>
  ${now >= START && now <= BED ? `<line x1="${x(now)}" x2="${x(now)}" y1="${top}" y2="${bottom}" stroke="var(--separation)" stroke-width="1.3" stroke-dasharray="2 3"><title>Current time: ${time(now)}</title></line>` : ''}
  <line data-cursor x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="var(--ink)" stroke-width="1" opacity=".75"/>
  </svg>`;
}
// Keep different units on their own scales. A step is intake, never a blood level.
function intakeRows(ids, {width, now, doses}, other) {
  const w = Math.max(245, Math.floor(width)), left = 6, dx = w - left * 2;
  const x = t => left + dx * (t - START) / (BED - START);
  return ids.map((sid, index) => {
    const color = seriesColor(sid);
    const max = Math.max(total(doses,sid),total(other || [],sid)) || 1;
    const y = v => 26 - v * 19 / max;
    const lines = [doses, ...(other ? [other] : [])].map((items, i) => {
      if (!total(items,sid)) return '';
      const path = poly(stepPoints(items,sid,false), x, y);
      return `<path data-series="${sid}" data-kind="intake" stroke="${color}" stroke-width="2.2" ${i ? 'stroke-dasharray="4 4" opacity=".6"' : ''} d="${path}"/>`;
    }).join('');
    const marks = doses.filter(d=>d.supplement===sid).map(d=>
      `<circle cx="${x(d.minute)}" cy="${y(amountAt(doses,sid,d.minute))}" r="3.6" stroke="${color}" stroke-width="1.6" fill="${d.logged ? color : 'var(--surface)'}"><title>${time(d.minute)} · ${quantity(d.amount,sid)}</title></circle>`
    ).join('');
    const last = index === ids.length-1;
    const ticks = last ? [START, Math.round((START+BED)/60)*30, BED].map((t,i)=>
      `<text x="${x(t)}" y="49" text-anchor="${['start','middle','end'][i]}">${time(t)}</text>`
    ).join('') : '';
    const name = supplements[sid].name;
    return `<div class="intake-mini"><div><span>${name}</span><b data-amount-at="${sid}"></b></div>
      <svg class="chart intake-plot" viewBox="0 0 ${w} ${last ? 55 : 34}" data-left="${left}" data-width="${dx}" data-viewwidth="${w}" role="img" aria-label="${name} cumulative intake, ${quantity(total(doses,sid),sid)} in view">
      <line x1="${left}" x2="${w-left}" y1="26" y2="26" stroke="var(--line)"/>
      <line x1="${x(sleepAt)}" x2="${x(sleepAt)}" y1="2" y2="31" stroke="var(--graph-d3)" stroke-width="2"/>
      ${now>=START && now<=BED ? `<line x1="${x(now)}" x2="${x(now)}" y1="2" y2="31" stroke="var(--muted)" stroke-dasharray="2 3"/>` : ''}
      ${lines}<line data-cursor y1="1" y2="32" stroke="var(--ink)" opacity=".75"/>${marks}${ticks}</svg></div>`;
  }).join('');
}
function legendCheckbox(id) {
  return `<label class="option"><input type="checkbox" data-series-toggle="${id}" checked><span class="swatch" style="--series:${seriesColor(id)}"></span>${supplements[id].name}</label>`;
}
export function graphMarkup() {
  return `<div class="segment" role="group" aria-label="Graph mode">
      <button data-mode="combined">Exposure</button><button data-mode="profiles">Profiles</button><button data-mode="intake">Intake</button>
    </div>
    <div class="section-title"><select id="basis" aria-label="Dose basis"><option value="forecast">Logged + upcoming</option><option value="plan">Full plan</option><option value="logged">Logged only</option></select><button class="square" data-expand="kinetics" aria-label="Expand chart"></button></div>
    <p class="caption" id="basis-note"></p>
    <div id="plot-legend"  class="plot-legend"></div>
    <div id="charts"></div>
    <p class="axis-key" id="chart-key"></p>
    <div id="chart-reader"><div class="section-title"><label for="cursor"><strong>Chart time</strong></label><button class="text" id="follow-now">Now</button><output id="cursor-time" for="cursor"></output></div>
    <input id="cursor" type="range" min="${START}" max="${BED}" step="1" value="${START}">
    <div id="cursor-values"></div></div>
    <p id="bed-summary" class="status"></p><details class="graph-filters">
      <summary>Compare and filter</summary>
      <label class="field">Compare with<select id="comparison"><option value="">No comparison</option>${[...scenarios, vacation].map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <div class="legend" aria-label="Supplement visibility">${ids.map(legendCheckbox).join('')}</div>
      <button class="text" id="show-all">Show all supplements</button>
    </details>
    <details id="dose-tracks"><summary>Dose timeline</summary><div id="dose-tracks-body"></div></details>
    <details id="kinetic-settings"><summary>Model settings</summary>
      <label class="field">Caffeine elimination half-life <output id="half-value"></output><input data-pref="half" type="range" min="2" max="9" step=".1"></label>
      <label class="option"><input data-pref="sensitivity" type="checkbox"> Show caffeine sensitivity range (2–9 h)</label>
      <label class="option"><input data-pref="carryover" type="checkbox"> Include previous-day caffeine</label>
      <p id="carryover-label" class="caption"></p>
      <label class="option"><input data-pref="normalized" type="checkbox"> Normalize cumulative intake to % of each scenario’s plan</label>
      
    </details>
    <details class="notes"><summary>Sources and methods</summary>
      <p>Exposure models use first-order absorption and elimination. Caffeine uses an illustrative 0.2 h absorption half-life, zero lag and 100% bioavailability. The 5 h elimination default is adjustable. The shaded band tests half-lives of 2 to 9 hours. It is a sensitivity analysis, not a confidence interval. <a href="${sources.caffeineOpinion}">EFSA caffeine review</a></p>
      <p>L-theanine uses a 0.25 h absorption half-life, about 1.2 h elimination and a 10-minute lag. These are illustrative assumptions including 100% bioavailability. The cited study tested 25–100 mg in water, below the 200 mg capsule here. <a href="${sources.theanine}">FDA human PK review</a></p>
      <p>Modelled dose-equivalent amounts are estimates, not personal blood measurements, biological effects or tissue stores. Caffeine and L-theanine share the same units but their amounts do not measure comparable effects. Research profiles report group means from different doses and populations.</p>
    </details>`;
}

export function setupGraphs(root, getData) {
  let mode = 'combined',
    cursor = START,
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
  function curvesFor(doses, id, prefs, carry, kind, compare = false) {
    let points;
    if (kind === 'model')
      points = sampleMinutes.map((t) => [
        t,
        exposure(id === 'caffeine' ? [...carry, ...doses] : doses, id, t, prefs.half),
      ]);
    if (kind === 'reference') points = referencePoints(id, doses);
    if (kind === 'intake')
      points = stepPoints(
        doses,
        id,
        prefs.normalized && mode === 'intake',
        compare ? doses : currentData.planned,
      );
    return { id, kind, points, compare };
  }
  function updateCursor() {
    if (!currentData) return;
    const { list, other, prev, prefs } = currentData;
    slider.value = cursor;
    slider.setAttribute('aria-valuetext', time(cursor));
    root.querySelector('#cursor-time').textContent = time(cursor);
    for (const marker of area.querySelectorAll('[data-cursor]')) {
      const chart = marker.closest('svg');
      const position = +chart.dataset.left + ((cursor - START) / (BED - START)) * chart.dataset.width;
      marker.setAttribute('x1', position);
      marker.setAttribute('x2', position);
    }
    const {shownIds, fallback} = currentData;
    root.querySelector('#follow-now').hidden = followNow || currentData.now < START || currentData.now > BED;
    for (const label of area.querySelectorAll('[data-amount-at]')) {
      const sid = label.dataset.amountAt;
      label.textContent = quantity(amountAt(list,sid,cursor),sid) +
        (other ? ' / ' + quantity(amountAt(other,sid,cursor),sid) : '');
    }
    const describe = (doses, isComparison) => {
      const minutes = doses.filter((dose) => shownIds.includes(dose.supplement) && dose.minute <= cursor);
      const latest = minutes.at(-1)?.minute;
      const doseText =
        latest === undefined
          ? 'No earlier dose in view'
          : `${time(latest)} · ${minutes
              .filter((dose) => dose.minute === latest)
              .map(
                (dose) =>
                  `${supplements[dose.supplement].name} ${quantity(dose.amount, dose.supplement)}`,
              )
              .join(', ')}`;
      const values = fallback ? [] : shownIds
        .map((id) => {
          if (mode !== 'intake' && modelIds.includes(id))
            return `${supplements[id].name} ${number(exposure(id === 'caffeine' ? [...prev.list, ...doses] : doses, id, cursor, prefs.half))} mg`;
          if (mode === 'profiles' && reference[id]) {
            const estimate = interpolate(referencePoints(id, doses), cursor);
            return estimate === null
              ? ''
              : `${supplements[id].name} ≈${number(estimate)} ${reference[id].unit} (study)`;
          }
          if (mode === 'combined') return '';
          const amount = amountAt(doses, id, cursor);
          const planned = total(isComparison ? doses : currentData.planned, id);
          return `${supplements[id].name} ${mode === 'intake' && prefs.normalized ? (planned ? `${number((100 * amount) / planned)}%` : 'unscheduled') : quantity(amount, id)}`;
        })
        .filter(Boolean);
      const prefix = isComparison ? '<strong>Comparison · </strong>' : '';
      if (fallback && latest === undefined && !doses.some(d=>shownIds.includes(d.supplement))) return '';
      return `<p>${prefix}${doseText}</p>${values.length ? `<p class="muted">${mode === 'combined' ? 'Model · ' : ''}${values.join(' · ')}</p>` : ''}`;
    };
    root.querySelector('#cursor-values').innerHTML =
      describe(list, false) + (other ? describe(other, true) : '');
  }
  function render() {
    tooltip.hidden = true;
    const { list, prefs: settings, prev, now, comparison, wake, bed, planned } = getData(
      seriesComparison,
      root.querySelector('#basis').value,
    );
    // A logged extra can survive a schedule change with no denominator in the new plan.
    const useUnits = mode === 'intake' && settings.normalized &&
      list.some(d => visible.has(d.supplement) && !total(planned,d.supplement));
    const prefs = useUnits ? {...settings, normalized:false} : settings;
    sleepAt = bed;
    START = Math.min(wake, ...[...list, ...(comparison || [])].map((d) => d.minute));
    const allDoses = [...list, ...(comparison || [])];
    BED = Math.max(bed, START + 1, ...allDoses.map(d =>
      d.minute + (mode !== 'intake' && modelIds.includes(d.supplement) && visible.has(d.supplement) ? 60 : 0)
    ));
    sampleMinutes = Array.from({ length: Math.ceil((BED - START) / 3) }, (_, i) => START + i * 3).concat(
      BED,
    );
    if (followNow) cursor = now;
    slider.min = START;
    slider.max = BED;
    cursor = Math.min(BED, Math.max(START, cursor));
    root.querySelector('#basis-note').textContent = {
      forecast: '● Logged   ○ Upcoming · Excludes missed or flagged',
      plan: 'Scheduled times only · Includes missed and skipped doses',
      logged: '',
    }[root.querySelector('#basis').value];

    root.querySelector('#basis-note').hidden = root.querySelector('#basis').value === 'logged';
    const other = comparison;
    const note = root.querySelector('#basis-note');
    if (useUnits) {
      note.textContent = 'Showing amounts because a logged dose has no target in the current plan.';
      note.hidden = false;
    }
    if (other) {
      const tag = document.createElement('span');
      tag.className = 'comparison-label';
      tag.textContent = 'Dashed comparison · ' + root.querySelector('#comparison').selectedOptions[0].textContent;
      note.append(tag);
      note.hidden = false;
    }
    const activeIds = ids.filter(sid => visible.has(sid) && (
      allDoses.some(d=>d.supplement===sid && d.amount>0) ||
      (mode !== 'intake' && sid === 'caffeine' && prev.list.some(d=>d.amount>0))
    ));
    const modeled = modelIds.filter(sid => activeIds.includes(sid));
    const fallback = mode === 'combined' && !modeled.length && activeIds.length > 0;
    const shownIds = mode === 'combined' && !fallback ? modeled : activeIds;
    currentData = { list, prefs, prev, other, planned, now, shownIds, fallback };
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
    const administration = () =>
      `<div class="track-events">${activeIds
        .map(
          (sid) =>
            `<div class="track-row"><span>${supplements[sid].name}</span><div class="event-band" style="--series:${seriesColor(sid)}">${[list, ...(other ? [other] : [])].flatMap((doses, i) => doses.filter((dose) => dose.supplement === sid).map((dose) => `<span class="event-mark ${!dose.logged ? 'pending-dose' : ''} ${i ? 'compare' : ''}" style="left:${(100 * (dose.minute - START)) / (BED - START)}%" title="${time(dose.minute)} · ${quantity(dose.amount, sid)}${i ? ' · comparison' : ''}"></span>`)).join('')}</div></div>`,
        )
        .join('')}</div>`;
    const hiddenItems = allDoses.some(d=>!visible.has(d.supplement)) ||
      (mode !== 'intake' && prev.list.length && !visible.has('caffeine'));
    const hiddenModels = mode === 'combined' && (allDoses.some(d=>modelIds.includes(d.supplement) && !visible.has(d.supplement)) ||
      (prev.list.length && !visible.has('caffeine')));
    const restore = '<button class="text" data-restore-series>Show all supplements</button>';
    const fullPlan = root.querySelector('#basis').value !== 'plan' && planned.some(d=>
      visible.has(d.supplement) && (!fallback || modelIds.includes(d.supplement))) ?
      '<button class="text" data-view-plan>View full plan</button>' : '';
    if (!shownIds.length) {
      const hidden = !visible.size || hiddenItems;
      area.innerHTML = `<div class="caption chart-empty">${hidden ? 'The current filters hide all available doses.' : 'No doses in this view yet.'}
        ${hidden ? restore : fullPlan}</div>`;
    } else if (fallback) {
      const note = hiddenModels ? 'Exposure filters hide caffeine or L-theanine.' :
        'No caffeine or L-theanine in this view. Steps show cumulative intake at the selected time.';
      area.innerHTML = `<div class="intake-intro"><h2>Intake by time</h2><p class="caption">${note}</p>${hiddenModels ? restore : fullPlan}</div>
        ${intakeRows(shownIds, meta, other)}`;
    } else if (mode === 'combined') {
      const lines = modeled.flatMap(sid => polysets(sid, 'model')).filter(line => line.points.some(p=>p[1]>0));
      const comparisonOnly = other && !lines.some(l=>!l.compare);
      if (comparisonOnly) note.firstElementChild.textContent += ' · Exposure from comparison only';
      area.innerHTML = `<p class="chart-unit">Dose-equivalent mg</p>${chart({ ...meta, curves: lines, max: roundMax(lines, capBand), unit: 'dose-equivalent mg', title: 'Combined exposure', band: capBand })}`;
    } else if (mode === 'intake' && prefs.normalized) {
      const lines = shownIds.flatMap((sid) => polysets(sid, 'intake'));
      area.innerHTML = `<p class="chart-unit">% of intake</p>${chart({ ...meta, curves: lines, max: Math.max(100, ...lines.flatMap((l) => l.points.map((p) => p[1]))), unit: 'percent of intake', title: 'Normalized cumulative intake' })}`;
    } else {
      area.innerHTML =
        shownIds.map((sid) => {
            const kind =
              mode === 'profiles' && modelIds.includes(sid)
                ? 'model'
                : mode === 'profiles' && reference[sid]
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
                : mode === 'profiles'
                  ? profileNotes[sid]
                  : '';
            const noDose = !total(list, sid) ? '<p class="caption">No dose in the primary selection.</p>' : '';
            return `<section class="profile"><div class="chart-title"><h2>${supplements[sid].name}</h2><small>${unit}</small></div>
          ${chart({ ...meta, curves: lines, max, unit, title: supplements[sid].name, compact: true, band: kind === 'model' && sid === 'caffeine' ? capBand : null })}
          ${noDose}${note ? `<details><summary>${kind === 'reference' ? 'Study details' : 'About this track'}</summary><p class="caption">${note}</p></details>` : ''}</section>`;
          })
          .join('') || '<p class="caption">Choose a supplement to display a graph.</p>';
    }
    const plotLegend = root.querySelector('#plot-legend');
    const shown = mode === 'combined' ? modeled : mode === 'intake' && prefs.normalized ? shownIds : [];
    root.querySelector('#chart-reader').hidden = !shownIds.length;
    root.querySelector('#chart-key').hidden = !shownIds.length;
    root.querySelector('#bed-summary').hidden = !modeled.includes('caffeine');
    root.querySelector('#dose-tracks').hidden = !shownIds.length || fallback;
    plotLegend.hidden = !shown.length;
    plotLegend.innerHTML = shown
      .map(
        (sid) =>
          `<span><i class="swatch" style="--series:${seriesColor(sid)}"></i>${supplements[sid].name}</span>`,
      )
      .join('');
    root.querySelector('#dose-tracks-body').innerHTML = administration();
    const keys = [];
    if (mode !== 'intake' && modeled.length) keys.push(['model', 'Model'], ['peak', 'Peak']);
    if (mode === 'profiles' && shownIds.some(sid=>reference[sid])) keys.push(['reference', 'Study']);
    if (fallback || mode === 'intake' || (mode === 'profiles' && shownIds.some(sid=>profileNotes[sid]))) keys.push(['intake', 'Intake']);
    keys.push(['dose', 'Dose'], ['bed', 'Bedtime']);
    if (now >= START && now <= BED) keys.push(['now', 'Now']);
    if (capBand && mode !== 'intake') keys.push(['band', '2–9 h range']);
    if (other) keys.push(['compare', 'Comparison']);
    root.querySelector('#chart-key').innerHTML = keys
      .map(([key, label]) => `<span><i class="key-${key}"></i>${label}</span>`)
      .join('');
    root.querySelector('#half-value').textContent = `${prefs.half} hours`;
    root.querySelector('#carryover-label').textContent = `Previous-day carryover: ${prev.label}.`;
    const all = [...prev.list, ...list];
    root.querySelector('#bed-summary').textContent =
      `Bedtime caffeine · ~${bedtime(all, prefs.half).toFixed(1)} mg${prefs.sensitivity ? ` · ${number(bedtime(all, 2))}–${number(bedtime(all, 9))} mg across 2–9 h` : ''}${other ? ` · comparison ${bedtime([...prev.list, ...other], prefs.half).toFixed(1)} mg` : ''}.`;
    for (const button of root.querySelectorAll('[data-mode]'))
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    updateCursor();
  }
  root.addEventListener('click', (event) => {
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
    const button = event.target.closest('[data-mode],#show-all,[data-restore-series]');
    if (!button) return;
    if (button.dataset.mode) mode = button.dataset.mode;
    else {
      visible = new Set(ids);
      for (const checkbox of root.querySelectorAll('[data-series-toggle]')) checkbox.checked = true;
    }
    render();
  });
  root.addEventListener('change', (event) => {
    if (event.target.id === 'basis') render();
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
        if (mode === 'intake' && prefs.normalized)
          return total(base, sid) ? number((100 * current) / total(base, sid)) + '%' : '–';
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
    if (event.buttons !== 1 && event.pointerType !== 'mouse') return;
    if (!queued)
      requestAnimationFrame(() => {
        moveCursor(queued);
        queued = null;
      });
    queued = event;
  });
  let lastWidth = 0;
  new ResizeObserver(() => {
    const width = area.clientWidth;
    if (width && width !== lastWidth) render();
    lastWidth = width;
  }).observe(area);
  return render;
}
