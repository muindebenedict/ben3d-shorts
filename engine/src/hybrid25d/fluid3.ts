// Fluid motion layer (opt-in: <Hybrid25DStage fluid>). resolveActor gives the POSES; this layer gives the MOTION between them, from the
// animation principles: anticipation, follow-through and overlap, arcs, drag, moving holds, squash on a change of mood, real turns.
// How: every channel of the raw pose is sampled at 30 fps and passed through a damped spring with a small opposite dip in front of it
// (anticipation). Each body part has its own spring and delay, so hips, chest, head, hands and hair never start or stop together.
// On top (acting3.ts): weight on one leg, uneven breath and blinks, eyes that jump first and rest, hands that take turns, forearm behind elbow, a body that carries on after a stop.
// Feet, hip height and the path stay raw: a planted foot can never slide. Pure function of (track, t): any frame renders alone.
// Nothing here runs without the flag, so older episodes keep every pixel.
import type { ActorTrack, ActorState, ResolveOpts } from "./performance";
import { resolveActor } from "./performance";
import { CastDef, Pose2D, ArmPose, armIK, elbowSwing } from "./rig2d";
import { viewK, WORLD_FIG_H } from "./metrics";
import { lerp, smooth } from "./motion";
import { STYLE } from "./style";
import { balance, blinks, breath, drift, glance } from "./acting3";
import { keyWord, restAt } from "./speech3";

const DT = 1 / 30, PI = Math.PI;
/** f = spring speed (Hz), z = damping (lower = more overshoot), a = anticipation (share of the move that first goes the other way), d = delay (s) */
export type Spring = { f: number; z: number; a: number; d: number };
export const FLUID: Record<"hip" | "chest" | "head" | "drag" | "handX" | "handY" | "wrist" | "squash" | "turn" | "headTurn", Spring> = {
  headTurn: { f: 3.6, z: 0.74, a: 0.06, d: -0.045 }, // the eyes start 4 frames before the key, the head 2-4 frames after the eyes, the body after the head
  turn: { f: 3.1, z: 0.8, a: 0.03, d: 0.02 },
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
export const HIP_SHARE = 0.58, TURN_S = 0.14; // TURN_S: only the hair still uses the plain ease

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
type S = { lean: number; tilt: number; dy: number; sy: number; hip: number; turn: number; htn: number; fc: number; nx: number; ny: number; fx: number; fy: number; nr: number; fr: number; ax: number; ay: number; ar: number; ad: number; ah: number; bx: number; by: number; br: number; bd: number; bh: number; px: number; py: number; hx: number; s0: number; s1: number; lx: number; ly: number; eyes: string; sq: boolean };
type Num = Exclude<keyof S, "eyes" | "sq">;
const shoulders = (def: CastDef, k: number) => { const w = def.P.shoulderW * (def.ws ?? 1) * (1 - 0.32 * k); return [lerp(-w, -0.55 * w, k) - 0.004, lerp(w, 0.75 * w, k) + 0.004] as const; };
// The arm in front becomes the arm behind when somebody turns round. So free hands are followed per real arm (a = screen left in the front view, b = the other) as reach from their
// own shoulder: the hand stays with its shoulder and the arms never cross. A hand with a prop keeps its place in front of the body (nx, fx) and crosses together with the body.
const sideX = (k: number, near: boolean) => (k < 0.2 && near ? -1 : 1);
const toBody = (def: CastDef, k: number, a: ArmPose, near: boolean) => (shoulders(def, k)[near ? 0 : 1] + sideX(k, near) * a.hand[0]);   // hand x from the body centre, forward = +
const toArm = (def: CastDef, k: number, facing: number, x: number, near: boolean) => (facing * x - shoulders(def, k)[near ? 0 : 1]) * sideX(k, near);
const MEMO = new WeakMap<ActorTrack, { def: CastDef; m: Map<number, S> }>();
const sampler = (tr: ActorTrack, o: ResolveOpts, def: CastDef) => {
  let c = MEMO.get(tr); if (!c || c.def !== def) { c = { def, m: new Map() }; MEMO.set(tr, c); } const m = c.m, ro = { ...o, cam: undefined, acting: true };
  const at = (n: number): S => { let s = m.get(n); if (s) return s;
    if (n < 0) { const a = at(0), b = at(-n), q = { ...a }; for (const k of Object.keys(a) as (keyof S)[]) if (typeof a[k] === "number") (q[k] as number) = 2 * (a[k] as number) - (b[k] as number); m.set(n, q); return q; } // before the shot: carry the motion on backwards
    const r = resolveActor(tr, n * DT, ro), p = r.pose, k = viewK(p.view), fc = p.facing, N = p.armNear, F = p.armFar, sx = fc * sideX(k, true) * N.hand[0], fx = fc * F.hand[0], dn = N.elbowDown && k < 0.2 ? 1 : 0, df = F.elbowDown && k < 0.2 ? 1 : 0, hg = (h: ArmPose) => (h.shape === "relaxed" && h.hand[1] < -0.19 ? 1 : 0), A = [sx, N.hand[1], fc * (N.rot ?? 0), dn, hg(N)], B = [fx, F.hand[1], fc * (F.rot ?? 0), df, hg(F)], [a, b] = fc === 1 ? [A, B] : [B, A];
    s = { lean: p.lean, tilt: p.head.tilt, dy: p.head.dy, sy: p.sy, hip: p.hipDrop, turn: fc * k, htn: fc * (p.headK ?? k), fc, nx: toBody(def, k, p.armNear, true), ny: p.armNear.hand[1], fx: toBody(def, k, p.armFar, false), fy: p.armFar.hand[1], nr: p.armNear.rot ?? 0, fr: p.armFar.rot ?? 0, ax: a[0], ay: a[1], ar: a[2], ad: a[3], ah: a[4], bx: b[0], by: b[1], br: b[2], bd: b[3], bh: b[4], px: r.pos[0], py: r.pos[1], hx: p.hipX ?? 0, s0: p.sh?.[0] ?? 0, s1: p.sh?.[1] ?? 0, lx: p.face.look[0], ly: p.face.look[1], eyes: p.face.eyes, sq: !!p.headSq };
    m.set(n, s); return s; };
  return at; };

/** where the elbow of an arm belongs in the front view at sample n (0 out and up, 1 down and in). A bent pose decides; on the way there or back the arm keeps the side of that pose,
 *  so an elbow never flips while the arm is bent (a shrug opens from the elbows, no chicken wings) */
const elbowSide = (at: (n: number) => S, def: CastDef, n: number, q: "a" | "b") => { const L = def.P.upperArm + def.P.foreArm, X = `${q}x` as Num, Y = `${q}y` as Num, o = q === "a" ? -1 : 1, side = (i: number) => { const x = o * at(i)[X], y = -at(i)[Y], r = Math.min(0.98 * L, Math.hypot(x, y)) || 0.01, al = (def.P.upperArm ** 2 - def.P.foreArm ** 2 + r * r) / (2 * r), up = (al * y - Math.sqrt(Math.max(0, def.P.upperArm ** 2 - al * al)) * x) / r; return y - 0.35 * x > 0 && !(y > 0 && up < 0.03) ? 0 : 1; }; // an elbow above the shoulder with the hand below it is a wing: take the other side
  const pose = (i: number) => { const s = at(i), z = at(i + 3); if (Math.hypot(s[X] - z[X], s[Y] - z[Y]) > 0.0015) return -1; return s[`${q}h`] || Math.hypot(s[X], s[Y]) > 0.9 * L ? -2 : side(i); }; // -1 on the way, -2 hanging or stretched (either side looks the same)
  n = Math.max(0, n); for (let i = 0; i < 14; i++) { const v = pose(n + i); if (v >= 0) return v; if (v === -2) break; } for (let i = 1; i < 14 && n - i >= 0; i++) { const v = pose(n - i); if (v >= 0) return v; } return side(n); };

/** slow wandering -1..1 that never repeats inside a shot: breath, balance, a hand that is held up but alive */
export const wander = (t: number, seed: number, f = 0.32) => 0.6 * Math.sin(2 * PI * f * t + seed * 1.7) + 0.4 * Math.sin(2 * PI * f * 1.73 * t + seed * 3.1);
const seedOf = (id: string) => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h * 0.37; };
const lim = (x: number, a: number) => Math.max(-a, Math.min(a, x));
/** head squash on a change of mood: 3 frames down, stretch, settle (value = height scale at q frames after the change) */
const moodPop = (q: number) => { const K: [number, number][] = [[-3, 1], [-1, 0.94], [1, 1.06], [4, 0.985], [7, 1]]; for (let i = 0; i < K.length - 1; i++) if (q >= K[i][0] && q < K[i + 1][0]) { const u = (q - K[i][0]) / (K[i + 1][0] - K[i][0]); return lerp(K[i][1], K[i + 1][1], u * u * (3 - 2 * u)); } return 1; };

/** extras and people who hold something shift less */
const quietLeg = (tr: ActorTrack) => (tr.calm ? 0.6 : tr.prop && tr.prop !== "none" ? 0.75 : tr.speech ? 0.5 : 1);
const balanceAt = (tr: ActorTrack, t: number, sd: number, now: number) => (now ? balance(t, sd) * quietLeg(tr) : 0);
/** six of ten big head turns take a blink with them, starting with the eyes */
const turnLid = (at: (n: number) => S, n: number, fr: number, sd: number) => { let k = n; while (k > n - 8 && Math.abs(at(k + 4).htn - at(k + 3).htn) < 0.12) k--; if (k <= n - 8 || Math.abs(Math.sin(sd + k)) > 0.6) return 0; const u = (n - k + fr) / 6; return u < 0 || u > 1 ? 0 : u < 0.34 ? smooth(u / 0.3) : u < 0.5 ? 1 : 1 - smooth((u - 0.5) / 0.5); };

export function fluidActor(tr: ActorTrack, t: number, o: ResolveOpts, def: CastDef): ActorState {
  const out = resolveActor(tr, t, { ...o, acting: true }), raw = out.pose, at = sampler(tr, o, def), n = Math.floor(t * 30 + 1e-4), fr = Math.max(0, t * 30 - n), sd = seedOf(tr.id) + (tr.seed ?? 0);
  const run = (k: W, ch: Num, shift = 0) => { let v = 0; for (let i = 0; i < k.w.length; i++) if (k.w[i]) v += k.w[i] * at(n - shift - (i + k.n0))[ch]; return v; };
  const f = (ch: Num, s: keyof typeof FLUID, extra = 0) => run(kernel(s + extra, extra ? { ...FLUID[s], d: FLUID[s].d + extra } : FLUID[s], fr), ch);
  const now = (ch: Num) => lerp(at(n)[ch], at(n + 1)[ch], fr);
  const p: Pose2D = { ...raw }, Hm = WORLD_FIG_H * (o.scale ?? 1), still = tr.mode !== "seated" && Math.abs(at(n + 1).px - at(n - 1).px) < 0.004, quiet = 1 - 0.8 * restAt(tr.speech, t), loose = (raw.back ? 0.6 : 1) * quiet, feet = tr.mode === "walk" || tr.mode === "run";
  // turns: eyes first, then the head (small wind-up, quick, soft landing), then the body; all pass through every angle in between (a flip passes through the front view)
  const turn = lim(f("turn", "turn"), 1), htn = lim(f("htn", "headTurn") + (raw.back ? 0 : 0.1 * raw.facing * f("lx", "headTurn", 0.05)), 1), flip = lim(f("fc", "turn"), 1), facing = (Math.abs(turn) < 0.02 ? (Math.abs(flip) < 0.02 ? raw.facing : Math.sign(flip)) : Math.sign(turn)) as 1 | -1, k = Math.min(1, Math.abs(turn));
  p.facing = facing; p.bodyK = k; p.view = k < 0.2 ? "front" : k < 0.75 ? "three_quarter" : "side_profile"; p.headK = Math.min(1, Math.abs(htn)); p.headFlip = Math.abs(htn) > 0.02 && Math.sign(htn) !== facing ? true : undefined;
  // spine: hips first, chest a moment later; the difference is the curve of the back. A push of the ground (car, bump) tips the body
  const acc = feet ? 0 : lim((run(bump(0.2, 0.04, fr), "px") - 2 * run(bump(0.2, 0.04, fr), "px", 3) + run(bump(0.2, 0.04, fr), "px", 6)) / 0.01, 9);
  // whoever walks leans into the start; after a stop the body carries on over the feet, swings back and settles
  let carry = 0; if (feet) for (let i = -4; i < 26; i++) { const a = facing * (at(n - i + 1).px - 2 * at(n - i).px + at(n - i - 1).px) / DT; if (Math.abs(a) < 0.02) continue; const tau = (a > 0 ? i + 4 : i) * DT + fr * DT; if (tau > 0) carry += (a > 0 ? 0.06 : -0.105) * a * Math.exp(-4.2 * tau) * Math.sin(9.6 * tau) * 1.6; }
  const leg = still && raw.hipDrop < 0.12 && !raw.back ? balance(t, sd) * quietLeg(tr) : 0, air = breath(t, sd, tr.gait === "sprint" || tr.gait === "jog" || tr.mode === "run" ? 1.9 : 1) - 0.4;
  const sway = 0.015 * drift(t, sd, 1.5) * loose - 0.012 * acc * facing + lim(carry, 0.24) - 0.018 * leg, hipL = HIP_SHARE * f("lean", "hip"), chestL = f("lean", "chest") + sway;
  // a stoop is a round back, not a tilted plank; coats and skirts hang from the hips and trail behind a run
  const st = def.stoop ?? 0, vx = facing * (now("px") - run(bump(0.2, 0.1, fr), "px")) / 0.1; p.lean = hipL - 0.7 * st; p.bend = lim(chestL - hipL + 0.7 * st, 0.75); p.hem = raw.hipDrop < 0.12 ? lim(0.9 * (hipL + 0.3 * st) + 0.7 * (f("lean", "hip", 0.1) - f("lean", "hip")) - 0.035 * vx, 0.5) : 0; p.hipX = still && raw.hipDrop < 0.12 ? f("hx", "hip") + 0.0095 * leg + 0.0025 * drift(t, sd + 3, 2.3) * loose : undefined;
  // breath lifts the chest and the shoulders; the shoulder over the standing leg drops
  p.sy = lim(f("sy", "squash") - 1, 0.2) + 1 + 0.0065 * air * loose; { const b = 0.0042 * air, c = 0.0052 * leg; p.sh = [f("s0", "chest") + b + c + 0.0016 * drift(t, sd + 41, 2.1) * loose, f("s1", "chest") + b * 0.9 - c + 0.0016 * drift(t, sd + 47, 1.8) * loose]; }
  // head: own tilt early, its weight drags behind the chest and behind every rise and fall of the body
  const headOf = (e: number) => f("tilt", "head", e) + 0.62 * (f("lean", "drag", e) - f("lean", "chest", e)), headT = headOf(0) + 0.024 * drift(t, sd + 5, 1.15) * loose + 0.02 * balanceAt(tr, t - 0.13, sd, leg);
  p.head = { tilt: headT, dy: f("dy", "head") + 0.45 * (f("hip", "drag") - now("hip")) + lim(0.4 * ((now("py") - f("py", "drag")) / Hm), 0.03) + 0.0019 * drift(t, sd + 9, 1.2) * loose - 0.007 * Math.min(1, Math.abs(f("htn", "headTurn", 0.066) - f("htn", "headTurn")) * 1.6) };
  // eyes: on their point at once, there before the head; while the head still turns they look where it is going, then they rest and wander in small jumps
  if (!raw.back) { const e = p.headFlip ? -facing : facing, go = lim(1.3 * (at(n + 4).htn - htn), 0.95) * (tr.calm ? 0.5 : 1), g = tr.calm ? [0, 0] : glance(t, sd + 61), own = Math.hypot(at(n).lx, at(n).ly), mic = (1 - Math.min(1, Math.abs(go) * 2.5)) * (own > 0.3 ? 0.35 : 1) * quiet, two = (k: "lx" | "ly") => 0.55 * at(n)[k] + 0.45 * at(n - 1 < 0 ? 0 : n - 1)[k], lids = p.face.eyes === "half_lid" || p.face.eyes === "skeptical_skew";
    const mv = Math.abs(at(n + 4).htn - at(n - 1 < 0 ? 0 : n - 1).htn) > 0.35 && Math.abs(go) > 0.25; const bl = lids ? Math.max(raw.face.blink, blinks(t, sd, tr.calm ? 2.4 : 1, (q) => keyWord(tr.speech, q)), mv ? turnLid(at, n, fr, sd) : 0) : raw.face.blink;
    p.face = { ...raw.face, look: [lim(lim(two("lx"), 1) * (p.headFlip ? 0.4 : 1) + go * e + g[0] * mic, 1), lim(two("ly") + g[1] * mic, 1)], blink: Math.round(bl * 20) / 20 }; }
  const e0 = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3].map((i) => n + i).find((i) => i > 0 && at(i).eyes !== at(i - 1).eyes); if (e0 !== undefined && !raw.headSq && !at(n).sq && !at(Math.max(0, n - 3)).sq && !at(n + 3).sq) { const s = moodPop(n + fr - e0); if (s !== 1) p.headSq = [1 + (1 - s) * 0.75, s]; }
  // hands: arcs, drag in the wrist, and a hold that keeps breathing
  const U = def.P.upperArm, V = def.P.foreArm, bend = (h: [number, number], near: boolean, ap: ArmPose) => { const o = k < 0.2 ? (near ? -1 : 1) : 1; return armIK([0, 0], [o * h[0], -h[1]], U, V, ap, k, o, k < 0.2 ? [o, 0.35] : [-1, 0.35]); }, elbowAt = (q: "a" | "b") => { const w = bump(STYLE.hands ? 0.15 : 0.1, 0, fr); let v = 0; for (let i = 0; i < w.w.length; i++) if (w.w[i]) { const m = n - (i + w.n0); v += w.w[i] * (STYLE.hands ? elbowSwing((q === "a" ? -1 : 1) * at(m)[`${q}x`], -at(m)[`${q}y`], k, (q === "a") === (facing === 1) ? -1 : 1) : elbowSide(at, def, m, q)); } return v; }, trail = lim(0.09 * (f("turn", "turn", 0.06) - turn), 0.035), held = !!raw.prop, same = held || raw.facing === facing;
  const arm = (cur0: ArmPose, near: boolean): ArmPose => { if (cur0.shape === "pocket") return cur0; const e = near ? 0 : 0.03, q = near === (facing === 1) ? "a" : "b", X: Num = held ? (near ? "nx" : "fx") : `${q}x`, Y: Num = held ? (near ? "ny" : "fy") : `${q}y`, sh = facing * shoulders(def, k)[near ? 0 : 1], reach = (d: number) => (held ? f(X, "handX", d) * flip : sh + f(X, "handX", d) + trail);
    const cur: ArmPose = k < 0.2 ? { ...cur0, elbow: elbowAt(q), short: run(bump(0.1, 0, fr), `${q}d`) } : cur0, x = reach(e), y = f(Y, "handY", e), hold = (raw.prop ? 0.65 : 1) * quiet, hang = cur.shape === "relaxed" && y < -0.17, up = smooth((y + 0.2) / 0.09);
    let hx = toArm(def, k, facing, x, near), hy = y; const x1 = reach(e + 0.05), y1 = f(Y, "handY", e + 0.05);
    // the elbow goes first, the forearm swings after it: joints open one after the other
    if (up > 0 && !cur.elbowDown && !cur.elbowFwd && !cur.flat && !raw.prop) { const o = k < 0.2 && near ? -1 : 1, A = bend([hx, hy], near, cur), fx = A.e[0] - A.j[0], fy = A.e[1] - A.j[1], dx = o * (hx - toArm(def, k, facing, x1, near)), dy = -(hy - y1), late = -0.42 * up * Math.tanh((1.3 * (fx * dy - fy * dx)) / (V * V)), c = Math.cos(late), s = Math.sin(late); hx += o * (fx * c - fy * s - fx); hy -= fx * s + fy * c - fy; }
    const hand: [number, number] = [hx + 0.0085 * hold * drift(t, sd + (near ? 2 : 13), near ? 1.05 : 1.3) + (hang ? 0.006 * leg : 0), hy + 0.008 * hold * drift(t, sd + (near ? 6 : 17), near ? 1.25 : 0.95)], vx = (x - reach(e + 0.066)) * facing, vy = y - f(Y, "handY", e + 0.066);
    const L = Math.hypot(hand[0], hand[1]) || 1, side = (hand[0] * vy - hand[1] * vx * (k < 0.2 && near ? -1 : 1)) / L; // speed across the arm: the wrist trails it
    return { ...cur, hand, rot: (held ? f(near ? "nr" : "fr", "wrist", e) : facing * f(`${q}r`, "wrist", e)) + lim((k < 0.2 && near ? -1 : 1) * side * 3.2, 0.55) }; };
  p.armNear = arm(same ? raw.armNear : raw.armFar, true); p.armFar = arm(same ? raw.armFar : raw.armNear, false);
  // hair, strings and tails: late for the head turn and the head tilt
  const whip = lim(2.6 * (headOf(0.08) - headOf(0)) + 1.1 * facing * (run(bump(TURN_S, 0.12, fr), "htn") - htn), 0.9); p.follow = { hair: raw.follow.hair + whip + 0.05 * drift(t, sd + 21, 1.1), tail: raw.follow.tail + 1.2 * whip + 0.07 * drift(t, sd + 27, 1.3) };
  return { ...out, pose: p };
}
