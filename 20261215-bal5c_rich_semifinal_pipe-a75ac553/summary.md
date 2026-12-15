# Lab run 20261215-bal5c_rich_semifinal_pipe-a75ac553

7200 games in 137.2 s (52.5 games per second, 4 workers). Seed 53, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 8 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (8 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 46.0% | 49.0% | 49.7% | 50.0% | 54.0% | 54.0% | 56.3% |
| interference rate | 20.5% | 20.6% | 20.8% | 35.3% | 45.9% | 46.1% | 46.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 87.5%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,36.4,0,9.4,43.6` | 300 | 50.0% [44.4, 55.6] | 53.3% | 45.9% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 300 | 49.7% [44.0, 55.3] | 51.0% | 46.9% | 0.0% |
| `diagram_3@o=340,24.4,0,9.4,43.6` | 300 | 49.7% [44.0, 55.3] | 48.3% | 35.3% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (8 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 76.7% | 82.3% | 83.0% | 84.7% | 88.7% | 88.7% | 89.0% |
| interference rate | 22.0% | 22.1% | 22.5% | 26.0% | 29.8% | 30.1% | 31.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=340,24.4,0,9.4,43.6` | 300 | 76.7% [71.6, 81.1] | 54.7% | 23.4% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 300 | 82.3% [77.6, 86.2] | 50.3% | 31.0% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 300 | 83.0% [78.3, 86.8] | 53.7% | 26.0% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (8 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 14.3% | 17.3% | 18.7% | 19.3% | 23.7% | 26.7% | 30.3% |
| interference rate | 21.4% | 23.9% | 24.4% | 25.4% | 29.1% | 29.3% | 30.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=340,24.4,0,9.4,43.6` | 300 | 30.3% [25.4, 35.8] | 48.3% | 25.4% | 0.0% |
| `diagram_3@o=82,36.4,0,9.4,43.6` | 300 | 26.7% [22.0, 31.9] | 54.7% | 29.3% | 0.0% |
| `diagram_3@o=88,36.4,0,9.4,43.6` | 300 | 23.7% [19.2, 28.8] | 55.7% | 29.1% | 0.0% |
