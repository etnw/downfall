# Lab run 20261214-a_default-566c49dc

10000 games in 409.5 s (24.4 games per second, 4 workers). Seed 1, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.
Engine check: 10000 games replayed on the real engine, 0 differences.

## Null experiment (both sides equal, sequential vs sequential)

| preset | games | stalled | player 1 share of decided | allowed distance from 50% | first mover wins | verdict |
|---|---|---|---|---|---|---|
| `best_estimate@mirror` | 1000 | 0 | 49.9% | +/- 5.2 points | 49.3% [46.2, 52.4] | PASS |
| `diagram_3@mirror` | 1000 | 0 | 50.6% | +/- 5.2 points | 51.8% [48.7, 54.9] | PASS |

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `best_estimate@mirror`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 49.2% [44.8, 53.6] | 50.8% [46.4, 55.2] | 0.0% [0.0, 0.8] | 49.2% [44.8, 53.6] |
| player 2 | 500 | 50.6% [46.2, 55.0] | 49.4% [45.0, 53.8] | 0.0% [0.0, 0.8] | 49.4% [45.0, 53.8] |
| both | 1000 | 49.9% [46.8, 53.0] | 50.1% [47.0, 53.2] | 0.0% [0.0, 0.4] | 49.3% [46.2, 52.4] |

Player 1 share of the decided games: 49.9% [46.8, 53.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 499 | 501 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 42.7 | 13.2 | 0.587 | 0.587 | 0.1% | 57.5% |
| player 2 | sequential | 42.7 | 13.3 | 0.589 | 0.589 | 0.1% | 57.7% |

Length: mean 85.4 turns (median 85), mean 1134 key steps. Interference rate (turns that moved an opponent chip): 57.6%.
Sampled positions: 4298. Garble opportunity: 0.0% [0.0, 0.1]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 100.0% [99.6, 100.0] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 1000, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: sequential (player 1) vs sequential (player 2), preset `diagram_3@mirror`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 52.4% [48.0, 56.7] | 47.6% [43.3, 52.0] | 0.0% [0.0, 0.8] | 52.4% [48.0, 56.7] |
| player 2 | 500 | 48.8% [44.4, 53.2] | 51.2% [46.8, 55.6] | 0.0% [0.0, 0.8] | 51.2% [46.8, 55.6] |
| both | 1000 | 50.6% [47.5, 53.7] | 49.4% [46.3, 52.5] | 0.0% [0.0, 0.4] | 51.8% [48.7, 54.9] |

Player 1 share of the decided games: 50.6% [47.5, 53.7] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 506 | 494 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 39.1 | 14.2 | 0.647 | 0.647 | 0.1% | 63.4% |
| player 2 | sequential | 39.1 | 14.3 | 0.640 | 0.640 | 0.1% | 62.6% |

Length: mean 78.2 turns (median 78), mean 1115 key steps. Interference rate (turns that moved an opponent chip): 63.0%.
Sampled positions: 3931. Garble opportunity: 0.0% [0.0, 0.1]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 100.0% [99.6, 100.0] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 1000, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 2: sequential (player 1) vs sequential (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 11.2% [8.7, 14.3] | 88.8% [85.7, 91.3] | 0.0% [0.0, 0.8] | 11.2% [8.7, 14.3] |
| player 2 | 500 | 17.0% [14.0, 20.5] | 83.0% [79.5, 86.0] | 0.0% [0.0, 0.8] | 83.0% [79.5, 86.0] |
| both | 1000 | 14.1% [12.1, 16.4] | 85.9% [83.6, 87.9] | 0.0% [0.0, 0.4] | 47.1% [44.0, 50.2] |

Player 1 share of the decided games: 14.1% [12.1, 16.4] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 1000 | 100.0% | 141 | 859 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 0 | 0.0% | 0 | 0 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 81.0 | 13.1 | 0.501 | 0.501 | 0.1% | 11.9% |
| player 2 | sequential | 81.3 | 13.3 | 0.519 | 0.519 | 0.1% | 7.8% |

Length: mean 162.3 turns (median 163), mean 2138 key steps. Interference rate (turns that moved an opponent chip): 9.9%.
Sampled positions: 8100. Garble opportunity: 0.0% [0.0, 0.0]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 77.5% [74.8, 80.0] of the 1000 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 392, 383, 191, 34, 0, 0, 0, 0, 0, 0).

### Batch 3: pipeline (player 1) vs pipeline (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 43.2% [38.9, 47.6] | 56.8% [52.4, 61.1] | 0.0% [0.0, 0.8] | 43.2% [38.9, 47.6] |
| player 2 | 500 | 56.8% [52.4, 61.1] | 43.2% [38.9, 47.6] | 0.0% [0.0, 0.8] | 43.2% [38.9, 47.6] |
| both | 1000 | 50.0% [46.9, 53.1] | 50.0% [46.9, 53.1] | 0.0% [0.0, 0.4] | 43.2% [40.2, 46.3] |

Player 1 share of the decided games: 50.0% [46.9, 53.1] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 514 | 51.4% | 174 | 340 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 486 | 48.6% | 326 | 160 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 43.9 | 17.7 | 0.784 | 0.763 | 17.8% | 8.4% |
| player 2 | pipeline | 43.9 | 18.6 | 0.825 | 0.798 | 19.7% | 8.6% |

Length: mean 87.8 turns (median 96), mean 1595 key steps. Interference rate (turns that moved an opponent chip): 8.5%.
Sampled positions: 4395. Garble opportunity: 1.8% [1.5, 2.3]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 58.2% [53.9, 62.4] of the 514 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 162, 137, 119, 62, 29, 3, 0, 0, 2, 0).

### Batch 4: pipeline (player 1) vs sequential (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 88.0% [84.9, 90.6] | 12.0% [9.4, 15.1] | 0.0% [0.0, 0.8] | 88.0% [84.9, 90.6] |
| player 2 | 500 | 90.4% [87.5, 92.7] | 9.6% [7.3, 12.5] | 0.0% [0.0, 0.8] | 9.6% [7.3, 12.5] |
| both | 1000 | 89.2% [87.1, 91.0] | 10.8% [9.0, 12.9] | 0.0% [0.0, 0.4] | 48.8% [45.7, 51.9] |

Player 1 share of the decided games: 89.2% [87.1, 91.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 922 | 92.2% | 889 | 33 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 78 | 7.8% | 3 | 75 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 56.9 | 18.8 | 0.788 | 0.770 | 16.4% | 13.6% |
| player 2 | sequential | 56.5 | 13.1 | 0.527 | 0.527 | 0.5% | 7.5% |

Length: mean 113.4 turns (median 114), mean 1810 key steps. Interference rate (turns that moved an opponent chip): 10.5%.
Sampled positions: 5712. Garble opportunity: 1.1% [0.8, 1.4]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 31.0% [28.1, 34.1] of the 922 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 82, 204, 338, 240, 53, 5, 0, 0, 0, 0).

### Batch 5: sequential (player 1) vs pipeline (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 20.0% [16.7, 23.7] | 80.0% [76.3, 83.3] | 0.0% [0.0, 0.8] | 20.0% [16.7, 23.7] |
| player 2 | 500 | 24.6% [21.0, 28.6] | 75.4% [71.4, 79.0] | 0.0% [0.0, 0.8] | 75.4% [71.4, 79.0] |
| both | 1000 | 22.3% [19.8, 25.0] | 77.7% [75.0, 80.2] | 0.0% [0.0, 0.4] | 47.7% [44.6, 50.8] |

Player 1 share of the decided games: 22.3% [19.8, 25.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 783 | 78.3% | 7 | 776 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 217 | 21.7% | 216 | 1 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 52.9 | 12.4 | 0.463 | 0.463 | 0.1% | 12.4% |
| player 2 | pipeline | 53.1 | 18.5 | 0.770 | 0.753 | 16.2% | 11.7% |

Length: mean 105.9 turns (median 107), mean 1634 key steps. Interference rate (turns that moved an opponent chip): 12.0%.
Sampled positions: 5303. Garble opportunity: 0.9% [0.7, 1.2]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 8.2% [6.5, 10.3] of the 783 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 24, 40, 109, 228, 280, 95, 7, 0, 0, 0).

### Batch 6: hunter (player 1) vs hunter (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 45.4% [41.1, 49.8] | 54.6% [50.2, 58.9] | 0.0% [0.0, 0.8] | 45.4% [41.1, 49.8] |
| player 2 | 500 | 62.4% [58.1, 66.5] | 37.6% [33.5, 41.9] | 0.0% [0.0, 0.8] | 37.6% [33.5, 41.9] |
| both | 1000 | 53.9% [50.8, 57.0] | 46.1% [43.0, 49.2] | 0.0% [0.0, 0.4] | 41.5% [38.5, 44.6] |

Player 1 share of the decided games: 53.9% [50.8, 57.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 267 | 26.7% | 87 | 180 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 733 | 73.3% | 452 | 281 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | hunter | 37.4 | 18.0 | 0.785 | 0.764 | 17.9% | 6.3% |
| player 2 | hunter | 37.3 | 18.6 | 0.830 | 0.801 | 20.0% | 6.6% |

Length: mean 74.7 turns (median 73), mean 1368 key steps. Interference rate (turns that moved an opponent chip): 6.5%.
Sampled positions: 3810. Garble opportunity: 1.1% [0.8, 1.5]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 58.1% [52.1, 63.8] of the 267 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 86, 69, 57, 29, 20, 6, 0, 0, 0, 0).

### Batch 7: hunter (player 1) vs pipeline (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 59.6% [55.2, 63.8] | 40.4% [36.2, 44.8] | 0.0% [0.0, 0.8] | 59.6% [55.2, 63.8] |
| player 2 | 500 | 70.0% [65.8, 73.9] | 30.0% [26.1, 34.2] | 0.0% [0.0, 0.8] | 30.0% [26.1, 34.2] |
| both | 1000 | 64.8% [61.8, 67.7] | 35.2% [32.3, 38.2] | 0.0% [0.0, 0.4] | 44.8% [41.7, 47.9] |

Player 1 share of the decided games: 64.8% [61.8, 67.7] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 388 | 38.8% | 174 | 214 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 612 | 61.2% | 474 | 138 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | hunter | 41.1 | 18.0 | 0.776 | 0.756 | 17.9% | 6.0% |
| player 2 | pipeline | 40.9 | 18.7 | 0.839 | 0.811 | 20.3% | 8.9% |

Length: mean 82.0 turns (median 88), mean 1502 key steps. Interference rate (turns that moved an opponent chip): 7.4%.
Sampled positions: 4152. Garble opportunity: 1.4% [1.1, 1.8]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 58.8% [53.8, 63.6] of the 388 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 127, 101, 80, 50, 23, 5, 1, 0, 1, 0).

### Batch 8: pipeline (player 1) vs hunter (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 30.2% [26.3, 34.4] | 69.8% [65.6, 73.7] | 0.0% [0.0, 0.8] | 30.2% [26.3, 34.4] |
| player 2 | 500 | 51.6% [47.2, 56.0] | 48.4% [44.0, 52.8] | 0.0% [0.0, 0.8] | 48.4% [44.0, 52.8] |
| both | 1000 | 40.9% [37.9, 44.0] | 59.1% [56.0, 62.1] | 0.0% [0.0, 0.4] | 39.3% [36.3, 42.4] |

Player 1 share of the decided games: 40.9% [37.9, 44.0] (1000 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 379 | 37.9% | 113 | 266 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 621 | 62.1% | 296 | 325 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 40.8 | 17.9 | 0.799 | 0.778 | 18.1% | 9.0% |
| player 2 | hunter | 40.8 | 18.8 | 0.814 | 0.788 | 19.4% | 6.5% |

Length: mean 81.6 turns (median 88), mean 1495 key steps. Interference rate (turns that moved an opponent chip): 7.7%.
Sampled positions: 4113. Garble opportunity: 1.3% [1.0, 1.7]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in 56.5% [51.4, 61.4] of the 379 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 108, 106, 89, 49, 18, 8, 1, 0, 0, 0).

### Batch 9: random (player 1) vs random (player 2), preset `diagram_3`, order 1-2-3-4-5, 1000 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 500 | 44.8% [40.5, 49.2] | 39.6% [35.4, 44.0] | 15.6% [12.7, 19.0] | 53.1% [48.3, 57.8] |
| player 2 | 500 | 42.6% [38.3, 47.0] | 42.2% [37.9, 46.6] | 15.2% [12.3, 18.6] | 49.8% [45.0, 54.5] |
| both | 1000 | 43.7% [40.7, 46.8] | 40.9% [37.9, 44.0] | 15.4% [13.3, 17.8] | 51.4% [48.1, 54.8] |

Player 1 share of the decided games: 51.7% [48.3, 55.0] (846 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 8 | 0.8% | 4 | 4 |
| mover dropped an own chip out of order | 441 | 44.1% | 238 | 203 |
| mover dropped an opponent chip out of order | 397 | 39.7% | 195 | 202 |
| stalled (turn cap) | 154 | 15.4% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | random | 110.5 | 30.5 | 0.094 | 0.091 | 0.7% | 8.5% |
| player 2 | random | 110.6 | 30.4 | 0.095 | 0.091 | 0.7% | 8.3% |

Length: mean 221.1 turns (median 197), mean 6737 key steps. Interference rate (turns that moved an opponent chip): 8.4%.
Sampled positions: 11095. Garble opportunity: 1.6% [1.3, 1.8]. Zugzwang: 0.0% [0.0, 0.0].
Dead heat: in 0.0% [0.0, 32.4] of the 8 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 1, 2, 2, 3, 0, 0, 0, 0).

