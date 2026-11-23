// v8.1 SEA KIT (first used in videos/FloodedShip.tsx). Logged in rules/ACTION-LIBRARY.md.
// Ocean: animated faceted toon sea (Sea + seaH/seaPose for bobbing), cut-away front face of the water (SeaCut), WaterJet, Bubbles, Rock, Bolt.
// Ship: lofted passenger-ferry hull with painted bands + portholes + ink outline, superstructure, bridge, funnel, lifeboats, nav lights;
//       roll / pitch / sink about the waterline; `cut` = transverse cross-section at local z (compartments + water that stays world-level).
// Bridge + damage control: Clinometer (list gauge), BigLever (switch under a flip cover), ValveWheel, Helm, Telegraph, DamageBoard.
// Rescue: Lifeboat (open boat with seats), Davit. Section math: compFill() = water polygon in a compartment for a fill fraction at any roll.
// Ship local frame: x across (port = -x), y up (keel y = 0), z along (bow = -z). Camera at +z looking -z => port is screen-left.
// Positive roll = list to PORT (left side down).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { Box, Cyl, Ball, INK } from "./toon";
import { V3, clamp, lerp } from "./kit";
import { staticTex, GlowS, Ring } from "./extra2";

const PI = Math.PI;
const W8 = "#1e1714";
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
type P2 = [number, number];

/* =============================== ocean =============================== */
export type Waves = { amp: number; len: number; speed?: number; dir?: number };
// sea surface height at (x, z) and time t (sum of 3 dispersive sines + crest sharpening)
export const seaH = (x: number, z: number, t: number, W: Waves) => {
  const s = W.speed ?? 1, d = W.dir ?? 0.35, L = W.len, k1 = (2 * PI) / L, k2 = (2 * PI) / (L * 0.61), k3 = (2 * PI) / (L * 0.27);
  const w = (k: number) => Math.sqrt(9.8 * k) * 0.55 * s;
  const u1 = x * Math.cos(d) + z * Math.sin(d), u2 = x * Math.cos(d + 0.9) + z * Math.sin(d + 0.9), u3 = x * Math.cos(d - 0.7) + z * Math.sin(d - 0.7);
  const h = 0.62 * Math.sin(k1 * u1 - w(k1) * t) + 0.38 * Math.sin(k2 * u2 - w(k2) * t + 1.7) + 0.14 * Math.sin(k3 * u3 - w(k3) * t + 4.1);
  return W.amp * (h + 0.22 * Math.max(0, h) * Math.max(0, h));
};
// height + pitch/roll of a floating body of size [len, beam] at (x, z), yaw 0 (bow -z)
export const seaPose = (x: number, z: number, t: number, W: Waves, len = 4, beam = 2) => {
  const y = seaH(x, z, t, W), zf = seaH(x, z - len / 2, t, W), zb = seaH(x, z + len / 2, t, W), xl = seaH(x - beam / 2, z, t, W), xr = seaH(x + beam / 2, z, t, W);
  return { y, pitch: Math.atan2(zf - zb, len) * 0.8, roll: Math.atan2(xl - xr, beam) * 0.8 };
};
const dense = (u: number, a: number, b: number, f: number, p: number) => { const s = clamp((f - a) / (b - a), 0.001, 0.999); return u < s ? f - (f - a) * Math.pow((s - u) / s, p) : f + (b - f) * Math.pow((u - s) / (1 - s), p); };
const col3 = (h: string) => new THREE.Color(h);
// faceted toon sea: grid denser around `focus`; vertex colours deep -> crest -> foam on peaks
export const Sea: React.FC<{ t: number; W: Waves; x: P2; z: P2; focus?: P2; n?: P2; deep?: string; crest?: string; foam?: string; y?: number; p?: number }> = ({ t, W, x, z, focus, n = [80, 80], deep = "#1b4f8a", crest = "#3f8fd0", foam = "#e8f6ff", y = 0, p = 1.9 }) => {
  const fx = focus ? focus[0] : (x[0] + x[1]) / 2, fz = focus ? focus[1] : (z[0] + z[1]) / 2;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), nx = n[0], nz = n[1], pos: number[] = [], idx: number[] = [], cols: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { pos.push(dense(i / nx, x[0], x[1], fx, p), 0, dense(j / nz, z[0], z[1], fz, p)); cols.push(0, 0, 0); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); return g;
  }, [x[0], x[1], z[0], z[1], fx, fz, n[0], n[1], p]);
  const cD = col3(deep), cC = col3(crest), cF = col3(foam), tmp = new THREE.Color();
  const pa = geo.attributes.position as THREE.BufferAttribute, ca = geo.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < pa.count; i++) { const px = pa.getX(i), pz = pa.getZ(i), h = seaH(px, pz, t, W); pa.setY(i, y + h);
    const k = clamp(h / (W.amp * 1.25) * 0.5 + 0.5); tmp.copy(cD).lerp(cC, k); if (k > 0.8) tmp.lerp(cF, clamp((k - 0.8) / 0.2) * 0.85); ca.setXYZ(i, tmp.r, tmp.g, tmp.b); }
  pa.needsUpdate = true; ca.needsUpdate = true; geo.computeBoundingSphere();
  return <mesh geometry={geo}><meshPhongMaterial vertexColors flatShading shininess={60} specular={"#5a6a80"} /></mesh>;
};
// cut-away front face of the sea at z = zf: translucent water body (top edge follows the waves) + white foam lip
// axis "z" (default): face in the plane z = zf spanning x (camera at +z); axis "x": face in the plane x = zf spanning z (= the `x` range), camera on the `toward` side
export const SeaCut: React.FC<{ t: number; W: Waves; x: P2; zf: number; depth: number; y?: number; top?: string; bottom?: string; o?: number; n?: number; axis?: "z" | "x"; toward?: 1 | -1 }> = ({ t, W, x, zf, depth, y = 0, top = "rgba(70,170,225,1)", bottom = "rgba(8,24,70,1)", o = 0.62, n = 120, axis = "z", toward = 1 }) => {
  const { geo, lip } = useMemo(() => {
    const mk = () => { const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { pos.push(0, 0, 0, 0, 0, 0); uv.push(i / n, 1, i / n, 0); } for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
    return { geo: mk(), lip: mk() };
  }, [n]);
  const tex = staticTex(`seacut|${top}|${bottom}`, [8, 256], (c, Wd, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(0.35, bottom.replace(",1)", ",.9)")); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, Wd, H); });
  const pa = geo.attributes.position as THREE.BufferAttribute, la = lip.attributes.position as THREE.BufferAttribute;
  const P = (u: number, yy: number, off: number): V3 => (axis === "z" ? [u, yy, zf + off * toward] : [zf + off * toward, yy, u]);
  for (let i = 0; i <= n; i++) { const u = lerp(x[0], x[1], i / n), h = y + (axis === "z" ? seaH(u, zf, t, W) : seaH(zf, u, t, W)); pa.setXYZ(i * 2, ...P(u, h, 0)); pa.setXYZ(i * 2 + 1, ...P(u, y - depth, 0)); la.setXYZ(i * 2, ...P(u, h + 0.04, 0.02)); la.setXYZ(i * 2 + 1, ...P(u, h - 0.16, 0.02)); }
  pa.needsUpdate = true; la.needsUpdate = true; geo.computeBoundingSphere(); lip.computeBoundingSphere();
  return (<group>
    <mesh geometry={geo} renderOrder={2}><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={lip} renderOrder={3}><meshBasicMaterial color="#eef9ff" side={THREE.DoubleSide} /></mesh>
  </group>);
};
// water jet / torrent: an expanding foamy cone from p along dir with gravity droop; streak core + blue sheath + foam puffs along it + splash at the end
const jetTex = () => staticTex("jet82", [128, 256], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 44; i++) { const x = ((i * 37) % 128), y = ((i * 97) % 256), L = 30 + (i % 5) * 22; c.strokeStyle = i % 3 ? "rgba(255,255,255,.95)" : "rgba(150,215,255,.95)"; c.lineWidth = 4 + (i % 4) * 3; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(i) * 4, y + L); c.stroke(); if (y + L > H) { c.beginPath(); c.moveTo(x, y - H); c.lineTo(x + Math.sin(i) * 4, y - H + L); c.stroke(); } } });
const foamTex = () => staticTex("foam82", [128, 128], (c, W, H) => { c.clearRect(0, 0, W, H); const blob = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }; c.fillStyle = "rgba(255,255,255,.96)"; blob(64, 70, 34); blob(40, 58, 24); blob(90, 56, 22); blob(60, 40, 22); c.strokeStyle = "rgba(120,190,240,.9)"; c.lineWidth = 4; c.beginPath(); c.arc(64, 74, 30, 0.2, 2.9); c.stroke(); });
export const WaterJet: React.FC<{ p: V3; dir: V3; len: number; r?: number; t: number; k?: number; color?: string; spray?: boolean; arc?: number; spread?: number }> = ({ p, dir, len, r = 0.35, t, k = 1, color = "#8fd0ff", spray = true, arc = 0.35, spread = 2.2 }) => {
  const base = jetTex(); const tex = useMemo(() => { const x = base.clone(); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.needsUpdate = true; return x; }, [base]);
  if (k <= 0.01) return null; const L = len * k; tex.offset.set(t * 0.3, -t * 3.2); tex.repeat.set(1.5, L / 2.0);
  const d = new THREE.Vector3(...dir).normalize(), segs = 8, pts: V3[] = [], ft = foamTex();
  for (let i = 0; i <= segs; i++) { const u = i / segs; pts.push([p[0] + d.x * L * u, p[1] + d.y * L * u - arc * L * u * u, p[2] + d.z * L * u]); }
  const rad = (i: number) => r * (1 + (spread - 1) * (i / segs)) * (1 + 0.08 * Math.sin(t * 23 + i * 2.1));
  return (<group>{pts.slice(0, -1).map((a, i) => { const b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    return <group key={i} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}><mesh><cylinderGeometry args={[rad(i + 1) * 1.15, rad(i) * 1.15, l * 1.08, 16, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.38} depthWrite={false} side={THREE.DoubleSide} /></mesh><mesh><cylinderGeometry args={[rad(i + 1), rad(i), l * 1.08, 16, 1, true]} /><meshBasicMaterial map={tex} transparent opacity={0.88} depthWrite={false} side={THREE.DoubleSide} /></mesh></group>; })}
    {Array.from({ length: 8 }, (_, i) => { const u = ((t * 1.6 + i * 0.125) % 1), j = Math.min(segs - 1, Math.floor(u * segs)), w = u * segs - j, a = pts[j], b = pts[j + 1], pp: V3 = [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)], rr = rad(j) * (0.9 + 0.5 * Math.sin(i * 3.3));
      return <FacingTex key={"f" + i} p={[pp[0] + Math.sin(i * 5.1) * rr * 0.4, pp[1] + Math.cos(i * 2.7) * rr * 0.4, pp[2] + Math.sin(i * 1.9) * rr * 0.4]} s={rr * 0.9} tex={ft} o={0.9} />; })}
    {spray ? Array.from({ length: 9 }, (_, i) => { const e = pts[segs], u = (t * 2.2 + i * 0.111) % 1; return <FacingTex key={i} p={[e[0] + Math.sin(i * 9.1) * r * 3 * u, e[1] + Math.abs(Math.cos(i * 4.3)) * r * 3 * u, e[2] + Math.sin(i * 3.7) * r * 2 * u]} s={r * (0.9 + u * 1.8)} tex={ft} o={0.95 * (1 - u)} />; }) : null}
  </group>);
};
// rising bubble sprites (underwater)
export const Bubbles: React.FC<{ t: number; c: V3; area: V3; n?: number; r?: number; rise?: number; o?: number }> = ({ t, c, area, n = 16, r = 0.12, rise = 0.5, o = 0.8 }) => {
  const tex = staticTex("bubble81", [64, 64], (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = "rgba(230,248,255,.95)"; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 5, 0, 7); g.stroke(); g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(W * 0.38, H * 0.36, 6, 0, 7); g.fill(); });
  return (<group position={c}>{Array.from({ length: n }, (_, i) => { const u = (t * rise * (0.7 + (i % 4) * 0.15) + i * 0.173) % 1, x = Math.sin(i * 12.9) * area[0] / 2 + Math.sin(t * 3 + i) * 0.08, z = Math.cos(i * 7.7) * area[2] / 2;
    return <FacingTex key={i} p={[x, u * area[1], z]} s={r * (0.6 + (i % 3) * 0.35)} tex={tex} o={o * Math.sin(u * PI)} />; })}</group>);
};
const FacingTex: React.FC<{ p: V3; s: number; tex: THREE.Texture; o?: number }> = ({ p, s, tex, o = 1 }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Mesh>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.01) return null;
  return <mesh ref={ref} position={p}><planeGeometry args={[s * 2, s * 2]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} /></mesh>;
};
// jagged underwater rock (faceted, toon, inked silhouette)
export const Rock: React.FC<{ p: V3; s?: V3; rot?: V3; color?: string; seed?: number }> = ({ p, s = [4, 6, 4], rot = [0, 0, 0], color = "#5a5466", seed = 3 }) => {
  const geo = useMemo(() => { const g = new THREE.IcosahedronGeometry(1, 1); const a = g.attributes.position as THREE.BufferAttribute; const key = new Map<string, number>();
    for (let i = 0; i < a.count; i++) { const k = `${a.getX(i).toFixed(3)},${a.getY(i).toFixed(3)},${a.getZ(i).toFixed(3)}`; let f = key.get(k); if (f === undefined) { f = 0.78 + 0.4 * Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453 % 1); key.set(k, f); } a.setXYZ(i, a.getX(i) * f, a.getY(i) * f * (a.getY(i) > 0 ? 1.25 : 1), a.getZ(i) * f); }
    g.computeVertexNormals(); return g; }, [seed]);
  return <group position={p} rotation={rot} scale={s}><mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} /></mesh><Outline geo={geo} thick={0.03} /></group>;
};
// inverted-hull ink outline for any (smooth-normal) geometry
const outlineMat = (thick: number, color: string) => new THREE.ShaderMaterial({ uniforms: { thick: { value: thick }, color: { value: new THREE.Color(color) } }, side: THREE.BackSide,
  vertexShader: "uniform float thick; void main(){ vec3 p = position + normalize(normal) * thick; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
  fragmentShader: "uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }" });
export const Outline: React.FC<{ geo: THREE.BufferGeometry; thick?: number; color?: string }> = ({ geo, thick = 0.06, color = W8 }) => { const m = useMemo(() => outlineMat(thick, color), [thick, color]); return <mesh geometry={geo} material={m} />; };
// polyline / segment ink lines (fat lines in px)
export const InkLine: React.FC<{ pts: V3[]; w?: number; color?: string; closed?: boolean; segs?: boolean }> = ({ pts, w = 3, color = W8, closed, segs }) => {
  const { size } = useThree();
  const obj = useMemo(() => { const arr: number[] = []; if (segs) pts.forEach((q) => arr.push(...q)); else for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; arr.push(...a, ...b); }
    const g = new LineSegmentsGeometry(); g.setPositions(arr); return new LineSegments2(g, new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: w, resolution: new THREE.Vector2(size.width, size.height) })); }, [JSON.stringify(pts), w, color, size, closed, segs]);
  return <primitive object={obj} />;
};
// lightning bolt (additive, cached) — show for a few frames around a flash
export const Bolt: React.FC<{ p: V3; s?: [number, number]; o?: number; seed?: number }> = ({ p, s = [6, 16], o = 1, seed = 1 }) => {
  const tex = staticTex("bolt81|" + seed, [120, 320], (c, W, H) => { c.clearRect(0, 0, W, H); const rnd = (i: number) => { const x = Math.sin(i * 91.7 + seed * 13.1) * 4375.5453; return x - Math.floor(x); };
    const path = () => { c.beginPath(); let x = W * 0.55, y = 0; c.moveTo(x, y); for (let i = 1; i <= 7; i++) { x = W * (0.25 + rnd(i) * 0.5); y = H * i / 7; c.lineTo(x, y); } };
    c.shadowColor = "#bcd4ff"; c.shadowBlur = 22; c.strokeStyle = "rgba(200,220,255,.7)"; c.lineWidth = 16; c.lineJoin = "round"; path(); c.stroke(); c.shadowBlur = 0; c.strokeStyle = "#ffffff"; c.lineWidth = 6; path(); c.stroke(); });
  if (o <= 0.01) return null;
  return <mesh position={p}><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>;
};

/* =============================== ship hull (loft) =============================== */
export type ShipDims = { L: number; B: number; D: number; wl: number /* waterline height as a fraction of D */ };
export const FERRY: ShipDims = { L: 120, B: 22, D: 12, wl: 0.45 };
const PROF: P2[] = [[1, 1], [1, 0.42], [0.985, 0.24], [0.945, 0.12], [0.84, 0.05], [0.62, 0.012], [0.32, 0], [0, 0]]; // (x/b, y/D) deck edge -> keel centre
// half-beam fraction at station zn (-1 bow .. 1 stern) and height yn (raked stem, bluff stern)
const beamK = (zn: number, yn: number) => { const zs = -1 + 0.16 * Math.pow(1 - yn, 1.2); if (zn <= zs) return 0; const sh = -0.42; let k = zn < sh ? Math.sqrt(1 - Math.pow((sh - zn) / (sh - zs), 2)) : 1; if (zn > 0.72) k *= 1 - 0.14 * Math.pow((zn - 0.72) / 0.28, 2); return clamp(k); };
export const hullHalfBeam = (S: ShipDims, z: number, y: number) => { const yn = clamp(y / S.D), zn = (2 * z) / S.L; let px = 1; for (let i = 0; i < PROF.length - 1; i++) { const a = PROF[i], b = PROF[i + 1]; if (yn <= a[1] && yn >= b[1]) { px = lerp(b[0], a[0], (yn - b[1]) / Math.max(1e-6, a[1] - b[1])); break; } } return (S.B / 2) * px * beamK(zn, yn); };
const hullGeo = (S: ShipDims, zCut?: number) => {
  const N = 44, ring: P2[] = [...PROF, ...PROF.slice(0, -1).reverse().map(([x, y]) => [-x, y] as P2)], M = ring.length; // right deck edge -> keel -> left deck edge
  const z1 = zCut !== undefined ? Math.min(S.L / 2, zCut) : S.L / 2, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const z = lerp(-S.L / 2, z1, i / N), zn = (2 * z) / S.L;
    for (let j = 0; j < M; j++) { const [xn, yn] = ring[j], k = beamK(zn, yn); pos.push((xn * S.B / 2) * k, yn * S.D, z); uv.push((z + S.L / 2) / S.L, yn); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + 1, c = a + M, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const profileShape = (S: ShipDims, z: number) => { const sh = new THREE.Shape(); const n = 24; const pts: P2[] = []; for (let i = 0; i <= n; i++) { const y = S.D * (1 - i / n); pts.push([hullHalfBeam(S, z, y), y]); } const all = [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y] as P2)]; all.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); return sh; };
const deckShape = (S: ShipDims, z1: number) => { const sh = new THREE.Shape(), n = 40, L: P2[] = []; for (let i = 0; i <= n; i++) { const z = lerp(-S.L / 2, z1, i / n); L.push([hullHalfBeam(S, z, S.D - 0.001), z]); } [...L, ...L.slice().reverse().map(([x, z]) => [-x, z] as P2)].forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath(); return sh; };
// painted hull sides: antifouling red, white boot-top at the design waterline, navy topsides, white sheer stripe, porthole row
const hullTex = (S: ShipDims, top: string, bot: string, lit: number) => staticTex(`hull81|${top}|${bot}|${S.wl}|${lit}`, [2048, 256], (c, W, H) => {
  const Y = (yn: number) => H * (1 - yn); c.fillStyle = top; c.fillRect(0, 0, W, H); c.fillStyle = bot; c.fillRect(0, Y(S.wl - 0.03), W, H); c.fillStyle = "#f4f1e8"; c.fillRect(0, Y(S.wl + 0.035), W, Y(S.wl - 0.03) - Y(S.wl + 0.035));
  c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, Y(S.wl - 0.03), W, 4); c.fillStyle = "#f4f1e8"; c.fillRect(0, Y(0.94), W, Y(0.9) - Y(0.94));
  for (let i = 0; i < 46; i++) { const x = W * (0.16 + 0.7 * i / 45), y = Y(0.76), on = ((i * 7) % 10) / 10 < lit; c.fillStyle = "#e9edf5"; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = on ? "#ffd770" : "#26325a"; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  c.fillStyle = "rgba(255,255,255,.75)"; for (const u of [0.04, 0.96]) for (let k = 0; k < 6; k++) c.fillRect(W * u - 8, Y(0.08 + k * 0.08), 16, 4);
  c.fillStyle = "rgba(255,255,255,.07)"; for (let x = 0; x < W; x += 64) c.fillRect(x, 0, 2, H); // plate seams
});
// section drawing of the cut face (hull shell, double bottom, port/stbd holds, tween deck, optional breach + valves)
export type Comp = { x: P2; y: P2 }; // compartment rectangle in section coords
export const holds = (S: ShipDims): { port: Comp; stbd: Comp; db: number; tw: number } => { const db = S.D * 0.13, tw = S.D * 0.6, b = S.B / 2; return { port: { x: [-b * 0.9, -0.35], y: [db, tw] }, stbd: { x: [0.35, b * 0.9], y: [db, tw] }, db, tw }; };
const sectionTex = (S: ShipDims, z: number, breach: boolean, valves: boolean) => staticTex(`sect81|${S.L}|${S.B}|${S.D}|${z}|${breach}|${valves}`, [1100, 600], (c, W, H) => {
  const ppu = Math.min(W / S.B, H / S.D), X = (x: number) => W / 2 + x * ppu, Y = (y: number) => H - y * ppu, hb = (y: number) => hullHalfBeam(S, z, y), H0 = holds(S);
  const outline = () => { c.beginPath(); for (let i = 0; i <= 30; i++) { const y = S.D * (1 - i / 30); c.lineTo(X(hb(y)), Y(y)); } for (let i = 30; i >= 0; i--) { const y = S.D * (1 - i / 30); c.lineTo(X(-hb(y)), Y(y)); } c.closePath(); };
  c.clearRect(0, 0, W, H); c.save(); outline(); c.clip();
  c.fillStyle = "#6b7590"; c.fillRect(0, 0, W, H); // steel
  c.fillStyle = "#2a3044"; c.fillRect(0, 0, W, H); c.restore();
  // shell plating band (thick) + double bottom with floors
  c.save(); outline(); c.clip(); c.strokeStyle = "#8a94ae"; c.lineWidth = 0.32 * ppu * 2; outline(); c.stroke();
  c.fillStyle = "#59627c"; c.fillRect(0, Y(H0.db), W, H0.db * ppu); c.strokeStyle = W8; c.lineWidth = 5; for (let x = -S.B / 2; x < S.B / 2; x += 1.6) { c.beginPath(); c.moveTo(X(x), Y(H0.db)); c.lineTo(X(x), H); c.stroke(); }
  c.beginPath(); c.moveTo(0, Y(H0.db)); c.lineTo(W, Y(H0.db)); c.stroke();
  // holds: ribs + rivets
  for (const cp of [H0.port, H0.stbd]) { c.fillStyle = "#323a52"; c.fillRect(X(cp.x[0]), Y(cp.y[1]), (cp.x[1] - cp.x[0]) * ppu, (cp.y[1] - cp.y[0]) * ppu); c.strokeStyle = "rgba(255,255,255,.06)"; c.lineWidth = 6; for (let y = cp.y[0] + 0.8; y < cp.y[1]; y += 1.2) { c.beginPath(); c.moveTo(X(cp.x[0]), Y(y)); c.lineTo(X(cp.x[1]), Y(y)); c.stroke(); } c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(X(cp.x[0]), Y(cp.y[1]), (cp.x[1] - cp.x[0]) * ppu, (cp.y[1] - cp.y[0]) * ppu); }
  // centreline bulkhead + tween deck + upper deck spaces (cabins)
  c.fillStyle = "#7c86a2"; c.fillRect(X(-0.35), Y(H0.tw), 0.7 * ppu, (H0.tw - H0.db) * ppu); c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(X(-0.35), Y(H0.tw), 0.7 * ppu, (H0.tw - H0.db) * ppu);
  c.fillStyle = "#7c86a2"; c.fillRect(0, Y(H0.tw + 0.3), W, 0.3 * ppu); c.strokeRect(-10, Y(H0.tw + 0.3), W + 20, 0.3 * ppu);
  c.fillStyle = "#3b4560"; c.fillRect(0, Y(S.D - 0.3), W, (S.D - 0.3 - H0.tw - 0.3) * ppu);
  for (let x = -S.B / 2 + 2.2; x < S.B / 2 - 1; x += 3.4) { c.fillStyle = "rgba(255,214,140,.25)"; c.fillRect(X(x) + 6, Y(S.D - 0.6), 3.4 * ppu - 12, (S.D - 0.9 - H0.tw - 0.3) * ppu * 0.4); c.strokeStyle = W8; c.lineWidth = 5; c.beginPath(); c.moveTo(X(x), Y(H0.tw + 0.3)); c.lineTo(X(x), Y(S.D - 0.3)); c.stroke(); }
  c.fillStyle = "#7c86a2"; c.fillRect(0, Y(S.D), W, 0.3 * ppu);
  c.restore();
  // outer ink outline
  c.strokeStyle = W8; c.lineWidth = 9; outline(); c.stroke();
  if (breach) { const y0 = S.D * 0.34, x0 = X(-hb(y0)); c.fillStyle = "#0b1226"; c.strokeStyle = W8; c.lineWidth = 6; c.beginPath(); const pts: P2[] = [[0, -38], [26, -22], [18, -6], [40, 6], [22, 20], [30, 40], [4, 30], [-10, 44], [-14, 18], [-30, 8], [-12, -8], [-24, -30]]; pts.forEach(([dx, dy], i) => (i ? c.lineTo(x0 + dx, Y(y0) + dy) : c.moveTo(x0 + dx, Y(y0) + dy))); c.closePath(); c.fill(); c.stroke(); }
  if (valves) for (const x of [S.B / 2 * 0.62, S.B / 2 * 0.8]) { const y = S.D * 0.16; c.fillStyle = "#c8102e"; c.strokeStyle = W8; c.lineWidth = 5; c.beginPath(); c.arc(X(x), Y(y + 0.45), 0.42 * ppu, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(X(x) - 0.42 * ppu, Y(y + 0.45)); c.lineTo(X(x) + 0.42 * ppu, Y(y + 0.45)); c.moveTo(X(x), Y(y + 0.45) - 0.42 * ppu); c.lineTo(X(x), Y(y + 0.45) + 0.42 * ppu); c.stroke(); }
});
// world-level water inside a compartment: polygon (section coords) for fill fraction f at roll r (list to port > 0), pivot = waterline centre
const clipBelow = (poly: P2[], g: (p: P2) => number) => { const out: P2[] = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ga = g(a), gb = g(b); if (ga <= 0) out.push(a); if ((ga <= 0) !== (gb <= 0)) { const u = ga / (ga - gb); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); } } return out; };
const area = (p: P2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
export const compFill = (cp: Comp, f: number, roll: number, pivotY: number) => {
  if (f <= 0.001) return [] as P2[]; const rect: P2[] = [[cp.x[0], cp.y[0]], [cp.x[1], cp.y[0]], [cp.x[1], cp.y[1]], [cp.x[0], cp.y[1]]];
  const wy = (p: P2) => p[0] * Math.sin(roll) + (p[1] - pivotY) * Math.cos(roll), A = area(rect); let lo = Math.min(...rect.map(wy)), hi = Math.max(...rect.map(wy));
  if (f >= 0.999) return rect; for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (area(clipBelow(rect, (p) => wy(p) - m)) < f * A) lo = m; else hi = m; }
  return clipBelow(rect, (p) => wy(p) - (lo + hi) / 2);
};
const WaterPoly: React.FC<{ poly: P2[]; z: number; color?: string; o?: number }> = ({ poly, z, color = "#2f8fe0", o = 0.92 }) => {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  if (poly.length < 3) return null; const sh = new THREE.Shape(); poly.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); geo.copy(g); g.dispose();
  return <mesh geometry={geo} position={[0, 0, z]}><meshBasicMaterial color={color} transparent opacity={o} side={THREE.DoubleSide} /></mesh>;
};
// the top edge of a water polygon (world-level line) as a light streak
const topEdge = (poly: P2[], roll: number, pivotY: number): [P2, P2] | null => { if (poly.length < 3) return null; const wy = (p: P2) => p[0] * Math.sin(roll) + (p[1] - pivotY) * Math.cos(roll); const m = Math.max(...poly.map(wy)); const top = poly.filter((p) => Math.abs(wy(p) - m) < 0.02); if (top.length < 2) return null; top.sort((a, b) => a[0] - b[0]); return [top[0], top[top.length - 1]]; };

/* ----------------------------- superstructure pieces ----------------------------- */
const winTex = (rows: number, cols: number, lit: number, wall: string, key: string) => staticTex(`win81|${rows}|${cols}|${lit}|${wall}|${key}`, [Math.max(64, cols * 40), Math.max(64, rows * 60)], (c, W, H) => {
  c.fillStyle = wall; c.fillRect(0, 0, W, H); let n = 7; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { n = (n * 9301 + 49297) % 233280; const on = n / 233280 < lit, x = k * W / cols + 6, y = r * H / rows + H / rows * 0.22, w = W / cols - 12, h = H / rows * 0.48;
    c.fillStyle = on ? "#ffd77a" : "#2c3c6a"; c.fillRect(x, y, w, h); c.fillStyle = on ? "rgba(255,255,255,.35)" : "rgba(160,200,255,.35)"; c.fillRect(x + 2, y + 2, w * 0.3, h - 4); c.strokeStyle = W8; c.lineWidth = 3; c.strokeRect(x, y, w, h); }
  c.fillStyle = "rgba(0,0,0,.12)"; for (let r = 1; r < rows; r++) c.fillRect(0, r * H / rows - 2, W, 4);
});
const TexBoxFace: React.FC<{ p: V3; s: [number, number]; rot?: V3; tex: THREE.Texture }> = ({ p, s, rot = [0, 0, 0], tex }) => <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial map={tex} /></mesh>;
export const Lifeboat: React.FC<{ p: V3; rot?: V3; s?: number; color?: string; cover?: boolean; children?: React.ReactNode; oars?: number }> = ({ p, rot = [0, 0, 0], s = 1, color = "#ff6a1a", cover = false, children, oars }) => {
  // open boat 7 long (z), 2.6 beam; hull built as a small loft (reuse the ship loft with its own dims)
  const S: ShipDims = { L: 7, B: 2.6, D: 1.2, wl: 0.4 };
  const geo = useMemo(() => hullGeo(S), []); const deck = useMemo(() => new THREE.ShapeGeometry(deckShape(S, S.L / 2)), []);
  return (<group position={p} rotation={rot} scale={s}>
    <mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} side={THREE.DoubleSide} /></mesh><Outline geo={geo} thick={0.05} />
    <mesh geometry={deck} rotation={[-PI / 2, 0, 0]} position={[0, S.D * 0.45, 0]}><meshToonMaterial color="#f4efe2" gradientMap={ramp} /></mesh>
    {[-2.2, -0.6, 1.0, 2.4].map((z) => <Box key={z} p={[0, S.D * 0.72, z]} s={[2.2, 0.12, 0.5]} color="#c98a4a" line={2} />)}
    <InkLine pts={Array.from({ length: 21 }, (_, i) => { const z = lerp(-S.L / 2 + 0.2, S.L / 2, i / 20); return [hullHalfBeam(S, z, S.D), S.D + 0.02, z] as V3; })} w={3} />
    <InkLine pts={Array.from({ length: 21 }, (_, i) => { const z = lerp(-S.L / 2 + 0.2, S.L / 2, i / 20); return [-hullHalfBeam(S, z, S.D), S.D + 0.02, z] as V3; })} w={3} />
    {oars !== undefined ? [-1, 1].map((sd) => <group key={sd} position={[sd * 1.25, S.D, 0.4]} rotation={[Math.sin(oars) * 0.5, 0, sd * (0.35 + Math.cos(oars) * 0.15)]}><Cyl p={[sd * 1.3, 0, 0]} rt={0.05} h={2.8} color="#c98a4a" line={2} rot={[0, 0, PI / 2]} /></group>) : null}
    {cover ? <mesh position={[0, S.D, 0]} scale={[1.25, 0.7, S.L / 2 * 0.95]}><sphereGeometry args={[1, 24, 12, 0, PI * 2, 0, PI / 2]} /><meshToonMaterial color={color} gradientMap={ramp} /></mesh> : null}
    {children}
  </group>);
};
export const Davit: React.FC<{ p: V3; side: -1 | 1; h?: number }> = ({ p, side, h = 3.2 }) => (<group position={p}>
  <Box p={[0, h / 2, 0]} s={[0.35, h, 0.35]} color="#e9edf5" line={2} /><Box p={[side * 0.9, h, 0]} s={[1.9, 0.3, 0.3]} color="#e9edf5" line={2} /><Cyl p={[side * 1.8, h - 0.9, 0]} rt={0.03} h={1.8} color={W8} line={0} />
</group>);

/* ----------------------------- the ship ----------------------------- */
export const Ship: React.FC<{ p: V3; yaw?: number; roll?: number; pitch?: number; sink?: number; S?: ShipDims; t?: number; lit?: number; cut?: number /* local z of the transverse cut (keeps the bow part) */;
  fill?: { port?: number; stbd?: number }; breach?: boolean; valves?: boolean; hullTop?: string; hullBot?: string; boats?: boolean; children?: React.ReactNode; navLights?: number; water?: string }> =
  ({ p, yaw = 0, roll = 0, pitch = 0, sink = 0, S = FERRY, t = 0, lit = 0.5, cut, fill, breach = false, valves = false, hullTop = "#1f3561", hullBot = "#b8322a", boats = true, children, navLights = 1, water = "#2f8fe0" }) => {
  const geo = useMemo(() => hullGeo(S, cut), [S.L, S.B, S.D, cut]);
  const z1 = cut ?? S.L / 2;
  const deck = useMemo(() => new THREE.ShapeGeometry(deckShape(S, z1)), [S.L, S.B, z1]);
  // section cap: texture maps section coords with ppu = min(W/B, H/D), centred horizontally (see sectionTex)
  const cap = useMemo(() => { const g = new THREE.ShapeGeometry(profileShape(S, z1)), ppu = Math.min(1100 / S.B, 600 / S.D), a = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) uv.setXY(i, (550 + a.getX(i) * ppu) / 1100, (a.getY(i) * ppu) / 600); return g; }, [S.L, S.B, S.D, z1]);
  const tex = hullTex(S, hullTop, hullBot, lit);
  const sTex = cut !== undefined ? sectionTex(S, z1, breach, valves) : null;
  const sup = (z0: number, z2: number) => [Math.max(-S.L / 2, z0), Math.min(z1, z2)] as P2; // clip superstructure blocks at the cut
  const D = S.D, B = S.B, wlY = S.wl * D, H0 = holds(S);
  const blocks: { z: P2; w: number; y: number; h: number; rows: number }[] = [
    { z: sup(-S.L * 0.3, S.L * 0.32), w: B * 0.9, y: D, h: 4.2, rows: 1 }, { z: sup(-S.L * 0.27, S.L * 0.28), w: B * 0.84, y: D + 4.2, h: 4.2, rows: 1 }, { z: sup(-S.L * 0.24, S.L * 0.2), w: B * 0.78, y: D + 8.4, h: 4.0, rows: 1 } ];
  const portPoly = cut !== undefined && fill?.port ? compFill(H0.port, fill.port, roll, wlY) : [], stbdPoly = cut !== undefined && fill?.stbd ? compFill(H0.stbd, fill.stbd, roll, wlY) : [];
  return (<group position={[p[0], p[1] - sink, p[2]]} rotation={[0, yaw, 0]}><group rotation={[pitch, 0, 0]}><group rotation={[0, 0, roll]}><group position={[0, -wlY, 0]}>
    <mesh geometry={geo}><meshToonMaterial map={tex} gradientMap={ramp} side={THREE.DoubleSide} /></mesh><Outline geo={geo} thick={0.12} />
    <mesh geometry={deck} rotation={[-PI / 2, 0, 0]} position={[0, D, 0]}><meshToonMaterial color="#9a7a5a" gradientMap={ramp} /></mesh>
    <InkLine pts={Array.from({ length: 41 }, (_, i) => { const z = lerp(-S.L / 2, z1, i / 40); return [hullHalfBeam(S, z, D - 0.01), D + 0.05, z] as V3; })} w={4} />
    <InkLine pts={Array.from({ length: 41 }, (_, i) => { const z = lerp(-S.L / 2, z1, i / 40); return [-hullHalfBeam(S, z, D - 0.01), D + 0.05, z] as V3; })} w={4} />
    {/* rails along the deck edges (fore deck) */}
    {[-1, 1].map((sd) => <InkLine key={"r" + sd} pts={Array.from({ length: 31 }, (_, i) => { const z = lerp(-S.L / 2 + 2, -S.L * 0.3, i / 30); return [sd * (hullHalfBeam(S, z, D - 0.01) - 0.2), D + 1.1, z] as V3; })} w={2} color="#e9edf5" />)}
    {/* superstructure decks: white blocks + window bands on the sides / front */}
    {blocks.map((b, i) => b.z[1] - b.z[0] > 0.5 ? <group key={i}>
      <Box p={[0, b.y + b.h / 2, (b.z[0] + b.z[1]) / 2]} s={[b.w, b.h, b.z[1] - b.z[0]]} color="#f4f1e8" line={3} />
      {[-1, 1].map((sd) => <TexBoxFace key={sd} p={[sd * (b.w / 2 + 0.02), b.y + b.h * 0.48, (b.z[0] + b.z[1]) / 2]} rot={[0, sd * PI / 2, 0]} s={[(b.z[1] - b.z[0]) * 0.94, b.h * 0.62]} tex={winTex(b.rows, Math.round((b.z[1] - b.z[0]) / 2.2), lit, "#f4f1e8", "s" + i)} />)}
      <TexBoxFace p={[0, b.y + b.h * 0.48, b.z[0] - 0.02]} rot={[0, PI, 0]} s={[b.w * 0.92, b.h * 0.62]} tex={winTex(b.rows, Math.round(b.w / 2.2), lit, "#f4f1e8", "f" + i)} />
      {cut === undefined || b.z[1] < z1 - 0.01 ? <TexBoxFace p={[0, b.y + b.h * 0.48, b.z[1] + 0.02]} s={[b.w * 0.92, b.h * 0.62]} tex={winTex(b.rows, Math.round(b.w / 2.2), lit, "#f4f1e8", "b" + i)} /> : null}
    </group> : null)}
    {/* bridge (top front) with wings + dark window band */}
    {(() => { const zb = sup(-S.L * 0.26, -S.L * 0.13); if (zb[1] - zb[0] < 0.5) return null; const y = D + 12.4; return (<group>
      <Box p={[0, y + 1.8, (zb[0] + zb[1]) / 2]} s={[B * 0.8, 3.6, zb[1] - zb[0]]} color="#f4f1e8" line={3} />
      <Box p={[0, y + 1.7, zb[0] + 1.2]} s={[B * 1.06, 2.4, 2.4]} color="#f4f1e8" line={3} />
      <Box p={[0, y + 2.1, zb[0] - 0.02]} s={[B * 1.0, 1.3, 0.1]} color="#1c2a4a" line={2} />
      <Box p={[0, y + 3.7, (zb[0] + zb[1]) / 2]} s={[B * 0.84, 0.3, zb[1] - zb[0] + 0.6]} color="#c9ced8" line={2} />
      {/* mast + radar + nav lights: red = port (left), green = starboard (right) */}
      <Box p={[0, y + 6.2, zb[0] + 4]} s={[0.4, 5, 0.4]} color="#e9edf5" line={2} /><Box p={[0, y + 7.4, zb[0] + 4]} s={[4.2, 0.3, 0.6]} color="#2b3350" line={2} rot={[0, t * 2.2, 0]} />
      <Ball p={[-B * 0.53, y + 2.2, zb[0] + 1.2]} r={0.4} color="#ff2a2a" ink={0.05} /><Ball p={[B * 0.53, y + 2.2, zb[0] + 1.2]} r={0.4} color="#2aff6a" ink={0.05} />
      {navLights > 0 ? <><GlowS p={[-B * 0.53 - 0.2, y + 2.2, zb[0] + 1.0]} r={2.4} color="rgba(255,60,60,1)" o={0.8 * navLights} /><GlowS p={[B * 0.53 + 0.2, y + 2.2, zb[0] + 1.0]} r={2.4} color="rgba(60,255,120,1)" o={0.8 * navLights} /><GlowS p={[0, y + 8.8, zb[0] + 4]} r={1.6} color="rgba(255,250,220,1)" o={0.9 * navLights} /></> : null}
    </group>); })()}
    {/* funnel */}
    {S.L * 0.12 + 3 < z1 ? <group position={[0, D + 12.4, S.L * 0.14]}><Box p={[0, 3.2, 0]} s={[4.6, 6.4, 7]} color="#f4f1e8" line={3} /><Box p={[0, 4.6, 0]} s={[4.7, 1.4, 7.1]} color="#c8102e" line={2} /><Box p={[0, 6.6, 0]} s={[4.7, 0.6, 7.1]} color="#1b1b2a" line={2} /></group> : null}
    {/* lifeboats on davits along both sides */}
    {boats ? [-1, 1].map((sd) => [-0.17, -0.04, 0.09, 0.22].map((zf, i) => { const z = zf * S.L; if (z > z1 - 4) return null; return (<group key={sd + "-" + i}>
      <Davit p={[sd * (B * 0.42), D + 8.4, z - 2.4]} side={sd as -1 | 1} /><Davit p={[sd * (B * 0.42), D + 8.4, z + 2.4]} side={sd as -1 | 1} />
      <Lifeboat p={[sd * (B * 0.42 + 1.75), D + 8.4 + 0.6, z]} cover color="#ff6a1a" />
    </group>); })) : null}
    {/* fore deck dressing: hatch, bollards, mast */}
    {cut === undefined || cut > -S.L * 0.35 ? <><Box p={[0, D + 0.4, -S.L * 0.36]} s={[B * 0.5, 0.8, 7]} color="#2f6b5a" line={3} />{[-1, 1].map((sd) => <Cyl key={sd} p={[sd * B * 0.3, D + 0.5, -S.L * 0.43]} rt={0.4} h={1} color="#1b1b2a" line={2} />)}<Box p={[0, D + 3.5, -S.L * 0.44]} s={[0.4, 7, 0.4]} color="#e9edf5" line={2} /></> : null}
    {/* transverse cut: section face + water in the holds */}
    {sTex ? <group position={[0, 0, z1 + 0.02]}>
      <mesh geometry={cap}><meshBasicMaterial map={sTex} side={THREE.DoubleSide} /></mesh>
      <WaterPoly poly={portPoly} z={0.04} color={water} /><WaterPoly poly={stbdPoly} z={0.04} color={water} />
      {[portPoly, stbdPoly].map((pl, i) => { const e = topEdge(pl, roll, wlY); return e ? <InkLine key={i} pts={[[e[0][0], e[0][1], 0.07], [e[1][0], e[1][1], 0.07]]} w={5} color="#d8f2ff" /> : null; })}
    </group> : null}
    {children}
  </group></group></group></group>);
};

/* =============================== bridge + damage-control devices =============================== */
// list gauge (inclinometer): brass dial, ±45°, red zones beyond 20°, pendulum needle; list > 0 = to port (needle tip swings to PORT side)
export const Clinometer: React.FC<{ p: V3; rot?: V3; s?: number; list: number /* degrees */; shake?: number; t?: number }> = ({ p, rot, s = 1, list, shake = 0, t = 0 }) => {
  const tex = staticTex("clino81", [512, 400], (c, W, H) => {
    const cx = W / 2, cy = 70, R = 300; c.clearRect(0, 0, W, H);
    c.fillStyle = "#c99a3a"; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 40); c.fill(); c.strokeStyle = W8; c.lineWidth = 12; c.stroke();
    c.fillStyle = "#fbf4e2"; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, PI / 2 - 0.86, PI / 2 + 0.86); c.closePath(); c.fill(); c.lineWidth = 6; c.stroke();
    for (const sd of [-1, 1]) { c.fillStyle = "rgba(200,16,46,.85)"; c.beginPath(); c.moveTo(cx, cy); const a0 = PI / 2 - sd * (20 * PI / 180), a1 = PI / 2 - sd * (45 * PI / 180); c.arc(cx, cy, R - 6, Math.min(a0, a1), Math.max(a0, a1)); c.closePath(); c.fill(); }
    c.fillStyle = "#fbf4e2"; c.beginPath(); c.arc(cx, cy, R - 70, 0, PI); c.fill();
    c.strokeStyle = W8; for (let d = -45; d <= 45; d += 5) { const a = PI / 2 - d * PI / 180, r0 = d % 15 === 0 ? R - 62 : R - 36; c.lineWidth = d % 15 === 0 ? 7 : 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); c.stroke(); }
    c.fillStyle = W8; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; for (const d of [-30, -15, 0, 15, 30]) { const a = PI / 2 - d * PI / 180; c.fillText(String(Math.abs(d)), cx + Math.cos(a) * (R - 92), cy + Math.sin(a) * (R - 92)); }
    c.font = "900 40px Inter, Arial"; c.fillStyle = "#c8102e"; c.fillText("PORT", 92, H - 62); c.fillStyle = "#1a7a3a"; c.fillText("STBD", W - 92, H - 62); c.fillStyle = W8; c.font = "900 30px Inter, Arial"; c.fillText("LIST", cx, 150);
  });
  const ang = -(list * PI) / 180 + Math.sin(t * 9) * shake * 0.03; // needle hangs world-down: relative to the dial it swings toward the low (port) side
  return (<group position={p} rotation={rot} scale={s}>
    <mesh><planeGeometry args={[2.56, 2.0]} /><meshBasicMaterial map={tex} transparent alphaTest={0.02} /></mesh>
    <group position={[0, 0.65, 0.03]} rotation={[0, 0, ang]}><mesh position={[0, -0.62, 0]}><planeGeometry args={[0.07, 1.24]} /><meshBasicMaterial color="#1b1b2a" /></mesh><mesh position={[0, -1.18, 0.005]}><circleGeometry args={[0.09, 20]} /><meshBasicMaterial color="#c8102e" /></mesh></group>
    <mesh position={[0, 0.65, 0.04]}><circleGeometry args={[0.09, 20]} /><meshBasicMaterial color="#e9b93a" /></mesh>
  </group>);
};
// big switch: steel box with label, red lever (angle 0 up .. 1 slammed down), clear flip cover (cover 0 closed .. 1 open)
export const BigLever: React.FC<{ p: V3; rot?: V3; s?: number; k: number; cover?: number; label?: string; lamp?: number }> = ({ p, rot, s = 1, k, cover = 1, label = "FLOOD VALVES · STBD", lamp = 0 }) => {
  const tex = staticTex("lever81|" + label, [400, 140], (c, W, H) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H); c.fillStyle = W8; for (let x = -H; x < W; x += 44) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 22, H); c.lineTo(x + 22 + H * 0.4, 0); c.lineTo(x + H * 0.4, 0); c.fill(); } c.fillStyle = "#fffaf0"; c.fillRect(14, 26, W - 28, H - 52); c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(14, 26, W - 28, H - 52); c.fillStyle = W8; c.font = "900 38px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 2); });
  const a = lerp(-0.85, 0.95, k);
  return (<group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[1.6, 2.2, 0.5]} color="#5a6478" line={3} />
    <mesh position={[0, 1.45, 0.26]}><planeGeometry args={[1.9, 0.66]} /><meshBasicMaterial map={tex} /></mesh>
    <Box p={[0, 0, 0.32]} s={[0.3, 1.5, 0.12]} color="#1b1b2a" line={2} />
    <group position={[0, 0, 0.42]} rotation={[a, 0, 0]}><Cyl p={[0, 0, 0.6]} rt={0.08} h={1.2} color="#c9ced8" line={2} rot={[PI / 2, 0, 0]} /><Ball p={[0, 0, 1.25]} r={0.24} color="#e5233a" /></group>
    <group position={[0, 0.85, 0.32]} rotation={[-cover * 1.9, 0, 0]}><mesh position={[0, -0.85, 0.32]}><boxGeometry args={[1.0, 1.7, 0.64]} /><meshBasicMaterial color="#cfe8ff" transparent opacity={0.25} depthWrite={false} /></mesh></group>
    <Ball p={[0.55, -0.85, 0.3]} r={0.12} color={lamp > 0.5 ? "#ff3b3b" : "#5a1a1a"} ink={0.02} />{lamp > 0.5 ? <GlowS p={[0.55, -0.85, 0.45]} r={0.7} color="rgba(255,60,60,1)" o={0.8} /> : null}
  </group>);
};
// red hand-wheel valve on a pipe flange (spin = turns)
export const ValveWheel: React.FC<{ p: V3; rot?: V3; r?: number; spin?: number; color?: string }> = ({ p, rot, r = 0.7, spin = 0, color = "#d01f2e" }) => (
  <group position={p} rotation={rot}><group rotation={[0, 0, spin * PI * 2]}><Ring p={[0, 0, 0]} r={r} tube={r * 0.11} color={color} />{[0, 1, 2].map((i) => <Box key={i} p={[0, 0, 0]} s={[r * 2, r * 0.12, r * 0.12]} rot={[0, 0, (i * PI) / 3]} color={color} line={2} />)}<Cyl p={[0, 0, -0.1]} rt={r * 0.18} h={0.3} color="#8a93a6" line={2} rot={[PI / 2, 0, 0]} /></group></group>
);
// classic spoked ship's wheel (helm)
export const Helm: React.FC<{ p: V3; rot?: V3; r?: number; spin?: number }> = ({ p, rot, r = 0.9, spin = 0 }) => (
  <group position={p} rotation={rot}><group rotation={[0, 0, spin]}><Ring p={[0, 0, 0]} r={r} tube={r * 0.09} color="#9a5a2a" />{Array.from({ length: 8 }, (_, i) => <group key={i} rotation={[0, 0, (i * PI) / 4]}><Box p={[0, r * 0.75, 0]} s={[r * 0.08, r * 1.5, r * 0.08]} color="#b06a30" line={1} /><Cyl p={[0, r * 1.22, 0]} rt={r * 0.06} h={r * 0.4} color="#b06a30" line={1} /></group>)}<Cyl p={[0, 0, 0]} rt={r * 0.22} h={0.2} color="#e9b93a" line={2} rot={[PI / 2, 0, 0]} /></group>
    <Cyl p={[0, -r * 0.9, -0.3]} rt={0.18} rb={0.3} h={r * 1.8} color="#7a4a2a" line={2} /></group>
);
// engine-order telegraph (brass pedestal + dial)
export const Telegraph: React.FC<{ p: V3; rot?: V3; k?: number }> = ({ p, rot, k = 0 }) => {
  const tex = staticTex("tele81", [256, 256], (c, W, H) => { c.fillStyle = "#fbf4e2"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 6, 0, 7); c.fill(); c.strokeStyle = W8; c.lineWidth = 10; c.stroke(); c.fillStyle = "#c8102e"; c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, W / 2 - 14, PI * 1.05, PI * 1.45); c.closePath(); c.fill(); c.fillStyle = "#2f8c5a"; c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, W / 2 - 14, PI * 1.55, PI * 1.95); c.closePath(); c.fill(); c.fillStyle = W8; c.font = "900 24px Inter, Arial"; c.textAlign = "center"; c.fillText("STOP", W / 2, 50); c.fillText("ASTERN", 60, 150); c.fillText("AHEAD", W - 60, 150); });
  return (<group position={p} rotation={rot}><Cyl p={[0, 0.8, 0]} rt={0.25} rb={0.4} h={1.6} color="#c99a3a" line={2} /><Cyl p={[0, 2.0, 0]} rt={0.62} h={0.4} color="#c99a3a" line={3} rot={[PI / 2, 0, 0]} />
    <mesh position={[0, 2.0, 0.21]}><circleGeometry args={[0.55, 32]} /><meshBasicMaterial map={tex} /></mesh><Box p={[0, 2.25, 0.3]} s={[0.08, 0.7, 0.08]} rot={[0, 0, lerp(0.6, -0.6, k)]} color="#1b1b2a" line={1} /></group>);
};
// damage-control mimic board: top view of the hull, compartments coloured by state; flash on change
export const DamageBoard: React.FC<{ p: V3; rot?: V3; s?: number; port: number /* 0 dry .. 1 flooded */; stbd: number; t?: number; valveOn?: number }> = ({ p, rot, s = 1, port, stbd, t = 0, valveOn = 0 }) => {
  const key = `dmg81|${port.toFixed(2)}|${stbd.toFixed(2)}|${valveOn > 0.5 ? (Math.floor(t * 4) % 2) : 9}`;
  const tex = staticTex(key, [380, 520], (c, W, H) => {
    c.fillStyle = "#0e1a2e"; c.fillRect(0, 0, W, H); c.strokeStyle = "#3a5a8a"; c.lineWidth = 2; for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    c.fillStyle = "#9fc2ff"; c.font = "900 28px Inter, Arial"; c.textAlign = "center"; c.fillText("DAMAGE CONTROL", W / 2, 40);
    const hx = W / 2, top = 70, bot = H - 30, hw = 118; c.strokeStyle = "#e9f2ff"; c.lineWidth = 7; c.beginPath(); c.moveTo(hx, top); c.quadraticCurveTo(hx + hw, top + 60, hx + hw, top + 150); c.lineTo(hx + hw, bot); c.lineTo(hx - hw, bot); c.lineTo(hx - hw, top + 150); c.quadraticCurveTo(hx - hw, top + 60, hx, top); c.closePath(); c.stroke();
    const cell = (x0: number, x1: number, st: number, lab: string) => { const y0 = top + 170, y1 = bot - 50; const col = st > 0.5 ? (lab === "R" ? "#2f8fe0" : "#e5233a") : "#2fd46a"; c.fillStyle = col; c.globalAlpha = 0.85; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalAlpha = 1; c.strokeStyle = "#e9f2ff"; c.lineWidth = 4; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      c.fillStyle = "#fff"; c.font = "900 34px Inter, Arial"; c.fillText(lab === "L" ? "LEFT" : "RIGHT", (x0 + x1) / 2, (y0 + y1) / 2 - 18); c.font = "900 24px Inter, Arial"; c.fillText(st > 0.5 ? (lab === "R" ? "FLOODING" : "BREACH") : "DRY", (x0 + x1) / 2, (y0 + y1) / 2 + 22); };
    cell(hx - hw + 10, hx - 6, port, "L"); cell(hx + 6, hx + hw - 10, stbd, "R");
    if (valveOn > 0.5 && Math.floor(t * 4) % 2 === 0) { c.strokeStyle = "#ffd23a"; c.lineWidth = 8; c.strokeRect(hx + 2, top + 162, hw - 4, bot - top - 204); }
  });
  return <group position={p} rotation={rot} scale={s}><Box p={[0, 0, -0.06]} s={[2.1, 2.8, 0.12]} color="#2b3350" line={3} /><mesh><planeGeometry args={[1.9, 2.6]} /><meshBasicMaterial map={tex} /></mesh></group>;
};
// round porthole frame (brass ring + glass) for a wall opening
export const Porthole: React.FC<{ p: V3; r?: number; rot?: V3; glass?: number }> = ({ p, r = 0.9, rot, glass = 0.18 }) => (
  <group position={p} rotation={rot}><Ring p={[0, 0, 0]} r={r} tube={0.14} color="#d9a53a" />{Array.from({ length: 8 }, (_, i) => <Ball key={i} p={[Math.cos((i * PI) / 4) * (r + 0.02), Math.sin((i * PI) / 4) * (r + 0.02), 0.12]} r={0.05} color="#8a6a2a" ink={0.01} />)}
    <mesh position={[0, 0, 0.02]}><circleGeometry args={[r, 32]} /><meshBasicMaterial color="#cfe8ff" transparent opacity={glass} depthWrite={false} /></mesh>
    <mesh position={[-r * 0.3, r * 0.3, 0.03]} rotation={[0, 0, -0.7]}><planeGeometry args={[r * 0.18, r * 1.0]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} /></mesh></group>
);
// flat wall panel with round holes (porthole openings), extruded; holes = [x, y, r] in panel coords (centre origin)
export const HoledWall: React.FC<{ p: V3; s: [number, number]; holes: [number, number, number][]; depth?: number; color?: string; rot?: V3 }> = ({ p, s, holes, depth = 0.4, color = "#1f3561", rot }) => {
  const geo = useMemo(() => { const sh = new THREE.Shape(); sh.moveTo(-s[0] / 2, -s[1] / 2); sh.lineTo(s[0] / 2, -s[1] / 2); sh.lineTo(s[0] / 2, s[1] / 2); sh.lineTo(-s[0] / 2, s[1] / 2); sh.closePath();
    for (const [x, y, r] of holes) { const h = new THREE.Path(); h.absarc(x, y, r, 0, PI * 2, true); sh.holes.push(h); } const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 28 }); g.translate(0, 0, -depth / 2); return g; }, [JSON.stringify(holes), s[0], s[1], depth]);
  return <group position={p} rotation={rot}><mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} /></mesh></group>;
};
