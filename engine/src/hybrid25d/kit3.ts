// Hybrid25D kit 3: one import turns everything on. `import "../../hybrid25d/kit3"` at the top of an episode registers all v3 sets,
// items and HUD kinds; or pull the named helpers from here. Rules and usage: rules/HYBRID-25D-V3.md. Check sheets: Kit3Check.tsx.
import "./items";
import "./hud";
import "./hud2";
import "./hud3";
export * from "./sets/v3/sets3";
export * from "./sets/v3/late3";
export * from "./sets/v3/late3b";
export * from "./sets/v3/late3c";
export * from "./sets/v3/late3d";
export * from "./sets/v3/late3e";
export * from "./home3";
export * from "./haul3";
export * from "./ride3";
export * from "./trip3";
export * from "./vehicles3";
export { KITS3, kitOf, cabinSet, CABIN_LOOK, WORN_LOOK } from "./sets/v3/cabin3";
export type { CabinKit, KitName, CabinLook } from "./sets/v3/cabin3";
export * from "./fx3";
export * from "./animals3";
export * from "./devices3";
export * from "./camera3";
export * from "./flow3";
export { PASS } from "./flowfx3";
export { CAMBOX3 } from "./cambox3";
export { SEAT3, SEAT_PULL, rimPoint } from "./seat3";
export { pinHands, pinMiss, onFigure } from "./hold3";
export type { Pin3 } from "./hold3";
export { bigEdge, blanketEdge } from "./blanket3";
export * from "./lighting3";
export * from "./speech3";
export * from "./sound3";
export * from "./roles3";
export { ACT_NAMES3, GAITS3, crowdAct, footfalls, paceOf, MAX_STEPS } from "./moves3";
export { EXPR3 } from "./expr3";
export { ARMS3, ARMS_FRONT3, FAR_ARM3, STANCES3 } from "./poses3";
export { PROP_KINDS3, HOLD3 } from "./parts/props3";
import type { Beat } from "./showcase";
import type { ActorTrack } from "./performance";
import { SPOT3 } from "./sets/v3/sets3";
import { LIGHT3 } from "./lighting3";
/** landmark montage: the same people in the same pose on 3-6 backdrops, 0.4-0.8 s each, one white frame between */
export const montage3 = (o: { id: string; from: number; sets: string[]; actors: (set: string) => ActorTrack[]; each?: number; flash?: boolean }): Beat[] => { const n = Math.round((o.each ?? 0.6) * 30); return o.sets.map((s, i) => ({ id: `${o.id}_${i + 1}`, from: o.from + i * n, dur: n, set: s, light: LIGHT3[SPOT3[s].light], cam: { a: SPOT3[s].wide, b: SPOT3[s].wide, ease: "linear" }, cam9: { a: SPOT3[s].wide9, b: SPOT3[s].wide9, ease: "linear" }, actors: o.actors(s), hud: o.flash === false ? [] : [{ kind: "freeze3", t0: 0, hold: 0.2, noBorder: true }] } as Beat)); };
/** stage basics of a v3 set for a beat: set, light, wide camera pair. Spread first, then override */
export const place3 = (set: string, light?: keyof typeof LIGHT3): Pick<Beat, "set" | "light" | "cam" | "cam9"> => ({ set, light: LIGHT3[light ?? SPOT3[set].light], cam: { a: SPOT3[set].wide, b: SPOT3[set].wide, ease: "linear" }, cam9: { a: SPOT3[set].wide9, b: SPOT3[set].wide9, ease: "linear" } }) as Pick<Beat, "set" | "light" | "cam" | "cam9">;
