import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame, wheelStatus, lastChipOnTrayWheel } from '../src/engine/index.js';
import { columnGeometry, miniGeometry, playTurn, press, wiggle, putChip, trayChip, ofType } from './helpers.js';
import { loadGeometryFile } from '../src/engine/load-node.js';

// Player 1 has nine chips in the tray (in order) and the last one in wheel 5.
function lastChipSetup(game) {
  for (const n of [1, 2, 3, 4, 5]) trayChip(game, 'p1c1n' + n);
  for (const n of [1, 2, 3, 4]) trayChip(game, 'p1c2n' + n);
  putChip(game, 'p1c2n5', 5, 2); // slot 2 of wheel 5 is at 144, the exit is at 120
}

test('turn flow: select a wheel, turn it, end the turn', () => {
  const game = createGame({ geometry: columnGeometry() });
  assert.equal(game.currentPlayer, 1);
  assert.deepEqual(game.legalWheels(), [1, 2, 3, 4, 5]);
  assert.equal(game.turn('right').reason, 'no_wheel_selected');
  assert.equal(game.selectWheel(6).reason, 'no_such_wheel');
  assert.equal(game.selectWheel(0).reason, 'no_such_wheel');
  assert.equal(game.endTurn().reason, 'must_turn_first');

  const sel = game.selectWheel(4);
  assert.deepEqual(sel.events, [{ type: 'wheel_selected', player: 1, wheel: 4, penalty: false }]);
  assert.equal(game.endTurn().reason, 'must_turn_first'); // selecting is not turning
  assert.equal(game.selectWheel(3).ok, true); // changing your mind before turning is fine
  assert.equal(game.turn('up').reason, 'bad_direction');

  const r = game.turn('right');
  assert.equal(r.ok, true);
  assert.equal(ofType(r.events, 'wheel_rotated').length, 15); // 15 sub-steps of 1 degree
  assert.deepEqual(r.events[0], { type: 'wheel_rotated', wheel: 3, delta: 1, angle: 1 });
  assert.equal(game.getState().wheels[2], 15);

  // Only one wheel per turn.
  assert.equal(game.selectWheel(2).reason, 'wheel_already_turned');
  assert.equal(game.selectWheel(3).ok, true);

  // Reversing and turning on as often as wished.
  press(game, 'left', 3);
  assert.equal(game.getState().wheels[2], 330);

  const end = game.endTurn();
  assert.deepEqual(end.events, [
    { type: 'turn_ended', player: 1, wheel: 3, turnNumber: 1 },
    { type: 'turn_started', player: 2, turnNumber: 2 },
  ]);
  assert.equal(game.currentPlayer, 2);
});

// The hand-made column geometry keeps its own steps (15 and 12). The shipped
// presets use 10 and 9, see the next test.
test('key steps come from the geometry: here 15 degrees for wheels 1 to 4, 12 for wheel 5', () => {
  const game = createGame({ geometry: columnGeometry(), mode: 'solo' });
  for (const [wheel, step] of [[1, 15], [2, 15], [3, 15], [4, 15], [5, 12]]) {
    game.selectWheel(wheel);
    const r = game.turn('right');
    assert.equal(ofType(r.events, 'wheel_rotated').length, step);
    assert.equal(game.getState().wheels[wheel - 1], step);
    game.endTurn();
  }
});

// Was 10 degrees for wheels 1 to 4 and 9 for wheel 5: the owner asked for finer steps.
test('shipped presets: one key press turns every wheel by 6 degrees', () => {
  const { file } = loadGeometryFile();
  for (const [name, preset] of Object.entries(file.presets)) {
    const game = createGame({ geometry: preset, geometryName: name, mode: 'solo' });
    assert.deepEqual(game.geometryWarnings, [], name);
    for (const [wheel, step] of [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6]]) {
      game.selectWheel(wheel);
      const r = game.turn('right');
      assert.equal(ofType(r.events, 'wheel_rotated').length, step, name + ' wheel ' + wheel);
      assert.equal(game.getState().wheels[wheel - 1], step);
      // A whole number of steps per slot pitch: 60, 20, 30, 15 and 12.
      assert.equal((360 / preset.wheels[wheel - 1].slotCount) % step, 0);
      game.endTurn();
    }
  }
});

test('the wheel the opponent just turned is locked', () => {
  const game = createGame({ geometry: columnGeometry() });
  wiggle(game, 3); // player 1
  assert.deepEqual(game.legalWheels(), [1, 2, 4, 5]);
  const locked = game.wheelStatuses().find((s) => s.wheel === 3);
  assert.deepEqual(locked, { wheel: 3, legal: false, reason: 'opponent_just_turned', penalty: false });
  const refused = game.selectWheel(3);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, 'opponent_just_turned');
  assert.deepEqual(game.exportLog().actions.filter((a) => a.player === 2), []); // refused moves are not logged

  wiggle(game, 1); // player 2
  // Player 1 may turn wheel 3 again (their own last wheel), but not wheel 1.
  assert.deepEqual(game.legalWheels(), [2, 3, 4, 5]);
  wiggle(game, 3);
  assert.deepEqual(game.legalWheels(), [1, 2, 4, 5]);
});

test('wheel 5 exception: with your last chip in wheel 5 you may turn it after the opponent', () => {
  const game = createGame({ geometry: columnGeometry() });
  lastChipSetup(game);
  assert.equal(lastChipOnTrayWheel(game.board, game.state, 1), true);
  wiggle(game, 1); // player 1
  wiggle(game, 5); // player 2 turns wheel 5
  assert.equal(game.currentPlayer, 1);
  assert.deepEqual(game.legalWheels(), [1, 2, 3, 4, 5]);
  assert.equal(game.selectWheel(5).ok, true);
  // Two steps left bring the chip from 144 to the exit at 120: player 1 finishes.
  const events = press(game, 'left', 2);
  assert.deepEqual(game.result, { winner: 1, loser: 2, reason: 'finished' });
  assert.deepEqual(ofType(events, 'win'), [{ type: 'win', player: 1, reason: 'finished' }]);
});

test('wheel 5 exception does not apply with more than one chip left, or on other wheels', () => {
  const game = createGame({ geometry: columnGeometry() });
  for (const n of [1, 2, 3, 4, 5]) trayChip(game, 'p1c1n' + n);
  for (const n of [1, 2, 3]) trayChip(game, 'p1c2n' + n);
  putChip(game, 'p1c2n4', 5, 2);
  putChip(game, 'p1c2n5', 5, 3); // two chips left, both in wheel 5
  assert.equal(lastChipOnTrayWheel(game.board, game.state, 1), false);
  wiggle(game, 1);
  wiggle(game, 5);
  assert.deepEqual(game.legalWheels(), [1, 2, 3, 4]);
  assert.equal(game.selectWheel(5).reason, 'opponent_just_turned');

  // Last chip, but it sits in wheel 4: no exception for wheel 4 or wheel 5.
  const other = createGame({ geometry: columnGeometry() });
  lastChipSetup(other);
  putChip(other, 'p1c2n5', 4, 1);
  assert.equal(lastChipOnTrayWheel(other.board, other.state, 1), false);
  other.state.lastTurn = { player: 2, wheel: 4 };
  assert.equal(wheelStatus(other.board, other.state, other.rules, 1, 4).legal, false);
  other.state.lastTurn = { player: 2, wheel: 5 };
  assert.equal(wheelStatus(other.board, other.state, other.rules, 1, 5).legal, false);
});

test('three-in-a-row limit is off by default', () => {
  const game = createGame({ geometry: columnGeometry() });
  for (let i = 0; i < 5; i++) {
    wiggle(game, 3); // player 1, always wheel 3
    wiggle(game, 1); // player 2, always wheel 1
  }
  assert.deepEqual(game.legalWheels(), [2, 3, 4, 5]);
});

test('optional three-in-a-row limit blocks a fourth turn of the same wheel', () => {
  const game = createGame({ geometry: columnGeometry(), threeInARowLimit: true });
  for (let i = 0; i < 3; i++) {
    assert.ok(game.legalWheels().includes(3));
    wiggle(game, 3); // player 1
    wiggle(game, 1); // player 2
  }
  // Player 1 has turned wheel 3 three times in a row. Wheel 1 is locked by the opponent rule.
  assert.deepEqual(game.legalWheels(), [2, 4, 5]);
  assert.equal(game.selectWheel(3).reason, 'three_in_a_row');
  assert.equal(game.selectWheel(1).reason, 'opponent_just_turned');
  wiggle(game, 2); // player 1 breaks the row
  // Player 2 has also turned wheel 1 three times.
  assert.equal(game.selectWheel(1).reason, 'three_in_a_row');
  wiggle(game, 4);
  // After another wheel in between, wheel 3 is free again for player 1.
  assert.ok(game.legalWheels().includes(3));
  wiggle(game, 3);
  wiggle(game, 1);
});

test('classic penalty is off by default: the mistaken turn is blocked', () => {
  const game = createGame({ geometry: columnGeometry() });
  assert.equal(game.setup.classicPenalty, false);
  wiggle(game, 2);
  assert.equal(game.selectWheel(2).ok, false);
});

test('optional classic penalty: the mistaken turn is allowed and costs the next turn', () => {
  const game = createGame({ geometry: columnGeometry(), classicPenalty: true });
  wiggle(game, 2); // player 1
  // Player 2 turns the same wheel by mistake.
  assert.deepEqual(game.legalWheels(), [1, 3, 4, 5]); // legalWheels lists penalty-free wheels only
  assert.deepEqual(game.wheelStatuses().find((s) => s.wheel === 2), {
    wheel: 2,
    legal: true,
    reason: 'opponent_just_turned',
    penalty: true,
  });
  const sel = game.selectWheel(2);
  assert.equal(sel.ok, true);
  assert.equal(sel.events[0].penalty, true);
  press(game, 'right', 1);
  const end = game.endTurn();
  assert.deepEqual(ofType(end.events, 'penalty'), [{ type: 'penalty', player: 2, wheel: 2 }]);
  assert.equal(game.currentPlayer, 1);

  // Player 1 plays, then player 2 misses a turn and player 1 plays again.
  const events = wiggle(game, 4);
  assert.deepEqual(ofType(events, 'turn_skipped'), [{ type: 'turn_skipped', player: 2 }]);
  assert.equal(game.currentPlayer, 1);
  // The previous turn was player 1's own, so no wheel is locked now.
  assert.deepEqual(game.legalWheels(), [1, 2, 3, 4, 5]);
  wiggle(game, 4);
  // The penalty is used up: player 2 is back.
  assert.equal(game.currentPlayer, 2);
  assert.deepEqual(game.legalWheels(), [1, 2, 3, 5]);
});

test('classic penalty: no penalty when the player picks another wheel before turning', () => {
  const game = createGame({ geometry: columnGeometry(), classicPenalty: true });
  wiggle(game, 2);
  assert.equal(game.selectWheel(2).events[0].penalty, true);
  assert.equal(game.selectWheel(5).events[0].penalty, false);
  press(game, 'right', 1);
  const end = game.endTurn();
  assert.deepEqual(ofType(end.events, 'penalty'), []);
  wiggle(game, 1);
  assert.equal(game.currentPlayer, 2);
});

test('with no wheel left to turn, the turn may be ended without turning', () => {
  // One-wheel board: after the opponent turned the only wheel, nothing is legal.
  const g = miniGeometry();
  g.wheels.pop();
  g.links = [];
  g.linkOverrides = {};
  g.trayWheel = 1;
  const game = createGame({ geometry: g });
  wiggle(game, 1);
  assert.deepEqual(game.legalWheels(), []);
  const end = game.endTurn();
  assert.equal(end.ok, true);
  assert.deepEqual(end.events[0], { type: 'turn_ended', player: 2, wheel: null, turnNumber: 2 });
  assert.deepEqual(game.legalWheels(), [1]);
});

test('no action is accepted after the game is over', () => {
  const game = createGame({ geometry: miniGeometry(), startingOrder: '5-4-3-2-1' });
  playTurn(game, 1, [['left', 12]]);
  playTurn(game, 2, [['right', 12]]);
  assert.equal(game.isOver, true);
  assert.equal(game.selectWheel(1).reason, 'game_over');
  assert.equal(game.turn('left').reason, 'game_over');
  assert.equal(game.endTurn().reason, 'game_over');
  assert.deepEqual(game.legalWheels(), []);
});
