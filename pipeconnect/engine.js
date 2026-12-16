(function(global){
'use strict';
const DIRS=[{dr:-1,dc:0,bit:1,name:'Norden'},{dr:0,dc:1,bit:2,name:'Osten'},{dr:1,dc:0,bit:4,name:'Süden'},{dr:0,dc:-1,bit:8,name:'Westen'}];
const OPP=[2,3,0,1],BITS=[1,2,4,8];
const COLORS=[
 {id:'aqua',name:'Aquamarin',hex:0x65e5df,css:'#65e5df'},
 {id:'amber',name:'Bernstein',hex:0xffc46a,css:'#ffc46a'},
 {id:'violet',name:'Amethyst',hex:0xa99aff,css:'#a99aff'}
];
const WORLDS=[
 {id:1,name:'Spring Gardens',subtitle:'Der Ursprung des Wassers',desc:'Lerne die Sprache der Leitungen kennen.',tone:'spring',accent:'#76d8b7'},
 {id:2,name:'Brassworks',subtitle:'Präzision aus Messing',desc:'Mechanik, Hindernisse und raffinierte Wege.',tone:'brass',accent:'#e4b66e'},
 {id:3,name:'Chromatic Caves',subtitle:'Drei Farben. Ein System.',desc:'Halte unterschiedliche Wasserströme sauber getrennt.',tone:'caves',accent:'#9e9cff'},
 {id:4,name:'Pressure Citadel',subtitle:'Kraft unter Kontrolle',desc:'Ventile und Pumpen verlangen klare Entscheidungen.',tone:'citadel',accent:'#f18b76'},
 {id:5,name:'The Core',subtitle:'Das Herz des Netzwerks',desc:'Die Meisterprüfung für echte Rohrarchitekten.',tone:'core',accent:'#6fe1e0'}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(v,n)=>((v%n)+n)%n;
function rng(seed){
 let t=seed>>>0;
 return function(){t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296};
}
function int(random,min,max){return min+Math.floor(random()*(max-min+1))}
function clone(value){return JSON.parse(JSON.stringify(value))}
function rotateDir(dir,steps){return mod(dir+steps,4)}
function rotateMask(mask,steps){let result=0;for(let i=0;i<4;i++)if(mask&BITS[i])result|=BITS[rotateDir(i,steps)];return result}
function tileMask(tile){return tile?rotateMask(tile.baseMask||0,tile.rotation||0):0}
function tileIn(tile){return tile&&tile.inDir!==undefined?rotateDir(tile.inDir,tile.rotation||0):-1}
function tileOut(tile){return tile&&tile.outDir!==undefined?rotateDir(tile.outDir,tile.rotation||0):-1}
function indexOf(size,row,col){return row*size+col}
function coords(size,index){return{row:Math.floor(index/size),col:index%size}}
function directionBetween(a,b,size){
 const A=coords(size,a),B=coords(size,b);
 return DIRS.findIndex(d=>A.row+d.dr===B.row&&A.col+d.dc===B.col);
}
function adjacent(a,b,size){const A=coords(size,a),B=coords(size,b);return Math.abs(A.row-B.row)+Math.abs(A.col-B.col)===1}
function pathFor(size,minRow,maxRow,seed,turnCount,orientation){
 const random=rng(seed),rowStart=int(random,minRow,maxRow);
 const path=[indexOf(size,rowStart,0)];
 const available=[];for(let c=1;c<size-1;c++)available.push(c);
 for(let i=available.length-1;i>0;i--){const j=int(random,0,i);[available[i],available[j]]=[available[j],available[i]]}
 const columns=available.slice(0,Math.min(turnCount,available.length)).sort((a,b)=>a-b);
 let row=rowStart,col=0;
 for(const turnCol of columns){
  while(col<turnCol){col++;path.push(indexOf(size,row,col))}
  let step;
  if(row<=minRow)step=1;
  else if(row>=maxRow)step=-1;
  else step=random()<.5?-1:1;
  row+=step;
  path.push(indexOf(size,row,col));
 }
 while(col<size-1){col++;path.push(indexOf(size,row,col))}
 const transform=(index)=>{const point=coords(size,index),r=point.row,c=point.col,n=size-1;let rr=r,cc=c;switch((orientation||0)%8){case 1:rr=c;cc=n-r;break;case 2:rr=n-r;cc=n-c;break;case 3:rr=n-c;cc=r;break;case 4:rr=r;cc=n-c;break;case 5:rr=n-r;cc=c;break;case 6:rr=c;cc=r;break;case 7:rr=n-c;cc=n-r;break;}return indexOf(size,rr,cc)};
 return path.map(transform);
}
function makeMeta(id){
 const worldIndex=Math.floor((id-1)/20),local=((id-1)%20)+1;
 const size=id<=5?5:id<=19?6:id<=29?7:id<=39?7:id<=49?8:id<=59?8:id<=69?9:id<=79?9:10;
 let streams=id<31?1:2;
 if(id>=81)streams=3;
 const bends=clamp((id<=5?2:3)+Math.floor(Math.max(0,id-6)/7)+Math.floor(worldIndex/2),2,size-2);
 const scrambleMoves=id<=5?7+local:id<=10?14+(local-6)*2:Math.min(54,16+Math.floor((id-11)*.72)+worldIndex*3);
 const rotations=id<=5?5+Math.floor(local/2):id<=10?9+local-6:Math.min(30,10+Math.floor((id-11)*.38)+worldIndex*2);
 const blocks=id<=5?1:id<=10?2:Math.min(10,2+Math.floor((id-11)/9)+worldIndex);
 return{id,world:worldIndex+1,local,size,streams,bends,scrambleMoves,rotations,blocks};
}
function makeBands(size,streams){
 const usable=size-(streams-1),base=Math.floor(usable/streams),bands=[];
 for(let i=0;i<streams;i++){
  const min=i*(base+1);
  const max=i===streams-1?size-1:min+base-1;
  bands.push([min,max]);
 }
 return bands;
}
function makeTile(uid,kind,color,mask,homeIndex,extra){
 return Object.assign({uid,kind,color,baseMask:mask,rotation:0,homeIndex,homeRotation:0,fixed:false,movable:true,active:true},extra||{});
}
function buildLevel(id){
 const meta=makeMeta(id),random=rng(0x51f15e+id*7919),board=Array(meta.size*meta.size).fill(null),bands=makeBands(meta.size,meta.streams),streamInfo=[],routes=[];
 for(let s=0;s<meta.streams;s++){
  const band=bands[s],path=pathFor(meta.size,band[0],band[1],0x9137+id*101+s*877,meta.bends+(s%2),id%8);
  routes.push(path);
  const color=COLORS[s],sourceIndex=path[0],goalIndex=path[path.length-1];
  streamInfo.push({color:color.id,name:color.name,hex:color.hex,sourceIndex,goalIndex,pathCount:path.length});
  for(let p=0;p<path.length;p++){
   const cell=path[p];
   let mask=0,inDir=-1,outDir=-1;
   if(p>0){inDir=directionBetween(cell,path[p-1],meta.size);mask|=BITS[inDir]}
   if(p<path.length-1){outDir=directionBetween(cell,path[p+1],meta.size);mask|=BITS[outDir]}
   let kind='pipe',fixed=false,active=true;
   if(p===0)kind='source';
   else if(p===path.length-1)kind='goal';
   else if(meta.world>=4&&p===Math.max(1,Math.floor(path.length*.56))&&(id%3!==0))kind='valve';
   else if(meta.world>=4&&p===Math.max(2,Math.floor(path.length*.34))&&id%2===0)kind='pump';
   if(kind==='pump')active=true;
   if(kind==='source'||kind==='goal')fixed=true;
   if(meta.world>=2&&kind==='pipe'&&p>1&&p<path.length-2&&(p+id+s)%9===0)fixed=true;
   const tile=makeTile('L'+id+'-S'+s+'-P'+p,kind,color.id,mask,cell,{fixed:fixed,movable:!fixed,inDir:kind==='valve'?inDir:undefined,outDir:kind==='valve'?outDir:undefined,active:active,stream:s,routeOrder:p});
   board[cell]=tile;
  }
 }
 // Add genuine branch networks in advanced worlds. Every branch is part of the same
 // closed colour circuit and terminates in a sealed cap, so it increases topology
 // without introducing an artificial leak or an unreachable decorative pipe.
 const branchCells=[];
 const branchCount=meta.world>=5?(id%3===0?2:1):meta.world>=3&&id%2===0?1:0;
 for(let branch=0;branch<branchCount;branch++){
  let placed=false;
  for(let attempt=0;attempt<36&&!placed;attempt++){
   const streamIndex=int(random,0,routes.length-1),path=routes[streamIndex];
   if(path.length<5)continue;
   const parentPos=int(random,1,path.length-3),parentIndex=path[parentPos],parent=board[parentIndex];
   if(!parent||parent.kind!=='pipe')continue;
   const prevDir=directionBetween(parentIndex,path[parentPos-1],meta.size);
   const nextDir=directionBetween(parentIndex,path[parentPos+1],meta.size);
   const sideDirs=[0,1,2,3].filter(d=>d!==prevDir&&d!==nextDir);
   for(let q=sideDirs.length-1;q>0;q--){const j=int(random,0,q);[sideDirs[q],sideDirs[j]]=[sideDirs[j],sideDirs[q]]}
   for(const side of sideDirs){
    const c=coords(meta.size,parentIndex);
    const branchIndex=coordsToIndex(meta.size,c.row+DIRS[side].dr,c.col+DIRS[side].dc);
    if(branchIndex<0||board[branchIndex])continue;
    const endIndex=coordsToIndex(meta.size,c.row+DIRS[side].dr*2,c.col+DIRS[side].dc*2);
    if(endIndex<0||board[endIndex])continue;
    const color=COLORS[streamIndex],branchMask=BITS[OPP[side]]|BITS[side];
    parent.baseMask|=BITS[side];parent.kind='junction';
    board[branchIndex]=makeTile('L'+id+'-S'+streamIndex+'-BR'+branch,'pipe',color.id,branchMask,branchIndex,{stream:streamIndex,routeOrder:parent.routeOrder+0.5});
    board[endIndex]=makeTile('L'+id+'-S'+streamIndex+'-CAP'+branch,'cap',color.id,BITS[OPP[side]],endIndex,{stream:streamIndex,routeOrder:parent.routeOrder+0.75});
    const trial=inspect(board,meta.size,streamInfo);
    if(trial.solved){branchCells.push(branchIndex,endIndex);placed=true;break}
    board[branchIndex]=null;board[endIndex]=null;parent.baseMask=tileMask(parent);parent.kind='pipe';
   }
  }
 }
 const pathSet=new Set(routes.flat().concat(branchCells)),blockCells=[];
 for(let b=0;b<meta.blocks;b++){
  const candidates=[];
  for(let i=0;i<board.length;i++){
   if(board[i])continue;
   const c=coords(meta.size,i);
   let distance=99;
   pathSet.forEach(p=>{const pc=coords(meta.size,p);distance=Math.min(distance,Math.abs(c.row-pc.row)+Math.abs(c.col-pc.col))});
   if(distance>=2)candidates.push(i);
  }
  if(!candidates.length)for(let i=0;i<board.length;i++)if(!board[i])candidates.push(i);
  if(!candidates.length)break;
  const cell=candidates[int(random,0,candidates.length-1)];
  board[cell]=makeTile('L'+id+'-B'+b,'block','neutral',0,cell,{fixed:true,movable:false});
  blockCells.push(cell);
 }
 const homeBoard=clone(board),scrambleLog=[];
 const moveCount=meta.scrambleMoves;
 for(let m=0;m<moveCount;m++){
  const movable=[];
  for(let i=0;i<board.length;i++){
   const tile=board[i];if(!tile||!tile.movable)continue;
   const c=coords(meta.size,i);
   const options=DIRS.map((d,k)=>({k,index:coordsToIndex(meta.size,c.row+d.dr,c.col+d.dc)})).filter(x=>x.index>=0&&board[x.index]===null);
   if(options.length)movable.push({from:i,options});
  }
  if(!movable.length)break;
  const pick=movable[int(random,0,movable.length-1)],option=pick.options[int(random,0,pick.options.length-1)];
  const tile=board[pick.from];
  board[pick.from]=null;board[option.index]=tile;
  scrambleLog.push({type:'move',uid:tile.uid,from:pick.from,to:option.index});
 }
 const eligible=[];
 for(let i=0;i<board.length;i++)if(board[i]&&board[i].movable&&board[i].kind!=='block')eligible.push(i);
 for(let r=0;r<meta.rotations;r++){
  if(!eligible.length)break;
  const at=eligible[int(random,0,eligible.length-1)],tile=board[at],steps=int(random,1,3);
  tile.rotation=mod(tile.rotation+steps,4);
  scrambleLog.push({type:'rotate',uid:tile.uid,at:at,steps:steps});
 }
 for(let i=0;i<board.length;i++){
  const tile=board[i];
  if(tile&&tile.kind==='pump'&&tile.active){tile.active=false;scrambleLog.push({type:'pump',uid:tile.uid,at:i,old:true})}
 }
 const level={
  id:id,world:meta.world,local:meta.local,size:meta.size,streams:meta.streams,bends:meta.bends,
  scrambleMoves:meta.scrambleMoves,par:Math.max(4,scrambleLog.length+2),
  worldName:WORLDS[meta.world-1].name,worldSubtitle:WORLDS[meta.world-1].subtitle,
  intro:meta.world===1?'Verbinde die Quelle mit dem Becken. Jedes Rohr muss sauber sitzen.':
   meta.world===2?'Plane deine Züge. Manche Leitungen sind verankert, andere müssen weichen.':
   meta.world===3?'Halte die Farben getrennt und führe jeden Strom zu seinem Ziel.':
   meta.world===4?'Achte auf die Flussrichtung und aktiviere die Pumpe, bevor du prüfst.':
   'Kombiniere alle Fähigkeiten. Jeder Anschluss zählt.',
  special:meta.world>=4?'Ventile und Pumpen':meta.world>=3?'Mehrere Wasserströme':meta.world>=2?'Hindernisse und Fixierungen':'Grundlagen',
  streamInfo:streamInfo,blockCells:blockCells,
  homeBoard:homeBoard,initialBoard:clone(board),scrambleLog:scrambleLog
 };
 return level;
}
function coordsToIndex(size,row,col){if(row<0||col<0||row>=size||col>=size)return-1;return indexOf(size,row,col)}
function canTravel(current,next,dir){
 if(current.kind==='valve'&&tileOut(current)!==dir)return false;
 if(next.kind==='valve'&&tileIn(next)!==OPP[dir])return false;
 if(current.kind==='pump'&&!current.active)return false;
 if(next.kind==='pump'&&!next.active)return false;
 return true;
}
function inspect(board,size,streamInfo){
 const streams=[],routes=[],mixingEdges=new Set(),openEnds=new Set(),directionEdgeSet=new Set();
 let directionErrors=0,pumpInactive=0;
 for(let i=0;i<board.length;i++){
  const tile=board[i];if(!tile||tile.color==='neutral'||tile.kind==='block')continue;
  const mask=tileMask(tile),c=coords(size,i);
  if(tile.kind==='pump'&&!tile.active)pumpInactive++;
  for(let d=0;d<4;d++){
   if(!(mask&BITS[d]))continue;
   const ni=coordsToIndex(size,c.row+DIRS[d].dr,c.col+DIRS[d].dc);
   if(ni<0){openEnds.add(i+':'+d);continue}
   const neighbor=board[ni],nmask=tileMask(neighbor);
   if(!neighbor||neighbor.kind==='block'||!(nmask&BITS[OPP[d]])){openEnds.add(i+':'+d);continue}
   if(neighbor.color!==tile.color){mixingEdges.add(Math.min(i,ni)+':'+Math.max(i,ni));continue}
   if(tile.routeOrder!==undefined&&neighbor.routeOrder!==undefined&&Math.abs(tile.routeOrder-neighbor.routeOrder)===1){
    const from=tile.routeOrder<neighbor.routeOrder?tile:neighbor;
    const to=tile.routeOrder<neighbor.routeOrder?neighbor:tile;
    const key=[from.uid,to.uid].join('>');
    if(!directionEdgeSet.has(key)){
     directionEdgeSet.add(key);
     const fromIndex=tile.routeOrder<neighbor.routeOrder?i:ni;
     const toIndex=tile.routeOrder<neighbor.routeOrder?ni:i;
     const flowDir=directionBetween(fromIndex,toIndex,size);
     if(flowDir>=0&&((from.kind==='valve'&&tileOut(from)!==flowDir)||(to.kind==='valve'&&tileIn(to)!==OPP[flowDir])))directionErrors++;
    }
   }
  }
 }
 for(const stream of streamInfo){
  const source=stream.sourceIndex,goal=stream.goalIndex,color=stream.color;
  const queue=[source],visited=new Set([source]),parent=new Map(),route=[],networkEdges=[];
  while(queue.length){
   const currentIndex=queue.shift(),current=board[currentIndex];
   if(!current||current.color!==color)continue;
   const c=coords(size,currentIndex),mask=tileMask(current);
   for(let d=0;d<4;d++){
    if(!(mask&BITS[d]))continue;
    if(current.kind==='valve'&&tileOut(current)!==d)continue;
    if(current.kind==='pump'&&!current.active)continue;
    const ni=coordsToIndex(size,c.row+DIRS[d].dr,c.col+DIRS[d].dc);
    if(ni<0||visited.has(ni))continue;
    const neighbor=board[ni];if(!neighbor||neighbor.color!==color)continue;
    if(!(tileMask(neighbor)&BITS[OPP[d]]))continue;
    if(neighbor.kind==='valve'&&tileIn(neighbor)!==OPP[d])continue;
    if(neighbor.kind==='pump'&&!neighbor.active)continue;
    visited.add(ni);parent.set(ni,currentIndex);queue.push(ni);
   }
  }
  const goals=visited.has(goal);
  if(goals){
   let step=goal;route.push(step);
   while(parent.has(step)){step=parent.get(step);route.push(step)}
   route.reverse();
  }
  for(const [child,previous] of parent.entries())networkEdges.push([previous,child]);
  const total=board.filter(t=>t&&t.color===color).length;
  const complete=goals&&visited.size===total;
  streams.push({color:color,name:stream.name,connected:goals,complete:complete,visited:visited.size,total:total,route:route});
  routes.push({color:color,name:stream.name,hex:stream.hex,route:route,edges:networkEdges});
 }
 const leaks=openEnds.size,mixing=mixingEdges.size;
 const solved=streams.length===streamInfo.length&&streams.every(s=>s.complete)&&leaks===0&&mixing===0&&directionErrors===0&&pumpInactive===0;
 let message='Noch nicht verbunden';
 if(solved)message='Alle Leitungen sind dicht. Das System läuft!';
 else if(mixing>0)message='Achtung: Unterschiedliche Wasserströme berühren sich.';
 else if(pumpInactive>0)message='Eine Pumpe ist noch nicht aktiviert.';
 else if(directionErrors>0)message='Mindestens ein Ventil sperrt die Flussrichtung.';
 else if(leaks>0)message='Es gibt noch offene oder undichte Anschlüsse.';
 else if(streams.some(s=>!s.connected))message='Mindestens ein Ziel ist noch nicht erreicht.';
 else message='Einige Rohrstücke gehören noch nicht zum geschlossenen System.';
 return{solved:solved,streams:streams,routes:routes,leaks:leaks,mixing:mixing,directionErrors:directionErrors,pumpInactive:pumpInactive,message:message};
}
function reverseScramble(level){
 const board=clone(level.initialBoard);
 for(let a=level.scrambleLog.length-1;a>=0;a--){
  const action=level.scrambleLog[a];
  if(action.type==='move'){
   const tile=board[action.to];
   if(!tile||tile.uid!==action.uid||board[action.from]!==null)return{ok:false,board:board};
   board[action.from]=tile;board[action.to]=null;
  }else if(action.type==='rotate'){
   const tile=board[action.at];
   if(!tile||tile.uid!==action.uid)return{ok:false,board:board};
   tile.rotation=mod(tile.rotation-action.steps,4);
  }else if(action.type==='pump'){
   const tile=board[action.at];
   if(!tile||tile.uid!==action.uid)return{ok:false,board:board};
   tile.active=action.old;
  }
 }
 const result=inspect(board,level.size,level.streamInfo);
 return{ok:result.solved,board:board,result:result};
}
const cache=new Map();
function getLevel(id){if(!Number.isInteger(id)||id<1||id>100)throw new Error('Unbekannte Levelnummer.');if(!cache.has(id))cache.set(id,buildLevel(id));return cache.get(id)}
function verifyAll(){
 const failures=[];
 for(let id=1;id<=100;id++){
  const level=getLevel(id),verification=reverseScramble(level);
  if(!verification.ok)failures.push({id:id,reason:verification.result?verification.result.message:'Scramble konnte nicht zurückgenommen werden.'});
 }
 return{ok:failures.length===0,total:100,failures:failures};
}
function newSession(level){
 return{id:level.id,world:level.world,size:level.size,board:clone(level.initialBoard),moves:0,hints:0,history:[],startedAt:Date.now(),lastResult:null};
}
function saveSnapshot(session){return{board:clone(session.board),moves:session.moves,hints:session.hints}}
function applyRotate(session,index){
 const tile=session.board[index];
 if(!tile||tile.fixed||tile.kind==='block'||!tile.movable)return false;
 tile.rotation=mod((tile.rotation||0)+1,4);session.moves++;session.lastResult=null;return true;
}
function applyMove(session,from,to,size){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=session.board.length||to>=session.board.length||from===to)return false;
 const tile=session.board[from];
 if(!tile||!tile.movable||tile.fixed||tile.kind==='block'||session.board[to]!==null)return false;
 session.board[to]=tile;session.board[from]=null;session.moves++;session.lastResult=null;return true;
}
function activatePump(session,index){
 const tile=session.board[index];
 if(!tile||tile.kind!=='pump'||tile.active)return false;
 tile.active=true;session.moves++;session.lastResult=null;return true;
}
function starsFor(moves,par){if(moves<=par)return 3;if(moves<=Math.ceil(par*1.5))return 2;return 1}
function findHint(level,session){
 const board=session.board;
 for(let i=0;i<board.length;i++){
  const tile=board[i];if(!tile||tile.kind!=='pump'||tile.active)continue;
  return{index:i,text:'Die Pumpe muss aktiviert werden, bevor der Wasserfluss starten kann.'};
 }
 for(let i=0;i<board.length;i++){
  const tile=board[i];if(!tile||!tile.movable||tile.fixed)continue;
  if(tile.rotation!==tile.homeRotation&&i===tile.homeIndex)return{index:i,text:'Dieses Rohr sitzt bereits richtig. Drehe es, bis seine Anschlüsse zur Leitung passen.'};
 }
 for(let i=0;i<board.length;i++){
  const tile=board[i];if(!tile||!tile.movable||tile.fixed)continue;
  if(i!==tile.homeIndex){
   const target=tile.homeIndex;
   if(target>=0&&board[target]===null&&adjacent(i,target,level.size)){
    const a=coords(level.size,i),b=coords(level.size,target);
    const direction=b.row<a.row?'oben':b.row>a.row?'unten':b.col<a.col?'links':'rechts';
    return{index:i,target:target,text:'Verschiebe das markierte Rohr ein Feld nach '+direction+'.'};
   }
   return{index:i,target:target,text:'Dieses Rohr gehört an eine andere Stelle. Schaffe zuerst einen freien Weg zu seinem Zielfeld.'};
  }
 }
 for(let i=0;i<board.length;i++){
  const tile=board[i];if(tile&&tile.movable&&!tile.fixed&&tile.rotation!==tile.homeRotation)return{index:i,text:'Prüfe die Ausrichtung dieses Rohrstücks. Ein Anschluss zeigt noch in die falsche Richtung.'};
 }
 return{index:-1,text:'Prüfe die Anschlüsse direkt an der Quelle und am Ziel. Jede Verbindung braucht ein Gegenstück.'};
}
function worldProgress(progress,world){
 let count=0;const start=(world-1)*20+1;
 for(let id=start;id<start+20;id++)if(progress.completed&&progress.completed[id])count++;
 return count;
}
global.PipeEngine={
 DIRS:DIRS,OPP:OPP,BITS:BITS,COLORS:COLORS,WORLDS:WORLDS,
 getLevel:getLevel,inspect:inspect,verifyAll:verifyAll,newSession:newSession,
 saveSnapshot:saveSnapshot,applyRotate:applyRotate,applyMove:applyMove,
 activatePump:activatePump,starsFor:starsFor,findHint:findHint,
 worldProgress:worldProgress,clone:clone,tileMask:tileMask,coords:coords,
 coordsToIndex:coordsToIndex,adjacent:adjacent
};
})(window);