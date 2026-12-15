# Lab run 20261215-bal2b_screen_mixed-85705e08

29400 games in 626.7 s (46.9 games per second, 4 workers). Seed 22, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 196 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (196 presets, 50 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 26.0% | 36.0% | 42.0% | 50.0% | 56.0% | 64.0% | 72.0% |
| interference rate | 6.9% | 9.1% | 11.1% | 15.9% | 23.9% | 38.4% | 78.8% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 34.7%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=59,24.4,168,4.4,40.6` | 50 | 50.0% [36.6, 63.4] | 28.0% | 33.6% | 0.0% |
| `diagram_3@o=98,3,175,68,5` | 50 | 50.0% [36.6, 63.4] | 44.0% | 9.1% | 0.0% |
| `diagram_3@o=335,46,51,70,65` | 50 | 50.0% [36.6, 63.4] | 48.0% | 12.3% | 0.0% |
### pipeline vs sequential, order 1-2-3-4-5 (196 presets, 50 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 26.0% | 56.0% | 72.0% | 86.0% | 94.0% | 98.0% | 100.0% |
| interference rate | 8.5% | 10.6% | 11.5% | 14.1% | 19.6% | 25.9% | 58.9% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 7.1%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=70,33.4,19,9.4,43.6` | 50 | 50.0% [36.6, 63.4] | 48.0% | 57.1% | 0.0% |
| `diagram_3@o=86,50,136,4,41` | 50 | 50.0% [36.6, 63.4] | 40.0% | 22.4% | 0.0% |
| `diagram_3@o=351,33.4,50,9.4,43.6` | 50 | 50.0% [36.6, 63.4] | 60.0% | 28.5% | 0.0% |
### sequential vs pipeline, order 1-2-3-4-5 (196 presets, 50 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 0.0% | 2.0% | 6.0% | 14.0% | 28.0% | 44.0% | 86.0% |
| interference rate | 9.2% | 10.6% | 11.6% | 14.3% | 19.1% | 25.8% | 59.8% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 3.1%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=70,16,34,47,43.6` | 50 | 52.0% [38.5, 65.2] | 46.0% | 22.9% | 0.0% |
| `diagram_3@o=155,33.4,0,9.4,43.6` | 50 | 52.0% [38.5, 65.2] | 54.0% | 32.3% | 0.0% |
| `diagram_3@o=58,34.4,12,3.4,41.6` | 50 | 46.0% [33.0, 59.6] | 40.0% | 28.7% | 0.0% |
