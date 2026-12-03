// Extra reusable props + helpers (v4). Logged in rules/ACTION-LIBRARY.md.
import { shakeAt } from "./motion";
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { Box, Cyl, Ball, CanvasPlane, INK } from "./toon";
import { V3, lerp, clamp } from "./kit";
import { Glow } from "./props";
import { drawPuppet, Look, Pose } from "./puppet";

const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

/* ---------- camera ---------- */
export type Key = { t: number; pos: V3; look: V3; fov?: number; roll?: number; up?: V3 /* v8: explicit camera up (top-down shots) */ };
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
const smooth = (u: number) => u * u * (3 - 2 * u);
// Catmull-Rom camera path through keys (smooth, no stop-go); first/last segment eased.
export function camAt(t: number, keys: Key[]) {
  const n = keys.length; if (t <= keys[0].t) return keys[0]; if (t >= keys[n - 1].t) return keys[n - 1];
  let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
  let u = (t - keys[i].t) / (keys[i + 1].t - keys[i].t);
  // ease in on the first segment, ease out on the last (velocity-continuous at inner keys)
  if (n === 2) u = smooth(u); else if (i === 0) u = 2 * u * u - u * u * u; else if (i === n - 2) u = u + u * u - u * u * u;
  const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(n - 1, i + 2)];
  const v = (k: "pos" | "look") => [0, 1, 2].map((j) => cr(a[k][j], b[k][j], c[k][j], d[k][j], u)) as V3;
  const up = b.up || c.up ? (() => { const ub = b.up ?? [Math.sin(b.roll ?? 0), Math.cos(b.roll ?? 0), 0], uc = c.up ?? [Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0], m = [0, 1, 2].map((j) => lerp(ub[j], uc[j], smooth(u))), L = Math.hypot(m[0], m[1], m[2]) || 1; return m.map((x) => x / L) as V3; })() : undefined;
  return { t, pos: v("pos"), look: v("look"), fov: lerp(b.fov ?? 62, c.fov ?? 62, smooth(u)), roll: lerp(b.roll ?? 0, c.roll ?? 0, smooth(u)), up };
}
// Camera: path + micro handheld (<=0.004) + optional in-story impact shake [time, amplitude] decaying < 0.5 s
// v10 `shakes`: [time, amp] impacts using motion.cameraShake (damped 38 rad/s, decay 9, 0.28 s) added to the camera position
export const Cam: React.FC<{ t: number; keys: Key[]; impacts?: [number, number][]; quake?: number; fovKick?: number[]; shakes?: [number, number][]; far?: number /* v11: far plane (default 200) */ }> = ({ t, keys, impacts = [], quake = 0, fovKick = [], shakes, far = 200 }) => {
  const { camera } = useThree();
  const k0 = camAt(t, keys), sk = shakes ? shakeAt(t, shakes) : null;
  const k = sk ? { ...k0, pos: [k0.pos[0] + sk.x, k0.pos[1] + sk.y, k0.pos[2]] as V3, look: [k0.look[0] + sk.x * 0.6, k0.look[1] + sk.y * 0.6, k0.look[2]] as V3 } : k0;
  let sh = quake; for (const [ti, a] of impacts) if (t >= ti && t < ti + 0.5) sh += a * Math.exp(-(t - ti) * 9);
  let fk = 0; for (const ti of fovKick) if (t >= ti) fk += Math.exp(-(t - ti) * 5) * clamp((t - ti) / 0.06);
  const h = 0.004;
  camera.position.set(k.pos[0] + Math.sin(t * 1.7) * h + Math.sin(t * 57) * sh, k.pos[1] + Math.sin(t * 2.3 + 1) * h + Math.cos(t * 49) * sh, k.pos[2] + Math.sin(t * 1.3) * h);
  const cam = camera as THREE.PerspectiveCamera; cam.fov = (k.fov ?? 62) - fk * 5; cam.near = 0.1; cam.far = far; cam.updateProjectionMatrix();
  if (k.up) camera.up.set(k.up[0], k.up[1], k.up[2]); else camera.up.set(Math.sin(k.roll ?? 0), Math.cos(k.roll ?? 0), 0);
  camera.lookAt(k.look[0], k.look[1], k.look[2]);
  return null;
};

/* ---------- held props: group that turns (yaw only) with the puppet billboard ---------- */
export const FaceGroup: React.FC<{ p: V3; children: React.ReactNode }> = ({ p, children }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]); });
  return <group ref={ref} position={p}>{children}</group>;
};
// local position of an IK hand target (same units as Pose.armR) for a puppet of height h
export const hand = (h: number, tgt: [number, number], sq = 0, flip = false, dz = 0.06): V3 => [(flip ? -1 : 1) * tgt[0] * h * (1 - sq * 0.55), tgt[1] * h * (1 + sq), dz];

/* ---------- outlined extrusion (any polygon) ---------- */
export const Extrude: React.FC<{ pts: [number, number][]; depth: number; color: string; p?: V3; rot?: V3; s?: number; line?: number }> = ({ pts, depth, color, p = [0, 0, 0], rot = [0, 0, 0], s = 1, line = 4 }) => {
  const { size } = useThree();
  const geo = useMemo(() => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g; }, [JSON.stringify(pts), depth]);
  const seg = useMemo(() => { const e = new LineSegmentsGeometry(); e.setPositions(new THREE.EdgesGeometry(geo, 30).attributes.position.array as Float32Array); return new LineSegments2(e, new LineMaterial({ color: new THREE.Color(INK).getHex(), linewidth: line, resolution: new THREE.Vector2(size.width, size.height) })); }, [geo, size, line]);
  return <group position={p} rotation={rot} scale={s}><mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} /></mesh><primitive object={seg} /></group>;
};
// Big 3D arrow, tip at +y (length L centred on origin)
export const Arrow3D: React.FC<{ p: V3; rot?: V3; L?: number; color?: string; depth?: number }> = ({ p, rot, L = 3.4, color = "#2fd46a", depth = 0.5 }) => {
  const hw = 0.82, sw = 0.36, hb = L / 2 - 1.15;
  return <Extrude p={p} rot={rot} depth={depth} color={color} line={5} pts={[[0, L / 2], [hw, hb], [sw, hb], [sw, -L / 2], [-sw, -L / 2], [-sw, hb], [-hw, hb]]} />;
};

/* ---------- domino (pivots on its leading bottom edge; falls toward local +x) ---------- */
export const Domino: React.FC<{ p: V3; yaw?: number; h: number; w: number; th: number; ang: number; label?: string; pips?: number; face?: string; small?: boolean }> = ({ p, yaw = 0, h, w, th, ang, label, pips = 0, face = "#fbf4e2", small }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <group position={[th / 2, 0, 0]} rotation={[0, 0, -ang]}>
      <Box p={[-th / 2, h / 2, 0]} s={[th, h, w]} color={face} line={small ? 2 : 4} />
      {!small ? <CanvasPlane p={[-th - 0.012, h / 2, 0]} rot={[0, -Math.PI / 2, 0]} s={[w * 0.92, h * 0.95]} px={[240, Math.round(240 * h / w)]} draw={(c, W, H) => {
        c.fillStyle = face; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(W * 0.12, H / 2); c.lineTo(W * 0.88, H / 2); c.stroke();
        c.fillStyle = "#1a2350"; c.font = `900 ${W * 0.36}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; if (label) c.fillText(label, W / 2, H * 0.25);
        c.fillStyle = "#e5233a"; const r = W * 0.07; const cols = pips > 3 ? 2 : 1, rows = Math.ceil(pips / cols);
        for (let i = 0; i < pips; i++) { const cx = cols === 1 ? W / 2 : W * (i % 2 ? 0.68 : 0.32), cy = H * 0.58 + (Math.floor(i / cols) + 0.5) * (H * 0.36 / rows); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }
      }} /> : <Box p={[-th - 0.01, h / 2, 0]} s={[0.02, 0.05, w * 0.7]} color={INK} line={1} />}
    </group>
  </group>
);

/* ---------- globe with procedural continents ---------- */
export const Globe: React.FC<{ p: V3; r: number; rotY?: number; tilt?: number }> = ({ p, r, rotY = 0, tilt = 0.25 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!;
    const grd = g.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, "#2f7de0"); grd.addColorStop(0.5, "#1f62d0"); grd.addColorStop(1, "#2f7de0"); g.fillStyle = grd; g.fillRect(0, 0, 1024, 512);
    const blobs: [number, number, number, number][] = [[180, 160, 120, 90], [240, 300, 70, 120], [520, 150, 110, 70], [560, 290, 80, 120], [760, 170, 170, 90], [850, 360, 70, 50], [430, 60, 60, 25], [980, 140, 60, 50], [60, 120, 50, 60]];
    for (const [x, y, rx, ry] of blobs) { g.fillStyle = "#3fbf5a"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2, w = 1 + 0.22 * Math.sin(a * 3 + x) + 0.12 * Math.sin(a * 7 + y); const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#7ad66a"; g.beginPath(); g.ellipse(x - rx * 0.2, y - ry * 0.2, rx * 0.35, ry * 0.3, 0.3, 0, 7); g.fill(); }
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 3; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * 512 / 6); g.lineTo(1024, k * 512 / 6); g.stroke(); } for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(k * 1024 / 12, 0); g.lineTo(k * 1024 / 12, 512); g.stroke(); }
    g.fillStyle = "#f2f6ff"; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 490, 1024, 22);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);
  return (<group position={p} rotation={[tilt * 0.3, 0, tilt]}>
    <mesh rotation={[0, rotY, 0]}><sphereGeometry args={[r, 64, 40]} /><meshToonMaterial map={tex} gradientMap={ramp} /></mesh>
    <mesh><sphereGeometry args={[r + 0.12, 48, 32]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
  </group>);
};

/* ---------- crown ---------- */
export const Crown: React.FC<{ p: V3; s?: number; rot?: V3 }> = ({ p, s = 1, rot }) => (
  <group position={p} scale={s} rotation={rot}>
    <Cyl p={[0, 0.16, 0]} rt={0.46} rb={0.42} h={0.32} color="#ffc928" line={3} />
    {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <React.Fragment key={i}><Cyl p={[Math.sin(a) * 0.38, 0.5, Math.cos(a) * 0.38]} rt={0.0} rb={0.14} h={0.4} color="#ffc928" line={2} /><Ball p={[Math.sin(a) * 0.4, 0.74, Math.cos(a) * 0.4]} r={0.07} color="#fff3a0" ink={0.03} /></React.Fragment>; })}
    <Ball p={[0, 0.17, 0.45]} r={0.1} color="#e5233a" ink={0.03} /><Ball p={[0.33, 0.17, 0.32]} r={0.08} color="#2f8cff" ink={0.03} /><Ball p={[-0.33, 0.17, 0.32]} r={0.08} color="#2fd46a" ink={0.03} />
  </group>
);

/* ---------- throne (seat top at y = 1.6 above base) ---------- */
export const Throne: React.FC<{ p: V3; rot?: V3; red?: string; gold?: string }> = ({ p, rot, red = "#a0202e", gold = "#ffc23a" }) => (
  <group position={p} rotation={rot}>
    <Box p={[0, 0.2, 0]} s={[3.0, 0.4, 2.6]} color={gold} /><Box p={[0, 1.0, 0.1]} s={[2.4, 1.2, 2.0]} color={red} />
    <Box p={[0, 3.0, -0.8]} s={[2.6, 3.6, 0.45]} color={red} /><Box p={[0, 4.95, -0.8]} s={[3.0, 0.4, 0.6]} color={gold} />
    <Ball p={[-1.35, 5.3, -0.8]} r={0.24} color={gold} /><Ball p={[1.35, 5.3, -0.8]} r={0.24} color={gold} /><Ball p={[0, 5.45, -0.8]} r={0.32} color="#2fd46a" />
    <Box p={[-1.45, 1.9, 0.1]} s={[0.4, 1.0, 2.0]} color={gold} /><Box p={[1.45, 1.9, 0.1]} s={[0.4, 1.0, 2.0]} color={gold} />
    <CanvasPlane p={[0, 3.2, -0.56]} s={[1.6, 1.0]} px={[320, 200]} draw={(c, W, H) => { c.fillStyle = red; c.fillRect(0, 0, W, H); c.fillStyle = gold; c.font = "900 120px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("AI", W / 2, H / 2 + 6); }} />
  </group>
);

/* ---------- light cone (additive), curtain, lectern ---------- */
export const SpotCone: React.FC<{ p: V3; h: number; r: number; color?: string; o?: number; rot?: V3 }> = ({ p, h, r, color = "#fff2c0", o = 0.16, rot }) => (
  <group position={p} rotation={rot}><mesh position={[0, -h / 2, 0]}><coneGeometry args={[r, h, 32, 1, true]} /><meshBasicMaterial color={color} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh></group>
);
export const Curtain: React.FC<{ p: V3; s: [number, number]; color?: string; rot?: V3; folds?: number }> = ({ p, s, color = "#b3122e", rot, folds = 7 }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 60), Math.round(s[1] * 60)]} draw={(c, W, H) => {
    c.fillStyle = color; c.fillRect(0, 0, W, H); const fw = W / folds;
    for (let i = 0; i < folds; i++) { const g = c.createLinearGradient(i * fw, 0, (i + 1) * fw, 0); g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(0.45, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(0,0,0,.30)"); c.fillStyle = g; c.fillRect(i * fw, 0, fw, H); }
    c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); c.fillStyle = "#ffc23a"; c.fillRect(0, H - 14, W, 10);
  }} />
);
export const Lectern: React.FC<{ p: V3; h?: number; color?: string; label?: string }> = ({ p, h = 1.6, color = "#2a1846", label = "AI" }) => (
  <group position={p}>
    <Box p={[0, h / 2, 0]} s={[1.3, h, 0.8]} color={color} /><Box p={[0, h + 0.06, 0.05]} s={[1.5, 0.12, 1.0]} color="#ffc23a" rot={[0.18, 0, 0]} />
    <Box p={[0, 0.05, 0]} s={[1.6, 0.1, 1.0]} color="#1a0f2e" line={2} />
    <Cyl p={[-0.5, h + 0.14, 0.25]} rt={0.03} h={0.25} color="#9aa0b8" line={2} rot={[0.4, 0, 0]} /><Ball p={[-0.5, h + 0.28, 0.3]} r={0.08} color="#2b3350" ink={0.03} />
    <CanvasPlane p={[0, h * 0.58, 0.41]} s={[0.95, 0.6]} px={[240, 150]} draw={(c, W, H) => { c.fillStyle = "#2fd46a"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = "#08121a"; c.font = "900 92px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 4); }} />
  </group>
);

/* ---------- city / street ---------- */
export const Building: React.FC<{ p: V3; s: V3; color: string; face?: "+x" | "-x" | "+z"; seed?: number; lit?: number; trim?: string }> = ({ p, s, color, face = "+z", seed = 1, lit = 0.35, trim = "#2b2244" }) => {
  const [w, h, d] = s; const fw = face === "+z" ? w : d;
  const fp: V3 = face === "+z" ? [0, h / 2, d / 2 + 0.02] : face === "+x" ? [w / 2 + 0.02, h / 2, 0] : [-w / 2 - 0.02, h / 2, 0];
  const fr: V3 = face === "+z" ? [0, 0, 0] : face === "+x" ? [0, Math.PI / 2, 0] : [0, -Math.PI / 2, 0];
  return (<group position={p}>
    <Box p={[0, h / 2, 0]} s={s} color={color} /><Box p={[0, h + 0.2, 0]} s={[w + 0.3, 0.4, d + 0.3]} color={trim} line={3} />
    <CanvasPlane p={fp} rot={fr} s={[fw * 0.96, h * 0.96]} px={[Math.round(fw * 26), Math.round(h * 26)]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); const cw = 20, chh = 28; let n = seed * 17;
      for (let y = 24; y < H - 40; y += chh + 14) for (let x = 14; x < W - cw - 6; x += cw + 12) { n = (n * 9301 + 49297) % 233280; const on = n / 233280 < lit; c.fillStyle = on ? "#ffd770" : "rgba(30,24,60,.75)"; c.fillRect(x, y, cw, chh); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, y, cw, chh); }
    }} />
  </group>);
};
export const StreetLamp: React.FC<{ p: V3; h?: number; on?: number; flip?: boolean }> = ({ p, h = 5.2, on = 1, flip }) => (
  <group position={p} rotation={[0, flip ? Math.PI : 0, 0]}>
    <Cyl p={[0, h / 2, 0]} rt={0.09} rb={0.14} h={h} color="#2b3350" line={2} /><Box p={[0.45, h, 0]} s={[1.0, 0.1, 0.1]} color="#2b3350" line={2} />
    <Cyl p={[0.9, h - 0.15, 0]} rt={0.12} rb={0.32} h={0.3} color="#ffe9a8" line={2} />{on > 0 ? <Glow p={[0.9, h - 0.35, 0]} r={1.1} color="rgba(255,220,140,1)" o={0.55 * on} /> : null}
  </group>
);
export const StreetSign: React.FC<{ p: V3; a: string; b?: string; h?: number }> = ({ p, a, b, h = 4.2 }) => (
  <group position={p}>
    <Cyl p={[0, h / 2, 0]} rt={0.07} h={h} color="#2b3350" line={2} />
    <CanvasPlane p={[0, h - 0.1, 0.06]} s={[2.4, 0.5]} px={[480, 100]} frame="#f2f2f2" draw={(c, W, H) => { c.fillStyle = "#11804a"; c.fillRect(0, 0, W, H); c.strokeStyle = "#fff"; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16); c.fillStyle = "#fff"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(a, W / 2, H / 2 + 3); }} />
    {b ? <CanvasPlane p={[0.06, h - 0.7, 0]} rot={[0, Math.PI / 2, 0]} s={[2.0, 0.45]} px={[400, 90]} frame="#f2f2f2" draw={(c, W, H) => { c.fillStyle = "#11804a"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = "900 56px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(b, W / 2, H / 2 + 3); }} /> : null}
  </group>
);
export const Taxi: React.FC<{ p: V3; rotY?: number; color?: string }> = ({ p, rotY = 0, color = "#ffc928" }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.75, 0]} s={[4.2, 0.9, 1.9]} color={color} /><Box p={[-0.2, 1.55, 0]} s={[2.4, 0.75, 1.7]} color={color} />
    <Box p={[-0.2, 1.55, 0.86]} s={[2.1, 0.5, 0.02]} color="#9fd4ff" line={2} /><Box p={[-0.2, 1.55, -0.86]} s={[2.1, 0.5, 0.02]} color="#9fd4ff" line={2} />
    <Box p={[-0.2, 2.05, 0]} s={[0.7, 0.25, 0.4]} color="#fff" line={2} /><Box p={[0, 0.85, 0.96]} s={[4.0, 0.12, 0.02]} color="#111" line={1} />
    {[-1.3, 1.3].map((x) => [-0.9, 0.9].map((z) => <Cyl key={x + "," + z} p={[x, 0.42, z]} rt={0.42} h={0.3} color="#1b1b2a" rot={[Math.PI / 2, 0, 0]} />))}
    <Box p={[2.12, 0.85, 0.6]} s={[0.06, 0.2, 0.35]} color="#fff6c0" line={2} /><Box p={[2.12, 0.85, -0.6]} s={[0.06, 0.2, 0.35]} color="#fff6c0" line={2} />
  </group>
);
export const Hydrant: React.FC<{ p: V3 }> = ({ p }) => (<group position={p}><Cyl p={[0, 0.45, 0]} rt={0.22} h={0.9} color="#e5233a" /><Ball p={[0, 0.92, 0]} r={0.22} color="#e5233a" /><Cyl p={[0, 0.55, 0]} rt={0.09} h={0.7} color="#c01a2e" rot={[0, 0, Math.PI / 2]} /></group>);
export const Bench: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (<group position={p} rotation={[0, rotY, 0]}><Box p={[0, 0.75, 0]} s={[2.4, 0.14, 0.7]} color="#8a5a32" /><Box p={[0, 1.25, -0.32]} s={[2.4, 0.6, 0.1]} color="#8a5a32" /><Box p={[-1.0, 0.36, 0]} s={[0.12, 0.72, 0.6]} color="#2b3350" line={2} /><Box p={[1.0, 0.36, 0]} s={[0.12, 0.72, 0.6]} color="#2b3350" line={2} /></group>);
export const Bin: React.FC<{ p: V3; color?: string }> = ({ p, color = "#2f8c5a" }) => (<group position={p}><Cyl p={[0, 0.55, 0]} rt={0.38} rb={0.32} h={1.1} color={color} /><Cyl p={[0, 1.12, 0]} rt={0.42} h={0.08} color="#2b3350" line={2} /></group>);
export const Barrier: React.FC<{ p: V3; w?: number; rotY?: number }> = ({ p, w = 2.6, rotY = 0 }) => (<group position={p} rotation={[0, rotY, 0]}><Box p={[0, 1.0, 0]} s={[w, 0.25, 0.08]} color="#ffd23a" line={2} /><Box p={[0, 0.55, 0]} s={[w, 0.08, 0.06]} color="#2b3350" line={2} />{[-w / 2 + 0.1, w / 2 - 0.1].map((x) => <Box key={x} p={[x, 0.55, 0]} s={[0.1, 1.1, 0.5]} color="#2b3350" line={2} />)}</group>);
export const PressCam: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (<group position={p} scale={s}><Box p={[0, 0, 0]} s={[0.42, 0.32, 0.3]} color="#1b1b2a" line={2} /><Cyl p={[0, 0, 0.26]} rt={0.12} h={0.3} color="#2b3350" line={2} rot={[Math.PI / 2, 0, 0]} /><Box p={[-0.08, 0.22, 0]} s={[0.16, 0.12, 0.14]} color="#d8d8e0" line={1} /></group>);
export const ChipStack: React.FC<{ p: V3; n: number; color: string; r?: number }> = ({ p, n, color, r = 0.55 }) => (<group position={p}>{Array.from({ length: n }, (_, i) => <Cyl key={i} p={[Math.sin(i * 2.1) * 0.03, 0.09 + i * 0.18, Math.cos(i * 1.7) * 0.03]} rt={r} h={0.17} color={i % 2 ? color : "#f7f2e6"} line={2} />)}</group>);
export const Card: React.FC<{ p: V3; rotY?: number; label?: string; red?: boolean; s?: number }> = ({ p, rotY = 0, label = "A", red, s = 1 }) => (
  <CanvasPlane p={[p[0], p[1] + 0.03, p[2]]} rot={[-Math.PI / 2, 0, rotY]} s={[1.6 * s, 2.3 * s]} px={[160, 230]} frame={INK} draw={(c, W, H) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, W, H); c.fillStyle = red ? "#e5233a" : "#111"; c.font = "900 54px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, 34, 40); c.font = "900 110px Inter, Arial"; c.fillText(red ? "♥" : "♠", W / 2, H / 2 + 10); }} />
);
export const Dice: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}><Box p={[0, 0, 0]} s={[1, 1, 1]} color="#f7f2e6" />
    {[[0, 0.51, 0], [0.25, 0.51, 0.25], [-0.25, 0.51, -0.25], [0.25, 0.51, -0.25], [-0.25, 0.51, 0.25]].map((q, i) => <Ball key={i} p={q as V3} r={0.09} color="#e5233a" ink={0.0} />)}
    {[[0, 0, 0.51], [0.25, 0.25, 0.51], [-0.25, -0.25, 0.51]].map((q, i) => <Ball key={"f" + i} p={q as V3} r={0.09} color="#111" ink={0.0} />)}
  </group>
);
export const HangLamp: React.FC<{ p: V3; color?: string; o?: number }> = ({ p, color = "#1d7a4a", o = 1 }) => (
  <group position={p}><Cyl p={[0, 3, 0]} rt={0.03} h={6} color="#2b3350" line={1} /><Cyl p={[0, 0, 0]} rt={0.35} rb={1.2} h={0.7} color={color} /><Glow p={[0, -0.6, 0]} r={1.8} color="rgba(255,236,170,1)" o={0.55 * o} /></group>
);
export const Mug: React.FC<{ p: V3; rot?: V3; s?: number; color?: string }> = ({ p, rot, s = 1, color = "#ffffff" }) => (
  <group position={p} rotation={rot} scale={s}><Cyl p={[0, 0, 0]} rt={0.17} rb={0.15} h={0.36} color={color} line={2} /><Cyl p={[0, 0.17, 0]} rt={0.14} h={0.02} color="#5a3214" line={1} /><Box p={[0.21, 0.0, 0]} s={[0.09, 0.2, 0.05]} color={color} line={2} /></group>
);
export const Stars: React.FC<{ p: V3; s: [number, number]; t: number; top?: string; bottom?: string; n?: number }> = ({ p, s, t, top = "#0a0624", bottom = "#3a1a6e", n = 140 }) => (
  <CanvasPlane p={p} s={s} px={[Math.round(s[0] * 14), Math.round(s[1] * 14)]} draw={(c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { const x = ((i * 7919) % 1000) / 1000 * W, y = ((i * 104729) % 1000) / 1000 * H * 0.85, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); c.fillStyle = `rgba(255,255,240,${0.35 + 0.65 * tw})`; c.beginPath(); c.arc(x, y, 1.2 + (i % 3) * 0.9, 0, 7); c.fill(); }
  }} />
);

/* =====================================================================================================
   v8 STORYTELLING DEVICES (in-world, never screen overlays): FlipCounter, Newspaper (front page), MonitorHUD,
   ImpactCrack, Shockwave; explainers: CutawayBlock (3D cross-section), Explode (exploded view), Callout (anchored tag);
   foreground framing: GlassPane, FgBars; camera: Key.up + topDown() for flat-lays. Logged in rules/ACTION-LIBRARY.md.
   ===================================================================================================== */
const W8 = "#1e1714"; // warm v8 ink for the new props' painted art
const xCache = new Map<string, THREE.CanvasTexture>();
// static texture drawn once (local cache so extra.tsx stays free of an extra2 import cycle)
export function xTex(key: string, px: [number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) {
  const k = key + "|" + px.join("x"); const hit = xCache.get(k); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; draw(cv.getContext("2d")!, px[0], px[1]);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; xCache.set(k, t); return t;
}
const TexPlane: React.FC<{ tex: THREE.Texture; s: [number, number]; p?: V3; rot?: V3; o?: number; color?: string; side?: THREE.Side; additive?: boolean }> = ({ tex, s, p = [0, 0, 0], rot = [0, 0, 0], o = 1, color = "#ffffff", side = THREE.DoubleSide, additive }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial map={tex} color={color} transparent opacity={o} alphaTest={additive ? 0 : 0.02} side={side} depthWrite={!additive} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} /></mesh>
);
const FacingPlane: React.FC<{ tex: THREE.Texture; s: [number, number]; p: V3; o?: number; spin?: number }> = ({ tex, s, p, o = 1, spin = 0 }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.003) return null;
  return <group ref={ref} position={p}><mesh rotation={[0, 0, spin]}><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent opacity={Math.min(1, o)} alphaTest={0.02} depthWrite={false} /></mesh></group>;
};
const fitText = (c: CanvasRenderingContext2D, text: string, maxW: number, maxH: number, weight = 900, family = "Inter, Arial", start = 200) => {
  // largest font size so the word-wrapped text fits maxW x maxH; returns [size, lines]
  for (let size = start; size > 10; size -= 4) { c.font = `${weight} ${size}px ${family}`; const words = text.split(/\s+/), lines: string[] = []; let cur = "";
    for (const wd of words) { const tryL = cur ? cur + " " + wd : wd; if (c.measureText(tryL).width <= maxW || !cur) cur = tryL; else { lines.push(cur); cur = wd; } } if (cur) lines.push(cur);
    if (lines.length * size * 1.02 <= maxH && lines.every((l) => c.measureText(l).width <= maxW)) return [size, lines] as const; }
  return [12, [text]] as const;
};

/* ---------- FlipCounter: split-flap "DAYS SINCE LAST X" board; digits flip from -> to at t0 (cascade), or step through every value ---------- */
const flipHalf = (ch: string, half: "top" | "bot", card: string, ink: string) => xTex(`flip|${ch}|${half}|${card}|${ink}`, [128, 92], (c, W, H) => {
  const full = 184; c.save(); c.translate(0, half === "top" ? 0 : -full / 2);
  c.fillStyle = card; c.beginPath(); c.roundRect(3, 3, W - 6, full - 6, 16); c.fill(); c.strokeStyle = W8; c.lineWidth = 6; c.stroke();
  const g = c.createLinearGradient(0, 0, 0, full); g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(0.5, "rgba(0,0,0,.18)"); g.addColorStop(1, "rgba(255,255,255,.06)"); c.fillStyle = g; c.fillRect(3, 3, W - 6, full - 6);
  c.fillStyle = ink; c.font = "900 150px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(ch, W / 2, full / 2 + 8); c.restore();
  c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(0, half === "top" ? H - 3 : 0, W, 3);
});
export const FlipCounter: React.FC<{ p: V3; rot?: V3; s?: number; t: number; t0: number; from: number | string; to: number | string; digits?: number; label?: string; sub?: string; dur?: number; step?: boolean; board?: string; band?: string; card?: string; num?: string; head?: string }> = ({ p, rot, s = 1, t, t0, from, to, digits = 2, label = "DAYS SINCE\nLAST ACCIDENT", sub = "DAYS", dur = 0.32, step = false, board = "#f6f1e4", band = "#1f7a4a", card = "#22201f", num = "#fffaf0", head = "SAFETY FIRST" }) => {
  const fmt = (v: number | string) => String(v).padStart(digits, typeof v === "number" ? "0" : " ").slice(-digits);
  // value sequence + the time each flip starts
  const seq: string[] = [fmt(from)]; if (step && typeof from === "number" && typeof to === "number") { const d = to > from ? 1 : -1; for (let v = from + d; d > 0 ? v <= to : v >= to; v += d) seq.push(fmt(v)); } else seq.push(fmt(to));
  const k = Math.min(seq.length - 1, Math.max(0, Math.floor((t - t0) / (dur * 1.15)) + 1)), prev = seq[Math.max(0, k - 1)], cur = seq[k];
  const tk = t0 + (k - 1) * dur * 1.15;
  const cw = 0.62, ch = 0.9, gap = 0.09, rowW = digits * cw + (digits - 1) * gap, BW = Math.max(3.1, rowW + 0.7), BH = 2.45;
  const labelTex = xTex(`flipLabel|${label}|${sub}|${head}|${board}|${band}`, [Math.round(BW * 160), Math.round(BH * 160)], (c, W, H) => {
    c.fillStyle = board; c.fillRect(0, 0, W, H); c.fillStyle = band; c.fillRect(0, 0, W, H * 0.17); c.fillStyle = "#fff"; c.font = `900 ${Math.round(H * 0.1)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(head, W / 2, H * 0.09);
    c.fillStyle = W8; const ls = label.split("\n"); ls.forEach((l, i) => { const [sz] = fitText(c, l, W * 0.9, H * 0.1, 900, "Inter, Arial", 80); c.font = `900 ${sz}px Inter, Arial`; c.fillText(l, W / 2, H * (0.25 + i * 0.105)); });
    c.font = `900 ${Math.round(H * 0.075)}px Inter, Arial`; c.fillStyle = band; c.fillText(sub, W / 2, H * 0.92);
    c.strokeStyle = W8; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = "#b9bfcc"; for (const [x, y] of [[0.05, 0.25], [0.95, 0.25], [0.05, 0.93], [0.95, 0.93]]) { c.beginPath(); c.arc(W * x, H * y, 9, 0, 7); c.fill(); c.stroke(); }
  });
  const rowY = -BH / 2 + BH * 0.39;
  return (<group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, -0.08]} s={[BW + 0.16, BH + 0.16, 0.12]} color="#2b2a30" line={3} />
    <TexPlane tex={labelTex} s={[BW, BH]} p={[0, 0, 0]} side={THREE.FrontSide} />
    <Box p={[0, rowY, 0.02]} s={[rowW + 0.22, ch + 0.2, 0.06]} color="#3a3536" line={2} />
    {Array.from({ length: digits }, (_, i) => {
      const x = -rowW / 2 + cw / 2 + i * (cw + gap), a = prev[i], b = cur[i], ti = tk + i * 0.06, u = a === b ? 1 : clamp((t - ti) / dur);
      const hz = 0.07, top = u < 1 ? b : b, bot = u < 0.5 ? a : b;
      return (<group key={i} position={[x, rowY, hz]}>
        <TexPlane tex={flipHalf(top, "top", card, num)} s={[cw, ch / 2]} p={[0, ch / 4, 0]} side={THREE.FrontSide} />
        <TexPlane tex={flipHalf(u < 1 ? a : b, "bot", card, num)} s={[cw, ch / 2]} p={[0, -ch / 4, 0]} side={THREE.FrontSide} />
        {u > 0 && u < 0.5 ? <group rotation={[u * 2 * (Math.PI / 2), 0, 0]}><TexPlane tex={flipHalf(a, "top", card, num)} s={[cw, ch / 2]} p={[0, ch / 4, 0.004]} color={`hsl(0,0%,${100 - u * 80}%)`} /></group> : null}
        {u >= 0.5 && u < 1 ? <group rotation={[-(1 - (u - 0.5) * 2) * (Math.PI / 2), 0, 0]}><TexPlane tex={flipHalf(b, "bot", card, num)} s={[cw, ch / 2]} p={[0, -ch / 4, 0.004]} color={`hsl(0,0%,${60 + (u - 0.5) * 80}%)`} /></group> : null}
        {void bot}
        <Box p={[0, 0, 0.012]} s={[cw + 0.04, 0.018, 0.02]} color="#0d0c0c" line={0} />
      </group>);
    })}
  </group>);
};

/* ---------- Newspaper: front page with masthead, fitted headline, illustration + columns (static texture); `curl` bends the sheet ---------- */
export type NewsArt = "chartDown" | "chartUp" | "crowd" | "building" | "portrait" | "money" | ((c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void);
const drawNewsArt = (c: CanvasRenderingContext2D, art: NewsArt, x: number, y: number, w: number, h: number) => {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = "#e8e1cf"; c.fillRect(x, y, w, h); c.strokeStyle = W8; c.fillStyle = W8; c.lineCap = "round"; c.lineJoin = "round";
  if (typeof art === "function") art(c, x, y, w, h);
  else if (art === "chartDown" || art === "chartUp") { const up = art === "chartUp"; c.strokeStyle = "rgba(30,23,20,.2)"; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x, y + h * i / 5); c.lineTo(x + w, y + h * i / 5); c.stroke(); }
    const pts = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.9].map((u, i) => [x + u * w, y + h * (up ? 0.85 - i * 0.09 + (i % 2) * 0.08 : 0.2 + i * 0.085 - (i % 2) * 0.07)]);
    c.strokeStyle = up ? "#178a4a" : "#c8102e"; c.lineWidth = h * 0.05; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    const [lx, ly] = pts[pts.length - 1], [qx, qy] = pts[pts.length - 2], an = Math.atan2(ly - qy, lx - qx); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(lx + Math.cos(an) * h * 0.12, ly + Math.sin(an) * h * 0.12); c.lineTo(lx + Math.cos(an + 2.3) * h * 0.1, ly + Math.sin(an + 2.3) * h * 0.1); c.lineTo(lx + Math.cos(an - 2.3) * h * 0.1, ly + Math.sin(an - 2.3) * h * 0.1); c.closePath(); c.fill(); }
  else if (art === "crowd") { for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const cx = x + w * (0.08 + i * 0.14 + r * 0.07), cy = y + h * (0.45 + r * 0.25); c.fillStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.ellipse(cx, cy, w * 0.05, w * 0.045, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = W8; c.beginPath(); c.arc(cx - w * 0.015, cy, 3, 0, 7); c.arc(cx + w * 0.015, cy, 3, 0, 7); c.fill(); c.fillStyle = ["#3f7bff", "#e5483f", "#2f9e6a", "#ffc23a"][(i + r) % 4]; c.fillRect(cx - w * 0.035, cy + w * 0.045, w * 0.07, h); c.strokeRect(cx - w * 0.035, cy + w * 0.045, w * 0.07, h); } }
  else if (art === "building") { for (let i = 0; i < 6; i++) { const bw = w / 6, bh = h * (0.35 + ((i * 37) % 50) / 90); c.fillStyle = i % 2 ? "#9aa0b0" : "#c9ced8"; c.fillRect(x + i * bw, y + h - bh, bw - 4, bh); c.lineWidth = 3; c.strokeRect(x + i * bw, y + h - bh, bw - 4, bh); c.fillStyle = W8; for (let yy = y + h - bh + 10; yy < y + h - 10; yy += 18) for (let xx = x + i * bw + 8; xx < x + (i + 1) * bw - 14; xx += 14) c.fillRect(xx, yy, 6, 8); } }
  else if (art === "portrait") { const cx = x + w / 2; c.fillStyle = "#3a4a7a"; c.lineWidth = 5; c.beginPath(); c.roundRect(cx - w * 0.22, y + h * 0.62, w * 0.44, h * 0.6, 30); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(cx, y + h * 0.42, w * 0.2, h * 0.24, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = W8; c.beginPath(); c.ellipse(cx - w * 0.07, y + h * 0.43, 6, 9, 0, 0, 7); c.ellipse(cx + w * 0.07, y + h * 0.43, 6, 9, 0, 0, 7); c.fill(); c.lineWidth = 6; c.beginPath(); c.moveTo(cx - w * 0.06, y + h * 0.53); c.lineTo(cx + w * 0.06, y + h * 0.53); c.stroke(); }
  else if (art === "money") { for (let i = 0; i < 9; i++) { const bx = x + w * (0.1 + ((i * 37) % 80) / 100), by = y + h * (0.15 + ((i * 53) % 70) / 100); c.save(); c.translate(bx, by); c.rotate((i % 5 - 2) * 0.25); c.fillStyle = "#7fc48a"; c.lineWidth = 3; c.fillRect(-w * 0.12, -h * 0.07, w * 0.24, h * 0.14); c.strokeRect(-w * 0.12, -h * 0.07, w * 0.24, h * 0.14); c.fillStyle = W8; c.font = `900 ${Math.round(h * 0.1)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 0, 2); c.restore(); } }
  c.restore(); c.strokeStyle = W8; c.lineWidth = 4; c.strokeRect(x, y, w, h);
};
export const Newspaper: React.FC<{ p: V3; rot?: V3; s?: number; headline: string; masthead?: string; date?: string; sub?: string; art?: NewsArt; curl?: number; paper?: string; o?: number }> = ({ p, rot, s = 1, headline, masthead = "THE DAILY BYTE", date = "MONDAY · FINAL EDITION · $2", sub = "", art = "chartDown", curl = 0, paper = "#f6f1e4", o = 1 }) => {
  const W = 1.5, H = 2.0;
  const tex = xTex(`news8|${masthead}|${headline}|${date}|${sub}|${typeof art === "string" ? art : art.toString().length}|${paper}`, [600, 800], (c, w, h) => {
    c.fillStyle = paper; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(120,90,40,.06)"; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % w, (i * 151) % h, 30, 2);
    c.fillStyle = W8; c.textAlign = "center"; c.textBaseline = "middle"; const [ms] = fitText(c, masthead, w * 0.9, 80, 900, "Georgia, 'Times New Roman', serif", 90); c.font = `900 ${ms}px Georgia, 'Times New Roman', serif`; c.fillText(masthead, w / 2, 58);
    c.fillRect(24, 104, w - 48, 6); c.fillRect(24, 140, w - 48, 2); c.font = "700 20px Inter, Arial"; c.fillText(date, w / 2, 124);
    const [hs, lines] = fitText(c, headline.toUpperCase(), w - 56, 190, 900, "Inter, Arial", 150); c.font = `900 ${hs}px Inter, Arial`; lines.forEach((l, i) => c.fillText(l, w / 2, 150 + hs * 0.55 + i * hs * 1.0 + (190 - lines.length * hs) / 2));
    const ay = 352, ah = 250; drawNewsArt(c, art, 28, ay, w - 56, ah);
    if (sub) { c.fillStyle = W8; const [ss, sl] = fitText(c, sub, w - 56, 56, 800, "Inter, Arial", 34); c.font = `800 ${ss}px Inter, Arial`; sl.forEach((l, i) => c.fillText(l, w / 2, ay + ah + 26 + i * ss)); }
    c.fillStyle = "rgba(30,23,20,.42)"; const cy0 = sub ? 680 : 640; for (let col = 0; col < 3; col++) for (let yy = cy0; yy < h - 24; yy += 15) c.fillRect(28 + col * ((w - 56) / 3), yy, (w - 56) / 3 - 16 - ((yy * 7 + col * 13) % 5 === 0 ? 50 : 0), 7);
    c.strokeStyle = W8; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
  });
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(W, H, 12, 1); const pos = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (W / 2); pos.setZ(i, curl * x * x); } g.computeVertexNormals(); return g; }, [curl]);
  return <group position={p} rotation={rot} scale={s}><mesh geometry={geo}><meshBasicMaterial map={tex} side={THREE.DoubleSide} transparent={o < 1} opacity={o} /></mesh></group>;
};
// classic spinning-newspaper reveal: [rotZ, scale] for t in [t0, t0 + dur]
export const spinNews = (t: number, t0: number, dur = 0.8, turns = 2): [number, number] => { const k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3); return [(1 - e) * turns * Math.PI * 2, 0.05 + 0.95 * e]; };

/* ---------- MonitorHUD: in-world screen with a live feed + HUD (rec = dashcam, cctv = CAM 24, xray = scanner) ---------- */
const pupCanvas = new Map<string, HTMLCanvasElement>();
// draw a puppet into a 2D feed canvas (x = centre, yFeet = feet line, h = drawn height in px)
export const feedPuppet = (c: CanvasRenderingContext2D, look: Look, pose: Pose, x: number, yFeet: number, h: number) => {
  const H = 480, W = 320, key = "p" + W; let cv = pupCanvas.get(key); if (!cv) { cv = document.createElement("canvas"); cv.width = W; cv.height = H; pupCanvas.set(key, cv); }
  drawPuppet(cv.getContext("2d")!, W, H, look, pose); const k = h / (H * 0.898); c.drawImage(cv, x - (W / 2) * k, yFeet - H * 0.983 * k, W * k, H * k);
};
export const MonitorHUD: React.FC<{ p: V3; rot?: V3; s?: [number, number]; t: number; kind: "rec" | "cctv" | "xray"; label?: string; time?: string; feed?: (c: CanvasRenderingContext2D, W: number, H: number, t: number) => void; frame?: "tv" | "monitor" | "none"; stand?: boolean; px?: number; glow?: number; alert?: string }> = ({ p, rot, s = [2.4, 1.35], t, kind, label, time, feed, frame = "monitor", stand = true, px = 200, glow = 0.35, alert = "⚠ ITEM DETECTED" }) => {
  const Wp = Math.round(s[0] * px), Hp = Math.round(s[1] * px);
  const sec = Math.floor(t), clock = time ?? `2026-11-22  ${String(8 + Math.floor(sec / 3600) % 24).padStart(2, "0")}:${String(14 + Math.floor(sec / 60) % 46).padStart(2, "0")}:${String(7 + sec % 53).padStart(2, "0")}`;
  const draw = (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.save(); const u = Math.min(W, H) / 100;
    if (feed) feed(c, W, H, t);
    else if (kind === "rec") { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#7fb4ff"); g.addColorStop(0.45, "#d8ecff"); g.addColorStop(0.46, "#5d6a74"); g.addColorStop(1, "#3a434a"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "#2f3438"; c.beginPath(); c.moveTo(W * 0.42, H * 0.46); c.lineTo(W * 0.58, H * 0.46); c.lineTo(W * 1.2, H); c.lineTo(-W * 0.2, H); c.closePath(); c.fill();
      c.fillStyle = "#fff6c0"; for (let i = 0; i < 7; i++) { const z = ((i + t * 1.6) % 7) / 7, yy = H * 0.46 + Math.pow(z, 2.2) * H * 0.56, ww = 2 + z * 14 * u / 4, hh = 2 + z * 30 * u / 4; c.fillRect(W / 2 - ww / 2, yy, ww, hh); }
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const z = ((i + t * 1.6) % 4) / 4, xx = W / 2 + sd * (W * 0.1 + Math.pow(z, 2.2) * W * 0.7), yy = H * 0.46 + Math.pow(z, 2.2) * H * 0.5; c.fillStyle = "#2a2f38"; c.fillRect(xx - 2 - z * 4, yy - z * H * 0.4, 4 + z * 8, z * H * 0.4); }
      c.fillStyle = "#3a6a3a"; c.fillRect(0, H * 0.41, W, H * 0.05); }
    else if (kind === "cctv") { c.fillStyle = "#5a6260"; c.fillRect(0, 0, W, H); c.fillStyle = "#77807c"; c.beginPath(); c.moveTo(W * 0.3, H * 0.15); c.lineTo(W * 0.7, H * 0.15); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
      c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2; for (let i = 1; i < 8; i++) { const yy = H * 0.15 + Math.pow(i / 8, 1.6) * H * 0.85; c.beginPath(); c.moveTo(W * 0.3 - (yy - H * 0.15) * 0.36, yy); c.lineTo(W * 0.7 + (yy - H * 0.15) * 0.36, yy); c.stroke(); }
      for (const [x0, w0] of [[0.08, 0.1], [0.82, 0.1]]) { c.fillStyle = "#4a524f"; c.fillRect(W * x0, H * 0.25, W * w0, H * 0.45); c.strokeStyle = "rgba(0,0,0,.35)"; c.strokeRect(W * x0, H * 0.25, W * w0, H * 0.45); } }
    else { c.fillStyle = "#061226"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(90,200,255,.18)"; c.lineWidth = 1; for (let x = 0; x < W; x += 12 * u / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      c.strokeStyle = "#6fe0ff"; c.lineWidth = 3 * u / 4 + 1; c.shadowColor = "#6fe0ff"; c.shadowBlur = 8; c.beginPath(); c.roundRect(W * 0.18, H * 0.25, W * 0.64, H * 0.55, 16); c.stroke(); c.beginPath(); c.moveTo(W * 0.42, H * 0.25); c.lineTo(W * 0.42, H * 0.17); c.lineTo(W * 0.58, H * 0.17); c.lineTo(W * 0.58, H * 0.25); c.stroke();
      c.strokeStyle = "#ffb050"; c.shadowColor = "#ffb050"; c.beginPath(); c.roundRect(W * 0.24, H * 0.4, W * 0.12, H * 0.3, 8); c.stroke(); c.beginPath(); c.ellipse(W * 0.48, H * 0.56, W * 0.06, H * 0.12, 0.3, 0, 7); c.stroke();
      c.strokeStyle = "#ff3a3a"; c.shadowColor = "#ff3a3a"; c.lineWidth = 4 * u / 4 + 1; c.strokeRect(W * 0.6, H * 0.38, W * 0.16, H * 0.3); c.shadowBlur = 0;
      const sx2 = ((t * 0.45) % 1) * W; const g = c.createLinearGradient(sx2 - W * 0.06, 0, sx2, 0); g.addColorStop(0, "rgba(111,224,255,0)"); g.addColorStop(1, "rgba(111,224,255,.5)"); c.fillStyle = g; c.fillRect(sx2 - W * 0.06, 0, W * 0.06, H);
      c.fillStyle = "#ff3a3a"; c.font = `900 ${Math.round(5 * u)}px Inter, Arial`; c.textAlign = "center"; c.fillText(alert, W * 0.68, H * 0.35); }
    // camera look: grain + scanlines + tint (cctv), lens vignette
    if (kind === "cctv") { c.fillStyle = "rgba(60,255,140,.10)"; c.fillRect(0, 0, W, H); const fr = Math.floor(t * 30); for (let i = 0; i < 260; i++) { const n = Math.sin(i * 91.3 + fr * 13.7) * 43758.5453; const r = n - Math.floor(n); c.fillStyle = r > 0.5 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.18)"; c.fillRect(((i * 7919 + fr * 31) % 997) / 997 * W, ((i * 104729 + fr * 17) % 991) / 991 * H, 2, 2); }
      c.fillStyle = "rgba(0,0,0,.14)"; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2); const ry = ((t * 0.25) % 1) * H; c.fillStyle = "rgba(255,255,255,.07)"; c.fillRect(0, ry, W, H * 0.08); }
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // HUD
    const fs = Math.round(6.5 * u), pad = 6 * u; c.font = `800 ${fs}px Inter, Arial`; c.textBaseline = "top"; c.lineWidth = Math.max(2, u * 0.8); c.strokeStyle = "#fff"; c.fillStyle = "#fff";
    if (kind !== "xray") { const bl = 12 * u; for (const [x0, y0, dx, dy] of [[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]]) { c.beginPath(); c.moveTo(x0 + dx * bl, y0); c.lineTo(x0, y0); c.lineTo(x0, y0 + dy * bl); c.stroke(); } }
    const blink = Math.floor(t * 2) % 2 === 0;
    if (kind === "rec") { if (blink) { c.fillStyle = "#ff2a2a"; c.beginPath(); c.arc(pad * 2.2, pad * 2 + fs / 2, fs * 0.38, 0, 7); c.fill(); } c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(label ?? "REC", pad * 2.2 + fs * 0.7, pad * 2); c.textBaseline = "bottom"; c.fillText(clock, pad * 2, H - pad * 2); c.textAlign = "right"; c.fillText(`${46 + Math.round(Math.sin(t) * 2)} KM/H`, W - pad * 2, H - pad * 2);
      c.textBaseline = "top"; c.strokeRect(W - pad * 2 - fs * 2.2, pad * 2, fs * 1.9, fs * 0.9); c.fillRect(W - pad * 2 - fs * 2.05, pad * 2 + fs * 0.15, fs * 1.2, fs * 0.6); }
    if (kind === "cctv") { c.textAlign = "left"; c.fillText(label ?? "CAM 24", pad * 2, pad * 2); c.textAlign = "right"; c.fillText(clock, W - pad * 2, pad * 2); if (blink) { c.fillStyle = "#ff2a2a"; c.beginPath(); c.arc(W - pad * 2 - fs * 0.4, H - pad * 2 - fs * 0.5, fs * 0.35, 0, 7); c.fill(); } c.fillStyle = "#fff"; c.textBaseline = "bottom"; c.fillText("REC", W - pad * 2 - fs, H - pad * 2); }
    if (kind === "xray") { c.textAlign = "left"; c.fillStyle = "#6fe0ff"; c.fillText(label ?? "X-RAY · SCAN 03", pad * 2, pad * 2); c.textAlign = "right"; c.fillText(clock.slice(-8), W - pad * 2, pad * 2); }
    c.restore();
  };
  const bz = 0.12, dep = frame === "tv" ? 0.36 : 0.14;
  return (<group position={p} rotation={rot}>
    {frame !== "none" ? <Box p={[0, 0, -dep / 2 - 0.01]} s={[s[0] + bz * 2, s[1] + bz * 2, dep]} color={frame === "tv" ? "#2a2730" : "#1b1d26"} line={3} /> : null}
    {frame !== "none" && stand ? <><Box p={[0, -s[1] / 2 - bz - 0.3, -dep / 2]} s={[0.16, 0.6, 0.12]} color="#2b2d36" line={2} /><Box p={[0, -s[1] / 2 - bz - 0.62, -dep / 2]} s={[0.9, 0.06, 0.5]} color="#2b2d36" line={2} /></> : null}
    <CanvasPlane p={[0, 0, 0.004]} s={s} px={[Wp, Hp]} draw={draw} />
    {glow > 0 ? <Glow p={[0, 0, 0.3]} r={Math.max(s[0], s[1]) * 0.75} color={kind === "xray" ? "rgba(110,220,255,1)" : kind === "cctv" ? "rgba(160,255,190,1)" : "rgba(190,215,255,1)"} o={glow} /> : null}
  </group>);
};

/* ---------- ImpactCrack: floor/wall crack decal growing from the hit point + flying debris chunks + cartoon dust puffs ---------- */
const puffTex = (col: string) => xTex("puff8" + col, [128, 128], (c, W, H) => { c.clearRect(0, 0, W, H); const lobes = [[0.5, 0.56, 0.3], [0.32, 0.6, 0.22], [0.68, 0.6, 0.22], [0.42, 0.4, 0.2], [0.6, 0.42, 0.18]];
  c.fillStyle = W8; for (const [x, y, r] of lobes) { c.beginPath(); c.arc(x * W, y * H, r * W + 5, 0, 7); c.fill(); } c.fillStyle = col; for (const [x, y, r] of lobes) { c.beginPath(); c.arc(x * W, y * H, r * W, 0, 7); c.fill(); }
  c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(W * 0.55, H * 0.72, W * 0.3, H * 0.1, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.45)"; c.beginPath(); c.ellipse(W * 0.4, H * 0.38, W * 0.1, H * 0.06, -0.4, 0, 7); c.fill(); });
const crackTex = (seed: number, col: string, crater = true) => xTex(`crack8|${seed}|${col}|${crater}`, [512, 512], (c, W, H) => {
  c.clearRect(0, 0, W, H); const rnd = (n: number) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  if (crater) { const g = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.16); g.addColorStop(0, "rgba(20,12,8,.65)"); g.addColorStop(1, "rgba(20,12,8,0)"); c.fillStyle = g; c.beginPath(); c.arc(W / 2, H / 2, W * 0.16, 0, 7); c.fill();
  c.fillStyle = "rgba(20,12,8,.5)"; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, r = W * (0.06 + rnd(i + 50) * 0.035); c.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); }
  c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round";
  const branch = (x: number, y: number, a: number, len: number, wd: number, depth: number, id: number) => { let px = x, py = y; c.lineWidth = wd; c.beginPath(); c.moveTo(px, py); const steps = 5;
    for (let k = 1; k <= steps; k++) { a += (rnd(id * 7 + k) - 0.5) * 0.9; px += Math.cos(a) * len / steps; py += Math.sin(a) * len / steps; c.lineTo(px, py); if (depth > 0 && rnd(id * 13 + k) > 0.62) { c.stroke(); branch(px, py, a + (rnd(id + k) > 0.5 ? 0.7 : -0.7), len * 0.45, wd * 0.6, depth - 1, id * 3 + k); c.lineWidth = wd * (1 - k / steps * 0.5); c.beginPath(); c.moveTo(px, py); } }
    c.stroke(); };
  for (let i = 0; i < 9; i++) branch(W / 2, H / 2, i / 9 * Math.PI * 2 + rnd(i) * 0.5, W * (0.28 + rnd(i + 9) * 0.18), 9, 2, i + 1);
  c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + rnd(i) * 0.5; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * W * 0.07 + 3, H / 2 + Math.sin(a) * W * 0.07 + 3); c.lineTo(W / 2 + Math.cos(a) * W * 0.16 + 3, H / 2 + Math.sin(a) * W * 0.16 + 3); c.stroke(); }
});
export const ImpactCrack: React.FC<{ p: V3; t: number; t0: number; r?: number; rot?: V3; seed?: number; debris?: number; chunk?: string; ink?: string; dust?: string; floorY?: number }> = ({ p, t, t0, r = 1.6, rot = [-Math.PI / 2, 0, 0], seed = 1, debris = 10, chunk = "#9a8f84", ink = W8, dust = "#efe3cf", floorY }) => {
  const d = t - t0; if (d < 0) return null;
  const grow = 1 - Math.pow(1 - clamp(d / 0.12), 3), fy = floorY ?? p[1];
  const rnd = (n: number) => { const x = Math.sin(n * 91.7 + seed * 13.1) * 43758.5453; return x - Math.floor(x); };
  return (<group>
    <group position={[p[0], p[1] + 0.02, p[2]]} rotation={rot}><TexPlane tex={crackTex(seed, ink)} s={[r * 2 * (0.25 + 0.75 * grow), r * 2 * (0.25 + 0.75 * grow)]} /></group>
    {d < 1.6 ? Array.from({ length: debris }, (_, i) => { const a = rnd(i) * Math.PI * 2, sp = 2.2 + rnd(i + 20) * 2.6, vy = 3.2 + rnd(i + 40) * 3.4, g = 16, tl = (vy + Math.sqrt(vy * vy + 2 * g * 0.0)) / g, q = Math.min(d, tl), y = Math.max(fy + 0.05, p[1] + 0.1 + vy * q - g * q * q / 2), hor = sp * q + (d > tl ? sp * 0.15 * (1 - Math.exp(-(d - tl) * 6)) : 0), sz = 0.07 + rnd(i + 60) * 0.11;
      return <Box key={i} p={[p[0] + Math.cos(a) * hor, y, p[2] + Math.sin(a) * hor * 0.8]} s={[sz, sz * 0.8, sz]} rot={[q * 9 + i, q * 7, q * 5]} color={i % 3 ? chunk : "#6f665e"} line={2} />; }) : null}
    {d < 1.1 ? Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + 0.2, k = clamp(d / 1.1), rr = 0.3 + r * 0.75 * (1 - Math.pow(1 - k, 2)), sz = (0.5 + 0.5 * Math.sin(i * 2.1) ** 2) * r * 0.42 * (0.6 + k * 0.7);
      return <FacingPlane key={"d" + i} tex={puffTex(dust)} s={[sz, sz]} p={[p[0] + Math.cos(a) * rr, fy + sz * 0.38 + k * 0.3, p[2] + Math.sin(a) * rr * 0.7]} o={1 - k * k} spin={i} />; }) : null}
  </group>);
};

/* ---------- Shockwave: expanding ground ring(s) + bright core flash + radial speed streaks + dust burst at the front ---------- */
const ringTex = (rgb: string) => xTex("ring8" + rgb, [256, 256], (c, W, H) => { c.clearRect(0, 0, W, H); const g = c.createRadialGradient(W / 2, H / 2, W * 0.36, W / 2, H / 2, W / 2); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.55, `rgba(${rgb},.95)`); g.addColorStop(0.75, `rgba(${rgb},.5)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); });
const discTex = (rgb: string) => xTex("disc8" + rgb, [128, 128], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, W / 2); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.4, `rgba(${rgb},.5)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); });
export const Shockwave: React.FC<{ p: V3; t: number; t0: number; r?: number; rgb?: string; dur?: number; rings?: number; dust?: string | false; streaks?: number }> = ({ p, t, t0, r = 4, rgb = "255,244,214", dur = 0.7, rings = 2, dust = "#efe3cf", streaks = 12 }) => {
  const d = t - t0; if (d < 0 || d > dur + 0.6) return null; const k = clamp(d / dur), e = 1 - Math.pow(1 - k, 3);
  return (<group position={[p[0], p[1] + 0.03, p[2]]}>
    {Array.from({ length: rings }, (_, i) => { const ki = clamp((d - i * 0.09) / dur), ei = 1 - Math.pow(1 - ki, 3); if (ki <= 0 || ki >= 1) return null; const rr = 0.2 + r * ei * (1 - i * 0.18);
      return <TexPlane key={i} tex={ringTex(rgb)} s={[rr * 2, rr * 2]} p={[0, i * 0.01, 0]} rot={[-Math.PI / 2, 0, 0]} o={(1 - ki) * 0.95} additive />; })}
    {d < 0.35 ? <TexPlane tex={discTex(rgb)} s={[r * 0.9, r * 0.9]} p={[0, 0.02, 0]} rot={[-Math.PI / 2, 0, 0]} o={1 - d / 0.35} additive /> : null}
    {d < 0.3 ? <FacingPlane tex={discTex(rgb)} s={[r * 0.8, r * 0.8]} p={[0, r * 0.18, 0]} o={(1 - d / 0.3) * 0.9} /> : null}
    {Array.from({ length: streaks }, (_, i) => { const a = i / streaks * Math.PI * 2 + 0.13, rr = 0.4 + r * 0.95 * e, L = 0.25 + r * 0.22 * (1 - k); if (k >= 1) return null;
      return <mesh key={"s" + i} position={[Math.cos(a) * rr, 0.04, Math.sin(a) * rr]} rotation={[-Math.PI / 2, 0, -a]}><planeGeometry args={[L, 0.05]} /><meshBasicMaterial color={`rgb(${rgb})`} transparent opacity={(1 - k) * 0.85} depthWrite={false} /></mesh>; })}
    {dust ? Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + 0.35, kk = clamp(d / (dur + 0.5)), rr = r * (0.25 + 0.85 * (1 - Math.pow(1 - kk, 2))), sz = r * (0.2 + 0.12 * Math.sin(i * 1.7) ** 2) * (0.6 + kk);
      return <FacingPlane key={"p" + i} tex={puffTex(dust)} s={[sz, sz]} p={[Math.cos(a) * rr, sz * 0.36 + kk * 0.25, Math.sin(a) * rr * 0.8]} o={1 - kk * kk} spin={i * 0.7} />; }) : null}
  </group>);
};

/* ---------- explainers: CutawayBlock (3D cross-section with strata + bored holes), Explode, Callout ---------- */
export type Stratum = { h: number; color: string; kind?: "soil" | "clay" | "rock" | "sand" | "gravel" | "concrete" | "asphalt" | "water" | "bedrock" };
export type Bore = { x: number; y: number; r: number; lining?: string; depth?: number }; // x from the block centre, y from the block bottom (world units)
export type Gallery = { a: [number, number]; b: [number, number]; r: number; color?: string; rim?: string }; // hand-dug tunnel/shaft running ALONG the cut face from a to b
const strataDraw = (layers: Stratum[], w: number, h: number, ppu: number, holes: Bore[], seed: number, tunnels: Gallery[] = []) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  const rnd = (n: number) => { const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
  let top = 0; const edges: number[] = [];
  layers.forEach((L, li) => { const y0 = top * ppu, y1 = (top + L.h) * ppu; edges.push(y1);
    c.fillStyle = L.color; c.fillRect(0, y0 - 6, W, y1 - y0 + 12);
    c.save(); c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip(); const k = L.kind ?? "soil", n = Math.round(W * (y1 - y0) / 900);
    if (k === "soil" || k === "clay") { c.fillStyle = "rgba(30,20,12,.22)"; for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(rnd(i + li * 99) * W, y0 + rnd(i * 3 + li) * (y1 - y0), 2 + rnd(i * 7) * 4, 1.5 + rnd(i * 5) * 2, 0, 0, 7); c.fill(); }
      if (k === "clay") { c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 3; for (let yy = y0 + 14; yy < y1; yy += 22) { c.beginPath(); for (let x = 0; x <= W; x += 20) c.lineTo(x, yy + Math.sin(x * 0.03 + yy) * 4); c.stroke(); } }
      if (li === 0 && k === "soil") { c.strokeStyle = "rgba(60,35,20,.55)"; c.lineWidth = 3; for (let i = 0; i < W / 40; i++) { const x = rnd(i + 500) * W; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + 10, y0 + 20, x + (rnd(i) - 0.5) * 30, y0 + 30 + rnd(i + 3) * 30); c.stroke(); } } }
    if (k === "rock" || k === "bedrock" || k === "gravel") { const rs = k === "gravel" ? 7 : k === "rock" ? 16 : 26; for (let i = 0; i < n * (k === "gravel" ? 0.9 : 0.35); i++) { const x = rnd(i + li * 31) * W, y = y0 + rnd(i * 2 + li * 17) * (y1 - y0), r = rs * (0.6 + rnd(i * 9) * 0.8);
      c.fillStyle = `rgba(${k === "bedrock" ? "40,36,50" : "70,62,56"},${0.25 + rnd(i) * 0.2})`; c.strokeStyle = "rgba(30,23,20,.5)"; c.lineWidth = 2; c.beginPath(); for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2 + rnd(i + j); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7); } c.closePath(); c.fill(); c.stroke(); } }
    if (k === "sand") { c.fillStyle = "rgba(120,90,40,.3)"; for (let i = 0; i < n * 3; i++) c.fillRect(rnd(i + li) * W, y0 + rnd(i * 5 + 1) * (y1 - y0), 2, 2); }
    if (k === "concrete") { c.fillStyle = "rgba(0,0,0,.14)"; for (let i = 0; i < n * 1.5; i++) { c.beginPath(); c.arc(rnd(i + 7) * W, y0 + rnd(i * 3 + 7) * (y1 - y0), 1.5 + rnd(i) * 3, 0, 7); c.fill(); } c.strokeStyle = "rgba(30,23,20,.35)"; c.lineWidth = 3; for (let x = 80; x < W; x += 160) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); } }
    if (k === "asphalt") { c.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < n * 2; i++) c.fillRect(rnd(i + 3) * W, y0 + rnd(i * 7) * (y1 - y0), 2, 2); }
    if (k === "water") { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(255,255,255,.25)"); g.addColorStop(1, "rgba(0,20,60,.35)"); c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 3; for (let yy = y0 + 18; yy < y1; yy += 30) { c.beginPath(); for (let x = 0; x <= W; x += 16) c.lineTo(x, yy + Math.sin(x * 0.05 + yy) * 3); c.stroke(); } }
    c.restore(); top += L.h; });
  c.strokeStyle = W8; c.lineWidth = 5; edges.slice(0, -1).forEach((yy, i) => { c.beginPath(); for (let x = 0; x <= W; x += 24) c.lineTo(x, yy + Math.sin(x * 0.02 + i * 2) * 5 + (rnd(x + i) - 0.5) * 3); c.stroke(); });
  for (const b of holes) { const hx = (b.x + w / 2) * ppu, hy = (h - b.y) * ppu, hr = b.r * ppu, lr = hr + 0.18 * ppu;
    c.fillStyle = b.lining ?? "#c9c4bc"; c.beginPath(); c.arc(hx, hy, lr, 0, 7); c.fill(); c.strokeStyle = W8; c.lineWidth = 5; c.stroke();
    c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.beginPath(); c.moveTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr); c.lineTo(hx + Math.cos(a) * lr, hy + Math.sin(a) * lr); c.stroke(); }
    c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.fill(); c.restore(); c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.stroke(); }
  for (const g of tunnels) { const X = (x: number) => (x + w / 2) * ppu, Yv = (y: number) => (h - y) * ppu, path = () => { c.beginPath(); c.moveTo(X(g.a[0]), Yv(g.a[1])); c.lineTo(X(g.b[0]), Yv(g.b[1])); };
    c.lineCap = "round"; c.strokeStyle = W8; c.lineWidth = (g.r + 0.2) * 2 * ppu + 10; path(); c.stroke(); c.strokeStyle = g.rim ?? "rgba(70,40,20,.85)"; c.lineWidth = (g.r + 0.2) * 2 * ppu; path(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.2)"; for (let i = 0; i < 30; i++) { const u = i / 29, x = X(g.a[0]) + (X(g.b[0]) - X(g.a[0])) * u, y = Yv(g.a[1]) + (Yv(g.b[1]) - Yv(g.a[1])) * u; c.beginPath(); c.arc(x + Math.sin(i * 7) * g.r * ppu * 1.05, y + Math.cos(i * 5) * g.r * ppu * 1.05, 3, 0, 7); c.fill(); }
    c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = g.r * 2 * ppu; path(); c.stroke(); c.restore(); c.strokeStyle = W8; c.lineWidth = 5; }
  c.lineCap = "butt"; c.strokeStyle = W8; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
};
// edges-only ink box (outline of a cut block without hiding what is inside)
export const InkEdges: React.FC<{ p: V3; s: V3; line?: number; color?: string }> = ({ p, s, line = 4, color = W8 }) => {
  const { size } = useThree();
  const seg = useMemo(() => { const e = new LineSegmentsGeometry(); e.setPositions(new THREE.EdgesGeometry(new THREE.BoxGeometry(...s)).attributes.position.array as Float32Array); return new LineSegments2(e, new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: line, resolution: new THREE.Vector2(size.width, size.height) })); }, [s.join(","), size, line, color]);
  return <primitive object={seg} position={p} />;
};
export const CutawayBlock: React.FC<{ p: V3; s: V3; layers: Stratum[]; top?: string; holes?: Bore[]; tunnels?: Gallery[]; ppu?: number; seed?: number; children?: React.ReactNode; lining?: string; inside?: string }> = ({ p, s, layers, top = "#5fbf5a", holes = [], tunnels = [], ppu = 64, seed = 3, children, inside = "#3a3440" }) => {
  const [w, h, d] = s, sum = layers.reduce((a, L) => a + L.h, 0), Ls = layers.map((L) => ({ ...L, h: L.h * h / sum }));
  const key = `cut8|${w}|${h}|${seed}|${JSON.stringify(Ls)}`;
  const front = xTex(key + "|f|" + JSON.stringify(holes) + JSON.stringify(tunnels), [Math.round(w * ppu), Math.round(h * ppu)], strataDraw(Ls, w, h, ppu, holes, seed, tunnels));
  const side = xTex(key + "|s", [Math.round(d * ppu), Math.round(h * ppu)], strataDraw(Ls, d, h, ppu, [], seed + 1));
  return (<group position={p}>
    <TexPlane tex={front} s={[w, h]} p={[0, h / 2, d / 2]} side={THREE.FrontSide} />
    <TexPlane tex={side} s={[d, h]} p={[w / 2, h / 2, 0]} rot={[0, Math.PI / 2, 0]} side={THREE.FrontSide} />
    <TexPlane tex={side} s={[d, h]} p={[-w / 2, h / 2, 0]} rot={[0, -Math.PI / 2, 0]} side={THREE.FrontSide} />
    <mesh position={[0, h / 2, -d / 2]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={inside} /></mesh>
    <Box p={[0, h + 0.05, 0]} s={[w, 0.1, d]} color={top} line={3} />
    {holes.map((b, i) => { const dep = b.depth ?? d - 0.05, ln = b.lining ?? "#c9c4bc";
      return (<group key={i} position={[b.x, b.y, d / 2 - dep / 2]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[b.r, b.r, dep, 36, 1, true]} /><meshToonMaterial color={ln} side={THREE.BackSide} gradientMap={ramp} /></mesh>
        {Array.from({ length: Math.floor(dep / 0.9) }, (_, j) => <mesh key={j} position={[0, 0, dep / 2 - 0.45 - j * 0.9]}><torusGeometry args={[b.r - 0.01, 0.025, 6, 36]} /><meshBasicMaterial color="#8a847c" /></mesh>)}
        <mesh position={[0, 0, -dep / 2 + 0.01]}><circleGeometry args={[b.r, 36]} /><meshBasicMaterial color="#141018" /></mesh>
        <mesh position={[0, -b.r * 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[b.r * 1.35, dep]} /><meshToonMaterial color="#7a7068" gradientMap={ramp} /></mesh>
      </group>); })}
    {tunnels.map((g, i) => { const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], L = Math.hypot(dx, dy);
      return <mesh key={"g" + i} position={[(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2, d / 2]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]}><capsuleGeometry args={[g.r, L, 8, 24]} /><meshToonMaterial color={g.color ?? "#c9955e"} side={THREE.BackSide} gradientMap={ramp} /></mesh>; })}
    <InkEdges p={[0, h / 2, 0]} s={[w, h, d]} line={5} />
    {children}
  </group>);
};
// exploded view: child i is pushed along `axis` by i * gap * k (k = 0 assembled .. 1 exploded)
export const Explode: React.FC<{ k: number; axis?: V3; gap?: number; children: React.ReactNode }> = ({ k, axis = [0, 1, 0], gap = 0.8, children }) => (
  <>{React.Children.toArray(children).map((ch, i) => <group key={i} position={[axis[0] * i * gap * k, axis[1] * i * gap * k, axis[2] * i * gap * k]}>{ch}</group>)}</>
);
// anchored in-world label tag: board at `at` (faces the camera), leader line + pin to `to`
export const Callout: React.FC<{ to: V3; at: V3; text: string; color?: string; fg?: string; s?: number; k?: number }> = ({ to, at, text, color = "#ffc23a", fg = W8, s = 1, k = 1 }) => {
  if (k <= 0.01) return null; const tex = xTex(`callout8|${text}|${color}|${fg}`, [420, 130], (c, W, H) => { c.fillStyle = color; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 26); c.fill(); c.strokeStyle = W8; c.lineWidth = 10; c.stroke(); c.fillStyle = fg; const [sz, ls] = fitText(c, text, W - 50, H - 30, 900, "Inter, Arial", 64); c.font = `900 ${sz}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * sz * 1.02 + 3)); });
  const e = 1 - Math.pow(1 - clamp(k), 3), end: V3 = [lerp(to[0], at[0], e), lerp(to[1], at[1], e), lerp(to[2], at[2], e)], len = Math.hypot(end[0] - to[0], end[1] - to[1], end[2] - to[2]);
  const mid: V3 = [(to[0] + end[0]) / 2, (to[1] + end[1]) / 2, (to[2] + end[2]) / 2], dir = new THREE.Vector3(end[0] - to[0], end[1] - to[1], end[2] - to[2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (<group>
    <Ball p={to} r={0.08 * s} color={color} ink={0.03} />
    {len > 0.05 ? <mesh position={mid} quaternion={q}><cylinderGeometry args={[0.025 * s, 0.025 * s, len, 8]} /><meshBasicMaterial color={W8} /></mesh> : null}
    <FacingPlane tex={tex} s={[1.6 * s * e, 0.5 * s * e]} p={end} />
  </group>);
};

/* ---------- foreground framing: glass (reflection streaks + raindrops), bars ---------- */
export const GlassPane: React.FC<{ p: V3; s: [number, number]; rot?: V3; t?: number; tint?: string; o?: number; drops?: number; streaks?: boolean; frame?: string; mullion?: boolean }> = ({ p, s, rot, t = 0, tint = "rgba(170,210,255,.10)", o = 1, drops = 0, streaks = true, frame, mullion }) => {
  const tex = xTex(`glass8|${s.join("x")}|${tint}|${drops}|${streaks}`, [Math.round(s[0] * 90), Math.round(s[1] * 90)], (c, W, H) => {
    c.fillStyle = tint; c.fillRect(0, 0, W, H);
    if (streaks) { c.save(); c.rotate(-0.5); const g = c.createLinearGradient(0, 0, W * 0.5, 0); for (const [x, wd, a] of [[W * 0.1, W * 0.12, 0.22], [W * 0.32, W * 0.04, 0.3], [W * 0.62, W * 0.08, 0.14]]) { const gg = c.createLinearGradient(x, 0, x + wd, 0); gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(0.5, `rgba(255,255,255,${a})`); gg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gg; c.fillRect(x, -H, wd, H * 3); } void g; c.restore(); }
    for (let i = 0; i < drops; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 104729) % 991) / 991 * H, r = 2 + (i % 4) * 1.6; c.fillStyle = "rgba(20,30,50,.18)"; c.beginPath(); c.arc(x, y + 1, r, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, 7); c.fill(); }
  });
  return (<group position={p} rotation={rot}>
    <TexPlane tex={tex} s={s} o={o} />
    {drops > 0 ? Array.from({ length: Math.min(6, Math.ceil(drops / 20)) }, (_, i) => { const u = (t * (0.18 + i * 0.05) + i * 0.31) % 1; return <mesh key={i} position={[(((i * 37) % 10) / 10 - 0.45) * s[0], s[1] / 2 - u * s[1], 0.005]}><planeGeometry args={[0.035, 0.09 + u * 0.05]} /><meshBasicMaterial color="#e8f2ff" transparent opacity={0.55 * (1 - u * 0.4)} depthWrite={false} /></mesh>; }) : null}
    {frame ? <><Box p={[0, s[1] / 2 + 0.06, 0]} s={[s[0] + 0.24, 0.12, 0.12]} color={frame} line={3} /><Box p={[0, -s[1] / 2 - 0.06, 0]} s={[s[0] + 0.24, 0.12, 0.12]} color={frame} line={3} /><Box p={[s[0] / 2 + 0.06, 0, 0]} s={[0.12, s[1], 0.12]} color={frame} line={3} /><Box p={[-s[0] / 2 - 0.06, 0, 0]} s={[0.12, s[1], 0.12]} color={frame} line={3} />{mullion ? <Box p={[0, 0, 0]} s={[0.08, s[1], 0.08]} color={frame} line={2} /> : null}</> : null}
  </group>);
};
export const FgBars: React.FC<{ p: V3; w: number; h: number; n?: number; color?: string; r?: number; rot?: V3 }> = ({ p, w, h, n = 7, color = "#3a3d4a", r = 0.07, rot }) => (
  <group position={p} rotation={rot}>{Array.from({ length: n }, (_, i) => <Cyl key={i} p={[-w / 2 + (i + 0.5) * w / n, h / 2, 0]} rt={r} h={h} color={color} line={3} />)}<Box p={[0, h - 0.1, 0]} s={[w, 0.16, 0.16]} color={color} line={3} /><Box p={[0, 0.25, 0]} s={[w, 0.16, 0.16]} color={color} line={3} /></group>
);
// top-down flat-lay camera key (screen-up = world -z rotated by yaw); pass the returned key to <Cam keys>
export const topDown = (t: number, c: V3, height: number, fov = 50, yaw = 0): Key => ({ t, pos: [c[0], c[1] + height, c[2] + 0.0001], look: c, fov, up: [Math.sin(yaw), 0, -Math.cos(yaw)] });

/* ---------- FloorHole: broken-through floor with light glowing up from below (escape tunnels, break-ins) ---------- */
const holeTex = (seed: number, rgb: string) => xTex(`hole8|${seed}|${rgb}`, [256, 256], (c, W, H) => {
  c.clearRect(0, 0, W, H); const rnd = (n: number) => { const x = Math.sin(n * 77.7 + seed * 19.3) * 43758.5453; return x - Math.floor(x); };
  const jag = (k: number) => { c.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2, r = W * k * (0.42 + rnd(i) * 0.06); c.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } c.closePath(); };
  jag(1); c.fillStyle = "#2a1a10"; c.fill(); c.strokeStyle = W8; c.lineWidth = 10; c.stroke();
  const g = c.createRadialGradient(W / 2, H * 0.56, 4, W / 2, H / 2, W * 0.4); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.45, `rgba(${rgb},.7)`); g.addColorStop(1, "rgba(60,30,10,0)"); jag(0.86); c.fillStyle = g; c.fill();
  c.fillStyle = "rgba(20,10,6,.55)"; c.beginPath(); c.ellipse(W / 2, H * 0.2, W * 0.3, H * 0.1, 0, 0, 7); c.fill(); // far wall of the shaft in shadow
});
export const FloorHole: React.FC<{ p: V3; r?: number; t?: number; glow?: number; seed?: number; rubble?: number; rgb?: string; beam?: number }> = ({ p, r = 0.9, t = 0, glow = 1, seed = 2, rubble = 9, rgb = "255,196,90", beam = 3.2 }) => {
  const rnd = (n: number) => { const x = Math.sin(n * 41.3 + seed * 7.1) * 43758.5453; return x - Math.floor(x); };
  const flick = 0.9 + 0.1 * Math.sin(t * 9 + seed);
  return (<group position={p}>
    <group position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}><TexPlane tex={crackTex(seed + 7, W8, false)} s={[r * 3.4, r * 3.4]} /></group>
    <group position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><TexPlane tex={holeTex(seed, rgb)} s={[r * 2, r * 2]} /></group>
    {Array.from({ length: rubble }, (_, i) => { const a = rnd(i) * Math.PI * 2, rr = r * (0.95 + rnd(i + 9) * 0.6), sz = 0.07 + rnd(i + 3) * 0.12; return <Box key={i} p={[Math.cos(a) * rr, sz * 0.4, Math.sin(a) * rr]} s={[sz, sz * 0.7, sz * 0.9]} rot={[rnd(i + 1), rnd(i + 2) * 3, rnd(i + 4)]} color={i % 3 ? "#9a8f84" : "#c9b8a2"} line={2} />; })}
    {beam > 0 ? <group rotation={[Math.PI, 0, 0]}><mesh position={[0, -beam / 2, 0]}><coneGeometry args={[r * 1.9, beam, 32, 1, true]} /><meshBasicMaterial color={`rgb(${rgb})`} transparent opacity={0.13 * glow * flick} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh></group> : null}
    <FacingPlane tex={discTex(rgb)} s={[r * 3.2, r * 3.2]} p={[0, 0.25, 0]} o={0.55 * glow * flick} />
  </group>);
};

/* ---------- VaultDoor: round bank-vault door in a bolted steel frame; open 0..1 swings it on the right hinge ---------- */
export const VaultDoor: React.FC<{ p: V3; r?: number; open?: number; rot?: V3; wheel?: number; label?: string }> = ({ p, r = 2.4, open = 0, rot, wheel = 0, label = "EST. 1921" }) => {
  const face = xTex(`vault8|${label}`, [512, 512], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); g.addColorStop(0, "#f2cf6d"); g.addColorStop(1, "#b9862a"); c.fillStyle = g; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill();
    c.strokeStyle = "rgba(120,80,20,.55)"; c.lineWidth = 3; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * W * 0.2, H / 2 + Math.sin(a) * H * 0.2); c.lineTo(W / 2 + Math.cos(a) * W * 0.47, H / 2 + Math.sin(a) * H * 0.47); c.stroke(); }
    c.strokeStyle = W8; c.lineWidth = 8; for (const k of [0.49, 0.41, 0.2]) { c.beginPath(); c.arc(W / 2, H / 2, W * k, 0, 7); c.stroke(); }
    c.fillStyle = "#3a2a10"; c.font = "900 26px Georgia, serif"; c.textAlign = "center"; c.fillText(label, W / 2, H * 0.86);
    c.fillStyle = "#fff6dc"; c.strokeStyle = W8; c.lineWidth = 5; c.fillRect(W * 0.3, H * 0.14, W * 0.4, H * 0.1); c.strokeRect(W * 0.3, H * 0.14, W * 0.4, H * 0.1);
    for (let i = 0; i < 4; i++) { const x = W * (0.35 + i * 0.1), y = H * 0.19; c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i * 1.7) * 11, y + Math.sin(i * 1.7) * 11); c.stroke(); } });
  return (<group position={p} rotation={rot}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 1.24, r * 1.24, 0.45, 48, 1, true]} /><meshToonMaterial color="#8d93a2" side={THREE.DoubleSide} gradientMap={ramp} /></mesh>
    <mesh position={[0, 0, 0.226]}><ringGeometry args={[r * 1.02, r * 1.24, 48]} /><meshToonMaterial color="#a8aebb" gradientMap={ramp} /></mesh>
    <mesh position={[0, 0, 0.0]}><circleGeometry args={[r * 1.02, 48]} /><meshBasicMaterial color="#1a1410" /></mesh>
    {Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return <Cyl key={i} p={[Math.cos(a) * r * 1.13, Math.sin(a) * r * 1.13, 0.3]} rt={0.09} h={0.16} rot={[Math.PI / 2, 0, 0]} color="#d8dce4" line={2} />; })}
    <Box p={[r * 1.28, 0, 0.1]} s={[0.4, r * 0.9, 0.5]} color="#7d8392" line={3} />
    <group position={[r * 1.02, 0, 0.2]} rotation={[0, open * 1.75, 0]}><group position={[-r * 1.02, 0, 0]}>
      <Cyl p={[0, 0, 0]} rt={r} h={0.42} rot={[Math.PI / 2, 0, 0]} color="#c9962e" line={4} />
      <TexPlane tex={face} s={[r * 2, r * 2]} p={[0, 0, 0.215]} side={THREE.FrontSide} />
      {Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + 0.2; return <Cyl key={i} p={[Math.cos(a) * (r + 0.08), Math.sin(a) * (r + 0.08), 0]} rt={0.11} h={0.35} rot={[0, 0, a + Math.PI / 2]} color="#d8dce4" line={2} />; })}
      <group position={[0, 0, 0.32]} rotation={[0, 0, wheel]}><mesh><torusGeometry args={[r * 0.36, 0.07, 10, 40]} /><meshToonMaterial color="#e3e6ee" gradientMap={ramp} /></mesh>
        {[0, 1, 2].map((i) => <Box key={i} p={[0, 0, 0]} s={[r * 0.72, 0.08, 0.08]} rot={[0, 0, i * Math.PI / 3]} color="#e3e6ee" line={2} />)}<Cyl p={[0, 0, 0.05]} rt={0.16} h={0.14} rot={[Math.PI / 2, 0, 0]} color="#f2cf6d" line={2} /></group>
    </group></group>
  </group>);
};

/* ---------- Shovel (spade): blade at local -y, D-grip at +y; hold with two IK hands along the shaft ---------- */
export const Shovel: React.FC<{ p: V3; rot?: V3; L?: number; blade?: string; shaft?: string }> = ({ p, rot, L = 2.2, blade = "#8a93a6", shaft = "#9a6a3a" }) => (
  <group position={p} rotation={rot}>
    <Cyl p={[0, 0, 0]} rt={0.045} h={L} color={shaft} line={2} />
    <mesh position={[0, L / 2 + 0.12, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.13, 0.035, 8, 16, Math.PI]} /><meshToonMaterial color={shaft} gradientMap={ramp} /></mesh>
    <Extrude p={[0, -L / 2 - 0.02, 0]} depth={0.05} color={blade} line={3} pts={[[-0.1, 0.12], [0.1, 0.12], [0.24, 0.0], [0.24, -0.38], [0.0, -0.58], [-0.24, -0.38], [-0.24, 0.0]]} />
  </group>
);
