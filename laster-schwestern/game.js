(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const MAX=50,REGEN=15000,SIZE=36,KEY='candela-merge-v3';
const chains=[
 {name:'Mais',items:[['🌽','Mais'],['🫓','Tortilla'],['🌮','Taco'],['🌯','Burrito'],['🫔','Tamal']]},
 {name:'Tomate',items:[['🍅','Tomate'],['🥑','Avocado'],['🥣','Guacamole'],['🍲','Pozole'],['🍛','Mole Poblano']]},
 {name:'Limette',items:[['🍋','Limette'],['🥤','Agua Fresca'],['🍹','Margarita'],['🥃','Tequila Añejo'],['🍾','Fiesta-Flasche']]}
];
const guests=['Doña Rosa','Valentina','Beto'];
const rewards=[10,25,50,90,150];
const seed=[[0,1],[3,1],[5,2],[6,1],[18,0],[21,0],[26,2],[27,1],[31,0]];
const fresh=()=>({energy:MAX,energyAt:Date.now(),coins:0,rep:0,served:0,board:Array(SIZE).fill(null),orders:[{guest:0,chain:0,level:0},{guest:1,chain:1,level:0},{guest:2,chain:2,level:0}]});
let state=fresh(),selected=-1,drag=null,timer=0;
const board=$('#cells-layer'),orders=$('#orders-layer'),ghost=$('#drag-ghost'),toastEl=$('#toast'),modal=$('#modal-backdrop');
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.board)&&s.board.length===SIZE&&Array.isArray(s.orders)&&s.orders.length===3)state={...fresh(),...s}}catch(e){}}
function note(msg){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toastEl.classList.remove('show'),1900)}
function energy(){let n=Date.now();if(state.energy>=MAX){state.energy=MAX;state.energyAt=n;return}let add=Math.floor((n-state.energyAt)/REGEN);if(add>0){state.energy=Math.min(MAX,state.energy+add);state.energyAt+=add*REGEN;if(state.energy===MAX)state.energyAt=n}}
function hud(){energy();$('#energy-value').textContent=state.energy+'/'+MAX;$('#coins-value').textContent=state.coins.toLocaleString('de-DE');$('#rep-value').textContent=state.rep.toLocaleString('de-DE')}
function itemHTML(item){return item?'<span class="game-item">'+chains[item.chain].items[item.level][0]+'</span>':''}
function renderOrders(){orders.innerHTML=state.orders.map((o,i)=>'<button class="order-bubble" data-order="'+i+'" aria-label="'+guests[o.guest]+' · '+chains[o.chain].items[o.level][1]+' servieren"><span class="order-food">'+chains[o.chain].items[o.level][0]+'</span><span class="order-reward">+'+(rewards[o.level]||10)+'</span><span class="order-coin">🪙</span></button>').join('')}
function renderBoard(){board.innerHTML=state.board.map((item,i)=>'<button type="button" class="game-cell'+(i===selected?' selected':'')+'" data-cell="'+i+'" aria-label="Feld '+(i+1)+'">'+itemHTML(item)+'</button>').join('')}
function render(){hud();renderOrders();renderBoard();save()}
function show(title,body,buttons){$('#modal-title').textContent=title;$('#modal-content').innerHTML=body;let target=$('#modal-buttons');target.innerHTML='';(buttons||['Schließen']).forEach(label=>{let b=document.createElement('button');b.className='modal-button';b.textContent=label;b.onclick=close;b.type='button';target.appendChild(b)});modal.hidden=false}
function close(){modal.hidden=true}
function empty(){return state.board.findIndex(v=>!v)}
function nextOrder(old){let max=state.served>10?2:state.served>4?1:0;return{guest:old.guest,chain:Math.floor(Math.random()*3),level:Math.floor(Math.random()*(max+1))}}
function produce(chain){energy();if(state.energy<1)return note('Keine Energie – ein Punkt lädt alle 15 Sekunden.');let pos=empty();if(pos<0)return note('Das Spielfeld ist voll. Verbinde Zutaten oder serviere ein Gericht.');state.energy--;state.board[pos]={chain,level:0};selected=pos;render();note(chains[chain].name+' eingesammelt')}
function merge(from,to){let a=state.board[from],b=state.board[to];if(!a||!b)return false;if(a.chain!==b.chain||a.level!==b.level||a.level>=4)return false;state.board[to]={chain:a.chain,level:a.level+1};state.board[from]=null;state.coins+=a.level+1;selected=-1;render();note(chains[a.chain].items[a.level+1][1]+' hergestellt!');return true}
function serve(itemIndex,orderIndex){let a=state.board[itemIndex],o=state.orders[orderIndex];if(!a||!o)return;if(a.chain!==o.chain||a.level!==o.level)return note('Dieser Gast wartet auf '+chains[o.chain].items[o.level][1]+'.');let reward=rewards[o.level]||10;state.board[itemIndex]=null;state.coins+=reward;state.rep++;state.served++;state.orders[orderIndex]=nextOrder(o);selected=-1;render();note('Bestellung serviert! +'+reward+' Münzen · +1 Ruf')}
function move(from,to){if(from===to)return;if(!state.board[from])return;if(!state.board[to]){state.board[to]=state.board[from];state.board[from]=null;selected=-1;render();return}if(merge(from,to))return;let a=state.board[from];state.board[from]=state.board[to];state.board[to]=a;selected=-1;render()}
function tapCell(i){if(selected<0){if(state.board[i])selected=i;renderBoard();return}if(selected===i){selected=-1;renderBoard();return}if(merge(selected,i))return;if(!state.board[i]){state.board[i]=state.board[selected];state.board[selected]=null;selected=-1;render()}else{selected=i;renderBoard()}}
function cellFrom(target){let e=target&&target.closest('[data-cell]');return e?Number(e.dataset.cell):-1}
function orderFrom(target){let e=target&&target.closest('[data-order]');return e?Number(e.dataset.order):-1}
board.addEventListener('pointerdown',e=>{let i=cellFrom(e.target);if(i<0)return;drag={i,x:e.clientX,y:e.clientY,moved:false};try{board.setPointerCapture(e.pointerId)}catch(_){}});
board.addEventListener('pointermove',e=>{if(!drag)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8&&state.board[drag.i]){drag.moved=true;ghost.textContent=chains[state.board[drag.i].chain].items[state.board[drag.i].level][0];ghost.hidden=false}if(drag.moved){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';board.children[drag.i]?.classList.add('drag-source')}});
board.addEventListener('pointerup',e=>{if(!drag)return;let d=drag;drag=null;ghost.hidden=true;let target=document.elementFromPoint(e.clientX,e.clientY),oi=orderFrom(target),ci=cellFrom(target);board.children[d.i]?.classList.remove('drag-source');if(d.moved){if(oi>=0)serve(d.i,oi);else if(ci>=0)move(d.i,ci);else renderBoard()}else{if(oi>=0){if(selected>=0)serve(selected,oi);else note('Wähle zuerst ein Gericht auf dem Brett.')}else if(ci>=0)tapCell(ci)}});
board.addEventListener('pointercancel',()=>{drag=null;ghost.hidden=true;renderBoard()});
$$('[data-generator]').forEach(b=>b.addEventListener('click',()=>produce(Number(b.dataset.generator))));
orders.addEventListener('click',e=>{let i=orderFrom(e.target);if(i<0)return;if(selected>=0)serve(selected,i);else note('Wähle zuerst das passende Gericht auf dem Brett.')});
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>{let tab=b.dataset.tab;if(tab==='shop'){let list=[['🪅','Piñata',80],['🕯️','Tischkerzen',120],['🌵','Kakteen-Terrasse',200],['🎺','Mariachi-Bühne',320]];show('Casa Candela ausbauen','<p>Investiere deine Münzen in das Restaurant.</p>'+list.map(x=>'<div class="shop-row"><b>'+x[0]+'</b><span>'+x[1]+'<br><small>'+x[2]+' Münzen</small></span></div>').join(''));}else if(tab==='recipes')show('Rezeptbuch von Abuela',chains.map(c=>'<p><b>'+c.name+':</b> '+c.items.map(x=>x[1]).join(' → ')+'</p>').join(''));else if(tab==='missions')show('Missionen','<p>Gäste bedient: '+state.served+'</p><p>Münzen gesammelt: '+state.coins+'</p><p>Restaurant-Ruf: '+state.rep+'</p>');else if(tab==='events')show('Candela-Feste','<p>Das nächste Fest wird vorbereitet. Bis dahin wartet die Küche auf dich!</p>');else note('Verbinde gleiche Zutaten und erfülle die Bestellungen!')}));
$('#settings').addEventListener('click',()=>show('Spieloptionen','<p>Dein Fortschritt wird automatisch auf diesem Gerät gespeichert.</p><p>'+state.served+' Bestellungen serviert · '+state.rep+' Rufpunkte.</p>',['Weiter spielen','Spielstand zurücksetzen']));
$('#modal-buttons').addEventListener('click',e=>{if(e.target.textContent==='Spielstand zurücksetzen'){state=fresh();seed.forEach(([i,c])=>state.board[i]={chain:c,level:0});selected=-1;close();render();note('Ein neuer Tag bei Casa Candela beginnt!')}});
$('#energy-plus').addEventListener('click',()=>show('Energie','<p>Ein Zutaten-Erzeuger kostet einen Energiepunkt. Ein Punkt regeneriert sich alle 15 Sekunden.</p>'));
$('#coins-plus').addEventListener('click',()=>show('Münzen','<p>Verschmelze Zutaten und serviere die fertigen Gerichte an deine Gäste.</p>'));
$('#modal-close').addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close()});
function start(){load();if(!state.board.some(Boolean))seed.forEach(([i,c])=>state.board[i]={chain:c,level:0});render();setInterval(()=>{let old=state.energy;energy();if(old!==state.energy)hud();},1000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else{energy();hud()}});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
for(let t of ['gesturestart','gesturechange','gestureend'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
async function loadArt(){
 try{
  const parts=await Promise.all(['./art-1.b64','./art-2.b64'].map(async url=>{
   const response=await fetch(url,{cache:'no-store'});
   if(!response.ok)throw new Error('Artwork-Datei nicht geladen: '+url);
   return (await response.text()).trim();
  }));
  $('#stage-art').src='data:image/webp;base64,'+parts.join('');
 }catch(error){console.error('Casa Candela artwork:',error);note('Die Bühnenillustration konnte nicht geladen werden.')}
}
start();loadArt();
})();