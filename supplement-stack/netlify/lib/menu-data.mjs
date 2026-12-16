// Per-serving menu data, separate from the per-100 g composition tables.
// Volks Japan lunch PDF (16 Sep 2026). Rice and bar items are separate.
const lunch = 'https://www.volks-steak.jp/pdf/allergy_vk_lunch.pdf';
const volks = {
  'Hamburg lunch with demi-glace and garnish': [701, 23.3, 59.4, 23.8],
  'Hamburg main with demi-glace only': [642, 21.6, 57, 15.3],
  'Double cheese hamburg lunch': [708, 23.8, 58.4, 26.1],
  'Oroshi hamburg lunch': [628, 23, 51.6, 24.2],
  'Ginger teriyaki hamburg lunch': [733, 23.5, 56.7, 38.5],
  'Negi shio hamburg lunch': [710, 23.5, 59.7, 26.3],
  'Diced fillet steak lunch': [292, 27.4, 13.8, 15.4],
  'Chicken steak lunch with onion sauce': [394, 46.6, 17.6, 13.5],
  'Volks chicken steak lunch with gravy': [418, 47.7, 20.4, 14],
  'Negi shio chicken steak lunch': [452, 47.3, 23, 16.9],
  'Italian chicken steak lunch': [580, 50.1, 38.9, 10],
  'Hamburg and fried oyster lunch': [904, 27.2, 73.8, 38.3],
  'Hamburg and tatsuta chicken lunch': [844, 39.4, 62.7, 36],
  'Hamburg and half chicken lunch': [905, 45.3, 71, 26],
  'Hamburg and cut steak lunch': [838, 40.9, 66.3, 26],
  'Hamburg and beef saute lunch': [904, 35.7, 74.3, 29.3],
  'Bacon and fried egg hamburg lunch': [1089, 35.7, 96.4, 23.9],
  'Sirloin 150 g and hamburg lunch': [1054, 52.2, 84.7, 27.8],
};
export function menuFor(input) {
  const context = [input.description, input.previous, input.correction].join(' ');
  if (!/\bvolks\b|フォルクス/i.test(context)) return null;
  return {
    url: lunch,
    items: volks,
    instructions:
      'Volks Japan official lunch data (Sep 2026). Only use for a matching lunch plate in Japan. Includes garnish unless main only. Rice, bread, drinks, soup and salad bar are separate. For exact matches set reference to the lunch name below and put portions eaten in servings. Only use a fraction for partial portions. For substitutions, a different market or a different item, search or estimate instead.',
  };
}
export function menuServing(menu, part) {
  if (!menu || !Object.hasOwn(menu.items, part.reference)) return null;
  const servings = part.servings ?? 1;
  if (!Number.isFinite(servings) || servings <= 0 || servings > 20) throw Error('Invalid portion');
  const [kcal, protein, fat, carbs] = menu.items[part.reference];
  return {
    reference: 'menu',
    name: 'Volks · ' + part.reference,
    grams: part.grams,
    servings,
    values: {
      kcal: kcal * servings,
      protein: protein * servings,
      fat: fat * servings,
      carbs: carbs * servings,
    },
    portion: 'Volks Japan · Sep 2026',
    url: menu.url,
  };
}
