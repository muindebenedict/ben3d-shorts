// hallway: long school corridor along x (camera +z), lockers, doors, posters, checker floor, Mr. Henderson's WALK mat at
// x -5. A side corridor opens at x 4.6 .. 8.2 (the corner you drift around); the book tower stands at x 15.5.
import * as THREE from "three";
import { SetBatch, V3 } from "../kit3d";
import { floor, board, sign, TX, lam, windowPane, shade } from "./common";
export const HALL = { center: [4, 0, 0] as V3, mat: [-5, 0, 0.75] as V3, corner: 6.4, tower: 15.5 };
export function makeHallway() {
  const b = new SetBatch(); floor(b, TX.tiles("#E9E4D6", "#CFD9D6"), 5, 0, 60, 7, 1.6); floor(b, TX.tiles("#E9E4D6", "#CFD9D6"), HALL.corner, -9, 3.6, 13, 1.6, 0.001);
  const wall = lam("#F0E6CF"), band = lam("#4E8FA8"), trim = lam("#3B6F86");
  const seg = (x0: number, x1: number) => { const w = x1 - x0, x = (x0 + x1) / 2; b.box(wall, [x, 2.0, -2.1], [w, 4, 0.2]); b.box(band, [x, 2.55, -1.99], [w, 0.2, 0.04]); b.box(trim, [x, 0.08, -1.97], [w, 0.16, 0.08]); };
  seg(-24, HALL.corner - 1.8); seg(HALL.corner + 1.8, 34); b.box(wall, [HALL.corner, 3.6, -2.1], [3.7, 0.8, 0.2]);
  for (const s of [-1, 1]) { b.box(lam("#E4D8BC"), [HALL.corner + s * 1.85, 2, -8.6], [0.1, 4, 13]); b.box(band, [HALL.corner + s * 1.78, 2.55, -8.6], [0.05, 0.2, 13]); b.box(lam("#D9CBAA"), [HALL.corner + s * 1.8, 2, -2.1], [0.16, 4, 0.36]); }
  b.box(wall, [HALL.corner, 2, -15], [4, 4, 0.2]); windowPane(b, HALL.corner, 2, -14.88, 2.2, 1.7);
  const bank = (x0: number, n: number, cols: string[]) => { for (let i = 0; i < n; i++) { const col = cols[i % cols.length], x = x0 + i * 0.44; b.box(lam(shade(col, 0.8)), [x, 1.05, -1.8], [0.44, 2.1, 0.42]); board(b, TX.locker(col), [x, 1.05, -1.585], 0.43, 2.08); } b.box(lam("#C9D3D6"), [x0 + ((n - 1) * 0.44) / 2, 2.14, -1.79], [n * 0.44 + 0.06, 0.07, 0.48]); b.decal(x0 + ((n - 1) * 0.44) / 2 + 0.1, -1.4, n * 0.44 * 1.04, 0.7, 0, 0.4, false); };
  const door = (x: number, s: string) => { b.box(lam("#B9824E"), [x, 1.1, -1.96], [1.1, 2.2, 0.08]); b.box(lam("#8F6238"), [x, 2.25, -1.95], [1.3, 0.12, 0.12]); for (const k of [-1, 1]) b.box(lam("#8F6238"), [x + k * 0.6, 1.12, -1.95], [0.1, 2.26, 0.12]); b.box(lam("#CDE6EE", { emissive: "#51707C" }), [x, 1.62, -1.91], [0.5, 0.62, 0.02]); b.geo(lam("#E3C35A"), new THREE.SphereGeometry(0.05, 8, 6), [x + 0.42, 1.05, -1.88]); board(b, sign(`rm${s}`, 192, 96, "#23314A", [{ s, y: 0.55, px: 64, col: "#FFFFFF" }]), [x + 0.95, 1.75, -1.97], 0.42, 0.21); };
  bank(-17.5, 9, ["#4F87B8", "#4579A8"]); door(-12.4, "101"); bank(-11, 9, ["#4F87B8", "#4579A8"]); door(-6, "102"); bank(-4.5, 11, ["#D9804A", "#C97340"]); door(1.7, "103"); bank(9.3, 9, ["#5B9A62", "#528C59"]); door(14.8, "104"); bank(16.4, 12, ["#5B9A62", "#528C59"]);
  board(b, sign("noRun", 320, 400, "#FFF6DC", [{ s: "NO", y: 0.24, px: 104, col: "#C8443B" }, { s: "RUNNING", y: 0.52, px: 60, col: "#23314A" }, { s: "- Mr. H", y: 0.82, px: 44, col: "#23314A" }]), [-2.95 + 3.35, 3.15, -1.97], 0.72, 0.9);
  board(b, sign("fairAd", 400, 300, "#C8443B", [{ s: "SCIENCE FAIR", y: 0.3, px: 50, col: "#FFF6E0" }, { s: "TODAY 2 PM", y: 0.55, px: 48, col: "#F4C531" }, { s: "GYM A", y: 0.8, px: 48, col: "#FFF6E0" }]), [-8.9, 3.15, -1.97], 1.3, 0.96); board(b, sign("fairAd", 400, 300, "", []), [11.1, 3.15, -1.97], 1.3, 0.96);
  // ribbed rubber WALK mat, 4 cm thick
  const [mx, , mz] = HALL.mat; b.box(lam("#1F2024"), [mx, 0.02, mz], [3.1, 0.04, 1.36], [0, 0, 0], 1, false); { const g = new THREE.PlaneGeometry(3.04, 1.3); g.rotateX(-Math.PI / 2); b.geo(lam("#ffffff", { map: TX.rubber() }), g, [mx, 0.043, mz], [0, 0, 0], [1, 1, 1], false); }
  for (let x = -20; x < 32; x += 5) { b.box(lam("#FFFDF2", { emissive: "#8A8672" }), [x, 3.92, -0.4], [2.2, 0.08, 0.5], [0, 0, 0], 1, false); } b.box(lam("#F4EEDF"), [5, 4.02, -0.2], [60, 0.1, 4]);
  b.geo(lam("#5C6470"), new THREE.CylinderGeometry(0.25, 0.21, 0.72, 10), [-8.1, 0.36, -1.5]); b.decal(-8, -1.5, 0.7, 0.6, 0, 0.45); // bin
  return b;
}
