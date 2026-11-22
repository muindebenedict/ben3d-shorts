#!/usr/bin/env python3
"""CASTING & BRAND CHECK (rules/CASTING.md) - run before blocking any scene.
usage: python3 tools/cast_check.py <script.txt | "inline text"> [--json 02-videos/<name>/cast.json]

The registries are a LIVING LIBRARY, never a closed list. This tool only tells you what is already there:
  PEOPLE  named people registered in engine/src/style/figures.ts   -> reuse figureLook()/figureH() (hero still frame shown)
  ROLES   people referenced by TITLE ("CEO of Apple", "Apple's CEO", "former Apple CEO", "Russian President") -> the
          registry holder is shown, but ALWAYS re-check the CURRENT holder on the web (roles change), then update
          roles/formerRoles in figures.ts or add the new holder.
  BRANDS  companies registered in engine/src/style/logos.tsx      -> reuse drawLogo / LogoBanner / NameCard / LogoHardHat ...
  REVIEW  capitalised names / ALL-CAPS tokens that are NOT registered. Real person or company on screen? -> research the
          look, extend puppet.ts if needed, add the preset/vector logo, commit + push. Places, months, generic words: ignore.
  WARN    contradictions, e.g. "Apple CEO Tim Cook" while the registry says the current CEO is John Ternus.
Matching (same as nameRegex()/parseRole() in the engine): multi-word names match case-insensitively; one-word aliases must
be Capitalised or ALL CAPS ("cook dinner" is not Tim Cook, "x" is not X). Title/org tables are read from figures.ts.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLE = os.path.join(ROOT, "engine", "src", "style")
BRAND_ENTRY = re.compile(r'id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*aliases:\s*\[([^\]]*)\](?:,\s*ticker:\s*"([^"]*)")?')
STOP = set("""a an and are as at be but by for from has have he her his i if in into is it its me my no not of on or our she so than that the
their them then there these they this those to up us was we were what when where which who why will with you your yes ok okay
just now only also even still very more most much many some any every each all both few other such same new old big small first last
next one two three four five six seven eight nine ten hundred thousand million billion trillion half
monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october
november december today tomorrow yesterday morning evening night
ai agi ceo cto cfo coo vp svp gpu gpus cpu cpus tpu chip chips api app apps usa us uk eu un tv pc phd mr mrs ms dr sir inc corp ltd llc co
am pm hq ipo etf q1 q2 q3 q4 fy id faq diy ok vs etc""".split())
TITLES = set("president ceo founder chairman chairwoman chair chief senator governor prime minister king queen prince dr mr mrs ms sir former".split())
ROLE_STOP = set("interim acting former new incoming outgoing current deputy then now the its their his her our vice senior executive chief co".split())
NOT_ROLE_NOUN = r"(?!\s+(?:designer|scientist|engineer|economist|of\s+staff|justice|whip|producer|correspondent|editor|analyst|strategist|architect|officer\s+of))"
lst = lambda s: [x.strip().strip('"') for x in (s or "").split(",") if x.strip().strip('"')]
norm = lambda s: re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' -]+", " ", s.lower().replace("’", "'"))).strip()


def load_figures(path):
    src = open(path, encoding="utf-8").read(); out = []
    for i, blk in enumerate(re.split(r"\bF\(\{", src)[1:]):
        g = lambda pat: (re.search(pat, blk) or [None, None])[1]
        name = g(r'\bname:\s*"([^"]+)"')
        out.append({"index": i, "id": g(r'\bid:\s*"([^"]+)"'), "name": name, "role": g(r'\brole:\s*"([^"]*)"') or "",
                    "keys": sorted({name, *lst(g(r'\baliases:\s*\[([^\]]*)\]'))}, key=len, reverse=True),
                    "brands": lst(g(r'\bbrands:\s*\[([^\]]*)\]')), "roles": lst(g(r'\broles:\s*\[([^\]]*)\]')),
                    "former": lst(g(r'\bformerRoles:\s*\[([^\]]*)\]')), "verified": g(r'\bverified:\s*"([^"]*)"') or ""})
    return out


def load_brands(path):
    src = open(path, encoding="utf-8").read()
    return [{"id": m.group(1), "name": m.group(2), "keys": sorted({m.group(2), *lst(m.group(3)), *([m.group(4)] if m.group(4) else [])}, key=len, reverse=True)} for m in BRAND_ENTRY.finditer(src)]


def load_table(src, name):
    body = re.search(name + r":\s*Record<string,\s*string>\s*=\s*\{(.*?)\};", src, re.S).group(1)
    return {(m.group(1) or m.group(2)): m.group(3) for m in re.finditer(r'(?:"([^"]+)"|([a-z]+))\s*:\s*"([^"]+)"', body)}


def key_regex(k):
    if " " in k.strip():
        return re.compile(r"(?<![A-Za-z0-9])" + re.escape(k).replace(r"\ ", r"\s+") + r"(?![A-Za-z0-9])", re.I)
    if len(k) == 1:  # single letters (X) only as a standalone capital
        return re.compile(r"(?<![A-Za-z0-9'’$])" + re.escape(k.upper()) + r"(?![A-Za-z0-9'’-])")
    alts = {re.escape(k[:1].upper() + k[1:]), re.escape(k.upper())}
    if k != k.lower(): alts.add(re.escape(k))  # e.g. "OpenAI", "xAI"
    return re.compile(r"(?<![A-Za-z0-9])(?:" + "|".join(sorted(alts)) + r")(?![A-Za-z0-9])")


def find(text, reg):
    hits, spans = [], []
    for e in reg:
        n = 0
        for k in e["keys"]:
            for m in key_regex(k).finditer(text):
                if any(a <= m.start() < b for a, b, _ in spans): continue
                spans.append((m.start(), m.end(), e)); n += 1
        if n: hits.append({**e, "count": n})
    return hits, spans


def find_roles(text, people, title_syn, org_syn, person_spans):
    alt = "|".join(sorted((re.escape(k).replace(r"\ ", r"\s+") for k in title_syn), key=len, reverse=True))
    W = r"(?:(?:[A-Z]\.){2,}|[A-Z][\w&'’\-]*)"  # a capitalised word or a dotted abbreviation (U.S.); never crosses a sentence end
    org_long = rf"{W}(?:\s+(?:of|&)\s+{W}|\s+{W}){{0,4}}"
    org_short = rf"{W}(?:\s+{W}){{0,2}}"
    former = r"(?P<former>(?i:\b(?:former|ex)(?:\s+|-)))?"
    pats = [re.compile(former + rf"(?<![A-Za-z])(?P<title>(?i:{alt}))\s+of\s+(?:the\s+)?(?P<org>{org_long})"),
            re.compile(former + rf"(?<![A-Za-z'’])(?P<org>{org_short})(?:['’]s)?\s+(?P<title>(?i:{alt})){NOT_ROLE_NOUN}(?![A-Za-z])")]
    roles, spans = [], []
    for pat in pats:
        for m in pat.finditer(text):
            if any(a <= m.start() < b for a, b in spans): continue
            words = [w for w in re.sub(r"['’]s$", "", m.group("org")).split()]
            while words and words[0].lower() in ROLE_STOP: words.pop(0)
            if not words or " ".join(words).lower() in title_syn or words[0].lower() in STOP: continue
            t, o = norm(m.group("title")), norm(" ".join(words)).removeprefix("the ")
            key, was = f"{title_syn.get(t, t)} of {org_syn.get(o, o)}", bool(m.group("former"))
            base = lambda r: norm(re.sub(r"\(.*?\)", "", r))
            holder = next((p for p in people if any(base(r) == key for r in (p["former"] if was else p["roles"]))), None)
            past = [p for p in people if any(base(r) == key for r in p["former"])] if not was else []
            # a registered person named right next to the title ("Apple CEO Tim Cook" / "Tim Cook, Apple's CEO")
            named = next((e for a, b, e in person_spans if 0 <= a - m.end() <= 3 or 0 <= m.start() - b <= 3), None)
            roles.append({"phrase": m.group(0).strip(), "key": key, "former": was, "holder": holder, "past": past, "named": named})
            spans.append((m.start(), m.end()))
    return roles, spans


def candidates(text, spans):
    """Capitalised word runs / ALL-CAPS tokens that nothing registered covers (a token is covered if it starts inside a match)."""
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
    fsrc = open(os.path.join(STYLE, "figures.ts"), encoding="utf-8").read()
    people, brands = load_figures(os.path.join(STYLE, "figures.ts")), load_brands(os.path.join(STYLE, "logos.tsx"))
    title_syn, org_syn = load_table(fsrc, "TITLE_SYN"), load_table(fsrc, "ORG_SYN")
    ph, ps = find(text, people); bh, bs = find(text, brands)
    roles, rs = find_roles(text, people, title_syn, org_syn, ps)
    rev = candidates(text, [(a, b) for a, b, _ in ps + bs] + rs)
    when = lambda p: (p["verified"].split(":")[0] or "?")
    warns = []
    print("CASTING & BRAND CHECK  (rules/CASTING.md; the registry is a living library, never a closed list)")
    print("PEOPLE (named, registered in figures.ts -> reuse):" + ("" if ph else " none"))
    for e in ph: print(f"  - {e['name']:<20} id \"{e['id']}\"  x{e['count']}  brands: {', '.join(e['brands']) or '-'}  | {e['role']}  | hero still: FigureHero frame {e['index']}")
    print("ROLES (people named by TITLE -> ALWAYS web-check who holds the role NOW, then update figures.ts):" + ("" if roles else " none"))
    for r in roles:
        h = r["holder"]
        hold = f"{h['name']} (\"{h['id']}\", registry {when(h)})" if h else "NOT REGISTERED -> web-check the current holder, research the look, add a preset"
        print(f"  - \"{r['phrase']}\" -> {'FORMER ' if r['former'] else ''}{r['key']} -> {hold}")
        if r["past"]: print(f"      earlier holders in the registry: {', '.join(p['name'] for p in r['past'])} (historical stories only)")
        n = r["named"]
        if n and h and n["id"] != h["id"]:
            warns.append(f"\"{r['phrase']}\" next to {n['name']}: registry says the {'former' if r['former'] else 'current'} {r['key']} is {h['name']}; {n['name']} = {n['role']}. Historical story? Otherwise fix the script/cast.")
        if n and not h:
            warns.append(f"\"{r['phrase']}\" next to {n['name']}: role not in the registry; web-check it and add \"{r['key']}\" to {n['id']} roles if true.")
    print("BRANDS (registered in logos.tsx -> reuse):" + ("" if bh else " none"))
    for e in bh: print(f"  - {e['name']:<20} id \"{e['id']}\"  x{e['count']}")
    print("REVIEW (not registered: real person/company on screen? -> research look, extend puppet.ts if needed, add preset/logo, commit):" + ("" if rev else " none"))
    for p, n in rev: print(f"  - {p}  x{n}")
    if warns:
        print("WARN:")
        for w in warns: print("  ! " + w)
    if "--json" in sys.argv:
        out = sys.argv[sys.argv.index("--json") + 1]; os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        json.dump({"people": [e["id"] for e in ph],
                   "roles": [{"phrase": r["phrase"], "role": r["key"], "former": r["former"], "registry_holder": r["holder"]["id"] if r["holder"] else None} for r in roles],
                   "brands": [e["id"] for e in bh], "review": [p for p, _ in rev], "warnings": warns}, open(out, "w"), indent=1)
        print("wrote", out)


if __name__ == "__main__":
    main()
