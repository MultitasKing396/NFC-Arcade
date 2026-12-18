(function(global){
'use strict';
const DIRS=[{dr:-1,dc:0,bit:1,name:'N'},{dr:0,dc:1,bit:2,name:'E'},{dr:1,dc:0,bit:4,name:'S'},{dr:0,dc:-1,bit:8,name:'W'}];
const BITS=[1,2,4,8],OPP=[2,3,0,1];
const COLORS=[
 {id:'aqua',name:'Aqua',hex:0x24d8ff,css:'#24d8ff'},
 {id:'coral',name:'Coral',hex:0xff765f,css:'#ff765f'},
 {id:'violet',name:'Violet',hex:0xc16cff,css:'#c16cff'},
 {id:'lime',name:'Lime',hex:0xa8e95e,css:'#a8e95e'}
];
const WORLDS=[
 {id:1,name:'The Springs',subtitle:'Der erste Druck',desc:'Lerne, Wasser durch ein lebendiges Rohrsystem zu führen.',accent:'#24d8ff'},
 {id:2,name:'Copper District',subtitle:'Enge Wege',desc:'Platz ist knapp. Jeder Zug verändert den ganzen Aufbau.',accent:'#ffad68'},
 {id:3,name:'Violet Depths',subtitle:'Getrennte Ströme',desc:'Führe mehrere Farben sicher durch ein gemeinsames System.',accent:'#c16cff'},
 {id:4,name:'Verdant Works',subtitle:'Verzweigungen',desc:'Verknüpfe Hauptleitungen und Nebenarme ohne Lecks.',accent:'#a8e95e'},
 {id:5,name:'The Pressure Core',subtitle:'Volle Kontrolle',desc:'Komplexe Netze, wenig Raum und mehrere Wasserquellen.',accent:'#64d9e8'}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(v,n)=>((v%n)+n)%n;
const clone=v=>JSON.parse(JSON.stringify(v));
function rng(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296}}
function int(r,min,max){return min+Math.floor(r()*(max-min+1))}
function idx(size,row,col){return row<0||col<0||row>=size||col>=size?-1:row*size+col}
function coords(size,i){return{row:Math.floor(i/size),col:i%size}}
function dirBetween(a,b,size){const A=coords(size,a),B=coords(size,b);return DIRS.findIndex(d=>A.row+d.dr===B.row&&A.col+d.dc===B.col)}
function rotateMask(mask,steps){let out=0;for(let d=0;d<4;d++)if(mask&BITS[d])out|=BITS[mod(d+steps,4)];return out}
function tileMask(tile){return tile?rotateMask(tile.baseMask||0,tile.rotation||0):0}
function makeMeta(id){
 const size=id<=5?5:id<=19?6:id<=29?7:id<=44?8:id<=59?8:id<=74?9:10;
 const streams=id<20?1:id<45?2:3;
 const moves=id<=5?7+Math.ceil(id*.5):id<=10?12+(id-6):id<=19?16+Math.floor((id-11)*.8):id<=29?20+Math.floor((id-20)*.65):id<=44?25+Math.floor((id-30)*.7):id<=59?32+Math.floor((id-45)*.55):id<=74?39+Math.floor((id-60)*.55):46+Math.floor((id-75)*.6);
 const rotations=id<=5?5+Math.floor(id*.7):id<=10?8+id-6:id<=19?12+Math.floor((id-11)*.45):id<=44?16+Math.floor((id-20)*.4):id<=74?24+Math.floor((id-45)*.25):32+Math.floor((id-75)*.2);
 const blocks=id<11?0:id<20?1+Math.floor((id-11)/4):id<45?3+Math.floor((id-20)/6):id<75?6+Math.floor((id-45)/5):10+Math.floor((id-75)/5);
 const branches=id<45?0:id<75?1:2;
 const fixed=id<20?0:id<45?1:id<75?2:3;
 return{id,size,streams,moves,rotations,blocks,branches,fixed,world:Math.ceil(id/20),local:((id-1)%20)+1};
}
function makeBands(size,count){
 const available=size-(count-1),base=Math.floor(available/count),extra=available%count,bands=[];let row=0;
 for(let i=0;i<count;i++){const height=base+(i<extra?1:0);bands.push([row,row+height-1]);row+=height+1}
 return bands;
}
function makePath(size,band,random,turnBias){
 const [min,max]=band;let row=int(random,min,max),path=[idx(size,row,0)],turns=0;
 for(let col=0;col<size-1;col++){
  let target=row;
  if(max>min&&(random()<turnBias||col===0||col===size-2)){
   target=int(random,min,max);
   if(target===row&&random()<.7)target=row===max?row-1:row+1;
  }
  while(row!==target){row+=row<target?1:-1;path.push(idx(size,row,col));turns++}
  path.push(idx(size,row,col+1));
 }
 return{path,turns};
}
function makeTile(uid,kind,color,mask,homeIndex,extra){
 return Object.assign({uid,kind,color,baseMask:mask,rotation:0,homeIndex,homeRotation:0,fixed:false,movable:true,active:true},extra||{});
}
function buildLevel(id){
 const meta=makeMeta(id),random=rng(0x71c0ffee+id*1103515245),board=Array(meta.size*meta.size).fill(null),bands=makeBands(meta.size,meta.streams),streamInfo=[],allPaths=[];
 for(let s=0;s<meta.streams;s++){
  const result=makePath(meta.size,bands[s],random,id<11?.82:id<45?.9:.96),path=result.path;
  allPaths.push(path);
  const color=COLORS[(s+(meta.world-1))%COLORS.length],sourceIndex=path[0],goalIndex=path[path.length-1];
  streamInfo.push({index:s,color:color.id,name:color.name,hex:color.hex,css:color.css,sourceIndex,goalIndex});
  for(let p=0;p<path.length;p++){
   const cell=path[p],mask=0;let ports=mask;
   if(p>0)ports|=BITS[dirBetween(cell,path[p-1],meta.size)];
   if(p<path.length-1)ports|=BITS[dirBetween(cell,path[p+1],meta.size)];
   const kind=p===0?'source':p===path.length-1?'goal':'pipe';
   const fixed=kind!=='pipe';
   const finish=COLORS[(p+s+meta.world-1)%COLORS.length].id;
   board[cell]=makeTile('L'+id+'-S'+s+'-P'+p,kind,color.id,ports,cell,{fixed,movable:!fixed,stream:s,routeOrder:p,finish});
  }
 }
 const branchCells=[];
 for(let b=0;b<meta.branches;b++){
  let placed=false;
  for(let tries=0;tries<80&&!placed;tries++){
   const stream=int(random,0,meta.streams-1),path=allPaths[stream];
   if(path.length<6)continue;
   const pos=int(random,2,path.length-3),parentIndex=path[pos],parent=board[parentIndex];
   if(!parent||parent.kind!=='pipe'||parent.fixed)continue;
   const prev=dirBetween(parentIndex,path[pos-1],meta.size),next=dirBetween(parentIndex,path[pos+1],meta.size);
   const options=[0,1,2,3].filter(d=>d!==prev&&d!==next).sort(()=>random()-.5);
   for(const side of options){
    const c=coords(meta.size,parentIndex),branchIndex=idx(meta.size,c.row+DIRS[side].dr,c.col+DIRS[side].dc);
    if(branchIndex<0||board[branchIndex])continue;
    const cc=coords(meta.size,branchIndex),capIndex=idx(meta.size,cc.row+DIRS[side].dr,cc.col+DIRS[side].dc);
    if(capIndex<0||board[capIndex])continue;
    const color=parent.color;parent.baseMask|=BITS[side];parent.kind='junction';
    board[branchIndex]=makeTile('L'+id+'-BR'+b+'-P', 'pipe',color,BITS[OPP[side]]|BITS[side],branchIndex,{stream,routeOrder:parent.routeOrder+.5,finish:COLORS[(parent.routeOrder+b+2)%COLORS.length].id});
    board[capIndex]=makeTile('L'+id+'-BR'+b+'-CAP','cap',color,BITS[OPP[side]],capIndex,{stream,routeOrder:parent.routeOrder+.75,finish:COLORS[(parent.routeOrder+b+3)%COLORS.length].id});
    branchCells.push(branchIndex,capIndex);placed=true;break;
   }
  }
 }
 const pathSet=new Set(allPaths.flat().concat(branchCells)),blockCells=[];
 for(let b=0;b<meta.blocks;b++){
  const candidates=[];
  for(let i=0;i<board.length;i++)if(!board[i])candidates.push(i);
  if(!candidates.length)break;
  const cell=candidates[int(random,0,candidates.length-1)];
  board[cell]=makeTile('L'+id+'-BLOCK'+b,'block','lime',0,cell,{fixed:true,movable:false});
  blockCells.push(cell);
 }
 if(meta.fixed){
  const pool=[];
  for(let i=0;i<board.length;i++){const t=board[i];if(t&&t.kind==='pipe'&&t.movable)pool.push(i)}
  for(let n=0;n<meta.fixed&&pool.length;n++){
   const pick=int(random,0,pool.length-1),cell=pool.splice(pick,1)[0],tile=board[cell];tile.fixed=true;tile.movable=false;
  }
 }
 const homeBoard=clone(board),scrambleLog=[];
 const moveCount=meta.moves;
 for(let m=0;m<moveCount;m++){
  const movable=[];
  for(let i=0;i<board.length;i++){const t=board[i];if(t&&t.movable&&!t.fixed&&t.kind!=='block')movable.push(i)}
  const empty=[];for(let i=0;i<board.length;i++)if(!board[i])empty.push(i);
  if(!movable.length||!empty.length)break;
  const from=movable[int(random,0,movable.length-1)],tile=board[from];
  let targets=empty.filter(i=>i!==tile.homeIndex);
  if(!targets.length)targets=empty;
  const to=targets[int(random,0,targets.length-1)];
  board[from]=null;board[to]=tile;scrambleLog.push({type:'move',uid:tile.uid,from,to});
 }
 const rotatable=[];for(let i=0;i<board.length;i++){const t=board[i];if(t&&t.movable&&!t.fixed&&t.kind!=='block')rotatable.push(i)}
 for(let r=0;r<meta.rotations&&rotatable.length;r++){
  const at=rotatable[int(random,0,rotatable.length-1)],tile=board[at],steps=int(random,1,3);
  tile.rotation=mod(tile.rotation+steps,4);scrambleLog.push({type:'rotate',uid:tile.uid,at,steps});
 }
 const par=Math.max(6,Math.round(scrambleLog.length*.76));
 return{
  id,world:meta.world,local:meta.local,size:meta.size,streams:meta.streams,worldName:WORLDS[meta.world-1].name,
  worldSubtitle:WORLDS[meta.world-1].subtitle,special:meta.streams>1?'Mehrere Wasserströme':meta.branches?'Verzweigungen und Hindernisse':meta.blocks?'Hindernisse im Netz':'Rohrführung',
  intro:meta.world===1?'Verfolge den Wasserweg von der Quelle bis zum Ziel.':meta.world===2?'Verschiebe Leitungen frei über das Feld und achte auf den verfügbaren Platz.':meta.world===3?'Halte jeden Wasserstrom in seiner eigenen Farbe.':meta.world===4?'Verzweigungen müssen vollständig und ohne Lecks verbunden sein.':'Führe alle Ströme durch das komplexe Netzwerk.',
  par,turns:allPaths.reduce((n,p)=>n+p.length,0),streamInfo,blockCells,homeBoard,initialBoard:clone(board),scrambleLog,
  difficulty:meta.id<=5?'MITTELSCHWER':meta.id<=10?'ANSPRUCHSVOLL':meta.id<20?'FORTGESCHRITTEN':meta.id<45?'EXPERT':'MEISTERKLASSE'
 };
}
function inspect(board,size,streamInfo){
 const streams=[],routes=[],leaks=[],mixingEdges=new Set(),visitedGlobal=new Set();
 for(const stream of streamInfo){
  const start=stream.sourceIndex,goal=stream.goalIndex,color=stream.color,queue=[start],visited=new Set([start]),parent=new Map(),edges=[],flowEdges=[],route=[];
  while(queue.length){
   const current=queue.shift(),tile=board[current];if(!tile||tile.color!==color)continue;
   const c=coords(size,current),mask=tileMask(tile);
   for(let d=0;d<4;d++){
    if(!(mask&BITS[d]))continue;
    const ni=idx(size,c.row+DIRS[d].dr,c.col+DIRS[d].dc);
    if(ni<0){leaks.push({index:current,dir:d,color});continue}
    const next=board[ni];
    if(next&&next.color!==color&&next.kind!=='block'&&(tileMask(next)&BITS[OPP[d]]))mixingEdges.add(Math.min(current,ni)+':'+Math.max(current,ni));
    if(!next||next.kind==='block'||next.color!==color||!(tileMask(next)&BITS[OPP[d]])){
     leaks.push({index:current,dir:d,color});continue;
    }
    const key=Math.min(current,ni)+':'+Math.max(current,ni);
    if(!visited.has(ni)){visited.add(ni);parent.set(ni,current);queue.push(ni);flowEdges.push([current,ni])}
    if(!edges.some(e=>Math.min(e[0],e[1])+':'+Math.max(e[0],e[1])===key))edges.push([current,ni]);
   }
  }
  visited.forEach(i=>visitedGlobal.add(i));
  const connected=visited.has(goal),total=board.filter(t=>t&&t.color===color&&t.kind!=='block').length;
  if(connected){let step=goal;route.push(step);while(parent.has(step)){step=parent.get(step);route.push(step)}route.reverse()}
  const complete=connected&&visited.size===total;
  streams.push({color,name:stream.name,connected,complete,visited:visited.size,total,route});
  routes.push({color,name:stream.name,hex:stream.hex,edges,flowEdges,route,leaks:leaks.filter(l=>l.color===color)});
 }
 const solved=streams.length===streamInfo.length&&streams.every(s=>s.complete)&&leaks.length===0&&mixingEdges.size===0;
 let message='Warte auf eine Verbindung zur Quelle.';
 if(solved)message='Alle Leitungen sind geschlossen. Das Wasser erreicht jedes Ziel.';
 else if(mixingEdges.size)message='Achtung: Zwei Wasserfarben treffen aufeinander.';
 else if(leaks.length)message=leaks.length===1?'Wasser entweicht an einer offenen Rohrmündung.':'Wasser entweicht an '+leaks.length+' offenen Rohrmündungen.';
 else if(streams.some(s=>!s.connected))message='Der Wasserweg ist noch unterbrochen.';
 else message='Noch nicht alle Rohrstücke gehören zum geschlossenen Netz.';
 return{solved,streams,routes,leaks,mixing:mixingEdges.size,message,activeTiles:visitedGlobal.size};
}
function reverseScramble(level){
 const board=clone(level.initialBoard);
 for(let i=level.scrambleLog.length-1;i>=0;i--){
  const a=level.scrambleLog[i];
  if(a.type==='move'){const tile=board[a.to];if(!tile||tile.uid!==a.uid||board[a.from]!==null)return{ok:false};board[a.from]=tile;board[a.to]=null}
  else if(a.type==='rotate'){const tile=board[a.at];if(!tile||tile.uid!==a.uid)return{ok:false};tile.rotation=mod(tile.rotation-a.steps,4)}
 }
 const result=inspect(board,level.size,level.streamInfo);return{ok:result.solved,board,result};
}
const cache=new Map();
function getLevel(id){if(!Number.isInteger(id)||id<1||id>100)throw new Error('Unbekanntes Level.');if(!cache.has(id))cache.set(id,buildLevel(id));return cache.get(id)}
function verifyAll(){const failures=[],sizes={};for(let id=1;id<=100;id++){const l=getLevel(id),r=reverseScramble(l);sizes[l.size]=(sizes[l.size]||0)+1;if(!r.ok)failures.push({id,message:r.result&&r.result.message||'Rückwärtsprüfung fehlgeschlagen'});const initial=inspect(l.initialBoard,l.size,l.streamInfo);if(initial.solved)failures.push({id,message:'Startfeld ist bereits gelöst'});if(l.scrambleLog.length===0)failures.push({id,message:'Kein Scramble'});}return{ok:failures.length===0,total:100,failures,sizes}}
function newSession(level){return{id:level.id,world:level.world,size:level.size,board:clone(level.initialBoard),moves:0,hints:0,history:[],startedAt:Date.now(),selected:-1}}
function saveSnapshot(session){return{board:clone(session.board),moves:session.moves,hints:session.hints}}
function applyRotate(session,index){const t=session.board[index];if(!t||!t.movable||t.fixed||t.kind==='block')return false;t.rotation=mod((t.rotation||0)+1,4);session.moves++;return true}
function applyMove(session,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=session.board.length||to>=session.board.length||from===to)return false;const tile=session.board[from];if(!tile||!tile.movable||tile.fixed||tile.kind==='block'||session.board[to]!==null)return false;session.board[to]=tile;session.board[from]=null;session.moves++;return true}
function starsFor(moves,par){if(moves<=par)return 3;if(moves<=Math.ceil(par*1.35))return 2;return 1}
function findHint(level,session){
 const board=session.board;
 for(let i=0;i<board.length;i++){const t=board[i];if(!t||!t.movable||t.fixed||t.kind==='block')continue;if(i!==t.homeIndex){const home=coords(level.size,t.homeIndex),here=coords(level.size,i),distance=Math.abs(home.row-here.row)+Math.abs(home.col-here.col),empty=[];for(let j=0;j<board.length;j++)if(board[j]===null){const p=coords(level.size,j),d=Math.abs(home.row-p.row)+Math.abs(home.col-p.col);if(d<distance)empty.push({index:j,distance:d})}empty.sort((a,b)=>a.distance-b.distance);if(empty.length)return{index:i,target:empty[0].index,text:'Ziehe dieses Rohr näher an seinen vorgesehenen Platz.'};return{index:i,text:'Schaffe zuerst ein freies Feld in Richtung seines ursprünglichen Platzes.'}}if((t.rotation||0)!==0)return{index:i,text:'Dieses Rohr steht am richtigen Ort, ist aber noch verdreht.'}}
 return{index:-1,text:'Beginne an der Quelle und folge dem sichtbaren Wasser bis zur ersten Unterbrechung.'};
}
function worldProgress(progress,world){let n=0;for(let id=(world-1)*20+1;id<=world*20;id++)if(progress.completed&&progress.completed[id])n++;return n}
global.PipeEngine={DIRS,BITS,OPP,COLORS,WORLDS,clone,coords,coordsToIndex:idx,rotateMask,tileMask,getLevel,inspect,verifyAll,reverseScramble,newSession,saveSnapshot,applyRotate,applyMove,starsFor,findHint,worldProgress};
})(window);