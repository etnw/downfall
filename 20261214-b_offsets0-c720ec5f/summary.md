# Lab run 20261214-b_offsets0-c720ec5f

2000 games in 51.5 s (38.9 games per second, 4 workers). Seed 1, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `diagram_3@o=0,0,0,0,0`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 65.6% [61.3, 69.6] | 34.4% [30.4, 38.7] | 0.0% [0.0, 0.8] | 65.6% [61.3, 69.6] |
| player 2 | 500 | 72.4% [68.3, 76.1] | 27.6% [23.9, 31.7] | 0.0% [0.0, 0.8] | 27.6% [23.9, 31.7] |
| both | 1000 | 69.0% [66.1, 71.8] | 31.0% [28.2, 33.9] | 0.0% [0.0, 0.4] | 46.6% [43.5, 49.7] |

Player 1 share of the decided games: 69.0% [66.1, 71.8] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 690 | 310 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 78.5 | 14.2 | 0.532 | 0.532 | 0.1% | 8.9% |
| player 2 | sequential | 78.3 | 13.0 | 0.535 | 0.535 | 0.1% | 10.5% |

Length: mean 156.8 turns (median 156), mean 2135 key steps. Interference rate (turns that moved an opponent chip): 9.7%.
Sampled positions: 7857. Garble opportunity: 0.0% [0.0, 0.0]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 97.3% [96.1, 98.1] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 695, 278, 27, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: pipeline (player 1) vs pipeline (player 2), preset `diagram_3@o=0,0,0,0,0`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 42.8% [38.5, 47.2] | 57.2% [52.8, 61.5] | 0.0% [0.0, 0.8] | 42.8% [38.5, 47.2] |
| player 2 | 500 | 47.2% [42.9, 51.6] | 52.8% [48.4, 57.1] | 0.0% [0.0, 0.8] | 52.8% [48.4, 57.1] |
| both | 1000 | 45.0% [41.9, 48.1] | 55.0% [51.9, 58.1] | 0.0% [0.0, 0.4] | 47.8% [44.7, 50.9] |

Player 1 share of the decided games: 45.0% [41.9, 48.1] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 766 | 76.6% | 310 | 456 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 234 | 23.4% | 140 | 94 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 48.8 | 18.4 | 0.796 | 0.766 | 17.5% | 15.3% |
| player 2 | pipeline | 48.7 | 17.8 | 0.785 | 0.750 | 14.3% | 12.3% |

Length: mean 97.5 turns (median 100), mean 1765 key steps. Interference rate (turns that moved an opponent chip): 13.8%.
Sampled positions: 4870. Garble opportunity: 2.3% [1.9, 2.7]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 73.1% [69.9, 76.1] of the 766 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 310, 250, 130, 53, 14, 6, 2, 1, 0, 0).

