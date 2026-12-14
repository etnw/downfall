// Hand-made test geometries with exact angles, and small helpers.
// These are NOT the game's geometry. They exist so that tests do not depend
// on the placeholder values in config/geometry.json.

import assert from 'node:assert/strict';

// Five wheels with the real slot counts and key steps. Every contact angle is
// given by hand (linkOverrides), all on multiples of the key steps.
export function columnGeometry() {
  return {
    status: 'test',
    slotTolerance: 2,
    chuteAngles: { left: 300, right: 60 },
    trayExitAngle: 120,
    wheels: [
      { id: 1, diameter: 10, x: 50, y: 10, startAngle: 0, sideOffset: 90, slotCount: 1, keyStep: 15 },
      { id: 2, diameter: 10, x: 80, y: 30, startAngle: 0, sideOffset: 60, slotCount: 3, keyStep: 15 },
      { id: 3, diameter: 10, x: 20, y: 50, startAngle: 0, sideOffset: 90, slotCount: 2, keyStep: 15 },
      { id: 4, diameter: 10, x: 80, y: 70, startAngle: 0, sideOffset: 45, slotCount: 4, keyStep: 15 },
      { id: 5, diameter: 10, x: 20, y: 90, startAngle: 0, sideOffset: 36, slotCount: 5, keyStep: 12 },
    ],
    links: [[1, 2], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]],
    linkOverrides: {
      '1-2': { fromAngle: 120, toAngle: 300 },
      '2-3': { fromAngle: 240, toAngle: 60 },
      '2-4': { fromAngle: 180, toAngle: 0 },
      '3-4': { fromAngle: 90, toAngle: 270 },
      '3-5': { fromAngle: 180, toAngle: 0 },
      '4-5': { fromAngle: 240, toAngle: 60 },
    },
  };
}

// Two wheels: chute to wheel 1 (one slot) to wheel 2 (two slots) to the tray.
// With side offsets of 0 the two sides are exact mirror images, so both
// players' chips move in the same sub-steps.
//   wheel 1: picks up at 300 (left chute) or 60 (right chute), hands over at 180
//   wheel 2: receives at 0, drops into the tray at 180
export function miniGeometry({ offset1 = 0, offset2 = 0, leftChute = 300 } = {}) {
  return {
    status: 'test',
    slotTolerance: 2,
    chuteWheel: 1,
    trayWheel: 2,
    chuteAngles: { left: leftChute, right: 60 },
    trayExitAngle: 180,
    wheels: [
      { id: 1, diameter: 10, x: 0, y: 0, startAngle: 0, sideOffset: offset1, slotCount: 1, keyStep: 15 },
      { id: 2, diameter: 10, x: 0, y: 30, startAngle: 0, sideOffset: offset2, slotCount: 2, keyStep: 15 },
    ],
    links: [[1, 2]],
    linkOverrides: { '1-2': { fromAngle: 180, toAngle: 0 } },
  };
}

// Two wheels that do not touch, with a linear slot width instead of an angle.
//   wheel 1: radius 10, one slot at 0. Tolerance asin(10 / 20) = 30 degrees.
//   wheel 2: radius 20, slots at 90 and 270. Tolerance asin(10 / 40), about 14.48 degrees.
//   rim gap 4 along the centre line (0.4 of the smaller radius), gates at 180 and 0.
// Side offsets are 0, so the two sides are mirror images.
export function gapGeometry() {
  return {
    status: 'test',
    slotWidth: 10,
    hubRadius: 3,
    maxRimGap: 0.5,
    chuteWheel: 1,
    trayWheel: 2,
    chuteAngles: { left: 300, right: 60 },
    trayExitAngle: 180,
    wheels: [
      { id: 1, diameter: 20, x: 0, y: 0, startAngle: 0, sideOffset: 0, slotCount: 1, keyStep: 15, slotInner: 0.4, arrowAngle: 30 },
      { id: 2, diameter: 40, x: 0, y: 34, startAngle: 90, sideOffset: 0, slotCount: 2, keyStep: 15, slotInner: 0.5, arrowAngle: 300 },
    ],
    links: [[1, 2]],
  };
}

// Press a direction key n times. Every press must be accepted.
// Returns all events of the presses.
export function press(game, direction, n = 1) {
  const events = [];
  for (let i = 0; i < n; i++) {
    const r = game.turn(direction);
    assert.equal(r.ok, true, 'turn refused: ' + r.reason);
    events.push(...r.events);
    if (game.isOver) break;
  }
  return events;
}

// One whole turn: select the wheel, do the moves ([[direction, presses], ...])
// and end the turn (unless the game ended). Returns all events.
export function playTurn(game, wheel, moves) {
  const events = [];
  const sel = game.selectWheel(wheel);
  assert.equal(sel.ok, true, 'select refused: ' + sel.reason);
  events.push(...sel.events);
  for (const [direction, n] of moves) {
    events.push(...press(game, direction, n));
    if (game.isOver) return events;
  }
  const end = game.endTurn();
  assert.equal(end.ok, true, 'end refused: ' + end.reason);
  events.push(...end.events);
  return events;
}

// A harmless turn: one step right and back.
export function wiggle(game, wheel) {
  return playTurn(game, wheel, [['right', 1], ['left', 1]]);
}

// Script for the symmetric mini geometry. One player only turns wheel 1 and
// the other only turns wheel 2. Each pair of turns sends one chip per side to
// the tray. Returns the list of turns: [wheel, moves].
//   wheel 1 turns: fetch a chip from a chute and hand it to wheel 2
//   wheel 2 turns: half a turn, which drops the chip into the tray
export function miniScript() {
  const turns = [];
  const half = [2, [['right', 12]]];
  turns.push([1, [['left', 12]]], half); // 0 to 300 (left chute) to 180
  for (let i = 0; i < 4; i++) turns.push([1, [['right', 8], ['left', 8]]], half); // 180 to 300 and back
  for (let i = 0; i < 5; i++) turns.push([1, [['left', 8], ['right', 8]]], half); // 180 to 60 and back
  return turns;
}

// Play the script until it ends or the game is over. Returns all events.
export function playScript(game, turns) {
  const events = [];
  for (const [wheel, moves] of turns) {
    if (game.isOver) break;
    events.push(...playTurn(game, wheel, moves));
  }
  return events;
}

// Test set-up only: take a chip out of wherever it is and put it in a slot.
export function putChip(game, chipId, wheel, slot) {
  const chip = game.chips[chipId];
  const side = game.state.sides[chip.owner - 1];
  for (const chute of ['left', 'right']) side.chutes[chute] = side.chutes[chute].filter((id) => id !== chipId);
  side.slots.forEach((slots) => slots.forEach((id, i) => { if (id === chipId) slots[i] = null; }));
  side.tray = side.tray.filter((id) => id !== chipId);
  side.slots[wheel - 1][slot] = chipId;
}

// Test set-up only: move a chip straight into the tray.
export function trayChip(game, chipId) {
  const chip = game.chips[chipId];
  const side = game.state.sides[chip.owner - 1];
  for (const chute of ['left', 'right']) side.chutes[chute] = side.chutes[chute].filter((id) => id !== chipId);
  side.slots.forEach((slots) => slots.forEach((id, i) => { if (id === chipId) slots[i] = null; }));
  side.tray.push(chipId);
}

export function ofType(events, type) {
  return events.filter((e) => e.type === type);
}
