// Explicit amounts and unique food identities only. A survey portion
// is a reference for editing, never a measured or published pack weight.
import measures from './household-data.js?v=18';
import {exactFood} from './composition.js?v=18';
import {resolveList} from './resolver.js?v=18';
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

// Gate by exact name and unit. Do not feed a venue's free text back
// through a multi-food parser that could reinterpret a side as a unit.
const menuIDs=new Set([
  2707678,2707684,2708062,2707909,2708294,2708325,2707017,2707016,
  2706992,2706970,2706987,2707038,2705801,2707012,2706964,2706981,
  2707034,2706920,2706888,2708515,2708522,2708526,2708543,2708548,
  2707483,2706962,2706952,2707022,2707032,2706968,2706969,2706985,
  2706986,2706997,2707093,2707044,2707343,2708529,2708535,2708539,
  2708549,2708560,2708571,2708572,2708573,2708708,2708705,2708701,
  2707808,2707809,2707833,2707832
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

export function measuresFor(item){
  const id=/^fdc(\d{7})$/.exec(item?.code||'')?.[1];
  return id&&!item.basisUnit&&!item.barcode&&!item.restaurant&&!item.servings&&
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
  const jp=/^([ぁ-龯ァ-ヿー]+?)(\d{1,2})(?:個|本|つ|枚|粒)$/u.exec(name);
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
  const pizza=id==='2708614'||id==='2708638';
  if(pizza){
    if(unit!=='slice'&&unit!=='piece')return;
    unit='piece, '+(size==='extra large'?'extra-large':size||'large')+' pizza';
  }else if(size){
    if(unit)return;
    if(!whole)return;
    unit=whole.startsWith('medium ')?size+whole.slice('medium'.length):size;
  }else if(!unit)unit=whole;
  else if(unit==='cup'&&texture)unit+=', '+texture;
  else if(unit==='cup'&&!table.cup&&table['cup, cooked'])unit='cup, cooked';
  else if(unit==='slice'&&!table.slice&&table['medium or regular slice'])unit='medium or regular slice';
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
 const note=noun?(count===1?'':count+' × '+per+' g'):count===1?visible+' · '+per+' g':count+' × '+per+' g · '+visible;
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
