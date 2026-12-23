(()=>{
'use strict';
const KEY='nfcArcade.blackjack.v1';
const DEFAULT={bankroll:1000,startStack:1000,bet:50,aiBankrolls:[1000,1000],stats:{rounds:0,wins:0,losses:0,pushes:0,blackjacks:0},history:[],game:null};
let data=loadData(),game=data.game;
const $=id=>document.getElementById(id);
const suits=['♠','♥','♦','♣'],ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const value=r=>r==='A'?11:['K','Q','J'].includes(r)?10:Number(r);
function loadData(){try{const x=JSON.parse(localStorage.getItem(KEY));return x&&typeof x.bankroll==='number'?{...structuredClone(DEFAULT),...x,stats:{...DEFAULT.stats,...x.stats},history:Array.isArray(x.history)?x.history:[]}:structuredClone(DEFAULT)}catch{return structuredClone(DEFAULT)}}
function save(){data.game=game;try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}}
function fmt(n){return n.toLocaleString('de-DE')+' Jetons'}
function chipFace(value,level=0){const den=[500,250,100,50,25].find(d=>value>=d)||5;return '<span class="casino-chip d'+den+'" style="--level:'+level+'" aria-hidden="true"><b>'+value+'</b></span>'}
function denominations(amount,max=7){
 const out=[];let left=Math.max(0,Number(amount)||0);for(const d of [500,250,100,50,25,5]){while(left>=d&&out.length<max){out.push(d);left-=d}}
 if(left>0&&out.length<max)out.push(Math.round(left*100)/100);return out
}
function chipStackHTML(amount){const values=denominations(amount);return '<span class="chip-stack" aria-label="'+fmt(amount)+'">'+values.map((v,i)=>chipFace(v,i)).join('')+'</span>'}
function renderBetChips(amount){$('betChips').innerHTML=denominations(amount,5).map((v,i)=>chipFace(v,i)).join('');$('betAmount').textContent=fmt(amount)}
function renderHeroChips(){const groups=[[50,50,50,50,50],[100,100,100,100],[250,250,250],[500,500]];document.querySelectorAll('.hero-stack').forEach((el,i)=>el.innerHTML=groups[i].map((v,j)=>chipFace(v,j)).join(''))}
async function tossChips(sourceId){
 const source=$(sourceId),target=$('betBadge');if(!source||!target)return;
 const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();
 const model=document.createElement('template');model.innerHTML=chipFace(game?.roundBet||data.bet||50);const chip=model.content.firstElementChild;chip.classList.add('chip-flight');
 chip.style.left=(a.left+a.width/2-11)+'px';chip.style.top=(a.top+a.height/2-4)+'px';
 chip.style.setProperty('--chip-dx',(b.left+b.width/2-a.left-a.width/2)+'px');
 chip.style.setProperty('--chip-dy',(b.top+b.height/2-a.top-a.height/2)+'px');
 document.body.appendChild(chip);
 try{await chip.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:'translate('+((b.left+b.width/2)-(a.left+a.width/2))+'px,'+((b.top+b.height/2)-(a.top+a.height/2)-24)+'px) rotate(180deg)',opacity:1},{transform:'translate('+((b.left+b.width/2)-(a.left+a.width/2))+'px,'+((b.top+b.height/2)-(a.top+a.height/2))+'px) rotate(320deg) scale(.65)',opacity:.15}],{duration:560,easing:'cubic-bezier(.2,.8,.25,1)'}).finished}catch{}
 chip.remove();
}
function makeShoe(){const cards=[];for(let d=0;d<6;d++)for(const suit of suits)for(const rank of ranks)cards.push({suit,rank});for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}return cards}
function draw(){if(!game.deck.length)game.deck=makeShoe();return game.deck.pop()}
function points(cards){let total=0,aces=0;for(const c of cards){total+=value(c.rank);if(c.rank==='A')aces++}while(total>21&&aces){total-=10;aces--}return{total,soft:aces>0}}
function natural(cards){return cards.length===2&&points(cards).total===21}
function active(){return game?.hands?.[game.active]||null}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const lastFlights=new Map();
async function flyCardTo(targetId,hidden=false){
 const source=$('deckStack'),target=$(targetId);if(!source||!target)return;
 if(!game.deck.length)game.deck=makeShoe();const upcoming=game.deck[game.deck.length-1];
 const a=source.getBoundingClientRect(),b=target.getBoundingClientRect(),existing=target.querySelector('.playing-card');
 const probe=document.createElement('template');probe.innerHTML=cardHTML(upcoming,hidden);const temporary=probe.content.firstElementChild;
 if(!existing){temporary.style.visibility='hidden';target.appendChild(temporary)}
 const sample=(existing||temporary).getBoundingClientRect(),w=sample.width,h=sample.height;
 if(!existing)temporary.remove();
 const count=target.children.length,gap=count>=4?-w*.31:3,dx=(b.x+b.width/2)+(count*(w+gap)/2)-w/2,dy=b.y+(b.height-h)/2;
 const fly=document.createElement('div');fly.className='flight-shell';fly.style.cssText='position:fixed;z-index:65;left:'+(a.x+a.width/2-w/2)+'px;top:'+(a.y+a.height/2-h/2)+'px;width:'+w+'px;height:'+h+'px;pointer-events:none;perspective:400px';
 const inner=document.createElement('div');inner.className='flight-inner';inner.innerHTML=cardHTML(upcoming,hidden)+cardHTML(upcoming,true);fly.append(inner);document.body.append(fly);
 const sx=parseFloat(fly.style.left),sy=parseFloat(fly.style.top),x=dx-sx,y=dy-sy,duration=reduced()?35:400;
 const movement=fly.animate([{transform:'translate(0,0) rotate(10deg) scale(.74)',opacity:.95},{offset:.64,transform:'translate('+(x*.68)+'px,'+(y*.70-14)+'px) rotate(-5deg) scale(1.05)',opacity:1},{transform:'translate('+x+'px,'+y+'px) rotate(0) scale(1)',opacity:1}],{duration,easing:'cubic-bezier(.15,.80,.2,1)',fill:'forwards'});
 if(!hidden)inner.animate([{transform:'rotateY(180deg)'},{offset:.44,transform:'rotateY(180deg)'},{transform:'rotateY(0deg)'}],{duration,easing:'ease-in-out',fill:'forwards'});
 else inner.style.transform='rotateY(180deg)';
 try{await movement.finished}catch{}fly.remove();lastFlights.set(targetId,hidden?'back':upcoming.rank+upcoming.suit);
}
async function collectCards(){
 const target=$('discard'),to=target.getBoundingClientRect(),cards=Array.from($('table').querySelectorAll('.playing-card'));if(!cards.length)return;
 const promises=cards.map((card,i)=>{const a=card.getBoundingClientRect(),ghost=card.cloneNode(true);ghost.classList.add('floating-card');ghost.style.cssText='left:'+a.x+'px;top:'+a.y+'px;width:'+a.width+'px;height:'+a.height+'px';document.body.append(ghost);card.style.opacity='0';const x=to.x+to.width/2-a.x-a.width/2,y=to.y+to.height/2-a.y-a.height/2;
 const animation=ghost.animate([{transform:'translate(0,0)'},{transform:'translate('+x+'px,'+y+'px) rotate(-12deg) scale(.54)',opacity:.2}],{duration:reduced()?20:260,delay:reduced()?0:i*30,easing:'cubic-bezier(.25,.65,.3,1)',fill:'both'});return animation.finished.catch(()=>{}).then(()=>ghost.remove())});await Promise.all(promises);
}
function startRound(){
 if(game&&game.phase!=='complete')return;
 const names=['Mia','Leon'],count=game?.phase==='complete'?game.opponents.length:Math.max(0,Math.min(2,Number($('opponentSelect').value)||0));
 if(!Array.isArray(data.aiBankrolls))data.aiBankrolls=[data.startStack||1000,data.startStack||1000];
 const shoe=game?.deck?.length>75?game.deck:makeShoe();
 game={deck:shoe,dealer:[],hands:[{cards:[],bet:0,status:'betting',firstAction:true,splitAces:false}],opponents:names.slice(0,count).map((name,i)=>({name,cards:[],status:Number(data.aiBankrolls[i])>0?'waiting':'sitting',bankroll:Number(data.aiBankrolls[i])||0,bet:0})),active:0,phase:'betting',hiddenDealer:false,roundBet:0,started:Date.now(),message:'Lege zuerst deinen Einsatz fest. Danach werden die Karten verteilt.',roundResult:null};
 showGame();render();save();
}
async function dealRound(){
 if(game?.phase==='complete'){if(game.busy||data.bankroll<(Number($('betSelect').value)||data.bet))return;game.busy=true;$('dealBtn').disabled=true;await collectCards();startRound()}
 if(!game||game.phase!=='betting'||game.busy)return;
 const bet=Number($('betSelect').value)||Number(data.bet)||50;
 if(bet<50||bet>500||bet%50){return}
 if(data.bankroll<bet){alert('Dein Guthaben reicht für diesen Einsatz nicht aus.');return}
 data.bet=bet;data.bankroll-=bet;game.roundBet=bet;game.hands[0].bet=bet;game.hands[0].status='playing';
 for(const p of game.opponents){if(p.bankroll>=bet){p.bet=bet;p.bankroll-=bet;p.status='playing'}else{p.bet=0;p.status='sitting'}}
 game.phase='dealing';game.hiddenDealer=true;game.resumeStack=data.bankroll+bet;game.message='Der Dealer mischt und verteilt die Karten …';
 syncAIBankrolls();render();save();
 await tossChips('playerChipStack');
 for(let i=0;i<game.opponents.length;i++)if(game.opponents[i].bet>0)await tossChips('opponentChipStack'+i);
 for(let pass=0;pass<2;pass++){
  await flyCardTo('playerHand');game.hands[0].cards.push(draw());render();await wait(75);
  for(let i=0;i<game.opponents.length;i++){if(!game.opponents[i].bet)continue;await flyCardTo('opponentHand'+i);game.opponents[i].cards.push(draw());render();await wait(75)}
  await flyCardTo('dealerHand',pass===1);game.dealer.push(draw());render();await wait(75);
 }
 game.phase='player';game.message='Alle Karten sind verteilt. Dein Zug!';
 if(natural(game.dealer)){
  game.hiddenDealer=false;settleAIOpponents();
  if(natural(game.hands[0].cards)){data.bankroll+=bet;game.message='Beide haben Blackjack – Push. Dein Einsatz kommt zurück.';finishRound('push')}
  else{game.message='Dealer hat Blackjack. Runde verloren.';finishRound('loss')}
 }else if(natural(game.hands[0].cards)){
  game.hands[0].status='stood';game.hands[0].natural=true;await settleHands()
 }
 save();render();
}
function syncAIBankrolls(){if(!Array.isArray(data.aiBankrolls))data.aiBankrolls=[data.startStack||1000,data.startStack||1000];(game?.opponents||[]).forEach((p,i)=>{data.aiBankrolls[i]=p.bankroll});save()}
function settleAIOpponents(){const dealer=points(game.dealer).total;for(const p of (game.opponents||[])){if(!p.bet||p.status==='sitting')continue;const total=points(p.cards).total;if(p.status==='bust'||total>21)continue;if(natural(game.dealer)){if(natural(p.cards))p.bankroll+=p.bet;}else if(natural(p.cards))p.bankroll+=p.bet*2.5;else if(dealer>21||total>dealer)p.bankroll+=p.bet*2;else if(total===dealer)p.bankroll+=p.bet;}}
function finishRound(result){
 game.phase='complete';game.roundResult=result;data.stats.rounds++;
 if(result==='win')data.stats.wins++;else if(result==='loss')data.stats.losses++;else data.stats.pushes++;
 data.history.unshift({date:new Date().toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}),result,bet:game.hands.reduce((n,h)=>n+h.bet,0),dealer:points(game.dealer).total,player:game.hands.map(h=>points(h.cards).total).join(' / ')});
 data.history=data.history.slice(0,40);syncAIBankrolls();save();
}
async function settleHands(){
 if(game.busy)return;game.busy=true;game.phase='settling';
 // The computer seats play automatically before the dealer reveals the hole card.
 for(const player of (game.opponents||[])){
  if(!player.bet||player.status==='sitting')continue;
  player.status='playing';game.message=player.name+' ist am Zug …';render();await wait(420);
  while(points(player.cards).total<17){
   game.message=player.name+' zieht eine Karte.';render();await flyCardTo('opponentHand'+game.opponents.indexOf(player));player.cards.push(draw());render();await wait(420);
  }
  player.status=points(player.cards).total>21?'bust':'stood';
  game.message=player.name+(player.status==='bust'?' ist überkauft.':' bleibt stehen.')+' Jetzt ist der Dealer dran.';render();await wait(350);
 }
 if(game.hands.some(h=>h.status!=='bust'&&h.status!=='surrendered')||game.opponents.some(p=>p.bet&&points(p.cards).total<=21)){
  game.hiddenDealer=false;game.message='Der Dealer deckt seine zweite Karte auf …';render();await wait(500);
  while(points(game.dealer).total<17){await flyCardTo('dealerHand');game.dealer.push(draw());render();await wait(420)}
 }
 game.hiddenDealer=false;game.busy=false;settleAIOpponents();const dealer=points(game.dealer).total;let wins=0,losses=0,pushes=0;
 for(const h of game.hands){
  if(h.natural){data.bankroll+=h.bet*2.5;data.stats.blackjacks++;wins++;continue}if(h.status==='surrendered'){data.bankroll+=h.bet/2;losses++;continue}
  const p=points(h.cards).total;
  if(h.status==='bust'||p>21){losses++;continue}
  if(dealer>21||p>dealer){data.bankroll+=h.bet*2;wins++}
  else if(p===dealer){data.bankroll+=h.bet;pushes++}
  else losses++;
 }
 const result=wins>losses?'win':losses>wins?'loss':'push';
 game.message=game.hands.some(h=>h.natural)?'Blackjack! 3:2 · '+fmt(game.roundBet*2.5):(dealer>21?'Dealer überkauft – ':'')+(wins?'Gewonnen: '+wins+' Hand'+(wins>1?'s':'')+'. ': '')+(losses?'Verloren: '+losses+' Hand'+(losses>1?'s':'')+'. ':'')+(pushes?'Push: '+pushes+' Hand'+(pushes>1?'s':'')+'. ':'');
 if(!wins&&!losses&&!pushes)game.message='Runde beendet.';
 finishRound(result);render();
}
function advanceHand(){
 if(game.active<game.hands.length-1){game.active++;game.message='Deine nächste Hand ist dran.';return}
 settleHands();
}
async function hit(){
 const h=active();if(game.phase!=='player'||game.busy||!h||h.status!=='playing')return;
 game.busy=true;render();await flyCardTo('playerHand');h.cards.push(draw());h.firstAction=false;game.busy=false;const p=points(h.cards);
 if(p.total>21){h.status='bust';game.message='Überkauft – diese Hand ist verloren.';advanceHand()}
 else if(p.total===21){h.status='stood';game.message='21 Punkte – Hand bleibt stehen.';advanceHand()}
 else game.message='Du hast '+p.total+' Punkte.';
 save();render();
}
function stand(){const h=active();if(game.phase!=='player'||game.busy||!h||h.status!=='playing')return;h.status='stood';game.message='Du hältst bei '+points(h.cards).total+' Punkten.';advanceHand();save();render()}
async function doubleDown(){const h=active();if(game.phase!=='player'||game.busy||!h||!h.firstAction||h.cards.length!==2||data.bankroll<h.bet)return;game.busy=true;data.bankroll-=h.bet;h.bet*=2;render();await tossChips('playerChipStack');await flyCardTo('playerHand');h.cards.push(draw());h.firstAction=false;const p=points(h.cards);h.status=p.total>21?'bust':'stood';game.busy=false;game.message=p.total>21?'Beim Verdoppeln überkauft.':'Einsatz verdoppelt – eine Karte gezogen.';advanceHand();save();render()}
function canSplit(h){return !game.busy&&game.phase==='player'&&h&&h.firstAction&&h.cards.length===2&&value(h.cards[0].rank)===value(h.cards[1].rank)&&data.bankroll>=h.bet&&game.hands.length===1}
function splitHand(){const h=active();if(!canSplit(h))return;data.bankroll-=h.bet;const a=h.cards[0],b=h.cards[1],aces=a.rank==='A';h.cards=[a,draw()];h.firstAction=!aces;h.splitAces=aces;const second={cards:[b,draw()],bet:h.bet,status:'playing',firstAction:!aces,splitAces:aces};game.hands.push(second);if(aces){h.status='stood';second.status='stood';game.message='Ass-Paar geteilt – jede Hand erhält genau eine Karte.';settleHands()}else game.message='Karten geteilt. Spiele die erste Hand.';save();render()}
function surrender(){const h=active();if(game.busy||game.phase!=='player'||!h||!h.firstAction||h.cards.length!==2||game.hands.length!==1)return;h.status='surrendered';game.message='Aufgegeben – die Hälfte des Einsatzes wird zurückgegeben.';advanceHand();save();render()}
function newRound(){if(!game||game.phase!=='complete')return;game=null;save();startRound()}
function startNewGame(){if(game&&!confirm('Neue Partie beginnen? Der aktuelle Spielstand wird ersetzt.'))return;data.startStack=Number($('stackSelect').value)||1000;data.bankroll=data.startStack;data.aiBankrolls=[data.startStack,data.startStack];game=null;save();startRound()}
const pipPatterns={
 '2':[[50,9],[50,91]],'3':[[50,9],[50,50],[50,91]],'4':[[18,9],[82,9],[18,91],[82,91]],
 '5':[[18,9],[82,9],[50,50],[18,91],[82,91]],'6':[[18,9],[82,9],[18,50],[82,50],[18,91],[82,91]],
 '7':[[18,9],[82,9],[50,29],[18,50],[82,50],[18,91],[82,91]],
 '8':[[18,9],[82,9],[50,29],[18,50],[82,50],[50,71],[18,91],[82,91]],
 '9':[[18,9],[82,9],[18,36],[82,36],[50,50],[18,64],[82,64],[18,91],[82,91]],
 '10':[[18,9],[82,9],[50,22],[18,36],[82,36],[18,64],[82,64],[50,78],[18,91],[82,91]]
};
function faceArt(rank,suit){
 const crown=rank==='J'?'M15 22 17 10 23 19 29 10 31 22Z':'M8 22 8 9 19 16 24 6 29 16 40 9 40 22Z';
 return '<svg viewBox="0 0 48 70" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="coat'+rank+'"><stop stop-color="#213d39"/><stop offset="1" stop-color="#846c40"/></linearGradient></defs><rect x="1" y="1" width="46" height="68" rx="1" fill="#e7d4a9"/><path d="M3 3h42v64H3Z" fill="none" stroke="#ad8c4c"/><g transform="translate(0 1)"><path d="'+crown+'" fill="#b08b32" stroke="#704e2d" stroke-width="1"/><circle cx="24" cy="27" r="9" fill="#eec491" stroke="#876041"/><path d="M4 62 8 43 18 37 24 47 30 37 41 43 44 62Z" fill="#263741" stroke="#9e7439"/><path d="M17 38 24 47 31 38 29 53 24 59 19 53Z" fill="#9d343a" stroke="#d4ae62"/><path d="M8 44 16 49 14 62M40 44 32 49 34 62" fill="none" stroke="#ddb866" stroke-width="2"/><path d="M20 27h2m4 0h2m-7 5h6" stroke="#633b32"/><text x="24" y="56" text-anchor="middle" fill="#f3d9a0" font-size="12">'+suit+'</text></g></svg>'
}
function cardHTML(c,hidden=false){
 if(hidden)return '<div class="playing-card back" aria-label="Verdeckte Karte">♠</div>';
 const r=c.rank,s=c.suit,red=s==='♥'||s==='♦';
 const corner='<span>'+r+'</span><b>'+s+'</b>';
 const art=r==='A'?'<div class="pips single">'+s+'</div>':pipPatterns[r]?'<div class="pips">'+pipPatterns[r].map(([x,y])=>'<span class="pip '+(y>58?'flip':'')+'" style="left:'+x+'%;top:'+y+'%">'+s+'</span>').join('')+'</div>':'<div class="court">'+faceArt(r,s)+'</div>';
 return '<div class="playing-card '+(red?'red':'')+'" aria-label="'+r+' '+s+'"><span class="corner">'+corner+'</span>'+art+'<span class="corner bottom">'+corner+'</span></div>'
}
function renderHand(node,cards,hideSecond=false){
 cards.forEach((c,i)=>{
  const hidden=hideSecond&&i===1,key=hidden?'back':c.rank+c.suit,old=node.children[i];
  if(old?.dataset.key===key)return;
  const temp=document.createElement('template');temp.innerHTML=cardHTML(c,hidden);
  const el=temp.content.firstElementChild;el.dataset.key=key;
  if(old){if(old.classList.contains('back')&&!hidden&&!reduced()){const anim=old.animate([{transform:'rotateY(0)'},{transform:'rotateY(90deg)'}],{duration:145,easing:'ease-in',fill:'forwards'});anim.finished.then(()=>{if(old.isConnected&&old.dataset.key==='back'){old.replaceWith(el);el.animate([{transform:'rotateY(90deg)'},{transform:'rotateY(0deg)'}],{duration:145,easing:'ease-out'})}},()=>{})}else old.replaceWith(el)}
  else {node.appendChild(el);if(lastFlights.get(node.id)===key)lastFlights.delete(node.id);else el.animate([{transform:'translateY(-4px) scale(.98)',opacity:.7},{transform:'translateY(0) scale(1)',opacity:1}],{duration:150,easing:'ease-out'})}
 });
 while(node.children.length>cards.length)node.lastElementChild.remove();
}
function render(){
 if(!game)return;
 $('table').dataset.phase=game.phase;$('table').dataset.opponents=String(game.opponents?.length||0);const outcome=$('roundOutcome');outcome.classList.toggle('hidden',game.phase!=='complete');if(game.phase==='complete'){outcome.className='round-outcome '+(game.roundResult||'push');const diff=Number.isFinite(game.resumeStack)?data.bankroll-game.resumeStack:null;outcome.textContent=diff===null?({win:'GEWONNEN',loss:'VERLOREN',push:'GLEICHSTAND'}[game.roundResult]||'RUNDE BEENDET'):(diff>0?'+':'')+fmt(diff)}
 $('roundLabel').textContent=game.phase==='complete'?'Runde abgeschlossen':game.phase==='dealing'?'Karten werden verteilt':game.phase==='settling'?'Tisch wird abgerechnet':game.phase==='betting'?'Einsatz wählen':'Dein Zug';$('message').textContent=game.message;
 renderHand($('dealerHand'),game.dealer,game.hiddenDealer);$('dealerScore').textContent=!game.dealer.length?'':game.hiddenDealer?(game.dealer.length?points([game.dealer[0]]).total+' + ?':'') :points(game.dealer).total+' Punkte';
 (game.opponents||[]).forEach((p,i)=>{if(!Number.isFinite(p.bankroll))p.bankroll=Number(data.aiBankrolls?.[i])||Number(data.startStack)||1000;if(!Number.isFinite(p.bet))p.bet=0});
 const opponents=game.opponents||[],arena=$('opponentsArea');
 if(arena.dataset.count!==String(opponents.length)){arena.dataset.count=String(opponents.length);arena.innerHTML=Array.from({length:2},(_,i)=>opponents[i]?'<div class="opponent-seat"><div class="seat"><span class="seat-dot"></span><strong id="cpuName'+i+'"></strong></div><div class="hand" id="opponentHand'+i+'"></div><div class="score" id="cpuScore'+i+'"></div><div class="seat-bankroll-wrap"><span id="opponentChipStack'+i+'"></span><span class="seat-bankroll" id="cpuWallet'+i+'"></span></div></div>':'<div class="empty-seat" aria-hidden="true"><b>♠</b><span>Platz frei</span></div>').join('')}
 opponents.forEach((p,i)=>{$('cpuName'+i).textContent=p.name+' · '+(p.status==='bust'?'Bust':p.status==='stood'?'Hält':p.status==='sitting'?'Pause':'CPU');renderHand($('opponentHand'+i),p.cards);$('cpuScore'+i).textContent=p.cards.length?points(p.cards).total+' Punkte':'';$('cpuWallet'+i).textContent=fmt(p.bankroll);$('opponentChipStack'+i).innerHTML=chipStackHTML(p.bankroll)});
 const h=active();renderHand($('playerHand'),h?.cards||[]);$('playerScore').textContent=h?.cards.length?points(h.cards).total+' Punkte':'';$('playerBankroll').textContent=fmt(data.bankroll);$('playerChipStack').outerHTML=chipStackHTML(data.bankroll).replace('class="chip-stack"','class="chip-stack" id="playerChipStack"');
 $('handTabs').innerHTML=game.hands.length>1?game.hands.map((x,i)=>'<button class="hand-tab '+(i===game.active?'active':'')+'" data-hand="'+i+'" '+(i!==game.active?'disabled':'')+'>Hand '+(i+1)+' · '+points(x.cards).total+'</button>').join(''):'';
 $('handTabs').querySelectorAll('[data-hand]').forEach(b=>b.addEventListener('click',()=>{if(game.phase==='player'&&game.hands[Number(b.dataset.hand)]?.status==='playing'){game.active=Number(b.dataset.hand);game.message='Hand '+(game.active+1)+' ausgewählt.';save();render()}}));
 $('shoeCount').textContent=game.deck.length+' Karten';renderBetChips(game.hands.reduce((n,x)=>n+x.bet,0));$('activeBet').textContent=fmt(Number($('betSelect').value)||data.bet);$('betPrompt').textContent=game.phase==='betting'?'Dein Einsatz':game.phase==='complete'?'Nächster Einsatz':'Aktueller Einsatz';$('dealBtn').classList.remove('hidden');$('dealText').textContent=game.phase==='complete'?'Nächste':'Geben';$('dealBtn').disabled=!['betting','complete'].includes(game.phase)||data.bankroll<(Number($('betSelect').value)||data.bet);
 const playing=game.phase==='player'&&!game.busy&&h?.status==='playing';$('hitBtn').classList.remove('hidden');$('standBtn').classList.remove('hidden');$('doubleBtn').classList.remove('hidden');$('splitBtn').classList.remove('hidden');$('surrenderBtn').classList.remove('hidden');$('hitBtn').disabled=!playing;$('standBtn').disabled=!playing;$('doubleBtn').disabled=!playing||!h.firstAction||h.cards.length!==2||data.bankroll<h.bet;$('splitBtn').disabled=!canSplit(h);$('surrenderBtn').disabled=!playing||!h.firstAction||h.cards.length!==2||game.hands.length!==1;$('newRoundBtn').classList.add('hidden');$('minusBet').disabled=!['betting','complete'].includes(game.phase)||Number($('betSelect').value)<=50;$('plusBet').disabled=!['betting','complete'].includes(game.phase)||Number($('betSelect').value)>=500;
 $('hint').textContent=game.phase==='betting'?'50 – 500 virtuelle Jetons':game.phase==='complete'?'Bereit für die nächste Runde':game.phase==='player'?'Verdoppeln und Teilen benötigen weitere Jetons.':'Bitte kurz warten …';
 if(!game.busy&&game.phase!=='dealing'&&game.phase!=='settling')save();
}
function showMenu(){renderHeroChips();$('heroCards').innerHTML=game?.hands?.[game.active]?.cards?.length?game.hands[game.active].cards.slice(0,2).map(c=>cardHTML(c)).join(''):cardHTML({rank:'K',suit:'♠'})+cardHTML({rank:'A',suit:'♥'});document.body.classList.remove('game-active');document.body.classList.add('menu-active');$('menu').classList.remove('hidden');$('game').classList.add('hidden')}
function showGame(){document.body.classList.remove('menu-active');document.body.classList.add('game-active');$('menu').classList.add('hidden');$('game').classList.remove('hidden')}
function renderMenu(){$('stackSelect').value=String(data.startStack||1000);$('resumeBtn').disabled=!game;$('resumeBtn').classList.toggle('hidden',!game);$('resumeBtn').textContent='Fortsetzen · '+fmt(data.bankroll);$('startBtn').disabled=(Number($('stackSelect').value)||1000)<(Number($('betSelect').value)||10)}
function modal(title,body){$('modalContent').innerHTML='<h2>'+title+'</h2>'+body;$('modal').classList.remove('hidden')}
function stats(){const s=data.stats;modal('Deine Statistik','<div class="stats-grid"><div class="stat"><b>'+s.rounds+'</b><span>Runden</span></div><div class="stat"><b>'+s.wins+'</b><span>Siege</span></div><div class="stat"><b>'+s.losses+'</b><span>Niederlagen</span></div><div class="stat"><b>'+s.pushes+'</b><span>Pushes</span></div><div class="stat"><b>'+s.blackjacks+'</b><span>Blackjacks</span></div><div class="stat"><b>'+fmt(data.bankroll)+'</b><span>Guthaben</span></div></div>')}
function history(){modal('Spielverlauf',data.history.length?'<div class="history">'+data.history.map(x=>'<div class="history-row"><span>'+x.date+'<br>Dealer '+x.dealer+' · Du '+x.player+'</span><span><b>'+({win:'Sieg',loss:'Niederlage',push:'Push'}[x.result])+'</b><br>'+fmt(x.bet)+'</span></div>').join('')+'</div>':'<p>Noch keine abgeschlossenen Runden.</p>')}
function rules(){modal('Spielregeln','<ul><li>Ziel: näher an 21 Punkte kommen als der Dealer, ohne zu überkaufen.</li><li>Karten 2–10 zählen ihren Wert, Bube/Dame/König 10, Ass 1 oder 11.</li><li>Ein Blackjack mit den ersten zwei Karten zahlt 3:2.</li><li>Der Dealer zieht bis 17 und bleibt bei jeder 17 stehen (auch Soft 17).</li><li>Verdoppeln: Einsatz verdoppeln und genau eine Karte erhalten.</li><li>Teilen: ein gleichwertiges Kartenpaar in zwei Hände aufteilen. In dieser Version einmal pro Runde; geteilte Asse erhalten je eine Karte.</li><li>Aufgeben: nur mit den ersten zwei Karten, die Hälfte des Einsatzes kommt zurück.</li><li>Bei Gleichstand (Push) wird der Einsatz zurückgegeben.</li></ul><p>Es wird ausschließlich mit virtuellen Chips gespielt – ohne Echtgeld und ohne Käufe.</p>')}
$('startBtn').addEventListener('click',startNewGame);$('resumeBtn').addEventListener('click',()=>{if(game){showGame();render();if(game.phase==='settling')settleHands()}});$('statsBtn').addEventListener('click',stats);$('historyBtn').addEventListener('click',history);$('rulesBtn').addEventListener('click',rules);$('gameRules').addEventListener('click',rules);$('closeModal').addEventListener('click',()=>$('modal').classList.add('hidden'));$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').classList.add('hidden')});
$('hitBtn').addEventListener('click',hit);$('standBtn').addEventListener('click',stand);$('doubleBtn').addEventListener('click',doubleDown);$('splitBtn').addEventListener('click',splitHand);$('surrenderBtn').addEventListener('click',surrender);$('newRoundBtn').addEventListener('click',newRound);$('dealBtn').addEventListener('click',dealRound);const BET_STEPS=[50,100,150,200,250,300,350,400,450,500];
function changeBet(direction){
 const current=Number($('betSelect').value)||50;
 let index=BET_STEPS.indexOf(current);
 if(index<0)index=BET_STEPS.reduce((best,n,i)=>Math.abs(n-current)<Math.abs(BET_STEPS[best]-current)?i:best,0);
 const next=BET_STEPS[Math.max(0,Math.min(BET_STEPS.length-1,index+direction))];
 $('betSelect').value=String(next);data.bet=next;save();render();
}
$('minusBet').addEventListener('click',()=>changeBet(-1));
$('plusBet').addEventListener('click',()=>changeBet(1));

$('stackSelect').addEventListener('change',e=>{data.startStack=Number(e.target.value)||1000;save();renderMenu()});
$('betSelect').addEventListener('change',e=>{const v=Number(e.target.value);data.bet=BET_STEPS.includes(v)?v:50;$('betSelect').value=String(data.bet);save();render()});
$('menuBtn').addEventListener('click',()=>{if(game?.busy||game?.phase==='dealing'||game?.phase==='settling')return;if(game?.phase!=='complete'&&!confirm('Möchtest du die laufende Runde verlassen? Dein Spielstand wird gespeichert.'))return;showMenu();renderMenu()});
if(game?.phase==='dealing'){data.bankroll=game.resumeStack??(data.bankroll+game.roundBet);for(const p of game.opponents){p.bankroll+=p.bet||0}data.aiBankrolls=game.opponents.map(p=>p.bankroll);game=null;save()}else if(game){game.busy=false;if(game.phase==='player'&&game.hands[game.active]?.status!=='playing'){if(game.active<game.hands.length-1)game.active++;else game.phase='settling'}save()}$('betSelect').value=String(data.bet);renderMenu();showMenu();
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
for(const t of ['gesturestart','gesturechange','gestureend'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
})();
