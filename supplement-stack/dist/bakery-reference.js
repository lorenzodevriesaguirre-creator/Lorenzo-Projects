// USDA FNDDS 2021–23 survey estimates and five-digit SR Legacy records.
// Each row is [source code, full phrases, preparation note]. The caller must
// preserve stronger evidence (labels, regional records and menu identity).
export const bakeryRows = [
  ['2710488','black tea|hot black tea|brewed black tea|unsweetened black tea|plain black tea|紅茶|無糖紅茶|温かい紅茶|tè nero|te nero','Brewed black tea, no added milk or sugar. Check the infusion.'],
  ['2710489','decaf black tea|brewed decaffeinated black tea','Decaffeinated black tea, brewed without additions.'],
  ['2710490','plain green tea|hot green tea|brewed green tea|unsweetened green tea|tè verde|te verde','Brewed green tea, without additions.'],
  ['2710492','hot oolong tea|brewed oolong tea|unsweetened oolong tea','Brewed oolong tea, without additions.'],
  ['2710517','unsweetened iced black tea|iced black tea without sugar|無糖アイスティー','Unsweetened iced black tea. Excludes any uneaten ice.'],
  ['2705472','hot chocolate|hot cocoa','Prepared cocoa drink. Milk and mix unspecified.'],
  ['2705473','hot chocolate with whole milk|hot cocoa with whole milk|hot chocolate with 2% milk|hot cocoa with 2% milk','Prepared cocoa, pooled whole or 2% milk profile.'],
  ['2705474','hot chocolate with skim milk|hot cocoa with skim milk|hot chocolate with 1% milk|hot cocoa with 1% milk','Prepared cocoa, pooled skim or 1% milk profile.'],
  ['2705476','hot chocolate with whipped cream|hot cocoa with whipped cream','Prepared drink including whipped cream.'],
  ['2705483','hot chocolate mix made with water|hot cocoa mix made with water','Finished drink made from mix and water.'],
  ['2705484','hot chocolate mix made with whole milk|hot chocolate mix made with 2% milk','Finished drink from mix, pooled whole or 2% milk.'],
  ['2705485','hot chocolate mix made with skim milk|hot chocolate mix made with 1% milk','Finished drink from mix, pooled skim or 1% milk.'],
  ['2705488','reduced sugar hot chocolate mix made with water','Reduced-sugar mix prepared with water.'],
  ['2710375','brewed coffee|black coffee|black brewed coffee','Brewed coffee only.'],
  ['2710452','decaf brewed coffee|decaf black coffee','Decaffeinated brewed coffee only.'],
  ['2710466','coffee with sugar|black coffee with sugar|coffee sweetened with sugar','Sugar included at the US survey proportion. Amount unspecified.'],
  ['2710467','decaf coffee with sugar|decaf black coffee with sugar','Decaf. Sugar included at the US survey proportion.'],
  ['2710460','pre-lightened coffee sweetened with sugar','Pre-lightened and pre-sweetened. Lightener unspecified.'],
  ['2710386','cafe latte|café latte|coffee latte|plain cafe latte','Prepared dairy coffee latte.'],
  ['2710387','skim milk latte|nonfat coffee latte','Prepared nonfat dairy latte.'],
  ['2710431','iced coffee latte|iced latte','Iced dairy latte.'],
  ['2710472','cappuccino|plain cappuccino','Prepared dairy cappuccino.'],
  ['2707591','plain bread|bread','Plain bread. Flour unspecified, US survey reference.'],
  ['2707592','plain toast|toasted bread','Bread weighed after toasting. Flour unspecified.'],
  ['2707598','white bread|plain white bread','Untoasted white bread.'],
  ['2707599','white toast|toasted white bread','White bread weighed after toasting.'],
  ['2707600','homemade white bread|bakery white bread','Untoasted home or bakery white loaf.'],
  ['2707709','whole wheat bread|whole-wheat bread','Untoasted whole wheat bread.'],
  ['2707710','whole wheat toast|toasted whole wheat bread','Whole wheat bread weighed after toasting.'],
  ['2707755','rye bread','Untoasted rye bread.'],
  ['2707646','sourdough bread','Untoasted sourdough bread.'],
  ['2707647','sourdough toast|toasted sourdough bread','Sourdough weighed after toasting.'],
  ['2707684','plain bagel','Plain bagel without spread.'],
  ['2707678','croissant|plain croissant','Unfilled croissant.'],
  ['18239','butter croissant','Butter croissant.'],
  ['2707679','cheese croissant','Cheese croissant.'],
  ['2707680','chocolate croissant','Chocolate croissant.'],
  ['2708059','plain danish pastry','Plain or spice Danish profile.'],
  ['2708060','fruit danish pastry|fruit danish','Fruit-filled Danish.'],
  ['2708061','cheese danish pastry|cheese danish','Cheese-filled Danish.'],
  ['2707832','chocolate chip muffin','Muffin with chocolate chips.'],
  ['2707833','chocolate muffin','Chocolate muffin.'],
  ['18274','commercially prepared blueberry muffin|blueberry muffin|blueberry muffins|muffin ai mirtilli|ブルーベリーマフィン','Commercial blueberry muffin estimate. Check whether homemade or low fat.'],
  ['2707868','unfrosted chocolate cake|chocolate cake without icing','Chocolate cake, no icing.'],
  ['2707866','bakery chocolate cake with chocolate icing','Bakery chocolate cake including chocolate icing.'],
  ['2707903','brownie|brownies','Brownie. Icing unspecified.'],
  ['2707904','unfrosted brownie|brownie without icing','Brownie without icing.'],
  ['2707905','iced brownie|frosted brownie','Brownie with icing or filling.'],
  ['2707909','chocolate chip cookie|chocolate chip cookies','Chocolate chip cookie.'],
  ['2707910','homemade chocolate chip cookie|bakery chocolate chip cookie','Home or bakery chocolate chip cookie.'],
  ['2708063','plain cake donut|plain cake doughnut','Plain cake doughnut.'],
  ['2708074','jelly donut|jelly doughnut','Jelly-filled doughnut.'],
  ['2705801','grilled cheese sandwich','Grilled cheese. Bread and cheese unspecified.'],
  ['2705797','cheddar sandwich on white bread|cheddar cheese sandwich on white bread','Cheddar on white bread, not grilled.'],
  ['2705804','grilled cheddar sandwich on white bread|grilled cheddar cheese sandwich on white bread','Grilled cheddar on white bread.'],
  ['2706964','ham sandwich on white bread','Ham on white bread.'],
  ['2706965','ham and cheese sandwich on white bread','Ham and cheese on white bread.'],
  ['2706966','ham sandwich on wheat bread','Ham on wheat bread.'],
  ['2706967','ham and cheese sandwich on wheat bread','Ham and cheese on wheat bread.'],
  ['2706981','turkey sandwich on white bread','Turkey on white bread.'],
  ['2706982','turkey and cheese sandwich on white bread','Turkey and cheese on white bread.'],
  ['2707034','tuna salad sandwich on white bread','Tuna salad on white bread.'],
  ['2707280','egg salad sandwich on white bread','Egg salad on white bread.'],
  ['2707550','peanut butter sandwich on white bread','Regular peanut butter on white bread.'],
  ['2707555','peanut butter and jelly sandwich on white bread','Regular peanut butter and jelly on white bread.']
];
const terms=new Map();
for(const [code,names,note] of bakeryRows)for(const phrase of names.split('|')){
  if(terms.has(phrase))throw Error('Duplicate bakery identity');
  terms.set(phrase,{code,note});
}
const normalize=s=>s.normalize('NFKC').trim().replace(/[ \t]+/g,' ').toLowerCase();
const us=market=>market===''||market==='US';
const validMass=g=>Number.isFinite(g)&&g>=.01&&g<=20000;
export function weighedBakery(name,grams,market=''){
  if(!us(market)||!validMass(grams)||typeof name!=='string'||name.length>140)return;
  const row=terms.get(normalize(name));
  // A few grams of unspecified tea may refer to dry leaf, not an infusion.
  if(row&&['2710488','2710489','2710490','2710492','2710517'].includes(row.code)&&grams<35)return;
  if(row)return {...row,name,grams};
}

// All component weights are separate and additive. No total-to-ingredient
// subtraction, milk volume conversions, unspecified servings or omitted extras.
const additions=new Map([
  ['milk','2705384'],['whole milk','2705385'],['2% milk','2705386'],
  ['1% milk','2705387'],['skim milk','2705388'],['sugar','19335'],
  ['white sugar','19335'],['granulated sugar','19335']
]);
export function weighedCoffeeParts(text,market=''){
  if(!us(market)||typeof text!=='string'||text.length>180||!/^[a-zA-Z0-9%+. \t]+$/.test(text))return;
  const parts=normalize(text).split(/ *\+ *| (?:with|and) /);
  if(parts.length<2||parts.length>3)return;
  const out=[],seen=new Set();
  for(const part of parts){
    const p=/^(\d+(?:\.\d{1,2})?) *(g|oz) (.+)$/.exec(part);
    if(!p)return;
    const name=p[3],grams=+p[1]*(p[2]==='oz'?28.349523125:1);
    if(!validMass(grams))return;
    if(!out.length){
      const base=weighedBakery(name==='coffee'?'brewed coffee':name,grams,market);
      if(!base||!['2710375','2710452'].includes(base.code))return;
      out.push({...base,name});continue;
    }
    const code=additions.get(name);
    if(!code)return;
    const kind=code==='19335'?'sugar':'milk';
    if(seen.has(kind))return;
    seen.add(kind);
    out.push({name,grams,code,note:kind==='sugar'?'Granulated sugar.':
      name==='milk'?'Dairy milk, fat unspecified.':'US dairy milk reference.'});
  }
  return out;
}
