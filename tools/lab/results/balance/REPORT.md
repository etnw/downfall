# Balance search for the side offsets (15 December 2026)

Question: are there side offsets for the preset `diagram_3` (five numbers, one per wheel, the only unknown of the measured geometry) with which the game is fair between the two sides of the frame and still has real interaction between the players, for players of different styles?

Short answer: fair, yes, for the lab's policies at their default settings. Fair and richer than usual, partly: one geometry was found that is balanced in every pair played and has about twice the usual interference (20 to 24 percent of turns instead of about 10). Fair and very rich (30 percent and more) was not found: those geometries sit next to the equal sides, and the candidates there missed the target by 4 to 6 points or play twin games. No candidate keeps its balance under every change of the policy settings.

**Read this first.**

- Everything here is measured between the lab's computer policies (`tools/lab/README.md`): `sequential` moves one chip at a time (the child), `pipeline` brings several chips per turn and knows its own side only (the parent), `hunter` is pipeline with a view of both sides (the expert). They are heuristics. Nothing here is a statement about people or about optimal play.
- Setup for all runs: preset `diagram_3` with only the five side offsets changed, starting order 1-2-3-4-5, standard rules, ten chips each, optional rules off, turn cap 400, the first mover alternates inside every batch.
- "Player 1 share" (side share) is player 1's share of the decided games. Intervals are 95 percent Wilson intervals. "Mixed" pools both seatings of pipeline against sequential (pipeline on side 1, then on side 2): it is 50 percent when a policy wins equally often whichever side it plays. The win rate of pipeline on each side is given too.
- "Interference" is the share of turns in which a chip of the opponent moved.
- **The screening stages (1, 2, 3, 5a to 5c) select on noise.** Their numbers for the selected candidates are too good on average. The honest numbers are those of the confirmation runs (stage 4 and 5d), which used seeds that no earlier stage had used.
- Offsets are in degrees and only count modulo the slot pitch (360, 120, 180, 90, 72). The equal sides offsets of `diagram_3` are 70, 33.4, 0, 9.4, 43.6 (side offset = -2 x start angle modulo the pitch).
- Data: every run folder named here is on the branch `lab-data`. Its `summary.md` and `sweep.csv` are copied to `runs/<run>/` next to this file. `finalists.csv` holds every number of the confirmation and robustness runs, `screening_merged.csv` one row per combination over all screening runs, `lists/` the combination lists given to `--combos`.

## Result

Seven finalists were confirmed. 2000 games per pair (two fresh seeds of 1000 games), 4000 for the mixed pair. Player 1 share:

| side offsets | sequential vs sequential | pipeline vs pipeline | pipeline vs sequential, both seatings | hunter vs hunter | worst distance from 50 |
|---|---|---|---|---|---|
| `88,6.4,0,9.4,43.6` | 49.8% [47.6, 52.0] | 49.2% [47.0, 51.4] | 51.2% [49.7, 52.8] | 50.9% [48.7, 53.1] | 1.2 |
| `93,4,60,75,28` | 49.7% [47.5, 51.9] | 49.4% [47.2, 51.6] | 50.9% [49.4, 52.5] | 52.2% [50.0, 54.4] | 2.2 |
| `104,41,73,22,18` | 50.0% [47.8, 52.1] | 49.9% [47.7, 52.1] | 51.7% [50.2, 53.3] | 46.8% [44.6, 49.0] | 3.2 |
| `76,36.4,0,9.4,43.6` | 46.5% [44.3, 48.6] | 50.1% [47.9, 52.3] | 51.1% [49.6, 52.7] | 43.5% [41.4, 45.7] | 6.5 |
| `52,24.4,0,9.4,43.6` | 54.2% [52.1, 56.4] | 52.6% [50.4, 54.8] | 50.1% [48.6, 51.7] | 52.9% [50.7, 55.1] | 4.2 |
| `88,24.4,0,9.4,43.6` | 53.9% [51.7, 56.1] | 54.6% [52.5, 56.8] | 47.0% [45.5, 48.5] | 53.2% [51.1, 55.4] | 4.6 |
| `155,33.4,0,9.4,43.6` | 48.6% [46.4, 50.8] | 51.3% [49.1, 53.5] | 51.4% [49.9, 52.9] | 55.5% [53.3, 57.6] | 5.5 |

The first three are the presets `balanced_1`, `balanced_2`, `balanced_3` of `config/geometry.json`. "Worst distance" is over the four columns.

Pipeline against sequential by seat (2000 games each):

| side offsets | pipeline wins as player 1 | pipeline wins as player 2 | difference (points) |
|---|---|---|---|
| `88,6.4,0,9.4,43.6` | 83.7% [82.0, 85.2] | 81.2% [79.4, 82.8] | +2.5 |
| `93,4,60,75,28` | 94.5% [93.5, 95.5] | 92.7% [91.5, 93.8] | +1.8 |
| `104,41,73,22,18` | 87.2% [85.7, 88.6] | 83.8% [82.1, 85.3] | +3.4 |
| `76,36.4,0,9.4,43.6` | 83.9% [82.2, 85.4] | 81.5% [79.8, 83.2] | +2.3 |
| `52,24.4,0,9.4,43.6` | 82.2% [80.5, 83.8] | 82.0% [80.2, 83.6] | +0.2 |
| `88,24.4,0,9.4,43.6` | 78.8% [77.0, 80.6] | 84.9% [83.2, 86.4] | -6.0 |
| `155,33.4,0,9.4,43.6` | 55.9% [53.7, 58.1] | 53.1% [50.9, 55.3] | +2.8 |

First mover share (B), 2000 games each:

| side offsets | sequential vs sequential | pipeline vs pipeline | pipeline vs sequential | sequential vs pipeline | hunter vs hunter |
|---|---|---|---|---|---|
| `88,6.4,0,9.4,43.6` | 50.9% [48.7, 53.1] | 49.1% [46.9, 51.3] | 49.8% [47.6, 51.9] | 49.0% [46.9, 51.2] | 48.4% [46.2, 50.6] |
| `93,4,60,75,28` | 48.1% [45.9, 50.3] | 48.0% [45.8, 50.2] | 50.3% [48.2, 52.5] | 50.0% [47.8, 52.2] | 48.4% [46.2, 50.6] |
| `104,41,73,22,18` | 52.4% [50.3, 54.6] | 49.2% [47.0, 51.4] | 48.5% [46.3, 50.7] | 52.0% [49.9, 54.2] | 53.8% [51.6, 56.0] |
| `76,36.4,0,9.4,43.6` | 53.9% [51.8, 56.1] | 53.8% [51.6, 56.0] | 49.2% [47.1, 51.4] | 51.5% [49.4, 53.7] | 51.8% [49.7, 54.0] |
| `52,24.4,0,9.4,43.6` | 55.1% [53.0, 57.3] | 49.9% [47.7, 52.1] | 50.9% [48.7, 53.1] | 52.9% [50.8, 55.1] | 47.4% [45.2, 49.6] |
| `88,24.4,0,9.4,43.6` | 49.2% [47.0, 51.4] | 48.5% [46.4, 50.7] | 45.6% [43.5, 47.8] | 50.1% [48.0, 52.3] | 47.9% [45.7, 50.0] |
| `155,33.4,0,9.4,43.6` | 55.7% [53.5, 57.9] | 50.8% [48.6, 53.0] | 55.1% [52.9, 57.3] | 51.4% [49.2, 53.6] | 54.7% [52.5, 56.9] |

Richness (C), means over the confirmation games:

| side offsets | interference: seq vs seq | pipe vs pipe | mixed | hunter | ended by forced wrong order: seq vs seq | pipe vs pipe | mixed | hunter | garble opportunity: pipe vs pipe | hunter | turns: seq vs seq | pipe vs pipe | mixed | loser one chip short: seq vs seq | pipe vs pipe | stalled |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `88,6.4,0,9.4,43.6` | 19.2% | 21.0% | 24.0% | 20.0% | 0.4% | 20.4% | 17.6% | 32.9% | 0.4% | 0.4% | 134 | 90 | 86 | 70% | 50% | 0.0% |
| `93,4,60,75,28` | 9.2% | 9.4% | 10.6% | 5.4% | 0.0% | 33.8% | 6.0% | 60.7% | 1.4% | 0.9% | 165 | 91 | 110 | 64% | 40% | 0.0% |
| `104,41,73,22,18` | 10.2% | 21.8% | 17.4% | 9.3% | 0.1% | 20.0% | 4.5% | 42.1% | 2.0% | 0.5% | 146 | 82 | 102 | 64% | 42% | 0.0% |
| `76,36.4,0,9.4,43.6` | 18.7% | 46.4% | 30.9% | 22.7% | 0.2% | 24.4% | 11.8% | 26.2% | 0.6% | 0.4% | 132 | 66 | 87 | 62% | 62% | 0.1% |
| `52,24.4,0,9.4,43.6` | 18.7% | 43.6% | 28.3% | 21.9% | 0.1% | 24.6% | 10.3% | 30.1% | 0.7% | 0.4% | 132 | 67 | 90 | 61% | 62% | 0.0% |
| `88,24.4,0,9.4,43.6` | 19.3% | 42.8% | 29.1% | 22.0% | 0.5% | 23.3% | 11.2% | 31.5% | 0.6% | 0.5% | 131 | 71 | 89 | 60% | 61% | 0.0% |
| `155,33.4,0,9.4,43.6` | 20.4% | 58.7% | 34.3% | 43.4% | 0.5% | 10.2% | 8.2% | 24.3% | 0.3% | 0.5% | 124 | 62 | 85 | 51% | 88% | 0.1% |

Garble opportunity is the share of sampled positions (5 percent of all positions) in which the mover had a turn that drops an opponent chip out of order. For sequential vs sequential it was 0.0 to 0.1 percent everywhere. Three games of the 154000 confirmation and robustness games stalled at the turn cap (one each for `155,33.4,0,9.4,43.6` hunter vs hunter, the same offsets with pipeline lookahead 1, and `76,36.4,0,9.4,43.6` pipeline vs pipeline); none on the three presets.

Against the targets:

| | A: every side share within 50 +/- 3 | B: first mover within 50 +/- 3 | C: interference | D: robustness |
|---|---|---|---|---|
| `88,6.4,0,9.4,43.6` (`balanced_1`) | yes, all five pairs, in both seeds and pooled (worst 1.2 pooled) | yes (48.4 to 50.9) | 19 to 24 percent | holds at epsilon 0.05 and lookahead 1, fails at epsilon 0.2 (sequential 57.5) |
| `93,4,60,75,28` (`balanced_2`) | yes, all five pairs (worst 2.2 pooled) | yes (48.0 to 50.3) | 5 to 11 percent | holds at epsilon 0.2 and lookahead 1, fails at epsilon 0.05 (pipeline 45.0) |
| `104,41,73,22,18` (`balanced_3`) | sequential, pipeline, mixed yes; hunter no (46.8) | sequential 52.4, hunter 53.8: at the edge | 10 percent (sequential), 22 percent (pipeline) | holds at epsilon 0.2, fails at epsilon 0.05 (mixed 54.5) and lookahead 1 (pipeline 41.0) |
| `76,36.4,0,9.4,43.6` | no (sequential 46.5, hunter 43.5) | no (53.9, 53.8) | 19 to 46 percent | no |
| `52,24.4,0,9.4,43.6` | no (sequential 54.2) | no (sequential 55.1) | 19 to 44 percent | no (3.7 to 5.4 points off in every condition) |
| `88,24.4,0,9.4,43.6` | no (53.9, 54.6, mixed 47.0) | pipeline vs sequential 45.6 | 19 to 43 percent | no |
| `155,33.4,0,9.4,43.6` | sequential, pipeline, mixed yes; hunter no (55.5) | no (55.7 sequential, 54.7 hunter) | 20 to 59 percent, but twin games for pipeline | no (6.8 and 5.4 points off at epsilon 0.05 and 0.2) |

What "yes" is worth: a 95 percent interval on 2000 games is about +/- 2.2 points wide, on 1000 games +/- 3.1. So "within 3 points" is shown for the point estimates; the intervals of the best candidates reach 3 to 4 points from 50 at their far end. A true side share of 52 cannot be told from 50 with this sample.

## Method and numbers by stage

Code: `tools/lab/combos.js` (lists of combinations), `tools/lab/balance.js` (lists, merge of the `sweep.csv` files, tables), `--combos FILE` of the lab. Each stage has its own seed. A candidate was judged by the largest distance from 50 percent of its three side shares: sequential vs sequential, pipeline vs pipeline, mixed.

### Stage 1: coarse screen, sequential vs sequential

Run `20261215-bal1_screen_seq-9298f0ed`: 1599 combinations x 60 games (seed 11), plus the null experiment. Three families:

| family | combinations | player 1 share: 10%, median, 90% quantile | within 5 points of 50 | within 10 points | interference: 10%, median, 90% quantile, max |
|---|---|---|---|---|---|
| random whole degrees on every wheel (all alignments to the 6 degree key step) | 1100 | 25.0, 53.3, 80.0 | 20.5% | 38.5% | 8.3, 10.0, 12.4, 24.9 |
| partial mirrors: some wheels on the equal sides offset, the others random (30 subsets x 8) | 239 | 16.7, 51.7, 80.0 | 18.4% | 40.6% | 11.9, 18.2, 38.8, 63.0 |
| near mirrors: every wheel within 12 degrees of the equal sides offset | 260 | 28.3, 61.7, 88.3 | 12.7% | 28.1% | 12.4, 15.9, 27.0, 51.2 |

With 60 games a single share has an interval of about +/- 12 points, so this stage only sorts. Null experiment of this run: 52.5% (`best_estimate`) and 49.8% (`diagram_3`) on 400 games each, pass. No game stalled.

Interference against fairness in this screen (all 1599, noisy):

| interference (sequential) | combinations | within 10 points of 50 | games with a full tray whose loser was one chip short |
|---|---|---|---|
| 0 to 9% | 269 | 42% | 58% |
| 9 to 11% | 540 | 38% | 54% |
| 11 to 14% | 376 | 38% | 54% |
| 14 to 20% | 238 | 35% | 56% |
| 20 to 30% | 117 | 26% | 76% |
| 30 to 70% | 59 | 34% | 95% |

High interference was found only among the partial and near mirrors, and above 30 percent nearly every game is a twin game (the loser is exactly one chip short, as with equal sides).

Run `20261215-bal1b_screen_seq-1597e4d0`: the 593 combinations within 10 points got 120 more games (seed 12). Pooled over 180 games: 169 within 3 points, 286 within 5, 327 within 6. The 327 went on.

### Stage 2: pipeline and the mixed pair

- `20261215-bal2a_screen_pipe-9244c3c3`: 327 combinations x 50 games pipeline vs pipeline (seed 21). Player 1 share over the combinations: 10% quantile 42, median 56, 90% quantile 72. 196 were within 10 points. Being balanced for sequential says little about pipeline, as the first findings said.
- `20261215-bal2b_screen_mixed-85705e08`: those 196 x 50 games of pipeline vs pipeline, pipeline vs sequential, sequential vs pipeline (seed 22). Pooled with the earlier games: 21 combinations with all three shares within 3 points, 77 within 5 (noisy and selected).
- `20261215-bal2c_shortlist-55721558` and `20261215-bal2c_shortlist_seq-03d49f3b`: a shortlist of 51 (the 35 best by worst distance and the 20 richest within 8 points) with 120 games per pipeline pair and 300 sequential games (seed 23). On these fresh games alone 4 of the 51 stayed within 3 points and 21 within 5: most of the apparent balance of stage 2b was luck.

In stage 2c a second kind of candidate showed up: wheel 1 off the equal sides offset and wheels 2 to 5 on it (for example `155,33.4,0,9.4,43.6`), with 20 percent interference for sequential and over 50 percent for pipeline, and the mixed pair near 50 for a different reason: pipeline no longer beats sequential clearly there (it won 53 to 56 percent in the later confirmation, against 80 to 95 percent elsewhere). A likely reason: every turn of the faster player also moves the slower player's chips.

### Stage 3: local refinement and the alignment to the key step

`20261215-bal3a_refine_seq-c028152a` (443 combinations x 150 sequential games, seed 31): seven candidates with each wheel shifted by -4, -2 and +1 to +5 degrees, and all wheels shifted together by 1 to 5 degrees; plus wheel 1 swept in 3 degree steps and wheel 2 in 3 degree steps with the other wheels on the equal sides offsets. Player 1 share in percent (150 games per cell, interval about +/- 8 points):

| candidate | wheel | -4 | -2 | 0 | +1 | +2 | +3 | +4 | +5 |
|---|---|---|---|---|---|---|---|---|---|
| `86,89,0,9.4,6` | 1 | 51 | 51 | 53 | 54 | 54 | 54 | 54 | 54 |
| `86,89,0,9.4,6` | 2 | 45 | 45 | 53 | 43 | 43 | 43 | 43 | 43 |
| `86,89,0,9.4,6` | 3 | 57 | 53 | 53 | 53 | 45 | 45 | 53 | 53 |
| `86,89,0,9.4,6` | 4 | 51 | 47 | 53 | 75 | 71 | 71 | 66 | 62 |
| `86,89,0,9.4,6` | 5 | 53 | 46 | 53 | 53 | 54 | 40 | 40 | 40 |
| `86,89,0,9.4,6` | all |  |  | 53 | 69 | 73 | 59 | 64 | 55 |
| `93,4,60,75,28` | 1 | 43 | 43 | 46 | 46 | 46 | 46 | 46 | 45 |
| `93,4,60,75,28` | 2 | 46 | 46 | 46 | 46 | 46 | 46 | 46 | 46 |
| `93,4,60,75,28` | 3 | 50 | 46 | 46 | 46 | 49 | 48 | 49 | 49 |
| `93,4,60,75,28` | 4 | 53 | 52 | 46 | 46 | 55 | 58 | 58 | 41 |
| `93,4,60,75,28` | 5 | 55 | 47 | 46 | 46 | 51 | 51 | 51 | 49 |
| `93,4,60,75,28` | all |  |  | 46 | 45 | 55 | 55 | 59 | 40 |
| `54,102,67,33,22` | 1 | 41 | 45 | 45 | 45 | 44 | 45 | 47 | 47 |
| `54,102,67,33,22` | 2 | 39 | 39 | 45 | 45 | 45 | 45 | 45 | 56 |
| `54,102,67,33,22` | 3 | 49 | 45 | 45 | 48 | 49 | 50 | 50 | 50 |
| `54,102,67,33,22` | 4 | 53 | 51 | 45 | 45 | 49 | 49 | 49 | 45 |
| `54,102,67,33,22` | 5 | 39 | 38 | 45 | 45 | 49 | 49 | 37 | 46 |
| `54,102,67,33,22` | all |  |  | 45 | 48 | 52 | 52 | 49 | 51 |
| `104,41,73,22,18` | 1 | 54 | 54 | 54 | 55 | 56 | 56 | 56 | 56 |
| `104,41,73,22,18` | 2 | 55 | 55 | 54 | 50 | 50 | 50 | 50 | 50 |
| `104,41,73,22,18` | 3 | 52 | 54 | 54 | 47 | 47 | 51 | 51 | 51 |
| `104,41,73,22,18` | 4 | 60 | 54 | 54 | 59 | 62 | 62 | 60 | 65 |
| `104,41,73,22,18` | 5 | 46 | 45 | 54 | 54 | 53 | 54 | 54 | 54 |
| `104,41,73,22,18` | all |  |  | 54 | 59 | 65 | 59 | 62 | 65 |
| `351,33.4,50,9.4,43.6` | 1 | 51 | 51 | 52 | 38 | 38 | 38 | 38 | 40 |
| `351,33.4,50,9.4,43.6` | 2 | 55 | 52 | 52 | 52 | 44 | 53 | 53 | 53 |
| `351,33.4,50,9.4,43.6` | 3 | 53 | 53 | 52 | 51 | 49 | 49 | 49 | 49 |
| `351,33.4,50,9.4,43.6` | 4 | 79 | 74 | 52 | 87 | 88 | 88 | 86 | 47 |
| `351,33.4,50,9.4,43.6` | 5 | 45 | 45 | 52 | 64 | 64 | 64 | 64 | 62 |
| `351,33.4,50,9.4,43.6` | all |  |  | 52 | 86 | 86 | 71 | 68 | 55 |
| `155,33.4,0,9.4,43.6` | 1 | 57 | 58 | 50 | 50 | 50 | 50 | 51 | 48 |
| `155,33.4,0,9.4,43.6` | 2 | 29 | 50 | 50 | 50 | 39 | 39 | 39 | 39 |
| `155,33.4,0,9.4,43.6` | 3 | 55 | 50 | 50 | 50 | 51 | 52 | 50 | 50 |
| `155,33.4,0,9.4,43.6` | 4 | 67 | 69 | 50 | 70 | 70 | 70 | 69 | 41 |
| `155,33.4,0,9.4,43.6` | 5 | 43 | 43 | 50 | 73 | 73 | 73 | 73 | 75 |
| `155,33.4,0,9.4,43.6` | all |  |  | 50 | 92 | 89 | 90 | 88 | 53 |
| `70,9,0,9.4,43.6` | 1 | 50 | 65 | 43 | 43 | 43 | 43 | 67 | 71 |
| `70,9,0,9.4,43.6` | 2 | 45 | 43 | 43 | 43 | 55 | 49 | 49 | 49 |
| `70,9,0,9.4,43.6` | 3 | 43 | 43 | 43 | 43 | 60 | 61 | 57 | 57 |
| `70,9,0,9.4,43.6` | 4 | 56 | 61 | 43 | 52 | 51 | 51 | 47 | 41 |
| `70,9,0,9.4,43.6` | 5 | 33 | 33 | 43 | 83 | 83 | 83 | 83 | 84 |
| `70,9,0,9.4,43.6` | all |  |  | 43 | 87 | 89 | 95 | 94 | 91 |

Findings:

- **The fine alignment matters a lot, and it works in steps.** Many neighbouring cells are exactly equal (17 of the 35 one degree shifts gave exactly the same side share and mean game length, so very likely the same games): a shift changes the game only when a resting position of side 2 crosses the edge of a slot window. When it does, the side share can jump by 20 to 40 points.
- **Wheels 4 and 5 are the sensitive ones**: a single wheel shift of 1 to 5 degrees changed the side share by 12 to 13 points on average for wheel 4 and wheel 5 (largest change 36 and 41 points), against 4 to 5 points for wheels 1, 2 and 3. Shifting all wheels together changed it by 19 points on average (largest 52).
- So a balanced set of offsets is a point, not a region: the values must be taken as they are. A later change of the key step, the slot width or a start angle would move the edges and the balance with them.
- Wheel 1 with the other wheels on the equal sides offsets: the side share stays between 48 and 58 percent over wide ranges of the wheel 1 offset (34 to 109 degrees, 136 to 163, 328 to 349; 49 to 55 percent in the first and the last range), with 17 to 22 percent interference. At the equal sides value itself (70) the interference is 63 percent. Outside those ranges it goes to 25 to 39 percent (around 180 to 220) and to 70 percent (around 290 to 310).

The same test on the offsets of `balanced_1` was run after the confirmation (`20261215-bal5e_shifts_seq-0a387e52`, 300 sequential games per cell, seed 59; player 1 share and, in brackets, interference):

| wheel | 0 | +1 | +2 | +3 | +4 | +5 |
|---|---|---|---|---|---|---|
| 1 | 56 (19) | 56 (19) | 56 (19) | 56 (19) | 56 (19) | 55 (19) |
| 2 | 56 (19) | 56 (19) | 56 (19) | 56 (19) | 56 (19) | 37 (20) |
| 3 | 56 (19) | 56 (19) | 68 (16) | 68 (16) | 62 (16) | 62 (16) |
| 4 | 56 (19) | 70 (19) | 71 (19) | 71 (19) | 74 (19) | 61 (17) |
| 5 | 56 (19) | 74 (16) | 74 (16) | 74 (16) | 74 (16) | 76 (16) |
| all | 56 (19) | 91 (16) | 96 (12) | 97 (12) | 96 (12) | 73 (12) |

Wheels 1 and 2 tolerate 4 degrees, wheels 3, 4 and 5 none: one degree more on wheel 4 or 5 gives 70 percent and more to player 1. The unshifted cell of this run is 56.0% [50.3, 61.5], higher than the confirmation runs (48.2 and 51.4 on 1000 games each); pooled over all sequential games at the default settings (3100 games in five runs) the share is 50.4%.

`20261215-bal3b_refine_pipe-281bf527` and `20261215-bal3b_refine_seq-41827eff` (61 combinations, 100 games per pipeline pair, 300 sequential, seed 32): the candidates, their better neighbours, and 34 combinations with wheels 3, 4, 5 on the equal sides offsets and wheels 1 and 2 varied. `20261215-bal3c_semifinal_pipe-95541499` and `20261215-bal3c_semifinal_seq-91213fda` (14 combinations, 300 games per pipeline pair, 600 sequential, seed 33) chose the five finalists of stage 4.

### Stage 4: confirmation and robustness

Five finalists, seeds 41 to 45, none used before. `20261215-bal4_confirm_seed41-394e078a` (five pairs x 1000 games, with `--verify`) and `20261215-bal4_confirm_seed42-77da68e7` (the same with another seed), then 1000 games per pair with epsilon 0.05 (`20261215-bal4_robust_eps005-bb299a8e`), epsilon 0.2 (`20261215-bal4_robust_eps02-7c94e8d0`) and pipeline lookahead 1 (`20261215-bal4_robust_look1-c0787aa0`).

- Engine check: all 27000 games of the seed 41 run were replayed on the real engine, 0 differences.
- Null experiment of that run (equal sides, 1000 games each): 50.2% (`best_estimate`) and 52.1% (`diagram_3`), allowed distance 5.2 points, pass.
- Two of the five kept their balance (`93,4,60,75,28` and, hunter aside, `104,41,73,22,18`). The two rich ones (`52,24.4,...` and `88,24.4,...`) came out at 54 to 55 percent for sequential and pipeline: 4 to 5 points of their screening balance were luck. `155,33.4,...` kept its side shares but has a first mover effect of 5 to 6 points and twin games for pipeline.

### Stage 5: wider search in the rich family

Because the fair candidates of stage 4 were poor in interference and the rich ones not fair, the family "wheels 3, 4, 5 on the equal sides offsets, wheels 1 and 2 free" was searched on its own.

- `20261215-bal5a_rich_grid_seq-dcba8693`: 22 values of wheel 1 x 14 values of wheel 2 (one per plateau found in stage 3), 308 combinations x 200 sequential games (seed 51). Interference was 13 to 22 percent in every cell: it comes from wheels 3, 4 and 5 and hardly depends on wheels 1 and 2. 70 cells had a side share within 3.5 points and a first mover share within 6.
- `20261215-bal5b_rich_pipe-a54b5fec`: the 40 richest of those, 100 games per pipeline pair (seed 52).
- `20261215-bal5c_rich_semifinal_pipe-a75ac553`, `20261215-bal5c_rich_semifinal_seq-2121f3d3`: 8 combinations, 300 games per pipeline pair and 600 sequential (seed 53).
- `20261215-bal5d_rich_confirm_seed54-4fa28799` (with `--verify`: 10000 games, 0 differences) and `20261215-bal5d_rich_confirm_seed55-fc1584d6`: two finalists, five pairs x 1000 games each, fresh seeds; `20261215-bal5d_rich_robust_eps005-11ee8580`, `20261215-bal5d_rich_robust_eps02-70b509f4`, `20261215-bal5d_rich_robust_look1-5162beee`: robustness.

`88,6.4,0,9.4,43.6` passed in every pair and both seeds. `76,36.4,0,9.4,43.6`, the richer of the two (46 percent interference for pipeline), did not (sequential 46.5, hunter 43.5).

## Robustness (D)

One run of 1000 games per pair for every condition, each with its own seed; the two confirmation seeds are repeated here for comparison. Mixed pools 2000 games.

| side offsets | condition | sequential vs sequential | pipeline vs pipeline | mixed | first mover: seq, pipe | worst distance from 50 |
|---|---|---|---|---|---|---|
| `88,6.4,0,9.4,43.6` | seed A (epsilon 0.1, lookahead 2) | 48.2% [45.1, 51.3] | 48.1% [45.0, 51.2] | 51.8% [49.7, 54.0] | 50.2%, 50.5% | 1.9 |
| `88,6.4,0,9.4,43.6` | seed B | 51.4% [48.3, 54.5] | 50.3% [47.2, 53.4] | 50.6% [48.5, 52.8] | 51.6%, 47.7% | 1.4 |
| `88,6.4,0,9.4,43.6` | epsilon 0.05 | 49.0% [45.9, 52.1] | 48.2% [45.1, 51.3] | 48.2% [46.1, 50.4] | 50.0%, 41.0% | 1.8 |
| `88,6.4,0,9.4,43.6` | epsilon 0.2 | 57.5% [54.4, 60.5] | 48.5% [45.4, 51.6] | 52.0% [49.9, 54.2] | 51.5%, 49.3% | 7.5 |
| `88,6.4,0,9.4,43.6` | pipeline lookahead 1 | 52.9% [49.8, 56.0] | 47.2% [44.1, 50.3] | 48.9% [46.8, 51.1] | 52.9%, 49.8% | 2.9 |
| `93,4,60,75,28` | seed A (epsilon 0.1, lookahead 2) | 51.1% [48.0, 54.2] | 48.4% [45.3, 51.5] | 50.5% [48.3, 52.7] | 46.5%, 48.2% | 1.6 |
| `93,4,60,75,28` | seed B | 48.3% [45.2, 51.4] | 50.4% [47.3, 53.5] | 51.3% [49.2, 53.5] | 49.7%, 47.8% | 1.7 |
| `93,4,60,75,28` | epsilon 0.05 | 53.7% [50.6, 56.8] | 45.0% [41.9, 48.1] | 52.4% [50.2, 54.6] | 48.1%, 48.6% | 5.0 |
| `93,4,60,75,28` | epsilon 0.2 | 47.7% [44.6, 50.8] | 50.1% [47.0, 53.2] | 50.0% [47.8, 52.2] | 49.9%, 49.3% | 2.3 |
| `93,4,60,75,28` | pipeline lookahead 1 | 51.7% [48.6, 54.8] | 48.8% [45.7, 51.9] | 50.9% [48.8, 53.1] | 48.9%, 49.0% | 1.7 |
| `104,41,73,22,18` | seed A (epsilon 0.1, lookahead 2) | 50.4% [47.3, 53.5] | 49.4% [46.3, 52.5] | 51.0% [48.8, 53.2] | 52.8%, 48.6% | 1.0 |
| `104,41,73,22,18` | seed B | 49.5% [46.4, 52.6] | 50.4% [47.3, 53.5] | 52.4% [50.3, 54.6] | 52.1%, 49.8% | 2.4 |
| `104,41,73,22,18` | epsilon 0.05 | 49.5% [46.4, 52.6] | 49.6% [46.5, 52.7] | 54.5% [52.3, 56.7] | 55.1%, 41.2% | 4.5 |
| `104,41,73,22,18` | epsilon 0.2 | 51.4% [48.3, 54.5] | 49.2% [46.1, 52.3] | 48.4% [46.2, 50.6] | 51.6%, 49.8% | 1.6 |
| `104,41,73,22,18` | pipeline lookahead 1 | 52.0% [48.9, 55.1] | 41.0% [38.0, 44.1] | 49.5% [47.3, 51.6] | 54.8%, 51.8% | 9.0 |
| `76,36.4,0,9.4,43.6` | seed A (epsilon 0.1, lookahead 2) | 46.3% [43.2, 49.4] | 51.9% [48.8, 54.9] | 51.8% [49.6, 54.0] | 54.9%, 54.7% | 3.7 |
| `76,36.4,0,9.4,43.6` | seed B | 46.6% [43.5, 49.7] | 48.3% [45.2, 51.4] | 50.5% [48.3, 52.7] | 53.0%, 52.9% | 3.4 |
| `76,36.4,0,9.4,43.6` | epsilon 0.05 | 44.5% [41.4, 47.6] | 51.5% [48.4, 54.6] | 51.4% [49.2, 53.6] | 54.5%, 54.7% | 5.5 |
| `76,36.4,0,9.4,43.6` | epsilon 0.2 | 49.2% [46.1, 52.3] | 44.8% [41.7, 47.9] | 47.1% [45.0, 49.3] | 53.0%, 51.6% | 5.2 |
| `76,36.4,0,9.4,43.6` | pipeline lookahead 1 | 45.8% [42.7, 48.9] | 47.4% [44.3, 50.5] | 51.7% [49.6, 53.9] | 55.4%, 51.2% | 4.2 |
| `52,24.4,0,9.4,43.6` | seed A (epsilon 0.1, lookahead 2) | 54.8% [51.7, 57.9] | 55.4% [52.3, 58.5] | 49.8% [47.6, 52.0] | 54.6%, 49.6% | 5.4 |
| `52,24.4,0,9.4,43.6` | seed B | 53.7% [50.6, 56.8] | 49.8% [46.7, 52.9] | 50.4% [48.3, 52.6] | 55.7%, 50.2% | 3.7 |
| `52,24.4,0,9.4,43.6` | epsilon 0.05 | 52.5% [49.4, 55.6] | 54.6% [51.5, 57.7] | 46.1% [43.9, 48.2] | 53.9%, 47.6% | 4.6 |
| `52,24.4,0,9.4,43.6` | epsilon 0.2 | 50.8% [47.7, 53.9] | 54.9% [51.8, 58.0] | 52.2% [50.0, 54.4] | 52.6%, 50.7% | 4.9 |
| `52,24.4,0,9.4,43.6` | pipeline lookahead 1 | 53.0% [49.9, 56.1] | 54.4% [51.3, 57.5] | 49.5% [47.3, 51.6] | 52.4%, 50.8% | 4.4 |
| `88,24.4,0,9.4,43.6` | seed A (epsilon 0.1, lookahead 2) | 54.2% [51.1, 57.3] | 54.1% [51.0, 57.2] | 46.2% [44.0, 48.3] | 49.0%, 48.7% | 4.2 |
| `88,24.4,0,9.4,43.6` | seed B | 53.6% [50.5, 56.7] | 55.2% [52.1, 58.3] | 47.9% [45.7, 50.0] | 49.4%, 48.4% | 5.2 |
| `88,24.4,0,9.4,43.6` | epsilon 0.05 | 52.8% [49.7, 55.9] | 54.7% [51.6, 57.8] | 44.9% [42.7, 47.0] | 50.2%, 45.3% | 5.1 |
| `88,24.4,0,9.4,43.6` | epsilon 0.2 | 53.5% [50.4, 56.6] | 51.0% [47.9, 54.1] | 50.2% [48.0, 52.4] | 48.1%, 50.8% | 3.5 |
| `88,24.4,0,9.4,43.6` | pipeline lookahead 1 | 53.5% [50.4, 56.6] | 53.9% [50.8, 57.0] | 45.5% [43.3, 47.7] | 52.9%, 53.3% | 4.5 |
| `155,33.4,0,9.4,43.6` | seed A (epsilon 0.1, lookahead 2) | 48.2% [45.1, 51.3] | 51.1% [48.0, 54.2] | 50.9% [48.7, 53.1] | 56.6%, 50.5% | 1.8 |
| `155,33.4,0,9.4,43.6` | seed B | 49.0% [45.9, 52.1] | 51.5% [48.4, 54.6] | 51.9% [49.7, 54.1] | 54.8%, 51.1% | 1.9 |
| `155,33.4,0,9.4,43.6` | epsilon 0.05 | 56.8% [53.7, 59.8] | 52.5% [49.4, 55.6] | 53.8% [51.6, 56.0] | 58.4%, 52.5% | 6.8 |
| `155,33.4,0,9.4,43.6` | epsilon 0.2 | 44.6% [41.5, 47.7] | 44.6% [41.5, 47.7] | 49.1% [46.9, 51.3] | 55.0%, 52.6% | 5.4 |
| `155,33.4,0,9.4,43.6` | pipeline lookahead 1 | 49.5% [46.4, 52.6] | 49.6% [46.6, 52.7] | 52.8% [50.6, 54.9] | 54.7%, 50.5% | 2.7 |


- With a different run seed (seed A against seed B) every finalist gave the same picture within the intervals.
- No finalist is within 3 points in all five conditions. `88,6.4,0,9.4,43.6` fails one of five (epsilon 0.2, sequential vs sequential 57.5%), `93,4,60,75,28` fails one (epsilon 0.05, pipeline vs pipeline 45.0% and sequential 53.7%), `104,41,73,22,18` fails two.
- Caution on reading single cells: the table has 105 side shares, each with an interval of +/- 3 points (+/- 2.2 for mixed), so a few cells beyond 3 points are expected by chance even for a perfectly balanced geometry. Shares of 57.5 or 41.0 are not chance.
- The first mover share of pipeline vs pipeline drops to 41 percent at epsilon 0.05 for `88,6.4,...` and `104,41,...` (a second mover advantage when the policy plays almost without noise), as the first findings saw for the placeholder offsets.
- The balance is a property of a geometry together with a way of playing. A change in how much a policy plays at random moves the side share by more than the 3 point target on at least one pair for every finalist.

## Fairness against interference: the frontier (C)

Confirmed points (2000 games per pair). Fairness: worst distance of the side share from 50 over sequential, pipeline, mixed and hunter. Interference: plain mean of the rates of sequential vs sequential, pipeline vs pipeline and the mixed pair.

| side offsets | worst distance from 50 (with hunter) | without hunter | interference | first mover, worst distance | twin games (loser one chip short): sequential, pipeline | on the frontier |
|---|---|---|---|---|---|---|
| `93,4,60,75,28` | 2.2 | 0.9 | 9.7% | 2.0 | 64%, 40% | no (beaten on both counts by the next) |
| `88,6.4,0,9.4,43.6` | 1.2 | 1.2 | 21.4% | 1.6 | 70%, 50% | yes |
| `104,41,73,22,18` | 3.2 | 1.7 | 16.5% | 3.8 | 64%, 42% | no |
| `52,24.4,0,9.4,43.6` | 4.2 | 4.2 | 30.2% | 5.1 | 61%, 62% | yes |
| `88,24.4,0,9.4,43.6` | 4.6 | 4.6 | 30.4% | 4.4 | 60%, 61% | yes |
| `76,36.4,0,9.4,43.6` | 6.5 | 3.5 | 32.0% | 3.9 | 62%, 62% | no (beaten on both counts by the next) |
| `155,33.4,0,9.4,43.6` | 5.5 | 1.4 | 37.8% | 5.7 | 51%, 88% | yes (without hunter it also beats the two at 30 percent, but see its first mover share and its twin games) |
| equal sides `70,33.4,0,9.4,43.6` | 0 by symmetry | 0 | 58 to 63% for sequential (first findings) | 0 by symmetry | 100% | yes, but degenerate |

The same frontier on the screening data (`screening_merged.csv`, the 113 combinations with at least 300 sequential and 100 pipeline games and both mixed seatings; noisy and selected, so the distances are too small): worst distance 1.6 at 9.3% interference (`54,102,67,33,22`), 2.2 to 2.3 at 16.7% (`104,41,73,22,18` and a neighbour), 2.5 at 22.0% (`88,6.4,0,9.4,43.6`), 2.5 at 30.3% (`88,24.4,0,9.4,43.6`, which the confirmation put at 4.6), 2.6 at 36.8% (`155,33.4,0,9.4,43.6`), 2.7 at 61.3% and 5.3 at 62.9% (`70,33.4,87,9.4,43.6` and `70,33.4,169,9.4,43.6`: only wheel 3 off the equal sides, twin games in 99 to 100 percent of the full tray games).

What this says:

- **The richest geometries are the symmetric-like ones, and they are degenerate.** With equal sides, or with only wheel 3 moved away from them, both players hold nearly the same position all game: 58 to 63 percent of turns move an opponent chip, the game is fair by symmetry, and the loser is exactly one chip short in 99 to 100 percent of the games that end with a full tray. That is a twin game, not a contest.
- **Interference comes from wheels 3, 4 and 5 being aligned between the two sides.** With those three on the equal sides offsets and wheels 1 and 2 away from them, sequential has 13 to 22 percent interference whatever wheels 1 and 2 are (stage 5a), about twice the 10 percent of a random geometry, and the games are not twins for sequential (the loser is one chip short in 60 to 70 percent of the full tray games, against 54 to 58 percent for random geometries).
- **Between about 20 and 30 percent interference the search lost fairness.** At 21 percent one confirmed geometry is within 1.2 points in all pairs. The candidates at 30 percent and more came out 4 to 6 points off in at least one pair, or with a first mover effect of 5 points, or (pipeline on `155,33.4,...`) as twin games in 88 percent of the full tray games.
- The more interference, the closer the styles: pipeline beats sequential 81 to 84 percent of the time on `balanced_1` and 93 to 95 percent on `balanced_2`; on `155,33.4,...` only 53 to 56 percent. A likely reason is that the slower player's chips ride on the faster player's turns; this was not examined further.
- Forced wrong order endings (a turn drops an opponent chip out of order) are 10 to 34 percent of pipeline games and 24 to 61 percent of hunter games on the finalists, and below 1 percent for sequential. The lowest interference geometry (`93,4,60,75,28`) has the most of them for hunter (61 percent): there, interaction is mostly the hunt in wheel 5.

## What the search did not achieve

- No geometry is fair for every pair in every robustness condition (see above).
- Nothing above about 22 percent interference passed the 3 point target in the confirmation.
- The 3 point target is met by point estimates; the sample cannot prove it (intervals of +/- 2.2 points at 2000 games).
- Hunter was not part of the screening (too slow for it), only of the confirmation. `balanced_3` and `76,36.4,...` fail on it.
- The search covers a tiny part of the space: 2373 of the about 50 thousand million whole degree combinations, 1100 of them random. Better geometries surely exist. The structured families (partial mirrors) were sampled far more densely than the rest.
- Only the starting order 1-2-3-4-5 was played. The other two orders do not finish with these policies (first findings, section e).
- The robustness conditions change both players together. Unequal settings (for example a noisy player against a careful one of the same policy) were not played, nor other policy parameters (beam, weights).
- The mixed pairs with hunter (hunter against pipeline or sequential, both seatings) were not played.

## Recommendations

1. For play testing with people, try `balanced_1` (`88,6.4,0,9.4,43.6`) first: the only candidate that is balanced in every pair played and both seeds, with about twice the usual interference. Its weak spot is noisy one-chip-at-a-time play (epsilon 0.2: 57.5% for side 1).
2. `balanced_2` (`93,4,60,75,28`) is the control: as fair, but a plain race with little interference. Playing both should show whether the extra interference of `balanced_1` is felt at the table.
3. `balanced_3` is a second geometry away from the equal sides; its balance did not hold for hunter nor with lookahead 1. Keep it for comparison only.
4. The default preset was left as it is (`diagram_3` with the placeholder offsets, which give sequential 14 percent on side 1). Making `balanced_1` the default is the owner's call.
5. Treat the offsets as exact values. One degree on wheel 4 or 5 can move the side share by 20 points and more. Any later change of the key step, the slot width, the start angles or the chute and tray angles needs a new search; the tools are in place (`--combos`, `tools/lab/balance.js`).
6. If more richness is wanted, the place to look is the family with wheels 3, 4 and 5 on the equal sides offsets, with a finer and larger search over wheels 1 and 2 (stage 5a used one value per plateau), and a screen that includes hunter and two epsilon values from the start, so that robustness is selected for instead of checked afterwards.

## Compute

27 runs, 622260 games, 7016 seconds of lab time (117 minutes) on 4 CPUs with 4 worker threads, between 09:16 and 11:24 UTC on 15 December 2026. Sequential vs sequential ran at 173 to 233 games per second, the runs with pipeline or hunter at 33 to 80 (225 to 267 with lookahead 1). New data on `lab-data`: see the run table.

| run | games | seconds | options (after `npm run lab --`) |
|---|---|---|---|
| `20261215-bal1_screen_seq-9298f0ed` | 96740 | 560 | `--label bal1_screen_seq --combos s1.txt (s1_random + s1_partial + s1_near) --games 60 --seed 11 --sample-rate 0.01 --log-first 20 --no-forced-logs` |
| `20261215-bal1b_screen_seq-1597e4d0` | 71160 | 397 | `--label bal1b_screen_seq --combos s1b.txt --games 120 --seed 12 --null-games 0 --sample-rate 0.01 --log-first 20 --no-forced-logs` |
| `20261215-bal2a_screen_pipe-9244c3c3` | 16350 | 491 | `--label bal2a_screen_pipe --combos s2a.txt --games 50 --seed 21 --null-games 0 --pairs pipeline:pipeline --sample-rate 0.01 --log-first 20 --no-forced-logs` |
| `20261215-bal2b_screen_mixed-85705e08` | 29400 | 627 | `--label bal2b_screen_mixed --combos s2b.txt --games 50 --seed 22 --null-games 0 --pairs pipeline:pipeline,pipeline:sequential,sequential:pipeline --sample-rate 0.01 --log-first 20 --no-forced-logs` |
| `20261215-bal2c_shortlist-55721558` | 18360 | 391 | `--label bal2c_shortlist --combos s2c.txt --games 120 --seed 23 --null-games 0 --pairs pipeline:pipeline,pipeline:sequential,sequential:pipeline --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal2c_shortlist_seq-03d49f3b` | 15300 | 82 | `--label bal2c_shortlist_seq --combos s2c.txt --games 300 --seed 23 --null-games 0 --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal3a_refine_seq-c028152a` | 66450 | 364 | `--label bal3a_refine_seq --combos s3a.txt --games 150 --seed 31 --null-games 0 --sample-rate 0.01 --log-first 20 --no-forced-logs` |
| `20261215-bal3b_refine_pipe-281bf527` | 18300 | 370 | `--label bal3b_refine_pipe --combos s3b.txt --games 100 --seed 32 --null-games 0 --pairs pipeline:pipeline,pipeline:sequential,sequential:pipeline --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal3b_refine_seq-41827eff` | 18300 | 83 | `--label bal3b_refine_seq --combos s3b.txt --games 300 --seed 32 --null-games 0 --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal3c_semifinal_pipe-95541499` | 12600 | 233 | `--label bal3c_semifinal_pipe --combos s3c.txt --games 300 --seed 33 --null-games 0 --pairs pipeline:pipeline,pipeline:sequential,sequential:pipeline --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal3c_semifinal_seq-91213fda` | 8400 | 40 | `--label bal3c_semifinal_seq --combos s3c.txt --games 600 --seed 33 --null-games 0 --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal4_confirm_seed41-394e078a` | 27000 | 820 | `--label bal4_confirm_seed41 --combos final.txt --games 1000 --seed 41 --null-games 1000 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline,hunter:hunter --verify` |
| `20261215-bal4_confirm_seed42-77da68e7` | 25000 | 450 | `--label bal4_confirm_seed42 --combos final.txt --games 1000 --seed 42 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline,hunter:hunter --log-first 20 --no-forced-logs` |
| `20261215-bal4_robust_eps005-bb299a8e` | 20000 | 306 | `--label bal4_robust_eps005 --combos final.txt --games 1000 --seed 43 --epsilon 0.05 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline --log-first 20 --no-forced-logs` |
| `20261215-bal4_robust_eps02-7c94e8d0` | 20000 | 303 | `--label bal4_robust_eps02 --combos final.txt --games 1000 --seed 44 --epsilon 0.2 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline --log-first 20 --no-forced-logs` |
| `20261215-bal4_robust_look1-c0787aa0` | 20000 | 89 | `--label bal4_robust_look1 --combos final.txt --games 1000 --seed 45 --lookahead 1 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline --log-first 20 --no-forced-logs` |
| `20261215-bal5a_rich_grid_seq-dcba8693` | 61600 | 265 | `--label bal5a_rich_grid_seq --combos s5a.txt --games 200 --seed 51 --null-games 0 --sample-rate 0.01 --log-first 20 --no-forced-logs` |
| `20261215-bal5b_rich_pipe-a54b5fec` | 12000 | 243 | `--label bal5b_rich_pipe --combos s5b.txt --games 100 --seed 52 --null-games 0 --pairs pipeline:pipeline,pipeline:sequential,sequential:pipeline --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal5c_rich_semifinal_pipe-a75ac553` | 7200 | 137 | `--label bal5c_rich_semifinal_pipe --combos s5c.txt --games 300 --seed 53 --null-games 0 --pairs pipeline:pipeline,pipeline:sequential,sequential:pipeline --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal5c_rich_semifinal_seq-2121f3d3` | 4800 | 25 | `--label bal5c_rich_semifinal_seq --combos s5c.txt --games 600 --seed 53 --null-games 0 --sample-rate 0.02 --log-first 20 --no-forced-logs` |
| `20261215-bal5d_rich_confirm_seed54-4fa28799` | 10000 | 295 | `--label bal5d_rich_confirm_seed54 --combos final5.txt --games 1000 --seed 54 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline,hunter:hunter --verify` |
| `20261215-bal5d_rich_confirm_seed55-fc1584d6` | 10000 | 150 | `--label bal5d_rich_confirm_seed55 --combos final5.txt --games 1000 --seed 55 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline,hunter:hunter --log-first 20 --no-forced-logs` |
| `20261215-bal5d_rich_robust_eps005-11ee8580` | 8000 | 100 | `--label bal5d_rich_robust_eps005 --combos final5.txt --games 1000 --seed 56 --epsilon 0.05 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline --log-first 20 --no-forced-logs` |
| `20261215-bal5d_rich_robust_eps02-70b509f4` | 8000 | 120 | `--label bal5d_rich_robust_eps02 --combos final5.txt --games 1000 --seed 57 --epsilon 0.2 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline --log-first 20 --no-forced-logs` |
| `20261215-bal5d_rich_robust_look1-5162beee` | 8000 | 30 | `--label bal5d_rich_robust_look1 --combos final5.txt --games 1000 --seed 58 --lookahead 1 --null-games 0 --pairs sequential:sequential,pipeline:pipeline,pipeline:sequential,sequential:pipeline --log-first 20 --no-forced-logs` |
| `20261215-bal5e_shifts_seq-0a387e52` | 9300 | 43 | `--label bal5e_shifts_seq --combos s5e.txt --games 300 --seed 59 --null-games 0 --sample-rate 0.01 --log-first 20 --no-forced-logs` |

Combination lists are in `lists/`. The stage 3 lists were made with `node tools/lab/balance.js gen shifts`, `gen star --deltas 2,4` and `gen wheel`; the stage 1 lists with `gen random --count 1100 --seed 101`, `gen partial --count 8 --seed 102` and `gen near --count 260 --reach 12 --seed 103`. The selections between the stages (thresholds given above) were made from the merged files with small throwaway scripts; `s2c.txt`, `s3b.txt`, `s3c.txt`, `s5a.txt`, `s5c.txt` and the two finalist lists were put together by hand from the tables.

Lab code versions: stage 1 ran on commit 55e003f, the later stages on 1219ce0 (with uncommitted test and documentation edits, no change to the simulator or the policies); each run's `manifest.json` has its commit.
