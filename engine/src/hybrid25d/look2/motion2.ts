// Look v2 curves (opt-in, docs/look-v2-audit.md). u is clamped to 0..1; the *At helpers take seconds. motion.ts keeps the older curves: nothing there changes.
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const step2 = (a: number, b: number, x: number) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); }; // smoothstep, a > b allowed

export type Ease2 = "linear" | "out" | "in" | "snap" | "soft" | "smoother" | "back" | "inOut";
const E: Record<Ease2, (u: number) => number> = {
  linear: (u) => u,
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u ** 3,
  snap: (u) => 1 - (1 - u) ** 5,
  soft: (u) => u * u * (3 - 2 * u),
  smoother: (u) => u ** 3 * (u * (6 * u - 15) + 10),
  back: (u) => { const v = u - 1; return 1 + 2.9 * v ** 3 + 1.9 * v * v; },
  inOut: (u) => { const p = u ** 0.85; return p * p * (3 - 2 * p); },
};
export const EASES2 = Object.keys(E) as Ease2[];
export const ease2 = (name: Ease2 | undefined, u: number) => (E[name ?? "inOut"] ?? E.inOut)(c01(u));

const POP = 0.067;
/** a pop: there in 2 frames, then a ringing overshoot. 0 before, settles on 1 */
export const popAt = (t: number) => (t <= 0 ? 0 : t < POP ? E.out(t / POP) : 1 + 1.25 * Math.exp(-11 * (t - POP)) * Math.sin(18 * (t - POP)));
/** height of the head pop in head heights: 6.2 of the 200 units of a head at pop 1 */
export const HEAD_POP = 6.2 / 200;
/** eyes dart somewhere and come back, 0.28 s */
export const dartAt = (t: number) => step2(0, 0.05, t) * (1 - step2(0.21, 0.28, t));
/** the hard blink: closed for 2 frames, half open for 1 */
export const blink2 = (t: number) => (t < 0 ? 0 : t < 0.0666 ? 1 : t < 0.0999 ? 0.5 : 0);
/** the soft blink of the automatic blinks: 4 frames, 0.55, 1, 1, 0.5 */
export const softBlink = (t: number) => (t < 0 || t >= 0.134 ? 0 : t < 1 / 30 ? 0.55 : t < 0.1 ? 1 : 0.5);
/** a settle that rings after an arrival: factor on the way done, `late` = seconds since the arrival */
export const settle2 = (late: number, bounce: number, settle = 0.06) => (late <= 0 || late >= 0.6 ? 1 : 1 + settle * bounce * Math.exp(-8 * late) * Math.sin(20 * late));

export const FLASH2 = [1, 0.62, 0.34, 0.15, 0.05] as const;
/** white flash after a hit at `t0`: 5 frames at 30 fps */
export const flash2 = (t: number, t0: number) => FLASH2[Math.floor((t - t0) * 30 + 1e-4)] ?? 0;
