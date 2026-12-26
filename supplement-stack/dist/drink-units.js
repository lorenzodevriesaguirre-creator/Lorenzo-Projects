// A stop signal only. No unit conversion or product inference. Run before the
// general mass resolver, which otherwise treats bare ounces as weight.
// A conjunction alone can be part of a food name, as in coffee and walnut cake.
const separate=/[+;、。\n]|(?<!\d),|,(?!\d)|(?:\s+(?:and|&|plus|with|in|e|con)\s+|と)(?=[^,;+\d]{0,45}\d)/iu;
const addition=/ (?:with|con) (?:(?:whole |oat |soy |skim |almond )?milk|sugar|cream|latte|zucchero)(?: (?:and|e) (?:sugar|zucchero))?$/u;
const numericOz=/(?<![a-z0-9.])(?:\d+ +\d+[⁄/]\d+|\d+(?:[.,]\d+|[⁄/]\d+)?|[.]\d+)\s*(?:[-‐‑]\s*)?(?:ounces?|oz\.?|オンス)(?![a-z])/iu;
const explicitMass=/(?:\b(?:weighed|weighing|mass|weight|net wt|wt|peso|pesato|pesata)\b|重量|重さ|質量)/iu;
// Whole phrases, so coffee cake, green tea powder, milk chocolate, powdered
// milk, espresso beans, bread and water chestnuts cannot become beverages.
const english=/^(?:(?:a|an|the|my|one|of|cup|glass|bottle|can|mug|small|medium|large|regular|plain|hot|cold|fresh|freshly|brewed|drip|filter|filtered|reconstituted|black|green|white|herbal|oolong|matcha|iced|decaf|decaffeinated|caffeinated|unsweetened|sweetened|sugar[- ]free|whole|low[- ]?fat|reduced[- ]fat|non[- ]?fat|skim|skimmed|semi-skimmed|fat[- ]?free|lactose[- ]free|[0123](?:\.\d+)?%|dairy|oat|almond|soy|soya|rice|coconut|cashew|goat|chocolate|strawberry|vanilla|banana|orange|apple|pineapple|grape|grapefruit|tomato|cranberry|carrot|fruit|vegetable|lemon|lime|sparkling|still|mineral|tap|bottled|canned|diet|japanese|malt|milk|coffee|caffe|caffè|cafe|café|double|single|protein|whey) )*(?:coffee|cold brew|espresso|americano|latte|cappuccino|macchiato|mocha|hot chocolate|hot cocoa|tea|sencha|hojicha|mugicha|genmaicha|milk|soymilk|oatmilk|juice|nectar|water|lemonade|soda|cola|seltzer|energy drink|sports drink|soft drink|milkshake|smoothie|shake|beer|wine|red wine|ginger ale)$/u;
const italian=/^(?:(?:un|una|del|di|il|della|bicchiere|tazza) )*(?:caff[eè](?: (?:americano|macchiato|freddo|decaffeinato|espresso))?|caff[eè] ?l{1,2}atte|cioccolata calda|latte(?: (?:macchiato|intero|scremato|parzialmente scremato|di soia|di avena|d'avena|di mandorla))?|t[eè](?: (?:verde|nero|freddo))?|acqua(?: (?:naturale|frizzante))?|succo (?:di (?:frutta|mela|arancia)|d'arancia)|vino(?: (?:bianco|rosso))?|birra)$/u;
const japanese=/^(?:無糖|加糖|ホット|アイス|ブラック|ドリップ|缶|普通|低脂肪|無脂肪|調製|無調整|ミルク入り|砂糖入り|牛乳入り|日本の)*(?:コーヒー(?:牛乳|飲料)?|珈琲|カフェ[・ ]?ラテ|カフェ[・ ]?オ[・ ]?レ|エスプレッソ|アメリカーノ|カプチーノ|ラテ|抹茶ラテ|ミルクティー|ほうじ茶ラテ|ホットチョコレート|ホットココア|紅茶|お茶|緑茶|せん茶|煎茶|ほうじ茶|焙じ茶|玄米茶|麦茶|ウーロン茶|牛乳|ミルク|豆乳|アーモンドミルク|オーツミルク|ココナッツウォーター|水|炭酸水|ミネラルウォーター|(?:オレンジ|りんご|リンゴ|ぶどう|トマト|野菜)?ジュース|コーラ|ソーダ|ビール|ワイン)$/u;
export function ambiguousDrinkOunces(text){
  if(typeof text!=='string'||text.length>2500)return false;
  const normalized=text.normalize('NFKC').toLowerCase().replace(/[’‘]/gu,"'");
  if(!/(?:ounces?|oz|オンス)/u.test(normalized))return false;
  for(const part of normalized.split(separate)){
    const amount=numericOz.exec(part)?.[0];
    if(!amount||!/[1-9]/.test(amount)||explicitMass.test(part))continue;
    const name=part.trim().replace(/^(?:(?:for )?(?:breakfast|lunch|dinner|a snack)[:,]? +)?(?:i (?:had|ate|drank|got|ordered)|ho (?:preso|bevuto|mangiato)) +/u,'')
      .replace(/^\d+\s*[x×]\s*/u,'').replace(amount,' ').replace(/[(] *[)]/gu,' ')
      .replace(/(?:を)?(?:飲んだ|飲みました)\s*$/u,'').replace(/[.!。]+$/u,'').trim().replace(/\s+/gu,' ').replace(addition,'');
    // A fresh citrus juice alias can also be a weighed ingredient. Ask before converting bare oz.
    if(/^(?:of )?fresh(?:ly)?[- ]squeezed (?:lemon|lime) juice$|^(?:di )?succo di (?:limone|lime)(?: fresco| (?:appena )?spremuto)?$/u.test(name))return true;
    if(english.test(name)||italian.test(name)||japanese.test(name))return true;
  }
  return false;
}
