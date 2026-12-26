// Recovery when the remote model is unavailable. Nothing sends an image
// or free-form caption to search. A legible panel is a reference amount,
// never proof of an eaten serving or a product name.
import {gtin,panelInfo,badPanel,qualifiedFields} from './label.js?v=21u';
import {consumedVolume} from './package-column.js?v=21u';
import {panelFromText} from './product-proof.js?v=21n';
import {menuReview,mealFor,orderDocument} from './order-review.js?v=21s';
import {localVenue,finishSources} from './meal-sources.js?v=21u';

const panelKeys=['kcal','protein','carbs','fat'];
const labelText=/nutrition|energy|kcal|calories|carbohydrates?|prote[ií]n|nutri[zt]|脂質|炭水化物|栄養|たんぱく質/iu;
const board=/\b(?:restaurant|dishes|order here|appetizers|mains|menu|bistro|trattoria|starters)\b|メニュー|定食/iu;

// A product can advertise "restaurant-style" without being a menu.
// Limit the exception to a headed nutrition table and a literal modifier.
function menuPanel(text){
 if(!board.test(text))return orderDocument(text);
 const headed=/\b(?:nutrition (?:facts|information)|valori nutrizionali)\b|栄養成分表示/iu.test(text);
 return !headed||board.test(text.replace(/\brestaurant[ -]style\b/giu,''))||orderDocument(text);
}
const receipt=/\b(?:invoice|sales slip|order id|receipt no|subtotal|amount due|vat|card ending|cashier|transaction|receipt|scontrino|resto|importo|pagamento|totale euro|order number)\b|レシート|お預り|領収書|小計|お釣り|税込合計/iu;
export const receiptOnly=(text,caption='')=>{
 const cues=receipt.test(text)||/\border\s*#\s*\d+\b|伝票番号|取引番号/iu.test(text);
 return cues&&(!caption.trim()||/^(?:(?:read|scan|check|identify)(?: (?:the|my|this))?(?: (?:photo|receipt|order))?|receipt|scontrino|レシート|領収書)[.!。]?$/iu.test(caption.trim()));
};
const onePack=/^(?:front (?:and|&) back(?: of (?:the )?same (?:pack|product|item))?|same (?:pack|product|item)|fronte e retro|stesso prodotto|同じ商品|表と裏)[.。!]?$/iu;
const mealQuestion=question=>({name:'',items:[],review:{question,local:true,searched:false,links:[]}});
// A barcode is an identity cue. It must not turn a range, unreadable
// digit, non-equivalent unit or a missing column into an exact amount.
const limitedLabel=/[<>≤≥≈±〜～~]|\d[\d.,]* *(?:[µμum]?g|kcal|kj)? *(?:to|through|or|a|から) *\d|\d[.,\d]* *(?:[µμum]?g|kcal|kj)? *[–—−-] *\d|\b(?:trace[s]?|max|min|over|under|below|above|between|at most|or less|or more|or lower|or higher|maximum|minimum|approx(?:imately)?|about|circa|up to|at (?:least|most)|(?:more|less|greater) than|negligible|trascurabil\w*|meno di|massimo|minimo|inferiore|unter|weniger als|iu)\b|未満|以下|以上|以内|微量|最大|最小|程度|まで|前後|미만|이하|이상|約/iu;
const hasRef=row=>row&&!row.ambiguous&&row.grams.length+row.ml.length===1;
const readableCore=row=>panelKeys.filter(k=>Number.isFinite(row?.values?.[k]));
function printInfo(raw){
  const text=raw.normalize('NFKC').replace(/(\d\s*(?:ml|g)\s*\)?\s*)当り/giu,'$1当たり');
  const info=panelInfo(text);
  const scoped=text.match(/\b(?:per|por|pro|pour) +\d+(?:[.,]\d+)? *(?:g|ml) +\d+(?:[.,]\d+)? *(?:g|ml)\b/iu);
  if(scoped&&!info.column)return {...info,ambiguous:true,values:{}};
  return labelText.test(text)||info.ambiguous||Object.keys(info.values).length||
    /\b(?:per|por|pro|pour) *\d+ *(?:g|ml)\b|(?:g|ml) *\)?当たり/iu.test(text)?info:null;
}
// A serving in both ounces and grams and several independent
// mineral rows can survive a crease that hides two macronutrients.
// Offer only those fields, never fill the gaps from a generic food.
function supportedPartial(row,text){
 if(!hasRef(row)||row.column||row.containerFields?.length||row.issues.length||
    row.conflicts?.length||readableCore(row).length!==2||row.calculated?.length||
    !(row.values.kcal>0)||!(row.values.protein>0)||!row.grams.length||
    !/\bnutrition facts\b/iu.test(text)||/\b(?:gtin|per container\s*[:=]\s*\d+\s*g|as prepared|supplement facts)\b/iu.test(text))return false;
 const units=[...text.normalize('NFKC').matchAll(/\bserving size *:? *(\d+(?:\.\d+)?) *oz\.? *\( *(\d+(?:\.\d+)?) *g *\)/giu)];
 if(units.length!==1||+units[0][2]!==row.grams[0]||Math.abs(+units[0][1]*28.35-row.grams[0])>Math.max(1,.025*row.grams[0]))return false;
 const minerals=['na','ca','fe','potassium','mg','p','zn'].filter(k=>Number.isFinite(row.values[k]));
 const share=row.values.protein*4/row.values.kcal;
 return share>.2&&share<=1.05&&minerals.length>=3&&minerals.filter(k=>row.values[k]>0).length>=2&&
   ![...qualifiedFields(text)].some(k=>panelKeys.includes(k)||row.values[k]!=null);
}
export async function recoveredPhoto({description='',photos,panels,lookupProduct,signal,pin,token}){
 if(!Array.isArray(panels)||panels.length!==photos||!photos||panels.some(x=>typeof x!=='string'))return;
 signal?.throwIfAborted();
 const text=panels.join('\n');
 if(receiptOnly(text)){
   if(!receiptOnly(text,description)&&!/^\s*(?:check|read|scan|identify)(?: this| the)?(?: package| product| label| photo)?[.!]?\s*$/iu.test(description))return;
   return mealQuestion('Which items on the receipt did you eat, and how much?');
 }
 if(menuPanel(text)){
   const known=await localVenue(description,panels);
   if(known)return finishSources(known,{signal,pin,token});
   const selected=menuReview({description,panels,photos,meal:{name:'',items:[],review:{}}});
   if(selected?.items?.length)return finishSources(selected,{signal,pin,token});
   if(selected?.review?.question&&text.trim().length>8)return selected;
   return;
 }
 // Separate front and back views can contain two different products.
 // A complete panel can stand alone. Only combine data across a shared barcode.
 const codes=panels.map(line=>{
   const found=[...line.matchAll(/^GTIN ([\d]{8,14})$/gm)];
   if(found.length!==1)return;
   try{return gtin(found[0][1])}catch{}
 });
 const separateCodes=new Set(codes.filter(Boolean));
 if(photos>1&&separateCodes.size>1)return mealQuestion('These photos show different barcodes. Which product and amount did you have?');
 const together=photos===2&&onePack.test(description.trim());
 if(photos!==1&&(!codes.every(Boolean)||new Set(codes).size>1)){
   if(photos!==2||description.trim()&&!together||receipt.test(text))return;
   const candidates=panels.map((p,i)=>labelText.test(p)?i:-1).filter(i=>i>=0);
   if(candidates.length!==1){
     if(candidates.length>1&&panels[0]!==panels[1])
       return mealQuestion('More than one nutrition panel is visible. Which label and serving should I use?');
     return;
   }
   const i=candidates[0],other=panels[1-i].normalize('NFKC').trim();
   if(other&&!/^GTIN \d+$/u.test(other)&&(/^GTIN /mu.test(other)||Object.keys(panelInfo(other).values).length)){
     if(!/^GTIN /mu.test(other))return;
     return mealQuestion('Does the barcode belong to the label in the other photo? Scan the code and label together.');
   }
   // A speck on a wrapper can be read as a lone currency glyph.
   // Keep the price guard whenever it accompanies words or a number.
   const price=/(?:\d\s*[¥$€£]|[¥$€£]\s*\d|[^\s][^\n]*[¥$€£]|[¥$€£][^\n]*[^\s])/u.test(other);
   if(!other||other.length>360||!/\p{L}/u.test(other)||price||/\b(?:GTIN|price|ingredients?|fat|portion|servings?)\b|原材料|成分/iu.test(other))return;
   // A single self-contained panel may stand alone. Never use the other
   // photo's name, code or amount to fill a missing or conflicting field.
   const candidate=await recoveredPhoto({photos:1,panels:[panels[i]],signal});
   if(candidate?.items?.length!==1||!candidate.items[0].scanned?.length||
      panelKeys.filter(k=>candidate.items[0].scanned.includes(k)).length<3)return;
   const item=candidate.items[0];
   item.panelPhotos=Object.fromEntries(item.scanned.map(k=>[k,[i+1]]));
   const warning=/partial|limited|differ/i.test(candidate.review.question||'');
   candidate.review.question='Only the label in photo '+(i+1)+' was used. '+
     (warning?candidate.review.question:together?'Check the name and how much you ate.':'Same product in both photos? Check the amount you ate.');
   return candidate;
 }
 if(!together&&description.trim()&&!/^(?:check|scan|read|identify)(?: this| the)?(?: product| package| packaging| label| photo)?[.!]?$/i.test(description.trim()))return;
 const table=panels.map(printInfo);
 const hasPanel=table.some(Boolean);
 const restricted=limitedLabel.test(text)||table.some(p=>p?.issues?.length);
 const cols=table.filter(hasRef);
 // An incomplete single column may still preserve measured nutrients.
 // Never reconstruct one across several weak or unscoped panels.
 const complete=cols.find(p=>readableCore(p).length===4);
 const partial=cols.length===1&&readableCore(cols[0]).length===3&&
   !/(?:^|\s)[—–-](?:\s|$)/mu.test(text)&&!cols[0].issues.some(x=>/conflict|disagree/iu.test(x));
 const mineralPanel=photos===1&&!codes[0]&&cols.length===1&&supportedPartial(cols[0],text);
 const column=complete||(partial||mineralPanel?cols[0]:undefined);
 if(!column&&hasPanel&&codes[0]&&lookupProduct)
   return mealQuestion('The label is incomplete or has different serving columns. Can you show one clear column and its serving size?');
 // Two independently readable columns can share a code and disagree
 // about the formulation or reference amount. Require a selection.
 if(column&&table.some(other=>other&&other!==column&&readableCore(other).length>=3&&(
   !hasRef(other)||other.grams[0]!==column.grams[0]||other.ml[0]!==column.ml[0]||
   Object.entries(other.values).some(([k,n])=>column.values[k]!=null&&Math.abs(column.values[k]-n)>1e-7))))
   return mealQuestion('The photographed labels differ. Which column shows the product and serving you had?');
 // A matching barcode establishes product identity only. A second
 // partially legible column can still contradict the first.
 if(column)for(const other of table){
   if(!other||other===column)continue;
   if(other.ambiguous)return mealQuestion('The other photo has multiple serving sizes. Can you show one complete nutrition column?');
   const rows=Object.entries(other.values);
   if(!rows.length){
     if(other.grams.length||other.ml.length||other.issues.some(s=>/conflict|disagree/i.test(s)))return;
     continue;
   }
   if(other.grams[0]!==column.grams[0]||other.ml[0]!==column.ml[0]||
      rows.some(([k,n])=>column.values[k]!=null&&Math.abs(column.values[k]-n)>1e-7))return;
   if(other.values.b3!=null){
     if(column.values.b3!=null&&!!column.niacinEquivalent!==!!other.niacinEquivalent)return;
     column.niacinEquivalent=other.niacinEquivalent;
   }
   const calculated=[...new Set([...(column.calculated||[]),...(other.calculated||[])])].filter(k=>
     [column,other].every(part=>part.values[k]==null||part.calculated?.includes(k)));
   if(calculated.length)column.calculated=calculated;
   else delete column.calculated;
   Object.assign(column.values,other.values);
 }
 const qty=column?.ml[0]||column?.grams[0];
 const values=qty>0&&qty<=2000?Object.fromEntries(Object.entries(column.values).map(([k,n])=>[k,+(100*n/qty).toFixed(7)])):undefined;
 if(values&&badPanel(values))return;
 const code=codes[0];
 const withheld=new Set([...panelKeys,...panels.flatMap(p=>[...qualifiedFields(p)]),...table.flatMap(t=>t?.conflicts||[])]);
 const gaps=values?[...withheld].filter(k=>values[k]==null):[];
 let conflict=false;
 if(code&&lookupProduct){
  try{
    const record=await lookupProduct(code,signal);
    signal?.throwIfAborted();
    if(record?.barcode===code&&record.values&&record.name&&panelKeys.every(k=>Number.isFinite(record.values[k]))){
      const sourceQty=record.basisUnit==='serving'?null:100;
      const agrees=values&&sourceQty&&!!column?.ml.length===(record.basisUnit==='ml')&&
       readableCore(column).every(k=>Number.isFinite(record.values[k])&&Math.abs(record.values[k]-values[k])<=1e-6);
      // Never silently replace a printed zero with a positive catalog
      // amount. A different formulation needs the user's confirmation.
      const published=Object.keys(values||{}).filter(k=>record.published===true||record.published?.includes?.(k));
      conflict=!!values&&(!agrees||Object.keys(values).some(k=>!panelKeys.includes(k)&&
        Number.isFinite(record.values[k])&&(Math.abs(record.values[k]-values[k])>1e-6||
          k==='b3'&&!!record.niacinEquivalent!==!!column.niacinEquivalent)));
      // Front-of-pack claims are not exact quantities. When they conflict
      // with a positive catalogue entry, keep only the measured column.
      const claim=text.normalize('NFKC').toLowerCase();
      if(record.values.caffeine>0&&(/\b(?:caffeine[ -]?free|no caffeine|zero caffeine|senza caffeina)\b|カフェイン(?:ゼロ|なし|フリー|レス|0\s*mg)|ノンカフェイン/u.test(claim)||
         /(?:^|[^\p{N}.,])0(?:[.,]0+)?\s*mg\s*(?:of\s+)?caffeine\b/u.test(claim)||
         /\bcaffeine\s*(?::|=)?\s*(?:n\.?d\.?|not detected)\b/u.test(claim))||
         record.values.added>0&&/\b(?:no added sugars?|no sugars? added|without added sugars?|senza zuccheri aggiunti)\b|砂糖不使用|糖類無添加/u.test(claim)||
         record.values.sugar>0&&/\b(?:sugars?[ -]?free|zero sugars?|senza zuccheri)\b|糖類ゼロ/u.test(claim))conflict=true;
      if(!conflict&&!(values&&(gaps.length||restricted))){
        const raw={...record,checkProduct:true};
        if(values&&agrees){
          const scanned=Object.keys(values).filter(k=>!published.includes(k)||record.values[k]==null);
          const merged={...record.values,...Object.fromEntries(scanned.map(k=>[k,values[k]]))};
          if(!badPanel(merged)){
            raw.values=merged;
            if(Array.isArray(raw.unquantified)){
              raw.unquantified=raw.unquantified.filter(k=>!scanned.includes(k));
              if(!raw.unquantified.length)delete raw.unquantified;
            }
            if(scanned.includes('b3'))raw.niacinEquivalent=!!column.niacinEquivalent;
            raw.scanned=[...new Set([...(record.scanned||[]),...scanned])];
            const fromLabel=column.calculated?.filter(k=>scanned.includes(k));
            if(fromLabel?.length)
              raw.calculated=[...new Set([...(record.calculated||[]),...fromLabel])];
            raw.source='Photo label · '+record.source;
          }else conflict=true;
        }
        // Invalid merged subtotals must not fall back to the catalogue
        // and discard a printed value. Continue to the label-only draft.
        if(!conflict)return finishSources(mealFor([raw],'Barcode found. Check the package and enter the amount you ate.'),{signal});
      }
    }
  }catch{signal?.throwIfAborted()}
 }
 if(!values){
   if(conflict)return mealQuestion('The package and barcode disagree. Can you show the back label and serving size?');
   if(photos===1&&!code&&!receipt.test(text)&&!labelText.test(text)&&
       /\b(?:net wt|net weight|sweets?|chocolate|chocolat|chocolate bar|candy|bonbons?|cacao|soda|gummies|cioccolato|caramelle|sparkling|cola|biscotti|snack)\b|チョコ|キャンディ|グミ|内容量|炭酸飲料/iu.test(text))
     return mealQuestion('Can you add the back label or barcode and say how much you had?');
   return;
 }
 const ml=column.ml.length>0;
 const unit=ml?'ml':'g';
 const item={name:'Scanned food',note:qty+' '+unit+(column.containerFields?.length?' · includes rescaled package values':' on label')+' · amount to confirm',scanned:Object.keys(values),values,...(column.calculated?.length?{calculated:[...column.calculated]}:{}),...(column.niacinEquivalent?{niacinEquivalent:true}:{}),
   ...(gaps.length?{unquantified:gaps}:{}),source:'Photo label · confirm values',grams:qty,...(ml?{basisUnit:'ml',ml:qty}:{}),checkProduct:true,noAutoMatch:true};
 if(mineralPanel)return mealFor([item],'Partial label. Fat and carbohydrate are unreadable. Check the values and amount you had.');
 if(conflict)return mealFor([item],'The label and barcode record differ. Check the printed values and amount you ate.');
 if(gaps.length||restricted)return mealFor([item],'Partial label. Check missing or limited values and confirm the amount you ate.');
 return mealFor([item],
   'Check the label, name and amount you ate. The printed amount is shown.');
}

// One photograph plus a complete written meal can still be reviewed when
// vision is unavailable. The image never establishes this fallback's facts.
// Reject photo-specific directions, packaging and unaccounted-for views.
export async function writtenMeal({description,photos,panels,pin,token,forceSearch,signal}){
 if(photos!==1||typeof description!=='string'||!description.trim()||description.length>360||
    !Array.isArray(panels)||panels.length!==1||typeof panels[0]!=='string')return;
 const words=description.normalize('NFKC').trim(),seen=panels[0].normalize('NFKC').trim();
 if(/\b(?:this|these|that|pictured|picture|shown|see|photo|image|label|pack|barcode|scan|guess|extra|except|instead|without|substitute|shared|forgot|more|my friend|half|ate some|rather|also|plus|another|menu|foto|immagine|etichetta|anche|senza|altra|metà)\b|写真|これ|ここ|それ|追加|抜き|半分|残し|弁当|と一緒|[?？]/iu.test(words)||
    /\b(?:GTIN|EAN|kcal|kJ|per 100|label|calories|servings? per|ingredients|protein|nutrition|energy|allergens?|carbohydrate|grassi|calorie|proteine)\b|[0-9]{8,14}|たんぱく質|脂質|炭水化物|原材料|栄養/iu.test(seen))return;
 const {lookupAllowed}=await import('./dining-language.js?v=21u');
 const publicText=lookupAllowed(words);
 const printed=seen.length>2;
 const menu=board.test(seen);
 if(printed&&!menu)return;
 const close=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
 const explain=meal=>{
   if(!meal?.items?.length||meal.menuChoices)return;
   const original=meal.review?.question||'';
   return {...meal,review:{...meal.review,question:('Based on your text. Check anything else in the photo. '+original).trim()}};
 };
 signal?.throwIfAborted();
 const {initialIntent,searchPublic,diningPortion}=await import('./dining-search.js?v=21u');
 const intent=publicText&&initialIntent(words);
 if(menu&&(!intent||!close(seen).includes(close(intent.venue))||!close(seen).includes(close(intent.dish))))return;
 if(!printed){
  const {directReview}=await import('./meal-sources.js?v=21u');
  const typed=await directReview(words,{signal,allowRecipe:true,online:publicText,pin,token});
  signal?.throwIfAborted();
  if(typed?.items?.length&&typed.review?.local&&typed.items.every(x=>x.restaurant||!x.barcode&&!x.checkProduct&&!x.published?.length)){
   return explain(typed);
  }
 }
 if(!intent||!forceSearch||intent.kind!=='venue')return;
 const web=await searchPublic(intent,{caption:words,signal,pin,token});
 signal?.throwIfAborted();
 const portion=await diningPortion(words,web);
 signal?.throwIfAborted();
 return explain(portion);
}

// Call only after the regular recovery path declined. Uncertain OCR never
// supplies numbers, and a barcode proves neither variant nor consumption.
export function incompletePackage(panels,description=''){
 if(!Array.isArray(panels)||!panels.length||panels.length>6||panels.some(t=>typeof t!=='string')||
   typeof description!=='string'||description.length>160)return;
 const text=panels.join('\n').normalize('NFKC');
 if(!text.trim()||receipt.test(text)||board.test(text)||orderDocument(text)||
    /(?:^|\s)(?:menu|restaurant|receipt|bill|invoice|ordered|order no|scontrino|menù|tavolo)\b|会計|レシート|注文|メニュー/iu.test(description+' '+text))return;
 const intake=eatenCaption(description);
 const neutral=!description.trim()||onePack.test(description.trim())||!!intake||
   /^(?:check|scan|read|identify)(?: this| the)?(?: product| package| packaging| label| photo)?[.!]?$/iu.test(description.trim());
 if(!neutral)return;
 const printed=/\b(?:nutrition (?:facts|information)|valori nutrizionali|serving size|energy|calories|kcal|kj|per (?:serving|100\s?(?:g|ml))|nährwerte|valeurs nutritionnelles)\b|栄養成分|エネルギー|熱量|たんぱく質|炭水化物|食塩相当量/iu;
 // Recognition can join the number to its unit or split a Japanese
 // heading between glyphs. This cue only asks for a new picture.
 const compact=x=>/\d(?:kcal|kj)\b/iu.test(x)||
   /(?:成[ \t]*分[ \t]*表[ \t]*示|\b(?:servings? per |servings?\b.{0,15}\bportions?\b))/iu.test(x)&&/\d/.test(x);
 const panelsWithData=panels.filter(x=>printed.test(x)||compact(x.normalize('NFKC'))||Object.keys(panelInfo(x).values).length>=2);
 const codes=panels.filter(x=>/^GTIN \d{8,14}$/mu.test(x));
 if(!panelsWithData.length){
   if(intake){
     if(codes.length||/\b(?:ingredients|ingredienti|zutaten|ingrédients)\s*[:：]|原材料名/iu.test(text))
       return mealQuestion('Can you show the nutrition table with its serving size?');
     return;
   }
   if(codes.length)return mealQuestion('The code alone did not confirm a product. Can you add its nutrition label and the amount you had?');
   if(/\b(?:ingredients|ingredienti|zutaten|ingrédients)\s*[:：]|原材料名/iu.test(text))
     return mealQuestion('Can you add the nutrition table and say how much you had?');
   return;
 }
 if(panelsWithData.length>1||codes.length&&panels.length>1)
   return mealQuestion('Can you show one product at a time, with the serving size and nutrition together?');
 const info=panelInfo(panelsWithData[0]);
 if(info.ambiguous||info.grams.length+info.ml.length!==1)
   return mealQuestion('Can you show one complete nutrition column including the serving size in g or ml?');
 return mealQuestion('Could you retake the label straight on, with the amounts and units in focus?');
}

// Amounts stated as consumed are independent of the printed reference.
// Bind them only to a self-contained label. Never infer how many pieces
// come in a package from its net weight or the number of photos.
function eatenCaption(raw){
 if(typeof raw!=='string'||raw.length>150)return;
 // Expand common fractional counts before normalization joins “1½”
 // into “11⁄2”. Never turn a count into a mass without the printed basis.
 let s=raw.replace(/([0-9]*)[ \t]*([¼½¾])/gu,(_,n,f)=>' '+(Number(n)+({'¼':.25,'½':.5,'¾':.75})[f]))
   .normalize('NFKC').trim().toLowerCase().replace(/[.。!]$/u,'').replace(/[ \t]+/g,' ');
 s=s.replace(/ (?:([1-9]\d?) )?(1\/2|1\/4|3\/4) (?=[a-z])/u,(_,whole,f)=>' '+(Number(whole||0)+({'1/2':.5,'1/4':.25,'3/4':.75})[f])+' ');
 const measured=consumedVolume(s);
 if(measured)return {unit:'ml',n:measured.amount,full:measured.full,together:false};
 const pair=s.split(/[;:。]\s*|\.\s+/u);
 const together=pair.length===2&&onePack.test(pair[0]);
 if(together){
   s=pair[1];
   const amount=consumedVolume(s);
   if(amount)return {unit:'ml',n:amount.amount,full:amount.full,together};
 }
 // Location does not supply identity or a serving. Keep the anchored
 // consumption grammar and disallow venue names or extra food clauses.
 s=s.replace(/ in (?:japan|italy|italia|giappone|the philippines)$/u,'');
 s=s.replace(/^i (ate|had|drank) half (?:a|an) /,'i $1 half ');
 // A spoken count is not a gram amount. Normalize only matching Italian
 // serving nouns. The label below must still provide the piece size.
 s=s.replace(/^(ho (?:mangiato|bevuto) )(?:(un|mezzo) (biscotto)|(una|mezza) (barretta|porzione)|(due|tre) (biscotti|barrette|porzioni))$/u,
    (_,prefix,a,b,c,d,e,f)=>prefix+({un:1,una:1,mezzo:.5,mezza:.5,due:2,tre:3})[a||c||e]+' '+(b||d||f));
 const latin=s.match(/^(?:i (?:ate|had|drank|consumed)|ho (?:mangiato|bevuto)) (an?|one|two|three|half|[0-9]{1,4}(?:[.,]\d{1,2})?) *(g|grams?|grammi|ml|servings?|bars?|cookies?|biscuits?|slices?|pieces?|bottles?|cans?|barrett[ae]|biscott[oi]|porzion[ei])$/u);
 const jp=s.match(/^([0-9]{1,4}(?:[.,]\d{1,2})?) *(g|ml|個|袋|本|缶|枚|杯|カップ)(?:を)?(?:食べた|食べました|飲んだ|飲みました)$/u);
 const m=latin||jp;
 if(!m)return;
 const n=({an:1,a:1,one:1,two:2,three:3,half:.5})[m[1]]??Number(m[1].replace(',','.'));
 const unit=/^(?:grams?|grammi)$/.test(m[2])?'g':m[2].replace(/s$/,'').replace(/barrett[ae]/,'barretta').replace(/biscott[oi]/,'biscotto').replace(/porzion[ei]/,'porzione');
 if(!(n>0)||/^(?:g|ml)$/.test(unit)&&!/^\d/.test(m[1]))return;
 return {n,unit,together};
}
function eatenAmount(c,raw,ref,unit){
 // A package size explicitly printed on the panel may contradict the
 // caption. Keep reference columns like "per 100 ml" separate.
 if(c.full){
   const printed=raw.normalize('NFKC').toLowerCase();
   const explicit=printed.matchAll(/(?:\b(?:net (?:volume|contents?)|bottle size|can size|contenuto netto|volume netto|(?:one|1|per) (?:can|bottle|carton|bottiglia|lattina))\b|内容量|1 *(?:本|瓶|缶|パック)) *[:(]? *([0-9]{1,4}(?:[.,]\d+)?) *(ml|cl|l)(?![a-z])/gu);
   for(const m of explicit)if(Math.abs(Number(m[1].replace(',','.'))*({ml:1,cl:10,l:1000})[m[2]]-c.full)>.001)return;
   if(/(?:\bper (?:can|bottle|carton|bottiglia|lattina)\b|1 *(?:本|瓶|缶|パック)当たり)/u.test(printed)&&ref!==c.full)return;
 }
 if(c.unit==='g'||c.unit==='ml')return c.unit===unit?c.n:null;
 if(c.n>30)return;
 let text=raw.normalize('NFKC').toLowerCase();
 // A printed serving may give a verified metric weight and an
 // approximate piece count. Only the serving is eligible. Never turn
 // "about 12 crackers" into the weight of one cracker.
 if(unit==='g'&&(c.unit==='serving'||c.unit==='porzione')){
   const counted=/^ *serving size *:? *(?:(?:[1-9]\d? +(?:tortillas?|packets?|crackers?|chips?|crisps?|pretzels?)|about +[1-9]\d? +(?:chips?|crisps?|crackers?|pieces?|pretzels?|cookies?)) *\( *(\d+(?:[.,]\d+)?) *g *\)) *$/gmu;
   const hit=[...text.matchAll(counted)];
   if(hit.length){
     if(hit.length!==1||text.match(/\bserving size\b/gu)?.length!==1||
        /\b(?:each|ea|per (?:piece|packet|tortilla|cracker|chip|crisp|pretzel|item)|prepared|reconstituted|approx(?:imately)?)\b/iu.test(text))return;
     text=text.replace(counted,'serving size $1g');
   }
   // "1 oz (28g/About 12 crackers)" is checked by both the ounce
   // consistency guard and the panel reader. Do not drop a second mass.
   text=text.replace(/^ *(serving size *:? *\d+(?:[.,]\d+)? *oz\.? *\( *\d+(?:[.,]\d+)? *g) *\/ *about *[1-9]\d? *(?:crackers|chips|crisps|pretzels|pieces) *\) *$/gmu,'$1)');
 }
 const uncertain=hit=>{
   const at=hit.index+(hit[0].match(/^\s*/u)?.[0].length||0);
   const a=text.lastIndexOf('\n',at-1)+1,b=text.indexOf('\n',at);
   // “Per bar (55 g)” is itself the basis. A second “per bar” next
   // to a multi-piece serving contradicts its combined mass.
   const outside=text.slice(a,at)+' '+text.slice(hit.index+hit[0].length,b<0?undefined:b);
   // OCR may wrap "each" or a second serving definition onto its own
   // line. Do not divide a per-piece mass a second time.
   const others=text.slice(0,a)+'\n'+(b<0?'':text.slice(b+1));
   if(/(?:^\s*(?:each\b|ea\.?(?:\s|$)|per (?:item|piece|cookie|biscuit|bar|slice|can|bottle)\b|ciascun[ao]\b)|\d\s*(?:g|ml)\s*\)?\s*(?:each\b|per (?:item|piece|cookie|biscuit|bar|slice|can|bottle)\b)|\d+\s*(?:items?|pieces?|cookies?|biscuits?|bars?|slices?|cans?|bottles?)\s*[:=(,]?\s*\d+\s*(?:g|ml)\b)/imu.test(others))return true;
   return /(?:\beach\b|per (?:item|piece|cookie|biscuit|bar|slice|can|bottle)\b|ciascun[ao]|a pezzo|approx(?:imately)?|about|circa|at least|up to|minimum|maximum|約|[<>≈~])/iu.test(outside);
 };
 if(c.unit==='serving'||c.unit==='porzione'){
   const markers=[...text.matchAll(/\b(?:serving size|per serving|per porzione) *[:(]* *(?:[1-9]\d? +(?:bars?|cookies?|biscuits?|slices?|pieces?|barrett[ae]|biscott[oi]) *[,(] *)?(\d+(?:[.,]\d+)?) *(g|ml)\b/g)];
   // A cup, spoon or ounce count belongs to the serving heading.
   // The printed metric quantity already covers that whole serving.
   // Neither infer a cup volume nor multiply the label by its count.
   const measured=[...text.matchAll(/\bserving size *:? *([1-9]\d?(?:[.,]\d+|\/[1-9]\d?)?|0[.,]\d*[1-9]\d*) *(cups?|tbsp|tsp|fl\.? *oz|oz)\.? *\( *(\d+(?:[.,]\d+)?) *(g|ml) *\)/gu)];
   if(measured.length){
     if(measured.length!==1||markers.length||text.match(/\bserving size\b/gu)?.length!==1||
        /\b(?:each|ea|per (?:cup|tbsp|tsp|oz)|prepared|reconstituted|approx(?:imately)?)\b/iu.test(text))return;
     const hit=measured[0];
     if(uncertain(hit)||+hit[3].replace(',','.')!==ref||hit[4]!==unit)return;
     const [count,den=1]=hit[1].replace(',','.').split('/').map(Number);
     const measure=hit[2].replace(/[. ]/g,'').replace(/cups$/,'cup');
     // Consistency veto only. Allow regional and rounded label sizes.
     // Never turn a volume into grams or vice versa via assumed density.
     if(measure==='oz'&&unit!=='g'||measure==='floz'&&unit!=='ml')return;
     if(unit==='ml'||measure==='oz'){
       const [low,high]=({cup:[180,260],tbsp:[13,21],tsp:[4,6],floz:[27,32],oz:[26,31]})[measure];
       const amount=count/den;
       if(ref<low*amount-.5||ref>high*amount+.5)return;
     }
     return ref*c.n;
   }
   if(markers.length===1&&!uncertain(markers[0])&&+markers[0][1].replace(',','.')===ref&&markers[0][2]===unit)return ref*c.n;
   return;
 }
 // Only a single adjacent count and mass/volume pair establishes
 // the size of a named piece. The unit is restricted by eatenCaption.
 const jp=/^(?:[個袋本缶枚杯]|カップ)$/.test(c.unit);
 const name=({barretta:'barrett[ae]',biscotto:'biscott[oi]'})[c.unit]??c.unit;
 // A glass specified in 杯 and a pot labelled カップ need their own
 // printed bases. Never assign a generic cup volume.
 const boundary=name==='杯'?'(?:^|[\\s(示]|コップ)':'(?:^|[\\s(示])';
 const heading=jp?boundary+'([1-9]\\d?) *'+name:'\\b(?:serving size|per serving|per portion|per) *[:(]* *(?:([1-9]\\d?) +)?'+name+'s?';
 const re=new RegExp(heading+' *[,:(] *([1-9]\\d{0,3}(?:[.,]\\d+)?) *(g|ml) *\\)'+(jp?' *(?:当たり|当り|あたり)':''),'gu');
 const hits=[...text.matchAll(re)];
 if(hits.length!==1||uncertain(hits[0]))return;
 const [,count,mass,basis]=hits[0];
 if(!jp&&!count&&/(?:s|barrette|biscotti) *\(/.test(hits[0][0]))return;
 if(+mass.replace(',','.')!==ref||basis!==unit)return;
 return c.n*ref/Number(count||1);
}
// A printed row with separate name, value and unit cells is safe to
// join if the entire row has just one quantity. Retain ranges verbatim.
function singleColumnText(raw){
 const t=raw.slice(0,30000).normalize('NFKC');
 if(raw.length>30000||!/(?:栄養成分|nutrition|nutrizionali)/iu.test(t))return raw;
 // Some Italian declarations separate each row name from its value
 // with a comma. Leave decimal commas and detached numbers in place.
 const rows=/\bvalori nutrizionali(?: medi)?,[ \t]*per 100 *(?:ml|g)\b/iu.test(t)&&
   ['grassi','carboidrati(?: p\\.d\\.)?','proteine'].every(key=>new RegExp('^'+key+',[ \\t]+\\d+(?:[.,]\\d+)? *g\\b','imu').test(t))?
   t.replace(/^([a-zàèìòù .\d–-]{2,55}),[ \t]+(?=per \d|\d)/gimu,'$1 ')
     .replace(/^carboidrati p\.d\.(?= +\d)/gimu,'carboidrati'):t;
 return rows.replace(/^([ \t]*表示単位[ \t]*[:|][ \t]*)([1-9]\d? *(?:個|袋|本|缶|枚) *\(\d+(?:\.\d+)? *(?:g|ml)\))[ \t]*$/gimu,'$1$2当たり')
   .replace(/(ビタミンB)_\{(1|2|3|5|6|7|9|12)\}/giu,'$1$2')
   .replace(/^([ \t]*[\p{L}][\p{L} \t]{0,48}(?:1|2|3|5|6|7|9|12)?)[ \t]*\|[ \t]*(\d+(?:[.,]\d+)?(?:[ \t]*[~〜–-][ \t]*\d+(?:[.,]\d+)?)?)[ \t]*\|[ \t]*([μµum]?g|kcal|kj)[ \t]*$/gimu,'$1 $2 $3');
}
// The manual label editor has its own editable basis. Pre-fill its
// Consumed field only when the exact same visible column supports it.
export function labelIntake(caption,raw,disputed){
 if(typeof raw!=='string'||raw.length>30000)return;
 const c=eatenCaption(caption);
 if(!c||c.together||receipt.test(raw)||menuPanel(raw))return;
 const col=printInfo(raw);
 if(!hasRef(col)||col.column||col.conflicts?.length)return;
 let portionText=raw;
 if(!readableCore(col).length){
   // In the editable form a legible mineral block can still belong to
   // one clear serving. Never infer calories or enter a meal from it.
   if(!Array.isArray(disputed)||!col.grams.length||col.containerFields?.length||
      !['g','serving','porzione'].includes(c.unit)||raw.match(/\bserving size\b/giu)?.length!==1||
      /\b(?:supplement facts|per (?:pack|ounce|piece)|prepared|reconstituted)\b/iu.test(raw))return;
   const amounts=['d','na','ca','fe','potassium','mg','p','zn','c'].map(k=>col.values[k]).filter(Number.isFinite);
   if(amounts.length<4||amounts.filter(n=>n>0).length<2)return;
   // Outer grid marks sometimes look like an isolated 1. The panel
   // reader already confirmed the metric amount. Only remove marginal
   // noise around the heading, never alter the count, amount or units.
   if(c.unit==='serving'&&!col.issues.length&&/\bnutrition facts\b/iu.test(raw)&&
      /\bamount per serving\b/iu.test(raw)&&!/\bper *(?:\d|container|package)/iu.test(raw.replace(/\bservings per container\b/giu,'')))
     portionText=raw.replace(/^[ \t|]*(?:1[ \t]+)?(serving size +about +[1-9]\d? +(?:crackers|pretzels|chips|crisps|pieces|cookies) *\( *\d+(?:[.,]\d+)? *g *\))[ \t|/=]*$/imu,'$1');
 }
 const unit=col.ml.length?'ml':'g',ref=col.ml[0]||col.grams[0];
 if(col.issues.length){
   // A disputed nutrient cannot change a separate, double-checked mass.
   // Keep the editor warning, withheld values and manual confirmation.
   if(!Array.isArray(disputed)||!disputed.length||
      disputed.some(k=>panelKeys.includes(k)||col.values[k]!=null)||
      col.issues.length!==1||!/^Scanner readings disagree\./.test(col.issues[0])||
      unit!=='g'||!['g','serving','porzione'].includes(c.unit)||col.containerFields?.length||
      raw.match(/\bserving size\b/giu)?.length!==1||
      /\b(?:each|ea|prepared|reconstituted|per (?:oz|ounces?|servings?|pack(?:age)?|portion|\d+(?:\.\d+)? *(?:g|ml|oz)?))\b/iu.test(raw))return;
   const hit=raw.match(/^[ \t]*serving size *:? *(\d+(?:\.\d+)?) *oz\.? *\( *(\d+(?:\.\d+)?) *g *\) *$/imu);
   if(!hit||!(Number(hit[1])>0)||Number(hit[2])!==ref||Math.abs(Number(hit[1])*28.35-ref)>Math.max(.5,ref*.025))return;
 }
 const value=eatenAmount(c,portionText,ref,unit);
 if(value>=.1&&value<=5000)return {amount:Math.round(value*1000)/1000,ref,unit};
}
function plainWrapper(raw){
 const s=raw.normalize('NFKC').trim();
 return s.length<=110&&/\p{L}/u.test(s)&&/^[\p{L}\p{M} .’'&®™\s-]+$/u.test(s)&&
   !printInfo(s)&&!/\b(?:gtin|ingredients?|ingredienti|barcode|free|zero|without|senza|no|light|diet|low|reduced|less|contains?|added|servings?|portions?|sugar|sale|salt|sodio|fat|caffeine|decaf|vitamin\w*)\b|ゼロ|原材料|無糖|不使用|カフェイン|含有|糖質|栄養/iu.test(s);
}
// A manufacturer address may contain a street-number range. A bound
// on saturated fat is not a bound on total fat. Do not remove either
// from the actual evidence, only scope the separate partial-core guard.
function limitedCore(text){
 if(!limitedLabel.test(text))return false;
 const safe=text.replace(/\b(?:ltd|inc|corp)\.?\s+\d{1,4}(?:-\d{1,4}){1,2},(?= *[a-z])/giu,' ')
   .replace(/\(\s*of which (?:saturates|saturated fat|sugars)\s*<\s*\d+(?:[.,]\d+)?\s*g\s*\)/giu,' ');
 return limitedLabel.test(safe)||[...qualifiedFields(text)].some(k=>panelKeys.includes(k));
}

// A noisy wrapper can belong to another product. In a partial read
// require the user to confirm the pair and find two adjacent words
// from the product heading before accepting such a wrapper. Never
// use the wrapper itself to infer the name, portion or any values.
function corroboratesTitle(label,wrapper){
 const terms=s=>s.normalize('NFKC').toLowerCase().match(/\p{L}+/gu)||[];
 const title=terms(label.trim().split(/\n/u,1)[0].slice(0,100));
 const words=terms(wrapper);
 const meaningful=s=>s.length>=4&&!/^(?:food|facts|nutriti\w*|information|serving|size|weight|contains|portion|energy|valori|ingredients?|product|calories|sugar|salt|protein|carbs|carbohydrate|typical|values|dietary|fiber|total|made|with|from|your|free)$/u.test(s);
 return title.some((s,i)=>meaningful(s)&&title[i+1]&&meaningful(title[i+1])&&
    words.some((w,j)=>w===s&&words[j+1]===title[i+1]));
}

// A translated panel and a damaged table can coexist on one wrapper.
// Use a single, independently sufficient panel only. Never infer the
// unscoped table's denominator, or use it to fill in a missing field.
function damagedCompanion(primary,other,texts){
 if(!other||other.ambiguous||other.column||other.grams.length||other.ml.length||other.conflicts?.length||
    other.issues.some(msg=>!/Scanner readings disagree/i.test(msg))||
    texts.some(t=>/\b(?:GTIN|EAN|barcode|SKU|price|diet|reduced|light|decaf)\b|(?:caffeine|sugars?|fat)[ -]?free|(?:no|zero|without) (?:fat|(?:added )?sugars?|caffeine)|senza (?:grassi|zuccheri|caffeina)|無糖|ゼロ|ノンカフェイン|[¥$€£]\s*\d/iu.test(t.normalize('NFKC'))))return;
 const [a,b]=texts;
 const alt=b.normalize('NFKC');
 // A missing basis can also mean an unfamiliar serving or package
 // declaration. Do not accept an unparsed second size as agreement.
 if(!other.issues.length||
    /\b(?:per|par|por|pro|pour|servings?|portion|porzione|net wt|net weight|net contents)\b[^\n]{0,55}\d[\d.,]*\s*(?:[km]?g|ml|cl|l|oz)\b|\d[\d.,]*\s*(?:g|ml)\s*\)?\s*(?:当た?り|あたり)/iu.test(alt)||
    /(?:^|\n)\s*[<≤≦>≥≧]?\s*\d+(?:[.,]\d+)?\s*(?:g|mg|[µμu]g)\s+(?:of\s+)?(?:carbs?|carbohydrates?|sugars?|protein|fat|sodium|caffeine|vitamin\w*)\b/imu.test(alt))return;
 if(!/nutrition\s+(?:facts|information)|valori nutrizionali|栄養成分/iu.test(a)||
    !/ocr readings differ/i.test(b)||!/(?:栄養成分|nutrition(?:al)?(?:facts|information)|valorinutrizionali)/iu.test(b.replace(/\s+/gu,'')))return;
 const bad=new Set([...qualifiedFields(a),...qualifiedFields(b)]);
 if(/\bcaffeine\s*[:=]?\s*(?:n\.?d\.?|not detected)\b|カフェイン(?:なし|フリー|レス|0\s*mg)/iu.test(alt))bad.add('caffeine');
 if(primary.values.b3!=null&&other.values.b3!=null&&!!primary.niacinEquivalent!==!!other.niacinEquivalent)bad.add('b3');
 let corroborated=0;
 for(const [key,value] of Object.entries(other.values)){
   if(primary.values[key]==null)continue;
   if(Math.abs(primary.values[key]-value)>1e-6)bad.add(key);
   else if(value>0&&!bad.has(key))corroborated++;
 }
 if(!(primary.values.kcal>0&&primary.values.kcal===other.values.kcal)||corroborated<4||
    readableCore(primary).some(k=>bad.has(k))||
    !['fat','protein','carbs'].some(k=>primary.values[k]>0&&primary.values[k]===other.values[k]))return;
 // 糖質 and 糖類 are different declarations. A translation can use
 // "sugar" for the former, which cannot establish the sugar total.
 const jp=b.replace(/\s+/gu,'');
 if(/糖質/u.test(jp)&&!/糖類/u.test(jp))bad.add('sugar');
 return bad;
}
// A noisy wrapper need not have a nutrient column to disclose a different
// pack. Check consistency only. Never infer consumption from a pack size.
function wrapperConflict(raw,label,ref,unit){
 const text=raw.normalize('NFKC').toLowerCase(),panel=label.normalize('NFKC').toLowerCase();
 const servings=panel.match(/\b([1-9]\d?(?:\.\d+)?) +servings? per (?:container|package|pack|box|bag|bottle|can)\b/u);
 const expected=servings?Number(servings[1])*ref:null;
 const pieces=panel.match(/\bserving size *:? *([1-9]\d?) +(bars?|cookies?|slices?|pieces?|biscuits?|bottles?|cans?) *\(/u);
 if(pieces){
   const kind=pieces[2].replace(/s$/u,'');
   for(const hit of text.matchAll(/\b([1-9]\d?) +(bars?|cookies?|slices?|biscuits?|bottles?|cans?)\b/gu)){
     if(kind!=='piece'&&kind!==hit[2].replace(/s$/u,'')||
        servings&&Number(hit[1])!==Number(servings[1])*Number(pieces[1]))return true;
   }
 }
 // Ignore a lot number, address or year. A competing mass/volume needs
 // either a matching serving or an independently printed container count.
 for(const m of text.matchAll(/(?:^|[^\d.,])(?:([1-9]\d?)\s*[x×]\s*)?(\d{1,5}(?:[.,]\d+)?)\s*(kg|g|grams?|ml|cl|l|fl\.?\s*oz|oz)(?![\p{L}])/gu)){
   const u=m[3],volume=/^(?:ml|cl|l|fl)/u.test(u);
   if(unit!==(volume?'ml':'g')||u.startsWith('fl'))return true;
   const value=Number(m[2].replace(',','.'))*Number(m[1]||1)*
     (u==='kg'||u==='l'?1000:u==='cl'?10:u==='oz'?28.3495:1);
   const target=expected??ref;
   if(Math.abs(value-target)>Math.max(.01,u==='oz'?target*.015:0))return true;
 }
 return false;
}
async function eatenPanel(options){
 const c=eatenCaption(options.description),panels=options.panels;
 if(!c||!Array.isArray(panels)||panels.length!==options.photos||
   !(panels.length===1||panels.length===2&&c.together)||panels.some(p=>typeof p!=='string'))return;
 if(panels.some(p=>receipt.test(p)||menuPanel(p)))return;
 // Never concatenate tables. A second explicitly paired photo may
 // provide a plain wrapper, never a product name, claim or quantity.
 const candidates=panels.map((text,i)=>({text,i})).filter(({text})=>
   /\b(?:grassi|carboidrati|proteine)\b/iu.test(text)||
   /[|\t]/.test(text)&&/\b(?:typical values|nutrition(?:al)? information|nutrition declaration)\b/iu.test(text));
 if(candidates.length===1&&['g','ml'].includes(c.unit)&&c.n>=.1&&c.n<=5000){
   const {text,i}=candidates[0];
   const plain=panels.length===1||plainWrapper(panels[1-i]);
   const pair=plain&&!/^GTIN /mu.test(text)&&
     !/(?:ocr readings differ|[<>≤≥≈~]|circa|almeno|fino a|meno di|massimo|minimo|tracce)/iu.test(text)&&panelFromText(text);
   if(pair?.portion&&pair.unit===c.unit&&pair.portion.unit===c.unit&&pair.quantity===100){
     // The two printed columns do not override an explicit net size.
     if(c.full&&eatenAmount(c,text,pair.portion.quantity,pair.unit)!==c.n)return;
     const col=c.n===pair.portion.quantity?pair.portion:pair;
     const values=Object.fromEntries(Object.entries(col.values).map(([k,n])=>[k,n*100/col.quantity]));
     if(badPanel(values))return;
     const item={name:'Scanned food',source:'Photo label · confirm values',scanned:Object.keys(values),
       values,grams:c.n,userWeight:true,checkProduct:true,noAutoMatch:true,calculated:[...col.converted],
       ...(c.unit==='ml'?{basisUnit:'ml',ml:c.n}:{}),
       note:c.n+' '+c.unit+' consumed · label per '+col.quantity+' '+c.unit};
     if(panels.length>1)item.panelPhotos=Object.fromEntries(item.scanned.map(k=>[k,[i+1]]));
     const used=panels.length>1?'Only the label in photo '+(i+1)+' was used. ':'';
     return mealFor([item],used+'Check the printed column and amount you had.');
   }
 }
 const prepared=panels.map(singleColumnText);
 // A count between a printed ounce weight and its metric equivalent
 // can be approximate. Ignore only that count for a stated serving,
 // then re-check both weights. Never assign a piece weight.
 if(panels.length===1&&(c.unit==='serving'||c.unit==='porzione')&&
    !/\b(?:each|per (?:chip|piece|cracker|pretzel|crisp))\b/iu.test(prepared[0]))
   prepared[0]=prepared[0].replace(/^ *(serving size *:? *[1-9]\d?(?:[.,]\d+)? *oz\.?) *(?:\/ *)?about +[1-9]\d? +(?:chips|crackers|crisps|pretzels|pieces) +(\( *\d+(?:[.,]\d+)? *g *\)) *$/gimu,'$1 $2');
 if(prepared.some((s,i)=>{
   if(s===panels[i])return false;
   const original=printInfo(panels[i]),next=printInfo(s);
   return original&&(original.ambiguous||original.conflicts?.length||
     Object.entries(original.values).some(([key,n])=>next?.values?.[key]!==n));
 }))return;
 const columns=prepared.map(printInfo);
 const index=columns.findIndex(r=>hasRef(r)&&!r.column&&!r.conflicts?.length&&!r.issues.length&&
    (readableCore(r).length>=3||panels.length===1&&supportedPartial(r,prepared[0])));
 if(index<0)return;
 const other=columns[1-index];
 const blocked=c.together&&other&&damagedCompanion(columns[index],other,[prepared[index],prepared[1-index]]);
 if(other&&!blocked)return;
 const col=columns[index],unit=col.ml.length?'ml':'g',ref=col.ml[0]||col.grams[0];
 const core=readableCore(col);
 // Missing differs from a maximum, interval or OCR disagreement.
 if(core.length===3&&(limitedCore(prepared[index])||/ocr readings differ/iu.test(prepared[index])))return;
 if(core.length===3&&panels.length===2&&c.together&&!other&&!plainWrapper(prepared[1-index])&&
   !corroboratesTitle(prepared[index],prepared[1-index]))
    return mealQuestion('Do these photos show the same product? Show its label and serving size together.');
 const quantity=eatenAmount(c,prepared[index],ref,unit);
 if(!(quantity>=.1&&quantity<=5000))return mealQuestion('How many '+(unit==='g'?'grams':'millilitres')+' did you have from this product?');
 // A confirmed pair can have one very noisy wrapper. Accept only
 // explicitly requested printed servings from a single complete panel.
 // Never use the other image for identity, portion or missing values.
 const wrapper=prepared[1-index];
 const wrapperInfo=panels.length===2&&!other&&c.unit==='serving'?panelInfo(wrapper):null;
 const fromServing=wrapperInfo&&!wrapperInfo.ambiguous&&!wrapperInfo.grams.length&&!wrapperInfo.ml.length&&
   !Object.keys(wrapperInfo.values).length&&wrapperInfo.issues.every(s=>/^No clear nutrient amounts/.test(s))&&
   panels.length===2&&c.together&&c.unit==='serving'&&!other&&
   core.length===4&&col.values.kcal>0&&Object.keys(col.values).length>=8&&
   /\bnutrition facts\b/iu.test(prepared[index])&&/\bserving size\b/iu.test(prepared[index])&&
   Math.abs(col.values.kcal-4*(col.values.protein+col.values.carbs)-9*col.values.fat)<=Math.max(5,.15*col.values.kcal)&&
   wrapper.length>360&&wrapper.length<=1800&&/\p{L}/u.test(wrapper)&&
   !/\b(?:gtin|ean|upc|sale|price|servings?|portions?|barcode|sugars?|caffeine|free|light|zero|diet|decaf|ingredients?|proteins?|macros|carbs?|fats?|without|contains?|calories|vitamins?|sin|senza|sans|az[uú]car(?:es)?|zuccheri|portions?|raci[oó]n|porci[oó]n)\b|(?:sugar|fat|caffeine)free|無糖|ゼロ|原材料|栄養|糖質/iu.test(wrapper.normalize('NFKC'))&&
   !/^\s*GTIN\b/imu.test(prepared[index]);
 if(fromServing&&wrapperConflict(wrapper,prepared[index],ref,unit))
   return mealQuestion('Do both photos show the same pack? Check the net amount and serving size.');
 // A stray money glyph can appear in a noisy wrapper scan. Keep
 // price ambiguity out of the draft until the user selects the
 // self-contained label. Never take a price as a weight or serving.
 const chooseLabel=fromServing&&/[¥$€£]\s*\d|\d\s*[¥$€£]/u.test(wrapper);
 const draft=blocked||fromServing?await recoveredPhoto({photos:1,panels:[prepared[index]],signal:options.signal}):
   await recoveredPhoto({...options,panels:prepared,description:c.together?'same product':''});
 if(!draft?.items?.length)return draft;
 const item=draft.items[0];
 if(draft.items.length!==1||!item.checkProduct||item.servings||(item.basisUnit||'g')!==unit||
    item.restaurant||item.upperBounds?.length||item.conflicts?.length||
    !panelKeys.every(k=>core.includes(k)?!item.unquantified?.includes(k):
      item.values[k]==null&&item.unquantified?.includes(k)&&item.noAutoMatch)||
    !core.every(k=>Math.abs(item.values[k]*ref/100-col.values[k])<.0001))
   return mealQuestion('Could you check the amounts and serving size on the label?');
 const amount=Math.round(quantity*1000)/1000;
 const sized={...item,grams:amount,...(unit==='ml'?{ml:amount}:{}),userWeight:unit===c.unit,
   note:amount+' '+unit+' consumed · label per '+ref+' '+unit};
 // Some translated Japanese wrappers label the difference between
 // carbohydrate and fibre "sugar" even when only 糖質 is given.
 // Without an explicit total sugars row this remains unknown.
 const translated=prepared[index].normalize('NFKC');
 const ambiguousSugar=/\bjapan(?:ese)?\b/iu.test(translated)&&/\bsalt equivalent\b/iu.test(translated)&&
   !/\btotal sugars?\b|糖類/iu.test(translated)&&col.values.sugar>0&&
   Math.abs(col.values.carbs-col.values.fiber-col.values.sugar)<1e-6;
 if(blocked||ambiguousSugar||fromServing){
   const excluded=new Set(blocked||[]);
   if(ambiguousSugar)excluded.add('sugar');
   sized.values={...item.values};
   for(const key of excluded)delete sized.values[key];
   sized.scanned=item.scanned.filter(k=>!excluded.has(k));
   if(item.calculated)sized.calculated=item.calculated.filter(k=>!excluded.has(k));
   sized.unquantified=[...new Set([...(item.unquantified||[]),...excluded])];
   if(excluded.has('b3'))delete sized.niacinEquivalent;
   sized.noAutoMatch=true;
   if(panels.length===1)return {...draft,items:[sized],review:{...draft.review,question:'Partial label. Check the serving and sugar declaration.'}};
   sized.panelPhotos=Object.fromEntries(sized.scanned.map(k=>[k,[index+1]]));
   if(chooseLabel){
     const result=mealQuestion('Only photo '+(index+1)+' has a clear label. Use it for this serving?');
     result.labelOption={photo:index+1,meal:{...draft,items:[sized],review:{...draft.review,
        question:'Using only photo '+(index+1)+'. Check the label and the amount you had.'}}};
     return result;
   }
   const check=fromServing?'Check that it matches the product and portion you ate.':'Check the serving and missing or conflicting values.';
   return {...draft,items:[sized],review:{...draft.review,question:'Only the label in photo '+(index+1)+' was used. '+check}};
 }
 if(c.together&&item.panelPhotos){
   const single=Object.values(item.panelPhotos).every(z=>z.length===1&&z[0]===index+1);
   if(single){
     const partial=core.length<4||sized.unquantified?.length;
     const check=partial?'Partial label. Check the product, portion and unreadable amounts.':'Check that it matches the product and portion you ate.';
     return {...draft,items:[sized],review:{...draft.review,question:'Only the label in photo '+(index+1)+' was used. '+check}};
   }
 }
 const warning=/differ|limited|partial|label in photo/i.test(draft.review.question||'')?draft.review.question:
   (c.together?'Check both photos show this product. ':'')+'Check the label and the amount you had.';
 return {...draft,items:[sized],review:{...draft.review,question:warning}};
}
export async function recoverForReview(options){
 options.signal?.throwIfAborted();
 const intake=await eatenPanel(options);
 options.signal?.throwIfAborted();
 if(intake)return intake;
 const recovered=await recoveredPhoto(options);
 options.signal?.throwIfAborted();
 if(recovered||options.photos!==options.panels?.length)return recovered;
 // An explicit amount plus a damaged label deserves a label-specific
 // question. Do not silently use the reference amount in place of it.
 return incompletePackage(options.panels,options.description);
}
