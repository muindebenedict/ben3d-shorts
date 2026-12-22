"""Second look at stills that failed the pixel regression: a new picture, or one the published film code also makes?

A few stills are not stable on the cloud machines even with unchanged code. Episode 1 "a4_lock_dead" has two images that
differ by 3 pixels and one brightness step; the published film code (390ecb4) makes the second one in about 1 of 6 renders.
There is no pixel tolerance. A mismatch passes only when the new image is EXACTLY one the old code makes:
  1. recorded: its fingerprint is listed in engine/scripts/h25-ep1-known.json. Add one only after the untouched film code
     itself produced that image, and write down the evidence.
  2. seen now: 5 more renders with both versions share at least one image.
Anything else is UNEXPLAINED and fails. That is not proof of a real change: renders of one run tend to agree with each other,
so 5 can miss a rare image. Look at the still, then repeat old and new code on several machines before you decide.

usage: python3 tools/stills_recheck.py <reg dir with base/ and new/> <new engine dir> <base engine dir> <report.md>
       needs jobs-new.json and jobs-base.json (h25-kit3-jobs.mjs) in the two engine dirs
       python3 tools/stills_recheck.py print <image.png> ...    -> fingerprints for h25-ep1-known.json
"""
import hashlib, json, subprocess, sys
from pathlib import Path
from PIL import Image

N = 5


def print_of(p):
    im = Image.open(p).convert("RGB")
    return hashlib.sha256(repr(im.size).encode() + im.tobytes()).hexdigest()


def main(reg, eng_new, eng_base, report):
    reg = Path(reg).resolve(); sides = {"base": Path(eng_base), "new": Path(eng_new)}
    first = lambda side, n: reg / side / f"{n}.png"
    names = [n for n in (f.stem for f in sorted((reg / "base").glob("*.png"))) if not first("new", n).exists() or print_of(first("base", n)) != print_of(first("new", n))]
    if not names: return 0
    kf = Path(eng_new) / "scripts" / "h25-ep1-known.json"; known = json.loads(kf.read_text("utf8"))["stills"] if kf.exists() else {}
    recorded = [n for n in names if first("new", n).exists() and print_of(first("new", n)) in known.get(n, {}).get("images", [])]
    todo = [n for n in names if n not in recorded]; seen = {}
    if todo:
        for side, eng in sides.items():
            jobs = {Path(j["out"]).stem: j for j in json.loads((eng / f"jobs-{side}.json").read_text("utf8"))}
            again = [{**jobs[n], "out": str(reg / "again" / side / f"{n}__{i}.png")} for n in todo for i in range(N)]
            (eng / "jobs-again.json").write_text(json.dumps(again), "utf8")
            subprocess.run(["node", "scripts/h25-stills.mjs", "jobs-again.json", "swangle"], cwd=eng, check=True)
            for n in todo: seen[side, n] = {print_of(p) for p in [first(side, n)] * first(side, n).exists() + [reg / "again" / side / f"{n}__{i}.png" for i in range(N)]}
    out, bad = ["", "### Second look at the mismatches", "", "| still | verdict |", "|---|---|"], 0
    for n in names:
        if n in recorded: v = "ok: exactly an image recorded from the published film code"
        elif seen["base", n] & seen["new", n]: v = f"ok: both versions made the same image in {N} more renders"
        else: v = f"UNEXPLAINED: no shared image in {N} more renders (old code {len(seen['base', n])}, new code {len(seen['new', n])} different). Look at it"; bad += 1
        out.append(f"| {n} | {v} |")
    print("\n".join(out)); Path(report).write_text(Path(report).read_text("utf8") + "\n".join(out) + "\n", "utf8")
    return 1 if bad else 0


if __name__ == "__main__":
    if sys.argv[1] == "print":
        for p in sys.argv[2:]: print(print_of(p), p)
    else: sys.exit(main(*sys.argv[1:]))
