// Devon's 6-ft Mega-Volcano on a school AV cart (item "volcano"): one sculpted papier-mache cone (rock and lava are painted
// and displaced by the SAME field, so the relief and the picture always agree), instanced froth hugging the rivulets,
// ballistic droplets and rising puffs. No ink: it belongs to the un-outlined 3D world. Pure function of t.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ItemProps } from "./registry";
import { pathAt } from "./performance";
import { VOLCANO } from "./itemMath";
import { SUN, V3 } from "./runtime";
import { SetBatch } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, steel, rbox, strut, tex, quad, chrome, woodM } from "./sets/school/look";
import { clamp01, hash, keyedNum, lerp, smooth } from "./motion";

export { VOLCANO };
// ---------- the field ----------
const ih = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const n3 = (x: number, y: number, z: number) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v: number) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a: number, b: number, k: number) => a + (b - a) * k;
  const p = (k: number) => L(L(ih(X, Y, Z + k), ih(X + 1, Y, Z + k), u), L(ih(X, Y + 1, Z + k), ih(X + 1, Y + 1, Z + k), u), v); return L(p(0), p(1), w); };
const TOP = 1.8, radius = (y: number) => lerp(0.8, 0.29, Math.pow(clamp01(y / TOP), 0.6));
type Riv = { a: number; w: number; end: number };
// camera side is +z (a = PI/2): three big flows there, thinner ones around the back
const RIV: Riv[] = [{ a: 1.5, w: 0.105, end: 0.5 }, { a: 0.75, w: 0.085, end: 0.86 }, { a: 2.25, w: 0.09, end: 0.24 }, { a: 1.12, w: 0.05, end: 1.2 }, { a: 1.9, w: 0.052, end: 1.05 }, { a: 0.1, w: 0.085, end: 0.42 }, { a: 3.0, w: 0.08, end: 0.74 }, { a: 3.8, w: 0.07, end: 0.95 }, { a: 4.7, w: 0.09, end: 0.6 }, { a: 5.5, w: 0.07, end: 1.0 }];
const rivA = (k: Riv, y: number) => k.a + 0.1 * Math.sin(y * 4.6 + k.a * 5) + 0.045 * Math.sin(y * 11 + k.a * 9);
const rivW = (k: Riv, y: number) => k.w * (0.92 + 0.12 * smooth((y - 1.2) / 0.6) + 0.45 * Math.exp(-Math.pow((y - k.end - 0.06) / 0.1, 2)) + 0.22 * Math.sin(y * 17 + k.a * 7));
/** lava 0..1 (1 = middle of a flow) at angle a, height y */
const lava = (a: number, y: number) => { let m = 0; for (const k of RIV) { let d = a - rivA(k, y); d = Math.abs(((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * radius(y); const W = rivW(k, y), dy = Math.max(0, k.end + 0.05 - y), q = Math.hypot(d, dy * 1.2) / W; if (q < 1.25) m = Math.max(m, 1.25 - q); } return Math.min(1, m * 1.6); };
const rock = (a: number, y: number) => { const c = Math.cos(a), s = Math.sin(a), R = radius(y), x = c * R, z = s * R, big = n3(x * 3.1 + 9, y * 2.2, z * 3.1), mid = n3(x * 7.3 + 4, y * 5.1 + 7, z * 7.3), fine = n3(x * 17, y * 15, z * 17 + 3), ridge = 1 - Math.abs(2 * n3(c * 2.6 + 20, y * 1.1, s * 2.6 + 20) - 1), crag = 1 - Math.abs(2 * n3(x * 9 + 13, y * 6.5 + 3, z * 9 + 5) - 1), chip = 1 - Math.abs(2 * n3(x * 21 + 2, y * 17, z * 21 + 8) - 1), crack = Math.pow(1 - Math.abs(2 * n3(x * 5 + 31, y * 4.2, z * 5 + 11) - 1), 7);
  return { h: 0.42 * big + 0.24 * mid + 0.1 * fine + 0.26 * ridge + 0.34 * (crag * crag - 0.3) + 0.16 * (chip * chip - 0.3) - 0.34 * crack, big, mid, fine, crack }; };
const ROWS = 96, COLS = 176, IN = 16; // the last IN rows fold over the rim into the crater
const prof = (v: number): [number, number, number] => { const k = v * ROWS; if (k <= ROWS - IN) { const y = (k / (ROWS - IN)) * TOP; return [radius(y), y, 0]; } const u = (k - (ROWS - IN)) / IN; return [lerp(0.29, 0.13, Math.pow(u, 0.7)), TOP + 0.055 * Math.sin(Math.min(1, u * 2.6) * Math.PI * 0.5) - 0.3 * Math.pow(Math.max(0, u - 0.25) / 0.75, 1.2), u]; };
let CONE: THREE.BufferGeometry | null = null;
const cone = () => { if (CONE) return CONE; const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) { const a = ((i % COLS) / COLS) * 2 * Math.PI, [r, y, u] = prof(j / ROWS), k = rock(a, y), l = lava(a, Math.min(y, TOP)), rim = smooth((y - 1.45) / 0.35);
    const R = r + (k.h - 0.42) * 0.2 * (1 - 0.6 * u) * (1 - 0.65 * l) + 0.05 * l * (1 - u), Y = y + rim * 0.12 * (n3(Math.cos(a) * 2.7 + 5, 1, Math.sin(a) * 2.7 + 5) - 0.6) * (1 - 0.8 * u);
    pos.push(Math.cos(a) * R, Y, Math.sin(a) * R); uv.push(i / COLS, j / ROWS); }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const p = j * (COLS + 1) + i, q = p + COLS + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute; for (let j = 0; j <= ROWS; j++) { const p = j * (COLS + 1), q = p + COLS, v = [n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)], L = Math.hypot(...v) || 1; n.setXYZ(p, v[0] / L, v[1] / L, v[2] / L); n.setXYZ(q, v[0] / L, v[1] / L, v[2] / L); } // weld the seam
  return (CONE = g); };
const coneTex = () => tex("volcano", 896, 640, (c, b, W, H) => { const A = c.createImageData(W, H), B = b.createImageData(W, H), mix = (p: number[], q: number[], k: number) => p.map((v, i) => v + (q[i] - v) * k);
  const D = [74, 48, 44], M = [141, 98, 72], Lt = [206, 160, 116], ASH = [116, 104, 108], HOT = [236, 58, 38], DEEP = [186, 30, 28], FR = [255, 176, 148];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (x / W) * 2 * Math.PI, [, Y, u] = prof(1 - y / H), k = rock(a, Y), l = lava(a, Math.min(Y, TOP)), c0 = Math.cos(a), s0 = Math.sin(a), R = radius(Y);
    const strip = n3(c0 * 6 + Y * 3 + 40, Y * 11, s0 * 6 + 40), hh = clamp01(k.h * 1.05); let q = mix(D, M, clamp01(hh * 1.7)); q = mix(q, Lt, clamp01((hh - 0.52) * 2.4)); q = mix(q, ASH, 0.55 * smooth((Y - 1.05) / 0.7) * k.mid); q = mix(q, [226, 200, 164], strip > 0.66 ? 0.2 : 0); q = mix(q, [46, 28, 34], clamp01(k.crack * 0.85)); // papier-mache strips over painted rock, dark cracks
    q = mix(q, [44, 28, 34], 0.5 * clamp01(1 - Y / 0.16)); if (u > 0.12) q = mix(q, [38, 16, 20], smooth((u - 0.12) / 0.3)); // sooty crater throat, dirt at the foot
    let bh = hh; if (l > 0.02) { const bub = n3(c0 * R * 30, Y * 30, s0 * R * 30 + 9), b2 = n3(c0 * R * 58 + 7, Y * 58, s0 * R * 58), e = clamp01(l * 2.6); let L = mix(DEEP, HOT, clamp01(l * 1.3)); L = mix(L, FR, clamp01((bub - 0.52) * 2.6) * 0.75 + 0.22 * b2 * b2); L = mix(L, FR, 0.55 * clamp01(1 - Math.abs(l - 0.34) / 0.16)); // pale froth along the flow edges
      if (e < 1) q = mix(q, [40, 20, 28], 0.62 * (1 - e)); q = l > 0.16 ? L : q; bh = l > 0.16 ? 0.62 + 0.38 * bub : bh * 0.7; }
    const g = 0.9 + 0.2 * k.fine, i = (y * W + x) * 4; for (let j = 0; j < 3; j++) A.data[i + j] = Math.min(255, q[j] * (l > 0.16 ? 1 : g)); A.data[i + 3] = 255; const v = Math.round(255 * clamp01(bh * 0.8 + 0.2 * k.fine)); B.data[i] = B.data[i + 1] = B.data[i + 2] = v; B.data[i + 3] = 255; }
  c.putImageData(A, 0, 0); b.putImageData(B, 0, 0); });

// ---------- froth beads: they sit ON the flows ----------
type Bead = { p: V3; s: number; ph: number; f: number; c: number };
const BEADS: Bead[] = (() => { const L: Bead[] = []; const add = (a: number, y: number, s: number, out = 0, r?: number) => { const i = L.length, R = r ?? radius(y) + 0.035 + out; L.push({ p: [Math.cos(a) * R, y, Math.sin(a) * R], s, ph: 6.28 * hash(i * 9.1), f: 0.7 + 0.8 * hash(i * 5.3), c: hash(i * 2.9) }); };
  for (let i = 0; i < 54; i++) { const u = (i + 0.5) / 54, a = i * 2.39996, r = 0.27 * Math.sqrt(u); add(a, 1.74 + 0.2 * Math.sqrt(Math.max(0, 1 - u)) + 0.03 * hash(i * 3.3), 0.036 + 0.034 * hash(i * 7.7) + 0.03 * (1 - u), 0, r * 0.88); } // heap in the crater
  RIV.forEach((k, m) => { const n = Math.round(9 + 9 * (TOP - k.end)); for (let i = 0; i < n; i++) { const y = lerp(1.82, k.end + 0.02, (i + hash(i + m * 7)) / n), side = i % 3 ? (i % 2 ? 1 : -1) * (0.62 + 0.4 * hash(i * 3.1 + m)) : 0.5 * (hash(i * 5.7 + m) - 0.5), W = rivW(k, y); add(rivA(k, y) + (side * W) / radius(y), y, 0.017 + 0.026 * hash(i * 4.3 + m * 3), -0.012); }
    for (let i = 0; i < 6; i++) add(rivA(k, k.end) + ((i - 2.5) * 0.026) / radius(k.end), k.end + 0.012 * Math.sin(i * 2.4), 0.03 + 0.016 * hash(i * 6.1 + m), 0.004); }); // soft bulging toe
  return L; })();
const DROPS = 16, PUFFS = 11, N = BEADS.length + DROPS + PUFFS, PAL = ["#F0452F", "#F8674C", "#FF8D70", "#FFB79F", "#E23327", "#FFD6C6"];
export const FOAM_PAL = PAL;
const beadGeo = new THREE.IcosahedronGeometry(1, 2);

// ---------- AV cart ----------
const caster = [[-0.74, -0.47], [-0.74, 0.47], [0.74, -0.47], [0.74, 0.47]] as [number, number][];
const placard = () => tex("placard", 768, 256, (c, _b, W, H) => { c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-0.014); c.fillStyle = "rgba(30,24,50,0.28)"; c.fillRect(-W / 2 + 26, -H / 2 + 26, W - 46, H - 42); c.fillStyle = "#FFFBEF"; c.fillRect(-W / 2 + 18, -H / 2 + 18, W - 46, H - 42); c.strokeStyle = "#D8452F"; c.lineWidth = 7; c.strokeRect(-W / 2 + 32, -H / 2 + 32, W - 74, H - 70);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#C8361F"; c.font = "900 84px Inter, Arial, sans-serif"; c.fillText("MEGA-VOLCANO", -5, -26, W - 110); c.fillStyle = "#25345C"; c.font = "800 44px Inter, Arial, sans-serif"; c.fillText("DEVON   ·   ENTRY 7", -5, 48); c.restore();
  c.fillStyle = "rgba(246,226,158,0.86)"; for (const [x, y, r] of [[48, 34, -0.7], [W - 58, 30, 0.7], [50, H - 36, 0.75], [W - 56, H - 34, -0.7]]) { c.save(); c.translate(x, y); c.rotate(r); c.fillRect(-46, -15, 92, 30); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(-46, -15, 92, 8); c.restore(); c.fillStyle = "rgba(246,226,158,0.86)"; } }, { repeat: false, bump: false });
const makeCart = () => { const b = new SetBatch(), S = steel("#B9C2CC"), D = steel("#8C96A3"), dk = mat("#3A3D49", { gloss: 20 }), bolt = chrome(), X = 0.82, Z = 0.55, t = 0.045;
  for (const x of [-X, X]) for (const z of [-Z, Z]) { strut(b, S, [x, 0.17, z], [x, 0.5, z], t); for (const y of [0.2, 0.47]) { const sx = Math.sign(x), sz = Math.sign(z); b.box(D, [x - sx * 0.045, y, z + sz * 0.026], [0.15, 0.09, 0.012]); b.box(D, [x + sx * 0.026, y, z - sz * 0.045], [0.012, 0.09, 0.15]); for (const q of [-0.03, -0.09]) b.geo(bolt, new THREE.SphereGeometry(0.011, 8, 6), [x + sx * (q + 0.02), y, z + sz * 0.034]); } }
  for (const y of [0.2, 0.47]) { for (const z of [-Z, Z]) strut(b, S, [-X, y, z], [X, y, z], t); for (const x of [-X, X]) strut(b, S, [x, y, -Z], [x, y, Z], t); b.geo(mat("#D7DDE3", { gloss: 30 }), rbox(2 * X, 0.03, 2 * Z, 0.01), [0, y + 0.012, 0]); // shelf pan with a raised lip
    for (const z of [-Z, Z]) b.geo(S, rbox(2 * X + 0.05, 0.055, 0.018, 0.006), [0, y + 0.045, z * 1.02]); for (const x of [-X, X]) b.geo(S, rbox(0.018, 0.055, 2 * Z + 0.04, 0.006), [x * 1.015, y + 0.045, 0]); }
  for (const x of [-X, X]) { strut(b, D, [x, 0.22, -Z], [x, 0.45, Z], 0.018); strut(b, D, [x, 0.45, -Z], [x, 0.22, Z], 0.018); } strut(b, D, [-X, 0.22, -Z], [X, 0.45, -Z], 0.02); strut(b, D, [-X, 0.45, -Z], [X, 0.22, -Z], 0.02);
  for (const z of [-0.44, 0.44]) { strut(b, S, [-X, 0.45, z], [-X - 0.13, 1.02, z], 0.036, true); b.geo(D, new THREE.SphereGeometry(0.024, 10, 8), [-X - 0.13, 1.02, z]); } strut(b, S, [-X - 0.13, 1.02, -0.44], [-X - 0.13, 1.02, 0.44], 0.038, true); strut(b, dk, [-X - 0.13, 1.02, -0.3], [-X - 0.13, 1.02, 0.3], 0.054, true);
  for (const [x, z] of caster) { b.geo(D, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14), [x, 0.178, z]); strut(b, D, [x, 0.17, z], [x - 0.02, 0.145, z], 0.05, true); for (const q of [-0.034, 0.034]) strut(b, D, [x - 0.015, 0.155, z + q], [x - 0.03, 0.085, z + q], 0.018); b.geo(bolt, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), [x - 0.03, 0.085, z], [Math.PI / 2, 0, 0]); }
  // on the lower shelf: vinegar jugs, a box of baking soda, a rolled cable
  b.geo(mat("#EFF4F2", { gloss: 60 }), new THREE.CylinderGeometry(0.075, 0.08, 0.17, 16), [-0.5, 0.31, 0.1]); b.geo(mat("#D8452F"), new THREE.CylinderGeometry(0.03, 0.03, 0.035, 12), [-0.5, 0.412, 0.1]); b.geo(mat("#F0A93A"), rbox(0.16, 0.17, 0.09, 0.008), [-0.28, 0.31, -0.05], [0, 0.4, 0]); b.geo(dk, new THREE.TorusGeometry(0.1, 0.022, 7, 20), [0.42, 0.25, 0.1], [Math.PI / 2, 0, 0]);
  b.geo(woodM("#C08A55", 4), rbox(1.7, 0.03, 1.16, 0.008), [0, 0.505, 0]); b.geo(mat("#ffffff", { cut: true, still: true, t: placard() }), quad(1.02, 0.34), [0.1, 0.335, Z + 0.047], [0, 0, 0], [1, 1, 1], false); return b; };
const tyre = (() => { const g = new THREE.CylinderGeometry(0.085, 0.085, 0.045, 20, 1); g.rotateX(Math.PI / 2); return g; })(), hub = (() => { const g = new THREE.CylinderGeometry(0.046, 0.046, 0.052, 6, 1); g.rotateX(Math.PI / 2); return g; })();

// ---------- grounding: soft contact under each caster + the projected silhouette of the whole thing ----------
const soft = () => tex("softdot", 64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(26,20,48,1)"); g.addColorStop(0.5, "rgba(26,20,48,0.7)"); g.addColorStop(1, "rgba(26,20,48,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, { repeat: false, bump: false }).map;
const SHG = new Map<string, THREE.BufferGeometry>();
const castGeo = (tip: number, yaw = 0) => { const sx = -SUN.x / SUN.y, sz = -SUN.z / SUN.y, kx = yaw ? sx * Math.cos(yaw) - sz * Math.sin(yaw) : sx, kz = yaw ? sx * Math.sin(yaw) + sz * Math.cos(yaw) : sz, key = [kx, kz, tip].map((v) => v.toFixed(2)).join(); let g = SHG.get(key); if (g) return g; const P: [number, number][] = [], put = (x: number, y: number, z: number) => { const c = Math.cos(tip), s = Math.sin(tip), X = 0.74 + (x - 0.74) * c + y * s, Y = -(x - 0.74) * s + y * c; P.push([X + kx * Y, z + kz * Y]); };
  for (const x of [-0.85, 0.85]) for (const z of [-0.58, 0.58]) for (const y of [0.03, 0.52]) put(x, y, z); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; put(Math.cos(a) * 0.8, 0.52, Math.sin(a) * 0.8); put(Math.cos(a) * 0.55, 1.0, Math.sin(a) * 0.55); put(Math.cos(a) * 0.32, 2.36, Math.sin(a) * 0.32); }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L: [number, number][]) => { const h: [number, number][] = []; for (const p of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const h = [...half(P), ...half([...P].reverse())]; g = new THREE.ShapeGeometry(new THREE.Shape(h.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); SHG.set(key, g); return g; };

/** it: path, wob 0..1 (cart rattle), foam 0..1.6 (level), splash 0..1.8, yaw, dir (travel), tip (rad: tips over its right casters toward +x) */
// Act 4: children ride on the cart (rail, tape); spinV (caster angle, rad) and sunYaw (heading of a turned parent group) are set by the "cart" item
export const Volcano: React.FC<ItemProps & { children?: React.ReactNode }> = ({ it, t, shadow, children }) => {
  const p = pathAt(it.path!, t), wob: number = it.wob ?? 0.4, foam: number = it.foam ?? 1, sp: number = it.splash ?? 0.5, dir: number = it.dir ?? 1, tip: number = it.tipK ? keyedNum(it.tipK, t) : it.tip ?? 0, gnd: number = it.ground ? keyedNum(it.ground, t) : 0;
  const rattle = 0.022 * wob * Math.sin(t * 9.1) + 0.014 * wob * Math.sin(t * 14.7 + 1), lean = -tip + (tip > 0.02 ? 0.35 : 1) * rattle, hop = 0.012 * wob * Math.abs(Math.sin(t * 18)), px = lean < 0 ? 0.74 : -0.74, slosh = -0.05 * wob * Math.sin(t * 9.1 - 1.1) + 0.12 * tip;
  const inst = useRef<THREE.InstancedMesh>(null), foamM = useMemo(() => mat("#ffffff", { gloss: 46, emissive: "#3A0B06" }), []);
  useLayoutEffect(() => { const m = inst.current; if (!m) return; const c = new THREE.Color(); for (let i = 0; i < N; i++) m.setColorAt(i, c.set(PAL[Math.floor((BEADS[i]?.c ?? hash(i * 3.7)) * PAL.length)])); if (m.instanceColor) m.instanceColor.needsUpdate = true; }, []);
  useLayoutEffect(() => { const m = inst.current; if (!m) return; const M = new THREE.Matrix4(), set = (i: number, x: number, y: number, z: number, sx: number, sy = sx) => { M.makeScale(sx, sy, sx); M.setPosition(x, y, z); m.setMatrixAt(i, M); }; const fk = 0.62 + 0.38 * foam;
    BEADS.forEach((b, i) => { const w = Math.sin(6.283 * b.f * t + b.ph), top = i < 54 ? 1 : 0, k = b.s * fk * (1 + 0.13 * w), up = top ? 0.09 * (foam - 0.8) + 0.012 * w : -0.02 * ((t * 0.35 + b.ph) % 1), sq = top ? 0.86 + 0.18 * foam : 1; set(i, b.p[0] * sq + slosh * Math.max(0, b.p[1] - 1.55) * 2, b.p[1] + up, b.p[2] * sq, k * 1.06, k * (1 - 0.1 * w)); });
    for (let i = 0; i < DROPS; i++) { const j = BEADS.length + i; if (i >= DROPS * Math.min(1, sp / 1.4)) { set(j, 0, -9, 0, 0.0001); continue; } // flung droplets: looped ballistic arcs
      const P = 0.62 + 0.4 * hash(i * 3.7), c = t / P + hash(i * 1.9) + 5, n = Math.floor(c), T = (c - n) * P, a = 6.283 * hash(i * 5.1 + n * 2.3), v = 0.45 + 0.75 * hash(i + n * 7.7), s = 0.034 * (0.6 + 0.8 * hash(i * 8.3)), vy = 1.5 + 1.3 * hash(i * 2.1 + n), st = 1 + 0.5 * Math.min(1, Math.abs(vy - 9 * T) / 3); set(j, Math.cos(a) * (0.14 + v * T) - dir * 0.6 * wob * T, 1.9 + vy * T - 4.5 * T * T, Math.sin(a) * (0.14 + v * T), s / Math.sqrt(st), s * st); }
    for (let i = 0; i < PUFFS; i++) { const c = t * (0.55 + 0.3 * hash(i * 2.3)) + hash(i * 6.7) + 3, u = c % 1, a = 6.283 * hash(i * 4.9 + Math.floor(c)), s = (0.028 + 0.05 * hash(i * 7.1)) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)) * Math.min(1.2, 0.4 + 0.5 * sp); set(BEADS.length + DROPS + i, Math.cos(a) * (0.08 + 0.16 * u) - dir * 0.35 * wob * u * u, 1.93 + (0.28 + 0.36 * hash(i * 3.1)) * u * (0.6 + 0.4 * foam), Math.sin(a) * (0.08 + 0.14 * u), Math.max(0.0001, s)); } // rising puffs
    m.instanceMatrix.needsUpdate = true; });
  const spin: number = it.spinV ?? -p[0] / 0.085, lift = (x: number) => Math.max(0, (px - x) * Math.sin(-lean)); // height of a caster above the floor while the cart tips
  const shadows = <>
    <mesh geometry={castGeo(Math.round(tip * 50) / 50, it.sunYaw ? Math.round(it.sunYaw * 20) / 20 : 0)} position={[p[0], p[1] + 0.009, p[2]]} renderOrder={1}><meshBasicMaterial color="#3A3560" transparent opacity={Math.min(0.62, shadow * 0.85)} depthWrite={false} polygonOffset polygonOffsetFactor={-3} toneMapped={false} /></mesh>
    {[[0, 0, 2.1, 1.5, 0.55] as const, ...caster.map(([x, z]) => [x - 0.02, z, 0.34, 0.26, 0.95 * (1 - clamp01(lift(x) / 0.2) * 0.7)] as const)].map(([x, z, w, d, o], i) => <mesh key={i} position={[p[0] + x, p[1] + 0.012 + i * 0.0004, p[2] + z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[w, d]} /><meshBasicMaterial map={soft()} transparent opacity={o} depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>)}</>;
  return <>
    {gnd ? <group position={[p[0] + 0.74, p[1], p[2]]} rotation={[0, 0, -gnd]}><group position={[-p[0] - 0.74, -p[1], -p[2]]}>{shadows}</group></group> : shadows}
    <group position={[p[0] + px, p[1] + hop, p[2]]} rotation={[0, it.yaw ?? 0, lean]}><group position={[-px, 0, 0]}>
      <SetMeshes make={makeCart} mode="decal" id="item:avcart" />
      {caster.map(([x, z], i) => <group key={i} position={[x - 0.03, 0.085, z]} rotation={[0, 0.3 * wob * Math.sin(t * 23 + i * 2), 0]}><group rotation={[0, 0, spin]}><mesh geometry={tyre} material={mat("#2B2A33", { gloss: 14 })} /><mesh geometry={hub} material={mat("#AEB6C0", { gloss: 60 })} /></group></group>)}
      <group position={[0, VOLCANO.base, 0]}>
        <mesh geometry={cone()} material={mat("#ffffff", { t: coneTex(), bump: 5, side: THREE.DoubleSide })} />
        <instancedMesh ref={inst} args={[beadGeo, foamM, N]} frustumCulled={false} />
      </group>
      {children}
    </group></group></>;
};
