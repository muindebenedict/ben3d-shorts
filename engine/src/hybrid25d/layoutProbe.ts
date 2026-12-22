// Node-side entry for scripts/h25-layout-check.mjs: the pure camera / performance / anchor code, no rendering.
export { camAt, projectPoint } from "./runtime";
export { pathAt, resolveActor } from "./performance";
export { partPoint, handPoint, elbowPoint } from "./rig2d";
export { GROUNDS } from "./registry";
export { bucketPoint, bucketPose, craterAt, gliderNose, rampTop, cartPoint, LOOP, RAIL, F, FIN } from "./itemMath";
export { castOf } from "./roles";
export { WORLD_FIG_H } from "./metrics";
export { FRICTION_CAST } from "../episodes/friction/cast";
export { POSTERS, rampY } from "./sets/school/anchors";
import { FAIR_SIGNS } from "./sets/school/Act3Sets";
export const SIGNS: Record<string, { name: string; x: number; y: number; z: number; w: number; h: number }[]> = { gym_fair: FAIR_SIGNS, gym_fair_ramp: FAIR_SIGNS, gym_aisle: FAIR_SIGNS };
export { ACT2, ACT2_FRAMES } from "../episodes/friction/act2";
export { ACT3, ACT3_FRAMES } from "../episodes/friction/act3";
export { ACT4, ACT4_FRAMES } from "../episodes/friction/act4";
export { ACT5, ACT5_FRAMES } from "../episodes/friction/act5";
