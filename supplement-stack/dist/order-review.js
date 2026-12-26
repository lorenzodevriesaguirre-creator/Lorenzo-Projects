// A menu describes choices. Select a quantity only when an order names
// the dish. Never log a whole menu or reinterpret a price as a mass.
import {menuIndex,mentionedChains,restaurantCandidates,resolveOrder,restaurantSources} from './restaurants.js?v=18';
const normalize=s=>String(s??'').normalize('NFKC').replace(/[®™]/g,'').replace(/[’ʻ]/g,"'").replace(/\s+/g,' ').toLowerCase().trim();
const words=s=>normalize(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const exception=/\b(?:without|extra|less|instead|except|minus|swapped|removed|substitute|allerg(?:y|ic)|hold the|no (?!sides?\b|fries\b)|custom|shared|leftover|combo|only half|didn.t|not |nope|changed|with added)\b|抜き|なし|増し|減ら|追加/i;
const markets={
 IT:/\b(?:italy|italia|roma|milano|firenze|napoli|torino|bologna|venezia)\b/,
 PH:/\b(?:philippines|filipinas|manila|makati|taguig|cebu|bgc|quezon city|php)\b|₱/,
 JP:/\b(?:japan|japanese|jpy|tokyo|osaka|kyoto|jp)\b|[ぁ-んァ-ヶ]{2,}|日本|東京|円|吉野家|牛丼|¥\s*\d/,
 US:/\b(?:united states(?: of america)?|usa|usd|us|u\.s\.?a?\.?|america)\b|米国/,
 GB:/\b(?:united kingdom|britain|uk|gbp|gb|england|london)\b|£\s*\d/,
 AU:/\b(?:australia|australian|aud|au|sydney|melbourne)\b|a\$\s*\d/
};
const marketList=s=>Object.keys(markets).filter(k=>markets[k].test(normalize(s)));
// An order or bill can cover multiple diners. Never infer a portion from
// a payment split. Keep ordinary product labels and plated food unaffected.
const receiptText=s=>/\b(?:ticket de caisse|ticket de compra|ticket de venta|recibo de pago|factura simplificada|total ttc|total pagado|importe total|forma de pago|carte bancaire|pago con tarjeta|pago en efectivo)\b/iu.test(s)||
  (/\b(?:ticket|recibo|factura|reçu|espèces|efectivo|tarjeta|caisse|cajero|tva|iva)\b/iu.test(s)&&/\b(?:total|sub total|subtotal|impuestos|cambio|monnaie|montant)\b/iu.test(s))||
  /\b(?:receipts?|invoice|sales slip|fiscal receipt|order number|transaction|customer copy|amount due|subtotal|subtotale|scontrino|ricevuta|documento commerciale|paid by|cashier|order id|cash receipt|pagato|pagamento|total (?:eur|gbp|usd|jpy|php))\b|レ\s*シ\s*ー\s*ト|領収書|お預り|お釣り|小計.{0,8}[¥￥\d]|伝票番号|取引番号/iu.test(s)||
  (/\b(?:cash|card|paid|contanti|carta|iva)\b|カード|現金/iu.test(s)&&/\b(?:grand total|total|totale|change|tax)\b|合計|消費税/iu.test(s));
// Receipt OCR may place a complete price column after the dish names.
// Verify names only. Never bind a specific price, count or weight to a dish.
// Walk back at most two label lines per price. A row must agree with an
// independent exact name from the caption or the proposed meal.
function receiptNames(lines,typed,proposed){
  const found=new Set();
  const price=/(?:[¥£€$₱]\s*\d{1,5}(?:[.,]\d\d)?|\d{1,5}(?:[.,]\d\d)?\s*(?:円|[¥£€$₱]|eur|usd|gbp|php|jpy)|\d{1,5}[.,]\d\d)(?=\s|$)/gu;
  const counts=lines.map(line=>{
    const prices=line.match(price);
    return prices&&!line.replace(price,'').trim()?prices.length:0;
  });
  const label=line=>words(line.replace(/^\d{1,2}\s*(?:(?:x|×)\s*|\s+)/u,'')
    .replace(/\s+(?:[x×]\s*\d{1,2}|\d{1,2}\s*点)$/u,''));
  const supported=k=>k.length>=2&&k.length<=75&&/\p{L}/u.test(k)&&
    (proposed.has(k)||(/[ぁ-龯ァ-ヿ]/u.test(k)?typed.includes(k):typed.includes(' '+k+' ')));
  for(let i=0;i<lines.length;i++){
    if(!counts[i])continue;
    let cursor=i-1,n=counts[i];
    while(counts[i+1])n+=counts[++i];
    if(n>12)continue;
    const floor=Math.max(0,cursor+1-2*n);
    let matched=0;
    while(cursor>=floor&&matched<n&&!counts[cursor]){
      const end=label(lines[cursor--]);
      if(!end)break;
      const start=cursor>=floor&&!counts[cursor]?label(lines[cursor]):'';
      const joined=start+(/[ぁ-龯ァ-ヿー]$/u.test(start)&&/^[ぁ-龯ァ-ヿー]/u.test(end)?'':' ')+end;
      if(start&&supported(joined)){found.add(joined);cursor--}
      else if(supported(end))found.add(end);
      else if(n>1)continue;
      else break;
      matched++;
    }
  }
  return found;
}
// Only compare full, priced rows. A keyword such as "tea" is shared by
// several products, and individual ingredients need not appear on a bill.
// A receipt records purchases. When the caption disputes a billed row,
// request confirmation without resizing the meal or deleting ingredients.
const cancelled=/(?:\b(?:sold out of|ran out of|never (?:served|delivered|arrived)|unavailable|cancell?ed|voided|refunded|sent back|returned(?! (?:from|to))|annullat[aoie]|stornat[aoie]|annulé(?:e|es|s)?|remboursé(?:e|es|s)?|anulad[oa]s?|cancelad[oa]s?|quitaron)(?!\p{L})|キャンセル|取消|取り消|返品)/u;
const replacement=/\b(?:switched from|swapped|traded|exchanged|replaced|substituted|instead of|rather than|in place of|al posto (?:di|del\w*)|invece di|sostituit[oa]|au lieu (?:de|du)|remplacé|à la place (?:de|du)|en (?:lugar|vez) de|cambi[eé]|sustitu[ií])(?!\p{L})|代わりに|に変更|に替え/iu;
const exchangeBoundary=/\b(?:for|with|by|to|instead of|rather than|in place of|al posto (?:di|del\w*)|invece di|con|au lieu (?:de|du)|à la place (?:de|du)|par|en (?:lugar|vez) de|por)\b|代わりに|から/u;
const unconsumed=/\b(?:nothing (?:was )?(?:served|consumed)|haven't (?:yet )?(?:decided|ordered)|non ho (?:ancora )?(?:deciso|ordinato)|rien (?:de )?(?:consommé|servi)|no (?:nos )?(?:sirvieron|comimos|consumimos) nada)(?!\p{L})|まだ.{0,12}(?:食べ|飲ん|注文し).{0,5}(?:ません|ない)/u;
const hypothetical=/\b(?:(?:might|may|would|could) (?:have|eat|drink|order|choose|get|try|take)(?! again)|would've|maybe later|avrei (?:preso|ordinato|mangiato)|prenderei|ordinerei|je (?:prendrais|commanderais)|j'aurais|probaría|pediría|tomaría)\b|(?:なら|たら|ば).{0,56}(?:かも|たかった|かな|つもり)/u;
const affirmative=/\b(?:ate|drank|finished|consumed|mangiato|bevuto|mangé|bu|comí|tomé)(?!\p{L})|食べた|食べました|飲んだ|飲みました/u;
// Ownership attaches to a full priced line, even when the bill has several diners.
// Do not assign shares from an amount paid or decide how a shared item was split.
function conflictingOwner(t,rows,billed,mentions,items){
  const mine=new Set(),others=new Set(),shared=new Set(),untouched=new Set();
  // A swap invalidates earlier statements of who ordered each plate.
  const traded=replacement.test(t);
  const reserved=/\b(?:untouched|never touched|didn't touch|left unopened|haven't started|still sealed|non (?:l'|ne )?ho (?:ancora )?(?:toccato|toccata|assaggiato|assaggiata|mangiato|bevuto)|ancora (?:chius[ao]|sigillat[ao]))\b|手をつけていません|手を付けていません|後で食べる|まだ食べていない/u;
  const joint=/\b(?:shared?|sharing|together|both ate|half each|diviso|insieme|condiviso|partagé|compartimos)\b|シェア|分け|一緒/u;
  const ownerBreak=/[!?;。！？、]|\.(?!\d)|,\s*|\s+(?:but|whereas|while|mais|pero|ma|mentre|invece)\s+|\s+(?:and|et|y|e)\s+(?=(?:(?:my|our|she|they|he|i|yo|elle|lui|il|mi|ma|mon|io|mio|mia|ho|lei|gave|handed|passed|sent)\s|[^,;.!?。]{1,36}\s(?:ate|drank|had|got|ordered|ha preso)\b))/u;
  const clauses=t.split(ownerBreak).map(s=>s.trim()).filter(Boolean);
  let single;
  for(const s of clauses){
    const clause=words(s);
    const matches=[...rows].filter(k=>mentions(clause,k));
    // Suppress a nested base only when it does not occur independently.
    const named=matches.filter(k=>!matches.some(h=>h!==k&&mentions(h,k)&&!mentions(clause.replace(h,' '),k)));
    // If the caption named a more specific variant, do not also treat its
    // shorter base name as a second purchase in this ownership clause.
    if(named.length>1&&named.some(k=>named.some(h=>k!==h&&mentions(h,k))))continue;
    if(!named.length)continue;
    // Food left for later is distinct from a leftover side or a garnish.
    const aside=/\b(?:sauce|dressing|garnish|topping|side of|contorno|salsa|crosta)\b|付け合わせ|ソース/u.test(s);
    if(!aside&&named.length===1&&reserved.test(s)&&!/\b(?:until|rest of|half|remaining|avanzo|metà)\b|半分|残り/u.test(s)){
      untouched.add(named[0]);
      continue;
    }
    if(traded&&/\b(?:got|ordered|order was|had ordered|ordinato)\b|注文/u.test(s))continue;
    if(joint.test(s)||/\bsplit (?!the (?:bill|check))\b/u.test(s)){
      for(const k of named)shared.add(k);
      continue;
    }
    if(/\b(?:paid|paying|covered|pagato|pagó|pagué|réglé|payé|bill|check)\b|会計|払/u.test(s))continue;
    const handoff=/^(?:i )?(?:gave|passed|handed|sent) .{1,90} to (?!me\b)\S+|^ho dato .{1,90} (?:al|alla|a) \S+|に.{0,38}(?:渡した|あげた)/u.test(s)&&
      named.length===1&&!/\b(?:some|part|half|piece|rest|bite|leftover|metà|parte)\b|半分|少し|一口/u.test(s);
    const self=!handoff&&/\b(?:i (?:also )?(?:ate|drank|had|finished|got|ordered)|my (?:meal|food|drink|dish|order|cup|plate) was|mine was|was mine|for me|per me|ho (?:preso|bevuto|mangiato|ordinato)|pour moi|j'ai (?:eu|pris|bu)|para mí|yo (?:tomé|comí|pedí))(?!\p{L})|(?:私|僕)(?:は|が|の分)/u.test(s);
    const owned=named.length===1&&(
      /\b(?:was|were) (?:hers|his|theirs|for (?:him|her|them))$/u.test(s)||
      /\b(?:was|were) (?:just|only|exclusively) for (?!me\b|us\b|the\b|both\b|myself\b|later\b|tomorrow\b|lunch\b|dinner\b|breakfast\b|dessert\b)\p{L}+(?: \p{L}+)?$/u.test(s)||
      /\b(?:era|erano) (?:tutt[iao] |solo )?(?:di|per) (?:lui|lei|loro|mi[ao] \p{L}+|nostr[ao] \p{L}+)$/u.test(s)||
      /(?:は|を)(?:友達|友人|同僚|家族|先生|[兄姉弟妹父母彼]|彼女|.{1,8}さん)(?:だけ|が|の分|一人で)/u.test(s)
    );
    const other=owned||handoff||/^(?!(?:i|we|io|noi|ho)\s).{1,46}\s(?:ate|drank|finished|had|got|ordered|ha (?:preso|bevuto|mangiato|ordinato)|a (?:eu|pris|bu)|tomó|comió|pidió)(?!\p{L})|\b(?:for|per|pour|para) (?:my|mi|mon|ma|mio|mia) \p{L}+|^(?:elle|lui|lei|he|she|él|ella) (?:le|la|les|un|une|il|lo|una|the|el|los|las) |^(?![私僕])[一-龯ァ-ヿ]{1,9}(?:は|が|の分)/u.test(s);
    if(self===other)continue;
    // Two diners can each order the same item. Ask on conflicting
    // proposals only. Neither grams nor prices establish a count.
    if(self&&clauses.length===2&&named.length===1){
      const one=s.match(/^(?:(?:i (?:had|ate|drank|finished) (?:one|1|an?)|ho (?:preso|bevuto|mangiato) (?:un[ao]?|1)) (.+)|(?:私|僕)(?:は|が)(.+)を[一1](?:杯|個|つ|本)(?:飲んだ|飲みました|食べた|食べました))$/u);
      if(one&&words(one[1]||one[2])===named[0])single=named[0];
    }
    for(const k of named)(self?mine:others).add(k);
  }
  if(single&&others.has(single)){
    const proposed=items.filter(x=>words(x.name)===single);
    if(proposed.reduce((n,x)=>n+(x.servings??1),0)>1)return true;
  }
  if(rows.size<2)return false;
  if(billed.some(k=>untouched.has(k)))return true;
  return (mine.size>0||shared.size>0)&&billed.some(k=>others.has(k)&&!mine.has(k)&&!shared.has(k));
}

function disputedOrder(t,rows,proposed,items){
  if(unconsumed.test(t)&&!affirmative.test(t))return true;
  const billed=[...proposed].filter(k=>rows.has(k));
  if(!billed.length)return false;
  const mentions=(clause,name)=>/[ぁ-龯]/u.test(name)?clause.includes(name):(' '+clause+' ').includes(' '+name+' ');
  if(conflictingOwner(t,rows,billed,mentions,items))return true;
  if(!cancelled.test(t)&&!replacement.test(t)&&!hypothetical.test(t))return false;
  const flagged=new Set(),confirmed=new Set();
  let alternative=false;
  const clauses=t.split(/[!?;。！？]|\.(?!\d)|,\s+|\s+(?:but|however|mais|pero|ma)\s+/u);
  for(const part of clauses){
    const names=words(part);
    const matches=billed.filter(k=>mentions(names,k));
    if(!matches.length)continue;
    const reversal=cancelled.test(part)&&
      !/\b(?:never|not|didn't|wasn't|isn't|non|no) (?:cancell?ed|voided|returned|refunded|annullato|cancelado)\b/u.test(part)&&
      !/\b(?:card|reservation|delivery|booking|fee|ticket|payment|flight)\b/u.test(part);
    if(hypothetical.test(part)||reversal){
      // A separate unfulfilled line can be the only item proposed. Do
      // not assign a cancellation to one row when multiple dishes appear.
      const named=[...rows].filter(k=>mentions(names,k));
      if(named.length===1&&!affirmative.test(part)&&!replacement.test(part)){
        for(const k of matches)flagged.add(k);
      }
      if(matches.length>1)alternative=true;
    }else if(replacement.test(part)){
      // A milk swap within one drink should not invalidate a second dish.
      // Require distinct, full billed names on opposite sides of a change.
      // Interpret only explicit directions between distinct priced rows.
      // Stop at a conjunction so swapping a topping cannot disqualify
      // a legitimate side served with the meal.
      const change=part.trim().match(/^(?:i |we |they )?(?:swapped|traded|exchanged|replaced|switched from) (.+?) (?:for|with|to) (.+)$/u);
      const preference=part.match(/^(.+?) (?:instead of|rather than|in place of) (.+)$/u);
      const rejected=change?.[1]||preference?.[2],chosen=change?.[2]||preference?.[1];
      if(rejected&&chosen){
        const left=words(rejected.split(/\s+(?:and|plus)\s+/u)[0]),right=words(chosen);
        if(preference&&![...rows].some(k=>mentions(left,k)))continue;
        for(const k of matches){
          if(mentions(left,k)&&!mentions(right,k)&&[...rows].some(other=>
             other!==k&&mentions(right,other)&&!mentions(left,other)))flagged.add(k);
        }
      }
      if(matches.length<2)continue;
      const sides=part.split(exchangeBoundary).map(words);
      const placed=matches.filter(k=>sides.some(side=>mentions(side,k)));
      if(placed.length>1&&sides.filter(side=>placed.some(k=>mentions(side,k))).length>1)alternative=true;
    }else if(affirmative.test(part)){
      for(const k of matches)confirmed.add(k);
    }
  }
  if(/\bi (?:ate|drank|finished|consumed) (?:them )?(?:both|all|everything)\b|両方(?:を)?(?:食べ|飲)/u.test(t))return false;
  return (alternative&&confirmed.size<billed.length)||[...flagged].some(k=>!confirmed.has(k));
}

// A named, wholly uneaten dish can appear on a menu or a receipt.
// Ask only about an exact priced line. No inference from who paid, a
// partially eaten dish, an untouched garnish, or plans later fulfilled.
const notEaten=/\b(?:untouched|uneaten|unopened|never touched|didn't (?:eat|touch|drink|open)|did not (?:eat|touch|drink|open)|haven't (?:yet )?(?:eaten|touched|drunk|opened)|still (?:wrapped|sealed)|non (?:l'|ne )?ho (?:ancora )?(?:mangiat[ao]|bevut[ao]|apert[ao]|toccat[ao]|assaggiat[ao])|(?:rimast[ao]|lasciat[ao])? *intatt[ao]|ancora (?:chius[ao]|sigillat[ao]))\b|手[つ付]かず|手を[つ付]け(?:ず|ていない|ていません|なかった)|一口も(?:食べ|飲ま)(?:ず|なかった)|全部残し(?:た|ました)|まだ(?:食べ|飲ん)(?:て|で)(?:いない|いません)/u;
function uneatenLine(t,rows,proposed){
  if(t.length>1500||!rows.size||!notEaten.test(t)||replacement.test(t))return false;
  if(/\b(?:then|eventually|afterwards?|until|later (?:ate|had|drank|finished)|in the end|alla fine|poi (?:l')?ho|fino a)\b|その後|あとで(?:食べ|飲)|結局/u.test(t))return false;
  const parts=t.split(/[!?;。！？、]|\.(?!\d)|,\s+|\s+(?:and|but|e|ma)\s+(?=(?:(?:i |ho |io ho )?(?:left|ate|drank|didn't|never|non ho|lasciato|mangiato|bevuto)|the |il |la |lo |l'))/u);
  const mentioned=(s,k)=>/[ぁ-龯]/u.test(k)?s.includes(k):(' '+s+' ').includes(' '+k+' ');
  if(parts.length>40)return false;
  for(const [i,p] of parts.entries()){
    if(!notEaten.test(p)||/\b(?:sauce|cream|syrup|dressing|garnish|topping|crust|side of|every|entire|all|whole|quarter|third|only|everything|most|share|shared|until|not left|leftovers|tutt[oaie]|inter[oa]|solo|soltanto|un po|filling|some|rest|bite|half|part|remaining|except|not untouched|senza|tranne|salsa|panna|crosta|ripieno|parte|resto|avanzo)\b|metà|少し|半分|残り|一部|だけ残|全部は|全部を|ソース|クリーム|付け合わせ/u.test(p))continue;
    const s=words(p),names=[...rows].filter(k=>mentioned(s,k));
    if(names.length!==1||!proposed.has(names[0]))continue;
    if(parts.some((x,j)=>i!==j&&mentioned(words(x),names[0])))continue;
    return true;
  }
  return false;
}

function selectionConflict(description,items,bill,receipt){
  if(!items.length||!description.trim())return false;
  const t=normalize(description);
  const rows=new Set();
  const typed=' '+words(t)+' ';
  const proposed=new Set(items.map(x=>words(x.name)));
  const lines=bill.split(/[\r\n]+/u).slice(0,120).map(normalize).filter(Boolean);
  for(const [i,line] of lines.entries()){
    const price=line.match(/(?:^|\s|[¥£€$₱]|[.・]{2,})[¥£€$₱]?\s*\d{1,5}(?:[.,]\d\d)?\s*(?:円|[¥£€$₱]|eur|php|usd|gbp|cad|aud|mxn|ars|clp|cop|brl|pen|chf|jpy)?\s*$/u);
    if(!price)continue;
    // OCR sometimes places a right-aligned price on the next line. Only
    // associate adjacent rows. Do not join a detached column of numbers.
    const label=line.slice(0,price.index)||lines[i-1]||'';
    if(!price.index&&(!label||/\d[.,]\d\d|\d\s*円/u.test(label)))continue;
    const dish=words(label.replace(/^\d{1,2}\s*(?:(?:x|×)\s*|\s+)/u,'').replace(/\s+(?:[x×]\s*\d{1,2}|\d{1,2}\s*点)$/u,''));
    if(dish.length<2||dish.length>75||!/[\p{L}]/u.test(dish)||/^(?:subtotal|sub total|total|tax|vat|net|cash|change|paid|card|totale|resto|iva|合計|小計|現金|お釣り)(?:\s|$)/u.test(dish))continue;
    rows.add(dish);
    // A long name may wrap before its price. Require an exact full name
    // supplied independently by the user or by the proposed item list.
    if(price.index&&i&&/[\p{L}]/u.test(lines[i-1])&&!/\d\s*(?:[€$£¥₱円]|[.,]\d\d|\s*$)/u.test(lines[i-1])){
      const prefix=words(lines[i-1].replace(/^\d{1,2}\s*(?:(?:x|×)\s*|\s+)/u,''));
      const wrapped=words(prefix+' '+dish);
      if(prefix&&wrapped.length<=75&&(proposed.has(wrapped)||typed.includes(' '+wrapped+' ')))rows.add(wrapped);
    }
  }
  const detached=receipt&&receiptNames(lines,typed,proposed);
  if(detached?.size>=2)for(const name of detached)rows.add(name);
  if(uneatenLine(t,rows,proposed))return true;
  if(receipt&&disputedOrder(t,rows,proposed,items))return true;
  if(rows.size<2)return false;
  const mention=(s,w)=>/[ぁ-んァ-ヶ一-龠]/u.test(w)?s.includes(w):(' '+s+' ').includes(' '+w+' ');
  // Isolate an explicit self clause where the user lists another diner's
  // order. Do not discard a side just because it follows a conjunction.
  const companion=/\b(?:(?:my|a|her|his|the) (?:friend|friends|guest|kid|child|sister|brother|mum|mom|dad|mother|father|son|daughter|wife|husband|partner|colleague|roommate|cousin)|(?:he|she|they) (?:ordered|had|got|ate|drank)|(?:for|was for) (?:him|her|them|someone else)|(?:lui|lei|ella|él|il|elle) (?:ha|ordinato|a pris|pidió)|(?:mio|mia|il mio|la mia) (?:amic[oa]|sorella|fratello|moglie|marito|madre|padre)|mi (?:amig[oa]|herman[oa]|pareja|madre|padre)|(?:mon|ma) (?:amie?|frère|sœur|mère|père|collègue))\b|(?:友達|友人|妹|兄|姉|弟|母|父)(?:は|が|の分)/u;
  const self=/\b(?:i (?:got|ate|had|ordered|drank|picked|chose|took|finished)|for me|mine (?:is|was)|ho (?:preso|mangiato|ordinato|bevuto)|per me|yo (?:ped[ií]|com[ií]|tom[eé])|para m[ií]|pour moi|j'ai (?:pris|mangé|bu))\b|(?:私|僕|わたし)(?:は|が|の分)/u;
  let own=t;
  if(companion.test(t)){
    const clauses=t.split(/[!?。！？;、]|\.(?!\d)|,\s*|\b(?:while|but|whereas|and|mentre|e|invece|mientras|mais|et|y)\s+|(?=友達は|友人は|私は|僕は)/u);
    const mine=clauses.filter(s=>!companion.test(s));
    if(mine.length&&clauses.some(s=>companion.test(s)&&!self.test(s))){
      const personal=mine.join(' ');
      if(personal.trim())own=personal;
    }
  }
  // In explicit assignments such as "me: coffee / Sam: tea", scope
  // the decision to the user's rows. Plain comma lists remain one order.
  const chunks=String(description).split(/[\r\n;|/。！？、,]+|\.(?!\d)/u).map(normalize).filter(Boolean);
  if(chunks.length>=2&&chunks.length<=16){
    const personal=s=>self.test(s)||/^(?:me|mine|my order|my share|my plate|io|mio|mia|per me|yo|mío|para mí|moi|pour moi|私|僕|わたし|自分)(?:\s*[:=→\-–—]|\s+|は|の分)|(?:\b(?:for me|mine|per me|pour moi|para mí)|私の分)\s*[.)]?$|\((?:me|io|yo|moi|私)\)$|(?:[:=→\-–—]\s*)(?:me|io|mio|yo|mío|moi|私|僕|自分)$/u.test(s);
    const assignedElsewhere=s=>!personal(s)&&(companion.test(s)||
      /^[\p{L} ]{1,24}\s*[:=→\-–—]|(?:\s|^)(?:his|hers|theirs|for (?:him|her|them))$|(?:彼|彼女|友人|友達)の分|\((?:him|her|them|his|hers|theirs)\)$/u.test(s)||
      /^(?:(?:the |my )?\p{L}{2,20} (?:had|ate|got|drank|ordered|chose|picked|took|ha preso|a pris|pidió) |(?:his|her|their|yours|tuo|suo|suya|tuyo|toi) |[ぁ-んァ-ヶ一-龠]{1,7}(?:は|の分))|\b(?:for|per|pour|para) (?:him|her|them|lui|elle|lei|él|ella)[.!]?$/u.test(s));
    const dishes=chunks.filter(s=>[...rows].some(k=>mention(words(s),k)));
    const mine=dishes.filter(personal);
    if(mine.length&&dishes.some(assignedElsewhere)){
      // Keep all unassigned lines too. An untagged side might be ours.
      own=chunks.filter(s=>!assignedElsewhere(s)).join(' ');
    }
  }
  const myPart=own.split(/[!?。！？;]|\.(?!\d)|,\s*(?=my |but |the |il |la )/u)
    .find(s=>/\b(?:only|just (?!ate|drank|had|ordered)|solo|soltanto)\b|だけ|のみ/u.test(s))||own;
  if(/\b(?:everything|both|all|either|sia|entramb[ei]|tutt[io])\b|全部|両方/u.test(myPart))return false;
  const caption=words(myPart);
  const named=[...rows].filter(k=>mention(caption,k));
  // A short "toast" cannot select two different complete toast dishes.
  // Preserve shortened mixed orders when every row has its own unique clue.
  if(detached?.size>=2){
    const billed=[...proposed].filter(k=>detached.has(k));
    if(billed.length>=2&&billed.some(k=>!mention(caption,k)&&
      !k.split(' ').some(w=>w.length>1&&mention(caption,w)&&
        !billed.some(other=>other!==k&&mention(other,w)))))return true;
  }
  if(!named.length)return false;
  const explicit=items.map(x=>words(x.name)).filter(k=>rows.has(k));
  for(const name of explicit){
    if(named.includes(name))continue;
    // A user can shorten the second name in a mixed order. An explicit
    // connector plus a distinguishing word is enough to leave it intact.
    if(/(?:\b(?:and|plus|with|e|con)\b|[&+、]|と)/u.test(myPart)&&
       name.split(' ').some(w=>w.length>1&&mention(caption,w)&&!named.some(k=>mention(k,w))))continue;
    return true;
  }
  // Flag a separate filling proposed alongside an explicitly plain item.
  // Ingredient breakdown without a complete dish remains allowed.
  return explicit.length>0&&/\b(?:plain|unfilled|senza ripieno|semplice|vuoto)\b|プレーン/u.test(myPart)&&
    !/\b(?:and|plus|with|e|con)\b|[&+、]|と/u.test(myPart)&&
    items.some(x=>/^(?:(?:chocolate|vanilla|berry|hazelnut) )?(?:filling|custard|pastry cream|crema pasticcera|ripieno|カスタード)$/u.test(words(x.name)));
}
function receiptUnclear(description,items,bill){
  const t=normalize(description);
  if(!t||/\b(?:not (?:yet )?(?:eaten|drunk|had)|haven't (?:yet )?(?:eaten|had|tried|touched)|didn't (?:eat|drink|have) anything|nothing (?:eaten|consumed)|for later only|haven't touched|nothing yet|not yet|non ho (?:ancora )?(?:mangiato|bevuto|consumato))\b|(?:まだ.{0,8})?(?:食べ|飲ん).{0,4}(?:ない|ません)|手をつけていない/u.test(t))return true;
  const purchase=/\b(?:for (?:the )?(?:table|group|everyone)|bills?|separate (?:checks|tabs)|paid (?:by|for)|conti separati|per (?:il tavolo|tutti)|il conto)\b|会計|人分|おごり/u;
  const consumed=/\b(?:ate|drank|had|finished|consumed|mangiato|bevuto|consumato)\b|食べ|飲ん/u;
  if(/\b(?:for (?:tomorrow|later)|per domani|non (?:ne )?ho (?:ancora )?(?:mangiato|bevuto) (?:niente|nulla|nessun[oa])|haven't had any|no food consumed)\b|明日用/u.test(t)&&
     !/\b(?:i (?:did )?(?:eat|ate|had|drank)|ho (?:mangiato|bevuto) (?:il|lo|la|un|una))\b|食べた|飲んだ/u.test(t))return true;
  if(purchase.test(t)&&!consumed.test(t)&&!items.some(x=>words(x.name)&&words(t).includes(words(x.name))))return true;
  const payment=/\b(?:receipt|scontrino|ricevuta|split (?:the )?(?:check|bill)|paid for|diviso il conto|pagato per)\b|割り勘|レシート|払いました/u.test(t);
  const ate=/\b(?:i (?:ate|had|got|ordered|drank)|ho (?:ordinato|preso|mangiato|bevuto))\b|食べ|飲ん|注文/u.test(t);
  if(payment&&!ate&&(!items.length||!items.every(x=>words(t).includes(words(x.name)))))return true;
  const vague=/\b(?:some (?:of|bites|sips)|a few (?:bites|sips)|part of|un po' di|solo una parte)\b|少しだけ|何口か/u;
  if(vague.test(t)&&!/\d|half|quarter|metà|半分/u.test(t))return true;
  // A receipt can list different versions of the same drink. Flag an
  // explicit conflict without assigning new ingredients or scaling it.
  const selected=t.split(/[!?。！？]|\.(?!\d)|[,;]\s*(?=(?:my |the |this |but |and (?:my|the) |il |la ))/u)
    .find(s=>/\b(?:only|just (?!ate|drank|had|ordered)|solo|soltanto)\b|だけ|のみ/u.test(s));
  const caption=selected||t;
  if(items.length){
    const label=' '+words(caption)+' ',rows=' '+words(bill)+' ';
    const contains=(s,w)=>/[ぁ-んァ-ヶ一-龠]/u.test(w)?s.includes(w):s.includes(' '+w+' ');
    const variants=[['small','medium','large'],['hot','iced'],['regular','decaf'],['piccolo','medio','grande'],['soy','oat','almond'],['dark','white']];
    const named=items.filter(x=>words(x.name)&&contains(label,words(x.name))&&contains(rows,words(x.name)));
    const scoped=selected||named.length>0&&items.length>named.length&&
      !/\b(?:all|both|everything|whole order|tutto|tutti)\b|全部|すべて/u.test(t);
    for(const x of items){
      const name=words(x.name);
      // Do not require ingredient names to appear on the receipt.
      if(!name||!contains(rows,name))continue;
      const shared=name.split(' ').some(w=>contains(label,w));
      if(scoped&&!shared)return true;
      if(!shared||contains(label,name))continue;
      if(variants.some(set=>set.some(w=>contains(label,w)&&!contains(' '+name+' ',w))&&
        set.some(w=>!contains(label,w)&&contains(' '+name+' ',w))))return true;
    }
  }
  return false;
}
export function orderDocument(text){
  const t=normalize(text).slice(0,14000);
  if(receiptText(t))return true;
  if(/\b(?:nutrition facts|nutrition information|per 100\s*[gm]|valori nutrizionali)\b|栄養成分表示/iu.test(t))return false;
  if(/\bmenu\b|(?:^|[^\p{L}])men[ùú](?!\p{L})|お品書き|おしながき|献立|メニュー/iu.test(t))return true;
  if((t.match(/[$£¥￥€₱]\s*\d{1,5}|(?:\d{1,3},\d{3}|\d{2,5})\s*円|\b\d{1,3}(?:[,.]\d\d)?\s*€/g)||[]).length>1)return true;
  // Mixed-script scans can lose the yen mark but keep a column of prices.
  if(/[ぁ-んァ-ヶ]/u.test(t)){
    if(/\d{2,5}\s*円/u.test(t)&&/(?:単品|セット|お?すすめ|ご注文|一品料理|おしながき)/u.test(t))return true;
    const isolated=text.slice(0,14000).normalize('NFKC').match(/^[ \t:…・.]*\d{3,5}[ \t]*$/gmu)||[];
    if(isolated.length>=4&&/(?:料理|サラダ|ドリンク|セット|揚げ|焼き|丼|カレー|パスタ|ラーメン)/u.test(t))return true;
  }
  // Café boards often use a common currency heading or none at all.
  return /\b(?:caffetteria|pasticceria|caffe|espresso|croissant|cappuccino|latte|drinks?|beverages?|breakfast|pastries|starters|antipasti|dolci)\b/iu.test(t)&&
    (t.match(/\b\d{1,3}[.,]\d{2}\b/g)||[]).length>=5;
}
function scene(caption,panels,meal){
  const text=panels.filter(x=>typeof x==='string').join('\n').slice(0,14000);
  const title=[meal.name,meal.review?.question,meal.review?.assumption,...meal.items.map(x=>x.name)].join(' ');
  const typed=mentionedChains(caption),seen=mentionedChains(text),read=mentionedChains(title);
  const named=[...new Set([...typed,...seen])];
  const chain=named.length===1?named[0]:!named.length&&read.length===1?read[0]:null;
  const marketTerms=marketList(caption);
  // A single imperfect currency glyph must not defeat a whole price list.
  const regionWords=text.replace(/\bus\b/g,' ').replace(/[£¥￥]/g,' ');
  const yen=(text.match(/[¥￥]\s*\d{2,5}/g)||[]).length,gbp=(text.match(/£\s*\d{1,3}(?:[.,]\d{2})?/g)||[]).length;
  const place=marketList(regionWords);
  const printed=place.length?place:yen>=3&&yen>gbp*2?['JP']:gbp>=3&&gbp>yen*2?['GB']:marketList(text.replace(/\bus\b/g,' '));
  const target=marketTerms.length===1?marketTerms[0]:printed.length===1?printed[0]:null;
  const incompatible=marketTerms.length>1||marketTerms.length&&printed.length&& !printed.includes(target);
  const market=incompatible?null:target||(!marketTerms.length&&!printed.length&&marketList(title).length===1?marketList(title)[0]:null);
  const looksLikeMenu=/(?:^|[^\p{L}])men[ùú](?!\p{L})|お品書き|おしながき|献立/iu.test(text.normalize('NFKC'))||/\b(?:menu|order board|choose a dish|which (?:item|dish)|what (?:did you |would you like to )?order)\b|メニュー|献立/i.test([text,title,caption].join(' '))||orderDocument(text)||/burritos?,? tacos|foodmenu|choose (?:your|a) (?:size|topping)/i.test(text);
  return {chain,market,looksLikeMenu,incompatible,printed:text,title};
}
const identity=r=>[r.chain,r.market,r.id,r.size,r.milk].join('|');
const distinct=items=>[...new Map(items.map(x=>[identity(x.restaurant),x])).values()];
export function mealFor(items,question=''){
  const chain=items[0]?.restaurant?.chain;
  const title=items.map((x,i)=>i&&chain&&x.name.startsWith(chain+' ')?x.name.slice(chain.length+1):x.name).join(' + ');
  return {name:title.length<=84?title:items.length===1?title.slice(0,81)+'…':items[0].name.slice(0,55)+' + '+(items.length-1)+' more',items,
    review:{question,local:true,searched:false,links:[...new Set(items.map(x=>x.url).filter(Boolean))].slice(0,6)}};
}
function fromCaption(description,chain,market){
  const t=normalize(description);
  if(!t||exception.test(t))return;
  const direct=resolveOrder(t,{market});
  if(direct?.every(x=>x.restaurant.chain===chain))return direct;
  const text=t.replace(/^i (?:ordered|ate|got|had|want|chose|would like) /,'')
    .replace(/^(?:i['’]ll (?:have|get)|give me) /,'').replace(/^(?:a |the )?/,'')
    .replace(/\b(?:here|from (?:this|the) (?:menu|restaurant|place)|please)\b/g,' ')
    .replace(/(?: in (?:japan|the us|the usa|the uk|australia))?\s*[.!]?$/,'').replace(/\s+/g,' ').trim();
  const formatted=mentionedChains(text).length?text:chain+' '+text;
  const order=resolveOrder(formatted,{market});
  if(order?.length&&order.every(x=>x.restaurant.chain===chain))return order;
  if(chain==='Chipotle'&&market==='US'){
    const bowl=text.match(/^(?:a )?(?:burrito )?bowl(?:\s+in (?:the )?(?:us|usa))? (?:with|of) (.+?) (?:only|nothing else)[.]?(?: one serving of each[.]?)?$/);
    if(bowl)return resolveOrder('Chipotle US '+bowl[1]);
  }
}
function visibleDishes(text,chain,market){
  const normalized=' '+words(text)+' ',full=normalized.replaceAll(' ','');
  const matches=[];
  for(const row of menuIndex(chain,market)){
    // A milk variant cannot be inferred from a generic name. Only offer
    // regular milk as a clearly named option when the menu has variants.
    if(row.milk&&row.milk!=='milk')continue;
    const visible=row.aliases.some(alias=>{
      const key=words(alias);
      if(/[ぁ-ヿ一-龯]/u.test(key))return key.length>=2&&full.includes(key.replaceAll(' ',''));
      return key.length>3&&normalized.includes(' '+key+' ');
    });
    if(!visible)continue;
    const option=restaurantCandidates({chain,market,name:row.dish,size:row.size,milk:row.milk}).find(c=>c.exact&&identity(c)===identity(row));
    if(option)matches.push(option.item);
  }
  // Show a mix of dishes first when several sizes are printed.
  const groups=new Map();
  for(const item of distinct(matches)){
    const key=item.restaurant.dish;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(item);
  }
  const queue=[];
  const bySize=s=>({Regular:0,Medium:1,Tall:1,Small:2,Short:2,Large:3,Grande:3}[s]??4);
  const sets=[...groups.values()].map(g=>g.sort((a,b)=>bySize(a.restaurant.size)-bySize(b.restaurant.size)));
  for(let i=0;i<10&&queue.length<24;i++)for(const g of sets)if(g[i])queue.push(g[i]);
  return queue.slice(0,24);
}
export function menuReview({description='',panels=[],meal,photos=0}){
  if(!meal)return;
  const {chain,market,looksLikeMenu,incompatible,printed,title}=scene(description,panels,meal);
  const menu=photos&&looksLikeMenu;
  const clarify=q=>({name:'Menu',items:[],review:{question:q,links:[],searched:false}});
  const receipt=photos&&receiptText(normalize(printed));
  if(menu&&/^(?:what (?:looks|is|do you|would you)|which (?:one|would you)|can you recommend|any recommendations|cosa (?:mi )?consigli|おすすめは)/iu.test(normalize(description)))
    return clarify('Which item and size did you choose?');
  if((receipt&&receiptUnclear(description,meal.items,printed))||
     (menu&&selectionConflict(description,meal.items,printed,receipt))){
    return {...clarify('Which items did you eat or drink, and how much of each?'),name:receipt?'Receipt':'Menu'};
  }
  // A placeholder with macros is not a valid selection from a document.
  const generic=menu&&meal.items.length===1&&/^(?:(?:mixed|unknown|unidentified|assorted|generic) )?(?:meal|food|dish|plate|item|lunch|dinner|breakfast)$/u.test(words(meal.items[0].name));
  const clarifyServing=()=>clarify('I couldn’t match the order to this photo. Can you confirm the item and size?');
  if(!chain||!market||incompatible||!restaurantSources.some(x=>x.chain===chain&&x.market===market)){
    if(menu&&!description.trim())return clarify(!chain?'Which restaurant, country and dish did you choose?':!market?'Which country and menu item did you choose?':'Which item and size did you order?');
    if(generic)return clarifyServing();
    return;
  }
  const explicit=fromCaption(description,chain,market);
  if(explicit)return mealFor(explicit);
  if(!menu)return;
  const choices=visibleDishes(printed+' '+title,chain,market);
  if(!choices.length&&generic&&description.trim())return clarifyServing();
  if(!choices.length)return description.trim()?undefined:clarify('Which dish and size did you choose from '+chain+'?');
  const selection=mealFor(choices);
  selection.review.question=description.trim()?'Confirm your dishes and sizes. Custom changes are not included.':'Which dishes did you order?';
  return {...selection,name:chain,menuChoices:true};
}
export function selectionFrom(options,indices){
  if(!options?.menuChoices||!Array.isArray(options.items)||!Array.isArray(indices))return;
  const selected=[...new Set(indices)].filter(i=>Number.isInteger(i)&&i>=0&&i<options.items.length);
  if(selected.length<1||selected.length>12||selected.length!==indices.length)return;
  const items=selected.map(i=>structuredClone(options.items[i]));
  const result=mealFor(items);
  if(options.review.checks){
    result.review.checks=selected.map((i,pos)=>({...options.review.checks.find(x=>x.pos===i),pos})).filter(x=>x.state);
    result.review.direct=items.every(x=>x.receipt);
    if(result.review.checks.some(x=>x.state==='changed'))result.review.question='The online menu changed. Check the current serving before logging.';
  }
  return result;
}
