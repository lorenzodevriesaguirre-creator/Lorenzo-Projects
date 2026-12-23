// Recovery when the remote model is unavailable. Nothing sends an image
// or free-form caption to search. A legible panel is a reference amount,
// never proof of an eaten serving or a product name.
import {gtin,panelInfo,badPanel} from './label.js?v=18';
import {menuReview,mealFor} from './order-review.js?v=18';
import {localVenue,finishSources} from './meal-sources.js?v=18c';

const panelKeys=['kcal','protein','carbs','fat'];
const labelText=/nutrition|energy|kcal|calories|carbohydrates?|prote[ií]n|nutri[zt]|脂質|炭水化物|栄養|たんぱく質/iu;
const board=/\b(?:restaurant|dishes|order here|appetizers|mains|menu|bistro|trattoria|starters)\b|メニュー|定食/iu;

export async function recoveredPhoto({description='',photos,panels,lookupProduct,signal,pin,token}){
 if(!Array.isArray(panels)||panels.length!==photos||!photos||panels.some(x=>typeof x!=='string'))return;
 signal?.throwIfAborted();
 const text=panels.join('\n');
 if(board.test(text)){
   const known=await localVenue(description,panels);
   if(known)return finishSources(known,{signal,pin,token});
   const selected=menuReview({description,panels,photos,meal:{name:'',items:[],review:{}}});
   if(selected?.items?.length)return finishSources(selected,{signal,pin,token});
   return;
 }
 // Without the visual model a pair of photos might represent different
 // products. Only associate one panel, or an identical barcode in all views.
 const codes=panels.map(line=>{
   const found=[...line.matchAll(/^GTIN ([\d]{8,14})$/gm)];
   if(found.length!==1)return;
   try{return gtin(found[0][1])}catch{}
 });
 if(photos!==1&&(!codes.every(Boolean)||new Set(codes).size>1))return;
 if(description.trim()&&!/^(?:check|scan|read|identify)(?: this| the)?(?: product| package| packaging| label| photo)?[.!]?$/i.test(description.trim()))return;
 const table=panels.map(p=>labelText.test(p)?panelInfo(p):null);
 const cols=table.filter(p=>p&&!p.ambiguous&&panelKeys.every(k=>Number.isFinite(p.values?.[k]))&&p.grams.length+p.ml.length===1);
 const column=cols[0];
 if(cols.length>1&&cols.some(p=>JSON.stringify(p.values)!==JSON.stringify(column.values)||
    p.grams[0]!==column.grams[0]||p.ml[0]!==column.ml[0]))return;
 const qty=column?.ml[0]||column?.grams[0];
 const values=qty>0&&qty<=2000?Object.fromEntries(Object.entries(column.values).map(([k,n])=>[k,+(100*n/qty).toFixed(7)])):undefined;
 if(values&&badPanel(values))return;
 const code=codes[0];
 if(code&&lookupProduct){
  try{
    const record=await lookupProduct(code,signal);
    signal?.throwIfAborted();
    if(record?.barcode===code&&record.values&&record.name&&panelKeys.every(k=>Number.isFinite(record.values[k]))){
      const sourceQty=record.basisUnit==='serving'?null:100;
      const agrees=values&&sourceQty&&!!column?.ml.length===(record.basisUnit==='ml')&&panelKeys.every(k=>Math.abs(record.values[k]-values[k])<=(k==='kcal'?1:.15));
      if(!values||agrees){
        const raw={...record,checkProduct:true};
        if(values&&agrees&&!record.published?.length){
          const merged={...record.values,...values};
          if(!badPanel(merged)){
            raw.values=merged;
            raw.scanned=Object.keys(values);
            raw.source='Photo label · '+record.source;
          }
        }
        return finishSources(mealFor([raw],'Barcode found. Check the package and enter the amount you ate.'),{signal});
      }
    }
  }catch{signal?.throwIfAborted()}
 }
 if(!values)return;
 const ml=column.ml.length>0;
 const unit=ml?'ml':'g';
 const item={name:'Scanned food',note:qty+' '+unit+' on label · amount to confirm',scanned:Object.keys(values),values,
   source:'Photo label · confirm values',grams:qty,...(ml?{basisUnit:'ml',ml:qty}:{}),checkProduct:true,noAutoMatch:true};
 return mealFor([item],'Check the label, name and amount you ate. The printed amount is shown.');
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
 const {lookupAllowed}=await import('./dining-language.js?v=18c');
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
 const {initialIntent,searchPublic,diningPortion}=await import('./dining-search.js?v=18c');
 const intent=publicText&&initialIntent(words);
 if(menu&&(!intent||!close(seen).includes(close(intent.venue))||!close(seen).includes(close(intent.dish))))return;
 if(!printed){
  const {directReview}=await import('./meal-sources.js?v=18c');
  const typed=await directReview(words,{signal,allowRecipe:true,online:publicText,pin,token});
  signal?.throwIfAborted();
  if(typed?.items?.length&&typed.review?.local&&typed.items.every(x=>x.restaurant||!x.barcode&&!x.checkProduct&&!x.published?.length)){
   return explain(typed);
  }
 }
 if(!intent||!forceSearch||intent.kind!=='venue')return;
 const web=await searchPublic(intent,{signal,pin,token});
 signal?.throwIfAborted();
 const portion=await diningPortion(words,web);
 signal?.throwIfAborted();
 return explain(portion);
}
