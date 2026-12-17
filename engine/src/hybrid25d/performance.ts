// Manifest actor track -> Pose2D + world position for time t (seconds since the shot start). Pure + deterministic.
// Pose-to-pose: every key HOLDS (flat tangents) and switches with a snappy 4-8 frame eased transition; arm changes travel
// on curved bezier arcs; blinks, eye-darts before turns, talk syllables, gait and jumps are generated here.
import { Pose2D, POSE_DEFAULT, ArmPose, LegPose, PropState, P2 } from "./rig2d";
import { EXPR, face, FaceState } from "./face2d";
import { View, viewK } from "./metrics";
import { F, arc2, blinkAt, clamp01, easeInOutCubic, follow, gaitPhase, hash, jumpState, lerp, JumpSpec, STRIDE_F, frac } from "./motion";
import { WORLD_FIG_H } from "./metrics";

export type ArmPreset = "relaxed" | "talk_open" | "talk_both" | "point" | "wave" | "hold_ball" | "shoot_ball" | "water" | "wrench" | "wrench_up" | "basket" | "hips"
  | "hold_front" | "tray" | "clipboard" | "pointer" | "cook" | "pocket" | "pockets" | "gather";
export type ActorKey = { t: number; expr?: string; arms?: ArmPreset; view?: View; facing?: 1 | -1; look?: P2; blush?: number; lid?: number; tilt?: number; tr?: number; glow?: number };
export type PathKey = { t: number; p: [number, number, number]; ease?: "out" | "in" | "inout" }; // ease of the segment that STARTS here (default linear)
export type ActorTrack = {
  id: string; mode?: "stand" | "walk" | "run" | "seated"; path: PathKey[]; keys: ActorKey[]; talk?: [number, number][];
  jump?: { t: number; crouch: number; air: number; height: number }; prop?: PropState["kind"] | "none"; ballRelease?: number; seed?: number; gloves?: boolean;
  calm?: boolean; // background extra: slow sparse blinks, no eye-darts (fewer canvas redraws)
  dribble?: [number, number]; // run/walk with a basketball: bounce it once per stride between t0 and t1 (ball back in hand at t1)
  blinks?: number[];          // extra crisp 4-5 frame blinks (e.g. on a head turn), on top of the automatic ones
  wrist?: [number, number];   // wrench / tool: wrist-turning ratchet motion between t0 and t1
};
export type ResolveOpts = { scale?: number; hipY?: number; leg?: number; cam?: [number, number] }; // cast build + camera (x, z) for planted feet

const ARMS: Record<ArmPreset, [ArmPose, ArmPose]> = {
  relaxed: [{ hand: [0.05, -0.235], shape: "relaxed" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  talk_open: [{ hand: [0.16, -0.09], shape: "open_talk", rot: -0.5 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  talk_both: [{ hand: [0.17, -0.08], shape: "open_talk", rot: -0.6 }, { hand: [0.15, -0.09], shape: "open_talk", rot: -0.6 }],
  point: [{ hand: [0.26, 0.03], shape: "point" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  wave: [{ hand: [0.09, 0.19], shape: "wave", rot: -0.3 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hold_ball: [{ hand: [0.15, -0.1], shape: "open_talk", rot: -1.2 }, { hand: [0.08, -0.2], shape: "relaxed" }],
  shoot_ball: [{ hand: [0.2, 0.24], shape: "open_talk", rot: -1.5 }, { hand: [0.16, 0.25], shape: "open_talk", rot: -1.3 }], // release in front of the face, never behind the head
  water: [{ hand: [0.22, 0.17], shape: "grip_prop", rot: 0.15 }, { hand: [0.12, -0.12], shape: "relaxed" }], // can lifted to the flower box rail
  wrench: [{ hand: [0.2, -0.03], shape: "grip_prop" }, { hand: [0.15, -0.055], shape: "relaxed", rot: 0.9 }], // both hands up on the bench top
  wrench_up: [{ hand: [0.18, 0.04], shape: "grip_prop" }, { hand: [0.15, -0.055], shape: "relaxed", rot: 0.9 }],
  basket: [{ hand: [0.03, -0.2], shape: "grip_prop" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hips: [{ hand: [0.05, -0.14], shape: "fist" }, { hand: [0.05, -0.14], shape: "fist" }],
  pocket: [{ hand: [-0.015, -0.205], shape: "pocket" }, { hand: [0.05, -0.235], shape: "relaxed" }],   // near hand tucked in the jacket pocket
  pockets: [{ hand: [-0.015, -0.205], shape: "pocket" }, { hand: [0.0, -0.205], shape: "pocket" }],
  gather: [{ hand: [0.17, -0.06], shape: "open_talk", rot: -1.3 }, { hand: [0.13, -0.09], shape: "open_talk", rot: -1.0 }], // both hands on the ball, crouch load
  hold_front: [{ hand: [0.13, -0.1], shape: "grip_prop", rot: -0.4 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  tray: [{ hand: [0.15, 0.0], shape: "open_talk", rot: -1.5 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  clipboard: [{ hand: [0.1, -0.1], shape: "grip_prop", rot: -0.6 }, { hand: [0.12, -0.08], shape: "point", rot: -0.3 }],
  pointer: [{ hand: [0.2, -0.02], shape: "grip_prop" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  cook: [{ hand: [0.17, -0.07], shape: "grip_prop" }, { hand: [0.12, -0.12], shape: "relaxed", rot: 0.3 }],
};
// front view: a forward reach is depth, not sideways -> hands come IN toward the body centre (negative = inward) and
// down to the work, so seated/working arms stay relaxed near the bench instead of flaring out
const ARMS_FRONT: Partial<Record<ArmPreset, [ArmPose, ArmPose]>> = {
  wrench: [{ hand: [-0.03, -0.06], shape: "grip_prop" }, { hand: [-0.03, -0.075], shape: "relaxed", rot: 1.2 }], // hands rest ON the bench top
  wrench_up: [{ hand: [-0.02, 0.0], shape: "grip_prop" }, { hand: [-0.03, -0.075], shape: "relaxed", rot: 1.2 }],
  water: [{ hand: [0.02, -0.12], shape: "grip_prop", rot: 0.2 }, { hand: [0.03, -0.2], shape: "relaxed" }],
  hold_front: [{ hand: [-0.01, -0.12], shape: "grip_prop", rot: -0.4 }, { hand: [0.04, -0.235], shape: "relaxed" }],
  clipboard: [{ hand: [-0.01, -0.12], shape: "grip_prop", rot: -0.6 }, { hand: [-0.02, -0.13], shape: "point", rot: -0.3 }],
  cook: [{ hand: [0.0, -0.13], shape: "grip_prop" }, { hand: [0.02, -0.19], shape: "relaxed" }],
};
const armsFor = (p: ArmPreset, front: boolean) => (front && ARMS_FRONT[p]) || ARMS[p];
const lerpArm = (a: ArmPose, b: ArmPose, u: number): ArmPose => ({ hand: arc2(a.hand, b.hand, u, 0.22), shape: u < 0.5 ? a.shape : b.shape, rot: lerp(a.rot ?? 0, b.rot ?? 0, easeInOutCubic(u)) });

const keyedIndex = (keys: { t: number }[], t: number) => { let i = 0; for (let j = 0; j < keys.length; j++) if (t >= keys[j].t) i = j; return i; };
// world path (eased between keys; linear in the middle of long locomotion segments so gait speed stays constant)
export const pathAt = (path: PathKey[], t: number): [number, number, number] => {
  if (path.length === 1 || t <= path[0].t) return path[0].p; const i = keyedIndex(path, t); if (i >= path.length - 1) return path[path.length - 1].p;
  const a = path[i], b = path[i + 1], r = clamp01((t - a.t) / (b.t - a.t));
  const u = a.ease === "out" ? 1 - (1 - r) * (1 - r) : a.ease === "in" ? r * r : a.ease === "inout" ? easeInOutCubic(r) : r; // "out" starts at 2x the mean speed
  return [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)];
};
const moving = (path: PathKey[], t: number) => { const a = pathAt(path, t), b = pathAt(path, t + 0.05); return Math.hypot(b[0] - a[0], b[2] - a[2]) > 1e-4; };

// syllables: holds of 3-6 frames, varied openness, short closed gaps (no metronome flapping)
export const syllable = (t: number, seed: number) => { let t0 = 0, k = 0; while (k < 4000) { const d = (3 + Math.floor(hash(seed + k * 1.7) * 4)) / 30; if (t < t0 + d) break; t0 += d; k++; }
  const h = hash(seed * 3.1 + k); return h < 0.22 ? 0.05 : 0.35 + 0.65 * hash(seed + k * 9.3); };

export type ActorState = { pose: Pose2D; pos: [number, number, number]; floor: number };
export function resolveActor(tr: ActorTrack, t: number, o: ResolveOpts = {}): ActorState {
  const seed = tr.seed ?? (tr.id === "son" ? 3 : tr.id === "mother" ? 11 : tr.id === "father" ? 23 : 31 + Math.floor(hash(tr.id.split("").reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) % 9973) * 97));
  const keys = tr.keys.length ? tr.keys : [{ t: 0 }];
  const i = keyedIndex(keys, t), k = keys[i], prev = keys[Math.max(0, i - 1)];
  const trn = k.tr ?? F(6), u = i === 0 ? 1 : clamp01((t - k.t) / trn);
  // sticky values (hold until changed)
  const sticky = <K extends keyof ActorKey>(name: K, upto = i): ActorKey[K] | undefined => { for (let j = upto; j >= 0; j--) if (keys[j][name] !== undefined) return keys[j][name]; return undefined; };
  const view = (sticky("view") ?? "three_quarter") as View, facing = (sticky("facing") ?? 1) as 1 | -1;
  const armsNow = (sticky("arms") ?? "relaxed") as ArmPreset, armsPrev = (sticky("arms", Math.max(0, i - 1)) ?? "relaxed") as ArmPreset;
  const exprNow = sticky("expr") ?? "calm", exprPrev = sticky("expr", Math.max(0, i - 1)) ?? "calm";
  let fs: FaceState = face(EXPR[u < 0.5 ? exprPrev : exprNow]);
  // blush: numeric keys interpolate (progressive)
  const ramp = (name: "blush" | "glow") => { const now = (sticky(name) as number | undefined) ?? 0, pv = (sticky(name, Math.max(0, i - 1)) as number | undefined) ?? 0; return lerp(pv, now, easeInOutCubic(k[name] !== undefined ? u : 1)); };
  fs.blush = Math.max(fs.blush, ramp("blush")); // preset blush (e.g. flustered ticks) is a floor; keyed ramps can go above it
  if (k.lid !== undefined) fs.lid = k.lid;
  const lk = sticky("look"); if (lk) fs.look = lk as P2;
  // eye-dart: 4 frames before a facing/view change the pupils already move toward the new side
  const nxt = keys[i + 1]; if (!tr.calm && nxt && (nxt.facing !== undefined && nxt.facing !== facing || nxt.view !== undefined && nxt.view !== view) && t > nxt.t - F(4)) fs.look = [nxt.facing !== undefined && nxt.facing !== facing ? -0.9 : 0.6, 0];
  // talk syllables
  const talking = (tr.talk ?? []).some(([a, b]) => t >= a && t < b);
  if (talking) { const o = syllable(t, seed); if (fs.mouth !== "laugh_wide") { fs = { ...fs, mouth: "talk_open_d", open: o }; } }
  // blinks (skip when eyes are closed arcs or wide shock)
  if (fs.eyes === "half_lid" || fs.eyes === "skeptical_skew") {
    fs.blink = tr.calm ? blinkAt(t / 2.6, seed) : blinkAt(t, seed); // extras: ~1 blink / 8-12 s
    for (const b0 of tr.blinks ?? []) { const v = (t - b0) / F(5); if (v >= 0 && v <= 1) fs.blink = Math.max(fs.blink, v < 0.4 ? v / 0.4 : 1 - (v - 0.4) / 0.6); } // crisp keyed blink
  }
  // arms (curved arc transition between presets)
  const front = view === "front", viewPrev = (sticky("view", Math.max(0, i - 1)) ?? "three_quarter") === "front";
  let [an, af] = armsFor(armsNow, front); if (u < 1 && (armsPrev !== armsNow || viewPrev !== front)) { const [pn, pf] = armsFor(armsPrev, viewPrev); an = lerpArm(pn, an, u); af = lerpArm(pf, af, u); }
  // locomotion: planted feet. Stride length comes from the path speed (stance foot moves backward exactly as fast as the
  // ground slides under the billboard, so no skating), hip bob from leg geometry (low at contact, high at passing).
  const mode = tr.mode ?? "stand", mov = (mode === "walk" || mode === "run") && moving(tr.path, t);
  let legNear: LegPose = { foot: [-0.012, 0] }, legFar: LegPose = { foot: [0.025, 0] }, lean = 0, hipDrop = 0, sy = 1, y = 0, seatY: number | undefined;
  const kv = viewK(view), Hm = WORLD_FIG_H * (o.scale ?? 1), hipY = o.hipY ?? 0.365, legL = (o.leg ?? 0.33) * 0.985;
  let dribbleS = -1;
  if (mov) {
    const run = mode === "run", T = STRIDE_F[run ? "run" : "walk"] / 30, duty = run ? 0.38 : 0.6, lift = run ? 0.1 : 0.045;
    const pA = pathAt(tr.path, t - 0.02), pB = pathAt(tr.path, t + 0.02), vx = (pB[0] - pA[0]) / 0.04, vz = (pB[2] - pA[2]) / 0.04, v = Math.hypot(vx, vz);
    let proj = 1; if (o.cam) { const yaw = Math.atan2(o.cam[0] - pA[0], o.cam[1] - pA[2]); proj = Math.max(0.3, Math.abs((vx * Math.cos(yaw) - vz * Math.sin(yaw)) / (v || 1))); }
    const A = Math.min(run ? 0.16 : 0.1, (v * duty * T) / 2 / Hm * proj);
    const ph = gaitPhase(t, run ? "run" : "walk") / (Math.PI * 2);
    const foot = (u0: number): LegPose & { st: boolean } => { const u = frac(u0);
      if (u < duty) { const s = u / duty; return { foot: [A - 2 * A * s, 0], pitch: s < 0.15 ? 0.18 * (1 - s / 0.15) : s > 0.8 ? -0.35 * ((s - 0.8) / 0.2) : 0, st: true }; }
      const s = (u - duty) / (1 - duty); return { foot: [-A + 2 * A * (0.5 - 0.5 * Math.cos(Math.PI * s)), lift * Math.sin(Math.PI * s) * (run ? 1 : 0.9)], pitch: lerp(-0.35, 0.18, s) - (run ? 0.3 * Math.sin(Math.PI * s) : 0), st: false }; };
    const fN = foot(ph), fF = foot(ph + 0.5);
    legNear = { foot: fN.foot, pitch: fN.pitch }; legFar = { foot: fF.foot, pitch: fF.pitch };
    const need = (f: { foot: P2; st: boolean }) => (f.st ? Math.max(0, hipY - (Math.sqrt(Math.max(0, legL * legL - f.foot[0] * f.foot[0] * 1.0)) + 0.031)) : 0);
    hipDrop = Math.max(need(fN), need(fF)) + (run ? 0.012 : 0.004);
    if (run && !fN.st && !fF.st) { const fl = frac(ph) < 0.5 ? (frac(ph) - duty) / (0.5 - duty) : (frac(ph) - 0.5 - duty) / (0.5 - duty); y = Hm * 0.03 * Math.sin(Math.PI * clamp01(fl)); } // flight: whole body up
    lean = run ? 0.244 : 0.02; // 14 deg run lean; walk stays upright
    // arm counter-swing: each arm that hangs relaxed swings opposite to its leg (run: bent fists)
    const sw = (f: LegPose) => -(f.foot[0] / Math.max(1e-3, A));
    const swingArm = (cur: ArmPose, f: LegPose): ArmPose => run ? { hand: [0.05 + 0.12 * sw(f), -0.145 + 0.045 * sw(f)], shape: "fist" }
      : (cur.shape === "relaxed" && cur.hand[1] < -0.19 ? { hand: [0.035 + 0.06 * sw(f), -0.226 + 0.012 * Math.abs(sw(f))], shape: "relaxed" } : cur);
    an = swingArm(an, legNear); af = swingArm(af, legFar); // each arm swings opposite to its own leg
    if (tr.dribble && t >= tr.dribble[0] && t < tr.dribble[1]) { dribbleS = frac((t - tr.dribble[1]) / T); // 0 = ball in the hand
      an = { hand: [0.2, -0.15 - 0.03 * Math.cos(2 * Math.PI * dribbleS)], shape: "open_talk", rot: -1.45 }; }
    else if (run && tr.prop === "basketball" && (!tr.ballRelease || t < tr.ballRelease)) an = { hand: [0.16, -0.08], shape: "open_talk", rot: -1.2 };
  }
  // living holds: lively wave, wrist-turning tool work
  if (armsNow === "wave" && u >= 1) { const w = Math.sin(2 * Math.PI * 2.2 * t); an = { ...an, hand: [an.hand[0] + 0.03 * w, an.hand[1] + 0.008 * Math.abs(w)], rot: (an.rot ?? 0) + 0.35 * w }; }
  const wristOn = tr.wrist && t >= tr.wrist[0] && t < tr.wrist[1], wristW = wristOn ? Math.sin(2 * Math.PI * 1.6 * (t - tr.wrist![0])) : 0;
  if (wristOn) an = { ...an, hand: [an.hand[0] + 0.012 * wristW, an.hand[1] + 0.008 * Math.abs(wristW)] };
  if (mode === "seated") { seatY = 0.26; legNear = { foot: [0.2, 0] }; legFar = { foot: [0.23, 0] }; }
  if (tr.jump) {
    const J: JumpSpec = { crouch: tr.jump.crouch, air: tr.jump.air, height: tr.jump.height }, js = jumpState(t - tr.jump.t, J);
    if (js.phase !== "pre") { sy = js.sy; hipDrop = 0.075 * js.crouch; y = js.y; lean = js.phase === "crouch" ? 0.12 * js.crouch : js.phase === "air" ? -0.05 : 0.06 * js.crouch;
      if (js.phase === "air") { legNear = { foot: [0.07, 0.13], pitch: -0.55 }; legFar = { foot: [-0.09, 0.04], pitch: 0.35 }; lean = -0.13; } // asymmetric tuck, arched back
      if (js.phase === "crouch" || js.phase === "land") { legNear = { foot: [-0.03, 0] }; legFar = { foot: [0.05, 0] }; } }
  }
  const base = pathAt(tr.path, t), pos: [number, number, number] = [base[0], base[1] + y, base[2]];
  // props
  let prop: PropState | undefined;
  if (tr.prop === "basketball" && (!tr.ballRelease || t < tr.ballRelease)) prop = { kind: "basketball", hand: "near", spin: t * 2, dribble: dribbleS >= 0 ? dribbleS : undefined };
  if (tr.prop === "watering_can") prop = { kind: "watering_can", hand: "near", pour: armsNow === "water" ? -0.55 * clamp01(u) : 0 };
  if (tr.prop === "wrench") prop = { kind: "wrench", hand: "near", rot: (armsNow === "wrench_up" ? -1.9 : -1.2) + 0.5 * wristW };
  if (tr.prop === "basket") prop = { kind: "basket", hand: "near" };
  if (tr.prop === "pointer") prop = { kind: "pointer", hand: "near", rot: armsNow === "pointer" ? -0.35 : -1.3 };
  if (tr.prop === "pan_spatula") prop = { kind: "pan_spatula", hand: "near", rot: armsNow === "cook" ? -0.1 + 0.08 * Math.sin(t * 9) * (talking ? 0 : 1) : 0.9 };
  if (tr.prop === "clipboard" || tr.prop === "book_notebook" || tr.prop === "tray" || tr.prop === "coffee_cup") prop = { kind: tr.prop, hand: "near" };
  // follow-through: hair tuft / scarf / ribbon / drawstrings respond to body travel + hip motion
  const drive = (s: number) => { const p = pathAt(tr.path, s); return (p[0] * 0.6 + p[2] * 0.4) * facing; };
  const fh = clamp01(Math.abs(follow(drive, t) * 0.6)) * Math.sign(follow(drive, t) || 1);
  const airTilt = tr.jump && jumpState(t - tr.jump.t, { crouch: tr.jump.crouch, air: tr.jump.air, height: tr.jump.height }).phase === "air" ? -0.14 : 0; // chin up toward the rim
  const pose: Pose2D = { ...POSE_DEFAULT, view, facing, t, lean, sy, hipDrop, seatY, head: { tilt: ((sticky("tilt") as number | undefined) ?? 0) + airTilt, dy: 0 },
    armNear: an, armFar: af, legNear, legFar, face: fs, prop, follow: { hair: -fh, tail: -fh * 1.2 }, sneakerGlow: ramp("glow"), gloves: tr.gloves };
  return { pose, pos, floor: base[1] };
}
