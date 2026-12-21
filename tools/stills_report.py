"""Contact sheet + pixel regression for the cloud stills job (Pillow + numpy only).
  stills_report.py sheet <dir of png> <out.png> [cols]
  stills_report.py diff <baseline dir> <new dir> <out.md> [diff dir]     exit code 1 when any still differs
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def sheet(src, out, cols=3):
    fs = sorted(Path(src).glob("*.png")); w, pad, cap = 640, 16, 40; ims = [Image.open(f).convert("RGB") for f in fs]; h = max(round(i.height * w / i.width) for i in ims); rows = -(-len(ims) // cols)
    S = Image.new("RGB", (cols * (w + pad) + pad, rows * (h + cap + pad) + pad), "#1D2238"); d = ImageDraw.Draw(S)
    try: font = ImageFont.truetype("DejaVuSans-Bold.ttf", 22)
    except OSError: font = ImageFont.load_default()
    for i, (f, im) in enumerate(zip(fs, ims)):
        x, y = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + cap + pad); S.paste(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), (x, y)); d.text((x + 6, y + h + 7), f.stem, fill="#F4EFE2", font=font)
    S.save(out); print(f"{len(fs)} stills -> {out}")


def diff(a, b, out, dd=None):
    rows, bad = [], 0
    for f in sorted(Path(a).glob("*.png")):
        g = Path(b) / f.name
        if not g.exists(): rows.append((f.stem, "missing", "-")); bad += 1; continue
        x, y = (np.asarray(Image.open(p).convert("RGB")).astype(int) for p in (f, g))
        if x.shape != y.shape: rows.append((f.stem, "size differs", "-")); bad += 1; continue
        e = np.abs(x - y).max(axis=2); n = int((e > 0).sum()); bad += n > 0; rows.append((f.stem, "identical" if n == 0 else f"{n} px ({100 * n / e.size:.3f} %)", int(e.max())))
        if n and dd: Path(dd).mkdir(parents=True, exist_ok=True); Image.fromarray(np.clip(e * 8, 0, 255).astype("uint8")).save(Path(dd) / f.name)
    md = [f"### Pixel regression: {len(rows) - bad}/{len(rows)} stills identical", "", "| still | result | max channel delta |", "|---|---|---|"] + [f"| {r[0]} | {r[1]} | {r[2]} |" for r in rows] + [""]
    Path(out).write_text("\n".join(md), "utf8"); print("\n".join(md)); return 1 if bad or not rows else 0


if __name__ == "__main__":
    c, *r = sys.argv[1:]
    if c == "sheet": sheet(r[0], r[1], int(r[2]) if len(r) > 2 else 3)
    else: sys.exit(diff(*r))
