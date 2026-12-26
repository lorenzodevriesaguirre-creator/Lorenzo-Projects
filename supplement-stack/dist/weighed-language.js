// Normalize the grammar of an ingredient list. Do not translate an unknown
// food by dropping adjectives. Every item must have its own explicit mass.
const unit = String.raw`(?:kilograms?|chilogramm[oi]|kg|ett[oi]|grams?|gramm[oi]|グラム|キログラム|g|ounces?|oz|pounds?|lbs?)`;
const quantity = String.raw`(\d+(?:[.,]\d+)?|[.]\d+)\s*(${unit})(?![A-Za-z])`;
const measure = new RegExp(quantity,'giu');
const mass = new RegExp('^'+quantity+'$','iu');
import {preparationTerms} from './weighed-terms.js?v=20b';
const definitions = new Map();
for (const [code,names,note] of preparationTerms) {
  for (const name of names.split('|')) definitions.set(name,{code,note,regional:true});
}
// Compose complete preparation names from closed sets. No qualifier is discarded.
function forms(code,names,note){
  for(const name of names)if(!definitions.has(name))definitions.set(name,{code,note,regional:true});
}
for(const [code,en,jp] of [
  ['uk13504',['broccoli','green broccoli','broccoli florets','green broccoli florets'],['ブロッコリー']],
  ['ch1025',['spinach','spinach leaves'],['ほうれん草','ほうれんそう']],
  ['ch1002',['carrot','carrots'],['にんじん','人参']]
]){
  forms(code,[...en.flatMap(n=>['steamed '+n,n+' steamed',n+' cooked by steaming']),
    ...jp.flatMap(n=>['蒸した'+n,'蒸し'+n,n+'の蒸し物'])],
    'Steamed edible portion. Added fat, sauce and salt excluded.');
}
const drained=['drained','drained solids'];
const rinsed=['drained and rinsed','rinsed and drained','drained then rinsed','rinsed after draining'];
const liquid=['with liquid','including liquid','including the liquid','including the canning liquid'];
for(const n of ['chickpeas','garbanzo beans','spinach']){
  const greens=n==='spinach';
  for(const name of ['canned '+n,'tinned '+n,n+' from a can']){
    forms(greens?'11461':'16358',drained.flatMap(q=>[name+' '+q,q+' '+name]),'Canned solids, weighed drained.');
    forms(greens?'11459':'16058',liquid.map(q=>name+' '+q),'Canned solids and packing liquid, weighed together.');
    if(!greens)forms('16359',rinsed.flatMap(q=>[name+' '+q,q+' '+name]),'Canned solids, weighed drained and rinsed.');
  }
}
for(const [code,medium,italian] of [
  ['15121','water','al naturale'],['15119','oil','in olio'],['uk16417','sunflower oil',"all'olio di girasole"]
]){
  const names=[];
  for(const term of ['scolato','sgocciolato'])names.push('tonno '+term+' '+italian,'tonno '+italian+' '+term);
  for(const prefix of ['canned','tinned'])for(const type of ['tuna','light tuna']){
    const full=prefix+' '+type+' in '+medium;
    names.push('drained '+full,full+' drained');
  }
  forms(code,names,'Canned tuna in '+medium+', weighed drained. Species and retained packing liquid can vary.');
}
// Eligibility is exact whole-name matching. Do not delete any adjectives.
function weighedForms(anchor, names) {
  const source = definitions.get(anchor);
  if (source) forms(source.code, names, source.note);
}
for (const [names,ending,dry,cooked] of [
  [['pasta','pasta di semola','pasta di grano duro'],'a','pasta di semola secca','pasta di semola cotta'],
  [['penne'],'e','penne secche','penne cotte'],
  [['spaghetti','rigatoni','fusilli'],'i','spaghetti secchi','spaghetti bolliti'],
  [['pasta integrale'],'a','pasta integrale cruda','pasta integrale cotta'],
  [['spaghetti integrali'],'i','spaghetti integrali crudi','spaghetti integrali cotti'],
  [['penne integrali'],'e','penne integrali crude','penne integrali cotte'],
  [['riso bianco','riso basmati'],'o','riso basmati crudo','riso basmati cotto'],
  [['riso integrale'],'o','riso integrale pesato a crudo','riso integrale bollito']
]) {
  for (const [anchor,stem,when] of [[dry,'crud','prima'],[cooked,'cott','dopo']]) {
    const prep = stem+ending, weighed = 'pesat'+ending;
    const suffixes = ['a '+stem+'o','da '+prep,'peso '+stem+'o',weighed+' '+prep,
      weighed+' a '+stem+'o',weighed+' da '+prep, weighed+' '+when+' la cottura',weighed+' '+when+' cottura'];
    weighedForms(anchor,names.flatMap(n=>suffixes.flatMap(s=>[n+' '+s,n+' ('+s+')'])));
  }
}
for(const [anchor,names] of [
  ['茹でたうどん',['うどん']],['茹でた中華麺',['中華麺']],['茹でたそば',['そば','蕎麦']],
  ['茹でたそうめん',['そうめん','素麺']],['茹でたパスタ',['パスタ','スパゲッティ','スパゲティ']]
]) {
  weighedForms(anchor,names.flatMap(n=>['ゆで','茹で'].flatMap(v=>[
    v+'た'+n,v+'上がりの'+n,v+'た後の'+n,n+'('+v+')',n+'('+v+'後)',n+'('+v+'た後)',n+'('+v+'上がり)'
  ])));
}
weighedForms('炊飯後の白米',['白米','精白米','白ごはん','白ご飯','ご飯','ごはん'].flatMap(n=>[
  '炊いた'+n,'炊飯後の'+n,'炊いた後の'+n,n+'(炊飯後)',n+'(炊いた後)'
]));
for(const [anchor,names] of [['鶏むね肉',['鶏むね肉','鶏胸肉']],['鶏もも肉',['鶏もも肉','鶏モモ肉']]]) {
  for(const skin of ['皮なし','皮付き']) for(const heat of ['焼き','生']) {
    const verb=heat==='焼き'?'焼いた':'生の';
    weighedForms(anchor+'('+skin+'・'+heat+')',names.flatMap(n=>[
      verb+skin+'の'+n,verb+skin+n,verb+n+'('+skin+')',skin+'の'+verb+n,skin+n+'('+heat+')',
      n+'('+heat+'・'+skin+')',n+'('+skin+' '+heat+')',n+'('+heat+' '+skin+')'
    ]));
  }
}

// Cutting does not establish cooking, oil, peel removal or canning.
// Match the entire phrase and preserve preparation and edible portion.
for(const [code,names,description] of [
 ['09003',['apple with skin','unpeeled apple','mela con buccia','皮付きりんご','皮付きリンゴ'],'Apple with skin'],
 ['09004',['peeled apple','mela sbucciata','mele sbucciate'],'Peeled apple'],
 ['09040',['banana','bananas','banane','バナナ'],'Banana, flesh only'],
 ['09252',['pear','pears','pera','pere'],'European pear'],
 ['09316',['strawberry','strawberries','fragole','いちご','イチゴ'],'Strawberry'],
 ['11529',['tomato','tomatoes','pomodoro','pomodori','トマト'],'Red tomato'],
 ['11124',['carrot','carrots','carote crude','carota cruda','にんじん','人参'],'Carrot'],
 ['11205',['cucumber with peel','unpeeled cucumber','cetrioli con buccia','cetriolo con buccia','きゅうり','キュウリ'],'Cucumber with peel'],
 ['11477',['zucchini','zucchina cruda','zucchine crude','ズッキーニ'],'Zucchini with skin'],
 ['11282',['onion','onions','cipolla cruda','cipolle crude','玉ねぎ','たまねぎ'],'Onion'],
 ['09037',['avocado','avocados','アボカド'],'Avocado, flesh only'],
 ['11109',['cabbage','green cabbage','cavolo cappuccio crudo','キャベツ'],'Green cabbage'],
 ['11090',['broccoli','broccoli crudi','ブロッコリー'],'Broccoli']
]){
 const terms=[];
 for(const n of names){
   if(/[ぁ-龯ァ-ヿ]/u.test(n)){
     for(const cut of ['薄切り','輪切り','角切り','千切り','細切り','みじん切り','スライス']){
       terms.push(cut+'の'+n,cut+n,n+'の'+cut,n+'('+cut+')',cut+'した'+n);
     }
     continue;
   }
   if(/^(?:mela|mele|banan[ae]|per[ae]|fragole|pomodor[oi]|carot[ae]|cetriol[oi]|zucchin[ae]|cipoll[ae]|avocado|cavolo|broccoli)\b/u.test(n)){
     for(const cut of ['a dadini','a cubetti','a pezzi','a fettine','a fette','a spicchi','a rondelle','a julienne'])terms.push(n+' '+cut);
     if(/crude$/u.test(n))terms.push(n+' grattugiate',n+' tagliate fini');
   }
   if(!/^(?:mela|mele|banane|per[ae]|fragole|pomodor[oi]|carot[ae]|cetriol[oi]|zucchin[ae]|cipoll[ae]|cavolo)\b|crudi/u.test(n)){
     for(const prep of ['raw ','fresh ','']){
       for(const cut of ['diced','sliced','thinly sliced','chopped','cubed','shredded','grated'])
         terms.push(cut+' '+prep+n,prep+cut+' '+n);
       for(const cut of ['slices','cubes','pieces'])terms.push(prep+n+' '+cut);
     }
   }
 }
 forms(code,terms,'Raw edible weight · '+description+'. Seasoning and dressing excluded.');
}


const preparation = name => definitions.get(name.toLowerCase());
const invalid = /[?<>:=%&+~×⁄/]|(?:\d|\b)(?:kcal|calories?|serving|porzion[ei])\b|\b(?:or|either|without|except|minus|substitute|mock|instead|left|leftovers?|remaining|excluding|estimated|around|about|each|uncertain|roughly|total[eis]?|diviso|senza|circa|per|oppure|avanzo|avanzati|mangiato|half|quarter|with|con|di cui|for two|shared|only|some|approximately)\b|残[しりっ]|あたり|約|ずつ|合計|推定|分け|半分|かけら|抜き|以外/iu;

function decodePiece(part) {
  // A measured amount may precede the food, follow it, or be in parentheses.
  const s = part.trim().replace(/\(\s*([^()]+)\s*\)/gu,(all,t)=>mass.test(t.trim())?' '+t.trim()+' ':all).trim();
  const amounts = Array.from(s.matchAll(measure));
  if (amounts.length !== 1) return;
  const [match] = amounts;
  const left = s.slice(0,match.index).trim();
  const right = s.slice(match.index+match[0].length).trim();
  if ((!left && !right) || (left && right)) return;
  let label=left ? left.replace(/を$/u,'').replace(/\s*[:：]\s*$/u,'')
    : right.replace(/^(?:(?:di|of|del|della|delle|dei|degli|dello)\s+|dell['’]|の)/iu,'');
  label=label.trim().replace(/[’‘]/g,"'").replace(/\s+/gu,' ');
  // Whitespace next to a Japanese preparation tag is typographic only.
  // Never remove the qualifier itself, or fall back to a generic food.
  const compact=label.replace(/([ぁ-龯ァ-ヿ]) +\(/gu,'$1(');
  if(compact!==label&&preparation(compact))label=compact;
  if (!label || label.length>110 || (!preparation(label) && invalid.test(label)) || /[0-9]|^[+.,–—-]|(?:^|\s)(?:e|ed|and|o|più)$|(?:のみ|なしで|少々|ぐらい)$/iu.test(label)) return;
  if (/^[1-9]\d*[.,]\d{3}$/u.test(match[1])) return;
  const factor=/^(?:kg|chilo|kilo|キロ)/iu.test(match[2])?1000:/^ett/i.test(match[2])?100:
    /^o/i.test(match[2])?28.349523125:/^[lp]/i.test(match[2])?453.59237:1;
  const grams=Number(match[1].replace(',','.'))*factor;
  if (!(grams>=.01 && grams<=20000)) return;
  return {name:label, grams, match:preparation(label)};
}

// A missing comma is recoverable only for a uniform series of explicit
// weights and existing preparation aliases. Never split inside a food name.
function joinedPieces(text){
  const hits=Array.from(text.matchAll(measure));
  if(hits.length<2||hits.length>12)return;
  const end=m=>m.index+m[0].length;
  const first=hits[0].index===0;
  if(first===(end(hits.at(-1))===text.length))return;
  const out=[];
  for(const [i,m] of hits.entries()){
    const start=first?m.index:i?end(hits[i-1]):0;
    const stop=first?hits[i+1]?.index??text.length:end(m);
    let part=text.slice(start,stop);
    if(first&&i+1<hits.length){
      if(!/[\sと・]$/u.test(part))return;
      part=part.trim().replace(/(?<=[ぁ-龯ァ-ヿ)])\s*[と・]$/u,'');
    }
    if(!first&&i&&!/^\s/u.test(part))return;
    const item=decodePiece(part);
    if(!item?.match)return;
    out.push(item);
  }
  return out;
}

export function weighedPieces(input) {
  if(typeof input!=='string'||input.length>1500||/[½¼¾⅐-⅞]/u.test(input))return;
  let text=input.normalize('NFKC').trim()
    .replace(/^(?:(?:for (?:breakfast|lunch|dinner|a snack)|a (?:pranzo|cena|colazione)|(?:il )?mio (?:pranzo|pasto)|pranzo|cena|colazione|breakfast|lunch|dinner|ingredients?|ingredienti)(?:\s*[:,]\s*|\s+))/iu,'')
    .replace(/^(?:(?:i (?:ate|had|weighed)|i've eaten|ho (?:mangiato|pesato|consumato))(?:\s*[:,]\s*|\s+))/iu,'')
    .replace(/^(?:朝食|昼食|夕食|朝ごはん|昼ごはん|晩ごはん|お昼|食べたもの)(?:は|に|[:：])\s*/u,'')
    .replace(/(?:を)?(?:食べました|食べた|摂取しました|いただきました|いただいた|です)[。.]?$/u,'')
    .replace(/[。.]\s*$/u,'').trim();
  if (!text || /[⁄/×=~〜～]|(?:^|\s)[+-]\s*\d+\s*[–-]\s*\d|(?:\d)\s*(?:x|[-–—])\s*\d|(?:^|[\s,;])-\s*\d/iu.test(text))return;
  // Reorder only an explicit liquid-inclusive canned weight. No can-to-drained conversion.
  const tinned=String.raw`(?:(?:canned|tinned) (?:chickpeas|garbanzo beans|spinach)|(?:chickpeas|garbanzo beans|spinach) from a can)`;
  const mid=text.match(new RegExp('^('+tinned+') +'+quantity+' +(including (?:the )?(?:canning )?liquid)$','iu'));
  if(mid&&preparation(mid[1]+' '+mid[4]))text=mid[2]+' '+mid[3]+' '+mid[1]+' '+mid[4];
  const punctuation=text.match(new RegExp('^('+tinned+'), *([^,]+), *'+quantity+'$','iu'));
  if(punctuation&&preparation(punctuation[1]+' '+punctuation[2]))text=punctuation[3]+' '+punctuation[4]+' '+punctuation[1]+' '+punctuation[2];
  // Do not split the と in a food name such as とり肉, or a comma in 12,5 g.
  text=text.replace(/((?:\d\s*(?:kg|g|キログラム|グラム)|\)))\s*と\s*/giu,(all,amount,index,s)=>{
      const last=s.slice(0,index).split(/[、,;+]/u).at(-1);
      return /[ぁ-龯ァ-ヿ]/u.test(last) ? amount+'、' : all;
    })
    .replace(/(?:、|,|;)\s*(?:and|e|ed)\s+/giu,';')
    .replace(/(?:、|,|;)\s*(?:および|及び|それと|あと)\s*/gu,';')
    .replace(/(\d\s*(?:グラム|kg|g))\s*・/giu,'$1、');
  const groups=text.split(/\s*(?:\r?\n|;|、|[+]|(?<!\d),|,(?!\d))\s*/iu);
  if (groups.length>40 || groups.some(x=>!x.trim()))return;
  const out=[];
  for (const group of groups) {
    const named = decodePiece(group);
    if (named?.match) { out.push(named); continue; }
    const joined=joinedPieces(group);
    if(joined){out.push(...joined);continue;}
    const parts=group.split(/\s+(?:and|e|ed|più|plus|con|with)\s+/iu);
    for(const part of parts){
      const item=decodePiece(part);
      if (!item || (!item.match && /抜き|なし/u.test(item.name))) return;
      out.push(item);
    }
  }
  if(out.length>0 && out.length<=40)return out;
}
