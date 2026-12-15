# First findings of the lab (14 December 2026)

All numbers come from the runs listed at the end. Each folder here holds the `summary.md` (and `sweep.csv`) of one run; the game rows, sampled positions and logs are on the branch `lab-data`. Intervals are 95 percent Wilson intervals. Lab code: commits 3a3bc6b to the commit that added the documentation (see each run's `manifest.json`).

**Read this first.** The policies are heuristics (README, "Policies"). Each plays a random safe turn in 10 percent of its turns. A turn is one direction, at most one full turn of a wheel. "Side share" is player 1's share of the decided games. Nothing here is a statement about optimal play or about people.

Default setup unless said otherwise: preset `diagram_3`, placeholder side offsets 180, 60, 90, 45, 36, starting order 1-2-3-4-5, turn cap 400.

## (a) Null experiment: passes

With equal sides (side offset = -2 x start angle modulo the slot pitch) and sequential on both sides:

| preset | games | player 1 share | first mover wins |
|---|---|---|---|
| `best_estimate`, offsets 0,0,0,0,0 | 1000 | 49.9% [46.8, 53.0] | 49.3% [46.2, 52.4] |
| `diagram_3`, offsets 70, 33.4, 0, 9.4, 43.6 | 1000 | 50.6% [47.5, 53.7] | 51.8% [48.7, 54.9] |

No side bias and no first mover effect that 1000 games can see. The same check passed in the other runs that include it (400 games each: 48.3% and 46.3%, allowed distance 8.2 points). The exact test (a game and its image with the other first mover are equal, all four policies) passes in `npm test`. All 10000 games of run `a_default` were replayed on the real engine with 0 differences. No bias was found in the harness and no bug in the engine.

Two things the null experiment showed:

1. **Offsets of 0 are the equal sides only when the start angles are 0** (`best_estimate`). For `diagram_3`, offsets 0,0,0,0,0 are just another unequal geometry: sequential vs sequential gives player 1 69.0% [66.1, 71.8] of 1000 games.
2. **Equal sides are a degenerate game.** Both sides hold the same position all game, every turn moves both players' chips (interference rate 58% and 63%), and the loser is always exactly one chip short (1000 of 1000 games). Fair, but not a contest.

## (b) Preset `diagram_3` with the placeholder offsets, 1000 games per pair

| player 1 | player 2 | player 1 wins | player 2 wins | first mover wins | games ended by an opponent chip out of order | turns |
|---|---|---|---|---|---|---|
| sequential | sequential | 14.1% [12.1, 16.4] | 85.9% [83.6, 87.9] | 47.1% [44.0, 50.2] | 0.0% | 162 |
| pipeline | pipeline | 50.0% [46.9, 53.1] | 50.0% [46.9, 53.1] | 43.2% [40.2, 46.3] | 48.6% | 88 |
| pipeline | sequential | 89.2% [87.1, 91.0] | 10.8% [9.0, 12.9] | 48.8% [45.7, 51.9] | 7.8% | 113 |
| sequential | pipeline | 22.3% [19.8, 25.0] | 77.7% [75.0, 80.2] | 47.7% [44.6, 50.8] | 21.7% | 106 |
| hunter | hunter | 53.9% [50.8, 57.0] | 46.1% [43.0, 49.2] | 41.5% [38.5, 44.6] | 73.3% | 75 |
| hunter | pipeline | 64.8% [61.8, 67.7] | 35.2% [32.3, 38.2] | 44.8% [41.7, 47.9] | 61.2% | 82 |
| pipeline | hunter | 40.9% [37.9, 44.0] | 59.1% [56.0, 62.1] | 39.3% [36.3, 42.4] | 62.1% | 82 |
| random | random | 43.7% [40.7, 46.8] | 40.9% [37.9, 44.0] | 51.4% [48.1, 54.8] | 39.7% | 221 |

No game stalled except random vs random (15.4% [13.3, 17.8]). No policy but random ever dropped an own chip out of order on its own turn (random: 44.1% of games).

- **The placeholder offsets strongly favour side 2 for the one-chip-at-a-time policy**: 85.9% of 1000 games, with either first mover (88.8% when player 1 starts, 83.0% when player 2 starts). The throughput difference behind it is small (0.519 against 0.501 own chip hops per turn): the game between two sequential players is a close race (in 77.5% [74.8, 80.0] of the games the loser was within 2 chips), so a small speed edge decides most games.
- **The side bias depends on the policy.** Pipeline vs pipeline is 50.0% on the same geometry, but not because the sides are equal there: player 2 wins 340 of the 514 games that end with a full tray, and player 1 wins 326 of the 486 games that end with an opponent chip out of order. The faster side is garbled more often.
- **Second mover advantage for the fast policies**: the first mover wins 43.2% [40.2, 46.3] (pipeline) and 41.5% [38.5, 44.6] (hunter). Not visible for sequential (47.1% [44.0, 50.2]).

## (c) Throughput: pipeline against sequential

The owner's hypothesis holds for these policies. Pipeline beats sequential clearly on either side:

| preset | pipeline on side 1 wins | pipeline on side 2 wins |
|---|---|---|
| `diagram_3` (placeholder offsets) | 89.2% [87.1, 91.0] | 77.7% [75.0, 80.2] |
| `best_estimate` | 94.7% [93.1, 95.9] | 86.1% [83.8, 88.1] |

(1000 games each.) Pipeline makes 0.77 to 0.79 own chip hops per turn against 0.46 to 0.53 for sequential, and moves two or more own chips in 16 to 18 percent of its turns against 0.1 to 0.5 percent. Its turns are longer (18 to 20 key steps against 12 to 14).

It differs by side: about 9 to 11 points in both presets, in favour of side 1. In `diagram_3` this is not the side that sequential favours (side 2). The reason is in the end reasons: pipeline on side 2 loses 21.7% of the games because the sequential player's turn drops a pipeline chip out of order (and only 7 games by being outrun), against 7.5% on side 1. Pipeline pushes several chips down at once and they reach wheel 5 out of order; whoever turns wheel 5 next can drop them.

## The owner's observation "mostly a race, nobody garbled on purpose"

- Sequential vs sequential agrees: no game of 1000 ended by a wrong order, the mover had a garbling option in 0.0% [0.0, 0.0] of 8100 sampled positions, and only 9.9% of turns moved an opponent chip at all.
- The fast policies do not agree: 48.6% of pipeline vs pipeline games ended with one player dropping the other's chip out of order, **without seeing it** (pipeline knows its own side only). Garbling options existed in only 1.8% [1.5, 2.3] of sampled positions, but a game has about 88 turns and long sweeps of wheel 5 find them. Hunter, which looks for them, ends 73.3% of its games that way.
- Caution: this may overstate real play. The policies have no defence against it (pipeline avoids putting a chip that is not next into wheel 5, but the opponent's turns and falls during a sweep put them there anyway), and a person would likely hold chips back.
- Zugzwang (every option drops an own chip out of order) was never seen: 0 of 1,521,847 sampled positions over all runs.

## (d) Sweeps of the side offsets

Four sweeps on `diagram_3`, starting order 1-2-3-4-5:

| sweep | policy pair | presets x games | side share over presets: 10%, median, 90% quantile | presets within 5 points of 50% | interference: min, median, max |
|---|---|---|---|---|---|
| 60 degree grid, all 144 | sequential | 144 x 300 | 38.3%, 61.0%, 85.0% | 20.8% | 7.3%, 9.3%, 13.1% |
| 30 degree grid, 300 of 2592 | sequential | 300 x 200 | 34.5%, 60.0%, 79.5% | 17.3% | 7.4%, 9.7%, 20.0% |
| 20 degree grid, 300 of 19440 | sequential | 300 x 200 | 24.5%, 51.5%, 77.0% | 19.7% | 6.9%, 10.3%, 15.3% |
| 60 degree grid, all 144 | pipeline | 144 x 100 | 49.0%, 65.0%, 81.0% | 10.4% | 6.4%, 10.2%, 15.1% |

- **Most offset choices are unfair for these policies.** Only about one preset in five is within 5 points of 50% for sequential, and the side share ranges from under 10% to over 95%. The reviewer's "one side has an unmistakable advantage" is what a typical random choice of offsets gives here; which side depends on the offsets.
- **Grid artefact.** On the 60 and 30 degree grids player 1 is favoured on average (median 60%); on the 20 degree grid the median is 51.5%. Grid steps that are multiples of the 6 degree key step always leave side 2's slots at the same fraction of a key step from the contact points, so those grids look at one alignment class only. Use steps that are not multiples of 6 (20, 15, 10) for a fair picture.
- **Interference is low almost everywhere** (median about 10% of turns) and never came near the 58 to 63% of the equal sides. The presets with the most interference are the grid points next to the equal sides geometry (for example `60,30,0,0,30` with 20.0%; the equal sides are 70, 33.4, 0, 9.4, 43.6). So "fair" is easy to get by symmetry, "rich" seems to come with nearness to that symmetry, and the two were not found together away from it. This is the main open design question.
- No game stalled in any sweep. Sequential sweeps had no forced wrong order endings to speak of; in the pipeline sweep 21.2% of the 14400 games ended that way.

**Most balanced presets found**, and what they are worth. Three from the 60 degree sequential sweep were played again with a new seed, 1000 games per pair:

| side offsets | sweep (300 games, sequential) | confirmation, sequential | confirmation, pipeline | interference (sequential) |
|---|---|---|---|---|
| 0, 60, 120, 0, 60 | 50.0% [44.4, 55.6] | 48.4% [45.3, 51.5] | 48.9% [45.8, 52.0] | 8.3% |
| 60, 60, 0, 60, 60 | 50.3% [44.7, 56.0] | 52.9% [49.8, 56.0] | 62.0% [59.0, 65.0] | 10.1% |
| 180, 60, 60, 60, 0 | 50.7% [45.0, 56.3] | 50.5% [47.4, 53.6] | 77.2% [74.5, 79.7] | 8.7% |

All three stayed balanced for sequential, but **a geometry that is balanced for one policy need not be balanced for another**: only `0, 60, 120, 0, 60` is near 50% for both, and it has little interference. The best three of the other sweeps (not confirmed, 200 or 100 games each, intervals of about +/- 7 and +/- 10 points) are in their `summary.md`: `180,90,60,30,30`, `240,90,30,30,30`, `0,30,90,30,30` (30 degree grid), `20,0,160,60,20`, `100,20,40,80,0`, `240,80,160,60,40` (20 degree grid, the last with 13.7% interference), and `240,0,0,0,0`, `240,0,120,0,0`, `120,60,60,0,60` (pipeline). Picking the best of several hundred noisy presets is biased towards luck; treat these as candidates.

### Which wheel offsets drive the side bias

Share of the variance of the preset side shares explained by one wheel's offset alone (eta squared; in brackets what a wheel without effect gives by chance), and the spread of the per-value mean side bias in points:

| wheel | 60 grid, sequential | 30 grid sample, sequential | 20 grid sample, sequential | 60 grid, pipeline |
|---|---|---|---|---|
| 1 | 37.1% (3.5%), 35 pts | 42.3% (3.7%), 47 pts | 45.8% (5.7%), 50 pts | 20.4% (3.5%), 17 pts |
| 2 | 20.7% (0.7%), 16 pts | 3.2% (1.0%), 7 pts | 9.0% (1.7%), 15 pts | 3.0% (0.7%), 4 pts |
| 3 | 3.6% (1.4%), no visible effect | 0.3% (1.7%), no visible effect | 3.4% (2.7%), no visible effect | 11.6% (1.4%), 9 pts |
| 4 | 22.7% (0.7%), 17 pts | 13.1% (0.7%), 15 pts | 18.7% (1.3%), 24 pts | 34.3% (0.7%), 13 pts |
| 5 | 1.3% (0.7%), no visible effect | 25.1% (0.7%), 20 pts | 21.0% (1.0%), 25 pts | 9.2% (0.7%), 7 pts |

- **Wheel 1 is the main driver for sequential in all three sweeps** (37 to 46 percent of the variance). Its pattern repeats across the sweeps: offsets of about 160 to 210 degrees favour side 2 (mean side bias -14 to -23 points on the 20 degree grid, -7 and -20 at 180 and 210 on the 30 degree grid), offsets of about 300 to 340 favour side 1 (+14 to +27, and +32 at 300 on the 60 degree grid). The placeholder value 180 is in the range that favours side 2, in line with (b).
- **Wheel 4 is second** (13 to 23 percent for sequential) and is the strongest for pipeline (34 percent).
- **Wheel 3 has no visible effect for sequential** in any of the three sweeps, but a visible one for pipeline.
- **Wheel 5 matters too, but the 60 degree grid cannot see it**: its two values there (0 and 60) behave alike (1.3 percent), while the finer grids give 25 and 21 percent (on the 30 degree grid the mean side bias is +11.7 at 0, -3.4 at 30, +16.2 at 60).
- **Wheel 2 is unclear**: 21 percent on the 60 degree grid, 3 and 9 percent on the two samples.
- The first mover effect is within about 2 points of zero for every wheel value with sequential, and -3 to -11 points with pipeline (second mover favoured throughout). Interference moves by a few points only with any single wheel.
- Sample size per cell: 24 to 72 presets (60 degree grids), 20 to 106 (30 degree sample), 10 to 77 (20 degree sample), each preset with 100 to 300 games. Cells with 10 to 20 presets carry an uncertainty of several points. The breakdown looks at one wheel at a time; the per-wheel shares do not add up and combinations of wheels are not examined.

## (e) The other two starting orders: no game is ever finished

`diagram_3`, placeholder offsets, 400 games per pair:

| order | pair | player 1 wins | player 2 wins | stalled | ended by an opponent chip out of order | full tray |
|---|---|---|---|---|---|---|
| 5-4-3-2-1 | sequential vs sequential | 36.0% [31.4, 40.8] | 52.3% [47.4, 57.1] | 11.8% [9.0, 15.3] | 88.3% | 0 |
| 5-4-3-2-1 | pipeline vs pipeline | 46.0% [41.2, 50.9] | 51.7% [46.9, 56.6] | 2.3% [1.2, 4.2] | 97.8% | 0 |
| 5-4-3-2-1 | pipeline vs sequential | 85.0% [81.2, 88.2] | 7.5% [5.3, 10.5] | 7.5% [5.3, 10.5] | 92.5% | 0 |
| 5-4-3-2-1 | sequential vs pipeline | 44.5% [39.7, 49.4] | 51.0% [46.1, 55.9] | 4.5% [2.9, 7.0] | 95.5% | 0 |
| 5-4-3-2-1 | hunter vs hunter | 63.0% [58.2, 67.6] | 37.0% [32.4, 41.8] | 0.0% [0.0, 1.0] | 100% | 0 |
| 5-5-3-3-1/4-4-2-2-1 | sequential vs sequential | 37.0% [32.4, 41.8] | 44.0% [39.2, 48.9] | 19.0% [15.5, 23.1] | 81.0% | 0 |
| 5-5-3-3-1/4-4-2-2-1 | pipeline vs pipeline | 52.0% [47.1, 56.9] | 46.5% [41.7, 51.4] | 1.5% [0.7, 3.2] | 98.5% | 0 |
| 5-5-3-3-1/4-4-2-2-1 | pipeline vs sequential | 85.5% [81.7, 88.6] | 7.0% [4.9, 9.9] | 7.5% [5.3, 10.5] | 92.5% | 0 |
| 5-5-3-3-1/4-4-2-2-1 | sequential vs pipeline | 9.3% [6.8, 12.5] | 83.8% [79.8, 87.0] | 7.0% [4.9, 9.9] | 93.0% | 0 |
| 5-5-3-3-1/4-4-2-2-1 | hunter vs hunter | 63.0% [58.2, 67.6] | 37.0% [32.4, 41.8] | 0.0% [0.0, 1.0] | 100% | 0 |

Not one of 4000 games ended with a full tray. With these orders the first chips to come down are high numbers; they sit in the lower wheels and the opponent's turn of wheel 5 drops one out of order (the mover had a garbling option in 80.5% of the sampled positions for sequential, 44.8% for pipeline). The rest stall at the turn cap. The policies do not know how to hold high chips back and bring a 1 past them, so this says that these orders need real planning, and that a blind opponent turning wheel 5 is deadly in them. It does not say that the orders are unwinnable (the solo planner in `scripts/solver.js` wins the reverse order alone).

The two hunter rows are equal on purpose of the policy, not by a mistake: hunter ends the game by dropping the first opponent chip that comes down (after about 40 turns), and until then the two orders differ only in chip numbers that play no part.

## Follow-up: balance search (15 December 2026)

The open design question of (d), fair and rich together, was taken up in a search over the side offsets: `balance/REPORT.md` (summary in `balance/SUMMARY.md`). It added the presets `balanced_1`, `balanced_2` and `balanced_3` to `config/geometry.json`.

## Speed

4 CPUs, 4 worker threads: 145 to 149 games per second for sequential vs sequential (sweeps of 44000 and 60800 games), 25.7 games per second for pipeline vs pipeline (15200 games), 24.4 games per second for the mixed run `a_default` with the engine check on every game. In total 206800 games.

## Runs

| run | command (after `npm run lab --`) |
|---|---|
| `20261214-a_default-566c49dc` | `--label a_default --games 1000 --null-games 1000 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline,hunter:hunter,hunter:pipeline,pipeline:hunter,random:random --verify` |
| `20261214-b_offsets0-c720ec5f` | `--label b_offsets0 --games 1000 --null-games 0 --offsets 0,0,0,0,0 --pairs sequential:sequential,pipeline:pipeline` |
| `20261214-b_best_estimate-d18be960` | `--label b_best_estimate --preset best_estimate --games 1000 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline` |
| `20261214-e_orders-09ad8721` | `--label e_orders --games 400 --null-games 0 --order 2,3 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline,hunter:hunter` |
| `20261214-d_grid60_seq-b9f676b8` | `--label d_grid60_seq --games 300 --null-games 400 --grid 60` |
| `20261214-d_grid30_sample_seq-8e7fe9d3` | `--label d_grid30_sample_seq --games 200 --null-games 400 --grid 30 --sample 300 --seed 2` |
| `20261214-d_grid60_pipe-c5de0fb2` | `--label d_grid60_pipe --games 100 --null-games 400 --grid 60 --pairs pipeline:pipeline` |
| `20261214-d_grid20_sample_seq-fc8b5270` | `--label d_grid20_sample_seq --games 200 --null-games 400 --grid 20 --sample 300 --seed 3` |
| `20261214-f_confirm-*` (three runs) | `--label f_confirm --offsets <A,B,C,D,E> --games 1000 --null-games 0 --seed 7 --pairs sequential:sequential,pipeline:pipeline` |
