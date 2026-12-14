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
const ACHIEVEMENTS = [
  {id:"first-game",name:"Am Tisch angekommen",detail:"Deine erste Partie abgeschlossen."},
  {id:"first-win",name:"Erster Triumph",detail:"Deinen ersten Sieg errungen."},
  {id:"streak-three",name:"Lauf aufgenommen",detail:"Drei Siege in Folge erreicht."},
  {id:"first-transfer",name:"Weitergereicht",detail:"Eine Perevodnoy-Weitergabe ausgeführt."},
  {id:"ten-games",name:"Stammspieler",detail:"Zehn Partien abgeschlossen."},
  {id:"level-five",name:"Tischmeister",detail:"Karrierestufe fünf erreicht."}
];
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
const tableSeen = new Set();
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
  return value === "tournament" ? "Turnier" : value === "career" ? "Karriere" : "Einzelpartie";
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
  $("careerLevel").textContent = String(profile.careerLevel);
  $("careerLevelInline").textContent = String(profile.careerLevel);
  const progress = profile.xp % 100;
  $("careerProgress").style.width = progress + "%";
  $("careerXp").textContent = progress + " / 100 XP";
  $("profileInitials").textContent = initials(profile.name);
  $("homeRank").textContent = profile.careerLevel >= 10 ? "Meister" : profile.careerLevel >= 5 ? "Stratege" : profile.careerLevel >= 2 ? "Aufsteiger" : "Neuling";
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
      '<div class="opponent-fan" aria-label="' + player.hand.length + ' verdeckte Handkarten">' + Array.from({length:backs},(_,i)=>'<i style="--fan-index:' + i + ';--fan-count:' + backs + '"></i>').join("") + '</div>' +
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
        flight?.addEventListener("animationend",()=>flight.classList.remove("card-flight","from-human","from-west","from-east","from-north"),{once:true});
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
      flight?.addEventListener("animationend",()=>flight.classList.remove("card-flight","from-human","from-west","from-east","from-north"),{once:true});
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
  let html = "";
  const card = selectedCardData();
  if (human && game.phase === "attack") {
    const canPlay = card && Engine.legalAttacks(game,0).some(item=>item.id===card.id);
    html += controlButton("attack","Angreifen","primary",!canPlay,"↗");
    if (game.table.length && !Engine.openPairs(game).length) html += controlButton("finish","Angriff beenden","secondary",false,"✓");
    html += '<span class="control-hint">' + (game.table.length ? "Weitere Karte anlegen oder beenden" : "Antippen oder eine Karte auf den Tisch ziehen") + '</span>';
  } else if (human && game.phase === "defend") {
    const index = pairTarget();
    const canDefend = !!(card && Engine.legalDefenses(game,0,index).some(item=>item.card.id===card.id));
    const canPass = !!(card && Engine.canTransfer(game,0,card.id));
    html += controlButton("defend","Verteidigen","primary",!canDefend,"⌁");
    html += controlButton("transfer",game.variant === "perevodnoy" ? "Weitergeben" : "Weitergeben · Perevodnoy","secondary",game.variant !== "perevodnoy" || !canPass,"↗");
    html += controlButton("take","Aufnehmen","danger",!game.table.length,"↓");
    html += '<span class="control-hint">' + (game.variant !== "perevodnoy" ? "Weitergeben ist nur mit der Regelvariante Perevodnoy möglich." : index >= 0 ? "Wähle eine passende Karte – gleiche Werte kannst du weitergeben." : "Keine offene Karte") + '</span>';
  } else {
    html = '<div class="waiting-pulse"><i></i><span>' + escapeHTML(game.players[actor].name) + ' ist am Zug</span></div>';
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
  const destination = event.playerIndex === 0 ? [0,135] : event.playerIndex === 1 ? [-112,-76] : event.playerIndex === 2 ? (game.players.length === 3 ? [112,-76] : [0,-132]) : [112,-76];
  host.innerHTML = event.cards.map((card,index) => '<span class="pickup-card" style="--pickup-x:'+destination[0]+'px;--pickup-y:'+destination[1]+'px;--pickup-delay:'+(index*85)+'ms">'+cardFace(card)+'</span>').join("");
  window.clearTimeout(pickupTimer);
  pickupTimer = window.setTimeout(() => { pickupEvent = null; host.innerHTML = ""; }, reducedMotion ? 150 : 1350);
}
function preparePickup(playerIndex) {
  const cards = game.table.flatMap(pair => [pair.attack,pair.defense].filter(Boolean));
  if (!cards.length) return;
  cards.forEach(card => handSeen.add(card.id));
  pickupEvent = {playerIndex,cards};
}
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
    else if (decision.type === "finish") changed = game.phase === "attack" ? Engine.finishAttack(game,actor) : Engine.takeCards(game,actor);
    if (!changed) {
      if (game.phase === "defend" && actor === game.defender) { preparePickup(actor); Engine.takeCards(game,actor); }
      else if (game.phase === "attack" && actor === game.attacker && game.table.length && !Engine.openPairs(game).length) Engine.finishAttack(game,actor);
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
  tableSeen.clear();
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
  game.table.forEach(pair=>{tableSeen.add(pair.attack.id);if(pair.defense)tableSeen.add(pair.defense.id);});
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
      '<label>Spieltisch<select id="settingsTheme"><option value="emerald">Smaragdgrün · frei</option><option value="wine" >Rubinrot · 100 XP</option><option value="obsidian">Onyx & Gold · 250 XP</option></select></label>' +
      '<label>Kartenrücken<select id="settingsBack"><option value="classic">Klassisch · frei</option><option value="gold">Goldornament · 100 XP</option><option value="ruby">Rubin · 250 XP</option></select></label>' +
      '<label>Schwierigkeit<select id="settingsDifficulty"><option value="easy">Einfach</option><option value="normal">Normal</option><option value="hard">Anspruchsvoll</option></select></label>' +
    '</div>',
    '<button class="modal-button secondary" data-action="close-modal">Abbrechen</button><button class="modal-button primary" data-action="settings-save">Speichern</button>');
  $("settingsTheme").options[1].disabled = profile.xp < 100;
  $("settingsTheme").options[2].disabled = profile.xp < 250;
  $("settingsBack").options[1].disabled = profile.xp < 100;
  $("settingsBack").options[2].disabled = profile.xp < 250;
  $("settingsBack").options[1].textContent = "Goldornament · 100 XP";
  $("settingsBack").options[2].textContent = "Rubin · 250 XP";
  $("settingsTheme").value = profile.xp < 100 && profile.tableTheme === "wine" || profile.xp < 250 && profile.tableTheme === "obsidian" ? "emerald" : profile.tableTheme;
  $("settingsBack").value = profile.xp < 100 && profile.cardBack === "gold" || profile.xp < 250 && profile.cardBack === "ruby" ? "classic" : profile.cardBack;
  $("settingsDifficulty").value = profile.difficulty;
}
function saveSettings() {
  profile.name = ($("settingsName").value || "Spieler").replace(/[<>]/g,"").trim().slice(0,18) || "Spieler";
  const chosenTable = $("settingsTheme").value;
  const chosenBack = $("settingsBack").value;
  profile.tableTheme = chosenTable === "wine" && profile.xp < 100 || chosenTable === "obsidian" && profile.xp < 250 ? "emerald" : chosenTable;
  profile.cardBack = chosenBack === "gold" && profile.xp < 100 || chosenBack === "ruby" && profile.xp < 250 ? "classic" : chosenBack;
  profile.difficulty = $("settingsDifficulty").value;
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
    '</div><div class="career-summary"><b>Karrierestufe ' + profile.careerLevel + '</b><span>' + profile.xp + ' Erfahrungspunkte</span></div>' +
    '<h3 class="history-heading">Erfolge · ' + (profile.achievements || []).length + '/6</h3><div class="achievement-list">' + ACHIEVEMENTS.map(item=>'<div class="achievement-row ' + (profile.achievements.includes(item.id) ? "unlocked" : "") + '"><span><b>' + item.name + '</b><small>' + item.detail + '</small></span><em>' + (profile.achievements.includes(item.id) ? "✓" : "–") + '</em></div>').join("") + '</div>' +
    '<h3 class="history-heading">Letzte Partien</h3><div class="history-list">' + history + '</div>',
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
    profile.wins++;profile.streak++;profile.bestStreak=Math.max(profile.bestStreak,profile.streak);profile.xp+=35;
  } else if (lost) {
    profile.losses++;profile.streak=0;profile.xp+=12;
  } else { profile.draws++;profile.streak=0;profile.xp+=20; }
  profile.careerLevel = Math.floor(profile.xp / 100) + 1;
  profile.history.unshift({
    date:new Intl.DateTimeFormat("de-DE",{day:"2-digit",month:"2-digit",year:"2-digit"}).format(new Date()),
    mode:modeName(game.mode),result:game.draw ? "Unentschieden" : won ? "Sieg" : "Niederlage",
    detail:game.stats.attacks + " Angriffe"
  });
  profile.history = profile.history.slice(0,20);
  const earnedAchievements = [];
  const unlocked = new Set(profile.achievements || []);
  const grant = id => { if (!unlocked.has(id)) { unlocked.add(id); earnedAchievements.push(ACHIEVEMENTS.find(item=>item.id===id)); } };
  if (profile.games >= 1) grant("first-game");
  if (profile.wins >= 1) grant("first-win");
  if (profile.streak >= 3) grant("streak-three");
  if (game.stats.transfers > 0) grant("first-transfer");
  if (profile.games >= 10) grant("ten-games");
  if (profile.careerLevel >= 5) grant("level-five");
  profile.achievements = Array.from(unlocked);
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
  const earnedNotice = earnedAchievements.length ? '<div class="achievement-earned"><b>Neu freigeschaltet</b><span>' + earnedAchievements.map(item=>escapeHTML(item.name)).join(" · ") + '</span></div>' : "";
  showModal(title,body + earnedNotice,buttons);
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
  profile.xp += wins * 12;
  profile.careerLevel = Math.floor(profile.xp / 100) + 1;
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
  if (action === "finish") changed = Engine.finishAttack(game,0);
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
