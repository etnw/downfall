# Lab run 20261215-bal2c_shortlist_seq-03d49f3b

15300 games in 82.3 s (185.9 games per second, 4 workers). Seed 23, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 51 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (51 presets, 300 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 36.0% | 44.3% | 46.3% | 50.7% | 54.0% | 55.0% | 62.0% |
| interference rate | 7.4% | 8.6% | 9.9% | 11.2% | 18.8% | 25.8% | 60.1% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 72.5%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=86,89,0,9.4,6` | 300 | 50.0% [44.4, 55.6] | 52.0% | 11.8% | 0.0% |
| `diagram_3@o=22,49,80,19,25` | 300 | 49.7% [44.0, 55.3] | 50.3% | 9.1% | 0.0% |
| `diagram_3@o=70,33.4,169,9.4,43.6` | 300 | 49.3% [43.7, 55.0] | 48.0% | 60.1% | 0.0% |
