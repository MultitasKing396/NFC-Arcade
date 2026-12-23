
(()=>{
// Browser-Zoomgesten im Spielbereich unterbinden, soweit der Browser dies erlaubt.
document.addEventListener('gesturestart',e=>e.preventDefault());
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id);
const storageGet=key=>{try{return window['localStorage'].getItem(key)}catch{return null}};
const storageSet=(key,value)=>{try{window['localStorage'].setItem(key,String(value));return true}catch{return false}};
const storageRemove=key=>{try{window['localStorage'].removeItem(key)}catch{}};
const storageParse=(key,fallback=null)=>{try{const raw=storageGet(key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}};
const TILE=20,COLS=19,ROWS=21,BASE=[
"###################",
"#........#........#",
"#.##.###.#.###.##.#",
"#o##.###.#.###.##o#",
"#.................#",
"#.##.#.#####.#.##.#",
"#....#...#...#....#",
"####.###.#.###.####",
"   #.#.......#.#   ",
"####.#.## ##.#.####",
"     .#     #.     ",
"####.#.#####.#.####",
"   #.#.......#.#   ",
"####.#.#####.#.####",
"#........#........#",
"#.##.###.#.###.##.#",
"#o.#.....P.....#.o#",
"##.#.#.#####.#.#.##",
"#....#...#...#....#",
"#.######.#.######.#",
"###################"
];
const DIR={left:{x:-1,y:0},right:{x:1,y:0},up:{x:0,y:-1},down:{x:0,y:1}},OPP={left:'right',right:'left',up:'down',down:'up'};
const FRUITS=['🍒','🍓','🍊','🍎','🍈','👾'];const FRUIT_POINTS=[100,300,500,700,1000,2000];
let map,player,ghosts,score=0,lives=3,level=1,best=+(storageGet('pacmanBest')||0),power=0,invuln=0,running=false,paused=false,over=false,won=false,last=0,playerClock=0,ghostClock=0,fruit=null,fruitClock=0,levelStart=0,particles=[],soundOn=true,audio=null,sprint=0,sprintCooldown=0,nearFlash=0,nearPoints=0,extraLifeAt=10000,mode='classic',mazeIndex=0;
let countdownTimer=null,countdown=0,saveClock=0;const SAVE_KEY='nfcArcadePacmanSavedV1';
$('best').textContent=best;
function beep(freq=440,dur=.07,type='square',vol=.035){if(!soundOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;o.connect(g);g.connect(audio.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.stop(audio.currentTime+dur)}catch(e){}}
function sound(name){({dot:()=>beep(620,.035,'square',.018),power:()=>{beep(280,.18,'sine');setTimeout(()=>beep(520,.2,'sine'),100)},fruit:()=>{beep(740,.1);setTimeout(()=>beep(980,.13),90)},ghost:()=>{beep(900,.08,'triangle');setTimeout(()=>beep(1200,.1,'triangle'),75)},hurt:()=>{beep(180,.25,'sawtooth');setTimeout(()=>beep(110,.3,'sawtooth'),180)},sprint:()=>{beep(240,.07,'sawtooth');setTimeout(()=>beep(760,.13,'triangle'),65)},win:()=>{[440,550,660,880].forEach((f,i)=>setTimeout(()=>beep(f,.15,'triangle'),i*110))}}[name]||(()=>{}))()}
function mazeFor(n){const a=BASE.map(r=>r.split(''));a[16][9]=' ';const seen=new Set(),walk=[[9,16]];while(walk.length){const [x,y]=walk.pop(),key=x+','+y;if(seen.has(key)||y<0||y>=ROWS||a[y][x]==='#')continue;seen.add(key);for(const d of Object.values(DIR))walk.push([(x+d.x+COLS)%COLS,y+d.y])}for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(!seen.has(x+','+y))a[y][x]='#';if(n%3===2){a[6][9]='.';a[18][9]='.'}if(n%3===0){a[2][4]='o';a[2][14]='o'}return a}
function countDots(){let n=0;for(let row of map)for(let c of row)if(c==='.'||c==='o')n++;return n}
let dots=0;
let ghostChain=0;function fresh(){ghostChain=0;map=mazeFor(level);dots=countDots();player={x:9,y:16,dir:'left',next:'left',mouth:0};ghosts=[
{id:'blinky',name:'Blinky',x:9,y:8,homeX:9,homeY:8,dir:'left',color:'#e9868d'},
{id:'pinky',name:'Pinky',x:8,y:10,homeX:8,homeY:10,dir:'up',color:'#e7a9c2'},
{id:'inky',name:'Inky',x:10,y:10,homeX:10,homeY:10,dir:'right',color:'#91c5c8'},
{id:'clyde',name:'Clyde',x:9,y:10,homeX:9,homeY:10,dir:'down',color:'#e9b76f'}];
power=0;invuln=0;fruit=null;fruitClock=0;sprint=0;sprintCooldown=0;particles=[];levelStart=performance.now();won=false;over=false;playerClock=0;ghostClock=0}
function wall(x,y){if(y<0||y>=ROWS)return true;if(x<0||x>=COLS)return false;return map[y][x]==='#'}
function move(p,d){let v=DIR[d],nx=p.x+v.x,ny=p.y+v.y;if(nx<0)nx=COLS-1;if(nx>=COLS)nx=0;if(!wall(nx,ny)){p.fromX=p.x;p.fromY=p.y;p.movedAt=performance.now();p.moveDuration=p===player?(sprint>0?82:131.25):ghostInterval();p.x=nx;p.y=ny;return true}return false}
let sessionActive=false;function saveState(){if(!sessionActive)return;if(over){storageRemove(SAVE_KEY);return}
 try{storageSet(SAVE_KEY,JSON.stringify({version:1,map,player,ghosts,score,lives,level,power,invuln,over,won,fruit,fruitClock,extraLifeAt,ghostChain,sprint,sprintCooldown,nearFlash,nearPoints,mode,mazeIndex,dots}))}catch(e){}
}
function restoreState(){
 try{
  const s=storageParse(SAVE_KEY);
  if(!s||s.over||s.version!==1||!Array.isArray(s.map)||s.map.length!==ROWS||!s.map.every(r=>Array.isArray(r)&&r.length===COLS)||!s.player||!Array.isArray(s.ghosts)||s.ghosts.length!==4||!Number.isFinite(s.score)||!Number.isFinite(s.level))return false;
  sessionActive=true;map=s.map;player=s.player;ghosts=s.ghosts;player.movedAt=0;ghosts.forEach(g=>g.movedAt=0);score=s.score;lives=s.lives;level=s.level;power=s.power||0;invuln=s.invuln||0;over=!!s.over;won=!!s.won;fruit=s.fruit||null;fruitClock=s.fruitClock||0;extraLifeAt=s.extraLifeAt||10000;ghostChain=s.ghostChain||0;sprint=s.sprint||0;sprintCooldown=s.sprintCooldown||0;nearFlash=s.nearFlash||0;nearPoints=s.nearPoints||0;mode=s.mode||'classic';mazeIndex=s.mazeIndex||0;dots=s.dots;
  running=false;paused=true;countdown=0;if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null}
  updateStats();draw();$('arcadeWelcome').hidden=true;$('overlay').classList.remove('hidden');$('overlay').querySelector('h2').textContent=over?'GAME OVER':'PAUSE';$('overlay').querySelector('.ready').textContent='';$('overlay').querySelector('p').textContent='Dein gespeicherter Spielstand wurde geladen.';$('overlayBtn').textContent=over?'NOCHMAL':'WEITERSPIELEN';$('start').textContent='▶ WEITER';return true;
 }catch(e){return false}
}
window.restorePacmanState=restoreState;
function updateStats(){ $('score').textContent=score.toLocaleString('de-DE');$('best').textContent=best.toLocaleString('de-DE');$('lives').textContent=Array.from({length:Math.max(0,lives)},()=> '●').join(' ')||'—';$('levelLabel').textContent='LEVEL '+level}
function addScore(n){score+=n;if(score>best){best=score;try{storageSet('pacmanBest',best)}catch(e){}}while(score>=extraLifeAt){lives++;extraLifeAt+=10000;beep(880,.22,'triangle')}updateStats()}
function burst(x,y,color,n=9){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=25+Math.random()*65;particles.push({x:x*TILE+10,y:y*TILE+10,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35,max:.35,color})}}
function setDir(d){if(!DIR[d]||!sessionActive||!running)return;player.next=d;}
function startGame(){if(over){newGame();return}if(won){nextLevel();return}if(countdownTimer)return;running=false;paused=false;countdown=3;$('overlay').classList.remove('hidden');$('overlay').querySelector('h2').textContent='BEREIT?';$('overlay').querySelector('.ready').textContent=String(countdown);$('overlay').querySelector('p').textContent='Das Spiel startet gleich!';$('overlayBtn').textContent='STARTET…';$('overlayBtn').disabled=true;$('start').textContent='Ⅱ PAUSE';$('message').textContent='Mach dich bereit!';countdownTimer=setInterval(()=>{countdown--;if(countdown>0){$('overlay').querySelector('.ready').textContent=String(countdown)}else if(countdown===0){$('overlay').querySelector('.ready').textContent='LOS!'}else{clearInterval(countdownTimer);countdownTimer=null;countdown=0;$('overlayBtn').disabled=false;$('overlay').classList.add('hidden');running=true;$('message').textContent='Los geht’s!'}},700)}
function pause(){if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null;$('overlayBtn').disabled=false}running=false;paused=true;saveState();$('start').textContent='▶ WEITER';$('message').textContent='PAUSE';$('overlay').classList.remove('hidden');$('overlay').querySelector('h2').textContent='PAUSE';$('overlay').querySelector('.ready').textContent='';$('overlay').querySelector('p').textContent='Dein Labyrinth wartet auf dich.';$('overlayBtn').textContent='WEITERSPIELEN'}
function newGame(){sessionActive=true;if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null}countdown=0;$('overlayBtn').disabled=false;score=0;lives=3;level=1;extraLifeAt=10000;fresh();updateStats();startGame();saveState()}
function nextLevel(){let elapsed=(performance.now()-levelStart)/1000,bonus=Math.max(0,Math.round((150-elapsed)*10));addScore(bonus);level++;fresh();running=true;$('overlay').classList.add('hidden');$('start').textContent='Ⅱ PAUSE';$('message').textContent='LEVEL '+level+' · Weiter geht’s!';sound('win');saveState()}
function finishLevel(){let elapsed=(performance.now()-levelStart)/1000,bonus=Math.max(0,Math.round((150-elapsed)*10));won=true;running=false;burst(9,10,'#ffe08a',30);sound('win');$('overlay').classList.remove('hidden');$('overlay').querySelector('h2').textContent='LEVEL COMPLETE';$('overlay').querySelector('.ready').textContent='★ GESCHAFFT ★';$('overlay').querySelector('p').textContent='Zeitbonus: +'+bonus+' Punkte. Das nächste Labyrinth wartet!';$('overlayBtn').textContent='NÄCHSTES LEVEL';$('start').textContent='▶ WEITER';saveState()}
function eat(){let c=map[player.y][player.x];if(c==='.'||c==='o'){map[player.y][player.x]=' ';dots--;addScore(c==='o'?50:10);burst(player.x,player.y,c==='o'?'#ffe08a':'#fff0c9',c==='o'?18:3);sound(c==='o'?'power':'dot');if(c==='o'){ghostChain=0;power=Math.max(5.5,7-level*.12)}if(dots<=0)finishLevel()}
 if(fruit&&fruit.x===player.x&&fruit.y===player.y){addScore(FRUIT_POINTS[(level-1)%FRUIT_POINTS.length]);burst(fruit.x,fruit.y,'#f3a0a6',18);fruit=null;sound('fruit')}
}
function movePlayer(){let wanted=DIR[player.next];let tx=player.x+wanted.x,ty=player.y+wanted.y;if(!wall(tx,ty))player.dir=player.next;let d=DIR[player.dir];if(move(player,player.dir))eat()}
function targetFor(g){let px=player.x,py=player.y,d=DIR[player.dir];if(g.id==='blinky')return{x:px,y:py};if(g.id==='pinky')return{x:px+d.x*4,y:py+d.y*4};if(g.id==='inky'){let b=ghosts[0];return{x:px+d.x*2+(px-b.x),y:py+d.y*2+(py-b.y)}}let dist=Math.abs(g.x-px)+Math.abs(g.y-py);return dist>7?{x:px,y:py}:{x:1,y:19}}
function choices(g){return Object.keys(DIR).filter(k=>k!==OPP[g.dir]&&!wall(g.x+DIR[k].x,g.y+DIR[k].y)).concat([])}
function moveGhost(g){let opts=choices(g);if(!opts.length){opts=Object.keys(DIR).filter(k=>!wall(g.x+DIR[k].x,g.y+DIR[k].y))}if(!opts.length)return;let target=targetFor(g),fright=power>0;opts.sort((a,b)=>{let da=DIR[a],db=DIR[b],sa=Math.abs(g.x+da.x-target.x)+Math.abs(g.y+da.y-target.y),sb=Math.abs(g.x+db.x-target.x)+Math.abs(g.y+db.y-target.y);return fright?sb-sa:sa-sb});let chosen=opts[0];if(Math.random()<.14)chosen=opts[Math.floor(Math.random()*opts.length)];g.dir=chosen;move(g,chosen)}
function collide(){if(invuln>0)return;for(let g of ghosts){let dx=Math.abs(g.x-player.x),dy=Math.abs(g.y-player.y);if((dx===0&&dy===0)||(dx+dy===1&&sprint>0&&Math.random()<.18)){if(power>0){addScore(200*Math.pow(2,Math.min(3,ghostChain++)));g.eaten=true;burst(g.x,g.y,'#fff0c9',16);g.x=g.homeX;g.y=g.homeY;g.movedAt=0;g.eaten=false;sound('ghost')}else if(dx===0&&dy===0){loseLife();return}else if(sprint>0&&nearFlash<=0){nearFlash=.65;nearPoints=100;addScore(nearPoints);$('message').textContent='NEAR MISS +'+nearPoints;burst(player.x,player.y,'#f4d77a',7)}}}}
function loseLife(){lives--;updateStats();sprint=0;power=0;invuln=2;player.x=9;player.y=16;player.dir=player.next='left';player.movedAt=0;ghosts.forEach(g=>{g.x=g.homeX;g.y=g.homeY;g.movedAt=0});sound('hurt');burst(player.x,player.y,'#f2b7a4',25);if(lives<=0){running=false;over=true;saveState();$('overlay').classList.remove('hidden');$('overlay').querySelector('h2').textContent='GAME OVER';$('overlay').querySelector('.ready').textContent='ARCADE ENDE';$('overlay').querySelector('p').textContent='Punkte: '+score.toLocaleString('de-DE')+' · Bestleistung: '+best.toLocaleString('de-DE')+' · Level: '+level;$('overlayBtn').textContent='NEUE RUNDE';$('start').textContent='▶ NOCHMAL'}else{$('message').textContent='SCHUTZPHASE · Beweg dich weg!';}}
function spawnFruit(){if(!fruit&&fruitClock>9){let spots=[];for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++)if(map[y][x]===' '&&!(x===player.x&&y===player.y))spots.push({x,y});if(spots.length){fruit=spots[Math.floor(Math.random()*spots.length)];fruit.type=(level-1)%FRUITS.length;fruitClock=0}}}
function activateSprint(){if(!running||sprintCooldown>0)return;sprint=1.5;sprintCooldown=5;sound('sprint');burst(player.x,player.y,'#ffe16e',14)}
function ghostInterval(){return power>0?310:Math.max(145,({easy:320,classic:255,hard:200}[mode]||255)-(level-1)*11)}
function tick(dt){let sec=dt/1000;playerClock+=dt;ghostClock+=dt;fruitClock+=sec;if(power>0)power=Math.max(0,power-sec);if(invuln>0){invuln=Math.max(0,invuln-sec);if(invuln===0)$('message').textContent='Weiter geht’s!'}if(sprint>0)sprint=Math.max(0,sprint-sec);if(sprintCooldown>0)sprintCooldown=Math.max(0,sprintCooldown-sec);if(nearFlash>0)nearFlash=Math.max(0,nearFlash-sec);spawnFruit();
 let playerStep=sprint>0?82:131.25;if(playerClock>=playerStep){playerClock-=playerStep;movePlayer();player.mouth=(player.mouth+1)%2;collide()}
 let ghostStep=ghostInterval();if(ghostClock>=ghostStep){ghostClock-=ghostStep;ghosts.forEach(moveGhost);collide()}
 for(let p of particles){p.x+=p.vx*sec;p.y+=p.vy*sec;p.life-=sec}particles=particles.filter(p=>p.life>0)}
const mazeCache=new Map(),reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;const accent=["#426dff","#22bcd8","#ad65ee"];
function mazeSurface(){const key=map.map(r=>r.map(v=>v==="#"?"#":".").join("")).join("")+level%3;if(mazeCache.has(key))return mazeCache.get(key);const c=document.createElement("canvas");c.width=380;c.height=420;const q=c.getContext("2d"),color=accent[(level-1)%3];const base=q.createRadialGradient(170,140,20,190,210,310);base.addColorStop(0,"#101a37");base.addColorStop(1,"#040711");q.fillStyle=base;q.fillRect(0,0,380,420);const isWall=(x,y)=>x>=0&&x<COLS&&y>=0&&y<ROWS&&map[y][x]==="#";
 const edge=new Path2D();for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(isWall(x,y)){const px=x*TILE,py=y*TILE;const fill=q.createLinearGradient(0,py,0,py+20);fill.addColorStop(0,"#182e67");fill.addColorStop(1,"#0c1742");q.fillStyle=fill;q.fillRect(px,py,TILE,TILE);q.fillStyle="#7289e108";q.fillRect(px+2,py+2,16,1);
 if(!isWall(x,y-1)){edge.moveTo(px,py+2);edge.lineTo(px+TILE,py+2)}if(!isWall(x+1,y)){edge.moveTo(px+TILE-2,py);edge.lineTo(px+TILE-2,py+TILE)}if(!isWall(x,y+1)){edge.moveTo(px,py+TILE-2);edge.lineTo(px+TILE,py+TILE-2)}if(!isWall(x-1,y)){edge.moveTo(px+2,py);edge.lineTo(px+2,py+TILE)}}
 q.lineCap="round";q.lineJoin="round";q.strokeStyle="#030513";q.lineWidth=7;q.stroke(edge);q.strokeStyle=color;q.shadowColor=color;q.shadowBlur=6;q.lineWidth=2.7;q.stroke(edge);q.shadowBlur=0;q.strokeStyle="#b6ceff99";q.lineWidth=.85;q.stroke(edge);mazeCache.set(key,c);if(mazeCache.size>4)mazeCache.delete(mazeCache.keys().next().value);return c}
function actorPosition(p,t){if(!p.movedAt||reduce)return{x:p.x*TILE+10,y:p.y*TILE+10};const f=Math.max(0,Math.min(1,(t-p.movedAt)/Math.max(1,p.moveDuration||130)));let dx=p.x-p.fromX;if(dx>COLS/2)dx-=COLS;if(dx<-COLS/2)dx+=COLS;return{x:((p.fromX+dx*f+COLS)%COLS)*TILE+10,y:(p.fromY+(p.y-p.fromY)*f)*TILE+10}}
function drawFruit(f,now){const x=f.x*TILE+10,y=f.y*TILE+10;ctx.save();ctx.translate(x,y+Math.sin(now/160)*.7);const colors=["#e63f5d","#e76a7a","#ff9f3c","#e95c68","#8ac755","#b581f5"],col=colors[f.type%6],g=ctx.createRadialGradient(-3,-3,1,1,1,10);g.addColorStop(0,"#ffe2ce");g.addColorStop(.26,col);g.addColorStop(1,"#65233d");for(const v of [-3.6,3.6]){ctx.beginPath();ctx.arc(v,1,4.6,0,Math.PI*2);ctx.fillStyle=g;ctx.fill()}ctx.strokeStyle="#a5da71";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-3,-2);ctx.quadraticCurveTo(-3,-8,2,-9);ctx.lineTo(3,-2);ctx.stroke();ctx.restore()}
function ghostDraw(g,x,y,now){const frightened=power>0,blink=power<2&&Math.floor(now/140)%2===0,col=frightened?(blink?"#dae8ff":"#4d8cfa"):g.color;ctx.save();ctx.translate(x,y);const bounce=reduce?0:Math.sin(now/95+g.homeX)*.5;ctx.fillStyle="#0009";ctx.beginPath();ctx.ellipse(0,7,9,3,0,0,Math.PI*2);ctx.fill();ctx.translate(0,bounce);const grad=ctx.createLinearGradient(0,-9,0,10);grad.addColorStop(0,"#ffffff");grad.addColorStop(.13,col);grad.addColorStop(.67,col);grad.addColorStop(1,"#38405c");ctx.beginPath();ctx.moveTo(-8.6,8);ctx.lineTo(-8.6,-1);ctx.arc(0,-1,8.6,Math.PI,0);ctx.lineTo(8.6,8);for(let i=3;i>=0;i--)ctx.lineTo(-8.6+i*5.7,((i+Math.floor(now/120))%2)?5.3:8);ctx.closePath();ctx.fillStyle=grad;ctx.shadowColor=col;ctx.shadowBlur=5;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle="#ffffff55";ctx.lineWidth=.65;ctx.stroke();const d=DIR[g.dir]||DIR.left;for(let ex of [-3.4,3.4]){ctx.beginPath();ctx.ellipse(ex,-2.5,3.05,3.5,0,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.beginPath();ctx.arc(ex+d.x*1.1,-2.5+d.y*1.1,1.52,0,Math.PI*2);ctx.fillStyle="#161e45";ctx.fill()}ctx.restore()}
function draw(){const now=performance.now();ctx.drawImage(mazeSurface(),0,0);for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let c=map[y][x];if(c!=="."&&c!=="o")continue;let px=x*TILE+10,py=y*TILE+10,r=c==="o"?(reduce?4.6:4.5+Math.sin(now/140)*.7):1.85;ctx.fillStyle=c==="o"?"#ffe17b":"#ffdfa1";ctx.shadowColor="#ffdc69";ctx.shadowBlur=c==="o"?8:2;ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
 if(fruit)drawFruit(fruit,now);ghosts.forEach(g=>{const p=actorPosition(g,now);ghostDraw(g,p.x,p.y,now);if(p.x<12)ghostDraw(g,p.x+380,p.y,now);if(p.x>368)ghostDraw(g,p.x-380,p.y,now)});
 const p=actorPosition(player,now),face={right:0,left:Math.PI,up:-Math.PI/2,down:Math.PI/2}[player.dir],ang=running&&!reduce?.08+.34*Math.abs(Math.sin(now/60)):.27;function pac(x,y){ctx.save();ctx.translate(x,y);if(invuln>0){ctx.strokeStyle="#fff4b9";ctx.globalAlpha=.4+.2*Math.sin(now/65);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}if(sprint>0){ctx.strokeStyle="#ffe78299";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-DIR[player.dir].x*10,-DIR[player.dir].y*10);ctx.lineTo(-DIR[player.dir].x*21,-DIR[player.dir].y*21);ctx.stroke()}ctx.beginPath();ctx.ellipse(0,5,8,2,0,0,Math.PI*2);ctx.fillStyle="#0009";ctx.fill();const g=ctx.createRadialGradient(-3,-4,.5,2,1,11);g.addColorStop(0,"#fff8c7");g.addColorStop(.31,"#ffdf45");g.addColorStop(1,"#d89909");ctx.fillStyle=g;ctx.shadowColor="#ffd840";ctx.shadowBlur=5;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,9,face+ang,face+Math.PI*2-ang);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle="#fff3a77a";ctx.lineWidth=.6;ctx.stroke();ctx.restore()}pac(p.x,p.y);if(p.x<12)pac(p.x+380,p.y);if(p.x>368)pac(p.x-380,p.y);
 for(let p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,1.8,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
}
function refreshPreview(){draw();$('preview').getContext('2d').drawImage(canvas,0,0)}function loop(t){let dt=Math.min(45,t-last||16);last=t;if(!sessionActive){requestAnimationFrame(loop);return}if(sessionActive&&running){tick(dt);saveClock+=dt;if(saveClock>=1000){saveClock=0;saveState()}}draw();let pct=sprintCooldown<=0?1:1-sprintCooldown/5;$('sprint').textContent=sprint>0?'TURBO':sprintCooldown>0?sprintCooldown.toFixed(1)+' s':'SPRINT';$('sprint').disabled=!running||sprintCooldown>0;requestAnimationFrame(loop)}
$('overlayBtn').onclick=()=>{if(won)nextLevel();else if(over)newGame();else if(paused){paused=false;$('overlay').classList.add('hidden');startGame()}else startGame()};
$('start').onclick=()=>{if(running||countdownTimer)pause();else if(won)nextLevel();else startGame()};
$('restart').onclick=()=>{newGame()};
$('sprint').onclick=activateSprint;
$('sound').onclick=()=>{soundOn=!soundOn;$('sound').textContent=soundOn?'♫ TON AN':'♫ TON AUS';if(soundOn)beep(660,.08)};
document.querySelectorAll('[data-dir]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();setDir(b.dataset.dir)})});
window.addEventListener('keydown',e=>{let k={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down'}[e.key];if(k&&sessionActive){e.preventDefault();setDir(k)}if(e.key===' '&&sessionActive){e.preventDefault();running?pause():startGame()}if(e.key==='Shift')activateSprint()});
let sx=0,sy=0;canvas.addEventListener('touchstart',e=>{let t=e.changedTouches[0];sx=t.clientX;sy=t.clientY},{passive:true});canvas.addEventListener('touchend',e=>{let t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))>18)setDir(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'))},{passive:true});
function home(){if(sessionActive)saveState();if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null;$('overlayBtn').disabled=false}running=false;sessionActive=false;refreshPreview();$('arcadeWelcome').hidden=false;$('arcadeResume').hidden=!storageGet(SAVE_KEY)}
$('arcadeLaunch').onclick=()=>{storageRemove(SAVE_KEY);$('arcadeWelcome').hidden=true;mode=$('difficulty').value;newGame()};
$('arcadeResume').onclick=()=>{if(!restoreState()){$('arcadeResume').hidden=true;storageRemove(SAVE_KEY)}};
$('homeBtn').onclick=home;window.addEventListener('pagehide',saveState);document.addEventListener('visibilitychange',()=>{if(document.hidden&&sessionActive&&!over&&!won){pause();saveState()}});
fresh();updateStats();const old=storageParse(SAVE_KEY);if(old&&!old.over&&Array.isArray(old.map)&&old.map.length===ROWS&&old.player&&old.ghosts){if(restoreState()){$('arcadeWelcome').hidden=false;sessionActive=false;$('arcadeResume').hidden=false}}refreshPreview();requestAnimationFrame(loop);
})();
document.addEventListener("dblclick",e=>e.preventDefault(),{passive:false});
