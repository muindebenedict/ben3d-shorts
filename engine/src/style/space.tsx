// v7.2 SPACE + POWER PROPS (first used in videos/OrbitalAI.tsx; logged in rules/ACTION-LIBRARY.md)
// OrbitalDC (orbital AI data centre: unfolding solar wings, glowing radiators + heat rings, AI core, down-beam),
// Rocket (any brand decal, server payload, landing legs, flame), Flame, Smoke, CoolingTower (hyperbolic, steam),
// ServerRack (static LED face + blinking LEDs, heat), Outlet, Plug, Bolt, HeatRings, Planet (clouds + night side), Sun, LaunchPad.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Cyl, Ball, INK } from "./toon";
import { SPlane, GlowS, staticTex } from "./extra2";
import { Extrude } from "./extra";
import { LogoTexture } from "./logos";
import { clamp, lerp, V3 } from "./kit";

const PI = Math.PI;
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- textures ---------- */
export const solarCells = (c: CanvasRenderingContext2D, W: number, H: number) => {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1d3f9e"); g.addColorStop(0.5, "#2a5ad0"); g.addColorStop(1, "#173582"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(170,210,255,.55)"; c.lineWidth = 2; const nx = 12, ny = 4;
  for (let i = 1; i < nx; i++) { c.beginPath(); c.moveTo((i * W) / nx, 0); c.lineTo((i * W) / nx, H); c.stroke(); }
  for (let j = 1; j < ny; j++) { c.beginPath(); c.moveTo(0, (j * H) / ny); c.lineTo(W, (j * H) / ny); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(W * 0.35, 0); c.lineTo(0, H * 0.9); c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
};
export const rackFace = (seed = 1) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#1b2130"; c.fillRect(0, 0, W, H); const rows = 14, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    c.fillStyle = r % 2 ? "#262e42" : "#2c3550"; c.fillRect(W * 0.06, r * rh + 3, W * 0.88, rh - 6);
    for (let k = 0; k < 5; k++) { const on = hsh(seed * 31 + r * 7 + k) > 0.35; c.fillStyle = on ? (hsh(seed + r + k * 3) > 0.25 ? "#3dff8a" : "#47b8ff") : "#334"; c.fillRect(W * 0.1 + k * W * 0.06, r * rh + rh * 0.38, W * 0.035, rh * 0.24); }
    c.fillStyle = "rgba(0,0,0,.35)"; for (let k = 0; k < 9; k++) c.fillRect(W * 0.48 + k * W * 0.045, r * rh + rh * 0.25, W * 0.025, rh * 0.5);
  }
  c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
};
const additive = (color: string, o: number) => <meshBasicMaterial color={color} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />;

/* ---------- lightning bolt ---------- */
const BOLT: [number, number][] = [[0.1, 1], [-0.32, 0.02], [-0.02, 0.06], [-0.18, -1], [0.34, 0.12], [0.04, 0.08], [0.3, 1]];
export const Bolt: React.FC<{ p: V3; s?: number; rot?: V3; color?: string; glow?: number }> = ({ p, s = 1, rot = [0, 0, 0], color = "#ffd23a", glow = 0.6 }) => (
  <group position={p} rotation={rot}><Extrude pts={BOLT} depth={0.14} color={color} s={s} line={3} />{glow > 0 ? <GlowS p={[0, 0, 0.2]} r={1.2 * s} color="rgba(255,220,90,1)" o={glow} /> : null}</group>
);

/* ---------- heat rings: wavy additive rings expanding away from a source ---------- */
export const HeatRings: React.FC<{ p: V3; t: number; k: number; rot?: V3; color?: string; size?: number; n?: number }> = ({ p, t, k, rot = [0, 0, 0], color = "#ff8a3a", size = 3, n = 3 }) => {
  if (k <= 0.01) return null;
  return (<group position={p} rotation={rot}>{Array.from({ length: n }, (_, i) => { const u = (t * 0.7 + i / n) % 1, r = 0.4 + u * size; return <mesh key={i} rotation={[PI / 2, 0, 0]}><ringGeometry args={[r, r + 0.08 + 0.1 * (1 - u), 48]} />{additive(color, 0.7 * k * (1 - u))}</mesh>; })}</group>);
};

/* ---------- orbital AI data centre ---------- */
// local size: ~12 wide (wings), 6 tall (radiators). unfold 0..1 wings, radiate 0..1 radiator glow, core 0..1 AI core glow, beam 0..1 down-beam
export const OrbitalDC: React.FC<{ p: V3; s?: number; rot?: V3; t: number; unfold?: number; radiate?: number; rad?: number; core?: number; beam?: number; beamLen?: number }> = ({ p, s = 1, rot = [0, 0, 0], t, unfold = 1, radiate = 0, rad = 1, core = 0.3, beam = 0, beamLen = 40 }) => {
  const L = 4.2 * clamp(unfold, 0.02, 1), wy = 0.0;
  const radCol = new THREE.Color("#e8edf5").lerp(new THREE.Color("#ff7a29"), clamp(radiate)).getStyle();
  const blink = (ph: number) => (Math.sin(t * 5 + ph) > 0.4 ? 1 : 0.15);
  return (<group position={p} rotation={rot} scale={s}>
    {/* truss */}
    <Box p={[0, wy, 0]} s={[2.6 + 2 * L, 0.14, 0.14]} color="#b8c0d0" line={2} />
    {/* core cylinder (horizontal) + end domes */}
    <Cyl p={[0, 0, 0]} rt={0.85} h={2.6} rot={[0, 0, PI / 2]} color="#eef1f7" line={3} />
    {[-1, 1].map((sd) => <Ball key={sd} p={[sd * 1.3, 0, 0]} r={0.85} s={[0.45, 1, 1]} color="#dfe4ee" ink={0.05} />)}
    {[-0.6, 0, 0.6].map((x) => <Cyl key={x} p={[x, 0, 0]} rt={0.88} h={0.06} rot={[0, 0, PI / 2]} color="#9aa6bd" line={1} />)}
    {/* server bay on the front with the AI core window */}
    <Box p={[0, 0, 0.78]} s={[1.5, 1.1, 0.5]} color="#2a3248" line={3} />
    <SPlane k="dc-rack" p={[0, 0, 1.035]} s={[1.36, 0.96]} px={[160, 112]} draw={rackFace(3)} />
    <Box p={[0, 0.82, 0.55]} s={[0.7, 0.36, 0.36]} color="#1b2130" line={2} />
    <SPlane k="dc-ai" p={[0, 0.82, 0.735]} s={[0.56, 0.26]} px={[128, 64]} draw={(c, W, H) => { c.fillStyle = "#10141f"; c.fillRect(0, 0, W, H); c.fillStyle = "#7fe9ff"; c.font = "900 46px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("AI", W / 2, H / 2 + 2); }} />
    <GlowS p={[0, 0.82, 0.85]} r={0.5 + 1.2 * core} color="rgba(110,230,255,1)" o={0.25 + 0.6 * core} />
    <GlowS p={[0, 0, 1.15]} r={0.9 + 1.4 * core} color="rgba(120,220,255,1)" o={0.15 + 0.45 * core} />
    {/* solar wings: two panels per side, unfolding outward along the truss */}
    {[-1, 1].map((sd) => <group key={sd} position={[sd * (1.6 + L / 2), wy, 0]} rotation={[-0.32, 0, 0]}>
      {[-1, 1].map((v) => <SPlane key={v} k="dc-solar" p={[0, v * 0.98, 0]} s={[L, 1.8]} px={[384, 160]} draw={solarCells} />)}
      <Box p={[0, 0, -0.03]} s={[L, 0.08, 0.06]} color="#c7cfdd" line={1} />
    </group>)}
    {/* radiators: tall finned panels above/below the core */}
    {[-1, 1].map((v) => <group key={v} position={[0, v * (0.9 + 1.25 * rad), -0.2]}>
      <Box p={[0, 0, 0]} s={[1.7, 2.3 * rad, 0.07]} color={radCol} line={2} />
      {[-0.55, -0.18, 0.18, 0.55].map((x) => <Box key={x} p={[x, 0, 0.05]} s={[0.04, 2.2 * rad, 0.03]} color={radiate > 0.3 ? "#ffc27a" : "#b8c0d0"} line={0} />)}
      {radiate > 0.01 ? <GlowS p={[0, 0, 0.25]} r={1.8} color="rgba(255,120,40,1)" o={0.5 * radiate} /> : null}
    </group>)}
    {radiate > 0.01 ? [-1, 1].map((v) => <HeatRings key={v} p={[0, v * (1.5 + 2.4 * rad), -0.2]} t={t + v} k={radiate} rot={[0, 0, 0]} size={3.2} />) : null}
    {/* comm dish pointing down */}
    <Cyl p={[0, -0.95, 0.35]} rt={0.05} h={0.4} color="#b8c0d0" line={1} />
    <Cyl p={[0, -1.25, 0.35]} rt={0.5} rb={0.08} h={0.28} color="#eef1f7" line={2} />
    {/* nav lights */}
    {[-1, 1].map((sd) => <GlowS key={sd} p={[sd * (1.6 + L), wy, 0.1]} r={0.35} color={sd < 0 ? "rgba(255,70,70,1)" : "rgba(80,255,140,1)"} o={0.9 * blink(sd)} />)}
    {/* down-beam */}
    {beam > 0.01 ? <>
      <mesh position={[0, -1.4 - beamLen / 2, 0.35]}><cylinderGeometry args={[0.35 + 0.3 * beam, 0.9 + 0.6 * beam, beamLen, 20, 1, true]} />{additive("#8ff0ff", 0.32 * beam)}</mesh>
      <mesh position={[0, -1.4 - beamLen / 2, 0.35]}><cylinderGeometry args={[0.12, 0.25, beamLen, 12, 1, true]} />{additive("#ffffff", 0.55 * beam)}</mesh>
      <GlowS p={[0, -1.5, 0.6]} r={1.6} color="rgba(150,240,255,1)" o={0.8 * beam} />
    </> : null}
  </group>);
};

/* ---------- flame (additive cones that flicker) ---------- */
export const Flame: React.FC<{ p: V3; t: number; k: number; len?: number; r?: number; rot?: V3 }> = ({ p, t, k, len = 3, r = 0.5, rot = [0, 0, 0] }) => {
  if (k <= 0.01) return null;
  const fl = 1 + 0.12 * Math.sin(t * 47) + 0.08 * Math.sin(t * 83), L = len * k * fl;
  return (<group position={p} rotation={rot}>
    <mesh position={[0, -L / 2, 0]}><coneGeometry args={[r * 1.1, L, 20, 1, true]} />{additive("#ff7a1a", 0.75)}</mesh>
    <mesh position={[0, -L * 0.33, 0]} rotation={[PI, 0, 0]}><coneGeometry args={[r * 0.75, L * 0.66, 16, 1, true]} />{additive("#ffe27a", 0.85)}</mesh>
    <mesh position={[0, -L * 0.2, 0]} rotation={[PI, 0, 0]}><coneGeometry args={[r * 0.4, L * 0.4, 12, 1, true]} />{additive("#ffffff", 0.9)}</mesh>
    <GlowS p={[0, -0.3, 0.3]} r={2.2 * r * 2 * k} color="rgba(255,170,60,1)" o={0.85 * k} />
  </group>);
};

/* ---------- smoke: puffs born at t0.. that grow, rise/spread and settle ---------- */
export const Smoke: React.FC<{ p: V3; t: number; t0: number; n?: number; spread?: number; rise?: number; size?: number; color?: string; dur?: number; life?: number }> = ({ p, t, t0, n = 14, spread = 4, rise = 1.2, size = 1.4, color = "#e9e6e1", dur = 1.6, life = 99 }) => {
  if (t < t0) return null;
  return (<>{Array.from({ length: n }, (_, i) => {
    const born = t0 + (i / n) * dur, age = t - born; if (age <= 0) return null;
    const a = (i * 2.39996) % (2 * PI), out = spread * (1 - Math.exp(-age * 1.6)) * (0.6 + 0.4 * hsh(i));
    const sc = size * (0.35 + 0.65 * (1 - Math.exp(-age * 2.2))) * (0.7 + 0.5 * hsh(i + 9)) * clamp(1 - (age - life) / 0.7); if (sc <= 0.01) return null;
    return <Ball key={i} p={[p[0] + Math.cos(a) * out, p[1] + sc * 0.6 + rise * age * (0.4 + hsh(i + 3)), p[2] + Math.sin(a) * out * 0.5]} r={sc} color={i % 3 ? color : "#d6d1ca"} ink={0.04} />;
  })}</>);
};

/* ---------- rocket ---------- */
// base of the engine bell at local y 0. legs 0 (folded) .. 1 (deployed). payload "servers" = open cage with racks under the nose.
export const Rocket: React.FC<{ p: V3; s?: number; rot?: V3; t: number; flame?: number; legs?: number; brand?: string; body?: string; band?: string; payload?: "servers" | "fairing"; H?: number; label?: string }> = ({ p, s = 1, rot = [0, 0, 0], t, flame = 0, legs = 0, brand, body = "#f4f6fb", band = "#1b2130", payload = "fairing", H = 7, label }) => {
  const R = 0.55, top = 0.55 + H;
  return (<group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 0.28, 0]} rt={0.32} rb={0.48} h={0.55} color="#5a6072" line={2} />
    <Cyl p={[0, 0.55 + H / 2, 0]} rt={R} h={H} color={body} line={3} />
    <Cyl p={[0, 0.8, 0]} rt={R + 0.01} h={0.4} color={band} line={2} />
    <Cyl p={[0, 0.55 + H * 0.72, 0]} rt={R + 0.01} h={0.18} color={band} line={1} />
    {/* fins / grid fins */}
    {[-1, 1].map((sd) => <Box key={sd} p={[sd * (R + 0.22), 1.1, 0]} s={[0.44, 0.9, 0.06]} rot={[0, 0, sd * 0.25]} color={band} line={2} />)}
    {/* landing legs (pivot at y 1.25, swing out) */}
    {legs > 0.01 ? [-1, 1].map((sd) => { const ang = sd * (0.12 + 0.5 * clamp(legs)); return <group key={"l" + sd} position={[sd * R * 0.95, 1.6, 0.08]} rotation={[0, 0, ang]}><Box p={[0, -0.85, 0]} s={[0.12, 1.8, 0.12]} color="#2b3142" line={2} /><Box p={[0, -1.75, 0]} s={[0.36, 0.08, 0.3]} color="#2b3142" line={1} /></group>; }) : null}
    {brand ? <LogoTexture brand={brand} p={[0, 0.55 + H * 0.42, R + 0.02]} w={H * 0.62} rot={[0, 0, PI / 2]} tone="color" /> : null}
    {label ? <SPlane k={"rk-" + label} p={[0, 0.55 + H * 0.42, R + 0.02]} s={[H * 0.55, 0.42]} rot={[0, 0, PI / 2]} px={[512, 64]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#1b2130"; c.font = "900 52px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, Hh / 2 + 3); }} /> : null}
    {payload === "servers" ? <group position={[0, top, 0]}>
      <Cyl p={[0, 0.05, 0]} rt={R + 0.06} h={0.1} color="#9aa6bd" line={2} />
      {[-0.27, 0.27].map((x, i) => <React.Fragment key={x}><Box p={[x, 0.75, 0]} s={[0.48, 1.3, 0.6]} color="#2a3248" line={2} /><SPlane k={"rk-rack" + i} p={[x, 0.75, 0.305]} s={[0.42, 1.2]} px={[64, 180]} draw={rackFace(7 + i)} /></React.Fragment>)}
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * (R + 0.02), 0.8, 0]} s={[0.06, 1.5, 0.06]} color="#c7cfdd" line={1} />)}
      <Box p={[0, 0.85, 0.33]} s={[1.1, 0.07, 0.03]} color="#ffc23a" line={1} /><Box p={[0, 0.35, 0.33]} s={[1.1, 0.07, 0.03]} color="#ffc23a" line={1} />
      <Cyl p={[0, 1.6, 0]} rt={R + 0.04} h={0.12} color="#9aa6bd" line={2} />
      <Cyl p={[0, 2.35, 0]} rt={0.04} rb={R + 0.04} h={1.4} color={body} line={3} />
      <GlowS p={[0, 0.8, 0.5]} r={0.7} color="rgba(90,255,160,1)" o={0.35 + 0.15 * Math.sin(t * 6)} />
    </group> : <Cyl p={[0, top + 0.8, 0]} rt={0.04} rb={R} h={1.6} color={body} line={3} />}
    <Flame p={[0, 0.02, 0]} t={t} k={flame} len={3.2} r={0.42} />
  </group>);
};

/* ---------- launch pad (deck + tower + water tower-ish tank) ---------- */
export const LaunchPad: React.FC<{ p: V3; s?: number; tower?: boolean; color?: string }> = ({ p, s = 1, tower = true, color = "#8d95a8" }) => (
  <group position={p} scale={s}>
    <Box p={[0, 0.2, 0]} s={[5, 0.4, 4]} color={color} line={3} />
    <Box p={[0, 0.42, 0]} s={[2.2, 0.06, 2.2]} color="#3b4256" line={2} />
    <SPlane k="pad-x" p={[0, 0.46, 0]} rot={[-PI / 2, 0, 0]} s={[2.0, 2.0]} px={[128, 128]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "#ffd23a"; c.lineWidth = 10; c.beginPath(); c.arc(W / 2, H / 2, W * 0.42, 0, 7); c.stroke(); c.beginPath(); c.moveTo(W * 0.25, H * 0.25); c.lineTo(W * 0.75, H * 0.75); c.moveTo(W * 0.75, H * 0.25); c.lineTo(W * 0.25, H * 0.75); c.stroke(); }} />
    {tower ? <group position={[-2.0, 0.4, -1.2]}>
      {[0, 1, 2, 3, 4, 5].map((k) => <Box key={k} p={[0, 0.8 + k * 1.6, 0]} s={[0.9, 0.08, 0.9]} color="#c0392b" line={1} />)}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Box key={i} p={[x * 0.42, 4.8, z * 0.42]} s={[0.08, 9.6, 0.08]} color="#c0392b" line={1} />)}
      {[0, 1, 2, 3, 4].map((k) => <Box key={"x" + k} p={[0, 1.6 + k * 1.6, 0.42]} s={[1.1, 0.06, 0.06]} rot={[0, 0, k % 2 ? 0.9 : -0.9]} color="#c0392b" line={0} />)}
      <Ball p={[0, 9.8, 0]} r={0.14} color="#ff3b3b" ink={0.03} />
    </group> : null}
  </group>
);

/* ---------- hyperbolic cooling tower (lathe) ---------- */
export const CoolingTower: React.FC<{ p: V3; h?: number; r?: number; color?: string }> = ({ p, h = 9, r = 3.2, color = "#cfc8ba" }) => {
  const geo = useMemo(() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const u = i / 16, k = (u - 0.72) / 0.72; pts.push(new THREE.Vector2(r * (0.6 + 0.4 * k * k), u * h)); } return new THREE.LatheGeometry(pts, 40); }, [h, r]);
  const tex = staticTex("tower" + color, [256, 256], (c, W, H) => { c.fillStyle = color; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(90,80,70,${0.06 + 0.06 * hsh(i)})`; c.fillRect(hsh(i + 2) * W, 0, 3 + 8 * hsh(i + 5), H * (0.2 + 0.5 * hsh(i + 7))); } c.fillStyle = "rgba(60,55,50,.35)"; c.fillRect(0, 0, W, H * 0.05); c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(0, H * 0.93, W, H * 0.07); });
  return (<group position={p}>
    <mesh geometry={geo}><meshToonMaterial map={tex} gradientMap={ramp} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geo} scale={[1.025, 1.0, 1.025]}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    <mesh position={[0, h - 0.02, 0]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[r * 0.84, r * 0.9, 40]} /><meshBasicMaterial color={INK} side={THREE.DoubleSide} /></mesh>
  </group>);
};
// steam column: puffs rising out of a tower top, density k (0 = off)
export const Steam: React.FC<{ p: V3; t: number; k: number; r?: number; n?: number; height?: number }> = ({ p, t, k, r = 2.4, n = 9, height = 9 }) => {
  if (k <= 0.01) return null;
  return (<>{Array.from({ length: n }, (_, i) => { const u = (t * 0.28 + i / n) % 1, sc = (0.6 + u * 1.9) * r * 0.55 * Math.min(1, k * 1.4) * (0.8 + 0.3 * hsh(i)); if (u > k * 1.05) return null;
    return <Ball key={i} p={[p[0] + Math.sin(i * 2.1 + u * 2) * r * 0.25 + u * r * 0.6, p[1] + u * height, p[2] + Math.cos(i * 1.7) * r * 0.2]} r={sc} color={i % 2 ? "#ffffff" : "#eef2f7"} ink={0.05} />; })}</>);
};

/* ---------- server rack (static LED face + a few blinking LEDs) ---------- */
export const ServerRack: React.FC<{ p: V3; w?: number; h?: number; d?: number; t: number; seed?: number; hot?: number; yaw?: number; line?: number }> = ({ p, w = 1.0, h = 2.6, d = 1.1, t, seed = 1, hot = 0, yaw = 0, line = 3 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box p={[0, h / 2, 0]} s={[w, h, d]} color={hot > 0.5 ? "#3a2026" : "#232a3c"} line={line} />
    <SPlane k={"rack" + (seed % 5)} p={[0, h / 2, d / 2 + 0.01]} s={[w * 0.92, h * 0.94]} px={[96, 256]} draw={rackFace(seed % 5)} />
    {[0, 1, 2].map((i) => { const on = Math.sin(t * (6 + i * 3) + seed * 2 + i) > 0.2; return on ? <GlowS key={i} p={[-w * 0.3 + i * w * 0.08, h * (0.25 + 0.27 * i), d / 2 + 0.05]} r={0.12} color={i === 1 ? "rgba(80,190,255,1)" : "rgba(80,255,150,1)"} o={0.9} /> : null; })}
    {hot > 0.01 ? <GlowS p={[0, h * 0.7, d / 2 + 0.2]} r={w * 1.2} color="rgba(255,90,40,1)" o={0.35 * hot} /> : null}
  </group>
);

/* ---------- wall outlet + plug ---------- */
export const Outlet: React.FC<{ p: V3; s?: number; rot?: V3; plate?: string }> = ({ p, s = 1, rot = [0, 0, 0], plate = "#f4f1ea" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[1.1, 1.6, 0.12]} color={plate} line={3} />
    {[0.38, -0.38].map((y) => <group key={y} position={[0, y, 0.07]}>
      <Box p={[0, 0, 0]} s={[0.78, 0.62, 0.04]} color="#e6e1d6" line={2} />
      {[-0.16, 0.16].map((x) => <Box key={x} p={[x, 0.06, 0.025]} s={[0.06, 0.2, 0.01]} color={INK} line={0} />)}
      <Box p={[0, -0.17, 0.025]} s={[0.1, 0.1, 0.01]} color={INK} line={0} />
    </group>)}
  </group>
);
export const Plug: React.FC<{ p: V3; s?: number; rot?: V3; color?: string }> = ({ p, s = 1, rot = [0, 0, 0], color = "#1b2130" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.5, 0.42, 0.5]} color={color} line={2} />
    {[-0.12, 0.12].map((x) => <Box key={x} p={[x, 0, 0.36]} s={[0.05, 0.14, 0.26]} color="#e6c36a" line={1} />)}
    <Cyl p={[0, 0, -0.35]} rt={0.1} rb={0.14} h={0.3} rot={[PI / 2, 0, 0]} color={color} line={1} />
  </group>
);

/* ---------- planet with clouds (texture) + atmosphere glow ---------- */
export const Planet: React.FC<{ p: V3; r: number; rotY?: number; tilt?: number; clouds?: number; atmo?: number }> = ({ p, r, rotY = 0, tilt = 0.2, clouds = 1, atmo = 0.7 }) => {
  const tex = staticTex("planet" + Math.round(clouds * 10), [1024, 512], (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, "#2c7be5"); grd.addColorStop(0.5, "#1c5fd0"); grd.addColorStop(1, "#2c7be5"); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const land: [number, number, number, number][] = [[180, 170, 130, 95], [250, 320, 75, 120], [520, 160, 120, 75], [570, 300, 85, 120], [770, 180, 180, 95], [860, 370, 75, 55], [60, 130, 55, 65]];
    for (const [x, y, rx, ry] of land) { g.fillStyle = "#43b85c"; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * PI * 2, w = 1 + 0.22 * Math.sin(a * 3 + x) + 0.12 * Math.sin(a * 7 + y); const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#c9b06a"; g.beginPath(); g.ellipse(x + rx * 0.2, y + ry * 0.1, rx * 0.3, ry * 0.25, 0.4, 0, 7); g.fill(); g.fillStyle = "#7ad66a"; g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.25, rx * 0.3, ry * 0.25, 0.3, 0, 7); g.fill(); }
    if (clouds > 0) { g.fillStyle = `rgba(255,255,255,${0.85 * clouds})`; for (let i = 0; i < 46; i++) { const x = hsh(i) * W, y = 40 + hsh(i + 50) * (H - 80), rx = 30 + hsh(i + 9) * 70; g.beginPath(); g.ellipse(x, y, rx, rx * 0.28, 0, 0, 7); g.ellipse(x + rx * 0.5, y - rx * 0.1, rx * 0.5, rx * 0.22, 0, 0, 7); g.fill(); } }
    g.fillStyle = "#f2f6ff"; g.fillRect(0, 0, W, 22); g.fillRect(0, H - 20, W, 20);
  });
  return (<group position={p} rotation={[tilt * 0.3, 0, tilt]}>
    <mesh rotation={[0, rotY, 0]}><sphereGeometry args={[r, 72, 48]} /><meshToonMaterial map={tex} gradientMap={ramp} /></mesh>
    <mesh><sphereGeometry args={[r * 1.004, 64, 40]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    {atmo > 0 ? <mesh><sphereGeometry args={[r * 1.045, 64, 40]} /><meshBasicMaterial color="#6ab8ff" transparent opacity={0.22 * atmo} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh> : null}
  </group>);
};

/* ---------- sun: disc + layered glow + slow rays ---------- */
export const Sun: React.FC<{ p: V3; r?: number; t?: number; o?: number }> = ({ p, r = 2, t = 0, o = 1 }) => (<>
  <mesh position={p}><sphereGeometry args={[r, 24, 18]} /><meshBasicMaterial color="#fff3b0" /></mesh>
  <GlowS p={p} r={r * 3.2} color="rgba(255,226,120,1)" o={0.85 * o} />
  <GlowS p={p} r={r * 7} color="rgba(255,190,90,1)" o={0.35 * o} />
  <SPlane k="sunrays" p={[p[0], p[1], p[2] - 0.5]} s={[r * 9, r * 9]} rot={[0, 0, t * 0.15]} px={[256, 256]} additive face o={0.45 * o} draw={(c, W, H) => { c.translate(W / 2, H / 2); for (let i = 0; i < 12; i++) { c.rotate(PI / 6); const g = c.createLinearGradient(0, 0, W / 2, 0); g.addColorStop(0, "rgba(255,230,150,.7)"); g.addColorStop(1, "rgba(255,230,150,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(0, -6); c.lineTo(W / 2, -18); c.lineTo(W / 2, 18); c.lineTo(0, 6); c.closePath(); c.fill(); } }} />
</>);

export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
