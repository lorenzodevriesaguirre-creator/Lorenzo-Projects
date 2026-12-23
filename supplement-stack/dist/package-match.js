// The catalogue describes packages. It does not describe how much was eaten.
// Keep package identity, declared basis and consumed quantity independent.
import {gtin,badPanel,panelInfo} from './label.js?v=18';
import {officialDrink,namedDrink} from './evidence.js?v=18';
import {meijiFoods} from './package-index.js?v=18';
import {arlaFoods,regionalFoods} from './package-europe.js?v=18';
import {artwork} from './package-art.js?v=18';
import {communityFoods} from './package-community.js?v=18';

const fields=['kcal','protein','carbs','fat'];
const scale=(values,factor)=>Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v*factor]));
const normal=text=>String(text??'').normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/gu,'').normalize('NFC').replace(/ß/g,'ss')
  .replace(/['’]/g,'').replace(/&/g,' and ').replace(/明治/g,' meiji ')
  .replace(/[^\p{L}\p{N}%]+/gu,' ').trim().replace(/\bmeiji meiji\b/g,'meiji').replace(/([ぁ-ヿ一-龯]) (?=[ぁ-ヿ一-龯])/gu,'$1');
const mass=/(?<![\d.,])(\d+(?:[.,]\d+)?)\s*(kg|g|cl|ml|l)(?![a-z])/gi;
const amounts=s=>[...String(s).normalize('NFKC').matchAll(mass)].map(([,v,u])=>{
  const unit=u.toLowerCase();
  return {size:+v.replace(',','.')*({kg:1000,l:1000,cl:10}[unit]||1),unit:unit.endsWith('l')?'ml':'g'};
});
const clean=s=>normal(String(s??'').normalize('NFKC').replace(mass,' '));
const phrase=(a,b)=>b&&(' '+a+' ').includes(' '+b+' ');
const digits=x=>gtin(x).padStart(14,'0');
const published=new Map(meijiFoods.map(r=>[digits(r[0]),r]));
const european=new Map(arlaFoods.map(r=>[digits(r[0]),r]));
const marketNames={gb:['uk','united kingdom','britain','british'],de:['germany','deutschland','german'],it:['italy','italia','italian'],es:['spain','espana','spanish'],dk:['danmark','denmark','danish'],jp:['japan','japanese','日本']};
const marketLabel={gb:'UK',de:'Germany',it:'Italy',es:'Spain',dk:'Denmark',jp:'Japan'};
function inMarket(text){
  const key=normal(text);
  return Object.keys(marketNames).filter(c=>marketNames[c].some(x=>phrase(key,x)));
}
function withoutMarket(key,market){
  return (marketNames[market]||[]).reduce((v,m)=>(' '+v+' ').replace(' '+m+' ',' ').trim(),key);
}
function europeanValues(printed){
  const {salt,...values}=printed;
  if(Number.isFinite(salt))values.na=salt*400;
  return values;
}
function regional(text){
  const markets=inMarket(text);
  if(markets.length!==1)return;
  const [market]=markets;
  const key=withoutMarket(clean(text),market);
  const matches=regionalFoods.filter(([name,country])=>country===market&&normal(name)===key);
  if(matches.length!==1)return;
  const [name,,printed,url]=matches[0],values=europeanValues(printed);
  if(!badPanel(values))return {name,source:name+' · '+marketLabel[market]+' · per 100 g',url,values,
    official:true,market,packageUnit:'g',basisUnit:'g',matchKind:'market'};
}
const candidates=communityFoods.map(([barcode,brand,title,size,unit,market,profile])=>{
  const key=normal(title),maker=normal(brand);
  const full=phrase(key,maker)?key:maker+' '+key;
  return {barcode,brand,title,full,maker,size,unit,market,profile,official:false,names:[full]};
});
for(const [barcode,jp,en,size,unit,printed] of meijiFoods){
  const names=[normal(jp),normal('Meiji '+jp.replace(/^明治\s*/,'')),normal('Meiji '+en)];
  candidates.push({barcode,size,unit,names:[...new Set(names)],official:true,maker:'meiji',market:'jp',
    profile:fields.map(k=>printed[k]*100/size)});
}
for(const [barcode,name,size,unit,printed,,market] of arlaFoods){
  const names=[normal(name)];
  if(market==='dk'){
    // Printed Danish "m." stands for "med". Keep the flavour pair and
    // product type intact, with or without the generic 'flavour' suffix.
    const spoken=name.replace(/\bm\.\s+/gi,'med ').replace(/-\s+og\s+/gi,' og ');
    names.push(normal(spoken),normal(spoken.replace(/smag$/i,'')));
  }
  candidates.push({barcode,size,unit,names:[...new Set(names)],official:true,maker:'arla',market,
    profile:fields.map(k=>printed[k])});
}
const atSize=(row,x)=>x.unit===row.unit&&Math.abs(x.size-row.size)<1e-6;
const signatures=(row,v={},minimum=3)=>{
  const known=fields.filter(k=>Number.isFinite(v[k]));
  return known.length>=minimum&&known.every(k=>{
    const expected=row.profile[fields.indexOf(k)];
    return Math.abs(v[k]-expected)<=Math.max(k==='kcal'?4:.6,expected*.06);
  });
};

export function officialPackage(code){
  let raw;
  try{raw=published.get(digits(code))}catch{return}
  const eu=european.get(digits(code));
  if(eu){
    const [barcode,title,size,unit,printed,url,market]=eu;
    const values=europeanValues(printed);
    if(badPanel(values))return;
    return {barcode,name:title+' '+size+' '+unit,grams:size,...(unit==='ml'?{basisUnit:'ml',ml:size}:{}),
      values,published:Object.keys(values),source:title+' · '+marketLabel[market]+' · per 100 '+unit+
        (printed.salt!=null?' · sodium calculated from salt':''),url,checkProduct:true,note:'One package · check panel and amount',fetchedAt:Date.now()};
  }
  if(!raw)return;
  const [barcode,title,en,size,unit,printed,path]=raw;
  const {salt,...declared}=printed;
  if(Number.isFinite(salt))declared.na=salt*1000/2.54;
  const values=scale(declared,100/size);
  if(badPanel(values))return;
  return {barcode,name:'Meiji '+en+' '+size+' '+unit,grams:size,...(unit==='ml'?{basisUnit:'ml',ml:size}:{}),
    values,published:Object.keys(values),source:'Meiji Japan · '+title+' · '+size+' '+unit+
      (salt!=null?' · sodium from '+salt+' g salt':''),
    url:'https://www.meiji.co.jp/products/'+path,checkProduct:true,note:'One package · check panel and amount',fetchedAt:Date.now()};
}
function forReference(item,matchKind){
  const {barcode,name,source,url,values}=item;
  return {barcode,name,source,url,values,packageSize:item.ml??item.grams,
    packageUnit:item.ml?'ml':'g',basisUnit:item.ml?'ml':'g',official:true,matchKind};
}
function identify(row,matchKind){
  if(row.official){
    const item=officialPackage(row.barcode);
    return item?forReference(item,matchKind):null;
  }
  return {barcode:row.barcode,name:phrase(normal(row.title),row.maker)?row.title:row.brand+' '+row.title,
    packageSize:row.size,packageUnit:row.unit,basisUnit:row.unit,values:{},
    official:false,needsLookup:true,source:'Open Food Facts · candidate · ODbL',
    url:'https://world.openfoodfacts.org/product/'+row.barcode,matchKind};
}
// A bounded descriptor for comparison with known package art. Compare
// block colours after trimming a uniform background. A lookup returns only
// an identity candidate, never an amount consumed or a verified label.
const grid=10;
const compared=new WeakMap();
export function artworkSignature(image){
  if(!image||!image.getContext||Math.min(image.width,image.height)<62)return;
  const target=document.createElement('canvas'),ratio=Math.min(1,220/Math.max(image.width,image.height));
  const w=target.width=Math.round(image.width*ratio),h=target.height=Math.round(image.height*ratio);
  const ctx=target.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
  ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,h);
  const p=ctx.getImageData(0,0,w,h).data;
  const corners=[0,w-1,w*(h-1),w*h-1].map(i=>Array.from(p.subarray(i*4,i*4+3)));
  const bg=[0,1,2].map(k=>corners.map(v=>v[k]).sort((a,b)=>a-b)[2]);
  const trim=corners.every(rgb=>rgb.every((v,k)=>Math.abs(v-bg[k])<24));
  // Correct mild exposure shifts only against a neutral light background.
  const white=trim&&Math.min(...bg)>188&&Math.max(...bg)-Math.min(...bg)<18;
  const gain=white?bg.map(v=>255/v):[1,1,1];
  const xx=new Uint16Array(w),yy=new Uint16Array(h);
  let count=0;
  if(trim)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);
    if(Math.max(Math.abs(p[i]-bg[0]),Math.abs(p[i+1]-bg[1]),Math.abs(p[i+2]-bg[2]))>36){
      xx[x]++;yy[y]++;count++;
    }
  }
  if(trim&&count<w*h*.07)return;
  function edge(axis,reverse){
    if(!trim)return reverse?axis.length:0;
    const d=reverse?-1:1;
    let sum=0,i=reverse?axis.length-1:0;
    for(;i>=0&&i<axis.length;i+=d)if((sum+=axis[i])>count*.006)break;
    return reverse?i+1:i;
  }
  const left=edge(xx),top=edge(yy),right=edge(xx,true),bottom=edge(yy,true);
  const width=right-left,height=bottom-top;
  if(Math.min(width,height)<26)return;
  const data=new Uint8Array(grid*grid*3);
  let min=255,max=0;
  for(let a=0;a<grid;a++)for(let b=0;b<grid;b++){
    const x0=left+Math.floor(width*b/grid),x1=left+Math.floor(width*(b+1)/grid);
    const y0=top+Math.floor(height*a/grid),y1=top+Math.floor(height*(a+1)/grid);
    const sum=[0,0,0];
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const i=4*(y*w+x);sum[0]+=p[i];sum[1]+=p[i+1];sum[2]+=p[i+2];
    }
    for(let k=0;k<3;k++){
      const v=Math.min(255,Math.round(sum[k]*gain[k]/((x1-x0)*(y1-y0))));
      data[(a*grid+b)*3+k]=v;
      min=Math.min(min,v);max=Math.max(max,v);
    }
  }
  if(max-min<52)return;
  return [Math.round(width/height*1000)/1000,btoa(String.fromCharCode(...data))];
}
let references;
function visualCode(image){
  if(!image||!image.getContext)return;
  if(compared.has(image))return compared.get(image);
  const query=artworkSignature(image);
  if(!query)return;
  const pixels=Uint8Array.from(atob(query[1]),v=>v.charCodeAt(0));
  references??=artwork.map(([code,ratio,data])=>({code,ratio,pixels:Uint8Array.from(atob(data),v=>v.charCodeAt(0))}));
  const candidates=[];
  for(const ref of references){
    let best=Infinity;
    for(let rotation=0;rotation<4;rotation++){
      const mismatch=Math.abs(Math.log((rotation%2?1/query[0]:query[0])/ref.ratio));
      if(mismatch>.23)continue;
      let sum=0;
      for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
        const a=3*(y*grid+x),r=grid-1;
        const b=3*(rotation===0?y*grid+x:rotation===1?x*grid+r-y:rotation===2?(r-y)*grid+r-x:(r-x)*grid+y);
        for(let k=0;k<3;k++)sum+=Math.abs(pixels[a+k]-ref.pixels[b+k]);
      }
      best=Math.min(best,sum/pixels.length/255+mismatch*.12);
    }
    if(best<.22)candidates.push({barcode:ref.code,distance:best});
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  const [first,next]=candidates;
  const winner=first&&first.distance<=.083&&(!next||next.distance>first.distance*1.5+.014)?first.barcode:null;
  compared.set(image,winner);
  return winner;
}
export function visualPackage(canvas){
  try{
    const code=visualCode(canvas);
    const record=code&&(officialPackage(code)??officialDrink(code));
    return record?forReference(record,'artwork'):null;
  }catch{return null}
}

// A colour match cannot overrule a different named flavour, brand or
// strength. These cues only veto an image match, never select a variant.
const variants=[
  /\bstrawberr(?:y|ies)\b|erdbeer|jordbær|いちご|イチゴ|苺/,
  /\braspberr(?:y|ies)\b|himbeer|hindbær|ラズベリー/,
  /\bblueberr(?:y|ies)\b|blaubeer|heidelbeer|blåbær|ブルーベリー/,
  /\b(?:vanilla|vanille|vanilje)\b|バニラ/,
  /\b(?:mango|mangosmag|mangos)\b|マンゴー/,
  /\b(?:caramel|karamel|karamell)\b|キャラメル/,
  /\b(?:lemon|citron|zitrone)\b|レモン/,
  /\b(?:banana|banane|banan)\b|バナナ/,
  /\b(?:coconut|kokos)\b|ココナッツ/,
  /\b(?:matcha|green tea)\b|抹茶/,
  /\b(?:mocha|coffee|kaffee|kaffe)\b|コーヒー/,
  /\b(?:chocolate|chokolade|schokolade|cocoa|cacao|kakao)\b|ココア|チョコ/,
  /\b(?:arla)\b/, /\b(?:meiji|savas)\b|ザバス/,
];
function conflictsWithArt(record,text){
  const key=normal(text),title=normal(record.name+' '+record.source);
  if(variants.some(re=>re.test(key)&&!re.test(title)))return true;
  const strength=key.match(/\b(\d{2})\s*%/);
  return strength&&!title.includes(strength[1]+'%');
}

// Accept text as an exact product description. OCR needs a complete identity,
// or distinctive words plus independently agreeing panel measurements.
// A package variant must be unique even if close alternatives differ by just one word.
export function matchPackage({name='',description='',panels=[],images=[],values={},barcode='',quantity,unit}={}){
  if(!Array.isArray(panels)||panels.length>6||typeof name!=='string'||typeof description!=='string')return null;
  const texts=panels.filter(t=>typeof t==='string').map(t=>t.slice(0,6000));
  const raw=[name,description].map(t=>t.normalize('NFKC').trim()).filter(Boolean);
  if(!Array.isArray(images)||images.length>6)return null;
  const visual=images.map(visualPackage).filter(Boolean);
  if(new Set(visual.map(x=>x.barcode)).size>1)return null;
  const ids=new Set();
  try{
    if(barcode)ids.add(digits(barcode));
    for(const t of [...raw,...texts]){
      for(const m of t.matchAll(/(?:^|\b(?:gtin|barcode|upc|ean|jan)\s*:?\s*)(\d{8}|\d{12,14})(?=\s|$)/giu))
        ids.add(digits(m[1]));
    }
  }catch{return null}
  if(ids.size>1)return null;
  if(ids.size){
    const [id]=ids;
    if(visual.length&&digits(visual[0].barcode)!==id)return null;
    const known=officialPackage(id)??officialDrink(id.slice(1));
    const row=candidates.find(r=>digits(r.barcode)===id);
    if(!row&&!known)return null;
    if(raw.some(t=>candidates.some(c=>digits(c.barcode)!==id&&c.names.includes(clean(t))&&
      amounts(t).some(x=>atSize(c,x)))))return null;
    return known?forReference(known,'barcode'):identify(row,'barcode');
  }
  if(raw.some(t=>/\b(?:without|instead|excluding|imitation|clone|homemade|substitute|copycat|mixed with)\b|不使用|抜き/i.test(t)))return null;
  const markets=inMarket(raw.join(' '));
  if(markets.length>1)return null;
  const exact=new Map();
  if(visual.length){
    const item=visual[0];
    if(raw.some(t=>conflictsWithArt(item,t)))return null;
    const market=candidates.find(x=>x.barcode===item.barcode)?.market??'jp';
    if(markets.length&&markets[0]!==market)return null;
    exact.set(item.barcode,item);
  }
  for(const text of raw){
    const byCountry=regional(text);
    if(byCountry)exact.set(byCountry.url,byCountry);
    const sizes=amounts(text);
    const drink=namedDrink(text.replace(/(ココア|カフェラテ)味/g,'$1'));
    if(drink){
      const original=officialDrink(drink.barcode);
      if(original&&original.ml===drink.ml)exact.set(drink.barcode,forReference(original,'name'));
      continue;
    }
    if(sizes.length>1)continue;
    if(!sizes.length&&Number.isFinite(quantity)&&unit)sizes.push({size:quantity,unit});
    const key=clean(text);
    for(const row of candidates){
      if(markets.length&&markets[0]!==row.market)continue;
      const title=withoutMarket(key,row.market);
      const plain=row.market==='jp'?title.replace(/\b(chocolate) bar$/,'$1'):title;
      if(!row.names.includes(plain))continue;
      if(sizes.length?!atSize(row,sizes[0]):!signatures(row,values))continue;
      if(!row.official&&key===row.maker&&!sizes.length)continue;
      exact.set(row.barcode,identify(row,'name'));
    }
  }
  if(!texts.length)return exact.size===1?[...exact.values()][0]:null;
  const labels=texts.map(panelInfo).filter(p=>!p.ambiguous&&p.grams.length+p.ml.length===1)
    .map(p=>({unit:p.ml.length?'ml':'g',v:scale(p.values,100/(p.grams[0]??p.ml[0]))}))
    .filter(p=>!badPanel(p.v));
  const readings=texts.map(t=>({key:clean(t),sizes:amounts(t)}));
  const combined=readings.map(x=>x.key).join(' ');
  const observed=new Set(combined.split(' '));
  const found=[];
  for(const row of candidates){
    const measured=labels.some(p=>p.unit===row.unit&&signatures(row,p.v));
    if(labels.some(p=>p.unit===row.unit&&fields.filter(k=>Number.isFinite(p.v[k])).length>=3&&!signatures(row,p.v)))continue;
    let strongest=0;
    // Two complementary views may supply brand and complete title separately.
    // A package amount or a matching measured panel is still mandatory.
    const packageSize=readings.some(v=>v.sizes.some(x=>atSize(row,x)));
    if(!row.official&&readings.length===2&&phrase(combined,row.maker)&&
       (measured||packageSize)&&row.full.split(' ').length>=3&&
       row.full.split(' ').every(t=>observed.has(t)))strongest=2;
    for(const {key,sizes} of readings){
      const evidence=new Set(key.split(' ')),size=sizes.some(x=>atSize(row,x));
      for(const title of row.names){
        if(title===row.maker)continue;
        if(phrase(key,title)&&(measured||size||signatures(row,values,4)))strongest=Math.max(strongest,3);
        else if(measured){
          const tokens=[...new Set(title.split(' ').filter(t=>t.length>2))];
          const matched=tokens.filter(t=>evidence.has(t));
          if(tokens.length>=2&&matched.length>=2&&matched.length/tokens.length>=.75)strongest=Math.max(strongest,2);
        }
      }
    }
    if(strongest)found.push({row,score:strongest});
  }
  if(found.length>1)return null;
  if(found.length===1){
    const row=found[0].row;
    exact.set(row.barcode,identify(row,'photo'));
  }
  return exact.size===1?[...exact.values()][0]:null;
}

const guardedFields=['typed','manual','scanned','printed','confirmedKeys','upperBounds','traces','unquantified','calculated'];
const protectedField=(item,key)=>item.confirmed||guardedFields.some(field=>{
  const keys=item[field];
  return keys===true||(Array.isArray(keys)?keys.includes(key):keys&&typeof keys==='object'&&Object.hasOwn(keys,key));
});
const agrees=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;

// Preserve an explicit package volume if the model's quantity field
// mirrors the same number and the pack independently corroborates it.
// The legacy grams slot is a quantity mirror here, never a mass conversion.
function packVolume(item,panels){
  if(item.basisUnit||item.ml||!item.providerEstimate||item.confirmed||!Array.isArray(panels)||
     panels.length>6||guardedFields.some(field=>item[field]===true||item[field]?.length))return item;
  const note=String(item.note||'').normalize('NFKC');
  if(!/^(?:1|one|a)\s+(?:can|bottle|carton|pouch)\s*[(]?\s*\d+\s*ml\s*[)]?$/i.test(note))return item;
  const size=amounts(note)[0];
  if(!size||size.size!==item.grams||size.size>5000||item.servings!=null&&item.servings!==1)return item;
  // Read a vertical stroke as a possible 'l' only for agreement with an
  // explicitly named ml portion. An ambiguous or conflicting size abstains.
  const sizes=new Set();
  for(const raw of panels){
    if(typeof raw!=='string'||raw.length>6000)return item;
    const text=raw.normalize('NFKC').replace(/(\d)\s*m[|I](?=\s|$)/g,'$1ml');
    for(const x of amounts(text))if(x.unit==='ml')sizes.add(x.size);
  }
  if(sizes.size!==1||!sizes.has(size.size))return item;
  const {servings,...retained}=item;
  return {...retained,basisUnit:'ml',ml:size.size,checkProduct:true};
}

// Damaged right columns must not move a serving's salt into the 100 g
// column. Only infer sodium when both energy rows and all four macros
// independently support the first column. Never repair a missing decimal.
function columnSalt(item,panels){
  if(!item.providerEstimate||item.basisUnit==='ml'||protectedField(item,'na')||
     !Array.isArray(panels)||panels.length>6)return item;
  const tables=panels.filter(s=>typeof s==='string'&&/\b(?:per|pro|je)\s*100\s*(?:g|ml)\b/i.test(s));
  if(tables.length!==1||tables[0].length>6000)return item;
  const text=tables[0].normalize('NFKC').toLowerCase().replace(/(\d),(\d)/g,'$1.$2');
  if((text.match(/\bper\s*100\s*g\b/g)||[]).length!==1||/\bsodium\b|[<>≤≥]/.test(text))return item;
  const lines=text.split(/\n/).map(s=>s.trim()).filter(Boolean);
  const header=lines.findIndex(s=>/^(?:typical values|nutrition(?:al)? (?:values|information))\s+per\s*100\s*g\b/.test(s));
  if(header<0)return item;
  const rows=lines.slice(header+1,header+13);
  const rules=[
    ['kj',/^energy\s*\(kj\)\s+(\d+)(?=\s|$)/],
    ['kcal',/^energy\s*\(kcal\)\s+(\d+)(?=\s|$)/],
    ['fat',/^fat\s*\([g9]\)\s+(\d+(?:\.\d+)?)(?=\s|$)/],
    ['carbs',/^carbohydrates?\s*\([g9]\)\s+(\d+(?:\.\d+)?)(?=\s|$)/],
    ['protein',/^protein\s*\([g9]\)\s+(\d+(?:\.\d+)?)(?=\s|$)/]
  ];
  let last=-1,kj;
  for(const [key,pattern] of rules){
    const line=rows.findIndex(row=>pattern.test(row));
    if(line<=last||rows.filter(row=>pattern.test(row)).length!==1)return item;
    const value=+rows[line].match(pattern)[1];
    if(key==='kj')kj=value;
    else if(!agrees(value,item.values[key]))return item;
    last=line;
  }
  if(kj<10||Math.abs(kj-4.184*item.values.kcal)>Math.max(4,kj*.025))return item;
  const row=rows[last+1]||'';
  if(lines.filter(s=>/^sa?lt\b/.test(s)).length!==1)return item;
  const hit=row.match(/^(?:salt\s*\(g\)|sa?lt\))\s+([0-9]\.\d{1,3})(?:\s+([0-9]\.\d{1,3}|[ilt|]{1,3}))?$/);
  if(!hit)return item;
  if(hit[2]&&Number.isFinite(+hit[2])){
    const grams=lines[header].match(/\((\d+)\s*g\)/)?.[1];
    if(!grams||Math.abs(+hit[2]-+hit[1]*grams/100)>.011)return item;
  }
  const na=Math.round(+hit[1]*400000)/1000;
  if(!(na>0)||agrees(item.values.na,na))return item;
  return {...item,values:{...item.values,na},calculated:[...(item.calculated||[]),'na'],
    source:'AI estimate · sodium estimated from salt per 100 g on the pack',checkProduct:true};
}

// Numeric bounds are evidence of an interval, never an exact food value.
// Restrict automatic use to one panel whose printed basis and energy plus
// at least two other macros independently agree with the proposed item.
const qualifications=[
  ['sat',/^(?:(?:of which )?saturates|saturated fat|(?:davon )?gesattigte fettsauren|飽和脂肪酸)$/],
  ['fat',/^(?:(?:total )?fat|fett|grassi|gorduras totais|脂質)$/],
  ['protein',/^(?:proteins?|eiweiss|proteine|たんぱく質|タンパク質)$/],
  ['carbs',/^(?:carbohydrates?|kohlenhydrate|carboidrati|炭水化物)$/],
  ['sugar',/^(?:(?:of which )?sugars|(?:davon )?zucker|zuccheri|糖類)$/],
  ['na',/^(?:sodium|salz|salt|sel|sale|sal|sodio|natrium|食塩相当量|ナトリウム)$/],
  ['ca',/^(?:calcium|calcio|kalzium|kalcium|カルシウム)$/]
];
function tableLimits(lines){
  const keys=[];
  for(const line of lines){
    const hit=line.match(/^(.+?)\s*:?\s*(?:(?:<|≤|less than |moins de |weniger als |meno di )\s*\d+(?:\.\d+)?\s*m?g|\d+(?:\.\d+)?\s*m?g\s*未満)\s*$/);
    if(!hit)continue;
    const names=hit[1].split('/').map(s=>s.trim());
    const field=qualifications.find(([,re])=>names.every(s=>re.test(s)));
    if(field)keys.push(field[0]);
  }
  return keys;
}
function printedMinerals(item,panels){
  if(!item.providerEstimate||item.confirmed||!Array.isArray(panels)||panels.length>6)return item;
  const unit=item.basisUnit==='ml'?'ml':'g';
  const tables=panels.filter(t=>typeof t==='string'&&t.length<=6000).map(raw=>{
    const text=raw.normalize('NFKC').toLowerCase().replace(/ß/g,'ss')
      .replace(/[À-ž]/gu,s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
      .replace(/(\d),(\d)/g,'$1.$2');
    return {text,info:panelInfo(raw)};
  }).filter(({info})=>info.grams.length+info.ml.length||info.ambiguous);
  if(tables.length!==1)return item;
  const {text,info}=tables[0],basis=(unit==='ml'?info.ml:info.grams)[0];
  if(!(basis>0)||info.ambiguous||info.issues.length&&!info.column)return item;
  const values={...item.values},printed=scale(info.values,100/basis);
  const comparable=fields.filter(k=>Number.isFinite(printed[k])&&Number.isFinite(values[k]));
  if(comparable.length<3||!comparable.includes('kcal')||!comparable.every(k=>agrees(values[k],printed[k])))return item;
  const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  // The aligned-table parser has already checked the scale of each
  // retained pair. Unaligned columns never supply a mineral or bound.
  const bounds=info.column?[]:tableLimits(lines).filter(k=>!protectedField(item,k));
  for(const k of bounds)delete values[k];
  const scanned=[],calculated=[];
  const eu=/\b(?:typical values|of which|salz|sel|sale|fedt|heraf|zout|kohlenhydrate|carboidrati|acides gras|uk|eu)\b/.test(text);
  const jp=/食塩相当量/.test(text);
  const rows=[
    ['ca',/^(?:(?:calcium|calcio|kalzium|kalcium|カルシウム)(?:\s*\/\s*)?)+\s*:?\s*(?:\(mg\)\s*)?(\d+(?:\.\d{1,2})?)\s*mg(?:\s*\(?\s*\d+(?:\.\d+)?\s*%[^0-9]*)?$/],
    ['na',/^(?:sodium|sodio|natrium|ナトリウム)\s*:?\s*(\d+(?:\.\d{1,2})?)\s*mg(?:\s*\(?\s*\d+(?:\.\d+)?\s*%[^0-9]*)?$/],
    ['salt',/^(?:(?:salt|salz|sale|sel|zout|食塩相当量)(?:\s*\/\s*)?)+\s*:?\s*(0\.\d{1,3}|[1-9]\d?(?:\.\d{1,3})?)\s*g$/]
  ];
  const sodium=/\b(?:sodium|sodio|natrium)\b|ナトリウム/.test(text);
  for(const [kind,re] of rows){
    const key=kind==='salt'?'na':kind;
    if(bounds.includes(key)||protectedField(item,key)||!Number.isFinite(printed[key]))continue;
    let v;
    if(info.column){
      if(kind==='salt'||key==='na'&&!sodium&&!eu)continue;
      v=printed[key];
    }else{
      const matches=lines.map(row=>row.match(re)).filter(Boolean);
      if(matches.length!==1)continue;
      const n=+matches[0][1];
      if(kind==='salt'){
        if(sodium||eu===jp)continue;
        // The generic parser rounds salt-derived sodium to mg. Retain the
        // precision of the declared salt only when the two readings agree.
        const mg=n*1000/(jp?2.54:2.5);
        if(!agrees(Math.round(mg),info.values.na))continue;
        v=mg*100/basis;
      }else{
        if(!agrees(n,info.values[key]))continue;
        v=n*100/basis;
      }
    }
    if(v<0||v>(key==='ca'?2000:5000))continue;
    values[key]=v;
    scanned.push(key);
    if(kind==='salt'||key==='na'&&!sodium)calculated.push(key);
  }
  if((!scanned.length&&!bounds.length)||badPanel(values))return item;
  const add=(field,keys)=>[...new Set([...(Array.isArray(item[field])?item[field]:[]),...keys])];
  return {...item,values,checkProduct:true,
    ...(bounds.length?{upperBounds:add('upperBounds',bounds)}:{}),
    ...(scanned.length?{scanned:add('scanned',scanned)}:{}),
    ...(calculated.length?{calculated:add('calculated',calculated)}:{}),
    source:['Package estimate',scanned.length&&'minerals read from label',calculated.length&&'sodium from salt',bounds.length&&'upper limits excluded'].filter(Boolean).join(' · ')};
}

// An English translation of a European package can exactly match a
// different market's listing. A shared formula is not a shared GTIN.
function sharedFormula(record,description){
  if(record.matchKind!=='name'||inMarket(description).length)return;
  const row=european.get(digits(record.barcode));
  if(!row)return;
  const family=s=>normal(s.replace(/\d+(?:[.,]\d+)?\s*%/g,' ').replace(/\bflavou?r\b/gi,' ')
    .replace(row[3]==='ml'?/\bmilkshake\b/gi:/^$/,' '));
  const alternatives=arlaFoods.filter(([code,name,size,unit,,,country])=>
    code!==row[0]&&country!==row[6]&&size===row[2]&&unit===row[3]&&family(name)===family(row[1]));
  if(!alternatives.length)return;
  return [row,...alternatives].map(x=>europeanValues(x[4]));
}
function uncertainPack(item,profiles,quantity){
  const values={...item.values};
  // A frequent unit error is copying per-100 sodium into a whole-pack
  // total. Rectify only if every candidate corroborates all four printed
  // macros and salt, and the unscaled number is exactly the suspect amount.
  const na=profiles[0].na;
  const corrected=na>0&&!protectedField(item,'na')&&!agrees(na,values.na)&&
    agrees(values.na*quantity/100,na)&&profiles.every(v=>agrees(v.na,na)&&fields.every(k=>agrees(values[k],v[k])));
  if(corrected)values.na=na;
  return {...item,values,checkProduct:true,
    ...(corrected?{calculated:[...(item.calculated||[]),'na']}:{}),
    source:'Estimate · several markets match'+(corrected?' · sodium from matching salt declarations':'')};
}

// A remote catalogue can corroborate a measured product, never establish
// a portion. Do not send meal text, model output or photographs to the lookup.
export async function applyPackage(item,{description='',panels=[],images=[],lookup,signal}={}){
  if(!item||item.match||item.code||item.noAutoMatch||item.published||item.basisUnit==='serving'||!item.values||signal?.aborted)return item;
  item=packVolume(item,panels);
  const unit=item.basisUnit==='ml'?'ml':'g',quantity=unit==='ml'?item.ml:item.grams;
  const checked=printedMinerals(item,panels);
  if(checked!==item&&checked.upperBounds?.length)return checked;
  item=columnSalt(checked,panels);
  const record=matchPackage({name:item.name,description,panels,images,values:item.values,barcode:item.barcode,unit,quantity});
  if(!record)return item;
  if(record.matchKind==='artwork'&&item.name&&
    /\b(?:dairy[ -]?free|vegan|plant[ -]?based|sugar[ -]?free|substitute|imitation)\b|乳製品不使用|植物性/iu.test(item.name))return item;
  if(record.packageUnit!==unit)return item;
  const official=record.official;
  if(official&&item.providerEstimate&&(panels.length||images.length)){
    const profiles=sharedFormula(record,description);
    if(profiles)return uncertainPack(item,profiles,quantity);
    // The visible label can predate the publisher's current formulation.
    // Keep model readings as estimates, not declarations, on a conflict.
    const paired=panels.length>1||images.length>1;
    if((paired&&/^(?:Label or values provided|AI estimate · sodium)/.test(item.source||'')||
        item.source?.startsWith('Package estimate'))&&
       [...fields,'sat','sugar','na','ca'].some(k=>Number.isFinite(item.values[k])&&
         Number.isFinite(record.values[k])&&!agrees(item.values[k],record.values[k]))){
      return {...item,checkProduct:true,source:'Estimate · pack and catalogue differ · check the label'};
    }
    // A name inferred from photographs is not an independent identifier.
    // Keep an agreeing reference available without claiming an observed
    // code, a current recipe or exact readings of an unreadable panel.
    if(paired&&record.matchKind==='name'&&!description.trim()&&!item.scanned?.length&&
       !images.some(image=>visualPackage(image)?.barcode===record.barcode)){
      const same=fields.every(k=>agrees(item.values[k],record.values[k]));
      return {...item,checkProduct:true,
        estimated:Object.keys(item.values).filter(k=>!protectedField(item,k)),
        ...(same?{url:record.url}:{}),
        source:same?'Estimate · possible catalogue match · verify label':'Estimate · check package and amount'};
    }
  }
  let data=record;
  if(!official){
    if(!lookup||item.barcode||record.matchKind==='barcode')return item;
    try{data=await lookup(record.barcode,signal)}catch{return item}
    if(signal?.aborted||!data?.values||data.barcode!==record.barcode||(data.basisUnit??'g')!==unit)return item;
    const row=candidates.find(r=>r.barcode===record.barcode);
    if(!signatures(row,item.values,4)||!signatures(row,data.values,4))return item;
  }
  // A GTIN can survive a recipe change. An associated panel that disagrees
  // with a catalogue is a reason to check, never a reason to overwrite it.
  for(const text of [...panels,description]){
    const info=panelInfo(text);
    const basis=(unit==='ml'?info.ml:info.grams)[0];
    if(!basis||info.ambiguous||info.issues.length)continue;
    const panel=scale(info.values,100/basis);
    if(fields.filter(k=>Number.isFinite(panel[k])).length<3)continue;
    if(fields.some(k=>Math.abs(panel[k]-data.values[k])>Math.max(k==='kcal'?1:.2,data.values[k]*.02))){
      return {...item,checkProduct:true,noAutoMatch:true};
    }
  }
  const canReplace=official&&item.providerEstimate===true&&!item.confirmed&&
    !['typed','manual','scanned','printed','confirmedKeys'].some(k=>item[k]===true);
  const comparing=fields.filter(k=>Number.isFinite(item.values[k])&&Number.isFinite(data.values[k]));
  if(comparing.length<2&&record.matchKind!=='barcode')return item;
  const single=canReplace&&record.packageSize===quantity&&comparing.length===4&&
    (item.servings===1||/\b(?:one|1|whole|full) (?:bar|pack|packet|pot|cup|bottle)\b/i.test(item.note||''));
  if(comparing.some(k=>{
    const margin=single&&k!=='kcal'?Math.max(1.2,200/quantity):k==='kcal'?9:1.2;
    return Math.abs(item.values[k]-data.values[k])>Math.max(margin,data.values[k]*.12);
  }))return item;
  const values={...item.values},keys=[];
  for(const [k,v] of Object.entries(data.values)){
    if(protectedField(item,k)||values[k]!=null&&!canReplace||!Number.isFinite(v)||v<0||!official&&v===0)continue;
    values[k]=v;keys.push(k);
  }
  if(!keys.length||badPanel(values))return item;
  const result={...item,values,source:[item.source,data.source].filter(Boolean).join(' · '),url:data.url,
    ...(record.barcode?{barcode:record.barcode}:{}),checkProduct:true};
  if(official){
    result.published=keys;
    if(item.providerEstimate){
      result.estimated=Object.keys(values).filter(k=>!keys.includes(k)&&!protectedField(item,k));
    }
  }
  else result.estimated=[...new Set([...(item.estimated||[]),...keys])];
  return result;
}

// Strict local route for an explicit product and one weighed amount. No
// count-to-mass conversion and no automatic community catalogue servings.
export function weighedPackage(text){
  if(typeof text!=='string'||text.length>240)return;
  const sizes=amounts(text);
  if(sizes.length!==1)return;
  const [{size,unit}]=sizes;
  if(!(size>=.01&&size<=20000)||/[+\-–—]\s*\d|\d\s*[×x]|(?:[0-9]|\s)\/[0-9]/.test(text))return;
  const record=matchPackage({name:text});
  if(!record?.official||record.packageUnit!==unit||record.packageSize&&size!==record.packageSize)return;
  return {name:record.name,values:record.values,grams:size,...(unit==='ml'?{basisUnit:'ml',ml:size}:{}),
    ...(record.barcode?{barcode:record.barcode}:{}),published:Object.keys(record.values),
    source:record.source,url:record.url,checkProduct:true,note:'Check package and amount'};
}
