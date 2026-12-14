// SVG drawing of one side of the board. Needs a DOM.
// Everything is placed with the pure functions of transform.js.

import { slotAngle } from '../engine/geometry.js';
import { CHIPS_PER_COLOUR, CHIPS_PER_PLAYER } from '../engine/setup.js';
import { polar, viewRotation, makeLayout, chutePosition, trayPosition, chipPositions, contactPoints } from './transform.js';

// Chip looks by engine colour (1 and 2: player 1, 3 and 4: player 2).
// Colour is never the only cue: every chip shows its number, and the second
// colour of each player carries an inner ring.
export const CHIP_STYLES = {
  1: { name: 'blue', cue: 'solid', fill: '#1b4fb0', edge: '#0b2a66', text: '#ffffff', ring: false },
  2: { name: 'yellow', cue: 'ringed', fill: '#f4c430', edge: '#5c4500', text: '#14161a', ring: true },
  3: { name: 'green', cue: 'solid', fill: '#1d6b3a', edge: '#0a3319', text: '#ffffff', ring: false },
  4: { name: 'white', cue: 'ringed', fill: '#f0ece2', edge: '#4a4436', text: '#14161a', ring: true },
};

function fmt(n) {
  return String(Math.round(n * 100) / 100);
}

// Create an SVG element. The namespace is taken from the root element, so no
// namespace address has to be written out.
function el(svg, name, attrs, parent) {
  const node = svg.ownerDocument.createElementNS(svg.namespaceURI, name);
  for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, typeof value === 'number' ? fmt(value) : value);
  if (parent) parent.appendChild(node);
  return node;
}

// Draw one chip centred on 0,0 into a group.
export function drawChip(svg, group, colour, number, r) {
  const style = CHIP_STYLES[colour];
  el(svg, 'circle', { r, fill: style.fill, stroke: style.edge, 'stroke-width': r * 0.14 }, group);
  if (style.ring) el(svg, 'circle', { r: r * 0.74, fill: 'none', stroke: style.edge, 'stroke-width': r * 0.11 }, group);
  const text = el(svg, 'text', {
    y: r * 0.06,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-size': r * 1.3,
    'font-weight': 700,
    fill: style.text,
  }, group);
  text.textContent = String(number);
  return group;
}

// Arc along a wheel rim from angle a to angle b (clockwise, own view).
function arcPath(w, r, a, b) {
  const p = polar(w.x, w.y, r, a);
  const q = polar(w.x, w.y, r, b);
  return 'M' + fmt(p.x) + ' ' + fmt(p.y) + ' A' + fmt(r) + ' ' + fmt(r) + ' 0 0 1 ' + fmt(q.x) + ' ' + fmt(q.y);
}

// Build the drawing for one side. chips is the engine's chip table.
// Returns { layout, draw(view, ui) }.
// ui: { selected (wheel id or null), locked (list of wheel ids), debug, banner ({ kind, title, lines } or null) }
export function createRenderer(svg, { board, sideIndex, chips }) {
  const layout = makeLayout(board, sideIndex);
  const { chipR, pocketR, hubR } = layout;
  const zeros = board.wheels.map(() => 0);
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const vb = layout.viewBox;
  svg.setAttribute('viewBox', [vb.x, vb.y, vb.width, vb.height].map(fmt).join(' '));

  const defs = el(svg, 'defs', {}, svg);
  const hatch = el(svg, 'pattern', { id: 'lock-hatch', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el(svg, 'rect', { width: 4, height: 4, fill: '#0c0e12', opacity: 0.55 }, hatch);
  el(svg, 'rect', { width: 1.4, height: 4, fill: '#ff8a70', opacity: 0.7 }, hatch);

  // Frame.
  const frame = el(svg, 'g', { class: 'frame' }, svg);
  el(svg, 'rect', { x: vb.x + 1, y: vb.y + 1, width: vb.width - 2, height: vb.height - 2, rx: 6, class: 'frame-plate' }, frame);

  // Chutes: an outlined channel from the wheel outwards.
  for (const chute of ['left', 'right']) {
    const a = chutePosition(layout, chute, -0.45);
    const b = chutePosition(layout, chute, CHIPS_PER_COLOUR - 1 + 0.15);
    for (const cls of ['chute-edge', 'chute-floor']) {
      el(svg, 'line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: cls, 'stroke-width': cls === 'chute-edge' ? chipR * 2.7 : chipR * 2.35 }, frame);
    }
  }

  // Links with a rim gap: a short channel along the centre line, so that the
  // way of a chip across the gap can be seen. The wheels cover its ends.
  for (const l of board.links) {
    if (!(l.gap > board.contactGapTolerance)) continue;
    const a = layout.wheels[l.from];
    const b = layout.wheels[l.to];
    for (const cls of ['chute-edge', 'chute-floor']) {
      el(svg, 'line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: cls, 'stroke-width': cls === 'chute-edge' ? chipR * 2.7 : chipR * 2.35 }, frame);
    }
  }

  // Tray: a box that holds all chips, and a short ramp from the exit.
  const first = trayPosition(layout, 0);
  const last = trayPosition(layout, CHIPS_PER_PLAYER - 1);
  const pad = chipR * 1.3;
  const trayBox = {
    x: Math.min(first.x, last.x) - pad,
    y: first.y - pad,
    width: Math.abs(last.x - first.x) + 2 * pad,
    height: last.y - first.y + 2 * pad,
  };
  el(svg, 'line', { x1: layout.tray.exit.x, y1: layout.tray.exit.y, x2: first.x, y2: first.y, class: 'chute-edge', 'stroke-width': chipR * 1.2 }, frame);
  el(svg, 'rect', { ...trayBox, rx: chipR * 0.6, class: 'tray-box' }, frame);
  const trayLabel = el(svg, 'text', {
    x: trayBox.x + trayBox.width / 2,
    y: trayBox.y + trayBox.height / 2,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-size': chipR * 1.5,
    class: 'tray-label',
  }, frame);
  trayLabel.textContent = 'TRAY';

  // Wheels.
  const wheelsGroup = el(svg, 'g', { class: 'wheels' }, svg);
  const wheelNodes = layout.wheels.map((w, i) => {
    const clip = el(svg, 'clipPath', { id: 'wheel-clip-' + w.id }, defs);
    el(svg, 'circle', { cx: w.x, cy: w.y, r: w.r }, clip);
    const group = el(svg, 'g', { class: 'wheel' }, wheelsGroup);
    const clipped = el(svg, 'g', { 'clip-path': 'url(#wheel-clip-' + w.id + ')' }, group);
    const rot = el(svg, 'g', {}, clipped);
    el(svg, 'circle', { cx: w.x, cy: w.y, r: w.r, class: 'wheel-disc' }, rot);
    // A ring of small dots makes the rotation visible on every wheel.
    for (let a = 0; a < 360; a += 30) {
      const p = polar(w.x, w.y, w.r * 0.5, a);
      el(svg, 'circle', { cx: p.x, cy: p.y, r: 0.6, class: 'wheel-dot' }, rot);
    }
    // Slots, drawn at 12 o'clock and turned into place. Both forms are open to the rim.
    for (let s = 0; s < w.slotCount; s++) {
      const angle = slotAngle(board, zeros, sideIndex, i, s);
      const pocket = el(svg, 'g', { transform: 'rotate(' + fmt(angle) + ' ' + fmt(w.x) + ' ' + fmt(w.y) + ')', class: 'pocket' }, rot);
      if (w.slotInner !== null) {
        // Preset with a linear slot width and a slot depth: a channel of that
        // width from the rim to the inner end, which is round.
        const round = Math.min(w.r, w.slotInner + pocketR);
        el(svg, 'rect', { x: w.x - pocketR, y: w.y - w.r - 1, width: pocketR * 2, height: w.r + 1 - round }, pocket);
        el(svg, 'circle', { cx: w.x, cy: w.y - round, r: pocketR }, pocket);
      } else {
        // No slot shape in the preset: a round pocket at the rim.
        el(svg, 'rect', { x: w.x - pocketR, y: w.y - w.r - 1, width: pocketR * 2, height: layout.slotInset + 1 }, pocket);
        el(svg, 'circle', { cx: w.x, cy: w.y - (w.r - layout.slotInset), r: pocketR }, pocket);
      }
    }
    // The wheel's arrow, drawn at 12 o'clock and turned to its start angle
    // (12 o'clock when the preset gives none).
    const tip = w.y - hubR - chipR * 0.85;
    const base = w.y - hubR - chipR * 0.15;
    const half = chipR * 0.42;
    const arrow = 'M' + fmt(w.x) + ' ' + fmt(tip) + ' L' + fmt(w.x + half) + ' ' + fmt(base) + ' L' + fmt(w.x - half) + ' ' + fmt(base) + ' Z';
    const arrowTurn = 'rotate(' + fmt(w.arrowAngle) + ' ' + fmt(w.x) + ' ' + fmt(w.y) + ')';
    el(svg, 'path', { d: arrow, class: 'wheel-arrow', transform: arrowTurn }, rot);
    el(svg, 'circle', { cx: w.x, cy: w.y, r: w.r, class: 'wheel-rim' }, group);
    // The frame's mark: an outline that the wheel's arrow fills at the start position.
    el(svg, 'path', { d: arrow, class: 'frame-arrow', transform: arrowTurn }, group);
    const ring = el(svg, 'circle', { cx: w.x, cy: w.y, r: w.r - 1.3, class: 'select-ring' }, group);
    const lock = el(svg, 'g', { class: 'lock' }, group);
    el(svg, 'circle', { cx: w.x, cy: w.y, r: w.r, fill: 'url(#lock-hatch)' }, lock);
    // Padlock under the hub.
    const ly = w.y + hubR + chipR * 0.5;
    el(svg, 'path', {
      d: 'M' + fmt(w.x - 1.8) + ' ' + fmt(ly + 2.4) + ' v-1.6 a1.8 1.8 0 0 1 3.6 0 v1.6',
      class: 'lock-shackle',
    }, lock);
    el(svg, 'rect', { x: w.x - 2.9, y: ly + 2.2, width: 5.8, height: 4.4, rx: 0.8, class: 'lock-body' }, lock);
    el(svg, 'circle', { cx: w.x, cy: w.y, r: hubR, class: 'hub' }, group);
    const label = el(svg, 'text', {
      x: w.x,
      y: w.y + hubR * 0.08,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': hubR * 1.5,
      'font-weight': 700,
      class: 'hub-label',
    }, group);
    label.textContent = String(w.id);
    return { group, rot, ring, lock };
  });

  // Debug layer: contact points, tolerance arcs, wheel angles.
  const debug = el(svg, 'g', { class: 'debug' }, svg);
  for (const p of contactPoints(layout, board)) {
    const w = layout.wheels[p.wheel];
    const tolerance = board.wheels[p.wheel].tolerance;
    el(svg, 'path', { d: arcPath(w, w.r - 0.8, p.angle - tolerance, p.angle + tolerance), class: 'debug-arc debug-' + p.kind }, debug);
    el(svg, 'circle', { cx: p.x, cy: p.y, r: 1.5, class: 'debug-dot debug-' + p.kind }, debug);
  }
  const angleLabels = layout.wheels.map((w) => el(svg, 'text', {
    x: w.x,
    y: w.y + hubR + chipR * 0.9,
    'text-anchor': 'middle',
    'font-size': chipR * 0.75,
    class: 'debug-text',
  }, debug));

  // Chips of this side only. The other side's chips are never drawn.
  const chipsGroup = el(svg, 'g', { class: 'chips' }, svg);
  const chipNodes = {};
  for (const chip of Object.values(chips)) {
    if (chip.owner !== sideIndex + 1) continue;
    const g = el(svg, 'g', { class: 'chip' }, chipsGroup);
    drawChip(svg, g, chip.colour, chip.number, chipR);
    chipNodes[chip.id] = g;
  }

  // Banner for the end of the game: a title and up to two lines of text.
  const banner = el(svg, 'g', { class: 'banner' }, svg);
  const bw = vb.width * 0.9;
  const bh = chipR * 8.6;
  const bx = vb.x + (vb.width - bw) / 2;
  const by = vb.y + vb.height * 0.4;
  const mid = vb.x + vb.width / 2;
  const bannerRect = el(svg, 'rect', { x: bx, y: by, width: bw, height: bh, rx: 4, class: 'banner-box' }, banner);
  const bannerTitle = el(svg, 'text', { x: mid, y: by + bh * 0.36, 'text-anchor': 'middle', 'font-size': chipR * 2.1, 'font-weight': 700, class: 'banner-title' }, banner);
  const bannerLines = [0.62, 0.82].map((share) => el(svg, 'text', { x: mid, y: by + bh * share, 'text-anchor': 'middle', 'font-size': chipR * 0.95, class: 'banner-text' }, banner));

  function draw(view, ui) {
    layout.wheels.forEach((w, i) => {
      const n = wheelNodes[i];
      const turn = viewRotation(sideIndex, view.wheels[i]);
      n.rot.setAttribute('transform', 'rotate(' + fmt(turn) + ' ' + fmt(w.x) + ' ' + fmt(w.y) + ')');
      const locked = ui.locked.includes(w.id);
      n.group.setAttribute('class', 'wheel' + (ui.selected === w.id ? ' selected' : '') + (locked ? ' locked' : ''));
      angleLabels[i].textContent = fmt(Math.round(turn * 10) / 10) + ' deg';
    });
    const positions = chipPositions(layout, board, view);
    for (const [id, node] of Object.entries(chipNodes)) {
      const p = positions[id];
      if (p) node.setAttribute('transform', 'translate(' + fmt(p.x) + ' ' + fmt(p.y) + ')');
    }
    // The moving chip is drawn last, on top of the others.
    if (view.transit && chipNodes[view.transit.chip]) chipsGroup.appendChild(chipNodes[view.transit.chip]);
    debug.setAttribute('visibility', ui.debug ? 'visible' : 'hidden');
    if (ui.banner) {
      banner.setAttribute('visibility', 'visible');
      bannerRect.setAttribute('class', 'banner-box banner-' + ui.banner.kind);
      bannerTitle.textContent = ui.banner.title;
      bannerLines.forEach((node, i) => {
        node.textContent = ui.banner.lines[i] || '';
      });
    } else {
      banner.setAttribute('visibility', 'hidden');
    }
  }

  return { layout, draw };
}
