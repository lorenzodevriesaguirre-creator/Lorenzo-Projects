import {gtin,badPanel} from './label.js?v=13';
import {matches as findMatches} from './composition.js?v=17';
export {parseLabel} from './label.js?v=13';
import { food, round } from './meals.js?v=17';
import { pantry } from './pantry.js?v=7e';

import { japaneseFoods } from './japan.js';
import { japaneseItem } from './meal-review.js?v=17';

// Used only to give manual and on-device searches some portion shortcuts.
// Cloud estimates never use this parser.
const aliases = [
  ['jp18050', '(?:hamburger|hamburg) (?:steak|stake)|hamb[aā]gu|ハンバーグ(?:ステーキ)?', 150],
  ['jp18054', 'karaage|唐揚げ|からあげ', 120],
  ['jp18002', 'gyoza|餃子|ぎょうざ', 100],
  ['jp01111', 'onigiri|おにぎり', 110],
  ['jp17105', 'demi[- ]glace|デミグラスソース', 30],
  ['05062', 'raw chicken(?: breast)?|鶏むね肉|鶏胸肉', 150],
  ['05064', '(?:grilled |roasted |cooked )?chicken(?: breast)?|チキン', 150],
  ['21108', 'hamburger|burger|ハンバーガー', 180],
  ['23572', 'raw (?:beef|patty)', 100],
  ['23574', '(?:angus |beef )?patt(?:y|ies)|ハンバーグ', 100],
  ['11935', 'ketchup|ケチャップ', 15],
  ['11508', 'sweet potato(?: fries)?|さつまいも', 130],
  ['21138', '(?:french )?fries|フライドポテト', 120],
  ['20452', '(?:uncooked|raw|dry) rice|生米', 75],
  ['20453', '(?:white |cooked |sushi )?rice|ご飯|ごはん|白米|ライス', 150],
  ['15236', '(?:raw )?salmon(?: sashimi)?|刺身|サーモン|鮭', 100],
  ['15237', '(?:cooked|grilled|baked) salmon|焼き鮭', 100],
  ['01129', '(?:boiled )?eggs?|卵|たまご', 50],
  ['01211', '(?:whole )?milk|牛乳', 250],
  ['18970', '(?:flour )?tortillas?', 49],
  ['01026', 'mozzarella', 80],
  ['06931', 'marinara', 50],
  ['21420', 'coleslaw', 35],
  ['09148', 'kiwi(?:fruit)?|キウイ', 69],
  ['04053', 'olive oil', 10],
  ['09037', 'avocado|アボカド', 75],
  ['09040', 'bananas?|バナナ', 118],
  ['09050', 'blueberr(?:ies|y)', 75],
  ['11090', 'broccoli|ブロッコリー', 100],
  ['16426', 'tofu|豆腐', 100],
  ['18069', 'bread|toast|食パン', 30],
  ['20115', 'soba|そば', 180],
  ['01009', 'cheddar', 30],
  ['09003', 'apples?|りんご', 150],
  ['11446', 'nori|seaweed|海苔', 3],
  ['11529', 'tomato(?:es)?|トマト', 100],
  ['12061', 'almonds?|アーモンド', 28],
  ['14278', 'green tea|緑茶', 200],
  ['15121', 'canned tuna|ツナ缶', 85],
  ['20038', 'oats|oatmeal', 40],
  ['20121', 'pasta|spaghetti', 180],
  ['21224', 'pizza|ピザ', 120],
  ['04025', 'mayo(?:nnaise)?|マヨネーズ', 15],
  ['11365', 'boiled potatoes?', 150],
  ['13439', 'steak|ステーキ', 150],
  ['16098', 'peanut butter', 16],
  ['16123', 'soy sauce|醤油', 10],
  ['18096', 'chocolate cake', 90],
  ['18293', 'pancakes?', 75],
  ['19095', 'ice cream|アイスクリーム', 80],
  ['14209', 'coffee|コーヒー', 200],
  ['01256', '(?:greek )?yo(?:g|gh)urt|ヨーグルト', 150],
];
export function describe(text) {
  const input = text.normalize('NFKC').toLowerCase().replaceAll('_', ' ');
  const pattern = new RegExp('(?:^|[^a-z])(' + aliases.map((x) => x[1]).join('|') + ')(?![a-z])', 'gu');
  const hits = [...input.matchAll(pattern)];
  let used = 0;
  return hits
    .map((hit, i) => {
      const title = hit[1],
        index = hit.index + hit[0].length - title.length;
      const [code, , portion] = aliases.find((x) => new RegExp('^(' + x[1] + ')$').test(title));
      const before = input
        .slice(used, index)
        .match(
          /(\d+(?:\.\d+)?)\s*(kg|grams?|g|ml|oz|個|枚|本)?\s*(?:of |extra |large |medium |small )?$/,
        );
      const end = index + title.length;
      const after = input
        .slice(end, hits[i + 1]?.index)
        .match(/^\s*\(?(\d+(?:\.\d+)?)\s*(kg|grams?|g|ml|oz|個|枚|本)/);
      const qty = before || after;
      used = end + (!before && after ? after[0].length : 0);
      const unit = qty?.[2],
        milk = code === '01211';
      const factor =
        unit === 'kg' ? 1000 : unit === 'oz' ? 28.3495 : !unit || '個枚本'.includes(unit) ? portion : 1;
      const amount = qty ? Number(qty[1]) * factor : portion;
      const ml = milk && (unit === 'ml' || !unit);
      const raw = code === '05064' && /^\s*\(?raw\b/i.test(input.slice(end));
      if (japaneseFoods[code])
        return { ...japaneseItem(code, amount), note: qty ? 'Check portion' : 'Example portion' };
      const item = food(
        raw ? '05062' : code,
        ml ? (amount * 244) / 240 : amount,
        title[0].toUpperCase() + title.slice(1),
      );
      if (milk) Object.assign(item, { milk: true, ...(ml ? { ml: amount } : {}) });
      item.note = code === '11508' ? 'Baked estimate · oil may vary'
        : code === '23574' ? 'Cooked beef estimate'
        : qty && factor !== portion ? 'Written amount' : 'Estimated portion';
      return item;
    })
    .filter((x) => x.grams > 0 && x.grams <= 20000);
}
let catalog;
export async function search(text) {
  const query = text.trim().toLowerCase();
  if (!query) return [];
  catalog ||= { ...pantry, ...(await import('./foods.js?v=7e')).default };
  const words = query.split(/\s+/);
  const matches = Object.entries(catalog).filter(
    ([code, [name]]) => code === query || words.every((w) => name.toLowerCase().includes(w)),
  );
  const rank = ([code, [name]]) => (name.toLowerCase().startsWith(words[0]) ? 0 : 500) + name.length;
  const local = Object.entries(japaneseFoods)
    .filter(
      ([code, row]) =>
        code === query ||
        row.native.includes(query) ||
        words.every((word) => row.name.toLowerCase().includes(word)),
    )
    .map(([code]) => japaneseItem(code, 100));
  const ranked=await findMatches(query,20);
  return ranked.concat(local,
    matches
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 40)
      .map(([code, row]) => food(code, 100, null, row)),
  ).filter((x,i,a)=>a.findIndex(y=>y.code===x.code)===i)
    .sort((a,b)=>priority(a)-priority(b));
  function priority(x){
    const name=x.name.toLowerCase();
    if(query===name || x.code===query)return -2;
    const different=/\b(meatless|substitute|imitation|fat only|skin only|rendered|shortening|babyfood|infant formula)\b/;
    if((different.test(name)||/^fat, /.test(name))&&!different.test(query)&&!query.includes("fat"))return 2;
    return 0;
  }
}

const labels = [
  'apple_pie',
  'baby_back_ribs',
  'baklava',
  'beef_carpaccio',
  'beef_tartare',
  'beet_salad',
  'beignets',
  'bibimbap',
  'bread_pudding',
  'breakfast_burrito',
  'bruschetta',
  'caesar_salad',
  'cannoli',
  'caprese_salad',
  'carrot_cake',
  'ceviche',
  'cheesecake',
  'cheese_plate',
  'chicken_curry',
  'chicken_quesadilla',
  'chicken_wings',
  'chocolate_cake',
  'chocolate_mousse',
  'churros',
  'clam_chowder',
  'club_sandwich',
  'crab_cakes',
  'creme_brulee',
  'croque_madame',
  'cup_cakes',
  'deviled_eggs',
  'donuts',
  'dumplings',
  'edamame',
  'eggs_benedict',
  'escargots',
  'falafel',
  'filet_mignon',
  'fish_and_chips',
  'foie_gras',
  'french_fries',
  'french_onion_soup',
  'french_toast',
  'fried_calamari',
  'fried_rice',
  'frozen_yogurt',
  'garlic_bread',
  'gnocchi',
  'greek_salad',
  'grilled_cheese_sandwich',
  'grilled_salmon',
  'guacamole',
  'gyoza',
  'hamburger',
  'hot_and_sour_soup',
  'hot_dog',
  'huevos_rancheros',
  'hummus',
  'ice_cream',
  'lasagna',
  'lobster_bisque',
  'lobster_roll_sandwich',
  'macaroni_and_cheese',
  'macarons',
  'miso_soup',
  'mussels',
  'nachos',
  'omelette',
  'onion_rings',
  'oysters',
  'pad_thai',
  'paella',
  'pancakes',
  'panna_cotta',
  'peking_duck',
  'pho',
  'pizza',
  'pork_chop',
  'poutine',
  'prime_rib',
  'pulled_pork_sandwich',
  'ramen',
  'ravioli',
  'red_velvet_cake',
  'risotto',
  'samosa',
  'sashimi',
  'scallops',
  'seaweed_salad',
  'shrimp_and_grits',
  'spaghetti_bolognese',
  'spaghetti_carbonara',
  'spring_rolls',
  'steak',
  'strawberry_shortcake',
  'sushi',
  'tacos',
  'takoyaki',
  'tiramisu',
  'tuna_tartare',
  'waffles',
];
let session;
async function start() {
  const ort = await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
  const model = new URL('./dish.onnx', import.meta.url);
  const response = await fetch(model, { cache: 'force-cache' });
  if (!response.ok) throw Error('Model unavailable');
  return {
    ort,
    net: await ort.InferenceSession.create(await response.arrayBuffer(), {
      executionProviders: ['wasm'],
    }),
  };
}
export async function imageFile(file) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(img.src);
  }
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}
export function thumb(canvas) {
  const small = document.createElement('canvas');
  small.width = small.height = 144;
  const side = Math.min(canvas.width, canvas.height);
  small
    .getContext('2d')
    .drawImage(
      canvas,
      (canvas.width - side) / 2,
      (canvas.height - side) / 2,
      side,
      side,
      0,
      0,
      144,
      144,
    );
  return small.toDataURL('image/jpeg', 0.72);
}
export async function classify(canvas) {
  session ||= start().catch((e) => {
    session = null;
    throw e;
  });
  const { ort, net } = await session;
  const input = document.createElement('canvas');
  input.width = input.height = 224;
  const ctx = input.getContext('2d');
  const side = Math.min(canvas.width, canvas.height) * 0.9;
  ctx.drawImage(
    canvas,
    (canvas.width - side) / 2,
    (canvas.height - side) / 2,
    side,
    side,
    0,
    0,
    224,
    224,
  );
  const data = ctx.getImageData(0, 0, 224, 224).data;
  const tensor = new Float32Array(224 * 224 * 3);
  for (let c = 0; c < 3; c++)
    for (let i = 0; i < 224 * 224; i++)
      tensor[c * 224 * 224 + i] =
        (data[i * 4 + c] / 255 - [0.485, 0.456, 0.406][c]) / [0.229, 0.224, 0.225][c];
  const out = await net.run({
    [net.inputNames[0]]: new ort.Tensor('float32', tensor, [1, 3, 224, 224]),
  });
  const scores = Array.from(out[net.outputNames[0]].data);
  return scores
    .map((score, i) => ({ score, name: labels[i].replaceAll('_', ' ') }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.name);
}
function script(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://cdn.jsdelivr.net/npm/' + src;
    tag.onload = resolve;
    tag.onerror = reject;
    document.head.append(tag);
  });
}
export async function barcode(canvas) {
  if (window.BarcodeDetector) {
    const [hit] = await new BarcodeDetector().detect(canvas).catch(() => []);
    if (hit?.rawValue) return hit.rawValue;
  }
  if (!window.ZXing) await script('@zxing/library@0.21.3/umd/index.min.js');
  const img = new Image();
  img.src = canvas.toDataURL();
  await img.decode();
  return (await new ZXing.BrowserMultiFormatReader().decodeFromImageElement(img)).getText();
}
export async function readLabel(canvas, lang) {
  if (!window.Tesseract) await script('tesseract.js@6.0.1/dist/tesseract.min.js');
  const worker = await Tesseract.createWorker(lang);
  try {
    return (await worker.recognize(canvas)).data.text;
  } finally {
    await worker.terminate();
  }
}
let last = 0;
export async function product(code,signal) {
  code=gtin(code);
  if (!/^(\d{8}|\d{12,14})$/.test(code)) throw Error('Enter a valid product number.');
  if (Date.now() - last < 1500) throw Error('Wait a moment before looking up another code.');
  last = Date.now();
  const r = await fetch(
    'https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=product_name,nutriments,brands,ingredients_text,categories',
    { signal: signal||AbortSignal.timeout(12000) },
  );
  if (r.status === 429) throw Error('Lookup limit reached. Use the label or a saved food.');
  if (!r.ok) throw Error('Product unavailable. Use the label or enter values.');
  const p = (await r.json()).product;
  if (!p?.nutriments) throw Error('No label data. Enter the values on the pack.');
  const values = {};
  for (const [id, name] of Object.entries({
    kcal: 'energy-kcal',
    protein: 'proteins',
    fat: 'fat',
    carbs: 'carbohydrates',
    fiber: 'fiber',
    sugar: 'sugars',
    added: 'added-sugars',
    sat: 'saturated-fat',
    mono: 'monounsaturated-fat',
    poly: 'polyunsaturated-fat',
    trans: 'trans-fat',
    na: 'sodium',
    ca: 'calcium',
    mg: 'magnesium',
    fe: 'iron',
    potassium: 'potassium',
    p: 'phosphorus',
    zn: 'zinc',
    c: 'vitamin-c',
    d: 'vitamin-d',
    b12: 'vitamin-b12',
    b6: 'vitamin-b6',
    se: 'selenium',
    iodine: 'iodine',
    cholesterol:'cholesterol', caffeine:'caffeine', cu:'copper', mn:'manganese', b1:'vitamin-b1',
    b2:'vitamin-b2', b3:'vitamin-pp', b5:'pantothenic-acid', b7:'biotin', e:'vitamin-e',
    k:'vitamin-k', cr:'chromium',mo:'molybdenum',choline:'choline',epa:'eicosapentaenoic-acid',dha:'docosahexaenoic-acid',
  })) {
    const v = p.nutriments[name + '_100g'];
    if (Number.isFinite(v) && v>=0)
      values[id] =
        v *
        (['d','b12','se','iodine','b7','k','cr','mo'].includes(id)
          ? 1e6
          : ['na', 'ca', 'mg', 'fe', 'potassium', 'p', 'zn','c','b6','cholesterol','caffeine','cu','mn','b1','b2','b3','b5','e','choline','epa','dha'].includes(id)
            ? 1000
            : 1);
  }
  const kj=p.nutriments['energy-kj_100g']??p.nutriments.energy_100g,salt=p.nutriments.salt_100g;
  if(values.kcal==null&&Number.isFinite(kj))values.kcal=kj/4.184;
  if(values.na==null&&Number.isFinite(salt))values.na=salt*1000/2.54;
  if(badPanel(values))throw Error('Product data has conflicting units. Check the label.');
  if (!Object.keys(values).length) throw Error('No compatible data. Check the label.');
  return {
    barcode: code,
    name: p.product_name || code,
    ingredients: [p.brands,p.categories,p.ingredients_text].filter(Boolean).join(" ").slice(0,800),
    values,
    grams: 100,
    source: 'Open Food Facts · ' + code + ' · ODbL',
    note: 'Check serving and 100 g basis against package',
  };
}

// Reuse one bilingual OCR worker, one original at a time. A failed optical
// pass must leave the visual model and the other package photos available.
export async function readPanels(images,signal){
  const texts=images.map(()=>'');
  if(!images.some(c=>Math.max(c.width,c.height)>240))return texts;
  let w,ended=false;
  function finish(){ended=true;if(w){w.terminate().catch(()=>{});w=null}}
  signal?.addEventListener('abort',finish,{once:true});
  let timer;
  async function run(){
    if(!window.Tesseract)await script('tesseract.js@6.0.1/dist/tesseract.min.js');
    if(ended)return;
    w=await Tesseract.createWorker('jpn+eng');
    if(ended)return finish();
    for(const [i,c] of images.entries()){
      if(ended)break;
      if(Math.max(c.width,c.height)<=240)continue;
      try{
        let src=c;
        if(Math.max(c.width,c.height)<1000){
          src=document.createElement('canvas');
          src.width=c.width*2;src.height=c.height*2;
          src.getContext('2d').drawImage(c,0,0,src.width,src.height);
        }
        texts[i]=(await w.recognize(src)).data.text.slice(0,4000);
        if(window.BarcodeDetector){
          const codes=await new BarcodeDetector({formats:['ean_13','upc_a','ean_8']}).detect(c);
          if(codes.length===1)texts[i]='GTIN '+gtin(codes[0].rawValue)+'\n'+texts[i];
        }
      }catch{}
    }
  }
  try{await Promise.race([run(),new Promise(resolve=>timer=setTimeout(resolve,10000+images.length*4500))])}
  catch{}finally{clearTimeout(timer);signal?.removeEventListener('abort',finish);finish()}
  return texts;
}
