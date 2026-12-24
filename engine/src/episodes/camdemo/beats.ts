// Camera demo (rules/HYBRID-25D-V3.md section 7): one small scene, filmed twice. BEFORE = every shot rests on one framing and is cut hard. AFTER = the same people, sets, acting and
// lengths with camera flow 3. "Back in one minute": somebody fetches one coffee, the cafe has time, the friend at home does not wait. Silent, no words needed. Existing kit 3 parts only.
import type { Beat } from "../../hybrid25d/showcase";
import type { ActorKey, ActorTrack } from "../../hybrid25d/performance";
import type { CamKey, CamTrack } from "../../hybrid25d/runtime";
import { frame, FrameOpts } from "../../hybrid25d/camera";
import { castOf } from "../../hybrid25d/roles";
import * as K from "../../hybrid25d/kit3";
type V3 = [number, number, number]; type P = { t: number; p: V3; ease?: "out" | "in" | "inout" }[];
const A = "courier", F = "gamer", B = "waiter", FH = 1.64, sc = (id: string) => castOf(id).scale;
const act = (id: string, p: V3 | P, key: Partial<ActorKey> = {}, tr: Partial<ActorTrack> = {}): ActorTrack => ({ id, mode: "stand", path: typeof p[0] === "number" ? [{ t: 0, p: p as V3 }] : (p as P), keys: [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", ...key }], ...tr });
const fr = (id: string, at: V3, o: FrameOpts = {}) => frame(at, { scale: sc(id), ...o });
const still = (k: CamKey): CamTrack => ({ a: k, b: k, ease: "linear" });
/** one shot: frames, the resting picture in 16:9 and 9:16, and the living camera made from it */
type Shot = Omit<Beat, "from" | "dur" | "cam" | "cam9"> & { n: number; rest: [CamKey, CamKey]; flow: (k: CamKey, d: number, port: boolean) => CamTrack };
const SEAT = 0.43 - 0.3 * FH * sc(F), WIN: V3 = [-1.9, 1.74, -2.6];
const RUN = 3.1, run: P = [{ t: 0, p: [-4.6, 0, 0] }, { t: 3.2, p: [-4.6 + RUN * 3.2, 0, 0] }];
const SHOTS: Shot[] = [
  { id: "promise", n: 44, ...pick("living3"), rest: [fr(A, [-0.62, 0, 0.1], { size: "ms", yaw: 8, side: -0.16 }), fr(A, [-0.62, 0, 0.1], { size: "ms", yaw: 8, port: true })],
    actors: [act(A, [-0.6, 0, 0.1], { expr: "delighted", arms: "finger_up" }, { talk: [[0.2, 1.15]] })], flow: (k, d, port) => K.live3.push(k, { dur: d, port, set: "living3", energy: "normal" }) },
  { id: "friend", n: 36, ...pick("living3"), rest: [fr(F, [1.7, 0, 0], { size: "mcu", yaw: -10 }), fr(F, [1.7, 0, 0], { size: "mcu", yaw: -10, port: true })],
    actors: [act(F, [1.7, 0, 0], { facing: -1, expr: "side_eye", arms: "relaxed" }, { keys: [{ t: 0, facing: -1, expr: "side_eye", arms: "relaxed" }, { t: 0.55, facing: -1, expr: "smug", arms: "thumbs_up" }] })], flow: (k, d, port) => K.live3.drift(k, { dur: d, port, set: "living3", dir: 1 }) },
  { id: "leave", n: 42, ...pick("living3"), rest: [{ pos: [-0.5, 1.5, 3.3], look: [-1.15, 1.25, -1.2], fov: 40 }, { pos: [-0.9, 1.5, 3.9], look: [-1.4, 1.3, -1.2], fov: 50 }],
    actors: [act(A, [{ t: 0, p: [-1.0, 0, 0.1] }, { t: 0.15, p: [-1.0, 0, 0.1] }, { t: 1.15, p: [1.9, 0, 0.3] }], { facing: 1, expr: "determined" }, { mode: "run", gait: "sprint" })], flow: (k, d, port) => K.live3.push(k, { dur: d, port, set: "living3" }) },
  { id: "street", n: 62, ...pick("street3"), rest: [{ pos: [0.2, 1.5, 6.4], look: [0, 1.2, -0.6], fov: 40 }, { pos: [0.1, 1.5, 7.2], look: [0, 1.35, -0.6], fov: 46 }],
    actors: [act(A, run, { facing: 1, expr: "determined" }, { mode: "run", gait: "jog" })], flow: (k, d, port) => { const at = K.pathOf3(run), p = at(0), z = port ? 1.02 : 0.74, q: CamKey = { ...k, pos: [p[0] + 0.35, 1.36, 5.9 * z], look: [p[0], 1.02, 0] }; return K.live3.follow(q, at, { dur: d, port, set: "street3", lead: 0.14 }); } },
  { id: "counter", n: 44, ...pick("cafe3"), rest: [{ pos: [-0.7, 1.55, 4.4], look: [-1.7, 1.15, -1.4], fov: 42 }, { pos: [-1.3, 1.55, 4.8], look: [-1.9, 1.25, -1.4], fov: 50 }],
    actors: [act(A, [-1.3, 0, -0.45], { facing: -1, expr: "nervous", arms: "relaxed" }, { keys: [{ t: 0, facing: -1, expr: "nervous", arms: "relaxed" }, { t: 0.7, facing: -1, expr: "begging", arms: "beg" }] }), act(B, [-2.7, 0, -2.15], { facing: 1, expr: "content", arms: "relaxed" }, { acts: [{ do: "look_around", t: 0.4, dur: 1.1 }] as never })],
    flow: (k, d, port) => K.live3.reveal(k, { dur: d, port, set: "cafe3", stop: 1.0, amt: 0.34, from: [-2.6, 1.3, -1.9] }) },
  { id: "deadpan", n: 26, ...pick("cafe3"), rest: [fr(B, [-2.7, 0, -2.15], { size: "cu", yaw: 14 }), fr(B, [-2.7, 0, -2.15], { size: "cu", yaw: 14, port: true })],
    actors: [act(B, [-2.7, 0, -2.15], { facing: 1, expr: "bored", arms: "relaxed" })], flow: (k) => K.live3.hold(k) },
  { id: "too_late", n: 46, ...pick("living3_night"), rest: [{ pos: [0.55, 1.45, 3.6], look: [0.35, 1.0, -1.1], fov: 42 }, { pos: [-0.08, 1.45, 4.6], look: [-0.08, 1.1, -1.1], fov: 50 }],
    actors: [act(A, [-0.75, 0, 0], { facing: 1, expr: "delighted", arms: "offer_one" }, { prop: "coffee_cup", keys: [{ t: 0, facing: 1, expr: "delighted", arms: "offer_one" }, { t: 0.9, facing: 1, expr: "crushed", arms: "offer_one" }] }), act(F, [0.85, SEAT, -1.72], { stance: "sit_edge", facing: -1, expr: "asleep", arms: "relaxed" }, { floorY: 0 })],
    flow: (k, d, port) => K.swift3.flight(port ? { ...k, pos: [-0.55, 1.42, 2.5], look: [-0.68, 1.22, 0], fov: 40 } : { ...k, pos: [-0.45, 1.4, 2.3], look: [-0.5, 1.2, 0], fov: 38 }, k, { dur: d, t: 0.55, port, set: "living3_night" }) }];
function pick(set: string) { const { light } = K.place3(set); return { set, light }; }
const lay = (cam: (s: Shot, port: boolean) => CamTrack): Beat[] => { let from = 0; return SHOTS.map((s) => { const { n, rest: _r, flow: _l, ...b } = s; const q: Beat = { ...b, from, dur: n, cam: cam(s, false), cam9: cam(s, true) }; from += n; return q; }); };
/** the same scene, every shot on its resting picture, hard cuts */
export const BEFORE: Beat[] = lay((s, port) => still(s.rest[port ? 1 : 0]));
/** the living camera and the joins */
export const AFTER: Beat[] = K.flow3(lay((s, port) => s.flow(s.rest[port ? 1 : 0], s.n / 30, port)), {
  friend: { by: "whip", dir: "right" }, leave: { by: "motion", dir: "left" }, street: { by: "through", at: WIN, near: 0.3 }, counter: { by: "wipe", dir: "right", what: "person" }, deadpan: { by: "crash", at: [-2.62, 1.5, -2.1] }, too_late: { by: "melt" } });
export const DEMO_FRAMES = SHOTS.reduce((a, s) => a + s.n, 0);
