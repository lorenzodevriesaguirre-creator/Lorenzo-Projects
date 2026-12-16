import {
  activities,
  displayMl,
  foods,
  foodTotal,
  settings,
  timings,
  waterTotal,
} from './hydration-plan.js?v=7a';

export const isoTime = (minute) =>
  `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
export const parseTime = (value) => {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
};
const options = (values) =>
  Object.entries(values)
    .map(([key, title]) => `<option value="${key}">${title}</option>`)
    .join('');
const field = (key, label, type = 'number', suffix = '') => {
  const [, min, max, step] = settings[key] || timings[key] || [0, 0, 5000, 0.1];
  const bounds =
    type === 'time'
      ? `min="${isoTime(min)}" max="${isoTime(max)}"`
      : `min="${min}" max="${max}" step="${step}" inputmode="decimal"`;
  return `<label class="field">${label}${suffix ? ` (${suffix})` : ''}<input type="${type}" data-hpref="${key}" ${bounds}></label>`;
};
export const sleepLabels = { clear: 'No interruptions', once: 'Woke once', more: 'Woke more than once' };
const references = [
  [
    'EFSA, 2010',
    'https://doi.org/10.2903/j.efsa.2010.1459',
    'Population references cover total water from food and drinks under moderate conditions.',
  ],
  [
    'National Academies, 2005',
    'https://www.nationalacademies.org/read/10925/chapter/6',
    'Adequate Intakes summarize population data. Individual needs vary with activity and heat.',
  ],
  [
    'Zhang et al., 2015',
    'https://pubmed.ncbi.nlm.nih.gov/25154702/',
    'Caffeine increased urine output modestly at rest and showed no significant effect during exercise. This planner adds no water for caffeine or other supplements.',
  ],
  [
    'NATA, 2017',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC5634236/',
    'Exercise fluid needs vary with sweat losses and conditions. Avoid forced drinking and excessive intake.',
  ],
  [
    'European Association of Urology',
    'https://patients.uroweb.org/condition/nocturia/treatment-options-nocturia/self-management-of-nocturia-symptoms',
    'Evening timing and a bathroom visit before sleep may help some people.',
  ],
];

export function preferences() {
  return `  <details><summary>Activity and timing</summary><div class="fields">
    <label class="field">Activity override<select data-hpref="activity">${options({ auto: 'Use scenario', ...activities })}</select></label>
    <label class="field">Conditions<select data-hpref="heat">${options({ cool: 'Cool', moderate: 'Moderate', hot: 'Hot or humid' })}</select></label>
    ${field('weight', 'Reference weight', 'number', 'kg')}${field('bottle', 'Bottle size', 'number', 'ml')}
    ${field('wake', 'Wake time', 'time')}${field('bed', 'Bedtime', 'time')}
    ${field('weekdayStart', 'Weekday gym start', 'time')}${field('sundayStart', 'Sunday gym start', 'time')}
    ${field('duration', 'Exercise duration', 'number', 'min')}${field('extra', 'Training water adjustment', 'number', 'ml')}
  </div><p class="caption">Weight is a reference only. Add or subtract training water if it suits your actual sweating, duration and thirst. Heat changes the guidance only.</p>
  <label class="option"><input type="checkbox" data-hpref="bathroom"> Show a bathroom reminder on Home</label>
  </details>
  <details><summary>Meals and moisture</summary><div class="h-meal-settings">
    <h3>Breakfast</h3><div class="fields">
      ${field('breakfast', 'Time', 'time')}${field('breakfastMilk', 'Whole milk', 'number', 'ml')}
      ${field('tortilla', foods.tortilla[0], 'number', foods.tortilla[1])}
      ${field('mozzarella', foods.mozzarella[0], 'number', foods.mozzarella[1])}
      ${field('breakfastSolid', 'Baseline solid-food moisture', 'number', 'ml')}
    </div>
    <h3>Kiwi</h3><div class="fields">
      ${field('kiwiTime', 'Time', 'time')}${field('kiwi', 'Portion', 'number', 'fruit')}${field('kiwiSolid', 'Baseline moisture', 'number', 'ml')}
    </div>
    <h3>Dinner</h3><div class="fields">
      ${field('dinnerRest', 'Time without gym', 'time')}${field('dinnerGym', 'Time with gym', 'time')}
      ${field('dinnerMilk', 'Whole milk', 'number', 'ml')}${field('dinnerSolid', 'Baseline solid-food moisture', 'number', 'ml')}
      ${['chicken', 'dinnerWrap', 'marinara', 'slaw'].map((id) => field(id, foods[id][0], 'number', foods[id][1])).join('')}
      ${field('milkMoisture', 'Milk water content', 'number', '%')}
    </div>
  </div><p class="caption">Solid-food estimates scale with portions and vary with preparation. The default dinner uses 375 g as the midpoint of 300–450 g raw chicken. Only the estimated water in milk counts.</p>
  <div class="h-rows" id="h-meal-summary"></div></details>
`;
}
export function referencesMarkup() {
  return `  <details class="notes"><summary>Calculations and sources</summary>
    <p id="h-total-water"></p>
    <p>These are flexible examples. Charts show intake or estimated food moisture. They do not measure hydration, retention or urine output.</p>
    ${references.map(([name, url, description]) => `<p><a href="${url}">${name}</a> · ${description}</p>`).join('')}
  </details>`;
}

const dateValue = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
export function readingHistory(days) {
  const rated = Object.entries(days)
    .filter(
      ([date, day]) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(date) && Object.hasOwn(sleepLabels, day.sleep),
    )
    .sort(([a], [b]) => dateValue(b) - dateValue(a))
    .slice(0, 14);
  const matched = rated.map(([date, day]) => {
    const hasLogs = day.water.length > 0 || Object.keys(day.meals).length > 0;
    const at = day.reduced ?? 1170;
    const drinks = waterTotal(
      day.water.filter((item) => item.at >= at && item.at <= (day.bedtime ?? 1290)),
    );
    const meals = foodTotal(
      Object.values(day.meals).filter((item) => item.at >= at && item.at <= (day.bedtime ?? 1290)),
    );
    return { date, day, ml: hasLogs ? drinks + meals : null };
  });
  const group = (clear) =>
    matched.filter((row) => row.ml !== null && (row.day.sleep === 'clear') === clear);
  const uninterrupted = group(true),
    interrupted = group(false);
  const average = (rows) => displayMl(rows.reduce((sum, row) => sum + row.ml, 0) / rows.length);
  const summary =
    uninterrupted.length && interrupted.length
      ? `Mean logged water in final 2 hours: ${average(uninterrupted)} without trips (n=${uninterrupted.length}) · ${average(interrupted)} with trips (n=${interrupted.length}).<br>`
      : '';
  return (
    summary +
    (matched
      .map(
        (row) =>
          `${row.date} · ${sleepLabels[row.day.sleep]}${row.ml === null ? '' : ` · ${displayMl(row.ml)} before bed`}`,
      )
      .join('<br>') || 'No feedback recorded.')
  );
}
