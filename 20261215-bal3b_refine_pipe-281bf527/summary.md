# Lab run 20261215-bal3b_refine_pipe-281bf527

18300 games in 370.4 s (49.4 games per second, 4 workers). Seed 32, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 61 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (61 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 27.0% | 39.0% | 46.0% | 52.0% | 56.0% | 62.0% | 75.0% |
| interference rate | 7.6% | 9.0% | 19.1% | 40.9% | 52.7% | 54.9% | 59.0% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 47.5%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=349,33.4,50,9.4,43.6` | 100 | 50.0% [40.4, 59.6] | 52.0% | 49.2% | 0.0% |
| `diagram_3@o=76,33.4,0,9.4,43.6` | 100 | 51.0% [41.3, 60.6] | 55.0% | 55.6% | 0.0% |
| `diagram_3@o=155,42.4,0,9.4,43.6` | 100 | 49.0% [39.4, 58.7] | 53.0% | 38.3% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (61 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 43.0% | 55.0% | 62.0% | 80.0% | 90.0% | 96.0% | 98.0% |
| interference rate | 8.8% | 9.8% | 15.6% | 28.3% | 35.1% | 39.5% | 40.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 6.6%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=334,33.4,0,9.4,43.6` | 100 | 47.0% [37.5, 56.7] | 61.0% | 25.1% | 0.0% |
| `diagram_3@o=340,33.4,0,9.4,43.6` | 100 | 47.0% [37.5, 56.7] | 61.0% | 25.4% | 0.0% |
| `diagram_3@o=351,33.4,52,9.4,43.6` | 100 | 47.0% [37.5, 56.7] | 63.0% | 28.3% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (61 presets, 100 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 1.0% | 3.0% | 11.0% | 20.0% | 34.0% | 45.0% | 57.0% |
| interference rate | 10.6% | 10.9% | 18.3% | 29.3% | 34.9% | 37.7% | 41.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 9.8%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=155,33.4,2,9.4,43.6` | 100 | 50.0% [40.4, 59.6] | 56.0% | 32.1% | 0.0% |
| `diagram_3@o=46,33.4,0,9.4,43.6` | 100 | 48.0% [38.5, 57.7] | 50.0% | 37.6% | 0.0% |
| `diagram_3@o=58,33.4,0,9.4,43.6` | 100 | 48.0% [38.5, 57.7] | 46.0% | 37.9% | 0.0% |
