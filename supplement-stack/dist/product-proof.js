// Only canonical public brand and product words leave the device. Never
// concatenate OCR paragraphs, transaction details or a user's description.
const catalogue=[
 ['fairlife','fairlife.com','fairlife|core power'],
 ['RXBAR','rxbar.com','rxbar|rx bar'],
 ['ITO EN','itoen.jp','伊藤園|ito en|itoen'],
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
 ['Parmalat','parmalat.it','parmalat'],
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
const supported=new Set(('vitamine riso soia nocciola fragola avena cacao core power chocolate vanilla milk shake milkshake protein high drink elite strawberry banana light small large whole grain white dark sea salt peanut butter oat crunch crunchy cookie bar bars granola cereal blueberry honey yogurt yoghurt raspberry caramel peach rice almond mix mixed fruit apple cinnamon nut whey brownie double triple original zero reduced fat free sugar spicy biscuit biscuits chips potato tomato marinara sauce cup instant ramen noodle noodles tea latte coffee espresso tuna chicken beef sweet potato natural chili hot super best full cream skimmed skim organic soya soy butter unsweetened plain flavored flavoured cheddar cheese greek pizza pouch skyr cracker crackers sour maple soft baked thin cookies fortified sesame oil chocolate chips soda sparkling green matcha lemon orange lime peach mango pineapple hazelnut cake muffin pancakes crumpets crumpet roll toast crackers bread sandwich pan loaves corn flakes cracker cornflakes classic sensitive frosted whole wheat gluten lactose vegan cornflake gold special flakes extra black coconut cacao cocoa cappuccino cappucino salty frugra jagarico salad savas essel pocky lamen galinha caipira lite frozen frosted yoghurt chips almond spread barista candy gummy bears gummies goldbears latte intero latte parzialmente scremato mozzarella bianca bianco lasagne pasta pesto basilico prosciutto ricotta spinaci biscotti tavoletta cioccolato fondente nocciole riso pomodoro burro grano duro integrale limone torta patatine panna fragola classico spaghetti sugo penne farfalle fusilli yogur cereali zucchero sale proteine integrali latte cacao scaloppine gelato pomodori rigate tortellini tagliatelle fresca fresco genovese tonno nata sans lait fromage beurre chocolat leche proteina integral uht leite chocolate queijo manteiga amendoim yogur fresa arroz galinha macarrao granola avena choklad himbeere vanille milch vollmilch erdbeere natur himbeer schokolade havre crunch buono bueno pistachio kit kat mountain spicy extra butter turkey fish flakes pancit canton original calamansi sweet').split(/\s+/));
const kana='ビタミン野菜 野菜ジュース おーいお茶 緑茶 ほうじ茶 フルグラ じゃがりこ サラダ ポテトチップス うすしお コンソメ オリジナル チーズ チョコレート チョコ ミルク ザバス プロテイン ミルクプロテイン いちご ココア バニラ ブルガリア ヨーグルト たけのこの里 きのこの山 ガルボ カカオ アーモンド マカダミア ポッキー 牛乳 果汁 グミ プリン アイス エッセル スーパーカップ 抹茶 低脂肪 無脂肪 脂肪ゼロ バナナ アポロ 玄米 麦茶 カップヌードル シーフード 焼そば ラーメン 塩 はちみつ カレー しょうゆ 飲料 トロピカル ココナッツ 味'.split(' ').sort((a,b)=>b.length-a.length);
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
 const host=brand[0]==='Kelloggs'?(intent.area==='Italia'?'kelloggs.it':'wkkellogg.com'):brand[0]==='Nissin'&&/lamen|galinha|caipira/i.test(intent.dish)?'nissin.com.br':
   brand[0]==='FAGE'?(intent.area==='Italia'?'it.fage':'usa.fage'):brand[1];
 return host.includes('.')?host:undefined;
}
export function consistentVariant(intent,title){
 if(intent?.kind!=='product')return true;
 const named=trim(intent.dish),label=trim(title);
 // A named granola range can have several mixes with the same serving
 // weight. Only the plain title fits a plain product identification.
 if(named==='フルグラ'&&/フルグラ[ ]*[^ |®(®)]/u.test(String(title).split('|')[0]))return false;
 const variants=[/\b(?:lasagna|lasagne|frozen meal|spaghetti|creamy|mascarpone|sensitive|thins?|frosted|pizza|crunchy|spicy|reduced sugar|reduced sodium|leggera|senza lattosio|scremato|affumicata|salt free|unsalted|seasonal|oatmeal|coconut|tropical|peppermint|hazelnut|blueberry|mango|mint|peanut butter|extra hot|hot honey|caramelised|cinnamon|raspberry|orange|honey|lemon)\b/,/おさつ|りんご|メープル|トロピカル|ココナッツ|プレミアム|いちご|抹茶|バナナ|チーズ|アーモンド/u,/\b(?:gf|truffle|high protein|20g high protein|zero sugar|white truffle|carb smart|not milk|dairy free|light|low fat|fortified)\b/,/\b(?:whole grain|whole wheat|brown rice|gluten free|integrale|senza glutine)\b/,/\b(?:vegan|plant based|dairy free|organic|lactose free|unsweetened|sem lactose|zero lactose)\b/,/\b(?:elite|berry|dark|vanilla|chocolate|strawberry|banana|caramel|sugar free)\b/,/\b(?:em po|powder|powdered|concentrate)\b/,/細いやつ|期間限定|濃厚|大盛り|大容量|糖質オフ|脂肪ゼロ|lサイズ/u];
 return !variants.some(v=>{
  return [...label.matchAll(new RegExp(v.source,v.flags+'g'))].some(m=>!contains(named,m[0]));
 });
}
export function brandHost(intent,host){
 const brand=catalogue.find(([name])=>name===intent?.venue);
 if(!brand||typeof host!=='string')return false;
 const extra=brand[0]==='Kelloggs'?['wkkellogg.com','kelloggs.it','kelloggs.co.uk','kelloggs.com.au','kelloggs.com.co']:
   brand[0]==='Nissin'?['nissin.com.br','nissinfoods.com']:brand[0]==='Chobani'?['chobani.com.au']:[];
 const approved=[brand[1],...extra,...(brand[0]==='Arla'?['arla.dk','arlafoods.de','arla.com']:brand[0]==='FAGE'?['usa.fage','uk.fage','it.fage']:[])];
 return approved.some(s=>s.includes('.')&&(host===s||host.endsWith('.'+s)));
}
// Parse one explicit Nutrition Facts column from the brand's own page.
// In particular, don't infer weights from a serving name, convert oz to
// fluid oz, infer a vitamin amount from %DV, or mix two servings.
// Recognize a single Italian as-sold panel with an explicit 100 g or
// 100 ml heading. Stop at the end of the table before recipe ingredients.
// Both "grassi | g | 2,0" and "grassi 2,0 g" occur on publisher pages.
function italianColumn(raw){
 // A dot grouping three kJ digits is accepted only in the energy
 // position. The corresponding kcal row still has to agree below.
 const text=raw.normalize('NFKC').toLowerCase().replace(/[µμ]/gu,'u')
   .replace(/^([a-zàèìòù .\d–-]{2,55}),\s+(?=per \d|\d)/gm,'$1 ')
   .replace(/\bcarboidrati\s+p\.d\./g,'carboidrati')
   .replace(/\b([1-3])\.(\d{3})(?=\s*kj\b)/g,'$1$2')
   .replace(/(\d),(\d)/g,'$1.$2').replace(/^\s*\d{1,2}[.)]\s+/gm,'')
   .replace(/---+/g,' ')
   .replace(/[|*#:\t\r\n]+/g,' ').replace(/\s+/g,' ');
 const heads=[...text.matchAll(/\b(?:valori|informazioni|dichiarazione)\s+nutrizional[ei](?: (?:medi[ae]?|unit[sà]?|di misura|per|in|su|riferiti a)){0,5} 100\s*(g|ml)\b/g)];
 // A detached footer must sit within the same declaration. Never use
 // a package or recipe weight elsewhere on the page as the panel's basis.
 const footers=[...text.matchAll(/\bvalori medi per 100\s*(g|ml)\b/g)];
 if(heads.length+footers.length!==1||/\bserving size\b/.test(text))return;
 const head=heads[0],unit=(head||footers[0])[1];
 let section;
 if(head)section=text.slice(head.index+head[0].length,head.index+880);
 else{
   const starts=[...text.matchAll(/\bdichiarazione nutrizionale\b/g)];
   if(starts.length!==1)return;
   section=text.slice(starts[0].index,footers[0].index);
   if(!section||section.length>880)return;
 }
 const body=section
   .split(/\b(?:ingredienti|allergeni|conservazione|consigli|indicazioni|preparazione|ricette|scopri|formati|informazioni sul prodotto|ingredienti e allergeni)\b/)[0];
 if(/\b(?:porzion[ei]|preparat[oa]|cott[oa]|ricostituit[oa]|scolat[oa]|sgocciolat[oa]|diluit[oa]|per \d+\s*(?:g|ml)|sodio)\b/.test(body))return;
 // Require both energy units in a plausible ratio, preserving printed kcal.
 const energy=[...body.matchAll(/\b(?:(kj|kcal)\s+(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(kj|kcal))\b/g)];
 if(energy.length!==2||!/(?:energia|valore energetico)\b/.test(body.slice(0,energy[0].index+1)))return;
 const units={};
 for(const e of energy){
   if(/[<≤>≥~\d.,%-]\s*$/.test(body.slice(0,e.index))||/^\s*(?:[%.,]|\d)/.test(body.slice(e.index+e[0].length)))return;
   units[e[1]||e[4]]=Number(e[2]||e[3]);
 }
 const {kj,kcal}=units;
 if(kj==null||kcal==null||kcal>940||Math.abs(kj-kcal*4.184)>Math.max(3,kj*.035))return;
 // A VNR percentage is useful only as a delimiter after an explicit
 // amount and mass unit. It never becomes a nutrient amount on its own.
 const rows=body.slice(energy[1].index+energy[1][0].length)
   .replace(/\b(mg|ug)\s*\/\s*vnr\s+(\d+(?:\.\d+)?)\s*\/\s*\d+(?:\.\d+)?\s*%/g,'$2 $1')
   .replace(/\b(mg|ug)\s+\d+(?:\.\d+)?\s*%\s*vnr\b/g,'$1');
 const keys=[
  ['sat','(?:acidi )?grassi saturi|saturi','g'],['fat','grassi(?: totali)?|lipidi','g'],
  ['carbs','carboidrati','g'],['sugar','zuccheri','g'],['protein','proteine','g'],
  ['fiber','fibre(?: alimentari)?|fibra(?: alimentare)?','g'],['salt','sale','g'],
  ['ca','calcio','mg'],['p','fosforo','mg'],['mg','magnesio','mg'],
  ['fe','ferro','mg'],['potassium','potassio','mg'],['zn','zinco','mg'],
  ['d','vitamina d','ug'],['b12','vitamina b12','ug'],['c','vitamina c','mg'],
  ['b1','tiamina|vitamina b1','mg'],['b2','riboflavina|vitamina b2','mg'],
  ['b3','niacina|vitamina b3','mg'],['b5','acido pantotenico|vitamina b5','mg'],['b6','vitamina b6','mg'],['b7','biotina','ug'],
  ['cu','rame','mg'],['mn','manganese','mg'],['iodine','iodio','ug'],['se','selenio','ug'],
  ['cr','cromo','ug'],['mo','molibdeno','ug'],['k','vitamina k','ug']
 ];
 const values={kcal};
 for(const [k,name,u] of keys){
   const pat=new RegExp('\\b(?:'+name+')\\b\\s+(?:'+u+'\\s+(\\d+(?:\\.\\d+)?)|(\\d+(?:\\.\\d+)?)\\s*'+u+')\\b','g');
   const hits=[...rows.matchAll(pat)];
   if(!hits.length)continue;
   if(hits.length!==1)return;
   const m=hits[0],tail=rows.slice(m.index+m[0].length);
   if(/^\s*(?:[.,%≤<>≥~]|\d|[-–/]\s*\d)/.test(tail))return;
   if(k==='b3'&&/^\s*ne\b/i.test(tail))continue;
   const n=Number(m[1]??m[2]);
   if(n>(u==='g'?100:u==='mg'?5000:1000))return;
   values[k==='salt'?'na':k]=k==='salt'?n*400:n;
 }
 const {protein,fat,carbs,sugar,sat,na}=values;
 if(![protein,fat,carbs,na].every(Number.isFinite)||sugar>carbs+.1||sat>fat+.1||
   protein+fat+carbs>102||kcal+25<3*protein+7*fat+3*(sugar||0))return;
 return {unit,quantity:100,values,converted:['na']};
}
// Some Japanese drink labels put the serving below the table. Accept one
// explicitly marked footer only. A package size elsewhere is insufficient.
function footerColumn(raw){
 let t=raw.normalize('NFKC');
 // The reference-intake footnote may follow a single container basis.
 // Require its full unit, no competing basis or energy in the footer.
 if(!t.includes('表示単位')){
   const found=[...t.matchAll(/(?:^|\n)\s*(1(?:本|瓶|缶|袋|食|個|パック)\s*\(\d{1,4}(?:\.\d+)?\s*(?:g|ml)\)\s*(?:当た?り|あたり))(?=\s*(?:$|、\s*\(\s*\)\s*内は1日当たり))/giu)];
   if(found.length!==1||!/^エネルギー\s*\n/u.test(t.trim())||/エネルギー|(?<!基準)熱量|\d+\s*(?:g|ml)\b/i.test(t.slice(found[0].index+found[0][0].length)))return;
   t='栄養成分 '+t.slice(0,found[0].index)+' 表示単位:'+found[0][1];
 }
 if((t.match(/表示単位/g)||[]).length!==1||(t.match(/エネルギー|熱量/g)||[]).length!==1||
   (t.match(/(?:当た?り|あたり)/g)||[]).length!==1||/(?:調理後|調製後|希釈|溶かし|牛乳を|推定値|ナトリウム)/u.test(t))return;
 const footer=t.match(/表示単位\s*:?\s*(?:1(?:本|瓶|缶|袋|食|個|パック)\s*)?\(?\s*(\d{1,4}(?:\.\d{1,2})?)\s*(g|ml)\s*\)?\s*(?:当た?り|あたり)/iu);
 const start=t.search(/エネルギー|熱量/);
 if(!footer||footer.index<=start||footer.index-start>480||!/栄養成分(?:表示)?\s*$/u.test(t.slice(0,start).trim()))return;
 const body=t.slice(start,footer.index).replace(/^熱量/,'エネルギー');
 if(/原材料|ご注意|調理|その他の商品|アレル|栄養成分表示|おすすめ/u.test(body))return;
 for(const token of [/(?:たんぱく|タンパク|たん白)質/g,/脂質/g,/炭水化物/g,/食塩相当量/g])
   if(body.match(token)?.length!==1)return;
 const basis=footer[1]+footer[2]+'当たり ';
 const salt=body.match(/食塩相当量[\s|:]+(\d+(?:\.\d+)?)\s*[~〜–-]\s*(\d+(?:\.\d+)?)\s*g(?![a-z\d])/i);
 if(salt&&!(+salt[2]>+salt[1]&&+salt[2]<=+footer[1]))return;
 return japaneseColumn(basis+body,!!salt);
}

function japaneseColumn(raw,rangeSalt=false){
 const t=raw.normalize('NFKC').replace(/[µμ]/gu,'u').replace(/ビタミンB_\{(\d{1,2})\}/g,'ビタミンB$1').replace(/[|*:\t\r\n、]+/g,' ').replace(/---+/g,' ').replace(/\s+/g,' ').trim();
 const columns=[...t.matchAll(/(?<![\d.,<約~～-])(\d{1,4}(?:\.\d+)?)\s*(g|ml)\s*\)?\s*(?:当(?:た)?り|あたり)(?:の栄養成分(?:表示)?)?\s*(?:\(推定値\)\s*)?エネルギー\s*(\d+(?:\.\d+)?)\s*kcal/giu)];
 if(columns.length!==1)return;
 const [all,n,unit,cal]=columns[0],quantity=Number(n);
 if(quantity<=0||quantity>2000||/(?:[<≤>≥約~～−-]|\d\s*(?:g|ml)\s*[/・])\s*$/.test(t.slice(0,columns[0].index)))return;
 if(/^\s*(?:未満|以下|以上|[%~〜～]|[-–]\s*\d)/.test(t.slice(columns[0].index+all.length)))return;
 const s=t.slice(columns[0].index+all.length,columns[0].index+490).split(/ご注意|原材料|お問い合|アレル|こちら|他の商品|エネルギー|おすすめ/)[0];
 if(/(?:g|ml)\s*\)?\s*(?:当た?り|あたり)|ナトリウム|調理後/iu.test(s))return;
 const values={kcal:Number(cal)},unquantified=[];
 for(const [k,word,u] of [
  ['protein','(?:たんぱく|タンパク|たん白)質','g'],['fat','脂質','g'],['carbs','炭水化物','g'],
  ['salt','食塩相当量','g'],['fiber','食物繊維','g'],['sat','飽和脂肪酸','g'],['sugar','糖類','g'],
  ['ca','カルシウム','mg'],['mg','マグネシウム','mg'],['fe','鉄','mg'],['potassium','カリウム','mg'],['zn','亜鉛','mg'],
  ['a','ビタミンA','ug'],['c','ビタミンC','mg'],['d','ビタミンD','ug'],['b1','ビタミンB1','mg'],['b2','ビタミンB2','mg'],
  ['b3','ナイアシン','mg'],['b5','パントテン酸','mg'],['b6','ビタミンB6','mg'],['b12','ビタミンB12','ug'],
  ['b7','ビオチン','ug'],['k','ビタミンK','ug'],['se','セレン','ug'],['iodine','ヨウ素','ug'],
  ['cu','銅','mg'],['mn','マンガン','mg'],['mo','モリブデン','ug'],['cr','クロム','ug'],
  ['cholesterol','コレステロール','mg'],['p','(?<![ァ-ヿ])リン','mg']
 ]){
   const q=new RegExp(word+'\\s*\\d+(?:\\.\\d+)?\\s*(?:'+u+')?\\s*[~〜–-]\\s*\\d+(?:\\.\\d+)?\\s*'+u+'(?![a-z])','i');
   if(q.test(s)){unquantified.push(k==='salt'?'na':k);continue}
   const m=[...s.matchAll(new RegExp(word+'\\s*(\\d+(?:\\.\\d+)?)\\s*'+u+'(?![a-z]|\\s*(?:未満|以下|以上|[%~〜～]|[-–]\\s*\\d))','gi'))];
   if(m.length===1)values[k==='salt'?'na':k]=Number(m[0][1])*(k==='salt'?1000/2.54:1);
 }
 if(!['kcal','fat','protein','carbs'].every(k=>Number.isFinite(values[k]))||
     !(Number.isFinite(values.na)||rangeSalt&&unquantified.includes('na')))return;
 if(values.kcal+25<3*values.protein+7*values.fat+3*(values.sugar||0)||
    values.protein+values.fat+values.carbs>quantity*1.04+.25||values.kcal>quantity*9.5+2||values.sat>values.fat+.1||values.sugar>values.carbs+.1)return;
 return {unit:unit.toLowerCase(),quantity,values,...(values.na!=null?{converted:['na']}:{}),...(unquantified.length?{unquantified}:{}),...(all.includes('推定値')?{manufacturerEstimate:true}:{})};
}
// Publisher cells can put the unit in the heading. Reorder a complete
// row only; never treat a percentage, second column or bound as a value.
// Normalize cells while their row and column boundaries are still known.
// Never copy a unit over a missing cell or interpret a bare %RI as a mass.
function pairCells(raw){
 const lines=raw.normalize('NFKC').split(/\r?\n/);
 const edges=s=>s.trim().startsWith('|')&&s.trim().endsWith('|')&&s.trim().length>1;
 const cells=s=>(edges(s)?s.trim().slice(1,-1):s).split(/[|\t]/).map(c=>c.trim());
 const hints=lines.filter(line=>/[|\t]/.test(line)&&/\bper\b/i.test(line)&&(line.match(/\d\s*(?:g|ml)\b/ig)||[]).length>1);
 if(hints.length!==1)return;
 const header=cells(hints[0]);
 if(header.some(c=>/\b(?:preparat[oa]|cott[oa]|latte|acqua|porzioni|con|senza|circa|diluit[oa]|dopo|ricostituit[oa])\b|[~<>≤≥]/i.test(c)))return;
 const shared=/^(?:unit[aà](?: di misura)?|u\.?d\.?m\.?)$/i.test(header[1]);
 const info=shared?2:1;
 if(header.length<info+2)return;
 const percent=header.map(c=>/%|\b(?:AR|RI|VNR|NRV|IR)\b/i.test(c));
 const out=[];
 for(const s of lines){
   if(!/[|\t]/.test(s)||/^[\s|:\-]+$/.test(s)){out.push(s);continue}
   const row=cells(s);
   if(s===hints[0]){
     for(let j=0;j<row.length;j++){
       if(percent[j]){
         if(/\d\s*(?:g|ml)\b/i.test(row[j]))return;
         row[j]='%';continue;
       }
       row[j]=row[j].replace(/^per porzione\s*\(\s*\d{1,2}\s+[a-zàèìòù ]{1,30}\s*[-–]\s*(\d+(?:[.,]\d+)?\s*(?:g|ml))\)$/i,'per $1');
     }
     if(shared)row.splice(1,1);
     out.push(row.join('|'));continue;
   }
   if(row.length!==header.length)return;
   let u='',start=1;
   const labelled=row[0].match(/^(.+?)\s*\((g|mg|[μu]g|mcg|kcal|kj)\)\s*$/i);
   if(shared){
     u=row[1];start=2;
     if(labelled||!/^(g|mg|[μu]g|mcg|kcal|kj)$/i.test(u))return;
   }else if(labelled){row[0]=labelled[1];u=labelled[2]}
   row[0]=row[0].replace(/\s+kj\s*\/\s*kcal$/i,'');
   for(let j=start;j<row.length;j++){
     const n=/^\d{1,5}(?:[.,]\d{1,5})?$/.test(row[j]);
     if(percent[j]){if(n)row[j]+='%';continue}
     if(u){if(!n)return;row[j]+=u}
   }
   if(shared)row.splice(1,1);
   out.push(row.join('|'));
 }
 return out.join('\n');
}

// Two as-sold lists with an identical row order, used by some dairy
// publishers instead of a table. Pair first and check both numerically.
function pairedLists(raw){
 const rows=raw.normalize('NFKC').split(/\r?\n/).map(x=>x.trim().replace(/^\d{1,2}\.\s+/,'')).filter(Boolean);
 const heads=rows.flatMap((row,i)=>/^valori nutrizionali (?:medi )?per\b/i.test(row)?[i]:[]);
 if(heads.length!==2||heads[0]!==0)return;
 const [first,second]=heads;
 const a=rows[first].match(/per 100\s*(g|ml)(?: di prodotto)?$/i);
 const b=rows[second].match(/per (?:[a-z]{2,20} )?\((\d{1,3}(?:[.,]\d+)?)\s*(g|ml)\)$/i);
 if(!a||!b||a[1].toLowerCase()!==b[2].toLowerCase()||/preparat|cott[oa]|latte|acqua|sgocciolat/i.test(rows[second]))return;
 const parse=lines=>lines.filter(x=>!/^\*?\s*(?:vnr|ar|ri)\s*=/.test(x.toLowerCase())).map(x=>
   x.replace(/\s*\(\d+(?:[.,]\d+)?\s*%\s*\*?\s*(?:vnr|ar|ri)\)$/i,'').match(/^([a-zàèìòù ]+?)\s+(\d+(?:[.,]\d+)?\s*(?:g|mg|[uμ]g|kj\s*\/\s*\d+\s*kcal))$/i));
 const left=parse(rows.slice(1,second)),right=parse(rows.slice(second+1));
 if(left.length!==right.length||left.some((x,i)=>!x||!right[i]||x[1].toLowerCase()!==right[i][1].toLowerCase()))return;
 return ['Valori nutrizionali|per 100'+a[1]+'|per '+b[1]+b[2],...left.map((x,i)=>[x[1],x[2],right[i][2]].join('|'))].join('\n');
}

// Preserve both manufacturer columns until their printed bases and masses
// reconcile. Flat OCR with no cell boundaries is deliberately ineligible.
// An English per-100/portion declaration must be one rectangular table,
// with no preparation note, conflicting heading, RI column or extra row.
// Normalize only the names and heading for the existing paired checks.
// Never translate the surrounding description or infer an absent number.
function englishPair(raw){
 const rows=raw.normalize('NFKC').trim().toLowerCase().split(/\r?\n/).filter(line=>line.trim());
 if(rows.length<6||rows.length>48)return;
 const split=s=>s.replace(/^\s*\||\|\s*$/g,'').split(/[|\t]/).map(x=>x.trim());
 const head=split(rows.shift());
 if(head.length!==3||!/^(?:typical values|nutrition(?:al)? information|nutrition declaration)$/.test(head[0]))return;
 if(head.slice(1).filter(c=>/^per 100 *(g|ml)$/.test(c)).length!==1||
    head.slice(1).some(c=>c.includes('(')!==c.includes(')')))return;
 const columns=head.slice(1).map(x=>x.match(/^per (?:serving *|portion *)?\(?(\d{1,4}(?:\.\d{1,2})?) *(g|ml)\)?$/));
 if(columns.some(x=>!x)||columns.filter(x=>+x[1]===100).length!==1)return;
 const names={
  'energy':'energia',fat:'grassi','total fat':'grassi',saturates:'saturi','saturated fat':'saturi',
  carbohydrate:'carboidrati',carbohydrates:'carboidrati',sugars:'zuccheri',fibre:'fibra',fiber:'fibra',
  protein:'proteine',salt:'sale',calcium:'calcio',iron:'ferro',potassium:'potassio',
  magnesium:'magnesio',phosphorus:'fosforo',zinc:'zinco',selenium:'selenio',copper:'rame',
  iodine:'iodio',chromium:'cromo',molybdenum:'molibdeno',manganese:'manganese',
  thiamin:'tiamina',thiamine:'tiamina','thiamin (b1)':'tiamina','thiamine (b1)':'tiamina',
  riboflavin:'riboflavina','riboflavin (b2)':'riboflavina',niacin:'niacina',
  'pantothenic acid':'acido pantotenico',biotin:'biotina','folic acid':'foliccheck'
 };
 const out=[['valori nutrizionali',...columns.map(x=>'per '+x[1]+x[2])].join('|')];
 for(const line of rows){
   const cells=split(line);
   if(cells.length!==3)return;
   const name=cells[0].replace(/^[-– ]*(?:of which +)?/,'');
   const key=Object.hasOwn(names,name)?names[name]:/^vitamin (?:b[12567]|b12|c|d|k)$/.test(name)?name.slice(8):null;
   if(!key||cells.slice(1).some(x=>!x||/[*~<>≤≥≈%]/.test(x)))return;
   out.push([key,...cells.slice(1)].join('|'));
 }
 return italianPair(out.join('\n'),true);
}
function italianPair(raw,english=false){
 if(!/[|\t]/.test(raw)||!/\b(?:grassi|carboidrati|proteine)\b/i.test(raw))return;
 const text=raw.normalize('NFKC').toLowerCase().replace(/[µμ]/g,'u').replace(/\*/g,'').replace(/(\d),(\d)/g,'$1.$2');
 if(/\b(?:preparat[oa]|cott[oa]|ricostituit[oa]|scolat[oa]|sgocciolat[oa]|diluit[oa]|sodio|serving size|con latte|con acqua|dopo|prima della cottura)\b/.test(text))return;
 const split=row=>row.split(/[|\t]/).map(c=>c.trim());
 const lines=text.split(/\r?\n/);
 const measure=/^(?:per\s+)?(?:una?\s+)?(?:porzione\s*(?:da|di)?\s*)?\(?(\d{1,4}(?:\.\d{1,2})?)\s*(g|ml)\)?$/;
 const heads=lines.map((line,i)=>({i,cells:split(line)})).filter(({cells})=>cells.some(c=>/\b(?:per|porzione)\b/.test(c))&&cells.filter(c=>measure.test(c)).length>=2);
 if(heads.length!==1)return;
 const [{i,cells}]=heads;
 if(i>0&&lines.slice(0,i).some(l=>/\b(?:kj|kcal|porzione|per\s*\d+\s*(?:ml|g))\b/i.test(l)))return;
 const cols=cells.flatMap((c,index)=>{const m=c.match(measure);return m?[{index,n:+m[1],unit:m[2]}]:[]});
 if(cols.length!==2||cols[0].unit!==cols[1].unit||cols.filter(x=>x.n===100).length!==1)return;
 const a=cols.find(x=>x.n===100),b=cols.find(x=>x.n!==100);
 if(!(b.n>=1&&b.n<=2000))return;
 // A leading empty pipe can mean an empty corner cell. Anchor both
 // declared amounts relative to the label, then require identical rows.
 const offset=1-cols[0].index;
 if(offset< -1||cells.slice(0,cols[0].index).some(c=>c&&!/^(?:valori|dichiarazione|informazioni|nutrizional[ei]|valori nutrizionali|nutrienti)/.test(c)))return;
 if(cells.slice(cols[0].index).some(c=>c&&!measure.test(c)&&!/^[()% \d]*(?:ri|vnr|nrv|ar|ir|assunzioni di riferimento)?[()% ]*$/.test(c)))return;
 const ai=a.index+offset,bi=b.index+offset,max=Math.max(ai,bi);
 const values={},reference={};
 const entries={
  grassi:'fat','grassi totali':'fat',lipidi:'fat',saturi:'sat','grassi saturi':'sat','acidi grassi saturi':'sat',carboidrati:'carbs',
  proteine:'protein',zuccheri:'sugar',fibra:'fiber',fibre:'fiber','fibre alimentari':'fiber',sale:'salt',
  tiamina:'b1',riboflavina:'b2',niacina:'b3','acido pantotenico':'b5',biotina:'b7',
  calcio:'ca',ferro:'fe',magnesio:'mg',zinco:'zn',rame:'cu',manganese:'mn',fosforo:'p',potassio:'potassium',iodio:'iodine',
  selenio:'se',molibdeno:'mo',cromo:'cr',colina:'choline'
 };
 if(english)entries.foliccheck='foliccheck';
 const rowKey=name=>Object.hasOwn(entries,name)?entries[name]:/^(?:b[123567]|b12|c|k|d)$/.test(name)?name:null;
 const unit=k=>['fat','sat','protein','carbs','fiber','sugar','salt'].includes(k)?'g':
   ['b7','b12','k','d','iodine','se','mo','cr','foliccheck'].includes(k)?'ug':'mg';
 const amount=/^(\d{1,5}(?:\.\d{1,5})?)\s*(g|mg|ug|mcg|kcal|kj)$/;
 const capture=(k,left,right,u)=>{
   if(!left||!right||Object.hasOwn(reference,k)||left[2].replace('mcg','ug')!==u||right[2].replace('mcg','ug')!==u)return false;
   const n=+left[1],m=+right[1],ratio=b.n/100;
   // Printed decimals often round differently. Bound the allowed
   // rounding to one decimal for grams and 5% on trace nutrients.
   const tolerance=u==='g'?(k==='salt'?.006:.06):/^(?:kj|kcal)$/.test(u)?1:.001;
   if(Math.abs(n*ratio-m)>Math.max(tolerance*(1+ratio),Math.max(n*ratio,m)*.05))return false;
   if((!m)!==(!n)&&Math.max(n*ratio,m)>tolerance)return false;
   if(n>(u==='g'?100:u==='mg'?5000:u==='ug'?1500:u==='kj'?4000:940))return false;
   reference[k]=n;values[k]=m;
   return true;
 };
 let energyContinuation=false;
 for(const row of lines.slice(i+1)){
   if(!row.trim()||/^[\s|:\-]+$/.test(row))continue;
   let data=split(row);
   if(data[0]===''&&data[1]&&!amount.test(data[1])&&!energyContinuation)data.shift();
   const name=data[0].replace(/^[-–\s]+|:$/g,'').replace(/^(?:di cui|vitamina)\s*:?\s*/,'').trim();
   if(!/[|\t]/.test(row)){
     if(/\b(?:per\s+\d+|proteine|grassi|energia|carboidrati|sale|kcal|kj)\b/.test(row))return;
     continue;
   }
   if(data.slice(1).some(s=>measure.test(s)&&/^per\b/.test(s)))return;
   const energy=/^(?:energia|valore energetico|valori energetici|kj|kcal)$/.test(name)||!name&&energyContinuation;
   const key=rowKey(name);
   if(!energy&&!key){energyContinuation=false;continue}
   if(data.length<=max||data.some((c,j)=>j&&j!==ai&&j!==bi&&c&&!/^(?:\(\d+(?:\.\d+)?\s*%?\)|\d+(?:\.\d+)?\s*%|\^|-)$/.test(c)))return;
   const l=data[ai],r=data[bi];
   if(energy){
     const terms=v=>v.split(/\s*(?:\/|;| - )\s*|(?<=kj)\s+(?=\d)/).map(s=>s.match(amount));
     const u=terms(l),v=terms(r);
     if(u.length!==v.length||u.some((x,j)=>!x||!['kj','kcal'].includes(x[2])||!capture(x[2],x,v[j],x[2])))return;
     energyContinuation=!('kcal' in values)||!('kj' in values);
   }else{
     if(!capture(key,l.match(amount),r.match(amount),unit(key)))return;
     energyContinuation=false;
   }
 }
 for(const [v,q] of [[reference,100],[values,b.n]]){
   const {kcal,kj,fat,carbs,protein,salt,sat,sugar}=v;
   // Some UK tables print kcal alone. Use the macronutrients only as
   // a consistency check. The printed kcal always remain authoritative.
   const cross=9*fat+4*carbs+4*protein+2*(v.fiber||0);
   if(english&&Math.abs(cross-kcal)>Math.max(3,kcal*.12))return;
   if(![kcal,fat,carbs,protein,salt].every(Number.isFinite)||
     (kj==null?!english:Math.abs(kcal*4.184-kj)>Math.max(3,kj*.035))||
     protein+fat+carbs>q*1.02+.2||sat>fat+.1||sugar>carbs+.1||kcal+q*.25<3*protein+7*fat+3*(sugar||0))return;
 }
 for(const v of [values,reference]){
   v.na=v.salt*400;delete v.salt;delete v.kj;
   // Folic acid alone does not establish dietary folate equivalents.
   delete v.foliccheck;
 }
 // Preserve the public per-100 contract and retain the rounded serving
 // exactly as printed. Choose it only when intake explicitly matches.
 return {quantity:100,unit:a.unit,values:reference,converted:['na'],
   portion:{quantity:b.n,unit:b.unit,values,converted:['na']}};
}

function tableRows(raw){
 return raw.normalize('NFKC').split(/\r?\n/).map(line=>{
   const cells=line.replace(/^\s*\||\|\s*$/g,'').split(/\s*[|\t]\s*/).map(x=>x.trim());
   if(![2,3,4].includes(cells.length))return line;
   if(/^(?:%|vnr|nrv|dv)/i.test(cells[0]))return line;
   if(cells.length>2&&/^\d+(?:[.,]\d+)?\s*%$/.test(cells.at(-1)))cells.pop();
   const [label,cell,value]=cells;
   if(!label||label.length>55||/[<>≤≥]/.test(label))return line;
   const number=/^\d{1,5}(?:[.,]\d{1,4})?$/;
   if(cells.length===3&&/^(?:kcal|kj|mg|[μµu]g|mcg|g)$/i.test(cell)&&number.test(value))
     return label+' '+value+' '+cell;
   if(cells.length===2&&number.test(cell)){
     const split=/^(.+?)\s*\((kcal|kj|mg|[μµu]g|mcg|g)\)$/i.exec(label);
     if(split)return split[1]+' '+cell+' '+split[2];
   }
   return line;
 }).join('\n');
}
export function panelFromText(raw){
 if(typeof raw!=='string'||raw.length>48000)return;
 if(/^\s*\|?\s*(?:typical values|nutrition(?:al)? information|nutrition declaration)\s*[|\t]/i.test(raw)&&/\bper\s*\d+\s*(?:g|ml)\b/iu.test(raw)){
   const paired=englishPair(raw);
   if(paired)return paired;
 }
 if((raw.includes('表示単位')||/^エネルギー\s*\n/u.test(raw.trim()))&&/(エネルギー|熱量)/u.test(raw)){
   const panel=footerColumn(raw);
   if(panel||raw.includes('表示単位'))return panel;
 }
 if(!/[|\t]/.test(raw)&&/\bvalori nutrizionali\b/i.test(raw)){
   const pair=pairedLists(raw);
   if(pair)return italianPair(pair);
 }
 if(/[|\t]/.test(raw)){
   if(/\b(?:grassi|carboidrati|proteine)\b/i.test(raw)&&/\bper\s+(?:porzione|\d+[.,]?\d*\s*(?:g|ml)\b)/i.test(raw)&&
      raw.split(/\r?\n/).some(s=>/\bper\b/i.test(s)&&(s.match(/\d\s*(?:g|ml)\b/ig)||[]).length>1&&/[|\t]/.test(s)))return italianPair(pairCells(raw)||'');
   raw=tableRows(raw);
 }
 if(/(?:エネルギー|熱量)/u.test(raw)){
   const column=raw.normalize('NFKC')
    // Strip a Markdown alignment rule only when it occupies a complete
    // line inside the table. Never remove a range or a negative sign.
    .replace(/^[ \t|]*:?-{3,}:?(?:[ \t|]+:?-{3,}:?)*[ \t|]*$/gm,' ')
    .replace(/熱量(?=\s*[|:\s]*\d+(?:\.\d+)?\s*kcal)/gi,'エネルギー')
    .replace(/((?:g|ml)\s*\)?\s*(?:当たり|当り|あたり))\s*[\]】)](?=\s*[|\s]*エネルギー)/giu,'$1 ');
   return japaneseColumn(column);
 }
 if(/\bnutrizional[ei]\b/i.test(raw))return italianColumn(raw);
 const body=raw.normalize('NFKC')
   .replace(/\bserving size\s*[:|]?\s*1\s+(bottle|can|carton)\s*\(\s*(\d{1,2}(?:\.\d+)?)\s*(?:fl[.]?\s*oz[.]?)\s*[,/]\s*(\d{2,4})\s*ml\s*\)/gi,
     (raw,container,fl,ml)=>Math.abs(+fl*29.57353-Number(ml))<1.5?'Serving Size 1 '+container+' ('+ml+' ml)':'Serving Size conflicting units')
   .replace(/[µμ]/g,'u').replace(/[|*#:;\t\r\n]+/g,' ').replace(/\s+/g,' ');
 const spans=[...body.matchAll(/\bserving size\b/ig)];
 if(spans.length!==1)return;
 const section=body.slice(spans[0].index,spans[0].index+1180);
 const first=section.split(/\b(?:amount per serving|calories|servings per container)\b/i)[0];
 const units=[...first.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(ml|g)\b/ig)];
 if(first.length>105||units.length!==1||/\b(?:conflicting units|fl[.]?\s*oz|prepared|as consumed|diluted)\b/i.test(first))return;
 const quantity=Number(units[0][1]),unit=units[0][2].toLowerCase();
 if(quantity<1||quantity>2000)return;
 const values={};
 const keys=[
 ['kcal','Calories',''],['fat','Total Fat','g'],['sat','Saturated Fat','g'],
 ['trans','Trans Fat','g'],['cholesterol','Cholesterol','mg'],['na','Sodium','mg'],
 ['carbs','Total Carbohydrates?','g'],['fiber','Dietary Fiber','g'],['sugar','Total Sugars?','g'],
 ['protein','Protein','g'],['d','Vitamin D','(?:mcg|ug)'],['ca','Calcium','mg'],
 ['fe','Iron','mg'],['potassium','Potassium','mg'],['a','Vitamin A','(?:mcg|ug)\\s+RAE'],['b9','Folate','(?:mcg|ug)\\s+DFE'],['c','Vitamin C','mg'],
 ['b1','Thiamin(?:e)?','mg'],['b2','Riboflavin','mg'],['b3','Niacin','mg'],['b6','Vitamin B6','mg'],
 ['b12','Vitamin B12','(?:mcg|ug)'],['b5','Pantothenic Acid','mg'],['b7','Biotin','(?:mcg|ug)'],
 ['k','Vitamin K','(?:mcg|ug)'],['cu','Copper','mg'],['mn','Manganese','mg'],
 ['iodine','Iodine','(?:mcg|ug)'],['se','Selenium','(?:mcg|ug)'],['mo','Molybdenum','(?:mcg|ug)'],
 ['cr','Chromium','(?:mcg|ug)'],['choline','Choline','mg'],['mg','Magnesium','mg'],['zn','Zinc','mg'],['p','Phosphorus','mg']
 ];
 for(const [k,name,u] of keys){
   const found=[...section.matchAll(new RegExp('\\b'+name+'\\s+(\\d+(?:\\.\\d+)?)\\s*'+u+'\\b(?!\\s*%(?!\\s*daily value))','ig'))];
   if(found.length!==1)continue;
   if(/^\s*(?:~|≤|≥|to\s*\d|[-–—/]\s*\d)/i.test(section.slice(found[0].index+found[0][0].length)))continue;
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
   const printed=source.panel.portion;
   const exactServing=printed&&source.panel.quantity===100&&printed.unit===source.panel.unit&&
     !item.userWeight&&item.servings===1&&Math.abs(printed.quantity-(item.ml??item.grams))<.001;
   // A separately returned serving must still reconcile to the reference
   // column, including its trace nutrients. Never trust a mismatched pair.
   if(printed&&(!printed.values||!source.panel.values||printed.unit!==source.panel.unit||
      !Number.isFinite(printed.quantity)||printed.quantity<1||printed.quantity>2000||source.panel.quantity!==100||
      Object.entries(printed.values).some(([k,v])=>{
        const factor=printed.quantity/100,expected=source.panel.values[k]*factor;
        const tol=k==='kcal'?1:k==='na'?2.4:['fat','protein','carbs','sugar','fiber','sat'].includes(k)?.06:.001;
        return !Number.isFinite(v)||v<0||!Number.isFinite(expected)||expected<0||
          Math.abs(v-expected)>Math.max(tol*(1+factor),Math.max(expected,v)*.05);
      })))continue;
   const selected=exactServing?printed:source.panel;
   const {values,unit:basis,quantity}=selected;
   if(basis!==unit||!Number.isFinite(quantity)||quantity<1||quantity>2000||!values)continue;
   const factor=quantity/100;
   if(item.servings===1&&Math.abs(quantity-(item.ml??item.grams))>.5&&quantity!==100)continue;
   const same=['kcal','fat','protein','carbs'].every(k=>Number.isFinite(values[k])&&Math.abs(values[k]-item.values[k]*factor)<=(k==='kcal'?1:.12));
   if(!same)continue;
   // Sodium and any other printed fields must agree on the same scale.
   if(Object.keys(values).some(k=>{
     if(['kcal','fat','protein','carbs'].includes(k)||!Number.isFinite(item.values[k])||!Number.isFinite(values[k]))return false;
     const known=item.values[k]*factor;
     if((known===0)!==(values[k]===0))return true;
     const tolerance=k==='na'?.51:['sat','trans','sugar','fiber'].includes(k)?.12:.005;
     return Math.abs(values[k]-known)>Math.max(tolerance,values[k]*.025);
   }))continue;
   valid.push(exactServing?{...source,panel:selected}:source);
 }
 if(!valid.length||valid.some(x=>x.panel.quantity!==valid[0].panel.quantity))return item;
 const match=valid[0],values={...item.values},extra=[];
 const uncertain=[...new Set(valid.flatMap(s=>Array.isArray(s.panel.unquantified)?s.panel.unquantified:[]))]
   .filter(k=>/^(?:na|sat|sugar|fiber|d|ca|fe|potassium|a|c|b1|b2|b3|b5|b6|b7|b12|mg|zn|p|k|se|cu|mn|iodine|cr|mo)$/.test(k)&&values[k]==null);
 const guards=['traces','upperBounds','unquantified','conflicts','printed','scanned','manual','typed','confirmedKeys'];
 for(const [k,n] of Object.entries(match.panel.values)){
   // Competing revisions can agree on macros but disagree on sugar.
   // Carry over only fields that agree across all compatible panels.
   if(uncertain.includes(k)||valid.some(x=>x.panel.values[k]!==n))continue;
   if(values[k]!=null||!Number.isFinite(n)||n<0||guards.some(g=>item[g]===true||item[g]?.includes?.(k)))continue;
   if(!/^(?:na|sat|trans|cholesterol|sugar|fiber|d|ca|fe|potassium|a|c|b1|b2|b3|b5|b6|b7|b9|b12|mg|zn|p|k|se|cu|mn|iodine|cr|mo|choline)$/.test(k))continue;
   // Explicit units only. Reject implausible OCR scales on trace amounts.
   if(n>({cu:10,mn:20,iodine:600,se:400,cr:250,mo:500,choline:2000,b9:1500,b7:300,k:1000}[k]??Infinity))continue;
   if(n>10000||(['d','b12','fe','zn','b1','b2','b6'].includes(k)&&n>100)||(['ca','potassium','p','na','mg'].includes(k)&&n>3000))continue;
   if((k==='fiber'||k==='sugar')&&n>match.panel.values.carbs||['sat','trans'].includes(k)&&n>match.panel.values.fat)continue;
   values[k]=+(n*100/match.panel.quantity).toFixed(7);
   extra.push(k);
 }
 if(!extra.length)return item;
 return {...item,values,...(uncertain.length?{unquantified:[...new Set([...(item.unquantified||[]),...uncertain])]}:{}),...(match.panel.converted?.includes('na')&&extra.includes('na')?{calculated:[...new Set([...(item.calculated||[]),'na'])]}:{}),source:match.panel.manufacturerEstimate?'AI estimate · manufacturer estimate agrees':'AI estimate · manufacturer panel agrees',productCheck:{url:match.url,keys:extra,unit,quantity:match.panel.quantity},
  estimated:[...new Set([...(item.estimated||[]),...extra])],url:match.url};
}
