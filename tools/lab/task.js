// One unit of work: a range of games of one batch. Used by the worker
// threads and, with --workers 0, by the main thread. The result depends only
// on the plan and the game numbers, never on which worker ran it.

import { buildSim } from './sim.js';
import { playGame, mixSeed } from './play.js';
import { engineLog, simResult, engineDifferences } from './enginelog.js';

// The setup of game number `index` (from 0) of a batch.
export function gameConfig(plan, batch, index) {
  return {
    policies: batch.policies,
    params: [plan.params, plan.params],
    first: index % 2, // players take turns to start
    seed: mixSeed(plan.seed, index),
    turnCap: plan.turnCap,
    sampleRate: plan.sampleRate,
    keepMoves: true,
  };
}

export function simFor(plan, batch, cache) {
  const key = batch.preset + '|' + batch.order;
  if (!cache.has(key)) {
    const preset = plan.presets.find((p) => p.id === batch.preset);
    cache.set(key, { preset, B: buildSim(preset.geometry, { startingOrder: batch.order, name: preset.id }) });
  }
  return cache.get(key);
}

export function runTask(plan, task, cache) {
  const batch = plan.batches[task.batch];
  const { preset, B } = simFor(plan, batch, cache);
  const rows = [];
  const positions = [];
  const logs = [];
  let mismatches = 0;
  for (let index = task.from; index < task.to; index++) {
    const game = batch.firstGame + index;
    const g = playGame(B, gameConfig(plan, batch, index));
    const head = { run: plan.runId, game, batch: batch.index, kind: batch.kind, preset: preset.id };
    const row = { ...head, game_in_batch: index, order: batch.order, p1: batch.policies[0], p2: batch.policies[1] };
    preset.offsets.forEach((v, i) => {
      row['o' + (i + 1)] = v;
    });
    preset.start_angles.forEach((v, i) => {
      row['s' + (i + 1)] = v;
    });
    Object.assign(row, g.row);
    rows.push(row);
    for (const p of g.positions) positions.push({ ...head, ...p });
    const wanted = game <= plan.logFirst || (plan.logForced !== false && row.reason === 'forced_wrong_order') || row.stalled === 1;
    if (wanted || plan.verify) {
      const log = engineLog(B, preset.id, row.first, g.moves, simResult(B, g.state));
      if (plan.verify && engineDifferences(B, g.state, log).length > 0) mismatches += 1;
      if (wanted) logs.push(JSON.stringify({ lab: { run: plan.runId, game }, ...log }));
    }
  }
  return { id: task.id, rows, positions, logs, mismatches };
}
