// People in a car. One frame for every seat (metres): the seat point is the floor under the hips, +x = the way the car points, y up, +z = the near door.
// The seats, the wheel and the pedals (sets/v3/cabin3.tsx) are built from these numbers and the body is posed from the same numbers, so they always meet:
//   hips    on the cushion for everybody, whatever the height; thighs along the cushion, knees bent, soles on the pedals
//   body    faces where the car points (side view); only the HEAD follows the `view` key, so a driver can look at us or at the passenger
//   hands   put on the rim of the real wheel for the camera of this frame (`holdWheel`): a flat figure turns with the camera, so a fixed hand position can never stay on a 3D wheel
import type { ActorTrack, ActorState } from "./performance";
import type { ArmPose, CastDef, LegPose, Pose2D } from "./rig2d";
import { aimPalm, elbowPoint, handPoint } from "./rig2d";
import { STYLE } from "./style";
import { WORLD_FIG_H } from "./metrics";
import { lerp, smooth } from "./motion";
import { drift } from "./acting3";
type V3 = [number, number, number];

export const SEAT3 = { hip: 0.33, cushion: 0.285, floor: 0.015, hub: [0.31, 0.62, 0] as V3, R: 0.17, tilt: 0.42, grip: 1.3 /* rad from the top of the wheel: about nine and three, so the elbows hang */ };
/** how much closer the flat body is depth-tested in a seat: over the wheel and the cushion, still behind the near side of the backrest */
export const SEAT_PULL = 0.26;
/** point on the rim, `a` rad from the top (+ = toward the near door), seat frame; `out` = metres outside the rim */
export const rimPoint = (a: number, out = 0): V3 => { const { hub, tilt } = SEAT3, R = SEAT3.R + out, u = Math.cos(a) * R; return [hub[0] + u * Math.sin(tilt), hub[1] + u * Math.cos(tilt), hub[2] + Math.sin(a) * R]; };
/** seen from the front the palms lie on the OUTSIDE of the rim, so the hands show beside it instead of hiding behind it */
const PALM_OUT = 0.026, FRONT_GRIP = 0.14 /* and a little lower */;
/** legs of a seated person: thigh on the cushion, knee bent, sole down on the pedal. Small people do not reach the floor: their feet hang */
export const seatLegs = (Hm: number, leg: number, ank: number): { near: LegPose; far: LegPose } => { const one = (bend: number, dx: number, up: number, pitch: number): LegPose => { const r = leg * bend, dy = Math.min(r * 0.8, (SEAT3.hip - SEAT3.floor - up) / Hm - ank); return { foot: [Math.sqrt(r * r - dy * dy) + dx / Hm, SEAT3.hip / Hm - dy - ank], pitch }; }; return { near: one(0.88, 0.02, 0.02, 0.32), far: one(0.84, -0.02, 0.0, 0.12) }; };
/** which hands belong on the wheel for an arm preset: near, far */
export const gripOf = (arms: string): [number, number] => (arms === "wheel" || arms === "wheel_side" ? [1, 1] : arms === "wheel_one" ? [0, 1] : [0, 0]);

const REACH = 0.94, STRETCH = 1.2, FOLD = 0.6; // an elbow stays a little bent; a short arm may be drawn up to a fifth longer; an arm that points at the camera is drawn shorter
/** metres off the cushion at time t for road bumps at `ts` */
export const seatHop = (ts: number[] | undefined, t: number): number => (ts ?? []).reduce((m, q) => { const u = (t - q) / 0.24; return u > 0 && u < 1 ? Math.max(m, 0.05 * Math.sin(Math.PI * Math.pow(u, 0.8))) : m; }, 0);
/** bends one arm of `p` until its palm lies on T (figure heights from the feet, x to screen right, y up); returns the arm. k = body turn (0 front .. 1 side) */
export const reachTo = (def: CastDef, p: Pose2D, near: boolean, T: [number, number], k: number, fold = false /* a near point: bend the elbow sharply instead of drawing the arm short */, seek = false /* the step by step way can get stuck close to the shoulder: then look over all hand places (pinned hands) */): ArmPose => { if (STYLE.hands) return aimPalm(def, p, near ? "near" : "far", T, k < 0.2 ? [0.9, 0.45] : [-1, 0.35], STRETCH); // natural arms: one smooth answer
      const key = near ? "armNear" : "armFar", which = near ? "near" : "far", from = p[key], out = k < 0.2 && near ? -1 : 1, L = p.lean + (def.stoop ?? 0) + (p.bend ?? 0), c = Math.cos(L), sn = Math.sin(L), span = def.P.upperArm + def.P.foreArm;
      // the palm goes to the rim step by step; from the front both ways to bend the arm are tried: the elbow that hangs outside the body wins, never one that crosses it or sticks up
      const rank = (e: number[]) => fold ? e[1] - 0.25 * (near ? -1 : 1) * p.facing * e[0] : e[1] - lerp(1.4, 0.3, Math.min(1, k / 0.12)) * (near ? -1 : 1) * p.facing * e[0];
      const solve = (elbow?: number) => { let hand: [number, number] = [...from.hand], len = 1, best = 9, hit: ArmPose = from; for (let i = 0; i < 40; i++) { p[key] = { ...from, hand, len, elbow, short: undefined }; const h = handPoint(def, p, which), dx = p.facing * (T[0] - h[0]), dy = -(T[1] - h[1]) / p.sy, e = Math.hypot(dx, dy), v = i < 8 ? 1 : 0.5; if (e < best) { best = e; hit = p[key]; } if (e < 2e-4) break;
          hand = [hand[0] + v * out * (dx * c + dy * sn), hand[1] - v * (dy * c - dx * sn)]; const r = Math.hypot(...hand) / span; len = lerp(len, r > REACH ? Math.min(STRETCH, r / REACH) : r < FOLD && !fold ? Math.max(0.32, r / FOLD) : 1, i < 4 ? 1 : 0.35); } p[key] = hit; return { hit, y: rank(elbowPoint(def, p, which)) + (best > 0.004 ? 9 + (seek ? best * 100 : 0) : 0) }; };
      // an arm that points straight at the camera is very short: look over all hand places around the shoulder, then close in
      const scan = (elbow: number, len: number) => { let c0 = [0, 0], w0 = 0.1, best = 9, hit: ArmPose = from; for (let r = 0; r < 5; r++, w0 *= 0.3) { const m = [...c0]; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const q: ArmPose = { ...from, hand: [m[0] + (i * w0) / 4, m[1] + (j * w0) / 4], len, elbow, short: undefined }; p[key] = q; const h = handPoint(def, p, which), e = Math.hypot(T[0] - h[0], T[1] - h[1]); if (e < best) { best = e; hit = q; c0 = q.hand as number[]; } } } p[key] = hit; return { hit, y: rank(elbowPoint(def, p, which)) + (best > 0.002 ? 9 + (seek ? best * 100 : 0) : 0) }; };
      const low = (l: { hit: ArmPose; y: number }[]) => l.sort((x, y) => x.y - y.y)[0], one = k < 0.2 ? (() => { const f = low([solve(0), solve(1)]), n = f.hit.len ?? 1; return !fold && (n < 0.5 || f.y > 5) ? low([f, scan(0, Math.max(n, 0.42)), scan(1, Math.max(n, 0.42))]).hit : seek && f.y > 5 ? low([f, scan(0, 1), scan(1, 1)]).hit : f.hit; })() : (() => { const f = solve(); return seek && f.y > 5 ? low([f, scan(0, 1), scan(0, 0.7), scan(0, 0.5)]).hit : f.hit; })();
  return one; };
/** last step for everybody in a car seat: the body turns with the camera and the hands lie on the rim. `cam` = camera position, `y0` = ground height of the set */
export const holdWheel = (def: CastDef, tr: ActorTrack, s: ActorState, t: number, cam?: V3, y0 = 0): ActorState => { const g = s.grip; if (!g) return s;
  const p: Pose2D = { ...s.pose, armNear: { ...s.pose.armNear }, armFar: { ...s.pose.armFar } }, Hm = WORLD_FIG_H * def.scale, hop = seatHop(tr.bump, t), A: V3 = [s.pos[0], s.pos[1] + y0 + hop, s.pos[2]], C: V3 = cam ?? [A[0], A[1] + 0.7, A[2] + 3], yaw = tr.carYaw ?? (p.facing > 0 ? 0 : Math.PI);
  const F: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], S: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], q = Math.atan2(C[0] - A[0], C[2] - A[2]), n: V3 = [Math.sin(q), 0, Math.cos(q)], R: V3 = [Math.cos(q), 0, -Math.sin(q)];
  // through the windscreen the same body is seen from the front
  const front = F[0] * n[0] + F[2] * n[2], k = 1 - smooth((front - 0.45) / 0.5); p.bodyK = k; p.view = k < 0.2 ? "front" : k < 0.75 ? "three_quarter" : "side_profile"; if (p.headK === undefined) p.headK = Math.min(0.5, k);
  if (g[0] + g[1] > 0) { const side = S[0] * n[0] + S[2] * n[2], sd = tr.id.length * 1.7 + (tr.seed ?? 0), D = (C[0] - A[0]) * n[0] + (C[2] - A[2]) * n[2];
    const onCard = (a: number): [number, number] => { const w = rimPoint(a, PALM_OUT * (1 - k)), W: V3 = [A[0] + F[0] * w[0] + S[0] * w[2], A[1] - hop + w[1], A[2] + F[2] * w[0] + S[2] * w[2]], z = (W[0] - A[0]) * n[0] + (W[2] - A[2]) * n[2], u = D / (D - z), Q = [0, 1, 2].map((i) => C[i] + (W[i] - C[i]) * u); return [((Q[0] - A[0]) * R[0] + (Q[2] - A[2]) * R[2]) / Hm, (Q[1] - A[1]) / Hm]; }; // where the camera sees the rim, on the flat figure
    const turn = SEAT3.grip + FRONT_GRIP * (1 - k) + 0.045 * drift(t, sd, 1.6), wob = 0.03 * drift(t, sd + 9, 1.1); let a = turn + wob, b = -turn + wob; const swap = k < 0.2 && Math.abs(side) < 0.3 ? p.facing * onCard(a)[0] > p.facing * onCard(b)[0] : side < 0; if (swap) [a, b] = [b, a];
    for (const near of [true, false]) { const w = g[near ? 0 : 1]; if (w <= 0) continue; const key = near ? "armNear" : "armFar", from = p[key], one = reachTo(def, p, near, onCard(near ? a : b), k);
      p[key] = { ...one, hand: [lerp(from.hand[0], one.hand[0], w), lerp(from.hand[1], one.hand[1], w)], len: lerp(1, one.len ?? 1, w), shape: w > 0.5 ? "fist" : from.shape, rot: lerp(from.rot ?? 0, 0, w) }; } }
  return { ...s, pose: p, ...(hop ? { pos: [s.pos[0], s.pos[1] + hop, s.pos[2]] as V3 } : {}) }; };
