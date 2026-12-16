'use strict';
(function(){
const SAVE_KEY='nfc-arcade-petverse-v1';
const SPECIES={
 dog:{label:'Hund',temperaments:['Verspielt','Treuer Freund','Abenteuerlustig','Anhänglich'],food:[{id:'dry',name:'Trockenfutter',emoji:'🥣',desc:'Eine ausgewogene Mahlzeit.',hunger:25,thirst:3},{id:'wet',name:'Nassfutter',emoji:'🍲',desc:'Besonders lecker und saftig.',hunger:31,thirst:5},{id:'treat',name:'Leckerli',emoji:'🦴',desc:'Eine kleine Belohnung.',hunger:8,mood:6},{id:'carrot',name:'Karotte',emoji:'🥕',desc:'Ein kleiner, passender Snack.',hunger:9,mood:3}]},
 cat:{label:'Katze',temperaments:['Neugierig','Eigenständig','Verschmust','Verspielt'],food:[{id:'dry',name:'Trockenfutter',emoji:'🥣',desc:'Eine ausgewogene Mahlzeit.',hunger:24,thirst:3},{id:'wet',name:'Nassfutter',emoji:'🐟',desc:'Aromatisch und saftig.',hunger:31,thirst:5},{id:'treat',name:'Katzensnack',emoji:'🐾',desc:'Ein kleiner besonderer Snack.',hunger:8,mood:6}]},
 rabbit:{label:'Kaninchen',temperaments:['Sanft','Aufmerksam','Vorsichtig','Neugierig'],food:[{id:'hay',name:'Heu',emoji:'🌾',desc:'Die wichtigste Grundlage.',hunger:23},{id:'greens',name:'Grünfutter',emoji:'🥬',desc:'Frisches, geeignetes Grün.',hunger:20,thirst:4,mood:4},{id:'carrot',name:'Karotte',emoji:'🥕',desc:'Eine kleine Portion als Snack.',hunger:8,mood:5}]},
 hamster:{label:'Hamster',temperaments:['Neugierig','Flink','Ruhig','Entdecker'],food:[{id:'mix',name:'Körnermix',emoji:'🌻',desc:'Eine ausgewogene Portion.',hunger:23},{id:'greens',name:'Gemüse',emoji:'🥬',desc:'Eine kleine frische Portion.',hunger:13,thirst:3,mood:4},{id:'seed',name:'Saaten-Snack',emoji:'🌰',desc:'Ein besonderer Leckerbissen.',hunger:7,mood:5}]}
};
const ROOMS={home:'Zuhause',kitchen:'Küche',bath:'Badezimmer',garden:'Garten'};
const $=id=>document.getElementById(id);
const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v));
const escapeHtml=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const todayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
let pet=null,selectedSpecies='dog',scene=null,toastTimer=0,tickTimer=0,lastTick=Date.now();
let miniInterval=null,miniTimeout=null,miniCleanup=null,modalReturnFocus=null,soundEnabled=false;
function defaultTasks(){return [{id:'feed',title:'Eine Mahlzeit servieren',desc:'Gib deinem Freund eine passende Mahlzeit.',reward:8,done:false},{id:'play',title:'Gemeinsam spielen',desc:'Verbringt einen fröhlichen Moment.',reward:10,done:false},{id:'care',title:'Ein bisschen Pflege',desc:'Sorge dafür, dass dein Freund sich wohlfühlt.',reward:8,done:false}]}
function newPet(species,name){
 const type=SPECIES[species]||SPECIES.dog,now=Date.now();
 return {version:1,species:species,name:name.trim().slice(0,16)||'Milo',temperament:type.temperaments[Math.floor(Math.random()*type.temperaments.length)],needs:{hunger:88,thirst:94,energy:91,hygiene:91,mood:90,health:100},bond:6,xp:0,level:1,coins:40,ageHours:0,adoptedAt:now,lastSeen:now,sleeping:false,room:'home',owned:['none'],equipped:'none',tasksDate:todayKey(),tasks:defaultTasks(),stats:{feeds:0,plays:0,care:0,pettings:0,days:1,minutes:0},illness:false,settings:{sound:false,reduceMotion:false}};
}
function loadPet(){
 try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const p=JSON.parse(raw);if(!p||p.version!==1||!SPECIES[p.species]||!p.needs)return null;
  p.needs=Object.assign({hunger:75,thirst:80,energy:75,hygiene:80,mood:75,health:100},p.needs);p.stats=Object.assign({feeds:0,plays:0,care:0,pettings:0,days:1,minutes:0},p.stats||{});p.owned=Array.isArray(p.owned)?p.owned:['none'];p.tasks=Array.isArray(p.tasks)?p.tasks:defaultTasks();p.settings=Object.assign({sound:false,reduceMotion:false},p.settings||{});return p;
 }catch(error){console.warn('PETVERSE: Spielstand konnte nicht gelesen werden.',error);return null}
}
function save(){if(!pet)return;pet.lastSeen=Date.now();try{localStorage.setItem(SAVE_KEY,JSON.stringify(pet))}catch(error){showToast('Speicherplatz ist knapp.');console.warn('PETVERSE: Speichern fehlgeschlagen.',error)}}
function applyElapsed(now){
 if(!pet)return;const last=Number(pet.lastSeen)||now;const elapsed=Math.max(0,Math.min(12*60*60*1000,now-last));const hours=elapsed/3600000;if(hours<=0)return;
 const n=pet.needs;n.hunger=clamp(n.hunger-hours*3.1);n.thirst=clamp(n.thirst-hours*4);n.hygiene=clamp(n.hygiene-hours*1.35);
 if(pet.sleeping)n.energy=clamp(n.energy+hours*13);else n.energy=clamp(n.energy-hours*1.7);
 n.mood=clamp(n.mood-hours*(n.hunger<25||n.thirst<25?2.3:.65));
 if((n.hunger<12||n.thirst<12||n.hygiene<8)&&hours>3){pet.illness=true;n.health=clamp(n.health-hours*1.1)}else if(!pet.illness)n.health=clamp(n.health+hours*.18);
 pet.ageHours=(pet.ageHours||0)+hours;pet.stats.days=Math.max(1,Math.floor((now-pet.adoptedAt)/86400000)+1);pet.lastSeen=now;resetTasksIfNeeded();save();
}
function resetTasksIfNeeded(){if(pet&&pet.tasksDate!==todayKey()){pet.tasksDate=todayKey();pet.tasks=defaultTasks()}}
function stageForPet(){if(pet.xp>=350)return 'Erwachsen';if(pet.xp>=105)return 'Jungtier';return 'Baby'}
function moodName(){const n=pet.needs;if(n.health<45)return 'UNWOHL';if(n.mood>82&&n.energy>35)return 'GLÜCKLICH';if(n.mood>58)return 'ZUFRIEDEN';if(n.mood>32)return 'ETWAS MÜDE';return 'BRAUCHT LIEBE'}
function showToast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function playTone(freq,duration){if(!soundEnabled)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;const ctx=new Audio(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.035,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration);osc.onended=()=>ctx.close()}catch(error){}}
function switchScreen(which){['welcomeScreen','adoptionScreen','gameScreen'].forEach(id=>$(id).classList.toggle('hidden',id!==which))}
function updateWelcome(){
 const has=!!pet;$('welcomeContinue').classList.toggle('hidden',!has);$('welcomeNew').classList.toggle('hidden',!has);$('welcomeSaveInfo').classList.toggle('hidden',!has);$('welcomeAdopt').classList.toggle('hidden',has);
 if(has)$('welcomeSaveInfo').lastElementChild.textContent=pet.name+' freut sich auf dich.';
}
function openAdoption(){selectedSpecies='dog';document.querySelectorAll('.species-card').forEach(button=>button.classList.toggle('selected',button.dataset.species===selectedSpecies));$('petNameInput').value='Milo';switchScreen('adoptionScreen')}
function createAdoption(){
 const name=$('petNameInput').value.trim();if(!name){$('petNameInput').focus();showToast('Gib deinem Haustier einen Namen.');return}
 if(localStorage.getItem(SAVE_KEY)&&pet&&!confirm('Dein bisheriges Haustier und sein Spielstand werden ersetzt. Möchtest du fortfahren?'))return;
 pet=newPet(selectedSpecies,name);save();beginGame();showToast('Willkommen zuhause, '+pet.name+'!');
}
function beginGame(){
 if(!pet)return;switchScreen('gameScreen');lastTick=Date.now();if(scene){scene.dispose();scene=null}
 if(window.Petverse3D){scene=new window.Petverse3D($('petCanvas'),pet.species,pet.equipped);scene.setReducedMotion(!!pet.settings.reduceMotion);scene.setGrowth(pet.xp)}
 render();setRoom(pet.room||'home',false);showSpeech('Hallo '+pet.name+'! Schön, dass du da bist.');save();
}
function updateNeed(name,value){pet.needs[name]=clamp(value)}
function award(action,xp,coins){
 pet.xp+=xp;pet.coins+=coins;pet.bond=clamp(pet.bond+Math.max(1,Math.round(xp/5)));pet.level=1+Math.floor(pet.xp/60);
 const task=pet.tasks.find(item=>item.id===action&&!item.done);if(task){task.done=true;pet.coins+=task.reward;showToast('Tagesaufgabe geschafft · +'+task.reward+' PetCoins')}
 save();render();
}
function render(){
 if(!pet)return;const n=pet.needs;
 $('coinCount').textContent=pet.coins;$('petNameHeading').textContent=pet.name;$('needsPetName').textContent=pet.name.toUpperCase();
 $('petStageLabel').textContent=stageForPet().toUpperCase()+' · DEIN BEGLEITER';$('petSubtitle').textContent=stageForPet()+' · Level '+pet.level+' · '+SPECIES[pet.species].label;
 $('petLevel').textContent=String(pet.level).padStart(2,'0');$('xpProgress').style.width=((pet.xp%60)/60*100)+'%';
 $('petMoodLabel').textContent=moodName();$('petTemperament').textContent=pet.temperament.toUpperCase();$('sleepActionLabel').textContent=pet.sleeping?'Wecken':'Schlafen';
 Object.keys(n).forEach(key=>{const card=document.querySelector('[data-need="'+key+'"]');if(!card)return;const value=Math.round(n[key]);card.querySelector('.need-value').textContent=value+'%';card.querySelector('.need-bar i').style.width=value+'%';card.classList.toggle('low',value<28)});
 $('petStage').dataset.room=pet.room||'home';$('roomName').textContent=ROOMS[pet.room||'home'];$('needsUpdated').textContent='LIVE';$('petStage').classList.toggle('is-sleeping',pet.sleeping);
 document.querySelectorAll('.room-tab').forEach(button=>button.classList.toggle('active',button.dataset.room===(pet.room||'home')));
 if(scene){scene.setAccessory(pet.equipped);scene.setGrowth(pet.xp)}
}
function setRoom(room,toast){
 if(!ROOMS[room])return;pet.room=room;$('petStage').dataset.room=room;$('roomName').textContent=ROOMS[room];if(scene)scene.setRoom(room);
 document.querySelectorAll('.room-tab').forEach(button=>button.classList.toggle('active',button.dataset.room===room));save();if(toast)showToast('Du bist jetzt im '+ROOMS[room]+'.');
}
function showSpeech(message){const el=$('petSpeech');el.innerHTML=escapeHtml(message)+' <span>♡</span>';clearTimeout(showSpeech.timer);showSpeech.timer=setTimeout(()=>{el.textContent=''},2600)}
function petPet(){
 if(!pet||pet.sleeping){if(pet&&pet.sleeping)showToast('Pssst … '+pet.name+' schläft gerade.');return}
 updateNeed('mood',pet.needs.mood+4);pet.bond=clamp(pet.bond+1);pet.stats.pettings++;pet.xp+=1;pet.level=1+Math.floor(pet.xp/60);
 if(scene)scene.play('happy');showSpeech(['Das kitzelt!','Noch einmal!','Ich mag dich.','Wuff! ♥','Miau! ♥'][Math.floor(Math.random()*5)]);playTone(590,.12);save();render();
}
function clearMini(){if(miniInterval){clearInterval(miniInterval);miniInterval=null}if(miniTimeout){clearTimeout(miniTimeout);miniTimeout=null}if(miniCleanup){miniCleanup();miniCleanup=null}}
function openModal(title,html,eyebrow){
 clearMini();modalReturnFocus=document.activeElement;$('modalTitle').textContent=title;$('modalEyebrow').textContent=eyebrow||'PETVERSE · DEIN ZUHAUSE';$('modalBody').innerHTML=html;$('modal').classList.remove('hidden');$('modalClose').focus();
}
function closeModal(){clearMini();$('modal').classList.add('hidden');$('modalBody').innerHTML='';if(modalReturnFocus&&modalReturnFocus.focus)modalReturnFocus.focus()}
function feedMenu(){
 setRoom('kitchen',false);const foods=SPECIES[pet.species].food;
 const list=foods.map(food=>'<button class="option-card" data-feed="'+food.id+'"><span class="option-emoji">'+food.emoji+'</span><span class="option-copy"><b>'+food.name+'</b><small>'+food.desc+'</small></span></button>').join('');
 const html='<div class="option-list">'+list+'<button class="option-card" data-feed="water"><span class="option-emoji">💧</span><span class="option-copy"><b>Frisches Wasser</b><small>Ein frischer Schluck für zwischendurch.</small></span></button></div><p class="modal-note">Die Auswahl ist auf die Bedürfnisse von '+escapeHtml(SPECIES[pet.species].label.toLowerCase())+'en abgestimmt. Füttere in passenden Portionen.</p>';
 openModal('Zeit für eine Mahlzeit',html);
}
function feed(id){
 if(id==='water'){updateNeed('thirst',pet.needs.thirst+42);pet.stats.feeds++;award('feed',4,2);if(scene)scene.play('drink');showSpeech('Ahh, das war gut!');closeModal();showToast('Frisches Wasser serviert.');return}
 const food=SPECIES[pet.species].food.find(item=>item.id===id);if(!food)return;
 updateNeed('hunger',pet.needs.hunger+(food.hunger||0));if(food.thirst)updateNeed('thirst',pet.needs.thirst+food.thirst);if(food.mood)updateNeed('mood',pet.needs.mood+food.mood);
 pet.stats.feeds++;award('feed',8,3);if(scene)scene.play('eat');showSpeech('Mmmh! Lecker!');closeModal();playTone(480,.12);showToast(pet.name+' hat gut gegessen.');
}
function careMenu(){
 const html='<div class="option-list"><button class="option-card" data-care="brush"><span class="option-emoji">🪮</span><span class="option-copy"><b>Fell bürsten</b><small>Ein gepflegtes Fell und ein gutes Gefühl.</small></span></button><button class="option-card" data-care="bath"><span class="option-emoji">🫧</span><span class="option-copy"><b>Waschen</b><small>Eine sanfte Reinigung im Badezimmer.</small></span></button><button class="option-card" data-care="vet"><span class="option-emoji">🩺</span><span class="option-copy"><b>Gesundheit prüfen</b><small>Untersuchen und bei Bedarf behandeln.</small></span></button></div><p class="modal-note">Pflege stärkt das Wohlbefinden. '+escapeHtml(pet.name)+' kann sich jederzeit erholen – auch nach längerer Abwesenheit.</p>';
 openModal('Ein bisschen Fürsorge',html);
}
function care(id){
 if(id==='brush'){updateNeed('hygiene',pet.needs.hygiene+24);updateNeed('mood',pet.needs.mood+6);pet.stats.care++;award('care',7,3);if(scene)scene.play('brush');showSpeech('Das fühlt sich wunderbar an!');closeModal();showToast('Das Fell ist wieder schön gepflegt.');return}
 if(id==='bath'){setRoom('bath',false);updateNeed('hygiene',pet.needs.hygiene+38);updateNeed('mood',pet.needs.mood+3);updateNeed('energy',pet.needs.energy-4);pet.stats.care++;award('care',9,4);if(scene)scene.play('bath');showSpeech('Plitsch, platsch!');closeModal();showToast('Frisch gebadet und sauber.');return}
 if(id==='vet'){
  if(pet.needs.health>=98&&!pet.illness){showToast(pet.name+' ist kerngesund.');closeModal();return}
  if(pet.coins<12){showToast('Du brauchst 12 PetCoins für die Behandlung.');return}
  pet.coins-=12;pet.illness=false;updateNeed('health',pet.needs.health+32);updateNeed('mood',pet.needs.mood+5);award('care',5,0);if(scene)scene.play('happy');closeModal();showToast('Die Behandlung hat geholfen.');
 }
}
function toggleSleep(){
 pet.sleeping=!pet.sleeping;
 if(pet.sleeping){if(scene)scene.play('sleep');showSpeech('Gute Nacht. Bis gleich.');showToast(pet.name+' macht ein Nickerchen.')}
 else{updateNeed('energy',pet.needs.energy+9);if(scene)scene.play('wake');showSpeech('Guten Morgen!');showToast(pet.name+' ist wieder wach.')}
 save();render();
}
function playMenu(){
 if(pet.sleeping){showToast('Lass '+pet.name+' erst ein wenig ausruhen.');return}
 const html='<div class="option-list"><button class="option-card" data-mini="ball"><span class="option-emoji">🎾</span><span class="option-copy"><b>Ballfangen</b><small>Fange den Ball, bevor er weiterrollt.</small></span></button><button class="option-card" data-mini="treat"><span class="option-emoji">🧁</span><span class="option-copy"><b>Leckerli-Suche</b><small>Unter welchem Becher versteckt sich der Snack?</small></span></button><button class="option-card" data-mini="course"><span class="option-emoji">🏁</span><span class="option-copy"><b>Hindernisparcours</b><small>Folge den Richtungszeichen und bleib in Bewegung.</small></span></button></div><p class="modal-note">Gemeinsame Spiele stärken eure Bindung. Sie kosten etwas Energie, machen aber glücklich.</p>';
 openModal('Zeit zum Spielen',html);
}
function finishGame(score,max,label){
 clearMini();const ratio=score/Math.max(1,max),coins=4+Math.round(ratio*10),xp=5+Math.round(ratio*12);
 updateNeed('mood',pet.needs.mood+8+ratio*10);updateNeed('energy',pet.needs.energy-7);updateNeed('hunger',pet.needs.hunger-2);pet.stats.plays++;
 award('play',xp,coins);if(scene)scene.play('happy');
 $('modalBody').innerHTML='<div class="mini-result"><b>'+label+'</b><p>Du hast '+score+' von '+max+' Punkten erreicht. '+escapeHtml(pet.name)+' hatte eine tolle Zeit!</p><div class="stat-grid"><div class="stat-box"><b>+'+coins+'</b><span>PETCOINS</span></div><div class="stat-box"><b>+'+xp+'</b><span>ERFAHRUNG</span></div><div class="stat-box"><b>+'+Math.round(8+ratio*10)+'</b><span>STIMMUNG</span></div></div><div class="action-row"><button class="button button-primary" data-close="true">FERTIG</button></div></div>';
}
function startBallGame(){
 $('modalTitle').textContent='Ballfangen';$('modalBody').innerHTML='<div class="mini-game"><p class="mini-intro">Tippe den Ball, sobald du ihn erwischst. Du hast 15 Sekunden!</p><div class="mini-score">Gefangen: <b id="ballScore">0</b> · <span id="ballTime">15</span>s</div><div class="ball-arena" id="ballArena"><button class="ball-target" id="ballTarget" type="button">🎾</button></div></div>';
 let score=0,time=15;const target=$('ballTarget'),arena=$('ballArena');
 function move(){const maxX=Math.max(0,arena.clientWidth-64),maxY=Math.max(0,arena.clientHeight-64);target.style.left=(8+Math.random()*maxX)+'px';target.style.top=(8+Math.random()*maxY)+'px'}
 move();target.addEventListener('click',()=>{score++;$('ballScore').textContent=score;move();playTone(520,.07)});
 miniInterval=setInterval(()=>{time--;$('ballTime').textContent=time;if(time<=0)finishGame(score,15,'Gut gemacht!')},1000);
}
function startTreatGame(){
 let round=0,wins=0,hidden=Math.floor(Math.random()*3);
 function paint(message){$('modalTitle').textContent='Leckerli-Suche';$('modalBody').innerHTML='<div class="mini-game"><p class="mini-intro">'+message+'</p><div class="mini-score">Runde '+(round+1)+' / 3 · Gefunden: '+wins+'</div><div class="cup-row"><button class="cup-button" data-cup="0">🥣</button><button class="cup-button" data-cup="1">🥣</button><button class="cup-button" data-cup="2">🥣</button></div><div class="mini-progress"><i style="width:'+(round/3*100)+'%"></i></div></div>'}
 const body=$('modalBody');
 function choose(event){
  const button=event.target.closest('[data-cup]');if(!button)return;const guess=Number(button.dataset.cup);
  body.querySelectorAll('[data-cup]').forEach(item=>{item.disabled=true});
  if(guess===hidden){wins++;button.textContent='🧁';showToast('Gefunden!')}
  else{button.textContent='·';body.querySelectorAll('[data-cup]')[hidden].textContent='🧁';showToast('Fast! Da lag es.')}
  round++;if(round>=3){finishGame(wins,3,'Gute Spürnase!');return}
  miniTimeout=setTimeout(()=>{hidden=Math.floor(Math.random()*3);paint('Noch eine Runde! Wo ist das Leckerli jetzt?')},750);
 }
 body.addEventListener('click',choose);miniCleanup=()=>body.removeEventListener('click',choose);
 paint('Ein Leckerli ist unter einem der drei Becher versteckt. Finde es!');
}
function startCourseGame(){
 const directions=Array.from({length:7},()=>Math.random()<.5?'left':'right');let index=0,score=0;const body=$('modalBody');
 function paint(){
  const direction=directions[index];
  body.innerHTML='<div class="mini-game"><p class="mini-intro">Folge dem Wegweiser. Wähle die richtige Richtung, um sicher durch den Parcours zu kommen.</p><div class="mini-score">Hindernis '+(index+1)+' / '+directions.length+'</div><div class="mini-progress"><i style="width:'+(index/directions.length*100)+'%"></i></div><div class="direction-row"><button class="direction-button" data-dir="left">←</button><button class="direction-button" data-dir="right">→</button></div><p class="mini-score">Deine Treffer: '+score+'</p></div>';
  body.querySelector('[data-dir="'+direction+'"]').classList.add('correct-direction');
 }
 function choose(event){
  const button=event.target.closest('[data-dir]');if(!button)return;
  if(button.dataset.dir===directions[index]){score++;playTone(560,.07)}else playTone(230,.12);
  index++;if(index>=directions.length){finishGame(score,directions.length,'Parcours geschafft!');return}paint();
 }
 body.addEventListener('click',choose);miniCleanup=()=>body.removeEventListener('click',choose);paint();
}
function openProfile(){
 const owned=pet.owned||['none'],items=[{id:'none',emoji:'🐾',name:'Natürlich',cost:0},{id:'bandana',emoji:'🧣',name:'Halstuch',cost:18},{id:'bow',emoji:'🎀',name:'Schleife',cost:22},{id:'crown',emoji:'👑',name:'Krönchen',cost:35}];
 const stats='<div class="stat-grid"><div class="stat-box"><b>'+pet.stats.days+'</b><span>PFLEGETAGE</span></div><div class="stat-box"><b>'+pet.stats.plays+'</b><span>SPIELE</span></div><div class="stat-box"><b>'+pet.bond+'%</b><span>BINDUNG</span></div></div>';
 const wardrobe=items.map(item=>'<button class="accessory '+(pet.equipped===item.id?'selected':'')+'" data-accessory="'+item.id+'"><span>'+item.emoji+'</span><small>'+item.name+(item.cost?' · '+item.cost:'')+'</small></button>').join('');
 openModal('Dein Freund','<div class="profile-hero"><div class="profile-avatar">'+({dog:'🐕',cat:'🐈',rabbit:'🐇',hamster:'🐹'}[pet.species])+'</div><div><h3>'+escapeHtml(pet.name)+'</h3><p>'+SPECIES[pet.species].label+' · '+stageForPet()+' · '+escapeHtml(pet.temperament)+'</p></div></div>'+stats+'<div class="section-label">KLEIDERSCHRANK</div><div class="accessory-grid">'+wardrobe+'</div><div class="action-row"><button class="button button-quiet" data-open="tasks">TAGESAUFGABEN</button><button class="button button-quiet" data-open="stats">STATISTIKEN</button></div><p class="modal-note">Deine Bindung wächst durch gemeinsame Zeit, Pflege und kleine Aufmerksamkeiten.</p>');
}
function equipAccessory(id){
 const costs={none:0,bandana:18,bow:22,crown:35};if(!(id in costs))return;
 if(!pet.owned.includes(id)){if(pet.coins<costs[id]){showToast('Dafür fehlen dir noch PetCoins.');return}pet.coins-=costs[id];pet.owned.push(id);showToast('Neues Accessoire freigeschaltet!')}
 pet.equipped=id;if(scene)scene.setAccessory(id);save();render();openProfile();
}
function openTasks(){
 const html='<div class="task-list">'+pet.tasks.map(task=>'<div class="task-item"><div><b>'+task.title+'</b><small>'+task.desc+'</small></div><span class="task-reward '+(task.done?'task-done':'')+'">'+(task.done?'✓ ERLEDIGT':'+'+task.reward+' ✦')+'</span></div>').join('')+'</div><p class="modal-note">Deine Tagesaufgaben werden einmal pro lokalem Kalendertag erneuert. Es gibt keinen Verlust von Fortschritt, wenn du einen Tag auslässt.</p>';
 openModal('Kleine Tagesziele',html,'PETVERSE · DEIN FORTSCHRITT');
}
function openStats(){
 const html='<div class="stat-grid"><div class="stat-box"><b>'+pet.stats.feeds+'</b><span>MAHLZEITEN</span></div><div class="stat-box"><b>'+pet.stats.care+'</b><span>PFLEGEAKTIONEN</span></div><div class="stat-box"><b>'+pet.stats.pettings+'</b><span>STREICHELEINHEITEN</span></div><div class="stat-box"><b>'+pet.stats.plays+'</b><span>MINISPIELE</span></div><div class="stat-box"><b>'+pet.bond+'%</b><span>BINDUNG</span></div><div class="stat-box"><b>'+pet.coins+'</b><span>PETCOINS</span></div></div><p class="modal-note">Adoptiert am '+new Date(pet.adoptedAt).toLocaleDateString('de-DE')+'. '+escapeHtml(pet.name)+' ist seit '+pet.stats.days+' Tag(en) Teil deines Zuhauses.</p>';
 openModal('Eure gemeinsame Zeit',html,'PETVERSE · STATISTIK');
}
function openSettings(){
 const html='<div class="settings-list"><label class="setting-row">Soundeffekte<input id="settingSound" type="checkbox" '+(soundEnabled?'checked':'')+'></label><label class="setting-row">Weniger Animationen<input id="settingMotion" type="checkbox" '+(pet.settings.reduceMotion?'checked':'')+'></label></div><div class="section-label">SPIELSTAND</div><div class="action-row"><button class="button button-quiet" data-open="export">SPIELSTAND EXPORTIEREN</button><button class="button button-quiet" data-open="import">IMPORTIEREN</button></div><p class="modal-note">Der Spielstand bleibt lokal auf diesem Gerät. Ein Export erstellt eine Sicherung zum Übertragen. Die App benötigt nach dem ersten Laden keine Internetverbindung.</p>';
 openModal('Einstellungen',html,'PETVERSE · PERSÖNLICH');
}
function exportSave(){
 const blob=new Blob([JSON.stringify(pet,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='petverse-'+pet.name.toLowerCase().replace(/[^a-z0-9-]/g,'-')+'.json';link.click();URL.revokeObjectURL(url);showToast('Spielstand exportiert.');
}
function importSave(){
 const input=document.createElement('input');input.type='file';input.accept='application/json,.json';
 input.onchange=async()=>{
  const file=input.files&&input.files[0];if(!file)return;
  try{
   const data=JSON.parse(await file.text());if(data.version!==1||!SPECIES[data.species]||!data.needs||!data.name)throw new Error('Ungültiger PETVERSE-Spielstand');
   pet=data;pet.settings=Object.assign({sound:false,reduceMotion:false},pet.settings||{});pet.stats=Object.assign({feeds:0,plays:0,care:0,pettings:0,days:1,minutes:0},pet.stats||{});
   save();closeModal();beginGame();showToast('Spielstand importiert.');
  }catch(error){showToast('Diese Sicherungsdatei ist ungültig.')}
 };input.click();
}
function modalClick(event){
 const target=event.target.closest('button');if(!target)return;
 if(target.dataset.close){closeModal();return}
 if(target.dataset.feed){feed(target.dataset.feed);return}
 if(target.dataset.care){care(target.dataset.care);return}
 if(target.dataset.mini){if(target.dataset.mini==='ball')startBallGame();if(target.dataset.mini==='treat')startTreatGame();if(target.dataset.mini==='course')startCourseGame();return}
 if(target.dataset.accessory){equipAccessory(target.dataset.accessory);return}
 if(target.dataset.open==='tasks'){openTasks();return}if(target.dataset.open==='stats'){openStats();return}
 if(target.dataset.open==='export'){exportSave();return}if(target.dataset.open==='import'){importSave();return}
}
function tick(){
 if(!pet||$('gameScreen').classList.contains('hidden'))return;
 const now=Date.now(),hours=Math.max(0,Math.min(1,(now-lastTick)/3600000));lastTick=now;if(hours<=0)return;
 const n=pet.needs;
 if(pet.sleeping){n.energy=clamp(n.energy+hours*13);n.hunger=clamp(n.hunger-hours*1.7);n.thirst=clamp(n.thirst-hours*2.7)}
 else{n.energy=clamp(n.energy-hours*1.7);n.hunger=clamp(n.hunger-hours*3.1);n.thirst=clamp(n.thirst-hours*4)}
 n.hygiene=clamp(n.hygiene-hours*1.35);n.mood=clamp(n.mood-hours*(n.hunger<25||n.thirst<25?2.3:.65));
 if(pet.illness)n.health=clamp(n.health-hours*.25);else if(n.hunger<12||n.thirst<12||n.hygiene<8){pet.illness=true;n.health=clamp(n.health-hours*.3)}else n.health=clamp(n.health+hours*.15);
 pet.ageHours+=hours;pet.stats.minutes+=hours*60;pet.stats.days=Math.max(1,Math.floor((now-pet.adoptedAt)/86400000)+1);resetTasksIfNeeded();save();render();
}
function wire(){
 $('welcomeAdopt').addEventListener('click',openAdoption);$('welcomeNew').addEventListener('click',openAdoption);
 $('welcomeContinue').addEventListener('click',()=>{applyElapsed(Date.now());beginGame()});
 $('adoptionBack').addEventListener('click',()=>{updateWelcome();switchScreen('welcomeScreen')});
 document.querySelectorAll('.species-card').forEach(button=>button.addEventListener('click',()=>{selectedSpecies=button.dataset.species;document.querySelectorAll('.species-card').forEach(item=>item.classList.toggle('selected',item===button))}));
 $('adoptConfirm').addEventListener('click',createAdoption);$('petNameInput').addEventListener('keydown',event=>{if(event.key==='Enter')createAdoption()});
 document.querySelectorAll('.room-tab').forEach(button=>button.addEventListener('click',()=>setRoom(button.dataset.room,true)));
 document.querySelectorAll('.action-button').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.action;if(action==='feed')feedMenu();if(action==='play')playMenu();if(action==='care')careMenu();if(action==='sleep')toggleSleep();if(action==='profile')openProfile()}));
 $('petTouch').addEventListener('click',petPet);$('settingsButton').addEventListener('click',openSettings);
 $('modalClose').addEventListener('click',closeModal);$('modal').addEventListener('click',event=>{if(event.target.dataset.close==='true')closeModal()});
 $('modalBody').addEventListener('click',modalClick);
 $('modalBody').addEventListener('change',event=>{
  if(event.target.id==='settingSound'){soundEnabled=event.target.checked;pet.settings.sound=soundEnabled;save()}
  if(event.target.id==='settingMotion'){pet.settings.reduceMotion=event.target.checked;document.body.classList.toggle('reduced-motion',event.target.checked);if(scene)scene.setReducedMotion(event.target.checked);save()}
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('modal').classList.contains('hidden'))closeModal()});
 window.addEventListener('pagehide',save);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();else if(pet){applyElapsed(Date.now());lastTick=Date.now();render()}});
 for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,event=>event.preventDefault(),{passive:false});
 document.addEventListener('dblclick',event=>event.preventDefault(),{passive:false});
}
function boot(){
 pet=loadPet();soundEnabled=!!(pet&&pet.settings.sound);wire();updateWelcome();switchScreen('welcomeScreen');tickTimer=setInterval(tick,60000);
}
boot();
})();