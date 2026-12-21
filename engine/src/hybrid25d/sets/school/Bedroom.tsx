// bedroom: your room at 7:00 AM. Bed (headboard left, footpost right) under the dial spot, nightstand + alarm clock, window,
// desk, posters, shelves. The doorway is in the RIGHT wall (x 3.7, z -0.6 .. 0.9): slide along +x and you are out.
import * as THREE from "three";
import { SetBatch, V3 } from "../kit3d";
import { floor, board, sign, TX, lam, windowPane, T, shade, rnd } from "./common";
export const BED = { center: [0, 0, -0.5] as V3, bed: { x: -1.35, z: -1.35, w: 2.3, d: 1.35, h: 0.56 }, sit: [-0.85, 0.05, -0.5] as V3, dial: [-1.0, 2.45, -1.5] as V3, post: [-0.12, 0, -0.72] as V3, clock: [-2.95, 0.72, -1.15] as V3, door: 3.7 };
export function makeBedroom() {
  const b = new SetBatch(), r = rnd(8); floor(b, T.wood("#C4905F"), 0.4, 0.6, 7, 7, 1.7); floor(b, TX.tiles("#EADFCB", "#E2D5BC"), 8, 0.6, 9, 7, 1.4, -0.002);
  const wall = lam("#A9CBD6"), W2 = lam("#9CC0CC"), trim = lam("#F7F2E6"); b.box(wall, [0.2, 1.7, -2.5], [7.1, 3.4, 0.16]); b.box(W2, [-3.4, 1.7, 0.6], [0.16, 3.4, 6.4]);
  b.box(W2, [3.7, 1.7, -1.6], [0.16, 3.4, 1.9]); b.box(W2, [3.7, 1.7, 2.4], [0.16, 3.4, 2.7]); b.box(W2, [3.7, 2.85, 0.2], [0.16, 1.1, 1.8]); for (const z of [-0.68, 1.06]) b.box(trim, [3.7, 1.16, z], [0.24, 2.32, 0.12]); b.box(trim, [3.7, 2.32, 0.19], [0.24, 0.12, 1.86]);
  b.box(lam("#E9DAB8"), [9, 1.7, -2.5], [10.5, 3.4, 0.16]); b.box(lam("#B9824E"), [4.25, 1.13, -0.78], [1.0, 2.2, 0.07], [0, 0.12, 0]); b.box(trim, [0.2, 0.09, -2.4], [7, 0.18, 0.05]); b.box(trim, [9, 0.09, -2.4], [10.5, 0.18, 0.05]);
  // bed: frame, mattress, blanket, pillow, 4 posts (the front foot post is the one you kick off)
  const { x, z, w, d, h } = BED.bed, wood = lam("#ffffff", { map: T.wood("#8E5E3A") }), post = lam("#7A4E2E"); b.box(wood, [x, 0.24, z], [w, 0.2, d]); b.box(lam("#F7F3EA"), [x, h - 0.12, z], [w - 0.06, 0.24, d - 0.06]); b.box(lam("#3F6FA8"), [x + 0.38, h - 0.06, z + 0.02], [w - 0.72, 0.19, d + 0.06]); b.box(lam("#5B8AC2"), [x - 0.62, h + 0.03, z + 0.02], [0.3, 0.06, d + 0.05]); b.box(lam("#FFFFFF"), [x - 0.88, h + 0.09, z], [0.42, 0.17, 0.85], [0, 0, 0.12]);
  b.box(wood, [x - w / 2 - 0.03, 0.62, z], [0.09, 1.1, d]); b.box(wood, [x + w / 2 + 0.03, 0.42, z], [0.09, 0.6, d]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const ph = sx < 0 ? 1.32 : 0.95, px = x + sx * (w / 2 + 0.05), pz = z + sz * (d / 2); b.box(post, [px, ph / 2, pz], [0.11, ph, 0.11]); b.geo(post, new THREE.SphereGeometry(0.085, 10, 8), [px, ph + 0.05, pz]); }
  b.decal(x + 0.15, z + 0.05, w * 1.15, d * 1.35, 0, 0.5, false);
  // nightstand + alarm clock reading 7:00
  const [cx, cy, cz] = BED.clock; b.box(lam("#ffffff", { map: T.wood("#A9764A") }), [cx, 0.32, cz], [0.55, 0.64, 0.5]); b.box(lam("#8F6238"), [cx, 0.66, cz], [0.6, 0.04, 0.55]); b.box(lam("#C8443B"), [cx, cy + 0.12, cz + 0.05], [0.36, 0.2, 0.16]); b.box(lam("#8F2F28"), [cx, cy + 0.235, cz + 0.05], [0.14, 0.035, 0.08]);
  board(b, sign("seven", 512, 256, "#152019", [{ s: "7:00", y: 0.47, px: 176, col: "#7CFF9B" }, { s: "AM", y: 0.87, px: 42, col: "#7CFF9B" }]), [cx, cy + 0.12, cz + 0.134], 0.31, 0.155, 0, "#5a6a5c");
  windowPane(b, 0.75, 1.95, -2.41, 1.3, 1.2, 0, "#FFE9B8"); for (const s of [-1, 1]) b.box(lam("#E8845A"), [0.75 + s * 0.88, 1.9, -2.34], [0.36, 1.62, 0.08]); b.box(lam("#8F6238"), [0.75, 2.74, -2.32], [2.3, 0.05, 0.05]);
  board(b, sign("volPoster", 300, 400, "#2B3A67", [{ s: "VOLCANOES", y: 0.12, px: 44, col: "#FFF6E0" }], (c, W, H) => { c.fillStyle = "#8A5A44"; c.beginPath(); c.moveTo(30, H - 20); c.lineTo(120, 170); c.lineTo(180, 170); c.lineTo(W - 30, H - 20); c.fill(); c.fillStyle = "#E8493B"; c.beginPath(); c.moveTo(120, 170); c.lineTo(180, 170); c.lineTo(192, 280); c.lineTo(162, 220); c.lineTo(140, 300); c.fill(); c.beginPath(); c.arc(150, 130, 32, 0, 7); c.fill(); }), [-2.35, 2.1, -2.4], 0.78, 1.04);
  b.box(lam("#ffffff", { map: T.wood("#B9824E") }), [2.65, 0.74, -2.0], [1.5, 0.06, 0.7]); for (const s of [-1, 1]) b.box(lam("#8F6238"), [2.65 + s * 0.68, 0.36, -2.0], [0.06, 0.72, 0.62]); b.box(lam("#2B3A4E"), [2.6, 1.08, -2.12], [0.72, 0.46, 0.05]); b.box(lam("#8FD0E8", { emissive: "#2B5566" }), [2.6, 1.08, -2.09], [0.64, 0.38, 0.01], [0, 0, 0], 1, false);
  b.box(lam("#8F6238"), [2.55, 1.85, -2.28], [1.4, 0.05, 0.28]); for (let i = 0; i < 9; i++) { const hh = 0.24 + r() * 0.1; b.box(lam(["#D9594C", "#3F7FBF", "#E8B23E", "#5B9A62", "#8D6BB5"][i % 5]), [2.0 + i * 0.1, 1.88 + hh / 2, -2.28], [0.07, hh, 0.2]); } b.geo(lam("#6FAE56", { flat: true }), new THREE.IcosahedronGeometry(0.14, 0), [3.05, 2.02, -2.28]);
  b.geo(lam("#D8604C"), new THREE.CylinderGeometry(1.0, 1.0, 0.02, 28), [1.35, 0.01, 0.1], [0, 0, 0], [1, 1, 0.72], false); b.geo(lam("#F2D7A6"), new THREE.CylinderGeometry(0.74, 0.74, 0.02, 28), [1.35, 0.014, 0.1], [0, 0, 0], [1, 1, 0.72], false); // rug
  b.box(lam("#E8B23E"), [-2.6, 0.03, 0.55], [0.5, 0.05, 0.3], [0, 0.4, 0]); b.box(lam("#5B9A62"), [2.5, 0.04, -1.2], [0.36, 0.07, 0.26], [0, -0.5, 0]); void shade;
  return b;
}
