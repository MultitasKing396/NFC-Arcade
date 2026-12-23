(function(global){
'use strict';
const E=global.PipeEngine,dirs=[[0,-1],[1,0],[0,1],[-1,0]],pal={
 straight:['#113975','#28a2ff','#aff0ff'],elbow:['#133c2b','#48ce77','#baf8bf'],tee:['#691a21','#f45c51','#ffb9a2'],cross:['#422361','#b875e6','#eab5ff'],cap:['#3b4c59','#94a7ba','#e3edf8'],source:['#071a4c','#1a53a7','#74adf8'],goal:['#775926','#fbcf6a','#fff3b4']};
function type(t){if(t.kind==='source'||t.kind==='goal')return t.kind;const m=t.baseMask,n=dirs.filter((_,i)=>m&(1<<i)).length;return n===4?'cross':n===3?'tee':n===2?(m===5||m===10?'straight':'elbow'):'cap'}
function round(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function stroke(c,path,w,color){c.beginPath();path(c);c.lineJoin='round';c.lineCap='round';c.lineWidth=w;c.strokeStyle=color;c.stroke()}
const reduced=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
class Board{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.selected=-1;this.paused=true;this.state=null;this.analysis=null;this.drag=null;this.onTap=null;this.onDrag=null;this.onInvalidDrop=null;this.frame=0;this.last=0;this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(canvas);canvas.addEventListener('pointerdown',e=>this.down(e));canvas.addEventListener('pointermove',e=>this.move(e));canvas.addEventListener('pointerup',e=>this.up(e));canvas.addEventListener('pointercancel',()=>{this.drag=null;this.draw()})}
 resume(){this.paused=false;this.resize();if(!this.frame)this.loop(0)}
 pause(){this.paused=true;cancelAnimationFrame(this.frame);this.frame=0}
 loop(t){this.frame=0;if(this.paused)return;if(t-this.last>32&&!reduced()){this.last=t;this.draw(t/1000)}this.frame=requestAnimationFrame(n=>this.loop(n))}
 resize(){const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.w=r.width;this.h=r.height;const d=Math.min(devicePixelRatio||1,2.5);this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.c.setTransform(d,0,0,d,0,0);this.draw()}
 renderBoard(s,a){this.state=s;this.analysis=a;this.draw()}
 setSelected(i){this.selected=i;this.draw()}
 clearFlow(){this.analysis=null}
 geometry(){const n=this.state.size,s=Math.min((this.w-28)/n,(this.h-60)/n),ox=(this.w-n*s)/2,oy=(this.h-n*s)/2;return {n,s,ox,oy}}
 center(i,g){return [g.ox+(i%g.n+.5)*g.s,g.oy+(Math.floor(i/g.n)+.5)*g.s]}
 point(e){let r=this.canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 hit(p){if(!this.state)return -1;let {n,s,ox,oy}=this.geometry(),x=Math.floor((p[0]-ox)/s),y=Math.floor((p[1]-oy)/s);return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1}
 down(e){if(!this.state||this.paused||!e.isPrimary)return;const p=this.point(e),i=this.hit(p);if(i<0||!this.state.board[i])return;this.drag={i,p,xy:p,target:i,moved:false};this.canvas.setPointerCapture?.(e.pointerId);e.preventDefault()}
 move(e){if(!this.drag)return;let p=this.point(e),d=this.drag;if(Math.hypot(p[0]-d.p[0],p[1]-d.p[1])>7)d.moved=true;d.xy=p;d.target=this.hit(p);this.draw()}
 up(e){if(!this.drag)return;const d=this.drag,target=this.hit(this.point(e));this.drag=null;this.draw();if(d.moved){if(target>=0&&target!==d.i&&!this.state.board[target])this.onDrag?.(d.i,target);else if(target!==d.i)this.onInvalidDrop?.()}else this.onTap?.(d.i)}
 tile(t,x,y,s,alpha=1){const c=this.c;c.save();c.globalAlpha=alpha;if(t.kind==='block'){let a=s*.34;round(c,x-a,y-a,s*.68,s*.68,s*.1);c.fillStyle='#19222c';c.fill();c.strokeStyle='#65717b';c.lineWidth=1.5;c.stroke();c.save();c.clip();for(let j=-2;j<4;j++){stroke(c,p=>{p.moveTo(x-a+j*s*.23,y+a);p.lineTo(x+a+j*s*.23,y-a)},s*.055,'#a6aeb533')}c.restore();c.restore();return}
 const [dark,mid,light]=pal[type(t)],mask=E.tileMask(t),r=s*.48,w=s*.35;let ds=dirs.map((d,i)=>[d,i]).filter(([_,i])=>mask&(1<<i));
 const path=p=>{for(let [d] of ds){p.moveTo(x,y);p.lineTo(x+d[0]*r,y+d[1]*r)}};
 c.shadowColor='#0009';c.shadowBlur=s*.08;c.shadowOffsetY=s*.09;stroke(c,path,w+s*.045,'#02080d');c.shadowBlur=0;c.shadowOffsetY=0;
 stroke(c,path,w,dark);stroke(c,path,w*.82,mid);stroke(c,path,w*.48,light);stroke(c,path,w*.27,mid);
 for(let [d] of ds){let px=x+d[0]*r*.83,py=y+d[1]*r*.83;stroke(c,p=>{p.moveTo(px-d[1]*w*.54,py+d[0]*w*.54);p.lineTo(px+d[1]*w*.54,py-d[0]*w*.54)},s*.09,dark);stroke(c,p=>{p.moveTo(px-d[1]*w*.46,py+d[0]*w*.46);p.lineTo(px+d[1]*w*.46,py-d[0]*w*.46)},s*.05,light)}
 if(t.kind==='source'||t.kind==='goal'){c.beginPath();c.arc(x,y,s*.22,0,Math.PI*2);c.fillStyle=dark;c.fill();c.strokeStyle=light;c.lineWidth=s*.042;c.stroke();c.font='800 '+Math.max(9,s*.19)+'px system-ui';c.fillStyle=light;c.textAlign='center';c.textBaseline='middle';c.fillText(t.kind==='source'?'S':'Z',x,y);const d=ds[0]?.[0];if(d){let f=t.kind==='source'?1:-1;this.arrow(x+d[0]*s*.34,y+d[1]*s*.34,d[0]*f,d[1]*f,s*.1,light)}}
 if(t.fixed&&t.kind==='pipe'){c.fillStyle='#d5dee7';c.fillRect(x-s*.32,y+s*.29,s*.07,s*.07)}
 c.restore()}
 arrow(x,y,dx,dy,a,color){const c=this.c;stroke(c,p=>{p.moveTo(x-dx*a-dy*a,y-dy*a+dx*a);p.lineTo(x,y);p.lineTo(x-dx*a+dy*a,y-dy*a-dx*a)},Math.max(1,a*.32),color)}
 draw(time=performance.now()/1000){if(!this.state||!this.w||!this.h)return;const c=this.c,g=this.geometry(),{n,s,ox,oy}=g;c.clearRect(0,0,this.w,this.h);const grad=c.createLinearGradient(0,oy,0,oy+n*s);grad.addColorStop(0,'#2b4658');grad.addColorStop(1,'#0e1e2d');c.shadowColor='#0009';c.shadowBlur=18;c.shadowOffsetY=12;round(c,ox-8,oy-8,n*s+16,n*s+22,15);c.fillStyle=grad;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#4b6979';c.lineWidth=1;c.stroke();
 for(let i=0;i<n*n;i++){let [x,y]=this.center(i,g),active=i===this.selected||i===this.drag?.target;round(c,x-s*.47,y-s*.47,s*.94,s*.94,s*.1);c.fillStyle=active?'#39677c':'#101f2c';c.fill();c.strokeStyle=active?'#a7dce9':'#344b59';c.stroke();if(!this.state.board[i]){c.fillStyle='#7798aa44';c.beginPath();c.arc(x,y,1.5,0,Math.PI*2);c.fill()}}
 this.state.board.forEach((t,i)=>{if(!t)return;let [x,y]=this.center(i,g);this.tile(t,x,y,s,this.drag?.moved&&i===this.drag.i ? .4 : 1)});
 for(let route of this.analysis?.routes||[]){const col=route.hex||'#80edff';for(let [a,b] of route.flowEdges||route.edges||[]){let [x,y]=this.center(a,g),[X,Y]=this.center(b,g),dx=(X-x)/s,dy=(Y-y)/s;stroke(c,p=>{p.moveTo(x,y);p.lineTo(X,Y)},s*.055,'#d7faff99');let f=reduced()?.65:(time*1.1+a*.17)%1;this.arrow(x+(X-x)*f,y+(Y-y)*f,dx,dy,s*.10,col)}for(let l of route.leaks||[]){let [x,y]=this.center(l.index,g),d=dirs[l.dir],f=reduced()?0.45:(time*2+l.index*.23)%1;c.fillStyle=col;c.beginPath();c.arc(x+d[0]*s*(.47+f*.23),y+d[1]*s*(.47+f*.23),s*.035*(1-f*.5),0,Math.PI*2);c.fill()}}
 if(this.drag?.moved){let d=this.drag,t=this.state.board[d.i];this.tile(t,d.xy[0],d.xy[1],s,.88)}
 }
 playCelebration(){return new Promise(r=>setTimeout(r,reduced()?0:500))}
}
class Hero extends Board{constructor(c){super(c);const n=5,b=Array(n*n).fill(null),path=[10,11,6,7,8,13,14],entries=[2,9,6,10,12,3,8];path.forEach((i,j)=>b[i]={kind:j===0?'source':j===path.length-1?'goal':'pipe',baseMask:entries[j],rotation:0});let extra=[0,1,3,4,16,17,19,21,23,24];extra.forEach((i,j)=>b[i]={kind:'pipe',baseMask:[5,3,7,15,10,6,11][j%7],rotation:j%4});this.renderBoard({size:n,board:b},{routes:[{hex:'#d1f6ff',flowEdges:path.slice(1).map((i,j)=>[path[j],i]),leaks:[]}]})}down(){}move(){}up(){}}
global.PipeVisuals={Board,Hero};
})(window);
