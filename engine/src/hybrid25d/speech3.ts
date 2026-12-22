// Hybrid25D speech 3: a recorded voice + its word times drive the mouth, brows, blinks, nods, torso and hands of whoever
// speaks, and the reactions of whoever listens. Nothing is random flapping: vowels open, m / b / p really close, pauses
// close, stressed words get the brow pop and the gesture stroke. Works with ElevenLabs character timestamps, with
// tools/voice/align.py words ({word,start,end}) and with the act files ({w,t0,t1}). Pure function of time.
import type { ActorKey, ActorTrack, ActorState, ArmPreset } from "./performance";
import { armPoseOf } from "./performance";
import { MouthP, MOUTH_REST, mixMouth } from "./face3";
import { clamp01, easeOutBack, hash, lerp, smooth } from "./motion";
import type { ArmPose } from "./rig2d";
import { EXPR, face } from "./face2d";

export type SpeechWord = { w: string; t0: number; t1: number };
export type SpeechMood = "neutral" | "happy" | "excited" | "sad" | "angry" | "scared" | "sly" | "tired" | "whisper" | "shout";
export type Speech3 = { words: SpeechWord[]; mood?: SpeechMood; energy?: number; mouth?: boolean; gestures?: boolean; face?: boolean; stress?: string[]; lead?: number };
// words: only the ones THIS actor says (cutSpeech) · energy 0.5 small .. 1.4 big (default from mood) · mouth false = a narrator
// speaks over the actor: brows, nods and gestures still follow the words · gestures false = the keyed arms only · stress: words
// that must land · face: the mood brings its own expression while the keys say nothing or "calm" (a keyed expression always
// wins; false = off) · lead: seconds the mouth runs ahead of the sound (0.045: the eye accepts early, never late)

type RawEleven = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
type RawWord = { w?: string; word?: string; text?: string; t0?: number; start?: number; t1?: number; end?: number; type?: string };
/** any of the three timing formats -> SpeechWord[]; `offset` is added to every time (negative = seconds from a beat start) */
export function wordsOf(raw: unknown, offset = 0): SpeechWord[] {
  const r = raw as { alignment?: RawEleven; normalized_alignment?: RawEleven; words?: RawWord[] } & Partial<RawEleven>; const al = r?.characters ? (r as RawEleven) : r?.alignment ?? r?.normalized_alignment;
  if (al?.characters) { const out: SpeechWord[] = []; let cur: SpeechWord | null = null; al.characters.forEach((ch, i) => { if (/\s/.test(ch)) { cur = null; return; } const a = al.character_start_times_seconds[i] + offset, b = al.character_end_times_seconds[i] + offset; if (!cur) { cur = { w: ch, t0: a, t1: b }; out.push(cur); } else { cur.w += ch; cur.t1 = b; } }); return out; }
  return ((Array.isArray(raw) ? raw : r?.words ?? []) as RawWord[]).filter((x) => x.type === undefined || x.type === "word").map((x) => ({ w: x.w ?? x.word ?? x.text ?? "", t0: (x.t0 ?? x.start ?? 0) + offset, t1: (x.t1 ?? x.end ?? 0) + offset })).filter((x) => x.w.trim());
}
/** the words between two times, shifted so the beat starts at 0 */
export const cutSpeech = (words: SpeechWord[], from: number, to: number, zero = from): SpeechWord[] => words.filter((w) => w.t0 >= from - 0.02 && w.t0 < to).map((w) => ({ w: w.w, t0: w.t0 - zero, t1: w.t1 - zero }));

// ---------- spelling -> mouth shapes ----------
type V = "rest" | "MBP" | "FV" | "AA" | "EE" | "OH" | "OO" | "ER" | "TH" | "SH" | "TD" | "L" | "KG";
export const VISEME3: Record<V, MouthP> = {
  rest: MOUTH_REST, MBP: { w: 0.21, h: 0, lift: 0.0, round: 0, teeth: 0, tongue: 0 }, FV: { w: 0.22, h: 0.06, lift: 0.02, round: 0, teeth: 1, tongue: 0 },
  AA: { w: 0.27, h: 0.38, lift: 0.05, round: 0.35, teeth: 0.35, tongue: 0.7 }, EE: { w: 0.33, h: 0.17, lift: 0.1, round: 0.05, teeth: 0.95, tongue: 0.25 }, OH: { w: 0.2, h: 0.33, lift: 0, round: 0.95, teeth: 0, tongue: 0.4 }, OO: { w: 0.125, h: 0.19, lift: 0, round: 1, teeth: 0, tongue: 0 },
  ER: { w: 0.19, h: 0.19, lift: 0, round: 0.6, teeth: 0.4, tongue: 0.3 }, TH: { w: 0.25, h: 0.13, lift: 0.04, round: 0.1, teeth: 0.7, tongue: 1 }, SH: { w: 0.19, h: 0.16, lift: 0, round: 0.5, teeth: 1, tongue: 0 }, TD: { w: 0.26, h: 0.11, lift: 0.05, round: 0.05, teeth: 0.9, tongue: 0.3 }, L: { w: 0.25, h: 0.2, lift: 0.04, round: 0.2, teeth: 0.5, tongue: 1 }, KG: { w: 0.25, h: 0.19, lift: 0.03, round: 0.2, teeth: 0.5, tongue: 0.4 },
};
type U = { v: V; n: number; keep: number }; // n: relative length, keep: priority when a word is too short for every shape
const RULES: [RegExp, V[], number, number][] = [ // longest first; the first match wins
  [/^tion|^sion/, ["SH", "ER"], 1.4, 2], [/^ough/, ["OH"], 2.2, 3], [/^igh/, ["AA", "EE"], 2.4, 3], [/^eigh/, ["EE"], 2.2, 3], [/^tch|^sch/, ["SH"], 1, 2], [/^th/, ["TH"], 1, 2], [/^sh|^ch/, ["SH"], 1, 2], [/^ph/, ["FV"], 1, 3], [/^wh|^qu/, ["OO"], 0.9, 2], [/^ck|^ng|^nk/, ["KG"], 0.8, 1],
  [/^oo|^ew|^ue|^ui/, ["OO"], 2.2, 3], [/^ou|^ow/, ["AA", "OO"], 2.3, 3], [/^oi|^oy/, ["OH", "EE"], 2.3, 3], [/^oa|^au|^aw/, ["OH"], 2.2, 3], [/^ee|^ea|^ie|^ei|^ey/, ["EE"], 2.2, 3], [/^ai|^ay/, ["AA", "EE"], 2.3, 3], [/^[aeiou]r/, ["ER"], 1.9, 3],
  [/^(mm|bb|pp|[mbp])/, ["MBP"], 1, 4], [/^(ff|[fv])/, ["FV"], 1, 3], [/^a/, ["AA"], 2, 3], [/^o/, ["OH"], 2, 3], [/^u/, ["AA"], 1.6, 3], [/^[eiy]/, ["EE"], 1.7, 3], [/^w/, ["OO"], 0.9, 2], [/^(ll|l)/, ["L"], 0.8, 1], [/^(rr|r)/, ["ER"], 0.8, 1], [/^j/, ["SH"], 0.9, 2], [/^(ss|tt|dd|nn|zz|[tdnsz])/, ["TD"], 0.7, 1], [/^(gg|cc|[kgcqxh])/, ["KG"], 0.7, 1],
];
const ODD: Record<string, V[]> = { one: ["OO", "AA", "TD"], two: ["TD", "OO"], you: ["EE", "OO"], your: ["EE", "OH"], who: ["OO"], do: ["TD", "OO"], to: ["TD", "OO"], the: ["TH", "AA"], of: ["AA", "FV"], was: ["OO", "AA", "TD"], i: ["AA", "EE"], "i'm": ["AA", "EE", "MBP"], my: ["MBP", "AA", "EE"], by: ["MBP", "AA", "EE"], why: ["OO", "AA", "EE"], are: ["AA"], people: ["MBP", "EE", "MBP", "L"], some: ["TD", "AA", "MBP"], come: ["KG", "AA", "MBP"], done: ["TD", "AA", "TD"], money: ["MBP", "AA", "TD", "EE"], said: ["TD", "EE", "TD"], they: ["TH", "EE"], there: ["TH", "EE", "ER"], what: ["OO", "AA", "TD"], move: ["MBP", "OO", "FV"], love: ["L", "AA", "FV"], no: ["TD", "OH"], go: ["KG", "OH"], so: ["TD", "OH"], me: ["MBP", "EE"], be: ["MBP", "EE"], he: ["EE"], she: ["SH", "EE"], we: ["OO", "EE"] };
const NUM: Record<string, string> = { "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "ate", "9": "nine", "%": "percent" };
const PRIO: Record<V, [number, number]> = { rest: [1, 0], MBP: [1, 4], FV: [1, 3], AA: [2, 3], EE: [1.8, 3], OH: [2, 3], OO: [1.8, 3], ER: [1.3, 2], TH: [1, 2], SH: [1, 2], TD: [0.7, 1], L: [0.8, 1], KG: [0.7, 1] };
export function visemesOf(word: string): U[] {
  let s = word.toLowerCase().replace(/[^a-z0-9'%]/g, ""); if (ODD[s]) return ODD[s].map((v) => ({ v, n: PRIO[v][0], keep: PRIO[v][1] })); s = s.replace(/[0-9%]/g, (d) => NUM[d]).replace(/'/g, ""); if (s.length > 3) s = s.replace(/([^aeiou])e(s|d)?$/, "$1$2"); // silent e
  const out: U[] = []; let i = 0; while (i < s.length) { const rest = s.slice(i), r = RULES.find(([re]) => re.test(rest)); if (!r) { i++; continue; } const m = rest.match(r[0])!; r[1].forEach((v) => { if (out.length && out[out.length - 1].v === v) out[out.length - 1].n += r[2] * 0.5; else out.push({ v, n: r[2] / r[1].length, keep: r[3] }); }); i += Math.max(1, m[0].length); }
  return out.length ? out : [{ v: "AA", n: 1, keep: 3 }];
}

// ---------- reading a sentence ----------
const SMALL = new Set("a an the of to in on at by for from with and or but so if as is are was were be been am it its it's he she his her him they them their we us our i i'm my me you your this that these those there then than do does did has have had will would can could just not very too into out up off over about what when where who how".split(" "));
const STRONG = new Set("never always nothing everything everyone nobody huge tiny massive million billion thousand free dead dies died impossible suddenly only first last zero stop wait no yes why wow exactly insane worst best biggest smallest fastest every all alone forever".split(" "));
export type Beat3 = { t: number; w: SpeechWord; k: number }; export type Phrase3 = { a: number; b: number; words: SpeechWord[]; q: boolean; loud: boolean; hits: Beat3[] };
const core = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
const CACHE = new WeakMap<SpeechWord[], { ph: Phrase3[]; seq: { t0: number; t1: number; v: V; k: number }[] }>();
/** phrases (split at pauses over 0.2 s and at punctuation) with their stressed words; hits are at least 0.55 s apart */
export function readSpeech(words: SpeechWord[], stress: string[] = []) {
  const hit = CACHE.get(words); if (hit) return hit; const ph: Phrase3[] = []; let cur: SpeechWord[] = []; const S = new Set(stress.map(core)), flush = () => { if (!cur.length) return; const last = cur[cur.length - 1].w, avg = cur.reduce((s, w) => s + (w.t1 - w.t0) / Math.max(1, core(w.w).length), 0) / cur.length;
    const sc = cur.map((w, i) => { const c = core(w.w), long = (w.t1 - w.t0) / Math.max(1, c.length) / (avg || 1); return { w, t: w.t0 + Math.min(0.12, (w.t1 - w.t0) * 0.35), k: (S.has(c) ? 1.6 : 0) + (STRONG.has(c) ? 0.6 : 0) + (/^\d/.test(c) ? 0.5 : 0) + (SMALL.has(c) ? -0.5 : 0.25 + 0.04 * Math.min(8, c.length)) + 0.35 * Math.max(-0.5, Math.min(1, long - 1)) + (/[!]/.test(w.w) ? 0.4 : 0) + (w.w.length > 2 && w.w === w.w.toUpperCase() && /[A-Z]{3}/.test(w.w) ? 0.8 : 0) + (i === cur.length - 1 ? 0.12 : 0) }; });
    const hits: Beat3[] = []; for (const x of [...sc].sort((a, b) => b.k - a.k)) if (x.k > 0.3 && hits.every((h) => Math.abs(h.t - x.t) > 0.55) && hits.length < 1 + Math.floor((cur[cur.length - 1].t1 - cur[0].t0) / 0.9)) hits.push({ ...x, k: Math.min(1.3, 0.55 + 0.5 * x.k) });
    ph.push({ a: cur[0].t0, b: cur[cur.length - 1].t1, words: cur, q: /\?/.test(last), loud: /!/.test(last), hits: hits.sort((a, b) => a.t - b.t) }); cur = []; };
  words.forEach((w, i) => { if (i && (w.t0 - words[i - 1].t1 > 0.2 || (/[.!?;:,]["')]*$/.test(words[i - 1].w) && (w.t0 - words[i - 1].t1 > 0.07 || /[.!?]["')]*$/.test(words[i - 1].w))))) flush(); cur.push(w); }); flush();
  const seq: { t0: number; t1: number; v: V; k: number }[] = []; for (const w of words) { let u = visemesOf(w.w); const D = Math.max(0.05, w.t1 - w.t0), room = Math.max(1, Math.floor(D / 0.066)); while (u.length > room) { let j = 0; u.forEach((x, i) => { if (x.keep < u[j].keep || (x.keep === u[j].keep && x.n < u[j].n)) j = i; }); u = u.filter((_, i) => i !== j); } // 2 frames each at least; vowels and lip closures survive
    const N = u.reduce((s, x) => s + x.n, 0), st = ph.some((p) => p.hits.some((h) => h.w === w)) ? 1.22 : SMALL.has(core(w.w)) ? 0.78 : 1; let t = w.t0; for (const x of u) { const d = (D * x.n) / N; seq.push({ t0: t, t1: t + d, v: x.v, k: st }); t += d; } }
  const out = { ph, seq }; CACHE.set(words, out); return out;
}
const MOOD: Record<SpeechMood, { e: number; lift: number; w: number; brow: number; tilt: number; lean: number; g: ArmPreset[] }> = {
  neutral: { e: 1, lift: 0.02, w: 1, brow: 0, tilt: 0, lean: 0, g: ["talk_open", "talk_both", "present_side", "talk_open"] }, happy: { e: 1.05, lift: 0.1, w: 1.08, brow: 0.012, tilt: 0.02, lean: 0, g: ["talk_both", "present_side", "talk_open", "thumbs_up"] }, excited: { e: 1.3, lift: 0.12, w: 1.12, brow: 0.03, tilt: 0.02, lean: 0.03, g: ["wide_open", "talk_both", "fists_up", "present_side"] },
  sad: { e: 0.7, lift: -0.1, w: 0.92, brow: 0, tilt: 0.12, lean: 0.05, g: ["heart_chest", "relaxed", "talk_open"] }, angry: { e: 1.2, lift: -0.08, w: 1.05, brow: -0.012, tilt: -0.12, lean: 0.06, g: ["point", "fists_down", "talk_both"] }, scared: { e: 0.95, lift: -0.06, w: 0.95, brow: 0.03, tilt: 0.12, lean: -0.05, g: ["cheeks", "hands_clasp", "stop_palm"] },
  sly: { e: 0.85, lift: 0.06, w: 1, brow: 0.004, tilt: -0.04, lean: 0.04, g: ["rub_hands", "finger_up", "talk_open"] }, tired: { e: 0.65, lift: -0.04, w: 0.95, brow: -0.006, tilt: 0.06, lean: 0.08, g: ["relaxed", "talk_open"] }, whisper: { e: 0.5, lift: 0, w: 0.85, brow: 0.01, tilt: 0, lean: 0.08, g: ["whisper", "finger_up"] }, shout: { e: 1.5, lift: -0.02, w: 1.15, brow: 0.01, tilt: -0.08, lean: 0.08, g: ["shout", "wide_open", "point"] },
};
// the face that comes with a mood: [normal phrase, phrase that ends in !]. Eyes and brows only, the mouth stays with the words
const MOOD_FACE: Partial<Record<SpeechMood, [string, string]>> = { happy: ["curious", "delighted"], excited: ["excited", "delighted"], sad: ["sad", "crushed"], angry: ["angry", "furious"], scared: ["nervous", "panicked"], sly: ["smug", "mischief"], tired: ["exhausted", "exhausted"], whisper: ["suspicious", "side_eye"], shout: ["angry", "shouting"] };
const keyedExpr = (tr: ActorTrack, t: number) => { let e: string | undefined; for (const k of tr.keys) if (k.t <= t && k.expr !== undefined) e = k.expr as string; return e; };
// a word that names its own gesture beats the mood list
const SAY: [RegExp, ArmPreset][] = [[/^(no|never|stop|don't|wait|nobody|enough)$/, "stop_palm"], [/^(i|me|my|myself|mine|i'm|i've)$/, "point_self"], [/^(you|your|you're|yours)$/, "point"], [/^(one|first|once|single|1)$/, "finger_up"], [/^(two|second|twice|both|2)$/, "count_two"], [/^(three|third|3)$/, "count_three"], [/^(huge|big|biggest|massive|everything|everyone|whole|giant|world|all)$/, "wide_open"], [/^(tiny|small|smallest|little|bit|thin)$/, "pinch_small"], [/^(think|idea|maybe|wonder|guess|probably|hmm)$/, "chin_think"], [/^(up|sky|above|high|higher|top)$/, "point_up"], [/^(down|under|below|floor|ground)$/, "point_down"], [/^(love|heart|feel|friend|friends|sorry)$/, "heart_chest"], [/^(perfect|exactly)$/, "ok_sign"], [/^(great|good|awesome|yes|yeah)$/, "thumbs_up"], [/^(behind|back|ago)$/, "point_back"], [/^(please|beg)$/, "beg"], [/^(look|there|that|here)$/, "present_side"]];
/** arm preset per phrase and the moment it must arrive: the hand lands ON the stressed word */
export const gesturesOf = (sp: Speech3): { t0: number; hit: number; t1: number; arms: ArmPreset }[] => { const { ph } = readSpeech(sp.words, sp.stress), M = MOOD[sp.mood ?? "neutral"], out: { t0: number; hit: number; t1: number; arms: ArmPreset }[] = [];
  ph.forEach((p, i) => { if (p.b - p.a < 0.45) return; let g: ArmPreset | undefined, hit = p.hits[0]?.t ?? p.a + 0.15; for (const w of p.words) { const s = SAY.find(([re]) => re.test(core(w.w))); if (s && (p.hits.some((h) => Math.abs(h.t - w.t0) < 0.5) || p.words.length < 5)) { g = s[1]; hit = w.t0 + 0.05; break; } } if (!g) g = p.q ? "shrug" : hash(i * 5.7 + p.words.length) < 0.3 ? undefined : M.g[i % M.g.length]; if (!g || g === "relaxed") return; const prev = out[out.length - 1], t0 = Math.max(p.a - 0.12, hit - 0.2); if (prev && t0 - prev.hit < 0.5) return; out.push({ t0, hit, t1: Math.max(hit + 0.5, p.b + 0.1), arms: g }); });
  out.forEach((g, i) => { const n = out[i + 1]; if (n && n.t0 - g.t1 < 0.45) g.t1 = n.t0; }); return out; }; // no arm drop between two close gestures

const GC = new WeakMap<SpeechWord[], ReturnType<typeof gesturesOf>>();
/** mouth at time t (exported for close-up inserts and mouth-only shots) */
export function mouthAt(sp: Speech3, t: number): MouthP {
  const { ph, seq } = readSpeech(sp.words, sp.stress), M = MOOD[sp.mood ?? "neutral"], en = sp.energy ?? M.e, q = Math.floor((t + (sp.lead ?? 0.045)) * 30 + 0.5) / 30, restM: MouthP = { ...MOUTH_REST, lift: MOUTH_REST.lift + M.lift }, tone = (v: V, k: number): MouthP => { const m = VISEME3[v]; return v === "rest" ? restM : { ...m, w: m.w * M.w, h: m.h * (v === "FV" || v === "TD" ? 1 : lerp(1, en * k, 0.85)), lift: m.lift + M.lift * 0.8 }; };
  let i = -1; for (let j = 0; j < seq.length && seq[j].t0 <= q; j++) i = j; const nx = seq[i + 1]; if (i < 0 || q > seq[i].t1 + 0.09) { if (nx && nx.t0 - q < 0.1 && ph.some((p) => Math.abs(p.a - nx.t0) < 0.01)) return mixMouth(restM, { ...VISEME3.TD, h: 0.09 }, 1 - (nx.t0 - q) / 0.1); return restM; } // a small breath opens the mouth 3 f before a phrase
  const c = seq[i]; if (q > c.t1) { const gap = nx ? nx.t0 - c.t1 : 1; if (gap < 0.09) return tone(c.v, c.k); return mixMouth(tone(c.v, c.k), restM, smooth((q - c.t1) / 0.075)); }
  const p = i ? seq[i - 1] : null, from = p && c.t0 - p.t1 < 0.12 ? tone(p.v, p.k) : restM, d = c.v === "MBP" || (p && p.v === "MBP") ? 0.034 : Math.min(0.07, (c.t1 - c.t0) * 0.55); return mixMouth(from, tone(c.v, c.k), smooth((q - c.t0 + 0.017) / d)); // lips snap shut and pop open in 1 f, the rest glides 2 f
}
export function applySpeech(tr: ActorTrack, t: number, s: ActorState, armsFree: boolean) {
  const sp = tr.speech!, { ph } = readSpeech(sp.words, sp.stress), M = MOOD[sp.mood ?? "neutral"], en = sp.energy ?? M.e, p = s.pose; if (!ph.length) return; let f = { ...p.face };
  const MF = sp.face === false ? undefined : MOOD_FACE[sp.mood ?? "neutral"], ke = MF && keyedExpr(tr, t), a0 = ph[0].a - 0.14, b0 = ph[ph.length - 1].b + 0.7, own = !!MF && (ke === undefined || ke === "calm") && t >= a0 && t < b0;
  if (own) { // swaps on a blink: calm -> mood face just before the first word, stronger face on a loud phrase, back 0.7 s after the last word
    let j = 0; for (let i = 0; i < ph.length; i++) if (t >= ph[i].a - 0.14) j = i; const swap = [a0, b0, ...ph.map((x, i) => (i && x.loud !== ph[i - 1].loud ? x.a - 0.14 : -9))], bl = Math.max(0, ...swap.map((x) => 1 - Math.abs(t - x) / 0.07));
    const e = EXPR[MF![ph[j].loud ? 1 : 0]]; f = { ...face(e), look: e.look ?? f.look, blink: Math.max(f.blink, bl), mouth: "para", mouthP: { ...MOUTH_REST, lift: MOUTH_REST.lift + M.lift }, open: 0 }; }
  const cur = ph.find((x) => t >= x.a - 0.1 && t <= x.b + 0.12), on = cur ? smooth((t - cur.a + 0.1) / 0.12) * smooth((cur.b + 0.12 - t) / 0.12) : 0, near = ph.some((x) => t > x.a - 0.35 && t < x.b + 0.3);
  if (sp.mouth !== false && near) { f.mouth = "para"; f.mouthP = mouthAt(sp, t); f.open = 0; }
  let pop = 0, dip = 0, bodyK = 0; for (const x of ph) for (const h of x.hits) { const q = t - h.t; if (q > -0.15 && q < 0.8) { pop = Math.max(pop, h.k * (q < 0 ? smooth((q + 0.1) / 0.1) : 1 - smooth((q - 0.17) / 0.3))); dip += h.k * (q < -0.13 ? 0 : q < 0 ? -0.35 * Math.sin((Math.PI * (q + 0.13)) / 0.13) : Math.exp(-q * 7) * Math.sin(Math.min(Math.PI, q * 11))); bodyK += h.k * (q < 0 ? 0 : Math.exp(-q * 5) * smooth(q / 0.08)); } } // up a little before the word, down ON it
  pop *= Math.min(1.2, en); const calm = f.eyes === "wide_glossy" || f.eyes === "half_lid"; const br = (b: typeof f.browA, k: number) => ({ h: b.h + on * M.brow + 0.045 * pop * k, tilt: b.tilt + on * M.tilt, arch: b.arch + 0.12 * pop }); f.browA = br(f.browA, 1); f.browB = br(f.browB, cur?.q ? 1.5 : 0.85); if (calm && f.eyes === "half_lid") f.lid = Math.max(0.12, f.lid - 0.13 * pop);
  for (let i = 0; i < ph.length; i++) { const gap = (ph[i + 1]?.a ?? 1e9) - ph[i].b, q = (t - ph[i].b - 0.05) / 0.17; if (gap > 0.22 && q >= 0 && q <= 1 && f.eyes !== "happy_arc" && f.eyes !== "closed_soft") f.blink = Math.max(f.blink, q < 0.35 ? q / 0.35 : q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4); } // blink in the pause, never on the key word
  p.face = f; const Q = cur?.q ? 0.1 * smooth((t - cur.b + 0.35) / 0.3) * on : 0, sway = cur ? 0.02 * Math.sin(2 * Math.PI * 0.45 * (t - cur.a)) * on : 0;
  p.head = { tilt: p.head.tilt + 0.085 * dip * en - Q + sway, dy: p.head.dy - 0.009 * dip * en }; p.lean += (M.lean + 0.028 * bodyK * en) * on; p.hipDrop += 0.006 * Math.max(0, dip) * en; p.follow = { hair: p.follow.hair + 0.12 * dip, tail: p.follow.tail + 0.16 * dip };
  if (sp.gestures === false || !armsFree) return; let G = GC.get(sp.words); if (!G) { G = gesturesOf(sp); GC.set(sp.words, G); } const gi = G.findIndex((g) => t >= g.t0 && t < g.t1 + 0.3); if (gi < 0) return; const g = G[gi], prev = G[gi - 1], front = p.view === "front", chained = prev && Math.abs(prev.t1 - g.t0) < 1e-6;
  const inn = clamp01((t - g.t0) / Math.max(0.12, g.hit - g.t0)), w = easeOutBack(inn, 1.3) * (1 - smooth((t - g.t1) / 0.27)), base = chained && inn < 1 ? armPoseOf(prev.arms, front) : [p.armNear, p.armFar], to = armPoseOf(g.arms, front), mix = (a: ArmPose, b: ArmPose): ArmPose => ({ ...(w < 0.45 ? a : b), hand: [lerp(a.hand[0], b.hand[0], w), lerp(a.hand[1], b.hand[1], w) + 0.02 * Math.sin(Math.PI * clamp01(w)) - 0.014 * dip * en], rot: lerp(a.rot ?? 0, b.rot ?? 0, w) + 0.12 * dip, soft: lerp(a.soft ?? 0, b.soft ?? 0, clamp01(w)) });
  p.armNear = mix(base[0], to[0]); p.armFar = mix(base[1], to[1]);
}

// ---------- everyone else ----------
/** keys for a silent listener: eyes on the speaker, small nods at phrase ends, a blink per pause, then a held reaction after the key line */
export function listenKeys(words: SpeechWord[], o: { look?: [number, number]; expr?: string; react?: string; reactAt?: number; seed?: number } = {}): ActorKey[] {
  const { ph } = readSpeech(words), out: ActorKey[] = [{ t: 0, expr: o.expr ?? "calm", look: o.look ?? [0.7, 0], tilt: 0 }]; ph.forEach((p, i) => { if (hash((o.seed ?? 3) + i * 2.3) < 0.45 && p.b - p.a > 0.8) out.push({ t: p.b - 0.05, tilt: 0.09, tr: 0.13 }, { t: p.b + 0.13, tilt: 0, tr: 0.2 }); }); const last = ph[ph.length - 1]; if (o.react && last) out.push({ t: o.reactAt ?? last.b + 0.13, expr: o.react, tilt: -0.05, tr: 0.17 }); return out.sort((a, b) => a.t - b.t); }
/** one voice file, several speakers: [{ id, from, to, mood }] (seconds in the file) -> Speech3 per actor, times from `zero` */
export const castSpeech = (words: SpeechWord[], lines: { id: string; from: number; to: number; mood?: SpeechMood; stress?: string[] }[], zero = 0): Record<string, Speech3> => { const out: Record<string, Speech3> = {}; for (const l of lines) { const w = cutSpeech(words, l.from, l.to, zero); if (out[l.id]) out[l.id] = { ...out[l.id], words: [...out[l.id].words, ...w], stress: [...(out[l.id].stress ?? []), ...(l.stress ?? [])] }; else out[l.id] = { words: w, mood: l.mood, stress: l.stress }; } return out; };
/** cut points that never split a word: the pauses, best first (for shot changes on the voice) */
export const cutPoints = (words: SpeechWord[], minShot = 0.9): number[] => { const { ph } = readSpeech(words), out: number[] = []; for (const p of ph) if (!out.length || p.a - out[out.length - 1] >= minShot) out.push(Math.max(0, p.a - 0.07)); return out; };
/** punch-in moments: the strongest word of every phrase over the threshold (zoom, cutaway, label or sound lands here) */
export const accents = (words: SpeechWord[], min = 0.9, stress?: string[]): Beat3[] => readSpeech(words, stress).ph.flatMap((p) => p.hits.filter((h) => h.k >= min));
