#!/usr/bin/env python3
"""Look v2: the close-up sheets for the merge decision, from the PNG pairs of look2-h25.yml.
usage: python3 tools/look2_approval.py <dir with __old.png / __new.png> <outdir> [--hair-before pair.jpg] [--golden-before pair.jpg]
Writes hair_closeup.jpg (Episode 1), golden_floor.jpg (tiles under the figures) and ssaa_taxi.jpg (supersampling off / on: real pixels, enlarged, phone width).
The --before pictures are pair_*.jpg of an earlier run: their NEW half goes in the middle."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None
def font(n):
    for f in ("DejaVuSans-Bold.ttf", "arialbd.ttf"):
        try: return ImageFont.truetype(f, n)
        except OSError: pass
    return ImageFont.load_default()
F, BG, INK = font(22), "#1D2238", "#F4EFE2"; arr = lambda im: np.asarray(im).astype(float); Y = lambda im: arr(im) @ [0.299, 0.587, 0.114]
def tile(im, text, col): T = Image.new("RGB", (im.width, im.height + 36), BG); T.paste(im, (0, 36)); d = ImageDraw.Draw(T); d.rectangle((0, 0, 7, 35), fill=col); d.text((16, 5), text, fill=INK, font=F); return T
def row(L, gap=12): S = Image.new("RGB", (sum(t.width for t in L) + gap * (len(L) - 1), max(t.height for t in L)), "#0F1326"); x = 0; [(S.paste(t, (sum(q.width + gap for q in L[:i]), 0))) for i, t in enumerate(L)]; return S
def col(L, gap=16): S = Image.new("RGB", (max(t.width for t in L) + 32, sum(t.height + gap for t in L) + gap), "#0F1326"); y = gap; [S.paste(t, (16, gap + sum(q.height + gap for q in L[:i]))) for i, t in enumerate(L)]; return S
def pair(n): a, b = src / f"{n}__old.png", src / f"{n}__new.png"; return (Image.open(a).convert("RGB"), Image.open(b).convert("RGB")) if a.exists() and b.exists() else None
def right_half(f, size): im = Image.open(f).convert("RGB"); w = (im.width - 10) // 2; return im.crop((w + 10, 34, im.width, im.height)).resize(size, Image.LANCZOS)
RED, GREEN, GREY = "#C0504D", "#3E9C6B", "#8A8FA8"; done = []

if p := pair("hair_01_friction_a1_smirk"):
    box = (480, 0, 1600, 640); L = [(p[0], "OLD", RED)] + ([(right_half(arg("--hair-before"), p[0].size), "new look BEFORE the fix: window light in the hair", GREY)] if arg("--hair-before") else []) + [(p[1], "NEW", GREEN)]
    x0, y0, x1, y1 = 720, 60, 1360, 330; col([row([tile(im.crop(box), t, c) for im, t, c in L]), row([tile(im.crop((x0, y0, x1, y1)).resize((1120, round(1120 * (y1 - y0) / (x1 - x0))), Image.LANCZOS), f"{t.split(':')[0]}, hair enlarged", c) for im, t, c in L])]).save(out / "hair_closeup.jpg", quality=92); done.append("hair_closeup.jpg")

if p := pair("shadow_05_golden"):
    s = p[0].width / 960; floor = tuple(round(v * s) for v in (150, 300, 760, 420)); L = [(p[0], "OLD", RED)] + ([(right_half(arg("--golden-before"), p[0].size), "bright golden: REJECTED", GREY)] if arg("--golden-before") else []) + [(p[1], "golden now: the light of the shot, a little warmer", GREEN)]
    def detail(im): y = Y(im.crop(tuple(round(v * s) for v in (180, 326, 680, 371)))); m = arr(Image.fromarray(y.astype("uint8")).resize((max(1, y.shape[1] // 16), max(1, y.shape[0] // 16)), Image.BOX).resize((y.shape[1], y.shape[0]), Image.BILINEAR)); c = arr(im.crop(tuple(round(v * s) for v in (180, 326, 680, 371)))); return f"brightness {y.mean():.0f}, tile contrast {(y - m).std():.1f}, at the limit {100 * (c.max(axis=2) > 250).mean():.0f} %"
    for im, t, _ in L: print(t, "|", detail(im))
    col([row([tile(im, t, c) for im, t, c in L]), row([tile(im.crop(floor).resize((im.width, round(im.width * (floor[3] - floor[1]) / (floor[2] - floor[0]))), Image.LANCZOS), detail(im), c) for im, t, c in L])]).save(out / "golden_floor.jpg", quality=92); done.append("golden_floor.jpg")

if p := pair("ssaa_01_taxi_day"):
    a, b = p; e = np.abs(arr(a) - arr(b)).max(axis=2); N = 600; c = np.pad(e.cumsum(0).cumsum(1), ((1, 0), (1, 0))); H, W = e.shape; score = lambda n: c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]
    y0, x0 = np.unravel_index(score(N).argmax(), (H - N + 1, W - N + 1)); y1, x1 = np.unravel_index(score(150).argmax(), (H - 149, W - 149)); small = [im.resize((390, round(390 * H / W)), Image.LANCZOS) for im in p]; es = np.abs(arr(small[0]) - arr(small[1])).max(axis=2)
    num = lambda q: f"{100 * (q > 24).mean():.2f} % of the pixels off by more than 24, {q.mean():.2f} on average"; print("SSAA off / on, full size:", num(e)); print("SSAA off / on, phone width 390 px:", num(es)); names = (("SSAA OFF (everyday)", GREEN), ("SSAA ON (hero stills)", GREY))
    diff = Image.fromarray(np.clip(es * 4, 0, 255).astype("uint8")).convert("RGB")
    col([row([tile(im.crop((x0, y0, x0 + N, y0 + N)), f"{t}, real pixels", k) for im, (t, k) in zip(p, names)]), row([tile(im.crop((x1, y1, x1 + 150, y1 + 150)).resize((N, N), Image.NEAREST), f"{t.split(' (')[0]}, 4 times enlarged", k) for im, (t, k) in zip(p, names)]), row([tile(im, t.split(" (")[0] + ", phone width", k) for im, (t, k) in zip(small, names)] + [tile(diff, "difference x 4", GREY)])]).save(out / "ssaa_taxi.jpg", quality=95); done.append("ssaa_taxi.jpg")
print("written:", ", ".join(done) or "nothing")
