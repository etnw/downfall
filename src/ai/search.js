// Medium, "pipeline", and Hard, "hunter": a search over the own turns.
// Pure, no DOM access.
//
// The logic is the one of the measurement lab: the functions search,
// progress, readyLinks, depthSum, exposedChips, enumerate, pick and
// randomSafe of tools/lab/policies.js on the branch analysis-lab (commit
// 9db18d7, file added in 3a3bc6b), with its default numbers. It was moved
// here and runs on the engine's own physics (sim.js) instead of the lab's
// table-driven copy, and on a view (view.js) instead of the lab's state array.
// Changes made on the way: the wheels of the first turn come from the
// engine's rules, so the optional rules are respected; with the beginner
// rules no chip counts as exposed; and the random numbers come from the seed
// and the position, so the same position always gets the same turn.
//
// Each turn every option is tried: every legal wheel, both directions, one
// key step up to a full turn. An option is worth the progress of all own
// chips after it:
//   1000 per hop a chip has made on the shortest way from the chute to the
//   tray, a bonus for every chip that one sweep of a wheel can drop next
//   (its way down is open), a penalty for every own chip in the bottom wheel
//   that is not the next of its colour (the other player could drop it).
// The best options get a second own turn searched, as if the other player
// did nothing, and part of that gain is added. An option that puts an own
// chip into the tray out of order is never taken while another one exists.
// One turn in ten is a random turn that does not lose at once, as in the lab.
//
// pipeline (medium) simulates its own side only. hunter (hard) simulates
// both sides exactly and adds the other player to the value: a turn that
// makes a chip of the other player arrive out of order wins and is taken,
// every hop given to the other player costs, and a chip of the other player
// left exposed in the bottom wheel counts for the hunter. Hard may know the
// other side because it follows from the visible history (see view.js).

import { angleDiff } from '../engine/angles.js';
import { slotAngle, ownViewAngle } from '../engine/geometry.js';
import { cloneState } from '../engine/state.js';
import { makeRng } from '../engine/rng.js';
import { stateFromView, legalWheelsOf, keyStep } from './sim.js';
import { positionSeed } from './easy.js';

export const DEFAULT_PARAMS = {
  epsilon: 0.1, // share of turns played as a random safe move
  lookahead: 2, // own turns searched (1 or 2)
  beam: 6, // first turns that get a second turn searched
  primedBonus: 400, // per own chip that one sweep of a wheel can drop (1000 is one hop)
  exposedPenalty: 2000, // per own chip in the bottom wheel that is not next in its colour
  secondTurnWeight: 0.7, // weight of the gain of the second own turn
  opponentProgressWeight: 0.5, // hunter: cost of one hop given to the other player, in hops
  opponentExposedBonus: 300, // hunter: per chip of the other player left exposed in the bottom wheel
};

const WIN = 1e9;
const DIRECTIONS = ['right', 'left'];

// How an option ends, seen from the mover.
const END_NONE = 0;
const END_WIN = 1; // the mover finished, or a chip of the other player arrived out of order
const END_LOSS = 2; // an own chip arrived out of order, or the other player finished

// Depth of a place in hops on the shortest way from the chute to the tray:
// one number per wheel, and trayDepth for the tray. A chute is depth 0.
const depthCache = new WeakMap();
function depthsOf(board) {
  let found = depthCache.get(board);
  if (found) return found;
  const hopsLeft = board.wheels.map(() => Infinity);
  hopsLeft[board.trayWheel] = 1;
  for (let pass = 0; pass < board.wheels.length; pass++) {
    for (const l of board.links) hopsLeft[l.from] = Math.min(hopsLeft[l.from], hopsLeft[l.to] + 1);
  }
  const trayDepth = hopsLeft[board.chuteWheel] + 1;
  found = { trayDepth, wheel: hopsLeft.map((h) => trayDepth - h) };
  depthCache.set(board, found);
  return found;
}

function createSearch(level, see, { seed = 0, params: overrides = {} } = {}) {
  const params = { ...DEFAULT_PARAMS, ...overrides };

  function chooseTurn(view) {
    if (see && !view.opponent) throw new Error('the level "' + level + '" needs a view with both sides');
    const board = view.board;
    const chips = view.chips;
    const me = view.player - 1;
    const opp = 1 - me;
    const ordered = view.rules.variant !== 'beginner';
    const depths = depthsOf(board);
    const maxSteps = board.wheels.map((w) => Math.ceil(360 / w.keyStep));

    const freeSlotAt = (state, side, wheelIndex, target) => state.sides[side].slots[wheelIndex].some((id, s) => id === null
      && angleDiff(slotAngle(board, state.wheels, side, wheelIndex, s), target) <= board.wheels[wheelIndex].tolerance + 1e-9);

    // Is the chip the next of its colour for the tray of its side?
    const due = (state, side, id) => {
      if (!ordered) return true;
      const chip = chips[id];
      return chip.number === state.sides[side].tray.filter((other) => chips[other].colour === chip.colour).length + 1;
    };

    // Sum of the depths of a side's chips, in hops.
    const depthSum = (state, side) => {
      const s = state.sides[side];
      let sum = s.tray.length * depths.trayDepth;
      s.slots.forEach((slots, w) => {
        for (const id of slots) if (id !== null) sum += depths.wheel[w];
      });
      return sum;
    };

    // Chips of the side in the bottom wheel that would arrive out of order now.
    const exposedChips = (state, side) => state.sides[side].slots[board.trayWheel].filter((id) => id !== null && !due(state, side, id)).length;

    // Progress of a side, the number pipeline maximises.
    const progress = (state, side) => {
      const s = state.sides[side];
      const primed = new Set();
      for (const l of board.links) {
        if (freeSlotAt(state, side, l.to, ownViewAngle(side, l.toAngle))) primed.add(l.from);
      }
      let value = 1000 * depths.trayDepth * s.tray.length;
      s.slots.forEach((slots, w) => {
        for (const id of slots) {
          if (id === null) continue;
          value += 1000 * depths.wheel[w];
          if (w === board.trayWheel) value += due(state, side, id) ? params.primedBonus : -params.exposedPenalty;
          else if (primed.has(w)) value += params.primedBonus;
        }
      });
      // The chip at the exit of a chute is primed while the chute wheel has room.
      if (s.slots[board.chuteWheel].some((id) => id === null)) {
        for (const chute of ['left', 'right']) if (s.chutes[chute].length > 0) value += params.primedBonus;
      }
      return value;
    };

    const start = stateFromView(view);
    const opponentStart = see ? depthSum(start, opp) : 0;
    const endOf = (state) => {
      if (state.result === null) return END_NONE;
      return state.result.winner === view.player ? END_WIN : END_LOSS;
    };
    const valueOf = (state, end) => {
      if (end === END_WIN) return WIN;
      if (end === END_LOSS) return -WIN;
      let v = progress(state, me);
      if (see) {
        v -= 1000 * params.opponentProgressWeight * (depthSum(state, opp) - opponentStart);
        v += params.opponentExposedBonus * exposedChips(state, opp);
      }
      return v;
    };

    // Every option from a state: each wheel, both directions, 1 key step up
    // to a full turn. A direction stops at the step that ends the game.
    const enumerate = (from, wheels) => {
      const list = [];
      for (const wheel of wheels) {
        for (const direction of DIRECTIONS) {
          const s = cloneState(from);
          for (let k = 1; k <= maxSteps[wheel - 1]; k++) {
            keyStep(view, s, wheel, direction);
            const end = endOf(s);
            list.push({ wheel, direction, steps: k, end, value: valueOf(s, end) });
            if (end !== END_NONE) break;
          }
        }
      }
      return list;
    };

    const turnOf = (option) => ({ wheel: option.wheel, steps: [{ direction: option.direction, count: option.steps }] });
    // One of the options: fewest key steps, then the seeded generator.
    const pick = (options, rng) => {
      const least = Math.min(...options.map((o) => o.steps));
      const short = options.filter((o) => o.steps === least);
      return short[short.length === 1 ? 0 : Math.floor(rng() * short.length)];
    };

    const rng = makeRng(positionSeed(seed, view));
    const list = enumerate(start, legalWheelsOf(view, start));
    // Cannot happen: at least three wheels are always legal.
    if (list.length === 0) return { wheel: 1, steps: [{ direction: 'right', count: 1 }] };
    if (rng() < params.epsilon) {
      // A random option that does not lose at once, or any option when all lose.
      const safe = list.filter((o) => o.end !== END_LOSS);
      const pool = safe.length > 0 ? safe : list;
      return turnOf(pool[Math.floor(rng() * pool.length)]);
    }

    const score = list.map((o) => o.value);
    if (params.lookahead >= 2) {
      // A second own turn for the best first turns, as if the other player did nothing.
      const order = list.map((o, i) => i).filter((i) => list[i].value > -WIN && list[i].value < WIN);
      order.sort((a, b) => list[b].value - list[a].value || list[a].steps - list[b].steps || a - b);
      const every = board.wheels.map((w) => w.id);
      for (const i of order.slice(0, params.beam)) {
        const s1 = cloneState(start);
        for (let k = 0; k < list[i].steps; k++) keyStep(view, s1, list[i].wheel, list[i].direction);
        let best = -WIN;
        for (const next of enumerate(s1, every)) if (next.value > best) best = next.value;
        if (best >= WIN) best = WIN / 2;
        if (best > list[i].value) score[i] += params.secondTurnWeight * (best - list[i].value);
      }
    }
    const top = Math.max(...score);
    return turnOf(pick(list.filter((o, i) => score[i] === top), rng));
  }

  return { level, params, chooseTurn };
}

export function createMedium(options) {
  return createSearch('medium', false, options);
}

export function createHard(options) {
  return createSearch('hard', true, options);
}
