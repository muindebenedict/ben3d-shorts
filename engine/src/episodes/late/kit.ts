// Shared helpers for Acts 2 to 5 (Act 1 keeps its own copy: it is approved and must not move). One `voice(RAW, SAID)` per act gives say / over.
import type { Beat } from "../../hybrid25d/showcase";
import type { ActorKey, ActorTrack } from "../../hybrid25d/performance";
import { frame, FrameOpts } from "../../hybrid25d/camera";
import type { CamKey, CamTrack } from "../../hybrid25d/runtime";
import * as K from "../../hybrid25d/kit3";
import { STUDENTS, CrowdEntry, CrowdPose } from "../../hybrid25d/characters";
import { scaleOf } from "./cast";
export type V3 = [number, number, number]; export type Item = Record<string, unknown> & { kind: string }; export type P = { t: number; p: V3; ease?: "out" | "in" | "inout" }[]; export type Key = Partial<ActorKey>; export type Tr = Partial<ActorTrack>; export type On = { t: number; v: number }[];
export type Shot = [string, number, (d: number, z: number) => Omit<Beat, "id" | "from" | "dur">];
export const FH = 1.64;
/** SHOTS -> beats: whole frames, every shot ends where the next one starts */
export const beatsOf = (n: number, shots: Shot[], frames: number): Beat[] => { const F = shots.map(([, s]) => Math.round(s * 30)); return shots.map(([id, , f], i) => { const from = F[i], dur = (F[i + 1] ?? frames) - from; return { ...f(dur / 30, from / 30), id: `a${n}_${id}`, from, dur } as Beat; }); };

// ---------- voice ----------
export const voice = (raw: unknown, said: Record<string, string> = {}) => { const words = K.wordsOf(raw as never).map((x) => ({ ...x, w: said[x.w.replace(/["“”]/g, "")] ?? x.w }));
  const say = (z: number, id: string, from: number, to: number, mood: "neutral" | "happy" | "tired" | "sly" = "neutral", stress?: string[]) => K.castSpeech(words, [{ id, from, to, mood, stress }], z)[id];
  /** the narrator talks over this person: brows, blinks and small nods follow the words, the mouth stays shut */
  const over = (z: number, from: number, to: number) => ({ ...say(z, "x", from, to), mouth: false, gestures: false, face: false, energy: 0.55 });
  /** speaks without extra hand gestures: for hands that hold something */
  const mouth = (z: number, id: string, from: number, to: number, mood: "neutral" | "happy" | "tired" | "sly" = "neutral", stress?: string[]) => ({ ...say(z, id, from, to, mood, stress), gestures: false });
  return { words, say, over, mouth }; };

// ---------- people ----------
export const act = (id: string, p: V3 | P, key: Key = {}, tr: Tr = {}): ActorTrack => ({ id, mode: "stand", path: typeof p[0] === "number" ? [{ t: 0, p: p as V3 }] : (p as P), keys: [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", ...key }], ...tr });
export const walk = (id: string, from: V3, to: V3, t: [number, number], gait: ActorTrack["gait"], key: Key = {}, tr: Tr = {}): ActorTrack => act(id, [{ t: 0, p: from }, ...(t[0] > 0 ? [{ t: t[0], p: from }] : []), { t: t[1], p: to }], { facing: to[0] >= from[0] ? 1 : -1, ...key }, { mode: "walk", gait, ...tr });
/** constant speed along x that goes on after the cut (no brake dip in the last frames) */
export const move = (from: V3, v: number, d: number, vz = 0): P => [{ t: 0, p: from }, { t: d + 0.5, p: [from[0] + v * (d + 0.5), from[1], from[2] + vz * (d + 0.5)] }];
export const shift = (path: P, dx: number, dy = 0, dz = 0): P => path.map((k) => ({ ...k, p: [k.p[0] + dx, k.p[1] + dy, k.p[2] + dz] as V3 }));
/** the same path with y set to a floor height */
export const ground = (path: P, dx = 0, dz = 0, y = 0): P => path.map((k) => ({ ...k, p: [k.p[0] + dx, y, k.p[2] + dz] as V3 }));
/** path height for stance "sit_edge" on a seat this high */
export const sitY = (seat: number, id: string) => seat - 0.3 * FH * scaleOf(id);
/** path height for stance "sit_floor" (legs in front) on a surface this high */
export const lapY = (top: number, id: string) => top - 0.075 * FH * scaleOf(id);
export const sit = (id: string, p: V3 | P, seat: number, key: Key = {}, tr: Tr = {}): ActorTrack => { const y = sitY(seat, id), path = (typeof p[0] === "number" ? [{ t: 0, p: p as V3 }] : (p as P)).map((k) => ({ ...k, p: [k.p[0], k.p[1] + y, k.p[2]] as V3 })); return act(id, path, { stance: "sit_edge", ...key }, { floorY: path[0].p[1] - y, ...tr }); };

// ---------- camera ----------
export const fr = (id: string, at: V3, o: FrameOpts = {}) => frame(at, { scale: scaleOf(id), ...o });
export const hold = (k: CamKey, d: number, perS = 0.012): CamTrack => K.cam3.push(k, { dur: d, perS });
export const shot = (o: { yaw?: number; pitch?: number; dist: number; fov?: number; roll?: number }, p: V3) => K.lookAt3(p, o);
/** a head in the middle of the picture; cover = frame height in figure heights (0.42 = close-up) */
export const headCam = (id: string, at: V3, o: { cover?: number; yaw?: number; dy?: number } = {}): CamKey => { const h = FH * scaleOf(id), fov = 32; return K.lookAt3([at[0], at[1] + (0.82 + (o.dy ?? 0)) * h, at[2]], { yaw: o.yaw ?? 0, pitch: 0, dist: ((o.cover ?? 0.5) * h) / 2 / Math.tan((fov * Math.PI) / 360), fov }); };
/** hold k, then jump to k1 at t in five frames */
export const punch = (k: CamKey, k1: CamKey, t: number): CamTrack => ({ a: k, keys: [{ t, k, ease: "snap" }, { t: t + 0.16, k: k1, ease: "linear" }], b: k1, ease: "linear" });
export const glide = (a: CamKey, b: CamKey, ease: "linear" | "inout" | "out" | "in" = "inout"): CamTrack => ({ a, b, ease });

// ---------- things on screen ----------
export const chip = (text: string, icon: string, t0: number, o: Record<string, unknown> = {}): Item => ({ kind: "chip3", text, icon, t0, x: 0.05, y: 0.125, s: 1.15, ...o });
export const pill = (text: string, o: Record<string, unknown> = {}): Item => ({ kind: "pill3", text, s: 1.5, col: "#F2C14E", t0: 0.1, ...o });
export const fx = (name: string, at: V3, o: Record<string, unknown> = {}): Item => ({ kind: "fx3", fx: name, at, ...o });
/** soft dust at a landing: [x, y, z, way it rolls] */
export const soft = (t0: number, at: [number, number, number, 1 | -1][], s = 0.75): Item[] => at.map(([x, y, z, dir]) => ({ kind: "fx3", fx: "soft_dust", t0, at: [x, y, z] as V3, dir, s }));
export const crowd = (list: [string, CrowdPose, V3 | P, number?, boolean?][], q = 0.7): Item => ({ kind: "crowd", q, list: list.map(([who, pose, p, v, flip]): CrowdEntry => ({ who, pose, v: v ?? 0, flip, path: typeof p[0] === "number" ? [{ t: 0, p: p as V3 }] : (p as P) })) });

// ---------- carrying: two officers and a big thing that travels on Haul3 { path, yaw, rock } ----------
export type Grip = { near: V3; far: V3; shape?: K.Pin3["shape"]; over?: number };
/** pin of one carrier: both palms are points of the thing (x, y, z from the middle of its floor) */
export const gripOn = (o: K.Haul3, d: number, g: Grip, on?: On): K.Pin3 => ({ near: K.spotOn(o, d, g.near), far: K.spotOn(o, d, g.far), on, shape: g.shape ?? { near: "round", far: "backfist" }, over: g.over ?? 0.6 });
export type Load = { dx: number; dxR?: number; dz?: number; L: Grip; R: Grip };
/** where hands go on every big thing. L = the carrier on the left (Brick), R = on the right (Bean, shorter) */
export const LOADS: Record<string, Load> = {
  fridge: { dx: 0.84, dz: 0.2, L: { near: [-0.42, 0.62, 0.3], far: [-0.34, 0.8, -0.1] }, R: { near: [0.42, 0.42, 0.3], far: [0.34, 0.56, -0.1] } },
  toilet: { dx: 0.6, dz: -0.12, L: { near: [-0.235, 0.7, -0.24], far: [-0.2, 0.76, -0.42] }, R: { near: [0.14, 0.33, 0.27], far: [0.2, 0.28, 0.02] } },
  sofa: { dx: 1.42, dxR: 1.34, dz: 0.2, L: { near: [-1.06, 0.54, 0.32], far: [-1.02, 0.44, -0.06] }, R: { near: [1.06, 0.46, 0.32], far: [1.02, 0.38, -0.06] } },
  tub: { dx: 1.12, dxR: 1.06, dz: 0.12, L: { near: [-0.74, 0.68, 0.26], far: [-0.66, 0.57, 0], shape: { near: "drape", far: "backfist" } }, R: { near: [0.75, 0.6, 0.2], far: [0.64, 0.52, 0] } },
  chair: { dx: 0.58, dz: 0.12, L: { near: [-0.24, 0.46, 0.16], far: [-0.18, 0.5, -0.1] }, R: { near: [0.24, 0.4, 0.16], far: [0.18, 0.44, -0.1] } } };
const speed = (path: P | undefined, dir: 1 | -1) => (path && path.length > 1 && Math.sign(path[1].p[0] - path[0].p[0]) === dir ? { backstep: true } : {});
/** Brick on the left, Bean on the right of the thing, both walking with it. keysB / keysE add keys (landing, breathing) */
export const crew = (load: Load, o: K.Haul3, d: number, x: { brick?: Tr; bean?: Tr; keysB?: Key[]; keysE?: Key[]; on?: On; gait?: ActorTrack["gait"]; /** the short one needs more steps */ gaitE?: ActorTrack["gait"]; walk?: boolean; still?: boolean } = {}): ActorTrack[] => { const path: P = (o.path as P) ?? [{ t: 0, p: o.at ?? [0, 0, 0] }], mv = !x.still && path.length > 1 && (x.walk ?? true), dz = load.dz ?? 0.12, m = mv ? { mode: "walk" as const, gait: x.gait ?? "march", armsRun: true } : {};
  return [act("brick", ground(path, -load.dx, dz), {}, { ...m, ...speed(mv ? path : undefined, -1), pin: gripOn(o, d, load.L, x.on), keys: [{ t: 0, facing: 1, expr: "pained", arms: "carry_two" }, ...((x.keysB ?? []) as ActorKey[])], ...x.brick }),
    act("bean", ground(path, load.dxR ?? load.dx, dz), {}, { ...m, ...(mv && x.gaitE ? { gait: x.gaitE } : {}), ...speed(mv ? path : undefined, 1), pin: gripOn(o, d, load.R, x.on), keys: [{ t: 0, facing: -1, expr: "determined", arms: "carry_two" }, ...((x.keysE ?? []) as ActorKey[])], ...x.bean })]; };
/** a thing coming down: carried at height h until t, on the floor at t + 0.22 */
export const drop = (p: V3, h: number, t: number): P => [{ t: 0, p: [p[0], p[1] + h, p[2]] }, { t, p: [p[0], p[1] + h, p[2]], ease: "in" }, { t: t + 0.22, p }];
/** hands let go once it stands */
export const letGo = (t: number): On => [{ t: 0, v: 1 }, { t: t + 0.4, v: 1 }, { t: t + 0.6, v: 0 }];
/** the carriers bend with it, then stand up and breathe */
export const downKeys = (t: number, expr = "exhausted"): Key[] => [{ t: t - 0.05, stance: "squat", tr: 0.24 } as Key, { t: t + 0.42, stance: "stand", arms: "relaxed", expr, tr: 0.26 } as Key];

// ---------- beds ----------
export const bed = (o: K.Bed3): Item => ({ kind: "bed3", ...o });
export const onBed = (id: string, o: K.Bed3, d: number, key: Key = {}, tr: Tr = {}) => { const path = K.bedSpot(o, d); return act(id, path, { stance: "sit_floor", expr: "calm", ...key }, { floorY: path[0].p[1], ...tr }); };
export const sleeper = (id: string, o: K.Bed3, d: number, key: Key = {}, tr: Tr = {}) => { const l = K.bedLie(o, d); return act(id, l.path, { expr: "asleep", arms: "lie_still", ...key }, { roll: l.roll, floorY: l.path[0].p[1] - 0.2, ...tr }); };
export const headOf = (o: K.Bed3, id = "you"): V3 => { const l = K.bedLie(o, 0), a = l.roll[0].v, p = l.path[0].p, h = 0.8 * FH * scaleOf(id); return [p[0] - Math.sin(a) * h + Math.cos(a) * 0.1, p[1] + Math.cos(a) * h + Math.sin(a) * 0.1, p[2]]; };
export const HOMEBED: K.Bed3 = { at: K.KID3.bed, mode: "sleep" };
export const grab = (o: K.Bed3, d: number, x: number, h: number, z: number) => K.bedSpot(o, d, { x, y: h - 0.53, z });
export const liftHead = (o: K.Bed3, d: number, under = true): K.Pin3 => ({ near: grab(o, d, -1.08, 0.54, 0.64), far: under ? grab(o, d, -0.87, 0.25, 0.63) : grab(o, d, -1.05, 0.43, 0.3), shape: { near: "round", far: under ? "under" : "backfist" }, over: 0.8 }), liftFoot = (o: K.Bed3, d: number): K.Pin3 => ({ near: grab(o, d, 1.08, 0.37, 0.64), far: grab(o, d, 1.03, 0.43, 0.2), shape: { near: "round", far: "backfist" }, over: 0.8 });
/** both hands on the edge of the blanket */
export const holdCover = (o: K.Bed3, d: number, on?: On, gap = 0.12, dy = -0.06): K.Pin3 => { const [near, far] = K.blanketGrip(o, d, gap).map((w) => w.map((k) => ({ ...k, p: [k.p[0], k.p[1] + dy, k.p[2]] as V3 }))); return { near, far, on, elbow: "down", shape: "drape", over: 0.7 }; };

// ---------- the class ----------
const KIDS = K.CLASS3.row1.map((x, i) => [x, K.CLASS3.z1, i] as const).concat(K.CLASS3.row2.map((x, i) => [x, K.CLASS3.z2, i + 5] as const)), WHO = Array.from({ length: 10 }, (_, i) => STUDENTS[(i * 3 + 1) % STUDENTS.length]);
export const kids = (pose: CrowdPose = "stare_desk", s = 0, skip: number[] = []): Item => ({ kind: "crowd", q: 0.8, list: KIDS.filter(([, , i]) => !skip.includes(i)).map(([x, z, i]): CrowdEntry => ({ who: WHO[i], pose, v: i * 2 + s, flip: x > -0.4, path: [{ t: 0, p: [x, 0, z] }] })) });
export const CLASS = K.place3("geo_class3"), HALL = K.place3("home_hall3"), HALLN = K.place3("home_hall3", "night_room"), ROOM = K.place3("kid_room3"), ROOMN = K.place3("kid_room3", "night_room"), STOP = K.place3("bus_stop3"), SQ = K.place3("clock_square3"), STREET = K.place3("street3", "day_blue"), HOMEWARD = K.place3("street3", "low_sun"), TEACH = K.CLASS3.teacher;
export const door = (o: Record<string, unknown> = {}): Item => ({ kind: "home_door3", at: K.HALL3.hinge, ry: 0, years: 11, ...o }), roomDoor = (o: Record<string, unknown> = {}): Item => ({ kind: "home_door3", at: K.KID3.door, ry: Math.PI / 2, years: 0, ...o });
/** the kick act touches the door 0.27 s after it starts */
export const foot = (t: number) => t - 0.27;
/** the watch that decides everything: minutes of the day */
export const watch = (keys: On, danger: number, o: Record<string, unknown> = {}): Item => ({ kind: "meter3", look: "watch", fmt: "clock", keys, min: danger - 12, max: danger + 0.01, danger, x: 0.72, y: 0.5, size: 0.94, ...o });
export type { CamKey, CamTrack };
