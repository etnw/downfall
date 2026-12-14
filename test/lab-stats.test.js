// Pure logic of the lab: intervals, aggregation, grids, the sweep breakdown
// and the run folder writer.

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { wilson, nullCheck, newAggregate, addRow, summarise, quantiles, wheelBreakdown } from '../tools/lab/stats.js';
import { pitches, mirrorOffsets, withValues, gridAxes, gridSize, gridCombo, gridCombos, parseList } from '../tools/lab/grid.js';
import { JsonlGzWriter } from '../tools/lab/store.js';
import { mixSeed } from '../tools/lab/play.js';

const { file } = loadGeometryFile();
const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, a + ' is not near ' + b);

test('wilson interval', () => {
  const w = wilson(50, 100);
  near(w.p, 0.5);
  near(w.lo, 0.4038);
  near(w.hi, 0.5962);
  assert.deepEqual(wilson(0, 0), { p: null, lo: null, hi: null, n: 0 });
  const zero = wilson(0, 20);
  assert.equal(zero.lo, 0);
  near(zero.hi, 0.1611);
});

test('null check allows 3.3 standard deviations around one half', () => {
  assert.equal(nullCheck(200, 400).pass, true);
  near(nullCheck(200, 400).tolerance, 0.0825);
  assert.equal(nullCheck(232, 400).pass, true);
  assert.equal(nullCheck(240, 400).pass, false);
  assert.equal(nullCheck(0, 0).pass, false);
});

function row(first, winner, reason, extra = {}) {
  const r = { first, winner, reason, stalled: winner === 0 ? 1 : 0, turns: 10, steps: 100, margin: reason === 'finished' ? 1 : null, samples: 2, garble_positions: 1, zugzwang_positions: 0 };
  for (const k of ['p1_', 'p2_']) for (const f of ['turns', 'steps', 'hops', 'chips', 'multi', 'productive', 'interf', 'opp_hops']) r[k + f] = f === 'turns' ? 5 : 1;
  return { ...r, ...extra };
}

test('aggregate keeps the four combinations of side and first mover apart', () => {
  const agg = newAggregate();
  addRow(agg, row(1, 1, 'finished'));
  addRow(agg, row(1, 2, 'forced_wrong_order'));
  addRow(agg, row(2, 2, 'finished', { margin: 4 }));
  addRow(agg, row(2, 0, 'stalled'));
  const s = summarise(agg, 2);
  assert.equal(s.all.games, 4);
  assert.equal(s.all.decided, 3);
  near(s.all.p1_win.p, 0.25);
  near(s.all.stalled.p, 0.25);
  near(s.all.side_share.p, 1 / 3);
  near(s.all.first_mover_win.p, 2 / 3);
  assert.equal(s.p1_first.games, 2);
  near(s.p1_first.p1_win.p, 0.5);
  near(s.p2_first.p2_win.p, 0.5);
  assert.deepEqual(s.all.reasons, { finished: 2, own_wrong_order: 0, forced_wrong_order: 1, stalled: 1 });
  assert.equal(s.all.players[1].wins_forced, 1);
  near(s.all.interference_rate, 0.2);
  near(s.all.garble_opportunity.p, 0.5);
  near(s.all.close_finish.p, 0.5); // margins 1 and 4, within 2
  assert.equal(s.all.median_turns, 10);
});

test('quantiles', () => {
  const q = quantiles([0.1, 0.5, 0.3, null, 0.9, 0.7]);
  assert.equal(q[0], 0.1);
  assert.equal(q[0.5], 0.5);
  assert.equal(q[1], 0.9);
});

test('grid of side offsets covers 0 to below the slot pitch', () => {
  const preset = file.presets.diagram_3;
  assert.deepEqual(pitches(preset), [360, 120, 180, 90, 72]);
  assert.equal(gridSize(gridAxes(preset, 15)), 69120);
  const axes = gridAxes(preset, 60);
  assert.deepEqual(axes, [[0, 60, 120, 180, 240, 300], [0, 60], [0, 60, 120], [0, 60], [0, 60]]);
  assert.deepEqual(gridCombo(axes, 0), [0, 0, 0, 0, 0]);
  assert.deepEqual(gridCombo(axes, gridSize(axes) - 1), [300, 60, 120, 60, 60]);
  assert.equal(gridCombos(axes, null, 1).length, 144);
  const a = gridCombos(gridAxes(preset, 15), 50, 7);
  const b = gridCombos(gridAxes(preset, 15), 50, 7);
  assert.equal(a.length, 50);
  assert.deepEqual(a, b);
  assert.equal(new Set(a.map(String)).size, 50);
  assert.notDeepEqual(a, gridCombos(gridAxes(preset, 15), 50, 8));
});

test('mirror offsets and preset copies leave the config untouched', () => {
  const preset = file.presets.diagram_3;
  const before = JSON.stringify(preset);
  assert.deepEqual(mirrorOffsets(file.presets.best_estimate), [0, 0, 0, 0, 0]);
  const m = mirrorOffsets(preset);
  preset.wheels.forEach((w, i) => near((((m[i] + 2 * w.startAngle) % pitches(preset)[i]) + pitches(preset)[i]) % pitches(preset)[i] % pitches(preset)[i], 0, 1e-6));
  const copy = withValues(preset, [1, 2, 3, 4, 5], null);
  assert.deepEqual(copy.wheels.map((w) => w.sideOffset), [1, 2, 3, 4, 5]);
  assert.equal(JSON.stringify(preset), before);
  assert.deepEqual(parseList('180,60,90,45,36', 5), [180, 60, 90, 45, 36]);
  assert.throws(() => parseList('1,2', 5));
});

test('wheel breakdown finds the wheel that drives the side share', () => {
  // Side share depends on wheel 1 only; wheel 2 is noise free and flat.
  const rows = [];
  for (const a of [0, 60, 120]) for (const b of [0, 30]) for (let k = 0; k < 4; k++) {
    rows.push({ values: [a, b], games: 100, side_share: 0.3 + a / 600 + (k % 2 ? 0.01 : -0.01), first_mover: 0.55, interference: 0.2, hops_per_turn: 0.5 });
  }
  const w1 = wheelBreakdown(rows, 0);
  const w2 = wheelBreakdown(rows, 1);
  assert.equal(w1.levels, 3);
  assert.deepEqual(w1.values.map((v) => v.presets), [8, 8, 8]);
  assert.equal(w1.values[0].games, 800);
  near(w1.values[0].side_bias, -0.2);
  near(w1.values[2].side_bias, 0);
  near(w1.values[1].first_mover_effect, 0.05);
  assert.ok(w1.eta2 > 0.95 && w1.visible);
  assert.ok(w2.eta2 < 0.01 && !w2.visible);
  near(w1.noise_eta2, 2 / 23);
  near(w1.spread, 0.2);
});

test('seeds are mixed deterministically', () => {
  assert.equal(mixSeed(1, 2), mixSeed(1, 2));
  assert.notEqual(mixSeed(1, 2), mixSeed(2, 1));
  assert.ok(Number.isInteger(mixSeed(5, 9)) && mixSeed(5, 9) >= 0);
});

test('run folder writer splits files at the size limit and keeps every line', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-store-'));
  try {
    const one = new JsonlGzWriter(dir, 'small');
    one.add('{"a":1}');
    one.add('{"a":2}');
    assert.deepEqual(one.close().files.map((f) => f.file), ['small.jsonl.gz']);
    assert.equal(gunzipSync(readFileSync(join(dir, 'small.jsonl.gz'))).toString(), '{"a":1}\n{"a":2}\n');
    const many = new JsonlGzWriter(dir, 'big', 200);
    let n = 0;
    for (let block = 0; block < 3; block++) {
      for (let i = 0; i < 50; i++) many.add(JSON.stringify({ n: n++, noise: Math.sin(n) }));
      many.flush();
    }
    const closed = many.close();
    assert.equal(closed.lines, 150);
    assert.deepEqual(closed.files.map((f) => f.file), ['big-0001.jsonl.gz', 'big-0002.jsonl.gz', 'big-0003.jsonl.gz']);
    const all = closed.files.map((f) => gunzipSync(readFileSync(join(dir, f.file))).toString()).join('');
    assert.equal(all.trim().split('\n').length, 150);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
