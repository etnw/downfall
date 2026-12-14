import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame, replay, makeRng, ReplayError, LOG_FORMAT } from '../src/engine/index.js';
import { loadPreset } from '../src/engine/load-node.js';
import { miniGeometry, columnGeometry, miniScript, playScript, playTurn, press, ofType } from './helpers.js';

// Play random legal turns, driven by a seeded generator. Returns the game.
function randomGame(options, seed, maxTurns) {
  const game = createGame(options);
  const rng = makeRng(seed);
  for (let t = 0; t < maxTurns && !game.isOver; t++) {
    const legal = game.legalWheels();
    game.selectWheel(legal[Math.floor(rng() * legal.length)]);
    const presses = 1 + Math.floor(rng() * 30);
    const direction = rng() < 0.5 ? 'left' : 'right';
    for (let i = 0; i < presses && !game.isOver; i++) game.turn(direction);
    if (!game.isOver) game.endTurn();
  }
  return game;
}

test('the log is an ordered list of actions with the player who made them', () => {
  const game = createGame({ geometry: miniGeometry() });
  playTurn(game, 1, [['left', 2], ['right', 1]]);
  playTurn(game, 2, [['right', 1]]);
  assert.deepEqual(game.exportLog().actions, [
    { player: 1, type: 'select', wheel: 1 },
    { player: 1, type: 'turn', direction: 'left' },
    { player: 1, type: 'turn', direction: 'left' },
    { player: 1, type: 'turn', direction: 'right' },
    { player: 1, type: 'end' },
    { player: 2, type: 'select', wheel: 2 },
    { player: 2, type: 'turn', direction: 'right' },
    { player: 2, type: 'end' },
  ]);
});

test('undo steps back to the very start, redo steps forward again', () => {
  const game = createGame({ geometry: miniGeometry() });
  const start = game.getState();
  assert.equal(game.canUndo(), false);
  assert.equal(game.undo().reason, 'nothing_to_undo');
  assert.equal(game.redo().reason, 'nothing_to_redo');

  // Play four turns and remember the state after every single action.
  const states = [start];
  const record = (r) => {
    assert.equal(r.ok, true);
    states.push(game.getState());
  };
  for (const [wheel, moves] of miniScript().slice(0, 4)) {
    record(game.selectWheel(wheel));
    for (const [direction, n] of moves) for (let i = 0; i < n; i++) record(game.turn(direction));
    record(game.endTurn());
  }
  const total = states.length - 1;
  assert.equal(game.exportLog().actions.length, total);
  assert.ok(game.getState().sides[0].tray.length > 0); // chips really moved
  const fullLog = game.exportLog();
  const allEvents = game.events();

  // Undo everything, checking each state on the way.
  for (let i = total - 1; i >= 0; i--) {
    assert.equal(game.undo().ok, true);
    assert.deepEqual(game.getState(), states[i]);
  }
  assert.deepEqual(game.getState(), start);
  assert.equal(game.canUndo(), false);
  assert.deepEqual(game.exportLog().actions, []);
  assert.equal(game.currentPlayer, 1);

  // Redo everything.
  for (let i = 1; i <= total; i++) {
    assert.equal(game.canRedo(), true);
    assert.equal(game.redo().ok, true);
    assert.deepEqual(game.getState(), states[i]);
  }
  assert.equal(game.canRedo(), false);
  assert.deepEqual(game.exportLog(), fullLog);
  assert.deepEqual(game.events(), allEvents);
});

test('undo works across the end of the game', () => {
  const game = createGame({ geometry: miniGeometry(), startingOrder: '5-4-3-2-1' });
  playTurn(game, 1, [['left', 12]]);
  game.selectWheel(2);
  press(game, 'right', 11);
  const before = game.getState();
  press(game, 'right', 1); // the losing step
  assert.equal(game.isOver, true);
  assert.equal(game.undo().ok, true);
  assert.equal(game.isOver, false);
  assert.deepEqual(game.getState(), before);
  // Choose differently: turn back instead.
  press(game, 'left', 1);
  assert.equal(game.isOver, false);
  assert.equal(game.canRedo(), false);
});

test('a new action after an undo drops the redo steps', () => {
  const game = createGame({ geometry: miniGeometry() });
  game.selectWheel(1);
  game.turn('left');
  game.turn('left');
  game.undo();
  assert.equal(game.canRedo(), true);
  assert.equal(game.turn('up').ok, false); // a refused action changes nothing
  assert.equal(game.canRedo(), true);
  game.turn('right');
  assert.equal(game.canRedo(), false);
  assert.deepEqual(game.exportLog().actions.map((a) => a.direction || a.type), ['select', 'left', 'right']);
});

test('undo is announced to listeners', () => {
  const game = createGame({ geometry: miniGeometry() });
  game.selectWheel(1);
  const seen = [];
  game.on((e) => seen.push(e));
  game.undo();
  assert.deepEqual(seen, [{ type: 'undo', action: { player: 1, type: 'select', wheel: 1 } }]);
});

test('the exported log stores geometry values, starting order, variant and seed', () => {
  const { name, preset } = loadPreset();
  const game = createGame({
    geometry: preset,
    geometryName: name,
    variant: 'random',
    seed: 1234,
    startingOrder: '5-4-3-2-1',
    threeInARowLimit: true,
  });
  const log = JSON.parse(game.exportJSON());
  assert.equal(log.format, LOG_FORMAT);
  assert.equal(log.version, 1);
  assert.equal(log.geometryPreset, name); // the default preset of the config file
  assert.deepEqual(log.geometry, preset); // the full values, not just the name
  assert.deepEqual(log.setup, {
    mode: 'two_player',
    variant: 'random',
    startingOrder: '5-4-3-2-1',
    chuteA: 'left',
    seed: 1234,
    randomPerPlayer: false,
    firstPlayer: 1,
    threeInARowLimit: true,
    classicPenalty: false,
  });
  assert.equal(log.initialChutes.length, 2);
  assert.deepEqual(log.actions, []);
  assert.equal(log.result, null);
});

test('the log does not change when the geometry object is edited later', () => {
  const g = miniGeometry();
  const game = createGame({ geometry: g });
  g.wheels[0].sideOffset = 77;
  assert.equal(game.exportLog().geometry.wheels[0].sideOffset, 0);
});

test('export and replay identity: a full game', () => {
  const game = createGame({ geometry: miniGeometry(), geometryName: 'mini' });
  playScript(game, miniScript());
  assert.equal(game.isOver, true);
  const json = game.exportJSON();
  const copy = replay(json);
  assert.deepEqual(copy.getState(), game.getState());
  assert.deepEqual(copy.events(), game.events());
  assert.deepEqual(copy.result, { winner: 2, loser: 1, reason: 'finished' });
  assert.equal(copy.exportJSON(), json);
  // An object works as well as JSON text.
  assert.deepEqual(replay(game.exportLog()).getState(), game.getState());
});

test('replay keeps the options: penalty, three-in-a-row, solo, starting order', () => {
  const penalty = createGame({ geometry: columnGeometry(), classicPenalty: true, threeInARowLimit: true });
  playTurn(penalty, 2, [['right', 3]]);
  playTurn(penalty, 2, [['left', 1]]); // mistaken turn, with penalty
  playTurn(penalty, 4, [['left', 2]]);
  playTurn(penalty, 5, [['left', 2]]); // player 1 again, player 2 was skipped
  const a = replay(penalty.exportJSON());
  assert.deepEqual(a.getState(), penalty.getState());
  assert.equal(a.rules.classicPenalty, true);

  const solo = createGame({ geometry: miniGeometry({ offset1: 180 }), mode: 'solo', startingOrder: '5-4-3-2-1' });
  playTurn(solo, 1, [['left', 8], ['right', 8]]);
  playTurn(solo, 2, [['right', 12]]);
  const b = replay(solo.exportJSON());
  assert.deepEqual(b.getState(), solo.getState());
  assert.equal(b.getState().notes.length, 1);
  assert.equal(b.exportJSON(), solo.exportJSON());

  const alt = createGame({ geometry: miniGeometry(), startingOrder: '5-5-3-3-1/4-4-2-2-1', chuteA: 'right' });
  playTurn(alt, 1, [['left', 5]]);
  assert.equal(replay(alt.exportJSON()).exportJSON(), alt.exportJSON());
});

test('replay reproduces a random-order game, with a seed or with an injected rng', () => {
  const seeded = randomGame({ geometry: columnGeometry(), variant: 'random', seed: 99 }, 5, 40);
  const copy = replay(seeded.exportJSON());
  assert.deepEqual(copy.getState(), seeded.getState());
  assert.deepEqual(copy.initialChutes, seeded.initialChutes);
  assert.equal(copy.setup.seed, 99);

  // With an injected rng there is no seed. The log carries the chute contents instead.
  const injected = randomGame({ geometry: columnGeometry(), variant: 'random', rng: makeRng(321) }, 6, 40);
  assert.equal(injected.setup.seed, null);
  const copy2 = replay(injected.exportJSON());
  assert.deepEqual(copy2.getState(), injected.getState());
  assert.equal(copy2.exportJSON(), injected.exportJSON());
});

test('replay refuses logs that do not fit', () => {
  const game = createGame({ geometry: miniGeometry() });
  playTurn(game, 1, [['left', 2]]);
  const log = game.exportLog();

  assert.throws(() => replay({ ...log, format: 'something-else' }), ReplayError);
  assert.throws(() => replay({ ...log, version: 99 }), ReplayError);
  assert.throws(() => replay({ format: LOG_FORMAT, version: 1 }), ReplayError);
  // Wrong player.
  const wrongPlayer = structuredClone(log);
  wrongPlayer.actions[0].player = 2;
  assert.throws(() => replay(wrongPlayer), /player 1's turn/);
  // An action the rules refuse: player 2 turns the wheel player 1 just turned.
  const illegal = structuredClone(log);
  illegal.actions.push({ player: 2, type: 'select', wheel: 1 });
  assert.throws(() => replay(illegal), /refused: opponent_just_turned/);
});

test('determinism: the same inputs give identical logs, events and states', () => {
  for (const options of [
    { geometry: columnGeometry() },
    { geometry: columnGeometry(), variant: 'random', seed: 11, classicPenalty: true },
    { geometry: columnGeometry(), mode: 'solo', variant: 'beginner', startingOrder: '5-5-3-3-1/4-4-2-2-1' },
  ]) {
    const a = randomGame(options, 2024, 120);
    const b = randomGame(options, 2024, 120);
    assert.ok(a.exportLog().actions.length > 120);
    assert.equal(a.exportJSON(), b.exportJSON());
    assert.deepEqual(a.events(), b.events());
    assert.deepEqual(a.getState(), b.getState());
    // And the replay of the log matches as well.
    const c = replay(a.exportJSON());
    assert.deepEqual(c.getState(), a.getState());
    assert.deepEqual(c.events(), a.events());
    // Chips were really moving in these games.
    assert.ok(ofType(a.events(), 'chip_moved').length > 0);
  }
});

test('best_estimate preset: a whole random game runs, finishes and replays identically', () => {
  // Smoke test only. It shows that chips can travel from the chutes to the
  // tray on both sides with the placeholder geometry. It says nothing about
  // how close that geometry is to the real game.
  const { name, preset } = loadPreset();
  const game = randomGame({ geometry: preset, geometryName: name, mode: 'solo', variant: 'beginner' }, 1, 5000);
  assert.deepEqual(game.result, { winner: 1, loser: null, reason: 'finished' });
  assert.ok(game.getState().sides[1].tray.length > 0); // ghost chips got through too
  const copy = replay(game.exportJSON());
  assert.deepEqual(copy.getState(), game.getState());
  assert.equal(copy.exportJSON(), game.exportJSON());
});

test('chips are conserved: every chip is in exactly one place at any time', () => {
  const game = randomGame({ geometry: columnGeometry(), mode: 'solo', variant: 'beginner' }, 8, 300);
  const state = game.getState();
  state.sides.forEach((side, i) => {
    const all = [...side.chutes.left, ...side.chutes.right, ...side.tray, ...side.slots.flat().filter((id) => id !== null)];
    assert.equal(all.length, 10);
    assert.equal(new Set(all).size, 10);
    assert.ok(all.every((id) => game.chips[id].owner === i + 1)); // chips stay on their own side
  });
});
