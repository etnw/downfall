// Developer helper: plan key presses that walk chips to the tray.
// Used by scripts/screenshot.js and by a test that checks that the shipped
// geometry can be played at all. Not part of the shipped game.
//
// The planner is greedy, not clever. It takes the chip that is lowest on the
// board and moves it one wheel down at a time:
//   1. turn the receiving wheel until a free slot sits on the contact point,
//   2. turn the giving wheel until the chip leaves it.
// Every candidate is tried on a copy of the state with the real physics, so
// the keys it returns are valid for the engine. Only player 1's side is planned.

import { angleDiff } from '../src/engine/angles.js';
import { resolvePreset, slotAngle, chuteAngle } from '../src/engine/geometry.js';
import { rotateWheel } from '../src/engine/physics.js';
import { cloneState, locateChip } from '../src/engine/state.js';

const SIDE = 0;

// Is the tray of player 1 in order for every colour (1, 2, 3, ...)?
export function trayInOrder(state, chips) {
  const next = {};
  for (const id of state.sides[SIDE].tray) {
    const chip = chips[id];
    const want = (next[chip.colour] || 0) + 1;
    if (chip.number !== want) return false;
    next[chip.colour] = want;
  }
  return true;
}

function freeSlotAt(board, state, wheelIndex, target) {
  const slots = state.sides[SIDE].slots[wheelIndex];
  return slots.some((id, s) => id === null && angleDiff(slotAngle(board, state.wheels, SIDE, wheelIndex, s), target) <= board.wheels[wheelIndex].tolerance + 1e-9);
}

// Turn one wheel step by step in both directions, at most one full turn.
// Returns the shortest { state, presses, direction } for which done(state)
// holds, or null. ok(state) must hold after every step.
function turnUntil(board, chips, state, wheelIndex, done, ok) {
  const w = board.wheels[wheelIndex];
  const maxSteps = Math.ceil(360 / w.keyStep);
  let best = null;
  for (const direction of ['ArrowRight', 'ArrowLeft']) {
    const s = cloneState(state);
    const sign = direction === 'ArrowRight' ? 1 : -1;
    for (let k = 1; k <= maxSteps; k++) {
      rotateWheel(board, s, chips, w.id, sign * w.keyStep, { firstSide: 1 });
      if (!ok(s)) break;
      if (done(s)) {
        if (!best || k < best.presses) best = { state: s, presses: k, direction };
        break;
      }
    }
  }
  return best;
}

function depth(board, loc) {
  if (loc.type === 'tray') return Infinity;
  if (loc.type === 'chute') return -1000 - loc.index;
  return board.wheels[loc.wheel - 1].y;
}

// Plan one hop of one chip. Returns a list of turns [{ wheel, direction, presses }]
// and the new state, or null.
function planHop(board, chips, state, chip, ok) {
  const loc = locateChip(state, chip);
  const left = (s) => {
    const now = locateChip(s, chip);
    return now.type !== loc.type || now.wheel !== loc.wheel;
  };
  if (loc.type === 'chute') {
    if (loc.index !== 0) return null;
    const r = turnUntil(board, chips, state, board.chuteWheel, left, ok);
    return r && { turns: [{ wheel: board.chuteWheel + 1, direction: r.direction, presses: r.presses }], state: r.state };
  }
  const from = loc.wheel - 1;
  let best = null;
  const consider = (turns, endState) => {
    const cost = turns.reduce((n, t) => n + t.presses, 0);
    if (!best || cost < best.cost) best = { turns, state: endState, cost };
  };
  // Maybe turning the giving wheel is enough.
  const direct = turnUntil(board, chips, state, from, left, ok);
  if (direct) consider([{ wheel: from + 1, direction: direct.direction, presses: direct.presses }], direct.state);
  for (const link of board.links.filter((l) => l.from === from)) {
    if (freeSlotAt(board, state, link.to, link.toAngle)) continue; // covered by the direct try
    const ready = turnUntil(board, chips, state, link.to, (s) => freeSlotAt(board, s, link.to, link.toAngle) || left(s), ok);
    if (!ready) continue;
    const first = { wheel: link.to + 1, direction: ready.direction, presses: ready.presses };
    if (left(ready.state)) {
      consider([first], ready.state);
      continue;
    }
    const give = turnUntil(board, chips, ready.state, from, left, ok);
    if (give) consider([first, { wheel: from + 1, direction: give.direction, presses: give.presses }], give.state);
  }
  return best;
}

// Keys that bring `count` more chips of player 1 into the tray.
// With keepOrder the tray must stay in order for each colour (standard rules).
// Keys are '1' to '5', 'ArrowLeft', 'ArrowRight' and 'Enter', as typed in the game.
// Returns { keys, trayCount }; trayCount is lower than asked when the planner got stuck.
export function keysToTray(game, count, { keepOrder = true } = {}) {
  const board = resolvePreset(game.geometry);
  const chips = game.chips;
  const own = Object.values(chips).filter((c) => c.owner === 1);
  let state = cloneState(game.state);
  let wheel = state.selected;
  let turned = state.steps > 0;
  const keys = [];
  const ok = keepOrder ? (s) => trayInOrder(s, chips) : () => true;
  const startCount = state.sides[SIDE].tray.length;
  const target = startCount + count;
  let guard = 0;
  while (state.sides[SIDE].tray.length < target && guard++ < 500) {
    // Lowest chip first; chips further up are tried when it is stuck.
    const order = own
      .map((chip) => ({ chip, d: depth(board, locateChip(state, chip)) }))
      .filter((e) => e.d !== Infinity)
      .sort((a, b) => b.d - a.d);
    let hop = null;
    for (const { chip } of order) {
      hop = planHop(board, chips, state, chip, ok);
      if (hop) break;
    }
    if (!hop) break;
    for (const t of hop.turns) {
      if (wheel !== t.wheel) {
        if (turned) keys.push('Enter');
        keys.push(String(t.wheel));
        wheel = t.wheel;
      }
      for (let i = 0; i < t.presses; i++) keys.push(t.direction);
      turned = true;
    }
    state = hop.state;
  }
  return { keys, trayCount: state.sides[SIDE].tray.length - startCount };
}

// Feed keys from keysToTray (or any such list) to a game. Returns false when
// the engine refuses a key.
export function playKeys(game, keys) {
  for (const k of keys) {
    let r;
    if (k === 'Enter') r = game.endTurn();
    else if (k === 'ArrowLeft') r = game.turn('left');
    else if (k === 'ArrowRight') r = game.turn('right');
    else r = game.selectWheel(Number(k));
    if (!r.ok) return false;
  }
  return true;
}
