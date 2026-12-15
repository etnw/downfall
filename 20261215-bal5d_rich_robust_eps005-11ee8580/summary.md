# Lab run 20261215-bal5d_rich_robust_eps005-11ee8580

8000 games in 100.2 s (79.8 games per second, 4 workers). Seed 56, turn cap 400, epsilon 0.05, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 2 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 44.5% | 44.5% | 44.5% | 49.0% | 49.0% | 49.0% | 49.0% |
| interference rate | 18.2% | 18.2% | 18.2% | 19.6% | 19.6% | 19.6% | 19.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 50.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 49.0% [45.9, 52.1] | 50.0% | 19.6% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 44.5% [41.4, 47.6] | 54.5% | 18.2% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 48.2% | 48.2% | 48.2% | 51.5% | 51.5% | 51.5% | 51.5% |
| interference rate | 21.6% | 21.6% | 21.6% | 47.1% | 47.1% | 47.1% | 47.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 51.5% [48.4, 54.6] | 54.7% | 47.1% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 48.2% [45.1, 51.3] | 41.0% | 21.6% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 86.1% | 86.1% | 86.1% | 88.0% | 88.0% | 88.0% | 88.0% |
| interference rate | 27.8% | 27.8% | 27.8% | 32.0% | 32.0% | 32.0% | 32.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 86.1% [83.8, 88.1] | 50.3% | 27.8% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 88.0% [85.8, 89.9] | 49.8% | 32.0% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 10.4% | 10.4% | 10.4% | 14.8% | 14.8% | 14.8% | 14.8% |
| interference rate | 22.5% | 22.5% | 22.5% | 31.1% | 31.1% | 31.1% | 31.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 14.8% [12.7, 17.1] | 51.8% | 31.1% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 10.4% [8.7, 12.4] | 49.4% | 22.5% | 0.0% |
