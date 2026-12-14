// Easy level, "sequential": brings one chip at a time down the board.
// Pure, no DOM access. Gets the own side only (see view.js).
//
// Each turn it looks at one chip: the own chip that is lowest on the board,
// or the next chip of a chute when none is on a wheel. It plans one hop of
// that chip, one wheel down:
//   1. turn the receiving wheel until a free slot sits on the contact point,
//   2. turn the giving wheel until the chip leaves it.
// A turn is one wheel, so a hop takes one or two turns, and the other player
// moves in between. Nothing is remembered: every turn is planned afresh.
// It does not plan a second chip, and it never makes a step that puts an own
// chip into the tray out of order while a safe step exists. When the chip it
// looks at cannot move (its wheel is locked, or the tray would take it out of
// order) it tries the next chip further up, and when no chip can move it
// makes a small waiting move.
//
// The planner is the one of scripts/solver.js, made to work for either
// player and with the rules about locked wheels.

import { angleDiff } from '../engine/angles.js';
import { slotAngle, ownViewAngle } from '../engine/geometry.js';
import { cloneState, locateChip } from '../engine/state.js';
import { makeRng } from '../engine/rng.js';
import { stateFromView, legalWheelsOf, keyStep } from './sim.js';

const DIRECTIONS = ['right', 'left'];
const WAIT_STEPS = 4; // a waiting move is 1 to 4 key steps

// A number from the seed and the public position, so that the same position
// with the same seed always gives the same choice.
export function positionSeed(seed, view) {
  let h = (seed >>> 0) ^ 0x9e3779b9;
  const mix = (n) => {
    h = Math.imul(h ^ (n | 0), 0x01000193);
    h ^= h >>> 15;
  };
  mix(view.turnNumber);
  mix(view.player);
  for (const angle of view.wheels) mix(Math.round(angle * 1000));
  return h >>> 0;
}

export function createEasy({ seed = 0 } = {}) {
  function chooseTurn(view) {
    const board = view.board;
    const sideIndex = view.player - 1;
    const start = stateFromView(view);
    const legal = legalWheelsOf(view, start);
    const ownChips = Object.values(view.chips).filter((chip) => chip.owner === view.player);
    const ordered = view.rules.variant !== 'beginner';
    // Own chips in the bottom wheel that are not the next of their colour.
    // The other player can drop such a chip into the tray by turning that
    // wheel, so the easy level does not bring one there.
    const early = (state) => {
      if (!ordered) return 0;
      const side = state.sides[sideIndex];
      let count = 0;
      for (const id of side.slots[board.trayWheel]) {
        if (id === null) continue;
        const chip = view.chips[id];
        const due = side.tray.filter((other) => view.chips[other].colour === chip.colour).length + 1;
        if (chip.number !== due) count += 1;
      }
      return count;
    };
    const earlyAtStart = early(start);
    // A state is safe when the own side has not lost. It is fine when it also
    // holds no more early chips in the bottom wheel than before.
    const safeState = (state) => state.result === null || state.result.loser !== view.player;
    const ok = (state) => safeState(state) && early(state) <= earlyAtStart;

    const freeSlotAt = (state, wheelIndex, target) => state.sides[sideIndex].slots[wheelIndex].some((id, s) => id === null
      && angleDiff(slotAngle(board, state.wheels, sideIndex, wheelIndex, s), target) <= board.wheels[wheelIndex].tolerance + 1e-9);

    // Turn one wheel step by step, at most one full turn each way. Returns
    // the shortest { state, direction, count } for which done(state) holds
    // with every step fine, or null.
    const turnUntil = (state, wheelIndex, done) => {
      const wheel = board.wheels[wheelIndex];
      const maxSteps = Math.ceil(360 / wheel.keyStep);
      let best = null;
      for (const direction of DIRECTIONS) {
        const s = cloneState(state);
        for (let k = 1; k <= maxSteps; k++) {
          keyStep(view, s, wheel.id, direction);
          if (!ok(s)) break;
          if (done(s)) {
            if (!best || k < best.count) best = { state: s, direction, count: k };
            break;
          }
          if (s.result !== null) break;
        }
      }
      return best;
    };

    // The ways to move one chip one place down: lists of turns
    // [{ wheel, direction, count }], the first one is the turn to make now.
    const hops = (chip) => {
      const loc = locateChip(start, chip);
      const left = (state) => {
        const now = locateChip(state, chip);
        return now.type !== loc.type || now.wheel !== loc.wheel;
      };
      const found = [];
      const add = (turns) => found.push({ turns, cost: turns.reduce((n, t) => n + t.count, 0) });
      const turnOf = (wheelIndex, r) => ({ wheel: wheelIndex + 1, direction: r.direction, count: r.count });
      if (loc.type === 'chute') {
        if (loc.index !== 0) return found;
        const r = turnUntil(start, board.chuteWheel, left);
        if (r) add([turnOf(board.chuteWheel, r)]);
        return found;
      }
      const from = loc.wheel - 1;
      // Maybe turning the giving wheel is enough.
      const direct = turnUntil(start, from, left);
      if (direct) add([turnOf(from, direct)]);
      for (const link of board.links.filter((l) => l.from === from)) {
        const gate = ownViewAngle(sideIndex, link.toAngle);
        if (freeSlotAt(start, link.to, gate)) continue; // covered by the direct try
        const ready = turnUntil(start, link.to, (s) => freeSlotAt(s, link.to, gate) || left(s));
        if (!ready) continue;
        if (left(ready.state)) {
          add([turnOf(link.to, ready)]);
          continue;
        }
        const give = turnUntil(ready.state, from, left);
        if (give) add([turnOf(link.to, ready), turnOf(from, give)]);
      }
      return found;
    };

    // Lowest chip first, then the chips that wait at the exit of a chute.
    const depth = (chip) => {
      const loc = locateChip(start, chip);
      if (loc.type === 'tray') return null;
      if (loc.type === 'chute') return loc.index === 0 ? -1 : null;
      return board.wheels[loc.wheel - 1].y;
    };
    const order = ownChips
      .map((chip) => ({ chip, d: depth(chip) }))
      .filter((e) => e.d !== null)
      .sort((a, b) => b.d - a.d || (a.chip.id < b.chip.id ? -1 : 1));

    for (const { chip } of order) {
      const usable = hops(chip).filter((hop) => legal.includes(hop.turns[0].wheel));
      if (usable.length === 0) continue;
      // The shortest way, a single turn before a way that needs two.
      usable.sort((a, b) => a.turns.length - b.turns.length || a.cost - b.cost);
      const turn = usable[0].turns[0];
      return { wheel: turn.wheel, steps: [{ direction: turn.direction, count: turn.count }] };
    }

    // No chip can move. A waiting move: a few steps of a wheel that leave
    // every own chip where it is, drawn from the seed and the position.
    const rng = makeRng(positionSeed(seed, view));
    const where = (state) => JSON.stringify(state.sides[sideIndex]);
    const before = where(start);
    const quiet = [];
    const fine = [];
    const safe = [];
    for (const wheel of legal) {
      for (const direction of DIRECTIONS) {
        const s = cloneState(start);
        for (let count = 1; count <= WAIT_STEPS; count++) {
          keyStep(view, s, wheel, direction);
          if (!safeState(s)) break;
          const move = { wheel, steps: [{ direction, count }] };
          safe.push(move);
          if (ok(s)) fine.push(move);
          if (where(s) === before) quiet.push(move);
        }
      }
    }
    const pool = quiet.length > 0 ? quiet : fine.length > 0 ? fine : safe;
    if (pool.length > 0) return pool[Math.floor(rng() * pool.length)];
    // Every step loses. A turn must still be made.
    const wheel = legal.length > 0 ? legal[0] : 1;
    return { wheel, steps: [{ direction: 'right', count: 1 }] };
  }

  return { level: 'easy', chooseTurn };
}
