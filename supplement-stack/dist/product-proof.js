// Only canonical public brand and product words leave the device. Never
// concatenate OCR paragraphs, transaction details or a user's description.
const catalogue=[
 ['fairlife','fairlife.com','fairlife|core power'],
 ['RXBAR','rxbar.com','rxbar|rx bar'],
 ['Calbee','calbee.co.jp','calbee|カルビー'],
 ['Meiji','meiji.co.jp','明治|meiji|ザバス|savas'],
 ['Morinaga','morinaga.co.jp','森永|morinaga'],
 ['Nissin','nissin.com','日清|nissin'],
 ['Glico','glico.com','グリコ|glico|pocky'],
 ['Lotte','lotte.co.jp','ロッテ|lotte'],
 ['Arla','arlafoods.co.uk','arla'],
 ['Barilla','barilla.com','barilla'],
 ['Mulino Bianco','mulinobianco.it','mulino bianco'],
 ['Kinder','kinder.com','kinder'],
 ['Nutella','nutella.com','nutella'],
 ['Galbani','galbani.it','galbani'],
 ['Giovanni Rana','giovannirana.it','giovanni rana'],
 ['Lindt','lindt.com','lindt'],
 ['Ferrero','ferrero.com','ferrero'],
 ['Oreo','oreo.com','oreo'],
 ['Chobani','chobani.com','chobani'],
 ['Oatly','oatly.com','oatly'],
 ['Alpro','alpro.com','alpro'],
 ['FAGE','fage','fage'],
 ['Quest','questnutrition.com','quest nutrition|quest'],
 ['Nature Valley','naturevalley.com','nature valley'],
 ['Clif Bar','clifbar.com','clif bar'],
 ['Quaker','quakeroats.com','quaker'],
 ['Piracanjuba','piracanjuba.com.br','piracanjuba'],
 ['Warburtons','warburtons.co.uk','warburtons'],
 ['Weet-Bix','weetbix.com.au','weet bix|weetbix'],
 ['Del Monte','delmonte.com','del monte'],
 ['Century Tuna','centurypacific.com.ph','century tuna'],
 ['Lucky Me','monde-nissin.com','lucky me'],
 ['Gardenia','gardenia.com.ph','gardenia'],
 ['San Miguel','sanmiguel.com.ph','san miguel'],
 ['Toblerone','toblerone.com','toblerone'],
 ['Haribo','haribo.com','haribo'],
 ['Raos','raos.com','rao s homemade|raos homemade|rao s|raos'],
 ['Biscoff','lotusbiscoff.com','lotus biscoff|biscoff'],
 ['Campbell’s','campbells.com','campbell s|campbells'],
 ['Pepsi','pepsi.com','pepsi'],
 ['Coca-Cola','coca-cola.com','coca cola'],
 ['Pringles','pringles.com','pringles'],
 ['Kelloggs','kelloggs.com','kellogg s|kelloggs']
];
const supported=new Set(('core power chocolate vanilla milk shake milkshake protein high drink elite strawberry banana light small large whole grain white dark sea salt peanut butter oat crunch crunchy cookie bar bars granola cereal blueberry honey yogurt yoghurt raspberry caramel peach rice almond mix mixed fruit apple cinnamon nut whey brownie double triple original zero reduced fat free sugar spicy biscuit biscuits chips potato tomato marinara sauce cup instant ramen noodle noodles tea latte coffee espresso tuna chicken beef sweet potato natural chili hot super best full cream skimmed skim organic soya soy butter unsweetened plain flavored flavoured cheddar cheese greek pizza pouch skyr cracker crackers sour maple soft baked thin cookies fortified sesame oil chocolate chips soda sparkling green matcha lemon orange lime peach mango pineapple hazelnut cake muffin pancakes crumpets crumpet roll toast crackers bread sandwich pan loaves corn flakes cracker cornflakes classic sensitive frosted whole wheat gluten lactose vegan cornflake gold special flakes extra black coconut cacao cocoa cappuccino cappucino salty frugra jagarico salad savas essel pocky lamen galinha caipira lite frozen frosted yoghurt chips almond spread barista candy gummy bears gummies goldbears latte intero latte parzialmente scremato mozzarella bianca bianco lasagne pasta pesto basilico prosciutto ricotta spinaci biscotti tavoletta cioccolato fondente nocciole riso pomodoro burro grano duro integrale limone torta patatine panna fragola classico spaghetti sugo penne farfalle fusilli yogur cereali zucchero sale proteine integrali latte cacao scaloppine gelato pomodori tonno nata sans lait fromage beurre chocolat leche proteina integral uht leite chocolate queijo manteiga amendoim yogur fresa arroz galinha macarrao granola avena choklad himbeere vanille milch vollmilch erdbeere natur himbeer schokolade havre crunch buono bueno pistachio kit kat mountain spicy extra butter turkey fish flakes pancit canton original calamansi sweet').split(/\s+/));
const kana='フルグラ じゃがりこ サラダ ポテトチップス うすしお コンソメ オリジナル チーズ チョコレート チョコ ミルク ザバス プロテイン ミルクプロテイン いちご ココア バニラ ブルガリア ヨーグルト たけのこの里 きのこの山 ガルボ カカオ アーモンド マカダミア ポッキー 牛乳 果汁 グミ プリン アイス エッセル スーパーカップ 抹茶 低脂肪 無脂肪 脂肪ゼロ バナナ アポロ 玄米 麦茶 カップヌードル シーフード 焼そば ラーメン 塩 はちみつ カレー しょうゆ 飲料 トロピカル ココナッツ 味'.split(' ').sort((a,b)=>b.length-a.length);
const trim=s=>String(s??'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains=(s,k)=>/[ぁ-龯]/u.test(k)?s.includes(k):(' '+s+' ').includes(' '+k+' ');
export function productQuery(item,caption=''){
 if(!item?.providerEstimate||item.barcode||item.published?.length||item.code||item.manual?.length||item.scanned?.length||item.confirmed||item.match||
    !item.name||item.name.length>160||!item.values||!Object.hasOwn(item.values,'kcal'))return;
 const name=trim(item.name);
 const brands=catalogue.filter(([,host,keys])=>keys.split('|').some(x=>contains(name,x)));
 if(brands.length!==1)return;
 const [venue,,names]=brands[0];
 let plain=name;
 for(const alias of names.split('|'))if(alias!== 'core power')plain=plain.replace(alias,' ');
 const words=plain.split(/\s+/).filter(w=>supported.has(w)).slice(0,7);
 let jp=plain;
 const local=[];
 for(const word of kana)if(jp.includes(word)){local.push(word);jp=jp.replaceAll(word,' ')}
 const suffix=/\b(?:japan|japanese)\b|日本/iu.test(caption)?'Japan':/\b(?:italy|italia)\b/iu.test(caption)?'Italia':/\b(?:philippines|pilipinas)\b/iu.test(caption)?'Philippines':'';
 let tokens=[...new Set(local.length?local:words)];
 if(venue==='Calbee'&&!local.length){
   const forms={frugra:'フルグラ',jagarico:'じゃがりこ',salad:'サラダ',cheese:'チーズ',original:'オリジナル'};
   if(tokens.length&&tokens.every(t=>forms[t]))tokens=tokens.map(t=>forms[t]);
 }
 if(venue==='RXBAR'&&tokens.length===3&&tokens.every(t=>['chocolate','sea','salt'].includes(t)))tokens.push('protein','bar');
 if(venue==='Piracanjuba'&&tokens.includes('leite'))tokens=tokens.filter(w=>!['milk','whole'].includes(w));
 if(venue==='Oatly')tokens=tokens.join(' ').replace('oat milk','oatmilk').split(' ');
 if(!tokens.length||tokens.length===1&&!local.length&&/^(?:milk|classic|original|cheese|protein|bar|cookies|food|snack|large|sugar|natural|dark|regular|chocolate|instant|the|oat|extra|drink|tea|salt|best)$/.test(tokens[0]))return;
 const dish=tokens.slice(0,7).join(' ');
 if(dish.length>72)return;
 return {kind:'product',venue,area:suffix,dish};
}
export function targetedBrand(intent){
 if(intent?.kind!=='product')return;
 const brand=catalogue.find(([name])=>name===intent.venue);
 if(!brand)return;
 const host=brand[0]==='Kelloggs'?'wkkellogg.com':brand[0]==='Nissin'&&/lamen|galinha|caipira/i.test(intent.dish)?'nissin.com.br':
   brand[0]==='FAGE'?'usa.fage':brand[1];
 return host.includes('.')?host:undefined;
}
export function consistentVariant(intent,title){
 if(intent?.kind!=='product')return true;
 const named=trim(intent.dish),label=trim(title);
 // A named granola range can have several mixes with the same serving
 // weight. Only the plain title fits a plain product identification.
 if(named==='フルグラ'&&/フルグラ[ ]*[^ |®(®)]/u.test(String(title).split('|')[0]))return false;
 const variants=[/\b(?:lasagna|lasagne|frozen meal|spaghetti|creamy|mascarpone|sensitive|thins?|frosted|pizza|crunchy|spicy|reduced sugar|reduced sodium|salt free|unsalted|seasonal|oatmeal|coconut|tropical|peppermint|hazelnut|blueberry|mango|mint|peanut butter|extra hot|hot honey|caramelised|cinnamon|raspberry|orange|honey|lemon)\b/,/おさつ|りんご|メープル|トロピカル|ココナッツ|プレミアム|いちご|抹茶|バナナ|チーズ|アーモンド/u,/\b(?:gf|truffle|high protein|20g high protein|zero sugar|white truffle|carb smart|not milk|dairy free|light|low fat|fortified)\b/,/\b(?:whole grain|whole wheat|brown rice|gluten free|integrale|senza glutine)\b/,/\b(?:vegan|plant based|dairy free|organic|lactose free|unsweetened|sem lactose|zero lactose)\b/,/\b(?:elite|berry|dark|vanilla|chocolate|strawberry|banana|caramel|sugar free)\b/,/\b(?:em po|powder|powdered|concentrate)\b/,/細いやつ|期間限定|濃厚|大盛り|大容量|糖質オフ|脂肪ゼロ|lサイズ/u];
 return !variants.some(v=>{
  return [...label.matchAll(new RegExp(v.source,v.flags+'g'))].some(m=>!contains(named,m[0]));
 });
}
export function brandHost(intent,host){
 const brand=catalogue.find(([name])=>name===intent?.venue);
 if(!brand||typeof host!=='string')return false;
 const extra=brand[0]==='Kelloggs'?['wkkellogg.com','kelloggs.co.uk','kelloggs.com.au','kelloggs.com.co']:
   brand[0]==='Nissin'?['nissin.com.br','nissinfoods.com']:brand[0]==='Chobani'?['chobani.com.au']:[];
 const approved=[brand[1],...extra,...(brand[0]==='Arla'?['arla.dk','arlafoods.de','arla.com']:brand[0]==='FAGE'?['usa.fage','uk.fage','it.fage']:[])];
 return approved.some(s=>s.includes('.')&&(host===s||host.endsWith('.'+s)));
}
// Parse one explicit Nutrition Facts column from the brand's own page.
// In particular, don't infer weights from a serving name, convert oz to
// fluid oz, infer a vitamin amount from %DV, or mix two servings.
function japaneseColumn(raw){
 const t=raw.normalize('NFKC').replace(/[µμ]/gu,'u').replace(/[|*:\t\r\n、,]+/g,' ').replace(/\s+/g,' ').trim();
 const columns=[...t.matchAll(/(\d{1,4}(?:\.\d+)?)\s*(g|ml)\s*\)?\s*当(?:た)?り\s*エネルギー\s+(\d+(?:\.\d+)?)\s*kcal/giu)];
 if(columns.length!==1)return;
 const [all,n,unit,cal]=columns[0],quantity=Number(n);
 if(quantity<=0||quantity>2000)return;
 const s=t.slice(columns[0].index+all.length,columns[0].index+490).split(/ご注意|原材料|お問い合|アレル|こちら|他の商品|エネルギー|おすすめ/)[0];
 if(/\b(?:mg|g|ml)当た?り/u.test(s))return;
 const values={kcal:Number(cal)};
 for(const [k,word,u] of [
  ['protein','(?:たんぱく|タンパク|たん白)質','g'],['fat','脂質','g'],['carbs','炭水化物','g'],
  ['salt','食塩相当量','g'],['fiber','食物繊維','g'],['sat','飽和脂肪酸','g'],['sugar','糖類','g'],
  ['ca','カルシウム','mg'],['mg','マグネシウム','mg'],['fe','鉄','mg'],['potassium','カリウム','mg'],['zn','亜鉛','mg'],
  ['a','ビタミンA','ug'],['c','ビタミンC','mg'],['d','ビタミンD','ug'],['b1','ビタミンB1','mg'],['b2','ビタミンB2','mg'],
  ['b3','ナイアシン','mg'],['b5','パントテン酸','mg'],['b6','ビタミンB6','mg'],['b12','ビタミンB12','ug'],
  ['cholesterol','コレステロール','mg']
 ]){
   const m=[...s.matchAll(new RegExp(word+'\\s+(\\d+(?:\\.\\d+)?)\\s*'+u+'(?![a-z])','gi'))];
   if(m.length===1)values[k==='salt'?'na':k]=Number(m[0][1])*(k==='salt'?1000/2.54:1);
 }
 if(!['kcal','fat','protein','carbs','na'].every(k=>Number.isFinite(values[k])))return;
 return {unit:unit.toLowerCase(),quantity,values,converted:['na']};
}
export function panelFromText(raw){
 if(typeof raw!=='string'||raw.length>48000)return;
 if(raw.includes('エネルギー'))return japaneseColumn(raw);
 const body=raw.normalize('NFKC').replace(/[µμ]/g,'u').replace(/[|*#:;\t\r\n]+/g,' ').replace(/\s+/g,' ');
 const spans=[...body.matchAll(/\bserving size\b/ig)];
 if(spans.length!==1)return;
 const section=body.slice(spans[0].index,spans[0].index+1180);
 const first=section.split(/\b(?:amount per serving|calories|servings per container)\b/i)[0];
 const units=[...first.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(ml|g)\b/ig)];
 if(first.length>105||units.length!==1)return;
 const quantity=Number(units[0][1]),unit=units[0][2].toLowerCase();
 if(quantity<1||quantity>2000)return;
 const values={};
 const keys=[
 ['kcal','Calories',''],['fat','Total Fat','g'],['sat','Saturated Fat','g'],
 ['trans','Trans Fat','g'],['cholesterol','Cholesterol','mg'],['na','Sodium','mg'],
 ['carbs','Total Carbohydrates?','g'],['fiber','Dietary Fiber','g'],['sugar','Total Sugars?','g'],
 ['protein','Protein','g'],['d','Vitamin D','(?:mcg|ug)'],['ca','Calcium','mg'],
 ['fe','Iron','mg'],['potassium','Potassium','mg'],['a','Vitamin A','(?:mcg|ug)'],['c','Vitamin C','mg'],
 ['b1','Thiamin(?:e)?','mg'],['b2','Riboflavin','mg'],['b3','Niacin','mg'],['b6','Vitamin B6','mg'],
 ['b12','Vitamin B12','(?:mcg|ug)'],['mg','Magnesium','mg'],['zn','Zinc','mg'],['p','Phosphorus','mg']
 ];
 for(const [k,name,u] of keys){
   const found=[...section.matchAll(new RegExp('\\b'+name+'\\s+(\\d+(?:\\.\\d+)?)\\s*'+u+'\\b(?!\\s*%(?!\\s*daily value))','ig'))];
   if(found.length!==1)continue;
   const n=Number(found[0][1]);
   if(n<0||n>10000)continue;
   if(k==='kcal'&&/[.,]\d/.test(section.slice(found[0].index+found[0][0].trimEnd().length,found[0].index+found[0][0].trimEnd().length+2)))continue;
   values[k]=+n.toFixed(5);
 }
 if(!['kcal','carbs','protein','fat'].every(k=>Number.isFinite(values[k]))||Object.keys(values).length<6)return;
 return {unit,quantity,values};
}
export function agreedProduct(item,result){
 if(!item?.providerEstimate||!item.values||item.code||item.manual?.length||item.typed?.length||item.published?.length||
    item.confirmed||item.barcode||item.basisUnit==='serving'||item.ml>0&&item.basisUnit!=='ml'||item.servings>1||
    !result?.lookup||result.lookup.kind!=='product')return item;
 const unit=item.basisUnit==='ml'?'ml':'g';
 const valid=[];
 for(const source of result?.sources||[]){
   if(!source.dishMatch||!brandHost(result.lookup,source.host)||!source.panel||!consistentVariant(result.lookup,source.title))continue;
   try{
     const u=new URL(source.url);
     if(u.protocol!=='https:'||u.username||u.password||u.port||u.hostname.replace(/^www\./,'')!==source.host)continue;
   }catch{continue}
   const {values,unit:basis,quantity}=source.panel;
   if(basis!==unit||!Number.isFinite(quantity)||quantity<1||quantity>2000||!values)continue;
   const factor=quantity/100;
   if(item.servings===1&&Math.abs(quantity-(item.ml??item.grams))>.5&&quantity!==100)continue;
   const same=['kcal','fat','protein','carbs'].every(k=>Number.isFinite(values[k])&&Math.abs(values[k]-item.values[k]*factor)<=(k==='kcal'?1:.12));
   if(!same)continue;
   // Sodium and any other printed fields must agree on the same scale.
   if(['na','sat','sugar','fiber','ca','fe','potassium','d'].some(k=>Number.isFinite(item.values[k])&&Number.isFinite(values[k])&&Math.abs(values[k]-item.values[k]*factor)>Math.max(.12,values[k]*.025)))continue;
   valid.push(source);
 }
 if(!valid.length||valid.some(x=>x.panel.quantity!==valid[0].panel.quantity))return item;
 const match=valid[0],values={...item.values},extra=[];
 const guards=['traces','upperBounds','unquantified','conflicts','printed','scanned','manual','typed','confirmedKeys'];
 for(const [k,n] of Object.entries(match.panel.values)){
   // Competing revisions can agree on macros but disagree on sugar.
   // Carry over only fields that agree across all compatible panels.
   if(valid.some(x=>x.panel.values[k]!==n))continue;
   if(values[k]!=null||!Number.isFinite(n)||n<0||guards.some(g=>item[g]===true||item[g]?.includes?.(k)))continue;
   if(!/^(?:na|sat|trans|cholesterol|sugar|fiber|d|ca|fe|potassium|a|c|b1|b2|b3|b5|b6|b12|mg|zn|p)$/.test(k))continue;
   if(n>10000||(['d','b12','fe','zn','b1','b2','b6'].includes(k)&&n>100)||(['ca','potassium','p','na','mg'].includes(k)&&n>3000))continue;
   if((k==='fiber'||k==='sugar')&&n>match.panel.values.carbs||['sat','trans'].includes(k)&&n>match.panel.values.fat)continue;
   values[k]=+(n*100/match.panel.quantity).toFixed(7);
   extra.push(k);
 }
 if(!extra.length)return item;
 return {...item,values,...(match.panel.converted?.includes('na')&&extra.includes('na')?{calculated:[...new Set([...(item.calculated||[]),'na'])]}:{}),source:'AI estimate · manufacturer panel agrees',productCheck:{url:match.url,keys:extra,unit,quantity:match.panel.quantity},
  estimated:[...new Set([...(item.estimated||[]),...extra])],url:match.url};
}
