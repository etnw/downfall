# Lab run 20261215-bal2a_screen_pipe-9244c3c3

16350 games in 491.0 s (33.3 games per second, 4 workers). Seed 21, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 327 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### pipeline vs pipeline, order 1-2-3-4-5 (327 presets, 50 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 18.0% | 42.0% | 48.0% | 56.0% | 64.0% | 72.0% | 86.0% |
| interference rate | 6.5% | 8.8% | 10.3% | 15.8% | 24.3% | 34.9% | 75.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 29.4%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=246,47,111,88,54` | 50 | 50.0% [36.6, 63.4] | 44.0% | 14.9% | 0.0% |
| `diagram_3@o=270,80,119,86,63` | 50 | 50.0% [36.6, 63.4] | 56.0% | 8.3% | 0.0% |
| `diagram_3@o=241,87,131,15,28` | 50 | 50.0% [36.6, 63.4] | 36.0% | 11.9% | 0.0% |
