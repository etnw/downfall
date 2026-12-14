// Exact simulation of a view with the physics and the rules of the engine.
// Pure, no DOM access.
//
// A view that holds the own side only is simulated with an empty far side.
// That is exact for the own chips: a chip only ever looks at the slots of its
// own side and at the shared wheel angles. What such a simulation cannot see
// is a chip of the far side that ends the game in the middle of a turn.

import { rotateWheel } from '../engine/physics.js';
import { wheelStatuses, judgeTrayChip } from '../engine/rules.js';
import { cloneState } from '../engine/state.js';

function emptySide(board) {
  return {
    chutes: { left: [], right: [] },
    slots: board.wheels.map((w) => new Array(w.slotCount).fill(null)),
    tray: [],
  };
}

// An engine state made from a view: the same fields the physics and the
// rules read. The far side is empty unless the view holds it.
export function stateFromView(view) {
  const sides = [null, null];
  sides[view.player - 1] = structuredClone(view.own);
  sides[2 - view.player] = view.opponent ? structuredClone(view.opponent) : emptySide(view.board);
  return {
    wheels: view.wheels.slice(),
    sides,
    current: view.player,
    turnNumber: view.turnNumber,
    selected: null,
    steps: 0,
    penaltyPending: false,
    lastTurn: view.lastTurn ? { ...view.lastTurn } : null,
    streak: structuredClone(view.streak),
    skipNext: view.skipNext.slice(),
    result: null,
    notes: [],
  };
}

// Wheels the player of the view may turn without a penalty.
export function legalWheelsOf(view, state) {
  return wheelStatuses(view.board, state, view.rules, view.player)
    .filter((s) => s.legal && !s.penalty)
    .map((s) => s.wheel);
}

// One key step of the player of the view, as the engine does it: Right is
// clockwise as that player sees the wheel. Changes the state in place.
// When a chip ends the game the wheel stops and state.result is set.
export function keyStep(view, state, wheel, direction) {
  if (state.result !== null) return state;
  const own = direction === 'right' ? 1 : -1;
  const sign = view.player === 1 ? own : -own;
  const step = view.board.wheels[wheel - 1].keyStep;
  rotateWheel(view.board, state, view.chips, wheel, sign * step, {
    firstSide: view.player,
    onTray: (chip) => {
      const verdict = judgeTrayChip(state, view.chips, view.rules, chip);
      if (!verdict.result) return false;
      state.result = verdict.result;
      return true;
    },
  });
  return state;
}

// A copy of the state after a whole list of steps [{ direction, count }].
export function afterSteps(view, state, wheel, steps) {
  const next = cloneState(state);
  for (const { direction, count } of steps) {
    for (let i = 0; i < count; i++) keyStep(view, next, wheel, direction);
  }
  return next;
}
