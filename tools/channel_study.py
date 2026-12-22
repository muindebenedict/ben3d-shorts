#!/usr/bin/env python3
"""Channel study: measure EVERY frame of a set of reference videos, then build the sheets a person (or Claude) looks at.

Local ffmpeg + numpy + PIL only (no 3D rendering). Reference media, frames and sheets stay OUTSIDE the repo (scratch folder) and are
deleted afterwards: only numbers and rules go into docs/. Workflow: docs/studies/README.md.

  py tools/channel_study.py measure <video> <outdir>            per-frame pass: cuts, holds, twos, camera motion, colour -> <stem>.json
  py tools/channel_study.py sheets  <video> <outdir> [--per 56] [--cols 8] [--max N]   one mid-shot frame per shot, numbered + timed
  py tools/channel_study.py strip   <video> <out.jpg> <t0> <t1> [--fps 12] [--cols 8] [--crop x,y,w,h]   dense strip of one moment
  py tools/channel_study.py bursts  <video> <outdir> [--n 6]    finds the strongest uncut body-motion moments and strips each one
  py tools/channel_study.py speech  <video> <captions.json3> <outdir>   cut / word alignment: how far cuts land from word starts
  py tools/channel_study.py summary <outdir> [out.md]           table over every <stem>.json
"""
import argparse, io, json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, TH = 160, 90, 5


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate,width,height:format=duration", "-of", "json", path], capture_output=True, text=True, check=True)
    j = json.loads(r.stdout); s = j["streams"][0]; a, b = s["r_frame_rate"].split("/")
    return float(a) / float(b), float(j["format"]["duration"]), s["width"], s["height"]


def frames(path, w=W, h=H, t0=None, t1=None, fps=None, crop=None):
    cmd = ["ffmpeg", "-v", "error"]
    if t0 is not None: cmd += ["-ss", f"{t0:.3f}"]
    if t1 is not None: cmd += ["-t", f"{t1 - (t0 or 0):.3f}"]
    vf = []
    if crop: vf.append("crop=%d:%d:%d:%d" % (crop[2], crop[3], crop[0], crop[1]))
    if fps: vf.append(f"fps={fps}")
    vf.append(f"scale={w}:{h}")
    cmd += ["-i", path, "-an", "-vf", ",".join(vf), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=w * h * 3 * 8)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.stdout.close(); p.wait()


def shift_of(a, b):
    """global translation between two grey frames (phase correlation, px at 160x90) + peak sharpness"""
    fa, fb = np.fft.rfft2(a), np.fft.rfft2(b); r = fa * np.conj(fb); r /= np.abs(r) + 1e-6
    c = np.fft.irfft2(r, a.shape); i = int(np.argmax(c)); y, x = divmod(i, a.shape[1])
    return (x if x < a.shape[1] / 2 else x - a.shape[1]), (y if y < a.shape[0] / 2 else y - a.shape[0]), float(c.max())


def measure(path, outdir):
    """every frame, in batches of 64 (vectorised): about 40-60 s for a 20 minute 480p file; run 3 files side by side"""
    fps, dur, w0, h0 = probe(path); os.makedirs(outdir, exist_ok=True); stem = os.path.splitext(os.path.basename(path))[0]
    win = np.outer(np.hanning(H), np.hanning(W)).astype(np.float32); D, HD, MV, SAT, VAL, WARM = [], [], [], [], [], []
    cmd = ["ffmpeg", "-v", "error", "-threads", "2", "-skip_loop_filter", "all", "-i", path, "-map", "0:v:0", "-vf", f"scale={W}:{H}:flags=fast_bilinear", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    # same decode, second output: a thumbnail every 0.2 s packed into ONE mjpeg file (thousands of small files are very slow on Windows)
    cmd += ["-map", "0:v:0", "-vf", f"fps={TH},scale=320:180:flags=fast_bilinear", "-c:v", "mjpeg", "-q:v", "4", "-f", "mjpeg", "-y", os.path.join(outdir, stem + ".mjpg")]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=1 << 22); n = W * H * 3; pg = ph = None; i0 = 0
    while True:
        buf = p.stdout.read(n * 64); k = len(buf) // n
        if not k: break
        F = np.frombuffer(buf[: k * n], np.uint8).reshape(k, H, W, 3); g = (F[..., 0].astype(np.int16) + F[..., 1] + F[..., 2]).astype(np.float32) / 3; code = (((F[..., 0] & 192) >> 2) | ((F[..., 1] & 192) >> 4) | (F[..., 2] >> 6)).reshape(k, -1).astype(np.int32)
        hs = np.bincount((code + 64 * np.arange(k)[:, None]).ravel(), minlength=64 * k).reshape(k, 64) / (W * H)
        G = g if pg is None else np.concatenate([pg[None], g]); Q = hs if ph is None else np.concatenate([ph[None], hs]); d = np.abs(np.diff(G, axis=0)).mean((1, 2)); D.extend(d.tolist()); HD.extend(np.abs(np.diff(Q, axis=0)).sum(1).tolist())
        off = i0 - (0 if pg is None else 1)
        for j in range(len(d)):
            i = off + j + 1
            if i % 6 == 0 and d[j] > 0.25: MV.append((i, *shift_of((G[j + 1] - G[j + 1].mean()) * win, (G[j] - G[j].mean()) * win)))
        for j in range((-i0) % 12, k, 12): f = F[j]; m, mn = f.max(2).astype(np.float32), f.min(2).astype(np.float32); SAT.append(float(((m - mn) / (m + 1)).mean())); VAL.append(float(m.mean() / 255)); WARM.append(float((f[..., 0].astype(int) - f[..., 2]).mean()))
        pg, ph = g[-1], hs[-1]; i0 += k
    p.stdout.close(); p.wait()
    D, HD = np.array(D), np.array(HD); pad = np.pad(D, 6, mode="edge"); med = np.median(np.lib.stride_tricks.sliding_window_view(pad, 13), axis=1)
    cuts = [0]
    for k in range(len(D)):   # hard cut: a spike against its neighbourhood in BOTH luma difference and colour histogram
        if ((D[k] > 9 and D[k] > 3.2 * med[k] + 3 and HD[k] > 0.22) or (HD[k] > 0.75 and D[k] > 7)) and (k + 1 - cuts[-1]) > 4: cuts.append(k + 1)
    cuts.append(len(D) + 1); shots = []
    for a, b in zip(cuts[:-1], cuts[1:]):
        seg = D[a:max(a + 1, b - 1)]; mv = [m for m in MV if a < m[0] < b and m[3] > 0.05]
        shots.append({"a": a, "b": b, "t": round(a / fps, 2), "d": round((b - a) / fps, 2), "e": round(float(seg.mean()) if len(seg) else 0, 2), "held": round(float((seg < 0.12).mean()) if len(seg) else 0, 2),
                      "cam": round(float(np.mean([abs(m[1]) + abs(m[2]) > 0 for m in mv])) if mv else 0, 2), "dx": round(float(np.mean([m[1] for m in mv])) if mv else 0, 2), "dy": round(float(np.mean([m[2] for m in mv])) if mv else 0, 2)})
    L = np.array([s["d"] for s in shots]); held = D < 0.12; tw = [k for k in range(2, len(D) - 1) if D[k] >= 0.12 and D[k - 1] < 0.12 and D[k + 1] < 0.12]
    out = {"video": stem, "fps": fps, "dur": round(dur, 1), "frames": len(D) + 1, "size": [w0, h0], "shots": shots, "stats": {
        "n_shots": len(shots), "cuts_per_min": round(60 * (len(shots) - 1) / dur, 1), "median_s": round(float(np.median(L)), 2), "p10": round(float(np.percentile(L, 10)), 2), "p90": round(float(np.percentile(L, 90)), 2),
        "first30_cuts": sum(1 for s in shots if 0 < s["t"] <= 30), "held_pct": round(100 * float(held.mean()), 1), "twos_pct": round(100 * len(tw) / max(1, len(D)), 1), "cam_pct": round(100 * float(np.average([s["cam"] for s in shots], weights=L)), 1),
        "sat": round(float(np.mean(SAT)), 3), "val": round(float(np.mean(VAL)), 3), "warm": round(float(np.mean(WARM)), 1)}}
    json.dump(out, open(os.path.join(outdir, stem + ".json"), "w")); print(stem, out["frames"], "frames", out["stats"])


def font(sz):
    for p in ["C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def grab(path, t, w, h):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0, t):.3f}", "-i", path, "-frames:v", "1", "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True)
    return Image.frombytes("RGB", (w, h), r.stdout) if len(r.stdout) == w * h * 3 else Image.new("RGB", (w, h))


def tile(cells, labels, cols, w, h, out, q=86):
    f = font(max(11, h // 9)); rows = (len(cells) + cols - 1) // cols; im = Image.new("RGB", (cols * w, rows * h), "#000"); d = ImageDraw.Draw(im)
    for i, (c, l) in enumerate(zip(cells, labels)):
        x, y = (i % cols) * w, (i // cols) * h; im.paste(c, (x, y)); tw = d.textlength(l, font=f); d.rectangle([x, y, x + tw + 5, y + h // 9 + 4], fill="#000"); d.text((x + 2, y + 1), l, fill="#FFE14A", font=f)
    im.save(out, quality=q)


def sheets(path, outdir, per, cols, mx, w, h, spread):
    stem = os.path.splitext(os.path.basename(path))[0]; J = json.load(open(os.path.join(outdir, stem + ".json"))); S = [s for s in J["shots"] if s["d"] >= 0.2]
    if mx and len(S) > mx: S = [S[int(i * len(S) / mx)] for i in range(mx)] if spread else S[:mx]
    raw = open(os.path.join(outdir, stem + ".mjpg"), "rb").read(); at = [m.start() for m in re.finditer(b"\xff\xd8\xff", raw)] + [len(raw)]; n = len(at) - 1
    def pic(x):   # the thumbnail nearest to 55 % of the shot
        i = max(0, min(n - 1, int(round((x["t"] + 0.55 * x["d"]) * TH)))); return Image.open(io.BytesIO(raw[at[i]:at[i + 1]])).convert("RGB").resize((w, h))
    for p in range(0, len(S), per):
        ks = S[p:p + per]; tile([pic(k) for k in ks], ["%d:%04.1f %.1fs" % (k["t"] // 60, k["t"] % 60, k["d"]) for k in ks], cols, w, h, os.path.join(outdir, f"{stem}_s{p // per + 1:02d}.jpg"))
    print(stem, len(S), "shots on", (len(S) + per - 1) // per, "sheets")


def strip(path, out, t0, t1, fps, cols, crop, w, h):
    fs = [Image.fromarray(f) for f in frames(path, w, h, t0, t1, fps, crop)]
    tile(fs, ["%.2f" % (t0 + i / fps) for i in range(len(fs))], cols, w, h, out)


def sec(x):   # '9:26.5' or '566.5'
    v = 0.0
    for q in str(x).split(":"): v = v * 60 + float(q)
    return v


def bursts(path, outdir, n, fps, w, h, cols):
    stem = os.path.splitext(os.path.basename(path))[0]; J = json.load(open(os.path.join(outdir, stem + ".json")))
    S = sorted((s for s in J["shots"] if 0.8 <= s["d"] <= 5), key=lambda s: -s["e"])[: n * 3]; S = sorted(S[:: 3], key=lambda s: s["t"])
    for i, s in enumerate(S): strip(path, os.path.join(outdir, f"{stem}_b{i + 1}_{int(s['t'])}s.jpg"), s["t"] + 0.02, s["t"] + min(s["d"], 2.6), fps, cols, None, w, h)
    print(stem, len(S), "bursts")


def words(json3):
    J = json.load(open(json3, encoding="utf-8")); out = []
    for e in J.get("events", []):
        for s in e.get("segs", []) or []:
            tx = s.get("utf8", "").strip()
            if tx: out.append((round((e["tStartMs"] + s.get("tOffsetMs", 0)) / 1000, 3), tx))
    return sorted(out)


def speech(path, json3, outdir):
    stem = os.path.splitext(os.path.basename(path))[0]; J = json.load(open(os.path.join(outdir, stem + ".json"))); ws = words(json3); T = np.array([w[0] for w in ws]); cuts = [s["t"] for s in J["shots"][1:]]
    near = np.array([float(T[np.argmin(np.abs(T - c))] - c) for c in cuts]); rng = np.random.default_rng(1); rnd = np.array([float(np.min(np.abs(T - c))) for c in rng.uniform(5, J["dur"] - 5, 4000)])
    gaps = np.diff(T); wpm = 60 * len(ws) / J["dur"]; print(json.dumps({"video": stem, "words": len(ws), "wpm": round(wpm), "words_per_shot": round(len(ws) / len(J["shots"]), 1), "cut_to_word_median_s": round(float(np.median(np.abs(near))), 3), "random_median_s": round(float(np.median(rnd)), 3),
        "cuts_within_0.1s": round(float((np.abs(near) < 0.1).mean()), 2), "random_within_0.1s": round(float((rnd < 0.1).mean()), 2), "word_after_cut_median_s": round(float(np.median(near)), 3), "pauses_over_0.6s_per_min": round(60 * float((gaps > 0.9).sum()) / J["dur"], 1)}))


def summary(outdir, out):
    rows = [json.load(open(os.path.join(outdir, f))) for f in sorted(os.listdir(outdir)) if f.endswith(".json") and "stats" in open(os.path.join(outdir, f)).read()]
    keys = list(rows[0]["stats"]); L = ["| video | min | frames | " + " | ".join(keys) + " |", "|" + "---|" * (len(keys) + 3)]
    for r in rows: L.append(f"| {r['video']} | {r['dur'] / 60:.1f} | {r['frames']} | " + " | ".join(str(r["stats"][k]) for k in keys) + " |")
    d = np.concatenate([[s["d"] for s in r["shots"]] for r in rows]); L.append(f"\nAll: {sum(r['frames'] for r in rows)} frames, {len(d)} shots, median {np.median(d):.2f} s, mean {d.mean():.2f} s, p10 {np.percentile(d, 10):.2f}, p90 {np.percentile(d, 90):.2f}")
    t = "\n".join(L); print(t); out and open(out, "w", encoding="utf-8").write(t + "\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("cmd"); ap.add_argument("args", nargs="*"); ap.add_argument("--per", type=int, default=56); ap.add_argument("--cols", type=int, default=8); ap.add_argument("--max", type=int, default=0)
    ap.add_argument("--spread", action="store_true"); ap.add_argument("--fps", type=float, default=12); ap.add_argument("--n", type=int, default=6); ap.add_argument("--crop"); ap.add_argument("--w", type=int, default=240); ap.add_argument("--h", type=int, default=135)
    a = ap.parse_args(); x = a.args; crop = [int(v) for v in a.crop.split(",")] if a.crop else None
    if a.cmd == "measure": measure(x[0], x[1])
    elif a.cmd == "sheets": sheets(x[0], x[1], a.per, a.cols, a.max, a.w, a.h, a.spread)
    elif a.cmd == "strip": strip(x[0], x[1], sec(x[2]), sec(x[3]), a.fps, a.cols, crop, a.w, a.h)
    elif a.cmd == "bursts": bursts(x[0], x[1], a.n, a.fps, a.w, a.h, a.cols)
    elif a.cmd == "speech": speech(x[0], x[1], x[2])
    elif a.cmd == "summary": summary(x[0], x[1] if len(x) > 1 else None)
    else: sys.exit(__doc__)
