#!/usr/bin/env python3
"""The sound under the voice of the Hybrid25D films: ONE low background sound for the whole video plus one family of soft effects (numpy / scipy + ffmpeg, deterministic).

  py tools/score.py mix     --voice audio/v.mp3 --plan 02-videos/<name>/sound.json --out out/<name>/mix.wav [--stems out/<name>/stems]
  py tools/score.py check   --stems out/<name>/stems --plan 02-videos/<name>/sound.json      (exit 1: dead silence, uneven or too loud background, sharp or repeated effects)
  py tools/score.py preview --out out/score_preview.wav [--what bed|foley]
  py tools/score.py audit                                                                      (every old effect: how sharp it is, before > after softening)

The background is the same from the first to the last second: same instruments, same key, same level. No music per scene, no sound per room (owner, 2026-12-23), unless a brief asks for it (see `rooms`).
It is written bar by bar, so it never loops: low cellos, a soft plucked bass, a few marimba notes, a breath of air. Real CC0 recordings in assets/audio/low-bed.
Plan JSON (engine/scripts/h25-sound-plan.mjs writes it from the Beat[] of an episode; add to it by hand):
  total      seconds
  bed        true (default), false, or {gain_db, seed}
  music      {file, credit, licence, gain_db?, from?}   one licensed track for the whole video instead of the bed; the file stays out of Git (audio/music/)
  shades     [{t0, t1, db?, warm?}]              rare, on request: the same background a touch softer / louder (-3 .. +2 dB) or warmer (0-1: highs melt away) for one scene, 1.2 s in and out
  drops      [{t, d}]                        rare: silence on purpose, 0.25-0.6 s right before the biggest punchline
  rooms      [{t0, t1, kind, gain_db?}]          only when the owner asks for it (Late Police video, 2026-12-23): a hardly heard air of the place on its own stem,
                                              ROOMS: home class street bus garden night wind beach cinema stadium station. Fades over 0.5 s and starts 0.2 s before the cut. The background sound stays the same under it
  cues       [{time_sec, sfx_type, gain_db?, dur?, pan?, raw?}]   the foley below or any effect of audio_mix.py (softened; raw: true keeps it as it was)
Levels are dB against the spoken voice (0 = the average spoken level): see LEVEL. audio_mix.py stays as it is, Episode 1 can be mixed again exactly.
"""
import argparse, json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import fftconvolve, oaconvolve, resample
sys.path.insert(0, str(Path(__file__).resolve().parent))
import audio_mix as A
from audio_mix import SR, TAU, tt, noise, lp, hp, bp, fades, db

# ---------- the balance (change it here, nowhere else) ----------
LEVEL = dict(bed_talk=-25.0, bed_pause=-20.0,                         # one background: under words, and in a pause of 0.45 s and more. The step is small on purpose: it must feel like one sound
             room_talk=-37.0, room_pause=-31.0,                     # the optional air of a place: felt, not heard
             cue=-19.0, cue_talk=-3.0,                              # effects: default level, and how much quieter while somebody speaks
             attack=0.13, release=0.6, hold=0.45,                   # the background leaves 0.13 s before a word, comes back in 0.6 s, stays down in gaps under 0.45 s
             lufs=-14.0, ceil=-1.0)
R = lambda *k: np.random.default_rng([abs(hash_(x)) for x in k])
def hash_(x): return int.from_bytes(__import__("hashlib").md5(str(x).encode()).digest()[:4], "little")
def norm(x): return x / max(1e-9, A.short_rms(x if x.ndim == 1 else x.mean(0)))
def pan(x, p):                                                       # -1 left .. 1 right, equal power
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)
def put(buf, x, t0, g=1.0):
    i = int(round(t0 * SR)); j = max(0, -i); i = max(0, i); m = min(x.shape[-1] - j, buf.shape[-1] - i)
    if m > 0: buf[..., i:i + m] += g * x[..., j:j + m]
def drift(n, seed, every):                                            # -1..1, slow and uneven, never a loop
    k = int(n / SR / every) + 4; v = np.random.default_rng(seed).uniform(-1, 1, k); x = np.linspace(0, k - 1.001, max(8, int(n / 480))); i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u)
    return np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(x)), v[i] + (v[np.minimum(i + 1, k - 1)] - v[i]) * u)
_IR = {}
def verb(x, rt=1.3, wet=0.25, tone=3200, seed=3):                     # stereo room: both sides different, low end dry
    k = (rt, tone, seed)
    if k not in _IR:
        n = int((rt + 0.1) * SR); e = np.exp(-6.9 * np.arange(n) / (rt * SR)); h = np.stack([lp(hp(np.random.default_rng([seed, c]).standard_normal(n) * e, 170), tone) for c in (0, 1)]); h[:, :int(0.004 * SR)] = 0; _IR[k] = np.pad(h, ((0, 0), (int(0.016 * SR), 0))) / np.sqrt((h ** 2).sum(1).mean())
    x = np.stack([x, x]) if x.ndim == 1 else x; w = np.stack([fftconvolve(x[c], _IR[k][c]) for c in (0, 1)]); w[:, :x.shape[1]] += 0; out = wet * w; out[:, :x.shape[1]] += x; return out

# ---------- the one background sound ----------
LIB = Path(__file__).resolve().parent.parent / "assets/audio/low-bed"
_SMP, _NOTE = {}, {}
def note(ins, m, k=0):                                                # the nearest recorded note, moved to pitch m; k picks between recordings
    key = (ins, m, k % 2)
    if key in _NOTE: return _NOTE[key]
    L = sorted(json.loads((LIB / "index.json").read_text("utf8"))[ins], key=lambda q: abs(q["m"] - m)); q = L[1] if k % 2 and len(L) > 1 and abs(L[1]["m"] - m) < abs(L[0]["m"] - m) + 3.1 else L[0]
    if q["f"] not in _SMP: _SMP[q["f"]] = load2(LIB / q["f"])
    x = _SMP[q["f"]]; x = resample(x, int(x.shape[1] / 2 ** ((m - q["m"]) / 12)), axis=1); _NOTE[key] = (x / max(1e-9, A.short_rms(x.mean(0)))).astype(np.float32); return _NOTE[key]
CHORDS = ((38, 45, 50), (43, 50, 55), (45, 52, 57), (43, 50, 53), (38, 45, 53), (36, 43, 52), (43, 50, 57), (45, 50, 52))   # slow, open, neither happy nor sad: fits any story
def bed(dur, seed=0):
    n = int((dur + 8) * SR); dry, send = np.zeros((2, n), np.float32), np.zeros((2, n), np.float32); b = 60 / 92; k = 0; verb(np.zeros(64), 1.3, 0.22)
    def hit(ins, m, t, g, p=0.0, w=0.35):
        nonlocal k; k += 1; r = R("hit", seed, k); t += r.normal(0, 0.009)
        if 0 <= t < dur: x = note(ins, m, k); x = np.stack([lp(c, 2600 if ins == "mallet" else 1500, 1) for c in x]) * pan(np.ones(1), p) * db(g + r.normal(0, 1.1)); put(dry, x, t); put(send, x, t, w)
    t, i = -2.0, 0
    while t < dur:                                                    # cellos: long notes that melt into the next chord, every voice at its own moment
        r = R("chord", seed, i); c = CHORDS[(i + int(r.integers(2))) % len(CHORDS)]
        for j, m in enumerate(c):
            x = note("cello", m, i + j); L = int(min(x.shape[1], 6.6 * SR)); e = np.sin(np.pi / 2 * np.minimum(1, np.minimum(np.arange(L) / (1.7 * SR), np.arange(L)[::-1] / (1.9 * SR)))) ** 1.5; y = np.stack([lp(q[:L] * e, 900) for q in x]) * db(-9.5 - 1.2 * j); q = t + r.uniform(-0.35, 0.35); put(dry, y, q); put(send, y, q, 0.5)
        t += 4.7; i += 1
    for q in range(int(dur / (4 * b)) + 1):                           # plucked bass and marimba: few notes, never the same bar twice, never on the grid
        r = R("bar", seed, q); T = q * 4 * b; c = CHORDS[int(max(0, (T + 2.0) / 4.7)) % len(CHORDS)]; pick = lambda *o: o[int(r.integers(len(o)))]; hit("pizz", c[0] + (12 if c[0] < 38 else 0), T, -1.5, -0.1)
        if r.random() < 0.75: hit("pizz", c[1], T + pick(1.5, 2, 2.5) * b, -3.5, -0.1)
        if r.random() < 0.35: hit("pizz", c[pick(0, 1)] + (12 if c[0] < 38 else 0), T + pick(3, 3.5) * b, -5.0, -0.1)
        if r.random() < 0.62:
            s = pick(0.5, 1, 2, 2.5); ms = pick((62, 65), (65, 62, 60), (57, 60), (60, 62, 57), (62,), (64, 62)); [hit("mallet", m, T + (s + z * pick(0.5, 0.5, 1)) * b, -4.5 - 1.2 * z, 0.28, 0.6) for z, m in enumerate(ms)]
    m = int(dur * SR); _SMP.clear(); _NOTE.clear(); x = np.empty((2, m), np.float32)
    for c in (0, 1): q = oaconvolve(send[c].astype(np.float64), _IR[(1.3, 3200, 3)][c])[:n]; q *= 0.22; q += dry[c]; x[c] = hp(q, 45)[:m]; del q
    dry = send = None; x = level(x); r = np.random.default_rng(7); air = np.empty((2, m), np.float32)
    for c in (0, 1): air[c] = lp(bp(r.standard_normal(m), 90, 600), 500, 1)
    air *= db(-21.0) / np.sqrt(np.mean(A.weigh(air.mean(0)) ** 2)); air += x; del x; return level(air)                     # the air keeps the floor alive between two notes
# long films on a small computer: big arrays are 32 bit, worked on in place and let go as soon as they are used (the sound is the same to 16 bit)
def level(x):                                                         # same loudness from start to end (1.5 s window), no single note jumps out
    w = A.weigh(x.mean(0)); n = SR // 20; e = w[:len(w) // n * n].reshape(-1, n) ** 2; e = np.sqrt(gaussian_filter1d(e.mean(1), 24, mode="nearest")); g = 1 / np.maximum(e, 0.15 * e.max()); del w; h = np.interp(np.arange(x.shape[1]), (np.arange(len(g)) + 0.5) * n, g).astype(np.float32)
    for c in x: c *= h
    return tame(x)
def tame(x, top=2.4):
    e = gaussian_filter1d(maximum_filter1d(np.abs(x).max(0)[::48], 9), 6); g = np.minimum(1, (top / np.maximum(e, 1e-9)) ** 0.7); h = np.interp(np.arange(x.shape[1]), np.arange(len(g)) * 48, g).astype(np.float32)
    for c in x: c *= h
    return x
def saw(f, n, r): ph = np.cumsum(f * (1 + 0.0011 * drift(n, int(r.integers(1 << 30)), 0.7))) / SR + r.random(); return 2 * (ph - np.floor(ph)) - 1
def boom(r): t = tt(1.2); f = 46 + 36 * np.exp(-t * 26); return fades(norm(np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t * 4) + 0.42 * np.sin(TAU * np.cumsum(f * 2.6) / SR) * np.exp(-t * 8) + 0.22 * lp(r.standard_normal(len(t)), 420) * np.exp(-t * 22)), 0.005, 0.3)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- soft foley: warm, short, never twice the same ----------
def _body(r, d, modes, noise_hz, q=30, k=0.7):
    t = tt(d); x = sum(a * np.sin(TAU * f * t * (1 + 0.03 * r.normal())) * np.exp(-t * c) for f, a, c in modes); return x + k * norm(lp(r.standard_normal(len(t)), noise_hz) * np.exp(-t * q)) * 0.6
SURF = dict(pavement=dict(m=((92, 1, 34), (170, 0.35, 48)), lo=420, toe=(420, 2600), g=0.42), wood=dict(m=((108, 1, 26), (196, 0.7, 30), (342, 0.35, 42)), lo=620, toe=(260, 1700), g=0.36), tile=dict(m=((120, 0.8, 40), (260, 0.45, 46)), lo=800, toe=(600, 3000), g=0.4), carpet=dict(m=((80, 1, 36),), lo=260, toe=(150, 700), g=0.35), grass=dict(m=((74, 0.7, 40),), lo=300, toe=(700, 3400), g=0.6), sand=dict(m=((66, 0.6, 40),), lo=260, toe=(400, 2400), g=0.7), metal=dict(m=((132, 0.9, 20), (288, 0.6, 18), (521, 0.25, 26)), lo=900, toe=(400, 2200), g=0.3))
def step(surface="pavement", r=None, heavy=0.0):                      # heel, then the toe 50-80 ms later, with a little grit
    S = SURF[surface]; x = np.zeros(int(0.42 * SR)); A.add(x, fades(_body(r, 0.24, S["m"], S["lo"]), 0.004, 0.06), 0, 1 + 0.5 * heavy); t = tt(r.uniform(0.07, 0.12)); toe = bp(r.standard_normal(len(t)), *S["toe"]) * np.sin(np.pi * np.minimum(1, t / t[-1])).clip(0) ** 1.4; A.add(x, norm(toe) * S["g"] * r.uniform(0.7, 1.2), r.uniform(0.045, 0.08)); return x
def _cloth(r, d=None): d = d or r.uniform(0.18, 0.34); t = tt(d); g = np.clip(0.6 + 0.5 * drift(len(t), int(r.integers(1 << 30)), 0.04), 0, 2); return bp(r.standard_normal(len(t)), 350, 2600) * g * np.sin(np.pi * (t / d) ** 0.7) ** 2
def _creak(r, d=None):                                                # a seat under a moving person: slow stick-slip in leather and springs
    d = d or r.uniform(0.28, 0.5); x = np.zeros(int(d * SR)); t = 0.0; f = r.uniform(210, 300)
    while t < d - 0.03: s = tt(0.03); A.add(x, np.sin(TAU * f * r.uniform(0.94, 1.06) * s) * np.exp(-s * 130), t, r.uniform(0.4, 1)); t += r.uniform(0.012, 0.03) * (1 + 0.8 * t / d)
    return lp(x, 1100) * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 0.8 + 0.25 * norm(_cloth(r, d))[:len(x)] * np.std(x)
def _air(r, d=None): d = d or r.uniform(0.28, 0.4); n = int(d * SR); return A.swept(r.standard_normal(n), 240, 900 * r.uniform(0.85, 1.2)) * A.bump(n, 0.55)
def _swell(r, d=None):                                                # a muted breath of low strings and air that opens into a cut
    d = d or 0.9; n = int((d + 0.35) * SR); u = np.arange(n) / SR; e = np.where(u < d, (u / d) ** 2.6, np.exp(-(u - d) * 11)); return (0.8 * lp(sum(saw(hz(m), n, r) for m in (38, 45, 50)), 620) / 3 + 0.5 * lp(r.standard_normal(n), 700)) * e
FOLEY = {
    "cloth": _cloth, "seat_creak": _creak, "air_soft": _air, "swell": _swell,
    "pat": lambda r, d=None: _body(r, 0.16, ((150, 0.8, 40), (240, 0.3, 50)), 900, 45) , "thud_soft": lambda r, d=None: _body(r, 0.5, ((58, 1, 11), (104, 0.6, 16), (171, 0.2, 24)), 380, 20),
    "body_fall": lambda r, d=None: _sum(0.8, (_body(r, 0.5, ((62, 1, 12), (118, 0.6, 18)), 420, 18), 0, 1), (_body(r, 0.3, ((88, 1, 20),), 420, 24), r.uniform(0.09, 0.15), 0.55), (norm(_cloth(r, 0.4)), 0.04, 0.3)),
    "scuff": lambda r, d=None: bp(r.standard_normal(int(0.22 * SR)), 260, 1900) * A.bump(int(0.22 * SR), 0.25), "hand_soft": lambda r, d=None: _body(r, 0.12, ((210, 0.6, 60),), 1200, 60),
    "tick_soft": lambda r, d=None: _body(r, 0.09, ((620, 0.7, 75), (1130, 0.25, 95)), 1400, 90, 0.4), "pop_soft": lambda r, d=None: (lambda t: np.sin(TAU * np.cumsum(260 + 260 * (1 - np.exp(-t * 45))) / SR) * np.exp(-t * 34) * (1 - np.exp(-t * 400)))(tt(0.16)),
    "door_soft": lambda r, d=None: _sum(0.6, (_body(r, 0.4, ((86, 1, 16), (152, 0.6, 22), (303, 0.2, 34)), 520, 22), 0.02, 1), (_body(r, 0.08, ((480, 0.6, 90),), 1500, 90), 0.0, 0.25)),
    "breath_in": lambda r, d=None: _air(r, 0.3), "impact_low": lambda r, d=None: _sum(1.3, (boom(r), 0, 1), (_body(r, 0.3, ((140, 0.7, 30),), 800, 30), 0, 0.5)),
    **{f"step_{s}": (lambda s: lambda r, d=None: step(s, r))(s) for s in SURF}, **{f"land_{s}": (lambda s: lambda r, d=None: step(s, r, 1.0) + 0.6 * np.pad(_body(r, 0.3, ((60, 1, 16),), 300, 20), (0, int(0.42 * SR) - int(round(0.3 * SR)))))(s) for s in SURF},
}
def _drag(r, d=None):                                                 # something heavy pulled over the pavement: grit that catches and lets go, wood humming under it
    d = d or 1.2; n = int(d * SR); q = r.standard_normal(n); g = np.clip(0.55 + 0.6 * drift(n, int(r.integers(1 << 30)), 0.11), 0.05, 1.4); return norm(bp(q, 110, 420)) * g + 0.42 * norm(bp(r.standard_normal(n), 500, 1700)) * g ** 2 + 0.25 * norm(lp(saw(74 + 9 * drift(n, 5, 0.3), n, r), 300)) * g
def _slosh(r, d=None):                                                # water in a bathtub: two slow waves and a few drops
    d = d or 0.9; n = int(d * SR); x = A.swept(r.standard_normal(n), 380, 1300 * r.uniform(0.9, 1.15)) * A.bump(n, 0.3) + 0.6 * A.swept(r.standard_normal(n), 900, 420) * A.bump(n, 0.68); x = norm(x)
    for z in range(3):
        t = tt(0.09); A.add(x, np.sin(TAU * np.cumsum(620 + 420 * t / 0.09 + 90 * z) / SR) * np.exp(-t * 46) * (1 - np.exp(-t * 500)), r.uniform(0.35, 0.8) * d, 0.5)
    return x
FOLEY.update(drag=_drag, slosh=_slosh)
# things of the Late Police video: clocks, kitchen, bathroom, beach, piano, station (all warm and short, like the rest)
def _ring(f, rate, top):                                              # a wind-up alarm clock: one small hammer between two bells. Every clock has its own pitch, speed and muffling
    def make(r, d=None):
        d = d or 0.6; x = np.zeros(int((d + 0.35) * SR)); t, z = 0.0, 0; u = tt(0.3)
        while t < d: q = f * (1 if z % 2 else 1.19); A.add(x, sum(a * np.sin(TAU * q * m * u) * np.exp(-u * c) for m, a, c in ((1, 1, 13), (2.01, 0.4, 20), (2.74, 0.3, 28))) * (1 - np.exp(-u * 900)), t, r.uniform(0.75, 1)); t += (1 / rate) * r.uniform(0.95, 1.05); z += 1
        return lp(x, top)
    return make
def _hum(r, d=None): d = d or 1.5; n = int(d * SR); t = np.arange(n) / SR; w = 1 + 0.1 * drift(n, int(r.integers(1 << 30)), 0.8); return (np.sin(TAU * 50 * t) + 0.6 * np.sin(TAU * 100.3 * t + 1) + 0.3 * np.sin(TAU * 151 * t) + 0.18 * norm(bp(r.standard_normal(n), 120, 420))) * w * np.clip(np.minimum(t / 0.2, (d - t) / 0.3), 0, 1)
def _fridge(r, d=None): s = np.zeros(int(0.7 * SR)); A.add(s, _body(r, 0.3, ((96, 1, 20), (180, 0.4, 28)), 480, 26), 0, 0.8); A.add(s, norm(A.swept(r.standard_normal(int(0.3 * SR)), 300, 1200) * A.bump(int(0.3 * SR), 0.3)), 0.03, 0.4); [A.add(s, np.sin(TAU * f * tt(0.16)) * np.exp(-tt(0.16) * 40) * (1 - np.exp(-tt(0.16) * 700)), 0.2 + 0.09 * i, 0.22) for i, f in enumerate((1310, 1090))]; return s
def _gurgle(r, d=None):                                               # an empty stomach: slow bubbles in a big soft room
    d = d or 0.9; x = np.zeros(int((d + 0.3) * SR)); t = 0.0
    while t < d: q = r.uniform(0.09, 0.2); u = tt(q); f = r.uniform(85, 170); A.add(x, np.sin(TAU * np.cumsum(f * (1 + r.uniform(0.3, 1.1) * u / q) * (1 + 0.12 * np.sin(TAU * 23 * u))) / SR) * np.sin(np.pi * u / q) ** 1.3, t, r.uniform(0.45, 1) * (0.5 + np.sin(np.pi * min(1, t / d)))); t += q * r.uniform(0.45, 0.85)
    return x + 0.4 * lp(norm(x) * norm(lp(r.standard_normal(len(x)), 60)), 700)
def _sip(r, d=None): d = d or 0.5; n = int(d * SR); t = np.arange(n) / SR; g = np.clip(0.55 + 0.45 * np.sin(TAU * np.cumsum(19 + 9 * t / d + 3 * drift(n, int(r.integers(1 << 30)), 0.08)) / SR), 0, 1); return bp(r.standard_normal(n), 620, 1900) * g * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6
def _crunch(r, d=None):
    d = d or 0.26; x = np.zeros(int((d + 0.08) * SR)); t = 0.0
    while t < d: u = tt(0.022); A.add(x, bp(r.standard_normal(len(u)), 500, 2600) * np.exp(-u * r.uniform(150, 320)), t, r.uniform(0.2, 1) * (1 - 0.6 * t / d)); t += r.uniform(0.006, 0.03)
    return x
def _keys(ms, amp=(1, 0.45, 0.24, 0.12, 0.06)):                       # a piano far down the stairwell
    def make(r, d=None):
        d = d or 1.8; t = tt(d); x = np.zeros(len(t))
        for i, m in enumerate(ms): f = hz(m + r.normal(0, 0.05)); A.add(x, sum(a * np.sin(TAU * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.5 + 0.9 * k)) for k, a in enumerate(amp, 1)) * (1 - np.exp(-t * 260)), 0.012 * i * r.uniform(0.4, 1.3), 1 - 0.08 * i)
        return lp(x, 1900)
    return make
def _heart(r, d=None): s = np.zeros(int(0.6 * SR)); A.add(s, _body(r, 0.22, ((52, 1, 22), (84, 0.4, 30)), 180, 30, 0.3), 0, 1); A.add(s, _body(r, 0.2, ((60, 1, 26), (92, 0.3, 34)), 180, 34, 0.3), 0.2, 0.6); return s
def _tear(r, d=None): d = d or 0.55; n = int(d * SR); g = np.clip(0.5 + 0.8 * drift(n, int(r.integers(1 << 30)), 0.018), 0.05, 1.5) * np.clip(0.6 + 0.5 * drift(n, int(r.integers(1 << 30)), 0.12), 0.1, 1.2); return A.swept(r.standard_normal(n), 700, 1700) * g * np.clip(np.minimum(np.linspace(0, 1, n) / 0.08, np.linspace(1, 0, n) / 0.2), 0, 1)
def _roar(r, d=None): d = d or 1.6; n = int(d * SR); u = np.linspace(0, 1, n); return (norm(bp(r.standard_normal(n), 300, 900)) + 0.5 * norm(bp(r.standard_normal(n), 900, 1700)) + 0.7 * _babble(n, r)) * np.sin(np.pi * u ** 0.6) ** 1.2
def _hiss(r, d=None): d = d or 0.8; n = int(d * SR); u = np.linspace(0, 1, n); return A.swept(r.standard_normal(n), 1500, 500) * np.clip(u / 0.06, 0, 1) * (1 - u) ** 1.6 + 0.3 * norm(lp(r.standard_normal(n), 200)) * (1 - u) ** 2
def _chime(r, d=None): s = np.zeros(int(1.5 * SR)); u = tt(1.1); [A.add(s, (np.sin(TAU * f * u) + 0.25 * np.sin(TAU * 2 * f * u)) * np.exp(-u * 4.2) * (1 - np.exp(-u * 300)), 0.32 * i, 1) for i, f in enumerate((659.3, 523.3))]; return s
def _tone(r, d=None): d = d or 0.4; t = tt(d); return (np.sin(TAU * 440 * t) + np.sin(TAU * 480 * t)) * np.clip(np.minimum(t / 0.03, (d - t) / 0.05), 0, 1)
def _wave(r, d=None): d = d or 2.4; n = int(d * SR); u = np.linspace(0, 1, n); return A.swept(r.standard_normal(n), 320, 1100) * np.sin(np.pi * u ** 0.75) ** 1.6
FOLEY.update(ring_a=_ring(1050, 17, 2900), ring_b=_ring(1420, 22, 3300), ring_c=_ring(830, 13, 900), fridge_hum=_hum, fridge_open=_fridge, gurgle=_gurgle, sip=_sip, crunch=_crunch, piano_chord=_keys((41, 48, 53, 57)), piano_bump=_keys((36, 37, 42, 47)), heart=_heart, tear=_tear, crowd_roar=_roar, train_hiss=_hiss, chime=_chime, phone_tone=_tone, wave=_wave,
             knock_wood=lambda r, d=None: _body(r, 0.22, ((176, 1, 30), (305, 0.6, 38), (520, 0.3, 52)), 1100, 52), breath_out=lambda r, d=None: A.swept(r.standard_normal(int(0.36 * SR)), 760, 300) * A.bump(int(0.36 * SR), 0.3))
# ---------- the air of a place (optional, on its own stem) ----------
def _babble(n, r):                                                    # many people far away: vowels without words
    x = np.zeros(n)
    for z in range(7): f = r.uniform(105, 230); v = saw(f * (1 + 0.07 * drift(n, int(r.integers(1 << 30)), 0.35)), n, r); g = np.clip(drift(n, int(r.integers(1 << 30)), 0.17), 0, 1) * np.clip(0.4 + drift(n, int(r.integers(1 << 30)), 2.4), 0, 1); x += (bp(v, 280, 620) + 0.5 * bp(v, 850, 1500)) * g
    return lp(norm(x), 1500)
def _birds(n, r):
    x = np.zeros(n); t0 = r.uniform(0.4, 2)
    while t0 < n / SR - 0.6:
        f = r.uniform(2300, 3100)
        for z in range(int(r.integers(2, 5))): t = tt(0.075); A.add(x, np.sin(TAU * np.cumsum(f * (1 + 0.16 * np.sin(np.pi * t / 0.075 + z))) / SR) * np.sin(np.pi * t / 0.075) ** 2, t0 + z * r.uniform(0.1, 0.16), r.uniform(0.35, 0.8))
        t0 += r.uniform(2.2, 5)
    return x
_wind = lambda n, r, a=90, b=480: norm(lp(bp(r.standard_normal(n), a, b), b, 1)) * np.clip(1 + 0.28 * drift(n, int(r.integers(1 << 30)), 1.9), 0.4, 1.6)
ROOMS = {
    "home": lambda n, r: _wind(n, r, 80, 300), "night": lambda n, r: _wind(n, r, 70, 240), "class": lambda n, r: 0.8 * _wind(n, r, 100, 420) + 0.62 * _babble(n, r),
    "street": lambda n, r: _wind(n, r, 60, 380) + 0.22 * _birds(n, r), "garden": lambda n, r: 0.8 * _wind(n, r, 120, 620) + 0.3 * _birds(n, r) + 0.3 * _babble(n, r),
    "wind": lambda n, r: 1.1 * _wind(n, r, 110, 760), "cinema": lambda n, r: 0.55 * _wind(n, r, 50, 200) + 0.4 * lp(_babble(n, r), 620), "stadium": lambda n, r: 0.5 * _wind(n, r, 200, 800) + 0.8 * _babble(n, r),
    "beach": lambda n, r: 0.35 * _wind(n, r, 120, 620) + 1.1 * norm(lp(bp(r.standard_normal(n), 180, 1300), 1300, 1)) * np.clip(0.42 + 0.6 * drift(n, int(r.integers(1 << 30)), 2.1), 0.06, 1.1),
    "station": lambda n, r: 0.7 * _wind(n, r, 60, 340) + 0.55 * norm(lp(saw(49 * (1 + 0.004 * drift(n, 3, 0.8)), n, r), 210)) + 0.3 * _babble(n, r),
    "bus": lambda n, r: 0.7 * _wind(n, r, 60, 380) + 0.7 * norm(lp(saw(41 * (1 + 0.012 * drift(n, 3, 0.5)), n, r) + 0.6 * saw(82.5 * (1 + 0.01 * drift(n, 4, 0.4)), n, r), 260)) + 0.16 * _birds(n, r)}
def room(kind, d, i):
    n = int(d * SR); x = np.stack([ROOMS[kind](n, R("room", kind, i, c)) for c in (0, 1)]); x = np.stack([lp(hp(q, 55), 3400, 1) for q in x]); return x / max(1e-9, A.short_rms(A.weigh(x.mean(0))))
def _sum(d, *p):
    x = np.zeros(int(d * SR))
    for y, t, g in p: A.add(x, y, t, g)
    return x
SWAP = {"impact_thud": "thud_soft", "click_soft": "tick_soft", "whoosh_fast": "air_soft", "whoosh_soft": "air_soft", "footsteps": None, "cloth_rustle": "cloth"}   # old names that have a warmer sound now
def shelf(x, f=5200, g=-8.0): low = lp(x, f, 1); return low + db(g) * (x - low)
def cue(kind, i, dur=None, raw=False):
    """one take of an effect: warm, with its own pitch, length and level; i = running number, so no two are the same. All of them stand in the same small room"""
    r = R("cue", kind, i); known = kind in FOLEY; name = SWAP.get(kind) or kind
    if raw and not known: x = A.render(kind, dur); return np.stack([x, x])
    x = FOLEY[name](r, dur) if name in FOLEY else A.render(kind, dur)
    p = 2 ** (r.uniform(-0.6, 0.6) / 12) if name in FOLEY else 2 ** (r.uniform(-0.35, 0.35) / 12); x = resample(x, int(len(x) / p)); x = shelf(x) if name in FOLEY else lp(shelf(x, 3600, -9), 8200)
    x = fades(x, 0.007 if name in FOLEY else 0.009, min(0.05, len(x) / SR / 4)); x = norm_w(x) * db(r.uniform(-1.5, 1.5)); y = verb(x, 0.5, 0.12, 2600, 5); return y[:, :int(len(x) + 0.5 * SR)]
def norm_w(x): return x / max(1e-9, A.short_rms(A.weigh(x)))

# ---------- levels ----------
FR = 100                                                              # control rate of all gain curves (per second)
def speech_mask(v, ref):                                              # 100 per second: is somebody speaking? holes under `hold` count as speech
    w = bp(v, 150, 5000) if len(v) else v; n = SR // FR; f = np.sqrt(np.mean(w[:len(w) // n * n].reshape(-1, n) ** 2, 1)); on = gaussian_filter1d(f, 1.5) > ref * db(-27); return on
def close(on, gap):
    on = on.copy(); idx = np.flatnonzero(on)
    for a, b in zip(idx[:-1], idx[1:]):
        if b - a > 1 and (b - a) / FR < gap: on[a:b] = True
    return on
def ride(on, talk, pause):                                           # side-chain: down before the word, back up slowly
    on = close(on, LEVEL["hold"]); k = int(LEVEL["attack"] * FR); early = on.copy()
    for i in range(1, k + 1): early[:-i] |= on[i:]
    tgt = np.where(early, talk, pause).astype(float); out = np.empty_like(tgt); y = tgt[0]; a, r = 1 - np.exp(-1 / (FR * 0.045)), 1 - np.exp(-1 / (FR * LEVEL["release"] / 2.3))
    for i, x in enumerate(tgt): y += (x - y) * (a if x < y else r); out[i] = y
    return gaussian_filter1d(out, 3)
def curve(g, n): return np.interp(np.arange(n) / SR * FR, np.arange(len(g)), g)

def load2(path, a=0.0, d=None, kind=np.float64):
    x = np.frombuffer(A.ff("-v", "error", *(["-ss", str(a)] if a else []), *(["-t", str(d)] if d else []), "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-").stdout, np.float32); return x.reshape(-1, 2).T.astype(kind)
def save2(path, x):
    Path(path).parent.mkdir(parents=True, exist_ok=True); n = x.shape[1]; out = np.empty((n, 2), np.int16); a, b = np.random.default_rng(0), np.random.default_rng(0); b.bit_generator.advance(n)   # the same dither as one big draw
    for i in range(0, n, SR * 10): y = x[:, i:i + SR * 10]; out[i:i + SR * 10] = np.clip(np.round(y * 32767.0 + a.random(y.shape[1]) - b.random(y.shape[1])), -32768, 32767).astype(np.int16).T
    wavfile.write(str(path), SR, out)
def limit2(x, ceil):
    from scipy.ndimage import minimum_filter1d
    n = int(0.005 * SR) | 1; g = np.minimum(1, ceil / np.maximum(1e-9, np.abs(x).max(0))); g = minimum_filter1d(g, 2 * n + 1); w = np.hanning(n + 2)[1:-1]; return x * fftconvolve(np.pad(g, n, mode="edge"), w / w.sum(), "same")[n:-n]
def master2(path, x, lufs, ceil):
    x = x / max(1.0, np.abs(x).max()); save2(path, x); g = lufs - A.meter(path)[0]
    for _ in range(4):
        save2(path, limit2(x * db(g), db(ceil - 0.4))); i, pk = A.meter(path)
        if abs(i - lufs) < 0.15: break
        g += lufs - i
    return i, pk

# ---------- commands ----------
def build(v, plan):
    total = float(plan.get("total") or len(v) / SR); n = int(round(total * SR)); v = np.pad(v, (0, max(0, n - len(v))))[:n]; has = np.abs(v).max() > 1e-6; ref = A.voice_level(v) if has else 0.1; on = speech_mask(v, ref) if has else np.zeros(int(total * FR), bool); low, fx = None, np.zeros((2, n), np.float32); B, m = plan.get("bed", True), plan.get("music")
    if m:
        if not (m.get("credit") and m.get("licence")): sys.exit(f"music {m.get('file')}: needs 'credit' and 'licence' (who made it, under which licence)")
        x = load2(m["file"], m.get("from", 0), total); reps = [x] if x.shape[1] >= n else [x] * (n // x.shape[1] + 1); x = np.concatenate(reps, 1)[:, :n]; low = level(np.stack([hp(c, 40) for c in x]).astype(np.float32)) * np.float32(db(m.get("gain_db", 0)))
    elif B: o = B if isinstance(B, dict) else {}; low = bed(total, o.get("seed", 0)); low *= db(o.get("gain_db", 0))
    low = np.zeros((2, n), np.float32) if low is None else np.pad(low, ((0, 0), (0, max(0, n - low.shape[1]))))[:, :n]; t = np.arange(n) / SR; low *= np.clip(t / 0.25, 0, 1).astype(np.float32); low *= np.clip((total - t) / 1.2, 0, 1).astype(np.float32)
    for s in plan.get("shades", []):
        u = np.clip(np.minimum((t - s["t0"]) / 1.2 + 0.5, (s["t1"] - t) / 1.2 + 0.5), 0, 1); u = u * u * (3 - 2 * u); w = u * s.get("warm", 0); f = db(float(np.clip(s.get("db", 0), -3, 2)) * u)
        for c in low: y = lp(c, 420, 1); y *= w * 1.15; y += c * (1 - w); y *= f; c[:] = y; del y
    talk, count = close(on, 0.12), {}
    for c in sorted(plan.get("cues", []), key=lambda c: c["time_sec"]):
        k = c["sfx_type"]; count[k] = count.get(k, 0) + 1; x = cue(k, count[k], c.get("dur"), c.get("raw", False)); at = c["time_sec"] - (c.get("dur", 0.9) if k == "swell" else 0.006); q = talk[int(max(0, at) * FR):int((at + 0.15) * FR) + 1]; g = c.get("gain_db", LEVEL["cue"]) + (LEVEL["cue_talk"] if len(q) and q.mean() > 0.5 and k != "swell" else 0); put(fx, x * pan(np.ones(1), c.get("pan", 0.0)), at, db(g))
    gm = ride(on, LEVEL["bed_talk"], LEVEL["bed_pause"]); hole = np.zeros(len(gm))
    for d in plan.get("drops", []): hole[max(0, int(d["t"] * FR)):int((d["t"] + d["d"]) * FR)] = 1
    w = np.hanning(9)[1:-1]; hs = np.convolve(np.pad(hole, 6, mode="edge"), w / w.sum(), "same")[6:-6]; low *= (db(curve(gm, n)) * (1 - curve(hs, n)) * ref).astype(np.float32); fx *= np.float32(ref); v = v.astype(np.float32); st = dict(voice=np.stack([v, v]), bed=low, fx=fx)
    if plan.get("rooms"):
        am = np.zeros((2, n), np.float32)
        for i, q in enumerate(plan["rooms"]):
            a, z = max(0.0, q["t0"] - 0.2), min(total, q["t1"] + 0.3); x = room(q["kind"], z - a, i); u = np.arange(x.shape[1]) / SR; e = np.sin(np.pi / 2 * np.clip(np.minimum((u + (0.5 if a == 0 else 0)) / 0.5, (z - a - u) / 0.5), 0, 1)); put(am, x * e, a, db(q.get("gain_db", 0)))
        am *= (db(curve(ride(on, LEVEL["room_talk"], LEVEL["room_pause"]), n)) * (1 - curve(hs, n)) * ref).astype(np.float32); st["room"] = am
    return st, ref, on
def mix(a):
    plan = json.loads(Path(a.plan).read_text("utf8")); v = A.load(a.voice) if a.voice else np.zeros(int(plan["total"] * SR)); st, ref, on = build(v, plan); x = np.zeros_like(st["voice"]); [np.add(x, y, out=x) for y in st.values()]; top = max(1.0, float(np.abs(x).max()))
    if a.stems:
        for q in list(st): y = st.pop(q); y *= np.float32(db(-3) / top); save2(Path(a.stems) / f"{q}.wav", y); del y
    i, pk = master2(a.out, x, a.lufs, a.ceil)
    m = plan.get("music"); print(f"{a.out}: {x.shape[1] / SR:.2f}s, one background{' (' + m['file'] + ')' if m else ''}, {len(plan.get('cues', []))} effects, {len(plan.get('drops', []))} silences, {i:.1f} LUFS, true peak {pk:.1f} dBTP" + (f"\n  credit: {m['credit']} ({m['licence']})" if m else ""))
def check(a):
    plan = json.loads(Path(a.plan).read_text("utf8")); S = {k: load2(Path(a.stems) / f"{k}.wav", kind=np.float32) for k in ("voice", "bed", "fx", *(["room"] if plan.get("rooms") else []))}; v = S["voice"].mean(0); has = np.abs(v).max() > 1e-5; ref = A.voice_level(v) if has else 0.1; n = SR // 20; F = lambda x: 20 * np.log10(np.sqrt(np.mean(x[:len(x) // n * n].reshape(-1, n) ** 2, 1)) / ref + 1e-9); W = lambda k: F(A.weigh(S[k].mean(0))); bad = []
    all_ = F(A.weigh(sum(S.values()).mean(0))); drops = plan.get("drops", []); T = np.arange(len(all_)) / 20 + 0.025; inn = np.zeros(len(T), bool)
    for d in drops: inn |= (T > d["t"] - 0.08) & (T < d["t"] + d["d"] + 0.15)
    q = run = 0
    for x, i in zip(all_, inn): run = run + 1 if x < -42 and not i else 0; q = max(q, run)
    if q * 0.05 >= 0.25: bad.append(f"dead silence of {q * 0.05:.2f} s")
    on = speech_mask(v, ref) if has else np.zeros(int(len(v) / SR * FR), bool); tk = close(on, 0.45); tk = tk[:len(T) * 5].reshape(-1, 5).mean(1) > 0.9 if len(tk) >= len(T) * 5 else np.zeros(len(T), bool); mean = lambda x: float(10 * np.log10(np.mean(10 ** (x / 10)))) if len(x) else float("nan")
    bed_, fx_ = W("bed"), W("fx"); ok = ~inn & (T > 0.5) & (T < T[-1] - 1); under, gaps = mean(bed_[tk & ok]), mean(bed_[~tk & ok]); clear = mean(F(bp(S["bed"].mean(0), 1000, 4000))[tk & ok]) - mean(F(bp(v, 1000, 4000))[tk & ok]) if has else float("nan")
    if has and not -30 < under < -20: bad.append(f"background under the words at {under:.1f} dB, wanted -20 .. -30")
    if has and clear > -22: bad.append(f"the background covers the consonants (1-4 kHz only {-clear:.1f} dB under the voice)")
    p10 = lambda k: [mean(bed_[i:i + 60][(k == tk)[i:i + 60] & ok[i:i + 60]]) for i in range(0, len(bed_) - 59, 20) if ((k == tk)[i:i + 60] & ok[i:i + 60]).sum() > 25]; even = max([max(z) - min(z) for z in (p10(True), p10(False)) if len(z) > 1] or [0.0])
    if even > 4: bad.append(f"the background is not one sound: its level moves {even:.1f} dB along the film")
    if mean(fx_[fx_ > -60]) > -12: bad.append("effects too loud")
    if "room" in S and mean(W("room")[ok]) > -29: bad.append(f"the air of the places is too loud ({mean(W('room')[ok]):.1f} dB, wanted -29 or less)")
    for d in drops:
        b = mean(all_[(T > d["t"] - 0.6) & (T < d["t"])]); h = all_[(T > d["t"] + 0.08) & (T < d["t"] + d["d"])]
        if len(h) and b - mean(h) < 8: bad.append(f"the silence at {d['t']:.2f} s is not one ({b - mean(h):.1f} dB)")
        if d["d"] > 0.7: bad.append(f"silence at {d['t']:.2f} s longer than 0.7 s")
    c = {}; [c.setdefault(k["sfx_type"], []).append(k["time_sec"]) for k in plan.get("cues", [])]
    for k, t in c.items():
        if len(t) > 1 and not any(z.get("raw") for z in plan["cues"] if z["sfx_type"] == k):
            x, y = cue(k, 1)[0], cue(k, 2)[0]; m = min(len(x), len(y)); r = abs(np.dot(x[:m], y[:m])) / (np.linalg.norm(x[:m]) * np.linalg.norm(y[:m]) + 1e-9)
            if r > 0.97: bad.append(f"{k}: two takes are the same recording")
    hi = lambda x: 100 * np.sum(hp(x, 6000) ** 2) / (np.sum(x ** 2) + 1e-12); sharp = hi(S["fx"].mean(0))
    if sharp > 4: bad.append(f"effects too sharp ({sharp:.1f} % above 6 kHz)")
    print(f"background {under:.1f} dB under words, {gaps:.1f} dB in pauses, moves {even:.1f} dB along the film; in the speech band {clear:.1f} dB; effects above 6 kHz {sharp:.2f} %; quietest 0.25 s outside planned silences {np.min(np.convolve(all_[~inn], np.ones(5) / 5, 'valid')):.1f} dB"); [print("x", b) for b in bad]; print(f"{len(bad)} findings"); sys.exit(1 if bad else 0)
def preview(a):
    out, t = [], 0.0; silence = lambda d: np.zeros((2, int(d * SR)))
    items = [("bed", lambda: bed(30.0))] if a.what == "bed" else [(k, lambda k=k: np.concatenate([np.pad(cue(k, i), ((0, 0), (0, int(0.12 * SR)))) for i in (1, 2, 3)], 1)) for k in FOLEY]
    for k, f in items: x = f(); print(f"  {t:6.2f}s  {k}"); out += [x, silence(0.35)]; t += x.shape[1] / SR + 0.35
    i, pk = master2(a.out, np.concatenate(out, 1) * 0.1, -20.0, -1.0); print(f"{a.out}: {t:.1f}s, {i:.1f} LUFS, true peak {pk:.1f} dBTP")
def facts(x):                                                         # attack (ms to the top of the first hit), centre of the tone (Hz), share above 6 kHz (%)
    x = x if x.ndim == 1 else x.mean(0); e = gaussian_filter1d(np.abs(x), 40); p = int(np.argmax(e > 0.7 * e.max())); s = int(np.argmax(e > 0.1 * e.max())); X = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); return (p - s) / SR * 1000, float((X * f).sum() / X.sum()), 100 * float(X[f > 6000].sum() / X.sum())
def audit(a):
    print(f"{'effect':18s} {'attack ms':>16s} {'tone centre Hz':>18s} {'above 6 kHz %':>18s}")
    for k in A.KIT:
        if k == "footsteps": print(f"{k:18s} replaced: one step_<surface> per real footfall"); continue
        b, c = facts(A.render(k)), facts(cue(k, 1)); print(f"{k:18s} {b[0]:7.1f} > {c[0]:6.1f} {b[1]:8.0f} > {c[1]:7.0f} {b[2]:8.2f} > {c[2]:7.2f}  {'(' + SWAP[k] + ')' if SWAP.get(k) else ''}")
if __name__ == "__main__":
    P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); S = P.add_subparsers(dest="cmd", required=True)
    p = S.add_parser("mix"); p.add_argument("--voice"); p.add_argument("--plan", required=True); p.add_argument("--out", required=True); p.add_argument("--stems"); p.add_argument("--lufs", type=float, default=LEVEL["lufs"]); p.add_argument("--ceil", type=float, default=LEVEL["ceil"]); p.set_defaults(fn=mix)
    p = S.add_parser("check"); p.add_argument("--stems", required=True); p.add_argument("--plan", required=True); p.set_defaults(fn=check)
    p = S.add_parser("preview"); p.add_argument("--out", required=True); p.add_argument("--what", default="bed", choices=["bed", "foley"]); p.set_defaults(fn=preview)
    p = S.add_parser("audit"); p.set_defaults(fn=audit)
    a = P.parse_args(); a.fn(a)
