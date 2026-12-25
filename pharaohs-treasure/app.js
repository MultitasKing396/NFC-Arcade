(()=>{
'use strict';
const KEY='nfcArcade.pharaohsTreasure.v1';
const $=id=>document.getElementById(id);
const S=[{id:'pharaoh',e:'𓀀',name:'Pharao',pay:[0,0,10,45,522.5]},{id:'book',e:'𓂀',name:'Buch des Ra',pay:[0,0,8,35,380]},{id:'scarab',e:'𓆣',name:'Skarabäus',pay:[0,0,6,25,266]},{id:'ankh',e:'☥',name:'Anch',pay:[0,0,6,20,209]},{id:'eye',e:'𓂀',name:'Auge des Horus',pay:[0,0,4,15,152]},{id:'mask',e:'𓅃',name:'Horusfalke',pay:[0,0,4,12.5,114]},{id:'gold',e:'◆',name:'Gold',pay:[0,0,2,10,85.5]},{id:'papyrus',e:'▤',name:'Papyrus',pay:[0,0,2,7.5,66.5]}];
const SCAT='scatter',WILD='wild';
const SIZES={'3x3':[3,3],'4x3':[4,3],'5x3':[5,3],'5x4':[5,4],'6x4':[6,4]};
const LINES=[
[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
[0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[0,1,1,1,0],
[2,1,1,1,2],[0,1,0,1,0],[2,1,2,1,2],[1,0,1,0,1],[1,2,1,2,1],
[0,0,2,0,0],[2,2,0,2,2],[0,2,0,2,0],[2,0,2,0,2],[1,1,0,1,1],
[1,1,2,1,1],[0,2,1,2,0],[2,0,1,0,2],[0,0,0,1,2],[2,2,2,1,0],
[0,1,2,2,2],[2,1,0,0,0],[1,0,0,1,2],[1,2,2,1,0],[0,1,0,2,1],
[2,1,2,0,1],[1,0,2,0,1],[1,2,0,2,1],[0,2,2,1,0],[2,0,0,1,2],
[0,2,1,0,2],[2,0,1,2,0],[1,0,1,2,1],[1,2,1,0,1],[0,1,1,2,2],
[2,1,1,0,0],[0,0,2,2,2],[2,2,0,0,0],[0,2,2,2,0],[2,0,0,0,2],
[1,0,2,1,0],[1,2,0,1,2],[0,1,2,0,1],[2,1,0,2,1],[1,1,1,2,2]
];
const defaultState={balance:100,startBalance:100,bet:10,size:'5x3',lines:20,skin:'bookofra',speed:'normal',freeSpins:0,freeSymbol:null,spins:0,wins:0,lastWin:0,game:null,auto:false};
let state=load();
let grid=Array.isArray(state.game?.grid)&&state.game.grid.length===3&&state.game.grid.every(r=>Array.isArray(r)&&r.length===5)?state.game.grid:makeGrid();
let spinning=false,stopping=false,highlighted=[],freeSpinActive=false,showPaylines=false,bonusActive=false;
function load(){try{const saved={...defaultState,...JSON.parse(localStorage.getItem(KEY)||'{}')};if(![10,15,20,25].includes(Number(saved.lines)))saved.lines=20;if(!['normal','fast','turbo'].includes(saved.speed))saved.speed='normal';if(!['bookofra','fruit','greek','fantasy'].includes(saved.skin))saved.skin='bookofra';saved.auto=false;saved.size="5x3";if(![10,25,50,75,100,150,200,250].includes(saved.bet))saved.bet=10;return saved}catch{return {...defaultState}}}
function save(){state.game={grid};try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
// One stored unit is one virtual euro. Formatting is display-only.
const euros = new Intl.NumberFormat('de-DE', {style:'currency', currency:'EUR', minimumFractionDigits:2, maximumFractionDigits:2});
function fmt(n){return euros.format(n).replace(/\s+€$/, '\u00a0€')}
function affordableBet(balance){return [250,200,150,100,75,50,25,10].find(v=>v<=balance)||10}
function recommend(size){return ({'3x3':10,'4x3':15,'5x3':20,'5x4':30,'6x4':40})[size]||20}
function adjustPayout(){return 1}
function randomSymbol(){const r=Math.random();if(r<.04)return SCAT;if(r<.105)return WILD;return S[Math.floor(Math.random()*S.length)].id}
function makeGrid(){const [cols,rows]=SIZES[state.size]||SIZES['5x3'];return Array.from({length:rows},()=>Array.from({length:cols},randomSymbol))}
function symbol(id){
 if(state.skin==='bookofra'){
  const images={
   pharaoh:['01_pharao.jpg','Pharao · Herrscher Ägyptens'],
   book:['02_koenigin.jpg','Königin Nofretete'],
   scarab:['03_anubis.jpg','Anubis · Wächter der Toten'],
   ankh:['04_horus.jpg','Horus · Gott des Himmels'],
   eye:['05_isis.jpg','Isis · Göttin der Magie'],
   mask:['06_skarabaeus.jpg','Heiliger Skarabäus'],
   gold:['07_auge_des_horus.jpg','Auge des Horus'],
   papyrus:['08_ankh.jpg','Ankh · Zeichen des Lebens'],
   scatter:['09_sonnenfalke.jpg','Sonnenfalke · Scatter'],
   wild:['10_fluegelkaefer.jpg','Geflügelter Käfer · Wildsymbol']
  };
  const item=images[id];
  if(item){
   const [file,name]=item;
   const e='<img class="fantasy-photo" src="./'+file+'" alt="'+name+'" draggable="false">';
   return {e,name,pay:(S.find(x=>x.id===id)||S[0]).pay};
  }
 }

 if(state.skin==='greek'){
  const images={
   pharaoh:['01_zeus.jpg','Zeus · König des Olymp'],
   book:['02_hera.jpg','Hera · Königin des Olymp'],
   scarab:['03_poseidon.jpg','Poseidon · Gebieter der Meere'],
   ankh:['04_athena.jpg','Athena · Göttin der Weisheit'],
   eye:['05_ares.jpg','Ares · Gott des Krieges'],
   mask:['06_aphrodite.jpg','Aphrodite · Göttin der Liebe'],
   gold:['07_hades_cerberus.jpg','Hades · Herrscher der Unterwelt'],
   papyrus:['08_pegasus.jpg','Pegasus · Göttliches Flügelpferd'],
   scatter:['09_olymp.jpg','Olymp · Sitz der Götter'],
   wild:['10_omega_wild.jpg','Omega · Göttliches Wildsymbol']
  };
  const item=images[id];
  if(item){
   const [file,name]=item;
   const e='<img class="fantasy-photo" src="./'+file+'" alt="'+name+'" draggable="false">';
   return {e,name,pay:(S.find(x=>x.id===id)||S[0]).pay};
  }
 }

 if(state.skin==='pokemon'){
  const energy={
   pharaoh:{name:'Feuer-Energie',a:'#ffdc55',b:'#b92d1e',mark:'<path d="M50 10C52 26 70 34 68 55C67 74 57 87 43 87C25 87 17 72 22 54C26 40 38 34 39 19C47 27 49 37 47 45C57 37 55 22 50 10Z" fill="#fff4c4" stroke="#7d241b" stroke-width="4"/><path d="M49 42C51 53 60 58 57 70C55 78 49 81 43 78C36 74 37 65 42 57C45 52 47 48 49 42Z" fill="#ff9d35"/><path d="M19 72Q7 48 23 28M81 72Q93 48 77 28" fill="none" stroke="#ffdf76" stroke-width="3"/>'},
   book:{name:'Wasser-Energie',a:'#b9f5ff',b:'#0877c8',mark:'<path d="M50 9C43 25 22 44 22 63A28 28 0 0 0 78 63C78 44 57 25 50 9Z" fill="#eaffff" stroke="#064d83" stroke-width="4"/><path d="M34 61Q37 78 54 78Q67 76 70 63" fill="none" stroke="#56dfff" stroke-width="5" stroke-linecap="round"/><path d="M50 20Q42 36 39 47M58 37Q65 48 64 56" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/><circle cx="50" cy="61" r="5" fill="#fff"/>'},
   scarab:{name:'Pflanzen-Energie',a:'#d7ff8b',b:'#279447',mark:'<path d="M50 85C19 72 14 42 24 18C47 20 68 30 76 51C82 72 65 84 50 85Z" fill="#dfffad" stroke="#155c32" stroke-width="4"/><path d="M25 24Q49 47 69 75M47 48L45 25M51 53L73 42" fill="none" stroke="#328c49" stroke-width="4" stroke-linecap="round"/><path d="M28 34Q37 31 42 39M58 62Q66 60 68 68" fill="none" stroke="#f8ffe1" stroke-width="3"/><circle cx="50" cy="51" r="6" fill="#8bd66d" stroke="#fff" stroke-width="2"/>'},
   ankh:{name:'Elektro-Energie',a:'#fff49a',b:'#d8a900',mark:'<path d="M57 7L25 53H45L37 91L77 39H55Z" fill="#fffde1" stroke="#8c6900" stroke-width="4" stroke-linejoin="round"/><path d="M56 19L43 48H57L49 73" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M17 24L24 31M81 68L88 75" stroke="#fff3a6" stroke-width="4" stroke-linecap="round"/>'},
   eye:{name:'Psycho-Energie',a:'#efc4ff',b:'#7a36b7',mark:'<path d="M9 50Q29 15 50 18Q71 15 91 50Q71 85 50 82Q29 85 9 50Z" fill="#fff0ff" stroke="#57217f" stroke-width="4"/><path d="M20 50Q35 28 50 29Q65 28 80 50Q65 72 50 71Q35 72 20 50Z" fill="#d99cff" stroke="#8b45b7" stroke-width="3"/><circle cx="50" cy="50" r="18" fill="#8e4bc4" stroke="#57217f" stroke-width="4"/><circle cx="50" cy="50" r="9" fill="#fff"/><circle cx="53" cy="46" r="4" fill="#f3d9ff"/><path d="M50 26V15M50 85V74" stroke="#fff" stroke-width="3"/>'},
   mask:{name:'Drachen-Energie',a:'#d5f6ff',b:'#3474a8',mark:'<path d="M13 70L23 29 42 41 50 9 61 41 80 29 87 70 68 88 50 77 32 88Z" fill="#e9fbff" stroke="#173f68" stroke-width="4" stroke-linejoin="round"/><path d="M25 34L10 15 37 28M75 34L90 15 63 28" fill="#80cce8" stroke="#173f68" stroke-width="3"/><path d="M36 58L50 71 64 58M41 54L46 57M59 57L64 54" fill="none" stroke="#397eae" stroke-width="4"/><path d="M50 18V38" stroke="#fff" stroke-width="3"/>'},
   gold:{name:'Gesteins-Energie',a:'#f4d5a0',b:'#91613a',mark:'<path d="M13 70L28 34 43 42 57 13 87 68 72 87H27Z" fill="#fff0d2" stroke="#694126" stroke-width="4" stroke-linejoin="round"/><path d="M28 68L43 42 55 68M57 13L62 67M43 42L50 28 57 43" fill="none" stroke="#bd9160" stroke-width="4"/><path d="M18 72L30 78M72 78L84 71" stroke="#fff" stroke-width="3"/>'},
   papyrus:{name:'Feen-Energie',a:'#ffd7f1',b:'#cf67b1',mark:'<path d="M50 7L62 34 91 37 69 56 77 87 50 69 23 87 31 56 9 37 38 34Z" fill="#fff8ff" stroke="#8e397d" stroke-width="4" stroke-linejoin="round"/><path d="M50 19L56 42 78 44 61 57 66 78 50 65 34 78 39 57 22 44 44 42Z" fill="#f6a8dc" stroke="#b94b9a" stroke-width="2"/><circle cx="50" cy="51" r="8" fill="#fff"/><path d="M50 2V13M95 50H83M17 50H5" stroke="#fff" stroke-width="3"/>'},
   scatter:{name:'Pokéball',a:'#ffb2a7',b:'#d52d36',mark:'<circle cx="50" cy="50" r="33" fill="#fff" stroke="#6b2026" stroke-width="5"/><path d="M17 50A33 33 0 0 1 83 50Z" fill="#e94143"/><path d="M18 50H82" stroke="#6b2026" stroke-width="7"/><circle cx="50" cy="50" r="12" fill="#fff" stroke="#6b2026" stroke-width="5"/><circle cx="50" cy="50" r="5" fill="#d8eaf2"/><path d="M28 29Q40 18 54 19" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'},
   wild:{name:'Regenbogen-Wildsymbol',a:'#fff0a8',b:'#8e55cf',mark:'<path d="M50 7L62 34 91 35 69 55 78 86 50 69 22 86 31 55 9 35 38 34Z" fill="#fff" stroke="#6b398e" stroke-width="4" stroke-linejoin="round"/><path d="M50 19L57 43 80 44 62 58 68 78 50 65 32 78 38 58 20 44 43 43Z" fill="#8de5ff" stroke="#5d43a1" stroke-width="2"/><circle cx="50" cy="51" r="9" fill="#ffe16b" stroke="#fff" stroke-width="2"/><path d="M20 22L30 30M80 22L70 30M20 80L30 72M80 80L70 72" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'}
  };
  const x=energy[id]||energy.pharaoh;
  const e='<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="energyOrb-'+id+'" cx="30%" cy="22%"><stop stop-color="'+x.a+'"/><stop offset="1" stop-color="'+x.b+'"/></radialGradient><linearGradient id="energyRim-'+id+'" x2="0.8" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#d8dce2"/><stop offset="1" stop-color="#65717e"/></linearGradient></defs><circle cx="50" cy="51" r="45" fill="#16212a" opacity=".55"/><circle cx="50" cy="48" r="43" fill="url(#energyRim-'+id+')" stroke="#fff" stroke-width="2"/><circle cx="50" cy="48" r="37" fill="url(#energyOrb-'+id+')" stroke="#273746" stroke-width="2.5"/><circle cx="50" cy="48" r="31" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/><path d="M24 23Q44 10 66 20" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>'+x.mark+'</svg>';
  return {e,name:x.name,pay:(S.find(x=>x.id===id)||S[0]).pay};
 }
 if(state.skin==='fantasy'){
  const images={
   pharaoh:['01_elfenkoenigin.jpg','Elfenkönigin'],
   book:['02_ork_kriegshaeuptling.jpg','Ork-Kriegshäuptling'],
   scarab:['03_drachenritter.jpg','Drachenritter'],
   ankh:['04_erzmagier.jpg','Erzmagier'],
   eye:['05_lichtpriesterin.jpg','Lichtpriesterin'],
   mask:['06_drache.jpg','Uralter Drache'],
   gold:['07_drachenburg.jpg','Drachenburg'],
   papyrus:['08_phoenix_elixier.jpg','Phönix-Elixier'],
   scatter:['10_scatter_tempel.jpg','Fantasy-Tempel · Scatter'],
   wild:['09_wild_phoenix.jpg','Phönix · Wildsymbol']
  };
  const [file,name]=images[id]||images.pharaoh;
  const e='<img class="fantasy-photo" src="./'+file+'" alt="'+name+'" draggable="false">';
  return {e,name,pay:(S.find(x=>x.id===id)||S[0]).pay};
 }
 if(state.skin==='greek'||state.skin==='fantasy'){
  const greek=state.skin==='greek';
  const designs=greek?{
   pharaoh:['Zeus · König des Olymp','<defs><linearGradient id="zeusArmor" x2="0" y2="1"><stop stop-color="#fff0b0"/><stop offset=".42" stop-color="#c99b50"/><stop offset="1" stop-color="#60401f"/></linearGradient><linearGradient id="zeusCloth" x2="0" y2="1"><stop stop-color="#f8f2dc"/><stop offset="1" stop-color="#8d9ba4"/></linearGradient></defs><path d="M12 94Q16 72 34 65L50 61 66 65Q84 72 88 94Z" fill="url(#zeusCloth)" stroke="#6b593f" stroke-width="3"/><path d="M24 89L34 68 50 78 66 68 76 89" fill="none" stroke="#d4ae68" stroke-width="5"/><path d="M29 58Q20 42 27 23Q34 7 50 9Q68 7 74 25Q80 44 68 60L59 69H41Z" fill="#d9b48d" stroke="#674a37" stroke-width="3"/><path d="M31 38Q30 18 50 15Q70 18 69 38L62 31 56 34 50 27 44 34 38 31Z" fill="#e7e2d1" stroke="#9d835d" stroke-width="2"/><path d="M33 46L45 43M55 43L67 46M43 57Q50 62 57 57" fill="none" stroke="#58402f" stroke-width="3" stroke-linecap="round"/><path d="M24 30Q17 16 31 12L37 22M76 30Q83 16 69 12L63 22" fill="none" stroke="#f4d88b" stroke-width="5"/><path d="M78 5L59 38H72L48 88" fill="none" stroke="#fff9d2" stroke-width="9" stroke-linejoin="round"/><path d="M78 5L59 38H72L48 88" fill="none" stroke="#d5a33e" stroke-width="3" stroke-linejoin="round"/><path d="M10 43L20 39M82 55L94 51M12 63L23 61" stroke="#f8dc83" stroke-width="3" stroke-linecap="round"/><circle cx="78" cy="5" r="5" fill="#fff"/>' ],
   book:['Poseidon · Gebieter der Meere','<defs><linearGradient id="poseidonSea" x2="0" y2="1"><stop stop-color="#a8f4f1"/><stop offset=".45" stop-color="#167f9c"/><stop offset="1" stop-color="#123c62"/></linearGradient><linearGradient id="poseidonHair" x2="0" y2="1"><stop stop-color="#f4eee0"/><stop offset="1" stop-color="#7f9da3"/></linearGradient></defs><path d="M8 92Q19 70 31 82T55 82T79 82T100 85V100H0Z" fill="url(#poseidonSea)"/><path d="M10 90Q22 78 34 90T58 90T82 90T106 90" fill="none" stroke="#c6fffa" stroke-width="3"/><path d="M19 93Q29 73 43 70L50 66 57 70Q74 73 81 93Z" fill="#164c70" stroke="#b8d7ce" stroke-width="3"/><path d="M29 57Q20 40 29 22Q38 7 52 12Q72 9 75 31L68 59 58 68H41Z" fill="#c99c78" stroke="#5d4538" stroke-width="3"/><path d="M27 33Q17 10 39 10Q50 0 62 10Q83 12 73 37L67 30 61 21 55 31 48 19 40 31 34 25Z" fill="url(#poseidonHair)" stroke="#6e898d" stroke-width="3"/><path d="M31 39Q19 39 22 57Q26 68 40 69M68 39Q81 39 78 57Q74 68 60 69" fill="none" stroke="#e9e2d1" stroke-width="7" stroke-linecap="round"/><path d="M36 44L46 42M56 42L66 44M44 56Q51 60 58 56" fill="none" stroke="#4b3932" stroke-width="3" stroke-linecap="round"/><path d="M82 7V80M82 8Q66 -1 64 16Q67 27 82 27M82 8Q98 -1 100 16Q97 27 82 27" fill="none" stroke="#e8d39a" stroke-width="5" stroke-linecap="round"/><path d="M82 27L82 81" stroke="#8d642e" stroke-width="2"/><path d="M5 72Q19 55 31 72T57 72T83 72T109 72" fill="none" stroke="#55dce4" stroke-width="4"/><path d="M11 79Q25 64 39 79T67 79T95 79" fill="none" stroke="#d0fffa" stroke-width="2"/>' ],
   scarab:['Hades · König der Unterwelt','<defs><linearGradient id="hadesCloak" x2="0" y2="1"><stop stop-color="#61536e"/><stop offset="1" stop-color="#171625"/></linearGradient><linearGradient id="hadesCrown" x2="0" y2="1"><stop stop-color="#e4d1a0"/><stop offset="1" stop-color="#65506c"/></linearGradient></defs><path d="M7 95Q13 68 33 63L50 58 67 63Q87 68 93 95Z" fill="url(#hadesCloak)" stroke="#c4a56b" stroke-width="3"/><path d="M24 91L37 67 50 81 63 67 76 91" fill="none" stroke="#a78bba" stroke-width="3"/><path d="M29 58Q20 39 29 22L50 9 71 22Q80 39 71 58L60 69H40Z" fill="#b88d72" stroke="#382c37" stroke-width="3"/><path d="M24 30L17 9 37 19 50 3 63 19 83 9 76 34 65 29 50 23 35 29Z" fill="url(#hadesCrown)" stroke="#332638" stroke-width="4"/><path d="M35 42L46 38 49 47 39 49ZM65 42L54 38 51 47 61 49Z" fill="#a5f8ee" stroke="#211b2b" stroke-width="2"/><path d="M50 38V61M42 59Q50 65 58 59" fill="none" stroke="#49323b" stroke-width="3"/><path d="M17 76L9 88M83 76L91 88" stroke="#d3b36e" stroke-width="4"/><path d="M14 21Q4 35 14 48M86 21Q96 35 86 48" fill="none" stroke="#9a72bd" stroke-width="3" opacity=".8"/><path d="M10 58Q20 49 30 58M70 58Q80 49 90 58" fill="none" stroke="#7ee9e2" stroke-width="2"/><circle cx="50" cy="12" r="4" fill="#fff0b0"/>' ],
   ankh:['Athena · Göttin der Weisheit','<defs><linearGradient id="athenaHelmet" x2="0" y2="1"><stop stop-color="#fff0b4"/><stop offset=".45" stop-color="#c6a45e"/><stop offset="1" stop-color="#66502f"/></linearGradient></defs><path d="M12 94Q18 71 36 66L50 62 64 66Q82 71 88 94Z" fill="#b9a16d" stroke="#5b492d" stroke-width="3"/><path d="M28 88L40 68 50 77 60 68 72 88" fill="none" stroke="#f0dfb0" stroke-width="4"/><path d="M30 59L25 33 50 11 75 33 70 59 60 69H40Z" fill="#d6b18a" stroke="#6d5038" stroke-width="3"/><path d="M21 39L20 13 40 25 50 3 60 25 80 13 79 42 66 34 50 29 34 34Z" fill="url(#athenaHelmet)" stroke="#765126" stroke-width="4"/><path d="M50 5V29M38 31L50 40 62 31" fill="none" stroke="#fff0b8" stroke-width="3"/><path d="M34 45L46 42 50 48 54 42 66 45 61 53 50 57 39 53Z" fill="#eee7d6" stroke="#57452e" stroke-width="2"/><path d="M39 47L46 47M54 47L61 47" stroke="#273344" stroke-width="3"/><path d="M12 21L19 37M88 21L81 37" stroke="#d7b86f" stroke-width="4"/><path d="M77 50L89 68M23 50L11 68" stroke="#b89a5c" stroke-width="3"/><circle cx="50" cy="18" r="4" fill="#fff6d2"/>' ],
   eye:['Pegasus · Flügel des Olymps','<defs><linearGradient id="pegasusWing" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#9daec0"/></linearGradient></defs><path d="M18 88Q27 69 50 65Q73 69 82 88Z" fill="#e8e4d7" stroke="#6d6c70" stroke-width="3"/><path d="M29 57Q21 39 31 23Q42 10 57 17Q73 21 72 42L63 62H42Z" fill="#f3eadb" stroke="#7e6d65" stroke-width="3"/><path d="M33 31Q21 17 10 20Q21 34 25 53Q10 43 5 51Q18 66 39 63M67 31Q79 17 90 20Q79 34 75 53Q90 43 95 51Q82 66 61 63" fill="url(#pegasusWing)" stroke="#9aa5b1" stroke-width="3" stroke-linejoin="round"/><path d="M36 41L46 39M56 39L66 41M44 52Q51 57 58 52" fill="none" stroke="#54463f" stroke-width="3"/><path d="M34 25Q46 9 60 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M28 72Q50 82 72 72" fill="none" stroke="#d5b66e" stroke-width="3"/><path d="M49 15L53 5 59 15" fill="#fff" stroke="#b7c8d6" stroke-width="2"/>' ],
   mask:['Aphrodite · Göttin der Liebe','<defs><linearGradient id="aphroditeHair" x2="0" y2="1"><stop stop-color="#f9e3b1"/><stop offset="1" stop-color="#ad704b"/></linearGradient></defs><path d="M13 94Q20 72 37 67L50 63 63 67Q80 72 87 94Z" fill="#a85d72" stroke="#633849" stroke-width="3"/><path d="M28 58Q19 38 30 20Q39 8 51 12Q70 8 74 31Q79 49 66 62L59 69H40Z" fill="#e7bd9b" stroke="#795544" stroke-width="3"/><path d="M28 38Q20 4 50 7Q81 5 73 42L67 56 62 30 52 20 41 29 35 54Z" fill="url(#aphroditeHair)" stroke="#8c583d" stroke-width="3"/><path d="M27 39Q18 53 30 73M73 39Q82 53 70 73" fill="none" stroke="#d5a15e" stroke-width="7" stroke-linecap="round"/><path d="M36 44L46 42M55 42L65 44M44 56Q51 61 58 56" fill="none" stroke="#765044" stroke-width="2.8" stroke-linecap="round"/><path d="M34 76Q50 66 66 76" fill="none" stroke="#f6d7bd" stroke-width="4"/><path d="M18 19Q28 4 39 12M82 19Q72 4 61 12" fill="none" stroke="#f3d98c" stroke-width="3"/><path d="M50 7L54 14 62 15 56 21 58 29 50 25 42 29 44 21 38 15 46 14Z" fill="#fff1bc" stroke="#b88742" stroke-width="2"/>' ],
   gold:['Herkules · Bezwinger des Löwen','<defs><linearGradient id="herculesSkin" x2="0" y2="1"><stop stop-color="#d7ad85"/><stop offset="1" stop-color="#8e5e43"/></linearGradient><linearGradient id="herculesPelt" x2="0" y2="1"><stop stop-color="#d9ae61"/><stop offset="1" stop-color="#704020"/></linearGradient></defs><path d="M10 95Q15 69 34 64L50 59 66 64Q85 69 90 95Z" fill="#8d5639" stroke="#422b22" stroke-width="3"/><path d="M26 88L36 66 50 77 64 66 74 88" fill="none" stroke="#e2bd73" stroke-width="5"/><path d="M28 57Q18 39 29 22Q39 9 51 12Q69 8 74 31Q78 48 66 61L58 69H40Z" fill="url(#herculesSkin)" stroke="#62412f" stroke-width="3"/><path d="M23 37Q14 15 34 12L29 3 47 12 51 4 58 13Q82 8 78 34L68 27 61 22 50 27 39 22 31 29Z" fill="url(#herculesPelt)" stroke="#56341e" stroke-width="4"/><path d="M29 29L17 24 24 44M71 29L83 24 76 44" fill="none" stroke="#e9c77d" stroke-width="5"/><path d="M35 43L46 40M55 40L66 43M43 55Q50 60 57 55" fill="none" stroke="#493126" stroke-width="3"/><path d="M79 37L88 8 93 11 88 43" fill="none" stroke="#c69a53" stroke-width="5"/><path d="M87 10L93 3 97 14" fill="none" stroke="#e5c27b" stroke-width="4"/><path d="M12 75L7 91M88 75L93 91" stroke="#d3a75d" stroke-width="4"/>' ],
   papyrus:['Olymp · Sitz der Götter','<defs><linearGradient id="olympusStone" x2="0" y2="1"><stop stop-color="#fff3d1"/><stop offset="1" stop-color="#8c9eac"/></linearGradient></defs><path d="M6 91L23 62 34 70 50 34 66 70 77 62 94 91Z" fill="url(#olympusStone)" stroke="#6c7782" stroke-width="3"/><path d="M50 34L59 61 50 56 42 61Z" fill="#fff" opacity=".85"/><path d="M15 88V76H85V88" fill="#d4c49e" stroke="#66583e" stroke-width="3"/><path d="M23 76V59M34 76V54M66 76V54M77 76V59" stroke="#f6e5bd" stroke-width="5"/><path d="M18 53Q50 18 82 53" fill="none" stroke="#f4e4bc" stroke-width="4"/><path d="M50 8V28M42 18L50 8 58 18" fill="none" stroke="#f8d77e" stroke-width="4" stroke-linecap="round"/><path d="M9 35Q20 25 31 35M69 35Q80 25 91 35" fill="none" stroke="#d6f1ff" stroke-width="3"/><circle cx="50" cy="29" r="5" fill="#fff2b0"/>' ]
  }:{
   pharaoh:['Elfenkönigin · Hüterin des Urwalds','<defs><linearGradient id="fantElfCloak" x2="0" y2="1"><stop stop-color="#65c99b"/><stop offset="1" stop-color="#123f3a"/></linearGradient><linearGradient id="fantElfHair" x2="0" y2="1"><stop stop-color="#f6e8b6"/><stop offset="1" stop-color="#9b7549"/></linearGradient></defs><path d="M8 96Q13 70 34 64L50 59 66 64Q87 70 92 96Z" fill="url(#fantElfCloak)" stroke="#173c36" stroke-width="3"/><path d="M26 88L38 66 50 78 62 66 74 88" fill="none" stroke="#d7c27b" stroke-width="4"/><path d="M29 58Q20 38 29 20Q39 7 52 11Q72 8 75 31L67 61 58 69H41Z" fill="#e8bd98" stroke="#674b43" stroke-width="3"/><path d="M34 34L4 13 17 51 35 48M66 34L96 13 83 51 65 48" fill="#e8bd98" stroke="#a77c5e" stroke-width="4" stroke-linejoin="round"/><path d="M28 34Q22 5 50 7Q78 5 72 36L64 29 57 19 50 28 42 19 36 30Z" fill="url(#fantElfHair)" stroke="#8d6946" stroke-width="3"/><path d="M36 44L46 42M55 42L65 44M44 56Q51 60 58 56" fill="none" stroke="#574039" stroke-width="3" stroke-linecap="round"/><path d="M50 64L56 74 50 84 44 74Z" fill="#9cf0ce" stroke="#e4d7a2" stroke-width="2"/>' ],
   book:['Ork-Kriegshäuptling · Bezwinger der Clans','<defs><linearGradient id="orcSkin" x2="0" y2="1"><stop stop-color="#a8bd69"/><stop offset="1" stop-color="#405b37"/></linearGradient><linearGradient id="orcArmor" x2="0" y2="1"><stop stop-color="#96724b"/><stop offset="1" stop-color="#302b2b"/></linearGradient></defs><path d="M8 96Q14 71 33 65L50 60 67 65Q86 71 92 96Z" fill="url(#orcArmor)" stroke="#322a26" stroke-width="4"/><path d="M18 82L36 66 50 78 64 66 82 82" fill="none" stroke="#d4aa60" stroke-width="5"/><path d="M24 57Q15 35 28 18Q41 5 57 11Q79 10 78 36L70 61 60 69H39Z" fill="url(#orcSkin)" stroke="#34472e" stroke-width="4"/><path d="M27 37L9 25 15 57 36 53M73 37L91 25 85 57 64 53" fill="#7e9d53" stroke="#35462d" stroke-width="4"/><path d="M28 36L45 31 49 43 34 47ZM72 36L55 31 51 43 66 47Z" fill="#f3d9a0" stroke="#2d3025" stroke-width="3"/><path d="M33 39L44 39M56 39L67 39" stroke="#24271f" stroke-width="4"/><path d="M43 54L50 47 57 54 54 68H46Z" fill="#e9d6a5" stroke="#72523a" stroke-width="3"/><path d="M31 17L21 5M69 17L79 5" stroke="#d6b36d" stroke-width="5"/>' ],
   scarab:['Drachenritter · Eid des letzten Wächters','<defs><linearGradient id="knightSteel" x2="0" y2="1"><stop stop-color="#f4f4e9"/><stop offset=".4" stop-color="#8397a7"/><stop offset="1" stop-color="#263b50"/></linearGradient><linearGradient id="knightCape" x2="0" y2="1"><stop stop-color="#a7434c"/><stop offset="1" stop-color="#481c35"/></linearGradient></defs><path d="M9 96Q16 69 34 64L50 59 66 64Q84 69 91 96Z" fill="url(#knightCape)" stroke="#371d2b" stroke-width="4"/><path d="M28 89L38 66 50 77 62 66 72 89" fill="url(#knightSteel)" stroke="#34495b" stroke-width="3"/><path d="M26 58L22 28 50 7 78 28 74 58 62 69H38Z" fill="url(#knightSteel)" stroke="#293e53" stroke-width="4"/><path d="M25 31L50 12 75 31 67 42H33Z" fill="#dce4e2" stroke="#62778a" stroke-width="3"/><path d="M34 43H66L61 59 50 67 39 59Z" fill="#24374d" stroke="#e5d6aa" stroke-width="3"/><path d="M39 49L47 49M53 49L61 49" stroke="#ffdf91" stroke-width="4"/><path d="M50 12V2M42 17L35 8M58 17L65 8" stroke="#d9b66d" stroke-width="4"/><path d="M50 36L56 45 50 54 44 45Z" fill="#b9f4e8" stroke="#e9d8a4" stroke-width="2"/>' ],
   ankh:['Erzmagier · Meister der Sternenportale','<defs><linearGradient id="mageRobe" x2="0" y2="1"><stop stop-color="#7662b6"/><stop offset="1" stop-color="#171c4a"/></linearGradient><linearGradient id="mageHat" x2="0" y2="1"><stop stop-color="#b9a2f5"/><stop offset="1" stop-color="#34245f"/></linearGradient></defs><path d="M8 96L20 57 38 48 50 56 62 48 80 57 92 96Z" fill="url(#mageRobe)" stroke="#201b4c" stroke-width="4"/><path d="M25 80L50 58 75 80M50 60V94" fill="none" stroke="#d6b8ff" stroke-width="3"/><path d="M29 55Q22 36 33 23Q50 8 67 23Q78 39 69 58L59 69H41Z" fill="#d8ae91" stroke="#5d4260" stroke-width="3"/><path d="M17 34L50 2 83 34 67 31 50 20 33 31Z" fill="url(#mageHat)" stroke="#c7b5ff" stroke-width="4"/><path d="M36 43L46 41M55 41L65 43M44 55Q50 59 56 55" fill="none" stroke="#43324e" stroke-width="3"/><path d="M50 20L56 34 71 35 60 45 64 60 50 51 36 60 40 45 29 35 44 34Z" fill="#8ef5ee" stroke="#fff1c1" stroke-width="2"/><circle cx="50" cy="40" r="5" fill="#fff"/><path d="M79 12V88" stroke="#d7c27b" stroke-width="5"/><circle cx="79" cy="11" r="8" fill="#8df5ed" stroke="#fff0bd" stroke-width="3"/>' ],
   eye:['Lichtpriesterin · Hüterin des ewigen Lichts','<defs><linearGradient id="clericMantle" x2="0" y2="1"><stop stop-color="#fff5d5"/><stop offset="1" stop-color="#9b9ba8"/></linearGradient><linearGradient id="clericHalo" x2="0" y2="1"><stop stop-color="#fffbd7"/><stop offset="1" stop-color="#d5a74e"/></linearGradient></defs><circle cx="50" cy="37" r="31" fill="none" stroke="url(#clericHalo)" stroke-width="4"/><path d="M9 96Q15 69 34 64L50 59 66 64Q85 69 91 96Z" fill="url(#clericMantle)" stroke="#82745f" stroke-width="3"/><path d="M28 88L39 66 50 78 61 66 72 88" fill="none" stroke="#d5b66d" stroke-width="4"/><path d="M30 58Q22 38 31 21Q40 8 52 11Q70 8 73 31L66 61 58 68H41Z" fill="#e6bd9e" stroke="#80614f" stroke-width="3"/><path d="M29 30Q50 4 72 30L67 38 59 28 50 34 41 28 34 38Z" fill="#eee7d8" stroke="#c3a46a" stroke-width="3"/><path d="M36 44L46 42M55 42L65 44M44 55Q50 60 56 55" fill="none" stroke="#685047" stroke-width="3"/><path d="M50 64V91M38 77H62" stroke="#d4aa5b" stroke-width="4"/><path d="M50 67L57 77 69 78 60 87 63 98 50 91 37 98 40 87 31 78 43 77Z" fill="#fff1b8" stroke="#c08c3d" stroke-width="2"/>' ],
   mask:['Uralter Drache · Flamme der Finsternis','<defs><linearGradient id="dragonScale" x2="0" y2="1"><stop stop-color="#63c7b1"/><stop offset=".5" stop-color="#236b69"/><stop offset="1" stop-color="#142d46"/></linearGradient><linearGradient id="dragonHorn" x2="0" y2="1"><stop stop-color="#f4dda1"/><stop offset="1" stop-color="#91613e"/></linearGradient></defs><path d="M7 96Q12 73 34 66L50 62 66 66Q88 73 93 96Z" fill="#244b52" stroke="#142d3c" stroke-width="4"/><path d="M25 55Q18 32 31 17L44 23 50 7 57 23 70 17Q83 34 75 57L62 70H38Z" fill="url(#dragonScale)" stroke="#163b45" stroke-width="4"/><path d="M30 31L9 14 18 42 37 47M70 31L91 14 82 42 63 47" fill="url(#dragonScale)" stroke="#163b45" stroke-width="4"/><path d="M35 41L47 38 50 47 53 38 65 41 62 60 50 75 38 60Z" fill="#d8c28e" stroke="#2b4a49" stroke-width="3"/><path d="M39 48L47 47M53 47L61 48" stroke="#fff0ae" stroke-width="4"/><path d="M44 62L50 58 56 62" fill="none" stroke="#744238" stroke-width="3"/><path d="M31 22L20 2M69 22L80 2" stroke="url(#dragonHorn)" stroke-width="7" stroke-linecap="round"/><path d="M45 75L50 91 55 75" fill="#ef8c45" stroke="#ffda91" stroke-width="2"/>' ],
   gold:['Drachenburg · Festung der Könige','<defs><linearGradient id="castleStone" x2="0" y2="1"><stop stop-color="#dce4e8"/><stop offset="1" stop-color="#53657f"/></linearGradient><linearGradient id="castleSky" x2="0" y2="1"><stop stop-color="#8797cb"/><stop offset="1" stop-color="#20284f"/></linearGradient></defs><path d="M5 94V42L19 51V27L34 40V18H66V40L81 27V51L95 42V94Z" fill="url(#castleStone)" stroke="#34435d" stroke-width="4"/><path d="M34 94V63Q50 42 66 63V94Z" fill="#252c4d" stroke="#e0c58c" stroke-width="3"/><path d="M13 51V35H25V51M40 36V23H60V36M75 51V35H87V51" fill="url(#castleSky)" stroke="#f0d9a5" stroke-width="2"/><path d="M50 18V4M43 11L50 3 57 11" fill="none" stroke="#e7c77f" stroke-width="4"/><path d="M19 62L19 73M81 62L81 73M43 51L43 59M57 51L57 59" stroke="#fff1c6" stroke-width="3"/><path d="M5 94H95" stroke="#e5c779" stroke-width="4"/>' ],
   papyrus:['Elixier der Phönixe · Trank der Wiedergeburt','<defs><linearGradient id="potionGlass" x2="0" y2="1"><stop stop-color="#fff7d4" stop-opacity=".85"/><stop offset=".4" stop-color="#e4a4ef" stop-opacity=".7"/><stop offset="1" stop-color="#603c9a" stop-opacity=".95"/></linearGradient><linearGradient id="potionGold" x2="0" y2="1"><stop stop-color="#fff0b0"/><stop offset="1" stop-color="#9c642e"/></linearGradient></defs><path d="M39 8H61V24L70 37Q83 54 77 77Q72 92 50 93Q28 92 23 77Q17 54 30 37L39 24Z" fill="url(#potionGlass)" stroke="#f5e4bd" stroke-width="4"/><path d="M39 8H61V24H39Z" fill="url(#potionGold)" stroke="#81532b" stroke-width="3"/><path d="M28 59Q50 49 72 59L77 77Q72 91 50 92Q28 91 23 77Z" fill="#9c54cb" opacity=".7"/><path d="M31 64Q50 55 69 64" fill="none" stroke="#f5baff" stroke-width="4"/><path d="M35 39L43 29M31 53L38 44" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/><path d="M50 39L56 49 68 50 59 58 62 70 50 63 38 70 41 58 32 50 44 49Z" fill="#fff2b0" stroke="#b37bd0" stroke-width="2"/><circle cx="50" cy="57" r="5" fill="#fff"/>' ]
  };
  const [name,mark]=designs[id]||designs.pharaoh;
  const prefix=(greek?'olympus-':'arcana-')+id;
  const e=greek
   ? '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="'+prefix+'-stone" cx="30%" cy="20%"><stop stop-color="#fff5d5"/><stop offset=".48" stop-color="#d9c49b"/><stop offset="1" stop-color="#776044"/></radialGradient><linearGradient id="'+prefix+'-gold" x2="0.8" y2="1"><stop stop-color="#fff4bf"/><stop offset=".35" stop-color="#d6aa59"/><stop offset=".7" stop-color="#93602a"/><stop offset="1" stop-color="#4f321b"/></linearGradient></defs><circle cx="50" cy="52" r="47" fill="#1b1714" opacity=".75"/><circle cx="50" cy="48" r="45" fill="url(#'+prefix+'-gold)" stroke="#fff0bd" stroke-width="2"/><circle cx="50" cy="48" r="39" fill="url(#'+prefix+'-stone)" stroke="#68451f" stroke-width="3"/><circle cx="50" cy="48" r="34" fill="none" stroke="#f9e6b5" stroke-width="1.5" stroke-dasharray="2 3"/><path d="M17 48Q17 15 50 14Q83 15 83 48" fill="none" stroke="#fff7d9" stroke-opacity=".8" stroke-width="2"/><path d="M14 30L19 25M81 25L86 30M14 66L19 71M81 71L86 66" stroke="#fff0b5" stroke-width="3"/><g transform="translate(0 1)" filter="drop-shadow(0 3px 2px #3a2819aa)">'+mark+'</g><path d="M22 82Q50 91 78 82" fill="none" stroke="#fff0bd" stroke-width="2" opacity=".8"/></svg>'
   : '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="'+prefix+'-core" cx="30%" cy="20%"><stop stop-color="#fff4ff"/><stop offset=".35" stop-color="#9b82d4"/><stop offset="1" stop-color="#201b48"/></radialGradient><linearGradient id="'+prefix+'-steel" x2="0.8" y2="1"><stop stop-color="#e7faff"/><stop offset=".3" stop-color="#7c8db6"/><stop offset=".7" stop-color="#34365e"/><stop offset="1" stop-color="#15142d"/></linearGradient></defs><circle cx="50" cy="52" r="47" fill="#080b1b" opacity=".9"/><circle cx="50" cy="48" r="45" fill="url(#'+prefix+'-steel)" stroke="#a9faff" stroke-width="2"/><circle cx="50" cy="48" r="39" fill="url(#'+prefix+'-core)" stroke="#6ef4ed" stroke-width="2"/><circle cx="50" cy="48" r="34" fill="none" stroke="#e3c9ff" stroke-width="1.5" stroke-dasharray="3 4"/><path d="M50 8L56 17 50 22 44 17Z M92 48L83 54 78 48 83 42Z M50 88L44 79 50 74 56 79Z M8 48L17 42 22 48 17 54Z" fill="#a9fbff" stroke="#513f87" stroke-width="1.5"/><g transform="translate(0 1)" filter="drop-shadow(0 0 4px #76f4ff) drop-shadow(0 4px 2px #08091a)">'+mark+'</g><path d="M21 20L31 24M69 72L79 76" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/></svg>';
  return {e,name,pay:(S.find(x=>x.id===id)||S[0]).pay};
 }
 if(state.skin==='fruit'){
  const fruits={pharaoh:'🍒',book:'🍓',scarab:'🍇',ankh:'🍉',eye:'🍊',mask:'🍋',gold:'🍎',papyrus:'🍌',scatter:'🍍',wild:'🥝'};
  const names={pharaoh:'Kirschen',book:'Erdbeeren',scarab:'Trauben',ankh:'Wassermelone',eye:'Orange',mask:'Zitrone',gold:'Apfel',papyrus:'Banane',scatter:'Ananas',wild:'Kiwi'};
  return {e:fruits[id]||'🍒',name:names[id]||'Kirschen'};
 }

 const art={
 pharaoh:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pGold" x2="0.9" y2="1"><stop stop-color="#fff5b9"/><stop offset=".38" stop-color="#e6b94e"/><stop offset=".72" stop-color="#a96b24"/><stop offset="1" stop-color="#633719"/></linearGradient><linearGradient id="pBlue" x2="0" y2="1"><stop stop-color="#65e5e9"/><stop offset=".45" stop-color="#187eaa"/><stop offset="1" stop-color="#12365f"/></linearGradient></defs><path d="M17 89Q20 70 34 66L50 61 66 66Q81 71 84 89Z" fill="url(#pGold)" stroke="#633719" stroke-width="3"/><path d="M25 19Q50 2 75 19L82 57 68 78 50 68 32 78 18 57Z" fill="url(#pBlue)" stroke="#f8d879" stroke-width="4"/><path d="M28 22L43 18 37 64 29 70 22 56Z M72 22L57 18 63 64 71 70 78 56Z" fill="url(#pGold)" stroke="#70451e" stroke-width="2"/><path d="M38 31Q50 24 62 31L61 56Q50 67 39 56Z" fill="url(#pGold)" stroke="#70451e" stroke-width="2"/><path d="M39 39L48 37 45 42 39 42 M52 37L61 39 61 42 55 42" fill="#192d3c"/><path d="M49 42L45 53 53 53Z" fill="#8a481f"/><path d="M39 59Q50 64 61 59L58 70 50 75 42 70Z" fill="url(#pBlue)" stroke="#f8d879" stroke-width="2"/><path d="M30 25L50 14 70 25" fill="none" stroke="#fff1ae" stroke-width="3" opacity=".8"/></svg>`,
 book:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="bCover" x2="1" y2="1"><stop stop-color="#ffcf83"/><stop offset=".35" stop-color="#b83d37"/><stop offset="1" stop-color="#541d32"/></linearGradient><linearGradient id="bPage" x2="0" y2="1"><stop stop-color="#fff7d9"/><stop offset="1" stop-color="#cba96b"/></linearGradient></defs><path d="M13 24Q32 15 50 27Q68 15 87 24V78Q66 69 50 84Q33 69 13 78Z" fill="url(#bCover)" stroke="#f6d27c" stroke-width="4"/><path d="M18 29Q34 22 47 31V76Q31 65 18 71Z M53 31Q67 22 82 29V71Q67 65 53 76Z" fill="url(#bPage)" stroke="#6b3828" stroke-width="2"/><path d="M50 29V81" stroke="#fbe8a8" stroke-width="4"/><path d="M25 39Q35 35 42 40M25 48Q35 44 42 49M58 40Q68 35 76 39M58 49Q68 44 76 48" fill="none" stroke="#9a6337" stroke-width="2.5" stroke-linecap="round"/><circle cx="50" cy="52" r="10" fill="#d9a83f" stroke="#70401d" stroke-width="2"/><path d="M50 43V61M42 52H58M44 46L56 58M56 46L44 58" stroke="#fff0b0" stroke-width="2"/></svg>`,
 scarab:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="sShell" x2="1" y2="1"><stop stop-color="#c8ffb3"/><stop offset=".3" stop-color="#35c98d"/><stop offset=".68" stop-color="#087b72"/><stop offset="1" stop-color="#073b48"/></linearGradient><linearGradient id="sGold" x2="0" y2="1"><stop stop-color="#fff1a4"/><stop offset="1" stop-color="#a86a1d"/></linearGradient></defs><path d="M50 12L58 23 72 22 79 35 89 44 80 55 76 72 62 77 50 91 38 77 24 72 20 55 11 44 21 35 28 22 42 23Z" fill="url(#sGold)" stroke="#754516" stroke-width="3"/><ellipse cx="50" cy="51" rx="27" ry="33" fill="url(#sShell)" stroke="#d7f5a1" stroke-width="3"/><path d="M50 19V83M25 43Q37 34 50 37Q63 34 75 43M23 58Q38 48 50 52Q62 48 77 58" fill="none" stroke="#b6f5c2" stroke-width="3"/><path d="M39 21L50 9 61 21M36 76L27 88M64 76L73 88" fill="none" stroke="#f5d477" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="51" r="8" fill="#f3d16b" stroke="#14554d" stroke-width="3"/></svg>`,
 ankh:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="aGold" x2="1" y2="1"><stop stop-color="#fff8c6"/><stop offset=".35" stop-color="#f2c65a"/><stop offset=".7" stop-color="#b97825"/><stop offset="1" stop-color="#68401c"/></linearGradient></defs><path d="M50 8C32 8 25 20 30 32C34 41 43 44 46 47V88H56V47C60 44 68 41 71 32C76 20 68 8 50 8Z" fill="url(#aGold)" stroke="#70451d" stroke-width="4"/><ellipse cx="50" cy="25" rx="10" ry="12" fill="#1e8e91" stroke="#fff0a7" stroke-width="3"/><path d="M23 48H77L70 61H30Z" fill="url(#aGold)" stroke="#70451d" stroke-width="3"/><path d="M50 48V87" stroke="#fff1ae" stroke-width="3" opacity=".8"/></svg>`,
 eye:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="eBlue" x2="0" y2="1"><stop stop-color="#b8ffff"/><stop offset=".45" stop-color="#36b8d0"/><stop offset="1" stop-color="#12517c"/></linearGradient></defs><path d="M8 50Q28 17 51 21Q73 21 92 50Q70 79 49 79Q27 79 8 50Z" fill="#f6d276" stroke="#70421d" stroke-width="4"/><path d="M17 50Q34 29 51 30Q68 30 83 50Q67 69 50 70Q33 69 17 50Z" fill="url(#eBlue)" stroke="#fff1b1" stroke-width="3"/><circle cx="50" cy="50" r="15" fill="#153c60" stroke="#e9c56a" stroke-width="3"/><circle cx="50" cy="50" r="7" fill="#080f1c"/><circle cx="45" cy="44" r="4" fill="#fff"/><path d="M15 50L4 42 9 57Z" fill="#c18a32"/><path d="M84 50L96 42 91 57Z" fill="#c18a32"/></svg>`,
 mask:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="mGold" x2="1" y2="1"><stop stop-color="#fff0a7"/><stop offset=".45" stop-color="#d5a53f"/><stop offset="1" stop-color="#78431f"/></linearGradient><linearGradient id="mBlue" x2="0" y2="1"><stop stop-color="#75f2e7"/><stop offset="1" stop-color="#174d85"/></linearGradient></defs><path d="M50 8L78 21 75 59Q67 82 50 92Q33 82 25 59L22 21Z" fill="url(#mGold)" stroke="#70451d" stroke-width="4"/><path d="M26 23L50 13 74 23 68 39 50 32 32 39Z" fill="url(#mBlue)" stroke="#f9e3a0" stroke-width="2"/><path d="M29 43L46 46 40 56 28 53ZM71 43L54 46 60 56 72 53Z" fill="#143d58" stroke="#fff0a7" stroke-width="2"/><path d="M50 40L42 65 50 73 58 65Z" fill="#b46b35" stroke="#fff0a7" stroke-width="2"/><path d="M40 78H60" stroke="#fff0a7" stroke-width="4" stroke-linecap="round"/></svg>`,
 gold:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="gCoin" cx=".3" cy=".2"><stop stop-color="#fffbd0"/><stop offset=".35" stop-color="#ffe17a"/><stop offset=".72" stop-color="#d18b21"/><stop offset="1" stop-color="#754012"/></radialGradient></defs><circle cx="50" cy="50" r="39" fill="#70421b" opacity=".55"/><circle cx="50" cy="47" r="38" fill="url(#gCoin)" stroke="#fff0a2" stroke-width="4"/><circle cx="50" cy="47" r="30" fill="none" stroke="#9b5b19" stroke-width="2.5"/><path d="M50 22L56 38 73 39 60 50 64 68 50 58 36 68 40 50 27 39 44 38Z" fill="#fff0a1" stroke="#98601e" stroke-width="2"/><path d="M23 27L30 20M70 73L77 66" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>`,
 papyrus:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="yPaper" x2="1" y2="1"><stop stop-color="#fff5c9"/><stop offset=".55" stop-color="#d9bd7a"/><stop offset="1" stop-color="#987044"/></linearGradient></defs><path d="M22 14Q13 17 18 27V75Q18 84 29 82L78 76V23Q70 15 62 20Q48 12 38 20Q28 13 22 14Z" fill="url(#yPaper)" stroke="#78502b" stroke-width="4"/><path d="M25 27L68 25M25 39L69 36M25 51L65 48M25 63L69 60" stroke="#9b6937" stroke-width="3" stroke-linecap="round"/><path d="M36 22L41 69M57 21L60 66" stroke="#b17b3d" stroke-width="2" opacity=".7"/><path d="M16 17Q9 9 17 7Q27 6 28 16M74 76Q84 84 88 75Q89 65 78 66" fill="none" stroke="#e9cc83" stroke-width="5" stroke-linecap="round"/></svg>`,
 scatter:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="scSun"><stop stop-color="#fffbd4"/><stop offset=".35" stop-color="#ffe16b"/><stop offset=".72" stop-color="#e58a2c"/><stop offset="1" stop-color="#9d3e2d"/></radialGradient></defs><g stroke="#ffe8a0" stroke-width="5" stroke-linecap="round"><path d="M50 5V18M50 82V95M5 50H18M82 50H95M18 18L27 27M73 73L82 82M82 18L73 27M27 73L18 82"/></g><circle cx="50" cy="50" r="32" fill="url(#scSun)" stroke="#fff0a4" stroke-width="4"/><circle cx="50" cy="50" r="23" fill="none" stroke="#a94e27" stroke-width="2"/><path d="M34 42Q50 30 66 42Q60 57 50 67Q40 57 34 42Z" fill="#1c5960" stroke="#fff0a4" stroke-width="2"/><circle cx="50" cy="48" r="6" fill="#ffe99a"/></svg>`,
 wild:`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="wStar" x2="1" y2="1"><stop stop-color="#fffbd1"/><stop offset=".38" stop-color="#ffe06a"/><stop offset=".72" stop-color="#d88a26"/><stop offset="1" stop-color="#74351d"/></linearGradient></defs><path d="M50 5L61 34 92 25 73 51 94 73 62 68 50 97 38 68 6 73 27 51 8 25 39 34Z" fill="url(#wStar)" stroke="#fff2b0" stroke-width="4" stroke-linejoin="round"/><path d="M50 24L56 44 77 42 62 55 68 75 50 63 32 75 38 55 23 42 44 44Z" fill="#fff1a3" opacity=".72"/><circle cx="50" cy="51" r="8" fill="#fff" opacity=".9"/></svg>`
 };
 if(state.skin==='fantasy'&&(id==='scatter'||id==='wild')){
  const file=id==='scatter'?'10_scatter_tempel.jpg':'09_wild_phoenix.jpg';
  const name=id==='scatter'?'Tempel-Scatter':'Phönix-Wildsymbol';
  const e='<img class="fantasy-photo fantasy-special" src="./'+file+'" alt="'+name+'" draggable="false">';
  return {e,name,pay:(S.find(x=>x.id===id)||S[0]).pay};
 }
 const names={pharaoh:'Pharao',book:'Buch des Ra',scarab:'Skarabäus',ankh:'Anch',eye:'Auge des Horus',mask:'Horusfalke',gold:'Gold',papyrus:'Papyrus',scatter:'Scatter',wild:'Wild'};
 return {e:art[id]||art.pharaoh,name:names[id]||'Pharao',pay:(S.find(x=>x.id===id)||S[0]).pay};
}
function lineForSize(line,rows){return line.map(v=>Math.round(v*(rows-1)/2))}
function getLines(){return LINES.slice(0,Number(state.lines)).map(line=>lineForSize(line,SIZES[state.size][1]))}
function getLineCoords(line,cols){return Array.from({length:cols},(_,col)=>{const source=Math.round(col*4/Math.max(1,cols-1));return [line[source],col]})}
function calculate(){
 const [cols,rows]=SIZES[state.size],lines=getLines(),payout=adjustPayout(Number(state.lines));let total=0,wins=[];
 lines.forEach((line,index)=>{
  const cells=getLineCoords(line,cols);let first=null,count=0;
  for(const [r,c] of cells){let id=grid[r][c];if(freeSpinActive&&state.freeSymbol&&grid.some(row=>row[c]===state.freeSymbol))id=state.freeSymbol;if(id===SCAT)break;if(id===WILD){count++;continue}if(!first)first=id;if(id===first)count++;else break}
  if(!first){const firstWild=cells.find(([r,c])=>grid[r][c]===WILD);if(firstWild)first=WILD}
  if(count>=3&&first){const sym=first===WILD?S[0]:(S.find(x=>x.id===first)||S[0]);const multiplier=sym.pay[Math.min(4,count-1)]||0;const amount=Math.max(1,Math.floor((state.bet/Number(state.lines))*multiplier*payout));if(amount){total+=amount;wins.push({line:index+1,cells:cells.slice(0,count),amount})}}
 });
 const scatters=grid.flat().filter(x=>x===SCAT).length;
 return {total,wins,scatters};
}
const themeNames={bookofra:'Ägypten',fruit:'Obstkorb',greek:'Olymp',fantasy:'Fantasy'};
const speedNames={normal:'Normal',fast:'Schnell',turbo:'Turbo'};
let displayExpansion=null,rollingAnimations=[],autoTimer=null;
function cellMarkup(id,r,c,expanded=false,win=false){
 const art=symbol(id),special=id===SCAT?'SCATTER':id===WILD?'WILD':'';
 return '<div class="reel-cell '+(id===WILD?'wild ':id===SCAT?'scatter ':'')+(expanded?'expanded ':'')+(win?'win':'')+'" data-symbol="'+id+'" data-special="'+special+'" data-cell="'+r+'-'+c+'"><span class="sym">'+art.e+'</span></div>';
}
function ornamentSVG(skin,prefix){
 const palettes={bookofra:['#f8e0a1','#b47a3c','#e7c576','#294f61'],greek:['#e8e4d8','#9b9fb0','#d3c7b1','#3d5e85'],fantasy:['#edc3f6','#8059a0','#d0b1df','#503465'],fruit:['#ffe9a4','#b26947','#eac476','#863e51']};
 const [light,dark,mid,inlay]=palettes[skin]||palettes.bookofra,g='url(#'+prefix+'metal)';
 let art='<svg viewBox="0 0 320 66" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+prefix+'metal" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+light+'"/><stop offset=".35" stop-color="'+mid+'"/><stop offset=".64" stop-color="'+dark+'"/><stop offset="1" stop-color="'+light+'"/></linearGradient><radialGradient id="'+prefix+'disc" cx=".35" cy=".25"><stop stop-color="'+light+'"/><stop offset=".65" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient></defs>';
 if(skin==='bookofra'){
  const wing='<path d="M149 27 Q106 5 7 11 L30 20 12 23 45 34 19 36 67 48 48 51 115 56 149 42Z" fill="'+g+'" stroke="'+dark+'" stroke-width="1"/>';
  let feathers='';for(let i=0;i<11;i++){const x=17+i*11,y=14+i*.75;feathers+='<path d="M'+x+' '+y+' Q'+(x+9)+' '+(y+12)+' '+(x+19)+' '+(y+25)+'" fill="none" stroke="'+dark+'" stroke-width="1.1"/><path d="M'+(x+2)+' '+(y+1)+' Q'+(x+10)+' '+(y+11)+' '+(x+20)+' '+(y+23)+'" fill="none" stroke="'+light+'" stroke-opacity=".7" stroke-width=".7"/>'}
  art+='<g>'+wing+feathers+'</g><g transform="translate(320 0) scale(-1 1)">'+wing+feathers+'</g><circle cx="160" cy="31" r="26" fill="'+g+'" stroke="'+light+'" stroke-width="1.5"/><circle cx="160" cy="31" r="21" fill="url(#'+prefix+'disc)" stroke="'+dark+'" stroke-width="2"/><circle cx="160" cy="31" r="16" fill="none" stroke="'+light+'" stroke-width=".8"/><path d="M160 18a6 6 0 1 0 .01 0M160 30v17M151 35h18" fill="none" stroke="'+dark+'" stroke-width="2.5"/>';
 }else if(skin==='greek'){
  art+='<path d="M18 45 160 4 302 45Z" fill="'+g+'" stroke="'+dark+'" stroke-width="2"/><path d="M48 40 160 13 272 40Z" fill="'+inlay+'" stroke="'+light+'"/><rect x="15" y="46" width="290" height="10" rx="1" fill="'+g+'"/><g fill="'+light+'" font-family="Georgia" font-size="17" text-anchor="middle"><text x="160" y="36">Ω</text></g><path d="M28 52H292" stroke="'+dark+'" stroke-width="2" stroke-dasharray="9 3 2 3"/>'
 }else if(skin==='fantasy'){
  art+='<path d="M15 49 45 18 105 27 160 5 215 27 275 18 305 49 220 45 160 62 100 45Z" fill="'+g+'" stroke="'+dark+'" stroke-width="2"/><path d="M160 10 183 32 160 54 137 32Z" fill="'+inlay+'" stroke="'+light+'" stroke-width="2"/><path d="M160 17 176 32 160 47 144 32Z" fill="'+light+'" opacity=".65"/><g fill="'+inlay+'"><circle cx="45" cy="33" r="5"/><circle cx="275" cy="33" r="5"/><circle cx="90" cy="34" r="4"/><circle cx="230" cy="34" r="4"/></g>'
 }else{
  art+='<rect x="16" y="14" width="288" height="43" rx="20" fill="'+g+'" stroke="'+dark+'" stroke-width="2"/><rect x="24" y="21" width="272" height="29" rx="14" fill="'+inlay+'" stroke="'+light+'"/><g fill="'+light+'">';for(let i=0;i<15;i++)art+='<circle cx="'+(29+i*18.7)+'" cy="17" r="2"/>';art+='<text x="160" y="42" font-size="18" text-anchor="middle">◆ ◆ ◆</text></g>';
 }
 return art+'</svg>';
}
let renderedSkin=null;
function refreshScene(){
 const skin=state.skin||'bookofra';document.body.dataset.skin=skin;
 if(renderedSkin!==skin){$('heroOrnament').innerHTML=ornamentSVG(skin,'hero');$('gameOrnament').innerHTML=ornamentSVG(skin,'game');renderedSkin=skin;const sign=skin==='greek'?'Ω':skin==='fantasy'?'◇':skin==='fruit'?'◆':'☥';document.querySelectorAll('.temple-pier b,.title-lockup>i').forEach(el=>el.textContent=sign)}
}
function drawHero(){
 refreshScene();const preview=state.game?.grid||[['pharaoh','eye','mask','book','scarab'],['gold','book','pharaoh','eye','ankh'],['scarab','mask','ankh','wild','pharaoh']];
 $('heroReels').innerHTML=preview.slice(0,3).flat().slice(0,15).map((id,i)=>cellMarkup(id,Math.floor(i/5),i%5)).join('');
}
function renderGrid(){
 refreshScene();if(spinning&&rollingAnimations.length)return;
 $('game').dataset.skin=state.skin||'bookofra';
 const [cols,rows]=SIZES[state.size]||SIZES['5x3'];
 if(!Array.isArray(grid)||grid.length!==rows||grid.some(row=>!Array.isArray(row)||row.length!==cols)){grid=makeGrid();save()}
 $('reels').innerHTML=Array.from({length:cols},(_,col)=>'<div class="reel-column"><div class="reel-track">'+Array.from({length:rows},(_,r)=>{const expanded=displayExpansion&&grid.some(row=>row[col]===displayExpansion);const id=expanded?displayExpansion:grid[r][col];const win=highlighted.some(w=>w.cells.some(([wr,wc])=>wr===r&&wc===col));return cellMarkup(id,r,col,expanded,win)}).join('')+'</div></div>').join('');
 const winning=new Map(highlighted.map(w=>[w.line,w]));
 if(showPaylines){const paths=getLines().map((line,i)=>{const coords=getLineCoords(line,cols),d=coords.map(([row,col],j)=>(j?'L':'M')+' '+((col+.5)*100)+' '+((row+.5)*100)).join(' '),win=winning.has(i+1);return '<path class="'+(win?'winning':'')+'" d="'+d+'"></path>'+ (win?coords.map(([row,col])=>'<circle class="winning" cx="'+((col+.5)*100)+'" cy="'+((row+.5)*100)+'" r="4"></circle>').join(''):'')}).join('');$('reels').insertAdjacentHTML('beforeend','<svg class="payline-overlay" viewBox="0 0 '+(cols*100)+' '+(rows*100)+'" preserveAspectRatio="none" aria-hidden="true">'+paths+'</svg>')}
 $('paylinesToggle').setAttribute('aria-pressed',String(showPaylines));$('paylinesToggle').textContent=showPaylines?'Linien an':'Linien aus';
}
function render(){
 if(!spinning&&!state.pending&&!state.freeSpins&&state.bet>state.balance)state.bet=affordableBet(state.balance);
 $('balance').textContent=fmt(state.balance);$('betInfo').textContent=fmt(state.bet);$('winInfo').textContent=fmt(state.lastWin);$('winInfo').classList.toggle('long-value',state.lastWin>=1000);$('balance').classList.toggle('long-value',state.balance>=100000);$('freeInfo').textContent=state.freeSpins;
 $('themeName').textContent=themeNames[state.skin];$('roundType').textContent=bonusActive?'SCHATZKAMMER':spinning?(freeSpinActive?'FREISPIEL':'DREHUNG LÄUFT'):state.lastRoundKind==='free'?'FREISPIEL':state.lastRoundKind==='paid'?'RUNDE BEENDET':'BEREIT';$('lineInfo').textContent=state.lines;$('lineBadge').textContent=state.lines+' Linien';$('speedInfo').textContent=speedNames[state.speed];
 $('betPicker').disabled=spinning||state.freeSpins>0||bonusActive;$('linePicker').disabled=spinning||state.freeSpins>0||bonusActive;$('speedPicker').disabled=spinning||bonusActive;$('themePicker').disabled=spinning||bonusActive;$('paytableBtn').disabled=spinning||bonusActive;$('paytableAlt').disabled=spinning||bonusActive;$('paylinesToggle').disabled=spinning;
 $('spinBtn').disabled=bonusActive||(!spinning&&!state.freeSpins&&state.balance<state.bet);$('spinBtn').innerHTML=spinning?'<span>■</span><strong>Stoppen</strong>':'<span>↻</span><strong>Drehen</strong>';$('autoBtn').disabled=spinning||bonusActive||state.balance<state.bet&&state.freeSpins===0;$('stopBtn').disabled=!state.auto&&!spinning;$('autoBtn').textContent=state.auto?'Auto an':'Auto';$('autoBtn').setAttribute('aria-pressed',String(state.auto));$('game').dataset.motion=spinning?'rolling':'rest';$('consoleStatus').textContent=bonusActive?'BONUS':spinning?'WALZEN DREHEN':state.auto?'AUTO AKTIV':'BEREIT';$('status').textContent='';
 renderGrid();
}
function configure(){
 clearTimeout(autoTimer);state.auto=false;displayExpansion=null;highlighted=[];state.size="5x3";state.lines=Number($('linesSelect').value)||recommend(state.size);state.skin=$('skinSelect').value||'bookofra';state.startBalance=Math.max(10,Math.min(5000,Math.floor(Number($('stackInput').value)||100)));state.speed=$('speedSelect').value||'normal';state.balance=state.startBalance;state.bet=Math.min(10,affordableBet(state.startBalance));state.freeSpins=0;state.pending=null;state.pendingBonus=false;state.freeSymbol=null;state.lastWin=0;state.lastRoundKind=null;grid=makeGrid();save();showGame();render();
}
function showMenu(){$('menu').classList.remove('hidden');$('game').classList.add('hidden');$('resumeBtn').classList.toggle('hidden',!state.game);$('resumeBtn').disabled=!state.game;$('resumeBtn').textContent='Fortsetzen · '+fmt(state.balance);drawHero()}
function showGame(){$('menu').classList.add('hidden');$('game').classList.remove('hidden')}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function stopRolling(){stopping=true;state.auto=false;$('autoBtn').setAttribute('aria-pressed','false');$('consoleStatus').textContent='STOPPT';clearTimeout(autoTimer);rollingAnimations.forEach(a=>{try{a.finish()}catch{}});$('spinBtn').textContent='Stoppt …'}
async function spin(){
 if(bonusActive)return;
 if(spinning){stopRolling();return}
 clearTimeout(autoTimer);
 if(!state.freeSpins&&state.balance<state.bet)return;
 spinning=true;stopping=false;highlighted=[];displayExpansion=null;state.lastWin=0;
 const free=state.freeSpins>0;freeSpinActive=free;const spinExpansion=free?state.freeSymbol:null;if(free)state.freeSpins--;else state.balance-=state.bet;
 const next=makeGrid();state.pending={grid:next,free};save();render();
 $('message').textContent=free?'Freispiel · '+symbol(state.freeSymbol).name:'Die Walzen drehen sich …';
 const cols=Array.from($('reels').querySelectorAll('.reel-column')),ids=[...S.map(x=>x.id),SCAT,WILD],factor=matchMedia('(prefers-reduced-motion: reduce)').matches?.18:state.speed==='turbo'?.34:state.speed==='fast'?.62:1;
 const promises=cols.map((column,c)=>{
  const track=column.firstElementChild,cellHeight=column.clientHeight/3, filler=10+c*3;
  const symbols=[...grid.map(row=>row[c]),...Array.from({length:filler},(_,i)=>ids[(i*3+c*2+state.spins)%ids.length]),...next.map(row=>row[c])];
  column.classList.add('spinning');column.style.setProperty('--cell-height',cellHeight+'px');track.innerHTML=symbols.map((id,i)=>cellMarkup(id,i,c)).join('');
  const travel=(symbols.length-3)*cellHeight;
  const at=v=>'translate3d(0,'+(-v)+'px,0)',motionBlur=matchMedia('(prefers-reduced-motion: reduce)').matches?'blur(0px)':'blur(1.2px)';
  const frames=[
   {transform:at(0),filter:'blur(0px)',easing:'cubic-bezier(.45,.05,.8,.55)'},
   {offset:.14,transform:at(travel*.13),filter:motionBlur,easing:'linear'},
   {offset:.63,transform:at(travel*.78),filter:motionBlur,easing:'cubic-bezier(.12,.65,.25,1)'},
   {offset:.87,transform:at(travel-cellHeight*.08),filter:'blur(.2px)',easing:'ease-out'},
   {offset:.94,transform:at(travel+cellHeight*.065),filter:'blur(0px)',easing:'ease-in-out'},
   {transform:at(travel),filter:'blur(0px)'}
  ];
  const animation=track.animate(frames,{duration:(1450+c*385)*factor,delay:c*38*factor,easing:'linear',fill:'both'});
  rollingAnimations.push(animation);
  return animation.finished.then(()=>{animation.cancel();column.classList.remove('spinning');track.innerHTML=next.map((row,r)=>cellMarkup(row[c],r,c)).join('');track.animate([{transform:'translateY(-3px)'},{transform:'translateY(0)'}],{duration:130,easing:'ease-out'});if(navigator.vibrate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){/* no haptic permission required; no vibration by default */}},()=>{});
 });
 await Promise.all(promises);rollingAnimations=[];grid=next;
 spinning=false;displayExpansion=spinExpansion;const result=calculate();highlighted=result.wins;
 let win=result.total;
 if(result.scatters>=3){const awarded=result.scatters>=5?12:result.scatters===4?8:6;state.freeSpins+=awarded;state.freeSymbol=S[Math.floor(Math.random()*S.length)].id;$('message').textContent=awarded+' Freispiele · '+symbol(state.freeSymbol).name+' expandiert.'}
 else if(win>0)$('message').textContent=result.wins.length+' Gewinnlinie'+(result.wins.length===1?'':'n')+' · '+fmt(win);
 else $('message').textContent='Diesmal kein Gewinn.';
 if(win>0){state.balance+=win;state.wins++}
 state.lastWin=win;state.lastRoundKind=free?'free':'paid';state.spins++;freeSpinActive=false;state.pending=null;state.pendingBonus=result.scatters>=4;state.bonusBet=state.bet;save();render();
 $('winInfo').closest('.win-panel').classList.toggle('winning',win>0);
 if(result.scatters>=4)await openTreasureBonus();
 if(state.auto&&!stopping&&(state.freeSpins>0||state.balance>=state.bet))autoTimer=setTimeout(()=>{if(state.auto)spin()},800);
 else if(state.auto)stopAuto();
}
function stopAuto(){state.auto=false;clearTimeout(autoTimer);if(spinning)stopRolling();else render()}
function startAuto(){if(spinning||bonusActive)return;if(state.balance<state.bet&&!state.freeSpins)return;state.auto=true;clearTimeout(autoTimer);spin()}
function openBetPicker(){
 if(spinning||state.freeSpins>0)return;
 const panel=$('betChoices'),button=$('betPicker');
 if(!panel||!button)return;
 const opening=panel.classList.contains('hidden');
 if(opening){
  panel.innerHTML=[10,25,50,75,100,150,200,250].map(n=>'<button type="button" class="btn secondary '+(n===state.bet?'selected':'')+'" data-bet="'+n+'" '+(n>state.balance?'disabled':'')+'>'+fmt(n)+'</button>').join('');
  panel.querySelectorAll('[data-bet]').forEach(btn=>btn.addEventListener('click',()=>{state.bet=Number(btn.dataset.bet);save();panel.classList.add('hidden');button.setAttribute('aria-expanded','false');render()}));
  panel.classList.remove('hidden');button.setAttribute('aria-expanded','true');
 }else{panel.classList.add('hidden');button.setAttribute('aria-expanded','false')}
}
function optionsModal(title,values,current,choose){if(spinning||bonusActive)return;$('modalBody').innerHTML='<h2>'+title+'</h2><div class="option-list">'+values.map(([id,text])=>'<button data-option="'+id+'" class="'+(String(id)===String(current)?'active':'')+'">'+text+'</button>').join('')+'</div>';$('modal').classList.remove('hidden');$('modalBody').querySelectorAll('[data-option]').forEach(btn=>btn.onclick=()=>{choose(btn.dataset.option);save();render();$('modal').classList.add('hidden')})}
function openPaytable(){
 const symbolCell=id=>{
  const current=symbol(id);
  return '<span class="pay-symbol" aria-label="'+current.name+'">'+current.e+'</span><span class="pay-symbol-name">'+current.name+'</span>';
 };
 const rows=S.map(x=>'<tr><td>'+symbolCell(x.id)+'</td><td>'+x.pay[2]+'×</td><td>'+x.pay[3]+'×</td><td>'+x.pay[4]+'×</td></tr>').join('');
 const scatter=symbol(SCAT),wild=symbol(WILD);
 const special='<tr class="special-symbol"><td>'+symbolCell(SCAT)+'</td><td colspan="3">3 Symbole = 6 Freispiele · 4 = 8 · 5 oder mehr = 12</td></tr><tr class="special-symbol"><td>'+symbolCell(WILD)+'</td><td colspan="3">Wildsymbol – ersetzt reguläre Symbole bei Gewinnkombinationen</td></tr>';
 $('modalBody').innerHTML='<h2>Schatzkammer · Gewinntabelle</h2><p>'+state.lines+' Gewinnlinien. Der eingestellte Betrag ist der Gesamteinsatz pro Drehung.</p><table class="paytable"><thead><tr><th>Symbol</th><th>3 gleiche</th><th>4 gleiche</th><th>5 gleiche</th></tr></thead><tbody>'+rows+special+'</tbody></table>';
 $('modal').classList.remove('hidden');
}
async function openTreasureBonus(){
 return new Promise(resolve=>{
  bonusActive=true;$('closeModal').style.display='none';render();
  $('modalBody').innerHTML='<h2>Schatzkammer geöffnet!</h2><p>Wähle eine der drei versiegelten Truhen. Darin wartet ein zusätzlicher virtueller Schatz.</p><div class="treasure-choices"><button class="treasure-chest" data-chest="0"><span>◆</span><b>TRUHE I</b></button><button class="treasure-chest" data-chest="1"><span>◆</span><b>TRUHE II</b></button><button class="treasure-chest" data-chest="2"><span>◆</span><b>TRUHE III</b></button></div><p class="treasure-hint">Der Schatz wird nach deiner Wahl enthüllt.</p>';
  $('modal').classList.remove('hidden');
  $('modalBody').querySelectorAll('[data-chest]').forEach(btn=>btn.addEventListener('click',()=>{
   const multipliers=[.5,1,2];
   for(let i=multipliers.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[multipliers[i],multipliers[j]]=[multipliers[j],multipliers[i]]}
   const prize=Math.max(1,Math.floor((state.bonusBet||state.bet)*multipliers[Number(btn.dataset.chest)]));
   btn.classList.add('opened');btn.querySelector('span').textContent='◆';
   $('modalBody').querySelectorAll('[data-chest]').forEach(x=>x.disabled=true);
   $('modalBody').querySelector('.treasure-hint').textContent='Du hast '+fmt(prize)+' gefunden!';
   state.balance+=prize;state.lastWin+=prize;state.wins++;state.pendingBonus=false;save();render();
   const close=document.createElement('button');close.className='primary';close.textContent='WEITER';close.style.width='100%';close.style.marginTop='12px';close.addEventListener('click',()=>{bonusActive=false;$('closeModal').style.display='';$('modal').classList.add('hidden');render();resolve()});$('modalBody').appendChild(close);
  }));
 });
}
$('sizeSelect').addEventListener('change',()=>{$('linesSelect').value=String(Math.min(25,recommend($('sizeSelect').value)))});
$('startBtn').addEventListener('click',configure);
$('resumeBtn').addEventListener('click',()=>{if(!localStorage.getItem(KEY))return;showGame();render();if(state.pendingBonus)openTreasureBonus()});
$('betPicker').addEventListener('click',openBetPicker);
$('spinBtn').addEventListener('click',spin);
$('paylinesToggle').addEventListener('click',()=>{showPaylines=!showPaylines;renderGrid()});
$('autoBtn').addEventListener('click',startAuto);
$('stopBtn').addEventListener('click',stopAuto);
$('paytableBtn').addEventListener('click',openPaytable);$('paytableAlt').addEventListener('click',openPaytable);$('linePicker').onclick=()=>optionsModal('Gewinnlinien',[[10,'10 Linien'],[15,'15 Linien'],[20,'20 Linien'],[25,'25 Linien']],state.lines,id=>{if(!state.freeSpins){state.lines=Number(id);$('linesSelect').value=id;highlighted=[]}});$('speedPicker').onclick=()=>optionsModal('Drehgeschwindigkeit',Object.entries(speedNames),state.speed,id=>{state.speed=id;$('speedSelect').value=id});$('themePicker').onclick=()=>optionsModal('Walzenstil',Object.entries(themeNames),state.skin,id=>{state.skin=id;$('skinSelect').value=id;highlighted=[]});
$('menuBtn').addEventListener('click',()=>{if(spinning){$('message').textContent='Bitte warte, bis der Dreh beendet ist.';return}stopAuto();showMenu()});
$('closeModal').addEventListener('click',()=>{if(!bonusActive)$('modal').classList.add('hidden')});
$('modal').addEventListener('click',e=>{if(e.target===$('modal')&&!bonusActive)$('modal').classList.add('hidden')});
$('linesSelect').addEventListener('change',()=>{if(!state.freeSpins)state.lines=Number($('linesSelect').value);});
$('skinSelect').addEventListener('change',()=>{state.skin=$('skinSelect').value;drawHero();save()});
$('speedSelect').addEventListener('change',()=>{state.speed=$('speedSelect').value;save()});
$('sizeSelect').value=state.size;$('linesSelect').value=String(state.lines);$('skinSelect').value=state.skin||'bookofra';$('speedSelect').value=state.speed||'normal';state.startBalance=Math.max(10,Math.min(5000,Number(state.startBalance)||100));$('stackInput').value=state.startBalance;$('resumeBtn').disabled=!localStorage.getItem(KEY);
if(state.pending){grid=state.pending.grid;freeSpinActive=state.pending.free;const result=calculate();state.balance+=result.total;state.lastWin=result.total;state.spins++;if(result.total>0)state.wins++;if(result.scatters>=3){state.freeSpins+=result.scatters>=5?12:result.scatters===4?8:6;state.freeSymbol=S[Math.floor(Math.random()*S.length)].id}state.pendingBonus=result.scatters>=4;state.bonusBet=state.bet;state.lastRoundKind=state.pending.free?'free':'paid';state.pending=null;freeSpinActive=false;save()}render();
if(state.game){showMenu()}else showMenu();
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
for(const t of ['gesturestart','gesturechange','gestureend'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
})();
