(function(global){
'use strict';
const THREE=global.THREE;
if(!THREE){console.error('PipeConnect: Three.js fehlt.');return}
const COLORS={aqua:{hex:0x65e5df,outer:0x557f7d},amber:{hex:0xffc46a,outer:0x8c7049},violet:{hex:0xa99aff,outer:0x655b8f},neutral:{hex:0x9ca8a3,outer:0x59645f}};
const WORLD_THEMES=[
 {floor:0x071411,cell:0x152b27,selected:0x28594d,slab:0x0b1c19,rim:0xb08e58,gold:0xc4a36a,block:0x4b5c55},
 {floor:0x19130c,cell:0x35291b,selected:0x694b2c,slab:0x20170d,rim:0xb98546,gold:0xd3a35b,block:0x63513d},
 {floor:0x14102a,cell:0x242046,selected:0x51498d,slab:0x15122b,rim:0x8e88ce,gold:0xc5b4f2,block:0x4e4c78},
 {floor:0x28120e,cell:0x48251e,selected:0x804332,slab:0x24110c,rim:0xc17b59,gold:0xe4ac70,block:0x775044},
 {floor:0x071a20,cell:0x12313a,selected:0x235b65,slab:0x082129,rim:0x66c2c0,gold:0x8edbd7,block:0x34565d}
];
const ease=t=>1-Math.pow(1-t,3);
function vecFor(dir,length){const v=[new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)][dir];return v.multiplyScalar(length)}
function makeTube(points,radius,material){const curve=new THREE.CatmullRomCurve3(points);return new THREE.Mesh(new THREE.TubeGeometry(curve,12,radius,10,false),material)}
function makeRing(position,direction,radius,material){
 const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,.025,8,22),material);
 mesh.position.copy(position);
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.clone().normalize());
 return mesh;
}
function disposeTree(root){
 root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});
}
class Hero{
 constructor(canvas){
  this.canvas=canvas;this.scene=new THREE.Scene();this.scene.fog=new THREE.Fog(0x071411,9,24);
  this.camera=new THREE.PerspectiveCamera(33,1,.1,80);this.camera.position.set(6.7,7.6,10.5);this.camera.lookAt(0,.1,0);
  this.renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(global.devicePixelRatio||1,1.6));this.renderer.setClearColor(0x000000,0);
  this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.group=new THREE.Group();this.scene.add(this.group);
  this.scene.add(new THREE.AmbientLight(0x91c9bc,.85));
  const key=new THREE.DirectionalLight(0xffe6bb,2.1);key.position.set(5,9,6);key.castShadow=true;this.scene.add(key);
  const fill=new THREE.PointLight(0x32d4bd,1.6,20);fill.position.set(-5,3,-4);this.scene.add(fill);
  this.build();this.last=0;this.paused=false;this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);this.resize();
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);
 }
 build(){
  const metal=new THREE.MeshStandardMaterial({color:0x536e68,metalness:.78,roughness:.24});
  const gold=new THREE.MeshStandardMaterial({color:0xc9a76b,metalness:.75,roughness:.24});
  const aqua=new THREE.MeshStandardMaterial({color:0x54d8cd,metalness:.28,roughness:.22,emissive:0x1d8f8a,emissiveIntensity:1.15});
  const violet=new THREE.MeshStandardMaterial({color:0xa99aff,metalness:.25,roughness:.22,emissive:0x6750bd,emissiveIntensity:.9});
  const positions=[[-2.15,0,-1.25],[-.65,0,-1.25],[.85,0,-1.25],[2.35,0,-1.25],[-2.15,0,.25],[-.65,0,.25],[.85,0,.25],[2.35,0,.25],[-2.15,0,1.75],[-.65,0,1.75],[.85,0,1.75],[2.35,0,1.75]];
  const masks=[2|8,2|4,8|2,8,1|2,8|2|4,8|2,1|8,1|2,8|2,8|1,1|8];
  positions.forEach((p,i)=>{
   const g=new THREE.Group();g.position.set(p[0],.1,p[2]);this.group.add(g);
   const plate=new THREE.Mesh(new THREE.CylinderGeometry(.56,.59,.16,40),new THREE.MeshStandardMaterial({color:0x102c27,metalness:.4,roughness:.35}));plate.position.y=-.1;plate.receiveShadow=true;g.add(plate);
   const mask=masks[i],dirVecs=[new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)];
   for(let d=0;d<4;d++)if(mask&[1,2,4,8][d]){
    const v=dirVecs[d],pts=[new THREE.Vector3(0,.13,0),v.clone().multiplyScalar(.23).add(new THREE.Vector3(0,.17,0)),v.clone().multiplyScalar(.49).add(new THREE.Vector3(0,.12,0))];
    g.add(makeTube(pts,.145,metal));g.add(makeTube(pts,.072,i%3===0?violet:aqua));
    g.add(makeRing(pts[2],v,.16,gold));
   }
   const hub=new THREE.Mesh(new THREE.SphereGeometry(.19,18,14),metal);hub.position.y=.13;g.add(hub);
   const cap=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),i%3===0?violet:aqua);cap.position.y=.22;g.add(cap);
  });
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.12,20,16),new THREE.MeshBasicMaterial({color:0xb6fff5}));orb.position.set(-1.7,.58,0);this.group.add(orb);this.orb=orb;
  const halo=new THREE.Mesh(new THREE.TorusGeometry(2.8,.018,8,120),new THREE.MeshBasicMaterial({color:0x58d9ca,transparent:true,opacity:.32}));halo.rotation.x=Math.PI/2;halo.position.y=-.05;this.group.add(halo);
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
class Board{
 constructor(canvas){
  this.canvas=canvas;this.scene=new THREE.Scene();this.scene.background=null;
  this.renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(global.devicePixelRatio||1,1.5));this.renderer.setClearColor(0x000000,0);
  this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,100);this.camera.position.set(7,10,12);this.camera.lookAt(0,0,0);
  this.scene.add(new THREE.HemisphereLight(0xbde9dd,0x10201e,1.25));
  const key=new THREE.DirectionalLight(0xffe4bd,2.25);key.position.set(7,12,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=12;key.shadow.camera.bottom=-12;this.scene.add(key);
  const fill=new THREE.PointLight(0x41c7b9,1.35,24);fill.position.set(-7,4,-6);this.scene.add(fill);
  const rim=new THREE.PointLight(0x8a80ec,.75,20);rim.position.set(4,3,7);this.scene.add(rim);
  this.world=1;this.theme=WORLD_THEMES[0];
  this.floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:this.theme.floor,roughness:.93,metalness:.08}));this.floor.rotation.x=-Math.PI/2;this.floor.position.y=-.48;this.floor.receiveShadow=true;this.scene.add(this.floor);
  this.boardGroup=new THREE.Group();this.scene.add(this.boardGroup);
  this.hitTargets=[];this.cellMaterials=[];this.tileMap=new Map();this.flowObjects=[];this.flowPromise=null;this.size=4;this.spacing=1.12;
  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.pointerDown=null;this.onTap=null;this.onDrag=null;this.selected=-1;
  this.bindPointer();this.resize();this.paused=false;this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
  this.resizeObserver=global.ResizeObserver?new ResizeObserver(()=>this.resize()):null;if(this.resizeObserver)this.resizeObserver.observe(canvas.parentElement||canvas);
 }
 bindPointer(){
  const c=this.canvas;
  c.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;const cell=this.pick(e.clientX,e.clientY);this.pointerDown={x:e.clientX,y:e.clientY,cell:cell,id:e.pointerId};try{c.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault()},{passive:false});
  c.addEventListener('pointerup',e=>{if(!this.pointerDown)return;const start=this.pointerDown;this.pointerDown=null;const distance=Math.hypot(e.clientX-start.x,e.clientY-start.y);if(start.cell<0)return;const end=this.pick(e.clientX,e.clientY);if(distance>10){if(end>=0&&this.onDrag)this.onDrag(start.cell,end)}else if(this.onTap)this.onTap(start.cell);e.preventDefault()},{passive:false});
  c.addEventListener('pointercancel',()=>{this.pointerDown=null});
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
  const material=new THREE.MeshStandardMaterial({color:selected?this.theme.selected:this.theme.cell,metalness:.22,roughness:.48,emissive:selected?0x0b5749:0x06100e,emissiveIntensity:selected?.42:.12});
  const plate=new THREE.Mesh(new THREE.BoxGeometry(1.02,.12,1.02),material);plate.position.set(p.x,-.01,p.z);plate.receiveShadow=true;plate.castShadow=true;this.boardGroup.add(plate);
  this.cellMaterials[index]=material;
  const hit=new THREE.Mesh(new THREE.BoxGeometry(1.04,.34,1.04),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:THREE.DoubleSide}));
  hit.position.set(p.x,.16,p.z);hit.userData.cell=index;this.boardGroup.add(hit);this.hitTargets.push(hit);
 }
 makePipe(tile,index,oldTransform){
  const p=this.position(index,this.size),root=new THREE.Group();this.boardGroup.add(root);
  const color=COLORS[tile.color]||COLORS.neutral,outer=new THREE.MeshStandardMaterial({color:color.outer,metalness:.76,roughness:.25}),inner=new THREE.MeshStandardMaterial({color:color.hex,metalness:.22,roughness:.24,emissive:color.hex,emissiveIntensity:.78}),gold=new THREE.MeshStandardMaterial({color:this.theme.gold,metalness:.82,roughness:.21});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.33,.36,.12,28),new THREE.MeshStandardMaterial({color:tile.kind==='source'?0x183f38:tile.kind==='goal'?0x29443b:0x1c342f,metalness:.62,roughness:.3}));base.position.y=.1;root.add(base);
  const mask=tile.baseMask||0;
  const dirs=[new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0)];
  for(let d=0;d<4;d++)if(mask&[1,2,4,8][d]){
   const v=dirs[d],points=[new THREE.Vector3(0,.28,0),v.clone().multiplyScalar(.19).add(new THREE.Vector3(0,.32,0)),v.clone().multiplyScalar(.36).add(new THREE.Vector3(0,.26,0)),v.clone().multiplyScalar(.49).add(new THREE.Vector3(0,.23,0))];
   root.add(makeTube(points,.155,outer));root.add(makeTube(points,.078,inner));
   root.add(makeRing(points[3],v,.166,gold));
  }
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.2,20,14),outer);hub.position.y=.27;root.add(hub);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),inner);core.position.y=.32;root.add(core);
  if(tile.kind==='source'||tile.kind==='goal'){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.31,.045,10,40),new THREE.MeshStandardMaterial({color:tile.kind==='source'?0x75ead2:0xe9c87d,metalness:.55,roughness:.2,emissive:tile.kind==='source'?0x1c8b7b:0x8d682c,emissiveIntensity:.65}));
   ring.rotation.x=Math.PI/2;ring.position.y=.36;root.add(ring);
   const marker=new THREE.Mesh(new THREE.ConeGeometry(.11,.22,6),new THREE.MeshStandardMaterial({color:tile.kind==='source'?0x7ff5e3:0xffdc9a,emissive:tile.kind==='source'?0x1a8b7f:0x825c23,emissiveIntensity:.55}));
   marker.position.y=.52;marker.rotation.x=tile.kind==='source'?-Math.PI/2:Math.PI/2;root.add(marker);
  }
  if(tile.kind==='cap'){
   const capShell=new THREE.Mesh(new THREE.SphereGeometry(.19,20,14),new THREE.MeshStandardMaterial({color:0xc2a36e,metalness:.78,roughness:.2,emissive:0x48351b,emissiveIntensity:.3}));
   capShell.position.y=.36;capShell.scale.set(1,.68,1);root.add(capShell);
   const capRing=new THREE.Mesh(new THREE.TorusGeometry(.18,.025,8,24),gold);capRing.rotation.x=Math.PI/2;capRing.position.y=.31;root.add(capRing);
  }
  if(tile.kind==='junction'){
   const collar=new THREE.Mesh(new THREE.TorusGeometry(.205,.028,8,28),gold);collar.rotation.x=Math.PI/2;collar.position.y=.39;root.add(collar);
  }
  if(tile.kind==='valve'){
   const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.28,8),gold);shaft.position.y=.48;root.add(shaft);
   const arrow=new THREE.Mesh(new THREE.ConeGeometry(.09,.2,6),new THREE.MeshStandardMaterial({color:0xffd18a,metalness:.5,emissive:0x8b5520,emissiveIntensity:.6}));
   arrow.position.y=.65;
   const out=tile.outDir||0,angle=[0,Math.PI/2,Math.PI,-Math.PI/2][out];arrow.rotation.set(Math.PI/2,angle,0);root.add(arrow);
  }
  if(tile.kind==='pump'){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.26,.055,10,32),new THREE.MeshStandardMaterial({color:tile.active?0x73e2d5:0x9c6e5d,metalness:.7,roughness:.22,emissive:tile.active?0x16786e:0x4c2016,emissiveIntensity:.65}));
   ring.rotation.x=Math.PI/2;ring.position.y=.48;root.add(ring);
   const blade=new THREE.Mesh(new THREE.BoxGeometry(.37,.055,.075),gold);blade.position.y=.51;root.add(blade);
   const blade2=blade.clone();blade2.rotation.y=Math.PI/2;root.add(blade2);
   root.userData.spinners=tile.active?[blade,blade2]:[];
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
global.PipeVisuals={Hero:Hero,Board:Board};
})(window);