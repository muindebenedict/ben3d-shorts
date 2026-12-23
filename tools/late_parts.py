"""Slow line: fetches only the rendered parts of an act film (they are ready before the cloud has joined them) and joins them here without re-encoding.
  py tools/late_parts.py get  <act> <run> [part ...]       downloads the parts one after another, waits for those still rendering; parts already here are skipped
  py tools/late_parts.py join <act> <out.mp4> <run> [...]   newest run first; each part comes from the first run that has it here; or old=<film.mp4> for the parts of an earlier full film
Every part must have its exact number of frames, and every frame of the joined film is compared with its part. Parts: out/forbidden-late/act<n>/final/parts-<run>/"""
import json, os, subprocess as sp, sys, time
from pathlib import Path
R = Path(__file__).resolve().parent.parent; REPO = "muindebenedict/ben3d-shorts"; act = sys.argv[2]; D = R / f"out/forbidden-late/act{act}/final"
plan = json.loads((R / f"02-videos/forbidden-late/film_a{act}.json").read_text()); T, N = plan["total"], plan["chunks"]; rows, at = {}, 0
for i in range(1, N + 1): k = T // N + (i <= T % N); rows[i] = (at, k); at += k
run = lambda *a: sp.run([str(x) for x in a], capture_output=True, text=True)
count = lambda f: int(run("ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f).stdout.strip().strip(",") or 0)
hashes = lambda f: [r.split(",")[-1].strip() for r in run("ffmpeg", "-v", "error", "-i", f, "-map", "0:v:0", "-c", "copy", "-bsf:v", "h264_mp4toannexb,filter_units=remove_types=6-9", "-f", "framehash", "-hash", "md5", "-").stdout.splitlines() if r and r[0] != "#"]
def get():
    rid = sys.argv[3]; P = D / f"parts-{rid}"; P.mkdir(parents=True, exist_ok=True); todo = [int(x) for x in sys.argv[4:]] or (list(rows) if plan["rerender"] == "all" else plan["rerender"]); idle = 0
    while todo:
        names = run("gh", "api", f"repos/{REPO}/actions/runs/{rid}/artifacts?per_page=100", "--jq", ".artifacts[].name").stdout.split(); ready = [i for i in todo if (P / f"chunk-{i}.mp4").exists() or f"new-chunk-{i}" in names]
        if not ready:
            st = run("gh", "run", "view", rid, "-R", REPO, "--json", "status", "--jq", ".status").stdout.strip(); idle += st == "completed"
            if idle > 2: sys.exit(f"the run is over, parts {todo} never came")
            time.sleep(30); continue
        i = ready[0]; f = P / f"chunk-{i}.mp4"
        if not f.exists():
            tmp = P / f"tmp-{i}"; tmp.mkdir(exist_ok=True); [x.unlink() for x in tmp.iterdir()]
            try: q = sp.run(["gh", "run", "download", rid, "-R", REPO, "-D", str(tmp), "-n", f"new-chunk-{i}"], capture_output=True, text=True, timeout=300); bad = q.stderr[-200:] if q.returncode else ""      # a download can hang for ever: 5 minutes, then again
            except sp.TimeoutExpired: bad = "hung for 5 minutes"
            if bad: print(f"part {i}: {bad}, once more", flush=True); time.sleep(5); continue
            n = count(tmp / f"chunk-{i}.mp4"); assert n == rows[i][1], (i, n, rows[i]); os.replace(tmp / f"chunk-{i}.mp4", f); [x.unlink() for x in tmp.iterdir()]; tmp.rmdir()
        todo.remove(i); print(f"part {i}: {rows[i][1]} frames, {f.stat().st_size / 1e6:.1f} MB; left {todo}", flush=True)
def join():
    out = Path(sys.argv[3]); src = sys.argv[4:]; W = D / "joining"; W.mkdir(exist_ok=True); L = []; want = []
    for i, (a, k) in rows.items():
        for s in src:
            if s.startswith("old="): f = W / f"old-{i}.mp4"; q = run("ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{a / 30}", "-i", s[4:], "-map", "0:v:0", "-frames:v", k, "-c", "copy", "-an", f); assert not q.returncode, q.stderr
            else: f = D / f"parts-{s}/chunk-{i}.mp4"
            if f.exists(): break
        else: sys.exit(f"part {i} is nowhere")
        h = hashes(f); assert len(h) == k, (i, len(h), k); want += h; L.append(f"file '{f.as_posix()}'\n"); print(f"part {i}: frames {a}-{a + k - 1} from {s}")
    (W / "list.txt").write_text("".join(L)); q = run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", W / "list.txt", "-map", "0:v:0", "-c", "copy", "-an", "-video_track_timescale", "15360", "-movflags", "+faststart", out); assert not q.returncode, q.stderr
    got = hashes(out); assert got == want and len(got) == T, (len(got), len(want), T); [x.unlink() for x in W.iterdir()]; W.rmdir(); print(f"{out}: {len(got)} frames, each one identical to its part, {out.stat().st_size / 1e6:.0f} MB")
{"get": get, "join": join}[sys.argv[1]]()
