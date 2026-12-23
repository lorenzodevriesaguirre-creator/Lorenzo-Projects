// Complete servings only. Consult the source before changing a serving, code or date.
// Never promote a partial order, a nickname without a market, or a similar-looking dish.
import rows from './restaurant-data.js?v=18';
import italian,{italyDescriptors} from './italy-data.js?v=18';
import zetteria from './menu-jp.js?v=18';
const descriptors=[
 ["McDonald's",'JP','2026-12-15','https://www.mcdonalds.co.jp/quality/allergy_Nutrition/nutrient/','kcal protein fat sat carbs sugar salt'],
 ['MOS Burger','JP','2026-11-11','https://www.mos.jp/menu/pdf/nutrition.pdf','kcal protein fat carbs na potassium ca p fe a b1 b2 b3 c d e cholesterol fiber salt'],
 ['Yoshinoya','JP','2026-12-16','https://www.yoshinoya.com/pdf/allergy/','kcal protein fat carbs salt'],
 ['Starbucks','JP','2026-12-02','https://product.starbucks.co.jp/allergy/nutrient/','kcal protein fat carbs na fiber sat potassium trans caffeine'],
 ['Chick-fil-A','US','2026-12-23','https://www.chick-fil-a.com/nutrition-allergens','kcal fat sat trans cholesterol na carbs fiber sugar protein'],
 ['Chipotle','US','2025-03','https://www.chipotle.com/content/dam/chipotle/menu/nutrition/US-Nutrition-Facts-Paper-Menu-3-2025.pdf','kcal fat sat trans cholesterol na carbs fiber sugar protein'],
 ['Starbucks','GB','2026-12-17','https://www.starbucks.co.uk/sites/starbucks-uk-pwa/files/2026-12/HOL_26_UK_AllergenBook_CORE_BEVERAGE_v05.pdf','kcal fat sat carbs sugar fiber protein salt caffeine'],
 ['Zetteria','JP','2026-12-16','https://images.zensho.co.jp/materials/zetteria/allergen/nutrition.pdf','kcal protein fat carbs salt'],
 ["KFC", "JP", "2026-11-25", "https://www.kfc.co.jp/api/assets/food-info-nutrition", "kcal protein fat carbs na potassium ca p fe retinol a b1 b2 b3 c fiber salt"],
 ["Burger King", "JP", "2026-11-06", "https://www.burgerking.co.jp/images/org/pdf/2026/11/05/b0d5622d-f50c-409e-8721-01563da67cb6.pdf", "kcal protein fat carbs salt na"],
 ["Five Guys", "US", "2026-09-01", "https://www.fiveguys.com/wp-content/uploads/2025/07/five-guys-us-nutrition-allergen-guide-english-1-final.pdf", "kcal fat sat trans cholesterol na carbs fiber sugar protein"],
 ["Five Guys", "GB", "2026-02-13", "https://media.fiveguys.com/uk/2026/02/FGUK_FOH_allergen_ingredient_nutrition_LF_LW_Digital_A4_202512209A.pdf", "kcal fat sat carbs sugar fiber protein salt"],
 ["Hungry Jack's", "AU", "2026-02-17", "https://www.hungryjacks.com.au/Upload/HJ/Media/Media/Nutritional-Guide-17-February-2026-Final-Whopper-Beef-Nutritionals.pdf", "kcal protein fat sat carbs sugar na kJ"],
];
const itStart=descriptors.length;
descriptors.push(...italyDescriptors);
export const restaurantSources=descriptors.map(([chain,market,date,url],i)=>({chain,market,date,url,...(i===4||descriptors[i][5]?{retrieved:true}:{}),...(i===0?{dataUrl:'https://www.mcdonalds.co.jp/api/v1/product_menu.json'}:{}),...(i===3?{dataUrl:'https://product.starbucks.co.jp/allergy/json/nutritions.json'}:{})}));
const markets={IT:/\b(?:italy|italia|(?<!salame )milano(?! salami)|milan|roma|rome|bologna|torino|turin|napoli|naples|venezia|venice|florence|firenze)\b|イタリア/,AU:/\b(?:australia|australian|au|aus|sydney|melbourne)\b|オーストラリア/,JP:/\b(?:japan|japanese|jp|jpn|tokyo|osaka|kyoto)\b|日本|東京|大阪|京都/,US:/\b(?:u\.?s\.?a?|united states(?: of america)?|the states)\b|アメリカ(?!ン|ーノ)|米国/,GB:/\b(?:uk|u\.k|gb|gbr|britain|united kingdom|england|london|scotland|wales)\b|英国|イギリス/};
const chains=[
 ["McDonald's",/\b(?:mc[ -]?donald['’]?s?|maccas|mcdo|mccafe|mickey d['’]?s)\b|\bmccaf[èé](?=\s|$|[,.])|マクドナルド|マクド(?=の|で|[、,:\s]|$)|マック(?=の|で|[、,:\s]|$)/],
 ['MOS Burger',/\bmos(?: ?burger)?\b|モスバーガー|モス(?=の|で|$)/],
 ['Yoshinoya',/\byoshinoya\b|吉野家/],
 ['Starbucks',/\b(?:starbucks|sbux)\b|スターバックス|スタバ/],
 ['Chick-fil-A',/\bchick[ -]?fil[ -]?a\b/],
 ['Chipotle',/\bchipotle(?: mexican grill)?\b/],
 ['Zetteria',/\bzetteria\b|ゼッテリア/],
 ['KFC',/\bkfc\b|\bkentucky fried chicken\b|ケンタッキー(?:フライドチキン)?/],['Burger King',/\bburger king\b|バーガーキング/],
 ['Five Guys',/\bfive guys\b|\b5 guys\b/],["Hungry Jack's",/\bhungry jack['’]?s\b/],
 ['Findus',/\b(?:findus|4 salti in padella)\b/],['cameo',/\bcameo\b/],['Giovanni Rana',/\b(?:giovanni rana|rana)\b/],['Mulino Bianco',/\bmulino bianco\b/],['Fratelli Beretta',/\b(?:fratelli )?beretta\b/],
 // Routing hints only. Never use another chain's entries.
 ['Sukiya',/\bsukiya\b|すき家/],['Matsuya',/\bmatsuya\b|松屋/],
 ['Subway',/\bsubway\b|サブウェイ/],["Wendy's",/\bwendy['’]?s\b|ウェンディーズ/],
 ['Taco Bell',/\btaco bell\b|タコベル/],['Shake Shack',/\bshake shack\b|シェイクシャック/],
 ['In-N-Out',/\bin[ -]n[ -]out\b/],['Lotteria',/\blotteria\b|ロッテリア/],
 ['Domino’s',/\bdomino['’]?s\b|ドミノピザ/],['Pizza Hut',/\bpizza hut\b|ピザハット/],
];
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[®™]/g,'').replace(/\s+/g,' ').trim();
const key=s=>norm(s).replace(/[èé]/g,'e').replace(/&/g,'and').replace(/[\s'’!(),·・\-‐–—]/gu,'');
const japanese=s=>/[ぁ-んァ-ヶ一-龥]/u.test(s);
export function mentionedChains(text){
 const s=norm(text);
 return chains.filter(([,re])=>re.test(s)).map(([c])=>c);
}
const region=t=>norm(t)==='it'?'IT':Object.keys(markets).find(k=>markets[k].test(norm(t)));
const aliases={
 'Freshly-Brewed Sweetened Iced Tea':['sweetened iced tea','sweet iced tea','sweet tea'],
 'Freshly-Brewed Iced Tea Unsweetened':['unsweetened iced tea','unsweet iced tea'],
 'Flour Tortilla (taco)':['taco flour tortilla','taco size flour tortilla','taco-sized flour tortilla'],
 'Flour Tortilla (burrito)':['burrito flour tortilla','burrito size flour tortilla','burrito-sized flour tortilla'],
 'Guacamole (large)':['large guacamole','large guac'],
 'Queso Blanco (large)':['large queso blanco'],
 'Queso Blanco (side)':['side of queso blanco','queso blanco on the side'],
 'Extra Shot':['extra espresso shot','add espresso shot'],
 'Café Latte':['hot café latte','hot caffe latte','カフェラテ ホット'],
 'Strawberry Cheesecake':['cheesecake alla fragola'],
 'Coca Cola':['coke','コーラ'],'Coca-Cola Zero Sugar':['Coke Zero','Coca Cola Zero','Coke Zero Sugar','コーラゼロ'],
 'Whopper Cheese':['Whopper with Cheese','Cheese Whopper'],'Whopper Cheese Jr':['Whopper Jr with Cheese'],'Double Whopper Cheese':['Double Whopper with Cheese'],
 'Whopper Double':['Double Whopper'],'Whopper Double Cheese':['Double Whopper with Cheese','Double Whopper Cheese'],
 'Cheeseburger Double':['Double Cheeseburger'],'Cheeseburger Triple':['Triple Cheeseburger'],
 'Original Chicken':['Original Recipe Chicken','original recipe','オリジナルチキン'],'Chicken Nuggets':['nuggets','ナゲット'],
 'Fries':['french fries','ポテト'],'Cajun Fries':['Cajun Style fries'],
 'Big Mac':['BigMac','ビックマック'],'Double Cheeseburger':['Double Cheese Burger','ダブチ'],
 'McGriddles Sausage':['Sausage McGriddle','Sausage McGriddles'],
 'McGriddles Sausage & Egg':['Sausage and Egg McGriddle','Sausage and Egg McGriddles'],
 'McGriddles Bacon & Egg':['Bacon and Egg McGriddle','Bacon and Egg McGriddles'],
 'Teriyaki McBurger':['Teriyaki burger','てりやきバーガー'],'Chicken McNuggets':['McNuggets','chicken nuggets','nuggets','ナゲット','マックナゲット'],
 'McFry':['fries','French fries','McFries','McDonalds fries','フライドポテト','ポテト'],
 'Chicken Sandwich':['original chicken sandwich'],'Waffle Potato Fries':['waffle fries','fries'],'Nuggets':['chicken nuggets'],
 'Beef Bowl':['gyudon','gyudon beef bowl','beef rice bowl'],'Pork Bowl':['butadon','pork rice bowl'],
 'Cilantro-Lime White Rice':['white rice'],'Cilantro-Lime Brown Rice':['brown rice'],
 'Guacamole (topping/side)':['guacamole','guac'],'Romaine Lettuce (tacos)':['romaine lettuce'],
 'Fresh Tomato Salsa':['mild salsa'],'Fajita Vegetables':['fajita veggies'],
 'Double ZEPPIN Beef Burger':['Double ZEPPIN Supreme Beef Burger','ZEPPIN Double Beef Burger'],
 'ZEPPIN Beef Burger':['ZEPPIN Supreme Beef Burger'],
};
const sizeMap={Jumbo:['ジャンボ','ジャンボサイズ'],Box:['ボックス'],Small:['S','Sサイズ','小盛','小盛り'],Medium:['M','Mサイズ'],Regular:['並','並盛','並盛り','namimori'],Large:['L','Lサイズ','大盛','大盛り','omori'],'Extra large':['特盛','特盛り'],'Super large':['超特盛','超特盛り'],'Extra beef':['アタマの大盛'],'Extra pork':['アタマの大盛'],Short:['ショート'],Tall:['トール'],Grande:['グランデ'],Venti:['ベンティ','ヴェンティ']};
const milkMap={no_change:['','standard recipe'],milk:['','regular milk','standard milk','ミルク'],low_fat:['low fat milk','低脂肪乳','低脂肪タイプ'],non_fat:['nonfat milk','skim milk','無脂肪乳'],soy:['soy milk','豆乳','ソイ'],almond:['almond milk','almond drink','アーモンドミルク'],oat:['oat milk','oat drink','オーツミルク'],breve:['breve','ブレべ'],skimmed:['skimmed milk','skim milk'], 'semi-skimmed':['semi-skimmed milk'],whole:['whole milk'],soya:['soya drink','soy milk','soya milk'],coconut:['coconut milk','coconut drink']};
const milkName=milk=>milk==='no_change'?'standard recipe':milk==='milk'?'standard milk':milkMap[milk]?.[0]||'';
function sizes(size){
 if(!size)return [''];
 const count=size.match(/^(\d+) ct$/);
 return count?[size,...[' count',' pieces',' pcs',' piece','ピース','個入り','個'].map(u=>count[1]+u)]:[size,...(sizeMap[size]||[])];
}
const index=[],lookups=new Map();
const ready=new Set();
function build(chainName,regionCode){
 const ids=restaurantSources.flatMap(({chain,market},i)=>!ready.has(i)&&(!chainName||chain===chainName)&&(!regionCode||market===regionCode)?[i]:[]);
 if(!ids.length)return;
 ids.forEach(i=>ready.add(i));
 const all=[...rows,...italian.map(([i,...r])=>[i+itStart,...r]),...zetteria.map(([ja,en,...v])=>[7,en,ja,'','','p1:'+ja,'',v,[]])];
 for(const [i,dish,jp,size,milk,id,portion,values,extra,ingredients,urlIT] of all){
  if(!ids.includes(i))continue;
  const {chain,market,date,url:menuUrl}=restaurantSources[i];
  const page=id.match(/^p(\d+):/)?.[1]|| (i===5?'2':'');
  const url=urlIT||(i===0?'https://www.mcdonalds.co.jp/products/'+id+'/':menuUrl+(page?'#page='+page:''));
  const raw=[dish,jp,...extra,...(aliases[dish]||[])].filter(Boolean);
  // Generate names from the publisher row so that a flavour, size or
  // milk option can never be transferred to an unlisted product.
  if(i===0&&jp){
   if(/[ァ-ヶ一-龯]\s+[ァ-ヶ一-龯]/u.test(jp))raw.push(jp.replace(/([ァ-ヶ一-龯])\s+(?=[ァ-ヶ一-龯])/gu,'$1の'));
   // The same size can have two recipes. Never drop the service type.
   const service=norm(jp).match(/^(.+?)\s*\((テイクアウト用|店内用)\)$/);
   if(service){
    const take=service[2]==='テイクアウト用';
    for(const mode of take?['持ち帰り用','お持ち帰り用','テイクアウト用','持ち帰り','お持ち帰り','テイクアウト']:['店内用','店内','イートイン'])
     raw.push(mode+'の'+service[1],service[1]+'('+mode+')');
    const base=dish.replace(/ \((Takeout|Dine-in)\)$/,'');
    for(const mode of take?['takeout','takeaway','to go']:['dine-in','for here'])raw.push(mode+' '+base,base+' '+mode);
   }
  }
  if(i===10&&dish==='Fries'&&id.endsWith(' Five Guys Style'))raw.push('Five Guys Style fries');
  if(i===0&&/^McShake /.test(dish))raw.push(dish.slice(8)+' McShake');
  if(i===3&&/ Frappuccino Blended Cream$/.test(dish))
    raw.push(dish.replace(/ Frappuccino Blended Cream$/,' Cream Frappuccino'));
  if(i===9&&/ Jr$/.test(dish))raw.push(dish.replace(/ Jr$/,' Junior'));
  if(market==='IT'&&chain==="McDonald's"&&jp==='Cono'&&dish==='Ice Cream Cone')raw.push(jp+' gelato');
  if(i===5&&/^\d+ (?:fl )?oz$/i.test(portion)){
   for(const name of raw.slice()){
     raw.push(portion+' serving of '+name,name+' '+portion);
     if(/\bSalsa$/i.test(name))raw.push('side of '+name+' '+portion);
     if(/^Chips \((regular|large)\)$/i.test(name))
        raw.push(name.slice(7,-1)+' bag of chips '+portion,name.slice(7,-1)+' chips',name.slice(7,-1)+' bag of chips');
   }
  }
  if(i===4){
   // A single bag is the listed serving only for the individually
   // sized chips. Never interpret a plural bag count as one serving.
   if(/ Chips$/.test(dish)&&!size&&/^\d+g$/.test(portion))raw.push('bag of '+dish,'bag of '+portion+' '+dish);
   if(/no hash brown$/i.test(dish))raw.push(dish+'s');
   // Bind a complete drink recipe including both sweetness choices.
   const split=dish.match(/^(.+?) \((.+?) Tea, (.+?) Lemonade\)$/i);
   if(split)raw.push(split[1]+' with '+split[2]+' tea and '+split[3]+' lemonade');
  }
  if(jp&&jp.includes('※'))raw.push(jp.split('※')[0].trim());
  if(i===3&&/\bStarbucks\b/i.test(dish))raw.push(dish.replace(/\bStarbucks\s+/i,''));
  if(market==='IT'&&chain==="McDonald's"&&/cioccolato/i.test(jp))raw.push(jp.replace(/ cioccolato/i,' al cioccolato'));
  if(i===3||i===6){
   for(const name of [dish,jp].filter(Boolean)){
    const iced=/\(iced\)|\(アイス\)/i.test(name),hot=/\(hot\)|\(ホット\)/i.test(name);
    const base=name.replace(/\((?:hot|iced|ホット|アイス)\)/i,'').replace(/ blended (?:coffee?|cream|beverage)$/i,'').trim();
    const shorter=base.replace(/^Caff[eè]\s+/i,'').replace(/^スターバックス\s*/,'');
    const names=[base,shorter,shorter.replace('Milk Latte','Latte')];
    if(i===3&&/^Decaf Caff[eè] Latte$/i.test(base))names.push('Decaf Starbucks Latte','Decaf Latte');
    if(i===3&&/^ディカフェ/.test(base)){
     const compact=base.replace('スターバックス','');
     names.push(compact,compact.replace('ディカフェ','デカフェ'),base.replace('ディカフェ','デカフェ'));
    }
    for(const n of names){
     if(iced||hot){
      if(/^Decaf /.test(n))raw.push(n.replace(/^Decaf /,iced?'Decaf iced ':'Decaf hot '));
      if(/^(ディカフェ|デカフェ)/.test(n))raw.push(n.replace(/^(ディカフェ|デカフェ)/,iced?'$1アイス':'$1ホット'));
     }
     if(!iced)raw.push(n);
     if(iced||hot||i===6&&!/^iced/i.test(n))raw.push((japanese(n)?(iced?'アイス':'ホット'):(iced?'iced ':'hot '))+n);
    }
   }
  }
  const listed=[...new Set(raw)],ss=sizes(size);
  if(chain==='Five Guys'&&market==='GB'&&size==='Regular')ss.push('reg','reg.');
  if(market==='IT'&&size){
   const count=size.match(/^(\d+) ct$/);
   if(count)ss.push(count[1],count[1]+' pezzi',count[1]+' pz','da '+count[1],count[1]+' pezzo','x'+count[1]);
   if(size==='Small')ss.push('piccole','piccola','piccolo','regolari');
   if(size==='Medium')ss.push('medie','media','medio');
   if(size==='Large')ss.push('grandi','grande');
  }
  const variant=milkName(milk);
  const row={chain,market,date,id,dish,jp,size,milk,variant,aliases:listed,url,menuUrl,values,portion,i,ingredients};
  index.push(row);
  const mapKey=chain+market;
  if(!lookups.has(mapKey))lookups.set(mapKey,new Map());
  const table=lookups.get(mapKey);
  function add(k){
   if(!k)return;
   if(!table.has(k))table.set(k,row);
   else if(table.get(k)!==row)table.set(k,null);
  }
  const milks=milk==='milk'&&dish.startsWith('Hojicha Classic')?['milk','standard milk','ミルク','regular milk']:milkMap[milk]||[''];
  const sz=ss.map(key),ms=milks.map(key);
  if(i===6&&['oat','almond','soya','coconut'].includes(milk))ms.push(milk==='soya'?'soy':milk);
  for(const nn of new Set(listed.map(key)))for(const xx of sz)for(const yy of ms){
   add(xx+yy+nn);add(yy+nn+xx);add(nn+xx+yy);add(xx+nn+yy);
   if(!yy&&xx&&/^(iced|hot)/.test(nn))add(nn.replace(/^(iced|hot)/,'$1'+xx));
   if(yy&&/^(iced|hot)/.test(nn))add(xx+nn.replace(/^(iced|hot)/,'$1'+yy));
   if(yy){add(yy+xx+nn);add(nn+yy+xx);add(xx+nn+'with'+yy);add(nn+xx+'with'+yy)}
   if(!yy&&/burger$|bigmac$|sandwich$|pie$/.test(nn))add(xx+nn+(/sandwich$/.test(nn)?'es':'s'));
   if(!yy&&/ ct$/.test(size)&&/nuggets$/.test(nn))add(parseInt(size)+nn);
  }
 }
}
function itemOf(row,servings){
 const {chain,market,date,id,dish,jp,size,milk,variant,url,menuUrl,values,portion,i}=row;
 const entries=descriptors[i][4].split(' ').map((k,j)=>[k,values[j]]).filter(([,v])=>Number.isFinite(v));
 const panel=Object.fromEntries(entries),salt=panel.salt;
 delete panel.salt;
 const energyKJ=panel.kJ;
 delete panel.kJ;
 const published=Object.keys(panel).filter(k=>!energyKJ||k!=='kcal'),calculated=energyKJ?['kcal']:[];
 if(salt!=null&&panel.na==null){panel.na=(market==='GB'||market==='EU'||market==='IT')?salt*400:salt*1000/2.54;calculated.push('na')}
 const country=({IT:'Italy',JP:'Japan',US:'US',GB:'UK',AU:'Australia'})[market];
 const g=portion.match(/^([0-9.]+)\s*g(?: · includes [0-9.]+ g (?:oil|butter))?$/i);
 // Convert only weight ounces. A fluid ounce is a volume, not a mass.
 const oz=portion.match(/^([0-9.]+)\s*oz$/i);
 const weight=g&&Number(g[1])>0?{referenceGrams:Number(g[1])}:
   oz&&Number(oz[1])>0?{referenceGrams:Number(oz[1])*28.349523125}:{};
 const materials=row.ingredients?.length?{ingredients:[...row.ingredients]}:{};
 const receipt=[chain+' '+country,jp||dish,date+(i===4||descriptors[i][5]?' (retrieved)':''),energyKJ?energyKJ+' kJ per serving, kcal calculated':calculated.length?salt+' g salt per serving, sodium calculated':'',[1,8].includes(i)?'Zero includes traces':''].filter(Boolean);
 const qualifiers=[size,variant].filter(Boolean);
 const pack=market==='IT'&&['Giovanni Rana','Fratelli Beretta'].includes(chain);
 const unit=pack?'Whole pack · scaled from the per 100 g label':
  portion==='Air fryer'?'2 pieces · air fryer':portion?portion+' per serving':'Menu serving';
 return {
  name:chain+' '+dish+(qualifiers.length?' · '+qualifiers.join(', '):''),
  basisUnit:'serving',servings,noAutoMatch:true,values:panel,published,calculated,
  source:'Menu nutrition · '+receipt.join(' · '),url,
  note:[unit,i===5?'Standard component':'',i===0&&id==='4010'?'Butter and syrup excluded':'',(i===0&&dish==='Chicken McNuggets'||i===9&&dish.includes('Nuggets'))?'Sauce excluded':''].filter(Boolean).join(' · '),
  ...weight,restaurant:{chain,market,id,dish,size,milk,date,menuUrl,...weight,...materials},
 };
}
export function menuIndex(chain,market){
 const c=chain&&mentionedChains(chain)[0],m=market&&region(market);
 build(c,m);
 return index.filter(x=>(!chain||x.chain===c)&&(!market||x.market===m)).map(({chain,market,id,dish,jp,size,milk,aliases,url,menuUrl})=>({chain,market,id,dish,jp,size,milk,aliases:[...aliases],url,menuUrl}));
}
function context(raw,preferred,place){
 if(typeof raw!=='string'||raw.length>2000)return;
 let text=norm(raw.replace(/([0-9０-９])(?=[½¼¾])/gu,'$1 ')).replace(/⁄/g,'/').replace(/^(\d+) (\d+)\/(\d+)\s+/,(_,w,n,d)=>Number(n)>0&&Number(n)<Number(d)?(Number(w)+Number(n)/Number(d))+' ':_).replace(/[。.!]+$/,'').replace(/^i (?:had|ate|ordered|drank|got|bought) /,'');
 text=text.replace(/^(?:my )?(?:breakfast|lunch|dinner|snack) was /,'').replace(/ (?:this (?:morning|afternoon|evening)|today|last night)$/,'').replace(/,? please$/,'').replace(/^(?:for (?:breakfast|lunch|dinner),? |today,? )/,'').replace(/^i (?:had|ate|ordered|drank|got|bought) /,'').replace(/ for (?:breakfast|lunch|dinner|me)$/,'');
 text=text.replace(/^(?:just )?(?:had|ate|ordered|drank|got|bought) /,'')
  .replace(/^(?:今朝|朝|昼|夜)(?:は|に)(?=日本|東京|大阪|京都)/,'')
  .replace(/^(?:(?:今日|昨日|今朝|今夜|きょう|きのう)(?:の|は)?)?(?:朝食|お昼|昼食|朝ごはん|昼ごはん|晩ごはん|夕飯|夕食|夜食|おやつ)(?:に|は|で)/,'')
  .replace(/\((日本|東京|japan|jp|us|usa|uk|united kingdom|united states|australia)\)/g,' $1 ')
  .replace(/\bjr\.(?=\s|$)/g,'jr');
 // A time-of-day lead-in may end with Japanese punctuation.
 text=text.replace(/^(?:朝|昼|夜|今日|昨日|今朝|夕方|今夜|さっき)(?:は|に)?[、,]\s*(?=日本|東京|大阪|京都)/,'');
 text=text.replace(/[朝夜](?=マック(?:で|の|[、,:\s]))/g,'');
 const chainNames=mentionedChains(text);
 if(chainNames.length>1)return;
 const known=preferred&&mentionedChains(preferred)[0];
 if(preferred&&(!known||chainNames.length&&chainNames[0]!==known))return;
 const chain=known||chainNames[0];
 if(!chain||!restaurantSources.some(x=>x.chain===chain))return;
 const marketsFound=Object.keys(markets).filter(m=>markets[m].test(text));
 if(marketsFound.length>1)return;
 const supplied=place&&region(place);
 if(place&&(!supplied||marketsFound.length&&marketsFound[0]!==supplied))return;
 // The country code is accepted as uppercase metadata, never as the pronoun "it".
 const italianCode=/\bIT\b/.test(raw);
 if(italianCode&&[supplied,...marketsFound].some(m=>m&&m!=='IT'))return;
 const market=supplied||marketsFound[0]||(italianCode||chain==='Findus'&&/\b4 salti in padella\b/.test(text)?'IT':null)||((japanese(text)||chain==='Zetteria')?'JP':null);
 // A price is metadata only with an explicit matching market and a
 // complete terminal currency amount. Bare numbers remain ambiguous.
 const price=text.match(/(?:,?\s+|,)(?:\()?([¥$£])\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d{2})?\)?$/);
 if(price&&({JP:'¥',US:'$',AU:'$',GB:'£'})[market]===price[1]&&!(market==='JP'&&price[3]))
  text=text.slice(0,price.index).trim();
 if(market==='IT'){
  // Keep product words such as the Milano in Salame Milano.
  const location=new RegExp('(?:\\b(?:in|a|da|di|from) )?(?:'+markets.IT.source+')','g');
  if(italianCode)text=text.replace(/\bit\b/,' ');
  text=text.replace(location,' ')
   .replace(/\s*(?:€\s*\d{1,2}[,.]\d{2}|\d{1,2}[,.]\d{2}\s*€)$/,'')
   .replace(/\s+/g,' ').trim();
 }else if(marketsFound.length){
  const location=new RegExp('(?:\\bin (?:the )?)?(?:'+markets[marketsFound[0]].source+')(?:で(?=[一二三四五0-9]))?');
  text=text.replace(location,' ').replace(/^\s*の/,'').replace(/\s+/g,' ').trim();
 }
 const pattern=chains.find(([c])=>c===chain)[1];
 // Consume a complete venue clause only. Preserve everything after
 // the order verb so an exclusion or a second dish cannot be lost.
 const visit='(?:i (?:went to|stopped (?:at|by)|visited|was at|ate at|ordered from|had (?:lunch|breakfast|dinner) at)|(?:today |yesterday )?i went to)';
 const order='(?:and (?:i )?|, (?:and )?(?:i )?|[.] (?:there )?i )(?:ate|got|had|ordered|drank|chose|bought|picked up) ';
 const visited=new RegExp('^'+visit+' (?:the )?('+pattern.source+')(?: |(?=[.,]))'+order);
 text=text.replace(visited,(_,venue)=>venue+' ');
 if(market==='JP'){
   text=text.replace(new RegExp('^(?:で|にある)?('+pattern.source+')(?:に(?:行って|行き|寄って|入って)|にて|へ行って|へ行き|に行きました[。、, ]+)[、, ]*'),'$1で')
     .replace(new RegExp('^で(?='+pattern.source+')'),'');
 }
 const before=text;
 if(market==='IT'){
  // Removing the brand must leave an entire supported order.
  text=text.replace(new RegExp('(?:\\b(?:al|alla|da|dal|dalla|del|della|di|di marca|da parte di|presso|from|by|at) )?(?:'+pattern.source+')'),' ')
   .replace(/\s+/g,' ').replace(/^[:—, ]+|[,: ]+$/g,'').trim()
   .replace(/^(?:oggi|ieri|stamattina|stasera)[, ]+/,'')
   .replace(/^(?:a|per) (?:colazione|pranzo|cena|merenda|dessert|dolce)[, ]+/,'')
   .replace(/^(?:sono (?:andat[oa]|stat[oa]|passat[oa])|mi sono fermat[oa])[, ]+(?:e |dove )(?=ho (?:mangiato|preso|ordinato|bevuto|consumato) )/,'')
   .replace(/^(?:ho )?(?:mangiato|preso|ordinato|bevuto|consumato) /,'')
   .replace(/\s+(?:a|per) (?:colazione|pranzo|cena|merenda)$/,'')
   .replace(/^di /,'').replace(/\s+/gu,' ').trim();
  return {chain,market,text,before,productLine:chain==='Findus'&&/\b4 salti in padella\b/.test(before)};
 }
 // Prefer a named restaurant after "from" over the same brand within a dish name.
 const suffix=new RegExp('\\s+(?:from|at|by) (?:the )?(?:'+pattern.source+')(?=$| and (?:i )?(?:ate|had|finished) )');
 if(suffix.test(text))text=text.replace(suffix,'').trim();
 else text=text.replace(pattern,' | ').replace(/\s+/g,' ').replace(/(?:\b(?:from|at|by|in) |の)?\|(?: ?(?:の|で))?/,' ').replace(/\s+/g,' ').replace(/(?: in)?[,. ]+$/,'').trim();
 text=text.replace(/^[:：, ]+|(?:を)?(?:食べました|食べた|飲みました|飲んだ|頼みました|頼んだ|注文した|注文しました|購入しました)(?:よ|ね)?$/g,'').trim();
 text=text.replace(/^(?:[—–:,、]\s*|-\s+)/,'').replace(/^の\s*/,'')
  .replace(/^(?:i (?:just )?(?:had|ate|ordered|drank|got|bought) )?(?:the )?/,'')
  .replace(/\s+,\s*$/,'').replace(/\s*(?:の|、)\s*(?=(?:小盛|並盛|大盛|特盛|超特盛|アタマの大盛))/, '')
  .replace(/^(?:(?:my |our )?(?:breakfast|lunch|dinner|snack|order|meal) (?:was|is|included|consisted of) )/,'')
  .replace(/(?:を)?(?:にした|にしました|に決めた|で頼んだ|で注文した|を頼んだ|を注文した|注文した)$/,'')
  .replace(/(?:、|,)?単品で(?=[0-9一二三四五]+(?:個|つ))/,'')
  .replace(/の([sml])(?=$|[、と,])/,'$1')
  .replace(/の(?=(?:[sml]|ショート|トール|グランデ|ベンティ)サイズ)/g,'')
  .replace(/を(ショート|トール|グランデ|ヴェンティ|ベンティ)(?:サイズ)?で([一二三四五0-9]+)杯[、,]\s*(?:通常|普通|標準)のミルク$/,'$1ミルク$2杯')
  .replace(/(半分|[一二三四五0-9]+(?:個|本|つ|杯|人前))だけ$/,'$1')
  .replace(/を\s+(?=[一二三四五0-9])/,'を').trim();
 // A stated consumed fraction belongs to the single portion, not to the
 // order before it was split. Never divide multi-item orders implicitly.
 const split=text.match(/^i (?:split|shared) (?:a |an |the )?(.+?) and (?:i )?(?:ate|had|finished) (half|a quarter)(?: of it)?$/);
 if(split&&!/\b(?:and|two|three|four|five(?! guys)|half|double order)\b|[+&,;]|\d/.test(split[1]))text=(split[2]==='half'?'half ':'1/4 ')+split[1];
 if(chain==='MOS Burger'&&(!text||/^(?:\d+個|[一二三四五]つ)$/.test(text)))text=before;
 return {chain,market,text,before};
}
const valid=n=>Number.isFinite(n)&&n>=.01&&n<=100;
function findDish(text,table){
 const k=key(text),direct=table.get(k);
 // A plural English noun is not a size. The compact table also contains
 // aliases such as "Lemonade S", but "lemonades" lacks that boundary.
 if(direct?.size==='Small'&&/[a-zèé]s$/i.test(text)&&direct.aliases.some(a=>key(a)+'s'===k))return;
 if(direct)return direct;
 // Only reduce a regular grammatical plural if there is a real menu entry.
 const singular=text.replace(/ juniors$/,' junior').replace(/patties$/,'patty').replace(/(sandwich)es$/,'$1').replace(/(burger|whopper|bowl|latte|espresso|americano|cappuccino|muffin|twister|chicken|pie|wrap|biscuit|macchiato|mocha|wing|milkshake|lemonade|tortilla|waffle|mac|nugget|sandwich)s$/,'$1');
 if(singular!==text)return table.get(key(singular));
}
// A single typing error can name a product only within one known menu.
// This never repairs a quantity, size, region, dairy choice or model output.
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1||a.slice(0,2)!==b.slice(0,2))return false;
 if(a.length>b.length)[a,b]=[b,a];
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return i<a.length&&(a.slice(i+1)===b.slice(i+1)||
   (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)));
}
function spellingMatch(text,table){
 const phrase=norm(text);
 if(!/^[a-z ]{6,60}$/.test(phrase)||/\b(no|not|less|minus|add|extra|without|with|hold|diet|zero|free|light|hot|iced|decaf|small|medium|large|half|double|triple|single|vegan|vegetarian)\b/.test(phrase))return;
 const words=phrase.split(' ');
 let match;
 for(const r of index){
  if(r.size||r.milk||lookups.get(r.chain+r.market)!==table)continue;
  for(const alias of r.aliases){
   const target=norm(alias);
   if(!/^[a-z ]{6,60}$/.test(target))continue;
   const compare=target.split(' ');
   if(words.length!==compare.length)continue;
   const changes=words.filter((word,i)=>word!==compare[i]);
   if(changes.length!==1)continue;
   const pos=words.findIndex((word,i)=>word!==compare[i]);
   if(Math.min(words[pos].length,compare[pos].length)<3||!oneEdit(words[pos],compare[pos]))continue;
   if(match&&match!==r)return;
   match=r;
  }
 }
 return match;
}
// Only strip bounded grammatical wrappers. An unrecognised second
// clause must survive this stage so the whole lookup can abstain.
function mealPhrasing(text,market){
 let t=text.replace(/^\.\s+(?=\D)/,'')
  .replace(/^(?:for |at )?(?:breakfast|lunch|dinner|snack)[.,:]\s+/,'')
  .replace(/^(?:i (?:just )?(?:had|ate|ordered|drank|finished|got|bought) |just (?=one |an? |\d+ ))/,'')
  .replace(/ (?:at|for) (?:breakfast|lunch|dinner)(?: today| yesterday)?$/,'')
  .replace(/, (?:that['’]s|that was) my (?:portion|share)$/,'')
  .replace(/\. (?:those|these) (?:were|are) the only (?:components|items|ingredients)$/,'');
 // A division alone does not specify who ate how much. Require the
 // speaker's explicit share and exactly one unsized object of the split.
 const share=t.match(/^i (?:split|shared) (?:a |an |the )?(.+?) (?:equally|evenly|in half|in two equal portions) with (?:a|one|my) (?:friend|roommate|partner|classmate|sibling)\s*(?:[.] (?:log|count|i (?:ate|had|finished))|and (?:i )?(?:ate|had|finished)) my half$/);
 if(share&&!/\band\b|[+&,;]|\d/.test(share[1]))t='half '+share[1];
 if(market==='IT'){
  const split=t.match(/^ho (?:diviso|tagliato) in (?:due|2) (?:un|una|il|la) (.+?) e (?:ne )?ho mangiato (?:una |la )?met[àa]$/);
  if(split&&!/[+&;,]|\b(?:due|tre|quattro|e un[ao]?)\b/.test(split[1]))t='half '+split[1];
 }
 return t;
}
function single(text,table,spelling=false){
 if(!text)return;
 if(/^[-+]/.test(text))return;
 text=text.replace(/\b(small|medium|large|regular|little|mini) orders? of (?=(?:waffle |cajun |french )?fries$|hash browns$)/,'$1 ')
  .replace(/^((?:one|two|three|four|five|an?|\d+) )orders? of (?=(?:small|large|medium|little|regular|mini) )/,'$1');
 text=text.replace(/^double order of (?=.+s$)/,'two ')
  .replace(/^((?:one |an? )?)regular (?=(?:short|tall|grande|venti) (?:caff[eè] )?americano$)/,'$1');
 const direct=findDish(text,table);if(direct)return [direct,1];
 // Remove package counters only if they fit the selected row. A box
 // cannot be interpreted as a single individual piece or vice versa.
 const halfPiece=text.match(/^(.+?)(?:を)?[一1]ピースの半分$/u);
 if(halfPiece){
   const row=findDish(halfPiece[1],table);
   return row?.chain==='KFC'&&!row.size&&/ Chicken$/i.test(row.dish)?[row,.5]:undefined;
 }
 const box=text.match(/^(.+?)(?:を)?([一二三四五]|\d+)(箱|ピース)$/u);
 if(box){
   const r=findDish(box[1],table),n=({一:1,二:2,三:3,四:4,五:5})[box[2]]??Number(box[2]);
   const conforms=box[3]==='箱'?r?.size==='Box':r?.chain==='KFC'&&!r.size&&/ Chicken$/i.test(r.dish);
   if(conforms&&valid(n))return [r,n];
   return;
 }
 const fraction=text.match(/^(.+?)を(?:[一1](?:本|個|つ|杯)の)?([二三四五八]|\d+)分の([一二三四五七]|\d+)(?:だけ)?$/u);
 if(fraction){
   const toNumber=s=>({一:1,二:2,三:3,四:4,五:5,七:7,八:8})[s]??Number(s);
   const n=toNumber(fraction[3])/toNumber(fraction[2]),r=findDish(fraction[1],table);
   if(r&&valid(n)&&n<1)return [r,n];
   return;
 }
 if(/^(?:(?:one|a|1) )?slice of /.test(text)){
   const r=findDish(text.replace(/^(?:(?:one|a|1) )?slice of /,''),table);
   if(r?.chain==='Starbucks'&&/cheese ?cake$/i.test(r.dish)&&!r.size)return [r,1];
   return;
 }
 const normalBurger=text.match(/^regular (.+burger)$/i);
 if(normalBurger){
   const r=findDish(normalBurger[1],table);
   if(r?.chain==='MOS Burger'&&!r.size)return [r,1];
   return;
 }
 text=text.replace(/^((?:one|two|three|four|five|an?|\d+) )(?:(?:standard|whole|full) )/,'$1')
  .replace(/^((?:\d+\/\d+|\d+\.\d+) )of (?:an? |the )?/,'$1')
  .replace(/^(?:a |one )?quarter (?:of )?(?:an? |the )?/,'1/4 ')
  .replace(/^three quarters (?:of )?(?:an? |the )?/,'3/4 ')
  .replace(/^((?:one|two|three|four|five|an?|\d+) )(?:separate )?orders? of /,'$1')
  .replace(/^((?:half(?: of)?|one|two|three|four|five|an?|\d+\/\d+|\d+) )(?:(?:an?|one) )?(?:(?:standard|normal|full) )?(?:servings?|portions?) of /,'$1');
 const lead=text.match(/^(half(?: of)?|one|two|three|four|five|a|an|\d+(?:\.\d+)?|\d+\/\d+)(?:\s*[x×]\s*|\s+|(?=[ぁ-龥ァ-ヿ]))(?:an? |the )?(.+)$/u);
 const tail=text.match(/^(.+?)\s*(?:[x×]\s*(\d+(?:\.\d+)?)|(?:を)?([一二三四五]|\d+)\s*(?:個|つ|杯|人前|本)|(?:を)?半分)$/u);
 const n=lead?.[1]||tail?.[2]||tail?.[3];
 const units={a:1,an:1,one:1,two:2,three:3,four:4,five:5,half:.5,'half of':.5,一:1,二:2,三:3,四:4,五:5};
 const qty=units[n]??(n?.includes('/')?Number(n.split('/')[0])/Number(n.split('/')[1]):Number(n||.5));
 let name=lead?.[2]||tail?.[1];
 if(!name&&spelling){
  const guessed=spellingMatch(text,table);
  if(guessed)return [guessed,1,text];
 }
 if(!valid(qty)||!name)return;
 const found=findDish(name,table);if(found)return [found,qty];
 if(spelling){
  const guessed=spellingMatch(name,table);
  if(guessed)return [guessed,qty,name];
 }
}
// Italian menus share words with generic recipes. Match only complete names
// from the selected publisher. A packet, a piece and a serving are distinct.
const italianNumbers={un:'1',uno:'1',una:'1',due:'2',tre:'3',quattro:'4',cinque:'5',sei:'6',sette:'7',otto:'8',nove:'9',dieci:'10',dodici:'12',mezzo:'half',mezza:'half'};
function italianPiece(text,map,chain){
 if(['Giovanni Rana','Mulino Bianco','Fratelli Beretta'].includes(chain)&&/\b(?:portions?|servings?)\b/.test(text))return;
 const direct=single(text,map);if(direct)return direct;
 let t=text.replace(/^(?:la |una )?met[àa] (?:dell['’]|del(?:la|lo)? |di (?:un[ao]? )?)/,'half ')
  .replace(/^un quarto (?:dell['’]|del(?:la|lo)? |di (?:un[ao]? )?)/,'1/4 ')
  .replace(/^tre quarti (?:dell['’]|del(?:la|lo)? |di (?:un[ao]? )?)/,'3/4 ')
  .replace(/^(?:il|la|lo|le|i|gli) /,'').replace(/^(?:un|l)['’]/,'')
  .replace(/^(un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|dodici|mezzo|mezza)\b/,v=>italianNumbers[v])
  .replace(/^half (?:della |del |di (?:un|una) )/,'half ');
 if(chain==="McDonald's"){
  // A numbered box describes one order of that count, not N servings.
  const count=t.match(/^(?:1 |a |one )?(?:porzione|confezione|scatola) da (\d+) (?:pezzi (?:di )?)?(.+)$/);
  if(count){
   const row=findDish(count[1]+' '+count[2],map);
   return row?.size===count[1]+' ct'?[row,1]:undefined;
  }
  t=t.replace(/\bcheesecake (?:alla|al) /,'cheesecake ');
 }
 // A serving of a family tray or bag of biscuits does not identify the eaten mass.
 if(!['Giovanni Rana','Fratelli Beretta','Mulino Bianco'].includes(chain))
  t=t.replace(/^((?:\d+|one|two|three|four|five|a|half) )?(?:porzion[ei] (?:di )?|(?:servings?|portions?) of )/,'$1');
 if(chain==='Findus'){
  t=t.replace(/\b4 salti in padella /,'');
  // Compare the stated preparation to Findus's "per porzione" row.
  // A cooking medium is not the dish mass. Never add another oil portion,
  // subtract water, convert a raw weight or discard a conflicting method.
  const cooked=t.match(/^(.*?)\s*,?\s+(?:una porzione )?(?:(?:preparat|cott|fatt)[aoei](?: (in pentola|al forno|in padella))?|(?:preparat[aoei] )?come da (?:confezione|istruzioni))(?:\s*,?\s+con (?:i )?(\d+(?:\.\d+)?) ?g (?:di |d['’])(olio|burro)(?: (?:indicati|previsti))?)?$/);
  if(cooked)t=cooked[1].trim();
  const front=t.match(/^(?:1 )?(?:da )?(\d+) ?g di (.+)$/);
  const back=t.match(/^(.*?)\s*,?\s+(?:una porzione da )?(\d+) ?g$/);
  if(cooked||front||back){
   if(front&&back)return;
   const mass=front?.[1]??back?.[2];
   const portion=single(front?.[2]??back?.[1]??t,map);
   if(!portion||portion[1]!==1)return;
   const {id,portion:source}=portion[0];
   const declared=source.match(/^(\d+) g(?: · includes (\d+(?:\.\d+)?) g (oil|butter))?$/);
   if(!declared||mass&&mass!==declared[1])return;
   if(cooked){
    const [, ,method,fat,medium]=cooked;
    // The no-fat cooking methods below are those of the archived panels.
    const expected=declared[2]?'in padella':{
     'filetti-di-merluzzo':'in pentola','minestrone-tradizione-con-pasta':'in pentola',
     'zuppa-pasta-e-fagioli':'in pentola','lasagne-alla-bolognese':'al forno',
     'polpette-al-sugo':'in padella','tonnarelli-cacio-e-pepe':'in padella'
    }[id];
    if(method&&method!==expected)return;
    if(fat&&(fat!==declared[2]||(medium==='olio'?'oil':'butter')!==declared[3]))return;
   }
   return portion;
  }
  t=t.replace(/(?: preparat[aoei])? come (?:da|indicato sulla) confezione$/,'');
  if(/\bsofficini\b/.test(t)){
   // "Senza lattosio" is a distinct product, not a customizable topping.
   // Reorder the qualifier but still require the complete catalogued name.
   t=t.replace(/\s*,?\s+(?:(?:cott|fatt|preparat)[io] )?(?:in friggitrice ad aria|in (?:the |an )?air fryer|air fried)$/,'')
    .replace(/\bsofficini (senza lattosio) (.+)$/,'sofficini $2 $1')
    .trim();
   const intact=single(t,map);
   if(intact)return intact;
   t=t.replace(/\bsofficini (?:al|alla|alle) /,'sofficini ');
  }
 }
 if(chain==='Mulino Bianco'&&/\b(?:macin[ea]|abbracci[oi]?)\b/.test(t)){
  t=t.replace(/^(?:(\d+) )?biscott[oi] /,(_,n)=>n?n+' ':'').replace(/ biscuits?$/,'');
 }
 if(chain==='Giovanni Rana'||chain==='Fratelli Beretta'){
  // Grammage is part of each exact package identity. Never strip it or
  // multiply a pack by a number of grams.
  t=t.replace(/^ho (?:finito|consumato) (?:tutta la |una )(?:confezione|vaschetta) (?:di )?([^,]+?)(?:\s*,?\s+(?:acquistata|comprata))?$/,'$1')
   .replace(/^(?:a |one )?quarter of (?:a |the )?/,'1/4 ')
   .replace(/^three quarters of (?:a |the )?/,'3/4 ')
   .replace(/^half (?:of )?(?:a |the )/,'half ')
   .replace(/^(half|1\/4|3\/4) (\d+) ?g (?:pack|tray) of (.+)$/,'$1 $3 $2 g')
   .replace(/^([^\d,]+?)\s*,?\s+tutta la (?:confezione|vaschetta) da (\d+) ?g$/,'$1 $2 g')
   .replace(/^(half|1\/4|3\/4) (?:confezione|vaschetta|pack|tray) (?:da )?(\d+) ?g (?:di |of )?(.+)$/,'$1 $3 $2 g')
   .replace(/^(half|1\/4|3\/4) (?:confezione|vaschetta|pack|tray) (?:di|of) /,'$1 ')
   .replace(/,? (?:the )?(?:whole )?(\d+) ?g (?:pack|tray)$/,' $1 g')
   .replace(/ da (\d+) ?g$/,' $1 g')
   .replace(/^(?:(?:1|a|one|the) )?(?:(?:whole|entire) )?(?:(?:confezione|vaschetta) da )?(\d+) ?g (?:di )?(.+)$/,'$2 $1 g');
 }
 if(chain==='cameo'&&/^(?:1 )?pizza /.test(t))t=t.replace(/ intera$/,'');
 if(chain==="McDonald's"&&/^(?:one|two|three|four|five|an?|\d+) /.test(t))t=t.replace(/ sandwiches?$/,'');
 return single(t,map);
}
function italianOrder(text,map,chain){
 // A quantified plural can carry a redundant ownership note.
 text=text.replace(/^((?:due|2) .+?), entramb[ie] per me$/,'$1');
 if(chain==='Findus'){
  text=text.replace(/(?: preparat[aoei])?\s*,? come da (?:istruzioni|confezione)$/,'')
   .replace(/^(una porzione di .+?) e una di (.+?)(?:, entramb[ei])?$/,'$1 e una porzione di $2');
 }
 const whole=italianPiece(text,map,chain);if(whole)return [whole];
 // First try each intact product. Split only at a boundary for which both
 // sides are known, so e.g. ricotta e spinaci stays one recipe.
 const separator=/\s*(?:[+;&]|,\s*(?:(?:and|e|plus|poi|e poi) )?|\b(?:and|e|plus|piu)\b|\bpiù(?=\s)|\b(?:with|con)\b(?=\s+(?:small|medium|large|patatine|patate|barbecue sauce|(?:one|a|1|two|2) (?:portion|serving)s? of )))\s*/g;
 const joins=[...text.matchAll(separator)];
 if(!joins.length||joins.length>14)return;
 const sections=new Map();
 function match(start){
  if(sections.has(start))return sections.get(start);
  const exact=italianPiece(text.slice(start),map,chain);
  if(exact)return [exact];
  let result;
  for(const cut of joins){
   if(cut.index<=start)continue;
   const item=italianPiece(text.slice(start,cut.index),map,chain);
   if(!item)continue;
   const rest=match(cut.index+cut[0].length);
   if(!rest||rest.length>=12)continue;
   if(result)return;
   result=[item,...rest];
  }
  sections.set(start,result);
  return result;
 }
 return match(0);
}
function parse(text,chain,market,spelling=false){
 if(chain==='Findus'&&market==='IT'){
   // Convert an Italian decimal only inside a labelled cooking fat amount.
   text=text.replace(/( con (?:i )?\d+),(\d{1,2} ?g (?:di |d['’])(?:olio|burro)\b)/,'$1.$2');
 }
 if(!market||/\d,\d|\+\+|\d+\s*[-–]\s*\d/.test(text))return;
 build(chain,market);
 const map=lookups.get(chain+market);if(!map)return;
 text=mealPhrasing(text,market);
 if(market==='IT'){
   if(chain==="McDonald's")text=text
     .replace(/^(?:le|i|gli) (?=(?:chicken wings|chicken mcnuggets) da \d+ pezzi)/,'')
     .replace(/^(?:una|1) fetta di (?=torta )/,'')
     .replace(/ con (?:una|1) (?:bustina|porzione) di (?=(?:ketchup|maionese|salsa barbecue)$)/,' e ')
     .replace(/(chicken wings|chicken mcnuggets) da (\d+) pezzi/,'$1 $2 pezzi');
   return italianOrder(text,map,chain);
 }
 if(market==='JP')text=text
   .replace(/の(?=(?:[1-9]\d?ピース|ジャンボ(?:サイズ)?|jumbo|box|ボックス)(?:[、,と]|$))/gu,'')
   .replace(/^定番の(?=[ァ-ヶ一-龯])/u,'')
   .replace(/の([sml])(?=を?(?:(?:[一二三四五]|\d+)(?:杯|個|つ)|半分))/gu,'$1')
   .replace(/の(ショート|トール|グランデ|ヴェンティ|ベンティ)(?=と|、|を?\d+杯)/gu,'$1')
   .replace(/\s*,\s*just the burger$/,(s)=>/^[^,&+]*(?:burger|whopper)\s*,\s*just the burger$/.test(text)?'':s);
 if(chain==='Starbucks'&&market==='JP')text=text
   .replace(/(?:、|,|を)\s*(?:普通|通常|標準)のミルク(?:で)?$/,'ミルク')
   .replace(/^(ショート|トール|グランデ|ヴェンティ|ベンティ)(?:サイズ)?の(.+?)ミルク$/u,(_,size,drink)=>/[、,と+]/.test(drink)?_:drink+size+'ミルク')
   .replace(/で[。、,]\s*ミルクは(アーモンドミルク|無脂肪乳|低脂肪乳|豆乳|オーツミルク|ブレべ)(?:に変更|にした|で)$/u,'で$1に変更')
   .replace(/(?:アイス|ホット)の/g,word=>word.slice(0,-1))
   .replace(/(ショート|トール|グランデ|ヴェンティ|ベンティ)サイズ/g,'$1')
   // A milk choice modifies the preceding drink and must be published
   // for that exact size. Keep the counter or consumed fraction intact.
   .replace(/\((ショート|トール|グランデ|ヴェンティ|ベンティ)\s*[,、]\s*(低脂肪乳|無脂肪乳|豆乳|ソイ|ミルク|アーモンドミルク|オーツミルク|ブレべ)\)/gu,'$1$2')
   .replace(/(?:の|を|、)(ショート|トール|グランデ|ヴェンティ|ベンティ)(?:で|を|、|,)?\s*(低脂肪乳|無脂肪乳|豆乳|ソイ|ミルク|アーモンドミルク|オーツミルク|ブレべ)(?:に変更して|に変更|にかえて|で)?(?=を?(?:[一二三四五0-9]+(?:杯|個|つ)|半分)|と|[、,]|$)/gu,'$1$2')
   .replace(/(オーツミルク|アーモンドミルク|豆乳|低脂肪乳|無脂肪乳)の/g,'$1')
   .replace(/(?:の|を)(ショート|トール|グランデ|ヴェンティ|ベンティ)で?$/,'$1')
   .replace(/(ドーナツボール)(\d+)袋$/,'$1$2個')
   .replace(/と、/g,'、');
 if(chain==='Chipotle')text=text.replace(/(?:,?\s+)(\d+ (?:fl )?oz)$/,' $1')
   .replace(/\((\d+ (?:fl )?oz)\)/g,'$1')
   .replace(/^(?:a |one )?side of ([a-z -]+ salsa \d+ (?:fl )?oz) with (?=(?:a |one )?(?:large|regular) bag of chips \d+ oz$)/,'side of $1 and ')
   .replace(/(large (?:guac(?:amole)?|queso blanco)) on the side$/,'$1');
 text=text.replace(/^just (?:the )?/,'').replace(/^half (?:of )?my /,'half ')
  .replace(/ (?:on (?:its|their) own|by (?:itself|themselves))$/,'');
 // Only an explicit repetition of the same component is emphasis.
 if(chain==='Chipotle')text=text.replace(/^(double (?:portion of )?)([a-z -]+?)\s*,\s*just (?:the )?\2$/,'$1$2')
  .replace(/^([a-z -]+), (?:one|a|1) (?:regular|standard|normal) (?:scoop|portion|serving)$/,'$1');
 const whole=single(text,map);
 if(whole)return [whole];

 if(chain==='Chipotle'){
  text=text.replace(/^(?:my |a )?(?:burrito )?bowl(?:[:,] | (?:had|contained) )/,'')
   .replace(/^(?:just |only )?(?:standard|normal) (?:portions|servings|scoops) of /,'');
 }
 if(chain==='Chipotle')text=text.replace(/^(?:a )?(?:burrito |rice (?=bowl (?:with|containing) .*(?:white|brown) rice))?bowl (?:with|containing) /,'');
 if(chain==='Chipotle')text=text.replace(/^(?:one|1|a) (?:serving|portion) each of /,'');
 // Hot + explicit cup size. Preserve iced/decaf variants and keep plant
 // alternatives distinct. Never fill an unspecified milk type here.
 if(chain==='Starbucks')text=text
  .replace(/\b(hot) (short|tall|grande|venti)\b/g,'$2 $1')
  .replace(/\b(cappuccino|latte|americano|mocha)s(?= (?:made )?with )/g,'$1')
  .replace(/, hot,?$/,'').replace(/\bmade with\b/g,'with');
 text=text.replace(/\bmac\s*(?:&|and)\s*cheese\b/g,'macandcheese')
  .replace(/\b(sausage|bacon)\s*(?:&|and)\s*egg (?=mcgriddle)/g,'$1andegg ');
 // Distribute an explicit "each" only across bare menu entries.
 // Refuse mixed item-specific and shared quantities.
 let each;
 if(market==='JP'){
  const common=text.match(/(?:を)?(?:各([一二三四五]|\d+)(?:個|つ|人前|杯|本)(?:ずつ)?|([一二三四五]|\d+)(?:個|つ|人前|杯|本)ずつ)$/u);
  if(common){
   const n=common[1]||common[2];
   each=({一:1,二:2,三:3,四:4,五:5})[n]??Number(n);
   text=text.slice(0,common.index);
  }
 }
 const equal=text.match(/,? (one|two|three|[1-9]\d*) (?:(?:normal|standard) )?(?:scoops?|portions?|servings?) of each$/);
 if(equal){
  if(each!=null)return;
  each=({one:1,two:2,three:3})[equal[1]]??Number(equal[1]);
  text=text.slice(0,equal.index);
 }
 const result=[];
 const counted=chain==='Chipotle'&&/\b(?:portions?|servings?) of /.test(text);
 // Match complete names before splitting at ambiguous conjunctions.
 // Only a unique parse qualifies, even for compound names with "and".
 if(each!=null&&!valid(each))return;
 if(/[&,、]|と|\b(?:and|plus)\b/.test(text)){
   const joins=[...text.matchAll(/\s*(?:[+、;&]|(?<!\d),|,(?!\d)|\band\b|\bplus\b|と(?=[ぁ-龥ァ-ヿ]))\s*/gu)];
   if(joins.length>0&&joins.length<=10){
    const parsed=new Map();
    function part(piece){
      if(each==null)return single(piece,map);
      const dish=findDish(piece,map);
      return dish&&[dish,each];
    }
    function options(start){
      if(parsed.has(start))return parsed.get(start);
      const results=[];
      const found=part(text.slice(start));
      if(found)results.push([found]);
      for(const m of joins){
        if(m.index<=start)continue;
        const left=part(text.slice(start,m.index));
        if(!left)continue;
        for(const rest of options(m.index+m[0].length)){
           results.push([left,...rest]);if(results.length>1)break;
        }
        if(results.length>1)break;
      }
      parsed.set(start,results);
      return results;
    }
    const all=options(0);
    if(all.length===1)return each!=null&&all[0].length<2?undefined:all[0];
    if(all.length>1)return;
   }
 }
 const chunks=text.replace(/,\s+(?:and|plus)\s+/g,', ').split(/\s*(?:[+、;&]|(?<!\d),|,(?!\d)|\band\b|\bplus\b|と(?=[ぁ-龥ァ-ヿ]))\s*/u);
 if(chunks.length>12||chunks.some(x=>!x))return;
 if(each!=null){
  if(!valid(each)||chunks.length<2)return;
  const dishes=chunks.map(part=>findDish(part,map));
  if(dishes.some(x=>!x))return;
  return dishes.map(x=>[x,each]);
 }
 for(let piece of chunks){
  if(chain==='Chipotle')piece=piece
   .replace(/^(?:a |one )?single (?:serving|portion|scoop) of /,'one ')
   .replace(/^double (?:portion of )?/,'two ')
   .replace(/^(one|two|three|half|1\/2|1\/4) (?:a |the )?(?:(?:standard|normal|full) )?(?:portions?|servings?|scoops?|sides?) of /,'$1 ');

  if(counted)piece=piece.replace(/^(one|two|three|four|five|\d+) (?:(?:portions?|servings?) )?of /,'$1 ');
  if(chain==='KFC')piece=piece.replace(/^(\d+|one|two|three|four|five) (?:pieces?|pcs) (?:of )?(?=(?:boneless (?:original )?|red hot |original (?:recipe )?)chicken$)/,'$1 ');
  if(chain==='Chipotle')piece=piece.replace(/^(?:a )?side of (?=(?:guacamole|guac|sour cream|black beans|pinto beans|white rice|brown rice)$)/,'');
  const exact=single(piece,map,spelling);
  if(exact){result.push(exact);continue}
  const parts=piece.split(/\s+with\s+/i);
  if(parts.length===1||parts.length>4)return;
  for(const part of parts){const match=single(part,map,spelling);if(!match)return;result.push(match)}
 }
 return result.length<=12?result:undefined;
}
export function resolveOrder(text,{market}={}){
 const c=context(text,null,market);if(!c||!c.market)return;
 // The name MOS Burger is both a restaurant and one of its dishes.
 // Treat a leading brand and market separated by punctuation as context.
 const prefix=c.chain==='MOS Burger'&&/^(?:mos ?burger|モスバーガー)\s*[,、:]/.test(c.before);
 const rows=(prefix?undefined:parse(c.before,c.chain,c.market))||parse(c.text,c.chain,c.market)||parse(c.text,c.chain,c.market,true);
 if(c.productLine&&rows?.some(([r])=>!r.aliases.some(x=>/^4 Salti in Padella /.test(x))))return;
 return rows?.map(([r,n,correction])=>{
  const item=itemOf(r,n);
  if(correction){
   item.spelling=correction;
   item.estimated=Object.keys(item.values);
   item.note='Spelling estimate for “'+correction+'” · '+item.note;
  }
  return item;
 });
}
export function restaurantCandidates({name,chain,market,size,quantity=1,milk}={}){
 if(!valid(quantity)||typeof name!=='string'||!name.trim())return [];
 const c=context(name,chain,market);if(!c)return [];
 build(c.chain,c.market);
 const term=name=>[size,milkName(milk)||milk,name].filter(Boolean).join(' ');
 const q=term(c.text);
 const exact=(chain&&market?parse(term(name),c.chain,c.market):undefined)||parse(term(c.before),c.chain,c.market)||parse(q,c.chain,c.market);
 function make(r,n,exact){
  return {chain:r.chain,market:r.market,dish:r.dish,size:r.size,milk:r.milk,id:r.id,item:itemOf(r,n),exact};
 }
 if(exact?.length===1){
  const [r,n]=exact[0];
  if(c.productLine&&!r.aliases.some(x=>/^4 Salti in Padella /.test(x)))return [];
  if(n!==1&&quantity!==1&&quantity!==n)return [];
  return [make(r,n===1?quantity:n,true)];
 }
 const tokens=norm(q).replace(/[()]/g,' ').split(/\s+/).filter(Boolean).map(key);
 if(!tokens.length)return [];
 return index.filter(r=>r.chain===c.chain&&(!c.market||r.market===c.market)&&(!size||sizes(r.size).some(s=>key(s)===key(size)))&&(!milk||milk===r.milk||key(milk)===key(r.variant))).map(r=>{
  const body=key([r.size,r.variant,...r.aliases].join(' '));
  return {r,score:tokens.reduce((v,t)=>v+(t.length>1&&body.includes(t)?t.length:0),0)};
 }).filter(x=>x.score).sort((a,b)=>b.score-a.score||a.r.dish.length-b.r.dish.length).slice(0,12).map(({r})=>make(r,quantity,false));
}
