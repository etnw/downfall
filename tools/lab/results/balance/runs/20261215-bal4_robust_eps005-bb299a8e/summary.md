# Lab run 20261215-bal4_robust_eps005-bb299a8e

20000 games in 305.9 s (65.4 games per second, 4 workers). Seed 43, turn cap 400, epsilon 0.05, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 5 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 49.5% | 49.5% | 52.5% | 52.8% | 53.7% | 56.8% | 56.8% |
| interference rate | 9.1% | 9.1% | 10.0% | 17.8% | 18.6% | 19.3% | 19.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,41,73,22,18` | 1000 | 49.5% [46.4, 52.6] | 55.1% | 10.0% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 52.5% [49.4, 55.6] | 53.9% | 17.8% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 52.8% [49.7, 55.9] | 50.2% | 18.6% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 45.0% | 45.0% | 49.6% | 52.5% | 54.6% | 54.7% | 54.7% |
| interference rate | 9.4% | 9.4% | 21.6% | 43.4% | 44.5% | 61.1% | 61.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,41,73,22,18` | 1000 | 49.6% [46.5, 52.7] | 41.2% | 21.6% | 0.0% |
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 52.5% [49.4, 55.6] | 52.5% | 61.1% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 54.6% [51.5, 57.7] | 47.6% | 44.5% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 52.0% | 52.0% | 78.4% | 79.1% | 90.9% | 97.0% | 97.0% |
| interference rate | 10.3% | 10.3% | 15.9% | 26.3% | 30.7% | 36.6% | 36.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 20.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 52.0% [48.9, 55.1] | 56.8% | 36.6% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 78.4% [75.7, 80.8] | 41.4% | 30.7% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 79.1% [76.5, 81.5] | 55.5% | 26.3% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 7.8% | 7.8% | 11.3% | 13.0% | 18.1% | 55.6% | 55.6% |
| interference rate | 10.8% | 10.8% | 21.5% | 27.8% | 30.0% | 31.6% | 31.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 55.6% [52.5, 58.7] | 52.8% | 31.6% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 18.1% [15.8, 20.6] | 55.3% | 21.5% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 13.0% [11.1, 15.2] | 52.0% | 30.0% | 0.0% |
