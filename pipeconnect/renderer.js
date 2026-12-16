(function(global){
'use strict';
const THREE=global.THREE;
const COLORS={aqua:{hex:0x00a9eb,outer:0x064c7a,highlight:0x9beaff},amber:{hex:0xff3d18,outer:0x861c0b,highlight:0xffb58f},violet:{hex:0xb51ce8,outer:0x4d0878,highlight:0xf0a0ff},neutral:{hex:0x55cf08,outer:0x205d06,highlight:0xc6ff83}};
const WORLD_THEMES=[
 {floor:0x07111b,cell:0x172b3b,selected:0x28536b,slab:0x0b1723,rim:0xc18a4d,gold:0xe0b66f,block:0x263e50},
 {floor:0x170f0a,cell:0x382519,selected:0x704721,slab:0x20140d,rim:0xd18c43,gold:0xf0bd6a,block:0x57402d},
 {floor:0x0d0b1c,cell:0x262044,selected:0x51447e,slab:0x151126,rim:0x9b83d4,gold:0xc8b6f2,block:0x423b66},
 {floor:0x1b0c0b,cell:0x3e201d,selected:0x71372f,slab:0x21100e,rim:0xc27a56,gold:0xe6b078,block:0x613a34},
 {floor:0x06131c,cell:0x123142,selected:0x20566d,slab:0x091e2a,rim:0x55b9cf,gold:0x9bdce8,block:0x294a5a}
];
const ease=t=>1-Math.pow(1-t,3);
function vecFor(dir,length){const v=[new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)][dir];return v.multiplyScalar(length)}
function makeTube(points,radius,material){const curve=new THREE.CatmullRomCurve3(points);return new THREE.Mesh(new THREE.TubeGeometry(curve,28,radius,16,false),material)}
function makeRing(position,direction,radius,material){
 const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,.045,10,28),material);
 mesh.position.copy(position);
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.clone().normalize());
 return mesh;
}
function disposeTree(root){
 root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});
}

class HeroFallback{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);this.resize()}
 resize(){const r=this.canvas.getBoundingClientRect(),w=Math.max(1,r.width||360),h=Math.max(1,r.height||240),d=Math.min(global.devicePixelRatio||1,2);this.width=w;this.height=h;this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);this.ctx.setTransform(d,0,0,d,0,0);this.draw()}
 draw(){
  const c=this.ctx,w=this.width||360,h=this.height||240;c.clearRect(0,0,w,h);
  const p=[];for(let row=0;row<3;row++)for(let col=0;col<4;col++)p.push({x:w*.17+col*w*.22,y:h*.24+row*h*.25});
  const edges=[[0,1],[1,2],[2,3],[0,4],[1,5],[2,6],[3,7],[4,5],[5,6],[6,7],[4,8],[5,9],[6,10],[7,11],[8,9],[9,10],[10,11]];
  c.lineCap='round';edges.forEach((edge,i)=>{const a=p[edge[0]],b=p[edge[1]];c.lineWidth=13;c.strokeStyle='#284945';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.lineWidth=5;c.strokeStyle=i%4===0?'#b29a6d':'#62d9ce';c.shadowColor=c.strokeStyle;c.shadowBlur=12;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.shadowBlur=0});
  p.forEach((q,i)=>{c.fillStyle='#102d2c';c.strokeStyle='#a5d9cd';c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,13,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=i===0?'#f0ca82':'#7de3d5';c.shadowColor=c.fillStyle;c.shadowBlur=11;c.beginPath();c.arc(q.x,q.y,5,0,Math.PI*2);c.fill();c.shadowBlur=0});
 }
 pause(){}resume(){this.resize()}dispose(){if(this.resizeObserver)this.resizeObserver.disconnect()}
}

class Hero{
 constructor(canvas){
  if(!THREE)return new HeroFallback(canvas);
  this.canvas=canvas;this.scene=new THREE.Scene();this.scene.fog=new THREE.Fog(0x071421,14,34);
  this.camera=new THREE.PerspectiveCamera(33,1,.1,80);this.camera.position.set(5.8,7.8,10.2);this.camera.lookAt(0,.1,0);
  try{this.renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'high-performance'})}catch(error){console.warn('PipeConnect: WebGL-Vorschau nicht verfügbar.',error);return new HeroFallback(canvas)}
  this.renderer.setPixelRatio(Math.min(global.devicePixelRatio||1,1.6));this.renderer.setClearColor(0x000000,0);
  this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.group=new THREE.Group();this.group.scale.setScalar(1.48);this.scene.add(this.group);
  this.scene.add(new THREE.AmbientLight(0xb3d4e5,.72));
  const key=new THREE.DirectionalLight(0xffe2c2,2.0);key.position.set(5,9,6);key.castShadow=true;this.scene.add(key);
  const fill=new THREE.PointLight(0x27bff5,1.2,22);fill.position.set(-5,3,-4);this.scene.add(fill);
  this.build();this.last=0;this.paused=false;this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);this.resize();
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);
 }
 build(){
 const palette=[{body:0x00aeea,shell:0x07517e,shine:0x9beaff,ring:0xe6f7fa},{body:0xff4a24,shell:0x94230e,shine:0xffb18b,ring:0xffd5bd},{body:0xb72eea,shell:0x5b117e,shine:0xf0a4ff,ring:0xf5d5ff},{body:0x66d51d,shell:0x286a0c,shine:0xc9ff8d,ring:0xe6ffd0}].map(c=>({body:new THREE.MeshStandardMaterial({color:c.body,metalness:.12,roughness:.22,emissive:c.body,emissiveIntensity:.13}),shell:new THREE.MeshStandardMaterial({color:c.shell,metalness:.24,roughness:.25}),shine:new THREE.MeshStandardMaterial({color:c.shine,metalness:.08,roughness:.18,emissive:c.shine,emissiveIntensity:.06}),ring:new THREE.MeshStandardMaterial({color:c.ring,metalness:.3,roughness:.2})}));
 const positions=[],rows=3,cols=4,spacing=1.48;for(let r=0;r<rows;r++)for(let col=0;col<cols;col++)positions.push([(col-(cols-1)/2)*spacing,0,(r-(rows-1)/2)*spacing]);
 const masks=[6,10,12,8,3,10,9,5,3,10,12,9],colors=[0,1,2,2,0,1,3,2,0,3,3,1];
 positions.forEach((p,i)=>{const g=new THREE.Group();g.position.set(p[0],.08,p[2]);this.group.add(g);const m=palette[colors[i]],plate=new THREE.Mesh(new THREE.CylinderGeometry(.61,.65,.16,40),new THREE.MeshStandardMaterial({color:0x102536,metalness:.42,roughness:.34}));plate.position.y=-.12;plate.castShadow=true;plate.receiveShadow=true;g.add(plate);
 const dirs=[new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)];for(let d=0;d<4;d++)if(masks[i]&[1,2,4,8][d]){const v=dirs[d],end=v.clone().multiplyScalar(.69),pts=[new THREE.Vector3(0,.2,0),v.clone().multiplyScalar(.23).add(new THREE.Vector3(0,.28,0)),v.clone().multiplyScalar(.48).add(new THREE.Vector3(0,.25,0)),v.clone().multiplyScalar(.69).add(new THREE.Vector3(0,.24,0))];g.add(makeTube(pts,.285,m.shell));g.add(makeTube(pts,.245,m.body));g.add(makeTube(pts.map(q=>new THREE.Vector3(q.x,q.y+.12,q.z)),.042,m.shine));g.add(makeRing(end.clone().add(new THREE.Vector3(0,.24,0)),v,.265,m.ring));const bore=new THREE.Mesh(new THREE.CircleGeometry(.19,24),new THREE.MeshStandardMaterial({color:0x0b2431,metalness:.1,roughness:.55}));bore.position.copy(end).add(new THREE.Vector3(0,.24,0));bore.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v);g.add(bore)}
 const hub=new THREE.Mesh(new THREE.SphereGeometry(.27,24,18),m.body);hub.position.y=.24;hub.castShadow=true;g.add(hub);const glint=new THREE.Mesh(new THREE.SphereGeometry(.09,16,12),m.shine);glint.position.set(-.08,.42,-.07);g.add(glint)});
 const base=new THREE.Mesh(new THREE.BoxGeometry(6.45,.18,4.9),new THREE.MeshStandardMaterial({color:0x142a3a,metalness:.55,roughness:.31}));base.position.set(0,-.28,0);base.receiveShadow=true;this.group.add(base);const rim=new THREE.Mesh(new THREE.BoxGeometry(6.55,.07,5),new THREE.MeshStandardMaterial({color:0xd19a4d,metalness:.7,roughness:.24}));rim.position.set(0,-.39,0);this.group.add(rim);const orb=new THREE.Mesh(new THREE.SphereGeometry(.14,20,16),new THREE.MeshBasicMaterial({color:0xb9f8ff}));orb.position.set(-2,.6,0);this.group.add(orb);this.orb=orb;
 }
 resize(){
  const w=Math.max(1,this.canvas.clientWidth||this.canvas.parentElement.clientWidth||360),h=Math.max(1,this.canvas.clientHeight||this.canvas.parentElement.clientHeight||260);
  this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
 }
 pause(){if(this.paused)return;this.paused=true;cancelAnimationFrame(this.raf)}
 resume(){if(!this.paused)return;this.paused=false;this.raf=requestAnimationFrame(this.frame)}
 frame(t){
  if(this.paused)return;
  this.raf=requestAnimationFrame(this.frame);
  const time=t*.001,reduce=global.document&&document.documentElement.classList.contains('reduce-motion');this.group.rotation.y=reduce?0:Math.sin(time*.23)*.16;this.group.rotation.x=reduce?0:Math.sin(time*.31)*.025;
  this.orb.position.set(Math.sin(time*.7)*2.1,.42+Math.sin(time*2.1)*.08,Math.cos(time*.7)*1.25);
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){cancelAnimationFrame(this.raf);if(this.resizeObserver)this.resizeObserver.disconnect();this.renderer.dispose()}
}

class FallbackBoard{
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});
  if(!this.ctx)throw new Error('Canvas 2D ist auf diesem Gerät nicht verfügbar.');
  this.isFallback=true;this.state=null;this.size=4;this.selected=-1;this.onTap=null;this.onDrag=null;this.flow=false;
  this.canvas.style.touchAction='none';this.pointerStart=null;
  this.canvas.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;this.pointerStart={x:e.clientX,y:e.clientY,cell:this.cellAt(e.clientX,e.clientY)};try{this.canvas.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault()},{passive:false});
  this.canvas.addEventListener('pointerup',e=>{if(!this.pointerStart)return;const start=this.pointerStart;this.pointerStart=null;const end=this.cellAt(e.clientX,e.clientY),moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>10;if(start.cell>=0){if(moved&&end>=0&&this.onDrag)this.onDrag(start.cell,end);else if(!moved&&this.onTap)this.onTap(start.cell)}e.preventDefault()},{passive:false});
  this.canvas.addEventListener('pointercancel',()=>{this.pointerStart=null});
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);this.resize();
 }
 resize(){
  const rect=this.canvas.getBoundingClientRect(),w=Math.max(1,rect.width||360),h=Math.max(1,rect.height||420),dpr=Math.min(global.devicePixelRatio||1,2);
  this.width=w;this.height=h;this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);this.draw();
 }
 renderBoard(state){this.state=state;this.size=Math.round(Math.sqrt(state.board.length))||4;this.draw()}
 setSelected(index){this.selected=index;this.draw()}
 clearFlow(){this.flow=false;this.draw()}
 playFlow(routes){this.flow=true;this.draw();return new Promise(resolve=>global.setTimeout(()=>{this.flow=false;this.draw();resolve()},1100))}
 pause(){}
 resume(){this.resize()}
 dispose(){if(this.resizeObserver)this.resizeObserver.disconnect()}
 cellAt(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;if(!this.layout||x<this.layout.x||y<this.layout.y)return-1;
  const col=Math.floor((x-this.layout.x)/this.layout.cell),row=Math.floor((y-this.layout.y)/this.layout.cell);
  return row<0||col<0||row>=this.size||col>=this.size?-1:row*this.size+col;
 }
 draw(){
  if(!this.ctx)return;
  const c=this.ctx,w=this.width||360,h=this.height||420,size=this.size;c.clearRect(0,0,w,h);
  const bg=c.createRadialGradient(w*.5,h*.45,8,w*.5,h*.48,Math.max(w,h)*.7);bg.addColorStop(0,'rgba(39,112,101,.18)');bg.addColorStop(1,'rgba(3,12,11,0)');c.fillStyle=bg;c.fillRect(0,0,w,h);
  const margin=Math.max(12,Math.min(28,w*.06)),top=34,bottom=30,cell=Math.max(20,Math.min((w-margin*2)/size,(h-top-bottom)/size));
  const bw=cell*size,bh=cell*size,x=(w-bw)/2,y=top+Math.max(0,(h-top-bottom-bh)/2);this.layout={x,y,cell};
  c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=22;c.fillStyle='#0a1c1b';roundRect(c,x-8,y-8,bw+16,bh+16,18);c.fill();
  c.shadowBlur=0;c.strokeStyle='rgba(120,224,208,.3)';c.lineWidth=1;c.stroke();
  const colors={aqua:'#12b9f4',amber:'#ff5b22',violet:'#b52cff',neutral:'#67d52b'},dark={aqua:'#075c91',amber:'#9d240b',violet:'#58108f',neutral:'#286d12'},light={aqua:'#9cecff',amber:'#ffc18c',violet:'#f0a5ff',neutral:'#c5ff8b'},dirs=[{bit:1,dx:0,dy:-1},{bit:2,dx:1,dy:0},{bit:4,dx:0,dy:1},{bit:8,dx:-1,dy:0}];
  for(let i=0;i<size*size;i++){
   const row=Math.floor(i/size),col=i%size,cx=x+(col+.5)*cell,cy=y+(row+.5)*cell,tile=this.state&&this.state.board[i],sx=x+col*cell+3,sy=y+row*cell+3,sw=cell-6;
   c.fillStyle=i===this.selected?'#24584f':'#142b2b';roundRect(c,sx,sy,sw,sw,Math.max(5,cell*.13));c.fill();
   c.strokeStyle=i===this.selected?'#79e5d3':'rgba(126,174,162,.15)';c.lineWidth=i===this.selected?2:1;c.stroke();
   if(!tile)continue;
   if(tile.kind==='block'){c.fillStyle='#66716d';roundRect(c,cx-cell*.2,cy-cell*.2,cell*.4,cell*.4,6);c.fill();continue}
   const accent=colors[tile.color]||colors.neutral;let mask=tile.baseMask||0;
   for(let r=0;r<(tile.rotation||0);r++)mask=((mask<<1)&15)|(mask>>3);
   const arm=cell*.43;
   dirs.forEach(d=>{if(!(mask&d.bit))return;
    const ex=cx+d.dx*arm,ey=cy+d.dy*arm;
    c.lineCap='round';c.lineJoin='round';
    c.shadowColor=dark[tile.color]||'#123';c.shadowBlur=cell*.09;
    c.lineWidth=cell*.34;c.strokeStyle=dark[tile.color]||'#123';c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();
    c.shadowBlur=cell*.13;c.lineWidth=cell*.27;c.strokeStyle=accent;c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();c.shadowBlur=0;
    c.lineWidth=cell*.055;c.strokeStyle=light[tile.color]||'#fff';c.globalAlpha=.75;c.beginPath();c.moveTo(cx-cell*.025,cy-cell*.025);c.lineTo(ex-d.dx*cell*.025,ey-d.dy*cell*.025);c.stroke();c.globalAlpha=1;
    c.fillStyle=dark[tile.color]||'#123';c.beginPath();c.arc(ex,ey,cell*.17,0,Math.PI*2);c.fill();
    c.fillStyle=accent;c.beginPath();c.arc(ex,ey,cell*.13,0,Math.PI*2);c.fill();
    c.fillStyle='#102126';c.beginPath();c.arc(ex,ey,cell*.075,0,Math.PI*2);c.fill();
    c.strokeStyle=light[tile.color]||'#fff';c.lineWidth=Math.max(2,cell*.025);c.beginPath();c.arc(ex,ey,cell*.13,0,Math.PI*2);c.stroke();
   });
   c.fillStyle=dark[tile.color]||'#123';c.beginPath();c.arc(cx,cy,cell*.2,0,Math.PI*2);c.fill();
   c.fillStyle=accent;c.beginPath();c.arc(cx,cy,cell*.16,0,Math.PI*2);c.fill();
   c.fillStyle=light[tile.color]||'#fff';c.globalAlpha=.72;c.beginPath();c.arc(cx-cell*.045,cy-cell*.055,cell*.065,0,Math.PI*2);c.fill();c.globalAlpha=1;
   if(tile.kind==='source'||tile.kind==='goal'){c.strokeStyle=tile.kind==='source'?'#81ead8':'#f1cb85';c.lineWidth=Math.max(2,cell*.035);c.beginPath();c.arc(cx,cy,cell*.27,0,Math.PI*2);c.stroke()}
   if(tile.kind==='pump'){c.fillStyle=tile.active?'#8ae8d9':'#e79b80';c.font='bold '+Math.max(8,cell*.17)+'px system-ui';c.textAlign='center';c.fillText(tile.active?'P':'!',cx,cy+cell*.39)}
  }
  if(this.flow){c.fillStyle='#9ff8e9';c.font='800 10px system-ui';c.textAlign='center';c.fillText('WASSER FLIESST',w/2,h-12)}
  c.restore();
 }
}
function roundRect(ctx,x,y,w,h,r){
 const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);ctx.lineTo(x+w-rr,y);ctx.quadraticCurveTo(x+w,y,x+w,y+rr);ctx.lineTo(x+w,y+h-rr);ctx.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);ctx.lineTo(x+rr,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-rr);ctx.lineTo(x,y+rr);ctx.quadraticCurveTo(x,y,x+rr,y);ctx.closePath();
}

class Board{
 constructor(canvas){
  if(!THREE)return new FallbackBoard(canvas);
  this.canvas=canvas;this.scene=new THREE.Scene();this.scene.background=null;
  try{this.renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'high-performance'})}catch(error){console.warn('PipeConnect: WebGL-Spielfeld nicht verfügbar.',error);return new FallbackBoard(canvas)}
  this.renderer.setPixelRatio(Math.min(global.devicePixelRatio||1,1.5));this.renderer.setClearColor(0x000000,0);
  this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,100);this.camera.position.set(7,10,12);this.camera.lookAt(0,0,0);
  this.scene.add(new THREE.HemisphereLight(0xb7c9dc,0x101721,.82));
  const key=new THREE.DirectionalLight(0xffe0b4,1.85);key.position.set(7,12,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=12;key.shadow.camera.bottom=-12;this.scene.add(key);
  const fill=new THREE.PointLight(0x2b9bcf,.9,24);fill.position.set(-7,4,-6);this.scene.add(fill);
  const rim=new THREE.PointLight(0x9276d5,.42,20);rim.position.set(4,3,7);this.scene.add(rim);
  this.world=1;this.theme=WORLD_THEMES[0];
  this.floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:this.theme.floor,roughness:.93,metalness:.08}));this.floor.rotation.x=-Math.PI/2;this.floor.position.y=-.48;this.floor.receiveShadow=true;this.scene.add(this.floor);
  this.boardGroup=new THREE.Group();this.scene.add(this.boardGroup);
  this.hitTargets=[];this.cellMaterials=[];this.tileMap=new Map();this.flowObjects=[];this.flowPromise=null;this.size=4;this.spacing=1.12;
  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.pointerDown=null;this.onTap=null;this.onDrag=null;this.selected=-1;this.state=null;this.dragPreview=-1;
  this.bindPointer();this.resize();this.paused=false;this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);
 }
 bindPointer(){
  const c=this.canvas;
  const resetDrag=()=>{
   if(this.dragPreview>=0&&this.cellMaterials[this.dragPreview])this.cellMaterials[this.dragPreview].emissive.setHex(0x06100e);
   this.dragPreview=-1;
   if(this.pointerDown&&this.pointerDown.root){this.pointerDown.root.position.set(this.pointerDown.original.x,.05,this.pointerDown.original.z)}
  };
  c.addEventListener('pointerdown',e=>{
   if(e.button!==undefined&&e.button!==0)return;
   const cell=this.pick(e.clientX,e.clientY),tile=this.state&&this.state.board[cell];
   const entry=tile&&this.tileMap.get(tile.uid);
   this.pointerDown={x:e.clientX,y:e.clientY,cell:cell,id:e.pointerId,root:entry&&tile.movable&&!tile.fixed?entry.root:null,original:entry?{x:entry.root.position.x,z:entry.root.position.z}:null,dragging:false};
   try{c.setPointerCapture(e.pointerId)}catch(err){}
   e.preventDefault();
  },{passive:false});
  c.addEventListener('pointermove',e=>{
   const start=this.pointerDown;if(!start||start.cell<0||!start.root)return;
   const distance=Math.hypot(e.clientX-start.x,e.clientY-start.y);if(distance<7&&!start.dragging)return;
   start.dragging=true;
   const target=this.pick(e.clientX,e.clientY);
   if(target>=0){
    const p=this.position(target,this.size);start.root.position.set(p.x,.78,p.z);
    if(this.dragPreview!==target){
     if(this.dragPreview>=0&&this.cellMaterials[this.dragPreview])this.cellMaterials[this.dragPreview].emissive.setHex(0x06100e);
     this.dragPreview=target;
     if(this.cellMaterials[target])this.cellMaterials[target].emissive.setHex(0x176b85);
    }
   }
   e.preventDefault();
  },{passive:false});
  c.addEventListener('pointerup',e=>{
   if(!this.pointerDown)return;
   const start=this.pointerDown;
   const distance=Math.hypot(e.clientX-start.x,e.clientY-start.y),end=this.pick(e.clientX,e.clientY);
   resetDrag();this.pointerDown=null;
   if(start.cell>=0){
    if(start.dragging||distance>10){if(end>=0&&end!==start.cell&&this.onDrag)this.onDrag(start.cell,end)}
    else if(this.onTap)this.onTap(start.cell);
   }
   e.preventDefault();
  },{passive:false});
  c.addEventListener('pointercancel',()=>{resetDrag();this.pointerDown=null});
  c.addEventListener('contextmenu',e=>e.preventDefault());
 }
 position(index,size){
  const r=Math.floor(index/size),c=index%size;
  return{x:(c-(size-1)/2)*this.spacing,z:(r-(size-1)/2)*this.spacing};
 }
 resize(){
  const w=Math.max(1,this.canvas.clientWidth||this.canvas.parentElement.clientWidth||360),h=Math.max(1,this.canvas.clientHeight||this.canvas.parentElement.clientHeight||360);
  this.renderer.setSize(w,h,false);
  const frustum=Math.max(6,this.size*1.72),aspect=w/h;
  this.camera.left=-frustum*aspect/2;this.camera.right=frustum*aspect/2;this.camera.top=frustum/2;this.camera.bottom=-frustum/2;
  this.camera.position.set(this.size*.92,this.size*1.42,this.size*1.55);this.camera.lookAt(0,.05,0);this.camera.updateProjectionMatrix();
 }
 addCell(index,tile){
  const p=this.position(index,this.size);
  const selected=index===this.selected;
  const material=new THREE.MeshStandardMaterial({color:selected?this.theme.selected:this.theme.cell,metalness:.16,roughness:.66,emissive:selected?0x0b2637:0x020914,emissiveIntensity:selected?.18:.035});
  const plate=new THREE.Mesh(new THREE.BoxGeometry(1.02,.12,1.02),material);plate.position.set(p.x,-.01,p.z);plate.receiveShadow=true;plate.castShadow=true;this.boardGroup.add(plate);
  this.cellMaterials[index]=material;
  const hit=new THREE.Mesh(new THREE.BoxGeometry(1.04,.34,1.04),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:THREE.DoubleSide}));
  hit.position.set(p.x,.16,p.z);hit.userData.cell=index;this.boardGroup.add(hit);this.hitTargets.push(hit);
 }
 makePipe(tile,index,oldTransform){
  const p=this.position(index,this.size),root=new THREE.Group();this.boardGroup.add(root);
  const color=COLORS[tile.color]||COLORS.neutral;
  const shell=new THREE.MeshStandardMaterial({color:color.outer,metalness:.2,roughness:.24});
  const body=new THREE.MeshStandardMaterial({color:color.hex,metalness:.08,roughness:.2,emissive:color.hex,emissiveIntensity:.2});
  const highlight=new THREE.MeshStandardMaterial({color:color.highlight,metalness:.04,roughness:.16,emissive:color.highlight,emissiveIntensity:.12});
  const collar=new THREE.MeshStandardMaterial({color:color.highlight,metalness:.24,roughness:.2});
  const bore=new THREE.MeshStandardMaterial({color:0x102126,metalness:.16,roughness:.52});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.36,.39,.13,32),new THREE.MeshStandardMaterial({color:0x18312f,metalness:.52,roughness:.32}));
  base.position.y=.08;base.castShadow=true;root.add(base);
  const mask=tile.baseMask||0;
  const dirs=[new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)];
  for(let d=0;d<4;d++)if(mask&[1,2,4,8][d]){
   const v=dirs[d],end=v.clone().multiplyScalar(.52),points=[
    new THREE.Vector3(0,.27,0),
    v.clone().multiplyScalar(.18).add(new THREE.Vector3(0,.31,0)),
    v.clone().multiplyScalar(.36).add(new THREE.Vector3(0,.27,0)),
    v.clone().multiplyScalar(.52).add(new THREE.Vector3(0,.24,0))
   ];
   root.add(makeTube(points,.285,shell));
   root.add(makeTube(points,.245,body));
   const shinePoints=points.map(q=>new THREE.Vector3(q.x,q.y+.075,q.z));
   root.add(makeTube(shinePoints,.045,highlight));
   const ring=makeRing(end.clone().add(new THREE.Vector3(0,.24,0)),v,.225,collar);
   ring.material=collar;ring.scale.set(1,1,1);root.add(ring);
   const inner=new THREE.Mesh(new THREE.CircleGeometry(.17,28),bore);
   inner.position.copy(end).add(new THREE.Vector3(0,.24,0));
   inner.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize());
   root.add(inner);
   const lip=makeRing(end.clone().add(new THREE.Vector3(0,.24,0)),v,.17,highlight);lip.scale.set(.78,.78,.78);root.add(lip);
  }
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.245,24,18),body);hub.position.y=.28;hub.castShadow=true;root.add(hub);
  const hubShine=new THREE.Mesh(new THREE.SphereGeometry(.105,18,14),highlight);hubShine.position.set(-.055,.405,-.055);root.add(hubShine);
  if(tile.kind==='source'||tile.kind==='goal'){
   const endpointColor=tile.kind==='source'?0x74f4ff:0xffd36e;
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.055,12,44),new THREE.MeshStandardMaterial({color:endpointColor,metalness:.28,roughness:.2,emissive:endpointColor,emissiveIntensity:.28}));
   ring.rotation.x=Math.PI/2;ring.position.y=.39;root.add(ring);
   const marker=new THREE.Mesh(new THREE.ConeGeometry(.12,.22,8),new THREE.MeshStandardMaterial({color:endpointColor,emissive:endpointColor,emissiveIntensity:.24}));
   marker.position.y=.57;marker.rotation.x=tile.kind==='source'?-Math.PI/2:Math.PI/2;root.add(marker);
  }
  if(tile.kind==='cap'){
   const capShell=new THREE.Mesh(new THREE.SphereGeometry(.21,24,18),new THREE.MeshStandardMaterial({color:0xe5bd73,metalness:.52,roughness:.22,emissive:0x8c541e,emissiveIntensity:.16}));
   capShell.position.y=.38;capShell.scale.set(1,.68,1);root.add(capShell);
   const capRing=new THREE.Mesh(new THREE.TorusGeometry(.2,.035,10,28),collar);capRing.rotation.x=Math.PI/2;capRing.position.y=.32;root.add(capRing);
  }
  if(tile.kind==='junction'){
   const join=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,10,32),collar);join.rotation.x=Math.PI/2;join.position.y=.42;root.add(join);
  }
  if(tile.kind==='valve'){
   const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.3,10),collar);shaft.position.y=.5;root.add(shaft);
   const arrow=new THREE.Mesh(new THREE.ConeGeometry(.11,.22,8),new THREE.MeshStandardMaterial({color:0xffd18a,metalness:.35,emissive:0x8b5520,emissiveIntensity:.28}));
   arrow.position.y=.69;const out=tile.outDir||0,angle=[0,Math.PI/2,Math.PI,-Math.PI/2][out];arrow.rotation.set(Math.PI/2,angle,0);root.add(arrow);
  }
  if(tile.kind==='pump'){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.29,.06,12,36),new THREE.MeshStandardMaterial({color:tile.active?0x73e2d5:0x9c6e5d,metalness:.48,roughness:.24,emissive:tile.active?0x16786e:0x4c2016,emissiveIntensity:.25}));
   ring.rotation.x=Math.PI/2;ring.position.y=.49;root.add(ring);
   const blade=new THREE.Mesh(new THREE.BoxGeometry(.4,.065,.09),collar);blade.position.y=.53;root.add(blade);
   const blade2=blade.clone();blade2.rotation.y=Math.PI/2;root.add(blade2);root.userData.spinners=tile.active?[blade,blade2]:[];
  }
  root.position.set(p.x,.05,p.z);
  const old=oldTransform||{x:p.x,z:p.z,rotation:tile.rotation||0};
  root.position.x=old.x;root.position.z=old.z;root.rotation.y=-(old.rotation||0)*Math.PI/2;
  root.userData.motion={sx:old.x,sz:old.z,sr:-(old.rotation||0)*Math.PI/2,tx:p.x,tz:p.z,tr:-(tile.rotation||0)*Math.PI/2,start:performance.now(),duration:330};
  return root;
 }
 addBlock(tile,index){
  const p=this.position(index,this.size),g=new THREE.Group();g.position.set(p.x,.12,p.z);
  const body=new THREE.Mesh(new THREE.DodecahedronGeometry(.34,1),new THREE.MeshStandardMaterial({color:this.theme.block,metalness:.68,roughness:.26,emissive:0x0b1511,emissiveIntensity:.35}));
  body.scale.y=.74;body.castShadow=true;body.receiveShadow=true;g.add(body);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.29,.025,8,24),new THREE.MeshStandardMaterial({color:0xb18b55,metalness:.75,roughness:.22}));ring.rotation.x=Math.PI/2;ring.position.y=.02;g.add(ring);
  this.boardGroup.add(g);
 }
 renderBoard(state){
  this.state=state;
  const old=this.tileMap,oldPositions=new Map();
  old.forEach((entry,uid)=>oldPositions.set(uid,{x:entry.root.position.x,z:entry.root.position.z,rotation:-entry.root.rotation.y*2/Math.PI}));
  this.scene.remove(this.boardGroup);disposeTree(this.boardGroup);this.boardGroup=new THREE.Group();this.scene.add(this.boardGroup);
  this.hitTargets=[];this.cellMaterials=[];this.tileMap=new Map();this.size=Math.sqrt(state.board.length)|0;this.selected=state.selected===undefined?this.selected:state.selected;
  this.world=Math.max(0,Math.min(4,(Number(state.world)||1)-1));this.theme=WORLD_THEMES[this.world]||WORLD_THEMES[0];this.floor.material.color.setHex(this.theme.floor);
  const span=this.size*this.spacing+.42;
  const slab=new THREE.Mesh(new THREE.BoxGeometry(span,.32,span),new THREE.MeshStandardMaterial({color:this.theme.slab,metalness:.52,roughness:.32}));
  slab.position.y=-.2;slab.castShadow=true;slab.receiveShadow=true;this.boardGroup.add(slab);
  const rim=new THREE.Mesh(new THREE.BoxGeometry(span+.07,.08,span+.07),new THREE.MeshStandardMaterial({color:this.theme.rim,metalness:.74,roughness:.28}));rim.position.y=-.36;this.boardGroup.add(rim);
  for(let i=0;i<state.board.length;i++)this.addCell(i,state.board[i]);
  state.board.forEach((tile,index)=>{
   if(!tile)return;
   if(tile.kind==='block'){this.addBlock(tile,index);return}
   const oldTransform=oldPositions.get(tile.uid);
   const root=this.makePipe(tile,index,oldTransform);
   this.tileMap.set(tile.uid,{root,x:this.position(index,this.size).x,z:this.position(index,this.size).z,rotation:tile.rotation||0,index:index});
  });
  this.resize();
 }
 setSelected(index){
  this.selected=index;
  this.cellMaterials.forEach((m,i)=>{const active=i===index;if(!m)return;m.emissive.setHex(active?0x0b5749:0x06100e);m.emissiveIntensity=active?.42:.12;m.color.setHex(active?this.theme.selected:this.theme.cell)});
 }
 pick(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect();this.pointer.x=((clientX-rect.left)/rect.width)*2-1;this.pointer.y=-((clientY-rect.top)/rect.height)*2+1;
  this.raycaster.setFromCamera(this.pointer,this.camera);
  const hits=this.raycaster.intersectObjects(this.hitTargets,false);
  return hits.length?hits[0].object.userData.cell:-1;
 }
 addFlow(route,hex){
  if(!route||route.length<2)return null;
  const pts=route.map(i=>{const p=this.position(i,this.size);return new THREE.Vector3(p.x,.54,p.z)});
  const curve=new THREE.CatmullRomCurve3(pts),line=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(20,route.length*12),.045,8,false),new THREE.MeshBasicMaterial({color:hex,transparent:true,opacity:.32}));
  this.boardGroup.add(line);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.105,14,12),new THREE.MeshBasicMaterial({color:0xffffff}));orb.material.color.setHex(hex);this.boardGroup.add(orb);
  return{line:line,orb:orb,curve:curve};
 }
 playFlow(routes){
  this.clearFlow();
  const objects=[];
  routes.forEach(r=>{
   const edges=Array.isArray(r.edges)&&r.edges.length?r.edges:(r.route||[]).slice(1).map((cell,i)=>[(r.route||[])[i],cell]);
   edges.forEach(edge=>{const item=this.addFlow(edge,r.hex);if(item)objects.push(item)});
  });
  if(!objects.length)return Promise.resolve();
  return new Promise(resolve=>{this.flowObjects=objects;this.flowPromise={resolve:resolve,start:performance.now(),duration:2400}});
 }
 clearFlow(){
  this.flowObjects.forEach(f=>{this.boardGroup.remove(f.line);this.boardGroup.remove(f.orb);if(f.line.geometry)f.line.geometry.dispose();if(f.line.material)f.line.material.dispose();if(f.orb.geometry)f.orb.geometry.dispose();if(f.orb.material)f.orb.material.dispose()});
  this.flowObjects=[];this.flowPromise=null;
 }
 pause(){if(this.paused)return;this.paused=true;cancelAnimationFrame(this.raf)}
 resume(){if(!this.paused)return;this.paused=false;this.raf=requestAnimationFrame(this.frame)}
 frame(t){
  if(this.paused)return;
  this.raf=requestAnimationFrame(this.frame);
  const now=performance.now(),reduce=global.document&&document.documentElement.classList.contains('reduce-motion');
  this.tileMap.forEach(entry=>{
   const m=entry.root.userData.motion;
   if(m){
    const p=reduce?1:clamp01((now-m.start)/m.duration),e=ease(p);
    entry.root.position.x=m.sx+(m.tx-m.sx)*e;entry.root.position.z=m.sz+(m.tz-m.sz)*e;entry.root.rotation.y=m.sr+(m.tr-m.sr)*e;
    if(p>=1)delete entry.root.userData.motion;
   }
   if(entry.root.userData.spinners&&entry.root.userData.spinners.length&&!reduce)entry.root.userData.spinners.forEach(spinner=>{spinner.rotation.y+=.045});
  });
  if(this.flowPromise){
   const f=this.flowPromise,progress=clamp01((now-f.start)/(reduce?650:f.duration));
   this.flowObjects.forEach((o,i)=>{const p=(progress+i*.18)%1;o.curve.getPointAt(p,o.orb.position)});
   if(progress>=1){this.flowPromise=null;f.resolve()}
  }
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){
  cancelAnimationFrame(this.raf);if(this.resizeObserver)this.resizeObserver.disconnect();this.clearFlow();disposeTree(this.boardGroup);this.renderer.dispose();
 }
}
function clamp01(v){return Math.max(0,Math.min(1,v))}
global.PipeVisuals={Hero:Hero,Board:Board,FallbackBoard:FallbackBoard};
})(window);