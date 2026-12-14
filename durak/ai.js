import {legalAttacks, legalDefenses, openPairs, canTransfer, deckCount, rankText} from "./engine.js";

const cardCost = (card, trumpSuit) => {
  const trump = card.suit === trumpSuit;
  return card.rank + (trump ? 32 : 0);
};

function strongestOnTable(state) {
  return state.table.reduce((sum,pair) => sum + pair.attack.rank + (pair.defense ? pair.defense.rank : 0), 0);
}

export function chooseAction(state, playerIndex) {
  const player = state.players[playerIndex];
  const difficulty = state.difficulty;
  const cautious = difficulty === "hard";
  if (state.phase === "attack") {
    const playable = legalAttacks(state, playerIndex);
    if (!state.table.length) {
      if (!playable.length) return {type:"finish"};
      playable.sort((a,b) => cardCost(a,state.trump.suit)-cardCost(b,state.trump.suit));
      const preferred = player.personality === "bold" ? playable[playable.length-1] : playable[0];
      return {type:"attack",cardId:preferred.id};
    }
    if (!openPairs(state).length) {
      const playablePairs = playable.filter(card => state.table.length < Math.min(6,state.attackLimit));
      if (playablePairs.length) {
        const cheapest = playablePairs.slice().sort((a,b)=>cardCost(a,state.trump.suit)-cardCost(b,state.trump.suit))[0];
        const pressure = state.table.length < 2 && deckCount(state) > 8;
        const personalityPush = player.personality === "bold";
        const shouldContinue = player.hand.length > 3 && (pressure || personalityPush || (cautious && Math.random() < 0.18));
        if (shouldContinue && (!cautious || cheapest.suit !== state.trump.suit)) return {type:"attack",cardId:cheapest.id};
      }
      return {type:"finish"};
    }
    return {type:"finish"};
  }

  const open = openPairs(state);
  if (!open.length) return {type:"finish"};
  if (state.variant === "perevodnoy") {
    const transfers = player.hand.filter(card => canTransfer(state,playerIndex,card.id));
    if (transfers.length) {
      transfers.sort((a,b)=>cardCost(a,state.trump.suit)-cardCost(b,state.trump.suit));
      const transfer = transfers[0];
      const next = (playerIndex + 1) % state.players.length;
      const transferChance = player.personality === "bold" ? 0.7 : cautious ? 0.26 : 0.48;
      if (state.players[next].hand.length >= state.table.length + 1 && Math.random() < transferChance) return {type:"transfer",cardId:transfer.id};
    }
  }
  let options = [];
  for (const item of open) {
    const candidates = legalDefenses(state,playerIndex,item.index)
      .sort((a,b)=>cardCost(a.card,state.trump.suit)-cardCost(b.card,state.trump.suit));
    if (!candidates.length) return {type:"take"};
    options.push({pairIndex:item.index, ...candidates[0]});
  }
  options.sort((a,b)=>cardCost(a.card,state.trump.suit)-cardCost(b.card,state.trump.suit));
  const pressure = strongestOnTable(state);
  if (!cautious && player.hand.length <= 2 && pressure < 24 && Math.random() < 0.15) return {type:"take"};
  return {type:"defend",cardId:options[0].card.id,pairIndex:options[0].pairIndex};
}
