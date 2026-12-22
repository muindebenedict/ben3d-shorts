#!/usr/bin/env python3
"""Procedural cartoon SFX + voice mix for the Hybrid25D episodes (numpy / scipy + ffmpeg, no samples, deterministic).

  py tools/audio_mix.py preview --out out/act1/audio/sfx_preview.wav        (--all: every kit sound, to a new file)
  py tools/audio_mix.py mix --voice audio/01_act1.mp3 --cues 02-videos/friction-ep1/act1_sfx.json --out out/act1/audio/act1_mix.wav
  py tools/audio_mix.py mux --video out/act1/final/act1_silent.mp4 --audio out/act1/audio/act1_mix.wav --out out/act1/final/act1_final.mp4
  out/ layout (act1/ act2/ act3/ shared/, each act: final/ audio/ stills/ checks/): see out/README_INDEX.txt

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
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt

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

# ---------- Act 3 kit (science fair): claps, wood + metal, paper, liquid, small cartoon accents ----------
def _decay_sines(d, parts):                                           # [(freq, amp, decay /s)]: bells, pings, knocks
    t = tt(d); return sum(a * np.sin(TAU * f * t) * np.exp(-t * k) for f, a, k in parts)

def _clap(seed, g=1.0):
    q = 0.035; t = tt(q); return g * fades(bp(noise(q, seed), 900, 4200) * np.exp(-t * 170), 0.0005, 0.01)

def clap_single(d=0.3):
    out = silence(d); add(out, _clap(121, 1.0), 0); t = tt(d); add(out, lp(noise(d, 122), 1800) * np.exp(-t * 14) * 0.06, 0)
    return fades(out, 0.0005, 0.06)

def _room(x, rt=1.0, wet=0.35, seed=9):                              # small gym reverb: exponentially decaying noise tail
    n = int(rt * SR); ir = lp(noise(rt, seed) * np.exp(-np.linspace(0, 6.9, n)), 3500); ir /= np.sqrt(np.sum(ir ** 2))
    y = fftconvolve(x, ir)[:len(x)]; return (1 - wet) * x + wet * y * np.sqrt(np.mean(x ** 2) / max(1e-12, np.mean(y ** 2)))
def _clap2(seed, g, lo=700, hi=2600):
    q = 0.03; t = tt(q); f = lo * (hi / lo) ** np.random.default_rng(seed).random()
    return g * fades(bp(noise(q, seed), f * 0.6, min(9000, f * 1.8)) * np.exp(-t * 160), 0.0005, 0.008)

def applause_small(d=0.8):                                            # ~120 claps a second, swelling then thinning, in the gym
    out = silence(d); r = np.random.default_rng(5); n = len(out)
    for i, t0 in enumerate(np.sort(r.random(int(120 * d))) * (d - 0.04)): add(out, _clap2(1000 + i, 0.3 + 0.7 * r.random()), t0)
    return _room(fades(out * (0.3 + 0.7 * bump(n, 0.25)), 0.02, 0.3), 1.0, 0.4)

def clap_chant(d=1.9):                                                # half the gym clapping on the beat, twice a second
    out = silence(d); r = np.random.default_rng(181); t0, k = 0.05, 0
    while t0 < d - 0.1:
        for j in range(14): add(out, _clap(181 + k * 20 + j, 0.5 + 0.5 * r.random()), t0 + 0.025 * r.standard_normal() ** 2)
        t0 += 0.5; k += 1
    return _room(fades(out + 0.25 * applause_small(d), 0.005, 0.15), 1.0, 0.3)

def wood_creak(d=1.2):                                                # stick-slip: a slowing train of tiny knocks through a wood body
    out = silence(d); r = np.random.default_rng(151); t0 = 0.0
    while t0 < d - 0.02:
        f = 28 + 34 * t0 / d; k = tt(0.02); add(out, np.sin(TAU * 520 * k) * np.exp(-k * 110) + 0.4 * np.sin(TAU * 1180 * k) * np.exp(-k * 160), t0, 0.6 + 0.4 * r.random()); t0 += (1 + 0.25 * (r.random() - 0.5)) / f
    return fades(bp(out, 250, 2200) * bump(len(out), 0.45), 0.03, 0.12)

def metal_groan(d=2.4):
    n = len(tt(d)); t = tt(d); f = glide(74, 56, n, 0.8)
    body = tone(f) + 0.7 * tone(f * 1.035) + 0.35 * tone(f * 2.01) + 0.15 * tone(f * 3.02)        # two close partials beat: a strained frame
    grit = bp(noise(d, 161), 180, 640) * (0.5 + 0.5 * np.sin(TAU * 11 * t) ** 2) * 0.5
    return fades(lp(np.tanh(1.2 * (body + grit)), 1400) * bump(n, 0.4), 0.15, 0.4)

def wood_crack(d=0.55):
    out = silence(d)
    for t0, g in ((0.0, 1.0), (0.011, 0.7), (0.034, 0.45)):
        q = 0.05; k = tt(q); add(out, fades(hp(noise(q, 171 + int(t0 * 1000)), 1300) * np.exp(-k * 75), 0.0003, 0.01), t0, g)
    add(out, impact_thud(0.3) * 0.55, 0.004)
    return fades(lp(out, 7000), 0.0003, 0.1)

def tap_metal(d=0.32):
    return fades(warm(_decay_sines(d, ((1820, 1, 26), (2960, .55, 36), (4130, .25, 52))) + 0.3 * hp(noise(d, 181), 2500) * np.exp(-tt(d) * 220), 3200), 0.0005, 0.05)

def click_soft(d=0.08):
    t = tt(d); return fades(bp(noise(d, 191), 1500, 4200) * np.exp(-t * 320) + 0.5 * np.sin(TAU * 920 * t) * np.exp(-t * 180), 0.0003, 0.02)

def ding(d=0.95):
    return fades(warm(_decay_sines(d, ((1046.5, 1, 4.5), (2093, .4, 6.5), (2888, .22, 9), (5651, .06, 15))), 3000), 0.002, 0.15)

def hum_low(d=1.6):                                                   # the glider's magnets: a soft mains-like hum
    t = tt(d); n = len(t); x = (np.sin(TAU * 110 * t) + 0.45 * np.sin(TAU * 220 * t) + 0.18 * np.sin(TAU * 330 * t)) * (1 + 0.12 * np.sin(TAU * 6 * t))
    return fades(x * bump(n, 0.5) ** 0.5, 0.2, 0.3)

def foam_burst(d=1.2):
    n = len(tt(d)); surge = lp(swept(noise(d, 201), 220, 1400, 1.1, 0.7), 2400) * bump(n, 0.14) ** 0.8
    return fades(surge + 0.7 * foam_bubble(d), 0.005, 0.3)

def cloth_rustle(d=0.4):
    t = tt(d); n = len(t); flick = 0.5 + 0.5 * np.abs(np.sin(TAU * 13 * t + 2 * np.sin(TAU * 3 * t)))
    return fades(bp(noise(d, 211), 1100, 5200) * flick * bump(n, 0.4), 0.02, 0.08)

def paper_flip(d=0.36):
    n = len(tt(d)); out = swept(noise(d, 221), 700, 3200, 1.3, 0.8) * bump(n, 0.55) * 0.8
    q = 0.05; k = tt(q); add(out, fades(bp(noise(q, 222), 280, 950) * np.exp(-k * 60), 0.001, 0.02), d - 0.07, 0.9)   # the page lands
    return fades(out, 0.01, 0.04)

def paper_rustle(d=0.6):
    out = cloth_rustle(d) * 0.7; r = np.random.default_rng(231)
    for i, t0 in enumerate(np.sort(r.random(14)) * (d - 0.03)):
        q = 0.012; k = tt(q); add(out, hp(noise(q, 232 + i), 2500) * np.exp(-k * 400), t0, 0.5 + 0.5 * r.random())   # crinkles
    return fades(out, 0.01, 0.06)

def book_thump(d=0.3):
    return fades(lp(impact_thud(d), 900) + 0.35 * bp(noise(d, 241), 400, 1600) * np.exp(-tt(d) * 70), 0.001, 0.06)

def footsteps(d=3.5):                                                 # soft heel-toe steps, two a second
    out = silence(d); r = np.random.default_rng(251); t0 = 0.05; i = 0
    while t0 < d - 0.15:
        add(out, lp(impact_thud(0.12), 500) * 0.6 + 0.0, t0, 0.8 + 0.2 * r.random()); q = 0.03; k = tt(q)
        add(out, bp(noise(q, 252 + i), 1200, 3600) * np.exp(-k * 140) * 0.35, t0 + 0.07); t0 += 0.47 + 0.04 * r.random(); i += 1
    return fades(out, 0.003, 0.08)

def plastic_knock(d=0.25):
    return fades(_decay_sines(d, ((430, 1, 38), (990, .55, 55), (1710, .2, 80))) + 0.25 * bp(noise(d, 271), 800, 3000) * np.exp(-tt(d) * 260), 0.0005, 0.04)

def slosh(d=1.4):
    t = tt(d); n = len(t); swells = np.clip(np.sin(np.pi * t * 2.1), 0, 1) ** 1.5
    return fades(lp(bp(noise(d, 281), 160, 1000), 900) * swells * bump(n, 0.3) ** 0.4 + 0.3 * foam_bubble(d), 0.03, 0.25)

def wave_swash(d=5.5):                                                # the slow pink wave: one long surge with a fizzing foam edge
    t = tt(d); n = len(t); surge = lp(swept(noise(d, 291), 260, 900, 1.0, 1.0), 1300) * (0.75 + 0.25 * np.sin(TAU * 0.8 * t))
    fizz = hp(noise(d, 292), 3800) * (0.5 + 0.5 * np.random.default_rng(293).random(n) ** 8) * 0.12
    return fades((surge + fizz) * bump(n, 0.35) ** 0.6, 0.4, 0.8)

def sneaker_squeal(d=0.6):
    n = int(round(d * SR)); return fades(_chirp(d, 1550, 2250, 36, 301, 0.8) * bump(n, 0.2) ** 0.7, 0.004, 0.08)

def caster_roll(d=1.4):                                               # cart wheels: rumble + wheel ticks speeding up
    t = tt(d); n = len(t); out = lp(bp(noise(d, 311), 55, 320), 400) * (0.4 + 0.6 * t / d); t0, i = 0.02, 0
    while t0 < d - 0.03:
        q = 0.015; k = tt(q); add(out, np.sin(TAU * 1300 * k) * np.exp(-k * 300) * 0.25, t0); t0 += 1 / (7 + 11 * t0 / d); i += 1
    return fades(out, 0.05, 0.2)

def boing_small(d=0.5):
    t = tt(d); n = len(t); f = glide(230, 430, n, 0.5) * (1 + 0.09 * np.sin(TAU * 17 * t) * np.exp(-t * 4))
    return fades(warm(tone(f) + 0.2 * tone(2 * f), 2600) * np.exp(-t * 6), 0.002, 0.08)

ACT3_KIT = (clap_single, applause_small, clap_chant, wood_creak, metal_groan, wood_crack, tap_metal, click_soft, ding, hum_low, foam_burst,
            cloth_rustle, paper_flip, paper_rustle, book_thump, footsteps, plastic_knock, slosh, wave_swash, sneaker_squeal, caster_roll, boing_small)

# ---- Acts 4-6: foley only (rubber, tape, metal, foam, paper); no vocal sounds are ever synthesised ----
def tape_rip(d=0.5):                                                  # duct tape off the roll: a fast train of sticky ticks, then the pat
    out = silence(d); r = np.random.default_rng(401); t0 = 0.0; e = d * 0.62
    while t0 < e: q = 0.01; k = tt(q); add(out, bp(noise(q, 402 + int(t0 * 4000)), 900, 3400) * np.exp(-k * 330), t0, 0.5 + 0.5 * r.random()); t0 += 0.0052 + 0.002 * r.random()
    add(out, swept(noise(e, 403), 700, 1900, 1.2) * bump(len(tt(e)), 0.6) * 0.25, 0); add(out, book_thump(min(0.25, d - e)), e, 0.9); return fades(out, 0.004, 0.05)

def rubber_screech(d=0.9):                                            # a loaded rubber wheel dragged sideways: low stick-slip, no whistle
    n = int(round(d * SR)); t = tt(d); x = np.linspace(0, 1, n); f = (420 + 130 * np.sin(np.pi * x)) * (1 + 0.03 * np.sin(TAU * 23 * t) + 0.015 * np.sin(TAU * 7 * t))
    y = tone(f) + 0.45 * tone(2 * f) + 0.2 * tone(3 * f) + 0.35 * bp(noise(d, 411), 500, 2200); return fades(warm(y * (0.72 + 0.28 * np.sin(TAU * 31 * t)), 2100) * bump(n, 0.3) ** 0.6, 0.02, 0.15)

def metal_rattle(d=0.8):                                              # loose sheet metal shaking, dying away
    out = silence(d); r = np.random.default_rng(421); t0, i = 0.0, 0
    while t0 < d - 0.06:
        q = 0.09; f = 380 * (1 + 0.5 * r.random()); add(out, fades(_decay_sines(q, ((f, 1, 45), (f * 2.3, .5, 60), (f * 3.7, .25, 90))), 0.0008, 0.02), t0, (1 - t0 / d) ** 0.7 * (0.55 + 0.45 * r.random())); t0 += 0.045 + 0.02 * r.random() + 0.03 * t0 / d; i += 1
    return fades(lp(out, 3000), 0.002, 0.08)

def mega_squeak(d=2.4):                                               # the gym-filling squeak: a big rubber chirp that bends up, holds and lets go, in the room
    n = int(round(d * SR)); t = tt(d); x = np.linspace(0, 1, n); f = np.interp(x, [0, 0.07, 0.5, 0.86, 1], [760, 1180, 1290, 1120, 700]) * (1 + 0.013 * np.sin(TAU * 27 * t))
    y = tone(f) + 0.3 * tone(2 * f) + 0.5 * tone(0.5 * f) + 0.2 * bp(noise(d, 431), 600, 2200); env = np.interp(x, [0, 0.03, 0.15, 0.8, 1], [0, 1, 0.8, 0.62, 0])
    return fades(_room(warm(y * (0.82 + 0.18 * np.sin(TAU * 54 * t)), 2000) * env, 1.2, 0.3), 0.01, 0.2)

def foam_pour(d=2.4):                                                 # a thick heavy pour with blobs landing
    n = len(tt(d)); out = lp(swept(noise(d, 441), 180, 760, 1.0), 1200) * np.interp(np.linspace(0, 1, n), [0, 0.06, 0.7, 1], [0, 1, 0.75, 0]) + 0.5 * foam_bubble(d); r = np.random.default_rng(442)
    for t0 in np.sort(r.random(int(5 * d))) * (d - 0.2): add(out, lp(impact_thud(0.16), 420), t0, 0.35 + 0.35 * r.random())
    return fades(out, 0.02, 0.35)

def drip(d=0.22):                                                     # one drop: a short rising blip
    n = len(tt(d)); t = tt(d); return fades(tone(glide(420, 980, n, 0.45)) * np.exp(-t * 26), 0.002, 0.04)

def pen_click(d=0.16):
    out = silence(d); add(out, click_soft(0.06), 0); add(out, click_soft(0.06), 0.07, 0.7); return fades(out, 0.0005, 0.02)

def toaster_pop(d=0.7):                                               # spring, then the small bell
    out = silence(d); add(out, metal_rattle(0.18), 0, 0.5); add(out, plastic_knock(0.2), 0.05); add(out, ding(d - 0.1), 0.1, 0.55); return fades(out, 0.001, 0.1)

def insect_buzz(d=1.6):                                               # a tiny wing hum that circles nearer and farther: soft, low-passed
    t = tt(d); n = len(t); f = 330 * (1 + 0.05 * np.sin(TAU * 1.7 * t) + 0.02 * np.sin(TAU * 5.1 * t)); y = tone(f) + 0.5 * tone(2 * f) + 0.3 * tone(3 * f)
    return fades(lp(y, 1500) * (0.55 + 0.45 * np.sin(TAU * 0.9 * t + 0.6)) * (0.9 + 0.1 * np.sin(TAU * 40 * t)), 0.12, 0.05)

def plank_fall(d=0.7):                                                # a stiff body tipping flat onto linoleum: board slap plus floor thump
    out = silence(d); add(out, impact_thud(0.38), 0, 1.0); add(out, lp(wood_crack(0.3), 1500), 0, 0.5); return fades(_room(out, 0.8, 0.25), 0.001, 0.12)

ACT4_KIT = (tape_rip, rubber_screech, metal_rattle, mega_squeak, foam_pour, drip, pen_click, toaster_pop, insect_buzz, plank_fall)

KIT_V1 = (dial_beep, dial_lock, vhs_rewind, whoosh_fast, whoosh_soft, slide_sweep, backpack_screech, sneaker_chirp, impact_thud, book_crash, foam_bubble)  # Acts 1-2 (approved preview)
KIT = {f.__name__: f for f in KIT_V1 + ACT3_KIT + ACT4_KIT}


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
    for k in (KIT if a.all else [f.__name__ for f in KIT_V1]):   # the approved preview stays the 11 Act 1-2 sounds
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
    p = S.add_parser("preview"); p.add_argument("--out", default="out/act1/audio/sfx_preview.wav"); p.add_argument("--all", action="store_true", help="every kit sound, Act 3 ones too"); p.set_defaults(fn=preview)
    p = S.add_parser("mix"); p.add_argument("--voice", required=True); p.add_argument("--cues", required=True); p.add_argument("--out", required=True); p.add_argument("--lufs", type=float, default=TARGET_LUFS); p.add_argument("--ceil", type=float, default=CEILING_DB, help="limiter ceiling, dBTP"); p.add_argument("--replace", action="append"); p.set_defaults(fn=mix)
    p = S.add_parser("mux"); p.add_argument("--video", required=True); p.add_argument("--audio", required=True); p.add_argument("--out", required=True); p.set_defaults(fn=mux)
    a = P.parse_args(); a.fn(a)
