(function(){
'use strict';
const $=id=>document.getElementById(id);
const SAVE_KEY='pipeconnect_professional_v2';
const LEGACY_KEY='nfcArcade_pipeconnect_v1';
const DEFAULT={version:2,progress:{unlockedWorld:1,completed:{},stars:{},bestMoves:{},totalMoves:0,totalHints:0,attempts:0},settings:{reduceMotion:false},session:null};
const clone=PipeEngine.clone;
let modalFocus=null;let data=loadData(),currentLevel=null,session=null,boardRenderer=null,heroRenderer=null,selectedIndex=-1,busy=false,modalActions=[],toastTimer=0,activeWorld=1,finishing=false;
function loadData(){
 try{
  let raw=localStorage.getItem(SAVE_KEY),legacy=false;
  if(!raw){raw=localStorage.getItem(LEGACY_KEY);legacy=!!raw}
  if(!raw)return clone(DEFAULT);
  const old=JSON.parse(raw);if(!old||typeof old!=='object')return clone(DEFAULT);
  const progress=Object.assign({},DEFAULT.progress,old.progress||{});
  return{version:2,progress,settings:Object.assign({},DEFAULT.settings,old.settings||{}),session:legacy?null:(old.session&&Array.isArray(old.session.board)?old.session:null)};
 }catch(error){console.warn('PipeConnect save migration:',error);return clone(DEFAULT)}
}
function persist(){
 try{if(session)data.session=clone(session);localStorage.setItem(SAVE_KEY,JSON.stringify(data))}
 catch(error){console.warn('PipeConnect save failed:',error);toast('Spielstand konnte nicht gespeichert werden.')}
}
function toast(message){
 const el=$('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>el.classList.remove('visible'),2400);
}
function setScreen(id){
 ['home','worlds','game'].forEach(name=>$(name).classList.toggle('hidden',name!==id));
 document.body.dataset.screen=id;if(id==='home')updateHome();
 if(heroRenderer){if(id==='home')heroRenderer.resume();else heroRenderer.pause()}
 if(boardRenderer){if(id==='game'){boardRenderer.resume();requestAnimationFrame(()=>boardRenderer.resize())}else boardRenderer.pause()}
}
function openModal({eyebrow='PIPECONNECT',title,message='',extra='',actions=[]}){
 $('modal-eyebrow').textContent=eyebrow;$('modal-title').textContent=title;$('modal-message').textContent=message;$('modal-extra').innerHTML=extra;
 const area=$('modal-actions');area.innerHTML='';modalActions=actions;
 actions.forEach((action,index)=>{const b=document.createElement('button');b.type='button';b.className='modal-action'+(action.primary?' primary':'')+(action.quiet?' quiet':'');b.textContent=action.label;b.addEventListener('click',()=>{closeModal();if(action.run)action.run()});area.appendChild(b)});
 modalFocus=document.activeElement;$('app').inert=true;$('modal').classList.remove('hidden');$('modal-close').focus();
}
function closeModal(){if($('modal').classList.contains('hidden'))return;$('modal').classList.add('hidden');$('app').inert=false;modalActions=[];modalFocus?.focus();modalFocus=null}
$('modal-close').addEventListener('click',closeModal);
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal()});
function completedCount(){return Object.keys(data.progress.completed||{}).filter(k=>data.progress.completed[k]).length}
function nextAvailableLevel(){
 for(let w=1;w<=data.progress.unlockedWorld;w++)for(let id=(w-1)*20+1;id<=w*20;id++)if(!data.progress.completed[id])return id;
 return null;
}
function updateHome(){
 const saved=data.session&&data.session.id&&!data.progress.completed[data.session.id],id=saved?data.session.id:nextAvailableLevel();
 $('continue-title').textContent=saved?'Weiter spielen':id===1?'Spiel starten':id===null?'Kampagne ansehen':'Weiter';
 $('continue-subtitle').textContent=saved?'Level '+String(id).padStart(2,'0')+' fortsetzen':id===null?'Alle 100 Level abgeschlossen':'Level '+String(id).padStart(2,'0')+' wartet';
 $('continue-button').querySelector('span').textContent=saved?'WEITER SPIELEN':id===null?'KAMPAGNE ANSEHEN':id===1?'LEVEL 01 STARTEN':'LEVEL '+String(id).padStart(2,'0')+' STARTEN';
 const completed=completedCount();
 $('home-progress').textContent=String(completed).padStart(2,'0')+' / 100';
 const progressDetail=$('home-progress-detail'),progressBar=$('home-progressbar'),progressTrack=progressBar&&progressBar.parentElement;
 if(progressDetail)progressDetail.textContent=String(completed).padStart(2,'0')+' / 100';
 if(progressBar)progressBar.style.width=Math.min(100,completed)+'%';
 if(progressTrack)progressTrack.setAttribute('aria-valuenow',String(Math.min(100,completed)));
}
function progressCount(world){return PipeEngine.worldProgress(data.progress,world)}
function showWorlds(){renderWorlds();setScreen('worlds')}
function renderWorlds(){
 const list=$('world-list');list.innerHTML='';
 PipeEngine.WORLDS.forEach(world=>{
  const count=progressCount(world.id),unlocked=world.id<=data.progress.unlockedWorld,button=document.createElement('button');
  button.type='button';button.className='world-card'+(unlocked?'':' locked')+(world.id===activeWorld?' active':'');button.style.setProperty('--world-accent',world.accent);
  button.setAttribute('aria-pressed',String(world.id===activeWorld));button.innerHTML='<span class="world-index">0'+world.id+'</span><span class="world-copy"><strong>'+world.name+'</strong><small>'+world.desc+'</small><span class="world-flow"><i style="width:'+count/20*100+'%"></i></span></span><span class="world-progress-text">'+(unlocked?count+'/20':'<svg aria-hidden="true"><use href="#i-lock"/></svg>')+'</span>';
  button.addEventListener('click',()=>{if(!unlocked){toast('Schließe mindestens 15 Level der vorherigen Welt ab.');return}activeWorld=world.id;renderWorlds();renderLevelGrid(world.id)});
  list.appendChild(button);
 });
 renderLevelGrid(activeWorld);
}
function renderLevelGrid(world){
 const info=PipeEngine.WORLDS[world-1];if(!info)return;
 $('levels-title').textContent=info.name;$('levels-count').textContent=progressCount(world)+' / 20 abgeschlossen';
 const grid=$('level-grid');grid.innerHTML='';
 for(let id=(world-1)*20+1;id<=world*20;id++){
  const done=!!data.progress.completed[id],locked=world>data.progress.unlockedWorld,b=document.createElement('button');
  b.type='button';b.className='level-tile'+(done?' complete':'')+(locked?' locked':'');b.disabled=locked;
  const saved=!!data.session&&data.session.id===id&&!done;b.classList.toggle('saved',saved);const stars=Array.from({length:3},(_,i)=>'<svg class="'+(i<(data.progress.stars[id]||0)?'earned':'')+'"><use href="#i-star"/></svg>').join('');b.innerHTML='<strong>'+String(id).padStart(2,'0')+'</strong><small>'+(done?stars:locked?'GESPERRT':saved?'WEITER':'BEREIT')+'</small>';b.setAttribute('aria-label','Level '+id+(done?', abgeschlossen':saved?', fortsetzen':locked?', gesperrt':''));
  b.addEventListener('click',()=>{if(saved){startLevel(id,true);return}if(data.session&&data.session.id!==id&&!data.progress.completed[data.session.id]){openModal({eyebrow:'ROHRPLAN WECHSELN',title:'Anderes Level öffnen?',message:'Der laufende Rohrplan wird durch Level '+id+' ersetzt. Abgeschlossene Level bleiben erhalten.',actions:[{label:'Abbrechen',quiet:true},{label:'Level öffnen',primary:true,run:()=>startLevel(id,false)}]});return}startLevel(id,false)});grid.appendChild(b);
 }
}
function beginLevel(id,resume){
 try{$('game').classList.remove('is-complete');$('completion-panel').classList.add('hidden');$('game-back').setAttribute('aria-label','Zur Karte');
  currentLevel=PipeEngine.getLevel(id);document.body.dataset.world=currentLevel.world;document.documentElement.style.setProperty('--world-accent',PipeEngine.WORLDS[currentLevel.world-1].accent);
  if(resume&&data.session&&data.session.id===id&&Array.isArray(data.session.board)&&data.session.board.length===currentLevel.size*currentLevel.size){
   session=clone(data.session);session.size=currentLevel.size;session.history=Array.isArray(session.history)?session.history:[];
  }else session=PipeEngine.newSession(currentLevel);
  selectedIndex=-1;busy=false;finishing=false;
  const analysis=PipeEngine.inspect(session.board,currentLevel.size,currentLevel.streamInfo);
  if(!boardRenderer){boardRenderer=new PipeVisuals.Board($('game-canvas'));boardRenderer.onTap=handleTap;boardRenderer.onDrag=handleDrag;boardRenderer.onInvalidDrop=()=>setStatus('Dieses Feld ist belegt. Wähle ein freies Feld.','warning')}
  boardRenderer.clearFlow&&boardRenderer.clearFlow();boardRenderer.interactive=true;
  boardRenderer.renderBoard({...session,multi:currentLevel.streams>1},analysis);boardRenderer.setSelected(-1);
  setScreen('game');requestAnimationFrame(()=>boardRenderer.resize());
  updateGameUI(analysis);persist();if(analysis.solved&&!finishing)finishLevel(analysis);return true;
 }catch(error){console.error('PipeConnect level start:',error);toast('Das Level konnte nicht gestartet werden.');setScreen('home');return false}
}
function startLevel(id,resume){
 if(!Number.isInteger(id)||id<1||id>100)return false;
 const world=Math.ceil(id/20);if(world>data.progress.unlockedWorld){toast('Diese Welt ist noch nicht freigeschaltet.');return false}
 closeModal();return beginLevel(id,!!resume);
}
function setStatus(message,type){
 const el=$('game-status');el.textContent=message;el.dataset.state=type||'idle';$('flow-panel').dataset.state=type||'idle';
}
function updateGameUI(analysis){
 if(!currentLevel||!session)return;
 $('level-title').textContent=String(currentLevel.id).padStart(2,'0');
 $('world-title').textContent=currentLevel.worldName.toUpperCase();
 $('move-count').textContent=String(session.moves).padStart(2,'0');
 $('par-count').textContent=String(currentLevel.par).padStart(2,'0');
 $('board-size-label').textContent=currentLevel.size+' × '+currentLevel.size;
 $('world-progress').textContent='WELT '+currentLevel.world+' / 5';
 const visited=analysis.streams.reduce((n,s)=>n+s.visited,0),total=analysis.streams.reduce((n,s)=>n+s.total,0);
 const percent=analysis.solved?100:Math.round(total?visited/total*100:0);$('progress-bar').style.width=percent+'%';$('flow-panel').style.setProperty('--needle',(-125+percent*2.5)+'deg');
 $('flow-title').textContent=analysis.solved?'NETZ GESCHLOSSEN':analysis.mixing?'STRÖME VERMISCHT':analysis.leaks.length?'WASSER TRITT AUS':analysis.activeTiles>1?'WASSER FLIESST':'QUELLE BEREIT';$('flow-label').textContent=analysis.streams.filter(s=>s.connected).length+' / '+analysis.streams.length+' Ziele';
 $('flow-count').textContent=analysis.solved?'100%':Math.round(total?visited/total*100:0)+'%';
 setStatus(analysis.message,analysis.solved?'success':analysis.mixing?'warning':analysis.leaks.length?'leak':'idle');
 $('instruction-text').textContent=selectedIndex>=0&&session.board[selectedIndex]&&session.board[selectedIndex].kind==='block'
  ?'Dieses Feld ist fest. Greife ein farbiges Rohr.'
  :'Antippen dreht ein Rohr. Gedrückt halten und auf ein beliebiges freies Feld ziehen.';
 $('undo-button').disabled=busy||!session.history.length;$('hint-button').disabled=busy;$('restart-button').disabled=busy;
 $('pause-button').disabled=busy;$('game-back').disabled=busy;
 if(boardRenderer)boardRenderer.setSelected(selectedIndex);
}
function storeUndo(){session.history.push(PipeEngine.saveSnapshot(session));if(session.history.length>40)session.history.shift()}
function commitState(){
 const result=PipeEngine.inspect(session.board,currentLevel.size,currentLevel.streamInfo);
 boardRenderer.renderBoard({...session,multi:currentLevel.streams>1},result);boardRenderer.setSelected(selectedIndex);updateGameUI(result);persist();
 if(result.solved&&!finishing)finishLevel(result);
 return result;
}
function handleTap(index){
 if(busy||!session)return;
 const tile=session.board[index];if(!tile)return;
 if(tile.kind==='block'){selectedIndex=index;boardRenderer.setSelected(index);setStatus('Blockiertes Feld.','warning');return}
 if(!tile.movable||tile.fixed){selectedIndex=index;boardRenderer.setSelected(index);setStatus(tile.kind==='source'?'Wasserquelle – hier beginnt der Fluss.':tile.kind==='goal'?'Zielbecken – führe das Wasser hierher.':'Dieses Rohr ist verankert.','');return}
 storeUndo();if(!PipeEngine.applyRotate(session,index)){session.history.pop();return}
 selectedIndex=index;commitState();
}
function handleDrag(from,to){
 if(busy||!session)return;
 const tile=session.board[from];if(!tile||!tile.movable||tile.fixed){setStatus('Dieses Rohr ist fest verankert.','warning');return}
 if(from===to)return;
 storeUndo();
 if(PipeEngine.applyMove(session,from,to)){selectedIndex=to;commitState()}
 else{session.history.pop();setStatus('Das Zielfeld muss frei sein.','warning')}
}
function undo(){
 if(!session||!session.history.length||busy)return;
 const snap=session.history.pop();session.board=clone(snap.board);session.moves=snap.moves;session.hints=snap.hints||0;selectedIndex=-1;commitState();
}
function hint(){
 if(!session||busy)return;
 const h=PipeEngine.findHint(currentLevel,session);session.hints=(session.hints||0)+1;selectedIndex=h.index;
 if(h.target!==undefined&&h.target>=0){boardRenderer.setSelected(h.index);boardRenderer.setHint(h.target);setStatus(h.text,'hint')}
 else{boardRenderer.setSelected(h.index);setStatus(h.text,'hint')}
 persist();updateGameUI(PipeEngine.inspect(session.board,currentLevel.size,currentLevel.streamInfo));setStatus(h.text,'hint');
}
function restartLevel(){
 if(!session||busy)return;
 openModal({eyebrow:'LEVEL RESET',title:'Neu beginnen?',message:'Die aktuelle Rohrstellung wird zurückgesetzt. Dein Kampagnenfortschritt bleibt erhalten.',actions:[
  {label:'Weiter spielen',quiet:true},
  {label:'Level neu starten',primary:true,run:()=>{session=PipeEngine.newSession(currentLevel);selectedIndex=-1;boardRenderer.interactive=true;commitState()}}
 ]});
}
function finishLevel(result){
 if(finishing)return;finishing=true;busy=true;updateGameUI(result);setStatus('Alle Quellen erreichen ihre Ziele. Kein Leck.','success');
 const actions=()=>completeLevel(result);
 Promise.resolve(boardRenderer.playCelebration(result.routes)).then(actions).catch(actions);
}
function completeLevel(result){
 const oldUnlocked=data.progress.unlockedWorld,id=currentLevel.id,stars=PipeEngine.starsFor(session.moves,currentLevel.par),wasDone=!!data.progress.completed[id],moves=session.moves;
 data.progress.completed[id]=true;data.progress.stars[id]=Math.max(Number(data.progress.stars[id]||0),stars);
 data.progress.bestMoves[id]=Math.min(Number(data.progress.bestMoves[id]||9999),moves);
 if(!wasDone){data.progress.totalMoves=(data.progress.totalMoves||0)+moves;data.progress.totalHints=(data.progress.totalHints||0)+(session.hints||0);data.progress.attempts=(data.progress.attempts||0)+1}
 for(let w=1;w<5;w++)if(data.progress.unlockedWorld===w&&progressCount(w)>=15)data.progress.unlockedWorld=w+1;
 const newly=data.progress.unlockedWorld>oldUnlocked,next=id<100?id+1:null,canNext=!!(next&&Math.ceil(next/20)<=data.progress.unlockedWorld);
 session=null;data.session=null;busy=false;finishing=false;persist();updateHome();
 const all=completedCount()===100;
 $('completion-title').textContent=all?'Alle 100 Level geschafft':id===100?'The Core bezwungen':'Leitung geschlossen';
 $('completion-subtitle').textContent=(newly?'Neue Welt freigeschaltet · ':all?'Kampagne vollständig · ':'')+moves+' Züge · Kein Leck';
 const starEl=$('completion-stars');starEl.setAttribute('aria-label',stars+' von 3 Sternen');Array.from(starEl.children).forEach((el,i)=>el.classList.toggle('earned',i<stars));
 $('completion-next').querySelector('span').textContent=canNext?'Nächstes Level':'Welten ansehen';
 $('completion-next').onclick=canNext?()=>startLevel(next,false):showWorlds;
 $('completion-worlds').onclick=showWorlds;$('completion-retry').onclick=()=>startLevel(id,false);
 $('completion-panel').classList.remove('hidden');$('game').classList.add('is-complete');
 $('game-back').disabled=false;$('game-back').setAttribute('aria-label','Zur Karte');$('pause-button').disabled=true;
 requestAnimationFrame(()=>boardRenderer.resize());

}
function pauseGame(){
 if(!session)return;persist();
 openModal({eyebrow:'PAUSE',title:'Kurz durchatmen.',message:'Dein aktueller Rohrplan ist gespeichert.',actions:[
  {label:'Weiter spielen',primary:true},
  {label:'Level neu starten',run:restartLevel},
  {label:'Zur Karte',quiet:true,run:showWorlds},{label:'Hauptmenü',quiet:true,run:()=>setScreen('home')}
 ]});
}
function showStats(){
 const done=completedCount(),stars=Object.values(data.progress.stars||{}).reduce((a,b)=>a+Number(b||0),0);
 openModal({eyebrow:'DEIN FORTSCHRITT',title:'Deine Bilanz',message:'Jede Leitung erzählt von einem gelösten Problem.',
  extra:'<div class="stats-grid"><div><strong>'+done+'</strong><small>LEVEL</small></div><div><strong>'+stars+'</strong><small>STERNE</small></div><div><strong>'+(data.progress.totalMoves||0)+'</strong><small>ZÜGE</small></div></div>',
  actions:[{label:'Schließen',primary:true}]});
}
function showSettings(){
 openModal({eyebrow:'SYSTEM',title:'Darstellung',message:'Passe die Bewegung an dein Gerät an.',
  extra:'<label class="setting-row"><span>Animationen reduzieren</span><input id="setting-motion" type="checkbox" '+(data.settings.reduceMotion?'checked':'')+'></label>',
  actions:[{label:'Fertig',primary:true}]});
 $('setting-motion').addEventListener('change',e=>{data.settings.reduceMotion=e.target.checked;document.documentElement.classList.toggle('reduce-motion',e.target.checked);persist()});
}
$('continue-button').addEventListener('click',()=>{if(data.session&&!data.progress.completed[data.session.id])startLevel(data.session.id,true);else{const id=nextAvailableLevel();id===null?showWorlds():startLevel(id,false)}});
$('campaign-button').addEventListener('click',showWorlds);
$('stats-button').addEventListener('click',showStats);
$('settings-button').addEventListener('click',showSettings);
$('worlds-back').addEventListener('click',()=>setScreen('home'));
$('game-back').addEventListener('click',()=>{persist();if(currentLevel)activeWorld=currentLevel.world;showWorlds()});$('pause-button').addEventListener('click',pauseGame);
$('undo-button').addEventListener('click',undo);$('hint-button').addEventListener('click',hint);$('restart-button').addEventListener('click',restartLevel);
document.addEventListener('keydown',e=>{
 if(!$('modal').classList.contains('hidden')){if(e.key==='Escape'){e.preventDefault();closeModal()}if(e.key==='Tab'){const els=[...$('modal').querySelectorAll('button:not(:disabled),input')],first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}return}
 if($('game').classList.contains('hidden')||!$('modal').classList.contains('hidden')||!session||busy)return;
 if(e.key.toLowerCase()==='z'){undo();return}if(e.key.toLowerCase()==='r'){restartLevel();return}
 if(e.key==='Escape'){pauseGame();return}
 if(e.key==='Enter'&&selectedIndex>=0){handleTap(selectedIndex);return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&selectedIndex>=0){e.preventDefault();const p=PipeEngine.coords(currentLevel.size,selectedIndex),d=e.key==='ArrowUp'?[-1,0]:e.key==='ArrowDown'?[1,0]:e.key==='ArrowLeft'?[0,-1]:[0,1],to=PipeEngine.coordsToIndex(currentLevel.size,p.row+d[0],p.col+d[1]);if(to>=0)handleDrag(selectedIndex,to)}
});
window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persist()});
function boot(){
 document.documentElement.classList.toggle('reduce-motion',!!data.settings.reduceMotion);
 try{heroRenderer=new PipeVisuals.Hero($('hero-canvas'))}catch(error){console.warn('PipeConnect hero renderer:',error)}
 updateHome();setScreen('home');
 console.info('PipeConnect new system ready – 100 levels.');
}
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
boot();
})();