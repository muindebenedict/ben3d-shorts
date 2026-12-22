// Act 3 sets: Gym A at the fair, 2:01 PM, built on the Act 1 gym (makeGymA) so the cold open and Act 3 share one room.
// Downhill line (+x along the lane z = FAIR.lane): stage + wooden ramp (Devon's cart on it, the wedge under the front caster) ->
// bubble booth beside the ramp foot -> Sam's booth -> the display rows (the glide aisle) -> judges' table -> trophy podium.
import * as THREE from "three";
import { SetBatch, V3 } from "../kit3d";
import { registerGround } from "../../registry";
import { sign } from "./common";
import { makeGymA, project, fairTable, GYM } from "./GymA";
import { TT, mat, woodM, paintM, steel, chrome, rbox, strut, quad, contact, glow, ao } from "./look";
import { samBooth, POSTERS } from "./Act2Sets";
import { wallClock, TABLE } from "./kitA2";
void POSTERS;

const STAGE_H = 0.75, TOP = -15.6, FOOT = -12.2;
export const FAIR = {
  center: [-6, 0, -0.5] as V3, lane: 1.2,
  stage: { x0: -17, x1: TOP, z0: -0.9, z1: 2.7, h: STAGE_H },
  ramp: { top: TOP, foot: FOOT, z0: 0.45, z1: 1.95, h: STAGE_H, slope: STAGE_H / (FOOT - TOP) },
  bubble: { table: [-12.85, 0, -0.45] as V3, crate: [-11.45, 0, 0.32] as V3, bucket: [-11.45, 0.5, 0.32] as V3 },
  sam: { x: -9.0, z: -0.3, top: TABLE.h }, rowA: [-5.9, -3.4, -0.9], rowB: [-9.6, -7.0, -4.4, -1.8], rowBz: 3.25,
  judges: GYM.judges, podium: [12.4, 0, -2.7] as V3, cone: [-6.6, 0, 3.45] as V3,
};
/** height of the ramp deck at x (0 on the gym floor, STAGE_H on the stage) */
export const fairY = (x: number) => (x >= FOOT ? 0 : x <= TOP ? STAGE_H : (FOOT - x) * FAIR.ramp.slope);
export const RAMP_A = Math.atan(FAIR.ramp.slope);
/** height of the walkable surface at (x, z): stage top, ramp deck (and its raised side edges), gym floor. Named "fair_ramp" for actor tracks */
export const fairG = (x: number, z: number) => { const { ramp: r, stage: s } = FAIR; if (x <= r.top) return z >= s.z0 && z <= s.z1 ? s.h : 0; if (x >= r.foot || z < r.z0 - 0.06 || z > r.z1 + 0.06) return 0; return fairY(x) + (z > r.z1 || z < r.z0 ? 0.07 : 0); };
registerGround("fair_ramp", fairG);
/** readable signs of the fair (lettering area only): no overlay may sit on them (h25-layout-check "sign") */
export const FAIR_SIGNS = [{ name: "GIANT BUBBLES! board", x: -12.85, y: 1.24, z: -0.628, w: 0.9, h: 0.6 }, { name: "DEVON'S MEGA VOLCANO sign", x: -16.35, y: 1.93, z: 0.095, w: 0.8, h: 0.54 }, { name: "Sam's MAGNET GLIDER board", x: -9.0, y: FAIR.sam.top + 0.62, z: -0.508, w: 0.9, h: 0.24 }];

const tri = (x0: number, x1: number, h: number) => { const s = new THREE.Shape(); s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, h); s.closePath(); return new THREE.ShapeGeometry(s); };
function stageAndRamp(b: SetBatch) {
  const { x0, x1, z0, z1, h } = FAIR.stage, deck = woodM("#D49A5B", 7), navy = paintM("#2B3A66"), yel = paintM("#F7C533"), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.geo(deck, rbox(x1 - x0, 0.06, z1 - z0, 0.012), [cx, h - 0.03, cz]); b.box(navy, [cx, (h - 0.06) / 2, z1 - 0.02], [x1 - x0, h - 0.06, 0.04]); b.box(navy, [x1 - 0.02, (h - 0.06) / 2, cz], [0.04, h - 0.06, z1 - z0]);
  b.geo(yel, rbox(x1 - x0 + 0.02, 0.05, 0.05, 0.01), [cx, h - 0.075, z1]); b.geo(yel, rbox(0.05, 0.05, z1 - z0, 0.01), [x1, h - 0.075, cz]); contact(b, [cx + 0.1, 0, cz], x1 - x0 + 0.6, z1 - z0 + 0.6, 0.8);
  // the ramp: glossy plank deck, raised side edges (the "edge" you slide up), filled navy sides, a steel nosing at the foot
  const r = FAIR.ramp, L = Math.hypot(r.foot - r.top, r.h), mx = (r.top + r.foot) / 2, my = r.h / 2, w = r.z1 - r.z0, mz = (r.z0 + r.z1) / 2, a = RAMP_A, n: V3 = [Math.sin(a), Math.cos(a), 0];
  b.geo(mat("#ffffff", { t: TT.planks("#D9A262", 9, { gloss: true }), bump: 0.8, gloss: 60 }), rbox(L, 0.05, w, 0.01), [mx - n[0] * 0.025, my - n[1] * 0.025, mz], [0, 0, -a]);
  for (const s of [-1, 1]) { const z = s < 0 ? r.z0 - 0.03 : r.z1 + 0.03; b.geo(woodM("#B9783F", 3), rbox(L + 0.04, 0.12, 0.06, 0.012), [mx + n[0] * 0.01, my + n[1] * 0.01, z], [0, 0, -a]); b.geo(mat("#2B3A66", { side: THREE.DoubleSide }), tri(r.foot, r.top, r.h), [0, 0, z + s * 0.031]); }
  b.geo(steel(), rbox(0.08, 0.012, w + 0.14, 0.004), [r.foot + 0.03, 0.006, mz]); contact(b, [mx + 0.3, 0, mz], L + 0.6, w + 0.7, 0.6, 0);
  // Devon's sign on an easel at the top of the ramp
  { const x = -16.35, z = 0.05, y = h, art = sign("devonsign", 512, 360, "#FFF6DC", [{ s: "DEVON'S", y: 0.25, px: 92, col: "#D8332A" }, { s: "MEGA", y: 0.53, px: 96, col: "#23314A" }, { s: "VOLCANO", y: 0.8, px: 84, col: "#E0701E" }]);
    for (const s of [-1, 1]) strut(b, woodM("#8A5A33", 2), [x + s * 0.34, y, z + 0.18], [x + s * 0.24, y + 1.55, z], 0.035, true); strut(b, woodM("#8A5A33", 2), [x, y, z - 0.35], [x, y + 1.5, z - 0.02], 0.03, true);
    b.box(mat("#FFFDF5"), [x, y + 1.18, z + 0.03], [0.86, 0.62, 0.02], [-0.08, 0, 0]); b.geo(mat("#ffffff", { t: { map: art as THREE.CanvasTexture } }), quad(0.84, 0.6), [x, y + 1.18, z + 0.045], [-0.08, 0, 0]); contact(b, [x, y + 0.002, z], 0.9, 0.6, 0.7); }
}
function bubbleBooth(b: SetBatch) {
  const [x, , z] = FAIR.bubble.table; fairTable(b, x, z, 1.6, 0.75, 0.78, "#8D62BE");
  const art = sign("bubbleboard", 512, 416, "#FFFDF5", [{ s: "GIANT", y: 0.3, px: 104, col: "#C2408A" }, { s: "BUBBLES!", y: 0.62, px: 104, col: "#2F79C2" }], (c, W, H) => { for (let i = 0; i < 9; i++) { c.strokeStyle = ["#7FD0F0", "#F48FB8", "#B49AE6"][i % 3]; c.lineWidth = 7; c.beginPath(); c.arc(40 + ((i * 97) % (W - 80)), H * (0.82 + 0.08 * Math.sin(i * 2.1)), 14 + (i % 3) * 9, 0, 7); c.stroke(); } });
  b.box(mat("#FFFDF5"), [x, 1.2, z - 0.19], [0.95, 0.78, 0.02]); b.geo(mat("#ffffff", { t: { map: art as THREE.CanvasTexture } }), quad(0.94, 0.76), [x, 1.2, z - 0.178]);
  for (let i = 0; i < 3; i++) { const X = x - 0.5 + i * 0.22; strut(b, mat(["#F48FB8", "#7FD0F0", "#F7C533"][i]), [X, 0.8, z + 0.15], [X + 0.12, 0.83, z + 0.24], 0.018, true); b.geo(mat(["#F48FB8", "#7FD0F0", "#F7C533"][i], { gloss: 60 }), new THREE.TorusGeometry(0.05, 0.008, 6, 20), [X + 0.17, 0.83, z + 0.27], [Math.PI / 2, 0, 0]); }
  // the crate the open bucket stands on (the bucket itself is the item "bucket", so it can tip)
  const [cx, , cz] = FAIR.bubble.crate, wd = woodM("#B98552", 4); for (let k = 0; k < 4; k++) b.geo(wd, rbox(0.52, 0.1, 0.46, 0.01), [cx, 0.06 + k * 0.115, cz]); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(woodM("#9C6B3E", 2), [cx + s * 0.235, 0.25, cz + q * 0.2], [0.05, 0.5, 0.05]); contact(b, [cx + 0.03, 0, cz], 0.8, 0.7, 0.85);
}
export const podiumAt = (b: SetBatch, at: V3, cups = true) => podium(b, at, cups);
function podium(b: SetBatch, at: V3 = FAIR.podium, cups = true) {
  const [x, , z] = at, navy = paintM("#2B3A66");
  for (const [dx, h, place, cup] of [[0, 0.56, "1", "#F2C230"], [-0.72, 0.38, "2", "#C9D2DC"], [0.72, 0.26, "3", "#D48A4A"]] as [number, number, string, string][]) {
    b.geo(navy, rbox(0.7, h, 0.62, 0.02), [x + dx, h / 2, z]); b.geo(paintM("#F7C533"), rbox(0.72, 0.04, 0.64, 0.01), [x + dx, h - 0.02, z]); b.geo(mat("#ffffff", { t: { map: sign(`podium${place}`, 128, 128, "rgba(0,0,0,0)", [{ s: place, y: 0.55, px: 100, col: "#F7C533" }]) as THREE.CanvasTexture } }), quad(0.36, 0.36), [x + dx, h * 0.5, z + 0.315]);
    if (!cups) continue; // the winners stand on the steps
    const m = mat(cup, { gloss: 90, reflect: 0.5 }), y = h, k = place === "1" ? 1.25 : 1; b.geo(mat("#3A2E2A", { gloss: 40 }), rbox(0.2 * k, 0.08 * k, 0.2 * k, 0.01), [x + dx, y + 0.04 * k, z]); b.geo(m, new THREE.CylinderGeometry(0.025 * k, 0.04 * k, 0.12 * k, 14), [x + dx, y + 0.14 * k, z]);
    b.geo(m, new THREE.CylinderGeometry(0.11 * k, 0.05 * k, 0.18 * k, 20, 1, true), [x + dx, y + 0.29 * k, z]); for (const s of [-1, 1]) b.geo(m, new THREE.TorusGeometry(0.05 * k, 0.012 * k, 6, 16, Math.PI), [x + dx + s * 0.11 * k, y + 0.3 * k, z], [0, 0, s * Math.PI / 2]); contact(b, [x + dx, y + 0.002, z], 0.3, 0.3, 0.8); }
  contact(b, [x + 0.05, 0, z], 2.6, 1.1, 0.85); b.geo(mat("#ffffff", { t: { map: sign("trophies", 512, 128, "#D8332A", [{ s: "TROPHIES", y: 0.55, px: 84, col: "#FFF6E0" }]) as THREE.CanvasTexture } }), quad(1.4, 0.35), [x, 1.6, z - 0.2]); for (const s of [-1, 1]) strut(b, steel(), [x + s * 0.68, 0, z - 0.22], [x + s * 0.68, 1.78, z - 0.22], 0.025, true);
}
function waxedCone(b: SetBatch) { const [x, , z] = FAIR.cone, t = sign("waxed", 256, 384, "#F7C533", [{ s: "CAUTION", y: 0.2, px: 44, col: "#23314A" }, { s: "FRESHLY", y: 0.5, px: 50, col: "#23314A" }, { s: "WAXED", y: 0.72, px: 60, col: "#D8332A" }]);
  for (const s of [-1, 1]) { b.geo(mat("#F7C533", { gloss: 50, side: THREE.DoubleSide }), rbox(0.36, 0.56, 0.015, 0.01), [x, 0.29, z + s * 0.075], [s * 0.26, 0, 0]); b.geo(mat("#ffffff", { t: { map: t as THREE.CanvasTexture } }), quad(0.32, 0.48), [x, 0.3, z + s * 0.085], [s * 0.26, s < 0 ? Math.PI : 0, 0]); } contact(b, [x, 0, z], 0.55, 0.4, 0.8); }
function rowB(b: SetBatch) { FAIR.rowB.forEach((x, i) => { const z = FAIR.rowBz; fairTable(b, x, z, 1.9, 0.75, 0.78, ["#2F79C2", "#F0B22F", "#4FA15A", "#D9483A"][i]); const cb = mat("#C79A62");
  b.box(cb, [x, 1.225, z + 0.19], [0.95, 0.88, 0.02]); for (const s of [-1, 1]) b.box(cb, [x + s * 0.66, 1.225, z + 0.05], [0.46, 0.88, 0.02], [0, s * 0.62, 0]); b.geo(mat("#F4567A", { gloss: 80 }), new THREE.CylinderGeometry(0.05, 0.05, 0.16, 14), [x - 0.3, 0.87, z - 0.2]); contact(b, [x - 0.3, 0.789, z - 0.2], 0.2, 0.2, 0.7); }); }

/** the parts of the fair that never move: stage, ramp, bubble booth, waxed-floor sign */
export const fairBase = (b: SetBatch) => { stageAndRamp(b); bubbleBooth(b); waxedCone(b); };
/** front = also build the second display row (glide-aisle shots only: it would block the usual wide frames) */
export function makeGymFair(front = false) {
  const b = makeGymA({ drop: [-13.4] }); stageAndRamp(b); bubbleBooth(b); samBooth(b, FAIR.sam.x, FAIR.sam.z, FAIR.sam.top); FAIR.rowA.forEach((x, i) => project(b, x, -0.3, [1, 3, 4][i])); podium(b); waxedCone(b); if (front) rowB(b);
  wallClock(b, -4.2, 4.55, -8.43, 2, 1); ao(b, [-4.2, 4.0, -8.43], 1.0, 0.5, [0, 0, Math.PI], 0.4);
  for (let x = -11.4; x < 1; x += 2.6) glow(b, [x, 0.013, FAIR.lane], 2.2, 1.1, [-Math.PI / 2, 0, 0], "#FFF6DA", 0.24); // the lane is buffed to a mirror
  void chrome; return b;
}
