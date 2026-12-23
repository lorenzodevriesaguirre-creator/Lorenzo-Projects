// Public menu indexes only. A link establishes the publisher and locality,
// never item availability, ingredients, weight, or nutrition. Menu editions
// change. Prefer the live index when a publisher rotates its PDFs.
// Exclude ALL directory hits from unseen-venue evaluation. Exposure is
// tracked at publisher level, including other outlets of the same brand.
const markets = {
  IT:'Italy|Italia', JP:'Japan|日本', PH:'Philippines|The Philippines|Pilipinas',
  AT:'Austria|Österreich', AU:'Australia', DE:'Germany|Deutschland', ES:'Spain|España',
  FR:'France', GB:'UK|U.K.|United Kingdom|England|Great Britain', GR:'Greece|Ελλάδα',
  HU:'Hungary|Magyarország', IE:'Ireland', MX:'Mexico', NZ:'New Zealand',
  PT:'Portugal', US:'United States|USA|U.S.A.|United States of America', ZA:'South Africa',
  CA:'Canada', SG:'Singapore'
};
const rows = [];
const split = text => text ? text.split('|') : [];
// First spelling is the display form. Require the branch where the city
// alone cannot distinguish the outlet, even if its siblings are unlisted.
function site(market, areas, names, branches, url, locationURL = url,
              {requireBranch = false, edition, previouslyEvaluated = true} = {}) {
  const [area, ...areaAliases] = split(areas);
  const [branch = '', ...branchAliases] = split(branches);
  const [brand, ...other] = split(names);
  const name = branch ? brand + ', ' + branch : brand;
  rows.push(Object.freeze({
    name, area, market, branch, url, locationURL, requireBranch,
    aliases: Object.freeze(branch ? [brand, ...other] : other),
    areaAliases: Object.freeze(areaAliases), branchAliases: Object.freeze(branchAliases),
    ...(edition ? {edition} : {}), knownVenue: true, previouslyEvaluated
  }));
}
const specific = {requireBranch:true};
const additional = {previouslyEvaluated:false};

// Italy. Pizzeria Salvo now routes Naples and San Giorgio a Cremano to
// separate operators. The Naples menu belongs to Salvatore Salvo only.
site('IT','Naples|Napoli','Da Salvatore Salvo|Pizzeria Salvatore Salvo|Pizzeria Salvo|Salvatore Salvo',
  'Riviera di Chiaia|Chiaia','https://www.dasalvatoresalvo.it/menu/index.html','https://www.pizzeriasalvo.it/');
site('IT','Rome|Roma','Sapore di Roma','Fonte Meravigliosa|EUR',
  'https://saporediroma.it/menu/','https://saporediroma.it/');
site('IT','Rome|Roma','Trattoria Re di Roma','Via Tuscolana',
  'https://www.trattoriarediroma.it/wp-content/uploads/2026/09/Menu-ita-2026-9.pdf',
  'https://www.trattoriarediroma.it/',additional);
site('IT','Rome|Roma','Trattoria Vecchia Roma','Esquilino|Via Ferruccio',
  'https://www.trattoriavecchiaroma.it/_files/ugd/b67910_956ad0acfa30454d8bc0e62d406cf8ea.pdf',
  'https://www.trattoriavecchiaroma.it/',additional);
site('IT','Bologna','Osteria il Cannone|Il Cannone','Via Andrea Costa',
  'https://www.osteriailcannone.it/menu/','https://www.osteriailcannone.it/',additional);
site('IT','Bologna','Scacco alla Pasta Fresca','',
  'https://www.scaccoallapastafresca.it/docs/menu.pdf','https://www.scaccoallapastafresca.it/');
site('IT','Milan|Milano','Antica Trattoria della Pesa|Trattoria della Pesa','',
  'https://www.anticatrattoriadellapesa.com/menu');
site('IT','Florence|Firenze','Trattoria Alfredo','',
  'https://www.trattoriaalfredofirenze.it/menu/');
site('IT','Florence|Firenze','Trattoria 4 Leoni|4 Leoni|Trattoria Quattro Leoni','',
  'https://www.4leoni.it/cucina-tipica-toscana-menu-trattoria-4-leoni/','https://www.4leoni.it/contatti/');

// Japan. Each BROZERS' branch page hosts a grand menu with category links.
const tokyo = 'Tokyo|東京|東京都', kyoto = 'Kyoto|京都|京都市', osaka = 'Osaka|大阪|大阪市';
for (const [branch, page] of [
  ['Ningyocho|Ningyocho Honten|人形町|人形町本店','ningyocho'],
  ['Nihonbashi Takashimaya|Nihonbashi|日本橋高島屋店|日本橋高島屋|日本橋髙島屋店','nihonbashi'],
  ['Shintomicho|新富町店|新富町','shintomi'],
  ['Ochanomizu|御茶の水店|御茶の水','ochanomizu']
]) site('JP',tokyo,'BROZERS’|ブラザーズ',branch,
  'https://brozers.co.jp/restaurant/'+page+'.html',undefined,specific);
for (const [city, branch, page, pdf] of [
  [tokyo,'Roppongi|六本木店|六本木','roppongi','roppongi'],
  [tokyo,'Roppongi Terrace|六本木テラス店|六本木テラス','roppongiterrace','roppongiterrace'],
  [kyoto,'Shijo Omiya|Shijo-Omiya|京都店|四条大宮','kyoto','kyoto'],
  [kyoto,'Gion|祇園店|祇園','kyotogion','gion']
]) site('JP',city,'Burger Revolution '+city.split('|')[0]+'|Burger Revolution|バーガーレボリューション',branch,
  'https://www.burgerrevo.com/pdf/menu_'+pdf+'.pdf','https://www.burgerrevo.com/shop/br-'+page+'.html',specific);
site('JP',osaka,'Yukari|ゆかり|お好み焼ゆかり|Okonomiyaki Yukari',
  'Spa World Food Park|Spa World|Spaworld|Spaworld Food Park|スパワールド|スパワールドフードパーク',
  'https://www.spaworld.co.jp/wp-spa/wp-content/uploads/2026/08/20260801foodpark_menu.pdf',
  'https://www.spaworld.co.jp/event/yukari-fc/',{...specific,edition:'Food Park · August 2026'});
site('JP',osaka,'味乃家|Ajinoya|Ajinoya 味乃家','本店|Honten|Main shop|Namba Honten|なんば本店',
  'https://hcs.heteml.net/okonomiyaki/common/menu_book/pdf/menu_forJa_ver20250726.pdf',
  'https://hcs.heteml.net/okonomiyaki/top/company/',{...specific,edition:'Main shop · July 2025'});
site('JP',kyoto,'西櫻亭|西桜亭|Seiohtei','京都店|京都伊勢丹店|京都 伊勢丹店|JR京都伊勢丹|Isetan|JR Isetan',
  'https://nichioh.jp/seiohtei/kyoto/menu/','https://nichioh.jp/seiohtei/kyoto/home-menu/');
site('JP','Higashihiroshima|Higashi Hiroshima|東広島|東広島市','札幌スープカリー荒谷商店|荒谷商店|Aratani Shoten|Aratani Shouten',
  '西条|Saijo','https://www.curry-aratanishouten.com/menu.html','https://www.curry-aratanishouten.com/access.html');
site('JP','Sapporo|札幌|札幌市','寳龍|宝龍|Horyu|Houryu','総本店|Sohonten|Susukino main shop|Main store',
  'https://www.houryu.co.jp/menu/','https://www.houryu.co.jp/store-introduction/',specific);
site('JP','Yokohama|横浜|横浜市','The Wharf House|Wharf House|ワーフハウス',
  'Yamashita Koen|Yamashita Park|山下公園','https://wharfhouse-yokohama.zetton.co.jp/');

// Philippines. Shared publisher pages list several locations. A shared
// menu is never evidence that every outlet serves the same selections.
const bgc = 'Taguig|Taguig City|BGC|Bonifacio Global City|BGC Taguig';
const makati = 'Makati|Makati City';
const alabang = 'Muntinlupa|Muntinlupa City|Alabang|Alabang Muntinlupa';
const pasig = 'Pasig|Pasig City', pasay = 'Pasay|Pasay City';
for (const [city, branch] of [
  [bgc,'Central Square BGC|Central Square|Central Square Bonifacio Global City'],
  [alabang,'Festival Mall|Festival Mall Alabang'],
  [pasay,'NAIA Terminal 3|NAIA T3|Terminal 3'],
  [makati,'Three Central Mall|Three Central|3 Central|Salcedo Village|Valero'],
  ['Quezon City|QC','Trinoma'],
  [pasay,'Two Ecom Center|Two Ecom|Two E-com Center']
]) site('PH',city,'LA Chicks|L.A. Chicks',branch,'https://lachicks.com.ph/',undefined,
  {requireBranch:city===pasay,edition:'Shared menu'});
for (const [city, branch] of [
  [makati,'Greenbelt 5|Greenbelt Five|GB5'],
  [bgc,'One Bonifacio High Street|One Bonifacio High Street Mall'],
  [pasig,'Capitol Commons']
]) site('PH',city,'Sentro 1771',branch,'https://www.sentro1771.com/menu/','https://www.sentro1771.com/',{edition:'Shared menu'});
for (const [city, branch] of [
  ['Dumaguete|Dumaguete City|Dumaguete Negros Oriental',''],
  [pasig,'Arcovia'],
  [alabang,'Westgate Center|Westgate']
]) site('PH',city,'Buglas Isla Cafe|Buglas Isla',branch,'https://www.buglasislacafe.ph/menus',undefined,
  {edition:branch?'NCR menu':'Dumaguete menu'});
site('PH','Parañaque|Parañaque City|Metro Manila','Kiapo','Okada Manila|Okada',
  'https://cdn-storage.okadamanila.com/wp-content/uploads/2026/03/30143258/Kiapo-Menu-032326.pdf',
  'https://okadamanila.com/dine/kiapo',{edition:'March 2026'});
site('PH','Subic|Subic Zambales|Subic Bay','Sunset Restaurant','Whiterock Beach Hotel|Whiterock Beach Hotel and Waterpark|Whiterock',
  'https://whiterock.com.ph/sunset-restaurant-menu.pdf','https://whiterock.com.ph/dining.html',specific);

// Other publisher menus and branch indexes.
site('AT','Vienna|Wien','Café Demel|Demel','','https://www.demel.com/en/pages/cafe');
site('AT','Vienna|Wien','Figlmüller|Figlmueller','Bäckerstraße|Baeckerstrasse',
  'https://www.figlmueller.at/baeckerstrasse/speisekarte/',undefined,specific);
site('AU','Melbourne|Melbourne VIC|Melbourne Victoria','Café Andiamo|Café Andiamo on Degraves','Degraves|Degraves Street|Degraves St',
  'https://cafeandiamoondegraves.com.au/menu.html','https://cafeandiamoondegraves.com.au/');
site('AU','Melbourne|Melbourne VIC|Melbourne Victoria','Melbourne Public','South Wharf',
  'https://melbournepublic.com.au/eat-drink/');
site('AU','Sydney|Sydney NSW','The Carrington|Carrington','Surry Hills',
  'https://thecarringtonsydney.com/menu/','https://thecarringtonsydney.com/');
site('AU','Sydney|Sydney NSW','Forrester’s','Surry Hills',
  'https://forresters.com.au/menus/','https://forresters.com.au/contact/');
site('DE','Berlin','looms|looms Restaurant','','https://looms-berlin.de/pdf/looms_Restaurant_Karte.pdf','https://www.looms-berlin.de/');
site('ES','Madrid','Williamsburg','Sanchinarro','https://williamsburg.es/carta-williamsburg/',
  'https://williamsburg.es/hamburgueseria-sanchinarro-williamsburg/',specific);
site('FR','Paris','Le Café du Commerce|Café du Commerce','','https://www.lecafeducommerce.com/la-carte/');
site('FR','Lyon','Le Bouchon des Carnivores|Bouchon des Carnivores','',
  'https://bouchondescarnivoresrestaurant.fr/wp-content/uploads/cartecarnivore_oct2025.pdf',
  'https://bouchondescarnivoresrestaurant.fr/',{edition:'October 2025'});
site('FR','Orléans','Les Fils à Maman','','https://lesfilsamaman.com/restaurants/orleans/');
site('GB','Brighton','Sawadee Thai|Sawadee Thai Restaurant','','https://www.sawadeebrighton.co.uk/menu/');
site('GB','London','St. JOHN|Saint John','Smithfield|26 St John Street',
  'https://stjohnrestaurant.com/restaurants/smithfield/',undefined,{...specific,edition:'Daily menus'});
site('GB','London','The Gorilla Café|Gorilla Café','Huddle Hammersmith|Hammersmith|Huddle',
  'https://hammersmithcampus.com/wp-content/uploads/The-Gorilla-Cafe_Food-Menu_May-2024.pdf',
  'https://hammersmithcampus.com/our-buildings/huddle/',{edition:'May 2024'});
site('GB','London','Jerk Valley of London|Jerk Valley','The Duke of Edinburgh|Duke of Edinburgh',
  'https://dukeofedinburghpub.com/food-menu/',undefined,specific);
site('GB','London','Beigel Bake|Brick Lane Beigel Bake','Brick Lane',
  'https://www.beigelbake.co.uk/collections/full-menu','https://www.beigelbake.co.uk/');
site('GB','London','Honest Burgers','Meard Street|Meard St|Soho|Meard Street Soho|Meard St Soho',
  'https://honestburgers.co.uk/locations/soho/',undefined,specific);
site('GR','Athens|Athina|Αθήνα','Tylixto','',
  'https://www.tylixto.gr/wp-content/uploads/2026/06/MENU-ATHINA-2026.pdf','https://www.tylixto.gr/',{edition:'Athens · 2026'});
site('GR','Kalamaki Zakynthos|Zakynthos|Zante','Parthenon Restaurant','Kalamaki',
  'https://parthenonrestaurant.gr/wp-content/uploads/parthenon-menu.pdf','https://parthenonrestaurant.gr/');
site('HU','Budapest','Paprika Vendéglő|Paprika Restaurant','','https://www.paprikavendeglo.hu/en/menu/','https://paprikavendeglo.hu/en/');
site('IE','Dublin','The Celt','','https://thecelt.ie/menu/');
site('MX','Puebla|Puebla City|Puebla de Zaragoza','Restauro','','https://restauro.mx/menu/','https://restauro.mx/contacto/');
site('NZ','Auckland','Broadway Diner','Newmarket','https://broadwaydiner.co.nz/');
site('NZ','Hamilton|Hamilton Waikato','Café Fresca','Hamilton Lake',
  'https://www.cafefresca.co.nz/menus-cafe-fresca-hamilton-1','https://www.cafefresca.co.nz/cafe-hamilton');
site('PT','Lisbon|Lisboa','Baixamar','','https://www.baixamar.pt/ementa/','https://www.baixamar.pt/');
site('PT','Lisbon|Lisboa','Salsa & Coentros|Salsa e Coentros','',
  'https://restaurantesalsaecoentros.pt/data/documents/Ementa-Restaurante-Salsa-Coentros.pdf','https://restaurantesalsaecoentros.pt/menu/');
site('US','San Diego|San Diego CA|San Diego California','The Fish Market|Fish Market','San Diego Bayfront|Bayfront|750 N Harbor Dr',
  'https://www.thefishmarket.com/menu-san-diego/','https://www.thefishmarket.com/location/san-diego/');
site('US','Austin|Austin TX|Austin Texas','Franklin Barbecue|Franklin BBQ','','https://franklinbbq.com/menu/','https://franklinbbq.com/');
site('ZA','Cape Town|Cape Town Western Cape','Brad’s Grill','','https://bradsgrillcapetown.co.za/wp-content/uploads/2026/12/Brads-Menu-Dec-2026.pdf',
  'https://bradsgrillcapetown.co.za/',{edition:'December 2026'});

// Additional previously evaluated publishers. Use branch indexes when the
// menus change by day, by season or by service (bar, lunch, dinner).
site('IT','Genoa|Genova','Trattoria della Raibetta|Raibetta','',
  'https://www.trattoriadellaraibetta.it/');
site('IT','Palermo','Trattoria Don Ciccio|Don Ciccio|Da Don Ciccio','',
  'https://www.dadonciccio.it/menu/');
site('IT','Turin|Torino','Ristorante Del Cambio|Del Cambio','Piazza Carignano',
  'https://delcambio.it/settori/ristorante-del-cambio/');
site('IT','Venice|Venezia','Ristorante La Caravella|La Caravella|Caravella','',
  'https://www.restaurantlacaravella.com/it/il-menu-del-ristorante-la-caravella-1.html',
  'https://www.restaurantlacaravella.com/');
site('IT','Verona','Trattoria Reale','','https://www.trattoriarealeverona.it/menu.html',
  'https://www.trattoriarealeverona.it/contatti.html');
site('JP','Hiroshima|広島|広島市','みっちゃんいせや|Mitchan Iseya','紙屋町本店|紙屋町|Kamiyacho|Kamiyacho Honten',
  'https://www.mitchan-iseya.jp/',undefined,specific);
site('JP','Kagoshima|鹿児島|鹿児島市','とんかつ開花亭|開花亭|Kaikatei|Tonkatsu Kaikatei','谷山本店|谷山|Taniyama|Taniyama Honten',
  'https://www.tonkatu-kaikatei.jp/menu/dinner','https://www.tonkatu-kaikatei.jp/find_shop',
  {...specific,edition:'Dinner'});
site('JP','Kobe|神戸|神戸市','鉄板焼 但馬|鉄板焼但馬|但馬|Teppanyaki Tajima|Tajima','神戸ポートピアホテル|Kobe Portopia Hotel',
  'https://www.portopia.co.jp/restaurant/detail/tajima/menu/','https://www.portopia.co.jp/restaurant/detail/tajima/');
site('JP','Naha|那覇|那覇市','うるかそば|Uruka Soba|沖縄そば専門店 うるかそば','',
  'https://www.uruka-soba.com/');
site('PH','Baguio|Baguio City','Ozark Diner|Ozark','','https://ozarkbaguiocity.com/dining/');
site('PH','Boracay|Boracay Island','Eden Bar & Restaurant|Eden Restaurant and Bar|Eden','Boracay Haven Resort',
  'https://boracayhaven-resort.com/wp-content/uploads/sites/2/2026/07/Eden-Menu-2026-reduced.pdf',
  'https://boracayhaven-resort.com/restaurant/',{...specific,edition:'2026'});
site('PH','Dauis|Dauis Bohol','The Kapre RestoBar|Kapre RestoBar|The Kapre','',
  'https://kapre.com.ph/menu/');
site('PH','Davao City|Davao','Pool Aquarius Bar|Pool Aquarius','Waterfront Insular Hotel Davao|Waterfront Insular Davao',
  'https://www.waterfronthotels.com.ph/wp-content/uploads/2024/07/Pool-Aquarius-Menu-Waterfront-Insular-Hotel-Davao-4.pdf',
  'https://www.waterfronthotels.com.ph/waterfront-insular-hotel-davao/wihd-dining-fb/pool-aquarius/');
site('PH','Iloilo City|Iloilo','RAAC’s Grill','Villa Arevalo|Arevalo',
  'https://raacs.ph/menu/','https://raacs.ph/branches/',specific);
site('AU','Adelaide|Adelaide SA','The Astor Hotel|Astor Hotel|The Astor','Pulteney Street',
  'https://theastor.com.au/_menus/astor-main-menu.pdf','https://theastor.com.au/dining/');
site('CA','Edmonton|Edmonton Alberta|Edmonton AB','The Mill Craft Bar + Kitchen|The Mill Craft Bar and Kitchen|The Mill',
  'Calgary Trail|Calgary Trail NW','https://themillcbk.ca/menu/edmonton/','https://themillcbk.ca/location/edmonton/');
site('FR','Saint-Malo|St-Malo','Grain Noir|Crêperie Grain Noir','','https://creperiegrainnoir.fr/fr/page/la-carte');
site('GB','Bristol|Clifton Bristol','Racks Bar & Kitchen|Racks','Clifton',
  'https://www.racks-bristol.co.uk/menus/','https://www.racks-bristol.co.uk/');
site('GB','Edinburgh','Brunswick Book Club','Leith Walk',
  'https://brunswickbookclub.co.uk/menus/food-menu/','https://brunswickbookclub.co.uk/');
site('PT','Porto','Lado B Café|Lado B','Coliseu|do Coliseu',
  'https://ladobcafe.pt/wp-content/uploads/2026/08/MenuLadoB_2026.pdf','https://ladobcafe.pt/coliseu/',
  {...specific,edition:'2026'});
site('SG','Singapore','Indus Folk','Marina Bay Link Mall',
  'https://indusfolk.com/signature-bowls/','https://indusfolk.com/',{edition:'Signature bowls'});
site('US','Honolulu|Honolulu HI|Honolulu Hawaii','Duke’s Waikiki','',
  'https://www.dukeswaikiki.com/menus/','https://www.dukeswaikiki.com/');
site('US','San Antonio|San Antonio TX|San Antonio Texas','Soluna Mexican Restaurant|Soluna','',
  'https://www.solunasa.com/menu');
site('ZA','Durban','Kebabish','Florida Road|Florida Rd',
  'https://kebabish.co.za/menu/','https://kebabish.co.za/kebabish-branches-durban/durban-florida-road/',specific);

// Previously evaluated publishers, now development data. Keep the whole
// business ineligible for blind tests, including other outlets and menus.
site('IT','Roma|Rome','La Gattabuia','Trastevere|Via del Porto 1',
  'https://lagattabuia.it/en/a-la-carte-menu/');
site('IT','Roma|Rome','I Vascellari|Vascellari','Via dei Vascellari 21|Trastevere',
  'https://www.ivascellari.it/');
site('IT','Firenze|Florence','Trattoria Da Bibe|Da Bibe|Trattoria Bibe','',
  'https://www.trattoriabibe.com/menu.php');
site('IT','Firenze|Florence','Trattoria da Burde|Da Burde|Trattoria Burde','Via Pistoiese 154|Peretola',
  'https://landing.vinodaburde.eu/',undefined,{edition:'Seasonal sample menu'});
site('JP','京都|京都市|Kyoto','スマート珈琲店|スマート珈琲|Smart Coffee','三条|Sanjo',
  'https://www.smartcoffee.jp/menu','https://www.smartcoffee.jp/',{edition:'Café menu'});
site('JP','京都|京都市|京都市中京区|Kyoto','キッチンゴン|Kitchen Gon','六角本店|Rokkaku Honten',
  'https://kitchen-gon.co.jp/food-menu.html','https://kitchen-gon.co.jp/',specific);
site('JP','京都|京都市|Kyoto','グリルにんじん|Grill Ninjin','一乗寺|Ichijoji',
  'https://www.grill-ninjin.com/menu/index.html','https://www.grill-ninjin.com/');
site('JP','大阪|大阪市|大阪市中央区|Osaka','たこ焼道楽 わなか|たこ焼道楽わなか|わなか|Wanaka|Takoyaki Doraku Wanaka',
  '千日前本店|Sennichimae Honten|Sennichimae Main Store',
  'https://takoyaki-wanaka.com/02_menu02.html','https://takoyaki-wanaka.com/',
  {...specific,edition:'Shared menu · options vary by outlet'});
// The publisher highlights real offerings on the main page. The page
// headed “Menu” contains demo listings and is unsuitable as evidence.
site('PH','Manila|City of Manila','Ilustrado Restaurant|Ilustrado','Intramuros|Cabildo Street',
  'https://ilustradorestaurant.ph/',undefined,{edition:'Menu highlights'});
site('PH','Manila|City of Manila','Café Adriatico','Malate|Remedios Circle',
  'https://ljcrestaurant.com/restaurants/cafe-adriatico/',undefined,
  {...specific,edition:'Shared menu · options vary by outlet'});
// The public hub links the current food, drinks and children's menus.
// Its large PDF transfer exceeded the direct check deadline twice.
site('GB','Whitby|Whitby North Yorkshire','Hadley’s Fish & Chip Restaurant|Hadley’s','11 Bridge Street',
  'https://www.hadleysfishandchips.co.uk/',undefined,{edition:'Menu index'});
site('US','New Orleans|New Orleans LA|New Orleans Louisiana','Parkway Bakery and Tavern','538 Hagan Avenue',
  'https://parkwaypoorboys.com/new-orleans-parkway-bakery-and-tavern-food-menu','https://parkwaypoorboys.com/');
site('DE','München|Muenchen|Munich','Görreshof|Goerreshof','Görresstraße 38|Goerresstrasse 38',
  'https://cdn.prod.website-files.com/5f8028131523531923743194/6aebc2f2ec35dc429adff104_Speisekarte-Goerreshof-05.11.2026.pdf',
  'https://www.goerreshof.de/speisekarte-bayerisches-wirtshaus',{edition:'5 November 2026'});
site('NZ','Wellington','The Botanist','Lyall Bay|219 Onepu Road',
  'https://thebotanistlyallbay.co.nz/menus','https://thebotanistlyallbay.co.nz/',specific);
site('MX','Ciudad de México|CDMX|Mexico City','Restaurante Nicos|Nicos','Clavería|Av. Cuitláhuac 3102|3102 Cuitláhuac',
  'https://www.nicos.mx/pedidos-en-linea','https://www.nicos.mx/',
  {...specific,edition:'Seasonal pickup menu'});
// Link to the complete à la carte index. Product and checkout URLs must
// never become the menu for a restaurant.
site('SG','Singapore','Guan Hoe Soon Restaurant|Guan Hoe Soon','Joo Chiat|200 Joo Chiat Road',
  'https://order.guanhoesoon.com/','https://guanhoesoon.com/',{edition:'À la carte · collection and delivery'});

// Added after the first public smoke test. No order or nutrition values.
site('IT','Bologna|Bologna Italia','Trattoria Da Vito','Via Mario Musolesi 9|Via Musolesi 9',
  'https://trattoriadavito.com/menu');
site('JP','東京|東京都|神田神保町|神保町|Tokyo|Jinbocho|Jimbocho','エチオピア|カリーライス専門店 エチオピア|Ethiopia Curry','本店|神保町本店|Honten',
  'https://www.ethiopia-curry.com/',undefined,{...specific,edition:'Shared curry menu'});

// Previously evaluated public food menus. The Sapporo publisher labels
// this menu for its flagship only. Keep other outlets out of that match.
site('IT','Trieste','Trattoria al Moro','Via del Destriero 1|Piazza dei Foraggi',
  'https://trattoriaalmorotrieste.eu/il-nostro-menu/');
site('IT','Napoli|Naples','Bella Napoli Centro','Via Carminiello ai Mannesi 19|Forcella',
  'https://www.bellanapolicentro.it/');
site('JP','長崎市|長崎|Nagasaki','向日葵亭|洋食屋 向日葵亭|洋食屋向日葵亭','京泊',
  'https://www.himawaritei.jp/turkishrice/');
site('JP','札幌市|札幌|Sapporo','スープカレー GARAKU|スープカレーGARAKU|GARAKU|ガラク','札幌本店',
  'https://www.s-garaku.com/menu.php',undefined,specific);
site('JP','広島市|広島|Hiroshima','かき傳|かきでん','光町|広島市東区光町',
  'https://www.kakiden-setouchiryouri.com/menu.html');
site('PH','Argao|Argao Cebu','Mangroves Cafe & Restaurant|Mangroves Cafe & Resto|Mangroves Cafe','',
  'https://mangrovescafeandresto.com/menu/');
site('IE','Dublin|Dublin 2','Doolally','47–51 Richmond St S|47–51 Richmond Street South',
  'https://doolally.ie/menus');
site('US','San Francisco|San Francisco CA|San Francisco California','Taqueria El Buen Sabor','699 Valencia St|Mission District',
  'https://www.taqueriaelbuensabor.com/menu-taqueria-san-francisco-elbuens');
site('ZA','Cape Town','Kronendal 1713','Hout Bay|140 Hout Bay Main Rd',
  'https://kronendal1713.co.za/menu/');
site('NZ','Auckland','Chutneys Cafe','Grey Lynn',
  'https://www.chutneys.co.nz/cafe');

export const directory = Object.freeze(rows);

// Fold Latin diacritics without erasing Japanese dakuten. Avoid fuzzy,
// substring and dish-based selection, especially with nearby branches.
const key = s => s.normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/gu,'').normalize('NFC').replace(/ß/g,'ss')
  .replace(/[’'‘ʻ.]/gu,'').replace(/&/gu,' and ')
  .replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const keys = list => [...new Set(list.map(key))].sort((a,b)=>b.length-a.length);
const countries = new Map(Object.entries(markets).map(([code,names])=>[code,keys([code,...split(names)])]));
const index = directory.map(record => ({
  record, names:keys([record.name,...record.aliases]),
  cities:keys([record.area,...record.areaAliases]),
  branches:record.branch ? keys([record.branch,...record.branchAliases]) : [],
  countries:countries.get(record.market)
}));
const japanese = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
function after(text, prefix) {
  if (!text.startsWith(prefix)) return;
  if (text.length === prefix.length || text[prefix.length] === ' ' ||
      japanese.test(text[prefix.length])) {
    return text.slice(prefix.length).trim();
  }
}
const city = 1, branch = 2;
function location(text, entry) {
  let flags = 0;
  const {cities, branches, countries, record} = entry;
  const allowed = [[branches,branch],[cities,city],[countries,0]];
  if (record.market === 'PH' &&
      ['Taguig','Muntinlupa','Makati','Pasig','Pasay','Quezon City','Parañaque'].includes(record.area)) {
    allowed.push([['metro manila'],0]);
  }
  while (text) {
    let next, length = 0, flag = 0;
    for (const [options, kind] of allowed) for (const word of options) {
      if (word.length <= length) break;
      const tail = after(text, word);
      if (tail !== undefined) {
        next = tail;
        length = word.length;
        flag = kind;
      }
    }
    if (next === undefined) return;
    text = next;
    flags |= flag;
  }
  return flags;
}

function matches(entry, venue, area, market) {
  if (market && !entry.countries.includes(market)) return false;
  const areaFlags = location(area, entry);
  if (areaFlags === undefined) return false;
  for (const name of entry.names) {
    const suffix = after(venue, name);
    if (suffix === undefined) continue;
    const tail = suffix.replace(/^(?:at|on|in|en|a|em|im) /u,'');
    const flags = location(tail, entry);
    if (flags === undefined) continue;
    // A qualified display name identifies the outlet on its own.
    const qualified = entry.record.branch && name === key(entry.record.name);
    if (qualified || ((flags | areaFlags) & (entry.record.requireBranch ? branch : branch | city))) return true;
  }
  return false;
}

// Input may include a dish, which cannot resolve a missing or conflicting
// location. Unfamiliar names go through the ordinary search path instead.
export function lookupVenue(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const {venue, area = '', market = ''} = input;
  if ([venue,area,market].some(s => typeof s !== 'string' || s.length > 144 ||
      /[\p{C}@<>:/\\#?!]/u.test(s) || (s.trim() && !key(s)))) return;
  const nameKey = key(venue), areaKey = key(area), marketKey = key(market);
  if (!nameKey) return;
  let found;
  for (const candidate of index) {
    if (!matches(candidate,nameKey,areaKey,marketKey)) continue;
    if (found) return;
    found = candidate.record;
  }
  return found;
}
