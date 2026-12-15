# Lab run 20261215-bal4_confirm_seed42-77da68e7

25000 games in 449.6 s (55.6 games per second, 4 workers). Seed 42, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 5 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 48.3% | 48.3% | 49.0% | 49.5% | 53.6% | 53.7% | 53.7% |
| interference rate | 9.2% | 9.2% | 10.2% | 18.7% | 19.2% | 20.5% | 20.5% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,41,73,22,18` | 1000 | 49.5% [46.4, 52.6] | 52.1% | 10.2% | 0.0% |
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 49.0% [45.9, 52.1] | 54.8% | 20.5% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 48.3% [45.2, 51.4] | 49.7% | 9.2% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 49.8% | 49.8% | 50.4% | 50.4% | 51.5% | 55.2% | 55.2% |
| interference rate | 9.4% | 9.4% | 21.9% | 42.8% | 43.6% | 58.6% | 58.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 49.8% [46.7, 52.9] | 50.2% | 43.6% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 50.4% [47.3, 53.5] | 49.8% | 21.9% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 1000 | 50.4% [47.3, 53.5] | 47.8% | 9.4% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 56.7% | 56.7% | 79.8% | 81.7% | 87.2% | 95.4% | 95.4% |
| interference rate | 10.5% | 10.5% | 16.0% | 27.1% | 31.0% | 35.8% | 35.8% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 56.7% [53.6, 59.7] | 56.5% | 35.8% | 0.0% |
| `diagram_3@o=88,24.4,0,9.4,43.6` | 1000 | 79.8% [77.2, 82.2] | 45.6% | 31.0% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 81.7% [79.2, 84.0] | 50.3% | 27.1% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 7.3% | 7.3% | 15.9% | 17.7% | 19.2% | 47.1% | 47.1% |
| interference rate | 10.8% | 10.8% | 19.0% | 27.6% | 29.7% | 32.7% | 32.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 20.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 1000 | 47.1% [44.0, 50.2] | 50.1% | 32.7% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 19.2% [16.9, 21.8] | 54.4% | 29.7% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 17.7% [15.5, 20.2] | 53.1% | 19.0% | 0.0% |
### hunter vs hunter, order 1-2-3-4-5 (5 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 47.9% | 47.9% | 51.5% | 54.2% | 54.4% | 55.4% | 55.4% |
| interference rate | 5.4% | 5.4% | 9.4% | 21.9% | 22.1% | 43.4% | 43.4% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.1% | 0.1% |

Presets with a side share within 5 points of 50%: 80.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=93,4,60,75,28` | 1000 | 51.5% [48.4, 54.6] | 46.9% | 5.4% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 1000 | 47.9% [44.8, 51.0] | 52.7% | 9.4% | 0.0% |
| `diagram_3@o=52,24.4,0,9.4,43.6` | 1000 | 54.2% [51.1, 57.3] | 49.0% | 21.9% | 0.0% |
