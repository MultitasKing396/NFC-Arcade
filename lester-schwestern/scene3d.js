(()=>{
"use strict";
const board=document.getElementById("merge-board");
if(!board)return;
const loadWait=()=>new Promise(resolve=>{
 let tries=0;const tick=()=>{if(window.THREE)return resolve(true);if(++tries>80)return resolve(false);setTimeout(tick,100)};
 tick();
});
function model(T,chain,tier,kind){
 const g=new T.Group();
 const mat=(color,rough=.42,metal=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
 const leaf=mat("#477c43"), stem=mat("#745037"), cream=mat("#fff0d2"), gold=mat("#e6b64e"), red=mat("#d94c3e"), green=mat("#68a85a"), brown=mat("#a76535"), glass=mat("#b6d9d4",.18);
 const add=(geo,m,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 const sphere=new T.SphereGeometry(1,28,20);
 if(kind==="producer"){
   const base=add(new T.BoxGeometry(1.05,.48,.72),mat("#a96e43"),0,-.24,0,1,1,1);
   add(new T.BoxGeometry(.92,.08,.68),mat("#e0b77d"),0,.04,0);
   if(chain==="garden"){add(new T.BoxGeometry(.84,.08,.6),mat("#725039"),0,.08,0);for(let i=0;i<4;i++){add(sphere,green,(i%2-.5)*.4,.48+Math.floor(i/2)*.08,(i<2?-.12:.12),.25,.36,.25);add(sphere,red,(i%2-.5)*.38,.35+Math.floor(i/2)*.08,.22,.12,.12,.12)}}
   else if(chain==="orchard"){add(new T.CylinderGeometry(.11,.15,.65,12),stem,0,.4,0);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;add(sphere,green,Math.cos(a)*.28,.78,Math.sin(a)*.22,.34,.31,.32)}add(sphere,red,.2,.7,.25,.1,.1,.1)}
   else if(chain==="bakery"){add(new T.BoxGeometry(.8,.5,.5),brown,0,.4,0);add(new T.TorusGeometry(.24,.09,10,24,Math.PI),gold,0,.56,.27,1,1,1);add(new T.BoxGeometry(.42,.27,.08),mat("#51392d"),0,.28,.29)}
   else if(chain==="kitchen"||chain==="drinks"){add(new T.CylinderGeometry(.36,.36,.35,24),mat("#9baaa5",.24,.7),0,.45,0);add(new T.TorusGeometry(.32,.06,10,24),gold,0,.66,0);add(sphere,cream,.08,.82,0,.09,.16,.09)}
   else {add(new T.BoxGeometry(.8,.62,.48),brown,0,.42,0);for(let i=0;i<3;i++)add(new T.BoxGeometry(.65,.08,.35),gold,0,.18+i*.22,.26)}
   return g;
 }
 const scale=1+Math.min(7,tier-1)*.045;
 if(chain==="garden"||chain==="orchard"){
   add(sphere,chain==="orchard"?red:(tier%3?red:green),0,.04,0,.42*scale,.38*scale,.38*scale);
   add(new T.ConeGeometry(.16,.28,7),leaf,0,.42,0,.7,.7,.7);
   add(new T.CylinderGeometry(.025,.035,.15,8),stem,0,.5,0);
 }else if(chain==="drinks"){
   add(new T.CylinderGeometry(.27,.32,.62,32),glass,0,0,0);
   add(new T.CylinderGeometry(.245,.29,.43,32),tier%2?gold:red,0,-.02,0);
   add(new T.CylinderGeometry(.035,.035,.48,10),red,.1,.42,.02,1,1,1);
   add(new T.TorusGeometry(.29,.035,10,32),cream,0,.32,0);
 }else if(chain==="pantry"){
   add(new T.CylinderGeometry(.3,.34,.55,32),cream,0,0,0);
   add(new T.CylinderGeometry(.34,.34,.08,32),gold,0,.29,0);
   add(new T.CylinderGeometry(.19,.19,.09,24),brown,0,.36,0);
 }else if(chain==="bakery"){
   if(tier<3){add(new T.SphereGeometry(1,32,24),gold,0,-.02,0,.52*scale,.32*scale,.42*scale)}
   else {for(let i=0;i<Math.min(4,1+Math.ceil(tier/2));i++){add(new T.CylinderGeometry(.48-i*.035,.48-i*.035,.17,36),i%2?cream:gold,0,-.18+i*.16,0);add(new T.TorusGeometry(.43-i*.035,.035,10,36),red,0,-.08+i*.16,.01)}add(sphere,red,0,.48,0,.12,.12,.12)}
 }else{
   add(new T.SphereGeometry(1,32,24),tier%2?gold:cream,0,0,0,.48*scale,.24*scale,.4*scale);
   for(let i=0;i<Math.min(5,tier);i++){const a=i*Math.PI*2/5;add(sphere,i%2?red:green,Math.cos(a)*.23,.18,Math.sin(a)*.2,.09,.08,.09)}
 }
 return g;
}
loadWait().then(ok=>{
 if(!ok){document.documentElement.classList.add("three-unavailable");return}
 const T=window.THREE;document.documentElement.classList.add("three-active");
 const canvas=document.createElement("div");canvas.className="candela-3d-layer";board.parentElement.append(canvas);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;canvas.appendChild(renderer.domElement);
 const scene=new T.Scene();scene.add(new T.AmbientLight(0xffffff,.82));
 const key=new T.DirectionalLight(0xffe3bd,2.1);key.position.set(-4,7,9);key.castShadow=true;scene.add(key);
 const fill=new T.DirectionalLight(0xc9e8ff,.7);fill.position.set(5,2,-5);scene.add(fill);
 const camera=new T.OrthographicCamera(-3.65,3.65,3.65,-3.65,.1,100);camera.position.set(0,0,14);camera.lookAt(0,0,0);
 let entries=[];
 function sync(){
  const rect=board.getBoundingClientRect();const frame=board.parentElement.getBoundingClientRect();
  canvas.style.left=(rect.left-frame.left)+"px";canvas.style.top=(rect.top-frame.top)+"px";canvas.style.width=rect.width+"px";canvas.style.height=rect.height+"px";
  renderer.setSize(Math.max(1,rect.width),Math.max(1,rect.height),false);
  scene.children.filter(x=>x.userData.item).forEach(x=>scene.remove(x));entries=[];
  const cells=[...board.querySelectorAll(".cell")];
  cells.forEach((cell,index)=>{
   const chain=cell.dataset.chain,kind=cell.dataset.kind,tier=Number(cell.dataset.tier||1);if(!chain)return;
   const obj=model(T,chain,tier,kind);obj.userData.item=true;obj.position.set(index%7-3,3-Math.floor(index/7),.2);obj.scale.setScalar(.02);scene.add(obj);entries.push({obj,index,started:performance.now(),seed:index*.73});
  });
 }
 let last="";
 const observer=new MutationObserver(()=>{const sig=[...board.children].map(c=>c.dataset.chain+"-"+c.dataset.tier+"-"+c.dataset.kind).join("|");if(sig!==last){last=sig;sync()}});
 observer.observe(board,{childList:true,subtree:false});
 window.addEventListener("resize",sync);window.addEventListener("scroll",()=>{},{passive:true});
 sync();
 const clock=new T.Clock();
 function animate(){
  requestAnimationFrame(animate);const t=clock.getElapsedTime();
  for(const e of entries){const p=Math.min(1,(performance.now()-e.started)/260);const ease=1-Math.pow(1-p,3);e.obj.scale.setScalar(ease*.78);e.obj.position.z=.2+Math.sin(t*2+e.seed)*.045;e.obj.rotation.y=Math.sin(t*.8+e.seed)*.16;e.obj.rotation.x=Math.sin(t*1.1+e.seed)*.07;}
  renderer.render(scene,camera);
 }
 animate();
 const ro=new ResizeObserver(sync);ro.observe(board);
}).catch(()=>document.documentElement.classList.add("three-unavailable"));
})();