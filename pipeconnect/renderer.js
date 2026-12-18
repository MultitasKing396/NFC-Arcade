(function(global){
'use strict';
const THREE=global.THREE;
const COLORS={aqua:{body:0x00dfff,deep:0x034b70,shine:0xb7f7ff,metal:0xf0ffff},coral:{body:0xff4b32,deep:0x76170f,shine:0xffc0ad,metal:0xfff0e9},violet:{body:0xc52cff,deep:0x48105f,shine:0xf0baff,metal:0xffedff},lime:{body:0x9dff16,deep:0x315b08,shine:0xe3ff9e,metal:0xf5ffdf}};
const PIPE_PALETTES={
 straight:{body:0x168cff,deep:0x06477f,shine:0x9bdcff,metal:0xd9f1ff},
 elbow:{body:0x28c765,deep:0x075c31,shine:0xa6f4bd,metal:0xe0ffeb},
 tee:{body:0xff3f46,deep:0x7d111c,shine:0xffa5a9,metal:0xffe6e7},
 cross:{body:0xb34bea,deep:0x511b75,shine:0xe1b0ff,metal:0xf4e2ff},
 cap:{body:0x93a7b5,deep:0x3d5362,shine:0xd8e7ef,metal:0xf0f6fa},
 source:{body:0x00dfff,deep:0x00536e,shine:0xb9f7ff,metal:0xf0ffff},
 goal:{body:0xffc45b,deep:0x805018,shine:0xffedb5,metal:0xfff7dc}
};
function pipePalette(tile){
 if(tile.kind==='source')return PIPE_PALETTES.source;
 if(tile.kind==='goal')return PIPE_PALETTES.goal;
 const mask=tile.baseMask||0,bits=[1,2,4,8].filter(bit=>mask&bit),count=bits.length;
 if(count>=4)return PIPE_PALETTES.cross;
 if(count===3)return PIPE_PALETTES.tee;
 if(count===2)return (mask===5||mask===10)?PIPE_PALETTES.straight:PIPE_PALETTES.elbow;
 return PIPE_PALETTES.cap;
}
const WORLDS=[
 {bg:0x06121e,plate:0x0b2132,cell:0x315a73,selected:0x4d8eaa,edge:0x19364b,accent:0x39dfff},
 {bg:0x1a110c,plate:0x35251a,cell:0x4c3626,selected:0x765034,edge:0x67452b,accent:0xe7a55c},
 {bg:0x100d22,plate:0x252044,cell:0x373062,selected:0x5b4c91,edge:0x39315b,accent:0xb39af1},
 {bg:0x100f16,plate:0x2d2521,cell:0x49352c,selected:0x76503d,edge:0x704c3c,accent:0xf18b76},
 {bg:0x06161e,plate:0x12313e,cell:0x1c4857,selected:0x2b6b78,edge:0x275463,accent:0x65dfe5}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>1-Math.pow(1-t,3);
function disposeTree(root){
 root.traverse(o=>{
  if(o.geometry)o.geometry.dispose();
  if(o.material){
   const disposeMaterial=m=>{if(m.map)m.map.dispose();m.dispose()};
   if(Array.isArray(o.material))o.material.forEach(disposeMaterial);else disposeMaterial(o.material);
  }
 });
}
function tube(points,radius,material,segments=32){
 const curve=new THREE.CatmullRomCurve3(points);
 return new THREE.Mesh(new THREE.TubeGeometry(curve,segments,radius,14,false),material);
}
function torusAt(position,direction,radius,tubeRadius,material){
 const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tubeRadius,12,36),material);
 mesh.position.copy(position);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.clone().normalize());return mesh;
}
function makeMaterial(color,roughness=.22,metalness=.12,extra={}){
 const opts={color,roughness,metalness};
 if(THREE.MeshPhysicalMaterial){opts.clearcoat=.85;opts.clearcoatRoughness=.16}
 return new (THREE.MeshPhysicalMaterial||THREE.MeshStandardMaterial)(Object.assign(opts,extra));
}
function pipeDirection(d){return [new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)][d]}
function endpointBadge(text,bg,fg){
 const canvas=global.document.createElement('canvas');canvas.width=256;canvas.height=80;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=bg;ctx.strokeStyle=fg;ctx.lineWidth=5;
 ctx.beginPath();ctx.moveTo(20,5);ctx.lineTo(236,5);ctx.quadraticCurveTo(251,5,251,20);ctx.lineTo(251,60);ctx.quadraticCurveTo(251,75,236,75);ctx.lineTo(20,75);ctx.quadraticCurveTo(5,75,5,60);ctx.lineTo(5,20);ctx.quadraticCurveTo(5,5,20,5);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle=fg;ctx.font='900 38px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,42);
 const texture=new THREE.CanvasTexture(canvas);texture.needsUpdate=true;
 const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false});
 const sprite=new THREE.Sprite(material);sprite.scale.set(.92,.29,1);sprite.renderOrder=20;return sprite;
}
function makeRoundBox(w,h,d,r,material){
 const root=new THREE.Group(),layers=[{w:w,h:h*.74,d:d,r:r},{w:w*.965,h:h*.45,d:d*.965,r:r*.75}];
 const bottom=new THREE.Mesh(new THREE.BoxGeometry(layers[0].w,layers[0].h,layers[0].d),material);root.add(bottom);
 return root;
}
class FallbackBoard{
 constructor(canvas,options){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.options=options||{};this.isFallback=true;this.state=null;this.analysis=null;this.size=5;this.spacing=1;this.selected=-1;this.onTap=null;this.onDrag=null;this.onInvalidDrop=null;this.pointer=null;this.dragPreview=-1;this.flowObjects=[];
  this.canvas.style.touchAction='none';this.canvas.addEventListener('pointerdown',e=>this.down(e),{passive:false});this.canvas.addEventListener('pointermove',e=>this.move(e),{passive:false});this.canvas.addEventListener('pointerup',e=>this.up(e),{passive:false});this.canvas.addEventListener('pointercancel',()=>this.cancel());
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);this.resize();
 }
 resize(){const r=this.canvas.getBoundingClientRect(),w=Math.max(1,r.width||360),h=Math.max(1,r.height||450),d=Math.min(global.devicePixelRatio||1,2);this.width=w;this.height=h;this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);this.ctx.setTransform(d,0,0,d,0,0);this.draw()}
 position(i){const c=i%this.size,r=Math.floor(i/this.size);return{x:this.originX+(c-(this.size-1)/2)*this.cell,z:this.originY+(r-(this.size-1)/2)*this.cell}}
 cellAt(x,y){if(!this.layout)return-1;const c=Math.floor((x-this.layout.x)/this.cell),r=Math.floor((y-this.layout.y)/this.cell);return r<0||c<0||r>=this.size||c>=this.size?-1:r*this.size+c}
 down(e){const rect=this.canvas.getBoundingClientRect(),cell=this.cellAt(e.clientX-rect.left,e.clientY-rect.top),tile=this.state&&this.state.board[cell];this.pointer={x:e.clientX,y:e.clientY,cell,tile:tile&&tile.movable&&!tile.fixed?tile:null,dragging:false};try{this.canvas.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault()}
 move(e){if(!this.pointer||!this.pointer.tile)return;const dist=Math.hypot(e.clientX-this.pointer.x,e.clientY-this.pointer.y);if(dist<6&&!this.pointer.dragging)return;this.pointer.dragging=true;const r=this.canvas.getBoundingClientRect();this.dragPreview=this.cellAt(e.clientX-r.left,e.clientY-r.top);this.draw();e.preventDefault()}
 up(e){if(!this.pointer)return;const p=this.pointer;this.pointer=null;const r=this.canvas.getBoundingClientRect(),end=this.cellAt(e.clientX-r.left,e.clientY-r.top),dist=Math.hypot(e.clientX-p.x,e.clientY-p.y);this.dragPreview=-1;if(p.cell>=0){if(p.dragging||dist>9){if(p.tile&&end>=0&&end!==p.cell&&this.state.board[end]===null&&this.onDrag)this.onDrag(p.cell,end);else if(p.tile&&this.onInvalidDrop)this.onInvalidDrop()}else if(this.onTap)this.onTap(p.cell)}this.draw();e.preventDefault()}
 cancel(){this.pointer=null;this.dragPreview=-1;this.draw()}
 renderBoard(state,analysis){this.state=state;this.size=state.size||Math.round(Math.sqrt(state.board.length));this.analysis=analysis||null;this.draw()}
 updateFlow(analysis){this.analysis=analysis;this.draw()}
 setSelected(i){this.selected=i;this.draw()}
 playCelebration(){return new Promise(resolve=>global.setTimeout(resolve,700))}
 pause(){}resume(){this.resize()}dispose(){if(this.resizeObserver)this.resizeObserver.disconnect()}
 draw(){
  if(!this.ctx)return;const c=this.ctx,w=this.width||360,h=this.height||450,s=this.size;c.clearRect(0,0,w,h);
  const bg=c.createRadialGradient(w*.5,h*.45,3,w*.5,h*.48,Math.max(w,h)*.8);bg.addColorStop(0,'rgba(33,110,142,.35)');bg.addColorStop(1,'rgba(4,12,24,0)');c.fillStyle=bg;c.fillRect(0,0,w,h);
  const cell=Math.min((w-38)/s,(h-50)/s),bw=cell*s,bh=cell*s,x=(w-bw)/2,y=(h-bh)/2;this.layout={x,y};this.cell=cell;this.originX=x+cell/2;this.originY=y+cell/2;
  c.save();c.shadowColor='#0009';c.shadowBlur=22;c.fillStyle='#102236';roundRect(c,x-8,y-8,bw+16,bh+16,16);c.fill();c.shadowBlur=0;c.strokeStyle='#c99a5a';c.lineWidth=2;c.stroke();
  const active=new Set();(this.analysis?.routes||[]).forEach(r=>(r.edges||[]).forEach(e=>{active.add(e[0]+'>'+e[1]);active.add(e[1]+'>'+e[0])}));
  for(let i=0;i<s*s;i++){
   const col=i%s,row=Math.floor(i/s),cx=x+(col+.5)*cell,cy=y+(row+.5)*cell,t=this.state&&this.state.board[i];
   c.fillStyle=i===this.selected?'#2d6177':'#1b384d';roundRect(c,x+col*cell+2,y+row*cell+2,cell-4,cell-4,Math.max(4,cell*.1));c.fill();
   c.strokeStyle='rgba(146,194,214,.18)';c.lineWidth=1;c.stroke();
   if(!t)continue;if(t.kind==='block'){c.fillStyle='#607080';roundRect(c,cx-cell*.2,cy-cell*.2,cell*.4,cell*.4,4);c.fill();continue}
   const pal=pipePalette(t);let mask=t.baseMask||0;for(let n=0;n<(t.rotation||0);n++)mask=((mask<<1)&15)|(mask>>3);
   const dirs=[{bit:1,x:0,y:-1},{bit:2,x:1,y:0},{bit:4,x:0,y:1},{bit:8,x:-1,y:0}],arm=cell*.37;
   dirs.forEach(d=>{if(!(mask&d.bit))return;const ex=cx+d.x*arm,ey=cy+d.y*arm;
    c.lineCap='round';c.lineWidth=cell*.29;c.strokeStyle='#071a2a';c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();
    c.lineWidth=cell*.22;c.strokeStyle='#'+pal.body.toString(16).padStart(6,'0');c.shadowColor='#'+pal.body.toString(16).padStart(6,'0');c.shadowBlur=cell*.1;c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();c.shadowBlur=0;
    c.fillStyle='#'+pal.deep.toString(16).padStart(6,'0');c.beginPath();c.arc(ex,ey,cell*.145,0,Math.PI*2);c.fill();c.fillStyle='#'+pal.body.toString(16).padStart(6,'0');c.beginPath();c.arc(ex,ey,cell*.11,0,Math.PI*2);c.fill();c.fillStyle='#10263a';c.beginPath();c.arc(ex,ey,cell*.06,0,Math.PI*2);c.fill();c.strokeStyle='#'+pal.metal.toString(16).padStart(6,'0');c.lineWidth=2;c.beginPath();c.arc(ex,ey,cell*.11,0,Math.PI*2);c.stroke();
   });
   c.fillStyle='#'+pal.deep.toString(16).padStart(6,'0');c.beginPath();c.arc(cx,cy,cell*.18,0,Math.PI*2);c.fill();c.fillStyle='#'+pal.body.toString(16).padStart(6,'0');c.beginPath();c.arc(cx,cy,cell*.14,0,Math.PI*2);c.fill();
   if(t.kind==='source'||t.kind==='goal'){
    const source=t.kind==='source',accent=source?'#62edff':'#ffd06d',label=source?'START':'ZIEL';
    c.save();c.shadowColor=accent;c.shadowBlur=cell*.22;c.strokeStyle=accent;c.lineWidth=Math.max(4,cell*.065);c.beginPath();c.arc(cx,cy,cell*.31,0,Math.PI*2);c.stroke();c.lineWidth=Math.max(2,cell*.025);c.beginPath();c.arc(cx,cy,cell*.39,0,Math.PI*2);c.stroke();c.shadowBlur=0;
    c.fillStyle=source?'#063846':'#50350c';roundRect(c,cx-cell*.34,cy+cell*.27,cell*.68,Math.max(12,cell*.22),5);c.fill();
    c.strokeStyle=accent;c.lineWidth=1.5;roundRect(c,cx-cell*.34,cy+cell*.27,cell*.68,Math.max(12,cell*.22),5);c.stroke();
    c.fillStyle=accent;c.font='900 '+Math.max(7,cell*.115)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(label,cx,cy+cell*.38);c.restore();
   }
   if(this.dragPreview===i){c.strokeStyle='#35f4ff';c.lineWidth=4;c.beginPath();c.arc(cx,cy,cell*.45,0,Math.PI*2);c.stroke()}
  }
  // Draw directional flow arrows over the connected paths.
  (this.analysis?.routes||[]).forEach(route=>{
   const palette=(global.PipeEngine?.COLORS||[]).find(item=>item.id===route.color),flowColor=palette?palette.css:'#b8f5ff';
   (route.flowEdges||[]).forEach(edge=>{
    const from=edge[0],to=edge[1],fx=x+((from%s)+.5)*cell,fy=y+(Math.floor(from/s)+.5)*cell,tx=x+((to%s)+.5)*cell,ty=y+(Math.floor(to/s)+.5)*cell;
    const dx=tx-fx,dy=ty-fy,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,mx=fx+dx*.7,my=fy+dy*.7,head=cell*.15,wing=cell*.11;
    c.save();c.strokeStyle=flowColor;c.fillStyle=flowColor;c.lineWidth=Math.max(2.5,cell*.065);c.shadowColor=flowColor;c.shadowBlur=cell*.13;
    c.beginPath();c.moveTo(fx+dx*.34,fy+dy*.34);c.lineTo(mx, my);c.stroke();
    c.beginPath();c.moveTo(mx+ux*head,my+uy*head);c.lineTo(mx-ux*head-uy*wing,my-uy*head+ux*wing);c.lineTo(mx-ux*head+uy*wing,my-uy*head-ux*wing);c.closePath();c.fill();c.restore();
   });
  });
  c.restore();
 }
}
function roundRect(c,x,y,w,h,r){const q=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+q,y);c.lineTo(x+w-q,y);c.quadraticCurveTo(x+w,y,x+w,y+q);c.lineTo(x+w,y+h-q);c.quadraticCurveTo(x+w,y+h,x+w-q,y+h);c.lineTo(x+q,y+h);c.quadraticCurveTo(x,y+h,x,y+h-q);c.lineTo(x,y+q);c.quadraticCurveTo(x,y,x+q,y);c.closePath()}
class Board{
 constructor(canvas,options){
  this.canvas=canvas;this.options=options||{};this.hero=!!this.options.hero;
  if(!THREE)return new FallbackBoard(canvas,this.options);
  this.scene=new THREE.Scene();
  try{this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})}catch(error){console.warn('PipeConnect WebGL fallback',error);return new FallbackBoard(canvas,this.options)}
  this.renderer.setPixelRatio(Math.min(global.devicePixelRatio||1,1.6));this.renderer.setClearColor(0x000000,0);
  if(THREE.SRGBColorSpace!==undefined&&'outputColorSpace' in this.renderer)this.renderer.outputColorSpace=THREE.SRGBColorSpace;else if(THREE.sRGBEncoding!==undefined)this.renderer.outputEncoding=THREE.sRGBEncoding;
  this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.32;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,120);
  this.scene.add(new THREE.AmbientLight(0xb9d8ec,.72));
  const key=new THREE.DirectionalLight(0xffe6cc,2.1);key.position.set(7,12,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-18;key.shadow.camera.right=18;key.shadow.camera.top=18;key.shadow.camera.bottom=-18;this.scene.add(key);
  const fill=new THREE.PointLight(0x39cfff,1.35,32);fill.position.set(-7,6,-7);this.scene.add(fill);
  const rim=new THREE.PointLight(0xc16cff,.7,28);rim.position.set(5,5,8);this.scene.add(rim);
  this.world=1;this.theme=WORLDS[0];this.floor=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshStandardMaterial({color:0x071421,roughness:.94,metalness:.05}));this.floor.rotation.x=-Math.PI/2;this.floor.position.y=-.85;this.floor.receiveShadow=true;this.scene.add(this.floor);
  this.boardGroup=new THREE.Group();this.scene.add(this.boardGroup);this.hitTargets=[];this.cellMaterials=[];this.tileMap=new Map();this.flowObjects=[];this.leakObjects=[];this.size=5;this.spacing=1.12;this.selected=-1;this.state=null;this.analysis=null;this.pointerDown=null;this.dragPreview=-1;this.onTap=null;this.onDrag=null;this.onInvalidDrop=null;this.paused=false;
  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();
  if(!this.hero)this.bindPointer();
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);
  this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
 }
 position(i){const c=i%this.size,r=Math.floor(i/this.size);return{x:(c-(this.size-1)/2)*this.spacing,z:(r-(this.size-1)/2)*this.spacing}}
 bindPointer(){
  const c=this.canvas;
  const reset=()=>{
   if(this.pointerDown&&this.pointerDown.root){const e=this.pointerDown.root.userData.dragOrigin;if(e){this.pointerDown.root.position.set(e.x,e.y,e.z);this.pointerDown.root.scale.setScalar(1)}}
   if(this.dragPreview>=0&&this.cellMaterials[this.dragPreview]){const m=this.cellMaterials[this.dragPreview];m.color.setHex(this.theme.cell);m.emissive.setHex(0x071522);m.emissiveIntensity=.075}
   this.dragPreview=-1;
  };
  c.addEventListener('pointerdown',e=>{
   if(e.button!==undefined&&e.button!==0)return;
   const cell=this.pick(e.clientX,e.clientY),tile=this.state&&this.state.board[cell],entry=tile&&this.tileMap.get(tile.uid);
   this.pointerDown={x:e.clientX,y:e.clientY,cell,id:e.pointerId,tile:tile&&tile.movable&&!tile.fixed?tile:null,root:entry&&tile.movable&&!tile.fixed?entry.root:null,dragging:false};
   if(this.pointerDown.root){const p=this.pointerDown.root.position.clone();this.pointerDown.root.userData.dragOrigin={x:p.x,y:p.y,z:p.z};this.pointerDown.root.position.y+=.55;this.pointerDown.root.scale.setScalar(1.1);this.pointerDown.root.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissive.setHex(0x143948)})}
   try{c.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault();
  },{passive:false});
  c.addEventListener('pointermove',e=>{
   const p=this.pointerDown;if(!p||!p.root)return;
   const dist=Math.hypot(e.clientX-p.x,e.clientY-p.y);if(dist<6&&!p.dragging)return;p.dragging=true;
   const target=this.pick(e.clientX,e.clientY);
   if(target>=0){const pos=this.position(target),occupant=this.state.board[target];p.root.position.set(pos.x,.92,pos.z);this.dragPreview=target;
    this.cellMaterials.forEach((m,i)=>{if(!m)return;if(i===target){m.emissive.setHex(occupant===null?0x16b879:0xb52d42);m.emissiveIntensity=.9;m.color.setHex(occupant===null?0x69d7ad:0xd87882)}else if(i===this.selected){m.emissive.setHex(0x08718d);m.emissiveIntensity=.48}else{m.emissive.setHex(0x071522);m.emissiveIntensity=.075;m.color.setHex(this.theme.cell)}});
   }else{this.dragPreview=-1}
   e.preventDefault();
  },{passive:false});
  c.addEventListener('pointerup',e=>{
   if(!this.pointerDown)return;const p=this.pointerDown,dist=Math.hypot(e.clientX-p.x,e.clientY-p.y),end=this.pick(e.clientX,e.clientY),tile=p.tile;
   const valid=!!(tile&&p.cell>=0&&end>=0&&end!==p.cell&&this.state&&this.state.board[end]===null&&(p.dragging||dist>9));
   if(valid){this.pointerDown=null;if(p.root)p.root.scale.setScalar(1);this.dragPreview=-1;if(this.onDrag)this.onDrag(p.cell,end)}
   else{reset();this.pointerDown=null;if(p.cell>=0){if(p.dragging||dist>9){if(tile&&this.onInvalidDrop)this.onInvalidDrop()}else if(this.onTap)this.onTap(p.cell)}}
   e.preventDefault();
  },{passive:false});
  c.addEventListener('pointercancel',()=>{reset();this.pointerDown=null});
  c.addEventListener('contextmenu',e=>e.preventDefault());
 }
 pick(x,y){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return-1;
  this.pointer.x=((x-r.left)/r.width)*2-1;this.pointer.y=-((y-r.top)/r.height)*2+1;
  this.raycaster.setFromCamera(this.pointer,this.camera);
  const hits=this.raycaster.intersectObjects(this.hitTargets,false);return hits.length?hits[0].object.userData.cell:-1;
 }
 addBoardBase(){
  const span=this.size*this.spacing+.38;
  const under=new THREE.Mesh(new THREE.BoxGeometry(span+.24,.38,span+.24),makeMaterial(0x101f2d,.36,.68));under.position.y=-.34;under.castShadow=true;under.receiveShadow=true;this.boardGroup.add(under);
  const brass=new THREE.Mesh(new THREE.BoxGeometry(span+.3,.075,span+.3),makeMaterial(this.theme.accent,.24,.8));brass.position.y=-.55;this.boardGroup.add(brass);
  const top=new THREE.Mesh(new THREE.BoxGeometry(span+.12,.14,span+.12),makeMaterial(this.theme.plate,.32,.54));top.position.y=-.25;top.castShadow=true;top.receiveShadow=true;this.boardGroup.add(top);
  const corner=span/2-.16;
  for(const x of [-corner,corner])for(const z of [-corner,corner]){
   const screw=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.018,20),makeMaterial(0xd4b47d,.28,.8));screw.rotation.x=Math.PI/2;screw.position.set(x,-.17,z);this.boardGroup.add(screw);
  }
  const floorGlow=new THREE.Mesh(new THREE.PlaneGeometry(span+.5,span+.5),new THREE.MeshBasicMaterial({color:this.theme.accent,transparent:true,opacity:.025,side:THREE.DoubleSide}));floorGlow.rotation.x=-Math.PI/2;floorGlow.position.y=-.155;this.boardGroup.add(floorGlow);
 }
 addCell(i){
  const p=this.position(i),selected=i===this.selected,mat=makeMaterial(selected?this.theme.selected:this.theme.cell,.55,.35,{emissive:selected?0x0d3848:0x020914,emissiveIntensity:selected?.22:.035});
  const tile=new THREE.Mesh(new THREE.BoxGeometry(1.04,.12,1.04),mat);tile.position.set(p.x,-.14,p.z);tile.castShadow=true;tile.receiveShadow=true;this.boardGroup.add(tile);this.cellMaterials[i]=mat;
  const hit=new THREE.Mesh(new THREE.BoxGeometry(1.12,.42,1.12),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:THREE.DoubleSide}));hit.position.set(p.x,.12,p.z);hit.userData.cell=i;this.boardGroup.add(hit);this.hitTargets.push(hit);
 }
 makePipe(tile,index,oldTransform){
  const p=this.position(index),root=new THREE.Group(),pal=pipePalette(tile);
  const shell=makeMaterial(pal.deep,.27,.22),body=makeMaterial(pal.body,.16,.035,{emissive:pal.body,emissiveIntensity:.56}),shine=makeMaterial(pal.shine,.16,.025,{emissive:pal.shine,emissiveIntensity:.12}),metal=makeMaterial(pal.metal,.2,.32);
  const endpoint=tile.kind==='source'||tile.kind==='goal';const footColor=tile.kind==='source'?0x075b76:tile.kind==='goal'?0x76501d:0x172b38;const foot=new THREE.Mesh(new THREE.CylinderGeometry(endpoint ? .5 : .39,endpoint ? .53 : .42,.16,40),makeMaterial(footColor,.3,.58));foot.position.y=-.045;foot.castShadow=true;root.add(foot);
  const mask=tile.baseMask||0;
  for(let d=0;d<4;d++)if(mask&[1,2,4,8][d]){
   const v=pipeDirection(d),end=v.clone().multiplyScalar(.49),pts=[new THREE.Vector3(0,.27,0),v.clone().multiplyScalar(.17).add(new THREE.Vector3(0,.31,0)),v.clone().multiplyScalar(.34).add(new THREE.Vector3(0,.29,0)),v.clone().multiplyScalar(.49).add(new THREE.Vector3(0,.27,0))];
   root.add(tube(pts,.255,shell));root.add(tube(pts,.222,body));root.add(tube(pts.map(q=>new THREE.Vector3(q.x,q.y+.12,q.z)),.035,shine));
   root.add(torusAt(end.clone().add(new THREE.Vector3(0,.27,0)),v,.222,.047,metal));
   const inner=new THREE.Mesh(new THREE.CircleGeometry(.17,32),makeMaterial(0x071522,.45,.08));inner.position.copy(end).add(new THREE.Vector3(0,.27,0)).add(v.clone().multiplyScalar(-.008));inner.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v);root.add(inner);
   const innerLip=torusAt(end.clone().add(new THREE.Vector3(0,.27,0)).add(v.clone().multiplyScalar(-.012)),v,.163,.018,shine);root.add(innerLip);
  }
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.235,28,20),body);hub.position.y=.28;hub.castShadow=true;root.add(hub);
  const glint=new THREE.Mesh(new THREE.SphereGeometry(.072,18,14),shine);glint.position.set(-.072,.45,-.08);root.add(glint);
  if(tile.kind==='source'||tile.kind==='goal'){
   const source=tile.kind==='source',a=source?0x39e8ff:0xffc45b;
   const halo=new THREE.Mesh(new THREE.TorusGeometry(source ? .49 : .53,source ? .08 : .09,14,64),makeMaterial(a,.12,.38,{emissive:a,emissiveIntensity:1.25}));halo.rotation.x=Math.PI/2;halo.position.y=.46;root.add(halo);
   const innerHalo=new THREE.Mesh(new THREE.TorusGeometry(source ? .32 : .36,.04,10,56),makeMaterial(source?0xaaf8ff:0xffedb5,.14,.3,{emissive:source?0x58dfff:0xffd36f,emissiveIntensity:.8}));innerHalo.rotation.x=Math.PI/2;innerHalo.position.y=.48;root.add(innerHalo);
   const core=new THREE.Mesh(source?new THREE.CylinderGeometry(.22,.27,.18,32):new THREE.OctahedronGeometry(.245,1),makeMaterial(a,.1,.2,{emissive:a,emissiveIntensity:1.4}));core.position.y=source ? .5 : .54;root.add(core);
   if(source){
    let outDir=new THREE.Vector3(1,0,0);
    for(let d=0;d<4;d++)if(mask&[1,2,4,8][d]){outDir=pipeDirection(d);break}
    const arrow=new THREE.Mesh(new THREE.ConeGeometry(.17,.38,7),makeMaterial(0xe4fdff,.12,.15,{emissive:0x7deeff,emissiveIntensity:1.1}));
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),outDir.clone().normalize());
    arrow.position.copy(outDir.clone().multiplyScalar(.56)).add(new THREE.Vector3(0,.63,0));root.add(arrow);
    const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.36,12),new THREE.MeshBasicMaterial({color:0x8ff7ff}));beacon.position.set(0,.91,0);root.add(beacon);
   }else{
    const target=new THREE.Mesh(new THREE.TorusGeometry(.19,.052,12,40),makeMaterial(0xfff0bd,.12,.28,{emissive:0xffc45b,emissiveIntensity:1}));target.rotation.x=Math.PI/2;target.position.y=.72;root.add(target);
    const center=new THREE.Mesh(new THREE.SphereGeometry(.09,20,16),makeMaterial(0xfff5d6,.12,.16,{emissive:0xffd36f,emissiveIntensity:1.2}));center.position.y=.73;root.add(center);
   }
   const badge=endpointBadge(source?'START':'ZIEL',source?'#064459':'#60400d',source?'#bafaff':'#fff0bd');
   badge.position.set(0,1.28,0);root.add(badge);
   root.userData.halo=halo;root.userData.core=core;root.userData.innerHalo=innerHalo;root.userData.isSource=source;
  }
  if(tile.kind==='cap'){const cap=new THREE.Mesh(new THREE.SphereGeometry(.2,24,18),metal);cap.position.y=.36;cap.scale.set(1,.72,1);root.add(cap)}
  if(tile.kind==='junction'){const trim=new THREE.Mesh(new THREE.TorusGeometry(.24,.028,8,28),metal);trim.rotation.x=Math.PI/2;trim.position.y=.47;root.add(trim)}
  root.position.set(p.x,.02,p.z);
  const old=oldTransform||{x:p.x,z:p.z,rotation:0};root.position.x=old.x;root.position.z=old.z;root.rotation.y=-(old.rotation||0)*Math.PI/2;
  root.userData.motion={sx:old.x,sz:old.z,sr:-(old.rotation||0)*Math.PI/2,tx:p.x,tz:p.z,tr:-(tile.rotation||0)*Math.PI/2,start:performance.now(),duration:330};
  return root;
 }
 addBlock(tile,index){const p=this.position(index),g=new THREE.Group();g.position.set(p.x,.08,p.z);const body=new THREE.Mesh(new THREE.DodecahedronGeometry(.34,1),makeMaterial(0x657584,.3,.62));body.scale.y=.74;body.castShadow=true;g.add(body);const band=new THREE.Mesh(new THREE.TorusGeometry(.3,.03,10,30),makeMaterial(this.theme.accent,.22,.65));band.rotation.x=Math.PI/2;band.position.y=.04;g.add(band);this.boardGroup.add(g)}
 renderBoard(state,analysis){
  this.state=state;this.analysis=analysis||this.analysis;const previous=new Map();
  this.tileMap.forEach((entry,id)=>previous.set(id,{x:entry.root.position.x,z:entry.root.position.z,rotation:-entry.root.rotation.y*2/Math.PI}));
  if(this.boardGroup){this.scene.remove(this.boardGroup);disposeTree(this.boardGroup)}
  this.boardGroup=new THREE.Group();this.scene.add(this.boardGroup);this.hitTargets=[];this.cellMaterials=[];this.tileMap=new Map();this.size=state.size||Math.sqrt(state.board.length)|0;this.world=clamp(state.world||1,1,5);this.theme=WORLDS[this.world-1];
  this.addBoardBase();for(let i=0;i<state.board.length;i++)this.addCell(i);
  state.board.forEach((tile,i)=>{if(!tile)return;if(tile.kind==='block'){this.addBlock(tile,i);return}const old=previous.get(tile.uid),root=this.makePipe(tile,i,old);this.boardGroup.add(root);this.tileMap.set(tile.uid,{root,index:i})});
  this.resize();if(analysis)this.updateFlow(analysis);
 }
 updateFlow(analysis){
  this.analysis=analysis;this.clearFlow();
  if(!analysis)return;
  analysis.routes.forEach(route=>{
   const pal=COLORS[route.color]||COLORS.aqua;
   (route.edges||[]).forEach(edge=>{
    const a=this.position(edge[0]),b=this.position(edge[1]),start=new THREE.Vector3(a.x,.47,a.z),end=new THREE.Vector3(b.x,.47,b.z);
    const curve=new THREE.LineCurve3(start,end);
    const line=new THREE.Mesh(new THREE.TubeGeometry(curve,18,.055,10,false),new THREE.MeshBasicMaterial({color:pal.body,transparent:true,opacity:.78,depthWrite:false}));this.boardGroup.add(line);this.flowObjects.push({line});
   });
   (route.flowEdges||[]).forEach((edge,index)=>{
    const a=this.position(edge[0]),b=this.position(edge[1]),start=new THREE.Vector3(a.x,.58,a.z),end=new THREE.Vector3(b.x,.58,b.z),direction=end.clone().sub(start).normalize();
    const arrow=new THREE.Mesh(new THREE.ConeGeometry(.13,.3,8),new THREE.MeshBasicMaterial({color:pal.shine,transparent:true,opacity:.98,depthWrite:false}));
    arrow.position.lerpVectors(start,end,.69);arrow.position.y=.64;arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);this.boardGroup.add(arrow);this.flowObjects.push({mesh:arrow});
    const particle=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),new THREE.MeshBasicMaterial({color:pal.shine,transparent:true,opacity:.98}));
    this.boardGroup.add(particle);
    this.flowObjects.push({particle,start,end,phase:index*.31});
   });
   (route.leaks||[]).forEach(leak=>{
    const p=this.position(leak.index),v=pipeDirection(leak.dir),pos=new THREE.Vector3(p.x+v.x*.52,.31,p.z+v.z*.52);
    const drop=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),new THREE.MeshBasicMaterial({color:pal.body,transparent:true,opacity:.88}));drop.position.copy(pos);this.boardGroup.add(drop);
    this.leakObjects.push({mesh:drop,base:pos,seed:Math.random()*6.28});
   });
  });
 }
 clearFlow(){
  for(const o of this.flowObjects){
   const object=o.line||o.particle||o.mesh;if(!object)continue;
   this.boardGroup.remove(object);object.geometry.dispose();object.material.dispose();
  }
  for(const o of this.leakObjects){this.boardGroup.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.dispose()}
  this.flowObjects=[];this.leakObjects=[];
 }
 resize(){
  const w=Math.max(1,this.canvas.clientWidth||this.canvas.parentElement?.clientWidth||360),h=Math.max(1,this.canvas.clientHeight||this.canvas.parentElement?.clientHeight||420);
  this.renderer.setSize(w,h,false);const span=this.size*this.spacing+.6,aspect=w/h,vertical=Math.max(span*1.52,span*1.28/aspect);
  this.camera.left=-vertical*aspect/2;this.camera.right=vertical*aspect/2;this.camera.top=vertical/2;this.camera.bottom=-vertical/2;
  this.camera.position.set(this.size*.72,this.size*2.05,this.size*1.28);this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();
 }
 setSelected(index){
  this.selected=index;this.cellMaterials.forEach((mat,i)=>{if(!mat)return;const active=i===index;mat.color.setHex(active?this.theme.selected:this.theme.cell);mat.emissive.setHex(active?0x08718d:0x071522);mat.emissiveIntensity=active?.36:.075});
 }
 frame(t){
  if(this.paused)return;this.raf=requestAnimationFrame(this.frame);const now=t*.001,reduce=global.document&&document.documentElement.classList.contains('reduce-motion');
  if(this.hero){this.boardGroup.rotation.y=reduce?-.09:Math.sin(now*.22)*.09-.09;this.boardGroup.rotation.x=reduce?0:Math.sin(now*.33)*.018}
  this.tileMap.forEach(entry=>{
   const root=entry.root,m=root.userData.motion;
   if(m){const p=reduce?1:clamp((performance.now()-m.start)/m.duration,0,1),e=ease(p);root.position.x=m.sx+(m.tx-m.sx)*e;root.position.z=m.sz+(m.tz-m.sz)*e;root.rotation.y=m.sr+(m.tr-m.sr)*e;if(p>=1)delete root.userData.motion}
   if(root.userData.halo&&!reduce){const pulse=1+Math.sin(now*2.7+entry.index)*.08;root.userData.halo.scale.setScalar(pulse);root.userData.core.scale.setScalar(1+Math.sin(now*3.2+entry.index)*.1);if(root.userData.innerHalo)root.userData.innerHalo.scale.setScalar(1+Math.sin(now*2.2+entry.index)*.045)}
  });
  this.flowObjects.forEach((o,i)=>{if(!o.particle)return;const p=reduce?.62:(now*.42+(o.phase!==undefined?o.phase:i*.23))%1;o.particle.position.lerpVectors(o.start,o.end,p)});
  this.leakObjects.forEach(o=>{o.mesh.position.y=o.base.y+Math.abs(Math.sin(now*2.5+o.seed))*.18;o.mesh.material.opacity=.42+Math.sin(now*3+o.seed)*.25});
  this.renderer.render(this.scene,this.camera);
 }
 playCelebration(){
  const started=performance.now();return new Promise(resolve=>{const check=()=>{if(performance.now()-started>1500)resolve();else requestAnimationFrame(check)};check()});
 }
 pause(){if(this.paused)return;this.paused=true;cancelAnimationFrame(this.raf)}
 resume(){if(!this.paused)return;this.paused=false;this.raf=requestAnimationFrame(this.frame)}
 dispose(){this.pause();if(this.resizeObserver)this.resizeObserver.disconnect();this.clearFlow();disposeTree(this.boardGroup);this.renderer.dispose()}
}
class Hero{
 constructor(canvas){
  const E=global.PipeEngine,size=6,board=Array(size*size).fill(null),streamInfo=[];
  const rows=[0,1,3,4],shapeMasks=[10,3,11,15];
  E.COLORS.forEach((color,s)=>{
   const row=rows[s],source=row*size,goal=row*size+size-1;
   streamInfo.push({index:s,color:color.id,name:color.name,hex:color.hex,css:color.css,sourceIndex:source,goalIndex:goal});
   for(let col=0;col<size;col++){
    const index=row*size+col,mask=col===0?2:col===size-1?8:shapeMasks[s],kind=col===0?'source':col===size-1?'goal':'pipe';
    board[index]={uid:'HERO-'+s+'-'+col,kind,color:color.id,finish:color.id,baseMask:mask,rotation:0,homeIndex:index,homeRotation:0,fixed:true,movable:false,active:true,stream:s,routeOrder:col};
   }
  });
  const state={size:size,world:1,board:board};
  this.board=new Board(canvas,{hero:true});
  // Directional preview: four independent visible flows from source to goal.
  this.board.renderBoard(state,null);
  const routes=streamInfo.map(info=>{
   const edges=Array.from({length:size-1},(_,col)=>[info.sourceIndex+col,info.sourceIndex+col+1]);
   return{color:info.color,edges,flowEdges:edges,leaks:[]};
  });
  this.board.updateFlow({routes});
 }
 pause(){this.board.pause()}resume(){this.board.resume();this.board.resize()}dispose(){this.board.dispose()}
}
global.PipeVisuals={Board,Hero,FallbackBoard};
})(window);