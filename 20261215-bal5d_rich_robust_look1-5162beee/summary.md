# Lab run 20261215-bal5d_rich_robust_look1-5162beee

8000 games in 30.0 s (266.5 games per second, 4 workers). Seed 58, turn cap 400, epsilon 0.1, lookahead 1.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 2 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 45.8% | 45.8% | 45.8% | 52.9% | 52.9% | 52.9% | 52.9% |
| interference rate | 18.5% | 18.5% | 18.5% | 19.1% | 19.1% | 19.1% | 19.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 52.9% [49.8, 56.0] | 52.9% | 19.1% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 45.8% [42.7, 48.9] | 55.4% | 18.5% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 47.2% | 47.2% | 47.2% | 47.4% | 47.4% | 47.4% | 47.4% |
| interference rate | 21.0% | 21.0% | 21.0% | 45.9% | 45.9% | 45.9% | 45.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 47.4% [44.3, 50.5] | 51.2% | 45.9% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 47.2% [44.1, 50.3] | 49.8% | 21.0% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 80.3% | 80.3% | 80.3% | 80.6% | 80.6% | 80.6% | 80.6% |
| interference rate | 25.6% | 25.6% | 25.6% | 32.6% | 32.6% | 32.6% | 32.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 80.3% [77.7, 82.6] | 51.1% | 25.6% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 80.6% [78.0, 82.9] | 52.4% | 32.6% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 17.6% | 17.6% | 17.6% | 22.9% | 22.9% | 22.9% | 22.9% |
| interference rate | 22.3% | 22.3% | 22.3% | 29.9% | 29.9% | 29.9% | 29.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 22.9% [20.4, 25.6] | 52.1% | 29.9% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 17.6% [15.4, 20.1] | 49.0% | 22.3% | 0.0% |
