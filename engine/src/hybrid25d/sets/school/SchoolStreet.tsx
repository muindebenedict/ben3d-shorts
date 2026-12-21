// school_street: a suburban street that really tilts downhill toward +x (SLOPE metres down per metre), houses stepped down
// the hill, hedges, fences, mailboxes, trees. Everything is placed on streetY(x), so actors use p = [x, streetY(x), z].
import * as THREE from "three";
import { SetBatch, V3, tree, building } from "../kit3d";
import { lam, TX, rnd, flat, shade } from "./common";
import { T } from "../kit3d";
export const SLOPE = 0.15, STREET = { center: [0, 0, 0] as V3, x0: -34, x1: 60 };
export const streetY = (x: number) => -SLOPE * x;
class HillBatch extends SetBatch { dy = 0; // drops whole builders (tree, building) down the hill; flat decals cannot follow a slope
  add(m: THREE.Material, g: THREE.BufferGeometry, mx: THREE.Matrix4, cast = true) { super.add(m, g, new THREE.Matrix4().makeTranslation(0, this.dy, 0).multiply(mx), cast); }
  decal() { /* none on the slope */ } }
export function makeSchoolStreet() {
  const b = new HillBatch(), a = Math.atan(SLOPE), L = 120 / Math.cos(a), r = rnd(21), R: V3 = [0, 0, -a];
  const strip = (m: THREE.Material, z: number, d: number, dy: number, tile: number) => b.geo(m, flat(L, d, tile), [10, streetY(10) + dy, z], R, [1, 1, 1], false);
  strip(lam("#ffffff", { map: TX.asphalt() }), 0.6, 7.2, 0, 3); strip(lam("#D9D3C6"), -3.9, 1.9, 0.12, 2); strip(lam("#D9D3C6"), 5.0, 1.7, 0.1, 2); strip(lam("#ffffff", { map: T.grass() }), -16, 22.4, 0.1, 3); strip(lam("#ffffff", { map: T.grass() }), 14, 16.4, 0.09, 3);
  const at = (x: number, y: number, z: number): V3 => [x, streetY(x) + y, z];
  for (const z of [-2.95, 4.15]) for (let x = -48; x < 70; x += 4) b.box(lam("#EDE8DC"), at(x, 0.06, z), [4.05, 0.16, 0.16], R);
  for (let x = -48; x < 70; x += 3.2) { b.box(lam("#F6F1DF"), at(x, 0.012, 0.6), [1.5, 0.012, 0.13], R, 1, false); b.box(lam("#C4BCAC"), at(x, 0.128, -3.9), [0.03, 0.01, 1.9], R, 1, false); }
  const C = ["#E8C98E", "#A9C7D8", "#E9B48F", "#CFE0B8", "#F0D9C4", "#D8A08C"], S = ["#7B9CBE", "#C8584B", "#5B9A62"];
  for (let i = 0; i < 11; i++) { const x = -42 + i * 9.6; b.dy = streetY(x) - 0.45; building(b, { x, z: -11.2, w: 7, h: 5.2, d: 5, color: C[i % 6], shutter: S[i % 3], rows: 2, cols: 3, door: i % 3, seed: i }); b.dy = 0;
    b.box(lam("#CFC7B8"), at(x - 2.3 + (i % 3) * 2.3, 0.13, -6.8), [1.1, 0.05, 4], R, 1, false); b.dy = streetY(x + 4.9); tree(b, x + 4.9, -7.2 + r() * 1.2, 4.6 + r() * 1.4, i + 3); b.dy = 0;
    b.box(lam(["#5E9A4A", "#4F8740"][i % 2], { flat: true }), at(x + 2.5, 0.45, -5.6), [3.0, 0.8, 0.6], R); b.box(lam("#E9E4D8"), at(x - 4.1, 0.65, -5.2), [0.08, 1.0, 0.08]); b.box(lam(S[i % 3]), at(x - 4.1, 1.22, -5.2), [0.24, 0.24, 0.42]); }
  for (let i = 0; i < 8; i++) { const x = -44 + i * 14; b.geo(lam("#6E5B4A"), new THREE.CylinderGeometry(0.1, 0.13, 6.4, 7), at(x, 3.2, -5.05)); b.box(lam("#6E5B4A"), at(x, 5.9, -5.05), [0.1, 0.1, 1.6]); for (const s of [-1, 1]) b.geo(lam("#33363D"), new THREE.CylinderGeometry(0.018, 0.018, 14 / Math.cos(a), 4), [x + 7, streetY(x + 7) + 5.86, -5.05 + s * 0.7], [0, 0, Math.PI / 2 - a], [1, 1, 1], false); }
  const car = (x: number, col: string) => { b.box(lam(col), at(x, 0.62, -2.05), [3.5, 0.56, 1.5], R); b.box(lam(shade(col, 0.9)), at(x - 0.15, 1.12, -2.05), [1.9, 0.5, 1.34], R); b.box(lam("#BFDDE8"), at(x - 0.15, 1.12, -1.37), [1.66, 0.34, 0.02], R, 1, false); for (const s of [-1.1, 1.1]) b.geo(lam("#2A2A2D"), new THREE.CylinderGeometry(0.33, 0.33, 0.22, 24), at(x + s, 0.33, -1.35), [Math.PI / 2, 0, 0]); for (const s of [-1.1, 1.1]) b.geo(lam("#C9CDD1"), new THREE.CylinderGeometry(0.16, 0.16, 0.24, 16), at(x + s, 0.33, -1.345), [Math.PI / 2, 0, 0]); b.box(lam("#FFF2C8"), at(x + 1.76, 0.68, -2.05), [0.03, 0.16, 1.2], R, 1, false); };
  car(-15, "#C8584B"); car(5, "#5F8FB8"); car(30, "#E0B24A");
  for (let i = 0; i < 3; i++) { b.dy = streetY(60 + i * 14); building(b, { x: 66 + i * 12, z: -4 + i * 5, w: 12, h: 9 + i * 2, d: 8, color: C[(i + 1) % 6], shutter: S[i], rows: 3, cols: 4, rotY: -0.5 }); } b.dy = 0;
  return b;
}
