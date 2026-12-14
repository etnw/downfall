// Geometry variants for the lab: side offsets and start angles per wheel.
// Nothing here changes config/geometry.json: presets are copied first.

import { makeRng } from '../../src/engine/rng.js';

export function pitches(preset) {
  return preset.wheels.map((w) => 360 / w.slotCount);
}

const tidy = (x) => Math.round(x * 1e6) / 1e6;

// Side offsets that make the two sides equal: slot 1 of side 2 sits where the
// mirror image of side 1 has it, which is -2 * startAngle modulo the pitch.
export function mirrorOffsets(preset) {
  return preset.wheels.map((w, i) => {
    const pitch = pitches(preset)[i];
    return tidy((((-2 * w.startAngle) % pitch) + pitch) % pitch);
  });
}

// Copy of a preset with other side offsets and start angles (null keeps them).
export function withValues(preset, offsets, startAngles) {
  const copy = structuredClone(preset);
  copy.wheels.forEach((w, i) => {
    if (offsets) w.sideOffset = offsets[i];
    if (startAngles) w.startAngle = startAngles[i];
  });
  return copy;
}

export function parseList(text, count) {
  const list = String(text).split(',').map(Number);
  if (list.length !== count || list.some((x) => !Number.isFinite(x))) throw new Error('expected ' + count + ' numbers separated by commas, got "' + text + '"');
  return list;
}

// Values of each wheel on a grid: 0, step, 2 * step, ... below the slot pitch.
export function gridAxes(preset, step) {
  if (!(step > 0)) throw new Error('the grid step must be positive');
  return pitches(preset).map((pitch) => {
    const axis = [];
    for (let v = 0; v < pitch - 1e-9; v += step) axis.push(tidy(v));
    return axis;
  });
}

export function gridSize(axes) {
  return axes.reduce((n, a) => n * a.length, 1);
}

// Combination number `index` of the grid (wheel 1 changes slowest).
export function gridCombo(axes, index) {
  const combo = new Array(axes.length);
  let rest = index;
  for (let i = axes.length - 1; i >= 0; i--) {
    combo[i] = axes[i][rest % axes[i].length];
    rest = Math.floor(rest / axes[i].length);
  }
  return combo;
}

// All combinations, or `sample` different ones drawn with a seed.
export function gridCombos(axes, sample, seed) {
  const size = gridSize(axes);
  if (!sample || sample >= size) return Array.from({ length: size }, (unused, i) => gridCombo(axes, i));
  const rng = makeRng(seed);
  const chosen = new Set();
  while (chosen.size < sample) chosen.add(Math.floor(rng() * size));
  return [...chosen].sort((a, b) => a - b).map((i) => gridCombo(axes, i));
}
