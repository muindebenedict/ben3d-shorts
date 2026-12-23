// Hands on real things (kit 3): `pin` in an actor track keeps a palm on a point of the 3D world - a bed post, a rail, the edge of a blanket - for the camera of every frame.
// A flat figure turns with the camera, so a fixed arm pose can never stay on a 3D thing: the point is projected through the camera onto the figure's own plane and the arm is
// bent until the palm lies there (the same maths as the steering wheel, seat3.ts). Give the figure `pull` when the thing would cover the hand.
import type { ActorState, ActorTrack, PathKey } from "./performance";
import { pathAt } from "./performance";
import type { CastDef, HandShape, Pose2D } from "./rig2d";
import { handPoint } from "./rig2d";
import { viewK, WORLD_FIG_H } from "./metrics";
import { reachTo } from "./seat3";
import { lerp, smooth } from "./motion";
type V3 = [number, number, number];
/** near / far: world point or path of the palm; on: keys 0..1 (hand on the thing or in the pose of the arm preset); shape: the hand (default fist); fold: the point is close to the shoulder, so the elbow hangs down sharply bent (a blanket held at the chin) */
export type Pin3 = { near?: V3 | PathKey[]; far?: V3 | PathKey[]; on?: { t: number; v: number }[]; shape?: HandShape; fold?: boolean; over?: number /* draped hands lie IN FRONT of the thing: metres it reaches past the body (a blanket: 0.6) */ };
const spot = (p: V3 | PathKey[], t: number): V3 => (typeof p[0] === "number" ? (p as V3) : pathAt(p as PathKey[], t)), keyed = (k: { t: number; v: number }[] | undefined, t: number) => { if (!k?.length) return 1; let v = k[0].v; for (let i = 0; i < k.length - 1; i++) if (t >= k[i].t) v = lerp(k[i].v, k[i + 1].v, smooth((t - k[i].t) / Math.max(1e-3, k[i + 1].t - k[i].t))); return v; };
/** a world point on the plane of the figure, as this camera sees it: figure heights from the feet, x to screen right, y up */
export const onFigure = (W: V3, A: V3, C: V3, Hm: number): [number, number] => { const q = Math.atan2(C[0] - A[0], C[2] - A[2]), n: V3 = [Math.sin(q), 0, Math.cos(q)], D = (C[0] - A[0]) * n[0] + (C[2] - A[2]) * n[2], z = (W[0] - A[0]) * n[0] + (W[2] - A[2]) * n[2], u = D / Math.max(0.05, D - z), Q = [0, 1, 2].map((i) => C[i] + (W[i] - C[i]) * u); return [((Q[0] - A[0]) * Math.cos(q) - (Q[2] - A[2]) * Math.sin(q)) / Hm, (Q[1] - A[1]) / Hm]; };
export const pinHands = (def: CastDef, tr: ActorTrack, s: ActorState, t: number, cam?: V3, y0 = 0): ActorState => { const pin = tr.pin; if (!pin) return s; const w = keyed(pin.on, t); if (w <= 0.001) return s;
  const p: Pose2D = { ...s.pose, armNear: { ...s.pose.armNear }, armFar: { ...s.pose.armFar } }, Hm = WORLD_FIG_H * def.scale, A: V3 = [s.pos[0], s.pos[1] + y0, s.pos[2]], C: V3 = cam ?? [A[0], A[1] + 1, A[2] + 4], k = p.bodyK ?? viewK(p.view);
  for (const near of [true, false]) { const at = near ? pin.near : pin.far; if (!at) continue; const key = near ? "armNear" : "armFar", from = p[key]; p[key] = { ...from, shape: pin.shape ?? "fist", over: undefined, flat: undefined, elbowFwd: undefined, elbowDown: undefined, rot: 0 }; const one = reachTo(def, p, near, onFigure(spot(at, t), A, C, Hm), k, pin.fold, true);
    p[key] = { ...one, hand: [lerp(from.hand[0], one.hand[0], w), lerp(from.hand[1], one.hand[1], w)], len: lerp(from.len ?? 1, one.len ?? 1, w), shape: w > 0.5 ? pin.shape ?? "fist" : from.shape, rot: lerp(from.rot ?? 0, 0, w) }; }
  return { ...s, pose: p }; };
/** metres between a pinned palm and its point as this camera sees them (checks) */
export const pinMiss = (def: CastDef, tr: ActorTrack, s: ActorState, t: number, cam: V3, y0 = 0, seen: (w: V3) => boolean = () => true): number => { const pin = tr.pin; if (!pin || keyed(pin.on, t) < 0.999) return 0; const Hm = WORLD_FIG_H * def.scale; return Math.max(...(["near", "far"] as const).map((h) => { const at = pin[h]; if (!at || !seen(spot(at, t))) return 0; const T = onFigure(spot(at, t), [s.pos[0], s.pos[1] + y0, s.pos[2]], cam, Hm), q = handPoint(def, s.pose, h); return Math.hypot(T[0] - q[0], T[1] - q[1]) * Hm; })); };
