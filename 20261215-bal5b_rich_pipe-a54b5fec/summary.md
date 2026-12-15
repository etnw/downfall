# Lab run 20261215-bal5b_rich_pipe-a54b5fec

12000 games in 243.3 s (49.3 games per second, 4 workers). Seed 52, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 40 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (40 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 32.0% | 42.0% | 44.0% | 49.0% | 54.0% | 59.0% | 74.0% |
| interference rate | 18.8% | 20.3% | 20.9% | 21.8% | 27.5% | 38.1% | 48.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 47.5%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,36.4,0,9.4,43.6` | 100 | 49.0% [39.4, 58.7] | 47.0% | 48.0% | 0.0% |
| `diagram_3@o=136,54.4,0,9.4,43.6` | 100 | 51.0% [41.3, 60.6] | 53.0% | 25.1% | 0.0% |
| `diagram_3@o=148,54.4,0,9.4,43.6` | 100 | 49.0% [39.4, 58.7] | 53.0% | 24.9% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (40 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 62.0% | 72.0% | 74.0% | 78.0% | 85.0% | 93.0% | 95.0% |
| interference rate | 20.3% | 21.6% | 22.3% | 23.4% | 26.2% | 29.7% | 31.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=346,24.4,0,9.4,43.6` | 100 | 62.0% [52.2, 70.9] | 38.0% | 28.4% | 0.0% |
| `diagram_3@o=148,60.4,0,9.4,43.6` | 100 | 67.0% [57.3, 75.4] | 41.0% | 20.5% | 0.0% |
| `diagram_3@o=76,66.4,0,9.4,43.6` | 100 | 70.0% [60.4, 78.1] | 58.0% | 23.8% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (40 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 7.0% | 10.0% | 12.0% | 14.0% | 22.0% | 28.0% | 34.0% |
| interference rate | 18.2% | 21.6% | 22.2% | 24.1% | 25.4% | 26.9% | 30.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=76,114.4,0,9.4,43.6` | 100 | 34.0% [25.5, 43.7] | 44.0% | 21.2% | 0.0% |
| `diagram_3@o=340,24.4,0,9.4,43.6` | 100 | 31.0% [22.8, 40.6] | 53.0% | 25.4% | 0.0% |
| `diagram_3@o=334,18.4,0,9.4,43.6` | 100 | 30.0% [21.9, 39.6] | 48.0% | 25.2% | 0.0% |
