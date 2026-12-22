"""Chunk plan of a cloud act render (.github/workflows/film-h25.yml). Reads 02-videos/friction-ep1/render_a<act>.json:
  {"act": 3, "comp": "FrictionAct3", "total": 7090, "chunks": 16, "rerender": "all" | [2, 3], "old_run": "<run id>"}
The first (total % chunks) chunks get one frame more, so the ranges cover 0..total-1 exactly once.
  film_plan.py <act> matrix          -> GitHub outputs: matrix (JSON of the chunks to render), comp, total, chunks, rerender, old_run
  film_plan.py <act> ranges          -> "n start count source" per line, for the stitch job
"""
import json, sys
from pathlib import Path

act, what = sys.argv[1], sys.argv[2]
ep = Path(__file__).resolve().parent.parent / "02-videos/friction-ep1"
c = json.loads((ep / f"render_a{act}.json").read_text()); total, n = c["total"], c["chunks"]
beats = json.loads((ep / f"act{act}_beats.json").read_text()); assert beats["frames"] == total, (beats["frames"], total)
every = set(range(1, n + 1)); redo = every if c["rerender"] == "all" else set(c["rerender"]); assert redo and redo <= every
assert redo == every or c.get("old_run"), "a partial render needs the run whose film it patches"
rows, at = [], 0
for i in range(1, n + 1):
    k = total // n + (i <= total % n); rows.append((i, at, k)); at += k
assert at == total and max(r[2] for r in rows) <= 500, rows
if what == "matrix":
    print("matrix=" + json.dumps({"include": [{"n": str(i), "range": f"{a}-{a + k - 1}", "count": str(k)} for i, a, k in rows if i in redo]}))
    for key, v in (("comp", c["comp"]), ("total", total), ("chunks", n), ("old_run", c.get("old_run", "")), ("partial", str(redo != every).lower())): print(f"{key}={v}")
else:
    for i, a, k in rows: print(i, a, k, "new" if i in redo else "old")
