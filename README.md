# Downfall lab data

Raw data of the Downfall measurement lab (`tools/lab` on the code branches `analysis-lab` and `main`). This branch has no code and no history in common with the code branches: it holds one folder per lab run, this file and `SCHEMA.md` (the data dictionary, copied from `tools/lab/SCHEMA.md`).

## Layout

```
<runid>/manifest.json        code version, options, seeds, full geometry of every preset, batches
<runid>/games.jsonl.gz       one row per game, every metric
<runid>/positions.jsonl.gz   sampled positions (garble opportunity, zugzwang)
<runid>/logs.jsonl.gz        full engine logs: first 200 games, and every stalled or forced wrong order game
<runid>/summary.json         the tables as numbers
<runid>/summary.md           the tables as text
<runid>/sweep.csv            sweeps only: one row per preset
```

A run id is the date, a label and a short hash of the options. Files above 18 MB would be split into `games-0001.jsonl.gz` and so on; none of the runs here needed that.

## Runs

| run | what |
|---|---|
| `20261214-a_default-566c49dc` | null experiment (1000 games per preset) and eight policy pairs on `diagram_3` with the placeholder offsets, 1000 games each, every game checked against the real engine |
| `20261214-b_offsets0-c720ec5f` | `diagram_3` with side offsets 0,0,0,0,0 |
| `20261214-b_best_estimate-d18be960` | preset `best_estimate`, four policy pairs |
| `20261214-e_orders-09ad8721` | starting orders 5-4-3-2-1 and 5-5-3-3-1/4-4-2-2-1, five policy pairs, 400 games each |
| `20261214-d_grid60_seq-b9f676b8` | all 144 side offset combinations on a 60 degree grid, sequential vs sequential, 300 games each |
| `20261214-d_grid30_sample_seq-8e7fe9d3` | 300 random combinations of the 30 degree grid, sequential, 200 games each |
| `20261214-d_grid20_sample_seq-fc8b5270` | 300 random combinations of the 20 degree grid, sequential, 200 games each |
| `20261214-d_grid60_pipe-c5de0fb2` | all 144 combinations of the 60 degree grid, pipeline vs pipeline, 100 games each |
| `20261214-f_confirm-5a758adf`, `-925e4573`, `-fb69a807` | three balanced candidates played again, 1000 games per pair, seed 7 |

206800 games in total. The findings drawn from them are in `tools/lab/results/FINDINGS.md` on the code branch.

### Balance search (15 December 2026)

27 runs with 622260 games, all with a list of side offset combinations (`--combos`) on `diagram_3`. Report and run table with the options of every run: `tools/lab/results/balance/REPORT.md` on the code branch. The screening runs keep the engine logs of their first 20 games only (`--log-first 20 --no-forced-logs`) and sample 1 or 2 percent of the positions; any game can still be replayed from its row.

| runs | what |
|---|---|
| `20261215-bal1_screen_seq-9298f0ed`, `20261215-bal1b_screen_seq-1597e4d0` | stage 1: 1599 combinations, sequential vs sequential, 60 games, then 120 more for 593 of them |
| `20261215-bal2a_screen_pipe-9244c3c3`, `20261215-bal2b_screen_mixed-85705e08`, `20261215-bal2c_shortlist-55721558`, `20261215-bal2c_shortlist_seq-03d49f3b` | stage 2: pipeline vs pipeline and pipeline against sequential in both seatings on the survivors |
| `20261215-bal3a_refine_seq-c028152a`, `20261215-bal3b_refine_pipe-281bf527`, `20261215-bal3b_refine_seq-41827eff`, `20261215-bal3c_semifinal_pipe-95541499`, `20261215-bal3c_semifinal_seq-91213fda` | stage 3: neighbours, alignment shifts of 1 to 5 degrees, wheel sweeps, semifinal |
| `20261215-bal4_confirm_seed41-394e078a`, `20261215-bal4_confirm_seed42-77da68e7` | stage 4: five finalists, five policy pairs, 1000 games each, two fresh seeds; the first with every game checked against the real engine and with full logs |
| `20261215-bal4_robust_eps005-bb299a8e`, `20261215-bal4_robust_eps02-7c94e8d0`, `20261215-bal4_robust_look1-c0787aa0` | the same finalists with epsilon 0.05, epsilon 0.2, pipeline lookahead 1 |
| `20261215-bal5a_rich_grid_seq-dcba8693`, `20261215-bal5b_rich_pipe-a54b5fec`, `20261215-bal5c_rich_semifinal_pipe-a75ac553`, `20261215-bal5c_rich_semifinal_seq-2121f3d3` | stage 5: wheels 3, 4, 5 on the equal sides offsets, wheels 1 and 2 on a grid |
| `20261215-bal5d_rich_confirm_seed54-4fa28799`, `20261215-bal5d_rich_confirm_seed55-fc1584d6`, `20261215-bal5d_rich_robust_eps005-11ee8580`, `20261215-bal5d_rich_robust_eps02-70b509f4`, `20261215-bal5d_rich_robust_look1-5162beee` | two more finalists: confirmation (the first with the engine check) and robustness |
| `20261215-bal5e_shifts_seq-0a387e52` | alignment shifts of the offsets of the preset `balanced_1` |

## Loading

Python, standard library only:

```python
import glob, gzip, json
rows = []
for path in sorted(glob.glob('20261214-a_default-566c49dc/games*.jsonl.gz')):
    with gzip.open(path, 'rt', encoding='utf-8') as f:
        rows += [json.loads(line) for line in f if line.strip()]
```

Shell: `gzip -dc <runid>/games.jsonl.gz | head`.

SQLite, from a checkout of the code branch (builds `tools/lab/out/lab.sqlite`, about 440 MB for all runs here):

```
npm run lab -- sqlite --data-dir /path/to/this/checkout 20261214-a_default-566c49dc 20261214-d_grid60_seq-b9f676b8
```

or directly: `python3 tools/lab/to_sqlite.py lab.sqlite <run folder> [<run folder> ...]`.

One game again, as an engine log: `npm run lab -- replay --data-dir /path/to/this/checkout <runid> <game number>`. Use the code commit named in the run's `manifest.json` (`code.commit`) to get exactly the same game.
