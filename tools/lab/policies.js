// Policies: each one chooses, for the player to move, a wheel, an absolute
// rotation sign and a number of key steps. All of them are heuristics.
// They work with absolute rotation signs and sums over chips, so on a board
// whose two sides are equal they play the same on both sides.

import { CHIPS_PER_PLAYER, CHIPS_PER_COLOUR } from '../../src/engine/setup.js';
import { keyStep, wheelLegal, blindCopy, clearCounters, RES_NONE, RES_WRONG_ORDER } from './sim.js';

export const POLICY_NAMES = ['random', 'sequential', 'pipeline', 'hunter'];

export const DEFAULT_PARAMS = {
  epsilon: 0.1, // share of turns played as a random safe move (all but "random")
  lookahead: 2, // own turns searched by pipeline and hunter (1 or 2)
  beam: 6, // first turns that get a second turn searched
  primedBonus: 400, // per own chip that one sweep of a wheel can drop (1000 is one hop)
  exposedPenalty: 2000, // per own chip in the tray wheel that is not next in its colour
  secondTurnWeight: 0.7, // weight of the gain of the second own turn
  opponentProgressWeight: 0.5, // hunter: cost of one hop given to the opponent, in hops
  opponentExposedBonus: 300, // hunter: per opponent chip left exposed in the tray wheel
};

// How an option ends, seen from the mover.
export const END_NONE = 0;
export const END_I_FINISH = 1;
export const END_OPP_WRONG = 2; // an opponent chip arrived out of order: the mover wins
export const END_OWN_WRONG = 3; // an own chip arrived out of order: the mover loses
export const END_OPP_FINISH = 4;

const WIN = 1e9;

function endCode(B, d, me) {
  const O = B.O;
  if (d[O.RES] === RES_NONE) return END_NONE;
  if (d[O.RES] === RES_WRONG_ORDER) return d[O.WINNER] === me ? END_OPP_WRONG : END_OWN_WRONG;
  return d[O.WINNER] === me ? END_I_FINISH : END_OPP_FINISH;
}

// Bits of the links whose lower wheel has a free slot on the contact point.
export function readyLinks(B, d, side) {
  const O = B.O;
  let mask = 0;
  for (const l of B.links) {
    const t = l.toTab[side][d[O.ANG + l.to]];
    if (t >= 0 && d[O.SLOT + side * B.totalSlots + B.slotBase[l.to] + t] < 0) mask |= 1 << l.linkIndex;
  }
  return mask;
}

// Sum of the depths of a side's chips, in hops (chute 0, tray B.trayDepth).
export function depthSum(B, d, side) {
  const O = B.O;
  let sum = 0;
  for (let c = side * CHIPS_PER_PLAYER; c < (side + 1) * CHIPS_PER_PLAYER; c++) {
    const loc = d[O.LOC + c];
    if (loc >= 0) sum += B.depth[loc];
  }
  return sum;
}

// Chips of the side in the tray wheel that would arrive out of order now.
export function exposedChips(B, d, side) {
  const O = B.O;
  const base = O.SLOT + side * B.totalSlots + B.slotBase[B.trayWheel];
  let n = 0;
  for (let s = 0; s < B.slotCount[B.trayWheel]; s++) {
    const chip = d[base + s];
    if (chip >= 0 && B.chipNumber[chip] !== d[O.NEXT + B.chipColour[chip]] + 1) n += 1;
  }
  return n;
}

// Progress of a side, the number pipeline maximises (see README):
// 1000 per hop of depth, plus a bonus per "primed" chip, minus a penalty per
// exposed chip. Whole numbers only, so sums do not depend on the chip order.
export function progress(B, d, side, params) {
  const O = B.O;
  const ready = readyLinks(B, d, side);
  let primedWheels = 0;
  for (const l of B.links) if (ready & (1 << l.linkIndex)) primedWheels |= 1 << l.from;
  let value = 0;
  for (let c = side * CHIPS_PER_PLAYER; c < (side + 1) * CHIPS_PER_PLAYER; c++) {
    const loc = d[O.LOC + c];
    if (loc < 0) continue;
    value += 1000 * B.depth[loc];
    if (loc === B.nW) continue;
    if (loc === B.trayWheel) {
      if (B.chipNumber[c] === d[O.NEXT + B.chipColour[c]] + 1) value += params.primedBonus;
      else value -= params.exposedPenalty;
    } else if (primedWheels & (1 << loc)) {
      value += params.primedBonus;
    }
  }
  // The chip at the exit of a chute is primed while the chute wheel has room.
  const first = O.SLOT + side * B.totalSlots + B.slotBase[B.chuteWheel];
  let room = false;
  for (let s = 0; s < B.slotCount[B.chuteWheel]; s++) room = room || d[first + s] < 0;
  if (room) {
    for (let k = 0; k < 2; k++) if (d[O.HEAD + side * 2 + k] < CHIPS_PER_COLOUR) value += params.primedBonus;
  }
  return value;
}

// List of options: every wheel in `wheels`, both signs, 1 to a full turn of
// key steps. A direction stops at the step that ends the game; that last
// option stands for all longer ones (weight says how many).
export function makeOptionList(B) {
  const max = B.nW * 2 * Math.max(...B.maxSteps);
  return {
    n: 0,
    wheel: new Int8Array(max),
    sign: new Int8Array(max),
    steps: new Int16Array(max),
    end: new Int8Array(max),
    weight: new Int16Array(max),
    moved: new Int16Array(max), // own chips that moved (bits)
    ready: new Int16Array(max), // own ready links after the option (bits)
    value: new Float64Array(max),
    scratch: new Int16Array(B.size),
  };
}

export function enumerate(B, start, me, wheels, list, valueFn) {
  const O = B.O;
  const d = list.scratch;
  let n = 0;
  for (const w of wheels) {
    for (let sign = 1; sign >= -1; sign -= 2) {
      d.set(start);
      clearCounters(B, d);
      for (let k = 1; k <= B.maxSteps[w]; k++) {
        const over = keyStep(B, d, w, sign, me);
        list.wheel[n] = w;
        list.sign[n] = sign;
        list.steps[n] = k;
        list.end[n] = endCode(B, d, me);
        list.weight[n] = over ? B.maxSteps[w] - k + 1 : 1;
        list.moved[n] = d[O.MASK + me];
        list.ready[n] = valueFn ? 0 : readyLinks(B, d, me);
        list.value[n] = valueFn ? valueFn(d, list.end[n]) : 0;
        n += 1;
        if (over) break;
      }
    }
  }
  list.n = n;
  return list;
}

function allWheels(B) {
  return B.board.wheels.map((w, i) => i);
}

function move(list, i) {
  return { wheel: list.wheel[i], sign: list.sign[i], steps: list.steps[i] };
}

// Pick one of the indexes: fewest key steps, then the seeded generator.
function pick(list, indexes, rng) {
  let least = Infinity;
  for (const i of indexes) least = Math.min(least, list.steps[i]);
  const short = indexes.filter((i) => list.steps[i] === least);
  return short[short.length === 1 ? 0 : Math.floor(rng() * short.length)];
}

function loses(end) {
  return end === END_OWN_WRONG || end === END_OPP_FINISH;
}

// A random option that does not lose at once, or any option when all lose.
function randomSafe(list, rng) {
  const safe = [];
  for (let i = 0; i < list.n; i++) if (!loses(list.end[i])) safe.push(i);
  if (safe.length === 0) return move(list, Math.floor(rng() * list.n));
  return move(list, safe[Math.floor(rng() * safe.length)]);
}

// ---- random ----

function chooseRandom(B, d, rng) {
  const wheels = [];
  for (let w = 0; w < B.nW; w++) if (wheelLegal(B, d, w)) wheels.push(w);
  const wheel = wheels[Math.floor(rng() * wheels.length)];
  const sign = rng() < 0.5 ? 1 : -1;
  return { wheel, sign, steps: 1 + Math.floor(rng() * B.maxSteps[wheel]) };
}

// ---- sequential (the "child") ----

// Own chips that could move, most advanced first. Ties: lower number, then
// the chute side (mirrored for player 2, whose left chute is player 1's right).
function chipOrder(B, d, me) {
  const O = B.O;
  const out = [];
  for (let k = 0; k < 2; k++) {
    const head = d[O.HEAD + me * 2 + k];
    if (head < CHIPS_PER_COLOUR) out.push(B.chuteList[me][k][head]);
  }
  for (let c = me * CHIPS_PER_PLAYER; c < (me + 1) * CHIPS_PER_PLAYER; c++) {
    if (d[O.LOC + c] >= 0 && d[O.LOC + c] < B.nW) out.push(c);
  }
  const depth = (c) => (d[O.LOC + c] < 0 ? 0 : B.depth[d[O.LOC + c]]);
  const colourKey = (c) => (me === 0 ? B.chipColour[c] : 3 - B.chipColour[c]);
  return out.sort((a, b) => depth(b) - depth(a) || B.chipNumber[a] - B.chipNumber[b] || colourKey(a) - colourKey(b));
}

function chooseSequential(B, d, rng, params, work) {
  const O = B.O;
  const me = d[O.CUR];
  const wheels = [];
  for (let w = 0; w < B.nW; w++) if (wheelLegal(B, d, w)) wheels.push(w);
  const blind = blindCopy(B, d, me, work.blind);
  const list = enumerate(B, blind, me, wheels, work.list, null);
  if (rng() < params.epsilon) return randomSafe(list, rng);
  const readyNow = readyLinks(B, blind, me);
  for (const chip of chipOrder(B, blind, me)) {
    const bit = 1 << (chip % CHIPS_PER_PLAYER);
    // A turn that makes this chip hop.
    const direct = [];
    for (let i = 0; i < list.n; i++) if (!loses(list.end[i]) && list.moved[i] & bit) direct.push(i);
    if (direct.length > 0) return move(list, pick(list, direct, rng));
    // Else open the way: bring a free slot of a wheel below to the contact point.
    const loc = blind[O.LOC + chip];
    if (loc < 0) continue;
    const prepare = [];
    for (const l of B.outLinks[loc]) {
      if (readyNow & (1 << l.linkIndex)) continue;
      for (let i = 0; i < list.n; i++) {
        if (list.wheel[i] === l.to && !loses(list.end[i]) && list.ready[i] & (1 << l.linkIndex) && !(list.moved[i] & bit)) prepare.push(i);
      }
    }
    if (prepare.length > 0) return move(list, pick(list, prepare, rng));
  }
  return randomSafe(list, rng);
}

// ---- pipeline (the "parent") and hunter ----

// Search one or two own turns. With see = false the opponent's chips are
// taken off the board first (own side only). With see = true the full state
// is simulated and the opponent terms are added to the value.
function search(B, d, rng, params, work, see) {
  const O = B.O;
  const me = d[O.CUR];
  const opp = 1 - me;
  const wheels = [];
  for (let w = 0; w < B.nW; w++) if (wheelLegal(B, d, w)) wheels.push(w);
  const start = see ? d : blindCopy(B, d, me, work.blind);
  const oppStart = see ? depthSum(B, start, opp) : 0;
  const value = (s, end) => {
    if (end === END_I_FINISH || end === END_OPP_WRONG) return WIN;
    if (loses(end)) return -WIN;
    let v = progress(B, s, me, params);
    if (see) {
      v -= 1000 * params.opponentProgressWeight * (depthSum(B, s, opp) - oppStart);
      v += params.opponentExposedBonus * exposedChips(B, s, opp);
    }
    return v;
  };
  const list = enumerate(B, start, me, wheels, work.list, value);
  if (rng() < params.epsilon) return randomSafe(list, rng);

  const score = new Float64Array(list.n);
  for (let i = 0; i < list.n; i++) score[i] = list.value[i];
  if (params.lookahead >= 2) {
    // Second own turn for the best first turns, as if the opponent did nothing.
    const order = [];
    for (let i = 0; i < list.n; i++) if (list.value[i] > -WIN && list.value[i] < WIN) order.push(i);
    order.sort((a, b) => list.value[b] - list.value[a] || list.steps[a] - list.steps[b] || a - b);
    const every = allWheels(B);
    for (const i of order.slice(0, params.beam)) {
      const s1 = work.second;
      s1.set(start);
      for (let k = 0; k < list.steps[i]; k++) keyStep(B, s1, list.wheel[i], list.sign[i], me);
      const next = enumerate(B, s1, me, every, work.list2, value);
      let best = -WIN;
      for (let j = 0; j < next.n; j++) if (next.value[j] > best) best = next.value[j];
      if (best >= WIN) best = WIN / 2;
      if (best > list.value[i]) score[i] += params.secondTurnWeight * (best - list.value[i]);
    }
  }
  let top = -Infinity;
  for (let i = 0; i < list.n; i++) if (score[i] > top) top = score[i];
  const best = [];
  for (let i = 0; i < list.n; i++) if (score[i] === top) best.push(i);
  return move(list, pick(list, best, rng));
}

// A policy object for one game. choose(d, rng) returns { wheel, sign, steps }.
export function makePolicy(name, B, overrides = {}) {
  const params = { ...DEFAULT_PARAMS, ...overrides };
  const work = {
    blind: new Int16Array(B.size),
    second: new Int16Array(B.size),
    list: makeOptionList(B),
    list2: makeOptionList(B),
  };
  if (name === 'random') return { name, params, choose: (d, rng) => chooseRandom(B, d, rng) };
  if (name === 'sequential') return { name, params, choose: (d, rng) => chooseSequential(B, d, rng, params, work) };
  if (name === 'pipeline') return { name, params, choose: (d, rng) => search(B, d, rng, params, work, false) };
  if (name === 'hunter') return { name, params, choose: (d, rng) => search(B, d, rng, params, work, true) };
  throw new Error('unknown policy "' + name + '" (known: ' + POLICY_NAMES.join(', ') + ')');
}
