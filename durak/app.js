import {royalCourt,engravedAce} from "./card-art.js?v=401";
import * as Engine from "./engine.js";
import {chooseAction} from "./ai.js";
import {loadProfile,saveProfile,loadGame,saveGame,clearGame,loadSeries,saveSeries} from "./storage.js";

const $ = id => document.getElementById(id);
const ui = {
  home:$("homeScreen"), game:$("gameScreen"), modal:$("modal"),
  opponents:$("opponents"), pairs:$("tableCards"), hand:$("playerHand"),
  actions:$("gameActions"), status:$("gameStatus"), badge:$("turnBadge"),
  discardCount:$("discardCount"), trump:$("trumpCard"),
  profileName:$("profileName"), gameMode:$("gameMode"), playerCount:$("playerCount"),
  difficulty:$("difficulty"), variant:$("variant"), resume:$("resumeGame")
};
const botProfiles = [
  {name:"Mira",personality:"strategic"},
  {name:"Viktor",personality:"bold"},
  {name:"Noah",personality:"careful"}
];
let profile = loadProfile();
let game = null;
let series = loadSeries();
let selectedCard = null;
let targetIndex = 0;
const handSeen = new Set();
let aiTimer = 0;
let actionMessage = "";
let actionMessageTimer = 0;
let pickupEvent = null, renderedPickup = null;
let pickupTimer = 0;
let savedResult = false;
const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const tableStage = document.querySelector(".table-stage");
tableStage.insertBefore(ui.opponents, tableStage.querySelector(".table-glow"));

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0,2)).toUpperCase();
}
function modeName(value) {
  return value === "tournament" ? "Turnier" : "Einzelpartie";
}
function setProfileFromForm() {
  profile.name = (ui.profileName.value || "Spieler").replace(/[<>]/g,"").trim().slice(0,18) || "Spieler";
  profile.mode = ui.gameMode.value;
  profile.players = Number(ui.playerCount.value);
  profile.difficulty = ui.difficulty.value;
  profile.variant = ui.variant.value;
  saveProfile(profile);
}
function renderHome() {
  document.body.classList.remove("in-game");
  ui.home.classList.remove("hidden");
  ui.game.classList.add("hidden");
  ui.profileName.value = profile.name;
  ui.gameMode.value = profile.mode;
  ui.playerCount.value = String(profile.players);
  ui.difficulty.value = profile.difficulty;
  ui.variant.value = profile.variant;
  ui.resume.classList.toggle("hidden", !loadGame());
  $("statGames").textContent = String(profile.games);
  $("statWins").textContent = String(profile.wins);
  $("statStreak").textContent = String(profile.bestStreak);
  $("profileInitials").textContent = initials(profile.name);
  renderCover();
}
const symbolPaths={"♠":"M50 10C32 31 12 41 12 60Q12 84 39 80L34 96H66L61 80Q88 84 88 60C88 41 68 31 50 10Z","♥":"M50 92C14 63 5 45 12 26Q25 4 50 28Q75 4 88 26C95 45 86 63 50 92Z","♦":"M50 3L85 50L50 97L15 50Z","♣":"M50 14C28 14 25 36 35 47C5 35 1 77 25 80Q37 83 44 72L35 96H65L56 72Q65 83 77 80C101 77 95 35 65 47C75 36 72 14 50 14Z"};
function suitMark(suit,cls=""){return '<svg class="'+cls+'" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="'+symbolPaths[suit]+'"/></svg>';}
function pips(rank,suit){
 const n=Number(rank);if(n===14)return engravedAce(symbolPaths[suit]);if(n>10)return royalCourt(n,suit,symbolPaths[suit]);
 const coords={6:[[22,20],[78,20],[22,50],[78,50],[22,80],[78,80]],7:[[22,20],[78,20],[22,50],[78,50],[22,80],[78,80],[50,35]],8:[[22,20],[78,20],[22,50],[78,50],[22,80],[78,80],[50,35],[50,65]],9:[[22,15],[78,15],[22,37],[78,37],[22,63],[78,63],[22,85],[78,85],[50,50]],10:[[22,15],[78,15],[22,37],[78,37],[22,63],[78,63],[22,85],[78,85],[50,24],[50,76]]};
 return '<span class="pips">'+(coords[n]||[[50,50]]).map(([x,y])=>'<span style="left:'+x+'%;top:'+y+'%;--pip-turn:'+(y>57?'180deg':'0deg')+'">'+suitMark(suit)+'</span>').join('')+'</span>';
}
function cardFace(card,extraClass=""){
 const red=card.suit==="♥"||card.suit==="♦", rank=Engine.rankText(card.rank);
 return '<span class="playing-card '+(red?'red ':'')+(card.rank>10&&card.rank<14?'court-card ':card.rank===14?'ace-card ':'number-card ')+extraClass+'"><span class="card-corner card-top"><b>'+rank+'</b>'+suitMark(card.suit)+'</span><span class="card-center">'+pips(card.rank,card.suit)+'</span><span class="card-corner card-bottom"><b>'+rank+'</b>'+suitMark(card.suit)+'</span></span>';
}
function renderCover(){
 const saved=loadGame()?.game;const fallback=[{rank:13,suit:"♥"},{rank:14,suit:"♠"},{rank:10,suit:"♦"}];
 const cards=saved?.players[0]?.hand.slice(0,3)||fallback;
 $("coverCards").innerHTML=cards.map((c,i)=>'<div class="cover-card" style="--i:'+i+'">'+cardFace(c)+'</div>').join("");
 document.documentElement.dataset.tableTheme=profile.tableTheme;
}
function isHumanTurn() { return !!game && Engine.currentActor(game) === 0; }
function selectedCardData() {
  return game && selectedCard ? game.players[0].hand.find(card => card.id === selectedCard) : null;
}
function pairTarget() {
  if (!game) return null;
  if (game.table[targetIndex] && !game.table[targetIndex].defense) return targetIndex;
  const first = Engine.openPairs(game)[0];
  targetIndex = first ? first.index : -1;
  return targetIndex;
}
function seatPosition(index) {
  return game.players.length === 2 ? "north" : game.players.length === 3 ? (index === 1 ? "west" : "east") : (index === 1 ? "west" : index === 2 ? "north" : "east");
}
function renderSeats() {
 const bots=game.players.map((player,index)=>({player,index})).filter(x=>x.index!==0);
 const live=new Set();
 for(const {player,index} of bots){
  const seat=seatPosition(index);live.add(seat);let node=ui.opponents.querySelector(".seat-"+seat);
  if(!node){node=document.createElement("div");node.className="opponent-seat seat-"+seat;node.innerHTML='<div class="opponent-person"><div class="opponent-avatar"></div><div class="opponent-info"><b></b><span></span></div></div><div class="opponent-fan"></div><span class="seat-light"></span>';ui.opponents.append(node);}
  node.classList.toggle("active",Engine.currentActor(game)===index);
  node.classList.toggle("attacking",game.attacker===index);node.classList.toggle("defending",game.defender===index);
  node.querySelector(".opponent-avatar").textContent=initials(player.name);
  node.querySelector(".opponent-info b").textContent=player.name;node.querySelector(".opponent-info span").textContent=player.hand.length+(player.hand.length===1?" Karte":" Karten");node.dataset.role=game.attacker===index?"Angriff":game.defender===index?"Abwehr":"";node.querySelector(".opponent-person").dataset.role=node.dataset.role;
  const fan=node.querySelector(".opponent-fan"),backs=Math.min(7,player.hand.length);
  fan.className="opponent-fan card-back-"+profile.cardBack;fan.setAttribute("aria-label",player.hand.length+" verdeckte Handkarten");
  while(fan.children.length>backs)fan.lastElementChild.remove();
  for(let i=0;i<backs;i++){const card=fan.children[i]||fan.appendChild(document.createElement("i"));card.style.setProperty("--fan-index",i);card.style.setProperty("--fan-count",backs);card.dataset.owner=index;}
 }
 for(const node of [...ui.opponents.children])if(![...live].some(p=>node.classList.contains("seat-"+p)))node.remove();
}
function cardOrigin(index){return index===0?"from-human":"from-"+seatPosition(index);}
const visual={hands:[],pairs:new Map(),mode:"resume",busyUntil:0,timer:0,flights:new Set()};
function rect(node){if(!node)return null;const r=node.getBoundingClientRect();return r.width&&r.height?{x:r.left,y:r.top,w:r.width,h:r.height}:null;}
function center(r){return {x:r.x+r.w/2,y:r.y+r.h/2};}
function snapshot(){
 const cards=new Map(), seats=new Map(), pairs=new Map();
 for(const n of ui.hand.querySelectorAll("[data-card-id]"))cards.set(n.dataset.cardId,rect(n));
 for(const n of ui.opponents.querySelectorAll(".opponent-fan")){const idx=Number(n.querySelector("i")?.dataset.owner);if(Number.isFinite(idx))seats.set(idx,rect(n.lastElementChild)||rect(n));}
 for(const n of ui.pairs.querySelectorAll("[data-card-id]"))pairs.set(n.dataset.cardId,rect(n));
 return {cards,seats,pairs,deck:rect($("deckArt")),discard:rect(document.querySelector(".mini-discard"))};
}
function cancelVisual(){
 clearTimeout(visual.timer);visual.busyUntil=0;visual.hands=[];visual.mode="resume";visual.pairs.clear();for(const f of visual.flights){f.animation?.cancel();f.remove();}visual.flights.clear();document.querySelectorAll(".awaiting-card").forEach(n=>n.classList.remove("awaiting-card"));
}
function visualBusy(){return performance.now()<visual.busyUntil;}
function lockVisual(until){
 if(reducedMotion||until<1)return;
 visual.busyUntil=Math.max(visual.busyUntil,performance.now()+until);
 clearTimeout(visual.timer);visual.timer=setTimeout(()=>{visual.busyUntil=0;if(game&&!game.done)renderControls();},Math.max(0,visual.busyUntil-performance.now())+15);
}
function flyPhysical(from,to,card,{delay=0,duration=420,back=false,flip=false,hide=null,angle=0,land=false}={}){
 if(!from||!to||reducedMotion){return 0;}
 const a=center(from),b=center(to),x=b.x-a.x,y=b.y-a.y,w=to.w,h=to.h,sx=Math.max(.35,from.w/w),sy=Math.max(.35,from.h/h);
 const ghost=document.createElement("div");ghost.className="physical-card";ghost.style.cssText="left:"+(a.x-w/2)+"px;top:"+(a.y-h/2)+"px;width:"+w+"px;height:"+h+"px;";
 ghost.innerHTML='<div class="physical-card-inner"><div class="physical-front">'+(card?cardFace(card):'<span class="physical-back card-back-'+profile.cardBack+'"></span>')+'</div><div class="physical-reverse"><span class="physical-back card-back-'+profile.cardBack+'"></span></div></div>';
 const inner=ghost.firstElementChild;if(back)inner.style.transform="rotateY(180deg)";
 if(hide)hide.classList.add("awaiting-card");
 document.body.append(ghost);visual.flights.add(ghost);
 const bend=Math.min(34,Math.hypot(x,y)*.19);
 const animation=ghost.animate([{transform:'translate(0,0) rotateZ('+angle+'deg) scale('+sx+','+sy+')',opacity:1},{transform:'translate('+x*.24+'px,'+(y*.24-bend)+'px) rotateZ('+(-angle*.55+7)+'deg) scale(1.04)',offset:.34},{transform:'translate('+x*.92+'px,'+(y*.92-5)+'px) rotateZ(2deg) scale(1.025)',offset:.81},{transform:'translate('+x+'px,'+y+'px) rotateZ(0deg) scale(1)',opacity:1}],{delay,duration,easing:'cubic-bezier(.18,.62,.22,1)',fill:'both'});
 ghost.animation=animation;
 if(flip)inner.animate([{transform:'rotateY(180deg)'},{transform:'rotateY(180deg)',offset:.27},{transform:'rotateY(0deg)',offset:.73},{transform:'rotateY(0deg)'}],{delay,duration,easing:'ease-in-out',fill:'both'});
 let cleaned=false;const clean=()=>{if(cleaned)return;cleaned=true;ghost.remove();visual.flights.delete(ghost);if(hide?.isConnected){hide.classList.remove("awaiting-card");if(land)hide.animate([{filter:'brightness(1.24)',scale:'1.045'},{filter:'brightness(1)',scale:'1'}],{duration:140,easing:'ease-out'});}};
 animation.onfinish=animation.oncancel=clean;return delay+duration;
}
function pairCardMap(){const map=new Map();for(const pair of game.table){map.set(pair.attack.id,{card:pair.attack,actor:pair.attackerIndex??game.attacker});if(pair.defense)map.set(pair.defense.id,{card:pair.defense,actor:pair.defendedBy??game.defender});}return map;}
function animateTransition(old){
 const dealing=visual.mode==="deal",resuming=visual.mode==="resume",next=pairCardMap(),live=snapshot(),oldHands=visual.hands,oldPair=visual.pairs;
 let longest=0,sequence=0;
 const fromDeck=old.deck||live.deck;
 if(!resuming&&!reducedMotion){
  // Move persisted table cards smoothly if new pairs change their positions.
  for(const node of ui.pairs.querySelectorAll("[data-card-id]")){const id=node.dataset.cardId,info=next.get(id),to=rect(node),before=old.pairs.get(id);
   if(before&&to){const a=center(before),b=center(to);if(Math.hypot(a.x-b.x,a.y-b.y)>4)longest=Math.max(longest,flyPhysical(before,to,info.card,{duration:240,hide:node,angle:0}));}
   else if(info&&to){const actor=info.actor,from=actor===0?old.cards.get(id)||rect(ui.hand):old.seats.get(actor)||rect(ui.opponents.querySelector(".seat-"+seatPosition(actor)));longest=Math.max(longest,flyPhysical(from,to,info.card,{duration:430,hide:node,flip:actor!==0,back:actor!==0,angle:actor===0?8:-18,land:true}));}
  }
  // Existing table cards collect from their real positions, not a fictional center.
  if(pickupEvent&&renderedPickup!==pickupEvent){renderedPickup=pickupEvent;const event=pickupEvent;
   for(const [index,card] of event.cards.entries()){const from=old.pairs.get(card.id);let to=null,hide=null;
    if(event.kind==="discard"){to=live.discard;if(to)to={...to,x:to.x+(index%3)*1.6,y:to.y-(index%4)*1.6};}
    else if(event.playerIndex===0){hide=ui.hand.querySelector('[data-card-id="'+card.id+'"]');to=rect(hide)||rect(ui.hand);}
    else{to=live.seats.get(event.playerIndex)||rect(ui.opponents.querySelector(".seat-"+seatPosition(event.playerIndex)));}
    longest=Math.max(longest,flyPhysical(from,to,card,{duration:440,delay:index*42,hide,angle:index%2?7:-9,land:!!hide}));}
  }
  // Newly drawn cards: face-down from real deck, turn face-up only for user.
  const cardsBySeat=game.players.map((player,i)=>player.hand.filter(c=>dealing||!oldHands[i]?.has(c.id)&&!oldPair.has(c.id)));
  const max=Math.max(0,...cardsBySeat.map(c=>c.length));
  for(let n=0;n<max;n++)for(let i=0;i<cardsBySeat.length;i++){const card=cardsBySeat[i][n];if(!card)continue;
   const node=i===0?ui.hand.querySelector('[data-card-id="'+card.id+'"]'):null,fan=i?ui.opponents.querySelector(".seat-"+seatPosition(i)+" .opponent-fan"):null;
   const fanCard=fan?.children[Math.min(fan.children.length-1,Math.max(0,fan.children.length-cardsBySeat[i].length+n))];
   const to=rect(node)||rect(fanCard)||live.seats.get(i);
   const delay=(dealing?0:pickupEvent?Math.min(longest,560):0)+sequence++*(dealing?38:55);
   longest=Math.max(longest,flyPhysical(fromDeck,to,i===0?card:null,{delay,duration:dealing?385:370,hide:node||fanCard,back:true,flip:i===0,angle:i%2?13:-13,land:!!node}));
  }
 }
 visual.hands=game.players.map(p=>new Set(p.hand.map(c=>c.id)));visual.pairs=next;visual.mode="live";pickupEvent=null;
 lockVisual(longest);
}
function renderPairs() {
  const existing = new Map(Array.from(ui.pairs.querySelectorAll(".pair-slot")).map(node=>[node.dataset.pairId,node]));
  const liveIds = new Set();
  if (!game.table.length) {
    ui.pairs.innerHTML = '<div class="table-empty"><span class="empty-sigil">✦</span><span>Die Tischmitte</span></div>';
    return;
  }
  ui.pairs.querySelector(".table-empty")?.remove();
  game.table.forEach((pair,index) => {
    liveIds.add(pair.id);
    let node = existing.get(pair.id);
    if (!node) {
      const attackOrigin = cardOrigin(pair.attackerIndex ?? game.attacker);
      ui.pairs.insertAdjacentHTML("beforeend",
        '<button class="pair-slot uncovered" data-pair-id="' + escapeHTML(pair.id) + '" data-pair-index="' + index + '" type="button" aria-label="Angriff ' + (index+1) + ' offen">' +
        '<span class="pair-attack card-flight ' + attackOrigin + '" data-card-id="'+pair.attack.id+'">' + cardFace(pair.attack) + '</span></button>');
      node = Array.from(ui.pairs.querySelectorAll(".pair-slot")).find(el=>el.dataset.pairId===pair.id);

    }
    if (!node) return;
    node.dataset.pairIndex = String(index);
    node.classList.toggle("chosen",pairTarget()===index);
    node.classList.toggle("beaten",!!pair.defense);
    node.classList.toggle("uncovered",!pair.defense);
    if (pair.defense && !node.querySelector(".pair-defense")) {
      const defenseOrigin = cardOrigin(pair.defendedBy ?? game.defender);
      node.insertAdjacentHTML("beforeend",'<span class="pair-defense card-flight ' + defenseOrigin + '" data-card-id="'+pair.defense.id+'">' + cardFace(pair.defense) + '</span>');

    }
  });
  for (const [id,node] of existing) if (!liveIds.has(id)) node.remove();
}
function renderHand() {
 const hand=Engine.sortHand(game.players[0].hand.slice()), existing=new Map([...ui.hand.children].map(node=>[node.dataset.cardId,node]));
 ui.hand.classList.toggle("crowded",hand.length>9);
 for(const [id,node] of existing)if(!hand.some(c=>c.id===id))node.remove();
 hand.forEach((card,index)=>{
  let node=existing.get(card.id); const selected=card.id===selectedCard;
  if(!node){node=document.createElement("button");node.type="button";node.className="hand-card";node.dataset.cardId=card.id;node.innerHTML=cardFace(card);node.setAttribute("aria-label",Engine.cardName(card));handSeen.add(card.id);node.style.setProperty("--deal-delay",(index*52)+"ms");}
  const legal=isHumanTurn()&&(game.phase==="attack"?Engine.legalAttacks(game,0).some(c=>c.id===card.id):Engine.legalDefenses(game,0,pairTarget()).some(c=>c.card.id===card.id)||(game.variant==="perevodnoy"&&Engine.canTransfer(game,0,card.id)));
  node.classList.toggle("legal",!!legal);node.classList.toggle("selected",selected);node.setAttribute("aria-pressed",selected);node.style.setProperty("--card-rotation",((index-(hand.length-1)/2)*1.7)+"deg");if(ui.hand.children[index]!==node)ui.hand.insertBefore(node,ui.hand.children[index]||null);
 });
 $("handCount").textContent=hand.length+" KARTEN";$("humanAvatar").textContent=initials(profile.name);$("humanName").textContent=profile.name;
}
const glyphs={attack:"M4 20L20 4M8 4h12v12",finish:"M4 12l5 5L20 6",defend:"M12 3l8 3v7c0 4-4 7-8 9-4-2-8-5-8-9V6z",transfer:"M4 7h15l-5-5m5 5-5 5M20 17H5l5 5m-5-5 5-5",take:"M12 3v16m-7-7 7 7 7-7"};
function controlButton(action,label,kind,disabled) {
 return '<button type="button" class="action-button '+kind+'" data-action="'+action+'" '+(disabled?'disabled':'')+'><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[action]+'"/></svg><span>'+label+'</span></button>';
}
function renderControls(){
 const human=Engine.currentActor(game)===0&&!visualBusy(), card=selectedCardData(), attack=game.phase==="attack", defense=game.phase==="defend", index=pairTarget();
 const buttons=[controlButton("attack","Angreifen","primary",!(human&&attack&&card&&Engine.legalAttacks(game,0).some(c=>c.id===card.id))),controlButton("finish","Beenden","secondary",!(human&&attack&&game.table.length&&!Engine.openPairs(game).length)),controlButton("defend","Abwehren","primary",!(human&&defense&&card&&Engine.legalDefenses(game,0,index).some(c=>c.card.id===card.id)))];
 if(game.variant==="perevodnoy")buttons.push(controlButton("transfer","Schieben","secondary",!(human&&defense&&card&&Engine.canTransfer(game,0,card.id))));
 buttons.push(controlButton("take","Aufnehmen","danger",!(human&&defense&&game.table.length)));
 const key=game.variant==="perevodnoy"?"transfer":"classic";
 if(ui.actions.dataset.variant!==key||ui.actions.children.length!==buttons.length){ui.actions.innerHTML=buttons.join("");ui.actions.dataset.variant=key;}
 else { const template=document.createElement("template");template.innerHTML=buttons.join("");[...template.content.children].forEach((next,i)=>{ui.actions.children[i].disabled=next.disabled;});}
 ui.actions.dataset.phase=game.phase;
}
function renderStageInfo() {
  const total = Engine.deckCount(game);
  $("deckNumber").textContent = total;
  $("deckArt").className="mini-deck card-back-"+profile.cardBack;
  $("deckArt").style.setProperty("--stack-depth",Math.min(10,Math.ceil(total/3))+"px");$("deckArt").classList.toggle("depleted",!total);document.querySelector(".mini-discard").style.setProperty("--stack-depth",Math.min(11,Math.ceil(game.discard.length/3))+"px");document.querySelector(".mini-discard").classList.toggle("depleted",!game.discard.length);
  ui.discardCount.textContent = game.discard.length + " abgelegt";
  ui.trump.innerHTML = '<span class="trump-emblem ' + ((game.trump.suit === "♥" || game.trump.suit === "♦") ? "red" : "") + '" role="img" aria-label="Trumpffarbe ' + game.trump.suit + '"><span>' + game.trump.suit + '</span></span>';
  $("trumpPod").classList.toggle("spent",!game.trumpAvailable);
  $("roundLabel").textContent = game.mode === "tournament" ? "TURNIERRUNDE " + game.round + " / 5" : modeName(game.mode).toUpperCase();
  const actor = Engine.currentActor(game);
  ui.badge.textContent = game.done?"PARTIE BEENDET":actor === 0 ? "DEIN ZUG" : game.players[actor].name.toUpperCase() + " AM ZUG";
  ui.badge.classList.toggle("human-turn",actor===0);
  tableStage.dataset.phase=game.phase;tableStage.dataset.turn=actor===0&&!game.done?"human":"opponent";
  $("humanRole").textContent=game.done?"":game.attacker===0?"Angriff":game.defender===0?"Abwehr":"Wartet";
  $("humanRole").dataset.role=game.attacker===0?"attack":game.defender===0?"defend":"wait";
  ui.hand.classList.toggle("human-turn",actor===0&&!game.done);
  if(game.done){ui.status.textContent="Die Partie ist beendet.";ui.status.classList.remove("action-callout");}
  else if (actionMessage) {
    ui.status.textContent = actionMessage;
    ui.status.classList.add("action-callout");
  } else {
    ui.status.classList.remove("action-callout");
    if (actor === 0) {
      ui.status.textContent = game.phase === "attack" ? (game.table.length ? "Du kannst den Angriff erweitern oder beenden." : "Du eröffnest den Angriff.") : "Du verteidigst. Wähle eine offene Karte.";
    } else {
      ui.status.textContent = game.players[actor].name + (game.phase === "attack" ? " ist am Zug und wählt eine Angriffskarte …" : " prüft die Verteidigung …");
    }
  }
  $("attackName").textContent = game.players[game.attacker].name;
  $("defendName").textContent = game.players[game.defender].name;
}
function prepareCollection(playerIndex,kind) {
  const cards = game.table.flatMap(pair => [pair.attack,pair.defense].filter(Boolean));
  if (!cards.length) return;
  if (kind === "pickup" && playerIndex === 0) cards.forEach(card => handSeen.add(card.id));
  pickupEvent = {playerIndex,cards,kind};
}
function preparePickup(playerIndex) { prepareCollection(playerIndex,"pickup"); }
function renderGame() {
  if (!game) return;
  ui.home.classList.add("hidden");
  ui.game.classList.remove("hidden");
  document.body.classList.add("in-game");
  document.documentElement.dataset.tableTheme = profile.tableTheme;
  const old=snapshot();
  renderSeats();
  renderPairs();
  renderHand();
  renderStageInfo();
  animateTransition(old);
  renderControls();
  saveGame(game,series);
  scheduleAI();
}
function saveCurrent() {
  if (game && !game.done) saveGame(game,series);
}
function scheduleAI() {
  window.clearTimeout(aiTimer);
  if (!game || game.done) return;
  const actor = Engine.currentActor(game);
  if (actor === null || game.players[actor].human) return;
  aiTimer = window.setTimeout(() => {
    if (!game || game.done || Engine.currentActor(game) !== actor) return;
    const decision = chooseAction(game,actor);
    let changed = false;
    if (decision.type === "attack") changed = Engine.playAttack(game,actor,decision.cardId);
    else if (decision.type === "defend") changed = Engine.playDefense(game,actor,decision.cardId,decision.pairIndex);
    else if (decision.type === "transfer") changed = Engine.transferAttack(game,actor,decision.cardId);
    else if (decision.type === "take") { preparePickup(actor); changed = Engine.takeCards(game,actor); }
    else if (decision.type === "finish") { if (game.phase === "attack") { prepareCollection(actor,"discard"); changed = Engine.finishAttack(game,actor); } else { preparePickup(actor); changed = Engine.takeCards(game,actor); } }
    if (!changed) {
      if (game.phase === "defend" && actor === game.defender) { preparePickup(actor); Engine.takeCards(game,actor); }
      else if (game.phase === "attack" && actor === game.attacker && game.table.length && !Engine.openPairs(game).length) { prepareCollection(actor,"discard"); Engine.finishAttack(game,actor); }
    }
    afterAction();
  }, Math.max(reducedMotion ? 350 : 760,visual.busyUntil-performance.now()+340));
}
function afterAction() {
  selectedCard = null;
  if (!game || game.done) { finishGame(); return; }
  const latest = game.log && game.log[0];
  actionMessage = latest ? latest.message : "";
  window.clearTimeout(actionMessageTimer);
  actionMessageTimer = window.setTimeout(() => {
    actionMessage = "";
    if (game && !game.done) renderStageInfo();
  }, reducedMotion ? 650 : 1350);
  const open = Engine.openPairs(game);
  targetIndex = open.length ? open[0].index : 0;
  renderGame();
}
function startRound(round) {
  cancelVisual();visual.mode="deal";ui.pairs.innerHTML="";ui.hand.innerHTML="";ui.opponents.innerHTML="";
  handSeen.clear();
  pickupEvent = null;
  actionMessage = "";
  const config = {
    players:series ? series.players : profile.players,
    names:[profile.name,...botProfiles.map(item=>item.name)],
    personalities:["human",...botProfiles.map(item=>item.personality)],
    difficulty:series ? series.difficulty : profile.difficulty,
    variant:series ? series.variant : profile.variant,
    mode:series ? "tournament" : profile.mode,
    round:round || 1
  };
  game = Engine.createGame(config);
  game.players[0].name = profile.name;
  savedResult = false;
  selectedCard = null;
  targetIndex = 0;
  renderGame();
}
function startNewGame() {
  setProfileFromForm();
  if (profile.mode === "tournament") {
    series = {round:1,wins:0,players:profile.players,variant:profile.variant,difficulty:profile.difficulty};
    saveSeries(series);
  } else {
    series = null;
    saveSeries(null);
  }
  clearGame();
  startRound(1);
}
function resumeGame() {
  const saved = loadGame();
  if (!saved) { renderHome(); return; }
  cancelVisual();visual.mode="resume";ui.pairs.innerHTML="";ui.hand.innerHTML="";ui.opponents.innerHTML="";
  game = saved.game;
  game.players[0].name = profile.name;
  game.players[0].hand.forEach(card=>handSeen.add(card.id));
  series = saved.series || loadSeries();
  selectedCard = null;
  targetIndex = 0;
  savedResult = false;
  renderGame();
}
function goHome() {
  window.clearTimeout(aiTimer);cancelVisual();
  saveCurrent();
  game = null;
  selectedCard = null;
  ui.game.classList.add("hidden");
  renderHome();
}
function showModal(title,body,buttons) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = body;
  $("modalActions").innerHTML = buttons || '<button class="modal-button secondary" data-action="close-modal">Schließen</button>';
  ui.modal.classList.remove("hidden");
}
function closeModal() { ui.modal.classList.add("hidden"); }
function openSettings() {
  showModal("Einstellungen",
    '<div class="modal-fields">' +
      '<label>Spielername<input id="settingsName" maxlength="18" value="' + escapeHTML(profile.name) + '"></label>' +
      '<label>Spieltisch<select id="settingsTheme"><option value="emerald">Smaragdgrün</option><option value="wine">Rubinrot</option><option value="obsidian">Onyx & Gold</option></select></label>' +
      '<label>Kartenrücken<select id="settingsBack"><option value="classic">Klassisch</option><option value="gold">Goldornament</option><option value="ruby">Rubin</option></select></label>' +
      '<label>Schwierigkeit<select id="settingsDifficulty"><option value="easy">Einfach</option><option value="normal">Normal</option><option value="hard">Anspruchsvoll</option></select></label>' +
    '</div>',
    '<button class="modal-button secondary" data-action="close-modal">Abbrechen</button><button class="modal-button primary" data-action="settings-save">Speichern</button>');
  $("settingsTheme").value = profile.tableTheme;
  $("settingsBack").value = profile.cardBack;
  $("settingsDifficulty").value = profile.difficulty;
}
function saveSettings() {
  profile.name = ($("settingsName").value || "Spieler").replace(/[<>]/g,"").trim().slice(0,18) || "Spieler";
  const chosenTable = $("settingsTheme").value;
  const chosenBack = $("settingsBack").value;
  profile.tableTheme = chosenTable;
  profile.cardBack = chosenBack;
  profile.difficulty = $("settingsDifficulty").value;
  if (game) { game.players[0].name = profile.name; game.difficulty = profile.difficulty; }
  saveProfile(profile);
  closeModal();
  if (game) renderGame(); else renderHome();
}
function openStats() {
  const rate = profile.games ? Math.round(profile.wins / profile.games * 100) : 0;
  const history = profile.history.length ? profile.history.slice(0,7).map(item =>
    '<div class="history-item"><span><b>' + escapeHTML(item.result) + '</b><small>' + escapeHTML(item.date) + ' · ' + escapeHTML(item.mode) + '</small></span><em>' + escapeHTML(item.detail || "") + '</em></div>'
  ).join("") : '<p class="empty-history">Noch keine Partien gespielt.</p>';
  showModal("Deine Statistik",
    '<div class="stat-detail-grid">' +
      '<div><strong>' + profile.games + '</strong><span>Partien</span></div>' +
      '<div><strong>' + profile.wins + '</strong><span>Siege</span></div>' +
      '<div><strong>' + rate + '%</strong><span>Quote</span></div>' +
      '<div><strong>' + profile.bestStreak + '</strong><span>Bestserie</span></div>' +
    '</div><h3 class="history-heading">Letzte Partien</h3><div class="history-list">' + history + '</div>',
    '<button class="modal-button secondary" data-action="close-modal">Schließen</button>');
}
function finishGame() {
  if (!game || savedResult) return;
  savedResult = true;
  game.resultSaved = true;
  window.clearTimeout(aiTimer);
  clearGame();
  const won = !game.draw && game.loser !== 0;
  const lost = !game.draw && game.loser === 0;
  profile.games++;
  profile.cardsPlayed += game.stats.attacks + game.stats.defenses;
  if (won) {
    profile.wins++;profile.streak++;profile.bestStreak=Math.max(profile.bestStreak,profile.streak);
  } else if (lost) {
    profile.losses++;profile.streak=0;
  } else { profile.draws++;profile.streak=0; }
  profile.history.unshift({
    date:new Intl.DateTimeFormat("de-DE",{day:"2-digit",month:"2-digit",year:"2-digit"}).format(new Date()),
    mode:modeName(game.mode),result:game.draw ? "Unentschieden" : won ? "Sieg" : "Niederlage",
    detail:game.stats.attacks + " Angriffe"
  });
  profile.history = profile.history.slice(0,20);
  if (series && won) series.wins++;
  if (series) saveSeries(series);
  saveProfile(profile);
  renderGame();
  const title = game.draw ? "Unentschieden" : won ? "Sieg" : "Du bist der Durak";
  const body = game.draw
    ? '<p>Alle Karten wurden abgelegt. Eine seltene Punkteteilung.</p>'
    : won
      ? '<p>Du hast deine letzte Karte abgelegt, bevor die anderen fertig waren.</p>'
      : '<p>Du bist mit ' + game.players[0].hand.length + ' Karten zurückgeblieben.</p>';
  let buttons = "";
  if (series && series.round < 5) buttons = '<button class="modal-button secondary" data-action="modal-menu">Menü</button><button class="modal-button primary" data-action="next-round">Nächste Runde <span>↗</span></button>';
  else if (series) buttons = '<button class="modal-button primary" data-action="series-finish">Turnier abschließen</button>';
  else buttons = '<button class="modal-button secondary" data-action="modal-menu">Menü</button><button class="modal-button primary" data-action="rematch">Revanche</button>';
  const completed=game;setTimeout(()=>{if(game===completed)showModal(title,body,buttons);},Math.max(0,visual.busyUntil-performance.now())+100);
}
function nextRound() {
  closeModal();
  if (!series) return renderHome();
  series.round++;
  saveSeries(series);
  startRound(series.round);
}
function finishSeries() {
  const wins = series ? series.wins : 0;
  profile.tournaments++;
  saveProfile(profile);
  series = null;saveSeries(null);clearGame();closeModal();goHome();
  showModal("Turnier beendet",
    '<div class="tournament-result"><strong>' + wins + ' / 5</strong><span>gewonnene Partien</span></div><p>Dein Turnier ist abgeschlossen. Deine Ergebnisse wurden gespeichert.</p>',
    '<button class="modal-button primary" data-action="close-modal">Weiter</button>');
}
function selectCard(id) {
  if (!isHumanTurn()||visualBusy()) return;
  selectedCard = selectedCard === id ? null : id;
  pairTarget();
  renderGame();
}
function selectPair(index) {
  if (!isHumanTurn() || visualBusy() || game.phase !== "defend" || !game.table[index] || game.table[index].defense) return;
  targetIndex = index;renderGame();
}
function handleAction(action) {
  if (!game||visualBusy()) return;
  let changed = false;
  if (action === "attack" && selectedCard) changed = Engine.playAttack(game,0,selectedCard);
  if (action === "defend" && selectedCard) changed = Engine.playDefense(game,0,selectedCard,pairTarget());
  if (action === "transfer" && selectedCard && game.variant === "perevodnoy") changed = Engine.transferAttack(game,0,selectedCard);
  if (action === "take") { preparePickup(0); changed = Engine.takeCards(game,0); if (!changed) pickupEvent = null; }
  if (action === "finish") { prepareCollection(0,"discard"); changed = Engine.finishAttack(game,0); if (!changed) pickupEvent = null; }
  if (changed) afterAction();
  else if (action === "attack" || action === "defend") ui.status.textContent = "Diese Karte ist hier nicht erlaubt.";
}
let dragData = null;
let suppressClick = false;
ui.hand.addEventListener("pointerdown",event=>{
  const button = event.target.closest("[data-card-id]");
  if (!button || !isHumanTurn()||visualBusy()) return;
  dragData = {id:button.dataset.cardId,x:event.clientX,y:event.clientY,button,moved:false};
  try { button.setPointerCapture(event.pointerId); } catch (error) {}
});
ui.hand.addEventListener("pointermove",event=>{
  if (!dragData) return;
  if (Math.hypot(event.clientX-dragData.x,event.clientY-dragData.y)>9) {
    if(!dragData.moved){const rect=dragData.button.getBoundingClientRect();const ghost=dragData.button.firstElementChild.cloneNode(true);ghost.classList.add("drag-ghost");ghost.style.width=rect.width+"px";ghost.style.height=rect.height+"px";document.body.append(ghost);dragData.ghost=ghost;dragData.moved=true;dragData.button.classList.add("dragging");}
    dragData.ghost.style.left=event.clientX+"px";dragData.ghost.style.top=event.clientY+"px";
  }
});
ui.hand.addEventListener("pointerup",event=>{
  if (!dragData) return;
  const drag = dragData;
  dragData = null;
  drag.button.classList.remove("dragging");drag.ghost?.remove();
  if (!drag.moved) return;
  suppressClick = true;
  window.setTimeout(()=>{suppressClick=false;},0);
  const target = document.elementFromPoint(event.clientX,event.clientY);
  if (target && target.closest(".table-stage") && game && isHumanTurn()) {
    selectedCard = drag.id;
    if (game.phase === "attack") { handleAction("attack"); return; }
    const pair = target.closest("[data-pair-index]");
    if (pair) targetIndex = Number(pair.dataset.pairIndex);
    let changed = Engine.playDefense(game,0,drag.id,pairTarget());
    if (!changed && game.variant === "perevodnoy") changed = Engine.transferAttack(game,0,drag.id);
    if (changed) afterAction(); else renderGame();
  } else {
    selectedCard = drag.id;
    renderGame();
  }
});
ui.hand.addEventListener("pointercancel",()=>{
  if (dragData) {dragData.button.classList.remove("dragging");dragData.ghost?.remove();}
  dragData = null;
});
function handleClick(event) {
  if (suppressClick) { suppressClick=false; return; }
  const cardButton = event.target.closest(".hand-card[data-card-id]");
  if (cardButton) { selectCard(cardButton.dataset.cardId); return; }
  const pairButton = event.target.closest("[data-pair-index]");
  if (pairButton) { selectPair(Number(pairButton.dataset.pairIndex)); return; }
  const target = event.target.closest("[data-action]");
  if (!target || target.disabled) return;
  const action = target.dataset.action;
  if (["attack","defend","transfer","take","finish"].includes(action)) { handleAction(action); return; }
  if (action === "new-game") startNewGame();
  else if (action === "resume") resumeGame();
  else if (action === "menu" || action === "modal-menu") { closeModal();series=null;saveSeries(null);goHome(); }
  else if (action === "settings") openSettings();
  else if (action === "stats") openStats();
  else if (action === "close-modal") closeModal();
  else if (action === "settings-save") saveSettings();
  else if (action === "next-round") nextRound();
  else if (action === "series-finish") finishSeries();
  else if (action === "rematch") { closeModal();startRound(1); }
}
document.addEventListener("click",handleClick);
window.addEventListener("pagehide",saveCurrent);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveCurrent();});
$("homeSettings").addEventListener("click",openSettings);
$("homeStats").addEventListener("click",openStats);
$("gameMenu").addEventListener("click",()=>{saveCurrent();goHome();});
ui.profileName.addEventListener("change",()=>{profile.name=(ui.profileName.value||"Spieler").replace(/[<>]/g,"").trim().slice(0,18)||"Spieler";saveProfile(profile);});

renderHome();
const activeSave = loadGame();
if (activeSave && activeSave.game && activeSave.game.players[0].name !== profile.name) {
  activeSave.game.players[0].name = profile.name;
  saveGame(activeSave.game,activeSave.series);
}
