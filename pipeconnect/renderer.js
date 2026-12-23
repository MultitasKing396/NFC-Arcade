(function(global){
'use strict';
const E=global.PipeEngine,D=[[0,-1],[1,0],[0,1],[-1,0]],PI=Math.PI,TAU=PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),ease=t=>1-Math.pow(1-t,3);
const palette={
 straight:['#102b4d','#185b97','#339be1','#a8e7ff'],elbow:['#11382a','#247340','#4ec56c','#c3f6ad'],tee:['#4b1b1b','#a53930','#eb624e','#ffceb4'],cross:['#37234d','#7844a0','#b77be8','#efc2ff'],cap:['#28333d','#52677c','#9bb4c9','#edf7fc'],source:['#09172f','#133b72','#2763c5','#a5d6ff'],goal:['#60471b','#b58539','#eccc6c','#fff0ad']};
const streams=Object.fromEntries(E.COLORS.map(c=>[c.id,c.css]));
function kind(t){if(t.kind==='source'||t.kind==='goal')return t.kind;const m=t.baseMask,n=D.filter((_,i)=>m&(1<<i)).length;return n===4?'cross':n===3?'tee':n===2?(m===5||m===10?'straight':'elbow'):'cap'}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
function stroke(c,p,w,col,cap='round'){c.beginPath();p(c);c.lineJoin='round';c.lineCap=cap;c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function circ(c,x,y,r,fill,edge){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke()}}
function grad(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
function metal(c,x,y,r,dark,mid,light){let g=c.createRadialGradient(x-r*.28,y-r*.4,r*.06,x,y,r);g.addColorStop(0,light);g.addColorStop(.33,mid);g.addColorStop(.72,mid);g.addColorStop(1,dark);return g}
function screw(c,x,y,r){circ(c,x,y+r*.13,r,'#0b1115');circ(c,x,y,r,metal(c,x,y,r,'#495660','#bac2c2','#f8f6df'),'#2d3539');stroke(c,p=>{p.moveTo(x-r*.48,y+r*.3);p.lineTo(x+r*.48,y-r*.3)},Math.max(.7,r*.21),'#39444b','butt')}
const reduce=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const streamColor=r=>typeof r.hex==='number'?'#'+r.hex.toString(16).padStart(6,'0'):(r.hex||streams[r.color]||'#7cdeff');
function line(mask,r){
 const ds=D.filter((_,i)=>mask&(1<<i));
 if(ds.length===2){let [a,b]=ds;if(a[0]+b[0]===0&&a[1]+b[1]===0)return p=>{p.moveTo(a[0]*r,a[1]*r);p.lineTo(b[0]*r,b[1]*r)};
 return p=>{p.moveTo(a[0]*r,a[1]*r);p.lineTo(a[0]*r*.56,a[1]*r*.56);p.quadraticCurveTo(0,0,b[0]*r*.56,b[1]*r*.56);p.lineTo(b[0]*r,b[1]*r)};
 }return p=>{for(let d of ds){p.moveTo(0,0);p.lineTo(d[0]*r,d[1]*r)}};
}
class Board{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.state=null;this.analysis=null;this.snapshot=new Map();this.animations=new Map();this.spriteCache=new Map();this.selected=-1;this.highlight=-1;this.paused=true;this.frame=0;this.last=0;this.drag=null;this.celebrate=0;this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(canvas);canvas.addEventListener('pointerdown',e=>this.down(e));canvas.addEventListener('pointermove',e=>this.move(e));canvas.addEventListener('pointerup',e=>this.up(e));canvas.addEventListener('pointercancel',()=>this.cancelDrag());}
 resume(){this.paused=false;this.resize();if(!this.frame)this.loop(performance.now())}
 pause(){this.paused=true;cancelAnimationFrame(this.frame);this.frame=0;this.drag=null}
 loop(t){this.frame=0;if(this.paused)return;if(t-this.last>22&&(!reduce()||this.animations.size)){this.last=t;this.draw(t/1000)}this.frame=requestAnimationFrame(n=>this.loop(n))}
 resize(){let r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;let d=Math.min(devicePixelRatio||1,2.5),changed=this.w!==r.width||this.h!==r.height||this.d!==d;this.w=r.width;this.h=r.height;this.d=d;if(changed){this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.c.setTransform(d,0,0,d,0,0);this.staticBg=null;this.spriteCache.clear()}this.draw()}
 renderBoard(s,a){let now=performance.now()/1000,old=this.snapshot;this.state=s;this.analysis=a;this.highlight=-1;this.snapshot=new Map(s.board.flatMap((t,i)=>t?[[t.uid||'hero'+i,{i,rot:t.rotation||0}]]:[]));
 if(this.levelId!==s.id||this.size!==s.size){this.animations.clear();this.staticBg=null;old=new Map()}this.levelId=s.id;this.size=s.size;
 if(!reduce())s.board.forEach((t,i)=>{if(!t)return;let prev=old.get(t.uid||'hero'+i);if(!prev)return;let rotation=t.rotation||0;if(prev.i!==i||prev.rot!==rotation){let delta=(rotation-prev.rot+4)%4;delta=delta===3?-1:delta;let from=this.releaseFrom?.i===prev.i?this.releaseFrom.xy:null;this.animations.set(t.uid,{start:now,duration:prev.i!==i?.24:.2,fromIndex:prev.i,to:i,fromPoint:from,angle:-delta*PI/2})}});
 this.releaseFrom=null;this.draw(now)}
 setSelected(i){this.selected=i;this.draw()}
 setHint(i){this.highlight=i;this.draw()}
 clearFlow(){this.analysis=null;this.snapshot.clear();this.animations.clear();this.celebrate=0}
 geometry(){const n=this.state.size,s=Math.min((this.w-40)/n,(this.h-66)/n),ox=(this.w-n*s)/2,oy=(this.h-n*s)/2-1;return{n,s,ox,oy}}
 center(i,g){return[g.ox+(i%g.n+.5)*g.s,g.oy+(Math.floor(i/g.n)+.5)*g.s]}
 point(e){let r=this.canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
 hit(p){if(!this.state)return-1;let{n,s,ox,oy}=this.geometry(),x=Math.floor((p[0]-ox)/s),y=Math.floor((p[1]-oy)/s);return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1}
 down(e){if(!this.state||this.paused||!e.isPrimary)return;const p=this.point(e),i=this.hit(p);if(i<0||!this.state.board[i])return;this.drag={i,p,xy:p,target:i,moved:false};this.canvas.setPointerCapture?.(e.pointerId);e.preventDefault()}
 move(e){if(!this.drag)return;let p=this.point(e),d=this.drag;if(Math.hypot(p[0]-d.p[0],p[1]-d.p[1])>7&&this.state.board[d.i]?.movable&&!this.state.board[d.i]?.fixed)d.moved=true;d.xy=p;d.target=this.hit(p);this.draw()}
 cancelDrag(){if(this.drag?.moved&&!reduce()){let d=this.drag,t=this.state.board[d.i];this.animations.set(t.uid,{start:performance.now()/1000,duration:.22,fromIndex:d.i,to:d.i,fromPoint:d.xy,angle:0})}this.drag=null;this.draw()}
 up(e){if(!this.drag)return;let d=this.drag,target=this.hit(this.point(e));if(d.moved){if(target>=0&&target!==d.i&&!this.state.board[target]){this.releaseFrom={i:d.i,xy:d.xy};this.drag=null;this.onDrag?.(d.i,target);this.releaseFrom=null}else{this.cancelDrag();if(target!==d.i)this.onInvalidDrop?.()}}else{this.drag=null;this.onTap?.(d.i)}}
 background(g){let key=[g.n,g.s,this.w,this.h].join('|');if(this.staticBg?.key===key)return this.staticBg.canvas;const canvas=document.createElement('canvas'),d=this.d||1;canvas.width=Math.ceil(this.w*d);canvas.height=Math.ceil(this.h*d);const c=canvas.getContext('2d');c.scale(d,d);let{n,s,ox,oy}=g,w=n*s;
 const x=ox-16,y=oy-16,W=w+32;
 // Heavy machined housing: sidewall, top rim, ground grain, bevels and recessed gasket.
 c.shadowColor='#000d';c.shadowBlur=14;c.shadowOffsetY=10;rr(c,x,y+7,W,W+6,15);c.fillStyle='#11191e';c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
 rr(c,x,y+3,W,W+7,15);c.fillStyle=grad(c,x,y,x+W,y+W,[[0,'#2d3334'],[.32,'#454e50'],[.82,'#1c2528'],[1,'#0d1315']]);c.fill();
 rr(c,x,y,W,W,13);c.fillStyle=grad(c,x,y,x+W,y+W,[[0,'#c0c6ba'],[.12,'#8a9490'],[.23,'#4d5b5e'],[.42,'#546469'],[.65,'#8d9690'],[.83,'#4d5c5e'],[1,'#222e34']]);c.fill();c.save();c.clip();
 // Deterministic fine brushing keeps the housing from looking like plastic.
 let seed=8731;for(let j=0;j<620;j++){seed=(seed*1664525+1013904223)>>>0;let X=x+(seed%1000)/1000*W;seed=(seed*1664525+1013904223)>>>0;let Y=y+(seed%1000)/1000*W,len=2+(seed%19);stroke(c,p=>{p.moveTo(X,Y);p.lineTo(X+len,Y+len*.18)},.55,j%4===0?'#e1e9db35':'#14212625','butt')}
 c.restore();c.strokeStyle='#c0cbc1';c.lineWidth=.9;c.stroke();
 rr(c,x+3,y+3,W-6,W-6,11);c.strokeStyle='#27383d';c.lineWidth=1.5;c.stroke();rr(c,x+5,y+5,W-10,W-10,9);c.strokeStyle='#b8c2b488';c.lineWidth=1;c.stroke();
 rr(c,ox-4,oy-4,w+8,w+8,7);c.fillStyle='#111b20';c.fill();c.strokeStyle='#c4cec245';c.lineWidth=1;c.stroke();
 for(let [X,Y] of [[x+8,y+8],[x+W-8,y+8],[x+8,y+W-8],[x+W-8,y+W-8]])screw(c,X,Y,4.2);
 for(let i=0;i<5;i++){let X=x+W*.5+(i-2)*9;stroke(c,p=>{p.moveTo(X-2.7,y+7);p.lineTo(X+2.7,y+7)},1.25,'#1d3035','butt');stroke(c,p=>{p.moveTo(X-2.7,y+W-7);p.lineTo(X+2.7,y+W-7)},1.25,'#1d3035','butt')}
  for(let i=0;i<n*n;i++){let [X,Y]=this.center(i,g),r=s*.469;rr(c,X-r,Y-r,r*2,r*2,s*.091);c.fillStyle=grad(c,X,Y-r,X,Y+r,[[0,'#101b25'],[.47,'#273842'],[1,'#334751']]);c.fill();c.strokeStyle='#708189';c.lineWidth=.8;c.stroke();rr(c,X-r+1.5,Y-r+1.5,r*2-3,r*2-3,s*.08);c.strokeStyle='#0c161b';c.lineWidth=1;c.stroke();c.fillStyle='#61778340';for(let j of [-1,1])for(let k of [-1,1])circ(c,X+j*r*.72,Y+k*r*.72,Math.max(.5,s*.017),'#748a8c45');circ(c,X,Y,Math.max(.8,s*.027),'#17242b','#5b717a70')}
 this.staticBg={key,canvas};return canvas}
 sprite(t,s){let k=[kind(t),E.tileMask(t),t.kind,t.fixed,t.color,this.state.multi?1:0,s].join('|');if(this.spriteCache.has(k))return this.spriteCache.get(k);const d=this.d||1,box=s*1.35,canvas=document.createElement('canvas');canvas.width=Math.ceil(box*d);canvas.height=Math.ceil(box*d);let c=canvas.getContext('2d');c.scale(d,d);c.translate(box/2,box/2);const r=s*.492,w=s*.36,mask=E.tileMask(t),type=kind(t),ds=D.filter((_,i)=>mask&(1<<i)),[dark,mid,br,light]=palette[type];
 if(t.kind==='block'){let a=s*.34;rr(c,-a,-a+3,2*a,2*a,s*.08);c.fillStyle='#111b22';c.fill();rr(c,-a,-a,2*a,2*a,s*.08);c.fillStyle=grad(c,-a,-a,a,a,[[0,'#9b9180'],[.35,'#53534e'],[1,'#282e30']]);c.fill();c.strokeStyle='#b8ad96';c.lineWidth=.9;c.stroke();c.save();c.clip();for(let j=-4;j<5;j++)stroke(c,p=>{p.moveTo(-a+j*s*.18,a);p.lineTo(a+j*s*.18,-a)},s*.055,'#e1c76b55','butt');c.restore();for(let [x,y] of [[-a*.72,-a*.72],[a*.72,a*.72]])screw(c,x,y,s*.045);this.spriteCache.set(k,canvas);return canvas}
 let path=line(mask,r);
 // Shadow and shaded cylindrical body, built from nested, offset highlights.
 c.shadowColor='#000b';c.shadowBlur=s*.085;c.shadowOffsetY=s*.09;stroke(c,path,w+s*.045,'#02080c');c.shadowBlur=0;c.shadowOffsetY=0;
 stroke(c,path,w+s*.012,dark);stroke(c,path,w*.89,mid);
 c.save();c.translate(-s*.018,-s*.035);stroke(c,path,w*.71,br);stroke(c,path,w*.55,br);c.translate(-s*.016,-s*.024);stroke(c,path,w*.19,light);c.restore();
 // Two-sided tapered pipe flanges with single bright bevel, dark inner seam, visible round opening.
 for(let v of ds){let px=v[0]*r*.88,py=v[1]*r*.88;c.save();c.translate(px,py);c.rotate(Math.atan2(v[1],v[0]));let fw=s*.12,fh=w*1.25;rr(c,-fw*.5,-fh*.5,fw,fh,s*.033);c.fillStyle=grad(c,0,-fh/2,0,fh/2,[[0,light],[.18,br],[.46,mid],[.83,dark],[1,mid]]);c.fill();c.strokeStyle=dark;c.lineWidth=Math.max(.6,s*.014);c.stroke();stroke(c,p=>{p.moveTo(-fw*.27,-fh*.41);p.lineTo(-fw*.27,fh*.38)},Math.max(.6,s*.015),light,'butt');stroke(c,p=>{p.moveTo(fw*.31,-fh*.36);p.lineTo(fw*.31,fh*.37)},Math.max(.7,s*.019),dark,'butt');c.restore()}
 if(type==='source'||type==='goal'){let rad=s*.28;circ(c,0,s*.035,rad,'#050a0d');circ(c,0,0,rad,metal(c,0,0,rad,dark,mid,light),dark);circ(c,0,0,rad*.77,grad(c,-rad,-rad,rad,rad,[[0,dark],[.7,mid],[1,br]]),light);circ(c,0,0,rad*.62,dark);c.fillStyle=light;c.font='900 '+Math.max(9,s*.19)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(type==='source'?'S':'Z',0,.5);for(let a of [PI/4,PI*1.25])screw(c,Math.cos(a)*rad*.88,Math.sin(a)*rad*.88,s*.033)}
 else if(type==='cap'){circ(c,0,0,s*.225,metal(c,0,0,s*.225,dark,mid,light),dark);circ(c,0,0,s*.12,mid,dark)}
 else if(type==='cross'||type==='tee'){circ(c,0,0,s*.18,metal(c,0,0,s*.18,dark,mid,light),dark);circ(c,0,0,s*.095,mid)}
 if(t.fixed&&t.kind!=='source'&&t.kind!=='goal'){screw(c,-s*.32,s*.32,s*.055)}
 if(this.state.multi&&t.color){let col=streams[t.color]||'#e3f2f4';circ(c,s*.25,s*.25,s*.065,'#14212a',col);circ(c,s*.25,s*.25,s*.038,col)}
 this.spriteCache.set(k,canvas);return canvas}
 drawTile(t,x,y,s,alpha=1,angle=0){const c=this.c,sp=this.sprite(t,s),box=s*1.35;c.save();c.globalAlpha=alpha;c.translate(x,y);if(angle)c.rotate(angle);c.drawImage(sp,-box/2,-box/2,box,box);c.restore()}
 arrow(x,y,dx,dy,a,col){stroke(this.c,p=>{p.moveTo(x-dx*a-dy*a*.7,y-dy*a+dx*a*.7);p.lineTo(x,y);p.lineTo(x-dx*a+dy*a*.7,y-dy*a-dx*a*.7)},Math.max(1,a*.32),col)}
 draw(time=performance.now()/1000){if(!this.state||!this.w||!this.h)return;let c=this.c,g=this.geometry(),{n,s}=g;c.clearRect(0,0,this.w,this.h);c.drawImage(this.background(g),0,0,this.w,this.h);let active=this.drag?.moved?this.drag.target:this.selected;
 if(active>=0){let[x,y]=this.center(active,g),valid=this.drag?.moved?!this.state.board[active]:true;rr(c,x-s*.452,y-s*.452,s*.904,s*.904,s*.09);c.fillStyle=valid?'#79ded12c':'#f77d4928';c.fill();c.strokeStyle=valid?'#9ae6d5':'#e5a078';c.lineWidth=1.5;c.stroke()}
 if(this.highlight>=0){let[x,y]=this.center(this.highlight,g);rr(c,x-s*.44,y-s*.44,s*.88,s*.88,s*.08);c.strokeStyle='#ffdc87';c.lineWidth=2;c.setLineDash([5,4]);c.stroke();c.setLineDash([])}
 let moving=new Set();
 this.state.board.forEach((t,i)=>{if(!t)return;let [x,y]=this.center(i,g),a=this.animations.get(t.uid),angle=0;if(a){let d=clamp((time-a.start)/a.duration,0,1);if(d>=1)this.animations.delete(t.uid);else{moving.add(i);let [X,Y]=a.fromPoint||this.center(a.fromIndex,g),f=ease(d);x=X+(x-X)*f;y=Y+(y-Y)*f;angle=a.angle*(1-f)}}this.drawTile(t,x,y,s,this.drag?.moved&&i===this.drag.i ? .25 : 1,angle)});
 // The flow is rendered along the actual directed network, not through the middle of disconnected pipes.
 const blocked=i=>moving.has(i)||(this.drag?.moved&&this.drag.i===i);
 for(let route of this.analysis?.routes||[]){const col=streamColor(route),edges=(route.flowEdges||route.edges||[]).filter(([a,b])=>!blocked(a)&&!blocked(b));let ports=new Map();for(let[a,b] of edges){let dx=b%n-a%n,dy=Math.floor(b/n)-Math.floor(a/n),dir=D.findIndex(d=>d[0]===dx&&d[1]===dy);if(dir<0)continue;ports.set(a,(ports.get(a)||0)|(1<<dir));ports.set(b,(ports.get(b)||0)|(1<<((dir+2)%4)))}
 for(let [i,mask] of ports){let [x,y]=this.center(i,g),t=this.state.board[i];if(!t)continue;c.save();c.translate(x,y);const isPort=t.kind==='source'||t.kind==='goal',r=s*.49,path=isPort?p=>{for(let v of D.filter((_,j)=>mask&(1<<j))){p.moveTo(v[0]*s*.29,v[1]*s*.29);p.lineTo(v[0]*r,v[1]*r)}}:line(mask,r);
 stroke(c,path,s*.1,'#0a1a1f77');c.globalAlpha=.7;stroke(c,path,s*.058,col);c.globalAlpha=.9;c.setLineDash([s*.07,s*.12]);c.lineDashOffset=reduce()?0:-time*s*.8;stroke(c,path,s*.025,'#e6ffff','round');c.restore()}
 for(let[a,b] of edges){let [x,y]=this.center(a,g),[X,Y]=this.center(b,g),dx=(X-x)/s,dy=(Y-y)/s;let f=reduce()?.5:.34+((time*1.1+a*.15)%1)*.32;this.arrow(x+(X-x)*f,y+(Y-y)*f,dx,dy,s*.08,'#e9ffff')}
 for(let l of route.leaks||[]){if(blocked(l.index))continue;let[x,y]=this.center(l.index,g),v=D[l.dir];for(let j=0;j<3;j++){let f=reduce()?.25:(time*1.7+j*.33+l.index*.1)%1,side=(j-1)*s*.035*(f+.3);c.globalAlpha=1-f*.78;circ(c,x+v[0]*s*(.47+f*.23)+v[1]*side,y+v[1]*s*(.47+f*.23)-v[0]*side,s*.04*(1-f*.4),col);c.globalAlpha=1}}}
 // Source/goal direction remains visible whether water is connected or not.
 this.state.board.forEach((t,i)=>{if(!t||!['source','goal'].includes(t.kind))return;let[x,y]=this.center(i,g),v=D.find((_,j)=>E.tileMask(t)&(1<<j));if(v){let f=t.kind==='source'?1:-1;this.arrow(x+v[0]*s*.36,y+v[1]*s*.36,v[0]*f,v[1]*f,s*.08,palette[t.kind][3])}});
 if(this.drag?.moved){let d=this.drag,t=this.state.board[d.i];this.drawTile(t,d.xy[0],d.xy[1]-s*.09,s*1.06,.96)}
 if(this.celebrate>time){let a=clamp((this.celebrate-time)/.7,0,1);c.globalAlpha=a*.35;c.fillStyle='#a6ffe3';rr(c,g.ox-3,g.oy-3,n*s+6,n*s+6,10);c.fill();c.globalAlpha=1}
 }
 playCelebration(){this.celebrate=performance.now()/1000+.7;return new Promise(r=>setTimeout(r,reduce()?0:720))}
}
class Hero extends Board{
 constructor(c){super(c);const n=5,b=Array(n*n).fill(null),path=[10,11,6,7,8,13,14],mask=[2,9,6,10,12,3,8];path.forEach((i,j)=>b[i]={uid:'h'+i,kind:j===0?'source':j===path.length-1?'goal':'pipe',baseMask:mask[j],rotation:0,color:'aqua'});[0,1,3,4,16,17,19,21,23,24].forEach((i,j)=>b[i]={uid:'h'+i,kind:'pipe',baseMask:[5,3,7,15,10,6,11][j%7],rotation:j%4,color:'aqua'});this.renderBoard({size:n,board:b},{routes:[{hex:'#53e9ff',flowEdges:path.slice(1).map((i,j)=>[path[j],i]),leaks:[]}]})}down(){}move(){}up(){}
}
global.PipeVisuals={Board,Hero};
})(window);
