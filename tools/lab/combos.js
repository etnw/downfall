// Lists of side offset combinations for the balance search: random samples,
// partial mirrors, neighbours, alignment shifts and single wheel sweeps.
// A combination is five side offsets in degrees, each taken modulo the slot
// pitch of its wheel. Everything here is pure and seeded.

import { makeRng } from '../../src/engine/rng.js';
import { pitches, mirrorOffsets } from './grid.js';

const tidy = (x) => Math.round(x * 1e6) / 1e6;

// One offset brought into 0 to below the pitch.
export function wrap(value, pitch) {
  const v = tidy(((value % pitch) + pitch) % pitch);
  return v >= pitch ? 0 : v;
}

export function normalise(preset, combo) {
  const p = pitches(preset);
  return combo.map((v, i) => wrap(v, p[i]));
}

export const comboKey = (combo) => combo.join(',');

// Normalised combinations without repeats, in the order given.
export function uniqueCombos(preset, combos) {
  const seen = new Set();
  const out = [];
  for (const c of combos) {
    const n = normalise(preset, c);
    if (!seen.has(comboKey(n))) {
      seen.add(comboKey(n));
      out.push(n);
    }
  }
  return out;
}

// Text file: one combination per line, "A,B,C,D,E". Empty lines and lines
// that start with # are skipped; anything after the fifth number is ignored.
export function parseCombos(text) {
  const out = [];
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    const list = line.split(/[,;\s]+/).slice(0, 5).map(Number);
    if (list.length !== 5 || list.some((x) => !Number.isFinite(x))) throw new Error('expected five numbers, got "' + line + '"');
    out.push(list);
  }
  return out;
}

export function formatCombos(combos) {
  return combos.map(comboKey).join('\n') + '\n';
}

// `count` different random combinations; each wheel's offset is a multiple
// of `step` degrees (1 gives every whole degree, so every alignment class).
export function randomCombos(preset, count, seed, step = 1) {
  const p = pitches(preset);
  const rng = makeRng(seed);
  const out = [];
  const seen = new Set();
  const size = p.reduce((n, pitch) => n * Math.ceil(pitch / step), 1);
  while (out.length < Math.min(count, size)) {
    const c = p.map((pitch) => tidy(step * Math.floor(rng() * Math.ceil(pitch / step))));
    if (!seen.has(comboKey(c))) {
      seen.add(comboKey(c));
      out.push(c);
    }
  }
  return out;
}

// Partial mirrors: for every subset of wheels (but the full set) the wheels
// of the subset get the equal sides offset plus a small shift, the others a
// random whole degree. `perPattern` combinations per subset and shift.
export function partialMirrors(preset, perPattern, seed, shifts = [0]) {
  const p = pitches(preset);
  const mirror = mirrorOffsets(preset);
  const rng = makeRng(seed);
  const out = [];
  for (let mask = 1; mask < (1 << p.length) - 1; mask++) {
    for (const shift of shifts) {
      for (let k = 0; k < perPattern; k++) {
        out.push(p.map((pitch, i) => (mask & (1 << i) ? mirror[i] + shift : Math.floor(rng() * pitch))));
      }
    }
  }
  return uniqueCombos(preset, out);
}

// Near mirrors: the equal sides offsets plus a whole number of degrees from
// -maxShift to +maxShift on every wheel, not all zero.
export function nearMirrors(preset, count, maxShift, seed) {
  const mirror = mirrorOffsets(preset);
  const rng = makeRng(seed);
  const out = [];
  while (out.length < count) {
    const shifts = mirror.map(() => Math.floor(rng() * (2 * maxShift + 1)) - maxShift);
    if (shifts.some((s) => s !== 0)) out.push(mirror.map((m, i) => m + shifts[i]));
  }
  return uniqueCombos(preset, out);
}

// Neighbours of a combination: one wheel at a time moved by each of `deltas`
// (both signs), the combination itself first. `wheels` are indexes from 0.
export function starNeighbours(preset, combo, deltas, wheels = [0, 1, 2, 3, 4]) {
  const out = [combo.slice()];
  for (const w of wheels) {
    for (const d of deltas) {
      for (const sign of [-1, 1]) {
        const c = combo.slice();
        c[w] += sign * d;
        out.push(c);
      }
    }
  }
  return uniqueCombos(preset, out);
}

// Random neighbours: every wheel moved by a random multiple of `step` within
// plus or minus `reach` degrees.
export function randomNeighbours(preset, combo, count, reach, step, seed) {
  const rng = makeRng(seed);
  const span = Math.floor(reach / step);
  const out = [];
  for (let k = 0; k < count; k++) out.push(combo.map((v) => v + step * (Math.floor(rng() * (2 * span + 1)) - span)));
  return uniqueCombos(preset, out);
}

// Alignment shifts: the fine position of side 2 against the key step. Each
// wheel alone shifted by 1 to keyStep - 1 degrees, then all wheels together.
export function alignmentShifts(preset, combo) {
  const out = [combo.slice()];
  preset.wheels.forEach((w, i) => {
    for (let s = 1; s < w.keyStep; s++) {
      const c = combo.slice();
      c[i] += s;
      out.push(c);
    }
  });
  const smallest = Math.min(...preset.wheels.map((w) => w.keyStep));
  for (let s = 1; s < smallest; s++) out.push(combo.map((v) => v + s));
  return uniqueCombos(preset, out);
}

// One wheel swept over its whole pitch in steps of `step`, the others fixed.
export function wheelSweep(preset, combo, wheel, step) {
  const pitch = pitches(preset)[wheel];
  const out = [];
  for (let v = 0; v < pitch - 1e-9; v += step) {
    const c = combo.slice();
    c[wheel] = combo[wheel] + v;
    out.push(c);
  }
  return uniqueCombos(preset, out);
}
