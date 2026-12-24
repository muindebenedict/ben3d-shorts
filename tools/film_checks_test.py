#!/usr/bin/env python3
"""Self test of film_flicker.py and film_blink.py on small made-up films: camera moves must pass, real flicker must be found, at rest and in the middle of a move.
usage: py tools/film_checks_test.py [part of a name]      about a minute, exit 1 when a check is blind or cries wolf"""
import contextlib, io, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film_blink, film_flicker
W, H, WW, HH = 480, 270, 1500, 520
rng = np.random.default_rng(4)


def world():
    """a wall with boards and tiles (they repeat), posters, a floor: the hard case for a pan"""
    w = np.full((HH, WW, 3), (214, 176, 140), np.float32); w[:, (np.arange(WW) // 14) % 2 == 0] -= 26; y = np.arange(HH); w[y > 330] = (120, 86, 64); t = ((np.arange(WW)[None] // 24 + y[:, None] // 24) % 2 == 0) & (y[:, None] > 400); w[t] += 40
    for _ in range(46): x, q, a, b = rng.integers(0, WW - 90), rng.integers(20, HH - 80), rng.integers(24, 90), rng.integers(20, 74); w[q:q + b, x:x + a] = rng.integers(30, 235, 3)
    return w


def shot(w, cx, cy, z=1.0):
    return lambda: _shot(w, cx, cy, z)


def _shot(w, cx, cy, z):
    ys = np.clip(cy + (np.arange(H) - H / 2) / z, 0, HH - 1.01); xs = np.clip(cx + (np.arange(W) - W / 2) / z, 0, WW - 1.01); j, i = ys.astype(int), xs.astype(int); v, u = (ys - j)[:, None, None].astype(np.float32), (xs - i)[None, :, None].astype(np.float32); a, b = w[j], w[j + 1]; return (a[:, i] * (1 - v) * (1 - u) + a[:, i + 1] * (1 - v) * u + b[:, i] * v * (1 - u) + b[:, i + 1] * v * u).astype(np.float32)


def film(path, frames):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(np.clip(f(), 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()


def main(only=""):
    w = world(); ease = lambda u: np.clip(u, 0, 1) ** 3 * (20 + np.clip(u, 0, 1) * (-45 + np.clip(u, 0, 1) * (36 - 10 * np.clip(u, 0, 1)))); lit = w.copy(); lit[120:300, 640:800] -= 22; blur = lambda x0, x1, n=9: lambda: sum(_shot(w, x0 + (x1 - x0) * i / n, 230, 1) for i in range(n)) / n
    loud = w.copy(); loud[:, :] = np.where(((np.arange(WW)[None] // 17 + np.arange(HH)[:, None] // 13) % 2 == 0)[..., None], (235, 60, 40), (40, 90, 210)); loud[:, 400:460] = (30, 180, 60)
    pan = lambda n: [300 + 14.0 * i for i in range(n)]  # half a board and a tile step a frame: a still eye sees them swap
    T = {  # name: frames, flicker must be found, blink must be found
        "still picture": ([shot(w, 700, 230)] * 40, 0, 0),
        "whip with smear": ([shot(w, 300, 230)] * 10 + [blur(300 + 800 * ease(i / 16), 300 + 800 * ease((i + 0.9) / 16)) for i in range(16)] + [shot(w, 1100, 230)] * 14, 0, 0),
        "whip, sharp": ([shot(w, 300, 230)] * 10 + [shot(w, 300 + 800 * ease(i / 16), 230) for i in range(16)] + [shot(w, 1100, 230)] * 14, 0, 0),
        "follow past boards": ([shot(w, x, 230) for x in pan(56)], 0, 0),
        "odd steps, strong colours": ([shot(loud, 300 + 6.0 * i, 230) for i in range(40)], 0, 0),  # 3 pixels of the small picture a frame: half a colour pixel
        "half a pixel a frame": ([shot(loud, 700, 200 + 1.0 * i) for i in range(40)], 0, 0),
        "wrong tab, half pixel tilt": ([shot(lit if i % 2 else w, 700, 200 + 1.0 * i) for i in range(40)], 1, None),
        "zoom through": ([shot(w, 700, 230, 1.0 + 0.004 * i) for i in range(14)] + [shot(w, 700, 230, 1.06 * 1.11 ** i) for i in range(20)], 0, 0),
        "slow push": ([shot(w, 700, 230, 1 + 0.002 * i) for i in range(50)], 0, 0),
        "wrong tab, at rest": ([shot(lit if i % 2 else w, 700, 230) for i in range(40)], 1, None),
        "wrong tab, in a follow shot": ([shot(lit if i % 2 else w, 420 + 11.0 * i, 230) for i in range(44)], 1, None),
        "wrong tab, in a slow push": ([shot(lit if i % 2 else w, 700, 230, 1 + 0.003 * i) for i in range(44)], 1, None),
        "two surfaces, at rest": ([shot(lit if (i // 2) % 2 else w, 700, 230) for i in range(40)], None, 1),
        "two surfaces, in a pan": ([shot(lit if (i // 2) % 2 else w, 500 + 5.0 * i, 230) for i in range(44)], None, 1)}
    bad = 0
    with tempfile.TemporaryDirectory() as d:
        for n, (fr, a, b) in T.items():
            if only not in n: continue
            p = os.path.join(d, "t.mp4"); film(p, fr); o = io.StringIO()
            with contextlib.redirect_stdout(o): k = film_flicker.check(p); film_blink.run(p, os.path.join(d, "b"), "t")
            t = o.getvalue(); pops = int(t.split("POP ")[1].split(",")[0]); g = int(t.strip().splitlines()[-1].split(":")[1].split()[0]); ok = (a is None or (k > 0) == bool(a)) and (b is None or (g > 0) == bool(b)) and (a != 0 or pops == 0); bad += not ok; print(f"{'ok ' if ok else 'BAD'} {n:28s} swaps {k}, pops {pops}, blinking {g}", flush=True)
    print(f"{len(T)} films, {bad} wrong"); return bad


if __name__ == "__main__": sys.exit(1 if main(*sys.argv[1:2]) else 0)
