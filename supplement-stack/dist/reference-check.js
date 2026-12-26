// Validate a Worker-suggested food key against the food actually described.
// The model supplies neither nutrient values nor alternate database IDs here.
// Do not use the display name of a candidate as proof of identity. The parser
// may already have replaced it with the user-facing ingredient name.
import {references} from './food-guide.js?v=7e';
import {exactFood} from './composition.js?v=21u';

const id=x=>String(x||'').replace(/^fdc(?=\d{7}$)/,'');
const text=s=>String(s||'').normalize('NFKC').replace(/([a-z0-9])([A-Z])/g,'$1 $2')
  .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')
  .replace(/[^\p{L}\p{N}%]+/gu,' ').replace(/\byoghurt/g,'yogurt')
  .replace(/\b(tortilla|burger|roll|egg|white|yolk|bagel|bean|potato|tomato|onion|mushroom|banana|apple|carrot|almond|pancake|waffle|croissant|sandwich|noodle|dumpling|fillet|breast|thigh|ball)(?:s|es)\b/g,'$1')
  .replace(/\b(blue|straw)berries\b/g,'$1berry').trim();
const catalog=new Map(Object.entries(references).map(([key,code])=>[text(key),id(code)]));
const labels=new Map(Object.entries(references).map(([key,code])=>[id(code),text(key)]));
const USDA='https://fdc.nal.usda.gov/download-datasets/';
// These terms must match the complete food name. E.g. "almond butter"
// shouldn't fire for "almond butter cookies" and cream cheese isn't milk.
const aliases=new Map();
for(const [code,names] of Object.entries({
  '01006':'brie|brie cheese|mini brie|mini brie cheese',
  '01009':'cheddar cheese|cheese cheddar',
  '01019':'feta|feta cheese','01022':'gouda|gouda cheese',
  '01026':'mozzarella cheese|whole milk mozzarella','01027':'low moisture whole milk mozzarella',
  '01028':'part skim mozzarella|mozzarella part skim','01029':'low moisture part skim mozzarella',
  '01032':'parmesan cheese|grated parmesan','01036':'whole milk ricotta','01037':'part skim ricotta',
  '01116':'plain whole milk yogurt|whole milk yogurt','01117':'plain low fat yogurt',
  '01118':'plain skim milk yogurt|plain nonfat yogurt','01211':'unfortified whole milk',
  '01256':'plain nonfat greek yogurt|fat free greek yogurt','01293':'whole milk greek yogurt|full fat greek yogurt',
  '01129':'hard boiled egg|egg hard boiled|soft boiled egg|egg boiled',
  '04044':'soybean oil','04047':'coconut oil','04053':'extra virgin olive oil|evoo',
  '04058':'sesame oil','04581':'avocado oil','04584':'high oleic sunflower oil',
  '04025':'mayo|regular mayo|regular mayonnaise','06116':'brown beef gravy','06931':'marinara sauce',
  '09037':'raw avocado','09148':'kiwifruit|kiwi fruit|green kiwi',
  '11090':'broccoli|raw broccoli','11124':'carrot|raw carrot','11205':'raw cucumber',
  '11206':'peeled cucumber','11251':'romaine|romaine lettuce|cos lettuce','11260':'white mushroom|raw mushroom',
  '11282':'onion|raw onion','11457':'spinach|raw spinach','11529':'raw tomato',
  '12195':'almond butter|unsalted almond butter','12695':'salted almond butter',
  '14209':'coffee black|plain black coffee','14278':'unsweetened green tea',
  '15121':'tuna in water|canned tuna in water','15127':'raw yellowfin tuna|yellowfin sashimi',
  '16033':'cooked red kidney bean|boiled red kidney bean','16057':'boiled chickpeas|cooked chickpeas|cooked garbanzo bean',
  '16070':'cooked lentils|boiled lentils',
  '16098':'smooth peanut butter','16123':'shoyu','16426':'firm bean curd',
  '18075':'wholemeal bread|whole grain wheat bread','18350':'hamburger bun|hot dog bun',
  '19095':'ice cream vanilla','20038':'dry oats|rolled oats dry',
  '20115':'cooked soba|boiled soba|soba noodle cooked','20121':'pasta cooked',
  '20452':'dry white rice|raw white rice|uncooked white rice','20453':'cooked white rice|steamed white rice',
  '21138':'french fries|french fried potato','21420':'kfc coleslaw',
  '2705386':'2% milk|reduced fat milk','2705387':'1% milk|low fat milk',
  '2705388':'skim milk|skimmed milk|fat free milk|nonfat milk|0% milk',
  '2705750':'ricotta|ricotta cheese','2707182':'egg salad with mayonnaise|egg salad with mayo',
  '2707402':'hummus|plain hummus','2707613':'naan bread','2708320':'plain restaurant waffle',
  '2708950':'bibimbap','2710065':'tempura vegetable|tempura vegetables',
  '2710378':'espresso','2710379':'decaf espresso','2710386':'latte|caffe latte','2710387':'nonfat latte|skim latte',
  jp01039:'boiled udon|cooked udon|cooked udon noodle|udon noodle boiled|ゆでうどん',
  jp01048:'boiled ramen noodle|cooked ramen noodle',jp01088:'cooked japanese white rice|ご飯|白飯',
  jp01111:'plain rice ball',jp06016:'boiled edamame|edamame|枝豆',
  jp18054:'chicken karaage|karaage chicken|唐揚げ|鶏の唐揚げ',
  jp18053:'お好み焼き',jp18002:'餃子',jp18031:'牛丼の具',jp18057:'チャーハン',
}))for(const name of names.split('|'))aliases.set(text(name),code);
// Complete single ingredients only. Do not carry a fresh produce record
// into a juice, a cooked mixture or a dried fruit portion.
const fresh=new Map();
for(const [code,names] of Object.entries({
  '09042':'blackberry|blackberries','09070':'sweet cherry|sweet cherries',
  '09132':'grape|grapes|red grapes|green grapes','09150':'peeled lemon','09159':'lime|limes',
  '09176':'mango|mangos|mangoes','09200':'orange|oranges','09226':'papaya','09252':'pear|pears',
  '09266':'pineapple','09279':'plum|plums','09302':'raspberry|raspberries','09326':'watermelon',
  '11011':'asparagus','11109':'cabbage|green cabbage','11112':'red cabbage','11135':'cauliflower',
  '11143':'celery','11167':'sweet corn|yellow corn','11209':'eggplant|aubergine',
  '11215':'garlic|garlic clove|garlic cloves','11216':'ginger root','11233':'kale',
  '11238':'shiitake|shiitake mushroom','11246':'leek|leeks','11253':'green leaf lettuce',
  '11291':'green onion|spring onion|scallion|scallions','11304':'green peas','11333':'green bell pepper',
  '11477':'zucchini|courgette','11821':'red bell pepper','11951':'yellow bell pepper','11959':'arugula|rocket lettuce',
  '12087':'cashew|cashews','12120':'hazelnut|hazelnuts','12131':'macadamia nuts',
  '12142':'pecan|pecans','12151':'pistachio|pistachios','12155':'walnut|walnuts'
}))for(const name of names.split('|'))fresh.set(name,code);
const raw=/\b(raw|uncooked|unheated|unprepared|unboiled|sashimi|crudo)\b|刺身|生肉|生魚/;
const cooked=/\b(cooked|steamed|grilled|roasted|roast|baked|pan fried|deep fried|fried|boiled|poached|scrambled|seared|broiled|braised|sauteed|stewed)\b|加熱済|焼き|ゆで/;
const dry=/\b(dry|dried|uncooked|raw|unboiled|unprepared)\b/;
const plant=/\b(vegan|plant based|plantbased|meatless|mock|meat free|imitation|soy based|meat substitute)\b|ヴィーガン|植物性/;
const animals=/\b(meat|beef|bison|lamb|veal|chicken|turkey|duck|pork|fish|prawn|seafood|ham|sausage|bacon|shrimp|steak|tuna|salmon|eel|crab|pepperoni|hamburger|cheeseburger|anchovy|sardine|sardines|cod)\b/;
const dairy=/\b(milk|yogurt|cheese|mozzarella|butter|cheddar|ricotta|cream|parmesan|brie|gouda|feta|whey|cheeseburger)\b/;
const plantMilk=/\b(almond|oat|soy|soya|rice|coconut|pea|cashew) milk\b|\bsoymilk\b/;
const composite=/\b(wrap|bowl|roll|sandwich|salad|soup|stew|sauce|dressing|pizza|gravy|cake|pie|curry|burger|burrito|omelette|omelet|pancake|dip|sushi|gyoza|shake|smoothie|taco|biryani|chips|cracker|candy|dumpling|bread|pudding|spread)\b/;
const seafood=/\b(shrimp|prawn|fish|salmon|tuna|eel|crab|seafood)\b/;
const plantProtein=/\b(tofu|tempeh|seitan|soy|soybean|chickpea|lentil|bean|falafel|hummus)\b/;
function identityConflict(n,canonical){
  // This test is only for unambiguous, positively stated names. The
  // absence of a word alone says little about an unfamiliar dish.
  const species=['chicken','turkey','duck','goose','quail','pork','beef','lamb','veal','goat','venison',
    'bison','salmon','tuna','shrimp','crab','eel','tofu','tempeh'];
  const expand=s=>s.replace(/karaage|oyakodon/g,' chicken ').replace(/gyudon|hamburger|cheeseburger/g,' beef ')
    .replace(/tonjiru/g,' pork ').replace(/ebi fry|prawn/g,' shrimp ');
  const a=expand(n),b=expand(canonical);
  const named=species.filter(k=>new RegExp('\\b'+k+'\\b').test(a));
  if(named.length===1&&species.some(k=>new RegExp('\\b'+k+'\\b').test(b))&&!new RegExp('\\b'+named[0]+'\\b').test(b))return true;
  if(animals.test(n)&&!composite.test(n)&&!animals.test(b)&&!/\b(gyoza|shumai|meatballs|mapo|tempura|katsu|pho)\b/.test(b))return true;
  if(plantProtein.test(a)&&!composite.test(a)&&animals.test(b)&&!plantProtein.test(b))return true;
  return false;
}

const family=[
  [/\b(sushi|maki|nigiri)\b|寿司/,/\b(sushi|maki|nigiri)\b/],
  [/\b(?:burrito|quesadilla|taco)\b/,/\bburrito\b/],
  [/\b(?:burger|cheeseburger|hamburger)\b/,/\b(?:hamburger|cheeseburger)\b/],
  [/\bnoodle\b/,/\b(?:noodle|udon|soba|ramen|pasta)\b/],
  [/\bramen\b/,/\bramen\b/],[/\btempura\b/,/\btempura\b/],[/\bpad thai\b/,/\bpad thai\b/],
  [/\bpho\b/,/\bpho\b/],[/\btea\b/,/\btea\b/],[/\bcoffee\b/,/\bcoffee\b/],
  [/\b(?:cake|croissant|pancake|waffle|pizza|bread)\b/,/\b(?:cake|croissant|pancake|waffle|pizza|bread)\b/],
  [/\b(?:chocolate|ice cream)\b/,/\b(?:chocolate|ice cream)\b/],
  [/\bpasta\b/,/\b(?:pasta|marinara)\b/],[/\brice\b/,/\b(?:rice|onigiri|sushi)\b/],
];
const eggDishes=/\b(?:egg|yolk|eggwhite)\b/;
const oils=/\b(?:oil|butter|ghee|margarine)\b/;
const packet=/\b(?:powder|premix|dry mix|dehydrated|uncooked dough|concentrate|formula)\b/;
const chips=/\b(?:chips?|crisps?|nachos?|doritos?)\b/;
const ingredientOnly=/\b(?:alone|only|filling|topping|without rice|no rice|excluding rice)\b/;
const soyCheese=/\b(?:dairy free|non dairy|vegan|plant based|imitation)\b/;
const separateFoods=/\b(?:chicken|beef|pork|turkey|duck|fish|tuna|salmon|prawn|shrimp|cheese|cream|egg|bean|avocado|potato|rice|pasta|bacon|ham|sausage|bread|onion|tomato|mushroom|broccoli|spinach|carrot|tofu|tempeh|quinoa|veggies|vegetables?|fruit|chocolate|honey|cereal|milk|nuts?|almond|banana|oatmeal)\b/g;
function separateComponents(n){
  if(!/\b(?:with|and|plus|alongside|over|topped|stuffed|contains|served|mixed|including)\b/.test(n))return false;
  const names=new Set(n.match(separateFoods));
  // Known mixed preparations are resolved first. A raw chicken reference
  // cannot describe the combined weight of chicken and rice, for instance.
  if(names.size<2||/\b(?:whole milk|skim milk|part skim) (?:ricotta|mozzarella|yogurt)\b/.test(n))return false;
  return true;
}

function dish(n,code){
  const has=re=>re.test(n);
  if(has(/\b(?:okonomiyaki|okonomi yaki)\b|お好み焼|豚玉/)){
    // MEXT reports generic okonomiyaki. A pork or mixed topping does
    // not turn the whole pancake into a pork-only or meat-only record.
    if(has(/\b(?:vegan|vegetarian|gluten free|flour|mix powder|sauce|noodle|hiroshima|yakisoba|negiyaki|monjayaki)\b|ソース|ネギ焼|ねぎ焼|広島|焼きそば/))return null;
    return 'jp18053';
  }
  if(/^(?:plain |japanese )?fried rice$/.test(n))return 'jp18057';
  if(has(/\b(?:sushi|maki|nigiri)\b|寿司/)&&!has(/\b(?:sushi grade|for sushi|sushi rice|sushi vinegar|sushi topping)\b/)){
    const roll=has(/\b(?:roll|maki|california)\b|巻/);
    if(has(/\b(?:fried|spicy|tempura|cream cheese|baked|roe|caviar|ikura|sashimi|sauce|bowl)\b/))return null;
    const choices=roll?{california:2708961,avocado:2708960,salmon:2708963,tuna:2708965,eel:2708962,shrimp:2708964,vegetable:2708966}:
      {crab:2708967,eel:2708968,salmon:2708969,shrimp:2708970,tuna:2708971,egg:2708972};
    const names=Object.keys(choices).filter(k=>has(new RegExp('\\b'+k+'\\b')));
    if(names.length===1)return choices[names[0]];
    if(names.length>1)return null;
  }
  if(has(/\bpad thai\b/)){
    if(has(/\b(?:meatless|vegetarian)\b/))return 2708805;
    if(has(seafood)&&has(/\bchicken\b/))return null;
    if(has(/\bchicken\b/))return 2708806;
    if(has(seafood))return 2708807;
  }
  if(has(/\bpho\b/)){
    if(has(/\b(?:no meat|meatless|vegetarian)\b/))return 2707125;
    if(has(/\b(?:meat|beef|chicken|pork)\b/))return 2707124;
  }
  if(has(/\bramen\b/) && !has(/\b(?:dry|uncooked|instant|powder|raw|broth)\b/)){
    if(has(/\bnoodle\b/)&&!has(/\b(?:bowl|egg|chicken|beef|pork|fish|vegetarian)\b/))return 'jp01048';
    if(has(/\b(?:egg|eggs)\b/)){
      if(has(/\bvegetarian\b/))return 2709159;
      if(has(/\bmeat\b/))return 2709158;
    }else if(has(/\b(?:chicken|beef|fish|vegetarian)\b/))
      return has(/\bchicken\b/)?2709155:has(/\bbeef\b/)?2709154:has(/\bfish\b/)?2709156:2709157;
  }
  if(has(/\bcurry\b/)&&!has(/\b(?:powder|paste|lentil|vegan|vegetarian|thai)\b/)){
    if(has(/\bchicken\b/))return has(/\b(?:sauce|filling|topping)\b/)?'jp18040':has(ingredientOnly)?2706437:has(/\brice\b/)?2706438:2706437;
    if(has(/\bbeef\b/)&&has(/\bsauce\b/))return 'jp18001';
    if(has(/\bpork\b/)&&has(/\bsauce\b/))return 'jp18041';
  }
  if(has(/\bburrito\b/)&&has(/\bbean\b/)&&has(/\brice\b/)){
    if(has(/\bbowl\b/))return has(/\bchicken\b/)?2708563:has(/\b(?:beef|pork)\b/)?2708559:null;
    if(has(/\bcheese\b/))return has(/\bchicken\b/)?2708546:has(/\bbeef\b/)?2708538:null;
  }
  if(has(/\bburrito\b/)&&has(/\bchicken\b/)&&has(/\bbean\b/)&&!has(/\b(?:rice|bowl|beef|pork|breakfast|egg|avocado|fried|fish|bacon|vegan|dairy free|cheeseless)\b/))return 2708545;
  if(has(/\b(?:hamburg|hamburger) steak\b/))return has(/\btofu\b/)?'jp18052':has(/\bchicken\b/)?'jp18051':
    has(/\bmixed meat\b/)?'jp18050':undefined;
  if(has(/\b(?:hamburger|burger|cheeseburger)\b/)&&!has(/\b(?:patty|patties|bun|roll|steak|chicken|fish|pork|turkey|mushroom|tofu|vegetarian|veggie|bean|lamb|sauce|triple|bacon|wrapper)\b/)){
    const cheese=has(/\b(?:cheese|cheeseburger)\b/);
    if(has(/\bdouble\b/))return cheese?2706918:2706944;
    if(cheese)return has(/\bwhite bun\b/)?2706903:2706909;
    if(has(/\blarge\b/))return has(/\bwhite bun\b/)?2706934:2706930;
    if(has(/\bhamburger\b/)&&!/^(21108|2706930|2706934)$/.test(code))return 21108;
  }
  if(has(/\b(?:dumpling|wonton|pot sticker)\b/) && !has(/\b(?:soup|wrapper)\b/)){
    if(has(/\bfried\b/))return 2708705;
    if(has(/\bsteamed\b/))return 2708708;
  }
  if(has(/\bpizza\b/)){
    if(has(/\b(?:crust only|dough|sauce|slice of bread|topping only|stuffed|cauliflower|plant based|vegan|gluten free|dairy free|deep dish|bagel|roll|beans?)\b/))return null;
    const size=has(/\bthin\b/)?0:has(/\bthick\b/)?2:has(/\bmedium\b/)?1:undefined;
    const frozen=has(/\bfrozen\b/),meat=has(/\b(?:meat|ham|sausage|pepperoni|bacon|beef|chicken)\b/);
    if(has(/\b(?:vegetables?|veggies?|vegetarian)\b/)){
      if(size==null)return null;
      if(meat)return (frozen?2708660:2708663)+size;
      if(has(/\bextra vegetables?\b/))return 2708629+size;
      return frozen?size===1?null:size===2?2708625:2708624:2708626+size;
    }
    if(has(/\bpepperoni\b/)&&!frozen)return size==null?2708638:2708639+size;
    if(has(/\bcheese\b/)&&!meat&&size!=null)return frozen?size===1?null:size===2?2708613:2708612:2708615+size;
  }
  if(has(/\b(?:sweet potato|yam) fries\b/))return has(/\bfresh\b/)?2709712:2709713;
  if(has(/\b(?:potato|french) fries\b/))return 21138;
  if(has(/\b(?:bubble tea|boba tea)\b/))return 2710508;
  if(has(/\b(?:tuna salad)\b/)&&has(/\b(?:mayo|mayonnaise)\b/))return 2706828;
  if(has(/\b(?:chicken|turkey)\b/)&&has(/\bteriyaki\b/)&&!has(/\b(?:rice|bowl|sauce|noodle|burger|sandwich)\b/))return 2706433;
}

function single(n,p,code){
  const has=re=>re.test(n),state=n+' '+p;
  const uncooked=raw.test(state),heated=cooked.test(state),grainDry=dry.test(state);
  // A coarse tenderloin reference does not establish the species. The
  // English steakhouse term may denote pork in French dishes. Require an
  // explicit beef cue, a steak description or the unambiguous oz menu form.
  if(has(/\bfil(?:l)?et mignon\b/)){
    if(uncooked||/\b(?:porc|pork|veal|veau|duck|lamb|turkey|chicken|plant based|mock|medallions?|sauce|wrapped|bacon|skewer|gravy|mushroom|fish|salmon|tuna|raw weight)\b/.test(state))return null;
    if(!/^(?:(?:grilled|broiled|cooked|pan seared|chargrilled|beef|angus|steak|\d+\s*oz) )*fil(?:l)?et mignon(?: (?:steak|beef|grilled|cooked|\d+\s*oz))*$/.test(n))return null;
    return /\b(?:beef|angus|steak)\b|\b\d+\s*(?:oz|ounces?)\b/.test(state)?2705841:null;
  }
  // Beer-stewed beans need their own recipe. Cheek and jowl have a
  // different fat and protein profile from a lean tenderloin.
  if(/\b(?:borrachos?|drunken beans?|pork cheeks?|pork jowls?)\b/.test(state))return null;
  if(has(/\btartara\b/))return null;
  if(has(/\b(?:tartar|tartare)\b/)){
    if(has(/\btuna\b/)&&has(/\bsalmon\b/))return null;
    if(has(/\b(?:tartar|tartare) sauce\b/))return has(animals)?null:27049;
    if(has(/\b(?:beef|steak|manzo|boeuf|bœuf|carne)\b/)){
      if(has(/\b(?:salmon|tuna|fish|pork|lamb|veal|chicken|vegan|imitation|plant based|cooked|grilled|fried|seasoning|sauce)\b/))return null;
      if(has(/\b(?:beef only|meat only|for (?:the )?(?:steak )?tartare|unseasoned)\b/))return 2705853;
      return 2706394;
    }
    if(has(/\b(?:tuna|salmon)\b/))return heated||has(/\b(?:avocado|sauce|caviar|oil)\b/)?null:has(/\btuna\b/)?15127:15236;
    return null;
  }
  if(has(/\bfalafel\b/)){
    if(has(/\bsandwich\b/))return 2707483;
    if(has(/\b(?:wrap|pita|salad|bowl|sauce|flour|fava|broad bean|mix|cracker|tahini|hummus)\b/)||uncooked||/\b(?:oil free|no oil|without oil|gluten free|wheat free)\b/.test(state))return null;
    if(/\b(?:baked|roasted|oven|air fried|airfried)\b/.test(state))return 'no06783';
    if(has(/\b(?:homemade|home made)\b/))return 16138;
    return 2707408;
  }
  if(has(/\btortilla\b|トルティーヤ/)){
    if(has(/\b(?:spanish|espanola|patatas?|omelet|omelette|potato|pizza|eggs?|soup|sandwich|bowl|stuffed|chicken|beef|cheese)\b/))return null;
    if(has(chips))return has(/\b(?:flavoured|flavored|doritos|nacho cheese)\b/)?null:2708202;
    const corn=/\b(?:corn|maize|maiz|masa)\b|とうもろこし/;
    const wheat=/\b(?:wheat|trigo)\b|\btortilla de harina\b/;
    if(corn.test(state)&&wheat.test(state)||/\b(?:low carb|cassava|almond|protein|spinach|coconut|lentil|mixed grain)\b/.test(state))return null;
    if(corn.test(state))return has(/\b(?:fried|hard shell|crispy)\b/)?2707826:2707823;
    if(/\bwhole (?:grain|wheat)\b/.test(state))return 2707825;
    if(/gluten free|wheat free/.test(state))return null;
    if(wheat.test(state)||has(/\bflour\b/))return 18970;
  }
  if(has(/\b(?:soy|soya|oat|almond|rice|coconut|cashew|pea) milk\b|\bsoymilk\b/)){
    if(has(/\b(?:tea|coffee|cereal|shake|yogurt|cream|ice|latte|pudding|vanilla|smoothie|barista|flavored|flavoured)\b/))return null;
    if(has(/\b(?:soy|soya) ?milk\b/))return has(/\bchocolate\b/)?2705406:has(/\bunfortified\b/)?16120:/\bunsweetened\b/.test(state)?2705405:/\bsweetened\b/.test(state)?2705404:null;
    if(has(/\balmond\b/))return has(/\bchocolate\b/)?2705408:/\bunsweetened\b/.test(state)?2705409:/\bsweetened\b/.test(state)?2705407:2705410;
    if(has(/\boat\b/))return 2705412;
    if(has(/\brice\b/))return 2705411;
    return null;
  }
  if(has(/\b(?:cheeseburger|hamburger|burger) bun\b/))return has(/\b(?:brioche|wheat|sesame|potato|pretzel|lettuce)\b/)?null:18350;
  if(has(/\b(?:udon|soba|ramen)\b/) && grainDry)return has(/\bsoba\b/)?20114:null;
  if(has(/\b(?:roe|ikura|caviar|offal|liver|skin only|bone only|bone broth|stock cube)\b/))return null;
  if(has(/\b(?:egg|rice) noodle\b/) && !has(composite)){
    if(has(/\b(?:fried|sauced|spinach|ramen|udon)\b/))return null;
    return has(/\brice\b/)?grainDry?20133:heated?20134:null:grainDry?20109:heated?20110:null;
  }
  if(has(composite)||has(/\bnoodle\b/) && !has(/\bsoba\b/))return;
  if(has(/\b(?:breast|thigh)\b/) && has(/\bchicken\b/)){
    const thigh=has(/\bthigh\b/),skin=/\b(?:skin on|with skin|skin eaten)\b/.test(state);
    const coated=/\b(?:breaded|battered|coated)\b/.test(state);
    if(uncooked)return coated?null:thigh?(skin?'05091':'05096'):(skin?'05057':'05062');
    if(coated){
      if(/\b(?:unbreaded|removed|without coating|no coating|discarded|grilled)\b/.test(state))return null;
      if(/\b(?:roasted|baked)\b/.test(state))return thigh?2706054:2705980;
      if(!heated&&!thigh)return 2706089;
      return thigh?(skin?2706045:2706047):(skin?2705973:2705975);
    }
    if(/\bgrilled\b/.test(state))return thigh?(skin?2706039:2706040):(skin?2705967:2705968);
    if(/\bfried\b/.test(state)){
      if(!skin&&!/\b(?:coated|crispy|breaded|battered|deep fried)\b/.test(state))return thigh?'05097':'05063';
      return thigh?(skin?2706045:2706047):(skin?2705973:2705975);
    }
    if(/\b(?:boiled|steamed|poached|stewed)\b/.test(state))return thigh?(skin?'05095':'05099'):(skin?'05061':'05065');
    if(heated)return thigh?(skin?'05094':'05098'):(skin?'05060':'05064');
    if(skin)return code==='05062'?(thigh?'05091':'05057'):thigh?'05094':'05060';
    if(thigh&&['05062','05064'].includes(code))return null;
    if(!thigh&&code==='05098')return null;
  }
  if(has(/\b(?:ground|minced|patty|patties|mince)\b/) && has(/\bbeef\b/)){
    const ratio=state.match(/\b(70|75|80|85|90|93|95|97)\s*(?:%|\/| (?=20|15|10|7|5|3)\b)/);
    const lean=ratio?.[1]||'';
    if(uncooked)return ({70:13498,75:23577,80:23572,85:23567,90:23562,93:23472,95:23557,97:23477})[lean]||2705853;
    if(heated)return lean==='80'?23574:lean==='90'?23564:has(/\bpatt(?:y|ies)\b/)?2705855:2705854;
    if(lean&&/^(23562|23572)$/.test(code))return ({80:23572,90:23562})[lean]||null;
  }
  if(has(/\bpork tenderloin\b/)&&uncooked)return 10060;
  if(has(/\b(?:turkey mince|ground turkey)\b/))return uncooked?'05305':heated?'05306':null;
  if(has(/\bsalmon\b/)){
    if(has(/\bcanned\b/))return null;
    if(has(/\bsmoked\b/))return has(/\b(?:atlantic|sockeye|coho)\b/)?null:15077;
    if(has(/\bsockeye\b/))return uncooked?15085:heated?15086:null;
    if(has(/\b(?:coho|chinook|chum|pink)\b/))return null;
    if(has(/\bwild\b/))return uncooked?15076:heated?15209:null;
    if(uncooked)return 15236;
    if(heated)return 15237;
  }
  if(has(/\b(?:tuna|albacore)\b/)){
    const white=has(/\b(?:white|albacore)\b/);
    if(/\b(?:canned|tinned|packed|in water|in oil)\b/.test(state)){
      if(uncooked||has(/\b(?:fresh|bluefin)\b/))return null;
      return /\boil\b/.test(state)?(white?15124:15119):(white?15126:15121);
    }
    if(white)return null;
    if(has(/\bbluefin\b/))return uncooked?15117:heated?15118:null;
    if(has(/\bskipjack\b/))return uncooked?15123:heated?15220:null;
    if(uncooked)return 15127;
    if(heated)return 15221;
  }
  if(has(eggDishes)){
    if(has(/\b(?:quail|duck|goose|fish|salmon|plant|replacement|substitute)\b/))return null;
    if(has(/\b(?:egg white|eggwhite)\b/))return uncooked||!heated&&code==='01123'?'01124':
      /\b(?:fried|oil added|fat added|with butter)\b/.test(state)&&!p.endsWith('fat separate')?2707171:
      heated||code==='01129'?2707170:null;
    if(has(/\byolk\b/))return uncooked?'01125':heated?2707174:null;
    if(uncooked)return '01123';
    if(/\bscrambled\b/.test(state))return '01132';
    if(/\bpoached\b/.test(state))return '01131';
    if(/\bboiled\b/.test(state))return '01129';
    if(/\bfried\b/.test(state))return '01128';
  }
  if(has(/\bgreek yogurt\b/))return has(/\b(nonfat|non fat|fat free)\b|\b0%/)?'01256':has(/\blow fat|lowfat|2%/)?'01287':has(/\bwhole|full fat/)?'01293':undefined;
  if(has(/\btofu\b/))return has(/\bfried\b/)?16129:has(/\b(?:soft|silken)\b/)?16127:has(/\bfirm\b/)?16426:undefined;
  if(has(/\brice\b/)){
    if(has(/\b(?:wild|fried|cauliflower|flour|noodle|black|sticky|glutinous)\b/))return null;
    if(has(/\bbrown\b/)){
      if(grainDry||!heated&&['20452','jp01083'].includes(code))return 20036;
      if(heated||['20453','jp01088'].includes(code))return has(/\boil\b/)?2708410:has(/\bbutter\b/)?2708411:20037;
      return null;
    }
    if(has(/\bmedium grain\b/))return grainDry?20450:heated?20451:undefined;
    if(has(/\blong grain\b/))return grainDry?20444:heated?20445:undefined;
    if(has(/\bjapanese\b/)||code==='jp01083'||code==='jp01088')return grainDry?'jp01083':heated?'jp01088':undefined;
    if(grainDry)return 20452;
    if(heated)return 20453;
  }
  if(has(/\bquinoa\b/))return grainDry?20035:heated?20137:undefined;
  if(has(/\b(?:pasta|spaghetti)\b/))return grainDry?20120:heated?20121:undefined;
  if(has(/\bsoba\b/))return grainDry?20114:heated?20115:undefined;
  if(has(/\bblack bean\b/))return grainDry?16014:heated?16015:undefined;
  if(has(/\b(?:oats?|oatmeal)\b/))return has(/\b(?:milk|overnight|granola|muesli|cookie|flavored|flavoured)\b/)?null:grainDry?20038:heated||has(/\boatmeal\b/)?2708381:undefined;
  if(has(/\b(?:unsalted butter|butter unsalted)\b/))return '01145';
  if(has(/\bpotato\b/)){
    if(/\bbaked\b/.test(state))return has(/\bsweet\b/)?11508:11674;
    if(/\bboiled\b/.test(state))return has(/\bsweet\b/)?11510:has(/\b(?:with salt|salted)\b/)?11831:11365;
    if(/\broast(?:ed)?\b/.test(state))return has(/\bsweet\b/)?11508:2709402;
  }
}


// Alternative preparations and cuts absent from the small model vocabulary.
// Only the code is selected here. The full nutrient panel comes from the table.
function alternatives(n,p,code){
  const has=re=>re.test(n), state=n+' '+p, uncooked=raw.test(state);
  if(has(/\b(?:bok ?cho[yi]|pak ?cho[yi])\b|青梗菜|チンゲンサイ/)){
    if(has(composite)||has(/\b(?:dried|canned|pickled|fermented|kimchi|pork|chicken|beef|noodle|rice|shrimp)\b/))return null;
    if(/\b(?:sauteed|stir fried|stir fry|with oil)\b/.test(state))return 2709888;
    return cooked.test(state)?/\b(?:with salt|salted)\b/.test(state)?11754:11117:11116;
  }
  if(has(/\b(?:chinese broccoli|gai lan|kai lan)\b/))return cooked.test(state)?11969:11994;
  if(has(/\bbroccoli\b/)&&!has(composite)&&!separateComponents(n)&&/\b(?:roast|roasted|grilled|sauteed|with oil|with butter)\b/.test(state)){
    if(has(/\b(?:cheese|breaded|frozen|canned)\b/))return null;
    return has(/\boil\b/)?2709650:has(/\bbutter\b/)?2709651:2709647;
  }
  const steamed=n.match(/\b(asparagus|cauliflower|broccoli|carrot|onion|spinach|mushroom)\b/);
  if(steamed&&/\b(?:boiled|cooked|steamed)\b/.test(state)&&!has(composite)&&
    !has(/\b(?:oil|butter|cheese|fried|sauteed|canned|spring onion|green onion|shiitake|dried|frozen)\b/)&&!separateComponents(n)){
    const options={asparagus:[11012,11705],cauliflower:[11136,11761],broccoli:[11091,11742],
      carrot:[11125,11757],onion:[11283,11805],spinach:[11458,11854],mushroom:[11261,11797]};
    return options[steamed[1]][/\b(?:with salt|salted|salt added)\b/.test(state)&&!/\b(?:no salt|without salt)\b/.test(state)?1:0];
  }
  if(/^(?:raw |fresh )?(?:mixed (?:salad |leafy )?greens(?: salad)?|spring mix|mixed (?:salad )?leaves)(?: raw)?$/.test(n))return cooked.test(state)?null:2709792;
  if(has(/\b(?:green salad|mixed salad|side salad|garden salad|lettuce salad)\b/)&&has(/\b(?:carrot|tomato|cucumber|pepper|onion)\b/)){
    if(has(animals)||has(/\b(?:cheese|egg|dressing|oil|vinaigrette|croutons?|avocado|nuts?|chickpeas?|tofu|grain|bean)\b/))return null;
    return has(/\b(?:carrot|tomato)\b/)?2709822:2709823;
  }
  if(/\b(?:mayo|mayonnaise) based\b/.test(n)&&has(/\bdressing\b/))return has(/\b(?:light|yogurt|reduced fat|fat free)\b/)?null:'04018';
  if(has(/\b(?:coleslaw|cole slaw)\b/)){
    if(has(/\b(?:kfc|kentucky fried chicken)\b/))return 21420;
    if(has(/\b(?:sandwich|vinegar|vegan|asian|no mayo|mayo free)\b/))return null;
    if(/^(?:creamy )?cole ?slaw dressing(?: only)?$/.test(n))return 2710200;
    if(has(/\b(?:no|without|hold the|undressed)\b/))return null;
    return has(/\bfruit\b/)?2709817:has(/\b(?:fast food|restaurant)\b/)?2709814:2709815;
  }
  if(has(/\b(?:refried (?:black )?bean|frijoles refritos)\b/)){
    if(has(/\b(?:rice|burrito|taco|dip|cheese|black bean|vegan|lard free|soup)\b/)||uncooked)return null;
    if(has(/\bvegetarian\b/))return 16171;
    if(has(/\bfat free\b/))return 16172;
    if(has(/\bmeat\b/))return 2707398;
    if(has(/\b(?:reduced sodium|low sodium)\b/))return 2707399;
    return has(/\b(?:restaurant|fast food)\b/)?2707397:2707396;
  }
  if(has(/\bhash ?browns?\b/)){
    if(uncooked||has(/\b(?:casserole|meat|sausage|egg|bacon|sweet potato|cauliflower|burrito|sandwich|frozen)\b/))return null;
    const cheese=has(/\bcheese\b/)?1:0;
    if(has(/\bfast food\b/))return 2709478+cheese;
    if(has(/\brestaurant\b/))return 2709480+cheese;
    if(has(/\b(?:fresh|homemade|home made)\b/))return 2709483+cheese;
    return cheese?null:2709477;
  }
  if(/^(?:roast|roasted|baked|broiled|rotisserie) chicken(?: pieces?| meat| skin on| skinless| with skin)?$/.test(n)){
    const skin=/\b(?:skin on|with skin|skin eaten)\b/.test(state)?1:/\b(?:skinless|skin not eaten)\b/.test(state)?2:0;
    return (has(/\brotisserie\b/)?2705935:2705932)+skin;
  }
  if(/^(?:roast|roasted|cooked|baked) duck(?: breast| meat)?(?: skin on| skinless| with skin)?$/.test(n))return has(/\b(?:skin on|with skin)\b/)?2706139:2706140;
  if(has(/\bturkey breast\b/)&&!has(composite)){
    if(has(/\b(?:smoked|ground|deli|cured|brined|basted|processed|ham|bacon|lunch meat|breaded|fried|sliced deli)\b/))return null;
    const skin=has(/\b(?:skin on|with skin)\b/);
    if(uncooked)return skin?null:'05710';
    if(/\b(?:roast|roasted|cooked|baked)\b/.test(state))return skin?'05733':'05711';
  }
  if(/^(?:roast|roasted) pork(?: loin| slices?)?$|^pork (?:loin )?roast(?:ed)?$/.test(n))return has(/\bloin\b/)?10023:2705882;
  // Exact generic labels only. Never turn a named species into a different
  // one, or identify a species solely from the key picked by the model.
  if(/^(?:(?:white|cooked|pan seared|seared|baked|fried|steamed|broiled|grilled|breaded|coated) )*(?:fish|whitefish)(?: (?:fillet|filet|cooked|seared|pan seared|baked|fried|steamed|broiled|grilled|breaded|coated))*$/.test(n)){
    if(uncooked)return null;
    const white=has(/\bwhite ?fish\b/);
    if(/\bfried\b/.test(state))return white?2706327:2706227;
    if(/\b(?:breaded|coated)\b/.test(state))return white?2706326:2706226;
    if(/\bsteamed\b/.test(state))return white?2706328:2706228;
    if(white)return /\bgrilled\b/.test(state)?2706329:/\b(?:baked|broiled)\b/.test(state)?2706325:2706324;
    return /\b(?:seared|broiled|grilled|baked)\b/.test(state)?2706225:2706224;
  }
  const freshId=fresh.get(n.replace(/\b(?:fresh|raw|sliced|diced|chopped|canned|dried|candied|sugar|dehydrated|juice|roasted|cooked|steamed|boiled|chunks?|pieces?|cubes?|slices?|wedges?)\b/g,'').trim().replace(/ +/g,' '));
  if(freshId)return cooked.test(state)||dry.test(state)&&!uncooked||/\b(?:roasted|dehydrated|juice|canned|dried|sugar|candied)\b/.test(state)?null:freshId;
  if(has(/\b(?:negiyaki|negi yaki|monjayaki|takoyaki)\b|ねぎ焼|ネギ焼|葱焼|もんじゃ焼/))return null;
  if(has(/\b(?:mushroom|champignon)\b/)&&has(/\b(?:gravy|sauce)\b/)){
    if(has(/\b(?:cream|creamy|wine|pepper|chicken|beef|vegan|pasta|soy|garlic)\b/))return null;
    return has(packet)?'06122':'06121';
  }
  if(has(/\b(?:pita|pitta|bagel|naan)\b/)){
    if(has(/\b(?:sandwich|stuffed|filled|falafel|wrap|cream cheese|garlic|butter|pizza|gluten free|glazed)\b/))return null;
    if(has(chips))return has(/\bbagel\b/)?2708292:has(/\bpitt?a\b/)?2708215:null;
    if(has(/\bnaan\b/))return 2707613;
    const whole=has(/\bwhole wheat\b/), wheat=has(/\bwheat\b/);
    if(has(/\bpitt?a\b/))return whole?2707730:wheat?2707731:2707616;
    if(has(/\braisins?\b/))return whole?2707735:wheat?2707734:2707685;
    return whole?2707733:wheat?2707732:has(/\bmultigrain\b/)?2707785:2707684;
  }
  if(has(/\b(?:mashed potato|potato mash|potato puree|potato mashed)\b/)){
    if(has(/\b(?:sweet|powder|instant|flake|dry|uncooked|fried|loaded|vegan|dairy free)\b/))return null;
    if(has(/\bfast food\b/))return has(/\bgravy\b/)?2709494:2709493;
    if(has(/\bmilk\b/))return has(/\bgravy\b/)?2709498:has(/\bcheese\b/)?2709497:2709496;
    return has(/\bgravy\b/)?null:2709492;
  }
  if(has(composite))return;
  if(separateComponents(n))return null;
  if(has(/\b(?:green|snap|string|french) bean\b|\bharicots? verts?\b/)){
    if(has(/\b(?:coffee|mung|soy|casserole|edamame|soup|salad)\b/))return null;
    if(has(/\bcanned\b/))return 11056;
    if(has(/\bfrozen\b/))return cooked.test(state)?11061:11060;
    if(has(/\boil\b/))return 2709859;
    if(has(/\bbutter\b/))return 2709860;
    return cooked.test(state)?11053:11052;
  }
  if(has(/\b(?:radish|radishes|daikon)\b/)){
    if(has(/\b(?:pickled|pickle)\b/))return 2710099;
    if(has(/\b(?:leaf|sprout|green|seed|leaves|sauce)\b/))return null;
    if(has(/\b(?:daikon|oriental|watermelon)\b/))return cooked.test(state)?11431:11430;
    return cooked.test(state)?null:11429;
  }
  if(has(/\b(?:pork belly|belly pork)\b/))return has(/\b(?:bacon|smoked|cured|candied|crispy skin)\b/)?null:uncooked?10005:2705901;
  if(has(/\b(?:chicken|poultry)\b/)&&has(/\b(?:fillet|filet|strips?|tenders?)\b/)&&!uncooked){
    if(has(/\b(?:breaded|battered|coated)\b/))return has(/\b(?:fillet|filet)\b/)?2706089:2706103;
    if(has(/\bgrilled\b/)&&has(/\b(?:fillet|filet)\b/))return 2706090;
  }
  if(has(/\bchicken nuggets?\b/))return uncooked?null:2706092;
  if(has(/\b(?:fillet|filet)\b/)&&code==='jp18054')return null;
  if(has(/\b(?:roast beef|roasted beef|beef roast)\b/) && !has(/\b(?:steak|rib|rump|tenderloin|brisket|deli)\b/))return uncooked?null:2705847;
  if(has(/\b(?:steak|ribeye|rib eye|sirloin|tenderloin)\b/)&&
    !has(/\b(?:hamburg|hamburger|patty|meatballs|tartare|tartar|pork|chicken|fish|tuna|salmon|lamb|turkey|venison|veal|tofu|cauliflower|mushroom|ham|elk|egg|fried|cured)\b/)){
    if(!has(/\b(?:beef|angus|rump|ribeye|rib eye|sirloin|striploin|t bone|flank)\b/)&&n!=='steak')return;
    const lean=has(/\blean only\b/), offset=lean?2:has(/\blean and fat\b/)?1:0;
    if(has(/\brump\b/))return uncooked?(lean?23466:23467):(lean?23432:23465);
    if(uncooked)return null;
    if(has(/\brib ?eye\b/))return 2705828+offset;
    if(has(/\bsirloin\b/))return 2705832+offset;
    if(has(/\b(?:strip|striploin)\b/))return 2705835+offset;
    if(has(/\bt bone\b/))return 2705838+offset;
    if(has(/\btenderloin\b/))return 2705841;
    if(has(/\bflank\b/))return 2705827;
    if(has(/\bround\b/))return 2705831;
    return 2705824;
  }
}

const memo=new Map();
async function sourceFor(code){
  if(!memo.has(code))memo.set(code,exactFood(code,code!=='no06783').catch(()=>{memo.delete(code);return undefined}));
  return memo.get(code);
}
const proxies={
  '2705841':'cooked beef tenderloin estimate, trim and doneness unknown',
  '11150':'cooked chayote estimate, squash variety uncertain',
  '2709692':'cooked pumpkin estimate, oil and variety uncertain',
  no06783:'lower-fat proxy, cooking method unverified',
  '06121':'mushroom gravy proxy, recipe unknown',
  '11430':'oriental radish proxy, variety unverified',
  '23465':'rump centre proxy, breed and preparation unverified',
  '23432':'lean rump centre proxy, breed and preparation unverified',
  '2705901':'cooked pork belly proxy, method unverified',
  '2706225':'mixed fish proxy, species and oil unknown',
  '2706324':'mixed white fish proxy, species and preparation unknown',
  '04018':'mayonnaise-type dressing proxy, recipe unknown',
  '2706089':'breaded fillet proxy, coating and oil unknown',
  '2706140':'roasted duck proxy, skin excluded',
  '2709822':'green salad proxy, dressing excluded',
  '2709823':'green salad proxy, dressing excluded',
  '2709647':'cooked broccoli proxy, added oil unknown',
  '2708545':'chicken and beans proxy, reference includes cheese',
  '2709888':'Chinese cabbage proxy, added oil unknown',
};

export async function correctReference(part,record){
  if(!part||!record||part.previousIndex!=null||typeof part.name!=='string')return record;
  const code=id(record.code||part.code||(Object.hasOwn(references,part.reference)?references[part.reference]:''));
  const canonical=labels.get(code);
  if(!canonical)return record;
  const n=text(part.name),p=typeof part.portion==='string'?text(part.portion.slice(0,500)):'';
  if(!n||n.length>240)return;
  const state=n+' '+p;
  if(code==='01123'&&n==='fried egg'&&p.endsWith('fat separate'))return record;
  const direct=catalog.get(n);
  const qualified=/\b(?:corn|maize|wheat|sweetened|unsweetened|oil|canned|skin on|with skin|airfried|oven|homemade|home made|dry|dried|vegan|vegetarian|gluten free|dairy free|imitation|plant based)\b/.test(p)||raw.test(p)||cooked.test(p);
  if(!qualified&&direct===code)return record;
  // Avoid loading the full database on common guide matches. Only the
  // canonical database name qualifies for this fast path.
  if(!qualified&&!direct&&n.length>7&&text(record.source).endsWith(n)&&text((await sourceFor(code))?.name)===n)return record;
  // Explicit exclusions and diets take precedence over inferred ingredients.
  if(/\b(?:without|omit|excluding|minus|instead of|replaced|substitute|no)\b/.test(
      n.replace(/\b(?:no meat|no rice|without rice|excluding rice|without sauce|without salt|no salt)\b/g,'')))return;
  if(plant.test(state)&&animals.test(n)&&!plantMilk.test(n)&&!/\b(?:no meat|meat free)\b/.test(n))return;
  if(/\bvegetarian\b/.test(state)&&animals.test(n))return;
  if(soyCheese.test(state)&&dairy.test(n)&&!plantMilk.test(n)&&!/\b(?:nut|peanut|almond) butter\b/.test(n))return;
  if(plant.test(state)&&eggDishes.test(n))return;
  if(/\b(?:vegan|vegetarian|meat free)\b/.test(state)&&/\b(?:okonomiyaki|butadama|tartare|gyudon|tonjiru)\b|お好み焼/.test(n))return;
  if(/\b(?:roasted|salted|candied|chocolate)\b/.test(state)&&/\b(?:almond|cashew|walnut|pistachio|pecan)s?\b/.test(n)&&!/\b(?:milk|butter)\b/.test(n))return;
  if(/\b(?:gluten free|wheat free)\b/.test(state)&&/\b(?:bagel|wheat|bread|breaded|pasta|naan|pita|pancake|wonton|dumpling|bun|pizza|falafel)\b/.test(n))return;
  if((raw.test(state)||dry.test(state)&&!/\bdry (?:heat|rub|roasted)\b/.test(state))&&cooked.test(state))return;
  if(/\b(?:raw|dry|uncooked|instant|premix|mix powder)\b/.test(state)&&
    /\b(?:pizza|naan|pita|bagel|hamburger|cheeseburger|dumpling|gyoza|burrito|ramen bowl|pancake|waffle|croissant|muffin|bread|curry|fried rice|tuna salad)\b/.test(n))return;
  if(/\b(?:eggless|egg free)\b/.test(state)&&(eggDishes.test(n)||/\b(?:omelet|omelette|mayonnaise|tartare)\b/.test(n)))return;
  if(/\b(?:lactose free|dairy free|non dairy)\b/.test(state)&&dairy.test(n)&&!plantMilk.test(n)&&!/\b(?:almond|peanut) butter\b/.test(n))return;
  if(packet.test(n)&&!packet.test(canonical)&&!/\bmushroom gravy\b/.test(n))return;
  // A guide label is an exact match only when the serving doesn't contradict
  // the default state (for example 'Falafel' plus 'oven baked' in portion).
  if(/^(?:brown |white )?rice and corn salad(?: mix)?$|^caesar salad with dressing and (?:parmesan|cheese)|^(?:pasta|tagliatelle|spaghetti|rigatoni|penne) (?:al ragu|bolognese|with meat (?:and tomato )?sauce)$/.test(n))return;
  // Distinguish a whole dish from its dressing or the plain ingredient
  // chosen by a coarse model guide. Limit replacements to edible forms.
  let target;
  if(!raw.test(state)&&!dry.test(state)){
    if(/^(?:breaded |fried |crispy )*chicken schnitzel(?: breaded| fried)?$/.test(n)&&!/\b(?:no coating|without coating|unbreaded|skin only|without breading|gluten free)\b/.test(state))target=2706089;
    if(/^(?:roasted|cooked|baked|steamed) pumpkin(?: pieces| cubes)?$/.test(n))target=2709692;
    if(/^(?:cooked|boiled|steamed) chayote(?: or mild squash)?$/.test(n))target=11150;
    if(/^(?:cooked |baked |roasted )sweet potato(?:es)? mashed$/.test(n))target='11508';
  }
  if(/^(?:fresh )?mixed grapes?$/.test(n)&&!dry.test(state))target=2709237;
  if(/^(?:fresh |raw |baby )?(?:arugula|rocket|rucola)(?: salad)?$/.test(n))target='11959';
  if(!target&&!qualified)target=direct??aliases.get(n);
  if(!target)target=alternatives(n,p,code);
  if(target===undefined)target=dish(n,code);
  if(target===undefined&&separateComponents(n))return;
  if(target===undefined)target=single(n,p,code);
  if(target===undefined&&qualified&&!raw.test(p)&&!cooked.test(p)&&!dry.test(p))target=direct??aliases.get(n);
  if(target===undefined&&!qualified&&!composite.test(n)&&!n.includes('%')&&
    /\b(?:lamb|ham|veal|brioche|juice|oil|sprouts|berries|peanuts|nuts|quail|venison|chop)\b/.test(n)&&
    !/\b(?:vegan|vegetarian|no|imitation|mock|without|substitute|flavo[u]?red)\b/.test(n)){
    const exact=await exactFood(n,true);
    if(exact&&text(exact.name)===n)target=id(exact.code);
  }
  if(target===null)return;
  if(target!==undefined){
    const key=id(target);
    if(key===code)return record;
    const other=await sourceFor(key);
    if(!other||id(other.code)!==key||!other.values||!Number.isFinite(other.values.kcal))return;
    const reason=proxies[key];
    return {...other,url:other.url||USDA,grams:100,values:{...other.values},
      source:other.source+(reason?' · '+reason:'')};
  }
  if(identityConflict(n,canonical))return;
  if(/\b(?:cod|trout|haddock|hake|sardine|seabass|sea bass|halibut|tilapia|snapper|swordfish|mackerel|pollock|catfish|herring|sole|perch|grouper|flounder|whitefish)\b/.test(n)&&/\b(?:salmon|tuna)\b/.test(canonical))return;
  if(/\b(?:sauce|dressing|gravy)\b/.test(n)&&!/\b(?:sauce|dressing|gravy|marinara|ketchup|mayonnaise|demi glace)\b/.test(canonical))return;
  if(/\b(?:burger|hamburger|cheeseburger)\b/.test(n)&&!/\b(?:patty|patties|bun|steak|roll)\b/.test(n)&&!/\b(?:hamburger|cheeseburger)\b/.test(canonical))return;
  if(/\b(?:omelet|omelette|sandwich|casserole|curry|burrito|noodle soup|pasta salad)\b/.test(n)&&!/\b(?:omelet|omelette|sandwich|casserole|curry|burrito|noodle soup|pasta salad)\b/.test(canonical))return;
  if(/\b(?:egg|chicken|beef|pork|salmon|tuna|fish|tofu)\b/.test(n)&&/\b(?:patty|patties|filling|topping|alone|only)\b/.test(n)&&/\b(?:sushi|hamburger|cheeseburger|burger bun|burrito|ramen|with rice)\b/.test(canonical))return;
  if(/\b(?:mashed|fried|dry|dried|uncooked)\b/.test(n)&&/\b(?:boiled|cooked|steamed|baked)\b/.test(canonical))return;
  if(/\b(?:wing|drumstick|legs?|whole chicken)\b/.test(n)&&/\b(?:breast|thigh)\b/.test(canonical))return;
  if(/\bpork\b/.test(n)&&code==='10061'&&/\b(?:butt|shoulder|loin chop|ribs?|ground|chop|sausage|roast ham)\b/.test(n))return;
  if(oils.test(n)&&!composite.test(n)&&oils.test(canonical)&&!n.includes(canonical)&&!canonical.includes(n)&&
      !(code==='01001'&&/^(?:melted |softened |cold |warm )?butter(?: salted)?$/.test(n)))return;
  if(plant.test(state)&&(dairy.test(canonical)||animals.test(canonical)||eggDishes.test(canonical)))return;
  if(raw.test(state)&&cooked.test(canonical)||cooked.test(state)&&(raw.test(canonical)||dry.test(canonical)))return;
  if(!composite.test(n)&&family.some(([group,allowed])=>group.test(n)&&!allowed.test(canonical)))return;
  if(oils.test(n)&&!oils.test(canonical)&&!composite.test(n))return;
  return record;
}
