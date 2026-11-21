// v7 bank / heist props (first used in videos/VaultHeist.tsx). Logged in rules/ACTION-LIBRARY.md.
// Round vault door (hinge swing, radial bolts, spoke wheel, combination dial, gear train on the inside face),
// steel frame plate with a real round hole, cash bundles, gold stacks, money bags, deposit-box wall, CCTV camera,
// live security-feed screens (puppets drawn into the CCTV image), macro wristwatch with a recorder screen, alarm bell.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { Box, Cyl, Ball, CanvasPlane, INK } from "./toon";
import { V3 } from "./kit";
import { SPlane, GlowS, Ring } from "./extra2";
import { Extrude } from "./extra";

const PI = Math.PI, PI2 = PI / 2;
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const lbl = (txt: string, bg: string, fg: string, size: number, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.05)); };

/* ---------- outlined plate with holes (square steel frame around a round door) ---------- */
export const HolePlate: React.FC<{ p: V3; w: number; h: number; r: number; depth?: number; color: string; cy?: number }> = ({ p, w, h, r, depth = 0.4, color, cy = 0 }) => {
  const { size } = useThree();
  const geo = useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2); sh.lineTo(-w / 2, h / 2); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, cy, r, 0, PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 40 }); g.translate(0, 0, -depth / 2); return g;
  }, [w, h, r, depth, cy]);
  const seg = useMemo(() => { const e = new LineSegmentsGeometry(); e.setPositions(new THREE.EdgesGeometry(geo, 30).attributes.position.array as Float32Array); return new LineSegments2(e, new LineMaterial({ color: new THREE.Color(INK).getHex(), linewidth: 4, resolution: new THREE.Vector2(size.width, size.height) })); }, [geo, size]);
  return <group position={p}><mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} /></mesh><primitive object={seg} /></group>;
};

/* ---------- gear (teeth polygon, spins about its local z) ---------- */
const gearPts = (r: number, n: number, tooth = 0.18): [number, number][] => { const pts: [number, number][] = []; for (let i = 0; i < n; i++) { const a0 = (i / n) * PI * 2, da = PI * 2 / n; [[0, r], [0.18, r + tooth], [0.5, r + tooth], [0.68, r]].forEach(([u, rr]) => pts.push([Math.cos(a0 + u * da) * rr, Math.sin(a0 + u * da) * rr])); } return pts; };
export const Gear: React.FC<{ p: V3; r: number; n?: number; rot?: number; color?: string; depth?: number }> = ({ p, r, n = 12, rot = 0, color = "#ffc23a", depth = 0.14 }) => {
  const pts = useMemo(() => gearPts(r, n, r * 0.2), [r, n]);
  return (<group position={p} rotation={[0, 0, rot]}>
    <Extrude pts={pts} depth={depth} color={color} line={3} />
    <Cyl p={[0, 0, depth * 0.6]} rt={r * 0.28} h={depth * 0.4} rot={[PI2, 0, 0]} color="#8a96b0" line={2} />
    {[0, 1, 2].map((k) => <Box key={k} p={[Math.cos(k * 2.09) * r * 0.55, Math.sin(k * 2.09) * r * 0.55, depth * 0.52]} s={[r * 0.22, r * 0.22, 0.02]} color="#b88a1a" line={1} />)}
  </group>);
};

/* ---------- round vault door ----------
   p = centre of the doorway at the wall plane (door centre height = cy). hinge on +x side (looking at the front).
   open 0..1 swings the door out toward the viewer (+z) about the hinge; bolts 0 = locked (rods out), 1 = retracted.
   wheel = spoke-wheel angle, dial = combination-dial angle, gears = gear-train phase (inside face), label stencil on the front. */
export const VaultDoor: React.FC<{ p: V3; r?: number; cy?: number; open?: number; bolts?: number; wheel?: number; dial?: number; gears?: number; label?: string; steel?: string; inside?: boolean }> = ({ p, r = 2.3, cy = 2.5, open = 0, bolts = 0, wheel = 0, dial = 0, gears = 0, label = "10 TON", steel = "#a9b4c8", inside = true }) => {
  const th = 0.9, nb = 10;
  return (<group position={p}>
    <group position={[r, cy, 0]} rotation={[0, open * 1.95, 0]}>
      <group position={[-r, 0, 0]}>
        {/* slab */}
        <Cyl p={[0, 0, 0]} rt={r - 0.02} h={th} rot={[PI2, 0, 0]} color={steel} line={4} />
        <Cyl p={[0, 0, th / 2 + 0.06]} rt={r * 0.78} h={0.12} rot={[PI2, 0, 0]} color="#c3ccdb" line={3} />
        <Ring p={[0, 0, th / 2 + 0.13]} r={r * 0.62} tube={0.05} color="#8a96b0" />
        {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * PI * 2; return <Ball key={i} p={[Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, th / 2 + 0.02]} r={0.07} color="#7d889e" ink={0.025} />; })}
        <SPlane k={"vlabel" + label} p={[0, -r * 0.55, th / 2 + 0.135]} s={[r * 0.78, r * 0.2]} px={[360, 92]} draw={lbl(label, "#ffd23a", INK, 66)} />
        {/* spoke wheel */}
        <group position={[-r * 0.22, r * 0.02, th / 2 + 0.36]} rotation={[0, 0, wheel]}>
          <Ring p={[0, 0, 0]} r={r * 0.36} tube={0.07} color="#e8edf6" />
          {[0, 1, 2].map((k) => <Box key={k} p={[0, 0, 0]} s={[r * 1.0, 0.1, 0.1]} rot={[0, 0, k * PI / 3]} color="#e8edf6" line={3} />)}
          {Array.from({ length: 6 }, (_, k) => <Ball key={k} p={[Math.cos(k * PI / 3) * r * 0.5, Math.sin(k * PI / 3) * r * 0.5, 0]} r={0.11} color="#e5233a" ink={0.035} />)}
          <Cyl p={[0, 0, -0.1]} rt={0.22} h={0.32} rot={[PI2, 0, 0]} color="#8a96b0" line={3} />
        </group>
        {/* combination dial */}
        <group position={[r * 0.52, r * 0.14, th / 2 + 0.2]}>
          <Cyl p={[0, 0, 0]} rt={0.36} h={0.1} rot={[PI2, 0, 0]} color="#2b3350" line={3} />
          <group rotation={[0, 0, dial]}><SPlane k="dialface" p={[0, 0, 0.06]} s={[0.66, 0.66]} px={[200, 200]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#e8edf6"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); for (let i = 0; i < 40; i++) { const a = (i / 40) * PI * 2; c.lineWidth = i % 5 ? 2 : 5; c.beginPath(); c.moveTo(W / 2 + Math.sin(a) * 84, H / 2 - Math.cos(a) * 84); c.lineTo(W / 2 + Math.sin(a) * 96, H / 2 - Math.cos(a) * 96); c.stroke(); } c.fillStyle = INK; c.font = "900 22px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; c.fillText(String(i * 10), W / 2 + Math.sin(a) * 62, H / 2 - Math.cos(a) * 62); } c.fillStyle = "#2b3350"; c.beginPath(); c.arc(W / 2, H / 2, 26, 0, 7); c.fill(); }} /></group>
          <Box p={[0, 0.44, 0.04]} s={[0.06, 0.12, 0.06]} color="#e5233a" line={2} />
        </group>
        {/* radial locking bolts: slide out of the rim into the frame */}
        {Array.from({ length: nb }, (_, i) => { const a = (i / nb) * PI * 2 + 0.31, out = r - 0.05 + 0.42 * (1 - bolts); return <Cyl key={i} p={[Math.cos(a) * (out - 0.35), Math.sin(a) * (out - 0.35), 0]} rt={0.11} h={0.7} rot={[0, 0, a - PI2]} color="#e8edf6" line={2} />; })}
        {/* inside face: time-lock gear train behind glass */}
        {inside ? <group position={[0, 0, -th / 2 - 0.02]} rotation={[0, PI, 0]}>
          <Cyl p={[0, 0, -0.05]} rt={r * 0.86} h={0.08} rot={[PI2, 0, 0]} color="#3a4560" line={3} />
          <Gear p={[-0.55, 0.45, 0.06]} r={0.62} n={14} rot={gears} />
          <Gear p={[0.48, 0.62, 0.06]} r={0.42} n={10} rot={-gears * 1.4 + 0.2} color="#e8b04a" />
          <Gear p={[0.62, -0.25, 0.06]} r={0.5} n={12} rot={gears * 1.17 + 0.1} color="#ffd23a" />
          <Gear p={[-0.35, -0.68, 0.06]} r={0.36} n={9} rot={-gears * 1.6} color="#e8b04a" />
          {[-1.2, 1.2].map((y) => <Box key={y} p={[0, y, 0.08]} s={[r * 1.3, 0.16, 0.12]} color="#c3ccdb" line={3} />)}
          <Box p={[0, 0, 0.08]} s={[0.16, r * 1.5, 0.12]} color="#c3ccdb" line={3} />
          <SPlane k="vglass" p={[0, 0, 0.32]} s={[r * 1.5, r * 1.5]} px={[128, 128]} o={0.18} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "rgba(190,220,255,.6)"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 2, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(W * 0.25, H * 0.15, W * 0.06, H * 0.5); }} />
        </group> : null}
      </group>
    </group>
    {/* hinge column */}
    <Cyl p={[r + 0.25, cy, 0.5]} rt={0.24} h={r * 1.5} color="#7d889e" line={3} />
    {[0.55, -0.55].map((k) => <Box key={k} p={[r + 0.05, cy + k * r, 0.35]} s={[0.6, 0.45, 0.35]} color="#8a96b0" line={3} />)}
  </group>);
};

/* ---------- money ---------- */
export const CashBundle: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}><Box p={[0, 0, 0]} s={[0.62, 0.16, 0.3]} color="#4cb868" line={2} /><Box p={[0, 0, 0]} s={[0.12, 0.17, 0.31]} color="#f4efe2" line={1} /></group>
);
// stack of bundles (rows x cols x layers), centred on p at its base
export const CashStack: React.FC<{ p: V3; n?: [number, number, number]; rotY?: number }> = ({ p, n = [3, 2, 4], rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>{Array.from({ length: n[0] * n[1] * n[2] }, (_, i) => { const x = i % n[0], z = Math.floor(i / n[0]) % n[1], y = Math.floor(i / (n[0] * n[1])); return <CashBundle key={i} p={[(x - (n[0] - 1) / 2) * 0.66, 0.08 + y * 0.17, (z - (n[1] - 1) / 2) * 0.33]} rot={[0, ((x * 7 + y * 3 + z) % 3 - 1) * 0.03, 0]} />; })}</group>
);
export const GoldPyramid: React.FC<{ p: V3; base?: number; rotY?: number }> = ({ p, base = 4, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>{Array.from({ length: base }, (_, row) => Array.from({ length: base - row }, (_, k) => <group key={row + "-" + k} position={[(k - (base - row - 1) / 2) * 0.64, 0.1 + row * 0.25, 0]}><Box p={[0, 0, 0]} s={[0.6, 0.22, 0.34]} color="#ffc928" line={2} /><Box p={[0, 0.12, 0]} s={[0.48, 0.04, 0.24]} color="#ffe27a" line={1} /></group>))}</group>
);
export const MoneyBag: React.FC<{ p: V3; s?: number; rotY?: number }> = ({ p, s = 1, rotY = 0 }) => (
  <group position={p} scale={s} rotation={[0, rotY, 0]}><Ball p={[0, 0.45, 0]} r={0.45} s={[1, 0.95, 0.9]} color="#d9c08a" /><Cyl p={[0, 0.92, 0]} rt={0.1} rb={0.2} h={0.18} color="#c4a86e" line={2} /><Ball p={[0, 1.06, 0]} r={0.12} color="#d9c08a" ink={0.03} />
    <SPlane k="bag$" p={[0, 0.45, 0.42]} s={[0.42, 0.42]} px={[96, 96]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#2f8c5a"; c.font = "900 84px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", W / 2, H / 2 + 4); }} /></group>
);
// single bill (flat, long axis x); face up = +y
export const Bill: React.FC<{ p: V3; rot?: V3; s?: number; value?: string }> = ({ p, rot, s = 1, value = "100" }) => (
  <group position={p} rotation={rot} scale={s}><Box p={[0, 0, 0]} s={[0.78, 0.012, 0.36]} color="#7fd08e" line={1} />
    <SPlane k={"bill" + value} p={[0, 0.008, 0]} rot={[-PI2, 0, 0]} s={[0.76, 0.34]} px={[200, 90]} draw={(c, W, H) => { c.fillStyle = "#8fdc9c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#2f7a46"; c.lineWidth = 5; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = "#e8f6e0"; c.beginPath(); c.ellipse(W / 2, H / 2, 26, 32, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#1f5a32"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(value, 34, 26); c.fillText(value, W - 34, H - 24); c.fillText("$", W / 2, H / 2 + 2); }} /></group>
);
// wall of safe-deposit boxes (static texture)
export const DepositWall: React.FC<{ p: V3; s: [number, number]; rot?: V3; seed?: string; tone?: string }> = ({ p, s, rot, seed = "a", tone = "#c9a24a" }) => (
  <SPlane k={"dep" + seed + s.join("x") + tone} p={p} rot={rot} s={s} px={[Math.round(s[0] * 60), Math.round(s[1] * 60)]} frame="#5a4520" draw={(c, W, H) => {
    c.fillStyle = "#7a5a24"; c.fillRect(0, 0, W, H); const cw = 54, ch = 40;
    for (let y = 6; y < H - ch; y += ch + 6) for (let x = 6; x < W - cw; x += cw + 6) { c.fillStyle = tone; c.fillRect(x, y, cw, ch); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x, y, cw, ch); c.fillStyle = "rgba(255,255,255,.28)"; c.fillRect(x + 3, y + 3, cw - 6, 5); c.fillStyle = INK; c.beginPath(); c.arc(x + cw - 12, y + ch / 2, 4, 0, 7); c.fill(); c.fillRect(x + 8, y + ch / 2 - 2, 14, 4); }
  }} />
);
// metal shelving unit with N shelves (top surfaces at y = base + k*gap)
export const SteelShelf: React.FC<{ p: V3; w?: number; n?: number; gap?: number; d?: number; color?: string; rotY?: number }> = ({ p, w = 3.2, n = 3, gap = 1.0, d = 0.9, color = "#8a96b0", rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <Box key={sx + "" + sz} p={[sx * (w / 2 - 0.05), (n * gap + 0.2) / 2, sz * (d / 2 - 0.05)]} s={[0.08, n * gap + 0.2, 0.08]} color="#5d6880" line={2} />))}
    {Array.from({ length: n }, (_, k) => <Box key={k} p={[0, 0.25 + k * gap, 0]} s={[w, 0.07, d]} color={color} line={2} />)}
  </group>
);

/* ---------- security ---------- */
export const CCTV: React.FC<{ p: V3; yaw?: number; pitch?: number; on?: number; t?: number }> = ({ p, yaw = 0, pitch = -0.5, on = 1, t = 0 }) => (
  <group position={p}>
    <Box p={[0, 0, -0.15]} s={[0.3, 0.3, 0.1]} color="#e8edf6" line={2} />
    <Box p={[0, -0.12, 0.05]} s={[0.08, 0.3, 0.08]} color="#c3ccdb" line={2} />
    <group position={[0, -0.28, 0.12]} rotation={[pitch, yaw, 0]}>
      <Box p={[0, 0, 0.3]} s={[0.36, 0.32, 0.8]} color="#f4f6fb" line={3} />
      <Box p={[0, 0.2, 0.36]} s={[0.46, 0.05, 0.95]} color="#c3ccdb" line={2} />
      <Cyl p={[0, 0, 0.74]} rt={0.12} h={0.12} rot={[PI2, 0, 0]} color="#1b1f33" line={2} />
      <Ball p={[0.11, -0.09, 0.71]} r={0.035} color={on > 0.5 && Math.sin(t * 6) > -0.3 ? "#ff3b3b" : "#5a1a1a"} ink={0.01} />
      {on > 0.5 ? <GlowS p={[0.11, -0.09, 0.76]} r={0.22} color="rgba(255,60,60,1)" o={0.7 * on * (Math.sin(t * 6) > -0.3 ? 1 : 0.2)} /> : null}
    </group>
  </group>
);
// CRT-style screen showing a live feed; draw(c,W,H) paints the image, overlay adds scanlines, REC + timestamp
export const FeedScreen: React.FC<{ p: V3; s: [number, number]; rot?: V3; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; stamp?: string; cam?: string; t: number; px?: number; tint?: string }> = ({ p, s, rot, draw, stamp = "", cam = "CAM 1", t, px = 220, tint = "rgba(120,255,170,.10)" }) => (
  <CanvasPlane p={p} rot={rot} s={s} px={[Math.round(s[0] * px), Math.round(s[1] * px)]} frame="#1b1f33" draw={(c, W, H) => {
    c.save(); draw(c, W, H); c.restore();
    c.fillStyle = tint; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(0,0,0,.16)"; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);
    const vg = c.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    const fs = Math.max(12, Math.round(H * 0.085)); c.font = `800 ${fs}px Inter, Arial`; c.textBaseline = "top"; c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText(cam, fs * 0.5, fs * 0.4);
    if (Math.sin(t * 5) > -0.2) { c.fillStyle = "#ff3b3b"; c.beginPath(); c.arc(W - fs * 2.6, fs * 0.95, fs * 0.32, 0, 7); c.fill(); c.fillStyle = "#fff"; c.fillText("REC", W - fs * 2.1, fs * 0.4); }
    c.textAlign = "right"; c.textBaseline = "bottom"; c.fillStyle = "#fff"; c.fillText(stamp, W - fs * 0.5, H - fs * 0.35);
  }} />
);
export const AlarmBell: React.FC<{ p: V3; ring?: number; t?: number; s?: number }> = ({ p, ring = 0, t = 0, s = 1 }) => (
  <group position={p} scale={s} rotation={[0, 0, ring ? Math.sin(t * 60) * 0.06 * ring : 0]}>
    <Box p={[0, 0, -0.1]} s={[0.9, 0.9, 0.12]} color="#c3ccdb" line={2} />
    <mesh position={[0, 0, 0.05]} rotation={[PI2, 0, 0]}><sphereGeometry args={[0.38, 20, 12, 0, PI * 2, 0, PI2]} /><meshToonMaterial color="#e5233a" gradientMap={ramp} /></mesh>
    <Ring p={[0, 0, 0.05]} r={0.38} tube={0.03} color={INK} />
    <Ball p={[0.42, -0.36, 0.12]} r={0.07} color="#e8edf6" ink={0.02} /><Box p={[0.3, -0.28, 0.1]} s={[0.04, 0.22, 0.04]} rot={[0, 0, 0.8]} color="#8a96b0" line={1} />
    <Ball p={[0, 0, 0.42]} r={0.06} color="#ffd23a" ink={0.02} />
  </group>
);
// rotating beacon light (on 0..1)
export const Beacon: React.FC<{ p: V3; on?: number; t?: number; color?: string }> = ({ p, on = 0, t = 0, color = "#ff3b3b" }) => (
  <group position={p}><Box p={[0, 0, 0]} s={[0.4, 0.12, 0.4]} color="#2b3350" line={2} /><Cyl p={[0, 0.24, 0]} rt={0.16} rb={0.18} h={0.36} color={on > 0.3 ? color : "#6a2a2a"} line={2} />{on > 0.3 ? <GlowS p={[Math.sin(t * 8) * 0.3, 0.26, 0.3]} r={1.4} color="rgba(255,60,60,1)" o={0.6 * on} /> : null}</group>
);

/* ---------- macro wristwatch (screen faces +z; strap around a forearm along x) ---------- */
export const BigWatch: React.FC<{ p: V3; rot?: V3; s?: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; band?: string }> = ({ p, rot, s = 1, draw, band = "#2b3350" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, -0.35]} s={[0.95, 3.2, 0.5]} color={band} line={3} />
    {[-1.1, -0.75, 0.75, 1.1].map((y) => <Box key={y} p={[0, y, -0.08]} s={[0.97, 0.05, 0.05]} color="#1b1f33" line={1} />)}
    <Box p={[0, 0, 0]} s={[1.5, 1.6, 0.4]} color="#c3ccdb" line={4} />
    <Box p={[0, 0, 0.21]} s={[1.32, 1.42, 0.04]} color="#1b1f33" line={2} />
    <Box p={[0.83, 0.25, 0]} s={[0.16, 0.22, 0.2]} color="#8a96b0" line={2} /><Box p={[0.83, -0.3, 0]} s={[0.14, 0.14, 0.16]} color="#e5233a" line={2} />
    {/* microphone grill */}
    {[-0.24, -0.08, 0.08, 0.24].map((x) => <Box key={x} p={[x, -0.86, 0.12]} s={[0.07, 0.06, 0.07]} color="#1b1f33" line={1} />)}
    <CanvasPlane p={[0, 0, 0.235]} s={[1.24, 1.34]} px={[372, 402]} draw={draw} />
  </group>
);
