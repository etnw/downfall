# Lab run 20261215-bal4_robust_eps02-7c94e8d0

20000 games in 303.4 s (65.9 games per second, 4 workers). Seed 44, turn cap 400, epsilon 0.2, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 5 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 44.6% | 44.6% | 47.7% | 50.8% | 51.4% | 53.5% | 53.5% |
| interference rate | 9.6% | 9.6% | 10.7% | 19.0% | 19.5% | 21.9% | 21.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 50.8% [47.7, 53.9] | 52.6% | 19.0% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 51.4% [48.3, 54.5] | 51.6% | 10.7% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 47.7% [44.6, 50.8] | 49.9% | 9.6% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 44.6% | 44.6% | 49.2% | 50.1% | 51.0% | 54.9% | 54.9% |
| interference rate | 9.8% | 9.8% | 21.4% | 40.2% | 40.9% | 53.2% | 53.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=93,4,60,75,28` | 1000 | 50.1% [47.0, 53.2] | 49.3% | 9.8% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 49.2% [46.1, 52.3] | 49.8% | 21.4% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 51.0% [47.9, 54.1] | 50.8% | 40.9% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 58.8% | 58.8% | 73.1% | 76.5% | 81.4% | 88.5% | 88.5% |
| interference rate | 11.0% | 11.0% | 16.0% | 27.4% | 30.4% | 34.9% | 34.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 58.8% [55.7, 61.8] | 52.0% | 34.9% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 73.1% [70.3, 75.8] | 48.1% | 30.4% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 76.5% [73.8, 79.0] | 51.7% | 27.4% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 11.5% | 11.5% | 15.4% | 27.3% | 27.9% | 39.4% | 39.4% |
| interference rate | 10.7% | 10.7% | 16.6% | 26.8% | 29.2% | 33.7% | 33.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 39.4% [36.4, 42.5] | 52.4% | 33.7% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 27.9% [25.2, 30.8] | 49.3% | 29.2% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 27.3% [24.6, 30.1] | 50.5% | 26.8% | 0.0% |
