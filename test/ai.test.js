// The computer opponent (src/ai): the policy interface, what a level is
// allowed to know, legal moves, determinism and whole headless games.
// Only the easy level is built. Tests that are about "easy and medium" run
// over every built level that knows the own side only, so medium is covered
// as soon as it is added.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, replay } from '../src/engine/game.js';
import { buildLayouts } from '../src/engine/setup.js';
import { makeRng } from '../src/engine/rng.js';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { LEVELS, isBuilt, levelInfo, createPolicy, viewFor, turnActions, applyTurn } from '../src/ai/index.js';
import { ownSideView, fullView } from '../src/ai/view.js';
import { stateFromView, legalWheelsOf, afterSteps } from '../src/ai/sim.js';
import { positionSeed } from '../src/ai/easy.js';
import { putChip } from './helpers.js';

const { file } = loadGeometryFile();
const DEFAULT = file.default;
const ORDERS = ['1-2-3-4-5', '5-4-3-2-1', '5-5-3-3-1/4-4-2-2-1'];
const OWN_SIDE_LEVELS = LEVELS.filter((l) => l.knows === 'own' && isBuilt(l.id)).map((l) => l.id);
const other = (player) => (player === 1 ? 2 : 1);

const newGame = (options = {}, preset = DEFAULT) => createGame({ geometry: file.presets[preset], geometryName: preset, ...options });

// A turn of a player who turns any wheel any way: a wheel that is legal
// without a penalty, a direction and 1 to 8 key steps.
function randomTurn(game, rng) {
  const legal = game.legalWheels();
  return {
    wheel: legal[Math.floor(rng() * legal.length)],
    steps: [{ direction: rng() < 0.5 ? 'left' : 'right', count: 1 + Math.floor(rng() * 8) }],
  };
}

function assertTurnShape(turn, game) {
  assert.ok(Number.isInteger(turn.wheel) && turn.wheel >= 1 && turn.wheel <= game.board.wheels.length, 'wheel ' + turn.wheel);
  assert.ok(Array.isArray(turn.steps) && turn.steps.length >= 1);
  for (const step of turn.steps) {
    assert.ok(step.direction === 'left' || step.direction === 'right');
    assert.ok(Number.isInteger(step.count) && step.count >= 1);
  }
}

// True when a single key step exists that does not lose the game for the
// player to move. log is the game before the turn.
function safeStepExists(log) {
  const probe = replay(log);
  for (const wheel of probe.legalWheels()) {
    for (const direction of ['left', 'right']) {
      const copy = replay(log);
      copy.selectWheel(wheel);
      copy.turn(direction);
      if (!copy.result || copy.result.loser !== probe.currentPlayer) return true;
    }
  }
  return false;
}

// ---- the interface ----

test('policy interface: easy is built, medium and hard are listed as not built and cannot be made', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), ['easy', 'medium', 'hard']);
  assert.deepEqual(LEVELS.filter((l) => isBuilt(l.id)).map((l) => l.id), ['easy']);
  assert.deepEqual(LEVELS.map((l) => l.knows), ['own', 'own', 'both']);
  for (const level of LEVELS) assert.ok(level.label);
  const policy = createPolicy('easy', { seed: 3 });
  assert.equal(policy.level, 'easy');
  assert.equal(typeof policy.chooseTurn, 'function');
  assert.throws(() => createPolicy('medium', { seed: 3 }), /not built/);
  assert.throws(() => createPolicy('hard'), /not built/);
  assert.throws(() => createPolicy('nonsense'), /not built/);
  assert.equal(levelInfo('nonsense'), null);
});

test('policy interface: a turn is a wheel and key steps, and becomes select, turn steps and end', () => {
  const game = newGame();
  const turn = createPolicy('easy', { seed: 1 }).chooseTurn(viewFor('easy', game, 1));
  assertTurnShape(turn, game);
  const actions = turnActions({ wheel: 3, steps: [{ direction: 'left', count: 2 }, { direction: 'right', count: 1 }] });
  assert.deepEqual(actions, [
    { type: 'select', wheel: 3 },
    { type: 'turn', direction: 'left' },
    { type: 'turn', direction: 'left' },
    { type: 'turn', direction: 'right' },
    { type: 'end' },
  ]);
  // Played through the engine it is written to the history like a human's turn.
  const before = game.history.length;
  assert.equal(applyTurn(game, turn).ok, true);
  const written = game.history.slice(before).map((entry) => entry.action);
  assert.deepEqual(written.map((a) => a.type), turnActions(turn).map((a) => a.type));
  assert.ok(written.every((a) => a.player === 1));
  assert.equal(game.currentPlayer, 2);
  // The exported log replays to the same state.
  assert.deepEqual(replay(game.exportJSON()).getState(), game.getState());
});

// ---- what a level may know ----

test('information: the view of easy and medium holds the own side and nothing of the other chips', () => {
  for (const level of ['easy', 'medium']) {
    for (const player of [1, 2]) {
      const game = newGame({ startingOrder: '5-4-3-2-1' });
      // Some turns, so that chips of both sides are on the wheels.
      const rng = makeRng(11);
      for (let i = 0; i < 30 && !game.isOver; i++) applyTurn(game, randomTurn(game, rng));
      const view = viewFor(level, game, player);
      assert.equal(view.opponent, null);
      assert.deepEqual(view.own, game.state.sides[player - 1]);
      assert.deepEqual(Object.keys(view.chips).sort(), Object.keys(game.chips).filter((id) => game.chips[id].owner === player).sort());
      // No chip id of the other player anywhere in the view. The board is
      // geometry only and is left out of the text.
      const text = JSON.stringify({ ...view, board: null });
      assert.equal(new RegExp('p' + other(player) + 'c\\dn\\d').test(text), false, 'a chip of the other side in the view of ' + level);
      // Scrambling the other side does not change the view.
      const far = game.state.sides[other(player) - 1];
      far.tray.push(...far.chutes.left.splice(0), ...far.chutes.right.splice(0));
      far.slots.forEach((slots) => slots.fill(null));
      assert.deepEqual({ ...viewFor(level, game, player), board: null }, { ...view, board: null });
    }
  }
});

test('information: hard is the only level whose view holds the other side', () => {
  const game = newGame();
  const view = viewFor('hard', game, 2);
  assert.deepEqual(view.opponent, game.state.sides[0]);
  assert.deepEqual(view.own, game.state.sides[1]);
  assert.equal(Object.keys(view.chips).length, 20);
  assert.deepEqual(fullView(game, 2).opponent, view.opponent);
  assert.throws(() => viewFor('nonsense', game, 1), /unknown/);
});

test('information: the other side follows from the known start and the visible wheel turns (the model of hard)', () => {
  // A game seen from outside: who turned which wheel how far. Replaying that
  // on the known starting position gives the other side exactly.
  const game = newGame({ startingOrder: '5-5-3-3-1/4-4-2-2-1' });
  const rng = makeRng(5);
  for (let i = 0; i < 40 && !game.isOver; i++) applyTurn(game, randomTurn(game, rng));
  const watched = newGame({ startingOrder: '5-5-3-3-1/4-4-2-2-1' });
  for (const entry of game.history) {
    const { player, ...action } = entry.action;
    assert.equal(watched.apply(action).ok, true);
  }
  assert.deepEqual(fullView(watched, 1).opponent, game.state.sides[1]);
  assert.deepEqual(fullView(watched, 2).opponent, game.state.sides[0]);
});

test('information: two games that differ only in the chips of the other side get the same choices from easy and medium', () => {
  // Only built levels can be run: this covers easy now and medium when it is added.
  assert.ok(OWN_SIDE_LEVELS.includes('easy'));
  for (const level of OWN_SIDE_LEVELS) {
    for (const computer of [1, 2]) {
      const human = other(computer);
      // Game b: the human's chutes hold the other colour each, so every chip
      // of that side is another chip, in other places. The numbers stay, so
      // the order rule ends neither game before the other.
      const layouts = buildLayouts({ variant: 'standard', startingOrder: '1-2-3-4-5', chuteA: 'left' });
      const swapped = { left: layouts[human - 1].right, right: layouts[human - 1].left };
      const changed = layouts.map((layout, i) => (i === human - 1 ? swapped : layout));
      const a = newGame({ initialChutes: layouts });
      const b = newGame({ initialChutes: changed });
      const policyA = createPolicy(level, { seed: 9 });
      const policyB = createPolicy(level, { seed: 9 });
      const rng = makeRng(77);
      let choices = 0;
      let differed = false;
      while (!a.isOver && !b.isOver && a.state.turnNumber <= 120) {
        assert.equal(a.currentPlayer, b.currentPlayer);
        let turnA;
        let turnB;
        if (a.currentPlayer === computer) {
          turnA = policyA.chooseTurn(viewFor(level, a, computer));
          turnB = policyB.chooseTurn(viewFor(level, b, computer));
          assert.deepEqual(turnB, turnA, level + ' as player ' + computer + ', turn ' + a.state.turnNumber);
          choices += 1;
        } else {
          turnA = randomTurn(a, rng);
          turnB = turnA;
        }
        assert.equal(applyTurn(a, turnA).ok, true);
        assert.equal(applyTurn(b, turnB).ok, true);
        if (JSON.stringify(a.state.sides[human - 1]) !== JSON.stringify(b.state.sides[human - 1])) differed = true;
        assert.deepEqual(a.state.sides[computer - 1], b.state.sides[computer - 1], 'the own side is the same in both games');
      }
      assert.ok(choices >= 20, choices + ' choices compared');
      assert.ok(differed, 'the other side really differs');
    }
  }
});

test('simulation: the own side simulated without the other chips equals the engine', () => {
  for (const player of [1, 2]) {
    const game = newGame({ firstPlayer: player });
    const rng = makeRng(player);
    for (let n = 0; n < 60 && !game.isOver; n++) {
      const mover = game.currentPlayer;
      const view = ownSideView(game, mover);
      const start = stateFromView(view);
      assert.deepEqual(legalWheelsOf(view, start), game.legalWheels());
      const turn = randomTurn(game, rng);
      const predicted = afterSteps(view, start, turn.wheel, turn.steps);
      assert.equal(applyTurn(game, turn).ok, true);
      // A chip of the other side that ends the game stops the wheel: only
      // then the simulation of the own side can be ahead.
      if (game.isOver && game.result.loser !== mover) break;
      assert.deepEqual(predicted.sides[mover - 1], game.state.sides[mover - 1]);
      assert.deepEqual(predicted.wheels, game.state.wheels);
    }
  }
});

// ---- determinism ----

test('determinism: the same view and seed give the same turn, and the view is not changed', () => {
  const game = newGame({ startingOrder: '5-4-3-2-1' });
  const rng = makeRng(3);
  const policy = createPolicy('easy', { seed: 42 });
  for (let n = 0; n < 40 && !game.isOver; n++) {
    const player = game.currentPlayer;
    const view = viewFor('easy', game, player);
    const copy = structuredClone({ ...view, board: null });
    const turn = policy.chooseTurn(view);
    assert.deepEqual({ ...view, board: null }, copy, 'the policy leaves its view alone');
    // Asked again, and asked by a new policy with the same seed: the same turn.
    assert.deepEqual(policy.chooseTurn(viewFor('easy', game, player)), turn);
    assert.deepEqual(createPolicy('easy', { seed: 42 }).chooseTurn(viewFor('easy', game, player)), turn);
    applyTurn(game, n % 2 === 0 ? turn : randomTurn(game, rng));
  }
});

test('determinism: the draw of a waiting move depends on the seed and the position only', () => {
  const game = newGame();
  const view = viewFor('easy', game, 1);
  assert.equal(positionSeed(7, view), positionSeed(7, viewFor('easy', game, 1)));
  assert.notEqual(positionSeed(7, view), positionSeed(8, view));
  assert.notEqual(positionSeed(7, view), positionSeed(7, { ...view, turnNumber: view.turnNumber + 1 }));
});

// ---- legal moves ----

const RULE_SETS = [
  {},
  { threeInARowLimit: true },
  { classicPenalty: true },
  { threeInARowLimit: true, classicPenalty: true, startingOrder: '5-4-3-2-1' },
  { variant: 'beginner' },
  { variant: 'random', seed: 12, randomPerPlayer: true },
  { startingOrder: '5-5-3-3-1/4-4-2-2-1' },
];

test('legal moves: easy never makes a move the engine refuses, against a player who turns at random', () => {
  let easyTurns = 0;
  let games = 0;
  for (const preset of Object.keys(file.presets)) {
    RULE_SETS.forEach((rules, i) => {
      const computer = 1 + (i % 2);
      const game = newGame({ ...rules, firstPlayer: 1 + ((i + (preset === DEFAULT ? 1 : 0)) % 2) }, preset);
      const policy = createPolicy('easy', { seed: 100 + i });
      const rng = makeRng(200 + i);
      games += 1;
      while (!game.isOver && game.state.turnNumber <= 70) {
        const player = game.currentPlayer;
        if (player !== computer) {
          assert.equal(applyTurn(game, randomTurn(game, rng)).ok, true);
          continue;
        }
        const log = game.exportLog();
        const turn = policy.chooseTurn(viewFor('easy', game, player));
        assertTurnShape(turn, game);
        // The wheel is legal without a penalty: never the wheel the other
        // player just turned (but for the wheel 5 exception), never a fourth
        // turn in a row with the limit on.
        assert.ok(game.legalWheels().includes(turn.wheel), preset + ' rules ' + i + ' turn ' + game.state.turnNumber + ': wheel ' + turn.wheel + ' is not legal');
        const r = applyTurn(game, turn);
        assert.equal(r.ok, true, 'refused: ' + r.reason);
        assert.equal(r.events.some((e) => e.type === 'penalty'), false);
        easyTurns += 1;
        // It does not put an own chip into the tray out of order while a safe step exists.
        if (game.isOver && game.result.loser === computer) assert.equal(safeStepExists(log), false, 'easy lost by its own turn although a safe step existed');
      }
    });
  }
  assert.ok(games === 14 && easyTurns > 300, easyTurns + ' turns of easy in ' + games + ' games');
});

test('own order: with an early chip next to the tray exit easy does not drop it', () => {
  // Chip 5 of the first colour is put into the bottom wheel, in every slot,
  // with the wheel in several positions. Turning that wheel carelessly would
  // drop it into the tray out of order.
  let tried = 0;
  let doomed = 0;
  for (const computer of [1, 2]) {
    const colour = computer === 1 ? 1 : 3;
    const chip = 'p' + computer + 'c' + colour + 'n5';
    for (let slot = 0; slot < 5; slot++) {
      for (const angle of [0, 24, 48, 90, 180, 270]) {
        const build = () => {
          const game = newGame({ firstPlayer: computer });
          putChip(game, chip, 5, slot);
          game.state.wheels[4] = angle;
          return game;
        };
        // Is there a single key step that keeps the chip out of the tray?
        let safe = false;
        for (const wheel of [1, 2, 3, 4, 5]) {
          for (const direction of ['left', 'right']) {
            const probe = build();
            probe.selectWheel(wheel);
            probe.turn(direction);
            if (!probe.isOver) safe = true;
          }
        }
        const game = build();
        const turn = createPolicy('easy', { seed: slot }).chooseTurn(viewFor('easy', game, computer));
        assert.ok(game.legalWheels().includes(turn.wheel));
        assert.equal(applyTurn(game, turn).ok, true);
        tried += 1;
        if (!safe) doomed += 1;
        // The chip stays out of the tray unless it sat on the exit already.
        if (safe) assert.equal(game.state.sides[computer - 1].tray.includes(chip), false, 'player ' + computer + ' slot ' + slot + ' angle ' + angle);
      }
    }
  }
  assert.ok(doomed < tried / 2, doomed + ' of ' + tried + ' positions had no safe step');
  assert.equal(tried, 60);
});

test('locked wheel: easy does not pick the wheel the other player just turned, and may pick wheel 5 for its last chip', () => {
  const game = newGame({ firstPlayer: 1 });
  for (let wheel = 1; wheel <= 5; wheel++) {
    const copy = newGame({ firstPlayer: 1 });
    copy.selectWheel(wheel);
    copy.turn('right');
    copy.turn('left');
    copy.endTurn();
    const view = viewFor('easy', copy, 2);
    assert.equal(legalWheelsOf(view, stateFromView(view)).includes(wheel), false);
    const turn = createPolicy('easy', { seed: 1 }).chooseTurn(view);
    assert.notEqual(turn.wheel, wheel);
  }
  // The wheel 5 exception: nine chips in the tray, the last one in wheel 5.
  const side = game.state.sides[1];
  const own = Object.keys(game.chips).filter((id) => game.chips[id].owner === 2);
  const last = 'p2c4n5';
  side.chutes.left = [];
  side.chutes.right = [];
  side.tray = own.filter((id) => id !== last).sort((x, y) => game.chips[x].colour - game.chips[y].colour || game.chips[x].number - game.chips[y].number);
  putChip(game, last, 5, 0);
  game.selectWheel(5);
  game.turn('right');
  game.turn('left');
  game.endTurn();
  assert.equal(game.currentPlayer, 2);
  const view = viewFor('easy', game, 2);
  assert.ok(legalWheelsOf(view, stateFromView(view)).includes(5), 'wheel 5 is not locked for the last chip');
  const turn = createPolicy('easy', { seed: 1 }).chooseTurn(view);
  assert.equal(turn.wheel, 5);
  assert.equal(applyTurn(game, turn).ok, true);
  assert.deepEqual(game.result, { winner: 2, loser: 1, reason: 'finished' });
});

// ---- whole games ----

test('headless: easy against easy ends within 1000 turns in all three starting orders, on both presets', () => {
  // Measured when this was written, 10 games per order and preset: the
  // longest game took 394 turns and none stalled. Games with the order
  // 1-2-3-4-5 end with a full tray. With the other two orders most games end
  // with a chip out of order: a chip is carried into the tray by a turn of the
  // other player, which the easy level cannot foresee.
  const ends = {};
  for (const preset of Object.keys(file.presets)) {
    for (const order of ORDERS) {
      const seeds = preset === DEFAULT ? [1, 2] : [1];
      for (const seed of seeds) {
        const game = newGame({ startingOrder: order, firstPlayer: 1 + (seed % 2) }, preset);
        const policies = { 1: createPolicy('easy', { seed }), 2: createPolicy('easy', { seed: seed + 1000 }) };
        while (!game.isOver && game.state.turnNumber <= 1000) {
          const player = game.currentPlayer;
          const r = applyTurn(game, policies[player].chooseTurn(viewFor('easy', game, player)));
          assert.equal(r.ok, true, 'refused: ' + r.reason);
        }
        assert.ok(game.isOver, preset + ' ' + order + ' seed ' + seed + ': no end after 1000 turns');
        ends[game.result.reason] = (ends[game.result.reason] || 0) + 1;
        if (order === '1-2-3-4-5') assert.equal(game.result.reason, 'finished');
        // The whole game replays from its log.
        assert.deepEqual(replay(game.exportLog()).result, game.result);
      }
    }
  }
  assert.ok(ends.finished >= 3);
});
