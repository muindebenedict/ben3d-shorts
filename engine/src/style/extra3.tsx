// v8.1 winter + car props (first used in videos/FrozenWindshield.tsx). Logged in rules/ACTION-LIBRARY.md.
// Sedan (v6 scale, closed cabin, front = +z) with a live Windshield (frost sheet, pour-melt, water film, spiderweb crack),
// Kettle (origin = handle grip) + kettleSpout(), WaterStream (falling arc + splash), Steam / Breath puffs, Snowfall, Snowman,
// Mailbox, Thermometer, GlassBlock (heat glow / frost), Receipt, handWorld() (world position of a puppet IK hand without FaceGroup).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball, INK } from "./toon";
import { V3, clamp, lerp, Sprite } from "./kit";
import { Ring, SPlane, staticTex } from "./extra2";
import { InkEdges } from "./extra";

const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const W8 = "#1e1714";

/* ---------- puppet hand in world space (billboard yaw follows the camera) ---------- */
// p = puppet feet, h = billboard height, tgt = Pose.armR/armL target, cam = camera position this frame (camAt(t, keys).pos)
export const handWorld = (p: V3, h: number, tgt: [number, number], cam: V3, dz = 0.1, flip = false): V3 => {
  const yaw = Math.atan2(cam[0] - p[0], cam[2] - p[2]), x = (flip ? -1 : 1) * tgt[0] * h, y = tgt[1] * h;
  return [p[0] + Math.cos(yaw) * x + Math.sin(yaw) * dz, p[1] + y, p[2] - Math.sin(yaw) * x + Math.cos(yaw) * dz];
};

/* =====================================================================================
   WINDSHIELD: live canvas on a trapezoid sheet of glass
   frost 0..1 (opacity of the ice sheet) · melt 0..1 (cleared area spreading down from the pour point)
   wet 0..1 (water film + drops) · crack 0..1 (0.05 = small impact star, 1 = spiderweb across the whole glass)
   at = pour / impact point in uv (u 0 = left edge seen from outside, v 0 = top edge)
   ===================================================================================== */
export type ShieldState = { frost?: number; melt?: number; wet?: number; crack?: number; at?: [number, number]; seed?: number; t?: number; inset?: number };
const frostCache = new Map<string, HTMLCanvasElement>();
const frostArt = (W: number, H: number, seed: number) => {
  const k = `${W}x${H}|${seed}`; const hit = frostCache.get(k); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(236,246,255,.96)"); g.addColorStop(1, "rgba(206,226,246,.97)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // feathery fern frost: branching strokes from the edges inward
  const fern = (x: number, y: number, a: number, L: number, d: number, i: number) => {
    if (d > 3 || L < 6) return; const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
    c.strokeStyle = d === 0 ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.75)"; c.lineWidth = Math.max(1, 3.2 - d * 0.8); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    const n = 5 - d; for (let j = 1; j <= n; j++) { const u = j / (n + 1), bx = x + (x2 - x) * u, by = y + (y2 - y) * u, s = j % 2 ? 1 : -1; fern(bx, by, a + s * (0.7 + rnd(i * 7 + j) * 0.3), L * (0.42 - u * 0.15), d + 1, i * 13 + j); }
  };
  for (let i = 0; i < 26; i++) { const side = i % 4, r = rnd(seed * 31 + i); const x = side === 0 ? r * W : side === 1 ? W : side === 2 ? r * W : 0, y = side === 0 ? H : side === 1 ? r * H : side === 2 ? 0 : r * H;
    const a = Math.atan2(H / 2 - y, W / 2 - x) + (rnd(i * 3 + seed) - 0.5) * 1.1; fern(x, y, a, (0.22 + rnd(i * 5) * 0.2) * Math.min(W, H), 0, i + seed); }
  c.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 260; i++) { c.beginPath(); c.arc(rnd(i * 1.7 + seed) * W, rnd(i * 2.9 + seed) * H, 0.8 + rnd(i) * 1.6, 0, 7); c.fill(); }
  c.fillStyle = "rgba(150,185,220,.18)"; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(rnd(i * 4.1 + seed) * W, rnd(i * 6.3 + seed) * H, 14 + rnd(i * 9) * 30, 6 + rnd(i * 2) * 10, rnd(i) * 3, 0, 7); c.fill(); }
  frostCache.set(k, cv); return cv;
};
type Crack = { rays: [number, number][][]; rings: { r: number; segs: [number, number, number][] }[] };
const crackCache = new Map<string, Crack>();
const crackNet = (cx: number, cy: number, W: number, H: number, seed: number): Crack => {
  const k = `${cx}|${cy}|${W}|${H}|${seed}`; const hit = crackCache.get(k); if (hit) return hit;
  const n = 15, maxL = Math.hypot(W, H), rays: [number, number][][] = [];
  for (let i = 0; i < n; i++) { let a = (i / n) * Math.PI * 2 + (rnd(seed + i * 3.3) - 0.5) * 0.35; const pts: [number, number][] = [[cx, cy]]; let x = cx, y = cy;
    for (let s = 0; s < 24; s++) { const L = maxL * 0.045 * (0.7 + rnd(seed * 3 + i * 17 + s) * 0.6); a += (rnd(seed + i * 31 + s * 7) - 0.5) * 0.45; x += Math.cos(a) * L; y += Math.sin(a) * L; pts.push([x, y]); }
    rays.push(pts); }
  const rings: Crack["rings"] = []; [0.05, 0.1, 0.17, 0.26, 0.37, 0.5, 0.65].forEach((rf, ri) => { const r = rf * maxL, segs: [number, number, number][] = [];
    for (let i = 0; i < n; i++) if (rnd(seed * 7 + ri * 11 + i) < 0.72 - ri * 0.04) segs.push([i, (i + 1) % n, (rnd(seed + ri + i * 5) - 0.5) * 0.25 * r]); rings.push({ r, segs }); });
  const net = { rays, rings }; crackCache.set(k, net); return net;
};
// point at distance d along a polyline ray
const along = (pts: [number, number][], d: number): [number, number] => { let acc = 0; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + L >= d) { const u = (d - acc) / L; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } acc += L; } return pts[pts.length - 1]; };
const maskCv = typeof document !== "undefined" ? document.createElement("canvas") : (null as unknown as HTMLCanvasElement);
export const drawShield = (c: CanvasRenderingContext2D, W: number, H: number, st: ShieldState, tmp: HTMLCanvasElement) => {
  const { frost = 0, melt = 0, wet = 0, crack = 0, at = [0.5, 0.3], seed = 1, t = 0, inset = 0.08 } = st;
  const ix = inset * W, R = 0.07 * H, ax = at[0] * W, ay = at[1] * H;
  c.clearRect(0, 0, W, H); c.save();
  c.beginPath(); c.moveTo(ix + R, 0); c.lineTo(W - ix - R, 0); c.quadraticCurveTo(W - ix, 0, W - ix + R * 0.2, R); c.lineTo(W, H - R); c.quadraticCurveTo(W, H, W - R, H); c.lineTo(R, H); c.quadraticCurveTo(0, H, 0, H - R); c.lineTo(ix - R * 0.2, R); c.quadraticCurveTo(ix, 0, ix + R, 0); c.closePath(); c.clip();
  // clear glass: faint cool tint + sky reflection streaks
  c.fillStyle = "rgba(170,205,235,.16)"; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,.13)"; c.beginPath(); c.moveTo(W * 0.12, 0); c.lineTo(W * 0.3, 0); c.lineTo(W * 0.14, H); c.lineTo(-W * 0.04, H); c.fill(); c.beginPath(); c.moveTo(W * 0.36, 0); c.lineTo(W * 0.41, 0); c.lineTo(W * 0.25, H); c.lineTo(W * 0.2, H); c.fill();
  // frost sheet with the melt hole (soft-edged streams running down from the pour point)
  if (frost > 0.005) {
    tmp.width = W; tmp.height = H; const g = tmp.getContext("2d")!; g.clearRect(0, 0, W, H); g.drawImage(frostArt(W, H, seed), 0, 0);
    if (melt > 0.001) {
      // soft-edged melt mask drawn at 1/4 resolution (cheap blur), then punched out of the frost at full size
      const mw = Math.ceil(W / 4), mh = Math.ceil(H / 4); maskCv.width = mw; maskCv.height = mh; const m = maskCv.getContext("2d")!;
      m.clearRect(0, 0, mw, mh); m.save(); m.scale(0.25, 0.25); m.filter = `blur(${Math.round(H * 0.025 / 4)}px)`; m.lineCap = "round"; m.strokeStyle = "#000"; m.fillStyle = "#000";
      m.beginPath(); m.arc(ax, ay, H * (0.08 + melt * 0.5), 0, 7); m.fill();
      for (let i = 0; i < 7; i++) { const off = (i - 3) / 3, len = H * (0.25 + melt * 1.25) * (0.75 + rnd(seed + i) * 0.4), wd = H * (0.05 + melt * 0.42) * (0.6 + rnd(i * 3) * 0.5);
        m.lineWidth = wd; m.beginPath(); m.moveTo(ax + off * H * 0.05, ay); m.bezierCurveTo(ax + off * W * 0.12 * melt + Math.sin(i * 2) * 10, ay + len * 0.4, ax + off * W * 0.45 * melt, ay + len * 0.7, ax + off * W * 0.6 * melt + off * 20, ay + len); m.stroke(); }
      m.restore();
      g.save(); g.globalCompositeOperation = "destination-out"; g.drawImage(maskCv, 0, 0, W, H); g.restore();
    }
    c.globalAlpha = clamp(frost); c.drawImage(tmp, 0, 0); c.globalAlpha = 1;
  }
  // water film: glossy streaks + beads sliding down
  if (wet > 0.01) {
    c.save(); c.globalAlpha = wet; c.lineCap = "round";
    for (let i = 0; i < 9; i++) { const x0 = ax + (i - 4) * W * 0.05 * (0.4 + melt), sp = (t * (0.45 + rnd(i) * 0.4) + rnd(i * 9)) % 1, y1 = ay + sp * H * 1.1;
      c.strokeStyle = "rgba(225,242,255,.45)"; c.lineWidth = 5 + rnd(i * 2) * 6; c.beginPath(); c.moveTo(x0, ay); c.quadraticCurveTo(x0 + Math.sin(i) * 12, (ay + y1) / 2, x0 + Math.sin(i * 1.7) * 18, y1); c.stroke();
      c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.ellipse(x0 + Math.sin(i * 1.7) * 18, y1, 5, 8, 0, 0, 7); c.fill(); }
    c.restore();
  }
  // spiderweb crack: rays grow from the impact point, ring links appear once both rays pass their radius
  if (crack > 0.001) {
    const net = crackNet(Math.round(ax), Math.round(ay), W, H, seed), maxL = Math.hypot(W, H) * 1.05;
    const reach = net.rays.map((_, i) => crack * maxL * (0.82 + rnd(seed + i * 5.1) * 0.3));
    const stroke = (draw: () => void, wd: number) => { c.strokeStyle = "rgba(10,14,30,.85)"; c.lineWidth = wd * 1.9; draw(); c.strokeStyle = "rgba(255,255,255,.98)"; c.lineWidth = wd; draw(); }; // dark edge + bright core: reads on frost, clear glass and bright sky
    c.lineCap = "round"; c.lineJoin = "round";
    net.rays.forEach((pts, i) => { const L = reach[i], path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); let acc = 0; for (let s = 1; s < pts.length; s++) { const sl = Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]); if (acc + sl >= L) { const q = along(pts, L); c.lineTo(q[0], q[1]); break; } c.lineTo(pts[s][0], pts[s][1]); acc += sl; } c.stroke(); }; stroke(path, 6.5); });
    net.rings.forEach((rg) => rg.segs.forEach(([i, j, sag]) => { if (reach[i] < rg.r || reach[j] < rg.r) return; const a = along(net.rays[i], rg.r), b = along(net.rays[j], rg.r), mx = (a[0] + b[0]) / 2 - (ay - (a[1] + b[1]) / 2) * 0 + sag * 0.3, my = (a[1] + b[1]) / 2 + sag * 0.3;
      stroke(() => { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke(); }, 4.8); }));
    // crushed pit at the impact point
    const pr = H * 0.05 * Math.min(1, crack * 8); c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.arc(ax, ay, pr, 0, 7); c.fill(); c.strokeStyle = "rgba(20,26,44,.7)"; c.lineWidth = 2; c.stroke();
  }
  c.restore();
};
// standalone live windshield sheet (also used inside Sedan): plane of size [wb, L] facing +z (rotate it into place)
export const ShieldGlass: React.FC<{ p?: V3; rot?: V3; s: [number, number]; st: ShieldState; px?: [number, number] }> = ({ p = [0, 0, 0], rot = [0, 0, 0], s, st, px = [768, 448] }) => {
  const { cv, tmp, tex } = useMemo(() => { const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; const tmp = document.createElement("canvas"); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return { cv, tmp, tex }; }, [px[0], px[1]]);
  drawShield(cv.getContext("2d")!, px[0], px[1], st, tmp); tex.needsUpdate = true;
  return <mesh position={p} rotation={rot} renderOrder={5}><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>;
};

/* =====================================================================================
   SEDAN at v6 scale (PERSON_H 3.75 -> ~1.93 units per metre): 8.8 long, 3.4 wide, roof 3.0. Front = +z, driver seat at +x (left-hand drive).
   Windshield frame: base (y 1.78, z 1.55) -> top (y 2.95, z 0.25). SHIELD gives its centre / axes so scenes can aim at uv points.
   ===================================================================================== */
const SB = [0, 1.78, 1.55] as V3, ST = [0, 2.95, 0.25] as V3;
const SL = Math.hypot(ST[1] - SB[1], ST[2] - SB[2]), SANG = -Math.atan2(SB[2] - ST[2], ST[1] - SB[1]);
export const SHIELD = { center: [0, (SB[1] + ST[1]) / 2, (SB[2] + ST[2]) / 2] as V3, up: [0, Math.cos(SANG), Math.sin(SANG)] as V3, normal: [0, -Math.sin(SANG), Math.cos(SANG)] as V3, wb: 3.1, wt: 2.62, L: SL, ang: SANG };
// world point on the windshield (car-local) from uv (u 0..1 left->right seen from the front, v 0 top .. 1 base)
// s = the Sedan scale (car at the origin, yaw 0)
export const shieldPoint = (u: number, v: number, lift = 0, s = 1): V3 => { const x = (u - 0.5) * SHIELD.wb, y = (0.5 - v) * SHIELD.L; return [(x + SHIELD.normal[0] * lift) * s, (SHIELD.center[1] + SHIELD.up[1] * y + SHIELD.normal[1] * lift) * s, (SHIELD.center[2] + SHIELD.up[2] * y + SHIELD.normal[2] * lift) * s]; };
const sideGlass = (frost: number) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.clearRect(0, 0, W, H); c.beginPath(); c.moveTo(W * 0.14, 0); c.lineTo(W * 0.78, 0); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = `rgba(${lerp(60, 225, frost)},${lerp(90, 238, frost)},${lerp(130, 252, frost)},${lerp(0.42, 0.9, frost)})`; c.fill(); c.save(); c.clip(); c.fillStyle = "rgba(255,255,255,.22)"; c.beginPath(); c.moveTo(W * 0.3, 0); c.lineTo(W * 0.45, 0); c.lineTo(W * 0.3, H); c.lineTo(W * 0.15, H); c.fill(); c.restore(); c.strokeStyle = W8; c.lineWidth = 6; c.beginPath(); c.moveTo(W * 0.14, 0); c.lineTo(W * 0.78, 0); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.stroke(); };
export const Sedan: React.FC<{ p: V3; yaw?: number; color?: string; trim?: string; shield: ShieldState; snow?: number; sideFrost?: number; plate?: string; lights?: number; wiper?: number; interior?: boolean; dash?: string; s?: number /* cartoon scale-up (1.2 = hero car) */ }> = ({ p, yaw = 0, s = 1, color = "#d8323a", trim = "#2b2f3e", shield, snow = 0, sideFrost = 0.6, plate = "BRR 500", lights = 0, wiper = 0, interior = true, dash }) => {
  const W = 3.4, sf = Math.round(sideFrost * 10) / 10, snowC = "#f3f8ff";
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    {/* wheels */}
    {[-1.62, 1.62].map((x) => [-2.75, 2.75].map((z) => <group key={x + "," + z} position={[x, 0.62, z]} rotation={[0, 0, Math.PI / 2]}><Cyl p={[0, 0, 0]} rt={0.62} h={0.46} color="#1f1f29" line={3} /><Cyl p={[0, x > 0 ? 0.24 : -0.24, 0]} rt={0.32} h={0.03} color="#c9ced8" line={2} /></group>))}
    {[-2.75, 2.75].map((z) => [-1, 1].map((sd) => <Box key={z + "a" + sd} p={[sd * 1.66, 1.2, z]} s={[0.12, 0.3, 1.7]} color={trim} line={2} />))}
    {/* lower body, bumpers, sills */}
    <Box p={[0, 1.15, 0]} s={[W, 0.95, 8.4]} color={color} line={4} />
    <Box p={[0, 0.82, 4.28]} s={[W + 0.06, 0.4, 0.34]} color={trim} line={3} /><Box p={[0, 0.82, -4.28]} s={[W + 0.06, 0.4, 0.34]} color={trim} line={3} />
    {[-1, 1].map((sd) => <Box key={"sill" + sd} p={[sd * 1.72, 0.72, 0]} s={[0.08, 0.16, 4.2]} color={trim} line={2} />)}
    {/* hood + trunk lids */}
    <Box p={[0, 1.7, 2.95]} s={[W - 0.1, 0.16, 2.75]} rot={[0.045, 0, 0]} color={color} line={4} />
    <Box p={[0, 1.7, -3.7]} s={[W - 0.1, 0.16, 1.3]} color={color} line={4} />
    {/* front: grille, headlights (+ glow), plate */}
    <Box p={[0, 1.25, 4.22]} s={[1.5, 0.36, 0.06]} color="#191b24" line={2} />{[-0.2, 0, 0.2].map((y, i) => <Box key={"gr" + i} p={[0, 1.25 + y * 0.6, 4.26]} s={[1.4, 0.03, 0.03]} color="#6a7080" line={1} />)}
    {[-1, 1].map((sd) => <React.Fragment key={"hl" + sd}><Box p={[sd * 1.15, 1.34, 4.21]} s={[0.78, 0.3, 0.06]} color={lights > 0.1 ? "#fff6c8" : "#e8f0ff"} line={3} /></React.Fragment>)}
    <SPlane k={"plate" + plate} p={[0, 0.82, 4.46]} s={[1.0, 0.3]} px={[200, 60]} draw={(c, Wp, Hp) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, Wp, Hp); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, Wp - 6, Hp - 6); c.fillStyle = "#1a2a66"; c.font = "900 38px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(plate, Wp / 2, Hp / 2 + 2); }} />
    {/* rear lights */}
    {[-1, 1].map((sd) => <Box key={"tl" + sd} p={[sd * 1.2, 1.35, -4.21]} s={[0.7, 0.26, 0.06]} color="#ff3b3b" line={3} />)}
    {/* belt line + door seams + handles + mirrors */}
    {[-1, 1].map((sd) => <React.Fragment key={"side" + sd}>
      <Box p={[sd * 1.71, 1.62, -0.6]} s={[0.06, 0.06, 5.0]} color={trim} line={1} />
      {[0.15, -1.95].map((z) => <Box key={z} p={[sd * 1.71, 1.12, z]} s={[0.04, 0.85, 0.04]} color={trim} line={1} />)}
      {[-0.35, -2.4].map((z) => <Box key={"h" + z} p={[sd * 1.72, 1.45, z]} s={[0.06, 0.08, 0.36]} color="#c9ced8" line={1} />)}
      <Box p={[sd * 1.92, 1.95, 1.3]} s={[0.42, 0.26, 0.12]} color={color} line={2} /><Box p={[sd * 1.75, 1.88, 1.3]} s={[0.12, 0.08, 0.08]} color={trim} line={1} />
    </React.Fragment>)}
    {/* cabin: A pillars (along the windshield edges), roof, C pillars, rear window */}
    {[-1, 1].map((sd) => <Box key={"ap" + sd} p={[sd * 1.48, SHIELD.center[1], SHIELD.center[2]]} s={[0.16, SHIELD.L + 0.1, 0.16]} rot={[SHIELD.ang, 0, -sd * 0.12]} color={color} line={3} />)}
    <Box p={[0, 1.83, SB[2] - 0.02]} s={[3.2, 0.1, 0.16]} color={trim} line={2} />
    <Box p={[0, 3.0, -0.97]} s={[2.75, 0.12, 2.6]} color={color} line={4} />
    {[-1, 1].map((sd) => <Box key={"cp" + sd} p={[sd * 1.42, 2.37, -2.78]} s={[0.18, 1.6, 0.18]} rot={[0.76, 0, sd * 0.1]} color={color} line={3} />)}
    <mesh position={[0, 2.37, -2.78]} rotation={[0.76, 0, 0]}><planeGeometry args={[2.65, 1.55]} /><meshBasicMaterial color="#27344e" transparent opacity={0.75} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    {[-1, 1].map((sd) => <SPlane key={"sg" + sd} k={"sideglass" + sf} p={[sd * 1.5, 2.36, -0.95]} rot={[0, sd * Math.PI / 2, 0]} s={[4.3, 1.18]} px={[430, 118]} o={1} draw={sideGlass(sf)} />)}
    <Box p={[0, 1.9, 1.5]} s={[1.4, 0.05, 0.06]} rot={[0, 0.22 + wiper * 0.9, 0]} color="#15161d" line={1} />
    <Box p={[-0.15, 1.9, 1.5]} s={[1.4, 0.05, 0.06]} rot={[0, 0.25 + wiper * 0.9, 0]} color="#15161d" line={1} />
    <ShieldGlass p={SHIELD.center} rot={[SHIELD.ang, 0, 0]} s={[SHIELD.wb, SHIELD.L]} st={{ inset: (SHIELD.wb - SHIELD.wt) / 2 / SHIELD.wb, ...shield }} />
    {/* interior: dash, gauges, steering wheel (driver at +x), seats, rear bench */}
    {interior ? <>
      <Box p={[0, 1.72, 1.15]} s={[3.0, 0.32, 0.75]} color="#2a2d3a" line={3} />
      <Box p={[0.75, 1.9, 0.82]} s={[0.9, 0.22, 0.12]} color="#1a1c26" line={2} />
      {dash ? <SPlane k={"dash" + dash} p={[0, 1.95, 0.84]} rot={[0, Math.PI, 0]} s={[0.62, 0.22]} px={[186, 66]} draw={(c, Wp, Hp) => { c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wp, Hp); c.fillStyle = "#ff4a3a"; c.shadowColor = "#ff4a3a"; c.shadowBlur = 10; c.font = "900 48px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(dash, Wp / 2, Hp / 2 + 3); }} /> : null}
      <group position={[0.75, 2.02, 0.45]} rotation={[-0.45, 0, 0]}><Ring p={[0, 0, 0]} r={0.36} tube={0.05} color="#191b24" /><Box p={[0, 0, 0]} s={[0.66, 0.07, 0.05]} color="#3a3d4a" line={1} /><Cyl p={[0, 0, -0.25]} rt={0.06} h={0.5} rot={[Math.PI / 2, 0, 0]} color="#2a2d3a" line={1} /></group>
      {[-0.75, 0.75].map((x) => <React.Fragment key={"seat" + x}><Box p={[x, 1.15, -0.55]} s={[1.0, 0.24, 1.0]} color="#3b3348" line={2} /><Box p={[x, 1.85, -1.1]} s={[1.0, 1.2, 0.22]} rot={[0.12, 0, 0]} color="#3b3348" line={2} /><Box p={[x, 2.55, -1.18]} s={[0.55, 0.3, 0.2]} rot={[0.12, 0, 0]} color="#3b3348" line={2} /></React.Fragment>)}
      <Box p={[0, 1.15, -2.3]} s={[2.8, 0.24, 0.9]} color="#3b3348" line={2} /><Box p={[0, 1.8, -2.75]} s={[2.8, 1.1, 0.2]} rot={[0.15, 0, 0]} color="#3b3348" line={2} />
    </> : null}
    {/* snow load on roof / hood / trunk */}
    {snow > 0 ? <>
      <Box p={[0, 3.06 + 0.12 * snow, -0.97]} s={[2.6, 0.24 * snow, 2.45]} color={snowC} line={2} />
      {[-1.05, -0.3, 0.45, 1.05].map((x, i) => <Ball key={"rs" + i} p={[x, 3.12 + 0.12 * snow, -0.97 + Math.sin(i * 2.3) * 0.7]} r={0.42 * snow} s={[1.6, 0.45, 1.6]} color={snowC} ink={0.03} />)}
      <Box p={[0, 1.8 + 0.06 * snow, 2.95]} s={[3.1, 0.14 * snow, 2.5]} rot={[0.045, 0, 0]} color={snowC} line={2} />
      <Box p={[0, 1.8 + 0.06 * snow, -3.7]} s={[3.1, 0.14 * snow, 1.1]} color={snowC} line={2} />
    </> : null}
  </group>);
};

/* ---------- stovetop kettle: origin = top of the handle (the grip), spout points +x, body hangs below ---------- */
export const KETTLE = { spout: [0.66, -0.36, 0] as V3 }; // spout tip in kettle-local units (scale 1)
export const Kettle: React.FC<{ p: V3; yaw?: number; tilt?: number; s?: number; color?: string; steam?: number; t?: number }> = ({ p, yaw = 0, tilt = 0, s = 1, color = "#3cc6b0" }) => (
  <group position={p} rotation={[0, yaw, 0]}><group rotation={[0, 0, -tilt]} scale={s}>
    <Ring p={[0, -0.27, 0]} r={0.27} tube={0.045} color="#1d1d26" arc={Math.PI} />
    <Cyl p={[0, -0.24, 0]} rt={0.05} h={0.08} color="#1d1d26" line={2} />
    <Ball p={[0, -0.5, 0]} r={0.33} s={[1, 0.55, 1]} color={color} ink={0.035} />
    <Cyl p={[0, -0.75, 0]} rt={0.34} rb={0.43} h={0.42} color={color} line={3} />
    <Cyl p={[0, -0.97, 0]} rt={0.43} rb={0.41} h={0.04} color="#c9ced8" line={2} />
    <Ball p={[0, -0.36, 0]} r={0.06} color="#1d1d26" ink={0.02} />
    <group position={[0.3, -0.78, 0]} rotation={[0, 0, -0.95]}><Cyl p={[0, 0.27, 0]} rt={0.035} rb={0.085} h={0.56} color={color} line={2} /></group>
    <Box p={[0.12, -0.6, 0.3]} s={[0.18, 0.08, 0.02]} color="#ffffff" line={1} />
  </group></group>
);
// world position of the spout tip for a kettle at p with yaw + tilt (radians, + = pour toward +x local) and scale s
export const kettleSpout = (p: V3, yaw: number, tilt: number, s = 1): V3 => {
  const v = new THREE.Vector3(...KETTLE.spout).multiplyScalar(s).applyEuler(new THREE.Euler(0, 0, -tilt)).applyEuler(new THREE.Euler(0, yaw, 0));
  return [p[0] + v.x, p[1] + v.y, p[2] + v.z];
};

/* ---------- falling water arc (spout -> surface) with glossy core + splash beads ---------- */
export const WaterStream: React.FC<{ a: V3; b: V3; k?: number; t: number; r?: number; sag?: number }> = ({ a, b, k = 1, t, r = 0.06, sag = 0.35 }) => {
  const key = [...a, ...b].map((x) => x.toFixed(3)).join(",") + "|" + k.toFixed(2) + "|" + (t * 30 | 0);
  const geo = useMemo(() => { if (k <= 0.01) return null; const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const u = i / 16 * clamp(k); const w = Math.sin(t * 22 + u * 9) * 0.012; pts.push(new THREE.Vector3(lerp(a[0], b[0], u) + w, a[1] + (b[1] - a[1]) * u * u + sag * u * (1 - u) * 0.3, lerp(a[2], b[2], u) + w)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false); }, [key]);
  if (!geo) return null;
  return (<group>
    <mesh geometry={geo}><meshBasicMaterial color="#cfeeff" transparent opacity={0.72} depthWrite={false} /></mesh>
    {k >= 0.99 ? Array.from({ length: 8 }, (_, i) => { const u = (t * 3 + i * 0.125) % 1, ang = i * 2.4, R = 0.1 + u * 0.45; return <mesh key={i} position={[b[0] + Math.cos(ang) * R, b[1] + Math.sin(u * Math.PI) * 0.28, b[2] + Math.sin(ang) * R * 0.6 + 0.05]}><sphereGeometry args={[0.03 * (1 - u * 0.6), 8, 6]} /><meshBasicMaterial color="#f2faff" transparent opacity={0.85} /></mesh>; }) : null}
  </group>);
};

/* ---------- soft puffs: steam / breath / exhaust (normal-blended so they read on bright snow) ---------- */
const puffTex = () => staticTex("puff81", [128, 128], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.55, "rgba(245,250,255,.5)"); g.addColorStop(1, "rgba(240,248,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
export const Steam: React.FC<{ p: V3; t: number; n?: number; rate?: number; r?: number; rise?: number; spread?: number; o?: number; drift?: V3; on?: number }> = ({ p, t, n = 10, rate = 0.6, r = 0.35, rise = 1.6, spread = 0.35, o = 0.8, drift = [0.25, 0, 0], on = 1 }) => {
  if (on <= 0.01) return null; const tex = puffTex();
  return (<group>{Array.from({ length: n }, (_, i) => { const u = (t * rate + i / n) % 1, wob = Math.sin(t * 2 + i * 1.7) * spread * u;
    return <Sprite key={i} p={[p[0] + wob + drift[0] * u, p[1] + rise * u + drift[1] * u, p[2] + Math.cos(i * 2.1) * spread * u * 0.5 + drift[2] * u]} s={r * (0.5 + u * 1.6)} tex={tex} o={o * on * Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.9} additive={false} />; })}</group>);
};
// cold-breath puff from a mouth every ~1.3 s
export const Breath: React.FC<{ p: V3; t: number; dir?: number; period?: number; o?: number }> = ({ p, t, dir = 1, period = 1.3, o = 0.75 }) => {
  const tex = puffTex(), u = (t % period) / period; if (u > 0.7) return null; const k = u / 0.7;
  return <>{[0, 1, 2].map((i) => <Sprite key={i} p={[p[0] + dir * (0.1 + k * 0.5 + i * 0.1), p[1] + k * 0.2 + i * 0.03, p[2] + 0.05]} s={0.16 + k * 0.4 - i * 0.04} tex={tex} o={o * (1 - k) * (1 - i * 0.25)} additive={false} />)}</>;
};

/* ---------- falling snow flakes (deterministic in t) ---------- */
export const Snowfall: React.FC<{ t: number; c: V3; area: V3; n?: number; r?: number; speed?: number; o?: number }> = ({ t, c, area, n = 60, r = 0.05, speed = 0.6, o = 0.9 }) => {
  const tex = staticTex("flake81", [64, 64], (g, W, H) => { const gr = g.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, W / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  return (<group position={c}>{Array.from({ length: n }, (_, i) => { const sp = speed * (0.7 + rnd(i) * 0.6), u = (t * sp / area[1] * 3 + rnd(i * 3.1)) % 1;
    return <Sprite key={i} p={[(rnd(i * 7.3) - 0.5) * area[0] + Math.sin(t * 0.9 + i) * 0.25, area[1] * (1 - u), (rnd(i * 5.7) - 0.5) * area[2]]} s={r * 2 * (0.6 + rnd(i * 2) * 0.8)} tex={tex} o={o} additive={false} />; })}</group>);
};

/* ---------- small winter street props ---------- */
export const Snowman: React.FC<{ p: V3; s?: number; scarf?: string }> = ({ p, s = 1, scarf = "#e5233a" }) => (
  <group position={p} scale={s}>
    <Ball p={[0, 0.55, 0]} r={0.6} color="#f6f9ff" /><Ball p={[0, 1.38, 0]} r={0.42} color="#f6f9ff" /><Ball p={[0, 2.0, 0]} r={0.3} color="#f6f9ff" />
    <Cyl p={[0, 2.06, 0.34]} rt={0.0} rb={0.06} h={0.3} rot={[Math.PI / 2, 0, 0]} color="#ff8a2a" line={2} />
    {[-0.1, 0.1].map((x) => <Ball key={x} p={[x, 2.1, 0.27]} r={0.035} color="#1b1b2a" ink={0.01} />)}{[1.25, 1.42, 1.59].map((y) => <Ball key={y} p={[0, y, 0.41]} r={0.04} color="#1b1b2a" ink={0.01} />)}
    <Cyl p={[0, 1.76, 0]} rt={0.33} h={0.1} color={scarf} line={2} /><Box p={[0.18, 1.55, 0.3]} s={[0.12, 0.38, 0.05]} rot={[0, 0, 0.2]} color={scarf} line={2} />
    <Cyl p={[0, 2.34, 0]} rt={0.2} h={0.32} color="#1b1b2a" line={2} /><Cyl p={[0, 2.2, 0]} rt={0.32} h={0.04} color="#1b1b2a" line={2} />
    {[-1, 1].map((sd) => <Cyl key={sd} p={[sd * 0.62, 1.55, 0]} rt={0.025} h={0.7} rot={[0, 0, sd * 0.9]} color="#6b3f22" line={1} />)}
  </group>
);
export const Mailbox: React.FC<{ p: V3; color?: string; flag?: number }> = ({ p, color = "#2f6bff", flag = 0 }) => (
  <group position={p}><Box p={[0, 0.6, 0]} s={[0.12, 1.2, 0.12]} color="#6b3f22" line={2} /><Box p={[0, 1.35, 0]} s={[0.45, 0.4, 0.8]} color={color} line={3} /><Box p={[0, 1.6, 0]} s={[0.42, 0.14, 0.75]} color="#f3f8ff" line={2} />
    <group position={[0.25, 1.35, -0.2]} rotation={[flag, 0, 0]}><Box p={[0, 0.2, 0]} s={[0.03, 0.4, 0.05]} color="#e5233a" line={1} /><Box p={[0, 0.35, 0.1]} s={[0.03, 0.14, 0.2]} color="#e5233a" line={1} /></group></group>
);
// liquid thermometer: level 0..1, colour of the liquid (red hot / blue cold), optional label tag under the bulb
export const Thermometer: React.FC<{ p: V3; h?: number; level: number; color?: string; rot?: V3 }> = ({ p, h = 2.4, level, color = "#e5233a", rot }) => (
  <group position={p} rotation={rot}>
    <Box p={[0, h / 2, -0.06]} s={[0.5, h + 0.3, 0.08]} color="#f4efe2" line={3} />
    {Array.from({ length: 9 }, (_, i) => <Box key={i} p={[0.14, 0.35 + (i / 8) * (h - 0.6), -0.01]} s={[i % 2 ? 0.08 : 0.14, 0.025, 0.02]} color={INK} line={1} />)}
    <Cyl p={[0, h / 2 + 0.05, 0.02]} rt={0.07} h={h - 0.35} color="#e8f2ff" line={2} />
    <Cyl p={[0, 0.25 + (h - 0.5) * clamp(level) / 2, 0.03]} rt={0.045} h={Math.max(0.02, (h - 0.5) * clamp(level))} color={color} line={1} />
    <Ball p={[0, 0.2, 0.03]} r={0.16} color={color} ink={0.03} />
  </group>
);
// translucent glass block with ink edges; heat 0..1 glows orange, frost 0..1 whitens + rime
export const GlassBlock: React.FC<{ p: V3; s: V3; heat?: number; frost?: number; o?: number; base?: string; rot?: V3 }> = ({ p, s, heat = 0, frost = 0, o = 0.55, base = "#9fd8f0", rot }) => {
  const col = new THREE.Color(base).lerp(new THREE.Color("#ff7a2a"), clamp(heat) * 0.85).lerp(new THREE.Color("#f2f8ff"), clamp(frost) * 0.75);
  return (<group position={p} rotation={rot}>
    <mesh renderOrder={2}><boxGeometry args={s} /><meshToonMaterial color={col} gradientMap={ramp} transparent opacity={lerp(o, 0.9, Math.max(clamp(heat) * 0.6, clamp(frost)))} depthWrite={false} emissive={new THREE.Color("#ff5a10")} emissiveIntensity={clamp(heat) * 0.55} /></mesh>
    <InkEdges p={[0, 0, 0]} s={s} line={4} />
    <mesh position={[-s[0] * 0.25, s[1] * 0.1, s[2] / 2 + 0.005]}><planeGeometry args={[s[0] * 0.08, s[1] * 0.8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} /></mesh>
  </group>);
};
// itemised bill / receipt (static texture), lines = [label, amount]; total printed big at the bottom
// k = unrolled fraction (0..1): only the top part of the bill is shown (pivot at the top edge, p = top-centre)
export const Receipt: React.FC<{ p: V3; rot?: V3; s?: [number, number]; head?: string; lines: [string, string][]; total: string; stamp?: string; k?: number }> = ({ p, rot, s = [1.3, 2.1], head = "AUTO GLASS CO.", lines, total, stamp, k = 1 }) => {
  const kq = Math.max(0.15, Math.round(clamp(k) * 20) / 20), full = [Math.round(s[0] * 200), Math.round(s[1] * 200)] as [number, number];
  return <SPlane k={`rcpt|${head}|${JSON.stringify(lines)}|${total}|${stamp}|${kq}|${s.join("x")}`} p={[p[0], p[1] - s[1] * kq / 2, p[2]]} rot={rot} s={[s[0], s[1] * kq]} px={[full[0], Math.round(full[1] * kq)]} draw={(cc, Wc, Hc) => { const cv = document.createElement("canvas"); cv.width = full[0]; cv.height = full[1]; const c = cv.getContext("2d")!, W = full[0], H = full[1]; void Wc; {
    c.fillStyle = "#fffdf4"; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); for (let x = W; x >= 0; x -= W / 12) c.lineTo(x, H - (x / (W / 12)) % 2 * 10); c.closePath(); c.fill(); c.strokeStyle = W8; c.lineWidth = 6; c.stroke();
    c.fillStyle = W8; c.textAlign = "center"; c.font = `900 ${Math.round(W * 0.1)}px Inter, Arial`; c.fillText(head, W / 2, H * 0.09); c.fillRect(W * 0.08, H * 0.12, W * 0.84, 4);
    c.font = `700 ${Math.round(W * 0.07)}px Inter, Arial`; lines.forEach(([a, b], i) => { const y = H * (0.2 + i * 0.075); c.textAlign = "left"; c.fillText(a, W * 0.08, y); c.textAlign = "right"; c.fillText(b, W * 0.92, y); });
    const ty = H * 0.82; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(W * 0.08, ty - H * 0.09); c.lineTo(W * 0.92, ty - H * 0.09); c.stroke(); c.setLineDash([]);
    c.textAlign = "left"; c.font = `900 ${Math.round(W * 0.09)}px Inter, Arial`; c.fillText("TOTAL", W * 0.08, ty); c.textAlign = "right"; c.fillStyle = "#c8102e"; c.font = `900 ${Math.round(W * 0.2)}px Inter, Arial`; c.fillText(total, W * 0.93, ty + H * 0.03);
    if (stamp) { c.save(); c.translate(W * 0.5, H * 0.55); c.rotate(-0.25); c.strokeStyle = "rgba(200,16,46,.8)"; c.lineWidth = 8; c.strokeRect(-W * 0.36, -H * 0.06, W * 0.72, H * 0.12); c.fillStyle = "rgba(200,16,46,.85)"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${Math.round(W * 0.11)}px Inter, Arial`; c.fillText(stamp, 0, 0); c.restore(); }
    } cc.clearRect(0, 0, Wc, Hc); cc.drawImage(cv, 0, 0, W, Hc, 0, 0, W, Hc); }} />;
};
// snowy pine: stacked cones with white snow caps
export const Pine: React.FC<{ p: V3; s?: number; color?: string; snow?: number }> = ({ p, s = 1, color = "#1f6a4a", snow = 1 }) => (
  <group position={p} scale={s}><Cyl p={[0, 0.5, 0]} rt={0.14} rb={0.18} h={1.0} color="#5a3420" line={2} />
    {[[1.0, 1.25, 1.5], [1.8, 1.0, 1.3], [2.5, 0.72, 1.1]].map(([y, r, hh], i) => <React.Fragment key={i}><Cyl p={[0, y + hh / 2, 0]} rt={0} rb={r} h={hh} color={color} line={3} />{snow ? <Cyl p={[0, y + hh * 0.78, 0]} rt={0} rb={r * 0.48} h={hh * 0.45} color="#f3f8ff" line={2} /> : null}</React.Fragment>)}
  </group>
);
