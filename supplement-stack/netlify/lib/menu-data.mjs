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
// McDonald's Japan nutrition table, December 2026. Last field is the product page id.
// https://www.mcdonalds.co.jp/quality/allergy_Nutrition/nutrient/
const japanMcDonalds = {
  'Ebi Filet-O': [389, 11.4, 16.8, 48.7, '1035'],
  'Teriyaki Chicken Filet-O': [488, 17.7, 23.1, 53.2, '1510'],
  'Teriyaki McBurger': [485, 14.2, 31.3, 37.4, '1070'],
  'Egg Cheeseburger': [390, 22.4, 19.1, 31.1, '7070'],
  'Egg McMuffin': [310, 18.6, 13.6, 27.2, '1410'],
  'Sausage Egg McMuffin': [477, 22.0, 30.6, 27.3, '4040'],
  'Sausage McMuffin': [397, 15.5, 25.1, 27.1, '4030'],
  'Double Cheeseburger': [460, 26.4, 25.2, 31.8, '1360'],
  Cheeseburger: [310, 15.9, 13.6, 31.0, '1020'],
  Hamburger: [259, 13.0, 9.6, 30.3, '1010'],
  'Big Mac': [525, 26.1, 28.1, 41.9, '1210'],
  'Filet-O-Fish': [338, 15.1, 14.2, 37.4, '1110'],
  'Bacon Lettuce Burger': [385, 17.6, 21.6, 30.5, '1045'],
  McChicken: [386, 13.5, 19.6, 39.5, '1250'],
  McPork: [409, 14.8, 23.8, 34.2, '1270'],
  'Bai Big Mac (double patties)': [723, 41.3, 43.3, 41.9, '4550'],
  'Samurai Mac Roasted Soy Sauce Double Beef': [633, 38.0, 37.2, 37.2, '1220'],
  'Ketchup packet': [23, 0.4, 0.1, 5.5, '3010'],
  'Side Salad': [10, 0.5, 0.1, 2.3, '2200'],
  'Soft Twist': [148, 3.9, 3.8, 24.6, '8611'],
  '15 pc Chicken McNuggets': [786, 46.0, 47.8, 43.2, '9030'],
  '5 pc Chicken McNuggets': [262, 15.3, 15.9, 14.4, '1610'],
  'Hash Brown': [157, 1.4, 10.2, 14.8, '5010'],
  'BBQ Sauce': [33, 0.2, 0.2, 7.6, '1611'],
  'Hot Apple Pie': [211, 2.1, 10.9, 26.2, '2110'],
  'Mustard Sauce': [42, 0.4, 2.2, 5.2, '1612'],
  'Large fries': [517, 7.0, 25.2, 66.0, '2050'],
  'Medium fries': [410, 5.5, 20.0, 52.4, '2020'],
  'Small fries': [225, 3.0, 11.0, 28.7, '2010'],
  'McFlurry Oreo Cookie': [235, 5.8, 6.8, 37.9, '8614'],
};

export function menuFor(input) {
  const context = [input.description, input.previous, input.correction].join(' ');
  // Supply the model with the local menu only when the market is specified.
  // It still needs to identify each exact item, size, substitutions and fractions.
  if (
    /McDonald|McD\b|Big Mac|マクドナルド|ビッグマック/i.test(context) &&
    /\b(Japan|Japanese|Tokyo|Kyoto|Osaka|Yokohama|Sapporo|Shibuya|Shinjuku)\b|日本|マクドナルド|ビッグマック/i.test(
      context,
    )
  ) {
    return {
      brand: 'McDonald’s Japan',
      items: japanMcDonalds,
      instructions:
        'McDonald’s Japan standard products. Use exact keys for unmodified Japanese items only. Match serving size. Sides and drinks are separate. Put portions eaten in servings. Use one half serving for half an item. Do not apply Japanese values to a different country.',
    };
  }
  if (!/\bvolks\b|フォルクス/i.test(context)) return null;
  return {
    brand: 'Volks Japan',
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
  const [kcal, protein, fat, carbs, product] = menu.items[part.reference];
  return {
    reference: 'menu',
    name: part.reference,
    grams: part.grams,
    servings,
    values: {
      kcal: kcal * servings,
      protein: protein * servings,
      fat: fat * servings,
      carbs: carbs * servings,
    },
    portion: menu.brand,
    url: product ? 'https://www.mcdonalds.co.jp/products/' + product + '/' : menu.url,
  };
}
