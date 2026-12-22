"""Draw the wireframe storyboard of engine/scripts/h25-wire.mjs as contact sheets (layout check only, no rendering).
usage: py -I tools/wire_sheet.py <wire.json> <out prefix> [cols] [rows]"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
d = json.load(open(sys.argv[1], encoding="utf8")); pre = sys.argv[2]; C = int(sys.argv[3]) if len(sys.argv) > 3 else 6; R = int(sys.argv[4]) if len(sys.argv) > 4 else 6
K = 0.17; w, h = int(1920 * K), int(1080 * K)
try: F, G = ImageFont.truetype("arial.ttf", 13), ImageFont.truetype("arialbd.ttf", 11)
except OSError: F = G = ImageFont.load_default()
for s in range(0, len(d), C * R):
    im = Image.new("RGB", (C * (w + 4), R * (h + 20)), "white")
    for i, f in enumerate(d[s:s + C * R]):
        t = Image.new("RGB", (w, h), "#fafafa"); g = ImageDraw.Draw(t)
        for x0, y0, x1, y1, c, lw in f["lines"]: g.line((x0 * K, y0 * K, x1 * K, y1 * K), fill=c, width=max(1, round(lw * K * 1.6)))
        for x, y, r, c, n in f["dots"]: g.ellipse((x * K - r * K, y * K - r * K, x * K + r * K, y * K + r * K), fill=c, outline="black"); n and g.text((x * K + 3, y * K - 5), n, fill="black", font=G)
        for x, y, bw, bh, n in f["boxes"]: g.rectangle((x * K, y * K, (x + bw) * K, (y + bh) * K), outline="#e33", width=2); g.text((x * K + 2, y * K + 1), n.replace("\n", " ")[:26], fill="#e33", font=G)
        x, y = (i % C) * (w + 4), (i // C) * (h + 20); im.paste(t, (x, y + 18)); ImageDraw.Draw(im).text((x + 2, y + 2), f"{f['id']} {f['abs']:.1f}s {'|'.join(f['hud'])}"[:46], fill="black", font=F)
    im.save(f"{pre}_{s // (C * R) + 1}.png")
print("ok")
