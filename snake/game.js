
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
let raf=0,deathAnimAt=0,deathOverlayShown=false,deathPoint=null,foodImpact=null,headAngle=0,headTime=0;
let slitherSteps=0;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=n=>Math.floor(Math.random()*n);
function record(){try{return Number(localStorage.getItem(bestKey(difficulty)))||0}catch(e){return 0}}
function setRecord(){try{localStorage.setItem(bestKey(difficulty),String(best))}catch(e){}}
function updateMetrics(){const speed=$('runSpeed'),fruitLabel=$('fruitLabel');if(speed)speed.textContent=(speeds[difficulty]/stepMs).toFixed(1)+'×';if(fruitLabel)fruitLabel.textContent=food?.type==='gold'?'Gold':food?.type==='frost'?'Frost':'Normal';
 $('score').textContent=score;$('best').textContent=best;$('length').textContent=snake.length;
 $('homeRecord').textContent='PERSÖNLICHER REKORD · '+record();const rec=$('recordProgress');if(rec)rec.style.width=(best?Math.min(100,score/best*100):0)+'%';const fruitIcon=$('fruitIcon');if(fruitIcon)fruitIcon.dataset.fruit=food?.type||'normal';const tickCount=Math.min(4,Math.max(1,Math.ceil((speeds[difficulty]/stepMs-1)*4)+1));document.querySelectorAll('.speed-ticks i').forEach((el,i)=>el.classList.toggle('lit',i<tickCount));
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
 slitherSteps=0;snake=[{x:8,y:11},{x:7,y:11},{x:6,y:11}];previousSnake=snake.map(s=>({...s}));
 direction={x:1,y:0};queued={x:1,y:0};score=0;food=randomFood();particles=[];
 running=false;paused=false;over=false;started=false;countdown=0;acc=0;moveProgress=0;stepMs=speeds[difficulty];deathAnimAt=0;deathOverlayShown=false;deathPoint=null;foodImpact=null;headAngle=0;headTime=0;$('boardShell').classList.remove('death-shake');
 best=record();updateMetrics();$('pauseBtn').textContent='Ⅱ';hideOverlay();draw(0);save();
}
function save(){
 if(!started||over)return;
 try{localStorage.setItem(SAVE,JSON.stringify({snake,food,score,difficulty,wallMode,direction,queued,at:Date.now()}))}catch(e){}
}
function readSave(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(!s||!Array.isArray(s.snake)||!s.food)return null;if(Date.now()-s.at>7*86400000)return null;return s}catch(e){return null}}
let previewAt=0,previewSaved=null;const demoPath=[];function addDemo(x,y){demoPath.push({x,y})}for(let x=5;x<17;x++)addDemo(x,5);for(let y=6;y<16;y++)addDemo(16,y);for(let x=15;x>4;x--)addDemo(x,15);for(let y=14;y>5;y--)addDemo(5,y);
function homePreview(saved){const old={snake,food,previousSnake,direction,score,wallMode,deathAnimAt,headAngle,headTime,slitherSteps};deathAnimAt=0;let t=1;const now=performance.now();if(saved){snake=saved.snake;previousSnake=snake.map(p=>({...p}));food=saved.food;direction=saved.direction;score=saved.score;wallMode=saved.wallMode}else{const n=demoPath.length,frame=reduceMotion?15:Math.floor(now/235)+15;const path=(k)=>demoPath[(k%n+n)%n];snake=Array.from({length:18},(_,i)=>({...path(frame-i)}));previousSnake=Array.from({length:18},(_,i)=>({...path(frame-i-1)}));t=reduceMotion?1:(now%235)/235;direction={x:snake[0].x-previousSnake[0].x,y:snake[0].y-previousSnake[0].y};food={x:10,y:11,type:'normal'};score=0;wallMode='classic'}slitherSteps=saved?0:Math.floor(now/235);headAngle=Math.atan2(direction.y,direction.x);headTime=now;ctx.setTransform(1,0,0,1,0,0);drawBoard();drawFruit(now);drawGameSnake(t,now);$('homeScene').getContext('2d').drawImage(canvas,0,0);({snake,food,previousSnake,direction,score,wallMode,deathAnimAt,headAngle,headTime,slitherSteps}=old)}
function refreshResume(){const s=readSave();previewSaved=s;homePreview(s);$('resume').classList.toggle('visible',!!s);$('homeRecord').textContent='PERSÖNLICHER REKORD · '+record()}
function spawnParticles(x,y,color,count=15){
 for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=35+Math.random()*125;particles.push({x:(x+.5)*CELL,y:(y+.5)*CELL,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.55+Math.random()*.55,max:.55+Math.random()*.55,r:1.5+Math.random()*3,color})}
}
function move(){
 direction=queued;
 const h={x:snake[0].x+direction.x,y:snake[0].y+direction.y};
 if(wallMode==='wormhole'){h.x=(h.x+N)%N;h.y=(h.y+N)%N}
 else if(h.x<0||h.y<0||h.x>=N||h.y>=N){deathPoint={x:clamp((h.x+.5)*CELL,0,SIZE),y:clamp((h.y+.5)*CELL,0,SIZE)};finish();return}
 const grows=h.x===food.x&&h.y===food.y;
 const body=grows?snake:snake.slice(0,-1);
 if(body.some(s=>s.x===h.x&&s.y===h.y)){deathPoint={x:(h.x+.5)*CELL,y:(h.y+.5)*CELL};finish();return}
 previousSnake=snake.map(s=>({...s}));snake.unshift(h);slitherSteps++;
 if(grows){
  const eaten={...food};foodImpact={x:(food.x+.5)*CELL,y:(food.y+.5)*CELL,at:performance.now(),type:food.type};const scoreEl=$('score');scoreEl.classList.remove('score-pulse');void scoreEl.offsetWidth;scoreEl.classList.add('score-pulse');score+=eaten.type==='gold'?3:eaten.type==='frost'?2:1;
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
const terrains={};const terrainPhoto=new Image();let terrainReady=false;terrainPhoto.onload=()=>{terrainReady=true;Object.keys(terrains).forEach(k=>delete terrains[k]);document.documentElement.style.setProperty('--terrain-bg','url('+window.SNAKE_TERRAIN+')');};if(window.SNAKE_TERRAIN)terrainPhoto.src=window.SNAKE_TERRAIN;
function buildTerrain(mode){const c=document.createElement('canvas');c.width=c.height=SIZE;const g=c.getContext('2d');if(terrainReady){g.drawImage(terrainPhoto,0,0,SIZE,SIZE);const shade=g.createRadialGradient(330,260,90,330,330,470);shade.addColorStop(0,'#051d1114');shade.addColorStop(1,'#05110978');g.fillStyle=shade;g.fillRect(0,0,SIZE,SIZE);g.strokeStyle='#d5e5bb27';g.lineWidth=.85;for(let i=1;i<N;i++){g.beginPath();g.moveTo(i*CELL,0);g.lineTo(i*CELL,SIZE);g.moveTo(0,i*CELL);g.lineTo(SIZE,i*CELL);g.stroke()}if(mode==='wormhole'){g.strokeStyle='#8cffcbcc';g.lineWidth=2;g.setLineDash([6,10]);g.strokeRect(4,4,SIZE-8,SIZE-8)}else{g.strokeStyle='#bbc69b55';g.strokeRect(3,3,SIZE-6,SIZE-6)}return c;}const seed=(x,y,n=0)=>{const a=Math.sin(x*127.1+y*311.7+n*41.7)*43758.5453;return a-Math.floor(a)};const bg=g.createRadialGradient(170,110,30,330,330,490);bg.addColorStop(0,'#527354');bg.addColorStop(.4,'#314e38');bg.addColorStop(1,'#0c2019');g.fillStyle=bg;g.fillRect(0,0,SIZE,SIZE);
 // Subtle flagstone path: the tiny, irregular details are painted behind the logical tile grid.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=seed(x,y),px=x*CELL,py=y*CELL;g.fillStyle=q>.65?'#d8e9b90a':'#05180c12';g.fillRect(px,py,CELL,CELL);if(q>.75){g.strokeStyle='#02190820';g.lineWidth=.9;g.beginPath();g.moveTo(px+2,py+23);g.lineTo(px+8,py+16);g.lineTo(px+16,py+19);g.lineTo(px+25,py+7);g.stroke()}}
 for(let i=0;i<8000;i++){const x=seed(i,12)*SIZE,y=seed(i,24)*SIZE;g.fillStyle=i%3?'#07140b1a':'#d7e8a61b';g.fillRect(x,y,1+seed(i,31)*3,.6+seed(i,51)*1.5)}
 for(let i=0;i<48;i++){const x=seed(i,65)*SIZE,y=seed(i,77)*SIZE,r=3+seed(i,83)*9;g.fillStyle='#06181135';g.beginPath();g.ellipse(x+1,y+2,r,r*.44,seed(i,2)*Math.PI,0,Math.PI*2);g.fill();g.fillStyle='#88a1712d';g.beginPath();g.ellipse(x,y,r*.8,r*.34,seed(i,2)*Math.PI,0,Math.PI*2);g.fill()}
 function leaf(x,y,angle,len,w,idx){g.save();g.translate(x,y);g.rotate(angle);g.beginPath();g.moveTo(1,1);g.quadraticCurveTo(len*.34,-w,len,0);g.quadraticCurveTo(len*.42,w,1,1);g.closePath();g.fillStyle='#03130aa0';g.shadowColor='#020b05';g.shadowBlur=6;g.shadowOffsetY=3;g.fill();g.shadowBlur=0;g.shadowOffsetY=0;const gr=g.createLinearGradient(0,-w,0,w);gr.addColorStop(0,['#417b4b','#486f38','#77a253'][idx%3]);gr.addColorStop(.4,['#709c51','#8eaa56','#9eb86a'][idx%3]);gr.addColorStop(.55,'#335d36');gr.addColorStop(1,'#102d20');g.fillStyle=gr;g.fill();g.strokeStyle='#b8cf7c33';g.lineWidth=.7;g.stroke();g.strokeStyle='#c2d58c60';g.beginPath();g.moveTo(2,0);g.lineTo(len-3,0);g.stroke();for(let i=1;i<5;i++){let p=i/5*len;g.strokeStyle='#b6ca803a';g.beginPath();g.moveTo(p,0);g.lineTo(p+len*.12,-w*(1-i/6)*.58);g.moveTo(p,0);g.lineTo(p+len*.12,w*(1-i/6)*.58);g.stroke()}g.restore()}
 function fern(x,y,ang,len,idx){g.save();g.translate(x,y);g.rotate(ang);g.strokeStyle='#6d9a57';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.4,-9,len,0);g.stroke();for(let i=0;i<9;i++){let f=i/9,pos=f*len,L=(1-f)*len*.37+3;for(const sign of [-1,1])leaf(pos,Math.sin(f*Math.PI)*-5,sign*(1.1-.55*f),L,L*.25,idx+i)}g.restore()}
 function rock(x,y,r,idx){g.save();g.translate(x,y);const shape=new Path2D();shape.moveTo(-r*.76,r*.25);shape.lineTo(-r*.88,-r*.15);shape.lineTo(-r*.4,-r*.67);shape.lineTo(r*.24,-r*.8);shape.lineTo(r*.78,-r*.4);shape.lineTo(r*.9,r*.21);shape.lineTo(r*.38,r*.51);shape.lineTo(-r*.39,r*.58);shape.closePath();g.fillStyle='#06120c';g.shadowColor='#0008';g.shadowBlur=8;g.shadowOffsetY=6;g.fill(shape);g.shadowBlur=0;g.shadowOffsetY=0;const grad=g.createLinearGradient(-r,-r,r,r);grad.addColorStop(0,'#9b9f82');grad.addColorStop(.28,'#646e5e');grad.addColorStop(.52,'#465747');grad.addColorStop(1,'#202e25');g.fillStyle=grad;g.fill(shape);g.strokeStyle='#d3d5ad35';g.stroke(shape);g.fillStyle='#b2b99a2e';g.beginPath();g.moveTo(-r*.4,-r*.67);g.lineTo(r*.24,-r*.8);g.lineTo(r*.78,-r*.4);g.lineTo(r*.3,-r*.2);g.lineTo(-r*.45,-r*.3);g.closePath();g.fill();g.clip(shape);for(let n=0;n<20;n++){g.fillStyle=n%2?'#38583188':'#7f9a4e55';g.beginPath();g.arc((seed(idx,n)*2-1)*r,(seed(n,idx)*2-1)*r,1+seed(idx,n,3)*3,0,Math.PI*2);g.fill()}g.restore()}
 // Rich scene around the enclosure edges, with longer branches in corners; all scenery remains flat behind actors.
 for(let k=0;k<260;k++){const side=k%4,t=seed(k,95)*SIZE,dep=seed(k,107)*40,x=side===0?dep:side===1?SIZE-dep:t,y=side===2?dep:side===3?SIZE-dep:t;g.fillStyle=['#7b9d5055','#1634258c','#abbd6344'][k%3];g.beginPath();g.ellipse(x,y,2+seed(k,12)*8,2+seed(k,92)*5,seed(k,143)*Math.PI,0,Math.PI*2);g.fill()}
 const corners=[[9,8,.5],[SIZE-10,9,2.4],[9,SIZE-9,-.6],[SIZE-10,SIZE-9,-2.5]];
 corners.forEach(([x,y,a],i)=>{for(let k=0;k<4;k++)rock(x+Math.cos(a+.5*k)*k*11,y+Math.sin(a+.5*k)*k*12,12+seed(i,k)*13,i*7+k);for(let j=0;j<7;j++)leaf(x,y,a-1.05+j*.36,35+seed(i,j,4)*62,11+seed(i,j,8)*7,i+j);fern(x+Math.cos(a)*12,y+Math.sin(a)*12,a+.30,90,i);fern(x,y,a-.75,70,i+1)});
 for(let i=0;i<18;i++){let side=i%4,t=75+seed(i,50)*(SIZE-150),a=[0,Math.PI,Math.PI/2,-Math.PI/2][side],x=side===0?5:side===1?SIZE-5:t,y=side===2?5:side===3?SIZE-5:t;if(i%3===0)rock(x,y,13+seed(i,22)*12,i);else{for(let j=0;j<3;j++)leaf(x,y,a-.55+j*.55,22+seed(i,j)*27,6+seed(i,j,7)*5,i+j)}}
 const shade=g.createRadialGradient(SIZE/2,SIZE*.38,SIZE*.18,SIZE/2,SIZE*.5,SIZE*.78);shade.addColorStop(0,'#0000');shade.addColorStop(.72,'#07120915');shade.addColorStop(1,'#020a0788');g.fillStyle=shade;g.fillRect(0,0,SIZE,SIZE);g.strokeStyle='#e2edca14';g.lineWidth=.7;for(let i=1;i<N;i++){g.beginPath();g.moveTo(i*CELL,0);g.lineTo(i*CELL,SIZE);g.moveTo(0,i*CELL);g.lineTo(SIZE,i*CELL);g.stroke()}
 if(mode==='wormhole'){g.strokeStyle='#94e8b477';g.lineWidth=2;g.setLineDash([6,10]);g.strokeRect(4,4,SIZE-8,SIZE-8);g.setLineDash([])}else{g.strokeStyle='#bac39b40';g.lineWidth=2;g.strokeRect(3,3,SIZE-6,SIZE-6)}
 return c}
function drawBoard(){if(!terrains[wallMode])terrains[wallMode]=buildTerrain(wallMode);ctx.drawImage(terrains[wallMode],0,0)}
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
 const pts=smoothPoints(t).map(p=>({x:(p.x+SIZE)%SIZE,y:(p.y+SIZE)%SIZE}));if(!pts.length)return;
 const pal=[['#f0ffd0','#b3dc61','#4c9436','#184524'],['#dcf4ea','#79cbd5','#367a92','#153b52'],['#fff2bb','#e2b85d','#a56a37','#593a22'],['#f5dfed','#caa0d7','#8166b0','#412f63']][Math.floor(score/5)%4];
 const copies=p=>{let xs=[0],ys=[0];if(wallMode==='wormhole'){if(p.x<20)xs.push(SIZE);if(p.x>SIZE-20)xs.push(-SIZE);if(p.y<20)ys.push(SIZE);if(p.y>SIZE-20)ys.push(-SIZE)}return xs.flatMap(x=>ys.map(y=>({x:p.x+x,y:p.y+y})))};
 function capsule(p,i,pass){for(const {x,y} of copies(p)){const prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)];let dx=prev.x-next.x,dy=prev.y-next.y;if(wallMode==='wormhole'){if(dx>SIZE/2)dx-=SIZE;if(dx<-SIZE/2)dx+=SIZE;if(dy>SIZE/2)dy-=SIZE;if(dy<-SIZE/2)dy+=SIZE}const ang=Math.atan2(dy,dx),r=13.3-5.6*Math.pow(i/pts.length,2.1);ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.beginPath();ctx.ellipse(0,pass?0:4,17.2,r,0,0,Math.PI*2);if(!pass){ctx.fillStyle='#001006a6';ctx.shadowColor='#030c05';ctx.shadowBlur=6;ctx.fill();ctx.restore();continue}const g=ctx.createLinearGradient(0,-r,0,r);g.addColorStop(0,pal[3]);g.addColorStop(.21,pal[1]);g.addColorStop(.42,pal[0]);g.addColorStop(.65,pal[2]);g.addColorStop(1,pal[3]);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#a9d88750';ctx.lineWidth=.65;ctx.stroke();ctx.clip();ctx.strokeStyle='#163a1c66';ctx.lineWidth=.8;for(let u=-22;u<18;u+=7){ctx.beginPath();ctx.moveTo(u,-r);ctx.quadraticCurveTo(u+7,0,u,r);ctx.stroke();for(const v of [-r*.55,r*.55]){ctx.beginPath();ctx.moveTo(u+1,v);ctx.lineTo(u+5,v-2);ctx.stroke()}}ctx.fillStyle='#f0ffd048';ctx.beginPath();ctx.ellipse(0,-r*.36,8,1.3,0,0,Math.PI*2);ctx.fill();ctx.restore()}}
 for(let i=pts.length-1;i>=1;i--)capsule(pts[i],i,false);for(let i=pts.length-1;i>=1;i--)capsule(pts[i],i,true);
 const h=pts[0],death=deathAnimAt?clamp((now-deathAnimAt)/920,0,1):0,targetAngle=Math.atan2(direction.y,direction.x);const da=Math.atan2(Math.sin(targetAngle-headAngle),Math.cos(targetAngle-headAngle));headAngle+=da*(reduceMotion?1:1-Math.exp(-Math.max(0,Math.min(70,now-headTime))/45));headTime=now;const angle=headAngle+Math.PI*death;
 for(const {x,y} of copies(h)){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.ellipse(1,4,16,12,0,0,Math.PI*2);ctx.fillStyle='#001008aa';ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fill();ctx.shadowBlur=0;ctx.beginPath();ctx.moveTo(-14,-8);ctx.bezierCurveTo(-9,-16,11,-14,17,-6);ctx.bezierCurveTo(22,0,16,10,7,12);ctx.bezierCurveTo(-4,15,-14,10,-16,3);ctx.closePath();const hg=ctx.createLinearGradient(0,-14,0,13);hg.addColorStop(0,pal[1]);hg.addColorStop(.3,pal[0]);hg.addColorStop(.55,pal[2]);hg.addColorStop(1,pal[3]);ctx.fillStyle=hg;ctx.fill();ctx.fillStyle="#ffffff55";ctx.beginPath();ctx.ellipse(0,-8,7.5,2.1,-.15,0,Math.PI*2);ctx.fill();ctx.strokeStyle=pal[0]+'99';ctx.stroke();ctx.strokeStyle='#274b2acc';ctx.beginPath();ctx.moveTo(-9,-4);ctx.quadraticCurveTo(0,-8,12,-4);ctx.moveTo(-9,4);ctx.quadraticCurveTo(0,8,12,4);ctx.stroke();for(const ey of [-6.6,6.6]){ctx.beginPath();ctx.ellipse(7,ey,4,3.8,0,0,Math.PI*2);ctx.fillStyle='#e7c566';ctx.fill();ctx.beginPath();ctx.ellipse(8,ey,1.15,3.1,0,0,Math.PI*2);ctx.fillStyle='#101a10';ctx.fill();ctx.fillStyle='#fff4c9';ctx.beginPath();ctx.arc(7,ey-1,.8,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#284329';for(const ey of [-2,2]){ctx.beginPath();ctx.arc(15,ey,1,0,Math.PI*2);ctx.fill()}if(!death&&!reduceMotion&&now%2300<330){const n=Math.sin(now%2300/330*Math.PI)*8;ctx.strokeStyle='#d56a83';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(16+n,0);ctx.lineTo(19+n,-2);ctx.moveTo(16+n,0);ctx.lineTo(19+n,2);ctx.stroke()}ctx.restore()}
}
/* Gameplay-only articulated slither. The existing animated home uses drawSnake unchanged.
 * The path interpolates real collision cells but never feeds back into the rules. */
function slitherCurve(t,now){
 const raw=smoothPoints(t);if(!raw.length)return [];
 // Unwrap neighboring tile centers before spline generation; the finished ribbon is duplicated
 // across only the required screen edges. This prevents a false diagonal through a wormhole.
 const knots=[{...raw[0]}];for(let i=1;i<raw.length;i++){
  let dx=raw[i].x-raw[i-1].x,dy=raw[i].y-raw[i-1].y;
  if(wallMode==='wormhole'){dx-=Math.round(dx/SIZE)*SIZE;dy-=Math.round(dy/SIZE)*SIZE}
  knots.push({x:knots[i-1].x+dx,y:knots[i-1].y+dy});
 }
 if(knots.length===1)return [{...knots[0],nx:0,ny:1,tx:-1,ty:0,w:12,arc:0}];
 const sub=knots.length>160?3:knots.length>65?5:9,base=[];
 // Centripetal-style restrained cubic tangents round the grid corners without flattening
 // the curve or overshooting a turn into another logical cell.
 const at=i=>knots[Math.max(0,Math.min(knots.length-1,i))];
 for(let i=0;i<knots.length-1;i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
  const k=.42;const m1={x:(c.x-a.x)*k,y:(c.y-a.y)*k},m2={x:(d.x-b.x)*k,y:(d.y-b.y)*k};
  for(let j=0;j<sub;j++){const u=j/sub,u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
   base.push({x:h00*b.x+h10*m1.x+h01*c.x+h11*m2.x,y:h00*b.y+h10*m1.y+h01*c.y+h11*m2.y})}
 }
 const tail=knots[knots.length-1],prev=knots[knots.length-2],tx=tail.x-prev.x,ty=tail.y-prev.y,norm=Math.hypot(tx,ty)||1;base.push({...tail});base.push({x:tail.x+tx/norm*9,y:tail.y+ty/norm*9});
 let total=0;const dist=[0];for(let i=1;i<base.length;i++){total+=Math.hypot(base[i].x-base[i-1].x,base[i].y-base[i-1].y);dist.push(total)}
 const travel=slitherSteps+t;const death=deathAnimAt?clamp((now-deathAnimAt)/950,0,1):0;const phase=travel*Math.PI*2*.42+.35;
 const curve=base.map((p,i)=>{const a=base[Math.max(0,i-1)],b=base[Math.min(base.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1;
  const u=dist[i]/Math.max(1,total),normalX=-dy/n,normalY=dx/n;
  // A traveling wave is applied along arclength, not just rotating the sprite. Its head
  // has smaller sway, the middle sweeps visibly, and the light tail follows through.
  const amp=reduceMotion?0:(3.0+5.8*Math.sin(Math.PI*Math.min(1,u*.90)))*(1-.68*death);
  const bend=amp*Math.sin(phase-dist[i]/CELL*Math.PI*2/2.75);
  const w=(12.0-9.6*Math.pow(u,3.8))* (1+.045*Math.sin(phase-dist[i]*.05));
  return{x:p.x+normalX*bend,y:p.y+normalY*bend,w,arc:dist[i]}
 });
 // Recompute tangents on the displaced curve: each scale and head genuinely articulates.
 for(let i=0;i<curve.length;i++){const a=curve[Math.max(0,i-1)],b=curve[Math.min(curve.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1;Object.assign(curve[i],{tx:dx/n,ty:dy/n,nx:-dy/n,ny:dx/n})}
 return curve;
}
function drawGameSnake(t,now){
 const q=slitherCurve(t,now);if(!q.length)return;const pal=[['#f0ffd0','#b3dc61','#4c9436','#184524'],['#dcf4ea','#79cbd5','#367a92','#153b52'],['#fff2bb','#e2b85d','#a56a37','#593a22'],['#f5dfed','#caa0d7','#8166b0','#412f63']][Math.floor(score/5)%4];
 const extent={minX:Math.min(...q.map(p=>p.x))-21,maxX:Math.max(...q.map(p=>p.x))+21,minY:Math.min(...q.map(p=>p.y))-21,maxY:Math.max(...q.map(p=>p.y))+21};
 const copies=[];if(wallMode==='wormhole'){for(let x=Math.ceil(-extent.maxX/SIZE);x<=Math.floor((SIZE-extent.minX)/SIZE);x++)for(let y=Math.ceil(-extent.maxY/SIZE);y<=Math.floor((SIZE-extent.minY)/SIZE);y++)copies.push([x*SIZE,y*SIZE])}else copies.push([0,0]);
 function ribbon(scale=1){const p=new Path2D();q.forEach((v,i)=>{const x=v.x+v.nx*v.w*scale,y=v.y+v.ny*v.w*scale;i?p.lineTo(x,y):p.moveTo(x,y)});for(let i=q.length-1;i>=0;i--){const v=q[i];p.lineTo(v.x-v.nx*v.w*scale,v.y-v.ny*v.w*scale)}p.closePath();return p}
 const shape=ribbon(),surface=ribbon(.96);const death=deathAnimAt?clamp((now-deathAnimAt)/920,0,1):0;
 for(const [ox,oy] of copies){ctx.save();ctx.translate(ox,oy);
  // One uninterrupted shaded ribbon instead of isolated capsule sprites.
  ctx.save();ctx.translate(1.7,4.2);ctx.fillStyle='#061409b8';ctx.shadowColor='#030c05';ctx.shadowBlur=6;ctx.fill(shape);ctx.restore();
  ctx.fillStyle=pal[3];ctx.fill(shape);
  ctx.save();ctx.clip(surface);
  // Overlapping narrow cross-sections use directional light, so highlights follow every bend.
  for(let i=0;i<q.length-1;i++){
   const a=q[i],b=q[i+1],pa={x:a.x+a.nx*a.w,y:a.y+a.ny*a.w},na={x:a.x-a.nx*a.w,y:a.y-a.ny*a.w};
   const light=ctx.createLinearGradient(pa.x,pa.y,na.x,na.y);const shine=.42+.10*(a.ny*-1+a.nx*-.55);
   light.addColorStop(0,pal[3]);light.addColorStop(.15,pal[2]);light.addColorStop(Math.max(.24,Math.min(.59,shine)),pal[1]);light.addColorStop(.54,pal[0]);light.addColorStop(.72,pal[2]);light.addColorStop(1,pal[3]);ctx.fillStyle=light;
   ctx.beginPath();ctx.moveTo(pa.x-a.tx*.8,pa.y-a.ty*.8);ctx.lineTo(b.x+b.nx*b.w+b.tx*.8,b.y+b.ny*b.w+b.ty*.8);ctx.lineTo(b.x-b.nx*b.w+b.tx*.8,b.y-b.ny*b.w+b.ty*.8);ctx.lineTo(na.x-a.tx*.8,na.y-a.ty*.8);ctx.closePath();ctx.fill();
  }
  // Small offset scales run along the continuous skin and turn naturally with the spline.
  let last=-20;for(let i=2;i<q.length-2;i++){const v=q[i];if(v.arc-last<7.2)continue;last=v.arc;ctx.save();ctx.translate(v.x,v.y);ctx.rotate(Math.atan2(v.ty,v.tx));ctx.strokeStyle='#193d2366';ctx.lineWidth=.85;ctx.beginPath();ctx.moveTo(-2,-v.w*.84);ctx.quadraticCurveTo(5,-v.w*.48,1,0);ctx.quadraticCurveTo(5,v.w*.48,-2,v.w*.84);ctx.stroke();ctx.strokeStyle='#f6ffd35c';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-1,-v.w*.55);ctx.quadraticCurveTo(2,-v.w*.34,1,-v.w*.14);ctx.stroke();ctx.restore()}
  ctx.restore();ctx.strokeStyle=pal[0]+'44';ctx.lineWidth=.6;ctx.stroke(shape);
  // The head is a shaped, directional part of that same wave, not a rigid leading square.
  const h=q[0],dirAngle=Math.atan2(direction.y,direction.x),tangent=Math.atan2(-h.ty,-h.tx),yaw=clamp(Math.atan2(Math.sin(tangent-dirAngle),Math.cos(tangent-dirAngle)),-.62,.62);
  ctx.save();ctx.translate(h.x,h.y);ctx.rotate(dirAngle+yaw+(death?Math.PI*death:0));
  const skull=new Path2D();skull.moveTo(-13,-7.8);skull.bezierCurveTo(-8,-13.6,6,-14,14,-8);skull.bezierCurveTo(20,-3,19,4,13,9);skull.bezierCurveTo(4,14,-8,12.7,-14,7);skull.quadraticCurveTo(-17,0,-13,-7.8);
  ctx.save();ctx.translate(1.5,4);ctx.fillStyle='#08120cb9';ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.fill(skull);ctx.restore();
  const g=ctx.createLinearGradient(0,-14,0,13);g.addColorStop(0,pal[2]);g.addColorStop(.22,pal[1]);g.addColorStop(.42,pal[0]);g.addColorStop(.69,pal[2]);g.addColorStop(1,pal[3]);ctx.fillStyle=g;ctx.fill(skull);ctx.strokeStyle=pal[0]+'88';ctx.lineWidth=.7;ctx.stroke(skull);
  ctx.strokeStyle='#173e2990';ctx.beginPath();ctx.moveTo(-8,-5);ctx.quadraticCurveTo(0,-9,12,-4);ctx.moveTo(-8,5);ctx.quadraticCurveTo(0,9,12,4);ctx.stroke();ctx.fillStyle='#ffffff45';ctx.beginPath();ctx.ellipse(0,-7.5,7.2,1.8,-.1,0,Math.PI*2);ctx.fill();
  for(const ey of [-6.5,6.5]){ctx.beginPath();ctx.ellipse(7,ey,4,3.5,0,0,Math.PI*2);ctx.fillStyle='#f6d174';ctx.fill();ctx.beginPath();ctx.ellipse(8.3,ey,1.3,2.9,0,0,Math.PI*2);ctx.fillStyle='#18210d';ctx.fill();ctx.fillStyle='#fff9d9';ctx.beginPath();ctx.arc(7.5,ey-1,.8,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#24432b';for(const e of [-2,2]){ctx.beginPath();ctx.arc(15,e,1,0,Math.PI*2);ctx.fill()}
  if(!death&&!reduceMotion&&now%2400<350){const n=Math.sin(now%2400/350*Math.PI)*8;ctx.lineWidth=1.5;ctx.strokeStyle='#e08191';ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(16+n,0);ctx.lineTo(19+n,-2);ctx.moveTo(16+n,0);ctx.lineTo(19+n,2);ctx.stroke()}
  ctx.restore();ctx.restore();
 }
}
function drawFruit(now){
 if(!food)return;
 const x=(food.x+.5)*CELL,y=(food.y+.5)*CELL;
 const pulse=reduceMotion?1:1+Math.sin(now/190)*.055;
 ctx.save();ctx.translate(x,y);ctx.scale(pulse*1.03,pulse*1.03);
 const gold=food.type==='gold',frost=food.type==='frost';
 const color=gold?'#ffd56e':frost?'#9eeaff':'#ee5647';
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
function drawLivingLight(now){if(reduceMotion)return;ctx.save();ctx.globalCompositeOperation='screen';const x=SIZE*.27+Math.sin(now/5300)*SIZE*.11,y=SIZE*.24+Math.cos(now/7100)*SIZE*.12;const light=ctx.createRadialGradient(x,y,8,x,y,220);light.addColorStop(0,'#e1e4a015');light.addColorStop(.4,'#a9c87a0b');light.addColorStop(1,'#0000');ctx.fillStyle=light;ctx.fillRect(0,0,SIZE,SIZE);ctx.restore();for(let i=0;i<7;i++){const a=now/4300+i*2.39,x=(Math.sin(a*.84)*.5+.5)*SIZE,y=(Math.cos(a*.63+i)*.5+.5)*SIZE,alpha=(.4+.6*Math.sin(a*2)**2)*.24;ctx.fillStyle=`rgba(235,243,173,${alpha})`;ctx.beginPath();ctx.arc(x,y,1.2,0,Math.PI*2);ctx.fill()}}
function draw(dt=0,now=performance.now()){
 ctx.setTransform(canvas.width/SIZE,0,0,canvas.height/SIZE,0,0);
 drawBoard();drawLivingLight(now);drawFruit(now);if(foodImpact){const a=(now-foodImpact.at)/550;if(a<1){const tint=foodImpact.type==='gold'?'#ffcd70':foodImpact.type==='frost'?'#a0e9ff':'#b8efa0';ctx.save();ctx.globalAlpha=(1-a)*.75;ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.beginPath();ctx.arc(foodImpact.x,foodImpact.y,9+36*a,0,Math.PI*2);ctx.stroke();ctx.restore()}else foodImpact=null}drawGameSnake(moveProgress,now);drawParticles(dt);
 if(deathAnimAt){const p=clamp((now-deathAnimAt)/1350,0,1);if(deathPoint&&p<.8){ctx.save();ctx.globalAlpha=(1-p/.8)*.72;ctx.strokeStyle='#ffae87';ctx.lineWidth=2.3;ctx.shadowColor='#ff603a';ctx.shadowBlur=15;ctx.beginPath();ctx.arc(deathPoint.x,deathPoint.y,5+p*55,0,Math.PI*2);ctx.stroke();ctx.restore()}const vg=ctx.createRadialGradient(SIZE/2,SIZE/2,SIZE*.16,SIZE/2,SIZE/2,SIZE*.76);vg.addColorStop(0,'#1b080600');vg.addColorStop(1,`rgba(76,14,16,${.48*p})`);ctx.fillStyle=vg;ctx.fillRect(0,0,SIZE,SIZE)}
 if(!started&&!over){ctx.fillStyle='#e8f2d4';ctx.font='800 12px system-ui';ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fillText('BEREIT?',SIZE/2,SIZE-22);ctx.shadowBlur=0}
 if(countdown>0){ctx.fillStyle='#07130dcc';ctx.fillRect(0,0,SIZE,SIZE);ctx.fillStyle='#eff8d9';ctx.font='900 100px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#9bdb6b';ctx.shadowBlur=25;ctx.fillText(String(countdown),SIZE/2,SIZE/2-9);ctx.shadowBlur=0;ctx.font='600 17px system-ui';ctx.fillStyle='#d5ecba';ctx.fillText('Wische zum Lenken',SIZE/2,SIZE/2+57);ctx.textBaseline='alphabetic'}
}
let lastSave=0;
function frame(now){
 const dt=Math.min(.05,(now-(lastFrame||now))/1000);lastFrame=now;if(!$('game').classList.contains('active')){if(now-previewAt>33){previewAt=now;homePreview(previewSaved)}raf=requestAnimationFrame(frame);return}
 if(!paused&&countdown>0&&now>=countdownAt){countdown--;countdownAt=now+650;if(countdown===0){running=true;lastFrame=now}}
 if(food&&food.type!=='normal'&&food.expiresAt&&Date.now()>=food.expiresAt){food.type='normal';food.expiresAt=0;updateMetrics()}const timer=$('fruitTimer');timer.hidden=!food||food.type==='normal';if(!timer.hidden)timer.firstElementChild.style.width=clamp((food.expiresAt-Date.now())/70,0,100)+'%';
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
 const s=readSave();if(!s)return;slitherSteps=0;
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
const surface=$('game');function swipe(e,release=false){if(!touchStart||touchStart.id!==e.pointerId)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>=15){turn(Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)});touchStart=null}else if(release)touchStart=null}
surface.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};try{surface.setPointerCapture(e.pointerId)}catch(e){}});
surface.addEventListener('pointermove',e=>swipe(e));surface.addEventListener('pointerup',e=>swipe(e,true));surface.addEventListener('pointercancel',()=>touchStart=null);
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});document.addEventListener('gestureend',e=>e.preventDefault(),{passive:false});document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||countdown))pause();if(document.hidden)save()});
window.addEventListener('pagehide',save);
best=record();reset();refreshResume();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
})();
