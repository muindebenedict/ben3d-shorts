#!/usr/bin/env python3
"""Procedural cartoon SFX + voice mix for the Hybrid25D episodes (numpy / scipy + ffmpeg, no samples, deterministic).

  py tools/audio_mix.py preview --out out/sfx_preview.wav
  py tools/audio_mix.py mix --voice audio/01_act1.mp3 --cues 02-videos/friction-ep1/act1_sfx.json --out out/act1_mix.wav
  py tools/audio_mix.py mux --video out/act1_silent.mp4 --audio out/act1_mix.wav --out out/act1_final.mp4

Cue JSON: [{"time_sec": 0.0, "sfx_type": "slide_sweep", "gain_db": -14, "dur": 1.2?}, ...]  (or {"cues": [...]})
gain_db is relative to the VOICE: 0 dB = the loudest 100 ms of the effect is as loud as the average spoken level, so
-12 .. -18 means 12-18 dB under the narrator whatever the effect is made of.
Voice edits (Act 6 "Beep"): --replace "t0:t1:sfx_type[:gain_db]" silences the voice in t0..t1 with short fades and puts
the effect there, e.g. --replace "12.30:12.75:dial_beep:-3".
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
TAU = 2 * np.pi
TARGET_LUFS, CEILING_DB = -14.0, -1.0


# ---------- building blocks ----------
def tt(d): return np.arange(int(round(d * SR))) / SR
def noise(d, seed): return np.random.default_rng(seed).standard_normal(int(round(d * SR)))
def tone(f): return np.sin(TAU * np.cumsum(f) / SR)                 # f = instantaneous frequency per sample
def glide(f0, f1, n, curve=1.0): return f0 * (f1 / f0) ** (np.linspace(0, 1, n) ** curve)
def bump(n, peak=0.5):                                                # smooth 0 -> 1 -> 0, top at `peak`
    x = np.linspace(0, 1, n)
    return np.where(x < peak, np.sin(np.pi / 2 * x / peak), np.cos(np.pi / 2 * (x - peak) / (1 - peak))) ** 2
def fades(x, a=0.004, r=0.02):                                        # raised-cosine edges: no clicks, ever
    x = x.copy(); na, nr = max(2, int(a * SR)), max(2, int(r * SR)); na, nr = min(na, len(x) // 2), min(nr, len(x) // 2)
    x[:na] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na); x[-nr:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, nr + 1) / nr)
    return x
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)
def warm(x, f=2600, k=0.6):                                            # mild treble roll-off: bright tones sit back on phone speakers and headphones
    return (1 - k) * lp(x, f * 1.6, 1) + k * lp(x, f)
def swept(x, f0, f1, q=1.6, curve=1.0, bands=14):
    """band-pass whose centre glides f0 -> f1: a log-spaced bank of fixed filters, cross-faded along the glide (vectorised)"""
    pos = np.log(glide(f0, f1, len(x), curve) / f0) / np.log(f1 / f0) * (bands - 1); out = np.zeros_like(x)
    for i, fc in enumerate(np.geomspace(f0, f1, bands)):
        w = np.cos(np.pi / 2 * np.clip(np.abs(pos - i), 0, 1))
        out += w * sosfilt(butter(1, [fc * (1 - 0.42 / q), min(SR * 0.45, fc * (1 + 0.6 / q))], "band", fs=SR, output="sos"), x)
    return out
def add(buf, x, t0, g=1.0):
    i = int(t0 * SR); m = min(len(x), len(buf) - i)
    if m > 0: buf[i:i + m] += g * x[:m]
def silence(d): return np.zeros(int(round(d * SR)))


# ---------- the kit ----------
def dial_beep(d=0.13):
    t = tt(d); e = np.exp(-t * 16)
    return fades((np.sin(TAU * 1318.5 * t) + 0.28 * np.sin(TAU * 2637 * t) * np.exp(-t * 30)) * e, 0.003, 0.03)

def dial_lock(d=0.62):
    out = silence(d); c = tt(0.03); add(out, fades(np.sin(TAU * 420 * c) * np.exp(-c * 120), 0.001, 0.008), 0, 0.8)  # latch
    for f, t0, g in ((880.0, 0.03, 0.8), (1318.5, 0.13, 1.0)):       # confirm chime: a rising fifth
        t = tt(d - t0); add(out, fades(sum(a * np.sin(TAU * f * h * t) * np.exp(-t * k) for h, a, k in ((1, 1, 7), (2, .3, 11), (3.01, .12, 18))), 0.004, 0.08), t0, g)
    return fades(out, 0.002, 0.08)

def vhs_rewind(d=1.5):
    n = len(tt(d)); t = tt(d); x = np.linspace(0, 1, n)
    hiss = swept(noise(d, 11), 480, 2600, 1.3, 0.8) * (0.75 + 0.25 * np.sin(TAU * 17 * t))      # reel flutter
    f = glide(420, 1500, n, 0.7) * (1 + 0.018 * np.sin(TAU * 9 * t)); whine = tone(f) + 0.3 * tone(f * 1.5)
    chat = tone(glide(700, 1800, n) * (1 + 0.35 * np.sign(np.sin(TAU * 13 * t)) * 0.4))          # squeaky fast-back "chatter"
    y = 0.95 * hiss + 0.16 * whine + 0.07 * lp(chat, 3500); y *= np.minimum(1, x / 0.12) * np.minimum(1, (1 - x) / 0.1)
    k = tt(0.05); add(y, fades(np.sin(TAU * 210 * k) * np.exp(-k * 70), 0.001, 0.01), d - 0.06, 0.8)  # soft transport stop
    return fades(warm(y, 2600), 0.03, 0.03)

def whoosh_fast(d=0.32):
    return fades(swept(noise(d, 21), 500, 3000, 1.2, 0.8) * bump(int(round(d * SR)), 0.42) ** 1.3, 0.01, 0.04)

def whoosh_soft(d=0.7):
    return fades(lp(swept(noise(d, 22), 260, 900, 1.0), 2200) * bump(int(round(d * SR)), 0.5), 0.05, 0.12)

def slide_sweep(d=1.1):
    n = len(tt(d)); t = tt(d); f = glide(940, 600, n, 0.9) * (1 + 0.006 * np.sin(TAU * 5.5 * t))
    air = bp(noise(d, 31), 900, 2800) * 0.15
    return fades(warm(0.55 * tone(f) + 0.09 * tone(2 * f) + air, 2400) * bump(n, 0.3), 0.05, 0.2)

def _chirp(d, f0, f1, wob, seed, bend=1.0):
    n = len(tt(d)); t = tt(d); f = glide(f0, f1, n, bend) * (1 + 0.012 * np.sin(TAU * wob * t))
    body = tone(f) + 0.24 * tone(2 * f) + 0.06 * tone(3 * f)                       # rubber, not a whistle: soft upper harmonics
    return warm(body * (0.8 + 0.2 * np.sin(TAU * wob * 2 * t)) + 0.14 * bp(noise(d, seed), 700, 2600), 2400)

def backpack_screech(d=0.75):
    n = int(round(d * SR)); x = np.linspace(0, 1, n)
    y = _chirp(d, 1180, 700, 28, 41, 0.7) * np.minimum(1, x / 0.05) * (1 - x) ** 0.8
    k = tt(0.12); add(y, fades(np.sin(TAU * 130 * k) * np.exp(-k * 30), 0.002, 0.03), 0, 1.5)       # bricks land first
    return fades(y, 0.004, 0.06)

def sneaker_chirp(d=0.17):
    n = int(round(d * SR)); return fades(_chirp(d, 1050, 1650, 40, 42, 0.6) * bump(n, 0.35), 0.006, 0.03)

def impact_thud(d=0.38):
    n = len(tt(d)); t = tt(d); punch = tone(glide(165, 48, n, 0.45)) * np.exp(-t * 11)
    click = lp(noise(d, 51), 1400) * np.exp(-t * 60) * 0.5
    return fades(np.tanh(1.4 * (punch + click)), 0.002, 0.06)

def book_crash(d=1.15):
    out = silence(d); add(out, impact_thud(0.36), 0, 1.0); r = np.random.default_rng(61)
    for i, t0 in enumerate(np.sort(np.concatenate([[0.03, 0.07], 0.1 + 0.62 * r.random(11) ** 1.4]))):   # flat paper slaps, thinning out
        q = 0.06 + 0.05 * r.random(); t = tt(q); f = 190 + 230 * r.random()
        slap = bp(noise(q, 62 + i), 500, 2600) * np.exp(-t * 55) * 0.9 + np.sin(TAU * f * t) * np.exp(-t * 45) * 0.8
        add(out, fades(slap, 0.002, 0.02), t0, 0.75 * (1 - 0.6 * t0 / 0.75))
    return fades(lp(out, 5500), 0.002, 0.12)

def foam_bubble(d=1.0):
    out = silence(d); r = np.random.default_rng(71); t0 = 0.0
    while t0 < d - 0.12:
        q = 0.05 + 0.06 * r.random(); n = int(round(q * SR)); f = 210 + 330 * r.random()
        add(out, fades(tone(glide(f, f * (1.6 + 0.5 * r.random()), n, 1.4)) * np.exp(-tt(q)[:n] * 22), 0.004, 0.02), t0, 0.5 + 0.5 * r.random()); t0 += 0.045 + 0.075 * r.random()
    return fades(lp(out, 1100), 0.02, 0.1)

KIT = {f.__name__: f for f in (dial_beep, dial_lock, vhs_rewind, whoosh_fast, whoosh_soft, slide_sweep, backpack_screech,
                               sneaker_chirp, impact_thud, book_crash, foam_bubble)}


# ---------- levels ----------
def db(x): return 10 ** (x / 20)
def short_rms(x, win=0.1):
    n = max(1, int(win * SR)); y = np.pad(x, (0, max(0, n - len(x)))); c = np.cumsum(np.concatenate([[0], y * y]))
    return float(np.sqrt(np.max((c[n:] - c[:-n]) / n)))
def weigh(x): return hp(x, 90) + 0.4 * hp(x, 1800)                  # rough ear weighting so a thud and a whistle compare fairly
def voice_level(v):                                                   # mean level of the spoken parts only (pauses ignored)
    n = int(0.05 * SR); w = weigh(v); f = np.sqrt(np.mean(w[:len(w) // n * n].reshape(-1, n) ** 2, axis=1)); return float(np.sqrt(np.mean(f[f > 0.12 * f.max()] ** 2)))
def render(kind, dur=None):
    if kind not in KIT: sys.exit(f"unknown sfx_type '{kind}' (known: {', '.join(KIT)})")
    x = KIT[kind](dur) if dur else KIT[kind](); return x / max(1e-9, short_rms(weigh(x)))

def ff(*a, pipe=None): return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin" if pipe is None else "-y", *a], input=pipe, capture_output=True, check=True)
def load(path):
    return np.frombuffer(ff("-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-").stdout, np.float32).astype(np.float64)
def save(path, x):
    Path(path).parent.mkdir(parents=True, exist_ok=True); d = np.random.default_rng(0).random((2, len(x)))
    wavfile.write(str(path), SR, np.repeat(np.clip(np.round(x * 32767 + d[0] - d[1]), -32768, 32767).astype(np.int16)[:, None], 2, axis=1))  # dual mono: LUFS reads as played
def meter(path):
    e = ff("-i", str(path), "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-").stderr.decode("utf8", "replace")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", e)[-1])
def limit(x, ceil):                                                   # look-ahead peak limiter (5 ms look-ahead, smooth gain)
    from scipy.ndimage import minimum_filter1d
    n = int(0.005 * SR) | 1; g = np.minimum(1, ceil / np.maximum(1e-9, np.abs(x))); g = minimum_filter1d(g, 2 * n + 1)
    w = np.hanning(n + 2)[1:-1]; g = np.convolve(np.pad(g, n, mode="edge"), w / w.sum(), "same")[n:-n]
    rel = sosfiltfilt(butter(1, 12, fs=SR, output="sos"), g); return x * np.minimum(g, rel)
def master(path, x, lufs=TARGET_LUFS, ceil=CEILING_DB):
    save(path, x / max(1.0, np.abs(x).max())); i, _ = meter(path); y = x / max(1.0, np.abs(x).max()); g = lufs - i
    for _ in range(4):
        save(path, limit(y * db(g), db(ceil - 0.4))); i, pk = meter(path)
        if abs(i - lufs) < 0.15: break
        g += lufs - i
    return i, pk


# ---------- commands ----------
def preview(a):
    gap, out, rows, t = 0.45, [silence(0.25)], [], 0.25
    for k in KIT:
        x = render(k); rows.append((t, k, len(x) / SR)); out += [x, silence(gap)]; t += len(x) / SR + gap
    i, pk = master(a.out, np.concatenate(out) * 0.1, -16.0)
    for t0, k, d in rows: print(f"  {t0:6.2f}s  {k:17s} {d:.2f}s")
    print(f"{a.out}: {t:.1f}s, {i:.1f} LUFS, true peak {pk:.1f} dBTP"); return rows

def mix(a):
    v = load(a.voice); ref = voice_level(v); cues = json.loads(Path(a.cues).read_text("utf8")); cues = cues["cues"] if isinstance(cues, dict) else cues
    v = v.copy()
    for r in a.replace or []:
        p = r.split(":"); t0, t1 = float(p[0]), float(p[1]); i0, i1 = int(t0 * SR), int(t1 * SR); n = int(0.012 * SR)
        g = np.ones(len(v)); g[i0:i1] = 0; g = np.convolve(g, np.ones(n) / n, "same"); v *= g
        cues.append({"time_sec": t0, "sfx_type": p[2], "gain_db": float(p[3]) if len(p) > 3 else -3.0})
    bed, over = np.zeros_like(v), 0
    for c in cues:
        g = float(c.get("gain_db", -14)); x = render(c["sfx_type"], c.get("dur")) * ref * db(g)
        if c["time_sec"] * SR + len(x) > len(bed): x = fades(x[:max(0, len(bed) - int(c["time_sec"] * SR))], 0.001, 0.03) if c["time_sec"] * SR < len(bed) - 4 else x[:0]
        if g > -12 and not a.replace: over += 1
        if len(x): add(bed, x, c["time_sec"])
    i, pk = master(a.out, v + bed, a.lufs, a.ceil)
    print(f"{a.out}: {len(v) / SR:.2f}s, {len(cues)} cues, {i:.1f} LUFS, true peak {pk:.1f} dBTP" + (f", WARNING {over} cues louder than -12 dB" if over else ""))

def mux(a):
    ff("-y", "-v", "error", "-i", a.video, "-i", a.audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-movflags", "+faststart", a.out, pipe=b"")
    i, pk = meter(a.out); print(f"{a.out}: {i:.1f} LUFS, true peak {pk:.1f} dBTP")

if __name__ == "__main__":
    P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); S = P.add_subparsers(dest="cmd", required=True)
    p = S.add_parser("preview"); p.add_argument("--out", default="out/sfx_preview.wav"); p.set_defaults(fn=preview)
    p = S.add_parser("mix"); p.add_argument("--voice", required=True); p.add_argument("--cues", required=True); p.add_argument("--out", required=True); p.add_argument("--lufs", type=float, default=TARGET_LUFS); p.add_argument("--ceil", type=float, default=CEILING_DB, help="limiter ceiling, dBTP"); p.add_argument("--replace", action="append"); p.set_defaults(fn=mix)
    p = S.add_parser("mux"); p.add_argument("--video", required=True); p.add_argument("--audio", required=True); p.add_argument("--out", required=True); p.set_defaults(fn=mux)
    a = P.parse_args(); a.fn(a)
