#!/usr/bin/env python3
"""Camera study: how the camera of a film moves, measured on EVERY frame (reference channels and our own films, same ruler).

Needs ffmpeg, numpy, opencv, PIL. Renders nothing. Reference media stay outside the repo; only numbers and rules go into docs/.

  py tools/camera_study.py measure <video> <outdir>              per frame: pan, tilt, zoom, roll of the picture, sharpness, cuts -> <stem>.cam.json (about 20 s per minute of film)
  py tools/camera_study.py report  <outdir> [out.md]             camera energy, moves, eases and cuts over every <stem>.cam.json
  py tools/camera_study.py moves   <outdir> [n]                  list of the fastest moves (file, time, kind, speed), to look at with `strip`
  py tools/camera_study.py rests   <outdir>                      blends, still stretches and the speed curve of swift moves
  py tools/camera_study.py cuts    <video> <outdir> <out.jpg> [i,j,k]   4 frames before and 4 after each cut (numbers from the report), one row per cut
  py tools/camera_study.py strip   <video> <out.jpg> <t0> <t1> [step] [cols] [w]   every step-th frame of one moment

Units: pan and tilt in picture widths / heights per second, zoom in % of size per second (+ = things get bigger), roll in degrees per second.
The dominant motion of the picture is taken as the camera (RANSAC over tracked corners): people who fill the frame can disturb it, so look at the pictures too."""
import json, os, subprocess, sys
import numpy as np

FPS_DEF = 30.0


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate,width,height:format=duration", "-of", "json", path], capture_output=True, text=True, check=True)
    j = json.loads(r.stdout); s = j["streams"][0]; a, b = s["r_frame_rate"].split("/"); return float(a) / float(b), float(j["format"]["duration"]), s["width"], s["height"]


def decode(path, w, h, pix="rgb24", ss=None, n=None):
    cmd = ["ffmpeg", "-v", "error", "-threads", "2"] + (["-ss", f"{ss:.4f}"] if ss else []) + ["-i", path, "-an", "-vf", f"scale={w}:{h}:flags=area"] + (["-frames:v", str(n)] if n else []) + ["-f", "rawvideo", "-pix_fmt", pix, "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=1 << 22); z = w * h * (3 if pix == "rgb24" else 1)
    while True:
        b = p.stdout.read(z)
        if len(b) < z: break
        yield np.frombuffer(b, np.uint8).reshape((h, w, 3) if pix == "rgb24" else (h, w))
    p.stdout.close(); p.wait()


def measure(path, outdir):
    import cv2
    cv2.setNumThreads(2); cv2.setRNGSeed(1)
    fps, dur, w0, h0 = probe(path); os.makedirs(outdir, exist_ok=True); stem = os.path.splitext(os.path.basename(path))[0]
    W, H = (270, 2 * round(270 * h0 / w0 / 2)) if h0 > w0 else (2 * round(270 * w0 / h0 / 2), 270); C = np.array([W / 2, H / 2]); win = cv2.createHanningWindow((W, H), cv2.CV_32F)
    R = []; pg = ph = None; small = []
    for f in decode(path, W, H):
        g = cv2.cvtColor(f, cv2.COLOR_RGB2GRAY); sm = cv2.resize(f, (W // 6, H // 6), interpolation=cv2.INTER_AREA); q = (sm >> 6).astype(np.int32); hs = np.bincount((q[..., 0] * 16 + q[..., 1] * 4 + q[..., 2]).ravel(), minlength=64) / (q.size / 3)
        row = dict(sh=float(cv2.Laplacian(g, cv2.CV_32F).var()), v=float(g.mean()))
        if pg is not None:
            row["d"] = float(cv2.absdiff(g, pg).mean()); row["hd"] = float(np.abs(hs - ph).sum()); ok = False
            if row["d"] < 0.15: row.update(x=0.0, y=0.0, z=0.0, r=0.0, q=1.0); ok = True
            else:
                p0 = cv2.goodFeaturesToTrack(pg, 260, 0.01, 7)
                if p0 is not None and len(p0) >= 12:
                    p1, st, er = cv2.calcOpticalFlowPyrLK(pg, g, p0, None, winSize=(19, 19), maxLevel=4); k = (st.ravel() == 1) & (er.ravel() < 22)
                    if k.sum() >= 10:
                        a, b = p0[k].reshape(-1, 2), p1[k].reshape(-1, 2); M, inl = cv2.estimateAffinePartial2D(a, b, method=cv2.RANSAC, ransacReprojThreshold=1.0, maxIters=800)
                        if M is not None and inl.mean() > 0.3:
                            s = float(np.hypot(M[0, 0], M[1, 0])); c = M[:, :2] @ C + M[:, 2] - C; row.update(x=float(c[0] / W), y=float(c[1] / H), z=s - 1, r=float(np.degrees(np.arctan2(M[1, 0], M[0, 0]))), q=float(inl.mean() * k.mean())); ok = 0.55 < s < 1.8
            if not ok:
                (x, y), resp = cv2.phaseCorrelate(np.float32(pg), np.float32(g), win); row.update(x=float(x / W), y=float(y / H), z=0.0, r=0.0, q=-float(resp))
        R.append(row); pg, ph = g, hs; small.append(cv2.resize(g, (W // 5, H // 5), interpolation=cv2.INTER_AREA))
    D = np.array([r.get("d", 0) for r in R]); HD = np.array([r.get("hd", 0) for r in R]); med = np.array([np.median(D[max(1, i - 6):i + 7]) for i in range(len(D))]); cuts = [0]
    for i in range(1, len(R)):
        if ((D[i] > 9 and D[i] > 2.8 * med[i] + 3 and HD[i] > 0.22) or (HD[i] > 0.7 and D[i] > 7)) and i - cuts[-1] > 4: cuts.append(i)
    soft = blends(np.array(small, np.float32), cuts)
    json.dump(dict(video=stem, fps=fps, dur=dur, size=[w0, h0], cuts=cuts, soft=soft, n=len(R), rows=[{k: round(v, 5) for k, v in r.items()} for r in R]), open(os.path.join(outdir, stem + ".cam.json"), "w"))
    print(f"{stem}: {len(R)} frames, {len(cuts) - 1} cuts, {60 * (len(cuts) - 1) / dur:.1f} per minute, {len(soft)} blends")


def blends(F, cuts):
    """soft cuts: over 5 to 15 frames the picture in the middle is a mix of the pictures at both ends, and the mix runs from one to the other. [[first frame, last frame], ...]"""
    n = len(F); C = set(cuts); hit = {}
    for k in (3, 5, 7):
        for t in range(k, n - k):
            if any(c in C for c in range(t - k + 1, t + k + 1)): continue
            A, B = F[t - k], F[t + k]; D = B - A; e = float((D * D).mean())
            if e < 260 or (np.abs(D) > 9).mean() < 0.62: continue     # a light that fades or a person who moves leaves most of the picture alone
            mix = [float((D * (F[t + j] - A)).mean() / e) for j in (-(k // 2 + 1), 0, k // 2 + 1)]; res = float(np.sqrt(((F[t] - A - mix[1] * D) ** 2).mean() / e))
            if res < 0.30 and 0.3 < mix[1] < 0.7 and mix[0] < mix[1] - 0.12 and mix[2] > mix[1] + 0.12 and (t not in hit or res < hit[t][0]): hit[t] = (res, k)
    out = []
    for t in sorted(hit):
        if out and t - out[-1][-1][0] <= 6: out[-1].append((t, *hit[t]))
        else: out.append([(t, *hit[t])])
    S = []
    for g in out:
        t, _, k = min(g, key=lambda x: x[1]); a, b = max(0, t - 9), min(n - 1, t + 9); D = F[b] - F[a]; e = float((D * D).mean()) or 1; m = [float((D * (F[i] - F[a])).mean() / e) for i in range(a, b + 1)]
        lo = max([i for i in range(len(m)) if a + i <= t and m[i] < 0.12] or [0]); hi = min([i for i in range(len(m)) if a + i >= t and m[i] > 0.88] or [len(m) - 1]); S.append([a + lo, a + hi])
    return S


def load(outdir): return [json.load(open(os.path.join(outdir, f))) for f in sorted(os.listdir(outdir)) if f.endswith(".cam.json")]


def series(J):
    """speed per frame in units per second, smoothed over 3 frames inside each shot. s = one number: how fast the picture edge travels (picture widths per second)"""
    R, fps = J["rows"], J["fps"]; asp = J["size"][1] / J["size"][0]; a = {k: np.array([r.get(k, 0.0) for r in R]) * fps for k in "xyzr"}; b = J["cuts"] + [J["n"]]
    for i in b[:-1]:
        for k in a: a[k][i] = a[k][min(i + 1, J["n"] - 1)]     # the first frame of a shot has no motion of its own
    s = np.hypot(a["x"], a["y"] * asp) + 0.5 * np.abs(a["z"]) + 0.5 * np.abs(np.radians(a["r"]))
    out = s.copy()
    for p, q in zip(b[:-1], b[1:]):
        for i in range(p, q): out[i] = np.median(s[max(p, i - 1):min(q, i + 2)])
    a["s"] = out; return a


def shots(J):
    a = series(J); fps = J["fps"]; b = J["cuts"] + [J["n"]]; out = []
    for i, (p, q) in enumerate(zip(b[:-1], b[1:])):
        if q - p < 5: continue
        s = a["s"][p:q]; X, Y, Z, Rr = (float(a[k][p:q].sum() / fps) for k in "xyzr"); n = q - p; med = float(np.median(s)); pk = float(np.percentile(s, 97))
        body = s[2:-2] if n > 10 else s; third = max(2, n // 3)
        out.append(dict(i=i, video=J["video"], a=p, b=q, t=p / fps, d=n / fps, X=X, Y=Y, Z=Z, R=Rr, med=med, peak=pk, tpeak=float((np.argmax(s)) / n), first=float(s[:third].mean()), last=float(s[-third:].mean()), still=float((s < 0.012).mean()), body=float(body.mean()),
                        out4=[float(a[k][max(p, q - 5):q].mean()) for k in "xyzs"], in4=[float(a[k][p:min(q, p + 5)].mean()) for k in "xyzs"]))
    return out


def kind(s):
    if s["peak"] < 0.03: return "still"
    if s["peak"] > 1.0: return "fast"
    return "push" if s["Z"] > 0.05 and abs(s["Z"]) > 1.2 * np.hypot(s["X"], s["Y"]) else "pull" if s["Z"] < -0.05 and abs(s["Z"]) > 1.2 * np.hypot(s["X"], s["Y"]) else "travel" if np.hypot(s["X"], s["Y"]) > 0.12 else "drift"


def report(outdir, out=None):
    L = []; al = []
    L += ["| video | cuts/min | median shot s | still frames % | drift % | move % | swift % |", "|---|---|---|---|---|---|---|"]
    tot = []
    for J in load(outdir):
        S = shots(J); al += S; s = series(J)["s"]; d = [x["d"] for x in S]; tot.append(s)
        L.append(f"| {J['video']} | {60 * (len(J['cuts']) - 1) / J['dur']:.1f} | {np.median(d):.2f} | {100 * (s < .012).mean():.0f} | {100 * ((s >= .012) & (s < .08)).mean():.0f} | {100 * ((s >= .08) & (s < .7)).mean():.0f} | {100 * (s >= .7).mean():.1f} |")
    s = np.concatenate(tot); L.append(f"| **all** | | {np.median([x['d'] for x in al]):.2f} | {100 * (s < .012).mean():.0f} | {100 * ((s >= .012) & (s < .08)).mean():.0f} | {100 * ((s >= .08) & (s < .7)).mean():.0f} | {100 * (s >= .7).mean():.1f} |")
    L += ["", "still < 0.012, drift < 0.08, move < 0.7, swift >= 0.7 picture widths per second (edge of the picture)", "", "| shot kind | shots | share of time % | median length s | median edge speed | zoom %/s (median) | speed last third / first third |", "|---|---|---|---|---|---|---|"]
    T = sum(x["d"] for x in al)
    for k in ("still", "drift", "push", "pull", "travel", "fast"):
        g = [x for x in al if kind(x) == k]
        if g: L.append(f"| {k} | {len(g)} | {100 * sum(x['d'] for x in g) / T:.0f} | {np.median([x['d'] for x in g]):.2f} | {np.median([x['med'] for x in g]):.3f} | {np.median([100 * x['Z'] / x['d'] for x in g]):.1f} | {np.median([x['last'] / max(1e-3, x['first']) for x in g]):.2f} |")
    pairs = [(p, q) for p, q in zip(al[:-1], al[1:]) if p["video"] == q["video"] and q["i"] == p["i"] + 1]; mv = lambda v: v[3] > 0.08
    L += ["", f"cuts: {len(pairs)}"]; both = [(p, q) for p, q in pairs if mv(p["out4"]) and mv(q["in4"])]
    same = [1 for p, q in both if p["out4"][0] * q["in4"][0] + p["out4"][1] * q["in4"][1] + 0.25 * p["out4"][2] * q["in4"][2] > 0]
    L += [f"- still to still: {sum(not mv(p['out4']) and not mv(q['in4']) for p, q in pairs)}", f"- moving out, still in: {sum(mv(p['out4']) and not mv(q['in4']) for p, q in pairs)}", f"- still out, moving in: {sum(not mv(p['out4']) and mv(q['in4']) for p, q in pairs)}", f"- moving on both sides: {len(both)}, of these in the same direction: {len(same)}",
          f"- speed over 0.7 on at least one side (whip, crash, zoom through): {sum(max(p['out4'][3], q['in4'][3]) > 0.7 for p, q in pairs)}"]
    t = "\n".join(L); print(t); out and open(out, "w", encoding="utf-8").write(t + "\n")


def moves(outdir, n=40):
    M = []
    for J in load(outdir):
        a = series(J); s = a["s"]; fps = J["fps"]; b = J["cuts"] + [J["n"]]
        for p, q in zip(b[:-1], b[1:]):
            i = p
            while i < q:
                if s[i] > 0.45:
                    j = i
                    while j < q and s[j] > 0.18: j += 1
                    k = i
                    while k > p and s[k - 1] > 0.18: k -= 1
                    if j - k >= 2: X, Y, Z = (float(a[c][k:j].sum() / fps) for c in "xyz"); pk = k + int(np.argmax(s[k:j])); M.append((float(s[k:j].max()), J["video"], k / fps, j - k, X, Y, Z, (pk - k) / (j - k), k == p, j == q))
                    i = j
                i += 1
    M.sort(reverse=True); print(f"{len(M)} swift moves. median {np.median([m[3] for m in M]):.0f} frames, peak at {np.median([m[7] for m in M]):.2f} of the move, touching a cut: {sum(m[8] or m[9] for m in M)}")
    for m in M[:n]: print(f"{m[1]:<16} {m[2]:6.2f} s {m[3]:3d} f  peak {m[0]:5.2f}/s at {m[7]:.2f}  x {m[4]:+.2f} y {m[5]:+.2f} zoom {100 * m[6]:+.0f}%  {'after a cut ' if m[8] else ''}{'into a cut' if m[9] else ''}")


def rests(outdir):
    n = soft = hard = 0; T = 0.0; SP, ST, CV, W, dr = [], [], [], [], []
    for J in load(outdir):
        a = series(J); s = a["s"]; fps = J["fps"]; T += J["dur"]; hard += len(J["cuts"]) - 1; soft += len(J["soft"]); b = J["cuts"] + [J["n"]]; near = np.zeros(J["n"], bool)
        for p, q in J["soft"]:
            near[max(0, p - 1):q + 2] = True; SP.append((q - p + 1, float(np.median(s[max(0, p - 7):p])), float(np.median(s[q + 1:q + 8])))); n += 1; print(f"  blend {J['video'][:2]} {p / fps:6.2f} s, {q - p + 1:2d} frames, speed before {SP[-1][1]:.2f}, after {SP[-1][2]:.2f}")
        run = 0
        for i in range(J["n"] + 1):
            if i < J["n"] and s[i] < 0.012: run += 1
            else:
                if run >= 12: ST.append((J["video"][:2], (i - run) / fps, run / fps))
                run = 0
        calm = (s < 0.12) & ~near; W += list(100 * a["z"][calm]); dr += list(np.hypot(a["x"], a["y"])[calm] * 100)
        for p, q in zip(b[:-1], b[1:]):
            i = p
            while i < q:
                if s[i] > 0.6 and not near[i]:
                    j = i; k = i
                    while j < q - 1 and s[j + 1] > 0.1: j += 1
                    while k > p and s[k - 1] > 0.1: k -= 1
                    m = s[k:j + 1]
                    if 8 <= len(m) <= 45 and k > p and j < q - 1: CV.append((len(m), np.interp(np.linspace(0, 1, 11), np.linspace(0, 1, len(m)), m / m.max()), int(np.argmax(m)), float(m.max()), float(m.sum() / fps)))
                    i = j
                i += 1
    d = np.array(SP); print(f"{T:.0f} s of film: {hard} hard cuts, {soft} blends = one change of shot every {T / max(1, hard + soft):.1f} s; blends last {np.median(d[:, 0]):.0f} frames (p10 {np.percentile(d[:, 0], 10):.0f}, p90 {np.percentile(d[:, 0], 90):.0f}); camera already moving before {100 * (d[:, 1] > .03).mean():.0f} %, still moving after {100 * (d[:, 2] > .03).mean():.0f} %")
    print(f"still for 0.4 s or longer: {len(ST)} times, {sum(x[2] for x in ST):.1f} s in all, longest {max([x[2] for x in ST] or [0]):.1f} s:", ", ".join(f"{v} {t:.1f}s({l:.1f})" for v, t, l in ST[:40]))
    z = np.array(W); print(f"calm camera: zoom %/s p10 {np.percentile(z, 10):.1f} median {np.median(z):.1f} p90 {np.percentile(z, 90):.1f}, |zoom| median {np.median(np.abs(z)):.1f}; sideways % of the picture width per s median {np.median(dr):.1f} p90 {np.percentile(dr, 90):.1f}")
    c = np.mean([x[1] for x in CV], 0); print(f"{len(CV)} complete swift moves: {np.median([x[0] for x in CV]):.0f} frames (p10 {np.percentile([x[0] for x in CV], 10):.0f}, p90 {np.percentile([x[0] for x in CV], 90):.0f}), peak after {np.median([x[2] for x in CV]):.0f} frames, peak speed {np.median([x[3] for x in CV]):.2f} widths/s (p90 {np.percentile([x[3] for x in CV], 90):.2f}), way {np.median([x[4] for x in CV]):.2f} widths"); print("speed curve 0..100 % of the move:", " ".join(f"{v:.2f}" for v in c))


def tile(cells, labels, cols, out):
    from PIL import Image, ImageDraw
    h, w = cells[0].shape[:2]; rows = -(-len(cells) // cols); im = Image.new("RGB", (cols * w, rows * h), "#111"); d = ImageDraw.Draw(im)
    for i, (c, l) in enumerate(zip(cells, labels)): x, y = (i % cols) * w, (i // cols) * h; im.paste(Image.fromarray(c), (x, y)); d.rectangle([x, y, x + 7 * len(l) + 4, y + 12], fill="#000"); d.text((x + 2, y), l, fill="#FFE14A")
    im.save(out, quality=84); print(out, im.size)


def size_of(path, w): _, _, a, b = probe(path); return w, 2 * round(w * b / a / 2)


def cuts(path, outdir, out, pick=None):
    J = json.load(open(os.path.join(outdir, os.path.splitext(os.path.basename(path))[0] + ".cam.json"))); C = J["cuts"][1:]; ids = [int(x) for x in pick.split(",")] if pick else list(range(len(C))); w, h = size_of(path, 100); want = {}
    for r, i in enumerate(ids):
        for j in range(-4, 4): want.setdefault(C[i] + j, []).append((r, j + 4))
    cells = [np.zeros((h, w, 3), np.uint8)] * (8 * len(ids)); lab = [""] * len(cells); last = max(want)
    for f, im in enumerate(decode(path, w, h)):
        for r, c in want.get(f, []): cells[r * 8 + c] = im; lab[r * 8 + c] = f"{ids[r]}: {f / J['fps']:.2f}" + (" |" if c == 4 else "")
        if f >= last: break
    tile(cells, lab, 16, out)


def strip(path, out, t0, t1, step=1, cols=12, w=120):
    fps = probe(path)[0]; w, h = size_of(path, int(w)); a, b, step = round(float(t0) * fps), round(float(t1) * fps), int(step); got = [(i, f) for i, f in enumerate(decode(path, w, h, ss=(a + 0.25) / fps if a else None, n=b - a + 1)) if i % step == 0]
    tile([f for _, f in got], [f"{(a + i) / fps:.2f}" for i, _ in got], int(cols), out)


if __name__ == "__main__":
    c = {"measure": measure, "report": report, "moves": lambda o, n=40: moves(o, int(n)), "rests": rests, "cuts": cuts, "strip": strip}
    if len(sys.argv) < 3 or sys.argv[1] not in c: sys.exit(__doc__)
    c[sys.argv[1]](*sys.argv[2:])
