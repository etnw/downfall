# Lab run 20261215-bal1b_screen_seq-1597e4d0

71160 games in 397.2 s (179.2 games per second, 4 workers). Seed 12, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 593 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (593 presets, 120 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 22.5% | 40.0% | 45.8% | 51.7% | 58.3% | 63.3% | 76.7% |
| interference rate | 7.0% | 8.4% | 9.3% | 10.7% | 13.4% | 18.6% | 63.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 40.6%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=1,118,161,42,23` | 120 | 50.0% [41.2, 58.8] | 40.0% | 8.5% | 0.0% |
| `diagram_3@o=207,3,32,22,66` | 120 | 50.0% [41.2, 58.8] | 53.3% | 10.3% | 0.0% |
| `diagram_3@o=70,33.4,8,27,64` | 120 | 50.0% [41.2, 58.8] | 55.0% | 31.2% | 0.0% |
