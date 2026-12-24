#!/usr/bin/env python3
"""Look v2: judge the pictures of engine/scripts/h25-look2-frames.mjs, or the shadows of a whole clip.
usage: python3 tools/look2_frames.py <dir> [out.md] [--known-bad]
       python3 tools/look2_frames.py --clip <clip.mp4> <the same without sun shadows.mp4> [out.md]
1. film against alone: the same frame, drawn after others in one tab / drawn alone. More than 0.1 % of the picture off by more than 12 = a frame leaves something behind: FAIL.
2. plain against old: look v2 with every colour part off / the original look. More than 0.1 % off by more than 24 = a shadow without the shape or the place of the original: FAIL.
3. frames 0, 1 and 2 of one tab: brightness of the picture (limit 1 %), and size and depth of the sun shadows and of the figures' ground shadows (limit 5 %). A shadow = the pixels that are more than 6 darker than in the same frame drawn without it.
--known-bad: for the commit that lost its shadows. Right only when tests 1 and 3 BOTH find the mistake."""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image

load = lambda f: np.asarray(Image.open(f).convert("RGB")).astype(float); Y = lambda a: a @ [0.299, 0.587, 0.114]
def shade(pic, without): d = Y(without) - Y(pic); m = d > 6; return 100 * m.mean(), float(d[m].mean()) if m.any() else 0.0  # size in % of the picture, depth
def table(head, rows): return ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)] + ["| " + " | ".join(map(str, r)) + " |" for r in rows]
def finish(md, out): print("\n".join(md)); out and Path(out).write_text("\n".join(md) + "\n", "utf8")
args = [a for a in sys.argv[1:] if a != "--known-bad"]

if args[0] == "--clip":
    clip, off, out = args[1], args[2], (args[3:] or [None])[0]; A = []
    with tempfile.TemporaryDirectory() as t:
        for k, f in (("a", clip), ("b", off)): subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", "scale=iw/2:-2", f"{t}/{k}%04d.png"], check=True)
        a, b = sorted(Path(t).glob("a*.png")), sorted(Path(t).glob("b*.png")); assert len(a) == len(b) > 1, (len(a), len(b)); L = []
        for p, q in zip(a, b): x = load(p); A.append(shade(x, load(q))); L.append(Y(x).mean())
    S, D = np.array(A).T; L = np.array(L); jump = lambda v: 100 * np.abs(np.diff(v) / v[:-1]).max() if (v[:-1] > 0).all() else 999.0; J = [jump(L), jump(S), jump(D)]; fail = J[0] > 2 or J[1] > 10 or J[2] > 10 or S.min() < 0.5
    finish([f"### Shadows through the clip `{Path(clip).name}`", "", *table(["frames", "shadow size, smallest to largest", "depth", "largest step from one frame to the next: brightness / size / depth (limits 2 / 10 / 10 %)", "result"], [(len(S), f"{S.min():.1f} to {S.max():.1f} % of the picture", f"{D.min():.1f} to {D.max():.1f}", " / ".join(f"{j:.2f} %" for j in J), "FAIL" if fail else "pass")]), ""], out); sys.exit(1 if fail else 0)

D, out, known = Path(args[0]), (args[1:] or [None])[0], "--known-bad" in sys.argv; rows, trio, bad = [], [], {1: 0, 2: 0, 3: 0}
for t, a, b, what, d, lim in ((1, "film", "alone", "later frame of a film = drawn alone", 12, 0.1), (2, "plain", "old", "shadows where the original has them", 24, 0.1)):
    for f in sorted(D.glob(f"*__{a}.png")):
        n = f.name[: -len(f"__{a}.png")]; x, y = load(f), load(D / f"{n}__{b}.png")
        if x.shape != y.shape: rows.append((what, n, "size differs", "-", "FAIL")); bad[t] += 1; continue
        e = np.abs(x - y).max(axis=2); p = 100 * (e > d).mean(); fail = p > lim; bad[t] += fail; rows.append((what, n, f"{p:.3f} % (limit {lim} %)", int(e.max()), "FAIL" if fail else "pass"))
off = lambda v: 100 * max(abs(x - v[0]) for x in v) / v[0] if v[0] else (0.0 if not any(v) else 999.0)  # largest change against frame 0
for f in sorted(D.glob("*__nosun0.png")):
    n = f.name[: -len("__nosun0.png")]; F = [load(D / f"{n}__f{i}.png") for i in range(3)]; L = [Y(x).mean() for x in F]; fail = off(L) > 1; cells = [" / ".join(f"{v:.2f}" for v in L)]
    for tag, need in (("nosun", 0.5), ("nofig", 0.05 if n.startswith(("figure", "ground")) else 0.0)):  # `need`: this picture must have such a shadow at all
        S, P = zip(*(shade(x, load(D / f"{n}__{tag}{i}.png")) for i, x in enumerate(F))); fail |= S[0] < need; small = max(S) < 0.02
        if not small: fail |= off(S) > 5 or off(P) > 5
        cells.append("none in this shot" if small else " / ".join(f"{v:.2f}" for v in S) + " %, depth " + " / ".join(f"{v:.1f}" for v in P))
    bad[3] += fail; trio.append((n, *cells, "FAIL" if fail else "pass"))
md = ["### Frames of a film", "", *table(["test", "picture", "off", "max", "result"], rows), ""] + (["### Frames 0 / 1 / 2 in one tab", "", *table(["picture", "brightness (0 to 255)", "sun shadows: share of the picture", "ground shadows of the figures", "result"], trio), ""] if trio else [])
N = len(rows) + len(trio); md += [f"{N - sum(bad.values())} of {N} pass", ""]; finish(md, out)
if known: ok = bad[1] and bad[3]; print("both tests find the old mistake" if ok else f"a test does not see the old mistake: {bad}"); sys.exit(0 if ok else 1)
sys.exit(1 if sum(bad.values()) or not rows or not trio else 0)
