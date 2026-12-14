import test from "node:test";
import assert from "node:assert/strict";
import {createGame,makeDeck,beats,legalAttacks,legalDefenses,playAttack,playDefense,canTransfer,transferAttack,takeCards,finishAttack,isStateValid,deckCount} from "./engine.js";

test("36-card deck contains four suits and nine ranks",()=>{
 const cards=makeDeck();assert.equal(cards.length,36);assert.equal(new Set(cards.map(c=>c.id)).size,36);
});
test("game starts with six cards per player and preserves all 36 cards",()=>{
 const game=createGame({players:3});assert.equal(game.players.reduce((n,p)=>n+p.hand.length,0),18);assert.equal(deckCount(game),18);assert.equal(isStateValid(game),true);
});
test("same-suit higher card and trump beat correctly",()=>{
 const game=createGame({players:2});game.trump={suit:"♠",rank:6};
 assert.equal(beats(game,{suit:"♥",rank:6},{suit:"♥",rank:7}),true);
 assert.equal(beats(game,{suit:"♥",rank:7},{suit:"♥",rank:6}),false);
 assert.equal(beats(game,{suit:"♥",rank:14},{suit:"♠",rank:6}),true);
 assert.equal(beats(game,{suit:"♠",rank:14},{suit:"♥",rank:14}),false);
});
test("a second attack is constrained to ranks already on the table",()=>{
 const game=createGame({players:2});const attacker=game.attacker;const first=game.players[attacker].hand[0];
 playAttack(game,attacker,first.id);
 const ranks=new Set([first.rank]);
 game.phase="attack";
 const legal=legalAttacks(game,attacker);
 assert.equal(legal.every(card=>ranks.has(card.rank)),true);
});
test("defending removes one card and closes the selected pair",()=>{
 const game=createGame({players:2});const attacker=game.attacker,defender=game.defender;
 const attackCard=game.players[attacker].hand[0];playAttack(game,attacker,attackCard.id);
 const pair=game.table[0];const candidate=game.players[defender].hand.find(c=>beats(game,pair.attack,c));
 if(candidate){assert.equal(legalDefenses(game,defender,0).some(x=>x.card.id===candidate.id),true);assert.equal(playDefense(game,defender,candidate.id,0),true);assert.equal(game.table[0].defense.id,candidate.id);}
});
test("taking cards moves attack and defense cards into the defender hand",()=>{
 const game=createGame({players:2});const attacker=game.attacker,defender=game.defender;
 const attackCard=game.players[attacker].hand[0];playAttack(game,attacker,attackCard.id);
 const before=game.players[defender].hand.length;assert.equal(takeCards(game,defender),true);
 assert.equal(game.table.length,0);assert.equal(game.players[defender].hand.length>before,true);assert.equal(isStateValid(game),true);
});
test("completed defense clears the table and advances the attack",()=>{
 const game=createGame({players:2});const attacker=game.attacker,defender=game.defender;
 const card=game.players[attacker].hand[0];playAttack(game,attacker,card.id);
 const beat=game.players[defender].hand.find(c=>beats(game,game.table[0].attack,c));
 if(beat){playDefense(game,defender,beat.id,0);assert.equal(finishAttack(game,attacker),true);assert.equal(game.table.length,0);assert.equal(game.attacker,defender);assert.equal(isStateValid(game),true);}
});
test("Perevodnoy transfers an equal-ranked card to the next defender",()=>{
 const game=createGame({players:3,variant:"perevodnoy"});const attacker=game.attacker,defender=game.defender;
 const attackCard=game.players[attacker].hand[0];playAttack(game,attacker,attackCard.id);
 const next=(defender+1)%3;
 const transfer=game.players[defender].hand.find(c=>c.rank===attackCard.rank);
 if(transfer && next!==attacker){assert.equal(canTransfer(game,defender,transfer.id),true);assert.equal(transferAttack(game,defender,transfer.id),true);assert.equal(game.table.length,2);assert.equal(isStateValid(game),true);}
});
