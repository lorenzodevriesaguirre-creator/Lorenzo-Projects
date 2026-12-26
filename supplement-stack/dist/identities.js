// Each name resolves to a reference in the local catalog. No nutrient amounts
// come from this vocabulary. Match the entire food, never a named topping.
const fold = value => String(value ?? '').normalize('NFKC').normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase();
function key(value) {
  return fold(value)
    .replace(/\b(?:i had|i ate|a slice of|slices of|pieces? of|portions? of)\b/g,' ')
    .replace(/\b(?:\d+\s*[x×]\s*)?\d+(?:[.,]\d+)?\s*(?:grams?|g|ml|oz|ounces?|kg|pieces?|slices?|pcs?)\b/gu,' ')
    .replace(/[0-9]+(?:個|枚|切れ|本|パック)|[0-9]+(?:[.]\d+)?(?:g|ml)(?=[\u3040-\u9fff])/gu,' ')
    .replace(/\b(?:a|an|the|large|medium|small|organic|fresh|premium|classic|regular|individual|mini|brand|packaged|packets?|packs?|slices?|pieces?|wedges?|cubes?|diced|chopped|sliced|portion)\b/g,' ')
    .replace(/\b(?:one|two|three)\b/g,' ')
    .replace(/\byoghurt\b/g,'yogurt')
    .replace(/\bmo(?:z+arel+|zzarrell)a\b/g,'mozzarella')
    .replace(/\b(?:bri|bree)\b/g,'brie')
    .replace(/\b(?:omelette)\b/g,'omelet')
    .replace(/\beggs\b/g,'egg')
    .replace(/\b(?:sandwiches|sando)\b/g,'sandwich')
    .replace(/&|\+/g,' and ')
    .replace(/[^\p{L}\p{N}%]+/gu,' ').trim()
    .replace(/^\d+ (?!\d|%)/,'')
    .replace(/^(?:lawson|familymart|family mart|7 eleven|seven eleven|ローソン|ファミリーマート|セブンイレブン) */,'')
    .replace(/(?<=[ぁ-龯ァ-ヿ]) +(?=[ぁ-龯ァ-ヿ])/gu,'')
    .replace(/^ミニ/,'');
}

const names = new Map();
function add(code, phrases) {
  for (const phrase of phrases.split('|')) names.set(key(phrase), code);
}
// USDA SR Legacy, FNDDS 2021–23, and the selected MEXT Japanese tables.
// Keep cooking states, preparations and combination foods separate.
for (const [code, phrases] of Object.entries({
  '2705879':'prosciutto|prosciutto ham|prosciutto di parma|prosciutto crudo|prosciutto crudo di parma|parma ham|parma prosciutto|prosciutto di san daniele|dry cured ham|jamon serrano|serrano ham|jambon de parme|生ハム|プロシュート|プロシュット|パルマハム',
  '07029':'ham|deli ham|cooked ham|prosciutto cotto|jambon blanc|jamon cocido|ロースハム',
  '2706195':'salami|italian salami|salame|salame milano|salami milano|salchichon|サラミ',
  '2706182':'mortadella|mortadela|mortadella bologna|モルタデッラ',
  '2706185':'pepperoni|ペパロニ',
  '2706179':'chorizo|チョリソー',
  '2705889':'bacon|crispy bacon|cooked bacon|smoked bacon|pork bacon|crispy pork bacon|ベーコン',
  '2705860':'beef jerky|ビーフジャーキー',
  '2705865':'pork jerky',
  '2705824':'steak|beef steak|grilled beef steak|grilled steak|bistecca|bistec de res|ビーフステーキ|牛ステーキ',
  '2705827':'flank steak|grilled flank steak',
  '2705828':'ribeye|rib eye|ribeye steak|rib eye steak|grilled ribeye|grilled ribeye steak|entrecote|リブロースステーキ',
  '2705832':'sirloin|sirloin steak|grilled sirloin steak|grilled sirloin|サーロインステーキ',
  '2705835':'striploin|strip steak|new york strip|new york strip steak',
  '2705841':'filet mignon|beef fillet steak|fillet steak|tenderloin steak|ヒレステーキ',
  '10061':'roast pork tenderloin|roasted pork tenderloin',
  '23562':'raw 90% lean ground beef|90% lean ground beef raw',
  '05062':'raw chicken breast|chicken breast raw|raw boneless skinless chicken breast|raw skinless chicken breast|鶏むね肉皮なし生',
  '05064':'baked chicken breast|roasted chicken breast|roast chicken breast|roast skinless chicken breast',
  '05747':'grilled chicken breast|grilled skinless chicken breast|grilled boneless skinless chicken breast|petto di pollo alla griglia|pechuga de pollo a la plancha|blanc de poulet grille|グリルチキン胸肉',
  '2705954':'cooked chicken breast|cooked skinless chicken breast|skinless chicken breast cooked',
  '2705964':'rotisserie chicken breast without skin|skinless rotisserie chicken breast',
  '05098':'roasted skinless chicken thigh|skinless roast chicken thigh',
  '2706040':'grilled skinless chicken thigh|skinless grilled chicken thigh',
  '2706039':'grilled chicken thigh with skin',
  '2706092':'chicken nuggets|chicken nugget|チキンナゲット',
  '2706433':'teriyaki chicken|chicken teriyaki|照り焼きチキン|鶏の照り焼き|てりやきチキン',
  '15236':'raw atlantic salmon|raw farmed atlantic salmon',
  '15237':'cooked atlantic salmon|grilled atlantic salmon|baked atlantic salmon',
  '15077':'smoked salmon|lox|スモークサーモン',
  '15121':'canned light tuna in water|tinned light tuna in water|tuna canned in water drained|drained canned light tuna in water|canned light tuna in water drained',
  '15119':'drained canned light tuna in oil|canned light tuna in oil drained',
  '11091':'boiled unsalted broccoli|broccoli boiled and drained',
  '11742':'boiled broccoli with salt|salted boiled broccoli',
  '11125':'boiled carrots|boiled carrot|carote bollite',
  '11458':'boiled spinach|spinach boiled|boiled and drained spinach',
  '11459':'canned spinach with liquid|canned spinach including liquid|undrained canned spinach',
  '11461':'drained canned spinach|canned spinach drained',
  '16056':'dry chickpeas|dried chickpeas|dry garbanzo beans',
  '16058':'canned chickpeas with liquid|canned chickpeas including liquid|undrained canned chickpeas',
  '16358':'drained canned chickpeas|canned chickpeas drained|drained canned garbanzo beans',
  '16359':'drained and rinsed canned chickpeas|canned chickpeas drained and rinsed|rinsed and drained canned chickpeas',
  '01123':'egg|whole egg|raw egg|whole raw egg|raw whole egg|large chicken egg|huevo|oeuf|uovo|卵|玉子|生卵|たまご',
  '01124':'egg white|egg whites|raw egg white|raw egg whites|卵白',
  '01125':'egg yolk|egg yolks|raw egg yolk|卵黄',
  '01128':'fried egg|sunny side up egg|目玉焼き',
  '01129':'boiled egg|hard boiled egg|soft boiled egg|huevo cocido|oeuf dur|uovo sodo|ゆで卵|ゆでたまご|茹で卵|半熟卵',
  '01130':'omelet|plain omelet|egg omelet|オムレツ|プレーンオムレツ',
  '01131':'poached egg|ポーチドエッグ',
  '01132':'scrambled egg|oeufs brouilles|huevos revueltos|uova strapazzate|スクランブルエッグ',
  '2707170':'boiled egg white|boiled egg whites',
  '01006':'brie|brie cheese|brie de meaux|queso brie|fromage brie|ブリー|ブリーチーズ',
  '01007':'camembert|camembert cheese|camembert de normandie|カマンベール|カマンベールチーズ',
  '01009':'cheddar|cheddar cheese|mature cheddar|sharp cheddar|sharp cheddar cheese|mild cheddar|mature cheddar cheese|red cheddar|white cheddar|チェダーチーズ|チェダー',
  '01012':'creamed cottage cheese|full fat cottage cheese',
  '01015':'2% cottage cheese|cottage cheese 2%|low fat cottage cheese',
  '01016':'1% cottage cheese|cottage cheese 1%',
  '01017':'cream cheese|philadelphia cream cheese|クリームチーズ',
  '01018':'edam|edam cheese|エダムチーズ',
  '01019':'feta|feta cheese|greek feta|greek feta cheese|フェタチーズ',
  '01022':'gouda|gouda cheese|ゴーダチーズ',
  '01023':'gruyere|gruyere cheese|グリュイエールチーズ',
  '01026':'mozzarella|mozzarella cheese|mozzarella ball|mozzarella balls|whole milk mozzarella|mozzarella fior di latte|fior di latte|bocconcini|モッツァレラ|モッツァレラチーズ',
  '01027':'low moisture mozzarella|low moisture whole milk mozzarella',
  '01028':'part skim mozzarella',
  '01032':'grated parmesan|grated parmesan cheese|粉チーズ',
  '01033':'parmesan|parmesan cheese|parmigiano|parmigiano reggiano|grana padano|parmesano|パルメザンチーズ|パルミジャーノレッジャーノ',
  '01036':'ricotta|ricotta cheese|whole milk ricotta|リコッタチーズ',
  '01039':'roquefort|roquefort cheese',
  '01040':'swiss cheese|emmental|emmentaler|emmental cheese|エメンタールチーズ',
  '01159':'soft goat cheese|soft goats cheese|chevre',
  '2705716':'goat cheese|goats cheese|goat s cheese|fromage de chevre',
  '2705705':'blue cheese|gorgonzola|ブルーチーズ',
  '2705733':'provolone|provolone cheese',
  '2705747':'cottage cheese|カッテージチーズ',
  '01211':'whole milk|full fat milk|full cream milk|unfortified whole milk|lait entier|latte intero|leche entera|成分無調整牛乳|牛乳',
  '01116':'plain whole milk yogurt|whole milk yogurt|full fat plain yogurt|ナチュラルヨーグルト',
  '01117':'plain low fat yogurt|low fat plain yogurt',
  '01118':'plain skim milk yogurt|plain nonfat yogurt',
  '01256':'0% greek yogurt|greek yogurt 0%|fat free greek yogurt|nonfat greek yogurt|greek yogurt fat free|0% fat greek yogurt|無脂肪ギリシャヨーグルト',
  '01287':'2% greek yogurt|greek yogurt 2%|low fat greek yogurt',
  '01293':'5% greek yogurt|greek yogurt 5%|full fat greek yogurt|whole milk greek yogurt',
  '01001':'salted butter|有塩バター',
  '01145':'unsalted butter|無塩バター',
  '01323':'ghee|clarified butter',
  '04053':'olive oil|extra virgin olive oil|evoo|olio di oliva|aceite de oliva|オリーブオイル',
  '2705794':'cheese sandwich|チーズサンド',
  '2705797':'cheddar sandwich|cheddar cheese sandwich|cheddar cheese sandwich on white bread',
  '2705801':'grilled cheese|grilled cheese sandwich|cheese toastie',
  '2705804':'grilled cheddar sandwich|grilled cheddar cheese sandwich',
  '2706964':'ham sandwich|ham sandwich on white bread|ハムサンド|ハムサンドイッチ',
  '2706965':'ham and cheese sandwich|ham cheese sandwich|ham and cheese sandwich on white bread|ハムチーズサンド|ハムとチーズのサンドイッチ',
  '2706966':'ham sandwich on wheat|ham sandwich on wheat bread',
  '2706967':'ham and cheese sandwich on wheat|ham and cheese sandwich on wheat bread',
  '2706979':'blt|blt sandwich|bacon lettuce and tomato sandwich|bltサンド',
  '2706981':'turkey sandwich|turkey sandwich on white bread',
  '2706982':'turkey and cheese sandwich|turkey cheese sandwich',
  '2707034':'tuna salad sandwich|tuna mayo sandwich|ツナマヨサンド',
  '2707046':'salami sandwich',
  '2707047':'salami and cheese sandwich',
  '2707280':'egg salad sandwich|egg mayo sandwich|egg mayonnaise sandwich|tamago sandwich|japanese egg sandwich|たまごサンド|タマゴサンド|たまごサンドイッチ|卵サンド',
  '2707307':'egg sandwich|egg sandwich on white bread',
  '2707308':'egg and cheese sandwich|egg cheese sandwich',
  '18029':'baguette|french baguette|french bread|sourdough|sourdough bread',
  '18030':'sourdough toast|toasted sourdough|toasted baguette',
  '18033':'italian bread',
  '18069':'white bread|white sandwich bread|pain de mie|食パン',
  '18070':'white toast|toasted white bread',
  '18075':'whole wheat bread|wholemeal bread|whole grain wheat bread|wholewheat bread|全粒粉パン',
  '18076':'whole wheat toast|wholemeal toast|toasted whole wheat bread',
  '18239':'croissant|croissants|butter croissant|plain croissant|クロワッサン',
  '18241':'cheese croissant',
  '2707680':'chocolate croissant|pain au chocolat|チョコクロワッサン',
  '18293':'pancake|pancakes|plain pancakes|plain pancake|パンケーキ',
  '2708325':'waffle|waffles|plain waffle|plain waffles',
  '2707823':'corn tortilla|corn tortillas|tortilla de maiz',
  '18970':'flour tortilla|flour tortillas|wheat tortilla|tortilla de harina',
  '08120':'dry oats|rolled oats|porridge oats|oat flakes|dry rolled oats|オートミール',
  '08121':'oatmeal with water|cooked oatmeal|porridge with water|oats cooked with water',
  '20420':'dry pasta|uncooked pasta|dry spaghetti|dry penne',
  '20421':'cooked pasta|plain cooked pasta|cooked spaghetti|plain spaghetti|cooked penne|boiled pasta|ゆでパスタ',
  '2708408':'white rice|cooked white rice|boiled white rice|steamed white rice|arroz blanco',
  '2708414':'cooked brown rice|steamed brown rice|玄米ご飯',
  '2708953':'chicken fried rice',
  '2708954':'pork fried rice',
  '2708955':'beef fried rice',
  '2708956':'shrimp fried rice',
  '2708969':'salmon nigiri|salmon sushi|サーモン握り',
  '2708970':'shrimp nigiri|shrimp sushi|えび握り',
  '2708971':'tuna nigiri|tuna sushi|まぐろ握り',
  '2708972':'tamago nigiri|egg nigiri|玉子握り',
  '2709456':'fries|french fries|フライドポテト',
  '2709383':'baked potato|jacket potato',
  '11365':'boiled potato|boiled potatoes',
  '11508':'baked sweet potato|roasted sweet potato|焼き芋|焼きいも',
  '16057':'boiled chickpeas|cooked chickpeas',
  '16070':'boiled lentils|cooked lentils',
  '20137':'cooked quinoa',
  '09003':'apple|apples|raw apple|pomme|mela|manzana|りんご|リンゴ|林檎',
  '09037':'avocado|avocados|raw avocado|aguacate|avocat|アボカド',
  '09040':'banana|bananas|バナナ|banane',
  '09050':'blueberries|blueberry|ブルーベリー',
  '09132':'grape|grapes|green grapes|red grapes|ぶどう|ブドウ',
  '09148':'kiwi|kiwifruit|kiwi fruit|green kiwi|キウイ|キウイフルーツ',
  '09176':'mango|mangos|mangoes|マンゴー',
  '09200':'orange|oranges|naranja|オレンジ',
  '09206':'orange juice|fresh squeezed orange juice|オレンジジュース',
  '09252':'pear|pears|梨',
  '09266':'pineapple|pineapple chunks|パイナップル',
  '09316':'strawberry|strawberries|fresa|fraises|いちご|イチゴ|苺',
  '09326':'watermelon|スイカ|すいか',
  '2709249':'peach|peaches|桃',
  '11090':'broccoli|raw broccoli|ブロッコリー',
  '11124':'carrot|carrots|人参|にんじん',
  '11205':'cucumber|cucumbers|きゅうり',
  '11251':'romaine|romaine lettuce|cos lettuce',
  '11252':'iceberg lettuce',
  '11282':'onion|onions|玉ねぎ|玉葱',
  '11457':'spinach|raw spinach|ほうれん草',
  '11529':'tomatoes|tomato|raw tomatoes|cherry tomatoes|cherry tomato|plum tomato|tomate|pomodoro|pomodori|トマト|ミニトマト',
  '19087':'white chocolate|white chocolate bar|ホワイトチョコレート',
  '19120':'milk chocolate|milk chocolate bar|ミルクチョコレート',
  '19905':'dark chocolate|dark chocolate bar|ダークチョコレート',
  '19296':'honey|はちみつ',
  '19400':'banana chips|banana crisps|バナナチップス',
  '2707909':'chocolate chip cookie|chocolate chip cookies|チョコチップクッキー',
  '2707964':'shortbread|shortbread cookie|shortbread cookies|shortbread biscuits',
  '2707970':'butter cookie|butter cookies|sugar cookie|sugar cookies',
  '2708249':'salted pretzels|salted pretzel|pretzels|hard pretzels',
  '2708251':'unsalted pretzels',
  '25071':'senbei|rice crackers|煎餅|せんべい',
  '12061':'almonds|almond|raw almonds|アーモンド',
  '12063':'unsalted roasted almonds|roasted unsalted almonds|unsalted dry roasted almonds',
  '12563':'salted roasted almonds|roasted salted almonds|salted dry roasted almonds',
  '12085':'unsalted dry roasted cashews|unsalted roasted cashews',
  '12585':'salted dry roasted cashews|salted roasted cashews',
  '12087':'cashews|raw cashews|カシューナッツ',
  '12120':'hazelnuts|raw hazelnuts|ヘーゼルナッツ',
  '12151':'pistachios|raw pistachios|ピスタチオ',
  '12152':'unsalted dry roasted pistachios|unsalted roasted pistachios',
  '12652':'salted dry roasted pistachios|salted roasted pistachios',
  '12155':'walnuts|walnut|くるみ|クルミ',
  '16098':'peanut butter|smooth peanut butter|salted peanut butter|ピーナッツバター',
  '16398':'unsalted peanut butter|unsalted smooth peanut butter',
  '14209':'black coffee|brewed coffee|caffe americano|ブラックコーヒー',
  '14278':'green tea|brewed green tea|unsweetened green tea|緑茶|煎茶',
  '2710378':'espresso|エスプレッソ',
  jp01039:'udon noodles|boiled udon|cooked udon noodles|ゆでうどん|ゆでうどん麺',
  jp01048:'boiled ramen noodles|cooked ramen noodles|ゆで中華麺',
  jp01083:'dry japanese rice|uncooked japanese rice|精白米生',
  jp01088:'japanese rice|steamed japanese rice|cooked japanese rice|ごはん|ご飯|白ごはん|白ご飯|白米ご飯',
  jp01111:'plain rice ball|plain onigiri|shio musubi|塩むすび|塩おにぎり|白おにぎり',
  jp06016:'edamame|boiled edamame|steamed edamame|枝豆|えだまめ',
  jp17105:'demi glace|demi glace sauce|デミグラスソース',
  jp18028:'tonjiru|pork miso soup|豚汁|とん汁',
  jp18030:'oyakodon topping|親子丼の具',
  jp18031:'gyudon topping|牛丼の具',
  jp18036:'nikujaga|肉じゃが',
  jp18053:'okonomiyaki|お好み焼き',
  jp18054:'karaage|kara age|chicken karaage|karaage chicken|japanese fried chicken|tori karaage|唐揚げ|から揚げ|からあげ|唐揚|鶏の唐揚げ|鶏唐揚げ|鶏から揚げ|鶏のから揚げ',
  jp18040:'chicken curry sauce|チキンカレーソース',
  jp18001:'beef curry sauce|ビーフカレーソース',
  jp18041:'pork curry sauce|ポークカレーソース',
  jp18015:'japanese meatballs|肉団子',
  jp18050:'hamburg steak|hamburger steak|hambagu|ハンバーグ',
  jp18051:'chicken hamburg steak|チキンハンバーグ',
  jp18052:'tofu hamburg steak|豆腐ハンバーグ',
  jp18020:'ebi fry|ebi furai|エビフライ|海老フライ',
  jp18022:'menchi katsu|メンチカツ',
  jp18002:'pork gyoza|pork dumplings gyoza|pork and vegetable gyoza|pan fried gyoza|豚餃子|豚肉餃子|gyoza|gyoza dumplings|yaki gyoza|餃子|ぎょうざ|焼き餃子|焼餃子',
  jp18012:'shumai|shuumai|焼売|シュウマイ|シューマイ',
  jp18056:'spring roll|spring rolls|春巻き|春巻',
  jp18047:'sweet and sour pork|酢豚',
  jp18057:'fried rice|japanese fried rice|chahan|チャーハン|炒飯',
  jp18049:'mapo tofu|mabo tofu|麻婆豆腐'
})) add(code, phrases);

// A bare name of an unprocessed fruit or vegetable can be expanded to the
// matching raw USDA record. Require a unique match, preserving every modifier.
const produce = new WeakMap();
function rawIngredient(db, name) {
  if (!produce.has(db)) {
    const map = new Map();
    for (const row of db.ids.values()) {
      if (!/^(09|11)\d{3}$/.test(row.id)) continue;
      const found = row.name.match(/^([^,()]+), raw$/i);
      if (!found) continue;
      const raw = key(found[1]);
      const singular = raw.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1');
      for (const text of new Set([raw,singular])) {
        if (text.length >= 3) map.set(text,map.has(text) ? null : row.id);
      }
    }
    produce.set(db,map);
  }
  return produce.get(db).get(name.replace(/^raw | raw$/g, ''));
}

function reference(name, db) {
  if (names.has(name)) return names.get(name);
  // Do not cross the cocoa ranges of the published records.
  const percent = name.match(/^(?:(\d{2})% )?(?:dark )?chocolate(?: bar)?(?: (\d{2})%)?(?: (?:cacao|cocoa))?$/);
  if (percent && !(percent[1] && percent[2])) {
    const p = Number(percent[1] ?? percent[2]);
    if (p >= 45 && p <= 85) return p < 60 ? '19902' : p < 70 ? '19903' : '19904';
  }
  return rawIngredient(db,name);
}

// The app scales each reference by grams later. Tolerate differences in fat in
// meat cuts and moisture in bread, but reject a different food, basis or recipe.
function plausible(values, row, code) {
  const cured = code === '2705879';
  const energy = Number.isFinite(values.kcal);
  let compared = 0;
  for (const k of ['kcal','fat','protein','carbs']) {
    const x=values[k], y=row[k];
    if (x == null || y == null) continue;
    if (!Number.isFinite(x) || x < 0) return false;
    const margin = k === 'kcal' ? Math.max(16, y * (cured ? .55 : .35))
      : Math.max(3.5, y * .55, cured && k === 'fat' ? 14 : 0);
    if (Math.abs(x-y) > margin) return false;
    compared++;
  }
  return !compared || energy || compared >= 2;
}

const incompatible = /\b(?:vegan|plant[- ]based|fortified|enriched|supplement|non[- ]dairy|dairy[- ]free|substitute|imitation|mock|meatless|gluten[- ]free|protein[- ](?:shake|powder|bar|blend|drink)|high[- ]protein|meal replacement)\b|植物性|不使用|ヴィーガン|ビーガン|高たんぱく|プロテイン|栄養強化/iu;
const uncertain = /\b(?:no|not|without|except|sans|sin|senza|excluding|omit|instead of)\s+|抜き|なし|除く/iu;
const unnamed = /^(?:(?:unknown|unidentified|mystery|generic|unlabelled|plain) )?(?:product|item|ingredient|food|snack|fruit|vegetable|nuts?|cheese|meat|unknown|不明)$/u;

export function identity(item, context='', db) {
  if (!item?.name || item.noAutoMatch || item.published || !db?.ids) return null;
  const name=key(item.name);
  const notes=[item.ingredients, context].filter(x=>typeof x==='string').map(fold);
  if (!name || incompatible.test([name,...notes].join(' ')) ||
      uncertain.test(name) || notes.some(x=>uncertain.test(x))) return null;
  let code=reference(name,db);
  // Japanese skewers can be salted or glazed. Use only matching grilled
  // chicken records, respecting explicit tare/shio before the carb check.
  if(/^(?:(?:grilled )?chicken )?yakitori(?: chicken| skewers?| tare| shio)?$|^(?:焼き鳥|焼鳥|やきとり)(?:塩|たれ|タレ)?$/.test(name)){
    const glaze=/tare|たれ|タレ/.test(name),salt=/shio|塩/.test(name);
    code=glaze?'2705944':salt?'2705941':item.values.carbs>=4?'2705944':Number.isFinite(item.values.carbs)?'2705941':null;
  }
  if (!code && unnamed.test(name)) {
    // Use whole, unambiguous ingredient declarations. Never pull a lone word
    // from a meal description and attach it to an unnamed second product.
    const ids = new Set();
    for (const note of notes) {
      const text = note.replace(/^(?:ingredients?|原材料名?)\s*[:：]\s*/,'')
        .replace(/^(?:100\s*%|pure)\s*/,'').replace(/\s*100\s*%$/,'');
      const id=reference(key(text),db);
      if (id) ids.add(id);
    }
    if (ids.size===1) code=[...ids][0];
  }
  if (!code) return null;
  const record=db.ids.get(code)?.get();
  if (!record || !plausible(item.values ?? {},record.values,code)) return null;
  return record;
}

// Fit an on-device nearest-neighbour index over curated food names.
// A matching score is not a probability. Allow correction only if every
// other word is identical and the changed word isn't already a known term.
let fitted;
const cleanTerm=t=>t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function features(text){
  const grams=new Set();
  for(const word of text.split(' ')){
    const w='^'+word+'$';
    for(const n of [2,3])for(let i=0;i+n<=w.length;i++)grams.add(w.slice(i,i+n));
  }
  return [...grams];
}
function fit(){
  const entries=[], vocab=new Set(),freq=new Map();
  for(const [phrase,code] of names){
    if(!/^[a-z ]{5,80}$/.test(phrase))continue;
    const words=phrase.split(' '),grams=features(phrase);
    words.forEach(x=>vocab.add(x));
    entries.push({phrase,code,words,grams});
    for(const g of grams)freq.set(g,(freq.get(g)||0)+1);
  }
  const weight=g=>Math.log((1+entries.length)/(1+(freq.get(g)||0)))+1;
  const length=grams=>Math.sqrt(grams.reduce((a,g)=>a+weight(g)**2,0));
  for(const x of entries)x.length=length(x.grams);
  return {entries,vocab,weight,length};
}
function near(a,b){
  if(a.length<6||b.length<6||Math.abs(a.length-b.length)>1||a[0]!==b[0])return false;
  if(a.length>b.length)return near(b,a);
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
export function rankedSpelling(text,minimum=.58){
  const phrase=cleanTerm(text);
  if(!/^[a-z ]{6,80}$/.test(phrase)||names.has(phrase))return;
  const {entries,vocab,weight,length}=fitted??=fit();
  const words=phrase.split(' '),unknown=words.filter(w=>!vocab.has(w));
  if(unknown.length!==1||unknown[0].length<6)return;
  const idx=words.indexOf(unknown[0]),q=new Set(features(phrase)),len=length([...q]),ranked=[];
  for(const x of entries){
    if(x.words.length!==words.length||x.words.some((w,i)=>i!==idx&&w!==words[i])||!near(x.words[idx],words[idx]))continue;
    const score=x.grams.reduce((a,g)=>a+(q.has(g)?weight(g)**2:0),0)/(len*x.length);
    ranked.push({phrase:x.phrase,code:x.code,score});
  }
  ranked.sort((a,b)=>b.score-a.score);
  if(ranked[0]?.score>=minimum&&!ranked.some(x=>x.code!==ranked[0].code))return ranked[0];
}
