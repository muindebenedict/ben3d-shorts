// Winter + plumbing + house kit (v9, first used in videos/FreezeTaps.tsx). Logged in rules/ACTION-LIBRARY.md.
// Snow, HoleWall (thick textured wall with real window/door holes), GableHouse9 shell, Icicles, Faucet + Drip + Stream,
// Thermometer, WaterBox / IceBlock, PressureGauge, CutPipe (cut-open explainer pipe: water / ice plug / pressure / bulge / rupture),
// WaterJet (burst spray), Stick (cylinder between two points), FPArm (first-person stick arm + mitten), PineTree, Snowman, Mailbox,
// PicketFence, SnowCar, furniture (Counter, Bed, Nightstand, Sofa, Bathtub, Toilet, PedestalSink, Wardrobe, Fridge, TVSet).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { Box, Cyl, Ball, patternTex, CanvasPlane } from "./toon";
import { V3, clamp, lerp } from "./kit";
import { GlowS } from "./extra2";

const W8 = "#1e1714";
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
type Kind = Parameters<typeof patternTex>[0];
const wCache = new Map<string, THREE.CanvasTexture>();
// cached static texture with optional wrapping (winter kit local cache)
export function wTex(key: string, px: [number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, wrap = false) {
  const k = key + "|" + px.join("x") + (wrap ? "|w" : ""); const hit = wCache.get(k); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; draw(cv.getContext("2d")!, px[0], px[1]);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; wCache.set(k, t); return t;
}
const useInk = (geo: THREE.BufferGeometry, line: number, thresh = 25, color = W8) => {
  const { size } = useThree();
  return useMemo(() => { const e = new LineSegmentsGeometry(); e.setPositions(new THREE.EdgesGeometry(geo, thresh).attributes.position.array as Float32Array); return new LineSegments2(e, new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: line, resolution: new THREE.Vector2(size.width, size.height) })); }, [geo, size, line, thresh, color]);
};

/* ---------- Snow: layered flake sheets that always face the camera (yaw), drifting sideways ---------- */
const flakeTex = () => wTex("flakes9", [256, 512], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 64; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 104729) % 991) / 991 * H, r = 2.2 + (i % 4) * 1.4;
  for (const yy of [y, y - H, y + H]) { const g = c.createRadialGradient(x, yy, 0, x, yy, r); g.addColorStop(0, "rgba(255,255,255,.98)"); g.addColorStop(0.6, "rgba(240,246,255,.8)"); g.addColorStop(1, "rgba(240,246,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, yy, r, 0, 7); c.fill(); } } }, true);
export const Snow: React.FC<{ t: number; c: V3; area: [number, number, number]; sheets?: number; speed?: number; o?: number; scale?: number; wind?: number }> = ({ t, c, area, sheets = 4, speed = 1, o = 0.85, scale = 1, wind = 0.15 }) => {
  const base = flakeTex(); const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  const texs = useMemo(() => Array.from({ length: sheets }, () => { const x = base.clone(); x.needsUpdate = true; return x; }), [base, sheets]);
  React.useLayoutEffect(() => { if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - c[0], camera.position.z - c[2]); });
  return (<group ref={ref} position={c}>{texs.map((tx, i) => { const k = sheets === 1 ? 0.5 : i / (sheets - 1), z = (k - 0.5) * area[2], sc = scale * (0.75 + 0.5 * k);
    tx.repeat.set(area[0] / 5 / sc, area[1] / 10 / sc); tx.offset.set(i * 0.31 - t * wind * (0.6 + k * 0.6) + Math.sin(t * 0.8 + i) * 0.02, (t * speed * (0.22 + i * 0.05)) % 1);
    return <mesh key={i} position={[0, area[1] / 2, z]}><planeGeometry args={[area[0], area[1]]} /><meshBasicMaterial map={tx} transparent opacity={o * (0.55 + 0.45 * k)} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>; })}</group>);
};

/* ---------- HoleWall: thick textured wall (ExtrudeGeometry) with real rectangular holes; local x along the wall, y up, faces +z ---------- */
export type Hole = { x: number; y: number; w: number; h: number }; // centre x, bottom y (wall-local)
export const HoleWall: React.FC<{ p: V3; rotY?: number; w: number; h: number; d?: number; holes?: Hole[]; kind: Kind; a: string; b: string; unit?: number; edge?: string; line?: number; tri?: number /* gable peak height above h */ }> = ({ p, rotY = 0, w, h, d = 0.3, holes = [], kind, a, b, unit = 1.4, edge = "#efe6d6", line = 3, tri = 0 }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); if (tri > 0) s.lineTo(0, h + tri); s.lineTo(-w / 2, h); s.closePath();
    for (const o of holes) { const q = new THREE.Path(); q.moveTo(o.x - o.w / 2, o.y); q.lineTo(o.x - o.w / 2, o.y + o.h); q.lineTo(o.x + o.w / 2, o.y + o.h); q.lineTo(o.x + o.w / 2, o.y); q.closePath(); s.holes.push(q); }
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
  }, [w, h, d, JSON.stringify(holes), tri]);
  const tex = patternTex(kind, a, b, [1 / unit, 1 / unit]);
  const ink = useInk(geo, line, 20);
  const mats = useMemo(() => [new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshToonMaterial({ color: edge, gradientMap: ramp })], [tex, edge]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <mesh geometry={geo} material={mats} />
    <primitive object={ink} />
  </group>);
};

/* ---------- gable house shell: 4 HoleWalls, gable roof (ridge along z) with snow, eave icicles; hole lists per wall ---------- */
export type HouseHoles = { front?: Hole[]; back?: Hole[]; left?: Hole[]; right?: Hole[] }; // left/right local x runs front->back (+z -> -z for right, -z -> +z for left... see below)
export const GableHouse9: React.FC<{ p: V3; w: number; d: number; h: number; rh?: number; holes?: HouseHoles; siding?: [string, string]; trim?: string; roof?: string; snow?: number; roofLift?: { y: number; rx: number; rz: number; dx?: number; dz?: number }; icicles?: number; t?: number; gable?: boolean; children?: React.ReactNode }> = ({ p, w, d, h, rh = 2.8, holes = {}, siding = ["#7fb0d8", "#76a6cd"], trim = "#f4efe6", roof = "#5a3a4a", snow = 1, roofLift, icicles = 1, gable = true, children }) => {
  const ov = 0.45, half = w / 2 + ov, L = Math.hypot(w / 2 + ov, rh * (w / 2 + ov) / (w / 2)), ang = Math.atan2(rh, w / 2);
  const roofG = (<group>
    {[-1, 1].map((s) => <group key={s} position={[s * (w / 4 + ov / 2) * 0.98, h + rh / 2 - (ov * rh / (w / 2)) / 2, 0]} rotation={[0, 0, -s * ang]}>
      <Box p={[0, 0, 0]} s={[L, 0.28, d + ov * 2]} color={roof} line={4} />
      {snow > 0 ? <Box p={[0, 0.2, 0]} s={[L * 0.98, 0.16 * snow, d + ov * 2 - 0.1]} color="#f4f8ff" line={3} /> : null}
    </group>)}
    <Box p={[0, h + rh + 0.05, 0]} s={[0.3, 0.3, d + ov * 2 + 0.05]} color={roof} line={3} />
    <Box p={[w * 0.22, h + rh * 0.75, -d * 0.2]} s={[0.8, rh * 1.1, 0.8]} color="#9a4a3a" line={3} />
    <Box p={[w * 0.22, h + rh * 1.32, -d * 0.2]} s={[0.95, 0.18, 0.95]} color={snow > 0 ? "#f4f8ff" : "#7a3a2a"} line={3} />
  </group>);
  const iceRow = (s: number) => icicles > 0 ? Array.from({ length: Math.round(d * 2.2) }, (_, i) => { const z = -d / 2 - ov * 0.6 + (i + 0.5) * (d + ov * 1.2) / Math.round(d * 2.2), Ln = (0.25 + ((i * 37) % 10) / 10 * 0.55) * icicles;
    return <Cyl key={i} p={[s * (half - 0.05), h - (ov * rh / (w / 2)) - 0.1 - Ln / 2, z]} rt={0.06} rb={0.004} h={Ln} color="#d6f0ff" line={2} />; }) : null;
  return (<group position={p}>
    <HoleWall p={[0, 0, d / 2]} w={w} h={h} tri={gable ? rh : 0} holes={holes.front} kind="plank" a={siding[0]} b={siding[1]} edge={trim} />
    <HoleWall p={[0, 0, -d / 2]} rotY={Math.PI} w={w} h={h} tri={gable ? rh : 0} holes={holes.back} kind="plank" a={siding[0]} b={siding[1]} edge={trim} />
    {/* right wall (x = +w/2) faces +x: local x = -world z ; left wall (x = -w/2) faces -x: local x = +world z */}
    <HoleWall p={[w / 2, 0, 0]} rotY={Math.PI / 2} w={d} h={h} holes={holes.right} kind="plank" a={siding[0]} b={siding[1]} edge={trim} />
    <HoleWall p={[-w / 2, 0, 0]} rotY={-Math.PI / 2} w={d} h={h} holes={holes.left} kind="plank" a={siding[0]} b={siding[1]} edge={trim} />
    {[[w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([x, z], i) => <Box key={i} p={[x, h / 2, z]} s={[0.34, h, 0.34]} color={trim} line={3} />)}
    <Box p={[0, 0.02, 0]} s={[w - 0.2, 0.04, d - 0.2]} color="#6a5a4a" line={1} />
    {roofLift ? <group position={[roofLift.dx ?? 0, roofLift.y, roofLift.dz ?? 0]} rotation={[roofLift.rx, 0, roofLift.rz]}>{roofG}</group> : <>{roofG}{iceRow(1)}{iceRow(-1)}</>}
    {children}
  </group>);
};

/* ---------- Icicles row along local x (hang down from y = 0) ---------- */
export const Icicles: React.FC<{ p: V3; len: number; n?: number; rotY?: number; maxL?: number; grow?: number }> = ({ p, len, n = 10, rotY = 0, maxL = 0.7, grow = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]}>{Array.from({ length: n }, (_, i) => { const L = (0.25 + ((i * 53) % 10) / 10 * 0.75) * maxL * grow; if (L < 0.02) return null; return <Cyl key={i} p={[-len / 2 + (i + 0.5) * len / n, -L / 2, ((i * 17) % 5) * 0.02]} rt={0.05 + (i % 3) * 0.012} rb={0.004} h={L} color="#d6f0ff" line={2} />; })}</group>
);

/* ---------- Stick: cylinder between two points (arms, pipes, poles) ---------- */
export const Stick: React.FC<{ a: V3; b: V3; r: number; color: string; ink?: boolean }> = ({ a, b, r, color, ink = true }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 0.001;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
  return (<group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}>
    <mesh><cylinderGeometry args={[r, r, L, 14]} /><meshToonMaterial color={color} gradientMap={ramp} /></mesh>
    {ink ? <mesh><cylinderGeometry args={[r + 0.018, r + 0.018, L + 0.01, 14]} /><meshBasicMaterial color={W8} side={THREE.BackSide} /></mesh> : null}
  </group>);
};
// first-person stick arm: shoulder (off-screen) -> elbow (auto, bends down) -> mitten hand, sleeve cuff near the wrist
export const FPArm: React.FC<{ sh: V3; hand: V3; r?: number; sleeve?: string; ink?: string; bend?: number }> = ({ sh, hand: hp, r = 0.045, sleeve = "#d8483a", ink = W8, bend = 0.25 }) => {
  const m: V3 = [(sh[0] + hp[0]) / 2, (sh[1] + hp[1]) / 2 - bend, (sh[2] + hp[2]) / 2];
  const u = (k: number): V3 => [lerp(m[0], hp[0], k), lerp(m[1], hp[1], k), lerp(m[2], hp[2], k)];
  return (<group>
    <Stick a={sh} b={m} r={r * 2.2} color={sleeve} /><Stick a={m} b={u(0.55)} r={r * 2.0} color={sleeve} />
    <Stick a={u(0.5)} b={hp} r={r} color={ink} ink={false} />
    <Ball p={hp} r={r * 2.3} s={[1.15, 1, 1]} color={ink} ink={0} />
  </group>);
};

/* ---------- Faucet: chrome gooseneck kitchen faucet (or short bath spout) with two cross handles (hot/cold). local origin = deck ---------- */
export const spoutTip = (s = 1, kind: "goose" | "short" = "goose"): V3 => kind === "goose" ? [0, 0.7 * s, 0.56 * s] : [0, 0.22 * s, 0.42 * s];
const Cross: React.FC<{ p: V3; ang: number; cap: string; s: number }> = ({ p, ang, cap, s }) => (
  <group position={p} rotation={[0, ang, 0]} scale={s}>
    <Cyl p={[0, 0.07, 0]} rt={0.06} h={0.14} color="#c9d2e0" line={2} />
    <Box p={[0, 0.16, 0]} s={[0.36, 0.05, 0.06]} color="#dfe6f0" line={2} /><Box p={[0, 0.16, 0]} s={[0.06, 0.05, 0.36]} color="#dfe6f0" line={2} />
    <Cyl p={[0, 0.2, 0]} rt={0.05} h={0.05} color={cap} line={2} />
  </group>
);
export const Faucet: React.FC<{ p: V3; rotY?: number; s?: number; hot?: number; cold?: number; kind?: "goose" | "short"; chrome?: string; shine?: number }> = ({ p, rotY = 0, s = 1, hot = 0, cold = 0, kind = "goose", chrome = "#c9d2e0", shine = 0 }) => {
  const R = 0.28;
  return (<group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Box p={[0, 0.03, 0]} s={[0.9, 0.06, 0.2]} color="#b8c2d2" line={2} />
    {kind === "goose" ? <>
      <Cyl p={[0, 0.43, 0]} rt={0.055} h={0.8} color={chrome} line={2} />
      <mesh position={[0, 0.83, R]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[R, 0.055, 10, 24, Math.PI]} /><meshToonMaterial color={chrome} gradientMap={ramp} /></mesh>
      <mesh position={[0, 0.83, R]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[R, 0.075, 10, 24, Math.PI]} /><meshBasicMaterial color={W8} side={THREE.BackSide} /></mesh>
      <Cyl p={[0, 0.77, 2 * R]} rt={0.06} h={0.13} color={chrome} line={2} />
    </> : <>
      <Cyl p={[0, 0.14, 0]} rt={0.07} h={0.2} color={chrome} line={2} />
      <Cyl p={[0, 0.24, 0.2]} rt={0.055} h={0.42} rot={[Math.PI / 2, 0, 0]} color={chrome} line={2} />
      <Cyl p={[0, 0.23, 0.41]} rt={0.058} h={0.06} color={chrome} line={2} />
    </>}
    <Cross p={[-0.32, 0.03, 0]} ang={hot} cap="#e5233a" s={1} /><Cross p={[0.32, 0.03, 0]} ang={-cold} cap="#2f8cff" s={1} />
    {shine > 0 ? <GlowS p={[0.05, kind === "goose" ? 0.95 : 0.3, 0.25]} r={0.35 * shine} color="rgba(255,255,255,1)" o={0.9 * shine} /> : null}
  </group>);
};
// a steady drip: drop swells at the tip, detaches, falls `fall` units with gravity, splash ring. rate = drops / s. world coords.
export const Drip: React.FC<{ p: V3; t: number; rate?: number; fall?: number; r?: number; on?: number; phase?: number; color?: string; ring?: boolean }> = ({ p, t, rate = 1.4, fall = 0.9, r = 0.055, on = 1, phase = 0, color = "#bfe6ff", ring = true }) => {
  if (on <= 0) return null; const T = 1 / rate, u = ((t + phase) * rate) % 1, g = 14, tFall = Math.sqrt(2 * fall / g);
  const form = 0.55, du = (u - form) * T; const falling = u >= form && du < tFall; const sw = u < form ? 0.35 + 0.65 * (u / form) : 1;
  const y = falling ? p[1] - 0.5 * g * du * du - r : p[1] - r * sw;
  const sp = u >= form && du >= tFall ? clamp((du - tFall) / 0.35) : -1;
  return (<group>
    {u < form || falling ? <Ball p={[p[0], y, p[2]]} r={r * sw} s={[1, falling ? 1.35 : 1.1, 1]} color={color} ink={0.018} /> : null}
    {ring && sp >= 0 && sp < 1 ? <mesh position={[p[0], p[1] - fall + 0.01, p[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.03 + sp * 0.22, 0.05 + sp * 0.24, 24]} /><meshBasicMaterial color="#e6f6ff" transparent opacity={(1 - sp) * 0.85 * on} depthWrite={false} /></mesh> : null}
  </group>);
};
// running water stream from a spout tip down to `fall` (width k 0..1 thins it to a trickle)
export const Stream: React.FC<{ p: V3; t: number; fall: number; k: number; r?: number }> = ({ p, t, fall, k, r = 0.07 }) => {
  if (k <= 0.02) return null; const rr = r * Math.sqrt(k);
  return (<group>
    <mesh position={[p[0], p[1] - fall / 2, p[2]]}><cylinderGeometry args={[rr * 0.85, rr, fall, 12, 1, true]} /><meshBasicMaterial color="#cfeeff" transparent opacity={0.75} depthWrite={false} /></mesh>
    {Array.from({ length: 4 }, (_, i) => { const u = (t * 2.6 + i / 4) % 1; return <mesh key={i} position={[p[0] + rr * 0.3, p[1] - u * fall, p[2] + rr * 0.6]}><boxGeometry args={[rr * 0.25, 0.12, 0.01]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.8 * k} /></mesh>; })}
    <mesh position={[p[0], p[1] - fall + 0.01, p[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[rr, rr + 0.12 * k + 0.04 * Math.sin(t * 20), 20]} /><meshBasicMaterial color="#e6f6ff" transparent opacity={0.7} depthWrite={false} /></mesh>
  </group>);
};

/* ---------- Thermometer: tube thermometer on a board (°F), column `temp`, frost 0..1 creeping over the glass ---------- */
const thermoBoard = () => wTex("thermo9", [220, 640], (c, W, H) => {
  c.fillStyle = "#fbf6ea"; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 40); c.fill(); c.strokeStyle = W8; c.lineWidth = 10; c.stroke();
  c.fillStyle = "#c8102e"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText("°F", W / 2, 54);
  for (let v = -20; v <= 60; v += 10) { const y = TY(v, H); c.fillStyle = W8; c.fillRect(W * 0.6, y - 3, 34, 6); c.font = "800 30px Inter, Arial"; c.textAlign = "right"; c.fillStyle = v === 0 ? "#2f6bff" : v === 30 ? "#1f9a6a" : W8; c.fillText(String(v), W * 0.36, y + 11); }
  for (let v = -20; v <= 60; v += 2) { const y = TY(v, H); c.fillStyle = W8; c.fillRect(W * 0.6, y - 1.5, 16, 3); }
  c.fillStyle = "rgba(47,107,255,.18)"; c.fillRect(W * 0.38, TY(32, H), W * 0.48, TY(-20, H) - TY(32, H) + 8);
  c.fillStyle = "#2f6bff"; c.font = "900 22px Inter, Arial"; c.textAlign = "center"; c.fillText("FREEZE", W * 0.62, TY(33, H) - 10);
  c.fillStyle = "#fff"; c.strokeStyle = W8; c.lineWidth = 7; c.beginPath(); c.roundRect(W * 0.43, 80, 26, H - 210, 13); c.fill(); c.stroke();
  c.beginPath(); c.arc(W * 0.43 + 13, H - 105, 34, 0, 7); c.fillStyle = "#e5233a"; c.fill(); c.stroke();
});
const TY = (v: number, H: number) => lerp(H - 170, 110, (v + 20) / 80);
export const Thermometer: React.FC<{ p: V3; rot?: V3; s?: number; temp: number; frost?: number }> = ({ p, rot, s = 1, temp, frost = 0 }) => {
  const W = 0.62 * s, H = 1.8 * s, px = 640, colTop = TY(clamp(temp, -20, 60), px) / px, colBot = (px - 105) / px;
  const cx = (0.43 * 220 + 13) / 220 - 0.5, ch = (colBot - colTop) * H;
  const frostTex = wTex("frost9", [220, 640], (c, Wt, Ht) => { c.clearRect(0, 0, Wt, Ht); for (let i = 0; i < 140; i++) { const x = ((i * 7919) % 997) / 997 * Wt, y = ((i * 6271) % 991) / 991 * Ht, edge = Math.min(x, Wt - x, y, Ht - y) / 110; if (edge > 1 && i % 3) continue; c.strokeStyle = `rgba(235,248,255,${0.75 - Math.min(edge, 1) * 0.4})`; c.lineWidth = 2.5; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + i; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); } } });
  return (<group position={p} rotation={rot}>
    <Box p={[0, 0, -0.04]} s={[W + 0.06, H + 0.06, 0.06]} color="#5a3a24" line={3} />
    <mesh position={[0, 0, 0.0]}><planeGeometry args={[W, H]} /><meshBasicMaterial map={thermoBoard()} transparent alphaTest={0.02} /></mesh>
    <mesh position={[cx * W, (0.5 - (colTop + colBot) / 2) * H, 0.01]}><planeGeometry args={[0.038 * s, ch]} /><meshBasicMaterial color="#e5233a" /></mesh>
    {frost > 0 ? <mesh position={[0, 0, 0.02]}><planeGeometry args={[W, H]} /><meshBasicMaterial map={frostTex} transparent opacity={clamp(frost)} depthWrite={false} /></mesh> : null}
  </group>);
};

/* ---------- water volume (translucent box with a rippling bright top) and ice block (frosted, cracked top) ---------- */
const rippleTex = () => wTex("ripple9", [256, 256], (c, W, H) => { c.fillStyle = "rgba(120,200,255,.0)"; c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 4; for (let i = 0; i < 14; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 6271) % 991) / 991 * H; c.beginPath(); c.ellipse(x, y, 24 + (i % 4) * 10, 6 + (i % 3) * 3, 0, 0.3, Math.PI - 0.3); c.stroke(); } }, true);
export const WaterBox: React.FC<{ p: V3; s: [number, number]; level: number; t: number; color?: string; o?: number }> = ({ p, s, level, t, color = "#2f8fff", o = 0.5 }) => {
  const rt = useMemo(() => { const x = rippleTex().clone(); x.needsUpdate = true; return x; }, []);
  if (level <= 0.01) return null;
  rt.repeat.set(s[0] / 2.5, s[1] / 2.5); rt.offset.set(t * 0.05, Math.sin(t * 0.9) * 0.04);
  return (<group position={p}>
    <mesh renderOrder={5} position={[0, level / 2, 0]}><boxGeometry args={[s[0], level, s[1]]} /><meshToonMaterial color={color} transparent opacity={o} gradientMap={ramp} depthWrite={false} /></mesh>
    <mesh renderOrder={6} position={[0, level + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s[0], s[1]]} /><meshBasicMaterial color="#7cc6ff" transparent opacity={0.55} depthWrite={false} /></mesh>
    <mesh renderOrder={7} position={[0, level + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s[0], s[1]]} /><meshBasicMaterial map={rt} transparent depthWrite={false} /></mesh>
  </group>);
};
const iceTop = (seed: number) => wTex("icetop9" + seed, [512, 512], (c, W, H) => {
  const rnd = (n: number) => { const x = Math.sin(n * 12.99 + seed * 7.7) * 43758.5; return x - Math.floor(x); };
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#e9f7ff"); g.addColorStop(0.5, "#bfe4fb"); g.addColorStop(1, "#d8f0ff"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; for (let i = 0; i < 9; i++) { let x = rnd(i) * W, y = rnd(i + 9) * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(i * 6 + k) - 0.5) * 120; y += (rnd(i * 7 + k + 3) - 0.5) * 120; c.lineTo(x, y); } c.stroke(); }
  c.strokeStyle = "rgba(60,120,170,.45)"; c.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = rnd(i + 40) * W, y = rnd(i + 50) * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd(i * 5 + k + 60) - 0.5) * 90; y += (rnd(i * 3 + k + 70) - 0.5) * 90; c.lineTo(x, y); } c.stroke(); }
  c.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(rnd(i + 90) * W, rnd(i + 130) * H, 2 + rnd(i) * 4, 0, 7); c.fill(); }
});
export const IceBlock: React.FC<{ p: V3; s: V3; seed?: number; o?: number; rot?: V3; color?: string; top?: number }> = ({ p, s, seed = 1, o = 0.62, rot, color = "#a8dcff", top = 0.78 }) => (
  <group position={p} rotation={rot}>
    <mesh position={[0, s[1] / 2, 0]}><boxGeometry args={[s[0], s[1], s[2]]} /><meshToonMaterial color={color} transparent opacity={o} gradientMap={ramp} depthWrite={false} /></mesh>
    <mesh position={[0, s[1] + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s[0], s[2]]} /><meshBasicMaterial map={iceTop(seed)} transparent opacity={top} depthWrite={false} /></mesh>
    <mesh position={[0, s[1] / 2, s[2] / 2 + 0.006]}><planeGeometry args={[s[0], s[1]]} /><meshBasicMaterial map={iceTop(seed + 3)} transparent opacity={0.45} depthWrite={false} /></mesh>
  </group>
);

/* ---------- PressureGauge: round dial 0..max PSI with green/yellow/red bands; needle k 0..1 ---------- */
const gaugeFace = (max: number) => wTex("gauge9" + max, [512, 512], (c, W, H) => {
  const cx = W / 2, cy = H / 2, R = W / 2 - 10, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  c.fillStyle = "#c9ced8"; c.beginPath(); c.arc(cx, cy, R + 6, 0, 7); c.fill(); c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(cx, cy, R - 18, 0, 7); c.fill(); c.strokeStyle = W8; c.lineWidth = 12; c.beginPath(); c.arc(cx, cy, R - 18, 0, 7); c.stroke();
  const band = (k0: number, k1: number, col: string) => { c.strokeStyle = col; c.lineWidth = 30; c.beginPath(); c.arc(cx, cy, R - 52, lerp(a0, a1, k0), lerp(a0, a1, k1)); c.stroke(); };
  band(0, 0.45, "#2fbf6a"); band(0.45, 0.7, "#ffc23a"); band(0.7, 1, "#e5233a");
  c.fillStyle = W8; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 34px Inter, Arial";
  for (let i = 0; i <= 5; i++) { const a = lerp(a0, a1, i / 5); c.strokeStyle = W8; c.lineWidth = 8; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 36), cy + Math.sin(a) * (R - 36)); c.lineTo(cx + Math.cos(a) * (R - 72), cy + Math.sin(a) * (R - 72)); c.stroke(); c.fillText(String(Math.round(max * i / 5)), cx + Math.cos(a) * (R - 112), cy + Math.sin(a) * (R - 112)); }
  for (let i = 0; i <= 25; i++) { const a = lerp(a0, a1, i / 25); c.lineWidth = 3; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 36), cy + Math.sin(a) * (R - 36)); c.lineTo(cx + Math.cos(a) * (R - 54), cy + Math.sin(a) * (R - 54)); c.stroke(); }
  c.font = "900 46px Inter, Arial"; c.fillStyle = "#c8102e"; c.fillText("PSI", cx, cy + R * 0.42);
});
export const PressureGauge: React.FC<{ p: V3; r?: number; k: number; t?: number; max?: number; rot?: V3; shake?: number }> = ({ p, r = 0.6, k, t = 0, max = 5000, rot, shake = 0 }) => {
  const a = lerp(Math.PI * 0.75, Math.PI * 2.25, clamp(k)) + Math.sin(t * 47) * 0.04 * shake;
  return (<group position={[p[0] + Math.sin(t * 61) * 0.012 * shake, p[1], p[2]]} rotation={rot}>
    <Cyl p={[0, 0, -0.06]} rt={r * 1.06} h={0.14} rot={[Math.PI / 2, 0, 0]} color="#b8c2d2" line={3} />
    <mesh position={[0, 0, 0.02]}><circleGeometry args={[r, 40]} /><meshBasicMaterial map={gaugeFace(max)} /></mesh>
    <group position={[0, 0, 0.05]} rotation={[0, 0, -a]}><Box p={[r * 0.36, 0, 0]} s={[r * 0.8, 0.045 * r * 1.6, 0.02]} color="#c8102e" line={2} /></group>
    <Cyl p={[0, 0, 0.06]} rt={0.07 * r} h={0.04} rot={[Math.PI / 2, 0, 0]} color={W8} line={1} />
  </group>);
};

/* ---------- CutPipe: explainer pipe along +x, front half cut away; the cut plane shows water / ice plug / trapped-water pressure.
   ice: [x0, x1] extent of the plug, iceK 0..1 crystal growth; trap: [x0, x1] trapped water, press 0..1 (darker + arrows); bulge {x,k}; rupture 0..1 ---------- */
export const CutPipe: React.FC<{ p: V3; L: number; r: number; t: number; ice?: [number, number]; iceK?: number; trap?: [number, number]; press?: number; flow?: number; bulge?: { x: number; k: number }; rupture?: number; copper?: string; empty?: [number, number] }> = ({ p, L, r, t, ice = [0, 0], iceK = 0, trap = [0, 0], press = 0, flow = 0, bulge = { x: 0, k: 0 }, rupture = 0, copper = "#d9824a", empty }) => {
  const bk = Math.round(bulge.k * 40) / 40;
  const geo = useMemo(() => { const pts: THREE.Vector2[] = []; const N = 60; for (let i = 0; i <= N; i++) { const y = -L / 2 + L * i / N, rr = r * (1 + 0.22 * bk * Math.exp(-(((y - bulge.x) / 0.9) ** 2))); pts.push(new THREE.Vector2(rr, y)); } return new THREE.LatheGeometry(pts, 36, Math.PI / 2, Math.PI); }, [L, r, bk, bulge.x]);
  const ink = useInk(geo, 3, 30);
  const px = 1600, py = 120;
  return (<group position={p}>
    <group rotation={[0, 0, -Math.PI / 2]}>
      <mesh geometry={geo}><meshToonMaterial color={copper} side={THREE.DoubleSide} gradientMap={ramp} /></mesh>
      <primitive object={ink} />
    </group>
    {/* wall-thickness rims along the cut + end rings */}
    {[-1, 1].map((s) => <Box key={s} p={[0, s * r, 0.0]} s={[L, 0.07, 0.12]} color="#b8662e" line={2} />)}
    {[-1, 1].map((s) => <mesh key={"e" + s} position={[s * L / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[r, 0.06, 8, 36, Math.PI]} /><meshToonMaterial color="#b8662e" gradientMap={ramp} /></mesh>)}
    {/* contents painted on the cut plane (dynamic) */}
    <CanvasPlane p={[0, 0, 0.005]} s={[L, r * 1.94]} px={[px, py]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); const X = (x: number) => (x / L + 0.5) * W;
      c.fillStyle = "#3d9bff"; c.fillRect(0, 0, W, H);
      if (empty) { c.fillStyle = "#2a1a14"; c.fillRect(X(empty[0]), 0, X(empty[1]) - X(empty[0]), H); }
      // flowing highlight dashes
      c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 5; c.lineCap = "round"; for (let i = 0; i < 26; i++) { const x = ((i * 97 + t * flow * 180) % (W + 80)) - 40, y = H * (0.2 + ((i * 37) % 7) / 10); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 38, y); c.stroke(); }
      // trapped, pressurised water
      if (trap[1] > trap[0]) { const a = X(trap[0]), b = X(trap[1]); c.fillStyle = `rgba(10,30,120,${0.15 + press * 0.55})`; c.fillRect(a, 0, b - a, H);
        c.fillStyle = `rgba(255,255,255,${0.35 + press * 0.5})`; const n = Math.max(2, Math.floor((b - a) / 70)); for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * (b - a) / n + Math.sin(t * (6 + press * 30) + i) * 6 * press, yy = H / 2 + Math.cos(t * 9 + i * 2) * 4 * press, sz = 14 + press * 10; c.beginPath(); c.moveTo(x + sz, yy); c.lineTo(x - sz * 0.6, yy - sz * 0.7); c.lineTo(x - sz * 0.6, yy + sz * 0.7); c.closePath(); c.fill(); } }
      // ice plug: crystals growing from the walls (iceK<1) then a solid faceted plug
      if (ice[1] > ice[0] && iceK > 0) { const a = X(ice[0]), b = X(ice[1]), k = clamp(iceK);
        c.fillStyle = "#e6f7ff"; c.strokeStyle = W8; c.lineWidth = 3; const n = Math.max(3, Math.floor((b - a) / 26));
        for (const side of [0, 1]) { c.beginPath(); c.moveTo(a, side ? H : 0); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, sp = (i % 2 ? 0.55 : 0.32) * k * H * (0.85 + 0.3 * Math.sin(i * 2.3)); c.lineTo(x, side ? H - sp : sp); } c.lineTo(b, side ? H : 0); c.closePath(); c.fill(); c.stroke(); }
        if (k > 0.85) { c.globalAlpha = (k - 0.85) / 0.15; c.fillStyle = "#d4f0ff"; c.fillRect(a, 0, b - a, H); c.strokeStyle = "rgba(120,170,210,.8)"; c.lineWidth = 3; for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; c.beginPath(); c.moveTo(x - 10, 6); c.lineTo(x + 8, H / 2); c.lineTo(x - 6, H - 6); c.stroke(); } c.strokeStyle = W8; c.lineWidth = 4; c.strokeRect(a, 2, b - a, H - 4); c.globalAlpha = 1; } }
    }} />
    {rupture > 0 ? <PipeRupture x={bulge.x} r={r * (1 + 0.22 * bk)} k={rupture} /> : null}
  </group>);
};
// torn metal petals peeling up out of the pipe top at x (pipe-local), k 0..1
const PipeRupture: React.FC<{ x: number; r: number; k: number }> = ({ x, r, k }) => (
  <group position={[x, r * 0.92, -0.05]}>
    {[-1, -0.35, 0.35, 1].map((s, i) => <group key={i} position={[s * 0.28, 0, 0]} rotation={[0, 0, -s * 0.9 * k]}><mesh position={[0, 0.22 * k + 0.05, 0]}><coneGeometry args={[0.16, 0.5 * k + 0.1, 3]} /><meshToonMaterial color="#c8723c" gradientMap={ramp} /></mesh></group>)}
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9 * k + 0.05, 0.35]} /><meshBasicMaterial color="#160e0a" /></mesh>
  </group>
);

/* ---------- WaterJet: burst spray from p along dir (stream core + droplets on ballistic arcs + mist), active after t0 ---------- */
export const WaterJet: React.FC<{ p: V3; dir: V3; t: number; t0: number; speed?: number; spread?: number; n?: number; g?: number; floor?: number; k?: number; r?: number; seed?: number }> = ({ p, dir, t, t0, speed = 7, spread = 0.35, n = 34, g = 9.8, floor = 0, k = 1, r = 0.07, seed = 1 }) => {
  const d = t - t0; if (d < 0 || k <= 0) return null;
  const rnd = (i: number) => { const x = Math.sin(i * 91.3 + seed * 17.7) * 43758.5453; return x - Math.floor(x); };
  const L = Math.hypot(dir[0], dir[1], dir[2]); const D: V3 = [dir[0] / L, dir[1] / L, dir[2] / L];
  const life = 0.9, coreL = Math.min(1, d * 6) * speed * 0.32 * k;
  return (<group>
    <Stick a={p} b={[p[0] + D[0] * coreL, p[1] + D[1] * coreL - 0.1 * coreL * coreL, p[2] + D[2] * coreL]} r={0.13 * k} color="#bfe8ff" ink={false} />
    {Array.from({ length: n }, (_, i) => { const ph = rnd(i) * life, age = (d + ph) % life; if (d < ph * 0.5) return null;
      const sv = speed * (0.6 + rnd(i + 5) * 0.55) * k, ox = (rnd(i + 11) - 0.5) * spread * 2, oy = (rnd(i + 23) - 0.5) * spread * 2, oz = (rnd(i + 37) - 0.5) * spread * 2;
      const v: V3 = [(D[0] + ox) * sv, (D[1] + oy) * sv, (D[2] + oz) * sv]; const y = Math.max(floor + 0.03, p[1] + v[1] * age - 0.5 * g * age * age);
      return <Ball key={i} p={[p[0] + v[0] * age, y, p[2] + v[2] * age]} r={r * (0.6 + rnd(i + 3) * 0.8) * (1 - age / life * 0.4)} color={i % 4 ? "#9fd8ff" : "#ffffff"} ink={0.015} />; })}
    <GlowS p={[p[0] + D[0] * 0.5, p[1] + D[1] * 0.5, p[2] + D[2] * 0.5]} r={1.1 * k} color="rgba(200,235,255,1)" o={0.45 * k} />
  </group>);
};

/* ---------- outdoor winter props ---------- */
export const PineTree: React.FC<{ p: V3; s?: number; snow?: number }> = ({ p, s = 1, snow = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.45, 0]} rt={0.16} h={0.9} color="#6a4026" line={2} />
    {[0, 1, 2].map((i) => <React.Fragment key={i}><Cyl p={[0, 1.2 + i * 0.95, 0]} rt={0.05} rb={1.25 - i * 0.3} h={1.5} color={i % 2 ? "#2e7a52" : "#2a6e4a"} line={3} />{snow > 0 ? <Cyl p={[0, 1.42 + i * 0.95, 0]} rt={0.04} rb={(1.25 - i * 0.3) * 0.62} h={0.9} color="#f4f8ff" line={2} /> : null}</React.Fragment>)}
  </group>
);
export const Snowman: React.FC<{ p: V3; s?: number; rotY?: number; scarf?: string }> = ({ p, s = 1, rotY = 0, scarf = "#e5233a" }) => (
  <group position={p} scale={s} rotation={[0, rotY, 0]}>
    <Ball p={[0, 0.62, 0]} r={0.66} color="#f4f8ff" /><Ball p={[0, 1.55, 0]} r={0.46} color="#f4f8ff" /><Ball p={[0, 2.22, 0]} r={0.33} color="#f4f8ff" />
    <Cyl p={[0, 2.25, 0.36]} rt={0.05} rb={0.001} h={0.34} rot={[Math.PI / 2, 0, 0]} color="#ff8a2a" line={2} />
    {[-0.12, 0.12].map((x) => <Ball key={x} p={[x, 2.33, 0.29]} r={0.04} color="#1e1714" ink={0} />)}{[1.4, 1.62, 1.84].map((y) => <Ball key={y} p={[0, y + 0.0, 0.44]} r={0.045} color="#1e1714" ink={0} />)}
    <Cyl p={[0, 1.92, 0]} rt={0.36} h={0.13} color={scarf} line={2} /><Box p={[0.18, 1.72, 0.33]} s={[0.14, 0.4, 0.06]} rot={[0, 0, 0.2]} color={scarf} line={2} />
    <Cyl p={[0, 2.56, 0]} rt={0.24} h={0.06} color="#1e1714" line={1} /><Cyl p={[0, 2.74, 0]} rt={0.17} h={0.34} color="#1e1714" line={1} />
    <Box p={[-0.55, 1.75, 0]} s={[0.6, 0.04, 0.04]} rot={[0, 0, 0.5]} color="#6a4026" line={1} /><Box p={[0.55, 1.75, 0]} s={[0.6, 0.04, 0.04]} rot={[0, 0, -0.5]} color="#6a4026" line={1} />
  </group>
);
export const Mailbox: React.FC<{ p: V3; color?: string; rotY?: number }> = ({ p, color = "#2f6bff", rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 0.65, 0]} s={[0.1, 1.3, 0.1]} color="#6a4026" line={2} /><Box p={[0, 1.45, 0]} s={[0.4, 0.36, 0.7]} color={color} line={3} /><Box p={[0, 1.66, 0]} s={[0.42, 0.1, 0.72]} color="#f4f8ff" line={2} /><Box p={[0.24, 1.55, -0.1]} s={[0.04, 0.3, 0.08]} color="#e5233a" line={1} /></group>
);
export const PicketFence: React.FC<{ p: V3; len: number; rotY?: number; color?: string; snow?: boolean }> = ({ p, len, rotY = 0, color = "#f4efe6", snow = true }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {Array.from({ length: Math.round(len / 0.36) }, (_, i) => <Box key={i} p={[-len / 2 + (i + 0.5) * 0.36, 0.55, 0]} s={[0.2, 1.1, 0.06]} color={color} line={2} />)}
    <Box p={[0, 0.75, -0.05]} s={[len, 0.1, 0.05]} color={color} line={2} /><Box p={[0, 0.35, -0.05]} s={[len, 0.1, 0.05]} color={color} line={2} />
    {snow ? <Box p={[0, 1.12, 0]} s={[len, 0.07, 0.12]} color="#f8fbff" line={1} /> : null}
  </group>
);
export const SnowCar: React.FC<{ p: V3; rotY?: number; color?: string }> = ({ p, rotY = 0, color = "#e5483f" }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.75, 0]} s={[4.2, 0.9, 1.9]} color={color} line={3} /><Box p={[-0.2, 1.45, 0]} s={[2.4, 0.7, 1.7]} color={color} line={3} />
    <Box p={[-0.2, 1.47, 0.86]} s={[2.1, 0.5, 0.02]} color="#9ec4e6" line={2} />
    <Box p={[-0.2, 1.88, 0]} s={[2.3, 0.22, 1.6]} color="#f8fbff" line={2} /><Box p={[1.4, 1.26, 0]} s={[1.3, 0.12, 1.7]} color="#f8fbff" line={2} />
    {[[-1.3, 0.96], [1.3, 0.96], [-1.3, -0.96], [1.3, -0.96]].map(([x, z], i) => <Cyl key={i} p={[x, 0.38, z]} rt={0.38} h={0.3} rot={[Math.PI / 2, 0, 0]} color="#1e1714" line={2} />)}
    <GlowS p={[2.12, 0.85, 0.6]} r={0.25} color="rgba(255,240,200,1)" o={0.3} />
  </group>
);

/* ---------- furniture ---------- */
export const Counter: React.FC<{ p: V3; w: number; d?: number; h?: number; top?: string; body?: string; sink?: number /* sink x (local) or NaN */; rotY?: number }> = ({ p, w, d = 1.0, h = 1.15, top = "#f2efe8", body = "#2f7a6a", sink, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, (h - 0.08) / 2, 0]} s={[w, h - 0.08, d - 0.06]} color={body} line={3} />
    <Box p={[0, h - 0.04, 0.02]} s={[w + 0.06, 0.08, d]} color={top} line={3} />
    {Array.from({ length: Math.max(1, Math.round(w / 0.9)) }, (_, i) => { const cw = w / Math.max(1, Math.round(w / 0.9)), x = -w / 2 + (i + 0.5) * cw; return <React.Fragment key={i}><Box p={[x, (h - 0.1) / 2, d / 2 - 0.02]} s={[cw - 0.08, h - 0.25, 0.03]} color={body} line={2} /><Box p={[x + cw * 0.3, h * 0.62, d / 2 + 0.01]} s={[0.05, 0.2, 0.04]} color="#e0b04a" line={1} /></React.Fragment>; })}
    {sink !== undefined && !Number.isNaN(sink) ? <><Box p={[sink, h + 0.005, 0.0]} s={[1.0, 0.02, 0.62]} color="#c9d2e0" line={3} /><mesh position={[sink, h + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.86, 0.5]} /><meshBasicMaterial color="#7a8698" /></mesh><mesh position={[sink, h + 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.05, 16]} /><meshBasicMaterial color={W8} /></mesh></> : null}
  </group>
);
export const Bed: React.FC<{ p: V3; w?: number; L?: number; rotY?: number; frame?: string; sheet?: string; blanket?: string; pillow?: string; blanketTo?: number }> = ({ p, w = 2.4, L = 3.6, rotY = 0, frame = "#8a5230", sheet = "#f4f1ea", blanket = "#3f6fd8", pillow = "#ffffff", blanketTo = 0.62 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.45, 0]} s={[L, 0.5, w]} color={frame} line={3} /><Box p={[-L / 2 - 0.08, 1.1, 0]} s={[0.16, 2.2, w + 0.1]} color={frame} line={3} /><Box p={[L / 2 + 0.06, 0.75, 0]} s={[0.12, 1.3, w + 0.1]} color={frame} line={3} />
    <Box p={[0, 0.9, 0]} s={[L - 0.05, 0.4, w - 0.1]} color={sheet} line={3} />
    <Box p={[-L / 2 + 0.55, 1.22, 0]} s={[0.7, 0.26, w - 0.4]} color={pillow} line={2} />
    <Box p={[L / 2 - L * blanketTo / 2, 1.13, 0]} s={[L * blanketTo, 0.1, w + 0.02]} color={blanket} line={3} />
  </group>
);
export const Nightstand: React.FC<{ p: V3; color?: string; lamp?: number; lampColor?: string }> = ({ p, color = "#8a5230", lamp = 1, lampColor = "#ffd770" }) => (
  <group position={p}><Box p={[0, 0.6, 0]} s={[0.9, 1.2, 0.8]} color={color} line={3} /><Box p={[0, 0.75, 0.41]} s={[0.7, 0.04, 0.02]} color="#5a3420" line={1} /><Box p={[0.12, 0.75, 0.43]} s={[0.1, 0.06, 0.04]} color="#e0b04a" line={1} />
    <Cyl p={[-0.15, 1.45, 0]} rt={0.06} h={0.5} color="#2b3350" line={2} /><Cyl p={[-0.15, 1.8, 0]} rt={0.16} rb={0.3} h={0.34} color={lampColor} line={2} />
    {lamp > 0 ? <GlowS p={[-0.15, 1.75, 0.1]} r={1.3} color="rgba(255,214,140,1)" o={0.55 * lamp} /> : null}</group>
);
export const Sofa: React.FC<{ p: V3; w?: number; color?: string; rotY?: number; cushion?: string }> = ({ p, w = 3.2, color = "#3f6fd8", rotY = 0, cushion }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.45, 0]} s={[w, 0.6, 1.2]} color={color} line={3} /><Box p={[0, 1.05, -0.45]} s={[w, 1.0, 0.3]} color={color} line={3} />
    {[-1, 1].map((s) => <Box key={s} p={[s * (w / 2 - 0.15), 0.85, 0.05]} s={[0.3, 0.6, 1.2]} color={color} line={3} />)}
    {[-0.5, 0.5].map((x) => <Box key={x} p={[x * (w - 0.7) / 1, 0.82, 0.08]} s={[(w - 0.7) / 2 - 0.05, 0.16, 1.0]} color={cushion ?? color} line={2} />)}
    {[-1, 1].map((s) => <Box key={"l" + s} p={[s * (w / 2 - 0.2), 0.08, 0.4]} s={[0.12, 0.16, 0.12]} color="#2b1a10" line={1} />)}
  </group>
);
export const Bathtub: React.FC<{ p: V3; L?: number; rotY?: number }> = ({ p, L = 3.0, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 0.55, 0]} s={[L, 1.1, 1.3]} color="#f4f6fb" line={3} /><Box p={[0, 1.08, 0]} s={[L - 0.3, 0.04, 1.0]} color="#bcd8f0" line={2} />{[-1, 1].map((s) => <Ball key={s} p={[s * (L / 2 - 0.25), 0.06, 0.5]} r={0.1} color="#e0b04a" ink={0.02} />)}</group>
);
export const Toilet: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 1.15, -0.32]} s={[0.8, 0.9, 0.36]} color="#f4f6fb" line={3} /><Cyl p={[0, 0.4, 0.05]} rt={0.36} rb={0.26} h={0.8} color="#f4f6fb" line={3} /><Box p={[0, 0.83, 0.05]} s={[0.76, 0.07, 0.8]} color="#ffffff" line={2} /></group>
);
export const PedestalSink: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Cyl p={[0, 0.6, 0]} rt={0.14} rb={0.24} h={1.2} color="#f4f6fb" line={3} /><Box p={[0, 1.32, 0]} s={[1.1, 0.24, 0.8]} color="#f4f6fb" line={3} /><mesh position={[0, 1.445, 0.03]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.85, 0.52]} /><meshBasicMaterial color="#aab8c8" /></mesh></group>
);
export const Wardrobe: React.FC<{ p: V3; color?: string; rotY?: number }> = ({ p, color = "#a0663a", rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 1.8, 0]} s={[1.8, 3.6, 0.9]} color={color} line={3} /><Box p={[0, 1.8, 0.46]} s={[0.04, 3.3, 0.02]} color="#5a3420" line={1} />{[-0.15, 0.15].map((x) => <Box key={x} p={[x, 1.9, 0.48]} s={[0.05, 0.3, 0.04]} color="#e0b04a" line={1} />)}</group>
);
export const Fridge: React.FC<{ p: V3; color?: string; rotY?: number; h?: number }> = ({ p, color = "#e8eef6", rotY = 0, h = 3.6 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, h / 2, 0]} s={[1.4, h, 1.1]} color={color} line={3} /><Box p={[0, h * 0.68, 0.56]} s={[1.36, 0.04, 0.02]} color="#8a96b8" line={1} />{[h * 0.82, h * 0.45].map((y) => <Box key={y} p={[0.5, y, 0.6]} s={[0.06, 0.5, 0.06]} color="#8a96b8" line={1} />)}
    <Box p={[-0.2, h * 0.86, 0.565]} s={[0.24, 0.3, 0.01]} color="#ffc23a" line={1} /><Box p={[0.15, h * 0.52, 0.565]} s={[0.3, 0.22, 0.01]} color="#ff6f8a" line={1} /></group>
);
export const TVSet: React.FC<{ p: V3; rotY?: number; screen?: string }> = ({ p, rotY = 0, screen = "#1c2a5a" }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 0.4, 0]} s={[2.2, 0.8, 0.8]} color="#6a4026" line={3} /><Box p={[0, 1.45, 0]} s={[2.0, 1.2, 0.12]} color="#1e1714" line={3} /><mesh position={[0, 1.45, 0.065]}><planeGeometry args={[1.8, 1.0]} /><meshBasicMaterial color={screen} /></mesh></group>
);

/* ---------- Spigot: outdoor hose bib on a wall (local +z = out of the wall), round wheel handle; frost/icicles optional ---------- */
export const Spigot: React.FC<{ p: V3; rotY?: number; s?: number; wheel?: number; shine?: number; frost?: number; split?: number }> = ({ p, rotY = 0, s = 1, wheel = 0, shine = 0, frost = 0, split = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Cyl p={[0, 0, 0.03]} rt={0.16} h={0.06} rot={[Math.PI / 2, 0, 0]} color="#b8c2d2" line={2} />
    <Cyl p={[0, 0, 0.2]} rt={0.07} h={0.34} rot={[Math.PI / 2, 0, 0]} color="#d9a24a" line={2} />
    <Cyl p={[0, -0.1, 0.36]} rt={0.065} h={0.22} color="#d9a24a" line={2} />
    <Cyl p={[0, 0.14, 0.22]} rt={0.03} h={0.16} color="#b8c2d2" line={1} />
    <group position={[0, 0.24, 0.22]} rotation={[0, wheel, 0]}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.12, 0.025, 8, 20]} /><meshToonMaterial color="#e5233a" gradientMap={ramp} /></mesh>{[0, 1].map((i) => <Box key={i} p={[0, 0, 0]} s={[0.24, 0.02, 0.02]} rot={[0, i * Math.PI / 2, 0]} color="#e5233a" line={1} />)}</group>
    {shine > 0 ? <GlowS p={[0.04, 0.05, 0.4]} r={0.3 * shine} color="rgba(255,255,255,1)" o={0.9 * shine} /> : null}
    {frost > 0 ? <><Ball p={[0, 0.05, 0.22]} r={0.1 * frost} s={[1.4, 0.8, 1.6]} color="#eef8ff" ink={0.01} />{[-0.05, 0.03].map((x, i) => <Cyl key={i} p={[x, -0.3 - 0.1 * frost, 0.36 + i * 0.03]} rt={0.03} rb={0.003} h={0.3 * frost + 0.05} color="#d6f0ff" line={1} />)}</> : null}
    {split > 0 ? <group position={[0, 0, 0.18]}>{[-1, 1].map((k) => <mesh key={k} position={[0, k * 0.06 * split, 0]} rotation={[0, 0, k * 0.6 * split]}><coneGeometry args={[0.04, 0.16 * split, 3]} /><meshToonMaterial color="#c8723c" gradientMap={ramp} /></mesh>)}</group> : null}
  </group>
);

/* =====================================================================================================
   ValveCutaway: a deck-mounted compression tap cut in half (front half removed), mechanism visible.
   Supply pipe comes up from below -> lower chamber -> valve SEAT (hole in a partition) -> upper chamber -> spout -> mouth.
   The cross handle turns the threaded stem: lift = turn / 2π * pitch, so a quarter turn raises the rubber washer
   off the seat by pitch / 4. Water only passes the seat once the washer has lifted (fillU fills the upper chamber,
   fillO runs it along the spout); flow 0..1 animates flow dashes. Local units: body centre x = 0, seat top y = 0.
   Helpers: valveLift(turn), valveGrip(turn, armIndex) = world-local position of a cross-arm tip (for a hand / IK).
   ===================================================================================================== */
export const VALVE = { pitch: 0.26, maxLift: 0.2, armR: 0.55, handleY: 1.72, mouth: [1.6, -0.55] as [number, number] };
export const valveLift = (turn: number) => clamp(turn / (Math.PI * 2) * VALVE.pitch, 0, VALVE.maxLift);
// tip of cross arm k (0 = +x, 1 = +z toward camera, 2 = -x, 3 = -z) after `turn` radians (CCW seen from above = opening)
export const valveGrip = (turn: number, k: number): V3 => { const a = turn + k * Math.PI / 2; return [VALVE.armR * Math.cos(a), VALVE.handleY + valveLift(turn), -VALVE.armR * Math.sin(a)]; };
// back half (z <= 0) of a tube of radius r along a 2D path in the xy plane
export function halfTubeGeo(path: [number, number][], r: number, seg = 18) {
  const pos: number[] = [], idx: number[] = [], n = path.length;
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    for (let j = 0; j <= seg; j++) { const u = (j / seg) * Math.PI, c = Math.cos(u), s = Math.sin(u); pos.push(path[i][0] - ty * r * c, path[i][1] + tx * r * c, -r * s); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const HalfTube: React.FC<{ path: [number, number][]; r: number; color: string; line?: number }> = ({ path, r, color, line = 3 }) => {
  const geo = useMemo(() => halfTubeGeo(path, r), [JSON.stringify(path), r]); const ink = useInk(geo, line, 40);
  return <group><mesh geometry={geo}><meshToonMaterial color={color} side={THREE.DoubleSide} gradientMap={ramp} /></mesh><primitive object={ink} /></group>;
};
// flat polygon in the cut plane (z), optional ink outline
const Flat: React.FC<{ pts: [number, number][]; color: string; z?: number; line?: number; o?: number }> = ({ pts, color, z = 0, line = 3, o = 1 }) => {
  const geo = useMemo(() => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return new THREE.ShapeGeometry(s); }, [JSON.stringify(pts)]);
  const ink = useInk(geo, line, 1);
  return <group position={[0, 0, z]}><mesh geometry={geo}><meshBasicMaterial color={color} transparent={o < 1} opacity={o} side={THREE.DoubleSide} /></mesh>{line > 0 ? <primitive object={ink} /> : null}</group>;
};
const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// sample a path (polyline of straight segments + one quarter arc) by arc length
const OUT_PATH: [number, number][] = (() => { const p: [number, number][] = []; for (let i = 0; i <= 6; i++) p.push([0.46 + (1.2 - 0.46) * i / 6, 0.3]); for (let i = 1; i <= 12; i++) { const a = Math.PI / 2 - (i / 12) * Math.PI / 2; p.push([1.2 + 0.4 * Math.cos(a), -0.1 + 0.4 * Math.sin(a)]); } for (let i = 1; i <= 5; i++) p.push([1.6, -0.1 - 0.45 * i / 5]); return p; })();
const pathLen = (p: [number, number][]) => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; };
const OUT_L = pathLen(OUT_PATH);
const subPath = (p: [number, number][], L: number[], k: number): [number, number][] => { const tot = L[L.length - 1] * clamp(k), out: [number, number][] = [p[0]]; for (let i = 1; i < p.length; i++) { if (L[i] <= tot) out.push(p[i]); else { const u = (tot - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(p[i - 1][0], p[i][0], u), lerp(p[i - 1][1], p[i][1], u)]); break; } } return out; };
const pointAt = (p: [number, number][], L: number[], k: number): [number, number] => { const sp = subPath(p, L, k); return sp[sp.length - 1]; };
// band along a path between offsets a and b (normal side), as a polygon
const band = (p: [number, number][], a: number, b: number): [number, number][] => { const nrm = p.map((_, i) => { const q0 = p[Math.max(0, i - 1)], q1 = p[Math.min(p.length - 1, i + 1)]; const tx = q1[0] - q0[0], ty = q1[1] - q0[1], L = Math.hypot(tx, ty) || 1; return [-ty / L, tx / L]; });
  return [...p.map((q, i) => [q[0] + nrm[i][0] * a, q[1] + nrm[i][1] * a] as [number, number]), ...p.map((q, i) => [q[0] + nrm[i][0] * b, q[1] + nrm[i][1] * b] as [number, number]).reverse()]; };

export const ValveCutaway: React.FC<{ p?: V3; s?: number; t: number; turn: number; fillU: number; fillO: number; flow?: number; chrome?: string; cut?: string; water?: string; cap?: string; deck?: boolean }> = ({ p = [0, 0, 0], s = 1, t, turn, fillU, fillO, flow = 0, chrome = "#c9d2e0", cut = "#e9c46a", water = "#3d9bff", cap = "#2f8cff", deck = true }) => {
  const lift = valveLift(turn), inner = "#7d8798", z = 0.004, zw = 0.002;
  const wOut = fillO > 0.01 ? subPath(OUT_PATH, OUT_L, fillO) : null;
  return (<group position={p} scale={s}>
    {/* ---- back half-shells (depth) ---- */}
    <HalfTube path={[[0, -6], [0, -0.75]]} r={0.34} color={chrome} /><HalfTube path={[[0, -6], [0, -0.75]]} r={0.24} color={inner} line={2} />
    <HalfTube path={[[0, -0.89], [0, 0.6]]} r={0.6} color={chrome} /><HalfTube path={[[0, -0.75], [0, 0.6]]} r={0.46} color={inner} line={2} />
    <HalfTube path={[[0, 0.6], [0, 1.0]]} r={0.36} color={chrome} /><HalfTube path={[[0, 0.6], [0, 1.0]]} r={0.12} color={inner} line={2} />
    <HalfTube path={[[0, 1.0], [0, 1.2]]} r={0.28} color="#b8c2d2" /><HalfTube path={OUT_PATH} r={0.28} color={chrome} /><HalfTube path={OUT_PATH} r={0.18} color={inner} line={2} />
    {/* seat partition (back half ring, top face) + body floor */}
    <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.17, 0.46, 32, 1, 0, Math.PI]} /><meshToonMaterial color="#b8c2d2" side={THREE.DoubleSide} gradientMap={ramp} /></mesh>
    {/* ---- water (cut-plane faces) ---- */}
    <Flat pts={rect(-0.24, -6, 0.24, -0.75)} color={water} z={zw} line={0} />
    <Flat pts={rect(-0.46, -0.75, 0.46, -0.12)} color={water} z={zw} line={0} />
    <Flat pts={rect(-0.17, -0.12, 0.17, 0.0)} color={water} z={zw} line={0} />
    {lift > 0.004 ? <Flat pts={rect(-0.34, 0.0, 0.34, lift + 0.01)} color={water} z={zw} line={0} /> : null}
    {fillU > 0.01 ? <Flat pts={rect(-0.46, 0.0, 0.46, 0.6 * clamp(fillU))} color={water} z={zw} line={0} /> : null}
    {wOut && wOut.length > 1 ? <Flat pts={band(wOut, 0.18, -0.18)} color={water} z={zw} line={0} /> : null}
    {/* flow dashes: up through the gap and along the spout */}
    {flow > 0 ? Array.from({ length: 7 }, (_, i) => { const u = (t * 0.45 * flow + i / 7) % 1; if (u > fillO) return null; const [x, y] = pointAt(OUT_PATH, OUT_L, u); return <mesh key={i} position={[x, y, 0.01]}><circleGeometry args={[0.035, 10]} /><meshBasicMaterial color="#e6f6ff" /></mesh>; }) : null}
    {flow > 0 && lift > 0.004 ? [-1, 1].map((sd) => { const u = (t * 1.3 + (sd > 0 ? 0.5 : 0)) % 1; return <mesh key={sd} position={[sd * (0.18 + u * 0.2), lift * 0.5 + u * 0.35 * fillU, 0.01]}><circleGeometry args={[0.03, 10]} /><meshBasicMaterial color="#e6f6ff" /></mesh>; }) : null}
    {/* ---- metal cut faces (brass) ---- */}
    {[rect(-0.34, -6, -0.24, -0.89), rect(0.24, -6, 0.34, -0.89),
      rect(-0.6, -0.89, -0.24, -0.75), rect(0.24, -0.89, 0.6, -0.75),
      rect(-0.6, -0.75, -0.46, 0.6), rect(0.46, -0.75, 0.6, 0.12), rect(0.46, 0.48, 0.6, 0.6),
      rect(-0.46, -0.12, -0.17, 0.0), rect(0.17, -0.12, 0.46, 0.0),
      rect(-0.36, 0.6, -0.12, 1.0), rect(0.12, 0.6, 0.36, 1.0), rect(-0.6, 0.56, -0.36, 0.64), rect(0.36, 0.56, 0.6, 0.64),
      rect(-0.28, 1.0, -0.12, 1.2), rect(0.12, 1.0, 0.28, 1.2),
      band(OUT_PATH.slice(1), 0.18, 0.28), band(OUT_PATH.slice(1), -0.18, -0.28)].map((q, i) => <Flat key={i} pts={q} color={cut} z={z} line={3} />)}
    {/* bonnet thread lines on the cut face */}
    {Array.from({ length: 6 }, (_, i) => <React.Fragment key={i}><mesh position={[-0.13, 0.66 + i * 0.06, z + 0.003]}><planeGeometry args={[0.04, 0.012]} /><meshBasicMaterial color={W8} /></mesh><mesh position={[0.13, 0.66 + i * 0.06, z + 0.003]}><planeGeometry args={[0.04, 0.012]} /><meshBasicMaterial color={W8} /></mesh></React.Fragment>)}
    {/* ---- moving parts (whole, not cut): washer + screw, threaded stem, cross handle ---- */}
    <group position={[0, lift, 0]}>
      <Cyl p={[0, 0.045, 0]} rt={0.27} h={0.09} color="#2b2236" line={2} />
      <Cyl p={[0, 0.0, 0]} rt={0.05} h={0.04} color="#d9a24a" line={1} />
      <Cyl p={[0, 0.17, 0]} rt={0.16} h={0.16} color="#b8c2d2" line={2} />
      <Cyl p={[0, 0.95, 0]} rt={0.1} h={1.5} color="#dfe6f0" line={2} />
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, 0.52 + i * 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.016, 6, 20]} /><meshToonMaterial color="#a8b2c4" gradientMap={ramp} /></mesh>)}
      <group position={[0, VALVE.handleY, 0]} rotation={[0, turn, 0]}>
        <Cyl p={[0, 0, 0]} rt={0.17} h={0.18} color={chrome} line={2} />
        {[0, 1, 2, 3].map((k) => <group key={k} rotation={[0, k * Math.PI / 2, 0]}><Cyl p={[0.28, 0, 0]} rt={0.055} rb={0.075} h={0.44} rot={[0, 0, Math.PI / 2]} color={chrome} line={2} /><Ball p={[VALVE.armR, 0, 0]} r={0.085} color={chrome} ink={0.025} /></group>)}
        <Cyl p={[0, 0.11, 0]} rt={0.12} h={0.05} color={cap} line={2} />
      </group>
    </group>
    {/* ---- countertop + basin (cut) ---- */}
    {deck ? <>
      {[rect(-1.6, -1.15, -0.34, -0.89), rect(0.34, -1.15, 1.05, -0.89), rect(2.45, -1.15, 3.2, -0.89)].map((q, i) => <Flat key={i} pts={q} color="#f2efe8" z={z} line={3} />)}
      <Box p={[-0.97, -1.02, -0.75]} s={[1.26, 0.26, 1.5]} color="#f2efe8" line={3} /><Box p={[0.7, -1.02, -0.75]} s={[0.7, 0.26, 1.5]} color="#f2efe8" line={3} /><Box p={[2.82, -1.02, -0.75]} s={[0.75, 0.26, 1.5]} color="#f2efe8" line={3} />
      {[rect(1.05, -1.62, 1.15, -0.89), rect(1.05, -1.62, 2.45, -1.52), rect(2.35, -1.62, 2.45, -0.89)].map((q, i) => <Flat key={"b" + i} pts={q} color="#b8c2d2" z={z} line={3} />)}
      <mesh position={[1.75, -1.52, -0.75]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 1.5]} /><meshToonMaterial color="#9aa6b8" gradientMap={ramp} /></mesh>
      <mesh position={[1.75, -1.2, -1.5]}><planeGeometry args={[1.2, 0.64]} /><meshToonMaterial color="#8a96aa" gradientMap={ramp} /></mesh>
      <mesh position={[1.75, -1.515, -0.7]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.1, 16]} /><meshBasicMaterial color={W8} /></mesh>
      <Box p={[-0.97, -1.5, -0.75]} s={[1.2, 0.7, 1.45]} color="#2f7a6a" line={3} />
    </> : null}
  </group>);
};
