// Explicit amounts and unique food identities only. A survey portion
// is a reference for editing, never a measured or published pack weight.
import measures from './household-data.js?v=21r';
import {exactFood} from './composition.js?v=21u';
import {resolveList} from './resolver.js?v=21u';
const normalize=s=>s.normalize('NFKC').toLowerCase().trim().replace(/[ \t]+/g,' ');
const entries=new Map();
function add(code,unit,terms){
  if(!measures[code]||unit&&!measures[code][unit])throw Error('Missing survey unit '+code);
  for(const name of terms.split('|')){
    if(entries.has(name))throw Error('Ambiguous measure '+name);
    entries.set(name,[String(code),unit]);
  }
}
add(2709224,'banana','banana|bananas|banane|バナナ');
add(2709215,'medium','apple|apples|mela|mele|りんご|リンゴ');
add(2709239,'fruit','kiwi|kiwis|kiwi fruit|kiwifruit|キウイ');
add(2709223,'fruit','avocado|avocados|アボカド');
add(2709254,'fruit','pear|pears|pera|pere|洋梨');
add(2709249,'fruit','peach|peaches|pesca|pesche');
add(2709171,'fruit','orange|oranges|arancia|arance|オレンジ');
add(2709242,'mango','mango|mangoes|mangos|マンゴー');
add(2709237,'grape','grape|grapes|acini di uva|粒のぶどう');
add(2709283,'fruit','strawberry|strawberries|fragola|fragole|いちご|イチゴ');
add(2709281,'berry','raspberry|raspberries|lamponi|ラズベリー');
add(2709275,'berry','blueberry|blueberries|mirtilli|ブルーベリー');
add(2709270,'','watermelon|anguria|スイカ');
add(2709260,'fruit','pineapple|ananas|パイナップル');
add(2709660,'regular carrot','carrot|carrots|carota|carote|にんじん');
add(2709660,'baby carrot','baby carrot|baby carrots');
add(2709719,'whole','tomato|tomatoes|pomodoro|pomodori|トマト');
add(2709719,'cherry','cherry tomato|cherry tomatoes|pomodorini|ミニトマト');
add(2709643,'','raw broccoli');
add(2709784,'regular','cucumber|cucumbers|cetriolo|cetrioli|きゅうり');
add(2707154,'egg','boiled egg|boiled eggs|hard boiled egg|hard boiled eggs|hard-boiled egg|hard-boiled eggs|soft boiled egg|soft boiled eggs|poached egg|poached eggs|uovo sodo|uova sode|ゆで卵|ゆでたまご|茹で卵');
add(2707155,'egg','fried egg|fried eggs|目玉焼き');
add(2707158,'egg','egg fried in oil|eggs fried in oil|egg fried with oil|eggs fried with oil');
add(2707152,'egg','raw egg|raw eggs|uovo crudo|uova crude|生卵');
add(2705709,'','cheddar|cheddar cheese|チェダーチーズ');
add(2705722,'','mozzarella|mozzarella cheese|モッツァレラ');
add(2707537,'','peanut butter|burro di arachidi|ピーナッツバター');
add(2707485,'nut','almond|almonds|mandorla|mandorle|アーモンド');
add(2707493,'nut','cashew|cashews|anacardi|カシューナッツ');
add(2707402,'','hummus|plain hummus');
add(2710281,'','honey|miele|はちみつ');
add(2710186,'','olive oil|olio di oliva|olio d’oliva|olio d\'oliva|オリーブオイル');
add(2705422,'','whole milk plain greek yogurt|plain whole milk greek yogurt|full fat plain greek yogurt');
add(2705424,'','nonfat plain greek yogurt|plain nonfat greek yogurt');
add(2707598,'','white bread|pane bianco');
add(2707599,'','white toast|toasted white bread');
add(2707709,'','whole wheat bread|wholemeal bread|whole-wheat bread|pane integrale');
add(2707710,'','whole wheat toast|wholemeal toast|whole-wheat toast');
add(2707755,'','rye bread|pane di segale');
add(2707610,'','french bread');
add(2707824,'medium','flour tortilla|flour tortillas');
add(2707678,'medium croissant','croissant|croissants|plain croissant|plain croissants|クロワッサン');
add(2707684,'regular','bagel|bagels|plain bagel|plain bagels|ベーグル');
add(2708062,'doughnut','donut|donuts|doughnut|doughnuts|ドーナツ');
add(2707909,'medium cookie','chocolate chip cookie|chocolate chip cookies|chocolate-chip cookies');
add(2708294,'medium pancake','pancake|pancakes|パンケーキ');
add(2708325,'medium waffle','plain waffle|plain waffles|waffle|waffles');
add(2708408,'','white rice|cooked rice|cooked white rice|steamed white rice|steamed rice|rice|riso bianco|riso cotto');
add(2708414,'','brown rice|cooked brown rice|steamed brown rice|riso integrale cotto');
add(2708357,'','cooked pasta|boiled pasta|plain cooked pasta|pasta cotta');
add(2708952,'','fried rice|チャーハン');
add(2708951,'','meatless fried rice');
add(2708959,'piece','sushi');
add(2707017,'sandwich, any size','grilled chicken wrap|grilled chicken wraps|grilled chicken fillet wrap');
add(2707016,'sandwich, any size','fried chicken wrap|fried chicken wraps');
add(2706992,'sandwich, any size','chicken salad wrap|chicken salad wraps');
add(2706970,'sandwich, any size','ham wrap|ham wraps');
add(2706987,'sandwich, any size','turkey wrap|turkey wraps');
add(2707038,'sandwich, any size','tuna salad wrap|tuna salad wraps');
add(2705801,'sandwich','grilled cheese sandwich|grilled cheese sandwiches|grilled cheese');
add(2707012,'regular sandwich','grilled chicken sandwich on white bun|grilled chicken sandwich on a white bun');
add(2706964,'regular','ham sandwich on white|ham sandwich on white bread');
add(2706981,'regular','turkey sandwich on white|turkey sandwich on white bread');
add(2707034,'regular','tuna salad sandwich on white|tuna salad sandwich on white bread');
add(2706920,'hamburger','hamburger|hamburgers|ハンバーガー');
add(2706888,'cheeseburger','cheeseburger|cheeseburgers|チーズバーガー');
add(2708515,'small/regular','beef and cheese corn taco|beef and cheese corn tacos');
add(2708522,'small/regular','beef and cheese flour taco|beef and cheese flour tacos');
add(2708526,'small/regular','chicken and cheese flour taco|chicken and cheese flour tacos');
add(2708543,'small/regular','chicken and cheese burrito|chicken and cheese burritos');
add(2708548,'small/regular','bean and cheese burrito|bean and cheese burritos');
add(2707483,'sandwich, any size','falafel sandwich|falafel sandwiches');
add(2707408,'patty','falafel patty|falafel patties');
add(2708614,'','cheese pizza');
add(2708638,'','pepperoni pizza');
add(2708750,'','meat lasagna|lasagna with meat');

// Single, countable restaurant items. Use the same survey units in the
// household editor. No default bowls of pasta, sushi sets or pizza sizes.
add(2706962,'sandwich, any size','gyro sandwich|gyro sandwiches');
add(2706952,'sandwich, any size','reuben sandwich|reuben sandwiches');
add(2707022,'regular sandwich','crab cake sandwich|crab cake sandwiches');
add(2707032,'sandwich, any size','fish wrap|fish wraps');
add(2706968,'regular','ham sandwich|ham sandwiches|ハムサンド|ハムサンドイッチ|panino al prosciutto cotto|panini al prosciutto cotto');
add(2706969,'regular','ham and cheese sandwich|ham and cheese sandwiches|ハムチーズサンド|ハムとチーズのサンドイッチ|panino al prosciutto cotto e formaggio|panini al prosciutto cotto e formaggio');
add(2706985,'regular','turkey sandwich|turkey sandwiches|ターキーサンド|panino al tacchino|panini al tacchino');
add(2706986,'regular','turkey and cheese sandwich|turkey and cheese sandwiches|panino al tacchino e formaggio|panini al tacchino e formaggio');
add(2706997,'regular','club sandwich|club sandwiches|クラブサンド|クラブサンドイッチ|クラブハウスサンド');
add(2707093,'regular','turkey and ham sandwich|turkey and ham sandwiches');
add(2707044,'regular','corn dog|corn dogs|アメリカンドッグ');
add(2707343,'item, any size','egg burrito|egg burritos');
add(2708529,'small/regular','fish taco|fish tacos|フィッシュタコス|taco di pesce|tacos di pesce');
add(2708535,'small/regular','beef and cheese burrito|beef and cheese burritos');
add(2708539,'small/regular','pork and cheese burrito|pork and cheese burritos');
add(2708549,'small/regular','bean rice and cheese burrito|bean rice and cheese burritos');
add(2708560,'item, any size','chicken burrito bowl|chicken burrito bowls');
add(2708571,'item, any size','beef tamale|beef tamales');
add(2708572,'item, any size','pork tamale|pork tamales');
add(2708573,'item, any size','chicken tamale|chicken tamales');
add(2708708,'item, any size','steamed dumpling|steamed dumplings|steamed pot sticker|steamed pot stickers|蒸し餃子');
add(2708705,'item, any size','fried dumpling|fried dumplings|fried pot sticker|fried pot stickers|揚げ餃子');
add(2708701,'egg roll','shrimp egg roll|shrimp egg rolls');
add(2707808,'regular','scone|scones|plain scone|plain scones|スコーン');
add(2707809,'regular','fruit scone|fruit scones');
add(2707833,'medium','chocolate muffin|chocolate muffins|チョコレートマフィン|チョコマフィン|muffin al cioccolato');
add(2707832,'medium','chocolate chip muffin|chocolate chip muffins|チョコチップマフィン|muffin con gocce di cioccolato');
add(2707017,'sandwich, any size','grilled chicken fillet wraps|グリルチキンラップ|wrap di pollo grigliato');
add(2707016,'sandwich, any size','フライドチキンラップ|wrap di pollo fritto');
add(2707483,'sandwich, any size','panino con falafel|panini con falafel|ファラフェルサンド');

// Exact, single-item names. Counts are survey estimates only. Do not add
// generic filled pastries, brand names or loaves as whole-item defaults.
const bakeryCounts=new Set();
function pastry(code,unit,terms){
  add(code,unit,terms);
  bakeryCounts.add(code);
}
function doughnut(code,description,local=''){
  const names=['doughnut','doughnuts','donut','donuts'].map(x=>description+' '+x);
  if(local)names.push(local);
  pastry(code,'doughnut',names.join('|'));
}
doughnut(2708063,'plain cake','プレーンケーキドーナツ');
doughnut(2708065,'powdered sugar cake');
doughnut(2708067,'chocolate iced cake');
doughnut(2708073,'chocolate iced yeast');
doughnut(2708074,'jelly');
doughnut(2708075,'custard-filled','カスタード入りドーナツ');
doughnut(2708076,'iced custard-filled');
// FNDDS 2021–23 food_attribute 3313022 lists blueberry under fruit muffins.
pastry(2707679,'croissant','cheese croissant|cheese croissants');
pastry(2707680,'croissant','chocolate croissant|chocolate croissants');
pastry(2707685,'regular','raisin bagel|raisin bagels|レーズンベーグル|bagel all’uvetta|bagel all\'uvetta');
pastry(2707733,'regular','whole wheat bagel|whole wheat bagels|whole-wheat bagel|whole-wheat bagels|全粒粉ベーグル|bagel integrale|bagel integrali');
pastry(2707785,'regular','multigrain bagel|multigrain bagels|bagel multicereali');
pastry(2707830,'medium','fruit muffin|fruit muffins|フルーツマフィン|muffin alla frutta|blueberry muffin|blueberry muffins|muffin ai mirtilli|ブルーベリーマフィン');
pastry(2707834,'medium','whole wheat muffin|whole wheat muffins|whole-wheat muffin|whole-wheat muffins|全粒粉マフィン|muffin integrale|muffin integrali');
pastry(2708060,'medium','fruit danish pastry|fruit danish pastries|fruit danish|fruit danishes|フルーツデニッシュ');
pastry(2708061,'medium','cheese danish pastry|cheese danish pastries|cheese danish|cheese danishes');
pastry(2707904,'medium','unfrosted brownie|unfrosted brownies');
pastry(2707910,'medium','bakery chocolate chip cookie|bakery chocolate chip cookies|homemade chocolate chip cookie|homemade chocolate chip cookies');
add(2707646,'','sourdough bread');
add(2707647,'','sourdough toast|toasted sourdough bread');

// Gate by exact name and unit. Do not feed a venue's free text back
// through a multi-food parser that could reinterpret a side as a unit.
const menuIDs=new Set([
  2707678,2707684,2708062,2707909,2708294,2708325,2707017,2707016,
  2706992,2706970,2706987,2707038,2705801,2707012,2706964,2706981,
  2707034,2706920,2706888,2708515,2708522,2708526,2708543,2708548,
  2707483,2706962,2706952,2707022,2707032,2706968,2706969,2706985,
  2706986,2706997,2707093,2707044,2707343,2708529,2708535,2708539,
  2708549,2708560,2708571,2708572,2708573,2708708,2708705,2708701,
  2707808,2707809,2707833,2707832,...bakeryCounts
]);
export async function menuMeasure(name,count){
  const entry=entries.get(name);
  if(!entry||!menuIDs.has(Number(entry[0]))||name==='grilled cheese'||![.5,1,2,3,4].includes(count))return;
  const [id,unit]=entry;
  const grams=measures[id][unit]*count;
  const item=await fromMeasure({id,unit,grams,count,label:name.charAt(0).toUpperCase()+name.slice(1)});
  if(!item)return;
  return {name:item.name,items:[item],review:{local:true,estimated:true,searched:false,links:[]}};
}

// Only the caller can establish that an explicit US measuring cup was
// stated. Keep these names out of entries, including tazza and generic cup.
const cupDrinks=new Map();
function cupDrink(id,terms){
  if(!Object.hasOwn(measures[id],'cup')||!(measures[id].cup>0))throw Error('Missing survey cup '+id);
  for(const name of terms.split('|')){
    if(cupDrinks.has(name))throw Error('Ambiguous drink '+name);
    cupDrinks.set(name,String(id));
  }
}
cupDrink(2705385,'whole milk');
cupDrink(2705386,'2% milk|reduced fat milk 2%|reduced fat milk (2%)|2% reduced fat milk');
cupDrink(2705387,'1% milk|low fat milk 1%|low fat milk (1%)|1% low fat milk');
cupDrink(2705388,'skim milk|skimmed milk|fat free milk|fat-free milk|nonfat milk');
cupDrink(2705405,'unsweetened soy milk');
cupDrink(2705409,'unsweetened almond milk');
cupDrink(2710488,'black tea|hot black tea|brewed black tea|unsweetened black tea|plain black tea');
cupDrink(2710490,'green tea|hot green tea|brewed green tea|unsweetened green tea|plain green tea');
cupDrink(2710492,'oolong tea|hot oolong tea|brewed oolong tea|unsweetened oolong tea|plain oolong tea');
cupDrink(2705472,'hot chocolate|hot cocoa|prepared hot chocolate|prepared hot cocoa');
cupDrink(2705483,'hot chocolate mix made with water|hot cocoa mix made with water');

export async function cafeCup(name,count){
  if(typeof name!=='string'||name.length>120||/[\r\n]/.test(name)||!Number.isFinite(count)||count<=0)return;
  const term=normalize(name),id=cupDrinks.get(term);
  if(!id)return;
  const per=measures[id].cup;
  const grams=Math.round(per*count*1000)/1000;
  if(grams<.1||grams>3000)return;
  const item=await fromMeasure({id,unit:'cup',grams,count,label:term.charAt(0).toUpperCase()+term.slice(1)});
  if(!item)return;
  item.note=(count===1?'':count+' × ')+per+' g · US measuring cup';
  if(id==='2705472')item.note+=' · Prepared cocoa estimate. Milk and mix unspecified.';
  return {name:item.name,items:[item],review:{local:true,estimated:true,searched:false,links:[]}};
}

export function measuresFor(item){
  const id=/^fdc(\d{7})$/.exec(item?.code||'')?.[1];
  return id&&item.ml==null&&!item.basisUnit&&!item.barcode&&!item.restaurant&&!item.servings&&
    !item.providerEstimate&&item.source?.startsWith('USDA FNDDS · '+id+' · ')?measures[id]:undefined;
}
const wordCounts={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,a:1,an:1,half:.5,quarter:.25,un:1,una:1,uno:1,due:2,tre:3,quattro:4,cinque:5,sei:6,mezzo:.5,mezza:.5};
function amount(value){
  const quantity=normalize(value).replaceAll('⁄','/');
  if(Object.hasOwn(wordCounts,quantity))return wordCounts[quantity];
  if(!/^(?:\d{1,2}(?:[.]\d{1,2})?|[.]\d{1,2}|\d{1,2}\/\d{1,2})$/.test(quantity))return;
  const [n,d=1]=quantity.split('/').map(Number);
  return d>0&&n>0&&n/d<=40?n/d:undefined;
}
const sizes=/^(extra large|large|medium|regular|small|mini) /;
function parse(raw){
  let name=normalize(raw).replace(/^half (?:of )?(?:a |an |the )/,'half ').replace(/^a quarter of (?:a |an |the )/,'quarter ');
  const jp=/^([ぁ-龯ァ-ヿー]+?)(\d{1,2})(個|本|つ|枚|粒)$/u.exec(name);
  if(jp)name=jp[2]+' '+jp[1];
  const space=name.indexOf(' ');
  if(space===-1)return;
  const n=amount(name.slice(0,space));if(!n)return;
  name=name.slice(space+1);
  const u=/^(cups?|tbsp|tbsps|tablespoons?|teaspoons?|tsp|slices?|pieces?|fett[ae]|cucchiaio|cucchiai|tazz[ae]) (?:of |di )?(.+)$/u.exec(name);
  let unit=u?.[1].replace(/s$/,'')||'';
  if(u)name=u[2];
  unit=({tbsp:'tablespoon',tsp:'teaspoon',fetta:'slice',fette:'slice',cucchiaio:'tablespoon',cucchiai:'tablespoon',tazza:'cup',tazze:'cup'})[unit]||unit;
  // No implicit uncooked-to-cooked conversions or inference from the dish's name.
  if(/^cup$/.test(unit))name=name.replace(/^of /,'');
  const size=name.match(sizes)?.[1];
  if(size)name=name.slice(size.length+1);
  const texture=unit==='cup'&&name.match(/^(mashed|diced|shredded|cubed|sliced|chopped) /)?.[1];
  if(texture)name=name.slice(texture.length+1);
  const entry=entries.get(name);
  if(!entry)return;
  const [id,whole]=entry;
  const table=measures[id];
  // Japanese counters for pastries refer to whole items. Keep counters
  // for unrelated foods (e.g. bananas by 本, pancakes by 枚) intact.
  const bakery=bakeryCounts.has(Number(id));
  if(jp&&(bakery||['2707678','2707684','2708062','2707808','2707832','2707833'].includes(id))&&
     !['個','つ'].includes(jp[3]))return;
  const pizza=id==='2708614'||id==='2708638';
  if(pizza){
    if(unit!=='slice'&&unit!=='piece')return;
    unit='piece, '+(size==='extra large'?'extra-large':size||'large')+' pizza';
  }else if(size){
    if(unit)return;
    if(!whole)return;
    if(bakery&&size==='mini')unit='miniature';
    else unit=whole.startsWith('medium ')?size+whole.slice('medium'.length):size;
  }else if(!unit)unit=whole;
  else if(unit==='cup'&&texture)unit+=', '+texture;
  else if(unit==='cup'&&!table.cup&&table['cup, cooked'])unit='cup, cooked';
  else if(unit==='slice'&&!table.slice&&table['medium or regular slice'])unit='medium or regular slice';
  // FNDDS 2710186 has a US tablespoon, not a teaspoon. The 3:1 ratio
  // concerns volume only. Do not reuse oil density for other ingredients.
  if(id==='2710186'&&unit==='teaspoon'&&n<=12&&!texture&&!table[unit]&&table.tablespoon>0){
    const grams=Math.round(table.tablespoon*n*1000/3)/1000;
    if(grams<.1)return;
    return {id,grams,unit,count:n,label:'Olive oil',derived:true};
  }
  if(!unit||!Object.hasOwn(table,unit))return;
  if(unit==='cup, cooked'&&name==='rice')name='Cooked white rice';
  const grams=Math.round(table[unit]*n*1000)/1000;
  if(grams<.1||grams>3000)return;
  return {id,grams,unit,count:n,label:name.charAt(0).toUpperCase()+name.slice(1)};
}
async function fromMeasure(spec){
 const item=await exactFood(spec.id,true);if(!item?.values||!Number.isFinite(item.values.kcal))return;
 const {unit,count,grams}=spec;
 const per=measures[spec.id][unit];
 const visible=unit.replace(/, any size/,'').replace('cup, cooked','cup cooked').replace('medium or regular slice','regular slice');
 const noun=/^(?:banana|fruit|mango|berry|egg|nut|grape|cheeseburger|hamburger|doughnut|whole|regular carrot)$/.test(visible);
 const note=spec.derived?count+' US tsp · ≈'+Number(grams.toFixed(1))+' g':noun?(count===1?'':count+' × '+per+' g'):count===1?visible+' · '+per+' g':count+' × '+per+' g · '+visible;
 return {...item,grams,name:spec.label,household:true,estimated:Object.keys(item.values),note};
}
const separators=/\s*(?:\r?\n|;|、|\+|(?<!\d),|,(?!\d))\s*/u;
export async function householdReview(raw){
  if(typeof raw!=='string'||!raw.trim()||raw.length>1100)return;
  // Reject mixed number notation rather than silently losing the whole part.
  if(/\d[¼½¾⅐-⅞]|[±~<>]|\b(?:approximately|about|around|left|half of my|shared|servings?|packed|uncooked|dry|per|either|each|no|without|instead|without|except)\b/i.test(raw))return;
  const text=normalize(raw).replace(/^[•*]\s*/gm,'')
     .replace(/^(?:for (?:breakfast|lunch|dinner|a snack)[, ]+)?(?:i (?:ate|had|finished)|i've eaten|ho mangiato)\s+/,'')
     .replace(/(?:を食べました|を食べた)?[.。!]?$/u,'');
  const blocks=text.split(separators);
  if(!blocks.length||blocks.length>16||blocks.some(x=>!x))return;
  let measured=false;
  const items=[];
  for(const part of blocks){
    const terms=part.split(/\s+(?:and|plus|e)\s+(?=\d|(?:half|one|a|an|two|three|four|five|six|seven|eight|nine|ten|twelve|un|una|uno|due|tre|quattro|cinque|sei|mezzo|mezza)\b)|と(?=[ぁ-龯ァ-ヿ])/u);
    if(terms.length+items.length>16||terms.some(x=>!x))return;
    for(const term of terms){
      const spec=parse(term);
      if(spec){
        const item=await fromMeasure(spec);if(!item)return;
        items.push(item);measured=true;
      }else{
        if(!/\d(?:[.]\d+)?\s*(?:g|grams?|kg|oz|lb|グラム)(?![a-z])/iu.test(term))return;
        const food=await resolveList(term,{spell:false});
        if(food?.length!==1||food[0].basisUnit||food[0].barcode||food[0].servings)return;
        items.push(food[0]);
      }
    }
  }
  if(!measured||!items.length)return;
  const name=items.map(x=>x.name).join(' + ');
  return {name:name.length<=82?name:items[0].name.slice(0,55)+' + '+(items.length-1)+' more',items,
   review:{local:true,estimated:true,searched:false,question:'USDA portion estimates. Check the weights below.',links:[]}};
}

// A correction must explicitly name the separate extra and its portion.
// Never derive a removed ingredient from a mixed dish's nutrient profile.
const condimentNames={
 'olive oil':['olive oil','olio di oliva',"olio d'oliva",'オリーブオイル'],
 'mayonnaise':['mayo','mayonnaise','maionese','マヨネーズ'],
 'light mayonnaise':['light mayo','light mayonnaise'],
 'soy sauce':['soy sauce','salsa di soia','醤油'],
 'ketchup':['ketchup','ケチャップ'],
 'dressing':['dressing','salad dressing','ドレッシング'],
 'oil':['oil','olio','油'],
 'sauce':['sauce','salsa','ソース']
};
const extraKey=word=>Object.keys(condimentNames).find(k=>condimentNames[k].includes(normalize(word).replace(/[’‘]/g,"'")));
const extraFamily=k=>k.endsWith('oil')?'oil':k.endsWith('mayonnaise')?'mayo':k.endsWith('sauce')?'sauce':k;
const lockExtra=x=>x.conflicts||x.unquantified||x.unknown||x.withheld||x.manual||x.typed||x.published||x.scanned||x.printed||x.confirmedKeys||
 x.traces||x.upperBounds||x.verifiedColumn||x.confirmed||x.unconfirmed||x.userWeight||x.basisUnit||
 x.barcode||x.servings||x.ml||x.receipt||x.restaurant||x.product||x.yieldReview||
 /^(?:Edited|Resized) portion/.test(x.note||'')||/label|manufacturer|menu nutrition|user entry|open food facts/i.test(x.source||'');
export async function separateExtra(recipe,input){
 if(!input||input.length>96||!recipe?.items?.length)return;
 const text=normalize(input).replace(/[.!。]$/,'').replaceAll('⁄','/');
 const no=text.match(/^(?:no|without|senza) (?:the |il |la )?([\p{L}'’ ]+)$/u)||text.match(/^([ぁ-龯ー]+)(?:なし|抜き)$/u);
 const size=text.match(/^(?:(?:i )?(added|add|extra|plus|ho aggiunto|aggiungi) )?(\d+(?:[.,]\d{1,2})?|[1-3]\/[234]|one|two|half)\s*(g|grams?|gramm[io]|tsp|teaspoons?|tbsp|tablespoons?) (?:of |di )?([\p{L}'’ ]+)$/u);
 if(!no&&!size)return;
 const key=extraKey(no?.[1]||size[4]);
 if(!key)return;
 const ask=question=>({question});
 const {items,review}=recipe;
 if(!review||recipe.menuChoices||review.restaurantLookup||review.productLookup||
    items.some(x=>x.mealMass!=null||x.shareMass!=null||x.outsideFoodWeight||x.userWeight))
   return ask('Check the weighed portions before changing a separate extra.');
 const family=extraFamily(key);
 const hits=items.filter(x=>{
   const k=extraKey(x.name||'');
   return k&&extraFamily(k)===family;
 });
 const [current]=hits;
 if(hits.length>1||current&&(lockExtra(current)||!current.providerEstimate&&!current.separateExtra))
   return ask('Check the matching item in Portions. Your original amounts are unchanged.');
 if(current&&extraKey(current.name)!==key&&!(no&&key===family))
   return ask('Check the type of '+family+' in Portions before changing it.');
 if(current&&size?.[1])return ask('Is this more or the new total? Enter just the total amount and condiment.');
 const included=/\b(?:already included|accounts? for|accounted for|factors? in|factored in|already contains?|includes?|contains?|mixed with|dressed with|cooked in|including)\b.{0,32}\b(?:oil|oils|aioli|mayo|mayonnaise|dressing|sauce|ketchup)\b|\b(?:oil|aioli|mayo|mayonnaise|dressing|sauce|ketchup)\b.{0,14}\b(?:included|mixed in|counted)\b/iu.test(review.assumption||'');
 const combined=items.some(x=>x!==current&&/(?:\b(?:oil|oils|aioli|aïoli|vinaigrette|mayo|mayonnaise|dressing|sauce|ketchup|olio|maionese|salsa)\b|オイル|マヨネーズ|油|ドレッシング|ソース)/iu.test(x.name||''));
 if(combined||included||(!current&&(!size?.[1]||items.length>=12))||no&&items.length===1)
   return ask('Is this a separate extra? Check Portions to avoid counting it twice.');
 let changed;
 if(size){
   const n=amount(size[2].replace(',','.'));
   const isGram=/^g/.test(size[3]);
   const value=isGram&&/^\d+(?:[.,]\d{1,2})?$/.test(size[2])?Number(size[2].replace(',','.')):n;
   if(!(value>0&&value<=100)||!isGram&&key!=='olive oil'||['dressing','oil','sauce'].includes(key))
     return ask('Use the exact condiment and amount. For olive oil, a teaspoon or tablespoon works too.');
   if(isGram){
      const rows=await resolveList(value+' g '+key,{spell:false});
      if(rows?.length===1&&rows[0].grams===value)changed=rows[0];
   }else{
      const spec=parse(size[2].replace(',','.')+' '+size[3]+' '+key);
      if(spec&&spec.grams<=100)changed=await fromMeasure(spec);
   }
   if(!changed?.code||!Number.isFinite(changed.values?.kcal))
     return ask('Check the condiment and its portion. Your original amounts are unchanged.');
   // The household reference supplies the mass only. Changing units
   // must not replace the existing nutrient record, including its unknowns.
   if(current){
     if(!Number.isFinite(current.values?.kcal))return ask('Check this condiment in Portions.');
     const {grams}=changed;
     const note=isGram?'Stated amount · '+grams+' g':changed.note;
     changed={...structuredClone(current),grams,low:grams,high:grams,note,separateExtra:true};
     if(isGram)delete changed.household;
     else changed.household=true;
   }else changed={...changed,separateExtra:true,estimated:Object.keys(changed.values)};
 }
 const updated=structuredClone(recipe);
 const position=current?items.indexOf(current):items.length;
 updated.items.splice(position,current?1:0,...(changed?[changed]:[]));
 updated.original=false;
 const r=updated.review;
 if(/^Was oil or dressing included/.test(r.question||'')&&['oil','dressing'].includes(family)){
   r.question=no?(family==='oil'?'Was there any dressing?':'Was any oil added?'):'';
 }else if(r.question==='Was any oil added?'&&family==='oil'||r.question==='Was there any dressing?'&&family==='dressing')r.question='';
 if(r.assumption){
   const names=condimentNames[key].concat(family);
   r.assumption=r.assumption.split(/(?<=[.!?]) +/u).filter(s=>{
     const part=normalize(s).replace(/[.!?]$/,'');
     return !names.some(k=>[k+' uncertain','unclear '+k+' amount','unknown '+k+' amount',
       k+' amount unknown',k+' amount unclear','uncertain amount of '+k].includes(part));
   }).join(' ');
 }
 return {meal:updated};
}
