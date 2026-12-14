# Lab run 20261214-d_grid20_sample_seq-fc8b5270

60800 games in 420.5 s (144.6 games per second, 4 workers). Seed 3, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Null experiment (both sides equal, sequential vs sequential)

| preset | games | stalled | player 1 share of decided | allowed distance from 50% | first mover wins | verdict |
|---|---|---|---|---|---|---|
| `best_estimate@mirror` | 400 | 0 | 51.5% | +/- 8.2 points | 45.5% [40.7, 50.4] | PASS |
| `diagram_3@mirror` | 400 | 0 | 46.0% | +/- 8.2 points | 51.0% [46.1, 55.9] | PASS |

## Sweep of the side offsets (grid step 20 degrees, 300 of 19440 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (300 presets, 200 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 9.5% | 24.5% | 36.5% | 51.5% | 66.5% | 77.0% | 95.5% |
| interference rate | 6.9% | 8.4% | 9.2% | 10.3% | 11.4% | 12.5% | 15.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 19.7%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=20,0,160,60,20` | 200 | 50.0% [43.1, 56.9] | 48.0% | 8.6% | 0.0% |
| `diagram_3@o=100,20,40,80,0` | 200 | 50.0% [43.1, 56.9] | 44.0% | 10.0% | 0.0% |
| `diagram_3@o=240,80,160,60,40` | 200 | 50.0% [43.1, 56.9] | 48.0% | 13.7% | 0.0% |

Breakdown by wheel: plain means over all presets that share the value. Each cell rests on the number of presets and games shown; with few presets per cell the means are noisy.

#### Wheel 1

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 14 | 2800 | +0.5 | +1.1 | 9.4% | 0.533 |
| 20 | 20 | 4000 | -5.6 | +0.7 | 9.3% | 0.532 |
| 40 | 15 | 3000 | +0.9 | -0.0 | 9.2% | 0.527 |
| 60 | 12 | 2400 | +0.7 | +0.7 | 11.1% | 0.539 |
| 80 | 13 | 2600 | +6.1 | -0.5 | 11.6% | 0.533 |
| 100 | 16 | 3200 | +4.6 | -2.9 | 9.6% | 0.521 |
| 120 | 14 | 2800 | +5.7 | +0.1 | 8.5% | 0.521 |
| 140 | 15 | 3000 | +2.6 | +4.8 | 9.7% | 0.531 |
| 160 | 19 | 3800 | -13.6 | +2.0 | 10.8% | 0.526 |
| 180 | 19 | 3800 | -19.4 | +0.0 | 10.2% | 0.518 |
| 200 | 20 | 4000 | -22.9 | -0.2 | 10.6% | 0.531 |
| 220 | 14 | 2800 | -5.6 | +3.4 | 11.9% | 0.528 |
| 240 | 22 | 4400 | +0.6 | -0.2 | 11.5% | 0.515 |
| 260 | 20 | 4000 | +7.1 | -2.1 | 11.6% | 0.509 |
| 280 | 11 | 2200 | +7.5 | -3.0 | 11.3% | 0.507 |
| 300 | 27 | 5400 | +27.2 | +0.0 | 10.2% | 0.523 |
| 320 | 10 | 2000 | +19.3 | -0.1 | 9.7% | 0.519 |
| 340 | 19 | 3800 | +14.2 | +0.0 | 9.8% | 0.519 |

Variance of the preset side share explained by this wheel alone: 45.8% (a wheel without effect gives about 5.7% by chance), F = 14.0, spread of the means 50.1 points. Visible effect.

#### Wheel 2

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 52 | 10400 | +9.1 | +0.3 | 10.4% | 0.524 |
| 20 | 49 | 9800 | +10.0 | +1.7 | 11.2% | 0.542 |
| 40 | 48 | 9600 | -4.6 | +2.5 | 11.1% | 0.540 |
| 60 | 48 | 9600 | -1.8 | -0.7 | 10.3% | 0.525 |
| 80 | 51 | 10200 | -0.5 | -1.3 | 9.7% | 0.508 |
| 100 | 52 | 10400 | -3.4 | -1.1 | 9.4% | 0.506 |

Variance of the preset side share explained by this wheel alone: 9.0% (a wheel without effect gives about 1.7% by chance), F = 5.8, spread of the means 14.6 points. Visible effect.

#### Wheel 3

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 37 | 7400 | +0.9 | -0.2 | 11.5% | 0.531 |
| 20 | 38 | 7600 | +7.0 | +0.0 | 10.4% | 0.525 |
| 40 | 27 | 5400 | +0.8 | -0.2 | 9.8% | 0.522 |
| 60 | 33 | 6600 | -1.0 | -0.1 | 10.4% | 0.524 |
| 80 | 30 | 6000 | +0.9 | +1.7 | 9.8% | 0.527 |
| 100 | 42 | 8400 | +0.7 | +0.9 | 10.4% | 0.524 |
| 120 | 34 | 6800 | +3.2 | +0.5 | 9.9% | 0.523 |
| 140 | 30 | 6000 | -5.9 | -0.2 | 10.4% | 0.519 |
| 160 | 29 | 5800 | +6.3 | -0.9 | 10.1% | 0.516 |

Variance of the preset side share explained by this wheel alone: 3.4% (a wheel without effect gives about 2.7% by chance), F = 1.3, spread of the means 12.9 points. NO VISIBLE EFFECT at this sample size.

#### Wheel 4

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 55 | 11000 | -4.4 | -0.4 | 10.3% | 0.518 |
| 20 | 59 | 11800 | +11.6 | +0.3 | 10.7% | 0.531 |
| 40 | 65 | 13000 | +4.2 | +0.5 | 10.3% | 0.515 |
| 60 | 62 | 12400 | +7.3 | +0.4 | 10.1% | 0.521 |
| 80 | 59 | 11800 | -12.0 | +0.1 | 10.3% | 0.533 |

Variance of the preset side share explained by this wheel alone: 18.7% (a wheel without effect gives about 1.3% by chance), F = 17.0, spread of the means 23.6 points. Visible effect.

#### Wheel 5

| side offset | presets | games | side bias (points) | first mover effect (points) | interference rate | own chip hops per turn |
|---|---|---|---|---|---|---|
| 0 | 76 | 15200 | +4.8 | -0.4 | 9.9% | 0.529 |
| 20 | 73 | 14600 | -11.1 | +0.4 | 10.0% | 0.531 |
| 40 | 77 | 15400 | -1.4 | +0.9 | 11.4% | 0.508 |
| 60 | 74 | 14800 | +13.6 | -0.0 | 10.0% | 0.527 |

Variance of the preset side share explained by this wheel alone: 21.0% (a wheel without effect gives about 1.0% by chance), F = 26.3, spread of the means 24.7 points. Visible effect.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 47.0% [40.2, 53.9] | 53.0% [46.1, 59.8] | 0.0% [0.0, 1.9] | 47.0% [40.2, 53.9] |
| player 2 | 200 | 56.0% [49.1, 62.7] | 44.0% [37.3, 50.9] | 0.0% [0.0, 1.9] | 44.0% [37.3, 50.9] |
| both | 400 | 51.5% [46.6, 56.4] | 48.5% [43.6, 53.4] | 0.0% [0.0, 1.0] | 45.5% [40.7, 50.4] |

Player 1 share of the decided games: 51.5% [46.6, 56.4] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 206 | 194 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 42.6 | 13.4 | 0.591 | 0.591 | 0.0% | 57.9% |
| player 2 | sequential | 42.6 | 13.2 | 0.588 | 0.588 | 0.1% | 57.6% |

Length: mean 85.2 turns (median 85), mean 1136 key steps. Interference rate (turns that moved an opponent chip): 57.7%.
Sampled positions: 1677. Garble opportunity: 0.0% [0.0, 0.2]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: sequential (player 1) vs sequential (player 2), preset `diagram_3@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 47.0% [40.2, 53.9] | 53.0% [46.1, 59.8] | 0.0% [0.0, 1.9] | 47.0% [40.2, 53.9] |
| player 2 | 200 | 45.0% [38.3, 51.9] | 55.0% [48.1, 61.7] | 0.0% [0.0, 1.9] | 55.0% [48.1, 61.7] |
| both | 400 | 46.0% [41.2, 50.9] | 54.0% [49.1, 58.8] | 0.0% [0.0, 1.0] | 51.0% [46.1, 55.9] |

Player 1 share of the decided games: 46.0% [41.2, 50.9] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 184 | 216 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 39.0 | 14.4 | 0.645 | 0.645 | 0.1% | 63.3% |
| player 2 | sequential | 39.1 | 14.2 | 0.643 | 0.643 | 0.1% | 62.8% |

Length: mean 78.1 turns (median 78), mean 1120 key steps. Interference rate (turns that moved an opponent chip): 63.1%.
Sampled positions: 1527. Garble opportunity: 0.0% [0.0, 0.3]. Zugzwang: 0.0% [0.0, 0.3].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

