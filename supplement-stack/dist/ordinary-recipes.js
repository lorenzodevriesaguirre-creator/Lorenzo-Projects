// Unweighed, generic dishes only. The caller decides whether offline fallback
// is appropriate. Weights are recipe inputs, not the weight after cooking.
// See tools/ordinary-recipes.md for portions, conversions and substitutions.
import {exactFood} from './composition.js?v=21u';

const recipes={
  tomato:{
    title:'Cheese and tomato omelette', eggs:1,
    link:'https://aichiken-eiyoushikai.or.jp/トマトのチーズオムレツ/',
    parts:[['01123','Egg',50],['11529','Tomato',100],['01026','Mozzarella',15],
      ['01211','Whole milk',5.16],['04582','Canola oil',6]],
    detail:n=>n*100+' g tomato, '+n*15+' g mozzarella, '+n*5+' ml milk and '+n*6+' g oil'
  },
  cheese:{
    title:'Cheese omelette', eggs:2,
    link:'https://www.meg-snow.com/recipe/detail/10666.html',
    parts:[['01123','Egg',100],['01009','Cheddar',16],['01001','Salted butter',10]],
    detail:n=>n*8+' g cheddar and '+n*5+' g butter'
  },
  salad:{
    title:'Caprese salad',
    link:'https://www.fresenius-kabi.com/content/dam/fresenius-kabi/it/documents/mrc/ricettario_regionale_Campania.pdf.coredownload.inline.pdf#page=5',
    parts:[['11529','Tomato',100],['01026','Mozzarella',100],['04053','Olive oil',10]],
    detail:()=> '100 g tomato, 100 g mozzarella and 10 g olive oil'
  }
};
const aliases=new Map();
function add(key,phrases){for(const p of phrases)aliases.set(p,key)}
for(const term of ['omelet','omelette']){
  for(const filling of ['cheese and tomato','tomato and cheese','cheese and tomatoes','tomatoes and cheese','tomato cheese','cheese tomato']){
    add('tomato',[filling+' '+term,term+' with '+filling]);
  }
  add('cheese',['cheese '+term,term+' with cheese','cheddar '+term,'cheddar cheese '+term,term+' with cheddar']);
}
for(const filling of ['pomodoro e formaggio','formaggio e pomodoro','pomodori e formaggio','formaggio e pomodori']){
  add('tomato',['omelette con '+filling,'omelette al '+filling,'omelette '+filling]);
}
add('tomato',['omelette al formaggio e al pomodoro','omelette al pomodoro e al formaggio',
  'トマトとチーズのオムレツ','チーズとトマトのオムレツ','トマトのチーズオムレツ',
  'トマトチーズオムレツ','チーズトマトオムレツ','トマトとチーズ入りオムレツ','トマト入りチーズオムレツ']);
add('cheese',['omelette al formaggio','omelette con formaggio','チーズオムレツ','チーズのオムレツ','チーズ入りオムレツ']);
add('salad',['caprese salad','insalata caprese','insalata alla caprese','tomato mozzarella caprese salad',
  'カプレーゼ','カプレーゼサラダ','トマトとモッツァレラのカプレーゼ']);

const counts={one:1,two:2,three:3,four:4,un:1,due:2,tre:3,quattro:4,'一':1,'二':2,'三':3,'四':4};
function parse(text){
  if(typeof text!=='string'||!text||text.length>160)return;
  let s=text.normalize('NFKC').trim().toLowerCase().replace(/[.。]$/u,'').trim()
    .replace(/\s+/gu,' ').replace(/\s*&\s*/g,' and ')
    .replace(/^(?:i (?:had|ate) |ho mangiato )/,'')
    .replace(/^(?:an? |un['’] ?|una )/,'')
    .replace(/(?:を)?(?:食べた|食べました)$/u,'').trim()
    .replace(/^omelette (?:di|da) (1|2|3|4|un|due|tre|quattro) (uovo|uova) con (.+)$/u,'omelette con $3 con $1 $2');
  // Extract exactly one egg qualifier. A bare count, percentage, fractional
  // share, named vendor or any other modifier must fail whole-string lookup.
  const before=/^(?:([1-4]|one|two|three|four)[ ‑-]eggs? |(?:卵|玉子|たまご)([1-4一二三四])個(?:の|で)?\s*)/u;
  const after=/(?: (?:made )?with ([1-4]|one|two|three|four) eggs?| (?:con |da |di )?([1-4]|un|due|tre|quattro) (?:uovo|uova)| \(([1-4]|one|two|three|four) eggs?\)|\s*\((?:卵|玉子|たまご)([1-4一二三四])個\)|\s+(?:卵|玉子|たまご)([1-4一二三四])個)$/u;
  const qualifier=s.match(before)||s.match(after);
  if(qualifier)s=s.replace(qualifier[0],'').trim();
  const recipe=recipes[aliases.get(s)];
  if(!recipe||qualifier&&!recipe.eggs)return;
  const num=qualifier?.slice(1).find(Boolean);
  return [recipe,num?counts[num]||Number(num):recipe.eggs];
}

export async function ordinaryRecipe(text){
  const spec=parse(text);
  if(!spec)return;
  const [recipe,n]=spec;
  const ratio=n?n/recipe.eggs:1;
  const items=[];
  for(const [code,name,g] of recipe.parts){
    const entry=await exactFood(code,true);
    if(entry?.code!==code||!Number.isFinite(entry.values?.kcal))return;
    const grams=Math.round(g*ratio*100)/100;
    const item={...entry,name,grams,values:{...entry.values},estimated:Object.keys(entry.values),
      note:recipe.eggs?'Recipe estimate · before cooking':'Recipe estimate'};
    if(code==='01211')item.ml=5*n;
    // Seasoning has no quantity. Count sodium intrinsic to the ingredients.
    if(!items.length)item.partial=[...new Set([...(entry.partial||[]),'na'])];
    items.push(item);
  }
  const eggs=n?n+' egg'+(n===1?'':'s')+' ('+50*n+' g), ':'';
  const limit=n?'Includes all cooking fat. Added salt excluded.':'Bread, herbs and added salt excluded.';
  const question='Recipe estimate with '+eggs+recipe.detail(n)+'. '+limit+' Does this match your portion?';
  return {name:recipe.title,items,review:{local:true,estimated:true,searched:false,
    assumption:'',question,links:[new URL(recipe.link).href]}};
}
