# Lab run 20261215-bal4_confirm_seed41-394e078a

27000 games in 819.7 s (32.9 games per second, 4 workers). Seed 41, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.
Engine check: 27000 games replayed on the real engine, 0 differences.

## Null experiment (both sides equal, sequential vs sequential)

| preset | games | stalled | player 1 share of decided | allowed distance from 50% | first mover wins | verdict |
|---|---|---|---|---|---|---|
| `best_estimate@mirror` | 1000 | 0 | 50.2% | +/- 5.2 points | 49.8% [46.7, 52.9] | PASS |
| `diagram_3@mirror` | 1000 | 0 | 52.1% | +/- 5.2 points | 49.9% [46.8, 53.0] | PASS |

## Sweep of the side offsets (list of 5 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 48.2% | 48.2% | 50.4% | 51.1% | 54.2% | 54.8% | 54.8% |
| interference rate | 9.2% | 9.2% | 10.2% | 18.7% | 19.5% | 20.3% | 20.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,41,73,22,18` | 1000 | 50.4% [47.3, 53.5] | 52.8% | 10.2% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 51.1% [48.0, 54.2] | 46.5% | 9.2% | 0.0% |
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 48.2% [45.1, 51.3] | 56.6% | 20.3% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 48.4% | 48.4% | 49.4% | 51.1% | 54.1% | 55.4% | 55.4% |
| interference rate | 9.5% | 9.5% | 21.7% | 42.8% | 43.5% | 58.9% | 58.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,41,73,22,18` | 1000 | 49.4% [46.3, 52.5] | 48.6% | 21.7% | 0.0% |
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 51.1% [48.0, 54.2] | 50.5% | 58.9% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 48.4% [45.3, 51.5] | 48.2% | 9.5% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 55.1% | 55.1% | 77.9% | 82.7% | 87.2% | 93.7% | 93.7% |
| interference rate | 10.4% | 10.4% | 15.8% | 26.9% | 30.7% | 35.9% | 35.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 55.1% [52.0, 58.2] | 53.7% | 35.9% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 77.9% [75.2, 80.4] | 45.7% | 30.7% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 82.7% [80.2, 84.9] | 51.5% | 26.9% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 7.3% | 7.3% | 14.4% | 14.8% | 16.9% | 46.7% | 46.7% |
| interference rate | 10.6% | 10.6% | 18.9% | 27.3% | 29.7% | 32.7% | 32.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 20.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 46.7% [43.6, 49.8] | 52.7% | 32.7% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 16.9% [14.7, 19.3] | 51.5% | 29.7% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 14.8% [12.7, 17.1] | 51.0% | 18.9% | 0.0% |
### hunter vs hunter, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 45.7% | 45.7% | 51.1% | 51.6% | 52.9% | 56.6% | 56.6% |
| interference rate | 5.3% | 5.3% | 9.3% | 22.0% | 22.0% | 43.4% | 43.4% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 51.1% [48.0, 54.2] | 46.5% | 22.0% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 51.6% [48.5, 54.7] | 45.8% | 22.0% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 52.9% [49.8, 56.0] | 49.9% | 5.3% | 0.0% |
## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate@mirror`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 50.0% [45.6, 54.4] | 50.0% [45.6, 54.4] | 0.0% [0.0, 0.8] | 50.0% [45.6, 54.4] |
| player 2 | 500 | 50.4% [46.0, 54.8] | 49.6% [45.2, 54.0] | 0.0% [0.0, 0.8] | 49.6% [45.2, 54.0] |
| both | 1000 | 50.2% [47.1, 53.3] | 49.8% [46.7, 52.9] | 0.0% [0.0, 0.4] | 49.8% [46.7, 52.9] |

Player 1 share of the decided games: 50.2% [47.1, 53.3] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 502 | 498 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 42.7 | 13.3 | 0.586 | 0.586 | 0.1% | 57.3% |
| player 2 | sequential | 42.7 | 13.3 | 0.590 | 0.590 | 0.0% | 57.8% |

Length: mean 85.4 turns (median 85), mean 1135 key steps. Interference rate (turns that moved an opponent chip): 57.6%.
Sampled positions: 4365. Garble opportunity: 0.0% [0.0, 0.1]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 100.0% [99.6, 100.0] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 1000, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: sequential (player 1) vs sequential (player 2), preset `diagram_3@mirror`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 52.0% [47.6, 56.3] | 48.0% [43.7, 52.4] | 0.0% [0.0, 0.8] | 52.0% [47.6, 56.3] |
| player 2 | 500 | 52.2% [47.8, 56.5] | 47.8% [43.5, 52.2] | 0.0% [0.0, 0.8] | 47.8% [43.5, 52.2] |
| both | 1000 | 52.1% [49.0, 55.2] | 47.9% [44.8, 51.0] | 0.0% [0.0, 0.4] | 49.9% [46.8, 53.0] |

Player 1 share of the decided games: 52.1% [49.0, 55.2] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 521 | 479 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 39.1 | 14.3 | 0.646 | 0.646 | 0.1% | 63.3% |
| player 2 | sequential | 39.0 | 14.3 | 0.641 | 0.641 | 0.1% | 62.8% |

Length: mean 78.1 turns (median 78), mean 1114 key steps. Interference rate (turns that moved an opponent chip): 63.0%.
Sampled positions: 3980. Garble opportunity: 0.0% [0.0, 0.1]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 100.0% [99.6, 100.0] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 1000, 0, 0, 0, 0, 0, 0, 0, 0, 0).

