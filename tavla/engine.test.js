import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, beginTurn, legalTurnSequences, startOpening, rollDice, playLegalMove } from './engine.js';

test('classic initial setup contains 15 checkers per player', () => {
  const state = createInitialState();
  for (const player of [1, 2]) {
    const onBoard = state.points.reduce((sum, point) => sum + point[player - 1], 0);
    assert.equal(onBoard + state.bar[player - 1] + state.borneOff[player - 1], 15);
  }
  assert.equal(state.points[23][0], 2);
  assert.equal(state.points[12][0], 5);
  assert.equal(state.points[7][0], 3);
  assert.equal(state.points[5][0], 5);
});

test('opening tie does not select a starting player', () => {
  const state = startOpening(createInitialState(), 4, 4);
  assert.equal(state.opening, true);
  assert.equal(state.openingRoll.tied, true);
});

test('opening winner starts with both opening dice', () => {
  const state = startOpening(createInitialState(), 6, 2);
  assert.equal(state.currentPlayer, 1);
  assert.equal(state.opening, false);
  assert.deepEqual(state.dice, [6, 2]);
  assert.deepEqual(state.remainingDice, [6, 2]);
  const secondWins = startOpening(createInitialState(), 2, 6);
  assert.equal(secondWins.currentPlayer, 2);
  assert.deepEqual(secondWins.remainingDice, [2, 6]);
});

test('doubles provide four moves and regular rolls provide two dice', () => {
  const initial = createInitialState();
  assert.equal(beginTurn(initial, [3, 3]).remainingDice.length, 4);
  assert.deepEqual(beginTurn(initial, [2, 5]).remainingDice, [2, 5]);
});

test('legal turn generator always uses the maximum number of playable dice', () => {
  const state = beginTurn(createInitialState(), [1, 2]);
  const turns = legalTurnSequences(state);
  assert.ok(turns.length > 0);
  const max = Math.max(...turns.map(turn => turn.moves.length));
  assert.ok(turns.every(turn => turn.moves.length === max));
});

test('dice generator always returns two values from one to six', () => {
  for (let i = 0; i < 100; i++) {
    const dice = rollDice();
    assert.equal(dice.length, 2);
    assert.ok(dice.every(value => Number.isInteger(value) && value >= 1 && value <= 6));
  }
});

test('higher die is mandatory when only one of two dice can be used', () => {
  const state = createInitialState();
  state.points = Array.from({ length: 24 }, () => [0, 0]);
  state.points[3][0] = 1;
  state.points[0][1] = 2;
  state.borneOff = [14, 13];
  const rolled = beginTurn(state, [1, 2]);
  const turns = legalTurnSequences(rolled);
  assert.ok(turns.length > 0);
  assert.ok(turns.every(turn => turn.moves.length === 1));
  assert.ok(turns.every(turn => turn.moves[0].die === 2));
});

test('checkers on the bar must enter before other checkers move', () => {
  const state = createInitialState();
  state.bar[0] = 1;
  const rolled = beginTurn(state, [1, 2]);
  const moves = legalTurnSequences(rolled).flatMap(turn => turn.moves);
  assert.ok(moves.length > 0);
  assert.ok(legalTurnSequences(rolled).every(turn => turn.moves[0]?.from === 'bar'));
});

test('a lone opposing checker is hit and sent to the bar', () => {
  const { points, bar, borneOff } = createInitialState();
  const state = createInitialState();
  state.points = Array.from({ length: 24 }, () => [0, 0]);
  state.points[5][0] = 1;
  state.points[3][1] = 1;
  state.borneOff = [14, 14];
  const rolled = beginTurn(state, [2, 4]);
  const next = playLegalMove(rolled, 5, 2);
  assert.equal(next.points[3][0], 1);
  assert.equal(next.points[3][1], 0);
  assert.equal(next.bar[1], 1);
});
