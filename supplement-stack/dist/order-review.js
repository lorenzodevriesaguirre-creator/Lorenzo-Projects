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
  const prices=(text.match(/[$£¥￥]\s*\d{1,5}|\d{2,5}\s*円/g)||[]).length;
  const looksLikeMenu=/\b(?:menu|order board|choose a dish|which (?:item|dish)|what (?:did you |would you like to )?order)\b|メニュー|献立/i.test([text,title,caption].join(' '))||prices>1||/burritos?,? tacos|foodmenu|choose (?:your|a) (?:size|topping)/i.test(text);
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
  if(!chain||!market||incompatible||!restaurantSources.some(x=>x.chain===chain&&x.market===market)){
    if(menu&&!description.trim())return clarify(!chain?'Which restaurant, country and dish did you choose?':!market?'Which country and menu item did you choose?':'Which item and size did you order?');
    return;
  }
  const explicit=fromCaption(description,chain,market);
  if(explicit)return mealFor(explicit);
  if(!menu)return;
  const choices=visibleDishes(printed+' '+title,chain,market);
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
