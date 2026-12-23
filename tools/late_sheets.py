"""JPEG copies of the cloud stills + contact sheets of the shots (12 per sheet, name under each). usage: python3 tools/late_sheets.py <png folder> <out folder>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
files = sorted(src.rglob("*.png")); shots = [f for f in files if f.stem[0] == "s" and f.stem[1:3].isdigit()]
try: font = ImageFont.truetype("DejaVuSans-Bold.ttf", 20)
except OSError: font = ImageFont.load_default()
for f in files: Image.open(f).convert("RGB").save(out / (f.stem + ".jpg"), quality=92 if f.stem.startswith(("cast", "proof")) else 86, subsampling=0)
W, H, C, N = 640, 360, 4, 16
for p in range(0, len(shots), N):
    part = shots[p:p + N]; rows = (len(part) + C - 1) // C; sheet = Image.new("RGB", (C * W, rows * (H + 28)), "#F4F0E6"); d = ImageDraw.Draw(sheet)
    for i, f in enumerate(part):
        x, y = (i % C) * W, (i // C) * (H + 28); sheet.paste(Image.open(f).convert("RGB").resize((W - 6, H - 4), Image.LANCZOS), (x + 3, y + 2)); d.text((x + 8, y + H), f.stem, fill="#16223B", font=font)
    sheet.save(out / f"sheet_{p // N + 1:02d}.jpg", quality=88)
print(len(files), "stills,", len(shots), "shot frames")
