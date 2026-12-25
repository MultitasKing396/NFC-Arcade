(function(global){
'use strict';
const E=global.PipeEngine,F=global.PipeFlow,D=[[0,-1],[1,0],[0,1],[-1,0]],PI=Math.PI,TAU=PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),ease=t=>1-Math.pow(1-t,3);
const palette={
 straight:['#092a4e','#1069ad','#219cec','#b5eeff'],elbow:['#0b3823','#168642','#36d66a','#ceffbe'],tee:['#501616','#b9312b','#f95543','#ffd0b6'],cross:['#392051','#8044b8','#b778f5','#ead0ff'],cap:['#282f3a','#52677c','#a0b7c8','#e3edf2'],source:['#071125','#122d60','#2056a0','#9ac9ff'],goal:['#584112','#ba8f24','#ffda65','#fff6c1']};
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
// Build a lit surface once per cached sprite. Distances are in tile units.
function pipeBody(c,mask,s,colors,ds){
 const size=Math.min(224,Math.ceil(s*c.getTransform().a)),layer=document.createElement('canvas');
 layer.width=layer.height=size;
 const ctx=layer.getContext('2d'),img=ctx.createImageData(size,size),out=img.data;
 const base=[1,3,5].map(i=>parseInt(colors[2].slice(i,i+2),16));
 const sx=Number(!!(mask&2))-Number(!!(mask&8)),sy=Number(!!(mask&4))-Number(!!(mask&1));
 const bend=ds.length===2&&sx&&sy;
 function distance(x,y){
  if(bend){
   // Tangent quarter torus, with straight runs into both sockets.
   const u=.275-x*sx,v=.275-y*sy;
   return Math.sqrt(Math.max(0,u)**2+Math.max(0,v)**2)-.275;
  }
  if(ds.length===2)return mask===5?x:y;
  if(ds.length===1)return ds[0][0]?y:x;
  // Smooth union at the saddle of a tee or four-way fitting.
  const a=Math.abs(x),b=Math.abs(y);
  if(x*sx<0)return a;
  if(y*sy<0)return b;
  return Math.min(a,b)-Math.max(0,.125-Math.abs(a-b))**2/.5;
 }
 const R=.212,h=1/size;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(i+.5)*h-.5,y=(j+.5)*h-.5,extent=Math.max(Math.abs(x),Math.abs(y));
  if(extent>.46||ds.length===1&&x*sx+y*sy<0)continue;
  const u=distance(x,y)/R;
  if(Math.abs(u)>1)continue;
  const nx=u*(distance(x+h,y)-distance(x-h,y))/(2*h);
  const ny=u*(distance(x,y+h)-distance(x,y-h))/(2*h);
  const z=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
  const key=Math.max(0,.76*z-.42*nx-.53*ny);
  // Soft fill and a second reflection on the underside of polished enamel.
  const fill=Math.max(0,.28*z+.62*nx+.75*ny);
  const shade=.08+1.04*key+.15*z+.21*fill;
  // Long softbox reflection, narrow white glint and cool bounce at the rim.
  const band=nx+ny+.43*z;
  const bounce=nx+ny-.96*z;
  const shine=(.25*Math.exp(-11*band*band)+.35*Math.exp(-220*band*band)
    +.23*Math.exp(-78*bounce*bounce))*z;
  const rim=Math.exp(-70*(z-.39)**2)*.23;
  const contact=1-.35*clamp((extent-.284)/.085,0,1);
  const k=4*(j*size+i);
  for(let m=0;m<3;m++)out[k+m]=contact*(base[m]*shade*(1-shine*.28)+(base[m]*.66+255*.34)*shine+rim*(base[m]*.7+50));
  out[k+3]=255*clamp((1-Math.abs(u))*R*size,0,1);
 }
 ctx.putImageData(img,0,0);
 // Paint the physical underside as a separate casting, not a flat white rim.
 const underside=document.createElement('canvas');underside.width=underside.height=size;
 const under=underside.getContext('2d');under.drawImage(layer,0,0);under.globalCompositeOperation='source-in';
 under.fillStyle=colors[0];under.fillRect(0,0,size,size);
 c.save();c.shadowColor='#000b';c.shadowBlur=size*.065;c.shadowOffsetY=size*.06;c.shadowOffsetX=size*.02;
 c.drawImage(underside,-s/2+s*.01,-s/2+s*.037,s,s);c.restore();
 c.drawImage(layer,-s/2,-s/2,s,s);
}
function socket(c,v,s,[dark,mid,br,light]){
 c.save();c.rotate(Math.atan2(v[1],v[0]));c.scale(s,s);
 const sign=v[0]||-v[1];
 function ring(x,end,r,stops){
  c.beginPath();c.moveTo(x,-r);c.lineTo(end,-r);
  c.bezierCurveTo(end-.055,-r,end-.055,r,end,r);
  c.lineTo(x,r);c.bezierCurveTo(x-.055,r,x-.055,-r,x,-r);
  c.fillStyle=grad(c,0,-r*sign,0,r*sign,stops);c.fill();
 }
 // Recessed gasket, flared shoulder and machined collar.
 ring(.292,.368,.21,[[0,dark],[.22,br],[.52,mid],[.9,dark],[1,mid]]);
 ring(.32,.357,.219,[[0,'#11181e'],[.25,'#647888'],[.45,'#202931'],[.9,'#080e14'],[1,'#415667']]);
 ring(.353,.5,.205,[[0,dark],[.3,mid],[.72,'#07111a'],[1,dark]]);
 ring(.374,.5,.226,[[0,dark],[.07,br],[.23,light],[.32,br],[.52,mid],[.83,dark],[.94,br],[1,dark]]);
 ring(.39,.441,.236,[[0,'#14222b'],[.1,'#69818e'],[.23,'#dae9e9'],[.35,'#b3c2c7'],[.48,'#53636a'],[.78,'#17252c'],[.94,'#718992'],[1,'#18262e']]);
 ring(.445,.465,.225,[[0,mid],[.22,light],[.43,br],[.77,dark],[1,mid]]);
 c.restore();
}
class Board{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.state=null;this.analysis=null;this.snapshot=new Map();this.animations=new Map();this.spriteCache=new Map();this.selected=-1;this.highlight=-1;this.paused=true;this.frame=0;this.last=0;this.drag=null;this.celebrate=0;this.interactive=true;this.flowPlans=[];this.wetTimes=new Map();this.lastWet=new Set();this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(canvas);canvas.addEventListener('pointerdown',e=>this.down(e));canvas.addEventListener('pointermove',e=>this.move(e));canvas.addEventListener('pointerup',e=>this.up(e));canvas.addEventListener('pointercancel',()=>this.cancelDrag());}
 resume(){this.paused=false;this.resize();if(!this.frame)this.loop(performance.now())}
 pause(){this.paused=true;cancelAnimationFrame(this.frame);this.frame=0;this.drag=null}
 loop(t){this.frame=0;if(this.paused)return;if(t-this.last>22&&(!reduce()||this.animations.size)){this.last=t;this.draw(t/1000)}this.frame=requestAnimationFrame(n=>this.loop(n))}
 resize(){let r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;let d=Math.min(devicePixelRatio||1,2.5),changed=this.w!==r.width||this.h!==r.height||this.d!==d;this.w=r.width;this.h=r.height;this.d=d;if(changed){this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.c.setTransform(d,0,0,d,0,0);this.staticBg=null;this.spriteCache.clear()}this.draw()}
 renderBoard(s,a){let now=performance.now()/1000,old=this.snapshot;this.state=s;this.analysis=a;this.flowPlans=F.build(s.board,s.size,a);this.highlight=-1;this.snapshot=new Map(s.board.flatMap((t,i)=>t?[[t.uid||'hero'+i,{i,rot:t.rotation||0}]]:[]));
 if(this.levelId!==s.id||this.size!==s.size){this.animations.clear();this.staticBg=null;this.wetTimes.clear();this.lastWet.clear();old=new Map()}this.levelId=s.id;this.size=s.size;
 if(!reduce())s.board.forEach((t,i)=>{if(!t)return;let prev=old.get(t.uid||'hero'+i);if(!prev)return;let rotation=t.rotation||0;if(prev.i!==i||prev.rot!==rotation){let delta=(rotation-prev.rot+4)%4;delta=delta===3?-1:delta;let from=this.releaseFrom?.i===prev.i?this.releaseFrom.xy:null,a=this.animations.get(t.uid),oldAngle=a? a.angle*(1-ease(clamp((now-a.start)/a.duration,0,1))):0;this.animations.set(t.uid,{start:now,duration:prev.i!==i?.28:.24,fromIndex:prev.i,to:i,fromPoint:from,angle:-delta*PI/2+oldAngle})}});
 this.releaseFrom=null;this.draw(now)}
 setSelected(i){this.selected=i;this.draw()}
 setHint(i){this.highlight=i;this.draw()}
 clearFlow(){this.analysis=null;this.snapshot.clear();this.animations.clear();this.wetTimes.clear();this.lastWet.clear();this.celebrate=0;this.celebrateStart=0}
 geometry(){const n=this.state.size,s=Math.min((this.w-40)/n,(this.h-66)/n),ox=(this.w-n*s)/2,oy=(this.h-n*s)/2-1;return{n,s,ox,oy}}
 center(i,g){return[g.ox+(i%g.n+.5)*g.s,g.oy+(Math.floor(i/g.n)+.5)*g.s]}
 point(e){let r=this.canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
 hit(p){if(!this.state)return-1;let{n,s,ox,oy}=this.geometry(),x=Math.floor((p[0]-ox)/s),y=Math.floor((p[1]-oy)/s);return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1}
 down(e){if(!this.state||this.paused||!this.interactive||!e.isPrimary)return;const p=this.point(e),i=this.hit(p);if(i<0||!this.state.board[i])return;this.drag={i,p,xy:p,target:i,moved:false};this.canvas.setPointerCapture?.(e.pointerId);e.preventDefault()}
 move(e){if(!this.drag)return;let p=this.point(e),d=this.drag;if(Math.hypot(p[0]-d.p[0],p[1]-d.p[1])>7&&this.state.board[d.i]?.movable&&!this.state.board[d.i]?.fixed)d.moved=true;d.xy=p;d.target=this.hit(p);this.draw()}
 cancelDrag(){if(this.drag?.moved&&!reduce()){let d=this.drag,t=this.state.board[d.i];this.animations.set(t.uid,{start:performance.now()/1000,duration:.22,fromIndex:d.i,to:d.i,fromPoint:d.xy,angle:0})}this.drag=null;this.draw()}
 up(e){if(!this.drag)return;let d=this.drag,target=this.hit(this.point(e));if(d.moved){if(target>=0&&target!==d.i&&!this.state.board[target]){this.releaseFrom={i:d.i,xy:d.xy};this.drag=null;this.onDrag?.(d.i,target);this.releaseFrom=null}else{this.cancelDrag();if(target!==d.i)this.onInvalidDrop?.()}}else{this.drag=null;this.onTap?.(d.i)}}
 background(g){let key=[g.n,g.s,this.w,this.h].join('|');if(this.staticBg?.key===key)return this.staticBg.canvas;const canvas=document.createElement('canvas'),d=this.d||1;canvas.width=Math.ceil(this.w*d);canvas.height=Math.ceil(this.h*d);const c=canvas.getContext('2d');c.scale(d,d);let{n,s,ox,oy}=g,w=n*s;
 const x=ox-16,y=oy-16,W=w+32,accent=E.WORLDS[(this.state.world||1)-1]?.accent||'#24d8ff';
 // On taller displays the machine is mounted to real-looking chassis rails rather than floating in empty space.
 if(y>54){const railY=y-35,railW=W-20,left=x+10;rr(c,left,railY,railW,16,5);c.fillStyle=grad(c,left,railY,left,railY+16,[[0,'#909b8c55'],[.32,'#33433f'],[1,'#172728']]);c.fill();c.strokeStyle='#9da99c42';c.lineWidth=1;c.stroke();for(let X of [left+8,left+railW-8])screw(c,X,railY+8,3.8);for(let X of [left+28,left+railW-28]){rr(c,X-5,railY+12,10,26,3);c.fillStyle=grad(c,X-5,0,X+5,0,[[0,'#4e625e'],[.33,'#8e9b90'],[1,'#243838']]);c.fill();c.strokeStyle='#647770';c.stroke();screw(c,X,railY+17,2.4)}for(let j=0;j<11;j++){let X=left+railW*.5+(j-5)*7;stroke(c,p=>{p.moveTo(X,railY+4);p.lineTo(X,railY+12)},2,'#192b2e','butt')}}
 const floorSpace=this.h-(y+W);if(floorSpace>44){const railY=y+W+16,railW=W*.65,left=x+(W-railW)/2;rr(c,left,railY,railW,11,4);c.fillStyle=grad(c,left,railY,left,railY+11,[[0,'#7c897952'],[.35,'#40514b'],[1,'#152527']]);c.fill();c.strokeStyle='#8c9a8f3b';c.stroke();for(let j=0;j<13;j++){let X=left+railW*.5+(j-6)*9;stroke(c,p=>{p.moveTo(X-2,railY+4);p.lineTo(X+2,railY+7)},1.4,'#132122','butt')}}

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
 for(let [X,Y] of [[x+W*.2,y+7],[x+W*.8,y+7],[x+W*.2,y+W-7],[x+W*.8,y+W-7]]){c.shadowColor=accent;c.shadowBlur=5;circ(c,X,Y,1.7,accent);c.shadowBlur=0}for(let i=0;i<5;i++){let X=x+W*.5+(i-2)*9;stroke(c,p=>{p.moveTo(X-2.7,y+7);p.lineTo(X+2.7,y+7)},1.25,'#1d3035','butt');stroke(c,p=>{p.moveTo(X-2.7,y+W-7);p.lineTo(X+2.7,y+W-7)},1.25,'#1d3035','butt')}
  for(let i=0;i<n*n;i++){let [X,Y]=this.center(i,g),r=s*.469;rr(c,X-r,Y-r,r*2,r*2,s*.091);c.fillStyle=grad(c,X,Y-r,X,Y+r,[[0,'#101b25'],[.47,'#273842'],[1,'#334751']]);c.fill();c.strokeStyle='#708189';c.lineWidth=.8;c.stroke();rr(c,X-r+1.5,Y-r+1.5,r*2-3,r*2-3,s*.08);c.strokeStyle='#0c161b';c.lineWidth=1;c.stroke();c.fillStyle='#61778340';for(let j of [-1,1])for(let k of [-1,1])circ(c,X+j*r*.72,Y+k*r*.72,Math.max(.5,s*.017),'#748a8c45');circ(c,X,Y,Math.max(.8,s*.027),'#17242b','#5b717a70')}
 this.staticBg={key,canvas};return canvas}
 sprite(t,s){let k=[kind(t),E.tileMask(t),t.kind,t.fixed,t.color,this.state.multi?1:0,s].join('|');if(this.spriteCache.has(k))return this.spriteCache.get(k);const d=this.d||1,box=s*1.35,canvas=document.createElement('canvas');canvas.width=Math.ceil(box*d);canvas.height=Math.ceil(box*d);let c=canvas.getContext('2d');c.scale(d,d);c.translate(box/2,box/2);const mask=E.tileMask(t),type=kind(t),ds=D.filter((_,i)=>mask&(1<<i)),[dark,mid,br,light]=palette[type];
 if(t.kind==='block'){let a=s*.34;rr(c,-a,-a+3,2*a,2*a,s*.08);c.fillStyle='#111b22';c.fill();rr(c,-a,-a,2*a,2*a,s*.08);c.fillStyle=grad(c,-a,-a,a,a,[[0,'#9b9180'],[.35,'#53534e'],[1,'#282e30']]);c.fill();c.strokeStyle='#b8ad96';c.lineWidth=.9;c.stroke();c.save();c.clip();for(let j=-4;j<5;j++)stroke(c,p=>{p.moveTo(-a+j*s*.18,a);p.lineTo(a+j*s*.18,-a)},s*.055,'#e1c76b55','butt');c.restore();for(let [x,y] of [[-a*.72,-a*.72],[a*.72,a*.72]])screw(c,x,y,s*.045);this.spriteCache.set(k,canvas);return canvas}
 pipeBody(c,mask,s,palette[type],ds);
 for(const v of ds)socket(c,v,s,palette[type]);
 if(type==='source'||type==='goal'){
  // Machined terminal block: no decorative halo obscuring the true socket.
  const a=s*.252,depth=s*.033;
  rr(c,-a,-a+depth,2*a,2*a,s*.07);c.fillStyle=dark;c.fill();
  rr(c,-a,-a,2*a,2*a,s*.07);c.fillStyle=grad(c,-a,-a,a,a,[[0,br],[.22,mid],[.65,mid],[1,dark]]);c.fill();
  c.strokeStyle=dark;c.lineWidth=Math.max(.6,s*.015);c.stroke();
  rr(c,-a+s*.042,-a+s*.042,2*a-s*.084,2*a-s*.084,s*.045);c.fillStyle=grad(c,-a,-a,a,a,[[0,type==='source'?'#102f64':'#f8dc6c'],[.55,type==='source'?'#174b8d':'#eec853'],[1,type==='source'?'#0c2149':'#bd8627']]);c.fill();
  // Discrete beveled edge and stamped high-contrast letter, not a ring.
  stroke(c,p=>{p.moveTo(-a+s*.065,a-s*.072);p.lineTo(-a+s*.065,-a+s*.065);p.lineTo(a-s*.072,-a+s*.065)},Math.max(.7,s*.018),type==='source'?'#487fbc':'#fff0a5','butt');
  c.fillStyle=type==='source'?'#e1f3ff':'#362908';c.font='900 '+Math.max(9,s*.23)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(type==='source'?'S':'Z',0,.5);
  if(s>42){screw(c,-a*.72,-a*.72,s*.027);screw(c,a*.72,a*.72,s*.027)}
 }
 else if(type==='cap'){circ(c,0,0,s*.225,metal(c,0,0,s*.225,dark,mid,light),dark);circ(c,0,0,s*.12,mid,dark)}
 if(t.fixed&&t.kind!=='source'&&t.kind!=='goal'){screw(c,-s*.32,s*.32,s*.055)}
 if(this.state.multi&&t.color){let col=streams[t.color]||'#e3f2f4';circ(c,s*.25,s*.25,s*.065,'#14212a',col);circ(c,s*.25,s*.25,s*.038,col)}
 this.spriteCache.set(k,canvas);return canvas}
 drawTile(t,x,y,s,alpha=1,angle=0){const c=this.c,sp=this.sprite(t,s),box=s*1.35;c.save();c.globalAlpha=alpha;c.translate(x,y);if(angle)c.rotate(angle);c.drawImage(sp,-box/2,-box/2,box,box);c.restore()}
 arrow(x,y,dx,dy,a,col){stroke(this.c,p=>{p.moveTo(x-dx*a-dy*a*.7,y-dy*a+dx*a*.7);p.lineTo(x,y);p.lineTo(x-dx*a+dy*a*.7,y-dy*a-dx*a*.7)},Math.max(1,a*.32),col)}
 drawPorts(g,blocked,openOnly=false){const c=this.c,{n,s}=g,b=this.state.board;for(let i=0;i<b.length;i++){let t=b[i];if(!t||t.kind==='block'||blocked(i))continue;let [x,y]=this.center(i,g),mask=E.tileMask(t);for(let d=0;d<4;d++){if(!(mask&(1<<d)))continue;let v=D[d],rr0=Math.floor(i/n)+v[1],cc=i%n+v[0],j=rr0>=0&&rr0<n&&cc>=0&&cc<n?rr0*n+cc:-1,next=j>=0?b[j]:null,aligned=next&&next.kind!=='block'&&!blocked(j)&&(E.tileMask(next)&(1<<((d+2)%4))),same=aligned&&next.color===t.color;
 if(same){if(openOnly||i>j)continue;let px=x+v[0]*s*.5,py=y+v[1]*s*.5;c.save();c.translate(px,py);c.rotate(Math.atan2(v[1],v[0]));rr(c,-s*.052,-s*.205,s*.104,s*.41,s*.027);c.fillStyle=grad(c,0,-s*.19,0,s*.19,[[0,'#e1e9e9'],[.2,'#9bafb4'],[.5,'#48606a'],[.85,'#233640'],[1,'#798b8e']]);c.fill();c.strokeStyle='#1f2c34';c.lineWidth=Math.max(.65,s*.011);c.stroke();stroke(c,p=>{p.moveTo(-s*.019,-s*.183);p.lineTo(-s*.019,s*.177)},Math.max(.65,s*.018),'#e9eee5b5','butt');if(s>42){screw(c,0,-s*.175,s*.025);screw(c,0,s*.175,s*.025)}c.restore();continue}
 if(!openOnly)continue;
 c.save();c.translate(x+v[0]*s*.486,y+v[1]*s*.486);c.rotate(Math.atan2(v[1],v[0]));
 const [dark,mid,br,light]=palette[kind(t)],sign=v[0]||-v[1];
 const oval=(offset,w,h,fill)=>{c.beginPath();c.ellipse(offset*s,0,w*s,h*s,0,0,TAU);c.fillStyle=fill;c.fill()};
 // The recessed inner wall and black bore remain visible above liquid/particles.
 oval(0,.098,.234,grad(c,0,-s*.234*sign,0,s*.234*sign,[[0,light],[.24,br],[.6,mid],[1,dark]]));
 oval(.008,.079,.188,aligned?'#ff885d':mid);
 oval(.013,.072,.169,grad(c,0,-s*.17*sign,0,s*.17*sign,[[0,'#02070c'],[.52,dark],[1,br]]));
 oval(.008,.058,.143,'#03080d');
 // A short lower-lip highlight conveys wall thickness without painting over the bore.
 c.beginPath();c.ellipse(.012*s,0,.077*s,.185*s,0, .13*PI, .87*PI);c.strokeStyle=br;c.lineWidth=Math.max(.6,s*.013);c.stroke();c.restore();
 }}}
 drawLiquidSegment(node,seg,g,progress,time,col){let c=this.c,{s}=g,[x,y]=this.center(node.index,g),path=seg.path;if(progress<=0||path.total<=0)return;const world=p=>[x+p[0]*s,y+p[1]*s],drawPart=p=>{let [X,Y]=world(path.points[0]);p.moveTo(X,Y);let len=path.total*progress;for(let j=1;j<path.points.length&&path.lens[j]<=len;j++){let [a,b]=world(path.points[j]);p.lineTo(a,b)}let[a,b]=world(F.pointAt(path,progress));p.lineTo(a,b)};
 // Dark transparent channel and moving water, confined to its actual curved path.
 c.save();stroke(c,drawPart,s*.145,'#091c278f');c.shadowColor=col;c.shadowBlur=s*.038;c.globalAlpha=.85;stroke(c,drawPart,s*.105,col);c.shadowBlur=0;c.globalAlpha=.64;stroke(c,drawPart,s*.044,'#d7f8ff');c.globalAlpha=1;
 const staticMotion=reduce();for(let j=0;j<3;j++){let f=staticMotion?(j+1)/4:((time*1.7-(node.depth*.17)+(j*.33))%1+1)%1;if(f>progress)continue;let [px,py]=world(F.pointAt(path,f)),[qx,qy]=world(F.pointAt(path,Math.max(0,f-.075)));stroke(c,p=>{p.moveTo(qx,qy);p.lineTo(px,py)},s*.026,'#f5ffffe8');if(s>42)circ(c,px,py,s*.019,'#f6ffff')}
 if(progress>.72&&seg.a!==null&&seg.b!==null){let [px,py]=world(F.pointAt(path,.67)),[qx,qy]=world(F.pointAt(path,.60)),dx=px-qx,dy=py-qy,m=Math.hypot(dx,dy);if(m>.001)this.arrow(px,py,dx/m,dy/m,s*.075,'#e9ffff')}
 c.restore()}
 spray(i,d,g,time,col,phase=0){let c=this.c,{s}=g,[x,y]=this.center(i,g),v=D[d],baseX=x+v[0]*s*.5,baseY=y+v[1]*s*.5;c.save();
 // Pressurized initial stream, then ballistic droplets widen and fall under gravity.
 stroke(c,p=>{p.moveTo(baseX,baseY);p.quadraticCurveTo(baseX+v[0]*s*.12,baseY+v[1]*s*.12,baseX+v[0]*s*.23,baseY+v[1]*s*.23+s*.035)},s*.046,col);for(let j=0;j<7;j++){let f=reduce()?(j+1)/9:((time*2.15+j*.143+phase)%1+1)%1,spread=Math.sin(j*2.11+phase)*s*.13*f,px=baseX+v[0]*s*(.035+f*.42)+v[1]*spread,py=baseY+v[1]*s*(.035+f*.42)-v[0]*spread+s*.2*f*f;c.globalAlpha=(1-f)*.82+.13;const r=s*(.038-.019*f);circ(c,px,py,r,col);if(s>40&&f<.7)circ(c,px-r*.2,py-r*.3,r*.26,'#edffffbc');if(f>.8){c.globalAlpha=(1-f)*.85;c.beginPath();c.ellipse(px,py+r,s*.07*f,s*.027*f,0,0,TAU);c.strokeStyle=col;c.lineWidth=.8;c.stroke()}}c.restore()}
 drawHydraulics(g,blocked,time){let nowWet=new Set();for(let plan of this.flowPlans){let col=streamColor(plan.route),reach=F.reachable(plan,blocked),{seen,depth}=reach;for(let i of seen){const node=plan.nodes.get(i);if(!node)continue;const key=node.key;nowWet.add(key);if(!this.lastWet.has(key)){this.wetTimes.set(key,time+Math.min(.52,(depth.get(i)||0)*.05))}let start=this.wetTimes.get(key)||time,p=reduce()?1:clamp((time-start)/.23,0,1);for(let seg of node.segments)this.drawLiquidSegment(node,seg,g,p,time,col);if(p>.85)for(let d of node.leaks)this.spray(i,d,g,time,col,i*.17+d*.11);}
 // A lifted pipe temporarily disconnects everything downstream. Spray only at its still-pressurized upstream mouth.
 for(let[a,b,d] of plan.directed)if(seen.has(a)&&blocked(b))this.spray(a,d,g,time,col,a*.19);
 }for(let k of this.wetTimes.keys())if(!nowWet.has(k))this.wetTimes.delete(k);this.lastWet=nowWet}
  drawSuccessWave(g,time){if(!this.celebrateStart||time>this.celebrateStart+1.62||!this.analysis?.solved)return;const c=this.c,s=g.s,t=clamp((time-this.celebrateStart)/1.45,0,1);for(let plan of this.flowPlans){let nodes=[...plan.nodes.values()],max=Math.max(1,...nodes.map(n=>n.depth)),col=streamColor(plan.route);for(let node of nodes){let front=t*(max+2)-node.depth,amp=Math.max(0,1-Math.abs(front-.55)/1.35);if(amp<=0)continue;let [x,y]=this.center(node.index,g);c.save();c.globalAlpha=amp*.78;c.shadowColor=col;c.shadowBlur=s*.17;for(let seg of node.segments){let path=seg.path,lo=clamp(front-.26,0,1),hi=clamp(front+.18,0,1);if(hi<=lo)continue;stroke(c,p=>{let a=F.pointAt(path,lo);p.moveTo(x+a[0]*s,y+a[1]*s);for(let j=1;j<=7;j++){let b=F.pointAt(path,lo+(hi-lo)*j/7);p.lineTo(x+b[0]*s,y+b[1]*s)}},s*.16,col);stroke(c,p=>{let a=F.pointAt(path,lo);p.moveTo(x+a[0]*s,y+a[1]*s);for(let j=1;j<=7;j++){let b=F.pointAt(path,lo+(hi-lo)*j/7);p.lineTo(x+b[0]*s,y+b[1]*s)}},s*.055,'#fffef1')}c.restore();

 }}}
  draw(time=performance.now()/1000){if(!this.state||!this.w||!this.h)return;let c=this.c,g=this.geometry(),{n,s}=g;c.clearRect(0,0,this.w,this.h);c.drawImage(this.background(g),0,0,this.w,this.h);let active=this.drag?.moved?this.drag.target:this.selected;
 if(active>=0){let[x,y]=this.center(active,g),valid=this.drag?.moved?!this.state.board[active]:true;rr(c,x-s*.452,y-s*.452,s*.904,s*.904,s*.09);c.fillStyle=valid?'#79ded12c':'#f77d4928';c.fill();c.strokeStyle=valid?'#9ae6d5':'#e5a078';c.lineWidth=1.5;c.stroke()}
 if(this.highlight>=0){let[x,y]=this.center(this.highlight,g);rr(c,x-s*.44,y-s*.44,s*.88,s*.88,s*.08);c.strokeStyle='#ffdc87';c.lineWidth=2;c.setLineDash([5,4]);c.stroke();c.setLineDash([])}
 let moving=new Set();
 this.state.board.forEach((t,i)=>{if(!t)return;let [x,y]=this.center(i,g),a=this.animations.get(t.uid),angle=0;if(a){let d=clamp((time-a.start)/a.duration,0,1);if(d>=1)this.animations.delete(t.uid);else{moving.add(i);let [X,Y]=a.fromPoint||this.center(a.fromIndex,g),f=ease(d);x=X+(x-X)*f;y=Y+(y-Y)*f;angle=a.angle*(1-f)}}this.drawTile(t,x,y,s,this.drag?.moved&&i===this.drag.i ? .25 : 1,angle)});
 const blocked=i=>moving.has(i)||(this.drag?.moved&&this.drag.i===i);
 this.drawPorts(g,blocked);this.drawHydraulics(g,blocked,time);this.drawSuccessWave(g,time);this.drawPorts(g,blocked,true);
  // Source/goal direction remains visible whether water is connected or not.
 this.state.board.forEach((t,i)=>{if(!t||!['source','goal'].includes(t.kind))return;let[x,y]=this.center(i,g),v=D.find((_,j)=>E.tileMask(t)&(1<<j));if(v){let f=t.kind==='source'?1:-1;let r=t.kind==='source'?.344:.274;
  const px=x+v[0]*s*r,py=y+v[1]*s*r,dx=v[0]*f,dy=v[1]*f,a=s*.061;
  const mark=p=>{p.moveTo(px-dx*a-dy*a*.7,py-dy*a+dx*a*.7);p.lineTo(px,py);p.lineTo(px-dx*a+dy*a*.7,py-dy*a-dx*a*.7)};
  // The contrasting keyline keeps direction visible even on a flowing tile.
  stroke(c,mark,Math.max(1.7,s*.049),'#071320');stroke(c,mark,Math.max(1,s*.026),t.kind==='source'?'#c4e7ff':'#ffeb8e');
 }});
 if(this.drag?.moved){let d=this.drag,t=this.state.board[d.i];c.save();c.globalAlpha=.5;c.beginPath();c.ellipse(d.xy[0],d.xy[1]+s*.11,s*.33,s*.18,0,0,TAU);c.fillStyle='#061017';c.shadowColor='#000';c.shadowBlur=s*.16;c.fill();c.restore();this.drawTile(t,d.xy[0],d.xy[1]-s*.1,s*1.08,.97)}
 }
 playCelebration(){this.interactive=false;this.drag=null;this.selected=-1;this.highlight=-1;this.celebrateStart=reduce()?0:performance.now()/1000;return new Promise(r=>setTimeout(r,reduce()?0:1650))}
}
class Hero extends Board{
 constructor(c){super(c);const n=5,b=Array(n*n).fill(null),path=[10,11,6,7,8,13,14],mask=[2,9,6,10,12,3,8];path.forEach((i,j)=>b[i]={uid:'h'+i,kind:j===0?'source':j===path.length-1?'goal':'pipe',baseMask:mask[j],rotation:0,color:'aqua'});[0,1,3,4,16,17,19,21,23,24].forEach((i,j)=>b[i]={uid:'h'+i,kind:'pipe',baseMask:[5,3,7,15,10,6,11][j%7],rotation:j%4,color:'aqua'});this.renderBoard({size:n,board:b},{routes:[{hex:'#53e9ff',color:'aqua',flowEdges:path.slice(1).map((i,j)=>[path[j],i]),leaks:[]}]})}down(){}move(){}up(){}
}
global.PipeVisuals={Board,Hero};
})(window);

