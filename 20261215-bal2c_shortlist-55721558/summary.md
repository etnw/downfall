# Lab run 20261215-bal2c_shortlist-55721558

18360 games in 391.4 s (46.9 games per second, 4 workers). Seed 23, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 51 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (51 presets, 120 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 30.8% | 40.8% | 45.8% | 50.8% | 55.0% | 57.5% | 63.3% |
| interference rate | 6.9% | 8.2% | 9.5% | 18.7% | 39.3% | 56.0% | 73.4% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 54.9%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=70,1,0,9.4,43.6` | 120 | 50.0% [41.2, 58.8] | 45.0% | 22.0% | 0.0% |
| `diagram_3@o=104,41,73,22,18` | 120 | 50.0% [41.2, 58.8] | 53.3% | 21.9% | 0.0% |
| `diagram_3@o=236,61,27,72,58` | 120 | 50.8% [42.0, 59.6] | 52.5% | 9.5% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (51 presets, 120 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 26.7% | 45.8% | 59.2% | 90.0% | 95.8% | 97.5% | 100.0% |
| interference rate | 8.8% | 10.1% | 11.6% | 14.4% | 25.4% | 31.7% | 59.7% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 9.8%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=70,33.4,14,9.4,43.6` | 120 | 49.2% [40.4, 58.0] | 55.8% | 58.6% | 0.0% |
| `diagram_3@o=70,33.4,19,9.4,43.6` | 120 | 49.2% [40.4, 58.0] | 55.8% | 57.1% | 0.0% |
| `diagram_3@o=70,33.4,87,9.4,43.6` | 120 | 49.2% [40.4, 58.0] | 49.2% | 57.9% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (51 presets, 120 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 0.0% | 1.7% | 5.0% | 14.2% | 39.2% | 60.0% | 75.8% |
| interference rate | 9.5% | 10.4% | 11.2% | 15.8% | 26.6% | 33.6% | 60.2% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 5.9%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=351,33.4,50,9.4,43.6` | 120 | 50.0% [41.2, 58.8] | 55.0% | 29.1% | 0.0% |
| `diagram_3@o=70,33.4,87,9.4,43.6` | 120 | 53.3% [44.4, 62.0] | 48.3% | 57.8% | 0.0% |
| `diagram_3@o=78,33.4,174,54,43.6` | 120 | 46.7% [38.0, 55.6] | 53.3% | 22.7% | 0.0% |
