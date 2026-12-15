# Lab run 20261215-bal4_robust_look1-c0787aa0

20000 games in 89.1 s (224.6 games per second, 4 workers). Seed 45, turn cap 400, epsilon 0.1, lookahead 1.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 5 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 49.5% | 49.5% | 51.7% | 52.0% | 53.0% | 53.5% | 53.5% |
| interference rate | 9.1% | 9.1% | 10.3% | 18.4% | 19.5% | 20.5% | 20.5% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 49.5% [46.4, 52.6] | 54.7% | 20.5% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 51.7% [48.6, 54.8] | 48.9% | 9.1% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 52.0% [48.9, 55.1] | 54.8% | 10.3% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 41.0% | 41.0% | 48.8% | 49.6% | 53.9% | 54.4% | 54.4% |
| interference rate | 9.0% | 9.0% | 20.9% | 42.5% | 43.2% | 54.5% | 54.5% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.1% | 0.1% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 49.6% [46.6, 52.7] | 50.5% | 54.5% | 0.1% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 48.8% [45.7, 51.9] | 49.0% | 9.0% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 53.9% [50.8, 57.0] | 53.3% | 42.5% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 60.1% | 60.1% | 72.6% | 78.0% | 79.2% | 89.5% | 89.5% |
| interference rate | 10.2% | 10.2% | 15.8% | 27.7% | 31.2% | 36.6% | 36.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 60.1% [57.0, 63.1] | 53.9% | 36.6% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 72.6% [69.8, 75.3] | 45.0% | 31.2% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 78.0% [75.3, 80.5] | 53.6% | 27.7% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 12.4% | 12.4% | 18.4% | 19.7% | 20.9% | 45.4% | 45.4% |
| interference rate | 10.5% | 10.5% | 18.5% | 29.5% | 31.8% | 34.1% | 34.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 20.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 45.4% [42.3, 48.5] | 55.6% | 34.1% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 20.9% [18.5, 23.5] | 51.9% | 31.8% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 19.7% [17.4, 22.3] | 51.7% | 18.5% | 0.0% |
