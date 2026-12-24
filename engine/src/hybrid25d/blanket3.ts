// The blanket of the kit 3 bed: ONE sheet of cloth in every mode, never pieces next to each other.
//   sheet   lies on the mattress, over the legs, up around the waist of a sitting person (cover 0) or up to the chin (cover 1), and hangs down both long sides
//   fold    the top edge is turned back over the sheet (round rim, the plain inner side shows), all along the edge: up one side of the bed, round the body, down the other side
// drape() is the shape (a point of the flat cloth -> a point on the bed), everything else only samples it, so nothing can come apart.
// Bed frame: x along the bed (head at -x), y above the mattress, z across; flat cloth: (x, s), s = across, measured over the edge of the mattress.
import * as THREE from "three";
import { clamp01, lerp, smooth } from "./motion";
type V3 = [number, number, number]; type P2 = [number, number];
/** big = a sleeper as large as the bed (Brick): higher and longer hill, cover 0 = the edge lies at the belly, 1 = under the chin */
export type BlanketMode = "flat" | "sit" | "sleep" | "big";
/** half mattress, foot end of the cloth, how far it is laid out to each side, where the sitter's hips are, half axes of the opening round the body */
export const BLANKET = { hw: 0.58, x1: 1.0, s1: 0.87, sit: -0.52, rx: 0.27, rz: 0.3, thick: 0.024 };
const { hw, x1, s1, sit, rx, rz, thick } = BLANKET, gauss = (d: number) => Math.exp(-d * d);
/** soft maximum: two bumps under one cloth melt into each other, the cloth never dips to the mattress between them */
const smax = (a: number, b: number, k: number) => { const q = k * smooth(Math.min(a, b) / 0.1); if (q < 1e-4) return Math.max(a, b); const h = Math.max(q - Math.abs(a - b), 0) / q; return Math.max(a, b) + h * h * q * 0.25; };
/** long soft folds: [x, s, direction, half length, half width, height] */
const FOLDS: Record<BlanketMode, number[][]> = {
  sit: [[0.4, 0.34, 0.55, 0.3, 0.034, 0.02], [-0.02, 0.44, 1.05, 0.2, 0.03, 0.019], [0.66, 0.08, -0.32, 0.32, 0.042, 0.02], [0.62, -0.3, 0.6, 0.28, 0.04, 0.018], [0.78, 0.36, 0.12, 0.22, 0.032, 0.015], [0.2, 0.5, 0.25, 0.24, 0.028, 0.014]],
  sleep: [[0.0, 0.42, 0.9, 0.24, 0.036, 0.022], [0.34, 0.44, 0.5, 0.28, 0.036, 0.022], [0.76, 0.14, -0.4, 0.26, 0.042, 0.022], [0.8, -0.26, 0.5, 0.22, 0.04, 0.018], [0.62, 0.42, 0.15, 0.26, 0.03, 0.016]],
  big: [[-0.1, 0.42, 0.9, 0.24, 0.036, 0.022], [0.3, 0.44, 0.5, 0.28, 0.036, 0.022], [0.7, 0.2, -0.4, 0.26, 0.042, 0.022], [0.62, 0.42, 0.15, 0.26, 0.03, 0.016]],
  flat: [[-0.05, 0.12, 0.7, 0.4, 0.05, 0.034], [0.3, -0.12, -0.5, 0.42, 0.055, 0.03], [0.42, 0.36, 0.3, 0.36, 0.04, 0.026], [-0.12, -0.34, 1.0, 0.24, 0.045, 0.026], [0.78, 0.1, 1.2, 0.3, 0.045, 0.022], [0.12, 0.44, 0.9, 0.2, 0.034, 0.02], [0.7, -0.38, 0.2, 0.26, 0.04, 0.02]] };
/** height of the top edge at the belly for a cover value */
export const blanketEdge = (cover: number) => lerp(0.2, 0.58, clamp01(cover));

/** what lies under the cloth: legs, a sleeper, the waist of a sitter */
const under = (m: BlanketMode, c: number, breath: number, x: number, z: number) => { if (m === "flat") return 0.02 * gauss((x - 0.1) / 0.5) * gauss(z / 0.4);
  if (m === "big") { const a = (0.555 + 0.012 * breath) * smooth((x + 0.72) / 0.2) * (1 - 0.2 * smooth((x - 0.42) / 0.18)) * (1 - smooth((x - 0.88) / 0.14)) + 0.055 * gauss((x - 0.18) / 0.3), toe = 0.06 * gauss((x - 0.87) / 0.08); return (a + toe) * Math.exp(-Math.pow(Math.abs(z) / (0.33 + 0.03 * smooth((x + 0.35) / 0.4) + 0.015 * Math.sin(x * 9)), 1.9)); } // measured with h25-lying-outline.mjs brick_bed
  if (m === "sleep") { // the measured outline of the lying figure plus two fingers of air: chest, the arm on the belly, legs, toes. The sides fall close to the body, so the edge lies on the chest and is no tunnel
    const a = (0.365 + 0.01 * breath) * smooth((x + 0.7) / 0.2) * (1 - 0.15 * smooth((x - 0.04) / 0.16)) * (1 - smooth((x - 0.54) / 0.2)) + 0.075 * gauss((x + 0.03) / 0.13), toe = 0.1 * gauss((x - 0.45) / 0.09); return (a + toe) * Math.exp(-Math.pow(Math.abs(z) / (0.265 + 0.045 * smooth((x + 0.35) / 0.4) + 0.015 * Math.sin(x * 9)), 1.75)); }
  const legs = (0.24 * smooth((x + 0.56) / 0.2) * (1 - 0.4 * smooth((x + 0.06) / 0.3)) * (1 - smooth((x - 0.22) / 0.2)) + 0.055 * gauss((x + 0.1) / 0.14) + 0.06 * gauss((x - 0.23) / 0.08)) * Math.exp(-Math.pow(Math.abs(z) / 0.29, 2.1));
  const X = (x - sit) / rx, Z = z / rz, r0 = Math.hypot(X, Z), a = Math.atan2(Z, X), cs = r0 > 1e-6 ? X / r0 : 1, sn = r0 > 1e-6 ? Z / r0 : 0, on = smooth((r0 - 1) / 0.25) * (1 - smooth((r0 - 1.55) / 0.9));
  const r = r0 * (1 + on * (0.075 * Math.sin(a * 6 + 0.7 + 0.6 * Math.sin(a * 2)) + 0.04 * Math.sin(a * 11 + 2))), v = clamp01((r - 1) / (1.05 + (0.5 + 1.1 * c) * Math.max(0, cs))), p = lerp(Math.pow(1 - v, 1.5), 1 - smooth(v), 0.5);
  return smax(legs, blanketEdge(c) * lerp(0.62, 1, smooth((sn + 1) / 1.1)) * p * (1 + 0.035 * Math.sin(a * 3 + 1.2)), 0.16); };

/** flat cloth -> bed */
export const drape = (m: BlanketMode, c: number, breath: number, x: number, s: number): V3 => { const sd = s < 0 ? -1 : 1, over = Math.max(0, Math.abs(s) - hw), k = smooth(over / 0.09), hang = Math.max(0, over - 0.05), z0 = sd * Math.min(Math.abs(s), hw);
  let h = under(m, c, breath, x, z0) + 0.007 * Math.sin(x * 8.3 + s * 5.1) + 0.006 * Math.sin(x * 4.1 - s * 11.7 + 1.2); for (const [fx, fs, dir, len, wd, up] of FOLDS[m]) { const dx = x - fx, ds = s - fs, l = (dx * Math.cos(dir) + ds * Math.sin(dir)) / len, q = (-dx * Math.sin(dir) + ds * Math.cos(dir)) / wd; if (Math.abs(q) < 3 && Math.abs(l) < 2) h += up * Math.exp(-q * q - l * l * l * l); }
  const pleat = (0.02 * Math.sin(x * 11.5 + 0.9 * Math.sin(x * 3.4) + sd * 1.3) + 0.009 * Math.sin(x * 23 + 2)) * Math.min(1, hang / 0.12);
  return [x + 0.012 * pleat * 20 * Math.min(1, hang / 0.2), (h + 0.034) * (1 - k) - 0.02 * k - hang * 0.98, z0 + sd * (0.072 * k + pleat + 0.016 * smooth((hang - 0.17) / 0.1))]; };

// ---------- the outline: top edge (inner) and hem (outer) of the flat cloth, point by point, with the number of steps between two points ----------
type Row = [P2, P2, number]; const mirror = (r: Row[]): Row[] => r.slice(0, -1).reverse().map(([a, b], i, l) => [[a[0], -a[1]], [b[0], -b[1]], i === 0 ? r[r.length - 2][2] : r[r.length - 2 - i]?.[2] ?? l[0][2]] as Row);
const HALF: Record<Exclude<BlanketMode, "big">, Row[]> = {
  sit: [[[-0.7, s1], [-0.6, s1], 14], [[-0.755, 0.7], [-0.55, s1], 14], [[-0.785, 0.55], [-0.49, s1], 12], [[-0.765, 0.42], [-0.42, s1], 14], [[-0.68, 0.325], [-0.3, s1], 16], [[-0.52, 0.3], [-0.04, s1], 18], [[-0.35, 0.262], [0.46, s1], 20], [[-0.262, 0.15], [x1, s1], 20], [[-0.236, 0], [x1, 0], 20]],
  sleep: [[[-0.2, s1], [x1, s1], 14], [[-0.225, 0.72], [x1, 0.72], 16], [[-0.27, 0.57], [x1, 0.57], 12], [[-0.335, 0.4], [x1, 0.4], 14], [[-0.375, 0.2], [x1, 0.2], 16], [[-0.36, 0], [x1, 0], 16]],
  flat: [[[-0.3, s1], [x1, s1], 14], [[-0.36, 0.72], [x1, 0.72], 16], [[-0.43, 0.57], [x1, 0.57], 12], [[-0.45, 0.36], [x1, 0.36], 14], [[-0.4, 0.16], [x1, 0.16], 14], [[-0.42, 0], [x1, 0], 14]] };
const cat = (a: number, b: number, c: number, d: number, u: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
/** where the top edge of the big blanket lies: middle of the bed, along the bed */
export const bigEdge = (cover: number) => lerp(0.16, -0.33, clamp01(cover));
const bigHalf = (c: number): Row[] => { const e = bigEdge(c); return HALF.sleep.map(([[x, s], o, n]) => [[e + (x + 0.36) * 0.9, s], o, n] as Row); };
const outline = (m: BlanketMode, c: number) => { const half = m === "big" ? bigHalf(c) : HALF[m], R = [...half, ...mirror(half)], inn: P2[] = [], out: P2[] = []; for (let i = 0; i < R.length - 1; i++) { const n = R[i][2], A = R[Math.max(0, i - 1)][0], B = R[i][0], C = R[i + 1][0], D = R[Math.min(R.length - 1, i + 2)][0]; for (let j = 0; j < n + (i === R.length - 2 ? 1 : 0); j++) { const u = j / n; inn.push([cat(A[0], B[0], C[0], D[0], u), cat(A[1], B[1], C[1], D[1], u)]); out.push([lerp(R[i][1][0], R[i + 1][1][0], u), lerp(R[i][1][1], R[i + 1][1][1], u)]); } }
  const hem = (p: P2): P2 => (Math.abs(p[1]) > s1 - 0.02 ? [p[0], p[1] + Math.sign(p[1]) * (0.014 * Math.sin(p[0] * 6 + 1) + 0.007 * Math.sin(p[0] * 15))] : p); return { inn: inn.map((p, i) => (i === 0 || i === inn.length - 1 ? hem(p) : p)), out: out.map(hem) }; };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export type BlanketMesh = { pos: number[]; uv: number[]; col: number[]; idx: number[]; cols: number; rows: number };
/** plain arrays (no three.js), so a check can read them */
export const blanketMesh = (m: BlanketMode, cover = 0, breath = 0): { sheet: BlanketMesh; fold: BlanketMesh } => { const { inn, out } = outline(m, cover), NW = inn.length, NV = 60, F = (x: number, s: number) => drape(m, cover, breath, x, s), E = 0.012;
  const S: BlanketMesh = { pos: [], uv: [], col: [], idx: [], cols: NW, rows: NV + 1 }, T: BlanketMesh = { pos: [], uv: [], col: [], idx: [], cols: NW, rows: 0 };
  // direction from the edge into the cloth, in the flat cloth
  const nor = inn.map((_, i): P2 => { const a = inn[Math.max(0, i - 2)], b = inn[Math.min(NW - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const width = inn.map((_, i) => (m === "flat" ? 0.17 : m === "sleep" || m === "big" ? 0.125 : 0.088) * (1 + 0.1 * Math.sin(i * 0.11 + 1) + 0.05 * Math.sin(i * 0.29)));
  for (let j = 0; j <= NV; j++) for (let i = 0; i < NW; i++) { const v = Math.pow(j / NV, m === "sit" ? 1.15 : 1), x = lerp(inn[i][0], out[i][0], v), s = lerp(inn[i][1], out[i][1], v), p = F(x, s); S.pos.push(...p);
    const top = Math.abs(s) < hw ? p[1] : 0; S.uv.push(x / 0.95, (s - Math.tanh(s / 0.35) * Math.max(0, top) * 0.45) / 0.95);
    // painted depth: valleys darker, ridges lighter, a soft shadow under the turned-back edge, darker towards the hem
    const g = 0.055, bend = Math.abs(s) < hw - 0.03 ? (F(x + g, s)[1] + F(x - g, s)[1] + F(x, s + g)[1] + F(x, s - g)[1]) / 4 - p[1] : 0, d = (x - inn[i][0]) * nor[i][0] + (s - inn[i][1]) * nor[i][1], q = (d - width[i] * 0.55) / 0.1, sh = q > 0 && q < 1 ? 0.3 * (1 - smooth(q)) : q <= 0 ? 0.3 : 0, hang = clamp01((Math.abs(s) - hw) / 0.3);
    const k = clamp01(1 - Math.max(0, bend) * 9) * (1 - sh) * (1 - 0.16 * hang) + Math.min(0.1, Math.max(0, -bend) * 5); S.col.push(k, k * lerp(0.94, 1, clamp01(k)), k * lerp(0.98, 1, clamp01(k))); }
  // the turned-back edge: half a circle round the rim, then flat on the sheet, then down to its own hem
  const RIM = 7, LIE = 12, LIP = 3; T.rows = RIM + LIE + LIP + 1; const grid: { p: V3; r: number }[][] = [];
  for (let i = 0; i < NW; i++) { const [ax, as] = inn[i], [nx, ns] = nor[i], w = width[i], at = (d: number): V3 => F(ax + nx * d, as + ns * d), D = [0], St = 0.006; let last = at(0); while (D.length < 60 && D[D.length - 1] < w) { const p = at(D.length * St); D.push(D[D.length - 1] + len3(sub(p, last))); last = p; } // arc length along the draped cloth: the strip keeps its width on a steep slope
    const plan = (arc: number) => { let q = 1; while (q < D.length - 1 && D[q] < arc) q++; const a = D[q - 1], b = D[q]; return (q - 1 + clamp01((arc - a) / Math.max(1e-6, b - a))) * St; };
    const up = (d: number): V3 => { const x = ax + nx * d, s = as + ns * d, dx = sub(F(x + E, s), F(x - E, s)), dz = sub(F(x, s + E), F(x, s - E)), n: V3 = [dz[1] * dx[2] - dz[2] * dx[1], dz[2] * dx[0] - dz[0] * dx[2], dz[0] * dx[1] - dz[1] * dx[0]], l = len3(n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
    const row: { p: V3; r: number }[] = [], P0 = at(0), N0 = up(0), tan = sub(at(0.02), P0), tl = len3(tan) || 1;
    for (let j = 0; j <= RIM; j++) { const f = (j / RIM) * Math.PI, b = -Math.sin(f) * thick * 0.5, o = (1 - Math.cos(f)) * thick * 0.5; row.push({ p: [0, 1, 2].map((q) => P0[q] + (tan[q] / tl) * b + N0[q] * o) as V3, r: 0.04 * (j / RIM) }); }
    for (let j = 1; j <= LIE + LIP; j++) { const u = j <= LIE ? (j / LIE) * 0.95 : 0.95 + 0.05 * ((j - LIE) / LIP), d = plan(u * w), p = at(d), n = up(d), puff = thick * (1 + 0.3 * Math.sin(u * Math.PI)), o = j <= LIE ? puff : puff * Math.sqrt(Math.max(0, 1 - ((j - LIE) / LIP) ** 2)) + 0.002; row.push({ p: [0, 1, 2].map((q) => p[q] + n[q] * o) as V3, r: 0.04 + 0.96 * u }); }
    grid.push(row); }
  let run = 0; const L = grid.map((r, i) => (i ? (run += len3(sub(r[RIM].p, grid[i - 1][RIM].p))) : 0));
  for (let j = 0; j < T.rows; j++) for (let i = 0; i < NW; i++) { const g = grid[i][j]; T.pos.push(...g.p); T.uv.push(L[i] / 0.4, g.r); const k = j > RIM + LIE ? 0.86 : lerp(0.92, 1.04, Math.sin(Math.min(1, g.r) * Math.PI)); T.col.push(k, k, k); }
  for (const M of [S, T]) for (let j = 0; j < M.rows - 1; j++) for (let i = 0; i < NW - 1; i++) { const p = j * NW + i, q = p + NW; M.idx.push(p, q, p + 1, p + 1, q, q + 1); }
  return { sheet: S, fold: T }; };
const toGeo = (m: BlanketMesh) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(m.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(m.col, 3)); g.setIndex(m.idx); g.computeVertexNormals(); return g; };
const CACHE = new Map<string, { sheet: THREE.BufferGeometry; fold: THREE.BufferGeometry }>();
/** three.js geometry; the last 40 shapes stay ready (a blanket that is pulled up is a new shape every frame) */
export const blanketGeo = (m: BlanketMode, cover: number, breath: number) => { const c = Math.round(clamp01(cover) * 100) / 100, b = Math.round(breath * 6) / 6, key = `${m}|${c}|${b}`; let g = CACHE.get(key); if (!g) { const q = blanketMesh(m, c, b); g = { sheet: toGeo(q.sheet), fold: toGeo(q.fold) }; if (CACHE.size > 40) { const k = CACHE.keys().next().value as string, o = CACHE.get(k)!; o.sheet.dispose(); o.fold.dispose(); CACHE.delete(k); } CACHE.set(key, g); } return g; };
