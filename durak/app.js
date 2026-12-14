import * as Engine from "./engine.js";
import {chooseAction} from "./ai.js";
import {loadProfile,saveProfile,loadGame,saveGame,clearGame,loadSeries,saveSeries} from "./storage.js";

const $ = id => document.getElementById(id);
const ui = {
  home:$("homeScreen"), game:$("gameScreen"), modal:$("modal"),
  opponents:$("opponents"), pairs:$("tableCards"), hand:$("playerHand"),
  actions:$("gameActions"), status:$("gameStatus"), badge:$("turnBadge"),
  discardCount:$("discardCount"), trump:$("trumpCard"),
  profileName:$("profileName"), gameMode:$("gameMode"), playerCount:$("playerCount"),
  difficulty:$("difficulty"), variant:$("variant"), resume:$("resumeGame")
};
const botProfiles = [
  {name:"Mira",personality:"strategic"},
  {name:"Viktor",personality:"bold"},
  {name:"Noah",personality:"careful"}
];
let profile = loadProfile();
let game = null;
let series = loadSeries();
let selectedCard = null;
let targetIndex = 0;
const handSeen = new Set();
let aiTimer = 0;
let actionMessage = "";
let actionMessageTimer = 0;
let pickupEvent = null;
let pickupTimer = 0;
let savedResult = false;
const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const tableStage = document.querySelector(".table-stage");
tableStage.insertBefore(ui.opponents, tableStage.querySelector(".table-glow"));

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0,2)).toUpperCase();
}
function modeName(value) {
  return value === "tournament" ? "Turnier" : "Einzelpartie";
}
function setProfileFromForm() {
  profile.name = (ui.profileName.value || "Spieler").replace(/[<>]/g,"").trim().slice(0,18) || "Spieler";
  profile.mode = ui.gameMode.value;
  profile.players = Number(ui.playerCount.value);
  profile.difficulty = ui.difficulty.value;
  profile.variant = ui.variant.value;
  saveProfile(profile);
}
function renderHome() {
  document.body.classList.remove("in-game");
  ui.home.classList.remove("hidden");
  ui.game.classList.add("hidden");
  ui.profileName.value = profile.name;
  ui.gameMode.value = profile.mode;
  ui.playerCount.value = String(profile.players);
  ui.difficulty.value = profile.difficulty;
  ui.variant.value = profile.variant;
  ui.resume.classList.toggle("hidden", !loadGame());
  $("statGames").textContent = String(profile.games);
  $("statWins").textContent = String(profile.wins);
  $("statStreak").textContent = String(profile.bestStreak);
  $("profileInitials").textContent = initials(profile.name);
}
function cardFace(card, extraClass) {
  const red = card.suit === "♥" || card.suit === "♦";
  const rank = Engine.rankText(card.rank);
  const className = "playing-card" + (red ? " red" : "") + (extraClass ? " " + extraClass : "");
  return '<span class="' + className + '">' +
    '<span class="card-corner card-top"><b>' + rank + '</b><i>' + card.suit + '</i></span>' +
    '<span class="card-center">' + card.suit + '</span>' +
    '<span class="card-ornament" aria-hidden="true"></span>' +
    '<span class="card-corner card-bottom"><b>' + rank + '</b><i>' + card.suit + '</i></span>' +
    '</span>';
}
function isHumanTurn() { return !!game && Engine.currentActor(game) === 0; }
function selectedCardData() {
  return game && selectedCard ? game.players[0].hand.find(card => card.id === selectedCard) : null;
}
function pairTarget() {
  if (!game) return null;
  if (game.table[targetIndex] && !game.table[targetIndex].defense) return targetIndex;
  const first = Engine.openPairs(game)[0];
  targetIndex = first ? first.index : -1;
  return targetIndex;
}
function seatPosition(index) {
  return game.players.length === 2 ? "north" : game.players.length === 3 ? (index === 1 ? "west" : "east") : (index === 1 ? "west" : index === 2 ? "north" : "east");
}
function renderSeats() {
  const bots = game.players.map((player,index)=>({player,index})).filter(item=>item.index!==0);
  ui.opponents.innerHTML = bots.map(item => {
    const active = Engine.currentActor(game) === item.index;
    const player = item.player;
    const seat = seatPosition(item.index);
    const backs = Math.min(7,player.hand.length);
    return '<div class="opponent-seat seat-' + seat + ' ' + (active ? "active" : "") + '">' +
      '<div class="opponent-person"><div class="opponent-avatar">' + escapeHTML(initials(player.name)) + '</div>' +
      '<div class="opponent-info"><b>' + escapeHTML(player.name) + '</b><span>' + player.hand.length + (player.hand.length === 1 ? " Karte" : " Karten") + '</span></div></div>' +
      '<div class="opponent-fan card-back-' + profile.cardBack + '" aria-label="' + player.hand.length + ' verdeckte Handkarten">' + Array.from({length:backs},(_,i)=>'<i style="--fan-index:' + i + ';--fan-count:' + backs + '"></i>').join("") + '</div>' +
      '<span class="seat-light"></span></div>';
  }).join("");
}
function cardOrigin(index) {
  return index === 0 ? "from-human" : index === 1 ? "from-west" : index === 2 ? (game.players.length === 3 ? "from-east" : "from-north") : "from-east";
}
function renderPairs() {
  const existing = new Map(Array.from(ui.pairs.querySelectorAll(".pair-slot")).map(node=>[node.dataset.pairId,node]));
  const liveIds = new Set();
  if (!game.table.length) {
    ui.pairs.innerHTML = '<div class="table-empty"><span class="empty-sigil">✦</span><span>Die Tischmitte</span></div>';
    return;
  }
  ui.pairs.querySelector(".table-empty")?.remove();
  game.table.forEach((pair,index) => {
    liveIds.add(pair.id);
    let node = existing.get(pair.id);
    if (!node) {
      const attackOrigin = cardOrigin(pair.attackerIndex ?? game.attacker);
      ui.pairs.insertAdjacentHTML("beforeend",
        '<button class="pair-slot uncovered" data-pair-id="' + escapeHTML(pair.id) + '" data-pair-index="' + index + '" type="button" aria-label="Angriff ' + (index+1) + ' offen">' +
        '<span class="pair-attack card-flight ' + attackOrigin + '">' + cardFace(pair.attack) + '</span></button>');
      node = Array.from(ui.pairs.querySelectorAll(".pair-slot")).find(el=>el.dataset.pairId===pair.id);
      if (node) {
        const flight = node.querySelector(".pair-attack.card-flight");
        
      }
    }
    if (!node) return;
    node.dataset.pairIndex = String(index);
    node.classList.toggle("chosen",pairTarget()===index);
    node.classList.toggle("beaten",!!pair.defense);
    node.classList.toggle("uncovered",!pair.defense);
    if (pair.defense && !node.querySelector(".pair-defense")) {
      const defenseOrigin = cardOrigin(pair.defendedBy ?? game.defender);
      node.insertAdjacentHTML("beforeend",'<span class="pair-defense card-flight ' + defenseOrigin + '">' + cardFace(pair.defense) + '</span>');
      const flight = node.querySelector(".pair-defense.card-flight");
      
    }
  });
  for (const [id,node] of existing) if (!liveIds.has(id)) node.remove();
}
function renderHand() {
  const hand = Engine.sortHand(game.players[0].hand.slice());
  ui.hand.innerHTML = hand.map((card,index) => {
    const selected = card.id === selectedCard;
    const arriving = !handSeen.has(card.id);
    handSeen.add(card.id);
    const rotation = ((index - (hand.length - 1) / 2) * 1.7).toFixed(2);
    return '<button type="button" class="hand-card ' + (selected ? "selected" : "") + (arriving ? " deal-in" : "") + '" data-card-id="' + escapeHTML(card.id) + '" aria-label="' + escapeHTML(Engine.cardName(card)) + '" aria-pressed="' + selected + '" style="--card-rotation:' + rotation + 'deg">' +
      cardFace(card) + '</button>';
  }).join("");
  $("handCount").textContent = hand.length + (hand.length === 1 ? " KARTE" : " KARTEN");
  $("humanAvatar").textContent = initials(profile.name);
  $("humanName").textContent = profile.name;
}
function controlButton(action,label,kind,disabled,icon) {
  return '<button type="button" class="action-button ' + kind + '" data-action="' + action + '" ' + (disabled ? "disabled" : "") + '>' +
    (icon ? '<span class="action-icon">' + icon + '</span>' : "") + '<span>' + label + '</span></button>';
}
function renderControls() {
  const actor = Engine.currentActor(game);
  const human = actor === 0;
  const card = selectedCardData();
  let html = "";
  if (game.phase === "attack") {
    const canPlay = !!(human && card && Engine.legalAttacks(game,0).some(item=>item.id===card.id));
    const canFinish = !!(human && game.table.length && !Engine.openPairs(game).length);
    html += controlButton("attack","Angreifen","primary",!canPlay,"↗");
    html += controlButton("finish","Angriff beenden","secondary",!canFinish,"✓");
    html += '<span class="control-hint">' + (human ? (game.table.length ? "Weitere Karte anlegen oder Angriff beenden" : "Karte antippen oder auf den Tisch ziehen") : escapeHTML(game.players[actor].name) + " ist am Zug – deine Aktionen sind pausiert.") + '</span>';
  } else {
    const index = pairTarget();
    const canDefend = !!(human && card && Engine.legalDefenses(game,0,index).some(item=>item.card.id===card.id));
    const canPass = !!(human && card && game.variant === "perevodnoy" && Engine.canTransfer(game,0,card.id));
    const canTake = !!(human && game.table.length);
    html += controlButton("defend","Verteidigen","primary",!canDefend,"⌁");
    html += controlButton("transfer",game.variant === "perevodnoy" ? "Weitergeben" : "Weitergeben · Perevodnoy","secondary",!canPass,"↗");
    html += controlButton("take","Aufnehmen","danger",!canTake,"↓");
    html += '<span class="control-hint">' + (human ? (game.variant !== "perevodnoy" ? "Weitergeben ist nur mit Perevodnoy möglich." : index >= 0 ? "Wähle eine passende Karte oder nimm auf." : "Keine offene Karte") : escapeHTML(game.players[actor].name) + " ist am Zug – deine Aktionen sind pausiert.") + '</span>';
  }
  ui.actions.innerHTML = html;
}
function renderStageInfo() {
  const total = Engine.deckCount(game);
  $("deckNumber").textContent = total;
  ui.discardCount.textContent = game.discard.length + " abgelegt";
  ui.trump.innerHTML = '<span class="trump-emblem ' + ((game.trump.suit === "♥" || game.trump.suit === "♦") ? "red" : "") + '" role="img" aria-label="Trumpffarbe ' + game.trump.suit + '"><span>' + game.trump.suit + '</span></span>';
  $("trumpPod").classList.toggle("spent",!game.trumpAvailable);
  $("roundLabel").textContent = game.mode === "tournament" ? "TURNIERRUNDE " + game.round + " / 5" : modeName(game.mode).toUpperCase();
  const actor = Engine.currentActor(game);
  ui.badge.textContent = actor === 0 ? "DEIN ZUG" : game.players[actor].name.toUpperCase() + " AM ZUG";
  ui.badge.classList.toggle("human-turn",actor===0);
  if (actionMessage) {
    ui.status.textContent = actionMessage;
    ui.status.classList.add("action-callout");
  } else {
    ui.status.classList.remove("action-callout");
    if (actor === 0) {
      ui.status.textContent = game.phase === "attack" ? (game.table.length ? "Du kannst den Angriff erweitern oder beenden." : "Du eröffnest den Angriff.") : "Du verteidigst. Wähle eine offene Karte.";
    } else {
      ui.status.textContent = game.players[actor].name + (game.phase === "attack" ? " ist am Zug und wählt eine Angriffskarte …" : " prüft die Verteidigung …");
    }
  }
  $("attackName").textContent = game.players[game.attacker].name;
  $("defendName").textContent = game.players[game.defender].name;
}
function renderPickupFlight() {
  const host = $("tableFlights");
  if (!host) return;
  if (!pickupEvent) { host.innerHTML = ""; return; }
  const event = pickupEvent;
  const stage = document.querySelector(".table-stage");
  const stageRect = stage.getBoundingClientRect();
  const target = event.kind === "discard"
    ? $("discardCount")
    : event.playerIndex === 0
      ? $("playerHand")
      : ui.opponents.querySelector(".seat-" + seatPosition(event.playerIndex) + " .opponent-person");
  const targetRect = target ? target.getBoundingClientRect() : stageRect;
  const destination = {
    x: targetRect.left + targetRect.width / 2 - (stageRect.left + stageRect.width / 2),
    y: targetRect.top + targetRect.height / 2 - (stageRect.top + stageRect.height / 2)
  };
  const flightVars = '--pickup-x:'+destination.x.toFixed(1)+'px;--pickup-y:'+destination.y.toFixed(1)+'px;';
  if (event.kind === "discard") {
    const stackCards = event.cards.map((card,index) => '<span class="discard-stack-card" style="--stack-index:'+index+'">'+cardFace(card)+'</span>').join("");
    host.innerHTML = '<div class="discard-stack-flight" style="'+flightVars+'">'+stackCards+'</div>';
  } else {
    host.innerHTML = event.cards.map((card,index) => '<span class="pickup-card to-hand" style="'+flightVars+'--pickup-delay:'+(index*72)+'ms;--pickup-rotation:'+(((index%5)-2)*5)+'deg">'+cardFace(card)+'</span>').join("");
  }
  window.clearTimeout(pickupTimer);
  const duration = reducedMotion ? 120 : event.kind === "discard" ? 1280 : 1120 + Math.max(0,event.cards.length-1)*72 + 220;
  pickupTimer = window.setTimeout(() => { pickupEvent = null; host.innerHTML = ""; }, duration);
}
function prepareCollection(playerIndex,kind) {
  const cards = game.table.flatMap(pair => [pair.attack,pair.defense].filter(Boolean));
  if (!cards.length) return;
  if (kind === "pickup" && playerIndex === 0) cards.forEach(card => handSeen.add(card.id));
  pickupEvent = {playerIndex,cards,kind};
}
function preparePickup(playerIndex) { prepareCollection(playerIndex,"pickup"); }
function renderGame() {
  if (!game) return;
  ui.home.classList.add("hidden");
  ui.game.classList.remove("hidden");
  document.body.classList.add("in-game");
  document.documentElement.dataset.tableTheme = profile.tableTheme;
  renderSeats();
  renderPairs();
  renderPickupFlight();
  renderHand();
  renderControls();
  renderStageInfo();
  saveGame(game,series);
  scheduleAI();
}
function saveCurrent() {
  if (game && !game.done) saveGame(game,series);
}
function scheduleAI() {
  window.clearTimeout(aiTimer);
  if (!game || game.done) return;
  const actor = Engine.currentActor(game);
  if (actor === null || game.players[actor].human) return;
  ui.actions.innerHTML = '<div class="waiting-pulse"><i></i><span>' + escapeHTML(game.players[actor].name) + ' denkt nach</span></div>';
  aiTimer = window.setTimeout(() => {
    if (!game || game.done || Engine.currentActor(game) !== actor) return;
    const decision = chooseAction(game,actor);
    let changed = false;
    if (decision.type === "attack") changed = Engine.playAttack(game,actor,decision.cardId);
    else if (decision.type === "defend") changed = Engine.playDefense(game,actor,decision.cardId,decision.pairIndex);
    else if (decision.type === "transfer") changed = Engine.transferAttack(game,actor,decision.cardId);
    else if (decision.type === "take") { preparePickup(actor); changed = Engine.takeCards(game,actor); }
    else if (decision.type === "finish") { if (game.phase === "attack") { prepareCollection(actor,"discard"); changed = Engine.finishAttack(game,actor); } else { preparePickup(actor); changed = Engine.takeCards(game,actor); } }
    if (!changed) {
      if (game.phase === "defend" && actor === game.defender) { preparePickup(actor); Engine.takeCards(game,actor); }
      else if (game.phase === "attack" && actor === game.attacker && game.table.length && !Engine.openPairs(game).length) { prepareCollection(actor,"discard"); Engine.finishAttack(game,actor); }
    }
    afterAction();
  }, reducedMotion ? 350 : 1450);
}
function afterAction() {
  selectedCard = null;
  if (!game || game.done) { finishGame(); return; }
  const latest = game.log && game.log[0];
  actionMessage = latest ? latest.message : "";
  window.clearTimeout(actionMessageTimer);
  actionMessageTimer = window.setTimeout(() => {
    actionMessage = "";
    if (game && !game.done) renderStageInfo();
  }, reducedMotion ? 650 : 1350);
  const open = Engine.openPairs(game);
  targetIndex = open.length ? open[0].index : 0;
  renderGame();
}
function startRound(round) {
  handSeen.clear();
  pickupEvent = null;
  actionMessage = "";
  const config = {
    players:series ? series.players : profile.players,
    names:[profile.name,...botProfiles.map(item=>item.name)],
    personalities:["human",...botProfiles.map(item=>item.personality)],
    difficulty:series ? series.difficulty : profile.difficulty,
    variant:series ? series.variant : profile.variant,
    mode:series ? "tournament" : profile.mode,
    round:round || 1
  };
  game = Engine.createGame(config);
  game.players[0].name = profile.name;
  savedResult = false;
  selectedCard = null;
  targetIndex = 0;
  renderGame();
}
function startNewGame() {
  setProfileFromForm();
  if (profile.mode === "tournament") {
    series = {round:1,wins:0,players:profile.players,variant:profile.variant,difficulty:profile.difficulty};
    saveSeries(series);
  } else {
    series = null;
    saveSeries(null);
  }
  clearGame();
  startRound(1);
}
function resumeGame() {
  const saved = loadGame();
  if (!saved) { renderHome(); return; }
  game = saved.game;
  game.players[0].name = profile.name;
  game.players[0].hand.forEach(card=>handSeen.add(card.id));
  series = saved.series || loadSeries();
  selectedCard = null;
  targetIndex = 0;
  savedResult = false;
  renderGame();
}
function goHome() {
  window.clearTimeout(aiTimer);
  saveCurrent();
  game = null;
  selectedCard = null;
  ui.game.classList.add("hidden");
  renderHome();
}
function showModal(title,body,buttons) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = body;
  $("modalActions").innerHTML = buttons || '<button class="modal-button secondary" data-action="close-modal">Schließen</button>';
  ui.modal.classList.remove("hidden");
}
function closeModal() { ui.modal.classList.add("hidden"); }
function openSettings() {
  showModal("Einstellungen",
    '<div class="modal-fields">' +
      '<label>Spielername<input id="settingsName" maxlength="18" value="' + escapeHTML(profile.name) + '"></label>' +
      '<label>Spieltisch<select id="settingsTheme"><option value="emerald">Smaragdgrün</option><option value="wine">Rubinrot</option><option value="obsidian">Onyx & Gold</option></select></label>' +
      '<label>Kartenrücken<select id="settingsBack"><option value="classic">Klassisch</option><option value="gold">Goldornament</option><option value="ruby">Rubin</option></select></label>' +
      '<label>Schwierigkeit<select id="settingsDifficulty"><option value="easy">Einfach</option><option value="normal">Normal</option><option value="hard">Anspruchsvoll</option></select></label>' +
    '</div>',
    '<button class="modal-button secondary" data-action="close-modal">Abbrechen</button><button class="modal-button primary" data-action="settings-save">Speichern</button>');
  $("settingsTheme").value = profile.tableTheme;
  $("settingsBack").value = profile.cardBack;
  $("settingsDifficulty").value = profile.difficulty;
}
function saveSettings() {
  profile.name = ($("settingsName").value || "Spieler").replace(/[<>]/g,"").trim().slice(0,18) || "Spieler";
  const chosenTable = $("settingsTheme").value;
  const chosenBack = $("settingsBack").value;
  profile.tableTheme = chosenTable;
  profile.cardBack = chosenBack;
  profile.difficulty = $("settingsDifficulty").value;
  if (game) { game.players[0].name = profile.name; game.difficulty = profile.difficulty; }
  saveProfile(profile);
  closeModal();
  if (game) renderGame(); else renderHome();
}
function openStats() {
  const rate = profile.games ? Math.round(profile.wins / profile.games * 100) : 0;
  const history = profile.history.length ? profile.history.slice(0,7).map(item =>
    '<div class="history-item"><span><b>' + escapeHTML(item.result) + '</b><small>' + escapeHTML(item.date) + ' · ' + escapeHTML(item.mode) + '</small></span><em>' + escapeHTML(item.detail || "") + '</em></div>'
  ).join("") : '<p class="empty-history">Noch keine Partien gespielt.</p>';
  showModal("Deine Statistik",
    '<div class="stat-detail-grid">' +
      '<div><strong>' + profile.games + '</strong><span>Partien</span></div>' +
      '<div><strong>' + profile.wins + '</strong><span>Siege</span></div>' +
      '<div><strong>' + rate + '%</strong><span>Quote</span></div>' +
      '<div><strong>' + profile.bestStreak + '</strong><span>Bestserie</span></div>' +
    '</div><h3 class="history-heading">Letzte Partien</h3><div class="history-list">' + history + '</div>',
    '<button class="modal-button secondary" data-action="close-modal">Schließen</button>');
}
function finishGame() {
  if (!game || savedResult) return;
  savedResult = true;
  game.resultSaved = true;
  window.clearTimeout(aiTimer);
  clearGame();
  const won = !game.draw && game.loser !== 0;
  const lost = !game.draw && game.loser === 0;
  profile.games++;
  profile.cardsPlayed += game.stats.attacks + game.stats.defenses;
  if (won) {
    profile.wins++;profile.streak++;profile.bestStreak=Math.max(profile.bestStreak,profile.streak);
  } else if (lost) {
    profile.losses++;profile.streak=0;
  } else { profile.draws++;profile.streak=0; }
  profile.history.unshift({
    date:new Intl.DateTimeFormat("de-DE",{day:"2-digit",month:"2-digit",year:"2-digit"}).format(new Date()),
    mode:modeName(game.mode),result:game.draw ? "Unentschieden" : won ? "Sieg" : "Niederlage",
    detail:game.stats.attacks + " Angriffe"
  });
  profile.history = profile.history.slice(0,20);
  if (series && won) series.wins++;
  if (series) saveSeries(series);
  saveProfile(profile);
  renderHome();
  ui.home.classList.add("hidden");
  ui.game.classList.remove("hidden");
  document.body.classList.add("in-game");
  const title = game.draw ? "Unentschieden" : won ? "Sieg" : "Du bist der Durak";
  const body = game.draw
    ? '<p>Alle Karten wurden abgelegt. Eine seltene Punkteteilung.</p>'
    : won
      ? '<p>Du hast deine letzte Karte abgelegt, bevor die anderen fertig waren.</p>'
      : '<p>Du bist mit ' + game.players[0].hand.length + ' Karten zurückgeblieben.</p>';
  let buttons = "";
  if (series && series.round < 5) buttons = '<button class="modal-button secondary" data-action="modal-menu">Menü</button><button class="modal-button primary" data-action="next-round">Nächste Runde <span>↗</span></button>';
  else if (series) buttons = '<button class="modal-button primary" data-action="series-finish">Turnier abschließen</button>';
  else buttons = '<button class="modal-button secondary" data-action="modal-menu">Menü</button><button class="modal-button primary" data-action="rematch">Revanche</button>';
  showModal(title,body,buttons);
}
function nextRound() {
  closeModal();
  if (!series) return renderHome();
  series.round++;
  saveSeries(series);
  startRound(series.round);
}
function finishSeries() {
  const wins = series ? series.wins : 0;
  profile.tournaments++;
  saveProfile(profile);
  series = null;saveSeries(null);clearGame();closeModal();goHome();
  showModal("Turnier beendet",
    '<div class="tournament-result"><strong>' + wins + ' / 5</strong><span>gewonnene Partien</span></div><p>Dein Turnier ist abgeschlossen. Deine Ergebnisse wurden gespeichert.</p>',
    '<button class="modal-button primary" data-action="close-modal">Weiter</button>');
}
function selectCard(id) {
  if (!isHumanTurn()) return;
  selectedCard = selectedCard === id ? null : id;
  pairTarget();
  renderGame();
}
function selectPair(index) {
  if (!isHumanTurn() || game.phase !== "defend" || !game.table[index] || game.table[index].defense) return;
  targetIndex = index;renderGame();
}
function handleAction(action) {
  if (!game) return;
  let changed = false;
  if (action === "attack" && selectedCard) changed = Engine.playAttack(game,0,selectedCard);
  if (action === "defend" && selectedCard) changed = Engine.playDefense(game,0,selectedCard,pairTarget());
  if (action === "transfer" && selectedCard && game.variant === "perevodnoy") changed = Engine.transferAttack(game,0,selectedCard);
  if (action === "take") { preparePickup(0); changed = Engine.takeCards(game,0); if (!changed) pickupEvent = null; }
  if (action === "finish") { prepareCollection(0,"discard"); changed = Engine.finishAttack(game,0); if (!changed) pickupEvent = null; }
  if (changed) afterAction();
  else if (action === "attack" || action === "defend") ui.status.textContent = "Diese Karte ist hier nicht erlaubt.";
}
let dragData = null;
let suppressClick = false;
ui.hand.addEventListener("pointerdown",event=>{
  const button = event.target.closest("[data-card-id]");
  if (!button || !isHumanTurn()) return;
  dragData = {id:button.dataset.cardId,x:event.clientX,y:event.clientY,button,moved:false};
  try { button.setPointerCapture(event.pointerId); } catch (error) {}
});
ui.hand.addEventListener("pointermove",event=>{
  if (!dragData) return;
  if (Math.hypot(event.clientX-dragData.x,event.clientY-dragData.y)>9) {
    dragData.moved = true;
    dragData.button.classList.add("dragging");
  }
});
ui.hand.addEventListener("pointerup",event=>{
  if (!dragData) return;
  const drag = dragData;
  dragData = null;
  drag.button.classList.remove("dragging");
  if (!drag.moved) return;
  suppressClick = true;
  window.setTimeout(()=>{suppressClick=false;},0);
  const target = document.elementFromPoint(event.clientX,event.clientY);
  if (target && target.closest(".table-stage") && game && isHumanTurn()) {
    selectedCard = drag.id;
    if (game.phase === "attack") { handleAction("attack"); return; }
    const pair = target.closest("[data-pair-index]");
    if (pair) targetIndex = Number(pair.dataset.pairIndex);
    let changed = Engine.playDefense(game,0,drag.id,pairTarget());
    if (!changed && game.variant === "perevodnoy") changed = Engine.transferAttack(game,0,drag.id);
    if (changed) afterAction(); else renderGame();
  } else {
    selectedCard = drag.id;
    renderGame();
  }
});
ui.hand.addEventListener("pointercancel",()=>{
  if (dragData) dragData.button.classList.remove("dragging");
  dragData = null;
});
function handleClick(event) {
  if (suppressClick) { suppressClick=false; return; }
  const cardButton = event.target.closest("[data-card-id]");
  if (cardButton) { selectCard(cardButton.dataset.cardId); return; }
  const pairButton = event.target.closest("[data-pair-index]");
  if (pairButton) { selectPair(Number(pairButton.dataset.pairIndex)); return; }
  const target = event.target.closest("[data-action]");
  if (!target || target.disabled) return;
  const action = target.dataset.action;
  if (["attack","defend","transfer","take","finish"].includes(action)) { handleAction(action); return; }
  if (action === "new-game") startNewGame();
  else if (action === "resume") resumeGame();
  else if (action === "menu" || action === "modal-menu") { closeModal();series=null;saveSeries(null);goHome(); }
  else if (action === "settings") openSettings();
  else if (action === "stats") openStats();
  else if (action === "close-modal") closeModal();
  else if (action === "settings-save") saveSettings();
  else if (action === "next-round") nextRound();
  else if (action === "series-finish") finishSeries();
  else if (action === "rematch") { closeModal();startRound(1); }
}
document.addEventListener("click",handleClick);
window.addEventListener("pagehide",saveCurrent);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveCurrent();});
$("homeSettings").addEventListener("click",openSettings);
$("homeStats").addEventListener("click",openStats);
$("gameMenu").addEventListener("click",()=>{saveCurrent();goHome();});
ui.profileName.addEventListener("change",()=>{profile.name=(ui.profileName.value||"Spieler").replace(/[<>]/g,"").trim().slice(0,18)||"Spieler";saveProfile(profile);renderHome();});

renderHome();
const activeSave = loadGame();
if (activeSave && activeSave.game && activeSave.game.players[0].name !== profile.name) {
  activeSave.game.players[0].name = profile.name;
  saveGame(activeSave.game,activeSave.series);
}
