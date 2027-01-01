'use strict';
const E=Toplar,$=id=>document.getElementById(id),KEY='toplar-game-v1',RANK='toplar-top5-v1';const names={red:'Kırmızı',blue:'Mavi',green:'Yeşil',yellow:'Sarı',purple:'Mor',cyan:'Turkuaz',brown:'Kahverengi'};
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let state=read(KEY,null);if(!E.valid(state))state=E.newGame();let ranks=read(RANK,[]);if(!Array.isArray(ranks))ranks=[];ranks=ranks.filter(r=>typeof r.name==='string'&&Number.isFinite(r.score)).sort((a,b)=>b.score-a.score).slice(0,5);
let selected=null,busy=false,dialogType='',cells=[];const board=$('board'),modal=$('modal'),modalBody=$('modal-body');const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function write(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
function save(){write(KEY,state)}function orb(c){const el=document.createElement('span');el.className='orb '+c;return el}
function hint(t){$('hint').textContent=t}
for(let i=0;i<E.S;i++){let b=document.createElement('button');b.type='button';b.className='cell';b.setAttribute('role','gridcell');b.addEventListener('click',()=>tap(i));board.append(b);cells.push(b)}
function cell(i,anim=''){const b=cells[i],c=state.board[i];b.classList.toggle('selected',i===selected);b.setAttribute('aria-selected',String(i===selected));b.setAttribute('aria-label',(Math.floor(i/9)+1)+', '+(i%9+1)+': '+(c?names[c]:'boş'));b.replaceChildren();if(c){const o=orb(c);if(anim)o.classList.add(anim);b.append(o)}}
function update(){ $('score').textContent=state.score;$('best').textContent=Math.max(state.score,ranks[0]?.score||0);$('free').textContent=E.empty(state.board).length;$('next-balls').replaceChildren(...state.next.map(orb));$('next-balls').setAttribute('aria-label',state.next.map(c=>names[c]).join(', '))}
function render(){for(let i=0;i<E.S;i++)cell(i);update()}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,reduce?0:ms))}
function invalid(i){let b=cells[i];b.classList.remove('invalid');void b.offsetWidth;b.classList.add('invalid');hint('Geçilecek boş yol yok.')}
async function move(from,to,route){const color=state.board[from],start=cells[from].getBoundingClientRect(),base=board.getBoundingClientRect();const ghost=document.createElement('div');ghost.className='ghost';let size=start.width*.84;ghost.style.width=size+'px';ghost.style.height=size+'px';ghost.append(orb(color));const pos=i=>{const r=cells[i].getBoundingClientRect();return 'translate('+(r.left-base.left+(r.width-size)/2-board.clientLeft)+'px,'+(r.top-base.top+(r.height-size)/2-board.clientTop)+'px)'};ghost.style.transform=pos(from);board.append(ghost);selected=null;state.board[from]=null;cell(from);if(!reduce&&ghost.animate){try{await ghost.animate([from,...route].map(i=>({transform:pos(i)})),{duration:Math.min(460,Math.max(125,route.length*42)),easing:'linear',fill:'forwards'}).finished}catch{}}ghost.remove();state.board[to]=color;cell(to)}
function burst(i){const b=cells[i],c=state.board[i];if(reduce)return;const ring=document.createElement('span');ring.className='pop-rim '+c;ring.setAttribute('aria-hidden','true');b.append(ring);}
async function remove(match){if(!match.cells.length)return;for(const i of match.cells){cells[i].firstChild?.classList.add('pop');burst(i)}state.score+=match.score;update();const g=$('gain');g.textContent='+'+match.score;g.classList.remove('show');void g.offsetWidth;g.classList.add('show');hint('+'+match.score+' puan!');await new Promise(resolve=>setTimeout(resolve,reduce?180:300));E.clear(state.board,match);for(const i of match.cells){cell(i)}update()}
async function tap(i){if(drag||busy||modal.open)return;if(state.finished){endDialog();return}if(state.board[i]){const old=selected;selected=selected===i?null:i;if(old!==null)cell(old);if(selected!==null)cell(selected);hint(selected===null?'Bir top seç.':'Boş bir kare seç.');return}if(selected===null){hint('Önce bir top seç.');return}const route=E.path(state.board,selected,i);if(!route){invalid(i);return}await playMove(selected,i,route)}
async function playMove(from,i,route,dragged=false){if(busy||modal.open||state.finished)return;busy=true;try{if(dragged){const color=state.board[from];selected=null;state.board[from]=null;state.board[i]=color;cell(from);cell(i)}else{await move(from,i,route)}const match=E.lines(state.board);if(match.cells.length){await remove(match)}else{const spawned=E.spawn(state.board,state.next);state.next=E.next();spawned.forEach(j=>cell(j,'spawn'));update();hint('Üç yeni top.');await wait(520);await remove(E.lines(state.board))}state.finished=E.empty(state.board).length===0;save();if(state.finished)endDialog();else if(!match.cells.length)hint('Bir top seç.')}finally{busy=false}}
/* Pointer-based drag/drop supplements, rather than replaces, tap controls. */
let drag=null,suppressDragClick=false;
const DRAG_THRESHOLD=6;
function dragTarget(x,y,from){
  const hit=document.elementFromPoint(x,y)?.closest('.cell');
  const i=cells.indexOf(hit);
  return i>=0&&E.path(state.board,from,i)?i:null;
}
function updateDrag(e){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.ghost){
    if(Math.hypot(dx,dy)<DRAG_THRESHOLD)return;
    const old=selected;selected=d.from;
    if(old!==null&&old!==d.from)cell(old);
    cell(d.from);
    cells[d.from].classList.add('drag-source');
    const size=cells[d.from].getBoundingClientRect().width*.84;
    d.ghost=document.createElement('div');d.ghost.className='ghost drag-ghost';
    d.ghost.setAttribute('aria-hidden','true');
    d.ghost.style.width=size+'px';d.ghost.style.height=size+'px';
    d.ghost.append(orb(state.board[d.from]));
    d.size=size;board.append(d.ghost);
  }
  const base=board.getBoundingClientRect();
  d.ghost.style.transform='translate('+(e.clientX-base.left-board.clientLeft-d.size/2)+'px,'+(e.clientY-base.top-board.clientTop-d.size/2)+'px)';
  const target=dragTarget(e.clientX,e.clientY,d.from);
  if(target!==d.target){
    if(d.target!==null)cells[d.target].classList.remove('drop-target');
    d.target=target;
    if(target!==null)cells[target].classList.add('drop-target');
  }
  if(e.cancelable)e.preventDefault();
}
function clearDrag(){
  const d=drag;if(!d)return;
  drag=null;
  if(d.target!==null)cells[d.target].classList.remove('drop-target');
  cells[d.from].classList.remove('drag-source');
  d.ghost?.remove();
  if(d.node.hasPointerCapture?.(d.id))d.node.releasePointerCapture(d.id);
  return d;
}
board.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  suppressDragClick=false;
  if(busy||modal.open||state.finished)return;
  const node=e.target.closest('.cell'),from=cells.indexOf(node);
  if(from<0||!state.board[from])return;
  drag={id:e.pointerId,node,from,x:e.clientX,y:e.clientY,target:null,ghost:null};
  node.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',updateDrag);
board.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  updateDrag(e);
  const d=clearDrag();
  if(!d?.ghost)return; // A simple tap must generate the original click.
  suppressDragClick=true;
  const to=d.target,route=to===null?null:E.path(state.board,d.from,to);
  if(route&&!busy&&!modal.open&&!state.finished)void playMove(d.from,to,route,true);
  else hint('Geçilecek boş yol yok.');
});
function cancelDrag(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.ghost)suppressDragClick=true;
  clearDrag();
}
board.addEventListener('pointercancel',cancelDrag);
board.addEventListener('lostpointercapture',cancelDrag);
board.addEventListener('dragstart',e=>e.preventDefault());
board.addEventListener('click',e=>{
  if(suppressDragClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppressDragClick=false}
},true);
window.addEventListener('blur',()=>{if(drag){suppressDragClick=!!drag.ghost;clearDrag()}});
function el(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function action(text,fn,cls='primary'){let b=el('button',cls,text);b.addEventListener('click',fn);return b}
function show(type,title){if(drag){suppressDragClick=!!drag.ghost;clearDrag()}dialogType=type;modalBody.replaceChildren(el('h2','',title));if(!modal.open)modal.showModal()}
function close(){modal.close();dialogType=''}
function addActions(...buttons){const a=el('div','dialog-actions');a.append(...buttons);modalBody.append(a)}
function list(){const l=el('div','ranking');for(let i=0;i<5;i++){const row=el('div','row'),r=ranks[i];row.append(el('span','',String(i+1).padStart(2,'0')),el('span','',r?.name||'–'),el('strong','',r?String(r.score):'–'));l.append(row)}return l}
function rankings(){if(busy)return;show('rank','En İyi 5');modalBody.append(list());addActions(action('Oyuna devam et',close))}
function endDialog(){show('end','Oyun bitti');modalBody.append(el('p','','Oyun alanı doldu.'),el('div','final-score',String(state.score)));if(!state.recorded){const field=el('input');field.placeholder='Ad veya baş harfler';field.maxLength=16;field.autocomplete='off';field.setAttribute('aria-label','Ad veya baş harfler');field.value=read('toplar-last-name','')||'';modalBody.append(field);const record=()=>{if(!state.recorded){const name=field.value.trim()||'Misafir';ranks=E.top5(ranks,name,state.score);write(RANK,ranks);write('toplar-last-name',name);state.recorded=true;save()}show('finished','En İyi 5');modalBody.append(list());addActions(action('Yeni oyun',start))};field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();record()}});addActions(action('Puanı kaydet',record),action('Kaydetmeden yeniden başla',start,'plain'))}else{modalBody.append(list());addActions(action('Yeni oyun',start))}}
function start(){if(busy)return;state=E.newGame();selected=null;save();render();state.board.forEach((v,i)=>{if(v)cell(i,'spawn')});hint('Bir top seç.');if(modal.open)close()}
function restartDialog(){if(busy)return;if(state.finished){endDialog();return}show('restart','Yeni oyun başlatılsın mı?');modalBody.append(el('p','','Mevcut oyun sona erecek. En iyi puanlar korunacak.'));addActions(action('Yeni oyun',start),action('İptal',help,'plain'))}
function help(){if(busy)return;show('help','Puanlar');const table=el('div','points-table');for(const[n,p]of Object.entries(E.POINTS)){const row=el('div','points-row');const marbles=el('div','points-marbles');marbles.setAttribute('aria-label',n+' top');for(let i=0;i<Number(n);i++)marbles.append(orb('neutral'));row.append(marbles,el('strong','',String(p)));table.append(row)}modalBody.append(table);addActions(action('Yeni oyun',restartDialog),action('Kapat',close,'plain'))}
$('leader').addEventListener('click',rankings);$('score-open').addEventListener('click',rankings);$('help').addEventListener('click',help);
modal.addEventListener('cancel',e=>{if(state.finished&&(dialogType==='end'||dialogType==='finished'))e.preventDefault();else dialogType='' });
state.finished=E.empty(state.board).length===0;render();save();if(state.finished)endDialog();
