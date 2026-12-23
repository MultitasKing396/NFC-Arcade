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
  /* A room plan, not a row of floating inventory art. All positions below
     are measured on the architectural plate. Ground-plane depth runs from
     the back wall towards the foreground and determines object size, shadow,
     occlusion, and walking clearance. Three dining zones reserve an aisle. */
  function positions(id,level,owned,renovations) {
    const late=level>=9, mid=level>=5;
    const back=late?.616:mid?.630:.678;
    const floorY=depth=>100*(back+(0.985-back)*depth);
    const floor=(x,depth,w,kind='object',opts={})=>({
      x,y:floorY(depth),w,h:w*(late?.561:.749)*1.25,
      z:Math.round(100+depth*100),anchor:'foot',kind,depth,...opts
    });
    const hang=(x,y,w,i)=>({x,y,w,h:w*(late?.561:.749)*1.42,z:20+i,anchor:'ceiling',kind:'lamp'});
    const tableCount=Number(renovations.tables)||0;
    const tables=tableCount>=7?3:tableCount>=2?2:tableCount?1:0;
    const seating=Number(renovations.chairs)||0;
    if(id==='plants') {
      // Rear alcove and window jamb, then foreground edges, followed by
      // the back-wall centre. No pots occupy the dining or aisle zones.
      return [
        floor(10.5,.20,14.4,'plant',{shadow:.65}),
        floor(89,.23,15.0,'plant',{shadow:.67}),
        floor(9.8,.89,16.3,'plant',{shadow:.75}),
        floor(90.2,.91,16.4,'plant',{shadow:.75}),
        floor(47,.085,11.8,'plant',{shadow:.58})
      ].slice(0,Math.min(5,owned));
    }
    if(id==='lamps'){
      // Existing baked pendants in restored rooms remain undisturbed.
      const anchors=mid?
        [[47,1.8,15.4],[9,9.3,12],[64,4.0,12.4],[93,9.1,11.4],[34,6.6,10.8]]:
        [[23,3.8,14.5],[73,3.4,14],[49,1.1,12.8],[91,8.0,11.8],[9,10.0,11.2]];
      return anchors.slice(0,Math.min(5,owned)).map(([x,y,w],i)=>hang(x,y,w,i));
    }
    if(id==='floors')return [{
      x:50,y:floorY(tables===3?.99:.91),w:owned>=4?69:56,h:owned>=4?26:21,
      z:4,anchor:'rug',kind:'rug',depth:.96
    }];
    if(id==='bar') {
      // A sideboard beside the right-wall window, out of the walking aisle.
      return [floor(72,.095,31,'bar',{shadow:.91,z:109})];
    }
    if(id==='decor')return [{
      x:12,y:late?53.4:mid?51.6:56.2,w:16.5,h:late?12:15,
      z:6,anchor:'foot',kind:'shelf'
    }];
    const firstDepth=tables===3?.39:.65,secondDepth=.43;
    if(id==='tables')return [
      floor(29.5,firstDepth,tables===3?26:29.0,'table',{shadow:.83}),
      floor(70.5,secondDepth,25.8,'table',{shadow:.83}),
      floor(50,.94,33.2,'table',{shadow:.85})
    ].slice(0,tables);
    if(id==='chairs'){
      // Explicit dining-group pairs. Chairs may be purchased before tables,
      // in which case they live beside the rear wall, not in mid-air.
      const n=seating>=8?4:seating>=5?3:seating>=2?2:1;
      const chair=(x,d,w=12.8)=>floor(x,d,w,'chair',{shadow:.68});
      const groupA=[chair(15.7,firstDepth+.025,tables===3?13.5:15.2),chair(40.9,firstDepth+.075,15.0)];
      const groupB=[chair(84.3,secondDepth+.03,14.1),chair(59.3,secondDepth+.08,14.3)];
      const wall=[chair(27,.14,10.8),chair(39,.14,10.8),chair(59,.14,10.8),chair(76,.15,10.9)];
      if(!tables)return wall.slice(0,n);
      if(tables===1)return [...groupA,chair(70,.22,11.3),chair(83,.24,11.5)].slice(0,n);
      if(tables===2)return [groupA[0],groupB[0],groupA[1],groupB[1]].slice(0,n);
      // A third dining group sits independently in the foreground. Give
      // this group seating before adding second chairs to the rear tables.
      return [groupA[0],groupB[0],chair(32.3,.915,16.3),chair(67.7,.94,16.6)].slice(0,n);
    }
    return [];
  }
  function appearanceFor(id,owned,slot,artForUpgrade,category) {
    const variants=window.CANDELA_UPGRADE_ART?.[id]||[];
    if(id==='plants'){
      // Refined stages are mixed botanical arrangements, not a room of
      // identical giant bouquets. Earlier plants remain visibly upgraded.
      const quality=owned<=5?0:owned<=8?1:2;
      const variant=quality===0?0:quality===1?(slot%3===2?0:1):[2,1,1,2,0][slot];
      return variants[variant]||artForUpgrade(category,owned-1);
    }
    if(id==='lamps'){
      // One statement chandelier at the highest tiers; smaller complementary
      // lanterns preserve the architectural scale and individual light pools.
      const quality=owned<=5?0:owned<=8?1:2;
      return variants[quality===2?(slot===0?2:1):quality]||artForUpgrade(category,owned-1);
    }
    return artForUpgrade(category,owned-1);
  }
  function addContactShadow(layer,p){
    if(!['plant','table','chair','bar'].includes(p.kind))return;
    const shadow=document.createElement('span');
    shadow.className='renovation-room-shadow';shadow.setAttribute('aria-hidden','true');
    const w=p.w*(p.shadow||.7),h=Math.max(.65,w*.115);
    // Warm low-angle light comes through the right-hand window: the soft
    // cast shadow lies to the lower left, with contact darkness at the feet.
    shadow.style.cssText='left:'+(p.x-w*.09)+'%;top:'+(p.y-.1)+'%;width:'+w+'%;height:'+h+'%;z-index:'+(p.z-1);
    layer.append(shadow);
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
      const slots=positions(id,level,owned,renovations);
      const signature=key.split(':')[0]+':'+owned+(id==='chairs'?':'+(Number(renovations.tables)||0):'');
      if(!layer){
        layer=document.createElement('div');layer.className='renovation-room-layer';layer.dataset.decoration=id;room.append(layer);
      }
      if(layer.dataset.tier!==String(owned)||layer.dataset.signature!==signature){
        const previous=layer.querySelectorAll('img').length;
        layer.dataset.tier=String(owned);layer.dataset.signature=signature;
        layer.replaceChildren();
        slots.forEach((p,i)=>{
          const source=appearanceFor(id,owned,i,artForUpgrade,category);
          if(!source)return;
          const img=document.createElement('img');img.className='renovation-room-object';img.alt='';img.draggable=false;
          img.dataset.anchor=p.anchor;img.dataset.kind=p.kind;img.dataset.slot=String(i+1);img.src=source;
          const refinement=1;
          img.style.cssText='left:'+p.x+'%;top:'+p.y+'%;width:'+(p.w*refinement)+'%;height:'+(p.h*refinement)+'%;z-index:'+p.z;
          addContactShadow(layer,p);layer.append(img);
          if(i>=previous&&img.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            img.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'});
        });
      }
    }
  }
  window.CANDELA_ROOM_VISUALS=Object.freeze({render});
})();
