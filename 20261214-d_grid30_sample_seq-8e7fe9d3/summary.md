# Lab run 20261214-d_grid30_sample_seq-8e7fe9d3

60800 games in 391.1 s (155.5 games per second, 4 workers). Seed 2, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Null experiment (both sides equal, sequential vs sequential)

| preset | games | stalled | player 1 share of decided | allowed distance from 50% | first mover wins | verdict |
|---|---|---|---|---|---|---|
| `best_estimate@mirror` | 400 | 0 | 52.3% | +/- 8.2 points | 48.3% [43.4, 53.1] | PASS |
| `diagram_3@mirror` | 400 | 0 | 46.3% | +/- 8.2 points | 56.3% [51.4, 61.0] | PASS |

## Sweep of the side offsets (grid step 30 degrees, 300 of 2592 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (300 presets, 200 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 7.5% | 34.5% | 46.5% | 60.0% | 70.0% | 79.5% | 93.0% |
| interference rate | 7.4% | 8.1% | 8.8% | 9.7% | 11.3% | 12.7% | 20.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 17.3%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=180,90,60,30,30` | 200 | 50.0% [43.1, 56.9] | 50.0% | 8.9% | 0.0% |
| `diagram_3@o=240,90,30,30,30` | 200 | 50.0% [43.1, 56.9] | 52.0% | 9.7% | 0.0% |
| `diagram_3@o=0,30,90,30,30` | 200 | 50.5% [43.6, 57.4] | 49.5% | 10.1% | 0.0% |

Breakdown by wheel: plain means over all presets that share the value. Each cell rests on the number of presets and games shown; with few presets per cell the means are noisy.

#### Wheel 1

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 29 | 5800 | +7.2 | -0.5 | 8.9% | 0.524 |
| 30 | 27 | 5400 | +4.8 | -0.1 | 10.0% | 0.525 |
| 60 | 21 | 4200 | +5.5 | +0.1 | 11.8% | 0.542 |
| 90 | 26 | 5200 | +9.3 | -0.2 | 10.5% | 0.531 |
| 120 | 23 | 4600 | +15.0 | -0.6 | 9.7% | 0.532 |
| 150 | 30 | 6000 | +7.3 | +1.4 | 10.1% | 0.526 |
| 180 | 28 | 5600 | -7.2 | +0.8 | 10.7% | 0.531 |
| 210 | 20 | 4000 | -19.7 | +1.6 | 9.8% | 0.525 |
| 240 | 23 | 4600 | +14.4 | +0.3 | 11.2% | 0.508 |
| 270 | 23 | 4600 | +6.7 | -0.7 | 10.9% | 0.516 |
| 300 | 28 | 5600 | +27.1 | -0.7 | 9.7% | 0.521 |
| 330 | 22 | 4400 | +18.8 | +0.2 | 10.3% | 0.527 |

Variance of the preset side share explained by this wheel alone: 42.3% (a wheel without effect gives about 3.7% by chance), F = 19.2, spread of the means 46.8 points. Visible effect.

#### Wheel 2

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 76 | 15200 | +10.5 | -0.4 | 9.6% | 0.524 |
| 30 | 85 | 17000 | +10.6 | +1.8 | 12.5% | 0.555 |
| 60 | 66 | 13200 | +3.9 | -0.7 | 9.2% | 0.515 |
| 90 | 73 | 14600 | +5.0 | -0.5 | 9.3% | 0.503 |

Variance of the preset side share explained by this wheel alone: 3.2% (a wheel without effect gives about 1.0% by chance), F = 3.3, spread of the means 6.8 points. Visible effect.

#### Wheel 3

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 49 | 9800 | +8.3 | +0.4 | 12.0% | 0.531 |
| 30 | 48 | 9600 | +8.6 | +1.2 | 9.8% | 0.516 |
| 60 | 54 | 10800 | +6.3 | -0.2 | 9.8% | 0.527 |
| 90 | 43 | 8600 | +6.8 | -0.6 | 10.0% | 0.529 |
| 120 | 52 | 10400 | +8.0 | +0.5 | 10.2% | 0.531 |
| 150 | 54 | 10800 | +8.4 | -0.5 | 9.9% | 0.520 |

Variance of the preset side share explained by this wheel alone: 0.3% (a wheel without effect gives about 1.7% by chance), F = 0.2, spread of the means 2.3 points. NO VISIBLE EFFECT at this sample size.

#### Wheel 4

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 91 | 18200 | -0.6 | +0.2 | 11.6% | 0.531 |
| 30 | 103 | 20600 | +14.9 | -0.4 | 9.6% | 0.519 |
| 60 | 106 | 21200 | +7.9 | +0.6 | 9.8% | 0.528 |

Variance of the preset side share explained by this wheel alone: 13.1% (a wheel without effect gives about 0.7% by chance), F = 22.3, spread of the means 15.4 points. Visible effect.

#### Wheel 5

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 94 | 18800 | +11.7 | +0.4 | 10.2% | 0.531 |
| 30 | 108 | 21600 | -3.4 | +0.5 | 10.7% | 0.519 |
| 60 | 98 | 19600 | +16.2 | -0.5 | 9.9% | 0.527 |

Variance of the preset side share explained by this wheel alone: 25.1% (a wheel without effect gives about 0.7% by chance), F = 49.7, spread of the means 19.7 points. Visible effect.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 50.5% [43.6, 57.4] | 49.5% [42.6, 56.4] | 0.0% [0.0, 1.9] | 50.5% [43.6, 57.4] |
| player 2 | 200 | 54.0% [47.1, 60.8] | 46.0% [39.2, 52.9] | 0.0% [0.0, 1.9] | 46.0% [39.2, 52.9] |
| both | 400 | 52.3% [47.4, 57.1] | 47.8% [42.9, 52.6] | 0.0% [0.0, 1.0] | 48.3% [43.4, 53.1] |

Player 1 share of the decided games: 52.3% [47.4, 57.1] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 209 | 191 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 42.6 | 13.3 | 0.583 | 0.583 | 0.1% | 57.1% |
| player 2 | sequential | 42.6 | 13.3 | 0.594 | 0.594 | 0.1% | 58.2% |

Length: mean 85.2 turns (median 85), mean 1132 key steps. Interference rate (turns that moved an opponent chip): 57.7%.
Sampled positions: 1628. Garble opportunity: 0.0% [0.0, 0.2]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: sequential (player 1) vs sequential (player 2), preset `diagram_3@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 52.5% [45.6, 59.3] | 47.5% [40.7, 54.4] | 0.0% [0.0, 1.9] | 52.5% [45.6, 59.3] |
| player 2 | 200 | 40.0% [33.5, 46.9] | 60.0% [53.1, 66.5] | 0.0% [0.0, 1.9] | 60.0% [53.1, 66.5] |
| both | 400 | 46.3% [41.4, 51.1] | 53.8% [48.9, 58.6] | 0.0% [0.0, 1.0] | 56.3% [51.4, 61.0] |

Player 1 share of the decided games: 46.3% [41.4, 51.1] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 185 | 215 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 39.1 | 14.2 | 0.642 | 0.642 | 0.1% | 62.9% |
| player 2 | sequential | 39.1 | 14.1 | 0.646 | 0.646 | 0.1% | 63.2% |

Length: mean 78.2 turns (median 78), mean 1106 key steps. Interference rate (turns that moved an opponent chip): 63.1%.
Sampled positions: 1499. Garble opportunity: 0.0% [0.0, 0.3]. Zugzwang: 0.0% [0.0, 0.3].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

