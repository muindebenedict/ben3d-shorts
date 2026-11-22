// v7 reusable props + motion helpers (first used in videos/OrbitAI.tsx). Logged in rules/ACTION-LIBRARY.md.
// Space / energy kit: StarSphere, Sun, Earth (night shell + atmosphere), Rocket (fairing halves, legs, flame), SolarWing,
// Radiator, HeatRings, ServerRack (heat glow + melt), Station, Satellite, Beam, CoolingTower, WaterTank, Outlet, Plug,
// GlassBottle, BatteryMeter, HamsterWheel. Motion helpers moved here from MenVanish so every video can import them.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { Easing } from "remotion";
import { Box, Cyl, Ball, CanvasPlane, INK } from "./toon";
import { V3, lerp, clamp, seg } from "./kit";
import { Globe } from "./extra";
import { SPlane, GlowS } from "./extra2";

const PI = Math.PI;
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

/* ======================= motion / placement helpers ======================= */
export const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
// puppet-local (billboard) offset -> world, and back (IK hand targets in puppet-height units)
export const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
export const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
export const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
export const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
// ballistic drop: start w0, velocity v, gravity g, floor y
export const drop = (w0: V3, v: V3, g: number, floor: number, d: number) => { const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, w0[1] - floor))) / g; const q = Math.min(Math.max(0, d), tl); return { p: [w0[0] + v[0] * q, Math.max(floor, w0[1] + v[1] * q - 0.5 * g * q * q), w0[2] + v[2] * q] as V3, tl, landed: d >= tl }; };
// throw: from w0 at time t0 to land exactly on target at t0 + T (parabola under gravity g)
export const lob = (w0: V3, target: V3, t0: number, T: number, g: number, t: number): V3 => { const q = clamp(t - t0, 0, T); const v: V3 = [(target[0] - w0[0]) / T, (target[1] - w0[1]) / T + 0.5 * g * T, (target[2] - w0[2]) / T]; return [w0[0] + v[0] * q, w0[1] + v[1] * q - 0.5 * g * q * q, w0[2] + v[2] * q]; };
// jump-back reaction (anticipation squash -> parabolic hop -> landing squash)
export const jumpBack = (t: number, j0: number, jd = 0.38, hgt = 0.5) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0, Easing.linear) : t < j0 + jd ? 0.12 : -0.2 * land; return { air, sq, jt: Easing.out(Easing.quad)(jt) }; };
// point + orientation on a sphere (tiny planets): rx tilts toward +z, rz toward -x; object "up" = surface normal
export const sph = (c: V3, R: number, rx: number, rz: number) => ({ p: [c[0] - R * Math.sin(rz), c[1] + R * Math.cos(rz) * Math.cos(rx), c[2] + R * Math.cos(rz) * Math.sin(rx)] as V3, rot: [rx, 0, rz] as V3 });
// point on a sagging wire (same curve as extra2.Wire)
export const wirePt = (a: V3, b: V3, sag: number, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 4 * sag * u * (1 - u), lerp(a[2], b[2], u)];
export const lerpCol = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getStyle();

const useInk = (geo: THREE.BufferGeometry, line: number, thr = 30) => {
  const { size } = useThree();
  return useMemo(() => { const e = new LineSegmentsGeometry(); e.setPositions(new THREE.EdgesGeometry(geo, thr).attributes.position.array as Float32Array); return new LineSegments2(e, new LineMaterial({ color: new THREE.Color(INK).getHex(), linewidth: line, resolution: new THREE.Vector2(size.width, size.height) })); }, [geo, size, line, thr]);
};

/* ======================= sky ======================= */
// star field as points on a big sphere around c: works for any camera direction, zero per-frame cost
export const StarSphere: React.FC<{ c?: V3; r?: number; n?: number; size?: number; o?: number; color?: string }> = ({ c = [0, 0, 0], r = 160, n = 900, size = 2.2, o = 1, color = "#fffbe8" }) => {
  const geo = useMemo(() => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = ((i * 0.6180339 + 0.31) % 1) * 2 - 1, th = i * 2.39996; const s = Math.sqrt(1 - u * u); a[i * 3] = Math.cos(th) * s * r; a[i * 3 + 1] = u * r; a[i * 3 + 2] = Math.sin(th) * s * r; } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); return g; }, [n, r]);
  if (o <= 0.01) return null;
  return <points geometry={geo} position={c}><pointsMaterial color={color} size={size} sizeAttenuation={false} transparent opacity={o} depthWrite={false} /></points>;
};
export const Sun: React.FC<{ p: V3; r: number; t: number; pulse?: number }> = ({ p, r, t, pulse = 0 }) => (<>
  <mesh position={p}><sphereGeometry args={[r, 32, 20]} /><meshBasicMaterial color="#fff6c8" /></mesh>
  <GlowS p={p} r={r * 2.4 * (1 + 0.03 * Math.sin(t * 3))} color="rgba(255,236,150,1)" o={0.9} />
  <GlowS p={p} r={r * 5 * (1 + 0.35 * pulse)} color="rgba(255,170,70,1)" o={0.45 + 0.45 * pulse} />
  <SPlane k="sunrays" p={p} s={[r * 9 * (1 + 0.2 * pulse), r * 9 * (1 + 0.2 * pulse)]} px={[256, 256]} face additive o={0.5 + 0.4 * pulse} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.translate(W / 2, H / 2); for (let i = 0; i < 12; i++) { c.rotate(PI / 6); const g = c.createLinearGradient(0, 0, W / 2, 0); g.addColorStop(0, "rgba(255,230,140,.55)"); g.addColorStop(1, "rgba(255,230,140,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(0, -6); c.lineTo(W / 2, i % 2 ? -1 : -3); c.lineTo(W / 2, i % 2 ? 1 : 3); c.lineTo(0, 6); c.fill(); } }} />
</>);
// Earth: procedural globe (pole tipped toward the viewer so the top shows land/sea, not the ice cap) + optional night half (terminator rotates with `night` radians about z) + atmosphere halo
export const Earth: React.FC<{ p: V3; r: number; rotY?: number; night?: number; nightO?: number; atmo?: number }> = ({ p, r, rotY = 0, night, nightO = 0.62, atmo = 1 }) => (<>
  <group position={p} rotation={[PI / 2 - 0.35, 0, 0]}><Globe p={[0, 0, 0]} r={r} rotY={rotY} tilt={0} /></group>
  {night !== undefined ? <group position={p} rotation={[0, 0, night]}><mesh><sphereGeometry args={[r * 1.004, 64, 32, PI / 2, PI]} /><meshBasicMaterial color="#030722" transparent opacity={nightO} depthWrite={false} /></mesh></group> : null}
  <GlowS p={p} r={r * 1.22} color="rgba(110,180,255,1)" o={0.55 * atmo} />
</>);

/* ======================= rocket ======================= */
// base (engine bell bottom) at p, body along local +y: bell 0-0.7, body 0.7-7.7, fairing 7.7-10.5 (s = 1).
// fairing 0..1 swings both halves open on hinges at the fairing base; legs 0..1 deploys 4 landing legs; flame 0..1.
export const Rocket: React.FC<{ p: V3; rot?: V3; s?: number; t: number; flame?: number; fairing?: number; legs?: number; body?: string; band?: string; text?: string; booster?: boolean; children?: React.ReactNode }> = ({ p, rot, s = 1, t, flame = 0, fairing = 0, legs, body = "#f4f6fb", band = "#e5233a", text = "AI-1", booster, children }) => {
  const half = useMemo(() => new THREE.ConeGeometry(0.95, 2.8, 28, 1, true, 0, PI), []);
  const half2 = useMemo(() => new THREE.ConeGeometry(0.95, 2.8, 28, 1, true, PI, PI), []);
  const ink1 = useInk(half, 3, 40), ink2 = useInk(half2, 3, 40);
  const fo = Easing.out(Easing.cubic)(clamp(fairing)), drift = Math.max(0, fairing - 0.6) * 2.2;
  const fl = flame * (1 + 0.14 * Math.sin(t * 47) + 0.08 * Math.sin(t * 83));
  return (<group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 0.35, 0]} rt={0.5} rb={0.75} h={0.7} color="#2b3350" />
    <Cyl p={[0, 4.2, 0]} rt={0.95} h={7} color={body} />
    {[1.4, 6.9].map((y) => <Cyl key={y} p={[0, y, 0]} rt={0.98} h={0.35} color={band} line={2} />)}
    <SPlane k={"rtext" + text} p={[0, 4.1, 0.97]} s={[0.7, 3.2]} px={[70, 320]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-PI / 2); c.fillStyle = "#1a2350"; c.font = "900 54px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 0, 2); c.restore(); }} />
    {!booster ? <SPlane k="rport" p={[0, 6.0, 0.975]} s={[0.75, 0.75]} px={[96, 96]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#9aa3b8"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 2, 0, 7); c.fill(); c.fillStyle = "#14204a"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 14, 0, 7); c.fill(); c.fillStyle = "#5fd8ff"; for (let i = 0; i < 4; i++) c.fillRect(30, 28 + i * 11, 36, 5); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 3, 0, 7); c.stroke(); }} /> : null}
    {[0, 1, 2, 3].map((k) => <group key={k} rotation={[0, k * PI / 2 + PI / 4, 0]}><Box p={[0, 1.15, 1.25]} s={[0.1, 1.5, 0.75]} rot={[-0.35, 0, 0]} color={band} line={3} /></group>)}
    {legs !== undefined ? [0, 1, 2, 3].map((k) => { const a = lerp(0.04, 0.5, Easing.out(Easing.back(1.4))(clamp(legs))); return <group key={"l" + k} rotation={[0, k * PI / 2, 0]}><group position={[0, 2.3, 0.95]} rotation={[a, 0, 0]}><Box p={[0, -1.2, 0]} s={[0.14, 2.4, 0.14]} color="#2b3350" line={2} /><Box p={[0, -2.38, 0.05]} s={[0.36, 0.08, 0.36]} color="#2b3350" line={2} /></group></group>; }) : null}
    {booster ? <Cyl p={[0, 7.85, 0]} rt={0.9} rb={0.95} h={0.3} color="#2b3350" /> : (<>
      <group position={[0.95 + drift, 7.7, 0]} rotation={[0, 0, -fo * 1.9]}><group position={[-0.95, 1.4, 0]}><mesh geometry={half}><meshToonMaterial color={body} gradientMap={ramp} side={THREE.DoubleSide} /></mesh><primitive object={ink1} /></group></group>
      <group position={[-0.95 - drift, 7.7, 0]} rotation={[0, 0, fo * 1.9]}><group position={[0.95, 1.4, 0]}><mesh geometry={half2}><meshToonMaterial color={body} gradientMap={ramp} side={THREE.DoubleSide} /></mesh><primitive object={ink2} /></group></group>
    </>)}
    {children}
    {fl > 0.01 ? (<group position={[0, 0, 0]}>
      <mesh position={[0, -1.6 * fl, 0]} rotation={[PI, 0, 0]}><coneGeometry args={[0.62, 3.2 * fl, 20, 1, true]} /><meshBasicMaterial color="#ff7a2a" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, -1.0 * fl, 0]} rotation={[PI, 0, 0]}><coneGeometry args={[0.36, 2.0 * fl, 16, 1, true]} /><meshBasicMaterial color="#fff2a0" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <GlowS p={[0, -0.8 * fl, 0]} r={2.4 * fl} color="rgba(255,170,70,1)" o={0.9} />
    </group>) : null}
  </group>);
};

/* ======================= orbital hardware ======================= */
const solarDraw = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#c9a23a"; c.fillRect(0, 0, W, H); const cols = 8, rows = Math.max(2, Math.round(cols * H / W)), cw = (W - 12) / cols, ch = (H - 12) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const g = c.createLinearGradient(0, 6 + j * ch, 0, 6 + (j + 1) * ch); g.addColorStop(0, "#3d6cff"); g.addColorStop(1, "#1a2f9a"); c.fillStyle = g; c.fillRect(6 + i * cw + 2, 6 + j * ch + 2, cw - 4, ch - 4); c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.moveTo(6 + i * cw + 2, 6 + j * ch + 2); c.lineTo(6 + i * cw + cw * 0.5, 6 + j * ch + 2); c.lineTo(6 + i * cw + 2, 6 + j * ch + ch * 0.5); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6);
};
// solar panel hinged at its local origin, spans x in [0, dir*w] (scaled by unfold), y in [-h/2, h/2]
export const SolarWing: React.FC<{ p: V3; rot?: V3; w: number; h: number; unfold?: number; dir?: 1 | -1; shine?: number }> = ({ p, rot, w, h, unfold = 1, dir = 1, shine = 0 }) => (
  <group position={p} rotation={rot}><group scale={[Math.max(0.02, unfold) * dir, 1, 1]}>
    <Box p={[w / 2, 0, 0]} s={[w, h, 0.08]} color="#1d2f6e" line={3} />
    <SPlane k="solar" p={[w / 2, 0, 0.05]} s={[w * 0.98, h * 0.96]} px={[256, Math.round(256 * h / w)]} draw={solarDraw} />
    <SPlane k="solar" p={[w / 2, 0, -0.05]} s={[w * 0.98, h * 0.96]} px={[256, Math.round(256 * h / w)]} draw={solarDraw} />
    {shine > 0 ? <SPlane k="solshine" p={[w / 2, 0, 0.07]} s={[w, h]} px={[64, 64]} additive o={shine} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "rgba(255,240,160,0)"); g.addColorStop(0.5, "rgba(255,240,160,.9)"); g.addColorStop(1, "rgba(255,240,160,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} /> : null}
  </group></group>
);
// radiator panel hanging from its hinge (local origin) along -y; ext 0..1 telescopes it out; heat 0..1 glows orange
export const Radiator: React.FC<{ p: V3; rot?: V3; w: number; L: number; ext?: number; heat?: number; t?: number }> = ({ p, rot, w, L, ext = 1, heat = 0, t = 0 }) => {
  const l = Math.max(0.05, ext) * L, n = Math.max(2, Math.round(l / 0.5)), col = lerpCol("#e8eef8", "#ff7a3a", heat);
  return (<group position={p} rotation={rot}>
    <Box p={[0, -l / 2, 0]} s={[w, l, 0.1]} color={col} line={3} />
    {Array.from({ length: n }, (_, i) => <Box key={i} p={[0, -l * (i + 0.5) / n, 0]} s={[w * 0.94, 0.05, 0.18]} color={lerpCol("#b8c2d6", "#ffb070", heat)} line={1} />)}
    {heat > 0.02 ? <SPlane k="radglow" p={[0, -l / 2, 0.1]} s={[w * 1.25, l * 1.1]} px={[64, 64]} additive o={heat * (0.75 + 0.15 * Math.sin(t * 7))} draw={(c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(255,140,50,1)"); g.addColorStop(1, "rgba(255,80,20,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} /> : null}
  </group>);
};
// heat waves: rings emitted every `period` s from t0, growing and drifting along local +z, fading out
export const HeatRings: React.FC<{ p: V3; rot?: V3; t: number; t0: number; n?: number; period?: number; grow?: number; drift?: number; s?: [number, number]; color?: string; o?: number }> = ({ p, rot, t, t0, n = 5, period = 0.45, grow = 0.9, drift = 2.2, s = [1, 1], color = "#ff9a4a", o = 0.7 }) => {
  if (t < t0) return null; const life = n * period;
  return (<group position={p} rotation={rot}>{Array.from({ length: n }, (_, i) => { const age = (t - t0 - i * period); if (age < 0) return null; const a = age % life; const k = 1 + a * grow;
    return <mesh key={i} position={[0, 0, a * drift]} scale={[s[0] * k, s[1] * k, 1]}><ringGeometry args={[0.86, 1, 48]} /><meshBasicMaterial color={color} transparent opacity={o * (1 - a / life) * clamp(a / 0.15)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>; })}</group>);
};
// server rack, base at p, front = local +z. heat 0..1 red glow; melt 0..1 sags the top + drips
export const ServerRack: React.FC<{ p: V3; rotY?: number; t: number; heat?: number; melt?: number; w?: number; h?: number; d?: number; led?: string; seed?: number; body?: string }> = ({ p, rotY = 0, t, heat = 0, melt = 0, w = 1.1, h = 2.6, d = 1.0, led = "#4dff9a", seed = 1, body = "#1f2440" }) => {
  const hh = h * (1 - 0.14 * melt);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, hh / 2, 0]} s={[w, hh, d]} color={lerpCol(body, "#5a1a1a", heat * 0.6)} line={3} />
    <Box p={[0, hh + 0.05, 0]} s={[w + 0.1, 0.1, d + 0.1]} rot={[0, 0, melt * 0.12]} color="#3a4266" line={2} />
    <SPlane k="rackface" p={[0, hh / 2, d / 2 + 0.01]} s={[w * 0.9, hh * 0.92]} px={[96, 220]} draw={(c, W, H) => { c.fillStyle = "#151a30"; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const y = 6 + i * (H - 12) / 9; c.fillStyle = "#262d4f"; c.fillRect(6, y + 2, W - 12, (H - 12) / 9 - 5); c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 2; for (let x = 30; x < W - 12; x += 7) { c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y + (H - 12) / 9 - 8); c.stroke(); } } c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); }} />
    <SPlane k={"rackled" + led} p={[-w * 0.3, hh / 2, d / 2 + 0.03]} s={[w * 0.18, hh * 0.86]} px={[16, 128]} additive o={0.55 + 0.45 * Math.abs(Math.sin(t * 5 + seed))} draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 9; i++) { c.fillStyle = led; c.beginPath(); c.arc(W / 2, 7 + i * (H - 14) / 8, 3.2, 0, 7); c.fill(); } }} />
    {heat > 0.02 ? <SPlane k="rackheat" p={[0, hh / 2, d / 2 + 0.05]} s={[w * 1.5, hh * 1.15]} px={[64, 64]} additive o={heat * (0.6 + 0.2 * Math.sin(t * 9 + seed))} draw={(c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(255,90,40,1)"); g.addColorStop(1, "rgba(255,40,20,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} /> : null}
    {melt > 0.01 ? [-0.3, 0.05, 0.32].map((x, i) => { const L = melt * (0.5 + i * 0.35); return <group key={i}><Ball p={[x * w, hh - L / 2, d / 2 + 0.04]} r={0.07} s={[1, 1 + L * 6, 1]} color="#ff8a2a" ink={0.02} /><Ball p={[x * w, hh - L, d / 2 + 0.05]} r={0.1} color="#ffb03a" ink={0.025} /></group>; }) : null}
  </group>);
};
export const Satellite: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.5, 0.42, 0.42]} color="#ffc23a" line={2} />
    {[-1, 1].map((k) => <Box key={k} p={[k * 0.95, 0, 0]} s={[1.3, 0.04, 0.5]} color="#2f55d8" line={2} />)}
    <Cyl p={[0, 0.32, 0]} rt={0.22} rb={0.04} h={0.2} color="#e8eef8" line={2} />
  </group>
);
// orbital data station. Local: deck top at y = 0.15 (stand characters there), core server cube left, habitat right, truss behind with
// 4 solar wings (unfold), 2 radiators hanging from the deck's back edge (rad = extension, heat = glow), dish under the deck (beam origin [2.4, -0.6, 0.8]).
export const Station: React.FC<{ p: V3; rot?: V3; s?: number; t: number; wings?: number; rad?: number; heat?: number; coreHot?: number; shine?: number; racks?: boolean }> = ({ p, rot, s = 1, t, wings = 1, rad = 0, heat = 0, coreHot = 0, shine = 0, racks }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[6, 0.3, 3]} color="#d8dde8" line={3} />
    <SPlane k="deckgrate" p={[0.9, 0.16, 0.2]} rot={[-PI / 2, 0, 0]} s={[3.6, 2.4]} px={[180, 120]} draw={(c, W, H) => { c.fillStyle = "#b8c0d0"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(20,24,50,.35)"; c.lineWidth = 2; for (let x = 0; x < W; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = "#ffc23a"; c.fillRect(0, 0, W, 8); c.fillRect(0, H - 8, W, 8); }} />
    {/* core server cube */}
    <Box p={[-1.6, 1.3, -0.4]} s={[2.2, 2.2, 2.2]} color={lerpCol("#3b4a8a", "#8a2a2a", coreHot)} line={4} />
    <SPlane k="coreface" p={[-1.6, 1.3, 0.715]} s={[1.9, 1.9]} px={[160, 160]} draw={(c, W, H) => { c.fillStyle = "#121a3a"; c.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { c.fillStyle = "#222c5c"; c.fillRect(10, 10 + i * 24, W - 20, 18); } c.fillStyle = "#fff"; c.font = "900 40px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#5fd8ff"; c.fillText("AI", W / 2, H / 2 + 3); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    <SPlane k="coreled" p={[-1.6, 1.3, 0.73]} s={[1.8, 1.8]} px={[64, 64]} additive o={0.45 + 0.3 * Math.abs(Math.sin(t * 4))} draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 3 ? "#4dff9a" : "#5fd8ff"; c.beginPath(); c.arc(8 + j * 6, 6 + i * 10, 2, 0, 7); c.fill(); } }} />
    <GlowS p={[-1.6, 1.3, 0.9]} r={2.2} color={coreHot > 0.5 ? "rgba(255,90,40,1)" : "rgba(95,216,255,1)"} o={0.35} />
    {/* habitat */}
    <Cyl p={[1.5, 0.95, -0.7]} rt={0.75} h={2.6} rot={[0, 0, PI / 2]} color="#eef1f8" />
    {[0.6, 2.4].map((x) => <Cyl key={x} p={[x, 0.95, -0.7]} rt={0.8} h={0.18} rot={[0, 0, PI / 2]} color="#2f55d8" line={2} />)}
    <Ball p={[1.5, 1.05, 0.02]} r={0.2} s={[1, 1, 0.3]} color="#5fd8ff" ink={0.03} />
    {/* truss + wings */}
    <Box p={[0, 0.6, -1.9]} s={[24, 0.28, 0.28]} color="#9aa3b8" line={2} />
    {[-11, -7, -3, 3, 7, 11].map((x) => <Box key={x} p={[x, 0.6, -1.9]} s={[0.12, 0.6, 0.6]} color="#2b3350" line={2} />)}
    {[-1, 1].map((sd) => [0, 1].map((k) => [2.55, -1.35].map((y) => <SolarWing key={`${sd}${k}${y}`} p={[sd * (3.6 + k * 4.4), y, -1.9]} w={4.2} h={3.4} unfold={clamp(wings * 2 - k * 0.6)} dir={sd as 1 | -1} shine={shine} />)))}
    {/* radiators */}
    {rad > 0.01 ? [-1, 1].map((sd) => <Radiator key={sd} p={[sd * 1.55, -0.15, -1.35]} rot={[0.1, 0, sd * 0.05]} w={2.9} L={5.6} ext={rad} heat={heat} t={t} />) : null}
    {/* dish + beacons */}
    <Cyl p={[2.4, -0.35, 0.8]} rt={0.62} rb={0.08} h={0.4} rot={[PI, 0, 0]} color="#eef1f8" line={2} />
    <Cyl p={[2.4, -0.7, 0.8]} rt={0.03} h={0.5} color="#2b3350" line={1} />
    {racks ? [-2.6, -0.4, 1.8].map((x, i) => <ServerRack key={i} p={[x, 0.15, 1.0]} t={t} w={0.9} h={1.6} d={0.7} seed={i} led={i % 2 ? "#5fd8ff" : "#4dff9a"} />) : null}
    <GlowS p={[-3, 0.3, 1.5]} r={0.35} color="rgba(255,60,60,1)" o={Math.sin(t * 5) > 0 ? 0.9 : 0.15} />
    <GlowS p={[3, 0.3, 1.5]} r={0.35} color="rgba(60,255,120,1)" o={Math.sin(t * 5 + 2) > 0 ? 0.9 : 0.15} />
  </group>
);
// additive light beam from a to b (outer glow + white core)
export const Beam: React.FC<{ a: V3; b: V3; r: number; color?: string; o?: number }> = ({ a, b, r, color = "#7fe8ff", o = 0.6 }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); if (L < 0.01) return null;
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return (<group position={m} rotation={[e.x, e.y, e.z]}>
    <mesh><cylinderGeometry args={[r, r, L, 20, 1, true]} /><meshBasicMaterial color={color} transparent opacity={o * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh><cylinderGeometry args={[r * 0.35, r * 0.35, L, 12, 1, true]} /><meshBasicMaterial color="#ffffff" transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
  </group>);
};

/* ======================= Earth-side energy props ======================= */
// hyperboloid cooling tower (base at p, ~10 tall at s = 1) with cartoon steam puffs
export const CoolingTower: React.FC<{ p: V3; s?: number; t: number; color?: string; steam?: number }> = ({ p, s = 1, t, color = "#c9ced8", steam = 1 }) => {
  const prof = (k: number) => Array.from({ length: 13 }, (_, i) => { const y = i / 12 * 10; return new THREE.Vector2((2.0 * Math.sqrt(1 + ((y - 6.6) / 3.0) ** 2)) * k, y); });
  const geo = useMemo(() => new THREE.LatheGeometry(prof(1), 36), []);
  const shell = useMemo(() => new THREE.LatheGeometry(prof(1.035).map((v) => new THREE.Vector2(v.x + 0.06, v.y)), 36), []);
  return (<group position={p} scale={s}>
    <mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={shell}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    <Cyl p={[0, 9.4, 0]} rt={2.43} rb={2.38} h={0.5} color="#e5483f" line={2} />
    {steam > 0 ? Array.from({ length: 7 }, (_, i) => { const u = (t * 0.22 + i / 7) % 1; return <Ball key={i} p={[Math.sin(i * 2.1) * 0.7 + u * 1.6, 10.2 + u * 7, Math.cos(i * 1.3) * 0.5]} r={(1.1 + u * 1.9) * Math.min(1, (1 - u) * 3) * steam} color="#f4f6fb" ink={0.06} />; }) : null}
  </group>);
};
// water tank on legs with a glass level gauge on the front (level 0..1)
export const WaterTank: React.FC<{ p: V3; level: number; r?: number; h?: number; text?: string }> = ({ p, level, r = 1.6, h = 4, text = "WATER" }) => (
  <group position={p}>
    {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => <Cyl key={i} p={[x * r * 0.6, 0.7, z * r * 0.6]} rt={0.08} h={1.4} color="#2b3350" line={2} />)}
    <Cyl p={[0, 1.4 + h / 2, 0]} rt={r} h={h} color="#8fb8d8" />
    <Cyl p={[0, 1.4 + h + 0.25, 0]} rt={r * 0.15} rb={r * 1.02} h={0.5} color="#6a92b8" line={2} />
    <Box p={[0, 1.4 + h * 0.45, r + 0.02]} s={[0.55, h * 0.78, 0.06]} color="#14204a" line={3} />
    <Box p={[0, 1.4 + h * 0.06 + h * 0.39 * level, r + 0.07]} s={[0.4, Math.max(0.02, h * 0.76 * level), 0.04]} color="#3fc8ff" line={1} />
    <SPlane k={"tank" + text} p={[0, 1.4 + h * 0.92, r + 0.06]} s={[1.9, 0.5]} px={[240, 64]} draw={label(text, "#fffaf0", "#1d4fa0", 44)} />
  </group>
);
export const Outlet: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.75, 1.05, 0.08]} color="#f4f2ea" line={3} />
    {[0.22, -0.22].map((y) => <group key={y}>{[-0.08, 0.08].map((x) => <Box key={x} p={[x, y + 0.02, 0.05]} s={[0.04, 0.13, 0.02]} color={INK} line={1} />)}<Box p={[0, y - 0.1, 0.05]} s={[0.06, 0.05, 0.02]} color={INK} line={1} /></group>)}
  </group>
);
// plug: prongs along local +y
export const Plug: React.FC<{ p: V3; rot?: V3; s?: number; color?: string }> = ({ p, rot, s = 1, color = "#2b3350" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.34, 0.46, 0.26]} color={color} line={2} />
    {[-0.08, 0.08].map((x) => <Box key={x} p={[x, 0.32, 0]} s={[0.05, 0.2, 0.03]} color="#d8d8e0" line={1} />)}
  </group>
);
// glass bottle made on a lathe (base at local origin, axis +y); transparent, drawn after opaque + puppets (renderOrder)
export const GlassBottle: React.FC<{ p: V3; rot?: V3; R: number; L: number; sh: number; nR: number; nL: number; color?: string; o?: number }> = ({ p, rot, R, L, sh, nR, nL, color = "#9ff0c8", o = 0.2 }) => {
  const geo = useMemo(() => new THREE.LatheGeometry([[0, 0], [R * 0.94, 0], [R, 0.2], [R, L], [R * 0.86, L + sh * 0.35], [nR * 1.15, L + sh * 0.85], [nR, L + sh], [nR, L + sh + nL], [nR + 0.16, L + sh + nL], [nR + 0.16, L + sh + nL + 0.35], [nR, L + sh + nL + 0.35]].map(([x, y]) => new THREE.Vector2(x, y)), 40), [R, L, sh, nR, nL]);
  const ink = useInk(geo, 3, 18);
  return (<group position={p} rotation={rot}><mesh geometry={geo} renderOrder={10}><meshBasicMaterial color={color} transparent opacity={o} side={THREE.DoubleSide} depthWrite={false} /></mesh><primitive object={ink} /></group>);
};
// battery display (animated): level 0..1, colour by level, blinks when nearly empty; optional big text replaces the %
export const BatteryMeter: React.FC<{ p: V3; s: [number, number]; level: number; t: number; title?: string; big?: string; rot?: V3 }> = ({ p, s, level, t, title = "POWER", big, rot }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 120), Math.round(s[1] * 120)]} frame="#2b3350" draw={(c, W, H) => {
    c.fillStyle = "#0e1630"; c.fillRect(0, 0, W, H); c.fillStyle = "#9fb4ff"; c.font = `900 ${H * 0.16}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(title, W / 2, H * 0.15);
    const bx = W * 0.1, by = H * 0.32, bw = W * 0.72, bh = H * 0.52; c.strokeStyle = "#fff"; c.lineWidth = H * 0.04; c.strokeRect(bx, by, bw, bh); c.fillStyle = "#fff"; c.fillRect(bx + bw, by + bh * 0.3, W * 0.05, bh * 0.4);
    const col = level > 0.5 ? "#31d46a" : level > 0.2 ? "#ffc23a" : "#ff3b3b"; const blink = level < 0.15 && Math.sin(t * 18) < 0;
    if (!blink) { c.fillStyle = col; c.fillRect(bx + H * 0.05, by + H * 0.05, Math.max(0, (bw - H * 0.1) * level), bh - H * 0.1); }
    c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.lineWidth = H * 0.03; c.font = `900 ${H * 0.26}px Inter, Arial`; const txt = big ?? `${Math.round(level * 100)}%`; c.strokeText(txt, bx + bw / 2, by + bh / 2 + 2); c.fillText(txt, bx + bw / 2, by + bh / 2 + 2);
  }} />
);
// hamster wheel (axis along local z), rim radius r; spin = angle
export const HamsterWheel: React.FC<{ p: V3; r?: number; spin: number; color?: string }> = ({ p, r = 0.7, spin, color = "#ffc23a" }) => (
  <group position={p}>
    {[-0.25, 0.25].map((z) => <Box key={z} p={[0, (r + 0.1) / 2, z]} s={[0.12, r + 0.1, 0.08]} color="#2b3350" line={2} />)}
    <Box p={[0, 0.03, 0]} s={[r * 1.6, 0.06, 0.7]} color="#2b3350" line={2} />
    <group position={[0, r + 0.12, 0]} rotation={[0, 0, spin]}>
      {[-0.2, 0.2].map((z) => <mesh key={z} position={[0, 0, z]}><torusGeometry args={[r, 0.04, 8, 40]} /><meshToonMaterial color={color} gradientMap={ramp} /></mesh>)}
      {Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2; return <Box key={i} p={[Math.cos(a) * r, Math.sin(a) * r, 0]} s={[0.04, 0.04, 0.42]} color="#e8eef8" line={1} />; })}
      {Array.from({ length: 6 }, (_, i) => <Box key={"s" + i} p={[0, 0, -0.2]} s={[r * 2, 0.03, 0.03]} rot={[0, 0, i * PI / 6]} color="#2b3350" line={1} />)}
    </group>
  </group>
);
