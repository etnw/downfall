// Statistics of the lab: pure functions over game rows.

// Wilson score interval for a share, 95 percent by default.
export function wilson(successes, n, z = 1.96) {
  if (n === 0) return { p: null, lo: null, hi: null, n: 0 };
  const p = successes / n;
  const z2 = z * z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return { p, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half), n };
}

function newCell() {
  return {
    games: 0,
    p1_wins: 0,
    p2_wins: 0,
    stalled: 0,
    first_wins: 0,
    reasons: { finished: 0, own_wrong_order: 0, forced_wrong_order: 0, stalled: 0 },
    turns: 0,
    steps: 0,
    turn_counts: {},
    players: [1, 2].map(() => ({ wins_finished: 0, wins_forced: 0, wins_own_error: 0, turns: 0, steps: 0, hops: 0, chips: 0, multi: 0, productive: 0, interf: 0, opp_hops: 0 })),
    samples: 0,
    garble_positions: 0,
    zugzwang_positions: 0,
    margins: new Array(11).fill(0),
  };
}

export function newAggregate() {
  return { all: newCell(), first1: newCell(), first2: newCell() };
}

function addToCell(c, row) {
  c.games += 1;
  if (row.winner === 1) c.p1_wins += 1;
  if (row.winner === 2) c.p2_wins += 1;
  if (row.winner === 0) c.stalled += 1;
  if (row.winner !== 0 && row.winner === row.first) c.first_wins += 1;
  c.reasons[row.reason] += 1;
  c.turns += row.turns;
  c.steps += row.steps;
  c.turn_counts[row.turns] = (c.turn_counts[row.turns] || 0) + 1;
  for (let s = 1; s <= 2; s++) {
    const p = c.players[s - 1];
    const k = 'p' + s + '_';
    if (row.winner === s) {
      if (row.reason === 'finished') p.wins_finished += 1;
      if (row.reason === 'forced_wrong_order') p.wins_forced += 1;
      if (row.reason === 'own_wrong_order') p.wins_own_error += 1;
    }
    for (const f of ['turns', 'steps', 'hops', 'chips', 'multi', 'productive', 'interf', 'opp_hops']) p[f] += row[k + f];
  }
  c.samples += row.samples;
  c.garble_positions += row.garble_positions;
  c.zugzwang_positions += row.zugzwang_positions;
  if (row.margin !== null && row.margin !== undefined) c.margins[row.margin] += 1;
}

export function addRow(agg, row) {
  addToCell(agg.all, row);
  addToCell(row.first === 1 ? agg.first1 : agg.first2, row);
}

function median(counts) {
  const keys = Object.keys(counts).map(Number).sort((a, b) => a - b);
  const total = keys.reduce((n, k) => n + counts[k], 0);
  let seen = 0;
  for (const k of keys) {
    seen += counts[k];
    if (seen * 2 >= total) return k;
  }
  return null;
}

const div = (a, b) => (b === 0 ? null : a / b);

// Numbers of one cell. Win shares count all games (stalled games are in the
// denominator); "side_share" is player 1's share of the decided games.
export function summariseCell(c, closeWithin = 2) {
  const decided = c.p1_wins + c.p2_wins;
  const finished = c.reasons.finished;
  let close = 0;
  for (let m = 0; m <= closeWithin; m++) close += c.margins[m];
  return {
    games: c.games,
    decided,
    p1_win: wilson(c.p1_wins, c.games),
    p2_win: wilson(c.p2_wins, c.games),
    stalled: wilson(c.stalled, c.games),
    side_share: wilson(c.p1_wins, decided),
    first_mover_win: wilson(c.first_wins, decided),
    reasons: { ...c.reasons },
    mean_turns: div(c.turns, c.games),
    median_turns: median(c.turn_counts),
    mean_key_steps: div(c.steps, c.games),
    players: c.players.map((p) => ({
      wins_finished: p.wins_finished,
      wins_forced: p.wins_forced,
      wins_own_error: p.wins_own_error,
      turns_per_game: div(p.turns, c.games),
      key_steps_per_turn: div(p.steps, p.turns),
      hops_per_turn: div(p.hops, p.turns),
      chips_per_turn: div(p.chips, p.turns),
      multi_chip_turn_share: div(p.multi, p.turns),
      productive_turn_share: div(p.productive, p.turns),
      interference_rate: div(p.interf, p.turns),
      opponent_hops_per_turn: div(p.opp_hops, p.turns),
    })),
    interference_rate: div(c.players[0].interf + c.players[1].interf, c.players[0].turns + c.players[1].turns),
    hops_per_turn: div(c.players[0].hops + c.players[1].hops, c.players[0].turns + c.players[1].turns),
    sampled_positions: c.samples,
    garble_opportunity: wilson(c.garble_positions, c.samples),
    zugzwang: wilson(c.zugzwang_positions, c.samples),
    close_within: closeWithin,
    close_finish: wilson(close, finished),
    margins: c.margins.slice(),
  };
}

export function summarise(agg, closeWithin = 2) {
  return {
    all: summariseCell(agg.all, closeWithin),
    p1_first: summariseCell(agg.first1, closeWithin),
    p2_first: summariseCell(agg.first2, closeWithin),
  };
}

// Null check: is player 1's share of the decided games compatible with one half?
// 3.3 standard deviations: a fair harness fails about once in 1000 runs.
export function nullCheck(p1Wins, decided, z = 3.3) {
  if (decided === 0) return { pass: false, share: null, tolerance: null, decided };
  const share = p1Wins / decided;
  const tolerance = (z * 0.5) / Math.sqrt(decided);
  return { pass: Math.abs(share - 0.5) <= tolerance, share, tolerance, decided };
}

export function quantiles(values, qs = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
  const v = values.filter((x) => x !== null && !Number.isNaN(x)).sort((a, b) => a - b);
  const out = {};
  for (const q of qs) out[q] = v.length === 0 ? null : v[Math.min(v.length - 1, Math.round(q * (v.length - 1)))];
  return out;
}

// Sweep breakdown by one wheel. rows: one per preset, with
// { values: [per wheel value], games, decided, side_share, first_mover, interference, hops_per_turn }.
// For every value of the wheel: plain mean over the presets that share it.
// eta2 is the share of the variance of the preset side shares that the
// wheel's value alone explains (between group sum of squares over the total);
// f compares that to the spread inside the groups. noise_eta2 is what a wheel
// without any effect gives on average: (levels - 1) / (presets - 1).
export function wheelBreakdown(rows, wheel) {
  const usable = rows.filter((r) => r.side_share !== null);
  const groups = new Map();
  for (const r of usable) {
    const key = r.values[wheel];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const mean = (list, f) => (list.length === 0 ? null : list.reduce((n, r) => n + f(r), 0) / list.length);
  const grand = mean(usable, (r) => r.side_share);
  let between = 0;
  let total = 0;
  for (const r of usable) total += (r.side_share - grand) ** 2;
  const values = [...groups.keys()]
    .sort((a, b) => a - b)
    .map((value) => {
      const list = groups.get(value);
      const share = mean(list, (r) => r.side_share);
      between += list.length * (share - grand) ** 2;
      return {
        value,
        presets: list.length,
        games: list.reduce((n, r) => n + r.games, 0),
        side_bias: share - 0.5,
        first_mover_effect: mean(list, (r) => r.first_mover) - 0.5,
        interference_rate: mean(list, (r) => r.interference),
        hops_per_turn: mean(list, (r) => r.hops_per_turn),
      };
    });
  const levels = values.length;
  const n = usable.length;
  const eta2 = total > 0 ? between / total : null;
  const within = total - between;
  const f = levels > 1 && n > levels && within > 0 ? between / (levels - 1) / (within / (n - levels)) : null;
  const biases = values.map((v) => v.side_bias);
  return {
    wheel: wheel + 1,
    presets: n,
    levels,
    values,
    eta2,
    noise_eta2: n > 1 ? (levels - 1) / (n - 1) : null,
    f,
    spread: levels > 0 ? Math.max(...biases) - Math.min(...biases) : null,
    // No visible effect: the groups differ no more than chance alone would give.
    visible: f !== null && f >= 3,
  };
}
