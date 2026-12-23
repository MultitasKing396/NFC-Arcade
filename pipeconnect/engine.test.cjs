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

test('all 100 deterministic levels are solvable and start unsolved', () => {
  const result = engine.verifyAll();
  assert.equal(result.ok, true, JSON.stringify(result.failures));
  assert.equal(result.total, 100);
  assert.deepEqual(Array.from(result.failures), []);
  for (let id = 1; id <= 100; id++) {
    const level = engine.getLevel(id);
    assert.equal(engine.inspect(level.initialBoard, level.size, level.streamInfo).solved, false);
    assert.equal(engine.reverseScramble(level).ok, true);
  }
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

test('the difficulty curve introduces larger boards, extra streams, obstacles and branches', () => {
  assert.equal(engine.getLevel(1).size, 5);
  assert.equal(engine.getLevel(5).size, 5);
  assert.equal(engine.getLevel(6).size, 6);
  assert.equal(engine.getLevel(20).streams, 2);
  assert.equal(engine.getLevel(45).streams, 3);
  assert.ok(engine.getLevel(11).blockCells.length > 0);
  assert.ok(engine.getLevel(45).homeBoard.some(tile => tile && tile.kind === 'junction'));
  assert.ok(engine.getLevel(75).homeBoard.some(tile => tile && tile.kind === 'cap'));
  assert.equal(engine.getLevel(100).size, 10);
  assert.equal(engine.getLevel(100).streams, 3);
  assert.ok(engine.getLevel(100).scrambleLog.length > engine.getLevel(1).scrambleLog.length);
});

test('rotating a pipe changes its orientation and increments moves', () => {
  const level = engine.getLevel(1);
  const session = engine.newSession(level);
  const from = session.board.findIndex(tile => tile && tile.movable && !tile.fixed);
  assert.notEqual(from, -1);
  const before = session.board[from].rotation;
  assert.equal(engine.applyRotate(session, from), true);
  assert.equal(session.moves, 1);
  assert.equal(session.board[from].rotation, (before + 1) % 4);
});

test('a pipe can be dragged to any empty cell, including a non-adjacent cell', () => {
  const level = engine.getLevel(1);
  const session = engine.newSession(level);
  const from = session.board.findIndex(tile => tile && tile.movable && !tile.fixed);
  const origin = engine.coords(level.size, from);
  const to = session.board.findIndex((tile, index) => {
    if (tile !== null) return false;
    const target = engine.coords(level.size, index);
    return Math.abs(origin.row - target.row) + Math.abs(origin.col - target.col) > 1;
  });
  assert.notEqual(from, -1);
  assert.notEqual(to, -1);
  assert.equal(engine.applyMove(session, from, to), true);
  assert.equal(session.moves, 1);
  assert.equal(session.board[from], null);
  assert.ok(session.board[to]);
});

test('occupied, blocked and fixed destinations are rejected without changing the board', () => {
  const level = engine.getLevel(1);
  const session = engine.newSession(level);
  const from = session.board.findIndex(tile => tile && tile.movable && !tile.fixed);
  const occupied = session.board.findIndex((tile, index) => tile && index !== from);
  const before = JSON.stringify(session.board);
  assert.equal(engine.applyMove(session, from, occupied), false);
  assert.equal(session.moves, 0);
  assert.equal(JSON.stringify(session.board), before);
  const fixed = session.board.findIndex(tile => tile && tile.fixed);
  assert.equal(engine.applyRotate(session, fixed), false);
});

test('live inspection reports active streams and a solved home network', () => {
  for (const id of [1, 20, 45, 75, 100]) {
    const level = engine.getLevel(id);
    const solved = engine.inspect(level.homeBoard, level.size, level.streamInfo);
    const started = engine.inspect(level.initialBoard, level.size, level.streamInfo);
    assert.equal(solved.solved, true, 'home board should flow on level ' + id);
    assert.equal(solved.leaks.length, 0);
    assert.ok(started.solved === false);
    assert.ok(Array.isArray(started.routes));
    assert.ok(typeof started.message === 'string' && started.message.length > 0);
  }
});

test('undo snapshots preserve the board and move counter', () => {
  const level = engine.getLevel(1);
  const session = engine.newSession(level);
  const before = engine.saveSnapshot(session);
  const from = session.board.findIndex(tile => tile && tile.movable && !tile.fixed);
  assert.equal(engine.applyRotate(session, from), true);
  const snapshot = engine.saveSnapshot(session);
  assert.equal(snapshot.moves, 1);
  assert.notDeepEqual(snapshot.board[from].rotation, before.board[from].rotation);
  assert.equal(before.moves, 0);
});

test('star thresholds are stable and monotonic', () => {
  assert.equal(engine.starsFor(12, 12), 3);
  assert.equal(engine.starsFor(15, 12), 2);
  assert.equal(engine.starsFor(17, 12), 2);
  assert.equal(engine.starsFor(18, 12), 1);
});
