// One player against the computer: the start options, who moves when, the
// computer's turn played key by key, undo with the computer's reply, the
// words, and what the human is told in the hidden view (the leak tests of
// the hot seat, with the human as the viewer). The page elements run against
// a small stand-in document (fake-dom.js); the real page is checked by
// scripts/screenshot.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, replay } from '../src/engine/game.js';
import { buildLayouts } from '../src/engine/setup.js';
import { loadPreset } from '../src/engine/load-node.js';
import { createPolicy, viewFor, turnActions } from '../src/ai/index.js';
import { parseQuery, defaultSettings, gameOptions, setupText, MODE_LIST } from '../src/ui/settings.js';
import { SHORT_HINTS } from '../src/ui/keymap.js';
import { CHIP_STYLES } from '../src/ui/render.js';
import { viewFromState } from '../src/ui/animation.js';
import { wrongOrderDetail } from '../src/ui/duo.js';
import { createBoardView } from '../src/ui/boardview.js';
import { createHotSeatScreen } from '../src/ui/hotseatview.js';
import { FAR_CHIP_TEXT, describeEvents, hotStatus } from '../src/ui/hotseat.js';
import {
  COMPUTER_VIEWS,
  VERSUS_TIMING,
  computerSeat,
  whoMoves,
  createComputerPlayer,
  undoPlan,
  versusNames,
  versusBanner,
  versusResultText,
  versusPenaltyText,
} from '../src/ui/versus.js';
import { playTurn, putChip } from './helpers.js';
import { createFakeDocument, elements, classOf, serialise } from './fake-dom.js';

const { name: presetName, preset } = loadPreset();
const NAMES = { 1: [CHIP_STYLES[1].name, CHIP_STYLES[2].name], 2: [CHIP_STYLES[3].name, CHIP_STYLES[4].name] };
const FILLS = { 1: [CHIP_STYLES[1].fill, CHIP_STYLES[2].fill], 2: [CHIP_STYLES[3].fill, CHIP_STYLES[4].fill] };
const newGame = (options = {}) => createGame({ geometry: preset, geometryName: presetName, ...options });
const actionsOf = (game) => game.history.map((entry) => entry.action);

// The computer of a game, with the easy level.
function computerFor(humanSeat, seed = 4) {
  return createComputerPlayer({ humanSeat, policy: createPolicy('easy', { seed }), viewOf: (game, player) => viewFor('easy', game, player) });
}

// Let the computer play until the human is to move or the game is over.
// Time runs on by 10 ms per call. Returns the applied steps.
function runComputer(computer, game, clock = { now: 0 }, options = {}) {
  const steps = [];
  for (let guard = 0; guard < 100000 && computer.busy(game); guard++) {
    clock.now += 10;
    const step = computer.advance({ game, now: clock.now, idle: true, ...options });
    if (step) steps.push(step);
  }
  assert.equal(computer.busy(game), false, 'the computer came to an end');
  return steps;
}

// A harmless turn of the human: a wheel that is not locked, one step and back.
function humanWiggle(game, avoid = []) {
  const wheel = game.legalWheels().find((w) => !avoid.includes(w));
  return playTurn(game, wheel, [['right', 1], ['left', 1]]);
}

// ---- start options ----

test('settings: the mode against the computer is built and comes from the address with seat, level and view', () => {
  assert.equal(MODE_LIST.find((m) => m.id === 'vs_computer').built, true);
  assert.deepEqual(COMPUTER_VIEWS, ['hidden', 'both']);
  const d = defaultSettings();
  assert.deepEqual([d.seat, d.level, d.computerView], [1, 'easy', 'hidden']);
  const s = parseQuery('?mode=vs_computer&seat=2&level=easy&view=both&first=2&penalty=1');
  assert.deepEqual([s.mode, s.seat, s.level, s.computerView, s.firstPlayer, s.classicPenalty], ['vs_computer', 2, 'easy', 'both', 2, true]);
  assert.equal(parseQuery('?mode=vs_computer&view=hidden').computerView, 'hidden');
  // Changed when medium and hard were built: they are accepted now (they
  // were ignored as not built). Unknown levels and bad values are ignored.
  assert.equal(parseQuery('?level=medium').level, 'medium');
  assert.equal(parseQuery('?level=hard').level, 'hard');
  for (const query of ['?level=nonsense', '?seat=3', '?seat=0', '?view=all']) {
    const bad = parseQuery(query);
    assert.deepEqual([bad.seat, bad.level, bad.computerView], [1, 'easy', 'hidden'], query);
  }
  // The engine plays a two-player game: the computer is a player like any other.
  const options = gameOptions(s, { name: presetName, preset });
  assert.equal(options.mode, 'two_player');
  assert.equal(options.firstPlayer, 2);
  assert.equal(options.classicPenalty, true);
});

test('settings: the line about a game against the computer names level, seat and view', () => {
  const hidden = setupText({ ...defaultSettings(), mode: 'vs_computer', seat: 2 }, 1);
  assert.ok(/^Against the computer \(level easy\), you are player 2, hidden view, standard rules/.test(hidden), hidden);
  assert.ok(/full undo \(analysis\) off$/.test(hidden), hidden);
  const both = setupText({ ...defaultSettings(), mode: 'vs_computer', computerView: 'both' }, 2);
  assert.ok(/you are player 1, both sides visible, .*player 2 starts/.test(both), both);
  assert.equal(/analysis/.test(both), false);
});

// ---- who moves when ----

test('turn flow: the seat decides who moves, for either seat', () => {
  assert.equal(computerSeat(1), 2);
  assert.equal(computerSeat(2), 1);
  assert.equal(whoMoves({ current: 1, over: false, humanSeat: 1 }), 'human');
  assert.equal(whoMoves({ current: 2, over: false, humanSeat: 1 }), 'computer');
  assert.equal(whoMoves({ current: 1, over: false, humanSeat: 2 }), 'computer');
  assert.equal(whoMoves({ current: 1, over: true, humanSeat: 2 }), 'nobody');
  assert.equal(versusBanner({ current: 2, over: false, humanSeat: 2 }), 'Your move');
  assert.equal(versusBanner({ current: 1, over: false, humanSeat: 2 }), 'Computer is moving');
  assert.equal(versusBanner({ current: 1, over: true, humanSeat: 2 }), 'Game over');
});

test('turn flow: after the human ends the turn the computer thinks, then plays select, steps and end, one at a time', () => {
  const game = newGame();
  const computer = computerFor(1);
  assert.equal(computer.seat, 2);
  // The human is to move: the computer does nothing.
  assert.equal(computer.busy(game), false);
  assert.equal(computer.advance({ game, now: 0 }), null);
  assert.equal(computer.phase, 'idle');
  humanWiggle(game);
  assert.equal(computer.busy(game), true);
  const before = game.history.length;
  // The thinking pause: nothing is applied before it is over.
  assert.equal(computer.advance({ game, now: 1000 }), null);
  assert.equal(computer.phase, 'thinking');
  assert.equal(computer.advance({ game, now: 1000 + VERSUS_TIMING.thinkMs - 1 }), null);
  assert.equal(game.history.length, before);
  // Not while the picture is still moving either.
  assert.equal(computer.advance({ game, now: 1000 + VERSUS_TIMING.thinkMs, idle: false }), null);
  const first = computer.advance({ game, now: 1000 + VERSUS_TIMING.thinkMs });
  assert.equal(first.action.type, 'select');
  assert.equal(first.result.ok, true);
  assert.equal(computer.phase, 'moving');
  assert.equal(game.history.length, before + 1, 'one action per call');
  // A pause after the selection, a shorter one between key steps.
  const t = 1000 + VERSUS_TIMING.thinkMs;
  assert.equal(computer.advance({ game, now: t + VERSUS_TIMING.selectMs - 1 }), null);
  const second = computer.advance({ game, now: t + VERSUS_TIMING.selectMs });
  assert.equal(second.action.type, 'turn');
  assert.equal(computer.advance({ game, now: t + VERSUS_TIMING.selectMs + VERSUS_TIMING.stepMs - 1 }), null);
  const clock = { now: t + VERSUS_TIMING.selectMs };
  const rest = runComputer(computer, game, clock);
  const all = [first, second, ...rest].map((step) => step.action);
  // The turn the policy chose, action by action, written for the computer.
  assert.deepEqual(all, turnActions(computer.lastTurn));
  assert.equal(all[all.length - 1].type, 'end');
  assert.deepEqual(actionsOf(game).slice(before), all.map((action) => ({ player: 2, ...action })));
  assert.equal(game.currentPlayer, 1);
  assert.equal(computer.phase, 'idle');
  // The log replays exactly.
  assert.deepEqual(replay(game.exportJSON()).getState(), game.getState());
});

test('turn flow: medium and hard play through the same controller, hard with a view of both sides', () => {
  for (const level of ['medium', 'hard']) {
    const game = newGame({ firstPlayer: 2 });
    let views = 0;
    const computer = createComputerPlayer({
      humanSeat: 1,
      policy: createPolicy(level, { seed: 6 }),
      viewOf: (running, player) => {
        views += 1;
        return viewFor(level, running, player);
      },
    });
    for (let round = 0; round < 3 && !game.isOver; round++) {
      runComputer(computer, game);
      if (!game.isOver) humanWiggle(game);
    }
    assert.equal(views, 3, 'one view per turn of the computer');
    assert.equal(viewFor(level, game, 2).opponent === null, level === 'medium');
    assert.ok(actionsOf(game).filter((a) => a.player === 2 && a.type === 'end').length === 3);
    assert.deepEqual(replay(game.exportJSON()).getState(), game.getState());
  }
});

test('turn flow: fast mode has a shorter thinking pause and no pause between steps', () => {
  assert.ok(VERSUS_TIMING.fastThinkMs < VERSUS_TIMING.thinkMs);
  const game = newGame({ firstPlayer: 2 });
  const computer = computerFor(1);
  assert.equal(computer.advance({ game, now: 0, fast: true }), null);
  assert.equal(computer.advance({ game, now: VERSUS_TIMING.fastThinkMs - 1, fast: true }), null);
  // From here every call applies an action, at the same time.
  const now = VERSUS_TIMING.fastThinkMs;
  let steps = 0;
  while (computer.busy(game)) {
    assert.notEqual(computer.advance({ game, now, fast: true }), null);
    steps += 1;
  }
  assert.ok(steps >= 3);
  assert.equal(game.currentPlayer, 1);
});

test('turn flow: when the computer starts it moves first, for either seat of the human', () => {
  for (const humanSeat of [1, 2]) {
    const game = newGame({ firstPlayer: computerSeat(humanSeat) });
    const computer = computerFor(humanSeat);
    assert.equal(computer.busy(game), true);
    const steps = runComputer(computer, game);
    assert.ok(steps.length >= 3);
    assert.ok(actionsOf(game).every((action) => action.player === computerSeat(humanSeat)));
    assert.equal(game.currentPlayer, humanSeat);
    assert.equal(game.state.turnNumber, 2);
  }
  // And when the human starts it waits.
  const game = newGame({ firstPlayer: 2 });
  assert.equal(computerFor(2).busy(game), false);
});

test('turn flow: when the classic penalty makes the human miss a turn, the computer moves again', () => {
  const game = newGame({ firstPlayer: 2, classicPenalty: true });
  const computer = computerFor(1);
  runComputer(computer, game);
  // The human turns the wheel the computer just turned: allowed, with a penalty.
  const locked = game.state.lastTurn.wheel;
  const events = playTurn(game, locked, [['right', 1], ['left', 1]]);
  assert.ok(events.some((e) => e.type === 'penalty' && e.player === 1));
  const before = game.history.length;
  const steps = runComputer(computer, game);
  const ends = steps.filter((step) => step.action.type === 'end');
  assert.equal(ends.length, 2, 'the computer made two turns in a row');
  assert.ok(ends[0].result.events.some((e) => e.type === 'turn_skipped' && e.player === 1));
  assert.ok(actionsOf(game).slice(before).every((action) => action.player === 2));
  assert.equal(game.currentPlayer, 1);
  // The computer never takes the penalty itself.
  assert.equal(game.events().some((e) => e.type === 'penalty' && e.player === 2), false);
});

test('turn flow: the computer stops when the game ends in the middle of its turn', () => {
  // Chip 5 of the human sits in wheel 5. The stand-in policy turns that wheel
  // a whole round: the chip reaches the tray out of order and the game ends.
  const game = newGame({ firstPlayer: 2 });
  putChip(game, 'p1c1n5', 5, 0);
  const policy = { chooseTurn: () => ({ wheel: 5, steps: [{ direction: 'right', count: 60 }] }) };
  const computer = createComputerPlayer({ humanSeat: 1, policy, viewOf: () => null });
  const steps = runComputer(computer, game);
  assert.deepEqual(game.result, { winner: 2, loser: 1, reason: 'wrong_order' });
  assert.ok(steps.length < 61);
  assert.equal(steps[steps.length - 1].action.type, 'turn');
  assert.equal(computer.advance({ game, now: 1e9 }), null);
});

test('turn flow: a move the engine refuses is an error, not a silent skip', () => {
  const game = newGame({ firstPlayer: 2 });
  const policy = { chooseTurn: () => ({ wheel: 9, steps: [{ direction: 'right', count: 1 }] }) };
  const computer = createComputerPlayer({ humanSeat: 1, policy, viewOf: () => null });
  computer.advance({ game, now: 0 });
  assert.throws(() => computer.advance({ game, now: 5000 }), /refused/);
});

// ---- undo ----

// A game with the human in seat 1: the human and the computer have made
// `rounds` turns each, and the human is to move.
function playedGame(rounds, options = {}, humanSeat = 1) {
  const game = newGame(options);
  const computer = computerFor(humanSeat);
  runComputer(computer, game);
  for (let i = 0; i < rounds; i++) {
    humanWiggle(game);
    runComputer(computer, game);
  }
  return { game, computer };
}

function applyUndo(game, plan) {
  for (let i = 0; i < plan.count; i++) assert.equal(game.undo().ok, true);
}

test('undo: Z at the start of the human\'s turn takes back the reply of the computer and the human\'s turn before it', () => {
  const { game } = playedGame(3);
  const actions = actionsOf(game);
  const lastHumanSelect = actions.map((a, i) => (a.player === 1 && a.type === 'select' ? i : -1)).filter((i) => i >= 0).pop();
  const plan = undoPlan({ kind: 'move', history: game.history, humanSeat: 1 });
  assert.deepEqual(plan, { ok: true, reason: null, count: actions.length - lastHumanSelect, reply: true });
  const turnBefore = game.state.turnNumber;
  applyUndo(game, plan);
  // Two turns back, the human to move, at the start of a turn.
  assert.equal(game.state.turnNumber, turnBefore - 2);
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.state.selected, null);
  assert.equal(game.history[game.history.length - 1].action.type, 'end');
  assert.equal(game.history[game.history.length - 1].action.player, 2);
});

test('undo: Z inside the human\'s turn takes back that turn so far, a mere selection first', () => {
  const { game } = playedGame(2);
  const start = game.history.length;
  const [first, second] = game.legalWheels();
  game.selectWheel(first);
  game.selectWheel(second);
  assert.deepEqual(undoPlan({ kind: 'move', history: game.history, humanSeat: 1 }), { ok: true, reason: null, count: 2, reply: false });
  game.turn('right');
  game.turn('right');
  assert.deepEqual(undoPlan({ kind: 'move', history: game.history, humanSeat: 1 }), { ok: true, reason: null, count: 4, reply: false });
  // The same unit as the engine's own undo by wheel move.
  assert.equal(game.undoMoveLength(), 4);
  applyUndo(game, undoPlan({ kind: 'move', history: game.history, humanSeat: 1 }));
  assert.equal(game.history.length, start);
  assert.equal(game.currentPlayer, 1);
});

test('undo: Shift+Z takes back one action, inside the human\'s running turn only', () => {
  const { game } = playedGame(1);
  // At the start of the turn the last action is the computer's.
  assert.deepEqual(undoPlan({ kind: 'step', history: game.history, humanSeat: 1 }), { ok: false, reason: 'own_turn_only', count: 0, reply: false });
  game.selectWheel(game.legalWheels()[0]);
  assert.deepEqual(undoPlan({ kind: 'step', history: game.history, humanSeat: 1 }), { ok: true, reason: null, count: 1, reply: false });
  game.turn('left');
  assert.equal(undoPlan({ kind: 'step', history: game.history, humanSeat: 1 }).count, 1);
  // When the computer missed a turn the last action is the human's own end
  // of turn: not inside the running turn.
  const own = newGame();
  humanWiggle(own);
  assert.equal(own.history[own.history.length - 1].action.type, 'end');
  assert.equal(undoPlan({ kind: 'step', history: own.history, humanSeat: 1 }).reason, 'own_turn_only');
});

test('undo: nothing to take back at the start, and nothing when only the computer has moved', () => {
  const fresh = newGame();
  assert.equal(undoPlan({ kind: 'move', history: fresh.history, humanSeat: 1 }).reason, 'nothing_to_undo');
  assert.equal(undoPlan({ kind: 'step', history: fresh.history, humanSeat: 1 }).reason, 'nothing_to_undo');
  // The computer started: its first turn stays, it would only be made again.
  const { game } = playedGame(0, { firstPlayer: 2 });
  assert.ok(game.history.length > 0 && game.currentPlayer === 1);
  assert.deepEqual(undoPlan({ kind: 'move', history: game.history, humanSeat: 1 }), { ok: false, reason: 'computer_first', count: 0, reply: false });
  // After one turn of the human, Z goes back to the start of that turn and
  // keeps the first turn of the computer.
  const firstTurn = game.history.length;
  humanWiggle(game);
  runComputer(computerFor(1), game);
  const plan = undoPlan({ kind: 'move', history: game.history, humanSeat: 1 });
  assert.equal(plan.ok && plan.reply, true);
  applyUndo(game, plan);
  assert.equal(game.history.length, firstTurn);
});

test('undo: in every position of a game Z leaves the human to move, never the computer in the middle of a turn', () => {
  for (const humanSeat of [1, 2]) {
    const game = newGame({ firstPlayer: 1, classicPenalty: true });
    const computer = computerFor(humanSeat, 8);
    let checked = 0;
    const check = () => {
      const plan = undoPlan({ kind: 'move', history: game.history, humanSeat });
      if (!plan.ok) {
        assert.ok(['nothing_to_undo', 'computer_first'].includes(plan.reason));
        return;
      }
      const copy = replay(game.exportLog());
      applyUndo(copy, plan);
      assert.equal(copy.currentPlayer, humanSeat);
      const last = copy.history.length > 0 ? copy.history[copy.history.length - 1].action : null;
      // At the start of a turn, or among the human's own selections.
      assert.ok(last === null || last.type === 'end' || (last.player === humanSeat && last.type === 'select'));
      assert.ok(game.history.slice(copy.history.length).some((entry) => entry.action.player === humanSeat), 'an action of the human was taken back');
      checked += 1;
    };
    runComputer(computer, game);
    for (let round = 0; round < 12 && !game.isOver; round++) {
      check();
      // Every third turn the human takes the wheel the computer just turned
      // (a penalty: the computer then moves twice).
      const lockedWheel = game.state.lastTurn && game.state.lastTurn.player !== humanSeat ? game.state.lastTurn.wheel : null;
      const wheel = round % 3 === 2 && lockedWheel ? lockedWheel : game.legalWheels()[0];
      game.selectWheel(wheel);
      check();
      game.turn('right');
      check();
      game.turn('left');
      game.endTurn();
      runComputer(computer, game);
    }
    assert.ok(checked > 30, checked + ' positions');
    assert.ok(game.events().some((e) => e.type === 'turn_skipped'), 'the game had a missed turn');
  }
});

test('undo: after Z the computer gives the same reply again, from the redo stack or afresh', () => {
  const { game, computer } = playedGame(3);
  const full = actionsOf(game);
  const state = game.getState();
  const plan = undoPlan({ kind: 'move', history: game.history, humanSeat: 1 });
  applyUndo(game, plan);
  computer.reset();
  const kept = game.history.length;
  const humanTurn = full.slice(kept).filter((a) => a.player === 1);
  const reply = full.slice(kept).filter((a) => a.player === 2);

  // a) Y: the human's turn comes back, then the computer takes its reply
  // from the redo stack.
  const redone = replay(game.exportLog());
  for (const action of [...full.slice(kept)].reverse()) redone.redoStack.push(action);
  assert.equal(redone.redoMove().count, humanTurn.length);
  assert.equal(redone.redoStack.length, reply.length);
  const fromRedo = computerFor(1);
  const steps = runComputer(fromRedo, redone);
  assert.deepEqual(steps.map((step) => ({ player: 2, ...step.action })), reply);
  assert.equal(redone.redoStack.length, 0);
  assert.deepEqual(actionsOf(redone), full);
  assert.deepEqual(redone.getState(), state);

  // b) The human makes the same turn again by hand, which empties the redo
  // stack: the policy is asked again and chooses the same turn.
  for (const { player, ...action } of humanTurn) assert.equal(game.apply(action).ok, true);
  assert.equal(game.redoStack.length, 0);
  runComputer(computer, game);
  assert.deepEqual(actionsOf(game), full);
  assert.deepEqual(game.getState(), state);
});

test('undo: taking the reply from the redo stack keeps the turns that come after it', () => {
  const { game, computer } = playedGame(3);
  const full = actionsOf(game);
  // Two times Z: two turns of the human and two replies are in the redo stack.
  for (let i = 0; i < 2; i++) applyUndo(game, undoPlan({ kind: 'move', history: game.history, humanSeat: 1 }));
  computer.reset();
  const stack = game.redoStack.length;
  assert.ok(game.redoMove().ok);
  runComputer(computer, game);
  assert.ok(game.redoStack.length > 0 && game.redoStack.length < stack, 'the later turns can still be redone');
  assert.equal(game.redoStack[game.redoStack.length - 1].player, 1);
  assert.ok(game.redoMove().ok);
  runComputer(computer, game);
  assert.deepEqual(actionsOf(game), full);
});

test('undo: in the hidden view a finished game cannot be stepped back unless analysis is on', () => {
  // The human loses by an own chip out of order, in the middle of a turn.
  const game = newGame();
  putChip(game, 'p1c1n5', 5, 0);
  game.selectWheel(5);
  for (let i = 0; i < 60 && !game.isOver; i++) game.turn('right');
  assert.deepEqual(game.result, { winner: 2, loser: 1, reason: 'wrong_order' });
  const base = { history: game.history, humanSeat: 1, over: true };
  for (const kind of ['move', 'step']) {
    assert.deepEqual(undoPlan({ kind, ...base, hidden: true }), { ok: false, reason: 'revealed', count: 0, reply: false });
    assert.equal(undoPlan({ kind, ...base, hidden: true, analysis: true }).ok, true);
    // With both sides visible nothing was hidden: undo works as always.
    assert.equal(undoPlan({ kind, ...base, hidden: false }).ok, true);
  }
  // While the game runs the hidden view has the same undo as the other view.
  const { game: running } = playedGame(2);
  assert.deepEqual(undoPlan({ kind: 'move', history: running.history, humanSeat: 1, hidden: true }), undoPlan({ kind: 'move', history: running.history, humanSeat: 1 }));
});

// ---- words ----

test('words: the result says who won and why, with "you" and "the computer"', () => {
  const game = newGame();
  const tray = ['p1c1n1', 'p1c1n3'];
  const detail = wrongOrderDetail(game.chips, tray, 'p1c1n3');
  const lost = versusResultText({ winner: 2, loser: 1, reason: 'wrong_order' }, { humanSeat: 1, detail, colourName: 'blue' });
  assert.deepEqual(lost, { winner: 2, title: 'The computer wins', reason: 'your blue chip 3 reached the tray before blue chip 2' });
  const plain = versusResultText({ winner: 2, loser: 1, reason: 'wrong_order' }, { humanSeat: 1, detail });
  assert.equal(plain.title + ': ' + plain.reason, 'The computer wins: your chip 3 reached the tray before chip 2');
  const won = versusResultText({ winner: 2, loser: 1, reason: 'wrong_order' }, { humanSeat: 2, detail, colourName: 'blue' });
  assert.deepEqual(won, { winner: 2, title: 'You win', reason: "the computer's blue chip 3 reached the tray before blue chip 2" });
  assert.equal(versusResultText({ winner: 1, loser: 2, reason: 'finished' }, { humanSeat: 1 }).reason, 'all 10 of your chips are in the tray, in order');
  assert.deepEqual(versusResultText({ winner: 1, loser: 2, reason: 'finished' }, { humanSeat: 2, ordered: false }), { winner: 1, title: 'The computer wins', reason: 'all 10 chips of the computer are in the tray' });
});

test('words: the classic penalty and the names of the boards', () => {
  assert.equal(versusPenaltyText({ type: 'penalty', player: 1, wheel: 3 }, 1), 'You turned wheel 3, which the computer had just turned. Classic penalty: you miss your next turn.');
  assert.equal(versusPenaltyText({ type: 'penalty', player: 2, wheel: 3 }, 1), 'The computer turned wheel 3, which you had just turned. Classic penalty: the computer misses its next turn.');
  assert.equal(versusPenaltyText({ type: 'turn_skipped', player: 1 }, 1), 'You miss this turn (classic penalty). The computer moves again.');
  assert.equal(versusPenaltyText({ type: 'turn_skipped', player: 2 }, 1), 'The computer misses this turn (classic penalty). You move again.');
  const names = versusNames(2);
  assert.deepEqual([names.board(1), names.board(2)], ['Computer', 'You']);
  assert.deepEqual([names.subject(1), names.object(1), names.possessive(1)], ['The computer', 'the computer', "the computer's"]);
  assert.deepEqual([names.subject(2), names.object(2), names.possessive(2)], ['You', 'you', 'your']);
});

// ---- the hidden view: what the human is told ----

const versusLines = (events, humanSeat, chips) => describeEvents(events, humanSeat, chips, {
  otherName: 'the computer',
  penaltyLine: (event) => versusPenaltyText(event, humanSeat),
});

// A game of the human (wiggles and random turns from a list) against the
// easy level. Returns the game and all events of the turns.
function gameAgainstEasy(humanSeat, options = {}, rounds = 40) {
  const game = newGame({ classicPenalty: true, ...options });
  const computer = computerFor(humanSeat, 21);
  const events = [];
  const collect = (steps) => steps.forEach((step) => events.push(...step.result.events));
  collect(runComputer(computer, game));
  for (let round = 0; round < rounds && !game.isOver; round++) {
    const lockedWheel = game.state.lastTurn && game.state.lastTurn.player !== humanSeat ? game.state.lastTurn.wheel : null;
    // Mostly a turn of some steps on a free wheel, now and then the locked one.
    const wheel = round % 7 === 6 && lockedWheel ? lockedWheel : game.legalWheels()[round % game.legalWheels().length];
    events.push(...playTurn(game, wheel, [[round % 2 ? 'right' : 'left', 1 + (round % 5)]]));
    if (!game.isOver) collect(runComputer(computer, game));
  }
  return { game, events };
}

test('hidden view: the computer\'s turns are told with wheel and degrees, its chips only as far chips', () => {
  for (const humanSeat of [1, 2]) {
    const computer = computerSeat(humanSeat);
    const { game, events } = gameAgainstEasy(humanSeat);
    const far = events.filter((e) => e.type === 'chip_moved' && e.side === computer);
    assert.ok(far.length >= 5, 'chips of the computer moved');
    const lines = versusLines(events, humanSeat, game.chips);
    const turns = events.filter((e) => e.type === 'turn_ended' && e.player === computer && e.wheel !== null);
    const told = lines.filter((l) => /^the computer turned wheel \d (by \d+ degrees (counter-)?clockwise|back and forth by) .*\(as you see it\)$/.test(l.log));
    assert.equal(told.length, turns.length);
    assert.ok(told.every((l) => l.message));
    assert.equal(lines.filter((l) => l.far).length, far.length);
    for (const line of lines) {
      if (line.far) assert.deepEqual(line, { log: FAR_CHIP_TEXT, message: false, far: true });
      for (const name of NAMES[computer]) assert.equal(line.log.includes(name), false, 'a colour of the computer in: ' + line.log);
      assert.equal(/p\dc\dn\d/.test(line.log), false, 'a chip id in: ' + line.log);
      assert.equal(/player \d/i.test(line.log), false, 'a player number in: ' + line.log);
      // "chip" only in the fixed far line: own chips are named by colour and number.
      assert.equal(/chip/.test(line.log.replace(FAR_CHIP_TEXT, '')), false, line.log);
    }
    // The classic penalty is public and told with "you" and "the computer".
    assert.ok(lines.some((l) => /^You turned wheel \d, which the computer had just turned/.test(l.log)));
    assert.ok(lines.some((l) => l.log === 'You miss this turn (classic penalty). The computer moves again.'));
  }
});

test('hidden view leak: two games that differ only in the chips of the computer give the human the same lines and status', () => {
  for (const humanSeat of [1, 2]) {
    const computer = computerSeat(humanSeat);
    // Game b: the computer's chutes hold the other colour each, so every chip
    // of the computer is another chip, and the same wheel turns are made as
    // in game a. (The easy level sees its own chips, so left to itself it may
    // choose other turns in game b. That is not a leak: its turns are public.)
    const layouts = buildLayouts({ variant: 'standard', startingOrder: '1-2-3-4-5', chuteA: 'left' });
    const swapped = { left: layouts[computer - 1].right, right: layouts[computer - 1].left };
    const changed = layouts.map((layout, i) => (i === computer - 1 ? swapped : layout));
    const a = gameAgainstEasy(humanSeat, { initialChutes: layouts });
    const b = { game: newGame({ classicPenalty: true, initialChutes: changed }), events: [] };
    for (const entry of a.game.history) {
      const { player, ...action } = entry.action;
      const r = b.game.apply(action);
      assert.equal(r.ok, true);
      b.events.push(...r.events);
    }
    assert.ok(a.events.filter((e) => e.type === 'chip_moved' && e.side === computer).length >= 5);
    assert.notDeepEqual(a.game.state.sides[computer - 1], b.game.state.sides[computer - 1], 'the side of the computer really differs');
    assert.deepEqual(a.game.state.sides[humanSeat - 1], b.game.state.sides[humanSeat - 1]);
    assert.deepEqual(versusLines(a.events, humanSeat, a.game.chips), versusLines(b.events, humanSeat, b.game.chips));
    const status = ({ game }) => hotStatus({ state: game.state, view: viewFromState(game.state), viewer: humanSeat, board: game.board, locked: [] });
    assert.deepEqual(status(a), status(b));
  }
});

// ---- the hidden view: the page ----

function makeScreen() {
  const document = createFakeDocument();
  const boards = [1, 2].map((player) => createBoardView({ document, player, svgNamespace: 'svg' }));
  const screen = createHotSeatScreen({ document, boards, keyHints: SHORT_HINTS });
  return { boards, screen };
}

test('hidden view page: no element of the computer\'s chips or tray exists, also while the computer moves', () => {
  for (const humanSeat of [1, 2]) {
    const computer = computerSeat(humanSeat);
    const { game, events } = gameAgainstEasy(humanSeat, {}, 12);
    const { boards, screen } = makeScreen();
    const names = versusNames(humanSeat);
    for (const board of boards) board.setTitle(names.board(board.player));
    screen.showBoard(humanSeat, game);
    const lines = versusLines(events, humanSeat, game.chips).map((l) => l.log);
    for (const waiting of [false, true]) {
      const view = viewFromState(game.state);
      const status = { ...hotStatus({ state: game.state, view, viewer: humanSeat, board: game.board, locked: [] }), time: '0:00' };
      status.player = versusBanner({ current: waiting ? computer : humanSeat, over: false, humanSeat });
      screen.draw({ view, ui: { selected: null, locked: [], debug: false }, status, message: lines[lines.length - 1], lines: lines.slice(-8), result: null, waiting });
      const all = elements(screen.element);
      const text = serialise(screen.element);
      // One board, the human's, with ten chips. Nothing of the computer.
      assert.deepEqual(all.filter((n) => /board-view/.test(classOf(n))).map((n) => n.getAttribute('data-player')), [String(humanSeat)]);
      assert.equal(all.filter((n) => classOf(n) === 'chip').length, 10);
      assert.equal(all.some((n) => FILLS[computer].includes(n.getAttribute('fill'))), false, 'no chip in a colour of the computer');
      for (const name of NAMES[computer]) assert.equal(text.includes(name), false, 'the word ' + name);
      assert.equal(/p\dc\dn\d/.test(text), false, 'no chip id');
      assert.equal(new RegExp('side of player ' + computer, 'i').test(text), false);
      assert.equal(boards[computer - 1].element.parentNode, null, 'the board of the computer is not in the page');
      assert.equal(elements(boards[computer - 1].element).some((n) => ['circle', 'g', 'text', 'path'].includes(n.tagName)), false);
      assert.equal(/\d of 10/.test(boards[computer - 1].element.textContent), false, 'no tray count of the computer');
      // The indicator: banner, its class and the badge of the board.
      const banner = all.find((n) => n.id === 'hot-banner');
      assert.equal(banner.textContent, waiting ? 'Computer is moving' : 'Your move');
      assert.equal(classOf(banner), waiting ? 'busy' : 'p' + humanSeat);
      assert.ok(all.some((n) => classOf(n) === 'board-badge' && n.textContent === (waiting ? 'waiting' : 'to move')));
      assert.ok(all.some((n) => classOf(n) === 'board-title' && n.textContent === 'You'));
    }
  }
});

test('hidden view page: when the game is over both sides are shown, with the result', () => {
  const game = newGame();
  putChip(game, 'p1c1n5', 5, 0);
  game.selectWheel(5);
  for (let i = 0; i < 60 && !game.isOver; i++) game.turn('right');
  const { boards, screen } = makeScreen();
  const names = versusNames(1);
  for (const board of boards) board.setTitle(names.board(board.player));
  screen.showBoard(1, game);
  screen.showReveal(game);
  const tray = game.state.sides[0].tray;
  const detail = wrongOrderDetail(game.chips, tray, tray[tray.length - 1]);
  const result = versusResultText(game.result, { humanSeat: 1, detail, colourName: CHIP_STYLES[detail.colour].name });
  const view = viewFromState(game.state);
  screen.draw({ view, ui: { selected: null, locked: [], debug: false }, status: { player: '', turn: '1', tray: '', wheel: 'none', locked: 'none', time: '0:00' }, message: '', lines: [], result });
  const all = elements(screen.element);
  assert.deepEqual(all.filter((n) => /board-view/.test(classOf(n))).map((n) => n.getAttribute('data-player')), ['1', '2']);
  assert.equal(all.filter((n) => classOf(n) === 'chip').length, 20);
  assert.deepEqual(all.filter((n) => classOf(n) === 'board-title').map((n) => n.textContent), ['You', 'Computer']);
  assert.equal(all.find((n) => n.id === 'hot-result-title').textContent, 'The computer wins');
  assert.equal(all.find((n) => n.id === 'hot-result-reason').textContent, 'Your blue chip 5 reached the tray before blue chip 1.');
  assert.equal(all.find((n) => n.id === 'hot-banner').textContent, 'Game over: the computer wins');
});
