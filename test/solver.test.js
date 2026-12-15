// The shipped geometries must be playable: chips can be walked to the tray
// with the keys of the game. This is one of the places where tests use the
// values of config/geometry.json on purpose. Every preset of the file is
// checked (at first there was only best_estimate): a preset may only be the
// shipped default when the planner wins a standard solo game with it for the
// orders 1-2-3-4-5 and 5-4-3-2-1. If a geometry change makes the greedy
// planner fail, look at the game by hand before blaming the geometry.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { keysToTray, playKeys, trayInOrder } from '../scripts/solver.js';
import { ofType } from './helpers.js';

const { file } = loadGeometryFile();

// The balanced presets are diagram_3 with other side offsets (balance search
// of the lab), so a solo game on them plays as on diagram_3.
test('every preset is checked, and the default is one of them', () => {
  assert.deepEqual(Object.keys(file.presets), ['best_estimate', 'diagram_3', 'balanced_1', 'balanced_2', 'balanced_3']);
  assert.ok(file.default in file.presets);
});

for (const [name, preset] of Object.entries(file.presets)) {
  const solo = (options = {}) => createGame({ geometry: preset, geometryName: name, mode: 'solo', ...options });

  test(name + ': one chip can be walked from the chute to the tray by key presses', () => {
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

  test(name + ': a whole solo game can be won under the standard rules', () => {
    const game = solo();
    const plan = keysToTray(game, 10);
    assert.equal(plan.trayCount, 10);
    assert.equal(playKeys(game, plan.keys), true);
    assert.deepEqual(game.result, { winner: 1, loser: null, reason: 'finished' });
    assert.equal(trayInOrder(game.state, game.chips), true);
  });

  test(name + ': with order 5-4-3-2-1 the first chip to arrive loses the game', () => {
    const game = solo({ startingOrder: '5-4-3-2-1' });
    const plan = keysToTray(game, 1, { keepOrder: false });
    assert.equal(plan.trayCount, 1);
    assert.equal(playKeys(game, plan.keys), true);
    assert.deepEqual(game.result, { winner: null, loser: 1, reason: 'wrong_order' });
    assert.equal(ofType(game.events(), 'loss').length, 1);
  });

  test(name + ': the reverse order can still be won by holding chips back', () => {
    const game = solo({ startingOrder: '5-4-3-2-1' });
    const plan = keysToTray(game, 10);
    assert.equal(plan.trayCount, 10);
    assert.equal(playKeys(game, plan.keys), true);
    assert.equal(game.result.winner, 1);
  });

  test(name + ': planner continues from the middle of a turn', () => {
    const game = solo();
    game.selectWheel(1);
    game.turn('left');
    const plan = keysToTray(game, 1);
    assert.equal(plan.trayCount, 1);
    assert.equal(playKeys(game, plan.keys), true);
    assert.equal(game.state.sides[0].tray.length, 1);
  });
}
