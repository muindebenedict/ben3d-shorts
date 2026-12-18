// balcony_street: sunlit second-storey stucco facade, open wooden doorway + shuttered windows, wrought-iron railing and
// terracotta flower boxes physically IN FRONT of the Mother's plane (depth occlusion), clothesline, awnings, cobbles below.
import * as THREE from "three";
import { SetBatch, T, lam, paint, tree, building, flowerBox, awning, planter, shade } from "./kit3d";
import { WORLD } from "../palette";

export const BALCONY = { floorY: 3.45, mother: [0.3, 3.45, 0.9] as [number, number, number], railZ: 1.22 };
const interiorTex = () => paint("interior", 256, 512, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#5A3F2E"); g.addColorStop(1, "#24170F"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,225,170,0.12)"; c.fillRect(W * 0.55, H * 0.2, W * 0.3, H * 0.22); c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(0, H * 0.78, W, H * 0.22); }, false);
export function makeBalcony() {
  const b = new SetBatch(), wall = WORLD.stuccoCream, frame = lam("#F1E9D8"), iron = lam(WORLD.iron, { flat: true });
  b.geo(lam("#ffffff", { map: T.cobble() }), (() => { const g = new THREE.PlaneGeometry(80, 60); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 27, uv.getY(i) * 20); return g; })(), [0, 0, 20], [0, 0, 0], [1, 1, 1], false);
  b.box(lam("#C9BFAE"), [0, 0.06, 1.0], [30, 0.12, 2.0], [0, 0, 0], 1, false); // pavement
  // facade
  b.box(lam("#ffffff", { map: T.stucco(wall) }), [0, 6, -0.6], [20, 12, 1.2], [0, 0, 0], 3.4);
  b.box(lam(shade(wall, 1.05)), [0, 12.1, 0.2], [20.4, 0.25, 0.5]); b.geo(lam("#ffffff", { map: T.roof(), flat: true }), new THREE.BoxGeometry(20.6, 0.2, 1.6), [0, 12.3, 0.2], [0.35, 0, 0]);
  b.box(lam(shade(wall, 0.92)), [0, 3.2, 0.05], [20, 0.18, 0.1]); b.box(lam(shade(wall, 0.85)), [0, 0.4, 0.05], [20, 0.8, 0.1]);
  // open balcony doorway: dark interior recess, frame, two opened wooden leaves, open shutters
  b.box(lam("#ffffff", { map: interiorTex() }), [0, 3.45 + 1.3, 0.02], [1.5, 2.6, 0.04], [0, 0, 0], 1, false);
  b.box(frame, [0, 3.45 + 2.68, 0.08], [1.8, 0.16, 0.16]); for (const s of [-1, 1]) b.box(frame, [s * 0.83, 3.45 + 1.3, 0.08], [0.14, 2.6, 0.16]);
  const wood = lam("#ffffff", { map: T.wood("#8A5A38") }), shut = lam("#ffffff", { map: T.shutter("#8A5A38") });
  for (const s of [-1, 1]) { b.box(wood, [s * (0.75 + 0.3), 3.45 + 1.28, 0.42], [0.08, 2.5, 0.72], [0, s * -0.35, 0]); b.box(shut, [s * 1.48, 3.45 + 1.3, 0.12], [0.62, 2.55, 0.05], [0, 0, 0], 1, false); }
  // balcony slab + corbels
  b.box(lam(shade(wall, 0.95)), [0, 3.36, 0.62], [4.6, 0.18, 1.45]); for (const x of [-1.9, 0, 1.9]) b.box(lam(shade(wall, 0.9)), [x, 3.05, 0.3], [0.25, 0.5, 0.7]);
  // wrought-iron railing (front + sides): verticals, rails, scroll rings - one merged iron mesh
  const rz = BALCONY.railZ, y0 = 3.45, y1 = 4.42, x0 = -2.2, x1 = 2.2;
  b.box(iron, [0, y1, rz], [x1 - x0 + 0.06, 0.06, 0.07]); b.box(iron, [0, y0 + 0.1, rz], [x1 - x0, 0.04, 0.05]); b.box(iron, [0, y0 + 0.62, rz], [x1 - x0, 0.03, 0.04]);
  for (let x = x0; x <= x1 + 1e-3; x += 0.13) b.geo(iron, new THREE.CylinderGeometry(0.013, 0.013, y1 - y0, 5), [x, (y0 + y1) / 2, rz]);
  for (let x = x0 + 0.065; x < x1; x += 0.26) { b.geo(iron, new THREE.TorusGeometry(0.052, 0.009, 4, 14), [x, y0 + 0.36, rz]); b.geo(iron, new THREE.TorusGeometry(0.035, 0.008, 4, 12), [x + 0.13, y0 + 0.84, rz]); }
  for (const s of [-1, 1]) { b.box(iron, [s * 2.2, y1, rz / 2], [0.06, 0.06, rz]); for (let z = 0.05; z < rz; z += 0.13) b.geo(iron, new THREE.CylinderGeometry(0.013, 0.013, y1 - y0, 5), [s * 2.2, (y0 + y1) / 2, z]); }
  // flower boxes on the rail (in front of the mother) + potted plants on the balcony floor
  // flower boxes HANG on the outside of the railing (plants peek just over the top rail, below the Mother's chin), so the
  // watering can is seen pouring over them instead of hiding behind a box at face height; iron hooks over the top rail
  for (const [fx, seed] of [[-1.5, 4], [1.4, 9]] as [number, number][]) { flowerBox(b, fx, y1 - 0.5, rz + 0.2, 1.2, seed);
    for (const q of [-0.45, 0.45]) { b.box(iron, [fx + q, y1 + 0.01, rz + 0.1], [0.04, 0.03, 0.24]); b.box(iron, [fx + q, y1 - 0.12, rz + 0.36], [0.04, 0.26, 0.03]); } } // centre left open: her face reads flowerBox(b, 0, y0 + 0.15, rz + 0.22, 4.2, 12);
  planter(b, -1.8, 0.62, 0.8, 3); // street planter under the balcony
  // windows: second + third floor, shuttered
  const glass = lam("#ffffff", { map: T.glass() }), sh = lam("#ffffff", { map: T.shutter(WORLD.shutterSage) }), sh2 = lam("#ffffff", { map: T.shutter("#8A5A38") });
  for (const [x, y, s] of [[-4.2, 4.9, sh2], [4.2, 4.9, sh2], [7.4, 4.9, sh], [-7.4, 4.9, sh], [-4.2, 8.4, sh], [0, 8.4, sh2], [4.2, 8.4, sh], [7.4, 8.4, sh2], [-7.4, 8.4, sh2]] as [number, number, THREE.Material][]) {
    b.box(glass, [x, y, 0.01], [1.0, 1.6, 0.04], [0, 0, 0], 1, false); b.box(frame, [x, y - 0.86, 0.1], [1.3, 0.12, 0.22]); b.box(frame, [x, y + 0.85, 0.05], [1.2, 0.1, 0.1]);
    for (const q of [-1, 1]) b.box(s, [x + q * 0.82, y, 0.12], [0.58, 1.7, 0.05], [0, q * 0.25, 0], 1, false);
    if (y < 6) flowerBox(b, x, y - 0.78, 0.25, 1.0, Math.round(x * 3 + 20));
  }
  // ground floor shops with awnings
  for (const x of [-5, 5]) { b.box(glass, [x, 1.5, 0.02], [3.0, 2.0, 0.04], [0, 0, 0], 1, false); b.box(lam("#3E5B4A"), [x, 1.5, 0.05], [3.3, 2.25, 0.04], [0, 0, 0], 1, false); b.box(glass, [x, 1.5, 0.08], [3.0, 2.0, 0.02], [0, 0, 0], 1, false); }
  awning(b, -5, 2.85, 0.05, 3.6, "#D9534F", "#F4EDE0"); awning(b, 5, 2.85, 0.05, 3.6, "#E8B04A", "#F4EDE0");
  b.box(lam("#7A5236", { map: T.wood("#7A5236") }), [0, 1.2, 0.03], [1.2, 2.3, 0.06], [0, 0, 0], 1, false);
  // clothesline with laundry (double-sided cloth planes)
  b.geo(lam("#DDD6C8"), new THREE.CylinderGeometry(0.008, 0.008, 5.2, 4), [5.6, 5.95, 0.65], [0, 0, Math.PI / 2], [1, 1, 1], false);
  ["#F4F1EA", "#9CC3B2", "#E8B4A0", "#F4F1EA", "#A9C4E4", "#E9DDB8"].forEach((col, i) => b.geo(lam("#ffffff", { map: T.cloth(col), side: THREE.DoubleSide }), new THREE.PlaneGeometry(0.55, 0.75 - (i % 2) * 0.15), [3.4 + i * 0.85, 5.55 + (i % 2) * 0.07, 0.65], [0, 0, 0], [1, 1, 1], false));
  b.geo(lam("#8A8F94", { flat: true }), new THREE.CylinderGeometry(0.07, 0.07, 12, 6), [2.8, 6, 0.12]); // downspout
  // street depth: side facade + tree
  building(b, { x: 13.5, z: 8, w: 14, h: 9, d: 6, color: WORLD.stuccoTerra, shutter: WORLD.shutterSlate, rows: 3, cols: 5, door: 1, rotY: -Math.PI / 2 });
  building(b, { x: -13.5, z: 8, w: 14, h: 10, d: 6, color: WORLD.stuccoYellow, shutter: WORLD.shutterSage, rows: 3, cols: 5, door: 3, rotY: Math.PI / 2 });
  tree(b, 8.5, 5.5, 6.2, 4); tree(b, -8.8, 6.5, 5.5, 8);
  b.decal(0, 2.0, 20, 3.0, 0, 0.3, false);
  return b;
}
