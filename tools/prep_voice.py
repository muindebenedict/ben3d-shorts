#!/usr/bin/env python3
"""usage: prep_voice.py <voiceover.(mp3|wav)> <script.txt> [workdir=02-videos/current]
1) trims silent pauses (fast pacing)  2) forced-aligns the script to the audio  3) writes engine/public/{words.json,script.json,voice.wav}
Numbers/symbols/names must be spelled as spoken in <workdir>/script_spoken.txt? NO: put overrides in <workdir>/spoken.json next to script.txt
  e.g. {"1.7":"one point seven","Nvidia":"in video"}; the tool prints UNKNOWN WORDS if the aligner needs them."""
import sys, os, re, json, shutil, subprocess
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
voice, script = sys.argv[1], sys.argv[2]; work = sys.argv[3] if len(sys.argv) > 3 else os.path.join(root, "02-videos", "current")
os.makedirs(work, exist_ok=True); sp = os.path.join(work, "script.txt")
if os.path.abspath(script) != os.path.abspath(sp): shutil.copy(script, sp)
v = os.path.join(root, "tools", "voice")
subprocess.run([sys.executable, os.path.join(v, "trim.py"), voice, os.path.join(work, "out")], check=True)
wav = os.path.join(work, "out", "voiceover-trimmed.wav")
r = subprocess.run([sys.executable, "-I", os.path.join(v, "align.py"), wav, sp, os.path.join(work, "words.json")])
if r.returncode: sys.exit("ALIGN FAILED: add spoken overrides to " + os.path.join(work, "spoken.json") + " and rerun")
words = json.load(open(os.path.join(work, "words.json")))
# caption tokens = script split on spaces, plus a break after em/en dashes ("electricity—so" -> "electricity—", "so");
# a token the aligner split into several words ("24/7", "1,000") is merged back into ONE timed word so captions show it whole.
pat = re.compile(r"[A-Za-z0-9][A-Za-z0-9'’.:-]*"); toks, merged, wi = [], [], 0
for raw in open(sp).read().split():
    for tk in [x for x in re.split(r"(?<=[—–])", raw) if x]:
        n = len(pat.findall(tk.replace("(", " ").replace(")", " ")))
        if n == 0:
            if toks: toks[-1] += " " + tk
            continue
        ws = words[wi:wi + n]; wi += n
        merged.append(ws[0] if n == 1 else {"word": re.sub(r"[.,!?;:—–]+$", "", tk), "start": ws[0]["start"], "end": ws[-1]["end"]}); toks.append(tk)
if wi != len(words): print(f"WARNING: script tokens map to {wi} aligned words, aligner gave {len(words)}; captions may drift")
else: words = merged; json.dump(words, open(os.path.join(work, "words.json"), "w"), indent=1)
pub = os.path.join(root, "engine", "public"); os.makedirs(pub, exist_ok=True)
shutil.copy(os.path.join(work, "words.json"), os.path.join(pub, "words.json")); json.dump(toks, open(os.path.join(pub, "script.json"), "w")); shutil.copy(wav, os.path.join(pub, "voice.wav"))
dur = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",wav]))
print(f"OK words={len(words)} duration={dur:.2f}s frames={int(dur*30)+3} -> set durationInFrames in engine/src/Root.tsx")
