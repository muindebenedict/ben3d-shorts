#!/usr/bin/env python3
"""Join the finished silent act films and their WAV mixes into one episode, losslessly.

  py tools/stitch_episode.py probe     encoder headers, frames, durations of every act (must match for a stream copy)
  py tools/stitch_episode.py audio     WAV mixes padded to the exact picture length of their act, joined, -14.0 LUFS / -1.3 dBTP
  py tools/stitch_episode.py video     concat with -c:v copy (stops if the encoder headers differ)
  py tools/stitch_episode.py mux       one AAC track over the untouched video, +faststart
Never joins the muxed act MP4s: AAC priming and padding would open a gap at every join.
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "out"; FULL = OUT / "full_episode"
SR, FPS = 48000, 30
ACTS = [("Act 1", "act1", "act1"), ("Act 2", "act2", "act2"), ("Act 3", "act3", "act3"), ("Act 4", "act4", "act4"), ("Act 5-6", "act5_6", "act5_6")]
vid = lambda d, n: OUT / d / "final" / f"{n}_silent.mp4"
wav = lambda d, n: OUT / d / "audio" / f"{n}_mix.wav"
MIX, SILENT, FINAL = FULL / "audio/friction-ep1-full_mix.wav", FULL / "final/friction-ep1-full_silent.mp4", FULL / "final/friction-ep1-full.mp4"
KEYS = "codec_name,profile,level,pix_fmt,width,height,r_frame_rate,time_base,color_range,color_space,color_transfer,color_primaries,nb_frames,extradata_hash"


def run(*a):
    r = subprocess.run([str(x) for x in a], capture_output=True, text=True, encoding="utf8", errors="replace")
    if r.returncode: sys.exit(f"{a[0]} failed: {r.stderr[-1500:]}")
    return r


def info(f):
    r = run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_data_hash", "sha256", "-show_entries", f"stream={KEYS}", "-of", "json", f)
    return json.loads(r.stdout)["streams"][0]


def meter(f):
    e = run("ffmpeg", "-hide_banner", "-nostats", "-i", f, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr[-1500:]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", e).group(1)), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", e).group(1))


def probe():
    rows = [(a, info(vid(d, n))) for a, d, n in ACTS]; same = all({k: v for k, v in r.items() if k != "nb_frames"} == {k: v for k, v in rows[0][1].items() if k != "nb_frames"} for _, r in rows); at = 0
    for a, r in rows:
        print(f"{a:8} frames {int(r['nb_frames']):5d}  starts at frame {at:5d} = {at / FPS:8.3f} s  {r['codec_name']} {r['profile']} L{r['level']} {r['pix_fmt']} {r['r_frame_rate']} tb {r['time_base']} hdr {r['extradata_hash'][7:19]}"); at += int(r["nb_frames"])
    print(f"total {at} frames = {at / FPS:.3f} s; headers {'IDENTICAL: stream copy is safe' if same else 'DIFFER: re-encode needed'}"); return rows, same


def audio():
    parts = []
    for (a, r), (_, d, n) in zip(probe()[0], ACTS):
        sr, x = wavfile.read(wav(d, n)); assert sr == SR and x.ndim == 2 and x.dtype == np.int16, (a, sr, x.shape, x.dtype)
        want = int(r["nb_frames"]) * SR // FPS; x = x.astype(np.float64) / 32768; gap = want - len(x); assert -SR // FPS <= gap <= SR // 5, (a, gap)
        x = x[:want]; k = int(0.004 * SR); ramp = 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k); x[:k] *= ramp[:, None]; x[-k:] *= ramp[::-1, None] # 4 ms edges: no click at a join
        parts.append(np.vstack([x, np.zeros((max(0, gap), 2))])); print(f"{a:8} wav {len(x) / SR:.3f} s, padded {max(0, gap) / SR * 1000:.1f} ms")
    y = np.vstack(parts); MIX.parent.mkdir(parents=True, exist_ok=True); gain = 0.0
    for _ in range(4):
        wavfile.write(MIX, SR, np.round(np.clip(y * 10 ** (gain / 20), -1, 1) * 32767).astype(np.int16)); i, pk = meter(MIX); print(f"gain {gain:+.2f} dB -> {i:.1f} LUFS, {pk:.1f} dBTP")
        if abs(i + 14.0) < 0.05 and pk <= -1.2: break
        gain += (-14.0 - i) * 0.6
    print(f"{MIX.name}: {len(y) / SR:.3f} s, {len(y)} samples")


def video():
    rows, same = probe(); assert same, "encoder headers differ"
    lst = FULL / "final/_concat.txt"; lst.parent.mkdir(parents=True, exist_ok=True); lst.write_text("".join(f"file '{vid(d, n).as_posix()}'\n" for _, d, n in ACTS))
    run("ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:v:0", "-c:v", "copy", "-video_track_timescale", "15360", "-movflags", "+faststart", SILENT)
    got, want = int(info(SILENT)["nb_frames"]), sum(int(r["nb_frames"]) for _, r in rows); print(f"{SILENT.name}: {got} frames (want {want}) {'ok' if got == want else 'WRONG'}")
    pts = np.array(sorted(int(x) for x in run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts", "-of", "csv=p=0", SILENT).stdout.replace(",", " ").split())); print("frame spacing", sorted(set(np.diff(pts))), "first pts", pts[0])


def mux():
    run("ffmpeg", "-y", "-v", "error", "-i", SILENT, "-i", MIX, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", SR, "-movflags", "+faststart", FINAL); print(f"{FINAL.name}: {FINAL.stat().st_size} B, %.1f LUFS, %.1f dBTP" % meter(FINAL))


if __name__ == "__main__": {"probe": probe, "audio": audio, "video": video, "mux": mux}[sys.argv[1]]()
