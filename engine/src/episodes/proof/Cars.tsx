// Proof still: the same car body as a family car and as a taxi, outside and inside. Four single frames, joined by the workflow.
import React from "react";
import { Hybrid25DStage } from "../../hybrid25d/Stage";
import { castPresets } from "../../hybrid25d/characters";
import { applyOverride } from "../../hybrid25d/roles";
import * as K from "../../hybrid25d/kit3";
import type { Beat } from "../../hybrid25d/showcase";
const CAST = { ...castPresets, you: applyOverride(castPresets.you as never, { outfit: { base: "hoodie", overlays: ["seat_belt"] } } as never) } as typeof castPresets;
const S = K.place3("street3"), P: [number, number, number] = [0, -0.12, 2.6];
const out = (id: string, type: "sedan" | "taxi", from: number, who: string): Beat => { const path = [{ t: 0, p: P }]; return { ...S, id, from, dur: 1, cam: K.cam3.face([0, 0, 0]) && { a: K.lookAt3([0.05, 1.02, 2.6], { yaw: 10, pitch: 7, dist: 3.5, fov: 34 }), b: K.lookAt3([0.05, 1.02, 2.6], { yaw: 10, pitch: 7, dist: 3.5, fov: 34 }), ease: "linear" }, items: [{ kind: "vehicle3", type, lhd: true, path, ...(type === "sedan" ? { col: "#3f7fb5" } : {}) }],
  actors: [{ id: who, mode: "stand", pull: 0.2, path: K.rideTrack({ type, path }, 1, { who, cast: CAST }), keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }] }] } as unknown as Beat; };
const inn = (id: string, set: string, from: number): Beat => { const c = K.SPOT3[set]; return { set, light: K.LIGHT3.day_rich, id, from, dur: 1, cam: { a: c.wide, b: c.wide, ease: "linear" }, actors: [{ id: "you", mode: "stand", pull: 0.2, path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, facing: 1, expr: "calm", arms: "wheel_side", stance: "drive" }] }] } as unknown as Beat; };
export const CARS: Beat[] = [out("sedan_out", "sedan", 0, "you"), out("taxi_out", "taxi", 1, "you"), inn("family_in", "family_cabin3", 2), inn("taxi_in", "taxi_cabin3", 3)];
export const ProofCars: React.FC = () => <Hybrid25DStage beats={CARS} cast={CAST} style="v2" shadowMode="crisp" fluid />;
