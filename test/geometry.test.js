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
} from '../src/engine/index.js';
import { loadGeometryFile, loadPreset } from '../src/engine/load-node.js';
import { columnGeometry, miniGeometry } from './helpers.js';

function writeTemp(content) {
  const dir = mkdtempSync(join(tmpdir(), 'downfall-test-'));
  const path = join(dir, 'geometry.json');
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
}

test('shipped geometry file loads without errors and names its default', () => {
  const { file, warnings } = loadGeometryFile();
  assert.equal(file.default, 'best_estimate');
  assert.ok(file.presets.best_estimate);
  assert.deepEqual(warnings, []);
});

test('best_estimate is marked as an estimate and has the planned wheel data', () => {
  const { name, preset } = loadPreset();
  assert.equal(name, 'best_estimate');
  assert.equal(preset.status, 'estimate');
  assert.deepEqual(preset.wheels.map((w) => w.slotCount), [1, 3, 2, 4, 5]);
  assert.deepEqual(preset.wheels.map((w) => w.keyStep), [15, 15, 15, 15, 12]);
  assert.deepEqual(preset.links, [[1, 2], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]]);
  assert.equal(preset.chuteAngles.left, 300); // about 10 o'clock
  assert.equal(preset.chuteAngles.right, 60); // about 2 o'clock
  for (const w of preset.wheels) {
    for (const key of ['diameter', 'x', 'y', 'startAngle', 'sideOffset']) assert.equal(typeof w[key], 'number');
  }
});

test('best_estimate layout: wheel 1 top, 2 right, 3 left, 4 right, 5 bottom left', () => {
  const { preset } = loadPreset();
  const [w1, w2, w3, w4, w5] = preset.wheels;
  assert.ok(w1.y < w2.y && w2.y < w3.y && w3.y < w4.y && w4.y < w5.y);
  assert.ok(w2.x > w1.x && w3.x < w1.x && w4.x > w1.x && w5.x < w3.x);
});

test('contact angles are derived from centres: each pair points at the other wheel', () => {
  const { preset } = loadPreset();
  const board = resolvePreset(preset);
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
});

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
  const { preset } = loadPreset();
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
