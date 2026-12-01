import React from "react";
import * as THREE from "three";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK, ToonMesh, RBox, INK9 } from "./toon";
import { useMemo } from "react";
import { V3 } from "./kit";

export const Floor: React.FC<{ kind: "plank" | "tile" | "carpet" | "marble"; a: string; b: string; w?: number; d?: number; unit?: number }> = ({ kind, a, b, w = 24, d = 24, unit = 2.2 }) => (
  <Surface p={[0, 0, -2]} s={[w, d]} rot={[-Math.PI / 2, 0, 0]} kind={kind} a={a} b={b} unit={unit} />
);

// Back wall with a real doorway hole (so characters can walk THROUGH it). Wall spans x:[-W/2,W/2], y:[0,9].
export const WallDoor: React.FC<{ z: number; W: number; kind: "brick" | "wood" | "plain"; a: string; b: string; door?: { x: number; w: number; h: number }; unit?: number; base?: string }> = ({ z, W, kind, a, b, door, unit = 1.6, base }) => {
  const H = 9;
  const pieces: [number, number, number, number][] = [];
  if (!door) pieces.push([-W / 2, W / 2, 0, H]); else {
    const l = door.x - door.w / 2 - 0.25, r = door.x + door.w / 2 + 0.25;
    pieces.push([-W / 2, l, 0, H], [r, W / 2, 0, H], [l, r, door.h + 0.3, H]);
  }
  return (<>
    {pieces.map(([x0, x1, y0, y1], i) => <Surface key={i} p={[(x0 + x1) / 2, (y0 + y1) / 2, z]} s={[x1 - x0, y1 - y0]} kind={kind} a={a} b={b} unit={unit} />)}
    {base ? pieces.slice(0, door ? 2 : 1).map(([x0, x1], i) => <Box key={"b" + i} p={[(x0 + x1) / 2, 0.22, z + 0.06]} s={[x1 - x0, 0.44, 0.12]} color={base} line={3} />) : null}
  </>);
};

export const SideWall: React.FC<{ x: number; kind: "brick" | "wood" | "plain"; a: string; b: string; d?: number; unit?: number }> = ({ x, kind, a, b, d = 24, unit = 1.6 }) => (
  <Surface p={[x, 4.5, -2]} s={[d, 9]} rot={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} kind={kind} a={a} b={b} unit={unit} />
);

export const Glow: React.FC<{ p: V3; r: number; color: string; o?: number }> = ({ p, r, color, o = 0.6 }) => (
  <CanvasPlane p={p} s={[r * 2, r * 2]} px={[128, 128]} face additive draw={(c, W, H) => { c.clearRect(0, 0, W, H); const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); c.globalAlpha = o; c.fillStyle = g; c.fillRect(0, 0, W, H); }} />
);
export const Shaft: React.FC<{ p: V3; s: [number, number]; rot?: V3; color?: string; o?: number }> = ({ p, s, rot, color = "255,236,150", o = 0.28 }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[64, 256]} additive draw={(c, W, H) => { c.clearRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(${color},${o})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); const g2 = c.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, "rgba(0,0,0,1)"); g2.addColorStop(0.5, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,1)"); c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.7; c.fillStyle = g2; c.fillRect(0, 0, W, H); }} />
);

export const Plant: React.FC<{ p: V3; s?: number; pot?: string }> = ({ p, s = 1, pot = "#c0643a" }) => (
  <group position={p} scale={s}><Cyl p={[0, 0.35, 0]} rt={0.42} rb={0.3} h={0.7} color={pot} />
    <Ball p={[0, 1.15, 0]} r={0.55} color="#35b060" s={[1, 1.15, 1]} /><Ball p={[-0.38, 0.95, 0.12]} r={0.38} color="#43c46e" /><Ball p={[0.4, 1.0, -0.1]} r={0.4} color="#2c9c54" /><Ball p={[0.05, 1.55, 0.05]} r={0.32} color="#4ed17c" /></group>
);
export const Shelf: React.FC<{ p: V3; w?: number; rows?: number; seed?: number; wood?: string }> = ({ p, w = 3, rows = 4, seed = 1, wood = "#7a4a2a" }) => {
  const cols = ["#d94a4a", "#3a6fd8", "#e5b43a", "#2f9e6a", "#7a54d6", "#e0743a", "#f2f2f2", "#2b3350"];
  return (<group position={p}>
    <Box p={[0, rows * 0.55, 0]} s={[w, rows * 1.1 + 0.15, 0.7]} color={wood} />
    {Array.from({ length: rows }, (_, r) => { let x = -w / 2 + 0.2, i = 0; const items: React.ReactNode[] = []; while (x < w / 2 - 0.35) { const bw = 0.13 + ((seed * 7 + r * 13 + i * 5) % 5) * 0.035, bh = 0.62 + ((seed * 3 + r * 11 + i * 7) % 4) * 0.11; items.push(<Box key={i} p={[x + bw / 2, r * 1.1 + 0.15 + bh / 2 + 0.07, 0.16]} s={[bw, bh, 0.45]} color={cols[(seed + r * 3 + i) % cols.length]} line={2} />); x += bw + 0.015; i++; } return <React.Fragment key={r}>{items}</React.Fragment>; })}
  </group>);
};
export const Frame: React.FC<{ p: V3; s: [number, number]; art?: number; rot?: V3 }> = ({ p, s, art = 0, rot }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 200), Math.round(s[1] * 200)]} frame="#e8c06a" draw={(c, W, H) => {
    const pal = [["#8ed0ff", "#ffd36a", "#3a9e6a"], ["#ffb38a", "#7a54d6", "#2b3350"], ["#bfe9ff", "#e5483f", "#1d2f66"]][art % 3];
    c.fillStyle = pal[0]; c.fillRect(0, 0, W, H); c.fillStyle = pal[1]; c.beginPath(); c.arc(W * 0.7, H * 0.3, H * 0.16, 0, 7); c.fill(); c.fillStyle = pal[2]; c.beginPath(); c.moveTo(0, H); c.lineTo(W * 0.35, H * 0.4); c.lineTo(W * 0.62, H * 0.75); c.lineTo(W * 0.82, H * 0.55); c.lineTo(W, H); c.fill();
  }} />
);
export const WindowCity: React.FC<{ p: V3; s: [number, number]; dusk?: boolean }> = ({ p, s, dusk }) => (
  <CanvasPlane p={p} s={s} px={[Math.round(s[0] * 160), Math.round(s[1] * 160)]} frame="#2b3350" draw={(c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dusk ? "#2a2f7a" : "#4aa8ff"); g.addColorStop(1, dusk ? "#ff9a5a" : "#cfeaff"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const bw = W / 8, bh = H * (0.35 + ((i * 37) % 50) / 100), x = i * bw * 0.95 - 10; c.fillStyle = dusk ? "#141a46" : "#5d7fc4"; c.fillRect(x, H - bh, bw, bh); c.fillStyle = dusk ? "#ffd36a" : "#dff0ff"; for (let yy = H - bh + 10; yy < H - 8; yy += 18) for (let xx = x + 6; xx < x + bw - 8; xx += 14) if (((xx * 7 + yy * 3) | 0) % 5 > 1) c.fillRect(xx, yy, 6, 8); }
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();
  }} />
);
export const Lamp: React.FC<{ p: V3; h?: number; color?: string }> = ({ p, h = 2.6, color = "#ffe9a8" }) => (
  <group position={p}><Cyl p={[0, 0.08, 0]} rt={0.35} h={0.16} color="#2b3350" /><Cyl p={[0, h / 2, 0]} rt={0.05} h={h} color="#8c92a8" line={2} /><Cyl p={[0, h + 0.1, 0]} rt={0.3} rb={0.5} h={0.6} color={color} /></group>
);
export const Monitor: React.FC<{ p: V3; rot?: V3; s?: number; screen?: string }> = ({ p, rot, s = 1, screen = "#1c2a5a" }) => (
  <group position={p} rotation={rot} scale={s}><Box p={[0, 0.07, 0]} s={[0.5, 0.06, 0.4]} color="#2b3350" line={2} /><Box p={[0, 0.3, 0]} s={[0.1, 0.4, 0.1]} color="#2b3350" line={2} /><Box p={[0, 0.78, 0]} s={[1.2, 0.74, 0.08]} color="#1b1f33" line={3} /><Box p={[0, 0.78, 0.05]} s={[1.08, 0.62, 0.02]} color={screen} line={1} /></group>
);
export const Chair: React.FC<{ p: V3; rotY?: number; color?: string }> = ({ p, rotY = 0, color = "#3b4a8a" }) => (
  <group position={p} rotation={[0, rotY, 0]}><Cyl p={[0, 0.35, 0]} rt={0.06} h={0.7} color="#2b3350" line={2} /><Box p={[0, 0.78, 0]} s={[1.0, 0.18, 1.0]} color={color} /><Box p={[0, 1.4, -0.45]} s={[1.0, 1.1, 0.14]} color={color} /><Box p={[0, 0.05, 0]} s={[0.9, 0.08, 0.9]} color="#2b3350" line={2} /></group>
);
export const Cooler: React.FC<{ p: V3 }> = ({ p }) => (<group position={p}><Cyl p={[0, 0.7, 0]} rt={0.4} h={1.4} color="#e8eef8" /><Cyl p={[0, 1.8, 0]} rt={0.32} h={0.9} color="#7ec8ff" /><Box p={[0, 1.1, 0.4]} s={[0.2, 0.12, 0.1]} color="#e23b3b" line={2} /></group>);
export const Cabinet: React.FC<{ p: V3; w?: number; h?: number; color?: string }> = ({ p, w = 1.6, h = 2.2, color = "#8a96b8" }) => (<group position={p}><Box p={[0, h / 2, 0]} s={[w, h, 0.9]} color={color} />{[0.3, 0.55, 0.8].map((k) => <Box key={k} p={[0, h * k, 0.47]} s={[w - 0.2, 0.04, 0.04]} color={INK} line={2} />)}{[0.18, 0.42, 0.68].map((k) => <Box key={k} p={[0, h * k, 0.5]} s={[0.3, 0.07, 0.07]} color="#d8d8e0" line={2} />)}</group>);
export const Rug: React.FC<{ p: V3; s: [number, number]; a: string; b: string }> = ({ p, s, a, b }) => (
  <CanvasPlane p={[p[0], p[1] + 0.02, p[2]]} s={s} rot={[-Math.PI / 2, 0, 0]} px={[256, Math.round(256 * s[1] / s[0])]} draw={(c, W, H) => { c.fillStyle = a; c.fillRect(0, 0, W, H); c.strokeStyle = b; c.lineWidth = 14; c.strokeRect(18, 18, W - 36, H - 36); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); c.strokeStyle = b; c.lineWidth = 5; c.strokeRect(46, 46, W - 92, H - 92); }} />
);
export const Dust: React.FC<{ t: number; n?: number; area: [number, number, number]; color?: string; fall?: boolean }> = ({ t, n = 14, area, color = "rgba(255,240,200,.9)", fall }) => (
  <>{Array.from({ length: n }, (_, i) => { const u = (t * (fall ? 0.5 : 0.07) + i * 0.137) % 1; return <Glow key={i} p={[Math.sin(i * 12.9) * area[0], fall ? area[1] * (1 - u) : area[1] * (0.3 + ((i * 0.37) % 1) * 0.7) + Math.sin(t + i) * 0.1, -1 + Math.cos(i * 7.7) * area[2]]} r={fall ? 0.09 : 0.06} color={color} o={0.8} />; })}</>
);

/* =====================================================================================================
   v9 PROPS: handheld smartphone (POV / over-the-shoulder phone beats) + WORKSHOP MICRO-CLUTTER.
   Static art is drawn once (pTex cache); only the phone screen redraws per frame (CanvasPlane) when it animates.
   Real scale for PERSON_H 3.75 (≈1.93 units per metre). All inked (Box/Cyl/RBox/ToonMesh).
   ===================================================================================================== */
const pCache = new Map<string, THREE.CanvasTexture>();
const pTex = (key: string, px: [number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => { const hit = pCache.get(key); if (hit) return hit; const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; draw(cv.getContext("2d")!, px[0], px[1]); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pCache.set(key, t); return t; };
const TexP: React.FC<{ k: string; p: V3; s: [number, number]; rot?: V3; px?: [number, number]; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; alpha?: boolean }> = ({ k, p, s, rot, px = [256, 256], draw, alpha }) => (
  <mesh position={p} rotation={rot} userData={{ noInk: true }}><planeGeometry args={s} /><meshBasicMaterial map={pTex(k, px, draw)} transparent={alpha} alphaTest={alpha ? 0.02 : 0} /></mesh>
);
const torusG = new Map<string, THREE.BufferGeometry>();
const torus = (r: number, tube: number, arc = Math.PI * 2) => { const k = [r, tube, arc].join(","); let g = torusG.get(k); if (!g) { g = new THREE.TorusGeometry(r, tube, 10, 36, arc); torusG.set(k, g); } return g; };
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

/* ---------- smartphone ---------- */
export type PhoneNotif = { app: string; title: string; body?: string; color?: string; at?: number /* seconds: slides in at t = at */ };
export type PhoneUI = "lock" | "notifs" | "chat" | "call" | "map";
// screen faces +z of the phone group. s = 1 -> real size (0.3 x 0.145). Pass t to animate notifications (at) / call timer.
export const Smartphone: React.FC<{ p: V3; rot?: V3; s?: number; t?: number; ui?: PhoneUI; notifs?: PhoneNotif[]; time?: string; caller?: string; draw?: (c: CanvasRenderingContext2D, W: number, H: number, t: number) => void; color?: string; glow?: number; on?: number }> = ({ p, rot, s = 1, t = 0, ui = "lock", notifs = [], time = "9:41", caller = "BOSS", draw, color = "#1e1d24", glow = 0.35, on = 1 }) => {
  const W = 0.145, H = 0.3, D = 0.016;
  const drawScreen = (c: CanvasRenderingContext2D, w: number, h: number) => {
    if (on <= 0) { c.fillStyle = "#0c0c10"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.08)"; c.save(); c.rotate(-0.5); c.fillRect(40, 120, 60, 900); c.restore(); return; }
    const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, ui === "call" ? "#1b5e3a" : "#3a4fd8"); bg.addColorStop(1, ui === "call" ? "#0e2a1c" : "#b04ad8"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.font = "800 22px Inter, Arial"; c.textAlign = "left"; c.fillText(time, 26, 36); c.textAlign = "right"; c.fillText("5G", w - 70, 36); rr(c, w - 60, 20, 36, 18, 5); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.stroke(); c.fillRect(w - 57, 23, 24, 12);
    c.fillStyle = "#0c0c10"; rr(c, w / 2 - 50, 12, 100, 28, 14); c.fill(); // camera island
    if (draw) { draw(c, w, h, t); return; }
    c.textAlign = "center"; c.fillStyle = "#fff";
    if (ui === "lock" || ui === "notifs") { c.font = "900 104px Inter, Arial"; c.fillText(time, w / 2, 190); c.font = "700 24px Inter, Arial"; c.fillText("Tuesday 1 December", w / 2, 92); }
    if (ui === "map") { c.fillStyle = "#e9efe0"; c.fillRect(0, 60, w, h - 60); c.strokeStyle = "#ffffff"; c.lineWidth = 22; for (const [x0, y0, x1, y1] of [[0, 300, w, 260], [120, 60, 200, h], [0, 560, w, 640]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.strokeStyle = "#2f6bff"; c.lineWidth = 10; c.beginPath(); c.moveTo(160, h - 80); c.lineTo(170, 420); c.lineTo(260, 290); c.stroke(); c.fillStyle = "#e5233a"; c.beginPath(); c.arc(262, 280, 18, 0, 7); c.fill(); return; }
    if (ui === "call") { c.font = "700 26px Inter, Arial"; c.fillText("incoming call", w / 2, 150); c.font = "900 54px Inter, Arial"; c.fillText(caller, w / 2, 220); c.fillStyle = "#e5233a"; c.beginPath(); c.arc(w * 0.28, h - 120, 40, 0, 7); c.fill(); c.fillStyle = "#31d46a"; c.beginPath(); c.arc(w * 0.72, h - 120 - Math.abs(Math.sin(t * 6)) * 10, 40, 0, 7); c.fill(); return; }
    if (ui === "chat") { let y = 110; notifs.forEach((n, i) => { if (n.at !== undefined && t < n.at) return; const k = n.at === undefined ? 1 : Math.min(1, (t - n.at) / 0.25), me = i % 2 === 1; c.globalAlpha = k; c.fillStyle = me ? "#2f6bff" : "#ffffff"; const bw = w * 0.66; rr(c, me ? w - bw - 20 : 20, y + (1 - k) * 30, bw, 80, 22); c.fill(); c.fillStyle = me ? "#fff" : "#1e1714"; c.font = "700 22px Inter, Arial"; c.textAlign = "left"; c.fillText(n.title, (me ? w - bw - 20 : 20) + 18, y + 48 + (1 - k) * 30); c.globalAlpha = 1; y += 100; }); return; }
    let y = 250; notifs.forEach((n) => { if (n.at !== undefined && t < n.at) return; const k = n.at === undefined ? 1 : Math.min(1, (t - n.at) / 0.25), dy = (1 - k) * -60;
      c.globalAlpha = 0.25 + 0.75 * k; c.fillStyle = "rgba(255,255,255,.92)"; rr(c, 16, y + dy, w - 32, 110, 24); c.fill(); c.fillStyle = n.color ?? "#e5233a"; rr(c, 32, y + dy + 22, 52, 52, 14); c.fill();
      c.fillStyle = "#fff"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.fillText(n.app.slice(0, 1).toUpperCase(), 58, y + dy + 58);
      c.textAlign = "left"; c.fillStyle = "#1e1714"; c.font = "900 24px Inter, Arial"; c.fillText(n.title, 100, y + dy + 46); c.fillStyle = "#4a4560"; c.font = "600 20px Inter, Arial"; c.fillText(n.body ?? n.app, 100, y + dy + 78); c.globalAlpha = 1; y += 124; });
  };
  const animated = t > 0 && (notifs.some((n) => n.at !== undefined) || ui === "call" || !!draw);
  return (<group position={p} rotation={rot} scale={s}>
    <RBox p={[0, 0, 0]} s={[W, H, D]} r={0.02} color={color} line={2.5} />
    <RBox p={[0.035, 0.11, -D / 2 - 0.003]} s={[0.05, 0.05, 0.006]} r={0.012} color="#2b2d36" line={1.5} />
    {[0.06, 0.02].map((y) => <Box key={y} p={[W / 2 + 0.002, y, 0]} s={[0.006, 0.03, 0.008]} color="#3a3d4a" line={1} />)}
    {animated ? <CanvasPlane p={[0, 0, D / 2 + 0.001]} s={[W - 0.012, H - 0.014]} px={[360, 740]} draw={(c, w, h) => drawScreen(c, w, h)} />
      : <mesh position={[0, 0, D / 2 + 0.001]} userData={{ noInk: true }}><planeGeometry args={[W - 0.012, H - 0.014]} /><meshBasicMaterial map={pTex("phone|" + ui + time + caller + on + JSON.stringify(notifs), [360, 740], (c, w, h) => drawScreen(c, w, h))} /></mesh>}
    {glow > 0 && on > 0 ? <mesh position={[0, 0, D / 2 + 0.004]} userData={{ noInk: true }}><planeGeometry args={[W * 2.6, H * 1.8]} /><meshBasicMaterial map={pTex("phoneglow", [128, 128], (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(150,170,255,.9)"); g.addColorStop(1, "rgba(150,170,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); })} transparent opacity={glow} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh> : null}
  </group>);
};

/* ---------- workshop clutter ---------- */
// small hand tools (local +z = toward the viewer when hung on a board)
export const Hammer: React.FC<{ p: V3; rot?: V3; s?: number; handle?: string }> = ({ p, rot, s = 1, handle = "#c0843a" }) => (<group position={p} rotation={rot} scale={s}><Cyl p={[0, -0.22, 0]} rt={0.035} h={0.55} color={handle} line={2} /><RBox p={[0, 0.06, 0]} s={[0.3, 0.1, 0.1]} r={0.02} color="#8a93a6" line={2} kind="standard" metal={0.7} rough={0.35} /></group>);
export const Spanner: React.FC<{ p: V3; rot?: V3; L?: number; color?: string }> = ({ p, rot, L = 0.5, color = "#b8c2d6" }) => (<group position={p} rotation={rot}><Box p={[0, 0, 0]} s={[0.05 * (L / 0.5) + 0.02, L, 0.025]} color={color} line={2} /><ToonMesh geo={torus(0.055 * L / 0.5 + 0.02, 0.022, Math.PI * 1.6)} color={color} p={[0, L / 2 + 0.04, 0]} rot={[0, 0, -Math.PI * 0.3]} line={2} crease={0} /><ToonMesh geo={torus(0.045 * L / 0.5 + 0.015, 0.018)} color={color} p={[0, -L / 2 - 0.03, 0]} line={2} crease={0} /></group>);
export const Screwdriver: React.FC<{ p: V3; rot?: V3; color?: string; L?: number }> = ({ p, rot, color = "#e5233a", L = 0.45 }) => (<group position={p} rotation={rot}><Cyl p={[0, L * 0.25, 0]} rt={0.035} rb={0.04} h={L * 0.42} color={color} line={2} /><Cyl p={[0, -L * 0.2, 0]} rt={0.012} h={L * 0.5} color="#c9cdd8" line={1.5} /></group>);
export const Pliers: React.FC<{ p: V3; rot?: V3; grip?: string }> = ({ p, rot, grip = "#2f6bff" }) => (<group position={p} rotation={rot}>{[-1, 1].map((sd) => <group key={sd} rotation={[0, 0, sd * 0.16]}><Box p={[0, -0.14, 0]} s={[0.045, 0.24, 0.03]} color={grip} line={2} /><Box p={[0, 0.06, 0]} s={[0.03, 0.16, 0.025]} color="#8a93a6" line={1.5} /></group>)}<Ball p={[0, -0.01, 0.01]} r={0.025} color="#c9cdd8" ink={0.01} /></group>);
// perforated hardboard with a shadow-board of painted tool outlines + hung 3D tools (wall plane = local xy, facing +z)
export const Pegboard: React.FC<{ p: V3; w?: number; h?: number; rot?: V3; board?: string; tools?: boolean; seed?: number }> = ({ p, w = 4, h = 2.2, rot, board = "#c8874a", tools = true, seed = 1 }) => (
  <group position={p} rotation={rot}>
    <RBox p={[0, 0, -0.04]} s={[w + 0.16, h + 0.16, 0.06]} r={0.03} color="#7a4a2a" line={3} crease={30} />
    <TexP k={"peg" + board + w + h} p={[0, 0, 0.0]} s={[w, h]} px={[Math.round(w * 110), Math.round(h * 110)]} draw={(c, W, H) => { c.fillStyle = board; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,230,180,.18)"); g.addColorStop(1, "rgba(60,20,0,.18)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(40,18,6,.55)"; for (let y = 9; y < H; y += 18) for (let x = 9; x < W; x += 18) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
      c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.setLineDash([7, 5]); for (const [x, y, ww, hh] of [[0.08, 0.2, 0.05, 0.5], [0.16, 0.22, 0.05, 0.46], [0.24, 0.25, 0.05, 0.4], [0.62, 0.15, 0.12, 0.3], [0.84, 0.2, 0.06, 0.5]]) { c.beginPath(); c.roundRect(x * W, y * H, ww * W, hh * H, 6); c.stroke(); } c.setLineDash([]); }} />
    {tools ? <>
      {[0.6, 0.52, 0.45, 0.38, 0.32].map((L, i) => <Spanner key={i} p={[-w / 2 + 0.35 + i * 0.22, h * 0.12, 0.06]} L={L} />)}
      <Hammer p={[-w * 0.02, h * 0.2, 0.08]} />
      {["#e5233a", "#ffd23a", "#2f6bff", "#2fae5a"].map((col, i) => <Screwdriver key={col} p={[w * 0.14 + i * 0.14, h * 0.2, 0.06]} color={col} />)}
      <Pliers p={[w * 0.4, h * 0.18, 0.06]} /><Pliers p={[w * 0.4 - 0.18, h * 0.16, 0.06]} grip="#e5233a" />
      <Cyl p={[w * 0.36, -h * 0.26, 0.1]} rt={0.12} h={0.1} color="#ffd23a" line={2} rot={[Math.PI / 2, 0, 0]} />
      <ToonMesh geo={torus(0.22, 0.03)} color="#2b2d36" p={[-w * 0.3, -h * 0.25, 0.08]} line={2} crease={0} />
      {Array.from({ length: 7 }, (_, i) => <Cyl key={i} p={[-w / 2 + 0.3 + i * (w - 0.6) / 6, -h * 0.42, 0.06]} rt={0.015} h={0.12} color="#9aa3b8" line={1} rot={[Math.PI / 2, 0, 0]} />)}
      <RBox p={[w * 0.06, -h * 0.32, 0.12]} s={[0.9, 0.08, 0.22]} r={0.02} color="#7a4a2a" line={2} />
      {["#e5233a", "#2f6bff", "#fffaf0", "#2fae5a"].map((col, i) => <Cyl key={"cn" + i} p={[w * 0.06 - 0.33 + i * 0.22, -h * 0.32 + 0.14, 0.12]} rt={0.07} h={0.2} color={col} line={2} />)}
    </> : null}
  </group>
);
// garden/air hose coiled on a wall bracket (wall plane = local xy)
export const CoiledHose: React.FC<{ p: V3; rot?: V3; r?: number; turns?: number; color?: string }> = ({ p, rot, r = 0.42, turns = 5, color = "#e5233a" }) => (
  <group position={p} rotation={rot}>
    <RBox p={[0, 0.06, 0.06]} s={[0.22, 0.32, 0.2]} r={0.05} color="#3a3d4a" line={2} />
    {Array.from({ length: turns }, (_, k) => <ToonMesh key={k} geo={torus(r - k * 0.012, 0.05)} color={color} p={[k * 0.012 - 0.03, -k * 0.035, 0.12 + k * 0.045]} rot={[0, 0, k * 0.2]} line={2} crease={0} />)}
    <group position={[r * 0.2, -r - 0.25, 0.3]}><Cyl p={[0, 0.22, 0]} rt={0.05} h={0.45} color={color} line={2} /><Cyl p={[0, -0.08, 0]} rt={0.04} rb={0.06} h={0.18} color="#c9cdd8" line={2} /><Box p={[0.06, -0.02, 0]} s={[0.12, 0.05, 0.04]} color="#2b2d36" line={1.5} /></group>
  </group>
);
// wooden cable spool lying on its side or standing (axis local z)
export const CableSpool: React.FC<{ p: V3; rot?: V3; r?: number; w?: number; cable?: string; wood?: string }> = ({ p, rot, r = 0.7, w = 0.7, cable = "#ffc23a", wood = "#c8874a" }) => (
  <group position={p} rotation={rot}>
    {[-1, 1].map((sd) => <Cyl key={sd} p={[0, 0, sd * w / 2]} rt={r} h={0.08} color={wood} line={3} rot={[Math.PI / 2, 0, 0]} />)}
    <Cyl p={[0, 0, 0]} rt={r * 0.7} h={w - 0.08} color={cable} line={2.5} rot={[Math.PI / 2, 0, 0]} />
    {Array.from({ length: 6 }, (_, k) => <ToonMesh key={k} geo={torus(r * 0.7, 0.03)} color={cable} p={[0, 0, -w / 2 + 0.1 + k * (w - 0.2) / 5]} line={1.5} crease={0} />)}
    <Cyl p={[0, 0, 0]} rt={r * 0.15} h={w + 0.1} color="#7a4a2a" line={2} rot={[Math.PI / 2, 0, 0]} />
  </group>
);
// blueprint poster of a race car (pinned, wall plane = local xy)
export const BlueprintPoster: React.FC<{ p: V3; s?: [number, number]; rot?: V3; title?: string }> = ({ p, s = [1.8, 1.25], rot, title = "CHASSIS RC-07" }) => (
  <group position={p} rotation={rot}>
    <TexP k={"bp" + title + s.join("x")} p={[0, 0, 0.005]} s={s} px={[Math.round(s[0] * 220), Math.round(s[1] * 220)]} draw={(c, W, H) => {
      c.fillStyle = "#1f4f9e"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 1; for (let x = 0; x < W; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.strokeStyle = "#e8f2ff"; c.lineWidth = 3; c.lineJoin = "round"; const by = H * 0.6; c.beginPath(); c.moveTo(W * 0.08, by); c.lineTo(W * 0.2, by - 18); c.lineTo(W * 0.42, by - 30); c.quadraticCurveTo(W * 0.5, by - 70, W * 0.58, by - 34); c.lineTo(W * 0.82, by - 40); c.lineTo(W * 0.9, by - 80); c.lineTo(W * 0.94, by - 80); c.lineTo(W * 0.92, by); c.closePath(); c.stroke();
      for (const x of [0.26, 0.78]) { c.beginPath(); c.arc(W * x, by + 4, H * 0.1, 0, 7); c.stroke(); c.beginPath(); c.arc(W * x, by + 4, H * 0.05, 0, 7); c.stroke(); }
      c.setLineDash([6, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.26, by + H * 0.2); c.lineTo(W * 0.78, by + H * 0.2); c.stroke(); c.setLineDash([]); c.fillStyle = "#e8f2ff"; c.font = "700 16px Inter, Arial"; c.textAlign = "center"; c.fillText("3600", W * 0.52, by + H * 0.2 - 6);
      c.strokeRect(W * 0.62, H * 0.8, W * 0.34, H * 0.15); c.font = "900 18px Inter, Arial"; c.fillText(title, W * 0.79, H * 0.895); c.textAlign = "left"; c.font = "900 24px Inter, Arial"; c.fillText("SIDE ELEVATION", 18, 34);
      c.strokeStyle = "#e8f2ff"; c.lineWidth = 6; c.strokeRect(5, 5, W - 10, H - 10); }} />
    {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y], i) => <Ball key={i} p={[x * (s[0] / 2 - 0.06), y * (s[1] / 2 - 0.06), 0.03]} r={0.035} color={i % 2 ? "#e5233a" : "#ffd23a"} ink={0.012} />)}
  </group>
);
// fire extinguisher on a wall bracket with a FIRE sign above (wall at local z = 0, base on the floor unless `wallY`)
export const FireExtinguisher: React.FC<{ p: V3; rot?: V3; s?: number; wallY?: number; sign?: boolean }> = ({ p, rot, s = 1, wallY, sign = true }) => {
  const y0 = wallY ?? 0;
  return (<group position={p} rotation={rot} scale={s}>
    <group position={[0, y0, 0.26]}>
      <Cyl p={[0, 0.45, 0]} rt={0.2} h={0.9} color="#d8262e" line={3} /><Ball p={[0, 0.9, 0]} r={0.2} s={[1, 0.55, 1]} color="#d8262e" ink={0.03} />
      <Cyl p={[0, 0.5, 0]} rt={0.205} h={0.24} color="#fff6e0" line={2} /><Box p={[0, 0.5, 0.2]} s={[0.12, 0.05, 0.01]} color="#d8262e" line={1} />
      <Cyl p={[0, 1.04, 0]} rt={0.05} h={0.12} color="#2b2d36" line={2} /><RBox p={[0.05, 1.14, 0]} s={[0.3, 0.06, 0.08]} r={0.02} color="#1e1d24" line={2} rot={[0, 0, 0.18]} />
      <RBox p={[0.02, 1.07, 0]} s={[0.26, 0.05, 0.07]} r={0.02} color="#1e1d24" line={2} rot={[0, 0, -0.1]} />
      <Cyl p={[-0.09, 1.07, 0.09]} rt={0.045} h={0.02} color="#fffaf0" line={1.5} rot={[Math.PI / 2, 0, 0]} />
      <ToonMesh geo={torus(0.18, 0.025, Math.PI * 1.1)} color="#1e1d24" p={[-0.16, 0.88, 0.05]} rot={[0, 0, Math.PI * 0.55]} line={2} crease={0} />
      <Cyl p={[-0.32, 0.62, 0.05]} rt={0.04} rb={0.03} h={0.22} color="#1e1d24" line={2} />
    </group>
    <Box p={[0, y0 + 0.7, 0.04]} s={[0.12, 0.6, 0.06]} color="#3a3d4a" line={2} />
    {sign ? <TexP k="firesign" p={[0, y0 + 1.6, 0.02]} s={[0.42, 0.42]} px={[128, 128]} draw={(c, W, H) => { c.fillStyle = "#d8262e"; c.fillRect(0, 0, W, H); c.strokeStyle = "#fff"; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(W * 0.5, H * 0.18); c.quadraticCurveTo(W * 0.78, H * 0.45, W * 0.62, H * 0.72); c.quadraticCurveTo(W * 0.5, H * 0.6, W * 0.46, H * 0.72); c.quadraticCurveTo(W * 0.24, H * 0.5, W * 0.5, H * 0.18); c.fill(); c.font = "900 22px Inter, Arial"; c.textAlign = "center"; c.fillText("FIRE", W / 2, H * 0.92); }} /> : null}
  </group>);
};
// workbench: thick wood top, steel frame, lower shelf, bench vise, scattered parts (front edge toward +z)
export const Workbench: React.FC<{ p: V3; rot?: V3; w?: number; d?: number; top?: string; frame?: string; clutter?: boolean }> = ({ p, rot, w = 4, d = 1.3, top = "#b9794a", frame = "#3a5a8a", clutter = true }) => (
  <group position={p} rotation={rot}>
    <RBox p={[0, 1.72, 0]} s={[w, 0.16, d]} r={0.03} color={top} line={3} crease={30} />
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <Box key={sx + "," + sz} p={[sx * (w / 2 - 0.12), 0.82, sz * (d / 2 - 0.1)]} s={[0.12, 1.64, 0.12]} color={frame} line={2.5} />))}
    <Box p={[0, 0.35, 0]} s={[w - 0.2, 0.08, d - 0.15]} color={top} line={2.5} />
    <Box p={[0, 1.55, d / 2 - 0.06]} s={[w - 0.1, 0.18, 0.06]} color={frame} line={2} />
    {[-0.9, 0.0, 0.9].map((x) => <React.Fragment key={x}><Box p={[x, 1.42, d / 2 - 0.02]} s={[0.8, 0.22, 0.05]} color="#9aa3b8" line={2} /><Box p={[x, 1.42, d / 2 + 0.02]} s={[0.3, 0.05, 0.04]} color="#d8dde6" line={1.5} /></React.Fragment>)}
    {/* vise on the left corner */}
    <group position={[-w / 2 + 0.4, 1.8, d / 2 - 0.25]}><Box p={[0, 0.08, 0]} s={[0.36, 0.16, 0.3]} color="#2f6b5a" line={2} /><Box p={[0, 0.25, 0.08]} s={[0.4, 0.2, 0.1]} color="#2f6b5a" line={2} /><Box p={[0, 0.25, -0.1]} s={[0.4, 0.2, 0.1]} color="#2f6b5a" line={2} /><Cyl p={[0, 0.2, 0.32]} rt={0.03} h={0.4} color="#c9cdd8" line={1.5} rot={[Math.PI / 2, 0, 0]} /><Cyl p={[0, 0.2, 0.52]} rt={0.02} h={0.36} color="#c9cdd8" line={1.5} rot={[0, 0, Math.PI / 2]} /></group>
    {clutter ? <>
      <Spanner p={[0.2, 1.82, 0.25]} rot={[-Math.PI / 2, 0, 0.6]} L={0.5} />
      <Screwdriver p={[0.6, 1.82, 0.1]} rot={[-Math.PI / 2, 0, -1.2]} color="#ffd23a" />
      {[0, 1, 2, 3, 4].map((i) => <Cyl key={i} p={[0.95 + (i % 3) * 0.1, 1.82, 0.32 - Math.floor(i / 3) * 0.1]} rt={0.035} h={0.05} color="#c9cdd8" line={1.2} />)}
      <Cyl p={[1.5, 1.98, -0.2]} rt={0.14} h={0.36} color="#2fae5a" line={2} /><Cyl p={[1.5, 2.2, -0.2]} rt={0.04} rb={0.08} h={0.1} color="#ffd23a" line={2} />
      <RBox p={[-0.6, 1.86, -0.25]} s={[0.7, 0.12, 0.42]} r={0.03} color="#d8342c" line={2} /><Box p={[-0.6, 1.95, -0.25]} s={[0.2, 0.05, 0.05]} color="#2b2d36" line={1.5} />
      <TexP k="rag" p={[0.9, 1.81, -0.25]} s={[0.5, 0.34]} rot={[-Math.PI / 2, 0, 0.4]} px={[100, 68]} alpha draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#e5483f"; c.strokeStyle = INK9; c.lineWidth = 3; c.beginPath(); c.moveTo(6, 10); c.lineTo(W - 12, 4); c.lineTo(W - 4, H - 14); c.lineTo(20, H - 4); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.moveTo(20, 20); c.lineTo(W - 20, 40); c.stroke(); }} />
      {[[-1.4, "#2f6bff"], [-1.0, "#ffd23a"], [1.2, "#3a3d4a"]].map(([x, col]) => <RBox key={x as number} p={[x as number, 0.55, 0]} s={[0.5, 0.32, 0.5]} r={0.04} color={col as string} line={2} />)}
    </> : null}
  </group>
);
// rolling tool chest (red cabinet with drawers + chrome pulls, casters); front toward +z
export const ToolChest: React.FC<{ p: V3; rot?: V3; w?: number; h?: number; color?: string; open?: number }> = ({ p, rot, w = 1.4, h = 1.9, color = "#d8342c", open = 0 }) => (
  <group position={p} rotation={rot}>
    <RBox p={[0, h / 2 + 0.12, 0]} s={[w, h, 0.85]} r={0.05} color={color} line={3} crease={30} />
    <RBox p={[0, h + 0.16, 0]} s={[w + 0.06, 0.08, 0.9]} r={0.03} color="#2b2d36" line={2} />
    {Array.from({ length: 6 }, (_, k) => { const dh = (h - 0.2) / 6, y = 0.24 + dh * (k + 0.5), dz = k === 4 ? open * 0.5 : 0; return <React.Fragment key={k}><Box p={[0, y, 0.43 + dz]} s={[w - 0.12, dh - 0.05, 0.03]} color={color} line={2} /><Box p={[0, y + dh * 0.22, 0.46 + dz]} s={[w * 0.6, 0.04, 0.04]} color="#d8dde6" line={1.5} /></React.Fragment>; })}
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <Ball key={sx + "," + sz} p={[sx * (w / 2 - 0.12), 0.07, sz * 0.32]} r={0.07} color="#1e1d24" ink={0.015} />))}
  </group>
);
// floor decals: hazard-striped bay outline, lane line, oil stains, painted arrow (lies on y = 0)
export const FloorMarkings: React.FC<{ p: V3; s?: [number, number]; rot?: number; stripe?: string; seed?: number }> = ({ p, s = [7, 5], rot = 0, stripe = "#ffd23a", seed = 1 }) => (
  <group position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, rot]}>
    <mesh userData={{ noInk: true }}><planeGeometry args={s} /><meshBasicMaterial transparent depthWrite={false} map={pTex(`floormark${s.join("x")}${stripe}${seed}`, [Math.round(s[0] * 80), Math.round(s[1] * 80)], (c, W, H) => {
      c.clearRect(0, 0, W, H); const b = 26; c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(b, b, W - 2 * b, H - 2 * b); c.clip("evenodd"); c.fillStyle = stripe; c.fillRect(0, 0, W, H); c.fillStyle = "#1e1714"; for (let k = -H; k < W + H; k += 44) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 22, 0); c.lineTo(k + 22 - H, H); c.lineTo(k - H, H); c.closePath(); c.fill(); } c.restore();
      c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(W * 0.5 - 6, b + 30, 12, H * 0.25); c.beginPath(); c.moveTo(W * 0.5 - 26, b + 30 + H * 0.25); c.lineTo(W * 0.5 + 26, b + 30 + H * 0.25); c.lineTo(W * 0.5, b + 70 + H * 0.25); c.closePath(); c.fill();
      for (let k = 0; k < 4; k++) { const x = W * (0.2 + 0.6 * ((seed * 37 + k * 53) % 100) / 100), y = H * (0.3 + 0.5 * ((seed * 11 + k * 29) % 100) / 100), r = 18 + (k * 13) % 24; const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, "rgba(20,14,10,.45)"); g.addColorStop(1, "rgba(20,14,10,0)"); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 1.4, r, k, 0, 7); c.fill(); }
    })} /></mesh>
  </group>
);
// stacked tyres
export const TireStack: React.FC<{ p: V3; n?: number; r?: number; color?: string }> = ({ p, n = 3, r = 0.55, color = "#25232b" }) => (<group position={p}>{Array.from({ length: n }, (_, k) => <ToonMesh key={k} geo={torus(r, r * 0.36)} color={color} p={[Math.sin(k * 2.3) * 0.05, r * 0.36 + k * r * 0.7, Math.cos(k * 1.7) * 0.05]} rot={[Math.PI / 2, 0, 0]} line={2.5} crease={0} />)}</group>);
// ribbed oil drum
export const OilDrum: React.FC<{ p: V3; color?: string; label?: boolean }> = ({ p, color = "#2f6bff", label = true }) => (<group position={p}><Cyl p={[0, 0.85, 0]} rt={0.55} h={1.7} color={color} line={3} />{[0.5, 1.2].map((y) => <ToonMesh key={y} geo={torus(0.56, 0.035)} color={color} p={[0, y, 0]} rot={[Math.PI / 2, 0, 0]} line={2} crease={0} />)}<Cyl p={[0.25, 1.72, 0.1]} rt={0.07} h={0.04} color="#c9cdd8" line={1.5} />{label ? <TexP k={"drum" + color} p={[0, 0.85, 0.555]} s={[0.5, 0.36]} px={[100, 72]} draw={(c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e1714"; c.font = "900 26px Inter, Arial"; c.textAlign = "center"; c.fillText("OIL", W / 2, H * 0.62); }} /> : null}</group>);
// hanging shop light (emissive tube + chains)
export const ShopLight: React.FC<{ p: V3; w?: number; on?: number; chain?: number }> = ({ p, w = 2.4, on = 1, chain = 1.2 }) => (<group position={p}>{[-1, 1].map((sd) => <Cyl key={sd} p={[sd * w * 0.35, chain / 2 + 0.1, 0]} rt={0.012} h={chain} color="#8a93a6" line={1} />)}<RBox p={[0, 0.06, 0]} s={[w, 0.12, 0.36]} r={0.04} color="#e9edf5" line={2.5} /><RBox p={[0, -0.03, 0]} s={[w - 0.2, 0.06, 0.2]} r={0.03} color="#fffbe8" emissive="#fffbe0" ei={0.9 * on} line={1.5} /></group>);
void useMemo;
