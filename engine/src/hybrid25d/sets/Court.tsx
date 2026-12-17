// basketball_court_square: painted green/orange court, hoop + backboard + net, stucco buildings with louvered shutters,
// bench, bicycle, lamp posts, cobblestone plaza, multi-lobe low-poly trees. Character stage: court centre + plaza (z > 3).
import * as THREE from "three";
import { SetBatch, T, lam, paint, tree, building, bench, bicycle, lampPost, planter, boxGeo } from "./kit3d";
import { WORLD } from "../palette";

const courtTex = () => paint("court", 1024, 640, (c, W, H) => {
  c.fillStyle = WORLD.courtGreen; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,0.04)"; for (let i = 0; i < 2000; i++) c.fillRect((i * 97) % W, (i * 57) % H, 2, 2);
  const L = (x: number) => (x / 15) * W, Z = (z: number) => (z / 9.4) * H; // court 15 x 9.4 m
  c.fillStyle = WORLD.courtOrange;
  c.beginPath(); c.arc(L(7.5), Z(4.7), L(1.8), 0, 7); c.fill();
  c.fillRect(0, Z(4.7 - 2.45), L(5.8), Z(4.9)); c.fillRect(W - L(5.8), Z(4.7 - 2.45), L(5.8), Z(4.9));
  c.beginPath(); c.arc(L(5.8), Z(4.7), L(1.8), -Math.PI / 2, Math.PI / 2); c.fill(); c.beginPath(); c.arc(W - L(5.8), Z(4.7), L(1.8), Math.PI / 2, Math.PI * 1.5); c.fill();
  c.strokeStyle = WORLD.line; c.lineWidth = 7; c.lineJoin = "round";
  c.strokeRect(8, 8, W - 16, H - 16); c.beginPath(); c.moveTo(W / 2, 8); c.lineTo(W / 2, H - 8); c.stroke();
  c.beginPath(); c.arc(L(7.5), Z(4.7), L(1.8), 0, 7); c.stroke();
  for (const s of [0, 1]) { const x0 = s ? W - L(5.8) : 0, x1 = s ? W : L(5.8); c.strokeRect(x0, Z(4.7 - 2.45), x1 - x0, Z(4.9)); c.beginPath(); c.arc(s ? W - L(5.8) : L(5.8), Z(4.7), L(1.8), s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); c.stroke();
    c.beginPath(); c.arc(s ? W - L(1.6) : L(1.6), Z(4.7), L(6.75), s ? Math.PI / 2 + 0.2 : -Math.PI / 2 - 0.2 + 0.4, s ? Math.PI * 1.5 - 0.2 : Math.PI / 2 - 0.2); c.stroke(); }
}, false);

export const COURT = { center: [0, 0, -1] as [number, number, number], hoop: [-6.6, 0, -1] as [number, number, number] };
export function makeCourt() {
  const b = new SetBatch();
  b.geo(lam("#ffffff", { map: T.cobble() }), (() => { const g = new THREE.PlaneGeometry(90, 90); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 30, uv.getY(i) * 30); return g; })(), [0, 0, 0], [0, 0, 0], [1, 1, 1], false);
  b.geo(lam("#ffffff", { map: courtTex() }), (() => { const g = new THREE.PlaneGeometry(15, 9.4); g.rotateX(-Math.PI / 2); return g; })(), [0, 0.064, -1], [0, 0, 0], [1, 1, 1], false); // on top of the curb slab
  b.box(lam("#CFC6B6"), [0, 0.03, -1], [15.6, 0.06, 10], [0, 0, 0], 1, false); // curb under the court
  // hoop: pole, arm, backboard, rim, net
  const [hx, , hz] = COURT.hoop, blue = lam("#3C6FA8", { flat: true }), white = lam("#F4F1E8");
  b.geo(blue, new THREE.CylinderGeometry(0.09, 0.11, 3.1, 8), [hx - 0.9, 1.55, hz]); b.box(blue, [hx - 0.45, 3.0, hz], [0.9, 0.1, 0.1]);
  b.box(white, [hx, 3.25, hz], [0.06, 1.05, 1.8]); b.box(lam("#E0692E"), [hx + 0.035, 3.12, hz], [0.02, 0.45, 0.6]); b.box(white, [hx + 0.045, 3.12, hz], [0.02, 0.36, 0.5]);
  b.geo(lam("#E0692E"), new THREE.TorusGeometry(0.24, 0.022, 6, 18), [hx + 0.3, 2.95, hz], [Math.PI / 2, 0, 0]);
  b.geo(lam("#ffffff", { map: (() => { const t = T.net(); t.repeat.set(3, 1); return t; })(), side: THREE.DoubleSide, alphaTest: 0.4 }), new THREE.CylinderGeometry(0.24, 0.16, 0.45, 12, 1, true), [hx + 0.3, 2.72, hz], [0, 0, 0], [1, 1, 1], false);
  b.decal(hx + 0.4, hz - 0.4, 3.4, 0.25, Math.atan2(-0.385, 0.705), 0.4, false);
  // buildings around the square (back row, left side, right side)
  const bl: [number, number, number, number, string, string][] = [[-14, -12, 6.5, 8, WORLD.stuccoYellow, WORLD.shutterSage], [-7.4, -12.5, 6.2, 10, WORLD.stuccoTerra, WORLD.shutterSlate], [-1.2, -12, 6, 8.5, WORLD.stuccoCream, WORLD.shutterSage],
    [5, -12.6, 6.4, 11, WORLD.stuccoPeach, WORLD.shutterSlate], [11.4, -12, 6.2, 9, WORLD.stuccoYellow, WORLD.shutterSage], [17.6, -12.4, 6, 10, WORLD.stuccoTerra, WORLD.shutterSlate]];
  bl.forEach(([x, z, w, h, col, sh], i) => building(b, { x, z, w, h, d: 5, color: col, shutter: sh, rows: Math.floor((h - 1.2) / 2.4), cols: 3, door: i % 2 ? 1 : 0, seed: i }));
  building(b, { x: -15, z: 0, w: 12, h: 9, d: 6, color: WORLD.stuccoCream, shutter: WORLD.shutterSlate, rows: 3, cols: 5, door: 2, rotY: Math.PI / 2 });
  building(b, { x: 16, z: 1, w: 12, h: 8, d: 6, color: WORLD.stuccoYellow, shutter: WORLD.shutterSage, rows: 3, cols: 5, door: 1, rotY: -Math.PI / 2 });
  // street furniture + trees
  tree(b, -9.5, -6.5, 6, 3); tree(b, 9.6, -6.8, 6.4, 5); tree(b, -10.5, 5.5, 5.8, 9); tree(b, 10.8, 6, 6, 12); tree(b, 2.5, -9, 5.2, 7);
  bench(b, -3.6, -7.3, 0); bench(b, 4.6, -7.3, 0); bicycle(b, 7.6, -7.6, 0.15); lampPost(b, -8.6, 2.2); lampPost(b, 8.8, 2.4); lampPost(b, 0.8, -8.2);
  planter(b, -6.2, -7.6, 1.1, 2); planter(b, 1.5, -7.6, 1, 4); planter(b, 9.6, 3.5, 1.2, 6);
  b.geo(lam("#6F7A80", { flat: true }), new THREE.CylinderGeometry(0.28, 0.24, 0.85, 8), [-1.8, 0.42, -7.6]); // trash bin
  b.box(lam("#9C917F"), [0, 0.02, 7], [30, 0.04, 0.4], [0, 0, 0], 1, false); void boxGeo;
  return b;
}
