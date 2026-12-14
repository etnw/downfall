# Lab run 20261214-d_grid60_pipe-c5de0fb2

15200 games in 590.5 s (25.7 games per second, 4 workers). Seed 1, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Null experiment (both sides equal, sequential vs sequential)

| preset | games | stalled | player 1 share of decided | allowed distance from 50% | first mover wins | verdict |
|---|---|---|---|---|---|---|
| `best_estimate@mirror` | 400 | 0 | 48.3% | +/- 8.2 points | 49.8% [44.9, 54.6] | PASS |
| `diagram_3@mirror` | 400 | 0 | 46.3% | +/- 8.2 points | 54.8% [49.9, 59.6] | PASS |

## Sweep of the side offsets (grid step 60 degrees, 144 of 144 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (144 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 37.0% | 49.0% | 59.0% | 65.0% | 73.0% | 81.0% | 88.0% |
| interference rate | 6.4% | 7.5% | 9.2% | 10.2% | 11.9% | 12.9% | 15.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 10.4%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=240,0,0,0,0` | 100 | 50.0% [40.4, 59.6] | 46.0% | 12.5% | 0.0% |
| `diagram_3@o=240,0,120,0,0` | 100 | 50.0% [40.4, 59.6] | 38.0% | 10.2% | 0.0% |
| `diagram_3@o=120,60,60,0,60` | 100 | 49.0% [39.4, 58.7] | 35.0% | 10.1% | 0.0% |

Breakdown by wheel: plain means over all presets that share the value. Each cell rests on the number of presets and games shown; with few presets per cell the means are noisy.

#### Wheel 1

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 24 | 2400 | +7.3 | -2.6 | 12.1% | 0.797 |
| 60 | 24 | 2400 | +15.6 | -2.5 | 9.6% | 0.806 |
| 120 | 24 | 2400 | +13.8 | -10.6 | 9.5% | 0.804 |
| 180 | 24 | 2400 | +17.2 | -7.3 | 9.1% | 0.804 |
| 240 | 24 | 2400 | +12.3 | -7.3 | 10.0% | 0.805 |
| 300 | 24 | 2400 | +24.3 | -5.2 | 12.1% | 0.808 |

Variance of the preset side share explained by this wheel alone: 20.4% (a wheel without effect gives about 3.5% by chance), F = 7.1, spread of the means 17.0 points. Visible effect.

#### Wheel 2

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 72 | 7200 | +17.1 | -4.5 | 10.6% | 0.802 |
| 60 | 72 | 7200 | +13.1 | -7.4 | 10.2% | 0.807 |

Variance of the preset side share explained by this wheel alone: 3.0% (a wheel without effect gives about 0.7% by chance), F = 4.3, spread of the means 3.9 points. Visible effect.

#### Wheel 3

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 48 | 4800 | +9.6 | -7.1 | 11.9% | 0.805 |
| 60 | 48 | 4800 | +17.3 | -5.6 | 9.6% | 0.805 |
| 120 | 48 | 4800 | +18.4 | -5.1 | 9.6% | 0.802 |

Variance of the preset side share explained by this wheel alone: 11.6% (a wheel without effect gives about 1.4% by chance), F = 9.3, spread of the means 8.8 points. Visible effect.

#### Wheel 4

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 72 | 7200 | +8.4 | -7.8 | 11.3% | 0.802 |
| 60 | 72 | 7200 | +21.8 | -4.0 | 9.4% | 0.807 |

Variance of the preset side share explained by this wheel alone: 34.3% (a wheel without effect gives about 0.7% by chance), F = 74.0, spread of the means 13.3 points. Visible effect.

#### Wheel 5

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 72 | 7200 | +18.6 | -6.3 | 10.2% | 0.813 |
| 60 | 72 | 7200 | +11.7 | -5.5 | 10.6% | 0.795 |

Variance of the preset side share explained by this wheel alone: 9.2% (a wheel without effect gives about 0.7% by chance), F = 14.3, spread of the means 6.9 points. Visible effect.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 48.0% [41.2, 54.9] | 52.0% [45.1, 58.8] | 0.0% [0.0, 1.9] | 48.0% [41.2, 54.9] |
| player 2 | 200 | 48.5% [41.7, 55.4] | 51.5% [44.6, 58.3] | 0.0% [0.0, 1.9] | 51.5% [44.6, 58.3] |
| both | 400 | 48.3% [43.4, 53.1] | 51.7% [46.9, 56.6] | 0.0% [0.0, 1.0] | 49.8% [44.9, 54.6] |

Player 1 share of the decided games: 48.3% [43.4, 53.1] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 193 | 207 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 42.6 | 13.1 | 0.589 | 0.589 | 0.1% | 57.7% |
| player 2 | sequential | 42.6 | 13.3 | 0.589 | 0.589 | 0.1% | 57.6% |

Length: mean 85.3 turns (median 85), mean 1128 key steps. Interference rate (turns that moved an opponent chip): 57.7%.
Sampled positions: 1658. Garble opportunity: 0.0% [0.0, 0.2]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: sequential (player 1) vs sequential (player 2), preset `diagram_3@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 51.0% [44.1, 57.8] | 49.0% [42.2, 55.9] | 0.0% [0.0, 1.9] | 51.0% [44.1, 57.8] |
| player 2 | 200 | 41.5% [34.9, 48.4] | 58.5% [51.6, 65.1] | 0.0% [0.0, 1.9] | 58.5% [51.6, 65.1] |
| both | 400 | 46.3% [41.4, 51.1] | 53.8% [48.9, 58.6] | 0.0% [0.0, 1.0] | 54.8% [49.9, 59.6] |

Player 1 share of the decided games: 46.3% [41.4, 51.1] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 185 | 215 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 39.1 | 14.2 | 0.649 | 0.649 | 0.1% | 63.7% |
| player 2 | sequential | 39.1 | 14.3 | 0.637 | 0.637 | 0.1% | 62.3% |

Length: mean 78.2 turns (median 78), mean 1114 key steps. Interference rate (turns that moved an opponent chip): 63.0%.
Sampled positions: 1514. Garble opportunity: 0.0% [0.0, 0.3]. Zugzwang: 0.0% [0.0, 0.3].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

