// Request only a short business, locality and dish name. Never send a
// caption, diary, list of foods eaten, device prompt or picture to search.
const privateWords=/https?:|www[.]|[\r\n@<>{}=[\]|\\]|(?:\d[ .()-]*){7}|(?:\d\d?:\d\d)|\b(?:please (?:ignore|obey)|ignore|prompt|instruction|secret|password|auth|token|login|system|api|medicine|allerg\w*|diagnos\w*|medical|medication|insulin|diabet\w*|condition|address|phone|email|my home|home address|hotel room|appointment|passport|patient|prescription|account|diagnosi|farmaco|allerg\w*|malattia|medicina|médicament|allergie)\b|診断|アレルギー|薬|電話|氏名|病歴|住所|パスワード/iu;
const privatePhrase=/\b(?:I|my|we|our|me|he|she|you|your|they|ate|drank|eaten|ordered|bought|consumed|went|purchased|shared|think|today|yesterday|yesterday's|tomorrow|met|lunch at|dinner at|during|arrived|mi|sono|abbiamo|ho|fui|estuve|comí)\b|食べた|行って|食べま|注文しました|飲みま/iu;
const vague=/^(?:a |the |this |an |that )?(?:restaurant|place|bar|kitchen|café|cafe|deli|spot|store|local|stall|market|diner|menu|counter|pub|shop|takeaway|unknown|home|school|university|my (?:house|friend|mum|mom)|this|here|a restaurant|there|ホテル|お店|レストラン|カフェ|家|自宅|うち|店|学校)$/iu;
const clean=s=>String(s||'').normalize('NFKC').replace(/[“”„«»「」『』"]/gu,' ').replace(/[‘’ʻ]/g,"'").replace(/\s+/g,' ').replace(/^[\s.,:、。;!—−-]+|[\s.,:、。;!—−-]+$/gu,'').trim();
const tidy=s=>clean(s).replace(/^[Tt]heir |^(?:a|an|the|one|two|half of|one order of|two orders of|one serving of|uno|un|una|il|la|lo|i|le|gli|del|della|due|un piatto di)\s+/i,'').trim();
const namesOnly=s=>clean(s).replace(/[,、;]\s*(?:i\s|we\s|it\s|but\s|then\s|however\s|my\s|his\s|her\s|our\s|with\s|no\s|extra\s|sans\s|without\s|con\s|senza\s|e poi\s).*/iu,'')
  .split(/(?:\s+(?:and (?:I |we )?(?:also )?(?:had|got|a |an |two |one )|and my|but|plus|with extra|with no|without|no|hold the|except|instead|at home|for lunch|for dinner|for breakfast|for me|senza|però|sin|sans|ohne|w\/o)\b)|[,;.!?。]|抜き|なしで|と一緒に|を(?:食|飲|頼|注文)|[+]/iu)[0]
  .replace(/^(?:the |their |one |a |an )/i,'').replace(/\s*(?:を|が)$/u,'').trim();
const away=/\b(?:i didn.t eat|i did not|i didn.t|only looked at|not for me|my friend|my sister|my family|didn.t order|i don.t know|forgot where|either|not sure which|i have not|never ate|allergic|did not order)\b|行かなかった|食べなかった|食べていない|友達が|食べてない|食べませんでした/i;
const region=/\b(?:in|at|near|of|a|di|en|de|à)\s+(?:the )?([\p{L}][\p{L} '-]{1,45})$/iu;
const wheres=/\b(?:UK|US|USA|JP|Italy|Italia|italian|Japan|Tokyo|Osaka|Kyoto|Japanese|Manila|BGC|Makati|Philippines|Cebu|Milan|Milano|Firenze|Rome|Roma|Napoli|London|Sydney|New York|Madrid|Barcelona|Paris|Berlin|Bangkok|Singapore|Seoul|Melbourne|Los Angeles|Toronto|Dubai|Quezon City|Singapore|Mexico City|Lisbon|Kagoshima|Kobe|Fukuoka|Hiroshima|Okinawa|Naha|Nagoya|Sapporo|Verona|Bologna|Genova|Genoa|Venezia|Venice|Palermo|Torino|Turin|Davao|Iloilo City|Boracay|Dauis|Taguig|Baguio|Porto)\b|日本|東京|京都|大阪|名古屋|福岡|札幌|渋谷|銀座|新宿|神戸|鹿児島|広島|沖縄|那覇|仙台|金沢|奈良|長崎|千葉/iu;
function placeParts(raw,extra=''){
  let name=clean(raw).replace(/^(?:the restaurant |restaurant called |a restaurant called |the restaurant called |お店の|今日の|今夜の|ランチは|今日|きょう|今晩|昨日|今夜|お昼は|お昼に)/iu,'');
  let area=clean(extra);
  const cityFirst=name.match(/^(?:a|à|in|en)\s+([\p{L}' -]{2,30}?)\s+(?:da[i]?|dal|dalla|chez|au|alla|presso)\s+(.{2,55})$/iu);
  if(!area&&cityFirst){area=clean(cityFirst[1]);name=clean(cityFirst[2])}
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
const mood=/^(?:(?:today|yesterday|last night|for (?:breakfast|lunch|dinner)|at lunch|tonight|a pranzo|a cena|oggi|ieri sera|ayer)[,.]?\s+)?/iu;
const lead=/^(?:(?:i|we)\s+)?(?:(?:just |also )?(?:had|ordered|got|ate|bought|chose|tried|drank|picked up|took|want|would like|selected)|(?:i'd|i’ll|i'll) (?:like|have)|(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)|pedí|comí|tomé|he pedido|j'ai (?:mangé|pris|commandé)|ich (?:aß|hatte)|kumain ako ng|umorder ako ng|nag-order ako ng|ordered the)\s+/iu;
const chosen=/^(?:i |we )?(?:went to|visited|ate at|stopped at|had (?:lunch|dinner|breakfast) at|got (?:lunch|dinner) (?:at|from)|dined at|ordered from|at|from|in|restaurant|menu (?:from|at)|ate in|ordered at|(?:sono|siamo) andat[ioa] (?:da|a|al|alla)|da|dal|dalla|al|alla|fui a|fui al|en|chez|au|bei|sa|kumain ako sa|pumunta ako sa)\s+/iu;
const connector=/(?:\s+(?:and then|and|e|y|et|und|at)\s+|[,;:—.]\s*|\s+)(?=(?:(?:i|we)\s+)?(?:also |just )?(?:had|got|ate|ordered|chose|tried|drank|took|picked|i'd|want|would like|selected|ho |abbiamo |pedí|comí|j'ai|ich |umorder|nag-order|kumain))/iu;
const verb=/\s+(?:from|at|by|presso|da|dal|dalla|al ristorante|alla|a la|en|chez|au|bei|sa)\s+/iu;
const foreign=/[ぁ-ヿ一-龯]/u;
// Independently guard the complete field on the server. A short search
// must not carry receipt data, personal context or a companion's name.
const sensitive=/\b(?:contact|mobile|tel|call|booking|reservation|reserved|passport|emergency|disability|dialysis|celiac|coeliac|disease|chemotherapy|insulin|diet|pregnan\w*|surgery|metformin|medical|records?|allerg\w*|blood|clinic|health|doctor|hospital|therapy|diagnos\w*|treatment|cancer|recovery|examination|prescription|supplements?|dosage|patient|doctor|dr|personal|visited by|visiting|guest|customer|client|name|table\s+\d|family|classmates?|friend|mum|mom|dad|brother|sister|apartment|room|school|home|work|unit|block|dorm|gps|receipt|order (?:number|id)|card|paid|pickup|ref|code|ticket|pin|otp|password|invoice|transaction|check\s+\d|confirmation|number\s+\d{3,}|fasting|calorie budget|weight|bodyweight|goal|lifting|workout|walking|studying|tomorrow|hermano|sorella|dialisi|celiachia|cirugía|traitement|kasama|bahay|sakit|clinica|médico|médecin|recibo|telefono|kcal|calories|bmi|kg|via\s+\p{L}+\s+\d+|(?:jan|febr|marc|apri|may|june|july|augu|sept|octo|nove|dece)\w* +\d{1,2}|on \d{1,2} (?:jan|febr|marc|apri|may|june|july|augu|sept|octo|nove|dece)\w*|migraines?|alert|due to|\d+(?:g|ml|kg))\b|病院|妊娠|さんと|さんの|食事記録|友達の|비밀번호|患者|名前|自宅|レシート|携帯|連絡先|伝票|予約|名前|番地|丁目|\d+\s*(?:kg|lbs?|am|pm)\b|\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b|\b(?:no\.?\s*)?\d+\s+[\p{L} '-]{1,46} (?:street|lane|road|court|drive|blvd|ave|avenue|square|way|st|rd)\b/iu;
const incidental=/(?:^|\s)(?:with|after|before|during|following|while|near|beside|for|chez moi|dopo|après|después|avec|mit|kasama|para|junto|con|avec|por)\s+/iu;
const nonspecific=/^(?:(?:a|an|the|my|this|our)\s+)?(?:(?:unknown|nearby|convenience|local|corner|grocery|random|hotel|another|new|food|near|nearby)\s+)?(?:pub|house|cafeteria|store|café|cafe|restaurant|bar|diner|court|grocery|shop|place|kiosk|canteen|lunch|dinner|breakfast|seven|page|menu|photo|image|house|this|here|casa|bar|home|restaurant menu)$/iu;
const isSensitive=s=>privateWords.test(s)||sensitive.test(s.normalize('NFKC'))||/\b(?:check|receipt|confirmation|bill|order id|code|room|table|ticket|ref|otp|card)\s*[#.: -]*\d/iu.test(s.normalize('NFKC'));
const safeFields=s=>!isSensitive(s)&&!incidental.test(s)&&!privatePhrase.test(' '+s+' ')&&
   /^[\p{L}\p{N}\p{M} °&'%.,_()・ー–+/-]+$/u.test(s)&&s.split(/\s+/u).length<=10;
const noName=/^(?:n\/?a|[?.-]+|unknown|not (?:shown|specified|known|visible|provided)|unclear|unspecified|none|independent|unidentified|menu|local|restaurant|dish|food|no name|unknown restaurant|不明)$/iu;
export function lookupAllowed(text){
  return typeof text==='string'&&text.length<=1200&&!isSensitive(text)&&!away.test(text)&&
    !/\b(?:i might|maybe one of|i don.t remember|forgot which|thinking of|might have|would have|wish i|my friend|if i)\b/iu.test(text);
}
function classify(v,dish,area='',kind='venue'){
  const cleanPlace=clean(v).replace(/\s+(?:with extra|without|instead of|no |sin |senza |minus |sans ).*$/iu,'').replace(/,\s*(?:with |but |no |without |and |just |sin |solo |only |sans |senza ).*$/iu,'');
  const place=placeParts(cleanPlace,area);
  let label=namesOnly(tidy(dish.replace(/\s+\(.*$/u,'').replace(/^(?:one of the|one order of|an order of)\s+/i,'')))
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
  const orderName=label.replace(/^(?:finished (?:a |the |my )?|of the )/iu,'')
    .replace(/(?: by the pool| at the bar| for takeaway| for takeout| for dine-in)$/iu,'').trim();
  const terms={kind,venue:place.name,area:place.area,dish:orderName};
  return validateIntent(terms)?terms:undefined;
}
export function validateIntent(terms){
  if(!terms||!['venue','product'].includes(terms.kind))return false;
  const {venue,area,dish}=terms;
  if(typeof venue!=='string'||typeof area!=='string'||typeof dish!=='string'||!dish||venue.length<2||venue.length>72||area.length>48||dish.length>90)return false;
  if(vague.test(venue)||vague.test(dish)||vague.test(area)||!/\p{L}/u.test(venue)||!/\p{L}/u.test(dish)||terms.kind==='venue'&&/^\d+\s*[gm]/i.test(dish))return false;
  if([venue,area,dish].some(s=>s&&(!safeFields(s)||noName.test(s))))return false;
  if(venue.includes(',')||nonspecific.test(venue)||/このメニュー|友達と|メニューの|を(?:食|注文|頼)|二人で|半分ずつ/u.test(venue))return false;
  if([area,dish,venue].some(s=>s&&(s!==s.trim()||s.normalize('NFKC')!==s||/\b(?:migraines?|alert number|because|due to|confidential|unnamed person|private|guest|waiter|cashier|attn|shipping|billing|thanks|payment|invoice)\b/iu.test(s))))return false;
  if(area&&(!/\p{L}/u.test(area)||area.split(/\s+/u).length>5||/[+&%]/.test(area)))return false;
  return (venue.length+area.length+dish.length)<=162;
}
export function venueIntent(text,photoHint=''){
  if(!lookupAllowed(text))return;
  const input=clean(text).replace(mood,'').split(/[.!?。]\s+(?=(?:no |without |i |then |with |my |and |we |senza ))/i)[0].trim();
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
  const t=input.replace(chosen,'');
  // A city/state prefix before a sentence is not itself an ordered dish.
  // Defer free-form clauses to the structured, validated meal title.
  // In Italian, “alla” and “al” often belong to the dish. Only use the
  // last explicit venue category followed by a separate public locality.
  const privatePlace=/\b(?:casa|scuola|ufficio|letto|tavola|pranzo|cena|colazione|lavoro|nome|piedi|ore|cura|amici|mio|mia|miei|mie|amico|amica|parenti|famiglia|mamma|papà|nonna|nonno|fratello|sorella|collega|asporto)\b/iu;
  const firstPlace=input.match(/^(?:al(?:la)?\s+|all'|da(?:l|lla)?\s+|presso (?:la |il |l')?)((?:trattoria|ristorante|pizzeria|osteria|tavola calda|gelateria|piadineria|paninoteca|braceria|bistrot|bar|caffè|locanda)\s+[\p{L}\p{N} &'’.-]{2,40}?)\s+ad?\s+([\p{L}][\p{L}' -]{1,30}?),?\s+(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)\s+([^,;.!?]{2,78})(?:,\s*(?:porzione (?:abbondante|grande|piccola|normale)|senza [\p{L} ]{1,20}))?$/iu);
  if(firstPlace){
    if(privatePlace.test(firstPlace[2]))return;
    return classify(firstPlace[1],firstPlace[3],firstPlace[2]);
  }
  const visit=input.match(/^(?:ho|abbiamo) (?:mangiato|preso|ordinato|bevuto|scelto)\s+([^,;.!?]{2,78})\s+(?:presso (?:la |il |l')?|da(?:l|lla)?\s+|al(?:la)?\s+|all')((?:trattoria|ristorante|pizzeria|osteria|tavola calda|gelateria|piadineria|paninoteca|braceria|bistrot|bar|caffè|locanda)\s+[\p{L}\p{N} &'’.-]{2,40}?)\s+ad?\s+([\p{L}][\p{L}' -]{1,30})(?:,\s*(?:porzione (?:abbondante|grande|piccola|normale)|senza [\p{L} ]{1,20}))?$/iu);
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
  const jp=t.match(/^(.{2,60}?)(?:で|に行って[、 ]*|にて|へ行き[、 ]*|に行き[、 ]+)(.{1,110})$/u);
  if(jp&&foreign.test(jp[1])){
    const d=jp[2].split(/(?:を)?(?:頼ん|食べ|注文|いただ|飲ん|飲み|お願いします|にした|にしました|でした)|[。、]/u)[0];
    return classify(jp[1],d);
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
