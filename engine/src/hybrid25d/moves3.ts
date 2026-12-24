// Hybrid25D motion library 3 (TOI study): 11 gaits and 47 timed body acts on an actor track. Additive: nothing here runs
// unless a track has `gait` or `acts`. Numbers are measured in frames at 30 fps (docs/studies/toi-2026-12.md):
// anticipation 3-4 f, the action 2-4 f, overshoot, a clear HOLD, then a soft return. Fast in, long hold, slow out.
import type { Pose2D, ArmPose, LegPose } from "./rig2d";
import type { ActorTrack, ActorState, ResolveOpts, ArmPreset } from "./performance";
import { pathAt, armPoseOf } from "./performance";
import { clamp01, lerp, smooth, easeOutBack, easeInOutCubic, frac, hash, F } from "./motion";
import { EXPR, face } from "./face2d";
import type { FaceFx } from "./face3";
import { WORLD_FIG_H } from "./metrics";
import { stepVary } from "./acting3";
import { STYLE } from "./style";

export type Gait3 = "stroll" | "jog" | "sprint" | "super_run" | "heavy" | "sneak" | "march" | "tiptoe" | "stagger" | "tired" | "waddle";
export type ActName = "take" | "flinch" | "dodge" | "push" | "pull" | "sudden_stop" | "slip" | "fall_back" | "fall_fwd" | "faint" | "trip" | "get_up" | "joy_jump" | "land" | "double_take" | "nod" | "shake_head" | "head_bob" | "laugh" | "sob" | "shiver" | "sneeze" | "yawn" | "gulp"
  | "bow" | "facepalm" | "think" | "celebrate" | "dance" | "sleep_sway" | "idle_shift" | "stomp" | "tap_foot" | "peek" | "recoil" | "punch" | "kick" | "throw" | "catch" | "look_around" | "pant" | "lean_in" | "float" | "ride_bounce" | "stretch" | "point_out" | "arms";
/** t start (s), d length (s), k strength 0..1.5, dir +1 / -1 along facing, keep = stay in the end pose, expr = face from the hit on (false = keep the keyed face), arms = preset for "arms" / overrides */
export type Act = { do: ActName; t: number; d?: number; k?: number; dir?: 1 | -1; keep?: boolean; expr?: string | false; arms?: ArmPreset };

// ---------- gaits ----------
type G = { stride: number; duty: number; cap: number; lift: number; lean: number; bob: number; drop: number; arm: "fists" | "swing" | "hang" | "back" | "keep"; amp: number; pitch?: number; sway?: number; fly?: number; head?: number };
export const GAITS3: Record<Gait3, G> = {
  stroll: { stride: 28, duty: 0.62, cap: 0.085, lift: 0.035, lean: -0.02, bob: 0.009, drop: 0.004, arm: "swing", amp: 0.8 },
  jog: { stride: 19, duty: 0.44, cap: 0.12, lift: 0.09, lean: 0.1, bob: 0.016, drop: 0.014, arm: "fists", amp: 0.75, fly: 0.022 },
  sprint: { stride: 15, duty: 0.32, cap: 0.19, lift: 0.17, lean: 0.2, bob: 0.014, drop: 0.022, arm: "fists", amp: 1.35, fly: 0.04 },
  super_run: { stride: 9, duty: 0.34, cap: 0.22, lift: 0.15, lean: 0.52, bob: 0.008, drop: 0.045, arm: "back", amp: 0.3, fly: 0.02 },
  heavy: { stride: 34, duty: 0.7, cap: 0.075, lift: 0.045, lean: 0.05, bob: 0.02, drop: 0.012, arm: "swing", amp: 0.7, sway: 0.05 },
  sneak: { stride: 40, duty: 0.6, cap: 0.11, lift: 0.12, lean: 0.3, bob: 0.018, drop: 0.055, arm: "keep", amp: 0.3, pitch: -0.35 },
  march: { stride: 26, duty: 0.52, cap: 0.1, lift: 0.13, lean: -0.05, bob: 0.012, drop: 0.004, arm: "swing", amp: 1.4 },
  tiptoe: { stride: 18, duty: 0.55, cap: 0.055, lift: 0.055, lean: 0.12, bob: 0.01, drop: 0.012, arm: "keep", amp: 0.3, pitch: -0.75 },
  stagger: { stride: 32, duty: 0.62, cap: 0.09, lift: 0.04, lean: 0.06, bob: 0.018, drop: 0.022, arm: "hang", amp: 0.8, sway: 0.16, head: 0.14 },
  tired: { stride: 36, duty: 0.68, cap: 0.07, lift: 0.018, lean: 0.22, bob: 0.016, drop: 0.016, arm: "hang", amp: 0.45, head: 0.2 },
  waddle: { stride: 20, duty: 0.6, cap: 0.05, lift: 0.03, lean: -0.06, bob: 0.01, drop: 0.012, arm: "swing", amp: 0.5, sway: 0.11 },
};
/** ground speed (m/s), measured inside the current path segment only: a window that reaches past the first key reads half the speed, and the first frame of a walk then draws a half-length stride */
const speed = (tr: ActorTrack, t: number) => { const P = tr.path; let i = -1; for (let j = 0; j < P.length; j++) if (P[j].t <= t) i = j; if (i < 0 || i >= P.length - 1) return 0; const t0 = Math.max(P[i].t, t - 0.02), t1 = Math.min(P[i + 1].t - 1e-6, t + 0.02), a = pathAt(P, t0), b = pathAt(P, t1); return Math.hypot(b[0] - a[0], b[2] - a[2]) / Math.max(1e-6, t1 - t0); };
/** height of a foot on its way from one spot to another (u 0..1): a foot that changes place leaves the ground, it never glides */
const hop = (from: number, to: number, u: number) => (u <= 0 || u >= 1 ? 0 : Math.min(0.045, 0.012 + Math.abs(to - from) * 0.25) * Math.sin(Math.PI * u) * clamp01(Math.abs(to - from) / 0.012));
const rateOf = (v: number, g: G, Hm: number) => (v < 0.04 ? 0 : Math.max(30 / g.stride, (v * g.duty) / (2 * g.cap * Hm)));
/** the speed (m/s) at which a gait looks natural: `steps` landings a second (default: the gait's own rhythm). A stroll pushed over a long path patters like a wind-up toy */
export const paceOf = (name: Gait3, o: { steps?: number; scale?: number } = {}) => { const g = GAITS3[name]; return ((o.steps ? o.steps / 2 : 30 / g.stride) * 2 * g.cap * WORLD_FIG_H * (o.scale ?? 1)) / g.duty; };
/** fastest natural rhythm in landings a second: above it take the next gait or a shorter path */
export const MAX_STEPS: Record<Gait3, number> = { stroll: 3, jog: 4.4, sprint: 6.5, super_run: 9, heavy: 2.4, sneak: 2.2, march: 3, tiptoe: 4.5, stagger: 2.6, tired: 2.2, waddle: 4 };
/** gait phase in strides: contact of the near foot at integer phase, the far foot at .5 (use it to time dust, camera bumps, footstep sounds) */
export const gaitPhase3 = (tr: ActorTrack, t: number, name: Gait3, Hm: number) => { const g = GAITS3[name], t0 = tr.path[0].t; if (t <= t0) return 0; const n = Math.ceil((t - t0) * 60), dt = (t - t0) / n; let ph = 0; for (let i = 0; i < n; i++) ph += rateOf(speed(tr, t0 + (i + 0.5) * dt), g, Hm) * dt; return ph; };
/** the times (s) a foot lands between a and b: one dust puff, camera bump or step sound each */
export const footfalls = (tr: ActorTrack, name: Gait3, Hm: number, a: number, b: number) => { const out: number[] = []; let p = Math.floor(gaitPhase3(tr, a, name, Hm) * 2); for (let t = a; t < b; t += 1 / 60) { const q = Math.floor(gaitPhase3(tr, t, name, Hm) * 2); if (q > p) out.push(t); p = q; } return out; };
export function applyGait3(tr: ActorTrack, t: number, o: ResolveOpts, out: ActorState) {
  const name = tr.gait!, g = GAITS3[name], p = out.pose, Hm = WORLD_FIG_H * (o.scale ?? 1), v = speed(tr, t);
  if (v < 0.03) { // the path just ended: the last stride settles under the hips in 9 f
    let e = -1; for (const pk of tr.path) if (pk.t <= t) e = pk.t; const q = t - e; if (e <= tr.path[0].t || q > 0.3 || speed(tr, e - 0.05) < 0.03) return; const g0: ActorState = { ...out, pose: { ...p }, pos: [...out.pos] }; applyGait3(tr, speed(tr, e - 0.002) > 0.25 ? e - 0.002 : e - 0.045, o, g0); const u = smooth(q / 0.3), first = g0.pose.legNear.foot[1] >= g0.pose.legFar.foot[1], m = (a: LegPose, b: LegPose, lead: boolean): LegPose => { const w = smooth((q - (lead ? 0 : 0.13)) / 0.17); return { foot: [lerp(a.foot[0], b.foot[0], w), lerp(a.foot[1], b.foot[1], w) + hop(a.foot[0], b.foot[0], w)], pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, w) }; }; // the raised foot comes down first, then the other one steps in
    p.legNear = m(g0.pose.legNear, p.legNear, first); p.legFar = m(g0.pose.legFar, p.legFar, !first); p.hipDrop = lerp(g0.pose.hipDrop, p.hipDrop, u); p.lean = lerp(g0.pose.lean, p.lean, u); return; }
  const a0 = pathAt(tr.path, t - 0.02), a1 = pathAt(tr.path, t + 0.02), vx = a1[0] - a0[0], vz = a1[2] - a0[2]; let proj = 1; if (o.cam) { const yaw = Math.atan2(o.cam[0] - a0[0], o.cam[1] - a0[2]); proj = Math.max(0.3, Math.abs((vx * Math.cos(yaw) - vz * Math.sin(yaw)) / (Math.hypot(vx, vz) || 1))); }
  const rate = rateOf(v, g, Hm) || 30 / g.stride, A0 = Math.min(g.cap, (v * g.duty) / (2 * rate * Hm) * proj), ph = gaitPhase3(tr, t, name, Hm), hipY = o.hipY ?? 0.365, legL = o.leg ?? 0.33, ank = o.ank ?? 0.034;
  const run = g.duty < 0.5, heel = g.pitch ?? 0, k = clamp01(v / 0.25), A = A0;
  const foot = (u0: number) => { const u = frac(u0); if (u < g.duty) { const s = u / g.duty; return { foot: [A - 2 * A * s, heel < -0.5 ? 0.018 : 0] as [number, number], pitch: heel || (s < 0.15 ? 0.2 * (1 - s / 0.15) : s > 0.8 ? -0.5 * ((s - 0.8) / 0.2) : 0), st: true, s }; }
    const s = (u - g.duty) / (1 - g.duty), e = 0.5 - 0.5 * Math.cos(Math.PI * s), knee = Math.sin(Math.PI * Math.pow(s, run ? 0.8 : 1)); return { foot: [-A + 2 * A * e + (run ? 0.03 * knee : 0), g.lift * knee * k] as [number, number], pitch: heel || lerp(-0.55, 0.2, s) - (run ? 0.35 * knee : 0), st: false, s }; };
  const N = foot(ph), Fr = foot(ph + 0.5), reach = (f: typeof N) => Math.sqrt(Math.max(0, legL * legL * 0.998 - f.foot[0] * f.foot[0])) + ank; let hip = hipY - g.drop - g.bob * Math.cos(4 * Math.PI * ph) * (run ? -0.6 : 1); for (const f of [N, Fr]) if (f.st && f.s < 0.8) hip = Math.min(hip, reach(f));
  const peel = (f: typeof N): LegPose => { const need = f.st ? hip - reach(f) : 0; return need > 0 ? { foot: [f.foot[0], need * 0.6], pitch: f.pitch - Math.min(0.55, need * 14) } : { foot: f.foot, pitch: f.pitch }; };
  p.legNear = peel(N); p.legFar = peel(Fr); p.hipDrop = Math.max(-0.02, hipY - hip); const sw = Math.sin(2 * Math.PI * ph), wob = g.sway ? g.sway * Math.sin(2 * Math.PI * ph + 0.5) : 0;
  let y = 0; if (g.fly && !N.st && !Fr.st) { const q = frac(2 * ph), q0 = g.duty * 2, fl = clamp01((q - q0 + (q < q0 ? 1 : 0)) / (1 - q0)); y = Hm * g.fly * Math.sin(Math.PI * fl); }
  out.pos = [out.pos[0], pathAt(tr.path, t)[1] + y, out.pos[2]]; p.lean = g.lean * k + (run ? 0.03 : 0.018) * Math.cos(4 * Math.PI * ph) + (g.sway && name === "stagger" ? wob : 0) + (tr.backstep ? -0.14 : 0);
  if (g.sway && name !== "stagger") out.roll = (out.roll ?? 0) + wob * 0.5; // heavy and waddle rock side to side
  p.head = { tilt: p.head.tilt + (g.head ?? 0) - 0.5 * (p.lean - g.lean * k) - (run ? g.lean * 0.45 : 0), dy: p.head.dy - 0.006 * Math.cos(4 * Math.PI * ph - 0.7) }; // the head lags the hip bob and stays level
  const keyed = p.armNear.shape !== "relaxed" || p.armNear.hand[1] > -0.19, w = -Math.cos(2 * Math.PI * (ph - 0.02)) * g.amp, arm = (q: number, cur: ArmPose): ArmPose => { // each arm swings against its own leg
    if (g.arm === "fists") return { hand: [0.05 + 0.125 * q, -0.13 + 0.06 * q + 0.02 * Math.abs(q)], shape: "fist" }; if (g.arm === "back") return { hand: [-0.21 + 0.015 * q, -0.1 + 0.02 * q], shape: "relaxed", soft: 0.2 };
    if (g.arm === "hang") return { hand: [0.075 + 0.05 * q, -0.23], shape: "relaxed", soft: 0.3 }; if (g.arm === "keep") return cur; return { hand: [0.03 + 0.1 * q, -0.226 + 0.022 * Math.max(0, q)], shape: "relaxed", soft: 0.35 + 0.6 * clamp01(q) }; };
  const vs = (tr.seed ?? 5) + tr.id.length * 1.3, vn = o.acting ? stepVary(ph, vs) : 1, vf = o.acting ? stepVary(ph, vs, true) : 1;
  if (!(keyed && (tr.armsRun || !run))) { p.armNear = arm(w * vn, p.armNear); p.armFar = arm(-w * vf, p.armFar); } p.follow = { hair: p.follow.hair - 0.12 * sw - (run ? 0.35 * k : 0), tail: p.follow.tail - 0.16 * Math.sin(2 * Math.PI * ph - 0.8) - (run ? 0.5 * k : 0) };
}

// ---------- acts ----------
type Cx = { p: Pose2D; s: ActorState; q: number; d: number; k: number; dir: 1 | -1; keep: boolean; f: number; t: number; seed: number; Hm: number; sg: number; a: Act; hip: number };
const fr = (x: number) => x * 30; // seconds -> frames
/** weight: in over a frames, hold, out over b frames (keep = never out) */
const win = (c: Cx, a: number, b: number) => smooth(c.f / Math.max(1, a)) * (c.keep ? 1 : smooth((fr(c.d) - c.f) / Math.max(1, b)));
const arms = (c: Cx, preset: ArmPreset, w: number) => { if (w <= 0) return; const [n, f] = armPoseOf(c.a.arms ?? preset, c.p.view === "front"), m = (a: ArmPose, b: ArmPose): ArmPose => ({ ...(w < 0.5 ? a : b), hand: [lerp(a.hand[0], b.hand[0], w), lerp(a.hand[1], b.hand[1], w) + 0.02 * Math.sin(Math.PI * w)], rot: lerp(a.rot ?? 0, b.rot ?? 0, w), soft: lerp(a.soft ?? 0, b.soft ?? 0, w) }); c.p.armNear = m(c.p.armNear, n); c.p.armFar = m(c.p.armFar, f); };
const nud = (c: Cx, nx: number, ny: number, fx = 0, fy = 0) => { c.p.armNear = { ...c.p.armNear, hand: [c.p.armNear.hand[0] + nx, c.p.armNear.hand[1] + ny] }; c.p.armFar = { ...c.p.armFar, hand: [c.p.armFar.hand[0] + fx, c.p.armFar.hand[1] + fy] }; };
const legs = (c: Cx, n: LegPose, f: LegPose, w: number) => { const m = (a: LegPose, b: LegPose): LegPose => ({ ...a, foot: [lerp(a.foot[0], b.foot[0], w), lerp(a.foot[1], b.foot[1], w)], pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, w) }); c.p.legNear = m(c.p.legNear, n); c.p.legFar = m(c.p.legFar, f); };
/** a new footing for an act: the feet step out between frames i0 and i1, stay planted, and step back one after the other (far foot first) in the last o frames. Use it, not legs(), when the soles are on the ground */
const stance = (c: Cx, n: LegPose, f: LegPose, i0: number, i1: number, o = 10) => { const E = c.keep ? 1e9 : fr(c.d), A = Math.max(i1, E - o), len = (E - A) * 0.55, u = smooth((c.f - i0) / Math.max(1, i1 - i0));
  const m = (a: LegPose, b: LegPose, at: number): LegPose => { const v = smooth((c.f - at) / Math.max(1, len)), w = u * (1 - v), h = hop(a.foot[0], b.foot[0], u) + hop(a.foot[0], b.foot[0], v); return { ...a, foot: [lerp(a.foot[0], b.foot[0], w), lerp(a.foot[1], b.foot[1], w) + h], pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, w) }; }; c.p.legNear = m(c.p.legNear, n, E - len); c.p.legFar = m(c.p.legFar, f, A); };
const L = (x: number, y = 0, pitch = 0): LegPose => ({ foot: [x, y], pitch });
const expr = (c: Cx, name: string, from = 0, to = 1e9) => { if (c.a.expr === false || c.f < from || (c.f > to && !c.keep)) return; const e = EXPR[c.a.expr || name]; if (e) { const old = c.p.face; c.p.face = { ...face(e), blink: 0, look: e.look ?? old.look, blush: Math.max(e.blush ?? 0, old.blush) }; } };
const fx = (c: Cx, name: FaceFx, v: number) => { if (v > 0.02) c.p.face = { ...c.p.face, fx: { ...c.p.face.fx, [name]: Math.max(c.p.face.fx?.[name] ?? 0, Math.round(v * 20) / 20) } }; };
const head = (c: Cx, tilt: number, dy = 0) => { c.p.head = { tilt: c.p.head.tilt + tilt, dy: c.p.head.dy + dy }; };
const sq = (c: Cx, x: number, y: number) => { const o = c.p.headSq ?? [1, 1]; c.p.headSq = [o[0] * x, o[1] * y]; };
const up = (c: Cx, h: number) => { c.s.pos = [c.s.pos[0], c.s.pos[1] + h * c.Hm, c.s.pos[2]]; };
const slide = (c: Cx, x: number) => { c.s.pos = [c.s.pos[0] + x * c.Hm * c.p.facing, c.s.pos[1], c.s.pos[2]]; };
const look = (c: Cx, x: number, y = 0) => { c.p.face = { ...c.p.face, look: [x, y] }; };
const lean = (c: Cx, v: number) => { c.p.lean += v; };
const roll = (c: Cx, r: number) => { c.s.roll = (c.s.roll ?? 0) + r; };
const wave = (c: Cx, hz: number, ph = 0) => Math.sin(2 * Math.PI * hz * c.q + ph);
const kf = (f: number, pts: [number, number][]) => { if (f <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) if (f < pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], easeInOutCubic((f - pts[i][0]) / (pts[i + 1][0] - pts[i][0]))); return pts[pts.length - 1][1]; };
const end = (c: Cx) => (c.keep ? 1e9 : fr(c.d));

const DEF: Record<ActName, number> = { take: 1.3, flinch: 0.6, dodge: 1.4, push: 2, pull: 2, sudden_stop: 0.7, slip: 1.6, fall_back: 1.6, fall_fwd: 1.6, faint: 2, trip: 0.9, get_up: 1.0, joy_jump: 1.6, land: 0.5, double_take: 1.6, nod: 0.7, shake_head: 0.9, head_bob: 3, laugh: 1.8, sob: 2, shiver: 1.5, sneeze: 1.3, yawn: 2, gulp: 0.8, bow: 1.5, facepalm: 1.6, think: 2, celebrate: 2, dance: 3, sleep_sway: 4, idle_shift: 5, stomp: 1.6, tap_foot: 2, peek: 1.6, recoil: 0.9, punch: 0.8, kick: 0.9, throw: 0.8, catch: 0.8, look_around: 2.2, pant: 2, lean_in: 1.5, float: 4, ride_bounce: 3, stretch: 2, point_out: 1.4, arms: 1.5 };
export const ACTS3: Record<ActName, (c: Cx) => void> = {
  // surprise: squash 3 f, stretch 3 f with a small hop, settle, HOLD
  take: (c) => { const { f, k } = c, y = kf(f, [[0, 1], [3, 1 - 0.12 * k], [6, 1 + 0.15 * k], [9, 1 - 0.03 * k], [12, 1]]); sq(c, 1 / Math.sqrt(y), y); c.p.hipDrop += kf(f, [[0, 0], [3, 0.035 * k], [6, -0.005], [10, 0.006], [13, 0]]); up(c, kf(f, [[3, 0], [6, 0.05 * k], [9, 0]])); lean(c, kf(f, [[0, 0], [3, 0.08], [6, -0.12 * k], [12, -0.09 * k], [end(c) - 8, -0.09 * k], [end(c), 0]])); const w = smooth((f - 3) / 3) * (c.keep ? 1 : smooth((fr(c.d) - f) / 8)); arms(c, "wide_open", w * Math.min(1, k)); if (f > 4 && f < 14) nud(c, 0, 0.02 * Math.sin(f * 2), 0, -0.02 * Math.sin(f * 2)); expr(c, "terrified", 3); },
  flinch: (c) => { const w = kf(c.f, [[0, 0], [2, 1], [10, 0.75], [end(c), c.keep ? 0.75 : 0]]); lean(c, -0.22 * c.k * w); c.p.hipDrop += 0.03 * w; head(c, 0.1 * w); arms(c, "shield", w); expr(c, "startled", 1, fr(c.d) - 4); },
  // crouch 3 f, whip back 5 f, slow-motion drift 1.4 deg per frame, recover
  dodge: (c) => { const f = c.f, D = fr(c.d), w = kf(f, [[0, 0], [3, 0], [8, 1], [D - 7, 1], [D, c.keep ? 1 : 0]]), pre = kf(f, [[0, 0], [3, 1], [7, 0]]); c.p.hipDrop += 0.05 * pre + 0.075 * w; lean(c, 0.14 * pre - (0.72 + 0.012 * Math.max(0, Math.min(f, D - 7) - 8)) * c.k * w); stance(c, L(-0.03), L(0.19), 3, 8); head(c, 0.3 * w); arms(c, "balance", w); expr(c, "terrified", 3, D - 5); c.p.follow = { hair: 0.7 * w, tail: 0.9 * w }; },
  push: (c) => { const w = win(c, 7, 8), n = Math.floor(c.f / 8), s = (c.f % 8) / 8; c.p.hipDrop += 0.045 * w; lean(c, 0.62 * c.k * w); const st = smooth(s * 3), hp = 0.02 * Math.sin(Math.PI * st); stance(c, L(-0.27 - 0.03 * (n % 2 ? st : 1 - st), hp, -0.35), L(-0.1 - 0.03 * (n % 2 ? 1 - st : st), hp), 0, 7); arms(c, "push_wall", w); head(c, -0.28 * w + 0.035 * wave(c, 3.7) * w); expr(c, "pained", 5, end(c) - 6); fx(c, "flying", w * 0.8); },
  pull: (c) => { const w = win(c, 7, 8), h = Math.max(0, wave(c, 0.9)); c.p.hipDrop += (0.075 + 0.02 * h) * w; lean(c, (-0.44 - 0.12 * h) * c.k * w); stance(c, L(0.12, 0, 0.15), L(0.23, 0, 0.2), 0, 7); arms(c, "pull_rope", w); nud(c, -0.03 * h * w, 0, -0.03 * h * w, 0); head(c, 0.12 * w + 0.03 * wave(c, 4.1) * w); expr(c, "pained", 5, end(c) - 6); },
  // start it about 8 f before the path ends and give the last path segment ease "out": the soles skid with the body, it leans back, then the feet step in one by one
  sudden_stop: (c) => { const w = kf(c.f, [[0, 0], [2, 1], [11, 0.7], [end(c), 0]]); lean(c, -0.36 * c.k * w); c.p.hipDrop += 0.05 * w; stance(c, L(0.12, 0, 0.3), L(0.21, 0, 0.36), 0, 3); arms(c, "balance", w); nud(c, 0.03 * wave(c, 4) * w, 0.05 * wave(c, 4, 1) * w, 0.03 * wave(c, 4, 2) * w, 0.05 * wave(c, 4, 3) * w); c.p.follow = { hair: 0.9 * w, tail: 1.1 * w }; },
  // feet shoot forward, one beat in the air, flat on the back, bounce, stars
  slip: (c) => { const f = c.f, r = kf(f, [[0, 0], [3, 0.12], [11, 1.5], [14, 1.44], [18, 1.5]]), y = kf(f, [[2, 0], [6, 0.13], [11, 0.045], [14, 0.075], [17, 0.045]]); roll(c, r * c.p.facing); up(c, y * c.k); legs(c, L(0.13, 0.06, 0.4), L(0.22, 0.1, 0.4), kf(f, [[0, 0], [4, 1], [12, 0.5]])); arms(c, "flail", smooth(f / 4)); expr(c, f > 13 ? "dizzy" : "terrified", 2); c.p.follow = { hair: 0.8, tail: 1 }; },
  fall_back: (c) => { const f = c.f; roll(c, kf(f, [[0, 0], [4, -0.05], [15, 1.52], [18, 1.44], [22, 1.52]]) * c.p.facing); up(c, kf(f, [[8, 0], [15, 0.045], [18, 0.07], [21, 0.045]])); arms(c, "flail", smooth((f - 3) / 4)); expr(c, f > 17 ? "knocked_out" : "terrified", 3); },
  fall_fwd: (c) => { const f = c.f; roll(c, -kf(f, [[0, 0], [4, 0.06], [14, 1.54], [17, 1.47], [21, 1.54]]) * c.p.facing); up(c, kf(f, [[7, 0], [14, 0.045], [17, 0.065], [20, 0.045]])); arms(c, "zombie", smooth((f - 2) / 5)); expr(c, f > 16 ? "squished" : "terrified", 3); },
  faint: (c) => { const f = c.f; head(c, 0.25 * kf(f, [[0, 0], [8, -0.6], [16, 1]])); lean(c, 0.05 * Math.sin(f * 0.35) * (1 - smooth((f - 14) / 6))); c.p.hipDrop += kf(f, [[12, 0], [22, 0.09]]); roll(c, kf(f, [[17, 0], [30, 1.52], [33, 1.46], [37, 1.52]]) * c.p.facing); up(c, kf(f, [[24, 0], [30, 0.045]])); arms(c, "relaxed", smooth(f / 8)); expr(c, "knocked_out", 6); },
  trip: (c) => { const w = kf(c.f, [[0, 0], [4, 1], [9, 0.8], [end(c), 0]]); lean(c, 0.55 * c.k * w); c.p.hipDrop += 0.05 * w; stance(c, L(-0.2, 0.08, -0.7), L(0.14), 0, 4); arms(c, "flail", w); expr(c, "startled", 1, end(c) - 5); },
  get_up: (c) => { const f = c.f, D = fr(c.d); roll(c, kf(f, [[0, 1.52], [3, 1.52], [D * 0.55, 0.35], [D * 0.8, 0]]) * c.p.facing * c.dir); up(c, kf(f, [[0, 0.045], [D * 0.5, 0]])); c.p.hipDrop += kf(f, [[0, 0], [D * 0.5, 0.15], [D, 0]]); lean(c, 0.3 * c.dir * kf(f, [[0, 0], [D * 0.6, 1], [D, 0]])); },
  joy_jump: (c) => { const C = 16, u = c.f % C, n = Math.floor(c.f / C), live = c.f < fr(c.d) - 3; if (!live) return; const cr = kf(u, [[0, 0.6], [2, 1], [4, 0]]), air = u >= 4 && u < 14 ? Math.sin((Math.PI * (u - 4)) / 10) : 0; c.p.hipDrop += 0.06 * cr; c.p.sy *= 1 - 0.05 * cr + 0.04 * air; up(c, 0.13 * c.k * air); if (air > 0) legs(c, L(n % 2 ? 0.07 : -0.1, 0.09, -0.6), L(n % 2 ? -0.08 : 0.09, 0.05, -0.5), smooth(air * 1.6)); arms(c, "victory", smooth(c.f / 5)); nud(c, 0, -0.05 * cr, 0, -0.05 * cr); expr(c, "delighted"); c.p.follow = { hair: 0.4 * (air - cr), tail: 0.6 * (air - cr) }; },
  land: (c) => { const w = kf(c.f, [[0, 0], [2, 1], [5, 0.3], [8, -0.1], [end(c), 0]]) * c.k; c.p.hipDrop += 0.11 * Math.max(0, w); c.p.sy *= 1 - 0.05 * w; lean(c, 0.16 * w); arms(c, "balance", Math.max(0, w)); sq(c, 1 + 0.05 * w, 1 - 0.06 * w); },
  double_take: (c) => { const f = c.f; look(c, f < 8 ? 0.3 : f < 20 ? -0.7 : 0.9, 0); head(c, kf(f, [[0, 0], [6, 0.06], [18, 0.06], [21, -0.14], [27, -0.08], [end(c), 0]])); const y = kf(f, [[18, 1], [20, 0.9], [23, 1.13], [27, 1]]); sq(c, 1 / Math.sqrt(y), y); lean(c, kf(f, [[19, 0], [22, 0.14], [end(c) - 6, 0.12], [end(c), 0]])); expr(c, "dumbfounded", 20); if (f > 20) look(c, 0.8, 0); },
  nod: (c) => { const n = Math.max(1, Math.round(c.d / 0.33)), w = Math.max(0, Math.sin((Math.PI * 2 * n * c.q) / c.d - 0.2)) * c.k; head(c, 0.16 * w, -0.012 * w); },
  shake_head: (c) => { const s = Math.sin(2 * Math.PI * 2.6 * c.q) * win(c, 3, 5) * c.k; c.p.headK = Math.max(0, Math.min(1, (c.p.headK ?? (c.p.view === "front" ? 0 : c.p.view === "side_profile" ? 1 : 0.5)) + 0.34 * s)); head(c, 0.03 * s); },
  head_bob: (c) => { const b = Math.abs(Math.sin(Math.PI * 2 * c.q)) * win(c, 6, 6) * c.k; head(c, 0.1 * b, -0.01 * b); c.p.hipDrop += 0.01 * b; },
  laugh: (c) => { const w = win(c, 5, 8), b = Math.abs(wave(c, 3.6)); lean(c, -0.13 * c.k * w + 0.03 * b * w); c.p.sy *= 1 + 0.018 * b * w; head(c, -0.14 * w + 0.03 * b, 0.006 * b * w); arms(c, "belly", w); nud(c, 0, 0.012 * b * w, 0, 0.012 * b * w); expr(c, c.k > 1 ? "laughing_tears" : "laughing", 3, end(c) - 4); },
  sob: (c) => { const w = win(c, 8, 8), b = Math.max(0, wave(c, 2.4)); lean(c, 0.14 * w); c.p.sy *= 1 + 0.016 * b * w; head(c, 0.18 * w - 0.05 * b * w); arms(c, "rub_eyes", w); expr(c, "sobbing", 5, end(c) - 4); },
  shiver: (c) => { const w = win(c, 4, 6), s = Math.floor(c.f / 2) % 2 ? 1 : -1; slide(c, 0.006 * s * w * c.k); head(c, 0.02 * s * w); arms(c, "hug_self", w); c.p.hipDrop += 0.02 * w; expr(c, "freezing", 3, end(c) - 4); fx(c, "tremble", w); },
  sneeze: (c) => { const f = c.f, a = kf(f, [[0, 0], [14, 1], [16, 0]]), b = kf(f, [[14, 0], [16, 1], [22, 0.8], [end(c), 0]]); lean(c, -0.16 * a + 0.4 * b * c.k); head(c, -0.22 * a + 0.24 * b); sq(c, 1 + 0.1 * b * (f < 20 ? 1 : 0), 1 - 0.09 * b * (f < 20 ? 1 : 0)); expr(c, f < 14 ? "yawning" : "pained", 4, end(c) - 6); arms(c, "cover_mouth", kf(f, [[8, 0], [14, 1], [end(c) - 6, 1], [end(c), 0]])); },
  yawn: (c) => { const w = win(c, 14, 12); lean(c, -0.12 * w); c.p.sy *= 1 + 0.02 * w; head(c, -0.14 * w); arms(c, "victory", w); expr(c, "yawning", 8, end(c) - 8); },
  gulp: (c) => { const w = kf(c.f, [[4, 0], [8, 1], [12, 0]]); sq(c, 1 + 0.035 * w, 1 - 0.04 * w); head(c, 0.05 * w, 0.01 * w); fx(c, "drop", win(c, 4, 4)); expr(c, "uneasy", 0, end(c)); },
  bow: (c) => { const w = win(c, 10, 12); lean(c, 0.95 * c.k * w); head(c, 0.12 * w); legs(c, L(-0.02), L(0.02), w); if (c.a.arms) arms(c, c.a.arms, w); c.p.ox = 0; },
  facepalm: (c) => { const w = win(c, 5, 8), h = kf(c.f, [[5, 0], [7, 1], [10, 0.6]]); arms(c, "facepalm", w); head(c, 0.14 * w + 0.05 * h); lean(c, 0.06 * w); c.p.armsOver = w > 0.2; expr(c, "annoyed", 4, end(c)); },
  think: (c) => { const w = win(c, 7, 7); arms(c, "chin_think", w); head(c, -0.05 * w + 0.02 * wave(c, 0.5) * w); if (c.f > 6) look(c, 0.5, -0.6); expr(c, "puzzled", 4, end(c)); },
  celebrate: (c) => { const w = win(c, 5, 8), b = Math.abs(wave(c, 1.7)); arms(c, "victory", w); nud(c, 0, -0.05 * b * w, 0, -0.05 * (1 - b) * w); up(c, 0.03 * b * w * c.k); c.p.hipDrop += 0.02 * (1 - b) * w; head(c, -0.06 * w); expr(c, "delighted"); },
  dance: (c) => { const w = win(c, 6, 8), s = wave(c, 1.05), b = Math.abs(wave(c, 1.05)); slide(c, 0.05 * s * w); roll(c, -0.06 * s * w); c.p.hipDrop += 0.035 * (1 - b) * w; stance(c, L(-0.06 - 0.05 * s * w, Math.max(0, s) * 0.05), L(0.08 - 0.05 * s * w, Math.max(0, -s) * 0.05), 0, 6); arms(c, "fists_up", w); nud(c, 0.04 * s * w, 0.06 * s * w, -0.04 * s * w, -0.06 * s * w); head(c, 0.09 * s * w); expr(c, "delighted"); },
  sleep_sway: (c) => { const w = win(c, 12, 10), s = wave(c, 0.24); roll(c, 0.045 * s * w * c.k); head(c, 0.2 * w + 0.07 * wave(c, 0.24, -0.9) * w); c.p.hipDrop += 0.012 * w; expr(c, "asleep", 6, end(c)); },
  idle_shift: (c) => { const w = win(c, 10, 10), s = Math.sin(2 * Math.PI * 0.19 * c.q + c.seed), e = Math.tanh(s * 3); c.p.legNear = { ...c.p.legNear, foot: [c.p.legNear.foot[0] - 0.01 * w, c.p.legNear.foot[1]] }; slide(c, 0.012 * e * w); roll(c, -0.014 * e * w); head(c, 0.03 * e * w); nud(c, 0.008 * e * w, 0, 0.008 * e * w, 0); },
  stomp: (c) => { const C = 9, u = (c.f % C) / C, n = Math.floor(c.f / C) % 2, y = 0.07 * Math.sin(Math.PI * Math.min(1, u * 1.4)) * win(c, 2, 4) * c.k; if (n) c.p.legNear = L(-0.03, y, 0.2 * (y > 0.01 ? 1 : 0)); else c.p.legFar = L(0.05, y, 0.2 * (y > 0.01 ? 1 : 0)); c.p.hipDrop += u > 0.7 ? 0.014 : 0; lean(c, 0.09 * win(c, 4, 6)); arms(c, "fists_down", win(c, 4, 6)); head(c, 0.04 * (n ? 1 : -1)); expr(c, "furious", 2, end(c)); },
  tap_foot: (c) => { const u = Math.max(0, wave(c, 2.2)) * win(c, 4, 4); c.p.legFar = { ...c.p.legFar, pitch: 0.42 * u }; arms(c, "arms_crossed", win(c, 6, 6)); expr(c, "annoyed", 3, end(c)); },
  peek: (c) => { const w = win(c, 8, 7); lean(c, 0.42 * c.dir * c.k * w); head(c, -0.2 * c.dir * w); c.p.hipDrop += 0.02 * w; },
  recoil: (c) => { const w = kf(c.f, [[0, 0], [2, 1], [7, 0.7], [end(c), 0]]) * c.k; slide(c, -0.08 * w); lean(c, -0.3 * w); const b = 0.08 * w; stance(c, L(-0.2 + b), L(-0.03 + b), 0, 3); head(c, 0.14 * w); expr(c, "pained", 1, end(c) - 6); },
  punch: (c) => { const f = c.f, a = kf(f, [[0, 0], [4, 1], [6, 0]]), h = kf(f, [[4, 0], [6, 1], [12, 0.92], [end(c), 0]]); lean(c, -0.16 * a + 0.24 * h * c.k); stance(c, L(-0.17, 0, -0.35), L(0.15), 0, 4); c.p.hipDrop += 0.04 * Math.max(a, h); arms(c, "fists_up", Math.max(a, h)); c.p.armNear = { hand: [lerp(lerp(c.p.armNear.hand[0], -0.08, a), 0.275, h), lerp(lerp(c.p.armNear.hand[1], -0.02, a), 0.03, h)], shape: "fist" }; expr(c, "determined"); },
  kick: (c) => { const f = c.f, a = kf(f, [[0, 0], [5, 1], [7, 0]]), h = kf(f, [[5, 0], [8, 1], [13, 0.9], [end(c), 0]]); const x0 = c.p.legNear.foot[0]; lean(c, 0.1 * a - 0.28 * h * c.k); if (a > 0.01) c.p.legNear = L(lerp(c.p.legNear.foot[0], -0.2, a), 0.09 * a, -0.8 * a); if (h > 0.01) c.p.legNear = L(lerp(x0, 0.27, h), 0.2 * h * c.k, 0.5 * h); arms(c, "balance", Math.max(a, h)); expr(c, "determined"); },
  throw: (c) => { const f = c.f, a = kf(f, [[0, 0], [6, 1], [9, 0]]), h = kf(f, [[6, 0], [9, 1], [14, 0.6], [end(c), 0]]); lean(c, -0.2 * a + 0.26 * h); stance(c, L(-0.15, 0, -0.4 * h), L(0.16), 0, 6); c.p.armNear = { hand: [lerp(lerp(c.p.armNear.hand[0], -0.17, a), 0.26, h), lerp(lerp(c.p.armNear.hand[1], 0.14, a), -0.02 + 0.12 * (1 - h), h)], shape: a > 0.3 ? "grip_prop" : "open_talk" }; },
  catch: (c) => { const w = win(c, 4, 6), h = kf(c.f, [[6, 0], [8, 1], [14, 0]]); arms(c, "carry_two", w); nud(c, 0.04 * (1 - h) * w, 0.07 * (1 - h) * w, 0.04 * (1 - h) * w, 0.07 * (1 - h) * w); c.p.hipDrop += 0.035 * h; lean(c, -0.06 * h); },
  look_around: (c) => { const f = c.f / fr(c.d), x = kf(f * 100, [[0, 0], [10, -0.9], [40, -0.9], [50, 0.9], [85, 0.9], [100, 0]]); look(c, x, 0); c.p.headK = Math.max(0, Math.min(1, (c.p.view === "front" ? 0 : 0.5) + 0.22 * kf(f * 100, [[4, 0], [14, -1], [42, -1], [54, 1], [85, 1], [100, 0]]))); head(c, 0.03 * x); },
  pant: (c) => { const w = win(c, 6, 8), b = wave(c, 1.9); c.p.sy *= 1 + 0.02 * b * w; lean(c, 0.3 * c.k * w + 0.02 * b * w); c.p.hipDrop += 0.03 * w; arms(c, "belly", 0); c.p.armNear = { hand: [lerp(c.p.armNear.hand[0], 0.09, w), lerp(c.p.armNear.hand[1], -0.24, w)], shape: "relaxed" }; c.p.armFar = { hand: [lerp(c.p.armFar.hand[0], 0.1, w), lerp(c.p.armFar.hand[1], -0.24, w)], shape: "relaxed" }; head(c, 0.05 * b * w); expr(c, "exhausted", 3, end(c)); },
  lean_in: (c) => { const w = win(c, 9, 8); lean(c, 0.26 * c.k * c.dir * w); head(c, -0.1 * c.dir * w); },
  float: (c) => { const w = win(c, 10, 10); up(c, (0.05 + 0.035 * wave(c, 0.32, c.seed)) * w * c.k); roll(c, 0.07 * wave(c, 0.23, c.seed * 2) * w); legs(c, L(-0.1 + 0.03 * wave(c, 0.5), 0.05, -0.6), L(0.05 - 0.03 * wave(c, 0.5), 0.08, -0.5), w); arms(c, "balance", w); nud(c, 0, 0.04 * wave(c, 0.5) * w, 0, 0.04 * wave(c, 0.5, 1) * w); c.p.follow = { hair: 0.4 * wave(c, 0.4), tail: 0.6 * wave(c, 0.4, -0.6) }; },
  ride_bounce: (c) => { const w = win(c, 4, 6), b = wave(c, 3.1) * 0.6 + wave(c, 5.3) * 0.4; up(c, 0.006 * b * w * c.k); head(c, 0.02 * wave(c, 3.1, -0.9) * w, 0.004 * b * w); },
  stretch: (c) => { const w = win(c, 12, 12); arms(c, STYLE.hands ? "stretch_up" : "victory", w); c.p.sy *= 1 + 0.03 * w; legs(c, L(-0.012, 0.018, -0.6), L(0.03, 0.018, -0.6), w); c.p.hipDrop -= 0.014 * w; lean(c, -0.07 * w); head(c, -0.12 * w); expr(c, "content", 6, end(c)); },
  point_out: (c) => { const f = c.f, w = kf(f, [[0, 0], [3, -0.25], [7, 1.08], [10, 1], [end(c) - 6, 1], [end(c), c.keep ? 1 : 0]]); if (w < 0) nud(c, w * 0.12, 0); else arms(c, "point", Math.min(1.05, w)); lean(c, 0.08 * w); if (f > 1) look(c, 0.8, 0); },
  arms: (c) => arms(c, c.a.arms ?? "relaxed", easeOutBack(clamp01(c.f / 7), 1.1) * (c.keep ? 1 : smooth((fr(c.d) - c.f) / 7))),
};
export const ACT_NAMES3 = Object.keys(ACTS3) as ActName[];
export function applyActs(tr: ActorTrack, t: number, o: ResolveOpts, s: ActorState) {
  const seed = tr.seed ?? 5, Hm = WORLD_FIG_H * (o.scale ?? 1); let touched = false;
  for (const a of tr.acts!) { const d = a.d ?? DEF[a.do], q = t - a.t; if (q < 0 || (q >= d && !a.keep)) continue; touched = true; ACTS3[a.do]({ p: s.pose, s, q, d, k: a.k ?? 1, dir: a.dir ?? 1, keep: !!a.keep, f: q * 30, t, seed, Hm, sg: s.pose.facing, a, hip: o.hipY ?? 0.365 }); }
  if (!touched) return; const L0 = s.pose.lean, big = Math.abs(L0) - 0.35; // a big lean leaves the canvas: shift the drawing, move the plane back by the same amount
  if (big > 0) { const ox = -Math.sign(L0) * Math.min(0.34, big * 0.5), add = ox - (s.pose.ox ?? 0) * 0; s.pose.ox = (s.pose.ox ?? 0) + add; s.pos = [s.pos[0] - add * s.pose.facing * Hm, s.pos[1], s.pos[2]]; }
}
/** the same act for a group, each 2-9 frames apart (a crowd never moves as one). order: closest to the cause first */
export const crowdAct = (ids: string[], act: Omit<Act, "t"> & { t: number }, spread = [2, 9] as [number, number]): Record<string, Act[]> => Object.fromEntries(ids.map((id, i) => [id, [{ ...act, t: act.t + (i ? F(Math.round(lerp(spread[0], spread[1], hash(i * 7.3 + act.t)) + i * 0.6)) : 0), k: (act.k ?? 1) * (0.85 + 0.3 * hash(i * 3.1)) }]]));
