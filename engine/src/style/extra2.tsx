// v5 reusable props + helpers (first used in videos/MenVanish.tsx). Logged in rules/ACTION-LIBRARY.md.
// Perf rule: static art is drawn ONCE (SPlane / GlowS cache their textures); only animated faces use CanvasPlane.
import { turbulentParticles } from "./motion";
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball, CanvasPlane, INK, worldInk, worldStyle } from "./toon";
import { V3, lerp, clamp } from "./kit";
import { Extrude } from "./extra";

const PI2 = Math.PI / 2;
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

/* ---------- static textures ---------- */
const sCache = new Map<string, THREE.CanvasTexture>();
export function staticTex(key: string, px: [number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) {
  const k = key + "|" + px.join("x"); const hit = sCache.get(k); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; draw(cv.getContext("2d")!, px[0], px[1]);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sCache.set(k, t); return t;
}
// plane with a texture drawn once (key must change when the art changes)
export const SPlane: React.FC<{ k: string; p: V3; s: [number, number]; rot?: V3; px?: [number, number]; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; frame?: string; o?: number; face?: boolean; additive?: boolean }> = ({ k, p, s, rot = [0, 0, 0], px = [256, 256], draw, frame, o = 1, face, additive }) => {
  const tex = staticTex(k, px, draw); const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (face && ref.current) ref.current.quaternion.copy(camera.quaternion); });
  return (<group ref={ref} position={p} rotation={rot}>
    <mesh><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent opacity={o} alphaTest={additive ? 0 : 0.02} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={!additive} side={THREE.DoubleSide} /></mesh>
    {frame ? <Box p={[0, 0, -0.03]} s={[s[0] + 0.12, s[1] + 0.12, 0.05]} color={frame} line={4} /> : null}
  </group>);
};
// cheap glow sprite (texture cached per colour; opacity animates without redrawing)
export const GlowS: React.FC<{ p: V3; r: number; color: string; o?: number }> = ({ p, r, color, o = 0.6 }) => {
  const tex = staticTex("glow" + color, [128, 128], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  const { camera } = useThree(); const ref = React.useRef<THREE.Mesh>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.002) return null;
  return <mesh ref={ref} position={p}><planeGeometry args={[r * 2, r * 2]} /><meshBasicMaterial map={tex} transparent opacity={Math.min(1, o)} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>;
};
export const DustS: React.FC<{ t: number; n?: number; c: V3; area: V3; color?: string; fall?: number; r?: number }> = ({ t, n = 14, c, area, color = "rgba(255,240,200,.9)", fall = 0, r = 0.06 }) => (
  <>{Array.from({ length: n }, (_, i) => { const u = (t * (fall || 0.06) + i * 0.137) % 1; return <GlowS key={i} p={[c[0] + Math.sin(i * 12.9) * area[0], fall ? c[1] + area[1] * (1 - u) : c[1] + area[1] * (((i * 0.37) % 1)) + Math.sin(t + i) * 0.1, c[2] + Math.cos(i * 7.7) * area[2]]} r={r} color={color} o={0.8} />; })}</>
);

/* ---------- vanish poof: flash + ring of sparkles flying out/up, fades in ~0.7 s ---------- */
const starDraw = (col: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? W * 0.13 : W * 0.46; c.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); };
export const Poof: React.FC<{ p: V3; t: number; t0: number; s?: number; color?: string }> = ({ p, t, t0, s = 1, color = "#fff3a0" }) => {
  const d = t - t0; if (d < 0 || d > 0.8) return null; const k = d / 0.8;
  return (<>
    <GlowS p={[p[0], p[1], p[2] + 0.05]} r={1.4 * s * (0.6 + k)} color="rgba(255,255,230,1)" o={(1 - k) * 0.95} />
    {Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2 + 0.3, rr = s * (0.3 + 1.3 * Math.sqrt(k)); const sz = s * 0.42 * (1 - k * 0.8);
      return <SPlane key={i} k={"star" + color} p={[p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr * 0.8 + k * 0.9 * s, p[2] + 0.1]} s={[sz, sz]} px={[64, 64]} face draw={starDraw(i % 3 ? color : "#ffffff")} o={1 - k * k} />; })}
    {Array.from({ length: 6 }, (_, i) => <GlowS key={"c" + i} p={[p[0] + Math.sin(i * 2.4) * 0.5 * s, p[1] - 0.6 * s + d * (1.8 + i * 0.3) * s, p[2]]} r={0.35 * s * (1 - k * 0.5)} color="rgba(255,250,235,1)" o={0.7 * (1 - k)} />)}
  </>);
};

/* ---------- speech bubble that types out and can freeze mid-word ---------- */
export const Bubble: React.FC<{ p: V3; s: [number, number]; text: string; n: number; o?: number; tail?: number; cut?: boolean }> = ({ p, s, text, n, o = 1, tail = -1, cut }) => {
  if (o <= 0.01) return null;
  return <group><CanvasPlane p={p} s={s} px={[Math.round(s[0] * 150), Math.round(s[1] * 150)]} face draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = o; c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 9; const bh = H * 0.78;
    c.beginPath(); c.roundRect(8, 8, W - 16, bh - 8, 34); c.fill(); c.stroke();
    const tx = W / 2 + tail * W * 0.25; c.beginPath(); c.moveTo(tx - 26, bh - 6); c.lineTo(tx + tail * 40, H - 6); c.lineTo(tx + 26, bh - 6); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.fillRect(tx - 22, bh - 16, 44, 14);
    c.fillStyle = INK; c.font = `900 ${Math.round(H * 0.2)}px Inter, Arial`; c.textAlign = "left"; c.textBaseline = "middle";
    const shown = text.slice(0, Math.max(0, Math.floor(n))); const lines = shown.split("\n"); lines.forEach((l, i) => c.fillText(l, 34, bh * (lines.length === 1 ? 0.52 : 0.33 + i * 0.36)));
    if (cut) { const last = lines[lines.length - 1]; const w = c.measureText(last).width; c.fillStyle = "#e5233a"; c.fillRect(38 + w, bh * (lines.length === 1 ? 0.52 : 0.33 + (lines.length - 1) * 0.36) - H * 0.09, 10, H * 0.18); }
  }} /></group>;
};

/* ---------- ring / torus (steering wheels, headsets) ---------- */
export const Ring: React.FC<{ p: V3; r: number; tube: number; color: string; rot?: V3; arc?: number }> = ({ p, r, tube, color, rot, arc = Math.PI * 2 }) => (
  <group position={p} rotation={rot}>
    <mesh><torusGeometry args={[r, tube, 10, 32, arc]} /><meshToonMaterial color={color} gradientMap={ramp} /></mesh>
    <mesh><torusGeometry args={[r, tube + (worldStyle() === "v9" ? 0.045 : 0.035), 10, 32, arc]} /><meshBasicMaterial color={worldInk()} side={THREE.BackSide} /></mesh>
  </group>
);

/* ---------- town square ---------- */
export const ClockFace: React.FC<{ p: V3; r: number; h: number; m: number; rot?: V3 }> = ({ p, r, h, m, rot }) => (
  <CanvasPlane p={p} rot={rot} s={[r * 2, r * 2]} px={[360, 360]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = "#ffc23a"; c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 6, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 30, 0, 7); c.fill(); c.stroke();
    c.fillStyle = INK; c.font = "900 38px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle";
    const rn = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; c.save(); c.translate(W / 2 + Math.cos(a) * 118, H / 2 + Math.sin(a) * 118); c.rotate(a + Math.PI / 2); c.font = "900 30px Inter, Arial"; c.fillText(rn[i], 0, 0); c.restore(); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(W / 2 + Math.sin(a) * 140, H / 2 - Math.cos(a) * 140); c.lineTo(W / 2 + Math.sin(a) * 148, H / 2 - Math.cos(a) * 148); c.stroke(); }
    const hand = (a: number, l: number, wd: number) => { c.lineWidth = wd; c.lineCap = "round"; c.beginPath(); c.moveTo(W / 2 - Math.sin(a) * 18, H / 2 + Math.cos(a) * 18); c.lineTo(W / 2 + Math.sin(a) * l, H / 2 - Math.cos(a) * l); c.stroke(); };
    c.strokeStyle = INK; hand((h % 12 + m / 60) / 12 * Math.PI * 2, 78, 16); hand(m / 60 * Math.PI * 2, 122, 10);
    c.fillStyle = "#e5233a"; c.beginPath(); c.arc(W / 2, H / 2, 14, 0, 7); c.fill(); c.stroke();
  }} />
);
export const Tree: React.FC<{ p: V3; s?: number; leaf?: string; sway?: number }> = ({ p, s = 1, leaf = "#3fae5a", sway = 0 }) => (
  <group position={p} scale={s}><Cyl p={[0, 1.1, 0]} rt={0.14} rb={0.2} h={2.2} color="#6b3f22" line={2} />
    <group rotation={[0, 0, sway]}><Ball p={[0, 2.7, 0]} r={1.0} color={leaf} /><Ball p={[-0.6, 2.3, 0.2]} r={0.65} color={leaf} /><Ball p={[0.6, 2.4, -0.1]} r={0.7} color={leaf} /><Ball p={[0.1, 3.4, 0.1]} r={0.6} color={leaf} /></group>
  </group>
);
export const Fountain: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <Cyl p={[0, 0.35, 0]} rt={2.0} h={0.7} color="#d8cfc0" /><Cyl p={[0, 0.72, 0]} rt={1.75} h={0.06} color="#5ab8ff" line={1} />
    <Cyl p={[0, 1.3, 0]} rt={0.28} h={1.3} color="#d8cfc0" /><Cyl p={[0, 2.0, 0]} rt={0.9} rb={0.4} h={0.3} color="#d8cfc0" />
    {Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2, u = (t * 1.2 + i * 0.13) % 1; return <GlowS key={i} p={[Math.cos(a) * (0.9 + u * 0.6), 2.2 + Math.sin(u * Math.PI) * 0.5 - u * 1.3, Math.sin(a) * (0.9 + u * 0.6)]} r={0.16} color="rgba(170,225,255,1)" o={0.8} />; })}
  </group>
);
export const Pigeon: React.FC<{ p: V3; flap?: number; s?: number; yaw?: number }> = ({ p, flap = 0, s = 1, yaw = 0 }) => (
  <group position={p} scale={s} rotation={[0, yaw, 0]}>
    <Ball p={[0, 0.22, 0]} r={0.2} s={[1.3, 1, 1]} color="#8a8fa8" ink={0.03} /><Ball p={[0.24, 0.38, 0]} r={0.11} color="#7a7f98" ink={0.03} /><Box p={[0.36, 0.37, 0]} s={[0.08, 0.04, 0.04]} color="#ffb030" line={1} />
    {flap ? [-1, 1].map((sd) => <Box key={sd} p={[0, 0.3, sd * 0.2]} s={[0.26, 0.03, 0.36]} rot={[sd * Math.sin(flap) * 0.9, 0, 0]} color="#9aa0b8" line={1} />) : null}
  </group>
);
export const Briefcase: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}><Box p={[0, 0, 0]} s={[0.62, 0.44, 0.16]} color="#6b3a1f" line={2} /><Box p={[0, 0.27, 0]} s={[0.22, 0.08, 0.06]} color="#2b1a10" line={1} /><Box p={[0, 0.06, 0.09]} s={[0.1, 0.06, 0.02]} color="#ffc23a" line={1} /></group>
);
export const Newspaper: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <SPlane k="news" p={p} rot={rot} s={[0.9 * s, 0.62 * s]} px={[180, 124]} draw={(c, W, H) => { c.fillStyle = "#f4efe2"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); c.fillStyle = INK; c.font = "900 26px Inter, Arial"; c.fillText("DAILY", 12, 30); c.fillStyle = "#9a958a"; for (let y = 44; y < H - 10; y += 12) { c.fillRect(12, y, W / 2 - 20, 6); c.fillRect(W / 2 + 4, y, W / 2 - 18, 6); } c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2, 40); c.lineTo(W / 2, H - 8); c.stroke(); }} />
);

/* ---------- vehicles ---------- */
// open-top car (convertible) so seats + wheel are visible; heading +x. wheelRot = wheel spin, steer = steering-wheel turn
export const Car: React.FC<{ p: V3; yaw?: number; color?: string; wheelRot?: number; steer?: number; roof?: boolean; seat?: string; freshener?: number; s?: number }> = ({ p, yaw = 0, color = "#e5233a", wheelRot = 0, steer = 0, roof, seat = "#2b2236", freshener = 0, s = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]} scale={s}>
    <Box p={[0, 0.62, 0]} s={[4.2, 0.62, 1.9]} color={color} />
    <Box p={[1.55, 0.98, 0]} s={[1.1, 0.12, 1.86]} color={color} line={3} /><Box p={[-1.6, 0.98, 0]} s={[1.0, 0.12, 1.86]} color={color} line={3} />
    {[-1, 1].map((sd) => <Box key={sd} p={[0, 1.08, sd * 0.89]} s={[2.2, 0.32, 0.12]} color={color} line={3} />)}
    {/* windshield frame */}
    <group position={[0.92, 1.38, 0]} rotation={[0, 0, 0.45]}>
      {[-0.88, 0.88].map((z) => <Box key={z} p={[0, 0, z]} s={[0.08, 0.72, 0.08]} color={color} line={2} />)}<Box p={[0, 0.34, 0]} s={[0.08, 0.08, 1.84]} color={color} line={2} />
      <mesh rotation={[0, PI2, 0]}><planeGeometry args={[1.7, 0.62]} /><meshBasicMaterial color="#cfefff" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    </group>
    {roof ? <><Box p={[-0.2, 1.85, 0]} s={[1.9, 0.1, 1.8]} color={color} line={3} /><Box p={[-1.1, 1.45, 0.82]} s={[0.1, 0.8, 0.1]} color={color} line={2} /><Box p={[-1.1, 1.45, -0.82]} s={[0.1, 0.8, 0.1]} color={color} line={2} /></> : null}
    {/* seats: driver at -z (left of heading) */}
    {[-0.45, 0.45].map((z) => <React.Fragment key={z}><Box p={[0.0, 1.0, z]} s={[0.7, 0.18, 0.7]} color={seat} line={2} /><Box p={[-0.42, 1.38, z]} s={[0.16, 0.8, 0.68]} rot={[0, 0, 0.18]} color={seat} line={2} /></React.Fragment>)}
    <Box p={[-1.1, 1.0, 0]} s={[0.6, 0.16, 1.6]} color={seat} line={2} /><Box p={[-1.45, 1.32, 0]} s={[0.16, 0.6, 1.6]} color={seat} line={2} />
    <Box p={[0.82, 1.12, 0]} s={[0.36, 0.3, 1.7]} color="#1b1b2a" line={2} />
    <group position={[0.62, 1.32, -0.45]} rotation={[0, Math.PI / 2, 0]}><group rotation={[0.5, 0, 0]}><group rotation={[0, 0, steer]}><Ring p={[0, 0, 0]} r={0.24} tube={0.04} color="#1b1b2a" /><Box p={[0, 0, 0]} s={[0.46, 0.05, 0.05]} color="#3a3a4a" line={1} /></group></group></group>
    {freshener ? <group position={[0.85, 1.72, 0]} rotation={[freshener, 0, 0]}><Cyl p={[0, -0.12, 0]} rt={0.01} h={0.24} color="#ddd" line={1} /><Box p={[0, -0.3, 0]} s={[0.04, 0.2, 0.16]} color="#2fd46a" line={1} /></group> : null}
    {[-1.35, 1.35].map((x) => [-0.95, 0.95].map((z) => <group key={x + "," + z} position={[x, 0.42, z]} rotation={[Math.PI / 2, 0, 0]}><group rotation={[0, -wheelRot, 0]}><Cyl p={[0, 0, 0]} rt={0.42} h={0.28} color="#1b1b2a" /><Box p={[0, 0.15, 0]} s={[0.5, 0.02, 0.1]} color="#c9c9d2" line={1} /></group></group>))}
    <Box p={[2.12, 0.72, 0.6]} s={[0.06, 0.18, 0.32]} color="#fff6c0" line={2} /><Box p={[2.12, 0.72, -0.6]} s={[0.06, 0.18, 0.32]} color="#fff6c0" line={2} />
    <Box p={[-2.12, 0.72, 0.6]} s={[0.06, 0.16, 0.3]} color="#ff3b3b" line={2} /><Box p={[-2.12, 0.72, -0.6]} s={[0.06, 0.16, 0.3]} color="#ff3b3b" line={2} />
  </group>
);
// box truck with painted cargo side (key = art), heading +x
export const Truck: React.FC<{ p: V3; yaw?: number; color?: string; label: string; sub?: string; art?: string; wheelRot?: number }> = ({ p, yaw = 0, color = "#ff7a29", label, sub = "", art = "#2fd46a", wheelRot = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box p={[2.2, 1.35, 0]} s={[1.8, 1.9, 2.1]} color={color} /><Box p={[3.15, 1.75, 0]} s={[0.1, 0.9, 1.8]} color="#bfe6ff" line={3} /><Box p={[2.4, 1.85, 1.06]} s={[0.9, 0.7, 0.02]} color="#bfe6ff" line={2} />
    <Box p={[-1.0, 1.95, 0]} s={[4.6, 2.9, 2.3]} color="#f7f4ea" />
    {[1, -1].map((sd) => <SPlane key={sd} k={"truck" + label + sub + art} p={[-1.0, 1.95, sd * 1.16]} rot={[0, sd > 0 ? 0 : Math.PI, 0]} s={[4.4, 2.7]} px={[440, 270]} draw={(c, W, H) => {
      c.fillStyle = "#f7f4ea"; c.fillRect(0, 0, W, H); c.fillStyle = art; c.fillRect(0, H - 60, W, 60);
      const fruit = [["#e5233a", 70, 120, 34], ["#ffc23a", 130, 140, 30], ["#2fd46a", 100, 165, 28], ["#ff7a29", 160, 110, 26]];
      for (const [col, x, y, r] of fruit as [string, number, number, number][]) { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); }
      c.fillStyle = INK; c.font = "900 64px Inter, Arial"; c.textAlign = "left"; c.fillText(label, 200, 120); c.fillStyle = "#e5233a"; c.font = "900 40px Inter, Arial"; c.fillText(sub, 204, 172);
      c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
    }} />)}
    <Box p={[0, 0.5, 0]} s={[6.4, 0.3, 1.9]} color="#2b3350" line={2} />
    {[-2.4, -1.4, 2.4].map((x) => [-1.0, 1.0].map((z) => <group key={x + "," + z} position={[x, 0.5, z]} rotation={[Math.PI / 2, 0, 0]}><group rotation={[0, -wheelRot, 0]}><Cyl p={[0, 0, 0]} rt={0.5} h={0.34} color="#1b1b2a" /><Box p={[0, 0.18, 0]} s={[0.6, 0.02, 0.12]} color="#c9c9d2" line={1} /></group></group>))}
    <Box p={[3.24, 0.8, 0.7]} s={[0.06, 0.24, 0.34]} color="#fff6c0" line={2} /><Box p={[3.24, 0.8, -0.7]} s={[0.06, 0.24, 0.34]} color="#fff6c0" line={2} />
  </group>
);
// airliner (heading +x). Cockpit side window is an animated canvas so a pilot can be seen/vanish inside it.
export const Plane: React.FC<{ p: V3; rot?: V3; s?: number; color?: string; tail?: string; pilot?: number /* 0 present .. 1 gone */; t: number }> = ({ p, rot, s = 1, color = "#f4f6fb", tail = "#2f6bff", pilot = 0, t }) => (
  <group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 0, 0]} rt={1} h={10} color={color} rot={[0, 0, Math.PI / 2]} />
    <group position={[5, 0, 0]} scale={[1.6, 1, 1]}><Ball p={[0, 0, 0]} r={1} color={color} ink={0.05} /></group>
    <group position={[-5, 0.2, 0]}><Cyl p={[-1.1, 0.2, 0]} rt={0.35} rb={1} h={2.2} color={color} rot={[0, 0, -Math.PI / 2 - 0.12]} /></group>
    <Extrude p={[-6.4, 1.0, 0]} depth={0.18} color={tail} pts={[[0, 0], [1.6, 0], [0.4, 2.4], [-0.5, 2.4]]} />
    <Extrude p={[0.2, -0.5, 0]} rot={[Math.PI / 2, 0, 0]} depth={0.2} color="#d8dde8" pts={[[1.6, 0], [-0.8, 5.6], [-1.8, 5.6], [-1.4, 0], [-1.8, -5.6], [-0.8, -5.6]]} />
    <Extrude p={[-6.2, 0.4, 0]} rot={[Math.PI / 2, 0, 0]} depth={0.12} color="#d8dde8" pts={[[0.6, 0], [-0.4, 2.0], [-1.0, 2.0], [-0.8, 0], [-1.0, -2.0], [-0.4, -2.0]]} />
    {[-1, 1].map((sd) => <Cyl key={sd} p={[0.1, -1.1, sd * 2.4]} rt={0.42} h={1.6} color="#c9ced8" rot={[0, 0, Math.PI / 2]} />)}
    <Box p={[0.5, 0.05, 0.99]} s={[8.2, 0.16, 0.02]} color={tail} line={1} />
    {Array.from({ length: 12 }, (_, i) => <Ball key={i} p={[3.2 - i * 0.66, 0.4, 0.98]} r={0.13} color="#2b3350" ink={0.03} />)}
    <CanvasPlane p={[5.75, 0.38, 0.86]} rot={[0, 0.5, 0]} s={[1.2, 0.62]} px={[240, 124]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.fillStyle = "#1d3a6a"; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(8, H - 8); c.lineTo(20, 10); c.lineTo(W - 40, 10); c.lineTo(W - 8, H - 8); c.closePath(); c.fill();
      const k = clamp(pilot); if (k < 1) { c.save(); c.globalAlpha = 1 - k * k; c.translate(W * 0.45, H + 10 - k * 20); c.scale(1 - 0.8 * k, 1 + 0.5 * k); c.fillStyle = "#fbe3c8"; c.lineWidth = 7; c.beginPath(); c.arc(0, -70, 34, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#1d2f66"; c.fillRect(-40, -112, 80, 22); c.strokeRect(-40, -112, 80, 22); c.fillStyle = "#ffc23a"; c.fillRect(-8, -108, 16, 12); c.fillStyle = INK; c.beginPath(); c.arc(-10, -70, 5, 0, 7); c.arc(12, -70, 5, 0, 7); c.fill(); c.restore(); }
      c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.moveTo(30, 16); c.lineTo(60, 16); c.lineTo(30, H - 12); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(8, H - 8); c.lineTo(20, 10); c.lineTo(W - 40, 10); c.lineTo(W - 8, H - 8); c.closePath(); c.stroke();
      void t;
    }} />
  </group>
);
export const Cloud: React.FC<{ p: V3; s?: number; color?: string }> = ({ p, s = 1, color = "#ffffff" }) => (
  <group position={p} scale={s}><Ball p={[0, 0, 0]} r={1.2} color={color} ink={0.05} /><Ball p={[1.2, -0.2, 0]} r={0.9} color={color} ink={0.05} /><Ball p={[-1.2, -0.25, 0]} r={0.85} color={color} ink={0.05} /><Ball p={[0.4, 0.6, -0.2]} r={0.8} color={color} ink={0.05} /></group>
);

/* ---------- power ---------- */
export const Pylon: React.FC<{ p: V3; h?: number; yaw?: number; color?: string; lamp?: number }> = ({ p, h = 12, yaw = 0, color = "#9aa3b8", lamp = 0 }) => {
  const b = 1.6, tp = 0.45, n = 5;
  return (<group position={p} rotation={[0, yaw, 0]}>
    {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => { const dx = (b - tp) * sx, dz = (b - tp) * sz, L = Math.hypot(h, Math.hypot(dx, dz)); return <group key={i} position={[(b + tp) / 2 * sx, h / 2, (b + tp) / 2 * sz]} rotation={[Math.atan2(dz, h), 0, -Math.atan2(dx, h)]}><Cyl p={[0, 0, 0]} rt={0.07} h={L} color={color} line={2} /></group>; })}
    {Array.from({ length: n }, (_, k) => { const y = (k + 0.5) * h / n, w = lerp(b, tp, y / h) * 2; return <React.Fragment key={k}><Box p={[0, y, w / 2]} s={[w, 0.06, 0.06]} rot={[0, 0, k % 2 ? 0.5 : -0.5]} color={color} line={1} /><Box p={[0, y, -w / 2]} s={[w, 0.06, 0.06]} rot={[0, 0, k % 2 ? -0.5 : 0.5]} color={color} line={1} /><Box p={[w / 2, y, 0]} s={[0.06, 0.06, w]} rot={[k % 2 ? 0.5 : -0.5, 0, 0]} color={color} line={1} /><Box p={[-w / 2, y, 0]} s={[0.06, 0.06, w]} rot={[k % 2 ? -0.5 : 0.5, 0, 0]} color={color} line={1} /></React.Fragment>; })}
    {[h * 0.78, h * 0.95].map((y, i) => <React.Fragment key={i}><Box p={[0, y, 0]} s={[i ? 4.4 : 6.0, 0.16, 0.2]} color={color} line={2} />{[-1, 1].map((sx) => <Cyl key={sx} p={[sx * (i ? 2.0 : 2.8), y - 0.35, 0]} rt={0.1} h={0.6} color="#e8eef8" line={1} />)}</React.Fragment>)}
    <Cyl p={[0, h + 0.3, 0]} rt={0.05} h={0.6} color={color} line={1} />
    <Ball p={[0, h + 0.65, 0]} r={0.14} color={lamp > 0.5 ? "#ff3b3b" : "#5a2a2a"} ink={0.03} />{lamp > 0 ? <GlowS p={[0, h + 0.65, 0.1]} r={0.6} color="rgba(255,60,60,1)" o={0.8 * lamp} /> : null}
  </group>);
};
// sagging cable between two points (n straight pieces on a parabola); wob = vertical wobble amplitude
export const Wire: React.FC<{ a: V3; b: V3; sag?: number; n?: number; color?: string; wob?: number; t?: number; r?: number }> = ({ a, b, sag = 0.8, n = 12, color = "#2b3350", wob = 0, t = 0, r = 0.03 }) => {
  const pts: V3[] = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = Math.sin(u * Math.PI) * wob * Math.sin(t * 22 + u * 6); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 4 * sag * u * (1 - u) + w, lerp(a[2], b[2], u)]; });
  return (<>{pts.slice(0, -1).map((p0, i) => { const p1 = pts[i + 1]; const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); const L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); const e = new THREE.Euler().setFromQuaternion(q);
    return <mesh key={i} position={[(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2]} rotation={[e.x, e.y, e.z]}><cylinderGeometry args={[r, r, L * 1.02, 6]} /><meshBasicMaterial color={color} /></mesh>; })}</>);
};
export const Spark: React.FC<{ p: V3; t: number; t0: number; dur?: number; s?: number }> = ({ p, t, t0, dur = 0.5, s = 1 }) => {
  const d = t - t0; if (d < 0 || d > dur + 0.6) return null; const on = d < dur;
  return (<>
    {on ? <GlowS p={p} r={1.6 * s * (0.8 + 0.4 * Math.abs(Math.sin(d * 60)))} color="rgba(180,230,255,1)" o={0.9} /> : null}
    {Array.from({ length: 10 }, (_, i) => { const a = i * 2.39, v: V3 = [Math.cos(a) * (1.8 + (i % 3)), 2.5 + (i % 4) * 0.8, Math.sin(a) * 1.4]; const q = Math.max(0, d - (i % 3) * 0.06); return <GlowS key={i} p={[p[0] + v[0] * q * s, p[1] + (v[1] * q - 5 * q * q) * s, p[2] + v[2] * q * s]} r={0.12 * s} color="rgba(255,240,150,1)" o={q > 0 ? 1 - d / (dur + 0.6) : 0} />; })}
  </>);
};
export const TrafficLight: React.FC<{ p: V3; on?: number; state?: 0 | 1 | 2; yaw?: number }> = ({ p, on = 1, state = 0, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}><Cyl p={[0, 2.0, 0]} rt={0.09} h={4} color="#2b3350" line={2} /><Box p={[0, 4.4, 0]} s={[0.55, 1.5, 0.45]} color="#1b1b2a" line={3} />
    {["#ff3b3b", "#ffc23a", "#2fd46a"].map((col, i) => { const lit = on > 0.5 && state === i; return <React.Fragment key={i}><Ball p={[0, 4.85 - i * 0.45, 0.24]} r={0.15} color={lit ? col : "#3a3a4a"} ink={0.03} />{lit ? <GlowS p={[0, 4.85 - i * 0.45, 0.35]} r={0.55} color={col} o={0.7} /> : null}</React.Fragment>; })}
  </group>
);

/* ---------- hospital ---------- */
export const ORLamp: React.FC<{ p: V3; on?: number; tilt?: number }> = ({ p, on = 1, tilt = 0 }) => (
  <group position={p}><Cyl p={[0, 1.2, 0]} rt={0.08} h={2.4} color="#c9ced8" line={2} />
    <group rotation={[tilt, 0, 0]}><Cyl p={[0, 0, 0]} rt={0.9} rb={1.15} h={0.32} color="#e8eef8" />{[0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * Math.PI * 2; return <Ball key={i} p={[Math.cos(a) * 0.6, -0.2, Math.sin(a) * 0.6]} r={0.16} color={on > 0.5 ? "#fffbe0" : "#9aa0b8"} ink={0.03} />; })}<Ball p={[0, -0.2, 0]} r={0.18} color={on > 0.5 ? "#fffbe0" : "#9aa0b8"} ink={0.03} />
      {on > 0 ? <GlowS p={[0, -0.5, 0]} r={1.8} color="rgba(255,255,230,1)" o={0.5 * on} /> : null}</group>
  </group>
);
export const IVStand: React.FC<{ p: V3 }> = ({ p }) => (<group position={p}><Box p={[0, 0.05, 0]} s={[0.8, 0.08, 0.8]} color="#9aa3b8" line={2} /><Cyl p={[0, 1.5, 0]} rt={0.04} h={3} color="#c9ced8" line={2} /><Box p={[0, 3.0, 0]} s={[0.7, 0.05, 0.05]} color="#c9ced8" line={1} /><Box p={[0.3, 2.6, 0]} s={[0.3, 0.5, 0.12]} color="#bfe6ff" line={2} /></group>);

/* ---------- Copenhagen ---------- */
// gabled canal house (front faces +z). key art drawn once per colour
export const GableHouse: React.FC<{ p: V3; w: number; h: number; color: string; d?: number; seed?: number; lit?: number }> = ({ p, w, h, color, d = 5, seed = 1, lit = 0.5 }) => (
  <group position={p}>
    <Box p={[0, h / 2, 0]} s={[w, h, d]} color={color} />
    <Extrude p={[0, h, 0]} depth={d} color={color} pts={[[-w / 2, 0], [w / 2, 0], [w / 2, w * 0.18], [0, w * 0.62], [-w / 2, w * 0.18]]} />
    <Extrude p={[0, h + w * 0.05, 0]} depth={d + 0.3} color="#7a2a1a" pts={[[-w / 2 - 0.2, w * 0.13], [-w / 2, w * 0.18], [0, w * 0.62], [w / 2, w * 0.18], [w / 2 + 0.2, w * 0.13], [0, w * 0.68]]} />
    <SPlane k={"gh" + color + seed + w + h + lit} p={[0, h / 2 + w * 0.12, d / 2 + 0.02]} s={[w * 0.92, h + w * 0.3]} px={[Math.round(w * 40), Math.round((h + w * 0.3) * 40)]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); let n = seed * 31; const cols = Math.max(2, Math.round(W / 70)), rows = Math.max(2, Math.round(H / 95));
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { n = (n * 9301 + 49297) % 233280; const on = n / 233280 < lit; const x = (k + 0.5) * W / cols - 18, y = 30 + r * (H - 60) / rows; if (r === rows - 1 && k === Math.floor(cols / 2)) { c.fillStyle = "#3a2216"; c.fillRect(x - 4, y, 44, H - y); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x - 4, y, 44, H - y); continue; } c.fillStyle = on ? "#ffd770" : "#2a2f5a"; c.fillRect(x, y, 36, 52); c.strokeStyle = "#fffaf0"; c.lineWidth = 5; c.strokeRect(x, y, 36, 52); c.beginPath(); c.moveTo(x + 18, y); c.lineTo(x + 18, y + 52); c.moveTo(x, y + 26); c.lineTo(x + 36, y + 26); c.stroke(); }
    }} />
  </group>
);
export const Boat: React.FC<{ p: V3; yaw?: number; color?: string; bob?: number; mast?: boolean }> = ({ p, yaw = 0, color = "#e5233a", bob = 0, mast = true }) => (
  <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, yaw, bob * 0.3]}>
    <Extrude p={[0, 0.2, 0]} depth={1.5} color={color} pts={[[-2.2, 0.5], [2.6, 0.5], [2.0, -0.35], [-1.9, -0.35]]} />
    <Box p={[-0.3, 0.75, 0]} s={[1.6, 0.5, 1.2]} color="#fffaf0" line={2} />
    {mast ? <><Cyl p={[0.6, 2.4, 0]} rt={0.05} h={4} color="#8a5a32" line={2} /><Box p={[0.6, 3.0, 0]} s={[1.6, 0.05, 0.05]} color="#8a5a32" line={1} /></> : null}
  </group>
);
export const Bike: React.FC<{ p: V3; yaw?: number; color?: string }> = ({ p, yaw = 0, color = "#2f8cff" }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[-0.55, 0.55].map((x) => <Ring key={x} p={[x, 0.42, 0]} r={0.36} tube={0.035} color="#1b1b2a" />)}
    <Box p={[0, 0.62, 0]} s={[1.0, 0.06, 0.06]} rot={[0, 0, 0.2]} color={color} line={1} /><Box p={[-0.25, 0.52, 0]} s={[0.06, 0.5, 0.06]} rot={[0, 0, 0.3]} color={color} line={1} /><Box p={[0.45, 0.62, 0]} s={[0.06, 0.5, 0.06]} rot={[0, 0, -0.2]} color={color} line={1} />
    <Box p={[-0.32, 0.86, 0]} s={[0.28, 0.06, 0.14]} color="#1b1b2a" line={1} /><Box p={[0.5, 0.92, 0]} s={[0.06, 0.06, 0.5]} color="#1b1b2a" line={1} /><Box p={[0.62, 0.7, 0]} s={[0.3, 0.2, 0.3]} color="#c0643a" line={1} />
  </group>
);

/* ---------- lab ---------- */
export const Vial: React.FC<{ p: V3; s?: number; rot?: V3; liquid?: string; glow?: number; cap?: string }> = ({ p, s = 1, rot, liquid = "#5fd8ff", glow = 0, cap = "#2f6bff" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, -0.06, 0]} rt={0.078} h={0.36} color={liquid} line={2} />
    <mesh><cylinderGeometry args={[0.095, 0.095, 0.5, 16]} /><meshBasicMaterial color="#eaf8ff" transparent opacity={0.28} depthWrite={false} /></mesh>
    <Box p={[-0.05, 0.0, 0.07]} s={[0.018, 0.34, 0.01]} color="#ffffff" line={0} />
    <Cyl p={[0, 0.3, 0]} rt={0.11} h={0.12} color={cap} line={2} />
    {glow > 0 ? <GlowS p={[0, -0.05, 0.05]} r={0.4} color="rgba(120,220,255,1)" o={glow} /> : null}
  </group>
);
// upright lab freezer (front faces +z, hinge on the left edge, door swings toward -x/+z i.e. toward a person standing at the right)
export const Freezer: React.FC<{ p: V3; open: number; t: number; temp?: string; rows?: number; per?: number }> = ({ p, open, t, temp = "-196°C", rows = 4, per = 7 }) => {
  const W = 2.4, H = 4.0, D = 1.4;
  return (<group position={p}>
    <Box p={[0, H / 2, -D / 2]} s={[W, H, 0.12]} color="#c9d2e0" /><Box p={[-W / 2, H / 2, 0]} s={[0.12, H, D]} color="#d8dee8" /><Box p={[W / 2, H / 2, 0]} s={[0.12, H, D]} color="#d8dee8" />
    <Box p={[0, H - 0.06, 0]} s={[W, 0.12, D]} color="#d8dee8" /><Box p={[0, 0.06, 0]} s={[W, 0.12, D]} color="#d8dee8" />
    <Box p={[0, H / 2, -D / 2 + 0.08]} s={[W - 0.25, H - 0.25, 0.02]} color="#6f8cb8" line={1} />
    {Array.from({ length: rows }, (_, r) => { const y = 0.55 + r * (H - 0.8) / rows; return <React.Fragment key={r}>
      <Box p={[0, y, 0]} s={[W - 0.24, 0.06, D - 0.14]} color="#aeb8c8" line={2} />
      {Array.from({ length: per }, (_, i) => <Vial key={i} p={[-W / 2 + 0.32 + i * (W - 0.64) / (per - 1), y + 0.31, -0.15 + (i % 2) * 0.22]} s={1.05} cap={["#2f6bff", "#ff4fa0", "#2fd46a", "#ffc23a"][(r + i) % 4]} glow={0.07 + 0.05 * Math.sin(t * 2 + i + r)} />)}
    </React.Fragment>; })}
    {open > 0 ? <GlowS p={[0, H / 2, 0.2]} r={2.4} color="rgba(140,220,255,1)" o={0.16 * open} /> : null}
    {Array.from({ length: rows }, (_, r) => <Box key={"fr" + r} p={[0, 0.58 + r * (H - 0.8) / rows, D / 2 - 0.1]} s={[W - 0.26, 0.04, 0.05]} color="#f4fbff" line={1} />)}
    <group position={[-W / 2, 0, D / 2]} rotation={[0, -open * 1.9, 0]}>
      <Box p={[W / 2, H / 2, 0.08]} s={[W, H, 0.16]} color="#e8eef6" />
      <Box p={[W - 0.25, H * 0.52, 0.28]} s={[0.12, 1.2, 0.12]} color="#8a96b0" line={2} />
      <SPlane k={"frz" + temp} p={[W / 2, H * 0.82, 0.17]} s={[1.4, 0.5]} px={[280, 100]} draw={(c, W2, H2) => { c.fillStyle = "#0b1a2a"; c.fillRect(0, 0, W2, H2); c.fillStyle = "#5fd8ff"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(temp, W2 / 2, H2 / 2 + 3); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W2 - 8, H2 - 8); }} />
      <SPlane k="frzwarn" p={[W / 2, H * 0.4, 0.17]} s={[0.8, 0.8]} px={[160, 160]} draw={(c, W2, H2) => { c.fillStyle = "#ffc23a"; c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(W2 / 2, 12); c.lineTo(W2 - 10, H2 - 14); c.lineTo(10, H2 - 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; c.font = "900 80px Inter, Arial"; c.textAlign = "center"; c.fillText("❄", W2 / 2, H2 - 34); }} />
    </group>
  </group>);
};
// balance scale: pivot at (0, py, 0), beam half-length L, pans hang `rod` below the beam ends (pans stay level)
export const panPos = (ang: number, py: number, L: number, rod: number, side: -1 | 1): V3 => [side * L * Math.cos(ang), py + side * L * Math.sin(ang) - rod, 0];
export const Balance: React.FC<{ p: V3; ang: number; py?: number; L?: number; rod?: number }> = ({ p, ang, py = 3.6, L = 2.6, rod = 1.7 }) => (
  <group position={p}>
    <Cyl p={[0, 0.15, 0]} rt={1.0} rb={1.2} h={0.3} color="#ffc23a" /><Cyl p={[0, py / 2, 0]} rt={0.16} rb={0.22} h={py} color="#ffc23a" /><Ball p={[0, py + 0.35, 0]} r={0.22} color="#ffc23a" />
    <group position={[0, py, 0]} rotation={[0, 0, ang]}><Box p={[0, 0, 0]} s={[L * 2 + 0.2, 0.18, 0.18]} color="#ffc23a" /><Ball p={[0, 0, 0]} r={0.2} color="#e5a020" /></group>
    {[-1, 1].map((sd) => { const pp = panPos(ang, py, L, rod, sd as -1 | 1); return <React.Fragment key={sd}>
      {[-0.55, 0.55].map((dx) => <Cyl key={dx} p={[pp[0] + dx / 2, pp[1] + rod / 2, 0]} rt={0.02} h={Math.hypot(rod, 0.27)} rot={[0, 0, dx > 0 ? 0.16 : -0.16]} color="#c99a20" line={1} />)}
      <Cyl p={[pp[0], pp[1], 0]} rt={0.75} rb={0.55} h={0.16} color="#ffc23a" />
    </React.Fragment>; })}
  </group>
);
export const GoldBar: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (<group position={p} rotation={rot} scale={s}><Box p={[0, 0, 0]} s={[0.62, 0.2, 0.3]} color="#ffc928" line={2} /><Box p={[0, 0.12, 0]} s={[0.5, 0.05, 0.22]} color="#ffe27a" line={1} /></group>);
// cradle (bassinet with hood + rockers). line>0 = outlined (near rows), 0 = cheap meshes (far rows)
export const Cradle: React.FC<{ p: V3; yaw?: number; rock?: number; color?: string; line?: number; glow?: number; s?: number }> = ({ p, yaw = 0, rock = 0, color = "#f7f2e6", line = 2, glow = 0, s = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]} scale={s}>
    <group rotation={[0, 0, rock]}>
      {line > 0 ? <Box p={[0, 0.55, 0]} s={[1.3, 0.5, 0.75]} color={color} line={line} /> : <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.3, 0.5, 0.75]} /><meshToonMaterial color={color} gradientMap={ramp} /></mesh>}
      <mesh position={[-0.42, 0.8, 0]} rotation={[PI2, 0, 0]}><cylinderGeometry args={[0.4, 0.4, 0.76, 14, 1, true, -PI2, Math.PI]} /><meshToonMaterial color={color} gradientMap={ramp} side={THREE.DoubleSide} /></mesh>
      {line > 0 ? <Ring p={[-0.42, 0.8, 0.38]} r={0.4} tube={0.025} color={INK} arc={Math.PI} rot={[0, 0, 0]} /> : null}
      <mesh position={[0.18, 0.81, 0]}><boxGeometry args={[0.8, 0.05, 0.62]} /><meshBasicMaterial color="#ffffff" /></mesh>
      {[-0.3, 0.3].map((z) => <mesh key={z} position={[0, 0.16, z]}><boxGeometry args={[1.5, 0.08, 0.06]} /><meshToonMaterial color="#c0843a" gradientMap={ramp} /></mesh>)}
    </group>
    {glow > 0 ? <GlowS p={[0, 1.1, 0]} r={1.25} color="rgba(255,205,120,1)" o={glow} /> : null}
  </group>
);

// static-texture building (cheap version of extra.Building; windows drawn once per key)
export const BlockS: React.FC<{ p: V3; s: V3; color: string; face?: "+x" | "-x" | "+z"; seed?: number; lit?: number; trim?: string; on?: string; off?: string }> = ({ p, s, color, face = "+z", seed = 1, lit = 0.35, trim = "#2b2244", on = "#ffd770", off = "rgba(30,24,60,.75)" }) => {
  const [w, h, d] = s; const fw = face === "+z" ? w : d;
  const fp: V3 = face === "+z" ? [0, h / 2, d / 2 + 0.02] : face === "+x" ? [w / 2 + 0.02, h / 2, 0] : [-w / 2 - 0.02, h / 2, 0];
  const fr: V3 = face === "+z" ? [0, 0, 0] : face === "+x" ? [0, Math.PI / 2, 0] : [0, -Math.PI / 2, 0];
  return (<group position={p}>
    <Box p={[0, h / 2, 0]} s={s} color={color} /><Box p={[0, h + 0.2, 0]} s={[w + 0.3, 0.4, d + 0.3]} color={trim} line={3} />
    <SPlane k={`blk${seed}|${lit}|${fw}|${h}|${on}|${off}`} p={fp} rot={fr} s={[fw * 0.96, h * 0.96]} px={[Math.round(fw * 26), Math.round(h * 26)]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); const cw = 20, chh = 28; let n = seed * 17;
      for (let y = 24; y < H - 40; y += chh + 14) for (let x = 14; x < W - cw - 6; x += cw + 12) { n = (n * 9301 + 49297) % 233280; const o = n / 233280 < lit; c.fillStyle = o ? on : off; c.fillRect(x, y, cw, chh); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, y, cw, chh); }
    }} />
  </group>);
};

/* ---------- v6 props ---------- */
// big adjustable wrench, length L along local +y (handle at origin, jaw at the top)
export const Wrench: React.FC<{ p: V3; rot?: V3; L?: number; color?: string }> = ({ p, rot, L = 1.6, color = "#b8c2d6" }) => (
  <group position={p} rotation={rot}>
    <Box p={[0, L * 0.42, 0]} s={[0.16, L * 0.84, 0.08]} color={color} line={3} />
    <Box p={[0, L * 0.12, 0]} s={[0.2, L * 0.24, 0.1]} color="#e5233a" line={3} />
    <Extrude p={[0, L * 0.86, 0]} depth={0.1} color={color} pts={[[-0.24, -0.08], [0.24, -0.08], [0.26, 0.2], [0.1, 0.22], [0.1, 0.05], [-0.06, 0.05], [-0.06, 0.24], [-0.22, 0.2]]} />
    <Cyl p={[0.02, L * 0.8, 0.06]} rt={0.05} h={0.04} rot={[Math.PI / 2, 0, 0]} color="#8a96b0" line={1} />
  </group>
);
// desk lamp with warm glow; base at p
export const DeskLamp: React.FC<{ p: V3; color?: string; on?: number }> = ({ p, color = "#2f8c5a", on = 1 }) => (
  <group position={p}><Cyl p={[0, 0.03, 0]} rt={0.18} h={0.06} color={color} line={2} /><Box p={[0.05, 0.3, 0]} s={[0.05, 0.6, 0.05]} rot={[0, 0, -0.3]} color={color} line={2} /><Box p={[0.22, 0.6, 0]} s={[0.05, 0.4, 0.05]} rot={[0, 0, 1.0]} color={color} line={2} /><Cyl p={[0.4, 0.62, 0]} rt={0.06} rb={0.17} h={0.2} rot={[0, 0, -0.6]} color={color} line={2} />{on > 0 ? <GlowS p={[0.46, 0.5, 0.05]} r={0.7} color="rgba(255,220,140,1)" o={0.6 * on} /> : null}</group>
);
// hand caps drawn IN FRONT of a held prop so the grip reads (the puppet's own hands sit on the billboard plane behind the prop)
export const HandGrip: React.FC<{ h: number; tgt: [number, number]; dz?: number; flip?: boolean; sq?: number }> = ({ h, tgt, dz = 0.3, flip, sq = 0 }) => {
  const x = (flip ? -1 : 1) * tgt[0] * h * (1 - sq * 0.55), y = tgt[1] * h * (1 + sq);
  return <Ball p={[x, y, dz]} r={0.019 * h} s={[1.1, 1, 0.8]} color={INK} ink={0} />;
};
// bread loaf / baguette (long axis along local x)
export const Loaf: React.FC<{ p: V3; rot?: V3; L?: number }> = ({ p, rot, L = 1.0 }) => (
  <group position={p} rotation={rot}><Ball p={[0, 0, 0]} r={L / 2} s={[1, 0.34, 0.34]} color="#d99a4a" ink={0.035} />{[-0.25, -0.05, 0.15, 0.32].map((x) => <Box key={x} p={[x * L, L * 0.15, 0.06]} s={[0.05, 0.02, L * 0.18]} rot={[0, 0.6, 0]} color="#f4d29a" line={1} />)}</group>
);

/* ---------- v10: deterministic turbulent particles (motion.turbulentParticles) ----------
   kind spark = additive hot glows that arc + fall (welding, grinding); smoke / steam / dust = inked puffs that rise, curl, grow and fade. */
export const TurbulentFX: React.FC<{ p: V3; t: number; seed?: number; count?: number; kind?: "spark" | "smoke" | "steam" | "dust"; riseSpeed?: number; spread?: number; maxLife?: number; gravity?: number; size?: number; color?: string; o?: number; wind?: number }> = ({ p, t, seed = 1, count = 18, kind = "smoke", riseSpeed, spread, maxLife, gravity, size, color, o = 1, wind = 0 }) => {
  const spark = kind === "spark";
  const D = spark ? { rise: 1.6, spread: 3.2, life: 0.6, g: 9, size: 0.07, color: "rgba(255,226,130,1)" } : kind === "steam" ? { rise: 1.4, spread: 0.5, life: 1.6, g: 0, size: 0.22, color: "#f4f6fb" } : kind === "dust" ? { rise: 0.35, spread: 1.6, life: 1.2, g: 0, size: 0.2, color: "#d9c7a6" } : { rise: 1.2, spread: 0.6, life: 2.2, g: 0, size: 0.32, color: "#6c717c" };
  const ps = turbulentParticles(t, seed, count, { riseSpeed: riseSpeed ?? D.rise, spread: spread ?? D.spread, maxLife: maxLife ?? D.life, gravity: gravity ?? D.g, wind });
  return (<group position={p}>{ps.map((q) => spark
    ? <GlowS key={q.i} p={[q.x, q.y, q.z]} r={(size ?? D.size) * (2.2 - q.scale * 0.8)} color={color ?? D.color} o={q.opacity * o} />
    : <group key={q.i} position={[q.x, q.y, q.z]}><mesh><sphereGeometry args={[(size ?? D.size) * q.scale, 12, 9]} /><meshToonMaterial color={color ?? D.color} gradientMap={ramp} transparent opacity={q.opacity * o * 0.9} depthWrite={false} /></mesh></group>)}</group>);
};
