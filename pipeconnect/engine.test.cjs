'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: 'engine.js' });
const engine = sandbox.PipeEngine;

test('all 100 deterministic levels have a verified solution', () => {
  const result = engine.verifyAll();
  assert.equal(result.ok, true, JSON.stringify(result.failures));
  assert.equal(result.total, 100);
  assert.deepEqual(Array.from(result.failures), []);
});

test('campaign contains five worlds with twenty levels each', () => {
  assert.equal(engine.WORLDS.length, 5);
  for (let world = 1; world <= 5; world++) {
    for (let local = 1; local <= 20; local++) {
      const level = engine.getLevel((world - 1) * 20 + local);
      assert.equal(level.world, world);
      assert.equal(level.local, local);
    }
  }
});

test('advanced campaign includes branches, pumps, valves and multiple streams', () => {
  const levels = Array.from({ length: 60 }, (_, i) => engine.getLevel(i + 41));
  assert.ok(levels.some(level => level.homeBoard.some(tile => tile && tile.kind === 'junction')));
  assert.ok(levels.some(level => level.homeBoard.some(tile => tile && tile.kind === 'cap')));
  assert.ok(levels.some(level => level.initialBoard.some(tile => tile && tile.kind === 'pump' && !tile.active)));
  assert.ok(levels.some(level => level.homeBoard.some(tile => tile && tile.kind === 'valve')));
  assert.ok(levels.some(level => level.streams >= 2));
  assert.equal(engine.getLevel(100).streams, 3);
});

test('rotation and adjacent movement update the move counter', () => {
  const level = engine.getLevel(1);
  const session = engine.newSession(level);
  const from = session.board.findIndex(tile => tile && tile.movable && !tile.fixed);
  assert.notEqual(from, -1);
  assert.equal(engine.applyRotate(session, from), true);
  assert.equal(session.moves, 1);

  let move = null;
  for (let i = 0; i < session.board.length && !move; i++) {
    const tile = session.board[i];
    if (!tile || !tile.movable || tile.fixed) continue;
    for (const dir of engine.DIRS) {
      const target = engine.coordsToIndex(level.size,
        engine.coords(level.size, i).row + dir.dr,
        engine.coords(level.size, i).col + dir.dc);
      if (target >= 0 && session.board[target] === null) {
        move = { from: i, to: target };
        break;
      }
    }
  }
  assert.ok(move, 'Level 1 needs at least one legal adjacent slide');
  assert.equal(engine.applyMove(session, move.from, move.to, level.size), true);
  assert.equal(session.moves, 2);
  assert.equal(session.board[move.from], null);
  assert.ok(session.board[move.to]);
});

test('non-adjacent pipe movement is rejected', () => {
  const level = engine.getLevel(1);
  const session = engine.newSession(level);
  const from = session.board.findIndex(tile => tile && tile.movable && !tile.fixed);
  const to = session.board.findIndex((tile, index) =>
    tile === null && !engine.adjacent(from, index, level.size));
  assert.notEqual(from, -1);
  assert.notEqual(to, -1);
  assert.equal(engine.applyMove(session, from, to, level.size), false);
  assert.equal(session.moves, 0);
});

test('inactive pumps require an explicit activation action', () => {
  let selected = null, level = null;
  for (let id = 61; id <= 80 && !selected; id++) {
    const candidate = engine.getLevel(id);
    const index = candidate.initialBoard.findIndex(tile => tile && tile.kind === 'pump' && !tile.active);
    if (index >= 0) { level = candidate; selected = index; }
  }
  assert.ok(level, 'Pressure Citadel contains a pump level');
  const session = engine.newSession(level);
  assert.equal(session.board[selected].active, false);
  assert.equal(engine.activatePump(session, selected), true);
  assert.equal(session.board[selected].active, true);
  assert.equal(session.moves, 1);
});

test('star thresholds are stable and monotonic', () => {
  assert.equal(engine.starsFor(12, 12), 3);
  assert.equal(engine.starsFor(18, 12), 2);
  assert.equal(engine.starsFor(19, 12), 1);
});