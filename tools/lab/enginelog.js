// Bridge to the real engine: write a lab game as an engine log (the format
// of Game.exportLog) and replay it on the engine to compare the outcome.

import { replay, LOG_FORMAT, LOG_VERSION } from '../../src/engine/game.js';
import { buildLayouts, CHIPS_PER_PLAYER } from '../../src/engine/setup.js';
import { RES_NONE, RES_FINISHED } from './sim.js';

// moves: [{ player, wheel, direction, steps }] as kept by playGame.
// The log is built without running the engine; engineReplay checks it.
export function engineLog(B, presetName, first, moves, result) {
  const actions = [];
  moves.forEach((m, i) => {
    actions.push({ player: m.player, type: 'select', wheel: m.wheel });
    for (let k = 0; k < m.steps; k++) actions.push({ player: m.player, type: 'turn', direction: m.direction });
    const last = i === moves.length - 1;
    if (!(last && result)) actions.push({ player: m.player, type: 'end' });
  });
  return {
    format: LOG_FORMAT,
    version: LOG_VERSION,
    setup: {
      mode: 'two_player',
      variant: 'standard',
      startingOrder: B.startingOrder,
      chuteA: B.chuteA,
      seed: null,
      randomPerPlayer: false,
      firstPlayer: first,
      threeInARowLimit: false,
      classicPenalty: false,
    },
    geometryPreset: presetName,
    geometry: B.preset,
    initialChutes: buildLayouts({ variant: 'standard', startingOrder: B.startingOrder, chuteA: B.chuteA }),
    actions,
    result,
    notes: [],
  };
}

// Result of a finished simulator state in the engine's form, or null.
export function simResult(B, d) {
  const O = B.O;
  if (d[O.RES] === RES_NONE) return null;
  const winner = d[O.WINNER] + 1;
  return { winner, loser: 3 - winner, reason: d[O.RES] === RES_FINISHED ? 'finished' : 'wrong_order' };
}

// Replay a log on the engine and list every difference to the simulator
// state (empty list: the two agree on wheels, chutes, slots, trays, result).
export function engineDifferences(B, d, log) {
  const O = B.O;
  const game = replay(log);
  const diffs = [];
  const same = (what, a, b) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) diffs.push(what + ': engine ' + JSON.stringify(a) + ', lab ' + JSON.stringify(b));
  };
  same('wheels', game.state.wheels, Array.from(d.subarray(O.ANG, O.ANG + B.nW)));
  same('result', game.result, simResult(B, d));
  if (!game.isOver) same('player to move', game.currentPlayer, d[O.CUR] + 1);
  for (let side = 0; side < 2; side++) {
    const e = game.state.sides[side];
    const name = (c) => (c < 0 ? null : B.chipId[c]);
    const slots = B.slotCount.map((n, w) => {
      const base = O.SLOT + side * B.totalSlots + B.slotBase[w];
      return Array.from(d.subarray(base, base + n), name);
    });
    same('slots of side ' + (side + 1), e.slots, slots);
    const tray = Array.from(d.subarray(O.TRAYLIST + side * CHIPS_PER_PLAYER, O.TRAYLIST + side * CHIPS_PER_PLAYER + d[O.TRAYN + side]), name);
    same('tray of side ' + (side + 1), e.tray, tray);
    ['left', 'right'].forEach((chute, k) => {
      const rest = Array.from(B.chuteList[side][k].subarray(d[O.HEAD + side * 2 + k]), name);
      same(chute + ' chute of side ' + (side + 1), e.chutes[chute], rest);
    });
  }
  return diffs;
}
