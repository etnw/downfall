import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame, replay, makeRng, ReplayError, SetupError, LOG_FORMAT } from '../src/engine/index.js';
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

// ---- undo and redo by wheel move (the unit the page uses) ----

// A game with two players, so that who is to move and the lock can be checked.
function moveGame() {
  return createGame({ geometry: columnGeometry() });
}

test('undoMove takes back a wheel selection with all its turn steps', () => {
  const game = moveGame();
  const start = game.getState();
  game.selectWheel(3);
  press(game, 'right', 4);
  press(game, 'left', 1);
  assert.equal(game.history.length, 6);
  const r = game.undoMove();
  assert.equal(r.ok, true);
  assert.equal(r.count, 6);
  assert.equal(r.events.length, 6);
  assert.ok(r.events.every((e) => e.type === 'undo'));
  assert.deepEqual(game.getState(), start);
  assert.equal(game.history.length, 0);
  assert.equal(game.state.selected, null);
  assert.equal(game.undoMove().reason, 'nothing_to_undo');
});

test('undoMove takes the end of the turn with the move, and the single-step undo still works', () => {
  const game = moveGame();
  const start = game.getState();
  playTurn(game, 3, [['right', 3]]);
  assert.equal(game.currentPlayer, 2);
  const afterTurn = game.getState();
  assert.equal(game.undoMove().count, 5); // select, three steps, end
  assert.deepEqual(game.getState(), start);
  assert.equal(game.redoMove().count, 5);
  assert.deepEqual(game.getState(), afterTurn);
  // The old API steps one action: only the end of the turn goes.
  assert.equal(game.undo().ok, true);
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.state.steps, 3);
  assert.equal(game.redo().ok, true);
  assert.deepEqual(game.getState(), afterTurn);
});

test('undoMove: selections without a turn step are dropped on their own', () => {
  const game = moveGame();
  playTurn(game, 3, [['right', 2]]);
  const afterTurn = game.getState();
  // Player 2 picks wheels and has not pressed an arrow yet.
  game.selectWheel(1);
  game.selectWheel(4);
  assert.equal(game.undoMove().count, 2);
  assert.deepEqual(game.getState(), afterTurn);
  assert.equal(game.state.selected, null);
  // The next undo takes the whole move of player 1.
  assert.equal(game.undoMove().count, 4);
  assert.equal(game.history.length, 0);
  // Redo brings back the same units, in the same order.
  assert.equal(game.redoMove().count, 4);
  assert.deepEqual(game.getState(), afterTurn);
  assert.equal(game.redoMove().count, 2);
  assert.equal(game.state.selected, 4);
  assert.equal(game.redoMove().reason, 'nothing_to_redo');
});

test('undoMove: selections dropped for another wheel belong to the move that follows', () => {
  const game = moveGame();
  game.selectWheel(1);
  game.selectWheel(2);
  game.selectWheel(4);
  press(game, 'left', 2);
  // The same wheel may be selected again in the middle of its move.
  game.selectWheel(4);
  press(game, 'right', 1);
  game.endTurn();
  const afterTurn = game.getState();
  assert.equal(game.undoMove().count, 8);
  assert.equal(game.history.length, 0);
  assert.equal(game.redoMove().count, 8);
  assert.deepEqual(game.getState(), afterTurn);
});

test('undoMove across a turn boundary restores who is to move and the locked wheel', () => {
  const game = moveGame();
  const locked = () => game.wheelStatuses().filter((s) => !s.legal).map((s) => s.wheel);
  const states = [game.getState()];
  const locks = [locked()];
  for (const [wheel, direction, n] of [[3, 'right', 2], [4, 'left', 3], [2, 'right', 1]]) {
    playTurn(game, wheel, [[direction, n]]);
    states.push(game.getState());
    locks.push(locked());
  }
  assert.deepEqual(locks, [[], [3], [4], [2]]);
  assert.equal(game.currentPlayer, 2);
  // Player 2 has started a move on wheel 5. One undo drops it, player 2 stays to move.
  game.selectWheel(5);
  press(game, 'left', 2);
  game.undoMove();
  assert.deepEqual(game.getState(), states[3]);
  assert.equal(game.currentPlayer, 2);
  assert.deepEqual(game.state.lastTurn, { player: 1, wheel: 2 });
  assert.deepEqual(locked(), [2]);
  // Back over the turn boundary: player 1 is to move, wheel 4 is locked again.
  game.undoMove();
  assert.deepEqual(game.getState(), states[2]);
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.state.turnNumber, 3);
  assert.deepEqual(game.state.lastTurn, { player: 2, wheel: 4 });
  assert.deepEqual(locked(), [4]);
  assert.equal(game.selectWheel(4).reason, 'opponent_just_turned');
  game.undoMove();
  assert.deepEqual(game.getState(), states[1]);
  assert.equal(game.currentPlayer, 2);
  assert.deepEqual(locked(), [3]);
  game.undoMove();
  assert.deepEqual(game.getState(), states[0]);
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.state.lastTurn, null);
  assert.deepEqual(locked(), []);
  assert.equal(game.canUndo(), false);
  // Forward again, move by move.
  for (let i = 1; i <= 3; i++) {
    assert.equal(game.redoMove().ok, true);
    assert.deepEqual(game.getState(), states[i]);
    assert.deepEqual(locked(), locks[i]);
  }
});

test('undoMove goes back to the very start, one move per call, and redoMove forward again', () => {
  const game = createGame({ geometry: miniGeometry() });
  const turns = miniScript().slice(0, 4);
  const states = [game.getState()];
  for (const [wheel, moves] of turns) {
    playTurn(game, wheel, moves);
    states.push(game.getState());
  }
  const fullLog = game.exportLog();
  for (let i = turns.length - 1; i >= 0; i--) {
    assert.equal(game.undoMove().ok, true);
    assert.deepEqual(game.getState(), states[i]);
  }
  assert.equal(game.history.length, 0);
  assert.equal(game.undoMove().reason, 'nothing_to_undo');
  assert.deepEqual(game.exportLog().actions, []);
  for (let i = 1; i <= turns.length; i++) {
    const r = game.redoMove();
    assert.equal(r.ok, true);
    assert.equal(r.steps.length, r.count);
    assert.deepEqual(r.steps.flatMap((step) => step.events), r.events);
    assert.deepEqual(game.getState(), states[i]);
  }
  assert.equal(game.redoMove().reason, 'nothing_to_redo');
  assert.deepEqual(game.exportLog(), fullLog);
});

test('undoMove steps back out of a finished game, and a new action drops the redo moves', () => {
  const game = createGame({ geometry: miniGeometry(), startingOrder: '5-4-3-2-1' });
  playTurn(game, 1, [['left', 12]]);
  const before = game.getState();
  // No end action follows: the game is over in the middle of the move.
  game.selectWheel(2);
  press(game, 'right', 12); // the last step loses
  assert.equal(game.isOver, true);
  assert.equal(game.undoMove().count, 13);
  assert.equal(game.isOver, false);
  assert.deepEqual(game.getState(), before);
  assert.equal(game.redoMove().count, 13);
  assert.equal(game.isOver, true);
  game.undoMove();
  assert.equal(game.selectWheel(2).ok, true);
  assert.equal(game.canRedo(), false);
});

test('export and replay stay exact after undoMove and redoMove', () => {
  const game = moveGame();
  playTurn(game, 3, [['right', 2]]);
  playTurn(game, 4, [['left', 3]]);
  playTurn(game, 2, [['right', 5]]);
  const fullLog = game.exportLog();
  game.undoMove();
  game.undoMove();
  // The log is still a list of single actions: the first turn only.
  assert.deepEqual(game.exportLog().actions, [
    { player: 1, type: 'select', wheel: 3 },
    { player: 1, type: 'turn', direction: 'right' },
    { player: 1, type: 'turn', direction: 'right' },
    { player: 1, type: 'end' },
  ]);
  const short = replay(game.exportJSON());
  assert.deepEqual(short.getState(), game.getState());
  game.redoMove();
  game.redoMove();
  assert.deepEqual(game.exportLog(), fullLog);
  const copy = replay(game.exportJSON());
  assert.deepEqual(copy.getState(), game.getState());
  assert.deepEqual(copy.exportLog(), fullLog);
  assert.deepEqual(copy.events(), game.events());
  // A different move after an undo: the log follows the new line of play.
  game.undoMove();
  playTurn(game, 5, [['left', 1]]);
  assert.equal(game.canRedo(), false);
  const other = replay(game.exportJSON());
  assert.deepEqual(other.getState(), game.getState());
  assert.equal(other.exportLog().actions.length, game.history.length);
});

test('single-action undo and undoMove can be mixed', () => {
  const game = moveGame();
  playTurn(game, 3, [['right', 3]]);
  const afterTurn = game.getState();
  // One action back: the end of the turn. Then the rest of the move in one go.
  game.undo();
  assert.equal(game.undoMove().count, 4);
  assert.equal(game.history.length, 0);
  // One action forward: the selection. Then the rest of the move.
  assert.equal(game.redo().ok, true);
  assert.equal(game.state.selected, 3);
  assert.equal(game.redoMove().count, 4);
  assert.deepEqual(game.getState(), afterTurn);
  // A move back, then forward action by action.
  game.undoMove();
  for (let i = 0; i < 5; i++) assert.equal(game.redo().ok, true);
  assert.deepEqual(game.getState(), afterTurn);
  assert.equal(game.redo().reason, 'nothing_to_redo');
});

// ---- starting player ----

test('starting player: player 2 starts, the log stores it and the first action is player 2\'s', () => {
  const game = createGame({ geometry: miniGeometry(), firstPlayer: 2 });
  assert.equal(game.currentPlayer, 2);
  assert.equal(game.setup.firstPlayer, 2);
  playTurn(game, 1, [['left', 2]]);
  assert.equal(game.currentPlayer, 1);
  const log = game.exportLog();
  assert.equal(log.setup.firstPlayer, 2);
  assert.deepEqual(log.actions.map((a) => a.player), [2, 2, 2, 2]);
  assert.equal(game.state.lastTurn.player, 2);
});

test('starting player: a game that player 2 started replays exactly, through JSON too', () => {
  const options = { geometry: miniGeometry(), firstPlayer: 2, classicPenalty: true };
  const game = randomGame(options, 77, 40);
  assert.ok(game.history.length > 10);
  const copy = replay(game.exportJSON());
  assert.equal(copy.setup.firstPlayer, 2);
  assert.deepEqual(copy.getState(), game.getState());
  assert.deepEqual(copy.exportLog(), game.exportLog());
  assert.deepEqual(copy.events(), game.events());
  // The same actions with the other starting player do not fit the log.
  const log = game.exportLog();
  assert.throws(() => replay({ ...log, setup: { ...log.setup, firstPlayer: 1 } }), ReplayError);
});

test('starting player: undo goes back to the start with player 2 to move', () => {
  const game = createGame({ geometry: miniGeometry(), firstPlayer: 2 });
  playTurn(game, 1, [['left', 2]]);
  playTurn(game, 2, [['right', 1]]);
  while (game.canUndo()) game.undoMove();
  assert.equal(game.currentPlayer, 2);
  assert.equal(game.state.turnNumber, 1);
  assert.deepEqual(game.getState(), createGame({ geometry: miniGeometry(), firstPlayer: 2 }).getState());
});

test('starting player: the first turn has no locked wheel, whoever starts', () => {
  for (const firstPlayer of [1, 2]) {
    const game = createGame({ geometry: miniGeometry(), firstPlayer });
    assert.equal(game.legalWheels().length, game.board.wheels.length);
  }
});

test('starting player: only 1 and 2 are accepted, 1 is the default', () => {
  assert.equal(createGame({ geometry: miniGeometry() }).currentPlayer, 1);
  for (const bad of [3, '2', 'random', -1]) {
    assert.throws(() => createGame({ geometry: miniGeometry(), firstPlayer: bad }), SetupError, String(bad));
  }
});
