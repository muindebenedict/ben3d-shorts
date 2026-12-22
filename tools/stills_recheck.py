"""Second look at stills that failed the pixel regression: real change or render noise?

A few stills are not stable on the cloud machines even with unchanged code (Episode 1 "a4_lock_dead": 3 pixels, one step of
brightness, 6 of 20 renders of the published film code and 6 of 20 of the new code). So every mismatch is rendered 5 more
times with BOTH versions. It passes only when old and new code produce at least one exactly identical image; a real change
never does. There is no pixel tolerance.

usage: python3 tools/stills_recheck.py <reg dir with base/ and new/> <new engine dir> <base engine dir> <report.md>
       needs jobs-new.json and jobs-base.json (h25-kit3-jobs.mjs) in the two engine dirs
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
    names = [f.stem for f in sorted((reg / "base").glob("*.png")) if not (reg / "new" / f.name).exists() or print_of(f) != print_of(reg / "new" / f.name)]
    if not names: return 0
    seen = {}
    for side, eng in sides.items():
        jobs = {Path(j["out"]).stem: j for j in json.loads((eng / f"jobs-{side}.json").read_text("utf8"))}
        again = [{**jobs[n], "out": str(reg / "again" / side / f"{n}__{i}.png")} for n in names for i in range(N)]
        (eng / "jobs-again.json").write_text(json.dumps(again), "utf8")
        subprocess.run(["node", "scripts/h25-stills.mjs", "jobs-again.json", "swangle"], cwd=eng, check=True)
        for n in names:
            first = reg / side / f"{n}.png"
            seen[side, n] = [print_of(p) for p in [first] * first.exists() + [reg / "again" / side / f"{n}__{i}.png" for i in range(N)]]
    out, bad = ["", f"### Second look: {N} more renders of each mismatch with both versions", "", "| still | verdict | different images, old code | new code |", "|---|---|---|---|"], 0
    for n in names:
        a, b = set(seen["base", n]), set(seen["new", n]); ok = bool(a & b); bad += not ok
        out.append(f"| {n} | {'render noise: both versions produce the same image' if ok else 'REAL CHANGE'} | {len(a)} | {len(b)} |")
    print("\n".join(out)); Path(report).write_text(Path(report).read_text("utf8") + "\n".join(out) + "\n", "utf8")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
