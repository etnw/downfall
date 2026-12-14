// Play one game between two policies on the fast simulator and measure it.

import { makeRng } from '../../src/engine/rng.js';
import { CHIPS_PER_PLAYER } from '../../src/engine/setup.js';
import { newState, playTurn, clearCounters, legalWheels, directionKey, RES_NONE, RES_FINISHED } from './sim.js';
import { makePolicy, makeOptionList, enumerate, depthSum, END_OPP_WRONG, END_OWN_WRONG, END_OPP_FINISH, END_I_FINISH } from './policies.js';

// Mix whole numbers into one 32 bit seed.
export function mixSeed(...parts) {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h = Math.imul(h ^ (p >>> 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}

function bits(mask) {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n += 1;
  return n;
}

// Chip places as text: 20 characters, player 1's ten chips first (colour by
// colour, number 1 to 5). c is a chute, 1 to 5 a wheel, t the tray.
export function placesText(B, d) {
  let text = '';
  for (let c = 0; c < 2 * CHIPS_PER_PLAYER; c++) {
    const loc = d[B.O.LOC + c];
    text += loc < 0 ? 'c' : loc === B.nW ? 't' : String(loc + 1);
  }
  return text;
}

// Count the options of the player to move in a position (all legal wheels,
// both directions, 1 to a full turn of key steps).
export function countOptions(B, d, list) {
  const me = d[B.O.CUR];
  enumerate(B, d, me, legalWheels(B, d), list, null);
  const out = { options: 0, garble: 0, self: 0, win: 0, oppFinish: 0 };
  for (let i = 0; i < list.n; i++) {
    const w = list.weight[i];
    out.options += w;
    if (list.end[i] === END_OPP_WRONG) out.garble += w;
    if (list.end[i] === END_OWN_WRONG) out.self += w;
    if (list.end[i] === END_I_FINISH) out.win += w;
    if (list.end[i] === END_OPP_FINISH) out.oppFinish += w;
  }
  return out;
}

// config: { policies: [name, name], params: [obj, obj], first: 0 or 1,
//           seed, turnCap, sampleRate, keepMoves }
// Returns { row, positions, moves }. Players are 1 and 2 in the row.
export function playGame(B, config) {
  const O = B.O;
  const first = config.first;
  const d = newState(B, first);
  const policies = [0, 1].map((p) => makePolicy(config.policies[p], B, config.params ? config.params[p] : {}));
  // Generators belong to the seat in the turn order, not to the side, so a
  // game and its mirror image (other first mover) use the same numbers.
  const rngBySeat = [makeRng(mixSeed(config.seed, 1)), makeRng(mixSeed(config.seed, 2))];
  const rngSample = makeRng(mixSeed(config.seed, 3));
  const list = makeOptionList(B);
  const sampleRate = config.sampleRate || 0;

  const per = [0, 1].map(() => ({ turns: 0, steps: 0, hops: 0, chips: 0, multi: 0, productive: 0, interf: 0, oppHops: 0, trayTurns: [] }));
  const positions = [];
  const moves = [];
  let turns = 0;
  let reason = 'stalled';
  let samples = 0;
  let garblePositions = 0;
  let zugzwangPositions = 0;

  while (d[O.RES] === RES_NONE && turns < config.turnCap) {
    const me = d[O.CUR];
    const opp = 1 - me;
    if (sampleRate > 0 && rngSample() < sampleRate) {
      const c = countOptions(B, d, list);
      samples += 1;
      if (c.garble > 0) garblePositions += 1;
      if (c.self === c.options) zugzwangPositions += 1;
      positions.push({
        turn: d[O.TURN],
        mover: me + 1,
        wheels: Array.from(d.subarray(O.ANG, O.ANG + B.nW)),
        places: placesText(B, d),
        tray1: d[O.TRAYN],
        tray2: d[O.TRAYN + 1],
        blocked: d[O.LASTP] === opp ? d[O.LASTW] + 1 : 0,
        options: c.options,
        garble_options: c.garble,
        self_options: c.self,
        win_options: c.win,
        opp_finish_options: c.oppFinish,
      });
    }
    const m = policies[me].choose(d, rngBySeat[me === first ? 0 : 1]);
    clearCounters(B, d);
    const trayBefore = [d[O.TRAYN], d[O.TRAYN + 1]];
    const turnNumber = d[O.TURN];
    const stepsBefore = d[O.ANG + m.wheel];
    playTurn(B, d, m.wheel, m.sign, m.steps);
    turns += 1;
    // Key steps really made (the wheel stops when the game ends).
    let made = m.steps;
    if (d[O.RES] !== RES_NONE) {
      const turned = (((d[O.ANG + m.wheel] - stepsBefore) * m.sign) % 360 + 360) % 360;
      made = turned === 0 ? m.steps : Math.ceil(turned / B.keyStep[m.wheel]);
    }
    if (config.keepMoves) moves.push({ player: me + 1, wheel: m.wheel + 1, direction: directionKey(me, m.sign), steps: made });
    const p = per[me];
    const own = bits(d[O.MASK + me]);
    p.turns += 1;
    p.steps += made;
    p.hops += d[O.HOPS + me];
    p.chips += own;
    if (own >= 2) p.multi += 1;
    if (own >= 1) p.productive += 1;
    if (d[O.HOPS + opp] > 0) p.interf += 1;
    p.oppHops += d[O.HOPS + opp];
    for (let s = 0; s < 2; s++) {
      for (let k = trayBefore[s]; k < d[O.TRAYN + s]; k++) per[s].trayTurns.push(turnNumber);
    }
    if (d[O.RES] !== RES_NONE) {
      if (d[O.RES] === RES_FINISHED) reason = 'finished';
      else reason = d[O.WINNER] === me ? 'forced_wrong_order' : 'own_wrong_order';
    }
  }

  const winner = d[O.RES] === RES_NONE ? 0 : d[O.WINNER] + 1;
  const tray = [d[O.TRAYN], d[O.TRAYN + 1]];
  const rate = (a, b) => (b === 0 ? 0 : Math.round((a / b) * 1e4) / 1e4);
  const row = {
    seed: config.seed,
    first: first + 1,
    winner,
    reason,
    stalled: winner === 0 ? 1 : 0,
    turns,
    steps: per[0].steps + per[1].steps,
    // Chips the loser still had to bring in when the winner finished.
    margin: reason === 'finished' ? CHIPS_PER_PLAYER - tray[2 - winner] : null,
    samples,
    garble_positions: garblePositions,
    zugzwang_positions: zugzwangPositions,
  };
  for (let s = 0; s < 2; s++) {
    const k = 'p' + (s + 1) + '_';
    const p = per[s];
    row[k + 'turns'] = p.turns;
    row[k + 'steps'] = p.steps;
    row[k + 'hops'] = p.hops;
    row[k + 'chips'] = p.chips;
    row[k + 'multi'] = p.multi;
    row[k + 'productive'] = p.productive;
    row[k + 'interf'] = p.interf;
    row[k + 'opp_hops'] = p.oppHops;
    row[k + 'hops_per_turn'] = rate(p.hops, p.turns);
    row[k + 'tray'] = tray[s];
    row[k + 'depth'] = depthSum(B, d, s);
    row[k + 'tray_turns'] = p.trayTurns;
  }
  return { row, positions, moves, state: d };
}
