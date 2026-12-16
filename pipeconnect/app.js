(function(){
'use strict';
const $=id=>document.getElementById(id);
const SAVE_KEY='nfcArcade_pipeconnect_v1';
const DEFAULT={version:1,progress:{unlockedWorld:1,completed:{},stars:{},bestMoves:{},totalMoves:0,totalHints:0,attempts:0},settings:{sound:true,reduceMotion:false},session:null};
let data=loadData(),currentLevel=null,session=null,boardRenderer=null,heroRenderer=null,selectedIndex=-1,busy=false,toastTimer=0,modalActions=[];
const clone=PipeEngine.clone;
function loadData(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);if(!raw)return clone(DEFAULT);
  const parsed=JSON.parse(raw);if(!parsed||parsed.version!==1)return clone(DEFAULT);
  return{version:1,progress:Object.assign({},DEFAULT.progress,parsed.progress||{}),settings:Object.assign({},DEFAULT.settings,parsed.settings||{}),session:parsed.session&&Array.isArray(parsed.session.board)?parsed.session:null};
 }catch(e){console.warn('PipeConnect: Speicherstand konnte nicht gelesen werden.',e);return clone(DEFAULT)}
}
function persist(){
 try{data.session=session?clone(session):null;localStorage.setItem(SAVE_KEY,JSON.stringify(data))}
 catch(e){console.warn('PipeConnect: Speichern fehlgeschlagen.',e);showToast('Der Spielstand konnte nicht gespeichert werden.')}
}
function showToast(message){
 const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>el.classList.remove('show'),2300);
}
function playSound(freq,duration,type){
 if(!data.settings.sound)return;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
  if(!playSound.ctx)playSound.ctx=new Ctx();
  const ctx=playSound.ctx;if(ctx.state==='suspended')ctx.resume();
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type||'sine';osc.frequency.setValueAtTime(freq,ctx.currentTime);
  gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.035,ctx.currentTime+.012);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
  osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration+.02);osc.onended=()=>{osc.disconnect();gain.disconnect()};
 }catch(e){}
}
function setScreen(id){
 ['home','worlds','game'].forEach(name=>$(name).classList.toggle('hidden',name!==id));
 document.body.classList.toggle('in-game',id==='game');
 if(heroRenderer){if(id==='home')heroRenderer.resume();else heroRenderer.pause()}
 if(boardRenderer){if(id==='game'){boardRenderer.resume();requestAnimationFrame(()=>boardRenderer.resize())}else boardRenderer.pause()}
}
function openModal(title,message,actions,extra,eyebrow,wide){
 $('modal-title').textContent=title;$('modal-message').textContent=message||'';
 $('modal-eyebrow').textContent=eyebrow||'PIPECONNECT · NFC ARCADE';
 $('modal-extra').innerHTML=extra||'';
 $('modal-card').classList.toggle('wide',!!wide);
 modalActions=actions||[];
 $('modal-actions').innerHTML=modalActions.map((a,i)=>'<button type="button" data-action="'+i+'" class="'+(a.primary?'primary':a.quiet?'quiet':'')+'">'+a.label+'</button>').join('');
 $('modal').classList.remove('hidden');
}
function closeModal(){$('modal').classList.add('hidden');modalActions=[]}
$('modal-close').addEventListener('click',closeModal);
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal()});
$('modal-actions').addEventListener('click',e=>{
 const button=e.target.closest('button[data-action]');if(!button)return;
 const action=modalActions[Number(button.dataset.action)];if(!action)return;
 closeModal();if(action.fn)action.fn();
});
function nextAvailableLevel(){
 for(let w=1;w<=data.progress.unlockedWorld;w++){
  for(let id=(w-1)*20+1;id<=w*20;id++)if(!data.progress.completed[id])return id;
 }
 return null;
}
function updateHome(){
 const saved=data.session&&data.session.id&&!data.progress.completed[data.session.id];
 const id=saved?data.session.id:nextAvailableLevel();
 $('continue-title').textContent=saved?'Weiterspielen':id===null?'Kampagne ansehen':id===1?'Kampagne starten':'Weiter zur Kampagne';
 $('continue-subtitle').textContent=saved?'Level '+String(id).padStart(2,'0')+' · Dein Spielstand ist bereit.':id===null?'Alle 100 Level gemeistert.':'Level '+String(id).padStart(2,'0')+' wartet auf dich.';
}
function progressCount(world){return PipeEngine.worldProgress(data.progress,world)}
function showWorlds(){
 renderWorlds();setScreen('worlds');
}
function renderWorlds(){
 const list=$('world-list');list.innerHTML='';
 PipeEngine.WORLDS.forEach(world=>{
  const count=progressCount(world.id),unlocked=world.id<=data.progress.unlockedWorld,card=document.createElement('button');
  card.type='button';card.className='world-card'+(unlocked?'':' locked')+(world.id===data.progress.unlockedWorld?' current':'');
  card.style.setProperty('--world-accent',world.accent);
  card.innerHTML='<span class="world-number">WELT 0'+world.id+(unlocked?'':' · GESPERRT')+'</span><div><h3>'+world.name+'</h3><p>'+world.desc+'</p></div><div class="world-bottom"><span>'+count+' / 20 LEVEL</span><span>'+(unlocked?'↗':'▣')+'</span></div><div class="world-progress"><i style="width:'+(count/20*100)+'%"></i></div>';
  card.addEventListener('click',()=>{if(!unlocked){showToast('Schließe mindestens 15 Level der vorherigen Welt ab.');return}renderLevelGrid(world.id);playSound(420,.07)});
  list.appendChild(card);
 });
 renderLevelGrid(Math.min(data.progress.unlockedWorld,5));
}
function renderLevelGrid(worldId){
 const world=PipeEngine.WORLDS[worldId-1];if(!world)return;
 $('levels-title').textContent=world.name;$('levels-count').textContent=progressCount(worldId)+' / 20 abgeschlossen';
 const grid=$('level-grid');grid.innerHTML='';
 for(let id=(worldId-1)*20+1;id<=worldId*20;id++){
  const done=!!data.progress.completed[id],locked=worldId>data.progress.unlockedWorld,stars=Number(data.progress.stars[id]||0);
  const b=document.createElement('button');b.type='button';b.className='level-button'+(done?' completed':'')+(locked?' locked':'');
  b.innerHTML='<b>'+String(id).padStart(2,'0')+'</b><small>'+(done?'★'.repeat(stars)+'☆'.repeat(3-stars):locked?'▣':'· · ·')+'</small>';
  b.disabled=locked;b.addEventListener('click',()=>startLevel(id,false));grid.appendChild(b);
 }
}
function beginSession(id,resume){
 try{
  currentLevel=PipeEngine.getLevel(id);
  if(resume&&data.session&&data.session.id===id&&Array.isArray(data.session.board)&&data.session.board.length===currentLevel.size*currentLevel.size){
   session=clone(data.session);session.world=currentLevel.world;session.size=currentLevel.size;session.history=Array.isArray(session.history)?session.history:[];
  }else session=PipeEngine.newSession(currentLevel);
  selectedIndex=-1;busy=false;
  const canvas=$('game-canvas');
  if(!boardRenderer){
   try{boardRenderer=new PipeVisuals.Board(canvas)}
   catch(rendererError){console.warn('PipeConnect: 3D-Renderer nicht verfügbar, nutze 2D-Fallback.',rendererError);boardRenderer=new PipeVisuals.FallbackBoard(canvas)}
  }
  try{boardRenderer.clearFlow();boardRenderer.renderBoard(session)}
  catch(renderError){
   console.warn('PipeConnect: 3D-Darstellung fehlgeschlagen, wechsle in den 2D-Modus.',renderError);
   if(boardRenderer&&typeof boardRenderer.dispose==='function')boardRenderer.dispose();
   boardRenderer=new PipeVisuals.FallbackBoard(canvas);boardRenderer.renderBoard(session);
  }
  boardRenderer.onTap=handleTap;boardRenderer.onDrag=handleDrag;boardRenderer.setSelected(-1);
  setScreen('game');updateGameUI();persist();playSound(500,.08);
  if(boardRenderer.isFallback&&!beginSession.fallbackNoticeShown){beginSession.fallbackNoticeShown=true;showToast('2D-Modus aktiv – das Rätsel bleibt vollständig spielbar.')}
  return true;
 }catch(error){
  console.error('PipeConnect: Levelstart fehlgeschlagen.',error);busy=false;
  showToast('Das Level konnte nicht gestartet werden. Bitte lade PipeConnect neu.');setScreen('home');return false;
 }
}
function startLevel(id,resume){
 if(id<1||id>100)return false;
 const world=Math.floor((id-1)/20)+1;
 if(world>data.progress.unlockedWorld){showToast('Diese Welt ist noch nicht freigeschaltet.');return false}
 closeModal();return beginSession(id,!!resume);
}
function updateGameUI(){
 if(!currentLevel||!session)return;
 $('level-title').textContent='Level '+String(currentLevel.id).padStart(2,'0');
 $('world-title').textContent=currentLevel.worldName.toUpperCase();
 $('board-frame').dataset.world=String(currentLevel.world);
 $('move-count').textContent=String(session.moves).padStart(2,'0');
 $('par-count').textContent=String(currentLevel.par).padStart(2,'0');
 $('board-size-label').textContent=currentLevel.size+' × '+currentLevel.size+' NETZWERK';
 $('special-label').textContent=currentLevel.special.toUpperCase();
 const count=progressCount(currentLevel.world);$('progress-bar').style.width=(count/20*100)+'%';
 $('board-legend').innerHTML=currentLevel.streamInfo.map(s=>{
  const color=PipeEngine.COLORS.find(c=>c.id===s.color);return'<span class="legend-dot"><i style="--dot:'+color.css+'"></i> '+s.name.toUpperCase()+'</span>';
 }).join('');
 const tile=session.board[selectedIndex];
 $('pump-button').classList.toggle('hidden',!(tile&&tile.kind==='pump'&&!tile.active));
 $('game-controls').classList.toggle('has-pump',!!(tile&&tile.kind==='pump'&&!tile.active));
 $('undo-button').disabled=!session.history.length;$('hint-button').disabled=busy;$('check-button').disabled=busy;
 $('restart-button').disabled=busy;$('pump-button').disabled=busy;$('pause-button').disabled=busy;$('game-back').disabled=busy;
 $('instruction-text').textContent=tile&&tile.kind==='pump'&&!tile.active?'Pumpe ausgewählt · Aktiviere sie für den Durchfluss.':'Tippe ein Rohr zum Drehen. Ziehe es auf ein freies Nachbarfeld.';
 if(boardRenderer)boardRenderer.setSelected(selectedIndex);
}
function setStatus(message,type){
 const el=$('game-status');el.textContent=message;el.className='game-status'+(type?' '+type:'');
}
function storeUndo(){
 session.history.push(PipeEngine.saveSnapshot(session));
 if(session.history.length>32)session.history.shift();
}
function renderAfterAction(){
 if(boardRenderer){boardRenderer.renderBoard(session);boardRenderer.setSelected(selectedIndex)}
 updateGameUI();persist();
}
function handleTap(index){
 if(busy||!session)return;
 const tile=session.board[index];if(!tile)return;
 if(tile.kind==='block'){selectedIndex=index;boardRenderer.setSelected(index);setStatus('Dieses Feld ist blockiert.','warning');return}
 if(!tile.movable||tile.fixed){selectedIndex=index;boardRenderer.setSelected(index);updateGameUI();setStatus(tile.kind==='source'?'Das ist die Quelle. Sie bleibt fest verankert.':tile.kind==='goal'?'Das ist dein Ziel. Es bleibt fest verankert.':'Dieses Rohr ist fest verankert.','');return}
 storeUndo();if(PipeEngine.applyRotate(session,index)){
  selectedIndex=index;renderAfterAction();playSound(540,.055,'triangle');
  setStatus('Rohr um 90° gedreht. Prüfe die Anschlüsse.','');
 }else{session.history.pop();updateGameUI()}
}
function handleDrag(from,to){
 if(busy||!session)return;
 const tile=session.board[from];
 if(!tile){return}
 if(!tile.movable||tile.fixed){setStatus('Dieses Rohr kann nicht verschoben werden.','warning');return}
 if(!PipeEngine.adjacent(from,to,currentLevel.size)){setStatus('Rohre lassen sich nur auf ein freies Nachbarfeld schieben.','warning');return}
 storeUndo();
 if(PipeEngine.applyMove(session,from,to,currentLevel.size)){
  selectedIndex=to;renderAfterAction();playSound(360,.07,'sine');setStatus('Rohr verschoben. Achte auf die neue Ausrichtung.','');
 }else{session.history.pop();setStatus('Das Zielfeld muss frei und direkt benachbart sein.','warning')}
}
function undo(){
 if(!session||!session.history.length||busy)return;
 const previous=session.history.pop();session.board=clone(previous.board);session.moves=previous.moves;session.hints=previous.hints;
 selectedIndex=-1;renderAfterAction();playSound(300,.09);setStatus('Letzte Aktion rückgängig gemacht.','');
}
function hint(){
 if(!session||busy)return;
 const h=PipeEngine.findHint(currentLevel,session);session.hints++;selectedIndex=h.index;
 if(boardRenderer)boardRenderer.setSelected(selectedIndex);
 persist();updateGameUI();setStatus(h.text,'warning');playSound(620,.12,'sine');
}
function activatePump(){
 if(!session||busy)return;
 const tile=session.board[selectedIndex];if(!tile||tile.kind!=='pump'||tile.active)return;
 storeUndo();
 if(PipeEngine.activatePump(session,selectedIndex)){
  renderAfterAction();playSound(700,.12,'triangle');setStatus('Pumpe aktiviert. Der Druck kann aufgebaut werden.','success');
 }
}
function restartLevel(){
 if(!session||busy)return;
 openModal('Level neu starten?','Der aktuelle Rätselzustand wird auf den Anfang zurückgesetzt. Dein Kampagnenfortschritt bleibt erhalten.',[
  {label:'Abbrechen',quiet:true,fn:()=>{}},
  {label:'Neu starten',primary:true,fn:()=>{
   session=PipeEngine.newSession(currentLevel);selectedIndex=-1;boardRenderer.clearFlow();renderAfterAction();setStatus('Level zurückgesetzt. Finde den richtigen Weg.','');
  }}
 ],'','SICHERHEIT');
}
function checkFlow(){
 if(!session||busy)return;
 const result=PipeEngine.inspect(session.board,currentLevel.size,currentLevel.streamInfo);
 session.lastResult=result;
 if(!result.solved){
  setStatus(result.message,'warning');playSound(180,.13,'sawtooth');persist();return;
 }
 busy=true;$('check-button').disabled=true;$('undo-button').disabled=true;$('hint-button').disabled=true;$('restart-button').disabled=true;$('pump-button').disabled=true;$('pause-button').disabled=true;$('game-back').disabled=true;setStatus('Perfekt. Das Wasser nimmt jetzt seinen Weg.','success');playSound(680,.18,'sine');
 boardRenderer.playFlow(result.routes).then(()=>{busy=false;completeLevel(result)}).catch(()=>{busy=false;completeLevel(result)});
}
function completeLevel(result){
 const id=currentLevel.id,stars=PipeEngine.starsFor(session.moves,currentLevel.par),wasDone=!!data.progress.completed[id];
 data.progress.completed[id]=true;data.progress.stars[id]=Math.max(Number(data.progress.stars[id]||0),stars);
 data.progress.bestMoves[id]=Math.min(Number(data.progress.bestMoves[id]||9999),session.moves);
 data.progress.totalMoves+=session.moves;data.progress.totalHints+=session.hints;data.progress.attempts++;
 for(let w=1;w<5;w++)if(data.progress.unlockedWorld===w&&progressCount(w)>=15)data.progress.unlockedWorld=w+1;
 const newlyUnlocked=data.progress.unlockedWorld>currentLevel.world;
 const moves=session.moves;session=null;persist();updateHome();
 const next=id<100?id+1:null,canNext=next&&Math.floor((next-1)/20)+1<=data.progress.unlockedWorld;
 const starText='★'.repeat(stars)+'☆'.repeat(3-stars);
 let message='Du hast Level '+String(id).padStart(2,'0')+' in '+moves+' Zügen gelöst.';
 if(newlyUnlocked)message+=' Die nächste Welt '+PipeEngine.WORLDS[data.progress.unlockedWorld-1].name+' ist jetzt freigeschaltet.';
 if(id===100)message='Du hast The Core gemeistert und alle 100 Level abgeschlossen. Eine außergewöhnliche Leistung.';
 openModal(id===100?'Kampagne gemeistert!':'Leitung vollständig!',message,[
  ...(canNext?[{label:'Nächstes Level',primary:true,fn:()=>startLevel(next,false)}]:[]),
  {label:'Welt wählen',fn:showWorlds},
  {label:'Noch einmal',quiet:true,fn:()=>startLevel(id,false)}
 ],'<div class="result-center"><div class="result-icon">✦</div><div class="stars">'+starText+'</div><p style="margin-top:8px">Züge: <strong>'+moves+'</strong> · Richtwert: <strong>'+currentLevel.par+'</strong></p></div>',newlyUnlocked?'NEUE WELT FREIGESCHALTET':'LEVEL ABGESCHLOSSEN');
 playSound(880,.3,'sine');
}
function pauseGame(){
 if(!session)return;persist();
 openModal('Eine kurze Pause','Dein Fortschritt ist gespeichert. Du kannst genau hier weiterspielen.',[
  {label:'Weiter spielen',primary:true,fn:()=>{}},
  {label:'Level neu starten',fn:restartLevel},
  {label:'Zur Weltenkarte',quiet:true,fn:()=>{setScreen('worlds');renderWorlds()}}
 ],'','SPIEL PAUSIERT');
}
function showStats(){
 const completed=Object.keys(data.progress.completed||{}).filter(k=>data.progress.completed[k]).length;
 const stars=Object.values(data.progress.stars||{}).reduce((a,b)=>a+Number(b||0),0);
 const extra='<div class="stat-grid"><div class="stat-tile"><b>'+completed+'</b><small>Level gelöst</small></div><div class="stat-tile"><b>'+stars+'</b><small>Sterne</small></div><div class="stat-tile"><b>'+data.progress.totalMoves+'</b><small>Züge</small></div></div><div class="stat-grid"><div class="stat-tile"><b>'+data.progress.totalHints+'</b><small>Hinweise</small></div><div class="stat-tile"><b>'+data.progress.attempts+'</b><small>Abschlüsse</small></div><div class="stat-tile"><b>'+data.progress.unlockedWorld+'/5</b><small>Welten frei</small></div></div>';
 openModal('Deine Statistik','Jeder gelöste Weg bringt dich näher an den Kern des Netzwerks.',[{label:'Schließen',primary:true,fn:()=>{}}],extra,'PERSÖNLICHER FORTSCHRITT');
}
function showSettings(){
 const extra='<div class="modal-grid"><label class="setting-row"><span>Soundeffekte</span><input id="setting-sound" type="checkbox" '+(data.settings.sound?'checked':'')+'></label><label class="setting-row"><span>Animationen reduzieren</span><input id="setting-motion" type="checkbox" '+(data.settings.reduceMotion?'checked':'')+'></label></div><p style="margin-top:12px;font-size:9px">Dein Fortschritt wird lokal auf diesem Gerät gespeichert. PipeConnect benötigt kein Konto und keine dauerhafte Internetverbindung.</p>';
 openModal('Einstellungen','Passe das Spielerlebnis an.',[{label:'Fertig',primary:true,fn:()=>persist()}],extra,'DEIN SPIEL');
 $('setting-sound').addEventListener('change',e=>{data.settings.sound=e.target.checked;persist();if(e.target.checked)playSound(520,.1)});
 $('setting-motion').addEventListener('change',e=>{data.settings.reduceMotion=e.target.checked;document.documentElement.classList.toggle('reduce-motion',e.target.checked);persist()});
}
function updateHomeScreen(){
 updateHome();
}
$('continue-button').addEventListener('click',()=>{
 if(data.session&&!data.progress.completed[data.session.id])startLevel(data.session.id,true);
 else {const next=nextAvailableLevel();if(next===null)showWorlds();else startLevel(next,false)}
});
$('campaign-button').addEventListener('click',showWorlds);
$('stats-button').addEventListener('click',showStats);
$('settings-button').addEventListener('click',showSettings);
$('worlds-back').addEventListener('click',()=>setScreen('home'));
$('game-back').addEventListener('click',pauseGame);
$('pause-button').addEventListener('click',pauseGame);
$('undo-button').addEventListener('click',undo);
$('hint-button').addEventListener('click',hint);
$('pump-button').addEventListener('click',activatePump);
$('restart-button').addEventListener('click',restartLevel);
$('check-button').addEventListener('click',checkFlow);
document.addEventListener('keydown',e=>{
 if($('game').classList.contains('hidden')||$('modal').classList.contains('hidden')===false||!session||busy)return;
 if(e.key.toLowerCase()==='z'){undo();return}
 if(e.key.toLowerCase()==='r'){restartLevel();return}
 if(e.key==='Enter'&&selectedIndex>=0){handleTap(selectedIndex);return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&selectedIndex>=0){
  e.preventDefault();const p=PipeEngine.coords(currentLevel.size,selectedIndex),d=e.key==='ArrowUp'?[-1,0]:e.key==='ArrowDown'?[1,0]:e.key==='ArrowLeft'?[0,-1]:[0,1];
  const target=PipeEngine.coordsToIndex(currentLevel.size,p.row+d[0],p.col+d[1]);
  if(target>=0)handleDrag(selectedIndex,target);
 }
});
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persist()});
function boot(){
 document.documentElement.classList.toggle('reduce-motion',!!data.settings.reduceMotion);
 if(window.PipeVisuals&&window.PipeVisuals.Hero){try{heroRenderer=new PipeVisuals.Hero($('hero-canvas'))}catch(e){console.warn('PipeConnect 3D Hero:',e)}}
 try{
  const qa=PipeEngine.verifyAll();
  console.info('PipeConnect Levelprüfung:',qa.ok?'100/100 Level rückwärts validiert':qa.failures);
  if(!qa.ok)showToast('Interne Levelprüfung meldet '+qa.failures.length+' Fehler.');
 }catch(error){console.warn('PipeConnect Levelprüfung übersprungen:',error)}
 updateHomeScreen();
}
boot();
})();