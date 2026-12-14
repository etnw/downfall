# Lab run 20261214-f_confirm-925e4573

2000 games in 40.3 s (49.6 games per second, 4 workers). Seed 7, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `diagram_3@o=60,60,0,60,60`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 51.8% [47.4, 56.1] | 48.2% [43.9, 52.6] | 0.0% [0.0, 0.8] | 51.8% [47.4, 56.1] |
| player 2 | 500 | 54.0% [49.6, 58.3] | 46.0% [41.7, 50.4] | 0.0% [0.0, 0.8] | 46.0% [41.7, 50.4] |
| both | 1000 | 52.9% [49.8, 56.0] | 47.1% [44.0, 50.2] | 0.0% [0.0, 0.4] | 48.9% [45.8, 52.0] |

Player 1 share of the decided games: 52.9% [49.8, 56.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 529 | 471 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 82.1 | 12.4 | 0.534 | 0.533 | 0.1% | 10.6% |
| player 2 | sequential | 82.2 | 11.9 | 0.539 | 0.539 | 0.2% | 9.7% |

Length: mean 164.3 turns (median 164), mean 1998 key steps. Interference rate (turns that moved an opponent chip): 10.1%.
Sampled positions: 8173. Garble opportunity: 0.0% [0.0, 0.0]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 93.5% [91.8, 94.9] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 596, 339, 59, 6, 0, 0, 0, 0, 0, 0).

### Batch 1: pipeline (player 1) vs pipeline (player 2), preset `diagram_3@o=60,60,0,60,60`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 62.6% [58.3, 66.7] | 37.4% [33.3, 41.7] | 0.0% [0.0, 0.8] | 62.6% [58.3, 66.7] |
| player 2 | 500 | 61.4% [57.1, 65.6] | 38.6% [34.4, 42.9] | 0.0% [0.0, 0.8] | 38.6% [34.4, 42.9] |
| both | 1000 | 62.0% [59.0, 65.0] | 38.0% [35.0, 41.0] | 0.0% [0.0, 0.4] | 50.6% [47.5, 53.7] |

Player 1 share of the decided games: 62.0% [59.0, 65.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 759 | 75.9% | 486 | 273 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 241 | 24.1% | 134 | 107 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 50.3 | 18.9 | 0.820 | 0.794 | 17.3% | 9.9% |
| player 2 | pipeline | 50.2 | 18.4 | 0.786 | 0.764 | 17.3% | 10.0% |

Length: mean 100.5 turns (median 103), mean 1879 key steps. Interference rate (turns that moved an opponent chip): 10.0%.
Sampled positions: 5006. Garble opportunity: 1.6% [1.3, 1.9]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 63.6% [60.2, 67.0] of the 759 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 262, 221, 159, 76, 26, 10, 4, 0, 1, 0).

