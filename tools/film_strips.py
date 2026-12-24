"""Look at a finished act in motion before the owner sees it (light: decodes once, renders nothing). Stills show two moments of a shot; fast moments go wrong between them.
  py tools/film_strips.py strips <video> <outdir> <shots.json> [n]              n moments (8) of every shot in a row, 8 shots per sheet. shots.json = [[id, from, dur], ...] from `node engine/scripts/late-frames.mjs <act> <shots.json>`
  py tools/film_strips.py zoom <video> <out.jpg> <cols> <w> t0:t1:step[:x,y,part] ...   real frames of a fast moment, each row its own crop (step in frames; x, y, part = 0..1 of the picture)
Look for: a hand or forearm cut off by furniture, a prop that leaves the hand or mouth, a pose that jumps across a cut, a vehicle that brakes in its last frames."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
INK, PAPER = "#16223B", "#f4efe4"
def strips(v, o, b, n=8):
    n, o, B, W, H, R = int(n), Path(o), json.load(open(b)), 320, 180, 8; o.mkdir(parents=True, exist_ok=True); want = {}
    for i, (_, f, d) in enumerate(B):
        for j in range(n): want.setdefault(min(f + d - 1, f + round((d - 1) * j / (n - 1))), []).append((i, j))
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-threads", "2", "-i", v, "-vf", f"scale={W}:{H}:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    S = [Image.new("RGB", (W * n, (H + 16) * R), PAPER) for _ in range(-(-len(B) // R))]; f = still = 0; last = None; starts = {x[1] for x in B}
    while len(x := p.stdout.read(W * H * 3)) == W * H * 3:
        a = np.frombuffer(x, np.uint8).reshape(H, W, 3)
        if last is not None and f not in starts: still += np.abs(a.astype(int) - last).mean() < 0.02
        last = a.astype(int)
        for i, j in want.get(f, []): S[i // R].paste(Image.fromarray(a), (j * W, (i % R) * (H + 16)))
        f += 1
    for i, (k, fr, d) in enumerate(B): ImageDraw.Draw(S[i // R]).text((4, (i % R) * (H + 16) + H + 2), f"{i + 1} {k}  {fr / 30:.2f}-{(fr + d) / 30:.2f} s", fill=INK)
    for i, s in enumerate(S): s.save(o / f"strip_{i + 1}.jpg", quality=88)
    print(f"{f} frames, {len(S)} sheets, {still} frozen frames inside shots")
def zoom(v, o, c, w, *rows):
    c, w, h, T = int(c), int(w), int(w) * 9 // 32 * 2, []
    for a in rows:
        p = a.split(":"); f0, f1, st = round(float(p[0]) * 30), round(float(p[1]) * 30), int(p[2]); x, y, q = map(float, p[3].split(",")) if len(p) > 3 else (0, 0, 1); s0 = max(0, f0 // 30 - 1)
        r = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(s0), "-i", v, "-vf", f"select='between(n,{f0 - s0 * 30},{f1 - s0 * 30})*not(mod(n-{f0 - s0 * 30},{st}))',crop={int(1920 * q) // 2 * 2}:{int(1080 * q) // 2 * 2}:{int(1920 * x)}:{int(1080 * y)},scale={w}:{h}", "-frames:v", str((f1 - f0) // st + 1), "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE).stdout; z = w * h * 3
        for i in range(len(r) // z): im = Image.frombytes("RGB", (w, h), r[i * z:(i + 1) * z]); ImageDraw.Draw(im).text((4, 3), f"{(f0 + i * st) / 30:.2f}", fill="red"); T.append(im)
        while len(T) % c: T.append(Image.new("RGB", (w, h), PAPER))
    S = Image.new("RGB", (c * w, h * (len(T) // c))); [S.paste(im, (i % c * w, i // c * h)) for i, im in enumerate(T)]; S.save(o, quality=88)
if __name__ == "__main__": {"strips": strips, "zoom": zoom}[sys.argv[1]](*sys.argv[2:])
