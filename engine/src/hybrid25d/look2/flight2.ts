// Look v2 camera: one shot, several stops. Every stop is a framing with its own arrival time, flight time, curve, roll and a slow creep after it lands.
// The next flight starts where the creep has got to, so there is no snap. Result: a plain CamTrack with one key per frame (like flow3.ts), so every check still works.
import type { CamKey, CamTrack, V3 } from "../runtime";
import { bake } from "../flow3";
import { ease2 } from "./motion2";
import type { Ease2 } from "./motion2";

export type Stop2 = { name?: string;          // for timing.txt
  t: number;                                  // arrival (s). The first stop is where the shot starts
  move?: number;                              // flight time (s), default the whole way from the stop before
  ease?: Ease2; pos: V3; look?: V3; yaw?: number; pitch?: number; // look point, or a direction in rad (yaw 0 = towards -z, + = to the right)
  roll?: number; fov?: number; creep?: number /* m/s forward after the arrival */; via?: V3 /* control point of the way here */ };
type Pt = { pos: V3; yaw: number; pitch: number; dist: number; roll: number; fov: number };
const PI2 = Math.PI * 2, mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** the short way round, like IEEE remainder(dy, 2 PI) */
export const arc2pi = (dy: number) => dy - PI2 * Math.round(dy / PI2);
const dirOf = (yaw: number, pitch: number): V3 => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
const ptOf = (s: Stop2): Pt => { let { yaw = 0, pitch = 0 } = s, dist = 4; if (s.look) { const d = s.look.map((v, i) => v - s.pos[i]), h = Math.hypot(d[0], d[2]); dist = Math.hypot(h, d[1]) || 1; yaw = Math.atan2(d[0], -d[2]); pitch = Math.atan2(d[1], h); } return { pos: s.pos, yaw, pitch, dist, roll: s.roll ?? 0, fov: s.fov ?? 38 }; };
const crept = (p: Pt, m: number): Pt => { const d = dirOf(p.yaw, p.pitch); return { ...p, pos: [p.pos[0] + d[0] * m, p.pos[1] + d[1] * m, p.pos[2] + d[2] * m], dist: Math.max(0.3, p.dist - m) }; };
const keyOf = (p: Pt): CamKey => { const d = dirOf(p.yaw, p.pitch); return { pos: p.pos, look: [p.pos[0] + d[0] * p.dist, p.pos[1] + d[1] * p.dist, p.pos[2] + d[2] * p.dist], fov: p.fov, ...(p.roll ? { roll: p.roll } : {}) }; };

/** camera at second t */
export const flightAt = (stops: Stop2[], t: number): CamKey => keyOf(prepare(stops)(t));
const prepare = (stops: Stop2[]) => { const S = [...stops].sort((a, b) => a.t - b.t), P = S.map(ptOf), t0 = S.map((s, i) => (i ? Math.max(S[i - 1].t, s.t - (s.move ?? s.t - S[i - 1].t)) : -1e9)); // the flight never starts before the last one has landed
  const leave = P.map((p, i) => (i < S.length - 1 ? crept(p, (S[i].creep ?? 0) * Math.max(0, t0[i + 1] - S[i].t)) : p)); // where the creep has got to when the next flight starts
  return (t: number): Pt => { let i = 0; while (i < S.length - 1 && t >= t0[i + 1]) i++; const s = S[i]; if (!i || t >= s.t) return crept(P[i], (s.creep ?? 0) * Math.max(0, t - s.t));
    const A = leave[i - 1], B = P[i], u = ease2(s.ease, (t - t0[i]) / Math.max(1e-3, s.t - t0[i])), v = s.via, w = 1 - u;
    return { pos: [0, 1, 2].map((q) => (v ? w * w * A.pos[q] + 2 * u * w * v[q] + u * u * B.pos[q] : mix(A.pos[q], B.pos[q], u))) as V3, yaw: A.yaw + arc2pi(B.yaw - A.yaw) * u, pitch: mix(A.pitch, B.pitch, u), dist: mix(A.dist, B.dist, u), roll: mix(A.roll, B.roll, u), fov: mix(A.fov, B.fov, u) }; }; };
export const flight2 = (stops: Stop2[], dur: number): CamTrack => { const at = prepare(stops), n = Math.max(2, Math.round(dur * 30)); return bake(Array.from({ length: n }, (_, i) => keyOf(at(i / 30)))); };

// ---------- timing.txt: "shotName seconds [speed]", one line per stop, # = comment ----------
export type Timing2 = Record<string, { t: number; speed: number }>;
export const parseTiming = (txt: string): Timing2 => { const o: Timing2 = {}; for (const raw of txt.split(/\r?\n/)) { const l = raw.replace(/#.*/, "").trim(); if (!l) continue; const [name, s, k] = l.split(/\s+/), t = Number(s), speed = k === undefined ? 1 : Number(k); if (!name || !Number.isFinite(t) || !(speed > 0)) throw new Error(`timing.txt: "${raw}" is not "shotName seconds [speed]"`); o[name] = { t, speed }; } return o; };
/** stops with the arrival times of a timing file; speed 2 = the flight takes half as long. Stops without a line stay as they are */
export const retime = (stops: Stop2[], T: Timing2): Stop2[] => stops.map((s, i) => { const q = s.name ? T[s.name] : undefined; if (!q) return s; const move = s.move ?? (i ? s.t - stops[i - 1].t : undefined); return { ...s, t: q.t, ...(move !== undefined ? { move: move / q.speed } : {}) }; });
/** clock of one shot: seconds inside the shot, scaled by its speed */
export const localClock = (T: Timing2, name: string, t: number) => { const q = T[name]; return q ? (t - q.t) * q.speed : t; };
