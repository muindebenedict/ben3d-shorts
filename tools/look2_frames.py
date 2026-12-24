#!/usr/bin/env python3
"""Look v2: judge the pictures of engine/scripts/h25-look2-frames.mjs.
usage: python3 tools/look2_frames.py <dir> [out.md]
1. film against alone: the same frame, drawn after others in one tab / drawn alone. More than 0.1 % of the picture off by more than 12 = a frame leaves something behind: FAIL.
2. plain against old: look v2 with every colour part off / the original look. What is left must be edges only, so every shadow has the shape and the place of the original. More than 1 % off by more than 24 = FAIL."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

D = Path(sys.argv[1]); load = lambda f: np.asarray(Image.open(f).convert("RGB")).astype(int); bad = 0; rows = []
for a, b, what, d, lim in (("film", "alone", "later frame of a film = drawn alone", 12, 0.1), ("plain", "old", "shadows where the original has them", 24, 1.0)):
    for f in sorted(D.glob(f"*__{a}.png")):
        n = f.name[: -len(f"__{a}.png")]; x, y = load(f), load(D / f"{n}__{b}.png")
        if x.shape != y.shape: rows.append((what, n, "size differs", "-", "FAIL")); bad += 1; continue
        e = np.abs(x - y).max(axis=2); p = 100 * (e > d).mean(); fail = p > lim; bad += fail; rows.append((what, n, f"{p:.3f} % (limit {lim} %)", int(e.max()), "FAIL" if fail else "pass"))
md = ["### Frames of a film", "", "| test | picture | off | max | result |", "|---|---|---|---|---|"] + ["| " + " | ".join(map(str, r)) + " |" for r in rows] + ["", f"{len(rows) - bad} of {len(rows)} pass", ""]
print("\n".join(md)); len(sys.argv) > 2 and Path(sys.argv[2]).write_text("\n".join(md), "utf8"); sys.exit(1 if bad or not rows else 0)
