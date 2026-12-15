# Lab run 20261215-bal5a_rich_grid_seq-dcba8693

61600 games in 264.7 s (232.7 games per second, 4 workers). Seed 51, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 308 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (308 presets, 200 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 15.0% | 33.5% | 45.5% | 51.5% | 57.5% | 69.5% | 83.0% |
| interference rate | 13.0% | 15.6% | 16.9% | 18.0% | 19.2% | 19.6% | 21.5% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 39.9%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=40,18.4,0,9.4,43.6` | 200 | 50.0% [43.1, 56.9] | 51.0% | 17.3% | 0.0% |
| `diagram_3@o=40,36.4,0,9.4,43.6` | 200 | 50.0% [43.1, 56.9] | 56.0% | 17.2% | 0.0% |
| `diagram_3@o=52,114.4,0,9.4,43.6` | 200 | 50.0% [43.1, 56.9] | 50.0% | 18.9% | 0.0% |
