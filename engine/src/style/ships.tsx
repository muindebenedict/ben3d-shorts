// v9.2 ships + ocean kit (first used in videos/BulbousBow.tsx). Logged in rules/ACTION-LIBRARY.md (v9.2).
// Everything is toon-inked in the v9 warm ink, heads +x, waterline at local y = 0.
//   Warship     grey naval destroyer: lofted hull (sharp raked stem, flared bow, transom), painted red below the waterline with a black boot-top,
//               hull number both sides, forward gun turret, VLS deck, layered superstructure + bridge windows + bridge wings, raked funnel,
//               lattice mast + rotating radar + pennant, hangar, helipad, anchors; optional bulbous bow (`bulb` 0..1, bare-metal `bulbColor`,
//               glowing weld seam `weld`, `bolts`). `s` scales the whole ship (1 = hero, ~0.15 = towing-tank model). Helpers SHIP, shipStem().
//   bowWaves()  height field of the ship's waves in SHIP-LOCAL coords: bow-wave crest at the stem (`kb`), the bulb's opposite trough (`kt`:
//               kt = kb cancels the crest -> flat water), Kelvin wake arms (19.5°) that fade with the crest. Add a swell and feed it to <Sea>.
//   Sea         live toon water surface (vertex-displaced grid, banded toon shading, foam on crests, scrolling ripple texture, see-through
//               so underwater hulls/bulbs read) + optional deep floor. WaterCut = the cut-away FRONT FACE of a block of water (split-level
//               "above / below the waterline" shots, tank glass), with an inked surface line. LiveLine = inked polyline updated every frame.
//   Telegraph   brass engine-order telegraph (FULL / HALF / SLOW / STOP dial, lever angle). TowTank = glass towing tank on legs with a carriage
//               rail (put a <Sea> + <WaterCut> inside). Blueprint = ship side-profile drawing (bulb highlighted), Brick, SmokePuffs, Spray, LifeRing.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ToonMesh, RBox, Box, Cyl, Ball, hullMaterial, worldInk, inkW, TOON_RAMP } from "./toon";
import { SPlane, GlowS, staticTex, Ring } from "./extra2";
import { loftGeo, Sec } from "./vehicles";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

type V3 = [number, number, number];
const PI = Math.PI;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const gC = new Map<string, THREE.BufferGeometry>();
const cached = (k: string, make: () => THREE.BufferGeometry) => { let g = gC.get(k); if (!g) { g = make(); gC.set(k, g); } return g; };

/* =============================== hull =============================== */
// stations: x, keel (bottom), deck (top), beam (full width)
const HULL: [number, number, number, number][] = [
  [-32, -1.5, 5.2, 7.0], [-27, -3.5, 5.1, 8.2], [-14, -4.4, 5.1, 8.6], [2, -4.5, 5.3, 8.6], [14, -4.4, 5.8, 7.8],
  [22, -4.0, 6.4, 6.0], [27, -3.4, 6.9, 4.0], [30.5, -2.4, 7.3, 2.0], [32.5, -0.6, 7.6, 0.75], [33.7, 2.2, 7.8, 0.22],
];
export const SHIP = { L: 66, stern: -32, stem: 32.85 /* waterline stem x */, deck: 5.2, beam: 8.6, keel: -4.5, bulb: { x: 32.4, y: -2.6, r: [4.1, 1.7, 1.5] as V3 }, bridge: [10.5, 9.3, 0] as V3 };
export const shipStem = (p: V3 = [0, 0, 0], s = 1): V3 => [p[0] + SHIP.stem * s, p[1], p[2]];
const N_HULL = 3.4;
const hullSecs = (): Sec[] => HULL.map(([x, b, t, w]) => ({ x, y: (b + t) / 2, h: t - b, w, n: N_HULL }));
// half-beam of the hull surface at station x and height y (to stick decals/anchors on the flank)
export const hullHW = (x: number, y: number) => {
  let i = 0; while (i < HULL.length - 2 && x > HULL[i + 1][0]) i++; const a = HULL[i], b = HULL[i + 1], k = clamp((x - a[0]) / (b[0] - a[0]));
  const bot = lerp(a[1], b[1], k), top = lerp(a[2], b[2], k), w = lerp(a[3], b[3], k), r = Math.abs((y - (bot + top) / 2) / ((top - bot) / 2));
  return r >= 1 ? 0 : (w / 2) * Math.pow(1 - Math.pow(r, N_HULL), 1 / N_HULL);
};
const hullGeo = () => cached("warhull", () => {
  const g = loftGeo(hullSecs(), 56).clone(); const pos = g.getAttribute("position"); const uv: number[] = [];
  for (let i = 0; i < pos.count; i++) uv.push(0.5, (pos.getY(i) + 5) / 13); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return g;
});
// vertical paint scheme along uv.v = (y + 5) / 13: red antifouling below the waterline, black boot-top, haze grey above, dark deck edge
const hullTex = (grey: string, red: string) => staticTex(`warhullTex2${grey}${red}`, [8, 1040], (c, W, H) => {
  const yv = (y: number) => H - ((y + 5) / 13) * H; c.fillStyle = grey; c.fillRect(0, 0, W, H);
  c.fillStyle = red; c.fillRect(0, yv(-0.05), W, H); c.fillStyle = "#1c1b20"; c.fillRect(0, yv(0.45), W, yv(-0.05) - yv(0.45)); c.fillStyle = "#f4f3ee"; c.fillRect(0, yv(0.62), W, yv(0.45) - yv(0.62));
  c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, 0, W, yv(7.4));
});
const NumTex = (num: string) => staticTex("hullnum2" + num, [256, 160], (c, W, H) => { c.clearRect(0, 0, W, H); c.font = "900 150px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 10; c.strokeStyle = "#1c1b20"; c.strokeText(num, W / 2, H / 2 + 6); c.fillStyle = "#f4f3ee"; c.fillText(num, W / 2, H / 2 + 6); });
const TexDecal: React.FC<{ tex: THREE.Texture; p: V3; s: [number, number]; rot?: V3 }> = ({ tex, p, s, rot }) => (
  <mesh position={p} rotation={rot} userData={{ noInk: true }}><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>
);

export type WarshipProps = { p?: V3; yaw?: number; s?: number; pitch?: number; roll?: number; grey?: string; red?: string; num?: string; bulb?: number; bulbColor?: string; weld?: number; bolts?: boolean; radar?: number; pennant?: string; t?: number; deckColor?: string; simple?: boolean; sup?: string /* superstructure */; glow?: number /* self-glow that keeps the paint colour under warm / cold moods */ };
export const Warship: React.FC<WarshipProps> = ({ p = [0, 0, 0], yaw = 0, s = 1, pitch = 0, roll = 0, grey = "#4a78bd", red = "#c83a2c", num = "27", bulb = 0, bulbColor, weld = 0, bolts = false, radar = 0, pennant, t = 0, deckColor = "#43505f", simple, sup: supC = "#e9eef4", glow = 0.3 }) => {
  const { size } = useThree(); const res: [number, number] = [size.width, size.height];
  const g = hullGeo(), hm = hullMaterial(worldInk(), inkW(3) * 0.5, res), dk = "#34404f", sup = supC, B = SHIP.bulb;
  const zN = (x: number, y: number) => hullHW(x, y) + 0.03;
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}><group rotation={[roll, 0, pitch]}>
    <mesh geometry={g} userData={{ inked: true }}><meshToonMaterial map={hullTex(grey, red)} gradientMap={TOON_RAMP} emissiveMap={hullTex(grey, red)} emissive="#ffffff" emissiveIntensity={glow} /></mesh>
    <mesh geometry={g} material={hm} userData={{ inked: true }} />
    {/* deck plate + edge */}
    <Box p={[-4, 5.05, 0]} s={[52, 0.12, 7.6]} color={deckColor} line={2} />
    <Box p={[25.5, 6.35, 0]} s={[9, 0.12, 2.6]} color={deckColor} line={2} rot={[0, 0, 0.12]} />
    {/* hull numbers + anchors */}
    {([1, -1] as const).map((sd) => <group key={sd}>
      <TexDecal tex={NumTex(num)} p={[24.5, 4.0, sd * zN(24.5, 4.0)]} s={[3.6, 2.25]} rot={[0, sd > 0 ? 0.2 : PI - 0.2, 0]} />
      <RBox p={[29.2, 5.6, sd * (zN(29.2, 5.6) + 0.05)]} s={[0.9, 0.7, 0.2]} r={0.12} color="#3a3d45" />
    </group>)}
    {simple ? null : <>
      {/* forward gun + VLS */}
      <Cyl p={[21.5, 6.6, 0]} rt={1.15} rb={1.3} h={0.5} color={dk} />
      <RBox p={[21.5, 7.3, 0]} s={[2.6, 1.1, 2.1]} r={0.4} color={sup} />
      <Cyl p={[24.4, 7.35, 0]} rt={0.13} rb={0.2} h={4.4} color={dk} rot={[0, 0, -PI / 2 + 0.06]} />
      <Box p={[16.5, 5.45, 0]} s={[3.6, 0.5, 3.8]} color="#7e8794" line={2} />
      {Array.from({ length: 8 }, (_, i) => <Box key={i} p={[15.3 + (i % 4) * 0.8, 5.72, i < 4 ? -0.85 : 0.85]} s={[0.62, 0.05, 1.5]} color="#5a626d" line={1.5} />)}
      {/* superstructure */}
      <RBox p={[6.5, 6.8, 0]} s={[11, 3.4, 7.2]} r={0.25} color={grey} crease={25} emissive={grey} ei={glow} />
      <RBox p={[10.0, 9.4, 0]} s={[5.6, 2.6, 6.2]} r={0.25} color={sup} crease={25} emissive={sup} ei={glow * 0.6} />
      <Box p={[12.82, 9.75, 0]} s={[0.08, 0.95, 5.4]} color="#1d2a3a" line={2} />
      {[-2, -1, 0, 1, 2].map((k) => <Box key={k} p={[12.86, 9.75, k * 1.08]} s={[0.06, 0.95, 0.09]} color={sup} line={0} />)}
      <Box p={[10.6, 8.7, 0]} s={[2.0, 0.22, 9.6]} color={sup} line={2} />
      <Box p={[10.0, 10.8, 0]} s={[5.8, 0.25, 6.4]} color={dk} line={2} />
      {/* mast + radar + pennant */}
      <Cyl p={[8.6, 13.6, 0]} rt={0.18} rb={0.35} h={5.6} color={sup} />
      <Box p={[8.6, 14.6, 0]} s={[0.25, 0.25, 4.2]} color={sup} line={2} />
      <group position={[8.6, 16.6, 0]} rotation={[0, radar, 0]}><Box p={[0, 0, 0]} s={[0.35, 0.7, 2.6]} color="#e8ebef" line={2} /></group>
      <Cyl p={[8.6, 17.6, 0]} rt={0.06} h={1.4} color={dk} line={1.5} />
      {pennant ? <group position={[8.6, 18.2, 0]} rotation={[0, 0, 0]}>{Array.from({ length: 5 }, (_, i) => <Box key={i} p={[-0.35 - i * 0.55, -0.1 * i, Math.sin(t * 9 - i) * 0.12 * i]} s={[0.56, 0.62 - i * 0.1, 0.03]} color={pennant} line={1.5} />)}</group> : null}
      {/* funnel (raked) */}
      <group position={[-1.5, 8.4, 0]} rotation={[0, 0, 0.12]}><RBox p={[0, 0, 0]} s={[3.6, 4.8, 2.8]} r={0.5} color={sup} emissive={sup} ei={glow * 0.6} /><RBox p={[0, 1.45, 0]} s={[3.68, 0.55, 2.88]} r={0.2} color="#ffc23a" emissive="#ffc23a" ei={glow} /><RBox p={[0, 2.5, 0]} s={[3.7, 0.45, 2.9]} r={0.15} color="#22262e" /></group>
      {/* hangar + helipad */}
      <RBox p={[-14, 6.9, 0]} s={[9.5, 3.6, 6.8]} r={0.2} color={grey} crease={25} emissive={grey} ei={glow} />
      <Box p={[-9.2, 6.6, 0]} s={[0.06, 2.6, 4.6]} color="#7e8794" line={2} />
      <SPlane k="helipad" p={[-24.5, 5.13, 0]} s={[8.5, 6.4]} rot={[-PI / 2, 0, 0]} draw={(c, W, H) => { c.fillStyle = "#5d6570"; c.fillRect(0, 0, W, H); c.strokeStyle = "#f4f3ee"; c.lineWidth = 8; c.beginPath(); c.arc(W / 2, H / 2, H * 0.36, 0, 7); c.stroke(); c.fillStyle = "#f4f3ee"; c.font = "900 110px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("H", W / 2, H / 2 + 6); c.strokeStyle = "#ffd23a"; c.lineWidth = 5; c.strokeRect(10, 10, W - 20, H - 20); }} />
      {/* deck rail (stanchions along both edges, fore deck) */}
      {([1, -1] as const).map((sd) => Array.from({ length: 9 }, (_, i) => { const x = 14 + i * 2.1, y = x > 20 ? 5.25 + (x - 20) * 0.12 : 5.25; return <Cyl key={sd * 100 + i} p={[x, y + 0.55, sd * (hullHW(x, y - 0.1) - 0.15)]} rt={0.04} h={1.1} color={sup} line={1.2} />; }))}
    </>}
    {/* bulbous bow (bare metal when freshly welded) */}
    {bulb > 0 ? <group position={[B.x + (1 - bulb) * -2.5, B.y, 0]}>
      <ToonMesh geo={cached("bulbSph", () => new THREE.SphereGeometry(1, 40, 24))} color={bulbColor ?? red} s={[B.r[0] * bulb, B.r[1], B.r[2]]} line={3} crease={0} />
      {weld > 0 ? <><Ring p={[-2.5, 0.05, 0]} r={1.28} tube={0.08} color="#ffb040" rot={[0, PI / 2, 0]} /><GlowS p={[-2.5, 0.4, 1.3]} r={1.6 * weld} color="rgba(255,170,80,1)" o={0.55 * weld} /></> : <Ring p={[-2.5, 0.05, 0]} r={1.27} tube={0.06} color="#7a828c" rot={[0, PI / 2, 0]} />}
      {bolts ? Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2; return <Cyl key={i} p={[-2.45, Math.sin(a) * 1.3, Math.cos(a) * 1.18]} rt={0.11} h={0.16} color="#c9ced8" rot={[0, 0, PI / 2]} line={1.5} />; }) : null}
    </group> : null}
  </group></group>);
};

/* =============================== waves =============================== */
export type BowWaveOpts = { s?: number; kb?: number; kt?: number; amp?: number; wake?: number; t?: number; trough?: number /* x offset of the bulb trough from the crest (0 = aligned / cancelling) */ };
// height of the ship's own waves at ship-local (x, z); x measured from the WATERLINE STEM (x > 0 = ahead of the bow)
export const bowWaves = (x: number, z: number, o: BowWaveOpts = {}) => {
  const s = o.s ?? 1, kb = o.kb ?? 1, kt = o.kt ?? 0, A = (o.amp ?? 3.2) * s, wake = o.wake ?? 1, tt = o.t ?? 0, off = (o.trough ?? 0) * s;
  const lat = Math.exp(-Math.pow(z / (4.6 * s), 2));
  const crest = A * kb * Math.exp(-Math.pow((x - 0.9 * s) / (2.5 * s), 2)) * lat;
  const trough = -A * kt * Math.exp(-Math.pow((x - 0.9 * s - off) / (2.5 * s), 2)) * lat;
  let arm = 0; if (x < 1.5 * s) { const u = Math.max(0, 1.5 * s - x), zc = 2.0 * s + 0.36 * u, d = (Math.abs(z) - zc) / (1.25 * s);
    arm = A * 0.55 * wake * Math.max(0, kb - kt * 0.85) * Math.exp(-d * d) * Math.exp(-u / (34 * s)) * (0.72 + 0.28 * Math.cos(u / (2.3 * s) - tt * 1.5)) * clamp(u / (2.5 * s)); }
  return crest + trough + arm;
};
export const swell = (x: number, z: number, t: number, a = 0.18) => a * (Math.sin(x * 0.21 + t * 1.3) + 0.6 * Math.sin(z * 0.27 - t * 1.05 + x * 0.07) + 0.35 * Math.sin((x + z) * 0.5 + t * 2.1));

const rippleTex = () => { const t = staticTex("seaRipple", [256, 256], (c, W, H) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.lineCap = "round";
  for (let i = 0; i < 46; i++) { const x = ((i * 7919) % 251) / 251 * W, y = ((i * 104729) % 241) / 241 * H, L = 16 + (i % 5) * 9; c.strokeStyle = i % 3 ? "rgba(255,255,255,1)" : "rgba(10,40,70,.22)"; c.lineWidth = i % 3 ? 4 : 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 5, x + L, y); c.stroke(); }
  for (let i = 0; i < 30; i++) { const x = ((i * 3571) % 251) / 251 * W, y = ((i * 6007) % 241) / 241 * H; c.fillStyle = "rgba(10,40,70,.10)"; c.fillRect(x, y, 22, 3); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const hexV = (h: string) => new THREE.Color(h);
// big flat far-sea ring with a rectangular hole where the live grid is (so troughs never show the far plane)
const farGeo = (x: [number, number], z: [number, number], cut = false) => cached(`farsea${x}${z}${cut}`, () => { const S = 700, zf = cut ? z[1] : S, sh = new THREE.Shape([new THREE.Vector2(-S, -zf), new THREE.Vector2(S, -zf), new THREE.Vector2(S, S), new THREE.Vector2(-S, S)]);
  if (cut) { const g = new THREE.ShapeGeometry([new THREE.Shape([new THREE.Vector2(-S, -zf), new THREE.Vector2(x[0], -zf), new THREE.Vector2(x[0], -z[0]), new THREE.Vector2(x[1], -z[0]), new THREE.Vector2(x[1], -zf), new THREE.Vector2(S, -zf), new THREE.Vector2(S, S), new THREE.Vector2(-S, S)])]); g.rotateX(-PI / 2); return g; }
  sh.holes.push(new THREE.Path([new THREE.Vector2(x[0], -z[0]), new THREE.Vector2(x[0], -z[1]), new THREE.Vector2(x[1], -z[1]), new THREE.Vector2(x[1], -z[0])])); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); return g; });
// live water surface over [x0,x1] x [z0,z1] at level y; fn = height offset (world x, z)
export const Sea: React.FC<{ x: [number, number]; z: [number, number]; y?: number; nx?: number; nz?: number; fn: (x: number, z: number) => number; t?: number; flow?: number; color?: string; foam?: string; foamAt?: number; o?: number; tile?: number; floor?: number | false; floorColor?: string; far?: boolean; cut?: boolean /* grid ends at a WaterCut face: no far sea in front of it */ }> = ({ x, z, y = 0, nx = 140, nz = 70, fn, t = 0, flow = 0, color = "#2a8fb8", foam = "#f4fbff", foamAt = 0.9, o = 0.88, tile = 7, floor = -14, floorColor = "#0d3550", far = true, cut = false }) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(x[1] - x[0], z[1] - z[0], nx, nz); g.rotateX(-PI / 2); g.translate((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2);
    const n = g.getAttribute("position").count; g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); return g; }, [x[0], x[1], z[0], z[1], nx, nz]);
  const tex = useMemo(() => { const tx = rippleTex().clone(); tx.needsUpdate = true; tx.repeat.set((x[1] - x[0]) / tile, (z[1] - z[0]) / tile); return tx; }, [x[0], x[1], z[0], z[1], tile]);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, col = geo.getAttribute("color") as THREE.BufferAttribute, cb = hexV(color), cf = hexV(foam), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), pz = pos.getZ(i), h = fn(px, pz); pos.setY(i, y + h); tmp.copy(cb).lerp(cf, clamp((h - foamAt) / (foamAt * 1.2 + 0.3)) * 0.92); if (h < -0.4) tmp.multiplyScalar(1 - clamp((-h - 0.4) * 0.12, 0, 0.3)); col.setXYZ(i, tmp.r, tmp.g, tmp.b); }
  pos.needsUpdate = true; col.needsUpdate = true; geo.computeVertexNormals();
  tex.offset.set((-t * flow) / tile, 0);
  const farCol = "#" + cb.clone().lerp(hexV(floorColor), floor === false ? 0 : (1 - o) * 0.9).getHexString();
  return (<group>
    <mesh geometry={geo} userData={{ noInk: true }} renderOrder={2}><meshToonMaterial vertexColors map={tex} gradientMap={TOON_RAMP} transparent={o < 1} opacity={o} /></mesh>
    {far ? <mesh geometry={farGeo(x, z, cut)} position={[0, y - 0.02, 0]} userData={{ noInk: true }}><meshToonMaterial color={farCol} gradientMap={TOON_RAMP} /></mesh> : null}
    {floor !== false ? <mesh position={[(x[0] + x[1]) / 2, y + floor, (z[0] + z[1]) / 2]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[x[1] - x[0] + 40, z[1] - z[0] + 40]} /><meshBasicMaterial color={floorColor} /></mesh> : null}
  </group>);
};

// inked polyline rebuilt every frame (wave profiles, surface line on a cut face)
export const LiveLine: React.FC<{ pts: V3[]; color?: string; line?: number; o?: number }> = ({ pts, color, line = 3, o = 1 }) => {
  const { size } = useThree(); const col = color ?? worldInk();
  const obj = useMemo(() => { const g = new LineSegmentsGeometry(); g.setPositions([0, 0, 0, 0, 0, 0]); return new LineSegments2(g, new LineMaterial({ color: new THREE.Color(col).getHex(), linewidth: inkW(line), transparent: o < 1, opacity: o })); }, [col, line]);
  const arr: number[] = []; for (let i = 0; i < pts.length - 1; i++) arr.push(...pts[i], ...pts[i + 1]);
  (obj.geometry as LineSegmentsGeometry).setPositions(arr); (obj.material as LineMaterial).resolution.set(size.width, size.height); (obj.material as LineMaterial).opacity = o; obj.computeLineDistances();
  return <primitive object={obj} />;
};
const cutTex = (top: string, deep: string) => staticTex(`watercut${top}${deep}`, [8, 512], (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, deep); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(255,255,255,${0.05 + (i % 3) * 0.02})`; c.fillRect(0, 20 + i * 61, W, 3); } });
// cut-away front face of a block of water at plane z, from the live surface (y + fn) down to yb
export const WaterCut: React.FC<{ z: number; x: [number, number]; y?: number; yb: number; fn: (x: number, z: number) => number; n?: number; top?: string; deep?: string; o?: number; line?: number }> = ({ z, x, y = 0, yb, fn, n = 160, top = "#3fb4d8", deep = "#0b2f55", o = 0.46, line = 3.4 }) => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 2 * 3), 3)); const uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) uv.push(i / n, 1, i / n, 0); for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }, [n]);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, pts: V3[] = [];
  for (let i = 0; i <= n; i++) { const px = lerp(x[0], x[1], i / n), h = y + fn(px, z); pos.setXYZ(i * 2, px, h, z); pos.setXYZ(i * 2 + 1, px, yb, z); pts.push([px, h, z + 0.02]); }
  pos.needsUpdate = true; geo.computeBoundingSphere();
  return (<group>
    <mesh geometry={geo} userData={{ noInk: true }} renderOrder={3}><meshBasicMaterial map={cutTex(top, deep)} transparent opacity={o} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <LiveLine pts={pts} line={line} />
  </group>);
};
// small chunky droplets / foam blobs thrown up at the bow (ballistic, recycled)
export const Spray: React.FC<{ p: V3; t: number; k?: number; n?: number; spread?: [number, number]; up?: number; color?: string; seed?: number; s?: number }> = ({ p, t, k = 1, n = 18, spread = [2.2, 3], up = 4.2, color = "#f4fbff", seed = 1, s = 1 }) => {
  if (k <= 0.01) return null;
  return (<group position={p}>{Array.from({ length: n }, (_, i) => { const h = (a: number) => { const v = Math.sin((i + 1) * a * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };
    const per = 0.9 + h(1) * 0.5, q = ((t + h(2) * per) % per), vx = (h(3) - 0.35) * spread[0], vz = (h(4) - 0.5) * spread[1], vy = up * (0.6 + h(5) * 0.6), yy = vy * q - 9.8 * q * q * 0.5;
    if (yy < -0.2) return null; return <Ball key={i} p={[vx * q * s, yy * s, vz * q * s]} r={(0.12 + h(6) * 0.16) * s * k} color={color} ink={0.035 * s} />; })}</group>);
};
// funnel smoke: inked puffs drifting back (+wind dx per second) and growing
export const SmokePuffs: React.FC<{ p: V3; t: number; n?: number; wind?: number; rise?: number; color?: string; s?: number; k?: number }> = ({ p, t, n = 7, wind = -6, rise = 1.6, color = "#6c717c", s = 1, k = 1 }) => (
  <group position={p}>{Array.from({ length: n }, (_, i) => { const per = 2.4, q = (t + (i / n) * per) % per, u = q / per; return <Ball key={i} p={[wind * q * s, (rise * q + Math.sin(i * 2.3 + q) * 0.2) * s, Math.sin(i * 1.7) * 0.4 * s]} r={(0.45 + u * 1.2) * s * k} color={color} ink={0.06 * s} />; })}</group>
);
export const LifeRing: React.FC<{ p: V3; rot?: V3; r?: number }> = ({ p, rot, r = 0.55 }) => (
  <group position={p} rotation={rot}><Ring p={[0, 0, 0]} r={r} tube={r * 0.28} color="#f4f3ee" />{[0, 1, 2, 3].map((i) => <Ring key={i} p={[0, 0, 0.005]} r={r} tube={r * 0.29} color="#e5483f" rot={[0, 0, i * PI / 2 + PI / 4 - 0.25]} arc={0.5} />)}</group>
);
export const Brick: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}><RBox p={[0, 0, 0]} s={[0.9, 0.3, 0.44]} r={0.05} color="#b4532f" crease={25} />{[-0.22, 0.22].map((x) => <Box key={x} p={[x, 0.151, 0]} s={[0.2, 0.01, 0.16]} color="#8a3a22" line={0} />)}</group>
);

/* =============================== bridge + lab props =============================== */
const dialTex = () => staticTex("telegraphDial", [512, 512], (c, W, H) => {
  c.fillStyle = "#f4ecd6"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = "#5a3a12"; c.stroke();
  const L = ["FULL", "HALF", "SLOW", "STOP", "SLOW", "HALF", "FULL"], col = ["#d8342c", "#e58a2a", "#e5c02a", "#2a2a2a", "#3a7bd5", "#3a7bd5", "#3a7bd5"];
  for (let i = 0; i < 7; i++) { const a = PI + (i + 0.5) * (PI / 7); c.save(); c.translate(W / 2, H / 2); c.rotate(a + PI / 2); c.fillStyle = col[i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, W * 0.46, -PI / 2 - PI / 14, -PI / 2 + PI / 14); c.closePath(); c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1;
    c.fillStyle = "#fff"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText(L[i], 0, -W * 0.33); c.restore(); }
  c.fillStyle = "#2a1a08"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.fillText("AHEAD", W * 0.3, H * 0.62); c.fillText("ASTERN", W * 0.7, H * 0.62); c.font = "900 26px Inter, Arial"; c.fillText("ENGINE ORDER", W / 2, H * 0.78);
  c.fillStyle = "#c8962e"; c.beginPath(); c.arc(W / 2, H / 2, 26, 0, 7); c.fill(); c.stroke(); });
// lever: -1 = FULL AHEAD (left), 0 = STOP, 1 = FULL ASTERN
export const Telegraph: React.FC<{ p: V3; rot?: V3; lever?: number; s?: number }> = ({ p, rot, lever = 0, s = 1 }) => {
  const a = lever * (PI / 2) * (6 / 7);
  return (<group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 0.05, 0]} rt={0.5} rb={0.6} h={0.1} color="#9a6a2a" />
    <Cyl p={[0, 0.8, 0]} rt={0.17} rb={0.28} h={1.5} color="#d9a441" />
    <Cyl p={[0, 2.0, 0]} rt={0.72} h={0.5} color="#d9a441" rot={[PI / 2, 0, 0]} />
    <mesh position={[0, 2.0, 0.26]} userData={{ noInk: true }}><circleGeometry args={[0.64, 48]} /><meshBasicMaterial map={dialTex()} /></mesh>
    <Ring p={[0, 2.0, 0.26]} r={0.66} tube={0.05} color="#f0c25a" />
    <group position={[0, 2.0, 0.34]} rotation={[0, 0, -a]}><Box p={[0, 0.36, 0]} s={[0.07, 0.72, 0.04]} color="#2a1a08" line={1.5} /></group>
    <group position={[0, 2.0, 0.5]} rotation={[0, 0, -a]}><Box p={[0, 0.62, 0]} s={[0.12, 1.25, 0.1]} color="#c8962e" line={2} /><Ball p={[0, 1.3, 0]} r={0.15} color="#2a1a08" ink={0.03} /></group>
  </group>);
};
// ship side-profile blueprint (bulb highlighted); static canvas
export const blueprintDraw = (title = "DDG-27  BOW MODIFICATION") => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#1f4f9a"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 1.5; for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  const X = (x: number) => W * 0.08 + ((x + 33) / 72) * W * 0.84, Y = (y: number) => H * 0.56 - y * H * 0.045;
  c.strokeStyle = "#eaf2ff"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); c.moveTo(X(-32), Y(5.2)); for (const [x, , tp] of HULL) c.lineTo(X(x), Y(tp)); for (const [x, b] of [...HULL].reverse()) c.lineTo(X(x), Y(b)); c.closePath(); c.stroke();
  c.setLineDash([14, 10]); c.lineWidth = 3; c.beginPath(); c.moveTo(X(-34), Y(0)); c.lineTo(X(38), Y(0)); c.stroke(); c.setLineDash([]); c.fillStyle = "#eaf2ff"; c.font = "800 22px Inter, Arial"; c.fillText("WATERLINE", X(-31), Y(0) - 10);
  for (const [x, y, w, h] of [[1, 5.2, 11, 3.4], [7.2, 8.1, 5.6, 2.6], [-18.7, 5.2, 9.5, 3.6], [-3.3, 6, 3.6, 4.8]]) c.strokeRect(X(x), Y(y + h), X(x + w) - X(x), Y(y) - Y(y + h));
  c.strokeStyle = "#ffe36a"; c.lineWidth = 6; c.beginPath(); c.ellipse(X(32.4), Y(-2.6), (X(36.5) - X(28.3)) / 2, (Y(-4.3) - Y(-0.9)) / 2, 0, 0, 7); c.stroke();
  c.fillStyle = "#ffe36a"; c.font = "900 30px Inter, Arial"; c.fillText("NEW BULB", X(26), Y(-5.6));
  c.fillStyle = "#eaf2ff"; c.font = "900 34px Inter, Arial"; c.fillText(title, W * 0.06, H * 0.12); c.font = "700 22px Inter, Arial"; c.fillText("SHEET 4 / 7   SCALE 1:200   REV C", W * 0.06, H * 0.12 + 34);
  c.strokeStyle = "#eaf2ff"; c.lineWidth = 4; c.strokeRect(12, 12, W - 24, H - 24); c.strokeRect(W * 0.62, H * 0.8, W * 0.36 - 12, H * 0.2 - 12);
};
// glass towing tank on legs, interior x in [-L/2, L/2], z in [-D/2, D/2], water level y = level (local), bottom y = 0
export const TowTank: React.FC<{ p: V3; L?: number; D?: number; Hh?: number; level?: number; frame?: string; rail?: boolean }> = ({ p, L = 26, D = 3.2, Hh = 3.0, level = 2.3, frame = "#3a5a8a", rail = true }) => (
  <group position={p}>
    <Box p={[0, -0.12, 0]} s={[L + 0.4, 0.24, D + 0.4]} color={frame} line={3} />
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} p={[sx * (L / 2 + 0.05), Hh / 2, sz * (D / 2 + 0.05)]} s={[0.18, Hh, 0.18]} color={frame} line={2.5} />))}
    {Array.from({ length: 6 }, (_, i) => <Box key={i} p={[-L / 2 + (i + 0.5) * (L / 6), -1.0, 0]} s={[0.3, 1.8, D * 0.8]} color="#2b3350" line={2} />)}
    {[-1, 1].map((sz) => <Box key={sz} p={[0, Hh + 0.05, sz * (D / 2 + 0.05)]} s={[L + 0.3, 0.14, 0.2]} color={frame} line={2.5} />)}
    <mesh position={[0, Hh / 2, -D / 2]} userData={{ noInk: true }}><planeGeometry args={[L, Hh]} /><meshBasicMaterial color="#9fd4ec" transparent opacity={0.28} depthWrite={false} /></mesh>
    {[-1, 1].map((sx) => <mesh key={sx} position={[sx * L / 2, Hh / 2, 0]} rotation={[0, PI / 2, 0]} userData={{ noInk: true }}><planeGeometry args={[D, Hh]} /><meshBasicMaterial color="#9fd4ec" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
    <mesh position={[0, 0.02, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[L, D]} /><meshBasicMaterial color="#2a6a8a" /></mesh>
    {Array.from({ length: Math.floor(L / 2) }, (_, i) => <Box key={i} p={[-L / 2 + 1 + i * 2, 0.04, 0]} s={[0.04, 0.02, D]} color="#d8f0ff" line={0} />)}
    {rail ? [-1, 1].map((sz) => <Box key={sz} p={[0, Hh + 1.6, sz * (D / 2 - 0.2)]} s={[L + 2, 0.18, 0.18]} color="#c9ced8" line={2.5} />) : null}
    {rail ? [-1, 1].map((sx) => <Box key={sx} p={[sx * (L / 2 + 0.6), Hh + 0.8, 0]} s={[0.22, 1.7, D]} color="#c9ced8" line={2.5} />) : null}
  </group>
);
export const Carriage: React.FC<{ p: V3; D?: number; drop?: number; color?: string }> = ({ p, D = 3.2, drop = 1.6, color = "#ffc23a" }) => (
  <group position={p}>
    <RBox p={[0, 0, 0]} s={[1.8, 0.6, D + 0.4]} r={0.12} color={color} crease={25} />
    <Box p={[0, -drop / 2 - 0.3, 0]} s={[0.12, drop, 0.12]} color="#3a3d45" line={2} />
    {[-1, 1].map((sz) => <Cyl key={sz} p={[0, 0.0, sz * (D / 2 - 0.2)]} rt={0.18} h={0.3} color="#2b2d36" rot={[PI / 2, 0, 0]} line={1.5} />)}
  </group>
);
