export const SUITS = ["♠", "♥", "♦", "♣"];
export const RANKS = [6, 7, 8, 9, 10, 11, 12, 13, 14];
export const RANK_TEXT = {6:"6",7:"7",8:"8",9:"9",10:"10",11:"B",12:"D",13:"K",14:"A"};
let cardSerial = 0;

export function makeDeck() {
  const cards = [];
  for (const suit of SUITS) for (const rank of RANKS) {
    cards.push({id:"d" + (++cardSerial), suit, rank});
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function sortHand(hand) {
  const order = {"♠":0,"♥":1,"♦":2,"♣":3};
  hand.sort((a,b) => order[a.suit]-order[b.suit] || a.rank-b.rank);
  return hand;
}

export function rankText(rank) { return RANK_TEXT[rank] || String(rank); }
export function cardName(card) { return rankText(card.rank) + " " + card.suit; }
export function deckCount(state) { return state.deck.length + (state.trumpAvailable ? 1 : 0); }
export function isTrump(state, card) { return !!card && card.suit === state.trump.suit; }

export function beats(state, attack, defense) {
  if (!attack || !defense) return false;
  if (attack.suit === defense.suit) return defense.rank > attack.rank;
  return defense.suit === state.trump.suit && attack.suit !== state.trump.suit;
}

function removeCard(hand, id) {
  const index = hand.findIndex(card => card.id === id);
  if (index < 0) return null;
  return hand.splice(index, 1)[0];
}

export function nextAlive(state, fromIndex) {
  for (let step = 0; step < state.players.length; step++) {
    const index = (fromIndex + step + state.players.length) % state.players.length;
    const player = state.players[index];
    if (player.hand.length > 0 || deckCount(state) > 0) return index;
  }
  return fromIndex;
}

export function createGame(options = {}) {
  const count = Math.max(2, Math.min(4, Number(options.players) || 2));
  const names = Array.isArray(options.names) ? options.names : [];
  const personalities = Array.isArray(options.personalities) ? options.personalities : [];
  const cards = makeDeck();
  const trump = cards.pop();
  const players = Array.from({length:count}, (_, index) => ({
    id:"p" + index,
    name:String(names[index] || (index === 0 ? "Du" : ["Mira","Viktor","Noah"][index-1] || "Gast")).slice(0,18),
    human:index === 0,
    personality:personalities[index] || (index === 0 ? "human" : ["strategic","bold","careful"][index-1] || "strategic"),
    hand:[]
  }));
  players.forEach(player => {
    for (let i = 0; i < 6; i++) player.hand.push(cards.pop());
    sortHand(player.hand);
  });
  let first = 0;
  let lowest = Infinity;
  players.forEach((player,index) => player.hand.forEach(card => {
    if (card.suit === trump.suit && card.rank < lowest) {
      lowest = card.rank;
      first = index;
    }
  }));
  const state = {
    version:1,
    players,
    deck:cards,
    trump,
    trumpAvailable:true,
    discard:[],
    table:[],
    attacker:first,
    defender:(first + 1) % count,
    attackLimit:6,
    phase:"attack",
    variant:options.variant === "perevodnoy" ? "perevodnoy" : "classic",
    difficulty:["easy","normal","hard"].includes(options.difficulty) ? options.difficulty : "normal",
    mode:["single","tournament","career"].includes(options.mode) ? options.mode : "single",
    round:Math.max(1, Number(options.round) || 1),
    stats:{attacks:0,defenses:0,takes:0,transfers:0,turns:0},
    log:[],
    done:false,
    loser:null,
    draw:false,
    createdAt:Date.now(),
    resultSaved:false
  };
  state.defender = nextAlive(state, first + 1);
  state.attackLimit = Math.min(6, state.players[state.defender].hand.length);
  pushLog(state, "Die niedrigste Trumpfkarte eröffnet die Partie.");
  return state;
}

function pushLog(state, message) {
  state.log.unshift({message, at:Date.now()});
  state.log = state.log.slice(0,24);
}

export function legalAttacks(state, playerIndex = state.attacker) {
  if (state.done || state.phase !== "attack" || playerIndex !== state.attacker) return [];
  const player = state.players[playerIndex];
  const ranks = new Set();
  state.table.forEach(pair => {
    ranks.add(pair.attack.rank);
    if (pair.defense) ranks.add(pair.defense.rank);
  });
  if (state.table.length >= Math.min(6, state.attackLimit)) return [];
  return player.hand.filter(card => state.table.length === 0 || ranks.has(card.rank));
}

export function openPairs(state) {
  return state.table.map((pair,index) => ({pair,index})).filter(item => !item.pair.defense);
}

export function legalDefenses(state, playerIndex = state.defender, pairIndex = null) {
  if (state.done || state.phase !== "defend" || playerIndex !== state.defender) return [];
  const indices = pairIndex === null ? openPairs(state).map(item => item.index) : [pairIndex];
  const result = [];
  indices.forEach(index => {
    const pair = state.table[index];
    if (!pair || pair.defense) return;
    state.players[playerIndex].hand.forEach(card => {
      if (beats(state, pair.attack, card)) result.push({card, pairIndex:index});
    });
  });
  return result;
}

export function canTransfer(state, playerIndex = state.defender, cardId = null) {
  if (state.done || state.variant !== "perevodnoy" || state.phase !== "defend" || playerIndex !== state.defender || !state.table.length) return false;
  if (state.table.some(pair => pair.defense)) return false;
  const card = state.players[playerIndex].hand.find(item => item.id === cardId);
  if (!card || !state.table.some(pair => pair.attack.rank === card.rank)) return false;
  const next = nextAlive(state, (playerIndex + 1) % state.players.length);
  if (next === playerIndex || next === state.attacker) return false;
  return state.players[next].hand.length >= state.table.length + 1;
}

export function playAttack(state, playerIndex, cardId) {
  if (state.done || state.phase !== "attack" || playerIndex !== state.attacker) return false;
  const card = state.players[playerIndex].hand.find(item => item.id === cardId);
  if (!card || !legalAttacks(state, playerIndex).some(item => item.id === cardId)) return false;
  removeCard(state.players[playerIndex].hand, cardId);
  state.table.push({id:"pair-" + state.stats.turns + "-" + state.stats.attacks, attack:card, defense:null, attackerIndex:playerIndex});
  state.phase = "defend";
  state.stats.attacks++;
  state.stats.turns++;
  pushLog(state, state.players[playerIndex].name + " greift mit " + cardName(card) + " an.");
  return true;
}

export function playDefense(state, playerIndex, cardId, pairIndex) {
  if (state.done || state.phase !== "defend" || playerIndex !== state.defender) return false;
  const pair = state.table[pairIndex];
  const card = state.players[playerIndex].hand.find(item => item.id === cardId);
  if (!pair || pair.defense || !card || !beats(state, pair.attack, card)) return false;
  removeCard(state.players[playerIndex].hand, cardId);
  pair.defense = card;
  pair.defendedBy = playerIndex;
  state.stats.defenses++;
  state.stats.turns++;
  pushLog(state, state.players[playerIndex].name + " schlägt " + cardName(pair.attack) + " mit " + cardName(card) + ".");
  state.phase = openPairs(state).length ? "defend" : "attack";
  return true;
}

export function transferAttack(state, playerIndex, cardId) {
  if (!canTransfer(state, playerIndex, cardId)) return false;
  const card = removeCard(state.players[playerIndex].hand, cardId);
  const oldDefender = playerIndex;
  state.table.push({id:"pair-" + state.stats.turns + "-t" + state.stats.transfers, attack:card, defense:null, attackerIndex:oldDefender});
  state.defender = nextAlive(state, (oldDefender + 1) % state.players.length);
  state.attackLimit = Math.min(6, state.players[state.defender].hand.length);
  state.phase = "defend";
  state.stats.transfers++;
  state.stats.turns++;
  pushLog(state, state.players[oldDefender].name + " gibt mit " + cardName(card) + " weiter.");
  return true;
}

function drawOne(state) {
  if (state.deck.length) return state.deck.pop();
  if (state.trumpAvailable) {
    state.trumpAvailable = false;
    return state.trump;
  }
  return null;
}

function refillHands(state, firstPlayer, lastPlayer) {
  const order = [];
  const add = index => { if (!order.includes(index)) order.push(index); };
  add(firstPlayer);
  for (let step = 1; step < state.players.length; step++) {
    const index = (firstPlayer + step) % state.players.length;
    if (index !== lastPlayer) add(index);
  }
  add(lastPlayer);
  for (const index of order) {
    const hand = state.players[index].hand;
    while (hand.length < 6) {
      const card = drawOne(state);
      if (!card) break;
      hand.push(card);
    }
    sortHand(hand);
  }
}

function checkEnd(state) {
  if (deckCount(state) > 0) return false;
  const remaining = state.players.map((player,index) => ({player,index})).filter(item => item.player.hand.length > 0);
  if (remaining.length <= 1) {
    state.done = true;
    state.loser = remaining.length ? remaining[0].index : null;
    state.draw = remaining.length === 0;
    state.phase = "finished";
    state.log.unshift({message:state.draw ? "Alle Karten sind abgelegt. Unentschieden." : state.players[state.loser].name + " bleibt mit Karten zurück.",at:Date.now()});
    return true;
  }
  return false;
}

function finishRound(state, tookCards) {
  const oldAttacker = state.attacker;
  const oldDefender = state.defender;
  if (tookCards) {
    const defender = state.players[oldDefender];
    state.table.forEach(pair => {
      defender.hand.push(pair.attack);
      if (pair.defense) defender.hand.push(pair.defense);
    });
    sortHand(defender.hand);
    state.stats.takes++;
    pushLog(state, defender.name + " nimmt alle Karten auf.");
  } else {
    state.table.forEach(pair => {
      state.discard.push(pair.attack);
      if (pair.defense) state.discard.push(pair.defense);
    });
    pushLog(state, "Erfolgreich verteidigt. Der Tisch wird abgeräumt.");
  }
  state.table = [];
  refillHands(state, oldAttacker, oldDefender);
  if (checkEnd(state)) return;
  if (tookCards) {
    state.attacker = nextAlive(state, (oldDefender + 1) % state.players.length);
  } else {
    state.attacker = state.players[oldDefender].hand.length || deckCount(state) > 0 ? oldDefender : nextAlive(state, oldDefender + 1);
  }
  state.defender = nextAlive(state, (state.attacker + 1) % state.players.length);
  state.attackLimit = Math.min(6, state.players[state.defender].hand.length || 6);
  state.phase = "attack";
  state.stats.turns++;
}

export function takeCards(state, playerIndex = state.defender) {
  if (state.done || state.phase !== "defend" || playerIndex !== state.defender || !state.table.length) return false;
  finishRound(state, true);
  return true;
}

export function finishAttack(state, playerIndex = state.attacker) {
  if (state.done || state.phase !== "attack" || playerIndex !== state.attacker || !state.table.length || openPairs(state).length) return false;
  finishRound(state, false);
  return true;
}

export function currentActor(state) {
  if (!state || state.done) return null;
  return state.phase === "attack" ? state.attacker : state.defender;
}

export function isStateValid(state) {
  try {
    if (!state || state.version !== 1 || !Array.isArray(state.players) || state.players.length < 2 || state.players.length > 4) return false;
    if (!Array.isArray(state.deck) || !Array.isArray(state.discard) || !Array.isArray(state.table) || !state.trump) return false;
    if (!Number.isInteger(state.attacker) || !Number.isInteger(state.defender) || state.attacker < 0 || state.defender < 0 || state.attacker >= state.players.length || state.defender >= state.players.length) return false;
    if (!["attack","defend","finished"].includes(state.phase)) return false;
    if (state.table.some(pair => !pair || !pair.attack || (pair.defense && !pair.defense.id))) return false;
    if (state.players.some(player => !player || !Array.isArray(player.hand))) return false;
    const all = [...state.deck, ...(state.trumpAvailable ? [state.trump] : []), ...state.discard];
    state.players.forEach(player => all.push(...player.hand));
    state.table.forEach(pair => { all.push(pair.attack); if (pair.defense) all.push(pair.defense); });
    const ids = all.map(card => card && card.id);
    return all.length === 36 && ids.every(Boolean) && new Set(ids).size === 36;
  } catch (error) {
    return false;
  }
}
