// v9 multi-part vehicles + vehicle-macro camera presets. Logged in rules/ACTION-LIBRARY.md (v9).
// Every part is toon-inked (ToonMesh / RBox hull silhouettes + crease edges in the v9 warm ink), so vehicles match the outlined stick figures.
// All vehicles head +x, ground y = 0, built at REAL scale for PERSON_H = 3.75 (≈1.93 world units per metre; cartoon cabins are tall so a
// full-size seated puppet fits under the roof). Never scale a person down to fit a vehicle; scale the vehicle with `s` only for distant traffic.
//   RaceCar   open-wheel racer: lofted monocoque + racing stripes, front wing (main plane, flap, endplates), rear wing, sidepods with intake grilles,
//             roll hoop + braces, exposed upper/lower wishbones, uprights, coil-over springs + dampers, rivets, number roundels, detailed wheels (lug nuts).
//   Sedan     sedan / coupe (v9.1 sculpted loft): sloped hood + raked windshield, curved roofline, trunk deck, wheel-arch lips, rounded bumpers,
//             chrome-ringed grille, swept projector headlights + DRL, wraparound taillights + light bar, character crease, recessed window frames, glass with reflection streaks (front windows can be lowered), panel seams,
//             sculpted door handles, side mirrors with reflective glass, exhaust, grille, lights, plates; interior seats, dash with chrome gauges, wheel.
//   TruckCab  (= Lorry) cab-over lorry: 4.1-wide cab (wide hair stays inside: seats at z +-1.0, use cabPerson()), see-through windshield,
//             ribbed seats + armrests, wheel(s), dash cup, clipboard, tree freshener, amber markers, roof spoiler, mirrors on arms; full rear body
//             `body` box (ribbed panels, rails, label, rear doors + lock bars, tail/marker lights) | flatbed (planks, stake pockets, headboard, `cargo`)
//             | none; tandem rear axle with dual wheels, mudguards + flaps, air/fuel tanks, underride bar; `cutaway` removes the near side wall.
// Seat / grip helpers return VEHICLE-LOCAL points; vehicleToWorld() converts them for a vehicle placed at p with yaw.
// Camera presets (return Cam keys): mirrorMacro, handleMacro, windshieldShot, windshieldPierce, cabPOV.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ToonMesh, RBox, Box, Cyl, Ball, worldInk, inkW, INK } from "./toon";
import { V3 } from "./kit";
import { Ring, SPlane, GlowS, staticTex } from "./extra2";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import type { Key } from "./extra";

const PI = Math.PI;
const gCache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => { let g = gCache.get(key); if (!g) { g = make(); gCache.set(key, g); } return g; };

/* =========================== geometry builders =========================== */
// Lofted fuselage through superellipse cross-sections (x = station, y = centre height, w/h = section size, n = squareness 2 round .. 5 boxy).
// th: optional angular window [th0, th1] (radians, 0 = +z side, PI/2 = top) for an open strip (racing stripes); grow = outward offset.
export type Sec = { x: number; y: number; w: number; h: number; n?: number };
export function loftGeo(secsIn: Sec[], M = 40, th?: [number, number], grow = 0): THREE.BufferGeometry {
  const key = "loft" + JSON.stringify(secsIn) + M + (th ? th.join(",") : "") + grow;
  return cached(key, () => {
    const secs = [...secsIn].sort((a, b) => b.x - a.x), open = !!th, cols = open ? M + 1 : M;
    const sp = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
    const pos: number[] = [], idx: number[] = [];
    for (const s of secs) { const e = 2 / (s.n ?? 3.2); for (let j = 0; j < cols; j++) { const a = open ? th![0] + (th![1] - th![0]) * j / M : (j / M) * PI * 2; pos.push(s.x, s.y + (s.h / 2 + grow) * sp(Math.sin(a), e), (s.w / 2 + grow) * sp(Math.cos(a), e)); } }
    for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < (open ? M : M); j++) { const j1 = open ? j + 1 : (j + 1) % M, a = i * cols + j, b = i * cols + j1, c = (i + 1) * cols + j, d = (i + 1) * cols + j1; idx.push(a, b, c, b, d, c); }
    if (!open) for (const [si, front] of [[0, true], [secs.length - 1, false]] as [number, boolean][]) { // flat caps with their own vertices
      const base = pos.length / 3, s = secs[si]; pos.push(s.x, s.y, 0); for (let j = 0; j < M; j++) pos.push(pos[(si * cols + j) * 3], pos[(si * cols + j) * 3 + 1], pos[(si * cols + j) * 3 + 2]);
      for (let j = 0; j < M; j++) { const p0 = base + 1 + j, p1 = base + 1 + ((j + 1) % M); if (front) idx.push(base, p1, p0); else idx.push(base, p0, p1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
// rounded tyre profile around the Y axis (rotate to the axle); R outer radius, w width, ri rim radius
const tyreGeo = (R: number, w: number, ri: number) => cached(`tyre${R},${w},${ri}`, () => { const r = Math.min(w * 0.32, R * 0.2), pts: THREE.Vector2[] = [new THREE.Vector2(ri, -w / 2)];
  for (let k = 0; k <= 6; k++) { const a = -PI / 2 + (k / 6) * PI / 2; pts.push(new THREE.Vector2(R - r + Math.cos(a) * r, -w / 2 + r + Math.sin(a) * r)); }
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * PI / 2; pts.push(new THREE.Vector2(R - r + Math.cos(a) * r, w / 2 - r + Math.sin(a) * r)); }
  pts.push(new THREE.Vector2(ri, w / 2)); return new THREE.LatheGeometry(pts, 40); });
const cylGeo = (rt: number, rb: number, h: number, n = 16) => cached(`cyl${rt},${rb},${h},${n}`, () => new THREE.CylinderGeometry(rt, rb, h, n));
const coilGeo = (R: number, L: number, turns: number, wire: number) => cached(`coil${R},${L},${turns},${wire}`, () => { const pts: THREE.Vector3[] = []; const n = Math.round(turns * 20);
  for (let k = 0; k <= n; k++) { const u = k / n, a = u * turns * PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, u * L, Math.sin(a) * R)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, wire, 7, false); });
const _up = new THREE.Vector3(0, 1, 0);
const quatTo = (a: V3, b: V3) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); return { q: new THREE.Quaternion().setFromUnitVectors(_up, d.clone().normalize()), L, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as V3 }; };

/* =========================== small inked parts =========================== */
// straight tube between two points (wishbones, braces, stalks, columns)
export const Rod: React.FC<{ a: V3; b: V3; r?: number; color?: string; line?: number }> = ({ a, b, r = 0.05, color = "#2b2d36", line = 2 }) => {
  const { q, L, mid } = quatTo(a, b); return <group position={mid} quaternion={q}><ToonMesh geo={cylGeo(r, r, L, 10)} color={color} line={line} crease={60} /></group>;
};
// coil-over: helical spring (striped look comes from the dark damper body showing between the coils) + damper body + rod
export const CoilOver: React.FC<{ a: V3; b: V3; R?: number; turns?: number; wire?: number; spring?: string; damper?: string }> = ({ a, b, R = 0.11, turns = 7, wire = 0.026, spring = "#ffd23a", damper = "#1e1d24" }) => {
  const { q, L, mid } = quatTo(a, b);
  return (<group position={mid} quaternion={q}>
    <ToonMesh geo={cylGeo(R * 0.55, R * 0.55, L * 0.62, 12)} color={damper} p={[0, -L * 0.12, 0]} line={2} crease={60} />
    <ToonMesh geo={cylGeo(R * 0.22, R * 0.22, L, 8)} color="#c9cdd8" line={2} crease={60} kind="standard" metal={0.8} rough={0.3} />
    <ToonMesh geo={coilGeo(R, L * 0.78, turns, wire)} color={spring} p={[0, -L * 0.39, 0]} line={2} crease={0} />
    {[-0.5, 0.5].map((k) => <ToonMesh key={k} geo={cylGeo(R * 1.25, R * 1.25, 0.05, 14)} color="#9aa3b8" p={[0, k * L * 0.82, 0]} line={2} crease={60} />)}
  </group>);
};
// rubber-tyred wheel with a coloured rim, spokes, hub, lug nuts, brake disc. Axle along local z; `out` = which z side the face points to.
export const Wheel: React.FC<{ p: V3; R: number; w: number; rim?: string; tyre?: string; spin?: number; steer?: number; out?: 1 | -1; lugs?: number; spokes?: number; hub?: string; wall?: string; disc?: boolean }> = ({ p, R, w, rim = "#c9cdd8", tyre = "#25232b", spin = 0, steer = 0, out = 1, lugs = 5, spokes = 5, hub, wall = "#4a4752", disc = true }) => {
  const ri = R * 0.62, face = out * (w / 2 - 0.02);
  return (<group position={p} rotation={[0, steer, 0]}><group rotation={[0, 0, -spin]}>
    <group rotation={[PI / 2, 0, 0]}><ToonMesh geo={tyreGeo(R, w, ri * 0.98)} color={tyre} line={3} crease={0} /></group>
    <Ring p={[0, 0, out * (w / 2 - 0.015)]} r={R * 0.84} tube={R * 0.022} color={wall} />
    <group rotation={[PI / 2, 0, 0]}><ToonMesh geo={cylGeo(ri, ri, w * 0.86, 28)} color={rim} line={2} crease={50} /></group>
    <Ring p={[0, 0, face]} r={ri * 0.97} tube={R * 0.03} color={rim} />
    <group rotation={[PI / 2, 0, 0]}><ToonMesh geo={cylGeo(ri * 0.8, ri * 0.8, 0.02, 28)} color="#3a3842" p={[0, -out * (w / 2 - 0.06), 0]} line={2} crease={50} /></group>
    {Array.from({ length: spokes }, (_, k) => <group key={k} rotation={[0, 0, (k / spokes) * PI * 2]}><RBox p={[0, ri * 0.47, face - out * 0.04]} s={[ri * 0.2, ri * 0.66, 0.07]} r={0.025} color={rim} line={2} /></group>)}
    <group rotation={[PI / 2, 0, 0]}><ToonMesh geo={cylGeo(ri * 0.3, ri * 0.34, 0.1, 18)} color={hub ?? rim} p={[0, -out * (w / 2 - 0.0), 0]} line={2} crease={50} /></group>
    {Array.from({ length: lugs }, (_, k) => { const a = (k / lugs) * PI * 2; return <group key={"l" + k} rotation={[PI / 2, 0, 0]}><ToonMesh geo={cylGeo(ri * 0.055, ri * 0.055, 0.06, 6)} color="#e8eaef" kind="standard" metal={0.85} rough={0.25} p={[Math.cos(a) * ri * 0.2, -out * (w / 2 + 0.04), Math.sin(a) * ri * 0.2]} line={1.5} crease={50} /></group>; })}
    {disc ? <group rotation={[PI / 2, 0, 0]}><ToonMesh geo={cylGeo(ri * 0.72, ri * 0.72, 0.04, 24)} color="#8a8f9c" p={[0, out * (w / 2 - 0.12) * -1, 0]} line={1.5} crease={50} kind="standard" metal={0.7} rough={0.4} /></group> : null}
  </group></group>);
};
// fat ink polyline on a surface (panel seams, door gaps, hood lines)
export const Seam: React.FC<{ pts: V3[]; closed?: boolean; line?: number; color?: string }> = ({ pts, closed, line = 2.2, color }) => {
  const { size } = useThree(); const col = color ?? worldInk();
  const obj = useMemo(() => { const arr: number[] = []; const P = closed ? [...pts, pts[0]] : pts; for (let i = 0; i < P.length - 1; i++) arr.push(...P[i], ...P[i + 1]); const g = new LineSegmentsGeometry(); g.setPositions(arr);
    return new LineSegments2(g, new LineMaterial({ color: new THREE.Color(col).getHex(), linewidth: inkW(line), resolution: new THREE.Vector2(size.width, size.height) })); }, [JSON.stringify(pts), closed, line, col, size.width, size.height]);
  return <primitive object={obj} />;
};
// glass with diagonal reflection streaks over any planar polygon (3D points, convex, in order). Transparent: seen-through interiors stay visible.
const streakTex = (tint: string) => staticTex("v9glass" + tint, [256, 256], (c, W, H) => { c.fillStyle = tint; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-0.6);
  for (const [x, wd, a] of [[-0.42, 0.16, 0.42], [-0.18, 0.05, 0.55], [0.12, 0.1, 0.3], [0.3, 0.03, 0.45]] as [number, number, number][]) { const g = c.createLinearGradient(x * W, 0, (x + wd) * W, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(x * W, -H, wd * W, H * 2); }
  c.restore(); });
export const GlassPoly: React.FC<{ pts: V3[]; tint?: string; o?: number; streaks?: boolean; edge?: boolean }> = ({ pts, tint = "rgba(175,215,255,.16)", o = 1, streaks = true, edge = false }) => {
  const geo = useMemo(() => { const p0 = new THREE.Vector3(...pts[0]), e1 = new THREE.Vector3(...pts[1]).sub(p0), e2 = new THREE.Vector3(...pts[pts.length - 1]).sub(p0); const n = e1.clone().cross(e2).normalize(), u = e1.clone().normalize(), v = n.clone().cross(u);
    const uv2 = pts.map((q) => { const d = new THREE.Vector3(...q).sub(p0); return [d.dot(u), d.dot(v)]; }); const xs = uv2.map((a) => a[0]), ys = uv2.map((a) => a[1]); const x0 = Math.min(...xs), y0 = Math.min(...ys), sx = Math.max(...xs) - x0 || 1, sy = Math.max(...ys) - y0 || 1;
    const pos: number[] = [], uv: number[] = [], idx: number[] = []; pts.forEach((q, i) => { pos.push(...q); uv.push((uv2[i][0] - x0) / sx, (uv2[i][1] - y0) / sy); }); for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }, [JSON.stringify(pts)]);
  return (<>
    <mesh geometry={geo} userData={{ noInk: true }}><meshBasicMaterial map={streaks ? streakTex(tint) : null} color={streaks ? "#ffffff" : tint} transparent opacity={o} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    {edge ? <Seam pts={pts} closed line={2} /> : null}
  </>);
};
// recessed window frame: extruded ring around a window polygon (x/y in a plane at z = zPlane, protruding toward `side`)
export const WindowFrame: React.FC<{ pts: [number, number][]; z: number; side: 1 | -1; width?: number; depth?: number; color: string; line?: number }> = ({ pts, z, side, width = 0.12, depth = 0.08, color, line = 2.5 }) => {
  const geo = useMemo(() => cached("wframe" + JSON.stringify(pts) + width + depth + side, () => {
    const P = pts.map(([x, y]) => [side > 0 ? x : -x, y] as [number, number]); const n = P.length, cx = P.reduce((s, q) => s + q[0], 0) / n, cy = P.reduce((s, q) => s + q[1], 0) / n;
    const area = P.reduce((s, q, i) => { const r = P[(i + 1) % n]; return s + q[0] * r[1] - r[0] * q[1]; }, 0), ccw = area > 0;
    const off = P.map((q, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; const n1 = norm2([q[1] - a[1], a[0] - q[0]]), n2 = norm2([b[1] - q[1], q[0] - b[0]]); let m = norm2([n1[0] + n2[0], n1[1] + n2[1]]); const cosh = Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]); let k = width / cosh; if (!ccw) k = -k; /* (dy,-dx) = outward normal of a CCW polygon */ m = [m[0] * k, m[1] * k]; return [q[0] + m[0], q[1] + m[1]] as [number, number]; });
    void cx; void cy; const sh = new THREE.Shape(off.map(([x, y]) => new THREE.Vector2(x, y))); sh.holes.push(new THREE.Path(P.map(([x, y]) => new THREE.Vector2(x, y))));
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); }), [JSON.stringify(pts), width, depth, side]);
  return <group position={[0, 0, z]} rotation={[0, side > 0 ? 0 : PI, 0]}><ToonMesh geo={geo} color={color} line={line} crease={30} /></group>;
};
const norm2 = (v: [number, number]): [number, number] => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
// round gauge with a chrome bezel (dashboards), facing +z of its group
export const Gauge: React.FC<{ p: V3; r?: number; rot?: V3; val?: number; face?: string; ring?: string }> = ({ p, r = 0.14, rot, val = 0.4, face = "#f4f1e6", ring = "#d8dde6" }) => (
  <group position={p} rotation={rot}>
    <mesh userData={{ noInk: true }}><circleGeometry args={[r, 28]} /><meshBasicMaterial color={face} /></mesh>
    <SPlane k={"gauge" + face} p={[0, 0, 0.004]} s={[r * 2, r * 2]} px={[96, 96]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "#1e1714"; c.lineWidth = 3; for (let k = 0; k <= 8; k++) { const a = PI * 0.75 + k / 8 * PI * 1.5; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * W * 0.36, H / 2 + Math.sin(a) * H * 0.36); c.lineTo(W / 2 + Math.cos(a) * W * 0.44, H / 2 + Math.sin(a) * H * 0.44); c.stroke(); } c.fillStyle = "#e5233a"; c.fillRect(W * 0.62, H * 0.62, W * 0.12, H * 0.05); }} />
    <group rotation={[0, 0, -(PI * 0.75 + val * PI * 1.5) - PI / 2]}><Box p={[0, r * 0.32, 0.01]} s={[r * 0.08, r * 0.66, 0.01]} color="#e5233a" line={1} /></group>
    <Ring p={[0, 0, 0.01]} r={r} tube={r * 0.16} color={ring} />
  </group>
);
// paper coffee cup with lid + sleeve (cab cup holders, desks)
export const CoffeeCup: React.FC<{ p: V3; s?: number; sleeve?: string; lid?: string }> = ({ p, s = 1, sleeve = "#9a6a3a", lid = "#f4f1ea" }) => (
  <group position={p} scale={s}><Cyl p={[0, 0.17, 0]} rt={0.11} rb={0.085} h={0.34} color="#fffaf0" line={2} /><Cyl p={[0, 0.17, 0]} rt={0.106} rb={0.094} h={0.13} color={sleeve} line={2} /><Cyl p={[0, 0.355, 0]} rt={0.1} rb={0.118} h={0.04} color={lid} line={2} /><Cyl p={[0.04, 0.385, 0]} rt={0.02} h={0.03} color="#2b2236" line={1} /></group>
);
// clipboard with a lined sheet + metal clip, lying in its local xz plane (front edge toward +z)
export const Clipboard: React.FC<{ p: V3; rot?: V3; s?: number; board?: string }> = ({ p, rot, s = 1, board = "#b07a44" }) => (
  <group position={p} rotation={rot} scale={s}>
    <RBox p={[0, 0.015, 0]} s={[0.62, 0.03, 0.84]} r={0.012} color={board} line={2} crease={25} />
    <SPlane k="v9clip-sheet" p={[0, 0.033, 0.04]} s={[0.52, 0.7]} rot={[-PI / 2, 0, 0]} px={[156, 210]} draw={(c, W, H) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e1714"; c.font = "900 16px Inter, Arial"; c.fillText("DELIVERY LOG", 12, 24); c.strokeStyle = "rgba(40,60,120,.55)"; c.lineWidth = 2; for (let y = 44; y < H - 10; y += 16) { c.beginPath(); c.moveTo(12, y); c.lineTo(W - 12 - ((y * 7) % 40), y); c.stroke(); } c.strokeStyle = "#e5233a"; c.lineWidth = 3; for (const y of [60, 108]) { c.beginPath(); c.moveTo(W - 30, y - 6); c.lineTo(W - 24, y); c.lineTo(W - 12, y - 12); c.stroke(); } }} />
    <RBox p={[0, 0.06, -0.38]} s={[0.26, 0.06, 0.1]} r={0.02} color="#c9cdd8" kind="standard" metal={0.8} rough={0.3} line={2} />
  </group>
);
// hanging tree air freshener on a string (swing = radians)
export const AirFreshener: React.FC<{ p: V3; swing?: number; L?: number; color?: string }> = ({ p, swing = 0, L = 0.55, color = "#2fae5a" }) => (
  <group position={p} rotation={[0, 0, swing]}>
    <Rod a={[0, 0, 0]} b={[0, -L, 0]} r={0.008} color="#f4f1e8" line={1} />
    <SPlane k={"v9tree" + color} p={[0, -L - 0.2, 0]} s={[0.3, 0.42]} px={[90, 126]} face draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = color; c.strokeStyle = "#1e1714"; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath(); c.moveTo(W / 2, 6); for (const [x, y] of [[0.72, 0.32], [0.62, 0.32], [0.84, 0.6], [0.7, 0.6], [0.94, 0.86], [0.56, 0.86], [0.56, 0.97], [0.44, 0.97], [0.44, 0.86], [0.06, 0.86], [0.3, 0.6], [0.16, 0.6], [0.38, 0.32], [0.28, 0.32]]) c.lineTo(x * W, y * H); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(W / 2, 14); c.lineTo(W * 0.36, H * 0.3); c.lineTo(W * 0.46, H * 0.3); c.closePath(); c.fill(); }} />
  </group>
);

/* =========================== open-wheel race car =========================== */
export type RaceCarProps = { p?: V3; yaw?: number; color?: string; accent?: string; stripe?: string; num?: string; rim?: string; spring?: string; wheelRot?: number; steer?: number; hoop?: string; s?: number; rivets?: boolean };
// key dimensions (vehicle-local)
export const RACE = { front: 2.0, rear: -1.75, track: 1.42 /* half */, Rf: 0.62, Rr: 0.7, wf: 0.5, wr: 0.66, cockpit: [0.15, 1.0, 0] as V3 };
// suspension grip points (where a mechanic's hand closes on the exposed front/rear coil-over), vehicle-local
export const raceGrip = (front = true, side: 1 | -1 = 1): V3 => front ? [RACE.front - 0.12, 0.98, side * 0.98] : [RACE.rear + 0.1, 1.06, side * 0.98];
export const RaceCar: React.FC<RaceCarProps> = ({ p = [0, 0, 0], yaw = 0, color = "#2456c8", accent = "#ffd23a", stripe, num = "7", rim, spring, wheelRot = 0, steer = 0, hoop = "#f4f4f2", s = 1, rivets = true }) => {
  const st = stripe ?? accent, rm = rim ?? accent, sp = spring ?? accent, { front: xf, rear: xr, track: tz, Rf, Rr, wf, wr } = RACE;
  const nose: Sec[] = [{ x: 3.25, y: 0.42, w: 0.2, h: 0.16, n: 2.6 }, { x: 2.7, y: 0.47, w: 0.42, h: 0.32, n: 2.8 }, { x: 1.7, y: 0.56, w: 0.72, h: 0.5, n: 3 }, { x: 0.75, y: 0.64, w: 0.94, h: 0.64, n: 3.2 }, { x: -0.55, y: 0.64, w: 0.98, h: 0.66, n: 3.2 }, { x: -1.6, y: 0.6, w: 0.72, h: 0.54, n: 3 }, { x: -2.25, y: 0.56, w: 0.4, h: 0.36, n: 2.8 }];
  const cover: Sec[] = [{ x: -0.35, y: 1.02, w: 0.56, h: 0.36, n: 2.6 }, { x: -1.2, y: 0.98, w: 0.5, h: 0.34, n: 2.6 }, { x: -2.15, y: 0.78, w: 0.26, h: 0.2, n: 2.4 }];
  const body = loftGeo(nose, 44), stripeG = loftGeo(nose.slice(0, 4), 10, [PI / 2 - 0.2, PI / 2 + 0.2], 0.012), coverG = loftGeo(cover, 32);
  const arm = (x: number, side: 1 | -1, R: number, rear: boolean) => { const zc = side * 0.42, zo = side * (tz - (rear ? wr : wf) / 2 - 0.06), yl = R * 0.62, yu = R * 1.38, col = "#2b2d36";
    return (<React.Fragment key={x + "," + side}>
      <Rod a={[x + 0.42, 0.5, zc]} b={[x, yl, zo]} r={0.04} color={col} /><Rod a={[x - 0.42, 0.5, zc]} b={[x, yl, zo]} r={0.04} color={col} />
      <Rod a={[x + 0.36, 0.86, zc]} b={[x, yu, zo]} r={0.035} color={col} /><Rod a={[x - 0.36, 0.86, zc]} b={[x, yu, zo]} r={0.035} color={col} />
      <RBox p={[x, (yl + yu) / 2, zo]} s={[0.14, yu - yl + 0.12, 0.1]} r={0.04} color="#3a3d4a" line={2} />
      <CoilOver a={[x + (rear ? 0.1 : -0.12), yl + 0.04, side * (tz - (rear ? wr : wf) / 2 - 0.3)]} b={[x + (rear ? 0.18 : -0.2), 1.22, side * 0.36]} spring={sp} R={0.1} turns={7} />
    </React.Fragment>); };
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    {/* monocoque + stripes + number roundels */}
    <ToonMesh geo={body} color={color} line={3} crease={45} />
    {[-0.09, 0.09].map((dz) => <group key={dz} position={[0, 0, dz]}><ToonMesh geo={stripeG} color={st} line={1.5} crease={0} noHull /></group>)}
    {[1, -1].map((sd) => <SPlane key={sd} k={"race-num" + num + color} p={[1.75, 0.58, sd * 0.37]} rot={[0, sd > 0 ? 0.08 : PI - 0.08, 0]} s={[0.42, 0.42]} px={[128, 128]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.strokeStyle = "#1e1714"; c.lineWidth = 8; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 6, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#1e1714"; c.font = "900 84px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(num, W / 2, H / 2 + 5); }} />)}
    {/* cockpit: opening, rim, seat back, little steering wheel */}
    <RBox p={[0.2, 0.93, 0]} s={[1.15, 0.12, 0.66]} r={0.05} color="#16151b" line={3} />
    <RBox p={[-0.28, 1.02, 0]} s={[0.16, 0.42, 0.5]} r={0.06} color="#2b2236" line={2} />
    <group position={[0.6, 1.08, 0]} rotation={[0, PI / 2, 0]}><group rotation={[0.35, 0, 0]}><Ring p={[0, 0, 0]} r={0.15} tube={0.025} color="#1e1d24" /></group></group>
    {/* engine cover + airbox + shark fin + exhausts */}
    <ToonMesh geo={coverG} color={color} line={3} crease={45} />
    <RBox p={[-0.55, 1.28, 0]} s={[0.4, 0.34, 0.3]} r={0.1} color={color} line={3} />
    <RBox p={[-0.55, 1.33, 0]} s={[0.06, 0.2, 0.2]} r={0.02} color="#16151b" line={2} />
    <RBox p={[-1.35, 1.2, 0]} s={[1.3, 0.3, 0.04]} r={0.02} color={accent} line={2} rot={[0, 0, 0.08]} />
    {[-0.12, 0.12].map((z) => <group key={z} position={[-2.35, 0.72, z]} rotation={[0, 0, PI / 2 + 0.15]}><ToonMesh geo={cylGeo(0.06, 0.07, 0.4, 12)} color="#b9bfcc" kind="standard" metal={0.85} rough={0.3} line={2} crease={50} /><mesh position={[0, 0.205, 0]} rotation={[-PI / 2, 0, 0]} userData={{ noInk: true }}><circleGeometry args={[0.045, 12]} /><meshBasicMaterial color="#16151b" /></mesh></group>)}
    {/* roll hoop + braces */}
    <group position={[-0.42, 1.0, 0]} rotation={[0, PI / 2, 0]}><Ring p={[0, 0, 0]} r={0.36} tube={0.05} color={hoop} arc={PI} /></group>
    <Rod a={[-0.42, 1.36, 0]} b={[-1.25, 1.06, 0]} r={0.04} color={hoop} />
    {[-0.36, 0.36].map((z) => <Rod key={z} a={[-0.42, 1.0, z]} b={[-0.42, 0.78, z * 1.1]} r={0.05} color={hoop} />)}
    {/* sidepods with intake grilles */}
    {[1, -1].map((sd) => <React.Fragment key={"pod" + sd}>
      <RBox p={[-0.55, 0.52, sd * 0.66]} s={[1.85, 0.5, 0.44]} r={0.14} color={color} line={3} />
      <RBox p={[0.37, 0.56, sd * 0.66]} s={[0.08, 0.38, 0.34]} r={0.03} color="#16151b" line={2} />
      {[-0.12, -0.04, 0.04, 0.12].map((y) => <Box key={y} p={[0.42, 0.56 + y, sd * 0.66]} s={[0.04, 0.025, 0.32]} color="#9aa3b8" line={1} />)}
      <RBox p={[-0.55, 0.79, sd * 0.66]} s={[1.6, 0.05, 0.3]} r={0.02} color={accent} line={1.5} />
      {rivets ? Array.from({ length: 9 }, (_, k) => <Ball key={k} p={[0.2 - k * 0.19, 0.74, sd * 0.89]} r={0.022} color="#f4f4f2" ink={0.012} />) : null}
    </React.Fragment>)}
    {rivets ? Array.from({ length: 8 }, (_, k) => [1, -1].map((sd) => <Ball key={k + "n" + sd} p={[2.95 - k * 0.3, 0.5 + k * 0.03, sd * (0.12 + k * 0.045)]} r={0.02} color="#f4f4f2" ink={0.01} />)) : null}
    {/* front wing: main plane, flap, endplates, nose pylons */}
    <RBox p={[3.0, 0.17, 0]} s={[0.62, 0.06, 2.9]} r={0.025} color={color} line={2.5} crease={30} />
    <RBox p={[2.82, 0.3, 0]} s={[0.36, 0.05, 2.7]} r={0.02} color={accent} line={2.5} crease={30} rot={[0, 0, -0.38]} />
    {[1, -1].map((sd) => <RBox key={"ep" + sd} p={[2.95, 0.3, sd * 1.47]} s={[0.78, 0.38, 0.05]} r={0.04} color={accent} line={2.5} crease={30} />)}
    {[-0.12, 0.12].map((z) => <Box key={z} p={[3.0, 0.3, z]} s={[0.24, 0.2, 0.04]} color="#2b2d36" line={2} />)}
    {/* rear wing */}
    <RBox p={[-2.42, 1.48, 0]} s={[0.6, 0.07, 1.6]} r={0.025} color={accent} line={2.5} crease={30} rot={[0, 0, 0.12]} />
    <RBox p={[-2.6, 1.62, 0]} s={[0.3, 0.05, 1.56]} r={0.02} color={color} line={2.5} crease={30} rot={[0, 0, 0.35]} />
    {[1, -1].map((sd) => <RBox key={"rp" + sd} p={[-2.45, 1.32, sd * 0.82]} s={[0.82, 0.78, 0.05]} r={0.04} color={color} line={2.5} crease={30} />)}
    <Box p={[-2.25, 1.15, 0]} s={[0.2, 0.55, 0.06]} color="#2b2d36" line={2} />
    {/* suspension (exposed) + wheels with lug nuts */}
    {[1, -1].map((sd) => arm(xf, sd as 1 | -1, Rf, false))}{[1, -1].map((sd) => arm(xr, sd as 1 | -1, Rr, true))}
    {[1, -1].map((sd) => <React.Fragment key={"w" + sd}>
      <Wheel p={[xf, Rf, sd * (tz - 0.02)]} R={Rf} w={wf} rim={rm} spin={wheelRot} steer={steer} out={sd as 1 | -1} hub={accent} />
      <Wheel p={[xr, Rr, sd * tz]} R={Rr} w={wr} rim={rm} spin={wheelRot * (Rf / Rr)} out={sd as 1 | -1} hub={accent} />
      <group position={[0.2, 1.02, sd * 0.5]} rotation={[0, 0, 0]}><Rod a={[0, 0, 0]} b={[0.1, 0.12, sd * 0.12]} r={0.015} color="#2b2d36" /><RBox p={[0.1, 0.16, sd * 0.14]} s={[0.1, 0.1, 0.18]} r={0.04} color={color} line={2} /></group>
    </React.Fragment>)}
  </group>);
};

/* =========================== sedan / coupe (v9.1: sculpted, lofted body) =========================== */
export type SedanProps = { p?: V3; yaw?: number; color?: string; trim?: string; seat?: string; interior?: string; wheelRot?: number; steer?: number; windowDown?: [number, number] /* near (+z) front, rear: 0 closed .. 1 fully down */; coupe?: boolean; cutaway?: boolean; plate?: string; s?: number; rim?: string };
export const SEDAN = { L: 8.7, HW: 1.65, belt: 2.04, roof: 3.62, glassZ: 1.5, Rw: 0.78, wx: 2.75, seatTop: 1.22, floor: 0.95 };
// seat points (vehicle-local): Person p = [x, floor, z] with stance "sit" + seat = seatFrac(seatTop - floor)
export const sedanSeat = (row: 0 | 1 = 0, side: 1 | -1 = 1): V3 => [row === 0 ? 0.25 : -1.75, SEDAN.floor, side * 0.78];
export const sedanMirror = (side: 1 | -1 = 1): V3 => [1.78, 2.5, side * 2.05];
export const sedanHandle = (side: 1 | -1 = 1, rear = false): V3 => [rear ? -1.62 : -0.12, 1.86, side * 1.655];
// lower-body side profile: x station -> [bottom, top] (sloped hood, flat beltline, short rising trunk deck, rounded bumpers)
const SED_PROFILE: [number, number, number, number][] = [ // x, bottom, top, half-width
  [4.36, 0.66, 1.3, 1.36], [4.22, 0.56, 1.62, 1.55], [3.9, 0.52, 1.78, 1.63], [3.2, 0.5, 1.9, 1.65], [2.3, 0.5, 2.02, 1.65], [0.0, 0.5, 2.04, 1.65],
  [-2.4, 0.5, 2.05, 1.65], [-3.35, 0.5, 2.1, 1.64], [-3.95, 0.54, 2.04, 1.6], [-4.25, 0.6, 1.8, 1.5], [-4.38, 0.68, 1.42, 1.32]];
const sedTop = (x: number) => { const P = SED_PROFILE; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (x <= a[0] && x >= b[0]) { const k = (a[0] - x) / (a[0] - b[0]); return a[2] + (b[2] - a[2]) * k; } } return P[P.length - 1][2]; };
// curved roofline (greenhouse top) from the windshield header to the rear-glass header
const ROOF: [number, number][] = [[1.32, 3.44], [0.7, 3.58], [-0.4, 3.62], [-1.5, 3.57], [-2.18, 3.44]];
const roofAt = (x: number) => { for (let i = 0; i < ROOF.length - 1; i++) { const a = ROOF[i], b = ROOF[i + 1]; if (x <= a[0] && x >= b[0]) { const k = (a[0] - x) / (a[0] - b[0]); return a[1] + (b[1] - a[1]) * k; } } return x > ROOF[0][0] ? ROOF[0][1] : ROOF[ROOF.length - 1][1]; };
export const Sedan: React.FC<SedanProps> = ({ p = [0, 0, 0], yaw = 0, color = "#d9452f", trim = "#c9cdd8", seat = "#2b2236", interior = "#3a3440", wheelRot = 0, steer = 0, windowDown = [0, 0], coupe, cutaway, plate = "V9 TOON", s = 1, rim }) => {
  const { HW, belt, glassZ: gz, Rw, wx } = SEDAN, dark = "#1e1d24";
  const body = loftGeo(SED_PROFILE.map(([x, b, t, w]) => ({ x, y: (b + t) / 2, h: t - b, w: w * 2, n: 4.2 })), 48);
  const roofG = loftGeo(ROOF.map(([x, y], i) => ({ x, y: y - 0.05, h: 0.14, w: (gz + 0.06) * 2 - (i === 0 || i === ROOF.length - 1 ? 0.12 : 0), n: 6 })), 28);
  const wt = (x: number) => roofAt(x) - 0.1, wb = belt + 0.07;
  const fw: [number, number][] = coupe ? [[2.12, wb], [1.38, wt(1.38)], [0.2, wt(0.2)], [-1.0, wt(-1.0)], [-2.0, wb + 0.5], [-2.3, wb]] : [[2.12, wb], [1.38, wt(1.38)], [0.4, wt(0.4)], [-0.32, wt(-0.32)], [-0.32, wb]];
  const rw: [number, number][] = [[-0.52, wb], [-0.52, wt(-0.52)], [-1.4, wt(-1.4)], [-2.08, wt(-2.08)], [-2.95, wb]];
  const wins = coupe ? [fw] : [fw, rw];
  const seamY = (x: number) => sedTop(x) + 0.004;
  const doorSeams = (sd: number): V3[][] => { const z = sd * (HW + 0.006), y0 = 0.98; return coupe ? [[[1.78, belt, z], [1.78, y0 + 0.1, z], [1.58, y0, z], [-1.6, y0, z], [-1.8, y0 + 0.3, z], [-1.8, belt, z]]]
    : [[[1.78, belt, z], [1.78, y0 + 0.1, z], [1.6, y0, z], [-0.38, y0, z], [-0.38, belt, z]], [[-0.46, belt, z], [-0.46, y0, z], [-1.6, y0, z], [-1.95, y0 + 0.45, z], [-1.95, belt, z]]]; };
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    {/* sculpted lower body: sloped hood, beltline, trunk deck, rounded bumpers */}
    <ToonMesh geo={body} color={color} line={3} crease={55} />
    <RBox p={[0, 0.66, 0]} s={[4.6, 0.3, HW * 2 - 0.08]} r={0.12} color={dark} line={2.5} />
    {/* bumpers: lower lips + side skirts */}
    <RBox p={[4.18, 0.72, 0]} s={[0.4, 0.24, 2.7]} r={0.1} color={dark} line={2.5} />
    <RBox p={[-4.2, 0.74, 0]} s={[0.36, 0.22, 2.6]} r={0.1} color={dark} line={2.5} />
    {/* wheel arches: body-colour lips + dark wells */}
    {[wx, -wx].map((x) => [1, -1].map((sd) => <group key={x + "," + sd} position={[x, Rw, sd * (HW - 0.03)]}><Ring p={[0, 0, 0]} r={Rw + 0.14} tube={0.09} color={color} arc={PI} /></group>))}
    {[wx, -wx].map((x) => [1, -1].map((sd) => <mesh key={"well" + x + sd} position={[x, Rw + 0.02, sd * (HW + 0.004)]} userData={{ noInk: true }}><circleGeometry args={[Rw + 0.1, 28, 0, PI]} /><meshBasicMaterial color="#121116" side={THREE.DoubleSide} /></mesh>))}
    {/* front: grille with chrome surround + slats, swept headlights (projector + DRL), plate */}
    <RBox p={[4.27, 1.12, 0]} s={[0.12, 0.42, 1.5]} r={0.12} color="#16151b" line={2.5} />
    <RBox p={[4.3, 1.12, 0]} s={[0.06, 0.5, 1.6]} r={0.14} color={trim} kind="standard" metal={0.8} rough={0.3} line={2} crease={0} />
    {[-0.12, 0, 0.12].map((y) => <Box key={y} p={[4.34, 1.12 + y, 0]} s={[0.03, 0.035, 1.36]} color="#3a3d4a" line={1} />)}
    {[1, -1].map((sd) => <React.Fragment key={"l" + sd}>
      <group position={[4.02, 1.6, sd * 1.12]} rotation={[0, -sd * 0.42, -0.12]}><RBox p={[0, 0, 0]} s={[0.12, 0.2, 0.7]} r={0.08} color="#2a2f3a" line={2.5} /><RBox p={[0.04, 0.01, -sd * 0.12]} s={[0.06, 0.13, 0.26]} r={0.06} color="#fff8d8" emissive="#fff1b0" ei={0.75} line={1.5} /><RBox p={[0.05, -0.07, sd * 0.12]} s={[0.04, 0.035, 0.36]} r={0.015} color="#e8f6ff" emissive="#dff2ff" ei={0.9} line={1} /></group>
      <group position={[-4.08, 1.78, sd * 1.05]} rotation={[0, sd * 0.32, 0]}><RBox p={[0, 0, 0]} s={[0.12, 0.2, 0.8]} r={0.07} color="#b8141f" emissive="#ff1f2a" ei={0.45} line={2.5} /><RBox p={[-0.04, 0, -sd * 0.18]} s={[0.05, 0.08, 0.3]} r={0.03} color="#ffd8d8" emissive="#ff6a6a" ei={0.5} line={1} /></group>
    </React.Fragment>)}
    <RBox p={[-4.25, 1.78, 0]} s={[0.06, 0.07, 1.4]} r={0.03} color="#b8141f" emissive="#ff1f2a" ei={0.4} line={1.5} />
    {[1, -1].map((e) => <SPlane key={"pl" + e} k={"plate" + plate} p={[e * (e > 0 ? 4.395 : 4.4), e > 0 ? 0.88 : 1.12, 0]} rot={[0, e * PI / 2, 0]} s={[0.95, 0.28]} px={[285, 84]} draw={(c, W, H) => { c.fillStyle = "#fffdf4"; c.fillRect(0, 0, W, H); c.strokeStyle = "#1e1714"; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = "#1e1714"; c.font = "900 50px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(plate, W / 2, H / 2 + 3); }} />)}
    <group position={[-4.32, 0.66, 0.92]} rotation={[0, 0, PI / 2]}><ToonMesh geo={cylGeo(0.09, 0.1, 0.42, 14)} color="#c9cdd8" kind="standard" metal={0.9} rough={0.25} line={2} crease={50} /><mesh position={[0, -0.215, 0]} rotation={[PI / 2, 0, 0]} userData={{ noInk: true }}><circleGeometry args={[0.07, 14]} /><meshBasicMaterial color="#121116" /></mesh></group>
    {/* panel seams: hood shut lines follow the sloped hood, cowl, trunk lid, doors */}
    {[1, -1].map((sd) => <Seam key={"hood" + sd} pts={[2.3, 2.8, 3.3, 3.8, 4.1].map((x) => [x, seamY(x), sd * 1.28] as V3)} />)}
    <Seam pts={[[2.3, seamY(2.3), -1.28], [2.3, seamY(2.3), 1.28]]} />
    <Seam pts={[[-3.2, seamY(-3.2), -1.3], [-3.2, seamY(-3.2), 1.3]]} />{[1, -1].map((sd) => <Seam key={"tr" + sd} pts={[-3.2, -3.6, -3.95].map((x) => [x, seamY(x), sd * 1.3] as V3)} />)}
    {[1, -1].map((sd) => doorSeams(sd).map((pts, i) => <Seam key={sd + "s" + i} pts={pts} line={2.4} />))}
    {[1, -1].map((sd) => <Seam key={"crease" + sd} pts={[[3.9, 1.62, sd * (HW + 0.004)], [0, 1.66, sd * (HW + 0.006)], [-3.9, 1.7, sd * (HW + 0.004)]]} line={1.4} color="#7a2018" />)}
    {[1, -1].map((sd) => (coupe ? [false] : [false, true]).map((rr) => { const [hx, hy, hz] = sedanHandle(sd as 1 | -1, rr); return <React.Fragment key={sd + "h" + rr}>
      <RBox p={[hx, hy, hz]} s={[0.46, 0.15, 0.03]} r={0.012} color="#2a1e22" line={1.5} />
      <RBox p={[hx, hy + 0.01, hz + sd * 0.035]} s={[0.38, 0.08, 0.06]} r={0.03} color={color} line={2.2} crease={0} />
      <RBox p={[hx + 0.17, hy + 0.01, hz + sd * 0.045]} s={[0.06, 0.06, 0.04]} r={0.02} color={trim} kind="standard" metal={0.8} rough={0.3} line={1.5} />
    </React.Fragment>; }))}
    {/* side mirrors with reflective glass */}
    {[1, -1].map((sd) => { const [mx, my, mz] = sedanMirror(sd as 1 | -1); return <React.Fragment key={"m" + sd}>
      <Rod a={[1.98, belt + 0.1, sd * 1.5]} b={[mx + 0.05, my - 0.08, mz - sd * 0.2]} r={0.05} color={dark} />
      <RBox p={[mx, my, mz]} s={[0.34, 0.44, 0.62]} r={0.16} color={color} line={3} />
      <RBox p={[mx + 0.03, my - 0.13, mz + sd * 0.2]} s={[0.24, 0.06, 0.26]} r={0.025} color="#ffb02a" emissive="#ff9a1a" ei={0.55} line={2} />
      <RBox p={[mx, my - 0.21, mz]} s={[0.3, 0.035, 0.56]} r={0.015} color={trim} kind="standard" metal={0.8} rough={0.3} line={1.5} />
      <RBox p={[mx + 0.02, my + 0.14, mz + sd * 0.12]} s={[0.22, 0.03, 0.3]} r={0.015} color="#ffffff" line={0} emissive="#ffffff" ei={0.25} />
      <RBox p={[mx - 0.16, my, mz]} s={[0.04, 0.38, 0.54]} r={0.02} color={trim} kind="standard" metal={0.8} rough={0.3} line={2} />
      <SPlane k="mirror-glass" p={[mx - 0.19, my, mz]} rot={[0, -PI / 2, 0]} s={[0.5, 0.34]} px={[150, 102]} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9fd4ff"); g.addColorStop(0.6, "#e8f4ff"); g.addColorStop(0.61, "#8a8f9c"); g.addColorStop(1, "#5a5f6c"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.6)"; c.save(); c.rotate(-0.5); c.fillRect(20, 30, 14, 160); c.fillRect(46, 30, 5, 160); c.restore(); }} />
    </React.Fragment>; })}
    {/* greenhouse: curved roof, raked A-pillars, sail C-pillars, window frames, glass */}
    {cutaway ? null : <ToonMesh geo={roofG} color={color} line={3} crease={55} />}
    {[1, -1].filter((sd) => !(cutaway && sd > 0)).map((sd) => <React.Fragment key={"gh" + sd}>
      {wins.map((w, i) => <WindowFrame key={i} pts={w} z={sd * (gz - 0.03)} side={sd as 1 | -1} width={0.12} depth={0.1} color={dark} />)}
      {!coupe ? <RBox p={[-0.42, (belt + wt(-0.42)) / 2 + 0.02, sd * gz]} s={[0.16, wt(-0.42) - belt, 0.1]} r={0.03} color={dark} line={2.5} /> : null}
      <Rod a={[2.3, belt + 0.02, sd * (gz - 0.02)]} b={[1.3, ROOF[0][1] - 0.02, sd * (gz - 0.02)]} r={0.08} color={color} />
      <WindowFrame pts={[[-2.1, wt(-2.1) + 0.02], [-2.95, wb - 0.02], [-3.32, belt + 0.02], [-2.22, ROOF[4][1] - 0.02]]} z={sd * (gz - 0.01)} side={sd as 1 | -1} width={0.02} depth={0.12} color={color} />
      {wins.map((w, i) => { const k = sd > 0 ? windowDown[i] ?? 0 : 0, hgt = 1.4; if (k >= 0.98) return <Box key={"g" + i} p={[(w[0][0] + w[w.length - 1][0]) / 2, belt + 0.07, sd * gz]} s={[Math.abs(w[0][0] - w[w.length - 1][0]) - 0.1, 0.03, 0.04]} color="#9fc8e8" line={1.5} />;
        const pts: V3[] = w.map(([x, y]) => [x, y > wb + 0.3 ? Math.max(wb, y - k * hgt) : y, sd * gz] as V3); return <GlassPoly key={"g" + i} pts={pts} />; })}
    </React.Fragment>)}
    {cutaway ? null : <><GlassPoly pts={[[2.3, belt + 0.03, gz - 0.06], [1.32, ROOF[0][1] - 0.04, gz - 0.12], [1.32, ROOF[0][1] - 0.04, -gz + 0.12], [2.3, belt + 0.03, -gz + 0.06]]} tint="rgba(170,210,255,.14)" />
      <GlassPoly pts={[[-3.3, belt + 0.07, -gz + 0.1], [-2.2, ROOF[4][1] - 0.04, -gz + 0.14], [-2.2, ROOF[4][1] - 0.04, gz - 0.14], [-3.3, belt + 0.07, gz - 0.1]]} tint="rgba(150,190,240,.22)" />
      <RBox p={[-3.3, belt + 0.12, 0]} s={[0.08, 0.06, 2.2]} r={0.02} color="#b8141f" emissive="#ff2a2a" ei={0.5} line={1.2} /></>}
    {/* interior: floor, seats, dash with chrome gauges, steering wheel, console */}
    <Box p={[-0.6, SEDAN.floor - 0.04, 0]} s={[5.8, 0.08, HW * 2 - 0.3]} color={interior} line={2} />
    {[1, -1].map((sd) => <group key={"fs" + sd} position={[0.25, 0, sd * 0.78]}>
      <RBox p={[0, 1.08, 0]} s={[1.05, 0.28, 0.98]} r={0.12} color={seat} line={2.5} />
      <RBox p={[-0.62, 1.95, 0]} s={[0.3, 1.4, 0.98]} r={0.14} color={seat} line={2.5} rot={[0, 0, 0.16]} />
      <RBox p={[-0.8, 2.95, 0]} s={[0.24, 0.36, 0.6]} r={0.1} color={seat} line={2.5} rot={[0, 0, 0.16]} />
    </group>)}
    {coupe ? null : <group position={[-1.75, 0, 0]}><RBox p={[0, 1.08, 0]} s={[1.0, 0.28, HW * 2 - 0.5]} r={0.12} color={seat} line={2.5} /><RBox p={[-0.62, 1.9, 0]} s={[0.3, 1.3, HW * 2 - 0.5]} r={0.14} color={seat} line={2.5} rot={[0, 0, 0.18]} /></group>}
    <RBox p={[1.75, 2.08, 0]} s={[0.8, 0.5, gz * 2 - 0.1]} r={0.16} color={interior} line={2.5} />
    {[-1.08, -0.78, -0.48].map((z, i) => <Gauge key={i} p={[1.34, 2.26, z]} rot={[0, -PI / 2, 0]} r={i === 1 ? 0.15 : 0.11} val={0.3 + i * 0.2} />)}
    {[0.45, 0.75].map((z, i) => <Gauge key={"p" + i} p={[1.34, 2.2, z]} rot={[0, -PI / 2, 0]} r={0.1} val={0.6} face="#2b2d36" />)}
    <Rod a={[1.4, 2.1, -0.78]} b={[1.05, 2.28, -0.78]} r={0.04} color={dark} />
    <group position={[1.02, 2.3, -0.78]} rotation={[0, -PI / 2, 0]}><group rotation={[-0.45, 0, steer]}><Ring p={[0, 0, 0]} r={0.27} tube={0.04} color={dark} /><Box p={[0, 0, 0]} s={[0.5, 0.05, 0.05]} color="#3a3a4a" line={1} /></group></group>
    <RBox p={[0.4, 1.15, 0]} s={[1.6, 0.4, 0.34]} r={0.08} color={interior} line={2} />
    {/* wheels */}
    {[wx, -wx].map((x) => [1, -1].map((sd) => <Wheel key={"wh" + x + sd} p={[x, Rw, sd * (HW - 0.2)]} R={Rw} w={0.62} rim={rim ?? trim} spin={wheelRot} steer={x > 0 ? steer : 0} out={sd as 1 | -1} spokes={6} lugs={5} />))}
  </group>);
};

/* =========================== lorry: cab-over cab + full rear body (box / flatbed) =========================== */
export type TruckCabProps = { p?: V3; yaw?: number; color?: string; seat?: string; wall?: string; trim?: string; steer?: number; driver?: 1 | -1 /* driver side (z); a camera in front sees +z on screen-left */; dualSteer?: boolean; cutaway?: boolean; freshener?: number; coffee?: boolean | "console" /* true = dash cup holder (seen through the windshield), "console" = between the seats */; clipboard?: boolean; roofLights?: boolean; chassis?: boolean; wheelRot?: number;
  body?: "box" | "flatbed" | "none" /* v9.1 rear body (default box) */; bodyLen?: number; bodyColor?: string; label?: string; sub?: string; cargo?: React.ReactNode /* flatbed load, placed in deck space (y = deck top, x from the headboard backwards) */ };
// v9.1 cab is 4.1 wide (HW 2.05) with seats at z = +-1.0: a seated full-size puppet with wide hair (afro half-width ~0.85) clears the side posts
// (inner face at 1.89) and the roof liner (6.0) with margin. Keep the driver billboard on cabPerson() (seat front edge).
export const CAB = { floor: 1.9, roof: 6.1, front: 1.95, back: -1.75, HW: 2.05, seatZ: 1.0, seatTop: 2.88, winLow: 3.55, deck: 1.62 };
export const cabSeat = (side: 1 | -1 = -1): V3 => [-0.35, CAB.floor, side * CAB.seatZ];        // seat centre on the cab floor
export const cabPerson = (side: 1 | -1 = -1): V3 => [0.22, CAB.floor, side * CAB.seatZ];       // Person p: billboard at the seat front edge (stance sit, seat = seatFrac(CAB.seatTop - CAB.floor))
export const cabWheel = (side: 1 | -1 = -1): V3 => [0.62, 3.55, side * CAB.seatZ];            // steering-wheel centre
export const cabWheelRim = (side: 1 | -1, hand: 1 | -1, up = 0.12): V3 => { const c = cabWheel(side); return [c[0] - up * 0.35, c[1] + up, c[2] + hand * 0.46]; }; // rim grip points at ~9 / 3 o'clock (+z / -z)
export const TruckCab: React.FC<TruckCabProps> = ({ p = [0, 0, 0], yaw = 0, color = "#f4f4f2", seat = "#2f5bb8", wall = "#e9e6de", trim = "#2b2d36", steer = 0, driver = -1, dualSteer, cutaway, freshener = 0, coffee = true, clipboard = true, roofLights = true, chassis = true, wheelRot = 0, body = "box", bodyLen = 9.5, bodyColor = "#f7f4ea", label = "V9 FREIGHT", sub = "LOGISTICS", cargo }) => {
  const { floor, roof, front: xf, back: xb, HW, winLow, seatZ, deck } = CAB, mid = (xf + xb) / 2, len = xf - xb;
  const bx0 = xb - 0.35, bx1 = bx0 - bodyLen, bmid = (bx0 + bx1) / 2, rearAx = [bx1 + 2.6, bx1 + 1.25], tail = (chassis && body !== "none") ? bx1 - 0.15 : -6.4;
  const ribSeat = (side: 1 | -1) => (<group key={"seat" + side} position={[-0.35, 0, side * seatZ]}>
    <Box p={[0.05, floor + 0.32, 0]} s={[0.6, 0.64, 0.6]} color="#3a3d4a" line={2.5} />
    <RBox p={[0.05, floor + 0.83, 0]} s={[1.1, 0.34, 1.02]} r={0.13} color={seat} line={2.5} />
    {[-0.3, 0, 0.3].map((z) => <RBox key={z} p={[0.08, floor + 1.0, z]} s={[0.95, 0.04, 0.06]} r={0.02} color="#22448e" line={1.2} />)}
    <group position={[-0.58, floor + 1.85, 0]} rotation={[0, 0, 0.1]}>
      <RBox p={[0, 0, 0]} s={[0.3, 1.75, 1.02]} r={0.15} color={seat} line={2.5} />
      {Array.from({ length: 6 }, (_, k) => <RBox key={k} p={[0.16, -0.6 + k * 0.24, 0]} s={[0.04, 0.05, 0.86]} r={0.02} color="#22448e" line={1.2} />)}
      <RBox p={[0, 1.08, 0]} s={[0.26, 0.42, 0.66]} r={0.12} color={seat} line={2.5} />
    </group>
    {[1, -1].map((sd) => <React.Fragment key={sd}><RBox p={[-0.12, floor + 1.32, sd * 0.6]} s={[0.85, 0.12, 0.14]} r={0.05} color="#2b2d36" line={2} rot={[0, 0, -0.05]} /><Rod a={[-0.45, floor + 1.32, sd * 0.6]} b={[-0.5, floor + 0.95, sd * 0.56]} r={0.04} color="#2b2d36" /></React.Fragment>)}
  </group>);
  const steering = (side: 1 | -1) => { const c = cabWheel(side); return (<group key={"sw" + side}>
    <Rod a={[c[0] + 0.55, c[1] - 0.55, c[2]]} b={c} r={0.06} color={trim} />
    <group position={c} rotation={[0, -PI / 2, 0]}><group rotation={[-0.95, 0, steer]}><Ring p={[0, 0, 0]} r={0.48} tube={0.05} color="#1e1d24" /><Box p={[0, 0, 0]} s={[0.9, 0.07, 0.05]} color="#3a3a4a" line={1.5} /><Box p={[0, -0.2, 0]} s={[0.07, 0.4, 0.05]} color="#3a3a4a" line={1.5} /><Cyl p={[0, 0, 0.03]} rt={0.11} h={0.06} color="#2b2d36" line={2} rot={[PI / 2, 0, 0]} /></group></group>
  </group>); };
  const guard = (x: number, sd: number, R: number, w: number) => (<group key={"g" + x + sd}>
    <group position={[x, 1.05, sd * (HW - 0.35)]}><Ring p={[0, 0, 0]} r={R + 0.2} tube={0.07} color={trim} arc={PI} /></group>
    <RBox p={[x, 1.05 + R + 0.24, sd * (HW - 0.35)]} s={[w, 0.06, 0.8]} r={0.03} color={trim} line={2} />
    <RBox p={[x - w / 2 - 0.05, 0.7, sd * (HW - 0.35)]} s={[0.05, 1.0, 0.72]} r={0.02} color="#1e1d24" line={2} />
  </group>);
  return (<group position={p} rotation={[0, yaw, 0]}>
    {/* chassis rails, front axle, rear tandem axle (dual wheels), fuel tank, air tanks, steps, mudguards + flaps */}
    {chassis ? <>
      {[1, -1].map((sd) => <Box key={sd} p={[(xf + tail) / 2, 1.1, sd * 0.85]} s={[xf - tail, 0.42, 0.22]} color="#2b2d36" line={2.5} />)}
      {[-1.2, -4.5, tail + 0.6].map((x) => <Box key={"x" + x} p={[x, 1.1, 0]} s={[0.18, 0.3, 1.7]} color="#2b2d36" line={2} />)}
      {[1, -1].map((sd) => <Wheel key={"fw" + sd} p={[0.62, 1.05, sd * (HW - 0.3)]} R={1.05} w={0.62} rim="#c9cdd8" spin={wheelRot} steer={steer * 0.4} out={sd as 1 | -1} spokes={8} lugs={8} />)}
      {[1, -1].map((sd) => <group key={"fg" + sd} position={[0.62, 1.05, sd * (HW + 0.02)]}><Ring p={[0, 0, 0]} r={1.22} tube={0.08} color={trim} arc={PI} /></group>)}
      {body !== "none" ? rearAx.map((x) => [1, -1].map((sd) => <React.Fragment key={"rw" + x + sd}>
        <Wheel p={[x, 1.05, sd * (HW - 0.35)]} R={1.05} w={0.55} rim="#c9cdd8" spin={wheelRot} out={sd as 1 | -1} spokes={8} lugs={10} />
        <Wheel p={[x, 1.05, sd * (HW - 0.95)]} R={1.05} w={0.55} rim="#9aa3b8" spin={wheelRot} out={sd as 1 | -1} spokes={8} lugs={10} disc={false} />
        <Rod a={[x, 1.05, sd * 0.85]} b={[x, 1.05, sd * (HW - 0.95)]} r={0.1} color="#2b2d36" />
      </React.Fragment>)) : [1, -1].map((sd) => <Wheel key={"rw" + sd} p={[-4.6, 1.05, sd * (HW - 0.35)]} R={1.05} w={0.62} rim="#c9cdd8" spin={wheelRot} out={sd as 1 | -1} spokes={8} lugs={8} />)}
      {body !== "none" ? [1, -1].map((sd) => guard((rearAx[0] + rearAx[1]) / 2, sd, 1.05, rearAx[0] - rearAx[1] + 2.4)) : null}
      <RBox p={[-2.9, 1.2, HW - 0.55]} s={[1.8, 0.8, 0.7]} r={0.3} color="#c9cdd8" kind="standard" metal={0.75} rough={0.3} line={2.5} />
      {[0, 1].map((i) => <ToonMesh key={"at" + i} geo={cylGeo(0.26, 0.26, 1.3, 16)} color="#9aa3b8" p={[-3.2, 1.0 + i * 0.0, -(HW - 0.6) + i * 0.6]} rot={[0, 0, PI / 2]} line={2} crease={50} />)}
      {[1.15, 1.6].map((y, i) => <RBox key={y} p={[1.1, y - 0.3, (HW + 0.05) + i * -0.08]} s={[0.7, 0.08, 0.38]} r={0.03} color="#9aa3b8" line={2} />)}
      {body !== "none" ? <><RBox p={[tail + 0.1, 0.62, 0]} s={[0.22, 0.2, HW * 2 - 0.3]} r={0.06} color="#ffd23a" line={2.5} />{[1, -1].map((sd) => <Rod key={"ur" + sd} a={[tail + 0.1, 0.62, sd * 1.2]} b={[tail + 0.4, 1.3, sd * 0.9]} r={0.05} color="#2b2d36" />)}</> : null}
    </> : null}
    {/* rear body */}
    {body === "box" ? <group>
      <RBox p={[bmid, (deck + 6.35) / 2, 0]} s={[bodyLen, 6.35 - deck, HW * 2 + 0.1]} r={0.08} color={bodyColor} line={3} crease={30} />
      {Array.from({ length: Math.floor(bodyLen / 0.95) + 1 }, (_, k) => bx0 - 0.15 - k * 0.95).filter((x) => x > bx1 + 0.1).map((x) => [1, -1].map((sd) => <Box key={x + "," + sd} p={[x, (deck + 6.35) / 2, sd * (HW + 0.07)]} s={[0.08, 6.25 - deck, 0.05]} color="#d9d5ca" line={1.5} />))}
      {[deck + 0.12, 6.27].map((y) => [1, -1].map((sd) => <Box key={"rail" + y + sd} p={[bmid, y, sd * (HW + 0.08)]} s={[bodyLen + 0.04, 0.14, 0.07]} color="#b8bcc6" line={2} />))}
      {[1, -1].map((sd) => <SPlane key={"lbl" + sd} k={"lorry" + label + sub} p={[bmid + 0.3, 4.1, sd * (HW + 0.12)]} rot={[0, sd > 0 ? 0 : PI, 0]} s={[bodyLen * 0.72, 2.2]} px={[Math.round(bodyLen * 72), 220]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#2f6bff"; c.beginPath(); c.roundRect(0, H * 0.72, W, H * 0.16, 10); c.fill(); c.fillStyle = "#1e1714"; c.font = `900 ${Math.round(H * 0.42)}px Inter, Arial`; c.textBaseline = "middle"; c.fillText(label, 10, H * 0.32); c.fillStyle = "#e5233a"; c.font = `900 ${Math.round(H * 0.16)}px Inter, Arial`; c.fillText(sub, 14, H * 0.62); }} />)}
      {/* rear doors: two leaves, hinges, lock bars, handles, tail lights, reflectors */}
      {[1, -1].map((sd) => <React.Fragment key={"door" + sd}>
        <Box p={[bx1 - 0.03, (deck + 6.35) / 2, sd * HW / 2]} s={[0.05, 6.15 - deck, HW - 0.06]} color="#ece8dc" line={2.5} />
        {[0.2, 0.5, 0.8].map((k) => <Box key={k} p={[bx1 - 0.07, deck + (6.35 - deck) * k, sd * (HW - 0.1)]} s={[0.06, 0.18, 0.22]} color="#8a93a6" line={1.5} />)}
        {[-0.28, 0.28].map((dz) => <Rod key={dz} a={[bx1 - 0.09, deck + 0.25, sd * HW / 2 + dz]} b={[bx1 - 0.09, 6.2, sd * HW / 2 + dz]} r={0.035} color="#9aa3b8" />)}
        <RBox p={[bx1 - 0.12, 3.2, sd * HW / 2 + 0.28]} s={[0.06, 0.4, 0.1]} r={0.02} color="#2b2d36" line={1.5} />
        <RBox p={[bx1 - 0.04, 1.32, sd * (HW - 0.3)]} s={[0.08, 0.26, 0.4]} r={0.05} color="#d8141f" emissive="#ff2a2a" ei={0.45} line={2} />
        <RBox p={[bx1 - 0.04, 1.32, sd * (HW - 0.75)]} s={[0.08, 0.18, 0.22]} r={0.05} color="#ffb02a" emissive="#ff9a1a" ei={0.4} line={2} />
      </React.Fragment>)}
      {[bx0 - 1.2, bmid, bx1 + 1.2].map((x) => [1, -1].map((sd) => <RBox key={"mk" + x + sd} p={[x, deck + 0.35, sd * (HW + 0.1)]} s={[0.18, 0.1, 0.05]} r={0.02} color="#ffb02a" emissive="#ff9a1a" ei={0.5} line={1.5} />))}
    </group> : null}
    {body === "flatbed" ? <group>
      <Box p={[bmid, deck + 0.08, 0]} s={[bodyLen, 0.16, HW * 2 + 0.1]} color="#7a4a2a" line={3} />
      {Array.from({ length: 7 }, (_, k) => <Box key={"pl" + k} p={[bmid, deck + 0.17, -HW + 0.3 + k * (HW * 2 - 0.6) / 6]} s={[bodyLen - 0.1, 0.02, 0.04]} color="#5a3420" line={1} />)}
      {[1, -1].map((sd) => <Box key={"sr" + sd} p={[bmid, deck + 0.05, sd * (HW + 0.06)]} s={[bodyLen, 0.3, 0.1]} color="#2b2d36" line={2.5} />)}
      {Array.from({ length: 8 }, (_, k) => bx0 - 0.5 - k * (bodyLen - 1) / 7).map((x) => [1, -1].map((sd) => <Box key={"sp" + x + sd} p={[x, deck + 0.05, sd * (HW + 0.13)]} s={[0.14, 0.34, 0.06]} color="#ffd23a" line={1.5} />))}
      <Box p={[bx0 - 0.1, deck + 1.2, 0]} s={[0.16, 2.2, HW * 2]} color="#2b2d36" line={3} />
      {Array.from({ length: 6 }, (_, k) => <Box key={"hb" + k} p={[bx0 - 0.2, deck + 0.4 + k * 0.33, 0]} s={[0.06, 0.06, HW * 2 - 0.2]} color="#8a93a6" line={1.2} />)}
      {[1, -1].map((sd) => <RBox key={"tl" + sd} p={[bx1 - 0.04, deck - 0.1, sd * (HW - 0.3)]} s={[0.08, 0.24, 0.4]} r={0.05} color="#d8141f" emissive="#ff2a2a" ei={0.45} line={2} />)}
      {cargo ? <group position={[bx0 - 0.4, deck + 0.18, 0]}>{cargo}</group> : null}
    </group> : null}
    {/* cab shell: floor, back wall, roof, side walls below the windows, posts, front face (grille, bumper, lights) */}
    <Box p={[mid, floor - 0.08, 0]} s={[len, 0.16, HW * 2]} color="#2a2a32" line={2.5} />
    <SPlane k="cab-floor-rib2" p={[mid, floor + 0.005, 0]} rot={[-PI / 2, 0, 0]} s={[len - 0.1, HW * 2 - 0.1]} px={[256, 180]} draw={(c, W, H) => { c.fillStyle = "#33333c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#24242b"; c.lineWidth = 4; for (let x = 6; x < W; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } }} />
    <Box p={[xb - 0.06, (floor + roof) / 2, 0]} s={[0.12, roof - floor, HW * 2]} color={wall} line={2.5} />
    <RBox p={[xb + 0.01, 4.6, 0]} s={[0.05, 0.9, 1.8]} r={0.06} color="#9fc8e8" line={2} />
    <RBox p={[mid, roof + 0.12, 0]} s={[len + 0.1, 0.3, HW * 2 + 0.1]} r={0.12} color={color} line={3} />
    <Box p={[mid, roof - 0.05, 0]} s={[len - 0.1, 0.06, HW * 2 - 0.1]} color={wall} line={1.5} />
    <RBox p={[xb - 0.2, roof + 0.55, 0]} s={[0.9, 0.6, HW * 2 - 0.2]} r={0.28} color={color} line={3} />
    {[1, -1].filter((sd) => !(cutaway && sd > 0)).map((sd) => <React.Fragment key={"sw" + sd}>
      <Box p={[mid, (floor + winLow) / 2, sd * HW]} s={[len, winLow - floor, 0.1]} color={color} line={3} />
      <Box p={[mid, (floor + winLow) / 2, sd * (HW - 0.07)]} s={[len - 0.1, winLow - floor - 0.1, 0.04]} color={wall} line={1.5} />
      <Box p={[xb + 0.15, (winLow + roof) / 2, sd * HW]} s={[0.3, roof - winLow, 0.1]} color={color} line={3} />
      <Box p={[-0.55, (winLow + roof) / 2, sd * HW]} s={[0.2, roof - winLow, 0.1]} color={color} line={3} />
      <GlassPoly pts={[[-0.45, winLow, sd * HW], [xf - 0.15, winLow, sd * HW], [xf - 0.15, roof - 0.15, sd * HW], [-0.45, roof - 0.15, sd * HW]]} tint="rgba(170,210,255,.12)" />
      <Seam pts={[[xf - 0.1, floor + 0.15, sd * (HW + 0.06)], [-0.6, floor + 0.15, sd * (HW + 0.06)], [-0.6, winLow, sd * (HW + 0.06)]]} />
      <RBox p={[-0.3, 3.1, sd * (HW + 0.07)]} s={[0.4, 0.1, 0.06]} r={0.03} color={trim} line={2} />
      <Rod a={[xf - 0.05, 4.6, sd * (HW - 0.05)]} b={[xf + 0.25, 4.7, sd * (HW + 0.6)]} r={0.04} color={trim} />
      <Rod a={[xf - 0.05, 4.0, sd * (HW - 0.05)]} b={[xf + 0.25, 3.95, sd * (HW + 0.6)]} r={0.04} color={trim} />
      <RBox p={[xf + 0.25, 4.3, sd * (HW + 0.62)]} s={[0.16, 1.0, 0.42]} r={0.08} color={trim} line={2.5} />
      <RBox p={[xf + 0.16, 4.3, sd * (HW + 0.62)]} s={[0.03, 0.9, 0.34]} r={0.02} color="#bfe0ff" kind="standard" metal={0.6} rough={0.2} line={1.5} />
    </React.Fragment>)}
    {[1, -1].map((sd) => <Box key={"ap" + sd} p={[xf - 0.04, (winLow + roof) / 2, sd * (HW - 0.08)]} s={[0.16, roof - winLow, 0.16]} color={color} line={3} />)}
    <RBox p={[xf + 0.02, 2.4, 0]} s={[0.2, 2.2, HW * 2]} r={0.1} color={color} line={3} />
    <RBox p={[xf + 0.13, 2.45, 0]} s={[0.05, 1.1, 2.5]} r={0.04} color="#2b2d36" line={2.5} />
    {[-0.36, -0.18, 0, 0.18, 0.36].map((y) => <Box key={y} p={[xf + 0.17, 2.45 + y, 0]} s={[0.03, 0.06, 2.4]} color="#9aa3b8" line={1} />)}
    <RBox p={[xf + 0.2, 1.18, 0]} s={[0.36, 0.42, HW * 2 + 0.1]} r={0.12} color={trim} line={3} />
    {[1, -1].map((sd) => <RBox key={"hl" + sd} p={[xf + 0.14, 1.75, sd * 1.5]} s={[0.1, 0.32, 0.6]} r={0.06} color="#fff6c8" emissive="#fff1b0" ei={0.5} line={2.5} />)}
    {/* windshield: wipers, frame, reflection streaks */}
    <GlassPoly pts={[[xf, winLow - 0.05, HW - 0.1], [xf - 0.1, roof - 0.12, HW - 0.1], [xf - 0.1, roof - 0.12, -HW + 0.1], [xf, winLow - 0.05, -HW + 0.1]]} tint="rgba(170,210,255,.1)" />
    <Box p={[xf + 0.02, winLow - 0.08, 0]} s={[0.16, 0.12, HW * 2]} color={color} line={2.5} />
    {[-0.9, 0.9].map((z) => <Rod key={z} a={[xf + 0.08, winLow + 0.02, z - 0.6]} b={[xf + 0.08, winLow + 0.1, z + 0.45]} r={0.025} color="#1e1d24" />)}
    {/* sun visors, amber roof markers */}
    {[1, -1].map((sd) => <RBox key={"vz" + sd} p={[xf - 0.45, roof - 0.28, sd * seatZ]} s={[0.55, 0.06, 1.0]} r={0.03} color="#cfcac0" line={2} rot={[0, 0, 0.3]} />)}
    {roofLights ? [-1.4, -0.7, 0, 0.7, 1.4].map((z) => <React.Fragment key={"rl" + z}><RBox p={[xf - 0.12, roof + 0.33, z]} s={[0.2, 0.14, 0.36]} r={0.06} color="#ffa42a" emissive="#ff9a1a" ei={0.7} line={2} /><GlowS p={[xf, roof + 0.36, z]} r={0.35} color="rgba(255,170,60,1)" o={0.35} /></React.Fragment>) : null}
    {/* dashboard, gauges, console + cup, clipboard, freshener, seats, wheels */}
    <RBox p={[xf - 0.42, 3.2, 0]} s={[0.75, 0.62, HW * 2 - 0.15]} r={0.14} color="#3a3d4a" line={2.5} />
    <RBox p={[xf - 0.3, 3.53, 0]} s={[0.62, 0.05, HW * 2 - 0.3]} r={0.02} color="#2b2d36" line={1.5} />
    {[-0.25, 0, 0.25].map((dz, i) => <Gauge key={i} p={[xf - 0.8, 3.32, driver * seatZ + dz]} rot={[0, -PI / 2, 0]} r={i === 1 ? 0.13 : 0.1} val={0.25 + i * 0.25} />)}
    <RBox p={[0.25, floor + 0.38, 0]} s={[1.4, 0.76, 0.5]} r={0.1} color="#3a3d4a" line={2.5} />
    <Cyl p={[0.45, floor + 0.78, 0]} rt={0.14} h={0.06} color="#2b2d36" line={2} />
    {coffee === "console" ? <CoffeeCup p={[0.45, floor + 0.72, 0]} s={1.1} /> : coffee ? <><Cyl p={[xf - 0.52, 3.56, -driver * 0.12]} rt={0.15} h={0.05} color="#2b2d36" line={2} /><CoffeeCup p={[xf - 0.52, 3.56, -driver * 0.12]} s={1.15} /></> : null}
    {clipboard ? <Clipboard p={[xf - 0.32, 3.57, -driver * (seatZ + 0.05)]} rot={[0, PI / 2 + 0.25, 0.04]} s={1.05} /> : null}
    <AirFreshener p={[xf - 0.25, roof - 0.15, 0.05]} swing={freshener} L={0.5} />
    {ribSeat(-1)}{ribSeat(1)}
    {steering(driver)}{dualSteer ? steering(-driver as 1 | -1) : null}
  </group>);
};
export const Lorry = TruckCab; // v9.1 alias: the full lorry (cab + rear body)

/* =========================== camera presets (vehicle macro framing) =========================== */
// vehicle-local -> world for a vehicle at p with yaw (same convention as the components)
export const vehicleToWorld = (p: V3, yaw: number, q: V3): V3 => [p[0] + q[0] * Math.cos(yaw) + q[2] * Math.sin(yaw), p[1] + q[1], p[2] - q[0] * Math.sin(yaw) + q[2] * Math.cos(yaw)];
type VP = { p?: V3; yaw?: number };
// door-mirror macro: the mirror housing fills a lower foreground corner, the eye looks past it through the (open) front window at the seat.
// back = lens offset along the car (+ forward of the mirror: housing front + passenger; - behind it: the reflective mirror glass + dash gauges face the lens), out = outward, look = interior target (vehicle-local)
export const mirrorMacro = (t: number, v: VP = {}, o: { side?: 1 | -1; back?: number; out?: number; up?: number; look?: V3; fov?: number } = {}): Key => {
  const sd = o.side ?? 1, m = sedanMirror(sd), P = v.p ?? [0, 0, 0], Y = v.yaw ?? 0;
  const cam: V3 = [m[0] + (o.back ?? 0.85), m[1] + (o.up ?? 0.42), m[2] + sd * (o.out ?? 0.6)], look: V3 = o.look ?? [0.1, 2.55, sd * 0.6];
  return { t, pos: vehicleToWorld(P, Y, cam), look: vehicleToWorld(P, Y, look), fov: o.fov ?? 40 };
};
// door-handle macro: lens a hand-span off the door skin, handle in the foreground, sliding toward the window
export const handleMacro = (t: number, v: VP = {}, o: { side?: 1 | -1; rear?: boolean; dist?: number; fov?: number } = {}): Key => {
  const sd = o.side ?? 1, h = sedanHandle(sd, o.rear), P = v.p ?? [0, 0, 0], Y = v.yaw ?? 0;
  return { t, pos: vehicleToWorld(P, Y, [h[0] + 0.9, h[1] + 0.25, h[2] + sd * (o.dist ?? 0.75)]), look: vehicleToWorld(P, Y, [h[0] - 0.6, h[1] + 0.45, h[2] - sd * 0.4]), fov: o.fov ?? 42 };
};
// straight-on through-the-windshield cab shot (dist = distance in front of the glass); centred between the seats
export const windshieldShot = (t: number, v: VP = {}, o: { dist?: number; y?: number; z?: number; lookY?: number; fov?: number } = {}): Key => {
  const P = v.p ?? [0, 0, 0], Y = v.yaw ?? 0;
  return { t, pos: vehicleToWorld(P, Y, [CAB.front + (o.dist ?? 4.6), o.y ?? 4.5, o.z ?? 0]), look: vehicleToWorld(P, Y, [-0.4, o.lookY ?? 3.9, (o.z ?? 0) * 0.3]), fov: o.fov ?? 46 };
};
// windshield-piercing move: exterior wide -> push THROUGH the glass -> settle inside on the driver (3 keys from t0 to t1)
export const windshieldPierce = (t0: number, t1: number, v: VP = {}, side: 1 | -1 = -1): Key[] => {
  const tm = t0 + (t1 - t0) * 0.55, P = v.p ?? [0, 0, 0], Y = v.yaw ?? 0, d = cabSeat(side);
  return [windshieldShot(t0, v, { dist: 9, y: 4.2, fov: 50 }), { t: tm, pos: vehicleToWorld(P, Y, [CAB.front + 0.4, 4.4, side * 0.4]), look: vehicleToWorld(P, Y, [d[0], 4.1, d[2]]), fov: 46 },
    { t: t1, pos: vehicleToWorld(P, Y, [CAB.front - 0.55, 4.3, -side * 0.5]), look: vehicleToWorld(P, Y, [d[0], 4.0, d[2]]), fov: 44 }];
};
// driver POV: eye just behind the wheel looking out of the windshield
export const cabPOV = (t: number, v: VP = {}, side: 1 | -1 = -1): Key => { const P = v.p ?? [0, 0, 0], Y = v.yaw ?? 0, s = cabSeat(side); return { t, pos: vehicleToWorld(P, Y, [s[0] + 0.1, 4.75, s[2]]), look: vehicleToWorld(P, Y, [8, 3.9, s[2]]), fov: 58 }; };
void INK;
