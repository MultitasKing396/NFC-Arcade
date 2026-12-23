import { legalTurnSequences, otherPlayer } from './engine.js';

const pipDistance = (state, player) => {
  let total = 0;
  for (let p = 0; p < 24; p++) {
    const count = state.points[p][player - 1];
    const distance = player === 1 ? p + 1 : 24 - p;
    total += count * distance;
  }
  return total + state.bar[player - 1] * 25;
};

function evaluate(state, player) {
  const opponent = otherPlayer(player);
  let score = 0;
  score += (state.borneOff[player - 1] - state.borneOff[opponent - 1]) * 115;
  score += (state.bar[opponent - 1] - state.bar[player - 1]) * 48;
  score += (pipDistance(state, opponent) - pipDistance(state, player)) * 1.15;

  for (let p = 0; p < 24; p++) {
    const own = state.points[p][player - 1];
    const enemy = state.points[p][opponent - 1];
    if (own >= 2) score += 13 + Math.min(own - 2, 3) * 2;
    if (own === 1) score -= 7;
    if (enemy === 1) score += 8;
  }
  const homeStart = player === 1 ? 0 : 18;
  const homeEnd = player === 1 ? 5 : 23;
  let homeMade = 0;
  for (let p = homeStart; p <= homeEnd; p++) if (state.points[p][player - 1] >= 2) homeMade++;
  score += homeMade * 8;
  return score;
}

function randomChoice(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function chooseComputerTurn(state, difficulty = 3) {
  const turns = legalTurnSequences(state, state.remainingDice);
  if (!turns.length) return null;
  if (difficulty === 1) return randomChoice(turns);

  const ranked = turns.map(turn => ({ turn, value: evaluate(turn.state, state.currentPlayer) }));
  if (difficulty === 2) {
    ranked.sort((a, b) => b.value - a.value);
    return randomChoice(ranked.slice(0, Math.max(1, Math.ceil(ranked.length * 0.65)))).turn;
  }
  if (difficulty === 3) {
    ranked.sort((a, b) => b.value - a.value);
    return randomChoice(ranked.slice(0, Math.max(1, Math.ceil(ranked.length * 0.35)))).turn;
  }

  const opponent = otherPlayer(state.currentPlayer);
  ranked.sort((a,b)=>b.value-a.value);
  const shortlist=ranked.slice(0,12);
  for (const item of shortlist) {
    const replyRolls = [];
    for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) replyRolls.push([a, b]);
    let expectedReply = 0;
    for (const roll of replyRolls) {
      const replyState = {
        ...item.turn.state,
        currentPlayer: opponent,
        remainingDice: roll[0] === roll[1] ? [roll[0], roll[0], roll[0], roll[0]] : roll.slice()
      };
      const replies = legalTurnSequences(replyState, replyState.remainingDice);
      const bestReply = replies.reduce((best, reply) =>
        Math.max(best, evaluate(reply.state, opponent)), -Infinity);
      expectedReply += (Number.isFinite(bestReply)?bestReply:evaluate(replyState,opponent))*(roll[0]===roll[1]?1:2)/36;
    }
    item.value -= expectedReply * (difficulty === 5 ? 0.32 : 0.18);
  }
  shortlist.sort((a, b) => b.value - a.value);
  return shortlist[0].turn;
}
