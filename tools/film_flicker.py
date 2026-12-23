#!/usr/bin/env python3
"""Flicker check of a finished film or of one film part.  usage: py tools/film_flicker.py <video> [first frame number] [<video> <first> ...]

Two faults that a contact sheet cannot show:
  POP        a part of the picture jumps away for one frame (or two) and comes back
  ALTERNATE  a part of the picture has two states that swap on every frame, for 6 frames or longer. A film is drawn by two browser tabs in turn,
             so this is what a tab with a wrong state looks like (an empty shadow map, an old texture). Always a real fault, unless a prop shivers there.
Camera shakes and watch / badge pops give harmless POP lines: look at the frames. About 3 s per 400 frames."""
import subprocess as sp, sys
import numpy as np
W, H, B = 240, 135, 15


def check(path, first=0):
    p = sp.Popen(["ffmpeg", "-v", "error", "-threads", "4", "-i", path, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=sp.PIPE)
    blk = lambda x: x.mean(2).reshape(H // B, B, W // B, B).mean((1, 3))
    last, n, pops, run, best = [], 0, {}, np.zeros((H // B, W // B), int), {}
    alts = []

    def close(mask, end):  # blocks whose run of swaps has just ended
        k = mask & (run >= 6)
        if k.any(): alts.append((end - int(run[k].max()), end, int(k.sum()), [int(v) for v in np.argwhere(k)[0]]))
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        last.append(np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32))
        if len(last) >= 3:
            one, two = blk(np.abs(last[-1] - last[-2])), blk(np.abs(last[-1] - last[-3])); on = (one > 2.2) & (two < 0.3 * one)
            close(~on, n); run = np.where(on, run + 1, 0)
        if len(last) == 5:
            a, m, c, d, _ = last; j = blk(np.abs(m - a)); mid = blk(np.abs(c - a))
            for name, q in (("1", (j > 14) & (blk(np.abs(c - a)) < 0.3 * j)), ("2", (j > 14) & (mid > 14) & (blk(np.abs(d - a)) < 0.3 * j))):
                if q.sum() >= 22 or (name == "1" and q.sum() >= 8): pops.setdefault(n - 3, (name, int(q.sum())))
            last.pop(0)
        n += 1
    close(np.ones_like(run, bool), n)
    p.wait(); at = lambda f: f"{first + f} ({(first + f) / 30:.2f} s)"
    print(f"{path.replace(chr(92), '/').split('/')[-1]}: {n} frames, POP {len(pops)}, ALTERNATE {len(alts)}")
    for f, (name, k) in list(pops.items())[:12]: print(f"  POP       frame {at(f)}: {k} blocks for {name} frame(s)")
    if len(pops) > 12: print(f"  POP       and {len(pops) - 12} more")
    spans = []  # overlapping runs are one fault
    for a, e, k, w in sorted(alts):
        if spans and a <= spans[-1][1]: s = spans[-1]; s[1] = max(s[1], e); s[2] += k
        else: spans.append([a, e, k, w])
    for a, e, k, w in spans: print(f"  ALTERNATE frames {at(a)} to {at(e)}: {k} blocks, first at row {w[0]} col {w[1]} of 9 x 16")
    return len(alts)


if __name__ == "__main__":
    a, bad = sys.argv[1:], 0
    while a:
        f = a.pop(0); bad += check(f, int(a.pop(0)) if a and a[0].isdigit() else 0)
    sys.exit(1 if bad else 0)
