// Pure geometry of the moving Act 3 props (no React, no WebGL): shared by the items, the overlays that point at them, the act
// manifests and the node-side probes, so a pointer, a sound and a check all use the numbers the picture is drawn with.
import { pathAt, PathKey } from "./performance";
import { clamp01, keyedNum, lerp, smooth } from "./motion";
import type { V3 } from "./runtime";

export const VOLCANO = { h: 1.83, base: 0.52, r: 0.8 };              // cone height 6 ft, cart top height, base radius
export const RAMP3 = { len: 0.66, hi: 0.12, lo: 0.03 };              // Sam's magnet ramp: length, height of its two ends
export const rampTop = (u: number) => lerp(RAMP3.hi, RAMP3.lo, u);
/** tip of the glider's red nose, dropped onto the front face of the magnet ramp; `run` = metres travelled, dy = below the deck edge */
export const gliderNose = (at: V3, run: number, dy = 0.018): V3 => { const s = 0.1 + run + 0.077; return [at[0] - RAMP3.len / 2 + s, at[1] + rampTop(s / RAMP3.len) - dy, at[2] + 0.112]; };

export type KnockSpec = { at: V3; dir: number; drop: number; hit: number; go: number };
/** the knocked bucket at t: ang (rad about its far bottom edge, + = toward `dir`), piv (that edge in the world); ends exactly in the rest pose of the "bucket" item */
export const bucketPose = (s: KnockSpec, t: number) => {
  const T = t - s.hit, G = t - s.go, c = Math.cos(s.dir), n = Math.sin(s.dir);
  const rock = T <= 0 ? 0 : 0.36 * (1 - Math.exp(-T / 0.035)) * Math.exp(-0.95 * T) * Math.sin(2 * Math.PI * 0.95 * T);          // the knock: a hard rock, dying out
  const creep = 0.3 * smooth((T - 1.5) / Math.max(0.5, s.go - s.hit - 1.5)) + (T > 1.5 && G < 0 ? 0.03 * Math.sin(T * 7) : 0);      // the mix sloshes to the far side: it leans out and teeters
  const q = clamp01(G / 0.66), tau = G - 0.7, land = tau > 0 ? 0.13 * Math.exp(-7 * tau) * Math.sin(tau * 22) : 0;
  const ang = G < 0 ? rock + creep : lerp(rock + creep, 1.62, q * q) - land, slide = smooth((G - 0.3) / 0.4), fall = clamp01((G - 0.38) / 0.32), hop = tau > 0 ? 0.035 * Math.exp(-9 * tau) * Math.abs(Math.sin(tau * 16)) : 0;
  const off = 0.2 + 0.46 * slide; return { ang, fall, piv: [s.at[0] + c * off, s.at[1] - s.drop * fall * fall + hop, s.at[2] - n * off] as V3, level: 0.3 * (1 - smooth((G - 0.42) / 0.75)) };
};
/** a point of the bucket (metres from its base centre: x toward `dir`, y up) in the world */
export const bucketPoint = (s: KnockSpec, t: number, lx: number, ly: number): V3 => { const p = bucketPose(s, t), X = lx - 0.2, x = X * Math.cos(p.ang) + ly * Math.sin(p.ang), y = -X * Math.sin(p.ang) + ly * Math.cos(p.ang); return [p.piv[0] + Math.cos(s.dir) * x, p.piv[1] + y, p.piv[2] - Math.sin(s.dir) * x]; };
/** centre of the far lip and the direction the mouth points */
export const bucketMouth = (s: KnockSpec, t: number) => { const a = bucketPose(s, t).ang; return { p: bucketPoint(s, t, 0.2, 0.35), ax: [Math.cos(s.dir) * Math.sin(a), Math.cos(a), -Math.sin(s.dir) * Math.sin(a)] as V3 }; };

/** crater of the cart-borne volcano in the world (same maths as the "volcano" item, without its rattle) */
export const craterAt = (path: PathKey[], tipK: { t: number; v: number; tr?: number }[] | undefined, tip: number, t: number): V3 => { const p = pathAt(path, t), a = tipK ? keyedNum(tipK, t) : tip, y = VOLCANO.base + VOLCANO.h; return [p[0] + 0.74 - 0.74 * Math.cos(a) + y * Math.sin(a), p[1] + y * Math.cos(a) + 0.74 * Math.sin(a), p[2]]; };
