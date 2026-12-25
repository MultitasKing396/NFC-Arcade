(()=>{
'use strict';
const $=id=>document.getElementById(id);
const MODES={classic:'CLASSIC',ultimate:'ULTIMATE',vanish:'VANISHING'};
const HELP={classic:'Drei gleiche Zeichen in einer Reihe gewinnen.',ultimate:'Dein Zug bestimmt das kleine Feld, in dem dein Gegner weiterspielen muss.',vanish:'Jeder hat höchstens drei aktive Steine. Beim vierten Zug verschwindet der älteste.'};
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const freshState=()=>({mode:'classic',opponent:'ai',difficulty:'normal',board:Array(9).fill(''),turn:'X',over:false,history:[],series:{bestOf:1,X:0,O:0,round:1},ultimate:Array.from({length:9},()=>Array(9).fill('')),nextBoard:-1,vanish:{X:[],O:[]},winning:[],result:'',lastMove:null});
const clone=o=>JSON.parse(JSON.stringify(o));
const PREF='nfcArcade_ttt_prefs_v5';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
let prefs={mode:'classic',opponent:'ai',difficulty:'normal',bestOf:1,...read(PREF,{})};
function normalizePrefs(p){return{mode:MODES[p.mode]?p.mode:'classic',opponent:p.opponent==='human'?'human':'ai',difficulty:['easy','normal','hard'].includes(p.difficulty)?p.difficulty:'normal',bestOf:[1,3,5,7].includes(+p.bestOf)?+p.bestOf:1}}
prefs=normalizePrefs(prefs);
let state=freshState(),aiTimer=null,boardMode='',cellNodes=[],macroNodes=[];
const storageKey=s=>'nfcArcade_ttt_v4_'+s.mode+'_'+s.opponent+'_'+s.difficulty;
const validBoard=b=>Array.isArray(b)&&b.length===9&&b.every(x=>['','X','O'].includes(x));
function validState(s){return s&&MODES[s.mode]&&validBoard(s.board)&&Array.isArray(s.ultimate)&&s.ultimate.length===9&&s.ultimate.every(validBoard)&&['human','ai'].includes(s.opponent)&&['easy','normal','hard'].includes(s.difficulty)&&['X','O'].includes(s.turn)}
function normalizeState(s){const o={...freshState(),...s};o.history=Array.isArray(s.history)?s.history.filter(validState).slice(-100):[];o.series={...freshState().series,...s.series};o.vanish={X:[],O:[],...(s.vanish||{})};return o}
function persist(){write(storageKey(state),state)}
function saved(p=prefs){const s=read(storageKey(p),null);return validState(s)?normalizeState(s):null}
function progress(s){return !!(s&&(s.board.some(Boolean)||s.ultimate.some(b=>b.some(Boolean))))}
function lineWinner(board){for(const line of LINES){const p=board[line[0]];if(p&&p===board[line[1]]&&p===board[line[2]])return{player:p,line}}return null}
function openBoards(){return state.ultimate.map((b,i)=>({b,i})).filter(x=>!lineWinner(x.b)&&!x.b.every(Boolean)).map(x=>x.i)}
function allowedBoards(){const open=openBoards();return state.nextBoard<0||!open.includes(state.nextBoard)?open:[state.nextBoard]}
function macroResult(){const cells=state.ultimate.map(b=>lineWinner(b)?.player||(b.every(Boolean)?'D':''));for(const line of LINES){const p=cells[line[0]];if(p&&p!=='D'&&line.every(i=>cells[i]===p))return{player:p,line}}return cells.every(Boolean)?{player:'',line:[]}:null}
function capture(){const s=clone(state);s.history=[];return s}
function remember(){state.history.push(capture());if(state.history.length>100)state.history.shift()}
function finish(result){state.over=true;if(result?.player)state.series[result.player]++;state.winning=result?.line||[];state.result=result?.player?result.player+' gewinnt die Partie!':'Unentschieden';render();persist()}
function switchTurn(){state.turn=state.turn==='X'?'O':'X'}
function isAI(){return state.opponent==='ai'&&state.turn==='O'}
function afterMove(){const result=state.mode==='ultimate'?macroResult():lineWinner(state.board);if(result){finish(result);return}const draw=state.mode==='ultimate'?allowedBoards().length===0:state.mode==='classic'?state.board.every(Boolean):false;if(draw||(state.mode==='vanish'&&state.history.length>=100)){finish(null);return}switchTurn();render();persist();scheduleAI()}
function playClassic(i,computer=false){if(state.over||state.board[i]||(!computer&&isAI()))return;remember();state.board[i]=state.turn;state.lastMove={board:0,index:i};afterMove()}
function playVanish(i,computer=false){if(state.over||(!computer&&isAI()))return;const queue=state.vanish[state.turn],oldest=queue.length===3?queue[0]:-1;if(state.board[i]&&i!==oldest)return;remember();if(oldest>=0){state.board[oldest]='';queue.shift()}state.board[i]=state.turn;queue.push(i);state.lastMove={board:0,index:i};afterMove()}
function playUltimate(bi,ci,computer=false){if(state.over||(!computer&&isAI())||!allowedBoards().includes(bi)||state.ultimate[bi][ci])return;remember();state.ultimate[bi][ci]=state.turn;state.lastMove={board:bi,index:ci};state.nextBoard=ci;afterMove()}
let tokenID=0,celebratedKey='';
const SHAPES={
 X:'M19 11 Q23 8 28 13 L50 35 L72 13 Q77 8 81 11 L89 19 Q93 23 87 29 L65 50 L87 72 Q93 77 89 81 L81 89 Q77 93 71 87 L50 65 L28 87 Q23 93 19 89 L11 81 Q7 77 13 71 L35 50 L13 28 Q7 23 11 19 Z',
 O:'M50 9 A41 41 0 1 1 49.999 9 Z M50 30 A20 20 0 1 0 50.001 30 Z'
};
function token(p,enter=false){
 const id='piece'+(++tokenID),shape=SHAPES[p],gold=p==='X';
 const colors=gold?['#efb58a','#b46d49','#8b4930','#582b20','#f9d1ad']:['#bde6d9','#458b88','#2e716d','#184746','#e5f7ea'];
 return '<svg class="piece '+p.toLowerCase()+(enter?' enter':'')+'" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="'+id+'f" x1="0%" y1="0%" x2="95%" y2="100%"><stop stop-color="'+colors[0]+'"/><stop offset=".23" stop-color="'+colors[4]+'"/><stop offset=".43" stop-color="'+colors[1]+'"/><stop offset=".72" stop-color="'+colors[2]+'"/><stop offset=".84" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient><linearGradient id="'+id+'e" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+colors[2]+'"/><stop offset="1" stop-color="'+colors[3]+'"/></linearGradient><linearGradient id="'+id+'l" x1="0%" y1="5%" x2="90%" y2="100%"><stop stop-color="#fff" stop-opacity=".85"/><stop offset=".47" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient></defs><path class="piece-underside" transform="translate(0 5)" d="'+shape+'" fill-rule="evenodd" fill="url(#'+id+'e)" stroke="'+colors[3]+'" stroke-width="2.5"/><path d="'+shape+'" fill-rule="evenodd" fill="url(#'+id+'f)" stroke="'+colors[2]+'" stroke-width="1.25"/><path d="'+shape+'" fill-rule="evenodd" fill="none" stroke="url(#'+id+'l)" stroke-width="2.8" transform="translate(1 1) scale(.98)"/>'+(gold?'<path d="M22 18L50 46L77 18M22 79L50 51L78 79" fill="none" stroke="#fff9d8" stroke-opacity=".23" stroke-width="1.2" stroke-linecap="round"/>':'<circle cx="50" cy="50" r="31" fill="none" stroke="#fff" stroke-opacity=".19" stroke-width="1.1"/>')+'</svg>'
}
function setupBoard(){if(boardMode===state.mode)return;boardMode=state.mode;cellNodes=[];macroNodes=[];const root=$('board');root.replaceChildren();root.classList.toggle('ultimate',state.mode==='ultimate');const add=(parent,i,bi)=>{const b=document.createElement('button');b.type='button';b.className='cell';b.dataset.i=i;b.dataset.b=bi;b.addEventListener('click',()=>state.mode==='ultimate'?playUltimate(bi,i):state.mode==='vanish'?playVanish(i):playClassic(i));parent.append(b);cellNodes.push(b)};if(state.mode==='ultimate'){for(let bi=0;bi<9;bi++){const mini=document.createElement('div');mini.className='mini-board';for(let i=0;i<9;i++)add(mini,i,bi);const overlay=document.createElement('div');overlay.className='mini-overlay';overlay.hidden=true;mini.append(overlay);root.append(mini);macroNodes.push({mini,overlay})}}else for(let i=0;i<9;i++)add(root,i,0)}
function changeCell(el,p,animate){
 if(el.dataset.value===p)return;
 const former=el.querySelector('.piece:not(.leave)');
 if(former){former.classList.remove('enter');former.classList.add('leave');setTimeout(()=>former.remove(),240)}
 if(p){
  el.insertAdjacentHTML('beforeend',token(p,animate));
  if(animate){el.classList.remove('landing');void el.offsetWidth;el.classList.add('landing');setTimeout(()=>el.classList.remove('landing'),450)}
 }
 el.dataset.value=p;
}
function winningCenter(i,area){
 // The overlay's SVG viewBox is 300x300. Convert actual cell centers into it,
 // including the spacing between macro boards and responsive board dimensions.
 const el=state.mode==='ultimate'?macroNodes[i]?.mini:cellNodes[i],r=el?.getBoundingClientRect();
 return r&&area.width&&area.height?[(r.left+r.width/2-area.left)*300/area.width,(r.top+r.height/2-area.top)*300/area.height]:[50+(i%3)*100,50+Math.floor(i/3)*100];
}
function refreshWinGeometry(){
 const line=$('winLine'),conf=$('celebration'),area=line.getBoundingClientRect();
 if(!state.over||state.winning.length!==3||!area.width||!area.height||!line.querySelector('.win-stroke'))return;
 const [a,,z]=state.winning,p=winningCenter(a,area),q=winningCenter(z,area),d='M'+p.join(' ')+'L'+q.join(' ');
 line.querySelectorAll('.win-shadow,.win-stroke').forEach(path=>path.setAttribute('d',d));
 const gradient=line.querySelector('#victoryGold');if(gradient)for(const [attr,value] of [['x1',p[0]],['y1',p[1]],['x2',q[0]],['y2',q[1]]])gradient.setAttribute(attr,value);
 conf.querySelectorAll('[data-win-cell]').forEach(el=>{const [x,y]=winningCenter(+el.dataset.winCell,area);el.style.left=(x/3)+'%';el.style.top=(y/3)+'%'});
}
function renderWinLine(){
 const line=$('winLine'),conf=$('celebration');
 if(!state.over||state.winning.length!==3){line.replaceChildren();conf.replaceChildren();celebratedKey='';return}
 const key=state.mode+':'+state.winning.join(',')+':'+state.turn+':'+state.series.round;
 if(celebratedKey===key){refreshWinGeometry();return}
 celebratedKey=key;line.replaceChildren();conf.replaceChildren();
 const area=line.getBoundingClientRect(),a=state.winning[0],z=state.winning[2],p=winningCenter(a,area),q=winningCenter(z,area),d='M'+p.join(' ')+'L'+q.join(' ');
 // Both paths share a normalized length, dash animation and delay. The shadow
 // cannot flash ahead of the actual golden line, even on a diagonal.
 line.innerHTML='<defs><linearGradient id="victoryGold" gradientUnits="userSpaceOnUse" x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'"><stop stop-color="#d8a85d"/><stop offset=".5" stop-color="#fff6d5"/><stop offset="1" stop-color="#d4aa68"/></linearGradient></defs><path class="win-shadow" pathLength="1" d="'+d+'"/><path class="win-stroke" pathLength="1" d="'+d+'" stroke="url(#victoryGold)"/>';
 state.winning.forEach(i=>{const [x,y]=winningCenter(i,area);const ring=document.createElement('span');ring.className='victory-halo';ring.dataset.winCell=i;ring.style.left=(x/3)+'%';ring.style.top=(y/3)+'%';conf.append(ring);for(let n=0;n<5;n++){const spark=document.createElement('i');spark.className='victory-spark';spark.dataset.winCell=i;spark.style.left=(x/3)+'%';spark.style.top=(y/3)+'%';spark.style.setProperty('--tx',Math.cos(n*1.256+i)*36+'px');spark.style.setProperty('--ty',Math.sin(n*1.256+i)*36+'px');spark.style.setProperty('--delay',(i%3*55+n*13)+'ms');conf.append(spark)}});
}
if(typeof ResizeObserver==='function')new ResizeObserver(refreshWinGeometry).observe($('winLine'));
else window.addEventListener('resize',refreshWinGeometry);
function seriesDone(){return Math.max(state.series.X,state.series.O)>Math.floor(state.series.bestOf/2)}
function render(){setupBoard();const move=state.lastMove;const series=state.series.bestOf>1,done=seriesDone();$('mode-name').textContent=MODES[state.mode];$('seriesScore').textContent=series?state.series.X+' : '+state.series.O:'VS';$('roundLabel').textContent=series?'RUNDE '+state.series.round:'EINZEL';$('name-x').textContent='Spieler 1';$('name-o').textContent=state.opponent==='ai'?'Computer':'Spieler 2';for(const p of ['X','O']){const active=p===state.turn&&!state.over;$('player-'+p.toLowerCase()).classList.toggle('active',active);$('state-'+p.toLowerCase()).textContent=active?'AM ZUG':'WARTET'}$('status').textContent=state.over?'Partie beendet':state.turn+' ist am Zug';$('instruction').textContent=state.over?'':state.mode==='vanish'?(state.vanish[state.turn].length===3?'Der älteste Stein wird beim nächsten Zug ersetzt.':'Setze einen deiner drei Steine.'):state.mode==='ultimate'?(state.nextBoard<0||!openBoards().includes(state.nextBoard)?'Freie Wahl: ein offenes kleines Feld.':'Spiele im hervorgehobenen Feld.'):'Wähle ein freies Feld.';$('result').hidden=!state.over;$('result').textContent=state.result+(series&&done?' · Turnier: '+(state.series.X>state.series.O?'X':'O')+' gewinnt!':'');$('again').hidden=$('resultHome').hidden=!state.over;$('again').querySelector('.action-label').textContent=series&&!done?'Nächste Runde':'Revanche';$('restart').hidden=state.over;$('undo').hidden=false;$('undo').disabled=state.history.length===0;
const allowed=state.mode==='ultimate'?allowedBoards():[];for(const e of cellNodes){const i=+e.dataset.i,bi=+e.dataset.b,p=state.mode==='ultimate'?state.ultimate[bi][i]:state.board[i],oldest=state.mode==='vanish'&&state.vanish[state.turn].length===3&&state.vanish[state.turn][0]===i;const recent=move&&move.board===bi&&move.index===i;if(recent&&state.mode==='vanish'&&e.dataset.value===p&&p&&e.classList.contains('pending'))e.dataset.value='';changeCell(e,p,!!recent);e.disabled=state.over||isAI()||(state.mode==='ultimate'?(!!p||!allowed.includes(bi)):!!p&&!oldest);e.classList.toggle('recent',!!recent);e.classList.toggle('pending',oldest&&!state.over);e.classList.toggle('won',state.mode!=='ultimate'&&state.over&&state.winning.includes(i));e.setAttribute('aria-label',(state.mode==='ultimate'?'Kleines Feld '+(bi+1)+', ':'')+'Feld '+(i+1)+(p?': '+p:': frei'))}
if(state.mode==='ultimate')macroNodes.forEach(({mini,overlay},bi)=>{const w=lineWinner(state.ultimate[bi]),closed=!!w||state.ultimate[bi].every(Boolean);mini.classList.toggle('allowed',allowed.includes(bi)&&!state.over);mini.classList.toggle('closed',closed);mini.classList.toggle('macro-win',state.over&&state.winning.includes(bi));overlay.hidden=!closed;overlay.innerHTML=w?token(w.player):'='});renderWinLine()}
function renderHero(){const s=saved(),root=document.querySelector('.hero-cells');root.replaceChildren();root.classList.toggle('ultimate',!!(progress(s)&&s.mode==='ultimate'));const add=(parent,p)=>{const c=document.createElement('div');c.className='hero-cell';if(p)c.innerHTML=token(p);parent.append(c)};if(progress(s)&&s.mode==='ultimate'){s.ultimate.forEach(b=>{const mini=document.createElement('div');mini.className='mini-board';b.forEach(p=>add(mini,p));root.append(mini)})}else(progress(s)?s.board:['X','','O','','X','','O','','']).forEach(p=>add(root,p));$('resume').hidden=!progress(s)}
function syncPrefs(){document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===prefs.mode)));$('mode-description').textContent=HELP[prefs.mode];$('opponent').value=prefs.opponent;$('difficulty').value=prefs.difficulty;$('difficulty-field').hidden=prefs.opponent==='human';$('bestOf').value=prefs.bestOf;write(PREF,prefs)}
function showPlay(){clearTimeout(aiTimer);$('setup').hidden=true;$('home').hidden=true;$('play').hidden=false;boardMode='';celebratedKey='';pulseView($('play'));render();scheduleAI()}
function newGame(fromPrefs=true){clearTimeout(aiTimer);const old=state,oldSeries=clone(old.series);state={...freshState(),...(fromPrefs?{mode:prefs.mode,opponent:prefs.opponent,difficulty:prefs.difficulty,series:{...freshState().series,bestOf:prefs.bestOf}}:{mode:old.mode,opponent:old.opponent,difficulty:old.difficulty,series:oldSeries,turn:oldSeries.round%2?'X':'O'})};showPlay();persist()}
function nextRound(){const done=seriesDone()||state.series.bestOf===1;if(done){state.series={...freshState().series,bestOf:state.series.bestOf}}else{state.series.round++}newGame(false)}
function leave(){clearTimeout(aiTimer);persist();prefs=normalizePrefs({...state,bestOf:state.series.bestOf});syncPrefs();$('play').hidden=true;$('home').hidden=false;pulseView($('home'));renderHero()}
function undo(){clearTimeout(aiTimer);if(!state.history.length)return;let prior=state.history.pop();if(state.opponent==='ai'&&prior.turn==='O'&&state.history.length)prior=state.history.pop();const remaining=state.history;state={...freshState(),...prior,history:remaining};render();persist();scheduleAI()}
function pulseView(el){el.classList.remove('view-enter');void el.offsetWidth;el.classList.add('view-enter')}
function openSetup(){clearTimeout(aiTimer);if(!$('play').hidden){persist();prefs=normalizePrefs({...state,bestOf:state.series.bestOf});}$('setup-title').textContent=$('play').hidden?'Neues Spiel':'Neue Partie';syncPrefs();$('setup').hidden=false}
function available(b){const a=[];b.forEach((v,i)=>{if(!v)a.push(i)});return a}
function immediateMove(b,p){for(const i of available(b)){b[i]=p;const won=!!lineWinner(b);b[i]='';if(won)return i}return -1}
function minimax(b,p,depth){const w=lineWinner(b);if(w)return w.player==='O'?10-depth:depth-10;if(b.every(Boolean))return 0;let best=p==='O'?-Infinity:Infinity;for(const i of available(b)){b[i]=p;const score=minimax(b,p==='O'?'X':'O',depth+1);b[i]='';best=p==='O'?Math.max(best,score):Math.min(best,score)}return best}
function aiClassic(){const b=state.board,moves=available(b);if(!moves.length)return -1;if(state.difficulty==='easy')return moves[Math.floor(Math.random()*moves.length)];let i=immediateMove(b,'O');if(i<0)i=immediateMove(b,'X');if(i>=0)return i;if(state.difficulty==='normal'){if(!b[4])return 4;const corners=[0,2,6,8].filter(x=>!b[x]);return corners.length?corners[Math.floor(Math.random()*corners.length)]:moves[0]}let best=-Infinity,choice=moves[0];for(const x of moves){b[x]='O';const score=minimax(b,'X',0);b[x]='';if(score>best){best=score;choice=x}}return choice}
function aiVanish(){const sim=state.board.slice(),queue=state.vanish.O.slice();if(queue.length===3)sim[queue.shift()]='';if(state.difficulty!=='easy'){let i=immediateMove(sim,'O');if(i<0)i=immediateMove(sim,'X');if(i>=0)return i}const moves=available(sim);if(!moves.length)return -1;if(state.difficulty==='hard'){let best=-Infinity,choice=moves[0];for(const i of moves){sim[i]='O';let score=lineWinner(sim)?20:(immediateMove(sim,'X')>=0?-5:0);const center=[1,3,5,7].includes(i)?1:0;score+=center;sim[i]='';if(score>best){best=score;choice=i}}return choice}if(!sim[4])return 4;return moves[Math.floor(Math.random()*moves.length)]}
function aiUltimate(){const opts=[];for(const bi of allowedBoards())for(const ci of available(state.ultimate[bi]))opts.push([bi,ci]);if(!opts.length)return null;
 const macroThreat=(bi,ci,player)=>{const b=state.ultimate[bi].slice();b[ci]=player;const local=lineWinner(b);if(!local||local.player!==player)return false;const macro=state.ultimate.map((x,j)=>j===bi?player:(lineWinner(x)?.player|| (x.every(Boolean)?'D':'')));return LINES.some(line=>line.includes(bi)&&line.every(j=>j===bi?macro[j]===player:macro[j]===player))};
 if(state.difficulty!=='easy'){for(const [bi,ci] of opts)if(macroThreat(bi,ci,'O'))return[bi,ci];for(const [bi,ci] of opts)if(macroThreat(bi,ci,'X'))return[bi,ci]}
 if(state.difficulty==='easy')return opts[Math.floor(Math.random()*opts.length)];
 let ranked=opts.map(([bi,ci])=>{const b=state.ultimate[bi];let score=(ci===4?3:([0,2,6,8].includes(ci)?2:1));if(!b[4]&&ci===4)score+=2;const temp=b.slice();temp[ci]='O';if(lineWinner(temp)?.player==='O')score+=10;const block=b.slice();block[ci]='X';if(lineWinner(block)?.player==='X')score+=7;return{move:[bi,ci],score}}).sort((a,b)=>b.score-a.score);return ranked[0].move}
function scheduleAI(){clearTimeout(aiTimer);if(isAI()&&!state.over&&$('setup').hidden)aiTimer=setTimeout(aiMove,430)}
function aiMove(){if(state.over||!isAI())return;if(state.mode==='classic'){const i=aiClassic();if(i>=0)playClassic(i,true)}else if(state.mode==='vanish'){const i=aiVanish();if(i>=0)playVanish(i,true)}else{const m=aiUltimate();if(m)playUltimate(m[0],m[1],true)}}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{prefs.mode=b.dataset.mode;syncPrefs();renderHero()}));
for(const [id,key] of [['opponent','opponent'],['difficulty','difficulty'],['bestOf','bestOf']])$(id).addEventListener('change',()=>{prefs[key]=key==='bestOf'?+$(id).value:$(id).value;syncPrefs();renderHero()});
$('start').addEventListener('click',openSetup);$('gameSetup').addEventListener('click',openSetup);$('closeSetup').addEventListener('click',()=>{$('setup').hidden=true;if(!$('play').hidden)scheduleAI()});$('begin').addEventListener('click',()=>newGame());$('resume').addEventListener('click',()=>{const s=saved();if(s){state=s;showPlay()}});$('back').addEventListener('click',leave);$('resultHome').addEventListener('click',leave);$('restart').addEventListener('click',()=>newGame(false));$('undo').addEventListener('click',undo);$('again').addEventListener('click',nextRound);
window.addEventListener('pagehide',()=>{if(!$('play').hidden)persist()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(!$('play').hidden)persist();clearTimeout(aiTimer)}else if(!$('play').hidden)scheduleAI()});document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
document.querySelector('.rest-x').innerHTML=token('X');document.querySelector('.rest-o').innerHTML=token('O');syncPrefs();renderHero();
})();
