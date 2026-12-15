// Balance search helpers: lists of side offset combinations, the sweep of a
// list, and the merge of sweep rows into one record per combination.

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { mirrorOffsets, pitches } from '../tools/lab/grid.js';
import { wrap, normalise, uniqueCombos, parseCombos, formatCombos, randomCombos, partialMirrors, nearMirrors, starNeighbours, randomNeighbours, alignmentShifts, wheelSweep } from '../tools/lab/combos.js';
import { parseCsv, addSweepRow, summariseCombo, mergedCsv, paretoFront, selectRecords, shareText, batchRecords, mixedRecord, runTables, recordsCsv, PAIRS } from '../tools/lab/balance.js';
import { buildPlan, executeRun } from '../tools/lab/run.js';
import { sweepCsv } from '../tools/lab/report.js';

const { file } = loadGeometryFile();
const preset = file.presets.diagram_3;
const inRange = (c) => c.every((v, i) => v >= 0 && v < pitches(preset)[i]);

test('offsets are taken modulo the slot pitch', () => {
  assert.equal(wrap(-10, 90), 80);
  assert.equal(wrap(360, 360), 0);
  assert.equal(wrap(73.5, 72), 1.5);
  assert.deepEqual(normalise(preset, [370, 121, -1, 90, 72]), [10, 1, 179, 0, 0]);
  assert.deepEqual(uniqueCombos(preset, [[0, 0, 0, 0, 0], [360, 120, 180, 90, 72], [1, 0, 0, 0, 0]]), [[0, 0, 0, 0, 0], [1, 0, 0, 0, 0]]);
});

test('a combination file is read and written back', () => {
  const combos = parseCombos('# stage 1\n180,60,90,45,36\n\n70 33.4 0 9.4 43.6\n');
  assert.deepEqual(combos, [[180, 60, 90, 45, 36], [70, 33.4, 0, 9.4, 43.6]]);
  assert.deepEqual(parseCombos(formatCombos(combos)), combos);
  assert.throws(() => parseCombos('1,2,3'), /five numbers/);
});

test('random combinations are seeded, different and inside the pitches', () => {
  const a = randomCombos(preset, 200, 5);
  assert.deepEqual(a, randomCombos(preset, 200, 5));
  assert.notDeepEqual(a, randomCombos(preset, 200, 6));
  assert.equal(new Set(a.map(String)).size, 200);
  assert.ok(a.every(inRange));
  // Whole degrees reach every alignment class of the 6 degree key step.
  assert.equal(new Set(a.map((c) => c[0] % 6)).size, 6);
  assert.ok(randomCombos(preset, 50, 1, 20).every((c) => c.every((v) => v % 20 === 0)));
});

test('partial mirrors keep some wheels on the equal sides offset, never all', () => {
  const mirror = mirrorOffsets(preset);
  const list = partialMirrors(preset, 2, 3);
  assert.ok(list.length > 50 && list.length <= 60);
  for (const c of list) {
    const same = c.filter((v, i) => v === mirror[i]).length;
    assert.ok(same >= 1 && same <= 4, String(c));
    assert.ok(inRange(c));
  }
});

test('near mirrors stay within the reach of the equal sides offsets', () => {
  const mirror = mirrorOffsets(preset);
  const p = pitches(preset);
  for (const c of nearMirrors(preset, 40, 6, 9)) {
    assert.notDeepEqual(c, mirror);
    c.forEach((v, i) => {
      const d = Math.abs(v - mirror[i]);
      assert.ok(Math.min(d, p[i] - d) <= 6 + 1e-6);
    });
  }
});

test('neighbours, alignment shifts and wheel sweeps', () => {
  const c = [100, 20, 40, 80, 0];
  const star = starNeighbours(preset, c, [2, 4]);
  assert.equal(star.length, 21);
  assert.deepEqual(star[0], c);
  assert.ok(star.some((x) => String(x) === '100,20,40,80,70'));
  assert.equal(starNeighbours(preset, c, [3], [0, 3]).length, 5);
  const around = randomNeighbours(preset, c, 30, 6, 2, 4);
  assert.ok(around.every((x) => inRange(x) && x[1] >= 14 && x[1] <= 26 && x[1] % 2 === 0));
  // 5 wheels x 5 shifts, 5 shifts of all wheels together, and the start.
  const shifts = alignmentShifts(preset, c);
  assert.equal(shifts.length, 31);
  assert.ok(shifts.some((x) => String(x) === '103,23,43,83,3'));
  assert.ok(shifts.some((x) => String(x) === '100,20,40,85,0'));
  const sweep = wheelSweep(preset, c, 4, 9);
  assert.deepEqual(sweep.map((x) => x[4]), [0, 9, 18, 27, 36, 45, 54, 63]);
  assert.ok(sweep.every((x) => x[0] === 100));
});

test('a list of combinations is swept like a grid, with its own summary', async () => {
  const combos = [[180, 60, 90, 45, 36], [540, 60, 90, 45, 36], [100, 20, 40, 80, 0]];
  const plan = buildPlan({ nullGames: 0, games: 6, combos, logForced: false, pairs: [['sequential', 'sequential'], ['random', 'random']] }, file);
  assert.equal(plan.presets.length, 2);
  assert.equal(plan.batches.length, 4);
  assert.equal(plan.sweep.list, true);
  assert.equal(plan.presets[1].id, 'diagram_3@o=100,20,40,80,0');
  assert.throws(() => buildPlan({ grid: 60, combos }, file), /not both/);
  const summary = await executeRun(plan, { workers: 0, write: false });
  assert.equal(summary.sweep.rows.length, 4);
  assert.deepEqual(summary.sweep.analysis[0].wheels, []);
  const rows = parseCsv(sweepCsv(summary.sweep.rows));
  assert.equal(rows[0].preset, 'diagram_3@o=180,60,90,45,36');
  assert.equal(rows[0].o5, '36');
  assert.ok('one_short' in rows[0]);
});

function sweepRow(offsets, p1, p2, games, sideShare, extra = {}) {
  const [o1, o2, o3, o4, o5] = offsets;
  return { o1, o2, o3, o4, o5, p1, p2, games, decided: games, side_share: sideShare, first_mover: 0.5, mean_turns: 100, interference: 0.1, forced_wrong_order: 0, own_wrong_order: 0, stalled: 0, garble_opportunity: 0, one_short: 0.5, ...extra };
}

test('merge pools the runs of a combination and both seatings of the mixed pair', () => {
  const table = new Map();
  const o = [10, 20, 30, 40, 50];
  addSweepRow(table, sweepRow(o, 'sequential', 'sequential', 100, 0.6));
  addSweepRow(table, sweepRow(o, 'sequential', 'sequential', 300, 0.48, { interference: 0.2 }));
  addSweepRow(table, sweepRow(o, 'pipeline', 'sequential', 200, 0.9));
  addSweepRow(table, sweepRow(o, 'sequential', 'pipeline', 200, 0.2));
  const r = summariseCombo(table.get('10,20,30,40,50'));
  assert.equal(r.n_ss, 400);
  assert.ok(Math.abs(r.ss - 0.51) < 1e-9);
  assert.ok(Math.abs(r.int_ss - 0.175) < 1e-9);
  // Pipeline wins 90 percent on side 1 and 80 percent on side 2: 5 points to side 1.
  assert.ok(Math.abs(r.mix - 0.55) < 1e-9);
  assert.equal(r.pp, null);
  assert.equal(r.pairs_seen, 2);
  assert.ok(Math.abs(r.worst - 0.05) < 1e-9);
  assert.equal(mergedCsv([r]).split('\n').length, 3);
  assert.equal(PAIRS.ps, 'pipeline:sequential');
});

test('pareto front, selection and interval text', () => {
  const rec = (worst, interference, ss = 0.5) => ({ worst, interference, ss, n_ss: 100, offsets: [worst, 0, 0, 0, 0] });
  const list = [rec(0.01, 0.1), rec(0.02, 0.09), rec(0.03, 0.2), rec(0.2, 0.6), rec(0.1, 0.2), rec(null, 0.9)];
  assert.deepEqual(paretoFront(list).map((r) => r.worst), [0.01, 0.03, 0.2]);
  const picked = selectRecords([rec(0, 0.1, 0.55), rec(0, 0.3, 0.42), rec(0, 0.2, 0.7), rec(0, 0.2, 0.5)], { within: 0.1, keys: ['ss'] });
  assert.deepEqual(picked.map((r) => r.ss), [0.5, 0.55, 0.42]);
  assert.deepEqual(selectRecords(picked, { within: 0.1, keys: ['ss'], rich: true, top: 2 }).map((r) => r.interference), [0.3, 0.2]);
  assert.equal(shareText(0.5, 100), '50.0% [40.4, 59.6]');
  assert.equal(shareText(null, 0), 'n/a');
});

test('tables of a run: one record per batch, mixed seatings pooled', async () => {
  const combos = [[180, 60, 90, 45, 36]];
  const plan = buildPlan({ nullGames: 2, games: 8, combos, pairs: [['sequential', 'sequential'], ['pipeline', 'sequential'], ['sequential', 'pipeline']] }, file);
  const summary = await executeRun(plan, { workers: 0, write: false });
  const records = batchRecords(summary);
  assert.equal(records.length, 3, 'the null batches are left out');
  assert.equal(records[0].offsets, '180,60,90,45,36');
  assert.equal(records[1].pair, 'pipeline:sequential');
  const [, ps, sp] = records;
  const mix = mixedRecord(records);
  assert.equal(mix.side_share.n, ps.decided + sp.decided);
  assert.ok(Math.abs(mix.side_share.p - (ps.p1_wins + sp.p1_wins) / (ps.decided + sp.decided)) < 1e-9);
  assert.ok(Math.abs(mix.pipeline_as_p2.p - (sp.decided - sp.p1_wins) / sp.decided) < 1e-9);
  assert.equal(mixedRecord(records.slice(0, 1)), null);
  const text = runTables(summary);
  assert.ok(text.includes('**`180,60,90,45,36`**') && text.includes('both seatings pooled'));
  assert.equal(parseCsv(recordsCsv(records)).length, 3);
  assert.equal(parseCsv(recordsCsv(records))[0].offsets, '180,60,90,45,36');
});
