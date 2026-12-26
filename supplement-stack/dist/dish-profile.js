// Per-100 g estimates for named cooked components. Printed or manually
// supplied numbers are never corrected by this module. For mixed dishes,
// ingredient weights are tentative ratios, not a claim about the kitchen.
import {exactFood,fill,countMicro} from './composition.js?v=21u';
import {niacinFor} from './meals.js?v=21n';
import {badPanel} from './label.js?v=21u';
import {vitamins,minerals} from './references.js?v=21n';
const macros=['kcal','protein','carbs','fat'];
const micro=[...vitamins,...minerals];
const publicFields=new Set([...micro,'fiber','sat','mono','poly','ala','la','dha','epa','choline','trp','his','ile','leu','lys','met','phe','thr','val']);
const usda='https://fdc.nal.usda.gov/download-datasets/';
const protectedKeys=['typed','printed','manual','scanned','confirmedKeys','published','traces','upperBounds','unquantified','conflicts'];
const refuse=/\b(?:brand|packaged|powder|dry|dried|raw weight|uncooked|imitation|fortified|enriched|vegan|meatless|vegetarian|gluten free|wheat free|sugar free|lactose free|eggless|egg free|meat free|dairy free|non dairy|plant based|substitute|supplement|energy drink|protein bar|protein shake|meal replacement|isolate|tofu skin|instant|dehydrated|premix|infant|pet food|canned)\b|不使用|植物性|生麺|強化|インスタント|ヴィーガン/iu;
const clean=v=>String(v||'').normalize('NFKC').replace(/\bœ/gi,'oe').replaceAll('œ','oe')
 .normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase()
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const measured=it=>protectedKeys.some(k=>it[k]===true||it[k]?.length)||it.servings||it.ml||it.barcode||it.basisUnit||
 it.restaurant||it.noAutoMatch||it.checkProduct||it.source?.startsWith('Label')||it.source?.startsWith('Menu nutrition');
const references=new Map();
async function record(code){
 const id=String(code);
 if(!references.has(id))references.set(id,/^(uk|ch|jp)/.test(id)?import('./world.js?v=21n').then(m=>m.worldFood(id)):exactFood(id,true));
 return references.get(id);
}
const recipe=(name,parts,flags={})=>({name,parts,recipe:parts.length>1,...flags});
const single=id=>recipe('',[[id,100]]);
const roast=/\b(?:sauteed|saute|fried|in oil|roasted|grilled|broiled|cooked|pan seared|braised|saltati|saltate|al forno|boiled|steamed|poached|baked|seared|charred|caramelized)\b/;
const oil=/\b(?:sauteed|saute|fried|in oil|with oil|saltati|saltate|caramelized)\b/;
const singleFoods=[
 [/^(?:fresh |raw |sliced |diced |chopped )*(?:green bell pepper|green capsicum)(?: sliced| raw| diced| chopped)?s?$/,11333],
 [/^(?:sauteed |stir fried |pan fried |fried )mushrooms?$|^mushrooms? (?:sauteed|stir fried|pan fried|fried)$/,2709941],
 [/^(?:boiled |steamed |cooked )mushrooms?$|^mushrooms? (?:cooked|boiled|steamed)$/,2709937],
 [/^(?:cheese pizza with vegetables|vegetable and cheese pizza|pizza with cheese and vegetables|vegetable pizza)$/,2708630],
 [/^(?:sweet and sour chicken|sweet sour chicken|pollo in agrodolce)$/,2706435],
 [/^(?:boiled |steamed |grilled |poached |cooked )?(?:octopus|polvo|polpo|pulpo)(?: boiled| cooked| grilled| poached| steamed)?$/,15230],
 [/^(?:streaky |crispy |fried |pork |cooked |smoked |pan fried )*bacon(?: rashers?| strips?| slices?| bits?| cooked)?$/,2705889],
 [/^(?:(?:grilled|filipino|spanish|roasted|pork|cooked|spicy|fresh|sweet|[a-z]{2,16} style) )*(?:pork )?chorizo(?: sausage| links?| de cerdo)?$/,2706179],
 [/^[a-z]{3,20} pork chorizo$/,2706179],
 [/^(?:restaurant |homemade |classic |creamy |traditional )?potato salad(?: with mayonnaise| with mayo| with dressing)?$/,2709542],
 [/^(?:restaurant |cooked |grilled |pan fried |seared |pan seared |chargrilled |beef )*(?:fillet|filet|filetto di manzo)(?: steak| of beef| beef steak)?$/,2705841],
 [/^(?:baked |boiled |grilled |steamed |pan seared )?(?:(?:salt|salted) cod(?: bacalhau)?|bacalhau grelhado|salt codfish)$/, 'uk16490'],
 [/^(?:roasted |grilled |baked |cooked |pan seared )*(?:swordfish|pesce spada)(?: steak| fillet)?$/,15111],
 [/^(?:breaded |baked |roasted |grilled |cooked |pan seared )*(?:haddock)(?: fillet)?$/,15034],
 [/^(?:steamed |stewed |boiled |simmered )+chicken leg(?: meat| quarter)?$/, '05083'],
 [/^(?:whole |cooked |roast |roasted |baked |grilled )*chicken leg(?: cooked| roasted| meat| pieces?)*$/, '05082'],
 [/^(?:whole |single |boiled |cooked |hard boiled )*quail eggs?(?: boiled| cooked| hard boiled)?$/, '01140'],
 [/^(?:beef |smoked |braised |cooked )*corned beef(?: brisket)?(?: sinigang style)?$/,13347],
 [/^(?:seafood |shrimp |prawn |king prawn |prawns |prawns and egg )*pad thai(?: with (?:prawns?|shrimp|seafood)| seafood| shrimp| prawns?)$/,2708807],
 [/^(?:shrimp|seafood|prawns?|king prawn) pad thai$/,2708807],
 [/^(?:pad thai with chicken|chicken pad thai)$/,2708806],
 [/^pad thai$/,2708804],
 [/^(?:simple |undressed |garden |tossed |green |mixed |fresh |leafy |side )+salad(?: greens| without dressing| undressed)?$|^(?:サラダ|彩りサラダ|グリーンサラダ|ミックスサラダ)$/,2709822],
 [/^(?:彩り温野菜|温野菜|蒸し野菜|ゆで野菜|steamed mixed vegetables|mixed steamed vegetables)$/,11584],
 [/^(?:(?:かに|カニ|蟹)クリームコロッケ|crab cream croquettes?|kani cream korokke)$/, 'jp18043'],
 [/^(?:soft |sweet |plain |mini )?hash browns?$/,11393],
 [/^(?:garlic |cooked |stir fried |lightly )?(?:bok choy|pak choi|pak choi cabbage)(?: sauteed| steamed| cooked)?$/,11117],
 [/^(?:plain |creamy |milky )?oatmeal(?: cooked| with water)?$/,2708381],
 [/^(?:traditional |butter |plain |classic )?(?:risotto|risotto bianco)$/, 'uk11999'],
 [/^(?:sliced |chopped |pitted )*black olives?(?: sliced| pitted)?$/,2710090],
 [/^(?:fresh |sliced |diced |orange )*cantaloupe(?: melon| chunks| cubes| slices)?$/,'09181'],
 [/^(?:pan fried |boiled |pre cooked |cooked )?sausages?(?: links?)?(?: pre cooked| cooked)?$/,2706190],
 [/^(?:mashed sweet potato(?:es)?|sweet potato(?:es)? mashed|sweet potato (?:mash|puree))$/,2709708],
 [/^(?:fried |crispy |breaded |battered |deep fried )*(?:breaded|battered|deep fried) (?:white )?fish(?: fillets?)?$/,2710784],
 [/^(?:baked |cooked |roasted |pan seared |steamed |grilled |poached )+(?:white fish|whitefish|lean fish)(?: fillets?)?$/,2710783],
 [/^(?:baked |cooked |roasted |pan seared |steamed |grilled |poached )+cod(?: fillets?)?$/,15269],
 [/^(?:steamed |sauteed |stir fried )?(?:chicken|turkey) (?:and |with )?noodles?(?: without sauce| plain)?$/,2706529],
 [/^(?:homemade |red |baked )*chicken enchiladas?$/,2708568],
 [/^(?:homemade |red |baked )*beef enchiladas?$/,2708566],
 [/^(?:homemade |red |baked )*pork enchiladas?$/,2708567],
 [/^(?:fresh |mixed |green |red |black |seedless |purple )*grapes?(?: seedless)?$/,2709237],
 [/^(?:baked |roasted )sweet potato(?:es)?(?: mashed)?$/,11508],
 [/^(?:breaded |crispy |fried )*chicken schnitzel(?: breaded| fried)?$/,2706089],
 [/^(?:roasted |cooked |baked |steamed )pumpkin(?: pieces| cubes)?$/,2709692],
 [/^(?:cooked |boiled |steamed )chayote(?: or mild squash)?$/,11150],
 [/^(?:steamed |boiled |roasted |cooked |baked |charred )+broccoli(?: florets?)?(?: steamed| boiled| cooked)?$|^broccoli(?: florets?)? (?:steamed|cooked|boiled)$/,2709645],
 [/^(?:steamed |boiled |cooked |grilled |roasted |baked )+cauliflower(?: florets?)?(?: steamed| cooked)?$|^cauliflower(?: florets?)? (?:steamed|cooked|boiled)$/,2710801],
 [/^(?:roasted |grilled |sauteed |stir fried |pan fried )+brussels? sprouts?(?: roasted| with oil)?$/,2709884],
 [/^(?:steamed |boiled |cooked )+brussels? sprouts?$/,2709881],
 [/^(?:boiled |steamed |cooked |baked |grilled |roasted )+(?:aubergines?|eggplants?)$/,2709929],
 [/^(?:boiled |steamed |cooked |baked |grilled |roasted )+(?:zucchini|courgettes?)$/,11478],
 [/^(?:cooked |steamed |boiled |plain )*quinoa(?: cooked)?$/,20137],
 [/^(?:steamed |boiled |cooked )*brown rice(?: cooked| steamed)?$/,2710789],
 [/^(?:steamed |boiled |cooked )+white rice(?: cooked| steamed)?$/,2710788],
 [/^(?:plain |mixed |chinese |japanese |house )*(?:fried rice|chahan|チャーハン|炒飯)$/,2708952],
 [/^(?:stir fried |chinese |pan fried )*(?:chicken fried rice|fried rice with chicken|fried rice chicken|鶏チャーハン)$/,2708953],
 [/^(?:chinese )?(?:fried rice with pork|pork fried rice)$/,2708954],
 [/^(?:chinese )?(?:fried rice with beef|beef fried rice)$/,2708955],
 [/^(?:chinese )?(?:fried rice with (?:shrimp|prawns?)|(?:shrimp|prawn) fried rice|エビチャーハン)$/,2708956],
 [/^(?:takeaway |chinese )?(?:egg fried rice|fried rice with egg)$/, 'uk11444'],
 [/^(?:chicken teriyaki|teriyaki chicken|chicken breast with teriyaki sauce|chicken with teriyaki sauce|照り焼きチキン|鶏の照り焼き)$/,2706433],
 [/^(?:chicken burrito bowl with rice|chicken rice burrito bowl)$/,2708561],
 [/^(?:chicken burrito bowl with beans|chicken and bean burrito bowl)$/,2708562],
 [/^(?:chicken (?:and )?cheese burrito|chicken burrito with cheese)$/,2708543],
 [/^(?:beef (?:and )?cheese burrito|beef burrito with cheese)$/,2708535],
 [/^(?:turkey sandwich wrap|turkey wrap)$/,2706987],
 [/^turkey sandwich (?:on |with )?white(?: bread)?$/,2706981],
 [/^turkey sandwich (?:on |with )?(?:whole )?wheat(?: bread)?$/,2706983],
 [/^chicken salad sandwich (?:on |with )?white(?: bread)?$/,2706990],
 [/^chicken salad sandwich (?:on |with )?(?:whole )?wheat(?: bread)?$/,2706991],
 [/^(?:doner )?gyro(?:s)? sandwich$/,2706962],
 [/^(?:ramen|ramen noodles? in broth|bowl of ramen|ramen bowl|ラーメン)$/,2709153],
 [/^(?:beef ramen|ramen with beef|beef ramen bowl)$/,2709154],
 [/^(?:homemade |red |green |brown )*lentil soup$/,2707462],
 [/^(?:homemade |italian )*(?:beef |meat )lasagn[ae](?: al forno| with meat| bolognese)?$/,2708750],
 [/^(?:spaghetti|penne|rigatoni|pasta|tagliatelle) (?:with meat and tomato sauce|with meat sauce|bolognese|al ragu(?: bolognese)?)$/, 'uk19483'],
 [/^(?:caesar salad (?:no dressing|without dressing|undressed)|undressed caesar salad)$/,2709591],
 [/^(?:shrimp egg rolls?|egg rolls? with shrimp)$/,2708701],
 [/^(?:fresh )?(?:yellow |sweet |boiled |steamed |grilled )*(?:corn|maize|sweetcorn)(?: kernels?)?(?: on (?:the )?cob)?(?: boiled| steamed| cooked| grilled)?$/,2709910],
 [/^(?:ear of )?(?:sweet )?corn(?: on the cob)? with butter$/,2709918],
 [/^(?:white |yellow |soft )?corn tortillas?$/,2707823],
 [/^(?:plain |white |small )?(?:pita|pitta)(?: bread| flatbread)?$/,2707616],
 [/^(?:plain |salt |white )?(?:bagel|beigel)s?$/,18407],
 [/^(?:white |plain |toasted |soft )?(?:burger|hamburger|sandwich) buns?$/,2707657],
 [/^(?:toasted )?brioche(?: (?:burger )?(?:bread|bun|roll)s?)?$/,2707682],
 [/^(?:breaded |fried |deep fried )*chicken nuggets?(?: fried| breaded)?$/,2706092],
 [/^(?:fried |crispy |breaded |deep fried )+chicken(?: breast)?(?: fillet| patty| cutlet)?s?$/,2706089],
 [/^(?:(?:grilled|roasted|cooked|baked) )*(?:skinless )?chicken breast(?: strips?| meat| fillet| grilled| cooked| roasted| pieces?)*$/,'05064'],
 [/^(?:bbq |barbecue |grilled |roasted |cooked |baked |seasoned )*chicken thigh(?: meat| grilled| cooked| roasted| pieces?)*$/,'05098'],
 [/^(?:chicken|turkey) (?:fillet|breast) breaded fried$/,2706089],
 [/^(?:beef |steak )?(?:tartare|tartar steak|tartare de boeuf)(?: classique)?$/,2706394],
 [/^(?:roasted |roast |cooked |juicy |pan seared |grilled )*duck(?: breast| meat)?(?: roasted| cooked| grilled)?(?: meat only| without skin| skinless)?$/,2706140],
 [/^(?:roasted |roast |cooked |pan seared |grilled )*duck(?: breast| meat)?(?: skin on| with skin)$/,2706139],
 [/^(?:grilled |roasted |roast |crispy |braised )*pork belly(?: roasted| crispy| cooked)?$/,2705901],
 [/^(?:roast|roasted) pork(?: loin)?$/,2705882],
 [/^(?:bbq |braised |grilled |slow cooked )?pork (?:spare )?ribs?(?: meat)?$/,'10089'],
 [/^(?:grilled |cooked |roasted )?pork (?:skewers?|souvlaki|steak)(?: meat| pieces?| skewers?)*$/,2705873],
 [/^(?:salt |salted |cured |corned )beef(?: brisket)?$/,2705850],
 [/^(?:roasted |cooked |smoked |braised )?(?:beef )?brisket(?: beef)?$/,2705851],
 [/^(?:grilled |chargrilled |cooked |pan seared |beef |angus )*(?:porterhouse|t bone|bistecca alla fiorentina|florentine)(?: beef)?(?: steak)?$/,2705838],
 [/^(?:grilled |chargrilled |cooked |pan seared |beef |angus )*(?:rib eye|ribeye|entrecote)(?: steak)?$/,2705828],
 [/^(?:grilled |chargrilled |cooked |pan seared |beef |angus )*(?:tenderloin|filet mignon)(?: steak)?$/,2705841],
 [/^(?:grilled |chargrilled |cooked |pan seared |beef |angus )*(?:sirloin|rump|striploin|strip)(?: steak)?$/,2705832],
 [/^(?:grilled |chargrilled |cooked |pan seared |beef |angus |house )*steak(?: beef)?$/,2705824],
 [/^(?:breaded |fried |veal |wiener |austrian )+schnitzel(?: veal| vom kalb| breaded and fried| pan fried)?$/,'uk19641'],
 [/^(?:traditional |greek |yogurt )?tzatziki(?: sauce)?$/,'uk12547'],
 [/^(?:homemade |house |sweet |smoky |spicy )?(?:barbecue|bbq) sauce$/,2709750],
 [/^(?:japanese |sweet )?teriyaki(?: sauce| glaze)$/,'06112'],
 [/^(?:plain |yellow |dijon )?mustard$/,2710085],
 [/^(?:mashed potatoes|mashed potato|mash|potato mash|potato puree|creamy mash|pure di patate)$/,2709492],
 [/^(?:roast(?:ed)? |oven roasted |baked )*(?:new |baby )?potato(?:es)?(?: roasted| pommes grenaille| wedges)*$/,2709402],
 [/^(?:chicken|turkey) cordon bleu$|^cordon bleu (?:chicken|turkey)(?: ham cheese breaded)?$/,2706441],
 [/^(?:veal cordon bleu|cordon bleu veal)$/,2706418],
 [/^(?:steamed |boiled |cooked |green )*(?:green beans|haricots verts|snap beans)$/,11053],
 [/^(?:steamed |boiled |cooked )?(?:chickpeas|ceci|garbanzo beans)$/,2707416],
 [/^(?:italian |steamed |cooked )?(?:cheese ravioli|ravioli al formaggio|ravioli filled with cheese)$/,2708767],
 [/^(?:italian |steamed |cooked )?(?:cheese tortellini|tortellini al formaggio|tortellini filled with cheese)$/,2708792],
 [/^(?:fresh |boiled |homemade |hungarian |cooked )*(?:egg noodles|egg dumplings|nokedli|spaetzle|spatzle|galuska|tagliatelle|fettuccine)(?: egg dumplings| hungarian dumplings)?$/,20110],
 [/^(?:cooked |plain |boiled |italian )*(?:papardelle|pappardelle|linguine|penne|rigatoni|orecchiette|bucatini|spaghetti|macaroni|fusilli|farfalle)(?: cooked| pasta)?$/,2708357],
 [/^(?:grilled |cooked |sauteed |baked |fried |roasted )*(?:red bell peppers?|red peppers?|bell peppers? red)(?: cooked)?$/,11823],
 [/^(?:fresh |cooked |steamed |boiled |grilled |roasted )*asparagus(?: spears?)?$/,11012],
 [/^(?:steamed |boiled |cooked |roasted )*(?:beets?|beetroot)$/,11081],
 [/^(?:steamed |boiled |cooked )*leeks?$/,11247],
 [/^(?:fresh |steamed |boiled |cooked )*spinach(?: steamed| boiled| cooked)?$/,2709615],
 [/^(?:plain |japanese |homemade |deep fried |fried )*spring rolls?$/,'ch14061'],
];
export function cookPlan(raw,context=''){
 const original=String(raw||'');
 const s=clean(original.replace(/\s*\((?:recipe estimate|small amount consumed|serving|no egg|no cheese|shredded pancake|veal shank|cod or tilapia|dressing|diced|slice|sinigang style|plum compote)\)/gi," ").replace(/\s*\((?:\d+|approx|edible|meat only|portion|serving|grilled|cooked|homemade|raw weight|skinless)[^()]*\)/gi,' ')).replace(/^(?:one |the |freshly |small |large |medium |regular |sliced |diced |chopped |dried |chilled |hot |warm |local |prepared |a |1 )+/g,'');
 if(/^(?:baked |homemade |red )*(?:vegetarian|meatless|vegetable) enchiladas?$/.test(s)&&!refuse.test(clean(original).replace(/vegetarian|meatless/g,''))&&!refuse.test(clean(context).replace(/vegetarian|meatless/g,''))){
   // A meatless generic record supplies estimates for the named dish.
   // Avoid assuming whole beans, dairy or vegetables beyond that record.
   return single(2708569);
 }
 if(!s||refuse.test(clean(original))||refuse.test(clean(context))||/\b(?:no (?:meat|milk|dairy|cheese|butter|oil|eggs?|pork|beef)|nut allergy|veggie|tofu|seitan|raw)\b/iu.test(s))return;
 // Keep named recipe proxies deliberately limited. Salt in cured meat,
 // marinades, cooked vegetables and soup cannot be inferred from a title.
 if(/^(?:plain |pan fried |grilled |cooked |crispy )*bacon(?: cooked| rashers?| strips?)?$/.test(s)&&!/\b(?:turkey|beef|uncured|raw)\b/.test(clean(context)))return single(2705889);
 if(/^(?:dry |cured |sliced |italian )*(?:salami|cured sausage)(?: slices?)?$/.test(s))return {...single(2706195),partial:true};
 if(/^(?:lettuce tomato and? onions?|lettuce tomato onions?|tomato onions? and lettuce)(?: mix| garnish)?$/.test(s))return recipe('Lettuce, tomato and onion',[[11252,38],[11529,42],[11282,20]],{partial:true});
 if(/^(?:roasted|roast|oven roasted|baked|smashed) potatoes?(?: with olive oil| in olive oil| batatas a murro)?$/.test(s)){
  if(/no (?:added )?(?:fat|oil)|without oil/i.test(context))return single(11363);
  return recipe('Baked potatoes and oil',[[11363,94],['04053',6]],{partial:true});
 }
 if(/^(?:grilled cod|cod grilled)(?: bacalhau)?$/.test(s))return {...single(2706242),partial:/bacalhau/.test(s)};
 if(/^(?:(?:garlic |filipino )+fried rice|sinangag|fried garlic rice|garlic rice)(?: sinangag)?$/.test(s)){
   return recipe('Fried rice with garlic',[[2708951,96],[11215,4]],{partial:true});
 }
 if(/^(?:tomato and cucumber|tomato cucumber|cucumber tomato) (?:relish|salad|salsa)$/.test(s)){
   return recipe('Tomato and cucumber base',[[11529,54],[11205,46]],{partial:true});
 }
 if(/^(?:atchara|atsara|achara|pickled papaya)(?: pickled (?:green )?papaya(?: relish)?)?$/.test(s)){
   return recipe('Papaya only, pickling solution unknown',[['09226',100]],{partial:true});
 }
 if(/^(?:white |red |japanese )?miso (?:ramen )?(?:soup|broth)(?: minimal consumption| broth)?$/.test(s))return {...single(2707455),partial:true};
 if(/^(?:pork and stir fried vegetables|stir fried vegetables and pork)(?: topping| mix)?(?: for ramen)?$/.test(s)){
   return recipe('Stir fried vegetables and pork',[[2705863,37],['uk15364',63]],{partial:true});
 }
 if(/^(?:seafood|creamy seafood|mixed fish|creamy fish|fish) chowder$/.test(s)){
   return recipe('Milk, potato, fish and butter base',[['01211',43],[11363,25],[2706245,13],[15211,9],[11282,6],['01001',4]],{partial:true,hydrated:true});
 }
 if(/^(?:beef )?brisket smoked(?: .+ style)?$/.test(s)){
   return recipe('Brisket, variable fat content',[[2705851,54],[23448,46]],{partial:true});
 }
 if(/^(?:broiled |grilled |baked )?swordfish(?: steak)?(?: broiled| grilled| baked)?$/.test(s)&&/baked|cooked|broiled|grilled/.test(s))return single(15111);
 if(/^(?:cabbage and salsa|salsa and cabbage)(?: topping| garnish| slaw)?$/.test(s))return recipe('Cabbage and salsa',[[11109,56],[2709738,44]],{partial:true});
 if(/^(?:sinigang na corned beef|corned beef sinigang|corned beef sour soup)$/.test(s))return recipe('Corned beef with vegetables and broth',[[2705850,52],['06749',32],[11529,8],[2710800,8]],{partial:true});
 if(/^(?:colorful |side |small |mixed )*(?:salad and warm vegetables|fresh salad with cooked vegetables)$/.test(s))return recipe('Greens with mixed vegetables',[[2709822,48],[11584,52]],{partial:true});
 if(/^(?:spicy |smoky )?chipotle (?:mayonnaise|mayo|sauce|creamy sauce|aioli)$/.test(s)&&!/\b(?:plain|dry|tomato|dairy free|no mayo|without mayo|no egg|hot sauce)\b/iu.test(context)){
  return recipe('Chipotle condiment, creamy base assumed',[[2710220,86],[2709738,14]],{partial:true});
 }
 if(/^(?:orange|sweet and sour) chicken(?: stir fry)? with (?:mixed )?(?:vegetables|peppers|veggies)$/.test(s)){
   return recipe('Chicken, vegetables and sweet sauce',[[2706089,54],[11584,23],['uk17336',23]],{hydrated:true,warmSauce:true});
 }
 if(/^(?:sauteed|stir fried) (?:bok choy|pak choi)$|^(?:bok choy|pak choi) (?:sauteed|stir fried)$/.test(s)){
   return recipe('Bok choy with oil',[[11117,96],['04044',4]]);
 }
 if(/^(?:corn on the cob|sweetcorn|sweet corn)(?: slice| piece| section)$/.test(s))return single(2709910);
 if(/^(?:extra virgin |virgin )?olive oil(?: as dressing| dressing| drizzle| for cooking)?$/.test(s))return single('04053');
 if(/^(?:white fish|whitefish)(?: fillet)? cooked$/.test(s))return single(2710783);
 if(/^(?:vegetable|cooking) oil(?: for stir fry| for frying| for cooking)?$/.test(s))return single('04044');
 if(/^(?:creamy |cabbage )?(?:coleslaw|cole slaw|slaw)(?: with (?:creamy )?dressing| with mayonnaise)?$/.test(s)&&!/\b(?:without|no|hold the) (?:mayo(?:nnaise)?|dressing)\b/i.test(context))return single(2709815);
 if(/^(?:roasted|grilled|baked) (?:aubergines?|eggplants?)$/.test(s)&&!/\b(?:oil free|no oil|without oil)\b/i.test(context))return single(2709930);
 if(/^(?:stir fried|cooked|sauteed) kale(?: with carrots?)?$/.test(s))return /carrot/.test(s)?recipe('Cooked kale with carrots',[[2709603,76],[11125,24]]):single(2709603);
 if(/^(?:smoked|barbecue|bbq) (?:beef )?brisket(?: slices?| meat)?$/.test(s)){
  return recipe('Brisket, variable fat content',[[2705851,54],[23448,46]],{partial:true});
 }
 if(/^(?:american |classic |single |beef |smoked )*(?:bacon cheeseburger|cheeseburger with bacon|bacon cheese burger)$/.test(s)){
  return recipe('Beef, bun, cheese and bacon',[[23220,44],[18350,27],['01009',8],[2705889,6],[11529,10],[11252,5]]);
 }
 if(/^(?:avocado on (?:multigrain )?toast|avocado toast|smashed avocado on toast|avocado smash on toast)$/.test(s)){
   return recipe('Toast and mashed avocado',[[2707776,40],['09037',60]],{hydrated:true,openToast:true});
 }
 if(/^(?:saffron risotto|risotto alla milanese|risotto allo zafferano|risotto milanese|parmesan risotto)$/.test(s)){
   return recipe('Cooked risotto and cheese',[['ch14255',96],['01001',4]],{hydrated:true});
 }
 if(/^(?:braised |italian |milanese |veal )*(?:osso ?buco|ossobuco alla milanese|veal shank)(?: braised| milanese| veal shank)?$/.test(s)){
   return recipe('Braised veal and vegetables',[[17429,74],[11529,12],[11283,6],[11125,4],['04053',4]],{partial:true});
 }
 if(/^(?:fresh |green |mixed |tossed |leafy |side |house |simple )*salad(?: greens)? with (?:dressing|vinaigrette|oil and vinegar)$/.test(s)){
   return recipe('Garden salad with vinaigrette',[[2709822,76],['04135',24]],{partial:true});
 }
 if(/^(?:fruit |sweet |viennese |austrian )?(?:kaiserschmarrn?|schmarrn|shredded pancakes?)$/.test(s)){
   return recipe('Sweet egg pancake',[[2708304,66],['01132',16],['09298',7],['01001',5],[19335,6]],{partial:true});
 }
 if(/^(?:zwetschkenroster|zwetschgenroster|plum compote|stewed plums?)$/.test(s)){
   return recipe('Cooked plum and sugar',[[2709266,75],[19335,25]],{partial:true});
 }
 if(/^(?:grilled |soft |corn |crispy )?swordfish tacos?(?: with slaw)?$/.test(s)){
   return recipe('Swordfish taco',[[15111,44],[2707823,36],[11109,10],[11529,7],['04044',3]],{partial:true});
 }
 if(/^(?:tomato |cucumber |pickled )*(?:relish|atchara|atsara|papaya relish)(?: tomato cucumber relish)?$/.test(s)){
   if(!/atchara|atsara|tomato|cucumber/.test(s))return;
   return recipe('Sweet pickled vegetable base',[[2710080,55],[11205,25],[11529,20]],{partial:true});
 }
 if(/^(?:mixed |japanese )?(?:chashu|pork )?ramen toppings|^toppings chashu egg bamboo shoots corn$/.test(s)){
   if(!/chashu.*egg.*bamboo.*corn/.test(s))return;
   return recipe('Pork, egg, bamboo and corn',[[2705901,45],['01129',28],[2709847,12],[2709910,15]],{partial:true});
 }
 if(/^(?:japanese )?miso (?:ramen )?(?:soup|broth)$/.test(s)){
   return recipe('Broth and miso base',[[2707455,96],['04044',4]],{partial:true});
 }
 if(/^(?:pork |beef |vegetable )?sinigang (?:broth|soup)(?: with vegetables)?$/.test(s)){
   return recipe('Vegetable soup base',[[2710113,67],[11584,31],['04044',2]],{partial:true});
 }
 if(/^(?:pasta|noodle|seafood|fish|clam)? ?chowder\b/.test(s)&&/salmon/.test(s)&&/cod/.test(s)&&/haddock/.test(s)){
   return recipe('Cream chowder with mixed fish',[[15034,12],[2706286,10],[15269,12],[2705594,26],['06174',20],[11365,16],['01001',4]],{hydrated:true,chowder:true});
 }
 if(/^(?:oatmeal and apple porridge|porridge with apples?|oatmeal with apples?|apple oatmeal|apple porridge)$/.test(s)){
   return recipe('Cooked oats with apple',[[2708381,75],['09003',25]]);
 }
 if(/^(?:grilled |baked |roasted )?chicken breast with teriyaki sauce$/.test(s))return recipe('Chicken breast in teriyaki sauce',[['05064',80],['06112',20]],{partial:true});
 if(/^(?:stir fried beef with onions?|beef stir fry with onions?)$/.test(s))return recipe('Stir-fried beef and onion',[['uk18053',79],[11283,21]]);
 if(/^(?:brown |white )?rice and corn salad(?: mix)?$/.test(s))return recipe('Rice and sweet corn',[[s.includes('brown')?2710789:2710788,70],[2709910,30]],{partial:true});
 if(/^(?:green beans?|haricots verts?) (?:sauteed|stir fried|with oil)$|^(?:sauteed|stir fried) (?:green beans?|haricots verts?)$/.test(s)){
   return recipe('Pan-cooked green beans',[[11053,96],['04044',4]]);
 }
 if(/^(?:chicken (?:and |with )?broccoli (?:pasta|noodles?)|(?:pasta|noodles?) with chicken and broccoli)(?: with (?:sesame |soy |stir fry )?sauce)?$/.test(s)){
   return recipe('Chicken, broccoli and noodles',[[2708357,51],['05064',21],[2709645,19],['uk17629',6],[/sesame/.test(s)?2710190:'04044',3]],{partial:true});
 }
 if(/^(?:mixed |cooked )?(?:chicken|beef|pork) stir fry(?: with (?:mixed )?(?:veggies|vegetables|peppers)(?: and sauce)?)?$/.test(s)){
   const meat=/chicken/.test(s)?'05064':/pork/.test(s)?2705873:2705824;
   return recipe('Stir-fried meat and vegetables',[[meat,34],[11584,41],['uk17629',21],['04044',4]],{partial:true});
 }
 if(/^(?:sauteed |stir fried |pan fried |lightly fried )+(?:eggplant|aubergine|zucchini|courgette|cauliflower|broccoli|brussels? sprouts?)(?: in oil)?$/.test(s)){
   const vegetable=/cauliflower/.test(s)?2710801:/broccoli/.test(s)?2709645:/brussel/.test(s)?2709881:/zucchini|courgette/.test(s)?11478:2709929;
   const fat=/eggplant|aubergine/.test(s)?7:4;
   return recipe('Pan-cooked vegetables',[[vegetable,100-fat],['04044',fat]]);
 }
 if(/^(?:mixed |classic |side |romaine |chicken |grilled chicken )*caesar salad(?: with (?:dressing(?: and (?:parmesan|cheese))?|chicken|grilled chicken))?$/.test(s)){
   const meat=/chicken/.test(s),dress=!/\b(?:no|without|skipped|left out) (?:the )?(?:caesar )?dressing\b/i.test(context);
   if(!meat&&dress&&/and (?:parmesan|cheese)$/.test(s))return recipe('Romaine salad, dressing and parmesan',[[2709591,70],[43015,24],['01033',6]],{partial:true});
   return recipe('Romaine Caesar salad'+(meat?' with chicken':''),[[2709591,100-(meat?34:0)-(dress?16:0)],...(dress?[[43015,16]]:[]),...(meat?[['05064',34]]:[])]);
 }
 if(/^(?:fish tacos?(?: with )?(?:corn tortillas?)?(?: and slaw| with slaw| and cabbage)?|tacos? (?:de pescado|with fish))$/.test(s)){
   if(!/corn|slaw|cabbage/.test(s))return single(2708529);
   const slaw=/slaw/.test(s);
   return recipe('Corn tortillas, fish and slaw',[[2707823,32],[2710783,40],[slaw?2709815:11109,24],['04044',4]],{partial:true});
 }
 if(/^(?:chicken salad (?:sandwich )?wrap|wrap with chicken salad)$/.test(s))return recipe('Chicken salad wrap',[[2706992,100]],{wrap:true});
 if(/^(?:turkey |chicken |grilled chicken |crispy chicken |fried chicken )?caesar (?:salad )?wrap$/.test(s)){
   if(!/chicken/.test(s))return;
   const fried=/crispy|fried/.test(s);
   return recipe('Chicken Caesar wrap',[[2707824,29],[fried?2706089:'05064',35],[2709591,25],[43015,11]],{partial:true});
 }
 if(/^(?:warm |cooked |hot |plain )*(?:oatmeal|oat porridge|porridge)(?: with (?:mixed |fresh )?(?:berries|fruit|banana|bananas|strawberries))$/.test(s)){
   const milk=/\b(?:whole|cow s|skim|dairy) milk\b/.test(clean(context));
   const fruit=/banana/.test(s)?'09040':/strawberr/.test(s)?'09316':'uk14333';
   return recipe('Cooked oats and fruit',[[milk?2708383:2708381,77],[fruit,23]],{partial:true,oats:!milk&&fruit});
 }
 if(/(?:\bnegiyaki\b|ねぎ焼|ネギ焼)/iu.test(s)&&!/(?:pork|seafood|squid|shrimp|cheese|mixed|豚|海鮮)/iu.test(s)){
   // No verified tendon composition or sauce quantity. Deliberately cover
   // only a cooked savoury batter and scallions, leaving the filling out.
   return recipe('Scallion pancake base only',[[20481,28],['01123',16],[11291,26],[14411,27],['04044',3]],{partial:true});
 }
 if(/^(?:saltati |sauteed |fried |pan fried |fresh |cooked |wilted )*(?:spinaci|spinach)(?: saltati| sauteed| cooked| with oil| in olive oil| spinach)*$/.test(s)&&oil.test(s))return single(2709618);
 if(/^(?:sauteed |fried |stir fried |caramelized )*(?:leeks?|beets?|beetroot|asparagus|onions?|red bell peppers?)(?: fried| sauteed| with oil| in oil)*$/.test(s)&&oil.test(s)){
   const id=/leek/.test(s)?11247:/asparagus/.test(s)?11012:/onion/.test(s)?11283:/pepper/.test(s)?11823:11081;
   const fat=/\bfried\b/.test(s)&&!/\bstir fried\b/.test(s)?10:5;
   return recipe('Cooked vegetable with oil',[[id,100-fat],['04044',fat]]);
 }
 if(/^(?:mushroom(?:s)? carnitas|carnitas de hongos|mushroom(?:s)? confit|confit mushrooms?|mushrooms? fried in oil)(?: confit)?$/.test(s)){
   return recipe('Mushrooms with cooking oil',[[2710797,85],['04044',15]],{partial:true});
 }
 if(/^(?:traditional |classic |roman |fresh |italian |rigatoni |bucatini |penne |pasta |spaghetti |alla )*carbonara(?: pasta| sauce and pasta)?$/.test(s)&&!/\b(?:vegan|vegetarian|without|no eggs?|senza|hold the)\b/.test(clean(context))){
   return recipe('Cooked pasta, egg, cured pork and hard cheese',[[2708357,62],['01123',18],[10862,10],['01033',10]],{hydrated:true});
 }
 if(/^(?:garlic )?yog(?:h)?urt (?:and )?mayo(?:nnaise)?(?: sauce| dressing| dip)?$/.test(s)){
   return recipe('Plain yogurt and mayonnaise',[['01116',55],['04025',45]]);
 }
 if(/^(?:cooked |mixed |grilled |roasted )*(?:vegetables?|veggies)(?: mixed| cooked| grilled| roasted)*$/.test(s)&&!/\b(?:raw|dried|pickled|fried|soup|stew|pureed|mashed|leafy|greens)\b/.test(s))return;
 if(/\b(?:yakisoba|yaki soba)\b|焼きそば|焼そば/.test(s)&&!/\b(?:sandwich|pan|bread|dog|bun|dry|soup|udon|ramen|cup|omusoba)\b|パン/.test(s)){
   const meat=/pork|豚/.test(s)?2705873:/chicken|鶏/.test(s)?'05064':/beef|牛/.test(s)?2705824:null;
   return recipe('Stir-fried noodles and vegetables',[['jp01049',meat?63:75],[11110,12],[11283,5],['04044',3],['06112',5],...(meat?[[meat,12]]:[])]);
 }
 if(/\b(?:tortellini|tortelloni|fiocchetti|ravioli|agnolotti|cappelletti|stuffed pasta|filled pasta|mezzelune|fagottini)\b/.test(s)&&
    !/\b(?:beef|meat|veal|chicken|pork|fish|salmon|prosciutto|lobster|mushroom|tomato)\b/.test(s)&&
    /\b(?:formaggio|cheese|ricotta|taleggio|gorgonzola|cheddar|mozzarella|parmesan)\b/.test(s)){
   const fruit=/\b(?:pear|pears|pera|pere)\b/.test(s),greens=/\b(?:asparagus|asparagi|spinaci|spinach)\b/.test(s);
   const sauce=/\b(?:sauce|salsa|crema|creamy|cream|butter)\b/.test(s);
   const base=/ravioli/.test(s)?2708767:2708792;
   return recipe('Filled pasta and named accompaniments',[[base,100-(fruit?10:0)-(greens?8:0)-(sauce?18:0)],
     ...(fruit?[['09252',10]]:[]),...(greens?[[/spinac/.test(s)?2709615:11012,8]]:[]),...(sauce?[[2705808,18]]:[])],{hydrated:true});
 }
 if(/\b(?:chicken paprikash|paprika chicken stew|chicken in paprika sauce|paprikas csirke|csirkepaprikas)\b/.test(s)&&!/\b(?:rice|noodles?|pasta|dumplings?|nokedli)\b/.test(s)){
   return recipe('Stewed chicken in paprika cream sauce',[['05014',52],['01056',15],[11283,10],[11529,17],['02028',1],['04044',3],[20081,2]],{hydrated:true});
 }
 if(/^(?:chickpeas?|garbanzo bean|ceci) salad(?: with (?:tomatoes?|onions?|red onions?|cucumbers?|and|olive oil|dressing)(?: (?:and|red onions?|onions?|tomatoes?|cucumbers?|olive oil|dressing))*)?$/.test(s)){
   const parts=[[2707416,82]];
   if(/tomato/.test(s))parts.push([11529,8]);
   if(/onion/.test(s))parts.push([11282,6]);
   if(/cucumber/.test(s))parts.push([11205,8]);
   if(!/no dressing|no oil/i.test(context))parts.push(['04053',4]);
   return recipe('Chickpeas and salad ingredients',parts);
 }
 if(/^(?:sizzling |filipino |pork )*sisig(?: pork| no mayo| without mayo| no mayonnaise| without mayonnaise)?$/.test(s)){
   // Head cuts, seasoning and liver vary widely. Only use pork and onion
   // as generic proxies. Never infer a liver dose or a fixed salt value.
   return recipe('Pork and onion base only',[[2705901,55],[2705873,30],[11282,15]],{partial:true});
 }
 for(const [pattern,code] of singleFoods)if(pattern.test(s)){
   if(code===2706179&&/imitation|veggie|turkey|soy|chicken|vegan/.test(s))return;
   if(code==='01140'&&/duck|egg white|yolk/.test(s))return;
   if(code===20137&&!roast.test(s))return;
   if(code===2709402&&!/roast|grenaille/.test(s))return;
   if(code===11823&&!roast.test(s))return;
   if(code===11012&&!roast.test(s))return;
   if(code===2709615&&!roast.test(s))return;
   if(code===2706140&&/conf(it)?|skin on/.test(s))return;
   if(code===2709910&&/butter/.test(s))return;
   return single(code);
 }
}
export async function compositionFor(plan){
 if(!plan?.parts)return;
 const rows=await Promise.all(plan.parts.map(async([k,g])=>({x:await record(k),g})));
 if(!rows.length||rows.some(({x,g})=>!x?.values||!(g>0)))return;
 const total=rows.reduce((z,r)=>z+r.g,0);
 const values={},partial=[];
 for(const key of new Set(rows.flatMap(({x})=>Object.keys(x.values)))){
   if(['added','folic','retinol','na','trans'].includes(key))continue;
   const used=rows.filter(({x})=>Number.isFinite(x.values[key])&&!x.upperBounds?.includes(key)&&!x.unquantified?.includes(key)&&!x.traces?.includes(key));
   if(!used.length)continue;
   const mass=used.reduce((z,r)=>z+r.g,0);
   if(mass<total&&(!micro.includes(key)||mass<total*.78))continue;
   const amount=used.reduce((z,{x,g})=>z+g*(key==='b3'?niacinFor(x):x.values[key]),0)/total;
   if(amount===0&&mass<total)continue;
   if(mass<total||plan.partial)partial.push(key);
   values[key]=amount;
 }
 if(!macros.every(k=>Number.isFinite(values[k]))||badPanel(values))return;
 if(countMicro({values})<6&&rows[0].g===total&&!['04044','04053','04058','2710190'].includes(String(plan.parts[0][0])))return;
 const one=rows.length===1?rows[0].x:null;
 const source=one?.source||rows.map(({x,g})=>Math.round(100*g/total)+'% '+x.name+' ('+x.code+')').join(' · ');
 return {name:plan.name||one.name,code:one?.code,source,url:one?.url||usda,partial,values};
}
// An explicit, coherent filling list is better evidence than a commercial
// sandwich average. Require both a named wrap and supporting ingredients.
// Use only this component's description, never another meal's ingredient list.
function componentPlan(item,description,assumption){
 const name=clean(item.name),s=clean([description,item.note,assumption].filter(Boolean).join(' '));
 if(!s||/\b(?:no|none|without|instead|skip|less|exclude|omit|extra|double|triple|minus|allergy|gluten free|meatless|meat substitute|vegan|dairy free|reduced fat cheese|sugar free)\b/i.test(s)||refuse.test(name))return;
 if(/^(?:(?:grilled|roast|roasted|baked) )?(?:chicken|turkey)(?: salad| breast)? (?:sandwich )?wrap$/.test(name)&&
    /\b(?:flour tortilla|wheat tortilla)\b/.test(s)&&!/\b(?:fried|crispy|battered|breaded|bacon|ham|sausage|pork|tofu|beef|salmon|steak)\b/.test(s)){
    const parts=[[2707824,30],[name.includes('chicken')?'05064':'05220',32]];
    for(const [pattern,code,share] of [
      [/\b(?:lettuce|romaine)\b/,11251,9],[/\bcucumber\b/,11205,9],[/\bcorn\b/,2709910,10],
      [/\btomato(?:es)?\b/,11529,9],[/\bspinach\b/,11457,7],[/\bavocado\b/,'09037',12],
      [/\bcheddar\b/,'01009',9],[/\b(?:mayo|mayonnaise)\b/,/\blight (?:mayo|mayonnaise)\b/.test(s)?2710220:'04025',7]
    ])if(pattern.test(s))parts.push([code,share]);
    if(parts.length>=5&&parts.length<=8)return recipe('Tortilla, poultry and described fillings',parts,{hydrated:true,filled:true});
 }
}
// Sparse, named restaurant components. These references supply only a
// partial micronutrient estimate. They cannot fix a serving size, select a
// database identity for the whole meal or change its energy or macros.
// A mixed dish can contribute an identifiable ingredient without guessing
// quantities of its sauce, accompaniments, fat for frying or fortification.
const meatFields='b1 b2 b3 b5 b6 b12 choline mg potassium p fe zn se'.split(' ');
const stapleFields='mg potassium p zn mn cu'.split(' ');
const vegetableFields='b1 b2 b5 b6 b9 c k choline ca mg potassium p fe zn mn cu'.split(' ');
const componentRules=[
  // The table rows below describe cooked, edible food. A protein anchor
  // restricts estimates for added sauces to the meat or fish contribution.
  [/^(?:sizzling |grilled |baked |broiled |cooked |pan seared |boneless )+(?:bangus|milkfish)(?: milkfish| bangus| fillets?)?$/,15202,'Cooked milkfish only','protein',meatFields],
  [/^(?:cooked ham|ham cooked|sliced cooked ham|cooked sliced ham|jambon cuit|prosciutto cotto)$/,2705878,'Cooked ham','protein',meatFields],
  [/^(?:beef )?rump steak (?:grilled|cooked|pan fried|seared)$/,23465,'Cooked rump centre proxy','protein',meatFields],
  [/^(?:fresh |cooked |grilled )?(?:sausage )?(?:linguica|salsicha fresca)(?: salsicha fresca)?$/,2706190,'Fresh sausage proxy, meat type uncertain','protein',meatFields],
  [/^(?:spicy |smoked |cured )?(?:sausage )?chourico(?: sausage)?$/,2706179,'Chorizo proxy, curing uncertain','protein',meatFields],
  [/^(?:beef barbacoa|barbacoa beef|barbacoa de res)(?: (?:meat|filling)(?: only)?(?: \d+ tacos?)?)?$/,2705848,'Slow-cooked beef only, cut unknown','protein',meatFields],
  [/^(?:pork (?:loin )?tonkatsu|tonkatsu pork loin(?: cutlet)?|pork loin katsu|ロースかつ|ロースカツ|豚ロースかつ)$/, 'jp11276','Pork loin tonkatsu, coating varies','protein',meatFields],
  [/^(?:duck ragu|ragu (?:di |d )?anatra)(?: sauce)?$/,2706138,'Cooked duck meat only','protein',meatFields],
  [/^(?:mutton curry|curried mutton|lamb curry|curried lamb)(?: meat and sauce only)?$/,2706413,'Lamb or mutton with gravy proxy','protein',meatFields],
  [/^(?:fresh )?(?:green |garden )?peas (?:boiled|steamed)$|^(?:boiled|steamed) (?:garden |green )peas$/,11305,'Cooked green peas','carbs',vegetableFields],
  [/^(?:(?:mashed|boiled|cooked) (?:swede|rutabaga|neeps)(?: neeps)?|neeps mashed|swede mash)$/,2709980,'Cooked swede, additions unknown','carbs',vegetableFields],
  [/^(?:pinto beans? (?:borracho|borrachos|in beer)|borracho pinto beans?|frijoles pintos borrachos)$/,16043,'Cooked pinto beans only','protein',stapleFields],
  [/^(?:hiroshima |hiroshima style )?okonomiyaki(?: special)?(?: soba)?(?: nikutama)?$/, 'jp18053','Okonomiyaki average, topping and noodle ratios unknown','protein',stapleFields],
  // Buckwheat flour is dry, so limit this to its mineral contribution.
  // The flour-equivalent share has to agree with BOTH starch and protein.
  [/^(?:buckwheat (?:galette|crepe)(?: crepe)?|galette (?:de |au )?sarrasin|galette de ble noir)$/,20011,'Buckwheat flour minerals only','flour',stapleFields],
  [/^(?:bucatini|spaghetti|pasta|linguine|trenette|penne) (?:con le sarde|with sardines|with sardines and fennel)$/,2708357,'Cooked pasta minerals only, fish portion unknown','pasta',stapleFields],
  [/^(?:trenette|linguine|pasta|trofie)(?: avvantaggiate)?(?: pasta)? (?:with pesto potatoes and green beans|al pesto patate e fagiolini)$/,2708357,'Cooked pasta minerals only, pesto and sides unknown','pasta',stapleFields],
];
async function componentMicros(item,context){
 const name=clean(item.name);
 // In French orders “sans supplément” means without extras. Only cooked,
 // unseasoned peas can safely ignore a vegan qualifier on the entire meal.
 let scope=clean([context,item.note].join(' ')).replace(/\bsans supplements?\b/g,' ');
 if(/\bpeas\b/.test(name))scope=scope.replace(/\b(?:vegan|vegetarian|plant based)\b/g,' ');
 if(name.length>180||refuse.test(name)||refuse.test(scope)||
    /\b(?:uncertain|raw|substitution|either|or|without|not sure|impossible to identify)\b/.test(scope)||
    /\b(?:replaced|raw|uncooked|tartare|deli substitute|imitation)\b/.test(name))return item;
 let rule=componentRules.find(([pattern])=>pattern.test(name));
 // Generic pork and onion, excluding any assumed offal, mayonnaise or liver.
 const sisig=/^(?:(?:pork |sizzling )+sisig filling|sisig filling pork(?: onion(?: chili)?)?|pork sisig meat)(?: only)?$/.test(name);
 if(!rule&&!sisig)return item;
 if(/\b(?:ham|sisig|pork|tonkatsu|chourico|linguica)\b|ロースかつ|ロースカツ/.test(name)&&
    /\b(?:pork free|no pork|without pork|turkey ham|pork substitute|tofu sisig|fish sisig|chicken sisig|halal|kosher)\b|豚肉不使用/.test(scope))return item;
 if(/\b(?:steak|barbacoa)\b/.test(name)&&/\b(?:no beef|without beef|pork barbacoa|lamb barbacoa|goat barbacoa|tuna steak|lamb steak)\b/.test(scope))return item;
 if(sisig)rule=[null,null,'Pork and onion base only','protein',meatFields.filter(k=>k!=='b12')];
 const [,id,label,anchor,fields]=rule;
 const plan=sisig?cookPlan('pork sisig'):single(id);
 const ref=await compositionFor(plan);
 if(!ref)return item;
 const a=item.values,b=ref.values;
 const protein=b.protein>0?a.protein/b.protein:NaN;
 const carbs=b.carbs>0?a.carbs/b.carbs:NaN;
 let fraction;
 if(anchor==='flour'){
   if(carbs<.18||carbs>.55||protein<carbs*.7||protein>carbs*1.45||a.fat>10)return item;
   fraction=Math.min(carbs,protein);
 }else if(anchor==='pasta'){
   // There is no unique way to split total carbohydrate between pasta and
   // potatoes. Only use a pasta proxy for a predominantly starchy dish.
   if(carbs<.75||carbs>1.28||protein<.70||protein>1.8||a.fat>14)return item;
   fraction=Math.min(carbs,protein,1-Math.max(0,a.fat-b.fat)/100);
 }else{
   const energy=a.kcal/b.kcal;
   fraction=anchor==='protein'?protein:carbs;
   if(fraction<.50||fraction>1.40||energy<.59||energy>1.50||
      Math.abs(a.fat-b.fat)>Math.max(10,b.fat*.5)||
      Math.abs(a.carbs-b.carbs)>Math.max(8,b.carbs*.55)||
      Math.abs(a.protein-b.protein)>Math.max(3,b.protein*.5))return item;
   fraction=Math.min(fraction,1);
 }
 if(!Number.isFinite(fraction)||!(fraction>0))return item;
 const values=Object.fromEntries(fields.filter(k=>Number.isFinite(b[k])&&b[k]>0).map(k=>[k,b[k]*fraction]));
 const out=fill(item,{...ref,values,name:label});
 if(!out.match)return item;
 out.match.method='Partial ingredient estimate';
 out.match.partial=[...out.match.keys];
 if(out.match.keys.includes('b3'))out.match.niacinEquivalent=true;
 out.match.source=ref.source+' · '+label+' · '+(anchor==='flour'?'flour':anchor==='pasta'?'pasta':anchor)+' proxy';
 out.estimated=[...new Set([...(Array.isArray(item.estimated)?item.estimated:[]),...out.match.keys])];
 return out;
}
// For unresolved plain roasts only. Unknown skin consumption is not an
// invitation to assign the skin-on profile or alter a portion or macro.
// Keep only nutrients that agree across both USDA SR preparations.
async function roastMicros(item,context,assumption){
 const name=clean(item.name);
 const bird=name.match(/^(?:plain |homemade )?(?:skinless )?(?:oven )?(?:roast|roasted|baked) (?:skinless )?(chicken|turkey)(?: meat only| with skin| skin on| skinless)?$/);
 if(!bird||item.providerEstimate!==true||!Number.isFinite(item.grams)||item.grams>20000||
    item.modified||item.portionConflict||item.productCheck||item.noEstimate||item.basisReviewed||
    item.estimated!=null&&!Array.isArray(item.estimated)||item.label||item.ml!=null||item.servings!=null||
    item.low!=null&&(!Number.isFinite(item.low)||item.low<=0||item.low>item.grams)||
    item.high!=null&&(!Number.isFinite(item.high)||item.high<item.grams||item.high>20000)||
    item.confirmed||item.unconfirmed||item.brand||item.url||item.product||item.ingredients||
    item.verifiedColumn||item.reference&&item.reference!=='estimate'||item.source&&!/^AI estimate(?: · recipe and portion)?$/i.test(item.source)||
    protectedKeys.some(k=>item[k]&&Object.keys(item[k]).length))return item;
 // Unknown words may be brands, sauces, substitutes or another preparation.
 const text=[context,assumption,item.note,item.portion].filter(Boolean).join(' ').normalize('NFKC');
 if(text.length>2000||/[?+%×⁄/®™]/u.test(text+' '+item.name))return item;
 const grams=/(\d+(?:[.,]\d+)?)\s*g(?:rams?)?\b/gi;
 for(const [,g] of text.matchAll(grams))if(Math.abs(Number(g.replace(',','.'))-item.grams)>.5)return item;
 const details=clean(text.replace(grams,' '));
 if(details.includes(bird[1]==='chicken'?'turkey':'chicken'))return item;
 if(details&&!details.split(' ').every(w=>/^(?:i|had|ate|a|the|of|and|with|for|lunch|dinner|meal|plate|photo|plain|homemade|oven|roast|roasted|baked|chicken|turkey|meat|edible|cooked|weight|estimated|approx|about|portion|serving|pieces?|small|medium|large|one|1|white|brown|rice|steamed|vegetables)$/.test(w)))return item;
 const {carbs,protein,fat,kcal}=item.values;
 if(carbs>1||protein<20||protein>36||fat>19||kcal<125||kcal>290||
    Math.abs(4*(carbs+protein)+9*fat-kcal)>.14*kcal)return item;
 const codes=bird[1]==='chicken'?['05009','05013']:['05166','05168'];
 const lean=/skinless|meat only/.test(name),skin=/with skin|skin on/.test(name);
 if(lean&&skin)return item;
 const ids=lean?[codes[1]]:skin?[codes[0]]:codes;
 const refs=await Promise.all(ids.map(id=>compositionFor(single(id))));
 if(refs.some(x=>!x)||!refs.some(({values:v})=>Math.abs(v.kcal-kcal)<=45&&
    Math.abs(v.protein-protein)<=7&&Math.abs(v.fat-fat)<=5))return item;
 const values={};
 for(const key of micro){
   if(['na','d','b7','cr','mo'].includes(key)||key==='a'&&item.values.retinol!=null)continue;
   const data=refs.map(r=>r.values[key]);
   if(data.every(n=>Number.isFinite(n)&&n>0)&&Math.max(...data)<=1.3*Math.min(...data))
     values[key]=data.reduce((a,b)=>a+b,0)/data.length;
 }
 const out=fill(item,{values,name:'Roasted '+bird[1]+(lean?', meat only':skin?', with skin':', skin unknown'),
   source:'USDA SR · '+ids.join(' / '),url:usda});
 if(!out.match)return item;
 out.match.method='Food-table estimate';
 out.match.partial=ids.length>1?[...out.match.keys]:[];
 if(out.match.keys.includes('b3'))out.match.niacinEquivalent=true;
 out.estimated=[...new Set([...(item.estimated||[]),...out.match.keys])];
 return out;
}
export async function cookedProfile(item,context='',assumption=''){
 if(!item?.providerEstimate||item.match||item.code||measured(item)||!item.values||!(item.grams>0)||!item.name||
   !macros.every(k=>Number.isFinite(item.values[k])&&item.values[k]>=0)||badPanel(item.values))return item;
 const plan=componentPlan(item,context,assumption)||cookPlan(item.name,context);
 if(!plan){
   const roast=await roastMicros(item,context,assumption);
   return roast!==item?roast:componentMicros(item,context);
 }
 if(plan.oats&&item.values.kcal>107&&item.values.kcal<=171&&item.values.protein>=3.4&&item.values.carbs>=16){
   // Oatmeal water content varies. Infer a plausible concentration from
   // the provider's energy density, never from a dry serving assumption.
   const oatWeight=Math.max(19,Math.min(39,Math.round((item.values.kcal-12)/3.79)));
   plan.parts=[['08120',oatWeight],[plan.oats,20],[14411,80-oatWeight]];
   plan.name='Oats, water and fruit';
 }
 const profile=await compositionFor(plan);
 if(!profile)return item;
 const observed=item.values,model=profile.values;
 // A per-100 g field sometimes contains the totals for this portion.
 // Test the same factor on energy AND the substantial macronutrients.
 // Reject arbitrary rescaling of ambiguous restaurant recipes.
 const scale=item.grams/100;
 const major=macros.slice(1).filter(k=>model[k]>=2.2);
 const columnShift=(scale<=.61||scale>=1.63)&&scale>=.17&&scale<=6&&model.kcal>=70&&
   observed.kcal>=22&&Math.abs(observed.kcal/model.kcal-1)>.38&&
   Math.abs(observed.kcal/scale/model.kcal-1)<=.22&&major.length>=1&&
   major.every(k=>Math.abs(observed[k]/scale-model[k])<=Math.max(1.7,model[k]*.38))&&
   macros.slice(1).every(k=>Math.abs(observed[k]/scale-model[k])<=Math.max(3.5,model[k]*.44));
 const energy=observed.kcal/model.kcal;
 const solids=observed.protein+observed.fat+observed.carbs;
 // A cooked pasta cannot have nearly 100 g of dry solids per 100 g.
 // Only remove a provider basis error for a clearly identified wet dish,
 // never alter user numbers or a package panel.
 const fixBasis=columnShift||plan.warmSauce&&energy>1.78&&observed.protein>model.protein*1.6&&observed.carbs>model.carbs*1.6||
   plan.chowder&&model.water>68&&solids>40&&energy>2.1||
   plan.openToast&&model.water>49&&energy>1.76&&solids>=61||
   plan.filled&&model.water>=45&&item.grams>=150&&energy>1.73&&solids>58&&
   Math.abs(energy-item.grams/100)<.36&&observed.protein/model.protein>1.4&&observed.carbs/model.carbs>1.4||
   plan.hydrated&&!plan.partial&&model.water>42&&
   ((energy>1.88&&solids>73)||(energy>1.48&&observed.carbs>40&&observed.carbs>1.65*model.carbs&&solids>=67)) ||
   profile.code==='fdc2709910'&&/\bcorn on the cob\b/i.test(item.name)&&energy<.57&&observed.carbs<11||
   /^fdc270(?:58[2-8]\d|61[34]\d)$/.test(profile.code||'')&&observed.protein>43&&observed.protein>model.protein*1.6&&energy>1.5;
 const close=macros.every(k=>Math.abs(observed[k]-model[k])<=Math.max(k==='kcal'?30:4.5,Math.max(observed[k],model[k])*(k==='kcal'?.36:.48)));
 const compatiblePartial=plan.partial&&energy>=.65&&energy<=1.46&&Math.abs(observed.protein-model.protein)<8;
 const partialWrap=plan.wrap&&energy>=.76&&energy<=1.33&&Math.abs(observed.protein-model.protein)<8&&
   Math.abs(observed.fat-model.fat)<5&&observed.carbs>9&&observed.carbs<=36;
 if(!fixBasis&&!close&&!compatiblePartial&&!partialWrap)return item;
 if(partialWrap&&!close){plan.partial=true;profile.partial=Object.keys(model)}
 const referenceValues=Object.fromEntries(Object.entries(model).filter(([k,v])=>publicFields.has(k)&&v>0&&
  !['na','d','b7','cr','mo'].includes(k)&&!(plan.partial&&['a','e','k','b9','b12','cu','trp','his','val','ile','met','lys','thr','leu','phe'].includes(k))));
 const base=fixBasis?{...item,values:{...observed,...Object.fromEntries(macros.map(k=>[k,columnShift?observed[k]/scale:model[k]]))},basisReviewed:true,
   source:'Estimate · cooked recipe',note:[item.note,'Cooked ingredient estimate'].filter(Boolean).join(' · ')}:item;
 if(fixBasis&&badPanel(base.values))return item;
 const out=fill(base,{...profile,values:referenceValues});
 if(!out.match)return item;
 out.match.method=plan.recipe?'Recipe estimate':'Food-table estimate';
 out.match.partial=profile.partial.filter(k=>out.match.keys.includes(k));
 if(out.match.keys.includes('b3'))out.match.niacinEquivalent=true;
 out.estimated=Object.keys(out.values);
 return out;
}

// Last resort after direct evidence and whole-recipe matching. Compare the
// shared micronutrients of plausible food records, never assign a nutrient
// profile to an unidentified "protein", sauce or blend.
export async function sharedProfile(item,context=''){
 if(!item?.providerEstimate||item.match||item.code||item.unconfirmed||item.confirmed||measured(item)||
    !item.name||!(item.grams>0)||!item.values||!macros.every(k=>Number.isFinite(item.values[k])&&item.values[k]>=0)||
    badPanel(item.values)||refuse.test(clean(context+' '+item.name+' '+item.note))||
    /\b(?:allerg\w*|fake|imitation|analogue|alternative|mock|raw|artificial|unidentified|replacement|swap|substitute|except|without)\b|抜き|不明|代替|senza/iu.test(context+' '+item.name+' '+(item.note||'')))return item;
 const name=clean(item.name);
 const salad=/^(?:(?:mixed|side|small|fresh|green|garden|simple|leafy|tossed|raw|vegetable|vegetables|salad|lettuce|leaves|leaf|greens|veggies|with|and|light|oil|vinaigrette|dressing|dressed|assorted) ){0,10}(?:salad|greens|lettuce|leaves|vegetables|veggies|dressing|vinaigrette|oil)$/.test(name)&&/\b(?:lettuce|greens|leafy|green salad|garden salad|vegetable salad|salad greens)\b/.test(name)||
   /^(?:insalata (?:verde|mista)|グリーンサラダ|野菜サラダ)$/.test(name);
 const meat=name.match(/^(?:(?:cooked|glazed|roasted|grilled|sliced|diced|seared|braised) )*(chicken|beef|pork|turkey) (?:or) (chicken|beef|pork|turkey)(?: pieces| meat)?$/);
 if(!salad&&(!meat||meat[1]===meat[2]))return item;
 const {protein,fat,carbs,kcal}=item.values;
 if(salad?(kcal<12||kcal>170||protein<.5||protein>3.5||fat>14||carbs<1.7||carbs>10):
    (kcal<100||kcal>330||protein<14||protein>37||fat>23||carbs>14))return item;
 const codes={chicken:2705931,pork:2705862,beef:2705822,turkey:'05220'};
 const ids=salad?[2709792,2709822,2709823]:[codes[meat[1]],codes[meat[2]]];
 const refs=await Promise.all(ids.map(k=>compositionFor(single(k))));
 if(refs.some(x=>!x))return item;
 const anchor=salad?'carbs':'protein';
 const share=Math.min(1,...refs.map(r=>item.values[anchor]/r.values[anchor]),1-Math.max(0,fat-Math.min(...refs.map(r=>r.values.fat)))/100);
 if(!(share>=.4))return item;
 const values={};
 for(const k of micro){
   if(['na','d','b3','iodine','cr','mo','b7','retinol'].includes(k))continue;
   const observed=refs.map(x=>x.values[k]);
   if(!observed.every(v=>Number.isFinite(v)&&v>0)||Math.max(...observed)>2*Math.min(...observed))continue;
   values[k]=Math.min(...observed)*share;
 }
 if(!Object.keys(values).length)return item;
 const label=salad?'Leafy vegetables only':'Common nutrients of possible meats';
 const out=fill(item,{name:label,values,source:'USDA · '+ids.join(' / ')+' · '+label,url:usda});
 if(!out.match)return item;
 out.match.method='Partial food-group estimate';
 out.match.partial=[...out.match.keys];
 out.estimated=[...new Set([...(item.estimated||[]),...out.match.keys])];
 return out;
}

