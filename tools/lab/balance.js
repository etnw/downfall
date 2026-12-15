#!/usr/bin/env node
// Balance search helper: makes lists of side offset combinations and merges
// the sweep.csv files of several runs into one row per combination.
//   node tools/lab/balance.js gen <kind> [options] > combos.txt
//   node tools/lab/balance.js merge <out.csv> <run folder> [...]
//   node tools/lab/balance.js select <merged.csv> [options] > combos.txt
// See tools/lab/results/balance/REPORT.md for how it was used.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadGeometryFile } from '../../src/engine/load-node.js';
import { getPreset } from '../../src/engine/geometry.js';
import { wilson } from './stats.js';
import { comboKey, parseCombos, formatCombos, uniqueCombos, randomCombos, partialMirrors, nearMirrors, starNeighbours, randomNeighbours, alignmentShifts, wheelSweep } from './combos.js';

export const PAIRS = { ss: 'sequential:sequential', pp: 'pipeline:pipeline', ps: 'pipeline:sequential', sp: 'sequential:pipeline', hh: 'hunter:hunter' };

// Minimal CSV reader for sweep.csv (quoted fields hold the preset id).
export function parseCsv(text) {
  const lines = text.split('\n').filter((l) => l !== '');
  const split = (line) => {
    const out = [];
    let cur = '';
    let quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) {
        out.push(cur);
        cur = '';
      } else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const header = split(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = split(line);
    const row = {};
    header.forEach((h, i) => {
      row[h] = cells[i];
    });
    return row;
  });
}

function emptyCell() {
  return { games: 0, decided: 0, p1: 0, first: 0, turns: 0, interf: 0, forced: 0, garble: 0, stalled: 0, finished: 0, oneShort: 0 };
}

// Add one sweep.csv row to the counts of its combination and policy pair.
// The CSV holds shares; counts are recovered by rounding.
export function addSweepRow(table, row) {
  const key = [row.o1, row.o2, row.o3, row.o4, row.o5].map(Number).join(',');
  if (!table.has(key)) table.set(key, { offsets: key.split(',').map(Number), pairs: {} });
  const entry = table.get(key);
  const pair = row.p1 + ':' + row.p2;
  if (!entry.pairs[pair]) entry.pairs[pair] = emptyCell();
  const c = entry.pairs[pair];
  const games = Number(row.games);
  const decided = Number(row.decided);
  const turns = games * Number(row.mean_turns);
  c.games += games;
  c.decided += decided;
  c.p1 += Math.round(Number(row.side_share) * decided);
  c.first += Math.round(Number(row.first_mover) * decided);
  c.turns += turns;
  c.interf += Number(row.interference) * turns;
  c.forced += Math.round(Number(row.forced_wrong_order) * games);
  c.garble += Number(row.garble_opportunity || 0) * turns;
  c.stalled += Math.round(Number(row.stalled) * games);
  const finished = games - Math.round(Number(row.forced_wrong_order) * games) - Math.round(Number(row.own_wrong_order) * games) - Math.round(Number(row.stalled) * games);
  c.finished += finished;
  if (row.one_short !== undefined && row.one_short !== '') c.oneShort += Number(row.one_short) * finished;
  return table;
}

const share = (a, b) => (b > 0 ? a / b : null);

// One flat record per combination. Side shares are player 1's share of the
// decided games; `mix` pools both seatings of pipeline against sequential, so
// it is 50 percent when a policy wins equally often on either side.
export function summariseCombo(entry) {
  const out = { offsets: entry.offsets };
  const devs = [];
  let interfSum = 0;
  let interfCount = 0;
  for (const [short, pair] of Object.entries(PAIRS)) {
    const c = entry.pairs[pair];
    out['n_' + short] = c ? c.decided : 0;
    out[short] = c ? share(c.p1, c.decided) : null;
    out['fm_' + short] = c ? share(c.first, c.decided) : null;
    out['int_' + short] = c ? share(c.interf, c.turns) : null;
    out['forced_' + short] = c ? share(c.forced, c.games) : null;
    out['garble_' + short] = c ? share(c.garble, c.turns) : null;
    out['turns_' + short] = c ? share(c.turns, c.games) : null;
    out['stalled_' + short] = c ? share(c.stalled, c.games) : null;
    out['short1_' + short] = c ? share(c.oneShort, c.finished) : null;
    if (c && short !== 'hh' && c.turns > 0) {
      interfSum += c.interf / c.turns;
      interfCount += 1;
    }
  }
  const ps = entry.pairs[PAIRS.ps];
  const sp = entry.pairs[PAIRS.sp];
  out.n_mix = ps && sp ? ps.decided + sp.decided : 0;
  out.mix = ps && sp ? share(ps.p1 + sp.p1, ps.decided + sp.decided) : null;
  for (const k of ['ss', 'pp', 'mix', 'hh']) if (out[k] !== null && out[k] !== undefined) devs.push(Math.abs(out[k] - 0.5));
  out.pairs_seen = devs.length;
  out.worst = devs.length ? Math.max(...devs) : null;
  // Richness: plain mean of the interference rates of the pairs played (hunter left out).
  out.interference = interfCount ? interfSum / interfCount : null;
  return out;
}

export function mergeRuns(dirs) {
  const table = new Map();
  for (const dir of dirs) for (const row of parseCsv(readFileSync(join(dir, 'sweep.csv'), 'utf8'))) addSweepRow(table, row);
  return [...table.values()].map(summariseCombo);
}

const COLUMNS = ['o1', 'o2', 'o3', 'o4', 'o5', 'pairs_seen', 'worst', 'interference', 'n_ss', 'ss', 'n_pp', 'pp', 'n_mix', 'mix', 'n_ps', 'ps', 'n_sp', 'sp', 'n_hh', 'hh',
  'fm_ss', 'fm_pp', 'fm_ps', 'fm_sp', 'fm_hh', 'int_ss', 'int_pp', 'int_ps', 'int_sp', 'int_hh', 'forced_ss', 'forced_pp', 'forced_ps', 'forced_sp', 'forced_hh',
  'garble_ss', 'garble_pp', 'garble_ps', 'garble_sp', 'garble_hh', 'turns_ss', 'turns_pp', 'turns_ps', 'turns_sp', 'turns_hh', 'short1_ss', 'short1_pp',
  'stalled_ss', 'stalled_pp', 'stalled_ps', 'stalled_sp', 'stalled_hh'];

export function mergedCsv(records) {
  const lines = [COLUMNS.join(',')];
  for (const r of records) {
    const flat = { ...r };
    r.offsets.forEach((v, i) => {
      flat['o' + (i + 1)] = v;
    });
    lines.push(COLUMNS.map((c) => (flat[c] === null || flat[c] === undefined ? '' : typeof flat[c] === 'number' && !Number.isInteger(flat[c]) ? flat[c].toFixed(4) : flat[c])).join(','));
  }
  return lines.join('\n') + '\n';
}

export function readMerged(path) {
  return parseCsv(readFileSync(path, 'utf8')).map((row) => {
    const r = {};
    for (const [k, v] of Object.entries(row)) r[k] = v === '' ? null : Number(v);
    r.offsets = [r.o1, r.o2, r.o3, r.o4, r.o5];
    return r;
  });
}

// Records that no other record beats on both counts (lower `worst`, higher
// `interference`), sorted by `worst`.
export function paretoFront(records, cost = 'worst', gain = 'interference') {
  const usable = records.filter((r) => r[cost] !== null && r[gain] !== null);
  const sorted = usable.slice().sort((a, b) => a[cost] - b[cost] || b[gain] - a[gain]);
  const front = [];
  let best = -Infinity;
  for (const r of sorted) {
    if (r[gain] > best) {
      front.push(r);
      best = r[gain];
    }
  }
  return front;
}

// Keep the records whose every listed side share is within `within` of one
// half; rank by `worst`, or by interference with rich = true; cut at `top`.
export function selectRecords(records, { within = 0.1, keys = ['ss'], top = Infinity, rich = false, minGames = 1 } = {}) {
  const ok = records.filter((r) => keys.every((k) => r[k] !== null && r[k] !== undefined && r['n_' + k] >= minGames && Math.abs(r[k] - 0.5) <= within));
  const dev = (r) => Math.max(...keys.map((k) => Math.abs(r[k] - 0.5)));
  ok.sort((a, b) => (rich ? b.interference - a.interference : dev(a) - dev(b)));
  return ok.slice(0, top);
}

// A share as text with its 95 percent Wilson interval.
export function shareText(p, n) {
  if (p === null || p === undefined || !n) return 'n/a';
  const w = wilson(Math.round(p * n), n);
  return (100 * w.p).toFixed(1) + '% [' + (100 * w.lo).toFixed(1) + ', ' + (100 * w.hi).toFixed(1) + ']';
}

function options(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
    else out._.push(argv[i]);
  }
  return out;
}

function generate(args) {
  const { preset } = getPreset(loadGeometryFile().file, args.preset || 'diagram_3');
  const kind = args._[1];
  const seed = Number(args.seed || 1);
  const count = Number(args.count || 100);
  const from = args.from ? parseCombos(readFileSync(args.from, 'utf8')) : args.combo ? parseCombos(args.combo) : [];
  const each = (f) => uniqueCombos(preset, from.flatMap(f));
  if (kind === 'random') return randomCombos(preset, count, seed, Number(args.step || 1));
  if (kind === 'partial') return partialMirrors(preset, count, seed, (args.shifts || '0').split(',').map(Number));
  if (kind === 'near') return nearMirrors(preset, count, Number(args.reach || 12), seed);
  if (kind === 'star') return each((c) => starNeighbours(preset, c, (args.deltas || '2,4').split(',').map(Number)));
  if (kind === 'around') return each((c, i) => randomNeighbours(preset, c, count, Number(args.reach || 6), Number(args.step || 2), seed + i));
  if (kind === 'shifts') return each((c) => alignmentShifts(preset, c));
  if (kind === 'wheel') return each((c) => wheelSweep(preset, c, Number(args.wheel) - 1, Number(args.step || 2)));
  throw new Error('unknown kind "' + kind + '": random, partial, near, star, around, shifts, wheel');
}

function main() {
  const args = options(process.argv.slice(2));
  const command = args._[0];
  if (command === 'gen') process.stdout.write(formatCombos(generate(args)));
  else if (command === 'merge') {
    const records = mergeRuns(args._.slice(2));
    writeFileSync(args._[1], mergedCsv(records));
    console.error(records.length + ' combinations written to ' + args._[1]);
  } else if (command === 'select') {
    const picked = selectRecords(readMerged(args._[1]), {
      within: Number(args.within || 0.1),
      keys: (args.keys || 'ss').split(','),
      top: args.top ? Number(args.top) : Infinity,
      rich: args.rich === '1',
      minGames: Number(args['min-games'] || 1),
    });
    process.stdout.write(formatCombos(picked.map((r) => r.offsets)));
    console.error(picked.length + ' combinations selected');
  } else {
    console.error('usage: balance.js gen <random|partial|near|star|around|shifts|wheel> [--count N --seed N --step N --reach N --deltas A,B --wheel N --from FILE --combo A,B,C,D,E]\n       balance.js merge <out.csv> <run folder> [...]\n       balance.js select <merged.csv> [--keys ss,pp,mix --within 0.1 --top N --rich 1 --min-games N]');
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
export { comboKey };
