import {mixed} from './mixed.js?v=17';
import {identity} from './identities.js?v=17';
import {published} from './evidence.js?v=13';
import {badPanel} from './label.js?v=13';
// Search local food tables, and fill gaps only. All values are per 100 g edible weight.
import {pantry} from './pantry.js?v=7e';
import {food} from './meals.js?v=17';
import {japaneseFoods} from './japan.js';
import {nutrients,vitamins,minerals} from './references.js?v=17';
const micro = [...vitamins,...minerals];
export const countMicro = item => micro.filter(k=>Number.isFinite(item.values?.[k])).length;
export const sparse = item => !item.code && !item.published && !item.match && !item.noAutoMatch && countMicro(item)<12;
const norm = text => text.normalize('NFKC').toLowerCase()
  .replace(/\b(crisps|potato crisps)\b/g,'potato chips').replace(/\bchoc\b/g,'chocolate')
  .replace(/\byoghurt\b/g,'yogurt').replace(/\b(sweets|candies)\b/g,'candy')
  .replace(/\b(biscuits?)\b/g,'cookie').replace(/\bpeaches\b/g,'peach')
  .replace(/\b(berr|cherr|strawberr|blueberr)ies\b/g,'$1y')
  .replace(/\b(\w{3,}[^s])s\b/g,'$1').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words = s => [...new Set(norm(s).split(' ').filter(x=>x && !['a','an','the','of','and','with','snack','food','piece','serving','portion'].includes(x)))];
const signature = a => a.slice().sort().join(' ');
const aliases = new Map();
for(const [id,phrases] of Object.entries({
  '2708408':'steamed white rice|plain white rice|cooked white rice|white rice cooked without fat|白ご飯|白米|ご飯',
  '2705968':'skinless grilled chicken breast|grilled skinless chicken breast|grilled chicken breast',
  '05062':'raw chicken breast','11091':'steamed broccoli|boiled broccoli|cooked broccoli','11090':'raw broccoli|ブロッコリー',
  '2705412':'oat milk','2708202':'tortilla chips','2708206':'doritos nacho cheese',
  '2707920':'oreo|oreo cookies|オレオ|chocolate sandwich cookies','2708150':'cheese crackers',
  '19109':'kitkat|kit kat|キットカット','19155':'snickers|snickers bar','19160':'twix',
  '25071':'senbei|rice crackers|せんべい','2708260':'chocolate covered pretzels',
  '01006':'brie|brie cheese|ブリー|ブリーチーズ|ブリーチーズミニ',
  '01007':'camembert|camembert cheese|カマンベール|カマンベールチーズ',
  '01009':'cheddar|cheddar cheese|チェダーチーズ','01018':'edam|edam cheese',
  '01019':'feta|feta cheese','01022':'gouda|gouda cheese',
  '01004':'blue cheese','01017':'cream cheese','01040':'swiss cheese',
  '2705722':'mozzarella|mozzarella cheese|モッツァレラチーズ','2705750':'ricotta|ricotta cheese',
  '01033':'parmesan cheese|parmesan','01287':'lowfat greek yogurt|low fat greek yogurt',
  '09040':'banana|raw banana|バナナ','12061':'almond|raw almond|アーモンド','09421':'medjool dates',
  '19120':'milk chocolate|milk chocolate bar|ミルクチョコレート','19905':'dark chocolate','19904':'dark chocolate 70 85 cacao',
  '2707909':'chocolate chip cookie','2707945':'oatmeal cookie','2707946':'oatmeal raisin cookie',
  '2709422':'plain potato chips|potato chips|ポテトチップス','19411':'salted potato chips|plain salted potato chips',
  '2710359':'gummy bears|gummy candy|gummies|グミ','2710360':'hard candy','2710367':'fruit snacks',
  '2710289':'chocolate hazelnut spread|nutella','2709205':'dried mango','2709207':'dried peach|ドライピーチ',
  '2707487':'salted almonds','19806':'unsalted air popped popcorn','19034':'air popped popcorn',
  '12155':'walnuts','12087':'raw cashews','12151':'raw pistachios','19047':'salted pretzels',
  '16090':'dry roasted salted peanuts','16390':'unsalted dry roasted peanuts','16098':'peanut butter',
  '09148':'green kiwi|kiwi fruit|kiwi','09316':'strawberries','09050':'blueberries',
  '19116':'marshmallows','19108':'jelly beans','2705630':'vanilla ice cream',
  '21237':'big mac|mcdonald s big mac','2706092':'chicken nuggets',
  '2708162':'rice cake','01293':'whole milk greek yogurt','01256':'nonfat greek yogurt',
  '01129':'boiled egg|hard boiled egg','01128':'fried egg','05064':'roasted chicken breast'
})) for(const phrase of phrases.split('|')) aliases.set(signature(words(phrase)),id);
// Ignore serving language, but retain identity, preparation and dietary qualifiers.
function foodTerms(name) {
  const cleaned=name.normalize('NFKC').toLowerCase()
    .replace(/^(?:i (?:ate|had)|i[’']ve (?:eaten|had))\s+/,'')
    .replace(/\b(?:individual(?:ly)? wrapped|bite[ -]?sized?|snack[ -]?sized?|single[ -]?serve|fun[ -]?size)\b/g,' ')
    .replace(/\b(?:\d+\s*[x×]\s*)?\d+(?:[.,]\d+)?\s*(?:kg|grams?|g|oz|ounces?|pcs?)\b/g,' ')
    .replace(/\b\d+\s*(?:x|×|pack|count|ct|pieces?|servings?|portions?|wedges?|wheels?)\b/g,' ')
    .replace(/^\s*\d+\s+(?!%)/,'')
    .replace(/\b(?:mini(?:ature)?s?|small|individual|wrapped|packet|pack|multipack|single|packaged|organic|portions?|pieces?|servings?)\b/g,' ')
    .replace(/ミニ|[0-9]+個/g,'')
    .replace(/\b(?:bri|bree|briee|bries)\b/g,'brie')
    .replace(/\b(?:chees|chesse|cheze)\b/g,'cheese')
    .replace(/\b(?:mozzarela|mozarella)\b/g,'mozzarella');
  let tokens=words(cleaned);
  if(tokens.some(t=>['brie','camembert','cheddar','gouda','edam','feta','mozzarella'].includes(t))){
    tokens=tokens.filter(t=>!['wedge','wheel','round','block','cube','slice','disc','french'].includes(t));
    if(tokens.includes('mozzarella'))tokens=tokens.filter(t=>t!=='ball');
    if(tokens.includes('brie')||tokens.includes('camembert')){
      tokens=tokens.filter(t=>!['soft','ripened','petit','little'].includes(t));
      for(const brand of ['ile de france','président','president','iledefrance','castello','alouette','tesco','emborg','coeur de lion']){
        const prefix=brand.split(' ');
        if(prefix.every((v,i)=>tokens[i]===v))tokens=tokens.slice(prefix.length);
      }
    }
  }
  return tokens;
}
// A single typo may change one long word. Never autocorrect a known food word
// into a different one (e.g. butter into batter).
function oneEdit(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return oneEdit(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
let catalog;
async function build() {
  const [{default:sr},{default:fd,columns}]=await Promise.all([import('./foods.js?v=7e'),import('./fndds.js?v=10')]);
  const rows=[];
  for(const [id,r] of [...Object.entries(pantry),...Object.entries(sr),...Object.entries(fd),...Object.entries(japaneseFoods)]){
    const name=r.name||r[0], terms=words(name);
    rows.push({id,name,terms,sig:signature(terms),get(){
      if (!Array.isArray(r)) return {name,code:id,values:{...r.values},grams:100,source:'MEXT Japan 2023 · '+id.slice(2)+' · '+name,url:'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html'};
      if (id.length===5) return food(id,100,null,r);
      return {name,code:'fdc'+id,grams:100,source:'USDA FNDDS · '+id+' · '+name,
        url:'https://fdc.nal.usda.gov/food-details/'+id+'/nutrients',
        values:Object.fromEntries(columns.flatMap((k,i)=>r[i+1]==null?[]:[[k,r[i+1]]]))};
    }});
  }
  const postings=new Map(),index=new Map(),ids=new Map(),vocabulary=new Set();
  for(const row of rows){
    ids.set(row.id,row);
    if(!index.has(row.sig))index.set(row.sig,[]);
    index.get(row.sig).push(row);
    for(const token of row.terms){
      vocabulary.add(token);
      if(!postings.has(token))postings.set(token,[]);
      postings.get(token).push(row);
    }
  }
  for(const sig of aliases.keys())for(const token of sig.split(' '))vocabulary.add(token);
  return {rows,index,ids,vocabulary,postings};
}
function direct(db,terms){
  const key=signature(terms);
  // Chocolate milk and milk chocolate are distinct foods.
  if(key==='chocolate milk' && terms[0]==='chocolate')return [db.ids.get('2705466')];
  const alias=db.ids.get(aliases.get(key));
  if(alias)return [alias];
  return db.index.get(key) || db.index.get(signature([...terms,'nfs'])) || [];
}
function candidates(db,name){
  const terms=foodTerms(name);
  if(!terms.length||terms.length>20)return [];
  if(terms.length===1 && ['cheese','meat','fruit','dessert','meal','chicken','bread','sandwich','candy','cereal','snack'].includes(terms[0]))return [];
  if(db.ids.has(name))return [db.ids.get(name)];
  let all=direct(db,terms);
  if(all.length)return all;
  const unknown=terms.filter(t=>!db.vocabulary.has(t));
  if(unknown.length!==1||!/^([a-z]{5,24})$/.test(unknown[0]))return [];
  const typo=unknown[0];
  for(const token of db.vocabulary){
    if(token.length<5||!oneEdit(typo,token))continue;
    const corrected=direct(db,terms.map(t=>t===typo?token:t));
    if(!corrected.length)continue;
    if(all.length && corrected[0].id!==all[0].id)return [];
    all=corrected;
  }
  return all;
}
function bestRecord(rows,values={}){
  const fields=['kcal','protein','fat','carbs'].filter(k=>Number.isFinite(values[k]));
  const ranked=[];
  for(const row of rows){
    const food=row.get();
    if(fields.length&&!compatible(values,food.values,1))continue;
    const distance=fields.reduce((sum,k)=>sum+Math.abs(values[k]-food.values[k])/Math.max(3,food.values[k],values[k]),0);
    if(Number.isFinite(distance))ranked.push({food,distance});
  }
  ranked.sort((a,b)=>a.distance-b.distance || countMicro(b.food)-countMicro(a.food));
  // Equivalent entries from different surveys can safely share a name.
  // If the compositions diverge, require a clear winner.
  const [first,second]=ranked;
  if(second && second.distance-first.distance<.12 && !compatible(first.food.values,second.food.values))return;
  return first?.food;
}
export async function matches(name,limit=8,auto=false) {
  const terms=words(name);
  if(!terms.length)return [];
  const db=await (catalog ||= build());
  const choices=candidates(db,name);
  const best=bestRecord(choices);
  if(auto)return best?[best]:[];
  const list=db.rows.filter(r=>terms.every(t=>r.terms.includes(t)));
  list.sort((a,b)=>a.terms.length-b.terms.length);
  const options=[...new Set([...choices,...list])].slice(0,limit).map(r=>r.get());
  return best?[best,...options.filter(x=>x.code!==best.code)].slice(0,limit):options;
}
export function compatible(a,b,minimum=2) {
  const fields=['kcal','fat','protein','carbs'];
  let tests=0;
  for(const k of fields){
    if(!Number.isFinite(a[k])||!Number.isFinite(b[k]))continue;
    if(Math.abs(a[k]-b[k])>Math.max(k==='kcal'?12:2.5,Math.max(a[k],b[k])*(k==='kcal'?.18:.32)))return false;
    tests++;
  }
  return tests>=minimum;
}
export function fill(item,record) {
  const values={...item.values}, keys=[];
  for(const [k,v] of Object.entries(record.values)){
    if(values[k]!=null||!Number.isFinite(v)||v<0)continue;
    if(!Object.hasOwn(nutrients,k)&&!['retinol','folic','water','kcal'].includes(k))continue;
    if(['sugar','added','fiber'].includes(k)&&v>values.carbs+.1)continue;
    if(['sat','mono','poly','trans'].includes(k)&&v>values.fat+.1)continue;
    if(k==='water' && v+(values.fat||0)+(values.protein||0)+(values.carbs||0)>104)continue;
    if((k==='folic' && item.values.b9!=null)||(k==='retinol' && item.values.a!=null))continue;
    values[k]=v;
    keys.push(k);
  }
  if(keys.includes('water')&&badPanel(values)){delete values.water;keys.splice(keys.indexOf('water'),1)}
  // A conflict in the estimated fat fractions or sugar must not discard
  // independent micronutrients, or overwrite the user's measured fields.
  if(badPanel(values)){
    for(const k of ['sat','mono','poly','trans','ala','la','added','sugar','fiber','water']){
      const i=keys.indexOf(k);
      if(i!==-1){keys.splice(i,1);delete values[k];}
    }
  }
  if(!keys.length||badPanel(values))return item;
  // Do not create impossible totals by mixing a label with a generic reference.
  if((values.protein||0)+(values.fat||0)+(values.carbs||0)>106)return item;
  return {...item,values,match:{keys,source:record.source,url:record.url,name:record.name,code:record.code}};
}
// A generic prediction must not erase a meaningful qualifier from the original.
const qualifiers=new Set('vegan plant nondairy imitation substitute dairyfree skim fatfree lowfat reduced nonfat light diet unsalted salted sweetened unsweetened fried baked raw cooked dry dried candied stuffed croissant dip spread breaded filled pastry cracker sandwich sauce soup salad cake pizza flavour flavored flavoured'.split(' '));
function keepsQualifiers(original,suggestion){
  const terms=words(suggestion);
  return words(original).every(t=>!qualifiers.has(t)||terms.includes(t));
}
// Pack names are often just marketing. Resolve recognisable categories from
// identity and ingredient combinations, then check the actual composition.
function category(item,context){
  const n=norm(item.name).replace(/(\p{Script=Katakana}) (?=\p{Script=Katakana})/gu,'$1');
  const c=norm([item.ingredients||'',context].join(' '));
  if(/\b(vegan|imitation|plant|nondairy|substitute|free|protein|powder|reduced|diet|low|unsalted|gluten|infant|baby)\b|豆乳|プロテイン|無塩/.test(n)||/\b(vegan|plant based|dairy free|milk substitute)\b/.test(c))return [];
  if(/\b(brie|bri|bree|camembert)\b|ブリーチーズ|カマンベール/.test(n)){
    if(/\b(stuffed|croissant|pastry|baked|fried|cracker|sandwich|bread|wrap|pizza|burger|filled|breaded|dip|spread|flavour|flavor|sauce|soup|salad|truffle|cranberry)\b/.test(n))return [];
    return [/camembert|カマンベール/.test(n)?'01007':'01006'];
  }
  if(/\b(kit ?kat|キットカット)\b|キットカット/.test(n)&&!/(matcha|white|抹茶|dark|ice cream)/.test(n))return ['19109'];
  if(/\bsnicker\b/.test(n)&&!/(ice cream|almond|crisp)/.test(n))return ['19155'];
  if(/\btwix\b/.test(n)&&!/(peanut|ice cream)/.test(n))return ['19160'];
  if(/reese.*(peanut butter|cup)/.test(n))return ['19150'];
  if(/\boreo\b|オレオ|chocolate sandwich cookie/.test(n)&&!/(ice cream|cake|golden|double|shake|bar|thin)/.test(n))return ['2707920','18166'];
  if(/(pocky|ポッキー|biscuit stick|cookie stick)/.test(n)&&!/(matcha|strawberry|almond|抹茶|いちご)/.test(n)&&/chocolate|cocoa|チョコ|カカオ/.test(n+' '+c))return ['28350'];
  if(/\b(cheez it|goldfish|cheese cracker)\b/.test(n))return [/goldfish/.test(n)?'2708152':/cheez/.test(n)?'2708151':'2708150'];
  if(/\bcheeto\b/.test(n))return ['2708203'];
  if(/dorito|nacho cheese tortilla/.test(n)&&/nacho|ナチョ/.test(n))return ['2708206'];
  if(/\b(tortilla chip|corn tortilla chip)\b/.test(n))return ['2708202'];
  if(/senbei|せんべい|煎餅|rice cracker/.test(n))return ['25071'];
  if(/potato chip|ポテトチップス|うすしお|\b(lay(?: s|s)?|walker|pringles?)\b/.test(n)||
    (/potato|じゃがいも|馬鈴薯/.test(c)&&/oil|植物油/.test(c)&&/salt|食塩/.test(c)&&!/(starch|でん粉)$/.test(c)&&item.values.kcal>400)){
    if(/sour cream|サワークリーム/.test(n))return ['2709424','19043'];
    if(/bbq|barbecue/.test(n))return ['2709423','19042'];
    return ['2709422','19411'];
  }
  if(/gumm(y|i)|グミ/.test(n)||/gelatin|ゼラチン/.test(c)&&/glucose syrup|水あめ/.test(c)&&item.values.carbs>60)return ['2710359'];
  if(/hazelnut.*(spread|cocoa)|nutella/.test(n)||/hazelnut/.test(c)&&/cocoa/.test(c)&&/spread/.test(n))return ['2710289'];
  if(/chocolate chip cookie/.test(n))return ['2707909'];
  if(/(chocolate coated pretzel|chocolate covered pretzel)/.test(n))return ['2708260'];
  if(/\b(milk chocolate|ミルクチョコレート)\b/.test(n)&&!/(nut|cookie|caramel|wafer|biscuit|raisin|filled|spread|cake)/.test(n))return ['19120'];
  if(/(plain|greek|ギリシャ)/.test(n)&&/yogurt|ヨーグルト/.test(n)&&!/(fruit|vanilla|berry|honey|chocolate)/.test(n))return /greek|ギリシャ/.test(n)?['01256','01287','01293']:[];
  if(/\b(grilled|roasted) chicken breast\b/.test(n)&&!/(sandwich|wrap|sauce|breaded|fried|salad)/.test(n))return ['2705968','05064'];
  return [];
}
const stop=new Set('classic original natural regular style traditional authentic plain premium imported brand us japan japanese fresh delicious flavor flavour product supermarket pack snack bag bite size piece with a the and of in from nfs as to ns'.split(' '));
function rank(db,item,context=''){
  if(!item.name||!item.values||!compatible(item.values,item.values))return [];
  const terms=foodTerms(item.name).filter(t=>!stop.has(t)&&db.postings.has(t)&&!/^\d+$/.test(t));
  const hints=new Set(words(context+' '+(item.ingredients||'')).filter(t=>!stop.has(t)));
  const named=category(item,context);
  const pool=new Set(named.map(k=>db.ids.get(k)).filter(Boolean));
  for(const t of terms)for(const r of db.postings.get(t))pool.add(r);
  const candidates=[];
  for(const r of pool){
    const family=named.includes(r.id);
    const hits=terms.filter(t=>r.terms.includes(t));
    if(!family&&(!hits.length||hits.length<Math.min(2,terms.length)||hits.length<terms.length*.6))continue;
    const food=r.get();
    if(!compatible(item.values,food.values)||countMicro(food)<8)continue;
    const fit=['kcal','protein','fat','carbs'].reduce((s,k)=>s+(item.values[k]==null?0:Math.abs(item.values[k]-food.values[k])/Math.max(k==='kcal'?30:4,item.values[k],food.values[k])),0);
    const wordsInCommon=r.terms.filter(t=>hints.has(t)).length;
    const quality=hits.length/Math.max(1,terms.length);
    const gaps=r.terms.filter(t=>!terms.includes(t)&&!stop.has(t)&&!hints.has(t)).length;
    const score=(family?4:0)+quality+Math.min(.45,wordsInCommon*.15)-gaps*.09-fit+.003*countMicro(food);
    const safe=family||(terms.length>=2&&quality===1&&gaps<=1&&keepsQualifiers(item.name,r.name)&&keepsQualifiers(r.name,item.name)&&fit<.6);
    candidates.push({food,score,safe});
  }
  return candidates.sort((a,b)=>b.score-a.score).slice(0,6);
}
export async function shortlist(item,context){
  return rank(await(catalog ||= build()),item,context).map(x=>x.food);
}
// Protein-rich gelatin candy differs from starch gummies. Estimate the
// gelatin and carbohydrate fractions from the label, not the serving size.
function gelatinCandy(db,item,context){
  const identity=norm(item.name), list=norm([context,item.ingredients].join(' '));
  if(/vegan|pectin|fortified|vitamin|sugar free|supplement|cbd|ゼラチン不使用/.test(identity+' '+list))return item;
  if(!(/gumm[yi]|グミ/.test(identity)||/gelatin|ゼラチン/.test(list)&&/glucose syrup|水あめ/.test(list)))return item;
  const {protein,carbs,fat}=item.values;
  if(!(protein>=3&&protein<=12&&carbs>60&&carbs<=88&&fat<=1))return item;
  const part=(code,g)=>({...db.ids.get(code).get(),grams:Math.round(g*100)/100});
  const gelatin=protein*100/db.ids.get('19177').get().values.protein;
  const sweet=carbs*100/db.ids.get('2710359').get().values.carbs;
  if(gelatin+sweet>=100)return item;
  const result=composite(item,[part('19177',gelatin),part('2710359',sweet),part('14411',100-gelatin-sweet)]);
  if(result!==item)result.match.name='Gelatin gummy candy';
  return result;
}
// Do not replace measured values, rejected estimates or an existing match.
export async function enrich(item,suggestion='',context='') {
  if(item.match || item.noAutoMatch || !item.values || !item.name)return item;
  if(suggestion && !keepsQualifiers(item.name,suggestion))return item;
  // A contradictory qualifier must win over an exact alias or a secondary suggestion.
  const evidence=(item.name+' '+context).normalize('NFKC').toLowerCase();
  if(/\b(?:no|without|sans|sin|senza|omit) (?:any )?(?:cheese|fromage|queso|formaggio)\b|チーズ(?:なし|抜き)/.test(evidence) &&
      /\b(?:brie|bri|cheddar|mozzarella|camembert|gouda|parmesan)\b|ブリー/.test(item.name.toLowerCase()))return item;
  if(/\b(?:eggless|egg[ -]?free|vegan|plant[ -]?based)\b|卵不使用|ヴィーガン/.test(evidence) &&
      /\b(?:eggs?|omelet(?:te)?|omelets)\b|オムレツ/.test(item.name.toLowerCase()))return item;
  if(/\b(?:vegan|dairy[ -]?free|plant[ -]?based)\b|植物性/i.test(context+' '+item.name)&&/\b(?:cheese|brie|bri|cheddar|beef|pork|chicken|camembert|milk chocolate|whole milk|greek yogurt)\b/i.test(item.name))return item;
  const db=await (catalog ||= build());
  if(!suggestion&&!item.code)item=published(item,context);
  if(item.published||item.code||/\b[sz]avas\b|ザバス/i.test(item.name))return item;
  // Never infer fortification levels from an ordinary generic food.
  if(/\b(?:fortified|vitamin enriched|supplement powder)\b/.test(evidence)&&!item.published)return item;
  const query=suggestion||item.name;
  if(!suggestion){
    const parts=mixed(item,context,db);
    if(parts){
      const combined=fill(item,parts);
      if(combined.match){
        combined.match.method='Ingredient estimate';
        return combined;
      }
    }
  }
  let options=candidates(db,query);
  // Plain Greek yogurt requires a fat-level choice when the label omits it.
  if(!options.length && ['greek yogurt','greek plain yogurt'].includes(signature(foodTerms(query))) &&
    Number.isFinite(item.values.fat) && Number.isFinite(item.values.kcal)){
    options=['01256','01287','01293'].map(code=>db.ids.get(code));
  }
  let best=bestRecord(options,item.values);
  if(!best && !suggestion){
    const mix=gelatinCandy(db,item,context);
    if(mix!==item)return mix;
    const local=identity(item,context,db);
    if(local && countMicro(local)>=8){
      const filled=fill(item,local);
      if(filled.match){filled.match.method='Food estimate';return filled;}
    }
    const [first,next]=rank(db,item,context);
    if(first?.safe&&(!next || first.score-next.score>.2 || compatible(first.food.values,next.food.values)))best=first.food;
  }
  if(!best || item.code===best.code || countMicro(best)<8)return item;
  if(/\bNFS\b/i.test(best.name) && !compatible(item.values,best.values))return item;
  if(suggestion && !compatible(item.values,best.values))return item;

  const filled=fill(item,best);
  if(filled===item)return item;
  filled.match.method=suggestion?'AI suggestion':'Automatic match';
  return filled;
}
// Run on every ingredient in an analysis, including the ingredients returned
// by the recipe fallback. Keep results in the same order and never add servings.
export async function matchIngredients(items,contexts=[]) {
  return Promise.all(items.map((item,i)=>enrich(item,'',contexts[i]?.text||'').catch(()=>item)));
}
export async function matchBreakdown(item,parts){
  if(item.noAutoMatch||item.match||!parts.length)return item;
  if(parts.length===1&&!parts[0].code){
    // The provider can propose a generic equivalent outside its short code list.
    // Verify its composition against the original portion in the local tables.
    return enrich(item,parts[0].name);
  }
  // The provider may return the full portion rather than a 100 g recipe.
  // Validate both bases, then normalize once; never add the recipe as extra servings.
  const mass=parts.reduce((sum,x)=>sum+x.grams,0);
  if(!(mass>0)||!Number.isFinite(mass))return item;
  if(Math.abs(mass-100)>5 && Math.abs(mass-item.grams)<=Math.max(1,item.grams*.04))
    parts=parts.map(part=>({...part,grams:part.grams*100/mass}));
  const resolved=await matchIngredients(parts);
  const ingredients=resolved.map(part=>part.code||!part.match?.code?part:{
    ...part,code:part.match.code,source:part.match.source,name:part.match.name
  });
  return composite(item,ingredients);
}
// For mixed foods accept only recognised ingredients and a mass/energy-consistent recipe.
export function composite(item,parts) {
  if(/\b(?:vegan|dairy[ -]?free|plant[ -]?based)\b/i.test(item.name)&&parts.some(x=>/\b(?:cheese|milk|egg|beef|chicken|pork|gelatin)\b/i.test(x.name)&&!/soy|almond|oat |coconut|vegan/i.test(x.name)))return item;
  if(!parts.length||parts.some(x=>!x.code || !(x.grams>0)))return item;
  if(parts.length===1&&!keepsQualifiers(item.name,parts[0].name))return item;
  const weight=parts.reduce((s,x)=>s+x.grams,0);
  if(Math.abs(weight-100)>5)return item;
  const values={},partial=[];
  for(const k of new Set(parts.flatMap(x=>Object.keys(x.values)))){
    const known=parts.filter(x=>Number.isFinite(x.values[k]));
    const knownMass=known.reduce((s,x)=>s+x.grams,0);
    if(known.length!==parts.length){
      if(!micro.includes(k)||knownMass<weight*.8)continue;
      partial.push(k);
    }
    const v=known.reduce((s,x)=>s+x.grams*x.values[k],0)/weight;
    if(v>0 || known.length===parts.length)values[k]=v;
  }
  if(!compatible(item.values,values) || countMicro({values})<8)return item;
  const estimated=fill(item,{values,name:parts.map(x=>x.name).join(' + '),source:'Ingredient estimate · '+parts.map(x=>x.grams+' g '+x.source).join(' + ')});
  if(estimated.match)estimated.match.partial=partial.filter(k=>estimated.match.keys.includes(k));
  return estimated;
}
const weight=String.raw`(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|kilogram(?:me)?s?|grams?|grammes?|g|oz|ounces?)`;
const first=new RegExp('^'+weight+'(?:\\s+of)?\\s+(.+)$','i');
const last=new RegExp('^(.+?)\\s+'+weight+'$','i');
export async function batch(text){
  const lines=text.normalize('NFKC').split(/\r?\n/);
  const items=[],failed=[];
  for(const [index,line] of lines.entries()){
    if(!line.trim())continue;
    const a=first.exec(line.trim()),b=a?null:last.exec(line.trim());
    const [count,qty,unit,name]=a?a.slice(1):b?[...b.slice(2),b[1]]:[];
    const grams=Number(count??1)*Number(qty?.replace(',','.'))*(/^k/i.test(unit)?1000:/^o/i.test(unit)?28.349523125:1);
    const [hit]=name && grams>=.01 && grams<=20000 ? await matches(name,1,true):[];
    if(!hit||items.length>=40){failed.push(index+1);continue}
    const item={...hit,grams,note:parseFloat(grams.toFixed(4))+' g · weighed'};
    if(['01077','01211'].includes(item.code))Object.assign(item,{milk:true,ml:grams*240/244});
    items.push(item);
  }
  if(failed.length||!items.length)throw Error((failed.length?'Check line '+failed.join(', ')+'. ':'')+'Use one exact food and weight per line, up to 40 lines. Try “30 g almonds”.');
  return items;
}
