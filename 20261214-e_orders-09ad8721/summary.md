# Lab run 20261214-e_orders-09ad8721

4000 games in 80.1 s (49.9 games per second, 4 workers). Seed 1, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Batches

### Batch 0: sequential (player 1) vs sequential (player 2), preset `diagram_3`, order 5-4-3-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 35.5% [29.2, 42.3] | 57.0% [50.1, 63.7] | 7.5% [4.6, 12.0] | 38.4% [31.7, 45.6] |
| player 2 | 200 | 36.5% [30.1, 43.4] | 47.5% [40.7, 54.4] | 16.0% [11.6, 21.7] | 56.5% [49.0, 63.8] |
| both | 400 | 36.0% [31.4, 40.8] | 52.3% [47.4, 57.1] | 11.8% [9.0, 15.3] | 47.0% [41.9, 52.2] |

Player 1 share of the decided games: 40.8% [35.8, 46.0] (353 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 353 | 88.3% | 144 | 209 |
| stalled (turn cap) | 47 | 11.8% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 61.4 | 19.6 | 0.317 | 0.317 | 0.0% | 9.1% |
| player 2 | sequential | 61.4 | 19.1 | 0.290 | 0.290 | 0.1% | 5.0% |

Length: mean 122.8 turns (median 72), mean 2379 key steps. Interference rate (turns that moved an opponent chip): 7.1%.
Sampled positions: 2433. Garble opportunity: 80.5% [78.9, 82.0]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 1: pipeline (player 1) vs pipeline (player 2), preset `diagram_3`, order 5-4-3-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 55.5% [48.6, 62.2] | 42.5% [35.9, 49.4] | 2.0% [0.8, 5.0] | 56.6% [49.6, 63.4] |
| player 2 | 200 | 36.5% [30.1, 43.4] | 61.0% [54.1, 67.5] | 2.5% [1.1, 5.7] | 62.6% [55.6, 69.1] |
| both | 400 | 46.0% [41.2, 50.9] | 51.7% [46.9, 56.6] | 2.3% [1.2, 4.2] | 59.6% [54.7, 64.3] |

Player 1 share of the decided games: 47.1% [42.2, 52.0] (391 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 391 | 97.8% | 184 | 207 |
| stalled (turn cap) | 9 | 2.3% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 52.1 | 14.4 | 0.507 | 0.500 | 15.6% | 7.8% |
| player 2 | pipeline | 52.2 | 14.9 | 0.498 | 0.492 | 15.5% | 8.6% |

Length: mean 104.3 turns (median 84), mean 1528 key steps. Interference rate (turns that moved an opponent chip): 8.2%.
Sampled positions: 2012. Garble opportunity: 44.8% [42.7, 47.0]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 2: pipeline (player 1) vs sequential (player 2), preset `diagram_3`, order 5-4-3-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 85.5% [80.0, 89.7] | 7.0% [4.2, 11.4] | 7.5% [4.6, 12.0] | 92.4% [87.7, 95.4] |
| player 2 | 200 | 84.5% [78.8, 88.9] | 8.0% [5.0, 12.6] | 7.5% [4.6, 12.0] | 8.6% [5.4, 13.6] |
| both | 400 | 85.0% [81.2, 88.2] | 7.5% [5.3, 10.5] | 7.5% [5.3, 10.5] | 50.5% [45.5, 55.6] |

Player 1 share of the decided games: 91.9% [88.7, 94.3] (370 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 370 | 92.5% | 340 | 30 |
| stalled (turn cap) | 30 | 7.5% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 57.4 | 13.6 | 0.422 | 0.420 | 13.6% | 10.1% |
| player 2 | sequential | 57.1 | 18.3 | 0.318 | 0.318 | 0.3% | 8.8% |

Length: mean 114.5 turns (median 73), mean 1826 key steps. Interference rate (turns that moved an opponent chip): 9.5%.
Sampled positions: 2270. Garble opportunity: 63.6% [61.6, 65.5]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 3: sequential (player 1) vs pipeline (player 2), preset `diagram_3`, order 5-4-3-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 45.5% [38.7, 52.4] | 50.0% [43.1, 56.9] | 4.5% [2.4, 8.3] | 47.6% [40.7, 54.7] |
| player 2 | 200 | 43.5% [36.8, 50.4] | 52.0% [45.1, 58.8] | 4.5% [2.4, 8.3] | 54.5% [47.4, 61.4] |
| both | 400 | 44.5% [39.7, 49.4] | 51.0% [46.1, 55.9] | 4.5% [2.9, 7.0] | 51.0% [46.0, 56.0] |

Player 1 share of the decided games: 46.6% [41.7, 51.6] (382 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 382 | 95.5% | 178 | 204 |
| stalled (turn cap) | 18 | 4.5% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 53.5 | 16.6 | 0.349 | 0.349 | 0.1% | 10.9% |
| player 2 | pipeline | 53.5 | 14.2 | 0.444 | 0.444 | 13.8% | 9.9% |

Length: mean 107.1 turns (median 77), mean 1649 key steps. Interference rate (turns that moved an opponent chip): 10.4%.
Sampled positions: 2107. Garble opportunity: 62.2% [60.1, 64.3]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 4: hunter (player 1) vs hunter (player 2), preset `diagram_3`, order 5-4-3-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 69.0% [62.3, 75.0] | 31.0% [25.0, 37.7] | 0.0% [0.0, 1.9] | 69.0% [62.3, 75.0] |
| player 2 | 200 | 57.0% [50.1, 63.7] | 43.0% [36.3, 49.9] | 0.0% [0.0, 1.9] | 43.0% [36.3, 49.9] |
| both | 400 | 63.0% [58.2, 67.6] | 37.0% [32.4, 41.8] | 0.0% [0.0, 1.0] | 56.0% [51.1, 60.8] |

Player 1 share of the decided games: 63.0% [58.2, 67.6] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 400 | 100.0% | 252 | 148 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | hunter | 20.3 | 16.0 | 0.669 | 0.652 | 20.4% | 7.0% |
| player 2 | hunter | 20.2 | 17.6 | 0.674 | 0.659 | 21.4% | 5.9% |

Length: mean 40.5 turns (median 40), mean 679 key steps. Interference rate (turns that moved an opponent chip): 6.5%.
Sampled positions: 772. Garble opportunity: 2.8% [1.9, 4.3]. Zugzwang: 0.0% [0.0, 0.5].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 5: sequential (player 1) vs sequential (player 2), preset `diagram_3`, order 5-5-3-3-1/4-4-2-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 39.0% [32.5, 45.9] | 40.5% [33.9, 47.4] | 20.5% [15.5, 26.6] | 49.1% [41.4, 56.8] |
| player 2 | 200 | 35.0% [28.7, 41.8] | 47.5% [40.7, 54.4] | 17.5% [12.9, 23.4] | 57.6% [49.9, 64.9] |
| both | 400 | 37.0% [32.4, 41.8] | 44.0% [39.2, 48.9] | 19.0% [15.5, 23.1] | 53.4% [48.0, 58.8] |

Player 1 share of the decided games: 45.7% [40.3, 51.1] (324 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 324 | 81.0% | 148 | 176 |
| stalled (turn cap) | 76 | 19.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 81.4 | 21.0 | 0.273 | 0.273 | 0.1% | 7.0% |
| player 2 | sequential | 81.4 | 20.9 | 0.249 | 0.249 | 0.1% | 4.5% |

Length: mean 162.8 turns (median 80), mean 3413 key steps. Interference rate (turns that moved an opponent chip): 5.7%.
Sampled positions: 3294. Garble opportunity: 83.7% [82.4, 84.9]. Zugzwang: 0.0% [0.0, 0.1].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 6: pipeline (player 1) vs pipeline (player 2), preset `diagram_3`, order 5-5-3-3-1/4-4-2-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 58.5% [51.6, 65.1] | 40.0% [33.5, 46.9] | 1.5% [0.5, 4.3] | 59.4% [52.4, 66.0] |
| player 2 | 200 | 45.5% [38.7, 52.4] | 53.0% [46.1, 59.8] | 1.5% [0.5, 4.3] | 53.8% [46.8, 60.6] |
| both | 400 | 52.0% [47.1, 56.9] | 46.5% [41.7, 51.4] | 1.5% [0.7, 3.2] | 56.6% [51.7, 61.4] |

Player 1 share of the decided games: 52.8% [47.9, 57.7] (394 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 394 | 98.5% | 208 | 186 |
| stalled (turn cap) | 6 | 1.5% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 53.0 | 14.2 | 0.498 | 0.492 | 15.3% | 7.9% |
| player 2 | pipeline | 53.0 | 14.8 | 0.491 | 0.485 | 15.3% | 8.5% |

Length: mean 106.1 turns (median 86), mean 1536 key steps. Interference rate (turns that moved an opponent chip): 8.2%.
Sampled positions: 2071. Garble opportunity: 45.3% [43.2, 47.5]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 7: pipeline (player 1) vs sequential (player 2), preset `diagram_3`, order 5-5-3-3-1/4-4-2-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 87.0% [81.6, 91.0] | 5.5% [3.1, 9.6] | 7.5% [4.6, 12.0] | 94.1% [89.7, 96.6] |
| player 2 | 200 | 84.0% [78.3, 88.4] | 8.5% [5.4, 13.2] | 7.5% [4.6, 12.0] | 9.2% [5.8, 14.2] |
| both | 400 | 85.5% [81.7, 88.6] | 7.0% [4.9, 9.9] | 7.5% [5.3, 10.5] | 51.6% [46.5, 56.7] |

Player 1 share of the decided games: 92.4% [89.3, 94.7] (370 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 370 | 92.5% | 342 | 28 |
| stalled (turn cap) | 30 | 7.5% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | pipeline | 58.0 | 13.5 | 0.418 | 0.416 | 13.5% | 10.0% |
| player 2 | sequential | 57.6 | 18.4 | 0.316 | 0.316 | 0.3% | 8.7% |

Length: mean 115.6 turns (median 73), mean 1842 key steps. Interference rate (turns that moved an opponent chip): 9.4%.
Sampled positions: 2296. Garble opportunity: 63.9% [61.9, 65.8]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 8: sequential (player 1) vs pipeline (player 2), preset `diagram_3`, order 5-5-3-3-1/4-4-2-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 11.0% [7.4, 16.1] | 80.5% [74.5, 85.4] | 8.5% [5.4, 13.2] | 12.0% [8.1, 17.5] |
| player 2 | 200 | 7.5% [4.6, 12.0] | 87.0% [81.6, 91.0] | 5.5% [3.1, 9.6] | 92.1% [87.3, 95.1] |
| both | 400 | 9.3% [6.8, 12.5] | 83.8% [79.8, 87.0] | 7.0% [4.9, 9.9] | 52.7% [47.6, 57.7] |

Player 1 share of the decided games: 9.9% [7.3, 13.4] (372 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 372 | 93.0% | 37 | 335 |
| stalled (turn cap) | 28 | 7.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | sequential | 62.4 | 17.6 | 0.323 | 0.323 | 0.1% | 7.3% |
| player 2 | pipeline | 62.8 | 12.9 | 0.391 | 0.385 | 12.1% | 9.4% |

Length: mean 125.1 turns (median 86), mean 1911 key steps. Interference rate (turns that moved an opponent chip): 8.3%.
Sampled positions: 2490. Garble opportunity: 65.7% [63.8, 67.5]. Zugzwang: 0.0% [0.0, 0.2].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

### Batch 9: hunter (player 1) vs hunter (player 2), preset `diagram_3`, order 5-5-3-3-1/4-4-2-2-1, 400 games

| who starts | games | player 1 wins | player 2 wins | stalled | first mover wins (of decided) |
|---|---|---|---|---|---|
| player 1 | 200 | 69.0% [62.3, 75.0] | 31.0% [25.0, 37.7] | 0.0% [0.0, 1.9] | 69.0% [62.3, 75.0] |
| player 2 | 200 | 57.0% [50.1, 63.7] | 43.0% [36.3, 49.9] | 0.0% [0.0, 1.9] | 43.0% [36.3, 49.9] |
| both | 400 | 63.0% [58.2, 67.6] | 37.0% [32.4, 41.8] | 0.0% [0.0, 1.0] | 56.0% [51.1, 60.8] |

Player 1 share of the decided games: 63.0% [58.2, 67.6] (400 decided).

| end of game | games | share | won by player 1 | won by player 2 |
|---|---|---|---|---|
| all chips in the tray | 0 | 0.0% | 0 | 0 |
| mover dropped an own chip out of order | 0 | 0.0% | 0 | 0 |
| mover dropped an opponent chip out of order | 400 | 100.0% | 252 | 148 |
| stalled (turn cap) | 0 | 0.0% |  |  |

| player | policy | turns per game | key steps per turn | own chip hops per turn | own chips moved per turn | turns with 2 or more own chips | turns that moved an opponent chip |
|---|---|---|---|---|---|---|---|
| player 1 | hunter | 20.3 | 16.0 | 0.669 | 0.652 | 20.4% | 7.0% |
| player 2 | hunter | 20.2 | 17.6 | 0.674 | 0.659 | 21.4% | 5.9% |

Length: mean 40.5 turns (median 40), mean 679 key steps. Interference rate (turns that moved an opponent chip): 6.5%.
Sampled positions: 772. Garble opportunity: 2.8% [1.9, 4.3]. Zugzwang: 0.0% [0.0, 0.5].
Dead heat: in n/a of the 0 games that ended with a full tray the loser was within 2 chips of finishing (missing chips 1 to 10: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).

