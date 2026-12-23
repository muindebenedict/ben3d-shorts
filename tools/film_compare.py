#!/usr/bin/env python3
"""Old film against new film of the same act: which shots look different, and how much (after an engine fix, before anything is replaced).
usage: python3 tools/film_compare.py <old.mp4> <new.mp4> <shots.json> <chunks> <outdir>
Writes <outdir>/compare.json {shot: [share of the picture that changed 0..1, strongest change 0..255]}, compare.md, and sheet_<n>.jpg: old | new | difference x 4 at the
frame that differs most, for every shot where at least 1.5 % of the picture changed. A change = more than 4 levels in a 15 x 15 block of the 480 x 270 picture."""
import json, subprocess as sp, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
old, new, shots, chunks, out = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3])), int(sys.argv[4]), Path(sys.argv[5]); out.mkdir(parents=True, exist_ok=True)
W, H, B = 480, 270, 15
P = [sp.Popen(["ffmpeg", "-v", "error", "-threads", "2", "-i", v, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=sp.PIPE) for v in (old, new)]
total = shots[-1][1] + shots[-1][2]; at = [i for i, (_, f, d) in enumerate(shots) for _ in range(d)]; R = [[0.0, 0.0, 0, None] for _ in shots]; f = 0
while True:
    a, b = (p.stdout.read(W * H * 3) for p in P)
    if len(a) < W * H * 3 or len(b) < W * H * 3: break
    x, y = (np.frombuffer(q, np.uint8).reshape(H, W, 3) for q in (a, b)); d = np.abs(x.astype(np.int16) - y).mean(2).reshape(H // B, B, W // B, B).mean((1, 3)); share = float((d > 4).mean()); r = R[at[f]]
    if r[3] is None or share > r[0]: R[at[f]] = [share, float(d.max()), f, (x.copy(), y.copy())]
    f += 1
assert f == total, (f, total)
size = lambda i: total // chunks + (i < total % chunks); edges = np.cumsum([0] + [size(i) for i in range(chunks)]); need = {}
rows = ["| shot | time | part of the picture that changed | strongest | chunk |", "|---|---|---|---|---|"]; big = []
for (k, s, n), r in zip(shots, R):
    c = sorted({int(np.searchsorted(edges, q, "right")) for q in (s, s + n - 1)})
    if r[0] >= 0.015: big.append((k, s, r)); [need.setdefault(q, []).append(k) for q in c]
    if r[0] > 0: rows.append(f"| {k} | {s / 30:.2f} s | {r[0] * 100:.1f} % | {r[1]:.0f} | {' '.join(map(str, c))} |")
json.dump({k: [round(r[0], 4), round(r[1], 1)] for (k, _, _), r in zip(shots, R)}, open(out / "compare.json", "w"))
(out / "compare.md").write_text("\n".join(rows) + f"\n\nshots that changed: {len(big)} of {len(shots)}\nchunks with a changed shot: {sorted(need)}\n"); print((out / "compare.md").read_text())
for n in range(0, len(big), 8):
    s = Image.new("RGB", (W * 3, (H + 16) * len(big[n:n + 8])), "#f4efe4")
    for i, (k, _, r) in enumerate(big[n:n + 8]):
        x, y = r[3]; d = np.clip(128 + (y.astype(int) - x) * 4, 0, 255).astype(np.uint8); s.paste(Image.fromarray(np.concatenate([x, y, d], 1)), (0, i * (H + 16)))
        ImageDraw.Draw(s).text((4, i * (H + 16) + H + 2), f"{k}  frame {r[2]} ({r[2] / 30:.2f} s): {r[0] * 100:.1f} % changed   old | new | difference x 4", fill="#16223B")
    s.save(out / f"sheet_{n // 8 + 1}.jpg", quality=86)
