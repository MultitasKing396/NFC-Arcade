(()=>{
'use strict';
const ROWS=6,COLS=7;
const SAVE_KEY='nfcArcadeVierGewinntSaveV1';
const RESULT_KEY='nfcArcadeVierGewinntResultsV1';
const SETTINGS_KEY='nfcArcadeVierGewinntSettingsV1';
const $=id=>document.getElementById(id);
const EMPTY=()=>Array.from({length:ROWS},()=>Array(COLS).fill(0));
const safeRead=(key,fallback=null)=>{try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}};
const safeWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const safeRemove=key=>{try{localStorage.removeItem(key)}catch{}};
const cloneBoard=b=>b.map(row=>row.slice());
const validMode=v=>v==='ai'||v==='local';
const THEMES={classic:['#e45a61','#f0c86c'],gold:['#d8b66a','#f4ead2'],jade:['#55bd91','#d2e8a4'],ruby:['#e35e82','#8fa4ef']};
const BOARD_STYLES=['emerald','wood','ocean','royal'];
const STONE_STYLES=['classic','gold','jade','ruby'];
let settings={mode:'ai',level:3,boardStyle:'emerald',stoneStyle:'classic'};
const loadedSettings=safeRead(SETTINGS_KEY,{});
if(loadedSettings&&typeof loadedSettings==='object')settings={...settings,...loadedSettings};
if(!validMode(settings.mode))settings.mode='ai';
if(!Number.isInteger(+settings.level)||+settings.level<1||+settings.level>5)settings.level=3;
settings.level=+settings.level;
if(!BOARD_STYLES.includes(settings.boardStyle))settings.boardStyle='emerald';
if(!STONE_STYLES.includes(settings.stoneStyle))settings.stoneStyle='classic';
let results=safeRead(RESULT_KEY,null);
if(!results||typeof results!=='object')results={};
const oldResults=results;
results={
  ai:{wins:0,losses:0,draws:0,...(oldResults.ai||{})},
  local:{p1:0,p2:0,draws:0,...(oldResults.local||{})}
};
let board=EMPTY(),turn=1,mode=settings.mode,level=settings.level,boardStyle=settings.boardStyle,stoneStyle=settings.stoneStyle;
let gameOver=false,thinking=false,animating=false,history=[],lastMove=null,winningCells=[],winner=0;
let aiTimer=null,moveTimer=null,resultTimer=null,gameResultRecorded=false;

function persistSettings(){settings={mode,level,boardStyle,stoneStyle};safeWrite(SETTINGS_KEY,settings)}
function pushUndo(){history.push({board:cloneBoard(board),turn,lastMove:lastMove?lastMove.slice():null});}
function validBoard(b){return Array.isArray(b)&&b.length===ROWS&&b.every(row=>Array.isArray(row)&&row.length===COLS&&row.every(v=>v===0||v===1||v===2))}
function readSave(){const data=safeRead(SAVE_KEY,null);if(!data||!validBoard(data.board)||![1,2].includes(data.turn)||!validMode(data.mode)||!Array.isArray(data.history))return null;
  const convertedHistory=data.history.filter(s=>s&&validBoard(s.board)&&[1,2].includes(s.turn)).map(s=>({board:cloneBoard(s.board),turn:s.turn,lastMove:Array.isArray(s.lastMove)?s.lastMove.slice():null}));
  return{board:cloneBoard(data.board),turn:data.turn,mode:data.mode,level:Number.isInteger(+data.level)&&+data.level>=1&&+data.level<=5?+data.level:3,history:convertedHistory,lastMove:Array.isArray(data.lastMove)?data.lastMove.slice():null,boardStyle:BOARD_STYLES.includes(data.boardStyle)?data.boardStyle:'emerald',stoneStyle:STONE_STYLES.includes(data.stoneStyle)?data.stoneStyle:'classic'};
}
function saveGame(){if(gameOver){safeRemove(SAVE_KEY);updateResumeButton();return;}const data={version:2,board:cloneBoard(board),turn,mode,level,history:history.map(s=>({board:cloneBoard(s.board),turn:s.turn,lastMove:s.lastMove?s.lastMove.slice():null})),lastMove:lastMove?lastMove.slice():null,boardStyle,stoneStyle,updated:Date.now()};safeWrite(SAVE_KEY,data);updateResumeButton()}
function updateResumeButton(){const resume=$('cfResume');resume.classList.toggle('cf-hidden',!readSave())}
function syncLobby(){ $('cfMode').value=mode;$('cfLevel').value=String(level);$('cfBoardStyle').value=boardStyle;$('cfStoneStyle').value=stoneStyle;$('cfLevelField').classList.toggle('cf-hidden',mode!=='ai');persistSettings() }
function setScreen(screen){$('cfLobby').classList.toggle('cf-hidden',screen!=='lobby');$('cfChronicle').classList.toggle('cf-hidden',screen!=='chronicle');$('cfGame').classList.toggle('cf-hidden',screen!=='game');$('cfSignature').classList.toggle('cf-hidden',screen!=='lobby');if(screen==='lobby')updateResumeButton()}
function boardTheme(){const frame=$('cfBoardFrame');frame.classList.remove('wood','ocean','royal');if(boardStyle!=='emerald')frame.classList.add(boardStyle);$('cfBoard').className='cf-board cf-stones-'+stoneStyle;document.documentElement.style.setProperty('--cf-red',THEMES[stoneStyle][0]);document.documentElement.style.setProperty('--cf-yellow',THEMES[stoneStyle][1])}
function setPlayerLabels(){const one=mode==='ai'?'DU':'SPIELER 1';const two=mode==='ai'?'COMPUTER':'SPIELER 2';$('cfPlayerOneName').textContent=one;$('cfPlayerTwoName').textContent=two;$('cfLegendOne').textContent=mode==='ai'?'Du':'Spieler 1';$('cfLegendTwo').textContent=mode==='ai'?'Computer':'Spieler 2'}
function getMoves(b=board){return Array.from({length:COLS},(_,i)=>i).filter(c=>b[0][c]===0)}
function landingRow(b,col){for(let r=ROWS-1;r>=0;r--)if(b[r][col]===0)return r;return -1}
function lineAt(b,row,col,player){const directions=[[0,1],[1,0],[1,1],[1,-1]];for(const[dr,dc]of directions){const line=[[row,col]];for(let sign of [-1,1]){for(let n=1;n<4;n++){const r=row+dr*n*sign,c=col+dc*n*sign;if(r<0||r>=ROWS||c<0||c>=COLS||b[r][c]!==player)break;line.push([r,c])}}if(line.length>=4)return line.slice(0,4)}return null}
function findWinner(b,player){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(b[r][c]===player){const line=lineAt(b,r,c,player);if(line)return line}return null}
function isFull(b){return getMoves(b).length===0}
function render(drop=null){
  const boardEl=$('cfBoard');boardEl.innerHTML='';boardEl.className='cf-board cf-stones-'+stoneStyle;
  const slotHeight=Math.max(30,boardEl.clientHeight/ROWS);
  for(let c=0;c<COLS;c++){
    const col=document.createElement('button');col.type='button';col.className='cf-column';col.setAttribute('aria-label','Stein in Spalte '+(c+1)+' einwerfen');
    col.disabled=gameOver||thinking||animating||(mode==='ai'&&turn===2)||board[0][c]!==0;
    col.addEventListener('click',()=>playColumn(c,false));
    for(let r=0;r<ROWS;r++){
      const slot=document.createElement('span');slot.className='cf-slot';
      const value=board[r][c];
      if(value){
        const stone=document.createElement('i');stone.className='cf-stone '+(value===1?'red':'yellow');
        if(drop&&drop.row===r&&drop.col===c){stone.classList.add('drop');stone.style.setProperty('--cf-fall',(-((ROWS-r)*slotHeight))+'px')}
        if(winningCells.some(p=>p[0]===r&&p[1]===c)){
          slot.classList.add('winning');const index=winningCells.findIndex(p=>p[0]===r&&p[1]===c);stone.style.setProperty('--cf-win-delay',(index*65)+'ms')
        }
        if(lastMove&&lastMove[0]===r&&lastMove[1]===c)slot.classList.add('last-move');
        slot.appendChild(stone)
      }
      col.appendChild(slot)
    }
    boardEl.appendChild(col)
  }
  $('cfGame').dataset.turn=String(turn);
  const currentName=turn===1?(mode==='ai'?'Du':'Spieler 1'):(mode==='ai'?'Computer':'Spieler 2');
  $('cfStatus').textContent=gameOver?(winner===0?'Unentschieden':(winner===1?(mode==='ai'?'Du gewinnst!':'Spieler 1 gewinnt!'):(mode==='ai'?'Computer gewinnt!':'Spieler 2 gewinnt!'))):(thinking?'Computer denkt':currentName+' ist am Zug');
  $('cfSubstatus').textContent=gameOver?'Die Partie ist beendet.':thinking?'Berechnet den nächsten Zug…':animating?'Stein wird eingeworfen…':'Spalte antippen, um den Stein einzuwerfen.';
  $('cfTurnDisc').style.setProperty('--cf-turn-color',turn===1?THEMES[stoneStyle][0]:THEMES[stoneStyle][1]);
  $('cfPlayerOne').classList.toggle('active',!gameOver&&turn===1);$('cfPlayerTwo').classList.toggle('active',!gameOver&&turn===2);
  $('cfUndo').disabled=history.length===0||thinking||animating||gameOver;
}
function recordResult(player){if(gameResultRecorded)return;gameResultRecorded=true;if(mode==='ai'){if(player===1)results.ai.wins++;else if(player===2)results.ai.losses++;else results.ai.draws++}else{if(player===1)results.local.p1++;else if(player===2)results.local.p2++;else results.local.draws++}safeWrite(RESULT_KEY,results)}
function showResult(){
  const title=winner===0?'UNENTSCHIEDEN':winner===1?(mode==='ai'?'DU GEWINNST!':'SPIELER 1 GEWINNT!'):(mode==='ai'?'COMPUTER GEWINNT':'SPIELER 2 GEWINNT!');
  $('cfResultTitle').textContent=title;
  $('cfResultText').textContent=winner===0?'Das Spielfeld ist voll. Eine Revanche wartet schon.':(winner===1?(mode==='ai'?'Vier Steine in einer Reihe. Stark gespielt!':'Spieler 1 hat vier Steine verbunden.'):(mode==='ai'?'Der Computer hat vier Steine verbunden. Versuch es gleich noch einmal.':'Spieler 2 hat vier Steine verbunden.'));
  const confetti=$('cfConfetti');confetti.innerHTML='';if(winner!==0){for(let i=0;i<34;i++){const p=document.createElement('i');p.style.setProperty('--x',(Math.random()*100)+'%');p.style.setProperty('--c',['#d8b66a','#f5ecd8','#55bd91','#e45a61','#f0c86c'][i%5]);p.style.setProperty('--delay',(Math.random()*1.8)+'s');p.style.setProperty('--rot',(Math.random()*180)+'deg');p.style.setProperty('--drift',((Math.random()-.5)*140)+'px');confetti.appendChild(p)}}
  $('cfResult').classList.remove('cf-hidden');$('cfAgain').focus();
}
function finishGame(player,line=null){gameOver=true;winner=player;winningCells=line||[];thinking=false;animating=false;if(aiTimer)clearTimeout(aiTimer);if(moveTimer)clearTimeout(moveTimer);if(resultTimer)clearTimeout(resultTimer);recordResult(player);safeRemove(SAVE_KEY);render();resultTimer=setTimeout(showResult,player===0?250:1100)}
function afterMove(player,row,col){const line=lineAt(board,row,col,player);if(line){finishGame(player,line);return true}if(isFull(board)){finishGame(0,[]);return true}turn=3-player;saveGame();return false}
function playColumn(col,fromAI=false){
  if(gameOver||animating||thinking||(!fromAI&&mode==='ai'&&turn===2))return;
  if(!Number.isInteger(col)||col<0||col>=COLS)return;
  const row=landingRow(board,col);if(row<0)return;
  pushUndo();const player=turn;board[row][col]=player;lastMove=[row,col];winningCells=[];animating=true;
  const ended=afterMove(player,row,col);render({row,col});
  if(ended)return;
  saveGame();
  moveTimer=setTimeout(()=>{animating=false;render();if(mode==='ai'&&turn===2&&!gameOver)startAI()},570);
}
function restore(){const data=readSave();if(!data)return;
  board=data.board;turn=data.turn;mode=data.mode;level=data.level;history=data.history;lastMove=data.lastMove;boardStyle=data.boardStyle;stoneStyle=data.stoneStyle;
  gameOver=false;winner=0;winningCells=[];thinking=false;animating=false;gameResultRecorded=false;
  syncLobby();boardTheme();setPlayerLabels();setScreen('game');render();saveGame();if(mode==='ai'&&turn===2)startAI();
}
function startNewGame(){
  mode=$('cfMode').value;level=+$('cfLevel').value;boardStyle=$('cfBoardStyle').value;stoneStyle=$('cfStoneStyle').value;
  syncLobby();board=EMPTY();turn=1;gameOver=false;thinking=false;animating=false;history=[];lastMove=null;winningCells=[];winner=0;gameResultRecorded=false;
  if(aiTimer)clearTimeout(aiTimer);if(moveTimer)clearTimeout(moveTimer);if(resultTimer)clearTimeout(resultTimer);
  $('cfResult').classList.add('cf-hidden');boardTheme();setPlayerLabels();setScreen('game');render();saveGame();
}
function startAI(){if(mode!=='ai'||turn!==2||gameOver||thinking||animating)return;thinking=true;render();saveGame();const delay=[420,530,650,760,850][level-1];aiTimer=setTimeout(()=>{if(gameOver||mode!=='ai'||turn!==2)return;thinking=false;const col=chooseAI(level);playColumn(col,true)},delay)}
function undo(){if(!history.length||thinking||animating||gameOver)return;const steps=mode==='ai'&&history.length>=2?2:1;for(let i=0;i<steps;i++){const prev=history.pop();if(!prev)break;board=cloneBoard(prev.board);turn=prev.turn;lastMove=prev.lastMove?prev.lastMove.slice():null}winningCells=[];winner=0;gameOver=false;gameResultRecorded=false;render();saveGame()}
function restart(){if(aiTimer)clearTimeout(aiTimer);if(moveTimer)clearTimeout(moveTimer);if(resultTimer)clearTimeout(resultTimer);$('cfResult').classList.add('cf-hidden');board=EMPTY();turn=1;gameOver=false;thinking=false;animating=false;history=[];lastMove=null;winningCells=[];winner=0;gameResultRecorded=false;render();saveGame()}

/* Connect Four evaluator and bounded alpha-beta search. */
function evaluateWindow(cells,player){const opponent=3-player;const own=cells.filter(v=>v===player).length;const other=cells.filter(v=>v===opponent).length;const empty=cells.length-own-other;if(own&&other)return 0;let score=0;if(own===4)score+=100000;if(own===3&&empty===1)score+=120;if(own===2&&empty===2)score+=12;if(own===1&&empty===3)score+=2;if(other===3&&empty===1)score-=145;if(other===2&&empty===2)score-=13;return score}
function evaluatePosition(b,player=2){let score=0;const center=b.map(row=>row[3]).filter(v=>v===player).length;score+=center*7;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)for(const[dr,dc]of [[0,1],[1,0],[1,1],[1,-1]]){const cells=[];for(let k=0;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=ROWS||cc<0||cc>=COLS){cells.length=0;break}cells.push(b[rr][cc])}if(cells.length===4)score+=evaluateWindow(cells,player)}return score}
function immediateMove(b,player){for(const c of getMoves(b)){const r=landingRow(b,c);b[r][c]=player;const win=lineAt(b,r,c,player);b[r][c]=0;if(win)return c}return -1}
function chooseAI(difficulty){const moves=getMoves(board);if(!moves.length)return 3;if(difficulty===1)return moves[Math.floor(Math.random()*moves.length)];
  const win=immediateMove(board,2);if(win>=0)return win;const block=immediateMove(board,1);if(block>=0&&difficulty>=2)return block;
  if(difficulty===2){return moves.slice().sort((a,b)=>Math.abs(a-3)-Math.abs(b-3))[0]}
  if(difficulty===3){let best=-Infinity,options=[];for(const c of moves){const r=landingRow(board,c);board[r][c]=2;const score=evaluatePosition(board,2)+(c===3?4:0);board[r][c]=0;if(score>best){best=score;options=[c]}else if(score===best)options.push(c)}return options[Math.floor(Math.random()*options.length)]}
  let nodes=0;const maxNodes=difficulty===4?28000:85000;const depth=difficulty===4?5:7;const cache=new Map();
  function search(b,remaining,alpha,beta,player){nodes++;const win2=findWinner(b,2),win1=findWinner(b,1);if(win2)return 100000+remaining;if(win1)return -100000-remaining;if(remaining===0||!getMoves(b).length)return evaluatePosition(b,2);
    const key=b.map(row=>row.join('')).join('')+':'+player+':'+remaining;const cached=cache.get(key);if(cached!==undefined)return cached;
    const ordered=getMoves(b).sort((a,z)=>Math.abs(a-3)-Math.abs(z-3));let best=player===2?-Infinity:Infinity;let cutoff=false;
    for(const c of ordered){const r=landingRow(b,c);b[r][c]=player;const val=search(b,remaining-1,alpha,beta,3-player);b[r][c]=0;
      if(player===2){best=Math.max(best,val);alpha=Math.max(alpha,best)}else{best=Math.min(best,val);beta=Math.min(beta,best)}
      if(beta<=alpha||nodes>=maxNodes){cutoff=true;break}
    }
    if(!cutoff)cache.set(key,best);return best;
  }
  let best=-Infinity,choices=[];const ordered=moves.slice().sort((a,b)=>Math.abs(a-3)-Math.abs(b-3));
  for(const c of ordered){const r=landingRow(board,c);board[r][c]=2;const score=search(board,depth-1,-Infinity,Infinity,1);board[r][c]=0;if(score>best){best=score;choices=[c]}else if(score===best)choices.push(c);if(nodes>=maxNodes)break}
  return choices.length?choices[Math.floor(Math.random()*choices.length)]:moves[Math.floor(Math.random()*moves.length)];
}

function renderChronicle(tab='ai'){const isAI=tab==='ai';$('cfTabAI').classList.toggle('active',isAI);$('cfTabLocal').classList.toggle('active',!isAI);const s=isAI?results.ai:results.local;
  const rows=isAI?[["Gewonnen",s.wins],["Verloren",s.losses],["Unentschieden",s.draws]]:[["Siege · Spieler 1",s.p1],["Siege · Spieler 2",s.p2],["Unentschieden",s.draws]];
  $('cfStatsList').innerHTML='';for(const[label,value]of rows){const row=document.createElement('div');row.className='cf-stat-row';const name=document.createElement('span');name.textContent=label;const number=document.createElement('strong');number.textContent=String(value);row.append(name,number);$('cfStatsList').appendChild(row)}
}

$('cfMode').addEventListener('change',()=>{mode=$('cfMode').value;$('cfLevelField').classList.toggle('cf-hidden',mode!=='ai');persistSettings()});
$('cfLevel').addEventListener('change',()=>{level=+$('cfLevel').value;persistSettings()});
$('cfBoardStyle').addEventListener('change',()=>{boardStyle=$('cfBoardStyle').value;persistSettings()});
$('cfStoneStyle').addEventListener('change',()=>{stoneStyle=$('cfStoneStyle').value;persistSettings()});
$('cfStart').addEventListener('click',startNewGame);
$('cfResume').addEventListener('click',restore);
$('cfChronicleOpen').addEventListener('click',()=>{renderChronicle('ai');setScreen('chronicle')});
$('cfChronicleBack').addEventListener('click',()=>setScreen('lobby'));
$('cfTabAI').addEventListener('click',()=>renderChronicle('ai'));
$('cfTabLocal').addEventListener('click',()=>renderChronicle('local'));
$('cfMenu').addEventListener('click',()=>{if(aiTimer)clearTimeout(aiTimer);if(moveTimer)clearTimeout(moveTimer);thinking=false;animating=false;saveGame();setScreen('lobby')});
$('cfUndo').addEventListener('click',undo);
$('cfRematch').addEventListener('click',restart);
$('cfAgain').addEventListener('click',restart);
$('cfResultMenu').addEventListener('click',()=>{$('cfResult').classList.add('cf-hidden');setScreen('lobby')});
window.addEventListener('pagehide',()=>{if(!gameOver&& !$('cfGame').classList.contains('cf-hidden'))saveGame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!gameOver&& !$('cfGame').classList.contains('cf-hidden'))saveGame()});
document.addEventListener('keydown',event=>{if($('cfGame').classList.contains('cf-hidden')||!/^Digit[1-7]$/.test(event.code))return;event.preventDefault();playColumn(Number(event.code.slice(-1))-1,false)});
document.addEventListener('gesturestart',event=>event.preventDefault(),{passive:false});
document.addEventListener('gesturechange',event=>event.preventDefault(),{passive:false});
document.addEventListener('gestureend',event=>event.preventDefault(),{passive:false});
document.addEventListener('dblclick',event=>event.preventDefault(),{passive:false});
syncLobby();updateResumeButton();setScreen('lobby');
})();