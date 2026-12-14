# Lab run 20261214-b_best_estimate-d18be960

4000 games in 85.7 s (46.7 games per second, 4 workers). Seed 1, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 45.8% [41.5, 50.2] | 54.2% [49.8, 58.5] | 0.0% [0.0, 0.8] | 45.8% [41.5, 50.2] |
| player 2 | 500 | 51.8% [47.4, 56.1] | 48.2% [43.9, 52.6] | 0.0% [0.0, 0.8] | 48.2% [43.9, 52.6] |
| both | 1000 | 48.8% [45.7, 51.9] | 51.2% [48.1, 54.3] | 0.0% [0.0, 0.4] | 47.0% [43.9, 50.1] |

Player 1 share of the decided games: 48.8% [45.7, 51.9] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 488 | 512 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 85.5 | 13.8 | 0.488 | 0.488 | 0.1% | 9.6% |
| player 2 | sequential | 85.5 | 14.1 | 0.503 | 0.503 | 0.1% | 10.5% |

Length: mean 170.9 turns (median 170), mean 2386 key steps. Interference rate (turns that moved an opponent chip): 10.1%.
Sampled positions: 8541. Garble opportunity: 0.0% [0.0, 0.0]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 94.4% [92.8, 95.7] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 604, 340, 56, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: pipeline (player 1) vs pipeline (player 2), preset `best_estimate`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 65.6% [61.3, 69.6] | 34.4% [30.4, 38.7] | 0.0% [0.0, 0.8] | 65.6% [61.3, 69.6] |
| player 2 | 500 | 71.4% [67.3, 75.2] | 28.6% [24.8, 32.7] | 0.0% [0.0, 0.8] | 28.6% [24.8, 32.7] |
| both | 1000 | 68.5% [65.6, 71.3] | 31.5% [28.7, 34.4] | 0.0% [0.0, 0.4] | 47.1% [44.0, 50.2] |

Player 1 share of the decided games: 68.5% [65.6, 71.3] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 814 | 81.4% | 585 | 229 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 186 | 18.6% | 100 | 86 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 55.8 | 18.3 | 0.755 | 0.753 | 15.7% | 6.7% |
| player 2 | pipeline | 55.7 | 19.1 | 0.733 | 0.732 | 15.9% | 8.8% |

Length: mean 111.6 turns (median 112), mean 2085 key steps. Interference rate (turns that moved an opponent chip): 7.7%.
Sampled positions: 5594. Garble opportunity: 1.7% [1.4, 2.0]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 53.7% [50.3, 57.1] of the 814 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 200, 237, 183, 110, 45, 21, 7, 8, 2, 1).

### Batch 2: pipeline (player 1) vs sequential (player 2), preset `best_estimate`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 94.8% [92.5, 96.4] | 5.2% [3.6, 7.5] | 0.0% [0.0, 0.8] | 94.8% [92.5, 96.4] |
| player 2 | 500 | 94.6% [92.3, 96.3] | 5.4% [3.7, 7.7] | 0.0% [0.0, 0.8] | 5.4% [3.7, 7.7] |
| both | 1000 | 94.7% [93.1, 95.9] | 5.3% [4.1, 6.9] | 0.0% [0.0, 0.4] | 50.1% [47.0, 53.2] |

Player 1 share of the decided games: 94.7% [93.1, 95.9] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 957 | 95.7% | 946 | 11 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 43 | 4.3% | 1 | 42 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 59.4 | 20.0 | 0.775 | 0.772 | 15.1% | 11.8% |
| player 2 | sequential | 58.9 | 13.0 | 0.468 | 0.468 | 0.1% | 6.6% |

Length: mean 118.3 turns (median 116), mean 1954 key steps. Interference rate (turns that moved an opponent chip): 9.2%.
Sampled positions: 5943. Garble opportunity: 0.4% [0.2, 0.6]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 10.7% [8.9, 12.8] of the 957 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 19, 83, 213, 379, 224, 38, 1, 0, 0, 0).

### Batch 3: sequential (player 1) vs pipeline (player 2), preset `best_estimate`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 13.6% [10.9, 16.9] | 86.4% [83.1, 89.1] | 0.0% [0.0, 0.8] | 13.6% [10.9, 16.9] |
| player 2 | 500 | 14.2% [11.4, 17.5] | 85.8% [82.5, 88.6] | 0.0% [0.0, 0.8] | 85.8% [82.5, 88.6] |
| both | 1000 | 13.9% [11.9, 16.2] | 86.1% [83.8, 88.1] | 0.0% [0.0, 0.4] | 49.7% [46.6, 52.8] |

Player 1 share of the decided games: 13.9% [11.9, 16.2] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 936 | 93.6% | 75 | 861 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 64 | 6.4% | 64 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 64.6 | 13.0 | 0.472 | 0.472 | 0.1% | 6.9% |
| player 2 | pipeline | 64.9 | 19.0 | 0.715 | 0.713 | 14.6% | 11.8% |

Length: mean 129.5 turns (median 128), mean 2075 key steps. Interference rate (turns that moved an opponent chip): 9.3%.
Sampled positions: 6461. Garble opportunity: 1.0% [0.7, 1.2]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 30.6% [27.7, 33.6] of the 936 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 113, 173, 258, 251, 127, 11, 2, 1, 0, 0).

