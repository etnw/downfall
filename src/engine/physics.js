// Physics: turning a wheel in 1 degree sub-steps and letting chips fall.
// No rules here. The caller passes a hook that is told about each chip that
// reaches the tray and can stop the simulation (game over).

import { norm, angleDiff } from './angles.js';
import { SUB_STEP, slotAngle, ownViewAngle, chuteAngle } from './geometry.js';

const EPS = 1e-9;

// Index of a slot of the wheel that sits on the target angle (own view) and is
// occupied (wantChip true) or free (wantChip false). Returns -1 when none.
// Each wheel has its own tolerance (geometry.js): the half width of its slot
// mouth as an angle, or the preset wide slotTolerance.
function findSlot(board, state, sideIndex, wheelIndex, target, wantChip) {
  const slots = state.sides[sideIndex].slots[wheelIndex];
  const tolerance = board.wheels[wheelIndex].tolerance;
  for (let s = 0; s < slots.length; s++) {
    if ((slots[s] !== null) !== wantChip) continue;
    const angle = slotAngle(board, state.wheels, sideIndex, wheelIndex, s);
    if (angleDiff(angle, target) <= tolerance + EPS) return s;
  }
  return -1;
}

function chipInfo(chip) {
  return { chip: chip.id, owner: chip.owner, side: chip.owner, colour: chip.colour, number: chip.number };
}

// Try one transfer on one side. Returns 'none', 'moved' or 'halt'.
function tryTransfer(board, state, chips, step, sideIndex, events, onTray) {
  const side = state.sides[sideIndex];

  if (step.type === 'tray') {
    const s = findSlot(board, state, sideIndex, step.from, ownViewAngle(sideIndex, board.trayExitAngle), true);
    if (s < 0) return 'none';
    const chip = chips[side.slots[step.from][s]];
    side.slots[step.from][s] = null;
    side.tray.push(chip.id);
    events.push({
      type: 'chip_moved',
      ...chipInfo(chip),
      from: { type: 'wheel', wheel: step.from + 1, slot: s },
      to: { type: 'tray' },
    });
    const halt = onTray ? onTray(chip, events) : false;
    return halt ? 'halt' : 'moved';
  }

  // Wheel to wheel. The gates of a link are the two ends of the line between
  // the wheel centres, whether the rims touch or leave a gap. The chip moves
  // in the sub-step in which that line runs through the mouth of the occupied
  // slot above and through the mouth of a free slot below (each slot within
  // its own wheel's tolerance), so there is a straight way from one slot into
  // the other. It crosses the gap at once and never rests in it: the gap is
  // narrower than half a chip (checked in geometry.js), so until then the chip
  // lies on the rim of the lower wheel with its centre still inside the upper
  // wheel and is carried along by the upper slot.
  if (step.type === 'link') {
    const l = step.link;
    const from = findSlot(board, state, sideIndex, l.from, ownViewAngle(sideIndex, l.fromAngle), true);
    if (from < 0) return 'none';
    const to = findSlot(board, state, sideIndex, l.to, ownViewAngle(sideIndex, l.toAngle), false);
    if (to < 0) return 'none';
    const chip = chips[side.slots[l.from][from]];
    side.slots[l.from][from] = null;
    side.slots[l.to][to] = chip.id;
    events.push({
      type: 'chip_moved',
      ...chipInfo(chip),
      from: { type: 'wheel', wheel: l.from + 1, slot: from },
      to: { type: 'wheel', wheel: l.to + 1, slot: to },
    });
    return 'moved';
  }

  // Chute: the chip at the exit drops into a free slot of the chute wheel.
  const queue = side.chutes[step.chute];
  if (queue.length === 0) return 'none';
  const to = findSlot(board, state, sideIndex, board.chuteWheel, chuteAngle(board, sideIndex, step.chute), false);
  if (to < 0) return 'none';
  const chip = chips[queue.shift()];
  side.slots[board.chuteWheel][to] = chip.id;
  events.push({
    type: 'chip_moved',
    ...chipInfo(chip),
    from: { type: 'chute', chute: step.chute },
    to: { type: 'wheel', wheel: board.chuteWheel + 1, slot: to },
  });
  return 'moved';
}

// Let every chip fall as far as it can (fixed point). Lowest wheel first, and
// for each transfer the side named in firstSide (1 or 2) before the other.
// Returns true when the onTray hook stopped the simulation.
export function settle(board, state, chips, events, { firstSide = 1, onTray = null } = {}) {
  const sideOrder = firstSide === 2 ? [1, 0] : [0, 1];
  let moved = true;
  while (moved) {
    moved = false;
    for (const step of board.settleOrder) {
      for (const sideIndex of sideOrder) {
        const r = tryTransfer(board, state, chips, step, sideIndex, events, onTray);
        if (r === 'halt') return true;
        if (r === 'moved') moved = true;
      }
    }
  }
  return false;
}

// Turn one wheel (id from 1) by delta degrees in player 1's view (positive is
// clockwise there). Both sides turn together. The turn is made in sub-steps of
// 1 degree, and gravity is resolved after each one.
// Returns { events, halted }.
export function rotateWheel(board, state, chips, wheelId, delta, options = {}) {
  const events = [];
  const index = wheelId - 1;
  const sign = delta < 0 ? -1 : 1;
  let remaining = Math.abs(delta);
  while (remaining > EPS) {
    const d = Math.min(SUB_STEP, remaining);
    remaining -= d;
    state.wheels[index] = norm(state.wheels[index] + sign * d);
    events.push({ type: 'wheel_rotated', wheel: wheelId, delta: sign * d, angle: state.wheels[index] });
    if (settle(board, state, chips, events, options)) return { events, halted: true };
  }
  return { events, halted: false };
}
