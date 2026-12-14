# Downfall lab data

Raw data of the Downfall measurement lab (`tools/lab` on the code branch `analysis-lab`). This branch has no code and no history in common with the code branches: it holds one folder per lab run, this file and `SCHEMA.md` (the data dictionary, copied from `tools/lab/SCHEMA.md`).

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
