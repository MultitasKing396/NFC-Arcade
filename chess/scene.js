(function(){
'use strict';
const T=window.THREE;
const PALETTES={classic:{background:0x191513,floor:0x191513,dark:0x5e3424,light:0xd9bd8f,edge:0x8c633e,under:0x33231a,white:0xe0cfae,black:0x1d2328,accent:0xc4a36a,outline:0x37291b,lightSquare:0xe9d2ae,darkSquare:0x76513d,style:'classic'},emerald:{background:0x031d18,floor:0x04251d,dark:0x063d31,light:0xc9e0cf,edge:0x96703c,under:0x03120f,white:0xf4edda,black:0x08745a,accent:0xe4c16f,outline:0x174a3b,lightSquare:0xe6f0df,darkSquare:0x07503d,style:'botanical',rim:0x16b98a,ambient:0x9bcdb5},royale:{background:0x1b101b,floor:0x1b101b,dark:0x59364c,light:0xe6d6c6,edge:0xb18a70,under:0x120c14,white:0xf4e4d3,black:0x30212f,accent:0xd8b18b,outline:0x241a27,lightSquare:0xf0dfcf,darkSquare:0x79516b,style:'faceted'}};
if(!T){window.Chess3D=null;return;}

function ChessScene(host,opts={}){
 this.host=host;this.opts=opts;this.theme=opts.theme||'classic';this.pieceSet=['heritage','imperial','obsidian'].includes(opts.pieceSet)?opts.pieceSet:'heritage';this.palette=PALETTES[this.theme]||PALETTES.classic;this.scene=new T.Scene();this.scene.background=new T.Color(this.palette.background).convertSRGBToLinear();this.templates={};this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.lastFrame=performance.now();
 this.camera=new T.PerspectiveCamera(35,1,.1,100);this.camera.position.set(8.7,10.6,12.4);
 this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));this.renderer.setSize(host.clientWidth,host.clientHeight);
 this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
 this.renderer.outputEncoding=T.sRGBEncoding;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.87;
 this.renderer.domElement.className='chess-canvas';host.appendChild(this.renderer.domElement);
 this.scene.add(new T.HemisphereLight(this.palette.ambient||0xc9d1dc,this.palette.floor,.42));
 const key=new T.DirectionalLight(0xffedda,1.65);key.position.set(-5,13,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=3;key.shadow.bias=-.0002;key.shadow.normalBias=.018;key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;this.scene.add(key);
 this.studioEnvironment();
 const rim=new T.PointLight(this.palette.rim||0xb6ccdf,1.1,22);rim.position.set(5,5,-5);this.scene.add(rim);
 const warm=new T.PointLight(this.theme==='emerald'?0xd7b56f:0xd78e62,.65,19);warm.position.set(-6,4,-3);this.scene.add(warm);
 const fill=new T.DirectionalLight(0x9ebee8,.36);fill.position.set(7,8,6);this.scene.add(fill);
 const boardGlow=new T.PointLight(this.palette.accent,.35,12);boardGlow.position.set(0,3,0);this.scene.add(boardGlow);
 this.root=new T.Group();this.scene.add(this.root);this.boardGroup=new T.Group();this.root.add(this.boardGroup);
 this.pieceGroup=new T.Group();this.root.add(this.pieceGroup);this.effectsGroup=new T.Group();this.root.add(this.effectsGroup);this.markerGroup=new T.Group();this.root.add(this.markerGroup);
 this.ray=new T.Raycaster();this.pointer=new T.Vector2();this.hitTargets=[];this.squares=[];this.pieces={};this.selected=null;this.last=null;this.targets=[];
 this.dirty=true;this.drag=null;this.userRotated=false;this.angle=0;this.targetAngle=0;this.targetZoom=1;this.viewMode='3d';this.orbitYaw=.62;this.targetOrbitYaw=.62;this.orbitPitch=.68;this.targetOrbitPitch=.68;this.orbitRadius=22.8;
 this.buildBoard();this.bind();this.resize();this.animate=this.animate.bind(this);this.frame=requestAnimationFrame(this.animate);
 this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);
}
// The board is a piece of furniture, not a flat grid: texture, inlay, bevel and ground shadow.
ChessScene.prototype.material=function(color,roughness,metalness,extra={}){
 return new T.MeshStandardMaterial({color,roughness,metalness,...extra})
};
ChessScene.prototype.surfaceTexture=function(kind,seed=1){
 const n=128,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d'),im=ctx.createImageData(n,n);
 let a=seed*1619+17;const rand=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,noise=rand()-.5;let v;
  if(kind==='wood'){
   const grain=Math.sin(y*.78+Math.sin(x*.021+seed)*2.1+Math.sin(y*.054+x*.016)*1.6)+.52*Math.sin(y*2.15+Math.sin(x*.04)*2.8)+.22*Math.sin(y*4.3+x*.01);
   v=222+grain*13+noise*15;const vein=Math.pow(Math.max(0,Math.sin(y*.22+Math.sin(x*.024)*2.7)),13);v-=vein*19
  }else{
   const veins=Math.sin((x+y)*.09+Math.sin(x*.052)*2.3+Math.sin(y*.072)*1.8);
   v=233-30*Math.pow(Math.max(0,veins),15)+noise*11+6*Math.sin(x*.04-y*.05)
  }
  im.data[i]=im.data[i+1]=im.data[i+2]=Math.max(145,Math.min(255,v));im.data[i+3]=255
 }
 ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());return tex
};
ChessScene.prototype.studioEnvironment=function(){
 const c=document.createElement('canvas');c.width=128;c.height=64;const ctx=c.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,0,64);grad.addColorStop(0,'#5d6772');grad.addColorStop(.4,'#95928a');grad.addColorStop(.57,'#2f2928');grad.addColorStop(1,'#171613');ctx.fillStyle=grad;ctx.fillRect(0,0,128,64);
 ctx.fillStyle='#f6ead9';ctx.fillRect(12,9,24,16);ctx.fillStyle='#e3eefc';ctx.fillRect(80,16,12,24);ctx.fillStyle='#aead9e';ctx.fillRect(56,7,9,15);
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.mapping=T.EquirectangularReflectionMapping;this.envSource=tex;
 try{const pmrem=new T.PMREMGenerator(this.renderer);this.envTarget=pmrem.fromEquirectangular(tex);this.scene.environment=this.envTarget.texture;pmrem.dispose()}catch(e){this.scene.environment=null}
};
ChessScene.prototype.buildBoard=function(){
 const p=this.palette,kind=this.theme==='classic'?'wood':'stone',paletteColor=c=>new T.Color(c).convertSRGBToLinear(),surface=(c,i)=>{const tex=this.surfaceTexture(kind,i);return this.material(paletteColor(c),.42,.04,{map:tex,bumpMap:tex,bumpScale:.018,envMapIntensity:.22})};
 const lights=[surface(p.light,1),surface(p.light,2)],darks=[surface(p.dark,3),surface(p.dark,4)];
 const frameTex=this.surfaceTexture('wood',6),edge=this.material(paletteColor(p.edge),.32,.06,{map:frameTex,bumpMap:frameTex,bumpScale:.024,envMapIntensity:.32}),black=this.material(paletteColor(p.under),.35,.2,{envMapIntensity:.38}),brass=this.material(0xb78b49,.24,.68,{envMapIntensity:.7});
 const layer=(w,h,y,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,w),mat);m.position.y=y;m.receiveShadow=true;m.castShadow=true;this.boardGroup.add(m);return m};
 layer(8.76,.11,-.54,black);layer(8.92,.1,-.455,brass);layer(8.95,.32,-.245,edge);layer(8.91,.045,-.065,brass);layer(8.83,.07,-.015,edge);
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){
  const m=new T.Mesh(new T.BoxGeometry(.993,.085,.993),((r+f)%2?darks:lights)[(r*3+f)%2]);m.position.set(f-3.5,.04,r-3.5);m.rotation.y=((r+f*3)%2)*Math.PI/2;m.receiveShadow=true;m.castShadow=true;m.userData.square=String.fromCharCode(97+f)+(8-r);this.boardGroup.add(m);this.squares.push(m);this.hitTargets.push(m)
 }
 const fine=this.material(0xc29d5e,.32,.5,{envMapIntensity:.5});
 for(const sign of [-1,1]){const a=new T.Mesh(new T.BoxGeometry(8.14,.022,.035),fine),b=new T.Mesh(new T.BoxGeometry(.035,.022,8.14),fine);a.position.set(0,.034,sign*4.075);b.position.set(sign*4.075,.034,0);this.boardGroup.add(a,b)}
 const gc=document.createElement('canvas');gc.width=gc.height=256;const ctx=gc.getContext('2d'),g=ctx.createRadialGradient(105,100,14,128,128,176);const color=this.theme==='classic'?'#392c22':this.theme==='emerald'?'#203c31':'#352a42';g.addColorStop(0,color);g.addColorStop(1,this.theme==='classic'?'#100e0c':this.theme==='emerald'?'#101813':'#151019');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);const tex=new T.CanvasTexture(gc);tex.encoding=T.sRGBEncoding;
 const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({map:tex,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.63;this.scene.add(floor);
 const shadow=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.40}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.625;shadow.receiveShadow=true;this.scene.add(shadow);
 this.makeCoordinates()
};
ChessScene.prototype.makeCoordinates=function(){
 const make=(txt,x,z)=>{const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,128,128);ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#d2b69a';ctx.fillText(txt,64,64);const tex=new T.CanvasTexture(c);const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});const mesh=new T.Mesh(new T.PlaneGeometry(.32,.32),mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.078,z);this.boardGroup.add(mesh)};
 for(let i=0;i<8;i++){make(String.fromCharCode(97+i),i-3.5,4.14);make(String(8-i),-4.14,i-3.5)}
};
ChessScene.prototype.pieceMaterial=function(color){
 const set=this.pieceSet,isWhite=color==='w';
 if(set==='imperial')return this.material(new T.Color(isWhite?0xd9ac63:0x601f30).convertSRGBToLinear(),isWhite?.26:.3,isWhite?.50:.22,{envMapIntensity:.63});
 if(set==='obsidian')return this.material(new T.Color(isWhite?0xd4e1ed:0x243241).convertSRGBToLinear(),isWhite?.23:.24,.52,{envMapIntensity:.66});
 return this.material(new T.Color(isWhite?0xf0dfc0:0x303b48).convertSRGBToLinear(),isWhite?.27:.24,isWhite?.07:.32,{envMapIntensity:.48})
};
ChessScene.prototype.lathe=function(points,mat,sides=40){
 const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),sides);
 const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;return mesh
};
ChessScene.prototype.makePiece=function(type,color){
 const key=color+type;if(this.templates[key]){const clone=this.templates[key].clone(true);clone.userData={type,color};return clone}
 const g=new T.Group(),mat=this.pieceMaterial(color),gold=this.material(new T.Color(this.pieceSet==='obsidian'?0xc2d0db:0xd9b375).convertSRGBToLinear(),.23,.61,{envMapIntensity:.68}),sides=this.pieceSet==='obsidian'?12:40;
 const l=pts=>{const mesh=this.lathe(pts,mat,sides);g.add(mesh);return mesh};
 const ring=(r,y,t=.016)=>{const o=new T.Mesh(new T.TorusGeometry(r,t,8,36),gold);o.rotation.x=Math.PI/2;o.position.y=y;g.add(o);return o};
 const ball=(radius,x,y,z,material=mat,scale=null)=>{const o=new T.Mesh(new T.SphereGeometry(radius,22,16),material);o.position.set(x,y,z);if(scale)o.scale.set(...scale);g.add(o);return o};
 const block=(x,y,z,w,h,d,material=mat)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),material);o.position.set(x,y,z);g.add(o);return o};
 const base=this.pieceSet==='imperial'?[[.09,0],[.30,0],[.375,.04],[.38,.10],[.335,.15],[.29,.19],[.24,.23],[.21,.35]]:[[.08,0],[.305,0],[.36,.055],[.36,.105],[.33,.14],[.285,.18],[.245,.23],[.19,.3]];
 l(base);ring(.348,.08,.013);ring(.25,.215,.011);
 if(type==='n'){
  l([[.18,.27],[.22,.31],[.26,.36],[.23,.42]]);
  const shape=new T.Shape();const pts=[[-.31,.38],[-.31,.72],[-.16,.94],[-.19,1.12],[-.10,1.34],[.035,1.41],[.19,1.28],[.15,1.16],[.37,1.03],[.35,.9],[.16,.86],[.075,.96],[.015,.82],[.23,.61],[.255,.38]];
  pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.235,bevelEnabled:true,bevelThickness:.045,bevelSize:.038,bevelSegments:3,steps:1});const horse=new T.Mesh(geo,mat);horse.position.z=-.117;g.add(horse);
  ball(.026,.14,1.16,-.16,gold);ball(.026,.14,1.16,.16,gold);
  const mane=this.lathe([[.075,.58],[.09,.75],[.068,.94],[.052,1.13]],mat,sides);mane.position.x=-.19;g.add(mane)
 }else{
  const h={p:.70,r:.89,b:1.04,q:1.15,k:1.22}[type];
  l([[.19,.29],[.215,.35],[.17,.41],[.134,h-.18],[.148,h-.11],[.205,h-.065],[.216,h-.025]]);
  ring(.201,h-.055,.013);
  if(type==='p')ball(.17,0,h+.115,0);
  else if(type==='r'){
   l([[.205,h-.025],[.26,h+.018],[.269,h+.17],[.188,h+.17],[.183,h+.06]]);
   for(let i=0;i<6;i++){const a=i*Math.PI/3,b=block(Math.cos(a)*.237,h+.218,Math.sin(a)*.237,.147,.105,.148);b.rotation.y=-a}
  }else if(type==='b'){
   ball(.185,0,h+.115,0,mat,[.95,1.48,.95]);
   const slit=block(0,h+.193,-.16,.037,.24,.055,gold);slit.rotation.z=.53;ball(.052,0,h+.40,0,gold)
  }else if(type==='q'){
   l([[.13,h-.025],[.20,h+.045],[.265,h+.19],[.15,h+.13],[.13,h+.04]]);
   for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(.054,Math.cos(a)*.224,h+.205,Math.sin(a)*.224,gold)}
   ball(.075,0,h+.19,0,mat)
  }else{
   ball(.184,0,h+.083,0,mat,[1,.65,1]);ring(.168,h+.072,.013);
   block(0,h+.29,0,.103,.38,.103,gold);block(0,h+.319,0,.32,.091,.105,gold)
  }
 }
 if(this.pieceSet==='imperial')ring(.29,.146,.014);
 if(this.pieceSet==='obsidian'){ring(.317,.115,.011);g.scale.set(.98,1,.98)}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.userData={type,color};if(color==='b'&&type==='n')g.rotation.y=Math.PI;this.templates[key]=g;const clone=g.clone(true);clone.userData={type,color};return clone
};
ChessScene.prototype.setBoard=function(matrix,opts={}){
 const key=matrix.flat().map(p=>p?p.color+p.type:'--').join('');
 if(key===this.boardKey&&!opts.animateMove){this.applyMarkers(opts);return}
 this.boardKey=key;this.renderer.shadowMap.needsUpdate=true;
 const moving=!!opts.animateMove&&!this.reduced&&opts.last,old={...this.pieces},next={},now=performance.now(),at=s=>new T.Vector3(s.charCodeAt(0)-97-3.5,.087,8-Number(s[1])-3.5);
 const clearEffects=()=>{for(const o of this.effectsGroup.children.slice()){o.traverse(n=>{if(n.isMesh){const list=Array.isArray(n.material)?n.material:[n.material];list.forEach(m=>m.dispose())}});this.effectsGroup.remove(o)}};
 clearEffects();
 let cap=moving&&opts.last.captured?(String(opts.last.flags).includes('e')?opts.last.to[0]+(opts.last.color==='w'?'5':'4'):opts.last.to):null;
 if(cap){
  const fallen=old[cap]||this.makePiece(opts.last.captured,opts.last.color==='w'?'b':'w');delete old[cap];fallen.position.copy(at(cap));delete fallen.userData.motion;
  const dir=new T.Vector3(Math.sign(fallen.position.x)||1,0,-.35*(opts.last.color==='w'?1:-1)).normalize();
  fallen.userData.captureAnimation={start:now,from:fallen.position.clone(),to:fallen.position.clone().addScaledVector(dir,.88),baseScale:fallen.scale.clone(),rotation:fallen.rotation.clone()};
  fallen.traverse(n=>{if(n.isMesh){n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();const list=Array.isArray(n.material)?n.material:[n.material];list.forEach(m=>{m.transparent=true;m.opacity=1;m.depthWrite=false})}});
  this.effectsGroup.add(fallen)
 }
 const moveMap={};
 if(moving){moveMap[opts.last.to]=opts.last.from;if(String(opts.last.flags).includes('k')||String(opts.last.flags).includes('q')){const rank=opts.last.color==='w'?'1':'8',castle=String(opts.last.flags).includes('k');moveMap[(castle?'f':'d')+rank]=(castle?'h':'a')+rank}}
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){
  const p=matrix[r][f];if(!p)continue;const sq=String.fromCharCode(97+f)+(8-r),from=moveMap[sq],origin=from||sq;
  let mesh=old[origin];if(mesh&&mesh.userData.type===p.type&&mesh.userData.color===p.color){delete old[origin]}else mesh=this.makePiece(p.type,p.color);
  delete mesh.userData.motion;mesh.userData.square=sq;const target=at(sq),dropped=from&&this.pendingDrop?.from===from&&this.pendingDrop?.to===sq;mesh.position.copy(dropped?this.pendingDrop.position:from?at(from):target);
  if(from)mesh.userData.motion={from:mesh.position.clone(),to:target,start:now,duration:dropped?160:opts.last.captured?330:300,lift:dropped ? .02 :opts.last.piece==='n'?.34:.105,baseRotation:mesh.rotation.clone(),baseScale:mesh.scale.clone()};
  if(mesh.parent!==this.pieceGroup)this.pieceGroup.add(mesh);next[sq]=mesh
 }
 for(const mesh of Object.values(old))this.pieceGroup.remove(mesh);
 this.pieces=next;this.pendingDrop=null;this.applyMarkers(opts)
};
ChessScene.prototype.applyMarkers=function(opts){this.dirty=true;this.last=opts.last||null;this.selected=opts.selected||null;this.targets=opts.targets||[];this.captureTargets=opts.captureTargets||[];this.hintFrom=opts.hintFrom||null;this.hintTo=opts.hintTo||null;this.checkKing=opts.checkKing||null;this.checkers=opts.checkers||[];this.renderMarkers()};
ChessScene.prototype.renderMarkers=function(){
 this.markerGroup.children.forEach(o=>o.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material)n.material.dispose()}));this.markerGroup.clear();const marker=(sq,color,radius)=>{if(!sq)return;const f=sq.charCodeAt(0)-97,r=8-Number(sq[1]);const m=new T.Mesh(new T.CircleGeometry(radius,32),new T.MeshBasicMaterial({color,transparent:true,opacity:.48,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(f-3.5,.079,r-3.5);this.markerGroup.add(m)};
 if(this.last){marker(this.last.from,0xd7a26f,.48);marker(this.last.to,0xd7a26f,.48)}
 if(this.selected){marker(this.selected,0x7db5e8,.47);const f=this.selected.charCodeAt(0)-97,r=8-Number(this.selected[1]),ring=new T.Mesh(new T.RingGeometry(.39,.445,48),new T.MeshBasicMaterial({color:0x9bd5ff,transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(f-3.5,.102,r-3.5);this.markerGroup.add(ring)}
 this.targets.forEach(s=>marker(s,0x6bc49a,.13));
 this.captureTargets.forEach(s=>{const f=s.charCodeAt(0)-97,r=8-Number(s[1]),ring=new T.Mesh(new T.RingGeometry(.29,.39,40),new T.MeshBasicMaterial({color:0xff9b72,transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(f-3.5,.108,r-3.5);this.markerGroup.add(ring)});
 [this.hintFrom,this.hintTo].filter(Boolean).forEach(s=>{const f=s.charCodeAt(0)-97,r=8-Number(s[1]),ring=new T.Mesh(new T.RingGeometry(.34,.43,40),new T.MeshBasicMaterial({color:0xe9c77f,transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(f-3.5,.112,r-3.5);this.markerGroup.add(ring)});
 const redRing=sq=>{const f=sq.charCodeAt(0)-97,r=8-Number(sq[1]),ring=new T.Mesh(new T.RingGeometry(.39,.46,48),new T.MeshBasicMaterial({color:0xff3548,transparent:true,opacity:.96,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(f-3.5,.105,r-3.5);this.markerGroup.add(ring)};
 this.checkers.forEach(redRing);
 if(this.checkKing){redRing(this.checkKing);const f=this.checkKing.charCodeAt(0)-97,r=8-Number(this.checkKing[1]),dot=new T.Mesh(new T.CircleGeometry(.105,32),new T.MeshBasicMaterial({color:0xff263d,transparent:false,depthWrite:false}));dot.rotation.x=-Math.PI/2;dot.position.set(f-3.5,.115,r-3.5+.32);this.markerGroup.add(dot)}
};
// Board ray and real figure hit testing are deliberately separate. A raised head is not the square behind it.
ChessScene.prototype.setRay=function(e){const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.x=(e.clientX-rect.left)/rect.width*2-1;this.pointer.y=-(e.clientY-rect.top)/rect.height*2+1;this.ray.setFromCamera(this.pointer,this.camera)};
ChessScene.prototype.pickSquare=function(e){this.setRay(e);const hits=this.ray.intersectObjects(this.hitTargets,false);return hits.length?hits[0].object.userData.square:null};
ChessScene.prototype.pickFigure=function(e,exclude=null){
 this.setRay(e);const hits=this.ray.intersectObjects(this.pieceGroup.children,true);
 for(const hit of hits){let o=hit.object;while(o&&o!==this.pieceGroup){if(o.userData?.square&&this.pieces[o.userData.square]===o){if(o!==exclude)return o.userData.square;break}o=o.parent}}
 return null
};
ChessScene.prototype.nearSquareCenter=function(e,square){
 if(!square)return false;const a=new T.Vector3(square.charCodeAt(0)-97-3.5,.087,8-Number(square[1])-3.5);this.root.localToWorld(a);a.project(this.camera);const r=this.renderer.domElement.getBoundingClientRect(),x=r.left+(a.x+1)*r.width/2,y=r.top+(1-a.y)*r.height/2;return Math.hypot(e.clientX-x,e.clientY-y)<Math.max(5,Math.min(9,r.width*.021))
};
ChessScene.prototype.boardPoint=function(e){
 this.setRay(e);const point=new T.Vector3();if(!this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.087),point))return null;this.root.worldToLocal(point);return point
};
ChessScene.prototype.setDropHover=function(square,valid){
 if(!this.dropMarker){this.dropMarker=new T.Mesh(new T.RingGeometry(.34,.48,40),new T.MeshBasicMaterial({color:0x9fe0a2,transparent:true,opacity:.93,depthTest:false,side:T.DoubleSide}));this.dropMarker.rotation.x=-Math.PI/2;this.dropMarker.renderOrder=12;this.root.add(this.dropMarker)}
 this.dropMarker.visible=!!square;if(square){this.dropMarker.position.set(square.charCodeAt(0)-97-3.5,.12,8-Number(square[1])-3.5);this.dropMarker.material.color.setHex(valid?0x84e4a6:0xf29280)}this.dirty=true
};
ChessScene.prototype.bind=function(){
 const el=this.renderer.domElement,pointers=new Map();let pinch=null;
 const notify=()=>{this.dirty=true;this.opts.onCamera?.()};
 const resetDrag=(notifyApp=false)=>{const d=this.drag;if(d?.piece&&d.pieceStart)d.piece.position.copy(d.pieceStart);this.drag=null;this.pendingDrop=null;this.setDropHover(null,false);this.renderer.shadowMap.needsUpdate=true;this.dirty=true;if(notifyApp&&d?.moved&&d.piece)this.opts.onDragCancel?.()};
 this.cancelGesture=()=>{resetDrag(false);pointers.clear();pinch=null};
 const pair=()=>{const p=[...pointers.values()];if(p.length<2)return null;return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}};
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('pointerdown',e=>{
  if(!this.opts.interactive)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId)}catch{}
  if(pointers.size>=2){resetDrag(true);pinch=pair();return}
  const boardSquare=this.pickSquare(e),figureSquare=this.pickFigure(e),square=boardSquare&&this.pieces[boardSquare]&&this.nearSquareCenter(e,boardSquare)?boardSquare:figureSquare||boardSquare,isFigure=!!(square&&this.pieces[square]),forceOrbit=e.button===2||e.shiftKey;
  // Actual own, legally movable figures can be dragged. Opponent/blocked pieces never orbit or move under one finger.
  const legal=!forceOrbit&&isFigure?(this.opts.legalFrom?.(square)||[]):[],piece=legal.length?this.pieces[square]:null,orbit=forceOrbit||!isFigure;
  this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,moved:false,square,boardSquare,figureSquare,piece,pieceStart:piece?piece.position.clone():null,to:square,orbit,legal}
 });
 el.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>=2){const next=pair();if(pinch&&next){this.targetOrbitYaw-=(next.x-pinch.x)*.008;this.targetOrbitPitch=Math.max(.18,Math.min(1.48,this.targetOrbitPitch+(next.y-pinch.y)*.007));if(pinch.d>4)this.targetZoom=Math.max(.72,Math.min(1.45,this.targetZoom*(next.d/pinch.d)));this.userRotated=true;notify()}pinch=next;return}
  const d=this.drag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.moved&&Math.hypot(e.clientX-d.originX,e.clientY-d.originY)>=6){d.moved=true;if(d.piece){const confirmed=this.opts.onDragStart?.(d.square)||[];if(!confirmed.length){resetDrag();return}d.legal=confirmed}}
  if(!d.moved)return;
  if(d.piece){const point=this.boardPoint(e),boardTarget=this.pickSquare(e),figureTarget=this.pickFigure(e,d.piece),target=d.legal.some(m=>m.to===boardTarget)?boardTarget:d.legal.some(m=>m.to===figureTarget)?figureTarget:boardTarget;d.to=target;this.setDropHover(target&&target!==d.square?target:null,d.legal.some(m=>m.to===target));if(point){d.piece.position.set(Math.max(-4.15,Math.min(4.15,point.x)),.39,Math.max(-4.15,Math.min(4.15,point.z)));this.dirty=true;this.renderer.shadowMap.needsUpdate=true}}
  else if(d.orbit&&this.viewMode!=='top'){this.userRotated=true;this.targetOrbitYaw-=dx*.009;this.targetOrbitPitch=Math.max(.18,Math.min(1.48,this.targetOrbitPitch+dy*.008));d.x=e.clientX;d.y=e.clientY;notify()}
 });
 const end=e=>{
  this.dirty=true;pointers.delete(e.pointerId);
  if(pinch){if(pointers.size===0)pinch=null;resetDrag(false);notify();return}
  const d=this.drag;if(!d||d.id!==e.pointerId)return;this.drag=null;this.setDropHover(null,false);
  if(e.type==='pointercancel'||e.type==='lostpointercapture'){if(d.piece&&d.pieceStart)d.piece.position.copy(d.pieceStart);this.renderer.shadowMap.needsUpdate=true;if(d.piece&&d.moved)this.opts.onDragCancel?.();return}
  if(d.moved&&d.piece){const boardTarget=this.pickSquare(e),figureTarget=this.pickFigure(e,d.piece),to=d.legal.some(m=>m.to===boardTarget)?boardTarget:d.legal.some(m=>m.to===figureTarget)?figureTarget:boardTarget;if(to&&to!==d.square&&d.legal.some(m=>m.to===to)){this.pendingDrop={from:d.square,to,position:d.piece.position.clone()};const result=this.opts.onDrag?.(d.square,to);if(result==='move'){notify();return}}
   this.pendingDrop=null;d.piece.position.copy(d.pieceStart);this.renderer.shadowMap.needsUpdate=true;this.opts.onDragCancel?.();notify();return}
  if(!d.moved&&d.square&&this.opts.onSquare&&e.button===0){const target=this.opts.isLegalTarget?.(d.figureSquare)?d.figureSquare:this.opts.isLegalTarget?.(d.boardSquare)?d.boardSquare:d.square;this.opts.onSquare(target)}notify()
 };
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);el.addEventListener('wheel',e=>{if(!this.opts.interactive)return;e.preventDefault();this.targetZoom=Math.max(.72,Math.min(1.45,this.targetZoom-e.deltaY*.001));notify()},{passive:false})
};
ChessScene.prototype.getCamera=function(){return{yaw:this.targetOrbitYaw,pitch:this.targetOrbitPitch,zoom:this.targetZoom}};
ChessScene.prototype.setCamera=function(p){this.targetOrbitYaw=this.orbitYaw=Number.isFinite(p?.yaw)?p.yaw:.62;this.targetOrbitPitch=this.orbitPitch=Number.isFinite(p?.pitch)?Math.max(.18,Math.min(1.48,p.pitch)):.68;this.targetZoom=Number.isFinite(p?.zoom)?Math.max(.72,Math.min(1.45,p.zoom)):1;this.userRotated=true;const z=1/this.targetZoom,cp=Math.cos(this.orbitPitch),r=this.orbitRadius*z;this.camera.position.set(Math.sin(this.orbitYaw)*cp*r,Math.sin(this.orbitPitch)*r,Math.cos(this.orbitYaw)*cp*r);this.camera.lookAt(0,0,0);this.dirty=true;this.opts.onCamera?.()};
ChessScene.prototype.resize=function(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.renderer.domElement.style.width="100%";this.renderer.domElement.style.height="100%";this.dirty=true};
ChessScene.prototype.setView=function(mode){this.mode=mode;if(mode==='game'){this.viewMode='top';this.root.rotation.y=0;this.targetAngle=0;this.camera.up.set(0,0,-1);this.camera.position.set(0,17,0.001);this.camera.lookAt(0,0,0)}else{this.viewMode='3d';this.camera.up.set(0,1,0);this.targetOrbitYaw=.62;this.orbitYaw=.62;this.targetOrbitPitch=.68;this.orbitPitch=.68;this.targetAngle=-.32}};
ChessScene.prototype.toggleView=function(){this.viewMode=this.viewMode==='3d'?'top':'3d';if(this.viewMode==='top'){this.camera.up.set(0,0,-1);this.camera.position.set(0,17,0.001);this.camera.lookAt(0,0,0)}else{this.camera.up.set(0,1,0)}return this.viewMode};
ChessScene.prototype.animate=function(){
 this.frame=requestAnimationFrame(this.animate);if(this.paused)return;const now=performance.now(),dt=Math.min(.07,Math.max(.001,(now-this.lastFrame)/1000));this.lastFrame=now;const ease=rate=>1-Math.exp(-rate*dt);
 const cameraMoving=Math.abs(this.targetAngle-this.root.rotation.y)>.001||Math.abs(this.targetOrbitYaw-this.orbitYaw)>.001||Math.abs(this.targetOrbitPitch-this.orbitPitch)>.001;
 const z0=1/this.targetZoom,cp0=Math.cos(this.orbitPitch),target0=this.viewMode==='top'?new T.Vector3(0,17*z0,.001):new T.Vector3(Math.sin(this.orbitYaw)*cp0*this.orbitRadius*z0,Math.sin(this.orbitPitch)*this.orbitRadius*z0,Math.cos(this.orbitYaw)*cp0*this.orbitRadius*z0);
 const moveInProgress=this.pieceGroup.children.some(o=>o.userData.motion)||this.effectsGroup.children.length>0;
 if(!this.dirty&&!cameraMoving&&this.camera.position.distanceToSquared(target0)<.00015&&!moveInProgress)return;
 this.dirty=false;if(moveInProgress||Math.abs(this.targetAngle-this.root.rotation.y)>.001)this.renderer.shadowMap.needsUpdate=true;
 this.root.rotation.y+=(this.targetAngle-this.root.rotation.y)*ease(8);
 const z=1/this.targetZoom;
 if(this.viewMode==='top'){this.camera.position.lerp(new T.Vector3(0,17*z,.001),ease(12));this.camera.up.set(0,0,-1)}
 else{this.orbitYaw+=(this.targetOrbitYaw-this.orbitYaw)*ease(13);this.orbitPitch+=(this.targetOrbitPitch-this.orbitPitch)*ease(13);const radius=this.orbitRadius*z,cp=Math.cos(this.orbitPitch);this.camera.position.lerp(new T.Vector3(Math.sin(this.orbitYaw)*cp*radius,Math.sin(this.orbitPitch)*radius,Math.cos(this.orbitYaw)*cp*radius),ease(14));this.camera.up.set(0,1,0)}
 this.camera.lookAt(0,0,0);
 for(const p of this.pieceGroup.children){const m=p.userData.motion;if(!m)continue;const u=Math.min(1,(now-m.start)/m.duration),e=u*u*(3-2*u);p.position.lerpVectors(m.from,m.to,e);p.position.y+=Math.sin(u*Math.PI)*m.lift;p.rotation.copy(m.baseRotation);p.rotation.z+=Math.sin(u*Math.PI)*.035;if(u>=1){p.position.copy(m.to);p.rotation.copy(m.baseRotation);p.scale.copy(m.baseScale);delete p.userData.motion}}
 for(const p of this.effectsGroup.children.slice()){
  const m=p.userData.captureAnimation;if(!m)continue;const u=Math.min(1,Math.max(0,(now-m.start-145)/340)),easeOut=1-Math.pow(1-u,3);
  p.position.lerpVectors(m.from,m.to,easeOut);p.position.y=.087+Math.sin(u*Math.PI)*.16;p.rotation.copy(m.rotation);p.rotation.z+=Math.sin(u*Math.PI/2)*.55*Math.sign(m.to.x-m.from.x);p.scale.copy(m.baseScale).multiplyScalar(1-.12*u);
  p.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(mat=>mat.opacity=1-u*u)}});
  if(u>=1){p.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(x=>x.dispose())}});this.effectsGroup.remove(p)}
 }
 this.renderer.render(this.scene,this.camera);
 if(!this.ready){this.ready=true;this.opts.onReady?.();if(this.mode==='home')this.paused=true}
};
ChessScene.prototype.dispose=function(){
 cancelAnimationFrame(this.frame);window.removeEventListener('resize',this.resizeHandler);const g=new Set(),m=new Set(),t=new Set();
 const walk=o=>o.traverse(v=>{if(v.geometry)g.add(v.geometry);if(v.material)(Array.isArray(v.material)?v.material:[v.material]).forEach(x=>{m.add(x);if(x.map)t.add(x.map);if(x.bumpMap)t.add(x.bumpMap)})});
 walk(this.scene);for(const tpl of Object.values(this.templates))walk(tpl);
 g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());t.forEach(x=>x.dispose());this.envTarget?.dispose();this.envSource?.dispose();const renderer=this.renderer;renderer.dispose();this.host.replaceChildren();setTimeout(()=>{try{renderer.forceContextLoss()}catch{}},50)
};
window.Chess3D=ChessScene;
})();