#!/usr/bin/env node
// Command line of the lab. See tools/lab/README.md.
//   npm run lab -- [options]            play batches or a sweep
//   npm run lab -- replay <run> <game>  write one game as an engine log
//   npm run lab -- sqlite <run...>      build tools/lab/out/lab.sqlite

import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { STARTING_ORDERS } from '../../src/engine/setup.js';
import { parseList } from './grid.js';
import { parseCombos } from './combos.js';
import { buildPlan, executeRun, DEFAULT_OPTIONS, DEFAULT_DATA_DIR, LAB_DIR } from './run.js';
import { nullMarkdown } from './report.js';
import { gameConfig, simFor } from './task.js';
import { playGame } from './play.js';
import { engineLog, simResult, engineDifferences } from './enginelog.js';

const HELP = `Downfall lab. Options (defaults in brackets):
  --preset NAME          preset of config/geometry.json [the file's default]
  --offsets A,B,C,D,E    side offsets of the five wheels, or "mirror" (both sides equal)
  --start-angles A,..,E  start angles of the five wheels
  --pairs P1:P2,...      policy pairs, player 1 first [sequential:sequential]
                         policies: random, sequential, pipeline, hunter
  --order N|all          starting order 1, 2, 3 or all [1]
                         1 is 1-2-3-4-5, 2 is 5-4-3-2-1, 3 is 5-5-3-3-1/4-4-2-2-1
  --games N              games per batch [${DEFAULT_OPTIONS.games}]
  --seed N               seed of the run [${DEFAULT_OPTIONS.seed}]
  --grid DEG             sweep a grid with this step, each wheel from 0 to below its slot pitch
  --sample N             only N random combinations of the grid (drawn with the seed)
  --sweep offsets|start  what the grid changes [offsets]
  --combos FILE          sweep the side offset combinations listed in FILE (one "A,B,C,D,E" per line)
  --turn-cap N           a game with more turns counts as stalled [${DEFAULT_OPTIONS.turnCap}]
  --epsilon X            share of random safe turns of a policy [0.1]
  --lookahead 1|2        own turns searched by pipeline and hunter [2]
  --sample-rate X        share of positions examined for garble and zugzwang [${DEFAULT_OPTIONS.sampleRate}]
  --close N              dead heat: loser within N chips [${DEFAULT_OPTIONS.closeWithin}]
  --null-games N         games per null batch, 0 skips the null experiment [${DEFAULT_OPTIONS.nullGames}]
  --workers N            worker threads, 0 runs in the main thread [all CPUs]
  --log-first N          keep the engine log of the first N games [${DEFAULT_OPTIONS.logFirst}]
  --no-forced-logs       do not keep the engine log of every forced wrong order game
  --verify               replay every game on the real engine and count differences
  --label TEXT           part of the run id
  --data-dir DIR         where run folders go [tools/lab/data]
  --no-write             print only, write no run folder`;

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) out._.push(a);
    else if (['--verify', '--no-write', '--help', '--no-forced-logs'].includes(a)) out[a.slice(2)] = true;
    else out[a.slice(2)] = argv[++i];
  }
  return out;
}

function optionsFrom(args) {
  const o = {};
  const whole = (key, name) => {
    if (args[key] !== undefined) {
      o[name] = Number(args[key]);
      if (!Number.isFinite(o[name])) throw new Error('--' + key + ' needs a number');
    }
  };
  if (args.preset) o.preset = args.preset;
  if (args.offsets) o.offsets = args.offsets === 'mirror' ? 'mirror' : parseList(args.offsets, 5);
  if (args['start-angles']) o.startAngles = parseList(args['start-angles'], 5);
  if (args.pairs) o.pairs = args.pairs.split(',').map((p) => p.split(':'));
  if (args.order) {
    o.orders = args.order === 'all' ? STARTING_ORDERS.slice() : args.order.split(',').map((x) => STARTING_ORDERS[Number(x) - 1] || x);
  }
  whole('games', 'games');
  whole('seed', 'seed');
  whole('grid', 'grid');
  whole('sample', 'sample');
  whole('turn-cap', 'turnCap');
  whole('sample-rate', 'sampleRate');
  whole('close', 'closeWithin');
  whole('null-games', 'nullGames');
  whole('log-first', 'logFirst');
  if (args['no-forced-logs']) o.logForced = false;
  if (args.combos) o.combos = parseCombos(readFileSync(args.combos, 'utf8'));
  if (args.sweep) o.sweep = args.sweep;
  if (args.label) o.label = args.label;
  if (args.verify) o.verify = true;
  o.params = {};
  if (args.epsilon !== undefined) o.params.epsilon = Number(args.epsilon);
  if (args.lookahead !== undefined) o.params.lookahead = Number(args.lookahead);
  return o;
}

function readJsonl(dir, base) {
  const rows = [];
  for (const name of readdirSync(dir).filter((f) => f.startsWith(base) && f.endsWith('.jsonl.gz')).sort()) {
    for (const line of gunzipSync(readFileSync(join(dir, name))).toString('utf8').split('\n')) if (line) rows.push(JSON.parse(line));
  }
  return rows;
}

// Play one game of a stored run again and print its engine log.
function replayGame(args) {
  const [runId, gameText] = args._.slice(1);
  const number = Number(gameText);
  const dir = join(args['data-dir'] || DEFAULT_DATA_DIR, runId || '');
  const { plan } = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  const batch = plan.batches.find((b) => number >= b.firstGame && number < b.firstGame + b.games);
  if (!batch) throw new Error('run ' + runId + ' has no game ' + gameText + ' (games 1 to ' + plan.totalGames + ')');
  const { preset, B } = simFor(plan, batch, new Map());
  const g = playGame(B, gameConfig(plan, batch, number - batch.firstGame));
  const log = engineLog(B, preset.id, g.row.first, g.moves, simResult(B, g.state));
  const diffs = engineDifferences(B, g.state, log);
  const stored = readJsonl(dir, 'games').find((r) => r.game === number);
  const same = stored && stored.winner === g.row.winner && stored.reason === g.row.reason && stored.turns === g.row.turns && stored.steps === g.row.steps;
  console.error('game ' + number + ' of ' + runId + ': winner ' + g.row.winner + ', ' + g.row.reason + ', ' + g.row.turns + ' turns. ' +
    'Stored row: ' + (stored ? (same ? 'same result' : 'DIFFERENT RESULT') : 'not found') + '. Engine replay: ' + (diffs.length === 0 ? 'agrees' : 'DIFFERS: ' + diffs.join('; ')));
  process.stdout.write(JSON.stringify({ lab: { run: runId, game: number }, ...log }) + '\n');
  if (diffs.length > 0 || (stored && !same)) process.exitCode = 1;
}

function sqlite(args) {
  const dataDir = args['data-dir'] || DEFAULT_DATA_DIR;
  mkdirSync(join(LAB_DIR, 'out'), { recursive: true });
  const target = args.db || join(LAB_DIR, 'out', 'lab.sqlite');
  const runs = args._.slice(1).map((r) => join(dataDir, r));
  const r = spawnSync('python3', [join(LAB_DIR, 'to_sqlite.py'), target, ...runs], { stdio: 'inherit' });
  process.exitCode = r.status === null ? 1 : r.status;
}

async function main() {
  const argv = process.argv.slice(2);
  const args = parseArgs(argv);
  if (args.help) return console.log(HELP);
  if (args._[0] === 'replay') return replayGame(args);
  if (args._[0] === 'sqlite') return sqlite(args);
  const plan = buildPlan(optionsFrom(args));
  const workers = args.workers !== undefined ? Number(args.workers) : null;
  console.error('run ' + plan.runId + ': ' + plan.batches.length + ' batches, ' + plan.totalGames + ' games');
  let last = 0;
  const summary = await executeRun(plan, {
    workers,
    argv,
    dataDir: args['data-dir'] || DEFAULT_DATA_DIR,
    write: !args['no-write'],
    onProgress: (done, total) => {
      if (Date.now() - last > 15000) {
        last = Date.now();
        console.error('  ' + done + ' of ' + total + ' games');
      }
    },
  });
  const { summaryMarkdown } = await import('./report.js');
  // The null experiment is the first thing printed (summaryMarkdown starts with it).
  console.log(summaryMarkdown(plan, summary));
  if (summary.dir) console.log('Run folder: ' + summary.dir);
  if (summary.null_experiment.some((n) => !n.pass)) {
    console.error('NULL EXPERIMENT FAILED:\n' + nullMarkdown(summary.null_experiment));
    process.exitCode = 2;
  }
  if (summary.engine_check && summary.engine_check.mismatches > 0) process.exitCode = 3;
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
