// From board geometry to screen coordinates. Pure, no DOM access.
//
// The drawing uses the units of config/geometry.json (x to the right, y down)
// and shows one side of the frame as its player sees it. Player 2 looks at the
// back of the frame, so that side is the mirror image (left and right swapped).
// sideIndex is 0 for player 1 and 1 for player 2, as in the engine.

import { norm } from '../engine/angles.js';
import { slotAngle, ownViewAngle, chuteAngle } from '../engine/geometry.js';
import { CHIPS_PER_COLOUR, CHIPS_PER_PLAYER } from '../engine/setup.js';

// The config has no chip size. The drawing uses a share of the smallest wheel,
// or, when the preset gives a linear slot width, a share of that width so the
// chip fits in the slot.
export const CHIP_RATIO = 0.26;
export const CHIP_IN_SLOT = 0.9;
export const TRAY_COLUMNS = 5;

// Point at a clock angle (degrees, clockwise from 12 o'clock) and a distance from a centre.
export function polar(cx, cy, r, angle) {
  const rad = (angle * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

// How far a wheel is turned as its own side sees it (clockwise positive).
// The engine keeps one angle per wheel in player 1's view.
export function viewRotation(sideIndex, wheelAngle) {
  return sideIndex === 0 ? norm(wheelAngle) : norm(-wheelAngle);
}

export function lerp(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

// Slow start and slow end, for chips that change place.
export function ease(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

// Everything the renderer needs to place things, for one side.
export function makeLayout(board, sideIndex) {
  const lo = Math.min(...board.wheels.map((w) => w.x - w.radius));
  const hi = Math.max(...board.wheels.map((w) => w.x + w.radius));
  const viewX = (x) => (sideIndex === 0 ? x : lo + hi - x);
  const slotWidth = board.slotWidth || null;
  const chipR = slotWidth ? (slotWidth / 2) * CHIP_IN_SLOT : Math.min(...board.wheels.map((w) => w.radius)) * CHIP_RATIO;
  const pocketR = slotWidth ? slotWidth / 2 : chipR * 1.1;
  const wheels = board.wheels.map((w) => ({
    id: w.id,
    x: viewX(w.x),
    y: w.y,
    r: w.radius,
    slotCount: w.slotCount,
    // Inner end of a drawn slot as a distance from the centre. null: the old
    // drawing, a round pocket at the rim.
    slotInner: slotWidth && w.slotInner ? w.slotInner * w.radius : null,
    // Where the wheel's arrow points at the start position, own view.
    arrowAngle: ownViewAngle(sideIndex, w.arrowAngle || 0),
  }));

  const layout = {
    sideIndex,
    chipR,
    pocketR,
    // A chip in a slot sits at the rim end: its place is this far inside the rim.
    slotInset: pocketR,
    hubR: board.hubRadius || chipR * 0.72,
    chuteGap: chipR * 1.25,
    chuteSpacing: chipR * 2.1,
    traySpacing: chipR * 2.15,
    wheels,
    chutes: {},
    tray: null,
    viewBox: null,
  };

  for (const chute of ['left', 'right']) {
    layout.chutes[chute] = { angle: chuteAngle(board, sideIndex, chute), wheel: board.chuteWheel };
  }
  const bottom = wheels[board.trayWheel];
  const exitAngle = ownViewAngle(sideIndex, board.trayExitAngle);
  const exit = polar(bottom.x, bottom.y, bottom.r, exitAngle);
  layout.tray = {
    wheel: board.trayWheel,
    angle: exitAngle,
    exit,
    // The tray lies on the side the exit points to.
    dir: Math.sin((exitAngle * Math.PI) / 180) >= 0 ? 1 : -1,
  };

  // Bounding box of everything that is drawn.
  const xs = [];
  const ys = [];
  const add = (p, r) => {
    xs.push(p.x - r, p.x + r);
    ys.push(p.y - r, p.y + r);
  };
  wheels.forEach((w) => add(w, w.r));
  for (const chute of ['left', 'right']) {
    for (let i = 0; i < CHIPS_PER_COLOUR; i++) add(chutePosition(layout, chute, i), chipR * 1.5);
  }
  for (let i = 0; i < CHIPS_PER_PLAYER; i++) add(trayPosition(layout, i), chipR * 1.7);
  const pad = chipR * 0.8;
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  layout.viewBox = { x: x0, y: y0, width: Math.max(...xs) + pad - x0, height: Math.max(...ys) + pad - y0 };
  return layout;
}

// Centre of a slot of a wheel for the given wheel angles (engine convention).
export function slotPosition(layout, board, wheelAngles, wheelIndex, slot) {
  const w = layout.wheels[wheelIndex];
  const angle = slotAngle(board, wheelAngles, layout.sideIndex, wheelIndex, slot);
  return polar(w.x, w.y, w.r - layout.slotInset, angle);
}

// Centre of the chip at a place in a chute. Index 0 is at the exit, next to
// the wheel. The chute runs straight outwards from its entry point.
export function chutePosition(layout, chute, index) {
  const c = layout.chutes[chute];
  const w = layout.wheels[c.wheel];
  return polar(w.x, w.y, w.r + layout.chuteGap + index * layout.chuteSpacing, c.angle);
}

// Centre of the chip at a place in the tray, in order of arrival: rows of five.
export function trayPosition(layout, index) {
  const t = layout.tray;
  const col = index % TRAY_COLUMNS;
  const row = Math.floor(index / TRAY_COLUMNS);
  return {
    x: t.exit.x + t.dir * (layout.chipR * 2.4 + col * layout.traySpacing),
    y: t.exit.y + layout.chipR * 1.4 + row * layout.traySpacing,
  };
}

// Centre of a place given as an engine location:
// { type: 'chute', chute, index }, { type: 'wheel', wheel, slot } or { type: 'tray', index }.
export function locationPosition(layout, board, wheelAngles, loc) {
  if (loc.type === 'chute') return chutePosition(layout, loc.chute, loc.index || 0);
  if (loc.type === 'wheel') return slotPosition(layout, board, wheelAngles, loc.wheel - 1, loc.slot);
  return trayPosition(layout, loc.index || 0);
}

// Centres of all chips of the layout's side: { chip id: { x, y } }.
// A chip in transit (view.transit) is drawn between its old and its new place,
// and the chips behind it in a chute move up at the same time.
export function chipPositions(layout, board, view) {
  const side = view.sides[layout.sideIndex];
  const tr = view.transit && view.transit.side === layout.sideIndex + 1 ? view.transit : null;
  const t = tr ? ease(tr.t) : 0;
  const out = {};
  for (const chute of ['left', 'right']) {
    const moving = tr && tr.from.type === 'chute' && tr.from.chute === chute;
    side.chutes[chute].forEach((id, i) => {
      out[id] = chutePosition(layout, chute, moving && i > 0 ? i - t : i);
    });
  }
  side.slots.forEach((slots, w) => {
    slots.forEach((id, s) => {
      if (id !== null) out[id] = slotPosition(layout, board, view.wheels, w, s);
    });
  });
  side.tray.forEach((id, i) => {
    out[id] = trayPosition(layout, i);
  });
  if (tr) {
    const from = locationPosition(layout, board, view.wheels, { ...tr.from, index: 0 });
    const to = locationPosition(layout, board, view.wheels, { ...tr.to, index: side.tray.length });
    out[tr.chip] = lerp(from, to, t);
  }
  return out;
}

// Points of interest for the debug drawing: where chips change place.
// [{ kind: 'chute' | 'link' | 'tray', label, wheel (index), angle (own view), x, y }]
export function contactPoints(layout, board) {
  const points = [];
  const at = (kind, label, wheelIndex, angle) => {
    const w = layout.wheels[wheelIndex];
    points.push({ kind, label, wheel: wheelIndex, angle, ...polar(w.x, w.y, w.r, angle) });
  };
  for (const chute of ['left', 'right']) {
    at('chute', chute + ' chute', board.chuteWheel, layout.chutes[chute].angle);
  }
  for (const l of board.links) {
    const label = l.from + 1 + ' to ' + (l.to + 1);
    at('link', label, l.from, ownViewAngle(layout.sideIndex, l.fromAngle));
    at('link', label, l.to, ownViewAngle(layout.sideIndex, l.toAngle));
  }
  at('tray', 'tray', board.trayWheel, layout.tray.angle);
  return points;
}
