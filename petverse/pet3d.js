/* PETVERSE 3D COMPANION — Three.js r128, all geometry generated locally. */
(function(){
'use strict';
const THREE=window.THREE;
class Petverse3D{
 constructor(canvas,species,accessory){
  this.canvas=canvas;this.motion='idle';this.motionUntil=0;this.disposed=false;this.parts={};this.room='home';this.failed=false;this.reduceMotion=false;this.currentAccessory=null;this.speciesBaseScale=1;
  try{
   if(!THREE)throw new Error('Three.js nicht verfügbar');
   this.renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'low-power'});
   this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
   this.renderer.setSize(Math.max(1,canvas.clientWidth),Math.max(1,canvas.clientHeight),false);
   this.renderer.shadowMap.enabled=false;this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.setClearColor(0x000000,0);
   this.scene=new THREE.Scene();
   this.camera=new THREE.PerspectiveCamera(33,1,.1,80);this.camera.position.set(0,2.4,7.3);this.camera.lookAt(0,1.12,0);
   this.scene.add(new THREE.HemisphereLight(0xfff8e9,0x84977e,1.35));
   const key=new THREE.DirectionalLight(0xfff0d9,1.15);key.position.set(-3,6,5);this.scene.add(key);
   const fill=new THREE.DirectionalLight(0xc9e7de,.55);fill.position.set(4,3,-4);this.scene.add(fill);
   this.createEnvironment();this.createPet(species,accessory);
   if(window.ResizeObserver){this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas)}
   else{this.onResize=()=>this.resize();window.addEventListener('resize',this.onResize)}
   this.animate();
  }catch(error){this.failed=true;console.warn('PETVERSE: 3D konnte nicht initialisiert werden.',error);canvas.style.display='none'}
 }
 material(color,roughness){return new THREE.MeshStandardMaterial({color:color,roughness:roughness===undefined?.78:roughness,metalness:0})}
 mesh(geometry,material,parent,x,y,z){const m=new THREE.Mesh(geometry,material);m.position.set(x||0,y||0,z||0);parent.add(m);return m}
 sphere(parent,material,x,y,z,sx,sy,sz){const m=this.mesh(new THREE.SphereGeometry(1,24,18),material,parent,x,y,z);m.scale.set(sx,sy,sz);return m}
 createEnvironment(){
  const floor=this.mesh(new THREE.PlaneGeometry(30,30),this.material(0xcab08e),this.scene,0,-.04,0);floor.rotation.x=-Math.PI/2;
  const rug=this.mesh(new THREE.CylinderGeometry(2.05,2.05,.035,56),this.material(0xe9c2a5),this.scene,0,-.015,0);rug.scale.z=.66;
  const rim=this.mesh(new THREE.TorusGeometry(1.98,.025,8,56),this.material(0xf3ddc8),this.scene,0,.005,0);rim.rotation.x=Math.PI/2;rim.scale.y=.66;
  this.envGroups={home:new THREE.Group(),kitchen:new THREE.Group(),bath:new THREE.Group(),garden:new THREE.Group()};
  Object.keys(this.envGroups).forEach(k=>this.scene.add(this.envGroups[k]));
  const kitchen=this.envGroups.kitchen,bowlMat=this.material(0x8ea99c);
  const dish=this.mesh(new THREE.CylinderGeometry(.42,.34,.15,28),bowlMat,kitchen,1.35,.1,.2);dish.scale.z=.65;
  const rimDish=this.mesh(new THREE.TorusGeometry(.36,.04,10,28),this.material(0xd5e1d2),kitchen,1.35,.18,.2);rimDish.scale.z=.65;
  const water=this.mesh(new THREE.CylinderGeometry(.25,.25,.015,24),this.material(0x9dc9ca,.3),kitchen,1.35,.185,.2);water.scale.z=.65;
  const bath=this.envGroups.bath;
  this.mesh(new THREE.BoxGeometry(1.5,.34,.85),this.material(0xd3e7e5),bath,1.1,.19,.15);
  this.mesh(new THREE.BoxGeometry(1.4,.15,.78),this.material(0xf4f8ef),bath,1.1,.4,.15);
  const garden=this.envGroups.garden;
  this.mesh(new THREE.CylinderGeometry(.18,.24,.55,12),this.material(0x8d735a),garden,-1.45,.25,-.2);
  this.sphere(garden,this.material(0x83a878),-1.45,.82,-.2,.65,.7,.62);
  this.sphere(garden,this.material(0xa6c68d),-1.05,.65,.03,.35,.42,.34);
  const flowerColors=[0xe9a98c,0xf0d48f,0xe6a8b6];
  for(let i=0;i<5;i++)this.sphere(garden,this.material(flowerColors[i%3]),-.6+i*.3,.1,-.8,.1,.1,.1);
  const home=this.envGroups.home;
  this.mesh(new THREE.BoxGeometry(1.25,.25,.8),this.material(0x89a99b),home,-1.35,.12,.25);
  this.mesh(new THREE.BoxGeometry(1.05,.15,.66),this.material(0xf2e5cf),home,-1.35,.3,.25);
  this.setRoom('home');
 }
 createPet(species,accessory){
  const palette={
   dog:{body:0xd9a66e,light:0xf0c78e,dark:0x9c6a45,ear:0xb77b52},
   cat:{body:0x9caaa2,light:0xd6d9cd,dark:0x56655f,ear:0x858f88},
   rabbit:{body:0xe9e0d2,light:0xfff8e9,dark:0xb8a99a,ear:0xd99c9a},
   hamster:{body:0xc99562,light:0xf1d1a1,dark:0x916044,ear:0xdba7a0}
  };
  const p=palette[species]||palette.dog,bodyMat=this.material(p.body),lightMat=this.material(p.light);
  const darkMat=this.material(p.dark),pinkMat=this.material(p.ear),whiteMat=this.material(0xfffaf0);
  const blackMat=this.material(0x29352f,.3),noseMat=this.material(species==='cat'?0xd48e91:0x4c433b,.36);
  this.petRoot=new THREE.Group();this.scene.add(this.petRoot);this.petRoot.position.set(0,0,0);
  this.bodyPivot=new THREE.Group();this.petRoot.add(this.bodyPivot);
  this.sphere(this.bodyPivot,bodyMat,0,.83,-.08,species==='hamster'?.65:.59,species==='hamster'?.59:.54,species==='rabbit'?.72:.78);
  this.sphere(this.bodyPivot,lightMat,0,.89,.34,.42,.5,.36);
  this.headPivot=new THREE.Group();this.headPivot.position.set(0,1.48,.3);this.bodyPivot.add(this.headPivot);
  const headScale=species==='hamster'?[.49,.47,.47]:species==='rabbit'?[.46,.43,.45]:[.49,.46,.48];
  this.sphere(this.headPivot,lightMat,0,.05,.12,headScale[0],headScale[1],headScale[2]);
  if(species==='dog'){this.sphere(this.headPivot,lightMat,0,-.14,.49,.25,.18,.23);this.sphere(this.headPivot,noseMat,0,-.08,.68,.07,.055,.05)}
  if(species==='cat'){this.sphere(this.headPivot,lightMat,0,-.12,.49,.18,.14,.18);this.sphere(this.headPivot,noseMat,0,-.07,.65,.055,.045,.04)}
  if(species==='rabbit'){this.sphere(this.headPivot,lightMat,0,-.13,.48,.2,.17,.17);this.sphere(this.headPivot,noseMat,0,-.07,.62,.045,.04,.035)}
  if(species==='hamster'){this.sphere(this.headPivot,lightMat,0,-.16,.47,.28,.2,.2);this.sphere(this.headPivot,noseMat,0,-.07,.65,.05,.04,.04);this.sphere(this.headPivot,lightMat,-.28,-.15,.42,.16,.13,.13);this.sphere(this.headPivot,lightMat,.28,-.15,.42,.16,.13,.13)}
  this.parts.eyes=[];
  [-1,1].forEach(side=>{const eye=this.sphere(this.headPivot,blackMat,side*.19,.12,.535,.045,.062,.025);this.sphere(this.headPivot,whiteMat,side*.2,.145,.557,.014,.018,.009);this.parts.eyes.push(eye)});
  if(species==='dog'){this.makeEar(-1,bodyMat,false);this.makeEar(1,bodyMat,false)}
  if(species==='cat'){this.makeEar(-1,bodyMat,true);this.makeEar(1,bodyMat,true)}
  if(species==='rabbit'){this.makeRabbitEar(-1,bodyMat,pinkMat);this.makeRabbitEar(1,bodyMat,pinkMat)}
  if(species==='hamster')[-1,1].forEach(side=>{this.sphere(this.headPivot,bodyMat,side*.36,.39,.11,.14,.13,.12);this.sphere(this.headPivot,pinkMat,side*.36,.4,.2,.075,.075,.025)});
  this.legs=[];
  [-1,1].forEach(x=>[-1,1].forEach(z=>{const leg=new THREE.Group();leg.position.set(x*.37,.59,z*.48);this.bodyPivot.add(leg);this.mesh(new THREE.CylinderGeometry(.105,.12,.43,14),bodyMat,leg,0,-.2,0);this.sphere(leg,lightMat,0,-.42,.05,.14,.1,.19);this.legs.push(leg)}));
  this.tail=new THREE.Group();this.tail.position.set(0,1.05,-.62);this.bodyPivot.add(this.tail);
  if(species==='cat'){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.08,.2,-.18),new THREE.Vector3(.22,.38,-.22),new THREE.Vector3(.26,.58,-.12)]);this.mesh(new THREE.TubeGeometry(curve,16,.075,8,false),bodyMat,this.tail,0,0,0)}
  else this.sphere(this.tail,bodyMat,0,.15,-.15,species==='rabbit'?.17:.16,species==='rabbit'?.17:.18,species==='rabbit'?.17:.19);
  this.accessoryGroup=new THREE.Group();this.bodyPivot.add(this.accessoryGroup);this.setAccessory(accessory||'none');
  this.speciesBaseScale=species==='hamster' ? .9 : 1;this.petRoot.scale.setScalar(this.speciesBaseScale);
 }
 makeEar(side,mat,pointed){
  const ear=new THREE.Group();ear.position.set(side*.34,.34,.08);this.headPivot.add(ear);
  if(pointed){const outer=this.mesh(new THREE.ConeGeometry(.17,.48,4),mat,ear,0,.19,0);outer.rotation.z=-side*.15;const inner=this.mesh(new THREE.ConeGeometry(.095,.32,4),this.material(0xe1aaa0),ear,0,.2,.105);inner.rotation.z=-side*.15}
  else{this.sphere(ear,mat,side*.04,-.05,-.02,.16,.31,.14);ear.rotation.z=side*-.38;this.sphere(ear,this.material(0xd8a38b),side*.04,-.05,.105,.09,.2,.025)}
  this.parts['ear'+side]=ear;
 }
 makeRabbitEar(side,mat,pink){
  const ear=new THREE.Group();ear.position.set(side*.22,.36,.02);this.headPivot.add(ear);ear.rotation.z=side*-.12;
  this.sphere(ear,mat,0,.36,0,.14,.45,.11);this.sphere(ear,pink,0,.36,.095,.075,.34,.025);this.parts['ear'+side]=ear;
 }
 setAccessory(id){
  if(!this.accessoryGroup||this.currentAccessory===id)return;
  this.currentAccessory=id;
  while(this.accessoryGroup.children.length){const child=this.accessoryGroup.children[0];this.accessoryGroup.remove(child);if(child.geometry)child.geometry.dispose();if(child.material)child.material.dispose()}
  if(id==='none')return;
  const colors={bandana:0xd98269,bow:0xd68ca2,crown:0xd7ae5d},mat=this.material(colors[id]||0xd98269);
  if(id==='bandana'){const g=this.mesh(new THREE.TorusGeometry(.34,.055,8,32),mat,this.accessoryGroup,0,1.34,.3);g.rotation.x=Math.PI/2}
  if(id==='bow'){this.sphere(this.accessoryGroup,mat,-.18,1.49,.4,.13,.09,.06);this.sphere(this.accessoryGroup,mat,.18,1.49,.4,.13,.09,.06);this.sphere(this.accessoryGroup,this.material(0xf3d7b4),0,1.49,.45,.06,.06,.04)}
  if(id==='crown'){this.mesh(new THREE.CylinderGeometry(.19,.22,.07,5),mat,this.accessoryGroup,0,1.99,.3);const crown=this.mesh(new THREE.ConeGeometry(.24,.25,5),mat,this.accessoryGroup,0,2.12,.3);crown.rotation.y=Math.PI/5}
 }
 setRoom(room){this.room=room;Object.keys(this.envGroups).forEach(k=>this.envGroups[k].visible=k===room);if(this.petRoot)this.petRoot.position.z=room==='garden' ? .12 : 0}
 setReducedMotion(enabled){this.reduceMotion=!!enabled;this.motion='idle';this.motionUntil=0}
 setGrowth(xp){if(this.petRoot){const growth=xp>=350?1.08:xp>=105?1:0.91;this.petRoot.scale.setScalar(this.speciesBaseScale*growth)}}
 play(action){this.motion=action;this.motionUntil=performance.now()+({eat:1800,drink:1600,sleep:3000,wake:1800,bath:2200,brush:1700,happy:1700}[action]||1200);if(this.petRoot)this.petRoot.rotation.z=0}
 resize(){if(!this.renderer||this.failed)return;const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 animate(){
  if(this.failed||this.disposed)return;this.frame=requestAnimationFrame(()=>this.animate());
  const t=performance.now()/1000,active=performance.now()<this.motionUntil,motion=active?this.motion:'idle';
  if(this.reduceMotion){this.bodyPivot.position.y=0;this.bodyPivot.scale.y=1;this.tail.rotation.set(0,0,0);this.headPivot.rotation.set(0,0,0);this.legs.forEach(leg=>leg.rotation.set(0,0,0));this.renderer.render(this.scene,this.camera);return}
  this.bodyPivot.position.y=motion==='sleep'?.16:Math.sin(t*2.3)*.035;this.bodyPivot.scale.y=1+Math.sin(t*2.3)*.012;
  this.tail.rotation.x=Math.sin(t*4.2)*(motion==='happy'?.7:.24);this.tail.rotation.y=Math.sin(t*2.8)*.16;
  this.headPivot.rotation.z=motion==='happy'?Math.sin(t*9)*.12:Math.sin(t*1.6)*.025;
  this.headPivot.rotation.x=motion==='eat'?.18:motion==='sleep'?.18:Math.sin(t*1.1)*.025;
  const blink=Math.sin(t*.73)>0.997?.12:1;this.parts.eyes.forEach(eye=>{eye.scale.y=.062*blink});
  this.legs.forEach((leg,i)=>{leg.rotation.x=(motion==='walk'||motion==='happy'?Math.sin(t*8+i*Math.PI)*.34:motion==='sleep'?.5:0)});
  if(this.parts['ear1'])this.parts['ear1'].rotation.z=Math.sin(t*2)*.04;
  if(this.parts['ear-1'])this.parts['ear-1'].rotation.z=Math.sin(t*2+.4)*.04;
  this.petRoot.rotation.y=Math.sin(t*.65)*.055;
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.disposed=true;if(this.frame)cancelAnimationFrame(this.frame);if(this.resizeObserver)this.resizeObserver.disconnect();if(this.onResize)window.removeEventListener('resize',this.onResize);if(this.renderer)this.renderer.dispose()}
}
window.Petverse3D=Petverse3D;
})();