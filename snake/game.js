
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d');
const N=22, CELL=30, SIZE=N*CELL;
const speeds={easy:178,normal:132,hard:96};
const names={easy:'EINFACH',normal:'NORMAL',hard:'SCHWER'};
const SAVE='nfc-snake-premium-v1';
const bestKey=d=>'nfc-snake-premium-best-'+d;
let snake=[],food=null,particles=[],score=0,best=0,difficulty='normal',wallMode='classic';
let direction={x:1,y:0},queued={x:1,y:0},running=false,paused=false,over=false,started=false;
let lastFrame=0,acc=0,stepMs=speeds.normal,moveProgress=0,previousSnake=[],toastUntil=0,foodPulse=0,countdown=0,countdownAt=0;
let raf=0,deathAnimAt=0,deathOverlayShown=false;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=n=>Math.floor(Math.random()*n);
function record(){try{return Number(localStorage.getItem(bestKey(difficulty)))||0}catch(e){return 0}}
function setRecord(){try{localStorage.setItem(bestKey(difficulty),String(best))}catch(e){}}
function updateMetrics(){
 $('score').textContent=score;$('best').textContent=best;$('length').textContent=snake.length;
 $('homeRecord').textContent='PERSÖNLICHER REKORD · '+record();
}
function showToast(t){}
function setView(which){$('home').classList.toggle('active',which==='home');$('game').classList.toggle('active',which==='game')}
function randomFood(){
 const free=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!snake.some(s=>s.x===x&&s.y===y))free.push({x,y,type:"normal"});if(!free.length)return null;let p=free[rand(free.length)];
 if(score>0&&score%7===0&&Math.random()<.58)p.type='gold';
 else if(score>0&&score%5===0&&Math.random()<.4)p.type='frost';
 if(p.type!=='normal')p.expiresAt=Date.now()+7000;
 return p;
}
function reset(){
 snake=[{x:8,y:11},{x:7,y:11},{x:6,y:11}];previousSnake=snake.map(s=>({...s}));
 direction={x:1,y:0};queued={x:1,y:0};score=0;food=randomFood();particles=[];
 running=false;paused=false;over=false;started=false;countdown=0;acc=0;moveProgress=0;stepMs=speeds[difficulty];deathAnimAt=0;deathOverlayShown=false;$('boardShell').classList.remove('death-shake');
 best=record();updateMetrics();$('pauseBtn').textContent='Ⅱ';hideOverlay();draw(0);save();
}
function save(){
 if(!started||over)return;
 try{localStorage.setItem(SAVE,JSON.stringify({snake,food,score,difficulty,wallMode,direction,queued,at:Date.now()}))}catch(e){}
}
function readSave(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(!s||!Array.isArray(s.snake)||!s.food)return null;if(Date.now()-s.at>7*86400000)return null;return s}catch(e){return null}}
function homePreview(saved){const old={snake,food,previousSnake,direction,score,wallMode};snake=saved?saved.snake:[{x:15,y:6},{x:14,y:6},{x:13,y:6},{x:12,y:6},{x:12,y:7},{x:12,y:8},{x:12,y:9},{x:11,y:9},{x:10,y:9},{x:9,y:9},{x:8,y:9},{x:7,y:9},{x:7,y:10},{x:7,y:11},{x:7,y:12},{x:7,y:13},{x:7,y:14},{x:8,y:14},{x:9,y:14},{x:10,y:14},{x:11,y:14},{x:12,y:14},{x:13,y:14}];previousSnake=snake.map(p=>({...p}));food=saved?saved.food:{x:17,y:6,type:'normal'};direction=saved?saved.direction:{x:1,y:0};score=saved?saved.score:0;wallMode=saved?saved.wallMode:'classic';ctx.setTransform(1,0,0,1,0,0);drawBoard();drawFruit(performance.now());drawSnake(1,performance.now());$('homeScene').getContext('2d').drawImage(canvas,0,0);({snake,food,previousSnake,direction,score,wallMode}=old)}
function refreshResume(){const s=readSave();homePreview(s);$('resume').classList.toggle('visible',!!s);$('homeRecord').textContent='PERSÖNLICHER REKORD · '+record()}
function spawnParticles(x,y,color,count=15){
 for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=35+Math.random()*125;particles.push({x:(x+.5)*CELL,y:(y+.5)*CELL,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.55+Math.random()*.55,max:.55+Math.random()*.55,r:1.5+Math.random()*3,color})}
}
function move(){
 direction=queued;
 const h={x:snake[0].x+direction.x,y:snake[0].y+direction.y};
 if(wallMode==='wormhole'){h.x=(h.x+N)%N;h.y=(h.y+N)%N}
 else if(h.x<0||h.y<0||h.x>=N||h.y>=N){finish();return}
 const grows=h.x===food.x&&h.y===food.y;
 const body=grows?snake:snake.slice(0,-1);
 if(body.some(s=>s.x===h.x&&s.y===h.y)){finish();return}
 previousSnake=snake.map(s=>({...s}));snake.unshift(h);
 if(grows){
  const eaten={...food};score+=eaten.type==='gold'?3:eaten.type==='frost'?2:1;
  if(score>best){best=score;setRecord()}
  spawnParticles(eaten.x,eaten.y,eaten.type==='gold'?'#f7d77c':eaten.type==='frost'?'#9eeaff':'#c8ed91',eaten.type==='gold'?26:18);
  food=randomFood();if(!food){finish();return}foodPulse=0;stepMs=Math.max(66,speeds[difficulty]-Math.floor(score/5)*3);
  save();
 }else snake.pop();
 updateMetrics();
}
function finish(){
 if(over)return;
 running=false;paused=false;over=true;started=false;deathAnimAt=performance.now();deathOverlayShown=false;
 try{localStorage.removeItem(SAVE)}catch(e){}
 $('pauseBtn').textContent='Ⅱ';
 spawnParticles(snake[0].x,snake[0].y,'#e58e78',10);
 $('boardShell').classList.remove('death-shake');void $('boardShell').offsetWidth;$('boardShell').classList.add('death-shake');
}
function begin(){
 if(over){reset()}
 started=true;running=false;paused=false;over=false;acc=0;countdown=3;countdownAt=performance.now()+650;lastFrame=performance.now();$('pauseBtn').textContent='Ⅱ';hideOverlay();save();
}
function pause(){
 if(!started||over)return;countdown=0;
 running=false;paused=true;showOverlay('pause');save();
}
function resume(){if(!started)return;running=true;paused=false;lastFrame=performance.now();hideOverlay()}
function showOverlay(type){
 const overNow=type==='over';
 $('overlay').hidden=false;
 $('dialogMark').textContent=overNow?'✦':'Ⅱ';
 $('overlay').classList.toggle('death-overlay',overNow);
 $('dialogTitle').textContent=overNow?'Game Over':'Pause';
 $('dialogText').textContent=overNow?'Ein guter Lauf. Der nächste Rekord wartet schon.':'Kurz durchatmen. Deine Runde ist sicher pausiert.';
 $('dialogScore').hidden=!overNow;$('finalScore').textContent=score;
 $('dialogPrimary').textContent=overNow?'NOCH EINMAL SPIELEN':'WEITERSPIELEN';
 $('dialogSecondary').textContent=overNow?'ZUM HAUPTMENÜ':'NEU STARTEN';
 $('dialogTertiary').hidden=overNow;
 $('dialogPrimary').onclick=()=>{if(overNow){reset();begin()}else resume()};
 $('dialogSecondary').onclick=()=>{if(overNow){hideOverlay();running=false;paused=false;started=false;setView('home');refreshResume()}else{reset();begin()}};
 $('dialogTertiary').onclick=()=>{hideOverlay();running=false;paused=false;started=false;countdown=0;setView('home');refreshResume()};
}
function hideOverlay(){$('overlay').hidden=true}
function turn(d){
 if(!$('game').classList.contains('active')||paused||over)return;if(!d||d.x===-direction.x&&d.y===-direction.y)return;
 if(d.x===-queued.x&&d.y===-queued.y)return;
 queued=d;
 if(!started&&!over)begin();
}
const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
function roundedRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function drawBoard(){
 const g=ctx.createLinearGradient(0,0,SIZE,SIZE);g.addColorStop(0,'#183b27');g.addColorStop(.55,'#112d1d');g.addColorStop(1,'#0c2418');ctx.fillStyle=g;ctx.fillRect(0,0,SIZE,SIZE);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  if((x+y)%2===0){ctx.fillStyle='#ffffff04';ctx.fillRect(x*CELL,y*CELL,CELL,CELL)}
  ctx.strokeStyle='#c2e0a00b';ctx.lineWidth=1;ctx.strokeRect(x*CELL+.5,y*CELL+.5,CELL,CELL);
 }
 const v=ctx.createRadialGradient(SIZE*.5,SIZE*.45,SIZE*.12,SIZE*.5,SIZE*.5,SIZE*.72);v.addColorStop(0,'#0000');v.addColorStop(1,'#020b06a8');ctx.fillStyle=v;ctx.fillRect(0,0,SIZE,SIZE);
}
function smoothPoints(t){
 const pts=[];
 for(let i=0;i<snake.length;i++){
  const cur=snake[i],prev=previousSnake[i]||cur;
  let x=cur.x,y=cur.y;
  if(previousSnake[i]){let dx=cur.x-prev.x,dy=cur.y-prev.y;if(wallMode==='wormhole'){if(dx>N/2)dx-=N;if(dx< -N/2)dx+=N;if(dy>N/2)dy-=N;if(dy< -N/2)dy+=N}x=prev.x+dx*t;y=prev.y+dy*t}
  pts.push({x:(x+.5)*CELL,y:(y+.5)*CELL});
 }
 return pts;
}
function drawSnake(t,now){
 const pts=smoothPoints(t);if(!pts.length)return;
 const head=pts[0],palettes=[['#e3f7b2','#a8df7b','#5da85c','#27633e'],['#d8f6ff','#8bd7e8','#4698aa','#24536b'],['#fff0bd','#e8bd68','#bd8244','#71452c'],['#f0dcff','#c29be7','#8064bb','#46346f']];
 const palette=palettes[Math.floor(score/5)%palettes.length];
 // A wormhole is a discontinuity, not a physical bridge: split the ribbon at each edge crossing.
 const segments=[];let seg=[];
 for(let i=0;i<pts.length;i++){
  const p=pts[i],prev=pts[i-1];
  if(prev&&(Math.abs(p.x-prev.x)>CELL*1.5||Math.abs(p.y-prev.y)>CELL*1.5)){if(seg.length)segments.push(seg);seg=[]}
  seg.push(p);
 }
 if(seg.length)segments.push(seg);
 function trace(offsetX,offsetY){
  const paths=[];
  for(const s of segments){if(!s.length)continue;const path=new Path2D();path.moveTo(s[0].x+offsetX,s[0].y+offsetY);for(let i=1;i<s.length;i++)path.lineTo(s[i].x+offsetX,s[i].y+offsetY);paths.push(path)}
  return paths;
 }
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const offsets=[[0,0]];
 // Duplicate only edge-adjacent pieces so the snake visibly exits one side and re-enters the other.
 for(const s of segments){const first=s[0],last=s[s.length-1];for(const p of [first,last]){
  if(p.x<CELL*1.2)offsets.push([SIZE,0]);if(p.x>SIZE-CELL*1.2)offsets.push([-SIZE,0]);
  if(p.y<CELL*1.2)offsets.push([0,SIZE]);if(p.y>SIZE-CELL*1.2)offsets.push([0,-SIZE]);
 }}
 const unique=[...new Map(offsets.map(o=>[o.join(','),o])).values()];
 for(const [ox,oy] of unique){for(const path of trace(ox,oy)){ctx.save();ctx.translate(2,5);ctx.strokeStyle='#020b07aa';ctx.lineWidth=22;ctx.shadowColor='#000b';ctx.shadowBlur=15;ctx.stroke(path);ctx.restore()}}
 const bodyGrad=ctx.createLinearGradient(head.x-8,head.y-12,head.x+10,head.y+22);bodyGrad.addColorStop(0,palette[0]);bodyGrad.addColorStop(.23,palette[1]);bodyGrad.addColorStop(.62,palette[2]);bodyGrad.addColorStop(1,palette[3]);
 for(const [ox,oy] of unique){for(const path of trace(ox,oy)){ctx.strokeStyle=bodyGrad;ctx.lineWidth=20;ctx.shadowColor='#9edb704d';ctx.shadowBlur=13;ctx.stroke(path);ctx.shadowBlur=0}}
 // Individually sculpted, glossy scale segments retain their 3D appearance.
 for(let i=pts.length-1;i>=1;i--){const p=pts[i],r=9.3*(1-i/(pts.length+5)*.24);const g=ctx.createRadialGradient(p.x-3,p.y-4,1,p.x,p.y,r+2);g.addColorStop(0,palette[0]);g.addColorStop(.35,palette[1]);g.addColorStop(.82,palette[2]);g.addColorStop(1,palette[3]);ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=g;ctx.shadowColor='#020d07aa';ctx.shadowBlur=4;ctx.shadowOffsetY=3;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.strokeStyle='#d6f1a344';ctx.lineWidth=1;ctx.stroke();ctx.beginPath();ctx.arc(p.x-2.8,p.y-3.5,2.1,Math.PI,Math.PI*1.8);ctx.strokeStyle='#f0ffd177';ctx.lineWidth=1.5;ctx.stroke()}
 const deathProgress=deathAnimAt?clamp((now-deathAnimAt)/920,0,1):0;
 const deathEase=deathProgress*deathProgress*(3-2*deathProgress);
 const angle=Math.atan2(direction.y,direction.x)+(deathAnimAt?Math.PI*deathEase:0),pulse=reduceMotion?0:Math.sin(now/180)*.6;
 ctx.save();ctx.translate(head.x,head.y);ctx.rotate(angle);
 const hg=ctx.createLinearGradient(-7,-11,9,12);hg.addColorStop(0,palette[0]);hg.addColorStop(.32,palette[1]);hg.addColorStop(.75,palette[2]);hg.addColorStop(1,palette[3]);
 ctx.beginPath();ctx.ellipse(0,0,13.4+pulse,11.3+pulse*.5,0,0,Math.PI*2);ctx.fillStyle=hg;ctx.shadowColor='#9cdb6a88';ctx.shadowBlur=13;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#e2f8b088';ctx.lineWidth=1.2;ctx.stroke();
 ctx.beginPath();ctx.ellipse(2,-6,7,2.1,-.12,0,Math.PI*2);ctx.fillStyle='#f5ffd5aa';ctx.fill();
 for(const ey of [-5.2,5.2]){ctx.beginPath();ctx.ellipse(4.5,ey,2.2,3.2,0,0,Math.PI*2);ctx.fillStyle='#17321e';ctx.fill();ctx.beginPath();ctx.arc(5.1,ey-1,.8,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill()}
 ctx.beginPath();ctx.arc(10,0,1.1,0,Math.PI*2);ctx.fillStyle='#315c31';ctx.fill();
 if(deathAnimAt&&deathProgress>.24){const bite=clamp((deathProgress-.24)/.42,0,1);ctx.globalAlpha=bite;ctx.strokeStyle='#ffb3a0';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(8,3);ctx.quadraticCurveTo(16,8,11,13);ctx.stroke();ctx.fillStyle='#f17b70';ctx.beginPath();ctx.arc(11,13,1.8,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
 ctx.restore();ctx.restore();
}
function drawFruit(now){
 if(!food)return;
 const x=(food.x+.5)*CELL,y=(food.y+.5)*CELL;
 const pulse=reduceMotion?1:1+Math.sin(now/190)*.055;
 ctx.save();ctx.translate(x,y);ctx.scale(pulse,pulse);
 const gold=food.type==='gold',frost=food.type==='frost';
 const color=gold?'#ffd56e':frost?'#9eeaff':'#f18b72';
 ctx.beginPath();ctx.ellipse(0,8,13,5,0,0,Math.PI*2);ctx.fillStyle='#020b0788';ctx.filter='blur(3px)';ctx.fill();ctx.filter='none';
 const glow=ctx.createRadialGradient(0,0,2,0,0,25);glow.addColorStop(0,color+'99');glow.addColorStop(1,color+'00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,25,0,Math.PI*2);ctx.fill();
 ctx.beginPath();ctx.moveTo(0,-8);ctx.bezierCurveTo(-15,-18,-17,1,-7,9);ctx.bezierCurveTo(0,15,14,9,12,-2);ctx.bezierCurveTo(10,-14,3,-15,0,-8);ctx.closePath();
 const fg=ctx.createRadialGradient(-5,-9,1,3,2,18);fg.addColorStop(0,'#fff6d8');fg.addColorStop(.28,color);fg.addColorStop(1,gold?'#a56b26':frost?'#397d9c':'#a6383c');ctx.fillStyle=fg;ctx.shadowColor=color;ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fff4d288';ctx.lineWidth=1.1;ctx.stroke();
 ctx.beginPath();ctx.moveTo(0,-8);ctx.quadraticCurveTo(-1,-16,5,-18);ctx.strokeStyle='#9bbd69';ctx.lineWidth=3;ctx.lineCap='round';ctx.stroke();
 ctx.beginPath();ctx.ellipse(7,-15,5,2.8,-.4,0,Math.PI*2);ctx.fillStyle='#a7d47c';ctx.fill();
 ctx.beginPath();ctx.ellipse(-5,-3,3,6,-.4,0,Math.PI*2);ctx.fillStyle='#fff8e4aa';ctx.fill();
 ctx.restore();
}
function drawParticles(dt){
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.08,dt);p.vy*=Math.pow(.08,dt);p.vy+=25*dt;ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=9;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.45+.55*p.life/p.max),0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
 ctx.globalAlpha=1;
}
function draw(dt=0,now=performance.now()){
 ctx.setTransform(canvas.width/SIZE,0,0,canvas.height/SIZE,0,0);
 drawBoard();drawFruit(now);drawSnake(moveProgress,now);drawParticles(dt);
 if(deathAnimAt){const p=clamp((now-deathAnimAt)/1350,0,1);const vg=ctx.createRadialGradient(SIZE/2,SIZE/2,SIZE*.16,SIZE/2,SIZE/2,SIZE*.76);vg.addColorStop(0,'#1b080600');vg.addColorStop(1,`rgba(76,14,16,${.48*p})`);ctx.fillStyle=vg;ctx.fillRect(0,0,SIZE,SIZE)}
 if(!started&&!over){ctx.fillStyle='#e8f2d4';ctx.font='800 12px system-ui';ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fillText('BEREIT?',SIZE/2,SIZE-22);ctx.shadowBlur=0}
 if(countdown>0){ctx.fillStyle='#07130dcc';ctx.fillRect(0,0,SIZE,SIZE);ctx.fillStyle='#eff8d9';ctx.font='900 100px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#9bdb6b';ctx.shadowBlur=25;ctx.fillText(String(countdown),SIZE/2,SIZE/2);ctx.shadowBlur=0;ctx.textBaseline='alphabetic'}
}
let lastSave=0;
function frame(now){
 const dt=Math.min(.05,(now-(lastFrame||now))/1000);lastFrame=now;
 if(!paused&&countdown>0&&now>=countdownAt){countdown--;countdownAt=now+650;if(countdown===0){running=true;lastFrame=now}}
 if(food&&food.type!=='normal'&&food.expiresAt&&Date.now()>=food.expiresAt){food.type='normal';food.expiresAt=0}
 if(running){
  acc+=dt*1000;
  if(acc>=stepMs){acc-=stepMs;move();if(!running){draw(dt,now);raf=requestAnimationFrame(frame);return}}
  moveProgress=clamp(acc/stepMs,0,1);
 }
 if(now-lastSave>1800){if(started)save();lastSave=now}

 draw(dt,now);
 if(over&&deathAnimAt&&!deathOverlayShown&&now-deathAnimAt>=1350){deathOverlayShown=true;$('boardShell').classList.remove('death-shake');showOverlay('over')}
 raf=requestAnimationFrame(frame);
}
function startNew(){
 difficulty=$('difficulty').value;wallMode=$('wallMode').value;best=record();$('modeLabel').textContent=names[difficulty]+' · '+(wallMode==='classic'?'KLASSISCH':'WURMLOCH');
 reset();setView('game');begin();
}
function loadSaved(){
 const s=readSave();if(!s)return;
 difficulty=s.difficulty||'normal';wallMode=s.wallMode||'classic';$('difficulty').value=difficulty;$('wallMode').value=wallMode;
 snake=s.snake;food=s.food;score=Number(s.score)||0;best=record();direction=s.direction||{x:1,y:0};queued=s.queued||direction;
 previousSnake=snake.map(p=>({...p}));running=true;paused=false;over=false;started=true;countdown=0;acc=0;moveProgress=0;stepMs=Math.max(66,speeds[difficulty]-Math.floor(score/5)*3);lastFrame=performance.now();
 $('pauseBtn').textContent='Ⅱ';$('modeLabel').textContent=names[difficulty]+' · '+(wallMode==='classic'?'KLASSISCH':'WURMLOCH');updateMetrics();hideOverlay();setView('game');draw(0);save();
}
function openUtility(type){
 const title=$('utilityTitle'),content=$('utilityContent');let html='';
 if(type==='stats'){
  title.textContent='Deine Statistik';
  const scores=['easy','normal','hard'].map(k=>{let value=0;try{value=Number(localStorage.getItem(bestKey(k)))||0}catch(e){}return {name:names[k],value}});
  html='<div class="utility-list">'+scores.map(s=>'<div class="utility-row"><span>'+s.name+'</span><strong>'+s.value+'</strong></div>').join('')+'</div><p>Deine persönlichen Rekorde werden lokal auf diesem Gerät gespeichert.</p>';
 }else if(type==='settings'){
  title.textContent='Einstellungen';
  html='<p>Steuerung: Wische direkt über das Spielfeld in die gewünschte Richtung. </p><p>Spielstände und Rekorde werden lokal auf deinem Gerät gespeichert. Bei reduzierter Bewegung respektiert das Spiel die iOS-Systemeinstellung.</p>';
 }else{
  title.textContent='Spielinfo';
  html='<p>Iss Früchte, wachse und sammle Punkte. Goldene Früchte bringen 3 Punkte, Frostfrüchte 2 Punkte und normale Früchte 1 Punkt.</p><p>Im klassischen Modus beenden die Wände den Lauf. Im Wurmloch-Modus kommst du auf der gegenüberliegenden Seite wieder heraus.</p><p>Steuere mit Wischbewegungen. Über das Pausenmenü kannst du fortsetzen, neu starten oder ins Hauptmenü wechseln.</p>';
 }
 content.innerHTML=html;$('utilityOverlay').hidden=false;
}
$('statsBtn').addEventListener('click',()=>openUtility('stats'));

$('settingsBtn').addEventListener('click',()=>openUtility('settings'));
$('infoBtn').addEventListener('click',()=>openUtility('info'));
$('utilityClose').addEventListener('click',()=>$('utilityOverlay').hidden=true);
$('utilityOverlay').addEventListener('click',e=>{if(e.target===$('utilityOverlay'))$('utilityOverlay').hidden=true});

$('launch').addEventListener('click',startNew);
$('resume').addEventListener('click',loadSaved);
$('pauseBtn').addEventListener('click',()=>{if(running||countdown)pause();else if(paused)resume()});
$('menuBtn').addEventListener('click',()=>{if(started)save();running=false;paused=false;started=false;countdown=0;setView('home');refreshResume()});
$('dialogPrimary').addEventListener('click',()=>{});
document.addEventListener('keydown',e=>{
 const map={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
 if(map[e.key]){e.preventDefault();turn(dirs[map[e.key]])}
 else if(e.key===' '){e.preventDefault();if(running||countdown)pause();else if(paused)resume()}
 else if(e.key==='Escape'&&running)pause();
 else if(e.key==='Escape'&&!$('utilityOverlay').hidden)$('utilityOverlay').hidden=true;
});
let touchStart=null;
canvas.addEventListener('pointerdown',e=>{e.preventDefault();touchStart={x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId)}catch(e){}});
canvas.addEventListener('pointerup',e=>{if(!touchStart)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>16)turn(Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)});touchStart=null});
canvas.addEventListener('pointercancel',()=>{touchStart=null});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});document.addEventListener('gestureend',e=>e.preventDefault(),{passive:false});document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||countdown))pause();if(document.hidden)save()});
window.addEventListener('pagehide',save);
best=record();reset();refreshResume();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
})();
