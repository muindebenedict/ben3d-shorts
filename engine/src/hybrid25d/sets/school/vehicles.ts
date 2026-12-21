// Un-outlined toy vehicles for the school-episode street: a multi-part sedan and a moped. Local frame: +x = nose, y up from
// the road, z across. Place them with sub(batch, matrix). Smooth enamel (sky reflections), thin panel seams, real wheels.
import * as THREE from "three";
import { SetBatch, V3 } from "../kit3d";
import { mat, paintM, chrome, rbox, extrude, strut, tube, tex, TT, dark, light, quad, contact } from "./look";

/** a batch view that places everything through one matrix (whole props on a slope, flipped, scaled) */
export class SubBatch extends SetBatch { constructor(private up: SetBatch, private M: THREE.Matrix4) { super(); }
  add(m: THREE.Material, g: THREE.BufferGeometry, mx: THREE.Matrix4, cast = true) { this.up.add(m, g, this.M.clone().multiply(mx), cast); } }
export const place = (p: V3, yaw = 0, slope = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.atan(slope)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw)), new THREE.Vector3(s, s, s));

const rubber = () => mat("#2B2A33", { gloss: 12 }), black = () => mat("#1B1A22"), seam = (c: string) => mat(dark(c, 0.36));
const tread = () => mat("#ffffff", { t: tex("tread", 512, 64, (c, b, W, H) => { c.fillStyle = "#2B2A33"; c.fillRect(0, 0, W, H); b.fillStyle = "#fff"; b.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 16) for (const [y, k] of [[0, 6], [22, -5], [44, 6]]) { c.strokeStyle = "#131219"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + k, y + 18); c.stroke(); b.strokeStyle = "#000"; b.lineWidth = 5; b.beginPath(); b.moveTo(x, y); b.lineTo(x + k, y + 18); b.stroke(); } }), bump: 1.5 });
/** wheel with its axle along z; side +1 = the rim faces +z */
export const wheel = (b: SetBatch, x: number, y: number, z: number, r: number, w: number, side: number, spokes = 5, turn = 0) => {
  const k = r / 0.33, L = new THREE.LatheGeometry([[0.2, -0.5], [0.285, -0.5], [0.318, -0.4], [0.33, -0.2], [0.333, 0], [0.33, 0.2], [0.318, 0.4], [0.285, 0.5], [0.2, 0.5]].map(([q, u]) => new THREE.Vector2(q * k, u * w)), 30); L.rotateX(Math.PI / 2);
  const f = z + side * w * 0.5; b.geo(tread(), L, [x, y, z]);
  b.geo(rubber(), new THREE.TorusGeometry(0.255 * k, 0.022 * k, 6, 28), [x, y, f]); b.geo(black(), new THREE.CylinderGeometry(0.205 * k, 0.205 * k, 0.03, 26), [x, y, f - side * 0.075 * k], [Math.PI / 2, 0, 0]);
  b.geo(chrome(), new THREE.TorusGeometry(0.2 * k, 0.017 * k, 8, 30), [x, y, f - side * 0.006]); const alloy = mat("#D3D9E1", { gloss: 70, reflect: 0.3 });
  for (let i = 0; i < spokes; i++) { const a = turn + (i / spokes) * Math.PI * 2; b.geo(alloy, rbox(0.058 * k, 0.17 * k, 0.035 * k, 0.012 * k), [x + Math.cos(a) * 0.115 * k, y + Math.sin(a) * 0.115 * k, f - side * 0.026 * k], [0, 0, a - Math.PI / 2]); }
  b.geo(chrome(), new THREE.SphereGeometry(0.05 * k, 12, 8), [x, y, f - side * 0.018 * k], [0, 0, 0], [1, 1, 0.5]); };

const plate = (s: string) => mat("#ffffff", { t: tex(`plate|${s}`, 256, 128, (c, _b, W, H) => { c.fillStyle = "#F7F4EA"; c.fillRect(0, 0, W, H); c.strokeStyle = "#31508C"; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = "#31508C"; c.fillRect(6, 6, W - 12, 24); c.font = "900 62px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, W / 2, H * 0.6); }, { repeat: false, bump: false }) });
const cabinQuad = (a: V3, b: V3, c: V3, d: V3) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); return g; };

/** 4.3 m sedan. ground = false skips the contact shadows */
export function sedan(b: SetBatch, col: string, tag: string) {
  const W = 1.74, body = paintM(col, { gloss: 90, reflect: 0.2 }), lo = paintM(dark(col, 0.72)), sm = seam(col), ch = chrome(), glass = mat("#7FA9C8", { t: TT.pane(), gloss: 100, reflect: 0.34 }), X = [1.32, -1.32], wr = 0.33;
  // body tub: one bevelled side profile with real wheel arches
  const s = new THREE.Shape(); s.moveTo(-2.06, 0.26); s.lineTo(-2.13, 0.5); s.quadraticCurveTo(-2.15, 0.84, -2.02, 0.93); s.quadraticCurveTo(-1.8, 0.985, -1.3, 0.975); s.lineTo(0.76, 0.965); s.quadraticCurveTo(1.5, 0.92, 1.86, 0.82); s.quadraticCurveTo(2.12, 0.74, 2.14, 0.54); s.lineTo(2.07, 0.26);
  const cut = 0.4, q = Math.asin(0.07 / cut); for (const x of X) { s.lineTo(x + cut * Math.cos(q), 0.26); s.absarc(x, wr, cut, -q, Math.PI + q, false); } s.closePath();
  b.geo(body, extrude(s, W, 0.1, 4, 0.7), [0, 0, 0]);
  // greenhouse: tinted glass box with sloped screens, painted A / B / C pillars, crowned roof
  const y0 = 0.95, y1 = 1.385, zb = 0.7, zt = 0.555, f0 = 0.86, f1 = 0.16, r0 = -1.46, r1 = -0.98, P = (x: number, y: number, z: number): V3 => [x, y, z];
  b.geo(glass, cabinQuad(P(r0, y0, zb), P(f0, y0, zb), P(f1, y1, zt), P(r1, y1, zt)), [0, 0, 0]); b.geo(glass, cabinQuad(P(f0, y0, -zb), P(r0, y0, -zb), P(r1, y1, -zt), P(f1, y1, -zt)), [0, 0, 0]);
  b.geo(glass, cabinQuad(P(f0, y0, zb), P(f0, y0, -zb), P(f1, y1, -zt), P(f1, y1, zt)), [0, 0, 0]); b.geo(glass, cabinQuad(P(r0, y0, -zb), P(r0, y0, zb), P(r1, y1, zt), P(r1, y1, -zt)), [0, 0, 0]);
  const roof = new THREE.Shape(); roof.moveTo(r1 - 0.06, y1 - 0.03); roof.quadraticCurveTo(-0.42, y1 + 0.1, f1 + 0.06, y1 - 0.03); roof.lineTo(f1, y1 - 0.05); roof.lineTo(r1, y1 - 0.05); roof.closePath(); b.geo(body, extrude(roof, 2 * zt + 0.1, 0.03, 3, 0.9), [0, 0.012, 0]);
  for (const z of [-1, 1]) { const zz = (v: number) => v * z; strut(b, body, P(f0 + 0.02, y0 - 0.02, zz(zb)), P(f1, y1, zz(zt)), 0.065); strut(b, body, P(r0 - 0.02, y0 - 0.02, zz(zb)), P(r1, y1, zz(zt)), 0.1); strut(b, mat(dark(col, 0.3)), P(-0.3, y0, zz(zb + 0.004)), P(-0.36, y1, zz(zt + 0.004)), 0.07); strut(b, body, P(r1, y1 - 0.005, zz(zt)), P(f1, y1 - 0.005, zz(zt)), 0.06);
    strut(b, ch, P(r0 + 0.06, y0 + 0.008, zz(zb + 0.022)), P(f0 - 0.06, y0 + 0.008, zz(zb + 0.022)), 0.022); // chrome belt line
    // side detail: arch lips, door seams, crease, handles, mirror, sill
    const e = zz(W / 2 + 0.001); for (const x of X) { const t = new THREE.TorusGeometry(0.475, 0.026, 7, 26, Math.PI * 1.06); t.rotateZ(-0.09); b.geo(body, t, [x, wr, zz(W / 2 - 0.01)]); }
    for (const [x, a, c] of [[0.72, 0.36, 0.875], [-0.3, 0.32, 0.875], [-1.12, 0.72, 0.875]]) b.box(sm, [x, (a + c) / 2, e], [0.014, c - a, 0.008], [0, 0, 0], 1, false); b.box(sm, [-0.05, 0.325, e], [1.56, 0.014, 0.008], [0, 0, 0], 1, false);
    b.box(mat(light(col, 0.45)), [0, 0.7, e], [3.7, 0.013, 0.01], [0, 0, 0], 1, false); b.box(mat(dark(col, 0.7)), [0, 0.688, e], [3.7, 0.014, 0.008], [0, 0, 0], 1, false);
    for (const x of [-0.16, -0.98]) { b.box(sm, [x, 0.785, e], [0.19, 0.05, 0.006], [0, 0, 0], 1, false); b.geo(ch, rbox(0.17, 0.03, 0.035, 0.012), [x, 0.79, zz(W / 2 + 0.02)]); }
    strut(b, body, P(0.7, 0.94, zz(0.78)), P(0.66, 1.0, zz(0.88)), 0.04); b.geo(body, rbox(0.11, 0.12, 0.2, 0.04, 3), [0.64, 1.03, zz(0.93)]); b.geo(glass, quad(0.16, 0.08), [0.582, 1.03, zz(0.93)], [0, -Math.PI / 2, 0]);
    b.geo(lo, rbox(1.66, 0.09, 0.05, 0.02), [0, 0.265, zz(W / 2 - 0.07)]);
    // lamps
    b.geo(ch, rbox(0.1, 0.19, 0.36, 0.04, 3), [2.045, 0.675, zz(0.6)], [0, zz(0.16), 0.1]); b.geo(mat("#FFF6D8", { emissive: "#7A6A3C", gloss: 90, reflect: 0.18 }), rbox(0.1, 0.14, 0.3, 0.045, 3), [2.07, 0.675, zz(0.6)], [0, zz(0.16), 0.1]); b.geo(mat("#F59B3A", { emissive: "#5A2A08", gloss: 80 }), rbox(0.08, 0.08, 0.1, 0.03), [2.02, 0.68, zz(0.79)], [0, zz(0.5), 0]);
    b.geo(mat("#E8392F", { emissive: "#6E0F0C", gloss: 90, reflect: 0.12 }), rbox(0.08, 0.2, 0.34, 0.035, 3), [-2.095, 0.76, zz(0.6)], [0, zz(-0.1), 0]); b.geo(mat("#FFF3E0", { emissive: "#4A4236" }), rbox(0.07, 0.07, 0.12, 0.02), [-2.115, 0.69, zz(0.5)]);
    b.geo(mat("#E8392F", { emissive: "#6E0F0C", gloss: 90 }), rbox(0.24, 0.15, 0.05, 0.022, 3), [-1.93, 0.775, zz(W / 2 - 0.012)]); b.geo(mat("#FFF6D8", { emissive: "#7A6A3C", gloss: 90 }), rbox(0.2, 0.12, 0.05, 0.022, 3), [1.9, 0.69, zz(W / 2 - 0.018)]); // lamps wrap round the corners: readable in profile
    for (const x of X) wheel(b, x, wr, zz(W / 2 - 0.12), wr, 0.2, z, 5, x * 2); }
  // wheel wells, bumpers, grille, plates, seams across hood / trunk, wipers, aerial, exhaust
  for (const x of X) b.geo(black(), new THREE.CylinderGeometry(0.43, 0.43, W - 0.34, 22), [x, wr + 0.02, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false); b.box(black(), [0, 0.24, 0], [3.9, 0.08, W - 0.4], [0, 0, 0], 1, false);
  for (const k of [1, -1]) { b.geo(lo, rbox(0.2, 0.2, W - 0.04, 0.08, 4), [k * 2.07, 0.37, 0]); b.geo(ch, rbox(0.05, 0.035, W - 0.22, 0.015), [k * 2.17, 0.43, 0]); b.geo(plate(tag), quad(0.44, 0.21), [k * 2.198 - (k < 0 ? -0.018 : 0), k > 0 ? 0.345 : 0.6, 0], [0, (k * Math.PI) / 2, 0]); }
  b.geo(black(), rbox(0.08, 0.17, 0.76, 0.03), [2.095, 0.665, 0], [0, 0, 0.1]); for (let i = 0; i < 4; i++) b.geo(ch, rbox(0.02, 0.014, 0.72, 0.006), [2.142 - i * 0.006, 0.61 + i * 0.037, 0]); b.geo(ch, new THREE.SphereGeometry(0.045, 12, 8), [2.13, 0.775, 0], [0, 0, 0], [0.5, 1, 1]);
  b.box(sm, [0.88, 0.962, 0], [0.012, 0.012, 1.36], [0, 0, 0], 1, false); b.box(sm, [-1.52, 0.977, 0], [0.012, 0.012, 1.36], [0, 0, 0], 1, false); for (const z of [-0.62, 0.62]) b.box(sm, [1.36, 0.917, z], [0.98, 0.012, 0.012], [0, 0, -0.075], 1, false);
  for (const z of [-0.2, 0.32]) strut(b, black(), P(0.8, 1.0, z), P(0.52, 1.17, z + 0.26), 0.016, true, false); strut(b, ch, P(-1.62, 0.98, -0.55), P(-1.86, 1.72, -0.55), 0.012, true, false); b.geo(ch, new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10), [-2.1, 0.25, 0.5], [0, 0, Math.PI / 2]);
  contact(b, [0.06, 0, -0.04], 5.0, 2.3, 0.75); for (const x of X) for (const z of [-0.76, 0.76]) contact(b, [x + 0.02, 0.004, z], 0.78, 0.42, 0.95); // tyres sit IN their shadow
}

/** 1.55 m moped (the rider puppet sits on it) */
export function moped(b: SetBatch, col: string) {
  const body = paintM(col, { gloss: 90, reflect: 0.18 }), ch = chrome(), dk = mat("#33313B", { gloss: 20 });
  for (const x of [-0.52, 0.56]) { wheel(b, x, 0.2, 0, 0.2, 0.1, 1, 5, x); wheel(b, x, 0.2, 0, 0.2, 0.1, -1, 5, x); contact(b, [x, 0.002, 0], 0.5, 0.26, 0.95); } contact(b, [0, 0, 0], 1.7, 0.66, 0.6);
  const s = new THREE.Shape(); s.moveTo(-0.74, 0.4); s.quadraticCurveTo(-0.6, 0.62, -0.22, 0.6); s.lineTo(-0.1, 0.27); s.lineTo(0.26, 0.27); s.lineTo(0.36, 0.86); s.quadraticCurveTo(0.5, 0.8, 0.5, 0.56); s.quadraticCurveTo(0.52, 0.3, 0.32, 0.17); s.lineTo(-0.26, 0.17); s.quadraticCurveTo(-0.34, 0.42, -0.52, 0.42); s.closePath(); b.geo(body, extrude(s, 0.3, 0.05, 3, 0.7), [0, 0, 0]);
  b.geo(dk, rbox(0.62, 0.09, 0.27, 0.04, 3), [-0.42, 0.64, 0], [0, 0, 0.03]); b.geo(dk, rbox(0.4, 0.02, 0.26, 0.008), [0.08, 0.28, 0]); const fd = new THREE.TorusGeometry(0.25, 0.045, 8, 18, Math.PI * 0.8); fd.rotateZ(0.3); b.geo(body, fd, [0.56, 0.2, 0], [0, 0, 0], [1, 1, 1.7]);
  for (const z of [-0.07, 0.07]) strut(b, ch, [0.56, 0.2, z], [0.4, 0.86, z * 0.6], 0.03, true); b.geo(dk, tube([[0.3, 1.0, 0.33], [0.36, 0.98, 0.2], [0.38, 0.93, 0], [0.36, 0.98, -0.2], [0.3, 1.0, -0.33]], 0.018, 20), [0, 0, 0]); for (const z of [-0.33, 0.33]) { strut(b, ch, [0.33, 1.0, z * 0.8], [0.36, 1.16, z], 0.012, true); b.geo(ch, new THREE.SphereGeometry(0.055, 10, 8), [0.36, 1.19, z], [0, 0, 0], [0.35, 0.8, 1]); }
  b.geo(mat("#FFF3C8", { emissive: "#7A6A3C", gloss: 90 }), new THREE.SphereGeometry(0.075, 14, 10), [0.45, 0.86, 0]); b.geo(ch, new THREE.TorusGeometry(0.078, 0.014, 6, 18), [0.45, 0.86, 0], [0, Math.PI / 2, 0]); b.geo(mat("#E8392F", { emissive: "#6E0F0C" }), rbox(0.05, 0.08, 0.16, 0.02), [-0.76, 0.48, 0]);
  strut(b, ch, [-0.7, 0.2, 0.13], [-0.1, 0.2, 0.13], 0.05, true); b.geo(plate("BREW"), quad(0.2, 0.12), [-0.79, 0.35, 0], [0, -Math.PI / 2, 0]);
}
