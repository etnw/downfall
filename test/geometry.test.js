import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  GeometryError,
  validatePreset,
  validateGeometryFile,
  getPreset,
  resolvePreset,
  slotAngle,
  chuteAngle,
  ownViewAngle,
  clockAngle,
  angleDiff,
  createGame,
  slotWidthTolerance,
} from '../src/engine/index.js';
import { loadGeometryFile, loadPreset } from '../src/engine/load-node.js';
import { columnGeometry, miniGeometry, gapGeometry } from './helpers.js';

function writeTemp(content) {
  const dir = mkdtempSync(join(tmpdir(), 'downfall-test-'));
  const path = join(dir, 'geometry.json');
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
}

// The default was best_estimate until diagram_3 replaced it, and diagram_3 until
// the balance search gave balanced_1 (tools/lab/results/balance/REPORT.md).
// Earlier note: best_estimate was the default until the preset measured from Diagram 3 of
// the rule sheet was added and passed the solver check (test/solver.test.js).
test('shipped geometry file loads without errors and names its default', () => {
  const { file, warnings } = loadGeometryFile();
  assert.equal(file.default, 'balanced_1');
  assert.ok(file.presets.best_estimate);
  assert.ok(file.presets.diagram_3);
  assert.deepEqual(warnings, []);
});

// The balanced presets come from the balance search of the lab
// (tools/lab/results/balance/REPORT.md): diagram_3 with other side offsets.
test('balanced presets are diagram_3 with other side offsets, marked as not measured', () => {
  const { file } = loadGeometryFile();
  const base = file.presets.diagram_3;
  const seen = new Set([base.wheels.map((w) => w.sideOffset).join(',')]);
  for (const name of ['balanced_1', 'balanced_2', 'balanced_3']) {
    const preset = file.presets[name];
    assert.ok(preset, name + ' exists');
    assert.equal(preset.sideOffsetSource, 'balance_search');
    assert.ok(preset._comment.includes('side offsets chosen by balance search, not measured from the real game'), name + ' says where its offsets come from');
    const strip = (p) => ({ ...p, _comment: null, sideOffsetSource: null, wheels: p.wheels.map((w) => ({ ...w, sideOffset: null })) });
    assert.deepEqual(strip(preset), strip(base), name + ' differs from diagram_3 in its side offsets only');
    const offsets = preset.wheels.map((w) => w.sideOffset);
    offsets.forEach((v, i) => assert.ok(v >= 0 && v < 360 / preset.wheels[i].slotCount, name + ': offset inside the slot pitch'));
    assert.ok(!seen.has(offsets.join(',')), name + ' has its own offsets');
    seen.add(offsets.join(','));
  }
});

test('best_estimate is marked as an estimate and has the planned wheel data', () => {
  const { name, preset } = loadPreset('best_estimate');
  assert.equal(name, 'best_estimate');
  assert.equal(preset.status, 'estimate');
  assert.deepEqual(preset.wheels.map((w) => w.slotCount), [1, 3, 2, 4, 5]);
  // Was 15, 15, 15, 15, 12, then 10, 10, 10, 10, 9: the owner asked for finer steps twice.
  // 6 divides every slot pitch (360, 120, 180, 90, 72), so all wheels have the same step.
  assert.deepEqual(preset.wheels.map((w) => w.keyStep), [6, 6, 6, 6, 6]);
  assert.deepEqual(preset.links, [[1, 2], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]]);
  assert.equal(preset.chuteAngles.left, 300); // about 10 o'clock
  assert.equal(preset.chuteAngles.right, 60); // about 2 o'clock
  for (const w of preset.wheels) {
    for (const key of ['diameter', 'x', 'y', 'startAngle', 'sideOffset']) assert.equal(typeof w[key], 'number');
  }
});

test('both presets: wheel 1 top, 2 right, 3 left, 4 right, 5 bottom left', () => {
  for (const name of ['best_estimate', 'diagram_3']) {
    const { preset } = loadPreset(name);
    const [w1, w2, w3, w4, w5] = preset.wheels;
    assert.ok(w1.y < w2.y && w2.y < w3.y && w3.y < w4.y && w4.y < w5.y, name);
    assert.ok(w2.x > w1.x && w3.x < w1.x && w4.x > w1.x && w5.x < w3.x, name);
  }
});

test('best_estimate still has touching wheels and one slot tolerance of 8 degrees', () => {
  const { preset } = loadPreset('best_estimate');
  const board = resolvePreset(preset);
  assert.equal(board.maxRimGap, 0);
  assert.equal(board.slotWidth, null);
  assert.deepEqual(board.wheels.map((w) => w.tolerance), [8, 8, 8, 8, 8]);
  for (const l of board.links) assert.ok(Math.abs(l.gap) < 0.5);
});

test('diagram_3 holds the numbers measured on the rule sheet drawing', () => {
  const { preset } = loadPreset('diagram_3');
  assert.equal(preset.status, 'measured_from_diagram');
  const text = preset._comment.join(' ');
  for (const pattern of [/MEASURED from Diagram 3/, /Golden 1994/, /UNKNOWN PLACEHOLDERS: the side offsets/, /ESTIMATED BY EYE/]) assert.ok(pattern.test(text), String(pattern));
  assert.deepEqual(preset.wheels.map((w) => w.diameter), [61.3, 73.3, 60.9, 84.8, 100]);
  // Centres relative to wheel 1, in units where wheel 5 has diameter 100.
  const [w1] = preset.wheels;
  const rel = preset.wheels.map((w) => [Math.round((w.x - w1.x) * 10) / 10, Math.round((w.y - w1.y) * 10) / 10]);
  assert.deepEqual(rel, [[0, 0], [37.6, 62.7], [-21, 105.9], [47.8, 147.3], [-40.2, 189.2]]);
  assert.deepEqual(preset.wheels.map((w) => w.slotCount), [1, 3, 2, 4, 5]);
  assert.deepEqual(preset.wheels.map((w) => w.startAngle), [145, 103.3, 90, 85.3, 50.2]);
  assert.deepEqual(preset.wheels.map((w) => w.arrowAngle), [358.8, 46.3, 315.2, 51.2, 313.4]);
  assert.deepEqual(preset.wheels.map((w) => w.slotInner), [0.37, 0.5, 0.4, 0.55, 0.59]);
  // Was 15, 15, 15, 15, 12, then 10, 10, 10, 10, 9: the owner asked for finer steps twice.
  // 6 divides every slot pitch (360, 120, 180, 90, 72), so all wheels have the same step.
  assert.deepEqual(preset.wheels.map((w) => w.keyStep), [6, 6, 6, 6, 6]);
  assert.equal(preset.slotWidth, 15.5);
  assert.equal(preset.hubRadius, 10.4);
  // Unknown placeholders, the same as in best_estimate: half a slot pitch.
  assert.deepEqual(preset.wheels.map((w) => w.sideOffset), [180, 60, 90, 45, 36]);
  assert.deepEqual(preset.wheels.map((w) => w.sideOffset), loadPreset('best_estimate').preset.wheels.map((w) => w.sideOffset));
  // Estimates by eye.
  assert.deepEqual(preset.chuteAngles, { left: 300, right: 65 });
  assert.equal(preset.trayExitAngle, 119);
});

test('diagram_3: derived centre lines and rim gaps match the measured ones', () => {
  const board = resolvePreset(loadPreset('diagram_3').preset);
  // Measured directions from the upper to the lower wheel, and gaps in pixels times 0.2979.
  const measured = { '1-2': [149.0, 19.5], '2-3': [233.6, 19.2], '2-4': [173.1, 20.7], '3-4': [121.0, 25.0], '3-5': [193.0, 16.7], '4-5': [244.5, 17.0] };
  for (const l of board.links) {
    const [angle, gapPx] = measured[l.from + 1 + '-' + (l.to + 1)];
    assert.ok(angleDiff(l.fromAngle, angle) < 0.15, 'direction of link ' + (l.from + 1) + '-' + (l.to + 1) + ': ' + l.fromAngle);
    assert.ok(Math.abs(l.gap - gapPx * 0.2979) < 0.15, 'gap of link ' + (l.from + 1) + '-' + (l.to + 1) + ': ' + l.gap);
    assert.ok(l.gap < board.slotWidth / 2, 'a chip cannot rest in the gap');
  }
  // Tolerances from the slot width: half the angle of the slot mouth at the rim.
  const expected = [14.65, 12.21, 14.74, 10.53, 8.92];
  board.wheels.forEach((w, i) => assert.ok(Math.abs(w.tolerance - expected[i]) < 0.01, 'wheel ' + w.id + ': ' + w.tolerance));
});

test('diagram_3: no chip moves at the start position, on either side', () => {
  const { name, preset } = loadPreset('diagram_3');
  for (const mode of ['solo', 'two_player']) {
    const game = createGame({ geometry: preset, geometryName: name, mode });
    assert.equal(game.events().filter((e) => e.type === 'chip_moved').length, 0);
    for (const side of game.state.sides) {
      assert.equal(side.chutes.left.length, 5);
      assert.equal(side.chutes.right.length, 5);
    }
  }
});

test('contact angles are derived from centres: each pair points at the other wheel', () => {
  for (const name of ['best_estimate', 'diagram_3']) contactAngleChecks(resolvePreset(loadPreset(name).preset));
});

function contactAngleChecks(board) {
  assert.equal(board.links.length, 6);
  for (const l of board.links) {
    const a = board.wheels[l.from];
    const b = board.wheels[l.to];
    assert.equal(l.fromAngle, clockAngle(a.x, a.y, b.x, b.y));
    // The two contact angles of a link are opposite each other.
    assert.ok(Math.abs(angleDiff(l.fromAngle, l.toAngle) - 180) < 1e-6);
    // Chips go down: the contact on the upper wheel is in its lower half.
    assert.ok(l.fromAngle > 90 && l.fromAngle < 270);
  }
}

test('clockAngle uses the clock face: up 0, right 90, down 180, left 270', () => {
  assert.equal(clockAngle(0, 0, 0, -1), 0);
  assert.equal(clockAngle(0, 0, 1, 0), 90);
  assert.equal(clockAngle(0, 0, 0, 1), 180);
  assert.equal(clockAngle(0, 0, -1, 0), 270);
});

test('test geometries are valid and free of warnings', () => {
  for (const g of [columnGeometry(), miniGeometry(), miniGeometry({ offset1: 180 })]) {
    assert.deepEqual(validatePreset(g), { errors: [], warnings: [] });
  }
});

test('link override replaces a derived contact angle', () => {
  const { preset } = loadPreset('best_estimate');
  const changed = structuredClone(preset);
  changed.linkOverrides = { '4-5': { fromAngle: 250 } };
  const board = resolvePreset(changed);
  const link = board.links.find((l) => l.from === 3 && l.to === 4);
  assert.equal(link.fromAngle, 250);
  const plain = resolvePreset(preset).links.find((l) => l.from === 3 && l.to === 4);
  assert.equal(link.toAngle, plain.toAngle);
  assert.notEqual(plain.fromAngle, 250);
});

test('side 2 sees mirrored frame angles, and the chutes swap sides', () => {
  const g = miniGeometry();
  g.chuteAngles = { left: 290, right: 60 };
  const board = resolvePreset(g);
  assert.equal(ownViewAngle(0, 120), 120);
  assert.equal(ownViewAngle(1, 120), 240);
  assert.equal(chuteAngle(board, 0, 'left'), 290);
  assert.equal(chuteAngle(board, 0, 'right'), 60);
  // Player 2's left chute is the same piece of plastic as player 1's right chute.
  assert.equal(chuteAngle(board, 1, 'left'), 300);
  assert.equal(chuteAngle(board, 1, 'right'), 70);
});

test('slots are equally spaced and the side offset shifts side 2', () => {
  const board = resolvePreset(columnGeometry());
  const zero = [0, 0, 0, 0, 0];
  assert.deepEqual([0, 1, 2].map((s) => slotAngle(board, zero, 0, 1, s)), [0, 120, 240]);
  assert.deepEqual([0, 1, 2].map((s) => slotAngle(board, zero, 1, 1, s)), [60, 180, 300]);
  assert.deepEqual([0, 1, 2, 3, 4].map((s) => slotAngle(board, zero, 0, 4, s)), [0, 72, 144, 216, 288]);
});

test('rejects overlapping wheels', () => {
  const g = columnGeometry();
  g.wheels[1].x = 52;
  g.wheels[1].y = 12;
  const { errors } = validatePreset(g);
  assert.ok(errors.some((e) => /wheels 1 and 2 overlap/.test(e)), errors.join('\n'));
  assert.throws(() => resolvePreset(g), GeometryError);
});

test('rejects an unreachable wheel', () => {
  const g = columnGeometry();
  // Wheel 3 loses its only feed. Wheels 4 and 5 are still fed through 2 to 4.
  g.links = [[1, 2], [2, 4], [3, 4], [3, 5], [4, 5]];
  delete g.linkOverrides['2-3'];
  const { errors } = validatePreset(g);
  assert.ok(errors.some((e) => /wheel 3 is unreachable/.test(e)), errors.join('\n'));
});

test('rejects a geometry with no route to the tray', () => {
  const g = columnGeometry();
  g.links = [[1, 2], [2, 3], [2, 4], [3, 4]];
  delete g.linkOverrides['3-5'];
  delete g.linkOverrides['4-5'];
  const { errors } = validatePreset(g);
  assert.ok(errors.some((e) => /no route to the tray/.test(e)), errors.join('\n'));
});

test('warns about a dead-end wheel', () => {
  const g = columnGeometry();
  g.trayWheel = 4;
  g.links = [[1, 2], [2, 3], [2, 4], [3, 4], [3, 5]];
  delete g.linkOverrides['4-5'];
  const { errors, warnings } = validatePreset(g);
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /wheel 5 is a dead end/.test(w)), warnings.join('\n'));
});

test('rejects linked wheels that do not touch, unless both angles are given by hand', () => {
  const g = columnGeometry();
  delete g.linkOverrides['1-2'];
  const { errors } = validatePreset(g);
  assert.ok(errors.some((e) => /link 1-2: the wheels do not touch/.test(e)), errors.join('\n'));
});

// ---- rim gap and linear slot width ----

test('gap geometry is valid and free of warnings, contact angles follow the centre line', () => {
  assert.deepEqual(validatePreset(gapGeometry()), { errors: [], warnings: [] });
  const board = resolvePreset(gapGeometry());
  const [link] = board.links;
  assert.equal(link.fromAngle, 180);
  assert.equal(link.toAngle, 0);
  assert.equal(link.gap, 4);
  assert.equal(board.maxRimGap, 0.5);
});

test('a rim gap is allowed up to maxRimGap times the smaller radius, and not beyond', () => {
  const g = gapGeometry();
  g.maxRimGap = 0.4; // exactly the gap of 4 on a smaller radius of 10
  assert.deepEqual(validatePreset(g).errors, []);
  g.maxRimGap = 0.39;
  assert.ok(validatePreset(g).errors.some((e) => /link 1-2: the rim gap 4.00 is wider than maxRimGap allows \(3.90\)/.test(e)), validatePreset(g).errors.join('\n'));
  assert.throws(() => resolvePreset(g), GeometryError);
});

test('without maxRimGap linked wheels must still touch', () => {
  const g = gapGeometry();
  delete g.maxRimGap;
  assert.ok(validatePreset(g).errors.some((e) => /link 1-2: the wheels do not touch \(gap 4.00\)/.test(e)));
  g.maxRimGap = -0.1;
  assert.ok(validatePreset(g).errors.some((e) => /maxRimGap must be a number of at least 0/.test(e)));
});

test('with maxRimGap: overlap, unreachable wheel and no route to the tray are still errors', () => {
  const overlap = gapGeometry();
  overlap.wheels[1].y = 25; // radii 10 and 20
  assert.ok(validatePreset(overlap).errors.some((e) => /wheels 1 and 2 overlap by 5.00/.test(e)));

  const column = columnGeometry();
  column.maxRimGap = 0.3;
  column.links = [[1, 2], [2, 4], [3, 4], [3, 5], [4, 5]];
  delete column.linkOverrides['2-3'];
  assert.ok(validatePreset(column).errors.some((e) => /wheel 3 is unreachable/.test(e)));

  const noTray = columnGeometry();
  noTray.maxRimGap = 0.3;
  noTray.links = [[1, 2], [2, 3], [2, 4], [3, 4]];
  delete noTray.linkOverrides['3-5'];
  delete noTray.linkOverrides['4-5'];
  assert.ok(validatePreset(noTray).errors.some((e) => /no route to the tray/.test(e)));
});

test('warns when the rim gap is not smaller than half the slot width', () => {
  const g = gapGeometry();
  g.slotWidth = 8; // half of it is the gap of 4
  const { errors, warnings } = validatePreset(g);
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /link 1-2: the rim gap 4.00 is not smaller than half the slot width/.test(w)), warnings.join('\n'));
});

test('slot width gives each wheel its own tolerance: asin(width / diameter)', () => {
  assert.ok(Math.abs(slotWidthTolerance(10, 10) - 30) < 1e-9);
  assert.ok(Math.abs(slotWidthTolerance(10, 20) - 14.477512) < 1e-6);
  const board = resolvePreset(gapGeometry());
  assert.ok(Math.abs(board.wheels[0].tolerance - 30) < 1e-9);
  assert.ok(Math.abs(board.wheels[1].tolerance - 14.477512) < 1e-6);
  assert.equal(board.slotTolerance, null);
  assert.equal(board.slotWidth, 10);
});

test('a wheel slotTolerance overrides the derived value, the preset value stays the fallback', () => {
  const g = gapGeometry();
  g.wheels[1].slotTolerance = 8;
  const board = resolvePreset(g);
  assert.ok(Math.abs(board.wheels[0].tolerance - 30) < 1e-9);
  assert.equal(board.wheels[1].tolerance, 8);

  // Old style preset: one angle for all wheels, unless a wheel has its own.
  const old = columnGeometry();
  old.wheels[4].slotTolerance = 3;
  assert.deepEqual(resolvePreset(old).wheels.map((w) => w.tolerance), [2, 2, 2, 2, 3]);
});

test('rejects a preset without any slot tolerance, and bad slot values', () => {
  const none = miniGeometry();
  delete none.slotTolerance;
  assert.ok(validatePreset(none).errors.some((e) => /slotTolerance or slotWidth must be given/.test(e)));
  none.wheels.forEach((w) => { w.slotTolerance = 2; });
  assert.deepEqual(validatePreset(none).errors, []);

  const g = gapGeometry();
  g.slotWidth = 25; // wider than wheel 1
  g.hubRadius = 0;
  g.wheels[0].slotInner = 1.2;
  g.wheels[1].arrowAngle = 'up';
  g.wheels[1].slotTolerance = -1;
  const { errors } = validatePreset(g);
  for (const pattern of [/wheel 1: slotWidth 25 does not fit/, /hubRadius/, /wheel 1: slotInner/, /wheel 2: arrowAngle/, /wheel 2: slotTolerance/]) {
    assert.ok(errors.some((e) => pattern.test(e)), 'missing error ' + pattern + ' in\n' + errors.join('\n'));
  }
});

test('a derived tolerance wider than half a slot pitch is rejected', () => {
  const g = gapGeometry();
  g.wheels[0].slotCount = 6; // pitch 60, tolerance 30
  assert.ok(validatePreset(g).errors.some((e) => /slotTolerance 30 is too wide for wheel 1/.test(e)), validatePreset(g).errors.join('\n'));
});

test('rejects a link that would send chips upwards', () => {
  const g = columnGeometry();
  g.wheels[1].y = 5;
  const { errors } = validatePreset(g);
  assert.ok(errors.some((e) => /chips only move down/.test(e)), errors.join('\n'));
});

test('rejects malformed values', () => {
  const g = columnGeometry();
  g.wheels[0].slotCount = 0;
  g.wheels[1].diameter = -4;
  g.wheels[2].keyStep = 'fifteen';
  g.slotTolerance = -1;
  delete g.trayExitAngle;
  g.linkOverrides['9-9'] = { fromAngle: 1 };
  const { errors } = validatePreset(g);
  for (const pattern of [/wheel 1: slotCount/, /wheel 2: diameter must be positive/, /wheel 3: keyStep must be a number/, /slotTolerance/, /trayExitAngle/, /"9-9" is not a link/]) {
    assert.ok(errors.some((e) => pattern.test(e)), 'missing error ' + pattern + ' in\n' + errors.join('\n'));
  }
  assert.ok(validatePreset(null).errors.length > 0);
  assert.ok(validatePreset({ wheels: [] }).errors.length > 0);
});

test('rejects a slot tolerance wider than half a slot pitch', () => {
  const g = columnGeometry();
  g.slotTolerance = 36; // wheel 5 has a pitch of 72
  const { errors } = validatePreset(g);
  assert.ok(errors.some((e) => /too wide for wheel 5/.test(e)), errors.join('\n'));
});

test('warns when a key step does not divide the slot pitch', () => {
  const g = columnGeometry();
  g.wheels[4].keyStep = 15; // 72 / 15 is 4.8
  const { errors, warnings } = validatePreset(g);
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /wheel 5: key step 15 does not divide the slot pitch 72/.test(w)), warnings.join('\n'));
});

test('warns when a key step is not a whole multiple of the 1 degree sub-step', () => {
  const g = columnGeometry();
  g.wheels[0].keyStep = 7.5;
  const { errors, warnings } = validatePreset(g);
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /wheel 1: key step 7.5 is not a whole multiple/.test(w)), warnings.join('\n'));
  // 360 / 7.5 is 48, so there is no pitch warning for wheel 1.
  assert.ok(!warnings.some((w) => /wheel 1: key step 7.5 does not divide/.test(w)));
});

test('a fractional key step still turns the wheel by the right amount', () => {
  const g = miniGeometry();
  g.wheels[0].keyStep = 7.5;
  const game = createGame({ geometry: g, mode: 'solo' });
  game.selectWheel(1);
  game.turn('right');
  assert.equal(game.getState().wheels[0], 7.5);
  game.turn('right');
  assert.equal(game.getState().wheels[0], 15);
});

test('warns when a wheel can never rest on a contact point', () => {
  const g = miniGeometry();
  g.chuteAngles.left = 307; // 15 degree steps reach 300 and 315 only, tolerance is 2
  const { errors, warnings } = validatePreset(g);
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => /player 1 side: wheel 1 cannot rest with a slot under the left chute/.test(w)), warnings.join('\n'));
});

test('file level checks: default must exist, presets must exist', () => {
  const good = { default: 'a', presets: { a: miniGeometry() } };
  assert.deepEqual(validateGeometryFile(good).errors, []);
  assert.ok(validateGeometryFile({ default: 'b', presets: { a: miniGeometry() } }).errors.some((e) => /"default"/.test(e)));
  assert.ok(validateGeometryFile({ default: 'a', presets: {} }).errors.length > 0);
  assert.ok(validateGeometryFile([]).errors.length > 0);
  const bad = { default: 'a', presets: { a: miniGeometry(), b: { wheels: [] } } };
  assert.ok(validateGeometryFile(bad).errors.some((e) => /preset "b"/.test(e)));
});

test('getPreset returns the default or a named preset', () => {
  const file = { default: 'a', presets: { a: miniGeometry(), b: columnGeometry() } };
  assert.equal(getPreset(file).name, 'a');
  assert.equal(getPreset(file, 'b').preset.wheels.length, 5);
  assert.throws(() => getPreset(file, 'nope'), GeometryError);
});

test('loading from disk: good file, bad file, broken JSON, missing file', () => {
  const good = writeTemp({ default: 'mini', presets: { mini: miniGeometry() } });
  assert.equal(loadPreset(undefined, good).name, 'mini');

  const overlapping = miniGeometry();
  overlapping.wheels[1].y = 3;
  const bad = writeTemp({ default: 'mini', presets: { mini: overlapping } });
  assert.throws(() => loadGeometryFile(bad), (err) => err instanceof GeometryError && /overlap/.test(err.message));

  assert.throws(() => loadGeometryFile(writeTemp('{ not json')), GeometryError);
  assert.throws(() => loadGeometryFile(join(tmpdir(), 'downfall-no-such-file.json')), GeometryError);
});

test('a game refuses an invalid geometry', () => {
  const g = miniGeometry();
  g.wheels[1].y = 3;
  assert.throws(() => createGame({ geometry: g }), GeometryError);
});
