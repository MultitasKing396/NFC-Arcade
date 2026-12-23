(()=>{
"use strict";
const ROWS=6,COLS=7;
const SAVE_KEY="nfcArcadeVierGewinntSaveV1";
const RESULT_KEY="nfcArcadeVierGewinntResultsV1";
const SETTINGS_KEY="nfcArcadeVierGewinntSettingsV1";
const SERIES_KEY="nfcArcadeVierGewinntSeriesV1";
const $=id=>document.getElementById(id);
const emptyBoard=()=>Array.from({length:ROWS},()=>Array(COLS).fill(0));
const cloneBoard=b=>b.map(row=>row.slice());
const readJSON=(key,fallback)=>{try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}};
const writeJSON=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const removeKey=key=>{try{localStorage.removeItem(key)}catch{}};
const validMode=v=>v==="ai"||v==="local";
const validBoard=b=>Array.isArray(b)&&b.length===ROWS&&b.every(row=>Array.isArray(row)&&row.length===COLS&&row.every(v=>v===0||v===1||v===2));
const BOARD_STYLES=["midnight","graphite","jade","walnut","obsidian","arctic"];
const LIGHT_STYLES=["studio","cinematic","soft"];
const STONE_STYLES=["classic","ruby","gold","jade"];
const LEVELS=["Anfänger","Einfach","Ausgewogen","Anspruchsvoll","Meister"];
let config={mode:"ai",level:3,theme:"light",boardStyle:"midnight",stoneStyle:"classic",lightStyle:"studio",playerName:"Du",bestOf:1};
const oldConfig=readJSON(SETTINGS_KEY,{});
if(oldConfig&&typeof oldConfig==="object"){
  if(validMode(oldConfig.mode))config.mode=oldConfig.mode;
  if(Number.isInteger(+oldConfig.level)&&+oldConfig.level>=1&&+oldConfig.level<=5)config.level=+oldConfig.level;
  if(oldConfig.theme==="dark"||oldConfig.theme==="light")config.theme=oldConfig.theme;
  if(typeof oldConfig.playerName==="string")config.playerName=oldConfig.playerName.trim().slice(0,18)||"Du";
  if([1,3,5,7].includes(+oldConfig.bestOf))config.bestOf=+oldConfig.bestOf;
  const boardMap={emerald:"midnight",ocean:"graphite",royal:"jade",wood:"walnut"};
  const stoneMap={classic:"classic",ruby:"ruby",gold:"gold",jade:"jade"};
  config.boardStyle=BOARD_STYLES.includes(oldConfig.boardStyle)?oldConfig.boardStyle:(boardMap[oldConfig.boardStyle]||"midnight");
  config.stoneStyle=STONE_STYLES.includes(oldConfig.stoneStyle)?oldConfig.stoneStyle:(stoneMap[oldConfig.stoneStyle]||"classic");
  config.lightStyle=LIGHT_STYLES.includes(oldConfig.lightStyle)?oldConfig.lightStyle:"studio";
}
const oldResults=readJSON(RESULT_KEY,{});
let results={
  ai:{wins:0,losses:0,draws:0,...((oldResults&&oldResults.ai)||{})},
  local:{p1:0,p2:0,draws:0,...((oldResults&&oldResults.local)||{})},
  matches:Array.isArray(oldResults.matches)?oldResults.matches:[],
  bestStreak:Number(oldResults.bestStreak)||0,
  currentStreak:Number(oldResults.currentStreak)||0,
  tournamentWins:Number(oldResults.tournamentWins)||0
};
let series=readJSON(SERIES_KEY,{active:false,complete:false,bestOf:1,wins:[0,0],draws:0,round:0});
if(!series||!Array.isArray(series.wins)||series.wins.length!==2)series={active:false,complete:false,bestOf:1,wins:[0,0],draws:0,round:0};
let board=emptyBoard(),turn=1,gameOver=false,winner=0,thinking=false,animating=false;
let history=[],lastMove=null,winningCells=[],recorded=false;
let aiTimer=null,moveTimer=null,resultTimer=null,historyMode="ai",flightPlayer=0;
const fallTime=r=>Math.round(275+Math.sqrt(r+1)*54);

function persistConfig(){writeJSON(SETTINGS_KEY,config)}
function persistSeries(){writeJSON(SERIES_KEY,series)}
function seriesTarget(){return Math.ceil((series.bestOf||1)/2)}
function seriesWinner(){return series.wins[0]>=seriesTarget()?1:series.wins[1]>=seriesTarget()?2:0}
function updateSeriesUI(){const active=series.active||series.complete;$("seriesStrip").hidden=!active;$("seriesLabel").textContent="BEST OF "+series.bestOf;$("seriesScore").textContent=series.wins[0]+" : "+series.wins[1];$("seriesRound").textContent="RUNDE "+Math.max(1,series.round-(gameOver?1:0))+(series.complete?" · BEENDET":"")}
function getLegalMoves(b){const moves=[];for(const c of [3,2,4,1,5,0,6])if(b[0][c]===0)moves.push(c);return moves}
function landingRow(b,c){for(let r=ROWS-1;r>=0;r--)if(b[r][c]===0)return r;return -1}
function lineFrom(b,row,col,player){
  for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
    const line=[[row,col]];
    for(const sign of [-1,1]){
      for(let n=1;n<4;n++){
        const r=row+dr*n*sign,c=col+dc*n*sign;
        if(r<0||r>=ROWS||c<0||c>=COLS||b[r][c]!==player)break;
        line.push([r,c]);
      }
    }
    if(line.length>=4)return line.slice(0,4);
  }
  return null;
}
function findWinner(b,player){
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(b[r][c]===player){
    const line=lineFrom(b,r,c,player);if(line)return line;
  }
  return null;
}
function isFull(b){return getLegalMoves(b).length===0}
function snapshot(){return{board:cloneBoard(board),turn,lastMove:lastMove?lastMove.slice():null}}
function readSave(){
  const data=readJSON(SAVE_KEY,null);
  if(!data||!validBoard(data.board)||![1,2].includes(data.turn)||!validMode(data.mode)||!Array.isArray(data.history))return null;
  const cleanHistory=data.history.filter(s=>s&&validBoard(s.board)&&[1,2].includes(s.turn)).map(s=>({board:cloneBoard(s.board),turn:s.turn,lastMove:Array.isArray(s.lastMove)?s.lastMove.slice():null}));
  return{board:cloneBoard(data.board),turn:data.turn,mode:data.mode,level:Number.isInteger(+data.level)&&+data.level>=1&&+data.level<=5?+data.level:3,
    history:cleanHistory,lastMove:Array.isArray(data.lastMove)?data.lastMove.slice():null,
    boardStyle:BOARD_STYLES.includes(data.boardStyle)?data.boardStyle:({emerald:"midnight",ocean:"graphite",royal:"jade",wood:"walnut"}[data.boardStyle]||config.boardStyle),
    stoneStyle:STONE_STYLES.includes(data.stoneStyle)?data.stoneStyle:"classic",
    series:data.series&&Array.isArray(data.series.wins)?data.series:null};
}
function hasProgress(data){
  if(!data)return false;
  return data.board.some(row=>row.some(v=>v!==0))&&data.board.flat().filter(Boolean).length>0;
}
function saveGame(){
  if(gameOver){removeKey(SAVE_KEY);updateResumeButton();return}
  if(!board.flat().some(Boolean)){removeKey(SAVE_KEY);updateResumeButton();return}
  writeJSON(SAVE_KEY,{version:4,board:cloneBoard(board),turn,mode:config.mode,level:config.level,history:history.map(s=>({board:cloneBoard(s.board),turn:s.turn,lastMove:s.lastMove?s.lastMove.slice():null})),lastMove:lastMove?lastMove.slice():null,boardStyle:config.boardStyle,stoneStyle:config.stoneStyle,series,updated:Date.now()});
  updateResumeButton();
}
function updateResumeButton(){const data=readSave();$("resumeGame").hidden=!hasProgress(data)}
function applyAppearance(){
  document.body.dataset.theme=config.theme;
  document.body.dataset.lighting=config.lightStyle;
  document.body.dataset.board=config.boardStyle;
  document.body.dataset.stones=config.stoneStyle;
  $("boardFrame").dataset.board=config.boardStyle;
  $("boardFrame").dataset.lighting=config.lightStyle;
  const themeColor=document.querySelector('meta[name="theme-color"]');
  if(themeColor)themeColor.content=config.theme==="dark"?"#091321":"#eef0f3";
  $("themeSelect").value=config.theme;
  $("boardSelect").value=config.boardStyle;
  $("stoneSelect").value=config.stoneStyle;
  $("lightingSelect").value=config.lightStyle;
  const themeToggle=$("homeThemeToggle");
  if(themeToggle){
    const dark=config.theme==="dark";
    themeToggle.setAttribute("aria-label",dark?"Helles Design aktivieren":"Dunkles Design aktivieren");
    themeToggle.setAttribute("title",dark?"Helles Design aktivieren":"Dunkles Design aktivieren");
  }
  persistConfig();
}
function updateModeUI(){
  document.querySelectorAll(".mode-card").forEach(button=>{
    const active=button.dataset.mode===config.mode;
    button.classList.toggle("selected",active);
    button.setAttribute("aria-pressed",active?"true":"false");
  });
  $("levelPicker").hidden=config.mode!=="ai";
}
function showScreen(name){
  $("homeView").classList.toggle("active",name==="home");
  $("gameView").classList.toggle("active",name==="game");
  $("historyView").classList.toggle("active",name==="history");
  const screen=$(name==="home"?"homeView":name==="game"?"gameView":"historyView");screen.classList.remove("screen-arrive");void screen.offsetWidth;screen.classList.add("screen-arrive");
  if(name==="home"){updateResumeButton();renderHero()}
}
function renderHero(){
  const data=readSave();const layout=hasProgress(data)?data.board.flat():[
    0,0,0,0,0,0,0,
    0,0,0,2,0,0,0,
    0,0,1,2,0,0,0,
    0,1,2,1,2,0,0,
    2,1,2,1,1,2,0,
    1,2,1,2,1,2,1
  ];
  const root=$("heroBoard");root.innerHTML="";
  layout.forEach(value=>{
    const slot=document.createElement("span");slot.className="hero-slot";
    if(value){const chip=document.createElement("i");chip.className="hero-chip"+(value===1?" blue":"");slot.append(chip)}
    root.append(slot);
  });
}
function setPlayerNames(){
  const ownName=(config.playerName||"Du").trim().slice(0,18)||"Du";
  $("playerOneName").textContent=ownName.toLocaleUpperCase("de-DE");
  $("playerTwoName").textContent=config.mode==="ai"?"COMPUTER":"SPIELER 2";
  $("profileDisplayName").textContent=ownName;
  $("profileSubtitle").textContent="Dein persönliches Spielerprofil";
  $("playerOneCaption").textContent=config.stoneStyle==="ruby"?"RUBIN":config.stoneStyle==="gold"?"GOLD":config.stoneStyle==="jade"?"JADE":"SAPHIR";
  $("playerTwoCaption").textContent=config.stoneStyle==="ruby"?"EIS":config.stoneStyle==="gold"?"ELFENBEIN":config.stoneStyle==="jade"?"KORALLE":"BERNSTEIN";
}
function setColumnPreview(column){
  const root=$("gameBoard");if(!root)return;
  const value=Number.isInteger(column)&&column>=0&&column<COLS&&!gameOver&&!thinking&&!animating&&!(config.mode==="ai"&&turn===2)&&board[0][column]===0?column:-1;
  root.dataset.previewColumn=String(value);
  root.querySelectorAll(".slot").forEach(slot=>slot.classList.toggle("preview-column",value>=0&&Number(slot.dataset.col)===value));
  root.querySelectorAll(".column-target").forEach(target=>target.classList.toggle("column-preview",value>=0&&Number(target.dataset.column)===value));
  $("columnRail").querySelectorAll("i").forEach((el,i)=>el.classList.toggle("rail-active",i===value));
  const ghost=root.querySelector(".drop-preview");if(ghost){ghost.hidden=value<0;if(value>=0){ghost.style.left=(value*100/COLS)+"%";ghost.querySelector(".disc").classList.toggle("player-two",turn===2)}}
}
function playRoundIntro(){
  const frame=$("boardFrame");frame.classList.remove("round-intro");void frame.offsetWidth;frame.classList.add("round-intro");
  frame.addEventListener("animationend",event=>{if(event.animationName==="board-reveal")frame.classList.remove("round-intro")},{once:true});
}
let slots=[],targets=[],ghost=null,dropLayer=null,displayed=emptyBoard();
function ensureBoard(){
  const root=$("gameBoard");if(slots.length)return;
  root.replaceChildren();
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const e=document.createElement("span");e.className="slot";e.dataset.row=r;e.dataset.col=c;root.append(e);slots.push(e)}
  ghost=document.createElement("span");ghost.className="drop-preview";ghost.setAttribute("aria-hidden","true");ghost.hidden=true;const g=document.createElement("i");g.className="disc";ghost.append(g);root.append(ghost);
  dropLayer=document.createElement("div");dropLayer.className="drop-layer";dropLayer.setAttribute("aria-hidden","true");root.append(dropLayer);
  for(let c=0;c<COLS;c++){
    const target=document.createElement("button");target.type="button";target.className="column-target";target.dataset.column=c;target.style.left=(c*100/COLS)+"%";target.style.width=(100/COLS)+"%";
    target.addEventListener("pointerenter",()=>setColumnPreview(c));target.addEventListener("pointerdown",()=>setColumnPreview(c));target.addEventListener("focus",()=>setColumnPreview(c));target.addEventListener("blur",()=>setColumnPreview(-1));
    target.addEventListener("keydown",ev=>{if(ev.key!=="ArrowLeft"&&ev.key!=="ArrowRight")return;ev.preventDefault();const step=ev.key==="ArrowLeft"?-1:1;let next=c+step;while(next>=0&&next<COLS&&board[0][next]!==0)next+=step;if(next>=0&&next<COLS)targets[next].focus()});
    target.addEventListener("click",()=>playColumn(c,false));root.append(target);targets.push(target);
  }
  root.onpointermove=ev=>{const target=ev.target.closest(".column-target");if(target&&!target.disabled)setColumnPreview(Number(target.dataset.column))};root.onpointerleave=()=>setColumnPreview(-1);
}
function makeDisc(value){const d=document.createElement("i");d.className="disc"+(value===2?" player-two":"");return d}
function renderBoard(drop=null){
  ensureBoard();const root=$("gameBoard"),blocked=gameOver||thinking||animating||(config.mode==="ai"&&turn===2);setColumnPreview(-1);
  // Controls and board tiles keep their DOM identity throughout the game.
  if(!drop)dropLayer.replaceChildren();
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const e=slots[r*COLS+c],v=board[r][c],fall=drop&&drop.row===r&&drop.col===c;
    if(fall||displayed[r][c]!==v){e.replaceChildren();if(v&&!fall)e.append(makeDisc(v));displayed[r][c]=fall?0:v}
    const winIndex=winningCells.findIndex(p=>p[0]===r&&p[1]===c);e.classList.toggle("winning",winIndex>=0&&!animating);e.style.setProperty("--win-index",String(Math.max(0,winIndex)));e.classList.toggle("last-move",!!(lastMove&&lastMove[0]===r&&lastMove[1]===c&&!animating));
  }
  for(let c=0;c<COLS;c++){targets[c].disabled=blocked||board[0][c]!==0;targets[c].setAttribute("aria-label","Stein in Spalte "+(c+1)+" einwerfen"+(board[0][c]!==0?", Spalte voll":""))}
  if(drop){
    dropLayer.replaceChildren();const e=slots[drop.row*COLS+drop.col],d=makeDisc(board[drop.row][drop.col]);d.classList.add("falling-disc");
    const rootRect=root.getBoundingClientRect(),r=e.getBoundingClientRect(),size=r.width*.82,offset=(r.width-size)/2;
    d.style.setProperty("--fall-x",(r.left-rootRect.left+offset)+"px");d.style.setProperty("--fall-end",(r.top-rootRect.top+offset)+"px");d.style.setProperty("--fall-size",size+"px");d.style.setProperty("--fall-distance",(r.top-rootRect.top+size*.8)+"px");d.style.setProperty("--fall-time",fallTime(drop.row)+"ms");d.style.setProperty("--spin-start",(drop.col%2?7:-7)+"deg");dropLayer.append(d);
    d.addEventListener("animationend",()=>{const v=board[drop.row][drop.col];if(v&&!e.querySelector(".disc")){e.append(makeDisc(v));displayed[drop.row][drop.col]=v}d.remove();e.classList.remove("landed");void e.offsetWidth;e.classList.add("landed");setTimeout(()=>e.classList.remove("landed"),310);const frame=$("boardFrame");frame.classList.remove("board-impact");void frame.offsetWidth;frame.classList.add("board-impact");setTimeout(()=>frame.classList.remove("board-impact"),210)},{once:true});
  }
}
function renderGameInfo(){
  const displayTurn=animating&&flightPlayer?flightPlayer:turn;
  const currentName=displayTurn===1?(config.playerName||"Du"):(config.mode==="ai"?"Computer":"Spieler 2");
  $("turnDisc").classList.toggle("player-two",displayTurn===2);
  $("turnEyebrow").textContent=gameOver?"PARTIE BEENDET":thinking?"GEGNERZUG": "AM ZUG";
  $("turnTitle").textContent=gameOver?(winner===0?"Unentschieden":(winner===1?((config.playerName||"Du")+" gewinnt!"):(config.mode==="ai"?"Computer gewinnt!":"Spieler 2 gewinnt!"))):(thinking?"Der Computer denkt …":animating?"Stein fällt …":currentName+" ist am Zug");
  updateSeriesUI();
  const finalVisible=!$("resultModal").hidden;document.querySelector(".result-inline-actions").hidden=!finalVisible;document.querySelector(".game-actions").hidden=finalVisible;
  $("turnHint").textContent=gameOver?"FERTIG":thinking?"KI DENKT":animating?"EINWURF":"SPALTE WÄHLEN";
  $("turnPanel").classList.toggle("thinking-state",thinking);
  $("turnPanel").classList.toggle("active-turn-state",!gameOver&&!thinking&&!animating);
  $("playerOneCard").classList.toggle("active",!gameOver&&displayTurn===1);
  $("playerTwoCard").classList.toggle("active",!gameOver&&displayTurn===2);
  $("undoMove").disabled=!history.length||thinking||animating||gameOver;
  $("newRound").disabled=thinking||animating;
}
function renderGame(drop=null){renderBoard(drop);renderGameInfo()}
function recordResult(player){
  if(recorded)return;recorded=true;
  if(config.mode==="ai"){if(player===1)results.ai.wins++;else if(player===2)results.ai.losses++;else results.ai.draws++}
  else{if(player===1)results.local.p1++;else if(player===2)results.local.p2++;else results.local.draws++}
  if(player===1){results.currentStreak++;results.bestStreak=Math.max(results.bestStreak,results.currentStreak)}else results.currentStreak=0;
  results.matches.unshift({at:Date.now(),mode:config.mode,winner:player,level:config.level,bestOf:series.active?series.bestOf:1,playerName:config.playerName||"Du"});
  results.matches=results.matches.slice(0,50);
  if(series.active){if(player===1)series.wins[0]++;else if(player===2)series.wins[1]++;else series.draws++;series.round++;if(seriesWinner()){series.active=false;series.complete=true;if(seriesWinner()===1)results.tournamentWins++}persistSeries()}
  writeJSON(RESULT_KEY,results);
}
function finishGame(player,line){
  gameOver=true;winner=player;winningCells=line||[];thinking=false;recordResult(player);removeKey(SAVE_KEY);renderGame();
  clearTimeout(resultTimer);resultTimer=setTimeout(showResult,player===0?300:850);
}
function showResult(){
  const ownName=config.playerName||"Du";
  const winText=winner===0?"Unentschieden. Das Brett ist voll.":winner===1?((ownName==="Du"?"Du hast":ownName+" hat")+" vier Steine verbunden. Stark gespielt!"):(config.mode==="ai"?"Der Computer hat vier Steine verbunden. Zeit für eine Revanche.":"Spieler 2 hat vier Steine in einer Reihe.");
  const resultLabel=winner===0?"UNENTSCHIEDEN":winner===1?ownName.toLocaleUpperCase("de-DE")+" GEWINNT":(config.mode==="ai"?"COMPUTER GEWINNT":"SPIELER 2 GEWINNT");
  const resultTitle=$("resultTitle");resultTitle.replaceChildren(document.createTextNode(resultLabel));const period=document.createElement("span");period.textContent=".";resultTitle.append(period);
  $("resultText").textContent=winText;
  $("resultEyebrow").textContent=winner===0?"PARTIE BEENDET":"VIER IN EINER REIHE";
  $("resultMedal").classList.toggle("draw",winner===0);
  $("resultSeriesScore").hidden=series.bestOf<=1;
  $("resultSeriesScore").textContent=series.complete?(seriesWinner()===1?"TURNIERSIEG · ":"TURNIER VERLOREN · ")+series.wins[0]+" : "+series.wins[1]:"SERIENSTAND · "+series.wins[0]+" : "+series.wins[1];
  $("resultAgain").querySelector(".action-label").textContent=series.active?"NÄCHSTE RUNDE":"REVANCHE";
  $("turnPanel").hidden=true;$("resultModal").hidden=false;document.querySelector(".result-inline-actions").hidden=false;document.querySelector(".game-actions").hidden=true;$("resultAgain").focus();
}
function handleResultAction(){
  if(series.active){startNextSeriesRound();return}
  if(series.complete||config.bestOf>1){series={active:config.bestOf>1,complete:false,bestOf:config.bestOf,wins:[0,0],draws:0,round:1};persistSeries()}
  restartGame();
}
function startNextSeriesRound(){
  clearTimers();board=emptyBoard();turn=series.round%2?1:2;gameOver=false;winner=0;thinking=false;animating=false;history=[];lastMove=null;winningCells=[];recorded=false;
  $("boardFrame").classList.remove("victory-board");$("turnPanel").hidden=false;$("resultModal").hidden=true;renderGame();playRoundIntro();removeKey(SAVE_KEY);updateResumeButton();persistSeries();scheduleAI();
}
function clearTimers(){clearTimeout(aiTimer);clearTimeout(moveTimer);clearTimeout(resultTimer);aiTimer=moveTimer=resultTimer=null;flightPlayer=0}
function playColumn(col,fromAI){
  if(gameOver||thinking||animating||(!fromAI&&config.mode==="ai"&&turn===2))return;
  if(!Number.isInteger(col)||col<0||col>=COLS)return;
  const row=landingRow(board,col);if(row<0)return;
  history.push(snapshot());
  const player=turn;flightPlayer=player;board[row][col]=player;lastMove=[row,col];winningCells=[];animating=true;
  const line=lineFrom(board,row,col,player);
  if(line){winner=player;gameOver=true;winningCells=line;recordResult(player);removeKey(SAVE_KEY)}
  else if(isFull(board)){winner=0;gameOver=true;recordResult(0);removeKey(SAVE_KEY)}
  else turn=3-player;
  renderGame({row,col});
  if(gameOver){
    moveTimer=setTimeout(()=>{animating=false;renderGame();if(winner!==0)$("boardFrame").classList.add("victory-board");showResult()},fallTime(row)+170);
    return;
  }
  saveGame();
  moveTimer=setTimeout(()=>{
    animating=false;renderGame();saveGame();
    if(config.mode==="ai"&&turn===2&&!gameOver)scheduleAI();
  },fallTime(row)+35);
}
function scheduleAI(){
  if(config.mode!=="ai"||turn!==2||gameOver||thinking||animating||!$("settingsModal").hidden)return;
  thinking=true;renderGame();saveGame();
  const delay=[260,360,470,560,680][config.level-1];
  aiTimer=setTimeout(()=>{
    if(gameOver||config.mode!=="ai"||turn!==2)return;
    thinking=false;const column=chooseAI(config.level);playColumn(column,true);
  },delay);
}
function restoreGame(){
  const data=readSave();if(!hasProgress(data))return;
  clearTimers();board=cloneBoard(data.board);turn=data.turn;config.mode=data.mode;config.level=data.level;
  config.boardStyle=data.boardStyle;config.stoneStyle=data.stoneStyle;history=data.history;lastMove=data.lastMove;if(data.series){series=data.series;config.bestOf=series.bestOf;persistSeries()}
  gameOver=false;winner=0;thinking=false;animating=false;winningCells=[];recorded=false;
  $("levelSelect").value=String(config.level);$("bestOfSelect").value=String(config.bestOf);updateModeUI();applyAppearance();setPlayerNames();showScreen("game");renderGame();saveGame();
  if(config.mode==="ai"&&turn===2)scheduleAI();
}
function startNewGame(){
  clearTimers();config.level=Number($("levelSelect").value)||config.level;config.bestOf=Number($("bestOfSelect").value)||config.bestOf;persistConfig();
  const continueSeries=series.active&&series.bestOf===config.bestOf&&series.round>1;
  if(!continueSeries){series={active:config.bestOf>1,complete:false,bestOf:config.bestOf,wins:[0,0],draws:0,round:1};persistSeries()}
  board=emptyBoard();turn=series.active&&series.round%2===0?2:1;gameOver=false;winner=0;thinking=false;animating=false;history=[];lastMove=null;winningCells=[];recorded=false;
  $("boardFrame").classList.remove("victory-board");$("turnPanel").hidden=false;$("resultModal").hidden=true;setPlayerNames();showScreen("game");renderGame();playRoundIntro();removeKey(SAVE_KEY);updateResumeButton();scheduleAI();
}
function restartGame(){
  clearTimers();if(series.complete||(!series.active&&config.bestOf>1)){series={active:true,complete:false,bestOf:config.bestOf,wins:[0,0],draws:0,round:1};persistSeries()}
  board=emptyBoard();turn=series.active&&series.round%2===0?2:1;gameOver=false;winner=0;thinking=false;animating=false;history=[];lastMove=null;winningCells=[];recorded=false;
  $("boardFrame").classList.remove("victory-board");$("turnPanel").hidden=false;$("resultModal").hidden=true;renderGame();playRoundIntro();removeKey(SAVE_KEY);updateResumeButton();scheduleAI();
}
function undoMove(){
  if(!history.length||thinking||animating||gameOver)return;
  clearTimers();const count=config.mode==="ai"&&history.length>=2?2:1;
  let previous=null;for(let i=0;i<count;i++){previous=history.pop();if(!previous)break}
  if(!previous)return;
  board=cloneBoard(previous.board);turn=previous.turn;lastMove=previous.lastMove?previous.lastMove.slice():null;
  gameOver=false;winner=0;thinking=false;animating=false;winningCells=[];recorded=false;renderGame();saveGame();
}
function windowScore(values){
  const ai=values.filter(v=>v===2).length,hu=values.filter(v=>v===1).length,empty=4-ai-hu;
  if(ai&&hu)return 0;
  if(ai===4)return 100000;
  if(hu===4)return -100000;
  if(ai===3&&empty===1)return 125;
  if(ai===2&&empty===2)return 18;
  if(ai===1&&empty===3)return 3;
  if(hu===3&&empty===1)return -150;
  if(hu===2&&empty===2)return -20;
  return 0;
}
function evaluatePosition(b){
  let score=0;
  for(let r=0;r<ROWS;r++)if(b[r][3]===2)score+=8;else if(b[r][3]===1)score-=8;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
    const values=[];for(let k=0;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=ROWS||cc<0||cc>=COLS){values.length=0;break}values.push(b[rr][cc])}
    if(values.length===4)score+=windowScore(values);
  }
  return score;
}
function immediateMove(b,player){
  for(const c of getLegalMoves(b)){const r=landingRow(b,c);b[r][c]=player;const win=lineFrom(b,r,c,player);b[r][c]=0;if(win)return c}
  return -1;
}
function chooseAI(level){
  const moves=getLegalMoves(board);if(!moves.length)return 3;
  if(level===1){
    const bag=[];for(const c of moves){const weight=c===3?4:(Math.abs(c-3)===1?3:1);for(let n=0;n<weight;n++)bag.push(c)}
    return bag[Math.floor(Math.random()*bag.length)];
  }
  const win=immediateMove(board,2);if(win>=0)return win;
  const block=immediateMove(board,1);if(block>=0)return block;
  if(level===2){const preferred=moves.filter(c=>Math.abs(c-3)<=2);const list=preferred.length?preferred:moves;return list[Math.floor(Math.random()*list.length)]}
  const depth=level===3?2:(level===4?4:5);
  const maxNodes=level===3?2500:(level===4?13000:30000);
  let nodes=0;const cache=new Map();
  function search(b,remaining,alpha,beta,player,last){
    nodes++;
    if(last){const won=lineFrom(b,last.row,last.col,last.player);if(won)return last.player===2?100000+remaining:-100000-remaining}
    if(remaining===0||isFull(b)||nodes>=maxNodes)return evaluatePosition(b);
    const key=b.map(row=>row.join("")).join("")+":"+player+":"+remaining;
    if(cache.has(key))return cache.get(key);
    let best=player===2?-Infinity:Infinity,cut=false;
    for(const c of getLegalMoves(b)){
      const r=landingRow(b,c);b[r][c]=player;
      const value=search(b,remaining-1,alpha,beta,3-player,{row:r,col:c,player});
      b[r][c]=0;
      if(player===2){best=Math.max(best,value);alpha=Math.max(alpha,best)}
      else{best=Math.min(best,value);beta=Math.min(beta,best)}
      if(beta<=alpha||nodes>=maxNodes){cut=true;break}
    }
    if(!cut)cache.set(key,best);
    return best;
  }
  let best=-Infinity,choices=[];
  for(const c of moves){
    const r=landingRow(board,c);board[r][c]=2;
    const value=search(board,depth-1,-Infinity,Infinity,1,{row:r,col:c,player:2});
    board[r][c]=0;
    if(value>best){best=value;choices=[c]}else if(value===best)choices.push(c);
    if(nodes>=maxNodes)break;
  }
  return choices.length?choices[Math.floor(Math.random()*choices.length)]:moves[Math.floor(Math.random()*moves.length)];
}
function renderHistory(mode){
  historyMode=mode;
  $("profileBestStreak").textContent=String(results.bestStreak);$("profileTournamentWins").textContent=String(results.tournamentWins);
  $("profileDisplayName").textContent=config.playerName||"Du";$("profileSubtitle").textContent=results.matches.length+" gespeicherte Partien";
  $("historyTabAI").classList.toggle("active",mode==="ai");
  $("historyTabLocal").classList.toggle("active",mode==="local");
  $("historyTabAI").setAttribute("aria-selected",mode==="ai"?"true":"false");
  $("historyTabLocal").setAttribute("aria-selected",mode==="local"?"true":"false");
  const values=mode==="ai"?results.ai:results.local;
  const wins=mode==="ai"?values.wins:values.p1;
  const losses=mode==="ai"?values.losses:values.p2;
  const draws=values.draws;
  $("statPlayed").textContent=String(wins+losses+draws);
  $("statWins").textContent=String(wins);
  $("statRate").textContent=(wins+losses+draws)?Math.round(wins/(wins+losses+draws)*100)+"%":"—";
  const list=$("historyList");list.innerHTML="";
  const rows=mode==="ai"?[["Gewonnen",wins],["Verloren",losses],["Unentschieden",draws]]:[["Siege · Spieler 1",wins],["Siege · Spieler 2",losses],["Unentschieden",draws]];
  rows.forEach(([label,value])=>{
    const row=document.createElement("div");row.className="history-row";
    const name=document.createElement("span");name.textContent=label;
    const number=document.createElement("strong");number.textContent=String(value);
    row.append(name,number);list.append(row);
  });
  const recent=$("recentMatches");recent.replaceChildren();const heading=document.createElement("div");heading.className="recent-heading";heading.textContent="LETZTE PARTIEN";recent.append(heading);
  const recentRows=results.matches.filter(match=>match.mode===mode).slice(0,8);
  if(!recentRows.length){const empty=document.createElement("div");empty.className="recent-empty";empty.textContent="Deine nächsten Partien erscheinen hier.";recent.append(empty)}
  recentRows.forEach(match=>{const row=document.createElement("div");row.className="recent-match";const label=document.createElement("span");label.textContent=match.winner===0?"Unentschieden":match.winner===1?(match.playerName||config.playerName||"Du")+" · Sieg":(mode==="ai"?"Computer · Sieg":"Spieler 2 · Sieg");const detail=document.createElement("small");detail.textContent=new Date(match.at).toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" · "+(match.bestOf>1?"Best of "+match.bestOf:"Einzelpartie");row.append(label,detail);recent.append(row)});
}
function openSettings(){
  if(animating)return;clearTimeout(aiTimer);thinking=false;
  $("themeSelect").value=config.theme;$("boardSelect").value=config.boardStyle;$("stoneSelect").value=config.stoneStyle;$("lightingSelect").value=config.lightStyle;$("playerNameInput").value=config.playerName||"Du";$("bestOfSelect").value=String(config.bestOf);
  renderSettingsPreview();$("settingsModal").hidden=false;
}
function closeSettings(){
  $("settingsModal").hidden=true;
  if($("gameView").classList.contains("active")&&config.mode==="ai"&&turn===2&&!gameOver&&!animating)scheduleAI();
}
function applySettingsChange(){
  config.theme=$("themeSelect").value==="dark"?"dark":"light";
  config.boardStyle=BOARD_STYLES.includes($("boardSelect").value)?$("boardSelect").value:"midnight";
  config.stoneStyle=STONE_STYLES.includes($("stoneSelect").value)?$("stoneSelect").value:"classic";
  config.lightStyle=LIGHT_STYLES.includes($("lightingSelect").value)?$("lightingSelect").value:"studio";
  config.playerName=$("playerNameInput").value.trim().slice(0,18)||"Du";config.bestOf=Number($("bestOfSelect").value)||1;
  applyAppearance();setPlayerNames();renderSettingsPreview();if($("historyView").classList.contains("active"))renderHistory(historyMode);if($("gameView").classList.contains("active")){renderGame();saveGame()}else renderHero();
}
function renderSettingsPreview(){
  const preview=$("settingsPreview");preview.dataset.board=config.boardStyle;preview.dataset.stones=config.stoneStyle;preview.dataset.theme=config.theme;preview.dataset.lighting=config.lightStyle;
  const root=$("previewBoard");root.replaceChildren();
  [0,0,1,0,0,0,0,0,2,1,0,0,0,0,2,1,2,1,0,0,0,1,2,1,2,1,0,0].forEach(value=>{const slot=document.createElement("i");slot.className="preview-hole";if(value){const disc=document.createElement("b");disc.className="preview-disc"+(value===2?" second":"");slot.append(disc)}root.append(slot)});
  const bn={midnight:"MITTERNACHT · SAPHIR",graphite:"GRAPHIT · STAHL",jade:"JADE · SMARAGD",walnut:"WALNUSS · HOLZ",obsidian:"OBSIDIAN · ONYX",arctic:"ARKTIS · KRISTALL"},sn={classic:"SAPHIR & BERNSTEIN",ruby:"RUBIN & EIS",gold:"GOLD & ELFENBEIN",jade:"JADE & KORALLE"},ln={studio:"STUDIO-LICHT",cinematic:"CINEMATIC-LICHT",soft:"SOFTBOX-LICHT"};
  $("previewBoardName").textContent=bn[config.boardStyle];$("previewStoneName").textContent=sn[config.stoneStyle];$("previewLightName").textContent=ln[config.lightStyle];
}
function toggleTheme(){
  config.theme=config.theme==="dark"?"light":"dark";applyAppearance();
}
function goHome(){
  if($("gameView").classList.contains("active")){clearTimers();thinking=false;animating=false;saveGame()}
  $("resultModal").hidden=true;$("settingsModal").hidden=true;$("boardFrame").classList.remove("victory-board","round-intro");showScreen("home");
}
function bind(){
  document.querySelectorAll(".mode-card").forEach(button=>button.addEventListener("click",()=>{
    config.mode=validMode(button.dataset.mode)?button.dataset.mode:"ai";persistConfig();updateModeUI();
  }));
  $("levelSelect").addEventListener("change",()=>{config.level=Number($("levelSelect").value)||3;persistConfig()});
  $("bestOfSelect").addEventListener("change",()=>{config.bestOf=Number($("bestOfSelect").value)||1;persistConfig()});
  $("startGame").addEventListener("click",()=>{$("setupModal").hidden=false});
  $("setupClose").addEventListener("click",()=>{$("setupModal").hidden=true});
  $("setupModal").addEventListener("click",ev=>{if(ev.target===$("setupModal"))$("setupModal").hidden=true});
  $("beginGame").addEventListener("click",()=>{$("setupModal").hidden=true;startNewGame()});
  $("resumeGame").addEventListener("click",restoreGame);
  $("homeSettings").addEventListener("click",openSettings);
  $("gameSettings").addEventListener("click",openSettings);
  $("homeThemeToggle").addEventListener("click",toggleTheme);
  $("settingsClose").addEventListener("click",closeSettings);
  ["themeSelect","boardSelect","stoneSelect","lightingSelect","bestOfSelect"].forEach(id=>$(id).addEventListener("change",applySettingsChange));
  $("playerNameInput").addEventListener("input",applySettingsChange);
  $("settingsModal").addEventListener("click",event=>{if(event.target===$("settingsModal"))closeSettings()});
  $("gameMenu").addEventListener("click",goHome);
  $("undoMove").addEventListener("click",undoMove);
  $("newRound").addEventListener("click",restartGame);
  $("resultAgain").addEventListener("click",handleResultAction);
  $("resultHome").addEventListener("click",goHome);
  $("openChronicle").addEventListener("click",()=>{renderHistory("ai");showScreen("history")});
  $("historyBack").addEventListener("click",()=>showScreen("home"));
  $("profileDisplayName").addEventListener("click",openSettings);
  $("historyTabAI").addEventListener("click",()=>renderHistory("ai"));
  $("historyTabLocal").addEventListener("click",()=>renderHistory("local"));
  document.addEventListener("keydown",event=>{
    if(!$("gameView").classList.contains("active")||!$("settingsModal").hidden||!$("resultModal").hidden)return;
    if(/^Digit[1-7]$/.test(event.code)){event.preventDefault();playColumn(Number(event.code.slice(-1))-1,false)}
    if(event.key==="Escape")goHome();
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="z"){event.preventDefault();undoMove()}
  });
  window.addEventListener("pagehide",()=>{if(!$("gameView").classList.contains("active"))return;saveGame()});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&!gameOver&&$("gameView").classList.contains("active"))saveGame()});
  document.addEventListener("gesturestart",event=>event.preventDefault(),{passive:false});
  document.addEventListener("gesturechange",event=>event.preventDefault(),{passive:false});
  document.addEventListener("gestureend",event=>event.preventDefault(),{passive:false});
  document.addEventListener("dblclick",event=>event.preventDefault(),{passive:false});
  let lastTouchEnd=0;

}
function init(){
  renderHero();
  $("levelSelect").value=String(config.level);$("bestOfSelect").value=String(config.bestOf);
  updateModeUI();applyAppearance();setPlayerNames();updateResumeButton();
  bind();
}
init();
})();