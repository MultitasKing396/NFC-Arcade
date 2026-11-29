/* TAVLA. — pure rules engine (no DOM, no storage, no dependencies).
 * Points are numbered 0..23. Player 1 moves toward 0; Player 2 toward 23.
 */
export const VERSION = 1;
export const otherPlayer = player => player === 1 ? 2 : 1;

export function createInitialState() {
  const points = Array.from({ length: 24 }, () => [0, 0]);
  const put = (point, player, count) => { points[point][player - 1] = count; };
  put(23, 1, 2); put(12, 1, 5); put(7, 1, 3); put(5, 1, 5);
  put(0, 2, 2); put(11, 2, 5); put(16, 2, 3); put(18, 2, 5);
  return {
    points, bar: [0, 0], borneOff: [0, 0],
    currentPlayer: 1, dice: [], remainingDice: [],
    opening: true, openingRoll: null, winner: null, result: null
  };
}

export function cloneState(state) {
  return {
    ...state,
    points: state.points.map(stack => stack.slice()),
    bar: state.bar.slice(), borneOff: state.borneOff.slice(),
    dice: state.dice.slice(), remainingDice: state.remainingDice.slice(),
    openingRoll: state.openingRoll ? { ...state.openingRoll } : null
  };
}

export function rollDice(random = Math.random) {
  return [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)];
}

export function startOpening(state, roll1, roll2) {
  if (roll1 === roll2) return { ...cloneState(state), openingRoll: { roll1, roll2, tied: true } };
  const next = cloneState(state);
  next.currentPlayer = roll1 > roll2 ? 1 : 2;
  next.opening = false;
  next.openingRoll = { roll1, roll2, tied: false };
  next.dice = [];
  next.remainingDice = [];
  return next;
}

export function beginTurn(state, dice) {
  if (!Array.isArray(dice) || dice.length !== 2 || dice.some(n => !Number.isInteger(n) || n < 1 || n > 6)) {
    throw new Error('Ungültiger Würfelwurf.');
  }
  const next = cloneState(state);
  next.dice = dice.slice();
  next.remainingDice = dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice();
  next.winner = null;
  next.result = null;
  return next;
}

const ownCount = (state, point, player) => state.points[point][player - 1];
const enemyCount = (state, point, player) => state.points[point][otherPlayer(player) - 1];

export function isInHomeBoard(state, player) {
  const start = player === 1 ? 0 : 18;
  const end = player === 1 ? 5 : 23;
  for (let p = 0; p < 24; p++) {
    if (p >= start && p <= end) continue;
    if (ownCount(state, p, player) > 0) return false;
  }
  return state.bar[player - 1] === 0;
}

function destinationFor(player, from, die) {
  return player === 1 ? from - die : from + die;
}

function canBearOff(state, player, from, die) {
  if (!isInHomeBoard(state, player)) return false;
  if (player === 1) {
    const distance = from + 1;
    if (die === distance) return true;
    if (die < distance) return false;
    for (let p = from + 1; p <= 5; p++) if (ownCount(state, p, player) > 0) return false;
    return true;
  }
  const distance = 24 - from;
  if (die === distance) return true;
  if (die < distance) return false;
  for (let p = 18; p < from; p++) if (ownCount(state, p, player) > 0) return false;
  return true;
}

function applySingle(state, player, from, die) {
  const next = cloneState(state);
  const idx = player - 1;
  let to;
  if (from === 'bar') {
    if (next.bar[idx] <= 0) return null;
    to = player === 1 ? 24 - die : die - 1;
  } else {
    if (!Number.isInteger(from) || from < 0 || from > 23 || ownCount(next, from, player) <= 0) return null;
    to = destinationFor(player, from, die);
  }

  if (from !== 'bar' && (to < 0 || to > 23)) {
    if (!canBearOff(next, player, from, die)) return null;
    next.points[from][idx]--;
    next.borneOff[idx]++;
    return { state: next, move: { from, to: 'off', die } };
  }

  if (to < 0 || to > 23 || enemyCount(next, to, player) >= 2) return null;
  if (from === 'bar') next.bar[idx]--;
  else next.points[from][idx]--;

  const enemy = otherPlayer(player) - 1;
  if (next.points[to][enemy] === 1) {
    next.points[to][enemy] = 0;
    next.bar[enemy]++;
  }
  next.points[to][idx]++;
  return { state: next, move: { from, to, die } };
}

function availableMovesForDie(state, player, die) {
  const moves = [];
  if (state.bar[player - 1] > 0) {
    const result = applySingle(state, player, 'bar', die);
    if (result) moves.push(result);
    return moves;
  }
  for (let from = 0; from < 24; from++) {
    if (ownCount(state, from, player) > 0) {
      const result = applySingle(state, player, from, die);
      if (result) moves.push(result);
    }
  }
  return moves;
}

function stateKey(state, dice) {
  return JSON.stringify([state.points, state.bar, state.borneOff, dice]);
}

export function legalTurnSequences(state, dice = state.remainingDice) {
  if (!Array.isArray(dice) || dice.length === 0) return [];
  const player = state.currentPlayer;
  const results = [];
  const visit = (current, remaining, moves) => {
    if (!remaining.length || current.borneOff[player - 1] === 15) {
      results.push({ state: current, moves });
      return;
    }
    let advanced = false;
    const tried = new Set();
    for (let i = 0; i < remaining.length; i++) {
      const die = remaining[i];
      if (tried.has(die)) continue;
      tried.add(die);
      const options = availableMovesForDie(current, player, die);
      for (const option of options) {
        advanced = true;
        const rest = remaining.slice();
        rest.splice(i, 1);
        visit(option.state, rest, moves.concat(option.move));
      }
    }
    if (!advanced) results.push({ state: current, moves });
  };

  visit(cloneState(state), dice.slice(), []);
  if (!results.length) return [];
  const maxUsed = Math.max(...results.map(r => r.moves.length));
  let filtered = results.filter(r => r.moves.length === maxUsed);
  if (dice.length === 2 && dice[0] !== dice[1] && maxUsed === 1) {
    const playable = new Set(filtered.flatMap(r => r.moves.map(m => m.die)));
    if (playable.size === 1) {
      const higher = Math.max(dice[0], dice[1]);
      if (playable.has(higher)) filtered = filtered.filter(r => r.moves[0].die === higher);
    }
  }
  const unique = new Map();
  for (const result of filtered) {
    const key = result.moves.map(m => `${m.from}:${m.to}:${m.die}`).join('|');
    unique.set(key, result);
  }
  return [...unique.values()];
}

export function legalDestinations(state, from, die) {
  return availableMovesForDie(state, state.currentPlayer, die)
    .filter(x => x.move.from === from)
    .map(x => x.move.to);
}

export function finishTurn(state) {
  const next = cloneState(state);
  next.currentPlayer = otherPlayer(next.currentPlayer);
  next.dice = [];
  next.remainingDice = [];
  return next;
}

export function applyTurnSequence(state, sequence) {
  if (!sequence || !Array.isArray(sequence.moves)) throw new Error('Ungültige Zugfolge.');
  const legal = legalTurnSequences(state, state.remainingDice);
  const signature = moves => moves.map(m => `${m.from}:${m.to}:${m.die}`).join('|');
  const selected = legal.find(item => signature(item.moves) === signature(sequence.moves));
  if (!selected) throw new Error('Dieser Zug ist nicht erlaubt.');
  const next = cloneState(selected.state);
  next.remainingDice = [];
  if (next.borneOff[next.currentPlayer - 1] === 15) {
    next.winner = next.currentPlayer;
    const loser = otherPlayer(next.currentPlayer);
    const loserOff = next.borneOff[loser - 1];
    const loserInWinnerHome = next.points
      .slice(next.currentPlayer === 1 ? 0 : 18, next.currentPlayer === 1 ? 6 : 24)
      .some(stack => stack[loser - 1] > 0);
    const loserOnBar = next.bar[loser - 1] > 0;
    next.result = loserOff > 0 ? 1 : (loserOnBar || loserInWinnerHome ? 3 : 2);
  }
  return next;
}

export function getLegalTurns(state) {
  return legalTurnSequences(state, state.remainingDice);
}

export function legalNextMoves(state) {
  const turns = legalTurnSequences(state, state.remainingDice);
  const player = state.currentPlayer;
  const unique = new Map();
  for (const turn of turns) {
    const move = turn.moves[0];
    if (!move) continue;
    const result = applySingle(state, player, move.from, move.die);
    if (result) unique.set(`${move.from}:${move.to}:${move.die}`, result);
  }
  return [...unique.values()];
}

export function playLegalMove(state, from, die) {
  const legal = legalNextMoves(state);
  const chosen = legal.find(item => item.move.from === from && item.move.die === die);
  if (!chosen) return null;
  const next = chosen.state;
  const remaining = next.remainingDice.slice();
  const index = remaining.indexOf(die);
  if (index >= 0) remaining.splice(index, 1);
  next.remainingDice = remaining;
  if (next.borneOff[next.currentPlayer - 1] === 15) {
    next.winner = next.currentPlayer;
    const loser = otherPlayer(next.currentPlayer);
    const loserOff = next.borneOff[loser - 1];
    const winnerHomeStart = next.currentPlayer === 1 ? 0 : 18;
    const winnerHomeEnd = next.currentPlayer === 1 ? 5 : 23;
    const loserInWinnerHome = next.points
      .slice(winnerHomeStart, winnerHomeEnd + 1)
      .some(stack => stack[loser - 1] > 0);
    next.result = loserOff > 0 ? 1 : (next.bar[loser - 1] > 0 || loserInWinnerHome ? 3 : 2);
    next.remainingDice = [];
  }
  return next;
}
