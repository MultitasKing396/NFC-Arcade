/* Casa Candela premium feedback. No game state, audio, input hooks or timing dependencies. */
(() => {
 'use strict';
 const KEY='candela-motion-reduced-v1';
 const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const active=new Set(), byNode=new WeakMap(), floating=new Set();
 const MAX_EFFECTS=44;
 let layer=null, userReduced=false;
 try{userReduced=localStorage.getItem(KEY)==='1'}catch(_){}
 const reduced=()=>userReduced||Boolean(media?.matches);
 function sync(){document.documentElement.dataset.candelaMotion=reduced()?'reduce':'full';
  if(reduced()){for(const motion of [...active])try{motion.cancel()}catch(_){};for(const node of [...floating])node.remove();floating.clear()}
  document.querySelectorAll('[data-candela-motion-toggle]').forEach(input=>{input.checked=userReduced;const hint=input.closest('.candela-motion-setting')?.querySelector('small');if(hint)hint.textContent=media?.matches?'Deine Systemeinstellung reduziert die Bewegung.':'Weniger Bewegung, gleiches Spieltempo.'})
 }
 function setReduced(value){userReduced=Boolean(value);try{localStorage.setItem(KEY,userReduced?'1':'0')}catch(_){}sync()}
 function settingsHTML(){return '<label class="candela-motion-setting"><span><strong>Animationen reduzieren</strong><small>'+(media?.matches?'Deine Systemeinstellung reduziert die Bewegung.':'Weniger Bewegung, gleiches Spieltempo.')+'</small></span><input type="checkbox" data-candela-motion-toggle '+(userReduced?'checked':'')+'></label>'}
 document.addEventListener('change',e=>{if(e.target?.matches?.('[data-candela-motion-toggle]'))setReduced(e.target.checked)});
 media?.addEventListener?.('change',sync);if(media&&!media.addEventListener)media.addListener?.(sync);
 window.addEventListener('storage',e=>{if(e.key===KEY){userReduced=e.newValue==='1';sync()}});
 sync();
 const rect=node=>node?.getBoundingClientRect?.();
 const point=r=>r&&Number.isFinite(r.left)&&r.width>0&&r.height>0?{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}:null;
 const center=node=>point(rect(node));
 function animate(node,frames,options,key=null,cleanup=null){
  if(reduced()||!node?.animate){cleanup?.();return null}
  if(key){let m=byNode.get(node);if(!m){m=new Map();byNode.set(node,m)}try{m.get(key)?.cancel()}catch(_){}}
  let effect;try{effect=node.animate(frames,{fill:'none',...options})}catch(_){cleanup?.();return null}
  active.add(effect);if(key)byNode.get(node).set(key,effect);
  const done=()=>{active.delete(effect);if(key&&byNode.get(node)?.get(key)===effect)byNode.get(node).delete(key);cleanup?.()};
  effect.finished.then(done,done);return effect
 }
 function add(kind,p,size=0,tag='span'){
  if(reduced()||!p||floating.size>=MAX_EFFECTS)return null;
  if(!layer?.isConnected){layer=document.createElement('div');layer.id='candela-motion-layer';layer.setAttribute('aria-hidden','true');document.body.append(layer)}
  const node=document.createElement(tag);node.className='candela-motion-'+kind;node.style.left=p.x+'px';node.style.top=p.y+'px';if(size)node.style.setProperty('--fx-size',size+'px');layer.append(node);floating.add(node);return node
 }
 function dispose(node){floating.delete(node);node?.remove()}
 function playFloat(node,frames,duration,delay=0,easing='cubic-bezier(.18,.7,.25,1)'){
  if(!node)return;animate(node,frames,{duration,delay,easing,fill:'both'},null,()=>dispose(node))
 }
 const tr=(x,y,s=1,angle=0)=>'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+s+') rotate('+angle+'deg)';
 function ring(p,green=false,scale=1){const n=add('ring'+(green?' candela-motion-ring--green':''),p,Math.max(19,Math.min(p.w||40,p.h||40))*.76*scale);playFloat(n,[{transform:tr(0,0,.7),opacity:.9},{transform:tr(0,0,1.58),opacity:0}],245)}
 function sparkles(p,count=6,spread=26,green=false){
  if(reduced()||!p)return;const tints=green?['#c4f5c2','#f9ffdc','#8fd6ad']:['#fff2ac','#ffd068','#ffac6a'];
  for(let i=0;i<count;i++){const a=i/count*Math.PI*2+.18,r=spread*(.64+.16*(i%3));const n=add(i%3===0?'crumb':'spark',p);if(!n)continue;n.style.setProperty('--fx-tint',tints[i%3]);n.style.setProperty('--spark-size',(3+i%3*2)+'px');playFloat(n,[{transform:tr(0,0,.4),opacity:0},{transform:tr(Math.cos(a)*r*.55,Math.sin(a)*r*.55,.95,i*22),opacity:1,offset:.28},{transform:tr(Math.cos(a)*r,Math.sin(a)*r-4,.3,i*48),opacity:0}],285,i*9)}
 }
 function change(el,kind='produce'){
  if(reduced()||!el)return;const frames=kind==='merge'?[{transform:'scale(.78)',filter:'brightness(1.19)'},{transform:'scale(1.13)',filter:'brightness(1.08)',offset:.42},{transform:'scale(.98)'},{transform:'scale(1)'}]:kind==='move'?[{transform:'scale(.95)'},{transform:'scale(1)'}]:[{transform:'scale(.93,.88)'},{transform:'scale(1.06,1.05)',offset:.5},{transform:'scale(1)'}];
  animate(el,frames,{duration:kind==='merge'?255:kind==='move'?125:190,easing:'cubic-bezier(.17,.8,.28,1)'},'item');
  if(kind==='merge'){const p=center(el);ring(p);sparkles(p,7,Math.max(15,(p?.w||35)*.6))}
 }
 function flight(src,from,to,kind='ingredient'){
  if(!src||!from||!to||reduced())return;const size=Math.min(48,Math.max(18,Math.min(from.w||40,from.h||40)));const n=add(kind,from,size,'img');if(!n)return;n.src=src;n.alt='';n.draggable=false;
  const dx=to.x-from.x,dy=to.y-from.y;
  playFloat(n,[{transform:tr(0,0,.64),opacity:.85},{transform:tr(dx*.45,dy*.45-12,.92),opacity:.92,offset:.46},{transform:tr(dx,dy,.7),opacity:0}],kind==='ingredient'?240:250)
 }
 function production(origin,destination){
  if(reduced())return;const a=center(origin),z=center(destination),sprite=destination?.querySelector('.game-item'),producer=origin?.querySelector('.producer-art');change(producer,'produce');change(sprite,'produce');
  if(a&&z){flight(sprite?.currentSrc||sprite?.src,a,z);sparkles(a,3,14);ring(z,true,.75)}
 }
 function arrival(card){if(reduced()||!card)return;animate(card,[{transform:'translateY(7px)',opacity:.55},{transform:'translateY(0)',opacity:1}],{duration:225,easing:'ease-out'},'arrival')}
 function delivered(card,index,fromRect,src,complete=false){
  if(reduced()||!card)return;const ingredient=!complete?card.querySelectorAll('.order-ingredient')[index]:null;
  const target=center(ingredient||card.querySelector('.guest-bubble')||card);if(!target)return;
  flight(src,point(fromRect),target);ring(target,true,.75);sparkles(target,complete?9:4,complete?32:17,true);
  const mark=add('check',target);if(mark){mark.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';playFloat(mark,[{transform:tr(0,0,.3),opacity:0},{transform:tr(0,-5,1.1),opacity:1,offset:.35},{transform:tr(0,-14,.85),opacity:0}],350)}
  if(ingredient)animate(ingredient,[{opacity:.6,transform:'scale(.9)'},{opacity:1,transform:'scale(1.06)'},{opacity:1,transform:'scale(1)'}],{duration:230},'delivery');
 }
 function reward(fromRect,rewardValue,targetEl){
  if(reduced())return;const from=point(fromRect),to=center(targetEl||document.getElementById('coins-value'));if(!from||!to)return;
  const dx=to.x-from.x,dy=to.y-from.y,count=Math.min(6,Math.max(3,Math.floor(Math.log10(Math.max(10,rewardValue))*2)));
  for(let i=0;i<count;i++){const n=add('coin',from);const x=(i-(count-1)/2)*13;playFloat(n,[{transform:tr(0,0,.4),opacity:0},{transform:tr(x,-16,.95,i*35),opacity:1,offset:.24},{transform:tr(dx*.52+x*.35,dy*.48-15,.85,120+i*30),opacity:1,offset:.66},{transform:tr(dx,dy,.4,200+i*25),opacity:0}],400,i*32)}
  const label=add('label',from);if(label){label.textContent='+'+Number(rewardValue).toLocaleString('de-DE');playFloat(label,[{transform:tr(0,4,.85),opacity:0},{transform:tr(0,-12,1),opacity:1,offset:.25},{transform:tr(0,-29,.9),opacity:0}],480)}
 }
 function renovation(category){
  if(reduced())return;const decor=document.getElementById('renovation-decoration');const objects=[...decor?.querySelectorAll('[data-decoration]')||[]].filter(n=>n.dataset.decoration===category).flatMap(n=>[...n.querySelectorAll('.renovation-room-object,img,canvas')]);
  const obj=objects.at(-1),p=center(obj)||center(document.getElementById('renovation-choice'));
  // Opacity/glint only, never transform a calibrated room anchor.
  if(obj)animate(obj,[{opacity:.68,filter:'brightness(1.16)'},{opacity:1,filter:'brightness(1.04)'},{opacity:1,filter:'none'}],{duration:330},'renovation');
  ring(p,true,.85);sparkles(p,7,Math.min(46,(p?.w||43)*.45));
  animate(document.getElementById('renovation-progress-fill'),[{filter:'brightness(1.4)'},{filter:'none'}],{duration:300},'progress');
 }
 function rank(){
  if(reduced())return;const el=document.getElementById('renovation-rank'),p=center(el);animate(el,[{transform:'scale(.96)'},{transform:'scale(1.09)',offset:.4},{transform:'scale(1)'}],{duration:340},'rank');sparkles(p,11,45);ring(p,true,.9);
  animate(document.getElementById('renovation-scene'),[{filter:'brightness(1.13)'},{filter:'brightness(1)'}],{duration:390},'rank-scene')
 }
 function story(element){
  if(reduced())return;const el=typeof element==='string'?document.querySelector(element):element;if(!el)return;animate(el,[{opacity:.68,transform:'translateY(7px) scale(.99)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:230,easing:'ease-out'},'story')
 }
 function safe(fn){return (...args)=>{try{return fn(...args)}catch(_){return undefined}}}
 window.CANDELA_MOTION=Object.freeze({reduced,setReduced,settingsHTML,change:safe(change),production:safe(production),arrival:safe(arrival),delivered:safe(delivered),reward:safe(reward),renovation:safe(renovation),rank:safe(rank),story:safe(story)});
})();
