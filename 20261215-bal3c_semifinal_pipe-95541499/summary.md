# Lab run 20261215-bal3c_semifinal_pipe-95541499

12600 games in 233.2 s (54.0 games per second, 4 workers). Seed 33, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 14 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (14 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 40.0% | 46.7% | 48.0% | 52.0% | 53.3% | 56.3% | 61.0% |
| interference rate | 8.3% | 9.4% | 10.9% | 21.9% | 43.5% | 55.7% | 57.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 78.6%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=207,3,32,22,66` | 300 | 50.7% [45.0, 56.3] | 46.0% | 11.6% | 0.0% |
| `diagram_3@o=93,4,60,75,28` | 300 | 49.0% [43.4, 54.6] | 45.7% | 9.4% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 300 | 48.3% [42.7, 54.0] | 53.0% | 21.9% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (14 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 57.3% | 75.0% | 81.7% | 87.0% | 95.7% | 97.3% | 98.7% |
| interference rate | 9.2% | 10.5% | 13.5% | 15.8% | 30.8% | 40.1% | 40.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 300 | 57.3% [51.7, 62.8] | 54.7% | 35.4% | 0.0% |
| `diagram_3@o=76,33.4,0,9.4,43.6` | 300 | 75.0% [69.8, 79.6] | 53.0% | 40.2% | 0.0% |
| `diagram_3@o=70,12.4,0,9.4,43.6` | 300 | 79.7% [74.8, 83.8] | 46.3% | 40.1% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (14 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 1.3% | 2.3% | 8.7% | 12.3% | 15.3% | 40.3% | 44.3% |
| interference rate | 10.7% | 10.8% | 11.3% | 19.0% | 29.7% | 35.5% | 37.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 0.0%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,0,9.4,43.6` | 300 | 44.3% [38.8, 50.0] | 47.0% | 32.8% | 0.0% |
| `diagram_3@o=70,12.4,0,9.4,43.6` | 300 | 40.3% [34.9, 46.0] | 49.0% | 37.7% | 0.0% |
| `diagram_3@o=76,33.4,0,9.4,43.6` | 300 | 24.0% [19.5, 29.1] | 54.7% | 35.5% | 0.0% |
