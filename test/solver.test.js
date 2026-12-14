// The shipped geometry must be playable: chips can be walked to the tray with
// the keys of the game. This is the one place where tests use the placeholder
// values of config/geometry.json on purpose. If a geometry change makes the
// greedy planner fail, look at the game by hand before blaming the geometry.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { loadPreset } from '../src/engine/load-node.js';
import { keysToTray, playKeys, trayInOrder } from '../scripts/solver.js';
import { ofType } from './helpers.js';

const { name, preset } = loadPreset();
const solo = (options = {}) => createGame({ geometry: preset, geometryName: name, mode: 'solo', ...options });

test('shipped geometry: one chip can be walked from the chute to the tray by key presses', () => {
  const game = solo();
  const plan = keysToTray(game, 1);
  assert.equal(plan.trayCount, 1);
  assert.ok(plan.keys.length > 0 && plan.keys.every((k) => /^([1-5]|Enter|ArrowLeft|ArrowRight)$/.test(k)));
  assert.equal(playKeys(game, plan.keys), true, 'the engine accepts every key');
  const side = game.state.sides[0];
  assert.equal(side.tray.length, 1);
  assert.equal(game.chips[side.tray[0]].number, 1);
  assert.equal(game.isOver, false);
  // The chip went down wheel by wheel, starting in a chute and ending in the tray.
  const path = ofType(game.events(), 'chip_moved').filter((e) => e.chip === side.tray[0]);
  assert.equal(path[0].from.type, 'chute');
  assert.equal(path[0].to.wheel, 1);
  assert.equal(path[path.length - 1].from.wheel, 5);
  assert.equal(path[path.length - 1].to.type, 'tray');
});

test('shipped geometry: a whole solo game can be won under the standard rules', () => {
  const game = solo();
  const plan = keysToTray(game, 10);
  assert.equal(plan.trayCount, 10);
  assert.equal(playKeys(game, plan.keys), true);
  assert.deepEqual(game.result, { winner: 1, loser: null, reason: 'finished' });
  assert.equal(trayInOrder(game.state, game.chips), true);
});

test('shipped geometry: with order 5-4-3-2-1 the first chip to arrive loses the game', () => {
  const game = solo({ startingOrder: '5-4-3-2-1' });
  const plan = keysToTray(game, 1, { keepOrder: false });
  assert.equal(plan.trayCount, 1);
  assert.equal(playKeys(game, plan.keys), true);
  assert.deepEqual(game.result, { winner: null, loser: 1, reason: 'wrong_order' });
  assert.equal(ofType(game.events(), 'loss').length, 1);
});

test('shipped geometry: the reverse order can still be won by holding chips back', () => {
  const game = solo({ startingOrder: '5-4-3-2-1' });
  const plan = keysToTray(game, 10);
  assert.equal(plan.trayCount, 10);
  assert.equal(playKeys(game, plan.keys), true);
  assert.equal(game.result.winner, 1);
});

test('planner: continues from the middle of a turn', () => {
  const game = solo();
  game.selectWheel(1);
  game.turn('left');
  const plan = keysToTray(game, 1);
  assert.equal(plan.trayCount, 1);
  assert.equal(playKeys(game, plan.keys), true);
  assert.equal(game.state.sides[0].tray.length, 1);
});
