# Balance search: summary

Full write-up: `REPORT.md`. All numbers are between the lab's heuristic policies (sequential, pipeline, hunter) on `diagram_3` with other side offsets, starting order 1-2-3-4-5, standard rules. They say nothing certain about people.

## What was run

27 runs, 622260 games, 117 minutes of lab time on 4 CPUs (15 December 2026). Screening over 2373 combinations of side offsets in five stages (sequential first, then pipeline and the mixed pair, then local refinement and alignment shifts, then a wider search in the richest family), and confirmation of seven finalists with seeds that no screening stage had used: 2000 games per pair, plus 1000 games per pair with epsilon 0.05, epsilon 0.2 and pipeline lookahead 1. 37000 games were replayed on the real engine with 0 differences.

## Confirmed finalists

Player 1 share of the decided games with 95 percent Wilson intervals, 2000 games per pair (mixed: pipeline against sequential, both seatings pooled, 4000 games). Interference: mean of sequential, pipeline and mixed.

| side offsets | preset | sequential | pipeline | mixed | hunter | first mover, worst distance from 50 | interference | robustness: conditions failed of 3 |
|---|---|---|---|---|---|---|---|---|
| `88,6.4,0,9.4,43.6` | `balanced_1` | 49.8% [47.6, 52.0] | 49.2% [47.0, 51.4] | 51.2% [49.7, 52.8] | 50.9% [48.7, 53.1] | 1.6 | 21.4% | 1 (epsilon 0.2: sequential 57.5%) |
| `93,4,60,75,28` | `balanced_2` | 49.7% [47.5, 51.9] | 49.4% [47.2, 51.6] | 50.9% [49.4, 52.5] | 52.2% [50.0, 54.4] | 2.0 | 9.7% | 1 (epsilon 0.05: pipeline 45.0%) |
| `104,41,73,22,18` | `balanced_3` | 50.0% [47.8, 52.1] | 49.9% [47.7, 52.1] | 51.7% [50.2, 53.3] | 46.8% [44.6, 49.0] | 3.8 | 16.5% | 2 (epsilon 0.05: mixed 54.5%; lookahead 1: pipeline 41.0%) |
| `76,36.4,0,9.4,43.6` | | 46.5% [44.3, 48.6] | 50.1% [47.9, 52.3] | 51.1% [49.6, 52.7] | 43.5% [41.4, 45.7] | 3.9 | 32.0% | 3 |
| `52,24.4,0,9.4,43.6` | | 54.2% [52.1, 56.4] | 52.6% [50.4, 54.8] | 50.1% [48.6, 51.7] | 52.9% [50.7, 55.1] | 5.1 | 30.2% | 3 |
| `88,24.4,0,9.4,43.6` | | 53.9% [51.7, 56.1] | 54.6% [52.5, 56.8] | 47.0% [45.5, 48.5] | 53.2% [51.1, 55.4] | 4.4 | 30.4% | 3 |
| `155,33.4,0,9.4,43.6` | | 48.6% [46.4, 50.8] | 51.3% [49.1, 53.5] | 51.4% [49.9, 52.9] | 55.5% [53.3, 57.6] | 5.7 | 37.8% | 2 |

A condition counts as failed when a side share (sequential, pipeline or mixed) is more than 3 points from 50 in its 1000 game run.

## Main points

- Fair is reachable for the default policies: `balanced_1` and `balanced_2` are within 3 points of 50 in all five pairs, in both confirmation seeds, with a first mover share within 2 points.
- Fair and rich together only up to a point: `balanced_1` has about twice the usual interference (19 to 24 percent of turns). Every candidate with 30 percent or more missed the fairness target, has a first mover effect of about 5 points, or plays twin games.
- The richest geometries are the equal sides and their close relatives (58 to 63 percent interference). They are fair by symmetry and degenerate: the loser is one chip short in 99 to 100 percent of the full tray games.
- Interference comes from wheels 3, 4 and 5 being aligned between the two sides. `balanced_1` keeps those three on the equal sides offsets and moves wheels 1 and 2 away.
- No finalist stays within 3 points under every change of the policies' random move share and lookahead. Balance belongs to a geometry together with a way of playing.
- The alignment to the 6 degree key step is decisive: one degree on wheel 4 or 5 can move the side share by 20 points and more. The offsets must be used exactly as given.

## Files

| file | content |
|---|---|
| `REPORT.md` | method, numbers of every stage, finalist tables, robustness, frontier, limits, recommendations, run table |
| `finalists.csv` | every pair of every confirmation and robustness run (from `summary.json`, made with `node tools/lab/balance.js records`) |
| `screening_merged.csv` | one row per combination over all screening runs (`node tools/lab/balance.js merge`); noisy and selected |
| `runs/<run>/sweep.csv`, `summary.md` | per run: one row per combination and pair, and the lab's own summary |
| `lists/*.txt` | the combination lists given to `--combos` |

The game rows, sampled positions, logs and manifests of the runs are on the branch `lab-data`.
