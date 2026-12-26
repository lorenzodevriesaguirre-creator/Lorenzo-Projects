// Imported on demand by the matching and library flows. All bases are 100 g edible food.
// See world-sources.txt and tools/build-world.py for editions, units and missing values.
import data from './world-data.js?v=18';
import {ciqualFood,ciqualMatch,ciqualSearch} from './ciqual.js?v=18';
export {ciqualCount} from './ciqual.js?v=18';

const publishers = {
  jp: ['MEXT Japan 2023', 'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html'],
  uk: ['UK CoFID 2021', 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid'],
  ch: ['Swiss Food Composition 7.1', 'https://www.naehrwertdaten.ch/en/downloads/'],
};
export const worldStats = Object.freeze(Object.fromEntries(
  Object.entries(data).map(([region, {rows}]) => [region, Object.keys(rows).length])
));

// Each phrase identifies an entire preparation. Adding an ingredient or modifier
// invalidates an automatic match, even when a partial search result is available.
const vocabulary = `
jp01024 Japanese pancake mix powder|ホットケーキミックス粉|ホットケーキミックス粉末
jp01147 Karaage coating mix|から揚げ粉|唐揚げ粉|からあげ粉
jp01207 Rich shokupan|リッチ食パン|食パンリッチタイプ
jp01208 Japanese whole wheat bread|日本の全粒粉パン
jp01179 Raw wheat spring roll wrapper|春巻きの皮生|生の春巻きの皮
jp01079 Dry panko breadcrumbs|dry panko|dried panko breadcrumbs|乾燥パン粉|乾燥したパン粉
jp01093 Zengayu white rice porridge|全粥白米|白米の全粥|白米の全がゆ
jp01118 Sekihan|Japanese red bean rice sekihan|赤飯|お赤飯
jp02047 Japanese sweet potato tempura with skin|皮付きさつまいもの天ぷら|さつまいもの天ぷら皮付き
jp02063 Raw Japanese potato with skin|皮付きじゃがいも生|生じゃがいも皮付き
jp02064 Microwaved Japanese potato with skin|皮付きじゃがいもレンジ加熱|じゃがいも皮付き電子レンジ調理
jp02017 Peeled raw Japanese potato|皮なしじゃがいも生|皮をむいた生じゃがいも
jp04002 Boiled whole azuki beans|boiled whole adzuki beans|ゆであずき無糖|ゆで小豆無糖|小豆ゆで無糖
jp04072 Boiled whole mung beans|ゆで緑豆|緑豆ゆで
jp04113 Kinu atsuage|silken atsuage|絹厚揚げ|絹生揚げ
jp04044 Steamed tofu chikuwa|蒸し豆腐ちくわ|豆腐ちくわ蒸し
jp06033 Boiled Japanese okra|ゆでオクラ|オクラゆで|茹でオクラ
jp06061 Raw Japanese cabbage|生キャベツ|キャベツ生|生のキャベツ
jp06062 Boiled Japanese cabbage|ゆでキャベツ|キャベツゆで|茹でキャベツ
jp06065 Raw Japanese cucumber|生きゅうり|きゅうり生|生のきゅうり
jp06094 Stir fried shishito peppers|ししとう炒め|ししとうの油炒め
jp06103 Peeled raw Japanese ginger|皮なし生しょうが|生しょうが皮なし
jp06135 Boiled peeled daikon|peeled boiled daikon radish|皮なし大根ゆで|ゆで大根皮なし
jp06153 Raw Japanese onion|生玉ねぎ|玉ねぎ生|生のたまねぎ
jp06183 Raw red Japanese cherry tomatoes|赤いミニトマト生|赤ミニトマト生|生の赤ミニトマト
jp06185 Japanese tomato juice with added salt|トマトジュース有塩|有塩トマトジュース|トマトジュース食塩添加
jp06340 Japanese tomato juice without added salt|無塩トマトジュース|食塩無添加トマトジュース|トマトジュース食塩無添加
jp06206 Stir fried bitter melon|stir fried goya|ゴーヤ炒め|ゴーヤの油炒め
jp06215 Boiled peeled Japanese carrot|ゆでにんじん皮なし|皮なし人参ゆで
jp06267 Raw Japanese spinach|生ほうれん草|ほうれん草生|生のほうれん草
jp06268 Boiled Japanese spinach|ほうれん草ゆで|茹でほうれん草
jp06269 Japanese frozen spinach|冷凍ほうれん草|ほうれん草冷凍
jp06372 Boiled frozen Japanese spinach|冷凍ほうれん草ゆで|ゆでた冷凍ほうれん草
jp06373 Stir fried frozen Japanese spinach|冷凍ほうれん草の油炒め|冷凍ほうれん草炒め
jp06287 Raw soybean sprouts|raw soya bean sprouts|生大豆もやし|大豆もやし生
jp06314 Raw Japanese leaf lettuce|生リーフレタス|リーフレタス生
jp07006 生のアボカド|生アボカド
jp08017 Boiled buna shimeji|boiled brown beech mushrooms|ゆでぶなしめじ|ぶなしめじゆで
jp10144 Raw farmed Atlantic salmon with skin|養殖アトランティックサーモン皮付き生|生アトランティックサーモン養殖皮付き
jp10438 Raw skinless farmed Atlantic salmon|養殖アトランティックサーモン皮なし生|生アトランティックサーモン養殖皮なし
jp10439 Boiled skinless farmed Atlantic salmon|養殖アトランティックサーモン皮なし水煮
jp10154 Raw Japanese chub mackerel|生まさば|真さば生
jp10156 Grilled Japanese chub mackerel|grilled masaba|焼き真さば|焼きマサバ|真さば焼き
jp10466 Steamed asari clams|steamed Manila clams|蒸しあさり|あさり蒸し
jp10472 Steamed madako octopus|蒸し真だこ|蒸しマダコ
jp11273 Grilled gyutan|grilled gyutan beef tongue|牛タン焼き|焼き牛タン
jp11101 Boiled Japanese beef tendon|ゆで牛すじ|牛すじゆで|茹で牛すじ
jp11104 Japanese roast beef|日本のローストビーフ
jp11175 Japanese boneless ham|ボンレスハム
jp11176 Japanese loin ham|Japanese rosu ham|国産ロースハム
jp11303 Boiled Japanese loin ham|ゆでロースハム|ロースハムゆで
jp11304 Grilled Japanese loin ham|焼きロースハム|ロースハム焼き
jp11306 Boiled Japanese pork wiener|ゆでポークウインナーソーセージ|ポークウインナーゆで
jp11307 Grilled Japanese pork wiener|焼きポークウインナーソーセージ|ポークウインナー焼き
jp11195 Japanese yakibuta|yakibuta|焼き豚|焼豚
jp12002 Raw Japanese quail egg|生うずら卵|うずら卵生
jp12004 Raw Japanese hen egg|生鶏卵|生卵全卵
jp12005 Boiled Japanese hen egg|ゆで鶏卵|ゆで卵全卵
jp12021 Japanese medamayaki fried egg|medamayaki|目玉焼
jp12010 Raw Japanese egg yolk|生卵黄|卵黄生|生の卵黄
jp12011 Boiled Japanese egg yolk|ゆで卵黄|ゆで卵の黄身|卵黄ゆで
jp12014 Raw Japanese egg white|生卵白|卵白生|生の卵白
jp12015 Boiled Japanese egg white|ゆで卵白|ゆで卵の白身|卵白ゆで
jp13003 Japanese regular milk|普通牛乳|国産普通牛乳
jp13025 Japanese plain unsweetened full fat yogurt|全脂無糖ヨーグルト|無糖全脂ヨーグルト
jp13053 Japanese unsweetened low fat yogurt|低脂肪無糖ヨーグルト|無糖低脂肪ヨーグルト
jp13054 Japanese unsweetened nonfat yogurt|無脂肪無糖ヨーグルト|無糖無脂肪ヨーグルト
jp15070 Japanese cream bun|Japanese custard cream bun|クリームパン
jp15071 Japanese jam bread|Japanese jam bun|ジャムパン
jp15072 Japanese chocolate cornet|choco corone|チョココロネ|チョコレートコロネ
jp15132 Melonpan|melon pan|Japanese melon bread|メロンパン
jp15170 Japanese strawberry shortcake|いちごショートケーキ|苺のショートケーキ
jp17085 Okonomiyaki sauce|お好み焼きソース
jp17042 Japanese whole egg mayonnaise|全卵マヨネーズ|マヨネーズ全卵型
jp17043 Japanese egg yolk mayonnaise|卵黄マヨネーズ|マヨネーズ卵黄型
jp18055 Kaki fry|kaki furai|Japanese breaded fried oysters|カキフライ|牡蠣フライ
jp01004 Japanese dry oatmeal|オートミール乾
jp01026 Shokupan|角形食パン|食パン
jp01174 Toasted shokupan|食パン焼き|トーストした食パン
jp01175 Crustless shokupan|耳なし食パン
jp01028 Koppepan|コッペパン
jp01213 Japanese burger bun|バンズ
jp01146 Okonomiyaki flour mix|お好み焼き粉
jp01025 Dry tempura mix|天ぷら粉
jp01171 Wet tempura batter|天ぷらバッター
jp01172 Fried tempura batter|天かす
jp01038 Raw udon|生うどん
jp01039 Boiled udon|udon boiled|ゆでうどん|うどんゆで|茹でうどん|cooked udon noodles
jp01041 Dry udon|干しうどん
jp01043 Dried somen|乾そうめん
jp01044 Boiled somen|ゆでそうめん
jp01047 Raw ramen noodles|生中華めん
jp01048 Boiled ramen noodles|ramen noodles boiled|cooked ramen noodles|中華麺ゆで
jp01049 Steamed yakisoba noodles|蒸し中華麺
jp01188 Sauteed steamed Chinese noodles|蒸し中華麺ソテー
jp01052 Raw Okinawa soba|沖縄そば生
jp01053 Boiled Okinawa soba|沖縄そばゆで
jp01057 Dry fried instant noodles with seasoning
jp01144 Dry fried instant noodles without seasoning
jp01189 Boiled fried instant noodles without seasoning
jp01198 Prepared fried instant noodles with seasoning
jp01058 Dry nonfried instant noodles with seasoning
jp01145 Dry nonfried instant noodles without seasoning
jp01190 Boiled nonfried instant noodles without seasoning
jp01199 Prepared nonfried instant noodles with seasoning
jp01191 Dry shoyu cup noodles
jp01200 Shoyu cup noodles with broth|醤油カップ麺スープ込み
jp01192 Drained shoyu cup noodles|shoyu cup noodles without broth|醤油カップ麺スープなし
jp01193 Dry shio cup noodles
jp01201 Shio cup noodles with broth|塩カップ麺スープ込み
jp01194 Drained shio cup noodles|shio cup noodles without broth|塩カップ麺スープなし
jp01060 Dry instant cup yakisoba
jp01202 Prepared instant cup yakisoba
jp01061 Dry nonfried cup noodles
jp01203 Nonfried cup noodles with broth
jp01195 Drained nonfried cup noodles
jp01080 Dry Japanese brown rice|玄米生
jp01083 Dry Japanese white rice|Japanese rice dry|精白米生
jp01085 Cooked Japanese brown rice|玄米ご飯|玄米ごはん
jp01088 Cooked Japanese white rice|Japanese rice cooked|白米ごはん|炊いた白米
jp01154 Cooked Japanese glutinous rice|もち米ご飯
jp01111 Plain onigiri|塩むすび|具なしおにぎり
jp01112 Grilled onigiri|yaki onigiri|焼きおにぎり
jp01117 Plain mochi|mochi|餅|もち
jp01127 Raw soba noodles|生そば
jp01128 Boiled soba|cooked soba noodles|ゆでそば|茹でそば
jp01129 Dry soba|dried soba|dried soba noodles|干しそば
jp02046 Steamed Japanese sweet potato with skin|さつまいも皮つき蒸し
jp02007 Steamed Japanese sweet potato peeled|さつまいも皮なし蒸し
jp02008 Roasted Japanese sweet potato peeled|yaki imo|yakiimo|皮なし焼き芋
jp02009 Hoshi imo|hoshiimo|干し芋
jp04032 Momen tofu|木綿豆腐|もめん豆腐|Japanese cotton tofu
jp04033 Kinugoshi tofu|絹ごし豆腐|絹豆腐|絹漉し豆腐|Japanese silken tofu
jp04097 Momen tofu set with magnesium chloride
jp04098 Momen tofu set with calcium sulfate
jp04099 Kinugoshi tofu set with magnesium chloride
jp04100 Kinugoshi tofu set with calcium sulfate
jp04036 Okinawa tofu|島豆腐
jp04038 Yaki tofu|焼き豆腐
jp04039 Atsuage|厚揚げ|生揚げ|厚揚げ豆腐
jp04040 Aburaage|油揚げ|fried tofu pouch
jp04041 Ganmodoki|がんもどき
jp04042 Dried koya tofu|凍り豆腐乾|高野豆腐乾
jp04087 Rehydrated koya tofu|高野豆腐水煮
jp04059 Fresh yuba|生湯葉|生ゆば
jp04060 Dried yuba|干し湯葉
jp04091 Rehydrated yuba|湯葉湯戻し
jp04046 Natto|nattou|natto beans|納豆|糸引き納豆|なっとう
jp04047 Hikiwari natto|chopped natto|ひきわり納豆|挽きわり納豆
jp04114 Salted natto|塩納豆
jp04115 Dried natto|干し納豆
jp04051 Fresh okara|生おから
jp04052 Japanese plain soy milk|無調整豆乳|豆乳
jp04053 Adjusted Japanese soy milk|調製豆乳
jp04054 Malt coffee soy drink|豆乳飲料麦芽コーヒー
jp05018 Roasted sesame seeds|いりごま
jp06015 Raw edamame|枝豆生
uk13504 steamed broccoli|broccoli steamed|steamed green broccoli|broccoli al vapore|蒸しブロッコリー|蒸したブロッコリー
ch1025 steamed spinach|spinach steamed|spinaci al vapore|蒸しほうれん草
ch1002 steamed carrots|steamed carrot|carote al vapore|蒸しにんじん
jp06397 Stir-fried broccoli|ブロッコリーの油炒め|ブロッコリーの油いため
jp06359 Stir-fried spinach|ほうれん草の油炒め|炒めたほうれん草
jp06016 Boiled edamame|edamame boiled|枝豆ゆで|ゆで枝豆
jp06017 Frozen edamame|冷凍枝豆|冷凍えだまめ
jp06066 Salt pickled Japanese cucumber|きゅうり塩漬
jp06068 Rice bran pickled cucumber|きゅうりぬか漬け
jp06084 Raw gobo|ごぼう生
jp06085 Boiled gobo|ごぼうゆで
jp06086 Raw komatsuna|小松菜生
jp06087 Boiled komatsuna|小松菜ゆで
jp06134 Raw peeled daikon|生大根皮なし
jp06367 Grated daikon|daikon oroshi|大根おろし
jp06368 Daikon juice|大根おろし汁
jp06150 Boiled bamboo shoots|たけのこゆで
jp06318 Boiled lotus root|れんこんゆで
jp07012 Fresh Japanese strawberries|いちご生
jp07013 High sugar strawberry jam|いちごジャム高糖度
jp07027 Satsuma mandarin|みかん|温州みかん
jp07088 Japanese pear|nashi pear|日本梨
jp07091 Western pear|西洋梨
jp07148 Japanese apple without skin|皮なしりんご
jp07176 Japanese apple with skin|皮つきりんご
jp08013 Dried shiitake|dried shiitake mushrooms|干ししいたけ|干し椎茸
jp08039 Fresh cultivated shiitake|生しいたけ菌床栽培
jp08042 Fresh log grown shiitake|生しいたけ原木栽培
jp09004 Toasted nori|roasted nori|焼きのり|焼き海苔
jp09005 Seasoned nori|味付けのり|味付け海苔
jp09039 Fresh wakame|生わかめ
jp09040 Dried wakame|乾燥わかめ
jp09041 Rehydrated wakame|乾燥わかめ水戻し
jp09044 Dried cut wakame|乾燥カットわかめ
jp10070 Unagi kabayaki|鰻の蒲焼き|うなぎ蒲焼
jp10086 Fresh spring bonito|初鰹
jp10087 Fresh autumn bonito|戻り鰹
jp10091 Dried bonito|katsuobushi|かつお節|鰹節
jp10092 Bonito flakes|削り節
jp10134 Raw chum salmon|しろさけ生
jp10136 Grilled chum salmon|しろさけ焼き
jp10139 Salted chum salmon|塩ざけ|塩鮭
jp10140 Ikura|salmon roe|イクラ|鮭いくら
jp10202 Raw tarako|たらこ生
jp10204 Karashi mentaiko|辛子明太子|明太子|mentaiko
jp10260 Japanese canned light tuna in water|ライトツナ水煮
jp10263 Japanese canned light tuna in oil|ライトツナ油漬
jp10376 Kanikama|カニカマ|かに風味かまぼこ
jp10379 Steamed kamaboko|蒸しかまぼこ
jp10381 Grilled chikuwa|焼き竹輪|焼きちくわ
jp12018 Atsuyaki tamago|厚焼き卵|厚焼きたまご
jp12019 Dashimaki tamago|だし巻きたまご|だし巻き卵|出汁巻き卵
jp15009 Castella|カステラ
jp15023 Koshian daifuku|大福こしあん
jp15155 Tsubuan daifuku|大福つぶあん
jp15156 Koshian dorayaki|どら焼きこしあん
jp15027 Tsubuan dorayaki|どら焼きつぶあん
jp15057 Fried senbei|揚げせんべい
jp15060 Soy sauce senbei|しょうゆせんべい|醤油せんべい
jp15069 Koshian anpan|あんパンこしあん
jp15168 Tsubuan anpan|あんパンつぶあん
jp15103 Japanese potato chips|ポテトチップス
jp16035 Matcha powder|抹茶粉末
jp16036 Dry sencha leaves|煎茶茶葉
jp16037 Brewed sencha|sencha tea|煎茶浸出液
jp16040 Brewed hojicha|ほうじ茶
jp16041 Brewed genmaicha|玄米茶
jp17007 Koikuchi soy sauce|koikuchi shoyu|濃口醤油|こいくちしょうゆ
jp17008 Usukuchi soy sauce|usukuchi shoyu|薄口醤油|うすくちしょうゆ
jp17086 Reduced salt koikuchi soy sauce|減塩濃口醤油
jp17139 Reduced salt usukuchi soy sauce|減塩薄口醤油
jp17019 Katsuo dashi|かつおだし
jp17020 Cold brewed kombu dashi|昆布だし水出し
jp17132 Boiled kombu dashi|昆布だし煮出し
jp17022 Shiitake dashi|しいたけだし
jp17028 Dashi granules|顆粒和風だし
jp17029 Straight mentsuyu|めんつゆストレート
jp17141 Double concentrated mentsuyu|めんつゆ二倍濃縮
jp17030 Triple concentrated mentsuyu|めんつゆ三倍濃縮
jp17105 Demi-glace|デミグラスソース
jp17047 Mugi miso|麦みそ|麦味噌
jp17048 Mame miso|豆みそ|豆味噌
jp18028 Tonjiru|豚汁|とん汁
jp18030 Oyakodon topping without rice|oyakodon topping|親子丼の具
jp18031 Gyudon topping without rice|gyudon topping|牛飯の具|牛丼の具
jp18036 Nikujaga|肉じゃが
jp18053 Okonomiyaki|お好み焼き
jp18054 Chicken karaage|karaage|唐揚げ|鶏の唐揚げ|からあげ|とりから揚げ
jp18040 Japanese chicken curry sauce|チキンカレーソース
jp18001 Japanese beef curry sauce|ビーフカレーソース
jp18041 Japanese pork curry sauce|ポークカレーソース
jp18043 Crab cream croquette|カニクリームコロッケ
jp18044 Corn cream croquette|コーンクリームコロッケ
jp18018 Japanese potato croquette|ポテトコロッケ
jp18015 Japanese fried meatballs|揚げミートボール
jp18005 Prepared Japanese corn cream soup|コーンクリームスープ調理後
jp18004 Powdered Japanese corn cream soup|コーンクリームスープ粉末
jp18050 Mixed meat hamburg steak|合いびきハンバーグ
jp18051 Chicken hamburg steak|チキンハンバーグ
jp18052 Tofu hamburg steak|豆腐ハンバーグ
jp18020 Ebi fry|エビフライ|海老フライ
jp18009 Frozen breaded shrimp for frying|冷凍えびフライ
jp18022 Menchi katsu|メンチカツ
jp18002 Gyoza|gyouza|餃子|ぎょうざ
jp18012 Shumai|shuumai|焼売|しゅうまい
jp18056 Japanese spring roll|春巻き
jp18047 Japanese sweet and sour pork|酢豚
jp18057 Japanese fried rice|chahan|チャーハン|炒飯
jp18049 Mapo tofu|麻婆豆腐|mabo tofu
uk11989 crumpet|crumpets|toasted crumpet|toasted crumpets
uk11788 dry porridge oats
uk11789 porridge made with semi skimmed milk
uk111106 porridge made with milk and water
uk111107 porridge made with water
uk111108 porridge made with whole milk
uk111100 homemade oatcakes
uk11823 plain oatcakes|oatcakes
uk111112 homemade cheese scones
uk11993 fruit scone|fruit scones
uk11827 plain scone|plain scones
uk111113 homemade potato scones
uk11802 shortbread biscuit|shortbread biscuits
uk11960 yorkshire pudding made with semi skimmed milk
uk111135 yorkshire pudding made with skimmed milk
uk111146 yorkshire pudding made with whole milk
uk111138 custard powder
uk12543 ready to eat custard
uk12519 custard made with semi skimmed milk
uk12574 custard made with skimmed milk
uk12575 custard made with whole milk
uk12461 individual custard tart
uk111058 homemade large custard tart
uk12367 blue stilton|blue stilton cheese
uk12181 white stilton|white stilton cheese
uk12487 double gloucester|double gloucester cheese
uk12485 red leicester|red leicester cheese
uk12489 wensleydale|wensleydale cheese
uk12602 welsh rarebit
uk12603 wholemeal welsh rarebit
uk17517 yeast extract
uk13532 baked beans in tomato sauce
uk13535 reduced sugar reduced salt baked beans
uk13578 barbecue baked beans
uk13579 baked beans with pork sausages
uk17702 piccalilli
uk17637 chilled broccoli and stilton soup
uk19132 haggis|boiled haggis
uk19113 raw black pudding
uk19114 dry fried black pudding
uk19021 boiled gammon joint
uk19505 grilled gammon rashers
uk19573 homemade cornish pasty
uk19466 cornish pasty|retail cornish pasty
uk19468 flaky pastry sausage roll
uk19643 homemade short pastry sausage rolls
uk19518 scotch egg|scotch eggs
uk19626 homemade shepherd's pie
uk15883 vegetable shepherd's pie|vegetarian shepherd's pie
uk19635 toad in the hole
uk19636 reduced fat sausage toad in the hole
uk15704 bubble and squeak fried in rapeseed oil
uk15703 bubble and squeak fried in sunflower oil
uk16447 kedgeree|homemade kedgeree
uk16405 baked cod fish fingers|grilled cod fish fingers
uk16371 grilled pollock fish fingers
uk16406 baked salmon fish fingers|grilled salmon fish fingers
uk16444 cod fish fingers fried in rapeseed oil
uk16445 cod fish fingers fried in sunflower oil
uk16398 boil in bag kippers with butter
uk16397 grilled kippers
uk16495 battered fried haddock
uk16499 battered fried plaice
uk16301 battered cod roe
uk13485 chip shop chips|chip shop chips fried in commercial oil
uk13613 chip shop chips fried in beef dripping
uk13612 chip shop chips fried in palm oil
uk13614 chip shop chips fried in rapeseed oil
uk11799 digestive biscuit|plain digestive biscuits
uk11807 chocolate digestive biscuit
uk11803 oat digestive biscuit
uk11798 ginger nut biscuit
uk111071 homemade flapjack
uk11814 british flapjack
uk111128 chocolate covered british flapjack
uk111055 homemade apple crumble
uk19467 individual pork pie
uk111116 homemade scotch pancakes
uk12572 confectioners custard
`.trim();

// Normalize typography and kana, retaining numbers, negations, preparation and fat levels.
function key(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[āēīōū]/g,c=>({ā:'a',ē:'e',ī:'i',ō:'o',ū:'u'}[c]))
    .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/[’‘]/g,"'").replace(/[.,](?=\s|$)|[()\[\]<>]/g,' ')
    .replace(/[‐‑–-]/g,' ').replace(/\s+/g,' ').trim()
    .replace(/(?<=[ぁ-んー一-龯]) +(?=[ぁ-んー一-龯])/g,'');
}
const exact = new Map(), aliases = new Map(), specific = new Set(), searchable = [];
function register(term,code) {
  if(!term) return;
  if(exact.has(term) && exact.get(term)!==code) exact.set(term,null);
  else exact.set(term,code);
}
for(const line of vocabulary.split('\n')){
  const code=line.split(' ')[0], names=line.slice(code.length+1).split('|');
  if(!Object.hasOwn(data[code.slice(0,2)].rows,code)) throw new Error('Missing regional food '+code);
  aliases.set(code,names);
}
for(const [region,{rows}] of Object.entries(data)){
  for(const [code,[name,,,...localized]] of Object.entries(rows)){
    const names=[name,...localized,...(aliases.get(code)||[])].map(key);
    // Inverted catalog headings ('Chocolate, milk') are useful search terms,
    // but removing commas can turn a confection into a drink.
    for(const term of [name,...localized].filter(t=>!t.includes(',')))register(key(term),code);
    for(const term of localized)register(key(term),code);
    for(const alias of aliases.get(code)||[]){
      register(key(alias),code);
      specific.add(key(alias));
    }
    searchable.push([code,names]);
  }
}
function id(value){
  const s=String(value??'').normalize('NFKC').trim().toLowerCase().replace(/^(uk\d{2})-(\d{3,4})$/,'$1$2');
  return /^(?:jp\d{5}|uk\d{5,6}|ch\d+)$/.test(s)?s:'';
}
export function worldFood(value) {
  const code=id(value), group=code.slice(0,2), pack=data[group], row=pack?.rows[code];
  if(!row) return ciqualFood(value);
  const [original,flags,numbers]=row;
  const values={}, estimated=[], traces=[], unquantified=[], upperBounds=[];
  for(let i=0;i<numbers.length;i++){
    const amount=numbers[i],k=pack.cols[i];
    if(amount===-2) traces.push(k);
    else if(amount===-3) unquantified.push(k);
    else if(amount===-4) upperBounds.push(k);
    else if(Number.isFinite(amount) && amount>=0){
      values[k]=amount;
      if(flags.includes(String.fromCharCode(65+i))) estimated.push(k);
    }
  }
  const [publisher,url]=publishers[group], jp=group==='jp';
  const number=group==='uk'?code.slice(2,4)+'-'+code.slice(4):code.slice(2);
  const source=publisher+' · '+number+(jp?' · '+original:' · Available carbs, excluding fibre')+(group==='uk'?' · K1':'');
  return {code, name:jp?aliases.get(code)?.[0]??original:original, grams:100, source, url, values, niacinEquivalent:Number.isFinite(values.b3),
    ...(jp?{native:original}:{}),estimated,traces,unquantified,upperBounds};
}
// No partial matches, generic token overlap or serving-size guesses here.
export function worldMatch(query, specificOnly=false){
  const term=key(query);
  const code=id(query)||(!specificOnly||specific.has(term)?exact.get(term):undefined);
  if(code) return worldFood(code);
  return ciqualMatch(query);
}
export function worldSearch(query,limit=12){
  const q=key(query);
  const n=Number.isFinite(limit)?Math.max(0,Math.min(40,Math.floor(limit))):12;
  if(!q || q.length>240 || !n)return [];
  const direct=worldFood(query);
  if(direct)return [direct];
  const tokens=q.split(' '), found=[];
  for(const [code,names] of searchable){
    let score=Infinity;
    for(const text of names){
      if(text===q){
        if(q==='chocolate milk' && code==='uk17648')continue;
        score=0;break;
      }
      if(!tokens.every(w=>text.includes(w))) continue;
      const starts=text.startsWith(q+' ') || (/[ぁ-龯ァ-ヿ]/u.test(q)&&text.startsWith(q));
      const whole=tokens.every(w=>(' '+text+' ').includes(' '+w+' '));
      score=Math.min(score,(starts?1:whole?2:text.includes(q)?3:4)+text.length/1000);
    }
    if(Number.isFinite(score))found.push([score,code]);
  }
  const primary=found.sort((a,b)=>a[0]-b[0]).slice(0,n).map(([,code])=>worldFood(code));
  const french=ciqualSearch(query,n);
  if(!french.length)return primary;
  return (ciqualMatch(query)?[...french,...primary]:[...primary,...french]).slice(0,n);
}
