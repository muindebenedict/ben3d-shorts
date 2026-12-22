"""Test voice (test branch only): every line of lines.json with Piper, placed at its time; word times from pocketsphinx.   piper_words.py lines.json outdir"""
import sys, json, wave, subprocess, os, re
from pathlib import Path
import numpy as np
from pocketsphinx import Decoder, get_model_path
L = json.load(open(sys.argv[1])); out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); mp = get_model_path()
def align(w16, text, t0):
    d = Decoder(hmm=f"{mp}/en-us/en-us", lm=f"{mp}/en-us/en-us.lm.bin", dict=f"{mp}/en-us/cmudict-en-us.dict", samprate=16000, loglevel="FATAL"); disp = text.split(); toks = [re.sub(r"[^a-z']", "", x.lower()) for x in disp]
    d.set_align_text(" ".join(toks)); d.start_utt(); d.process_raw(w16.tobytes(), full_utt=True); d.end_utt(); s = [x for x in d.seg() if not x.word.startswith(("<", "["))]; assert len(s) == len(disp), ([x.word for x in s], disp)
    return [{"word": w, "start": round(t0 + x.start_frame / 100, 3), "end": round(t0 + (x.end_frame + 1) / 100, 3)} for w, x in zip(disp, s)]
for v in L["voices"]:
    try:
        subprocess.run([sys.executable, "-m", "piper.download_voices", v], check=True); SR = json.load(open(f"{v}.onnx.json"))["audio"]["sample_rate"]; buf = np.zeros(int(L["total"] * SR)); words = []
        for i, l in enumerate(L["lines"]):
            subprocess.run([sys.executable, "-m", "piper", "-m", v, "-f", f"l{i}.wav", "--length-scale", "1.05", "--", l["text"]], check=True); w = wave.open(f"l{i}.wav"); x = np.frombuffer(w.readframes(10**9), np.int16).astype(float) / 32768
            on = np.flatnonzero(np.abs(x) > 0.02); x = x[max(0, on[0] - int(.02 * SR)):on[-1] + int(.12 * SR)]; k = int(l["at"] * SR); buf[k:k + len(x)] += x[: len(buf) - k]
            wavtmp = wave.open("t.wav", "wb"); wavtmp.setparams((1, 2, SR, 0, "NONE", "")); wavtmp.writeframes((x * 32767).astype(np.int16).tobytes()); wavtmp.close(); r = subprocess.run(["ffmpeg", "-v", "error", "-i", "t.wav", "-ar", "16000", "-ac", "1", "-f", "s16le", "-"], capture_output=True, check=True).stdout; words += align(np.frombuffer(r, np.int16), l["text"], l["at"])
        p = out / v; p.mkdir(exist_ok=True); w = wave.open(str(p / "voice.wav"), "wb"); w.setparams((1, 2, SR, 0, "NONE", "")); w.writeframes((np.clip(buf / max(1, np.abs(buf).max() * 1.1), -1, 1) * 32767).astype(np.int16).tobytes()); w.close(); json.dump(words, open(p / "words.json", "w"), indent=1); print(v, SR, [(x["word"], x["start"], x["end"]) for x in words])
    except Exception as e: print("skipped", v, repr(e)[:300])
