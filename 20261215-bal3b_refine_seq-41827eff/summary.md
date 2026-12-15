# Lab run 20261215-bal3b_refine_seq-41827eff

18300 games in 83.4 s (219.4 games per second, 4 workers). Seed 32, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 61 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (61 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 30.3% | 43.7% | 47.0% | 48.7% | 53.0% | 55.3% | 60.0% |
| interference rate | 8.5% | 9.1% | 11.3% | 18.4% | 22.1% | 26.0% | 35.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 70.5%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=52,24.4,0,9.4,43.6` | 300 | 49.7% [44.0, 55.3] | 49.7% | 18.4% | 0.0% |
| `diagram_3@o=88,42.4,0,9.4,43.6` | 300 | 49.3% [43.7, 55.0] | 57.3% | 18.8% | 0.0% |
| `diagram_3@o=104,41,76,22,18` | 300 | 49.3% [43.7, 55.0] | 52.7% | 10.2% | 0.0% |
