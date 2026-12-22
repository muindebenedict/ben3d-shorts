// Node-side entry for scripts/h25-layout-check.mjs: the pure camera / performance / anchor code, no rendering.
export { camAt, projectPoint } from "./runtime";
export { pathAt, resolveActor } from "./performance";
export { partPoint, handPoint } from "./rig2d";
export { castOf } from "./roles";
export { WORLD_FIG_H } from "./metrics";
export { FRICTION_CAST } from "../episodes/friction/cast";
export { POSTERS, rampY } from "./sets/school/anchors";
export { ACT2, ACT2_FRAMES } from "../episodes/friction/act2";
export { ACT3, ACT3_FRAMES } from "../episodes/friction/act3";
