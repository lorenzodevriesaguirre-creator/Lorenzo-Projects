import { requestMeal, connected, planningEstimate } from '../dist/meal-review.js';
import { nutritionSum } from '../dist/meals.js';
const el = (s) => document.querySelector(s);
const pin = el('#pin'),
  msg = el('#msg'),
  button = el('button');
pin.hidden = connected();
function render(meal) {
  const items = meal.items;
  el('section').hidden = false;
  el('h2').textContent = meal.name;
  el('#items').replaceChildren();
  function refresh() {
    const value = nutritionSum(items, 'kcal').value;
    const higher = planningEstimate(items, 'kcal')?.upper;
    const summary = el('#summary');
    const energy = document.createElement('b');
    energy.textContent = Math.round(higher ?? value) + ' kcal';
    const detail = document.createElement('small');
    detail.textContent = higher
      ? 'High estimate · usual ' + Math.round(value) + ' kcal · modelled P80 for uncertain portions'
      : 'Estimated energy';
    const macros = ['protein', 'carbs', 'fat'].map((k) => {
      const v = nutritionSum(items, k);
      return (
        k + ' ' + (v.value == null ? '—' : Math.round(v.value * 10) / 10 + ' g' + (v.partial ? '*' : ''))
      );
    });
    summary.replaceChildren(energy, detail, macros.join(' · '));
  }
  for (const item of items) {
    const label = document.createElement('label');
    label.className = 'portion';
    const text = document.createElement('span');
    text.textContent = item.name;
    const source = document.createElement('small');
    source.textContent = item.source;
    text.append(source);
    const qty = document.createElement('input');
    qty.type = 'number';
    qty.inputMode = 'decimal';
    qty.value = item.grams;
    qty.step = 'any';
    qty.min = '0.01';
    qty.oninput = () => {
      if (qty.valueAsNumber > 0 && qty.valueAsNumber <= 20000) {
        item.grams = qty.valueAsNumber;
        delete item.low;
        delete item.high;
        refresh();
      }
    };
    label.append(text, qty, 'g');
    el('#items').append(label);
  }
  el('#note').textContent = [
    meal.review.assumption,
    meal.review.question,
    meal.review.webUnavailable ? 'Live menu lookup unavailable.' : '',
    ['protein', 'carbs', 'fat'].some((k) => nutritionSum(items, k).partial) ? '* Partial data' : '',
  ]
    .filter(Boolean)
    .join(' ');
  refresh();
}
el('form').onsubmit = async (e) => {
  e.preventDefault();
  const description = el('textarea').value.trim(),
    file = el('input[type=file]').files[0];
  if (!file && !description) {
    msg.textContent = 'Describe your meal or choose a photo.';
    return;
  }
  if (!pin.hidden && !/^\d{10}$/.test(pin.value)) {
    msg.textContent = 'Enter your device code.';
    return;
  }
  button.disabled = true;
  msg.textContent = 'Analysing your meal…';
  el('section').hidden = true;
  try {
    let photo;
    if (file) {
      photo = new Image();
      photo.src = URL.createObjectURL(file);
      try {
        await photo.decode();
      } finally {
        URL.revokeObjectURL(photo.src);
      }
    }
    const meal = await requestMeal({ description, photo, pin: pin.value });
    pin.value = '';
    pin.hidden = connected();
    msg.textContent = meal.items.length ? '' : meal.review.question || 'Please give more detail.';
    if (meal.items.length) render(meal);
  } catch (error) {
    msg.textContent = error.message;
    if (error.pair) pin.hidden = false;
  } finally {
    button.disabled = false;
  }
};
