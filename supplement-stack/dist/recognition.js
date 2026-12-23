import {officialPackage} from './package-match.js?v=18';
import {officialDrink} from './evidence.js?v=18';
import {gtin,badPanel,panelInfo} from './label.js?v=18';
import {matches as findMatches} from './composition.js?v=18';
export {parseLabel} from './label.js?v=18';
import { food, round } from './meals.js?v=18';
import { pantry } from './pantry.js?v=7e';

import { japaneseFoods } from './japan.js';
import { japaneseItem } from './meal-review.js?v=18c';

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
  const query = text.normalize('NFKC').trim().toLowerCase();
  if (!query) return [];
  catalog ||= { ...pantry, ...(await import('./foods.js?v=7e')).default };
  const words = query.split(/\s+/);
  const matches = Object.entries(catalog).filter(
    ([code, [name]]) => code === query || words.every((w) => name.toLowerCase().includes(w)),
  );
  const rank = ([code, [name]]) => (name.toLowerCase().startsWith(words[0]) ? 0 : 500) + name.length;
  const [catalogues,norway]=await Promise.all([
    import('./world.js?v=18').catch(()=>null),import('./norway.js?v=18').catch(()=>null)
  ]);
  const {exactFood}=await import('./composition.js?v=18');
  const regional=[...catalogues?.worldSearch(query,24)??[],...norway?.norwaySearch(query,16)??[]];
  const exact=await exactFood(query);
  const library=await findMatches(query,20);
  const unique=new Map();
  for(const found of [exact,...regional,...library,...matches
        .sort((a,b)=>rank(a)-rank(b)).slice(0,40).map(([code,row])=>food(code,100,null,row))]){
    if(!found||unique.has(found.code)) continue;
    unique.set(found.code,catalogues?.worldFood(found.code)??found);
  }
  const weights=new Map([...unique.values()].map(x=>[x.code,priority(x)]));
  return [...unique.values()].sort((a,b)=>weights.get(a.code)-weights.get(b.code)).slice(0,48);
  function priority(x){
    if(x.code===exact?.code)return -100;
    const name=x.name.toLowerCase();
    if(query===name || x.code===query)return -80;
    const different=/\b(meatless|substitute|imitation|fat only|skin only|rendered|shortening|babyfood|infant formula|roe|powder|lard|flavou?red|ice cream|candy|chips|juice)\b/;
    const penalty=((different.test(name)||/^fat, |, (?:skin|liver|heart|neck|cartilage|feet|giblets|leaves|cream|paste)(?:,|$)/.test(name))&&!different.test(query)&&!/(?:fat|skin|liver|heart|neck|cartilage|feet|giblets|leaves|cream|paste)/.test(query))?40:0;
    const native=x.native?.normalize('NFKC').replace(/\s+/gu,'')||'';
    if(native.includes(query.replace(/\s+/gu,'')))return -20+native.length/100;
    const begins=name.startsWith(query+',')||name.startsWith(query+' ');
    const whole=words.every(w=>(' '+name.replace(/[^\p{L}\p{N}]+/gu,' ')+' ').includes(' '+w+' '));
    const basic=/\b(?:nfs|raw|plain|fresh)\b/.test(name);
    return penalty+(begins?0:whole?4:8)+(basic?-2:0)+Math.min(name.length/100,1);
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
export async function imageFile(file){
  if(!file?.size||file.type&&!file.type.startsWith('image/')||file.type==='image/svg+xml')throw Error('Choose a readable image.');
  let img,url;
  try{
    if(typeof createImageBitmap==='function'){
      try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}
    }
    if(!img){
      img=new Image();
      url=URL.createObjectURL(file);
      img.src=url;
      await img.decode();
    }
    if(!img.width||!img.height)throw Error('Empty image.');
    const canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height));
    canvas.width=Math.max(1,Math.round(img.width*scale));
    canvas.height=Math.max(1,Math.round(img.height*scale));
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas;
  }catch{throw Error('Could not read this photo. Try a JPEG or PNG.')}
  finally{img?.close?.();if(url)URL.revokeObjectURL(url)}
}
export function thumb(canvas){
  const small=document.createElement('canvas');
  small.width=small.height=144;
  const ctx=small.getContext('2d'),scale=144/Math.max(canvas.width,canvas.height);
  const w=scale*canvas.width,h=scale*canvas.height;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,144,144);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(canvas,(144-w)/2,(144-h)/2,w,h);
  return small.toDataURL('image/jpeg',.78);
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
const libraries=new Map();
function script(src) {
  if(libraries.has(src))return libraries.get(src);
  const pending=new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='https://cdn.jsdelivr.net/npm/'+src;
    const timer=setTimeout(()=>fail(),12000);
    const fail=()=>{clearTimeout(timer);tag.remove();reject(Error('Scanner unavailable. Enter the code or label instead.'))};
    tag.onload=()=>{clearTimeout(timer);resolve()};
    tag.onerror=fail;
    document.head.append(tag);
  });
  libraries.set(src,pending);
  pending.catch(()=>libraries.delete(src));
  return pending;
}
const retail=['ean_13','upc_a','ean_8','itf'];
async function nativeCode(canvas){
  if(!window.BarcodeDetector)return;
  let hits;
  try{
    const support=BarcodeDetector.getSupportedFormats?await BarcodeDetector.getSupportedFormats():retail;
    const formats=retail.filter(k=>support.includes(k));
    if(!formats.length)return;
    hits=await new BarcodeDetector({formats}).detect(canvas);
  }catch{return}
  const codes=new Set();
  for(const hit of hits){
    if(hit.format&&!retail.includes(hit.format))continue;
    if(hit.format==='itf'&&!/^\d{14}$/.test(hit.rawValue))continue;
    try{codes.add(gtin(hit.rawValue))}catch{}
  }
  if(codes.size>1)throw Error('Several barcodes found. Scan one package at a time.');
  return [...codes][0];
}
async function fallbackCode(canvas){
  if(!window.ZXing)await script('@zxing/library@0.21.3/umd/index.min.js');
  const {BarcodeFormat:F,DecodeHintType:H}=ZXing;
  const hints=new Map([[H.POSSIBLE_FORMATS,[F.EAN_13,F.UPC_A,F.EAN_8,F.ITF]]]);
  const img=new Image();
  img.src=canvas.toDataURL();
  await img.decode();
  const hit=await new ZXing.BrowserMultiFormatReader(hints).decodeFromImageElement(img);
  if(hit.getBarcodeFormat()===F.ITF&&!/^\d{14}$/.test(hit.getText()))throw Error('Not a retail code.');
  return gtin(hit.getText());
}
export async function barcode(canvas){
  const native=await nativeCode(canvas);
  if(native)return native;
  try{return await fallbackCode(canvas)}
  catch{throw Error('No clear retail barcode. Try a closer photo or type the number.')}
}
function scanSize(c,multiplier,limit=2000){
  const max=Math.max(c.width,c.height);
  const factor=Math.min(multiplier,limit/max);
  if(factor===1||factor<1&&(!c.getContext||limit===2000))return c;
  const target=document.createElement('canvas');
  target.width=Math.round(c.width*factor);target.height=Math.round(c.height*factor);
  const ctx=target.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(c,0,0,target.width,target.height);
  return target;
}
async function scanText(worker,c,secondPass,automatic=false) {
  async function read(psm,source){
    if(worker.setParameters)await worker.setParameters({tessedit_pageseg_mode:String(psm)});
    const {text:output,confidence}= (await worker.recognize(source)).data;
    const raw=output.slice(0,6000);
    // Only the isolated capital letter preceding an explicit mass unit.
    const text=raw.replace(/\bO(?=(?:m?g|mcg)\b)/g,'0').replace(/(serving size)[ \t]*\n+[ \t]*(?=\d)/gi,'$1 ');
    const info=panelInfo(text);
    const score=Object.keys(info.values).length+(info.grams.length+info.ml.length===1?5:0);
    const words=new Set(text.normalize('NFKC').toLowerCase().match(/[a-zà-ž]{4,}|[ぁ-ヿ一-龯]{3,}/gu)||[]);
    return {text,score,info,confidence:confidence??0,words};
  }
  const enlarged=scanSize(c,3,automatic?1200:2000);
  const first=await read(11,enlarged);
  const dual=r=>r.info.issues.some(x=>x.includes('single nutrition column'));
  if(!automatic&&dual(first)||first.score>=18||!secondPass())return first.text;
  // Keep a single complete reading. Never combine digits from two passes.
  try{
    const next=await read(6,automatic?scanSize(c,2,1440):first.info.ambiguous?enlarged:scanSize(c,2));
    // Preserve a column warning even if another pass missed its header.
    if(first.info.column)return first.text;
    if(next.info.column)return next.text;
    if(dual(next))return next.text;
    if(dual(first))return first.text;
    const basis=r=>[...r.info.grams.map(x=>x+'g'),...r.info.ml.map(x=>x+'ml')][0];
    if(basis(first)&&basis(next)&&basis(first)!==basis(next))return first.text+'\nPer '+basis(next);
    if(automatic&&!first.score&&!next.score){
      // Use the strongest text reading, including front-facing brand names.
      // Never join noisy numbers or product codes across separate OCR passes.
      const quality=r=>Math.min(12,r.words.size)+r.confidence/15;
      return quality(next)>quality(first)?next.text:first.text;
    }
    return next.score>first.score?next.text:first.text;
  }catch{return first.text}
}
export async function withReader(lang,signal,ms,job){
  if(signal?.aborted)throw signal.reason??Error('Scan cancelled.');
  let worker,stopped=false,timer,rejectStop;
  const end=()=>{stopped=true;if(worker){void worker.terminate().catch(()=>{});worker=null}};
  const stop=new Promise((_,reject)=>{rejectStop=reject;timer=setTimeout(()=>reject(Error('Scan timed out. Try a clearer photo or paste the panel.')),ms)});
  const abort=()=>rejectStop(signal.reason??Error('Scan cancelled.'));
  signal?.addEventListener('abort',abort,{once:true});
  async function start(){
    if(!window.Tesseract)await script('tesseract.js@6.0.1/dist/tesseract.min.js');
    if(stopped)return;
    worker=await Tesseract.createWorker(lang);
    if(stopped)return end();
    return job(worker,()=>!stopped);
  }
  try{return await Promise.race([start(),stop])}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);end()}
}
export function readLabel(canvas,lang,signal){
  return withReader(lang==='jpn'?'jpn+eng':'eng',signal,28000,(worker,active)=>scanText(worker,canvas,active));
}
// A lookup may inform several photos. Keep a small private in-memory cache,
// independent of the saved food library. Never cache a failure or aborted result.
const lookupPending=new Map(), productCache=new Map(), requested=[];
let blockedUntil=0;
export async function product(raw,signal){
  const code=gtin(raw);
  if(signal?.aborted)throw signal.reason??Error('Lookup cancelled.');
  const verified=officialDrink(code)??officialPackage(code);
  if(verified)return verified;
  const now=Date.now(),saved=productCache.get(code);
  if(saved&&now>=saved.fetchedAt&&now-saved.fetchedAt<900000)return structuredClone(saved);
  if(!signal&&lookupPending.has(code))return structuredClone(await lookupPending.get(code));
  while(requested.length&&now-requested[0]>=60000)requested.shift();
  if(now<blockedUntil||requested.length>=15||now-requested.at(-1)<1500)
    throw Error('Wait a moment before looking up another code.');
  requested.push(now);
  const request=lookup(code,signal);
  if(!signal)lookupPending.set(code,request);
  try{
    const result=await request;
    signal?.throwIfAborted();
    if(productCache.size>=48)productCache.delete(productCache.keys().next().value);
    productCache.set(code,structuredClone(result));
    return result;
  }finally{if(!signal)lookupPending.delete(code)}
}
async function lookup(code,signal){
  const fields='code,product_name,product_name_ja,product_name_en,nutriments,brands,ingredients_text,categories,product_quantity_unit,serving_quantity_unit,nutrition_data_per,quantity,serving_size';
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  const abort=()=>controller.abort(signal.reason);
  signal?.addEventListener('abort',abort,{once:true});
  try{
    const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields='+fields,{
      signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
    });
    if(r.status===429){blockedUntil=Date.now()+60000;throw Error('Lookup limit reached. Use the label or a saved food.')}
    if(!r.ok)throw Error('Product unavailable. Use the label or enter values.');
    const data=await r.json().catch(()=>null);
    if(!data?.product?.nutriments||data.status===0)throw Error('No label data. Enter the values on the pack.');
    const p=data.product;
    const returned=[p.code,data.code].filter(Boolean);
    if(!returned.length||returned.some(n=>String(n).padStart(14,'0')!==code.padStart(14,'0')))throw Error('Product code mismatch. Check the label.');
    return catalogProduct(code,p);
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
function catalogProduct(code,p){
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
    his:'histidine',ile:'isoleucine',leu:'leucine',lys:'lysine',met:'methionine',phe:'phenylalanine',
    thr:'threonine',trp:'tryptophan',val:'valine',ala:'alpha-linolenic-acid',la:'linoleic-acid',
    se: 'selenium',
    iodine: 'iodine',
    cholesterol:'cholesterol', caffeine:'caffeine', cu:'copper', mn:'manganese', b1:'vitamin-b1',
    b2:'vitamin-b2', b3:'vitamin-pp', b5:'pantothenic-acid', b7:'biotin', e:'vitamin-e',
    k:'vitamin-k', cr:'chromium',mo:'molybdenum',choline:'choline',epa:'eicosapentaenoic-acid',dha:'docosahexaenoic-acid',
  })) {
    const aliases={b3:['vitamin-b3','niacin'],b5:['vitamin-b5'],b7:['vitamin-b7']};
    const field=[name,...(aliases[id]||[])].find(k=>Number.isFinite(p.nutriments[k+'_100g']));
    if(!field||/[<>≤≥-]/.test(p.nutriments[field+'_modifier']||''))continue;
    const v=p.nutriments[field+'_100g'];
    if (Number.isFinite(v) && v>=0)
      values[id] =
        v *
        (['d','b12','se','iodine','b7','k','cr','mo'].includes(id)
          ? 1e6
          : ['na', 'ca', 'mg', 'fe', 'potassium', 'p', 'zn','c','b6','cholesterol','caffeine','cu','mn','b1','b2','b3','b5','e','choline','epa','dha'].includes(id)
            ? 1000
            : 1);
  }
  const n=p.nutriments;
  const kj=n['energy-kj_100g']??n.energy_100g,salt=n.salt_100g;
  if(values.kcal==null&&Number.isFinite(kj)&&kj>=0&&!n['energy-kj_modifier'])values.kcal=kj/4.184;
  if(values.na==null&&Number.isFinite(salt)&&salt>=0&&!n.salt_modifier)values.na=salt*1000/2.5;
  if(badPanel(values))throw Error('Product data has conflicting units. Check the label.');
  if(!Object.keys(values).length)throw Error('No compatible data. Check the label.');
  const volume=[p.product_quantity_unit,p.serving_quantity_unit,p.nutrition_data_per,p.quantity,p.serving_size]
    .some(x=>/(?:^|\d|\s)(?:ml|cl|dl|l|fl\.? oz)\b/i.test(String(x??'')));
  const norm=x=>typeof x==='string'?x.trim().slice(0,120):'';
  return {
    barcode:code,name:norm(p.product_name)||norm(p.product_name_ja)||norm(p.product_name_en)||code,
    ingredients:[p.brands,p.categories,p.ingredients_text].filter(v=>typeof v==='string').join(' ').slice(0,800),
    values,grams:100,...(volume?{basisUnit:'ml',ml:100}:{}),fetchedAt:Date.now(),
    source:'Open Food Facts · '+code+' · ODbL',url:'https://world.openfoodfacts.org/product/'+code,
    note:'Check serving and 100 '+(volume?'ml':'g')+' basis against package',
  };
}

// The retail decoder runs independently so a failed language download cannot
// discard a barcode. Results always use the original photo positions.
export async function readPanels(images,signal){
  const texts=images.map(()=>''),codes=images.map(()=>'');
  if(signal?.aborted||!images.length)return texts;
  const deadline=Date.now()+10000+images.length*4200;
  const ready=()=>!signal?.aborted&&Date.now()<deadline;
  const optical=images.some(c=>Math.max(c.width,c.height)>240)?
    withReader('eng+jpn',signal,deadline-Date.now(),async(worker,active)=>{
      for(const [i,c] of images.entries()){
        if(!active()||!ready())break;
        if(Math.max(c.width,c.height)<=240)continue;
        try{
          const text=await scanText(worker,c,()=>active()&&ready()&&deadline-Date.now()>1500*(images.length-i),true);
          if(active())texts[i]=text;
        }catch{}
      }
    }).catch(()=>{}):Promise.resolve();
  const retailJob=(async()=>{
    for(const [i,c] of images.entries()){
      if(!ready())break;
      if(Math.max(c.width,c.height)<=120)continue;
      // A thumbnail rarely contains enough pixels for a decoder download.
      // Keep native detection available without requesting external code.
      const nativeOnly=Math.max(c.width,c.height)<=240||globalThis.navigator?.onLine===false;
      try{codes[i]=(await (nativeOnly?nativeCode(c):barcode(c)))||''}catch{}
    }
  })();
  let timer,stop;
  const limit=new Promise(resolve=>{stop=resolve;timer=setTimeout(resolve,Math.max(0,deadline-Date.now()))});
  signal?.addEventListener('abort',stop,{once:true});
  try{await Promise.race([Promise.all([optical,retailJob]),limit])}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
  return texts.map((text,i)=>codes[i]?'GTIN '+codes[i]+'\n'+text:text);
}
