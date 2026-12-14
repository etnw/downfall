import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STARTING_ORDERS,
  SetupError,
  layoutForOrder,
  validateLayout,
  buildLayouts,
  makeRng,
  createGame,
} from '../src/engine/index.js';
import { miniGeometry, columnGeometry } from './helpers.js';

const numbers = (list) => list.map((c) => c.number);
const colours = (list) => list.map((c) => c.colour);

test('every game starts with two feeds of five chips per player', () => {
  for (const mode of ['two_player', 'solo']) {
    const state = createGame({ geometry: columnGeometry(), mode }).getState();
    for (const side of state.sides) {
      assert.equal(side.chutes.left.length, 5);
      assert.equal(side.chutes.right.length, 5);
      assert.deepEqual(side.tray, []);
    }
  }
});

test('starting order 1-2-3-4-5 is the default', () => {
  const game = createGame({ geometry: columnGeometry() });
  assert.equal(game.setup.startingOrder, '1-2-3-4-5');
  const state = game.getState();
  assert.deepEqual(state.sides[0].chutes.left, ['p1c1n1', 'p1c1n2', 'p1c1n3', 'p1c1n4', 'p1c1n5']);
  assert.deepEqual(state.sides[0].chutes.right, ['p1c2n1', 'p1c2n2', 'p1c2n3', 'p1c2n4', 'p1c2n5']);
  // Player 2 has the same order, in colours 3 and 4.
  assert.deepEqual(state.sides[1].chutes.left, ['p2c3n1', 'p2c3n2', 'p2c3n3', 'p2c3n4', 'p2c3n5']);
  assert.deepEqual(state.sides[1].chutes.right, ['p2c4n1', 'p2c4n2', 'p2c4n3', 'p2c4n4', 'p2c4n5']);
});

test('starting order 5-4-3-2-1', () => {
  const layout = layoutForOrder('5-4-3-2-1');
  assert.deepEqual(numbers(layout.left), [5, 4, 3, 2, 1]);
  assert.deepEqual(numbers(layout.right), [5, 4, 3, 2, 1]);
  assert.deepEqual(colours(layout.left), [1, 1, 1, 1, 1]);
  assert.deepEqual(colours(layout.right), [2, 2, 2, 2, 2]);
  const state = createGame({ geometry: columnGeometry(), startingOrder: '5-4-3-2-1' }).getState();
  assert.equal(state.sides[0].chutes.left[0], 'p1c1n5'); // the first listed leaves first
  assert.equal(state.sides[1].chutes.right[0], 'p2c4n5');
});

test('starting order 5-5-3-3-1 / 4-4-2-2-1 with alternating colours', () => {
  const layout = layoutForOrder('5-5-3-3-1/4-4-2-2-1');
  assert.deepEqual(numbers(layout.left), [5, 5, 3, 3, 1]);
  assert.deepEqual(numbers(layout.right), [4, 4, 2, 2, 1]);
  assert.deepEqual(colours(layout.left), [1, 2, 1, 2, 1]);
  assert.deepEqual(colours(layout.right), [2, 1, 2, 1, 2]);
  assert.deepEqual(validateLayout(layout), []);

  const state = createGame({ geometry: columnGeometry(), startingOrder: '5-5-3-3-1/4-4-2-2-1' }).getState();
  assert.deepEqual(state.sides[0].chutes.left, ['p1c1n5', 'p1c2n5', 'p1c1n3', 'p1c2n3', 'p1c1n1']);
  assert.deepEqual(state.sides[0].chutes.right, ['p1c2n4', 'p1c1n4', 'p1c2n2', 'p1c1n2', 'p1c2n1']);
  assert.deepEqual(state.sides[1].chutes.left, ['p2c3n5', 'p2c4n5', 'p2c3n3', 'p2c4n3', 'p2c3n1']);
});

test('chute A can be the right chute', () => {
  const layout = layoutForOrder('5-5-3-3-1/4-4-2-2-1', 'right');
  assert.deepEqual(numbers(layout.right), [5, 5, 3, 3, 1]);
  assert.deepEqual(numbers(layout.left), [4, 4, 2, 2, 1]);
  const game = createGame({ geometry: columnGeometry(), startingOrder: '5-5-3-3-1/4-4-2-2-1', chuteA: 'right' });
  assert.equal(game.setup.chuteA, 'right');
  assert.equal(game.getState().sides[0].chutes.right[0], 'p1c1n5');
  assert.throws(() => layoutForOrder('5-5-3-3-1/4-4-2-2-1', 'middle'), SetupError);
});

test('all named starting orders give every colour the numbers 1 to 5', () => {
  assert.equal(STARTING_ORDERS.length, 3);
  for (const order of STARTING_ORDERS) {
    for (const chuteA of ['left', 'right']) assert.deepEqual(validateLayout(layoutForOrder(order, chuteA)), []);
  }
});

test('validation: missing and doubled numbers, wrong chute size, bad chips', () => {
  const layout = layoutForOrder('1-2-3-4-5');
  layout.left[4] = { colour: 1, number: 4 }; // 4 twice, 5 missing
  const errors = validateLayout(layout);
  assert.ok(errors.includes('colour 1 is missing number 5'));
  assert.ok(errors.includes('colour 1 has number 4 2 times'));

  const short = layoutForOrder('1-2-3-4-5');
  short.right.pop();
  assert.ok(validateLayout(short).some((e) => /right chute must hold 5 chips, found 4/.test(e)));

  const odd = layoutForOrder('1-2-3-4-5');
  odd.left[0] = { colour: 3, number: 9 };
  assert.ok(validateLayout(odd).some((e) => /bad chip/.test(e)));
  assert.ok(validateLayout({ left: [] }).length > 0);
});

test('a game refuses an incomplete chip set and unknown settings', () => {
  const layout = layoutForOrder('1-2-3-4-5');
  const broken = structuredClone(layout);
  broken.right[0] = { colour: 2, number: 2 };
  assert.throws(
    () => createGame({ geometry: miniGeometry(), initialChutes: [layout, broken] }),
    (err) => err instanceof SetupError && /player 2: colour 2 is missing number 1/.test(err.message),
  );
  assert.throws(() => createGame({ geometry: miniGeometry(), startingOrder: '3-1-2' }), SetupError);
  assert.throws(() => createGame({ geometry: miniGeometry(), variant: 'expert' }), SetupError);
  assert.throws(() => createGame({ geometry: miniGeometry(), mode: 'team' }), SetupError);
  assert.throws(() => createGame({ geometry: miniGeometry(), seed: 1.5 }), SetupError);
  assert.throws(() => createGame({}), SetupError);
});

test('random variant: an injected rng decides the order', () => {
  // With an rng that always returns 0 the shuffle of 1 to 5 gives 2, 3, 4, 5, 1.
  const game = createGame({ geometry: columnGeometry(), variant: 'random', rng: () => 0 });
  const state = game.getState();
  assert.deepEqual(state.sides[0].chutes.left, ['p1c1n2', 'p1c1n3', 'p1c1n4', 'p1c1n5', 'p1c1n1']);
  assert.deepEqual(state.sides[0].chutes.right, ['p1c2n2', 'p1c2n3', 'p1c2n4', 'p1c2n5', 'p1c2n1']);
  // Both players get the same starting order.
  assert.deepEqual(state.sides[1].chutes.left, ['p2c3n2', 'p2c3n3', 'p2c3n4', 'p2c3n5', 'p2c3n1']);
  assert.equal(game.setup.seed, null);
});

test('random variant: the same seed gives the same order, other seeds differ', () => {
  const chutes = (seed) => createGame({ geometry: columnGeometry(), variant: 'random', seed }).initialChutes;
  assert.deepEqual(chutes(7), chutes(7));
  const seen = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => JSON.stringify(chutes(seed))));
  assert.ok(seen.size > 1);
  for (const seed of [1, 2, 3]) {
    for (const layout of chutes(seed)) assert.deepEqual(validateLayout(layout), []);
  }
  assert.equal(createGame({ geometry: columnGeometry(), variant: 'random', seed: 7 }).setup.seed, 7);
  // Without a seed the engine picks one and remembers it.
  assert.ok(Number.isInteger(createGame({ geometry: columnGeometry(), variant: 'random' }).setup.seed));
});

test('random variant: optional separate draws per player', () => {
  const same = buildLayouts({ variant: 'random', rng: makeRng(3) });
  assert.deepEqual(same[0], same[1]);
  const own = buildLayouts({ variant: 'random', rng: makeRng(3), randomPerPlayer: true });
  assert.deepEqual(own[0], same[0]);
  assert.notDeepEqual(own[0], own[1]);
  assert.deepEqual(validateLayout(own[1]), []);
});

test('seeded rng is repeatable', () => {
  const a = makeRng(42);
  const b = makeRng(42);
  const listA = [a(), a(), a(), a()];
  assert.deepEqual(listA, [b(), b(), b(), b()]);
  assert.ok(listA.every((v) => v >= 0 && v < 1));
  assert.notDeepEqual(listA, [makeRng(43)(), 0, 0, 0].slice(0, 4));
});
