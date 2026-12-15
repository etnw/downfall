# Lab run 20261215-bal5c_rich_semifinal_seq-2121f3d3

4800 games in 24.5 s (195.7 games per second, 4 workers). Seed 53, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 8 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (8 presets, 600 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 46.2% | 46.3% | 47.0% | 47.7% | 48.0% | 49.2% | 54.8% |
| interference rate | 17.3% | 18.6% | 18.6% | 19.1% | 19.3% | 19.3% | 19.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 600 | 49.2% [45.2, 53.2] | 52.5% | 19.1% | 0.0% |
| `diagram_3@o=58,0.4,0,9.4,43.6` | 600 | 48.0% [44.0, 52.0] | 46.7% | 19.3% | 0.0% |
| `diagram_3@o=64,0.4,0,9.4,43.6` | 600 | 47.7% [43.7, 51.7] | 47.0% | 19.3% | 0.0% |
