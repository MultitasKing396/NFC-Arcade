import {
  createInitialState, cloneState, rollDice, startOpening, beginTurn,
  legalNextMoves, playLegalMove, finishTurn, applyTurnSequence, legalTurnSequences
} from './engine.js';
import { chooseComputerTurn } from './ai.js';
import { loadGame, saveGame, clearGame, loadStats, saveStats, loadHistory, addHistory } from './storage.js';

if ('serviceWorker' in navigator) { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {}); }

const $ = id => document.getElementById(id);
const ui = {
  menu:$('menu'), game:$('game'), stats:$('stats'), mode:$('mode'), difficulty:$('difficulty'),
  target:$('target'), color:$('color'), diceHistory:$('diceHistory'), customField:$('customField'), customTarget:$('customTarget'),
  difficultyField:$('difficultyField'), resume:$('resume'), message:$('message'), moveHelp:$('moveHelp'),
  roll:$('rollButton'), undo:$('undoButton'), finish:$('finishButton'), dice1:$('dice1'), dice2:$('dice2'),
  diceExtras:$('diceExtras'), diceLog:$('diceLog'), boardDiceTop:$('boardDiceTop'), boardDiceBottom:$('boardDiceBottom'), turnLabel:$('turnLabel'), score:$('matchScore'),
  topLeft:$('topLeft'), topRight:$('topRight'), bottomLeft:$('bottomLeft'), bottomRight:$('bottomRight'),
  bar1:$('bar1'), bar2:$('bar2'), off1:$('off1'), off2:$('off2'), offButton1:$('offButton1'), offButton2:$('offButton2'),
  p1Name:$('player1Name'), p2Name:$('player2Name'), p1Count:$('player1Count'), p2Count:$('player2Count')
};

let state = null;
let match = null;
let settings = null;
let selectedFrom = null;
let turnStart = null;
let turnHasMoved = false;
let diceHistory = [];
let busy = false;
let aiTimer = null;
let generation=0; const pending=new Set(),visualFlights=new Set();
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
function cancelFlights(){for(const ghost of visualFlights){ghost.animation?.cancel();ghost.remove();}visualFlights.clear();document.querySelectorAll(".checker-await").forEach(n=>n.classList.remove("checker-await"));}
function resetTimers(){cancelFlights();generation++;for(const id of pending)clearTimeout(id);pending.clear();busy=false;selectedFrom=null;}
function later(fn,ms){const g=generation;const id=setTimeout(()=>{pending.delete(id);if(g===generation)fn()},ms);pending.add(id);return id;}

let gameNumber = 1;
let stats = loadStats();

const playerColor = player => player === 1 ? match.colors[0] : match.colors[1];
const pointLabel = point => String(point + 1);
const countOnBoard = (s,p) => s.points.reduce((n,stack)=>n+stack[p-1],0);
const totalRemaining = (s,p) => countOnBoard(s,p)+s.bar[p-1];
const opponent = p => p===1?2:1;
const cloneMatch = m => JSON.parse(JSON.stringify(m));

function targetPoints() {
  const n = ui.target.value === 'custom' ? Number(ui.customTarget.value) : Number(ui.target.value);
  return Math.max(1, Math.min(99, Number.isFinite(n) ? Math.round(n) : 5));
}
function readSettings() {
  const mode = ui.mode.value;
  const chosen = ui.color.value;
  let p1 = chosen === 'random' ? (Math.random()<.5?'black':'ivory') : chosen;
  return { mode, difficulty:Number(ui.difficulty.value), target:targetPoints(), p1Color:p1, diceHistory:ui.diceHistory.value==='yes' };
}
function startMatch() {
 $('setupSheet').hidden=true;$('replaceModal').classList.add('hidden');resetTimers();
  if (aiTimer) clearTimeout(aiTimer); aiTimer=null;
  settings = readSettings();
  match = { score:[0,0], target:settings.target, mode:settings.mode, difficulty:settings.difficulty,
    colors:[settings.p1Color, settings.p1Color==='black'?'ivory':'black'], games:0, gameResults:[], startedAt:Date.now() };
  gameNumber = 1; diceHistory = []; selectedFrom = null; turnStart = null; turnHasMoved = false;
  state = createInitialState();
  showGame();
  saveCurrent();
  openingThrow();
}
function showGame() {
  ui.menu.classList.add('hidden'); ui.stats.classList.add('hidden'); ui.game.classList.remove('hidden');
  ui.p1Name.textContent = match.mode==='computer'?'Du':'Spieler 1';
  ui.p2Name.textContent = match.mode==='computer'?'Computer':'Spieler 2';
  document.querySelector('#player1Card .stone').className='stone '+playerColor(1);
  document.querySelector('#player2Card .stone').className='stone '+playerColor(2);
  ui.offButton1.querySelector('.stone').className='stone '+playerColor(1);ui.offButton2.querySelector('.stone').className='stone '+playerColor(2);
  render();
}
function renderHero(){
 const saved=loadGame(), board=saved?.state||createInitialState(),colors=saved?.match?.colors||["black","ivory"];
 const order=[12,13,14,15,16,17,18,19,20,21,22,23,11,10,9,8,7,6,5,4,3,2,1,0];
 $("heroBoard").innerHTML=order.map((point,index)=>{const stack=board.points[point],owner=stack[0]?0:1,count=stack[owner];return '<div class="hero-point '+(index>=12?'bottom':'')+'">'+Array.from({length:Math.min(count,5)},()=>'<i class="checker '+colors[owner]+'"></i>').join('')+'</div>';}).join("");
 const dice=board.remainingDice?.length?board.remainingDice.slice(0,2):[5,3];$("heroDice").replaceChildren(...dice.map((v,i)=>buildDie(v,false,i,1)));
}
function showMenu() {
 resetTimers();
  if (aiTimer) clearTimeout(aiTimer); aiTimer=null; busy=false; ui.game.classList.add('hidden'); ui.stats.classList.add('hidden'); ui.menu.classList.remove('hidden');
  const saved=loadGame(); ui.resume.classList.toggle('hidden',!saved);$('resumeDirect').classList.toggle('hidden',!saved);renderHero();
}
function saveCurrent() {
  if (!match || !state || state.winner) return;
  saveGame({ state, match, settings, turnStart, turnHasMoved, diceHistory, gameNumber });
}
function resumeMatch() {
 $('setupSheet').hidden=true;resetTimers();
  const saved=loadGame(); if(!saved)return;
  state=saved.state; match=saved.match; settings=saved.settings; turnStart=saved.turnStart||null;
  turnHasMoved=!!saved.turnHasMoved; diceHistory=saved.diceHistory||[]; gameNumber=saved.gameNumber||1;
  showGame();
  if(state.opening) openingThrow();
  else if(!state.remainingDice.length&&turnHasMoved)later(completeTurn,350);
  else if(match.mode==='computer' && state.currentPlayer===2) {if(state.remainingDice.length)runComputer();else later(rollTurn,400);}
  else if(!state.remainingDice.length) ui.message.textContent='Würfle, um deinen Zug zu beginnen.';
  saveCurrent();
}
function recordMatch(won) {
  stats=loadStats(); stats.wins += won?1:0; stats.losses += won?0:1; saveStats(stats);
  addHistory({ result:won?'Sieg':'Niederlage', score:match.score.join(' : '), target:match.target,
    date:new Date().toLocaleDateString('de-DE'), mode:match.mode==='computer'?'Computer':'Zwei Spieler' });
}
const dotMap={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
// Front = one, back = six, right = three, left = four, top = two, bottom = five.
const dieAngles={1:[0,0],2:[-90,0],3:[0,-90],4:[0,90],5:[90,0],6:[0,180]};
function dieFace(value,side){return '<span class="die-face '+side+'">'+Array.from({length:9},(_,i)=>'<i'+(dotMap[value].includes(i)?' class="pip"':'')+'></i>').join('')+'</span>'}
function buildDie(value,animate,index,player){
 const die=document.createElement("span");die.className="board-die"+(animate?" rolling":"");die.dataset.value=value;die.setAttribute("aria-label",String(value));
 const [rx,ry]=dieAngles[value];die.style.setProperty("--rx",rx+"deg");die.style.setProperty("--ry",ry+"deg");die.style.setProperty("--die-delay",(index*87)+"ms");die.style.setProperty("--die-from",player===1?"75px":"-75px");die.style.setProperty("--spin-dir",player===1?"1":"-1");
 die.innerHTML='<span class="die-cube">'+dieFace(1,"front")+dieFace(6,"back")+dieFace(3,"right")+dieFace(4,"left")+dieFace(2,"top")+dieFace(5,"bottom")+'</span>';
 return die;
}
function showBoardDice(player,dice,animate=true){
 const target=player===1?ui.boardDiceBottom:ui.boardDiceTop,other=player===1?ui.boardDiceTop:ui.boardDiceBottom;
 document.querySelector(".board-frame").classList.toggle("opening",state.opening);
 if(!state.opening){other.classList.remove("visible");other.innerHTML="";other.dataset.dice="";}
 const signature=dice.join(",");
 if(!animate&&target.dataset.dice===signature&&target.childElementCount)return;
 target.dataset.dice=signature;target.classList.add("visible");
 if(animate){target.replaceChildren(...dice.map((v,i)=>buildDie(v,true,i,player)));return;}
 const old=[...target.children],used=new Set(),positions=new Map(old.map(n=>[n,n.getBoundingClientRect()]));
 for(const [index,value] of dice.entries()){let die=old.find(node=>!used.has(node)&&Number(node.dataset.value)===value);if(!die)die=buildDie(value,false,index,player);used.add(die);if(target.children[index]!==die)target.insertBefore(die,target.children[index]||null);}
 for(const n of old)if(!used.has(n)){
  if(!reducedMotion){const r=positions.get(n),ghost=n.cloneNode(true);ghost.classList.remove("rolling");ghost.classList.add("spent-die");Object.assign(ghost.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});document.body.append(ghost);visualFlights.add(ghost);const a=ghost.animate([{transform:"scale(1)",opacity:1},{transform:"translateY(12px) scale(.6)",opacity:0}],{duration:220,easing:"ease-out"});ghost.animation=a;a.onfinish=a.oncancel=()=>{ghost.remove();visualFlights.delete(ghost);};}
  n.remove();
 }
 if(!reducedMotion)for(const n of used){const prev=positions.get(n),now=n.getBoundingClientRect();if(prev&&Math.abs(prev.left-now.left)>2)n.animate([{translate:(prev.left-now.left)+"px 0"},{translate:"0 0"}],{duration:220,easing:"ease-out"});}
}
function clearBoardDice() {
  ui.boardDiceTop.innerHTML = '';
  ui.boardDiceBottom.innerHTML = '';
  ui.boardDiceTop.classList.remove('visible');
  ui.boardDiceBottom.classList.remove('visible');ui.boardDiceTop.dataset.dice='';ui.boardDiceBottom.dataset.dice='';
}

function openingThrow() {
  if(!state.opening || busy || ui.game.classList.contains('hidden'))return;
  busy=true;selectedFrom=null;
  clearBoardDice();
  ui.dice1.textContent='–';ui.dice2.textContent='–';ui.diceExtras.innerHTML='';
  ui.message.textContent='Das Spielbrett ist bereit …';
  render();
  later(()=>{
    if(ui.game.classList.contains('hidden')){busy=false;return;}
    const [roll1,roll2]=rollDice();
    ui.dice1.textContent=roll1;ui.dice2.textContent=roll2;ui.diceExtras.innerHTML='';
    // Exactly one animated die per player during the opening throw.
    showBoardDice(1,[roll1],true);showBoardDice(2,[roll2],true);
    if(roll1===roll2){
      state.openingRoll={roll1,roll2,tied:true};
      ui.message.textContent='Gleichstand beim Eröffnungswurf – beide würfeln erneut!';
      saveCurrent();
      later(()=>{clearBoardDice();busy=false;openingThrow()},1450);
      return;
    }
    // Keep both dice visible until the animation lands, then award the opening turn.
    later(()=>{
      if(ui.game.classList.contains('hidden')){busy=false;return;}
      state=startOpening(state,roll1,roll2);
      clearBoardDice();
      turnStart=cloneState(state);turnHasMoved=false;
      ui.message.textContent=(state.currentPlayer===1?(match.mode==='computer'?'Du':'Spieler 1'):(match.mode==='computer'?'Computer':'Spieler 2'))+' beginnt und spielt mit beiden Eröffnungswürfeln.';
      busy=false;render();saveCurrent();
      if(match.mode==='computer'&&state.currentPlayer===2)later(runComputer,700);
    },950);
  },1000);
}
function rollTurn() {
  if(ui.game.classList.contains('hidden'))return;
  if(!state || state.opening || state.winner || state.remainingDice.length || busy)return;
  busy=true;selectedFrom=null;turnHasMoved=false;
  const dice=rollDice();state=beginTurn(state,dice);turnStart=cloneState(state);
  diceHistory.unshift({player:state.currentPlayer,dice:dice.slice()});diceHistory=diceHistory.slice(0,8);
  ui.dice1.textContent=dice[0];ui.dice2.textContent=dice[1];
  clearBoardDice();
  ui.diceExtras.innerHTML=dice[0]===dice[1]?'<span>×4</span><span>×4</span>':'';
  ui.message.textContent=(state.currentPlayer===1?(match.mode==='computer'?'Du':'Spieler 1'):(match.mode==='computer'?'Computer':'Spieler 2'))+' ist am Zug.';
  // render() used to replace the animated dice with static copies immediately.
  // Render the turn first, then start the visible rolling animation.
  render();saveCurrent();showBoardDice(state.currentPlayer,dice,true);
  if(!legalNextMoves(state).length){
    ui.message.textContent='Kein gültiger Zug möglich – der Zug wird übersprungen.';
    later(()=>{busy=false;completeTurn()},850);
  }else{
    later(()=>{busy=false;render()},850);
    if(match.mode==='computer'&&state.currentPlayer===2)later(()=>{if(!busy)runComputer()},950);
  }
}
function completeTurn() {
  if(!state || busy || state.winner || state.opening || ui.game.classList.contains('hidden') || (!turnHasMoved && !state.remainingDice.length) || (state.remainingDice.length && legalNextMoves(state).length))return;
  busy=true; selectedFrom=null; state=finishTurn(state); turnStart=null; turnHasMoved=false;
  busy=false;saveCurrent(); render();
  if(match.mode==='computer'&&state.currentPlayer===2) later(rollTurn,500);
  else { ui.message.textContent=state.currentPlayer===1?(match.mode==='computer'?'Du bist am Zug.':'Spieler 1 ist am Zug.'):'Spieler 2 ist am Zug.'; saveCurrent(); }
}
function lastChecker(from,player){
 if(from==="bar")return (player===1?ui.bar1:ui.bar2).querySelector(".checker:last-of-type");
 return document.querySelector('.point[data-point="'+from+'"] .checker:last-of-type');
}
function recordMove(move,player){
 const origin=lastChecker(move.from,player),enemy=move.to!=="off"&&state.points[move.to][player===1?1:0]===1?lastChecker(move.to,opponent(player)):null;
 return {source:origin?.getBoundingClientRect(),sourceColor:playerColor(player),enemy:enemy?.getBoundingClientRect(),enemyColor:playerColor(opponent(player))};
}
function flyChecker(from,to,color,{duration=310,delay=0,target=null,hit=false}={}){
 if(!from||!to||reducedMotion)return Promise.resolve();
 return new Promise(resolve=>{
  const ghost=document.createElement("i");ghost.className="checker flying-checker "+color;Object.assign(ghost.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
  document.body.append(ghost);visualFlights.add(ghost);if(target)target.classList.add("checker-await");
  const x=to.left+to.width/2-from.left-from.width/2,y=to.top+to.height/2-from.top-from.height/2,sz=Math.max(.65,Math.min(1.25,to.width/from.width)),lift=Math.min(26,Math.hypot(x,y)*.12+9);
  const a=ghost.animate([{transform:"translate(0,0) scale(1)",filter:"drop-shadow(0 2px 2px #0006)"},{transform:"translate("+x*.3+"px,"+(y*.3-lift)+"px) scale(1.17)",filter:"drop-shadow(0 12px 8px #0007)",offset:.34},{transform:"translate("+x*.94+"px,"+(y*.94-3)+"px) scale(1.03)",filter:"drop-shadow(0 4px 3px #0007)",offset:.84},{transform:"translate("+x+"px,"+y+"px) scale("+sz+")",filter:"drop-shadow(0 1px 1px #0005)"}],{delay,duration,easing:"cubic-bezier(.15,.55,.24,1)",fill:"both"});
  ghost.animation=a;let done=false;const settle=()=>{if(done)return;done=true;ghost.remove();visualFlights.delete(ghost);if(target?.isConnected){target.classList.remove("checker-await");target.animate([{scale:"1.075",filter:"brightness(1.19)"},{scale:"1",filter:"brightness(1)"}],{duration:130,easing:"ease-out"});}resolve();};a.onfinish=a.oncancel=settle;
 });
}
function animateMove(move,player,record,duration=320){
 const to=move.to==="off"?(player===1?ui.offButton1:ui.offButton2).querySelector(".stone"):lastChecker(move.to,player);
 const promises=[flyChecker(record.source,to?.getBoundingClientRect(),record.sourceColor,{target:move.to==="off"?null:to,duration})];
 if(record.enemy){const bar=opponent(player)===1?ui.bar1:ui.bar2,target=bar.querySelector(".checker:last-of-type");promises.push(flyChecker(record.enemy,target?.getBoundingClientRect(),record.enemyColor,{target,duration:280,delay:Math.round(duration*.54),hit:true}));}
 return Promise.all(promises);
}
async function runComputer() {
  if(ui.game.classList.contains('hidden'))return;
  if(!state || state.currentPlayer!==2 || !state.remainingDice.length || busy)return;
  busy=true;const g=generation;ui.message.textContent='Der Computer überlegt …';render();
  aiTimer=later(async()=>{
    aiTimer=null;
    if(ui.game.classList.contains('hidden')){busy=false;return;}
    const chosen=chooseComputerTurn(state,match.difficulty);
    if(chosen?.moves?.length){
      for(let i=0;i<chosen.moves.length;i++){
        if(ui.game.classList.contains('hidden')){busy=false;return;}
        const move=chosen.moves[i];
        ui.message.textContent='Computer zieht: '+(move.from==='bar'?'Stange':'Punkt '+pointLabel(move.from))+' → '+(move.to==='off'?'Abtragen':'Punkt '+pointLabel(move.to));
        const player=state.currentPlayer,record=recordMove(move,player);
        state=playLegalMove(state,move.from,move.die);selectedFrom=null;turnHasMoved=true;render();saveCurrent();
        await animateMove(move,player,record,390);
        if(g!==generation)return;
        if(state.winner)break;
        if(i<chosen.moves.length-1)await new Promise(r=>setTimeout(r,180));
        if(g!==generation)return;
      }
    }
    if(state.winner){busy=false;finishGame(state.winner,state.result);return;}
    // Always pass an unplayable computer turn and release the human roll control.
    state=finishTurn(state);turnStart=null;turnHasMoved=false;selectedFrom=null;
    busy=false;saveCurrent();
    ui.message.textContent=state.currentPlayer===1?'Du bist am Zug.':'Spieler 2 ist am Zug.';
    render();
    if(match?.mode==='computer' && state.currentPlayer===1 && !state.opening && !state.winner && state.remainingDice.length===0){
      ui.roll.disabled=false;
      ui.roll.removeAttribute('disabled');
    }
  },[350,550,800,1100,1400][match.difficulty-1]);
}
function finishGame(winner,result) {
  busy=false; match.score[winner-1]+=result||1;
  match.games++;
  match.gameResults=match.gameResults||[];
  match.gameResults.push({number:match.games,winner,result:result||1,score:match.score.slice()});
  clearGame();
  const wonMatch=match.score[winner-1]>=match.target;
  if(wonMatch) recordMatch(match.mode==='computer'?winner===1:winner===1);
  const label=result===3?'Dreifachsieg':result===2?'Doppelsieg':'Einfacher Sieg';
  $('resultTitle').textContent=wonMatch?(match.mode==='computer'?(winner===1?'PARTIE GEWONNEN!':'COMPUTER GEWINNT!'):(winner===1?'SPIELER 1 GEWINNT!':'SPIELER 2 GEWINNT!')):label+'!';
  $('resultText').textContent=(winner===1?(match.mode==='computer'?'Du':'Spieler 1'):(match.mode==='computer'?'Computer':'Spieler 2'))+' gewinnt das Spiel mit '+label+'. Spielstand '+match.score[0]+' : '+match.score[1]+'.'+(wonMatch?' Das Match ist entschieden.':' Eine neue Runde bringt dich näher ans Ziel von '+match.target+' Punkten.');
  $('matchOverview').innerHTML='';
  match.gameResults.forEach(game=>{const row=document.createElement('div');row.className='match-overview-row';const left=document.createElement('span');left.textContent='Spiel '+game.number+' · '+(game.result===3?'Dreifachsieg':game.result===2?'Doppelsieg':'Einfacher Sieg');const right=document.createElement('b');right.textContent=game.winner===1?(match.mode==='computer'?'Du':'Spieler 1'):(match.mode==='computer'?'Computer':'Spieler 2');row.append(left,right);$('matchOverview').append(row);});
  $('newMatch').textContent=wonMatch?'NEUES MATCH':'NÄCHSTE RUNDE';
  $('backToMenu').textContent='HAUPTMENÜ';
  $('resultModal').classList.remove('hidden');
  render();
}
function continueMatch() {
 resetTimers();
  if (aiTimer) clearTimeout(aiTimer); aiTimer=null;
  $('resultModal').classList.add('hidden');
  if(match.score[0]>=match.target||match.score[1]>=match.target){match=null;state=null;showMenu();return;}
  state=createInitialState(); gameNumber++; diceHistory=[]; selectedFrom=null; turnStart=null; turnHasMoved=false;
  showGame(); openingThrow(); saveCurrent();
}
let legalForState=null,legalCache=[];
function currentLegal(){if(legalForState!==state){legalForState=state;legalCache=legalNextMoves(state);}return legalCache;}
function renderPoint(point,container,bottom,destinations,sources){
 const [p1,p2]=state.points[point],owner=p1?1:p2?2:0,count=p1+p2;
 let button=container.querySelector('[data-point="'+point+'"]');
 if(!button){button=document.createElement("button");button.type="button";button.className="point"+(bottom?" bottom":"");button.dataset.point=point;button.innerHTML='<span class="point-number">'+pointLabel(point)+'</span><span class="checker-stack"></span>';button.addEventListener("click",()=>pointTapped(point));container.append(button);}
 button.setAttribute("aria-label","Punkt "+pointLabel(point)+", "+count+" Steine");button.classList.toggle("selected",selectedFrom===point);button.classList.toggle("destination",destinations.has(point));button.classList.toggle("legal-source",sources.has(point));button.classList.toggle("occupied",count>0);
 const stack=button.querySelector(".checker-stack"),color=owner?playerColor(owner):"",visible=Math.min(count,5),existing=[...stack.querySelectorAll(".checker")];
 for(let i=visible;i<existing.length;i++)existing[i].remove();
 for(let i=0;i<visible;i++){let c=existing[i];if(!c){c=document.createElement("i");stack.insertBefore(c,stack.querySelector(".overflow-count"));}const awaiting=c.classList.contains("checker-await");c.className="checker "+color+(awaiting?" checker-await":"");}
 let more=stack.querySelector(".overflow-count");if(count>5){if(!more){more=document.createElement("b");more.className="overflow-count";stack.append(more);}more.textContent=count;}else more?.remove();
}
function renderBoard(){
 const legal=currentLegal(),destinations=new Set(legal.filter(x=>x.move.from===selectedFrom).map(x=>x.move.to)),sources=new Set(legal.map(x=>x.move.from));
 [12,13,14,15,16,17].forEach(p=>renderPoint(p,ui.topLeft,false,destinations,sources));
 [18,19,20,21,22,23].forEach(p=>renderPoint(p,ui.topRight,false,destinations,sources));
 [11,10,9,8,7,6].forEach(p=>renderPoint(p,ui.bottomLeft,true,destinations,sources));
 [5,4,3,2,1,0].forEach(p=>renderPoint(p,ui.bottomRight,true,destinations,sources));
 renderBar(ui.bar1,1);renderBar(ui.bar2,2);
 ui.off1.textContent=state.borneOff[0];ui.off2.textContent=state.borneOff[1];
 for(const [player,button] of [[1,ui.offButton1],[2,ui.offButton2]]){const canBearOff=legal.some(x=>x.move.from===selectedFrom&&x.move.to==="off"&&state.currentPlayer===player);button.classList.toggle("ready",canBearOff);button.setAttribute("aria-label","Spieler "+player+" – Stein abtragen, bereits: "+state.borneOff[player-1]);}
 const pips=p=>state.points.reduce((n,stack,i)=>n+stack[p-1]*(p===1?i+1:24-i),state.bar[p-1]*25);ui.p1Count.textContent=totalRemaining(state,1)+' Steine · '+pips(1)+' Pips';ui.p2Count.textContent=totalRemaining(state,2)+' Steine · '+pips(2)+' Pips';
}
function renderBar(container,player) {
  container.innerHTML='';
  const count=state.bar[player-1];
  if(selectedFrom==='bar'&&state.currentPlayer===player)container.style.outline='1px solid #ffe39a';else container.style.outline='none';
  if(count){const c=document.createElement('i');c.className='checker '+playerColor(player);container.append(c);if(count>1){const n=document.createElement('b');n.className='overflow-count';n.textContent=count;container.append(n)}}
  container.parentElement.onclick=()=>{if(state.currentPlayer===player&&count>0)selectSource('bar')};
}
function pointTapped(point) {
  if(busy||!state.remainingDice.length||state.winner || (match.mode==='computer'&&state.currentPlayer===2))return;
  const legal=legalNextMoves(state);
  if(selectedFrom!==null){
    const options=legal.filter(x=>x.move.from===selectedFrom&&x.move.to===point);
    if(options.length){const unique=options[0];performMove(selectedFrom,unique.move.die);return;}
  }
  if(state.bar[state.currentPlayer-1]>0){ui.message.textContent='Du musst zuerst einen Stein von der Stange einsetzen.';return;}
  if(state.points[point][state.currentPlayer-1]>0)selectSource(point);
  else if(selectedFrom!==null){selectedFrom=null;render();ui.moveHelp.textContent='Wähle einen eigenen Steinstapel.';}
}
function selectSource(from) {
  if(!state.remainingDice.length || busy)return;
  const legal=legalNextMoves(state).filter(x=>x.move.from===from);
  if(!legal.length){ui.message.textContent='Mit diesem Stein ist gerade kein Zug möglich.';return;}
  selectedFrom=from;render();
  const destinations=[...new Set(legal.map(x=>x.move.to))].map(to=>to==='off'?'Abtragen':'Punkt '+pointLabel(to));
  ui.moveHelp.textContent='Mögliche Ziele: '+destinations.join(' · ');
}
async function performMove(from,die){
 if(busy)return;const legal=currentLegal().find(x=>x.move.from===from&&x.move.die===die);if(!legal)return;
 const player=state.currentPlayer,record=recordMove(legal.move,player),next=playLegalMove(state,from,die);if(!next)return;
 const g=generation;turnStart=cloneState(state);state=next;selectedFrom=null;turnHasMoved=true;busy=true;
 ui.message.textContent=record.enemy?"Gegnerischer Stein geschlagen.":from==="bar"?"Stein von der Stange eingesetzt.":"Zug ausgeführt.";
 render();saveCurrent();await animateMove(legal.move,player,record,290);if(g!==generation)return;
 busy=false;render();
 if(state.winner){finishGame(state.winner,state.result);return;}
 if(!state.remainingDice.length||!currentLegal().length){ui.message.textContent="Alle möglichen Würfel genutzt.";later(completeTurn,320);}
 else{ui.undo.disabled=false;ui.moveHelp.textContent="Wähle den nächsten Stein für deinen Zug.";}
}
function tapOff(player) {
  if(busy||!state.remainingDice.length||state.currentPlayer!==player || state.winner || (match.mode==='computer'&&player===2))return;
  if(selectedFrom===null){
    ui.message.textContent='Wähle zuerst einen eigenen Stein im Heimfeld aus und tippe danach hier auf „Abtragen“. ';
    ui.moveHelp.textContent='Die Abtragen-Fläche ist jetzt aktiv – zuerst Stein auswählen.';
    return;
  }
  const options=legalNextMoves(state).filter(x=>x.move.from===selectedFrom&&x.move.to==='off');
  if(options.length){performMove(selectedFrom,options[0].move.die);return;}
  ui.message.textContent='Dieser Stein kann mit den übrigen Würfeln nicht abgetragen werden.';
}
function render() {
  if(!state||!match)return;
  renderBoard();ui.score.textContent=match.score.join(' : ');$('scoreTarget').textContent='bis '+match.target;
  $('player1Card').classList.toggle('active',!state.opening&&state.currentPlayer===1);$('player2Card').classList.toggle('active',!state.opening&&state.currentPlayer===2);document.querySelector('.board-frame').classList.toggle('opening',state.opening);
  ui.turnLabel.textContent=state.opening?'Eröffnungswurf':(state.currentPlayer===1?(match.mode==='computer'?'Du am Zug':'Spieler 1 am Zug'):(match.mode==='computer'?'Computer am Zug':'Spieler 2 am Zug'));
  ui.roll.disabled=busy||state.opening||state.winner||state.remainingDice.length>0||(match.mode==='computer'&&state.currentPlayer===2);
  $('rollState').textContent=state.opening?'Eröffnungswurf':state.winner?'Runde beendet':busy?'Bitte warten':state.remainingDice.length?'Würfel nutzen':'Zug beginnen';$('hintButton').disabled=busy||!state.remainingDice.length||(match.mode==='computer'&&state.currentPlayer===2);ui.undo.disabled=!turnStart||!turnHasMoved||busy||(match.mode==='computer'&&state.currentPlayer===2);
  ui.finish.disabled=!state.remainingDice.length||busy||currentLegal().length>0;
  ui.diceLog.textContent=settings?.diceHistory?diceHistory.map(x=>(x.player===1?'S1':'S2')+' '+x.dice.join('/') ).join('   ·   '):'';
  if(state.remainingDice.length){showBoardDice(state.currentPlayer,state.remainingDice,false);ui.dice1.textContent=state.remainingDice[0]??'–';ui.dice2.textContent=state.remainingDice[1]??'–';ui.diceExtras.innerHTML=state.remainingDice.length>2?'<span>×'+state.remainingDice.length+'</span>':'';}
  if(!state.remainingDice.length&& !state.opening){clearBoardDice();ui.dice1.textContent='–';ui.dice2.textContent='–';ui.diceExtras.innerHTML='';}
}
function undoTurn() {
  if(!turnStart||!turnHasMoved||busy)return;
  cancelFlights();for(const id of pending)clearTimeout(id);pending.clear();generation++;
  state=cloneState(turnStart);selectedFrom=null;turnHasMoved=false;
  ui.message.textContent='Dein Zug wurde zurückgesetzt. Du kannst erneut ziehen.';
  render();saveCurrent();
}
function showHints() {
  if(!state.remainingDice.length)return;
  const moves=legalNextMoves(state);
  const list=$('hintRows');list.replaceChildren();if(!moves.length){list.textContent='Kein Zug möglich.';}else{const seen=new Set();for(const x of moves){const m=x.move,key=[m.from,m.to,m.die].join(':');if(seen.has(key))continue;seen.add(key);const button=document.createElement('button');button.type='button';button.className='hint-row';const from=document.createElement('span');from.textContent=m.from==='bar'?'Stange':'Punkt '+pointLabel(m.from);const to=document.createElement('span');to.textContent=m.to==='off'?'Abtragen':'Punkt '+pointLabel(m.to);const die=document.createElement('b');die.textContent=m.die;button.append(from,document.createTextNode('→'),to,die);button.onclick=()=>{$('hintsModal').classList.add('hidden');selectSource(m.from)};list.append(button)}}$('hintsModal').classList.remove('hidden');
}
function showStats() {
  stats=loadStats();const total=stats.wins+stats.losses;
  $('wins').textContent=stats.wins;$('losses').textContent=stats.losses;$('rate').textContent=(total?Math.round(stats.wins/total*100):0)+' %';
  const rows=loadHistory();$('history').innerHTML='';
  if(!rows.length){$('history').textContent='Noch keine abgeschlossenen Matches.';}
  rows.forEach(x=>{const row=document.createElement('div');row.className='history-row';const left=document.createElement('span');left.textContent=x.date+' · '+x.mode;const right=document.createElement('b');right.textContent=x.result+' · '+x.score;row.append(left,right);$('history').append(row);});
  ui.menu.classList.add('hidden');ui.game.classList.add('hidden');ui.stats.classList.remove('hidden');
}
function makeSetupControls(){for(const id of ['mode','difficulty','target','color','diceHistory']){const field=$(id),label=field.parentElement;label.classList.add('setup-field','field-'+id);const wrap=document.createElement('span');wrap.className='setup-options';wrap.setAttribute('role','group');wrap.setAttribute('aria-label',label.firstChild.textContent.trim());for(const opt of field.options){const b=document.createElement('button');b.type='button';b.dataset.value=opt.value;b.className='setup-option';if(id==='color'&&opt.value!=='random'){const disk=document.createElement('i');disk.className='stone '+opt.value;b.append(disk)}b.append(document.createTextNode(id==='target'&&opt.value!=='custom'?opt.value:opt.textContent));b.onclick=()=>{field.value=opt.value;field.dispatchEvent(new Event('change',{bubbles:true}));};wrap.append(b)}const sync=()=>wrap.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===field.value)));field.addEventListener('change',sync);field.hidden=true;label.append(wrap);sync();}}
function wire() {
  makeSetupControls();$('openSetup').onclick=()=>{$('setupSheet').hidden=false;$('closeSetup').focus()};$('closeSetup').onclick=()=>{$('setupSheet').hidden=true;$('openSetup').focus()};$('resumeDirect').onclick=resumeMatch;$('confirmNew').onclick=startMatch;
  ui.mode.addEventListener('change',()=>ui.difficultyField.classList.toggle('hidden',ui.mode.value!=='computer'));
  ui.target.addEventListener('change',()=>ui.customField.classList.toggle('hidden',ui.target.value!=='custom'));
  $('newGame').onclick=()=>{if(loadGame())$('replaceModal').classList.remove('hidden');else startMatch()};ui.resume.onclick=resumeMatch;$('statsButton').onclick=showStats;
  $('statsBack').onclick=showMenu;$('rulesButton').onclick=()=>$('rulesModal').classList.remove('hidden');
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).classList.add('hidden'));
  ui.roll.onclick=rollTurn;ui.undo.onclick=undoTurn;ui.finish.onclick=completeTurn; $('hintButton').onclick=showHints;
  $('menuButton').onclick=()=>{saveCurrent();showMenu()};
  $('resetStats').onclick=()=>$('confirmModal').classList.remove('hidden');
  $('confirmReset').onclick=()=>{stats={wins:0,losses:0};saveStats(stats);try{localStorage.removeItem('nfcArcadeTavlaHistoryV1')}catch{}$('confirmModal').classList.add('hidden');showStats();};
  $('newMatch').onclick=continueMatch;
  $('backToMenu').onclick=()=>{$('resultModal').classList.add('hidden');match=null;state=null;showMenu()};
  ui.offButton1.addEventListener('click',()=>tapOff(1));
  ui.offButton2.addEventListener('click',()=>tapOff(2));
  window.addEventListener('pagehide',saveCurrent);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveCurrent()});
}
// iOS: Doppeltipp-/Pinch-Zoom und Wischbewegungen der Seite unterbinden.
document.addEventListener('gesturestart', event => event.preventDefault(), { passive:false });
document.addEventListener('gesturechange', event => event.preventDefault(), { passive:false });
document.addEventListener('gestureend', event => event.preventDefault(), { passive:false });
document.addEventListener('dblclick', event => event.preventDefault(), { passive:false });
// Keine touchend-Unterdrückung: Zwei schnelle Taps sind nötig, um einen Stein auszuwählen und zu ziehen.
// Zoom-Gesten werden über CSS touch-action sowie die iOS gesture-Events unterbunden.

wire();
const saved=loadGame();ui.resume.classList.toggle('hidden',!saved);$('resumeDirect').classList.toggle('hidden',!saved);renderHero();
