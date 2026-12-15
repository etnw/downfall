# Lab run 20261215-bal1_screen_seq-9298f0ed

96740 games in 559.8 s (172.8 games per second, 4 workers). Seed 11, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Null experiment (both sides equal, sequential vs sequential)

| preset | games | stalled | player 1 share of decided | allowed distance from 50% | first mover wins | verdict |
|---|---|---|---|---|---|---|
| `best_estimate@mirror` | 400 | 0 | 52.5% | +/- 8.2 points | 49.5% [44.6, 54.4] | PASS |
| `diagram_3@mirror` | 400 | 0 | 49.8% | +/- 8.2 points | 50.7% [45.9, 55.6] | PASS |

## Sweep of the side offsets (list of 1599 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (1599 presets, 60 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 0.0% | 26.7% | 40.0% | 53.3% | 70.0% | 81.7% | 100.0% |
| interference rate | 6.9% | 8.5% | 9.4% | 10.9% | 14.2% | 21.2% | 63.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 18.9%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=138,95,70,78,34` | 60 | 50.0% [37.7, 62.3] | 46.7% | 8.2% | 0.0% |
| `diagram_3@o=131,117,60,17,29` | 60 | 50.0% [37.7, 62.3] | 56.7% | 7.5% | 0.0% |
| `diagram_3@o=82,2,111,87,62` | 60 | 50.0% [37.7, 62.3] | 43.3% | 9.4% | 0.0% |
## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 52.0% [45.1, 58.8] | 48.0% [41.2, 54.9] | 0.0% [0.0, 1.9] | 52.0% [45.1, 58.8] |
| player 2 | 200 | 53.0% [46.1, 59.8] | 47.0% [40.2, 53.9] | 0.0% [0.0, 1.9] | 47.0% [40.2, 53.9] |
| both | 400 | 52.5% [47.6, 57.3] | 47.5% [42.7, 52.4] | 0.0% [0.0, 1.0] | 49.5% [44.6, 54.4] |

Player 1 share of the decided games: 52.5% [47.6, 57.3] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 210 | 190 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 42.7 | 13.6 | 0.600 | 0.600 | 0.0% | 58.7% |
| player 2 | sequential | 42.7 | 13.2 | 0.576 | 0.576 | 0.1% | 56.4% |

Length: mean 85.4 turns (median 85), mean 1140 key steps. Interference rate (turns that moved an opponent chip): 57.6%.
Sampled positions: 308. Garble opportunity: 0.0% [0.0, 1.2]. Zugzwang: 0.0% [0.0, 1.2].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: sequential (player 1) vs sequential (player 2), preset `diagram_3@mirror`, order 1-2-3-4-5, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 50.5% [43.6, 57.4] | 49.5% [42.6, 56.4] | 0.0% [0.0, 1.9] | 50.5% [43.6, 57.4] |
| player 2 | 200 | 49.0% [42.2, 55.9] | 51.0% [44.1, 57.8] | 0.0% [0.0, 1.9] | 51.0% [44.1, 57.8] |
| both | 400 | 49.8% [44.9, 54.6] | 50.2% [45.4, 55.1] | 0.0% [0.0, 1.0] | 50.7% [45.9, 55.6] |

Player 1 share of the decided games: 49.8% [44.9, 54.6] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 400 | 100.0% | 199 | 201 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 39.2 | 14.4 | 0.647 | 0.647 | 0.1% | 63.4% |
| player 2 | sequential | 39.2 | 14.3 | 0.637 | 0.637 | 0.0% | 62.3% |

Length: mean 78.4 turns (median 78), mean 1122 key steps. Interference rate (turns that moved an opponent chip): 62.9%.
Sampled positions: 279. Garble opportunity: 0.0% [0.0, 1.4]. Zugzwang: 0.0% [0.0, 1.4].
Dead heat: in 100.0% [99.0, 100.0] of the 400 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 400, 0, 0, 0, 0, 0, 0, 0, 0, 0).

