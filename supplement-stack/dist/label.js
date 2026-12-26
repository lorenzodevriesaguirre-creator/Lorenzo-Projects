// Label quantities stay on their printed basis. Never infer masses from %DV or IU.
// Order matters: consume each complete field once, before trying shorter synonyms.
const fields = {
  sat:['g','saturated(?: fat(?:ty acids?)?)?|(?:of which )?saturates|飽和脂肪酸|grasas saturadas|acides gras satures|gesattigte fettsauren|gorduras saturadas|grassi saturi|포화지방|饱和脂肪|飽和脂肪'],
  mono:['g','mono[- ]?unsaturated(?: fat)?|一価不飽和脂肪酸'],
  poly:['g','poly[- ]?unsaturated(?: fat)?|多価不飽和脂肪酸'],
  trans:['g','trans(?: fat)?|トランス脂肪酸|트랜스지방'],
  fat:['g','(?:total )?fat(?:, total)?|脂質|grasas?|lipides?|fett|gorduras?(?: totais)?|grassi|지방|脂肪'],
  protein:['g','proteins?|たんぱく質|タンパク質|蛋白質|蛋白质|proteinas?|proteines?|eiweiß|eiweiss|단백질'],
  carbs:['g','(?:total )?(?:carbohydrates?|carbs?[.]?)(?:, total)?|炭水化物|hidratos de carbono|carbohidratos|glucides|kohlenhydrate|carboidratos|carboidrati|탄수화물|碳水化合物'],
  fiber:['g','(?:dietary )?fib(?:er|re)s?|食物繊維|fibra(?: alimentaria| alimentar)?|ballaststoffe|식이섬유|膳食纤维'],
  added:['g','added sugars?|azucares anadidos|sucres ajoutes'],
  sugar:['g','(?:total )?sugars?|糖類|azucares|sucres|zucker|acucares|zuccheri|당류|糖'],
  water:['g','water|moisture|水分'],
  cholesterol:['mg','cholesterol|コレステロール|colesterol|콜레스테롤'],
  caffeine:['mg','caffein[ea]|カフェイン|cafeina|cafeine|koffein'],
  salt:['mg','食塩相当量|salt(?: equivalent)?|sal|sel|salz|sale'],
  na:['mg','sodium|ナトリウム|sodio|natrium|나트륨|鈉|钠'],
  ca:['mg','calcium|カルシウム|calcio|kalzium|칼슘|鈣|钙'],
  mg:['mg','magnesium|マグネシウム|magnesio'],
  fe:['mg','iron|鉄分?|hierro|fer|eisen|ferro|철분|鐵|铁'],
  potassium:['mg','potassium|カリウム|potasio|kalium|potassio'],
  p:['mg','phosphorus|(?<!コ)リン|fosforo'],
  zn:['mg','zinc|亜鉛|zink|zinco'],cu:['mg','copper|銅|cobre'],mn:['mg','manganese|マンガン'],
  se:['ug','selenium|セレン|selenio'],iodine:['ug','iodine|ヨウ素|yodo|iode'],
  cr:['ug','chromium|クロム'],mo:['ug','molybdenum|モリブデン'],
  b1:['mg','thiamine?|ビタミンb1'],b2:['mg','riboflavin|ビタミンb2'],b3:['mg','niacin(?:amide)?|ナイアシン'],
  b5:['mg','pantothenic acid|パントテン酸'],b7:['ug','biotin|ビオチン'],b9:['ug','folate|vitamin b9|葉酸'],
  choline:['mg','choline|コリン'],dha:['mg','dha|docosahexaenoic acid'],epa:['mg','epa|eicosapentaenoic acid'],
  ala:['g','ala|(?:alpha|α)[ -]linolenic acid'],la:['g','linoleic acid|リノール酸'],
};
const amino = {his:'histidine',ile:'isoleucine',leu:'leucine',lys:'lysine',met:'methionine',phe:'phenylalanine',thr:'threonine',trp:'tryptophan',val:'valine'};
for(const [id,name] of Object.entries(amino)) fields[id]=['g','(?:l[- ]?)?'+name];
for(const [id,unit] of Object.entries({a:'ug',c:'mg',d:'ug',e:'mg',k:'ug',b12:'ug',b1:'mg',b2:'mg',b3:'mg',b5:'mg',b6:'mg',b7:'ug'})){
  const key=id==='d'?'d[23]?':id==='k'?'k[12]?':id;
  fields[id]=[unit,(fields[id]?fields[id][1]+'|':'')+
    (id.startsWith('b')?id+'|':id==='d'?'d[23]|':'')+'(?:vitamin[ae]?|vit[.]?|ビタミン) *'+key];
}
// Panel vocabulary in the units printed on the package. Do not interpret
// a missing unit, a daily percentage, or a qualified figure as a mass.
const terms={
  sat:'(?:of which )?saturated (?:fats|fatty acids)|saturated lipids|sat[.]? fats?|acides gras satures|satures|acidos (?:grasos|graxos) saturados|(?:de las cuales )?saturadas|saturados|vetzuren verzadigd|nasycone|kwasy tluszczowe nasycone|z toho nasycene mastne kyseliny|nasycene mastne kyseliny|doymus yag|grasimi saturate|of which (?:is )?saturated|gesattigte fettsauren|verzadigd vet|maettede fedtsyrer|mættede fedtsyrer|mattat fett|gord(?:uras)?[.]? saturadas|(?:acidi )?grassi saturi|di cui saturi|saturi',
  fat:'vet|fedt|grasos|matieres grasses|matiere grasse|gord[.]? totais',
  sugar:'suikers|sukkerarter|sockerarter|acucares totais|totale suikers',
  added:'acucares adicionados|ac[.]? adicionados|toegevoegde suikers',
  carbs:'kulhydrat(?:er)?|kolhydrat(?:er)?|koolhydraten|glucidos|hydraty wegl[a-z]+|weglowodany',
  protein:'eiwitten|eiwit|eiweir|proteiner|bialko',
  salt:'zout|so[lł]|sale marino',fiber:'vezels|voedingsvezels|kostfibre|fibras alimentares|fibras? alimentare|fibre alimentari|fibras|blonnik',
  trans:'gorduras trans|gord[.]? trans|acides gras trans|grasas trans',
  mono:'mono[- ]?unsaturates|einfach ungesattigte fettsauren|(?:acidi )?grassi monoinsaturi|monoinsaturi',poly:'poly[- ]?unsaturates|mehrfach ungesattigte fettsauren|(?:acidi )?grassi polinsaturi|polinsaturi',
  fe:'ijzer|jern|ferro',p:'phosphor|fosfor',mg:'magnésio',b1:'thiamin',ca:'kalcium',b2:'riboflavine'
};
for(const [id,more] of Object.entries(terms))fields[id][1]+='|'+more;
// On fortified foods the letter code often follows the vitamin name.
// Accept the matching alias only. A mismatched code stays unresolved.
for(const [id,name] of Object.entries({b1:'thiamine?|tiamina',b2:'riboflavine?|riboflavina',b3:'niacin|niacina',b5:'pantothenic acid|acido pantotenico',b7:'biotin|biotina'})){
  fields[id][1]+='|(?:'+name+') *(?:\\((?:vitamin[ae]? )?'+id+'\\))?';
}
const ids=Object.keys(fields);
const num=String.raw`(?:0|[1-9]\d{0,8})(?:\.\d+)?|\.\d+`;
const scale={g:1,mg:1000,ug:1e6};
const round=v=>+v.toFixed(8);
const namePatterns=ids.map(id=>new RegExp('^(?:'+fields[id][1]+')$','iu'));
// A bare B12 heading must not become 2 mg of B1. Keep the numeral
// attached to the vitamin and require a separator before its amount.
// Likewise, K1 and K2 are vitamin forms, never amounts in a unit heading.
const nutrientNames=ids.map(id=>'(?:(?:'+fields[id][1]+')'+
  (id==='d'?'(?![23])':id==='k'?'(?![12])':'')+
  (/^b\d+$/.test(id)||id==='d'||id==='k'?'(?!(?<=\\d)[\\d.,])':'')+')').join('|');
const fieldPattern=new RegExp(
  '(?<![a-z])('+nutrientNames+')'+
  String.raw`(?:\s*\((?:as |from )?[^\n()\d]{2,35}\))?[ \t:|]*(?:\n[ \t]*)?(${num}) *([um]?g)(?![a-z])`, 'giu');
const energyPattern=new RegExp(String.raw`(?<![\d.,])(${num}) *(kcal|kj)\b`, 'gi');
const caloriesPattern=new RegExp(String.raw`\bcalories[ \t:\n=]+(${num})(?![\d.,]|[ \t]*[%\-–~]|[ \t]+\d|\s+(?:a day|per day))`, 'gi');

// Preserve unrelated rows when an individual amount is a bound or range.
// Both endpoints need checking because a single unit may follow the range.
// A lost inequality can make the less faithful OCR reading seem more
// complete. Return identifiers only. Never supply a value for a limit.
const boundName=new RegExp('(?<![a-z])('+nutrientNames+'|energy|calories|energia|エネルギー)(?![a-z])','giu');
export function qualifiedFields(text){
  const found=new Set();
  const line=normalize(text);
  const matches=Array.from(line.matchAll(boundName));
  for(const [i,m] of matches.entries()){
    const end=Math.min(matches[i+1]?.index??line.length,m.index+m[0].length+68);
    let claim=line.slice(m.index+m[0].length,end).trim().split('\n\n')[0];
    // A prefix on the next named row belongs to that row.
    if(end===matches[i+1]?.index)claim=claim.replace(/\n *(?:min(?:imum)?|max(?:imum)?|minimo|massimo|circa|meno di|fino a)[.: ]*$/,'');
    if(!/\d/.test(claim)||!/(?:[<>≤≥≈~〜±]|未満|以上|以下|程度|超過|미만|이하|\b(?:min(?:imum)?|max(?:imum)?|minimo|massimo|fino a|meno di|at (?:least|most)|(?:less|more|greater|fewer) than|up to|or (?:less|more|fewer)|under|over|circa)\b|\d\s*(?:[um]?g|kj|kcal)?\s*(?:to|[-–—]|から)\s*\d)/iu.test(claim))continue;
    const id=ids[namePatterns.findIndex(pattern=>pattern.test(m[1]))];
    found.add(id==='salt'?'na':id??'kcal');
  }
  // A second reading can lose the preceding heading or the extra
  // amount. Avoid choosing either displaced value from that reading.
  for(const m of line.matchAll(fieldPattern)){
    const key=ids[namePatterns.findIndex(pattern=>pattern.test(m[1]))];
    const other=displacedRow(line,m,key,line.slice(m.index+m[0].length).trimStart());
    if(other)found.add(other==='salt'?'na':other);
    if(other||qualified(line,m))found.add(key==='salt'?'na':key);
  }
  return found;
}

function qualified(line,m,numberFirst=false) {
  const before=line.slice(Math.max(0,m.index-60),m.index);
  const after=line.slice(m.index+m[0].length,m.index+m[0].length+70);
  if(/\( *(?:min(?:imum)?|max(?:imum)?|minimo|massimo|circa|meno di|fino a|approx(?:imately)?)\b/.test(m[0]))return true;
  // "Fat 2 g minimum Protein 3 g" has a limit on fat only.
  if(!/\d *(?:[um]?g|kcal|kj) +(?:min(?:imum)?|max(?:imum)?)\.? *$/.test(before)&&
    /(?:\b(?:min(?:imum)?|max(?:imum)?|at (?:least|most)|(?:less|more|greater|fewer) than|up to|under|over|below|above|approx(?:imately)?|about|circa|minimo|massimo|meno di|fino a)|約|最大|最低|少なくとも|およそ)[.: \t]*$/u.test(before))return true;
  if(numberFirst&&/(?:[<>≤≥≈~〜–—−±-]|から|\b(?:to|or|through|between)|\d *(?:and|a|\/))\s*$/u.test(before))return true;
  const suffix=after.replace(/^[ \t]*(?:(?:rae|dfe|ne)\b[ \t]*)?[()\[\]]?[ \t]*/,'');
  // A limit on its own continuation line belongs to this value. A new
  // line such as "Max sodium 40 mg" must not qualify the previous row.
  if(/^\n *[(\[]? *(?:min(?:imum)?|max(?:imum)?|minimo|massimo|circa|approx(?:imately)?|or (?:less|more))[.)\] ]*(?:\n|$)/.test(suffix))return true;
  if(/^\s*(?:未満|以下|以上|以内|超(?:過)?|程度|まで|前後|미만|이하|이상)/u.test(suffix))return true;
  return /^(?:or (?:less|more|fewer|greater|lower|higher|below|above)|at (?:most|least)|min(?:imum)?|max(?:imum)?|minimo|massimo|approx(?:imately)?|circa)\b/.test(suffix)||
    /^\s*(?:[-~–〜—−]|(?:to|or|through|a)\b|から|±)\s*[<>≤≥~]?\s*(?:\d|\.\d)/u.test(suffix);
}

// A comma with three following digits is ambiguous on a multilingual label.
// Use the other decimal quantities on this panel. If they disagree, withhold
// just this reading and keep independently readable amounts (including zero).
function micronutrientDecimals(line, warnings) {
  const grouped=/(?<![\d.,])([1-9]\d{0,2}),(\d{3})(?= *[um]g\b)/g;
  if(!line.match(grouped))return line;
  const commas=line.match(/\d+,\d{1,2} *[um]?g\b/g)?.length||0;
  const dots=line.match(/\d+\.\d{1,2} *[um]?g\b/g)?.length||0;
  if(commas>=2&&!dots)return line.replace(grouped,'$1.$2');
  if(!commas&&(dots>=2||/\bnutrition facts\b/.test(line)))return line.replace(grouped,'$1$2');
  warnings.push('Check the decimal separator for amounts in mg or µg.');
  return line.replace(grouped,'?');
}
// Some scans place a blank line between every pair of rows. Restore
// normal spacing only for one uniformly double-spaced Nutrition Facts
// panel. Keep page boundaries, isolated gaps and competing headings.
function printedRows(input){
  let s=input;
  if((s.match(/\bnutrition facts\b/g)||[]).length===1&&
     (s.match(/\n\n/g)||[]).length>=6&&!/\f|\n{3}|[^\n]\n[^\n]/u.test(s.trim())&&
     (s.match(/\bserving size\b/g)||[]).length===1){
    s=s.replace(/\n\n/g,'\n');
  }
  // Web tables sometimes put one bare value after a column separator.
  // Leave two amounts, qualifiers, a %DV or a unit for review.
  if(!/\b(?:nutrition facts|per 100 ?(?:g|ml))\b/u.test(s)||
     (s.match(/\b(?:protein|total fat|total carbohydrates?)\b/g)||[]).length<2)return s;
  return s.replace(/^ *calories *\| *(\d{1,4}(?:[.,]\d{1,2})?) *(?:\| *[—–-] *)?$(?!\s*\d)/gm,'calories $1');
}
function normalize(text, warnings=[]) {
  const cleaned=String(text??'').slice(0,30000).normalize('NFKC').toLowerCase()
    .replace(/[\u00ad\u200b]/g,'').replace(/(\d)\s*ℓ\b/g,'$1 l')
    .replace(/[À-ž]/gu,s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
    .replace(/\r\n?/g,'\n').replace(/≦/g,'≤').replace(/≧/g,'≥')
    .replace(/\bo (?:menos|inferior)\b/g,'or less').replace(/\bo (?:mas|superior)\b/g,'or more')
    .replace(/\b(?:como )?maximo\b/g,'maximum').replace(/\baprox(?:imadamente)?\b\.?/g,'approx')
    .replace(/\bmenos de\b/g,'less than').replace(/\bmas de\b/g,'more than')
    // A paired English/Spanish heading describes one row. Normalize
    // only matching names. Keep other-language qualifiers and units.
    .replace(/\b(?:calories *\/ *calorias|calorias *\/ *calories)\b/g,'calories')
    .replace(/\btotal (fat *\/ *grasa total|carbohydrate[s]? *\/ *carbohidratos totales|sugars? *\/ *azucares totales)\b/g,(_,s)=>'total '+s.split('/')[0].trim())
    .replace(/\b(?:fiber *\/ *fibra dietetica|fibra dietetica)\b/g,'fiber')
    .replace(/\b(?:proteins? *\/ *proteinas?|vitamin d *\/ *vitamina d|sodium *\/ *sodio)\b/g,s=>s.split('/')[0].trim())
    .replace(/\bincludes *\/ *incluye (?=(?:\d|[<≤]))/g,'includes ')
    .replace(/\b(?:serving size *\/ *)?tamano (?:por|de(?: la)?) (?:racion|porcion)\b/g,'serving size')
    .replace(/\bpor racion (?=\d+ tortillas? *\(\d+(?:\.\d+)? *g\))/g,'serving size ')
    .replace(/\b(?:por racion|serving size) (\d+) tortila (?=\(\d+(?:\.\d+)? *g\))/g,'serving size $1 tortilla ')
    // Compact US rows separate calories and the following nutrient
    // with a comma. Never strip a decimal or thousands separator.
    .replace(/\b(calories[ :]+[0-9]+(?:[.,][0-9]+)?), *(?=(?:total fat|fat|protein|sodium|total carb(?:ohydrate)?s?)\b)/g,'$1 ')
    // Separate Italian/Spanish and French suffixes before matching
    // one-letter vitamin names in limits, e.g. "Vitamina D < 1 µg".
    .replace(/\bvitamin[ae]\s+(?=(?:[ace]|d[23]?|k[12]?|b(?:12|[1235679]))\b)/g,'vitamin ')
    // A parenthesized asterisk can link the printed amount to its daily
    // reference note. Never join rows, skip a digit, or lose a bound.
    .replace(/(\d)[ \t]*\(\*{1,2}\)[ \t]*(?=(?:[mu]g|μg|mcg)\b)/gu,'$1 ')
    .replace(/\briboflavina[ \t]*\(vit\.?[ \t]*b2\)/g,'riboflavina (vitamin b2)')
    .replace(/(ビタミンb)_\{(1|2|3|5|6|7|9|12)\}/gu,'$1$2')
    .replace(/([ぁ-んァ-ヶ一-龯ー])[ \t]+(?=[ぁ-んァ-ヶ一-龯ー])/gu,'$1')
    .replace(/1[ \t]+(?=袋|食|個|包装|枚|本|缶|杯)/g,'1')
    .replace(/μg|mcg/g,'ug').replace(/([0-9])[ \t]*([mu])[ \t]+g\b/g,'$1$2g')
    // A single printed serving mass already covers the whole count.
    // Do not multiply again or use a per-piece mass as a multi-piece total.
    .replace(/\bper +(?:biscotto|fetta|barretta|porzione|vasetto|confezione|biscuit|cookie|cracker) *(?=\( *\d+(?:[.,]\d+)? *(?:g|ml) *\))/g,'per serving ')
    .replace(/\b(per serving|serving size|per portion|per porzione) *\( *[1-9]\d? +(?:biscuits?|cookies?|slices?|bars?|pieces?|crackers?|biscotti|fette|pezzi) *, *(\d+(?:[.,]\d+)? *(?:g|ml)) *\)/g,'per serving ($2)')
  return micronutrientDecimals(printedRows(cleaned),warnings)
    // A decimal comma in a gram value (e.g. 1,250 g salt) is not
    // automatically a thousands separator. Keep 1 200 mg and 2,000 kcal.
    .replace(/\b([1-9]\d{0,2}) (\d{3})(?= *(?:[um]g|kcal|kj|calories)\b)/g,'$1$2')
    .replace(/\b([1-9]\d{0,2}),(\d{3})(?= *(?:kcal|kj|calories)\b)/g,'$1$2')
    .replace(/(calories[ :]+)([1-9]\d{0,2}),(\d{3})\b/g,'$1$2$3').replace(/(\d),(\d)/g,'$1.$2').replace(/([ \t])[,](\d)/g,'$1.$2')
    .replace(/\b(?:per|pro|por|pour|pr\.|je)[ \t]*[1il][0o][0o][ \t]*(g|ml)\b/g,'per 100 $1')
    .replace(/(\d)\s*gram(?:men)?\b/g,'$1 g')
    .replace(/(\d)kca[l1]\b/g,'$1 kcal')
    .replace(/[ \t]+/g,' ');
}
// Only the printed metric amount is used. Ounces corroborate unit and
// approximate size. Never invent a serving from a net contents statement.
function servingBasis(line,issues){
  // A quantity inside a parenthesised "per serving" list can describe
  // either the serving or each piece. Require a distinct serving-size
  // heading when converting count and per-piece mass into one total.
  if(/\bper(?: serving| portion)?[ :_]*\([^\n)]{1,70}\b(?:each|ea|per (?:cookie|piece|cracker|slice|biscuit|bar|bottle|can|pack|carton|scoop|cup|pretzel|container|box|pouch))\b/.test(line))
    issues.push('Confirm the total serving size for these pieces.');
  // "2 cookies (25 g)" already specifies the total. Only an explicit
  // each marker with an integer count establishes a per-piece amount.
  line=line.replace(/\b(?:serving size|serv[.]? size|per serving|per portion|per)[ :_]*(?:\( *)?(\d+(?:[./]\d+)?) +(cookie|piece|cracker|slice|biscuit|bar|bottle|can|pack|carton|scoop|cup|pretzel|container|box|pouch)(?:es|s)?[ ,:]*(?:\( *)?(\d+(?:\.\d+)?) *(g|ml)\b *\)? *(?:each\b|ea\b[.]?|per +\2\b)/g,
    (s,count,kind,weight,unit)=>{
      const total=round(+count * +weight);
      if(!/^[1-9]\d*$/.test(count)||!(total>0&&total<=20000)){
        issues.push('Check the serving count and per-piece amount.');
        return ' ';
      }
      return 'per '+total+' '+unit;
    });
  const portion=/(?:\bserving size|\bserv[.]? size|\bper serving|\bper|\bpor porcion|\bportion)[ :_]*(?:1 +(?:bottle|carton|can|pack(?:age)?|container|pouch|bar|box)[ ,:()]*)?[( ]*(\d+(?:\.\d+)?)[ ]*(fl[.]? *oz[.]?|fluid ounces?|oz[.]?|ounces?)[ ]*(?:\/|,|\(|=|\[| - ) *(\d+(?:\.\d+)?) *(ml|cl|l|kg|g)\b[ \t]*[)\]]?/gi;
  return line.replace(portion,(all,raw,type,metric,unit)=>{
    const volume=type.startsWith('fl');
    const amount=+metric*({kg:1000,l:1000,cl:10}[unit]||1);
    const expected=+raw*(volume?29.5735:28.35);
    if(volume!==unit.endsWith('l')||!(expected>0&&amount>0)||Math.abs(expected-amount)>Math.max(1,expected*.025)){
      issues.push('Check the printed metric serving against the ounces.');
      return all;
    }
    return 'per '+metric+' '+unit;
  });
}
function basisInfo(line) {
  const grams=new Set(), ml=new Set(), issues=[];
  // A repeated bilingual denominator may be separated from its
  // amount by the scanner. No net contents, portions or other text.
  line=line.replace(/\b(?:per *\/ *par|par *\/ *per|pour *\/ *per|per *\/ *pour) *:?(?: *\n){1,2} *(?=100 *(?:g|ml)\b)/gu,'per ');
  line=servingBasis(line,issues);
  // Do not treat a per-piece declaration as a count's total.
  if(/\b(?:serving size|por racion|per(?: serving)?) *:?\s*(?:about +)?\d+ (?:tortillas?|packets?|chips?|crisps?|pieces?|pretzels?|crackers?|cookies?|slices?|bars?)\s*\(\s*\d+(?:\.\d+)?\s*(?:g|ml)\b[\s),.;:-]*(?:each|ea\b|per (?:item|piece|packet|tortilla)|cada\b|c\/u\b|por (?:unidad|pieza|tortilla)|[x×]\s*\d)/u.test(line))
    issues.push('Check whether the weight is per piece or per serving.');
  // "About" can qualify the piece count while the parenthesised
  // metric serving is explicit. Do not derive a mass for one piece.
  line=line.replace(/\bserving size *:? +about +[1-9]\d? +(?:chips?|crisps?|crackers?|pieces?|pretzels?|cookies?) *\((\d+(?:\.\d+)?) *g\)(?! *(?:each|ea\b|per\b|[x×]))/g,'serving size $1g');
  const basis=/(?:\b(?:per|por|pour|pro|par|je|pr|par portion|porcion|porcao|serving size|serv[.] size|1 (?:container|pack(?:age)?|bottle|bar|piece))\b|1食分?|1袋|1包装|1個|1本|1缶|1杯|1枚|1箱|1パック|每|매)[ :_]*(?:(?:\d+(?:[./]\d+)? +)?(?:cups?|tbsp|tsp|tortillas?|packets?|slices?|pieces?|pretzels?|bars?|packs?|servings?|bottles?|cans?|cartons?|boxes|pouches?|containers?|scoops?|crackers?|cookies?|biscuits?|oz|fl oz)\.? *)?\(? *(\d+(?:\.\d+)?) *(kg|g|ml|cl|l)(?![a-z])|(\d+(?:\.\d+)?) *(kg|g|ml|cl|l) *\)? *(?:当たり|あたり)/gi;
  for(const m of line.matchAll(basis)){
    const unit=m[2]||m[4], amount=Number(m[1]||m[3])*({kg:1000,l:1000,cl:10}[unit]||1);
    if(qualified(line,m)||!(amount>0&&amount<=20000)||(/\b(?:tbsp|tsp)\b/.test(m[0])&&amount>100&&!/\b[2-9]\d* (?:tbsp|tsp)/.test(m[0]))){
      issues.push('Check the printed portion size.');
      continue;
    }
    // A labelled nutrient with its own explicit denominator is not
    // a second table heading. Require a prior independent column, a
    // complete single field, and no adjoining amount or unit.
    if(grams.size+ml.size===1&&/^(?:per|por|pro|par|pour) +\d+(?:\.\d+)? *(?:g|ml)$/u.test(m[0])){
      const start=line.lastIndexOf('\n',m.index)+1;
      const row=line.slice(start,m.index).trim().replace(/ *\($/u,'');
      const rest=line.slice(m.index+m[0].length,m.index+m[0].length+16);
      if(/^[ )]*?(?:\n|$)/u.test(rest)&&[...row.matchAll(fieldPattern)].some(hit=>hit[0]===row))continue;
    }
    // A second heading can survive OCR without its repeated "per".
    const next=line.slice(m.index+m[0].length,m.index+m[0].length+50)
      .match(/^[ \t]*(?:[/|]|\b(?:or|o|ou|oder)\b)[ \t]*(\d+(?:\.\d+)?) *(g|ml)\b/);
    if(next&&(next[2]!==unit||+next[1]!==amount)){
      issues.push('Check which serving size the amounts refer to.');
    }
    (unit.endsWith('l')?ml:grams).add(round(amount));
  }
  const paired=line.split('\n').filter(row=>/\d *[um]?g\b[ |()[\]\d.<>%]{0,18}\d *[um]?g\b/.test(row));
  const competing=/\bper (?:portion|serving|pack|bottle|container|porzione|biscotto|fetta|barretta|vasetto|confezione)\s*(?:[|/,:-]\s*)?(?:per )?100\s*(?:g|ml)\b|\bper 100\s*(?:g|ml)\s*(?:[|/,:-]\s*)?per (?:portion|serving|pack|bottle|container|porzione|biscotto|fetta|barretta|vasetto|confezione)\b/.test(line);
  const jpColumns=/1(?:食分?|袋|包装|個|本|缶|杯|枚|箱|パック) *(?:当たり|あたり|当り)\s*(?:[|/,:-]\s*)?100 *(?:g|ml) *(?:当たり|あたり|当り)|100 *(?:g|ml) *(?:当たり|あたり|当り)\s*(?:[|/,:-]\s*)?1(?:食分?|袋|包装|個|本|缶|杯|枚|箱|パック) *(?:当たり|あたり|当り)/.test(line);
  // Reject unaligned, damaged or partially recognised column headings.
  const parallel=/\bper 100 (?:g|ml)\b[^\n]{0,20}\b(?:per|pro|por|je) *(?:\d+(?:\/\d+)? +)?(?:s[li]i?ce|sice|bar|stuck|porcion|portion|serving|pots?|cups?|tubs?|pieces?|pouches?|packs?|containers?|bottles?|cartons?|bag|bowl)\b|\b100 *(?:g|ml) *[|] *\d+ *(?:g|ml) *(?:[|[]|%|\bri\b)/.test(line);
  if(parallel||competing||jpColumns||grams.size+ml.size>1||paired.length>=2||/per (?:serving|portion)[\s\S]{0,1500}\n\s*per (?:container|pack|bottle)/i.test(line)||/per (?:serving|portion)\s*\|?\s*per (?:container|pack|bottle)|% *dv\*?\s*% *dv/i.test(line))
    issues.push('Use a single nutrition column and check its serving size.');
  return {grams:[...grams],ml:[...ml],issues,ambiguous:issues.length>0};
}
// A first column is recoverable only when the printed second serving has
// the same unit and at least three rows corroborate the scale. Never average
// columns. Rows with ambiguous OCR, conflicting decimals or bounds stay blank.
function alignedTable(text){
  const b=text.match(/\bper 100 (g|ml)\b[ |/:\t]*(?:per|pro|je|por) *(?:\d+(?:\/\d+)? +)?(?:serving|portion|slice|bar|piece|stuck|porcion|pot|cup|tub|pouch|pack|container|bottle|carton|bag|bowl) *[(]? *(\d+(?:\.\d+)?) *(g|ml)\b/);
  if(!b||b[1]!==b[3]||!(+b[2]>0)||+b[2]===100||+b[2]>1000)return;
  if((text.match(/\bper 100 (?:g|ml)\b/g)||[]).length>1)return;
  const factor=+b[2]/100,kept=[],seen=new Set();
  const tolerance=n=>.5*10**(-(n.split('.')[1]?.length||0));
  let corroborated=0;
  for(const original of text.slice(b.index+b[0].length).split('\n')){
    if(/[<>≤≥]/.test(original))continue;
    // The unit may be printed beside the row name, with two bare
    // amounts in adjacent columns. Require exactly that layout.
    const row=original.replace(/^([^()\d]{2,80})\((kcal|kj|[um]?g)\) +([\d.]+) +([\d.]+) *$/,'$1 $3$2 $4$2');
    const hits=[...row.matchAll(/(?<![\d.,-])((?:0|[1-9]\d*)(?:\.\d+)?) *(kcal|kj|[um]?g)\b/g)];
    if(hits.length!==2||hits[0][2]!==hits[1][2]||hits.some(m=>qualified(row,m)))continue;
    const [a,z]=hits.map(m=>m[1]);
    if(Math.abs(a*factor-z)>tolerance(z)+factor*tolerance(a)+1e-7)continue;
    const single=row.slice(0,hits[0].index+hits[0][0].length);
    if(hits[0][2]==='kj')continue;
    const one=panelInfo(single);
    const keys=Object.keys(one.values);
    if(keys.length!==1||seen.has(keys[0]))continue;
    seen.add(keys[0]);kept.push(single);
    if(+a>0&&+z>0)corroborated++;
  }
  if(corroborated<3)return;
  const context=/\btypical values\b/.test(text)?'typical values ':'';
  const out=panelInfo(context+'per 100 '+b[1]+'\n'+kept.join('\n'));
  if(!badPanel(out.values)&&!out.ambiguous){
    out.issues.push('Only the checked 100 '+b[1]+' column is shown. Review it against the pack.');
    out.column='100 '+b[1];
    return out;
  }
}
// A run of names followed by a run of amounts has lost its alignment.
// Keep simple wrapped rows and translations of the same nutrient.
// Some product pages list the amount above its name. In an alternating
// run that starts with an amount and ends with a heading, joining each
// name to the NEXT value shifts all the quantities by one. Withhold just
// this run. Do not guess the direction or change independent rows.
function reversedRows(content){
  if(!/(?:^|\n) *\d+(?:\.\d+)? *[um]?g *\n/u.test(content))return;
  const lines=content.split('\n'),skip=new Set();
  const amount=s=>/^\d+(?:\.\d+)? *[um]?g$/u.test(s?.trim());
  const label=s=>s&&s.length<80&&namePatterns.some(re=>re.test(s.trim()));
  let pos=0;
  for(let i=0;i<lines.length;i++){
    if(amount(lines[i])&&!label(lines[i-1])){
      let j=i;
      while(amount(lines[j])&&label(lines[j+1]))j+=2;
      if(j-i>=6&&!amount(lines[j])){
        let offset=pos;
        for(let k=i;k<j;k++){
          if((k-i)%2)skip.add(offset+lines[k].search(/\S/u));
          offset+=lines[k].length+1;
        }
      }
    }
    pos+=lines[i].length+1;
  }
  return skip;
}
function displacedRow(text,match,key,after){
  const extra=after.match(/^[<>≤≥]? *(?:\d+(?:\.\d+)?|\.\d+) *([um]?g) *(?:\d+% *)?(?:\n|$)/);
  const before=text.slice(Math.max(0,match.index-100),match.index)
    .replace(/[ :|/]+$/,'').replace(/\n$/,'').split('\n').at(-1).trim()
    .replace(/(?:\([um]?g\))?[ :|/]*$/,'').trim();
  if(before&&!/\d *[um]?g$/.test(before)){
    const other=ids[namePatterns.findIndex(pattern=>pattern.test(before))];
    // A heading alone on the preceding line cannot displace an
    // intact, self-contained row when no detached amount follows it.
    if(other&&other!==key&&(extra||match[0].includes('\n')||
       !/\n[ \t]*$/.test(text.slice(0,match.index))))return other;
  }
  // Detached values in a different unit can be the following column.
  // Never choose between them based on the larger number.
  return extra?key:null;
}
// A single panel can have a column per 100 ml but a separate call-out
// per bottle. Convert only a stated single-container quantity of the
// same dimension. A net quantity is never an amount the person consumed.
const localBasis=/(?:\b(?:per|par|por|pro) +(?:1 +)?(?:whole |entire )?|\/ *(?:1 *)?)(bottle|bottiglia|bouteille|botella|can|lattina|carton|pack(?:age)?|container|confezione|serving|portion|porzione|bar|piece|tablet|scoop)\b|(?:1|一)(本|缶|袋|箱|パック|個|食分?|杯)(?:当たり|あたり|当り)/iu;
function scopeReader(line,info){
  const prepared=/\b(?:as prepared|prepared with|reconstituted|after preparation|preparato con|dopo la preparazione)\b|調理後/u;
  const dry=/\b(?:dry|powder|as sold|unprepared|secco|in polvere)\b|調理前/u;
  const mixedPreparation=dry.test(line)&&prepared.test(line);
  const denominator=/^(?:\/ *|(?:per|por|pro|par|pour) +)(\d+(?:\.\d+)?) *(ml|cl|l|g|kg)(?![a-z])/u;
  if(!mixedPreparation&&!localBasis.test(line)&&!(/(?:\/ *|[um]?g *\(? *(?:per|pro|por|par|pour) +)\d+(?:\.\d+)? *(?:ml|cl|l|g|kg)(?![a-z])/u.test(line)))return ()=>1;
  const unit=info.ml.length?'ml':'g',amount=info.ml[0]??info.grams[0];
  const packages=[...line.matchAll(/(?:\bnet(?:to)?(?: contents?| volume| weight| wt\.?)?\b|\b(?:peso|volume|contenuto) netto\b|内容量|正味量)[ :.]*(\d+(?:\.\d{1,2})?) *(ml|l|g|kg)(?![a-z])/gu)];
  const multiple=/\d *(?:[x×*] *\d|(?:ml|g) *[x×*] *\d)|\b(?:[2-9]|\d{2,}) +(bottles?|cans?|packs?|cartons?|containers?)\b|[2-9](?:本|缶|パック|袋)入/u.test(line);
  const net=packages.length===1&&!multiple?packages[0]:null;
  const netAmount=net&&+net[1]*(['kg','l'].includes(net[2])?1000:1);
  const sameUnit=net&&unit===(net[2].endsWith('l')?'ml':'g');
  // Keep a heading only for subsequent complete rows. A per-item
  // suffix is local to that item. A metric heading resets the scope.
  // A measured serving can have a count before its metric total.
  // Match that exact quantity before applying a "per serving" scope.
  const servingAnchor=[...line.matchAll(/\bserving size *[:_]* *(?:about +)?(?:\d+(?:[./]\d+)? +)?(?:cups?|tbsp|tsp|slices?|pieces?|bars?|packets?|tortillas?|cookies?|biscuits?|chips?|crisps?|pretzels?|crackers?) *\((\d+(?:\.\d+)?) *(g|ml)\)(?! *(?:each|ea\b|per\b|[x×]))/gu)];
  const counted=servingAnchor.length===1&&+servingAnchor[0][1]===amount&&servingAnchor[0][2]===unit&&
    !/\b(?:per|por|pour) +100 *(?:g|ml)\b/u.test(line);
  const byText=new Map();
  const bare=s=>{
    const stripped=s.replace(/^[\s()[\]|:]+|[\s()[\]|:.]+$/gu,'');
    const hit=stripped.match(localBasis);
    return hit?.[0]===stripped?hit:null;
  };
  const headings=text=>{
    if(byText.has(text))return byText.get(text);
    const rows=new Map();
    let active=null,offset=0;
    for(const row of text.split('\n')){
      if(/(?:\b(?:per|pro|pour|por|serving size) *[:(]* *\d+(?:\.\d+)? *(?:ml|g)\b|\d+ *(?:ml|g) *当たり)/u.test(row))active=null;
      if(mixedPreparation&&prepared.test(row)&&/^(?: *(?:per|pro|por|pour) *\d+(?:\.\d+)? *(?:ml|g)\b| *(?:as prepared|prepared with|reconstituted|調理後))/u.test(row))active='prepared';
      const heading=bare(row);
      if(heading)active=heading;
      if(active)rows.set(offset,active);
      offset+=row.length+1;
    }
    byText.set(text,rows);
    return rows;
  };
  function unresolved(key){
    const lost=info.conflicts??=[];
    if(!lost.includes(key))lost.push(key);
    const warning='A separate serving amount needs its own weight or volume.';
    if(!info.issues.includes(warning))info.issues.push(warning);
    return NaN;
  }
  return (text,m,key)=>{
    const start=text.lastIndexOf('\n',m.index)+1;
    const left=text.slice(start,m.index);
    const right=text.slice(m.index+m[0].length,m.index+m[0].length+112);
    const [rest,next]=right.split('\n',2);
    const tail=rest.replace(/^[ \t.,:()[\]|]*(?:(?:\d+(?:\.\d+)? *% *(?:nrv|dv|ri|vnr)?)[ \t.,:()[\]|]*)?/u,'');
    const prefix=left.match(localBasis);
    const suffix=tail.match(localBasis);
    const section=headings(text).get(start);
    if(mixedPreparation&&(section==='prepared'||prepared.test(left)||prepared.test(tail)))return unresolved(key);
    const explicit=tail.match(denominator);
    if(explicit){
      const size=+explicit[1]*({l:1000,kg:1000,cl:10}[explicit[2]]||1);
      // With no overall column, preserve a single explicit per-100
      // reading verbatim. It cannot set the basis for any other row.
      if(amount==null&&size===100)return 1;
      if(!(amount>0&&size>0&&size<=20000)||unit!==(explicit[2].endsWith('l')?'ml':'g'))return unresolved(key);
      if(size!==amount&&!(info.containerFields??=[]).includes(key))info.containerFields.push(key);
      return amount/size;
    }
    // A final wrapped suffix belongs to the preceding amount. When
    // followed by more rows, only an explicit heading starts a section.
    const wrapped=!tail&&next&&bare(next)&&!next.includes(':')&&!text.slice(m.index+m[0].length).trim().includes('\n')?bare(next):null;
    const leading=prefix&&!/\d *(?:[um]?g|kcal|kj)\b/.test(left.slice(0,prefix.index))?prefix:null;
    const label=(suffix?.index===0?suffix:wrapped||leading||section);
    if(!label)return 1;
    const scope=label[1]||label[2];
    const whole=/^(?:bottle|bottiglia|bouteille|botella|can|lattina|carton|pack(?:age)?|container|confezione|本|缶|袋|箱|パック)$/u.test(scope);
    if(whole&&sameUnit&&amount>0&&netAmount>0&&netAmount<=20000){
      const printed=info.containerFields??=[];
      if(!printed.includes(key))printed.push(key);
      return amount/netAmount;
    }
    if(!whole&&/^(?:serving|portion|porzione)$/u.test(scope)&&amount&&
       (counted||/\b(?:serving size|per serving|per portion|per porzione) *[:(]* *\d+(?:\.\d+)? *(?:g|ml)\b/u.test(line)))return 1;
    return unresolved(key);
  };
}
export function panelInfo(text){
  // The adult reference intake printed beneath a European table is
  // neither a portion nor an independent measurement of product energy.
  const warnings=[];
  const line=normalize(text,warnings)
    // A complete Japanese daily reference footnote after the serving
    // heading is not a second product energy. Keep incomplete rows.
    .replace(/(当た?り)、\(\s*\)内は1日当たりの栄養素等表示基準値\(18歳以上、基準熱量 *\d{4} *kcal\)に占める割合\s*$/u,'$1')
    .replace(/\b8400 *kj *[\/(] *2000 *kcal\b|\b2000 *kcal *[\/(] *8400 *kj\b/g,' ')
    // A damaged kJ figure must not turn a population reference into
    // product energy. Require an explicit reference on the same line.
    .replace(/\b(?:reference intake|of an? average +(?:adult|a[a-z0-9]{2,8}(?= *\())|adulto medio|adulte type|durchschnittlichen erwachsenen)\b(?: +(?:of an average adult|is|per day))? *[:(]? *[a-z0-9]{0,8} *[)/:]{0,2} *\b2000 *kcal\b/g,' ')
    .replace(/\b2000 *(?:kcal|calories?) *(?:a day (?:is |are )?used for|(?:per day |daily )?diet\b)/g,' ');
  const info=basisInfo(line), values={}, readings=new Map();
  info.issues.push(...warnings);
  if(line.includes('ocr readings differ. check the original label.'))
    info.issues.push('Scanner readings disagree. Recheck the missing amounts.');
  // If there is a second printed energy amount, a kJ conversion would
  // obscure its exact kcal value. Accept one damaged kcal unit only when
  // the intact kJ amount independently corroborates the printed number.
  const energyPair=/\b(\d+(?:\.\d+)?) *kj *[/(] *(\d+(?:\.\d+)?) *([a-z]{2,6})\b/g;
  const ambiguousEnergy=[...line.matchAll(energyPair)].filter(m=>!['kcal','ml','kg','mg','cl'].includes(m[3]));
  let blockedEnergy=false;
  const add=(id,value)=>{
    if(!Number.isFinite(value)||value<0)return;
    if(!readings.has(id))readings.set(id,new Set());
    readings.get(id).add(round(value));
  };
  if(info.ambiguous)return alignedTable(line)??{...info,values};
  // A repeated basis (e.g. product tables with one "per 100 g" per row)
  // is safe to omit from the field label only after checking for multiple bases.
  const scaleRow=scopeReader(line,info);
  const niacinForms=new Set();
  const content=line.replace(/([a-zß]) +(per|pro|pr[.]?|por|pour|je) +100 *(?:g|ml)\b/gu,'$1 ')
    .replace(/([a-z]) +\(([um]?g)\) *[:|]? *(\d+(?:\.\d+)?)(?![\d.%]|[ \t]*(?:[um]?g\b|%))/g,'$1 $3 $2');
  const reversed=reversedRows(content);
  for(const match of content.matchAll(fieldPattern)){
    const [,name,raw,unit]=match;
    const key=ids[namePatterns.findIndex(pattern=>pattern.test(name))];
    if(!key)continue;
    const after=content.slice(match.index+match[0].length).trimStart();
    if(reversed?.has(match.index)||displacedRow(content,match,key,after)){
      if(!info.issues.includes('Check the alignment of nutrient names and amounts.'))
        info.issues.push('Check the alignment of nutrient names and amounts.');
      continue;
    }
    // A damaged subtype such as monounsaturated fat can leave
    // only its final word readable. Do not count that as total fat.
    if(key==='fat'&&name==='fat'&&/\b[a-z]{7,}ed $/u.test(content.slice(0,match.index)))continue;
    if(key==='sat'&&/\b(?:non|no|nao|niet|mono|poly|poli|un|in)[ -]+$/.test(content.slice(0,match.index)))continue;
    if(key==='fat'&&/(?:fett|gesattigte|verzadigd|saturadas?|gorduras|mattat|trans) $/.test(content.slice(0,match.index)))continue;
    if(key==='b9'&&!/^dfe\b/.test(after))continue;
    if(key==='a'&&!/^rae\b/.test(after))continue;
    if((key==='sugar'&&/(?:added|no) $/.test(content.slice(0,match.index)))||
       (key==='fat'&&/(?:saturated|trans|unsaturated|of which) $/.test(content.slice(0,match.index))))continue;
    // Postfixed limits are not exact amounts, even if an OCR row
    // includes a readable number and a valid unit.
    if(qualified(content,match)||/^[|/] *(?!100 *g\b)\d+(?:\.\d+)? *[um]?g\b/.test(after))continue;
    // OCR sometimes drops the µ/m prefix. Do not silently multiply a
    // gram reading by a million or guess the missing prefix. Keep zeros.
    if(unit==='g'&&Number(raw)>0&&(fields[key][0]==='ug'||/^b(?:1|2|3|5|6)$/.test(key))){
      info.issues.push('Check the printed unit for '+name+'. Enter it manually if correct.');
      continue;
    }
    if(key==='b3')niacinForms.add(/^n\.?e\.?(?![a-z])|^niacin equivalents?\b/.test(after));
    add(key,Number(raw)*scale[fields[key][0]]/scale[unit]*scaleRow(content,match,key==='salt'?'na':key));
  }
  for(const m of line.matchAll(/\b(?:includes|incl\.)\s*(0(?:\.\d+)?|[1-9]\d*(?:\.\d+)?) *g +added sugars?/g)){
    if(!qualified(line,m))add('added',+m[1]*scaleRow(line,m,'added'));
  }
  for(const m of line.matchAll(energyPattern)){
    if(qualified(line,m,true)){
      // A kJ fallback must not turn a bounded kcal column into an exact value.
      if(m[2]==='kcal')blockedEnergy=true;
      continue;
    }
    add(m[2],+m[1]*scaleRow(line,m,'kcal'));
  }
  for(const m of line.matchAll(caloriesPattern)){
    // This fallback is for the bare number on a US Calories row. An
    // explicit energy unit is handled above, including kJ conversion.
    const tail=line.slice(m.index+m[0].length,m.index+m[0].length+24);
    if(/^\s*(?:(?:k[a-z]{1,5}|[um]?g|ml|oz|iu)\b|\/ *\d)/.test(tail)||qualified(line,m))continue;
    add('kcal',+m[1]*scaleRow(line,m,'kcal'));
  }
  for(const pair of ambiguousEnergy){
    const [,kj,raw,unit]=pair;
    if(qualified(line,pair,true)){blockedEnergy=true;continue}
    const kcal=+raw;
    if(/^(?:k[a-z]al|kc[a-z]l|kca[a-z]|kal|kcl|kca)$/.test(unit)&&
        Math.abs(+kj/4.184-kcal)<=Math.max(1,kcal*.025)){
      add('kcal',kcal*scaleRow(line,pair,'kcal'));
      info.issues.push('Check the energy units against the printed label.');
    }else{
      blockedEnergy=true;
      info.issues.push('Two energy amounts detected. Check the kcal entry.');
    }
  }
  // A separated, damaged kcal row can belong to a different column.
  // Do not replace a nearby printed calorie value with a kJ conversion.
  if(!blockedEnergy&&readings.has('kj')&&!readings.has('kcal')&&
     /\b\d+(?:\.\d+)? *(?:k[a-z]al|kc[a-z]l|kca[a-z]|kal|kcl|kca)\b/.test(line)){
    blockedEnergy=true;
    info.issues.push('Check the kcal amount and serving column against the label.');
  }
  // Different rounding rules are common. Only withhold a gross mismatch
  // between single explicit amounts. Keep other independent label fields.
  if(readings.get('kj')?.size===1&&readings.get('kcal')?.size===1){
    const [kilojoules]=readings.get('kj'),[calories]=readings.get('kcal');
    const converted=kilojoules/4.184;
    if(Math.abs(calories-converted)>Math.max(5,.12*Math.max(calories,converted))){
      readings.delete('kcal');
      blockedEnergy=true;
      info.issues.push('The kJ and kcal amounts disagree. Check the energy and serving size.');
    }
  }
  if(blockedEnergy)(info.conflicts??=[]).push('kcal');
  for(const [key,set] of readings){
    if(set.size>1||key==='b3'&&niacinForms.size>1){
      (info.conflicts??=[]).push(key==='salt'?'na':key==='kj'?'kcal':key);
      info.issues.push('Conflicting '+key+' amounts. Check the label.');
      continue;
    }
    const [n]=set;
    if(key==='kj'){
      if(!blockedEnergy&&!readings.has('kcal'))values.kcal=+(n/4.184).toFixed(6);
    }else if(key==='salt'){
      // Japan MEXT salt equivalent uses 2.54, explicitly EU/UK panels use 2.5.
      const european=/\b(?:eu|uk|sel|salz|sale|zout|fedt|kohlenhydrate|suikers|kulhydrater|of which|typical values|hidratos de carbono|acides gras)\b/.test(line);
      // Only apply the translated salt-equivalent convention where
      // the label provides market context. Explicit sodium wins.
      const translated=/\bsalt equivalent\b/.test(line);
      const japan=/\bjapan(?:ese)?\b|食塩相当量|栄養成分/.test(line);
      if(!readings.has('na')&&(!translated||japan!==european))values.na=n/(european?2.5:2.54);
    }else values[key]=n;
  }
  const amount=info.grams[0]??info.ml[0];
  if(amount){
    const scaled=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,100*v/amount]));
    // Missing decimal points and shifted columns can turn 4.1 g into
    // 41 g. Do not guess where to insert a decimal or revise the kcal.
    // Flag unusual low-energy formulations for review as well.
    const {kcal,protein=0,fat=0,carbs=0,sugar=0,fiber=0}=scaled;
    const lowEnergy=kcal!=null&&kcal+25<3*protein+7*fat+3*Math.max(sugar,carbs-fiber)&&
      !/(?:polyol|erythritol|allulose|sugar alcohol)/.test(line);
    if(badPanel(scaled)||lowEnergy){
      info.issues.push('Amounts may use different columns or units. Check the printed decimals.');
      return {...info,ambiguous:true,values:{}};
    }
  }
  if(!amount&&((values.sat??0)>(values.fat??Infinity)+1.5||(values.sugar??0)>(values.carbs??Infinity)+1)){
    info.issues.push('Conflicting totals. Check the printed amounts.');
    return {...info,ambiguous:true,values:{}};
  }
  if(!Object.keys(values).length)info.issues.push('No clear nutrient amounts. Check the label.');
  // Keep source-derived quantities separate from directly printed ones.
  const calculated=[];
  if(values.na!=null&&readings.has('salt')&&!readings.has('na'))calculated.push('na');
  if(values.kcal!=null&&readings.has('kj')&&!readings.has('kcal'))calculated.push('kcal');
  return {...info,values,...(calculated.length?{calculated}:{}),...(values.b3!=null?{niacinEquivalent:niacinForms.has(true)}:{})};
}
export const parseLabel=text=>panelInfo(text).values;
export const bases=text=>basisInfo(normalize(text)).grams;
export function labelledGrams(text){
  const info=basisInfo(normalize(text));
  return !info.ambiguous && info.grams.length===1?info.grams[0]:null;
}
export function badPanel(v){
  if(Object.values(v).some(x=>!Number.isFinite(x)||x<0))return true;
  const mass=keys=>keys.reduce((n,k)=>n+(v[k]||0),0);
  if(v.kcal>950 || mass(['protein','fat','carbs','water'])>106)return true;
  if(v.fat!=null && mass(['sat','mono','poly','trans'])>v.fat+1.5)return true;
  if(v.sugar>v.carbs+1 || v.added>v.sugar+1 || v.added>v.carbs+1)return true;
  if(v.protein!=null && mass(Object.keys(amino))>v.protein*1.1+1)return true;
  return Object.entries(v).some(([k,n])=> n > (k==='kcal'?950:
      ['protein','fat','carbs','water','fiber','sugar','added','sat','mono','poly','trans','la','ala','his','ile','leu','lys','met','phe','thr','trp','val'].includes(k)?100:
      ['a','d','k','b7','b9','b12','se','iodine','cr','mo','retinol','folic'].includes(k)?1e8:1e5));
}
export function gtin(raw){
  const s=String(raw??'').normalize('NFKC').replace(/[\s-]/g,'');
  if(!/^(?:\d{8}|\d{12,14})$/.test(s))throw Error('Enter all 8, 12, 13 or 14 barcode digits.');
  if(/^0+$/.test(s)||[...s].reverse().reduce((n,d,i)=>n+Number(d)*(i%2?3:1),0)%10)throw Error('Enter a valid product number. Check the last digit.');
  return s;
}
