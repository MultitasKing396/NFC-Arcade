(() => {
"use strict";
const SAVE_KEY = "lester-schwestern-candela-v1";
const MAX_ENERGY = 50;
const ENERGY_INTERVAL = 10000;
const BOARD_SIZE = 49;
const ITEMS = [
  {name:"Tomate",emoji:"🍅",tone:"#e6a184"},
  {name:"Tomatensauce",emoji:"🥫",tone:"#e9bd7a"},
  {name:"Bruschetta",emoji:"🥖",tone:"#ddb17b"},
  {name:"Pasta",emoji:"🍝",tone:"#e9ca88"},
  {name:"Lasagne",emoji:"🍲",tone:"#d99b69"},
  {name:"Candela-Platte",emoji:"🍽️",tone:"#d8c3a0"},
  {name:"Festmenü",emoji:"✨",tone:"#e9ce8d"},
  {name:"Chef's Special",emoji:"👑",tone:"#e1c27a"}
];

const CUSTOMERS = [
  {name:"Lena Weber",face:"👩🏻‍🦰",kind:"Stammgast",color:"rose",quote:"Ich habe eure Küche so vermisst! Habt ihr etwas Frisches für mich?"},
  {name:"Herr Berger",face:"👨🏻‍🦳",kind:"Nachbar",color:"sage",quote:"Ein kleiner Happen wie früher wäre wunderbar."},
  {name:"Sofia Rossi",face:"👩🏽",kind:"Feinschmeckerin",color:"peach",quote:"Ich habe gehört, im Candela gibt es wieder Köstlichkeiten!"},
  {name:"Jonas Klein",face:"👨🏼‍🦱",kind:"Stammgast",color:"blue",quote:"Überrascht mich! Ich probiere heute etwas Neues."},
  {name:"Mina Yilmaz",face:"👩🏻‍🦱",kind:"Nachbarin",color:"lilac",quote:"Für mich bitte etwas mit ganz viel Liebe gemacht."},
  {name:"Frau Schneider",face:"👵🏻",kind:"Candela-Freundin",color:"gold",quote:"Ach, wie schön! Es duftet schon wieder wie früher."},
  {name:"Ben Fischer",face:"👨🏽‍🦰",kind:"Lieferant",color:"teal",quote:"Ich habe nur kurz Zeit – aber für eure Küche immer."},
  {name:"Amira Demir",face:"👩🏾",kind:"Neue Gästin",color:"coral",quote:"Das Restaurant sieht toll aus. Was könnt ihr empfehlen?"}
];

const STORY = [
  {at:1,chapter:"KAPITEL 01 · EIN NEUANFANG",line:"Magdalena: „Das Candela wartet auf uns. Fangen wir an.“",title:"Ein neuer Anfang",mag:"Wir haben so viel vor uns. Aber wenn wir zusammenhalten, schaffen wir das.",alp:"Dann machen wir aus diesem alten Restaurant wieder einen Ort voller Leben."},
  {at:5,chapter:"KAPITEL 02 · ALTE ERINNERUNGEN",line:"Alp: „Weißt du noch, wie es hier früher gerochen hat?“",title:"Ein Duft von früher",mag:"Nach frischem Brot und Zitronen. Genau das möchte ich zurückbringen.",alp:"Dann sorgen wir dafür, dass jeder Gast diesen Duft wiederfindet."},
  {at:10,chapter:"KAPITEL 03 · NEUE GESICHTER",line:"Magdalena: „Vielleicht wird das Candela wieder zum Treffpunkt der Stadt.“",title:"Die ersten Gäste",mag:"Heute hat jemand gefragt, wann wir wieder öffnen. Das ist ein gutes Zeichen.",alp:"Und ein Versprechen. Wir geben diesem Ort eine Zukunft."},
  {at:20,chapter:"KAPITEL 04 · EIN GEHEIMNIS",line:"Alp: „Im Lager habe ich etwas entdeckt …“",title:"Die alte Notiz",mag:"Diese Handschrift kenne ich. Aber warum liegt das hier versteckt?",alp:"Vielleicht erzählt uns das Haus noch mehr, als wir denken."},
  {at:30,chapter:"KAPITEL 05 · ZUSAMMENHALT",line:"Magdalena: „Alle helfen mit. Das fühlt sich richtig an.“",title:"Eine Gemeinschaft",mag:"Schau, wie viele Menschen an unser Candela glauben.",alp:"Dann sollten wir ihnen einen Grund geben, immer wiederzukommen."},
  {at:40,chapter:"KAPITEL 06 · DER GROSSE PLAN",line:"Alp: „Wir könnten die Terrasse wieder öffnen.“",title:"Mehr als ein Restaurant",mag:"Ein Platz für lange Abende, gute Gespräche und neue Erinnerungen.",alp:"Das wird unser schönster Sommer."},
  {at:50,chapter:"KAPITEL 07 · NEUE WEGE",line:"Magdalena: „Ich glaube, wir sind auf dem richtigen Weg.“",title:"Ein mutiger Schritt",mag:"Es ist nicht mehr nur eine Baustelle. Es ist wieder unser Zuhause.",alp:"Und wir sind noch lange nicht fertig."},
  {at:60,chapter:"KAPITEL 08 · LICHTER AM ABEND",line:"Alp: „Heute Abend machen wir die Lichter an.“",title:"Das Candela leuchtet",mag:"Von draußen sieht es schon wieder aus wie früher.",alp:"Vielleicht sogar ein bisschen schöner."},
  {at:70,chapter:"KAPITEL 09 · EIN BESONDERER GAST",line:"Magdalena: „Wir haben Besuch. Und ich glaube, wir kennen ihn.“",title:"Unerwartete Gäste",mag:"Manche Begegnungen verändern eine Geschichte.",alp:"Dann hören wir gut zu. Vielleicht erfahren wir endlich, was damals passiert ist."},
  {at:80,chapter:"KAPITEL 10 · DIE WAHRHEIT",line:"Alp: „Jetzt ergibt alles einen Sinn.“",title:"Was wirklich geschah",mag:"So viele Jahre haben wir die falschen Fragen gestellt.",alp:"Aber jetzt können wir nach vorne schauen."},
  {at:90,chapter:"KAPITEL 11 · EIN NEUES KAPITEL",line:"Magdalena: „Das Candela ist wieder voller Leben.“",title:"Ein Ort für alle",mag:"Wir haben mehr zurückgewonnen als ein Restaurant.",alp:"Wir haben einen Ort geschaffen, an dem Geschichten weitergehen."},
  {at:100,chapter:"KAPITEL 12 · CANDELA",line:"Magdalena: „Sieh es dir an. Wir haben es geschafft.“",title:"Unser Candela",mag:"Jeder Tisch, jedes Licht und jedes Lächeln erzählt unsere Geschichte.",alp:"Und das Schönste daran: Wir haben sie gemeinsam geschrieben."}
];
const RENOVATIONS = [
  {id:"terrace",name:"Die Terrasse",desc:"Blumen, warme Lichter und ein Platz an der Sonne.",icon:"🌿",cost:3},
  {id:"dining",name:"Der Gastraum",desc:"Gemütliche Sitzplätze und die besondere Candela-Atmosphäre.",icon:"🪑",cost:5},
  {id:"kitchen",name:"Die Küche",desc:"Ein neuer Herd und Platz für große Ideen.",icon:"🍳",cost:7},
  {id:"garden",name:"Der Innenhof",desc:"Ein grüner Rückzugsort für lange Sommerabende.",icon:"🌷",cost:9},
  {id:"sign",name:"Das Candela-Schild",desc:"Ein neues Leuchten über unserer Eingangstür.",icon:"✨",cost:12}
];
const $ = (id) => document.getElementById(id);
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const randomId = () => Math.random().toString(36).slice(2,10);
function levelSpec(level){
  const target = Math.min(8,2+Math.floor((level-1)/13));
  const amount = Math.min(6,2+Math.floor((level-1)/25));
  return {target,amount,reward:40+Math.floor(level/5)*5};
}
function freshBoard(){
  const board = Array(BOARD_SIZE).fill(null);
  [16,18,30,32].forEach(i => board[i]={level:1,id:randomId()});
  return board;
}
function freshState(){
  return {
    energy:MAX_ENERGY,energyAt:Date.now(),coins:240,stars:0,
    activeLevel:1,maxUnlocked:1,completed:0,goalRemaining:levelSpec(1).amount,
    levelWon:false,board:freshBoard(),storySeen:[],renovations:[],
    created:Date.now()
  };
}
function loadState(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw)return freshState();
    const saved=JSON.parse(raw);
    const base=freshState();
    return {
      ...base,...saved,
      energy:clamp(Number(saved.energy ?? MAX_ENERGY),0,MAX_ENERGY),
      energyAt:Number(saved.energyAt)||Date.now(),
      coins:Math.max(0,Number(saved.coins)||0),
      stars:Math.max(0,Number(saved.stars)||0),
      activeLevel:clamp(Number(saved.activeLevel)||1,1,100),
      maxUnlocked:clamp(Number(saved.maxUnlocked)||1,1,100),
      goalRemaining:Math.max(0,Number(saved.goalRemaining ?? levelSpec(1).amount)),
      board:Array.isArray(saved.board)&&saved.board.length===BOARD_SIZE?saved.board:freshBoard(),
      storySeen:Array.isArray(saved.storySeen)?saved.storySeen:[],
      renovations:Array.isArray(saved.renovations)?saved.renovations:[]
    };
  }catch(error){return freshState();}
}
let state=loadState();
let drag=null;
let toastTimer=null;
let nextAfterStory=null;
let modalOpen=false;
function save(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));}catch(error){}
}
function currentStory(level=state.activeLevel){
  let selected=STORY[0];
  for(const entry of STORY){if(entry.at<=level)selected=entry;}
  return selected;
}
function refreshEnergy(){
  const now=Date.now();
  if(state.energy>=MAX_ENERGY){state.energy=MAX_ENERGY;state.energyAt=now;return false;}
  const elapsed=Math.max(0,now-state.energyAt);
  const earned=Math.floor(elapsed/ENERGY_INTERVAL);
  if(earned<=0)return false;
  const before=state.energy;
  state.energy=Math.min(MAX_ENERGY,state.energy+earned);
  state.energyAt+=earned*ENERGY_INTERVAL;
  if(state.energy>=MAX_ENERGY)state.energyAt=now;
  return state.energy!==before;
}
function renderResources(){
  refreshEnergy();
  $("energy-count").textContent=state.energy;
  $("coin-count").textContent=state.coins.toLocaleString("de-DE");
  $("star-count").textContent=state.stars;
  $("reno-stars").textContent=state.stars;
  const timer=$("energy-timer");
  if(state.energy>=MAX_ENERGY)timer.textContent="voll";
  else{
    const seconds=Math.max(1,Math.ceil((ENERGY_INTERVAL-(Date.now()-state.energyAt))/1000));
    timer.textContent=seconds+"s";
  }
  $("generate-button").disabled=state.energy<1;
}
function renderStory(){
  const story=currentStory();
  $("chapter-kicker").textContent=story.chapter;
  $("story-line").textContent=story.line;
}
function renderGoal(){
  const spec=levelSpec(state.activeLevel);
  const item=ITEMS[spec.target-1];
  const customer=CUSTOMERS[(state.activeLevel-1)%CUSTOMERS.length];
  $("level-number").textContent=state.activeLevel;
  $("goal-emoji").textContent=item.emoji;
  $("goal-title").textContent=item.name;
  $("customer-face").textContent=customer.face;
  $("customer-name").textContent=customer.name;
  $("customer-kind").textContent=customer.kind;
  $("customer-quote").textContent=customer.quote;
  $("customer-avatar").className="customer-avatar "+customer.color;
  const queue=$("customer-queue");
  if(queue){
    queue.replaceChildren();
    const label=document.createElement("span");label.className="queue-label";label.textContent="WARTENDE GÄSTE";queue.appendChild(label);
    for(let offset=1;offset<=3;offset++){
      const guest=CUSTOMERS[(state.activeLevel-1+offset)%CUSTOMERS.length];
      const chip=document.createElement("span");chip.className="queue-guest";
      const face=document.createElement("span");face.className="queue-person";face.textContent=guest.face;
      const name=document.createElement("small");name.textContent=guest.name.split(" ")[0];
      chip.append(face,name);queue.appendChild(chip);
    }
  }
  const done=spec.amount-state.goalRemaining;
  $("goal-count").textContent=done+"/"+spec.amount;
  $("goal-progress").style.width=(done/spec.amount*100)+"%";
}
function renderBoard(){
  const host=$("merge-board");
  const fragment=document.createDocumentFragment();
  state.board.forEach((item,index)=>{
    const cell=document.createElement("div");
    cell.className="tile "+(item?"item":"empty");
    cell.dataset.index=index;
    if(item){
      const def=ITEMS[clamp(item.level,1,8)-1];
      cell.setAttribute("aria-label",def.name+", Stufe "+item.level);
      cell.innerHTML='<span class="item-spark">✦</span><span class="item-glyph">'+def.emoji+'</span><span class="item-level">L'+item.level+'</span>';
      if(state.lastFx===index)cell.classList.add("merge-pop");
    }else{
      cell.setAttribute("aria-label","Leeres Feld");
    }
    fragment.appendChild(cell);
  });
  host.replaceChildren(fragment);
  state.lastFx=null;
}
function renderMap(){
  $("map-completed").textContent=state.completed;
  $("map-percent").textContent=Math.round(state.completed/100*100)+"%";
  const host=$("map-levels");
  host.replaceChildren();
  for(let start=1;start<=100;start+=5){
    const row=document.createElement("div");
    row.className="map-row";
    for(let n=start;n<Math.min(start+5,101);n++){
      const node=document.createElement("button");
      const done=n<=state.completed;
      const current=n===state.activeLevel&&!state.levelWon;
      node.className="level-node "+(done?"done":current?"current":n>state.maxUnlocked?"locked":"");
      node.type="button";
      node.textContent=done?"✓":String(n);
      node.setAttribute("aria-label","Level "+n+(n>state.maxUnlocked?", gesperrt":", öffnen"));
      if(n<=state.maxUnlocked){
        node.addEventListener("click",()=>{
          state.activeLevel=n;
          const spec=levelSpec(n);
          state.goalRemaining=spec.amount;
          state.levelWon=false;
          save();renderAll();switchView("board");
        });
      }else{
        node.disabled=true;
        node.textContent="•";
      }
      row.appendChild(node);
    }
    host.appendChild(row);
  }
  const scroll=$("map-scroll");
  requestAnimationFrame(()=>{scroll.scrollTop=scroll.scrollHeight;});
}
function renderRenovations(){
  const host=$("renovation-list");
  host.replaceChildren();
  RENOVATIONS.forEach((area,index)=>{
    const done=state.renovations.includes(area.id);
    const unlocked=state.completed>=index*2;
    const card=document.createElement("div");
    card.className="reno-card";
    const icon=document.createElement("div");icon.className="reno-icon";icon.textContent=area.icon;
    const copy=document.createElement("div");copy.className="reno-copy";
    const title=document.createElement("b");title.textContent=area.name;
    const desc=document.createElement("p");desc.textContent=done?"Wiederhergestellt und bereit für Gäste.":area.desc;
    copy.append(title,desc);
    const button=document.createElement("button");button.className="reno-button"+(done?" done":!unlocked?" locked":"");
    button.textContent=done?"✓ Fertig":!unlocked?"🔒 "+Math.max(0,index*2-state.completed)+" Level": "★ "+area.cost;
    button.disabled=done||!unlocked;
    button.addEventListener("click",()=>{
      if(state.stars<area.cost){showToast("Dir fehlen noch "+(area.cost-state.stars)+" Sterne.");return;}
      state.stars-=area.cost;state.renovations.push(area.id);save();renderAll();
      showToast(area.name+" wurde erneuert!");
    });
    card.append(icon,copy,button);host.appendChild(card);
  });
}
function renderAll(){
  renderResources();renderStory();renderGoal();renderBoard();renderMap();renderRenovations();
}
function showToast(message){
  const el=$("toast");el.textContent=message;el.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),1900);
}
function showModal(title,body,kicker="CANDELA",actions=[{label:"Weiter",action:"close"}]){
  $("dialog-title").textContent=title;
  $("dialog-body").innerHTML=body;
  $("dialog-kicker").textContent=kicker;
  const host=$("dialog-actions");host.replaceChildren();
  actions.forEach((action,index)=>{
    const button=document.createElement("button");
    button.className="dialog-action"+(action.secondary?" secondary":"");
    button.type="button";button.textContent=action.label;
    button.addEventListener("click",()=>{
      if(action.action==="close"){closeModal();return;}
      if(action.action==="continue"){continueAfterWin();return;}
      if(action.action==="story"){openStory(state.activeLevel,true);return;}
      if(action.action==="advance"){advanceLevel();return;}
      if(action.run){action.run();}
    });
    host.appendChild(button);
  });
  modalOpen=true;
  $("modal-backdrop").classList.add("open");
  $("modal-backdrop").setAttribute("aria-hidden","false");
}
function closeModal(){
  modalOpen=false;$("modal-backdrop").classList.remove("open");$("modal-backdrop").setAttribute("aria-hidden","true");
}
function dismissModal(){
  if(nextAfterStory){advanceLevel();return;}
  if(state.levelWon){continueAfterWin();return;}
  closeModal();
}
function openStory(level=state.activeLevel,advanceAfter=false){
  const story=STORY.find(s=>s.at===level)||currentStory(level);
  nextAfterStory=advanceAfter;
  const body='<div class="dialog-characters"><div class="dialog-person"><b>Magdalena</b>„'+story.mag+'“</div><div class="dialog-person"><b>Alp</b>„'+story.alp+'“</div></div><p>Kapitel '+story.chapter.split("·")[0].replace("KAPITEL","").trim()+' · Eine Geschichte rund um das Candela.</p>';
  showModal(story.title,body,story.chapter,[{label:advanceAfter?"Weiter zum nächsten Level":"Zurück zum Spiel",action:"advance"}]);
}
function completeLevel(){
  if(state.levelWon||state.goalRemaining>0)return;
  state.levelWon=true;
  state.completed=Math.max(state.completed,state.activeLevel);
  state.maxUnlocked=Math.max(state.maxUnlocked,Math.min(100,state.activeLevel+1));
  const reward=levelSpec(state.activeLevel).reward;
  state.coins+=reward;state.stars+=1;
  save();renderAll();
  const body='<p>Die Bestellung ist fertig! Das Candela wird mit jedem Auftrag ein kleines Stück lebendiger.</p><div class="reward-row"><span>★ +1 Stern</span><span>● +'+reward+' Münzen</span></div>';
  showModal(state.activeLevel===100?"Das große Finale!":"Auftrag geschafft!",body,"LEVEL "+state.activeLevel+" · GUT GEMACHT",[{label:state.activeLevel===100?"Zurück zur Karte":"Weiter",action:"continue"}]);
}
function continueAfterWin(){
  closeModal();
  const hasStory=STORY.some(s=>s.at===state.activeLevel)&&!state.storySeen.includes(state.activeLevel);
  if(hasStory){
    state.storySeen.push(state.activeLevel);save();
    openStory(state.activeLevel,true);
  }else if(state.activeLevel===100){
    switchView("map");
  }else{
    nextAfterStory=true;
    advanceLevel();
  }
}
function advanceLevel(){
  const shouldAdvance=nextAfterStory || state.levelWon;
  nextAfterStory=null;closeModal();
  if(shouldAdvance){
    if(state.activeLevel<100){
      state.activeLevel++;
      state.goalRemaining=levelSpec(state.activeLevel).amount;
      state.levelWon=false;
      save();renderAll();switchView("board");
    }else switchView("map");
  }
}
function mergeOrMove(from,to){
  if(from===to||state.levelWon)return;
  const source=state.board[from],target=state.board[to];
  if(!source)return;
  if(!target){
    state.board[to]=source;state.board[from]=null;
    save();renderBoard();return;
  }
  if(source.level===target.level&&source.level<8){
    const mergedLevel=source.level+1;
    state.board[from]=null;
    const goal=levelSpec(state.activeLevel);
    if(mergedLevel===goal.target&&state.goalRemaining>0){
      state.board[to]=null;
      state.goalRemaining--;
      showToast(ITEMS[mergedLevel-1].name+" abgeliefert!");
    }else{
      state.board[to]={level:mergedLevel,id:randomId()};
      state.lastFx=to;
    }
    save();renderBoard();renderGoal();
    if(state.goalRemaining<=0)completeLevel();
  }else{
    state.board[from]=target;state.board[to]=source;
    save();renderBoard();
  }
}
function generateItem(){
  if(state.levelWon){showToast("Der Auftrag ist geschafft. Öffne die Levelkarte für den nächsten Schritt.");return;}
  refreshEnergy();
  if(state.energy<1){showToast("Deine Energie lädt sich wieder auf.");renderResources();return;}
  const empty=state.board.findIndex(cell=>!cell);
  if(empty<0){showToast("Deine Küche ist voll. Kombiniere erst ein paar Zutaten.");return;}
  if(state.energy===MAX_ENERGY)state.energyAt=Date.now();
  state.energy--;
  state.board[empty]={level:1,id:randomId()};
  save();renderBoard();renderResources();
  const tile=$("merge-board").querySelector('[data-index="'+empty+'"]');
  if(tile)tile.classList.add("merge-pop");
  if(navigator.vibrate)navigator.vibrate(12);
}
function switchView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
  document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  if(name==="map")renderMap();
  if(name==="restaurant")renderRenovations();
  window.scrollTo({top:0,behavior:"smooth"});
}
function startDrag(e){
  const tile=e.target.closest(".tile.item");
  if(!tile||modalOpen||state.levelWon)return;
  e.preventDefault();
  drag={from:Number(tile.dataset.index),x:e.clientX,y:e.clientY,moved:false,ghost:null};
  tile.classList.add("drag-source");
}
function moveDrag(e){
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&(Math.abs(dx)+Math.abs(dy)>7)){
    drag.moved=true;
    const item=state.board[drag.from];
    const ghost=document.createElement("div");ghost.className="drag-ghost";ghost.textContent=ITEMS[item.level-1].emoji;
    document.body.appendChild(ghost);drag.ghost=ghost;
    const source=$("merge-board").querySelector('[data-index="'+drag.from+'"]');
    if(source)source.classList.add("drag-source");
  }
  if(drag.moved&&drag.ghost){drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px";}
}
function endDrag(e){
  if(!drag)return;
  const active=drag;
  const source=$("merge-board").querySelector('[data-index="'+active.from+'"]');
  const targetEl=document.elementFromPoint(e.clientX,e.clientY)?.closest(".tile");
  const target=targetEl?Number(targetEl.dataset.index):-1;
  if(active.ghost)active.ghost.remove();
  if(source)source.classList.remove("drag-source");
  drag=null;
  if(active.moved&&target>=0&&target<BOARD_SIZE)mergeOrMove(active.from,target);
  else if(!active.moved){
    const tile=$("merge-board").querySelector('[data-index="'+active.from+'"]');
    if(tile){tile.animate([{transform:"scale(1)"},{transform:"scale(1.09)"},{transform:"scale(1)"}],{duration:190});}
  }
}
$("generate-button").addEventListener("click",generateItem);
$("merge-board").addEventListener("pointerdown",startDrag);
document.addEventListener("pointermove",moveDrag,{passive:false});
document.addEventListener("pointerup",endDrag);
document.addEventListener("pointercancel",()=>{if(drag){if(drag.ghost)drag.ghost.remove();drag=null;renderBoard();}});
document.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>switchView(button.dataset.view)));
$("story-open").addEventListener("click",()=>openStory(state.activeLevel,false));
$("dialog-close").addEventListener("click",dismissModal);
$("modal-backdrop").addEventListener("click",e=>{if(e.target===$("modal-backdrop"))dismissModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modalOpen)dismissModal();});
document.addEventListener("dblclick",e=>e.preventDefault(),{passive:false});
for(const type of ["gesturestart","gesturechange","gestureend"]){document.addEventListener(type,e=>e.preventDefault(),{passive:false});}
renderAll();
if(state.levelWon){
  const reward=levelSpec(state.activeLevel).reward;
  showModal("Auftrag geschafft!",'<p>Deine Bestellung wartet auf die Abholung. Das Candela ist bereit für den nächsten Schritt.</p><div class="reward-row"><span>★ Belohnung erhalten</span><span>● '+reward+' Münzen</span></div>',"LEVEL "+state.activeLevel,[{label:"Weiter",action:"continue"}]);
}
setInterval(()=>{
  const before=state.energy;
  refreshEnergy();
  renderResources();
  if(before!==state.energy)save();
},1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshEnergy();renderResources();save();}});
save();
})();