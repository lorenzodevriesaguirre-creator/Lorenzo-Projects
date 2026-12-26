import { bLabel } from './data.js?v=7e';
import { taken } from './store.js?v=21n';
import { nutritionSum,needsConversion,niacinFor,amountFor,estimatedField } from './meals.js?v=21n';

// US tables use the boundaries 14–18, 19–30 and 31–50. A pair is male / female.
const base = {
  protein: ['Protein', 'g', 50],
  carbs: ['Carbohydrate', 'g', 275],
  fat: ['Fat', 'g', 78],
  fiber: ['Fibre', 'g', 28],
  sugar: ['Sugars', 'g'],
  added: ['Added sugars', 'g', 50],
  sat: ['Saturated', 'g', 20],
  mono: ['Monounsaturated', 'g'],
  poly: ['Polyunsaturated', 'g'],
  ala: ['ALA · omega-3', 'g'],
  epa: ['EPA · omega-3', 'mg'],
  dha: ['DHA · omega-3', 'mg'],
  la: ['Linoleic · omega-6', 'g'],
  trans: ['Trans fat', 'g'],
  a: ['Vitamin A', 'µg RAE', 900],
  c: ['Vitamin C', 'mg', 90],
  d: ['Vitamin D', 'µg', 20],
  e: ['Vitamin E', 'mg', 15],
  k: ['Vitamin K', 'µg', 120],
  b1: ['B1 · Thiamin', 'mg', 1.2],
  b2: ['B2 · Riboflavin', 'mg', 1.3],
  b3: ['B3 · Niacin', 'mg NE', 16],
  b5: ['B5 · Pantothenate', 'mg', 5],
  b6: ['Vitamin B6', 'mg', 1.7],
  b7: ['B7 · Biotin', 'µg', 30],
  b9: ['B9 · Folate', 'µg DFE', 400],
  b12: ['Vitamin B12', 'µg', 2.4],
  choline: ['Choline', 'mg', 550],
  ca: ['Calcium', 'mg', 1300],
  mg: ['Magnesium', 'mg', 420],
  potassium: ['Potassium', 'mg', 4700],
  na: ['Sodium', 'mg', 2300],
  p: ['Phosphorus', 'mg', 1250],
  fe: ['Iron', 'mg', 18],
  zn: ['Zinc', 'mg', 11],
  se: ['Selenium', 'µg', 55],
  cu: ['Copper', 'mg', 0.9],
  mn: ['Manganese', 'mg', 2.3],
  iodine: ['Iodine', 'µg', 150],
  cr: ['Chromium', 'µg', 35],
  mo: ['Molybdenum', 'µg', 45],
  cholesterol: ['Cholesterol', 'mg'],
  caffeine: ['Food caffeine', 'mg'],
};
const amino = {
  his: 'Histidine',
  ile: 'Isoleucine',
  leu: 'Leucine',
  lys: 'Lysine',
  met: 'Methionine',
  phe: 'Phenylalanine',
  thr: 'Threonine',
  trp: 'Tryptophan',
  val: 'Valine',
};
export const nutrients = {
  ...base,
  ...Object.fromEntries(Object.entries(amino).map(([id, name]) => [id, [name, 'g']])),
};
export const fatty = ['sat', 'mono', 'poly', 'ala', 'epa', 'dha', 'la', 'trans'];
export const vitamins = [
  'a',
  'c',
  'd',
  'e',
  'k',
  'b1',
  'b2',
  'b3',
  'b5',
  'b6',
  'b7',
  'b9',
  'b12',
  'choline',
];
export const minerals = [
  'ca',
  'mg',
  'potassium',
  'na',
  'p',
  'fe',
  'zn',
  'se',
  'cu',
  'mn',
  'iodine',
  'cr',
  'mo',
];
export function references(profile) {
  const { age, sex, weight, system } = profile;
  const teen = age < 19,
    m = sex === 'm',
    eu = system === 'eu' && age >= 18;
  const us = {
    protein: weight * (teen ? 0.85 : 0.8),
    carbs: 130,
    fiber: m ? 38 : teen ? 26 : 25,
    ala: m ? 1.6 : 1.1,
    la: m ? (teen ? 16 : 17) : teen ? 11 : 12,
    a: m ? 900 : 700,
    c: m ? (teen ? 75 : 90) : teen ? 65 : 75,
    d: 15,
    e: 15,
    k: teen ? 75 : m ? 120 : 90,
    b1: m ? 1.2 : teen ? 1 : 1.1,
    b2: m ? 1.3 : teen ? 1 : 1.1,
    b3: m ? 16 : 14,
    b5: 5,
    b6: !m && teen ? 1.2 : 1.3,
    b7: teen ? 25 : 30,
    b9: 400,
    b12: 2.4,
    choline: m ? 550 : teen ? 400 : 425,
    ca: teen ? 1300 : 1000,
    mg: m ? (teen ? 410 : age < 31 ? 400 : 420) : teen ? 360 : age < 31 ? 310 : 320,
    potassium: m ? (teen ? 3000 : 3400) : teen ? 2300 : 2600,
    na: 1500,
    p: teen ? 1250 : 700,
    fe: m ? (teen ? 11 : 8) : teen ? 15 : 18,
    zn: m ? 11 : teen ? 9 : 8,
    se: 55,
    cu: teen ? 0.89 : 0.9,
    mn: m ? (teen ? 2.2 : 2.3) : teen ? 1.6 : 1.8,
    iodine: 150,
    cr: m ? 35 : teen ? 24 : 25,
    mo: teen ? 43 : 45,
  };
  // No direct RAE to RE conversion, energy-based values or assumed phytate intake.
  const target = eu
    ? {
        protein: weight * 0.83,
        fiber: 25,
        c: m ? 110 : 95,
        d: 15,
        e: m ? 13 : 11,
        k: 70,
        b2: 1.6,
        b5: 5,
        b6: m ? 1.7 : 1.6,
        b7: 40,
        b9: 330,
        b12: 4,
        choline: 400,
        ca: age < 25 ? 1000 : 950,
        mg: m ? 350 : 300,
        potassium: 3500,
        na: 2000,
        p: 550,
        fe: m ? 11 : 16,
        se: 70,
        cu: m ? 1.6 : 1.3,
        mn: 3,
        iodine: 150,
        mo: 65,
      }
    : us;
  const ai = eu
    ? 'fiber d e k b5 b7 b12 choline mg potassium p se cu mn iodine mo'
    : 'fiber ala la k b5 b7 choline potassium na mn cr';
  const ul = eu
    ? {
        a: 3000,
        d: 100,
        e: 300,
        b3: 900,
        b6: 12,
        b9: 1000,
        ca: 2500,
        mg: 250,
        zn: 25,
        se: 255,
        iodine: 600,
        mo: 600,
      }
    : {
        a: teen ? 2800 : 3000,
        c: teen ? 1800 : 2000,
        d: 100,
        e: teen ? 800 : 1000,
        b3: teen ? 30 : 35,
        b6: teen ? 80 : 100,
        b9: teen ? 800 : 1000,
        choline: teen ? 3000 : 3500,
        ca: teen ? 3000 : 2500,
        mg: 350,
        p: 4000,
        fe: 45,
        zn: teen ? 34 : 40,
        se: 400,
        cu: teen ? 8 : 10,
        mn: teen ? 9 : 11,
        iodine: teen ? 900 : 1100,
        mo: teen ? 1700 : 2000,
      };
  return {
    target,
    ul,
    eu,
    type: (key) =>
      !target[key]
        ? ''
        : eu && key === 'na'
          ? 'Safe & adequate'
          : ai.split(' ').includes(key)
            ? 'AI'
            : eu
              ? 'PRI'
              : 'RDA',
    ranges: eu
      ? ['0.83 g/kg', '45–60%', '20–35%']
      : [teen ? '10–30%' : '10–35%', '45–65%', teen ? '25–35%' : '20–35%'],
  };
}
const bKeys = [
  'b1',
  'b2',
  'b3',
  'b5',
  'b6',
  'b7',
  'b9',
  'b12',
  'choline',
  'ca',
  'fe',
  'iodine',
  'mg',
  'zn',
  'se',
  'cu',
  'mn',
  'cr',
  'mo',
  'inositol',
];
// Keep evidence out of the numeric nutrient dictionary and saved-state schema.
const supplementDetails=new WeakMap();
export function supplementValues(day, additional = []) {
  const nutrients = {};
  const details=new Map();
  supplementDetails.set(nutrients,details);
  const add = (key, n) => {
    nutrients[key] = (nutrients[key] ?? 0) + n;
  };
  for (const item of day ? taken(day) : []) {
    if (item.id === 'b') bLabel.forEach((row, i) => add(bKeys[i], row[1] * item.amount));
    if (item.id === 'd3') add('d', item.amount / 40);
    if (item.id === 'k2') add('k', item.amount);
    if (item.id === 'mg') add('mg', item.amount);
  }
  for (const item of additional) {
    for (const key of Object.keys(item.values)) {
      const amount = amountFor(item, key);
      if(amount==null)continue;
      add(key,amount);
      if(!details.has(key))details.set(key,{sources:new Set(),estimated:false,partial:false});
      const detail=details.get(key);
      if(estimatedField(item,key)){
        detail.estimated=true;
        detail.sources.add(item.match?.source||item.source||item.name);
      }
      if(nutritionSum([item],key).partial)detail.partial=true;
    }
  }
  return nutrients;
}
// A corrected total is not a measurement of its individual forms. Keep
// the original evidence intact for undo and omit only inconsistent table
// components from the comparison. Explicit panel readings remain visible.
function componentBasis(items,id,key){
  let conflict=false;
  const usable=items.filter(x=>{
    const total=amountFor(x,id),component=amountFor(x,key);
    if(total==null||component==null||!x.manual?.includes?.(id)||
      component<=(id==='b9' ? .6 : 1)*total+Math.max(.000001,total*.000001))return true;
    conflict=true;
    return ['manual','printed','published','scanned','typed','confirmedKeys'].some(k=>x[k]?.includes?.(key))||
        !!x.verifiedColumn?.keys?.includes?.(key);
  });
  const sum=nutritionSum(usable,key);
  return {...sum,conflict,partial:conflict||sum.partial};
}
export function coverage(items, supps, profile, mode = 'personal', foodOnly = false) {
  const ref = references(profile);
  return Object.entries(nutrients).map(([id, [label, unit, dv]]) => {
    let { value: food, partial } = nutritionSum(items, id);
    if (id === 'b3' && food != null) {
      food=items.reduce((sum,x)=>sum+(niacinFor(x)??0),0);
      const raw=items.filter(needsConversion);
      partial ||= raw.length>0&&nutritionSum(raw,'trp').partial;
    }
    if(id==='k'&&items.some(x=>{
      if(!Number.isFinite(x.values?.k)||x.manual?.includes?.('k'))return false;
      const matched=x.match?.keys?.includes?.('k');
      const code=matched?x.match?.code:x.code;
      const source=matched?x.match?.source:x.source;
      // The verified Japanese total includes K1 and the table's K2 equivalents.
      // SR, FNDDS and CoFID K1 alone cannot stand for all dietary vitamin K.
      if(/^jp\d{5}$/.test(code)&&/^MEXT Japan 2023/.test(source||''))return false;
      if(x.extraTable&&x.extraTable===x.code&&x.extraKeys?.includes?.('k'))return false;
      return !!code||/USDA|FNDDS|CoFID|phylloquinone|vitamin K1/i.test(source||'');
    }))partial=true;
    if (food == null) partial = true;
    const foodPartial=partial;
    const supplement=foodOnly?null:supplementDetails.get(supps)?.get(id);
    const sup = supps[id] ?? 0;
    const total = food == null && supps[id] == null ? null : (food ?? 0) + sup;
    const amount = foodOnly ? food : total;
    const target = mode === 'dv' ? dv : ref.target[id];
    const ul = ref.ul[id];
    let componentConflict=false, basis = total,
      scope = 'Total intake',
      limitUnit = unit;
    if (id === 'a') {
      const retinol=componentBasis(items,id,'retinol');
      componentConflict=retinol.conflict;
      basis=retinol.value;
      scope='Preformed retinol in food only'+(basis==null?' · Not reported':retinol.partial?' · Partial data':'');
      limitUnit = 'µg';
    }
    if (id === 'mg' || (id === 'e' && !ref.eu) || id === 'b3') {
      basis = sup;
      scope =
        id === 'b3' && ref.eu
          ? 'Supplemental nicotinamide only'
          : 'Supplemental sources only. Fortification may be missing';
      if (id === 'b3') limitUnit = 'mg';
    }
    if (id === 'b9') {
      const folic=componentBasis(items,id,'folic');
      componentConflict=folic.conflict;
      basis=folic.value;
      limitUnit = 'µg';
      scope =
        'Added folic acid only. DFE and supplemental methylfolate cannot be compared directly with this limit';
    }
    if(componentConflict)scope+=' · Check the edited total against the '+(id==='a'?'retinol':'folic acid')+' amount';
    // A serving divided into units and multiplied back can lose a few ULPs.
    const review = ul && basis != null && (basis>=ul||Math.abs(basis-ul)<=Number.EPSILON*8*ul);
    return {
      id,
      label,
      unit,
      food,
      sup,
      total,
      amount,
      partial:partial||!!supplement?.partial,
      foodPartial,
      supplementPartial:!!supplement?.partial,
      supplementEstimated:!!supplement?.estimated,
      supplementSources:supplement?[...supplement.sources]:[],
      dv,
      target,
      personal: ref.target[id],
      kind: ref.type(id),
      ul,
      basis,
      scope,
      limitUnit,
      ...(componentConflict?{componentConflict}:{}),
      review,
      percent: target && amount != null ? (amount / target) * 100 : null,
    };
  });
}
export const guides = {
  a: 'Supports vision and immunity. Low intake can affect night vision. Eggs, carrots and leafy greens supply different forms. Excess retinol can injure the liver.',
  c: 'Needed for collagen formation and iron absorption. Low intake can slow wound healing. Kiwi, citrus and peppers are sources.',
  d: 'Supports calcium absorption and bone health. Inadequacy can weaken bone. Fish and fortified milk supply D. Sustained excess can raise blood calcium.',
  e: 'Protects cell membranes. Deficiency can affect nerves. Nuts and seeds supply E. High supplement doses can affect bleeding.',
  k: 'Supports blood clotting and bone proteins. Low availability can impair clotting. Greens supply K1. K2 is included from your softgel. Review changes with a clinician if using warfarin.',
  b1: 'Helps use carbohydrates and maintain nerves. Deficiency can affect nerve and heart function. Pork, pulses and whole grains supply it.',
  b2: 'Helps release energy. Low intake may affect skin and mouth tissues. Dairy, almonds and eggs provide it.',
  b3: 'Supports cellular energy pathways. Deficiency affects skin and digestion. Poultry and fish are sources. NE includes available tryptophan. High supplemental doses can harm the liver.',
  b5: 'Part of coenzyme A in energy metabolism. Deficiency is rare and may cause fatigue. Present in eggs and poultry.',
  b6: 'Supports neurotransmitter production and protein metabolism. Low status can affect red blood cells. Poultry and chickpeas provide B6. Chronic excess can damage nerves.',
  b7: 'Supports enzymes that metabolize fats and carbohydrates. Low status may affect skin and hair. Eggs and nuts supply it. High supplemental biotin can interfere with lab tests.',
  b9: 'Supports DNA synthesis and red blood cell formation. Low intake can cause anaemia. Beans and greens supply folate. Review high supplemental amounts alongside B12.',
  b12: 'Maintains nerves and blood cells. Deficiency can cause anaemia or nerve injury. Fish, dairy and fortified foods supply it.',
  choline:
    'Supports cell membranes and acetylcholine production. Low intake may affect the liver. Eggs and soy are sources.',
  ca: 'Supports bone development and muscle contraction. Low long-term intake can compromise bone. Dairy and calcium-set tofu supply it.',
  mg: 'Involved in muscle, nerve and energy pathways. Low levels can impair muscle function. Nuts and legumes provide it. High supplemental amounts may cause diarrhoea.',
  potassium:
    'Helps nerve and muscle function. Low levels can cause weakness. Potatoes, beans and fruits supply it.',
  na: 'Helps fluid balance and nerve signalling. Sodium depletion can disrupt these functions. Bread and sauces supply it. High intake can raise blood pressure. The US risk-reduction level is 2,300 mg.',
  p: 'Supports bone and cellular energy. Deficiency can weaken bone. Dairy, beans and poultry supply phosphorus.',
  fe: 'Needed for oxygen transport. Low status may contribute to fatigue. Meat, beans and fortified cereals supply iron. Excess may damage organs.',
  zn: 'Supports wound healing and immunity. Low status can affect growth. Seafood and meat supply zinc. Excess can impair copper absorption.',
  se: 'Supports thyroid enzymes. Low availability can affect thyroid function. Fish and eggs supply selenium. Excess can harm nails and hair.',
  cu: 'Helps iron transport. Low status can cause anaemia. Seeds, nuts and shellfish supply copper.',
  mn: 'Supports enzymes involved in bone formation. Deficiency is rare. Whole grains and nuts are sources.',
  iodine:
    'Required for thyroid hormones. Low intake can disrupt thyroid function. Seafood and iodized salt supply iodine.',
  cr: 'Its precise physiological role remains uncertain. US guidance uses observed intake. Meat and whole grains contain chromium.',
  mo: 'Supports enzymes that process sulfur compounds. Deficiency is rare. Legumes and grains provide it.',
  protein:
    'Supports muscle repair and tissue maintenance. Inadequate intake can impair recovery. Fish, soy and dairy provide essential amino acids.',
  carbs: 'Supply fuel for exercise and help restore glycogen. Rice, fruit and oats are sources.',
  fat: 'Supplies essential fats and supports vitamin absorption. Nuts, olive oil and fish supply unsaturated fats.',
  fiber:
    'Supports normal bowel function. Low intake may contribute to constipation. Fruit, legumes and whole grains supply fibre.',
  ala: 'Essential plant omega-3 found in flax and walnuts. Conversion to EPA and DHA is limited.',
  epa: 'Long-chain omega-3 from oily fish. US guidance has no separate RDA for EPA.',
  dha: 'A component of brain and retinal membranes. Oily fish and algae are sources.',
  la: 'Essential omega-6 involved in cell membranes and skin integrity. Seeds and plant oils supply it.',
};
