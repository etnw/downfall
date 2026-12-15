# Lab run 20261215-bal5d_rich_confirm_seed54-4fa28799

10000 games in 294.9 s (33.9 games per second, 4 workers). Seed 54, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.
Engine check: 10000 games replayed on the real engine, 0 differences.

## Sweep of the side offsets (list of 2 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 46.3% | 46.3% | 46.3% | 48.2% | 48.2% | 48.2% | 48.2% |
| interference rate | 18.7% | 18.7% | 18.7% | 19.2% | 19.2% | 19.2% | 19.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 48.2% [45.1, 51.3] | 50.2% | 19.2% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 46.3% [43.2, 49.4] | 54.9% | 18.7% | 0.0% |
### pipeline vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 48.1% | 48.1% | 48.1% | 51.9% | 51.9% | 51.9% | 51.9% |
| interference rate | 21.1% | 21.1% | 21.1% | 46.3% | 46.3% | 46.3% | 46.3% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.1% | 0.1% | 0.1% | 0.1% |

Presets with a side share within 5 points of 50%: 100.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 51.9% [48.8, 54.9] | 54.7% | 46.3% | 0.1% |
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 48.1% [45.0, 51.2] | 50.5% | 21.1% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 83.5% | 83.5% | 83.5% | 84.2% | 84.2% | 84.2% | 84.2% |
| interference rate | 26.1% | 26.1% | 26.1% | 31.4% | 31.4% | 31.4% | 31.4% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 83.5% [81.1, 85.7] | 51.5% | 26.1% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 84.2% [81.8, 86.3] | 48.0% | 31.4% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 19.4% | 19.4% | 19.4% | 20.2% | 20.2% | 20.2% | 20.2% |
| interference rate | 22.0% | 22.0% | 22.0% | 30.6% | 30.6% | 30.6% | 30.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 20.2% [17.8, 22.8] | 48.6% | 22.0% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 19.4% [17.1, 22.0] | 51.4% | 30.6% | 0.0% |
### hunter vs hunter, order 1-2-3-4-5 (2 presets, 1000 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 44.1% | 44.1% | 44.1% | 50.6% | 50.6% | 50.6% | 50.6% |
| interference rate | 20.0% | 20.0% | 20.0% | 22.7% | 22.7% | 22.7% | 22.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 50.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=88,6.4,0,9.4,43.6` | 1000 | 50.6% [47.5, 53.7] | 47.6% | 20.0% | 0.0% |
| `diagram_3@o=76,36.4,0,9.4,43.6` | 1000 | 44.1% [41.1, 47.2] | 51.7% | 22.7% | 0.0% |
