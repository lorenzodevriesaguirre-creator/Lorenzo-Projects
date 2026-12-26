// A measured total constrains all its components together. Keep the constraint
// on proportional resize only; never treat a changed recipe as freshly weighed.
export function hasJointMass(items) {
  const total=items[0]?.mealMass;
  return items.length>1&&Number.isFinite(total)&&total>0&&
    items.every(x=>x.mealMass===total&&x.grams===x.shareMass)&&
    Math.abs(items.reduce((sum,x)=>sum+x.grams,0)-total)<.0001;
}
function updateNote(review,grams) {
  if(!review)return;
  const prior=review.assumption;
  if(typeof prior!=='string')return;
  const weight=/^(?:Using the stated weights\. The remaining [\d.]+ g is assigned to [\s\S]+?\. Nutrition is estimated\.|Using the stated ingredient weights\. Nutrition is estimated\.|(?:Using [\d.]+ g eaten\.|Resized to [\d.]+ g\.) (?:Ingredient shares are estimated\.|Nutrient values are estimates\.)(?: Assumes an even share of each ingredient\.)?|Using your stated (?:weights|[\d.]+ g)\. The recipe and nutrient values are estimates\.)\s*/;
  if(!weight.test(prior))return;
  const summary=grams?'Resized to '+Number(grams.toFixed(2))+' g. Ingredient shares are estimated.':'';
  review.assumption=[summary,prior.replace(weight,'')].filter(Boolean).join(' ').slice(0,400);
}
export function releaseTotal(draft) {
  for(const x of draft.items){
    if(x.mealMass!=null && /^(?:Estimated share of [\d.]+ g|Remainder of [\d.]+ g · [\d.]+ g)$/.test(x.note||''))x.note='Estimated portion';
    delete x.mealMass;
    delete x.shareMass;
  }
  updateNote(draft.review);
}
export function resizeAll(draft,factor) {
  const joint=hasJointMass(draft.items);
  if(!joint)releaseTotal(draft);
  for(const item of draft.items) {
    for(const key of ['grams','servings','ml','low','high','mealMass','shareMass'])if(item[key]!=null)item[key]*=factor;
    if(item.high!=null)item.high=Math.min(20000,item.high);
    if(item.userWeight)delete item.userWeight;
    item.note='Resized portion';
  }
  if(joint)updateNote(draft.review,draft.items[0].mealMass);
}
export function editOne(draft,item) {
  releaseTotal(draft);
  item.note='Edited portion';
  // A user-entered gram amount supersedes the visual serving estimate.
  // Preserve its estimated profile through later unrelated corrections.
  if(item.providerEstimate&&!item.inputUnit&&item.ml==null&&item.servings==null&&
     (!item.basisUnit||item.basisUnit==='g')&&Number.isFinite(item.grams)&&item.grams>0)
    item.inputUnit='g';
  // Other ingredients may still depend on the user's answer. An amount edit
  // isn't evidence of cooking, packaging, sauce, or bone assumptions.
  const review=draft.review;
  if(draft.items.length===1 && review?.question==='Are the estimated portions right? Edit any amounts below.')review.question='';
}

// The model may repeat a package serving while correcting preparation.
// A changed label or measured portion requires one explicit matching
// instruction. A mismatch leaves the original edit session untouched.
export function verifyPortionChange(draft,changes,change){
  if(!changes.length&&!draft.items.some(x=>x.inputUnit))return;
  const stop=()=>{throw Error('The suggested amount differs from your entry. Check the amount in Portions. Your meal is unchanged.')};
  if(changes.length>1)stop();
  let {old,grams}=changes[0]||{};
  const key=x=>x.name.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
  const words=change.normalize('NFKC').trim().toLowerCase().replace(/[.!。]$/u,'');
  const direct=words.match(/^(?:(?:i (?:ate|had|drank)|ho (?:mangiato|bevuto)|(?:change|set) (?:it|amount|portion) to|actually|it was) |(?:the )?([\p{L} ’'-]{2,60}) was )?(\d+(?:[.,]\d{1,3})?)\s*(g|grams?|grammi|ml|millilitres?|milliliters?)(?:を?食べた|を?飲んだ)?$/u);
  const part=words.match(/^(?:i (?:ate|had|drank) )?(half|a quarter|one quarter)(?: of (?:it|that))?$/u);
  // Verify the requested amount even if the model ignored the edit.
  if(!old&&!direct&&!part)return;
  const named=direct?.[1];
  const targets=draft.items.filter(x=>!named||key(x)===named||key(x).split(' ').includes(named));
  if(!old&&!targets.some(x=>x.inputUnit))return;
  if(targets.length!==1||old&&targets[0]!==old)stop();
  if(!old){old=targets[0];grams=old.grams}
  if(old.basisUnit==='serving')stop();
  let amount;
  if(direct){
    const unit=direct[3].startsWith('m')?'ml':'g';
    if((old.inputUnit||old.basisUnit||'g')!==unit)stop();
    amount=Number(direct[2].replace(',','.'));
    // Only the measured drink's own saved ratio can convert volume.
    if(old.inputUnit==='ml'){
      if(!Number.isFinite(old.ml)||old.ml<=0||!Number.isFinite(old.grams)||old.grams<=0)stop();
      amount*=old.grams/old.ml;
    }
  }
  else if(part)amount=old.grams/(part[1]==='half'?2:4);
  if(!(amount>0&&Number.isFinite(grams)&&Math.abs(amount-grams)<=.0001))stop();
}
