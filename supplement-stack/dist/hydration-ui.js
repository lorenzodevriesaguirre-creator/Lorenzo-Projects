import { median } from './analytics.js?v=21n';
import {
  activities,
  displayMl,
  foods,
  foodTotal,
  settings,
  timings,
  waterTotal,
} from './hydration-plan.js?v=18';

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
  ['Beverage studies','https://pubmed.ncbi.nlm.nih.gov/26702122/',
    'A beverage hydration index compares urine output under controlled conditions. It cannot convert drink volume into your personal water retention.'],
  ['Heat acclimation','https://pubmed.ncbi.nlm.nih.gov/34303307/',
    'A weather setting cannot provide a measured sweat rate. Heat, high effort and heavy sweating share a single adjustment.'],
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
    'During exercise, drinking beyond losses can cause dangerously low blood sodium. Avoid forced drinking. In Edit routine, a completed session can estimate sweat from weight change, drinks and urine.',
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
    ${field('bottle', 'Bottle size', 'number', 'ml')}
    ${field('wake', 'Wake time', 'time')}${field('bed', 'Bedtime', 'time')}
    ${field('weekdayStart', 'Weekday gym start', 'time')}${field('sundayStart', 'Sunday gym start', 'time')}
    ${field('duration', 'Exercise duration', 'number', 'min')}${field('extra', 'Extra training water', 'number', 'ml')}
  </div><p class="caption">Bottle size sets the Home shortcut.</p>
  <label class="option"><input type="checkbox" data-hpref="bathroom"> Bathroom reminder on Home</label>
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
    <p>These charts summarize intake. Blood hydration and fluid losses require separate measurements. The two-hour taper is a planning preference. Waking has many causes.</p>
    <p>Portions are suggestions. Weight changes their size by at most −15% to +10% from 57.5 kg. Training scales with duration for up to three hours. Heat and effort adjust prompts, with a planning cap of 400 ml per exercise hour. These settings cannot determine safe intake for you.</p>
    <p>Milk moisture uses the saved volume percentage. Recipe moisture uses approximately 1 ml per gram of food water. Missing values make totals partial. Other beverages affect planning by volume, outside the water lines.</p>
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
  const matched = rated.map(([date,day])=>{
    const end=day.bedtime;
    if(!Number.isFinite(end))return {date,sleep:day.sleep,reason:'Missing bedtime'};
    const inWindow=item=>item.at>=end-120&&item.at<=end;
    const drinks=[...day.water,...(day.other||[])].filter(inWindow);
    const meals=Object.values(day.meals).filter(inWindow);
    const partial=meals.some(m=>m.unknown);
    return {date,sleep:day.sleep,ml:drinks.length?waterTotal(drinks):null,
      moisture:meals.length?foodTotal(meals):null,partial};
  });
  const eligible=matched.filter(x=>x.ml!=null&&!x.partial);
  const groups=Object.entries(sleepLabels).map(([id,label])=>({
    label,values:eligible.filter(x=>x.sleep===id).map(x=>x.ml)
  })).filter(x=>x.values.length>=3);
  if(!matched.length)return 'No feedback recorded.';
  const summary=groups.length>=2
    ? 'Median drink volume · '+groups.map(g=>g.label+' '+displayMl(median(g.values))+' (n='+g.values.length+')').join(' · ')
    : 'Medians appear with at least three drink logs on separate nights in each of two groups.';
  const lines=matched.map(row=>{
    const amounts=[row.reason||(row.ml==null?'No late drink log':displayMl(row.ml)+' drinks')];
    if(row.moisture!=null) amounts.push(row.partial&&!row.moisture?'Meal moisture unknown':(row.partial?'≥ ':'')+displayMl(row.moisture)+' meal moisture');
    return row.date+' · '+sleepLabels[row.sleep]+' · '+amounts.join(' · ');
  });
  return `Final two hours before bed · ${eligible.length}/${matched.length} rated nights with drink logs, known bedtime and no partial meals.<br>${summary}<br>These records cannot establish cause.<br>${lines.join('<br>')}`;
}
