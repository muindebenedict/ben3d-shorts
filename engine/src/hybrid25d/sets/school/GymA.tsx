// gym_a: the Science Fair in Gym A. Long side view (camera +z): polished planks with court lines, bleachers, high windows,
// SCIENCE FAIR banner, rows of project tables, judges' table on the right. Free run: x -13 .. 13 at z 0 .. 2.2.
import * as THREE from "three";
import { SetBatch, V3 } from "../kit3d";
import { floor, board, sign, TX, windowPane, table, lam, flat, rnd, T } from "./common";
import { paint } from "../kit3d";
export const GYM = { center: [0, 0, -1] as V3, grab: { x: 6.2, z: 1.15, w: 2.6, h: 0.8 }, judges: { x: 9.6, z: -2.1, w: 3.6 } };
const lines = () => paint("gymlines", 1024, 512, (c, W, H) => { c.clearRect(0, 0, W, H); c.lineWidth = 9; c.strokeStyle = "#F7F3EA"; c.strokeRect(12, 12, W - 24, H - 24); c.beginPath(); c.moveTo(W / 2, 12); c.lineTo(W / 2, H - 12); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, 74, 0, 7); c.fillStyle = "rgba(46,107,160,0.9)"; c.fill(); c.stroke();
  for (const s of [0, 1]) { c.save(); if (s) { c.translate(W, 0); c.scale(-1, 1); } c.fillStyle = "rgba(200,78,62,0.85)"; c.fillRect(12, H / 2 - 92, 210, 184); c.strokeRect(12, H / 2 - 92, 210, 184); c.beginPath(); c.arc(222, H / 2, 74, -Math.PI / 2, Math.PI / 2); c.stroke(); c.restore(); } }, false);
const COLS = ["#D9594C", "#3F7FBF", "#E8B23E", "#5B9A62", "#8D6BB5", "#DD8142"];
function project(b: SetBatch, x: number, z: number, i: number) { // table + trifold board + a small experiment
  table(b, x, z, 1.9, 0.75, 0.78, "#F3EBDB", COLS[i % 6]);
  const art = sign(`proj${i % 5}`, 256, 192, "#FBF7EE", [{ s: ["MOLD", "SLIME", "MAGNETS", "BRIDGES", "POTATO"][i % 5], y: 0.17, px: 36, col: COLS[(i + 2) % 6] }], (c, W, H) => { c.fillStyle = COLS[(i + 1) % 6]; c.fillRect(24, 66, 86, 48); c.fillStyle = COLS[(i + 3) % 6]; c.beginPath(); c.arc(184, 96, 32, 0, 7); c.fill(); c.fillStyle = "#9AA3AF"; for (let k = 0; k < 4; k++) c.fillRect(24, 130 + k * 13, W - 48 - k * 20, 5); void H; });
  board(b, art, [x, 1.22, z - 0.18], 0.95, 0.86); for (const s of [-1, 1]) b.box(lam(COLS[i % 6]), [x + s * 0.68, 1.22, z - 0.06], [0.44, 0.86, 0.02], [0, -s * 0.6, 0]);
  if (i % 3 === 0) b.geo(lam("#7FC8E0"), new THREE.ConeGeometry(0.13, 0.26, 10), [x - 0.35, 0.91, z + 0.18]); else if (i % 3 === 1) b.box(lam("#6FAE56"), [x + 0.38, 0.86, z + 0.16], [0.24, 0.16, 0.2]); else b.geo(lam("#E8B23E"), new THREE.SphereGeometry(0.12, 10, 8), [x + 0.3, 0.9, z + 0.17]); }
export function makeGymA() {
  const b = new SetBatch(), r = rnd(4); floor(b, TX.planks(), 0, -1, 44, 24, 2.6);
  b.geo(lam("#ffffff", { map: lines(), transparent: true }), flat(26, 11, 11), [0, 0.006, -0.6], [0, 0, 0], [1, 1, 1], false);
  { const g = b.parts.get(lam("#ffffff", { map: lines(), transparent: true }))!.still[0], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (11 / 26), uv.getY(i)); }
  // back wall: cream block, blue wainscot + stripe; end walls
  b.box(lam("#ffffff", { map: TX.brick("#EADFC8") }), [0, 4.2, -8.6], [44, 8.4, 0.3], [0, 0, 0], 2.2); b.box(lam("#2F6BA0"), [0, 0.95, -8.4], [44, 1.9, 0.12]); b.box(lam("#F4C531"), [0, 1.98, -8.4], [44, 0.16, 0.14]);
  for (const s of [-1, 1]) { b.box(lam("#ffffff", { map: TX.brick("#E0D3B8") }), [s * 17, 4.2, -1], [0.3, 8.4, 20], [0, 0, 0], 2.2); b.box(lam("#2F6BA0"), [s * 16.8, 0.95, -1], [0.12, 1.9, 20]); }
  for (let i = -4; i <= 4; i++) windowPane(b, i * 3.7, 6.3, -8.42, 2.6, 1.5);
  for (let i = -5; i <= 5; i++) b.box(lam("#8E99A6"), [i * 3.4, 8.2, -1], [0.18, 0.4, 20]); // roof trusses
  // bleachers (left half), backboard, banner, exit door
  for (let k = 0; k < 4; k++) { b.box(lam("#ffffff", { map: T.wood("#C98B52") }), [-9, 0.42 + k * 0.42, -5.9 - k * 0.6], [12, 0.09, 0.56]); b.box(lam("#5C6470"), [-9, 0.2 + k * 0.42, -6.14 - k * 0.6], [12, 0.4, 0.05]); }
  board(b, sign("fair", 1536, 256, "#C8443B", [{ s: "SCIENCE FAIR", y: 0.54, px: 176, col: "#FFF6E0" }], (c, W, H) => { c.fillStyle = "#F4C531"; c.fillRect(0, 0, W, 16); c.fillRect(0, H - 16, W, 16); }), [0.6, 4.35, -8.28], 9.4, 1.55);
  board(b, sign("gyma", 512, 192, "#2F6BA0", [{ s: "GYM A", y: 0.54, px: 124, col: "#FFFFFF" }]), [11.4, 3.75, -8.26], 2.6, 0.98); b.box(lam("#B9503F"), [11.4, 1.25, -8.3], [2.2, 2.5, 0.1]); b.box(lam("#8F3D30"), [11.4, 1.25, -8.24], [0.05, 2.5, 0.04]); for (const s of [-1, 1]) b.box(lam("#E6E9EC"), [11.4 + s * 0.45, 1.15, -8.2], [0.6, 0.07, 0.06]);
  b.box(lam("#F4F1E8"), [-14.9, 3.5, -1], [0.08, 1.2, 1.9]); b.geo(lam("#E0692E"), new THREE.TorusGeometry(0.24, 0.025, 6, 16), [-14.6, 3.1, -1], [Math.PI / 2, 0, 0]);
  [-12.2, -9.4, -6.6, -3.8, -1.0, 1.8, 4.6].forEach((x, i) => project(b, x, -3.35 + (i % 2) * 0.25, i)); [12.8, -13.4].forEach((x, i) => project(b, x, -0.2, i + 7));
  table(b, GYM.judges.x, GYM.judges.z, GYM.judges.w, 0.8, 0.8, "#F7F1E3", "#2F6BA0"); board(b, sign("judges", 512, 128, "#F4C531", [{ s: "JUDGES", y: 0.55, px: 92, col: "#23314A" }]), [GYM.judges.x, 0.5, GYM.judges.z + 0.42], 1.5, 0.36);
  table(b, GYM.grab.x, GYM.grab.z, GYM.grab.w, 0.8, GYM.grab.h, "#FBF6EA"); b.box(lam("#5B9A62"), [GYM.grab.x + 0.7, 0.9, GYM.grab.z - 0.15], [0.3, 0.2, 0.24]);
  for (let i = 0; i < 26; i++) b.box(lam(COLS[i % 6]), [-13 + r() * 26, 0.012, -2 + r() * 5], [0.05, 0.008, 0.09], [0, r() * 3, 0], 1, false); // dropped flyers and confetti
  return b;
}
