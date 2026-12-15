// Plan a lab run, play its games (in worker threads) and write the run folder.

import { Worker } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGeometryFile } from '../../src/engine/load-node.js';
import { getPreset, validatePreset } from '../../src/engine/geometry.js';
import { STARTING_ORDERS } from '../../src/engine/setup.js';
import { DEFAULT_PARAMS, POLICY_NAMES } from './policies.js';
import { mirrorOffsets, withValues, gridAxes, gridCombos, gridSize } from './grid.js';
import { uniqueCombos } from './combos.js';
import { runTask } from './task.js';
import { JsonlGzWriter } from './store.js';
import { newAggregate, addRow, summarise, nullCheck, quantiles, wheelBreakdown } from './stats.js';
import { summaryMarkdown, sweepCsv } from './report.js';

export const LAB_DIR = fileURLToPath(new URL('.', import.meta.url));
export const DEFAULT_DATA_DIR = join(LAB_DIR, 'data');
export const TASK_GAMES = 20;

export const DEFAULT_OPTIONS = {
  preset: 'diagram_3', // name in config/geometry.json; fixed so that lab runs stay comparable when the game's default preset changes
  offsets: null, // five side offsets, or 'mirror'
  startAngles: null, // five start angles
  pairs: [['sequential', 'sequential']],
  orders: [STARTING_ORDERS[0]],
  games: 400,
  seed: 1,
  turnCap: 400,
  sampleRate: 0.05,
  closeWithin: 2,
  params: {},
  grid: null, // step of the sweep grid in degrees
  sample: null, // number of random combinations of the grid
  sweep: 'offsets', // or 'start'
  combos: null, // explicit list of side offset combinations (a sweep without a grid)
  nullGames: 400, // games per null batch, 0 switches the null experiment off
  logFirst: 200,
  logForced: true, // keep the engine log of every forced wrong order game
  verify: false,
  label: null,
};

function presetEntry(id, base, geometry) {
  return {
    id,
    base,
    offsets: geometry.wheels.map((w) => w.sideOffset),
    start_angles: geometry.wheels.map((w) => w.startAngle),
    warnings: validatePreset(geometry, id).warnings.length,
    geometry,
  };
}

// Turn options into a plan: every preset with its full geometry, and the
// list of batches (one preset, one policy pair, one starting order each).
export function buildPlan(input, geometryFile = loadGeometryFile().file) {
  const o = { ...DEFAULT_OPTIONS, ...input };
  for (const pair of o.pairs) for (const p of pair) if (!POLICY_NAMES.includes(p)) throw new Error('unknown policy "' + p + '"');
  for (const order of o.orders) if (!STARTING_ORDERS.includes(order)) throw new Error('unknown starting order "' + order + '"');
  const { name: baseName, preset: basePreset } = getPreset(geometryFile, o.preset);
  const presets = [];
  const batches = [];
  let nextGame = 1;
  const addBatch = (kind, preset, policies, order, games) => {
    batches.push({ index: batches.length, kind, preset, policies, order, games, firstGame: nextGame });
    nextGame += games;
  };

  // Null experiment first: both sides equal, same policy on both sides.
  if (o.nullGames > 0) {
    const seen = new Set();
    for (const name of Object.keys(geometryFile.presets)) {
      const base = geometryFile.presets[name];
      const id = name + '@mirror';
      const mirrored = withValues(base, mirrorOffsets(base), null);
      // Presets that differ in their side offsets only have the same equal
      // sides geometry: play it once.
      const { _comment, status, sideOffsetSource, ...physical } = mirrored;
      const key = JSON.stringify(physical);
      if (seen.has(key)) continue;
      seen.add(key);
      presets.push(presetEntry(id, name, mirrored));
      addBatch('null', id, ['sequential', 'sequential'], STARTING_ORDERS[0], o.nullGames);
    }
  }

  const fixed = withValues(basePreset, o.offsets === 'mirror' ? mirrorOffsets(basePreset) : o.offsets, o.startAngles);
  let sweep = null;
  if (o.grid || o.combos) {
    if (o.grid && o.combos) throw new Error('give a grid or a list of combinations, not both');
    if (o.combos && o.sweep === 'start') throw new Error('a list of combinations holds side offsets only');
    const axes = o.grid ? gridAxes(basePreset, o.grid) : null;
    const combos = o.grid ? gridCombos(axes, o.sample, o.seed) : uniqueCombos(basePreset, o.combos);
    sweep = { parameter: o.sweep, step: o.grid || null, axes, grid_size: axes ? gridSize(axes) : null, presets: combos.length, list: !o.grid };
    combos.forEach((combo) => {
      const geometry = o.sweep === 'start' ? withValues(fixed, null, combo) : withValues(fixed, combo, null);
      const id = baseName + (o.sweep === 'start' ? '@s=' : '@o=') + combo.join(',');
      presets.push(presetEntry(id, baseName, geometry));
    });
    for (const order of o.orders) for (const pair of o.pairs) for (const p of presets.filter((x) => x.id.includes('@o=') || x.id.includes('@s='))) addBatch('sweep', p.id, pair, order, o.games);
  } else {
    const changed = o.offsets || o.startAngles;
    const id = changed ? baseName + '@o=' + fixed.wheels.map((w) => w.sideOffset).join(',') + (o.startAngles ? ';s=' + o.startAngles.join(',') : '') : baseName;
    presets.push(presetEntry(id, baseName, fixed));
    for (const order of o.orders) for (const pair of o.pairs) addBatch('main', id, pair, order, o.games);
  }

  const plan = {
    runId: null,
    seed: o.seed,
    turnCap: o.turnCap,
    sampleRate: o.sampleRate,
    closeWithin: o.closeWithin,
    params: { ...DEFAULT_PARAMS, ...o.params },
    logFirst: o.logFirst,
    logForced: o.logForced,
    verify: o.verify,
    rules: { mode: 'two_player', variant: 'standard', threeInARowLimit: false, classicPenalty: false, firstMover: 'players alternate, player 1 starts the even game numbers of a batch' },
    sweep,
    presets,
    batches,
    totalGames: nextGame - 1,
  };
  const hash = createHash('sha1').update(JSON.stringify({ o, presets: presets.map((p) => p.id) })).digest('hex').slice(0, 8);
  const day = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  plan.runId = day + '-' + (o.label ? o.label.replace(/[^A-Za-z0-9_]+/g, '_') + '-' : '') + hash;
  return plan;
}

function gitInfo() {
  try {
    const run = (...args) => execFileSync('git', ['-C', LAB_DIR, ...args], { encoding: 'utf8' }).trim();
    return { commit: run('rev-parse', 'HEAD'), branch: run('rev-parse', '--abbrev-ref', 'HEAD'), dirty: run('status', '--porcelain').length > 0 };
  } catch {
    return { commit: null, branch: null, dirty: null };
  }
}

// Run all tasks; results come back in task order through onResult.
function runTasks(plan, tasks, workerCount, onResult) {
  if (workerCount === 0) {
    const cache = new Map();
    for (const task of tasks) onResult(runTask(plan, task, cache));
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const waiting = new Map();
    let nextToSend = 0;
    let nextToEmit = 0;
    let alive = workerCount;
    const workers = [];
    const feed = (worker) => {
      // Do not run far ahead of the slowest task, to bound the memory in use.
      if (nextToSend < tasks.length && nextToSend - nextToEmit < workerCount * 8) worker.postMessage(tasks[nextToSend++]);
      else worker.idle = true;
    };
    for (let i = 0; i < workerCount; i++) {
      const worker = new Worker(new URL('./worker.js', import.meta.url), { workerData: plan });
      workers.push(worker);
      worker.on('message', (result) => {
        waiting.set(result.id, result);
        while (waiting.has(nextToEmit)) {
          onResult(waiting.get(nextToEmit));
          waiting.delete(nextToEmit);
          nextToEmit += 1;
        }
        if (nextToEmit === tasks.length) {
          for (const w of workers) w.terminate();
          resolve();
          return;
        }
        feed(worker);
        for (const w of workers) {
          if (w.idle) {
            w.idle = false;
            feed(w);
          }
        }
      });
      worker.on('error', reject);
      worker.on('exit', () => {
        alive -= 1;
        if (alive === 0 && nextToEmit < tasks.length) reject(new Error('the workers stopped early'));
      });
      feed(worker);
    }
    if (tasks.length === 0) {
      for (const w of workers) w.terminate();
      resolve();
    }
  });
}

// One row per sweep preset, from the batch summaries.
function sweepRows(plan, batchSummaries) {
  return batchSummaries
    .filter((b) => b.kind === 'sweep')
    .map((b) => {
      const preset = plan.presets.find((p) => p.id === b.preset);
      const s = b.summary.all;
      return {
        batch: b.index,
        preset: b.preset,
        p1: b.policies[0],
        p2: b.policies[1],
        order: b.order,
        values: plan.sweep.parameter === 'start' ? preset.start_angles : preset.offsets,
        offsets: preset.offsets,
        start_angles: preset.start_angles,
        warnings: preset.warnings,
        games: s.games,
        decided: s.decided,
        stalled: s.stalled.p,
        side_share: s.side_share.p,
        side_share_lo: s.side_share.lo,
        side_share_hi: s.side_share.hi,
        first_mover: s.first_mover_win.p,
        interference: s.interference_rate,
        hops_per_turn: s.hops_per_turn,
        garble_opportunity: s.garble_opportunity.p,
        zugzwang: s.zugzwang.p,
        forced_wrong_order: s.games ? s.reasons.forced_wrong_order / s.games : null,
        own_wrong_order: s.games ? s.reasons.own_wrong_order / s.games : null,
        mean_turns: s.mean_turns,
        // Twin games: share of the full tray games whose loser was one chip short.
        one_short: s.reasons.finished ? s.margins[1] / s.reasons.finished : null,
      };
    });
}

// Sweep analysis for each policy pair and starting order of the run.
function sweepAnalysis(plan, rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = r.p1 + ' vs ' + r.p2 + ', order ' + r.order;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups.entries()].map(([key, list]) => {
    const usable = list.filter((r) => r.side_share !== null);
    const balanced = usable
      .slice()
      .sort((a, b) => Math.abs(a.side_share - 0.5) - Math.abs(b.side_share - 0.5) || a.batch - b.batch)
      .slice(0, 3);
    return {
      group: key,
      presets: list.length,
      games_per_preset: list.length ? list[0].games : 0,
      side_share_quantiles: quantiles(list.map((r) => r.side_share)),
      interference_quantiles: quantiles(list.map((r) => r.interference)),
      stalled_quantiles: quantiles(list.map((r) => r.stalled)),
      share_within_5_points: usable.length ? usable.filter((r) => Math.abs(r.side_share - 0.5) <= 0.05).length / usable.length : null,
      most_balanced: balanced,
      // A list of combinations has too few presets per value for a breakdown.
      wheels: plan.sweep.list ? [] : plan.presets[0].geometry.wheels.map((w, i) => wheelBreakdown(list, i)),
    };
  });
}

// Play the plan and write tools/lab/data/<runid>/. Returns the summary.
export async function executeRun(plan, { workers = null, dataDir = DEFAULT_DATA_DIR, argv = [], write = true, onProgress = null } = {}) {
  const workerCount = workers === null ? availableParallelism() : workers;
  const dir = join(dataDir, plan.runId);
  let games = null;
  let positions = null;
  let logs = null;
  if (write) {
    mkdirSync(dir, { recursive: true });
    games = new JsonlGzWriter(dir, 'games');
    positions = new JsonlGzWriter(dir, 'positions');
    logs = new JsonlGzWriter(dir, 'logs');
  }
  const tasks = [];
  for (const batch of plan.batches) {
    for (let from = 0; from < batch.games; from += TASK_GAMES) tasks.push({ id: tasks.length, batch: batch.index, from, to: Math.min(batch.games, from + TASK_GAMES) });
  }
  const aggregates = plan.batches.map(() => newAggregate());
  let mismatches = 0;
  let done = 0;
  const code = gitInfo();
  const started = Date.now();
  await runTasks(plan, tasks, workerCount, (result) => {
    for (const row of result.rows) {
      addRow(aggregates[row.batch], row);
      if (write) games.add(JSON.stringify(row));
    }
    if (write) {
      for (const p of result.positions) positions.add(JSON.stringify(p));
      for (const log of result.logs) logs.add(log);
    }
    mismatches += result.mismatches;
    done += result.rows.length;
    if (onProgress) onProgress(done, plan.totalGames);
  });
  const seconds = (Date.now() - started) / 1000;

  const batchSummaries = plan.batches.map((b) => ({ ...b, summary: summarise(aggregates[b.index], plan.closeWithin) }));
  const nullExperiment = batchSummaries
    .filter((b) => b.kind === 'null')
    .map((b) => {
      const s = b.summary.all;
      return { batch: b.index, preset: b.preset, policies: b.policies, games: s.games, stalled: s.games - s.decided, ...nullCheck(aggregates[b.index].all.p1_wins, s.decided), first_mover_win: s.first_mover_win };
    });
  const rows = plan.sweep ? sweepRows(plan, batchSummaries) : [];
  const summary = {
    run: plan.runId,
    games: plan.totalGames,
    seconds,
    games_per_second: plan.totalGames / seconds,
    workers: workerCount,
    engine_check: plan.verify ? { games_checked: plan.totalGames, mismatches } : null,
    null_experiment: nullExperiment,
    batches: batchSummaries,
    sweep: plan.sweep ? { ...plan.sweep, rows, analysis: sweepAnalysis(plan, rows) } : null,
  };
  if (write) {
    const files = { games: games.close(), positions: positions.close(), logs: logs.close() };
    const manifest = {
      run: plan.runId,
      created: new Date().toISOString(),
      code,
      node: process.version,
      argv,
      seed: plan.seed,
      game_seed: 'mixSeed(seed, game_in_batch), see tools/lab/play.js',
      workers: workerCount,
      seconds,
      games_per_second: summary.games_per_second,
      files,
      plan,
    };
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
    writeFileSync(join(dir, 'summary.json'), JSON.stringify(summary, null, 1) + '\n');
    writeFileSync(join(dir, 'summary.md'), summaryMarkdown(plan, summary));
    if (plan.sweep) writeFileSync(join(dir, 'sweep.csv'), sweepCsv(summary.sweep.rows));
    summary.dir = dir;
  }
  return summary;
}
