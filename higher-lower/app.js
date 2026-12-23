import {makeDeck,judge,cardName} from "./engine.js";
const $=id=>document.getElementById(id);
$('openSetup').onclick=()=>$('setupSheet').hidden=false;$('closeSetup').onclick=()=>$('setupSheet').hidden=true;
const els={score:$('score'),best:$('best'),theme:$('theme'),gameTitle:$('gameTitle'),controls:$('controls'),duelControls:$('duelControls'),current:$('currentCard'),next:$('nextCard'),area:document.querySelector('.card-area'),label:$('cardLabel'),message:$('message'),higher:$('higher'),lower:$('lower'),joker:$('jokerStatus'),deck:$('deckCount'),start:$('start'),overlay:$('overlay'),dialogTitle:$('dialogTitle'),dialogText:$('dialogText')};
function setMode(next){twoPlayer=next.endsWith('2');endless=next.endsWith('E');mode=twoPlayer?next.slice(0,-1):(endless?next.slice(0,-1):next);document.querySelector('.app').classList.toggle('duel-mode',twoPlayer);els.duelControls.classList.toggle('hidden',!twoPlayer);els.gameTitle.textContent='Guess the Card.';$('modeLabel').textContent=twoPlayer?'Duell':endless?'Endlos':mode==='color'?'Rot / Schwarz':'Hoch / Tief';els.higher.textContent=mode==='higher'?'↑ HÖHER':'ROT';els.lower.textContent=mode==='higher'?'↓ NIEDRIGER':'SCHWARZ';els.higher.classList.toggle('red-choice',mode==='color');els.lower.classList.toggle('black-choice',mode==='color');els.controls.classList.toggle('color-mode',mode==='color');configureDuelButtons();try{best=Number(localStorage.getItem(bestKey())||0)}catch(e){best=0}els.best.textContent=best;els.message.textContent=endless?(mode==='higher'?'Endlos-Modus: Sammle Punkte bis alle 54 Karten durchgespielt sind.':'Endlos-Modus: Tippe Rot oder Schwarz und sammle Punkte bis zum Deckende.'):(mode==='higher'?'Tippe auf Start und rate die nächste Karte.':'Tippe auf Start und rate, ob die nächste Karte rot oder schwarz ist.');}
let deck=[],current=null,score=0,best=0,jokerCharges=[0,0],started=false,finished=false,guess=null,waiting=false,freeRetry=false,restartArmed=false,mode='higher',twoPlayer=false,endless=false,activePlayer=1,playerScores=[0,0],shootout=false,shootoutFirst=null,shootoutOpener=1,shootoutFirstPlayer=1;
const BEST_KEYS={higher:'higherLowerBest',color:'redBlackBest',higherE:'higherLowerEndlessBest',colorE:'redBlackEndlessBest'};
function bestKey(){return twoPlayer?null:(mode+(endless?'E':'') in BEST_KEYS?BEST_KEYS[mode+(endless?'E':'')]:BEST_KEYS[mode])}
function modeId(){return mode+(twoPlayer?'2':(endless?'E':''))}
function updateHomeStatuses(){
  document.querySelectorAll('[data-mode]').forEach(btn=>{
    let state=null;try{state=JSON.parse(localStorage.getItem('guessCardState_'+btn.dataset.mode)||'null')}catch(e){}
    const active=!!(state&&state.started&&!state.finished&&Array.isArray(state.deck));
    btn.classList.toggle('has-active-game',active);
    btn.setAttribute('aria-label',btn.querySelector('strong').textContent+(active?' – Runde läuft, fortsetzen':''));
  });
  renderCover();
}

function saveGameState(){
  if(!started||(!finished&&(waiting||!current)))return;
  const state={deck,current,score,best,jokerCharges,started,finished,guess,waiting,freeRetry,restartArmed,mode,twoPlayer,endless,activePlayer,playerScores,shootout,shootoutFirst,shootoutOpener,shootoutFirstPlayer};
  try{localStorage.setItem('guessCardState_'+modeId(),JSON.stringify(state))}catch(e){}
}
function restoreGameState(id){
  let state;try{state=JSON.parse(localStorage.getItem('guessCardState_'+id)||'null')}catch(e){state=null}
  if(!state||!state.started||state.finished||!state.current||state.waiting||!Array.isArray(state.deck))return false;
  mode=state.mode;twoPlayer=!!state.twoPlayer;endless=!!state.endless;
  deck=state.deck;current=state.current;score=state.score||0;best=state.best||0;jokerCharges=state.jokerCharges||[0,0];started=!!state.started;finished=!!state.finished;guess=state.guess;waiting=false;freeRetry=!!state.freeRetry;restartArmed=false;activePlayer=state.activePlayer||1;playerScores=state.playerScores||[0,0];shootout=!!state.shootout;shootoutFirst=state.shootoutFirst??null;shootoutOpener=state.shootoutOpener||1;shootoutFirstPlayer=state.shootoutFirstPlayer||1;
  setMode(id);document.querySelector('.app').classList.add('playing');
  els.score.textContent=score;els.best.textContent=best;$('scoreOne').textContent=playerScores[0];$('scoreTwo').textContent=playerScores[1];
  updateJoker();updateDeck();renderCard(els.current,current,current==null);els.next.classList.add('hidden');
  els.label.textContent=current?'AKTUELLE KARTE · '+cardName(current):'DEINE STARTKARTE';
  els.start.textContent=finished?'Spiel starten':'Neustarten';els.start.classList.remove('confirm');
  els.message.textContent=finished?'Diese Runde ist beendet. Du kannst sie erneut starten.':'Runde fortgesetzt – viel Glück!';
  setButtons(started&&!finished);updatePlayerTurn();
  if(guess){const pending=guess;setButtons(false);const g=generation;setTimeout(()=>{if(g===generation)choose(pending)},250);}
  if(finished){els.dialogTitle.textContent='Spiel beendet';els.dialogText.textContent=twoPlayer?'Spieler 1: '+playerScores[0]+' Punkte · Spieler 2: '+playerScores[1]+' Punkte.':'Du hast '+score+' Punkte erzielt. Dein Highscore liegt bei '+best+'.';}
  return true;
}

function drawDistinctCard(){return deck.pop()||null}
function configureDuelButtons(){const labels=mode==='higher'?['↑ HÖHER','↓ TIEFER']:['ROT','SCHWARZ'];[['p1a','p1b'],['p2a','p2b']].forEach(ids=>{ $(ids[0]).textContent=labels[0];$(ids[1]).textContent=labels[1];$(ids[0]).classList.toggle('red-choice',mode==='color');$(ids[1]).classList.toggle('black-choice',mode==='color')});updatePlayerTurn()}
function updatePlayerTurn(){if(!twoPlayer)return;['playerOne','playerTwo'].forEach((id,i)=>{$(id).classList.toggle('active',activePlayer===i+1);$(id).classList.toggle('inactive',activePlayer!==i+1)});['p1a','p1b','p2a','p2b'].forEach(id=>$(id).disabled=!started||finished||waiting||(activePlayer===1?!id.startsWith('p1'):!id.startsWith('p2')))}
function setPlayerButtons(on){if(!twoPlayer)return;['p1a','p1b','p2a','p2b'].forEach(id=>$(id).disabled=!on||(activePlayer===1?!id.startsWith('p1'):!id.startsWith('p2')))}
function finishPlayerTurn(){if(twoPlayer){activePlayer=activePlayer===1?2:1;updatePlayerTurn()}}
function updateDeck(){els.deck.textContent=deck.length+' Karten im Deck';const badge=document.querySelector('.deck-top .deck-remaining');if(badge)badge.textContent=deck.length}
function jokerOwner(){return twoPlayer?activePlayer-1:0}
function updateJoker(){if(twoPlayer){$('jokerOne').textContent=jokerCharges[0]+'/2 Joker';$('jokerTwo').textContent=jokerCharges[1]+'/2 Joker';els.joker.textContent='Joker: '+jokerCharges[0]+' / '+jokerCharges[1]}else{els.joker.textContent=jokerCharges[0]+'/2 geladen'}}
function chargeJoker(){const i=jokerOwner();jokerCharges[i]=Math.min(2,jokerCharges[i]+1);updateJoker();const counter=twoPlayer?$('joker'+(i===0?'One':'Two')):els.joker;counter.classList.remove('joker-counter-pop');void counter.offsetWidth;counter.classList.add('joker-counter-pop');counter.addEventListener('animationend',()=>counter.classList.remove('joker-counter-pop'),{once:true})}
function spendJoker(){const i=jokerOwner();if(jokerCharges[i]<=0)return false;jokerCharges[i]--;updateJoker();return true}
function setButtons(on){els.higher.disabled=!on;els.lower.disabled=!on;if(twoPlayer)setPlayerButtons(on)}
const symbols={"♠":"M50 10C32 31 12 41 12 60Q12 84 39 80L34 96H66L61 80Q88 84 88 60C88 41 68 31 50 10Z","♥":"M50 92C14 63 5 45 12 26Q25 4 50 28Q75 4 88 26C95 45 86 63 50 92Z","♦":"M50 3L85 50L50 97L15 50Z","♣":"M50 14C28 14 25 36 35 47C5 35 1 77 25 80Q37 83 44 72L35 96H65L56 72Q65 83 77 80C101 77 95 35 65 47C75 36 72 14 50 14Z"};
function suit(s,cls=""){return '<svg class="'+cls+'" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="'+symbols[s]+'"/></svg>';}
function cardMarkup(c){
 if(c.joker)return '<span class="corner"><b>J</b><i>★</i></span><span class="joker-face"><svg viewBox="0 0 100 140"><path d="M50 5L62 46L95 55L62 63L50 104L38 63L5 55L38 46Z" fill="#c99544" stroke="#674b29" stroke-width="2"/><circle cx="50" cy="55" r="13" fill="#293d64" stroke="#f8dca6" stroke-width="3"/><path d="M20 120h60M28 126h44" stroke="#b48b4f" stroke-width="2"/></svg><b>JOKER</b></span><span class="corner bottom"><b>J</b><i>★</i></span>';
 const n=c.value,coords={2:[[50,20],[50,80]],3:[[50,20],[50,50],[50,80]],4:[[23,20],[77,20],[23,80],[77,80]],5:[[23,20],[77,20],[50,50],[23,80],[77,80]],6:[[23,20],[77,20],[23,50],[77,50],[23,80],[77,80]],7:[[23,20],[77,20],[23,50],[77,50],[23,80],[77,80],[50,35]],8:[[23,20],[77,20],[23,50],[77,50],[23,80],[77,80],[50,35],[50,65]],9:[[23,15],[77,15],[23,37],[77,37],[23,63],[77,63],[23,85],[77,85],[50,50]],10:[[23,15],[77,15],[23,37],[77,37],[23,63],[77,63],[23,85],[77,85],[50,24],[50,76]]};
 const court=n===13?'M12 28L24 42L50 12L76 42L88 28L80 57H20Z':n===12?'M16 35L30 19L50 33L70 19L84 35L78 57H22Z':'M19 30L34 16H66L81 30L76 52H24Z';
 const face=n===1?suit(c.suit,"ace-mark"):n>=11?'<svg class="court-mark" viewBox="0 0 100 140"><rect x="4" y="4" width="92" height="132" rx="8" fill="#f3e5cb" stroke="#c49d57" stroke-width="1.5"/><path d="M10 136V92L30 71H70L90 92V136" fill="#385571" stroke="#243449" stroke-width="2"/><path d="M20 136L34 71L50 105L66 71L80 136" fill="#a43d50"/><path d="M32 73L50 92L68 73" fill="none" stroke="#e0b66a" stroke-width="5"/><path d="M30 50Q28 78 50 82Q72 78 70 50" fill="#eac091" stroke="#71543b" stroke-width="1.5"/><path d="'+court+'" fill="#d2a24d" stroke="#76522f" stroke-width="2"/><path d="M39 61h5m12 0h5M44 70q6 5 12 0" fill="none" stroke="#574435" stroke-width="2"/><path d="M17 133L83 100M20 99L79 133" fill="none" stroke="#dfb96d" stroke-width="2"/></svg>':'<span class="pips">'+coords[n].map(([x,y])=>'<span style="left:'+x+'%;top:'+y+'%">'+suit(c.suit)+'</span>').join('')+'</span>';
 return '<span class="corner"><b>'+c.label+'</b>'+suit(c.suit)+'</span><span class="face">'+face+'</span><span class="corner bottom"><b>'+c.label+'</b>'+suit(c.suit)+'</span>';
}
function renderCard(el,c,back=false){
 el.classList.remove('card-back','joker-card','red','black','correct','wrong');
 if(back){el.classList.add('card-back');el.innerHTML='<span class="back-emblem">✦</span>';}
 else{el.classList.add(c.joker?'joker-card':c.suitClass);el.innerHTML=cardMarkup(c);}
}
function renderCover(){
 let saved=null;for(const btn of document.querySelectorAll('[data-mode]')){try{const v=JSON.parse(localStorage.getItem('guessCardState_'+btn.dataset.mode));if(v?.current&&!v.finished){saved=v.current;break}}catch{}}
 const cards=[{value:13,suit:'♥',suitClass:'red',label:'K'},saved||{value:1,suit:'♠',suitClass:'black',label:'A'},{value:10,suit:'♦',suitClass:'red',label:'10'}];
 document.querySelectorAll('.cover-card').forEach((el,i)=>renderCard(el,cards[i]));
}
function drawNext(){if(deck.length===0){endGame();return}dealNext()}
let generation=0,flight=null;
function animateCard(c,onDone,joker=false){
 const g=generation,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 flight?.cancel();renderCard(els.next,null,true);els.next.classList.remove('hidden','dealing','joker-reveal');
 els.next.style.cssText='';
 const d=document.querySelector('.deck-top').getBoundingClientRect(),t=els.next.getBoundingClientRect(),dx=d.left+d.width/2-t.left-t.width/2,dy=d.top+d.height/2-t.top-t.height/2;
 const duration=reduced?10:570;
 flight=els.next.animate([{transform:'translate('+dx+'px,'+dy+'px) rotateZ(-8deg) rotateY(0deg) scale(.72)',opacity:1},{transform:'translate('+dx*.35+'px,'+(dy*.35-14)+'px) rotateY(90deg) scale(.94)',offset:.48},{transform:'translate(0,-4px) rotateY(0deg) scale(1.02)',offset:.86},{transform:'translate(0,0) rotateY(0) scale(1)',opacity:1}],{duration,easing:'cubic-bezier(.15,.55,.3,1)',fill:'both'});
 let finished=false;const settle=()=>{if(finished)return;finished=true;if(g!==generation)return;els.next.classList.add('hidden');flight?.cancel();flight=null;if(!joker){renderCard(els.current,c);current=c;}else{chargeJoker();}if(onDone)onDone();saveGameState();};
 setTimeout(()=>{if(g===generation&&!finished)renderCard(els.next,c)},Math.round(duration*.48));
 setTimeout(settle,duration+(joker?360:0));
}
function animateDeal(c,onDone){animateCard(c,onDone);}
function animateJokerReveal(onDone){els.message.textContent='Joker gesammelt!';animateCard({joker:true,label:'JOKER'},onDone,true);}
function dealNext(){if(!deck.length)return;const c=drawDistinctCard();if(!c)return;updateDeck();if(c.joker){animateJokerReveal(()=>{if(deck.length===0){endGame();return}dealNext()});return}animateDeal(c,()=>{waiting=false;setButtons(true);els.label.textContent='AKTUELLE KARTE · '+cardName(current);els.message.textContent=twoPlayer?'Spieler '+activePlayer+' beginnt.':mode==='color'?'Welche Farbe hat die nächste Karte?':'Ist die nächste Karte höher oder niedriger?';})}
function start(){generation++;flight?.cancel();flight=null;els.next.classList.add('hidden');try{localStorage.removeItem("guessCardState_"+modeId())}catch(e){}closeDialog();restartArmed=false;shootout=false;shootoutFirst=null;shootoutOpener=1;shootoutFirstPlayer=1;activePlayer=1;playerScores=[0,0];$('scoreOne').textContent='0';$('scoreTwo').textContent='0';els.start.classList.remove('confirm');els.start.textContent='Neustarten';deck=makeDeck();current=null;score=0;jokerCharges=[0,0];started=true;finished=false;guess=null;waiting=true;freeRetry=false;els.score.textContent='0';updateJoker();updatePlayerTurn();updateDeck();setButtons(false);els.start.textContent='Neustarten';els.message.textContent='Die erste Karte wird aufgedeckt …';renderCard(els.current,null,true);els.label.textContent='DEINE STARTKARTE';drawNext()}
function applyDuelOutcome(ok){
  if(twoPlayer&&shootout){finishShootoutAttempt(ok);return}
  if(ok===null){
    guess=null;waiting=false;
    els.message.textContent='Gleicher Kartenwert! Kein Punkt – du darfst direkt noch einmal tippen.';
    setButtons(true);saveGameState();return;
  }
  if(!twoPlayer&&endless&&ok===false){guess=null;waiting=false;if(!deck.length){endGame();return;}els.message.textContent='Falsch! Kein Punkt – weiter geht’s.';setButtons(true);saveGameState();return;}
  if(!twoPlayer&&ok===false){
    if(spendJoker()){els.message.textContent='Leider falsch – deine Joker-Rettung greift! Du darfst erneut raten, ohne Punkt.';guess=null;waiting=false;setButtons(true)}
    else endGame("Falsch geraten – die Runde ist beendet.");
    return;
  }
  if(ok===true){
    if(twoPlayer){playerScores[activePlayer-1]++;$('score'+(activePlayer===1?'One':'Two')).textContent=playerScores[activePlayer-1];els.message.textContent='Richtig! +1 Punkt.'}
    else{score++;els.score.textContent=score;if(score>best){best=score;els.best.textContent=best;try{localStorage.setItem(bestKey(),String(best))}catch(e){}}els.message.textContent='Richtig! +1 Punkt.'}
  }else{
    const rescued=spendJoker();
    els.message.textContent=rescued?'Leider falsch – dein Joker wurde eingesetzt. Kein Punkt; der andere Spieler ist an der Reihe.':'Leider falsch! Kein Punkt – der andere Spieler ist an der Reihe.';
  }
  guess=null;waiting=false;
  if(twoPlayer)finishPlayerTurn();
  if(twoPlayer&&deck.length===0){
    if(playerScores[0]===playerScores[1])beginShootout();
    else endGame();
    return;
  }
  if(!twoPlayer&&deck.length===0){endGame();return;}
  setButtons(true);
}
function beginShootout(){
  finished=false;
  shootout=true;shootoutFirst=null;shootoutOpener=1;shootoutFirstPlayer=1;activePlayer=shootoutOpener;deck=makeDeck();updateDeck();waiting=false;guess=null;
  els.message.textContent='STECHEN! Sudden Death – Spieler 1 beginnt. Beide Spieler bekommen je einen Versuch.';
  els.label.textContent='STECHEN · SPIELER 1';
  updatePlayerTurn();setButtons(true);
}
function finishShootoutAttempt(ok){
  if(ok===null){
    waiting=false;guess=null;
    els.message.textContent='Gleicher Kartenwert im Stechen! Spieler '+activePlayer+' darf erneut tippen.';
    els.label.textContent='STECHEN · SPIELER '+activePlayer;
    updatePlayerTurn();setButtons(true);saveGameState();return;
  }
  const success=ok===true;
  if(shootoutFirst===null){
    shootoutFirst=success;shootoutFirstPlayer=activePlayer;activePlayer=activePlayer===1?2:1;waiting=false;guess=null;
    els.message.textContent=success?'Spieler '+shootoutFirstPlayer+' trifft vor! Spieler '+activePlayer+' muss nachziehen.':'Spieler '+shootoutFirstPlayer+' verfehlt! Spieler '+activePlayer+' muss treffen, um auszugleichen.';
    els.label.textContent='STECHEN · SPIELER '+activePlayer;
    updatePlayerTurn();setButtons(true);saveGameState();return;
  }
  if(success!==shootoutFirst){
    const winner=success?activePlayer:shootoutFirstPlayer;
    els.dialogTitle.textContent='Sieger: Spieler '+winner;
    els.dialogText.textContent='Stechen entschieden! Spieler 1: '+playerScores[0]+' Punkte · Spieler 2: '+playerScores[1]+' Punkte.';
    finishMatch('Stechen entschieden – Spieler '+winner+' gewinnt!');
    return;
  }
  shootoutFirst=null;shootoutOpener=shootoutOpener===1?2:1;activePlayer=shootoutOpener;waiting=false;guess=null;
  if(deck.length===0){deck=makeDeck();updateDeck()}
  els.message.textContent='Beide Spieler '+(success?'haben getroffen':'haben verfehlt')+' – Gleichstand! Spieler '+shootoutOpener+' legt in der nächsten Runde vor.';
  els.label.textContent='STECHEN · SPIELER '+shootoutOpener;
  updatePlayerTurn();setButtons(true);
}
function finishMatch(message){
  finished=true;waiting=true;restartArmed=false;els.start.classList.remove('confirm');els.start.textContent='Spiel starten';setButtons(false);els.message.textContent=message;els.overlay.classList.add('show');saveGameState();
}
function retrySameValue(direction){
  guess=direction;waiting=false;
  els.message.textContent='Gleicher Kartenwert! Deine Auswahl bleibt bestehen – die nächste Karte wird aufgedeckt …';
  setButtons(false);saveGameState();
  const g=generation;setTimeout(()=>{if(g===generation)choose(direction)},450);
}
function choose(direction){
  if(!started||finished||waiting||!current)return;
  guess=direction;waiting=true;setButtons(false);
  if(deck.length===0){if(shootout){deck=makeDeck();updateDeck()}else{endGame();return}}
  const next=drawDistinctCard();if(!next){endGame();return}updateDeck();
  if(next.joker){animateJokerReveal(()=>resolveWithReplacement(direction));return}
  const ok=judge(current,next,mode,direction);
  animateDeal(next,()=>{if(ok!==null)els.current.classList.add(ok?'correct':'wrong');els.label.textContent='AKTUELLE KARTE · '+cardName(current);if(ok===null){retrySameValue(direction);return}applyDuelOutcome(ok)});
}
function resolveWithReplacement(direction){
  if(!deck.length){if(!shootout){endGame();return}deck=makeDeck();updateDeck()}
  const c=drawDistinctCard();if(!c){endGame();return}updateDeck();
  if(c.joker){animateJokerReveal(()=>resolveWithReplacement(direction));return}
  const ok=judge(current,c,mode,direction);
  animateDeal(c,()=>{if(ok!==null)els.current.classList.add(ok?'correct':'wrong');els.label.textContent='AKTUELLE KARTE · '+cardName(current);if(ok===null){retrySameValue(direction);return}applyDuelOutcome(ok)});
}
function endGame(reason){
  if(finished)return;
  finished=true;waiting=true;restartArmed=false;els.start.classList.remove('confirm');els.start.textContent='Spiel starten';setButtons(false);
  if(twoPlayer){
    const a=playerScores[0],b=playerScores[1];
    if(a===b){beginShootout();saveGameState();return}
    els.dialogTitle.textContent=a>b?'Sieger: Spieler 1':'Sieger: Spieler 2';
    els.dialogText.textContent='Spieler 1: '+a+' Punkte · Spieler 2: '+b+' Punkte. Das Kartendeck ist vollständig durchgespielt.';
    els.message.textContent='Match beendet – das Deck ist leer.';
  }else{
    els.dialogTitle.textContent='Spiel beendet';
    els.dialogText.textContent='Du hast '+score+' Punkt'+(score===1?'':'e')+' erzielt. Dein Highscore liegt bei '+best+'.';
    els.message.textContent=reason||'Das Kartendeck ist vollständig durchgespielt.';
  }
  els.overlay.classList.add('show');saveGameState();
}
function closeDialog(){els.overlay.classList.remove('show')}
function requestStartOrRestart(){
  if(started&&!finished){
    if(!restartArmed){
      restartArmed=true;
      els.start.textContent='Sicher';
      els.start.classList.add('confirm');
      return;
    }
    start();
    return;
  }
  start();
}
els.higher.addEventListener('click',()=>choose(mode==='color'?'red':'higher'));els.lower.addEventListener('click',()=>choose(mode==='color'?'black':'lower'));$('p1a').addEventListener('click',()=>{if(twoPlayer&&activePlayer===1)choose(mode==='color'?'red':'higher')});$('p1b').addEventListener('click',()=>{if(twoPlayer&&activePlayer===1)choose(mode==='color'?'black':'lower')});$('p2a').addEventListener('click',()=>{if(twoPlayer&&activePlayer===2)choose(mode==='color'?'red':'higher')});$('p2b').addEventListener('click',()=>{if(twoPlayer&&activePlayer===2)choose(mode==='color'?'black':'lower')});els.start.addEventListener('click',requestStartOrRestart);
document.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>{$('setupSheet').hidden=true;setMode(btn.dataset.mode);$('home').classList.add('hidden');document.querySelector('.app').classList.add('playing');if(!restoreGameState(btn.dataset.mode))start()}));
$('backHome').addEventListener('click',returnHome);$('duelBackHome').addEventListener('click',returnHome);
function returnHome(){saveGameState();generation++;flight?.cancel();flight=null;els.next.classList.add('hidden');closeDialog();started=false;finished=false;document.querySelector('.app').classList.remove('playing','duel-mode');$('home').classList.remove('hidden');updateHomeStatuses();}
$('again').addEventListener('click',()=>{start();$('again').textContent='Nochmal spielen';$('close').textContent='Schließen'});
$('close').addEventListener('click',()=>{closeDialog();$('again').textContent='Nochmal spielen';$('close').textContent='Schließen'});
els.theme.addEventListener('change',()=>{document.body.dataset.theme=els.theme.value;try{localStorage.setItem('higherLowerTheme',els.theme.value)}catch(e){}});
try{best=Number(localStorage.getItem(bestKey())||0);const t=localStorage.getItem('higherLowerTheme');if(t&&['classic','cyber','cosmic'].includes(t)){els.theme.value=t;document.body.dataset.theme=t}}catch(e){}setMode('higher');els.best.textContent=best;updateDeck();updateJoker();updateHomeStatuses();
window.addEventListener('pagehide',saveGameState);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveGameState()});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});document.addEventListener('gestureend',e=>e.preventDefault(),{passive:false});document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
