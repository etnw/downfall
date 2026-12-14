#!/usr/bin/env python3
"""Build one SQLite file from lab run folders. Python 3 standard library only.

Usage: python3 to_sqlite.py TARGET.sqlite RUN_FOLDER [RUN_FOLDER ...]

Tables: runs, presets, batches, games, positions (see SCHEMA.md).
A run that is already in the file is replaced.
"""
import glob
import gzip
import json
import os
import sqlite3
import sys

GAME_TEXT = {"run", "kind", "preset", "order", "p1", "p2", "reason", "p1_tray_turns", "p2_tray_turns"}
GAME_REAL = {"o1", "o2", "o3", "o4", "o5", "s1", "s2", "s3", "s4", "s5", "p1_hops_per_turn", "p2_hops_per_turn"}
POSITION_TEXT = {"run", "kind", "preset", "wheels", "places"}


def rows_of(folder, base):
    for path in sorted(glob.glob(os.path.join(folder, base + "*.jsonl.gz"))):
        with gzip.open(path, "rt", encoding="utf-8") as handle:
            for line in handle:
                if line.strip():
                    yield json.loads(line)


def sql_type(name, text, real):
    if name in text:
        return "TEXT"
    if name in real:
        return "REAL"
    return "INTEGER"


def quoted(name):
    return '"' + name + '"'


def insert_rows(db, table, rows, text, real):
    columns = None
    batch = []
    count = 0
    for row in rows:
        if columns is None:
            columns = list(row.keys())
            spec = ", ".join(quoted(c) + " " + sql_type(c, text, real) for c in columns)
            db.execute("CREATE TABLE IF NOT EXISTS %s (%s)" % (table, spec))
            statement = "INSERT INTO %s (%s) VALUES (%s)" % (table, ", ".join(quoted(c) for c in columns), ", ".join("?" for c in columns))
        values = []
        for c in columns:
            v = row.get(c)
            values.append(json.dumps(v) if isinstance(v, (list, dict)) else v)
        batch.append(values)
        count += 1
        if len(batch) >= 5000:
            db.executemany(statement, batch)
            batch = []
    if batch:
        db.executemany(statement, batch)
    return count


def table_exists(db, name):
    return db.execute("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", (name,)).fetchone() is not None


def load_run(db, folder):
    with open(os.path.join(folder, "manifest.json"), encoding="utf-8") as handle:
        manifest = json.load(handle)
    plan = manifest["plan"]
    run = manifest["run"]
    for table in ("runs", "presets", "batches", "games", "positions"):
        if table_exists(db, table):
            db.execute("DELETE FROM %s WHERE run = ?" % table, (run,))
    params = plan["params"]
    db.execute(
        "INSERT INTO runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            run,
            manifest["created"],
            manifest["code"]["commit"],
            manifest["code"]["dirty"],
            manifest["node"],
            " ".join(manifest["argv"]),
            plan["seed"],
            plan["turnCap"],
            plan["sampleRate"],
            params["epsilon"],
            params["lookahead"],
            json.dumps(params),
            manifest["workers"],
            manifest["seconds"],
            manifest["games_per_second"],
            plan["totalGames"],
        ),
    )
    for p in plan["presets"]:
        o = p["offsets"]
        s = p["start_angles"]
        db.execute(
            "INSERT INTO presets VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (run, p["id"], p["base"], o[0], o[1], o[2], o[3], o[4], s[0], s[1], s[2], s[3], s[4], p["warnings"], json.dumps(p["geometry"])),
        )
    for b in plan["batches"]:
        db.execute(
            "INSERT INTO batches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (run, b["index"], b["kind"], b["preset"], b["policies"][0], b["policies"][1], b["order"], b["games"], b["firstGame"]),
        )
    games = insert_rows(db, "games", rows_of(folder, "games"), GAME_TEXT, GAME_REAL)
    positions = insert_rows(db, "positions", rows_of(folder, "positions"), POSITION_TEXT, set())
    return run, games, positions


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 1
    target = argv[1]
    db = sqlite3.connect(target)
    db.execute(
        "CREATE TABLE IF NOT EXISTS runs (run TEXT PRIMARY KEY, created TEXT, code_commit TEXT, code_dirty INTEGER, node TEXT, argv TEXT, "
        "seed INTEGER, turn_cap INTEGER, sample_rate REAL, epsilon REAL, lookahead INTEGER, params TEXT, workers INTEGER, seconds REAL, "
        "games_per_second REAL, games INTEGER)"
    )
    db.execute(
        "CREATE TABLE IF NOT EXISTS presets (run TEXT, preset TEXT, base TEXT, o1 REAL, o2 REAL, o3 REAL, o4 REAL, o5 REAL, "
        "s1 REAL, s2 REAL, s3 REAL, s4 REAL, s5 REAL, warnings INTEGER, geometry TEXT, PRIMARY KEY (run, preset))"
    )
    db.execute(
        "CREATE TABLE IF NOT EXISTS batches (run TEXT, batch INTEGER, kind TEXT, preset TEXT, p1 TEXT, p2 TEXT, \"order\" TEXT, "
        "games INTEGER, first_game INTEGER, PRIMARY KEY (run, batch))"
    )
    for folder in argv[2:]:
        run, games, positions = load_run(db, folder.rstrip("/"))
        print("%s: %d games, %d positions" % (run, games, positions))
    if table_exists(db, "games"):
        db.execute("CREATE INDEX IF NOT EXISTS games_preset ON games (preset)")
        db.execute("CREATE INDEX IF NOT EXISTS games_pair ON games (p1, p2)")
        db.execute("CREATE INDEX IF NOT EXISTS games_run_game ON games (run, game)")
    if table_exists(db, "positions"):
        db.execute("CREATE INDEX IF NOT EXISTS positions_preset ON positions (preset)")
        db.execute("CREATE INDEX IF NOT EXISTS positions_run_game ON positions (run, game)")
    db.commit()
    db.close()
    print("wrote " + target)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
