// Geometry: validation of the config file and conversion of one preset into a
// "board", the resolved form used by the physics (contact angles worked out).
// This module has no file access, so it also runs in a browser.
// Reading config/geometry.json from disk is in load-node.js.

import { norm, angleDiff, mirror, clockAngle } from './angles.js';

// The simulation sub-step in degrees (plan section 4, slow turning).
export const SUB_STEP = 1;

export const DEFAULT_LINKS = [[1, 2], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]];
export const DEFAULT_CONTACT_GAP_TOLERANCE = 0.5;
// Linked wheels must touch unless the preset allows a rim gap (maxRimGap).
export const DEFAULT_MAX_RIM_GAP = 0;

export class GeometryError extends Error {
  constructor(errors) {
    super('Invalid geometry: ' + errors.join('; '));
    this.name = 'GeometryError';
    this.errors = errors;
  }
}

function isNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function isMultiple(value, unit) {
  const q = value / unit;
  return Math.abs(q - Math.round(q)) < 1e-9;
}

function linkKey(from, to) {
  return from + '-' + to;
}

// Angular tolerance in degrees that follows from a linear slot width.
// A slot of width W is open to the rim of a wheel of radius R. Seen from the
// wheel centre its mouth covers asin(W / 2R) to either side of the slot's
// centre line. A chip changes place while the gate (a chute, the tray exit or
// the line to the centre of the linked wheel) lies inside the mouth, so the
// tolerance is that half angle. The same width gives a wider tolerance on a
// smaller wheel.
export function slotWidthTolerance(slotWidth, radius) {
  return (Math.asin(Math.min(1, slotWidth / (2 * radius))) * 180) / Math.PI;
}

// Tolerance of one wheel of a preset: the wheel's own slotTolerance, else the
// value derived from the preset's slotWidth, else the preset's slotTolerance.
function wheelTolerance(p, w) {
  if (isNumber(w.slotTolerance)) return w.slotTolerance;
  if (isNumber(p.slotWidth)) return slotWidthTolerance(p.slotWidth, w.diameter / 2);
  return p.slotTolerance;
}

// Start angle of slot 1 on each side, in that side's own view.
function slotBases(wheel) {
  return [norm(wheel.startAngle), norm(wheel.startAngle + wheel.sideOffset)];
}

// Angle of a slot as seen from its own side. Side 0 is player 1, side 1 is player 2.
// The wheel angle is measured in player 1's view, so side 1 turns the mirrored way.
export function slotAngle(board, wheelAngles, side, wheelIndex, slot) {
  const w = board.wheels[wheelIndex];
  const dir = side === 0 ? 1 : -1;
  return norm(w.base[side] + dir * wheelAngles[wheelIndex] + slot * w.pitch);
}

// A frame angle given in player 1's view, as seen from the given side.
export function ownViewAngle(side, angle) {
  return side === 0 ? norm(angle) : mirror(angle);
}

// Chute entry angle on the chute wheel in the side's own view.
// The frame is one object: player 1's right chute is player 2's left chute.
export function chuteAngle(board, side, chute) {
  if (side === 0) return norm(board.chuteAngles[chute]);
  const other = chute === 'left' ? 'right' : 'left';
  return mirror(board.chuteAngles[other]);
}

// Check the basic shape of one preset. Returns a list of error texts.
function structureErrors(p) {
  const errors = [];
  if (p === null || typeof p !== 'object' || Array.isArray(p)) return ['preset must be an object'];
  if (!Array.isArray(p.wheels) || p.wheels.length === 0) {
    return ['wheels must be a non-empty list'];
  }
  p.wheels.forEach((w, i) => {
    const name = 'wheel ' + (i + 1);
    if (w === null || typeof w !== 'object') {
      errors.push(name + ' must be an object');
      return;
    }
    if (w.id !== i + 1) errors.push(name + ': id must be ' + (i + 1) + ' (ids count up from 1 in file order)');
    for (const key of ['diameter', 'x', 'y', 'startAngle', 'sideOffset', 'keyStep']) {
      if (!isNumber(w[key])) errors.push(name + ': ' + key + ' must be a number');
    }
    if (isNumber(w.diameter) && w.diameter <= 0) errors.push(name + ': diameter must be positive');
    if (isNumber(w.keyStep) && w.keyStep <= 0) errors.push(name + ': keyStep must be positive');
    if (!Number.isInteger(w.slotCount) || w.slotCount < 1) {
      errors.push(name + ': slotCount must be a whole number of at least 1');
    }
    // Optional per wheel values.
    if (w.slotTolerance !== undefined && (!isNumber(w.slotTolerance) || w.slotTolerance < 0)) {
      errors.push(name + ': slotTolerance must be a number of at least 0');
    }
    if (w.slotInner !== undefined && (!isNumber(w.slotInner) || w.slotInner <= 0 || w.slotInner >= 1)) {
      errors.push(name + ': slotInner must be a fraction of the radius between 0 and 1');
    }
    if (w.arrowAngle !== undefined && !isNumber(w.arrowAngle)) errors.push(name + ': arrowAngle must be a number');
    if (isNumber(p.slotWidth) && isNumber(w.diameter) && p.slotWidth >= w.diameter) {
      errors.push(name + ': slotWidth ' + p.slotWidth + ' does not fit on a wheel of diameter ' + w.diameter);
    }
  });
  // The slot tolerance is given for the whole preset, or follows from the
  // linear slot width, or is given for every wheel.
  if (p.slotTolerance !== undefined && (!isNumber(p.slotTolerance) || p.slotTolerance < 0)) {
    errors.push('slotTolerance must be a number of at least 0');
  }
  if (p.slotWidth !== undefined && (!isNumber(p.slotWidth) || p.slotWidth <= 0)) errors.push('slotWidth must be a positive number');
  if (p.slotTolerance === undefined && p.slotWidth === undefined && !p.wheels.every((w) => w && isNumber(w.slotTolerance))) {
    errors.push('slotTolerance or slotWidth must be given (or a slotTolerance for every wheel)');
  }
  if (p.hubRadius !== undefined && (!isNumber(p.hubRadius) || p.hubRadius <= 0)) errors.push('hubRadius must be a positive number');
  if (p.maxRimGap !== undefined && (!isNumber(p.maxRimGap) || p.maxRimGap < 0)) {
    errors.push('maxRimGap must be a number of at least 0 (a fraction of the smaller radius)');
  }
  if (p.contactGapTolerance !== undefined && (!isNumber(p.contactGapTolerance) || p.contactGapTolerance < 0)) {
    errors.push('contactGapTolerance must be a number of at least 0');
  }
  if (!p.chuteAngles || !isNumber(p.chuteAngles.left) || !isNumber(p.chuteAngles.right)) {
    errors.push('chuteAngles must give numbers for left and right');
  }
  if (!isNumber(p.trayExitAngle)) errors.push('trayExitAngle must be a number');
  const n = p.wheels.length;
  const validId = (id) => Number.isInteger(id) && id >= 1 && id <= n;
  if (p.chuteWheel !== undefined && !validId(p.chuteWheel)) errors.push('chuteWheel must be a wheel id');
  if (p.trayWheel !== undefined && !validId(p.trayWheel)) errors.push('trayWheel must be a wheel id');
  if (p.links !== undefined) {
    if (!Array.isArray(p.links)) {
      errors.push('links must be a list of [from, to] pairs');
    } else {
      const seen = new Set();
      for (const link of p.links) {
        if (!Array.isArray(link) || link.length !== 2 || !validId(link[0]) || !validId(link[1]) || link[0] === link[1]) {
          errors.push('link ' + JSON.stringify(link) + ' must be a pair of two different wheel ids');
          continue;
        }
        if (seen.has(linkKey(link[0], link[1]))) errors.push('link ' + linkKey(link[0], link[1]) + ' is listed twice');
        seen.add(linkKey(link[0], link[1]));
      }
    }
  }
  if (p.linkOverrides !== undefined) {
    if (p.linkOverrides === null || typeof p.linkOverrides !== 'object' || Array.isArray(p.linkOverrides)) {
      errors.push('linkOverrides must be an object keyed by "from-to"');
    } else {
      const links = (p.links || DEFAULT_LINKS).filter(Array.isArray).map((l) => linkKey(l[0], l[1]));
      for (const [key, value] of Object.entries(p.linkOverrides)) {
        if (!links.includes(key)) errors.push('linkOverrides: "' + key + '" is not a link of this preset');
        if (value === null || typeof value !== 'object') {
          errors.push('linkOverrides: "' + key + '" must be an object');
          continue;
        }
        for (const k of ['fromAngle', 'toAngle']) {
          if (value[k] !== undefined && !isNumber(value[k])) errors.push('linkOverrides: ' + key + '.' + k + ' must be a number');
        }
      }
    }
  }
  return errors;
}

// Build the board without judging it. Only call after structureErrors found nothing.
function buildBoard(p, name) {
  const wheels = p.wheels.map((w) => ({
    id: w.id,
    x: w.x,
    y: w.y,
    radius: w.diameter / 2,
    slotCount: w.slotCount,
    pitch: 360 / w.slotCount,
    keyStep: w.keyStep,
    base: slotBases(w),
    // Half width in degrees of the window in which a chip changes place.
    tolerance: wheelTolerance(p, w),
    // Drawing only: inner end of the slot (fraction of the radius) and the
    // angle of the wheel's start arrow in player 1's view. null when not given.
    slotInner: w.slotInner !== undefined ? w.slotInner : null,
    arrowAngle: w.arrowAngle !== undefined ? norm(w.arrowAngle) : null,
  }));
  const overrides = p.linkOverrides || {};
  const links = (p.links || DEFAULT_LINKS).map(([fromId, toId]) => {
    const a = wheels[fromId - 1];
    const b = wheels[toId - 1];
    const o = overrides[linkKey(fromId, toId)] || {};
    return {
      from: fromId - 1,
      to: toId - 1,
      // Contact angle on the upper wheel and on the lower wheel, player 1's view.
      fromAngle: o.fromAngle !== undefined ? norm(o.fromAngle) : clockAngle(a.x, a.y, b.x, b.y),
      toAngle: o.toAngle !== undefined ? norm(o.toAngle) : clockAngle(b.x, b.y, a.x, a.y),
      overridden: o.fromAngle !== undefined && o.toAngle !== undefined,
      // Free space between the two rims along the centre line (0 when they touch).
      gap: Math.hypot(a.x - b.x, a.y - b.y) - a.radius - b.radius,
    };
  });
  const chuteWheel = (p.chuteWheel || 1) - 1;
  const trayWheel = (p.trayWheel || wheels.length) - 1;

  // Order in which gravity looks at the wheels: lowest on the frame first.
  const wheelOrder = wheels.map((w, i) => i).sort((i, j) => wheels[j].y - wheels[i].y || j - i);
  const settleOrder = [];
  for (const i of wheelOrder) {
    if (i === trayWheel) settleOrder.push({ type: 'tray', from: i });
    const out = links.filter((l) => l.from === i).sort((l, m) => wheels[m.to].y - wheels[l.to].y || m.to - l.to);
    for (const l of out) settleOrder.push({ type: 'link', link: l });
  }
  settleOrder.push({ type: 'chute', chute: 'left' });
  settleOrder.push({ type: 'chute', chute: 'right' });

  return {
    name: name || null,
    status: p.status || null,
    subStep: SUB_STEP,
    // The preset wide value, null when the tolerance comes from slotWidth.
    // The physics uses the tolerance of each wheel (wheels[i].tolerance).
    slotTolerance: p.slotTolerance !== undefined ? p.slotTolerance : null,
    slotWidth: p.slotWidth !== undefined ? p.slotWidth : null,
    hubRadius: p.hubRadius !== undefined ? p.hubRadius : null,
    maxRimGap: p.maxRimGap !== undefined ? p.maxRimGap : DEFAULT_MAX_RIM_GAP,
    contactGapTolerance: p.contactGapTolerance !== undefined ? p.contactGapTolerance : DEFAULT_CONTACT_GAP_TOLERANCE,
    wheels,
    links,
    chuteWheel,
    trayWheel,
    chuteAngles: { left: norm(p.chuteAngles.left), right: norm(p.chuteAngles.right) },
    trayExitAngle: norm(p.trayExitAngle),
    settleOrder,
  };
}

// Can some slot of the wheel rest on the given own-view angle, using key steps only?
function canRestAt(board, side, wheelIndex, target) {
  const w = board.wheels[wheelIndex];
  const angles = board.wheels.map(() => 0);
  for (let k = 0; k < 360; k++) {
    angles[wheelIndex] = k * w.keyStep;
    for (let s = 0; s < w.slotCount; s++) {
      if (angleDiff(slotAngle(board, angles, side, wheelIndex, s), target) <= w.tolerance + 1e-9) return true;
    }
  }
  return false;
}

// Validate one preset. Returns { errors, warnings }, both lists of texts.
// Errors make the preset unusable; warnings are things to look at.
export function validatePreset(preset, name) {
  const label = name ? 'preset "' + name + '": ' : '';
  const errors = structureErrors(preset);
  const warnings = [];
  if (errors.length > 0) return { errors: errors.map((e) => label + e), warnings };

  const board = buildBoard(preset, name);
  const { wheels, links } = board;
  const gap = board.contactGapTolerance;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // Overlapping wheels.
  for (let i = 0; i < wheels.length; i++) {
    for (let j = i + 1; j < wheels.length; j++) {
      const overlap = wheels[i].radius + wheels[j].radius - dist(wheels[i], wheels[j]);
      if (overlap > gap) {
        errors.push('wheels ' + (i + 1) + ' and ' + (j + 1) + ' overlap by ' + overlap.toFixed(2));
      }
    }
  }

  // Linked wheels must touch, or be no further apart than the preset allows
  // (maxRimGap, a fraction of the smaller radius). The contact angles point
  // along the centre line either way. A link with both angles given by hand is
  // not checked. The chip must travel downwards.
  for (const l of links) {
    const a = wheels[l.from];
    const b = wheels[l.to];
    const key = linkKey(a.id, b.id);
    const allowed = Math.max(gap, board.maxRimGap * Math.min(a.radius, b.radius));
    if (!l.overridden && l.gap > allowed) {
      if (board.maxRimGap > 0) {
        errors.push('link ' + key + ': the rim gap ' + l.gap.toFixed(2) + ' is wider than maxRimGap allows (' + allowed.toFixed(2) + ')');
      } else {
        errors.push('link ' + key + ': the wheels do not touch (gap ' + l.gap.toFixed(2) + ')');
      }
    }
    // A chip is about as wide as a slot. With a gap of half a slot width or
    // more its centre could leave the upper wheel without reaching the lower
    // one, which the physics does not model.
    if (!l.overridden && board.slotWidth !== null && l.gap >= board.slotWidth / 2) {
      warnings.push('link ' + key + ': the rim gap ' + l.gap.toFixed(2) + ' is not smaller than half the slot width, a chip could rest between the wheels');
    }
    if (b.y <= a.y) errors.push('link ' + key + ': wheel ' + b.id + ' is not below wheel ' + a.id + ', chips only move down');
  }

  // Every wheel must be reachable from the chute wheel, and the tray wheel
  // must be reachable too (a route to the tray exists).
  const reach = (start, forward) => {
    const seen = new Set([start]);
    const queue = [start];
    while (queue.length > 0) {
      const i = queue.shift();
      for (const l of links) {
        const next = forward ? (l.from === i ? l.to : -1) : (l.to === i ? l.from : -1);
        if (next >= 0 && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen;
  };
  const fromChute = reach(board.chuteWheel, true);
  const toTray = reach(board.trayWheel, false);
  if (!fromChute.has(board.trayWheel)) {
    errors.push('no route to the tray: wheel ' + (board.trayWheel + 1) + ' cannot be reached from the chute wheel ' + (board.chuteWheel + 1));
  }
  wheels.forEach((w, i) => {
    if (!fromChute.has(i)) errors.push('wheel ' + w.id + ' is unreachable from the chutes');
    else if (!toTray.has(i)) warnings.push('wheel ' + w.id + ' is a dead end: no route from it to the tray');
  });

  // The slot window must be narrower than the distance between two slots,
  // otherwise two slots could sit on one contact point.
  wheels.forEach((w) => {
    if (w.tolerance * 2 >= w.pitch) {
      errors.push('slotTolerance ' + Math.round(w.tolerance * 100) / 100 + ' is too wide for wheel ' + w.id + ' (slot pitch ' + w.pitch + ')');
    }
  });

  // Key step checks (plan section 4.1).
  wheels.forEach((w) => {
    if (!isMultiple(w.pitch, w.keyStep)) {
      warnings.push('wheel ' + w.id + ': key step ' + w.keyStep + ' does not divide the slot pitch ' + w.pitch);
    }
    if (!isMultiple(w.keyStep, SUB_STEP)) {
      warnings.push('wheel ' + w.id + ': key step ' + w.keyStep + ' is not a whole multiple of the ' + SUB_STEP + ' degree sub-step');
    }
  });

  // Resting positions: warn when a wheel can never stop with a slot on one of
  // its contact points. Only meaningful when nothing above is broken.
  if (errors.length === 0) {
    for (const side of [0, 1]) {
      const who = 'player ' + (side + 1) + ' side';
      for (const chute of ['left', 'right']) {
        if (!canRestAt(board, side, board.chuteWheel, chuteAngle(board, side, chute))) {
          warnings.push(who + ': wheel ' + (board.chuteWheel + 1) + ' cannot rest with a slot under the ' + chute + ' chute');
        }
      }
      for (const l of links) {
        const key = linkKey(l.from + 1, l.to + 1);
        if (!canRestAt(board, side, l.from, ownViewAngle(side, l.fromAngle))) {
          warnings.push(who + ': wheel ' + (l.from + 1) + ' cannot rest with a slot on the contact point of link ' + key);
        }
        if (!canRestAt(board, side, l.to, ownViewAngle(side, l.toAngle))) {
          warnings.push(who + ': wheel ' + (l.to + 1) + ' cannot rest with a slot on the contact point of link ' + key);
        }
      }
      if (!canRestAt(board, side, board.trayWheel, ownViewAngle(side, board.trayExitAngle))) {
        warnings.push(who + ': wheel ' + (board.trayWheel + 1) + ' cannot rest with a slot on the tray exit');
      }
    }
  }

  return { errors: errors.map((e) => label + e), warnings: warnings.map((w) => label + w) };
}

// Validate a whole geometry file (the parsed JSON object).
export function validateGeometryFile(file) {
  const errors = [];
  const warnings = [];
  if (file === null || typeof file !== 'object' || Array.isArray(file)) {
    return { errors: ['geometry file must be an object'], warnings };
  }
  const presets = file.presets;
  if (presets === null || typeof presets !== 'object' || Array.isArray(presets) || Object.keys(presets).length === 0) {
    return { errors: ['geometry file must contain at least one preset under "presets"'], warnings };
  }
  if (typeof file.default !== 'string' || !(file.default in presets)) {
    errors.push('"default" must name one of the presets (the shipped default)');
  }
  for (const [name, preset] of Object.entries(presets)) {
    const r = validatePreset(preset, name);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }
  return { errors, warnings };
}

// Pick a preset from a parsed geometry file. Without a name, the default preset.
export function getPreset(file, name) {
  const presetName = name || file.default;
  if (!file.presets || !(presetName in file.presets)) {
    throw new GeometryError(['unknown preset "' + presetName + '"']);
  }
  return { name: presetName, preset: file.presets[presetName] };
}

// Turn a preset into a board. Throws GeometryError when the preset is invalid.
export function resolvePreset(preset, name) {
  const { errors } = validatePreset(preset, name);
  if (errors.length > 0) throw new GeometryError(errors);
  return buildBoard(preset, name);
}
