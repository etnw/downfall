# Lab run 20261215-bal3c_semifinal_seq-91213fda

8400 games in 40.4 s (207.8 games per second, 4 workers). Seed 33, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 14 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (14 presets, 600 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 44.8% | 46.3% | 47.3% | 49.8% | 51.3% | 51.7% | 54.3% |
| interference rate | 8.9% | 9.3% | 10.1% | 11.3% | 19.4% | 22.5% | 35.5% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 92.9%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,41,73,22,18` | 600 | 49.8% [45.8, 53.8] | 55.2% | 10.2% | 0.0% |
| `diagram_3@o=104,41,76,22,18` | 600 | 49.5% [45.5, 53.5] | 54.5% | 10.2% | 0.0% |
| `diagram_3@o=88,18.4,0,9.4,43.6` | 600 | 50.8% [46.8, 54.8] | 44.8% | 19.4% | 0.0% |
