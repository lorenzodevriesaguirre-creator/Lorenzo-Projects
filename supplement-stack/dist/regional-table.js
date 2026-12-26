// CREA Centro di ricerca Alimenti e Nutrizione · December 2019, category 19
// https://www.crea.gov.it/alimenti-e-nutrizione · https://www.alimentinutrizione.it
// https://www.alimentinutrizione.it/presentazione-dati
// Per 100 g edible preparation. Available carbohydrate in monosaccharide
// equivalents excludes fibre. Keep it partial. No inferred US totals, no
// RE → RAE or food folate → DFE conversion. Suppress traces, missing values,
// inconsistent serving columns and suspect mineral units. Explicit 0 survives.
const dishes=[
["PC0001","Pizza Napoletana Margherita STG",{"water":48.5,"kcal":235,"protein":10.7,"fat":9.3,"cholesterol":17,"sugar":0.9,"fiber":2.7,"na":664,"potassium":133,"ca":163,"mg":22,"p":152,"fe":1.2,"cu":0.11,"zn":1.5,"se":15,"b1":0.14,"b2":0.05,"b3":0.88,"b6":0.19,"c":5,"retinol":139,"e":1.44,"carbs":27.4}],
["PC0002","Cannoli siciliani",{"water":32.7,"kcal":325,"protein":7.2,"fat":14.6,"cholesterol":27,"sugar":26.1,"fiber":2.1,"na":118,"potassium":94,"ca":123,"mg":24,"p":107,"cu":0.08,"zn":0.7,"se":9,"b1":0.07,"b2":0.15,"b3":0.03,"retinol":186,"e":0.81,"carbs":42.7}],
["PC0003","Brasato al Barolo",{"kcal":108,"protein":13.8,"fat":5.6,"cholesterol":28.5,"sugar":0.2,"fiber":0.6,"na":505,"potassium":355,"ca":27,"mg":26,"p":135,"fe":1.9,"cu":0.1,"zn":2.8,"se":12,"carbs":0.3}],
["PC0004","Baccalà alla vicentina",{"water":28.1,"kcal":520,"protein":21.5,"fat":47.9,"cholesterol":80,"sugar":0.2,"fiber":0.7,"na":289,"potassium":118,"ca":204,"mg":35,"p":153,"fe":0.7,"cu":0.1,"zn":1.2,"se":36,"carbs":0.3}],
["PC0005","Castagnaccio",{"water":43.4,"kcal":234,"protein":3.4,"fat":6.8,"cholesterol":2,"sugar":16.2,"fiber":5.8,"na":275,"potassium":585,"ca":74,"mg":46,"p":112,"fe":1.5,"cu":0.41,"zn":1.1,"se":5,"carbs":39.3}],
["PC0006","Sugo di pomodoro",{"water":85.9,"kcal":74,"protein":1.3,"fat":5.7,"cholesterol":0,"sugar":3.6,"fiber":1.8,"na":694,"potassium":461,"ca":41,"mg":23,"p":45,"fe":0.6,"cu":0.13,"zn":0.17,"b1":0.17,"b2":0.03,"b3":0.8,"c":12,"e":3.14,"carbs":3.6}],
["PC0007","Ragù alla bolognese",{"water":66.7,"kcal":196,"protein":12.0,"fat":15.4,"cholesterol":44,"sugar":1.9,"fiber":0.9,"na":390,"potassium":511,"ca":18,"mg":20,"p":151,"fe":1.2,"cu":0.08,"zn":2.62,"b1":0.13,"b2":0.16,"b3":2.9,"c":5,"e":1.1,"carbs":1.9}],
["PC0008","Pesto alla genovese",{"water":61.3,"kcal":250,"protein":11.0,"fat":21.8,"cholesterol":21,"sugar":1.8,"fiber":1.3,"na":416,"potassium":321,"ca":368,"mg":70,"p":330,"fe":1.4,"cu":0.54,"zn":2.45,"b1":0.07,"b2":0.16,"b3":0.59,"c":8,"retinol":272,"e":3.16,"carbs":1.8}],
["PC0009","Risotto alla parmigiana",{"water":62.2,"kcal":181,"protein":4.1,"fat":7.5,"cholesterol":26,"sugar":0.3,"fiber":0.7,"na":564,"potassium":111,"ca":89,"mg":18,"p":96,"fe":0.2,"cu":0.11,"zn":0.76,"b1":0.03,"b2":0.03,"b3":0.27,"retinol":85,"e":0.2,"carbs":25.4}],
["PC0010","Pasta e fagioli",{"water":75.0,"kcal":116,"protein":4.9,"fat":5.1,"cholesterol":34,"sugar":1.8,"fiber":2.3,"na":564,"potassium":111,"ca":29,"mg":18,"p":91,"fe":1.1,"cu":0.11,"zn":0.68,"b1":0.09,"b2":0.05,"b3":1.09,"c":1,"e":0.26,"carbs":12.2}],
["PC0011","Frittata",{"water":68.1,"kcal":185,"protein":16.1,"fat":13.4,"cholesterol":393,"sugar":0,"fiber":0,"na":329,"potassium":149,"ca":163,"mg":18,"p":284,"fe":1.6,"cu":0.14,"zn":1.63,"se":7.18,"b1":0.1,"b2":0.35,"b3":0.11,"c":0,"e":1.42,"carbs":0}],
["PC0012","Spezzatino di vitellone al vino rosso",{"water":66.8,"kcal":161,"protein":18.1,"fat":8.6,"cholesterol":59,"sugar":1.5,"fiber":0.2,"na":419,"potassium":317,"ca":17,"mg":22,"p":217,"fe":2.5,"cu":0.11,"zn":5.83,"b1":0.12,"b2":0.14,"b3":2.11,"c":0,"e":0.61,"carbs":3.0}],
["PC0013","Scaloppina di tacchino al limone",{"water":61.8,"kcal":170,"protein":20.5,"fat":4.9,"cholesterol":55,"sugar":0.6,"fiber":0.3,"na":234,"potassium":303,"ca":7,"mg":22,"p":223,"fe":0.6,"cu":0.06,"zn":0.87,"b1":0.1,"b2":0.08,"b3":3.19,"c":6,"e":0.27,"carbs":11.5}],
["PC0014","Trota al forno",{"water":61.6,"kcal":186,"protein":20.8,"fat":8.9,"cholesterol":57,"sugar":0.4,"fiber":0.3,"na":299,"potassium":391,"ca":41,"mg":21,"p":259,"fe":0.5,"cu":0.07,"zn":0.54,"b1":0.13,"b2":0.07,"b3":3.3,"c":2,"e":1.4,"carbs":5.8}],
["PC0015","Merluzzo in umido",{"water":80.8,"kcal":86,"protein":9.7,"fat":4.3,"cholesterol":28,"sugar":1.7,"fiber":0.9,"na":332,"potassium":321,"ca":16,"mg":15,"p":119,"fe":0.6,"cu":0.17,"zn":1.15,"b1":0.05,"b2":0.04,"b3":1.22,"c":5,"e":0.9,"carbs":1.7}],
["PC0016","Pasta al sugo di pomodoro",{"water":71.5,"kcal":113,"protein":3.3,"fat":2.6,"cholesterol":0,"sugar":2.2,"fiber":1.6,"na":282,"potassium":207,"ca":19,"mg":24,"p":37,"fe":0.7,"cu":0.11,"zn":0.37,"se":0,"b1":0.08,"b2":0.03,"b3":0.68,"c":5,"e":1.27,"carbs":19.5}],
["PC0017","Pasta al ragù alla bolognese",{"water":64.2,"kcal":168,"protein":8.4,"fat":8.0,"cholesterol":22,"sugar":1.6,"fiber":1.2,"na":198,"potassium":275,"ca":11,"mg":22,"p":92,"fe":1.0,"cu":0.09,"zn":1.57,"se":0,"b1":0.07,"b2":0.1,"b3":1.76,"c":3,"e":0.56,"carbs":16.0}],
["PC0018","Pasta al pesto alla genovese",{"water":61.6,"kcal":175,"protein":6.7,"fat":7.2,"cholesterol":7,"sugar":1.5,"fiber":1.5,"na":131,"potassium":123,"ca":118,"mg":38,"p":125,"fe":1.0,"cu":0.24,"zn":1.11,"se":0,"b1":0.03,"b2":0.08,"b3":0.6,"c":2,"retinol":118,"e":0.99,"carbs":21.4}],
["PC0019","Riso al sugo di pomodoro",{"water":77.6,"kcal":90,"protein":1.7,"fat":2.2,"cholesterol":0,"sugar":1.4,"fiber":0.8,"na":261,"potassium":191,"ca":22,"mg":14,"p":34,"fe":0.4,"cu":0.09,"zn":0.38,"se":2.5,"b1":0.08,"b2":0.02,"b3":0.55,"c":4,"e":1.2,"carbs":16.5}],
["PC0020","Riso al ragù alla bolognese",{"water":69.8,"kcal":145,"protein":6.7,"fat":7.4,"cholesterol":21,"sugar":1.0,"fiber":0.5,"na":185,"potassium":257,"ca":14,"mg":14,"p":86,"fe":0.7,"cu":0.07,"zn":1.5,"se":2.1,"b1":0.08,"b2":0.08,"b3":1.58,"c":3,"e":0.5,"carbs":13.6}],
["PC0021","Riso burro e Parmigiano reggiano",{"water":68.0,"kcal":144,"protein":3.4,"fat":5.2,"cholesterol":16,"sugar":0.1,"fiber":0.2,"na":29,"potassium":31,"ca":63,"mg":10,"p":57,"fe":0.2,"cu":0.09,"zn":0.64,"se":4.2,"b1":0.03,"b2":0.03,"b3":0.37,"c":0,"retinol":57,"e":0.14,"carbs":22.1}],
["PC0022","Gnocchi al sugo di pomodoro",{"water":72.8,"kcal":112,"protein":2.5,"fat":2.8,"sugar":2.2,"fiber":1.8,"na":427,"potassium":370,"ca":26,"mg":20,"p":70,"fe":0.6,"cu":0.09,"zn":0.23,"se":0,"b1":0.14,"b2":0.03,"b3":1.11,"c":6,"e":1.51,"carbs":19.4}],
["PC0023","Gnocchi al ragù alla bolognese",{"water":64.2,"kcal":175,"protein":8.4,"fat":9.0,"cholesterol":26,"sugar":1.5,"fiber":1.3,"na":302,"potassium":417,"ca":16,"mg":19,"p":127,"fe":0.9,"cu":0.07,"zn":1.64,"se":0,"b1":0.12,"b2":0.1,"b3":2.27,"c":3,"e":0.64,"carbs":15.4}],
["PC0024","Gnocchi al pesto alla genovese",{"water":61.0,"kcal":186,"protein":6.4,"fat":8.4,"cholesterol":8,"sugar":1.3,"fiber":1.6,"na":270,"potassium":299,"ca":148,"mg":37,"p":183,"fe":0.9,"cu":0.24,"zn":1.1,"se":0,"b1":0.1,"b2":0.08,"b3":1.09,"c":3,"retinol":118,"e":1.2,"carbs":21.7}],
["PC0025","Ravioli al burro e salvia",{"water":54.4,"kcal":238,"protein":6.5,"fat":12.9,"cholesterol":49,"sugar":1.4,"fiber":1.6,"c":0,"retinol":121,"e":0.34,"carbs":24.7}],
["PC0026","Ravioli al sugo di pomodoro",{"water":70.2,"kcal":135,"protein":4.8,"fat":5.1,"cholesterol":15,"sugar":2.3,"fiber":1.8,"na":490,"potassium":150,"ca":16,"mg":13,"p":40,"fe":0.8,"cu":0.1,"zn":0.6,"b1":0.05,"b2":0.04,"b3":0.94,"c":2,"carbs":17.6}],
["PC0027","Polenta al sugo di pomodoro",{"water":81.8,"kcal":73,"protein":1.0,"fat":1.5,"cholesterol":0,"sugar":1.1,"fiber":1.1,"na":245,"potassium":130,"ca":13,"mg":8,"p":18,"fe":0.2,"cu":0.04,"zn":0.07,"se":0,"b1":0.08,"b2":0.02,"b3":0.49,"c":3,"e":0.8,"carbs":14.2}],
["PC0028","Polenta al ragù alla bolognese",{"water":75.7,"kcal":114,"protein":4.6,"fat":5.3,"cholesterol":15,"sugar":0.8,"fiber":0.9,"na":193,"potassium":184,"ca":8,"mg":8,"p":57,"fe":0.5,"cu":0.03,"zn":0.91,"se":0,"b1":0.08,"b2":0.06,"b3":1.24,"c":2,"e":0.37,"carbs":12.4}],
["PC0029","Alici al forno",{"water":62.2,"kcal":172,"protein":18.2,"fat":8.0,"cholesterol":63,"sugar":2.1,"fiber":0.3,"na":580,"potassium":328,"ca":165,"mg":23,"p":214,"fe":3.2,"cu":1.03,"zn":4.34,"se":0,"b1":0.1,"b2":0.28,"b3":14.65,"c":5,"e":1.16,"carbs":7.1}],
["PC0030","Spigola al cartoccio",{"water":73.0,"kcal":126,"protein":16.2,"fat":6.4,"cholesterol":48,"sugar":0.9,"fiber":0.1,"na":325,"potassium":328,"ca":25,"mg":27,"p":201,"fe":4.0,"cu":0.66,"zn":1.97,"b1":0.11,"b2":0.16,"b3":0.2,"c":2,"e":1.05,"carbs":0.9}],
["PC0031","Sogliola al vino bianco",{"water":59.8,"kcal":188,"protein":19.0,"fat":10.1,"cholesterol":52,"sugar":0.3,"fiber":0.2,"na":476,"potassium":321,"ca":18,"mg":20,"p":208,"fe":0.7,"cu":0.21,"zn":1.57,"se":37.6,"b1":0.09,"b2":0.14,"b3":4.04,"c":0,"e":0.25,"carbs":5.6}],
["PC0032","Frittata prosciutto cotto e formaggio",{"water":64.2,"kcal":205,"protein":16.2,"fat":15.4,"cholesterol":262,"sugar":0.3,"fiber":0,"na":556,"potassium":108,"ca":274,"mg":17,"p":306,"fe":1.1,"cu":0.07,"zn":2.09,"se":4.5,"b1":0.09,"b2":0.32,"b3":0.35,"c":0,"e":0.5,"carbs":0.3}],
["PC0033","Pasta cacio e pepe",{"water":58.7,"kcal":167,"protein":6.9,"fat":3.8,"cholesterol":9,"sugar":1.4,"fiber":1.3,"na":185,"potassium":41,"ca":96,"mg":26,"p":89,"fe":0.8,"cu":0.09,"zn":0.79,"se":0.6,"b1":0.02,"b2":0.08,"b3":0.56,"c":0,"e":0.1,"carbs":27.4}],
["PC0034","Pasta burro e parmigiano",{"water":57.7,"kcal":184,"protein":6.0,"fat":6.1,"cholesterol":17,"sugar":1.2,"fiber":1.3,"na":32,"potassium":36,"ca":64,"mg":24,"p":64,"fe":0.8,"cu":0.13,"zn":0.66,"se":0.6,"b1":0.02,"b2":0.05,"b3":0.54,"c":0,"retinol":74,"e":0.16,"carbs":27.3}],
["PC0035","Pasta aglio, olio e peperoncino",{"water":56.8,"kcal":190,"protein":4.2,"fat":7.9,"cholesterol":0,"sugar":1.2,"fiber":1.4,"na":1,"potassium":41,"ca":6,"mg":22,"p":29,"fe":0.8,"cu":0.09,"zn":0.45,"b1":0.02,"b2":0.04,"b3":0.6,"c":7,"e":1.66,"carbs":26.5}],
["PC0036","Alici marinate",{"water":75.8,"kcal":120,"protein":14.2,"fat":6.4,"cholesterol":51,"sugar":1.4,"fiber":0.1,"na":280,"potassium":264,"ca":131,"mg":18,"p":167,"fe":2.5,"cu":0.84,"zn":3.52,"b1":0.06,"b2":0.22,"b3":11.8,"c":7,"e":0.9,"carbs":1.4}],
["PC0037","Pasta alla carbonara",{"water":51.4,"kcal":245,"protein":10.8,"fat":10.3,"cholesterol":95,"sugar":1,"fiber":1.2,"na":518,"potassium":176,"ca":87,"mg":16,"p":132,"fe":0.6,"cu":0.11,"zn":0.93,"mn":0.2,"b1":0.15,"b2":0.25,"b6":0.3,"carbs":28.4}],
["PC0038","Pasta alle vongole",{"water":62.6,"kcal":157,"protein":6.7,"fat":2.4,"cholesterol":34,"sugar":0.8,"fiber":1.3,"na":430,"potassium":142,"ca":44,"mg":34,"p":72,"fe":1.5,"cu":0.14,"zn":0.78,"mn":0.3,"b1":0.04,"b2":0.06,"b6":0.1,"carbs":28.3}],
["PC0039","Pasta alla amatriciana",{"water":55.5,"kcal":241,"protein":7.5,"fat":11,"cholesterol":14,"sugar":1.8,"fiber":2,"na":459,"potassium":193,"ca":83,"mg":16,"p":101,"fe":0.6,"cu":0.11,"zn":0.71,"mn":0.2,"b1":0.08,"b2":0.04,"b6":0.2,"carbs":28.7}],
["PC0040","Carciofi alla romana",{"water":82.4,"kcal":85,"protein":2.2,"fat":5.9,"cholesterol":0,"sugar":0.6,"fiber":8.1,"na":151,"potassium":299,"ca":28,"mg":22,"p":39,"fe":0.5,"cu":0.1,"zn":0.46,"mn":0.3,"b1":0,"b2":0.07,"b6":0.2,"carbs":1.8}],
["PC0041","Pomodori al riso",{"water":78.8,"kcal":93,"protein":2.0,"fat":2.8,"cholesterol":0,"sugar":0.9,"fiber":2.8,"na":250,"potassium":299,"ca":16,"mg":10,"p":42,"fe":0.3,"cu":0.05,"zn":0.21,"mn":0.2,"b1":0.06,"b2":0.01,"b6":0.1,"carbs":14.5}],
["PC0042","Parmigiana di melanzane",{"water":65.0,"kcal":242,"protein":7.0,"fat":21,"cholesterol":141,"sugar":4,"fiber":4.8,"na":679,"potassium":384,"ca":485,"mg":64,"p":1030,"fe":0.8,"cu":0.5,"zn":1.1,"mn":0.5,"b2":0.2,"carbs":4.0}],
["PC0043","Gateau di patate",{"water":68.1,"kcal":156,"protein":9.1,"fat":7.7,"cholesterol":31,"sugar":1.3,"fiber":3.4,"na":222,"potassium":333,"ca":172,"mg":20,"p":119,"fe":0.8,"cu":0.12,"zn":0.92,"mn":0.1,"carbs":11.6}],
["PC0044","Besciamella",{"water":74.0,"kcal":139,"protein":3.9,"fat":9.5,"cholesterol":40,"sugar":3.1,"fiber":0.9,"na":184,"potassium":179,"ca":89,"mg":8,"p":70,"fe":0.1,"cu":0.02,"zn":0.32,"mn":0,"b1":0.05,"b2":0.11,"b6":0.2,"carbs":9.5}],
["PC0045","Pan di Spagna",{"water":34.3,"kcal":275,"protein":10.1,"fat":5.1,"cholesterol":144,"sugar":31.2,"fiber":1.4,"na":79,"potassium":97,"ca":31,"mg":10,"p":99,"fe":1.1,"cu":0.09,"zn":0.64,"mn":0.1,"carbs":49.7}],
["PC0046","Pastiera",{"water":37.0,"kcal":295,"protein":7.2,"fat":11.0,"cholesterol":88,"sugar":26.7,"fiber":1.9,"na":100,"potassium":92,"ca":60,"mg":15,"p":90,"fe":0.6,"cu":0.09,"zn":0.5,"mn":0.2,"carbs":43.6}],
["PC0047","Torta di mele",{"water":41.8,"kcal":300,"protein":5.0,"fat":11.5,"cholesterol":96,"sugar":25.1,"fiber":1.6,"na":192,"potassium":107,"ca":22,"mg":8,"p":142,"fe":0.4,"cu":0.13,"zn":0.31,"mn":0.1,"carbs":46.3}],
["PC0048","Lasagna",{"water":63.9,"kcal":196,"protein":11.7,"fat":10.8,"sugar":1.2,"fiber":0.8,"carbs":13.4}],
["PC0049","Maionese, artigianale",{"water":24.1,"kcal":660,"protein":3.2,"fat":71.9,"cholesterol":92,"sugar":0.1,"fiber":0,"carbs":0.1}],
["PC0050","Pasta integrale al sugo di pomodoro",{"water":66.5,"kcal":132,"protein":4.6,"fat":3.2,"cholesterol":0,"sugar":0.9,"fiber":2.7,"na":319,"mg":41,"p":121,"fe":1.1,"zn":0.7,"carbs":21.3}],
["PC0051","Zucchine grigliate",{"water":81.7,"kcal":75,"protein":4.3,"fat":3.8,"cholesterol":0,"sugar":5.5,"fiber":1.6,"carbs":5.5}]
];
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/,\s+/g,' ').replace(/\s+/g,' ').trim();
const lookup=new Map(dishes.map(row=>[normal(row[1]),row]));
const source='CREA Centro di ricerca Alimenti e Nutrizione';
const origin='https://www.alimentinutrizione.it';
const prefix=/^(\d{1,4}(?:[.,]\d{1,2})?)\s*(g|grammi|kg)\s+(?:di\s+)?(.+)$/iu;
const suffix=/^(.+?)\s+(\d{1,4}(?:[.,]\d{1,2})?)\s*(g|grammi|kg)$/iu;

function recipeItem(raw){
 const line=raw.trim().replace(/[.]$/,'').trim();
 let [,num,unit,food]=prefix.exec(line)||[];
 if(!food)[,food,num,unit]=suffix.exec(line)||[];
 if(!food)return;
 const grams=Number(num.replace(',','.'))*(unit.toLowerCase()==='kg'?1000:1);
 if(!(grams>=1&&grams<=4000))return;
 const entry=lookup.get(normal(food));
 if(!entry)return;
 const [code,name,base]=entry;
 return {name,code:'crea'+code,values:{...base},grams,estimated:Object.keys(base),
   partial:['carbs'],noAutoMatch:true,source:source+' · '+code,url:origin+'/tabelle-nutrizionali/'+code,
   note:'CREA recipe estimate · available carbs, excluding fibre'};
}

// Explicit prepared weight only. A recipe portion cannot establish what
// a restaurant served. Every line must be independently recognisable.
export function regionalReview(description){
 if(typeof description!=='string'||description.length>600)return;
 const lines=description.normalize('NFKC').trim().replace(/^(?:ho mangiato|ho consumato|i ate)\s+/iu,'').split(/[;\n]/);
 if(!lines.length||lines.length>3)return;
 const items=lines.map(recipeItem);
 if(items.some(x=>!x))return;
 const title=items.map(x=>x.name).join(' + ');
 return {name:title.length<=84?title:items[0].name+' + '+(items.length-1)+' more',items,
   review:{local:true,searched:false,assumption:'Uses the cooked weight and a reference recipe. Ingredients and oil can vary.',
     question:'CREA recipe estimate. Carbs exclude fibre. Check the cooked weight and any extras.',
     links:[...new Set(items.map(x=>x.url)),'https://www.crea.gov.it/alimenti-e-nutrizione',origin]}};
}
