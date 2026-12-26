import {officialPackage} from './package-match.js?v=21u';
import {officialDrink} from './evidence.js?v=21u';
import {gtin,badPanel,panelInfo,qualifiedFields} from './label.js?v=21u';
import {matches as findMatches} from './composition.js?v=21u';
export {parseLabel} from './label.js?v=21u';
import { food, round } from './meals.js?v=21n';
import { pantry } from './pantry.js?v=7e';

import { japaneseFoods } from './japan.js';
import { japaneseItem } from './meal-review.js?v=21u';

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
    import('./world.js?v=21n').catch(()=>null),import('./norway.js?v=18').catch(()=>null)
  ]);
  const {exactFood}=await import('./composition.js?v=21u');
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
// A checksum alone is not evidence of bars. Require a matching read on a
// second, separated line. Sweep a bounded sample from edge to edge so
// codes away from the middle have a chance. No image upload or PNG copy.
function confirmedRetail(canvas,hints){
 const {BinaryBitmap,HybridBinarizer,HTMLCanvasElementLuminanceSource,MultiFormatOneDReader,BarcodeFormat:F}=ZXing;
 const pixels=new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(canvas)));
 const reader=new MultiFormatOneDReader(hints);
 const h=canvas.height;
 const found=new Map(),confirmed=new Set();
 let bits;
 const distance=Math.max(2,Math.round(h/450));
 const row=y=>{
   if(y<0||y>=h)return;
   try{bits=pixels.getBlackRow(y,bits)}catch{return}
   for(let pass=0;pass<2;pass++){
     if(pass)bits.reverse();
     try{
       const hit=reader.decodeRow(y,bits,hints);
       if(hit.getBarcodeFormat()===F.ITF&&!/^\d{14}$/.test(hit.getText()))continue;
       const code=gtin(hit.getText());
       if(!found.has(code))found.set(code,y);
       else if(Math.abs(found.get(code)-y)>=distance)confirmed.add(code);
       return code;
     }catch{}
   }
 };
 for(let i=1;i<40;i++){
   const y=Math.floor(h*i/40);
   const code=row(y);
   if(code&&!confirmed.has(code)){
     row(y+distance);
     if(!confirmed.has(code))row(y-distance);
   }
 }
 if(confirmed.size!==1)throw Error('Scan one retail code up close.');
 return [...confirmed][0];
}
async function fallbackCode(canvas){
  if(!window.ZXing)await script('@zxing/library@0.21.3/umd/index.min.js');
  const {BarcodeFormat:F,DecodeHintType:H}=ZXing;
  const hints=new Map([[H.POSSIBLE_FORMATS,[F.EAN_13,F.UPC_A,F.EAN_8,F.ITF]]]);
  if(canvas.getContext&&ZXing.MultiFormatOneDReader&&ZXing.HTMLCanvasElementLuminanceSource)
    return confirmedRetail(canvas,hints);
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
// Preserve a complete reading, including its qualifiers. A second OCR pass
// may lose a decimal, µ prefix or inequality. Do not promote it to a fact.
const hasBound=t=>/(?:[<>≤≥~≈]\s*[\d.]|\b(?:under|below|above|over|min(?:imum)?|max(?:imum)?|at least|at most|less than|more than|up to)\s*[:.]?\s*\d|\d\s*(?:[μµmu]?g|kcal|kj)?\s*(?:未満|以上|以下|(?:min(?:imum)?|max(?:imum)?)\b|or less|or more|[~–-]\s*\d|to\s*\d))/iu.test(t);
// A damaged unit can hide a conflicting digit from the normal parser.
// Veto only. Never complete the fragment or transfer a value between scans.
function vetoTruncated(other,selected,unsafe){
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[ \t]+/g,' ');
  const text=normalize(other.text);
  if(!/\d *(?:m|mc|μ|u)\s*$/mu.test(text))return;
  const fragments=new Map();
  const row=/^[^\p{L}\d\n]{0,5}([\p{L}][\p{L} \d.]{0,32}?) *:? *(\d+(?:[.,]\d+)?) *(?:m|mc|μ|u) *$/u;
  for(const line of text.split(/\r?\n/u)){
    const match=line.match(row);
    if(!match)continue;
    const name=match[1].trim();
    if(!fragments.has(name))fragments.set(name,new Set());
    fragments.get(name).add(Number(match[2].replace(',','.')));
  }
  if(!fragments.size)return;
  for(const line of selected.text.split(/\r?\n/u)){
    const match=normalize(line).match(/^[^\p{L}\d\n]{0,5}([\p{L}][\p{L} \d.]{0,32}?) *:? *(\d+(?:[.,]\d+)?) *(?:mg|mcg|μg|ug)\b/u);
    if(!match)continue;
    const votes=fragments.get(match[1].trim());
    if(!votes||votes.size===1&&votes.has(Number(match[2].replace(',','.'))))continue;
    for(const key of Object.keys(panelInfo(line).values)){
      if(selected.info.values[key]!=null)unsafe.add(key);
    }
  }
}
// Tesseract can split a weighed serving between its count and its noun.
// Restore only the whitespace in a single otherwise intact reading. The
// other pass must independently repeat the count, noun and metric digits.
function restoreHeading(main,other){
 const a=main.info,b=other.info;
 if(a.column||a.ambiguous||a.grams.length||a.ml.length||a.issues.length||
    b.column||b.ambiguous||b.grams.length||b.ml.length||b.issues.length||
    !(a.values.kcal>0)||Object.keys(a.values).length<4)return;
 const line=/^([ \t]*serving size *:? *((?:about )?[1-9]\d?))[ \t]*(?:\r?\n[ \t]*){1,2}((chips|crisps|pretzels|crackers|cookies|slices?|bars?|biscuits|pieces) *\( *(\d+(?:[.,]\d+)?) *g *\))[ \t]*$/imu;
 const hit=main.text.match(line);
 if(!hit)return;
 const risk=/\b(?:each|per (?:piece|item|chip|crisp|pretzel|cracker|cookie|bar|slice|biscuit)|prepared|reconstituted|per *100|net (?:weight|wt)|per pack(?:age)?)\b/iu;
 if([main,other].some(x=>x.text.match(/\bserving size\b/giu)?.length!==1||
    risk.test(x.text)||/\bea\b/iu.test(x.text.slice(x.text.search(/\bserving size\b/iu)))||
    !/\bamount\s+per\s+serving\b/iu.test(x.text)))return;
 const echo=other.text.match(/\bserving size *:? *((?:about )?[1-9]\d?)\s+([a-z]+) *\( *(\d+(?:[.,]\d+)?) *g? *\)/iu);
 const grams=Number(hit[5].replace(',','.'));
 if(!echo||echo[1].toLowerCase()!==hit[2].toLowerCase()||echo[2].toLowerCase()!==hit[4].toLowerCase()||
    Number(echo[3].replace(',','.'))!==grams)return;
 const text=main.text.replace(line,'$1 $3'),check=panelInfo(text);
 if(check.ambiguous||check.column||check.issues.length||check.grams.length!==1||check.grams[0]!==grams||
    check.ml.length||check.conflicts?.length||check.containerFields?.length||
    Object.keys(a.values).length!==Object.keys(check.values).length||
    Object.entries(a.values).some(([k,v])=>check.values[k]!==v))return;
 return text;
}
function agreedReading(a,b,disputed){
  const aligned=!!(a.info.column||b.info.column);
  const blocked=r=>[...qualifiedFields(r.text)].filter(k=>!r.info.column||r.info.values[k]==null);
  const limits=new Set([...blocked(a),...blocked(b),...(a.info.conflicts||[]),...(b.info.conflicts||[])]);
  const lost=scan=>[...limits].filter(k=>scan.info.values[k]!=null);
  let better=aligned&&!!a.info.column!==!!b.info.column?(a.info.column?a:b):b.score>a.score?b:a;
  let other=better===a?b:a;
  // Prefer the pass preserving a bound, but still compare the other
  // fields before trusting it. It can also contain a displaced decimal.
  if(!aligned&&lost(better).length&&!lost(other).length&&other.score)[better,other]=[other,better];
  // Compare the two per-column readings only after basis checks. Keep
  // independent fields from one pass, never synthesize a new nutrition panel.
  const unsafe=new Set(lost(better));
  for(const [key,value] of Object.entries(better.info.values)){
    const alt=other.info.values[key];
    if(alt!=null&&Math.abs(value-alt)>1e-6)unsafe.add(key);
  }
  vetoTruncated(other,better,unsafe);
  if(!unsafe.size)return restoreHeading(better,other)||better.text;
  // Retain only the affected names for the manual editor. A later database
  // match must not reintroduce a disputed amount. Explicit edits still win.
  if(Array.isArray(disputed))disputed.push(...unsafe);
  // Editing one line can silently change which column is selected.
  // Require a fresh crop if the checks on an aligned table disagree.
  if(aligned)return 'OCR readings differ. Check the original label.';
  // Drop whole conflicting lines. If a split row still parses differently,
  // force review of the photo instead of moving numbers between rows.
  const conflict=t=>Object.keys(panelInfo(t).values).some(k=>unsafe.has(k));
  const lines=better.text.split('\n');
  const kept=lines.filter(line=>!/\d/.test(line)||!conflict(line)).join('\n');
  const warning='OCR readings differ. Check the original label.';
  const parsed=panelInfo(kept);
  if(Object.keys(parsed.values).some(k=>unsafe.has(k)||parsed.values[k]!==better.info.values[k]))return warning;
  return warning+'\n'+kept;
}
function estimateAxis(c) {
 const canvas=document.createElement('canvas');
 const f=Math.min(1,400/Math.max(c.width,c.height));
 const w=canvas.width=Math.round(c.width*f),h=canvas.height=Math.round(c.height*f);
 const d=canvas.getContext('2d',{willReadFrequently:true});
 d.drawImage(c,0,0,w,h);
 const data=d.getImageData(0,0,w,h).data;
 const points=[],hist=new Uint32Array(256),grays=new Uint8Array(w*h);
 for(let i=0;i<grays.length;i++){
  const l=(data[i*4]*54+data[i*4+1]*183+data[i*4+2]*19)>>8;
  grays[i]=l;hist[l]++;
 }
 const pct=p=>{let n=0;for(let i=0;i<256;i++)if((n+=hist[i])>=p*w*h)return i;return 255};
 const dark=pct(.5)<95;
 const low=pct(.03),high=pct(.97),cut=(low+high)/2;
 if(high-low<80)return;
 for(let i=0;i<grays.length;i++){
   if(dark?grays[i]>cut:grays[i]<cut)points.push(i%w,(i/w)|0);
 }
 if(points.length<w*h*.03||points.length>w*h*.58)return;
 const strength=deg=>{
   const rad=deg*Math.PI/180,s=Math.sin(rad),co=Math.cos(rad);
   const hist=new Uint16Array(2*(w+h)+4);
   for(let i=0;i<points.length;i+=2)hist[Math.round(points[i]*s+points[i+1]*co)+w+h]++;
   let value=0;
   for(const n of hist)value+=n*n;
   return value;
 };
 let best=0,deg=0;
 for(const axis of [0,90])for(let offset=-7;offset<=7;offset++){
   const score=strength(axis+offset);
   if(score>best){best=score;deg=axis+offset}
 }
 // Skip texture and ordinary food photos that lack distinct lines.
 if(best<1.35*(points.length/2)**2/(deg>45?w:h))return;
 // A dark package front or logo can be a single solid rectangle. A
 // nutrient table has several distinct text bands along its reading axis.
 const rad=deg*Math.PI/180,sin=Math.sin(rad),cos=Math.cos(rad);
 const rows=new Uint16Array(2*(w+h)+4);
 for(let i=0;i<points.length;i+=2)rows[Math.round(points[i]*sin+points[i+1]*cos)+w+h]++;
 let bands=0,ink=false;
 for(const count of rows){
   const present=count>=Math.max(3,(deg>45?h:w)*.03);
   if(present&&!ink)bands++;
   ink=present;
 }
 if(bands<3)return;
 return {deg,dark,low,high};
}
function orient(c,{deg,dark,low,high},flip){
 const out=document.createElement('canvas');
 const a=(deg+(flip?180:0))*Math.PI/180,x=Math.abs(Math.cos(a)),y=Math.abs(Math.sin(a));
 out.width=Math.round(x*c.width+y*c.height);out.height=Math.round(x*c.height+y*c.width);
 const ctx=out.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle=dark?'black':'white';ctx.fillRect(0,0,out.width,out.height);
 ctx.translate(out.width/2,out.height/2);ctx.rotate(a);ctx.drawImage(c,-c.width/2,-c.height/2);
 const image=ctx.getImageData(0,0,out.width,out.height),d=image.data;
 for(let i=0;i<d.length;i+=4){
  const y=(54*d[i]+183*d[i+1]+19*d[i+2])/256;
  d[i]=d[i+1]=d[i+2]=255*(dark?high-y:y-low)/(high-low);
 }
 ctx.putImageData(image,0,0);
 return out;
}
// A ruled nutrition table can be read as many small disconnected blocks.
// Find thin lines crossing most of the panel using only a small luminance
// sample. Never modify the source photo or remove short strokes.
function ruledCopy(source){
 const w=source.width,h=source.height;
 if(!source.getContext||w*h>2150000||Math.min(w,h)<180)return;
 const probe=document.createElement('canvas');
 const scale=Math.min(1,390/Math.max(w,h));
 const W=probe.width=Math.round(w*scale),H=probe.height=Math.round(h*scale);
 const small=probe.getContext('2d',{willReadFrequently:true});
 small.drawImage(source,0,0,W,H);
 const rgba=small.getImageData(0,0,W,H).data;
 const y=new Uint8Array(W*H),lum=new Uint32Array(256);
 for(let i=0;i<y.length;i++){
  const p=4*i;
  y[i]=(rgba[p]*54+rgba[p+1]*183+rgba[p+2]*19)>>8;
  lum[y[i]]++;
 }
 const pct=p=>{let t=0;for(let n=0;n<256;n++)if((t+=lum[n])>=y.length*p)return n;return 255};
 const low=pct(.04),high=pct(.96),mid=pct(.5),diff=high-low;
 if(diff<80)return;
 const invert=high-mid>mid-low;
 const threshold=low+diff*(invert?.47:.53);
 const X=[],Y=[];
 for(let r=0,i=0;r<H;r++)for(let c=0;c<W;c++,i++)
   if(invert?y[i]>threshold:y[i]<threshold){X.push(c);Y.push(r)}
 const ink=X.length/y.length;
 if(ink<.035||ink>.42)return;
 function detect(x,y,width,height){
   const candidates=[];
   const pad=Math.ceil(width*.11)+4;
   const hist=new Uint16Array(height+2*pad);
   const gates=new Uint16Array(hist.length);
   for(let j=-10;j<=10;j++){
     const slope=j*.01;
     hist.fill(0);gates.fill(0);
     for(let k=0;k<y.length;k++){
       const i=Math.round(y[k]-slope*x[k])+pad;
       hist[i]++;gates[i]|=1<<(x[k]*12/width);
     }
     for(let a=1;a<hist.length-1;a++){
       const n=hist[a];
       if(n<width*.61||n<hist[a-1]||n<hist[a+1]||gates[a]!==4095)continue;
       let start=a,end=a;
       while(hist[start-1]>width*.48)start--;
       while(hist[end+1]>width*.48)end++;
       if(end-start>Math.max(3,height*.014))continue;
       candidates.push({slope,center:(start+end)/2-pad,half:(end-start+1)/2+.45,n});
     }
   }
   const lines=[];
   for(const l of candidates.sort((a,b)=>b.n-a.n)){
     if(lines.some(m=>Math.abs(m.center-l.center+(m.slope-l.slope)*width/2)<Math.max(4,height*.018)))continue;
     lines.push(l);
   }
   return lines;
 }
 const lines=detect(X,Y,W,H),cols=detect(Y,X,H,W);
 if(lines.length<6||!cols.length||cols.length>3)return;
 const out=document.createElement('canvas');out.width=w;out.height=h;
 const ctx=out.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(source,0,0);
 const im=ctx.getImageData(0,0,w,h),d=im.data;
 for(let i=0;i<d.length;i+=4){
   const v=(54*d[i]+183*d[i+1]+19*d[i+2])>>8;
   d[i]=d[i+1]=d[i+2]=255*(invert?high-v:v-low)/diff;
 }
 ctx.putImageData(im,0,0);
 {
   ctx.strokeStyle='white';
   for(const col of [false,true])for(const {slope,center,half} of (col?cols:lines)){
     ctx.beginPath();ctx.lineWidth=2*half/scale;
     const start=(center+.5)/scale;
     ctx.moveTo(col?start:0,col?0:start);
     if(col)ctx.lineTo(start+slope*h,h);else ctx.lineTo(w,start+slope*w);
     ctx.stroke();
   }
 }
 const compact=scanSize(out,1,720);
 if(compact!==out)out.width=out.height=1;
 return compact;
}
// A tightly framed table can lose every row but energy. Only try one
// compact pass when the original supplies a single serving and calories.
// A conflict, missing core value or implausible sum leaves it untouched.
async function recoverRuled(worker,c,base,allowed){
 const source=scanSize(c,2,1440);
 let compact;
 try{
   compact=ruledCopy(source);
   if(!compact||!allowed())return;
   if(worker.setParameters)await worker.setParameters({tessedit_pageseg_mode:'6'});
   if(!allowed())return;
   const {data}=await worker.recognize(compact);
   const text=data.text.slice(0,6000);
   if(!allowed()||hasBound(text)||qualifiedFields(text).size)return;
   const info=panelInfo(text),v=info.values;
   if(info.ambiguous||info.column||info.issues.length||info.conflicts?.length||
      info.grams.length+info.ml.length!==1||info.grams[0]!==base.grams[0]||info.ml[0]!==base.ml[0]||
      !Object.entries(base.values).every(([k,n])=>v[k]===n)||
      !['kcal','protein','carbs','fat'].every(k=>Number.isFinite(v[k])))return;
   if(Math.abs(4*v.protein+4*v.carbs+9*v.fat-v.kcal)>Math.max(5,.15*v.kcal))return;
   return text;
 }finally{
   if(compact)compact.width=compact.height=1;
   if(source!==c)source.width=source.height=1;
 }
}
// Reuse the existing worker, and only after every original view has
// had a chance. An alternative reading must stand on its own and agree
// with every value recognized on the original canvas.
async function recoverOrientation(worker,canvas,text,allowed){
 if(!allowed()||!canvas?.getContext||Math.max(canvas.width,canvas.height)>1800||
    Math.min(canvas.width,canvas.height)<250||hasBound(text)||text.includes('OCR readings differ.'))return;
 const base=panelInfo(text);
 if(base.ambiguous||base.conflicts?.length||qualifiedFields(text).size)return;
 if(base.grams.length+base.ml.length===1&&base.values.kcal>0&&Object.keys(base.values).length<=2&&
    !base.issues.length&&!base.column&&Math.min(canvas.width,canvas.height)>=540&&
    /nutri[tz]|valor[ei] (?:energetico|nutritivo)|栄養成分|nährwert/iu.test(text))
   return recoverRuled(worker,canvas,base,allowed);
 if(base.grams.length||base.ml.length||Object.keys(base.values).length>1||
    base.issues.some(v=>/column|serving|unit/i.test(v)))return;
 const axis=estimateAxis(canvas);
 if(!axis)return;
 const sideways=axis.deg>45;
 if(!sideways&&!axis.dark)return;
 const viable=[];
 for(const flip of sideways?[false,true]:[true]){
  if(!allowed())break;
  const rotated=orient(canvas,axis,flip);
  let read;
  try{read=await scanText(worker,rotated,allowed,true)}finally{rotated.width=rotated.height=1}
  const info=panelInfo(read);
  if(info.ambiguous||info.issues.length||info.grams.length+info.ml.length!==1||
      !(info.values.kcal>0)||Object.keys(info.values).length<5||
      ['protein','fat','carbs'].filter(k=>info.values[k]!=null).length<2||
      !Object.entries(base.values).every(([key,n])=>info.values[key]===n))continue;
  viable.push(read);
 }
 return viable.length===1?viable[0]:undefined;
}
// An isolated split gram amount is never a number on its own.
// Re-read this same canvas at a different scale, using the existing
// second-pass budget. Accept only a complete, independent printed row.
function splitMacro(r){
 const p=r.info;
 if(p.column||p.ambiguous||p.issues.length||p.grams.length+p.ml.length!==1||
   !(p.values.kcal>0)||!/\bnutrition facts\b/i.test(r.text))return;
 const matches=[...r.text.matchAll(/^[ \t]*(total (?:fat|carbohydrates?)|protein)[ \t]+(\d)[ \t]+(\d) *g[ \t]*$/gim)];
 if(matches.length!==1)return;
 const [row,name,a,b]=matches[0];
 const key=/fat/i.test(name)?'fat':/^protein/i.test(name)?'protein':'carbs';
 if(p.values[key]!=null||qualifiedFields(r.text).has(key)||
    ['fat','protein','carbs'].filter(k=>p.values[k]!=null).length!==2)return;
 return {row,name,key,a,b};
}
function completeMacro(first,second,part){
 const a=first.info,b=second.info;
 if(!part||b.column||b.ambiguous||b.issues.length||a.grams[0]!==b.grams[0]||a.ml[0]!==b.ml[0])return;
 const {row,name,key,a:left,b:right}=part;
 const line=second.text.split('\n').filter(s=>s.trim().toLowerCase()===name.toLowerCase()+' '+left+right+'g');
 const limits=[...qualifiedFields(first.text)].sort(),other=[...qualifiedFields(second.text)].sort();
 if(line.length!==1||limits.join()!==other.join()||!(b.values[key]>0)||
    ['kcal','protein','carbs','fat'].some(k=>k!==key&&a.values[k]!==b.values[k])||
    Object.entries(a.values).some(([k,v])=>b.values[k]!=null&&b.values[k]!==v))return;
 const text=first.text.replace(row,()=>line[0]),check=panelInfo(text);
 const v=check.values;
 if(check.ambiguous||check.issues.length||v[key]!==b.values[key]||
    Object.keys(v).length!==Object.keys(a.values).length+1||
    Object.entries(a.values).some(([k,n])=>v[k]!==n)||
    Math.abs(v.kcal-(v.fat*9+v.carbs*4+v.protein*4))>Math.max(5,.12*v.kcal))return;
 return text;
}
async function scanText(worker,c,secondPass,automatic=false,disputed) {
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
  const split=automatic&&splitMacro(first);
  if(!automatic&&dual(first)||first.score>=18&&!split||!secondPass())return first.text;
  // Never combine digits from two passes.
  try{
    const next=await read(split?11:6,automatic?scanSize(c,2,1440):first.info.ambiguous?enlarged:scanSize(c,2));
    // Preserve a column warning even if another pass missed its header.
    if(dual(next))return next.text;
    if(dual(first))return first.text;
    const basis=r=>[...r.info.grams.map(x=>x+'g'),...r.info.ml.map(x=>x+'ml')][0];
    if(basis(first)&&basis(next)&&basis(first)!==basis(next))return first.text+'\nPer '+basis(next);
    if(split){
      const confirmed=completeMacro(first,next,split);
      if(confirmed)return confirmed;
      if(next.info.values[split.key]!=null)return 'OCR readings differ. Check the original label.';
    }
    if(automatic&&!first.score&&!next.score){
      // Use the strongest text reading, including front-facing brand names.
      // Never join noisy numbers or product codes across separate OCR passes.
      const quality=r=>Math.min(12,r.words.size)+r.confidence/15;
      return quality(next)>quality(first)?next.text:first.text;
    }
    return agreedReading(first,next,disputed);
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
export function readLabel(canvas,lang,signal,disputed){
  return withReader(lang==='jpn'?'jpn+eng':'eng',signal,28000,(worker,active)=>scanText(worker,canvas,active,false,disputed));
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
  const values = {}, n=p.nutriments, unquantified=[];
  // Bounds are evidence, even when a second normalized field contains
  // the same threshold without its original qualifier.
  const qualified=field=>!['','='].includes(String(n[field+'_modifier']??'').trim());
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
    const field=[name,...(aliases[id]||[])].find(k=>Number.isFinite(n[k+'_100g'])||qualified(k));
    if(!field)continue;
    if(qualified(field)){unquantified.push(id);continue}
    const v=n[field+'_100g'];
    if (Number.isFinite(v) && v>=0)
      values[id] =
        v *
        (['d','b12','se','iodine','b7','k','cr','mo'].includes(id)
          ? 1e6
          : ['na', 'ca', 'mg', 'fe', 'potassium', 'p', 'zn','c','b6','cholesterol','caffeine','cu','mn','b1','b2','b3','b5','e','choline','epa','dha'].includes(id)
            ? 1000
            : 1);
  }
  const kj=n['energy-kj_100g']??n.energy_100g,salt=n.salt_100g;
  if(values.kcal==null&&!unquantified.includes('kcal')){
    if(qualified('energy-kj')||qualified('energy'))unquantified.push('kcal');
    else if(Number.isFinite(kj)&&kj>=0)values.kcal=kj/4.184;
  }
  if(values.na==null&&!unquantified.includes('na')){
    if(qualified('salt'))unquantified.push('na');
    else if(Number.isFinite(salt)&&salt>=0)values.na=salt*1000/2.5;
  }
  if(badPanel(values))throw Error('Product data has conflicting units. Check the label.');
  if(!Object.keys(values).length)throw Error('No compatible data. Check the label.');
  // A household serving can be expressed in ml even when the food is
  // sold and tabulated by mass. Explicit product units outrank serving hints.
  const hasVolume=x=>/(?:^|\d|\s)(?:ml|cl|dl|l|fl\.?\s*oz)\b/i.test(String(x??''));
  const hasMass=x=>/(?:^|\d|\s)(?:kg|g|grams?)\b/i.test(String(x??''));
  const pack=[p.product_quantity_unit,p.quantity];
  const volume=hasVolume(p.nutrition_data_per)||pack.some(hasVolume)||
    (!pack.some(hasMass)&&!hasMass(p.nutrition_data_per)&&[p.serving_quantity_unit,p.serving_size].some(hasVolume));
  const norm=x=>typeof x==='string'?x.trim().slice(0,120):'';
  return {
    barcode:code,name:norm(p.product_name)||norm(p.product_name_ja)||norm(p.product_name_en)||code,
    ingredients:[p.brands,p.categories,p.ingredients_text].filter(v=>typeof v==='string').join(' ').slice(0,800),
    values,...(unquantified.length?{unquantified}:{}),grams:100,...(volume?{basisUnit:'ml',ml:100}:{}),fetchedAt:Date.now(),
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
      // A hard stop still terminates the worker. Reserve time for
      // completion and avoid inspecting barcode-only or unrelated views.
      const allowed=()=>active()&&ready()&&deadline-Date.now()>2200;
      for(const [i,c] of images.entries()){
        if(!allowed())break;
        if(codes[i]||/\b(?:menu|receipt|subtotal|gtin|lot no)\b|レシート|メニュー/iu.test(texts[i]))continue;
        try{
          const recovered=await recoverOrientation(worker,c,texts[i],allowed);
          if(recovered&&active())texts[i]=recovered;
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
