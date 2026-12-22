#!/usr/bin/env python3
"""One compact contact strip of the kit 3 smoke film: run cycle, braking, every frame of a spoken line with its sound, and the other shots.
usage: smoke_strip.py film.mp4 phonemes.json measured.json out.jpg      (any size, measured at 1280x720; 30 fps)"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
film, ph, meas, out = sys.argv[1:5]; W, H, CW = 1280, 720, 190
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-map", "0:v:0", "-vf", "scale=1280:720", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
V = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3); P = json.load(open(ph)); M = json.load(open(meas)); at = {s["id"]: s["from"] for s in M["shots"]}
try: F = ImageFont.truetype("DejaVuSans-Bold.ttf", 14)
except OSError: F = ImageFont.load_default()
def tile(i, box, size, label): im = Image.fromarray(V[i]).crop(box).resize(size, Image.LANCZOS); c = Image.new("RGB", (size[0], size[1] + 20), "#1c2036"); c.paste(im, (0, 0)); ImageDraw.Draw(c).text((4, size[1] + 2), label, fill="#ffe9a8", font=F); return c
def rows(tiles, n): return [tiles[i:i + n] for i in range(0, len(tiles), n)]
def snd(t): q = [x for x in P if x["start"] - 0.001 <= t < x["end"]]; return f'{q[0]["p"]} {q[0]["word"]}' if q else "(silence)"
S = []
S.append(("RUN: 12 frames in a row, one leg cycle (camera tracks)", rows([tile(i, (278, 60, 678, 720), (CW, 314), f"f{i}") for i in range(26, 38)], 12)))
S.append(("RUN first frames, then BRAKE + startled take", rows([tile(i, (230, 60, 890, 720), (CW, CW), f"f{i}") for i in [0, 1, 2, 3] + [at["stop"] + k for k in (0, 7, 9, 11, 14, 18, 22, 26, 28, 30, 33, 36, 40, 44, 47)] + [at["talk"] + k for k in (1, 9, 14, 20, 26)]], 12)))
S.append(("BRAKE, FEET ONLY: 24 frames in a row", rows([tile(at["stop"] + k, (380, 480, 860, 720), (CW, CW // 2), f"f{at['stop'] + k}") for k in range(5, 29)], 12)))
S.append(('LIPS: "Bob put my map" + pause, every frame (time, sound)', rows([tile(i, (360, 180, 780, 600), (CW, CW), f"{i / 30:.2f} {snd(i / 30)}") for i in range(134, 170)], 12)))
pick = [("gesture", 14), ("gesture", 30), ("gesture", 52), ("gesture", 62), ("cab", 12), ("cab", 40), ("inside", 8), ("inside", 20), ("dog", 10), ("dog", 32), ("crowd", 14), ("crowd", 20), ("crowd", 27), ("crowd", 45), ("crowd", 60)]
S.append(("OTHER SHOTS", rows([tile(at[a] + k, (0, 0, W, H), (456, 256), f"{a} +{k}") for a, k in pick], 5)))
h = sum(30 + sum(r[0].height + 4 for r in rs) for _, rs in S); A = Image.new("RGB", (CW * 12, h), "#10121f"); d = ImageDraw.Draw(A); y = 0
for t, rs in S:
    d.text((6, y + 7), t, fill="white", font=F); y += 30
    for r in rs:
        x = 0
        for c in r: A.paste(c, (x, y)); x += c.width
        y += r[0].height + 4
A.save(out, quality=84); print(out, A.size, "frames in film", len(V))
