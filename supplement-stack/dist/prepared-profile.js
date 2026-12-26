// Last resort for a named, cooked dish on an existing per-100 g AI estimate.
// National composites describe similar meals, never a particular kitchen.
// Codes identify the *whole* recipe, not the pasta, tortilla or filling alone.
import {exactFood,fill} from './composition.js?v=21u';
import {badPanel} from './label.js?v=21u';

const rows=[
 ['ch1664','lasagna alla bolognese|lasagne alla bolognese|lasagna bolognese|lasagne bolognese|bolognese lasagna|bolognese lasagne|lasagna al ragù|lasagne al ragù|lasagne al ragù bolognese|lasagna al ragù bolognese|lasagna with meat sauce|lasagne with meat sauce|lasagnes à la bolognaise|lasaña a la boloñesa|lasagne mit hackfleisch|ラザニア ボロネーゼ|ボロネーゼラザニア|ミートソースのラザニア|ミートソースラザニア'],
 ['ch1666','lasagne alle verdure|lasagna alle verdure|vegetable lasagne|vegetable lasagna|lasagnes aux légumes|lasaña de verduras|野菜のラザニア'],
 ['ch1644','cannelloni di carne|cannelloni ripieni di carne|cannelloni alla carne|meat cannelloni|meat filled cannelloni|cannelloni with meat filling|cannellonis à la viande|canelones de carne'],
 ['ch1646','cannelloni ricotta e spinaci|cannelloni spinaci e ricotta|cannelloni con ricotta e spinaci|spinach and ricotta cannelloni|ricotta and spinach cannelloni|cannelloni with ricotta and spinach|cannellonis ricotta épinards|canelones de espinacas y ricota'],
 ['uk19628','spaghetti alla bolognese|spaghetti al ragù alla bolognese|spaghetti bolognaise|spaghettis à la bolognaise|espaguetis a la boloñesa|スパゲッティボロネーゼ|ボロネーゼスパゲッティ|スパゲティボロネーゼ'],
 ['no03463','pasta alla bolognese|tagliatelle alla bolognese|rigatoni alla bolognese|penne alla bolognese|pâtes à la bolognaise|pasta a la boloñesa|ボロネーゼパスタ'],
 ['no10226','pâtes à la carbonara|espaguetis a la carbonara|pasta a la carbonara|カルボナーラ|スパゲティカルボナーラ|スパゲッティカルボナーラ'],
 ['2708830','spaghetti al pomodoro|spaghetti con salsa di pomodoro|penne al pomodoro|pasta al pomodoro|spaghetti with tomato sauce|pasta with tomato sauce|spaghettis à la sauce tomate|espaguetis con salsa de tomate|トマトソースパスタ|トマトソースのスパゲッティ'],
 ['2708768','ravioli al formaggio con salsa di pomodoro|ravioli di formaggio al pomodoro|cheese ravioli in tomato sauce|cheese ravioli with tomato sauce|cheese ravioli with marinara sauce|raviolis au fromage et à la tomate'],
 ['2708774','ravioli ricotta e spinaci al pomodoro|spinach and cheese ravioli with tomato sauce|spinach and ricotta ravioli in tomato sauce'],
 ['2708785','tortellini di carne al pomodoro|meat tortellini with tomato sauce|meat tortellini in tomato sauce'],
 ['2708787','tortellini al formaggio con salsa di pomodoro|cheese tortellini with tomato sauce|cheese tortellini in tomato sauce'],
 ['2708791','tortellini al formaggio con panna|cheese tortellini in cream sauce|cheese tortellini with cream sauce'],
 ['2708811','macaroni and cheese|mac and cheese|macaroni cheese|macaroni au fromage|macarrones con queso|マカロニチーズ|マカロニアンドチーズ'],
 ['2706417','veal parmigiana|veal parmesan|vitello alla parmigiana'],
 ['2706442','chicken parmigiana|chicken parmesan|pollo alla parmigiana|pollo a la parmesana|poulet parmigiana'],
 ['2706970','ham wrap|ham sandwich wrap|wrap au jambon|wrap al prosciutto cotto|ハムのラップサンド|ハムラップサンド'],
 ['2706987','wrap de pavo|wrap di tacchino|wrap à la dinde|ターキーラップサンド'],
 ['2707038','tuna salad wrap|tuna salad sandwich wrap|wrap with tuna salad|wrap de ensalada de atún|ツナサラダラップサンド'],
 ['2706992','wrap di insalata di pollo|wrap de ensalada de pollo|チキンサラダラップサンド'],
 ['2707017','grilled chicken fillet wrap|grilled chicken fillet sandwich wrap|wrap con filetto di pollo grigliato|wrap de filete de pollo a la parrilla'],
 ['2707016','fried chicken fillet wrap|fried chicken fillet sandwich wrap|wrap con filetto di pollo fritto'],
 ['2709136','vegetable wrap|vegetable sandwich wrap|mixed vegetable wrap|wrap alle verdure|wrap de verduras|wrap aux légumes|野菜ラップサンド'],
 ['2708548','bean and cheese burrito|cheese and bean burrito|burrito de frijoles y queso|burrito con fagioli e formaggio'],
 ['2708549','bean rice and cheese burrito|bean and rice burrito with cheese|burrito de frijoles arroz y queso'],
 ['2708538','beef bean rice and cheese burrito|beef burrito with beans rice and cheese|beef burrito with rice beans and cheese|burrito de res con frijoles arroz y queso'],
 ['2708546','chicken bean rice and cheese burrito|chicken burrito with beans rice and cheese|chicken burrito with rice beans and cheese|burrito de pollo con frijoles arroz y queso'],
 ['2707345','egg and bacon burrito|bacon and egg burrito|burrito de huevo con tocino'],
 ['2707344','egg and sausage burrito|sausage and egg burrito|burrito de huevo con salchicha'],
 ['2706438','chicken curry with rice|chicken curry and rice|chicken curry rice|pollo al curry con riso|curry de poulet avec riz|pollo al curry con arroz|チキンカレーライス'],
 ['2706382','beef stroganoff|beef stroganov|manzo alla stroganoff|bœuf stroganoff|ビーフストロガノフ'],
 ['2706486','beef stroganoff with noodles|beef stroganoff and noodles|beef stroganoff over noodles'],
 ['2706711','seafood paella|paella with seafood|paella de marisco|paella de mariscos|paella ai frutti di mare|paella aux fruits de mer|シーフードパエリア'],
 ['no03250','meat moussaka|moussaka with minced meat|moussaka con carne macinata|moussaka à la viande hachée'],
 ['ch1665','ratatouille|ratatouille provençale|ラタトゥイユ']
];
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replaceAll('œ','oe')
 .normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')
 .replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const lookup=new Map();
for(const [id,names] of rows)for(const alias of names.split('|'))lookup.set(normalize(alias),id);
const macros=['kcal','protein','fat','carbs'];
// Avoid transferring seasoning, fortification, selenium/iodine variation or
// zeros. No water, fats, amino acids or macro values are inferred here.
const fields=['a','b1','b2','b3','b5','b6','b12','c','e','k','choline','ca','mg','potassium','p','fe','zn','cu','mn'];
const panels=['typed','printed','scanned','manual','confirmedKeys','published','traces','upperBounds','unquantified','conflicts'];
const qualifiers=/\b(?:without|except|not|no|less|unsure|unknown|maybe|possibly|or|hold|add|added|extra|more|minus|substitute|substituted|instead|custom|modified|side|topping|topped|vegan|vegetarian|plant based|meatless|gluten|dairy free|low fat|sugar free|keto|light|lean|fortified|raw|uncooked|dry|dried|powder|instant|mix|dehydrated|frozen|canned|packaged|label|barcode|unprepared|premade|processed|protein enriched|low carb|lightened|lactose free|dairyfree|eggless|customized|remove|removed|unidentified|imitation|mock|senza|tranne|aggiunta|aggiunto|sostituito|modificata|crudo|cruda|surgelat[aoei]|vegan[aoei]|vegetarian[aoei]|sin|menos|sans|sauf|ajout|vegetalien|vegetarien|ohne|statt)\b|抜き|除く|なし|無し|追加|不使用|植物性|豆腐|冷凍|生麺|増量|大盛|少なめ|ヴィーガン|ベジタリアン/u;
const quantity=/\b(?:twice|two|three|four|half|halves|double|quarter|shared|split|remaining|leftover|uneaten|meta|mezzo|mezza|due|tre|doppia|doble|mitad|moitie|demi|portion conflict|portion mismatch)\b|半分|半量|残した|分けた|[二三四五2-9](?:人前|皿|個)/u;

function eligible(item){
 if(item?.providerEstimate!==true||!item.values||!Number.isFinite(item.grams)||item.grams<=0||
    item.grams>20000||item.code||item.match||item.restaurant||item.barcode||item.noAutoMatch||
    item.checkProduct||item.productCheck||item.brand||item.ingredients||item.noEstimate||item.ml!=null||item.servings!=null||item.basisUnit||
    item.url||item.basisReviewed||item.portionConflict||item.modified||item.published?.length||
    item.estimated!=null&&!Array.isArray(item.estimated)||
    item.source&&!/^AI estimate\b/i.test(item.source))return false;
 if(item.low!=null&&(!Number.isFinite(item.low)||item.low<=0||item.low>item.grams)||
    item.high!=null&&(!Number.isFinite(item.high)||item.high<item.grams||item.high>20000))return false;
 for(const key of panels){
  const mark=item[key];
  if(mark===true||typeof mark==='string'&&mark||mark&&macros.some(k=>Array.isArray(mark)?mark.includes(k):Object.hasOwn(mark,k)))return false;
 }
 const v=item.values;
 if(!macros.every(k=>Number.isFinite(v[k])&&v[k]>0)||badPanel(v))return false;
 return Math.abs(4*(v.protein+v.carbs)+9*v.fat-v.kcal)<=Math.max(12,.14*v.kcal);
}

function consistent(item,caption,assumption,id){
 // A provider can have dropped a qualifier that is still in the caption.
 // Strip only another spelling of the *same* complete recipe before
 // checking for customisations or extra components.
 for(const [role,part] of Object.entries({caption,assumption,note:item.note})){
  if(!part)continue;
  const raw=String(part).normalize('NFKC').toLowerCase();
  if(raw.length>2000||/[+%×⁄?]|\b(?:x|for)\s*[2-9]\b|\d\s*\/\s*\d|\d\s*(?:oz|lb|ml|kg|cups?|packets?|slices?)\b|\b(?:[2-9]|\d\d+)\s*(?:x|orders?|portions?|servings?)\b/.test(raw))return false;
  const weight=/(\d+(?:[.,]\d+)?)\s*(?:g(?:rams?|rammi)?\b|グラム)/gu;
  for(const [,mass] of raw.matchAll(weight)){
   if(Math.abs(Number(mass.replace(',','.'))-item.grams)>.5)return false;
  }
  // Only an existing weight and an explicit single portion can be
  // reconciled without guessing about remaining or shared quantities.
  const rest=raw.replace(weight,' ').replace(/\b1\s*(?:order|portion|serving|plate|piece|x)\b|1(?:人前|皿|個)/gu,' ');
  if(/\d/u.test(rest))return false;
  let s=normalize(raw).replace(/\b(?:no (?:portion size|serving weight|portion weight|weight|size) was (?:provided|given|specified)|portion size unknown)\b/g,' ');
  const original=s;
  for(const [alias,row] of lookup)if(row===id)s=s.replace(alias,' ');
  if(role==='caption'&&original===s)return false;
  // Conflicting fillings or sauces can survive outside an otherwise
  // correct dish name. Do not use another ingredient as context.
  if(/\b(?:seafood|fish|tuna|prawn|shrimp|mushroom|mushrooms|pesto|bechamel|chicken|turkey|beef|tofu|spinach|pork|vegetable|vegetables|cheese|bacon|cream|beans|bean|rice|fries|sauce|pizza|salad|funghi|verdure|spinaci|pollo|tonno|pesce|formaggio|parmigiano)\b|魚介|野菜|ほうれん草|きのこ|チーズ|大豆/u.test(s))return false;
  if(qualifiers.test(s)||quantity.test(s)||/\b(?:with|plus|con|avec|mit|y|and|e|et)\b(?! (?:i )?(?:had|ate|ordered|got|ho mangiato|ho preso)\b)|トッピング|付き|入り|変更/u.test(s))return false;
 }
 return true;
}

async function record(id){
 if(id.startsWith('no'))return (await import('./norway.js?v=18')).norwayFood(id);
 if(/^(?:uk|ch)/.test(id))return (await import('./world.js?v=21n')).worldFood(id);
 return exactFood(id,true);
}
export async function enrichPrepared(item,caption='',assumption=''){
 const id=typeof item?.name==='string'&&item.name.length<=160&&lookup.get(normalize(item.name));
 if(!id||/[?+%×⁄/]/u.test(item.name.normalize('NFKC'))||!eligible(item)||!consistent(item,caption,assumption,id))return item;
 const row=await record(id);
 if(!row||row.grams!==100||row.match)return item;
 const a=item.values,b=row.values;
 // Reject incompatible energy density and each individual macro. Never
 // switch the column basis or derive a serving size from these values.
 if(!macros.every(k=>Number.isFinite(b[k])&&b[k]>0&&
    Math.abs(a[k]-b[k])<=(k==='kcal'?.20*b[k]:Math.max(k==='carbs'?2.5:1.5,.30*b[k]))))return item;
 const values=Object.fromEntries(fields.filter(k=>Number.isFinite(b[k])&&b[k]>0&&
  !(k==='a'&&a.retinol!=null)&&!(k==='b3'&&item.niacinEquivalent&&!row.niacinEquivalent)).map(k=>[k,b[k]]));
 const result=fill(item,{...row,values});
 if(result===item)return item;
 result.match.method='Prepared dish estimate';
 result.match.partial=[];
 if(result.match.keys.includes('b3')&&row.niacinEquivalent)result.match.niacinEquivalent=true;
 result.estimated=[...new Set([...(Array.isArray(item.estimated)?item.estimated:[]),...result.match.keys])];
 return result;
}
