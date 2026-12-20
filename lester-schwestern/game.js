(() => {
'use strict';
const $ = s => document.querySelector(s);
const COLS=6, ROWS=7, SIZE=COLS*ROWS, MAX_ENERGY=50, REGEN_MS=15000;
const chains=[
 {name:'Maisfeld',icon:'🌽',color:'#e6b74e',items:[['🌽','Mais'],['🫓','Tortilla'],['🌮','Taco'],['🌯','Burrito'],['🫔','Tamal']]},
 {name:'Gemüsebeet',icon:'🥑',color:'#73a65a',items:[['🍅','Tomate'],['🥑','Avocado'],['🥣','Guacamole'],['🍲','Pozole'],['🍛','Mole Poblano']]},
 {name:'Getränkebar',icon:'🍋',color:'#d77b91',items:[['🍋','Limette'],['🥤','Agua Fresca'],['🍹','Margarita'],['🥃','Tequila Añejo'],['🍾','Fiesta-Flasche']]}
];
const guests=[['Doña Rosa','👵🏻'],['Chef Mateo','👨🏻‍🍳'],['Valentina','💃🏻'],['Don Ramón','🤠'],['Tía Lupe','👩🏻‍🦳'],['Beto','🪕']];
const gossipLines=[
 ['Magdalena','„Doña Rosa behauptet, ihr Mole sei besser als unseres. Das werden wir ja sehen.“'],
 ['Alp','„Don Ramón hat heute zwei Reservierungen gemacht. Für denselben Tisch. Verdächtig.“'],
 ['Magdalena','„Valentina war gestern mit dem Bürgermeister essen. Nur essen? Na ja …“'],
 ['Alp','„Chef Mateo hat schon wieder Zwiebeln im Haar. Ich sage nichts. Noch nicht.“'],
 ['Magdalena','„Im Nachbarort eröffnet ein Taco-Laden. Wie originell. Das wird ja immer besser.“'],
 ['Alp','„Beto spielt Liebeslieder, seit Valentina hier arbeitet. Zufall? Ich glaube nicht.“'],
 ['Magdalena','„Abuela sagte immer: Ein gutes Rezept ist Gold wert. Ein gutes Geheimnis noch mehr.“'],
 ['Alp','„Ich habe gehört, im Maisfeld liegt etwas von Abuela vergraben. Nur so nebenbei.“']
];
const upgrades=[
 {icon:'🪅',name:'Bunte Piñatas',cost:80,story:'Eine Piñata hängt über dem Eingang. Magdalena grinst: „Alp, wenn du die Süßigkeiten wieder heimlich isst, weiß ich Bescheid.“'},
 {icon:'🕯️',name:'Kerzen auf den Tischen',cost:120,story:'Bei Kerzenschein wird getuschelt. Alp flüstert: „Don Ramón hat heute gleich zweimal für zwei verschiedene Damen reserviert.“'},
 {icon:'🌵',name:'Kakteen-Terrasse',cost:200,story:'Auf der Terrasse findet Magdalena einen Brief von Abuela. Alp steckt ihn ein: „Den lesen wir, wenn hier weniger los ist.“'},
 {icon:'🎺',name:'Mariachi-Bühne',cost:320,story:'Beto spielt auf der neuen Bühne. Sein Blick wandert dabei auffällig oft zu Valentina. Magdalena hat es natürlich bemerkt.'},
 {icon:'💡',name:'Leuchtschild Candela',cost:480,story:'Das neue Schild strahlt über die Straße. Tía Lupe bleibt davor stehen. Alp lächelt: „Ein bisschen Konkurrenz tut ihr gut.“'},
 {icon:'🏆',name:'Goldener Sombrero',cost:700,story:'Candela gewinnt den Goldenen Sombrero! Abuelas Schatz war tatsächlich ihr Rezeptbuch. Magdalena und Alp schweigen ausnahmsweise. Fast.'}
];
const rewards=[10,25,50,90,150];
const defaultState=()=>({board:null,energy:MAX_ENERGY,energyAt:Date.now(),coins:0,stars:0,orders:[],upgrades:[],seenIntro:false,served:0,createdAt:Date.now()});
let state=loadState(),selected=null,drag=null,toastTimer=null;
function loadState(){
 try{
  const current=JSON.parse(localStorage.getItem('candela-save-v2'));
  if(current&&Array.isArray(current.board)&&current.board.length===SIZE)return {...defaultState(),...current};
  // Migrate the original Läster-Schwestern save (ls1) without deleting it.
  const legacy=JSON.parse(localStorage.getItem('ls1'));
  if(legacy&&Array.isArray(legacy.B)&&legacy.B.length===SIZE){
   const board=legacy.B.map(cell=>{
    if(!cell)return null;
    if(cell.k==='g')return {type:'generator',chain:Math.max(0,Math.min(2,Number(cell.c)||0))};
    if(cell.k==='i')return {type:'item',chain:Math.max(0,Math.min(2,Number(cell.c)||0)),level:Math.max(0,Math.min(4,Number(cell.l)||0))};
    return null;
   });
   const migrated={...defaultState(),board,energy:Math.max(0,Math.min(MAX_ENERGY,Number(legacy.e??MAX_ENERGY))),energyAt:Number(legacy.t)||Date.now(),coins:Math.max(0,Number(legacy.co)||0),stars:Math.max(0,Number(legacy.st)||0),orders:Array.isArray(legacy.O)?legacy.O.slice(0,3).map(o=>({guest:Math.max(0,Math.min(guests.length-1,Number(o.g)||0)),chain:Math.max(0,Math.min(2,Number(o.c)||0)),level:Math.max(0,Math.min(4,Number(o.l)||0))})):[],upgrades:Array.isArray(legacy.D)?legacy.D.filter(n=>Number.isInteger(n)&&n>=0&&n<upgrades.length):[],seenIntro:!!legacy.seen,served:Math.max(0,Number(legacy.st)||0)};
   localStorage.setItem('candela-save-v2',JSON.stringify(migrated));return migrated;
  }
  return defaultState();
 }catch{return defaultState()}
}
function save(){try{localStorage.setItem('candela-save-v2',JSON.stringify(state))}catch{notify('Speicherplatz nicht verfügbar – Spielstand bleibt vorerst offen.')}}
function randomOrder(){const maxLevel=Math.min(3,Math.floor(state.stars/8));return {guest:Math.floor(Math.random()*guests.length),chain:Math.floor(Math.random()*3),level:Math.floor(Math.random()*(maxLevel+1))}}
function init(){
 if(!state.board){state.board=Array(SIZE).fill(null);[1,3,5].forEach((p,c)=>state.board[p]={type:'generator',chain:c});for(let n=0;n<8;n++){let p;do{p=COLS+Math.floor(Math.random()*(SIZE-COLS))}while(state.board[p]);state.board[p]={type:'item',chain:Math.floor(Math.random()*3),level:0}}}
 if(!Array.isArray(state.orders))state.orders=[];
 while(state.orders.length<3)state.orders.push(randomOrder());
 if(state.orders.length>3)state.orders=state.orders.slice(0,3);
}
function tickEnergy(){
 const now=Date.now();
 if(state.energy>=MAX_ENERGY){state.energy=MAX_ENERGY;state.energyAt=now;return}
 const elapsed=Math.max(0,now-state.energyAt),gained=Math.floor(elapsed/REGEN_MS);
 if(gained){state.energy=Math.min(MAX_ENERGY,state.energy+gained);state.energyAt+=gained*REGEN_MS;if(state.energy===MAX_ENERGY)state.energyAt=now}
}
function updateHud(){
 tickEnergy();
 $('#energy').textContent=state.energy+'/'+MAX_ENERGY;
 $('#coins').textContent=state.coins.toLocaleString('de-DE');
 $('#stars').textContent=state.stars.toLocaleString('de-DE');
 $('#energy-fill').style.width=(state.energy/MAX_ENERGY*100)+'%';
 if(state.energy===MAX_ENERGY)$('#energy-time').textContent='Energie voll';
 else $('#energy-time').textContent='Nächste in '+Math.ceil((REGEN_MS-(Date.now()-state.energyAt))/1000)+' s';
 const level=Math.min(upgrades.length,state.upgrades.length);
 $('#chapter').textContent='KAPITEL '+(level+1)+' · '+(level===0?'NEUSTART':level<upgrades.length?'CAND​ELA WÄCHST':'LEGENDE');
}
function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function showModal(title,body,buttons=[{label:'Alles klar',kind:'primary'}]){
 $('#modal-title').textContent=title;$('#modal-body').innerHTML=body;const actions=$('#modal-actions');actions.innerHTML='';
 buttons.forEach(b=>{const btn=document.createElement('button');btn.className='modal-btn '+(b.kind==='alt'?'alt':'');btn.textContent=b.label;btn.onclick=()=>{if(b.close!==false)closeModal();if(b.action)b.action()};actions.appendChild(btn)});
 $('#overlay').hidden=false;
}
function closeModal(){$('#overlay').hidden=true}
function render(){
 const needed=new Set(state.orders.map(o=>o.chain+'-'+o.level));
 $('#board').innerHTML=state.board.map((item,index)=>{
  let content='';
  if(item?.type==='generator'){const c=chains[item.chain];content=`<div class="tile generator"><span class="emoji">${c.icon}</span><small>${c.name}</small><small>⚡ 1</small></div>`}
  else if(item?.type==='item'){const c=chains[item.chain],it=c.items[item.level];content=`<div class="tile ${item.level>=3?'high':''} ${item.pop?'pop':''} ${selected===index?'selected':''}"><span class="emoji">${it[0]}</span><span class="level">${'●'.repeat(item.level+1)}</span></div>`;item.pop=false}
  return `<div class="cell ${item?.type==='item'&&needed.has(item.chain+'-'+item.level)?'target':''}" data-index="${index}">${content}</div>`;
 }).join('');
 $('#orders').innerHTML=state.orders.map((o,index)=>{
  const guest=guests[o.guest],dish=chains[o.chain].items[o.level],ready=state.board.some(x=>x?.type==='item'&&x.chain===o.chain&&x.level===o.level);
  const selectedReady=selected!==null&&state.board[selected]?.type==='item'&&state.board[selected].chain===o.chain&&state.board[selected].level===o.level;
  return `<button class="order ${selectedReady?'ready':''}" data-order="${index}" aria-label="Bestellung ${guest[0]}: ${dish[1]} für ${rewards[o.level]} Münzen"><span class="customer">${guest[1]}</span><span class="customer-name">${guest[0]}</span><span class="order-dish">${dish[0]}</span><span class="dish-name">${dish[1]}</span><span class="reward">+${rewards[o.level]} 🪙</span><span class="serve">SERVIEREN</span></button>`;
 }).join('');
 $('#order-count').textContent=state.orders.length+' hungrige Gäste';
 updateHud();
}
function burst(index){const cell=$('#board').children[index];if(!cell)return;cell.animate([{transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:240,easing:'ease-out'})}
function canMerge(a,b){const x=state.board[a],y=state.board[b];return x?.type==='item'&&y?.type==='item'&&x.chain===y.chain&&x.level===y.level&&x.level<4}
function merge(from,to){
 const item=state.board[from];state.board[to]={type:'item',chain:item.chain,level:item.level+1,pop:true};state.board[from]=null;
 state.coins+=item.level+1;selected=null;save();render();burst(to);
 if(item.level+1===4)notify('✨ '+chains[item.chain].items[4][1]+' freigeschaltet!');
 else notify('Gut kombiniert! +'+(item.level+1)+' Münzen');
}
function spawn(generatorIndex){
 tickEnergy();
 if(state.energy<1){notify('Keine Energie mehr. Der nächste Punkt kommt bald zurück.');return}
 let destination=-1,best=Infinity;
 state.board.forEach((v,i)=>{if(!v){const distance=Math.abs(Math.floor(i/COLS)-Math.floor(generatorIndex/COLS))+Math.abs(i%COLS-generatorIndex%COLS);if(distance<best){best=distance;destination=i}}});
 if(destination<0){notify('Dein Brett ist voll. Verschmelze Teile oder liefere eine Bestellung.');return}
 state.energy--;state.board[destination]={type:'item',chain:state.board[generatorIndex].chain,level:Math.random()<.12?1:0,pop:true};save();render();burst(destination);
}
function deliver(index,orderIndex){
 const item=state.board[index],order=state.orders[orderIndex];
 if(!item||item.type!=='item'||!order||item.chain!==order.chain||item.level!==order.level){notify('Das ist leider nicht die richtige Bestellung.');return}
 state.board[index]=null;state.coins+=rewards[order.level];state.stars++;state.served++;state.orders[orderIndex]=randomOrder();selected=null;save();render();notify('Bestellung erledigt! +'+rewards[order.level]+' Münzen · +1 Ruf');
 if(state.served%5===0){const line=gossipLines[Math.floor(Math.random()*gossipLines.length)];$('#gossip').innerHTML='<b>'+line[0]+':</b> '+line[1]}
}
function move(from,to){
 if(from===to){tap(from);return}
 if(!state.board[from])return;
 if(!state.board[to]){state.board[to]=state.board[from];state.board[from]=null;selected=null;save();render();return}
 if(canMerge(from,to)){merge(from,to);return}
 if(state.board[from].type==='item'&&state.board[to].type==='item'){[state.board[from],state.board[to]]=[state.board[to],state.board[from]];selected=null;save();render();return}
 notify('Diese beiden Felder lassen sich nicht tauschen.');
}
function tap(index){
 const item=state.board[index];if(!item)return;
 if(item.type==='generator'){selected=null;spawn(index);return}
 if(selected===null||!state.board[selected])selected=index;
 else if(selected===index)selected=null;
 else if(canMerge(selected,index)){const from=selected;merge(from,index);return}
 else selected=index;
 render();
}
function onBoardDown(event){
 const cell=event.target.closest('.cell');if(!cell)return;
 const index=Number(cell.dataset.index);if(!state.board[index])return;
 drag={index,startX:event.clientX,startY:event.clientY,moved:false,pointerId:event.pointerId};
 try{$('#board').setPointerCapture(event.pointerId)}catch{}
}
function onBoardMove(event){
 if(!drag)return;
 if(!drag.moved){if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<9)return;drag.moved=true;selected=null;
  const item=state.board[drag.index];const ghost=document.createElement('div');ghost.className='ghost';ghost.textContent=item.type==='generator'?chains[item.chain].icon:chains[item.chain].items[item.level][0];ghost.style.width='54px';ghost.style.height='54px';document.body.appendChild(ghost);drag.ghost=ghost;
  const source=$('#board').children[drag.index].firstElementChild;if(source)source.style.opacity='.25';
 }
 if(drag.ghost){drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px'}
}
function onBoardUp(event){
 if(!drag)return;const d=drag;drag=null;if(d.ghost)d.ghost.remove();
 if(!d.moved){tap(d.index);return}
 const source=$('#board').children[d.index]?.firstElementChild;if(source)source.style.opacity='';
 const target=document.elementFromPoint(event.clientX,event.clientY),order=target?.closest('.order'),cell=target?.closest('.cell');
 if(order&&state.board[d.index]?.type==='item')deliver(d.index,Number(order.dataset.order));
 else if(cell)move(d.index,Number(cell.dataset.index));
 else render();
}
function openShop(){
 const html=upgrades.map((u,i)=>{const bought=state.upgrades.includes(i);return `<div class="shop-row"><div class="shop-icon">${u.icon}</div><div class="shop-copy"><b>${u.name}</b><small>${bought?'Bereits freigeschaltet':u.cost+' Münzen'}</small></div><button class="buy" data-upgrade="${i}" ${bought?'disabled':''}>${bought?'ERLEDIGT':'KAUFEN'}</button></div>`}).join('');
 showModal('Candela wird schöner',`<p>Jede Renovierung bringt ein neues Kapitel in der Geschichte von Magdalena und Alp.</p><div class="progress"><span style="width:${state.upgrades.length/upgrades.length*100}%"></span></div>${state.upgrades.length} von ${upgrades.length} Ausbauten abgeschlossen.<div>${html}</div>`,[{label:'Schließen',kind:'alt'}]);
}
function buyUpgrade(index){
 const u=upgrades[index];if(!u||state.upgrades.includes(index))return;
 if(state.coins<u.cost){notify('Dir fehlen noch '+(u.cost-state.coins)+' Münzen.');return}
 state.coins-=u.cost;state.upgrades.push(index);save();render();
 showModal('Ein neues Kapitel: '+u.name,`<p>${u.story}</p><p><b>Der Laden sieht schon besser aus. Was die Nachbarn wohl dazu sagen?</b></p>`,[{label:'Weiter feiern',kind:'alt'}]);
}
function help(){
 showModal('So funktioniert Candela',`<p><b>1. Zutaten erzeugen</b><br>Tippe auf Maisfeld, Gemüsebeet oder Getränkebar. Jeder Einsatz kostet einen Energiepunkt.</p><p><b>2. Verschmelzen</b><br>Ziehe zwei gleiche Zutaten aufeinander oder tippe sie nacheinander an. Daraus entsteht die nächste Stufe.</p><p><b>3. Bestellungen erfüllen</b><br>Ziehe das fertige Gericht auf den passenden Gast. Dafür bekommst du Münzen und Restaurant-Ruf.</p><p><b>4. Candela ausbauen</b><br>Mit Münzen schaltest du neue Dekorationen und Story-Kapitel frei. Dein Spielstand wird automatisch gespeichert.</p>`,[{label:'Alles klar',kind:'alt'}]);
}
function settings(){
 showModal('Einstellungen',`<p>Dein Spielstand wird automatisch auf diesem Gerät gespeichert.</p><p>Wenn du ganz neu anfangen möchtest, kannst du den bisherigen Fortschritt zurücksetzen.</p>`,[{label:'Spielstand zurücksetzen',kind:'primary',action:reset},{label:'Zurück zum Spiel',kind:'alt'}]);
}
function reset(){
 showModal('Wirklich neu anfangen?',`<p>Alle Münzen, Bestellungen, Ausbauten und dein Spielfortschritt werden auf diesem Gerät gelöscht.</p>`,[{label:'Ja, zurücksetzen',action:()=>{localStorage.removeItem('candela-save-v2');state=defaultState();selected=null;init();save();render();notify('Ein neuer Tag im Candela beginnt!')}},{label:'Abbrechen',kind:'alt'}]);
}
$('#board').addEventListener('pointerdown',onBoardDown);
$('#board').addEventListener('pointermove',onBoardMove);
$('#board').addEventListener('pointerup',onBoardUp);
$('#board').addEventListener('pointercancel',()=>{if(drag?.ghost)drag.ghost.remove();drag=null;render()});
$('#orders').addEventListener('click',e=>{const order=e.target.closest('.order');if(!order)return;if(selected!==null)deliver(selected,Number(order.dataset.order));else notify('Wähle zuerst ein Gericht auf dem Spielfeld aus.')});
$('#shop').addEventListener('click',openShop);
$('#help').addEventListener('click',help);
$('#settings').addEventListener('click',settings);
$('#modal-body').addEventListener('click',e=>{const button=e.target.closest('[data-upgrade]');if(button)buyUpgrade(Number(button.dataset.upgrade))});
$('#overlay').addEventListener('click',e=>{if(e.target===$('#overlay'))closeModal()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save()}else{tickEnergy();updateHud()}});
function start(){
 init();tickEnergy();render();save();
 if(!state.seenIntro){state.seenIntro=true;save();showModal('Willkommen im Candela!','<p>💃🏻 <b>Magdalena</b> und 🤵🏻 <b>Alp</b> haben das mexikanische Restaurant von Abuela geerbt. Das Lokal braucht dringend frischen Wind – und die Nachbarschaft liefert mehr Gesprächsstoff als Zutaten.</p><p>Deine Aufgabe: Zutaten verschmelzen, Bestellungen erfüllen und Candela Stück für Stück wieder groß machen.</p>',[{label:'¡Vamos!',kind:'alt'}])}
}
start();setInterval(()=>{tickEnergy();updateHud()},1000);
})();