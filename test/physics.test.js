import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolvePreset,
  layoutForOrder,
  buildChips,
  createState,
  cloneState,
  locateChip,
  slotAngle,
  rotateWheel,
  settle,
  createGame,
} from '../src/engine/index.js';
import { columnGeometry, miniGeometry, gapGeometry, press, playTurn, ofType } from './helpers.js';

// A bare board with chips in the chutes, without any rules.
function bare(geometry) {
  const board = resolvePreset(geometry);
  const layout = layoutForOrder('1-2-3-4-5');
  const layouts = [layout, structuredClone(layout)];
  const chips = buildChips(layouts);
  const state = createState(board, layouts);
  return { board, chips, state };
}

function place(state, chips, id, wheel, slot) {
  const side = state.sides[chips[id].owner - 1];
  for (const chute of ['left', 'right']) side.chutes[chute] = side.chutes[chute].filter((c) => c !== id);
  side.slots[wheel - 1][slot] = id;
}

test('nothing falls at the start position of the column geometry', () => {
  const { board, chips, state } = bare(columnGeometry());
  const events = [];
  assert.equal(settle(board, state, chips, events), false);
  assert.deepEqual(events, []);
});

test('gravity: a chute chip drops into wheel 1 when the slot comes within tolerance', () => {
  const { board, chips, state } = bare(columnGeometry());
  // Player 1's view: counter-clockwise from 0 towards the left chute at 300.
  const { events, halted } = rotateWheel(board, state, chips, 1, -60);
  assert.equal(halted, false);
  assert.equal(ofType(events, 'wheel_rotated').length, 60);
  const moves = ofType(events, 'chip_moved');
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0], {
    type: 'chip_moved',
    chip: 'p1c1n1',
    owner: 1,
    side: 1,
    colour: 1,
    number: 1,
    from: { type: 'chute', chute: 'left' },
    to: { type: 'wheel', wheel: 1, slot: 0 },
  });
  // Tolerance is 2, so the chip falls when the slot is at 302: after 58 sub-steps.
  assert.equal(events.indexOf(moves[0]), 58);
  assert.equal(events[57].angle, 302);
  assert.deepEqual(state.sides[0].chutes.left, ['p1c1n2', 'p1c1n3', 'p1c1n4', 'p1c1n5']);
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 1, slot: 0 });
});

test('a chip needs a free slot on the lower wheel, and a full slot blocks the chute', () => {
  const { board, chips, state } = bare(columnGeometry());
  rotateWheel(board, state, chips, 1, -60); // chip 1 of colour 1 is in wheel 1
  // Wheel 2 has no slot at its 300 contact, so passing the 1 to 2 contact at 120 does nothing.
  // Passing the right chute at 60 does nothing either: the only slot is full.
  const a = rotateWheel(board, state, chips, 1, 190); // 300 over 0 and 60 to 130
  assert.deepEqual(ofType(a.events, 'chip_moved').filter((e) => e.side === 1), []);
  assert.equal(state.sides[0].chutes.right.length, 5);
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 1, slot: 0 });
});

test('gravity: wheel to wheel transfer, then the fixed point holds', () => {
  const { board, chips, state } = bare(columnGeometry());
  rotateWheel(board, state, chips, 1, -60);
  rotateWheel(board, state, chips, 2, 60); // wheel 2 slots at 60, 180, 300: slot 2 waits at 300
  const { events } = rotateWheel(board, state, chips, 1, 180); // 300 to 120
  const mine = ofType(events, 'chip_moved').filter((e) => e.side === 1);
  assert.equal(mine.length, 1);
  assert.deepEqual(mine[0].from, { type: 'wheel', wheel: 1, slot: 0 });
  assert.deepEqual(mine[0].to, { type: 'wheel', wheel: 2, slot: 2 });
  // It fell at 118 (within 2 of 120): 178 sub-steps after 300.
  assert.equal(ofType(events.slice(0, events.indexOf(mine[0])), 'wheel_rotated').length, 178);

  // Fixed point: settling again changes nothing.
  const before = cloneState(state);
  const again = [];
  settle(board, state, chips, again);
  assert.deepEqual(again, []);
  assert.deepEqual(state, before);

  // Chips never move up: turning wheel 1 back over the contact leaves the chip in wheel 2.
  rotateWheel(board, state, chips, 1, -10);
  rotateWheel(board, state, chips, 1, 10);
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 2, slot: 2 });
});

test('coupling: turning a wheel also carries the chips on the other side', () => {
  const { board, chips, state } = bare(columnGeometry());
  rotateWheel(board, state, chips, 1, -60);
  rotateWheel(board, state, chips, 2, 60);
  const { events } = rotateWheel(board, state, chips, 1, 180);
  // Side 2's slot of wheel 1 is at 90 minus the wheel angle in its own view.
  // It passes that side's right chute (60) when the wheel angle is 28.
  const theirs = ofType(events, 'chip_moved').filter((e) => e.side === 2);
  assert.equal(theirs.length, 1);
  assert.equal(theirs[0].chip, 'p2c4n1');
  assert.equal(theirs[0].owner, 2);
  assert.deepEqual(theirs[0].from, { type: 'chute', chute: 'right' });
  const rotationsBefore = ofType(events.slice(0, events.indexOf(theirs[0])), 'wheel_rotated');
  assert.equal(rotationsBefore.at(-1).angle, 28);

  // A chip sitting in a wheel is carried along when that wheel is turned.
  const slotBefore = slotAngle(board, state.wheels, 1, 0, 0);
  rotateWheel(board, state, chips, 1, 40);
  assert.deepEqual(locateChip(state, chips.p2c4n1), { type: 'wheel', wheel: 1, slot: 0 });
  assert.equal(slotAngle(board, state.wheels, 1, 0, 0), (slotBefore - 40 + 360) % 360);
});

test('mirrored direction: one wheel angle, the two sides see opposite turns', () => {
  const { board, chips, state } = bare(columnGeometry());
  rotateWheel(board, state, chips, 2, 30);
  assert.deepEqual(state.wheels, [0, 30, 0, 0, 0]); // one shared angle per wheel
  // Side 1: clockwise, 0 to 30. Side 2 (offset 60): counter-clockwise, 60 to 30.
  assert.equal(slotAngle(board, state.wheels, 0, 1, 0), 30);
  assert.equal(slotAngle(board, state.wheels, 1, 1, 0), 30);
  rotateWheel(board, state, chips, 2, 30);
  assert.equal(slotAngle(board, state.wheels, 0, 1, 0), 60);
  assert.equal(slotAngle(board, state.wheels, 1, 1, 0), 0);
});

test('mirrored direction in a game: the same key turns the shared wheel opposite ways', () => {
  const game = createGame({ geometry: columnGeometry() });
  game.selectWheel(3);
  game.turn('right'); // player 1: clockwise in the front view
  assert.equal(game.getState().wheels[2], 15);
  game.turn('left');
  game.turn('left');
  assert.equal(game.getState().wheels[2], 345);
  game.endTurn();
  game.selectWheel(2);
  game.turn('right'); // player 2: clockwise in the back view
  assert.equal(game.getState().wheels[1], 345);
  // In player 2's own view the slot went clockwise: 60 to 75.
  assert.equal(game.slotAngle(2, 2, 0), 75);
  assert.equal(game.slotAngle(1, 2, 0), 345);
});

test('gravity resolves the lowest wheel first', () => {
  const { board, chips, state } = bare(columnGeometry());
  // Prepare two possible falls at once, by hand:
  // a chip in wheel 4 on the 4 to 5 contact, and wheel 1 open under the left chute.
  state.wheels = [300, 0, 0, 60, 60];
  place(state, chips, 'p1c2n1', 4, 2); // wheel 4 slot 2 is at 240, wheel 5 slot 0 at 60
  const events = [];
  settle(board, state, chips, events);
  assert.deepEqual(events.map((e) => [e.chip, e.from.type, e.to.wheel]), [
    ['p1c2n1', 'wheel', 5],
    ['p1c1n1', 'chute', 1],
  ]);
});

test('fork: from wheel 2 a chip goes to wheel 3 or wheel 4, whichever gate opens', () => {
  for (const [turnBy, target] of [[120, 3], [60, 4]]) {
    const { board, chips, state } = bare(columnGeometry());
    place(state, chips, 'p1c1n1', 2, 1); // wheel 2 slot 1 at 120
    if (target === 3) {
      state.wheels[2] = 60; // wheel 3 slot 0 waits at 60
      state.wheels[3] = 45; // wheel 4 is closed: no slot at its 2 to 4 contact
    }
    // Otherwise wheel 4 slot 0 waits at 0 and wheel 3 has no slot at 60.
    const { events } = rotateWheel(board, state, chips, 2, turnBy);
    const moves = ofType(events, 'chip_moved').filter((e) => e.chip === 'p1c1n1');
    assert.equal(moves.length, 1);
    assert.equal(moves[0].to.wheel, target);
  }
});

test('slow turning: a chip falls in the middle of a key step and the wheel keeps turning', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo' });
  game.selectWheel(1);
  press(game, 'left', 3); // 45 degrees, nothing yet
  assert.equal(ofType(game.events(), 'chip_moved').length, 0);
  const events = press(game, 'left', 1); // 45 to 60, the chute chip falls at 58
  const types = events.map((e) => e.type);
  assert.equal(types.filter((t) => t === 'wheel_rotated').length, 15);
  // 13 sub-steps, then both sides' chips (mirror image geometry), then 2 more sub-steps.
  assert.deepEqual(types.slice(13, 15), ['chip_moved', 'chip_moved']);
  assert.equal(events[12].angle, 302);
  assert.deepEqual(types.slice(15), ['wheel_rotated', 'wheel_rotated']);
  assert.equal(events[13].chip, 'p1c1n1'); // the turning player's side is resolved first
  assert.equal(events[14].chip, 'p2c4n1');
});

test('slow turning: a fall in mid-step cascades to a fixed point within the same sub-step', () => {
  // Special geometry: the left chute sits right above the hand-over point of
  // wheel 1 (both at 180). A chip then drops chute to wheel 1 to wheel 2 at
  // once, and the next chute chip follows into wheel 1.
  const game = createGame({ geometry: miniGeometry({ leftChute: 180 }), mode: 'solo' });
  const mine = (events) => events.filter((e) => e.type === 'wheel_rotated' || e.side === 1);
  game.selectWheel(1);
  press(game, 'left', 11); // 165 degrees, away from the right chute
  assert.equal(ofType(game.events(), 'chip_moved').length, 0);
  const events = mine(press(game, 'left', 1)); // the slot reaches 182 after 13 sub-steps
  const moves = ofType(events, 'chip_moved');
  assert.deepEqual(moves.map((e) => [e.chip, e.from.type, e.to.wheel]), [
    ['p1c1n1', 'chute', 1],
    ['p1c1n1', 'wheel', 2],
    ['p1c1n2', 'chute', 1],
  ]);
  // All three happen between the same two sub-steps.
  assert.equal(events.indexOf(moves[0]), 13);
  assert.equal(events[12].angle, 182);
  assert.deepEqual(events.slice(13, 16), moves);
  assert.equal(ofType(events.slice(16), 'wheel_rotated').length, 2);
  // The second chip stays in wheel 1: the receiving slot of wheel 2 is now full.
  assert.deepEqual(game.locate('p1c1n2'), { type: 'wheel', wheel: 1, slot: 0 });
  assert.deepEqual(game.locate('p1c1n1'), { type: 'wheel', wheel: 2, slot: 0 });
});

test('a wheel can be turned by more than 360 degrees in one turn', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'solo' });
  game.selectWheel(1);
  const events = press(game, 'right', 30); // 450 degrees
  assert.equal(game.getState().wheels[0], 90);
  const mine = ofType(events, 'chip_moved').filter((e) => e.side === 1);
  // Right chute at 58, hand-over at 178, left chute at 298. At 418 the slot is full.
  assert.deepEqual(mine.map((e) => [e.chip, e.from.type, e.to.wheel]), [
    ['p1c2n1', 'chute', 1],
    ['p1c2n1', 'wheel', 2],
    ['p1c1n1', 'chute', 1],
  ]);
});

test('physics is deterministic', () => {
  const run = () => {
    const { board, chips, state } = bare(columnGeometry());
    const events = [];
    for (const [wheel, delta] of [[1, -60], [2, 60], [1, 180], [2, -75], [4, 400], [3, -33], [5, 144], [1, 720]]) {
      events.push(...rotateWheel(board, state, chips, wheel, delta).events);
    }
    return { state, events };
  };
  assert.deepEqual(run(), run());
});

// ---- transfer across a rim gap (hand-made geometry with exact angles) ----
// gapGeometry: gates at 180 on wheel 1 (tolerance 30) and at 0 on wheel 2
// (tolerance asin(10 / 40), about 14.48). Wheel 2 has slot 0 at 90 plus its angle.

test('gap: nothing falls at the start position', () => {
  const { board, chips, state } = bare(gapGeometry());
  const events = [];
  settle(board, state, chips, events);
  assert.deepEqual(events, []);
});

test('gap: the chip crosses when the lower slot comes within its own tolerance', () => {
  const { board, chips, state } = bare(gapGeometry());
  place(state, chips, 'p1c1n1', 1, 0);
  state.wheels[0] = 180; // the chip is on the gate of wheel 1
  state.wheels[1] = 285; // slot 0 of wheel 2 at 15, outside 14.48
  const events = [];
  settle(board, state, chips, events);
  assert.deepEqual(events, []);
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 1, slot: 0 });
  const r = rotateWheel(board, state, chips, 2, -1); // slot 0 at 14
  const moves = ofType(r.events, 'chip_moved');
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].from, { type: 'wheel', wheel: 1, slot: 0 });
  assert.deepEqual(moves[0].to, { type: 'wheel', wheel: 2, slot: 0 });
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 2, slot: 0 });
});

test('gap: the chip crosses when the upper slot comes within its own, wider tolerance', () => {
  const { board, chips, state } = bare(gapGeometry());
  place(state, chips, 'p1c1n1', 1, 0);
  state.wheels[0] = 149; // 31 degrees before the gate, outside 30
  state.wheels[1] = 270; // slot 0 of wheel 2 exactly on its gate
  const events = [];
  settle(board, state, chips, events);
  assert.deepEqual(events, []);
  const r = rotateWheel(board, state, chips, 1, 1); // 150: exactly on the edge of the tolerance
  assert.equal(ofType(r.events, 'chip_moved').length, 1);
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 2, slot: 0 });
});

test('gap: the tolerance of the lower wheel is not the one of the upper wheel', () => {
  // 20 degrees is inside the 30 of wheel 1 and outside the 14.48 of wheel 2.
  const { board, chips, state } = bare(gapGeometry());
  place(state, chips, 'p1c1n1', 1, 0);
  state.wheels[0] = 160; // 20 from the gate of wheel 1: inside
  state.wheels[1] = 290; // 20 from the gate of wheel 2: outside
  const events = [];
  settle(board, state, chips, events);
  assert.deepEqual(events, []);
  state.wheels[0] = 180;
  state.wheels[1] = 256; // 14 before the gate: inside
  settle(board, state, chips, events);
  assert.equal(ofType(events, 'chip_moved').length, 1);
});

test('gap: a chip stays in the upper wheel and is carried past when the lower slot is taken', () => {
  const { board, chips, state } = bare(gapGeometry());
  place(state, chips, 'p1c1n1', 1, 0);
  place(state, chips, 'p1c1n2', 2, 0);
  state.wheels[0] = 140;
  state.wheels[1] = 270; // the occupied slot 0 of wheel 2 sits on the gate
  const r = rotateWheel(board, state, chips, 1, 80); // through the whole window of wheel 1
  assert.equal(ofType(r.events, 'chip_moved').length, 0);
  assert.deepEqual(locateChip(state, chips.p1c1n1), { type: 'wheel', wheel: 1, slot: 0 });
  assert.equal(state.wheels[0], 220);
});

test('gap: a chip walks from the chute across the gap into the tray by key presses', () => {
  const game = createGame({ geometry: gapGeometry(), mode: 'solo' });
  const chip = 'p1c1n1';
  // Wheel 2: slot 0 from 90 to 0, onto the gate under wheel 1.
  playTurn(game, 2, [['left', 6]]);
  // Wheel 1 to the left: the slot reaches 330, the edge of the left chute window, after 2 presses.
  game.selectWheel(1);
  press(game, 'left', 1);
  assert.equal(game.state.sides[0].chutes.left.length, 5);
  press(game, 'left', 1);
  assert.deepEqual(locateChip(game.state, game.chips[chip]), { type: 'wheel', wheel: 1, slot: 0 });
  // On to 225, still 45 from the gate.
  press(game, 'left', 7);
  assert.deepEqual(locateChip(game.state, game.chips[chip]), { type: 'wheel', wheel: 1, slot: 0 });
  // The next press ends at 210, the edge of the window: the chip crosses in its last sub-step.
  const events = press(game, 'left', 1);
  const move = ofType(events, 'chip_moved').find((e) => e.chip === chip);
  assert.deepEqual(move.to, { type: 'wheel', wheel: 2, slot: 0 });
  assert.equal(events.filter((e) => e.type === 'wheel_rotated').length, 15);
  game.endTurn();
  // Wheel 2 to the right: the tray exit at 180 is reached at 166, in the 12th press.
  game.selectWheel(2);
  press(game, 'right', 11);
  assert.equal(game.state.sides[0].tray.length, 0);
  press(game, 'right', 1);
  assert.deepEqual(game.state.sides[0].tray, [chip]);
});
