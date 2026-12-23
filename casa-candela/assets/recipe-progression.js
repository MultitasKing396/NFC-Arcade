// Casa Candela: 50 orders, five per permanent restaurant level.
(() => {
'use strict';
const data=`
1|tomate-alinado|Tomate aliñado|Tomate|00
1|feta-casa|Feta de la casa|Feta|40
1|gambas-frescas|Gambas frescas|Gambas|30
1|pollo-sencillo|Pollo con tomate|Pollo|10 00
1|tortilla-basica|Tortilla básica de maíz|Tortilla|20 40
2|ensalada-fresca|Ensalada fresca|Ensalada|01 40
2|entrante-gambas|Entrante de gambas|Entrante|31 00
2|queso-y-maiz|Bocaditos de queso|Bocaditos|21 41
2|pollo-verduras|Pollo con verduras|Pollo|11 01
2|crema-feta|Feta con verduras|Crema|41 00
3|croquetas-jamon|Croquetas de Jamón|Croquetas|11 21 41
3|fajita-pollo|Fajita de Pollo|Fajita|11 01 22
3|ensalada-mixta|Ensalada Mixta|Ensalada|01 40 42
3|gambas-ajillo|Gambas al Ajillo|Gambas|31 42 00
3|pinchos-pollo|Pinchos de pollo|Pinchos|12 02
4|fajita-gambas|Fajita de Gambas|Fajita-Gambas|31 02 23
4|tacos-pollo|Tacos de pollo|Tacos|12 02 23
4|tortillas-crema|Tortillas con crema de queso|Tortillas|23 42 41
4|ensalada-marinada|Ensalada marinada con gambas|Ensalada|03 31 40
4|tacos-chili|Tacos con chili|Tacos Chili|13 23 00
5|nachos-queso|Nachos con Queso|Nachos|24 43 01
5|burrito-ternera|Burrito de Ternera|Burrito|12 24 02
5|pollo-tortilla|Pollo a la parrilla con tortilla|Pollo|14 01 23
5|gambas-queso|Cazuela de gambas y queso|Cazuela|33 03 43 22
5|ensalada-parrilla|Ensalada de verduras a la plancha|Ensalada|04 42 23
6|gambas-verduras|Gambas y verduras a la plancha|Gambas|34 04 42
6|quesadillas-mixtas|Quesadillas mixtas|Quesadillas|24 14 43 02
6|tabla-mexicana|Tabla mexicana de entrantes|Tabla|44 33 24 00
6|pollo-plancha|Pollo y verduras a la plancha|Pollo|14 04 42 23
6|cazuela-mar|Cazuela del mar|Cazuela|32 34 03 43
7|cordero-calvados|Cordero al Calvados|Cordero|15 04 42
7|tacos-familia|Tacos mixtos para compartir|Tacos mixtos|14 25 03 43
7|verduras-parrilla|Verduras a la Parrilla|Verduras|05 24 44
7|tapas-mar|Tapas del mar|Tapas|34 33 04 44
7|chili-quesadillas|Chili y quesadillas|Chili|13 24 44 04
8|gambas-plato-grande|Gran plato de gambas|Gambas|35 04 25 42
8|grill-mixta-dips|Parrillada mixta con dips|Parrillada|15 24 45 02
8|verduras-casa|Parrillada vegetariana de la casa|Parrillada veg.|05 45 25 03
8|tacos-casa|Tacos de la casa|Tacos casa|25 14 33 44 03
8|fiesta-mar|Fiesta de gambas|Fiesta mar|35 34 24 43 03
9|gran-candela|Gran tabla Candela|Gran tabla|15 05 45 24 32
9|mar-y-tierra|Mar y tierra|Mar y tierra|15 35 25 03 42
9|cena-tapas|Cena de tapas para dos|Cena tapas|34 14 45 25 04
9|mesa-vegetariana|Mesa vegetariana|Mesa veggie|05 04 25 45 43
9|fiesta-familiar|Fiesta familiar|Fiesta|25 15 44 04 34
10|banquete-candela|Banquete Casa Candela|Banquete|05 15 25 35 45
10|parrillada-especial|Parrillada especial Candela|Parrillada|15 14 35 05 24 43
10|gran-fiesta-mar|Gran fiesta del mar|Fiesta mar|35 34 25 45 04 42
10|tapas-degustacion|Degustación de tapas Candela|Tapas|45 25 14 34 05 03
10|mesa-mexicana|La gran mesa mexicana|Gran mesa|25 15 04 45 34 42
5|agua-fria|Agua fría|Wasser|50
5|pollo-con-agua|Pollo a la parrilla con agua|Pollo & Wasser|14 01 23 50
5|nachos-con-agua|Nachos con agua|Nachos & Wasser|24 43 01 50
5|gambas-con-agua|Cazuela de gambas con agua|Gambas & Wasser|33 03 43 50
6|zumo-fresco|Zumo fresco|Saft|51
6|fajitas-con-zumo|Fajitas de pollo con zumo|Fajitas & Saft|14 04 23 51
6|tapas-con-zumo|Tabla de tapas con zumo|Tapas & Saft|44 33 24 51
6|gambas-con-zumo|Gambas a la plancha con zumo|Gambas & Saft|34 04 42 51
7|cola-fresca|Cola fría|Cola|52
7|tacos-con-cola|Tacos familiares con cola|Tacos & Cola|14 25 03 43 52
7|verduras-con-cola|Verduras a la parrilla con cola|Gemüse & Cola|05 24 44 52
7|tapas-mar-cola|Tapas del mar con cola|Tapas & Cola|34 33 04 44 52
8|longdrink-casa|Longdrink de la casa|Longdrink|53
8|mar-y-copa|Gran plato de gambas y copa|Gambas & Longdrink|35 04 25 42 53
8|parrillada-y-copa|Parrillada mixta y copa|Parrillada & Longdrink|15 24 45 02 53
8|tacos-y-copa|Tacos de la casa y copa|Tacos & Longdrink|25 14 33 44 03 53
9|coctel-casa|Cóctel de la casa|Cocktail|54
9|tabla-y-coctel|Gran tabla Candela y cóctel|Tabla & Cocktail|15 05 45 24 54
9|mar-tierra-coctel|Mar y tierra con cóctel|Mar & Cocktail|15 35 25 03 42 54
9|fiesta-y-coctel|Fiesta familiar con cóctel|Fiesta & Cocktail|25 15 44 04 34 54
10|firma-candela|Candela Signature Drink|Signature Drink|55
10|banquete-y-firma|Banquete Candela con Signature Drink|Banquete & Signature|05 15 25 35 45 55
10|gran-mar-y-firma|Gran fiesta del mar con Signature Drink|Fiesta & Signature|35 34 25 45 04 55
10|gran-mesa-y-firma|La gran mesa mexicana con Signature Drink|Mesa & Signature|25 15 04 45 34 55`.trim();
const rows=data.split('\n').map(line=>{const [tier,id,name,short,items]=line.split('|');return [+tier,id,name,short,items.split(' ').map(pair=>[...pair].map(Number))]});
window.CANDELA_RECIPES=rows.map(([unlockLevel,id,name,short,items])=>({id,name,short,unlockLevel,reward:Math.max(4,Math.round(2.5*items.reduce((sum,[,level])=>sum+2**level,0)+3.5*items.length+1.5*unlockLevel)),ingredients:items.map(([chain,level])=>({chain,level}))}));
window.CANDELA_ORDER_MIN_TIER={1:1,2:1,3:1,4:2,5:2,6:3,7:4,8:5,9:6,10:7};
})();
