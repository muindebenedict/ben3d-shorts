// v11 rigs + canyon roads (first used in videos/LiftAxle.tsx). Logged in rules/ACTION-LIBRARY.md (v11).
// All toon-inked in the v9 warm ink. Vehicles head +x, ground y = 0, real-ish scale for PERSON_H 3.75 (cartoon-chunky proportions).
//   SemiRig     conventional long-nose tractor (chrome grille, bumper, fenders, west-coast mirrors, stacks, fuel tanks, sleeper, roof fairing,
//               furnished cab: seats, wheel, dash gauges, SwitchPanel, freshener, cup) + articulated trailer (`hitch` = trailer yaw vs tractor):
//               box (ribbed, livery, rear doors, conspicuity tape) | flatbed (+ `cargo`, SteelCoil) | none; 1-2 fixed trailer axles and 0-2
//               LIFT AXLES (`lift` 0 = on the road .. 1 = raised: trailing arms, air bellows, hoses). `lockRear` freezes the trailer wheels (skid).
//   SwitchPanel dash panel: guarded big toggle (`on` 0 up .. 1 down), flip cover, LED, labels. Local face +z.
//   SuspensionBridge  aging steel suspension bridge across x: riveted rusty towers, parabolic main cables, hangers that SNAP (whip + sparks),
//               deck panels on a live `sag(x)` deflection, side trusses, railings, red warning beacons (`alarm`).
//   RockMass    textured (assets/textures/cliff_side, CC0) noise-displaced rock (box | cyl base), ink hull. Canyon walls, ledges, mesas.
//   RoadRibbon  asphalt strip along a polyline (+ painted edge / centre lines). Guardrail (W-beam on posts along a polyline, `dent`).
//   RoadSign    post-mounted sign (custom canvas art). ShoppingCart (wire basket, castors, one jammed). SkidMarks. SteelCoil.
//   Path helpers: hairpinPath (straight -> semicircle -> straight), pathAt(s), rigOnPath (tractor + trailer pose on any path).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ToonMesh, RBox, Box, Cyl, Ball, hullMaterial, inkW, worldInk, TOON_RAMP } from "./toon";
import { V3, useAsset, assetUrl, clamp, lerp } from "./kit";
import { SPlane, GlowS, Ring, staticTex } from "./extra2";
import { Wheel, Rod, GlassPoly, Seam, Gauge, CoffeeCup, AirFreshener, Clipboard } from "./vehicles";

const PI = Math.PI;
const gC = new Map<string, THREE.BufferGeometry>();
const cg = (key: string, make: () => THREE.BufferGeometry) => { let g = gC.get(key); if (!g) { g = make(); gC.set(key, g); } return g; };
const unitCyl = (n = 10) => cg("ucyl" + n, () => new THREE.CylinderGeometry(1, 1, 1, n));
// stretched rod (unit cylinder scaled): cheap per-frame members whose length changes (hangers, hoses)
export const Strut: React.FC<{ a: V3; b: V3; r?: number; color?: string; line?: number }> = ({ a, b, r = 0.06, color = "#2b2d36", line = 2 }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-3) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}><ToonMesh geo={unitCyl()} s={[r, L, r]} color={color} line={line} crease={0} /></group>;
};
// open half-shell (fenders): radius r, length along z, top half arc; double-sided toon + ink hull
export const Shell: React.FC<{ p: V3; r: number; len: number; color: string; arc?: number; rot?: V3 }> = ({ p, r, len, color, arc = PI, rot }) => {
  const geo = cg(`shell${r},${len},${arc}`, () => { const g = new THREE.CylinderGeometry(r, r, len, 28, 1, true, PI / 2 + (PI - arc) / 2, arc); g.rotateX(PI / 2); return g; });
  const { size } = useThree();
  return (<group position={p} rotation={rot}><mesh geometry={geo} userData={{ inked: true }}><meshToonMaterial color={color} gradientMap={TOON_RAMP} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geo} material={hullMaterial(worldInk(), inkW(3) * 0.5, [size.width, size.height])} userData={{ inked: true }} /></group>);
};
const label = (c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, fill: string, stroke?: string, align: CanvasTextAlign = "center") => {
  c.font = `900 ${px}px Inter, Arial`; c.textAlign = align; c.textBaseline = "middle"; if (stroke) { c.lineJoin = "round"; c.lineWidth = px * 0.18; c.strokeStyle = stroke; c.strokeText(text, x, y); } c.fillStyle = fill; c.fillText(text, x, y);
};

/* =========================== textured rock (canyon walls, ledges, mesas) =========================== */
const nz = (x: number, y: number, z: number, s: number) => Math.sin(x * 0.21 + s) * Math.cos(z * 0.17 + s * 1.7) * 0.5 + Math.sin(y * 0.33 + x * 0.11 + s * 2.3) * 0.3 + Math.sin(z * 0.5 + y * 0.4 + s * 0.7) * 0.2 + Math.sin(x * 0.9 + z * 0.8 + s) * 0.12 + Math.sin(y * 1.3 + z * 1.1 + s * 3) * 0.06;
export function rockGeo(kind: "box" | "cyl", w: number, h: number, d: number, seed: number, amp: number, ts: number, flatTop = 0) {
  return cg(`rock${kind},${w},${h},${d},${seed},${amp},${ts},${flatTop}`, () => {
    const g = kind === "cyl" ? new THREE.CylinderGeometry(w / 2, (w / 2) * 1.08, h, Math.max(24, Math.round(w * 1.2)), Math.max(6, Math.round(h / 2.5)), false)
      : new THREE.BoxGeometry(w, h, d, Math.max(4, Math.round(w / 2.4)), Math.max(4, Math.round(h / 2.4)), Math.max(4, Math.round(d / 2.4)));
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i), nx = N.getX(i);
      if (kind === "cyl" && Math.abs(ny) < 0.5) uv.setXY(i, (Math.atan2(x, z) * w / 2) / ts, y / ts); else if (Math.abs(ny) > 0.5) uv.setXY(i, x / ts, z / ts); else if (Math.abs(nx) > 0.5) uv.setXY(i, z / ts, y / ts); else uv.setXY(i, x / ts, y / ts);
      const top = flatTop > 0 && y > h / 2 - 0.01 ? 0 : 1, k = amp * (y > h / 2 - 0.01 ? (flatTop > 0 ? 0.05 : 0.6) : 1);
      const R = Math.hypot(x, z) || 1, rx = kind === "cyl" ? x / R : 0, rz = kind === "cyl" ? z / R : 0, n0 = nz(x, y, z, seed);
      P.setXYZ(i, x + (kind === "cyl" ? rx * n0 * k : n0 * k), y + top * amp * 0.35 * nz(x, y, z, seed + 3), z + (kind === "cyl" ? rz * n0 * k : nz(x, y, z, seed + 7) * k));
    }
    g.computeVertexNormals(); return g;
  });
}
const texC = new Map<string, THREE.Texture>();
export const useRockTex = (src = "textures/cliff_side") => {
  const img = useAsset("rocktex:" + src, () => new THREE.TextureLoader().loadAsync(assetUrl(`${src}/diff.jpg`)));
  if (!img) return undefined; let t = texC.get(src); if (!t) { t = img.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; texC.set(src, t); } return t;
};
/* <RockMass p s={[w,h,d]} /> p = centre of the base footprint top? no: p = geometric centre. kind "cyl": w = diameter, d ignored. ts = world units per texture tile. */
export const RockMass: React.FC<{ p: V3; s: V3; kind?: "box" | "cyl"; seed?: number; amp?: number; ts?: number; tint?: string; rot?: V3; flatTop?: boolean; src?: string; ink?: boolean }> = ({ p, s, kind = "box", seed = 1, amp = 1.6, ts = 14, tint = "#ffffff", rot, flatTop, src, ink = true }) => {
  const tex = useRockTex(src); const { size } = useThree();
  const geo = rockGeo(kind, s[0], s[1], s[2], seed, amp, ts, flatTop ? 1 : 0);
  if (!tex) return null;
  return (<group position={p} rotation={rot}><mesh geometry={geo} userData={{ inked: true }}><meshToonMaterial map={tex} color={tint} gradientMap={TOON_RAMP} /></mesh>
    {ink ? <mesh geometry={geo} material={hullMaterial(worldInk(), inkW(3.2) * 0.5, [size.width, size.height])} userData={{ inked: true }} /> : null}</group>);
};

/* =========================== roads =========================== */
export type P2 = [number, number];
// strip along a polyline (x, z) at height y; u across, v along (world units / tile)
function ribbonGeo(pts: P2[], w: number, tile: number, off = 0) {
  return cg("rib" + JSON.stringify(pts.map((q) => [Math.round(q[0] * 100), Math.round(q[1] * 100)])) + w + "," + tile + "," + off, () => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []; let acc = 0;
    pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L; const nx = -tz, nzz = tx;
      if (i > 0) acc += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]);
      pos.push(q[0] + nx * (off - w / 2), 0, q[1] + nzz * (off - w / 2), q[0] + nx * (off + w / 2), 0, q[1] + nzz * (off + w / 2)); uv.push(0, acc / tile, w / tile, acc / tile);
      if (i > 0) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
}
const asphaltTex = () => staticTex("v11asphalt", [256, 256], (c, W, H) => { c.fillStyle = "#4a4b52"; c.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const x = (i * 7919) % W, y = (i * 104729) % H, v = 60 + ((i * 31) % 40); c.fillStyle = `rgba(${v},${v},${v + 6},.55)`; c.fillRect(x, y, 2, 2); } c.strokeStyle = "rgba(25,25,30,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.2, 0); c.bezierCurveTo(W * 0.3, H * 0.3, W * 0.1, H * 0.6, W * 0.25, H); c.stroke(); });
export const RoadRibbon: React.FC<{ pts: P2[]; w?: number; y?: number; color?: string; lines?: boolean; dash?: boolean; tile?: number }> = ({ pts, w = 12, y = 0.02, color = "#ffffff", lines = true, tile = 8 }) => {
  const tex = useMemo(() => { const t = asphaltTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }, []);
  const dashTex = useMemo(() => { const t = staticTex("v11dash", [16, 128], (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H * 0.55); }).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }, []);
  return (<group position={[0, y, 0]}>
    <mesh geometry={ribbonGeo(pts, w, tile)} userData={{ noInk: true }}><meshToonMaterial map={tex} color={color} gradientMap={TOON_RAMP} side={THREE.DoubleSide} /></mesh>
    {lines ? <>{[-1, 1].map((sd) => <mesh key={sd} geometry={ribbonGeo(pts, 0.22, 3, sd * (w / 2 - 0.45))} position={[0, 0.01, 0]}><meshBasicMaterial color="#f4f1e6" side={THREE.DoubleSide} /></mesh>)}
      {[-0.17, 0.17].map((o) => <mesh key={o} geometry={ribbonGeo(pts, 0.16, 5, o)} position={[0, 0.012, 0]}><meshBasicMaterial map={dashTex} transparent alphaTest={0.3} side={THREE.DoubleSide} /></mesh>)}</> : null}
  </group>);
};
// W-beam guardrail on posts along a polyline; dent = { at: index along pts, depth, width (points) }
export const Guardrail: React.FC<{ pts: P2[]; y?: number; every?: number; dent?: { at: number; depth: number; w: number }; out?: 1 | -1 }> = ({ pts, y = 0, every = 2, dent, out = 1 }) => {
  const nrm = (i: number): P2 => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const tx = b[0] - a[0], tz = b[1] - a[1], L = Math.hypot(tx, tz) || 1; return [(-tz / L) * out, (tx / L) * out]; };
  const P = pts.map((q, i) => { const d = dent ? dent.depth * Math.exp(-Math.pow((i - dent.at) / dent.w, 2)) : 0, n = nrm(i); return [q[0] + n[0] * d, q[1] + n[1] * d] as P2; });
  return (<group position={[0, y, 0]}>
    {P.slice(1).map((q, i) => { const a = P[i], L = Math.hypot(q[0] - a[0], q[1] - a[1]), yaw = -Math.atan2(q[1] - a[1], q[0] - a[0]); return (<group key={i} position={[(a[0] + q[0]) / 2, 0, (a[1] + q[1]) / 2]} rotation={[0, yaw, 0]}>
      <Box p={[0, 0.95, 0]} s={[L + 0.05, 0.42, 0.12]} color="#c9ced8" line={1.6} />
      <Box p={[0, 0.95, 0.07]} s={[L + 0.05, 0.08, 0.04]} color="#8a93a6" line={0} />
    </group>); })}
    {P.filter((_, i) => i % Math.max(1, Math.round(every)) === 0).map((q, i) => <Box key={"p" + i} p={[q[0], 0.55, q[1]]} s={[0.16, 1.1, 0.16]} color="#7a7f8a" line={1.5} />)}
  </group>);
};
export const RoadSign: React.FC<{ p: V3; yaw?: number; w?: number; h?: number; post?: number; k: string; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; px?: [number, number]; posts?: 1 | 2; tilt?: number; postColor?: string }> = ({ p, yaw = 0, w = 3, h = 3, post = 3.2, k, draw, px, posts = 1, tilt = 0, postColor = "#9aa3b8" }) => (
  <group position={p} rotation={[0, yaw, 0]}><group rotation={[0, 0, tilt]}>
    {(posts === 1 ? [0] : [-w * 0.32, w * 0.32]).map((x) => <Cyl key={x} p={[x, (post + h * 0.5) / 2, -0.08]} rt={0.09} h={post + h * 0.5} color={postColor} line={2} />)}
    <Box p={[0, post + h / 2, -0.04]} s={[w + 0.1, h + 0.1, 0.06]} color="#2b2d36" line={2.5} />
    <SPlane k={k} p={[0, post + h / 2, 0.005]} s={[w, h]} px={px ?? [Math.round(w * 140), Math.round(h * 140)]} draw={draw} />
  </group></group>
);
export const SkidMarks: React.FC<{ pts: P2[]; w?: number; o?: number; gap?: number }> = ({ pts, w = 0.55, o = 0.85, gap = 0 }) => pts.length < 2 ? null : (
  <group position={[0, 0.03, 0]}>{(gap ? [-gap / 2, gap / 2] : [0]).map((g) => <mesh key={g} geometry={ribbonGeo(pts, w, 4, g)} userData={{ noInk: true }}><meshBasicMaterial color="#141216" transparent opacity={o} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}</group>
);

/* =========================== paths (hairpin) =========================== */
export type PathPt = { x: number; z: number; yaw: number }; // yaw: Three rotation.y for a vehicle heading along the path (heading +x at yaw 0)
// straight A along +x at z = +R (s < 0), semicircle around (0, 0) through (R, 0) (0 <= s <= PI R), straight B along -x at z = -R (s > PI R)
export const hairpinAt = (s: number, R: number): PathPt => {
  if (s < 0) return { x: s, z: R, yaw: 0 };
  const L = PI * R; if (s > L) return { x: -(s - L), z: -R, yaw: PI };
  const th = s / R; return { x: R * Math.sin(th), z: R * Math.cos(th), yaw: th };
};
export const hairpinPts = (R: number, s0: number, s1: number, n = 80): P2[] => Array.from({ length: n + 1 }, (_, i) => { const q = hairpinAt(lerp(s0, s1, i / n), R); return [q.x, q.z] as P2; });
// tractor + trailer pose on a path: drive axle at arc length s; steer axle ahead by TR.steerX; trailer axle group behind by `back`
export const rigOnPath = (s: number, at: (s: number) => PathPt, back = 15.9) => {
  const d = at(s), f = at(s + TR.steerX), r = at(s - back);
  const yaw = -Math.atan2(f.z - d.z, f.x - d.x), tyaw = -Math.atan2(d.z - r.z, d.x - r.x);
  let hitch = tyaw - yaw; while (hitch > PI) hitch -= 2 * PI; while (hitch < -PI) hitch += 2 * PI;
  return { p: [d.x, 0, d.z] as V3, yaw, hitch };
};

/* =========================== switch panel =========================== */
export const SwitchPanel: React.FC<{ p: V3; rot?: V3; s?: number; on: number /* 0 up (axles raised) .. 1 down */; cover?: number; t?: number }> = ({ p, rot, s = 1, on, cover = 1, t = 0 }) => {
  const a = lerp(PI / 2 - 0.62, PI / 2 + 0.62, clamp(on)), led = on > 0.5 ? "#35e06a" : "#ffb02a", blink = 0.75 + 0.25 * Math.sin(t * 9);
  return (<group position={p} rotation={rot} scale={s}>
    <RBox p={[0, 0, -0.06]} s={[1.24, 0.86, 0.1]} r={0.05} color="#2b2d36" line={2.5} />
    <SPlane k="sw-face4" p={[0, 0, 0.0]} s={[1.18, 0.8]} px={[472, 320]} draw={(c, W, H) => { c.fillStyle = "#33353f"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H * 0.2); label(c, "LIFT AXLES", W / 2, H * 0.11, 44, "#1e1714");
      label(c, "UP", W * 0.5, H * 0.33, 30, "#f4f1e6"); label(c, "DOWN", W * 0.5, H * 0.92, 30, "#f4f1e6"); label(c, "AIR", W * 0.15, H * 0.9, 24, "#9aa3b8"); label(c, "LED", W * 0.86, H * 0.9, 24, "#9aa3b8");
      for (const [x, y] of [[0.04, 0.27], [0.96, 0.27], [0.04, 0.96], [0.96, 0.96]]) { c.fillStyle = "#9aa3b8"; c.beginPath(); c.arc(W * x, H * y, 7, 0, 7); c.fill(); } }} />
    <Gauge p={[-0.4, -0.04, 0.02]} r={0.15} val={0.62} />
    <Ball p={[0.42, -0.04, 0.04]} r={0.06} color={led} ink={0.02} />
    <GlowS p={[0.42, -0.04, 0.1]} r={0.22} color={on > 0.5 ? "rgba(60,255,120,1)" : "rgba(255,180,60,1)"} o={0.8 * blink} />
    <ToonMesh geo={unitCyl(16)} s={[0.13, 0.08, 0.13]} rot={[PI / 2, 0, 0]} p={[0, -0.04, 0.04]} color="#c9cdd8" kind="standard" metal={0.8} rough={0.3} line={2} crease={0} />
    <group position={[0, -0.04, 0.07]} rotation={[a, 0, 0]}>
      <ToonMesh geo={unitCyl(10)} s={[0.04, 0.36, 0.04]} p={[0, 0.18, 0]} color="#d9dde6" kind="standard" metal={0.8} rough={0.25} line={2} crease={0} />
      <Ball p={[0, 0.38, 0]} r={0.075} color="#e5233a" ink={0.025} />
    </group>
    {/* hinged red safety cover above the toggle */}
    <group position={[0, 0.2, 0.06]} rotation={[-cover * 1.9, 0, 0]}><RBox p={[0, -0.2, 0.06]} s={[0.36, 0.42, 0.04]} r={0.02} color="#d8141f" line={2} /><Box p={[0, 0, 0.02]} s={[0.4, 0.05, 0.06]} color="#9aa3b8" line={1.2} /></group>
  </group>);
};

/* =========================== semi tractor + trailer =========================== */
export const TR = { R: 1.05, steerX: 7.6, fifth: 0.35, floor: 2.5, sill: 4.25, roof: 6.75, HW: 2.15, cabX0: 1.75, cabX1: 5.05, seatZ: 1.05, seatX: 2.95, seatTop: 3.48 };
export const TL = { x0: 1.7, len: 20.4, floor: 3.0, top: 7.75, HW: 2.15, axle1: [-15.6], axle2: [-14.9, -16.4], lift: [-10.2, -11.7], liftUp: 0.62 };
export const rigSeat = (side: 1 | -1 = -1): V3 => [TR.seatX, TR.floor, side * TR.seatZ];
export const rigPerson = (side: 1 | -1 = -1): V3 => [TR.seatX + 0.5, TR.floor, side * TR.seatZ]; // billboard at the seat front edge; stance sit, seat = seatFrac(TR.seatTop - TR.floor)
export const rigWheel = (side: 1 | -1 = -1): V3 => [4.2, 4.42, side * TR.seatZ];
export const rigWheelRim = (side: 1 | -1, hand: 1 | -1, up = 0.12): V3 => { const c = rigWheel(side); return [c[0] - up * 0.3, c[1] + up, c[2] + hand * 0.44]; };
export const rigSwitch: V3 = [4.25, 4.34, -0.2]; // switch panel centre on the dash, right of the driver (driver side -1)
// tractor-local -> trailer-local and trailer-local -> world helpers
export const rigToWorld = (p: V3, yaw: number, q: V3): V3 => [p[0] + q[0] * Math.cos(yaw) + q[2] * Math.sin(yaw), p[1] + q[1], p[2] - q[0] * Math.sin(yaw) + q[2] * Math.cos(yaw)];
export const trailerToWorld = (p: V3, yaw: number, hitch: number, q: V3): V3 => rigToWorld(rigToWorld(p, yaw, [TR.fifth, 0, 0]), yaw + hitch, q);

const Bellows: React.FC<{ p: V3; h: number; r?: number }> = ({ p, h, r = 0.3 }) => (<group position={p}>
  <ToonMesh geo={unitCyl(16)} s={[r * 0.82, Math.max(0.05, h), r * 0.82]} p={[0, h / 2, 0]} color="#26252c" line={2} crease={0} />
  {[0.3, 0.7].map((k) => <ToonMesh key={k} geo={cg("bul", () => new THREE.SphereGeometry(1, 16, 10))} s={[r, Math.max(0.04, h * 0.22), r]} p={[0, h * k, 0]} color="#2f2e36" line={2} crease={0} />)}
  <Cyl p={[0, h + 0.03, 0]} rt={r * 0.9} h={0.06} color="#8a93a6" line={1.5} /><Cyl p={[0, -0.03, 0]} rt={r * 0.8} h={0.06} color="#8a93a6" line={1.5} />
</group>);
// one lift axle in trailer-local space at x: two wheels, beam, trailing arms from hangers, load bellows, air hoses
export const LiftAxle: React.FC<{ x: number; lift: number; spin?: number; color?: string }> = ({ x, lift, spin = 0, color = "#2b2d36" }) => {
  const wy = TR.R + clamp(lift) * TL.liftUp, rail = 2.42;
  return (<group>
    {[1, -1].map((sd) => <Wheel key={sd} p={[x, wy, sd * 1.72]} R={TR.R} w={0.66} rim="#d9dde6" spin={spin} out={sd as 1 | -1} spokes={8} lugs={10} />)}
    <Strut a={[x, wy, -1.45]} b={[x, wy, 1.45]} r={0.12} color={color} />
    {[1, -1].map((sd) => <group key={"a" + sd}>
      <Box p={[x + 1.55, rail - 0.3, sd * 0.85]} s={[0.36, 0.62, 0.24]} color="#ffd23a" line={2} />
      <Strut a={[x + 1.55, rail - 0.55, sd * 0.85]} b={[x - 0.35, wy + 0.05, sd * 0.85]} r={0.11} color={color} />
      <Bellows p={[x - 0.35, wy + 0.18, sd * 0.85]} h={rail - (wy + 0.18)} r={0.3} />
      <Bellows p={[x + 0.75, (rail - 0.55 + wy) / 2 - 0.42, sd * 0.85]} h={0.2 + clamp(lift) * 0.22} r={0.2} />
      <Strut a={[x + 1.2, rail, sd * 0.55]} b={[x - 0.35, wy + 0.5, sd * 0.62]} r={0.035} color={sd > 0 ? "#e5233a" : "#2f6bff"} line={1.2} />
    </group>)}
  </group>);
};
export type RigProps = { p: V3; yaw?: number; hitch?: number; color?: string; accent?: string; trailer?: "box" | "flatbed" | "none"; trailerColor?: string; brand?: string; sub?: string; cargo?: React.ReactNode;
  driveAxles?: 1 | 2; trailerAxles?: 1 | 2; liftAxles?: 0 | 1 | 2; lift?: number; wheelRot?: number; trailerRot?: number; steer?: number; windowDown?: -1 | 1 | 0; seat?: string; t?: number; switchOn?: number; switchCover?: number; door?: string; interior?: boolean; bounce?: number; liftSpin?: number /* override lift-wheel spin (e.g. a free spin while raised) */ };
export const SemiRig: React.FC<RigProps> = ({ p, yaw = 0, hitch = 0, color = "#2f6bff", accent = "#f4f1e6", trailer = "box", trailerColor = "#f4f1e6", brand = "BLUE MESA", sub = "HAULING CO.", cargo, driveAxles = 1, trailerAxles = 1, liftAxles = 0, lift = 1, wheelRot = 0, trailerRot, steer = 0, windowDown = 0, seat = "#7a2a24", t = 0, switchOn = 0, switchCover = 1, door, interior = true, bounce = 0, liftSpin }) => {
  const { floor, sill, roof, HW, cabX0, cabX1 } = TR, chrome = "#d9dde6", dark = "#2b2d36", trot = trailerRot ?? wheelRot;
  const drive = driveAxles === 2 ? [0.75, -0.75] : [0];
  const hood = useMemo(() => [{ x: 8.85, y: 3.25, w: 2.6, h: 2.6, n: 3.2 }, { x: 8.5, y: 3.32, w: 3.0, h: 2.85, n: 3.8 }, { x: 6.6, y: 3.38, w: 3.15, h: 2.95, n: 4.2 }, { x: cabX1, y: 3.45, w: 3.25, h: 3.1, n: 4.2 }], [cabX1]);
  const winX0 = 2.05, winX1 = cabX1 - 0.25;
  const steel = (axX: number) => (<group key={"ax" + axX}>{[1, -1].map((sd) => <React.Fragment key={sd}>
    <Wheel p={[axX, TR.R, sd * 1.95]} R={TR.R} w={0.5} rim={chrome} spin={wheelRot} out={sd as 1 | -1} spokes={8} lugs={10} />
    <Wheel p={[axX, TR.R, sd * 1.42]} R={TR.R} w={0.5} rim="#9aa3b8" spin={wheelRot} out={sd as 1 | -1} spokes={8} lugs={10} disc={false} />
  </React.Fragment>)}<Strut a={[axX, TR.R, -1.3]} b={[axX, TR.R, 1.3]} r={0.13} color={dark} /></group>);
  const trailerAx = trailerAxles === 2 ? TL.axle2 : TL.axle1, xr = TL.x0 - TL.len, tmid = (TL.x0 + xr) / 2;
  return (<group position={p} rotation={[0, yaw, 0]}>
    <group position={[0, bounce, 0]}>
      {/* ---------------- tractor ---------------- */}
      {[1, -1].map((sd) => <Box key={"rail" + sd} p={[3.1, 1.5, sd * 0.88]} s={[11.4, 0.46, 0.22]} color={dark} line={2.5} />)}
      {[1, -1].map((sd) => <Wheel key={"st" + sd} p={[TR.steerX, TR.R, sd * 1.88]} R={TR.R} w={0.6} rim={chrome} spin={wheelRot} steer={steer} out={sd as 1 | -1} spokes={8} lugs={10} />)}
      <Strut a={[TR.steerX, TR.R, -1.5]} b={[TR.steerX, TR.R, 1.5]} r={0.12} color={dark} />
      {drive.map(steel)}
      <Cyl p={[TR.fifth, 2.28, 0]} rt={1.0} h={0.22} color="#1e1d24" line={2} />
      {/* hood, grille, bumper, fenders, headlights */}
      <ToonMesh geo={cg("hood" + JSON.stringify(hood), () => { const secs = [...hood].sort((a, b) => b.x - a.x); const M = 40, pos: number[] = [], idx: number[] = []; const sp = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
        for (const s of secs) { const e = 2 / s.n; for (let j = 0; j < M; j++) { const a = (j / M) * PI * 2; pos.push(s.x, s.y + (s.h / 2) * sp(Math.sin(a), e), (s.w / 2) * sp(Math.cos(a), e)); } }
        for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < M; j++) { const j1 = (j + 1) % M, a = i * M + j, b = i * M + j1, c = (i + 1) * M + j, d = (i + 1) * M + j1; idx.push(a, b, c, b, d, c); }
        const base = pos.length / 3; pos.push(secs[0].x, secs[0].y, 0); for (let j = 0; j < M; j++) { const a = (j / M) * PI * 2, s = secs[0], e = 2 / s.n; pos.push(s.x, s.y + (s.h / 2) * sp(Math.sin(a), e), (s.w / 2) * sp(Math.cos(a), e)); }
        for (let j = 0; j < M; j++) idx.push(base, base + 1 + ((j + 1) % M), base + 1 + j);
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })} color={color} line={3} crease={55} />
      <Box p={[6.9, 4.94, 0]} s={[3.4, 0.05, 0.08]} color={accent} line={0} />
      {[1, -1].map((sd) => <SPlane key={"lv" + sd} k="v11louver" p={[7.4, 3.6, sd * 1.61]} rot={[0, sd > 0 ? 0 : PI, 0]} s={[1.3, 0.8]} px={[130, 80]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "rgba(20,18,24,.85)"; for (let i = 0; i < 6; i++) c.fillRect(8, 8 + i * 12, W - 16, 6); }} />)}
      <RBox p={[8.86, 3.15, 0]} s={[0.26, 2.5, 2.35]} r={0.1} color={chrome} kind="standard" metal={0.85} rough={0.25} line={3} />
      <RBox p={[8.95, 3.15, 0]} s={[0.1, 2.15, 1.95]} r={0.04} color="#1e1d24" line={2} />
      {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((z) => <Box key={z} p={[9.0, 3.15, z]} s={[0.06, 2.1, 0.07]} color={chrome} line={1} />)}
      <Ball p={[9.06, 4.05, 0]} r={0.16} color={accent} ink={0.03} />
      <RBox p={[9.2, 1.45, 0]} s={[0.6, 0.72, 4.5]} r={0.2} color={chrome} kind="standard" metal={0.9} rough={0.22} line={3} />
      {[1, -1].map((sd) => <React.Fragment key={"fd" + sd}>
        <Shell p={[TR.steerX, TR.R, sd * 1.9]} r={1.34} len={0.9} color={color} />
        <RBox p={[TR.steerX + 0.15, 2.28, sd * 1.72]} s={[2.9, 0.16, 0.7]} r={0.06} color={color} line={2.5} />
        <RBox p={[8.45, 2.72, sd * 1.82]} s={[0.5, 0.42, 0.55]} r={0.12} color={chrome} kind="standard" metal={0.8} rough={0.3} line={2.5} />
        <RBox p={[8.66, 2.72, sd * 1.82]} s={[0.1, 0.32, 0.44]} r={0.08} color="#fff6c8" emissive="#fff1b0" ei={0.6} line={1.5} />
        <RBox p={[8.3, 2.42, sd * 2.05]} s={[0.3, 0.12, 0.12]} r={0.04} color="#ffb02a" emissive="#ff9a1a" ei={0.6} line={1.2} />
      </React.Fragment>)}
      {/* cab shell (hollow: floor, firewall/dash, door panels, posts, roof) */}
      <Box p={[(cabX0 + cabX1) / 2, floor - 0.08, 0]} s={[cabX1 - cabX0, 0.16, HW * 2]} color="#2a2a32" line={2.5} />
      <Box p={[cabX1, (floor + 4.7) / 2, 0]} s={[0.14, 4.7 - floor, HW * 2]} color={color} line={2.5} />
      {[1, -1].map((sd) => <React.Fragment key={"cs" + sd}>
        <Box p={[(cabX0 + cabX1) / 2, (floor + sill) / 2, sd * HW]} s={[cabX1 - cabX0, sill - floor, 0.12]} color={color} line={3} />
        <Box p={[(cabX0 + cabX1) / 2, (floor + sill) / 2, sd * (HW - 0.08)]} s={[cabX1 - cabX0 - 0.1, sill - floor - 0.1, 0.04]} color="#8a8f9c" line={1.5} />
        <Box p={[cabX0 + 0.15, (sill + roof) / 2, sd * HW]} s={[0.3, roof - sill, 0.12]} color={color} line={3} />
        <Strut a={[cabX1, 4.72, sd * (HW - 0.06)]} b={[cabX1 - 0.48, roof - 0.05, sd * (HW - 0.06)]} r={0.11} color={color} line={2.5} />
        <Box p={[(winX0 + winX1) / 2, sill + 0.03, sd * HW]} s={[winX1 - winX0 + 0.3, 0.1, 0.18]} color={dark} line={1.5} />
        {windowDown === sd ? null : <GlassPoly pts={[[winX0, sill + 0.05, sd * HW], [winX1, sill + 0.05, sd * HW], [cabX1 - 0.45, roof - 0.12, sd * HW], [winX0, roof - 0.12, sd * HW]]} tint="rgba(170,210,255,.12)" />}
        <Seam pts={[[cabX1 - 0.15, floor + 0.12, sd * (HW + 0.07)], [winX0 - 0.1, floor + 0.12, sd * (HW + 0.07)], [winX0 - 0.1, sill, sd * (HW + 0.07)]]} />
        <RBox p={[winX0 + 0.25, sill - 0.45, sd * (HW + 0.08)]} s={[0.45, 0.1, 0.06]} r={0.03} color={chrome} line={1.5} />
        {door ? <SPlane k={"door" + door + color} p={[(winX0 + cabX1) / 2 - 0.1, (floor + sill) / 2 + 0.1, sd * (HW + 0.07)]} rot={[0, sd > 0 ? 0 : PI, 0]} s={[2.5, 1.1]} px={[500, 220]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = accent; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 30); c.fill(); c.lineWidth = 8; c.strokeStyle = "#1e1714"; c.stroke(); label(c, door, W / 2, H / 2 + 4, Math.min(92, (W * 1.5) / door.length), color === "#e5233a" || color === "#d8262f" ? "#b8141f" : "#1d3f9a"); }} /> : null}
        {/* steps + chrome fuel tank + west-coast mirror */}
        {[1.05, 1.75].map((y) => <RBox key={y} p={[cabX0 + 1.0, y, sd * (HW + 0.05)]} s={[0.7, 0.09, 0.42]} r={0.03} color={chrome} line={1.5} />)}
        <ToonMesh geo={unitCyl(20)} s={[0.56, 2.3, 0.56]} rot={[0, 0, PI / 2]} p={[3.75, 1.6, sd * (HW - 0.02)]} color={chrome} kind="standard" metal={0.9} rough={0.22} line={2.5} crease={0} />
        {[2.85, 4.65].map((x) => <Ring key={x} p={[x, 1.6, sd * (HW - 0.02)]} r={0.58} tube={0.05} color={dark} rot={[0, PI / 2, 0]} />)}
        <Strut a={[cabX1 - 0.1, 5.4, sd * (HW + 0.05)]} b={[cabX1 + 0.1, 5.5, sd * (HW + 0.85)]} r={0.04} color={chrome} />
        <Strut a={[cabX1 - 0.1, 4.5, sd * (HW + 0.05)]} b={[cabX1 + 0.1, 4.35, sd * (HW + 0.85)]} r={0.04} color={chrome} />
        <RBox p={[cabX1 + 0.15, 4.95, sd * (HW + 0.88)]} s={[0.22, 1.35, 0.5]} r={0.08} color={chrome} kind="standard" metal={0.85} rough={0.25} line={2.5} />
        <RBox p={[cabX1 + 0.03, 4.95, sd * (HW + 0.88)]} s={[0.03, 1.2, 0.42]} r={0.02} color="#bfe0ff" kind="standard" metal={0.6} rough={0.15} line={1} />
        {/* exhaust stack + heat shield */}
        <ToonMesh geo={unitCyl(14)} s={[0.17, 6.2, 0.17]} p={[cabX0 - 0.22, 5.4, sd * (HW + 0.28)]} color={chrome} kind="standard" metal={0.9} rough={0.2} line={2.2} crease={0} />
        <ToonMesh geo={unitCyl(14)} s={[0.22, 1.8, 0.22]} p={[cabX0 - 0.22, 4.4, sd * (HW + 0.28)]} color="#b8bec9" kind="standard" metal={0.7} rough={0.35} line={2.2} crease={0} />
        <Cyl p={[cabX0 - 0.22, 8.55, sd * (HW + 0.28)]} rt={0.19} h={0.12} color="#3a3d45" line={1.5} rot={[0, 0, 0.35]} />
        {/* quarter fenders over the drive wheels + mud flap */}
        <Shell p={[drive.reduce((a, b) => a + b, 0) / drive.length, TR.R, sd * 1.7]} r={1.28} len={1.25} color={dark} arc={PI * 0.55} rot={[0, 0, 0.25]} />
        <Box p={[drive[drive.length - 1] - 1.35, 0.85, sd * 1.7]} s={[0.06, 1.2, 1.1]} color="#1e1d24" line={2} />
      </React.Fragment>)}
      <RBox p={[(cabX0 + cabX1) / 2 - 0.2, roof + 0.12, 0]} s={[cabX1 - cabX0 + 0.1, 0.28, HW * 2 + 0.1]} r={0.12} color={color} line={3} />
      <GlassPoly pts={[[cabX1 + 0.01, 4.75, HW - 0.12], [cabX1 - 0.46, roof - 0.1, HW - 0.12], [cabX1 - 0.46, roof - 0.1, -HW + 0.12], [cabX1 + 0.01, 4.75, -HW + 0.12]]} tint="rgba(170,210,255,.1)" />
      <Strut a={[cabX1 + 0.02, 4.75, 0]} b={[cabX1 - 0.45, roof - 0.08, 0]} r={0.07} color={dark} />
      <Box p={[cabX1 - 0.48, roof - 0.04, 0]} s={[0.16, 0.14, HW * 2]} color={color} line={2} />
      {[-1.4, -0.7, 0, 0.7, 1.4].map((z) => <RBox key={"rm" + z} p={[cabX1 - 0.55, roof + 0.32, z]} s={[0.2, 0.13, 0.32]} r={0.05} color="#ffa42a" emissive="#ff9a1a" ei={0.7} line={1.5} />)}
      {[1, -1].map((sd) => <ToonMesh key={"hn" + sd} geo={unitCyl(12)} s={[0.1, 0.9, 0.1]} rot={[0, 0, PI / 2]} p={[cabX0 + 1.0, roof + 0.4, sd * 0.4]} color={chrome} kind="standard" metal={0.85} rough={0.25} line={1.5} crease={0} />)}
      {/* sleeper + roof fairing */}
      <RBox p={[0.55, (floor + 7.4) / 2, 0]} s={[2.4, 7.4 - floor, HW * 2]} r={0.16} color={color} line={3} crease={25} />
      <RBox p={[cabX0 + 0.6, roof + 0.55, 0]} s={[1.6, 0.75, HW * 2 - 0.1]} r={0.3} color={color} line={3} rot={[0, 0, 0.32]} />
      <Box p={[0.55, 3.4, 0]} s={[2.42, 0.18, HW * 2 + 0.02]} color={accent} line={1.5} />
      {[1, -1].map((sd) => <RBox key={"sw" + sd} p={[0.6, 5.6, sd * (HW + 0.01)]} s={[0.9, 0.55, 0.05]} r={0.08} color="#2b3350" line={2} />)}
      {/* interior: dash, gauges, switch panel, wheel, seats, sleeper curtain, freshener, cup, clipboard, CB radio */}
      {interior ? <>
        <RBox p={[cabX1 - 0.4, 4.25, 0]} s={[0.72, 0.85, HW * 2 - 0.2]} r={0.14} color="#3a3d4a" line={2.5} />
        <RBox p={[cabX1 - 0.3, 4.66, 0]} s={[0.6, 0.06, HW * 2 - 0.3]} r={0.02} color="#2b2d36" line={1.5} />
        {[-0.28, 0, 0.28].map((dz, i) => <Gauge key={i} p={[cabX1 - 0.78, 4.42, -TR.seatZ + dz]} rot={[0, -PI / 2, 0]} r={i === 1 ? 0.14 : 0.1} val={0.25 + i * 0.25} />)}
        <SwitchPanel p={rigSwitch} rot={[0, -PI / 2, 0]} s={0.42} on={switchOn} cover={switchCover} t={t} />
        <Strut a={[cabX1 - 0.3, 3.85, -TR.seatZ]} b={rigWheel(-1)} r={0.07} color={dark} />
        <group position={rigWheel(-1)} rotation={[0, -PI / 2, 0]}><group rotation={[-1.0, 0, steer * 3]}><Ring p={[0, 0, 0]} r={0.5} tube={0.055} color="#1e1d24" /><Box p={[0, 0, 0]} s={[0.92, 0.07, 0.05]} color="#3a3a4a" line={1.5} /><Box p={[0, -0.22, 0]} s={[0.07, 0.42, 0.05]} color="#3a3a4a" line={1.5} /><Cyl p={[0, 0, 0.03]} rt={0.12} h={0.06} color={color} line={2} rot={[PI / 2, 0, 0]} /></group></group>
        {[1, -1].map((sd) => <group key={"seat" + sd} position={[TR.seatX, 0, sd * TR.seatZ]}>
          <Box p={[0, floor + 0.3, 0]} s={[0.6, 0.6, 0.6]} color="#3a3d4a" line={2.5} />
          <RBox p={[0, floor + 0.82, 0]} s={[1.1, 0.34, 1.05]} r={0.13} color={seat} line={2.5} />
          <group position={[-0.6, floor + 1.85, 0]} rotation={[0, 0, 0.1]}><RBox p={[0, 0, 0]} s={[0.3, 1.75, 1.05]} r={0.15} color={seat} line={2.5} />{Array.from({ length: 5 }, (_, k) => <RBox key={k} p={[0.16, -0.55 + k * 0.27, 0]} s={[0.04, 0.05, 0.9]} r={0.02} color="#4a1712" line={1.1} />)}<RBox p={[0, 1.1, 0]} s={[0.26, 0.42, 0.68]} r={0.12} color={seat} line={2.5} /></group>
        </group>)}
        <SPlane k="v11curtain" p={[cabX0 + 0.02, (floor + roof) / 2 + 0.2, 0]} rot={[0, PI / 2, 0]} s={[HW * 2 - 0.2, roof - floor - 0.3]} px={[260, 260]} draw={(c, W, H) => { c.fillStyle = "#5a1f2a"; c.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 22) { const g = c.createLinearGradient(x, 0, x + 22, 0); g.addColorStop(0, "rgba(0,0,0,.25)"); g.addColorStop(0.5, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(0,0,0,.25)"); c.fillStyle = g; c.fillRect(x, 0, 22, H); } c.fillStyle = "#c9a46a"; c.fillRect(0, 0, W, 10); }} />
        <AirFreshener p={[cabX1 - 0.65, roof - 0.15, -0.1]} swing={Math.sin(t * 2.1) * 0.15} L={0.5} />
        <Cyl p={[cabX1 - 0.5, 4.69, 0.5]} rt={0.15} h={0.05} color="#2b2d36" line={1.5} /><CoffeeCup p={[cabX1 - 0.5, 4.69, 0.5]} s={1.1} />
        <Clipboard p={[cabX1 - 0.35, 4.7, 1.25]} rot={[0, PI / 2 + 0.25, 0.04]} s={1.0} />
        <RBox p={[cabX1 - 0.55, roof - 0.35, 0.7]} s={[0.4, 0.24, 0.7]} r={0.05} color="#2b2d36" line={2} />
        <SPlane k="v11cb" p={[cabX1 - 0.77, roof - 0.35, 0.7]} rot={[0, -PI / 2, 0]} s={[0.6, 0.18]} px={[180, 54]} draw={(c, W, H) => { c.fillStyle = "#111"; c.fillRect(0, 0, W, H); c.fillStyle = "#ff3a2a"; c.font = "900 34px Inter"; c.textBaseline = "middle"; c.fillText("CH 19", 12, H / 2); }} />
      </> : null}
    </group>
    {/* ---------------- trailer (articulated at the fifth wheel) ---------------- */}
    {trailer !== "none" ? <group position={[TR.fifth, bounce * 0.6, 0]} rotation={[0, hitch, 0]}>
      {[1, -1].map((sd) => <Box key={"tr" + sd} p={[tmid - 1.5, 2.68, sd * 0.85]} s={[TL.len - 3, 0.5, 0.2]} color={dark} line={2.5} />)}
      {[1, -1].map((sd) => <group key={"lg" + sd}><Box p={[-1.2, 1.9, sd * 1.25]} s={[0.24, 2.0, 0.24]} color="#9aa3b8" line={2} /><Box p={[-1.2, 0.86, sd * 1.25]} s={[0.55, 0.1, 0.55]} color={dark} line={1.5} /></group>)}
      <Strut a={[-1.2, 2.2, -1.25]} b={[-1.2, 1.4, 1.25]} r={0.05} color="#9aa3b8" />
      {trailerAx.map((x) => <group key={"tax" + x}>{[1, -1].map((sd) => <Wheel key={sd} p={[x, TR.R, sd * 1.72]} R={TR.R} w={0.66} rim={chrome} spin={trot} out={sd as 1 | -1} spokes={8} lugs={10} />)}
        <Strut a={[x, TR.R, -1.45]} b={[x, TR.R, 1.45]} r={0.12} color={dark} />{[1, -1].map((sd) => <Bellows key={"b" + sd} p={[x - 0.35, TR.R + 0.18, sd * 0.85]} h={2.42 - TR.R - 0.18} r={0.3} />)}</group>)}
      {liftAxles > 0 ? TL.lift.slice(0, liftAxles).map((x) => <LiftAxle key={"lift" + x} x={x} lift={lift} spin={liftSpin ?? (lift > 0.5 ? 0 : trot)} />) : null}
      {[1, -1].map((sd) => <Box key={"mf" + sd} p={[trailerAx[trailerAx.length - 1] - 1.35, 0.95, sd * 1.72]} s={[0.06, 1.3, 0.78]} color="#1e1d24" line={2} />)}
      <Box p={[xr + 0.15, 1.2, 0]} s={[0.22, 0.26, 4.0]} color="#e5233a" line={2} />{[1, -1].map((sd) => <Strut key={"ub" + sd} a={[xr + 0.15, 1.2, sd * 1.3]} b={[xr + 0.6, 2.45, sd * 0.85]} r={0.06} color={dark} />)}
      {trailer === "box" ? <group>
        <RBox p={[tmid, (TL.floor + TL.top) / 2, 0]} s={[TL.len, TL.top - TL.floor, TL.HW * 2]} r={0.1} color={trailerColor} line={3} crease={30} />
        {Array.from({ length: 17 }, (_, k) => TL.x0 - 0.6 - k * 1.2).map((x) => [1, -1].map((sd) => <Box key={x + "," + sd} p={[x, (TL.floor + TL.top) / 2, sd * (TL.HW + 0.06)]} s={[0.08, TL.top - TL.floor - 0.1, 0.05]} color="#d9d5ca" line={1.2} />))}
        {[TL.floor + 0.12, TL.top - 0.08].map((y) => [1, -1].map((sd) => <Box key={"rl" + y + sd} p={[tmid, y, sd * (TL.HW + 0.08)]} s={[TL.len + 0.04, 0.16, 0.07]} color="#b8bcc6" line={2} />))}
        {[1, -1].map((sd) => <SPlane key={"tape" + sd} k="v11tape" p={[tmid, TL.floor + 0.12, sd * (TL.HW + 0.125)]} s={[TL.len - 0.4, 0.12]} px={[1024, 8]} draw={(c, W, H) => { for (let x = 0; x < W; x += 32) { c.fillStyle = (x / 32) % 2 ? "#ffffff" : "#e5233a"; c.fillRect(x, 0, 32, H); } }} />)}
        {[1, -1].map((sd) => <SPlane key={"lbl" + sd} k={"v11liv" + brand + sub + color} p={[tmid + 0.6, 5.45, sd * (TL.HW + 0.13)]} rot={[0, sd > 0 ? 0 : PI, 0]} s={[TL.len * 0.8, 3.6]} px={[1300, 288]} draw={(c, W, H) => { c.clearRect(0, 0, W, H);
          c.fillStyle = color; c.beginPath(); c.moveTo(0, H * 0.78); c.lineTo(W, H * 0.62); c.lineTo(W, H * 0.74); c.lineTo(0, H * 0.9); c.fill(); c.fillStyle = "#ffd23a"; c.beginPath(); c.moveTo(0, H * 0.92); c.lineTo(W, H * 0.76); c.lineTo(W, H * 0.8); c.lineTo(0, H * 0.96); c.fill();
          // mesa icon
          c.fillStyle = color; c.beginPath(); c.moveTo(20, H * 0.62); c.lineTo(70, H * 0.18); c.lineTo(150, H * 0.18); c.lineTo(200, H * 0.62); c.fill(); c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(150, H * 0.2, 26, PI, 0); c.fill();
          label(c, brand, 230, H * 0.3, 112, "#1e1714", undefined, "left"); label(c, sub, 236, H * 0.55, 52, color, undefined, "left"); }} />)}
        {[1, -1].map((sd) => <React.Fragment key={"door" + sd}>
          <Box p={[xr - 0.03, (TL.floor + TL.top) / 2, sd * TL.HW / 2]} s={[0.05, TL.top - TL.floor - 0.15, TL.HW - 0.06]} color="#ece8dc" line={2.5} />
          {[-0.3, 0.3].map((dz) => <Strut key={dz} a={[xr - 0.1, TL.floor + 0.2, sd * TL.HW / 2 + dz]} b={[xr - 0.1, TL.top - 0.1, sd * TL.HW / 2 + dz]} r={0.035} color="#9aa3b8" />)}
          <RBox p={[xr - 0.04, 2.5, sd * (TL.HW - 0.3)]} s={[0.08, 0.3, 0.42]} r={0.05} color="#d8141f" emissive="#ff2a2a" ei={0.5} line={2} />
        </React.Fragment>)}
        {Array.from({ length: 5 }, (_, k) => TL.x0 - 2 - k * 4.2).map((x) => [1, -1].map((sd) => <RBox key={"mk" + x + sd} p={[x, TL.floor + 0.32, sd * (TL.HW + 0.1)]} s={[0.18, 0.1, 0.05]} r={0.02} color="#ffb02a" emissive="#ff9a1a" ei={0.5} line={1.2} />))}
      </group> : null}
      {trailer === "flatbed" ? <group>
        <Box p={[tmid, TL.floor + 0.12, 0]} s={[TL.len, 0.3, TL.HW * 2 + 0.1]} color="#7a4a2a" line={3} />
        {Array.from({ length: 8 }, (_, k) => <Box key={"pl" + k} p={[tmid, TL.floor + 0.28, -TL.HW + 0.3 + k * (TL.HW * 2 - 0.6) / 7]} s={[TL.len - 0.1, 0.02, 0.04]} color="#5a3420" line={0.8} />)}
        {[1, -1].map((sd) => <Box key={"sr" + sd} p={[tmid, TL.floor + 0.02, sd * (TL.HW + 0.08)]} s={[TL.len, 0.42, 0.12]} color={dark} line={2.5} />)}
        {Array.from({ length: 10 }, (_, k) => TL.x0 - 0.6 - k * (TL.len - 1.2) / 9).map((x) => [1, -1].map((sd) => <Box key={"sp" + x + sd} p={[x, TL.floor + 0.02, sd * (TL.HW + 0.16)]} s={[0.16, 0.46, 0.06]} color="#ffd23a" line={1.4} />))}
        <Box p={[TL.x0 - 0.15, TL.floor + 1.35, 0]} s={[0.2, 2.5, TL.HW * 2]} color={dark} line={3} />
        {Array.from({ length: 6 }, (_, k) => <Box key={"hb" + k} p={[TL.x0 - 0.27, TL.floor + 0.5 + k * 0.36, 0]} s={[0.06, 0.07, TL.HW * 2 - 0.2]} color="#8a93a6" line={1.2} />)}
        {[1, -1].map((sd) => <RBox key={"tl" + sd} p={[xr - 0.04, TL.floor - 0.15, sd * (TL.HW - 0.3)]} s={[0.08, 0.26, 0.42]} r={0.05} color="#d8141f" emissive="#ff2a2a" ei={0.5} line={2} />)}
        {cargo ? <group position={[TL.x0 - 0.5, TL.floor + 0.28, 0]}>{cargo}</group> : null}
      </group> : null}
    </group> : null}
  </group>);
};
// huge steel coil on a timber cradle, strapped down (flatbed cargo; local origin on the deck under its centre, axis along z)
export const SteelCoil: React.FC<{ p: V3; r?: number; w?: number; color?: string }> = ({ p, r = 1.45, w = 2.6, color = "#9aa6b8" }) => (<group position={p}>
  <Box p={[0, 0.2, 0]} s={[2.6, 0.4, w - 0.2]} color="#8a5a32" line={2} />
  <ToonMesh geo={cg("coil" + r + w, () => { const g = new THREE.CylinderGeometry(r, r, w, 36, 1, false); g.rotateX(PI / 2); return g; })} p={[0, r + 0.15, 0]} color={color} line={3} crease={50} />
  <ToonMesh geo={cg("coilh" + r + w, () => { const g = new THREE.CylinderGeometry(r * 0.38, r * 0.38, w + 0.02, 24, 1, false); g.rotateX(PI / 2); return g; })} p={[0, r + 0.15, 0]} color="#2b2d36" line={2} crease={50} />
  {[-1, 1].map((sd) => <Ring key={sd} p={[0, r + 0.15, sd * (w / 2 + 0.005)]} r={r * 0.7} tube={0.02} color="#c9d1de" />)}
  <Ring p={[0, r + 0.15, 0]} r={r + 0.04} tube={0.05} color="#ffd23a" rot={[0, PI / 2, 0]} />
</group>);

/* =========================== aging suspension bridge (spans x, deck top y = 0 at rest, road on z ±7) =========================== */
export const BR = { half: 64, towerX: 34, towerTop: 37, cableMid: 7, cz: 7.9, deckHW: 7.2, panel: 4, hangerDx: 4, floorY: -56 };
export const cableY = (x: number) => { const a = Math.abs(x); if (a <= BR.towerX) return BR.cableMid + (BR.towerTop - BR.cableMid) * Math.pow(a / BR.towerX, 2); const u = (a - BR.towerX) / (BR.half - BR.towerX); return lerp(BR.towerTop, 1.6, u) - 4 * u * (1 - u); };
export type Snap = { x: number; side: 1 | -1; t0: number };
const rustTex = () => staticTex("v11rust", [128, 512], (c, W, H) => { c.fillStyle = "#9c4a33"; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const x = (i * 37) % W, y = (i * 113) % H; const g = c.createLinearGradient(0, y, 0, y + 90); g.addColorStop(0, "rgba(60,25,15,.55)"); g.addColorStop(1, "rgba(60,25,15,0)"); c.fillStyle = g; c.fillRect(x, y, 4 + (i % 3) * 3, 90); }
  c.fillStyle = "rgba(255,190,150,.35)"; for (let y = 8; y < H; y += 26) for (let x = 10; x < W; x += 24) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } c.strokeStyle = "rgba(40,18,10,.5)"; c.lineWidth = 3; for (let y = 0; y < H; y += 104) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } });
export const TexBox: React.FC<{ p: V3; s: V3; color?: string; tex: THREE.Texture; rep?: [number, number]; line?: number }> = ({ p, s, color = "#ffffff", tex, rep = [1, 1], line = 3 }) => {
  const t = useMemo(() => { const x = tex.clone(); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rep[0], rep[1]); x.needsUpdate = true; return x; }, [tex, rep[0], rep[1]]);
  const geo = cg(`tb${s.join(",")}`, () => new THREE.BoxGeometry(s[0], s[1], s[2])); const { size } = useThree();
  return (<group position={p}><mesh geometry={geo} userData={{ inked: true }}><meshToonMaterial map={t} color={color} gradientMap={TOON_RAMP} /></mesh>
    <mesh geometry={geo} material={hullMaterial(worldInk(), inkW(line) * 0.5, [size.width, size.height])} userData={{ inked: true }} /></group>);
};
const deckTex = () => staticTex("v11deck", [256, 256], (c, W, H) => { c.fillStyle = "#55565d"; c.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { const v = 70 + ((i * 31) % 40); c.fillStyle = `rgba(${v},${v},${v + 5},.5)`; c.fillRect((i * 7919) % W, (i * 104729) % H, 2, 2); }
  c.fillStyle = "#f4f1e6"; c.fillRect(0, H * 0.06, W, 5); c.fillRect(0, H * 0.94 - 5, W, 5); c.fillStyle = "#ffd23a"; c.fillRect(0, H * 0.49 - 6, W * 0.55, 4); c.fillRect(0, H * 0.51 + 2, W * 0.55, 4);
  c.strokeStyle = "rgba(20,20,25,.5)"; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 0); c.lineTo(2, H); c.stroke(); });
const trussTex = () => staticTex("v11truss", [256, 160], (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "#1e1714"; c.lineWidth = 22; c.beginPath(); c.moveTo(0, 8); c.lineTo(W, H - 8); c.moveTo(0, H - 8); c.lineTo(W, 8); c.moveTo(4, 0); c.lineTo(4, H); c.stroke(); c.strokeStyle = "#7d3b2a"; c.lineWidth = 13; c.stroke(); c.lineWidth = 22; c.strokeStyle = "#1e1714"; c.strokeRect(0, 6, W, H - 12); c.lineWidth = 12; c.strokeStyle = "#8a4430"; c.strokeRect(0, 6, W, H - 12); });
const railTex = () => staticTex("v11rail", [256, 64], (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#1e1714"; c.fillRect(0, 2, W, 12); c.fillRect(0, H * 0.55, W, 8); for (let x = 0; x < W; x += 32) c.fillRect(x, 0, 9, H); c.fillStyle = "#b8bcc6"; c.fillRect(0, 5, W, 6); c.fillRect(0, H * 0.55 + 2, W, 4); for (let x = 0; x < W; x += 32) c.fillRect(x + 2, 4, 5, H - 6); });
export const SuspensionBridge: React.FC<{ t: number; sag?: (x: number) => number; alarm?: number; snaps?: Snap[]; tint?: string }> = ({ t, sag = () => 0, alarm = 0, snaps = [], tint = "#ffffff" }) => {
  const rust = rustTex(), n = Math.round((BR.half * 2) / BR.panel);
  const cables = useMemo(() => [1, -1].map((sd) => { const pts: THREE.Vector3[] = []; for (let x = -BR.half; x <= BR.half + 0.01; x += 2) pts.push(new THREE.Vector3(x, cableY(x), sd * BR.cz)); return cg("cable" + sd, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 128, 0.38, 10, false)); }), []);
  const blink = alarm > 0 ? (Math.sin(t * 2 * PI * 2.2) > 0 ? 1 : 0.15) * alarm : 0;
  return (<group>
    {/* towers */}
    {[-BR.towerX, BR.towerX].map((x) => <group key={"tw" + x}>
      {[1, -1].map((sd) => <TexBox key={sd} p={[x, (BR.floorY + BR.towerTop + 1) / 2, sd * BR.cz]} s={[2.4, BR.towerTop + 1 - BR.floorY, 2.4]} tex={rust} rep={[1, 9]} color={tint} />)}
      {[BR.towerTop - 2, 20, -4.5, -30].map((y) => <TexBox key={y} p={[x, y, 0]} s={[1.8, y < 0 ? 1.6 : 2.2, BR.cz * 2 - 1]} tex={rust} rep={[4, 1]} color={tint} />)}
      {[1, -1].map((sd) => <group key={"bc" + sd}><RBox p={[x, BR.towerTop + 1.4, sd * BR.cz]} s={[3.2, 1.2, 2.6]} r={0.3} color="#7a3a28" line={3} />
        <Ball p={[x, BR.towerTop + 2.4, sd * BR.cz]} r={0.42} color={blink > 0.5 ? "#ff2a2a" : "#7a1a1a"} ink={0.05} /><GlowS p={[x, BR.towerTop + 2.4, sd * BR.cz]} r={4.5} color="rgba(255,40,30,1)" o={blink * 0.95} /></group>)}
    </group>)}
    {/* main cables */}
    {cables.map((g, i) => <ToonMesh key={"mc" + i} geo={g} color="#5d6270" line={2.5} crease={0} />)}
    {/* deck panels on the live deflection */}
    {Array.from({ length: n }, (_, i) => { const xc = -BR.half + BR.panel / 2 + i * BR.panel, y = -sag(xc), sl = Math.atan2(-(sag(xc + 0.5) - sag(xc - 0.5)), 1);
      return (<group key={"pn" + i} position={[xc, y, 0]} rotation={[0, 0, sl]}>
        <Box p={[0, -0.45, 0]} s={[BR.panel + 0.02, 0.9, BR.deckHW * 2]} color="#4a4048" line={1.6} />
        <SPlane k="v11deckS" p={[0, 0.005, 0]} rot={[-PI / 2, 0, 0]} s={[BR.panel + 0.03, BR.deckHW * 2]} px={[256, 256]} draw={(c, W, H) => c.drawImage(deckTex().image as CanvasImageSource, 0, 0, W, H)} />
        {[1, -1].map((sd) => <React.Fragment key={sd}>
          <Box p={[0, -0.55, sd * (BR.deckHW + 0.15)]} s={[BR.panel + 0.02, 1.1, 0.3]} color="#8a4430" line={2} />
          <SPlane k="v11trussS" p={[0, -2.6, sd * (BR.deckHW - 0.2)]} s={[BR.panel + 0.04, 3.0]} px={[256, 160]} draw={(c, W, H) => c.drawImage(trussTex().image as CanvasImageSource, 0, 0, W, H)} />
          <SPlane k="v11railS" p={[0, 0.65, sd * (BR.deckHW + 0.05)]} s={[BR.panel + 0.02, 1.3]} px={[256, 64]} draw={(c, W, H) => c.drawImage(railTex().image as CanvasImageSource, 0, 0, W, H)} />
        </React.Fragment>)}
      </group>); })}
    {/* lamp posts with red warning lamps */}
    {[-48, -16, 16, 48].map((x) => [1, -1].map((sd) => { const y = -sag(x), on = alarm > 0 ? (Math.sin(t * 2 * PI * 2.2 + x * 0.05) > 0 ? alarm : 0.1 * alarm) : 0; return (<group key={"lp" + x + sd}>
      <Cyl p={[x, y + 2.6, sd * (BR.deckHW + 0.4)]} rt={0.1} h={5.2} color="#5d6270" line={2} />
      <RBox p={[x, y + 5.3, sd * (BR.deckHW + 0.1)]} s={[0.5, 0.4, 0.9]} r={0.1} color="#2b2d36" line={2} />
      <Ball p={[x, y + 5.0, sd * (BR.deckHW - 0.2)]} r={0.22} color={on > 0.5 ? "#ff3a2a" : "#f4e6b0"} ink={0.03} />
      <GlowS p={[x, y + 5.0, sd * (BR.deckHW - 0.3)]} r={on > 0 ? 3.2 : 1.2} color={on > 0 ? "rgba(255,40,30,1)" : "rgba(255,230,170,1)"} o={on > 0 ? on * 0.9 : 0.25} />
    </group>); }))}
    {/* hangers (some snap: the upper piece whips up toward the cable, the lower piece swings from the deck) */}
    {[1, -1].map((sd) => Array.from({ length: Math.floor((BR.towerX * 2 - 4) / BR.hangerDx) + 1 }, (_, i) => -BR.towerX + 2 + i * BR.hangerDx).map((x) => {
      const top: V3 = [x, cableY(x) - 0.2, sd * BR.cz], bot: V3 = [x, -sag(x) + 0.2, sd * BR.cz], sn = snaps.find((s) => Math.abs(s.x - x) < 0.5 && s.side === sd);
      if (!sn || t < sn.t0) return <Strut key={"h" + sd + x} a={top} b={bot} r={0.07} color="#3a3d45" line={1.5} />;
      const dt = t - sn.t0, L = top[1] - bot[1], up = L * (0.35 + 0.25 * Math.exp(-5 * dt)), sw = 1.6 * Math.exp(-2.2 * dt) * Math.sin(dt * 9) + 0.25 * Math.sin(dt * 3);
      const brk: V3 = [x + sw, top[1] - up, sd * (BR.cz + Math.abs(sw) * 0.4)], lo: V3 = [x - sw * 0.6, bot[1] + L * 0.3, sd * (BR.cz + 0.5 * Math.abs(sw))];
      return (<group key={"h" + sd + x}><Strut a={top} b={brk} r={0.07} color="#3a3d45" line={1.5} /><Strut a={bot} b={lo} r={0.07} color="#3a3d45" line={1.5} />
        {dt < 0.45 ? <><GlowS p={[x, (top[1] + bot[1]) / 2, sd * BR.cz]} r={2.2 * (1 - dt / 0.45) + 0.4} color="rgba(255,226,140,1)" o={1 - dt / 0.45} />
          {Array.from({ length: 10 }, (_, k) => { const a = k * 2.4 + x, v = 5 + (k % 4) * 1.7; return <GlowS key={k} p={[x + Math.cos(a) * v * dt, (top[1] + bot[1]) / 2 + Math.sin(a) * v * dt - 9 * dt * dt, sd * BR.cz + Math.sin(a * 1.7) * v * dt * 0.5]} r={0.18} color="rgba(255,210,110,1)" o={1 - dt / 0.45} />; })}</> : null}
      </group>);
    }))}
  </group>);
};

/* =========================== shopping cart (wire basket, castors; one jammed) =========================== */
export const ShoppingCart: React.FC<{ p: V3; yaw?: number; jam?: number /* jammed castor yaw (rad) */; spin?: number; s?: number }> = ({ p, yaw = 0, jam = 1.3, spin = 0, s = 1 }) => {
  const wire = staticTex("v11wire", [128, 128], (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "#c9cfda"; c.lineWidth = 5; for (let x = 4; x < W; x += 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 4; y < H; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } });
  const side = (pp: V3, sz: [number, number], rot: V3, k: string) => <mesh key={k} position={pp} rotation={rot}><planeGeometry args={sz} /><meshBasicMaterial map={wire} transparent alphaTest={0.3} side={THREE.DoubleSide} /></mesh>;
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    {side([0, 2.0, 0.85], [2.6, 1.3], [0, 0, 0], "a")}{side([0, 2.0, -0.85], [2.6, 1.3], [0, 0, 0], "b")}{side([1.3, 2.0, 0], [1.7, 1.3], [0, PI / 2, 0], "c")}{side([-1.3, 2.0, 0], [1.7, 1.3], [0, PI / 2, 0], "d")}{side([0, 1.36, 0], [2.6, 1.7], [-PI / 2, 0, 0], "e")}
    {[[0, 2.65, 0.85], [0, 2.65, -0.85], [0, 1.36, 0.85], [0, 1.36, -0.85]].map((q, i) => <Strut key={"r" + i} a={[q[0] - 1.3, q[1], q[2]]} b={[q[0] + 1.3, q[1], q[2]]} r={0.04} color="#c9cfda" line={1.5} />)}
    {[[-1.3, 0.85], [-1.3, -0.85], [1.3, 0.85], [1.3, -0.85]].map(([x, z], i) => <Strut key={"v" + i} a={[x, 0.45, z]} b={[x, 2.65, z]} r={0.045} color="#c9cfda" line={1.5} />)}
    <Strut a={[-1.55, 2.95, -0.85]} b={[-1.55, 2.95, 0.85]} r={0.08} color="#e5233a" line={2} />
    {[1, -1].map((sd) => <Strut key={"h" + sd} a={[-1.3, 2.6, sd * 0.85]} b={[-1.55, 2.95, sd * 0.85]} r={0.04} color="#c9cfda" line={1.5} />)}
    <Box p={[0, 0.42, 0]} s={[2.4, 0.06, 1.5]} color="#9aa3b8" line={1.5} />
    {[[-1.1, 0.7], [-1.1, -0.7], [1.1, 0.7], [1.1, -0.7]].map(([x, z], i) => <group key={"w" + i} position={[x, 0.2, z]} rotation={[0, i === 2 ? jam : 0, 0]}>
      <Box p={[0, 0.14, 0]} s={[0.12, 0.2, 0.14]} color="#8a93a6" line={1.2} />
      <group rotation={[0, 0, i === 2 ? 0 : -spin]}><ToonMesh geo={cg("castor", () => { const g = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 16); g.rotateX(PI / 2); return g; })} color="#2b2d36" line={1.5} crease={50} /></group>
    </group>)}
  </group>);
};

/* =========================== sky dome + impact wrench =========================== */
// inverted gradient sphere (works in every look direction) + sun disc/glow at (yaw, elevation) radians
export const SkyDome: React.FC<{ top: string; mid: string; horizon: string; ground?: string; r?: number; sun?: [number, number]; sunColor?: string; c?: V3 }> = ({ top, mid, horizon, ground = "#c98a5a", r = 380, sun, sunColor = "#fff0b0", c = [0, 0, 0] }) => {
  const tex = staticTex(`v11sky${top}${mid}${horizon}${ground}`, [16, 512], (cx, W, H) => { const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(0.32, mid); g.addColorStop(0.49, horizon); g.addColorStop(0.52, ground); g.addColorStop(1, ground); cx.fillStyle = g; cx.fillRect(0, 0, W, H); });
  const sp: V3 | null = sun ? [c[0] + Math.cos(sun[1]) * Math.cos(sun[0]) * r * 0.9, c[1] + Math.sin(sun[1]) * r * 0.9, c[2] + Math.cos(sun[1]) * Math.sin(sun[0]) * r * 0.9] : null;
  return (<group position={c}><mesh userData={{ noInk: true }}><sphereGeometry args={[r, 32, 24]} /><meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
    {sp ? <group position={[sp[0] - c[0], sp[1] - c[1], sp[2] - c[2]]}><GlowS p={[0, 0, 0]} r={r * 0.22} color="rgba(255,200,120,1)" o={0.75} /><GlowS p={[0, 0, 0]} r={r * 0.05} color={sunColor} o={1} /></group> : null}</group>);
};
// cordless impact wrench (socket along local +z, grip down); `spin` turns the socket
export const ImpactWrench: React.FC<{ p: V3; rot?: V3; s?: number; spin?: number }> = ({ p, rot, s = 1, spin = 0 }) => (<group position={p} rotation={rot} scale={s}>
  <RBox p={[0, 0, -0.32]} s={[0.36, 0.36, 0.62]} r={0.1} color="#ffc23a" line={2.5} />
  <RBox p={[0, -0.36, -0.42]} s={[0.24, 0.6, 0.26]} r={0.08} color="#2b2d36" line={2.5} rot={[0.2, 0, 0]} />
  <RBox p={[0, -0.7, -0.48]} s={[0.36, 0.2, 0.42]} r={0.06} color="#2b2d36" line={2.5} />
  <group rotation={[0, 0, spin]}><ToonMesh geo={unitCyl(8)} s={[0.11, 0.3, 0.11]} rot={[PI / 2, 0, 0]} p={[0, 0, 0.08]} color="#c9cdd8" kind="standard" metal={0.8} rough={0.3} line={2} crease={30} /></group>
</group>);
void Rod; void Box;
