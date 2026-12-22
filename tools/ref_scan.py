"""check ref": find new / changed files in the local reference folder (refs/ or ref/, git-ignored) and prepare them for viewing.
  py tools/ref_scan.py [--all] [--every 1.0] [--cut 0.3]      make sheets for new / changed files (or all of them)
  py tools/ref_scan.py --done                                  mark everything as analysed (run after docs/ref_style_guide.md is updated)
  py tools/ref_scan.py --clean                                 delete the temporary frames and sheets
Everything it writes stays in <ref>/.analysis/ (git-ignored). ffmpeg + Pillow only, no 3D rendering.
Per video: shots.txt (cut list, shot lengths, motion per shot) and sheet_NN.jpg (a frame every --every s plus one just after each cut).
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parent.parent
REF = next((ROOT / n for n in ("refs", "ref") if (ROOT / n).is_dir()), None)
IMG, VID = {".png", ".jpg", ".jpeg", ".webp"}, {".mp4", ".mov", ".mkv", ".webm", ".m4v"}
P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
P.add_argument("--all", action="store_true"); P.add_argument("--done", action="store_true"); P.add_argument("--clean", action="store_true"); P.add_argument("--every", type=float, default=1.0); P.add_argument("--cut", type=float, default=0.3); a = P.parse_args()
if not REF: sys.exit("no refs/ or ref/ folder")
if subprocess.run(["git", "check-ignore", "-q", f"{REF.name}/x"], cwd=ROOT).returncode: sys.exit(f"STOP: {REF.name}/ is not git-ignored")
OUT, IDX = REF / ".analysis", REF / ".analysis" / "index.json"
files = sorted(f for f in REF.rglob("*") if f.suffix.lower() in IMG | VID and OUT not in f.parents)
sig = {str(f.relative_to(REF)): [f.stat().st_size, int(f.stat().st_mtime)] for f in files}
if a.done: OUT.mkdir(exist_ok=True); IDX.write_text(json.dumps(sig, indent=1), "utf8"); sys.exit(f"marked {len(sig)} files as analysed")
if a.clean:
    for d in OUT.glob("*"): shutil.rmtree(d) if d.is_dir() else (d.unlink() if d != IDX else None)
    sys.exit("temporary frames removed (index kept)")
old = json.loads(IDX.read_text("utf8")) if IDX.exists() and not a.all else {}
new = [f for f in files if old.get(str(f.relative_to(REF))) != sig[str(f.relative_to(REF))]]
print(f"{REF.name}/: {len(files)} files, {len(new)} new or changed")
def font(n):
    for f in ("arialbd.ttf", "DejaVuSans-Bold.ttf"):
        try: return ImageFont.truetype(f, n)
        except OSError: pass
    return ImageFont.load_default()
def sheets(d, fr, cols=4, rows=4, w=480):
    for k in range(0, len(fr), cols * rows):
        part = fr[k:k + cols * rows]; h = round(Image.open(part[0][1]).height * w / Image.open(part[0][1]).width); S = Image.new("RGB", (cols * w, -(-len(part) // cols) * h)); dr = ImageDraw.Draw(S)
        for i, (t, f, c) in enumerate(part):
            x, y = i % cols * w, i // cols * h; S.paste(Image.open(f).convert("RGB").resize((w, h)), (x, y)); dr.rectangle((x, y, x + 84, y + 24), fill="#C8361F" if c else "#111"); dr.text((x + 5, y + 2), f"{t:6.2f}", fill="white", font=font(18))
        S.save(d / f"sheet_{k // (cols * rows):02d}.jpg", quality=88)
for f in new:
    if f.suffix.lower() in IMG: print("  image", f.name); continue
    d = OUT / re.sub(r"\W+", "_", f.stem); shutil.rmtree(d, ignore_errors=True); (d / "f").mkdir(parents=True)
    # small grey frames at 10 fps -> cut detection + motion energy, one decode
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-vf", "fps=10,scale=96:54,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    G = np.frombuffer(raw, np.uint8).reshape(-1, 54, 96).astype(float); D = np.r_[0, np.abs(np.diff(G, axis=0)).mean((1, 2))]; H = np.array([np.histogram(g, 32, (0, 255))[0] for g in G]) / G[0].size; hd = np.r_[0, np.abs(np.diff(H, axis=0)).sum(1) / 2]
    cuts = [0.0]; T = len(G) / 10
    for i in range(1, len(G)):
        if D[i] > 14 and D[i] > 2.4 * np.median(D[max(0, i - 8):i + 9]) and hd[i] > a.cut * 0.6 and i / 10 - cuts[-1] > 0.35: cuts.append(i / 10)
    shots = [(s, e) for s, e in zip(cuts, cuts[1:] + [T])]
    (d / "shots.txt").write_text(f"{f.name}: {T:.1f} s, {len(shots)} shots, average {T / len(shots):.2f} s\n" + "\n".join(f"{i + 1:3d}  {s:6.2f}-{e:6.2f}  {e - s:5.2f} s  motion {D[int(s * 10) + 1:int(e * 10)].mean() if e - s > 0.3 else 0:5.1f}" for i, (s, e) in enumerate(shots)), "utf8")
    times = sorted([(round(float(t), 2), 0) for t in np.arange(0.5, T, a.every)] + [(round(c + 0.15, 2), 1) for c in cuts])
    fr = []
    for k, (t, c) in enumerate(times):
        if fr and t - fr[-1][0] < 0.12: continue
        o = d / "f" / f"{k:04d}.jpg"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t}", "-i", str(f), "-frames:v", "1", "-vf", "scale=960:-2", "-q:v", "3", str(o)], check=True)
        if o.exists(): fr.append((t, o, c))
    sheets(d, fr); print("  video", f.name, "->", d.relative_to(ROOT)); print((d / "shots.txt").read_text("utf8"))
