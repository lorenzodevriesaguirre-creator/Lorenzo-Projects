// Ordinary liquid cow's milk only. Per 100 g, cross-checked against the
// shipped world tables in test-dairy-profile.mjs. See tools/dairy-profile.md.
// Keep the small projection here to avoid a full database load on a photo.
const fields=['ca','p','mg','potassium','zn','b1','b2','b5','b6','b12'];
const rows={
  uk12320:[110,87,11,140,.4,.04,.18,.32,.04,.2],
  uk12314:[110,90,11,150,.4,.04,.18,.33,.05,.2],
  uk12554:[102,92,10,148,.3,.04,.17,.41,.02,.6],
  uk12596:[120,96,11,157,.5,.03,.23,.58,.06,.9],
  uk12313:[120,94,11,156,.4,.03,.24,.68,.06,.9],
  uk12307:[125,96,11,162,.5,.03,.22,.50,.06,.8],
  jp13003:[110,93,10,150,.4],
  jp13006:[100,97,10,150,.4]
};
const densityURL='https://www.fao.org/fileadmin/templates/food_composition/documents/density_DB_v2_0_01.pdf#page=13';
const types={
  whole:{density:1.030,fat:[2.9,4.4],uht:'uk12320',regular:'uk12596',jp:'jp13003'},
  semi:{density:1.034,fat:[.8,2.1],uht:'uk12314',regular:'uk12313'},
  skim:{density:1.033,fat:[0,.5],uht:'uk12554',regular:'uk12307',jp:'jp13006'}
};
const clean=s=>String(s??'').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')
  .replace(/['’]/g,'').replace(/[-‐‑–—]/g,' ').replace(/\s+/g,' ').trim();
const blocked=[
  /\b(?:fortifi\w*|enrich\w*|enriq\w*|vitamin\w*|minerals?|arricch\w*|angereichert|calci\w*|ferro|hierro|iron|protei\w*|whey|siero|soro|isolate|casein\w*|supplement\w*|suplement\w*|ultra ?filter\w*|ultra ?filtrad\w*|lactos\w*|lattos\w*|laktos\w*|lactas\w*|delactos\w*|senza|sans|sem|sin|free|zero|adicionado|adicionada|added|balance|lactea|enhanced|enriquecimento)\b/,
  /\b(?:plant\w*|vegetal\w*|alternativ\w*|vegan\w*|frut\w*|mango|boba|peach|pumpkin|soy\w*|soja|soia|oat\w*|ave\w*|hafer|rice|arroz|riso|riz|reis|almond\w*|amendo\w*|mand\w*|nuts?|nutmilk|nutella|noci|noix|cashew|pea|peanut|pistac\w*|hazelnut|coco\w*|kokos\w*|sesame|hemp|flax|goat\w*|capr\w*|cabra|chevre|zieg\w*|buffal\w*|bufal\w*|sheep\w*|pecor\w*|ovelha|brebis|schaf\w*|camel\w*|ewe|ovine|caprine|mare|tiger|zebra|yak|reindeer|paste|milkshake|malted|spiced|maple|chia|shea|hazel|beverage|imitation|donkey|human|breast|infant\w*|toddler|baby|formula)\b/,
  /\b(?:drink|bevanda|bebida|boisson|shake|smoothie|flavo\w*|gusto|sabor\w*|arom\w*|sweet\w*|ado[cç]\w*|sugar\w*|acucar\w*|zuccher\w*|honey|miele|mel|malt\w*|choc\w*|ciocc\w*|cacao|cocoa|cacau|vanil\w*|baunilha|banana|strawberr\w*|morango|fragola|berry|coffee|caf\w*|kaffee|espresso|cappuccino|mocha|tea|te|matcha|chai|yog\w*|iog\w*|kefir|ferment\w*|sour|butter\w*|cheese|powder\w*|condens\w*|evapor\w*|concentr\w*|raw|cru\w*|crudo|cream|panna|dessert|bread|cake|biscuit|cookie|cereal|sauce|soup|substitute|non ?dairy|without|mix|blend|plus)\b/,
  /豆乳|豆由来|大豆|アーモンド|オーツ|植物|山羊|ヤギ|羊|水牛|チョコ|ココア|プリン|はちみつ|蜂蜜|ジャージー|濃厚|乳製品|クリーム|いちご|イチゴ|苺|抹茶|紅茶|コーヒー|珈琲|カフェ|ラテ|バナナ|フルーツ|砂糖|加糖|乳飲料|乳酸|発酵|ヨーグルト|練乳|粉乳|ミルク|プロテイン|たんぱく|タンパク|増量|強化|乳糖|カルシウム|ビタミン|鉄分|調製|不使用|配合|加工乳|無乳|[+＆&]/
];
const bands={
  semi:/\b(?:semi ?skimmed|partly skimmed|low fat|reduced fat|semi ?desnatad[oa]|semi ?descremad[ao]|parzialmente scremato|demi ecreme|fettarme?)\b|低脂肪/,
  skim:/\b(?:skim(?:med)?|non ?fat|fat free|desnatad[oa]|descremad[ao]|scremato|ecreme|magermilch)\b|脱脂乳|無脂肪/,
  whole:/\b(?:whole|full fat|integral|entera|intero|entier|vollmilch)\b|普通牛乳|成分無調整/
};
const uht=/\b(?:uht|long life|longa vida|lunga conservazione|ultra ?pasteuri[sz]\w*|ultra ?high temperature)\b|ロングライフ/;
const pasteurised=/\b(?:pasteuri[zs]\w*|pastorizzat[oa]|pasteurizad[oa])\b|低温殺菌/;
const label=/\b(?:milk|leite|latte|leche|lait|milch|vollmilch|magermilch)\b|牛乳|脱脂乳/;
const prep=/\b(?:fresh|fresco|fresca|frais|plain|organic|organico|biologico|bio|homogeni[zs]\w*|omogeneizzato|homogeneizad[oa]|dairy|cows?|vaccino|de vaca|de vache|100%|fat)\b/g;
const has=(bag,k)=>bag===true||(Array.isArray(bag)?bag.includes(k):bag&&typeof bag==='object'&&Object.hasOwn(bag,k));
const between=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
function identify(title,values){
  let s=clean(title).toLowerCase();
  if(!label.test(s))return;
  const jp=/牛乳|脱脂乳/.test(s);
  const high=uht.test(s);
  s=s.replace(uht,' ');
  const mild=pasteurised.test(s);
  if(high&&mild)return;
  s=s.replace(pasteurised,' ');
  const generic=jp||/\b(?:cows? milk|latte vaccino|leite de vaca|leche de vaca|lait de vache)\b/.test(s);
  const named=[];
  // Consume the longest fat phrase first so 'semi-skimmed' is not 'skimmed'.
  for(const [kind,pattern] of Object.entries(bands)){
    if(pattern.test(s)){named.push(kind);s=s.replace(pattern,word=>/milch$/.test(word)?' milch ':word==='普通牛乳'?'牛乳':word==='脱脂乳'?'脱脂乳':' ');}
  }
  if(named.length>1||!named.length&&!generic)return;
  const type=named[0]||'whole';
  if(!between(values.fat,...types[type].fat))return;
  // A declared percentage must describe the same milk as the nutrient row.
  s=s.replace(/\b100\s*%/g,' ');
  const percent=s.match(/\d+(?:[.,]\d+)?\s*%/);
  if(percent){
    if(Math.abs(parseFloat(percent[0].replace(',','.'))-values.fat)>.25)return;
    s=s.replace(percent[0],' ');
  }
  s=s.replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|cl|l|litres?|liters?)\b/g,' ')
    .replace(prep,' ').replace(/(?:成分無調整|低温殺菌|普通|おいしい|美味しい|生乳|無調整)/g,' ')
    .replace(/[()]/g,' ').replace(/\s+/g,' ').trim();
  // Allow a short brand or origin before a complete product name only.
  // Unknown text following milk could describe an entirely different food.
  s=s.replace(label,'#').trim();
  if(!s.endsWith('#')||label.test(s))return;
  const prefix=s.slice(0,-1).trim();
  if(prefix&&!jp&&!high&&!mild&&!generic&&!/\b(?:leite|latte|leche|lait|milch)\b/.test(clean(title).toLowerCase()))return;
  if(prefix&&!(jp?/^[\p{sc=Han}\p{sc=Katakana}ー]{1,12}$/u:/^[a-z]{2,22}(?: [a-z]{2,18})?$/).test(prefix))return;
  return {type,high,mild,jp};
}
function consistent(v){
  if(!between(v.kcal,29,78)||!between(v.protein,2.8,3.95)||!between(v.carbs,4.1,5.6))return false;
  if((v.water??0)+v.carbs+v.fat+v.protein>106||['sat','mono','poly','trans'].reduce((n,k)=>n+(v[k]??0),0)>v.fat+.35)return false;
  if(Math.abs(v.kcal-4*(v.protein+v.carbs)-9*v.fat)>5)return false;
  if(v.sugar!=null&&!between(v.sugar,3.8,v.carbs+.12))return false;
  if(v.added>0||v.fiber>0||v.sat>v.fat+.1||v.trans>v.fat+.1||v.na>85||v.ca>155||v.d>.2||v.b12>1.4||v.retinol>75)return false;
  return Object.values(v).every(n=>n==null||Number.isFinite(n)&&n>=0);
}
// Units in a photographed nutrition table are not product claims. Keep
// claims and ingredient sections intact, especially fortification language.
function panelContext(text){
  return String(text??'').split(/\r?\n/).map(line=>{
    const row=clean(line).toLowerCase();
    if(/^acucares? (?:totais|adicionados)\s*\(\s*[g9]\s*\)?[ 0|.,]*$/.test(row))return '';
    return /^(?:proteins?|proteinas?|proteines?|proteine|calci(?:o|um)|sugars?|total sugars?|acucares? totais|zuccheri|たんぱく質|タンパク質|カルシウム)\s*(?:\(\s*m?g\s*\)|\d+(?:[,.]\d+)?\s*m?g)(?:[\d\s|,.:%[\]]*)$/u.test(row)?'':row;
  }).join(' ');
}
const protectedFields=['manual','typed','printed','scanned','confirmedKeys','published','calculated','estimated','traces',
  'upperBounds','unquantified','conflicts','partial','panelMinerals','panelPhotos','unknown'];
export function enrichDairy(item,{context='',freshVolume=false}={}){
  if(!item||item.basisUnit!=='ml'||!between(item.ml,.01,20000)||item.servings!=null||
     item.restaurant||item.code||item.match||item.fortified||!item.values||typeof item.name!=='string')return item;
  // A fresh provider volume carries a legacy mass-matching guard. Explicit
  // rejections on saved food continue to disable every automatic estimate.
  if(item.noAutoMatch&&!(freshVolume===true&&item.providerEstimate===true&&!item.confirmed&&
      !item.userWeight&&item.ml===item.grams&&!item.manual?.length&&!item.typed?.length))return item;
  const v=item.values;
  if(!consistent(v)||item.name.length>180)return item;
  const ingredients=Array.isArray(item.ingredients)?item.ingredients.map(x=>x?.name??x).join(' '):item.ingredients;
  const evidence=clean([item.name,ingredients,panelContext(item.labelText),item.description,item.note,panelContext(context)].filter(Boolean).join(' '))
    .toLowerCase().replace(/\bfat free\b/g,'skim');
  // An actual ingredient list must describe just the milk. Added minerals,
  // stabilisers or other ingredients can alter the reference composition.
  if(ingredients){
    const list=clean(ingredients).toLowerCase().replace(/\b100\s*%/g,' ')
      .replace(uht,' ').replace(pasteurised,' ').replace(prep,' ')
      .replace(/\b(?:whole|skimmed|skim|semi skimmed|integral|intero|entera|entier|parzialmente scremato|scremato|desnatad[oa]|descremad[oa])\b/g,' ')
      .replace(/[().\s]/g,'');
    if(!/^(?:milk|leite|latte|leche|lait|milch|生乳(?:国産|北海道産)?|牛乳)$/.test(list))return item;
  }
  if(blocked.some(re=>re.test(evidence)))return item;
  const id=identify(item.name,v);
  if(!id)return item;
  const {type,high,mild,jp}=id;
  // Context may refute the identified fat band, never supply it.
  let qualifiers=evidence;
  for(const [kind,pattern]of Object.entries(bands)){
    if(kind!==type&&pattern.test(qualifiers))return item;
    qualifiers=qualifiers.replace(new RegExp(pattern.source,'g'),' ');
  }
  if(high&&pasteurised.test(evidence.replace(new RegExp(uht.source,'g'),' '))||mild&&uht.test(evidence))return item;
  const profile=types[type];
  const code=high?profile.uht:jp&&profile.jp||profile.regular;
  const japanese=code.startsWith('jp');
  const values={...v},keys=[];
  for(const [i,k]of fields.entries()){
    if(i>=5&&(!high&&!mild||japanese))break; // Heat treatment uncertain, minerals only.
    if(Object.hasOwn(v,k)||protectedFields.some(flag=>has(item[flag],k)))continue;
    values[k]=Number((rows[code][i]*profile.density).toFixed(6));
    keys.push(k);
  }
  if(!keys.length)return item;
  const citation=japanese?'MEXT 2023 · '+code.slice(2):'UK CoFID 2021 · '+code.slice(2,4)+'-'+code.slice(4);
  const url=japanese?'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html':'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid';
  const kind={whole:'whole',semi:'semi-skimmed',skim:'skimmed'}[type];
  return {...item,values,match:{method:'Milk estimate',keys,code,url,densityURL,
    name:(high?'UHT ':mild?'Pasteurised ':'Plain ')+kind+' milk · per 100 ml',
    source:citation+' · FAO/INFOODS '+profile.density.toFixed(3)+' g/ml'}};
}
