// v6 reusable props (first used in videos/MenVanishV6.tsx). Logged in rules/ACTION-LIBRARY.md.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Cyl, Ball, CanvasPlane, INK } from "./toon";
import { V3, lerp, clamp } from "./kit";
import { Ring, SPlane, GlowS } from "./extra2";

const PI = Math.PI;
const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- crack network over a sphere (pair with extra.Globe: same p / r / rotY / tilt) ----------
   k 0..1 = how far the cracks have spread; glow 0..1 = magma brightness inside the cracks. */
type Crack = { pts: [number, number][]; d0: number };
const crackNet = (seed: number, n: number): Crack[] => {
  const out: Crack[] = []; let s = seed * 13.7;
  for (let i = 0; i < n; i++) {
    let x = 120 + rnd(s++) * 780, y = 140 + rnd(s++) * 240, a = rnd(s++) * PI * 2; const pts: [number, number][] = [[x, y]];
    const len = 9 + Math.floor(rnd(s++) * 8);
    for (let j = 0; j < len; j++) { a += (rnd(s++) - 0.5) * 1.3; x += Math.cos(a) * 34; y += Math.sin(a) * 22; pts.push([x, y]); }
    out.push({ pts, d0: (i % 4) * 0.12 + rnd(s++) * 0.08 });
    // side branches
    for (let b = 0; b < 2; b++) { const at = 2 + Math.floor(rnd(s++) * (len - 3)); let [bx, by] = pts[at]; let ba = a + (rnd(s++) > 0.5 ? 1 : -1) * (0.9 + rnd(s++)); const bp: [number, number][] = [[bx, by]];
      for (let j = 0; j < 5; j++) { ba += (rnd(s++) - 0.5) * 1.1; bx += Math.cos(ba) * 26; by += Math.sin(ba) * 17; bp.push([bx, by]); }
      out.push({ pts: bp, d0: out[out.length - 1].d0 + 0.2 + at / len * 0.3 }); }
  }
  return out;
};
export const CrackShell: React.FC<{ p: V3; r: number; k: number; glow?: number; rotY?: number; tilt?: number; seed?: number; n?: number; seal?: number }> = ({ p, r, k, glow = 1, rotY = 0, tilt = 0.25, seed = 3, n = 7, seal = 0 }) => {
  const net = useMemo(() => crackNet(seed, n), [seed, n]);
  const { cv, tex } = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return { cv, tex }; }, []);
  const c = cv.getContext("2d")!; c.clearRect(0, 0, 1024, 512); c.lineCap = "round"; c.lineJoin = "round";
  const path = (cr: Crack) => { const u = clamp((k - cr.d0) / 0.45); if (u <= 0) return false; const m = u * (cr.pts.length - 1); c.beginPath(); c.moveTo(cr.pts[0][0], cr.pts[0][1]); for (let i = 1; i <= Math.floor(m); i++) c.lineTo(cr.pts[i][0], cr.pts[i][1]); const i0 = Math.floor(m); if (i0 < cr.pts.length - 1) { const a = cr.pts[i0], b = cr.pts[i0 + 1], f = m - i0; c.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); } return true; };
  for (const cr of net) { if (!path(cr)) continue; c.strokeStyle = INK; c.lineWidth = 18 * (1 - seal * 0.6); c.stroke(); }
  for (const cr of net) { if (!path(cr)) continue; c.strokeStyle = `rgba(255,${Math.round(120 + 80 * glow)},40,${0.35 + 0.65 * glow})`; c.lineWidth = 8 * (1 - seal * 0.7); c.stroke(); }
  if (seal > 0) for (const cr of net) { if (!path(cr)) continue; c.strokeStyle = `rgba(255,255,255,${seal * 0.9})`; c.lineWidth = 4; c.setLineDash([10, 12]); c.stroke(); c.setLineDash([]); }
  tex.needsUpdate = true;
  return (<group position={p} rotation={[tilt * 0.3, 0, tilt]}>
    <mesh rotation={[0, rotY, 0]}><sphereGeometry args={[r * 1.006, 64, 40]} /><meshBasicMaterial map={tex} transparent alphaTest={0.05} depthWrite={false} /></mesh>
  </group>);
};

/* ---------- LED destination / clock sign (amber dot-matrix look) ---------- */
export const LEDSign: React.FC<{ p: V3; s: [number, number]; text: string; sub?: string; rot?: V3; color?: string; blink?: boolean }> = ({ p, s, text, sub, rot, color = "#ffb020", blink }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 260), Math.round(s[1] * 260)]} frame="#1b1b2a" draw={(c, W, H) => {
    c.fillStyle = "#120c08"; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,170,40,.06)"; for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) c.fillRect(x, y, 4, 4);
    c.shadowColor = color; c.shadowBlur = 18; c.fillStyle = blink ? "#fff1c8" : color; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `900 ${Math.round(H * (sub ? 0.5 : 0.66))}px "Courier New", monospace`; c.fillText(text, W / 2, H * (sub ? 0.38 : 0.52));
    if (sub) { c.font = `800 ${Math.round(H * 0.2)}px "Courier New", monospace`; c.fillText(sub, W / 2, H * 0.8); }
    c.shadowBlur = 0;
  }} />
);

/* ---------- grab strap hanging from a rail (subway / bus). ang = swing about the rail (x axis), side = sideways swing ---------- */
// world position of the ring centre (matches GrabStrap: ring hangs L + 0.12 below the rail point)
export const strapRing = (top: V3, L: number, ang: number, side = 0): V3 => { const d = L + 0.12; return [top[0] - Math.sin(side) * d, top[1] - Math.cos(side) * Math.cos(ang) * d, top[2] - Math.cos(side) * Math.sin(ang) * d]; };
export const GrabStrap: React.FC<{ top: V3; L?: number; ang?: number; side?: number; color?: string }> = ({ top, L = 0.75, ang = 0, side = 0, color = "#f4f1e6" }) => (
  <group position={top} rotation={[ang, 0, -side]}>
    <Box p={[0, -L / 2, 0]} s={[0.06, L, 0.12]} color="#2b3350" line={2} />
    <group position={[0, -L - 0.12, 0]}><Ring p={[0, 0, 0]} r={0.15} tube={0.035} color={color} /></group>
  </group>
);
// swing of a released strap: decaying pendulum (rad)
export const swing = (t: number, t0: number, a0 = 0.45, w = 5.2, damp = 1.1) => t < t0 ? 0 : a0 * Math.exp(-(t - t0) * damp) * Math.sin((t - t0) * w);

/* ---------- split-flap staff board: cols x rows name tiles flipping from ON (green) to OFF (red) in a diagonal wave ---------- */
export const FlapBoard: React.FC<{ p: V3; s: [number, number]; cols: number; rows: number; k: number; title: string; count: string; onTxt?: string; offTxt?: string; rot?: V3 }> = ({ p, s, cols, rows, k, title, count, onTxt = "ON DUTY", offTxt = "ABSENT", rot }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 100), Math.round(s[1] * 100)]} frame="#1b1b2a" draw={(c, W, H) => {
    c.fillStyle = "#11151f"; c.fillRect(0, 0, W, H); const top = H * 0.16;
    c.fillStyle = "#fffaf0"; c.font = `900 ${Math.round(top * 0.42)}px Inter, Arial`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(title, W * 0.03, top * 0.5);
    c.fillStyle = "#ff3b3b"; c.textAlign = "right"; c.font = `900 ${Math.round(top * 0.62)}px Inter, Arial`; c.fillText(count, W * 0.97, top * 0.52);
    const gx = W * 0.02, gw = (W - gx * 2) / cols, gh = (H - top - gx) / rows;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const d = (q / cols + r / rows) / 2, u = clamp((k - d * 0.8) / 0.2), flip = Math.abs(Math.cos(u * PI)), off = u > 0.5;
      const x = gx + q * gw + 3, y = top + r * gh + 3, w = gw - 6, h = gh - 6, fh = h * flip;
      c.fillStyle = off ? "#3a0d12" : "#0d2a1a"; c.fillRect(x, y + (h - fh) / 2, w, fh);
      c.strokeStyle = "#000"; c.lineWidth = 2; c.strokeRect(x, y + (h - fh) / 2, w, fh);
      if (flip > 0.35) { const n = (r * 7 + q * 13) % 26; c.fillStyle = off ? "#ff4a4a" : "#4dff9a"; c.font = `800 ${Math.round(h * 0.34)}px Inter, Arial`; c.textAlign = "left";
        c.fillText(`DR. ${String.fromCharCode(65 + n)}. ${["HANSEN", "OKAFOR", "SILVA", "KUMAR", "MÜLLER", "COHEN", "TANAKA", "BROWN", "NOVAK", "ROSSI"][(r * 3 + q) % 10]}`, x + w * 0.05, y + h * 0.36);
        c.font = `900 ${Math.round(h * 0.3)}px Inter, Arial`; c.fillText(off ? offTxt : onTxt, x + w * 0.05, y + h * 0.75); }
    }
  }} />
);

/* ---------- 3D hats sized for a PERSON_H (3.75) head; origin = bottom centre of the hat ---------- */
export const Hat3D: React.FC<{ kind: "pilot" | "hard" | "surg"; p: V3; rot?: V3; s?: number; color?: string }> = ({ kind, p, rot, s = 1, color }) => (
  <group position={p} rotation={rot} scale={s}>
    {kind === "hard" ? <><Ball p={[0, 0.05, 0]} r={0.5} s={[1, 0.72, 0.95]} color={color ?? "#ffd23a"} ink={0.04} /><Box p={[0, 0.04, 0]} s={[1.25, 0.07, 1.05]} color={color ?? "#ffd23a"} line={2} /><Box p={[0, 0.3, 0]} s={[0.14, 0.12, 0.9]} color="#f2b81a" line={1} /></> : null}
    {kind === "pilot" ? <><Cyl p={[0, 0.2, 0]} rt={0.56} rb={0.46} h={0.36} color={color ?? "#1d2f66"} line={2} /><Box p={[0, 0.05, 0.38]} s={[0.8, 0.06, 0.4]} rot={[0.25, 0, 0]} color="#111522" line={2} /><Box p={[0, 0.2, 0.47]} s={[0.24, 0.14, 0.03]} color="#ffc23a" line={1} /></> : null}
    {kind === "surg" ? <><Ball p={[0, 0.02, 0]} r={0.5} s={[1.05, 0.62, 1]} color={color ?? "#2fbfa0"} ink={0.035} /><Box p={[0, 0.02, 0]} s={[1.08, 0.12, 1.0]} color={color ?? "#2fbfa0"} line={2} /></> : null}
  </group>
);

/* ---------- vault: round door (hinge on its left edge, open 0..1 swings 105° toward +z), pedestal, glass dome ---------- */
export const VaultDoor: React.FC<{ p: V3; r?: number; open: number; spin?: number }> = ({ p, r = 2.6, open, spin = 0 }) => (
  <group position={p}>
    <Ring p={[0, r, 0.05]} r={r + 0.2} tube={0.28} color="#8a96b0" />
    <group position={[-r, r, 0.35]} rotation={[0, -open * 1.85, 0]}>
      <group position={[r, 0, 0]}>
        <Cyl p={[0, 0, 0]} rt={r} h={0.7} rot={[PI / 2, 0, 0]} color="#b8c2d6" />
        <Cyl p={[0, 0, 0.38]} rt={r * 0.74} h={0.08} rot={[PI / 2, 0, 0]} color="#a3aec4" line={2} />
        {Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return <Ball key={i} p={[Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 0.38]} r={0.09} color="#e8eef8" ink={0.025} />; })}
        <group position={[0, 0, 0.5]} rotation={[0, 0, spin]}>{[0, 1, 2].map((i) => <Box key={i} p={[0, 0, 0]} s={[r * 1.0, 0.12, 0.1]} rot={[0, 0, i * PI / 3]} color="#ffc23a" line={2} />)}<Cyl p={[0, 0, 0]} rt={0.28} h={0.2} rot={[PI / 2, 0, 0]} color="#ffc23a" line={2} /></group>
      </group>
    </group>
  </group>
);
export const Pedestal: React.FC<{ p: V3; h?: number; color?: string; top?: string }> = ({ p, h = 1.5, color = "#2b2244", top = "#ffc23a" }) => (
  <group position={p}><Box p={[0, 0.12, 0]} s={[1.3, 0.24, 1.3]} color={color} line={3} /><Box p={[0, h / 2, 0]} s={[0.85, h - 0.3, 0.85]} color={color} line={3} /><Box p={[0, h - 0.08, 0]} s={[1.15, 0.16, 1.15]} color={top} line={3} /></group>
);
export const GlassDome: React.FC<{ p: V3; r?: number; h?: number }> = ({ p, r = 0.5, h = 0.8 }) => (
  <group position={p}>
    <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[r, r, h, 28, 1, true]} /><meshBasicMaterial color="#dff4ff" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, h, 0]}><sphereGeometry args={[r, 28, 14, 0, PI * 2, 0, PI / 2]} /><meshBasicMaterial color="#dff4ff" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <Ring p={[0, 0.02, 0]} r={r} tube={0.025} color={INK} rot={[PI / 2, 0, 0]} /><Ring p={[0, h, 0]} r={r} tube={0.012} color="#ffffff" rot={[PI / 2, 0, 0]} />
    <Box p={[-r * 0.55, h * 0.75, r * 0.84]} s={[0.04, h * 0.6, 0.01]} color="#ffffff" line={0} />
  </group>
);

/* ---------- growing branch: base at p, direction (yaw, pitch from vertical), length L, grow 0..1 ---------- */
export const branchTip = (p: V3, L: number, yaw: number, pitch: number, g = 1): V3 => [p[0] + Math.sin(pitch) * Math.cos(yaw) * L * g, p[1] + Math.cos(pitch) * L * g, p[2] - Math.sin(pitch) * Math.sin(yaw) * L * g];
export const Branch: React.FC<{ p: V3; L: number; r: number; yaw: number; pitch: number; g: number; color?: string }> = ({ p, L, r, yaw, pitch, g, color = "#ffcf6a" }) => g <= 0.01 ? null : (
  <group position={p} rotation={[0, yaw, 0]}><group rotation={[0, 0, -pitch]}>
    <Cyl p={[0, L * g / 2, 0]} rt={r * 0.62} rb={r} h={L * g} color={color} line={2} />
  </group></group>
);

/* ---------- power: substation transformer bank + highway gantry sign ---------- */
export const Substation: React.FC<{ p: V3; dead?: number; label?: string }> = ({ p, dead = 0, label = "GRID 7" }) => (
  <group position={p}>
    <Box p={[0, 0.15, 0]} s={[7, 0.3, 4.4]} color="#9aa0b0" line={3} />
    {[-2.2, 0, 2.2].map((x, i) => <group key={i} position={[x, 0.3, 0]}>
      <Box p={[0, 1.1, 0]} s={[1.5, 2.2, 1.6]} color={dead > 0.5 ? "#5a6478" : "#7a8aa8"} />
      {[-0.5, -0.25, 0, 0.25, 0.5].map((z) => <Box key={z} p={[0.82, 1.1, z]} s={[0.14, 1.8, 0.06]} color="#5a6478" line={1} />)}
      {[-0.45, 0, 0.45].map((z) => <group key={z} position={[0, 2.2, z]}><Cyl p={[0, 0.45, 0]} rt={0.1} h={0.9} color="#e8eef8" line={2} />{[0.15, 0.4, 0.65].map((y) => <Cyl key={y} p={[0, y, 0]} rt={0.2} h={0.06} color="#c84a3a" line={1} />)}</group>)}
    </group>)}
    <Box p={[-3.7, 1.4, 0]} s={[0.12, 2.8, 4.4]} color="#c9ced8" line={2} /><Box p={[3.7, 1.4, 0]} s={[0.12, 2.8, 4.4]} color="#c9ced8" line={2} />
    <SPlane k={"sub" + label} p={[0, 0.9, 2.25]} s={[2.4, 0.6]} px={[240, 60]} draw={(c, W, H) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); c.fillStyle = INK; c.font = "900 36px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("⚡ " + label, W / 2, H / 2 + 2); }} />
  </group>
);
export const Gantry: React.FC<{ p: V3; w: number; h?: number; text: string; sub?: string }> = ({ p, w, h = 6.2, text, sub = "" }) => (
  <group position={p}>
    {[-w / 2, w / 2].map((x) => <Box key={x} p={[x, h / 2, 0]} s={[0.3, h, 0.3]} color="#9aa3b8" line={2} />)}
    <Box p={[0, h, 0]} s={[w, 0.25, 0.4]} color="#9aa3b8" line={2} />
    <SPlane k={"gan" + text + sub} p={[w * 0.18, h - 0.9, 0.22]} s={[4.2, 1.5]} px={[420, 150]} draw={(c, W, H) => { c.fillStyle = "#11804a"; c.fillRect(0, 0, W, H); c.strokeStyle = "#fff"; c.lineWidth = 6; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = "#fff"; c.font = "900 58px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W / 2, H * 0.4); c.font = "800 34px Inter, Arial"; c.fillText(sub, W / 2, H * 0.74); }} />
  </group>
);
export { GlowS };
