// Parse an explicit amount and package count separately. Only an exact
// manufacturer entry can turn these measurements into a nutrition panel.
import {weighedPackage} from './package-match.js?v=21u';
const markets=[
 ['Japan',/\b(?:japan|japanese)\b|日本(?:の)?/giu],
 ['UK',/\b(?:uk|united kingdom|britain|british)\b/giu],
 ['Germany',/\b(?:germany|german|deutschland|tyskland)\b/giu],
 ['Denmark',/\b(?:denmark|danish|danmark|dänemark)\b/giu],
 ['Italy',/\b(?:italy|italian|italia)\b/giu],
 ['Spain',/\b(?:spain|spanish|españa|espana)\b/giu],
];
// A country stated once for the whole list constrains each lookup. Distinct
// explicitly scoped countries are allowed, never assign a leftover country
// to an unscoped item between two different markets.
export function packageMarkets(entries){
 const countries=entries.map(s=>markets.filter(([,re])=>s.match(re)).map(([market])=>market));
 if(countries.some(a=>a.length>1))return;
 const shared=[...new Set(countries.flat())];
 if(shared.length>1&&countries.some(a=>!a.length))return;
 return countries.map(a=>a.length?'':shared[0]||'');
}
const countWords=new Map(Object.entries({a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,half:.5,quarter:.25,'a quarter':.25,'three quarters':.75,'1/2':.5,'1/4':.25,'3/4':.75,'ein':1,'einen':1,'eine':1,zwei:2,drei:3,vier:4,fünf:5,uno:1,un:1,una:1,dos:2,una_half:.5,'一':1,'二':2,'三':3,'四':4,'五':5,'半分':.5}));
const pack='(?:box(?:es)?|pouches|pouch|bars?|pack(?:et|age)?s?|cartons?|pots?|tubs?|bags?|bottles?|cans?|cups?|becher|packung(?:en)?|flaschen?|flasker?|dåse(?:r)?|bøtter?|bæger|bægre|karton(?:er)?|poser?|pakker?|tafeln?|envases?|barritas?|vasett[oi])';
const count=new RegExp('(?:^|[ ,])('+[...countWords.keys()].join('|')+'|[1-9][0-9]?)(?: of)?(?: a| the)?(?: full| whole| entire)? +(?=(?:'+pack+'(?: |$)|@))','iu');
const wrap=new RegExp('(^| )'+pack+'(?: (?:of|de|di))?(?= |$)','giu');
const perPack=new RegExp('(?:^| )'+pack+'(?= |$)','iu');
const measurement=/(?<![\d.,])(\d{1,5}(?:[.,]\d{1,2})?)\s*(kilograms?|kg|grams?|grammes?|gramos?|gramm|grammi|g|ml|cl|litres?|liters?|l|グラム|ミリリットル)(?![a-z])/giu;
const countOf=text=>countWords.get(text)??Number(text);
function multiply(item,n,packWord=false){
  if(!item||!(n>0&&n<=20)||item.grams*n>20000||item.grams*n<.01)return;
  // A per-100g regional listing establishes no package amount.
  if(n!==1&&!item.barcode&&!packWord)return;
  item.grams*=n;if(item.ml)item.ml*=n;
  if(n!==1)item.note=n+' × '+(item.barcode?'labelled pack':'stated portion')+' · check amount';
  return item;
}
function measurementInfo([,quantity,u]){
 const unit=/^(?:[mc]?l|ミリ)/.test(u)?'ml':'g';
 const amount=Number(quantity.replace(',','.'))*(/^k|^l/.test(u)?1000:u==='cl'?10:1);
 return {unit,amount};
}
function conflictingContainer(s,unit){
 // A yogurt pouch and a pot can have the same title, size and market
 // but different GTINs. A container is not always a removable unit.
 if(/\barla\b/.test(s)){
  const liquid=/\b(?:bottles?|cartons?|cans?|flasker?|flaschen?|karton(?:er)?|dåse(?:r)?)\b/u.test(s);
  const solid=/\b(?:pots?|tubs?|pouch(?:es)?|bøtter?|bæger|bægre|becher)\b/u.test(s);
  if(unit==='g'&&liquid||unit==='ml'&&solid||/\b(?:bars?|tafeln?)\b/.test(s))return true;
  if(/\bpouch(?:es)?\b/.test(s)&&/\b(?:pots?|tubs?|bøtter?|bæger|bægre|becher)\b/u.test(s))return true;
 }
 if(unit==='g'&&/カップ/.test(s))return true;
 if(/\bpouch\b/.test(s)&&/\bpocket pack\b/.test(s))return true;
 return false;
}
function namedPack(title,market,amount,unit,pouch=false){
 if(pouch&&/^arla\b/.test(title)&&!/\bpouch\b/.test(title))title+=' pouch';
 const get=name=>weighedPackage([market,name,amount+unit].filter(Boolean).join(' '));
 const exact=get(title);
 if(exact)return exact;
 // An appended product category is safe only when the rest is the
 // complete title and the manufacturer's own page is in that category.
 if(market&&market!=='Japan')return;
 if(unit==='ml'&&/^meiji .+ ice cream$/.test(title)&&!/\b(?:yogurt|frozen|shake|parfait)\b/.test(title)){
  const item=get(title.replace(/ ice cream$/,''));
  if(item?.url?.startsWith('https://www.meiji.co.jp/products/icecream/'))return item;
 }
 if(unit==='g'&&/^明治\s*[ァ-ヺー]+チョコ(?:レート)?$/.test(title)){
  const item=get(title.replace(/チョコ(?:レート)?$/,''));
  if(item?.url?.startsWith('https://www.meiji.co.jp/products/chocolate/')&&!/\b(?:milk|chocolate)\b/i.test(item.name))return item;
 }
}
// Separate a stated amount consumed from the size of one named pack.
// Both units must be explicit. Do not subtract leftovers or use pack
// counts, a second product, or a range as the amount that was eaten.
function fromPack(s,market,measures){
 const [used,size]=measures.map(measurementInfo);
 if(used.unit!==size.unit||used.amount<.01||used.amount>size.amount||size.amount>20000)return;
 const packType='(?:tub|pot|bottle|cup|carton|can|box|bag|pouch|pack|packet|package|bar|flaske|bøtte|bæger|dåse|karton|pose|pakke|becher|packung|flasche)';
 const container='(?:(?:a|an|the|one|my|en|et|einem|einer) )?@ '+packType;
 const after=new RegExp('^@ (?:of )?(.+?) (?:from|out of|fra|aus) '+container+'(?: (?:bought|purchased))?$','u');
 const before=new RegExp('^@ (?:of|from|out of|fra|aus) '+container+' (?:of )?(.+)$','u');
 const title=(s.match(after)||s.match(before))?.[1];
 if(!title||!/^(?:meiji|arla)\b|^明治/.test(title)||/[@/]|\d\s+\d/.test(title)||conflictingContainer(s,size.unit))return;
 const item=namedPack(title,market,size.amount,size.unit,/\bpouch\b/.test(s));
 if(!item?.barcode||item.grams!==size.amount)return;
 item.grams=used.amount;
 if(size.unit==='ml')item.ml=used.amount;
 item.note=used.amount+' '+used.unit+' from a '+size.amount+' '+size.unit+' package';
 return item;
}
export function packageSentence(raw,sharedMarket=''){
  if(typeof raw!=='string'||!raw.trim()||raw.length>340)return;
  if(/[@<>≃~〜–-]\s*\d|\d\s*[-–〜~]\s*\d|[+;]|[\r\n@]|[<>≤≥≈]|(?:\d|\.)\s*[x×]\s*-[0-9]|^\s*[.]\d/.test(raw))return;
  let s=raw.normalize('NFKC').toLowerCase().replace(/⁄/g,'/').replace(/[\s]+/g,' ').trim();
  if(/[+;@]|[-–−]\s*\d|\d[\d,.]*\s*(?:kg|ml|cl|g)\s*\/|(?:\d[.,]){2}/.test(s))return;
  // German package compounds join the quantity, unit and container.
  // Normalize only this construction, never numeric ranges or negatives.
  s=s.replace(/\b(\d+(?:,\d+)?)-(g|ml|kg|l)-(?=becher\b|packung\b|flasche\b|tafel\b)/g,'$1 $2 ');
  const measures=[...s.matchAll(measurement)];
  if(!measures.length||measures.length>2)return;
  const {amount,unit}=measurementInfo(measures[0]);
  if(!(amount>=.01&&amount<=20000))return;
  s=s.replace(measurement,' @ ').replace(/(\d),(\d{1,2})\s*%/g,'$1.$2%')
    .replace(/[(）、),:。!—–]/gu,' ').replace(/[.](?= |$)/gu,' ').replace(/\s+/g,' ').trim();
  // Location particles may surround the brand, counter or consumption
  // verb. Keep a distinct market for each independently stated item.
  s=s.replace(/日本で(?=(?:[一二三四五0-9]|食べ|飲|明治))/gu,'日本');
  let market=sharedMarket;
  for(const [name,re] of markets){
    if(!s.match(re))continue;
    if(market)return;
    market=name;
    s=s.replace(new RegExp('(?:\\b(?:in|from|i|en|aus|de|di|fra) (?:the )?)?(?:'+re.source+')','giu'),' ').replace(/\s+/g,' ').trim();
  }
  s=s.replace(/^(?:heute|gestern|zum frühstück|als snack) /,'')
    .replace(/ (?:als snack|zum frühstück)$/,'')
    .replace(/^(?:おやつ|朝食|昼食|夕食|デザート)(?:に|は)\s*/,'')
    .replace(/^(?:(?:today |for (?:lunch|breakfast|dinner) )?(?:i (?:just )?)?(?:had|ate|drank|finished|consumed|weighed(?: out)?) |(?:(?:ich habe|ich hatte|hatte ich|habe ich|ich aß|ich trank|jeg fik|jeg drak|jeg spiste|drak jeg|spiste jeg|me comí|comí|bebí|ho mangiato|ho bevuto|j'ai mangé|j’ai mangé) ))/u,'')
    .replace(/ (?:gegessen|getrunken)$/,'').replace(/ (?:i (?:drank|ate|finished)) (?:the )?(?:whole|entire|full) (?:thing|pot|box|pack|bottle|bag|carton)$/,'')
    .replace(/\bi weighed(?: out)? (?=@)/,'')
    .replace(/^明治\s*の/,'明治 ').replace(/(?:全部|すべて)?(?:食べた|食べました|飲んだ|飲みました)$/,'')
    .trim();
  s=s.replace(/ (?:before|after) (?:the gym|my workout|breakfast|lunch|dinner)$/,'');
  if(measures.length===2)return fromPack(s,market,measures);
  if(conflictingContainer(s,unit))return;
  const pouch=/\bpouch(?:es)?\b/.test(s);
  // Particles around an explicit Japanese weight and chocolate bar.
  // Keep the actual chocolate variety and the consumed fraction.
  s=s.replace(/を\s*@$/,' @').replace(/(チョコレート)\s*@\s*の板チョコ(?:レート)?(?=を|$)/,'$1 @');
  if(market==='Japan'||/明治/.test(s)){
    // パウチ and ポケットパック identify published variants. Preserve them
    // when a printed size comes between the flavour and container name.
    // A single counter before a declared amount is a second description
    // of one package. Keep plural counters ambiguous without "each".
    s=s.replace(/を\s*(?:一|1)\s*(?:袋|箱|本|パック|カップ)\s*@$/,' @')
      .replace(/\s*を\s*(?=[一二三四五0-9])/g,'を')
      .replace(/を$/,'').replace(/@\s*の(?:箱|袋|パック)(?=を|$)/,'@')
      .replace(/の\s*@\s*(パウチ|ポケットパック|小袋|袋)/,'$1 @')
      .replace(/@\s*(?:入り)?の?(?:箱|袋|パック|カップ|容器)(?:を|の)?(半分|半量|四分の一|4分の1|四分の三|4分の3)$/u,'@$1')
      .replace(/@\s*(?:入り)?(?:の|を)(半分|半量|四分の一|4分の1|四分の三|4分の3)$/u,'@$1');
  }
  // Generic serving descriptions must not replace a named flavour or
  // variant. Limit redundant food categories to their product lines.
  if(/^haribo /.test(s)||/^@ (?:of )?haribo /.test(s))s=s.replace(/ (?:sweets|candies|gummies)(?= @|$)/,'');
  // Translate count words only next to their own container nouns.
  // In particular Danish "to" is a count, English "to" is not.
  if(market==='Germany'||/\b(?:becher|packung(?:en)?|flaschen?)\b/.test(s)){
    s=s.replace(/^(?:ein )?viertel (?:vom|von dem|eines) (?=@ (?:becher|packung|flasche|tafel)\b)/,'quarter ')
      .replace(/^drei viertel (?:vom|von dem|eines) (?=@ (?:becher|packung|flasche|tafel)\b)/,'three quarters ')
      .replace(/^(?:eine? |einen )?halbe[nr]? (?=(?:@ )?(?:becher |packung |flasche |tafel ))/,'half ')
      .replace(/^(?:eine? |einen )?ganze[nr]? (?=(?:@ )?(?:becher |packung |flasche |tafel ))/,'one ')
      .replace(/ (?:à|je|zu je|mit je) @(?= |$)/,' @');
  }
  if(market==='Denmark'||/\bflasker?\b/.test(s)){
    s=s.replace(/^(?:en|et) (?=arla )/,'');
    const danish={en:'one',et:'one',to:'two',tre:'three',fire:'four',fem:'five'};
    const vessel='(?:flasker?|dåse(?:r)?|bøtter?|bæger|bægre|karton(?:er)?|poser?|pakker?)';
    s=s.replace(new RegExp('^(en|et|to|tre|fire|fem) (?:hel[et]? )?(?='+vessel+' )','u'),(_,w)=>danish[w]+' ')
      .replace(/^(?:(?:en|et) )?halv[t]? (?=(?:flaske|dåse|bøtte|bæger|karton|pose|pakke) )/u,'half ')
      .replace(/ (?:på|à) @ hver$/u,' @').replace(/ på @$/u,' @');
  }
  const fractions=[];
  const keep=q=>{fractions.push(countOf(q));return ' '};
  s=s.replace(/(?:を)?\s*([一二三四五]|\d{1,2})\s*(?:袋|箱|枚|本|個|パック)(?:全部)?$/u,(_,n)=>keep(n))
    .replace(/(?:を)?(?:半分|半量)$/u,()=>keep('half'))
    .replace(/(?:を)?(?:四分の一|4分の1)$/u,()=>keep('quarter'))
    .replace(/(?:を)?(?:四分の三|4分の3)$/u,()=>keep('three quarters'))
    .replace(/(?: davon)? die hälfte$/u,()=>keep('half'))
    .replace(/^(?:half(?: of)?|1\/2)(?: a| the)? /,()=>keep('half'))
    .replace(/(^| )([1-9]\d?)\s*[×x]\s*(?=@)/,(_,p,n)=>keep(n))
    .replace(/@\s*[×x]\s*([1-9]\d?)$/u,(_,n)=>'@'+keep(n))
    .replace(/\s+/g,' ').trim();
  // Count before a full branded title, with a plural container next
  // to the weight. Do not interpret a bare product modifier as a count.
  s=s.replace(/^(two|three|four|five|six|[2-9]) ((?:arla|meiji) .+?) (pouches|pots|cartons|tubs|bottles|bars|bags) @ (?:each|apiece)$/,(_,n,product,noun)=>{
    keep(n);
    return product+' '+(noun==='pouches'?'pouch':noun.slice(0,-1))+' @';
  });
  const hasPack=perPack.test(s);
  s=s.replace(count,(_,n)=>keep(n)).replace(/\s+/g,' ').trim();
  if(fractions.length>1)return;
  // Brand may follow the entire title. Preserve the full flavour and
  // package wording. A reordered title must still match exactly.
  s=s.replace(/^@ (.+?) (?:from|by) (arla(?: protein| skyr)?|meiji|kinder|haribo)$/,'@ $2 $1');
  // A container may be part of the exact product name ("yogurt pouch").
  // Try the intact brand, title and size before removing a serving noun.
  if(hasPack){
    const full=s.replace(/@\s*(?:(?:of|de|di) )?/,' ').replace(/\s+/g,' ').trim();
    const match=weighedPackage([market,full,amount+unit].filter(Boolean).join(' '));
    if(match?.barcode)return multiply(match,fractions[0]??1,true);

    // Only remove containers next to the explicit quantity, to keep
    // identity words such as "Pocket Pack" intact.
    const after=new RegExp('@ (?:'+pack+')(?: (?:of|de|di))?(?= |$)','iu');
    const before=new RegExp('(?:^| )'+pack+'(?: (?:of|de|di))? (?=@)','iu');
    if(after.test(s))s=s.replace(after,'@');
    else if(before.test(s))s=s.replace(before,' ');
    else s=s.replace(new RegExp('^'+pack+' (?:of )?','iu'),'');
  }
  s=s.replace(/@\s*(?:(?:of|de|di) )?/,' ').replace(/\s+/g,' ').trim();
  if(!s||/[+\-–]\s*\d|\d+(?![\d%])(?:\s|$)|\//.test(s))return;
  const item=namedPack(s,market,amount,unit,pouch);
  return multiply(item,fractions[0]??1,hasPack);
}
