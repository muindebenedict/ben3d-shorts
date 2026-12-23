// Proof still: the same car body as a family car and as a taxi, outside and inside. Eight single frames, joined by the workflow.
import React from "react";
import { Hybrid25DStage } from "../../hybrid25d/Stage";
import { castPresets } from "../../hybrid25d/characters";
import { applyOverride } from "../../hybrid25d/roles";
import * as K from "../../hybrid25d/kit3";
import type { Beat } from "../../hybrid25d/showcase";
const CAST = { ...castPresets, you: applyOverride(castPresets.you as never, { outfit: { base: "hoodie", overlays: ["seat_belt"] } } as never) } as typeof castPresets;
const S = K.place3("street3"), P: [number, number, number] = [0, -0.12, 2.6];
type T = K.Vehicle3; type Sit = [who: string, seat: number, arms?: string, view?: string];
const out = (id: string, type: T, from: number, sit: Sit[], at: { look?: [number, number, number]; yaw?: number; pitch?: number; dist?: number; fov?: number; glass?: boolean; near?: boolean } = {}, col?: string): Beat => { const path = [{ t: 0, p: P }], v = { type, path }, look = at.look ?? [0.05, 1.02, 2.6], S0 = K.VEHICLES3[type].seats[1] ?? K.VEHICLES3[type].seats[0];
  const c = at.glass ? K.cam3.windscreen([P[0] + S0[0], P[1] + S0[1], P[2]]) : (() => { const q = K.lookAt3(look, { yaw: at.yaw ?? 10, pitch: at.pitch ?? 7, dist: at.dist ?? 3.5, fov: at.fov ?? 34 }); return { a: q, b: q, ease: "linear" as const }; })();
  return { ...S, id, from, dur: 1, cam: c, items: [{ kind: "vehicle3", type, lhd: !at.near, path, ...(col ? { col } : {}) }], actors: sit.map(([who, seat, arms, view]) => ({ id: who, mode: "stand", path: K.rideTrack(v as never, seat, { who, cast: CAST }), keys: [{ t: 0, facing: 1, expr: "calm", arms: arms ?? "relaxed", stance: "drive", ...(view ? { view } : {}) }] })) } as unknown as Beat; };
const inn = (id: string, set: string, from: number): Beat => { const c = K.SPOT3[set]; return { set, light: K.LIGHT3.day_rich, id, from, dur: 1, cam: { a: c.wide, b: c.wide, ease: "linear" }, actors: [{ id: "you", mode: "stand", path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }] }] } as unknown as Beat; };
export const CARS: Beat[] = [out("sedan_out", "sedan", 0, [["you", 1, "wheel_side"]], {}, "#3f7fb5"), out("taxi_out", "taxi", 1, [["you", 1, "wheel_side"]]), inn("family_in", "family_cabin3", 2), inn("taxi_in", "taxi_cabin3", 3),
  out("family_out", "suv", 4, [["father", 0, "wheel_side"], ["mother", 1], ["son", 2]], { look: [0, 1.05, 2.6], yaw: 14, dist: 4.6, near: true }), out("glass", "sedan", 5, [["father", 1, "wheel_side"], ["mother", 0]], { glass: true }, "#3f7fb5"),
  out("bus_out", "bus", 6, [["driver", 0, "wheel_side"], ["mother", 1], ["son", 2], ["elder", 3]], { look: [2.2, 1.75, 2.6], yaw: 8, pitch: 4, dist: 8 }), out("pickup_out", "pickup", 7, [["father", 1, "wheel_side"]], { look: [0.1, 1.15, 2.6], yaw: 6, dist: 4.4 })];
export const ProofCars: React.FC = () => <Hybrid25DStage beats={CARS} cast={CAST} style="v2" shadowMode="crisp" fluid />;

/** six seconds of driving: past the camera, inside over a bump, through the windscreen */
const go = (type: T, x0: number, v: number) => ({ type, path: [{ t: 0, p: [x0, P[1], P[2]] as [number, number, number] }, { t: 2, p: [x0 + v * 2, P[1], P[2]] as [number, number, number] }] });
const V1 = go("taxi", -4, 3.4), V3 = go("sedan", -5, 3), at = (x: number, y: number, yaw: number, dist: number) => K.lookAt3([x, y, 2.6], { yaw, pitch: 7, dist, fov: 34 }), seatX = K.VEHICLES3.sedan.seats[1];
const glassCam = (x: number) => K.cam3.windscreen([x + seatX[0], P[1] + seatX[1], P[2]]).a;
export const DRIVE: Beat[] = [
  { ...S, id: "drive_by", from: 0, dur: 60, cam: { a: at(-3.6, 1.0, 14, 4.2), b: at(2.9, 1.0, 4, 3.9), ease: "linear" }, items: [{ kind: "vehicle3", lhd: true, hops: [1.1], ...V1 }], actors: [{ id: "you", mode: "stand", path: K.rideTrack({ ...V1, hops: [1.1] } as never, 1, { who: "you", cast: CAST }), keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }, { t: 1.15, expr: "surprised" }] }] },
  { set: "taxi_cabin3", light: K.LIGHT3.day_rich, setOpts: { speed: 5.4, bump: [0.7], brake: 1.6 }, id: "inside", from: 60, dur: 60, cam: { a: K.SPOT3.taxi_cabin3.wide, b: K.SPOT3.taxi_cabin3.wide, ease: "linear" }, actors: [{ id: "you", mode: "stand", bump: [0.7], path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }, { t: 0.74, expr: "surprised" }, { t: 1.3, expr: "content", arms: "wheel_one" }] }] },
  { ...S, id: "glass_drive", from: 120, dur: 60, cam: { a: glassCam(-5), b: glassCam(1), ease: "linear" }, items: [{ kind: "vehicle3", lhd: true, col: "#3f7fb5", ...V3 }], actors: [{ id: "father", mode: "stand", path: K.rideTrack(V3 as never, 1, { who: "father", cast: CAST }), keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }] }, { id: "mother", mode: "stand", path: K.rideTrack(V3 as never, 0, { who: "mother", cast: CAST }), keys: [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", stance: "drive" }, { t: 0.9, expr: "content" }] }] },
] as unknown as Beat[];
export const ProofDrive: React.FC = () => <Hybrid25DStage beats={DRIVE} cast={CAST} style="v2" shadowMode="crisp" fluid />;
