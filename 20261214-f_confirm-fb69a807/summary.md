# Lab run 20261214-f_confirm-fb69a807

2000 games in 40.5 s (49.4 games per second, 4 workers). Seed 7, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `diagram_3@o=0,60,120,0,60`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 48.4% [44.0, 52.8] | 51.6% [47.2, 56.0] | 0.0% [0.0, 0.8] | 48.4% [44.0, 52.8] |
| player 2 | 500 | 48.4% [44.0, 52.8] | 51.6% [47.2, 56.0] | 0.0% [0.0, 0.8] | 51.6% [47.2, 56.0] |
| both | 1000 | 48.4% [45.3, 51.5] | 51.6% [48.5, 54.7] | 0.0% [0.0, 0.4] | 50.0% [46.9, 53.1] |

Player 1 share of the decided games: 48.4% [45.3, 51.5] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 998 | 99.8% | 483 | 515 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 2 | 0.2% | 1 | 1 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 81.0 | 14.1 | 0.527 | 0.526 | 0.1% | 8.5% |
| player 2 | sequential | 81.1 | 13.1 | 0.523 | 0.523 | 0.1% | 8.0% |

Length: mean 162.2 turns (median 162), mean 2201 key steps. Interference rate (turns that moved an opponent chip): 8.3%.
Sampled positions: 8060. Garble opportunity: 0.0% [0.0, 0.1]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 96.3% [94.9, 97.3] of the 998 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 683, 278, 34, 3, 0, 0, 0, 0, 0, 0).

### Batch 1: pipeline (player 1) vs pipeline (player 2), preset `diagram_3@o=0,60,120,0,60`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 46.8% [42.5, 51.2] | 53.2% [48.8, 57.5] | 0.0% [0.0, 0.8] | 46.8% [42.5, 51.2] |
| player 2 | 500 | 51.0% [46.6, 55.4] | 49.0% [44.6, 53.4] | 0.0% [0.0, 0.8] | 49.0% [44.6, 53.4] |
| both | 1000 | 48.9% [45.8, 52.0] | 51.1% [48.0, 54.2] | 0.0% [0.0, 0.4] | 47.9% [44.8, 51.0] |

Player 1 share of the decided games: 48.9% [45.8, 52.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 726 | 72.6% | 321 | 405 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 274 | 27.4% | 168 | 106 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 48.1 | 19.0 | 0.818 | 0.782 | 18.0% | 16.8% |
| player 2 | pipeline | 48.1 | 17.7 | 0.751 | 0.729 | 14.1% | 8.8% |

Length: mean 96.2 turns (median 100), mean 1764 key steps. Interference rate (turns that moved an opponent chip): 12.8%.
Sampled positions: 4811. Garble opportunity: 1.8% [1.5, 2.3]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 62.0% [58.4, 65.4] of the 726 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 222, 228, 128, 87, 31, 23, 6, 1, 0, 0).

