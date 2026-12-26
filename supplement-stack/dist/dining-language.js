import {knownCafeName} from './cafe-question.js?v=20n';
import {lookupVenue} from './venue-directory.js?v=18c';
// Request only a short business, locality and dish name. Never send a
// caption, diary, list of foods eaten, device prompt or picture to search.
// A local-only request takes precedence over free-text search and photo inference.
export const localOnly=text=>typeof text==='string'&&/(?:\b(?:do not|don['’]?t|never|no|without|avoid|skip|disable) (?:any |an? |the )?(?:(?:web|internet|online|external|remote|public|network) )?(?:search(?:es|ing)?|brows(?:e|ing)|look ?ups?|look(?:ing)? (?:it |this )?up|web|internet|online|cloud|sharing|send(?:ing)?|upload(?:ing)?|ai|go online)\b|\b(?:offline only|only offline|local only|on[- ]device only|stay offline|keep (?:it |this )?(?:local|offline)|non cercare|senza (?:cercare|internet|ricerca|rete)|solo offline|no busques|sin buscar|ne cherche pas)\b|検索(?:しない|なし|不要|禁止|せず)|オフライン(?:で|のみ)|ネットを使わず)/iu.test(text.normalize('NFKC'));
const privateWords=/https?:|www[.]|[\r\n@<>{}=[\]|\\]|(?:\d[ .()-]*){7}|(?:\d\d?:\d\d)|\b(?:please (?:ignore|obey)|ignore|prompt|instruction|secret|password|auth|token|login|system|api|medicine|allerg\w*|diagnos\w*|medical|medication|insulin|diabet\w*|condition|address|phone|email|my home|home address|hotel room|appointment|passport|patient|prescription|account|diagnosi|farmaco|allerg\w*|malattia|medicina|médicament|allergie)\b|診断|アレルギー|薬|電話|氏名|病歴|住所|パスワード/iu;
const privatePhrase=/\b(?:I|my|we|our|me|he|she|you|your|they|ate|drank|eaten|ordered|bought|consumed|went|purchased|shared|think|today|yesterday|yesterday's|tomorrow|met|lunch at|dinner at|during|arrived|mi|sono|abbiamo|ho|fui|estuve|comí)\b|食べた|行って|食べま|注文しました|飲みま/iu;
const vague=/^(?:a |the |this |an |that )?(?:restaurant|place|bar|kitchen|café|cafe|deli|spot|store|local|stall|market|diner|menu|counter|pub|shop|takeaway|unknown|home|school|university|my (?:house|friend|mum|mom)|this|here|a restaurant|there|ホテル|お店|レストラン|カフェ|家|自宅|うち|店|学校)$/iu;
const clean=s=>String(s||'').normalize('NFKC').replace(/[“”„«»「」『』"]/gu,' ').replace(/[‘’ʻ]/g,"'").replace(/\s+/g,' ').replace(/^[\s.,:、。;!—−-]+|[\s.,:、。;!—−-]+$/gu,'').trim();
const tidy=s=>clean(s).replace(/^[Tt]heir |^(?:a|an|the|one|two|half of|one order of|two orders of|one serving of|uno|un|una|il|la|lo|i|le|gli|del|della|due|un piatto di)\s+/i,'').trim();
const namesOnly=s=>clean(s).replace(/[,、;]\s*(?:i\s|we\s|it\s|but\s|then\s|however\s|my\s|his\s|her\s|our\s|with\s|no\s|extra\s|sans\s|without\s|con\s|senza\s|e poi\s).*/iu,'')
  .split(/(?:\s+(?:and (?:I |we )?(?:also )?(?:had|got|a |an |two |one )|and my|but|plus|with extra|with no|without|no|hold the|except|instead|at home|for lunch|for dinner|for breakfast|for me|senza|però|sin|sans|ohne|w\/o)\b)|[,;.!?。]|抜き|なしで|と一緒に|を(?:食|飲|頼|注文)|[+]/iu)[0]
  .replace(/^(?:the |their |one |a |an )/i,'').replace(/\s*(?:を|が)$/u,'').trim();
const away=/\b(?:i didn.t eat|i did not|i didn.t|only looked at|not for me|my friend|my sister|my family|didn.t order|i don.t know|forgot where|either|not sure which|i have not|never ate|allergic|did not order)\b|行かなかった|食べなかった|食べていない|友達が|食べてない|食べませんでした|注文し(?:なかった|ません)|頼(?:まなかった|みません)|食べず|行ってない/i;
const region=/\b(?:in|at|near|of|a|di|en|de|à)\s+(?:the )?([\p{L}][\p{L} '-]{1,45})$/iu;
const wheres=/\b(?:UK|US|USA|JP|Italy|Italia|italian|Japan|Tokyo|Osaka|Kyoto|Japanese|Manila|BGC|Makati|Philippines|Cebu|Milan|Milano|Firenze|Rome|Roma|Napoli|London|Sydney|New York|Madrid|Barcelona|Paris|Berlin|Bangkok|Singapore|Seoul|Melbourne|Los Angeles|Toronto|Dubai|Quezon City|Singapore|Mexico City|Ciudad de México|Lisbon|Kagoshima|Kobe|Fukuoka|Hiroshima|Okinawa|Naha|Nagoya|Sapporo|Verona|Bologna|Genova|Genoa|Venezia|Venice|Palermo|Torino|Turin|Davao|Iloilo City|Boracay|Dauis|Taguig|Baguio|Porto|Trieste|Padova|Pisa|Lucca|Bari|Catania|Parma|Ferrara|Modena|Perugia|Rimini|Ravenna|Siena|Naples|Florence|Bergamo|Como|Trento|Cagliari|Vicenza|Brescia|Pavia|Lecce|Salerno|Leeds|Bristol|Montreal|Vancouver|Chicago|San Francisco|Dublin|Busan|Taipei|Quezon|Pasig|Antipolo|Iloilo)\b|日本|東京|京都|大阪|名古屋|福岡|札幌|渋谷|銀座|新宿|神戸|鹿児島|広島|沖縄|那覇|仙台|金沢|奈良|長崎|千葉/iu;
function placeParts(raw,extra=''){
  let name=clean(raw).replace(/^(?:the restaurant |restaurant called |a restaurant called |the restaurant called |お店の|今日の|今夜の|ランチは|今日|きょう|今晩|昨日|今夜|お昼は|お昼に)/iu,'');
  let area=clean(extra);
  const cityFirst=name.match(/^(?:a|à|in|en)\s+([\p{L}' -]{2,30}?)\s+(?:da[i]?|dal|dalla|chez|au|alla|presso)\s+(.{2,55})$/iu);
  if(!area&&cityFirst){area=clean(cityFirst[1]);name=clean(cityFirst[2])}
  // "at [mall] in [city]" and "sa [district], [city]" describe the
  // same outlet. Preserve both locators rather than treating the city as
  // part of the food name or losing a branch when the placeholder is long.
  const inside=name.match(/^(.{2,42}?)\s+(?:at|sa)\s+([\p{L}\p{N}' -]{2,31}?)\s+(?:in|sa)\s+([\p{L}' -]{2,28})$/iu);
  if(!area&&inside){
    name=clean(inside[1]);
    area=clean(inside[2]+' '+inside[3]);
  }
  const inArea=name.match(/^(.{2,52}?)\s+(?:in|en|sa|at)\s+([^,;]{2,34})$/i);
  if(!area&&inArea){name=clean(inArea[1]);area=clean(inArea[2].replace(/^zona\s+/i,''))}
  if(area&&inArea&&inArea[1].length>=3&&inArea[2].length>=2&&!/^(?:up|out|made|baked|eat|live)$/i.test(inArea[1])){
    name=clean(inArea[1]);
    const local=clean(inArea[2].replace(/^zona\s+/i,''));
    if(local&&!area.toLowerCase().includes(local.toLowerCase())&&local.length+area.length<42&&!/\s/.test(local))area=local+' '+area;
  }
  const district=name.match(/^([^,]{2,30}),\s*(.{2,55}\b(?:bistro|pub|restaurant|bar|steakhouse|deli|cafe|café|pizza|grill|shop|kitchen))$/i);
  if(!area&&district){name=clean(district[2]);area=clean(district[1]);}
  // A restaurant name is distinct from its public street or waterfront.
  const on=name.match(/^(.{3,52}?)\s+on\s+(.{2,28}?\s+(?:Lane|Road|Street|Drive|Avenue|Way|Pier|Bay|Square|Hill|Beach|Wharf|Quay|St|Rd))$/i);
  if(on){name=clean(on[1]);area=area||clean(on[2])}
  const paren=name.match(/\(([^()]{2,50})\)$/u),split=name.match(region);
  if(paren&&!area){area=clean(paren[1]);name=clean(name.slice(0,paren.index))}
  if(!area&&split&&name.slice(0,split.index).trim().length>=2&&(/^(?:in|near|at) /i.test(split[0])||wheres.test(split[1]))){
    area=clean(split[1]);name=clean(name.slice(0,split.index));
  }
  if(!area){
    const tokens=name.split(/[,、]\s*/);if(tokens.length===2&&tokens[1].length<=42){name=clean(tokens[0]);area=clean(tokens[1])}
  }
  if(!area){
    // Do not send diary timing or meal names as part of a city.
    name=name.replace(/^(?:(?:今日|昨日|今朝|きょう)の?)?(?:朝食|昼食|夕食|昼ごはん|ランチ|ディナー|お昼|おやつ)(?:に|は|で) */u,'');
    const municipality=name.match(/^([一-龯ぁ-ん]{1,7}(?:市|区))の([^。、]{2,39})$/u);
    if(municipality&&
       !/(?:実家|在住|出身|学校|小学校|会社|待ち合わせ|店員|友人|本人|住所|マンション|先生|さん|同僚|家族|予約|勤務|宛|自宅|彼氏|彼女)/u.test(name)){
      area=municipality[1];name=clean(municipality[2]);
    }
    const insideDistrict=!area&&name.match(/^([ぁ-ヿ一-龯ー]{2,10})の([ぁ-ヿ一-龯ー]{2,12})にある(.{2,38})$/u);
    if(insideDistrict&&wheres.test(insideDistrict[1])){
      area=insideDistrict[1]+' '+insideDistrict[2];name=clean(insideDistrict[3]);
    }
    const hotel=name.match(/^(.{2,18}(?:ホテル|百貨店|駅ビル|デパート|ショッピングモール))の(.{2,38})$/u);
    if(hotel&&wheres.test(hotel[1])){area=hotel[1];name=clean(hotel[2])}
  }
  if(!area){
    const city=name.match(wheres);
    if(city&&city.index===0&&name.slice(city[0].length).startsWith('の')){
      area=city[0];name=name.slice(city[0].length+1);
    }else if(city&&city.index>2&&city.index+city[0].length===name.length&&/\s/.test(name[city.index-1])&&!/^(?:bar|café|cafe|pizza|hotel|trattoria|ristorante|restaurant|pizzeria|steakhouse|grill|pub)$/iu.test(name.slice(0,city.index).trim())){
      area=city[0];name=clean(name.slice(0,city.index));
    }
  }
  if(!area){
    const district=name.match(/^([ぁ-ヿ一-龯・]{2,9})の([ぁ-ヿ一-龯a-z\dー・]{2,38})$/iu);
    if(district&&/(?:区|駅|町|県|市|丁目|店|空港|城|市内|モール|横浜|銀座|東京|大阪|神戸|博多|池袋|新宿|京都|広島|北海道|伊勢丹|那覇|沖縄|渋谷|六本木)/u.test(district[1])){
      name=district[2];area=district[1].split('・').at(-1);
    }
  }
  return {name,area};
}
const mood=/^(?:(?:today|yesterday|last night|for (?:breakfast|lunch|dinner)|at lunch|tonight|a colazione|a pranzo|a cena|oggi|ieri sera|ayer)[,.]?\s+)?/iu;
const lead=/^(?:(?:i|we)\s+)?(?:(?:just |also )?(?:had|ordered|got|ate|bought|chose|tried|drank|picked up|took|want|would like|selected)|(?:i'd|i’ll|i'll) (?:like|have)|(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)|pedí|comí|tomé|he pedido|j'ai (?:mangé|pris|commandé)|ich (?:aß|hatte)|kumain ako ng|umorder ako ng|nag-order ako ng|ordered the)\s+/iu;
const chosen=/^(?:i |we )?(?:went to|visited|ate at|stopped at|had (?:lunch|dinner|breakfast) at|got (?:lunch|dinner) (?:at|from)|dined at|ordered from|at|from|in|restaurant|menu (?:from|at)|ate in|ordered at|(?:sono|siamo) andat[ioa] (?:da|a|al|alla)|da|dal|dalla|al|alla|fui a|fui al|en|chez|au|bei|sa|kumain ako sa|pumunta ako sa)\s+/iu;
const connector=/(?:\s+(?:and then|and|e|y|et|und|at)\s+|[,;:—.]\s*|\s+)(?=(?:(?:i|we)\s+)?(?:also |just )?(?:had|got|ate|ordered|chose|tried|drank|took|picked|i'd|want|would like|selected|ho |abbiamo |pedí|comí|j'ai|ich |umorder|nag-order|kumain))/iu;
const verb=/\s+(?:from|at|by|presso|da|dal|dalla|al ristorante|alla|a la|en|chez|au|bei|sa)\s+/iu;
const foreign=/[ぁ-ヿ一-龯]/u;
// Independently guard the complete field on the server. A short search
// must not carry receipt data, personal context or a companion's name.
const sensitive=/\b(?:contact|mobile|tel|call|booking|reservation|reserved|passport|emergency|disability|dialysis|celiac|coeliac|disease|chemotherapy|insulin|diet|pregnan\w*|surgery|metformin|medical|records?|allerg\w*|blood|clinic|health|doctor|hospital|therapy|diagnos\w*|treatment|cancer|recovery|examination|prescription|supplements?|dosage|patient|doctor|dr|personal|visited by|visiting|guest|customer|client|name|table\s+\d|family|classmates?|friend|mum|mom|dad|brother|sister|apartment|room|school|home|work|unit|block|dorm|gps|receipt|order (?:number|id)|card|paid|pickup|ref|code|ticket|pin|otp|password|invoice|transaction|check\s+\d|confirmation|number\s+\d{3,}|fasting|calorie budget|weight|bodyweight|goal|lifting|workout|walking|studying|tomorrow|hermano|sorella|dialisi|celiachia|cirugía|traitement|kasama|bahay|sakit|clinica|médico|médecin|recibo|telefono|kcal|calories|bmi|kg|via\s+\p{L}+\s+\d+|(?:jan|febr|marc|apri|may|june|july|augu|sept|octo|nove|dece)\w* +\d{1,2}|on \d{1,2} (?:jan|febr|marc|apri|may|june|july|augu|sept|octo|nove|dece)\w*|migraines?|alert|due to|\d+(?:g|ml|kg))\b|病院|妊娠|さんと|さんの|食事記録|友達の|비밀번호|患者|名前|自宅|レシート|携帯|連絡先|伝票|予約|名前|番地|丁目|\d+\s*(?:kg|lbs?|am|pm)\b|\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b|\b(?:no\.?\s*)?\d+\s+[\p{L} '-]{1,46} (?:street|lane|road|court|drive|blvd|ave|avenue|square|way|st|rd)\b/iu;
const incidental=/(?:^|\s)(?:with|after|before|during|following|while|near|beside|for|chez moi|dopo|après|después|avec|mit|kasama|para|junto|con|avec|por)\s+/iu;
// Describing the kind of shop does not identify a business.
const unnamedDish=/^(?:(?:my|their|our|the|a|an|that|this|some|usual|today's|house|daily|random|regular|special|one|something|standard|hot|cold|sweet) )*(?:one|something|usual|regular|stuff|dish|food|meal|choice|drink|special(?: of the day)?|item|pastry|bread item|dessert|beverage|snack|sweet|cake|bakery item|baked good|sandwich|sweet thing|order|same as (?:last time|before)|whatever|qualcosa|dolce|solito|solita|bevanda|piatto del giorno|specialità del giorno|いつもの|いつものやつ|何か|何か甘いもの|本日のおすすめ|今日のおすすめ|飲み物|ドリンク|お菓子|日替わり)$/iu;
const unnamedShop=/^(?:(?:a|an|the|this|my|our|un|una|il|la) )?(?:(?:local|unknown|nearby|random|independent|small|little|new|corner|neighbourhood|neighborhood|artisan|near me|hotel) ){0,3}(?:bakery|pastry shop|coffee(?: shop| house)?|coffeehouse|cake shop|sweet shop|sandwich shop|deli|cafe|café|caffè|pasticceria|panificio|panetteria|forno|gelateria|bar|喫茶店|カフェ|ベーカリー|パン屋)(?: near me| locale| del quartiere)?$|^(?:近くの|地元の|知らない|駅前の|いつもの)?(?:パン屋さん|パン屋|カフェ|喫茶店|ケーキ屋|ベーカリー)$/iu;
const nonspecific=/^(?:(?:a|an|the|my|this|our)\s+)?(?:(?:unknown|nearby|convenience|local|corner|grocery|random|hotel|another|new|food|near|nearby)\s+)?(?:pub|house|cafeteria|store|café|cafe|restaurant|bar|diner|court|grocery|shop|place|kiosk|canteen|lunch|dinner|breakfast|seven|page|menu|photo|image|house|this|here|casa|bar|home|restaurant menu)$/iu;
const isSensitive=s=>localOnly(s)||privateWords.test(s)||sensitive.test(s.normalize('NFKC'))||/\b(?:check|receipt|confirmation|bill|order id|code|room|table|ticket|ref|otp|card)\s*[#.: -]*\d/iu.test(s.normalize('NFKC'));
const safeFields=s=>!isSensitive(s)&&!incidental.test(s)&&!privatePhrase.test(' '+s+' ')&&
   /^[\p{L}\p{N}\p{M} °&'%.,_()・ー–+/-]+$/u.test(s)&&s.split(/\s+/u).length<=10;
const noName=/^(?:n\/?a|[?.-]+|unknown|not (?:shown|specified|known|visible|provided)|unclear|unspecified|none|independent|unidentified|menu|local|restaurant|dish|food|no name|unknown restaurant|不明)$/iu;
const privateHost=/\b(?:(?:da|presso|a|di|con) (?:mia|mio|mie|miei|tuo|tua|nostra|nostro|un|una|uno|suo|sua|la mia|il mio) (?:madre|padre|zi[ao]|amic[ao]|collega|sorella|fratello|nonn[ao]|mamma|pap[aà]|famiglia|cugina|cugino|ragazz[ao])|da (?:me|lui|lei|noi|te)|a casa di)\b/iu;
// A name following a personal visit, a reservation or a home address is
// never an independent business hint, even when a city is also present.
const personalContext=/\b(?:chez (?:moi|nous|lui|elle|mes |mon |ma |nos )|chez des amis|en casa|mi casa|con mi|de mi|en mi|chez un ami|da casa|bei mir|bei (?:meinen?|unseren?)|zu hause|kuwarto|bahay|residencia|domicile|domicilio|(?:de|con|en) (?:mis? |un[oa]? )?amig[oa]s?|réservation|reserva|client[es]?|geheim|termin|adresse|tel[eé]fono|bill code|for (?:a|the) friend)\b|自分の家|実家|予約|[くさ]んと|知り合い/u;
const serviceDetails=/\b(?:freund(?:in)?|familie|freundinnen|freunde|mutter|vater|tavolo|conto numero|codice fiscale|ich war bei|online order for|send to|sent to|deliver to|delivered to|livré à|antécédents|adresse|ordonnance|mot de passe|téléphone|mon père|ma mère|mein arzt|lieferung|copain|copine|tía|tío|mesa \d+|correo|cita médica|entrega|compañero)\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/u;
const hiddenContext=s=>{
  const cleanText=s.normalize('NFKC').toLowerCase();
  return personalContext.test(cleanText)||serviceDetails.test(cleanText);
};
// A bare pair of capitalized words could be someone's name. For shorthand
// fragments require an extra business signal before sending it to search.
const business=/(?:^|\s)(?:bistrot?|café|cafe|caffè|bar|restaurant|brasserie|crêperie|auberge|bouchon|pizzeria|trattoria|osteria|pub|grill|kitchen|diner|dining|bakery|pizza|burgers?|coffee|steakhouse|deli|tea|bbq|foods?|ice cream|tavern|taverna|locanda|ristorante|chicken|wings|ramen|sushi|tacos?|noodles?|creperie|rotisserie|roasters?|eatery|brewery|cantina|vendéglő|cafetería|gastropub|mezcalería|maison|tapas|sandwiches|fish|chops|bagels?|donuts?|truck|gelateria|paninoteca|pasticceria|burgeria)(?=\s|$)/iu;
const ambiguousGuest=s=>/^[\p{L}-]+ [\p{L}-]+$/u.test(s)&&!business.test(s);
const calendar=/^(?:today|tonight|tomorrow|on )?(?:january|february|march|april|may|june|july|august|september|october|november|december|the morning|the afternoon|the evening)$/iu;
function possiblePrivateVisit(text){
  if(!/\bchez /iu.test(text))return false;
  const input=clean(text);
  const phrase=input.match(/^à ([\p{L}' -]{2,28}) chez ([^,;.!?]{2,58}?)(?=,| j'ai | on a | nous avons |$)/iu);
  if(phrase&&lookupVenue({venue:phrase[2],area:phrase[1]}))return false;
  const host=input.match(/(?:^|\s)chez (.+?)(?:\s+in |\s+à |,|\s+j'ai |$)/iu);
  return !!host&&!business.test(host[1]);
}
export function lookupAllowed(text){
  return typeof text==='string'&&text.length<=1200&&!isSensitive(text)&&!away.test(text)&&!privateHost.test(text)&&!hiddenContext(text)&&!possiblePrivateVisit(text)&&
    !/\b(?:i might|maybe one of|i don.t remember|forgot which|thinking of|might have|would have|wish i|my friend|if i)\b/iu.test(text);
}
// A separator is not sufficient evidence that a following phrase is a food.
// Never expand the query with an arbitrary companion name, number or note.
const publicDish=/^(?:(?:plain|fig|apricot|pistachio|chocolate hazelnut|maple|plum|apple|pear|raspberry|gooseberry|blueberry|lemon|ginger|butter|chocolate|chocolate chip|cheese|ham|green|black|hot|iced|cold|fresh|milk|soy|oat|almond|vanilla|small|medium|large|regular|whole|white|orange|strawberry|decaf|grilled|chicken|tuna|salmon|egg|beef|pork|turkey|roast|smoked|blackberry|cinnamon|matcha|sweet|red|coconut|mango|honey|brown|sourdough|caffè|caffe|café|cafe|cocoa|caramel|peach|cherry|banana|chilli|spicy|double|fried|filtered|sparkling|bottled|still|piccolo|piccola|grande|caldo|calda|freddo|fredda|al|di|alla|da|con|e|vero|integrale|cioccolato|crema|piccoli|un|una|latte|del) ){0,4}(?:teas?|lattes?|espressos?|coffees?|mochas?|cappuccinos?|americanos?|waters?|milk|chocolate|cocoa|juice|lemonade|colas?|smoothies?|shakes?|sodas?|milkshakes?|buns?|rolls?|muffins?|bagels?|croissants?|donuts?|doughnuts?|cookies?|brownies?|pastries|pastry|scones?|panini|panino|cakes?|tarts?|pies?|sandwich(?:es)?|toasts?|bread|wraps?|salads?|soups?|fries|burgers?|pizzas?|cornett[oi]|brioche|sfogliatin[ae]|spremuta|tramezzin[oi]|succo(?: di (?:mela|frutta|pera|pesca|arancia))?|cioccolata calda|caff[eè](?: macchiato| latte| freddo| shakerato)?|t[eè]|latte macchiato|cappuccini|biscott[oi]|cornetto (?:alla crema|al cioccolato)|gelato|panin[oi] (?:al prosciutto|(?:con )?(?:mozzarella|pomodoro|tonno|salame|mortadella))|アイスコーヒー|アイスティー|アイスラテ|ミルクティー|たまごサンド|タマゴサンド|サンドイッチ|チーズケーキ|メロンパン|あんパン|あんぱん|カレーパン|カフェオレ|抹茶ラテ|カフェラテ|ホットコーヒー|コーヒー|ココア|パン|食パン|クロワッサン|紅茶|緑茶)$/iu;
// Keep common variants attached to their item. In particular a cake
// flavour, a plant milk and a hot/iced choice affect menu identity.
// Accept only entire menu names, never a trailing free-text clause.
const cafeVariants=/^(?:(?:アイス|ホット)?(?:カフェラテ|カフェモカ|カフェオレ|ミルクティー|抹茶ラテ|ティー|アメリカーノ|カプチーノ)|(?:ブレンド|ドリップ|水出し)コーヒー|(?:チョコ|抹茶|キャロット|バスクチーズ|チョコレート|レモン|ショート|チーズ|シフォン|バナナ|パン)ケーキ|(?:チョコ)?バナナブレッド|(?:バター|チーズ|ハニー|ピザ|シナモン|小倉|フレンチ)トースト|(?:ツナ|チキン|ハム|ミックス|野菜|エッグ|ハムチーズ)サンド|(?:caff[eè]|cappuccino|latte macchiato) (?:filtro|di soia|di avena|d'avena|di mandorla|decaffeinato|d'orzo|freddo)|cioccolata(?: fondente| bianca)?|t[eè] (?:caldo|freddo|verde|nero))$/iu;
const menuName=s=>publicDish.test(s)||knownCafeName(s)||cafeVariants.test(s)||
 /^(?:onion rolls?|spinach wraps?|macchiatos?|shortbreads?|churros?|(?:jelly|custard-filled|plain cake|powdered sugar cake|chocolate iced (?:cake|yeast)) (?:doughnuts?|donuts?)|(?:whole wheat|raisin|multigrain) bagels?|(?:fruit|bran|corn) muffins?|(?:plain|fruit|cheese) danish(?: pastry)?|(?:cinnamon|cardamom) buns?|flat white|brioche (?:al cioccolato|alla crema)|torta(?: (?:al cioccolato|di mele))?|chocolate chip cookies?|ham cheese sandwich|tramezzino al tonno|sfogliatella|maritozzo|panna cotta|tiramisu|tiramisù|cannol[oi]|bombolon[ei]|focaccia|pizza al taglio|arancin[oi]|pizzetta|panino al salame|チーズパン|バターロール|メロンパン|カスタード入りドーナツ|プレーンケーキドーナツ|レーズンベーグル|全粒粉ベーグル|ベーグル|カフェモカ|ロイヤルミルクティー|ほうじ茶ラテ|シュークリーム|あんバター|クッキー|フレンチトースト)$/iu.test(s);
const counted=s=>s.replace(/^(?:an?|the|un[ao]?|il|la|les?|une?|one|two|three|due|tre|[1-9])\s+(?=\p{L})/iu,'');
const noAmount=s=>s.replace(/^(?:\d{1,4}(?:[.,]\d+)?\s*(?:kg|[mcd]?l|g|oz|grams?)\s+)(?=\p{L})/iu,'')
 .replace(/\s+\d{1,4}(?:[.,]\d+)?\s*(?:kg|[mcd]?l|g|oz|grams?)$/iu,'');
// Distinguish two separately ordered café items from ingredient phrases
// such as "with milk". Both complete names still need to pass menuName.
export const cafePairText=s=>s.replace(/ with (?=an? (?:(?:almond|chocolate|butter|iced|vanilla|oat|small|medium|large|hot|plain|blueberry) ){0,2}(?:flat white|cappuccino|latte|macchiato|americano|mocha|coffee|tea|espresso|hot chocolate|croissant|bagel|muffin|scone|brownie|cookie)$)/iu,' and ');
export function additionalCafeItem(part){
 const name=noAmount(counted(part.trim().replace(/^another (?=\p{L})/iu,'')));
 return menuName(name)?name:undefined;
}
export function menuDishes(dish){
 if(typeof dish!=='string'||dish.length>160)return;
 // Resolve a closed list before namesOnly discards everything after
 // the first comma. A food conjunction inside one item is not an order.
 // Keep local weight grammar out of the public item names. The closed
 // menuName check still has to accept every complete remaining name.
 const parts=cafePairText(clean(dish))
   .replace(/(?<=[ぁ-龯ァ-ヿー])と(?=[1-9]\d{0,3} *g *の[ぁ-龯ァ-ヿ])/giu,'、')
   .replace(/,\s+(?:and|e|et|y|und|&)\s+/giu,', ')
   .replace(/\bham (?:and|&) cheese (?=sandwich(?:es)?\b)/giu,'ham cheese ')
   .replace(/\b(?:milk and sugar|latte e zucchero)(?=$|,| and | plus | e | \+ )/giu,s=>s.replace(/ (?:and|e) /i,' '))
   .split(/\s+(?:and|plus|e|et|y|und|&)\s+|\s*[+,、]\s*|(?<=[ぁ-龯ァ-ヿー]|×[1-3])と(?=[ぁ-龯ァ-ヿ])/iu);
 if(parts.length<2||parts.length>3)return;
 const items=parts.map((raw,index)=>{
   // "Another" can identify a second variety for lookup only. The
   // unchanged caption still controls whether a count can be assigned.
   if(index)raw=raw.replace(/^another (?=\p{L})/iu,'');
   let s=raw.trim().replace(/^(?:an?|the|un[ao]?) (?=\d)/iu,'');
   // Lookup only. Keep marked counts local and require an exact menu name.
   const marked=raw.trim().match(/^[1-3] *[x×] *(\p{L}.*)$/iu)||raw.trim().match(/^([ぁ-龯ァ-ヿー]+)×[1-3]$/u);
   if(marked)return marked[1]; // No second count, preparation change or free text.
   const weighed=s.match(/^[1-9]\d{0,3} *(?:g|grams?|gramm[oi]|ml)(?: +(?:of|di) +| *の(?=[ぁ-龯ァ-ヿ]))(\p{L}.*)$/iu);
   if(weighed)return weighed[1];
   s=noAmount(counted(s)).replace(/^us (?:measuring )?cups? of /iu,'');
   // Remove a slice count only for recognized sliced foods. A serving
   // remains local and is never converted to the weight of a whole loaf.
   s=s.replace(/^slices? of (?=(?:[\p{L} ]+ )?(?:bread|cake|toast|pie)$)/iu,'')
      .replace(/^fett[ae] di (?=torta(?: |$))/iu,'')
      .replace(/^((?:(?:small|medium|large) )?hot chocolate)s$/iu,'$1');
   // Quantities, exclusions and substitutions are processed locally.
   // A search checks the standard menu item, never the modified totals.
   s=s.replace(/(?:を)?(?:[一二三四五六七八九1-9](?:個|枚|杯|本|切れ|つ|人前)|半分)(?:だけ)?$/u,'')
      .replace(/\((?:無糖|砂糖なし|氷なし|ミルクなし)\)$/u,'')
      .replace(/ (?:without (?:milk|sugar|cream|syrup|ice)|senza (?:latte|zucchero|panna))$/iu,'');
   const add=s.match(/^(.{2,38}) (?:with|con) ((?:(?:oat|almond|soy|skim|whole) )?milk(?: sugar)?|sugar|latte(?: di soia| d'avena| intero| zucchero)?|zucchero)$/iu);
   if(add&&/(?:coffees?|teas?|latte|mochas?|chocolate|espresso|cocoa|cappuccin[io]|caff[eè]|cioccolata calda)$/iu.test(add[1]))s=add[1];
   return s.replace(/^(panin[oi]) con (mozzarella|pomodoro|tonno|salame|mortadella)$/iu,'$1 $2');
 });
 if(items.every(menuName))return items;
}
function classify(v,dish,area='',kind='venue'){
  const cleanPlace=clean(v).replace(/\s+(?:with extra|without|instead of|no |sin |senza |minus |sans ).*$/iu,'').replace(/,\s*(?:with |but |no |without |and |just |sin |solo |only |sans |senza ).*$/iu,'');
  const place=placeParts(cleanPlace,area);
  // A small closed vocabulary lets us retain food qualifiers while never
  // passing a free-form companion name or health note after con / with.
  const qualifier=dish.split(/\s+(?:without|instead|minus|no|senza|sans|except)\s+/iu)[0];
  const foodTail=qualifier.match(/\s+(?:with|con)\s+(?:le |la |il |i |lo |gli )?(grilled chicken|fried chicken|roast beef|roasted turkey|smoked salmon|tuna|egg|ham|bacon|cheese|crab fat|garlic butter|basil pesto|patate arrosto|sarde|sardine|vongole|funghi(?: porcini)?|pesto|rag[uù]|tartufo|zucchine|salsiccia|melanzane|pomodoro|mozzarella|gamberi|speck|prosciutto|ricotta|spinaci)(?=\s*(?:$|[,;.]|e (?:ho|un)|senza |ma |no |without |instead of ))/iu);
  const pair=qualifier.match(/,\s*(neeps|chips|rice|beans|eggs|peas|fish|ham|cheese|corn|carrots|potatoes|sausages?) and (tatties|chips|rice|beans|eggs|peas|fish|ham|cheese|corn|carrots|potatoes|sausages?)(?:$|[,.;])/iu);
  const portionless=dish
    .replace(/^(?:half|quarter|a quarter|one half|one quarter)(?: of)? (?:a|an|the) /iu,'')
    .replace(/^(?:metà (?:di )?(?:un |una |del |della |dell')?|mezz[oa] )(?=\p{L})/iu,'')
    .replace(/(?:を)?(?:半分|半量|[一二三四五六\d]+(?:個|枚|杯|本|切れ|つ|人前))(?:だけ)?$/u,'')
    .replace(/^1[⁄/]2 (?:of )?(?:a|an|the) /iu,'');
  let label=namesOnly(tidy(portionless.replace(/\s+\(.*$/u,'').replace(/^(?:one of the|one order of|an order of)\s+/i,'')))
    .replace(/\s+(?:with|con|avec|mit|for|served with|senza|sans|plus|and half|and the|e diviso|à deux|half|ang kinain|walang|sin)\s+.*$/iu,'')
    .replace(/(?:を)?(?:\d+|[一二三四五半])(?:枚|つ|個|皿|本|杯|人前)(?:と|だけ)?$/u,'')
    .replace(/\s+(?:da|of) (?:\w+|\d+) (?:etti|grams?|kg)$/i,'').replace(/^(?:one of |the |una? |los |les |le |une |ein |eine |il |their |isang |half (?:of )?(?:the )?)/i,'').trim();
  label=label.replace(/^(?:\d+(?:[.,]\d+)?\s*(?:kg|oz|g|lb|grams?|pcs?)\s+)(?=\p{L})/iu,'')
    .replace(/^\s*(?:una? |ein |eine |one )?(?:portion|order|serving|plate|piatto|porzione)(?: of| di)?\s+/iu,'')
    .replace(/^(?:l'|dell')(?=\p{L})/iu,'')
    .replace(/(?:と付け合わせ|とサイド|とドリンク|とポテト|とご飯|とライス|のセット).*/u,'')
    .replace(/\s+(?:intera|intero|completa|completo|regolare|per una persona)$/iu,'');
  label=label.replace(/\s+(?:lang|only|alone)$/iu,'').replace(/^[£₱€¥$]\s*[\d,.]+ +/u,'');
  if(!area&&place.area&&!wheres.test(place.area)&&cleanPlace.includes(',')&&cleanPlace.startsWith(place.name))place.area='';
  if(!place.area){
    const branch=place.name.match(/^(.+?)\s+on\s+([\p{L} '-]{2,34} (?:Lane|Road|Street|Place|Avenue|Square|Hill))$/iu);
    if(branch){place.name=branch[1];place.area=branch[2]}
  }
  const suffix=place.name.match(/^(.{3,40}?)(新宿|六本木|渋谷|銀座|新橋|池袋|難波|梅田|心斎橋|秋葉原|札幌|横浜|天神|博多|名古屋|浅草)(?:本店|店|支店)$/u);
  // If the photo or sentence gave both a district and the named branch,
  // retain the whole store name rather than searching for the district twice.
  if(suffix&&!place.area?.includes(suffix[2])){
    place.name=suffix[1];place.area=suffix[2]+(place.area?' '+place.area:'');
  }
  if(place.name.match(/^au\s/i)&&place.name.split(' ').length>=3)place.name=place.name.replace(/^au\s+/i,'');
  if(!label||!place.name||noName.test(place.name))return;
  if(label.length>80)label=label.split(/\s+(?:and|with|con|e|et|y)\s+/iu)[0];
  if(foodTail&&label&&!label.toLowerCase().endsWith(foodTail[1].toLowerCase()))label+=' '+foodTail[1];
  // Only exact, food-only modifiers belong in a search. Portions stay local.
  const milk=qualifier.match(/\s+(?:with|con) (whole milk|oat milk|skim milk|almond milk|soy milk|milk|latte|latte intero|latte di soia|latte d'avena|zucchero|sugar|panna|crema|marmellata|cioccolato|pistacchio|nutella|whipped cream)(?: (?:and|e) (sugar|zucchero))?$/iu);
  if(milk&&label&&/coffee|caff[eè]|latte|tea\b|espresso|cappuccino|mocha|chocolate|cioccolata|cornetto|brioche|croissant|cocoa|cacao/iu.test(label))
    label+=' '+milk.slice(1).filter(Boolean).join(' ');
  if(pair&&label)label+=' '+pair[1]+' and '+pair[2];
  const orderName=label.replace(/^(?:finished (?:a |the |my )?|of the )/iu,'')
    .replace(/(?: by the pool| at the bar| for takeaway| for takeout| for dine-in| da asporto)$/iu,'')
    .replace(/^(?:買った|購入した|注文した)(?=[ぁ-ヿ一-龯])/u,'')
    .replace(/を(?:朝食|朝ごはん|ランチ|昼食|昼ごはん|夕食|おやつ)に$/u,'').trim();
  const paired=kind==='venue'&&menuDishes(dish);
  const singleCup=kind==='venue'&&clean(dish).match(/^(?:a|one|two|1|2) us (?:measuring )?cups? of (.{2,45})$/iu);
  // If a stand-alone café order is followed by unknown words, keep
  // them local. A conjunction alone cannot make a private note public.
  const prefix=orderName.split(/\s+(?:and|plus|&)\s+/iu)[0];
  const bounded=kind==='venue'&&prefix!==orderName&&publicDish.test(noAmount(counted(prefix)))?prefix:orderName;
  const name=singleCup&&menuName(singleCup[1])?singleCup[1]:paired?paired.join(/\s+e\s+/iu.test(dish)?' e ':' and '):kind==='venue'&&publicDish.test(noAmount(counted(bounded)))?noAmount(counted(bounded)):bounded;
  const terms={kind,venue:place.name,area:place.area,dish:name};
  return validateIntent(terms)?terms:undefined;
}
export function validateIntent(terms){
  if(!terms||!['venue','product'].includes(terms.kind))return false;
  const {venue,area,dish}=terms;
  if(typeof venue!=='string'||typeof area!=='string'||typeof dish!=='string'||!dish||venue.length<2||venue.length>72||area.length>48||dish.length>90)return false;
  if(vague.test(venue)||vague.test(dish)||vague.test(area)||!/\p{L}/u.test(venue)||!/\p{L}/u.test(dish)||terms.kind==='venue'&&/^\d+(?:[.,]\d+)?\s*(?:kg|mg|g|ml|cl|dl|grams?|grammi|millilit(?:er|re)s?)(?!\p{L})/iu.test(dish))return false;
  if([venue,area,dish].some(s=>s&&(!safeFields(s)||noName.test(s))))return false;
  // Do not attach an unverified companion or note to a Japanese
  // café item. A known item pair still goes through the normal lookup.
  // Compound names such as tomato and mozzarella remain intact.
  if(terms.kind==='venue'&&/(?<=[ぁ-龯ァ-ヿー])と(?=[ぁ-龯ァ-ヿ])/u.test(dish)){
    const first=dish.split('と',1)[0];
    if(menuName(first)&&!menuDishes(dish))return false;
  }
  // Reject a location or time of day masquerading as a restaurant.
  if(terms.kind==='venue'&&(
    !area&&/^ad? /iu.test(venue)&&venue.replace(/^ad? /iu,'').match(wheres)?.[0]===venue.replace(/^ad? /iu,'')||
    /^(?:昼ごはん|朝ごはん|朝食|昼食|夕食|おやつ|夕ごはん|飲み会|ランチ|ディナー|colazione|pranzo|cena|merenda)$/iu.test(dish)||
    /(?:今日|昨日|今朝|今晩|朝食|昼食|夕食|ランチ)(?:は|の|に)/u.test(area)))return false;
  if(terms.kind==='venue'&&(calendar.test(area)||/^(?:in|sa|at|en|by|from|da|al|alla|presso|di|a|the|there|(?:the |a )?(?:station|airport|train|park|office|hotel|gym|bathroom|bus|mall))$/iu.test(venue)||
     privateHost.test('da '+venue)||privateHost.test(dish)||[venue,area,dish].some(hiddenContext)))return false;
  if(terms.kind==='venue'&&(/^(?:す|した|しょう|すか|すよ|すね)$/u.test(dish)||/割り勘|会計|支払|送金|カード決済|持ち帰りです|領収書|お釣り|会社|学校|同僚|職場|友達|家族|先生|住所|個人|電話番号/u.test(venue+area+dish)))return false;
  if(venue.includes(',')||nonspecific.test(venue)||terms.kind==='venue'&&(unnamedShop.test(venue)||unnamedDish.test(dish))||/このメニュー|友達と|メニューの|を(?:食|注文|頼)|二人で|半分ずつ/u.test(venue))return false;
  if([area,dish,venue].some(s=>s&&(s!==s.trim()||s.normalize('NFKC')!==s||/\b(?:migraines?|alert number|because|due to|confidential|unnamed person|private|guest|waiter|cashier|attn|shipping|billing|thanks|payment|invoice)\b/iu.test(s))))return false;
  if(area&&(!/\p{L}/u.test(area)||area.split(/\s+/u).length>5||/[+&%]/.test(area)))return false;
  return (venue.length+area.length+dish.length)<=162;
}
// Parse bounded public-menu clauses. Keep waits, companions, amounts and
// corrections in the original caption where the serving reader sees them.
// No query is issued here. Every candidate passes classify and validateIntent.
function localOrder(sentence){
  const first=sentence.split(/[.!?。]\s+(?=(?:had |ate |finished |only |left |then |also |plus |ne ho |seulement |solo |walang |isang |kalahati |sin |sans ))/iu)[0];
  // A leading menu number can be discarded. Never treat it as a count or ID.
  const concise=first.match(/^([^,.;]{2,48}?) in ([\p{L} '-]{2,36}),\s*(?:(?:number|item|#|no\.?)\s*\d{1,2}[:,. -]+)?([^,;.!?]{2,84})/iu);
  if(concise&&!lead.test(first)&&!/(?:^| )(?:from|at|by|of|with|after|before|and|to|paid|via) /iu.test(concise[1])&&
      !/^(?:(?:and )?(?:i|we|my|they|theirs?|his|her|at|from|without|instead|minus|extra|only|no|or|not|hold|except|exclude|food|menu|number|item|with|plus|two of))\b/iu.test(concise[3])){
    const found=classify(concise[1],concise[3],concise[2]);if(found)return found;
  }
  const selected=first.match(/^(.{2,48}?) in ([\p{L} '-]{2,28}),? (?:i|we) (?:only|just) (?:ate|had|finished) (?:[1-9]|one|two|three|four|five|six) (?:pieces?|slices?|skewers?|bites?|spoonfuls?) (?:of|from) (?:my|the|a|an|our) ([^,;.!?]{2,70})/iu);
  if(selected)return classify(selected[1],selected[3],selected[2]);
  // A printed price is an order boundary only when both a venue and a
  // recognizable location precede it. A receipt or bill remains blocked.
  const priced=first.match(/^([\p{L}\p{N}' &.-]{3,54}?) (?:the |a |an )?[¥₱€£$]\d{1,3}(?:,\d{3})?(?:\.\d{1,2})? ([^,.;!?]{2,78})/iu);
  if(priced){
    const city=priced[1].match(wheres);
    if(city?.index>=3&&priced[1].length-city.index-city[0].length<=26){
      const venue=priced[1].slice(0,city.index).replace(/ (?:in|at)$/iu,'').trim();
      return classify(venue,priced[2],priced[1].slice(city.index));
    }
  }
  // Spanish captions often put the venue after the dish. Use the last
  // "de" because an earlier one can name an ingredient or cooking style.
  const es=first.match(/^(?:una?|el|la|los|las) ([^,.;!?]{2,65}) de ([\p{L}\p{N} &'’-]{2,44}) en ([\p{L}' -]{2,34})(?=$|,|\.)/iu);
  if(es&&!/\b(?:foto|imagen|carta|menú|plato|casa|amigo|ahí|aquí)\b/iu.test(es[2]))return classify(es[2],es[1],es[3]);
  const tl=first.match(/^(.{2,55}?),\s*(?:kalahati(?: lang)? ng |isang |dalawang |tatlong )(.{2,65}?) ang (?:kinain|inorder) (?:ko|namin)(?:$|[.!])/iu);
  if(tl&&wheres.test(tl[1]))return classify(tl[1],tl[2]);
  const de=first.match(/^(?:beim|im|bei) (.{2,40}?) (?:in der ([\p{L}'-]{2,26}(?:straße|strasse|platz|gasse)) )?in ([\p{L}'-]{2,28}) (?:ein|eine|einen|das|den|die) ([^,;.!?]{2,68})/iu);
  if(de)return classify(de[1],de[4],[de[2],de[3]].filter(Boolean).join(' '));
  const fr=first.match(/^à ([\p{L}' -]{2,28}) (?:au|à la|chez|à l')\s*(.{2,46}?)(?:,\s*| (?:on a partagé|j'ai pris|nous avons partagé|on a pris) )(?:(?:le|la|les|une?) )?([^,;.!?]{2,82})/iu);
  if(fr&&/^(?:le|la|les|aux|café|cafe|bistrot?|restaurant|brasserie|bouchon|crêperie|auberge|bar|maison|hôtel|pizzeria)\s/iu.test(fr[2])){
    return classify(fr[2],fr[3].split(/\s+(?:à deux|avec|sans|pour|au lieu de)\b/iu)[0],fr[1]);
  }
  const titled=first.match(/^([^,.;!?]{2,52}),\s*([\p{L}' -]{2,30}(?: \d{1,2}(?:e|ème))?)[.:]\s+(?:la|le|les|une?|des) ([^,;.!?]{2,68})/iu);
  if(titled&&business.test(titled[1]))return classify(titled[1],titled[3].split(/\s+(?:avec|sans|pour|au lieu de)\b/iu)[0],titled[2]);
}
// Accept a bounded café visit or an ordered list containing internal commas.
// Only closed food names pass through this path. Never append an arbitrary
// note to an already identified order, including a second sentence.
function counterOrder(t){
 if(t.length>215||!/[.,]/u.test(t))return;
 const visit=t.match(/^i (?:went to|stopped at) ([\p{L} '&-]{3,45}) in ([\p{L} -]{2,25})\. i (?:had|ordered|ate|drank|got) ([^.;?!]{2,103})$/iu);
 const list=!visit&&t.match(/^i (?:had|ordered|ate|got) ([^.;?!]{2,103},[^.;?!]{2,56}) (?:at|from) ([\p{L} '&-]{3,45}) in ([\p{L} -]{2,25})$/iu);
 if(!visit&&!list)return;
 const [place,area,phrase]=visit?visit.slice(1):[list[2],list[3],list[1]];
 if(!business.test(place)||area.match(wheres)?.[0]!==area||
    !/\b(?:coffee|café|cafe|bakery|deli|roasters?|pasticceria|panificio|bistro|gelateria|tea room)\b/iu.test(place))return;
 const parts=menuDishes(phrase);
 const single=noAmount(counted(phrase.replace(/^(?:an?|the) (?=\d)/iu,'')));
 if(!parts&&(!visit||!menuName(single)))return;
 return classify(place,parts?parts.join(' and '):single,area);
}
export function venueIntent(text,photoHint=''){
  if(!lookupAllowed(text))return;
  if(!photoHint){
    const counter=counterOrder(clean(text));
    if(counter)return counter;
  }
  const input=clean(text).replace(mood,'')
    .replace(/^(?:今朝|今晩|昨夜|さっき|お昼)(?:は|に) */u,'')
    .replace(/^(?:今日|昨日|きょう)の(?:昼|朝|夜|お昼|ランチ|朝食|夕食|昼食|おやつ)は(?=[^。]{2,30}。)/u,'')
    .split(/[.!?。]\s+(?=(?:no |without |i |then |with |my |and |we |senza ))/i)[0].trim();
  if(photoHint&&typeof photoHint==='string'&&photoHint.length<=108&&photoHint.includes('|')&&!/[\r\n@<>]/u.test(photoHint)){
    const fields=photoHint.split(/\s*\|\s*/u).map(clean);
    if(fields.length===2&&fields[0]&&fields[1]&&!noName.test(fields[0])&&
       !/^(?:home|home meal|dish|meal|food|breakfast|dinner|salad|mixed plate|plate|local|lunch|ingredients|homemade|restaurant menu|menu|photo|unknown|market)$/iu.test(fields[0])){
      const parsed=classify(fields[0],fields[1]);
      if(parsed)return parsed;
    }
    const [who,where,what,...rest]=fields;
    if(!rest.length&&what&&who&&!noName.test(who)){
      const area=noName.test(where)?'':where;
      const parsed=classify(who,what,area);
      if(parsed)return parsed;
    }
  }
  const t=input.replace(chosen,'').replace(/\b(St|Mt|Ft|Mr|Mrs|Dr|Jr)\. (?=(?:special|burger|sandwich|chicken|wrap|house|pie|steak|deluxe|classic)\b)/giu,'$1 ');
  // For an unstructured fragment, avoid passing a contact or host as a
  // restaurant. The original meal can still be analyzed without web search.
  const bare=t.match(/^([^,.;]{2,48}?) in [\p{L} '-]{2,36},/iu);
  if(bare&&ambiguousGuest(bare[1])&&!chosen.test(input)&&!lead.test(t))return;
  const local=localOrder(t);
  if(local)return local;
  // A city/state prefix before a sentence is not itself an ordered dish.
  // Defer free-form clauses to the structured, validated meal title.
  // In Italian, “alla” and “al” often belong to the dish. Only use the
  // last explicit venue category followed by a separate public locality.
  const privatePlace=/\b(?:casa|scuola|ufficio|letto|tavola|pranzo|cena|colazione|lavoro|nome|piedi|ore|cura|amici|mio|mia|miei|mie|amico|amica|parenti|famiglia|mamma|papà|nonna|nonno|fratello|sorella|collega|asporto)\b/iu;
  // A short place, location and food fragment must have both a named
  // food business and a recognizable public location before a new query.
  const cafeLine=t.match(/^([\p{L}' &.-]{3,48}?)\s*(?:, *| in | ad? )([\p{L}' -]{2,27})\s*[:,—]\s*([^,;:?!]{2,58})$/iu);
  if(cafeLine&&/(?:^| )(?:coffee|caffè|caf[eé]|bakery|deli|pasticceria|gelateria|forno|panificio|panetteria|bar|roasters)(?: |$)/iu.test(cafeLine[1])&&
    wheres.test(cafeLine[2])&&cafeLine[2].match(wheres)?.[0]===cafeLine[2]&&!privatePlace.test(cafeLine[2])){
    const local=classify(cafeLine[1],cafeLine[3].replace(lead,''),cafeLine[2]);
    if(local)return local;
  }
  const cafeJp=t.match(/^([ぁ-龯ァ-ヿ]{2,8})[・、]([^、。 ]{0,32}?(?:パン屋|パン店|喫茶店|喫茶|ベーカリー|カフェ|珈琲|コーヒー)[^、。 ]{0,14})の([^、。 ]{2,30})$/u);
  if(cafeJp&&cafeJp[1].match(wheres)?.[0]===cafeJp[1])return classify(cafeJp[2],cafeJp[3],cafeJp[1]);
  // Two bounded local-language fragments can preserve a named eatery
  // without passing addresses, names of companions or an entire caption.
  const cityOnly=s=>!!s&&s.match(wheres)?.[0]===s;
  // Local place names enter shorthand only as complete tokens. Never
  // treat an arbitrary Japanese name as the town in a three-word note.
  const jpTown=s=>cityOnly(s)||/^(?:札幌|函館|青森|盛岡|仙台|秋田|山形|福島|水戸|宇都宮|前橋|さいたま|千葉|横浜|川崎|新潟|富山|金沢|福井|甲府|長野|松本|岐阜|高山|静岡|浜松|名古屋|津|大津|京都|大阪|神戸|奈良|和歌山|鳥取|松江|岡山|広島|山口|徳島|高松|松山|高知|福岡|佐賀|長崎|熊本|大分|宮崎|鹿児島|那覇)市?$/u.test(s);
  const jpShop=/(?:喫茶|茶房|珈琲|コーヒー|カフェ|パン店|パン屋|パン工房|パン工場|パン舗|ベーカリー|茶屋|洋菓子|食堂|製菓|製パン|菓子店|菓子舗|蕎麦|そば処|うどん店|寿司店|鮨店|ラーメン|らーめん|レストラン|パティスリー)/u;
  const privateJp=/店員|スタッフ|本人|客|友達|知人|学校|先生|さん|待ち合わせ|宛|同僚|職場|家族|支払|会計|住所|送金|番号|電話|自宅|会社|持ち帰り|割り勘|予約|連絡|彼氏|彼女|様|家で|病院|一緒|友人|勤務|店長|メモ|暗証|宿泊|番地|アパート|マンション/u;
  // A suffix like パン alone cannot make an arbitrary person's
  // name or note suitable for a public request.
  const jpFood=/^(?:(?:ホット|アイス|チーズ|ハム|たまご|タマゴ|卵|小倉|バター|あん|カレー|メロン|食|塩|クリーム|イチゴ|いちご|チョコ|チョコレート|ミルク|ブレンド|カフェ|抹茶|ほうじ茶|ロイヤル|プレーン|フレンチ|モーニング|野菜|玉子|ミニ|バナナ|マロン|ショート|レモン|フルーツ|海鮮|天|天ぷら|ざる|肉|鶏|牛|豚|醤油|味噌|とんこつ|豚骨|コーヒー|和風|五目|小|大|中) *){0,3}(?:トースト|サンド|ケーキ|クッキー|クロワッサン|ラテ|パン|カプチーノ|コーヒー|ココア|ソーダ|パフェ|プリン|シュークリーム|紅茶|カレー|オムライス|ジュース|マフィン|ドーナツ|チョコ|珈琲|抹茶|茶|チョコレート|ミルク|アイス|フロート|エスプレッソ|ベーグル|タルト|大福|団子|どら焼き|餅|もなか|最中|メロンパン|ざる|そば|蕎麦|うどん|ラーメン|らーめん|丼|寿司|定食)(?:セット|プレート|[一二三\d]個|[一二三\d]杯| 半分|半分|のみ)?$/u;
  // In 「市、喫茶…で…」 the first token is the city, not a
  // business. Keep purchase verbs and item counts inside the diary.
  const jpOrder=t.match(/^([一-龯ぁ-ん]{2,8})(?:の|、| ) *([一-龯ぁ-ヿー]{2,32})(?:で|にて) *([一-龯ぁ-ヿー]{2,28}?)(?:を)?(?:[一二三1-9](?:個|杯|つ|枚|本)|半分)?(?:買った|買いました|飲んだ|飲みました|食べた|食べました|頼んだ|頼みました|注文した|注文しました)?$/u);
  if(jpOrder&&jpTown(jpOrder[1])&&jpShop.test(jpOrder[2])&&privateJp.test(t))return;
  if(jpOrder&&jpTown(jpOrder[1])&&jpShop.test(jpOrder[2])&&jpFood.test(jpOrder[3])){
    const order=classify(jpOrder[2],jpOrder[3],jpOrder[1]);
    if(order)return order;
  }
  // A place with two で clauses used to become a venue named
  // after the town, with the visit itself as the order.
  const jaLine=t.replace(/^(?:(?:今日|昨日|きょう)の?)?(?:朝食|昼食|夕食|お昼|ランチ|ディナー|おやつ)(?:は|に) */u,'')
    .replace(/。 *(?:ミルク|砂糖|氷|シロップ)(?:は|を)?(?:入れなかった|抜き|なし)$/u,'')
    .replace(/^([^。]{2,24})。 *([一-龯ぁ-ん]{2,8}の[^。、]{2,32})で(?:買った|買いました|注文した|食べた|飲んだ)?$/u,'$2で$1')
    .replace(/^([一-龯ぁ-ん]{2,8})で(?:お茶|ランチ|朝食|昼食|夕食|食事)した(?:とき|時)、 */u,'$1の');
  const placeOrder=jaLine.match(/^([一-龯ぁ-ん]{2,8})(?:の|・|、) *([一-龯ぁ-ヿーa-zA-Z]{2,30})(?:で|にて) *(?:買った|頼んだ|注文した)?([ァ-ヿー]{2,24}?)(?:を)?(?:[一二三1-9](?:個|杯|つ|枚|本)|半分)?(?:買った|買いました|飲んだ|飲みました|食べた|食べました|頼んだ|頼みました|注文した|注文しました)?$/u);
  if(placeOrder&&jpShop.test(placeOrder[2])&&jpTown(placeOrder[1])){
    if(privateJp.test(t)||/氏|夫|妻|ママ|パパ|メモ|アドレス|トモダチ|ナマエ|サン|センセイ/u.test(placeOrder[3]))return;
    // Keep non-food katakana phrases, names and payment details local.
    if(/^(?:チーズ|バター|ミルク|フルーツ|レモン|イチゴ|ゼリー|ミックス|ブレンド|アイス|ホット|コーヒー|カフェ|モカ|チョコ|クリーム|アップル|チョコレート|ハム|タマゴ|ロイヤル|オレンジ|ソフト|サラダ|ショート|メロン|マロン|ハニー|アーモンド){0,3}(?:サンド|パン|クリーム|アイス|フロート|ポンチ|ジュース|ココア|ラテ|ソーダ|コーヒー|オー?レ|ティー|ビスコッティ|ショコラ|パフェ|プリン|ケーキ|タルト|パスタ|スパゲティ|ナポリタン|グラタン|トースト|クッキー|クロワッサン)$/u.test(placeOrder[3]))
      return classify(placeOrder[2],placeOrder[3],placeOrder[1]);
  }
  // Do not mistake a shopping verb for a dish. A single explicit
  // location and an unambiguous food name can stand on their own.
  const bought=jaLine.match(/^([一-龯ぁ-ん]{2,8})の([一-龯ぁ-ヿーA-Za-z ]{2,32})で(?:買った|購入した|注文した)([一-龯ぁ-ヿー]{2,28}?)(?:を)?(?:[一二三1-9](?:個|杯|つ|枚|本)|半分)?(?:食べた|食べました|飲んだ|飲みました)?$/u);
  if(bought&&jpShop.test(bought[2])&&!privateJp.test(t)){
    if(jpTown(bought[1])&&jpFood.test(bought[3]))return classify(bought[2],bought[3],bought[1]);
    return;
  }
  const words=t.split(' ');
  if(words.length>=3&&words.length<=5&&/^[ぁ-龯ァ-ヿー ・a-zA-Z0-9]+$/u.test(t)){
    const cityIndex=[0,1,words.length-1].find(i=>jpTown(words[i]));
    if(cityIndex!=null){
      const [shop,...parts]=words.filter((_,i)=>i!==cityIndex);
      const dish=parts.join(' ').replace(/(?:を)?(?:食べた|飲んだ|食べました|飲みました|注文した|です)$/u,'');
      const bounded=parts.length===1||parts.slice(0,-1).every(w=>/^(?:アイス|ホット|ミニ|大|中|小|チーズ|チョコ|ミルク|プレーン|ブレンド|モーニング|バター|ハム|卵|半分|[一二三\d][個枚杯])$/u.test(w))||
        parts.length===2&&/^(?:半分|[一二三\d][個枚杯])$/u.test(parts[1]);
      if(bounded&&jpShop.test(shop)&&!privateJp.test(t)&&jpFood.test(dish)){
        const parsed=classify(shop,dish,words[cityIndex]);
        if(parsed)return parsed;
      }
    }
  }
  // City-first diary entries still need a named public shop and a
  // recognisable order. A second phrase about a companion is not food.
  const cityCafe=input.match(/^(?:ad? )?([\p{L}' -]{2,25}?)(?:, *| )(?:(?:al|alla|da|dal|dalla|presso) |all')?((?:bar|caffè|panetteria|pasticceria|gelateria|panificio|torrefazione|forno|paninoteca|bistrot) [\p{L}' &.-]{2,36}?)(?:[:,] *| (?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto|comprato) )([^,.;:!?]{2,50})$/iu);
  const incidentalIt=/\b(?:da|a|con|per|via|viale|presso|insieme|vicino|piazza|prenotazione|indirizzo|regalo|festeggiato|destinatario|cliente|cameriere|signor[ae]?)\b/iu;
  const itOrder=input.replace(/ da asporto$/iu,'').replace(/^(?:colazione|pranzo|cena|merenda) ad? ([\p{L}' -]{2,24}), */iu,'$1, ')
    .replace(/(?:, *| e )(?:senza (?:zucchero|latte|panna|burro|salsa|formaggio)|ne ho (?:mangiat[oaie]|bevut[oaie]) (?:la )?metà)$/iu,'');
  // Normalize a final city separated by a comma, and the locality in
  // “al [business] di [city] ho …”. Keep the unmodified caption for
  // serving, omissions and meal calculations outside this lookup.
  const normalizedOrder=itOrder.replace(/, *([\p{L}' -]{2,26})$/u,(m,city)=>cityOnly(city)?' di '+city:m)
    .replace(/^(?:al |alla |all'|da |dalla |presso (?:il |la |l')?)((?:bar|caffè|pasticceria|gelateria|trattoria|ristorante|osteria|pizzeria|panificio|forno|paninoteca) [\p{L}' &-]{2,34}?) (?:di|a|in) ([\p{L}' -]{2,25}?),? ((?:ho|abbiamo) (?:preso|mangiato|ordinato|scelto|bevuto) .+)$/iu,
       (m,shop,city,order)=>cityOnly(city)?city+', '+shop+'. '+order:m);
  const cityMeal=normalizedOrder.match(/^ad? ([\p{L}' -]{2,25}?),? (?:ho|abbiamo) (?:preso|mangiato|ordinato|scelto|bevuto) ([\p{L}' -]{2,47}?) (?:al |alla |all'|da |dalla |presso (?:il |la |l')?)((?:bar|caffè|pasticceria|gelateria|trattoria|ristorante|osteria|pizzeria|panificio|forno|paninoteca) [\p{L}' &-]{2,34})$/iu);
  const listed=normalizedOrder.match(/^([\p{L}' -]{2,25}), *((?:bar|caffè|pasticceria|gelateria|trattoria|ristorante|osteria|pizzeria|panificio|forno|paninoteca) [\p{L}' &-]{2,34})[.:,] *(?:a (?:pranzo|cena|colazione) )?(?:ho|abbiamo) (?:preso|mangiato|ordinato|scelto|bevuto) ([\p{L}' -]{2,47})$/iu);
  const atPlace=normalizedOrder.match(/^([\p{L}' -]{2,47}?) (?:al |alla |all'|da |dalla |presso (?:il |la |l')?)((?:bar|caffè|pasticceria|gelateria|trattoria|ristorante|osteria|pizzeria|panificio|forno|paninoteca) [\p{L}' &-]{2,34}?) di ([\p{L}' -]{2,25})$/iu);
  const located=cityMeal?[cityMeal[1],cityMeal[3],cityMeal[2]]:listed?listed.slice(1):atPlace?[atPlace[3],atPlace[2],atPlace[1].replace(lead,'')]:null;
  if(located&&cityOnly(located[0])){
    const [town,shop,order]=located;
    // A recognised filling in a closed food list is not a companion's
    // name. Leave any other "con", including one in the venue, blocked.
    const checked=s=>menuDishes(order)?s.replace(/\b(panin[oi]) con (mozzarella|pomodoro|tonno|salame|mortadella)\b/giu,'$1 $2'):s;
    if(privatePlace.test(located.join(' '))||incidentalIt.test(shop+' '+checked(order))||/\b(?:con|per|amici|persona|omaggio|prenotat[oaie]|consegna|cliente|strada|codice|ospite|signor|lei|lui)\b/iu.test(checked(input)))return;
    if(menuName(counted(order))||/\b(?:focaccia|dolce|torta|panin[oi]|cappuccino|cornett[oi]|brioche|caffè|cioccolata|pasta|pizza|minestr[ae]|zuppa|tagliatelle|risotto|lasagne|spaghetti|gnocchi|raviol[oi]|bistecca|gelato|granita|tortellini|sfogliatell[ae]|cannol[oi]|tiramisù)\b/iu.test(order)){
      const parsed=classify(shop,order,town);
      if(parsed)return parsed;
    }
  }
  // Never query a mealtime as if it were a dish or a private host
  // as if they were an established public business.
  if(/^(?:colazione|pranzo|cena|merenda) da [^,]+, /iu.test(input)&&!business.test(input.split(',')[0]))return;
  if(cityCafe&&cityOnly(cityCafe[1])&&!privatePlace.test(input)&&!incidentalIt.test(cityCafe[2])){
    const order=counted(cityCafe[3].replace(lead,''));
    if(menuName(order)||/^(?:caffè|cappuccino|granita|cioccolata calda|cornett[oi]|brioche|cannol[oi]|focacc(?:ia|e)|panin[oi]|sfogliatell[ae]|pizzett[ae]|gelato|ciambell[ae]|babà)(?: (?:alla|al|alle) (?:crema|panna|pistacchio|cioccolato|mandorla|limone|nocciola))?$/iu.test(order)){
      const parsed=classify(cityCafe[2],order,cityCafe[1]);
      if(parsed)return parsed;
    }
  }
  const shortItalian=input.replace(lead,'').match(/^([^,.;:!?]{2,56}?) (?:a(?:l|lla|llo)|all'|presso (?:la|il)|da(?:l|lla)?|di) ((?:bar|caffè|panetteria|pasticceria|gelateria|panificio|torrefazione|forno|paninoteca|bistrot) [\p{L}' &.-]{2,36}?) (?:ad?|di|in|,) ([\p{L} '-]{2,28})$/iu);
  if(shortItalian&&cityOnly(shortItalian[3])&&!privatePlace.test(shortItalian[1]+' '+shortItalian[2])&&!incidentalIt.test(shortItalian[1]+' '+shortItalian[2])&&
     /\b(?:caffe|caffè|tè|latte|cappuccino|espresso|sandwich|panino|cioccolata|cornetto|brioche|toast|focaccia|gelato|croissant|spremuta|sfogliatella|tramezzino|biscotto|torta|pane|cannolo|maritozzo|granita|ciambell[ae]|babà|zeppol[ae]|bombolon[ei]|pizzett[ae]|arancin[oaie]|bigné|tiramisu|tiramisù)(?: |$)/iu.test(shortItalian[1])){
    const parsed=classify(shortItalian[2],shortItalian[1],shortItalian[3]);
    if(parsed)return parsed;
  }
  if(shortItalian&&/\b(?:per|insieme|indirizzo|regalo|destinatario|cliente)\s+\p{L}/iu.test(shortItalian[1]))return;
  const firstPlace=input.match(/^(?:al(?:la)?\s+|all'|da(?:l|lla)?\s+|presso (?:la |il |l')?)((?:trattoria|ristorante|pizzeria|osteria|tavola calda|gelateria|piadineria|paninoteca|braceria|bistrot|bar|caffè|pasticceria|panificio|panetteria|forno|torrefazione|locanda)\s+[\p{L}\p{N} &'’.-]{2,40}?)\s+ad?\s+([\p{L}][\p{L}' -]{1,30}?),?\s+(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)\s+([^,;.!?]{2,78})(?:,\s*(?:porzione (?:abbondante|grande|piccola|normale)|senza [\p{L} ]{1,20}))?$/iu);
  if(firstPlace){
    if(privatePlace.test(firstPlace[2]))return;
    return classify(firstPlace[1],firstPlace[3],firstPlace[2]);
  }
  const visit=input.match(/^(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)\s+([^,;.!?]{2,78})\s+(?:presso (?:la |il |l')?|da(?:l|lla)?\s+|al(?:la)?\s+|all')((?:trattoria|ristorante|pizzeria|osteria|tavola calda|gelateria|piadineria|paninoteca|braceria|bistrot|bar|caffè|pasticceria|panificio|panetteria|forno|torrefazione|locanda)\s+[\p{L}\p{N} &'’.-]{2,40}?)\s+ad?\s+([\p{L}][\p{L}' -]{1,30})(?:,\s*(?:porzione (?:abbondante|grande|piccola|normale)|senza [\p{L} ]{1,20}))?$/iu);
  if(visit){
    if(privatePlace.test(visit[3]))return;
    const named=classify(visit[2],visit[1],visit[3]);if(named)return named;
  }
  // A later explicit “da … a …” can follow a preparation such as
  // “alla griglia”. Keep the whole dish, even for unlisted towns.
  const served=input.match(/^(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)\s+([^,;.!?]{2,64}\s+alla\s+[\p{L}' -]{2,24})\s+(?:da|presso)\s+([\p{L}\p{N} &'’.-]{3,45}?)\s+ad?\s+([\p{L}][\p{L}' -]{1,30})$/iu);
  if(served){
    if(privatePlace.test(served[2]+' '+served[3])||/\b(?:me|lui|lei|noi|loro|zia|zio|te|tuo|tua|nostro|nostra)\b/iu.test(served[2]))return;
    return classify(served[2],served[1],served[3]);
  }
  // Italian place-first and dish-first captions. Resolve the complete
  // restaurant anchor last, so 'alla' can still describe the preparation.
  const town=input.match(/^ad? ([\p{L}' -]{2,30}?),? (?:ho|abbiamo) (?:preso|mangiato|ordinato|scelto) (.{2,70}) (?:da|presso) (.{2,50})$/iu);
  if(town){
    if(privatePlace.test(town[3]+' '+town[1]))return;
    return classify(town[3],town[2],town[1]);
  }
  const category=input.match(/^(.{2,67}?)\s+(?:(?:a pranzo|a cena)\s+)?(?:della |del |dell'|alla |al |all'|presso (?:la |il |l')?)((?:trattoria|ristorante|pizzeria|osteria|tavola calda|gelateria|piadineria|paninoteca|braceria|bistrot|bar|caffè|locanda)\s+[\p{L}\p{N} &'’.-]{2,40}?)\s+ad?\s+([\p{L}][\p{L}' -]{1,30})$/iu);
  if(category){
    if(privatePlace.test(category[3]))return;
    return classify(category[2],category[1].replace(lead,''),category[3]);
  }
  const italian=input.match(/^(?:ho|abbiamo) (?:preso|mangiato|ordinato|scelto) (.{2,66}) (?:da|presso) ([\p{L}\p{N} &'’.-]{2,42}?) ad? ([\p{L}][\p{L}' -]{1,30})$/iu);
  if(italian){
    if(privatePlace.test(italian[2]+' '+italian[3]))return;
    return classify(italian[2].replace(/^I /u,''),italian[1],italian[3]);
  }
  const portuguese=input.match(/^(?:na|no|em) (.{2,48}?) (?:na|no|em) ([\p{L}' -]{2,28}),? (?:comi|pedi|tomei) (?:uma? )?(?:mei[oa] )?([^,;.]{2,70})/iu);
  if(portuguese)return classify(portuguese[1],portuguese[3].split(/\s+sem\s+/iu)[0],portuguese[2]);
  const filipino=input.match(/^sa (.{2,46}?) ng (.{2,40}),\s*(?:kalahati(?: lang)? ng |isang |dalawang )?(.{2,70}?) ang (?:kinain|inorder) (?:ko|namin)(?:$|[.!])/iu);
  if(filipino&&/\b(?:bar|café|cafe|grill|restaurant|cocina|kitchen|bistro|diner|pub|bakery)\b/iu.test(filipino[1])&&wheres.test(filipino[2]))return classify(filipino[1],filipino[3],filipino[2]);
  const fromStore=t.match(/^(?:kumain ako ng|umorder ako ng|nag-order ako ng) (.{2,72}?) sa (.{2,42}?) sa ([\p{L}' -]{2,28}),\s*([\p{L}' -]{2,25})$/iu);
  if(fromStore&&wheres.test(fromStore[4]))return classify(fromStore[2],fromStore[1],fromStore[3]+' '+fromStore[4]);
  const german=t.match(/^(?:Im |In der |Beim |Bei )?(.{2,52}?)\s+in\s+(\p{L}[\p{L}' -]{1,26}?)\s+(?:hatte|aß|ass|bestellte|nahm)\s+ich\s+(?:(?:ein|eine|einen|den|der|das|die)\s+)?(.{2,98})$/iu);
  if(german){
    const found=classify(german[1].replace(/^(?:im|bei|beim) /i,''),german[3],german[2]);
    if(found)return found;
  }
  const locationTail=t.match(/^(.{3,44}?)\s+(?:in|at)\s+([\p{L} '-]{2,29}),\s*([\p{L} '-]{2,23})[.!]\s+(.{2,110})$/iu);
  if(locationTail&&!/\b(?:from|with|and|of)\b/i.test(locationTail[1])){
    const order=locationTail[4].replace(lead,'').replace(/^(?:half|one|quarter|a|two)\s+(?:of |a |an )?(?:pounds?|ounces?|lb|servings?|orders?)\s+of\s+/i,'');
    const found=classify(locationTail[1],order,locationTail[2]);if(found)return found;
  }
  if(/\s(?:from|at|da|dal)\s/i.test(t)&&/\sin\s[^,]+,\s*[\p{L} '-]{2,24}[.]?$/iu.test(t)){
    const named=t.match(/^(.+?)\s+(?:from|at|da|dal)\s+([^,]{2,62})\s+in\s+([\p{L} '-]{2,30}),\s*[\p{L} '-]{2,24}[.]?$/iu);
    if(named){
      const found=classify(named[2],named[1].replace(lead,''),named[3]);if(found)return found;
    }
  }
  const restaurantFirst=t.match(/^(.{2,56}?)\s+(?:in|en|sa)\s+([^,.]{2,34}),\s*(?:(?:no[.]?|number|item|#)\s*\d{1,3},?\s*)?(.+)$/iu);
  if(restaurantFirst&&!lead.test(t)&&!/(?:^| )(?:from|avec|con|by|plus|out of|of|presso) /iu.test(restaurantFirst[1])&&!connector.test(t)&&!/[,.]/.test(restaurantFirst[1])&&!/^(?:sin|con|no|senza|exclude|without|keine|not|except|hold|pas)\b/i.test(restaurantFirst[3])){
    const guess=classify(restaurantFirst[1],restaurantFirst[3],restaurantFirst[2]);if(guess)return guess;
  }
  const order=t.match(connector);
  if(order&&order.index>=2){
    const meal=t.slice(order.index+order[0].length).replace(lead,'');
    const venue=t.slice(0,order.index);
    if(meal&&venue!==t&&(!lead.test(venue)))return classify(venue,meal);
  }
  // で is also the start of です and でした. A payment or takeaway
  // statement has no public dish and cannot supply a venue query.
  if(/割り勘|会計|支払い|支払った|持ち帰りです|領収書|現金です|お釣り|クレジットカード/u.test(t))return;
  const jp=t.match(/^(.{2,60}?)(?:で(?!す(?:[よねか]|$)|した(?:[よねか]|$))|に行って[、 ]*|にて|へ行き[、 ]*|に行き[、 ]+)(.{1,110})$/u);
  if(jp&&foreign.test(jp[1])){
    const names=jp[2].replace(/^[、, ]+/u,'').replace(/^看板の/u,'').split(/(?:を)?(?:頼ん|頼み|食べ|注文|いただ|飲ん|飲み|お願いします|にした|にしました|でした)|。/u)[0];
    const d=menuDishes(names)?names:names.split(/[、,]/u)[0];
    if(/^(?:す|した|しょう|したよ|すね|すよ|すか|注文|割り勘|会計|支払|支払い|持ち帰り|店内|テイクアウト)$/u.test(d))return;
    return classify(jp[1],d.replace(/です(?:よ|ね)?$/u,''));
  }
  const start=input.replace(lead,'');
  const from=start.match(verb);
  if(from&&from.index>0&&(input!==start||(!chosen.test(input)&&/^(?:from|at|chez|presso|da|dal|sa)\s/iu.test(from[0].trimStart())))){
    return classify(start.slice(from.index+from[0].length),start.slice(0,from.index));
  }
  // Menu captions can give the venue, followed by a colon or dash.
  const split=t.match(/^(.{2,72}?)(?:\s+[-–—]\s+|[：:]\s*)(.{2,100})$/u);
  if(split&&(/\b(?:restaurant|menu|cafe|trattoria|pizzeria|bistro|steakhouse|ristorante|kitchen|deli|burger|bar|grill|izakaya|ramen|café)\b/iu.test(split[1])||wheres.test(split[1])||t!==input))return classify(split[1],split[2].replace(lead,''));
  if(photoHint&&typeof photoHint==='string'&&photoHint.length<=90&&!isSensitive(photoHint.replaceAll('|',' '))){
    const raw=photoHint.split(/\s*[|:·–—]\s*/);
    if(raw.length>1&&raw[0].length>=2)return classify(raw[0],namesOnly(start)||raw[1]);
    if(start&&raw.length===1&&raw[0].length>=2&&!lead.test(raw[0]))return classify(raw[0],start);
  }
}
export function queryFor(intent){
  if(!validateIntent(intent))return;
  const {venue,area,dish,kind}=intent;
  const label=venue+' '+area+' '+dish;
  const jp=/[ぁ-ヿ一-龯]|\bjapan\b/i.test(label);
  const it=/\b(?:italia|italy|milan|milano|roma|firenze|napoli|torino|bologna|venezia|trattoria|piadineria|pizzeria|osteria)\b/i.test(label);
  const words=kind==='product'?(jp?'栄養成分 公式':it?'valori nutrizionali':'nutrition facts'):(jp?'メニュー':it?'menù':'menu');
  return [venue,area,dish,words].filter(Boolean).join(' ');
}
