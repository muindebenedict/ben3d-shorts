#!/usr/bin/env python3
"""Synthetic TEST voice with exact timings (for motion / lip-sync smoke tests, never for a published video).
eSpeak NG reports the time of every word and every phoneme itself, so lip-sync can be measured, not guessed.
usage: espeak_words.py lines.json out.wav words.json phonemes.json
  lines.json    { total, voice, rate, pitch, lines: [{ at, text }] }   at = second the first sound starts
  words.json    [{ word, start, end }]  same shape as tools/voice/align.py, read by K.wordsOf
  phonemes.json [{ p, start, end, word }]
needs: apt install espeak-ng (libespeak-ng.so.1)"""
import ctypes as C, json, sys, wave
import numpy as np

class U(C.Union): _fields_ = [("number", C.c_int), ("name", C.c_char_p), ("string", C.c_char * 8)]
class E(C.Structure): _fields_ = [("type", C.c_int), ("uid", C.c_uint), ("text_position", C.c_int), ("length", C.c_int), ("audio_position", C.c_int), ("sample", C.c_int), ("user_data", C.c_void_p), ("id", U)]

lines, wav, words_out, ph_out = sys.argv[1:5]; J = json.load(open(lines, encoding="utf8"))
L = C.cdll.LoadLibrary("libespeak-ng.so.1"); SR = L.espeak_Initialize(1, 0, None, 1)   # 1 = retrieval, option 1 = phoneme events
assert SR > 0, "eSpeak did not start"
buf, ev = [], []
@C.CFUNCTYPE(C.c_int, C.POINTER(C.c_short), C.c_int, C.POINTER(E))
def cb(pcm, n, e):
    if pcm and n > 0: buf.append(np.ctypeslib.as_array(pcm, (n,)).copy())
    i = 0
    while e[i].type != 0:
        x = e[i]; ev.append((x.type, x.audio_position / 1000, x.text_position, x.length, x.id.string.decode("utf8", "ignore") if x.type == 7 else "")); i += 1
    return 0
L.espeak_SetSynthCallback(cb); assert L.espeak_SetVoiceByName(J["voice"].encode()) == 0
L.espeak_SetParameter(1, J.get("rate", 160), 0); L.espeak_SetParameter(3, J.get("pitch", 50), 0)
mix = np.zeros(int(J["total"] * SR)); W, P = [], []
for ln in J["lines"]:
    buf.clear(); ev.clear(); t = ln["text"].encode()
    L.espeak_Synth(t, len(t) + 1, 0, 1, 0, 1, None, None); L.espeak_Synchronize()                                   # flag 1 = utf8
    a = np.concatenate(buf).astype(float); loud = np.flatnonzero(np.abs(a) > 250); lead = loud[0] / SR; stop = loud[-1] / SR
    off = ln["at"] - lead; i0 = int(round(off * SR)); mix[max(0, i0):i0 + len(a)] += a[max(0, -i0):len(mix) - i0]
    ph = [(p, s) for (ty, s, _, _, p) in ev if ty == 7]; ws = [(s, ln["text"][q - 1:q - 1 + n]) for (ty, s, q, n, _) in ev if ty == 1]
    PH = [(p, s, min(ph[i + 1][1] if i + 1 < len(ph) else stop, stop)) for i, (p, s) in enumerate(ph)]
    for k, (s, w) in enumerate(ws):
        nxt = ws[k + 1][0] if k + 1 < len(ws) else 1e9; mine = [(p, a0, b0) for (p, a0, b0) in PH if s - 0.001 <= a0 < nxt - 0.001 and p.strip(" _:|") and b0 > a0]
        a0, b0 = max(mine[0][1], lead), mine[-1][2]; tail = ln["text"][ln["text"].find(w) + len(w):][:1]
        W.append({"word": w + (tail if tail in "!?.," else ""), "start": round(off + a0, 3), "end": round(off + b0, 3)})
        P += [{"p": p, "start": round(off + max(x, lead), 3), "end": round(off + y, 3), "word": w} for (p, x, y) in mine]
mix *= 0.7 * 32767 / max(1, np.abs(mix).max()); o = wave.open(wav, "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(mix.astype(np.int16).tobytes()); o.close()
json.dump(W, open(words_out, "w"), indent=1); json.dump(P, open(ph_out, "w"), indent=0)
print("WORDS", json.dumps(W)); print("PHON", json.dumps([[q["p"], q["start"], q["end"], q["word"]] for q in P]))
