// v10.1 WINTER KIT (first used in videos/BlizzardCO.tsx). Logged in rules/ACTION-LIBRARY.md.
// Weather: Snowfall (instanced camera-facing flakes with wind + swirl), SnowGust (blowing streak sheets), SnowBurst (smashed-door snow blast), SnowGround (drift-sculpted
// toon snow with the Poly Haven snow-01 albedo), SnowCap / SnowLump / Icicles, PineTree.
// Suburb: SuburbHouse (two-storey gable house, siding, snowy roof, lit / dark windows, porch + steps + door, chimney, side furnace vent
// + gas meter), PicketFence, Mailbox, SnowShovel, PatternWall (wall with real window / door holes), SashWindow (sliding sash),
// HouseDoor (hinged leaf), StreetLight glow helpers.
// Home + safety: Mattress (+ tow rope), Quilt, Couch, Armchair, SpaceHeater (portable propane radiant heater, dial + glowing grid),
// COAlarm (ceiling CO detector: LCD ppm, red LED, sound rings), COHaze (stylised carbon-monoxide gas: drifting curling puffs, fill level,
// `o` -> 0 for "invisible"), COMolecule, Furnace + FluePipe + VentHood (exhaust puffs that back up when buried), Thermostat,
// Gurney, OxygenMask, WallClock helpers. Everything is toon-inked (v9 world ink) and deterministic in t.
import React, { useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball, RBox, ToonMesh, TOON_RAMP } from "./toon";
import { V3, useAsset, assetUrl, clamp, lerp, ModelGLB } from "./kit";
import { SPlane, GlowS, staticTex, Ring } from "./extra2";
import { Extrude, GlassPane } from "./extra";
import { Rod } from "./vehicles";
import { Shelf, Frame, Lamp, Plant } from "./props";
import type { Look } from "./puppet";

const PI = Math.PI;
const h1 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INKW = "#1e1714";

/* =================================== weather =================================== */
const flakeTex = () => staticTex("w-flake", [64, 64], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
/* Snowfall: n flakes in a box (centre c, size area) falling at `fall` u/s, blown by `wind` (u/s along x, rotate with yaw), curling with `swirl`.
   Flakes wrap around the box, so make it larger than the view. Camera-facing quads in ONE InstancedMesh (cheap on swangle). */
export const Snowfall: React.FC<{ t: number; c: V3; area: V3; n?: number; size?: number; wind?: number; fall?: number; swirl?: number; seed?: number; o?: number; color?: string; yaw?: number }> = ({ t, c, area, n = 700, size = 0.09, wind = 1.4, fall = 1.7, swirl = 0.35, seed = 1, o = 0.95, color = "#ffffff", yaw = 0 }) => {
  const { camera } = useThree(); const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: flakeTex(), transparent: true, depthWrite: false, opacity: o, color }), [o, color]);
  const R = useMemo(() => Array.from({ length: n }, (_, i) => [0, 1, 2, 3, 4].map((k) => h1(i * 1.37 + k * 7.1 + seed * 13.3))), [n, seed]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return; const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let i = 0; i < n; i++) { const [a, b, cc, d, e] = R[i]; const sp = fall * (0.7 + 0.6 * d), ws = wind * (0.75 + 0.5 * e);
      const y = (((b * area[1] - t * sp) % area[1]) + area[1]) % area[1];
      const lx = (((a * area[0] + t * ws + Math.sin(t * 1.3 + i) * swirl) % area[0]) + area[0]) % area[0] - area[0] / 2, lz = (cc - 0.5) * area[2] + Math.cos(t * 1.1 + i * 0.7) * swirl * 0.6;
      P.set(c[0] + lx * cy + lz * sy, c[1] + y, c[2] - lx * sy + lz * cy); const s = size * (0.55 + 0.9 * e); S.set(s, s, s); M.compose(P, camera.quaternion, S); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, n]} frustumCulled={false} />;
};
const gustTex = () => staticTex("w-gust2", [512, 256], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const x = h1(i * 3.1) * W, y = h1(i * 5.7) * H, L = 90 + h1(i * 9.1) * 200, th = 3 + h1(i * 2.2) * 6; const g = c.createLinearGradient(x, 0, x + L, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, `rgba(240,246,255,${0.25 + h1(i) * 0.4})`); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.beginPath(); c.ellipse(x + L / 2, y, L / 2, th, -0.12, 0, PI * 2); c.fill(); if (x + L > W) { c.beginPath(); c.ellipse(x + L / 2 - W, y, L / 2, th, -0.12, 0, PI * 2); c.fill(); } } });
/* SnowGust: wind-driven snow streak sheets (scrolling texture, several depths). Planes face +z (rotate with yaw). */
export const SnowGust: React.FC<{ t: number; c: V3; area: [number, number, number]; sheets?: number; speed?: number; o?: number; yaw?: number }> = ({ t, c, area, sheets = 3, speed = 1, o = 0.55, yaw = 0 }) => {
  const base = gustTex();
  const texs = useMemo(() => Array.from({ length: sheets }, () => { const x = base.clone(); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.needsUpdate = true; return x; }), [base, sheets]);
  return (<group position={c} rotation={[0, yaw, 0]}>{texs.map((tx, i) => { const k = sheets === 1 ? 0.5 : i / (sheets - 1), z = (k - 0.5) * area[2];
    tx.repeat.set(area[0] / 14, area[1] / 7); tx.offset.set(-(t * speed * (0.55 + i * 0.22)) % 1, (i * 0.37 + Math.sin(t * 0.7 + i) * 0.02) % 1);
    const gust = 0.6 + 0.4 * Math.sin(t * 1.3 + i * 1.7);
    return <mesh key={i} position={[0, area[1] / 2, z]}><planeGeometry args={[area[0], area[1]]} /><meshBasicMaterial map={tx} transparent opacity={o * gust * (0.6 + 0.4 * k)} depthWrite={false} side={THREE.DoubleSide} /></mesh>; })}</group>);
};
/* SnowGround: drift-sculpted snow. drifts = ridges along segments (a -> b, x/z world) with height h and width r (gaussian across).
   heights may change per frame (rising drifts): geometry is updated in place. tex = Poly Haven snow-01 albedo (toon-ramped). */
export type Drift = { a: [number, number]; b: [number, number]; h: number; r: number };
export const snowHeight = (x: number, z: number, drifts: Drift[], base = 0, bump = 0.06) => {
  let y = base + bump * (Math.sin(x * 0.9 + z * 0.4) * 0.6 + Math.sin(x * 0.37 - z * 1.1) * 0.4);
  for (const d of drifts) { const ax = d.a[0], az = d.a[1], bx = d.b[0] - ax, bz = d.b[1] - az, L2 = bx * bx + bz * bz || 1e-6, u = clamp(((x - ax) * bx + (z - az) * bz) / L2), px = ax + bx * u, pz = az + bz * u, dd = Math.hypot(x - px, z - pz);
    y += d.h * Math.exp(-(dd * dd) / (d.r * d.r)); }
  return y;
};
export const SnowGround: React.FC<{ p?: V3; s: [number, number]; seg?: [number, number]; drifts?: Drift[]; color?: string; tile?: number; bump?: number; tex?: boolean }> = ({ p = [0, 0, 0], s, seg = [80, 80], drifts = [], color = "#eef3ff", tile = 6, bump = 0.06, tex = true }) => {
  const img = useAsset("tex:snow-01-diff", () => new THREE.TextureLoader().loadAsync(assetUrl("textures/snow-01/diff.jpg")));
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(s[0], s[1], seg[0], seg[1]); g.rotateX(-PI / 2); return g; }, [s[0], s[1], seg[0], seg[1]]);
  const key = JSON.stringify(drifts) + bump;
  useMemo(() => { const pos = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + p[0], z = pos.getZ(i) + p[2]; pos.setY(i, snowHeight(x, z, drifts, 0, bump)); } pos.needsUpdate = true; geo.computeVertexNormals(); }, [geo, key, p[0], p[2]]);
  const map = useMemo(() => { if (!img || !tex) return null; const t = (img as THREE.Texture).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(s[0] / tile, s[1] / tile); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }, [img, tex, s[0], s[1], tile]);
  return <mesh geometry={geo} position={p}><meshToonMaterial color={color} map={map} gradientMap={TOON_RAMP} /></mesh>;
};
/* SnowCap: rounded snow slab lying on top of a surface (p = centre of the cap's bottom face). */
export const SnowCap: React.FC<{ p: V3; s: [number, number]; th?: number; rot?: V3; color?: string }> = ({ p, s, th = 0.22, rot, color = "#f4f8ff" }) => (
  <group position={p} rotation={rot}><RBox p={[0, th / 2, 0]} s={[s[0], th, s[1]]} r={Math.min(th * 0.48, 0.12)} color={color} line={2} /></group>
);
/* SnowBurst: one-shot blast of snow chunks + powder when a door / window is smashed open at t0 (ballistic with air drag, settles on the
   floor at y = floor). dir = main blast direction (world, horizontal), spread = cone half-width (rad). Deterministic in t. */
const clumpDraw = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.clearRect(0, 0, W, H); c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.42, H * 0.4, 0, 0, 7); c.fillStyle = "#f7faff"; c.fill();
  c.save(); c.clip(); c.beginPath(); c.ellipse(W * 0.62, H * 0.66, W * 0.38, H * 0.3, -0.4, 0, 7); c.fillStyle = "#c6d4ee"; c.fill(); c.restore();
  c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.42, H * 0.4, 0, 0, 7); c.strokeStyle = "rgba(60,48,58,.55)"; c.lineWidth = 3; c.stroke();
};
export const SnowBurst: React.FC<{ p: V3; t: number; t0: number; dir?: V3; n?: number; speed?: number; spread?: number; s?: number; floor?: number; color?: string }> = ({ p, t, t0, dir = [1, 0, 0], n = 44, speed = 7, spread = 0.75, s = 1, floor = 0.05, color = "#f2f7ff" }) => {
  const dt = t - t0;
  if (dt < 0 || dt > 1.8) return null;
  const hh = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const yaw0 = Math.atan2(dir[2], dir[0]), drag = (1 - Math.exp(-2.6 * dt)) / 2.6, fade = clamp(1 - (dt - 1.2) / 0.6);
  return (<group>
    {Array.from({ length: n }, (_, i) => {
      const a = yaw0 + (hh(i, 1) - 0.5) * 2 * spread, el = (hh(i, 2) - 0.25) * spread * 1.2, v = speed * (0.45 + 0.9 * hh(i, 3));
      const x = p[0] + Math.cos(a) * Math.cos(el) * v * drag, z = p[2] + Math.sin(a) * Math.cos(el) * v * drag;
      const y = Math.max(floor, p[1] + (hh(i, 4) - 0.5) * 1.6 * s + Math.sin(el) * v * drag - 3.2 * dt * dt);
      const d = s * (0.07 + 0.16 * hh(i, 5)) * (y <= floor + 0.001 ? 0.75 : 1) * fade + 0.001;
      // unlit camera-facing clumps: stay snow-white under coloured mood lights (lit toon balls turn into pink "bubbles")
      return <SPlane key={i} k="snowclump" p={[x, y, z]} s={[d, d * 0.86]} px={[48, 42]} face draw={clumpDraw} />;
    })}
    {Array.from({ length: 6 }, (_, i) => {
      const k = clamp(dt / (0.7 + 0.15 * i)), a = yaw0 + (hh(i, 7) - 0.5) * spread, d = speed * 0.32 * (0.4 + 0.6 * hh(i, 8)) * Math.sqrt(k);
      return <GlowS key={"pw" + i} p={[p[0] + Math.cos(a) * d, p[1] + (hh(i, 9) - 0.45) * 1.4 * s + 0.4 * k, p[2] + Math.sin(a) * d]} r={s * (0.7 + 1.5 * k)} color="rgba(238,245,255,1)" o={0.62 * (1 - k)} />;
    })}
  </group>);
};
export const SnowLump: React.FC<{ p: V3; r: number; sy?: number; color?: string }> = ({ p, r, sy = 0.45, color = "#f1f6ff" }) => <Ball p={p} r={r} s={[1, sy, 1]} color={color} ink={0.03} />;
export const Icicles: React.FC<{ p: V3; w: number; n?: number; len?: number; seed?: number; rot?: V3 }> = ({ p, w, n = 8, len = 0.5, seed = 1, rot }) => (
  <group position={p} rotation={rot}>{Array.from({ length: n }, (_, i) => { const L = len * (0.45 + 0.75 * h1(i * 3.3 + seed)); return <Cyl key={i} p={[-w / 2 + (i + 0.5) * (w / n) + (h1(i + seed) - 0.5) * 0.08, -L / 2, 0]} rt={0.045 + 0.03 * h1(i * 1.7 + seed)} rb={0.004} h={L} color="#cfe8ff" line={1.5} />; })}</group>
);
export const PineTree: React.FC<{ p: V3; s?: number; snow?: number; color?: string }> = ({ p, s = 1, snow = 1, color = "#1f5a46" }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.6, 0]} rt={0.18} rb={0.24} h={1.2} color="#5a3a22" />
    {[[1.0, 2.2, 1.9], [2.2, 1.75, 1.7], [3.3, 1.3, 1.5], [4.25, 0.85, 1.25]].map(([y, r, hh], i) => <group key={i}>
      <Cyl p={[0, y + hh / 2, 0]} rt={0.02} rb={r} h={hh} color={color} />
      {snow > 0 ? <Cyl p={[0, y + hh * 0.62 + 0.02, 0]} rt={0.02} rb={r * 0.62 * (0.6 + 0.4 * snow)} h={hh * 0.66} color="#f2f7ff" line={1.5} /> : null}
    </group>)}
  </group>
);

/* =================================== suburb =================================== */
const sidingDraw = (col: string, ink = "rgba(20,16,30,.32)", gap = 26) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = col; c.fillRect(0, 0, W, H); for (let y = gap; y < H; y += gap) { c.fillStyle = "rgba(255,255,255,.10)"; c.fillRect(0, y - gap + 2, W, 4); c.fillStyle = ink; c.fillRect(0, y - 3, W, 3); } };
/* SuburbHouse: front faces +z; origin = ground centre of the footprint. lit = window warm glow 0..1, dark windows get a cool reflection;
   alarm = red pulse visible through the open door / windows (CO alarm inside). vent = side ("+x" | "-x") of the furnace exhaust hood (at y 0.7). */
export type HouseProps = { p: V3; yaw?: number; w?: number; d?: number; h?: number; siding?: string; trim?: string; roof?: string; door?: string; lit?: number; snowRoof?: number; doorOpen?: number; alarm?: number; vent?: "+x" | "-x" | "both"; ventSnow?: number; porchLight?: number; icicles?: boolean; chimney?: boolean; t?: number; k?: string; curtains?: string; hideFront?: boolean; s?: number; room?: boolean; winOpen?: number; wallpaper?: string; frost?: number; winKind?: "sash" | "casement" };
export const SuburbHouse: React.FC<HouseProps> = ({ p, yaw = 0, w = 10, d = 8, h = 8.4, siding = "#7d97b8", trim = "#f4f3ee", roof = "#4a3a46", door = "#b8323a", lit = 0, snowRoof = 1, doorOpen = 0, alarm = 0, vent = "+x", ventSnow = 0, porchLight = 0, icicles = true, chimney = true, t = 0, k = "h", curtains = "#e8c27a", hideFront = false, s = 1, room = false, winOpen = 0, wallpaper = "#f1d3a2", frost = 0, winKind = "sash" }) => {
  const H1 = h / 2, rh = 3.4, ov = 0.5; // storey height, roof rise, eave overhang
  const winY = [2.3, 2.3 + H1], winX = [-w * 0.3, w * 0.3], WW = 2.0, WH = 2.4;
  const sl = Math.atan2(rh, d / 2 + ov), slabL = Math.hypot(d / 2 + ov, rh);
  const glow = (x: number, y: number) => lit > 0 ? <GlowS p={[x, y, d / 2 + 0.6]} r={2.4} color="rgba(255,190,110,1)" o={0.32 * lit} /> : null;
  const Win = ({ x, y, side }: { x: number; y: number; side?: boolean }) => (<group position={[x, y, d / 2 + 0.06]}>
    <SPlane k={`${k}-win-${lit > 0 ? "on" : "off"}-${curtains}`} p={[0, 0, 0.02]} s={[WW, WH]} px={[170, 210]} draw={(c, W, Hh) => { if (lit > 0) { const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#ffcf7a"); g.addColorStop(1, "#ff9a48"); c.fillStyle = g; c.fillRect(0, 0, W, Hh); c.fillStyle = curtains; c.fillRect(0, 0, W * 0.22, Hh); c.fillRect(W * 0.78, 0, W * 0.22, Hh); c.fillStyle = "rgba(120,60,20,.25)"; c.fillRect(0, Hh * 0.82, W, Hh * 0.18); } else { const g = c.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, "#22305a"); g.addColorStop(1, "#0f1530"); c.fillStyle = g; c.fillRect(0, 0, W, Hh); c.fillStyle = "rgba(200,220,255,.22)"; c.beginPath(); c.moveTo(W * 0.15, Hh); c.lineTo(W * 0.45, 0); c.lineTo(W * 0.62, 0); c.lineTo(W * 0.32, Hh); c.fill(); } c.strokeStyle = "#f4f3ee"; c.lineWidth = 8; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, Hh); c.moveTo(0, Hh / 2); c.lineTo(W, Hh / 2); c.stroke(); }} />
    <Box p={[0, WH / 2 + 0.08, 0]} s={[WW + 0.36, 0.16, 0.2]} color={trim} line={2} /><Box p={[0, -WH / 2 - 0.1, 0.08]} s={[WW + 0.5, 0.18, 0.36]} color={trim} line={2} />
    {[-1, 1].map((sd) => <Box key={sd} p={[sd * (WW / 2 + 0.08), 0, 0]} s={[0.16, WH + 0.2, 0.2]} color={trim} line={2} />)}
    {[-1, 1].map((sd) => <Box key={"sh" + sd} p={[sd * (WW / 2 + 0.55), 0, -0.02]} s={[0.62, WH + 0.1, 0.08]} color={roof} line={2} />)}
    {snowRoof > 0 ? <SnowCap p={[0, -WH / 2 - 0.01, 0.12]} s={[WW + 0.4, 0.36]} th={0.14 * snowRoof} /> : null}
    {side ? null : null}
  </group>);
  const ventX = (sd: number) => sd * (w / 2 + 0.02);
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    {/* foundation + walls */}
    <Box p={[0, 0.35, 0]} s={[w + 0.2, 0.7, d + 0.2]} color="#8c8a92" line={2} />
    {room ? <>
      {/* hollow shell: back, sides, top; the front is a PatternWall with a real hole for the ground-floor left window */}
      <Box p={[0, 0.7 + (h - 0.7) / 2, -d / 2 + 0.15]} s={[w, h - 0.7, 0.3]} color={siding} line={2.5} />
      {[-1, 1].map((sd) => <Box key={"sw" + sd} p={[sd * (w / 2 - 0.15), 0.7 + (h - 0.7) / 2, 0]} s={[0.3, h - 0.7, d]} color={siding} line={2.5} />)}
      <Box p={[0, h - 0.15, 0]} s={[w, 0.3, d]} color={siding} line={2} />
      <PatternWall k={`${k}-front-room-${siding}`} z={d / 2 - 0.15} x0={-w / 2} x1={w / 2} h={h} holes={[{ x: winX[0], w: WW, y0: winY[0] - WH / 2, y1: winY[0] + WH / 2 }]} color={siding} draw={sidingDraw(siding)} />
      {/* the lit ground-floor room behind that window */}
      <Box p={[-w / 4, H1 + 0.6, d / 2 - 2.2]} s={[w / 2 - 0.3, 0.2, 4.2]} color="#efe2cc" line={1.5} />
      <Box p={[-w / 4, 0.74, d / 2 - 2.2]} s={[w / 2 - 0.3, 0.08, 4.2]} color="#8a5a3a" line={1.5} />
      <Box p={[-w / 4, (H1 + 1.3) / 2, d / 2 - 4.3]} s={[w / 2 - 0.3, H1, 0.1]} color={wallpaper} line={1.5} />
      {[-w / 2 + 0.36, -0.2].map((x, i) => <Box key={"rw" + i} p={[x, (H1 + 1.3) / 2, d / 2 - 2.2]} s={[0.1, H1, 4.2]} color={wallpaper} line={1.5} />)}
      {lit > 0 ? <pointLight position={[winX[0], 3.2, d / 2 - 1.4]} color="#ffb870" intensity={2.2 * lit} distance={10} decay={1.3} /> : null}
      {[-1, 1].map((sd) => <Box key={"cu" + sd} p={[winX[0] + sd * (WW / 2 + 0.12), winY[0] + 0.15, d / 2 - 0.45]} s={[0.42, WH + 0.6, 0.08]} color={curtains} line={1.5} />)}
      <SashWindow p={[winX[0], winY[0], d / 2 - 0.1]} w={WW} h={WH} open={winOpen} frost={frost} t={t} kind={winKind} />
    </> : <>
      <Box p={[0, 0.7 + (h - 0.7) / 2, 0]} s={[w, h - 0.7, d]} color={siding} line={2.5} />
      {!hideFront ? <SPlane k={`${k}-sid-front-${siding}`} p={[0, 0.7 + (h - 0.7) / 2, d / 2 + 0.012]} s={[w, h - 0.7]} px={[512, 420]} draw={sidingDraw(siding)} /> : null}
    </>}
    {[-1, 1].map((sd) => <SPlane key={sd} k={`${k}-sid-side-${siding}`} p={[sd * (w / 2 + 0.012), 0.7 + (h - 0.7) / 2, 0]} rot={[0, sd * PI / 2, 0]} s={[d, h - 0.7]} px={[420, 420]} draw={sidingDraw(siding)} />)}
    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz], i) => <Box key={i} p={[sx * (w / 2 - 0.08), h / 2 + 0.35, sz * (d / 2 - 0.08)]} s={[0.3, h - 0.7, 0.3]} color={trim} line={2} />)}
    <Box p={[0, H1 + 0.6, d / 2 + 0.05]} s={[w + 0.1, 0.22, 0.14]} color={trim} line={2} />
    {/* gable roof: two slabs + gable ends + ridge */}
    {[-1, 1].map((sd) => <group key={sd}>
      <Box p={[0, h + rh / 2, sd * (d / 4 + ov / 2)]} rot={[sd * sl, 0, 0]} s={[w + 2 * ov, 0.32, slabL]} color={roof} line={2.5} />
      {snowRoof > 0 ? <group position={[0, h + rh / 2 + 0.22 * Math.cos(sl), sd * (d / 4 + ov / 2) + sd * 0.22 * Math.sin(sl)]} rotation={[sd * sl, 0, 0]}><RBox p={[0, 0.1 + 0.14 * snowRoof, 0]} s={[w + 2 * ov - 0.1, 0.2 + 0.28 * snowRoof, slabL - 0.1]} r={0.14} color="#f3f7ff" line={2} /></group> : null}
    </group>)}
    {[-1, 1].map((sd) => <Extrude key={sd} pts={[[-d / 2, 0], [d / 2, 0], [0, rh]]} depth={0.3} color={siding} p={[sd * (w / 2 - 0.1), h, 0]} rot={[0, PI / 2, 0]} line={3} />)}
    {[-1, 1].map((sd) => <SPlane key={"gw" + sd} k={`${k}-gablewin-${lit > 0}`} p={[sd * (w / 2 + 0.06), h + 1.2, 0]} rot={[0, sd * PI / 2, 0]} s={[1.0, 1.0]} px={[96, 96]} draw={(c, W, Hh) => { c.fillStyle = trim; c.beginPath(); c.arc(W / 2, Hh / 2, W / 2, 0, PI * 2); c.fill(); c.fillStyle = lit > 0 ? "#ffc070" : "#1c2648"; c.beginPath(); c.arc(W / 2, Hh / 2, W / 2 - 10, 0, PI * 2); c.fill(); }} />)}
    {/* chimney */}
    {chimney ? <group position={[-w * 0.28, h + rh * 0.55, -d * 0.12]}><Box p={[0, 0.9, 0]} s={[1.0, 3.0, 1.0]} color="#a0483a" line={2.5} /><Box p={[0, 2.45, 0]} s={[1.2, 0.2, 1.2]} color="#7a3a30" line={2} /><SnowCap p={[0, 2.55, 0]} s={[1.18, 1.18]} th={0.25} /></group> : null}
    {/* windows (front): 2 per floor, the ground-floor right one replaced by the door bay */}
    {room ? null : <Win x={winX[0]} y={winY[0]} />}<Win x={winX[0]} y={winY[1]} /><Win x={winX[1]} y={winY[1]} />
    {glow(winX[0], winY[0])}{glow(winX[0], winY[1])}{glow(winX[1], winY[1])}
    {/* door bay + porch */}
    <group position={[winX[1], 0.7, d / 2]}>
      {[-1, 1].map((sd) => <Box key={"jb" + sd} p={[sd * 1.0, 1.75, 0.06]} s={[0.3, 3.6, 0.2]} color={trim} line={2} />)}
      <Box p={[0, 3.45, 0.06]} s={[2.3, 0.3, 0.2]} color={trim} line={2} />
      <Box p={[0, 1.65, 0.035]} s={[1.7, 3.3, 0.03]} color={alarm > 0 ? "#2a0d14" : "#1b1a24"} line={1} />
      {alarm > 0 ? <GlowS p={[0, 2.4, 0.2]} r={1.6} color="rgba(255,40,40,1)" o={alarm * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 7), 3))} /> : null}
      <group position={[-0.85, 0, 0.06]} rotation={[0, doorOpen * 1.65, 0]}>
        <Box p={[0.85, 1.65, 0]} s={[1.7, 3.3, 0.14]} color={door} line={2.5} />
        {[[0.45, 2.45], [1.25, 2.45], [0.45, 1.0], [1.25, 1.0]].map(([x, y], i) => <Box key={i} p={[x, y, 0.08]} s={[0.55, 1.1, 0.04]} color={door} line={1.5} />)}
        <Ball p={[1.45, 1.6, 0.12]} r={0.08} color="#e9c25a" ink={0.02} />
        <Box p={[0.85, 3.0, 0.08]} s={[0.9, 0.3, 0.03]} color="#ffd9a0" line={1} />
      </group>
      {/* porch deck, steps, posts, roof */}
      <Box p={[0, -0.12, 1.1]} s={[3.6, 0.24, 2.2]} color="#9a7a5a" line={2} />
      {[0, 1].map((i) => <Box key={i} p={[0, -0.42 - i * 0.3 + 0.12, 2.45 + i * 0.5]} s={[2.4, 0.3, 0.5]} color="#8a6a4a" line={2} />)}
      {[-1, 1].map((sd) => <Cyl key={sd} p={[sd * 1.65, 1.55, 2.05]} rt={0.12} h={3.4} color={trim} line={2} />)}
      <Box p={[0, 3.35, 1.1]} rot={[0.12, 0, 0]} s={[3.9, 0.2, 2.6]} color={roof} line={2} />
      {snowRoof > 0 ? <SnowCap p={[0, 3.47, 1.15]} rot={[0.12, 0, 0]} s={[3.8, 2.5]} th={0.22 * snowRoof} /> : null}
      {icicles ? <Icicles p={[0, 3.18, 2.38]} w={3.6} n={9} len={0.45} seed={3} /> : null}
      <Box p={[1.05, 2.75, 0.2]} s={[0.22, 0.34, 0.2]} color="#2b2d36" line={1.5} />
      {porchLight > 0 ? <><GlowS p={[1.05, 2.72, 0.42]} r={0.5} color="rgba(255,230,160,1)" o={0.9 * porchLight} /><GlowS p={[1.05, 2.5, 0.8]} r={2.6} color="rgba(255,200,120,1)" o={0.28 * porchLight} /></> : null}
      {[-1, 1].map((sd) => <group key={"rail" + sd}><Box p={[sd * 1.65, 0.62, 1.1]} s={[0.1, 0.08, 2.0]} color={trim} line={1.5} />{[0.4, 0.9, 1.4, 1.9].map((z) => <Box key={z} p={[sd * 1.65, 0.3, z]} s={[0.06, 0.6, 0.06]} color={trim} line={1} />)}</group>)}
    </group>
    {/* eave icicles */}
    {icicles ? [-1, 1].map((sd) => <Icicles key={sd} p={[sd * w * 0.25, h - 0.05, d / 2 + ov]} w={w * 0.45} n={10} len={0.65} seed={sd + 5} />) : null}
    {/* side furnace vent hoods + gas meter */}
    {(vent === "both" ? [-1, 1] : [vent === "+x" ? 1 : -1]).map((sd) => <group key={"v" + sd} position={[ventX(sd), 1.05, -d * 0.18]} rotation={[0, sd * PI / 2, 0]}><VentHood p={[0, 0, 0]} /></group>)}
    {(vent === "both" ? [-1, 1] : [vent === "+x" ? 1 : -1]).map((sd) => <group key={"m" + sd} position={[ventX(sd), 1.6, d * 0.18]} rotation={[0, sd * PI / 2, 0]}><GasMeter /></group>)}
    {void ventSnow}
  </group>);
};
/* VentHood: high-efficiency furnace exhaust/intake on a wall (faces +z locally): PVC pipe stub + louvered hood. */
export const VentHood: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0.02]} s={[0.9, 0.9, 0.06]} color="#d8d6cf" line={2} />
    <Cyl p={[0, 0, 0.3]} rt={0.2} h={0.55} color="#eeeeea" rot={[PI / 2, 0, 0]} line={2} />
    <Box p={[0, 0.02, 0.62]} s={[0.62, 0.55, 0.22]} color="#c9c7c0" line={2} />
    {[-0.15, 0, 0.15].map((y) => <Box key={y} p={[0, y, 0.74]} s={[0.52, 0.05, 0.04]} color="#8e8c86" line={1} />)}
  </group>
);
export const GasMeter: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}><Box p={[0, 0, 0.25]} s={[0.6, 0.7, 0.45]} color="#a9b0ba" line={2} /><Cyl p={[0, 0.1, 0.5]} rt={0.16} h={0.06} color="#f2f2ee" rot={[PI / 2, 0, 0]} line={1.5} /><Rod a={[0, -0.35, 0.25]} b={[0, -1.4, 0.25]} r={0.05} color="#e3c23a" /></group>
);
export const PicketFence: React.FC<{ a: [number, number]; b: [number, number]; h?: number; color?: string; snow?: number; gap?: number }> = ({ a, b, h = 1.6, color = "#f2f0ea", snow = 1, gap = 0.42 }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.max(2, Math.floor(L / gap));
  return (<group position={[a[0], 0, a[1]]} rotation={[0, yaw, 0]}>
    {[0.45, 1.1].map((y) => <Box key={y} p={[L / 2, y, 0]} s={[L, 0.12, 0.08]} color={color} line={1.5} />)}
    {Array.from({ length: n }, (_, i) => <group key={i} position={[(i + 0.5) * (L / n), 0, 0.07]}><Box p={[0, h / 2, 0]} s={[0.2, h, 0.06]} color={color} line={1.5} />{snow > 0 ? <SnowCap p={[0, h, 0]} s={[0.24, 0.12]} th={0.1 * snow} /> : null}</group>)}
    {snow > 0 ? <SnowCap p={[L / 2, 1.16, -0.02]} s={[L, 0.14]} th={0.08 * snow} /> : null}
  </group>);
};
export const Mailbox: React.FC<{ p: V3; yaw?: number; color?: string }> = ({ p, yaw = 0, color = "#2f5fae" }) => (
  <group position={p} rotation={[0, yaw, 0]}><Box p={[0, 0.8, 0]} s={[0.16, 1.6, 0.16]} color="#6a4a2a" line={1.5} /><RBox p={[0, 1.8, 0]} s={[0.5, 0.48, 0.9]} r={0.2} color={color} /><Box p={[0.27, 1.95, 0.25]} s={[0.04, 0.4, 0.08]} color="#e5233a" line={1} /><SnowCap p={[0, 2.03, 0]} s={[0.48, 0.86]} th={0.18} /></group>
);
export const SnowShovel: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot }) => (
  <group position={p} rotation={rot}><Cyl p={[0, 1.0, 0]} rt={0.04} h={2.0} color="#c8874a" line={1.5} /><Box p={[0, 2.05, 0]} s={[0.36, 0.08, 0.08]} color="#2b2d36" line={1.5} /><Box p={[0, -0.05, 0.08]} s={[0.9, 0.7, 0.05]} rot={[0.35, 0, 0]} color="#2f6bff" line={2} /></group>
);
/* PatternWall: a wall (faces +z) from x0..x1, height h, with real rectangular holes (windows/doors) + a patterned SPlane skin with matching cut-outs. */
export type Hole = { x: number; w: number; y0: number; y1: number };
export const PatternWall: React.FC<{ k: string; z: number; x0: number; x1: number; h: number; holes?: Hole[]; color: string; th?: number; draw?: (c: CanvasRenderingContext2D, W: number, H: number) => void; base?: string; rot?: V3; p?: V3 }> = ({ k, z, x0, x1, h, holes = [], color, th = 0.3, draw, base, rot, p = [0, 0, 0] }) => {
  const segs: [number, number, number, number][] = []; const hs = [...holes].sort((a, b) => a.x - b.x); let cur = x0;
  for (const o of hs) { const l = o.x - o.w / 2, r = o.x + o.w / 2; if (l > cur) segs.push([cur, l, 0, h]); if (o.y0 > 0) segs.push([l, r, 0, o.y0]); if (o.y1 < h) segs.push([l, r, o.y1, h]); cur = r; }
  if (cur < x1) segs.push([cur, x1, 0, h]);
  const W = x1 - x0, px: [number, number] = [Math.min(1024, Math.round(W * 40)), Math.min(1024, Math.round(h * 40))];
  return (<group position={p} rotation={rot}>
    {segs.map(([a, b, y0, y1], i) => <Box key={i} p={[(a + b) / 2, (y0 + y1) / 2, z]} s={[b - a, y1 - y0, th]} color={color} line={2} />)}
    {draw ? <SPlane k={k} p={[(x0 + x1) / 2, h / 2, z + th / 2 + 0.01]} s={[W, h]} px={px} draw={(c, CW, CH) => { draw(c, CW, CH); for (const o of hs) c.clearRect(((o.x - o.w / 2 - x0) / W) * CW, CH - (o.y1 / h) * CH, (o.w / W) * CW, ((o.y1 - o.y0) / h) * CH); }} /> : null}
    {base ? <Box p={[(x0 + x1) / 2, 0.15, z + th / 2 + 0.04]} s={[W, 0.3, 0.08]} color={base} line={1.5} /> : null}
  </group>);
};
/* SashWindow: double-hung window that fits a PatternWall hole (centre p, faces +z). open 0..1 lifts the lower sash; frost 0..1 = icy corners. */
export const SashWindow: React.FC<{ p: V3; w?: number; h?: number; open?: number; frame?: string; frost?: number; t?: number; rot?: V3; kind?: "sash" | "casement" }> = ({ p, w = 2.2, h = 2.6, open = 0, frame = "#f4f3ee", frost = 0, t = 0, rot, kind = "sash" }) => {
  const sh = h / 2, lift = open * sh * 0.92;
  const frostDraw = (c: CanvasRenderingContext2D, W: number, H: number) => { c.clearRect(0, 0, W, H); for (const [cx2, cy2] of [[0, 0], [W, 0], [0, H], [W, H]]) { const g = c.createRadialGradient(cx2, cy2, 0, cx2, cy2, W * 0.55); g.addColorStop(0, "rgba(235,245,255,.85)"); g.addColorStop(0.6, "rgba(220,235,255,.25)"); g.addColorStop(1, "rgba(220,235,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); } c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const a = h1(i) * PI * 2, r0 = 6 + h1(i * 2) * 40, x = (i % 2 ? W - 10 : 10) + Math.cos(a) * r0, y = (i % 3 ? H - 10 : 10) + Math.sin(a) * r0; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); } };
  return (<group position={p} rotation={rot}>
    {[-1, 1].map((sd) => <Box key={sd} p={[sd * (w / 2 + 0.08), 0, 0]} s={[0.16, h + 0.3, 0.34]} color={frame} line={2} />)}
    <Box p={[0, h / 2 + 0.08, 0]} s={[w + 0.32, 0.16, 0.34]} color={frame} line={2} /><Box p={[0, -h / 2 - 0.1, 0.12]} s={[w + 0.5, 0.18, 0.56]} color={frame} line={2} />
    {kind === "casement" ? <group position={[-w / 2, 0, 0.1]} rotation={[0, -open * 1.45, 0]}>
      {/* one big leaf hinged on the left jamb, swings OUT (toward +z) */}
      <GlassPane p={[w / 2, 0, 0]} s={[w - 0.12, h - 0.12]} t={t} />
      {[-1, 1].map((sd) => <Box key={"cv" + sd} p={[w / 2 + sd * (w / 2 - 0.05), 0, 0]} s={[0.1, h, 0.12]} color={frame} line={1.5} />)}
      {[-1, 1].map((sd) => <Box key={"ch" + sd} p={[w / 2, sd * (h / 2 - 0.05), 0]} s={[w, 0.1, 0.12]} color={frame} line={1.5} />)}
      <Box p={[w - 0.25, -0.1, 0.09]} s={[0.06, 0.3, 0.06]} color="#c9a443" line={1} />
      {frost > 0 ? <SPlane k="case-frost" p={[w / 2, 0, 0.08]} s={[w, h]} px={[200, 240]} o={frost} draw={frostDraw} /> : null}
    </group> : <>
    {/* upper sash (fixed, outer track) */}
    <group position={[0, sh / 2, -0.06]}><GlassPane p={[0, 0, 0]} s={[w - 0.1, sh - 0.12]} t={t} /><Box p={[0, -sh / 2 + 0.05, 0]} s={[w, 0.1, 0.1]} color={frame} line={1.5} /><Box p={[0, sh / 2 - 0.05, 0]} s={[w, 0.1, 0.1]} color={frame} line={1.5} /><Box p={[0, 0, 0]} s={[0.06, sh - 0.1, 0.06]} color={frame} line={1} /></group>
    {/* lower sash (inner track) slides up */}
    <group position={[0, -sh / 2 + lift, 0.06]}><GlassPane p={[0, 0, 0]} s={[w - 0.1, sh - 0.12]} t={t} /><Box p={[0, -sh / 2 + 0.06, 0]} s={[w, 0.14, 0.12]} color={frame} line={1.5} /><Box p={[0, sh / 2 - 0.05, 0]} s={[w, 0.1, 0.12]} color={frame} line={1.5} />{[-1, 1].map((sd) => <Box key={sd} p={[sd * (w / 2 - 0.04), 0, 0]} s={[0.08, sh, 0.12]} color={frame} line={1} />)}<Box p={[0, 0, 0]} s={[0.06, sh - 0.1, 0.06]} color={frame} line={1} /><Box p={[0, -sh / 2 + 0.2, 0.08]} s={[0.3, 0.05, 0.06]} color="#c9a443" line={1} /></group>
    {frost > 0 ? <SPlane k="sash-frost" p={[0, 0, 0.14]} s={[w, h]} px={[200, 240]} o={frost} draw={frostDraw} /> : null}
    </>}
  </group>);
};
/* HouseDoor: panelled leaf hinged on its left edge (local x = -w/2), opens by `open` 0..1 (= 95°) about +y (away from a +z viewer when sign = 1). */
export const HouseDoor: React.FC<{ p: V3; w?: number; h?: number; open?: number; color?: string; sign?: number; rot?: V3; frame?: string }> = ({ p, w = 1.8, h = 3.6, open = 0, color = "#8a4a2a", sign = 1, rot, frame = "#f4f3ee" }) => (
  <group position={p} rotation={rot}>
    {[-1, 1].map((sd) => <Box key={sd} p={[sd * (w / 2 + 0.1), h / 2, 0]} s={[0.2, h + 0.2, 0.36]} color={frame} line={2} />)}<Box p={[0, h + 0.1, 0]} s={[w + 0.4, 0.2, 0.36]} color={frame} line={2} />
    <group position={[-w / 2, 0, 0]} rotation={[0, -sign * open * 1.66, 0]}>
      <Box p={[w / 2, h / 2, 0]} s={[w, h, 0.14]} color={color} line={2.5} />
      {[[0.27, 0.72], [0.73, 0.72], [0.27, 0.3], [0.73, 0.3]].map(([x, y], i) => <Box key={i} p={[x * w, y * h, 0.08]} s={[w * 0.34, h * 0.3, 0.04]} color={color} line={1.5} />)}
      <Ball p={[w * 0.86, h * 0.48, 0.12]} r={0.08} color="#e9c25a" ink={0.02} /><Ball p={[w * 0.86, h * 0.48, -0.12]} r={0.08} color="#e9c25a" ink={0.02} />
      <Box p={[w * 0.86, h * 0.56, 0.1]} s={[0.1, 0.14, 0.04]} color="#c9a443" line={1} />
    </group>
  </group>
);

/* =================================== home + safety props =================================== */
const tickingDraw = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#f4f6fb"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(70,110,190,.55)"; for (let x = 0; x < W; x += 28) c.fillRect(x, 0, 9, H); c.strokeStyle = "rgba(30,40,80,.25)"; c.lineWidth = 3; for (let y = 34; y < H; y += 68) for (let x = 34; x < W; x += 68) { c.beginPath(); c.arc(x, y, 4, 0, PI * 2); c.stroke(); } };
/* Mattress: length along local x, origin = ground centre; top at y = th. Pillows + the tow-rope bar are at the head end (local -x): yaw so that end leads. */
export const Mattress: React.FC<{ p: V3; yaw?: number; L?: number; W?: number; th?: number; tilt?: number; pillows?: boolean }> = ({ p, yaw = 0, L = 4.2, W = 2.9, th = 0.55, tilt = 0, pillows = true }) => (
  <group position={p} rotation={[0, yaw, tilt]}>
    <RBox p={[0, th / 2, 0]} s={[L, th, W]} r={0.16} color="#eef1f8" line={2.5} />
    <SPlane k="mattress-ticking" p={[0, th + 0.005, 0]} rot={[-PI / 2, 0, 0]} s={[L - 0.25, W - 0.25]} px={[420, 290]} draw={tickingDraw} />
    <SPlane k="mattress-side" p={[0, th / 2, W / 2 + 0.005]} s={[L - 0.3, th - 0.16]} px={[420, 40]} draw={(c, Wd, Hd) => { c.fillStyle = "#dfe5f2"; c.fillRect(0, 0, Wd, Hd); c.fillStyle = "rgba(70,110,190,.5)"; for (let x = 0; x < Wd; x += 28) c.fillRect(x, 0, 9, Hd); c.fillStyle = "#8a96b8"; c.fillRect(0, Hd / 2 - 2, Wd, 4); }} />
    {pillows ? [-0.55, 0.55].map((z) => <RBox key={z} p={[-L / 2 + 0.55, th + 0.16, z]} s={[0.75, 0.3, 1.0]} r={0.14} color="#ffffff" line={2} />) : null}
    <Rod a={[-L / 2 - 0.06, th * 0.55, -W / 2 + 0.3]} b={[-L / 2 - 0.06, th * 0.55, W / 2 - 0.3]} r={0.05} color="#c8a25a" />
  </group>
);
const quiltDraw = (a: string, b: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { const n = 6, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect((i * W) / n, (j * H) / m, W / n, H / m); c.fillStyle = "rgba(255,255,255,.25)"; for (let k = 0; k < 6; k++) c.fillRect((i * W) / n + 8 + k * 9, (j * H) / m + 8, 4, 4); } c.strokeStyle = "rgba(60,30,20,.45)"; c.setLineDash([8, 6]); c.lineWidth = 3; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo((i * W) / n, 0); c.lineTo((i * W) / n, H); c.stroke(); } for (let j = 1; j < m; j++) { c.beginPath(); c.moveTo(0, (j * H) / m); c.lineTo(W, (j * H) / m); c.stroke(); } };
/* Quilt: a thick patchwork slab draped vertically (faces +z) — pile it in front of seated / lying puppets so it reads as "under the blanket". */
export const Quilt: React.FC<{ p: V3; s: [number, number]; th?: number; rot?: V3; a?: string; b?: string; k?: string }> = ({ p, s, th = 0.3, rot, a = "#d8574a", b = "#f2c46a", k = "quilt" }) => (
  <group position={p} rotation={rot}><RBox p={[0, 0, 0]} s={[s[0], s[1], th]} r={Math.min(0.14, th * 0.45)} color={a} line={2.5} /><SPlane k={k + a + b} p={[0, 0, th / 2 + 0.01]} s={[s[0] - 0.12, s[1] - 0.12]} px={[360, 240]} draw={quiltDraw(a, b)} /></group>
);
/* Couch: 3-seat sofa (front +z), seat top at seatY. */
export const Couch: React.FC<{ p: V3; yaw?: number; w?: number; color?: string; cushion?: string; seatY?: number }> = ({ p, yaw = 0, w = 6.2, color = "#5a7d9a", cushion = "#6d93b2", seatY = 0.9 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <RBox p={[0, seatY / 2 - 0.1, 0]} s={[w, seatY - 0.2, 2.0]} r={0.15} color={color} />
    {[-1, 0, 1].map((i) => <RBox key={i} p={[i * (w - 1.2) / 3, seatY - 0.08, 0.15]} s={[(w - 1.3) / 3 - 0.06, 0.32, 1.7]} r={0.14} color={cushion} />)}
    <RBox p={[0, seatY + 0.85, -0.82]} s={[w, 1.9, 0.5]} r={0.2} color={color} />
    {[-1, 0, 1].map((i) => <RBox key={"b" + i} p={[i * (w - 1.2) / 3, seatY + 0.75, -0.48]} s={[(w - 1.3) / 3 - 0.08, 1.3, 0.36]} r={0.16} color={cushion} />)}
    {[-1, 1].map((sd) => <RBox key={"a" + sd} p={[sd * (w / 2 - 0.3), seatY + 0.2, 0]} s={[0.6, 1.0, 2.0]} r={0.2} color={color} />)}
    {[-1, 1].map((sd) => [-1, 1].map((sz) => <Cyl key={sd + "_" + sz} p={[sd * (w / 2 - 0.3), 0.07, sz * 0.8]} rt={0.08} rb={0.05} h={0.14} color="#3a2a1e" line={1} />))}
  </group>
);
export const Armchair: React.FC<{ p: V3; yaw?: number; color?: string; seatY?: number }> = ({ p, yaw = 0, color = "#a8483a", seatY = 0.9 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <RBox p={[0, seatY / 2 - 0.1, 0]} s={[2.4, seatY - 0.2, 2.0]} r={0.15} color={color} /><RBox p={[0, seatY - 0.08, 0.15]} s={[1.6, 0.32, 1.6]} r={0.14} color={color} />
    <RBox p={[0, seatY + 1.0, -0.82]} s={[2.4, 2.2, 0.5]} r={0.22} color={color} />{[-1, 1].map((sd) => <RBox key={sd} p={[sd * 1.0, seatY + 0.25, 0]} s={[0.45, 1.05, 2.0]} r={0.2} color={color} />)}
  </group>
);
/* SpaceHeater: portable propane radiant heater (front +z). on 0..1 = ceramic grid glow, dial 0..1 = knob LOW..MAX. Origin = floor. */
export const SpaceHeater: React.FC<{ p: V3; yaw?: number; on?: number; dial?: number; s?: number; t?: number }> = ({ p, yaw = 0, on = 0, dial = 0, s = 1, t = 0 }) => {
  const fl = on * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7.3));
  const grid = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#2a1410"; c.fillRect(0, 0, W, H); for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { c.fillStyle = "#ff7a2a"; c.fillRect(6 + x * (W - 12) / 8, 6 + y * (H - 12) / 6, (W - 12) / 8 - 5, (H - 12) / 6 - 5); } };
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    <RBox p={[0, 0.9, -0.55]} s={[0.9, 1.5, 0.9]} r={0.4} color="#e9eef3" /><Box p={[0, 1.75, -0.55]} s={[0.4, 0.2, 0.4]} color="#9aa3ae" line={1.5} />
    <RBox p={[0, 0.14, 0]} s={[2.0, 0.28, 1.4]} r={0.1} color="#3a3d45" />
    <RBox p={[0, 1.05, 0.1]} s={[1.7, 1.7, 0.6]} r={0.12} color="#c9ced6" />
    <SPlane k="heater-grid" p={[0, 1.05, 0.41]} s={[1.3, 1.2]} px={[160, 150]} draw={grid} />
    {fl > 0.01 ? <mesh position={[0, 1.05, 0.42]}><planeGeometry args={[1.3, 1.2]} /><meshBasicMaterial color="#ffb24a" transparent opacity={0.65 * fl} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh> : null}
    {[-0.45, -0.15, 0.15, 0.45].map((x) => <Box key={x} p={[x, 1.05, 0.47]} s={[0.04, 1.3, 0.04]} color="#8e959f" line={1} />)}
    <RBox p={[0, 2.05, 0.1]} s={[1.2, 0.18, 0.4]} r={0.08} color="#3a3d45" />
    <group position={[0.68, 1.6, 0.42]}><Cyl p={[0, 0, 0.05]} rt={0.18} h={0.1} color="#e23b3b" rot={[PI / 2, 0, 0]} line={1.5} /><group rotation={[0, 0, -dial * PI * 1.4 + PI * 0.7]}><Box p={[0, 0.09, 0.12]} s={[0.05, 0.16, 0.04]} color="#fff" line={1} /></group></group>
    <SPlane k="heater-dial" p={[0.68, 1.6, 0.43]} s={[0.62, 0.62]} px={[128, 128]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#1e1714"; c.font = "800 15px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; [["LOW", -0.7], ["MED", 0], ["MAX", 0.7]].forEach(([lb, a]) => { const an = (a as number) * PI - PI / 2; c.fillText(lb as string, W / 2 + Math.cos(an) * 50, H / 2 + Math.sin(an) * 50); }); }} />
    {fl > 0.01 ? <><GlowS p={[0, 1.05, 0.9]} r={2.6} color="rgba(255,140,50,1)" o={0.55 * fl} /><pointLight position={[0, 1.2, 1.6]} color="#ff9a4a" intensity={2.6 * fl} distance={9} decay={1.6} /></> : null}
  </group>);
};
/* COAlarm: CO detector puck (front +z; rotate [-PI/2,0,0] for a ceiling mount). alarm 0..1 -> red LED strobe + sound rings; ppm shown on the LCD. */
export const COAlarm: React.FC<{ p: V3; rot?: V3; s?: number; t?: number; alarm?: number; ppm?: number; rings?: boolean }> = ({ p, rot, s = 1, t = 0, alarm = 0, ppm = 0, rings = true }) => {
  const pulse = alarm * Math.pow(0.5 + 0.5 * Math.sin(t * 9), 2), beepK = (t * 2.2) % 1;
  return (<group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 0, 0.09]} rt={0.62} rb={0.66} h={0.18} color="#f2f2ee" rot={[PI / 2, 0, 0]} line={2} />
    <Cyl p={[0, 0, 0.19]} rt={0.5} h={0.04} color="#e4e4de" rot={[PI / 2, 0, 0]} line={1.2} />
    <SPlane k={"co-lcd-" + Math.round(ppm)} p={[0, 0.05, 0.215]} s={[0.56, 0.28]} px={[200, 100]} draw={(c, W, H) => { c.fillStyle = "#b7d6a0"; c.fillRect(0, 0, W, H); c.fillStyle = "#1c2a14"; c.font = "900 30px Inter, Arial"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("CO", 12, H / 2); c.font = "900 52px Inter, Arial"; c.textAlign = "right"; c.fillText(String(Math.round(ppm)), W - 10, H / 2 + 3); c.strokeStyle = "#1c2a14"; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    <SPlane k="co-label" p={[0, -0.27, 0.215]} s={[0.7, 0.16]} px={[240, 56]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#c8102e"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("CO ALARM", W / 2, H / 2); }} />
    <Ball p={[0.33, 0.24, 0.2]} r={0.06} color={alarm > 0 && pulse > 0.3 ? "#ff3040" : "#7a1a20"} ink={0.015} />
    {alarm > 0 ? <><GlowS p={[0.33, 0.24, 0.3]} r={0.55} color="rgba(255,40,50,1)" o={0.95 * pulse} /><GlowS p={[0, 0, 0.5]} r={2.4} color="rgba(255,40,50,1)" o={0.4 * pulse} /><pointLight position={[0, 0, 1.2]} color="#ff2a3a" intensity={2.2 * pulse} distance={8} decay={1.5} /></> : null}
    {alarm > 0 && rings ? [0, 0.5].map((o) => { const u = (beepK + o) % 1; return <Ring key={o} p={[0, 0, 0.25 + u * 0.3]} r={0.7 + u * 1.6} tube={0.025} color="#ff4a5a" />; }) : null}
  </group>);
};
const hazeTex = (rgb: string) => staticTex("w-haze" + rgb, [128, 128], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 5; i++) { const x = W * (0.3 + 0.4 * h1(i)), y = H * (0.3 + 0.4 * h1(i + 9)), r = W * (0.22 + 0.16 * h1(i + 3)); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},.55)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); } });
/* COHaze: stylised CO gas (the real gas is invisible: o -> 0 on "invisible"). Puffs drift + curl inside a box (centre-bottom c, size area);
   fill 0..1 = height reached (gas rising from the floor), flow = drift speed along +x (backing up into a room). */
export const COHaze: React.FC<{ t: number; c: V3; area: V3; n?: number; fill?: number; o?: number; rgb?: string; size?: number; seed?: number; flow?: number }> = ({ t, c, area, n = 40, fill = 1, o = 0.7, rgb = "150,120,190", size = 1.6, seed = 1, flow = 0.25 }) => {
  const { camera } = useThree(); const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: hazeTex(rgb), transparent: true, depthWrite: false, opacity: o }), [rgb, o]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return; const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Quaternion(), ax = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) { const a = h1(i * 1.3 + seed), b = h1(i * 2.7 + seed), d = h1(i * 4.9 + seed), e = h1(i * 6.1 + seed);
      const x = ((((a * area[0] + t * flow * (0.6 + 0.8 * e)) % area[0]) + area[0]) % area[0]) - area[0] / 2 + Math.sin(t * 0.7 + i) * 0.25;
      const y = Math.min(b, fill) * area[1] + Math.sin(t * 0.9 + i * 1.7) * 0.18, z = (d - 0.5) * area[2] + Math.cos(t * 0.6 + i) * 0.2;
      const vis = b <= fill + 0.05 ? 1 : 0, sc = size * (0.7 + 0.7 * e) * vis + 1e-4;
      P.set(c[0] + x, c[1] + y, c[2] + z); S.set(sc, sc, sc); Z.setFromAxisAngle(ax, t * 0.3 * (e - 0.5) + i); Q.copy(camera.quaternion).multiply(Z); M.compose(P, Q, S); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true;
  });
  if (o <= 0.003) return null;
  return <instancedMesh ref={ref} args={[geo, mat, n]} frustumCulled={false} />;
};
/* COMolecule: carbon (dark grey) + oxygen (red) with a triple bond; ghost 0..1 fades it to a see-through outline ("invisible"). */
export const COMolecule: React.FC<{ p: V3; s?: number; rot?: V3; ghost?: number }> = ({ p, s = 1, rot, ghost = 0 }) => {
  const op = 1 - ghost * 0.85;
  const ball = (x: number, r: number, col: string, lbl: string) => (<group position={[x, 0, 0]}>
    <mesh><sphereGeometry args={[r, 28, 20]} /><meshToonMaterial color={col} gradientMap={TOON_RAMP} transparent opacity={op} depthWrite={op > 0.9} /></mesh>
    <mesh><sphereGeometry args={[r + 0.05, 28, 20]} /><meshBasicMaterial color={INKW} side={THREE.BackSide} transparent opacity={Math.max(0.35, op)} /></mesh>
    <SPlane k={"mol-" + lbl} p={[0, 0, r + 0.02]} s={[r * 1.1, r * 1.1]} px={[96, 96]} o={op} face draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.strokeStyle = INKW; c.lineWidth = 8; c.font = "900 66px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.strokeText(lbl, W / 2, H / 2 + 4); c.fillText(lbl, W / 2, H / 2 + 4); }} />
  </group>);
  return (<group position={p} rotation={rot} scale={s}>
    {[-0.12, 0, 0.12].map((z) => <mesh key={z} position={[0, z, 0]} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[0.045, 0.045, 1.3, 10]} /><meshToonMaterial color="#d8d8de" gradientMap={TOON_RAMP} transparent opacity={op} /></mesh>)}
    {ball(-0.72, 0.62, "#3a3d45", "C")}{ball(0.78, 0.68, "#e5233a", "O")}
  </group>);
};
/* Furnace: basement gas furnace (front +z): cabinet, burner window (flame 0..1), flue pipe rising to y = flueY then running to +x (to the wall). */
export const Furnace: React.FC<{ p: V3; flame?: number; t?: number; flueY?: number; flueX?: number; s?: number }> = ({ p, flame = 1, t = 0, flueY = 4.2, flueX = 3, s = 1 }) => {
  const fl = flame * (0.8 + 0.2 * Math.sin(t * 19) * Math.sin(t * 5.3));
  return (<group position={p} scale={s}>
    <RBox p={[0, 1.6, 0]} s={[1.8, 3.2, 1.6]} r={0.08} color="#b9c0c8" crease={25} />
    <Box p={[0, 2.6, 0.81]} s={[1.5, 0.9, 0.04]} color="#9aa3ae" line={1.5} />{[0, 1, 2, 3].map((i) => <Box key={i} p={[0, 2.35 + i * 0.16, 0.84]} s={[1.2, 0.05, 0.03]} color="#6a727e" line={1} />)}
    <Box p={[0, 1.15, 0.82]} s={[0.9, 0.6, 0.04]} color="#2a1a14" line={1.5} />
    {fl > 0.02 ? <><mesh position={[0, 1.15, 0.85]}><planeGeometry args={[0.8, 0.5]} /><meshBasicMaterial color="#4aa8ff" transparent opacity={0.85 * fl} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh><GlowS p={[0, 1.15, 1.0]} r={1.1} color="rgba(90,170,255,1)" o={0.6 * fl} /></> : null}
    <SPlane k="furnace-label" p={[0, 0.55, 0.82]} s={[1.2, 0.3]} px={[240, 60]} draw={(c, W, H) => { c.fillStyle = "#f2f2ee"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e1714"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("FURNACE", W / 2, H / 2 + 2); }} />
    <Cyl p={[0, 3.2 + (flueY - 3.2) / 2, 0]} rt={0.26} h={flueY - 3.2} color="#eeeeea" line={2} />
    <Cyl p={[flueX / 2, flueY, 0]} rt={0.26} h={flueX} color="#eeeeea" rot={[0, 0, PI / 2]} line={2} />
    <Ball p={[0, flueY, 0]} r={0.27} color="#eeeeea" ink={0.03} />
  </group>);
};
export const Thermostat: React.FC<{ p: V3; rot?: V3; temp?: number; s?: number }> = ({ p, rot, temp = 72, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}><RBox p={[0, 0, 0.06]} s={[0.7, 0.9, 0.12]} r={0.08} color="#f4f3ee" line={2} />
    <SPlane k={"thermo-" + temp} p={[0, 0.05, 0.13]} s={[0.5, 0.36]} px={[150, 108]} draw={(c, W, H) => { c.fillStyle = temp >= 78 ? "#ff7a3a" : "#5ab4ff"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(temp + "°", W / 2, H / 2 + 4); }} /></group>
);
/* Gurney: ambulance stretcher (length along local x), mattress top at y ~1.6, wheels; blanket colour. */
export const Gurney: React.FC<{ p: V3; yaw?: number; blanket?: string }> = ({ p, yaw = 0, blanket = "#d84a4a" }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <group key={sx + "_" + sz}><Rod a={[sx * 1.6, 0.35, sz * 0.55]} b={[sx * 1.4, 1.3, sz * 0.55]} r={0.05} color="#c9ced6" /><Ball p={[sx * 1.6, 0.18, sz * 0.55]} r={0.17} color="#2b2d36" ink={0.03} /></group>))}
    <Box p={[0, 1.35, 0]} s={[3.8, 0.12, 1.3]} color="#c9ced6" line={1.5} />
    <RBox p={[0, 1.55, 0]} s={[3.7, 0.3, 1.2]} r={0.12} color="#eef1f8" />
    <RBox p={[0.3, 1.78, 0]} s={[2.6, 0.16, 1.3]} r={0.07} color={blanket} />
    {[-1, 1].map((sz) => <Box key={sz} p={[0, 1.95, sz * 0.66]} s={[2.4, 0.06, 0.06]} color="#c9ced6" line={1} />)}
  </group>
);
/* OxygenMask: clear green-tinted cup + strap + tube down to a small green O2 cylinder (tank at `tank`, local). Faces +z. */
export const OxygenMask: React.FC<{ p: V3; rot?: V3; s?: number; tank?: V3 }> = ({ p, rot, s = 1, tank }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh rotation={[PI / 2, 0, 0]}><coneGeometry args={[0.22, 0.28, 18, 1, true]} /><meshBasicMaterial color="#b8f0c8" transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <Ring p={[0, 0, -0.14]} r={0.22} tube={0.025} color="#5ac878" />
    {tank ? <><Rod a={[0, -0.05, 0.12]} b={tank} r={0.025} color="#7ad4a0" /><Cyl p={[tank[0], tank[1] - 0.5, tank[2]]} rt={0.18} h={1.0} color="#2f9a5a" line={2} /><Cyl p={[tank[0], tank[1] + 0.05, tank[2]]} rt={0.08} h={0.12} color="#c9ced6" line={1} /></> : null}
  </group>
);
// exhaust puffs from a vent mouth at p (local dir +z): `blocked` 0..1 shrinks + reverses them (gas backing up)
export const VentPuffs: React.FC<{ p: V3; t: number; dir?: V3; blocked?: number; color?: string; s?: number }> = ({ p, t, dir = [0, 0, 1], blocked = 0, color = "#e8ecf4", s = 1 }) => (
  <>{Array.from({ length: 6 }, (_, i) => { const u = ((t * 0.9 + i / 6) % 1), go = (1 - blocked) * u * 1.6 - blocked * u * 0.35, sz = (0.18 + u * 0.45) * s * (1 - blocked * 0.6);
    return <mesh key={i} position={[p[0] + dir[0] * go + Math.sin(u * 6 + i) * 0.08, p[1] + u * (0.5 - blocked * 0.4), p[2] + dir[2] * go]}><sphereGeometry args={[sz, 10, 8]} /><meshToonMaterial color={color} gradientMap={TOON_RAMP} transparent opacity={(1 - u) * 0.75} depthWrite={false} /></mesh>; })}</>
);
export { lerp };

/* =================================== winter cast presets (generic, reusable; first cast in BlizzardCO) =================================== */
export const WINTER_CAST: Record<"dad" | "mom" | "girl" | "boy" | "neighbor" | "neighborWife" | "neighborKid" | "medic" | "medic2", Look> = {
  dad: { skin: "", body: "#d8342c", outfit: "puffer", shirt: "#2b2d36", hair: "short", hairColor: "#5a3a22", hat: "#e0a92a", hatStyle: "beanie", hatBand: "#f4f3ee", beard: "#5a3a22", beardStyle: "stubble", scarf: "#2f5fae", scarfStripe: "#f4f3ee", shoe: "#3a2a1e" },
  mom: { skin: "", body: "#2a9d8f", outfit: "sweater", neck: "crew", shirt: "#f2ead8", hair: "pony", hairColor: "#3a2416", lashes: true, shoe: "#5a3a22" },
  girl: { skin: "", body: "#f08cb0", outfit: "tee", pattern: "dots", patternColor: "#ffffff", hair: "pony", hairColor: "#3a2416", lashes: true, shoe: "#e5483f" },
  boy: { skin: "", body: "#6fa8e6", outfit: "tee", pattern: "stripes", patternColor: "#f4f3ee", hair: "messy", hairColor: "#5a3a22", shoe: "#2f5fae" },
  neighbor: { skin: "", body: "#7a2632", outfit: "sweater", neck: "shawl", shirt: "#f2ead8", hair: "sidepart", hairColor: "#2a1a12", hairTemple: "#a8a8a8", mustache: "#2a1a12", glasses: "rect", bodyScale: 1.12, torso: "bean", shoe: "#2a1a12" },
  neighborWife: { skin: "", body: "#b48ad6", outfit: "sweater", neck: "v", shirt: "#f2ead8", hair: "bob", hairColor: "#b5651d", lashes: true, shoe: "#5a3a22" },
  neighborKid: { skin: "", body: "#7cc45a", outfit: "tee", pattern: "check", patternColor: "#2f7a3a", hair: "curly", hairColor: "#2a1a12", shoe: "#2a1a12" },
  medic: { skin: "", body: "#1f4d3a", outfit: "hivis", over: "#c8f03a", hair: "short", hairColor: "#2a1a12", hat: "#1f4d3a", hatStyle: "cap", shoe: "#15151c", badge: "#ffffff" },
  medic2: { skin: "", body: "#1f4d3a", outfit: "hivis", over: "#c8f03a", hair: "pony", hairColor: "#c9a06a", lashes: true, hat: "#1f4d3a", hatStyle: "cap", shoe: "#15151c", badge: "#ffffff" },
};
/* Duvet: puffy patchwork quilt lying flat (on a mattress / over sleepers). p = centre of its bottom face, s = [length x, width z]. */
export const Duvet: React.FC<{ p: V3; s: [number, number]; th?: number; yaw?: number; a?: string; b?: string; k?: string }> = ({ p, s, th = 0.45, yaw = 0, a = "#d8574a", b = "#f2c46a", k = "duvet" }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <RBox p={[0, th / 2, 0]} s={[s[0], th, s[1]]} r={Math.min(0.2, th * 0.45)} color={a} line={2.5} />
    <SPlane k={k + "-top" + a + b} p={[0, th + 0.006, 0]} rot={[-PI / 2, 0, 0]} s={[s[0] - 0.2, s[1] - 0.2]} px={[360, 240]} draw={quiltDraw(a, b)} />
    <SPlane k={k + "-side" + a + b} p={[0, th / 2, s[1] / 2 + 0.006]} s={[s[0] - 0.3, th - 0.18]} px={[360, 40]} draw={(c, W, H) => { c.fillStyle = b; c.fillRect(0, 0, W, H); c.fillStyle = a; for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 30, H); }} />
  </group>
);
/* Thermometer: porch tube thermometer on a board (faces +z). temp in °F drives the red column (-40..120) + the big read-out. */
export const Thermometer: React.FC<{ p: V3; rot?: V3; s?: number; temp?: number }> = ({ p, rot, s = 1, temp = -18 }) => {
  const k = clamp((temp + 40) / 160), colH = 2.2 * k;
  return (<group position={p} rotation={rot} scale={s}>
    <RBox p={[0, 0, 0]} s={[1.0, 3.4, 0.12]} r={0.1} color="#f4f3ee" />
    <SPlane k={"thermo-board-" + Math.round(temp)} p={[0, 0, 0.065]} s={[0.94, 3.3]} px={[120, 400]} draw={(c, W, H) => { c.fillStyle = "#f4f3ee"; c.fillRect(0, 0, W, H); c.strokeStyle = "#1e1714"; c.fillStyle = "#1e1714"; c.lineWidth = 3; c.font = "800 15px Inter, Arial"; c.textAlign = "right"; for (let i = 0; i <= 8; i++) { const y = H * 0.83 - (i / 8) * H * 0.667; c.beginPath(); c.moveTo(W * 0.62, y); c.lineTo(W * 0.74, y); c.stroke(); c.fillText(String(-40 + i * 20), W * 0.58, y + 5); } c.fillStyle = temp < 32 ? "#2f6bff" : "#e5233a"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText(Math.round(temp) + "°", W / 2, H * 0.08 + 18); c.fillStyle = "#1e1714"; c.font = "800 18px Inter, Arial"; c.fillText("°F", W * 0.8, H * 0.97); }} />
    <Cyl p={[0.2, 0.15, 0.13]} rt={0.07} h={2.4} color="#e8f2ff" line={1.2} />
    <Cyl p={[0.2, -1.05 + colH / 2, 0.16]} rt={0.04} h={Math.max(0.02, colH)} color="#e5233a" line={0.8} />
    <Ball p={[0.2, -1.15, 0.15]} r={0.14} color="#e5233a" ink={0.02} />
  </group>);
};

/* =================================== interior set + vehicles =================================== */
const wallpaperDraw = (a: string, b: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = b; for (let x = 0; x < W; x += 48) c.fillRect(x, 0, 14, H); c.fillStyle = "rgba(255,255,255,.35)"; for (let y = 30; y < H; y += 70) for (let x = 24; x < W; x += 48) { c.beginPath(); c.arc(x + ((y / 70) % 2) * 24, y, 5, 0, PI * 2); c.fill(); } };
const planksDraw = (a: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = a; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) { c.fillStyle = "rgba(40,20,10,.28)"; c.fillRect(0, y, W, 3); for (let x = ((y / 32) % 3) * 70; x < W; x += 210) c.fillRect(x, y, 3, 32); c.fillStyle = "rgba(255,230,200,.06)"; c.fillRect(0, y + 6, W, 8); } };
/* ROOM: the LivingRoomSet layout (floor y 0, x -8..8, back wall z -5, open front at +z, ceiling 5.6). */
export const ROOM = { couch: [1, 0, -3.6] as V3, chair: [5.4, 0, -1.4] as V3, door: [-8, 0, -0.5] as V3, win: [4, 2.7, -5] as V3, heater: [-2.4, 0, -1.2] as V3, tv: [-7.4, 0, -3.3] as V3, lamp: [-5.6, 0, -4.2] as V3 };
export const LivingRoomSet: React.FC<{ t: number; k: string; wall?: string; wall2?: string; floor?: string; warm?: number; doorOpen?: number; winOpen?: number; outside?: "blizzard" | "siren" | "dawn"; couch?: string; cushion?: string; chair?: string; ceiling?: boolean; tvOn?: number; siren?: number; doorSign?: number }> = ({ t, k, wall = "#e9c9a0", wall2 = "#dfb98a", floor = "#9a6a42", warm = 1, doorOpen = 0, winOpen = 0, outside = "blizzard", couch = "#5a7d9a", cushion = "#6d93b2", chair = "#a8483a", ceiling = true, tvOn = 0, siren = 0, doorSign = 1 }) => {
  const sirenRed = siren * Math.pow(0.5 + 0.5 * Math.sin(t * 9), 2), sirenBlue = siren * Math.pow(0.5 + 0.5 * Math.sin(t * 9 + PI), 2);
  return (<group>
    {/* floor, rug, ceiling */}
    <Box p={[0, -0.1, 0.5]} s={[16.4, 0.2, 11.4]} color={floor} line={2} />
    <SPlane k={k + "-planks" + floor} p={[0, 0.005, 0.5]} rot={[-PI / 2, 0, 0]} s={[16.2, 11.2]} px={[640, 440]} draw={planksDraw(floor)} />
    <SPlane k={k + "-rug"} p={[0.6, 0.02, -1.0]} rot={[-PI / 2, 0, 0]} s={[8.4, 5.2]} px={[420, 260]} draw={(c, W, H) => { c.fillStyle = "#7a2632"; c.fillRect(0, 0, W, H); c.strokeStyle = "#e9c46a"; c.lineWidth = 10; c.strokeRect(14, 14, W - 28, H - 28); c.strokeStyle = "#f2ead8"; c.lineWidth = 4; c.strokeRect(34, 34, W - 68, H - 68); c.fillStyle = "#e9c46a"; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(W / 2, H * 0.3 + i * 0); c.ellipse(W / 2, H / 2, 40 + i * 26, 18 + i * 12, 0, 0, PI * 2); c.strokeStyle = i % 2 ? "#e9c46a" : "#f2ead8"; c.stroke(); } }} />
    {ceiling ? <Box p={[0, 5.7, 0.5]} s={[16.4, 0.2, 11.4]} color="#efe6d6" line={2} /> : null}
    {/* back wall with a real sash window; blizzard / siren / dawn outside */}
    <PatternWall k={k + "-back" + wall} z={-5} x0={-8.2} x1={8.2} h={5.6} holes={[{ x: 4, w: 2.6, y0: 1.3, y1: 4.1 }]} color={wall} draw={wallpaperDraw(wall, wall2)} base="#f4f3ee" />
    <SashWindow p={[4, 2.7, -4.9]} w={2.4} h={2.6} open={winOpen} frost={0.7} t={t} />
    {[-1, 1].map((sd) => <Box key={"cur" + sd} p={[4 + sd * 1.75, 2.9, -4.7]} s={[0.55, 3.4, 0.1]} color="#c8473a" line={1.5} />)}
    <Box p={[4, 4.55, -4.7]} s={[4.4, 0.1, 0.1]} color="#5a3a22" line={1.5} />
    <mesh position={[4, 2.7, -7.5]}><planeGeometry args={[9, 7]} /><meshBasicMaterial color={outside === "dawn" ? "#ffc68a" : "#1b2a55"} fog={false} /></mesh>
    {outside !== "dawn" ? <Snowfall t={t} c={[4, 0, -7.2]} area={[8, 7, 4]} n={160} size={0.08} wind={-1.6} fall={2} /> : null}
    {/* left wall with the front door (opens into the room) */}
    <group rotation={[0, PI / 2, 0]}>
      <PatternWall k={k + "-left" + wall} z={-8.15} x0={-6.2} x1={5.2} h={5.6} holes={[{ x: 0.5, w: 2.2, y0: 0, y1: 4.35 }]} color={wall} draw={wallpaperDraw(wall, wall2)} base="#f4f3ee" />
      <HouseDoor p={[0.5, 0, -8.0]} w={1.9} h={4.1} open={doorOpen} color="#2f6b4f" sign={doorSign} />
    </group>
    <mesh position={[-10.5, 2.4, -0.5]} rotation={[0, PI / 2, 0]}><planeGeometry args={[8, 7]} /><meshBasicMaterial color={outside === "dawn" ? "#ffc68a" : "#1b2a55"} fog={false} /></mesh>
    {doorOpen > 0.05 ? <Snowfall t={t} c={[-10, 0, -0.5]} area={[3, 6, 4]} n={140} size={0.09} wind={2.5} fall={1.6} /> : null}
    {siren > 0 ? <><GlowS p={[-9.6, 2.6, -1.1]} r={4.2} color="rgba(255,40,50,1)" o={0.9 * sirenRed} /><GlowS p={[-9.6, 2.6, 0.2]} r={4.2} color="rgba(50,110,255,1)" o={0.9 * sirenBlue} />
      <pointLight position={[-6.8, 3, -0.5]} color="#ff2a3a" intensity={4 * sirenRed} distance={16} decay={1.3} /><pointLight position={[-6.8, 3, -0.4]} color="#3a6aff" intensity={4 * sirenBlue} distance={16} decay={1.3} /></> : null}
    {/* right wall */}
    <Box p={[8.3, 2.8, 0.5]} s={[0.2, 5.6, 11.4]} color={wall} line={2} />
    <SPlane k={k + "-right" + wall} p={[8.19, 2.8, 0.5]} rot={[0, -PI / 2, 0]} s={[11.4, 5.6]} px={[600, 300]} draw={wallpaperDraw(wall, wall2)} />
    <group position={[8.0, 0, -2.2]} rotation={[0, -PI / 2, 0]}><Shelf p={[0, 0, 0]} w={3} rows={4} seed={3} /></group>
    {/* furniture */}
    <Couch p={ROOM.couch} w={5.2} color={couch} cushion={cushion} />
    <Armchair p={ROOM.chair} yaw={-0.75} color={chair} />
    <RBox p={[7.0, 0.7, -0.2]} s={[1.0, 1.4, 1.0]} r={0.08} color="#7a4a2a" />
    <Frame p={[-2.2, 3.7, -4.86]} s={[1.7, 1.2]} art={1} /><Frame p={[0.3, 3.8, -4.86]} s={[1.0, 1.4]} art={2} />
    <Lamp p={ROOM.lamp} h={3.6} />
    {warm > 0 ? <><GlowS p={[ROOM.lamp[0], 3.9, ROOM.lamp[2] + 0.2]} r={2.2} color="rgba(255,200,120,1)" o={0.5 * warm} /><pointLight position={[ROOM.lamp[0], 3.6, ROOM.lamp[2] + 0.6]} color="#ffc070" intensity={1.8 * warm} distance={14} decay={1.4} /><pointLight position={[1, 5.0, 1.5]} color="#ffe0b0" intensity={1.2 * warm} distance={18} decay={1.2} /></> : null}
    <Plant p={[7.1, 0, -4.2]} s={1.3} />
    {/* TV on a low cabinet against the left wall */}
    <group position={ROOM.tv} rotation={[0, PI / 2, 0]}>
      <RBox p={[0, 0.5, 0]} s={[2.8, 1.0, 0.9]} r={0.06} color="#5a3a22" />
      <Box p={[0, 1.95, 0]} s={[2.6, 1.5, 0.12]} color="#1b1f33" line={2.5} />
      <Box p={[0, 1.95, 0.07]} s={[2.42, 1.32, 0.02]} color={tvOn > 0 ? "#7fb0ff" : "#141826"} line={1} />
      {tvOn > 0 ? <GlowS p={[0, 1.95, 0.6]} r={2.4} color="rgba(130,170,255,1)" o={0.4 * tvOn} /> : null}
    </group>
  </group>);
};
/* AmbulanceGLB: CC-BY "Shvan '92 Ambulance - Low Poly model" (Daniel Zhabotinsky, Sketchfab) + a strobing red/blue light bar.
   len = world length (12.5 = 6.5 m at PERSON_H 3.75). Faces -x when yaw = 0 (nose to -x); lights 0..1. */
export const AMBULANCE_SRC = "models/shvan-92-ambulance-low-poly-model.glb";
export const AmbulanceGLB: React.FC<{ p: V3; yaw?: number; len?: number; t?: number; lights?: number; flip?: boolean }> = ({ p, yaw = 0, len = 12.5, t = 0, lights = 1, flip = false }) => {
  const r = lights * Math.pow(0.5 + 0.5 * Math.sin(t * 10), 2), b = lights * Math.pow(0.5 + 0.5 * Math.sin(t * 10 + PI), 2), hh = len * 0.42;
  return (<group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[0, flip ? PI : 0, 0]}><ModelGLBLazy src={AMBULANCE_SRC} len={len} /></group>
    {lights > 0 ? <>
      <GlowS p={[-len * 0.3, hh, 0.7]} r={1.6} color="rgba(255,40,50,1)" o={0.95 * r} /><GlowS p={[-len * 0.3, hh, -0.7]} r={1.6} color="rgba(50,110,255,1)" o={0.95 * b} />
      <GlowS p={[-len * 0.3, hh, 0.7]} r={6} color="rgba(255,40,50,1)" o={0.35 * r} /><GlowS p={[-len * 0.3, hh, -0.7]} r={6} color="rgba(50,110,255,1)" o={0.35 * b} />
      <pointLight position={[-len * 0.3, hh + 1, 3]} color="#ff2a3a" intensity={3.2 * r} distance={26} decay={1.2} /><pointLight position={[-len * 0.3, hh + 1, -3]} color="#3a6aff" intensity={3.2 * b} distance={26} decay={1.2} />
    </> : null}
  </group>);
};
const ModelGLBLazy: React.FC<{ src: string; len: number }> = ({ src, len }) => <ModelGLB src={src} fit={{ length: len }} />;
