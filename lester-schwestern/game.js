(()=>{
"use strict";
const $=id=>document.getElementById(id);
const SAVE_KEY="candela_continuous_v3";
const MAX_ENERGY=50,ENERGY_INTERVAL=10000,BOARD_SIZE=49,STORAGE_LIMIT=12;
const CHAINS={
 garden:{name:"Gemüsegarten",producer:"Erntekorb",producerArt:"producer-garden-v3",unlock:1,items:[
  ["Saatguttüte","seed-bag","🌱"],["Karotte","carrot","🥕"],["Reife Tomate","tomato","🍅"],["Gurke","cucumber","🥒"],["Paprika","pepper","🫑"],["Blattsalat","lettuce","🥬"],["Gemüsekiste","basket","🧺"],["Candela-Gartenplatte",null,"🥗"]]},
 orchard:{name:"Obstgarten",producer:"Orangenbaum",producerArt:"producer-orchard-v3",unlock:3,items:[
  ["Junger Obstbaum","seed-bag","🌱"],["Knackiger Apfel","apple","🍎"],["Zitronen","lemon","🍋"],["Saftige Orange","orange","🍊"],["Beerenmix","berries","🍓"],["Obstkorb","basket","🧺"],["Früchtekompott","cake","🍯"],["Frucht-Tarte","pie","🥧"]]},
 drinks:{name:"Getränkestation",producer:"Kaffeemaschine",producerArt:"producer-drinks-v3",unlock:5,items:[
  ["Kaffeebohnen","beans","🫘"],["Espresso","espresso","☕"],["Cappuccino","cappuccino","☕"],["Eiskaffee","iced-coffee","🧋"],["Frischer Tee","teapot","🍵"],["Hausgemachte Limo","lemonade","🍋"],["Fruchtsaft","juice","🧃"],["Candela-Cocktail","cocktail","🍹"]]},
 pantry:{name:"Vorratskammer",producer:"Mehlsack",producerArt:"producer-pantry-v3",unlock:8,items:[
  ["Mehl","flour","🌾"],["Frische Eier","egg","🥚"],["Landbutter","butter","🧈"],["Käseauswahl","cheese","🧀"],["Frischer Teig","dough","🥣"],["Bauernbrot","bread","🍞"],["Hausgemachte Sauce","sauce","🫙"],["Feinkostkorb","basket","🧺"]]},
 bakery:{name:"Backstube",producer:"Backofen",producerArt:"producer-bakery-v3",unlock:12,items:[
  ["Rührteig","dough","🥣"],["Buttercroissant","croissant","🥐"],["Ofenfrisches Brot","bread","🍞"],["Zimtschnecke","cinnamon-roll","🥮"],["Gebäckdose","cookie","🍪"],["Sahnetorte","cake","🍰"],["Festtagstorte","cake","🎂"],["Dessertplatte","pie","🍮"]]},
 kitchen:{name:"Restaurantküche",producer:"Profi-Herd",producerArt:"producer-kitchen-v3",unlock:16,items:[
  ["Frische Kräuter","lettuce","🌿"],["Hausgemachte Pasta","pasta","🍝"],["Ofenpizza","pizza","🍕"],["Candela-Sandwich","sandwich","🥪"],["Tagessuppe","soup","🍲"],["Lasagne","lasagna","🍽️"],["Gourmet-Teller","gourmet","🍱"],["Chef's Special","chef","👨‍🍳"]]}
};
const CHAIN_ORDER=Object.keys(CHAINS);
const CUSTOMERS=[
 {name:"Lena Weber",face:"👩🏻‍🦰",art:"portrait-lena-v3",kind:"Stammgast",quote:"Ich habe eure Küche so vermisst!",color:"#f2d9d4"},
 {name:"Herr Berger",face:"👨🏻‍🦳",art:"portrait-berger-v3",kind:"Nachbar",quote:"Etwas Herzhaftes wäre wunderbar.",color:"#dce5d8"},
 {name:"Sofia Rossi",face:"👩🏽",art:"portrait-sofia-v3",kind:"Food-Bloggerin",quote:"Überrascht mich mit etwas Besonderem!",color:"#f0dfc7"},
 {name:"Jonas Klein",face:"👨🏼‍🦱",art:"portrait-jonas-v3",kind:"Student",quote:"Ein kleiner Muntermacher wäre toll.",color:"#dce5ed"},
 {name:"Mina Yilmaz",face:"👩🏻‍🦱",art:"portrait-mina-v3",kind:"Stammgast",quote:"Habt ihr etwas Fruchtiges für mich?",color:"#eadcf0"},
 {name:"Frau Schneider",face:"👵🏻",art:"portrait-schneider-v3",kind:"Nachbarin",quote:"Wie früher – frisch und mit Liebe.",color:"#e8e2d2"},
 {name:"Ben Fischer",face:"👨🏽‍🦰",art:"portrait-ben-v3",kind:"Lieferant",quote:"Ich brauche eine ordentliche Stärkung.",color:"#dbe8df"},
 {name:"Amira Demir",face:"👩🏾",art:"portrait-amira-v3",kind:"Künstlerin",quote:"Heute darf es ruhig etwas Raffiniertes sein.",color:"#eedbd1"}
];
const STORY=[
 {at:1,chapter:"KAPITEL 1 · EIN NEUANFANG",line:"Magdalena: „Aus diesem kleinen Laden machen wir wieder etwas Besonderes.“",title:"Ein neues Kapitel",body:"Magdalena und Alp stehen vor einem kleinen, heruntergekommenen Laden in der Heidelberger Altstadt. Die Farbe blättert, die Fenster sind trüb und drinnen ist es still. Doch sie wollen daraus wieder ein Restaurant machen."},
 {at:3,chapter:"KAPITEL 2 · ERSTE GÄSTE",line:"Alp: „Die Nachbarschaft in der Altstadt spricht schon über uns!“",title:"Ein vertrautes Gesicht",body:"Die ersten Menschen aus der Nachbarschaft kehren zurück. Candela ist noch klein, aber die ersten Bestellungen machen Mut."},
 {at:6,chapter:"KAPITEL 3 · FRISCHE IDEEN",line:"Magdalena: „Aus dem Garten holen wir das Beste heraus.“",title:"Frische Ernte",body:"Neue Zutaten und erste Verbesserungen sprechen sich in den Gassen der Altstadt herum."},
 {at:10,chapter:"KAPITEL 4 · NEUE REZEPTE",line:"Alp: „Unsere Küche wird wieder zum Herz des Viertels.“",title:"Der Duft von Zuhause",body:"Neue Rezepte sprechen sich herum. Candela wird langsam zu einem Treffpunkt in der Heidelberger Altstadt."},
 {at:16,chapter:"KAPITEL 5 · DIE GROSSE KÜCHE",line:"Magdalena: „Jetzt können wir richtig loslegen.“",title:"Mehr als ein Restaurant",body:"Mit der neuen Küche entstehen Gerichte, die früher nur auf der Speisekarte standen. Das Candela wächst über sich hinaus."},
 {at:24,chapter:"KAPITEL 6 · EIN GEHEIMNIS",line:"Alp: „Was hat es mit dem alten Brief auf sich?“",title:"Der Brief",body:"Zwischen alten Rechnungen finden Magdalena und Alp einen Brief, der eine überraschende Verbindung zur Geschichte des Restaurants offenbart."},
 {at:40,chapter:"KAPITEL 7 · GROSSE PLÄNE",line:"Magdalena: „Vielleicht können wir mehr daraus machen.“",title:"Ein großer Traum",body:"Das Candela ist wieder voller Leben. Jetzt wagen die beiden den nächsten Schritt und planen eine größere Erweiterung."},
 {at:60,chapter:"KAPITEL 8 · ZUSAMMENHALT",line:"Alp: „Wir haben hier etwas Besonderes geschaffen.“",title:"Eine Gemeinschaft",body:"Aus Gästen sind Freunde geworden. Gemeinsam stellen sie sich einer Herausforderung, die das Candela für immer verändern könnte."},
 {at:80,chapter:"KAPITEL 9 · DAS FINALE NAHT",line:"Magdalena: „Bald ist unser Traum Wirklichkeit.“",title:"Fast am Ziel",body:"Das Restaurant erstrahlt in neuem Glanz. Noch wartet eine letzte große Aufgabe auf Magdalena und Alp."},
 {at:100,chapter:"KAPITEL 10 · CANDELA LEUCHTET",line:"Alp: „Willkommen zuhause.“",title:"Candela leuchtet",body:"Das Restaurant erstrahlt in neuem Glanz. Magdalena und Alp feiern mit allen Menschen, die diesen Ort zu etwas Besonderem gemacht haben."}
];
const RENOVATIONS=[
 ["facade","🧱","Fassade ausbessern","Risse schließen, Putz erneuern und dem Laden seine Farbe zurückgeben.",1,2],
 ["windows","🪟","Fenster & Eingang","Klare Scheiben, eine reparierte Tür und ein freundlicher erster Eindruck.",2,2],
 ["sign","✦","Candela-Leuchtschild","Ein handgefertigtes Schild macht den kleinen Laden endlich sichtbar.",3,3],
 ["lighting","💡","Licht & Strom","Warme Lampen lassen den Gastraum abends wieder leuchten.",5,3],
 ["flowers","🌿","Blumen & Grün","Fensterkästen, Kräuter und Pflanzen bringen Leben in die Altstadtgasse.",7,4],
 ["terrace","🪑","Kleine Außentische","Zwei Tische vor dem Laden schaffen einen gemütlichen Platz.",10,5],
 ["finish","🍽️","Gastraum einrichten","Holz, warme Farben und liebevolle Details machen Candela einladend.",14,6],
 ["kitchen","👩‍🍳","Küche erneuern","Bessere Arbeitsflächen und neue Geräte öffnen die Tür zu anspruchsvolleren Gerichten.",18,7],
 ["bar","☕","Kleine Theke","Eine eigene Theke wird zum Treffpunkt der Nachbarschaft.",25,8],
 ["salon","✨","Candela wird besonders","Die letzte Verwandlung: ein charaktervoller Lieblingsort mitten in Heidelberg.",40,10]
];
const PRODUCER_CAP=[0,8,11,14],PRODUCER_RECHARGE=[0,18000,14000,11000];
let state,selectedIndex=null,drag=null,modalOpen=false,toastTimer=null;
const freshState=()=>({
 schema:3,level:1,completed:0,maxUnlocked:1,energy:50,energyAt:Date.now(),coins:240,stars:0,xp:0,revenueTotal:0,totalOrders:0,
 board:Array(BOARD_SIZE).fill(null),storage:[],pendingProducers:[],unlockedProducers:{},orders:[],queue:[],
 completedOrders:0,orderSerial:0,nextId:1,storySeen:[],milestonesSeen:[],renovations:[]
});
function nextId(){return state.nextId++}
function makeItem(chain,tier){return {kind:"item",chain,tier,id:nextId()}}
function makeProducer(chain,tier=1){return {kind:"producer",chain,tier,id:nextId(),charges:PRODUCER_CAP[tier],maxCharges:PRODUCER_CAP[tier],nextChargeAt:0}}
function definition(chain,tier){return CHAINS[chain].items[Math.max(1,Math.min(8,tier))-1]}
function itemName(item){return definition(item.chain,item.tier)[0]}
function itemEmoji(item){return definition(item.chain,item.tier)[2]}
function itemArtId(item){return definition(item.chain,item.tier)[1]}
const SPRITE_ITEMS=new Set(["carrot","tomato","cucumber","pepper","lettuce","apple","lemon","orange","berries","beans","espresso","croissant","bread","cake","pasta","pizza"]);
function iconMarkup(chain,tier,producer=false){
 const id=producer?CHAINS[chain].producerArt:itemArtId({chain,tier});
 const emoji=producer?producerEmoji(chain):itemEmoji({chain,tier});
 if(!producer&&id&&SPRITE_ITEMS.has(id))return '<span class="art-sprite art-'+id+'" role="img" aria-label="'+itemName({chain,tier})+'"></span>';
 return id?'<svg viewBox="0 0 96 96" aria-hidden="true"><use href="./items.svg#'+id+'"></use></svg>':'<span class="emoji-art" aria-hidden="true">'+emoji+'</span>';
}
function producerEmoji(chain){return ({garden:"🧺",orchard:"🌳",drinks:"☕",pantry:"🧂",bakery:"♨️",kitchen:"🍳"})[chain]||"🏭"}
function emptySlot(){return state.board.findIndex(x=>!x)}
function unlockedChains(){return CHAIN_ORDER.filter(k=>state.unlockedProducers[k])}
function revenueThreshold(level){return level<=1?0:Math.round(220*Math.pow(level-1,1.35))}
function activeOrderTarget(level=state.level){return level<4?3:level<7?4:level<11?5:level<20?6:level<40?7:8}
function titleForLevel(level){if(level<=3)return "Der Neuanfang";if(level<=8)return "Die Küche erwacht";if(level<=15)return "Neue Rezepte";if(level<=24)return "Ein voller Gastraum";if(level<=40)return "Ein guter Ruf";if(level<=60)return "Das Viertel feiert";return "Candela wächst"}
function levelForRevenue(revenue){let level=1;while(level<100&&revenue>=revenueThreshold(level+1))level++;return level}
function progressFromRevenue(){return state.level>=100?1:Math.max(0,Math.min(1,(state.revenueTotal-revenueThreshold(state.level))/(revenueThreshold(state.level+1)-revenueThreshold(state.level))))}
function addToBoard(obj){const i=emptySlot();if(i<0){state.pendingProducers.push(obj);return false}state.board[i]=obj;return true}
function unlockProducers(){
 for(const chain of CHAIN_ORDER){
  if(state.level>=CHAINS[chain].unlock&&!state.unlockedProducers[chain]){
   state.unlockedProducers[chain]=true;
   addToBoard(makeProducer(chain,1));
   if(chain!=="garden")toast("Neuer Erzeuger freigeschaltet: "+CHAINS[chain].name);
  }
 }
}
function placePendingProducers(){
 while(state.pendingProducers.length&&emptySlot()>=0)state.board[emptySlot()]=state.pendingProducers.shift();
}
function countOnBoard(chain,tier){
 return state.board.reduce((n,x)=>n+(x?.kind==="item"&&x.chain===chain&&x.tier===tier?1:0),0);
}
function makeOrder(){
 const available=unlockedChains();if(!available.length)return null;
 const serial=state.orderSerial++;
 const special=serial>0&&serial%7===0;
 const maxTier=Math.min(6,2+Math.floor((state.level-1)/4));
 const requirements=[];
 const count=state.level>=18&&special?3:state.level>=6&&(special||serial%2===1)?2:1;
 for(let n=0;n<count;n++){
  const chain=available[(serial+n*2+state.level)%available.length];
  const tier=Math.min(maxTier,1+((serial+n+Math.floor(state.level/4))%Math.min(4,maxTier)));
  const qty=state.level>=30&&((serial+n)%4===0)?2:1;
  requirements.push({chain,tier,qty});
 }
 const customer=CUSTOMERS[(serial+state.level-1)%CUSTOMERS.length];
 const tierPoints=requirements.reduce((sum,r)=>sum+r.tier*r.qty,0);
 const base=24+state.level*5+tierPoints*7+requirements.length*9;
 return {id:nextId(),customer,requirements,reward:special?Math.round(base*1.65):base,special,bonusLabel:special?"Sonderwunsch · Extra-Trinkgeld":""};
}
function fillOrders(){
 const target=activeOrderTarget();
 while(state.orders.length<target)state.orders.push(makeOrder());
 state.orders=state.orders.slice(0,target);
}
function prepareOrders(){state.completedOrders=0;state.orders=[];state.queue=[];fillOrders()}
function startLevel(level,initial=false){
 state.level=level;selectedIndex=null;unlockProducers();placePendingProducers();prepareOrders();
 if(initial){state.board[15]=makeItem("garden",1);state.board[16]=makeItem("garden",1);state.board[22]=makeItem("garden",1);state.board[23]=makeItem("garden",1)}
 save();renderAll();
}
function advanceRevenueProgress(reward){
 const previous=state.level;state.revenueTotal+=reward;state.level=levelForRevenue(state.revenueTotal);
 state.completed=Math.max(state.completed,state.level);state.maxUnlocked=Math.max(state.maxUnlocked,state.level);
 if(state.level>previous){
  unlockProducers();placePendingProducers();
  for(let milestone=Math.ceil((previous+1)/5)*5;milestone<=state.level;milestone+=5){state.stars+=2}
  toast("Restaurant-Level "+state.level+" erreicht!");
 }
 fillOrders();return state.level>previous;
}
function currentStory(){
 let current=STORY[0];for(const s of STORY)if(s.at<=state.level)current=s;return current;
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch(e){}}
function load(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(raw){const parsed=JSON.parse(raw);if(parsed?.schema===3&&Array.isArray(parsed.board)&&parsed.board.length===BOARD_SIZE){state={...freshState(),...parsed};return true}}
 }catch(e){}
 state=freshState();return false;
}
function refreshEnergy(){
 const now=Date.now();
 if(state.energy>=MAX_ENERGY){state.energy=MAX_ENERGY;state.energyAt=now}
 else{
  const elapsed=Math.max(0,now-state.energyAt),earned=Math.floor(elapsed/ENERGY_INTERVAL);
  if(earned>0){state.energy=Math.min(MAX_ENERGY,state.energy+earned);state.energyAt+=earned*ENERGY_INTERVAL;if(state.energy===MAX_ENERGY)state.energyAt=now}
 }
 let changed=false;
 state.board.forEach(p=>{
  if(p?.kind==="producer"&&p.charges<p.maxCharges){
   if(!p.nextChargeAt)p.nextChargeAt=now+PRODUCER_RECHARGE[p.tier];
   while(p.charges<p.maxCharges&&p.nextChargeAt&&now>=p.nextChargeAt){p.charges++;p.nextChargeAt+=PRODUCER_RECHARGE[p.tier];changed=true}
   if(p.charges>=p.maxCharges)p.nextChargeAt=0;
  }
 });
 if(changed)save();
}
function energyClock(){
 if(state.energy>=MAX_ENERGY)return "voll";
 const left=Math.max(1,Math.ceil((ENERGY_INTERVAL-(Date.now()-state.energyAt))/1000));
 return left+"s";
}
function renderResources(){
 refreshEnergy();
 $("energy-count").textContent=state.energy;$("energy-timer").textContent=energyClock();
 $("coin-count").textContent=state.coins.toLocaleString("de-DE");$("star-count").textContent=state.stars;$("reno-stars").textContent=state.stars;
}
function renderStory(){
 const story=currentStory();$("chapter-kicker").textContent=story.chapter;$("story-line").textContent=story.line;
 $("level-kicker").textContent="RESTAURANT · LEVEL "+state.level;$("level-title").textContent=titleForLevel(state.level);
 const next=revenueThreshold(state.level+1);
 $("order-progress").textContent=state.revenueTotal.toLocaleString("de-DE")+" / "+next.toLocaleString("de-DE")+" Umsatz";
 $("level-progress").style.width=(progressFromRevenue()*100)+"%";
 if($("lifetime-revenue"))$("lifetime-revenue").textContent=state.revenueTotal.toLocaleString("de-DE");
 if($("next-level-label"))$("next-level-label").textContent="Noch "+Math.max(0,next-state.revenueTotal).toLocaleString("de-DE")+" Umsatz bis Level "+(state.level+1);
}
function availableCount(req){return countOnBoard(req.chain,req.tier)}
function orderReady(order){return order.requirements.every(r=>availableCount(r)>=r.qty)}
function renderOrders(){
 const host=$("orders-grid");host.replaceChildren();
 const count=state.orders.length;$("orders-count").textContent=count+" aktive Bestellungen";
 if(!count){const p=document.createElement("div");p.className="empty-orders";p.textContent="Alle Gäste sind versorgt.";host.append(p);return}
 for(const order of state.orders){
  const card=document.createElement("article");card.className="order-card"+(order.special?" special-order":"");card.setAttribute("aria-label","Bestellung von "+order.customer.name);card.dataset.orderId=order.id;
  const head=document.createElement("div");head.className="order-head";
  const avatar=document.createElement("span");avatar.className="customer-avatar";avatar.style.background=order.customer.color;avatar.innerHTML='<svg viewBox="0 0 96 96" aria-hidden="true"><use href="./items.svg#'+(order.customer.art||"avatar-lena")+'"></use></svg>';
  const identity=document.createElement("div");identity.className="customer-identity";
  const name=document.createElement("div");name.className="customer-name";name.textContent=order.customer.name;
  const kind=document.createElement("div");kind.className="customer-kind";kind.textContent=order.customer.kind;
  identity.append(name,kind);head.append(avatar,identity);
  const quote=document.createElement("p");quote.className="customer-quote";quote.textContent=(order.special?"✦ "+order.bonusLabel+" · ":"")+"„"+order.customer.quote+"“";
  const needs=document.createElement("div");needs.className="order-needs";
  for(const req of order.requirements){
   const row=document.createElement("div");row.className="need-row";
   const art=document.createElement("div");art.className="need-art";art.innerHTML=iconMarkup(req.chain,req.tier);
   const copy=document.createElement("div");copy.className="need-copy";
   const title=document.createElement("b");title.textContent=itemName({chain:req.chain,tier:req.tier});
   const small=document.createElement("small");small.textContent="Menge "+Math.min(req.qty,availableCount(req))+" / "+req.qty;
   copy.append(title,small);
   const countEl=document.createElement("span");countEl.className="need-count";countEl.textContent=req.qty+"×";
   row.append(art,copy,countEl);needs.append(row);
  }
  const reward=document.createElement("div");reward.className="order-reward";reward.innerHTML='<span>●</span> +'+order.reward+' Münzen <span>★</span> +1';
  const deliver=document.createElement("button");deliver.className="order-deliver";deliver.type="button";deliver.textContent=orderReady(order)?"Bestellung abgeben":"Zutaten fehlen";deliver.disabled=!orderReady(order);deliver.addEventListener("click",()=>deliverOrder(order.id));
  card.append(head,quote,needs,reward,deliver);host.append(card);
 }
}
function renderBoard(){
 const host=$("merge-board"),fragment=document.createDocumentFragment();
 state.board.forEach((obj,index)=>{
  const cell=document.createElement("div");cell.className="cell "+(obj?obj.kind:"empty");cell.dataset.index=index;if(obj){cell.dataset.chain=obj.chain;cell.dataset.tier=obj.tier;cell.dataset.kind=obj.kind;}
  if(obj){
   const art=document.createElement("span");art.className="cell-art";art.innerHTML=iconMarkup(obj.chain,obj.tier,obj.kind==="producer");art.setAttribute("aria-hidden","true");
   cell.append(art);
   if(obj.kind==="producer"){
    const charge=document.createElement("span");charge.className="item-charge";charge.textContent=obj.charges+"×";
    const tier=document.createElement("span");tier.className="item-level";tier.textContent="E"+obj.tier;cell.append(charge,tier);
    if(obj.charges<obj.maxCharges&&obj.nextChargeAt){
     const timer=document.createElement("span");timer.className="item-timer";timer.textContent=countdown(obj.nextChargeAt-Date.now());cell.append(timer);
    }
    cell.setAttribute("aria-label",CHAINS[obj.chain].producer+", Stufe "+obj.tier+", "+obj.charges+" von "+obj.maxCharges+" Ladungen");
   }else{
    const tier=document.createElement("span");tier.className="item-level";tier.textContent="L"+obj.tier;cell.append(tier);
    cell.setAttribute("aria-label",itemName(obj)+", Stufe "+obj.tier);
   }
   if(index===selectedIndex)cell.classList.add("selected");
  }else cell.setAttribute("aria-label","Leeres Feld");
  fragment.append(cell);
 });
 host.replaceChildren(fragment);
}
function renderProducerLegend(){
 const host=$("producer-legend");host.replaceChildren();
 for(const chain of unlockedChains()){
  const producers=state.board.filter(x=>x?.kind==="producer"&&x.chain===chain);
  const charges=producers.reduce((n,p)=>n+p.charges,0);
  const cap=producers.reduce((n,p)=>n+p.maxCharges,0);
  const chip=document.createElement("div");chip.className="producer-chip";
  const art=document.createElement("span");art.className="chip-art";art.innerHTML=iconMarkup(chain,1,true);
  const copy=document.createElement("span");copy.className="producer-chip-copy";
  const title=document.createElement("b");title.textContent=CHAINS[chain].name;
  const small=document.createElement("small");small.textContent=producers.length+" Erzeuger · Stufe "+Math.max(1,...producers.map(p=>p.tier));
  copy.append(title,small);
  const pill=document.createElement("span");pill.className="charge-pill";pill.textContent=charges+"/"+cap;
  chip.append(art,copy,pill);host.append(chip);
 }
 if(!unlockedChains().length){host.textContent="Noch keine Erzeuger freigeschaltet."}
}
function renderSelection(){
 const obj=selectedIndex===null?null:state.board[selectedIndex];
 const sell=$("sell-button"),store=$("store-button");
 sell.disabled=!obj||obj.kind!=="item";store.disabled=!obj||obj.kind!=="item";
 if(!obj){$("selection-title").textContent="Wähle einen Gegenstand";$("selection-subtitle").textContent="Gegenstände antippen, verkaufen oder ins Lager legen."}
 else if(obj.kind==="producer"){$("selection-title").textContent=CHAINS[obj.chain].producer+" · Stufe "+obj.tier;const waiting=obj.charges<obj.maxCharges&&obj.nextChargeAt?" · nächste Ladung in "+countdown(obj.nextChargeAt-Date.now()):" · vollständig geladen";$("selection-subtitle").textContent=obj.charges+" von "+obj.maxCharges+" Ladungen verfügbar"+waiting+". Eine Produktion kostet 1 Energie."}
 else{$("selection-title").textContent=itemName(obj)+" · Stufe "+obj.tier;$("selection-subtitle").textContent="Verkaufswert: "+sellValue(obj)+" Münzen. Oder sichere ihn im Lager."}
 $("storage-count").textContent=state.storage.length+"/"+STORAGE_LIMIT;
}
function renderMap(){
 const host=$("map-levels");host.replaceChildren();
 for(let n=5;n<=100;n+=5){
  const node=document.createElement("article");node.className="milestone-card "+(state.level>=n?"reached":n<=Math.ceil(state.level/5)*5?"upcoming":"locked");
  const mark=document.createElement("span");mark.className="milestone-mark";mark.textContent=state.level>=n?"✦":"★";
  const copy=document.createElement("div");copy.className="milestone-copy";
  const title=document.createElement("b");title.textContent="Meilenstein · Level "+n;
  const desc=document.createElement("small");desc.textContent=state.level>=n?"Erreicht · +2 Sterne":n===Math.ceil(state.level/5)*5?"Dein nächstes großes Ziel":"Wird mit deinem Restaurant freigeschaltet";
  copy.append(title,desc);const tag=document.createElement("span");tag.className="milestone-status";tag.textContent=state.level>=n?"ERREICHT":n===Math.ceil(state.level/5)*5?"ALS NÄCHSTES":"GESPERRT";
  node.append(mark,copy,tag);host.append(node);
 }
 $("map-completed").textContent=state.level;$("map-percent").textContent=state.level+"/100";
 const scroll=document.querySelector(".map-scroll");requestAnimationFrame(()=>{scroll.scrollTop=Math.max(0,scroll.scrollHeight-scroll.clientHeight)});
}
function renderRenovations(){
 renderRestaurantScene();
 const host=$("renovation-list");host.replaceChildren();
 RENOVATIONS.forEach((area,index)=>{
  const [id,icon,name,desc,unlock,cost]=area;const aliases={flowers:["garden"],finish:["dining"],lighting:["bar"]};const done=state.renovations.includes(id)||(aliases[id]||[]).some(x=>state.renovations.includes(x));const available=state.level>=unlock;
  const card=document.createElement("div");card.className="reno-card";
  const image=document.createElement("div");image.className="reno-icon";image.textContent=icon;
  const copy=document.createElement("div");copy.className="reno-copy";
  const title=document.createElement("b");title.textContent=name;
  const detail=document.createElement("p");detail.textContent=done?"Wiederhergestellt · Candela wird schöner.":desc;
  copy.append(title,detail);
  const button=document.createElement("button");button.className="reno-button";button.textContent=done?"✓ Fertig":available?"★ "+cost: "🔒 Level "+unlock;
  button.disabled=done||!available;button.addEventListener("click",()=>{
   if(state.stars<cost){toast("Dir fehlen noch "+(cost-state.stars)+" Sterne.");return}
   state.stars-=cost;state.renovations.push(id);save();renderAll();toast(name+" wurde erneuert!");
  });
  card.append(image,copy,button);host.append(card);
 });
}
function renderRestaurantScene(){
 const root=$("restaurant-art");
 const restored=new Set(state.renovations||[]);
 const aliases={flowers:["garden"],finish:["dining"],lighting:["bar"]};
 const has=id=>restored.has(id)||(aliases[id]||[]).some(old=>restored.has(old));
 const layers={facade:has("facade"),windows:has("windows"),sign:has("sign"),lighting:has("lighting"),flowers:has("flowers"),terrace:has("terrace"),finish:has("finish")||has("kitchen")||has("bar")||has("salon")};
 Object.entries(layers).forEach(([name,on])=>document.querySelectorAll(".layer-"+name).forEach(el=>el.classList.toggle("restored",on)));
 const count=RENOVATIONS.filter(([id])=>has(id)).length;
 root.dataset.stage=count;
 const title=count===0?"Ein kleiner Anfang":count<3?"Der Laden erwacht":count<6?"Candela öffnet seine Türen":count<9?"Ein Lieblingsort in Heidelberg":"Das Candela erstrahlt";
 const copy=count===0?"Ein kleiner, verlassener Laden wartet auf eine zweite Chance.":count<3?"Die ersten Reparaturen sind geschafft. Aus dem alten Laden wird wieder ein Restaurant.":count<6?"Licht, Blumen und Gäste kehren in die Altstadtgasse zurück.":count<9?"Die Nachbarschaft kennt Candela. Innen wird es immer gemütlicher.":"Ein besonderer Ort mitten in Heidelberg – gemeinsam aufgebaut.";
 const titleEl=$("restaurant-stage-title"),copyEl=$("restaurant-stage-copy"),badge=$("restaurant-stage-badge");
 if(titleEl)titleEl.textContent=title;if(copyEl)copyEl.textContent=copy;
 if(badge)badge.textContent=count===0?"GESCHLOSSEN":count+"/10 AUSBAUTEN";
}
function renderAll(){renderResources();renderStory();renderOrders();renderBoard();renderSelection();renderProducerLegend();renderRestaurantScene()}
function toast(message){
 const el=$("toast");el.textContent=message;el.classList.add("show");
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),1900);
}
function showModal(title,body,kicker="CANDELA",actions=[{label:"Weiter",run:closeModal}]){
 $("dialog-title").textContent=title;$("dialog-body").innerHTML=body;$("dialog-kicker").textContent=kicker;
 const host=$("dialog-actions");host.replaceChildren();
 actions.forEach(action=>{
  const button=document.createElement("button");button.className="dialog-action"+(action.secondary?" secondary":"");button.type="button";button.textContent=action.label;
  button.addEventListener("click",()=>action.run?.());host.append(button);
 });
 modalOpen=true;$("modal-backdrop").classList.add("open");$("modal-backdrop").setAttribute("aria-hidden","false");
}
function closeModal(){modalOpen=false;$("modal-backdrop").classList.remove("open");$("modal-backdrop").setAttribute("aria-hidden","true")}
function dismissModal(){closeModal()}
function showStory(){
 const story=STORY.find(s=>s.at===state.level)||currentStory();state.storySeen.push(state.level);save();
 showModal(story.title,"<p>"+story.body+"</p>","GESCHICHTE · "+story.chapter,[{label:"Weiter",run:closeModal}]);
}
function switchView(name){
 document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
 document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
 if(name==="map")renderMap();if(name==="restaurant")renderRenovations();
 window.scrollTo({top:0,behavior:"smooth"});
}
function producerRecharge(p){
 return PRODUCER_RECHARGE[p.tier]||18000;
}
function countdown(ms){
 const seconds=Math.max(0,Math.ceil(ms/1000));
 return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
}
function produce(index){
 const p=state.board[index];if(!p||p.kind!=="producer")return;
 refreshEnergy();
 if(state.energy<1){toast("Deine Energie lädt sich wieder auf.");renderResources();return}
 if(p.charges<1){toast("Erzeuger erschöpft. Die nächste Ladung kommt in Kürze.");return}
 if(emptySlot()<0){toast("Deine Küche ist voll. Führe erst Gegenstände zusammen oder nutze dein Lager.");return}
 state.energy--;state.energyAt=state.energy===MAX_ENERGY?Date.now():state.energyAt;
 p.charges--;
 if(p.charges<p.maxCharges&&!p.nextChargeAt)p.nextChargeAt=Date.now()+producerRecharge(p);
 const roll=Math.random(),tier=p.tier===1?1:p.tier===2?(roll<.78?1:2):(roll<.62?1:roll<.93?2:3);
 const output=makeItem(p.chain,tier);const target=emptySlot();state.board[target]=output;
 save();renderAll();
 const cell=$("merge-board").children[target];if(cell)cell.classList.add("merge-pop");
 if(navigator.vibrate)navigator.vibrate(12);
 toast(itemName(output)+" erhalten · −1 Energie");
}
function sellValue(item){return 5*item.tier+Math.pow(item.tier,2)*2}
function sellSelected(){
 if(selectedIndex===null)return;const item=state.board[selectedIndex];if(!item||item.kind!=="item")return;
 const value=sellValue(item);state.board[selectedIndex]=null;selectedIndex=null;state.coins+=value;placePendingProducers();save();renderAll();toast("Verkauft · +"+value+" Münzen");
}
function storeSelected(){
 if(selectedIndex===null)return;const item=state.board[selectedIndex];if(!item||item.kind!=="item")return;
 if(state.storage.length>=STORAGE_LIMIT){toast("Dein Lager ist voll.");return}
 state.storage.push(item);state.board[selectedIndex]=null;selectedIndex=null;placePendingProducers();save();renderAll();toast(itemName(item)+" eingelagert.");
}
function openStorage(){
 const body=document.createElement("div");body.className="storage-list";
 if(!state.storage.length){body.innerHTML='<p>Dein Lager ist noch leer. Hier kannst du wichtige Gegenstände sicher aufbewahren.</p>';showModal("Dein Lager",body.innerHTML,"VORRATSKAMMER");return}
 state.storage.forEach((item,index)=>{
  const row=document.createElement("div");row.className="storage-row";
  const art=document.createElement("span");art.className="cell-art";art.innerHTML=iconMarkup(item.chain,item.tier);
  const label=document.createElement("span");label.textContent=itemName(item)+" · Stufe "+item.tier;
  const btn=document.createElement("button");btn.textContent="Zurücklegen";btn.addEventListener("click",()=>{
   if(emptySlot()<0){toast("Kein freies Feld. Räume zuerst deine Küche auf.");return}
   state.board[emptySlot()]=state.storage.splice(index,1)[0];save();closeModal();renderAll();
  });
  row.append(art,label,btn);body.append(row);
 });
 showModal("Dein Lager",body.outerHTML,"VORRATSKAMMER");
 const rows=$("dialog-body").querySelectorAll(".storage-row button");
 rows.forEach((btn,index)=>btn.addEventListener("click",()=>{
  if(emptySlot()<0){toast("Kein freies Feld. Räume zuerst deine Küche auf.");return}
  state.board[emptySlot()]=state.storage.splice(index,1)[0];save();closeModal();renderAll();
 }));
}
function consumeRequirement(req){
 let remaining=req.qty;
 for(let i=0;i<state.board.length&&remaining>0;i++){
  const item=state.board[i];
  if(item?.kind==="item"&&item.chain===req.chain&&item.tier===req.tier){state.board[i]=null;remaining--}
 }
}
function deliverOrder(orderId){
 const order=state.orders.find(o=>o.id===orderId);if(!order)return;
 if(!orderReady(order)){toast("Für diese Bestellung fehlen noch Zutaten.");return}
 order.requirements.forEach(consumeRequirement);
 state.coins+=order.reward;state.stars++;state.xp+=12+order.requirements.reduce((n,r)=>n+r.tier*2,0);
 state.totalOrders++;state.completedOrders++;state.orders=state.orders.filter(o=>o.id!==orderId);
 const oldLevel=state.level;const leveled=advanceRevenueProgress(order.reward);
 save();renderAll();toast("Bestellung erfüllt · +"+order.reward+" Münzen · +1 Stern");
 if(leveled){
  const milestone=Math.floor(state.level/5)*5;
  const checkpoint=milestone>=5&&!state.milestonesSeen.includes(milestone);
  const story=STORY.find(item=>item.at>oldLevel&&item.at<=state.level&&!state.storySeen.includes(item.at));
  if(checkpoint)state.milestonesSeen.push(milestone);
  if(story)state.storySeen.push(story.at);
  if(checkpoint||story){
   save();
   const heading=checkpoint?"Ein neuer Meilenstein!":story.title;
   const body=(checkpoint?'<p>Das Candela wächst weiter. Dein Gesamtumsatz hat Level '+state.level+' erreicht. Du erhältst zwei zusätzliche Sterne und neue Möglichkeiten.</p>':"")+(story?"<p>"+story.body+"</p>":"");
   showModal(heading,body,checkpoint?"RESTAURANT-ENTWICKLUNG":"NEUES KAPITEL");
  }
 }
}
function mergeOrMove(from,to){
 if(from===to||from<0||to<0||state.level>=101)return;
 const a=state.board[from],b=state.board[to];if(!a)return;
 if(!b){state.board[to]=a;state.board[from]=null;selectedIndex=to;placePendingProducers();save();renderAll();return}
 if(a.kind===b.kind&&a.chain===b.chain&&a.tier===b.tier){
  if(a.kind==="item"){
   state.board[from]=null;
   if(a.tier<8){state.board[to]=makeItem(a.chain,a.tier+1);state.xp+=4;toast("Zusammengeführt: "+itemName(state.board[to]));}
   else{state.board[to]=null;state.coins+=60;state.xp+=10;toast("Meisterstück! +60 Münzen");}
  }else{
   if(a.tier>=3){toast("Dieser Erzeuger hat bereits seine höchste Stufe.");return}
   state.board[from]=null;state.board[to]=makeProducer(a.chain,a.tier+1);state.xp+=10;
   toast(CHAINS[a.chain].producer+" verbessert · Stufe "+(a.tier+1));
  }
  selectedIndex=to;placePendingProducers();save();renderAll();
  const cell=$("merge-board").children[to];if(cell)cell.classList.add("merge-pop");
 }else{
  state.board[from]=b;state.board[to]=a;selectedIndex=to;save();renderBoard();renderSelection();
 }
}
function onCellTap(index){
 const obj=state.board[index];if(!obj){selectedIndex=null;renderSelection();renderBoard();return}
 if(obj.kind==="producer"){selectedIndex=index;produce(index);return}
 selectedIndex=selectedIndex===index?null:index;renderBoard();renderSelection();
}
function startDrag(e){
 const tile=e.target.closest(".cell");if(!tile||modalOpen)return;
 const index=Number(tile.dataset.index);if(!state.board[index])return;
 e.preventDefault();drag={from:index,x:e.clientX,y:e.clientY,moved:false,ghost:null};
 tile.classList.add("drag-source");
}
function moveDrag(e){
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&(Math.abs(dx)+Math.abs(dy)>7)){
  drag.moved=true;
  const item=state.board[drag.from];const ghost=document.createElement("div");ghost.className="drag-ghost";
  ghost.innerHTML=iconMarkup(item.chain,item.tier,item.kind==="producer");document.body.append(ghost);drag.ghost=ghost;
 }
 if(drag.moved&&drag.ghost){drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px"}
}
function endDrag(e){
 if(!drag)return;
 const active=drag;const src=$("merge-board").querySelector('[data-index="'+active.from+'"]');
 const targetEl=document.elementFromPoint(e.clientX,e.clientY);
 const targetCell=targetEl?.closest(".cell");const orderCard=targetEl?.closest(".order-card");
 const to=targetCell?Number(targetCell.dataset.index):-1;
 if(active.ghost)active.ghost.remove();if(src)src.classList.remove("drag-source");drag=null;
 if(active.moved){
  if(to>=0)mergeOrMove(active.from,to);
  else if(orderCard)deliverOrder(Number(orderCard.dataset.orderId));
 }else onCellTap(active.from);
}
function cancelDrag(){if(drag?.ghost)drag.ghost.remove();drag=null;renderBoard()}
function boot(){
 const loaded=load();
 if(!loaded){
  state=freshState();
  startLevel(1,true);
  showModal("Willkommen im Candela","<p>Die Küche erwacht wieder zum Leben. Kombiniere Zutaten, verbessere deine Erzeuger und erfülle die Wünsche deiner Gäste.</p>","DEIN NEUANFANG");
 }else{
  refreshEnergy();unlockProducers();placePendingProducers();
  if(!state.orders.length)prepareOrders();
  save();renderAll();
 }
 $("merge-board").addEventListener("pointerdown",startDrag);
 document.addEventListener("pointermove",moveDrag,{passive:false});
 document.addEventListener("pointerup",endDrag);
 document.addEventListener("pointercancel",cancelDrag);
 $("sell-button").addEventListener("click",sellSelected);
 $("store-button").addEventListener("click",storeSelected);
 $("storage-button").addEventListener("click",openStorage);
 $("story-open").addEventListener("click",showStory);
 $("dialog-close").addEventListener("click",dismissModal);
 $("modal-backdrop").addEventListener("click",e=>{if(e.target===$("modal-backdrop"))dismissModal()});
 document.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>switchView(button.dataset.view)));
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modalOpen)dismissModal()});
 document.addEventListener("dblclick",e=>e.preventDefault(),{passive:false});
 for(const type of ["gesturestart","gesturechange","gestureend"])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
 setInterval(()=>{
  const beforeEnergy=state.energy;
  const beforeCharges=state.board.map(p=>p?.kind==="producer"?p.charges:null).join(",");
  refreshEnergy();renderResources();
  if(beforeEnergy!==state.energy)save();
  const afterCharges=state.board.map(p=>p?.kind==="producer"?p.charges:null).join(",");
  if(beforeCharges!==afterCharges){renderBoard();renderProducerLegend();renderOrders();renderSelection();save()}
 },1000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshEnergy();renderAll();save()}});
}
boot();
})();