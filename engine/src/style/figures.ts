// v7 PUBLIC-FIGURE CARICATURE REGISTRY: recognisable cartoon versions of real people, built ONLY from v6 puppet traits
// (white head, tall pill torso, stick legs). Recognition comes from silhouette cues: hair shape + colour, eyewear,
// facial hair, signature outfit, build/posture, default expression, and the brands they are tied to.
// LIVING LIBRARY, NEVER A CLOSED LIST (rules/CASTING.md): any real person a script mentions by NAME or by TITLE/ROLE
// ("CEO of Apple", "President of Russia", historical figures) who is missing here gets researched (web search when the
// session has network), added at the end of FIGURES (extending puppet.ts traits when the look needs it), committed and
// pushed. Roles change: a title is always re-checked on the web for its CURRENT holder, then roles/formerRoles updated.
// Keep caricatures affectionate/editorial: no photoreal faces, no fake endorsements, no degrading or sexual depictions.
import type { Look, Mood } from "./puppet";
import { PERSON_H } from "./kit";
import { getBrand, withHardHat, withCap, withLanyard, withChestLogo, nameRegex } from "./logos";

export type Figure = {
  id: string; name: string; aliases: string[]; role: string;
  brands: string[];        // logos.tsx ids, first = main company
  look: Look; mood: Mood;  // default face (scenes override per beat)
  scale?: number;          // billboard height multiplier vs PERSON_H (keep subtle: 0.92..1.08)
  signature: string;       // the cues that make them read (keep when editing)
  verified: string;        // how / when the look (and roles) were checked
  roles?: string[];        // CURRENT roles, canonical "<title> of <org>" lowercase ("ceo of apple"); re-verify on the web whenever a script names one
  formerRoles?: string[];  // past roles for historical stories, canonical + optional "(years)" ("ceo of apple (2011-2026)")
};

const F = (f: Figure) => f;
// ADD NEW PEOPLE AT THE END. ids are lowercase-kebab; aliases are lowercase (last names, nicknames, handles).
export const FIGURES: Figure[] = [
  F({ id: "jensen-huang", name: "Jensen Huang", aliases: ["jensen", "huang", "jensen huang"], role: "NVIDIA founder & CEO", brands: ["nvidia"], roles: ["ceo of nvidia", "founder of nvidia"],
    look: { skin: "", body: "#16171d", outfit: "moto", shirt: "#0f1014", hair: "slick", hairColor: "#c8cbd4", glasses: "rect", bodyScale: 1.02, headW: 1.03, eyeScale: 0.95 },
    mood: "grin", scale: 0.97,
    signature: "black zippered moto leather jacket over a black tee, silver-grey hair slicked back with a side part, rectangular glasses (user brief), broad grin, holds up GPUs",
    verified: "web 2026-11: black leather moto jacket at CES/GTC 2024-2026 keynotes; glasses per user brief (keynote photos mostly show none: set glasses undefined for a no-glasses variant)" }),
  F({ id: "dario-amodei", name: "Dario Amodei", aliases: ["dario", "amodei", "dario amodei"], role: "Anthropic co-founder & CEO", brands: ["anthropic"], roles: ["ceo of anthropic", "founder of anthropic"],
    look: { skin: "", body: "#2f4f86", outfit: "sweater", neck: "v", shirt: "#f4f4f4", hair: "curlyBig", hairColor: "#2a1d17", glasses: "thick", bodyScale: 0.95, posture: 0.12 },
    mood: "smile", scale: 1.0,
    signature: "unruly dark curls, boxy thick-rimmed glasses, blue V-neck / shawl sweater over a white tee, thoughtful slight hunch",
    verified: "web 2026-11: profiles describe unruly hair, round/boxy thick-rimmed glasses, V-neck and blue shawl-collar sweaters over a white tee" }),
  F({ id: "mark-zuckerberg", name: "Mark Zuckerberg", aliases: ["zuckerberg", "zuck", "mark zuckerberg"], role: "Meta founder & CEO", brands: ["meta"], roles: ["ceo of meta", "founder of meta", "ceo of facebook", "founder of facebook"],
    look: { skin: "", body: "#17181d", outfit: "tee", hair: "curly", hairColor: "#4a3222", chain: "#e9b93a", bodyScale: 0.94, headW: 0.97, headH: 1.03 },
    mood: "deadpan", scale: 0.96,
    signature: "short curly crop brushed forward, black tee + chunky gold chain (2024- look), slim build, flat deadpan expression",
    verified: "knowledge 2026: black tee + gold chain and grown-out curly crop since 2024 (Meta Connect, interviews)" }),
  F({ id: "sam-altman", name: "Sam Altman", aliases: ["altman", "sam altman", "sama"], role: "OpenAI CEO", brands: ["openai"], roles: ["ceo of openai", "founder of openai"],
    look: { skin: "", body: "#5d6a77", outfit: "sweater", neck: "crew", hair: "tousled", hairColor: "#6b4a30", eyeScale: 1.16, bodyScale: 0.9, posture: 0.08 },
    mood: "smile", scale: 0.96,
    signature: "short soft tousled brown hair, big round eyes, plain crew-neck sweater, slim and slightly hunched, calm small smile",
    verified: "knowledge 2026: casual crewnecks/sweaters on stage, short tousled hair, no glasses" }),
  F({ id: "elon-musk", name: "Elon Musk", aliases: ["elon", "musk", "elon musk"], role: "Tesla & SpaceX CEO, owner of X, xAI (now SpaceXAI, part of SpaceX) founder", brands: ["x", "tesla", "spacex"], roles: ["ceo of tesla", "ceo of spacex", "founder of spacex", "owner of x", "founder of xai"],
    look: { skin: "", body: "#1b1c22", outfit: "blazer", shirt: "#121318", hair: "pompadour", hairColor: "#3a2a20", bodyScale: 1.14, headW: 1.05 },
    mood: "smirk", scale: 1.05,
    signature: "dark hair swept up and back with a front quiff, black blazer over black tee, broad build, smirk",
    verified: "knowledge 2026: black tee / black jacket, swept-back dark hair, tall broad frame" }),
  F({ id: "lisa-su", name: "Lisa Su", aliases: ["lisa su", "dr su", "dr. lisa su"], role: "AMD chair & CEO", brands: ["amd"], roles: ["ceo of amd", "chairman of amd"],
    look: { skin: "", body: "#c8102e", outfit: "blazer", shirt: "#141418", hair: "bob", hairColor: "#15110f", lashes: true, bodyScale: 0.9 },
    mood: "smile", scale: 0.93,
    signature: "sleek black chin-length bob, red blazer over black top, composed smile, petite frame",
    verified: "knowledge 2026: short black bob; red blazer per user brief (often bright jackets at AMD keynotes)" }),
  F({ id: "sundar-pichai", name: "Sundar Pichai", aliases: ["sundar", "pichai", "sundar pichai"], role: "Google / Alphabet CEO", brands: ["google"], roles: ["ceo of google", "ceo of alphabet"],
    look: { skin: "", body: "#34445e", outfit: "sweater", neck: "crew", shirt: "#e9eef6", hair: "sidepart", hairColor: "#2b2a2e", bodyScale: 0.92, eyeScale: 0.95 },
    mood: "smile", scale: 0.99,
    signature: "neat dark side part (greying), navy crew sweater over a light collared shirt, slim, gentle smile",
    verified: "knowledge 2026: sweaters over collared shirts at I/O, short neat dark hair, usually no glasses" }),
  F({ id: "satya-nadella", name: "Satya Nadella", aliases: ["satya", "nadella", "satya nadella"], role: "Microsoft chairman & CEO", brands: ["microsoft"], roles: ["ceo of microsoft", "chairman of microsoft"],
    look: { skin: "", body: "#2c3a4f", outfit: "sweater", neck: "crew", shirt: "#cfe0f3", hair: "buzz", hairColor: "#7d7e86", beard: "#86878f", beardStyle: "short", glasses: "rect", bodyScale: 1.0 },
    mood: "smile", scale: 1.0,
    signature: "close-cropped grey head, short trimmed grey beard, rectangular glasses, dark sweater over light shirt",
    verified: "knowledge 2026: shaved/close-cropped head, short grey beard, rectangular frames" }),
  F({ id: "tim-cook", name: "Tim Cook", aliases: ["tim cook", "cook"], role: "FORMER Apple CEO (2011-2026), Apple executive chairman; use for historical Apple stories, NOT as the current CEO", brands: ["apple"],
    roles: ["executive chairman of apple"], formerRoles: ["ceo of apple (2011-2026)"],
    look: { skin: "", body: "#23252e", outfit: "shirt", hair: "sidepart", hairColor: "#c4c6cf", glasses: "wire", bodyScale: 0.94, headH: 1.04 },
    mood: "smile", scale: 1.01,
    signature: "short silver hair with a neat side part, thin wire-frame glasses, dark untucked shirt, lean, polite smile",
    verified: "web 2026-11: handed the CEO role to John Ternus on 2026-09-01 and stays as executive chairman (TechCrunch, Al Jazeera); look from knowledge" }),
  F({ id: "jeff-bezos", name: "Jeff Bezos", aliases: ["bezos", "jeff bezos"], role: "Amazon founder & executive chairman, Blue Origin founder (Amazon's CEO is someone else: not registered yet)", brands: ["amazon", "blueorigin"], roles: ["founder of amazon", "executive chairman of amazon", "founder of blue origin"],
    look: { skin: "", body: "#24324a", outfit: "polo", hair: "bald", bodyScale: 1.12, headW: 1.04 },
    mood: "laugh", scale: 0.97,
    signature: "fully bald shiny head, muscular broad build, polo / open collar, big signature laugh (add glasses: 'aviator' for the yacht look)",
    verified: "knowledge 2026: bald, muscular build since ~2017, famous laugh, often aviators" }),
  F({ id: "donald-trump", name: "Donald Trump", aliases: ["trump", "donald trump", "president trump", "potus"], role: "U.S. President (2nd term from Jan 2025)", brands: [], roles: ["president of united states"],
    look: { skin: "", body: "#1d2a4a", outfit: "suit", shirt: "#ffffff", tie: "#d0152a", tieLen: 1.8, lapelPin: "flag", hair: "swoop", hairColor: "#f2cf6d", bodyScale: 1.16, headW: 1.06, browScale: 0.9 },
    mood: "pout", scale: 1.06,
    signature: "golden comb-over swoop, navy suit worn open, white shirt, extra-long red tie, US-flag lapel pin, big frame, pursed-lip pout",
    verified: "knowledge 2026: navy suit, long red tie, flag pin, swept blond hair (editorial-cartoon convention)" }),
  F({ id: "john-ternus", name: "John Ternus", aliases: ["ternus", "john ternus"], role: "Apple CEO since Sep 1, 2026 (previously SVP of Hardware Engineering)", brands: ["apple"],
    roles: ["ceo of apple"], formerRoles: ["senior vice president of apple (2021-2026)"],
    look: { skin: "", body: "#1f2c48", outfit: "zipshirt", shirt: "#18223a", hair: "brushup", hairColor: "#2e2620", hairTemple: "#8e8a86", beard: "#3b332c", beardStyle: "stubble", bodyScale: 1.03, headH: 1.03, browScale: 1.12 },
    mood: "beam", scale: 1.03,
    signature: "short dark hair brushed up and back with greying temples, light stubble, broad toothy open-eyed smile, navy zip shirt-jacket over a navy tee, athletic build (ex-varsity swimmer)",
    verified: "web 2026-11: Apple CEO since 2026-09-01 (TechCrunch, Al Jazeera, PBS); Apple leadership portraits: short dark hair + light stubble, black crew-neck / dark collared shirts; first CEO keynote 2026-09-09: navy tee under a navy shirt-jacket with silver two-way zip (hk01)" }),
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/* ---------- roles / titles ("CEO of Apple", "Apple's CEO", "former Apple CEO", "Russian President") ----------
   Canonical form "<title> of <org>". tools/cast_check.py reads these two tables from this file (single source of truth). */
export const TITLE_SYN: Record<string, string> = {
  "chief executive officer": "ceo", "chief executive": "ceo", ceo: "ceo", boss: "ceo", head: "ceo", chief: "ceo",
  "executive chairman": "executive chairman", "executive chair": "executive chairman", chairman: "chairman", chairwoman: "chairman", chairperson: "chairman", chair: "chairman",
  "co-founder": "founder", cofounder: "founder", founder: "founder", owner: "owner",
  "senior vice president": "senior vice president", svp: "senior vice president", "vice president": "vice president",
  "chief technology officer": "cto", cto: "cto", "chief financial officer": "cfo", cfo: "cfo", "chief operating officer": "coo", coo: "coo",
  president: "president", "prime minister": "prime minister", premier: "prime minister", chancellor: "chancellor", "supreme leader": "supreme leader",
  king: "king", queen: "queen", pope: "pope", governor: "governor", mayor: "mayor",
};
export const ORG_SYN: Record<string, string> = {
  "united states of america": "united states", "united states": "united states", usa: "united states", us: "united states", "u s": "united states", "u s a": "united states", america: "united states", american: "united states",
  russia: "russia", russian: "russia", "united kingdom": "united kingdom", uk: "united kingdom", "u k": "united kingdom", britain: "united kingdom", "great britain": "united kingdom", british: "united kingdom",
  china: "china", chinese: "china", france: "france", french: "france", germany: "germany", german: "germany", india: "india", indian: "india", japan: "japan", japanese: "japan",
  canada: "canada", canadian: "canada", ukraine: "ukraine", ukrainian: "ukraine", israel: "israel", israeli: "israel", iran: "iran", iranian: "iran", italy: "italy", italian: "italy",
  brazil: "brazil", brazilian: "brazil", mexico: "mexico", mexican: "mexico", "south korea": "south korea", "south korean": "south korea", turkey: "turkey", turkish: "turkey",
  "saudi arabia": "saudi arabia", saudi: "saudi arabia", pakistan: "pakistan", pakistani: "pakistan", australia: "australia", australian: "australia", spain: "spain", spanish: "spain",
  kenya: "kenya", kenyan: "kenya", nigeria: "nigeria", nigerian: "nigeria", "south africa": "south africa", "south african": "south africa",
};
const escRe = (k: string) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TITLE_ALT = Object.keys(TITLE_SYN).sort((a, b) => b.length - a.length).map(escRe).join("|");
const roleBase = (r: string) => norm(r.replace(/\(.*?\)/g, ""));
// "CEO of Apple" | "Apple CEO" | "Apple's chief executive" | "former Apple CEO" -> { key: "ceo of apple", former }
export function parseRole(phrase: string): { key: string; former: boolean } | undefined {
  const p = phrase.toLowerCase().replace(/[’]/g, "'").replace(/\bex-/g, "ex ").replace(/[^a-z0-9' -]+/g, " ").replace(/\s+/g, " ").trim();
  const mOf = p.match(new RegExp(`^(?:the )?(?:(former|ex) )?(?:the )?(${TITLE_ALT}) of (?:the )?(.+)$`)), mPre = p.match(new RegExp(`^(?:the )?(?:(former|ex) )?(?:the )?(.+?)(?:'s)? (${TITLE_ALT})$`));
  const m = mOf ? { former: !!mOf[1], title: mOf[2], org: mOf[3] } : mPre ? { former: !!mPre[1], title: mPre[3], org: mPre[2] } : undefined;
  if (!m) return undefined;
  const org = norm(m.org.replace(/'s$/, "")); if (!org) return undefined;
  return { key: `${TITLE_SYN[m.title] ?? m.title} of ${ORG_SYN[org] ?? org}`, former: m.former };
}
// who holds a role in the registry (current, or former with "former ...") -- ALWAYS re-verify the current holder on the web
export function figureForRole(phrase: string): Figure | undefined {
  const r = parseRole(phrase); if (!r) return undefined;
  return FIGURES.find((f) => (r.former ? f.formerRoles : f.roles)?.some((x) => roleBase(x) === r.key));
}
// getFigure("Jensen Huang" | "jensen" | "huang" | "jensen-huang" | "CEO of Apple" | "former Apple CEO") -> preset (undefined if not registered yet)
export function getFigure(name: string): Figure | undefined {
  const n = norm(name.replace(/-/g, " "));
  return FIGURES.find((f) => norm(f.id.replace(/-/g, " ")) === n || norm(f.name) === n || f.aliases.some((a) => norm(a) === n)) ?? figureForRole(name);
}
const need = (name: string) => { const f = getFigure(name); if (!f) throw new Error(`Unknown figure "${name}". Add a preset to FIGURES in engine/src/style/figures.ts (rules/CASTING.md).`); return f; };
// every registered person mentioned in a text (same matching rule as tools/cast_check.py)
export function figuresIn(text: string): Figure[] {
  return FIGURES.filter((f) => [f.name, ...f.aliases].some((k) => nameRegex(k).test(text)));
}
export type CastOpts = { hardhat?: string | true; cap?: string | true; lanyard?: string | true; chestLogo?: string | true; bigLogo?: boolean; look?: Partial<Look> };
// Look for a figure, optionally dressed with brand wearables (true = their main company)
export function figureLook(name: string, o: CastOpts = {}): Look {
  const f = need(name), main = f.brands[0];
  const br = (v: string | true | undefined) => (v === true ? main : v);
  let look: Look = { ...f.look, ...(o.look ?? {}) };
  const hh = br(o.hardhat), cp = br(o.cap), ly = br(o.lanyard), cl = br(o.chestLogo);
  if (hh && getBrand(hh)) look = withHardHat(look, hh);
  if (cp && getBrand(cp)) look = withCap(look, cp);
  if (ly && getBrand(ly)) look = withLanyard(look, ly);
  if (cl && getBrand(cl)) look = withChestLogo(look, cl, o.bigLogo);
  return look;
}
// billboard height for a figure (PERSON_H x their subtle scale)
export const figureH = (name: string, base = PERSON_H) => base * (need(name).scale ?? 1);
export const figureMood = (name: string): Mood => need(name).mood;
export const figureBrand = (name: string) => need(name).brands[0];
