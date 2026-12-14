# Lab run 20261214-f_confirm-5a758adf

2000 games in 52.8 s (37.9 games per second, 4 workers). Seed 7, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `diagram_3@o=180,60,60,60,0`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 50.2% [45.8, 54.6] | 49.8% [45.4, 54.2] | 0.0% [0.0, 0.8] | 50.2% [45.8, 54.6] |
| player 2 | 500 | 50.8% [46.4, 55.2] | 49.2% [44.8, 53.6] | 0.0% [0.0, 0.8] | 49.2% [44.8, 53.6] |
| both | 1000 | 50.5% [47.4, 53.6] | 49.5% [46.4, 52.6] | 0.0% [0.0, 0.4] | 49.7% [46.6, 52.8] |

Player 1 share of the decided games: 50.5% [47.4, 53.6] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 505 | 495 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 84.1 | 13.4 | 0.535 | 0.535 | 0.1% | 9.8% |
| player 2 | sequential | 84.1 | 12.4 | 0.528 | 0.528 | 0.1% | 7.5% |

Length: mean 168.2 turns (median 168), mean 2167 key steps. Interference rate (turns that moved an opponent chip): 8.7%.
Sampled positions: 8334. Garble opportunity: 0.0% [0.0, 0.0]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 96.5% [95.2, 97.5] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 652, 313, 35, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: pipeline (player 1) vs pipeline (player 2), preset `diagram_3@o=180,60,60,60,0`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 72.4% [68.3, 76.1] | 27.6% [23.9, 31.7] | 0.0% [0.0, 0.8] | 72.4% [68.3, 76.1] |
| player 2 | 500 | 82.0% [78.4, 85.1] | 18.0% [14.9, 21.6] | 0.0% [0.0, 0.8] | 18.0% [14.9, 21.6] |
| both | 1000 | 77.2% [74.5, 79.7] | 22.8% [20.3, 25.5] | 0.0% [0.0, 0.4] | 45.2% [42.1, 48.3] |

Player 1 share of the decided games: 77.2% [74.5, 79.7] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 812 | 81.2% | 620 | 192 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 188 | 18.8% | 152 | 36 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 51.5 | 18.7 | 0.843 | 0.824 | 17.3% | 6.8% |
| player 2 | pipeline | 51.3 | 18.6 | 0.767 | 0.751 | 17.9% | 6.7% |

Length: mean 102.8 turns (median 106), mean 1915 key steps. Interference rate (turns that moved an opponent chip): 6.7%.
Sampled positions: 5154. Garble opportunity: 2.1% [1.7, 2.5]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 51.6% [48.2, 55.0] of the 812 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 229, 190, 169, 119, 48, 35, 15, 5, 2, 0).

