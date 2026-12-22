// Fluid motion layer (opt-in: <Hybrid25DStage fluid>). resolveActor gives the POSES; this layer gives the MOTION between them, from the
// animation principles: anticipation, follow-through and overlap, arcs, drag, moving holds, squash on a change of mood, real turns.
// How: every channel of the raw pose is sampled at 30 fps and passed through a damped spring with a small opposite dip in front of it
// (anticipation). Each body part has its own spring and delay, so hips, chest, head, hands and hair never start or stop together.
// Feet, hip height and the path stay raw: a planted foot can never slide. Pure function of (track, t): any frame renders alone.
// Nothing here runs without the flag, so older episodes keep every pixel.
import type { ActorTrack, ActorState, ResolveOpts } from "./performance";
import { resolveActor } from "./performance";
import type { CastDef, Pose2D, ArmPose } from "./rig2d";
import { viewK, WORLD_FIG_H } from "./metrics";
import { lerp } from "./motion";

const DT = 1 / 30, PI = Math.PI;
/** f = spring speed (Hz), z = damping (lower = more overshoot), a = anticipation (share of the move that first goes the other way), d = delay (s) */
export type Spring = { f: number; z: number; a: number; d: number };
export const FLUID: Record<"hip" | "chest" | "head" | "drag" | "handX" | "handY" | "wrist" | "squash", Spring> = {
  hip: { f: 4.4, z: 0.78, a: 0.07, d: 0 },
  chest: { f: 3.7, z: 0.62, a: 0.1, d: 0.03 },
  head: { f: 4.1, z: 0.58, a: 0.1, d: 0.012 },
  drag: { f: 2.9, z: 0.5, a: 0, d: 0.075 },     // what hangs on the body: head weight, hair, strings
  handX: { f: 4.3, z: 0.6, a: 0.09, d: 0.05 },  // height leads, reach follows: the hand travels on an arc
  handY: { f: 4.3, z: 0.62, a: 0.1, d: 0.02 },
  wrist: { f: 4.2, z: 0.5, a: 0.05, d: 0.065 },
  squash: { f: 5.2, z: 0.42, a: 0, d: 0 },
};
/** part of a lean taken by the hips; the rest bends the spine (line of action) */
export const HIP_SHARE = 0.58, TURN_S = 0.14;

// ---------- kernels: weights for the samples around t ----------
type W = { n0: number; w: number[] };
const KC = new Map<string, W>();
const kernel = (id: string, s: Spring, fr: number): W => { // fr = position of t between two samples (0..1)
  const key = `${id}|${s.d}|${fr.toFixed(3)}`, hit = KC.get(key); if (hit) return hit;
  const om = 2 * PI * s.f, wd = om * Math.sqrt(1 - s.z * s.z), n0 = -7, n1 = 24, h: number[] = [], g: number[] = []; let sh = 0, sg = 0;
  for (let i = n0; i <= n1; i++) { const tau = (i + fr) * DT - s.d, u = tau + 0.17, b = tau < 0 && u > 0 ? Math.sin((PI * u) / 0.17) ** 2 : 0, r = tau > 0 ? Math.exp(-s.z * om * tau) * Math.sin(wd * tau) : 0; h.push(r); g.push(b); sh += r; sg += b; }
  const w = h.map((x, i) => ((1 + s.a) * x) / sh - (sg > 0 ? (s.a * g[i]) / sg : 0)); if (!(sg > 0) && s.a) for (let i = 0; i < w.length; i++) w[i] /= 1 + s.a; const out = { n0, w }; KC.set(key, out); return out; };
const bump = (half: number, d: number, fr: number): W => { const key = `b|${half}|${d}|${fr.toFixed(3)}`, hit = KC.get(key); if (hit) return hit; const w: number[] = []; let s = 0; for (let i = -9; i <= 9; i++) { const tau = (i + fr) * DT - d, x = Math.abs(tau) < half ? 0.5 + 0.5 * Math.cos((PI * tau) / half) : 0; w.push(x); s += x; } const out = { n0: -9, w: w.map((x) => x / s) }; KC.set(key, out); return out; };

// ---------- samples of the raw pose, one list per track ----------
type S = { lean: number; tilt: number; dy: number; sy: number; hip: number; turn: number; htn: number; nx: number; ny: number; fx: number; fy: number; nr: number; fr: number; px: number; py: number; eyes: string; sq: boolean };
type Num = Exclude<keyof S, "eyes" | "sq">;
const shoulders = (def: CastDef, k: number) => { const w = def.P.shoulderW * (def.ws ?? 1) * (1 - 0.32 * k); return [lerp(-w, -0.55 * w, k) - 0.004, lerp(w, 0.75 * w, k) + 0.004] as const; };
const toBody = (def: CastDef, k: number, facing: number, a: ArmPose, near: boolean) => facing * (shoulders(def, k)[near ? 0 : 1] + (k < 0.2 && near ? -1 : 1) * a.hand[0]);   // hand x from the body centre, screen right = +
const toArm = (def: CastDef, k: number, facing: number, x: number, near: boolean) => (facing * x - shoulders(def, k)[near ? 0 : 1]) * (k < 0.2 && near ? -1 : 1);
const MEMO = new WeakMap<ActorTrack, { def: CastDef; m: Map<number, S> }>();
const sampler = (tr: ActorTrack, o: ResolveOpts, def: CastDef) => {
  let c = MEMO.get(tr); if (!c || c.def !== def) { c = { def, m: new Map() }; MEMO.set(tr, c); } const m = c.m, ro = { ...o, cam: undefined };
  const at = (n: number): S => { let s = m.get(n); if (s) return s;
    if (n < 0) { const a = at(0), b = at(-n), q = { ...a }; for (const k of Object.keys(a) as (keyof S)[]) if (typeof a[k] === "number") (q[k] as number) = 2 * (a[k] as number) - (b[k] as number); m.set(n, q); return q; } // before the shot: carry the motion on backwards
    const r = resolveActor(tr, n * DT, ro), p = r.pose, k = viewK(p.view), fc = p.facing;
    s = { lean: p.lean, tilt: p.head.tilt, dy: p.head.dy, sy: p.sy, hip: p.hipDrop, turn: fc * k, htn: fc * (p.headK ?? k), nx: toBody(def, k, fc, p.armNear, true), ny: p.armNear.hand[1], fx: toBody(def, k, fc, p.armFar, false), fy: p.armFar.hand[1], nr: p.armNear.rot ?? 0, fr: p.armFar.rot ?? 0, px: r.pos[0], py: r.pos[1], eyes: p.face.eyes, sq: !!p.headSq };
    m.set(n, s); return s; };
  return at; };

/** slow wandering -1..1 that never repeats inside a shot: breath, balance, a hand that is held up but alive */
export const wander = (t: number, seed: number, f = 0.32) => 0.6 * Math.sin(2 * PI * f * t + seed * 1.7) + 0.4 * Math.sin(2 * PI * f * 1.73 * t + seed * 3.1);
const seedOf = (id: string) => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h * 0.37; };
const lim = (x: number, a: number) => Math.max(-a, Math.min(a, x));
/** head squash on a change of mood: 3 frames down, stretch, settle (value = height scale at q frames after the change) */
const moodPop = (q: number) => { const K: [number, number][] = [[-3, 1], [-1, 0.94], [1, 1.06], [4, 0.985], [7, 1]]; for (let i = 0; i < K.length - 1; i++) if (q >= K[i][0] && q < K[i + 1][0]) { const u = (q - K[i][0]) / (K[i + 1][0] - K[i][0]); return lerp(K[i][1], K[i + 1][1], u * u * (3 - 2 * u)); } return 1; };

export function fluidActor(tr: ActorTrack, t: number, o: ResolveOpts, def: CastDef): ActorState {
  const out = resolveActor(tr, t, o), raw = out.pose, at = sampler(tr, o, def), n = Math.floor(t * 30 + 1e-4), fr = Math.max(0, t * 30 - n), sd = seedOf(tr.id) + (tr.seed ?? 0);
  const run = (k: W, ch: Num, shift = 0) => { let v = 0; for (let i = 0; i < k.w.length; i++) if (k.w[i]) v += k.w[i] * at(n - shift - (i + k.n0))[ch]; return v; };
  const f = (ch: Num, s: keyof typeof FLUID, extra = 0) => run(kernel(s + extra, extra ? { ...FLUID[s], d: FLUID[s].d + extra } : FLUID[s], fr), ch);
  const now = (ch: Num) => lerp(at(n)[ch], at(n + 1)[ch], fr);
  const p: Pose2D = { ...raw }, Hm = WORLD_FIG_H * (o.scale ?? 1), still = tr.mode !== "seated" && Math.abs(at(n + 1).px - at(n - 1).px) < 0.004, loose = raw.back ? 0.6 : 1;
  // turns: the head leads, the body follows, both pass through every angle in between (a flip passes through the front view)
  const turn = run(bump(TURN_S, 0.035, fr), "turn"), htn = run(bump(TURN_S * 0.85, -0.02, fr), "htn"), facing = (Math.abs(turn) < 0.02 ? raw.facing : Math.sign(turn)) as 1 | -1, k = Math.min(1, Math.abs(turn));
  p.facing = facing; p.bodyK = k; p.view = k < 0.2 ? "front" : k < 0.75 ? "three_quarter" : "side_profile"; p.headK = Math.min(1, Math.abs(htn)); p.headFlip = Math.abs(htn) > 0.02 && Math.sign(htn) !== facing ? true : undefined;
  // spine: hips first, chest a moment later; the difference is the curve of the back. A push of the ground (car, bump) tips the body
  const acc = tr.mode === "walk" || tr.mode === "run" ? 0 : lim((run(bump(0.2, 0.04, fr), "px") - 2 * run(bump(0.2, 0.04, fr), "px", 3) + run(bump(0.2, 0.04, fr), "px", 6)) / 0.01, 9);
  const sway = 0.013 * wander(t, sd, 0.27) * loose - 0.012 * acc * facing, hipL = HIP_SHARE * f("lean", "hip"), chestL = f("lean", "chest") + sway;
  // a stoop is a round back, not a tilted plank; coats and skirts hang from the hips and trail behind a run
  const st = def.stoop ?? 0, vx = facing * (now("px") - run(bump(0.2, 0.1, fr), "px")) / 0.1; p.lean = hipL - 0.7 * st; p.bend = lim(chestL - hipL + 0.7 * st, 0.75); p.hem = raw.hipDrop < 0.12 ? lim(0.9 * (hipL + 0.3 * st) + 0.7 * (f("lean", "hip", 0.1) - f("lean", "hip")) - 0.035 * vx, 0.5) : 0; if (still && raw.hipDrop < 0.12) p.hipX = 0.0075 * wander(t + 3, sd, 0.21);
  p.sy = lim(f("sy", "squash") - 1, 0.2) + 1;
  // head: own tilt early, its weight drags behind the chest and behind every rise and fall of the body
  const headOf = (e: number) => f("tilt", "head", e) + 0.62 * (f("lean", "drag", e) - f("lean", "chest", e)), headT = headOf(0) + 0.02 * wander(t, sd + 5, 0.31) * loose;
  p.head = { tilt: headT, dy: f("dy", "head") + 0.45 * (f("hip", "drag") - now("hip")) + lim(0.4 * ((now("py") - f("py", "drag")) / Hm), 0.03) + 0.0022 * wander(t, sd + 9, 0.4) };
  const e0 = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3].map((i) => n + i).find((i) => i > 0 && at(i).eyes !== at(i - 1).eyes); if (e0 !== undefined && !raw.headSq && !at(n).sq && !at(Math.max(0, n - 3)).sq && !at(n + 3).sq) { const s = moodPop(n + fr - e0); if (s !== 1) p.headSq = [1 + (1 - s) * 0.75, s]; }
  // hands: arcs, drag in the wrist, and a hold that keeps breathing
  const arm = (cur: ArmPose, near: boolean): ArmPose => { if (cur.shape === "pocket") return cur; const e = near ? 0 : 0.03, X = near ? "nx" : "fx", Y = near ? "ny" : "fy", x = f(X, "handX", e), y = f(Y, "handY", e), hold = raw.prop ? 0.5 : 1;
    const hand: [number, number] = [toArm(def, k, facing, x, near) + 0.006 * hold * wander(t, sd + (near ? 2 : 13), 0.36), y + 0.006 * hold * wander(t, sd + (near ? 6 : 17), 0.29)], vx = (x - f(X, "handX", e + 0.066)) * facing, vy = y - f(Y, "handY", e + 0.066);
    const L = Math.hypot(hand[0], hand[1]) || 1, side = (hand[0] * vy - hand[1] * vx * (k < 0.2 && near ? -1 : 1)) / L; // speed across the arm: the wrist trails it
    return { ...cur, hand, rot: f(near ? "nr" : "fr", "wrist", e) + lim((k < 0.2 && near ? -1 : 1) * side * 3.2, 0.55) }; };
  p.armNear = arm(raw.armNear, true); p.armFar = arm(raw.armFar, false);
  // hair, strings and tails: late for the head turn and the head tilt
  const whip = lim(2.6 * (headOf(0.08) - headOf(0)) + 1.1 * facing * (run(bump(TURN_S, 0.12, fr), "htn") - htn), 0.9); p.follow = { hair: raw.follow.hair + whip + 0.05 * wander(t, sd + 21, 0.5), tail: raw.follow.tail + 1.2 * whip + 0.07 * wander(t, sd + 27, 0.43) };
  return { ...out, pose: p };
}
