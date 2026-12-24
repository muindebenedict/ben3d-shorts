"""Joins the finished acts of "Forbidden to be late" into one film and rechecks it. Light on memory: the picture is copied, the sound is streamed.
  py tools/late_full.py format                 the five act films have the same codec, size, rate, pixel format, time base, sound rate and channels
  py tools/late_full.py sound                  one sound track from the five act mixes (WAV), exact to the sample; the low background runs on through every seam
  py tools/late_full.py join                   picture: stream copy of the five films; sound: that one track, encoded once (joined AAC files would leave a gap of padding at every seam)
  py tools/late_full.py frames                 every frame of the full film is byte for byte the frame of its act, in order; time stamps have no gap
  py tools/late_full.py decode                 decodes picture and sound from start to end: errors, black, frozen stretches
  py tools/late_full.py seams                  picture strips and level curves 3 s before and after each seam, clicks, dips
  py tools/late_full.py sync                   the voice in the full film against the original voice files: offset in ms at many places from start to end
  py tools/late_full.py loud                   LUFS, true peak, clipped samples
  py tools/late_full.py patch <act> <new.mp4>  puts a new picture of one act into the full film (the other act films are not needed). Everything else, sound included, is copied;
  py tools/late_full.py patch <act>:<first>-<end>:<run>[,<run>] ...  the same for single shots of any acts (frames inside the act, end not included), out of parts fetched with late_parts.py get; cuts only where both films have a key frame;
                                               the old film is replaced only after every frame and every sound packet of the new one has been compared
Files: ACTS below; output out/forbidden-late/final/ (stays out of Git)."""
import json, subprocess as sp, sys, wave
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parent.parent; O = R / "out/forbidden-late"; F = O / "final"; FPS, SR = 30, 48000
ACTS = {1: ("act1_v5.mp4", 3360), 2: ("act2_v5.mp4", 3366), 3: ("act3_v3.mp4", 4008), 4: ("act4_v2.mp4", 6116), 5: ("act5_v1.mp4", 4011)}
VOICE = {n: R / f"audio/late-police/0{n}_act{n}.mp3" for n in ACTS}; FULL = F / "forbidden-late_full_1080p.mp4"; WAV = F / "full_mix.wav"; TOTAL = sum(n for _, n in ACTS.values())
film = lambda n: O / f"act{n}/final/{ACTS[n][0]}"
start = lambda n: sum(ACTS[k][1] for k in ACTS if k < n)            # first frame of an act in the full film
def run(*a, **k): return sp.run([str(x) for x in a], capture_output=True, **k)
def pcm(f, at, d, ch=1):
    q = run("ffmpeg", "-v", "error", "-ss", f"{at:.6f}", "-t", f"{d:.6f}", "-i", f, "-map", "0:a:0", "-f", "f32le", "-ac", ch, "-ar", SR, "-").stdout; x = np.frombuffer(q, "<f4"); return x if ch == 1 else x.reshape(-1, ch)
dB = lambda x: 20 * np.log10(max(1e-7, float(np.sqrt(np.mean(np.square(x))))))
def format_():
    rows = []
    for n in ACTS:
        s = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", film(n)).stdout); v = next(x for x in s["streams"] if x["codec_type"] == "video"); a = next(x for x in s["streams"] if x["codec_type"] == "audio")
        rows.append(tuple(str(v.get(k)) for k in ("codec_name", "profile", "level", "width", "height", "pix_fmt", "r_frame_rate", "time_base", "color_space", "color_range", "sample_aspect_ratio")) + tuple(str(a.get(k)) for k in ("codec_name", "profile", "sample_rate", "channels", "channel_layout")))
        assert int(v["nb_frames"]) == ACTS[n][1], (n, v["nb_frames"]); print(n, film(n).name, v["nb_frames"], "frames", s["format"]["duration"], "s")
    print(" | ".join(rows[0])); print("SAME FORMAT" if len(set(rows)) == 1 else f"DIFFERENT: {set(rows)}"); assert len(set(rows)) == 1
def curve(x, w=0.12):                                                # smooth level curve, one value per sample
    n = SR // 100; e = np.square(x[:len(x) // n * n]).reshape(-1, n).mean(1); k = np.hanning(int(w * 200) + 3)[1:-1]; e = np.sqrt(np.convolve(np.pad(e, len(k) // 2, mode="edge"), k / k.sum(), "valid")); return np.interp(np.arange(len(x)), (np.arange(len(e)) + 0.5) * n, e)
def gain(n):                                                         # the finished mix is louder than its separate tracks: by how much
    at = ACTS[n][1] / FPS / 2; m = pcm(O / f"act{n}/audio/act{n}_mix.wav", at, 8); t = sum(pcm(O / f"act{n}/audio/stems/{k}.wav", at, 8) for k in ("voice", "bed", "fx", "room")); q = np.abs(t) < 0.05; return float((m[q] * t[q]).sum() / (t[q] ** 2).sum())
def bridge(n):                                                       # what the low background misses around the end of act n: (seconds before the seam, samples to add)
    A, B = 1.4, 0.7; dur = ACTS[n][1] / FPS; bed = lambda k, at, d: pcm(O / f"act{k}/audio/stems/bed.wav", at, d, 2); e, s = bed(n, dur - A, A), bed(n + 1, 0, B); E = curve(np.concatenate([e, s]).mean(1)); L = np.mean([np.sqrt(np.mean(bed(n, dur - 4, 2.4).mean(1) ** 2)), np.sqrt(np.mean(bed(n + 1, 0.8, 2.4).mean(1) ** 2))])
    best = None
    for at in np.arange(20, dur - 20, 3.1):                          # a steady piece of the same background from the middle of the act (no pause of silence in it)
        x = bed(n, at, A + B); q = [dB(x[i:i + SR // 4]) for i in range(0, len(x) - SR // 4 + 1, SR // 4)]; d = max(q) - min(q)
        if best is None or d < best[0]: best = (d, at, x)
    x = best[2][:len(E)]; g = np.sqrt(np.clip(1 - (E / L) ** 2, 0, 1)); g *= np.interp(np.arange(len(g)) / SR, [0, 0.25, A + B - 0.25, A + B], [0, 1, 1, 0]); print(f"seam {n}->{n + 1}: background {20 * np.log10(L):.1f} dB, lowest {20 * np.log10(max(1e-7, E.min())):.1f} dB, filled with {best[1]:.1f} s of act {n} (steady to {best[0]:.1f} dB)")
    k = np.where(np.arange(len(g)) < A * SR, gain(n), gain(n + 1)); return A, x * (L / np.sqrt(np.mean(x.mean(1) ** 2))) * (g * k)[:, None]
def sound():
    F.mkdir(parents=True, exist_ok=True); w = wave.open(str(WAV), "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); br = {n: bridge(n) for n in ACTS if n < max(ACTS)}
    for n in ACTS:
        r = wave.open(str(O / f"act{n}/audio/act{n}_mix.wav")); assert (r.getframerate(), r.getnchannels(), r.getsampwidth()) == (SR, 2, 2); N = ACTS[n][1] * SR // FPS; assert abs(r.getnframes() - N) < 480, (n, r.getnframes(), N); at = 0
        while at < N:
            k = min(SR * 10, N - at); x = np.frombuffer(r.readframes(k), "<i2").reshape(-1, 2).astype(np.float64) / 32768; x = np.pad(x, ((0, k - len(x)), (0, 0)))
            i = np.arange(at, at + k); x *= np.minimum(1, np.minimum((i + 1 if n > 1 else i + 1e9) / 240, (N - i if n < max(ACTS) else 1e9) / 480))[:, None]                      # 5 ms in, 10 ms out: no click at a seam
            for m, off in ((n, N - int(br[n][0] * SR) if n in br else None), (n - 1, -int(br[n - 1][0] * SR) if n - 1 in br else None)):
                if off is None: continue
                y = br[m][1]; a, z = max(at, off), min(at + k, off + len(y))
                if z > a: x[a - at:z - at] += y[a - off:z - off]
            w.writeframes((np.clip(x, -1, 1) * 32767).round().astype("<i2").tobytes()); at += k
    w.close(); r = wave.open(str(WAV)); assert r.getnframes() == TOTAL * SR // FPS; print(f"{WAV.name}: {r.getnframes()} samples = {r.getnframes() / SR:.3f} s, {TOTAL} frames")
def join():
    L = F / "list.txt"; L.write_text("".join(f"file '{film(n).as_posix()}'\nduration {ACTS[n][1] / FPS:.6f}\n" for n in ACTS), "utf8")
    def put(out, off, *more): return run("ffmpeg", "-y", "-v", "warning", "-itsoffset", f"{off:.6f}", "-f", "concat", "-safe", "0", "-i", L, "-i", WAV, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", SR, "-video_track_timescale", "15360", *more, "-movflags", "+faststart", out)
    first = lambda f: float(run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=start_time", "-of", "csv=p=0", f).stdout.decode().strip().strip(","))
    T = F / "trial.mp4"; put(T, 0, "-t", "1"); off = first(T); T.unlink(); print(f"padding of the first sound packet would shift the picture by {off * 1000:.2f} ms: taken away")
    q = put(FULL, -off); print(q.stderr.decode()[-900:] or "no warnings"); print(f"picture starts at {first(FULL):.6f} s"); print(run("ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames,start_time,duration,bit_rate", "-of", "compact", FULL).stdout.decode())
def packets(f):
    q = run("ffmpeg", "-v", "error", "-i", f, "-map", "0:v:0", "-c", "copy", "-bsf:v", "h264_mp4toannexb,filter_units=remove_types=6-9", "-f", "framehash", "-hash", "md5", "-").stdout.decode(); return [r.split(",")[-1].strip() for r in q.splitlines() if r and r[0] != "#"]
keys = lambda f: {round(float(x.split(",")[0]) * FPS) for x in run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time,flags", "-of", "csv=p=0", f).stdout.decode().split() if "K" in x.split(",")[1]}
def patch():
    import os
    old = packets(FULL); assert len(old) == TOTAL, len(old); S = []                                                                   # what is new: (first frame, frames, file, first frame inside that file)
    if ":" in sys.argv[2]:
        KO, KN = keys(FULL), {}
        for x in sys.argv[2:]:
            n, span, runs = x.split(":"); n = int(n); a, z = map(int, span.split("-")); q = json.loads((R / f"02-videos/forbidden-late/film_a{n}.json").read_text()); T0, N, at = q["total"], q["chunks"], 0; assert T0 == ACTS[n][1]
            for c in range(1, N + 1):
                k = T0 // N + (c <= T0 % N); s, e = max(a, at), min(z, at + k)
                if s < e:
                    f = next((g for g in (O / f"act{n}/final/parts-{r}/chunk-{c}.mp4" for r in runs.split(",")) if g.exists()), None); assert f, f"act {n}: part {c} is not here"; KN.setdefault(f, keys(f))
                    for v, w in ((s - at, start(n) + s), (e - at, start(n) + e)): assert (v in (0, k) or v in KN[f]) and (w == TOTAL or w in KO), f"act {n}: the film cannot be cut at frame {w - start(n)}: no key frame there"
                    S.append((start(n) + s, e - s, f, s - at))
                at += k
    else: n = int(sys.argv[2]); S = [(start(n), ACTS[n][1], Path(sys.argv[3]), 0)]
    S.sort(); W = F / "patching"; W.mkdir(exist_ok=True); L, want, at = [], [], 0
    def cut(src, a, z, all_):                                                                                                             # frames a to z - 1 of a film, copied; they must be exactly those frames
        f = W / f"cut-{len(L):03d}.mp4"; q = run("ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{a / FPS:.6f}", "-i", src, "-map", "0:v:0", "-frames:v", z - a, "-c", "copy", "-an", f); assert not q.returncode, q.stderr; h = packets(f); assert h == all_[a:z], (src, a, z, len(h)); L.append((f, z - a)); want.extend(h)
    keep = lambda a, z: cut(FULL, a, z, old)
    for a, k, f, o in S:
        assert a >= at, "two new pieces overlap"
        if a > at: keep(at, a)
        cut(f, o, o + k, packets(f)); at = a + k; print(f"frames {a}-{at - 1} from {f.parent.name}/{f.name}")
    if at < TOTAL: keep(at, TOTAL)
    (W / "list.txt").write_text("".join(f"file '{f.as_posix()}'\nduration {c / FPS:.6f}\n" for f, c in L), "utf8"); T = W / "full.mp4"
    put = lambda out, off, *more: run("ffmpeg", "-nostdin", "-y", "-v", "warning", "-itsoffset", f"{off:.6f}", "-f", "concat", "-safe", "0", "-i", W / "list.txt", "-i", FULL, "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", "-video_track_timescale", "15360", *more, "-movflags", "+faststart", out)
    X = W / "trial.mp4"; put(X, 0, "-t", "1"); off = float(run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=start_time", "-of", "csv=p=0", X).stdout.decode().strip().strip(",")); X.unlink(); print(f"padding of the first sound packet would shift the picture by {off * 1000:.2f} ms: taken away")
    q = put(T, -off); print(q.stderr.decode()[-600:] or "no warnings"); assert not q.returncode
    got = packets(T); assert got == want and len(got) == TOTAL, (len(got), sum(x != y for x, y in zip(got, want))); sound = lambda f: run("ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "packet=pts,dts,size,data_hash", "-show_data_hash", "md5", "-of", "csv=p=0", f).stdout; assert sound(T) == sound(FULL), "the sound differs"
    t = np.sort([float(x.strip(",")) for x in run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", T).stdout.decode().split()]); assert abs(np.diff(t) - 1 / FPS).max() < 1e-3 and abs(t[0]) < 1e-3, (t[0], np.diff(t).min(), np.diff(t).max())
    print(f"{len(got)} frames: {sum(x != y for x, y in zip(old, got))} new, all others and the sound byte for byte as before; first picture at {t[0]:.4f} s"); os.replace(T, FULL); [x.unlink() for x in W.iterdir()]; W.rmdir(); print(f"{FULL.name}: {FULL.stat().st_size} bytes")
def frames():
    full, at = packets(FULL), 0; assert len(full) == TOTAL, (len(full), TOTAL)
    for n in ACTS: p = packets(film(n)); same = sum(a == b for a, b in zip(p, full[at:at + len(p)])); print(f"act {n}: frames {at}-{at + len(p) - 1}, {same} of {len(p)} identical"); assert same == len(p) == ACTS[n][1]; at += len(p)
    t = sorted(float(x.strip(",")) for x in run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", FULL).stdout.decode().split()); d = np.diff(t); print(f"{len(t)} time stamps, first {t[0]:.4f} s, step {d.min() * 1000:.2f} to {d.max() * 1000:.2f} ms"); assert abs(d - 1 / FPS).max() < 1e-3 and abs(t[0]) < 1e-3, "the picture starts late"
def decode():
    a, b = (sys.argv[2:4] + ["0", str(TOTAL / FPS)])[:2]; q = run("ffmpeg", "-hide_banner", "-nostats", "-ss", a, "-to", b, "-i", FULL, "-vf", "scale=480:-2,blackdetect=d=0.03:pic_th=0.98,freezedetect=n=-68dB:d=0.4", "-f", "null", "-").stderr.decode(); L = q.splitlines()
    n = [x for x in L if "frame=" in x]; bad = [x for x in L if "rror" in x or "orrupt" in x or "nvalid" in x]; print(f"{a}-{b} s:", n[-1].strip() if n else "no frame line"); print("errors:", bad or 0); print("black:", [x.split("]")[-1].strip() for x in L if "black_start" in x] or 0); print("frozen:", [x.split("]")[-1].strip() for x in L if "freeze_" in x] or 0)
def seams():
    from PIL import Image
    import io
    for n in list(ACTS)[1:]:
        f0, T = start(n), start(n) / FPS; fr = [f0 - 90, f0 - 60, f0 - 30, f0 - 15, f0 - 6, f0 - 3, f0 - 2, f0 - 1, f0, f0 + 1, f0 + 2, f0 + 5, f0 + 15, f0 + 30, f0 + 60, f0 + 90]; sh = Image.new("RGB", (4 * 480, 4 * 270))
        q = run("ffmpeg", "-v", "error", "-ss", f"{(f0 - 90) / FPS:.6f}", "-i", FULL, "-frames:v", 181, "-vf", "select='" + "+".join(f"eq(n,{x - f0 + 90})" for x in fr) + "',scale=480:270", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-").stdout; X = np.frombuffer(q, np.uint8).reshape(-1, 270, 480, 3)
        for i, x in enumerate(X): sh.paste(Image.fromarray(x), (i % 4 * 480, i // 4 * 270))
        sh.save(F / f"seam_{n - 1}_{n}.jpg", quality=88); y = pcm(FULL, T - 3, 6, 2); m = y.mean(1); lv = [dB(m[i:i + SR // 5]) for i in range(0, len(m) - SR // 5 + 1, SR // 5)]; hp = np.abs(np.diff(y, 2, axis=0)).max(1); c = 3 * SR; near = hp[c - 480:c + 480].max(); usual = np.percentile(hp, 99.9)
        print(f"seam {n - 1}->{n} at {T:.3f} s: {len(X)} pictures, mean brightness {' '.join(str(int(x.mean())) for x in X)}\n   level before {' '.join(f'{v:.0f}' for v in lv[:15])} | after {' '.join(f'{v:.0f}' for v in lv[15:])}\n   sharpest jump at the seam {near:.4f}, usual in these 6 s {usual:.4f} {'OK' if near <= max(usual, 0.004) else 'CLICK?'}")
def sync():
    from scipy.signal import correlate
    for n in ACTS:
        T = start(n) / FPS; d = ACTS[n][1] / FPS; out = []
        for at in np.linspace(3, d - 9, 6):
            a, b = pcm(FULL, T + at, 5), pcm(VOICE[n], at, 5); k = min(len(a), len(b)); c = correlate(a[:k], b[:k], "same", "fft"); i = int(np.argmax(np.abs(c))) - k // 2; out.append((T + at, i / SR * 1000, abs(c).max() / (np.linalg.norm(a[:k]) * np.linalg.norm(b[:k]) + 1e-9)))
        print(f"act {n}: " + "  ".join(f"{t:.0f}s {ms:+.2f}ms (match {q:.2f})" for t, ms, q in out))
def loud():
    q = run("ffmpeg", "-hide_banner", "-nostats", "-i", FULL, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr.decode(); s = q[q.rindex("Summary:"):]; print(" ".join(s.split())); q = run("ffmpeg", "-hide_banner", "-nostats", "-i", FULL, "-map", "0:a:0", "-af", "astats=measure_perchannel=none", "-f", "null", "-").stderr.decode(); print([x.split("] ")[-1] for x in q.splitlines() if any(k in x for k in ("Peak level", "Peak count", "Flat factor", "Number of samples", "Number of NaNs"))])
if __name__ == "__main__": {"format": format_, "sound": sound, "join": join, "patch": patch, "frames": frames, "decode": decode, "seams": seams, "sync": sync, "loud": loud}[sys.argv[1]]()
