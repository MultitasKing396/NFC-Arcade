/* Casa Candela: stage-aligned room view and reversible room personalization.
   No gameplay state is mutated. All visuals derive from the current save. */
(() => {
  'use strict';
  const imageCache = new Map();
  const themes = [
    null,
    {color:'#cbb08b',tone:.18,light:.045,pattern:0},
    {color:'#e9d8b8',tone:.53,light:.13,pattern:0},
    {color:'#e2b47c',tone:.63,light:.07,pattern:0},
    {color:'#bb805b',tone:.67,light:.02,pattern:0},
    {color:'#80a99b',tone:.72,light:.06,pattern:1,ink:'#e3d3a6'},
    {color:'#e0bd79',tone:.72,light:.04,pattern:2,ink:'#88734a'},
    {color:'#4e9290',tone:.78,light:.025,pattern:3,ink:'#f3d9a1'},
    {color:'#bd7357',tone:.78,light:.04,pattern:3,ink:'#f7d8a2'},
    {color:'#799979',tone:.82,light:.06,pattern:4,ink:'#f5d6a0'},
    {color:'#527c74',tone:.72,light:.035,pattern:4,ink:'#f0cf91'}
  ];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function loadScene(source) {
    if(imageCache.has(source))return imageCache.get(source);
    const promise=new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=reject;
      img.src=source;
    });
    imageCache.set(source,promise);
    if(imageCache.size>3)imageCache.delete(imageCache.keys().next().value);
    promise.catch(()=>imageCache.delete(source));
    return promise;
  }
  /* Wall plane geometry in normalized coordinates of the original ten
     scene images. Window, alcove, painted arch, trim and floor are excluded.
     The late, vertically framed scenes have separate calibrated geometry. */
  function wallPlanes(level) {
    if(level<=4) return [
      [[.192,.267],[.27,.231],[.385,.207],[.464,.196],[.486,.247],[.468,.326],[.468,.650],[.206,.678],[.206,.334],[.201,.301]],
      [[.481,.566],[.838,.566],[.838,.674],[.481,.65]],
      [[.024,.582],[.207,.582],[.207,.679],[.021,.705]],
      [[.875,.401],[.996,.421],[.996,.711],[.833,.712],[.833,.418]]
    ];
    if(level<=7) return [
      [[.251,.252],[.481,.201],[.481,.545],[.252,.566]],
      [[.495,.529],[.83,.529],[.83,.565],[.495,.565]]
    ];
    if(level===8) return [
      [[.331,.273],[.425,.273],[.425,.547],[.331,.547]],
      [[.496,.535],[.828,.535],[.828,.563],[.496,.563]]
    ];
    if(level===9)return [
      [[.288,.265],[.325,.235],[.415,.222],[.494,.253],[.508,.293],[.506,.514],[.284,.514]]
    ];
    return [
      [[.292,.269],[.324,.240],[.406,.224],[.472,.247],[.492,.292],[.492,.504],[.288,.504]]
    ];
  }
  function polygon(g, points, w, h) {
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x*w,y*h):g.moveTo(x*w,y*h));
    g.closePath();
  }
  function pattern(g,w,h,theme) {
    if(!theme.pattern)return;
    const step=Math.max(15,w/(theme.pattern===4?20:17)),stroke=theme.ink;
    g.lineWidth=Math.max(.55,w*.0013);
    g.strokeStyle=stroke;g.fillStyle=stroke;
    g.lineCap='round';g.lineJoin='round';
    g.globalAlpha=theme.pattern===1?.26:theme.pattern===2?.22:.29;
    for(let y=-step;y<h+step;y+=step)for(let x=-step;x<w+step;x+=step) {
      const px=x+((Math.round(y/step)%2)?step/2:0),py=y;
      if(theme.pattern===1){
        g.beginPath();g.moveTo(px,py);g.lineTo(px+step*.30,py+step*.30);g.lineTo(px,py+step*.60);g.lineTo(px-step*.30,py+step*.30);g.closePath();g.stroke();
      }else if(theme.pattern===2){
        g.beginPath();g.arc(px,py,step*.105,0,Math.PI*2);g.fill();
        g.beginPath();g.moveTo(px,py+step*.13);g.quadraticCurveTo(px+step*.2,py+step*.36,px,py+step*.48);g.quadraticCurveTo(px-step*.2,py+step*.36,px,py+step*.13);g.stroke();
      }else{
        const r=step*(theme.pattern===4?.18:.14);
        g.beginPath();
        for(let a=0;a<8;a++){const theta=a*Math.PI/4,rr=a%2?r*.43:r,dx=px+Math.cos(theta)*rr,dy=py+Math.sin(theta)*rr;if(a)g.lineTo(dx,dy);else g.moveTo(dx,dy)}
        g.closePath();g.stroke();
        g.beginPath();g.arc(px,py,r*.22,0,Math.PI*2);g.fill();
        if(theme.pattern===4){g.beginPath();g.moveTo(px,py+r*1.35);g.quadraticCurveTo(px+r*.9,py+r*2.15,px,py+r*2.45);g.quadraticCurveTo(px-r*.9,py+r*2.15,px,py+r*1.35);g.stroke()}
      }
    }
    g.globalAlpha=1;
  }
  function paintWallpaper(canvas,img,level,tier,repairImg) {
    const w=img.naturalWidth,h=img.naturalHeight;
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d',{alpha:false});
    g.drawImage(img,0,0,w,h);
    canvas.dataset.wallTier=String(tier);
    if(!tier)return;
    const theme=themes[clamp(tier,1,10)];
    const shade=document.createElement('canvas');shade.width=w;shade.height=h;
    const sg=shade.getContext('2d');sg.drawImage(img,0,0,w,h);
    /* The worn starting room and its two hand-painted restoration references
       share the exact same camera. Replace the damaged plaster itself using
       the cleaned architectural material, not merely a color tint on cracks. */
    if(repairImg){
      sg.globalAlpha=tier===1?.96:1;
      sg.drawImage(repairImg,0,0,w,h);
      sg.globalAlpha=1;
    }
    sg.globalCompositeOperation='color';sg.globalAlpha=theme.tone;
    sg.fillStyle=theme.color;sg.fillRect(0,0,w,h);
    sg.globalCompositeOperation='screen';sg.globalAlpha=theme.light;
    sg.fillStyle='#ded1b2';sg.fillRect(0,0,w,h);
    sg.globalCompositeOperation='source-over';sg.globalAlpha=1;
    pattern(sg,w,h,theme);
    /* Mask confines color and wallpaper motif to the room's wall surfaces,
       with a tiny softened border so existing paint texture is retained. */
    const mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const mg=mask.getContext('2d');mg.fillStyle='#fff';mg.filter='blur(2.4px)';
    for(const points of wallPlanes(level)){polygon(mg,points,w,h);mg.fill()}
    if(level<=4){
      // The visible face of the foreground masonry arch. Curves follow the
      // actual opening so no rectangular patch crosses the architecture.
      mg.beginPath();
      mg.moveTo(0,.105*h);mg.lineTo(.18*w,.075*h);mg.lineTo(.42*w,.085*h);
      mg.lineTo(.66*w,.10*h);mg.lineTo(.85*w,.125*h);mg.lineTo(w,.16*h);
      mg.lineTo(w,.402*h);mg.lineTo(.882*w,.385*h);
      mg.bezierCurveTo(.8*w,.219*h,.625*w,.145*h,.43*w,.137*h);
      mg.bezierCurveTo(.235*w,.135*h,.079*w,.212*h,0,.335*h);
      mg.closePath();mg.fill();
      /* Do not repaint the dark wood beam tips intruding into the upper
         portion of this mask. Keep damaged plaster (including low-light
         floor-wall cracks) in the separate lower calibrated planes. */
      const source=g.getImageData(0,0,w,h),alpha=mg.getImageData(0,0,w,h);
      for(let y=0;y<Math.round(h*.25);y++)for(let x=0;x<w;x++){
        const k=(y*w+x)*4,r=source.data[k],gg=source.data[k+1],b=source.data[k+2];
        if(r<115&&r-gg>22&&gg-b>10)alpha.data[k+3]=0;
      }
      mg.putImageData(alpha,0,0);
    }else if(level>=9){
      // Vines drape in front of this wall in the two late scenes. Preserve
      // their real green silhouette and the dark wood above the plaster.
      const source=g.getImageData(0,0,w,h),alpha=mg.getImageData(0,0,w,h);
      for(let k=0;k<source.data.length;k+=4){
        const r=source.data[k],gg=source.data[k+1],b=source.data[k+2];
        if((gg>r*1.035&&gg>b*1.08)||(r<92&&gg<85))alpha.data[k+3]=0;
      }
      mg.putImageData(alpha,0,0);
    }
    sg.globalCompositeOperation='destination-in';sg.drawImage(mask,0,0);sg.globalCompositeOperation='source-over';
    g.drawImage(shade,0,0);
  }
  /* Each numbered position has a real architectural anchor, rather than a
     repeated flex item stacked/floating in a narrow strip. Floor depth is
     remapped at the two differently framed late stages. */
  function positions(id,level,owned) {
    const late=level>=9;
    const floorY=y=>late?(.62+(y-.68)*(.36/.30)):y;
    const floor=(x,y,w,h,z)=>({x,y:floorY(y),w,h,z:Math.round(z||y*100),anchor:'foot'});
    const hang=(x,y,w,h,z)=>({x,y,w,h,z,anchor:'ceiling'});
    if(id==='plants')return [
      floor(13,.79,20,25),floor(86,.78,20,25),
      floor(13,.97,23,29),floor(87,.97,23,29),
      floor(37,.72,15,20)
    ].slice(0,Math.min(5,owned)).map(p=>({...p,x:p.x,y:p.y*100}));
    if(id==='lamps'){
      const anchors=level>=5?[[50,.015],[10,.095],[65,.055],[93,.08],[37,.07]]:
        [[23,.045],[72,.04],[48,.012],[90,.085],[10,.105]];
      const quantity=Math.min(5,owned);
      return anchors.slice(0,quantity).map(([x,y],i)=>hang(x,y*100,quantity>3?12.4:15.8,quantity>3?19.5:23.5,15+i));
    }
    if(id==='floors')return [{x:50,y:floorY(.99)*100,w:owned>=4?82:65,h:owned>=4?29:22,z:3,anchor:'foot'}];
    if(id==='bar')return [{x:72,y:floorY(.784)*100,w:40,h:35,z:74,anchor:'foot'}];
    if(id==='decor')return [{x:36,y:(late?.535:.51)*100,w:24,h:23,z:14,anchor:'foot'}];
    if(id==='tables')return [[41,.91,38,33],[67,.83,33,30],[25,.765,26,25]].slice(0,owned>=7?3:owned>=2?2:1).map(([x,y,w,h])=>({...floor(x,y,w,h),y:floorY(y)*100}));
    if(id==='chairs')return [[58,.96,21,30],[27,.93,21,29],[81,.87,17,26],[14,.82,17,25]].slice(0,owned>=8?4:owned>=5?3:owned>=2?2:1).map(([x,y,w,h])=>({...floor(x,y,w,h),y:floorY(y)*100}));
    return [];
  }
  function appearanceFor(id,owned,slot,artForUpgrade,category) {
    if(['plants','lamps'].includes(id)){
      // The first five purchases add a new real item. Higher tiers upgrade
      // the entire ensemble from simple to refined, then ornate variants.
      const quality=owned<=5?0:owned<=8?1:2;
      const variants=window.CANDELA_UPGRADE_ART?.[id]||[];
      return variants[quality]||artForUpgrade(category,owned-1);
    }
    return artForUpgrade(category,owned-1);
  }
  function ensureRoom(decor){
    let room=decor.querySelector('.renovation-room');
    if(room)return room;
    decor.replaceChildren();
    room=document.createElement('div');room.className='renovation-room';
    const canvas=document.createElement('canvas');canvas.className='renovation-room-wallpaper';
    canvas.setAttribute('aria-hidden','true');room.append(canvas);decor.append(room);
    return room;
  }
  function render({decor,scene,level,renovations,categories,artForUpgrade}) {
    const room=ensureRoom(decor),canvas=room.querySelector('canvas'),walls=clamp(Number(renovations.walls)||0,0,10);
    const key=level+':'+walls;
    if(room.dataset.roomKey!==key){
      room.dataset.roomKey=key;
      room.style.setProperty('--room-ratio',level>=9?'0.561':'0.749');
      if(scene)room.style.backgroundImage='url("'+scene+'")';
      else room.style.backgroundImage='var(--candela-scene)';
      const repairSource=level===1&&walls>0?window.CANDELA_RESTAURANT_SCENES?.[walls===1?1:2]:null;
      if(scene)Promise.all([loadScene(scene),repairSource?loadScene(repairSource):null]).then(([img,repairImg])=>{
        if(room.dataset.roomKey!==key)return;
        room.style.setProperty('--room-ratio',String(img.naturalWidth/img.naturalHeight));
        paintWallpaper(canvas,img,level,walls,repairImg);
        canvas.dataset.key=key;
        canvas.hidden=false;
      }).catch(()=>{canvas.hidden=true;});
      // Do not display a stale wall treatment while a different scene loads.
      if(canvas.dataset.key!==key)canvas.hidden=true;
    }
    for(const category of categories) {
      const id=category.id,owned=clamp(Number(renovations[id])||0,0,10);
      let layer=room.querySelector('[data-decoration="'+id+'"]');
      if(!owned||id==='walls'){layer?.remove();continue;}
      const slots=positions(id,level,owned);
      const signature=key.split(':')[0]+':'+owned;
      if(!layer){
        layer=document.createElement('div');layer.className='renovation-room-layer';layer.dataset.decoration=id;room.append(layer);
      }
      if(layer.dataset.tier!==String(owned)||layer.dataset.signature!==signature){
        const previous=layer.children.length;
        layer.dataset.tier=String(owned);layer.dataset.signature=signature;
        layer.replaceChildren();
        slots.forEach((p,i)=>{
          const source=appearanceFor(id,owned,i,artForUpgrade,category);
          if(!source)return;
          const img=document.createElement('img');img.className='renovation-room-object';img.alt='';img.draggable=false;
          img.dataset.anchor=p.anchor;img.dataset.slot=String(i+1);img.src=source;
          const refinement=owned>5&&['plants','lamps'].includes(id)?1+(owned-5)*.019:1;
          img.style.cssText='left:'+p.x+'%;top:'+p.y+'%;width:'+(p.w*refinement)+'%;height:'+(p.h*refinement)+'%;z-index:'+p.z;
          layer.append(img);
          if(i>=previous&&img.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            img.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'});
        });
      }
    }
  }
  window.CANDELA_ROOM_VISUALS=Object.freeze({render});
})();
