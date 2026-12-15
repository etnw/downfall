# Lab run 20261215-bal5d_rich_robust_eps02-70b509f4

8000 games in 120.4 s (66.5 games per second, 4 workers). Seed 57, turn cap 400, epsilon 0.2, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 2 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 49.2% | 49.2% | 49.2% | 57.5% | 57.5% | 57.5% | 57.5% |
| interference rate | 18.3% | 18.3% | 18.3% | 19.4% | 19.4% | 19.4% | 19.4% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 50.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 49.2% [46.1, 52.3] | 53.0% | 19.4% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 57.5% [54.4, 60.5] | 51.5% | 18.3% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 44.8% | 44.8% | 44.8% | 48.5% | 48.5% | 48.5% | 48.5% |
| interference rate | 19.9% | 19.9% | 19.9% | 42.3% | 42.3% | 42.3% | 42.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 50.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 48.5% [45.4, 51.6] | 49.3% | 19.9% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 44.8% [41.7, 47.9] | 51.6% | 42.3% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 72.6% | 72.6% | 72.6% | 78.6% | 78.6% | 78.6% | 78.6% |
| interference rate | 23.5% | 23.5% | 23.5% | 30.0% | 30.0% | 30.0% | 30.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 72.6% [69.8, 75.3] | 48.6% | 30.0% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 78.6% [76.0, 81.0] | 47.6% | 23.5% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 21.7% | 21.7% | 21.7% | 25.5% | 25.5% | 25.5% | 25.5% |
| interference rate | 20.1% | 20.1% | 20.1% | 29.3% | 29.3% | 29.3% | 29.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 25.5% [22.9, 28.3] | 51.1% | 20.1% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 21.7% [19.3, 24.4] | 52.1% | 29.3% | 0.0% |
