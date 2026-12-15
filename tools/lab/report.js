// Markdown and CSV output of a lab run.

const pct = (x, digits = 1) => (x === null || x === undefined ? 'n/a' : (100 * x).toFixed(digits) + '%');
const num = (x, digits = 2) => (x === null || x === undefined ? 'n/a' : x.toFixed(digits));
// A share with its 95 percent Wilson interval.
const ci = (w) => (w.p === null ? 'n/a' : pct(w.p) + ' [' + (100 * w.lo).toFixed(1) + ', ' + (100 * w.hi).toFixed(1) + ']');
const signed = (x) => (x === null ? 'n/a' : (x >= 0 ? '+' : '') + (100 * x).toFixed(1));

function table(header, rows) {
  const lines = ['| ' + header.join(' | ') + ' |', '|' + header.map(() => '---').join('|') + '|'];
  for (const r of rows) lines.push('| ' + r.join(' | ') + ' |');
  return lines.join('\n') + '\n';
}

export function batchMarkdown(b) {
  const s = b.summary;
  const a = s.all;
  let out = '### Batch ' + b.index + ': ' + b.policies[0] + ' (player 1) vs ' + b.policies[1] + ' (player 2), preset `' + b.preset + '`, order ' + b.order + ', ' + a.games + ' games\n\n';
  out += table(
    ['who starts', 'games', 'player 1 wins', 'player 2 wins', 'stalled', 'first mover wins (of decided)'],
    [
      ['player 1', s.p1_first.games, ci(s.p1_first.p1_win), ci(s.p1_first.p2_win), ci(s.p1_first.stalled), ci(s.p1_first.first_mover_win)],
      ['player 2', s.p2_first.games, ci(s.p2_first.p1_win), ci(s.p2_first.p2_win), ci(s.p2_first.stalled), ci(s.p2_first.first_mover_win)],
      ['both', a.games, ci(a.p1_win), ci(a.p2_win), ci(a.stalled), ci(a.first_mover_win)],
    ],
  );
  out += '\nPlayer 1 share of the decided games: ' + ci(a.side_share) + ' (' + a.decided + ' decided).\n\n';
  const g = Math.max(1, a.games);
  out += table(
    ['end of game', 'games', 'share', 'won by player 1', 'won by player 2'],
    [
      ['all chips in the tray', a.reasons.finished, pct(a.reasons.finished / g), a.players[0].wins_finished, a.players[1].wins_finished],
      ['mover dropped an own chip out of order', a.reasons.own_wrong_order, pct(a.reasons.own_wrong_order / g), a.players[0].wins_own_error, a.players[1].wins_own_error],
      ['mover dropped an opponent chip out of order', a.reasons.forced_wrong_order, pct(a.reasons.forced_wrong_order / g), a.players[0].wins_forced, a.players[1].wins_forced],
      ['stalled (turn cap)', a.reasons.stalled, pct(a.reasons.stalled / g), '', ''],
    ],
  );
  out += '\n';
  out += table(
    ['player', 'policy', 'turns per game', 'key steps per turn', 'own chip hops per turn', 'own chips moved per turn', 'turns with 2 or more own chips', 'turns that moved an opponent chip'],
    a.players.map((p, i) => ['player ' + (i + 1), b.policies[i], num(p.turns_per_game, 1), num(p.key_steps_per_turn, 1), num(p.hops_per_turn, 3), num(p.chips_per_turn, 3), pct(p.multi_chip_turn_share), pct(p.interference_rate)]),
  );
  out += '\nLength: mean ' + num(a.mean_turns, 1) + ' turns (median ' + a.median_turns + '), mean ' + num(a.mean_key_steps, 0) + ' key steps. ';
  out += 'Interference rate (turns that moved an opponent chip): ' + pct(a.interference_rate) + '.\n';
  out += 'Sampled positions: ' + a.sampled_positions + '. Garble opportunity: ' + ci(a.garble_opportunity) + '. Zugzwang: ' + ci(a.zugzwang) + '.\n';
  out += 'Dead heat: in ' + ci(a.close_finish) + ' of the ' + a.reasons.finished + ' games that ended with a full tray the loser was within ' + a.close_within + ' chips of finishing';
  out += ' (missing chips 1 to 10: ' + a.margins.slice(1).join(', ') + ').\n\n';
  return out;
}

export function nullMarkdown(list) {
  if (list.length === 0) return '';
  let out = '## Null experiment (both sides equal, sequential vs sequential)\n\n';
  out += table(
    ['preset', 'games', 'stalled', 'player 1 share of decided', 'allowed distance from 50%', 'first mover wins', 'verdict'],
    list.map((n) => [
      '`' + n.preset + '`',
      n.games,
      n.stalled,
      pct(n.share),
      n.tolerance === null ? 'n/a' : '+/- ' + (100 * n.tolerance).toFixed(1) + ' points',
      ci(n.first_mover_win),
      n.pass ? 'PASS' : 'FAIL',
    ]),
  );
  return out + '\n';
}

export function wheelMarkdown(w, parameter) {
  let out = '#### Wheel ' + w.wheel + '\n\n';
  out += table(
    [parameter === 'start' ? 'start angle' : 'side offset', 'presets', 'games', 'side bias (points)', 'first mover effect (points)', 'interference rate', 'own chip hops per turn'],
    w.values.map((v) => [v.value, v.presets, v.games, signed(v.side_bias), signed(v.first_mover_effect), pct(v.interference_rate), num(v.hops_per_turn, 3)]),
  );
  out += '\nVariance of the preset side share explained by this wheel alone: ' + pct(w.eta2) + ' (a wheel without effect gives about ' + pct(w.noise_eta2) + ' by chance), F = ' + num(w.f, 1) + ', spread of the means ' + (w.spread === null ? 'n/a' : (100 * w.spread).toFixed(1)) + ' points. ';
  out += w.visible ? 'Visible effect.\n\n' : 'NO VISIBLE EFFECT at this sample size.\n\n';
  return out;
}

export function sweepMarkdown(sweep) {
  const what = sweep.list ? 'list of ' + sweep.presets + ' combinations' : 'grid step ' + sweep.step + ' degrees, ' + sweep.presets + ' of ' + sweep.grid_size + ' combinations';
  let out = '## Sweep of the ' + (sweep.parameter === 'start' ? 'start angles' : 'side offsets') + ' (' + what + ')\n\n';
  out += 'Side share is player 1\'s share of the decided games of a preset. One row per preset is in sweep.csv.\n';
  out += 'Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.\n\n';
  for (const a of sweep.analysis) {
    out += '### ' + a.group + ' (' + a.presets + ' presets, ' + a.games_per_preset + ' games each)\n\n';
    const q = (o) => [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map((k) => pct(o[k]));
    out += table(['quantile over presets', 'min', '10%', '25%', 'median', '75%', '90%', 'max'], [
      ['player 1 share of decided', ...q(a.side_share_quantiles)],
      ['interference rate', ...q(a.interference_quantiles)],
      ['stalled games', ...q(a.stalled_quantiles)],
    ]);
    out += '\nPresets with a side share within 5 points of 50%: ' + pct(a.share_within_5_points) + '.\n\n';
    out += 'Most balanced presets found (the interval says how little that means):\n\n';
    out += table(
      ['preset', 'games', 'player 1 share of decided', 'first mover wins', 'interference', 'stalled'],
      a.most_balanced.map((r) => ['`' + r.preset + '`', r.games, ci({ p: r.side_share, lo: r.side_share_lo, hi: r.side_share_hi }), pct(r.first_mover), pct(r.interference), pct(r.stalled)]),
    );
    if (a.wheels.length > 0) out += '\nBreakdown by wheel: plain means over all presets that share the value. Each cell rests on the number of presets and games shown; with few presets per cell the means are noisy.\n\n';
    for (const w of a.wheels) out += wheelMarkdown(w, sweep.parameter);
  }
  return out;
}

export function summaryMarkdown(plan, summary) {
  let out = '# Lab run ' + summary.run + '\n\n';
  out += summary.games + ' games in ' + summary.seconds.toFixed(1) + ' s (' + summary.games_per_second.toFixed(1) + ' games per second, ' + summary.workers + ' workers). ';
  out += 'Seed ' + plan.seed + ', turn cap ' + plan.turnCap + ', epsilon ' + plan.params.epsilon + ', lookahead ' + plan.params.lookahead + '.\n';
  out += 'These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.\n';
  if (summary.engine_check) out += 'Engine check: ' + summary.engine_check.games_checked + ' games replayed on the real engine, ' + summary.engine_check.mismatches + ' differences.\n';
  out += '\n' + nullMarkdown(summary.null_experiment);
  if (summary.sweep) out += sweepMarkdown(summary.sweep);
  const shown = summary.batches.filter((b) => b.kind !== 'sweep');
  if (shown.length > 0) out += '## Batches\n\n';
  for (const b of shown) out += batchMarkdown(b);
  return out;
}

export function sweepCsv(rows) {
  const columns = ['batch', 'preset', 'p1', 'p2', 'order', 'o1', 'o2', 'o3', 'o4', 'o5', 's1', 's2', 's3', 's4', 's5', 'warnings', 'games', 'decided', 'stalled', 'side_share', 'side_share_lo', 'side_share_hi', 'first_mover', 'interference', 'hops_per_turn', 'garble_opportunity', 'zugzwang', 'forced_wrong_order', 'own_wrong_order', 'mean_turns', 'one_short'];
  const lines = [columns.join(',')];
  for (const r of rows) {
    const flat = { ...r };
    r.offsets.forEach((v, i) => {
      flat['o' + (i + 1)] = v;
    });
    r.start_angles.forEach((v, i) => {
      flat['s' + (i + 1)] = v;
    });
    lines.push(columns.map((c) => (flat[c] === null || flat[c] === undefined ? '' : typeof flat[c] === 'number' && !Number.isInteger(flat[c]) ? flat[c].toFixed(5) : String(flat[c]).includes(',') ? '"' + flat[c] + '"' : flat[c])).join(','));
  }
  return lines.join('\n') + '\n';
}
