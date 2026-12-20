(()=>{'use strict';
const $=s=>document.querySelector(s),SIZE=42,MAX=50;
const items=[{name:'Mais',icon:'🌽'},{name:'Tomate',icon:'🍅'},{name:'Limette',icon:'🍋'},{name:'Avocado',icon:'🥑'},{name:'Salsa',icon:'🥫'},{name:'Taco',icon:'🌮'},{name:'Quesadilla',icon:'🫔'},{name:'Fiesta-Menü',icon:'🍱'},{name:'Candela-Festmahl',icon:'🍲'}];
const guests=[{name:'Doña Rosa',avatar:'👵🏻',want:0},{name:'Valentina',avatar:'💃🏻',want:1},{name:'Beto',avatar:'🧔🏽',want:1}];
let state={energy:50,coins:0,rep:0,board:Array(SIZE).fill(null),orders:guests.map(g=>({...g})),selected:-1,served:0};
const initial=[[1,0],[3,3],[5,2],[7,1],[9,1],[24,0],[27,0],[32,0],[35,2],[36,1],[39,0]];
function save(){try{localStorage.setItem('candela-merge-save',JSON.stringify(state))}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem('candela-merge-save'));if(s&&Array.isArray(s.board)&&s.board.length===SIZE)state={...state,...s,selected:-1}}catch(e){}}
function seed(){initial.forEach(([i,t])=>state.board[i]={type:t})}
function render(){ $('#energy').textContent=state.energy+'/50';$('#energybar').style.width=(state.energy/50*100)+'%';$('#coins').textContent=state.coins;$('#rep').textContent=state.rep;$('#orders-count').textContent=state.orders.length+' BESTELLUNGEN';
$('#guests').innerHTML=state.orders.map((g,i)=>'<button class="guest" data-order="'+i+'"><div class="order-bubble"><span class="food">'+items[g.want].icon+'</span><span>+10</span><span>🪙</span></div><span class="guest-avatar">'+g.avatar+'</span><b class="guest-name">'+g.name+'</b><div class="guest-sub">'+items[g.want].name+'</div></button>').join('');
$('#board').innerHTML=state.board.map((v,i)=>{const producer=i===1||i===3||i===5;const selected=i===state.selected;return '<button class="cell '+(producer?'producer ':'')+(selected?'selected':'')+'" data-cell="'+i+'" aria-label="Feld '+(i+1)+'">'+(v?'<span class="item">'+(producer?['🌽','🥑','🍹'][[1,3,5].indexOf(i)]:items[v.type].icon)+'</span>'+(producer?'<span class="level">⚡ 1</span>':''):'')+'</button>'}).join('');
}
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1700)}
function spawn(type){const empty=state.board.findIndex((v,i)=>!v&&![1,3,5].includes(i));if(empty<0){toast('Dein Spielfeld ist voll!');return}state.board[empty]={type};}
function produce(i){if(state.energy<=0){toast('Keine Energie mehr!');return}state.energy--;const type={1:0,3:3,5:2}[i];const empty=state.board.findIndex((v,j)=>!v&&![1,3,5].includes(j));if(empty<0){state.energy++;toast('Kein freies Feld!');return}state.board[empty]={type};toast(items[type].name+' eingesammelt');}
function adjacent(a,b){return Math.abs(a-b)===6||Math.abs(a-b)===1&&Math.floor(a/6)===Math.floor(b/6)}
function selectCell(i){const v=state.board[i];if([1,3,5].includes(i)){produce(i);state.selected=-1;render();save();return}if(!v){if(state.selected>=0){const from=state.selected;if(adjacent(from,i)){state.board[i]=state.board[from];state.board[from]=null;state.selected=-1}else{toast('Verbinde benachbarte Zutaten')} }render();save();return}
if(state.selected<0){state.selected=i;render();return}
const from=state.selected;if(from===i){state.selected=-1;render();return}
if(state.board[from]?.type===v.type){state.board[from]=null;state.board[i]={type:Math.min(v.type+1,items.length-1)};state.coins+=2;toast('✨ '+items[Math.min(v.type+1,items.length-1)].name+'!');checkOrders(i)}
else if(adjacent(from,i)){state.board[i]=state.board[from];state.board[from]=v;toast('Zutaten getauscht')}
else toast('Zwei gleiche Zutaten verbinden');
state.selected=-1;render();save()}
function checkOrders(i){const v=state.board[i];if(!v)return;const ix=state.orders.findIndex(g=>g.want===v.type);if(ix>=0){const g=state.orders.splice(ix,1)[0];state.board[i]=null;state.coins+=10;state.rep+=1;toast('Bestellung von '+g.name+' serviert! +10 Münzen');if(!state.orders.length){state.orders=guests.map(g=>({...g}));toast('Alle Gäste glücklich – neue Runde!')}}}
$('#board').addEventListener('click',e=>{const b=e.target.closest('[data-cell]');if(b)selectCell(+b.dataset.cell)});\n$('#guests').addEventListener('click',e=>{const card=e.target.closest('[data-order]');if(!card)return;const order=state.orders[+card.dataset.order];if(!order)return;const pos=state.board.findIndex(v=>v&&v.type===order.want);if(pos<0){toast('Dafür fehlt noch: '+items[order.want].name);return}state.board[pos]=null;state.orders.splice(+card.dataset.order,1);state.coins+=10;state.rep++;toast('Bestellung serviert! +10 Münzen');if(!state.orders.length)state.orders=guests.map(g=>({...g}));render();save()});
$('#settings').addEventListener('click',()=>toast('Casa Candela · Spielstand wird automatisch gespeichert'));
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>toast('Shop kommt mit dem nächsten Kapitel')));
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{const t=b.dataset.tab;if(t!=='Küche')toast(t+' – bald verfügbar')})); 
let start=null;$('#board').addEventListener('touchstart',e=>{const b=e.target.closest('[data-cell]');if(b)start=+b.dataset.cell},{passive:true});$('#board').addEventListener('touchend',e=>{if(start===null)return;const p=e.changedTouches[0],el=document.elementFromPoint(p.clientX,p.clientY)?.closest('[data-cell]');if(el&&+el.dataset.cell!==start){const from=state.board[start],to=state.board[+el.dataset.cell];if(from&&to&&from.type===to.type){state.board[start]=null;state.board[+el.dataset.cell]={type:Math.min(to.type+1,items.length-1)};state.coins+=2;checkOrders(+el.dataset.cell);state.selected=-1;render();save()}}start=null},{passive:true});
load();if(!state.board.some(Boolean))seed();render();save();
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});for(const t of ['gesturestart','gesturechange','gestureend'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
})();