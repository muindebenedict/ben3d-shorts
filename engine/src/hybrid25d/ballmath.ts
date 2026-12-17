import * as THREE from "three";
import type { BallFlight } from "./showcase";
import type { V3 } from "./runtime";
// ball in flight: parabola (quadratic bezier in y, linear in x/z) to just above the rim, drop through the net, then damped
// floor bounces. Returns the centre + a vertical squash (0.84 on each floor contact) and the swish time for the rim shake.
export const ballAt = (b: BallFlight, t: number): { p: V3; sq: number } | null => {
  const u = (t - b.t) / b.dur; if (u < 0) return null;
  if (u <= 1) { const cy = 2 * b.apex - (b.from[1] + b.to[1]) / 2, i = 1 - u;
    return { p: [THREE.MathUtils.lerp(b.from[0], b.to[0], u), i * i * b.from[1] + 2 * i * u * cy + u * u * b.to[1], THREE.MathUtils.lerp(b.from[2], b.to[2], u)], sq: 1 }; }
  let s = t - b.t - b.dur; const fx = (k: number): [number, number] => [THREE.MathUtils.lerp(b.to[0], b.floor[0], k), THREE.MathUtils.lerp(b.to[2], b.floor[2], k)];
  const tf = (-0.6 + Math.sqrt(0.36 + 4 * 4.9 * (b.to[1] - b.floor[1]))) / (2 * 4.9); // fall time with v0 = -0.6 m/s
  // floor contact: stretch on the way in, 0.82 squash on the contact frame, 1.07 stretch on the rebound frame, then round
  const contactSq = (dt: number, n: number) => (n > 1 ? 1 : dt > -0.017 && dt <= 0.017 ? 0.82 : dt > 0.017 && dt <= 0.05 ? 1.07 : dt > -0.05 && dt <= -0.017 ? 1.05 : 1);
  if (s < tf) { const [x, z] = fx(s / tf * 0.8); return { p: [x, b.to[1] - 0.6 * s - 4.9 * s * s, z], sq: contactSq(s - tf, 0) }; }
  s -= tf; let h = 0.55, d = Math.sqrt(8 * h / 9.8), k0 = 0.8;
  for (let n = 0; n < 4; n++) { if (s < d) { const v = s / d; const [x, z] = fx(Math.min(1.25, k0 + 0.12 * v)); return { p: [x, b.floor[1] + 4 * h * v * (1 - v), z], sq: s < d / 2 ? contactSq(s, n) : contactSq(s - d, n + 1) }; } s -= d; k0 += 0.12; h *= 0.35; d = Math.sqrt(8 * h / 9.8); }
  const [x, z] = fx(1.25); return { p: [x, b.floor[1], z], sq: 1 };
};
