// garage_workshop: timber-beam garage, open overhead door onto a sunlit picket fence + low-poly trees, freestanding wooden
// workbench (in front of the seated Father: depth occlusion), vise, pegboard, crates, shelves and a beige mini pickup.
import * as THREE from "three";
import { SetBatch, T, lam, tree, shade, rnd } from "./kit3d";
import { WORLD } from "../palette";

export const GARAGE = { father: [-0.55, 0, -1.25] as [number, number, number], bench: { x: -0.8, z: -0.55, w: 3.0, d: 0.95, h: 0.74 }, stool: [-0.55, 0, -1.3] as [number, number, number] };
function pickup(b: SetBatch, x: number, z: number, rotY: number) {
  const cy = Math.cos(rotY), sy = Math.sin(rotY), at = (lx: number, ly: number, lz: number): [number, number, number] => [x + lx * cy + lz * sy, ly, z - lx * sy + lz * cy];
  const body = lam(WORLD.truck, { flat: true }), dark = lam(WORLD.truckShade, { flat: true }), glass = lam("#ffffff", { map: T.glass() }), chrome = lam(WORLD.chrome, { flat: true }), tire = lam(WORLD.tire, { flat: true });
  const R: [number, number, number] = [0, rotY, 0];
  b.box(dark, at(0, 0.48, 0), [3.9, 0.22, 1.55], R);                           // chassis skirt
  b.box(body, at(1.25, 0.86, 0), [1.4, 0.62, 1.6], R);                         // hood
  b.box(body, at(0.15, 1.05, 0), [0.95, 1.0, 1.6], R);                         // cab lower
  b.box(body, at(0.1, 1.82, 0), [0.85, 0.55, 1.5], R);                         // cab roof
  b.box(glass, at(0.56, 1.8, 0), [0.04, 0.48, 1.36], [0, rotY, -0.28]);        // windshield
  for (const s of [-1, 1]) b.box(glass, at(0.12, 1.8, s * 0.76), [0.7, 0.44, 0.03], R);
  b.box(body, at(-1.15, 0.92, 0), [1.65, 0.14, 1.6], R);                       // bed floor
  for (const s of [-1, 1]) b.box(body, at(-1.15, 1.17, s * 0.76), [1.65, 0.5, 0.08], R);
  b.box(body, at(-1.95, 1.17, 0), [0.08, 0.5, 1.6], R);
  b.box(lam("#ffffff", { map: T.grille() }), at(1.96, 0.88, 0), [0.04, 0.42, 0.9], R, 1, false);
  b.box(chrome, at(2.0, 0.56, 0), [0.14, 0.16, 1.7], R); b.box(chrome, at(-2.0, 0.56, 0), [0.12, 0.14, 1.6], R);
  for (const s of [-1, 1]) { b.geo(chrome, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), at(1.95, 0.98, s * 0.6), [0, rotY, Math.PI / 2]); b.geo(lam("#FFF6D8", { emissive: "#5A4A2A" }), new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10), at(2.0, 0.98, s * 0.6), [0, rotY, Math.PI / 2], [1, 1, 1], false); }
  for (const [lx, lz] of [[1.25, 0.78], [1.25, -0.78], [-1.2, 0.78], [-1.2, -0.78]]) {
    b.geo(tire, new THREE.CylinderGeometry(0.4, 0.4, 0.28, 12), at(lx, 0.4, lz), [Math.PI / 2, rotY, 0]); b.geo(chrome, new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10), at(lx, 0.4, lz), [Math.PI / 2, rotY, 0], [1, 1, 1], false);
    b.geo(dark, new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10, 1, false, 0, Math.PI), at(lx, 0.55, lz * 1.02), [Math.PI / 2, rotY + Math.PI / 2, Math.PI / 2], [1, 1, 1], false); }
  b.decal(x - 0.2, z + 0.1, 4.6, 2.3, -rotY, 0.55, false);
}
export function makeGarage() {
  const b = new SetBatch(), r = rnd(7), beam = lam("#ffffff", { map: T.wood("#8A6040") }), wallC = "#E8DCC4";
  // floor (concrete inside, driveway outside, grass beyond)
  b.geo(lam("#ffffff", { map: T.concrete() }), (() => { const g = new THREE.PlaneGeometry(16, 11); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 2.75); return g; })(), [1, 0, 0.5], [0, 0, 0], [1, 1, 1], false);
  b.geo(lam("#ffffff", { map: T.grass() }), (() => { const g = new THREE.PlaneGeometry(60, 40); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 15, uv.getY(i) * 10); return g; })(), [0, -0.01, -20], [0, 0, 0], [1, 1, 1], false);
  // back wall (z = -4.2) with an opening x in [2.4, 8.4] for the raised overhead door; left wall x = -7
  const wall = lam("#ffffff", { map: T.stucco(wallC) });
  b.box(wall, [-2.3, 2.1, -4.4], [9.4, 4.2, 0.4], [0, 0, 0], 3); b.box(wall, [5.4, 3.75, -4.4], [6.0, 0.9, 0.4], [0, 0, 0], 3); b.box(wall, [9.0, 2.1, -4.4], [1.2, 4.2, 0.4], [0, 0, 0], 3);
  b.box(wall, [-7.2, 2.1, 0.5], [0.4, 4.2, 10], [0, 0, 0], 3);
  b.box(lam("#ffffff", { map: T.wood("#7A5438") }), [0, 4.3, 0.5], [17, 0.12, 10.4], [0, 0, 0], 1.2); // ceiling boards
  for (let i = 0; i < 6; i++) b.box(beam, [1, 3.95, -3.8 + i * 1.7], [16.4, 0.3, 0.22], [0, 0, 0], 1.5);       // joists
  b.box(beam, [1, 3.6, -4.05], [16.4, 0.32, 0.3], [0, 0, 0], 1.5);
  for (const x of [-6.8, 2.3, 8.5]) b.box(beam, [x, 1.9, -4.0], [0.3, 3.8, 0.3], [0, 0, 0], 1.5);
  for (const x of [-3.5, 2.6]) b.geo(beam, new THREE.BoxGeometry(0.2, 2.6, 0.2), [x, 3.3, -3.4], [0.8, 0, 0]);              // diagonal braces
  // raised overhead door on ceiling rails + rails
  b.box(lam("#F2EFE6"), [5.4, 3.55, -2.6], [5.8, 0.06, 3.0]); for (let i = 0; i < 4; i++) b.box(lam("#DCD7CC"), [5.4, 3.5, -3.8 + i * 0.75], [5.8, 0.04, 0.05], [0, 0, 0], 1, false);
  for (const x of [2.45, 8.35]) b.box(lam("#8F959B"), [x, 3.3, -2.5], [0.06, 0.08, 3.6]);
  // window on the left of the back wall (bright exterior painted behind glass)
  b.box(lam("#ffffff", { map: T.grass(), emissive: "#556B3A" }), [-4.6, 2.3, -4.19], [1.9, 1.3, 0.02], [0, 0, 0], 1, false);
  b.box(lam("#BFE0F2", { emissive: "#6E8FA4" }), [-4.6, 2.62, -4.18], [1.9, 0.66, 0.02], [0, 0, 0], 1, false);
  for (const [px, py, sx, sy] of [[-4.6, 3.0, 2.1, 0.12], [-4.6, 1.6, 2.2, 0.16], [-5.6, 2.3, 0.12, 1.5], [-3.6, 2.3, 0.12, 1.5], [-4.6, 2.3, 0.08, 1.3]]) b.box(lam("#6E4A2E"), [px, py, -4.12], [sx, sy, 0.12]);
  // pegboard + tools, wall shelves with jars
  b.box(lam("#ffffff", { map: T.pegboard() }), [-1.2, 2.0, -4.17], [2.4, 1.6, 0.04], [0, 0, 0], 1, false);
  for (const y of [2.6, 3.1]) { b.box(lam(WORLD.woodLight), [1.15, y, -4.0], [1.6, 0.06, 0.36]); for (let i = 0; i < 5; i++) b.geo(lam(["#C9D6DA", "#B7653D", "#E1C25A", "#7E9A6C"][i % 4], { flat: true }), new THREE.CylinderGeometry(0.07, 0.07, 0.2 + r() * 0.1, 8), [0.6 + i * 0.27, y + 0.15, -3.95]); }
  // freestanding workbench (top, legs, lower shelf, crate under), vise, small tools, can
  const { x: bx, z: bz, w: bw, d: bd, h: bh } = GARAGE.bench, top = lam("#ffffff", { map: T.wood("#B07A4C") }), leg = lam("#ffffff", { map: T.wood("#8E5F3A") });
  b.box(top, [bx, bh - 0.05, bz], [bw, 0.1, bd], [0, 0, 0], 1.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(leg, [bx + sx * (bw / 2 - 0.12), (bh - 0.1) / 2, bz + sz * (bd / 2 - 0.1)], [0.12, bh - 0.1, 0.12], [0, 0, 0], 1.2);
  b.box(leg, [bx, 0.22, bz], [bw - 0.2, 0.05, bd - 0.1], [0, 0, 0], 1.2); b.box(leg, [bx, bh - 0.2, bz + bd / 2 - 0.06], [bw - 0.2, 0.14, 0.04], [0, 0, 0], 1.2);
  const crate = lam("#ffffff", { map: T.wood("#A87A4E") }); b.box(crate, [bx - 0.6, 0.45, bz + 0.05], [0.7, 0.42, 0.6], [0, 0.1, 0], 0.5); b.box(crate, [bx + 0.55, 0.45, bz], [0.62, 0.42, 0.62], [0, -0.15, 0], 0.5);
  const vise = lam("#3E4F66", { flat: true }); b.box(vise, [bx - 0.9, bh + 0.12, bz + 0.25], [0.32, 0.22, 0.26]); b.box(vise, [bx - 0.9, bh + 0.12, bz + 0.48], [0.26, 0.2, 0.1]); b.geo(lam(WORLD.chrome), new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), [bx - 0.9, bh + 0.12, bz + 0.6], [0, 0, Math.PI / 2]);
  b.box(lam("#C2442E"), [bx + 0.6, bh + 0.03, bz + 0.1], [0.5, 0.05, 0.08], [0, 0.4, 0]); b.box(lam("#8F98A2"), [bx + 0.4, bh + 0.025, bz - 0.15], [0.35, 0.03, 0.06], [0, -0.3, 0]);
  b.geo(lam("#8FA0AE", { flat: true }), new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), [bx + 1.1, bh + 0.11, bz - 0.2]);
  // stool behind the bench (father sits on it)
  const [sx0, , sz0] = GARAGE.stool; b.geo(lam("#ffffff", { map: T.wood("#9C6A42") }), new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), [sx0, 0.47, sz0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; b.box(leg, [sx0 + Math.cos(a) * 0.14, 0.23, sz0 + Math.sin(a) * 0.14], [0.05, 0.46, 0.05], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]); }
  // crates stack + shelf unit at the right wall, toolbox
  for (const [x, y, z, s] of [[6.8, 0.3, 2.8, 0.6], [7.4, 0.3, 2.1, 0.6], [7.0, 0.9, 2.5, 0.55], [-6.2, 0.3, 2.2, 0.6], [-6.4, 0.3, 1.4, 0.55]]) b.box(crate, [x, y, z], [s, s, s], [0, r() * 0.4 - 0.2, 0], 0.5);
  b.box(lam("#3F5B78", { flat: true }), [-5.8, 0.22, -3.6], [0.7, 0.44, 0.4]); b.box(lam("#C2442E", { flat: true }), [-5.0, 0.18, -3.7], [0.5, 0.36, 0.3]);
  // the pickup, parked right beside the workbench (reads in 16:9 AND 9:16), nose toward the camera
  pickup(b, 3.6, -1.8, -0.5);
  // outside: driveway, picket fence, house siding, low-poly trees
  b.box(lam("#ffffff", { map: T.concrete() }), [5.4, 0.005, -9], [6, 0.01, 9.5], [0, 0, 0], 3, false);
  const fence = lam("#ffffff", { map: T.fence() }); for (let x = -12; x < 18; x += 0.32) { if (x > 2.6 && x < 8.2) continue; b.box(fence, [x, 0.65, -13.5], [0.16, 1.3, 0.05]); b.geo(fence, new THREE.ConeGeometry(0.115, 0.16, 4), [x, 1.38, -13.5], [0, Math.PI / 4, 0]); }
  b.box(fence, [3, 0.95, -13.47], [30, 0.08, 0.04]); b.box(fence, [3, 0.4, -13.47], [30, 0.08, 0.04]);
  b.box(lam("#ffffff", { map: T.siding("#E9E2D2") }), [13, 2.4, -17], [10, 4.8, 6], [0, 0.3, 0], 1); b.geo(lam("#8A97A6", { flat: true }), new THREE.CylinderGeometry(0.01, 4.8, 2.2, 4, 1), [13, 5.9, -17], [0, Math.PI / 4 + 0.3, 0], [1.5, 1, 1]);
  tree(b, 2.0, -16, 6, 2); tree(b, 6.6, -18, 7, 6); tree(b, 10.0, -15, 5.5, 11); tree(b, -2, -18, 6.5, 14);
  b.decal(bx + 0.3, bz - 0.1, bw + 0.6, bd + 0.5, 0, 0.5, false);
  void shade;
  return b;
}
