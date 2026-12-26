import {rankedSpelling} from './identities.js?v=21n';
import {exactFood} from './composition.js?v=21u';
import {officialDrink,namedDrink} from './evidence.js?v=21u';

import menu from './menu-jp.js?v=18';
const restaurant=/\bzetteria\b|ゼッテリア/i;
export function servingsFor(text){
  const plain=text.normalize('NFKC').toLowerCase().trim();
  if(!restaurant.test(plain))return;
  // Only remove standalone lookup requests and explicit no-side notes.
  // An unrecognised modifier, missing size or extra food invalidates a row.
  const key=plain.replace(/^(?:i (?:had|ate|ordered) )/,'')
    .replace(/(?:^|\s)(?:(?:at|from) )?zetteria(?:['’]s)?(?: in japan| japan)?(?=\s|[.]|$)/,' ')
    .replace(/ゼッテリア(?:の)?/,'')
    .replace(/[.]\s*(?:please )?(?:look up|check|search for) (?:the )?(?:official )?(?:japanese )?(?:menu|nutrition)(?: for the whole burger)?(?=\.|$)/,'')
    .replace(/(?:[.]?\s*no (?:fries|sides|toppings or sides))?[.]?$/,'')
    .replace(/\bsupreme\s+(?=beef burger)/,'')
    .replace(/zeppin (double|triple) /,'$1 zeppin ')
    .replace(/(zeppin |^|kids )cheese burger/,'$1cheeseburger')
    .replace(/french fries/,'fries').replace(/\s+/g,' ').trim();
  const m=key.match(/^(?:(one|two|half|a|an|\d+(?:\.\d+)?)\s*(?:[x×]\s*)?)?(.+)$/);
  if(!m)return;
  const rowFor=name=>menu.find(([jp,en])=>jp.toLowerCase()===name.replace(/\s+/g,'')||en.toLowerCase()===name.replace(/burgers$/,'burger'));
  const exact=rowFor(key);
  const n=exact?1:({one:1,two:2,half:.5,a:1,an:1})[m[1]]??Number(m[1]||1);
  if(!(n>=.01&&n<=100))return;
  const row=exact||rowFor(m[2]);
  if(!row)return;
  const [jp,en,kcal,protein,fat,carbs,salt]=row;
  return {name:'Zetteria '+en,basisUnit:'serving',servings:n,noAutoMatch:true,calculated:['na'],
    values:{kcal,protein,fat,carbs,na:salt*1000/2.54},source:'Menu nutrition · Zetteria Japan · '+jp+' · 16 Dec 2026 · '+salt+' g salt per serving, sodium calculated',
    note:'One menu serving · weight unpublished',url:'https://images.zensho.co.jp/materials/zetteria/allergen/nutrition.pdf'};
}
export function menuOrder(text){
  if(!restaurant.test(text))return;
  const pieces=text.split(/\s*(?:\s+(?:and|with|plus)\s+|[+,、;])\s*/i);
  if(pieces.length>12||pieces.some(x=>!x))return;
  const rows=pieces.map((part,i)=>servingsFor(i&&!restaurant.test(part)?'Zetteria '+part:part));
  if(rows.every(Boolean))return rows;
}
const qty=String.raw`(?:(\d+)\s*(?:x|×)\s*)?(\d+(?:[.,]\d+|\/\d+)?|[.]\d+)\s*(kilogram(?:me)?s?|kg|gram(?:me)?s?|g|oz|ounces?|lb[s]?|pounds?|グラム|キログラム)`;
const front=new RegExp('^'+qty+'(?:\\s+(?:of\\s+)?|(?=[ぁ-龯ァ-ヿ]))(.+)$','iu');
const back=new RegExp('^(.+?)(?:\\s+|(?<=[ぁ-龯ァ-ヿ]))'+qty+'$','iu');
function portion(s){
  const a=front.exec(s), b=!a&&back.exec(s);
  if(!a&&!b)return;
  const [count='1',amount,unit,raw]=a?a.slice(1):[...b.slice(2),b[1]];
  if(/^[1-9]\d*[.,]\d{3}$/.test(amount))return;
  const [n,d=1]=amount.replace(',','.').split('/').map(Number);
  const factor=/^k|^キ/i.test(unit)?1000:/^o/i.test(unit)?28.349523125:/^[lp]/i.test(unit)?453.59237:1;
  const grams=Number(count)*n*factor/d;
  if(!(grams>=.01&&grams<=20000))return;
  const name=raw.trim();
  if(!name||/^[+.-]|\d\s*[-–—]|\d(?![\d%])|\b(?:whole pack|and a|except|half|quarter|double portion|two|three|large|small|one|left|about|each)\b/i.test(name)&&! /^(?:fdc|jp|uk|ch|no|fr)?\d+$/i.test(name))return;
  return {grams,name};
}
// Measured weight does not establish how the ingredient was prepared.
function flagPreparation(item){
  const name=item.name.normalize('NFKC').toLowerCase().trim();
  const reason=item.code==='15121'&&/^(?:canned|tinned) light tuna in water$/.test(name)
    ? 'Assumes the drained weight, excluding packing water.'
    : item.code==='01129'&&/^(?:soft[ -]boiled eggs?|半熟卵)$/.test(name)
    ? 'Hard-boiled egg used as a proxy for soft-boiled.'
    : item.code==='jp06016'&&name==='steamed edamame'
    ? 'Boiled edamame used as a proxy for steamed. Excludes pods.'
    : item.code==='fdc2708408'&&/^(?:white rice|白米)$/.test(name)
    ? 'Assumes cooked weight. Check if this was dry rice.'
    : item.code==='01123'&&/^(?:eggs?|whole eggs?|uovo|卵|玉子|たまご)$/.test(name)
    ? 'Assumes raw egg, excluding the shell.'
    : '';
  if(reason){
    item.note='Estimate · '+reason;
    item.estimated=Object.keys(item.values);
  }
  return item;
}
// Split only where both sides are independently measurable. A conjunction
// inside a dish (e.g. ham and cheese sandwich) belongs to its identity.
export async function resolveList(raw,{strict=false,spell=true}={}){
  // NFKC turns 1½ into 11⁄2, inflating a portion to 5½. Retain the
  // boundary and combine a whole number only with a proper fraction.
  if(typeof raw!=='string'||raw.length>2500)return;
  let text=raw.replace(/([0-9０-９])(?=[¼½¾⅐-⅞])/gu,'$1 ').normalize('NFKC')
    .replace(/(\d+)[ \t]+(\d+)[⁄/](\d+)(?=\s*(?:kg|g|oz|ounce|lb|pound|グラム|キログラム))/gi,
      (all,w,n,d)=>Number(n)>0&&Number(n)<Number(d)?String(Number(w)+Number(n)/Number(d)):all).trim().replace(/⁄/g,'/').replace(/^(?:for (?:breakfast|lunch|dinner|a snack)[, ]+)?(?:i (?:ate|had)|i've eaten|ho mangiato)\s+/i,'')
    .replace(/^[•*]\s*/gm,'').replace(/\s*\(([\d.,/]+\s*(?:g|kg|grams?|oz|lb))\)/gi,' $1')
    .replace(/^(\d+(?:[.]\d+)?\s*(?:kg|g|oz|lb))\s*\n(?=[a-zぁ-龯ァ-ヿ])/gim,'$1 ');
  if(!text||text.length>2500||/\b(?:per |serving size|kcal|calories|protein:|fluid ounces?)|栄養成分|食塩相当量/i.test(text))return;
  if(!strict&&/^\d{13}$/.test(text)){const drink=officialDrink(text);if(drink)return [drink]}
  if(/(?:^|[,;、+])\s*\+|(?:[,;、+])\s*$/.test(text))return;
  if(!strict){const order=menuOrder(text);if(order)return order}
  const chunks=text.split(/\s*(?:\r?\n|;|、|\+|(?<!\d),|,(?!\d))\s*/u).filter(Boolean);
  if(!chunks.length||chunks.length>40)return;
  const result=[];
  for(const chunk of chunks){
    const parts=chunk.split(/\s+and\s+/i);
    for(let i=0;i<parts.length;){
      let found=false;
      for(let end=Math.min(i+4,parts.length);end>i;end--){
        const pending=parts.slice(i,end).join(' and ');
        const menuItem=!strict&&(servingsFor(pending)||namedDrink(pending));
        if(menuItem){result.push(menuItem);found=true;i=end;break}
        const match=portion(pending);
        if(!match)continue;
        const {name,grams}=match;
        let hit=await exactFood(name,strict);
        let correction;
        if(!hit&&!strict&&spell){
          const guess=rankedSpelling(name);
          if(guess){
            const candidate=await exactFood(guess.phrase);
            if(candidate?.code.replace(/^fdc/,'')===guess.code){hit=candidate;correction=guess.phrase;}
          }
        }
        if(!hit||hit.basisUnit==='ml')continue;
        const item={...hit,grams,name:correction||name,note:correction?'Spelling estimate for “'+name+'” · '+hit.name:'Weighed · '+hit.name};
        if(correction){item.estimated=Object.keys(item.values);item.spelling=name;}
        if(['01077','01211'].includes(hit.code))Object.assign(item,{milk:true,ml:grams*240/244});
        result.push(item);
        found=true;i=end;break;
      }
      if(!found||result.length>40)return;
    }
  }
  return result.length?result:undefined;
}
// A second, deliberately narrower pass for weighed ingredients. Exact records,
// labelled orders and the strict parser always get first refusal.
const weighedDefaults=[
  ["16427","tofu|plain tofu|tofu naturale|豆腐","Regular tofu, calcium-set. Firmness and coagulant affect protein and calcium."],
  ["16426","firm tofu|tofu firm|tofu compatto|木綿豆腐","Firm, calcium-set tofu"],
  ["16127","soft tofu|tofu morbido|絹ごし豆腐","Soft tofu"],
  ["2709591","caesar salad|insalata caesar|シーザーサラダ","Romaine Caesar base. Add dressing and chicken separately if eaten."],
  ["2709699","sweet potatoes|sweet potato|patata dolce|patate dolci|さつまいも","Plain baked sweet potato, no added fat"],
  ["2710783","fish|pesce|魚","Generic cooked fish. Species and cooking fat unknown."],
  ["2709694","squash|zucca|かぼちゃ","Cooked winter squash, no added fat"],
  ["2709792","garden salad|insalata verde|グリーンサラダ","Leaves only. Check toppings and dressing."],
  ["2710804","summer squash|zucchine cotte","Cooked summer squash"],
  ["2706228","steamed fish|pesce al vapore|蒸し魚","Steamed fish, species unknown"],
  ["02030","pepper|pepe|胡椒|こしょう|コショウ","Black pepper for small seasoning amounts. A larger amount could mean a fresh pepper."],
  ["02030","black pepper|ground pepper|ground black pepper|pepe nero|黒胡椒","Check preparation"],
  ["11297","parsley|prezzemolo|パセリ","Fresh herb"],
  ["2709574","chard|swiss chard|bietola|bietole|スイスチャード","Check raw or cooked."],
  ["2709575","cooked chard|cooked swiss chard|bietole cotte","Check preparation"],
  ["2705931","chicken|pollo|鶏肉|とり肉","Edible cooked chicken, no skin. Exclude bone."],
  ["2705954","chicken breast|petto di pollo|鶏むね肉|鶏胸肉","Cooked breast without skin. Select raw if weighed before cooking."],
  ["2706028","chicken thighs|chicken thigh|cosce di pollo|鶏もも肉","Cooked meat without skin or bone."],
  ["2705968","grilled chicken|pollo grigliato|pollo alla griglia|グリルチキン","Grilled breast without skin or sauce. Change for thigh."],
  ["20139","wheat berry|wheat berries|cooked wheat berries|chicchi di grano|grano cotto","Cooked khorasan wheat is a comparison for cooked whole wheat berries."],
  ["02049","thyme|timo|タイム","Fresh herb. Check if dried."],
  ["2709792","mixed greens|salad greens|mixed salad greens|insalata mista|misticanza|ミックスリーフ","Salad leaves without dressing."],
  ["2709799","bell pepper|bell peppers|sweet peppers|capsicum|peperoni dolci|パプリカ|ピーマン","Raw peppers. Colour matters for some vitamins."],
  ["2708616","cheese pizza|pizza al formaggio|チーズピザ","Restaurant cheese pizza with a medium crust."],
  ["2708640","pepperoni pizza|pizza with pepperoni|ペパロニピザ","Medium crust"],
  ["11979","jalapenos|jalapeno|jalapeños|jalapeño|ハラペーニョ","Raw peppers"],
  ["02063","rosemary|rosmarino|ローズマリー","Fresh herb. Check if dried."],
  ["02044","basil|basilico|バジル","Fresh herb. Check if dried."],
  ["11053","green beans|fagiolini|いんげん|サヤインゲン","Boiled without salt"],
  ["2709793","mushroom|mushrooms|funghi|きのこ","Check raw, boiled or sautéed."],
  ["2709789","lettuce|lattuga|レタス","Raw leaves"],
  ["2705592","cream|dairy cream|panna|生クリーム","General dairy cream. Select the fat level if known."],
  ["2708414","brown rice|riso integrale|玄米","Cooked, no added fat. Check dry weight."],
  ["2708408","rice|white rice|riso|riso bianco|ごはん|ご飯|白米","Cooked plain rice. Check dry weight or added fat."],
  ["2709226","cantaloupe|cantaloupe melon|melone cantalupo|カンタロープ","Raw edible fruit"],
  ["11477","zucchini|courgette|courgettes|zucchine|ズッキーニ","Raw with skin"],
  ["2709402","roasted potatoes|roast potatoes|patate al forno|ローストポテト","Added oil is estimated."],
  ["11116","bok choy|pak choy|pak choi|チンゲンサイ|青梗菜","Raw"],
  ["11168","corn on the cob|sweetcorn|corn kernels|pannocchia|とうもろこし","Cooked yellow kernels only. Exclude the cob."],
  ["04135","vinaigrette|oil and vinegar|olio e aceto","Oil and vinegar dressing. The oil fraction is uncertain."],
  ["11165","cilantro|fresh coriander|coriander leaves|coriandolo fresco|パクチー","Check preparation"],
  ["2709241","honeydew melon|honeydew melons|honeydew|ハネデューメロン","Raw edible fruit"],
  ["2709794","green onions|spring onions|scallions|cipollotti|青ねぎ","Raw"],
  ["2705421","greek yogurt|greek yoghurt|yogurt greco|ギリシャヨーグルト","Plain yogurt. Check the fat level."],
  ["2705384","milk|latte vaccino|牛乳","Dairy milk. Check fat and fortification. Use the label for branded products."],
  ["02027","oregano|origano|オレガノ","Dried herb"],
  ["11458","spinach (cooked)|spinach cooked|cooked spinach|spinaci cotti|ゆでほうれん草","Boiled and drained, without added salt."],
  ["20137","quinoa|キヌア","Cooked. Check if weighed dry."],
  ["11216","ginger|zenzero|しょうが|生姜","Fresh root"],
  ["2708461","granola|グラノーラ","General cereal. Branded products vary."],
  ["15209","salmon|salmone|鮭|サーモン","Wild Atlantic cooked without sauce. Check species and raw weight."],
  ["11365","potatoes|potato|patate|じゃがいも","Plain boiled potato, no added fat"],
  ["09218","mandarin oranges|mandarin|mandarins|mandarini|みかん","Raw edible fruit"],
  ["20013","bulgur|bulghur|ブルグル","Cooked. Check dry weight."],
  ["2706135","turkey bacon","Cooked"],
  ["2709077","pilaf|rice pilaf|riso pilaf|ピラフ","Prepared rice pilaf"],
  ["2708357","pasta|パスタ","Cooked plain pasta. Do not use for dry weight."],
  ["14084","wine|vino|ワイン","Table wine in grams"],
  ["2709933","hominy","Cooked"],
  ["2707899","cookie|cookies|biscotti|クッキー","General cookie. Filling and recipe vary."],
  ["11149","chayote squash|chayote|ハヤトウリ","Raw. Check if cooked."],
  ["20089","wild rice|riso selvatico|ワイルドライス","Cooked. Check dry weight."],
  ["2709477","hash browns|hash brown|ハッシュポテト","General prepared hash brown"],
  ["2705614","sour cream|panna acida|サワークリーム","Regular sour cream"],
  ["20029","couscous|cous cous|クスクス","Cooked. Check dry weight."],
  ["15128","tuna salad|insalata di tonno|ツナサラダ","Prepared tuna salad. Check egg and dressing."],
  ["11141","celery root|celeriac|sedano rapa","Raw. Check if cooked."],
  ["2705704","cheese|formaggio|チーズ","Unspecified cheese. Use the specific variety if known."],
  ["2710175","pesto|pesto sauce|ジェノベーゼソース","Prepared sauce"],
  ["18151","brownies|brownie|ブラウニー","Prepared brownie. Check if homemade."],
  ["20044","uncooked rice|raw rice|raw white rice|dry white rice|uncooked white rice|dry rice|riso crudo|riso bianco crudo|riso pesato a crudo|riso a crudo|riso secco|生米","Uncooked white rice, enriched"],
  ["20036","uncooked brown rice|dry brown rice|riso integrale crudo|玄米(生)","Uncooked brown rice"],
  ["20035","dry quinoa|uncooked quinoa|quinoa cruda|キヌア(乾)","Uncooked"],
  ["20420","dry pasta|uncooked pasta|pasta secca|pasta cruda|pasta a crudo|pasta pesata a crudo|pasta pesata secca|dry spaghetti|spaghetti crudi|乾燥パスタ","Dry, unenriched"],
  ["20421","cooked pasta|boiled spaghetti|pasta cotta|pasta bollita|spaghetti cotti|ゆでパスタ","Boiled plain pasta"],
  ["05064","cooked chicken breast|roast chicken breast|petto di pollo cotto|petto di pollo arrosto|鶏むね肉(加熱後)","Cooked, skinless breast"],
  ["05062","raw skinless chicken breast|petto di pollo crudo|鶏むね肉(生)","Raw, skinless breast"],
  ["05098","roast chicken thigh|roasted chicken thigh|coscia di pollo arrosto","Cooked thigh without skin or bone"],
  ["05220","roasted turkey breast|petto di tacchino arrosto|ローストターキー胸肉","Roasted meat only"],
  ["16057","chickpeas|garbanzo beans|boiled chickpeas|ceci|ceci cotti|ひよこ豆|ゆでひよこ豆","Cooked chickpeas"],
  ["16070","lentils|boiled lentils|lenticchie|lenticchie cotte|レンズ豆","Cooked lentils, unsalted"],
  ["16069","dry lentils|lenticchie secche|レンズ豆(乾)","Uncooked"],
  ["16015","black beans|cooked black beans|fagioli neri cotti","Boiled, unsalted"],
  ["11052","raw green beans|fagiolini crudi","Raw"],
  ["11167","corn|sweet corn|mais|mais dolce","Sweet kernels, raw"],
  ["11300","snow peas|sugar snap peas|taccole|さやえんどう","Raw edible pods"],
  ["11603","jicama|ヒカマ","Raw, peeled"],
  ["09150","lemon|lemons|limone|limoni|レモン","Without peel"],
  ["15121","water packed tuna|tuna in water|drained tuna in water|tonno al naturale sgocciolato|水煮ツナ","Drained light tuna"],
  ["20081","all purpose flour|all-purpose flour|farina per tutti gli usi","Enriched all-purpose wheat flour"],
  ["01033","parmesan|parmigiano|パルメザンチーズ","Hard parmesan"],
  ["01053","heavy whipping cream|heavy cream|panna da montare","Heavy dairy cream"],
  ["01129","boiled eggs|hard boiled eggs|uova sode|uovo sodo|ゆで卵","Hard-boiled, without shell"],
  ["01123","raw eggs|raw egg|uova crude|生卵","Raw edible portion"],
  ["01124","egg whites|egg white|albumi|albume|卵白","Raw whites"],
  ["04053","evoo|olio evo|olio di oliva|olio extravergine di oliva|olio extravergine d’oliva|オリーブ油","Olive oil"],
  ["02047","salt|table salt|sale|sale da cucina|塩|食塩","Table salt"],
  ["11215","aglio|spicchi di aglio|にんにく|ニンニク","Raw garlic"],
  ["11282","cipolla|cipolle|玉ねぎ|たまねぎ","Raw onion"],
  ["11529","pomodoro|pomodori|トマト","Raw tomatoes"],
  ["11124","carota|carote|人参|にんじん","Raw carrots"],
  ["11090","broccolo|broccoli crudi|ブロッコリー","Raw broccoli"],
  ["11091","broccoli cotti|broccoli bolliti|ゆでブロッコリー","Boiled, drained"],
  ["11457","spinaci|spinaci crudi|ほうれん草","Raw spinach"],
  ["11205","cetriolo|cetrioli|きゅうり","Cucumber with peel"],
  ["09003","mela|mele|りんご|リンゴ","Raw with skin"],
  ["09040","banane|バナナ","Peeled"],
  ["01026","mozzarella di latte intero|モッツァレラチーズ","Whole milk mozzarella"],
  ["01009","cheddar cheese|チェダーチーズ","Cheddar"],
  ["18069","white bread|pane bianco|食パン","White bread"],
  ["20037","cooked brown rice|riso integrale cotto|玄米ご飯","Plain cooked brown rice"],
  ["20445","cooked white rice|riso bianco cotto|riso cotto|riso lessato|riso bollito|cooked rice","Plain cooked rice"]
];
const preparedByName=new Map();
for(const [code,terms,note] of weighedDefaults){
  for(const key of terms.split('|'))preparedByName.set(key,{code,note});
}
async function kitchenList(text, measured){
  if(typeof text!=='string'||text.length>1500)return;
  const raw=text.normalize('NFKC').trim().replace(/^(?:(?:i (?:ate|had|weighed)|ho (?:mangiato|pesato))\s+)/i,'')
    .replace(/\s+(?:grammi|grammo)\b/gi,' g').replace(/(\d)\s*(kg|g)\s+di\s+/gi,'$1 $2 ')
    .replace(/(\d)(グラム|g)の/g,'$1$2')
    .replace(/(\d\s*(?:kg|g|oz|lb|grams?|グラム))\s+(?:and|plus|e)\s+/giu,'$1 + ')
    .replace(/(\d\s*(?:g|グラム))と(?=\S)/gu,'$1、');
  if(!measured && (!raw||/[⁄/×]|\d\s*[xX]\s*\d|\b(?:without|except|instead|left|remaining|excluding|estimated|around|about|each|senza|circa|per|serving|uncertain|kcal)\b|残し|あたり|約|ずつ|抜き|なし/iu.test(raw)))return;
  const lines=measured ?? raw.split(/\s*(?:\r?\n|;|、|\+|(?<!\d),|,(?!\d)|\s+(?:and|e|plus)\s+(?=\d))\s*/iu);
  if(lines.length>40||(!measured && lines.some(line=>!line.trim())))return;
  const result=[];
  for(const line of lines){
    const p=measured ? line : portion(line);
    if(!p||!p.match && /\d|[?<>:=%&+]|\b(?:or|con|with|vegan|substitute|mock|free|flavou?red)\b/iu.test(p.name))return;
    const {name,grams}=p, key=name.toLowerCase().replace(/\s+/g,' ');
    let hit=await exactFood(name);
    const candidate=p.match ?? preparedByName.get(key);
    let detail;
    // Generic records can already include meat, butter or dressing. In a
    // weighed ingredient list keep additions separate unless explicitly named.
    if(candidate&&(!hit||lines.length>1&&['2709591','16427','2709699'].includes(candidate.code))){
      if(lines.length===1&&['2705931','2710783','2705384','2705704','2706028','2708408','2708357','11365','14084','2705592','2709694'].includes(candidate.code))return;
      if(candidate.code==='02030'&&key==='pepper'&&(lines.length===1||grams>5))return;
      hit=await exactFood(candidate.code,!candidate.regional);
      detail=candidate.note;
    }
    if(!hit||!hit.code||hit.basisUnit||hit.published||!Number.isFinite(hit.values?.kcal))return;
    const note=detail?'Estimate · '+detail:'Weighed · '+hit.name;
    const milk=['01077','01211','fdc2705384'].includes(hit.code);
    result.push({...hit,name,grams,note,...(milk?{milk:true,ml:grams*240/244}:{}),
      ...(detail?{estimated:Object.keys(hit.values)}:{})});
  }
  return result;
}

// Resolve a mixed list across tables only when every item has its own
// unambiguous mass. Preserve the original text, basis and reference for
// each food. No portion guessing or partial meals on a failed match.
async function mixedTables(text,pieces){
  if(pieces.length<2||pieces.length>12||pieces.some(p=>p.grams<.01||p.grams>4000)||
     /\b(?:ounces?|oz|lbs?|pounds?|per|each|net|with|without|left|minus|except|half|total|serving|mezza?|metà|meno|senza|circa|totale)\b|残し|ずつ|未満|半分|あたり/iu.test(text))return;
  const {regionalReview}=await import('./regional-table.js?v=20n');
  const {bakeryFallback}=await import('./bakery-adapter.js?v=21u');
  const items=[];
  let other=false;
  for(const p of pieces){
    const weighed=p.grams+' g '+p.name;
    const regional=regionalReview(weighed);
    let item=regional?.items[0];
    if(!item)item=(await kitchenList(text,[p]))?.[0];
    if(!item){
      const bakery=await bakeryFallback(weighed,exactFood);
      if(bakery?.items?.length!==1)return;
      item=bakery.items[0];
      other=true;
    }
    if(regional)other=true;
    if(!item?.code||item.grams!==p.grams||item.basisUnit||item.servings||
       !Number.isFinite(item.values?.kcal))return;
    items.push(item);
  }
  return other?items:undefined;
}

export async function localReview(text){
  let items=await resolveList(text)??await kitchenList(text);
  if(!items && typeof text==='string' && /\d|[０-９]/u.test(text)) {
    const {weighedPieces}=await import('./weighed-language.js?v=20b');
    const pieces=weighedPieces(text);
    if(pieces)items=await kitchenList(text,pieces)??await mixedTables(text,pieces);
  }
  if(!items)return;
  items=items.map(flagPreparation);
  const regional=items.some(x=>x.code?.startsWith('crea'));
  const caesar=items.some(x=>x.code==='fdc2709591'&&x.estimated)&&!items.some(x=>/dressing|condimento|ドレッシング/i.test(x.name));
  const title=items.map(x=>x.name).join(' + ');
  return {name:title.length<=84?title:items[0].name.slice(0,55)+' + '+(items.length-1)+' more',items,
    review:{local:true,searched:false,question:regional?'Check the cooked weights and recipe. CREA carbs exclude fibre.':caesar?'Was there dressing? Add it separately if eaten.':items.some(x=>x.spelling)?'Check the corrected food names below.':items.some(x=>x.note?.startsWith('Estimate · '))?'Weights kept. Check assumed preparations under Portions.':'',links:[...new Set(items.map(x=>x.url).filter(Boolean))].slice(0,5),assumption:'Matched on this device. Check the foods and quantities before logging.'}};
}
