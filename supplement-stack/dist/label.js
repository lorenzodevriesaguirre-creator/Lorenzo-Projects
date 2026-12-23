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
  caffeine:['mg','caffeine|カフェイン|cafeina|cafeine|koffein'],
  salt:['mg','食塩相当量|salt|sal|sel|salz|sale'],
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
  const key=id==='d'?'d[23]?':id;
  fields[id]=[unit,(fields[id]?fields[id][1]+'|':'')+
    (id.startsWith('b')?id+'|':id==='d'?'d[23]|':'')+'(?:vitamin[ae]?|vit[.]?|ビタミン) *'+key];
}
// Panel vocabulary in the units printed on the package. Do not interpret
// a missing unit, a daily percentage, or a qualified figure as a mass.
const terms={
  sat:'of which (?:is )?saturated|gesattigte fettsauren|verzadigd vet|maettede fedtsyrer|mættede fedtsyrer|mattat fett|gord(?:uras)?[.]? saturadas|acidi grassi saturi',
  fat:'vet|fedt|grasos|matieres grasses|matiere grasse|gord[.]? totais',
  sugar:'suikers|sukkerarter|sockerarter|acucares totais|totale suikers',
  added:'acucares adicionados|ac[.]? adicionados|toegevoegde suikers',
  carbs:'kulhydrat(?:er)?|kolhydrat(?:er)?|koolhydraten|glucidos|hydraty wegl[a-z]+|weglowodany',
  protein:'eiwitten|eiwit|eiweir|proteiner|bialko',
  salt:'zout|so[lł]|sale marino',fiber:'vezels|voedingsvezels|kostfibre|fibras alimentares|fibras? alimentare|fibre alimentari|fibras|blonnik',
  trans:'gorduras trans|gord[.]? trans|acides gras trans|grasas trans',
  mono:'mono[- ]?unsaturates|einfach ungesattigte fettsauren',poly:'poly[- ]?unsaturates|mehrfach ungesattigte fettsauren',
  fe:'ijzer|jern|ferro',p:'phosphor|fosfor',mg:'magnésio',b1:'thiamin',ca:'kalcium',b2:'riboflavine'
};
for(const [id,more] of Object.entries(terms))fields[id][1]+='|'+more;
const ids=Object.keys(fields);
const num=String.raw`(?:0|[1-9]\d{0,8})(?:\.\d+)?|\.\d+`;
const scale={g:1,mg:1000,ug:1e6};
const round=v=>+v.toFixed(8);
const namePatterns=ids.map(id=>new RegExp('^(?:'+fields[id][1]+')$','iu'));
const fieldPattern=new RegExp(
  '(?<![a-z])('+ids.map(id=>fields[id][1]).join('|')+')'+
  String.raw`(?:\s*\((?:as |from )?[^\n()\d]{2,35}\))?[ \t:|]*(?:\n[ \t]*)?(${num}) *([um]?g)(?![a-z])`, 'giu');
const energyPattern=new RegExp(String.raw`(?<![\d.,])(${num}) *(kcal|kj)\b`, 'gi');
const caloriesPattern=new RegExp(String.raw`\bcalories[ \t:\n=]+(${num})(?![\d.,]|[ \t]*[%\-–~]|[ \t]+\d|\s+(?:a day|per day))`, 'gi');

function normalize(text) {
  return String(text??'').slice(0,30000).normalize('NFKC').toLowerCase()
    .replace(/[\u00ad\u200b]/g,'').replace(/(\d)\s*ℓ\b/g,'$1 l')
    .replace(/[À-ž]/gu,s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
    .replace(/\r\n?/g,'\n')
    .replace(/([ぁ-んァ-ヶ一-龯ー])[ \t]+(?=[ぁ-んァ-ヶ一-龯ー])/gu,'$1')
    .replace(/1[ \t]+(?=袋|食|個|包装|枚|本)/g,'1')
    .replace(/μg|mcg/g,'ug').replace(/([0-9])[ \t]*([mu])[ \t]+g\b/g,'$1$2g')
    // A decimal comma in a gram value (e.g. 1,250 g salt) is not
    // automatically a thousands separator. Keep 1 200 mg and 2,000 kcal.
    .replace(/\b([1-9]\d{0,2}) (\d{3})(?= *(?:[um]g|kcal|kj|calories)\b)/g,'$1$2')
    .replace(/\b([1-9]\d{0,2}),(\d{3})(?= *(?:[um]g|kcal|kj|calories)\b)/g,'$1$2')
    .replace(/(calories[ :]+)([1-9]\d{0,2}),(\d{3})\b/g,'$1$2$3').replace(/(\d),(\d)/g,'$1.$2').replace(/([ \t])[,](\d)/g,'$1.$2')
    .replace(/\b(?:per|pro|por|pour|pr\.|je)[ \t]*[1il][0o][0o][ \t]*(g|ml)\b/g,'per 100 $1')
    .replace(/(\d)\s*gram(?:men)?\b/g,'$1 g')
    .replace(/(\d)kca[l1]\b/g,'$1 kcal')
    .replace(/[ \t]+/g,' ');
}
function basisInfo(line) {
  const grams=new Set(), ml=new Set(), issues=[];
  const basis=/(?:\b(?:per|por|pour|pro|par|je|pr|par portion|porcion|porcao|serving size|serv[.] size|1 (?:container|pack(?:age)?|bottle|bar|piece))\b|1食分?|1袋|1包装|1個|1本|1枚|1箱|1パック|每|매)[ :_]*(?:(?:\d+(?:[./]\d+)? +)?(?:cups?|tbsp|tsp|slices?|pieces?|pretzels?|bars?|packs?|servings?|bottles?|containers?|scoops?|crackers?|cookies?|oz|fl oz)\.? *)?\(? *(\d+(?:\.\d+)?) *(kg|g|ml|cl|l)(?![a-z])|(\d+(?:\.\d+)?) *(kg|g|ml|cl|l) *\)? *(?:当たり|あたり)/gi;
  for(const m of line.matchAll(basis)){
    const unit=m[2]||m[4], amount=Number(m[1]||m[3])*({kg:1000,l:1000,cl:10}[unit]||1);
    if(!(amount>0&&amount<=20000)||(/\b(?:tbsp|tsp)\b/.test(m[0])&&amount>100&&!/\b[2-9]\d* (?:tbsp|tsp)/.test(m[0]))){
      issues.push('Check the printed portion size.');
      continue;
    }
    (unit.endsWith('l')?ml:grams).add(round(amount));
  }
  const paired=line.split('\n').filter(row=>/\d *[um]?g\b[ |()[\]\d.<>%]{0,18}\d *[um]?g\b/.test(row));
  const competing=/\bper (?:portion|serving|pack|bottle|container)\s*[|/,:-]?\s*(?:per )?100\s*(?:g|ml)\b|\bper 100\s*(?:g|ml)\s*[|/,:-]?\s*per (?:portion|serving|pack|bottle|container)\b/.test(line);
  // Reject unaligned, damaged or partially recognised column headings.
  const parallel=/\bper 100 (?:g|ml)\b[^\n]{0,20}\b(?:per|pro|por|je) *(?:\d+(?:\/\d+)? +)?(?:s[li]i?ce|sice|bar|stuck|porcion|portion|serving|pots?|cups?|tubs?|pieces?|pouches?|packs?|containers?|bottles?|cartons?|bag|bowl)\b|\b100 *(?:g|ml) *[|] *\d+ *(?:g|ml) *(?:[|[]|%|\bri\b)/.test(line);
  if(parallel||competing||grams.size+ml.size>1||paired.length>=2||/per (?:serving|portion)[\s\S]{0,1500}\n\s*per (?:container|pack|bottle)/i.test(line)||/per (?:serving|portion)\s*\|?\s*per (?:container|pack|bottle)|% *dv\*?\s*% *dv/i.test(line))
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
    if(hits.length!==2||hits[0][2]!==hits[1][2])continue;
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
export function panelInfo(text){
  // The adult reference intake printed beneath a European table is
  // neither a portion nor an independent measurement of product energy.
  const line=normalize(text).replace(/\b8400 *kj *[\/(] *2000 *kcal\b|\b2000 *kcal *[\/(] *8400 *kj\b/g,' ');
  const info=basisInfo(line), values={}, readings=new Map();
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
  const content=line.replace(/([a-zß]) +(per|pro|pr[.]?|por|pour|je) +100 *(?:g|ml)\b/gu,'$1 ')
    .replace(/([a-z]) +\(([um]?g)\) *[:|]? *(\d+(?:\.\d+)?)(?![\d.%]|[ \t]*(?:[um]?g\b|%))/g,'$1 $3 $2');
  for(const match of content.matchAll(fieldPattern)){
    const [,name,raw,unit]=match;
    const key=ids[namePatterns.findIndex(pattern=>pattern.test(name))];
    if(!key)continue;
    const after=content.slice(match.index+match[0].length).trimStart();
    if(key==='fat'&&/(?:fett|gesattigte|verzadigd|saturadas?|gorduras|mattat|trans) $/.test(content.slice(0,match.index)))continue;
    if(key==='b9'&&!/^dfe\b/.test(after))continue;
    if(key==='a'&&!/^rae\b/.test(after))continue;
    if((key==='sugar'&&/(?:added|no) $/.test(content.slice(0,match.index)))||
       (key==='fat'&&/(?:saturated|trans|unsaturated|of which) $/.test(content.slice(0,match.index))))continue;
    if(/^(?:[-~–～〜—]|to\b)\s*\d/.test(after))continue;
    add(key,Number(raw)*scale[fields[key][0]]/scale[unit]);
  }
  for(const m of line.matchAll(/\b(?:includes|incl\.)\s*(0(?:\.\d+)?|[1-9]\d*(?:\.\d+)?) *g +added sugars?/g))add('added',+m[1]);
  for(const m of line.matchAll(energyPattern)){
    if(/(?:[<>≤≥~～〜–—−\-]|\bto|less than)\s*$/.test(line.slice(Math.max(0,m.index-24),m.index)))continue;
    add(m[2],+m[1]);
  }
  for(const m of line.matchAll(caloriesPattern))add('kcal',+m[1]);
  for(const [,kj,raw,unit] of ambiguousEnergy){
    const kcal=+raw;
    if(/^(?:k[a-z]al|kc[a-z]l|kca[a-z]|kal|kcl|kca)$/.test(unit)&&
        Math.abs(+kj/4.184-kcal)<=Math.max(1,kcal*.025)){
      add('kcal',kcal);
      info.issues.push('Check the energy units against the printed label.');
    }else{
      blockedEnergy=true;
      info.issues.push('Two energy amounts detected. Check the kcal entry.');
    }
  }
  for(const [key,set] of readings){
    if(set.size>1){info.issues.push('Conflicting '+key+' amounts. Check the label.');continue}
    const [n]=set;
    if(key==='kj'){
      if(!blockedEnergy&&!readings.has('kcal'))values.kcal=+(n/4.184).toFixed(6);
    }else if(key==='salt'){
      // Japan MEXT salt equivalent uses 2.54, explicitly EU/UK panels use 2.5.
      if(!readings.has('na'))values.na=Math.round(n/(/\b(?:eu|uk|sel|salz|sale|zout|fedt|kohlenhydrate|suikers|kulhydrater|of which|typical values|hidratos de carbono|acides gras)\b/.test(line)?2.5:2.54));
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
  return {...info,values};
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
  if(!/^(?:\d{8}|\d{12,14})$/.test(s)||/^0+$/.test(s)||[...s].reverse().reduce((n,d,i)=>n+Number(d)*(i%2?3:1),0)%10)throw Error('Enter a valid product number. Check the last digit.');
  return s;
}
