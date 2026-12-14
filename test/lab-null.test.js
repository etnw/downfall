// Null experiment and determinism of the lab harness.
//
// With side offsets of -2 * startAngle (modulo the slot pitch) the two sides
// of the frame are equal: every turn does the same to both. Then:
//  1. a game and the same game with the other first mover are exact images
//     of each other (player 1 and 2 swapped), for every policy;
//  2. over independent games the side win rate is one half within noise.

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { buildSim } from '../tools/lab/sim.js';
import { playGame } from '../tools/lab/play.js';
import { mirrorOffsets, withValues } from '../tools/lab/grid.js';
import { buildPlan, executeRun } from '../tools/lab/run.js';
import { gameConfig, simFor } from '../tools/lab/task.js';

const { file } = loadGeometryFile();

function swapped(row) {
  const out = { ...row, first: 3 - row.first, winner: row.winner === 0 ? 0 : 3 - row.winner };
  for (const key of Object.keys(row)) {
    if (key.startsWith('p1_')) out['p2_' + key.slice(3)] = row[key];
    if (key.startsWith('p2_')) out['p1_' + key.slice(3)] = row[key];
  }
  return out;
}

for (const name of Object.keys(file.presets)) {
  test('null experiment, exact: ' + name + ' with equal sides gives mirror image games', () => {
    const preset = withValues(file.presets[name], mirrorOffsets(file.presets[name]), null);
    for (const order of ['1-2-3-4-5', '5-4-3-2-1']) {
      const B = buildSim(preset, { startingOrder: order });
      for (const policy of ['random', 'sequential', 'pipeline', 'hunter']) {
        for (let seed = 0; seed < 2; seed++) {
          const config = { policies: [policy, policy], seed, turnCap: 40, sampleRate: 0.2 };
          const a = playGame(B, { ...config, first: 0 }).row;
          const b = playGame(B, { ...config, first: 1 }).row;
          assert.deepEqual(swapped(a), b, policy + ', order ' + order + ', seed ' + seed);
        }
      }
    }
  });
}

test('null experiment, statistical: side win rate near one half, as the lab prints it first', async () => {
  // 300 independent games per preset. The check allows 3.3 standard
  // deviations (0.5 / sqrt(n) each), about 9.5 points here: a fair harness
  // fails once in 1000 seeds, and a bias of 20 points is caught almost surely.
  const plan = buildPlan({ nullGames: 300, games: 2, seed: 11 }, file);
  const summary = await executeRun(plan, { workers: 0, write: false });
  assert.equal(summary.null_experiment.length, 2);
  for (const n of summary.null_experiment) {
    assert.equal(n.decided + n.stalled, 300);
    assert.ok(n.decided >= 290, 'the null games finish');
    assert.ok(n.pass, n.preset + ': player 1 share ' + n.share + ' is outside 0.5 +/- ' + n.tolerance);
  }
});

test('offsets of 0 are not the equal sides of diagram_3 (its start angles are not 0)', () => {
  assert.deepEqual(mirrorOffsets(file.presets.best_estimate), [0, 0, 0, 0, 0]);
  assert.notDeepEqual(mirrorOffsets(file.presets.diagram_3), [0, 0, 0, 0, 0]);
});

test('same seed, same result, with or without worker threads', async () => {
  const options = { nullGames: 0, games: 30, seed: 5, pairs: [['sequential', 'random'], ['random', 'sequential']], turnCap: 80 };
  const strip = (s) => JSON.stringify(s.batches.map((b) => b.summary));
  const main = await executeRun(buildPlan(options, file), { workers: 0, write: false });
  const threads = await executeRun(buildPlan(options, file), { workers: 3, write: false });
  assert.equal(strip(main), strip(threads));
  const other = await executeRun(buildPlan({ ...options, seed: 6 }, file), { workers: 0, write: false });
  assert.notEqual(strip(main), strip(other));
});

test('a plan holds everything needed to play one game again', () => {
  const plan = buildPlan({ nullGames: 10, games: 10, offsets: [180, 60, 90, 45, 36], pairs: [['sequential', 'sequential']] }, file);
  assert.deepEqual(plan.batches.map((b) => [b.kind, b.firstGame, b.games]), [['null', 1, 10], ['null', 11, 10], ['main', 21, 10]]);
  assert.equal(plan.presets[2].id, 'diagram_3@o=180,60,90,45,36');
  const batch = plan.batches[2];
  const { B } = simFor(plan, batch, new Map());
  const a = playGame(B, gameConfig(plan, batch, 3));
  const b = playGame(B, gameConfig(JSON.parse(JSON.stringify(plan)), batch, 3));
  assert.deepEqual(a.row, b.row);
  assert.deepEqual(a.moves, b.moves);
  assert.equal(a.row.first, 2);
});

test('a sweep plan has one batch per grid combination and policy pair', () => {
  const plan = buildPlan({ nullGames: 0, games: 4, grid: 60, sample: 5, seed: 3 }, file);
  assert.equal(plan.batches.length, 5);
  assert.equal(plan.sweep.grid_size, 144);
  assert.ok(plan.batches.every((b) => b.kind === 'sweep'));
  const starts = buildPlan({ nullGames: 0, games: 4, grid: 60, sample: 3, sweep: 'start' }, file);
  assert.ok(starts.presets.every((p) => p.id.includes('@s=')));
  assert.deepEqual(starts.presets[0].offsets, [180, 60, 90, 45, 36]);
});
