// Hybrid25D acting 3: what keeps a flat character from looking like a machine. Used by the fluid layer (fluid3.ts) only, so older episodes never see it.
// Measured on the version before (node scripts/h25-acting-check.mjs): blinks came like a clock, the standing body repeated the same sine wave, both hands moved as twins,
// every step of a walk was the same drawing, every phrase had a gesture and 3 of 4 body parts jumped on every stressed word. The parts here replace those loops:
//   drift    movement without a beat: random targets at uneven times, with small rests      balance  weight on one leg, a real shift every 2-5 s, shoulders answer the hips
//   breath   every breath has its own length and depth, breathing out takes longer            blinks   uneven pauses, some double blinks          glance   eyes rest on a point, then jump
// Everything is a pure function of (time, seed): any frame renders alone.
import { clamp01, hash, lerp, smooth, anticipate } from "./motion";

/** -1..1, smooth, never repeats: a new random target about every `every` seconds plus a faster, smaller layer */
export const drift = (t: number, seed: number, every = 1.7): number => { const one = (e: number, s: number) => { const q = t / e + 50, k = Math.floor(q), at = (i: number) => i + 0.62 * (hash(i * 1.31 + s) - 0.5), v = (i: number) => 2 * hash(i * 2.17 + s * 1.7) - 1, i = q < at(k) ? k - 1 : q >= at(k + 1) ? k + 1 : k; return lerp(v(i), v(i + 1), smooth((q - at(i)) / (at(i + 1) - at(i)))); }; return 0.74 * one(every, seed) + 0.26 * one(every * 0.41, seed + 7.7); };

type Ev = { t: number; v: number; d: number }; const LISTS = new Map<string, Ev[]>();
/** events at uneven times, made once per seed and kept (long enough for any shot) */
const list = (key: string, make: () => Ev[]) => { let l = LISTS.get(key); if (!l) { l = make(); if (LISTS.size > 4000) LISTS.clear(); LISTS.set(key, l); } return l; };
const LONG = 90;
const lastOf = (l: Ev[], t: number) => { let i = -1; for (let j = 0; j < l.length && l[j].t <= t; j++) i = j; return i; };

/** which leg carries the body: -1 .. 1. Rests on one side, then shifts in about half a second with a small wind-up and a settle */
export const balance = (t: number, seed: number): number => { const l = list(`b${seed}`, () => { const o: Ev[] = []; let q = 0.35 + 1.7 * hash(seed + 1.1), s = hash(seed + 2.2) < 0.5 ? -1 : 1, v = s * (0.5 + 0.5 * hash(seed + 3)); o.push({ t: -9, v, d: 0.5 }); for (let i = 0; q < LONG; i++) { const h = hash(seed + i * 3.3), stay = h < 0.22; s = stay ? s : -s; v = s * (0.45 + 0.55 * hash(seed + i * 5.9)); o.push({ t: q, v, d: 0.5 + 0.35 * hash(seed + i * 7.1) }); q += 1.8 + 3.6 * Math.pow(hash(seed + i * 9.7), 1.5); } return o; });
  const i = lastOf(l, t), a = l[Math.max(0, i - 1)].v, b = l[i]; return lerp(a, b.v, anticipate((t - b.t) / b.d, 0.08, 0.22, 0.05)); };

/** 0 = empty, 1 = full. In 38 %, out 47 %, a short pause; no two breaths alike */
export const breath = (t: number, seed: number, rate = 1): number => { const l = list(`r${seed}|${rate}`, () => { const o: Ev[] = []; let q = -4 * hash(seed + 4.4); for (let i = 0; q < LONG; i++) { const d = (3.0 + 1.7 * hash(seed + i * 2.9)) / rate; o.push({ t: q, v: 0.72 + 0.42 * hash(seed + i * 6.1), d }); q += d; } return o; });
  const b = l[Math.max(0, lastOf(l, t))], u = (t - b.t) / b.d; return b.v * (u < 0.38 ? smooth(u / 0.38) : 1 - smooth((u - 0.38) / 0.47)); };

/** lid 0..1. Pauses of 1 to 7 s, one in seven is a double blink; shut in 2 frames, open again in 3-4 */
export const lidAt = (t: number, t0: number, d = 0.19) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : u < 0.34 ? smooth(u / 0.3) : u < 0.5 ? 1 : 1 - smooth((u - 0.5) / 0.5); };
export const blinks = (t: number, seed: number, slow = 1, skip?: (at: number) => boolean): number => { const l = list(`k${seed}|${slow}`, () => { const o: Ev[] = []; let q = 0.3 + 2.4 * hash(seed + 5.5); for (let i = 0; q < LONG; i++) { const d = 0.165 + 0.07 * hash(seed + i * 4.3); o.push({ t: q, v: 1, d }); if (hash(seed + i * 8.9) < 0.15) o.push({ t: q + d + 0.05 + 0.06 * hash(seed + i), v: 1, d: 0.15 }); q += (1.0 + 6.2 * Math.pow(hash(seed + i * 12.7), 1.9)) * slow; } return o; });
  let v = 0; for (const b of l) { if (b.t > t) break; if (t - b.t < b.d && !skip?.(b.t)) v = Math.max(v, lidAt(t, b.t, b.d)); } return v; };

/** where resting eyes point (added to the look): they stay on a point 0.5-3 s, then jump; half of the time back to the middle */
export const glance = (t: number, seed: number): [number, number] => { const l = list(`g${seed}`, () => { const o: Ev[] = [{ t: -9, v: 0, d: 0 }]; let q = 0.4 + 1.4 * hash(seed + 6.6); for (let i = 0; q < LONG; i++) { const home = hash(seed + i * 1.9) < 0.5, x = home ? 0 : (hash(seed + i * 3.7) < 0.5 ? -1 : 1) * (0.13 + 0.2 * hash(seed + i * 5.1)); o.push({ t: q, v: x, d: home ? 0 : -0.12 + 0.24 * hash(seed + i * 7.9) }); q += 0.5 + 2.5 * Math.pow(hash(seed + i * 11.3), 1.6); } return o; });
  const b = l[Math.max(0, lastOf(l, t))]; return [b.v, b.d]; };

/** one step is never the copy of the step before: size of the arm swing for gait phase `ph` (strides), near and far arm on their own */
export const stepVary = (ph: number, seed: number, far = false) => (far ? 0.88 : 1.04) * (1 + 0.34 * drift(ph, seed + (far ? 31 : 17), 0.8));

/** gestures that are free in the air: the second hand comes later and smaller. All others touch something (hips, face, wheel, each other) and stay exact */
export const FREE_ARMS = new Set(["talk_open", "talk_both", "present_side", "wide_open", "shrug", "stop_palm", "fists_up", "fists_down", "victory", "offer", "flail", "balance", "shout", "count_two", "count_three", "thumbs_up", "finger_up", "point", "point_up", "wave"]);
/** how the two hands of a gesture differ: which one leads, how late the other is (s), how big it gets */
export const twoHands = (seed: number, free: boolean) => { const lead = hash(seed + 0.7) < 0.62 ? "near" : "far", lag = free ? 0.07 + 0.08 * hash(seed + 1.9) : 0.03, size = free ? 0.78 + 0.16 * hash(seed + 2.7) : 1; return { near: lead === "near" ? { lag: 0, size: 1 } : { lag, size }, far: lead === "far" ? { lag: 0, size: 1 } : { lag, size } }; };
export { clamp01 };
