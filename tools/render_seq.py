#!/usr/bin/env python3
"""render_seq.py <CompId> [--once] [--chunk 240] [--limit 540] [--concurrency 4] [--total N] [--encode <audio.wav> <out.mp4>]

Crash-proof full render (v10.1). Renders a composition as a JPEG frame sequence in resumable chunks, then (optionally)
encodes the final mp4 with the audio normalised to the -14 LUFS spec (rules/STYLE-SPEC.md).
- Frames land in engine/out/seq-<CompId>/element-NNNN.jpeg. Every run first validates them (truncated files are deleted,
  names re-padded to 4 digits) and starts at the FIRST MISSING frame, so a container restart, a killed shell or a tab crash
  never loses finished frames: just run the same command again.
- Each chunk gets a hard time limit (--limit seconds, default 540 so one call fits a 10-minute shell call) and Remotion's
  per-frame --timeout is 300 s (GLB / texture scenes need more than the 30 s default when 4 tabs load them at once).
- Without --once it loops chunk after chunk until every frame exists. With --once it renders one chunk and exits (use this
  from a foreground shell; repeat until it prints ALL FRAMES DONE).
- --encode audio out: x264 crf 18 yuv420p + AAC 192k stereo, two-pass loudnorm I=-14 TP=-1.5, trimmed to the video length.
Total frames and fps are read from engine/src/Root.tsx (<Composition id=... fps={..} durationInFrames={..}>) unless --total.
"""
import argparse, json, os, re, signal, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENG = os.path.join(ROOT, 'engine')

ap = argparse.ArgumentParser()
ap.add_argument('comp'); ap.add_argument('--once', action='store_true'); ap.add_argument('--chunk', type=int, default=240)
ap.add_argument('--limit', type=int, default=540); ap.add_argument('--concurrency', type=int, default=4)
ap.add_argument('--total', type=int, default=0); ap.add_argument('--encode', nargs=2, metavar=('AUDIO', 'OUT'))
a = ap.parse_args()

root_tsx = open(os.path.join(ENG, 'src', 'Root.tsx')).read()
m = re.search(r'<Composition\s+id="%s"[^>]*>' % re.escape(a.comp), root_tsx)
fps = int(re.search(r'fps=\{(\d+)\}', m.group(0)).group(1)) if m and re.search(r'fps=\{(\d+)\}', m.group(0)) else 30
total = a.total or (int(re.search(r'durationInFrames=\{(\d+)\}', m.group(0)).group(1)) if m and re.search(r'durationInFrames=\{(\d+)\}', m.group(0)) else 0)
if not total: sys.exit(f'could not read durationInFrames of {a.comp} from Root.tsx: pass --total')
seq = os.path.join(ENG, 'out', f'seq-{a.comp}'); bundle = os.path.join(ENG, 'out', f'bundle-{a.comp}')
os.makedirs(seq, exist_ok=True)
gl = open(os.path.join(ROOT, '.gl-flag')).read().strip() if os.path.exists(os.path.join(ROOT, '.gl-flag')) else 'swangle'

def scan():
    """normalise names, delete truncated JPEGs, return the set of finished frame numbers"""
    have = set()
    for f in sorted(os.listdir(seq), key=lambda f: os.path.getmtime(os.path.join(seq, f))):
        if not f.startswith('element-'): continue
        n = int(f.split('-')[1].split('.')[0]); g = f'element-{n:04d}.jpeg'
        if f != g: os.replace(os.path.join(seq, f), os.path.join(seq, g))
    for f in os.listdir(seq):
        if not f.startswith('element-'): continue
        p = os.path.join(seq, f); b = open(p, 'rb').read()
        if len(b) < 1000 or not b.endswith(b'\xff\xd9'): os.remove(p); print('removed truncated', f); continue
        have.add(int(f.split('-')[1].split('.')[0]))
    return have

def first_missing(have):
    return next((i for i in range(total) if i not in have), None)

have = scan(); F = first_missing(have)
if F is not None:
    print(f'bundling {a.comp} ...', flush=True)
    subprocess.run(['npx', 'remotion', 'bundle', 'src/index.ts', f'--out-dir={bundle}'], cwd=ENG, check=True, stdout=subprocess.DEVNULL)
while F is not None:
    E = min(F + a.chunk - 1, total - 1); t0 = time.time()
    cmd = ['npx', 'remotion', 'render', bundle, a.comp, seq, '--sequence', f'--frames={F}-{E}', '--image-format=jpeg', '--jpeg-quality=95',
           f'--gl={gl}', f'--concurrency={a.concurrency}', '--timeout=300000']
    log = open(os.path.join(ENG, 'out', f'render-{a.comp}.log'), 'w')
    p = subprocess.Popen(cmd, cwd=ENG, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    try: rc = p.wait(timeout=a.limit)
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGTERM)
        try: p.wait(timeout=10)
        except subprocess.TimeoutExpired: os.killpg(p.pid, signal.SIGKILL); p.wait()
        rc = 'time limit'
    subprocess.run(['pkill', '-f', 'chrome-headless-shell'], stderr=subprocess.DEVNULL); time.sleep(1)
    have = scan(); got = sum(1 for i in range(F, E + 1) if i in have); dt = time.time() - t0
    F2 = first_missing(have)
    print(f'chunk {F}-{E}: {got}/{E - F + 1} frames in {dt:.0f}s ({got / (dt / 60):.1f} f/min), exit {rc}; total {len(have)}/{total}; '
          f'first missing {F2 if F2 is not None else "none"}', flush=True)
    if rc not in (0, 'time limit'):
        print(''.join([l for l in open(log.name).read().splitlines(True) if not l.startswith(('Rendered', 'Bundling'))][-8:]))
        if got == 0: sys.exit('chunk rendered nothing: fix the error above, then run again')
    F = F2
    if a.once and F is not None: sys.exit(0)
print('ALL FRAMES DONE', flush=True)

if a.encode:
    audio, out = a.encode; dur = total / fps
    meas = subprocess.run(['ffmpeg', '-hide_banner', '-i', audio, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                          capture_output=True, text=True).stderr
    d = json.loads(meas[meas.rindex('{'):meas.rindex('}') + 1])
    ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:"
          f"measured_thresh={d['input_thresh']}:offset={d['target_offset']}:linear=true,aresample=48000")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(fps), '-i', os.path.join(seq, 'element-%04d.jpeg'), '-i', audio,
                    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p',
                    '-af', ln, '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-t', f'{dur:.6f}', '-movflags', '+faststart', out], check=True)
    lu = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-map', '0:a', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'],
                        capture_output=True, text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', lu); P = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', lu)
    pr = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,nb_frames,duration', '-show_entries',
                         'format=duration', '-of', 'compact', out], capture_output=True, text=True).stdout.strip()
    print(f'encoded {out}: loudness {I[-1] if I else "?"} LUFS, true peak {P[-1] if P else "?"} dBFS\n{pr}')
