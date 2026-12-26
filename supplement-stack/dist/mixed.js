import {identity} from './identities.js?v=21n';

// A recipe estimate, not a product identity. Portion priors are in grams.
// Each number refers to an existing USDA SR or FNDDS row, never a model ID.
// No inference of nutrient values outside the food composition tables.
const translate = {
  'オムレツ':'omelet','オムライス':'omurice','卵焼き':'omelet','卵白':'egg white',
  'たまご':'egg','玉子':'egg','卵':'egg','個':'pieces','ハンバーガー':'burger',
  'バーガー':'burger','サンドイッチ':'sandwich','サンド':'sandwich','ラップサンド':'wrap',
  'ピザ':'pizza','ピッツァ':'pizza','パスタ':'pasta','丼':'rice bowl','ご飯':'rice',
  'チーズ':'cheese','モッツァレラ':'mozzarella','チェダー':'cheddar','ブリー':'brie',
  'トマト':'tomato','ほうれん草':'spinach','きのこ':'mushroom','マッシュルーム':'mushroom',
  '玉ねぎ':'onion','たまねぎ':'onion','チキン':'chicken','鶏むね肉':'chicken breast',
  '鶏肉':'chicken','ツナ':'tuna','マヨネーズ':'mayo','マヨ':'mayo','生ハム':'prosciutto',
  'ハム':'ham','ベーコン':'bacon','牛肉':'beef','レタス':'lettuce','きゅうり':'cucumber',
  'アボカド':'avocado','パン':'bread','いちご':'strawberry','バナナ':'banana','ヨーグルト':'yogurt'
};
const jp = new RegExp(Object.keys(translate).sort((a,b)=>b.length-a.length).join('|'),'gu');
function plain(raw) {
  return String(raw||'').slice(0,1500).normalize('NFKC').toLowerCase()
    .replace(jp,k=>' '+translate[k]+' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/(\d),(\d)/g,'$1.$2').replace(/(\d)-(?=eggs?\b)/g,'$1 ')
    .replace(/\b(?:omelette?s?|omelett?s?|omlett?es?|omlett?s?|frittatas?)\b/g,'omelet')
    .replace(/\b(?:huevos?|uova?|oeufs?)\b/g,'egg').replace(/\b(?:queso|fromage|formaggio|chesse|chees)\b/g,'cheese')
    .replace(/\b(?:pomodor[oi]|tomates?|tomatos)\b/g,'tomato').replace(/\b(?:jamon serrano|parma ham|prosciutto crudo)\b/g,'prosciutto')
    .replace(/\b(?:jamon|jambon|prosciutto cotto)\b/g,'ham').replace(/\b(?:poulet|pollo)\b/g,'chicken')
    .replace(/\bgrilled (cheddar )?cheese(?! sandwich)\b/g,'grilled $1cheese sandwich')
    .replace(/\b(?:sandwiches|sandwhich|sando|panini|panino|bocadillo|toastie)\b/g,'sandwich')
    .replace(/\b(?:arroz|riso)\b/g,'rice').replace(/\b(?:tortilla francesa|tortilla de (?:huevo|egg))\b/g,'omelet')
    .replace(/\btortilla (?:de|con) (?=(?:cheese|tomato)\b)/g,'omelet ')
    .replace(/\b(cheese|ham|beef|chicken)burger\b/g,'$1 burger')
    .replace(/\b(?:tamago|tamagoyaki)\b/g,'egg').replace(/\bblt\b/g,'bacon lettuce tomato sandwich')
    .replace(/\bpb\s*(&|and|\+)\s*j\b/g,'peanut butter jelly').replace(/\b(three|two|one|four) (?=eggs?\b)/g,(_,n)=>({one:1,two:2,three:3,four:4}[n])+' ')
    .replace(/\s+/g,' ').trim();
}
const families = [
  ['pizza',/\b(?:pizza|margherita)\b/],['burger',/\bburgers?\b/],
  ['wrap',/\b(?:wraps?|quesadillas?|burritos?|tacos?)\b/],
  ['sandwich',/\bsandwich\b/],['rice',/\b(?:rice|donburi|gyudon|oyakodon|omurice)\b/],
  ['pasta',/\b(?:pasta|spaghetti|penne|fusilli|macaroni|rigatoni)\b/],
  ['egg',/\b(?:omelet|scrambled eggs?|egg scramble)\b/],
  ['oats',/\b(?:oats|porridge|oatmeal)\b/],['yogurt',/\byog(?:h)?urt\b/],
  ['salad',/\bsalad\b/],['toast',/\b(?:toast|baguette|sourdough|bagels?|pita)\b/]
];
const family=s=>families.find(([,test])=>test.test(s))?.[0];
const unsupported=/\b(?:vegan|veggie burger|vegetarian burger|plant[ -]?based|beyond|impossible|dairy[ -]?free|gluten[ -]?free|egg[ -]?free|eggless|non[ -]?dairy|keto|imitation|substitute|fortified|protein powder|protein bar|supplement|chips?|crisps?|crackers?|cookies?|ice cream|biscuits?|cakes?|flavou?red|flavou?r|raw (?:egg|meat|beef|chicken|tuna|salmon)|sashimi|protein[ -]?enriched|fat[ -]?free|sugar[ -]?free|meatless|mock meat|egg replacement|unsalted|cheese sauce|mac and cheese|macaroni and cheese|buffalo sauce|fries|omelet mix|donut|doughnut|focaccia|rye bagel|whole(?:[ -]wheat)? bagel|multigrain|almond butter|cashew butter|tortilla espanola|low[ -]?(?:fat|carb|sodium)|reduced[ -]?(?:sodium|fat)|tofu|turkey bacon|nutritional yeast|fried chicken|chicken katsu|battered|breaded|croissant|fish burger|fish sandwich|pepperoni rolls?|hot dog|quiche|lasagn[ae]|burger sauce|pizza sauce|pizza rolls?|tortilla soup|ice cream sandwich|cake mix|seasoning|sandwich spread|wrap bread|burger buns?|salad dressing)\b|なし|抜き|不使用|植物性|豆乳/;
function evidence(item,context) {
  const n=plain(item.name);
  const f=family(n);
  if(!n||unsupported.test(n)||/\b(?:veggie|vegetarian|bean|falafel|lamb|pork|mushroom)\b.*\bburger\b/.test(n)&&!/\b(?:chicken|beef|steak)\b/.test(n)||/\b(?:sandwich|wrap|burger|pizza|omelet)\s+(?:and|with)\s+(?:a |an |some )?(?:juice|coffee|fries|chips|soda|drink|milkshake|side)\b/.test(n))return '';
  // Supplement the name only from the corresponding dish, never a meal-wide
  // text dump. Omit separate sides, unrelated product panels and other lines.
  const hints=[String(context||''),String(item.ingredients||'')].filter(Boolean);
  let s=n;
  if(f)for(const h of hints){
    const lines=h.slice(0,2500).split(/[;\n]|\b(?:served with|side of|alongside|on the side|plus a|and a |with a |and some |followed by)\b/i).map(plain);
    const fitting=lines.filter(l=>l&&family(l)===f);
    if(fitting.length===1&&fitting[0]!==n){
      const line=fitting[0];
      if(unsupported.test(line))return '';
      if(line.length<=240&&!/\b(?:calories|per serving|kcal|saturated|% dv|portion size|sodium)\b/.test(line))
        s=line+' '+s;
    }else if((h===item.ingredients||/^ingredients?\s*:/i.test(h))&&lines.length===1&&lines[0].length<150&&!family(lines[0])){
      if(unsupported.test(lines[0]))return '';
      s+=' '+lines[0];
    }
  }
  if(/\b(?:vegan|eggless|plant[ -]?based|gluten[ -]?free|dairy[ -]?free|non[ -]?dairy|imitation|fortified|keto|no dairy|no eggs?)\b|ヴィーガン|植物性/.test(plain(context)))return '';
  return s.replace(/\b(?:no (?:added )?(?:oil|fat|butter)|without (?:oil|butter))\b/g,'noaddedfat');
}
const before=/(\d+(?:\.\d+)?)\s*(kg|g(?:ram(?:me)?s?)?|oz|ounces?|pieces?|slices?)?\s*(?:of\s*)?(?:large |medium |small |fresh |grated |sliced |shredded |chopped |diced )?$/;
const after=/^\s*[:(]?\s*(\d+(?:\.\d+)?)\s*(kg|g(?:ram(?:me)?s?)?|oz|ounces?|pieces?|slices?)\b/;
function indicated(text,m,countWeight,total){
  if(!m)return 0;
  const a=text.slice(0,m.index),b=text.slice(m.index+m[0].length);
  const hit=a.match(before)||b.match(after);
  if(!hit)return 0;
  const amount=Number(hit[1]),unit=hit[2]||'';
  const g=amount*(unit==='kg'?1000:/^(oz|ounce)/.test(unit)?28.3495:unit.startsWith('g')?1:countWeight||0);
  const weighed=/^(?:kg|g|oz|ounce)/.test(unit);
  if(!weighed&&!countWeight)return 0;
  // "250 g rice bowl" can name the portion. A later "150 g rice"
  // describes an ingredient, even when the model guessed a smaller plate.
  if(weighed&&total&&Math.abs(g-total)<=.5&&hit.index===0&&a.match(before)&&
      (/^omelet$/u.test(m[0])||/^ (?:bowl|plate|dish|sandwich|salad|wrap)\b/u.test(b)))return 0;
  if(!(g>0&&g<=3000))return {invalid:true};
  return {g,weighed};
}
const limits={kcal:[35,.36],protein:[3.5,.44],fat:[4.5,.52],carbs:[4.5,.43]};
function recipe(parts,item) {
  if(!parts.length||parts.length>12||parts.some(p=>!p.row||p.invalid))return null;
  const known=Object.keys(limits).filter(k=>Number.isFinite(item.values?.[k]));
  // A gram amount is stronger evidence than a typical weight per slice.
  // Recipe shares must not dilute measured ingredients to fit a default.
  const measured=parts.some(p=>p.weighed)&&Number.isFinite(item.grams)&&item.grams>0;
  const fixed=p=>measured?p.weighed:p.given;
  const free=parts.filter(p=>!fixed(p));
  const assigned=parts.filter(fixed).reduce((s,p)=>s+p.g,0);
  const rest=free.reduce((s,p)=>s+p.g,0);
  const factor=rest?(item.grams-assigned)/rest:0;
  if(measured){
    if(!rest&&Math.abs(assigned-item.grams)>Math.max(.5,item.grams*.005))return null;
    if(rest&&(item.grams-assigned<.1||factor>4||free.length>1&&factor<.25))return null;
  }
  // Reject unexplained residuals instead of silently compressing two
  // slices or several eggs into a few grams. These bounds only veto a
  // fit, they do not supply a serving. Check again after macro fitting.
  const inconsistent=()=>free.some(p=>p.countMass&&
    (p.g<p.countMass*.5||p.g>p.countMass*1.5));
  if(measured&&free.some(p=>!p.countMass&&p.g>=75&&factor<.25))return null;
  const balanced=assigned>0&&rest>0&&(measured||factor>=.25&&factor<=4);
  if(balanced)for(const p of free)p.g*=factor;
  if(inconsistent())return null;
  const weight=()=>parts.reduce((s,p)=>s+p.g,0);
  const value=k=>parts.reduce((s,p)=>s+p.row.values[k]*p.g,0)/weight();
  const error=k=>{
    const v=value(k), [floor,ratio]=limits[k];
    return Math.abs(v-item.values[k])/Math.max(floor,ratio*Math.max(v,item.values[k]));
  };
  // A small bounded fit handles variation in fillings. Never add an
  // ingredient or change a declared weight to chase a macro target.
  if(known.length>=2 && free.length>0 && parts.length>1){
    const score=()=>known.reduce((s,k)=>s+error(k)**2,0);
    for(const p of free){
      const base=p.g;
      let best=score(),g=base;
      for(const offset of [-.35,-.2,.2,.35]){
        p.g=base*(1+offset);
        const cost=score()+offset*offset;
        if(cost<best){g=p.g;best=cost}
      }
      p.g=g;
    }
    if(balanced){
      const scale=(item.grams-assigned)/(weight()-assigned);
      for(const p of free)p.g*=scale;
    }
  }
  if(inconsistent()||known.some(k=>!Number.isFinite(error(k))||error(k)>1))return null;
  const values={};
  // Missing ingredient values are unknown, never zero.
  for(const k of Object.keys(parts[0].row.values)){
    if(parts.every(p=>Number.isFinite(p.row.values[k])))values[k]=value(k);
  }
  const total=weight();
  return {
    values,
    name:parts.map(p=>p.name).join(' + '),
    source:'Estimated recipe · '+parts.map(p=>Math.round(1000*p.g/total)/10+'% '+p.name+' (USDA '+p.id+')').join(' · ')
  };
}
export function mixed(item,context='',db){
  if(!item?.name||!db?.ids||item.noAutoMatch||item.match||item.published)return null;
  // Fallback for common names that do not reveal their components.
  // Reference parts approximate the named dish. The label still wins.
  const simple=plain(item.name).replace(/^(?:japanese|homemade|italian) /,'').trim();
  if(!unsupported.test(simple+' '+plain(context)) && !/\b(?:vegan|stuffed|filled|chocolate|matcha|cream|gluten free|chicken|meatless|vegetarian|no|without)\b|クリーム|チョコ|抹茶/.test(simple+' '+plain(context))){
    const model=/^(?:melon ?pan|melon bread|メロンパン)$/.test(simple)||item.name==='メロンパン'
      ? [['18071',60,'Milk bread estimate'],['18204',40,'Cookie crust estimate']]
      : /^(?:tonkatsu|ton katsu|pork katsu|breaded pork cutlet|pork schnitzel)$/.test(simple)||['とんかつ','トンカツ','豚カツ'].includes(item.name)
      ? [['10179',78,'Pork loin'],['18079',17,'Breadcrumbs'],['04044',5,'Frying oil estimate']]
      : /^(?:pasta|spaghetti|penne|tagliatelle) (?:alla )?(?:bolognese|bolognaise|with meat sauce|al ragu)$/.test(simple)||item.name==='ミートソーススパゲティ'
      ? [['20421',54,'Pasta'],['2706470',46,'Meat sauce']]:null;
    if(model)return recipe(model.map(([id,g,name])=>({id,g,name,row:db.ids.get(id)?.get()})),item);
  }
  const s=evidence(item,context);
  if(!s)return null;
  const type=family(s);
  // A recognized complete sandwich is preferable to a generic recipe if
  // the description supplies no extra ingredients or portion quantities.
  if(type==='sandwich'&&s===plain(item.name)&&!/[0-9]/.test(s)){
    const exact=identity(item,context,db);
    if(exact)return exact;
  }
  if(!type&&!/\b(?:eggs?|chicken|steak|quinoa|bread|tortilla|cheese|turkey|banana|avocado)\b/.test(s))return null;
  const parts=[];
  const no=/\b(?:no|without|skip|remove|hold|minus|sin|sans|senza) (?:the |any |a )?(?:added |extra |grated |sliced )?([a-z]+)/g;
  const excluded=[...s.matchAll(no)].map(m=>m[1]);
  const forbidden=rx=>excluded.some(x=>rx.test(x));
  function add(name,id,g,rx,countWeight){
    let portion=0;
    if(rx)for(const m of s.matchAll(new RegExp(rx.source,'g'))){
      portion=indicated(s,m,countWeight,item.grams);
      if(portion)break;
    }
    parts.push({name,id,g:portion?.g||g,given:!!portion,weighed:!!portion?.weighed,
      countMass:portion&&!portion.weighed?portion.g:null,invalid:portion?.invalid,row:db.ids.get(id)?.get()});
  }
  const pizza=type==='pizza',burger=type==='burger',sandwich=type==='sandwich';
  const hot=['pizza','rice','pasta','egg'].includes(type);
  const omelet=/\b(?:omelet|omurice)\b/.test(s);
  const eggs=/\beggs?\b|\boyakodon\b/.test(s)||omelet;
  const white=/\begg[ -]?whites?\b|\bwhites? only\b/.test(s);
  if(/\b(?:egg yolks?|yolks? only)\b/.test(s))return null;
  if(eggs&&!forbidden(/^(?:egg|eggs)$/)){
    const oilFree=/\bnoaddedfat\b/.test(s);
    const id=white?'2707170':/\bfried eggs?\b/.test(s)?'01128':/\b(?:boiled|egg salad)\b/.test(s)?'01129':
      oilFree?'2707205':omelet?'01130':/\bscrambl/.test(s)?'01132':'01129';
    add(white?'Egg whites':omelet?'Omelet':'Egg',id,type==='egg'?120:60,/\beggs?(?:[ -]whites?)?\b|\bomelet\b/,white?33:50);
  }
  if(type==='rice'&&!forbidden(/^rice$/))add('Rice',/\bbrown rice\b/.test(s)?'20037':'20445',160,/\b(?:brown |white |cooked )?rice\b/);
  if(type==='pasta')add('Pasta','20421',180,/\b(?:pasta|spaghetti|penne|fusilli|macaroni|rigatoni)\b/);
  if(type==='wrap'||!type&&/\btortillas?\b/.test(s))add('Tortilla',/\bcorn tortilla|\btacos?\b/.test(s)?'18363':'18970',/\bquesadilla/.test(s)?78:55,/\b(?:corn |flour )?tortillas?\b/,49);
  if(burger&&!forbidden(/^bun$/))add('Bun','18350',62,/\bbun\b/);
  if((sandwich||type==='toast'||!type&&/\bbread\b/.test(s))&&!forbidden(/^bread$/)){
    const whole=/\bwhole[ -]?(?:grain|wheat|meal)|brown bread/.test(s);
    const french=/\b(?:baguette|sourdough)\b/.test(s);
    const toasted=/\b(?:toasted|toast)\b/.test(s);
    if(/\brye\b/.test(s))add('Rye bread',toasted?'18061':'18060',64,/\brye(?: bread)?\b/,32);
    else if(/\bbagels?\b/.test(s))add('Bagel','18001',96,/\bbagels?\b/,96);
    else if(/\bpita\b/.test(s))add('Pita',whole?'18042':'18413',65,/\bpita\b/,65);
    else add(whole?'Whole wheat bread':french?'French bread':'White bread',whole?(toasted?'18076':'18075'):french?(toasted?'18030':'18029'):toasted?'18070':'18069',french?90:sandwich?62:36,/\b(?:bread|toast|baguette|sourdough)\b/,32);
  }
  if(pizza){
    if(forbidden(/^(cheese|mozzarella|tomato)$/)||/\b(?:bianca|white pizza|marinara pizza|stuffed|deep dish|detroit|cauliflower)\b/.test(s))return null;
    add('Cheese pizza',/\bthin\b/.test(s)?'21505':'21299',210);
  }
  const cheese=[
    [/\bcottage cheese\b/,'Cottage cheese','01012'],[/\bricotta\b/,'Ricotta','01036'],
    [/\b(?:brie|bri)\b/,'Brie','01006'],[/\bcheddar\b/,'Cheddar','01009'],[/\b(?:mozzarella|mozzarela|mozarella)\b/,'Mozzarella','01026'],
    [/\b(?:parmesan|parmigiano)\b/,'Parmesan','01033'],[/\b(?:feta)\b/,'Feta','01019'],[/\b(?:gouda)\b/,'Gouda','01022'],
    [/\b(?:swiss|emmental)\b/,'Swiss cheese','01040'],[/\bcream cheese\b/,'Cream cheese','01017'],[/\bgoat cheese\b/,'Goat cheese','01159'],
    [/\b(?:blue cheese|gorgonzola)\b/,'Blue cheese','01004'],[/\bcamembert\b/,'Camembert','01007']
  ].filter(([rx])=>rx.test(s)&&!forbidden(rx));
  if(!forbidden(/^cheese$/)){
    if(!cheese.length&&/\b(?:cheese|quesadillas?|margherita)\b/.test(s))cheese.push([/\bcheese\b/,'Cheese (cheddar estimate)','01009']);
    for(const [rx,name,id] of cheese){
      if(pizza&&['01026','01009'].includes(id)&&!/\bextra cheese\b/.test(s))continue;
      const g=/\bquesadilla/.test(s)?65:burger?21:id==='01033'?12:28;
      add(name,id,g/cheese.length,rx,20);
    }
  }
  const mealSize=type==='rice'||type==='pasta'||type==='salad'||burger||!type?110:sandwich?65:type==='wrap'?85:40;
  const proteins=[
    [/\b(?:prosciutto|parma ham)\b/,'Prosciutto','2705879',40],
    [/\bham\b/,'Ham','07029',45],[/\b(?:pepperoni)\b/,'Pepperoni','07057',28],
    [/\bsalami\b/,'Salami','07926',35],[/\bbacon\b/,'Bacon','10862',20],
    [/\b(?:chicken|oyakodon)\b/,'Roast chicken breast','05064',mealSize],
    [/\bsalmon\b/,/\bsmoked\b/.test(s)?'Smoked salmon':'Salmon',/\bsmoked\b/.test(s)?'15077':'15237',mealSize],
    [/\b(?:shrimp|prawns?)\b/,'Shrimp','2706363',mealSize],
    [/\bturkey\b/,'Turkey breast','05220',mealSize],[/\btuna\b/,'Tuna','15121',mealSize],
    [/\bsteak\b/,'Grilled steak','23256',mealSize],[/\b(?:beef|gyudon)\b/,'Beef','23568',mealSize],
    [/\bsausage\b/,'Pork sausage','07064',45]
  ];
  if(burger&&!/\b(?:chicken|turkey|beef|steak|tuna|salmon|mushroom|tofu|shrimp|bean|lamb|pork|veggie|vegetarian|falafel)\b/.test(s)&&!forbidden(/^meat$/))
    add('Beef patty','23568',/\bdouble\b/.test(s)?180:100,/\b(?:patty|patties)\b/);
  for(const [rx,name,id,g] of proteins)if(rx.test(s)&&!forbidden(rx))add(name,id,g,rx);
  if(type==='oats')add('Oats',/\boatmeal|porridge/.test(s)?'08121':'08120',/\boatmeal|porridge/.test(s)?180:50,/\b(?:oats|oatmeal|porridge)\b/);
  if(/\byog(?:h)?urt\b/.test(s)&&!forbidden(/^yogh?urt$/))add('Yogurt',/\bgreek\b/.test(s)?'01293':'01116',170,/\b(?:greek )?yog(?:h)?urt\b/);
  const toppings=[
    [/\btomato(?:es|s)?\b/,'Tomato',hot?'11530':'11529',35],
    [/\bmushrooms?\b/,'Mushrooms',hot?'11261':'11260',32],
    [/\bspinach\b/,'Spinach',hot?'11458':'11457',24],
    [/\bonions?\b/,'Onion',hot?'11283':'11282',18],
    [/\b(?:bell peppers?|red peppers?|capsicum)\b/,'Red pepper','11821',24],
    [/\blettuce\b/,'Lettuce','11252',type==='salad'?80:15],
    [/\bcucumbers?\b/,'Cucumber','11205',30],[/\bcarrots?\b/,'Carrot','11124',30],
    [/\bavocados?\b/,'Avocado','09037',55],[/\bpotato(?:es)?\b/,'Potato','11363',90],
    [/\bbroccoli\b/,'Broccoli','11091',65],[/\bquinoa\b/,'Quinoa','20137',145],
    [/\b(?:arugula|rocket)\b/,'Arugula','11959',20],[/\bbasil\b/,'Basil','02044',4],
    [/\bblack beans?\b/,'Black beans','16015',70],[/\bpinto beans?\b/,'Pinto beans','16043',70],
    [/\b(?:catsup|ketchup)\b/,'Ketchup','11935',15],[/\bteriyaki\b/,'Teriyaki sauce','06112',18],
    [/\bsoy sauce\b/,'Soy sauce','16123',9],
    [/\b(?:tomato sauce|marinara)\b/,'Marinara','06931',75],
    [/\b(?:mayonnaise|mayo)\b/,'Mayonnaise','04025',13],
    [/\b(?:peanut butter)\b/,'Peanut butter','16098',25],
    [/\b(?:jelly|jam)\b/,'Jam','19297',20],
    [/\bbananas?\b/,'Banana','09040',85],[/\bstrawberr(?:y|ies)\b/,'Strawberry','09316',50],
    [/\bblueberr(?:y|ies)\b/,'Blueberry','09050',50],[/\bwalnuts?\b/,'Walnut','12155',20],
    [/\balmonds?\b/,'Almonds','12061',20],[/\bhoney\b/,'Honey','19296',13],
    [/\bolive oil\b/,'Olive oil','04053',6],[/\bbutter\b/,'Butter','01001',6]
  ];
  for(const [rx,name,id,g] of toppings){
    if(!rx.test(s)||forbidden(rx))continue;
    if(name==='Butter'&&/\b(?:peanut|almond|cashew|seed) butter\b/.test(s))continue;
    if(name==='Tomato'&&/\btomato (?:sauce|ketchup)\b/.test(s))continue;
    add(name,id,g,rx);
  }
  // One-component generic foods belong to direct matching. Plain omelets
  // and pizza are useful exceptions because the USDA row is itself a dish.
  if(parts.length<2&&!(pizza||type==='egg'&&eggs))return null;
  if(!type&&(!/\b(?:with|and|con)\b|[+,;&]/.test(s)||parts.length<2))return null;
  return recipe(parts,item);
}
