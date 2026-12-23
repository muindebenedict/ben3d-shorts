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
const out = (id: string, type: T, from: number, sit: Sit[], at: { look?: [number, number, number]; yaw?: number; pitch?: number; dist?: number; fov?: number; glass?: boolean } = {}, col?: string): Beat => { const path = [{ t: 0, p: P }], v = { type, path }, look = at.look ?? [0.05, 1.02, 2.6], S0 = K.VEHICLES3[type].seats[1] ?? K.VEHICLES3[type].seats[0];
  const c = at.glass ? K.cam3.windscreen([P[0] + S0[0], P[1] + S0[1] + 0.35, P[2]]) : (() => { const q = K.lookAt3(look, { yaw: at.yaw ?? 10, pitch: at.pitch ?? 7, dist: at.dist ?? 3.5, fov: at.fov ?? 34 }); return { a: q, b: q, ease: "linear" as const }; })();
  return { ...S, id, from, dur: 1, cam: c, items: [{ kind: "vehicle3", type, lhd: true, path, ...(col ? { col } : {}) }], actors: sit.map(([who, seat, arms, view]) => ({ id: who, mode: "stand", path: K.rideTrack(v as never, seat, { who, cast: CAST }), keys: [{ t: 0, facing: 1, expr: "calm", arms: arms ?? "relaxed", stance: "drive", ...(view ? { view } : {}) }] })) } as unknown as Beat; };
const inn = (id: string, set: string, from: number): Beat => { const c = K.SPOT3[set]; return { set, light: K.LIGHT3.day_rich, id, from, dur: 1, cam: { a: c.wide, b: c.wide, ease: "linear" }, actors: [{ id: "you", mode: "stand", path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }] }] } as unknown as Beat; };
export const CARS: Beat[] = [out("sedan_out", "sedan", 0, [["you", 1, "wheel_side"]], {}, "#3f7fb5"), out("taxi_out", "taxi", 1, [["you", 1, "wheel_side"]]), inn("family_in", "family_cabin3", 2), inn("taxi_in", "taxi_cabin3", 3),
  out("family_out", "suv", 4, [["father", 1, "wheel_side"], ["mother", 0, "relaxed", "three_quarter"], ["son", 2]], { look: [0, 1.05, 2.6], yaw: -16, dist: 4.6 }), out("glass", "sedan", 5, [["father", 1, "wheel_side"], ["mother", 0]], { glass: true }, "#3f7fb5"),
  out("bus_out", "bus", 6, [["driver", 0, "wheel_side"], ["mother", 1], ["son", 2], ["elder", 3]], { look: [2.7, 1.9, 2.6], yaw: 8, pitch: 4, dist: 6.5 }), out("pickup_out", "pickup", 7, [["father", 1, "wheel_side"]], { look: [0.3, 1.15, 2.6], yaw: 24, dist: 4.4 })];
export const ProofCars: React.FC = () => <Hybrid25DStage beats={CARS} cast={CAST} style="v2" shadowMode="crisp" fluid />;
