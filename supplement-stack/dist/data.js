export const START = 360;
export const BED = 1290;
export const TIMES = { breakfast: START, morning: 450, midday: 690, evening: 1230 };
export const scenarios = [
  ['single', 'Single caffeine'],
  ['double', 'Double caffeine'],
  ['tyro-single', 'Tyrosine + single caffeine'],
  ['tyro-double', 'Tyrosine + double caffeine'],
  ['rest', 'Caffeine-free'],
  ['sunday', 'Sunday'],
  ['sunday-tyro', 'Sunday + tyrosine'],
].map(([id, name]) => ({ id, name }));
export const vacation = { id: 'vacation', name: 'Vacation' };
export const scenario = (id) => id === vacation.id ? vacation : scenarios.find((entry) => entry.id === id);
// A trip overlays the weekday plan. Keep each day's original selection for the return.
export const planId = (day) => day.vacation ? vacation.id : day.id;
export const recommended = (date) =>
  ['sunday', 'double', 'single', 'double', 'single', 'double', 'rest'][date.getDay()];
export const dayKey = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
export const clock = (date) => date.getHours() * 60 + date.getMinutes();
export const time = (minute) => {
  const hour = Math.floor(minute / 60) % 24;
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
};
export const supplements = {
  caffeine: { name: 'Caffeine', unit: 'mg', color: '#a66f13', dark: '#f0bc58' },
  theanine: { name: 'L-theanine', unit: 'mg', color: '#3568ad', dark: '#86b6ff' },
  tyrosine: { name: 'L-tyrosine', unit: 'mg', color: '#308052', dark: '#78d3a0' },
  creatine: { name: 'Creatine', unit: 'g', color: '#566879', dark: '#aabed1' },
  d3: { name: 'Vitamin D3', unit: 'IU', color: '#7450a1', dark: '#c3a2f0' },
  k2: { name: 'Vitamin K2', unit: 'mcg', color: '#a25478', dark: '#e8a0c3' },
  b: { name: 'B complex', unit: 'capsule', color: '#945839', dark: '#e8a387' },
  magnesium: { name: 'Magnesium', unit: 'mg', color: '#087e7d', dark: '#70c8c5' },
};
export const ids = Object.keys(supplements);
const doses = {
  creatine: ['creatine', 5.5, 'Creatine monohydrate'],
  d3: ['d3', 5000, 'Nutricost D3', 'One D3 + K2 softgel'],
  k2: ['k2', 100, 'Vitamin K2 (MK-7)', 'Same softgel as D3 · confirm your label'],
  b: ['b', 1, 'Nutricost methylated B complex'],
  'caff-am': ['caffeine', 100, 'Caffeine', null, true],
  'caff-noon': ['caffeine', 100, 'Caffeine', null, true],
  'thea-day': ['theanine', 200, 'Nutricost L-theanine', null, true],
  'thea-night': ['theanine', 200, 'Nutricost L-theanine', 'Optional'],
  tyrosine: ['tyrosine', 500, 'L-tyrosine', null, true],
  mg: ['magnesium', 200, 'NOW Foods magnesium glycinate', 'Elemental magnesium · two 100 mg tablets'],
};
function event(minute, title, keys) {
  return {
    minute,
    title,
    doses: keys.map((id) => {
      const [supplement, amount, name, note, carry] = doses[id];
      return { id, supplement, amount, name, note, carry, minute };
    }),
  };
}
export function plan(id, prefs) {
  const at = { ...TIMES, ...prefs.times };
  const earlyTyrosine = id === 'sunday-tyro' && prefs.early;
  const schoolTyrosine = id === 'tyro-single' || id === 'tyro-double';
  const school = ['single', 'double', 'tyro-single', 'tyro-double'].includes(id);
  const double = ['double', 'tyro-double'].includes(id);
  const sunday = ['sunday', 'sunday-tyro'].includes(id);
  const morning = [
    ...(earlyTyrosine || schoolTyrosine ? ['tyrosine'] : []),
    ...(school ? ['caff-am', 'thea-day'] : []),
  ];
  const midday = double
    ? ['caff-noon']
    : sunday
      ? ['caff-noon', 'thea-day', ...(id === 'sunday-tyro' && !earlyTyrosine ? ['tyrosine'] : [])]
      : [];
  return [
    event(at.breakfast, 'Breakfast', ['creatine', 'd3', 'k2', 'b']),
    ...(morning.length ? [event(at.morning, 'Morning focus', morning)] : []),
    ...(midday.length ? [event(at.midday, 'Midday focus', midday)] : []),
    ...(double ? [event(900, 'Gym · 3–5 pm', [])] : sunday ? [event(780, 'Gym', [])] : []),
    event(at.evening, 'Evening', ['mg', ...(prefs.evening && id !== vacation.id ? ['thea-night'] : [])]),
    event(prefs.bed ?? BED, 'Bedtime', []),
  ].sort((a, b) => a.minute - b.minute);
}
export const entries = (events) => events.flatMap((event) => event.doses);
export const carryEntries = (events) => entries(events).filter((dose) => dose.carry);
export const total = (list, id) =>
  list.reduce((sum, dose) => sum + (dose.supplement === id ? dose.amount : 0), 0);
export const quantity = (value, id) =>
  `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${supplements[id].unit}`;
export const defaultPrefs = {
  evening: true,
  early: false,
  half: 5,
  carryover: false,
  sensitivity: false,
  normalized: false,
  diameter: 16.5,
  depth: 19,
  tyLength: 19,
  tyWidth: 6.7,
};
export const bLabel = [
  ['Thiamin (B1, HCl)', 50, 'mg'],
  ['Riboflavin (B2, riboflavin-5-sodium phosphate)', 15, 'mg'],
  ['Niacin (B3, niacinamide)', 25, 'mg'],
  ['Pantothenic acid (B5)', 25, 'mg'],
  ['Vitamin B6 (P5P)', 10, 'mg'],
  ['Biotin (B7)', 1000, 'mcg'],
  ['Folate (B9, 5-MTHF)', 1700, 'mcg DFE'],
  ['Vitamin B12 (methylcobalamin)', 500, 'mcg'],
  ['Choline', 15, 'mg'],
  ['Calcium', 25, 'mg'],
  ['Iron', 5, 'mg'],
  ['Iodine', 56.5, 'mcg'],
  ['Magnesium', 10, 'mg'],
  ['Zinc', 5.5, 'mg'],
  ['Selenium', 70, 'mcg'],
  ['Copper', 1, 'mg'],
  ['Manganese', 1, 'mg'],
  ['Chromium', 17.5, 'mcg'],
  ['Molybdenum', 22.5, 'mcg'],
  ['Inositol', 10, 'mg'],
];
export const sources = {
  caffeine: 'https://www.efsa.europa.eu/en/topics/topic/caffeine',
  caffeineOpinion: 'https://doi.org/10.2903/j.efsa.2015.4102',
  theanine: 'https://www.fda.gov/media/182086/download#page=34',
  tyrosine: 'https://web.mit.edu/dick/www/pdf/433.pdf#page=3',
  tyrosineFollowup: 'https://pubmed.ncbi.nlm.nih.gov/29168741/',
  creatine: 'https://pubmed.ncbi.nlm.nih.gov/1327657/',
  creatineFigure: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8912867/#nutrients-14-01035-f001',
  d3Study: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4266550/',
  k2Study: 'https://doi.org/10.1017/S0007114523001034',
  magStudy: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11677548/',
  magLabel: 'https://www.nowfoods.com/products/supplements/magnesium-glycinate-tablets',
  d3Label:
    'https://nutricost.com/collections/tax-exempt/products/nutricost-vitamin-k2-100mcg-vitamin-d3-5000iu-120-softgels',
  bBrand: 'https://nutricost.com/products/nutricost-methylated-vitamin-b-complex',
  bLabel: 'https://www.iherb.com/pr/nutricost-methylated-vitamin-b-complex-120-capsules/153906',
  d3Limit: 'https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/',
  b6Limit: 'https://doi.org/10.2903/j.efsa.2023.8006',
};
