# Lab run 20261215-bal3a_refine_seq-c028152a

66450 games in 364.0 s (182.6 games per second, 4 workers). Seed 31, turn cap 400, epsilon 0.1, lookahead 2.
These numbers describe the lab policies, which are heuristics, not optimal play. Intervals are 95 percent Wilson intervals.

## Sweep of the side offsets (list of 443 combinations)

Side share is player 1's share of the decided games of a preset. One row per preset is in sweep.csv.
Caveat: few games per preset, so a single preset is noisy. Read the intervals, not the ranking.

### sequential vs sequential, order 1-2-3-4-5 (443 presets, 150 games each)

| quantile over presets | min | 10% | 25% | median | 75% | 90% | max |
|---|---|---|---|---|---|---|---|
| player 1 share of decided | 25.3% | 40.0% | 46.0% | 51.3% | 56.7% | 69.3% | 95.3% |
| interference rate | 8.3% | 9.1% | 10.2% | 17.7% | 21.1% | 25.4% | 62.6% |
| stalled games | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

Presets with a side share within 5 points of 50%: 48.1%.

Most balanced presets found (the interval says how little that means):

| preset | games | player 1 share of decided | first mover wins | interference | stalled |
|---|---|---|---|---|---|
| `diagram_3@o=104,42,73,22,18` | 150 | 50.0% [42.1, 57.9] | 52.0% | 10.1% | 0.0% |
| `diagram_3@o=104,43,73,22,18` | 150 | 50.0% [42.1, 57.9] | 52.0% | 10.1% | 0.0% |
| `diagram_3@o=104,44,73,22,18` | 150 | 50.0% [42.1, 57.9] | 52.0% | 10.1% | 0.0% |
