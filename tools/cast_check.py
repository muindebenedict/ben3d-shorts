#!/usr/bin/env python3
"""CASTING & BRAND CHECK (rules/CASTING.md) - run before blocking any scene.
usage: python3 tools/cast_check.py <script.txt | "inline text"> [--json 02-videos/<name>/cast.json]

Reports:
  PEOPLE  registered in engine/src/style/figures.ts  -> reuse figureLook()/figureH() as-is
  BRANDS  registered in engine/src/style/logos.tsx   -> reuse drawLogo / LogoBanner / NameCard / LogoHardHat ...
  REVIEW  capitalised names / ALL-CAPS tokens that are NOT registered. For each one decide: real public person or
          company/brand that appears on screen? -> add a preset (figures.ts) or a vector logo (logos.tsx), commit + push.
          Places, months, generic words: ignore.
Matching rules (same as figuresIn()/brandsIn() in the engine): multi-word names match case-insensitively; one-word
aliases must be Capitalised or ALL CAPS in the text (so "cook dinner" is not Tim Cook, "x" is not X).
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLE = os.path.join(ROOT, "engine", "src", "style")
ENTRY = re.compile(r'id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*aliases:\s*\[([^\]]*)\](?:,\s*(?:role:\s*"([^"]*)"|ticker:\s*"([^"]*)"))?(?:,\s*brands:\s*\[([^\]]*)\])?')
STOP = set("""a an and are as at be but by for from has have he her his i if in into is it its me my no not of on or our she so than that the
their them then there these they this those to up us was we were what when where which who why will with you your yes ok okay
just now only also even still very more most much many some any every each all both few other such same new old big small first last
next one two three four five six seven eight nine ten hundred thousand million billion trillion half
monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october
november december today tomorrow yesterday morning evening night
ai agi ceo cto cfo coo vp gpu gpus cpu cpus tpu chip chips api app apps usa us uk eu un tv pc phd mr mrs ms dr sir inc corp ltd llc co
am pm hq ipo etf q1 q2 q3 q4 fy id faq diy ok vs etc""".split())
TITLES = set("president ceo founder chairman chief senator governor prime minister king queen prince dr mr mrs ms sir".split())


def load(path):
    src = open(path, encoding="utf-8").read(); out = []
    for m in ENTRY.finditer(src):
        aliases = [a.strip().strip('"') for a in m.group(3).split(",") if a.strip().strip('"')]
        keys = [m.group(2)] + aliases + ([m.group(5)] if m.group(5) else [])
        brands = [b.strip().strip('"') for b in (m.group(6) or "").split(",") if b.strip().strip('"')]
        out.append({"id": m.group(1), "name": m.group(2), "keys": sorted(set(keys), key=len, reverse=True), "extra": m.group(4) or m.group(5) or "", "brands": brands})
    return out


def key_regex(k):
    if " " in k.strip():
        return re.compile(r"(?<![A-Za-z0-9])" + re.escape(k).replace(r"\ ", r"\s+") + r"(?![A-Za-z0-9])", re.I)
    if len(k) == 1:  # single letters (X) only as a standalone capital
        return re.compile(r"(?<![A-Za-z0-9'’$])" + re.escape(k.upper()) + r"(?![A-Za-z0-9'’-])")
    cap, up = k[:1].upper() + k[1:], k.upper()
    alts = {re.escape(cap), re.escape(up)}
    if k != k.lower(): alts.add(re.escape(k))  # e.g. "OpenAI", "iPhone"
    return re.compile(r"(?<![A-Za-z0-9])(?:" + "|".join(sorted(alts)) + r")(?![A-Za-z0-9])")


def find(text, reg):
    hits, spans = [], []
    for e in reg:
        n = 0
        for k in e["keys"]:
            for m in key_regex(k).finditer(text):
                if any(a <= m.start() < b for a, b in spans): continue
                spans.append((m.start(), m.end())); n += 1
        if n: hits.append({**e, "count": n})
    return hits, spans


def candidates(text, spans):
    """Capitalised word runs / ALL-CAPS tokens that no registered name covers (a token is covered if it starts inside a match)."""
    inside = lambda pos: any(s <= pos < e for s, e in spans)
    found = {}
    for sm in re.finditer(r"[^.!?…\n]+[.!?…]*", text):
        toks = []
        for t in re.finditer(r"[A-Za-z][A-Za-z0-9&'’.\-]*", sm.group(0)):
            w = re.sub(r"(['’]s)?[.\-]*$", "", t.group(0)); pos = sm.start() + t.start()
            toks.append((w, pos, t.end() + sm.start(), inside(pos)))
        run, first_idx = [], None
        def flush():
            words = [w for w, *_ in run]
            while words and words[0].lower() in TITLES: words.pop(0)
            if words:
                phrase = " ".join(words); allcaps = len(words) == 1 and len(phrase) >= 2 and phrase.isupper()
                if len(words) > 1 or first_idx != 0 or allcaps: found[phrase] = found.get(phrase, 0) + 1
        for i, (w, a, b, cov) in enumerate(toks):
            cap = w[:1].isupper() and w.lower() not in STOP and not cov
            glued = run and a - run[-1][2] <= 2 and not re.search(r"['’]s$", text[run[-1][1]:run[-1][2]])
            if cap and (not run or glued): run.append((w, a, b)); first_idx = i if len(run) == 1 else first_idx; continue
            if run: flush(); run = []
            if cap: run, first_idx = [(w, a, b)], i
        if run: flush()
    return sorted(found.items(), key=lambda kv: (-kv[1], kv[0]))


def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    arg = sys.argv[1]; text = open(arg, encoding="utf-8").read() if os.path.exists(arg) else arg
    people = load(os.path.join(STYLE, "figures.ts")); brands = load(os.path.join(STYLE, "logos.tsx"))
    ph, ps = find(text, people); bh, bs = find(text, brands)
    rev = candidates(text, ps + bs)
    print("CASTING & BRAND CHECK  (rules/CASTING.md)")
    print("PEOPLE (registered in figures.ts -> reuse):" + ("" if ph else " none"))
    for e in ph: print(f"  - {e['name']:<22} id \"{e['id']}\"  x{e['count']}  brands: {', '.join(e['brands']) or '-'}")
    print("BRANDS (registered in logos.tsx -> reuse):" + ("" if bh else " none"))
    for e in bh: print(f"  - {e['name']:<22} id \"{e['id']}\"  x{e['count']}")
    print("REVIEW (not registered: real person/company on screen? -> add preset/logo, verify look, commit):" + ("" if rev else " none"))
    for p, n in rev: print(f"  - {p}  x{n}")
    if "--json" in sys.argv:
        out = sys.argv[sys.argv.index("--json") + 1]; os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        json.dump({"people": [e["id"] for e in ph], "brands": [e["id"] for e in bh], "review": [p for p, _ in rev]}, open(out, "w"), indent=1)
        print("wrote", out)


if __name__ == "__main__":
    main()
