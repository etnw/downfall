# Lab data dictionary

Every lab run writes one folder `<runid>/`. The run id is the date (YYYYMMDD), the optional label and a short hash of the options.
All counts of players, wheels and starting orders start at 1 in the data. Angles are in degrees, clockwise from 12 o'clock.

| File | Content |
|---|---|
| `manifest.json` | Everything needed to repeat the run: code version, options, seeds, the full geometry of every preset, the batches. |
| `games.jsonl.gz` | One JSON object per line, one line per game. Split into `games-0001.jsonl.gz`, `games-0002.jsonl.gz`, ... when one file would pass 18 MB. |
| `positions.jsonl.gz` | One line per sampled position (garble opportunity and zugzwang counts). Split the same way. |
| `logs.jsonl.gz` | Full engine logs (the format of `Game.exportLog`), one per line, for the first 200 games of the run (`--log-first`) and for every game that stalled or ended by a forced wrong order (the latter not with `--no-forced-logs`, see `plan.logForced`). Split the same way. |
| `summary.json` | The numbers of `summary.md` in machine-readable form. Can be recomputed from the game rows. |
| `summary.md` | Readable tables. |
| `sweep.csv` | Sweeps only: one row per preset. |

A `.jsonl.gz` file may consist of several gzip members one after the other. `gzip -dc`, Python's `gzip` module and Node's `gunzipSync` read that as one file.

## Regenerating a game

The simulator and the policies are deterministic. A game is fixed by: the preset geometry (`manifest.plan.presets`, found by `preset`), the starting order (`order`), the two policies (`p1`, `p2`) with their parameters (`manifest.plan.params`), who starts (`first`), the game seed (`seed`), the turn cap and the sample rate (`manifest.plan.turnCap`, `manifest.plan.sampleRate`). `npm run lab -- replay <runid> <game>` plays the game again and prints its engine log, for any game of the run, not only the ones in `logs.jsonl.gz`. The code version that wrote the run is in `manifest.code.commit`; use that version to get the same games.

## manifest.json

| Field | Type | Meaning |
|---|---|---|
| `run` | text | Run id. |
| `created` | text | Time the run ended, ISO 8601, UTC. |
| `code.commit`, `code.branch`, `code.dirty` | text, text, boolean | Git commit and branch of the lab code at the start of the run, and whether the worktree had uncommitted changes. |
| `node` | text | Node version. |
| `argv` | list of text | The command line arguments. |
| `seed` | whole number | Seed of the run (`--seed`). |
| `game_seed` | text | How the seed of a game follows from the run seed. |
| `workers` | whole number | Worker threads used (0: main thread). Has no effect on the results. |
| `seconds` | number, s | Wall time spent playing. |
| `games_per_second` | number | Games of the run divided by `seconds`. |
| `files` | object | For games, positions and logs: number of lines and the list of files with their size in bytes. |
| `plan.seed`, `plan.turnCap`, `plan.sampleRate`, `plan.closeWithin`, `plan.logFirst`, `plan.verify` | numbers, boolean | Options of the run: seed, turn cap (turns of both players together), share of positions sampled, N of the dead heat statistic, number of first games whose log is kept, engine check on or off. |
| `plan.params` | object | Policy parameters (see README, "Policies"): `epsilon`, `lookahead`, `beam`, `primedBonus`, `exposedPenalty`, `secondTurnWeight`, `opponentProgressWeight`, `opponentExposedBonus`. The same for both players. |
| `plan.rules` | object | Rules used: standard two player game, optional rules off, how the first mover alternates. |
| `plan.sweep` | object or null | Sweeps: `parameter` (`offsets` or `start`), `step` (degrees), `axes` (values per wheel), `grid_size`, `presets`. For a list of combinations (`--combos`): `list` true, `step`, `axes` and `grid_size` null. |
| `plan.presets[]` | list | `id`, `base` (name in config/geometry.json), `offsets` (five side offsets), `start_angles` (five), `warnings` (number of geometry warnings of the engine's validator), `geometry` (the complete preset object as used). |
| `plan.batches[]` | list | `index`, `kind` (`null`, `main` or `sweep`), `preset` (id), `policies` (player 1, player 2), `order`, `games`, `firstGame` (run wide number of its first game). |
| `plan.totalGames` | whole number | Games in the run. |

## games.jsonl.gz

One line per game. "Own turn" means a turn of that player. A "hop" is one move of one chip from one place to the next (chute to wheel, wheel to wheel, wheel to tray).

| Column | Type | Unit | Meaning and how it is computed |
|---|---|---|---|
| `run` | text | | Run id. |
| `game` | whole number | | Number of the game in the run, from 1. Key for `replay`, `positions` and `logs`. |
| `batch` | whole number | | Index of the batch in `manifest.plan.batches`. |
| `kind` | text | | `null` (null experiment), `main` or `sweep`. |
| `preset` | text | | Preset id, see `manifest.plan.presets`. |
| `game_in_batch` | whole number | | Number of the game in its batch, from 0. |
| `order` | text | | Starting order of the chips, as the engine names it. |
| `p1`, `p2` | text | | Policy of player 1 and of player 2. |
| `o1` to `o5` | number | degrees | Side offset of wheels 1 to 5 in this preset. |
| `s1` to `s5` | number | degrees | Start angle of wheels 1 to 5 in this preset. |
| `seed` | whole number | | Game seed: `mixSeed(run seed, game_in_batch)`. The same game number has the same seed in every batch of a run. |
| `first` | 1 or 2 | | Player who made the first turn. Even `game_in_batch`: player 1. |
| `winner` | 0, 1 or 2 | | Winner. 0: no winner, the game stalled. |
| `reason` | text | | `finished`: the winner brought all ten chips in. `own_wrong_order`: the mover's own chip arrived out of order, the mover lost. `forced_wrong_order`: a chip of the player who was not moving arrived out of order during the mover's turn, the mover won. `stalled`: turn cap reached. |
| `stalled` | 0 or 1 | | 1 when the turn cap was reached. |
| `turns` | whole number | turns | Turns played by both players together. |
| `steps` | whole number | key steps | Key steps made by both players together (one key step is one press, 6 degrees in the shipped presets). |
| `margin` | whole number or null | chips | Dead heat margin: chips the loser still had outside the tray when the winner finished. Null unless `reason` is `finished`. |
| `samples` | whole number | positions | Positions of this game that were sampled (see positions). |
| `garble_positions` | whole number | positions | Sampled positions in which the mover had at least one option that makes an opponent chip arrive out of order. |
| `zugzwang_positions` | whole number | positions | Sampled positions in which every option of the mover makes an own chip arrive out of order. |
| `p1_turns`, `p2_turns` | whole number | turns | Turns of the player. |
| `p1_steps`, `p2_steps` | whole number | key steps | Key steps of the player. |
| `p1_hops`, `p2_hops` | whole number | hops | Hops of the player's own chips during the player's own turns. |
| `p1_chips`, `p2_chips` | whole number | chips | Sum over the player's own turns of the number of different own chips that moved in the turn. |
| `p1_multi`, `p2_multi` | whole number | turns | Own turns in which two or more different own chips moved. |
| `p1_productive`, `p2_productive` | whole number | turns | Own turns in which at least one own chip moved. |
| `p1_interf`, `p2_interf` | whole number | turns | Own turns in which at least one chip of the opponent moved (interference). |
| `p1_opp_hops`, `p2_opp_hops` | whole number | hops | Hops of opponent chips during the player's own turns. |
| `p1_hops_per_turn`, `p2_hops_per_turn` | number | hops per turn | `hops / turns` of the player, rounded to 4 decimals (the throughput measure). |
| `p1_tray`, `p2_tray` | whole number | chips | Chips of the player in the tray at the end. |
| `p1_depth`, `p2_depth` | whole number | hops | Sum of the depths of the player's chips at the end (chute 0, wheel 1 is 1, wheel 2 is 2, wheels 3 and 4 are 3, wheel 5 is 4, tray 5). |
| `p1_tray_turns`, `p2_tray_turns` | list of whole numbers | turn number | Turn number (of the whole game, from 1) in which each chip of the player reached the tray, in order of arrival. The last entry of a winner by `finished` is the finishing turn. |

## positions.jsonl.gz

Before a turn, each position is sampled with probability `sampleRate` (its own seeded generator, so sampling does not change the game). For a sampled position all options of the mover are tried on the real state: every legal wheel, both directions, 1 to 60 key steps (one full turn).

| Column | Type | Meaning |
|---|---|---|
| `run`, `game`, `batch`, `kind`, `preset` | as in games | The game the position belongs to. |
| `turn` | whole number | Turn number about to be played, from 1. |
| `mover` | 1 or 2 | Player to move. |
| `wheels` | list of 5 whole numbers, degrees | Rotation of each wheel since the start, in player 1's view (clockwise positive, 0 to 359). |
| `places` | text, 20 characters | Where each chip is: `c` chute, `1` to `5` wheel, `t` tray. Characters 1 to 5 are player 1's first colour, numbers 1 to 5; 6 to 10 player 1's second colour; 11 to 20 the same for player 2. |
| `tray1`, `tray2` | whole number | Chips of player 1 and 2 in the tray. |
| `blocked` | 0 to 5 | Wheel the mover may not turn because the opponent just turned it, 0 when none (the exception for a last chip in wheel 5 is not shown here). |
| `options` | whole number | Number of options of the mover (legal wheels x 2 directions x 60). |
| `garble_options` | whole number | Options that end the game by an opponent chip arriving out of order. |
| `self_options` | whole number | Options that end the game by an own chip arriving out of order. |
| `win_options` | whole number | Options in which the mover's last chip arrives (in order). |
| `opp_finish_options` | whole number | Options in which the opponent's last chip arrives (in order). |

When a direction ends the game at step k, all longer turns in that direction count as the same outcome.

## logs.jsonl.gz

One engine log per line: the object of `Game.exportLog()` (`format`, `version`, `setup`, `geometryPreset`, `geometry`, `initialChutes`, `actions`, `result`, `notes`) plus `lab: { run, game }`. `replay()` of `src/engine/game.js` accepts it (it ignores the `lab` field). `actions` is the list of `{ player, type, wheel or direction }` in order. The log of a stalled game ends at the turn cap with `result: null`.

## sweep.csv

One row per preset and policy pair of a sweep: `batch`, `preset`, `p1`, `p2`, `order`, `o1` to `o5`, `s1` to `s5`, `warnings`, `games`, `decided` (games with a winner), `stalled` (share of games), `side_share` (player 1's share of the decided games) with `side_share_lo` and `side_share_hi` (95 percent Wilson interval), `first_mover` (share of the decided games won by the first mover), `interference` (share of all turns that moved an opponent chip), `hops_per_turn` (own chip hops per own turn, both players pooled), `garble_opportunity` and `zugzwang` (shares of the sampled positions), `forced_wrong_order` and `own_wrong_order` (shares of games), `mean_turns`, `one_short` (share of the games that ended with a full tray in which the loser was exactly one chip short; near 1 means twin games, as with equal sides; empty in runs made before the column existed).

## summary.json

`run`, `games`, `seconds`, `games_per_second`, `workers`, `engine_check` (`games_checked`, `mismatches`, or null), `null_experiment[]` (`preset`, `games`, `stalled`, `share`, `tolerance`, `pass`, `first_mover_win`), `batches[]` (the batch plus `summary` with the cells `all`, `p1_first`, `p2_first`), `sweep` (`rows` as in sweep.csv, and `analysis[]` per policy pair with quantiles, `most_balanced` and `wheels[]`).

Every share with an interval is an object `{ p, lo, hi, n }`: the share, its 95 percent Wilson interval and the number of cases.

Fields of a cell: `games`, `decided`, `p1_win`, `p2_win`, `stalled` (shares of all games), `side_share` (player 1's share of the decided games), `first_mover_win` (share of the decided games), `reasons` (counts), `mean_turns`, `median_turns`, `mean_key_steps`, `players[]` (`wins_finished`, `wins_forced`, `wins_own_error`, `turns_per_game`, `key_steps_per_turn`, `hops_per_turn`, `chips_per_turn`, `multi_chip_turn_share`, `productive_turn_share`, `interference_rate`, `opponent_hops_per_turn`), `interference_rate`, `hops_per_turn`, `sampled_positions`, `garble_opportunity`, `zugzwang`, `close_within`, `close_finish` (share of the finished games with `margin` at most `close_within`), `margins` (count of finished games by margin 0 to 10).

Fields of `wheels[]` (sweep breakdown by wheel): `wheel`, `presets`, `levels`, `values[]` (`value`, `presets`, `games`, `side_bias` = mean side share minus 0.5, `first_mover_effect` = mean first mover share minus 0.5, `interference_rate`, `hops_per_turn`; plain means over the presets that share the value), `eta2` (between group sum of squares of the preset side shares divided by the total sum of squares), `noise_eta2` (what a wheel without effect gives on average: (levels - 1) / (presets - 1)), `f` (F ratio of the one factor analysis of variance), `spread` (largest minus smallest `side_bias`), `visible` (`f` at least 3).

## SQLite file (`npm run lab -- sqlite <runid...>`)

| Table | Rows | Columns |
|---|---|---|
| `runs` | one per run | `run`, `created`, `code_commit`, `code_dirty`, `node`, `argv`, `seed`, `turn_cap`, `sample_rate`, `epsilon`, `lookahead`, `params` (JSON), `workers`, `seconds`, `games_per_second`, `games` |
| `presets` | one per run and preset | `run`, `preset`, `base`, `o1` to `o5`, `s1` to `s5`, `warnings`, `geometry` (JSON) |
| `batches` | one per run and batch | `run`, `batch`, `kind`, `preset`, `p1`, `p2`, `order`, `games`, `first_game` |
| `games` | one per game | the columns of games.jsonl.gz; the two `tray_turns` lists are JSON text |
| `positions` | one per sampled position | the columns of positions.jsonl.gz; `wheels` is JSON text |

Indexes: `games (preset)`, `games (p1, p2)`, `games (run, game)`, `positions (preset)`, `positions (run, game)`. `order` is an SQL keyword: write it as `"order"`.
