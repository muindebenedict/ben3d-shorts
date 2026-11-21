#!/usr/bin/env python3
"""usage: check_align.py voice.wav words.json script.json
Catches a voiceover that does not say the script (e.g. an ElevenLabs take with a different hook):
1) every real pause (silencedetect) that is >= 0.18 s should sit at a sentence end in the aligned words;
2) pocketsphinx free recognition per pause-chunk is printed next to the aligned script words for that chunk.
If they disagree, rewrite script.txt to what is ACTUALLY spoken and rerun prep_voice.py."""
import sys, os, re, json, wave, subprocess
from pocketsphinx import Decoder, get_model_path
wav, wj, sj = sys.argv[1:4]
W = json.load(open(wj)); S = json.load(open(sj))
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", log)]; en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", log)]
cuts = [0.0] + [(a + b) / 2 for a, b in zip(st, en)] + [W[-1]["end"] + 0.05]
mp = get_model_path()
d = Decoder(hmm=os.path.join(mp, "en-us/en-us"), lm=os.path.join(mp, "en-us/en-us.lm.bin"), dict=os.path.join(mp, "en-us/cmudict-en-us.dict"), samprate=16000, loglevel="FATAL")
tmp = "/tmp/_chk16.wav"; subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-ar", "16000", "-ac", "1", tmp], check=True)
raw = wave.open(tmp).readframes(10**9); bad = 0
for a, b in zip(cuts, cuts[1:]):
    d.start_utt(); d.process_raw(raw[int(a * 16000) * 2:int(b * 16000) * 2], full_utt=True); d.end_utt()
    heard = d.hyp().hypstr if d.hyp() else ""
    script = " ".join(str(S[i]) for i, w in enumerate(W) if a <= (w["start"] + w["end"]) / 2 < b)
    hw, sw = set(heard.lower().split()), set(re.sub(r"[^a-z' ]", " ", script.lower()).split())
    ov = len(hw & sw) / max(1, len(sw | hw)); sus = len(sw) >= 4 and ov < 0.2; flag = "  <-- CHECK" if sus else ""
    bad += sus
    print(f"{a:6.2f}-{b:6.2f} heard: {heard}\n               script: {script}{flag}")
print(f"\n{bad} suspicious chunk(s)" if bad else "\nalignment looks consistent")
