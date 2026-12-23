(function(){
'use strict';
const T=window.THREE;
const PALETTES={classic:{background:0x191513,floor:0x191513,dark:0x5e3424,light:0xd9bd8f,edge:0x8c633e,under:0x33231a,white:0xe0cfae,black:0x1d2328,accent:0xc4a36a,outline:0x37291b,lightSquare:0xe9d2ae,darkSquare:0x76513d,style:'classic'},emerald:{background:0x031d18,floor:0x04251d,dark:0x063d31,light:0xc9e0cf,edge:0x96703c,under:0x03120f,white:0xf4edda,black:0x08745a,accent:0xe4c16f,outline:0x174a3b,lightSquare:0xe6f0df,darkSquare:0x07503d,style:'botanical',rim:0x16b98a,ambient:0x9bcdb5},royale:{background:0x1b101b,floor:0x1b101b,dark:0x59364c,light:0xe6d6c6,edge:0xb18a70,under:0x120c14,white:0xf4e4d3,black:0x30212f,accent:0xd8b18b,outline:0x241a27,lightSquare:0xf0dfcf,darkSquare:0x79516b,style:'faceted'}};
if(!T){window.Chess3D=null;return;}

function ChessScene(host,opts={}){
 this.host=host;this.opts=opts;this.theme=opts.theme||'classic';this.pieceSet=['heritage','imperial','obsidian'].includes(opts.pieceSet)?opts.pieceSet:'heritage';this.palette=PALETTES[this.theme]||PALETTES.classic;this.scene=new T.Scene();this.scene.background=new T.Color(this.palette.background);
 this.camera=new T.PerspectiveCamera(35,1,.1,100);this.camera.position.set(8.7,10.6,12.4);
 this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));this.renderer.setSize(host.clientWidth,host.clientHeight);
 this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
 this.renderer.outputEncoding=T.sRGBEncoding;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.72;
 this.renderer.domElement.className='chess-canvas';host.appendChild(this.renderer.domElement);
 this.scene.add(new T.HemisphereLight(this.palette.ambient||0xc9d1dc,this.palette.floor,.42));
 const key=new T.DirectionalLight(0xffedda,1.35);key.position.set(-5,13,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0002;key.shadow.normalBias=.018;key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;this.scene.add(key);
 const rim=new T.PointLight(this.palette.rim||0xb6ccdf,.85,22);rim.position.set(5,5,-5);this.scene.add(rim);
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
ChessScene.prototype.material=function(color,roughness,metalness){return new T.MeshStandardMaterial({color,roughness,metalness})};
ChessScene.prototype.buildBoard=function(){
 const p=this.palette,dark=this.material(new T.Color(p.dark).convertSRGBToLinear(),.48,.08),light=this.material(new T.Color(p.light).convertSRGBToLinear(),.55,.02),edge=this.material(new T.Color(p.edge).convertSRGBToLinear(),.42,.36),black=this.material(new T.Color(p.under).convertSRGBToLinear(),.34,.42),white=this.material(p.white,.52,.06);
 const base=new T.Mesh(new T.BoxGeometry(8.45,.38,8.45),edge);base.position.y=-.22;base.receiveShadow=true;base.castShadow=true;this.boardGroup.add(base);
 const under=new T.Mesh(new T.BoxGeometry(8.62,.12,8.62),black);under.position.y=-.43;under.receiveShadow=true;this.boardGroup.add(under);
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){
  const m=new T.Mesh(new T.BoxGeometry(.99,.1,.99),(r+f)%2?dark:light);m.position.set(f-3.5,.015,r-3.5);m.receiveShadow=true;m.castShadow=true;m.userData.square=String.fromCharCode(97+f)+(8-r);this.boardGroup.add(m);this.squares.push(m);this.hitTargets.push(m);
 }
 const trim=new T.Mesh(new T.BoxGeometry(8.72,.05,8.72),edge);trim.position.y=-.49;this.boardGroup.add(trim);
 const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshBasicMaterial({color:new T.Color(this.palette.floor).convertSRGBToLinear(),toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.56;floor.receiveShadow=true;this.scene.add(floor);
 this.makeCoordinates();
};
ChessScene.prototype.makeCoordinates=function(){
 const make=(txt,x,z)=>{const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,128,128);ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#d2b69a';ctx.fillText(txt,64,64);const tex=new T.CanvasTexture(c);const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});const mesh=new T.Mesh(new T.PlaneGeometry(.32,.32),mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.078,z);this.boardGroup.add(mesh)};
 for(let i=0;i<8;i++){make(String.fromCharCode(97+i),i-3.5,4.14);make(String(8-i),-4.14,i-3.5)}
};
ChessScene.prototype.pieceMaterial=function(color){if(this.pieceSet==='obsidian')return color==='w'?this.material(0xe4e9f0,.24,.34):this.material(0x111923,.2,.78);if(this.pieceSet==='imperial')return color==='w'?this.material(0xf1dfbd,.29,.28):this.material(0x35202b,.25,.68);if(this.theme==='emerald')return color==='w'?this.material(this.palette.white,.3,.18):this.material(this.palette.black,.2,.72);return color==='w'?this.material(this.palette.white,.44,.04):this.material(this.palette.black,.3,.48)};
ChessScene.prototype.lathe=function(points,mat){const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),32);const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;return mesh};
ChessScene.prototype.makePiece=function(type,color){
 const g=new T.Group(),mat=this.pieceMaterial(color),gold=this.material(this.palette.accent,.32,.55);
 const footRing=new T.Mesh(new T.TorusGeometry(.245,.018,8,40),gold);footRing.rotation.x=Math.PI/2;footRing.position.y=.095;g.add(footRing);const upperRing=new T.Mesh(new T.TorusGeometry(.155,.012,8,32),gold);upperRing.rotation.x=Math.PI/2;upperRing.position.y=.255;g.add(upperRing);
 const base=this.pieceSet==='imperial'?this.lathe([[.18,0],[.31,.04],[.32,.12],[.27,.17],[.23,.22],[.2,.3],[.17,.36]],mat):this.pieceSet==='obsidian'?new T.Mesh(new T.CylinderGeometry(.29,.34,.22,8,1),mat):this.lathe([[.19,0],[.28,.035],[.3,.09],[.25,.13],[.2,.17],[.17,.23],[.13,.27]],mat);g.add(base);
 const stem=this.pieceSet==='imperial'?this.lathe([[.17,.3],[.2,.38],[.13,.48],[.11,.65],[.14,.73],[.2,.8]],mat):this.pieceSet==='obsidian'?new T.Mesh(new T.CylinderGeometry(.105,.18,.55,6,1),mat):this.lathe([[.13,.25],[.16,.31],[.12,.39],[.09,.5],[.12,.56],[.17,.6],[.18,.64]],mat);if(this.pieceSet==='obsidian')stem.position.y=.36;g.add(stem);
 const collar=new T.Mesh(new T.TorusGeometry(.16,.025,8,32),gold);collar.rotation.x=Math.PI/2;collar.position.y=.29;g.add(collar);
 const crown=this.pieceSet==='imperial'?this.lathe([[.2,.76],[.24,.84],[.19,.94],[.15,1.04],[.19,1.12]],mat):this.pieceSet==='obsidian'?new T.Mesh(new T.OctahedronGeometry(.2,1),mat):this.lathe([[.18,.61],[.22,.67],[.17,.72],[.12,.77],[.1,.82]],mat);if(this.pieceSet==='obsidian')crown.position.y=.82;g.add(crown);
 if(type==='p'){
  const head=new T.Mesh(new T.SphereGeometry(.14,24,20),mat);head.position.y=.91;head.castShadow=true;g.add(head);
 }else if(type==='r'){
  const top=new T.Mesh(new T.CylinderGeometry(.19,.13,.14,8),mat);top.position.y=.89;top.castShadow=true;g.add(top);
  for(let i=0;i<4;i++){const tooth=new T.Mesh(new T.BoxGeometry(.075,.12,.075),gold);const a=i*Math.PI/2;tooth.position.set(Math.sin(a)*.14,.99,Math.cos(a)*.14);g.add(tooth)}
 }else if(type==='n'){
  const shape=new T.Shape();const points=[[-.28,.45],[-.25,.78],[-.13,.97],[-.16,1.12],[-.08,1.39],[.06,1.47],[.18,1.31],[.15,1.18],[.34,1.02],[.29,.87],[.15,.88],[.06,.98],[.02,.82],[.19,.62],[.23,.45]];
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,steps:1});const horse=new T.Mesh(geo,mat);horse.position.z=-.1;horse.rotation.y=color==='w'?0:Math.PI;g.add(horse);
  const eye=new T.Mesh(new T.SphereGeometry(.027,10,10),gold);eye.position.set(color==='w'?.12:-.12,1.16,color==='w'?.135:-.135);g.add(eye);
 }else if(type==='b'){
  const orb=new T.Mesh(new T.SphereGeometry(.12,24,24),mat);orb.position.y=1.02;g.add(orb);
  const slash=new T.Mesh(new T.BoxGeometry(.045,.26,.055),gold);slash.position.y=1.03;slash.rotation.z=.55;g.add(slash);const finial=new T.Mesh(new T.OctahedronGeometry(.075,0),gold);finial.position.y=1.19;g.add(finial);
 }else if(type==='q'){
  const neck=this.lathe([[.1,.8],[.13,.9],[.1,1.03],[.16,1.1]],mat);g.add(neck);
  const crownRing=new T.Mesh(new T.TorusGeometry(.17,.035,10,32),gold);crownRing.position.y=1.12;g.add(crownRing);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,sp=new T.Mesh(new T.SphereGeometry(.055,12,12),gold);sp.position.set(Math.cos(a)*.17,1.18,Math.sin(a)*.17);g.add(sp)}
  const jewel=new T.Mesh(new T.SphereGeometry(.07,16,16),gold);jewel.position.y=1.22;g.add(jewel);
 }else if(type==='k'){
  const neck=this.lathe([[.1,.8],[.14,.9],[.12,1.04],[.18,1.1]],mat);g.add(neck);
  const crossV=new T.Mesh(new T.BoxGeometry(.07,.38,.07),gold);crossV.position.y=1.35;g.add(crossV);
  const crossH=new T.Mesh(new T.BoxGeometry(.28,.07,.07),gold);crossH.position.y=1.39;g.add(crossH);const crownBand=new T.Mesh(new T.TorusGeometry(.17,.025,8,32),gold);crownBand.position.y=1.12;g.add(crownBand);
 }
 if(this.pieceSet==='imperial'){const halo=new T.Mesh(new T.TorusGeometry(type==='k'?.23:.19,.018,8,40),gold);halo.position.y=type==='k'?1.5:type==='q'?1.29:1.02;g.add(halo);if(type==='k'||type==='q'){for(let i=0;i<3;i++){const spike=new T.Mesh(new T.ConeGeometry(.045,.2,6),gold);const a=i*Math.PI*2/3;spike.position.set(Math.cos(a)*.14,1.24,Math.sin(a)*.14);g.add(spike)}}}else if(this.pieceSet==='obsidian'){const crownGem=new T.Mesh(new T.IcosahedronGeometry(type==='k'?.14:type==='q'?.12:.075,1),gold);crownGem.position.y=type==='k'?1.52:type==='q'?1.28:1.02;g.add(crownGem);const collarGlow=new T.Mesh(new T.TorusGeometry(.205,.012,6,40),gold);collarGlow.position.y=.36;g.add(collarGlow)}
 if(this.palette.style==='regal'){const crest=new T.Mesh(new T.TorusGeometry(type==='k'?.19:.14,.025,8,24),gold);crest.position.y=type==='k'?1.47:type==='q'?1.27:.98;g.add(crest)}else if(this.palette.style==='faceted'){g.rotation.y=Math.PI/8;const jewel=new T.Mesh(new T.OctahedronGeometry(type==='k'?.12:.085,0),gold);jewel.position.y=type==='k'?1.5:type==='q'?1.29:.98;g.add(jewel)}else if(this.palette.style==='botanical'){const band=new T.Mesh(new T.TorusGeometry(.235,.035,10,40),gold);band.position.y=.12;g.add(band);const leafMat=this.material(color==='w'?0x668d65:0xb5e0a4,.28,.38);for(const side of [-1,1]){const leaf=new T.Mesh(new T.SphereGeometry(1,16,12),leafMat);leaf.scale.set(.075,.19,.045);leaf.position.set(side*.16,.73,.015);leaf.rotation.z=side*-.42;g.add(leaf)}const crown=new T.Mesh(new T.OctahedronGeometry(type==='k'?.16:type==='q'?.13:.095,0),gold);crown.position.y=type==='k'?1.53:type==='q'?1.31:.99;g.add(crown)}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.scale.set(1.11,1.02,1.11);return g;
};
ChessScene.prototype.setBoard=function(matrix,opts={}){
 const key=matrix.flat().map(p=>p?p.color+p.type:'--').join('');
 if(key===this.boardKey&&!opts.animateMove){this.applyMarkers(opts);return}
 this.boardKey=key;this.renderer.shadowMap.needsUpdate=true;
 if(opts.animateMove){this.effectsGroup.children.forEach(o=>{o.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose()}})});this.effectsGroup.clear()}
 let capturedSquare=null;if(opts.animateMove&&opts.last&&opts.last.captured){capturedSquare=String(opts.last.flags||'').includes('e')?opts.last.to[0]+(opts.last.color==='w'?'5':'4'):opts.last.to;const fallen=this.makePiece(opts.last.captured,opts.last.color==='w'?'b':'w');fallen.position.set(capturedSquare.charCodeAt(0)-97-3.5,.08,8-Number(capturedSquare[1])-3.5);fallen.userData.captureAnimation={start:performance.now()};fallen.traverse(n=>{if(n.isMesh){if(Array.isArray(n.material))n.material=n.material.map(m=>m.clone());else n.material=n.material.clone();const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(m=>{m.transparent=true;m.opacity=1;m.depthWrite=false})}});this.effectsGroup.add(fallen)}
 this.pieceGroup.children.forEach(o=>o.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose()}}));this.pieceGroup.clear();this.pieces={};for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=matrix[r][f];if(!p)continue;const sq=String.fromCharCode(97+f)+(8-r),mesh=this.makePiece(p.type,p.color);const moving=opts.animateMove&&opts.last&&opts.last.to===sq?opts.last.from:null;mesh.position.set(moving?moving.charCodeAt(0)-97-3.5:f-3.5,.08,moving?8-Number(moving[1])-3.5:r-3.5);if(moving){mesh.userData.motion={from:mesh.position.clone(),to:new T.Vector3(f-3.5,.08,r-3.5),start:performance.now(),duration:380};if(opts.last.promotion)mesh.scale.setScalar(.78)}mesh.userData.square=sq;this.pieceGroup.add(mesh);this.pieces[sq]=mesh}
 if(opts.animateMove&&opts.last&&opts.last.flags&&(String(opts.last.flags).includes('k')||String(opts.last.flags).includes('q'))){const rank=opts.last.color==='w'?'1':'8',from=String(opts.last.flags).includes('k')?'h'+rank:'a'+rank,to=String(opts.last.flags).includes('k')?'f'+rank:'d'+rank,rook=this.pieces[to];if(rook){rook.position.set(from.charCodeAt(0)-97-3.5,.08,8-Number(rank)-3.5);rook.userData.motion={from:rook.position.clone(),to:new T.Vector3(to.charCodeAt(0)-97-3.5,.08,8-Number(rank)-3.5),start:performance.now(),duration:340}}}
 this.applyMarkers(opts);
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
ChessScene.prototype.pickSquare=function(e){const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.x=((e.clientX-rect.left)/rect.width)*2-1;this.pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;this.ray.setFromCamera(this.pointer,this.camera);const hits=this.ray.intersectObjects(this.hitTargets,false);return hits.length?hits[0].object.userData.square:null};
ChessScene.prototype.bind=function(){
 const el=this.renderer.domElement;const pointers=new Map();let pinch=null;
 const notify=()=>{this.dirty=true;this.opts.onCamera?.()};
 const resetDrag=()=>{if(this.drag?.piece&&this.drag.pieceStart)this.drag.piece.position.copy(this.drag.pieceStart);this.drag=null};
 const pair=()=>{const p=[...pointers.values()];if(p.length<2)return null;return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}};
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('pointerdown',e=>{if(!this.opts.interactive)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});el.setPointerCapture(e.pointerId);if(pointers.size>=2){resetDrag();pinch=pair();return}const square=this.pickSquare(e),orbit=e.button===2||e.shiftKey||!this.pieces[square],piece=!orbit&&square&&this.pieces[square];this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,square,piece,pieceStart:piece?piece.position.clone():null,to:square,orbit}});
 el.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const next=pair();if(pinch&&next){this.targetOrbitYaw-=(next.x-pinch.x)*.008;this.targetOrbitPitch=Math.max(.18,Math.min(1.48,this.targetOrbitPitch+(next.y-pinch.y)*.007));if(pinch.d>4)this.targetZoom=Math.max(.72,Math.min(1.45,this.targetZoom*(next.d/pinch.d)));this.userRotated=true;notify()}pinch=next;return}if(!this.drag||this.drag.id!==e.pointerId)return;const d=this.drag,dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>5)d.moved=true;if(!d.moved)return;if(d.piece){const target=this.pickSquare(e);if(target){d.to=target;d.piece.position.set(target.charCodeAt(0)-97-3.5,1.05,8-Number(target[1])-3.5);this.dirty=true;this.renderer.shadowMap.needsUpdate=true}}else if(this.viewMode!=='top'){this.userRotated=true;this.targetOrbitYaw-=dx*.009;this.targetOrbitPitch=Math.max(.18,Math.min(1.48,this.targetOrbitPitch+dy*.008));d.x=e.clientX;d.y=e.clientY;notify()}});
 const end=e=>{this.dirty=true;pointers.delete(e.pointerId);if(pinch){if(pointers.size===0)pinch=null;resetDrag();notify();return}if(!this.drag||this.drag.id!==e.pointerId)return;const d=this.drag;this.drag=null;if(e.type==='pointercancel'){if(d.piece&&d.pieceStart)d.piece.position.copy(d.pieceStart);return}if(d.piece&&d.pieceStart)d.piece.position.copy(d.pieceStart);if(d.moved&&d.piece&&d.to&&d.to!==d.square&&this.opts.onDrag){this.opts.onDrag(d.square,d.to);return}if(!d.moved&&d.square&&this.opts.onSquare)this.opts.onSquare(d.square);notify()};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('wheel',e=>{if(!this.opts.interactive)return;e.preventDefault();this.targetZoom=Math.max(.72,Math.min(1.45,this.targetZoom-e.deltaY*.001));notify()},{passive:false});
};
ChessScene.prototype.getCamera=function(){return{yaw:this.targetOrbitYaw,pitch:this.targetOrbitPitch,zoom:this.targetZoom}};
ChessScene.prototype.setCamera=function(p){this.targetOrbitYaw=this.orbitYaw=Number.isFinite(p?.yaw)?p.yaw:.62;this.targetOrbitPitch=this.orbitPitch=Number.isFinite(p?.pitch)?Math.max(.18,Math.min(1.48,p.pitch)):.68;this.targetZoom=Number.isFinite(p?.zoom)?Math.max(.72,Math.min(1.45,p.zoom)):1;this.userRotated=true;const z=1/this.targetZoom,cp=Math.cos(this.orbitPitch),r=this.orbitRadius*z;this.camera.position.set(Math.sin(this.orbitYaw)*cp*r,Math.sin(this.orbitPitch)*r,Math.cos(this.orbitYaw)*cp*r);this.camera.lookAt(0,0,0);this.dirty=true;this.opts.onCamera?.()};
ChessScene.prototype.resize=function(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.renderer.domElement.style.width="100%";this.renderer.domElement.style.height="100%";this.dirty=true};
ChessScene.prototype.setView=function(mode){this.mode=mode;if(mode==='game'){this.viewMode='top';this.root.rotation.y=0;this.targetAngle=0;this.camera.up.set(0,0,-1);this.camera.position.set(0,17,0.001);this.camera.lookAt(0,0,0)}else{this.viewMode='3d';this.camera.up.set(0,1,0);this.targetOrbitYaw=.62;this.orbitYaw=.62;this.targetOrbitPitch=.68;this.orbitPitch=.68;this.targetAngle=-.32}};
ChessScene.prototype.toggleView=function(){this.viewMode=this.viewMode==='3d'?'top':'3d';if(this.viewMode==='top'){this.camera.up.set(0,0,-1);this.camera.position.set(0,17,0.001);this.camera.lookAt(0,0,0)}else{this.camera.up.set(0,1,0)}return this.viewMode};
ChessScene.prototype.animate=function(){
 this.frame=requestAnimationFrame(this.animate);if(this.paused)return;const t=performance.now()*.001;
 const cameraMoving=Math.abs(this.targetAngle-this.root.rotation.y)>.001||Math.abs(this.targetOrbitYaw-this.orbitYaw)>.001||Math.abs(this.targetOrbitPitch-this.orbitPitch)>.001;
 const z0=1/this.targetZoom,cp0=Math.cos(this.orbitPitch),target0=this.viewMode==='top'?new T.Vector3(0,17*z0,.001):new T.Vector3(Math.sin(this.orbitYaw)*cp0*this.orbitRadius*z0,Math.sin(this.orbitPitch)*this.orbitRadius*z0,Math.cos(this.orbitYaw)*cp0*this.orbitRadius*z0);
 const moveInProgress=this.pieceGroup.children.some(o=>o.userData.motion)||this.effectsGroup.children.length>0;
 if(!this.dirty&&!cameraMoving&&this.camera.position.distanceToSquared(target0)<.00015&&!moveInProgress&&!(this.mode==='home'&&!this.userRotated))return;
 this.dirty=false;if(moveInProgress||Math.abs(this.targetAngle-this.root.rotation.y)>.001)this.renderer.shadowMap.needsUpdate=true;
 if(this.mode==='home'&&!this.userRotated)this.targetAngle=Math.sin(t*.16)*.16;
 this.root.rotation.y+=(this.targetAngle-this.root.rotation.y)*.035;
 const z=1/this.targetZoom;if(this.viewMode==='top'){const target=new T.Vector3(0,17*z,.001);this.camera.position.lerp(target,.055);this.camera.up.set(0,0,-1)}else{this.orbitYaw+=(this.targetOrbitYaw-this.orbitYaw)*.16;this.orbitPitch+=(this.targetOrbitPitch-this.orbitPitch)*.16;const radius=this.orbitRadius*z,cp=Math.cos(this.orbitPitch);const target=new T.Vector3(Math.sin(this.orbitYaw)*cp*radius,Math.sin(this.orbitPitch)*radius,Math.cos(this.orbitYaw)*cp*radius);this.camera.position.lerp(target,.12);this.camera.up.set(0,1,0)}
 this.camera.lookAt(0,0,0);
 this.pieceGroup.children.forEach((p,i)=>{if(p.userData.motion){const m=p.userData.motion,u=Math.min(1,(performance.now()-m.start)/(m.duration||620)),e=1-Math.pow(1-u,3);p.position.lerpVectors(m.from,m.to,e);p.position.y+=Math.sin(u*Math.PI)*.62;p.rotation.y=Math.sin(u*Math.PI)*.16; p.rotation.z=Math.sin(u*Math.PI*2)*.025;if(p.userData.motion&&p.scale.x<.99)p.scale.setScalar(.78+.22*e);if(u>=1)delete p.userData.motion}else if(this.mode==='home'){p.position.y=.08+Math.sin(t*1.1+i*.7)*.035}});
 this.effectsGroup.children.slice().forEach(p=>{const m=p.userData.captureAnimation;if(!m)return;const u=Math.min(1,(performance.now()-m.start)/370);p.scale.setScalar(1-.78*(u*u*(3-2*u)));p.rotation.y=u*Math.PI*1.35;p.rotation.z=u*.24;p.position.y=.08+.34*Math.sin(u*Math.PI)-.16*u;p.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(mat=>mat.opacity=1-u)}});if(u>=1){p.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose()}});this.effectsGroup.remove(p)}});
 this.renderer.render(this.scene,this.camera);
};
ChessScene.prototype.dispose=function(){cancelAnimationFrame(this.frame);window.removeEventListener('resize',this.resizeHandler);const g=new Set(),m=new Set(),t=new Set();this.scene.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(x=>{m.add(x);if(x.map)t.add(x.map)})});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());t.forEach(x=>x.dispose());const renderer=this.renderer;renderer.dispose();this.host.replaceChildren();setTimeout(()=>{try{renderer.forceContextLoss()}catch{}},50)};
window.Chess3D=ChessScene;
})();