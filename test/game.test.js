import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame } from '../src/engine/index.js';
import { miniGeometry, miniScript, playScript, playTurn, press, putChip, ofType } from './helpers.js';

const trayNumbers = (game, player) => game.getState().sides[player - 1].tray.map((id) => game.chips[id].number);

test('win by finishing: all ten chips in the tray, each colour in order', () => {
  // Player 1 only turns wheel 1 and player 2 only wheel 2. The sides mirror
  // each other, so both players' chips fall in the same sub-steps and the
  // turning player's chip is resolved first. Player 2 turns wheel 2: player 2 wins.
  const game = createGame({ geometry: miniGeometry() });
  const events = playScript(game, miniScript());
  assert.deepEqual(game.result, { winner: 2, loser: 1, reason: 'finished' });
  const state = game.getState();
  assert.deepEqual(state.sides[1].tray, [
    'p2c4n1', 'p2c4n2', 'p2c4n3', 'p2c4n4', 'p2c4n5',
    'p2c3n1', 'p2c3n2', 'p2c3n3', 'p2c3n4', 'p2c3n5',
  ]);
  // The game stopped at once: player 1's tenth chip is still in wheel 2.
  assert.equal(state.sides[0].tray.length, 9);
  assert.deepEqual(game.locate('p1c2n5'), { type: 'wheel', wheel: 2, slot: 1 });
  assert.deepEqual(events.slice(-2), [
    { type: 'win', player: 2, reason: 'finished' },
    { type: 'loss', player: 1, reason: 'opponent_finished' },
  ]);
  const inTray = ofType(events, 'chip_in_tray');
  assert.equal(inTray.length, 19);
  assert.ok(inTray.every((e) => e.inOrder));
  assert.deepEqual(inTray.at(-1), {
    type: 'chip_in_tray', chip: 'p2c3n5', owner: 2, side: 2, colour: 3, number: 5, position: 10, inOrder: true,
  });
  assert.equal(state.turnNumber, 20);
});

test('win by finishing as player 1 (player 2 starts and feeds, player 1 empties)', () => {
  const game = createGame({ geometry: miniGeometry(), firstPlayer: 2 });
  assert.equal(game.currentPlayer, 2);
  playScript(game, miniScript());
  assert.deepEqual(game.result, { winner: 1, loser: 2, reason: 'finished' });
  assert.deepEqual(trayNumbers(game, 1), [1, 2, 3, 4, 5, 1, 2, 3, 4, 5]);
});

test('the two colours may come out mixed as long as each colour is in order', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo' });
  // Fetch alternately from the left chute (colour 1) and the right chute (colour 2).
  playTurn(game, 1, [['left', 12]]);
  playTurn(game, 2, [['right', 12]]);
  playTurn(game, 1, [['left', 8], ['right', 8]]); // right chute
  playTurn(game, 2, [['right', 12]]);
  playTurn(game, 1, [['right', 8], ['left', 8]]); // left chute
  playTurn(game, 2, [['right', 12]]);
  assert.deepEqual(game.getState().sides[0].tray, ['p1c1n1', 'p1c2n1', 'p1c1n2']);
  assert.equal(game.result, null);
});

test('wrong-order loss: a chip out of order loses the game at once', () => {
  // Order 5-4-3-2-1: the first chip to reach the tray is a 5.
  const game = createGame({ geometry: miniGeometry(), startingOrder: '5-4-3-2-1' });
  playTurn(game, 1, [['left', 12]]);
  const events = playTurn(game, 2, [['right', 12]]);
  // Both players' 5s reach the exit in the same sub-step. The first fall in
  // event order decides: that is the chip of the turning player, player 2.
  assert.deepEqual(game.result, { winner: 1, loser: 2, reason: 'wrong_order' });
  const inTray = ofType(events, 'chip_in_tray');
  assert.equal(inTray.length, 1);
  assert.equal(inTray[0].chip, 'p2c4n5');
  assert.equal(inTray[0].inOrder, false);
  assert.deepEqual(events.slice(-2), [
    { type: 'loss', player: 2, reason: 'wrong_order', chip: 'p2c4n5' },
    { type: 'win', player: 1, reason: 'opponent_wrong_order' },
  ]);
  // Player 1's 5 never fell: the game was already over.
  assert.deepEqual(game.locate('p1c1n5'), { type: 'wheel', wheel: 2, slot: 0 });
  // The wheel stopped in the middle of the key step, at the sub-step of the fall.
  assert.equal(game.getState().wheels[1], 182);
});

test('wrong-order loss in the middle of a colour (1, then 3)', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo' });
  playTurn(game, 1, [['left', 12]]);
  playTurn(game, 2, [['right', 12]]); // chip 1 is in the tray
  putChip(game, 'p1c1n3', 2, 1); // test set-up: chip 3 jumps the queue into wheel 2
  const events = playTurn(game, 2, [['right', 12]]);
  assert.deepEqual(game.getState().sides[0].tray, ['p1c1n1', 'p1c1n3']);
  assert.deepEqual(game.result, { winner: null, loser: 1, reason: 'wrong_order' });
  assert.deepEqual(ofType(events, 'loss'), [{ type: 'loss', player: 1, reason: 'wrong_order', chip: 'p1c1n3' }]);
});

test('win by forcing the opponent: their chip falls out of order on your turn', () => {
  // Wheel 1 is offset by half a turn on player 2's side, so the sides are out of step.
  const game = createGame({ geometry: miniGeometry({ offset1: 180 }), startingOrder: '5-4-3-2-1' });
  // Player 1 fetches their 5 and hands it to wheel 2. Player 2's 5 only gets into wheel 1.
  playTurn(game, 1, [['left', 12]]);
  assert.deepEqual(game.locate('p1c1n5'), { type: 'wheel', wheel: 2, slot: 0 });
  assert.deepEqual(game.locate('p2c3n5'), { type: 'wheel', wheel: 1, slot: 0 });
  // Player 2 turns wheel 2: player 1's 5 drops into the tray, out of order.
  const events = playTurn(game, 2, [['right', 12]]);
  assert.deepEqual(game.result, { winner: 2, loser: 1, reason: 'wrong_order' });
  assert.deepEqual(events.slice(-2), [
    { type: 'loss', player: 1, reason: 'wrong_order', chip: 'p1c1n5' },
    { type: 'win', player: 2, reason: 'opponent_wrong_order' },
  ]);
  assert.deepEqual(game.getState().sides[1].tray, []);
});

test('both players out of order in one turn: the first fall decides, whoever is turning', () => {
  // Wheel 2 is offset by 30 degrees on player 2's side. Both players have a 5 in wheel 2.
  const setup = () => {
    const game = createGame({ geometry: miniGeometry({ offset2: 30 }) });
    putChip(game, 'p1c1n5', 2, 0); // player 1's view: at 0, the exit is at 180
    putChip(game, 'p2c3n5', 2, 0); // player 2's view: at 30
    game.selectWheel(2);
    return game;
  };

  // Player 1 turns left. Their own chip needs 178 sub-steps, player 2's only 148.
  const a = setup();
  const eventsA = press(a, 'left', 14);
  assert.deepEqual(a.result, { winner: 1, loser: 2, reason: 'wrong_order' });
  assert.equal(ofType(eventsA, 'wheel_rotated').length, 148);
  assert.deepEqual(ofType(eventsA, 'chip_in_tray').map((e) => e.chip), ['p2c3n5']);
  assert.deepEqual(a.locate('p1c1n5'), { type: 'wheel', wheel: 2, slot: 0 });

  // Player 1 turns right. Now their own chip is first (178 against 208 sub-steps).
  const b = setup();
  const eventsB = press(b, 'right', 14);
  assert.deepEqual(b.result, { winner: 2, loser: 1, reason: 'wrong_order' });
  assert.equal(ofType(eventsB, 'wheel_rotated').length, 178);
  assert.deepEqual(ofType(eventsB, 'chip_in_tray').map((e) => e.chip), ['p1c1n5']);
});

test('beginner variant: any order is fine, first to finish wins', () => {
  const game = createGame({ geometry: miniGeometry(), variant: 'beginner', startingOrder: '5-4-3-2-1' });
  const events = playScript(game, miniScript());
  assert.deepEqual(game.result, { winner: 2, loser: 1, reason: 'finished' });
  assert.deepEqual(trayNumbers(game, 2), [5, 4, 3, 2, 1, 5, 4, 3, 2, 1]);
  assert.equal(ofType(events, 'loss').filter((e) => e.reason === 'wrong_order').length, 0);
  assert.equal(ofType(events, 'chip_in_tray')[0].inOrder, false); // reported, but without effect
});

test('random variant: chips must still come out 1 to 5', () => {
  // The injected rng gives the order 2, 3, 4, 5, 1 in each chute, so the first chip out is a 2.
  const game = createGame({ geometry: miniGeometry(), variant: 'random', rng: () => 0 });
  playTurn(game, 1, [['left', 12]]);
  const events = playTurn(game, 2, [['right', 12]]);
  assert.deepEqual(game.result, { winner: 1, loser: 2, reason: 'wrong_order' });
  assert.equal(ofType(events, 'chip_in_tray')[0].number, 2);
});

test('random variant with a seed plays like any other game', () => {
  const game = createGame({ geometry: miniGeometry(), variant: 'random', seed: 5 });
  const first = game.getState().sides[0].chutes.left[0];
  playTurn(game, 1, [['left', 12]]);
  assert.deepEqual(game.locate(first), { type: 'wheel', wheel: 2, slot: 0 });
});

test('solo: two feeds for the player and for the ghost, the ghost never takes a turn', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo', firstPlayer: 2 });
  assert.equal(game.currentPlayer, 1); // solo always starts with the player
  const state = game.getState();
  for (const side of state.sides) {
    assert.equal(side.chutes.left.length + side.chutes.right.length, 10);
  }
  const events = [];
  for (let i = 0; i < 4; i++) {
    // The same wheel every turn: the opponent-last-wheel rule does not apply.
    assert.deepEqual(game.legalWheels(), [1, 2]);
    events.push(...playTurn(game, 1, [['right', 1], ['left', 1]]));
    assert.equal(game.currentPlayer, 1);
  }
  assert.ok(ofType(events, 'turn_started').every((e) => e.player === 1));
});

test('solo: the coupling moves the ghost chips too', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo' });
  const events = playTurn(game, 1, [['left', 12]]);
  const ghostMoves = ofType(events, 'chip_moved').filter((e) => e.owner === 2);
  assert.deepEqual(ghostMoves.map((e) => [e.chip, e.to.wheel]), [['p2c4n1', 1], ['p2c4n1', 2]]);
});

test('solo: win by finishing, ghost chips do not decide anything', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo' });
  const events = playScript(game, miniScript());
  assert.deepEqual(game.result, { winner: 1, loser: null, reason: 'finished' });
  assert.equal(game.getState().sides[0].tray.length, 10);
  assert.equal(game.getState().sides[1].tray.length, 9);
  assert.deepEqual(ofType(events, 'win'), [{ type: 'win', player: 1, reason: 'finished' }]);
  assert.deepEqual(ofType(events, 'loss'), []);
  assert.deepEqual(game.getState().notes, []);
});

test('solo: the player still loses by their own wrong order', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo', startingOrder: '5-4-3-2-1' });
  playTurn(game, 1, [['left', 12]]);
  const events = playTurn(game, 2, [['right', 12]]);
  assert.deepEqual(game.result, { winner: null, loser: 1, reason: 'wrong_order' });
  assert.deepEqual(ofType(events, 'win'), []);
});

test('solo: a wrong-order ghost chip is only a note in the log', () => {
  const game = createGame({ geometry: miniGeometry({ offset1: 180 }), mode: 'solo', startingOrder: '5-4-3-2-1' });
  // Fetch the player's 5 (it stays in wheel 1) while the ghost's 5 travels on to wheel 2.
  playTurn(game, 1, [['left', 8], ['right', 8]]);
  assert.deepEqual(game.locate('p1c1n5'), { type: 'wheel', wheel: 1, slot: 0 });
  assert.deepEqual(game.locate('p2c3n5'), { type: 'wheel', wheel: 2, slot: 0 });
  // Half a turn of wheel 2 drops the ghost's 5 into the tray, out of order.
  const events = playTurn(game, 2, [['right', 12]]);
  assert.equal(game.result, null);
  assert.equal(game.isOver, false);
  const note = { kind: 'ghost_wrong_order', turnNumber: 2, chip: 'p2c3n5', colour: 3, number: 5 };
  assert.deepEqual(ofType(events, 'note'), [{ type: 'note', ...note }]);
  assert.deepEqual(game.getState().notes, [note]);
  assert.deepEqual(game.exportLog().notes, [note]);
  assert.deepEqual(ofType(events, 'loss'), []);
  // The game goes on.
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.selectWheel(1).ok, true);
});

test('listeners receive the events of accepted actions', () => {
  const game = createGame({ geometry: miniGeometry() });
  const seen = [];
  const stop = game.on((e) => seen.push(e));
  const events = playTurn(game, 1, [['left', 4]]);
  assert.deepEqual(seen, events);
  assert.equal(game.selectWheel(1).ok, false); // refused: nothing is sent
  assert.equal(seen.length, events.length);
  stop();
  playTurn(game, 2, [['left', 1]]);
  assert.equal(seen.length, events.length);
});
