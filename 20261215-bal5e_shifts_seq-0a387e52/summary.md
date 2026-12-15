# Lab run 20261215-bal5e_shifts_seq-0a387e52

9300 games in 42.9 s (216.6 games per second, 4 workers). Seed 59, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 31 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (31 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 37.0% | 56.0% | 56.0% | 68.0% | 73.7% | 91.3% | 97.3% |
| interference rate | 11.7% | 12.5% | 16.2% | 18.5% | 19.4% | 19.4% | 20.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=93,6.4,0,9.4,43.6` | 300 | 55.3% [49.7, 60.9] | 50.7% | 19.4% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 300 | 56.0% [50.3, 61.5] | 51.3% | 19.4% | 0.0% |
| `diagram_3@o=89,6.4,0,9.4,43.6` | 300 | 56.0% [50.3, 61.5] | 51.3% | 19.4% | 0.0% |
