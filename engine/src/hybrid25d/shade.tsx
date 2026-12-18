// Hybrid25D v2 ground cast shadows (polish pass 2). The reference daylight gets most of its key:fill contrast (~2.6 vs
// our 1.5) from big hard building / tree shadows lying across the ground. Real shadow maps cost too much for the
// <=150 ms/frame budget, so each occluder's shadow is solved analytically: footprint + footprint pushed along the sun's
// ground vector by its height -> convex hull -> one flat decal mesh. Pure geometry, cached per set; v2 style only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { sunShadowDir } from "./runtime";

export type Occluder = { kind: "box"; x: number; z: number; w: number; d: number; h: number; rotY?: number } | { kind: "blob"; x: number; z: number; r: number; h: number };
type P2 = [number, number];
const hull = (pts: P2[]): P2[] => { // monotone chain
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [], up: P2[] = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
};
export const shadowPoly = (o: Occluder): P2[] => {
  const [sx, sz] = sunShadowDir();
  if (o.kind === "blob") { // tree crown: an ellipse stretched along the sun vector, centred at crown height
    const n = 14, cx = o.x + sx * o.h, cz = o.z + sz * o.h, L = Math.hypot(sx, sz) || 1, ux = sx / L, uz = sz / L, el = 1 + 0.35 * L;
    return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, u = Math.cos(a) * o.r * el, v = Math.sin(a) * o.r; return [cx + ux * u - uz * v, cz + uz * u + ux * v] as P2; });
  }
  const c = Math.cos(o.rotY ?? 0), s = Math.sin(o.rotY ?? 0), hw = o.w / 2, hd = o.d / 2;
  const base: P2[] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [o.x + a * c + b * s, o.z - a * s + b * c]);
  return hull([...base, ...base.map(([a, b]) => [a + sx * o.h, b + sz * o.h] as P2)]);
};
// court occluders (mirrors sets/Court.tsx building()/tree() calls: back row z~-12, side blocks rotated 90 deg)
export const COURT_OCCLUDERS: Occluder[] = [
  { kind: "box", x: -15, z: 0, w: 12, d: 6, h: 9, rotY: Math.PI / 2 }, { kind: "box", x: 16, z: 1, w: 12, d: 6, h: 8, rotY: -Math.PI / 2 },
  { kind: "blob", x: -9.5, z: -6.5, r: 1.9, h: 4.2 }, { kind: "blob", x: 9.6, z: -6.8, r: 2.0, h: 4.4 }, { kind: "blob", x: -10.5, z: 5.5, r: 1.8, h: 4.0 },
  { kind: "blob", x: 10.8, z: 6, r: 1.9, h: 4.2 }, { kind: "blob", x: 2.5, z: -9, r: 1.7, h: 3.6 },
];
export const GroundShade: React.FC<{ occ: Occluder[]; y: number; opacity: number; color?: string }> = ({ occ, y, opacity, color = "#2A2440" }) => {
  const geos = useMemo(() => occ.map((o) => { const p = shadowPoly(o), sh = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, -b))); return new THREE.ShapeGeometry(sh); }), [occ]);
  return <group position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>{geos.map((g, i) => <mesh key={i} geometry={g} renderOrder={1}>
    <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-2} toneMapped={false} /></mesh>)}</group>;
};
