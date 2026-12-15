# Downfall lab

A developer tool that plays many games of Downfall between computer policies and measures them. It answers questions like: is one side of the frame favoured for a given set of side offsets, how much does moving several chips per turn help, how often do the players disturb each other. It is not part of the shipped game.

**The results describe the lab's policies, which are heuristics. They are not optimal play and they are not people.** A side bias measured here means "these policies win more often on that side", nothing more.

## Quick start

```
npm run lab -- --help
npm run lab -- --games 400                                   # sequential vs sequential on diagram_3 (the lab base preset)
npm run lab -- --pairs pipeline:sequential,sequential:pipeline --games 1000
npm run lab -- --offsets 180,60,90,45,36 --order all         # own side offsets, all three starting orders
npm run lab -- --offsets mirror                              # both sides equal (the null geometry)
npm run lab -- --grid 60 --games 300                         # all 144 offset combinations on a 60 degree grid
npm run lab -- --grid 15 --sample 300 --seed 2               # 300 random combinations of the 69120 on the 15 degree grid
npm run lab -- --grid 60 --sweep start                       # the same for start angles
npm run lab -- --combos list.txt --games 100                 # the side offset combinations listed in a file
npm run lab -- replay <runid> <game number>                  # one game as an engine log on stdout
npm run lab -- sqlite <runid> [<runid> ...]                  # tools/lab/out/lab.sqlite
```

Every run prints the null experiment first, then a markdown summary, and writes a run folder `tools/lab/data/<runid>/` (see "Data"). The same seed gives the same output for any number of workers.

## How it plays

The lab does not drive `Game` objects directly: a game is about 1000 to 2000 key steps and a policy tries several thousand turns before each move, which is too slow on the engine (it clones the whole state for the history on every key). `sim.js` is a second implementation of the same physics and rules on one flat array with lookup tables. The tables are filled by the engine's own geometry functions, so the two cannot drift apart silently:

- `test/lab-sim.test.js` writes lab games as engine logs, replays them with the engine's `replay()` (select, turn, end) and compares all wheels, chutes, slots, trays and the result, for every preset and all three starting orders.
- `--verify` does that for every game of a run and counts the differences.

Rules: standard two player game, ten chips each, optional rules off (no three in a row limit, no classic penalty). A player may not turn the wheel the opponent just turned (with the exception for a last chip in wheel 5). The first mover alternates: player 1 starts the even game numbers of a batch. A turn is one wheel, one direction, 1 to 60 key steps (one full turn of the wheel); turning back and forth inside a turn is not modelled. Every game has a turn cap (`--turn-cap`, default 400 turns of both players together); a game that reaches it is reported as "stalled", never dropped.

## Policies

A policy picks a wheel, a direction and a number of key steps. All use a seeded generator. Each policy except `random` plays a random safe turn (one that does not lose at once) with probability `--epsilon` (default 0.1). Without that, a policy pair would play the same two games over and over; it also stands for the noise of real play. Remaining ties are broken by the fewest key steps, then by the seeded generator.

- **random**: a random legal wheel, a random direction, 1 to 60 key steps. Avoids nothing.
- **sequential** (the "child"): takes its most advanced chip that is not in the tray (ties: lower number) and plays the shortest turn that makes that chip hop to the next place. If no single turn does, it plays the shortest turn that brings a free slot of a wheel below to the contact point, so that the chip can drop on a later turn. If the chip cannot be helped (for example its wheel is blocked, or the hop would put a chip into the tray out of order), it tries the next chip. It never plans a second chip. It never plays a turn that drops an own chip into the tray out of order. It knows its own side only.
- **pipeline** (the "parent"): tries every option (legal wheels x 2 directions x 1 to 60 key steps, exact simulation on a copy of the state from which the opponent's chips are removed) and keeps the one with the highest score. Own side only.
- **hunter**: pipeline with a full view. It simulates both sides exactly. This is the information model planned for the "hard" computer level with the "see everything" option: a real opponent position is computable from the history only if one knows the other side's offsets and chip order, which the program does. A turn that makes an opponent chip arrive out of order wins at once and is always taken. Otherwise the score is pipeline's, minus 0.5 hops for every hop the turn gives the opponent, plus 0.3 hops for every opponent chip left exposed in wheel 5. Hunter does not look at the opponent's reply and does not defend against being garbled.

### Progress and search (pipeline and hunter)

Depth of a chip: number of hops made on the shortest way down. Chute 0, wheel 1 is 1, wheel 2 is 2, wheels 3 and 4 are 3, wheel 5 is 4, tray 5.

`progress(side)` = 1000 x sum of the depths of the side's chips
  + 400 for every "primed" chip: a chip in a wheel when a wheel below it has a free slot on their contact point (one sweep of the chip's wheel drops it), a chip in wheel 5 that is next in its colour, and the chip at the exit of a chute while wheel 1 has a free slot;
  - 2000 for every "exposed" chip: a chip in wheel 5 that is not next in its colour (whoever turns wheel 5 far enough drops it out of order).

Search: for every first turn A, `score(A) = progress after A`. For the 6 best first turns (`beam`), a second own turn B is searched in the same way, as if the opponent did nothing in between, and `score(A) += 0.7 x max(0, best progress after B - progress after A)`. A turn that drops an own chip out of order is never chosen while another exists. `--lookahead 1` switches the second turn off. All weights are in `DEFAULT_PARAMS` of `policies.js`.

## Metrics

Each batch is one preset, one policy pair (player 1, player 2), one starting order. Shares come with 95 percent Wilson intervals.

- **Win rates**: player 1, player 2 and stalled as shares of all games, separately for "player 1 starts" and "player 2 starts" (the 2 x 2 of side and first mover) and together. **Side share** is player 1's share of the decided games. **First mover wins** is the share of the decided games won by the player who started.
- **End reasons**: all chips in the tray; the mover dropped an own chip out of order (own wrong order); the mover dropped an opponent chip out of order (forced wrong order, on purpose or not); stalled.
- **Length**: turns and key steps per game.
- **Throughput** per player: own chip hops per own turn, different own chips moved per own turn, share of own turns that moved two or more own chips.
- **Interference rate**: share of turns in which at least one chip of the opponent moved (changed its place: chute, wheel or tray).
- **Garble opportunity rate**: before each turn the position is sampled with probability `--sample-rate` (default 0.05, all phases of the game). For a sampled position every option of the mover is tried on the full state. The rate is the share of sampled positions with at least one option that makes an opponent chip arrive out of order. It counts what is possible, whether or not the mover could know it.
- **Zugzwang rate**: share of sampled positions in which every option makes the mover's own chip arrive out of order.
- **Dead heat**: among the games that ended with a full tray, the share in which the loser was within N chips of finishing (`--close N`, default 2), and the full count by chips missing.

## Null experiment

Slot 1 of side 2 sits at `startAngle + sideOffset` in that side's own view, and side 2 sees the frame mirrored. The two sides are equal (the same position after every turn) when `sideOffset = -2 x startAngle` modulo the slot pitch. `--offsets mirror` sets that. For `best_estimate` (start angles 0) these are the offsets 0, 0, 0, 0, 0. For `diagram_3` they are 70, 33.4, 0, 9.4, 43.6, and offsets of 0 are not the null geometry there, because its start angles are not 0.

With equal sides and the same policy on both sides the game is symmetric, so player 1's share must be one half, whoever starts. Every run plays this first (sequential vs sequential on every preset of config/geometry.json with mirror offsets, each equal sides geometry once: presets that differ in their side offsets only, like the `balanced` ones, share it, `--null-games` games each, default 400) and prints PASS or FAIL. The check allows 3.3 standard deviations (0.5 / sqrt(n) each) around 50 percent: a fair harness fails about once in 1000 seeds. `test/lab-null.test.js` has the same check with 300 games (allowed distance about 9.5 points) and a stronger exact one: with equal sides a game and the same game with the other first mover must be mirror images of each other, for all four policies.

Note what equal sides mean in play: every turn moves both players' chips in the same way, the two sides stay in the same position all game, and the player whose turn drops the last chip wins.

## Sweeps

`--grid STEP` runs one batch per combination of side offsets, each wheel from 0 to below its slot pitch (360, 120, 180, 90, 72 degrees). `--sample N` draws N different combinations of that grid with the seed. `--sweep start` changes the start angles instead (the side offsets stay as in the preset or `--offsets`). The summary has the distribution over presets, the three most balanced presets, and a breakdown by wheel:

- for each wheel and each value: the mean over all presets with that value of the side bias (side share minus 50 percent), the first mover effect (first mover share minus 50 percent), the interference rate and the own chip hops per turn, with the number of presets and games behind the mean;
- the share of the variance of the preset side shares that the wheel's value alone explains (eta squared), the value a wheel without effect gives by chance, the F ratio, and the spread of the means. A wheel with F below 3 is flagged "no visible effect".

`--combos FILE` sweeps an explicit list instead of a grid: one combination of five side offsets per line (`A,B,C,D,E`, lines that start with `#` are skipped), each taken modulo the slot pitch, repeats dropped. The summary has the distribution and the most balanced presets but no breakdown by wheel. `tools/lab/balance.js` makes such lists (`gen random`, `partial`, `near`, `star`, `around`, `shifts`, `wheel`), merges the `sweep.csv` files of several runs into one row per combination (`merge`) and picks combinations from the merged file (`select`); `combos.js` holds the list makers. They were written for the balance search of the side offsets, see `results/balance/REPORT.md`. For screening runs `--log-first N` and `--no-forced-logs` keep `logs.jsonl.gz` small (any game can still be replayed from its row).

Caveats: with few games per preset each preset is noisy (200 games give an interval of about +/- 7 points), so the "most balanced" list is partly luck and must be confirmed with more games. The breakdown uses plain means and looks at one wheel at a time: it cannot see effects that need two wheels together. On a random sample the cells have unequal and sometimes small numbers of presets.

## Data

A run folder `tools/lab/data/<runid>/` holds `manifest.json`, `games.jsonl.gz` (one row per game with every metric), `positions.jsonl.gz` (the sampled positions), `logs.jsonl.gz` (full engine logs of the first 200 games and of every stalled or forced wrong order game), `summary.json`, `summary.md` and, for sweeps, `sweep.csv`. `SCHEMA.md` describes every file and column. Files are split into numbered parts below 20 MB.

Because the simulator and the policies are deterministic and seeded, each game row has everything needed to play that game again (preset id, policies, starting order, first mover, seed; the preset geometry and the policy parameters are in the manifest). `npm run lab -- replay <runid> <game>` does it, checks the result against the stored row and against the real engine, and prints the engine log.

`tools/lab/data/` and `tools/lab/out/` are ignored by git on the code branch. The data lives on the separate branch `lab-data` (run folders at the top level). Small summaries worth keeping with the code are in `tools/lab/results/`.

### SQLite

`npm run lab -- sqlite <runid> [<runid> ...]` builds `tools/lab/out/lab.sqlite` with `tools/lab/to_sqlite.py` (Python 3 standard library only). Add `--data-dir DIR` to read run folders from elsewhere, for example a checkout of the `lab-data` branch. Tables: `runs`, `presets`, `batches`, `games`, `positions`.

```sql
-- Win rate by side per preset (player 1's share of the decided games)
SELECT preset, p1, p2, COUNT(*) AS games,
       ROUND(1.0 * SUM(winner = 1) / NULLIF(SUM(winner > 0), 0), 3) AS side_share,
       ROUND(AVG(stalled), 3) AS stalled
FROM games WHERE kind = 'sweep' GROUP BY preset, p1, p2 ORDER BY ABS(side_share - 0.5);

-- Interference rate by the side offset of one wheel (here wheel 2)
SELECT o2, COUNT(DISTINCT preset) AS presets, COUNT(*) AS games,
       ROUND(1.0 * SUM(p1_interf + p2_interf) / SUM(turns), 3) AS interference,
       ROUND(1.0 * SUM(winner = 1) / NULLIF(SUM(winner > 0), 0) - 0.5, 3) AS side_bias
FROM games WHERE kind = 'sweep' GROUP BY o2 ORDER BY o2;

-- Most balanced presets that also have real interference
SELECT preset, COUNT(*) AS games,
       ROUND(1.0 * SUM(winner = 1) / NULLIF(SUM(winner > 0), 0), 3) AS side_share,
       ROUND(1.0 * SUM(p1_interf + p2_interf) / SUM(turns), 3) AS interference
FROM games WHERE kind = 'sweep' GROUP BY preset
HAVING ABS(side_share - 0.5) < 0.05 ORDER BY interference DESC LIMIT 10;

-- Garble opportunities by policy pair
SELECT g.p1, g.p2, COUNT(*) AS positions, ROUND(AVG(p.garble_options > 0), 3) AS garble_opportunity
FROM positions p JOIN games g ON g.run = p.run AND g.game = p.game GROUP BY g.p1, g.p2;
```

## Speed

Measured on a 4 CPU container with 4 worker threads and default settings: 145 to 149 games per second for sequential vs sequential (sweeps of 44000 and 60800 games), 25.7 games per second for pipeline vs pipeline (15200 games). Every run prints its own rate. One game is about 80 to 170 turns and 1100 to 2200 key steps. On one core sequential costs about 25 ms per game and pipeline against pipeline about 130 ms (seven enumerations of up to 600 turns per move; profiling shows the time in the enumeration and the progress function). The hot path skips the fall check at wheel angles where no slot of the turned wheel sits on a gate, and runs the full settle only when a transfer that touches the turned wheel can fire. The engine itself was not changed.

## Findings

`results/FINDINGS.md` has the first measurements (null experiment, the placeholder offsets, pipeline against sequential, four offset sweeps with the breakdown by wheel, the other starting orders), with the commands that produced them. `results/<runid>/` holds the summary of each run.

`results/balance/REPORT.md` is the balance search for the side offsets (15 December 2026): fair and rich offsets for `diagram_3`, the confirmed finalists, their robustness, and the trade-off between fairness and interference. Its three best candidates are the presets `balanced_1` to `balanced_3` of `config/geometry.json`.

## Limits and choices

- Heuristic policies only. No search for forced wins, no opponent model, no defence against being garbled.
- A turn is one direction only, at most one full turn of the wheel.
- Stalled games are in the denominator of the win shares; the side share uses decided games only.
- The third starting order is not symmetric between the two sides even with equal sides (chute A is the left chute for both players, but player 2's left chute is player 1's right chute on the frame), so the null experiment uses the default order.
- The lab reads config/geometry.json and never writes it.
