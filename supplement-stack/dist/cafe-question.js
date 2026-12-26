// Fallback for one unresolved café dish. No free-text capture goes into a prompt.
const names=new Map();
function add(kind,list) {
  for (const phrase of list.split('|')) names.set(phrase,kind);
}
add('drink','coffee|black coffee|brewed coffee|iced coffee|hot coffee|decaf coffee|espresso|americano|cappuccino|cafe latte|café latte|iced latte|mocha|hot cocoa|hot chocolate|tea|black tea|green tea|iced tea');
add('drink','caffè|caffe|caffè americano|caffè macchiato|caffè freddo|caffellatte|caffelatte|cioccolata calda|tè|tè nero|tè verde');
add('drink','コーヒー|ブラックコーヒー|ドリップコーヒー|ホットコーヒー|アイスコーヒー|エスプレッソ|カプチーノ|カフェラテ|カフェオレ|アイスラテ|ホットチョコレート|ココア|紅茶|緑茶|ほうじ茶|抹茶ラテ');
add('bakery','croissant|plain croissant|butter croissant|chocolate croissant|pain au chocolat|muffin|chocolate muffin|blueberry muffin|chocolate chip muffin|brownie|cookie|chocolate chip cookie|danish|cheese danish|doughnut|donut|bagel|plain bagel|cinnamon roll|pastry|chocolate cake');
add('bakery','cornetto|cornetto semplice|cornetto vuoto|cornetto al cioccolato|cornetto alla crema|brioche|brioche alla crema|biscotto|muffin al cioccolato|torta al cioccolato');
add('bakery','クロワッサン|チョコクロワッサン|マフィン|チョコマフィン|ブラウニー|クッキー|チョコチップクッキー|ドーナツ|メロンパン|あんぱん|あんパン|チョコケーキ');
add('bread','bread|plain bread|white bread|whole wheat bread|toast|sourdough bread|pane|pane bianco|pane integrale|食パン|パン|トースト');
add('sandwich','sandwich|cheese sandwich|grilled cheese sandwich|ham sandwich|ham and cheese sandwich|turkey sandwich|panino|tramezzino|panino al prosciutto|panino con prosciutto e formaggio|サンドイッチ|ハムサンド|ハムチーズサンド|たまごサンド');
// Shared closed vocabulary for multi-item menu queries. No arbitrary
// text after a conjunction can become part of a lookup.
export const knownCafeName=s=>typeof s==='string'&&names.has(s.toLowerCase());
const prompts={
  drink:'What size was the drink?',
  bakery:'How much did it weigh?',
  bread:'How much bread did you have?',
  sandwich:'What size was the sandwich?',
  milk:'How much milk was added?',
  sugar:'How much sugar was added?'
};
const number=String.raw`(?:[1-9]\d{0,3}(?:[.,]\d{1,2})?|0[.,](?:[1-9]\d?|0[1-9]))`;
const measure=String.raw`${number} *(?:ml|cl|l|fl\.? oz|oz|g|grams?|cups?|ミリリットル|グラム)`;
const menuSize='small|medium|large|piccol[oa]|medi[oa]|grande|レギュラーサイズ|[sml]サイズ';
const before=new RegExp('^(?:'+measure+'|'+menuSize+')(?: +(?:of |di )?|(?=[ぁ-龯ァ-ヿ]))','u');
const after=new RegExp('(?: +|(?<=[ぁ-龯ァ-ヿ]))(?:'+measure+'|'+menuSize+')$','u');
const extra=new RegExp('^(?:('+number+' *(?:ml|cl|g|tsp|tbsp|teaspoons?|tablespoons?|packets?|sachets?|cucchiain[oi]|bustin[ae]|杯|個|本)) *)?(whole milk|skim milk|milk|latte|latte intero|latte scremato|牛乳|ミルク|sugar|zucchero|砂糖)$','u');
function parseBase(base) {
  const leading=before.exec(base);
  const trailing=!leading&&after.exec(base);
  const bare=leading?base.slice(leading[0].length):trailing?base.slice(0,trailing.index):base;
  const kind=names.get(bare);
  if(kind)return {kind,sized:!!(leading||trailing)};
}
export function cafeQuestion(dish) {
  if(typeof dish!=='string'||!dish||dish.length>120||/[\r\n\t¼½¾⅐-⅞]/u.test(dish))return;
  let text=dish.normalize('NFKC').toLowerCase().trim().replace(/ +/g,' ');
  if(!text||/[^a-zàèéìòùぁ-龯ァ-ヿー0-9., &()]/u.test(text))return;
  text=text.replace(/^(?:a|an|one|un|uno|una|1) (?=[a-z])/u,'');
  const basic=parseBase(text);
  if(basic)return basic.sized?undefined:prompts[basic.kind];
  // Require a complete connector and a maximum of one milk and one sugar.
  const parts=text.split(/ (?:with|con) /);
  if(parts.length===1){
    const jp=/^(.+?)(?: *\(([^()]+)入り\)| +([^()]+)入り)$/u.exec(text);
    if(jp)parts.splice(0,1,jp[1],jp[2]||jp[3]);
    else {
      const prefix=/^((?:ミルク|牛乳|砂糖)(?:[と・](?:ミルク|牛乳|砂糖))?)入り(.+)$/u.exec(text);
      const suffix=/^(.+?)に((?:ミルク|牛乳|砂糖)(?:[と・](?:ミルク|牛乳|砂糖))?)$/u.exec(text);
      if(prefix)parts.splice(0,1,prefix[2],prefix[1]);
      else if(suffix)parts.splice(0,1,suffix[1],suffix[2]);
      else return;
    }
  }
  if(parts.length!==2)return;
  const base=parseBase(parts[0]);
  if(base?.kind!=='drink')return;
  const extras=parts[1].split(/ (?:and|e|&) |[と・]/u);
  if(extras.length>2)return;
  const known=new Set();
  let missing;
  for(const term of extras){
    const m=extra.exec(term);
    if(!m)return;
    const key=/^(?:sugar|zucchero|砂糖)$/u.test(m[2])?'sugar':'milk';
    if(known.has(key)||key==='milk'&&/black coffee|ブラックコーヒー/.test(parts[0]))return;
    known.add(key);
    if(!m[1])missing??=key;
  }
  if(!base.sized)return prompts.drink;
  return missing?prompts[missing]:undefined;
}
