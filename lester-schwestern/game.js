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
const portrait=(index)=>{
 const p=[
  {skin:'#d99a70',shadow:'#a85d43',hair:'#d8d0bd',hairHi:'#fff0d3',cloth:'#762e62',trim:'#f5d276',flower:'#e94c66'},
  {skin:'#c98761',shadow:'#99523e',hair:'#211820',hairHi:'#62404a',cloth:'#c93248',trim:'#f6c45f',flower:'#e94343'},
  {skin:'#d99a70',shadow:'#a85d43',hair:'#24151a',hairHi:'#69404a',cloth:'#bd2d43',trim:'#f5d276',flower:'#ef3d43'},
  {skin:'#bf8058',shadow:'#8e4d39',hair:'#2b211b',hairHi:'#70503b',cloth:'#356d54',trim:'#d7a64e',flower:'#e74d3e'},
  {skin:'#d8a17d',shadow:'#a45f4d',hair:'#e5dfd0',hairHi:'#fff8e6',cloth:'#557b60',trim:'#e7b45b',flower:'#e94d66'},
  {skin:'#bd805b',shadow:'#8e4c36',hair:'#34221b',hairHi:'#75513b',cloth:'#315b79',trim:'#d8a64d',flower:'#e94d4d'}
 ][index%6];
 const hairShape=index===0||index===4
  ? '<path d="M9 42C2 17 15 3 32 3c20-1 32 17 23 43l-8 9-5-23C31 42 21 41 15 29l-2 23z" fill="'+p.hair+'"/><path d="M13 21Q18 4 33 7q16 0 20 18Q38 16 24 16q-5 5-11 5z" fill="'+p.hairHi+'" opacity=".28"/>'
  : '<path d="M9 43C5 17 17 3 33 3c20 0 30 18 22 42l-8 9-5-24Q28 42 15 29l-2 24z" fill="'+p.hair+'"/><path d="M14 18Q23 3 39 9q9 3 13 14Q33 12 14 25z" fill="'+p.hairHi+'" opacity=".22"/>';
 const ornament=index===0||index===2||index===4
  ? '<g transform="translate(13 20)"><circle cx="0" cy="-5" r="4" fill="'+p.flower+'"/><circle cx="5" cy="-1" r="4" fill="'+p.flower+'"/><circle cx="2" cy="5" r="4" fill="'+p.flower+'"/><circle cx="-4" cy="2" r="4" fill="'+p.flower+'"/><circle cx="0" cy="0" r="2" fill="#ffd46e"/></g>'
  : index===3?'<path d="M5 19q27-18 55 0l-6 7H12z" fill="#bd873f" stroke="#f4d18a" stroke-width="2"/><path d="M14 18q18-17 36 0" fill="#f3cf83"/>':'';
 const beard=index===3||index===5?'<path d="M17 37q15 22 30 0l-4 13q-12 13-22 0z" fill="'+p.hair+'"/>':'';
 return '<svg viewBox="0 0 64 76" aria-hidden="true"><defs><linearGradient id="coat'+index+'" x2="0" y2="1"><stop stop-color="'+p.cloth+'"/><stop offset="1" stop-color="#321c34"/></linearGradient><linearGradient id="face'+index+'" x2=".8" y2="1"><stop stop-color="'+p.skin+'"/><stop offset="1" stop-color="'+p.shadow+'"/></linearGradient></defs><ellipse cx="32" cy="72" rx="26" ry="4" fill="#482419" opacity=".3"/><path d="M5 74q2-26 27-27t27 27z" fill="url(#coat'+index+')" stroke="'+p.trim+'" stroke-width="1.5"/><path d="M24 49l8 13 8-13" fill="#fff0d6"/><path d="M17 59l15 13 15-13" stroke="'+p.trim+'" stroke-width="2" fill="none"/>'+hairShape+'<ellipse cx="32" cy="30" rx="17" ry="21" fill="url(#face'+index+')"/><path d="M15 27q1-19 18-20 15 0 18 18-8-7-13-15-9 10-23 17z" fill="'+p.hair+'"/>'+ornament+'<ellipse cx="25" cy="32" rx="1.8" ry="2.4" fill="#2d201d"/><ellipse cx="39" cy="32" rx="1.8" ry="2.4" fill="#2d201d"/><path d="M27 41q5 4 10 0" stroke="#843e39" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="21" cy="39" r="3" fill="#f58c82" opacity=".45"/><circle cx="43" cy="39" r="3" fill="#f58c82" opacity=".45"/>'+beard+'<circle cx="14" cy="43" r="2" fill="'+p.trim+'"/><circle cx="50" cy="43" r="2" fill="'+p.trim+'"/></svg>';
};
function defaultState(){
 return {
  board:null,
  energy:MAX_ENERGY,
  energyAt:Date.now(),
  coins:0,
  stars:0,
  orders:[],
  upgrades:[],
  seenIntro:false,
  served:0
 };
}
let state;
let selected=null;
let drag=null;
let toastTimer=null;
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
state=loadState();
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
  const guest=guests[o.guest],dish=chains[o.chain].items[o.level];
  const selectedReady=selected!==null&&state.board[selected]?.type==='item'&&state.board[selected].chain===o.chain&&state.board[selected].level===o.level;
  return `<button class="order ${selectedReady?'ready':''}" data-order="${index}" aria-label="Bestellung ${guest[0]}: ${dish[1]} für ${rewards[o.level]} Münzen">
    <span class="speech-order"><span class="speech-dish">${dish[0]}</span><b>+${rewards[o.level]} 🪙</b></span>
    <span class="portrait">${portrait(o.guest)}</span>
    <span class="customer-name">${guest[0]}</span>
    <span class="order-caption">${dish[1]}</span>
  </button>`;
 }).join('');
 $('#order-count').textContent=state.orders.length+' OFFEN';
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
$('#events').addEventListener('click',()=>notify('Neue Events kommen bald!'));
$('#missions').addEventListener('click',()=>notify('Deine Missionen werden vorbereitet.'));
$('#modal-body').addEventListener('click',e=>{const button=e.target.closest('[data-upgrade]');if(button)buyUpgrade(Number(button.dataset.upgrade))});
$('#overlay').addEventListener('click',e=>{if(e.target===$('#overlay'))closeModal()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save()}else{tickEnergy();updateHud()}});
function start(){
 init();tickEnergy();render();save();
 if(!state.seenIntro){state.seenIntro=true;save();showModal('Willkommen im Candela!','<p>💃🏻 <b>Magdalena</b> und 🤵🏻 <b>Alp</b> haben das mexikanische Restaurant von Abuela geerbt. Das Lokal braucht dringend frischen Wind – und die Nachbarschaft liefert mehr Gesprächsstoff als Zutaten.</p><p>Deine Aufgabe: Zutaten verschmelzen, Bestellungen erfüllen und Candela Stück für Stück wieder groß machen.</p>',[{label:'¡Vamos!',kind:'alt'}])}
}
start();setInterval(()=>{tickEnergy();updateHud();save()},1000);
})();