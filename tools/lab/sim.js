// Fast simulator for the lab. Same physics and rules as src/engine, but on
// one flat Int16Array with lookup tables, so that a policy can try thousands
// of turns per move. The tables are filled with the engine's own geometry
// functions, and test/lab-sim.test.js replays lab games on the real engine
// and compares every chip. Standard two-player rules only, optional rules off.
//
// Sides and players count from 0 here (side 0 is player 1). Wheels count from 0.
// A rotation sign is absolute: +1 is clockwise in player 1's view.

import { resolvePreset, slotAngle, ownViewAngle, chuteAngle, SUB_STEP } from '../../src/engine/geometry.js';
import { angleDiff } from '../../src/engine/angles.js';
import { buildLayouts, CHIPS_PER_PLAYER, CHIPS_PER_COLOUR } from '../../src/engine/setup.js';

const EPS = 1e-9; // as in src/engine/physics.js

export const RES_NONE = 0;
export const RES_FINISHED = 1;
export const RES_WRONG_ORDER = 2;

const TRAY = 0;
const LINK = 1;
const CHUTE = 2;
const CHUTES = ['left', 'right'];

// Slot of the wheel that sits on the target angle, for every whole wheel angle.
function gateTable(board, side, wheel, target) {
  const table = new Int8Array(360).fill(-1);
  const w = board.wheels[wheel];
  const angles = board.wheels.map(() => 0);
  for (let a = 0; a < 360; a++) {
    angles[wheel] = a;
    for (let s = 0; s < w.slotCount; s++) {
      if (angleDiff(slotAngle(board, angles, side, wheel, s), target) <= w.tolerance + EPS) {
        table[a] = s;
        break;
      }
    }
  }
  return table;
}

// Build the constant part of a simulation: tables, chips and index layout.
export function buildSim(preset, { startingOrder = '1-2-3-4-5', chuteA = 'left', name = null } = {}) {
  const board = resolvePreset(preset, name);
  const nW = board.wheels.length;
  for (const w of board.wheels) {
    if (!Number.isInteger(w.keyStep) || SUB_STEP !== 1) throw new Error('the lab needs whole key steps and a 1 degree sub-step');
  }
  const slotBase = [];
  let totalSlots = 0;
  for (const w of board.wheels) {
    slotBase.push(totalSlots);
    totalSlots += w.slotCount;
  }
  const both = (fn) => [fn(0), fn(1)];
  const steps = board.settleOrder.map((step, index) => {
    if (step.type === 'tray') {
      return { index, type: TRAY, from: step.from, to: -1, fromTab: both((s) => gateTable(board, s, step.from, ownViewAngle(s, board.trayExitAngle))) };
    }
    if (step.type === 'link') {
      const l = step.link;
      return {
        index,
        type: LINK,
        from: l.from,
        to: l.to,
        fromTab: both((s) => gateTable(board, s, l.from, ownViewAngle(s, l.fromAngle))),
        toTab: both((s) => gateTable(board, s, l.to, ownViewAngle(s, l.toAngle))),
      };
    }
    const chute = CHUTES.indexOf(step.chute);
    return { index, type: CHUTE, from: -1, to: board.chuteWheel, chute, toTab: both((s) => gateTable(board, s, board.chuteWheel, chuteAngle(board, s, step.chute))) };
  });
  const links = steps.filter((s) => s.type === LINK);
  links.forEach((l, i) => {
    l.linkIndex = i;
  });
  const stepsOfWheel = board.wheels.map((w, i) => steps.filter((s) => s.from === i || s.to === i));
  const outLinks = board.wheels.map((w, i) => links.filter((l) => l.from === i));
  // quiet[wheel][angle] is 1 when no slot of the wheel sits on any gate, on
  // either side: turning the wheel to that angle cannot start a fall.
  const quiet = board.wheels.map((w, i) => {
    const table = new Uint8Array(360).fill(1);
    for (const step of stepsOfWheel[i]) {
      for (const tab of [step.from === i ? step.fromTab : null, step.to === i ? step.toTab : null]) {
        if (!tab) continue;
        for (let a = 0; a < 360; a++) if (tab[0][a] >= 0 || tab[1][a] >= 0) table[a] = 0;
      }
    }
    return table;
  });

  // Depth of a place: hops made on the shortest way from the chute to the tray.
  const hopsLeft = new Array(nW).fill(Infinity);
  hopsLeft[board.trayWheel] = 1;
  for (let pass = 0; pass < nW; pass++) {
    for (const l of links) hopsLeft[l.from] = Math.min(hopsLeft[l.from], hopsLeft[l.to] + 1);
  }
  const trayDepth = hopsLeft[board.chuteWheel] + 1;
  const depth = hopsLeft.map((h) => trayDepth - h);
  depth.push(trayDepth); // place nW is the tray

  // Chips: index = side * 10 + (own colour - 1) * 5 + (number - 1).
  const layouts = buildLayouts({ variant: 'standard', startingOrder, chuteA });
  const chipOwner = new Int8Array(2 * CHIPS_PER_PLAYER);
  const chipColour = new Int8Array(2 * CHIPS_PER_PLAYER); // 0 to 3
  const chipNumber = new Int8Array(2 * CHIPS_PER_PLAYER);
  const chipId = [];
  for (let side = 0; side < 2; side++) {
    for (let c = 0; c < 2; c++) {
      for (let n = 1; n <= CHIPS_PER_COLOUR; n++) {
        const i = side * CHIPS_PER_PLAYER + c * CHIPS_PER_COLOUR + n - 1;
        chipOwner[i] = side;
        chipColour[i] = side * 2 + c;
        chipNumber[i] = n;
        chipId.push('p' + (side + 1) + 'c' + (side * 2 + c + 1) + 'n' + n);
      }
    }
  }
  const chuteList = layouts.map((layout, side) =>
    CHUTES.map((chute) => Int8Array.from(layout[chute].map((e) => side * CHIPS_PER_PLAYER + (e.colour - 1) * CHIPS_PER_COLOUR + e.number - 1))),
  );

  // Index layout of the state array.
  const O = {};
  let n = 0;
  const take = (key, size) => {
    O[key] = n;
    n += size;
  };
  take('ANG', nW);
  take('SLOT', 2 * totalSlots);
  take('HEAD', 4); // side * 2 + chute: chips already taken from that chute
  take('TRAYN', 2);
  take('NEXT', 4); // per colour: chips of that colour in the tray
  take('LOC', 2 * CHIPS_PER_PLAYER); // -1 chute, wheel index, nW tray
  take('TRAYLIST', 2 * CHIPS_PER_PLAYER);
  take('CUR', 1);
  take('TURN', 1);
  take('LASTP', 1);
  take('LASTW', 1);
  take('RES', 1);
  take('WINNER', 1);
  take('HOPS', 2); // per owner: chip moves since the counters were cleared
  take('MASK', 2); // per owner: which of the ten chips moved (bits)

  return {
    board,
    preset,
    startingOrder,
    chuteA,
    nW,
    totalSlots,
    slotBase,
    slotCount: board.wheels.map((w) => w.slotCount),
    keyStep: board.wheels.map((w) => w.keyStep),
    maxSteps: board.wheels.map((w) => Math.ceil(360 / w.keyStep)),
    trayWheel: board.trayWheel,
    chuteWheel: board.chuteWheel,
    steps,
    links,
    stepsOfWheel,
    quiet,
    outLinks,
    depth,
    trayDepth,
    chipOwner,
    chipColour,
    chipNumber,
    chipId,
    chuteList,
    O,
    size: n,
  };
}

function canFire(B, d, step, side) {
  const O = B.O;
  const slots = O.SLOT + side * B.totalSlots;
  if (step.type !== CHUTE) {
    const s = step.fromTab[side][d[O.ANG + step.from]];
    if (s < 0 || d[slots + B.slotBase[step.from] + s] < 0) return false;
    if (step.type === TRAY) return true;
  } else if (d[O.HEAD + side * 2 + step.chute] >= CHIPS_PER_COLOUR) {
    return false;
  }
  const t = step.toTab[side][d[O.ANG + step.to]];
  return t >= 0 && d[slots + B.slotBase[step.to] + t] < 0;
}

// One transfer on one side. Returns 0 (nothing), 1 (moved) or 2 (game over).
function tryStep(B, d, step, side) {
  if (!canFire(B, d, step, side)) return 0;
  const O = B.O;
  const slots = O.SLOT + side * B.totalSlots;
  let chip;
  if (step.type === CHUTE) {
    const head = O.HEAD + side * 2 + step.chute;
    chip = B.chuteList[side][step.chute][d[head]];
    d[head] += 1;
  } else {
    const from = slots + B.slotBase[step.from] + step.fromTab[side][d[O.ANG + step.from]];
    chip = d[from];
    d[from] = -1;
  }
  d[O.HOPS + side] += 1;
  d[O.MASK + side] |= 1 << (chip % CHIPS_PER_PLAYER);
  if (step.type !== TRAY) {
    d[slots + B.slotBase[step.to] + step.toTab[side][d[O.ANG + step.to]]] = chip;
    d[O.LOC + chip] = step.to;
    return 1;
  }
  d[O.LOC + chip] = B.nW;
  d[O.TRAYLIST + side * CHIPS_PER_PLAYER + d[O.TRAYN + side]] = chip;
  d[O.TRAYN + side] += 1;
  const next = O.NEXT + B.chipColour[chip];
  d[next] += 1;
  if (B.chipNumber[chip] !== d[next]) {
    d[O.RES] = RES_WRONG_ORDER;
    d[O.WINNER] = 1 - side;
    return 2;
  }
  if (d[O.TRAYN + side] === CHIPS_PER_PLAYER) {
    d[O.RES] = RES_FINISHED;
    d[O.WINNER] = side;
    return 2;
  }
  return 1;
}

// Let every chip fall as far as it can, in the engine's order. True when the game ended.
export function settle(B, d, firstSide) {
  const steps = B.steps;
  let moved = true;
  while (moved) {
    moved = false;
    for (let i = 0; i < steps.length; i++) {
      for (let k = 0; k < 2; k++) {
        const r = tryStep(B, d, steps[i], k === 0 ? firstSide : 1 - firstSide);
        if (r === 2) return true;
        if (r === 1) moved = true;
      }
    }
  }
  return false;
}

// One key step of a wheel. The state must be settled before the call: then
// only a transfer that touches the turned wheel can start a fall, so the full
// settle is skipped while none can fire. True when the game ended.
export function keyStep(B, d, wheel, sign, firstSide) {
  const at = B.O.ANG + wheel;
  const own = B.stepsOfWheel[wheel];
  const quiet = B.quiet[wheel];
  for (let i = B.keyStep[wheel]; i > 0; i--) {
    d[at] = (d[at] + sign + 360) % 360;
    if (quiet[d[at]] === 1) continue;
    let fire = false;
    for (let j = 0; j < own.length && !fire; j++) fire = canFire(B, d, own[j], 0) || canFire(B, d, own[j], 1);
    if (fire && settle(B, d, firstSide)) return true;
  }
  return false;
}

// Fresh state at the start of a game. firstPlayer is 0 or 1.
export function newState(B, firstPlayer = 0) {
  const O = B.O;
  const d = new Int16Array(B.size);
  d.fill(-1, O.SLOT, O.SLOT + 2 * B.totalSlots);
  d.fill(-1, O.LOC, O.LOC + 2 * CHIPS_PER_PLAYER);
  d.fill(-1, O.TRAYLIST, O.TRAYLIST + 2 * CHIPS_PER_PLAYER);
  d[O.CUR] = firstPlayer;
  d[O.TURN] = 1;
  d[O.LASTP] = -1;
  d[O.LASTW] = -1;
  d[O.WINNER] = -1;
  settle(B, d, firstPlayer);
  clearCounters(B, d);
  return d;
}

export function clearCounters(B, d) {
  const O = B.O;
  d[O.HOPS] = 0;
  d[O.HOPS + 1] = 0;
  d[O.MASK] = 0;
  d[O.MASK + 1] = 0;
}

// May the player to move turn this wheel? (Not the wheel the opponent just
// turned, except the tray wheel when the player's last chip sits in it.)
export function wheelLegal(B, d, wheel) {
  const O = B.O;
  const me = d[O.CUR];
  if (d[O.LASTW] !== wheel || d[O.LASTP] === me || d[O.LASTP] < 0) return true;
  if (wheel !== B.trayWheel || d[O.TRAYN + me] !== CHIPS_PER_PLAYER - 1) return false;
  const base = O.SLOT + me * B.totalSlots + B.slotBase[wheel];
  for (let s = 0; s < B.slotCount[wheel]; s++) if (d[base + s] >= 0) return true;
  return false;
}

export function legalWheels(B, d) {
  const out = [];
  for (let w = 0; w < B.nW; w++) if (wheelLegal(B, d, w)) out.push(w);
  return out;
}

// Play a whole turn of the player to move: steps key steps of one wheel, then
// the end of the turn. The move must be legal. Returns true when the game ended.
export function playTurn(B, d, wheel, sign, steps) {
  const O = B.O;
  const me = d[O.CUR];
  for (let k = 0; k < steps; k++) {
    if (keyStep(B, d, wheel, sign, me)) return true;
  }
  d[O.LASTP] = me;
  d[O.LASTW] = wheel;
  d[O.CUR] = 1 - me;
  d[O.TURN] += 1;
  return false;
}

// Copy of the state as one player knows it without seeing the other side:
// the opponent's chips are taken off the board.
export function blindCopy(B, d, me, into) {
  const O = B.O;
  const out = into || new Int16Array(B.size);
  out.set(d);
  const opp = 1 - me;
  out.fill(-1, O.SLOT + opp * B.totalSlots, O.SLOT + (opp + 1) * B.totalSlots);
  out[O.HEAD + opp * 2] = CHIPS_PER_COLOUR;
  out[O.HEAD + opp * 2 + 1] = CHIPS_PER_COLOUR;
  return out;
}

// Key of the engine for an absolute rotation sign: player 2 looks at the back.
export function directionKey(player, sign) {
  return (sign > 0) === (player === 0) ? 'right' : 'left';
}
