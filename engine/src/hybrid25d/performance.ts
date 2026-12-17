// Manifest actor track -> Pose2D + world position for time t (seconds since the shot start). Pure + deterministic.
// Pose-to-pose: every key HOLDS (flat tangents) and switches with a snappy 4-8 frame eased transition; arm changes travel
// on curved bezier arcs; blinks, eye-darts before turns, talk syllables, gait and jumps are generated here.
import { Pose2D, POSE_DEFAULT, ArmPose, LegPose, PropState, P2 } from "./rig2d";
import { EXPR, face, FaceState } from "./face2d";
import { View, viewK } from "./metrics";
import { CastId } from "./cast";
import { F, arc2, blinkAt, clamp01, easeInOutCubic, follow, gaitPhase, hash, jumpState, lerp, JumpSpec } from "./motion";

export type ArmPreset = "relaxed" | "talk_open" | "talk_both" | "point" | "wave" | "hold_ball" | "shoot_ball" | "water" | "wrench" | "wrench_up" | "basket" | "hips";
export type ActorKey = { t: number; expr?: string; arms?: ArmPreset; view?: View; facing?: 1 | -1; look?: P2; blush?: number; lid?: number; tilt?: number; tr?: number; glow?: number };
export type PathKey = { t: number; p: [number, number, number] };
export type ActorTrack = {
  id: CastId; mode?: "stand" | "walk" | "run" | "seated"; path: PathKey[]; keys: ActorKey[]; talk?: [number, number][];
  jump?: { t: number; crouch: number; air: number; height: number }; prop?: PropState["kind"]; ballRelease?: number; seed?: number; gloves?: boolean;
};

const ARMS: Record<ArmPreset, [ArmPose, ArmPose]> = {
  relaxed: [{ hand: [0.05, -0.235], shape: "relaxed" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  talk_open: [{ hand: [0.16, -0.09], shape: "open_talk", rot: -0.5 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  talk_both: [{ hand: [0.17, -0.08], shape: "open_talk", rot: -0.6 }, { hand: [0.15, -0.09], shape: "open_talk", rot: -0.6 }],
  point: [{ hand: [0.26, 0.03], shape: "point" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  wave: [{ hand: [0.09, 0.19], shape: "wave", rot: -0.3 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hold_ball: [{ hand: [0.15, -0.1], shape: "open_talk", rot: -1.2 }, { hand: [0.08, -0.2], shape: "relaxed" }],
  shoot_ball: [{ hand: [0.1, 0.22], shape: "open_talk", rot: -1.6 }, { hand: [0.06, 0.2], shape: "open_talk", rot: -1.4 }],
  water: [{ hand: [0.16, -0.03], shape: "grip_prop", rot: 0.2 }, { hand: [0.09, -0.15], shape: "relaxed" }],
  wrench: [{ hand: [0.17, -0.06], shape: "grip_prop" }, { hand: [0.17, -0.13], shape: "relaxed", rot: 0.4 }],
  wrench_up: [{ hand: [0.15, 0.05], shape: "grip_prop" }, { hand: [0.17, -0.13], shape: "relaxed", rot: 0.4 }],
  basket: [{ hand: [0.03, -0.2], shape: "grip_prop" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hips: [{ hand: [0.05, -0.14], shape: "fist" }, { hand: [0.05, -0.14], shape: "fist" }],
};
const lerpArm = (a: ArmPose, b: ArmPose, u: number): ArmPose => ({ hand: arc2(a.hand, b.hand, u, 0.22), shape: u < 0.5 ? a.shape : b.shape, rot: lerp(a.rot ?? 0, b.rot ?? 0, easeInOutCubic(u)) });

const keyedIndex = (keys: { t: number }[], t: number) => { let i = 0; for (let j = 0; j < keys.length; j++) if (t >= keys[j].t) i = j; return i; };
// world path (eased between keys; linear in the middle of long locomotion segments so gait speed stays constant)
export const pathAt = (path: PathKey[], t: number): [number, number, number] => {
  if (path.length === 1 || t <= path[0].t) return path[0].p; const i = keyedIndex(path, t); if (i >= path.length - 1) return path[path.length - 1].p;
  const a = path[i], b = path[i + 1], u = clamp01((t - a.t) / (b.t - a.t)); return [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)];
};
const moving = (path: PathKey[], t: number) => { const a = pathAt(path, t), b = pathAt(path, t + 0.05); return Math.hypot(b[0] - a[0], b[2] - a[2]) > 1e-4; };

// syllables: holds of 3-6 frames, varied openness, short closed gaps (no metronome flapping)
export const syllable = (t: number, seed: number) => { let t0 = 0, k = 0; while (k < 4000) { const d = (3 + Math.floor(hash(seed + k * 1.7) * 4)) / 30; if (t < t0 + d) break; t0 += d; k++; }
  const h = hash(seed * 3.1 + k); return h < 0.22 ? 0.05 : 0.35 + 0.65 * hash(seed + k * 9.3); };

export type ActorState = { pose: Pose2D; pos: [number, number, number]; floor: number };
export function resolveActor(tr: ActorTrack, t: number): ActorState {
  const seed = tr.seed ?? (tr.id === "son" ? 3 : tr.id === "mother" ? 11 : 23);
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
  fs.blush = ramp("blush");
  if (k.lid !== undefined) fs.lid = k.lid;
  const lk = sticky("look"); if (lk) fs.look = lk as P2;
  // eye-dart: 4 frames before a facing/view change the pupils already move toward the new side
  const nxt = keys[i + 1]; if (nxt && (nxt.facing !== undefined && nxt.facing !== facing || nxt.view !== undefined && nxt.view !== view) && t > nxt.t - F(4)) fs.look = [nxt.facing !== undefined && nxt.facing !== facing ? -0.9 : 0.6, 0];
  // talk syllables
  const talking = (tr.talk ?? []).some(([a, b]) => t >= a && t < b);
  if (talking) { const o = syllable(t, seed); if (fs.mouth !== "laugh_wide") { fs = { ...fs, mouth: "talk_open_d", open: o }; } }
  // blinks (skip when eyes are closed arcs or wide shock)
  if (fs.eyes === "half_lid" || fs.eyes === "skeptical_skew") fs.blink = blinkAt(t, seed);
  // arms (curved arc transition between presets)
  let [an, af] = ARMS[armsNow]; if (u < 1 && armsPrev !== armsNow) { an = lerpArm(ARMS[armsPrev][0], an, u); af = lerpArm(ARMS[armsPrev][1], af, u); }
  // locomotion
  const mode = tr.mode ?? "stand", mov = (mode === "walk" || mode === "run") && moving(tr.path, t);
  let legNear: LegPose = { foot: [-0.012, 0] }, legFar: LegPose = { foot: [0.025, 0] }, lean = 0, hipDrop = 0, sy = 1, y = 0, seatY: number | undefined;
  const kv = viewK(view);
  if (mov) {
    const run = mode === "run", ph = gaitPhase(t, run ? "run" : "walk"), A = (run ? 0.12 : 0.075) * lerp(0.35, 1, kv), lift = run ? 0.07 : 0.032;
    const foot = (p: number): LegPose => ({ foot: [-A * Math.cos(p) + 0.006, lift * Math.max(0, Math.sin(p))], pitch: Math.max(0, Math.sin(p)) * (run ? 0.35 : 0.15) - (Math.cos(p) > 0.6 ? 0.1 : 0) });
    legNear = foot(ph); legFar = foot(ph + Math.PI);
    hipDrop = (run ? 0.02 : 0.008) * Math.abs(Math.cos(ph));
    lean = run ? 0.244 : 0.04; // 14 deg run lean
    if (armsNow === "relaxed" || run) { const sw = run ? 0.07 : 0.06; an = { hand: [0.05 + sw * Math.cos(ph), run ? -0.12 : -0.225], shape: run ? "fist" : "relaxed" }; af = { hand: [0.05 - sw * Math.cos(ph), run ? -0.12 : -0.225], shape: run ? "fist" : "relaxed" }; }
    if (run && tr.prop === "basketball" && (!tr.ballRelease || t < tr.ballRelease)) an = { hand: [0.16, -0.08], shape: "open_talk", rot: -1.2 };
  }
  if (mode === "seated") { seatY = 0.26; legNear = { foot: [0.2, 0] }; legFar = { foot: [0.23, 0] }; }
  if (tr.jump) {
    const J: JumpSpec = { crouch: tr.jump.crouch, air: tr.jump.air, height: tr.jump.height }, js = jumpState(t - tr.jump.t, J);
    if (js.phase !== "pre") { sy = js.sy; hipDrop = 0.075 * js.crouch; y = js.y; lean = js.phase === "crouch" ? 0.12 * js.crouch : js.phase === "air" ? -0.05 : 0.06 * js.crouch;
      if (js.phase === "air") { legNear = { foot: [0.03, 0.05], pitch: -0.4 }; legFar = { foot: [-0.05, 0.08], pitch: -0.5 }; }
      if (js.phase === "crouch" || js.phase === "land") { legNear = { foot: [-0.03, 0] }; legFar = { foot: [0.05, 0] }; } }
  }
  const base = pathAt(tr.path, t), pos: [number, number, number] = [base[0], base[1] + y, base[2]];
  // props
  let prop: PropState | undefined;
  if (tr.prop === "basketball" && (!tr.ballRelease || t < tr.ballRelease)) prop = { kind: "basketball", hand: "near", spin: t * 2 };
  if (tr.prop === "watering_can") prop = { kind: "watering_can", hand: "near", pour: armsNow === "water" ? -0.55 * clamp01(u) : 0 };
  if (tr.prop === "wrench") prop = { kind: "wrench", hand: "near", rot: armsNow === "wrench_up" ? -1.9 : -1.2 };
  if (tr.prop === "basket") prop = { kind: "basket", hand: "near" };
  // follow-through: hair tuft / scarf / ribbon / drawstrings respond to body travel + hip motion
  const drive = (s: number) => { const p = pathAt(tr.path, s); return (p[0] * 0.6 + p[2] * 0.4) * facing; };
  const fh = clamp01(Math.abs(follow(drive, t) * 0.6)) * Math.sign(follow(drive, t) || 1);
  const pose: Pose2D = { ...POSE_DEFAULT, view, facing, t, lean, sy, hipDrop, seatY, head: { tilt: (sticky("tilt") as number | undefined) ?? 0, dy: 0 },
    armNear: an, armFar: af, legNear, legFar, face: fs, prop, follow: { hair: -fh, tail: -fh * 1.2 }, sneakerGlow: ramp("glow"), gloves: tr.gloves };
  return { pose, pos, floor: base[1] };
}
