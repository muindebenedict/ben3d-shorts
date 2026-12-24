#!/usr/bin/env python3
"""Look v2: OLD (lookV2 off) next to NEW (lookV2 on) for every still pair, one contact sheet per group, and a table of light numbers.
usage: python3 tools/look2_pairs.py <dir with <group>_<nn>_<name>__old.png / __new.png> <outdir>
Writes pair_<name>.jpg, contact_<group>.jpg and numbers.md. dark / bright = share of the picture below 10 / above 245 (crushed / washed out), light = mean brightness."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
def font(n):
    for f in ("DejaVuSans-Bold.ttf", "arialbd.ttf"):
        try: return ImageFont.truetype(f, n)
        except OSError: pass
    return ImageFont.load_default()
F, INK, BG = font(22), "#F4EFE2", "#1D2238"
def tile(im, label, w, tag):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); T = Image.new("RGB", (w, im.height + 34), BG); T.paste(im, (0, 34)); d = ImageDraw.Draw(T)
    wide = max(74, 20 + int(d.textlength(tag, font=F))); d.rectangle((0, 0, wide, 33), fill="#2F7A53" if tag in ("NEW", "lookV2 full", "SSAA ON") else "#8A3B3B" if tag == "OLD" else "#3B5C8A"); d.text((10, 4), tag, fill=INK, font=F); d.text((wide + 10, 4), label, fill=INK, font=F); return T
def side(a, b, w): S = Image.new("RGB", (a.width + b.width + 10, max(a.height, b.height)), BG); S.paste(a, (0, 0)); S.paste(b, (a.width + 10, 0)); return S
def light(im): y = np.asarray(im.convert("L")).astype(float); return f"{y.mean():.0f}", f"{100 * (y < 10).mean():.1f} %", f"{100 * (y > 245).mean():.1f} %"
G, rows, missing = {}, [], []
for o in sorted(src.glob("*__old.png")):
    n = o.stem[:-5]; new = src / f"{n}__new.png"
    if not new.exists(): missing.append(n); continue
    a, b = Image.open(o).convert("RGB"), Image.open(new).convert("RGB"); g = n.split("_")[0]; label = n[len(g) + 1:].replace("_", " "); A, B = {"full": ("lookV2 true", "lookV2 full"), "ssaa": ("SSAA OFF", "SSAA ON")}.get(g, ("OLD", "NEW"))
    side(tile(a, label, a.width, A), tile(b, label, b.width, B), 0).save(out / f"pair_{n}.jpg", quality=88)
    G.setdefault(g, []).append(side(tile(a, label, 620, A), tile(b, "", 620, B), 0)); rows.append((n, *light(a), *light(b)))
for g, L in G.items():
    cols = 1 if len(L) < 3 else 2; w, h = L[0].width, max(t.height for t in L); S = Image.new("RGB", (cols * (w + 24) + 24, -(-len(L) // cols) * (h + 20) + 20), "#0F1326")
    for i, t in enumerate(L): S.paste(t, (24 + (i % cols) * (w + 24), 20 + (i // cols) * (h + 20)))
    S.save(out / f"contact_{g}.jpg", quality=86)
md = ["### Light: OLD against NEW", "", "| still | light old | dark old | bright old | light new | dark new | bright new |", "|---|---|---|---|---|---|---|"] + ["| " + " | ".join(r) + " |" for r in rows] + ([f"\nNo NEW picture: {', '.join(missing)}"] if missing else [])
(out / "numbers.md").write_text("\n".join(md) + "\n", "utf8"); print("\n".join(md)); print(f"{len(rows)} pairs, {len(missing)} incomplete"); sys.exit(1 if missing or not rows else 0)
