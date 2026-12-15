# Lab run 20261215-bal5d_rich_confirm_seed55-fc1584d6

10000 games in 150.5 s (66.5 games per second, 4 workers). Seed 55, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 2 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 46.6% | 46.6% | 46.6% | 51.4% | 51.4% | 51.4% | 51.4% |
| interference rate | 18.7% | 18.7% | 18.7% | 19.2% | 19.2% | 19.2% | 19.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 51.4% [48.3, 54.5] | 51.6% | 19.2% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 46.6% [43.5, 49.7] | 53.0% | 18.7% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 48.3% | 48.3% | 48.3% | 50.3% | 50.3% | 50.3% | 50.3% |
| interference rate | 20.9% | 20.9% | 20.9% | 46.5% | 46.5% | 46.5% | 46.5% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 50.3% [47.2, 53.4] | 47.7% | 20.9% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 48.3% [45.2, 51.4] | 52.9% | 46.5% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 83.5% | 83.5% | 83.5% | 83.8% | 83.8% | 83.8% | 83.8% |
| interference rate | 25.9% | 25.9% | 25.9% | 31.1% | 31.1% | 31.1% | 31.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 83.5% [81.1, 85.7] | 50.5% | 31.1% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 83.8% [81.4, 86.0] | 48.0% | 25.9% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 17.5% | 17.5% | 17.5% | 17.5% | 17.5% | 17.5% | 17.5% |
| interference rate | 21.9% | 21.9% | 21.9% | 30.7% | 30.7% | 30.7% | 30.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 17.5% [15.3, 20.0] | 51.7% | 30.7% | 0.0% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 17.5% [15.3, 20.0] | 49.5% | 21.9% | 0.0% |
### hunter vs hunter, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 43.0% | 43.0% | 43.0% | 51.2% | 51.2% | 51.2% | 51.2% |
| interference rate | 20.1% | 20.1% | 20.1% | 22.7% | 22.7% | 22.7% | 22.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 50.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 51.2% [48.1, 54.3] | 49.2% | 20.1% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 43.0% [40.0, 46.1] | 52.0% | 22.7% | 0.0% |
