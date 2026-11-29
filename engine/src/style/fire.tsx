// v9 wildfire kit (first used in videos/Backburn.tsx). Logged in rules/ACTION-LIBRARY.md.
// Flames (boiling toon flames, yaw-only so the base stays on the ground), FlameRow, SmokePlume, ScorchRing (burn ring with
// progress), FireSim + FireField (Dijkstra fire-spread over a fuel map: firebreaks really stop it and the front wraps around
// obstacles), FlameCritter (fire as a hungry creature for explainers), DripTorch, Extinguisher, Spigot, Tube, WaterArc,
// Sprinkler, WaterSheet, PicketFence, RanchHouse, Rubble, Pickup, Mailbox, JerryCan, BurntTree, Tufts, MittenArm (first-person
// hands), useRepTex (repeating ground textures: dry grass / lawn / ash / asphalt / dirt / char).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball } from "./toon";
import { V3, lerp, clamp } from "./kit";
import { Extrude } from "./extra";
import { SPlane, GlowS, Ring } from "./extra2";

const W8 = "#1e1714";
const PI = Math.PI;
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* ---------- texture caches ---------- */
const fCache = new Map<string, THREE.CanvasTexture>();
export function fireTex(key: string, px: [number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, wrap = false) {
  const k = key + "|" + px.join("x") + (wrap ? "w" : ""); const hit = fCache.get(k); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; draw(cv.getContext("2d")!, px[0], px[1]);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; fCache.set(k, t); return t;
}
// repeating ground textures; each use gets its own clone so repeat can differ
export type GroundKind = "dry" | "lawn" | "ash" | "asphalt" | "dirt" | "char" | "concrete";
const GROUND: Record<GroundKind, [string, string, string]> = {
  dry: ["#d8b25a", "#c69a42", "#f0d27a"], lawn: ["#4fb348", "#3f9c3c", "#7ad36a"], ash: ["#6a6462", "#57514f", "#8a8480"],
  asphalt: ["#3a3c44", "#33353c", "#565964"], dirt: ["#8a6440", "#7a5634", "#a47a50"], char: ["#2a2321", "#1e1918", "#4a403c"], concrete: ["#b9b4aa", "#aaa59b", "#d0cbc0"],
};
const drawGround = (kind: GroundKind) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  const [a, b, hi] = GROUND[kind]; c.fillStyle = a; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? b : a; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(hsh(i) * W, hsh(i + 50) * H, 10 + hsh(i + 9) * 26, 6 + hsh(i + 3) * 14, hsh(i + 7) * 3, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  if (kind === "dry" || kind === "lawn") { for (let i = 0; i < 260; i++) { const x = hsh(i * 3.1) * W, y = hsh(i * 7.3) * H, L = 7 + hsh(i) * 11; c.strokeStyle = i % 3 ? b : hi; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - L * 0.6, x + (hsh(i + 2) - 0.5) * 8, y - L); c.stroke(); } }
  if (kind === "ash" || kind === "char") { for (let i = 0; i < 220; i++) { c.fillStyle = i % 4 ? hi : kind === "char" ? "#ff7a2a" : "#2a2422"; c.globalAlpha = i % 4 ? 0.55 : kind === "char" ? 0.25 : 0.6; c.fillRect(hsh(i * 2.7) * W, hsh(i * 5.9) * H, 2 + hsh(i) * 3, 2 + hsh(i + 1) * 3); } c.globalAlpha = 1;
    c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); let x = hsh(i * 11) * W, y = hsh(i * 13) * H; c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (hsh(i * 7 + k) - 0.5) * 40; y += (hsh(i * 5 + k) - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } }
  if (kind === "asphalt" || kind === "concrete" || kind === "dirt") { for (let i = 0; i < 300; i++) { c.fillStyle = i % 2 ? hi : b; c.globalAlpha = 0.5; c.fillRect(hsh(i * 2.3) * W, hsh(i * 4.1) * H, 2, 2); } c.globalAlpha = 1; }
};
export const useRepTex = (kind: GroundKind, rep: [number, number]) => {
  const base = fireTex("ground-" + kind, [256, 256], drawGround(kind), true);
  return useMemo(() => { const t = base.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); return t; }, [base, rep[0], rep[1]]);
};
// flat textured ground patch (unlit; tint with `color`)
export const Ground: React.FC<{ kind: GroundKind; p: V3; s: [number, number]; unit?: number; color?: string; rotY?: number }> = ({ kind, p, s, unit = 3, color = "#ffffff", rotY = 0 }) => {
  const tex = useRepTex(kind, [s[0] / unit, s[1] / unit]);
  return <mesh position={p} rotation={[-PI / 2, 0, rotY]}><planeGeometry args={s} /><meshBasicMaterial map={tex} color={color} /></mesh>;
};
export const GroundDisc: React.FC<{ kind: GroundKind; p: V3; r: number; unit?: number; color?: string }> = ({ kind, p, r, unit = 3, color = "#ffffff" }) => {
  const tex = useRepTex(kind, [r * 2 / unit, r * 2 / unit]);
  return <mesh position={p} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[r, 72]} /><meshBasicMaterial map={tex} color={color} /></mesh>;
};

/* ---------- toon flame ---------- */
const flamePath = (c: CanvasRenderingContext2D, W: number, H: number, v: number) => {
  const r = (n: number) => hsh(n * 3.3 + v * 17.7);
  const pts: [number, number][] = [
    [0.5, 0.99], [0.9, 0.86], [0.86, 0.58], [0.8 + r(1) * 0.1, 0.22 + r(2) * 0.12], [0.66, 0.46], [0.52 + (r(3) - 0.5) * 0.14, 0.0 + r(4) * 0.06],
    [0.4, 0.38], [0.16 + r(5) * 0.08, 0.3 + r(6) * 0.12], [0.16, 0.6], [0.1, 0.86],
  ];
  const P = pts.map(([x, y]) => [x * W, y * H]);
  c.beginPath(); const m0 = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2]; c.moveTo(m0[0], m0[1]);
  for (let i = 1; i <= P.length; i++) { const a = P[i % P.length], b = P[(i + 1) % P.length]; const sharp = i === 3 || i === 5 || i === 7; if (sharp) { c.lineTo(a[0], a[1]); c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } else c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath();
};
export const FLAME_PAL = { outer: "#ff4a1c", mid: "#ff9a1f", core: "#ffe36a" };
const flameTex = (v: number, dull = false) => fireTex("flame" + v + (dull ? "d" : ""), [128, 192], (c, W, H) => {
  c.clearRect(0, 0, W, H); const pad = 8, w = W - pad * 2, h = H - pad * 2;
  const layer = (sc: number, col: string, ink: boolean) => { c.save(); c.translate(W / 2, pad + h * 0.97); c.scale(sc, sc); c.translate(-W / 2, -(pad + h * 0.97)); c.translate(pad, pad); flamePath(c, w, h, v); c.restore(); if (ink) { c.strokeStyle = W8; c.lineWidth = 7; c.lineJoin = "round"; c.stroke(); } c.fillStyle = col; c.fill(); };
  layer(1, dull ? "#b8402a" : FLAME_PAL.outer, true); layer(0.7, dull ? "#d86a2a" : FLAME_PAL.mid, false); layer(0.42, dull ? "#f0a050" : FLAME_PAL.core, false);
});
const flameGlowColor = "rgba(255,130,40,1)";
// one boiling flame; base at p (on the ground), height h. Yaw-only so it stands up in any camera pitch.
export const Flame: React.FC<{ p: V3; h: number; t: number; seed?: number; o?: number; glow?: number; dull?: boolean; lean?: number }> = ({ p, h, t, seed = 0, o = 1, glow = 0, dull, lean = 0 }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]); });
  if (h <= 0.02 || o <= 0.01) return null;
  const v = ((Math.floor(t * 9 + seed * 3.7) % 4) + 4) % 4, fl = 1 + 0.09 * Math.sin(t * 17 + seed * 5.1), hh = h * fl, ww = h * 0.66 * (1 - 0.05 * Math.sin(t * 13 + seed));
  return (<>
    <group ref={ref} position={p}><group rotation={[0, 0, 0.07 * Math.sin(t * 6 + seed) + lean]}>
      <mesh position={[0, hh * 0.47, 0]}><planeGeometry args={[ww, hh]} /><meshBasicMaterial map={flameTex(v, dull)} transparent opacity={Math.min(1, o)} alphaTest={0.05} side={THREE.DoubleSide} /></mesh>
    </group></group>
    {glow > 0 ? <GlowS p={[p[0], p[1] + h * 0.45, p[2]]} r={h * 0.95} color={flameGlowColor} o={glow * o * (0.85 + 0.15 * Math.sin(t * 11 + seed))} /> : null}
  </>);
};
// row of flames along a -> b (fire line / wall). h may vary per flame via hf(u)
export const FlameRow: React.FC<{ a: V3; b: V3; n: number; h: number; t: number; seed?: number; hf?: (u: number) => number; glow?: number; jitter?: number }> = ({ a, b, n, h, t, seed = 0, hf, glow = 0.35, jitter = 0.4 }) => (
  <>{Array.from({ length: n }, (_, i) => { const u = n === 1 ? 0.5 : i / (n - 1), j = (hsh(i + seed * 9) - 0.5) * jitter;
    const p: V3 = [lerp(a[0], b[0], u) + j, lerp(a[1], b[1], u), lerp(a[2], b[2], u) + (hsh(i * 3 + seed) - 0.5) * jitter];
    const hh = h * (hf ? hf(u) : 1) * (0.75 + 0.5 * hsh(i * 7 + seed));
    return <Flame key={i} p={p} h={hh} t={t} seed={i + seed * 13} glow={i % 3 === 0 ? glow : 0} />; })}</>
);

/* ---------- smoke ---------- */
const puffTex = () => fireTex("puff9", [128, 128], (c, W, H) => {
  c.clearRect(0, 0, W, H); const blobs: [number, number, number][] = [[0.5, 0.56, 0.3], [0.32, 0.6, 0.2], [0.68, 0.6, 0.21], [0.42, 0.38, 0.22], [0.6, 0.4, 0.19]];
  c.fillStyle = "rgba(30,23,20,.35)"; blobs.forEach(([x, y, r]) => { c.beginPath(); c.arc(x * W, y * H, r * W + 4, 0, 7); c.fill(); });
  const g = c.createLinearGradient(0, H * 0.2, 0, H * 0.9); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#c9c4c2"); c.fillStyle = g; blobs.forEach(([x, y, r]) => { c.beginPath(); c.arc(x * W, y * H, r * W, 0, 7); c.fill(); });
});
export const Puff: React.FC<{ p: V3; s: number; color: string; o?: number; spin?: number }> = ({ p, s, color, o = 1, spin = 0 }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.01) return null;
  return <group ref={ref} position={p}><mesh rotation={[0, 0, spin]}><planeGeometry args={[s, s]} /><meshBasicMaterial map={puffTex()} color={color} transparent opacity={Math.min(1, o)} depthWrite={false} /></mesh></group>;
};
// rising smoke column: n puffs cycling up `h` units, drifting with wind, growing
export const SmokePlume: React.FC<{ p: V3; t: number; n?: number; h?: number; r?: number; grow?: number; wind?: [number, number]; rise?: number; color?: string; o?: number; seed?: number }> = ({ p, t, n = 8, h = 6, r = 0.8, grow = 2.5, wind = [0.6, 0], rise = 0.22, color = "#6a5a55", o = 0.75, seed = 0 }) => (
  <>{Array.from({ length: n }, (_, i) => { const u = (t * rise + i / n + seed * 0.137) % 1;
    return <Puff key={i} p={[p[0] + wind[0] * u * h + Math.sin(i * 3 + seed) * r * 0.3, p[1] + u * h, p[2] + wind[1] * u * h + Math.cos(i * 2 + seed) * r * 0.2]} s={r * (1 + grow * u)} color={color} o={o * Math.pow(Math.sin(PI * Math.min(1, u * 1.15)), 0.7)} spin={i + u} />; })}</>
);

/* ---------- burned ring ---------- */
// annulus of scorched ground around c (r0..r1); k = progress 0..1 (angle swept from `start`), ember = glowing rim at the front
export const ScorchRing: React.FC<{ c: V3; r0: number; r1: number; k?: number; start?: number; kind?: GroundKind; color?: string }> = ({ c, r0, r1, k = 1, start = 0, kind = "char", color = "#ffffff" }) => {
  const tex = useRepTex(kind, [r1 / 1.6, r1 / 1.6]);
  if (k <= 0.001) return null;
  return <mesh position={[c[0], c[1] + 0.035, c[2]]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[r0, r1, 128, 1, start, Math.min(1, k) * PI * 2]} /><meshBasicMaterial map={tex} color={color} transparent opacity={0.97} /></mesh>;
};
// world position on the ring for angle a (matches ScorchRing / ringGeometry after the -90deg X rotation)
export const ringAt = (c: V3, r: number, a: number): V3 => [c[0] + Math.cos(a) * r, c[1], c[2] - Math.sin(a) * r];

/* ---------- fire spread sim (Dijkstra arrival times over a fuel map) ---------- */
export type FireSim = { x0: number; z0: number; cell: number; nx: number; nz: number; tign: Float64Array };
// fuel(x,z): 0 = firebreak (never burns), >0 = spread-speed multiplier. src(x,z) = cells burning at sim time 0. speed in units/s.
export function makeFireSim(o: { x0: number; z0: number; x1: number; z1: number; cell: number; src: (x: number, z: number) => boolean; fuel: (x: number, z: number) => number; speed: number; noise?: number; seed?: number }): FireSim {
  const nx = Math.ceil((o.x1 - o.x0) / o.cell), nz = Math.ceil((o.z1 - o.z0) / o.cell), N = nx * nz;
  const fuel = new Float32Array(N), tign = new Float64Array(N).fill(Infinity);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = o.x0 + (i + 0.5) * o.cell, z = o.z0 + (j + 0.5) * o.cell; fuel[j * nx + i] = o.fuel(x, z) * (1 + (o.noise ?? 0.35) * (hsh(i * 13.1 + j * 7.7 + (o.seed ?? 0)) - 0.5)); }
  // binary heap of [time, index]
  const hv: number[] = [], hi: number[] = [];
  const push = (v: number, i: number) => { hv.push(v); hi.push(i); let k = hv.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (hv[p] <= hv[k]) break; [hv[p], hv[k]] = [hv[k], hv[p]]; [hi[p], hi[k]] = [hi[k], hi[p]]; k = p; } };
  const pop = () => { const v = hv[0], i = hi[0], lv = hv.pop()!, li = hi.pop()!; if (hv.length) { hv[0] = lv; hi[0] = li; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < hv.length && hv[l] < hv[m]) m = l; if (r < hv.length && hv[r] < hv[m]) m = r; if (m === k) break; [hv[m], hv[k]] = [hv[k], hv[m]]; [hi[m], hi[k]] = [hi[k], hi[m]]; k = m; } } return [v, i]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = o.x0 + (i + 0.5) * o.cell, z = o.z0 + (j + 0.5) * o.cell; const id = j * nx + i; if (fuel[id] > 0 && o.src(x, z)) { tign[id] = 0; push(0, id); } }
  const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  while (hv.length) { const [v, id] = pop(); if (v > tign[id]) continue; const i = id % nx, j = (id / nx) | 0;
    for (const [di, dj, L] of nb) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const n2 = b * nx + a; if (fuel[n2] <= 0) continue;
      const nt = v + (L * o.cell) / (o.speed * 0.5 * (fuel[id] + fuel[n2])); if (nt < tign[n2]) { tign[n2] = nt; push(nt, n2); } } }
  return { x0: o.x0, z0: o.z0, cell: o.cell, nx, nz, tign };
}
export const simAt = (s: FireSim, x: number, z: number) => { const i = Math.floor((x - s.x0) / s.cell), j = Math.floor((z - s.z0) / s.cell); if (i < 0 || j < 0 || i >= s.nx || j >= s.nz) return Infinity; return s.tign[j * s.nx + i]; };
// flame envelope for a cell that ignited dt seconds ago (0 before, rises fast, holds, dies after `burn`)
export const flameEnv = (dt: number, burn: number) => (dt < 0 ? 0 : smooth(0, 0.3, dt) * (1 - smooth(burn * 0.45, burn, dt)));

// ground overlay (ash where burned + glowing band where burning) + lattice flames + smoke, all driven by sim time `t`
export const FireField: React.FC<{ sim: FireSim; t: number; y?: number; burn?: number; flameH?: number; stride?: number; maxFlames?: number; tall?: (x: number, z: number) => number;
  smoke?: boolean; smokeColor?: string; ashKind?: GroundKind; near?: V3; nearR?: number; glow?: number; flames?: boolean }> = ({ sim, t, y = 0.045, burn = 2.4, flameH = 2.2, stride = 3, maxFlames = 170, tall, smoke = true, smokeColor = "#5a4a46", ashKind = "ash", near, nearR = 1e9, glow = 0.35, flames = true }) => {
  const { nx, nz, cell, x0, z0, tign } = sim;
  const ash = useRepTex(ashKind, [(nx * cell) / 3, (nz * cell) / 3]);
  const can = useMemo(() => { const m = document.createElement("canvas"); m.width = nx; m.height = nz; const g = document.createElement("canvas"); g.width = nx; g.height = nz;
    const mt = new THREE.CanvasTexture(m), gt = new THREE.CanvasTexture(g); gt.colorSpace = THREE.SRGBColorSpace; return { m, g, mt, gt, mi: m.getContext("2d")!.createImageData(nx, nz), gi: g.getContext("2d")!.createImageData(nx, nz) }; }, [sim]);
  { const md = can.mi.data, gd = can.gi.data;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const id = j * nx + i, px = id * 4; // canvas row j = world z0 + j*cell (plane top edge = -z after the -90deg X rotation, flipY texture)
      const dt = t - tign[id]; const a = dt < 0 || !isFinite(dt) ? 0 : clamp(dt / 0.8) * (0.86 + 0.14 * hsh(id)); md[px] = md[px + 1] = md[px + 2] = Math.round(a * 255); md[px + 3] = 255;
      const gl = dt < 0 || !isFinite(dt) ? 0 : Math.exp(-dt * 2.6 / burn) * clamp(dt / 0.15); gd[px] = Math.round(255 * gl); gd[px + 1] = Math.round(120 * gl * gl); gd[px + 2] = Math.round(30 * gl * gl); gd[px + 3] = 255; }
    can.m.getContext("2d")!.putImageData(can.mi, 0, 0); can.g.getContext("2d")!.putImageData(can.gi, 0, 0); can.mt.needsUpdate = true; can.gt.needsUpdate = true; }
  const W = nx * cell, D = nz * cell, cx = x0 + W / 2, cz = z0 + D / 2;
  const fl: React.ReactNode[] = [], sm: React.ReactNode[] = [];
  if (flames) { const cand: { id: number; dt: number; x: number; z: number }[] = [];
    for (let j = 0; j < nz; j += stride) for (let i = 0; i < nx; i += stride) {
      const ii = Math.min(nx - 1, i + Math.floor(hsh(i * 3.7 + j) * stride)), jj = Math.min(nz - 1, j + Math.floor(hsh(j * 5.3 + i) * stride)), id = jj * nx + ii; const dt = t - tign[id]; if (!(dt >= 0 && dt < burn)) continue;
      const x = x0 + (ii + 0.5) * cell, z = z0 + (jj + 0.5) * cell; if (near && Math.hypot(x - near[0], z - near[2]) > nearR) continue; cand.push({ id, dt, x, z }); }
    if (cand.length > maxFlames) cand.sort((p1, p2) => p1.dt - p2.dt); // over budget: keep the freshest (the moving front)
    for (const { id, dt, x, z } of cand.slice(0, maxFlames)) { const e = flameEnv(dt, burn), hh = flameH * e * (tall ? tall(x, z) : 1) * (0.7 + 0.6 * hsh(id * 1.3));
      fl.push(<Flame key={id} p={[x, y, z]} h={hh} t={t} seed={id % 97} glow={id % 5 === 0 ? glow : 0} />); } }
  if (smoke) for (let j = 0; j < nz; j += stride * 3) for (let i = 0; i < nx; i += stride * 3) { const id = j * nx + i, dt = t - tign[id]; if (!(dt > 0.6 && dt < burn + 5)) continue; const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell;
    if (near && Math.hypot(x - near[0], z - near[2]) > nearR * 1.4) continue; const u = clamp((dt - 0.6) / (burn + 4.4));
    sm.push(<Puff key={"s" + id} p={[x + u * 2, flameH * (0.6 + u * 2.4), z]} s={flameH * (0.8 + u * 2.2)} color={smokeColor} o={0.55 * Math.sin(PI * u)} spin={id} />); }
  return (<group>
    <mesh position={[cx, y - 0.01, cz]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshBasicMaterial map={ash} alphaMap={can.mt} transparent depthWrite={false} /></mesh>
    <mesh position={[cx, y, cz]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshBasicMaterial map={can.gt} transparent blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
    {fl}{sm}
  </group>);
};

/* ---------- fire as a creature (explainers: "fire is alive, it eats fuel") ---------- */
export type CritterMood = "happy" | "chomp" | "hungry" | "starve";
export const FlameCritter: React.FC<{ p: V3; h: number; t: number; mood?: CritterMood; k?: number /* starve progress 0..1 */; lookX?: number; chomp?: number; seed?: number; flip?: boolean }> = ({ p, h, t, mood = "happy", k = 0, lookX = 0, chomp = 0, seed = 0, flip }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  const { cv, tex } = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 384; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return { cv, tex }; }, []);
  React.useLayoutEffect(() => { if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]); });
  const c = cv.getContext("2d")!, W = 256, H = 384; c.clearRect(0, 0, W, H);
  const starve = mood === "starve" ? clamp(k) : 0, sc = 1 - starve * 0.62, dull = starve > 0.3;
  const v = ((Math.floor(t * 8 + seed) % 4) + 4) % 4, bob = Math.sin(t * 9 + seed) * 4;
  c.save(); if (flip) { c.translate(W, 0); c.scale(-1, 1); }
  c.translate(W / 2, H * 0.97); c.scale(sc * (1 + 0.04 * Math.sin(t * 14)), sc * (1 + 0.06 * Math.sin(t * 11 + 1))); c.translate(-W / 2, -H * 0.97);
  const layer = (s2: number, col: string, ink: boolean) => { c.save(); c.translate(W / 2, H * 0.95); c.scale(s2, s2); c.translate(-W / 2, -H * 0.95); c.translate(14, 10); flamePath(c, W - 28, H - 20, v); c.restore(); if (ink) { c.strokeStyle = W8; c.lineWidth = 9; c.lineJoin = "round"; c.stroke(); } c.fillStyle = col; c.fill(); };
  layer(1, dull ? "#a8402e" : FLAME_PAL.outer, true); layer(0.72, dull ? "#c8683a" : FLAME_PAL.mid, false); layer(0.46, dull ? "#e0a060" : FLAME_PAL.core, false);
  // face
  const fx = W / 2 + lookX * 10, fy = H * 0.66 + bob;
  const eye = (ex: number) => { c.fillStyle = "#fffaf0"; c.strokeStyle = W8; c.lineWidth = 6; c.beginPath(); c.ellipse(ex, fy, 22, mood === "hungry" || starve > 0 ? 18 : 26, 0, 0, 7); c.fill(); c.stroke();
    if (starve > 0.82) { c.strokeStyle = W8; c.lineWidth = 6; c.beginPath(); c.moveTo(ex - 11, fy - 11); c.lineTo(ex + 11, fy + 11); c.moveTo(ex + 11, fy - 11); c.lineTo(ex - 11, fy + 11); c.stroke(); return; }
    if (starve > 0.45) { c.strokeStyle = W8; c.lineWidth = 4; c.beginPath(); for (let a = 0; a < 12; a += 0.3) { const rr = a * 1.6; c.lineTo(ex + Math.cos(a + t * 9) * rr, fy + Math.sin(a + t * 9) * rr); } c.stroke(); return; }
    c.fillStyle = W8; c.beginPath(); c.arc(ex + lookX * 8, fy + (mood === "hungry" ? 4 : 2), 10, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ex + lookX * 8 - 3, fy - 2, 3.5, 0, 7); c.fill();
    if (mood === "hungry" || starve > 0) { c.fillStyle = dull ? "#a8402e" : FLAME_PAL.mid; c.fillRect(ex - 24, fy - 30, 48, 18 + starve * 10); c.strokeStyle = W8; c.lineWidth = 5; c.beginPath(); c.moveTo(ex - 22, fy - 12 + starve * 10); c.lineTo(ex + 22, fy - 12 + starve * 10); c.stroke(); } };
  eye(fx - 34); eye(fx + 34);
  // brows
  c.strokeStyle = W8; c.lineWidth = 9; c.lineCap = "round"; const sad = mood === "hungry" || starve > 0 ? 1 : mood === "chomp" ? -0.6 : -0.2;
  c.beginPath(); c.moveTo(fx - 56, fy - 36 - sad * 6); c.lineTo(fx - 16, fy - 38 + sad * 8); c.moveTo(fx + 16, fy - 38 + sad * 8); c.lineTo(fx + 56, fy - 36 - sad * 6); c.stroke();
  // mouth
  const my = fy + 48; c.fillStyle = "#5a1410"; c.strokeStyle = W8; c.lineWidth = 6;
  if (mood === "chomp") { const o2 = 6 + 26 * Math.abs(Math.sin(chomp * PI)); c.beginPath(); c.ellipse(fx, my, 30, o2, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#fffaf0"; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(fx + i * 11 - 5, my - o2 + 2); c.lineTo(fx + i * 11 + 5, my - o2 + 2); c.lineTo(fx + i * 11, my - o2 + 11); c.fill(); } }
  else if (mood === "happy") { c.beginPath(); c.moveTo(fx - 32, my - 6); c.quadraticCurveTo(fx, my + 34, fx + 32, my - 6); c.closePath(); c.fill(); c.stroke(); }
  else { const w2 = 22 - starve * 6; c.beginPath(); c.moveTo(fx - w2, my + 8); c.quadraticCurveTo(fx, my - 12 + starve * 4, fx + w2, my + 8); c.stroke(); if (starve > 0.2 && starve < 0.82) { c.fillStyle = "#7ac8ff"; c.beginPath(); c.ellipse(fx + 40, my - 4 + ((t * 60) % 30), 6, 9, 0, 0, 7); c.fill(); } }
  c.restore(); tex.needsUpdate = true;
  const o = starve > 0.85 ? 1 - (starve - 0.85) / 0.15 : 1;
  return (<>
    <group ref={ref} position={p}><mesh position={[0, h * 0.49, 0]}><planeGeometry args={[h * 0.667, h]} /><meshBasicMaterial map={tex} transparent opacity={o} alphaTest={0.05} side={THREE.DoubleSide} /></mesh></group>
    <GlowS p={[p[0], p[1] + h * 0.35 * sc, p[2]]} r={h * 1.1 * sc} color={flameGlowColor} o={0.55 * o * (1 - starve * 0.6)} />
  </>);
};

/* ---------- tools + water ---------- */
// drip torch: red canister held by the top handle (origin = grip), spout loops forward to a burning wick at TORCH_TIP
export const TORCH_TIP: V3 = [0.86, -0.62, 0];
export const DripTorch: React.FC<{ p: V3; rot?: V3; t: number; lit?: number; s?: number; drip?: number }> = ({ p, rot, t, lit = 1, s = 1, drip = 0 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 0.02, 0]} rt={0.03} h={0.24} rot={[PI / 2, 0, 0]} color="#2b2b33" line={2} />
    <Box p={[-0.13, -0.1, 0]} s={[0.05, 0.24, 0.05]} color="#2b2b33" line={1} /><Box p={[0.13, -0.1, 0]} s={[0.05, 0.24, 0.05]} color="#2b2b33" line={1} />
    <Cyl p={[0, -0.42, 0]} rt={0.2} h={0.56} color="#d8262e" line={3} /><Cyl p={[0, -0.13, 0]} rt={0.21} h={0.05} color="#a81a22" line={2} /><Cyl p={[0, -0.71, 0]} rt={0.21} h={0.05} color="#a81a22" line={2} />
    <Box p={[0, -0.42, 0.205]} s={[0.22, 0.18, 0.01]} color="#ffd23a" line={1} />
    <Tube pts={[[0.18, -0.25, 0], [0.46, -0.16, 0], [0.7, -0.26, 0], [0.8, -0.44, 0], [0.84, -0.58, 0]]} r={0.025} color="#9aa3b5" />
    <Ring p={[0.86, -0.62, 0]} r={0.05} tube={0.018} color="#4a4a52" rot={[0, PI / 2, 0]} />
    {lit > 0 ? <Flame p={[0.86, -0.64, 0.02]} h={0.42 * lit} t={t} seed={3} glow={0.9} /> : null}
    {drip > 0 ? Array.from({ length: 3 }, (_, i) => { const u = (t * 2.2 + i / 3) % 1; return <Flame key={i} p={[0.86 + u * 0.05, -0.7 - u * u * 1.6, 0.02]} h={0.22 * (1 - u * 0.5) * drip} t={t} seed={i + 5} />; }) : null}
  </group>
);
export const Extinguisher: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, -0.45, 0]} rt={0.17} h={0.75} color="#e5233a" line={3} /><Ball p={[0, -0.08, 0]} r={0.17} s={[1, 0.6, 1]} color="#e5233a" ink={0.03} />
    <Box p={[0, 0.06, 0]} s={[0.2, 0.08, 0.08]} color="#2b2b33" line={2} /><Box p={[0.12, 0.12, 0]} s={[0.28, 0.04, 0.06]} rot={[0, 0, 0.3]} color="#2b2b33" line={1} />
    <Box p={[0, -0.45, 0.17]} s={[0.2, 0.26, 0.01]} color="#fffaf0" line={1} />
    <Tube pts={[[0.06, 0.04, 0], [0.32, 0.0, 0], [0.5, -0.12, 0], [0.62, -0.1, 0]]} r={0.03} color="#2b2b33" />
    <Cyl p={[0.68, -0.09, 0]} rt={0.05} rb={0.035} h={0.16} rot={[0, 0, -PI / 2]} color="#2b2b33" line={1} />
  </group>
);
// outlined polyline tube (hoses, spouts, streams)
export const Tube: React.FC<{ pts: V3[]; r: number; color: string; ink?: boolean; o?: number }> = ({ pts, r, color, ink = true, o = 1 }) => (
  <>{pts.slice(0, -1).map((p0, i) => { const p1 = pts[i + 1]; const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); const L = d.length(); if (L < 1e-4) return null; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return <group key={i} position={[(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2]} quaternion={q}>
      <mesh><cylinderGeometry args={[r, r, L + r * 1.2, 8]} /><meshToonMaterial color={color} gradientMap={ramp} transparent={o < 1} opacity={o} /></mesh>
      {ink ? <mesh><cylinderGeometry args={[r * 1.45, r * 1.45, L + r * 1.2, 8]} /><meshBasicMaterial color={W8} side={THREE.BackSide} transparent={o < 1} opacity={o} /></mesh> : null}
    </group>; })}</>
);
// garden hose lying on the ground through way-points (smooth sagging curve)
export const Hose: React.FC<{ pts: V3[]; color?: string; r?: number }> = ({ pts, color = "#2fae4a", r = 0.07 }) => {
  const sm = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoints(pts.length * 6).map((v) => [v.x, v.y, v.z] as V3), [JSON.stringify(pts)]);
  return <Tube pts={sm} r={r} color={color} />;
};
// ballistic water stream from p0 with velocity v; k = how far the stream has extended (0..1, turning on); stops at floor y
export const WaterArc: React.FC<{ p0: V3; v: V3; t: number; k?: number; floor?: number; g?: number; r?: number; drops?: number; o?: number }> = ({ p0, v, t, k = 1, floor = 0.02, g = 9.8, r = 0.05, drops = 10, o = 0.95 }) => {
  if (k <= 0.01) return null;
  const tEnd = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, p0[1] - floor))) / g, n = 14, at = (s: number): V3 => [p0[0] + v[0] * s, p0[1] + v[1] * s - 0.5 * g * s * s, p0[2] + v[2] * s];
  const pts = Array.from({ length: n + 1 }, (_, i) => at((i / n) * tEnd * k));
  const end = at(tEnd * k);
  return (<>
    <Tube pts={pts} r={r} color="#8fd8ff" ink={false} o={o * 0.85} />
    {Array.from({ length: drops }, (_, i) => { const u = ((t * 1.6 + i / drops) % 1) * k; const q = at(u * tEnd); return <Ball key={i} p={[q[0] + Math.sin(i * 5) * 0.08 * u, q[1] + Math.cos(i * 3) * 0.06, q[2] + Math.cos(i * 7) * 0.08 * u]} r={r * 0.9} color="#c8f0ff" ink={0.012} />; })}
    {k > 0.98 ? <><GlowS p={[end[0], end[1] + 0.1, end[2]]} r={0.45} color="rgba(200,240,255,1)" o={0.5} />{[0, 1, 2, 3].map((i) => { const u = (t * 3 + i / 4) % 1; return <Ball key={"sp" + i} p={[end[0] + Math.cos(i * 1.7) * u * 0.5, end[1] + Math.sin(u * PI) * 0.35, end[2] + Math.sin(i * 1.7) * u * 0.5]} r={0.04} color="#e8faff" ink={0.01} />; })}</> : null}
  </>);
};
export const Sprinkler: React.FC<{ p: V3; t: number; on?: number; reach?: number; yaw?: number; sweep?: number }> = ({ p, t, on = 1, reach = 4.5, yaw = 0, sweep = 0.9 }) => {
  const a = yaw + Math.sin(t * 2.2) * sweep, sp = Math.sqrt(reach * 9.8 / Math.sin(2 * 0.9)) * 0.98;
  return (<group>
    <group position={p}><Box p={[0, 0.06, 0]} s={[0.5, 0.1, 0.3]} color="#ffd23a" line={2} /><Cyl p={[0, 0.25, 0]} rt={0.05} h={0.35} color="#9aa3b5" line={1} /><Box p={[0, 0.44, 0]} s={[0.08, 0.08, 0.3]} rot={[0, a, 0]} color="#2b3350" line={1} /></group>
    {on > 0 ? <WaterArc p0={[p[0], p[1] + 0.46, p[2]]} v={[Math.sin(a) * sp * Math.cos(0.9), sp * Math.sin(0.9), Math.cos(a) * sp * Math.cos(0.9)]} t={t} k={on} r={0.035} drops={7} /> : null}
  </group>);
};
// wall spigot (outdoor tap) on a wall facing +z; turn = handle angle (radians); manifold = number of hose outlets
export const Spigot: React.FC<{ p: V3; rotY?: number; turn?: number; outlets?: number }> = ({ p, rotY = 0, turn = 0, outlets = 3 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0, 0.03]} s={[0.3, 0.3, 0.06]} color="#b87333" line={2} /><Cyl p={[0, 0, 0.2]} rt={0.06} h={0.32} rot={[PI / 2, 0, 0]} color="#c98a3a" line={2} />
    <group position={[0, 0.16, 0.26]} rotation={[0, turn, 0]}><Ring p={[0, 0.06, 0]} r={0.13} tube={0.03} color="#e5233a" rot={[PI / 2, 0, 0]} /><Box p={[0, 0.06, 0]} s={[0.26, 0.03, 0.03]} color="#e5233a" line={1} /><Cyl p={[0, 0.0, 0]} rt={0.025} h={0.12} color="#c98a3a" line={1} /></group>
    <Cyl p={[0, -0.12, 0.34]} rt={0.05} h={0.2} color="#c98a3a" line={2} />
    <Box p={[0, -0.27, 0.34]} s={[0.12 + outlets * 0.16, 0.1, 0.12]} color="#ffd23a" line={2} />
    {Array.from({ length: outlets }, (_, i) => <Cyl key={i} p={[(i - (outlets - 1) / 2) * 0.16, -0.38, 0.34]} rt={0.04} h={0.14} color="#9aa3b5" line={1} />)}
  </group>
);
// thin sheet of running water (driveway / gutter): from a (start) toward b, `k` = how far the front has run (0..1), scrolling ripples
export const WaterSheet: React.FC<{ a: V3; b: V3; w: number; k: number; t: number; o?: number }> = ({ a, b, w, k, t, o = 0.75 }) => {
  const base = fireTex("ripple9", [128, 256], (c, W, H) => { c.fillStyle = "#6fc4f0"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 4; for (let i = 0; i < 14; i++) { const y = hsh(i) * H, x = hsh(i + 9) * W; c.beginPath(); c.moveTo(x - 30, y); c.quadraticCurveTo(x, y - 10, x + 30, y); c.stroke(); } c.strokeStyle = "rgba(30,90,160,.35)"; c.lineWidth = 3; for (let i = 0; i < 10; i++) { const y = hsh(i + 30) * H, x = hsh(i + 40) * W; c.beginPath(); c.moveTo(x - 24, y); c.quadraticCurveTo(x, y + 8, x + 24, y); c.stroke(); } }, true);
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]) * clamp(k), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const tex = useMemo(() => { const x = base.clone(); x.needsUpdate = true; return x; }, [base]);
  if (L < 0.05) return null;
  tex.repeat.set(w / 2, L / 3); tex.offset.set(0, -t * 0.9);
  return (<group position={[a[0], a[1] + 0.05, a[2]]} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0, L / 2]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[w, L]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} /></mesh>
    {Array.from({ length: 5 }, (_, i) => <Ball key={i} p={[(i / 4 - 0.5) * w * 0.9, 0.02, L + Math.sin(t * 6 + i) * 0.08]} r={0.12 + 0.05 * Math.sin(t * 5 + i * 2)} s={[1.6, 0.35, 1]} color="#d8f4ff" ink={0.015} />)}
  </group>);
};

/* ---------- yard + neighbourhood props ---------- */
// picket fence as ONE textured plane per run (cheap: hundreds of outlined boxes cost too much on CPU renders)
export const PicketFence: React.FC<{ a: [number, number]; b: [number, number]; h?: number; color?: string; gap?: number; y?: number; burnt?: number }> = ({ a, b, h = 1.45, color = "#f6f1e6", gap = 0.42, y = 0, burnt = 0 }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / gap)), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) - PI / 2, bt = burnt > 0.5;
  const pxW = Math.min(2048, Math.round(n * 24)), pxH = 72;
  return (<group position={[a[0], y, a[1]]} rotation={[0, yaw, 0]}>
    <SPlane k={`fence9|${n}|${color}|${bt}`} p={[L / 2, h * 0.56, 0]} s={[L, h * 1.12]} px={[pxW, pxH]} draw={(c, W, Hh) => {
      c.clearRect(0, 0, W, Hh); const pw = W / n; const col = bt ? "#2a2321" : color; c.lineWidth = 3; c.strokeStyle = W8; c.fillStyle = col;
      for (const yy of [0.32, 0.7]) { c.fillRect(0, Hh * yy, W, Hh * 0.08); c.strokeRect(0, Hh * yy, W, Hh * 0.08); }
      for (let i = 0; i <= n; i++) { const x = i * pw + pw * 0.15, w = pw * 0.55, top = bt ? Hh * (0.35 + 0.5 * hsh(i)) : Hh * 0.12; c.beginPath(); c.moveTo(x, Hh); c.lineTo(x, top + w * 0.5); c.lineTo(x + w / 2, top); c.lineTo(x + w, top + w * 0.5); c.lineTo(x + w, Hh); c.closePath(); c.fill(); c.stroke(); }
    }} />
  </group>);
};
// single-storey ranch house facing +z (origin = ground centre); wet = soaked roof sheen + drips; glow = windows lit
export const RanchHouse: React.FC<{ p: V3; rotY?: number; w?: number; d?: number; h?: number; wall?: string; roof?: string; trim?: string; door?: string; wet?: number; t?: number; glow?: number; garage?: boolean; seed?: number }> = ({ p, rotY = 0, w = 10, d = 7, h = 4.9, wall = "#f2e2c0", roof = "#8a3a2a", trim = "#fffaf0", door = "#2f6b8a", wet = 0, t = 0, glow = 0, garage = true, seed = 1 }) => {
  const rh = d * 0.36, ov = 0.5;
  const winDraw = (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#a8d8ff"); g.addColorStop(1, "#5a8ac8"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 10; c.beginPath(); c.moveTo(W * 0.1, H * 0.7); c.lineTo(W * 0.5, H * 0.1); c.stroke(); c.strokeStyle = trim; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12); c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); };
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.2, 0]} s={[w + 0.3, 0.4, d + 0.3]} color="#9a948a" line={3} />
    <Box p={[0, h / 2 + 0.2, 0]} s={[w, h, d]} color={wall} line={4} />
    {/* roof: gable prism along x */}
    <group position={[0, h + 0.2, 0]} rotation={[0, PI / 2, 0]}>
      <Extrude pts={[[-d / 2 - ov, -0.05], [d / 2 + ov, -0.05], [0, rh]]} depth={w + ov * 2} color={roof} line={4} />
    </group>
    {/* gable ends + trim */}
    <Box p={[0, h + 0.18, d / 2 + ov - 0.05]} s={[w + ov * 2, 0.14, 0.14]} color={trim} line={2} />
    <Box p={[w * 0.28, h + rh * 0.6 + 0.8, -d * 0.12]} s={[0.9, 2.4, 0.9]} color="#8a4a3a" line={3} /><Box p={[w * 0.28, h + rh * 0.6 + 2.05, -d * 0.12]} s={[1.05, 0.18, 1.05]} color="#5a3024" line={2} />
    {/* front: door, windows, porch, garage */}
    <Box p={[-w * 0.08, 2.25, d / 2 + 0.03]} s={[1.6, 4.1, 0.1]} color={door} line={3} /><Ball p={[-w * 0.08 + 0.55, 2.2, d / 2 + 0.12]} r={0.08} color="#e9b93a" ink={0.02} />
    <Box p={[-w * 0.08, 4.4, d / 2 + 0.05]} s={[1.9, 0.18, 0.12]} color={trim} line={2} />
    <SPlane k={"win9" + trim} p={[-w * 0.34, 2.9, d / 2 + 0.04]} s={[2.0, 1.6]} px={[200, 160]} draw={winDraw} /><SPlane k={"win9" + trim} p={[w * 0.12, 2.9, d / 2 + 0.04]} s={[1.5, 1.6]} px={[200, 160]} draw={winDraw} />
    {glow > 0 ? <><GlowS p={[-w * 0.34, 2.9, d / 2 + 0.3]} r={1.6} color="rgba(255,210,120,1)" o={glow * 0.6} /><GlowS p={[w * 0.12, 2.9, d / 2 + 0.3]} r={1.4} color="rgba(255,210,120,1)" o={glow * 0.6} /></> : null}
    {[-w * 0.34, w * 0.12].map((x) => <Box key={x} p={[x, 1.98, d / 2 + 0.16]} s={[x < 0 ? 2.2 : 1.7, 0.14, 0.3]} color="#7a4a2a" line={2} />)}
    {garage ? <><SPlane k={"garage9" + seed} p={[w * 0.36, 2.05, d / 2 + 0.04]} s={[2.6, 3.4]} px={[160, 210]} draw={(c, W, H) => { c.fillStyle = "#f4efe4"; c.fillRect(0, 0, W, H); c.strokeStyle = "#b8b0a0"; c.lineWidth = 5; for (let y = H / 5; y < H; y += H / 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = W8; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); }} /><Box p={[w * 0.36, 3.85, d / 2 + 0.06]} s={[2.9, 0.16, 0.1]} color={trim} line={2} /></> : null}
    <Box p={[-w * 0.08, 0.32, d / 2 + 0.75]} s={[3.6, 0.24, 1.4]} color="#b8b2a6" line={3} />
    {[-1, 1].map((sd) => <Box key={sd} p={[-w * 0.08 + sd * 1.6, 2.4, d / 2 + 1.25]} s={[0.16, 4.0, 0.16]} color={trim} line={2} />)}
    <Box p={[-w * 0.08, 4.45, d / 2 + 0.9]} s={[3.8, 0.14, 1.2]} color={roof} line={2} />
    <Ball p={[-w * 0.08 - 1.1, 3.6, d / 2 + 0.12]} r={0.13} color="#ffe9a8" ink={0.02} />
    <Box p={[w * 0.44, 0.9, d / 2 + 0.05]} s={[0.12, 0.12, 0.08]} color="#2b2b33" line={1} />
    {/* wet roof: glossy streaks + gutter drips */}
    {wet > 0 ? <>
      <SPlane k="wetroof9" p={[0, h + 0.2 + rh / 2 + 0.06, (d / 2 + ov) / 2 + 0.03]} rot={[-Math.atan2(d / 2 + ov, rh), 0, 0]} s={[w * 0.96, Math.hypot(rh, d / 2 + ov) * 0.85]} px={[256, 40]} o={wet * 0.6} additive draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const x = hsh(i) * W; const g = c.createLinearGradient(x, 0, x + 18, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(220,245,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(x, 0, 18, H); } }} />
      {Array.from({ length: 9 }, (_, i) => { const u = (t * 1.4 + hsh(i) ) % 1; return <Ball key={i} p={[(i / 8 - 0.5) * w * 0.95, h + 0.1 - u * u * (h + 0.1), d / 2 + ov + 0.05]} r={0.05} s={[1, 1.6, 1]} color="#bfe8ff" ink={0.01} />; })}
    </> : null}
  </group>);
};
// burned-down house: standing chimney, charred studs + beams, ash heaps, twisted roof sheet, embers + smoke wisps
export const Rubble: React.FC<{ p: V3; t: number; w?: number; d?: number; smoke?: number; embers?: number }> = ({ p, t, w = 10, d = 7, smoke = 1, embers = 1 }) => (
  <group position={p}>
    <Box p={[0, 0.2, 0]} s={[w + 0.3, 0.4, d + 0.3]} color="#6a6460" line={3} />
    {[[-w * 0.42, -d * 0.4], [w * 0.42, -d * 0.4], [-w * 0.42, d * 0.4], [w * 0.1, d * 0.42], [-w * 0.15, -d * 0.42]].map(([x, z], i) => <Box key={i} p={[x, 0.4 + (1.4 + hsh(i) * 1.2) / 2, z]} s={[0.22, 1.4 + hsh(i) * 1.2, 0.22]} rot={[0, 0, (hsh(i + 4) - 0.5) * 0.3]} color="#1e1918" line={2} />)}
    {[[0, 0.8, 0, 0.3, 0.2], [-1.5, 0.7, 1.2, -0.4, -0.25], [2, 0.65, -1, 0.9, 0.15], [-2.6, 0.6, -1.4, 1.3, -0.12], [1.2, 1.0, 1.6, -1.0, 0.35]].map(([x, y, z, ry, rz], i) => <Box key={"b" + i} p={[x, y, z]} s={[w * 0.55, 0.24, 0.24]} rot={[0, ry, rz]} color={i % 2 ? "#2a2321" : "#3a2e2a"} line={2} />)}
    {[[-1.8, 0.4, 0.4, 2.4], [1.6, 0.35, 1.0, 2.0], [0.2, 0.5, -1.2, 2.8], [-3.4, 0.3, 2, 1.6], [3.3, 0.3, -2, 1.7]].map(([x, y, z, r], i) => <Ball key={"a" + i} p={[x, y, z]} r={r} s={[1, 0.28, 0.8]} color={i % 2 ? "#5a5452" : "#6e6866"} ink={0.03} />)}
    <Box p={[w * 0.28, 2.9, -d * 0.12]} s={[1.0, 5.4, 1.0]} color="#7a4436" line={3} /><Box p={[w * 0.28, 5.65, -d * 0.12]} s={[1.15, 0.2, 1.15]} color="#3a2420" line={2} />
    <SPlane k="chimbrick9" p={[w * 0.28, 2.9, -d * 0.12 + 0.505]} s={[0.98, 5.3]} px={[60, 320]} draw={(c, W, H) => { c.fillStyle = "#7a4436"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(30,20,18,.6)"; c.lineWidth = 2; for (let y = 0; y < H; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (y / 14) % 2 ? 0 : 15; x < W; x += 30) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14); c.stroke(); } } const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(20,14,12,.7)"); g.addColorStop(0.5, "rgba(20,14,12,.1)"); g.addColorStop(1, "rgba(20,14,12,.6)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />
    <Box p={[-2.6, 0.9, 1.6]} s={[1.2, 1.3, 1.1]} rot={[0, 0.4, 0.15]} color="#d8d4cc" line={3} /><Box p={[-2.6, 0.95, 2.18]} s={[0.7, 0.7, 0.02]} rot={[0, 0.4, 0.15]} color="#2a2321" line={1} />
    <group position={[1.8, 0.9, 0.6]} rotation={[0.2, 0.6, 0.5]}><Box p={[0, 0, 0]} s={[3.2, 0.06, 2.0]} color="#8a8a92" line={2} /></group>
    {embers > 0 ? [[-1, 0.5, 0.6], [1.4, 0.5, -0.8], [0.3, 0.6, 1.4], [-2.2, 0.4, -1]].map((q, i) => <GlowS key={"e" + i} p={q as V3} r={0.6} color="rgba(255,110,30,1)" o={embers * (0.55 + 0.3 * Math.sin(t * 3 + i * 2))} />) : null}
    {smoke > 0 ? [[-1, 0.4, 0.6], [1.4, 0.4, -0.8], [0.3, 0.5, 1.4]].map((q, i) => <SmokePlume key={"s" + i} p={q as V3} t={t} n={5} h={7} r={0.9} grow={2.2} wind={[0.4, -0.1]} rise={0.12} color="#8a8480" o={0.55 * smoke} seed={i * 3} />) : null}
  </group>
);
// pickup truck, heading +x (origin = ground centre)
export const Pickup: React.FC<{ p: V3; yaw?: number; color?: string; wheelRot?: number; lights?: number }> = ({ p, yaw = 0, color = "#3a6ab8", wheelRot = 0, lights = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box p={[0, 0.95, 0]} s={[5.0, 0.8, 2.1]} color={color} line={4} />
    <Box p={[0.55, 1.85, 0]} s={[1.9, 1.05, 2.0]} color={color} line={4} />
    {[-1, 1].map((sd) => <SPlane key={sd} k="pickwin9" p={[0.6, 1.92, sd * 1.005]} rot={[0, sd > 0 ? 0 : PI, 0]} s={[1.6, 0.72]} px={[160, 72]} draw={(c, W, H) => { c.fillStyle = "#9ad0f0"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 8; c.beginPath(); c.moveTo(20, H); c.lineTo(60, 0); c.stroke(); c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />)}
    <SPlane k="pickwin9f" p={[1.505, 1.92, 0]} rot={[0, PI / 2, 0]} s={[1.8, 0.72]} px={[180, 72]} draw={(c, W, H) => { c.fillStyle = "#9ad0f0"; c.fillRect(0, 0, W, H); c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    {/* bed walls */}
    <Box p={[-1.6, 1.55, 0.98]} s={[1.8, 0.45, 0.12]} color={color} line={2} /><Box p={[-1.6, 1.55, -0.98]} s={[1.8, 0.45, 0.12]} color={color} line={2} /><Box p={[-2.45, 1.55, 0]} s={[0.12, 0.45, 2.0]} color={color} line={2} />
    <Box p={[-1.5, 1.45, 0.2]} s={[0.9, 0.5, 0.7]} color="#8a5a32" line={2} /><Box p={[-1.0, 1.45, -0.45]} s={[0.6, 0.45, 0.5]} color="#c8a46a" line={2} />
    <Box p={[2.52, 1.0, 0]} s={[0.06, 0.4, 1.6]} color="#c9c9d2" line={2} />
    {[0.7, -0.7].map((z) => <Box key={z} p={[2.52, 1.12, z]} s={[0.05, 0.2, 0.36]} color="#fff6c0" line={1} />)}
    {lights > 0 ? [0.7, -0.7].map((z) => <GlowS key={"l" + z} p={[2.7, 1.12, z]} r={0.9} color="rgba(255,240,180,1)" o={lights * 0.7} />) : null}
    {[-2.52].map((x) => [0.7, -0.7].map((z) => <Box key={x + "," + z} p={[x, 1.12, z]} s={[0.05, 0.22, 0.3]} color="#ff3b3b" line={1} />))}
    {[-1.6, 1.6].map((x) => [-1.0, 1.0].map((z) => <group key={x + "," + z} position={[x, 0.5, z]} rotation={[PI / 2, 0, 0]}><group rotation={[0, -wheelRot, 0]}><Cyl p={[0, 0, 0]} rt={0.5} h={0.34} color="#1b1b2a" /><Box p={[0, 0.18, 0]} s={[0.6, 0.02, 0.12]} color="#c9c9d2" line={1} /></group></group>))}
  </group>
);
export const Mailbox: React.FC<{ p: V3; rotY?: number; color?: string; flag?: number }> = ({ p, rotY = 0, color = "#2f6bff", flag = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 0.6, 0]} s={[0.12, 1.2, 0.12]} color="#6b3f22" line={2} /><Box p={[0, 1.32, 0]} s={[0.4, 0.36, 0.7]} color={color} line={3} /><Cyl p={[0, 1.5, 0]} rt={0.2} h={0.7} rot={[PI / 2, 0, 0]} color={color} line={2} />
    <group position={[0.22, 1.3, 0.1]} rotation={[0, 0, -flag * PI / 2]}><Box p={[0, 0.2, 0]} s={[0.03, 0.4, 0.04]} color="#e5233a" line={1} /><Box p={[0, 0.38, 0.1]} s={[0.03, 0.14, 0.2]} color="#e5233a" line={1} /></group></group>
);
export const JerryCan: React.FC<{ p: V3; rotY?: number; color?: string }> = ({ p, rotY = 0, color = "#d8262e" }) => (
  <group position={p} rotation={[0, rotY, 0]}><Box p={[0, 0.45, 0]} s={[0.55, 0.9, 0.3]} color={color} line={3} /><Box p={[0, 0.98, -0.04]} s={[0.36, 0.1, 0.1]} color={color} line={2} /><Cyl p={[0.2, 0.98, 0.05]} rt={0.05} h={0.14} color="#ffd23a" line={1} /></group>
);
export const BurntTree: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 0 }) => (
  <group position={p} scale={s}><Cyl p={[0, 1.6, 0]} rt={0.12} rb={0.22} h={3.2} color="#1e1918" line={2} />
    {[0, 1, 2].map((i) => { const a = i * 2.1 + seed, L = 1.0 + hsh(i + seed) * 0.6; return <group key={i} position={[0, 1.8 + i * 0.45, 0]} rotation={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}><Cyl p={[0, L / 2, 0]} rt={0.04} rb={0.08} h={L} color="#2a2321" line={1} /></group>; })}</group>
);
// grass tufts: crossed blade cards scattered in an area (dry / lawn), static textures
export const Tufts: React.FC<{ c: V3; area: [number, number]; n?: number; kind?: "dry" | "lawn" | "burnt"; h?: number; seed?: number; avoid?: (x: number, z: number) => boolean }> = ({ c, area, n = 24, kind = "dry", h = 0.7, seed = 0, avoid }) => {
  const col = kind === "dry" ? ["#e0b85a", "#c08a38"] : kind === "lawn" ? ["#5ac850", "#2f8c3a"] : ["#3a302c", "#1e1918"];
  const draw = (cc: CanvasRenderingContext2D, W: number, H: number) => { cc.clearRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const x = W * (0.15 + 0.7 * hsh(i * 3.1 + 1)), tip = (hsh(i + 7) - 0.5) * W * 0.5; cc.fillStyle = i % 2 ? col[0] : col[1]; cc.strokeStyle = W8; cc.lineWidth = 3; cc.beginPath(); cc.moveTo(x - 6, H); cc.quadraticCurveTo(x - 2, H * 0.4, x + tip, H * (0.04 + 0.3 * hsh(i))); cc.quadraticCurveTo(x + 4, H * 0.5, x + 7, H); cc.closePath(); cc.fill(); cc.stroke(); } };
  const items: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) { const x = c[0] + (hsh(i * 1.7 + seed) - 0.5) * area[0], z = c[2] + (hsh(i * 2.9 + seed + 4) - 0.5) * area[1]; if (avoid && avoid(x, z)) continue; const hh = h * (0.7 + 0.6 * hsh(i + seed * 3)), ry = hsh(i * 5 + seed) * PI;
    items.push(<group key={i} position={[x, c[1], z]} rotation={[0, ry, 0]}>{[0, PI / 2].map((r) => <SPlane key={r} k={"tuft9" + kind} p={[0, hh / 2, 0]} rot={[0, r, 0]} s={[hh * 1.1, hh]} px={[96, 88]} draw={draw} />)}</group>); }
  return <>{items}</>;
};
// first-person arm: dark stick from a shoulder point (usually just below/behind the lens) to a mitten hand
export const MittenArm: React.FC<{ from: V3; to: V3; r?: number; sleeve?: string; sleeveK?: number }> = ({ from, to, r = 0.06, sleeve, sleeveK = 0.55 }) => {
  const mid: V3 = [lerp(from[0], to[0], sleeveK), lerp(from[1], to[1], sleeveK), lerp(from[2], to[2], sleeveK)];
  return (<>
    {sleeve ? <Tube pts={[from, mid]} r={r * 2.6} color={sleeve} /> : null}
    <Tube pts={[sleeve ? mid : from, to]} r={r} color="#2a211d" />
    <Ball p={to} r={r * 2.1} s={[1.1, 1, 0.9]} color="#2a211d" ink={0.012} />
  </>);
};
