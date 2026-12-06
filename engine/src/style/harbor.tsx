// v10.1 harbour + fishing-boat + tsunami kit (first used in videos/TsunamiBoat.tsx). Logged in rules/ACTION-LIBRARY.md (v10.1).
// Everything is toon-inked in the v9 warm ink. Boats head +x, waterline at local y = 0, +z = starboard, real scale for PERSON_H 3.75.
//   FishingBoat   10 m inshore fishing boat: lofted hull (red antifouling, black boot-top, white topsides, coloured gunwale rail + rub rail),
//                 transom, working deck + raised foredeck, wheelhouse (front / side / rear windows, rear door, roof with radar, VHF whip,
//                 searchlight, horn, exhaust stack), A-frame + net drum, fish-hold hatch, tyre fenders, buoys, life ring, nav lights, name boards.
//                 Interior: console with wheel (`wheel` angle), throttle lever (`throttle` 0..1), VHF radio (`radioOn` lit LCD) + handset on a coil
//                 cord (`handset` = boat-local point when held, else on its hook), RPM gauge (`rpm` 0..1), depth sounder (`depth` metres),
//                 compass and a coffee mug whose coffee stays level in the world (`level` = [pitch, roll] of the boat). `simple` = distant LOD.
//                 BOATP = boat-local anchor points (helm feet, wheel rim grips, throttle knob, handset hook, mug, windows).
//   boatToWorld / rideSea / BoatPose   world placement of a boat on a live sea height field (heave, pitch, roll sampled at 4 hull points).
//   Wake          foam V + prop wash behind a moving boat (flat foam patches riding the sea surface, scrolling back).
//   TsunamiWall   long breaking wave: deforming ribbon mesh (long raised back, steep concave face, curling lip; height H, curl c, front z),
//                 foam-capped crest colours + spray along the lip. Travels toward local +z.
//   SirenTower + SoundRings (alarm horns, rotating red beacon, expanding sound arcs), TsunamiSign, Lighthouse, Quay, Pier, Breakwater, Bollard,
//   FishCrate, NetPile, Buoy, Gull, HarborOffice, HandRadio (walkie), RopeCoil, Debris.
//   OceanSection  explainer cut-away: deep ocean plain -> continental shelf -> beach (seabed strata on the cut face, sea surface from a height fn).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ToonMesh, RBox, Box, Cyl, Ball, worldInk, inkW, TOON_RAMP, hullMaterial } from "./toon";
import { SPlane, GlowS, staticTex, Ring } from "./extra2";
import { loftGeo, Sec, Rod, Gauge } from "./vehicles";
import { Spray, LiveLine } from "./ships";

type V3 = [number, number, number];
const PI = Math.PI;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sstep = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const gC = new Map<string, THREE.BufferGeometry>();
const cached = (k: string, make: () => THREE.BufferGeometry) => { let g = gC.get(k); if (!g) { g = make(); gC.set(k, g); } return g; };
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* =============================== fishing boat =============================== */
// stations: x, keel (bottom), sheer (gunwale top), full beam, squareness
const BHULL: [number, number, number, number, number][] = [
  [-9.4, -0.5, 2.15, 5.8, 4.4], [-7.6, -1.1, 2.15, 6.3, 3.9], [-4, -1.48, 2.2, 6.6, 3.5], [0, -1.6, 2.3, 6.6, 3.3], [3.4, -1.55, 2.5, 6.2, 3.1],
  [6.0, -1.28, 2.85, 5.1, 2.9], [7.9, -0.8, 3.15, 3.4, 2.7], [9.1, 0.0, 3.4, 1.7, 2.5], [9.85, 1.25, 3.55, 0.32, 2.3],
];
export const BOAT = { L: 19.3, stern: -9.4, stem: 9.85, beam: 6.6, deck: 1.2, fdeck: 1.95, keel: -1.6,
  wh: { x0: 0.5, x1: 5.6, hw: 2.25, floor: 1.2, roof: 5.75 } };
const hullSecs = (): Sec[] => BHULL.map(([x, k, s, w, n]) => ({ x, y: s, h: 2 * (s - k), w, n }));
const stationAt = (x: number) => { let i = 0; while (i < BHULL.length - 2 && x > BHULL[i + 1][0]) i++; const a = BHULL[i], b = BHULL[i + 1], k = clamp((x - a[0]) / (b[0] - a[0])); return { keel: lerp(a[1], b[1], k), sheer: lerp(a[2], b[2], k), w: lerp(a[3], b[3], k), n: lerp(a[4], b[4], k) }; };
// half-beam of the hull surface at station x and height y (deck edges, fenders, decals)
export const boatHW = (x: number, y: number) => { const s = stationAt(x), r = (s.sheer - y) / (s.sheer - s.keel); return r <= 0 ? s.w / 2 : r >= 1 ? 0 : (s.w / 2) * Math.pow(1 - Math.pow(r, s.n), 1 / s.n); };
export const boatSheer = (x: number) => stationAt(x).sheer;
const boatHullGeo = (inner: boolean) => cached("fboatHull" + inner, () => {
  const g = (inner ? loftGeo(hullSecs(), 44, [0, -PI], -0.13) : loftGeo(hullSecs(), 44, [-PI, 0])).clone(); const pos = g.getAttribute("position"); const uv: number[] = [];
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), s = stationAt(x); uv.push(clamp((y + 2) / 6), clamp((y - s.keel) / (s.sheer - s.keel))); }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
});
// paint: u = absolute height (-2..4), v = fraction keel->sheer. Red antifouling + black boot-top by u, coloured band under the gunwale by v
const boatHullTex = (top: string, bottom: string, band: string) => staticTex(`fboatTex${top}${bottom}${band}`, [256, 256], (c, W, H) => {
  const ux = (y: number) => ((y + 2) / 6) * W; c.fillStyle = top; c.fillRect(0, 0, W, H);
  c.fillStyle = bottom; c.fillRect(0, 0, ux(0.0), H); c.fillStyle = "#1c1b20"; c.fillRect(ux(0.0), 0, ux(0.28) - ux(0.0), H);
  const vy = (v: number) => (1 - v) * H; // canvas y is flipped (uv v=1 at the top row)
  c.fillStyle = band; c.fillRect(ux(0.28), vy(0.93), W, vy(0.8) - vy(0.93));
  c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(ux(0.28), vy(0.8), W, 3);
});
const innerTex = (col: string) => staticTex("fboatInner" + col, [8, 8], (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); });
// deck plate following the inside of the hull at height y between x0..x1
const deckGeo = (x0: number, x1: number, y: number, inset = 0.16) => cached(`fdeck${x0},${x1},${y}`, () => {
  const n = 18, pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); pts.push(new THREE.Vector2(x, Math.max(0.05, boatHW(x, y) - inset))); }
  for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n); pts.push(new THREE.Vector2(x, -Math.max(0.05, boatHW(x, y) - inset))); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.16, bevelEnabled: false }); g.rotateX(PI / 2); g.translate(0, y, 0); return g;
});
// transom plate (aft end of the open loft)
const transomGeo = () => cached("ftransom", () => {
  const s = BHULL[0], pts: THREE.Vector2[] = []; const n = 24;
  for (let i = 0; i <= n; i++) { const a = -PI + (i / n) * PI, e = 2 / s[4], sp = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), e); pts.push(new THREE.Vector2((s[3] / 2) * sp(Math.cos(a)), s[2] + (s[2] - s[1]) * sp(Math.sin(a)))); }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateY(-PI / 2); g.translate(s[0] + 0.01, 0, 0); return g;
});
// gunwale rail tube along the sheer line of one side
const railGeo = (side: 1 | -1, dy = 0, out = 0.02, r = 0.12) => cached(`frail${side},${dy},${out},${r}`, () => {
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 30; i++) { const x = lerp(BOAT.stern + 0.02, BOAT.stem - 0.08, i / 30), y = boatSheer(x) + dy; pts.push(new THREE.Vector3(x, y, side * (boatHW(x, y - 0.02) + out))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 8, false);
});
const nameTex = (name: string, col: string) => staticTex("fboatName" + name + col, [512, 128], (c, W, H) => { c.clearRect(0, 0, W, H); c.font = "900 92px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(name, W / 2, H / 2 + 4); });
const Decal: React.FC<{ tex: THREE.Texture; p: V3; s: [number, number]; rot?: V3 }> = ({ tex, p, s, rot }) => (
  <mesh position={p} rotation={rot} userData={{ noInk: true }}><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>
);
// LCD / screen plane (static texture keyed by its content)
const Screen: React.FC<{ k: string; p: V3; s: [number, number]; rot?: V3; px?: [number, number]; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void }> = ({ k, p, s, rot, px = [256, 160], draw }) => {
  const tex = staticTex(k, px, draw);
  return <mesh position={p} rotation={rot} userData={{ noInk: true }}><planeGeometry args={s} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
};

// boat-local anchor points (feet / grips / props)
export const BOATP = {
  helm: [3.25, BOAT.wh.floor, 0.95] as V3,                       // skipper's feet at the wheel (Person p, boat-local)
  wheel: [4.42, 3.12, 0.95] as V3,                               // wheel centre (axis along x, faces the skipper)
  wheelGrip: (hand: 1 | -1, ang = 0): V3 => { const a = (hand > 0 ? -0.35 : PI + 0.35) + ang; return [4.36, 3.12 + Math.sin(a) * 0.44, 0.95 + Math.cos(a) * 0.44]; },
  throttlePivot: [4.75, 3.0, 1.72] as V3,
  throttleKnob: (k: number): V3 => { const a = lerp(-0.62, 0.72, k); return [4.75 + Math.sin(a) * 0.62, 3.0 + Math.cos(a) * 0.62, 1.72]; },
  radio: [5.0, 3.69, -0.85] as V3,                               // VHF radio body centre (on the dash shelf, port side)
  hook: [4.62, 3.72, -0.42] as V3,                               // handset hook (handset hangs here when not held)
  mug: [4.74, 2.77, -0.08] as V3,                                 // mug base on the dash top
  sounder: [5.12, 3.22, 0.0] as V3,
  winFront: { x: 5.6, y0: 3.45, y1: 5.05 }, winSide: { y0: 3.3, y1: 4.9 },
  door: { z0: -1.75, z1: -0.35 },
};
export type FishingBoatProps = {
  p?: V3; yaw?: number; pitch?: number; roll?: number; s?: number; t?: number;
  hull?: string; bottom?: string; band?: string; house?: string; roof?: string; trim?: string; deck?: string; name?: string;
  throttle?: number; wheel?: number; rpm?: number; depth?: number; radioOn?: number; handset?: V3 | null; mug?: boolean; level?: [number, number];
  simple?: boolean; interior?: boolean; lights?: number; flag?: string;
};
export const FishingBoat: React.FC<FishingBoatProps> = ({ p = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, s = 1, t = 0, hull = "#f4f1e8", bottom = "#c4392e", band = "#1f4f9a", house = "#f6f3ea", roof = "#e8e2d2", trim = "#1f4f9a", deck = "#b98b58", name = "BLUE HERON",
  throttle = 0, wheel = 0, rpm = 0.15, depth = 12, radioOn = 0, handset = null, mug = true, level = [0, 0], simple = false, interior = true, lights = 0, flag }) => {
  const { size } = useThree(); const res: [number, number] = [size.width, size.height];
  const W = BOAT.wh, F = W.floor, R = W.roof, hm = hullMaterial(worldInk(), inkW(3) * 0.5, res), hmi = hullMaterial(worldInk(), inkW(2) * 0.5, res);
  const zN = (x: number, y: number) => boatHW(x, y) + 0.04;
  const knob = BOATP.throttleKnob(throttle), hs = handset ?? [BOATP.hook[0] - 0.02, BOATP.hook[1] - 0.32, BOATP.hook[2]] as V3;
  const glassC = "#a9cfe8";
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}><group rotation={[roll, 0, pitch]}>
    {/* hull: outside (painted), inside (bulwark lining), transom, gunwale rails, rub rail */}
    <mesh geometry={boatHullGeo(false)} userData={{ inked: true }}><meshToonMaterial map={boatHullTex(hull, bottom, band)} gradientMap={TOON_RAMP} /></mesh>
    <mesh geometry={boatHullGeo(false)} material={hm} userData={{ inked: true }} />
    <mesh geometry={boatHullGeo(true)} userData={{ inked: true }}><meshToonMaterial map={innerTex("#e9e3d4")} gradientMap={TOON_RAMP} /></mesh>
    <ToonMesh geo={transomGeo()} color={hull} line={2.5} crease={0} />
    {([1, -1] as const).map((sd) => <group key={sd}>
      <ToonMesh geo={railGeo(sd)} color={trim} line={2} crease={0} />
      <ToonMesh geo={railGeo(sd, -0.9, 0.06, 0.07)} color="#2b2d36" line={1.5} crease={0} />
      <Decal tex={nameTex(name, "#1c1b20")} p={[5.6, 2.0, sd * (zN(5.6, 2.0) + 0.02)]} s={[2.8, 0.7]} rot={[0, sd > 0 ? 0.2 : PI - 0.2, 0]} />
      {/* tyre fenders on ropes */}
      {simple ? null : [-6.5, -2.5].map((x) => <group key={x}><Rod a={[x, boatSheer(x) - 0.05, sd * zN(x, boatSheer(x))]} b={[x, 0.95, sd * (zN(x, 0.8) + 0.25)]} r={0.025} color="#d8c9a6" line={1} />
        <ToonMesh geo={cached("ftyre", () => new THREE.TorusGeometry(0.42, 0.17, 10, 22))} color="#25232b" p={[x, 0.6, sd * (zN(x, 0.6) + 0.2)]} line={2} crease={0} /></group>)}
      {/* nav light on the wheelhouse side: red port, green starboard */}
      <RBox p={[5.15, 5.3, sd * (W.hw + 0.1)]} s={[0.3, 0.2, 0.14]} r={0.05} color={sd > 0 ? "#2fae5a" : "#d8342c"} emissive={sd > 0 ? "#2fae5a" : "#d8342c"} ei={0.3 + lights} />
    </group>)}
    <Decal tex={nameTex(name, "#1c1b20")} p={[BOAT.stern - 0.02, 1.45, 0]} s={[3.2, 0.8]} rot={[0, -PI / 2, 0]} />
    {/* decks */}
    <ToonMesh geo={deckGeo(BOAT.stern + 0.15, W.x1 + 0.05, BOAT.deck)} color={deck} line={1.5} crease={30} />
    <ToonMesh geo={deckGeo(W.x1, 9.3, BOAT.fdeck)} color={deck} line={1.5} crease={30} />
    {simple ? null : Array.from({ length: 10 }, (_, i) => <Box key={i} p={[BOAT.stern + 0.9 + i * 0.95, BOAT.deck + 0.005, 0]} s={[0.03, 0.01, 5.4 - Math.abs(i - 5) * 0.05]} color="#8a6238" line={0} />)}
    {/* ---------- wheelhouse shell ---------- */}
    {/* front wall: lower panel, mullions, header */}
    <Box p={[W.x1, (F + BOATP.winFront.y0) / 2, 0]} s={[0.16, BOATP.winFront.y0 - F, W.hw * 2]} color={house} line={2.5} />
    <Box p={[W.x1, (BOATP.winFront.y1 + R) / 2, 0]} s={[0.16, R - BOATP.winFront.y1, W.hw * 2]} color={house} line={2.5} />
    {[-W.hw + 0.09, -0.2, W.hw - 0.09].map((z) => <Box key={z} p={[W.x1, (BOATP.winFront.y0 + BOATP.winFront.y1) / 2, z]} s={[0.18, BOATP.winFront.y1 - BOATP.winFront.y0, 0.18]} color={house} line={2} />)}
    {/* side walls with two windows each */}
    {([1, -1] as const).map((sd) => <group key={sd}>
      <Box p={[(W.x0 + W.x1) / 2, (F + BOATP.winSide.y0) / 2, sd * W.hw]} s={[W.x1 - W.x0, BOATP.winSide.y0 - F, 0.14]} color={house} line={2.5} />
      <Box p={[(W.x0 + W.x1) / 2, (BOATP.winSide.y1 + R) / 2, sd * W.hw]} s={[W.x1 - W.x0, R - BOATP.winSide.y1, 0.14]} color={house} line={2.5} />
      {[W.x0 + 0.1, 2.15, W.x1 - 0.1].map((x) => <Box key={x} p={[x, (BOATP.winSide.y0 + BOATP.winSide.y1) / 2, sd * W.hw]} s={[x === 2.15 ? 0.3 : 0.2, BOATP.winSide.y1 - BOATP.winSide.y0, 0.16]} color={house} line={2} />)}
      <Box p={[(W.x0 + W.x1) / 2, BOATP.winSide.y0 - 0.06, sd * (W.hw + 0.1)]} s={[W.x1 - W.x0 + 0.1, 0.1, 0.12]} color={trim} line={1.5} />
    </group>)}
    {/* rear wall with a door opening + window */}
    <Box p={[W.x0, (F + 5.0) / 2, (BOATP.door.z1 + W.hw) / 2]} s={[0.14, 5.0 - F, W.hw - BOATP.door.z1]} color={house} line={2.5} />
    <Box p={[W.x0, (F + 5.0) / 2, (-W.hw + BOATP.door.z0) / 2]} s={[0.14, 5.0 - F, BOATP.door.z0 + W.hw]} color={house} line={2.5} />
    <Box p={[W.x0, (5.0 + R) / 2, 0]} s={[0.14, R - 5.0, W.hw * 2]} color={house} line={2.5} />
    {/* rear window (cut look: dark glass panel on the rear wall, starboard half) */}
    <Box p={[W.x0 - 0.075, 4.05, 1.15]} s={[0.02, 1.2, 1.5]} color="#5f86a3" line={1.5} />
    <SPlane k="fbRearGlint" p={[W.x0 - 0.09, 4.05, 1.15]} s={[1.5, 1.2]} rot={[0, -PI / 2, 0]} px={[96, 80]} draw={(c, Ww, Hh) => { c.clearRect(0, 0, Ww, Hh); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 6; c.beginPath(); c.moveTo(Ww * 0.2, Hh * 0.9); c.lineTo(Ww * 0.55, Hh * 0.1); c.stroke(); }} />
    {/* roof with overhang + visor */}
    <RBox p={[(W.x0 + W.x1) / 2 + 0.1, R + 0.1, 0]} s={[W.x1 - W.x0 + 0.7, 0.24, W.hw * 2 + 0.5]} r={0.08} color={roof} />
    <Box p={[W.x1 + 0.35, R - 0.08, 0]} s={[0.5, 0.06, W.hw * 2 + 0.4]} color={trim} line={1.5} rot={[0, 0, -0.25]} />
    {/* glass: front + sides (very light tint so the skipper reads through it) */}
    {[-1.2, 1.0].map((z) => <mesh key={z} position={[W.x1 + 0.01, (BOATP.winFront.y0 + BOATP.winFront.y1) / 2, z]} rotation={[0, PI / 2, 0]} userData={{ noInk: true }}><planeGeometry args={[1.95, BOATP.winFront.y1 - BOATP.winFront.y0]} /><meshBasicMaterial color={glassC} transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
    {[-1, 1].map((sd) => [1.35, 3.85].map((x) => <mesh key={sd + "" + x} position={[x, (BOATP.winSide.y0 + BOATP.winSide.y1) / 2, sd * W.hw]} userData={{ noInk: true }}><planeGeometry args={[x < 3 ? 1.45 : 3.2, BOATP.winSide.y1 - BOATP.winSide.y0]} /><meshBasicMaterial color={glassC} transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} /></mesh>))}
    {/* roof gear: radar, VHF whip, searchlight, horn, exhaust stack */}
    <Cyl p={[2.6, R + 0.55, 0]} rt={0.18} h={0.8} color="#d8dde6" line={2} />
    <RBox p={[2.6, R + 1.05, 0]} s={[0.5, 0.26, 2.2]} r={0.1} color="#f4f4f2" rot={[0, t * 2.4, 0]} />
    <Rod a={[1.2, R + 0.2, -1.6]} b={[1.2, R + 3.4, -1.6]} r={0.03} color="#f4f4f2" line={1.2} />
    <Rod a={[1.6, R + 0.2, 1.7]} b={[1.6, R + 2.6, 1.7]} r={0.025} color="#2b2d36" line={1} />
    <group position={[4.8, R + 0.45, 0.9]}><Cyl p={[0, 0, 0]} rt={0.08} h={0.4} color="#2b2d36" line={1.2} /><Cyl p={[0.12, 0.3, 0]} rt={0.2} rb={0.16} h={0.36} color="#d8dde6" rot={[0, 0, -PI / 2]} line={1.5} /></group>
    <group position={[1.0, R + 0.6, 1.7]}><Cyl p={[0, 0, 0]} rt={0.16} rb={0.2} h={1.2} color="#2b2d36" line={2} /><Cyl p={[0, 0.68, 0]} rt={0.2} h={0.16} color="#1c1b20" line={1.5} /></group>
    {flag ? <group position={[BOAT.stern + 0.6, 2.1, 1.9]}><Rod a={[0, 0, 0]} b={[0, 2.6, 0]} r={0.035} color="#e8e2d2" line={1.2} />{Array.from({ length: 4 }, (_, i) => <Box key={i} p={[-0.3 - i * 0.36, 2.35 - i * 0.02, Math.sin(t * 8 - i) * 0.06 * i]} s={[0.37, 0.6, 0.02]} color={flag} line={1.2} />)}</group> : null}
    {simple ? null : <>
      {/* life ring + door frame on the rear wall */}
      <Ring p={[W.x0 - 0.12, 3.95, 1.3]} r={0.5} tube={0.14} color="#f4f3ee" rot={[0, PI / 2, 0]} />
      {[0, 1, 2, 3].map((i) => <Ring key={i} p={[W.x0 - 0.13, 3.95, 1.3]} r={0.5} tube={0.145} color="#e5483f" rot={[0, PI / 2, i * PI / 2 + PI / 4 - 0.25]} arc={0.5} />)}
      {/* A-frame gantry + block + net drum on the aft deck */}
      {([1, -1] as const).map((sd) => <Rod key={sd} a={[BOAT.stern + 0.7, BOAT.deck + 0.9, sd * 2.5]} b={[BOAT.stern + 0.2, 6.6, sd * 0.25]} r={0.1} color="#ffc23a" line={2} />)}
      <Box p={[BOAT.stern + 0.2, 6.65, 0]} s={[0.24, 0.24, 1.1]} color="#ffc23a" line={2} />
      <Cyl p={[BOAT.stern + 0.2, 6.15, 0]} rt={0.22} h={0.2} color="#2b2d36" rot={[PI / 2, 0, 0]} line={1.5} />
      <group position={[-5.6, BOAT.deck + 1.05, 0]}>
        <Cyl p={[0, 0, 0]} rt={0.75} h={2.6} color="#3f8a4a" rot={[PI / 2, 0, 0]} line={2.5} />
        {[-1, 1].map((sd) => <Cyl key={sd} p={[0, 0, sd * 1.35]} rt={1.0} h={0.12} color="#ffc23a" rot={[PI / 2, 0, 0]} line={2} />)}
        {[-1, 1].map((sd) => <Box key={sd} p={[0, -0.55, sd * 1.4]} s={[0.4, 1.1, 0.14]} color="#2b2d36" line={1.5} />)}
        {Array.from({ length: 6 }, (_, i) => <Box key={i} p={[Math.cos(i) * 0.76, Math.sin(i) * 0.76, -1.0 + i * 0.4]} s={[0.12, 0.12, 0.3]} color="#2f6a3a" line={1} />)}
      </group>
      {/* fish-hold hatch, crates, coiled rope, orange buoys */}
      <RBox p={[-2.7, BOAT.deck + 0.18, 0]} s={[1.9, 0.36, 1.9]} r={0.06} color="#cfd5de" crease={25} />
      <Box p={[-2.7, BOAT.deck + 0.37, 0]} s={[0.9, 0.04, 0.1]} color="#2b2d36" line={1} />
      <FishCrate p={[-7.6, BOAT.deck, -1.8]} color="#2f6bff" />
      <FishCrate p={[-7.6, BOAT.deck + 0.62, -1.75]} color="#e5483f" rotY={0.15} />
      <FishCrate p={[-0.9, BOAT.deck, 2.1]} color="#ffc23a" rotY={-0.2} />
      <RopeCoil p={[-7.4, BOAT.deck + 0.02, 1.7]} />
      {[-1, 1].map((sd) => <group key={sd}><Ball p={[-4.6, boatSheer(-4.6) - 0.35, sd * (zN(-4.6, 1.8) + 0.3)]} r={0.32} color="#ff7a1a" ink={0.04} /><Ball p={[-3.8, boatSheer(-3.8) - 0.45, sd * (zN(-3.8, 1.7) + 0.32)]} r={0.28} color="#ff7a1a" ink={0.04} /></group>)}
      {/* foredeck: anchor + windlass, bow cleats */}
      <Cyl p={[7.6, BOAT.fdeck + 0.3, 0]} rt={0.3} h={0.6} color="#5b636e" rot={[PI / 2, 0, 0]} line={1.5} />
      <Box p={[8.9, BOAT.fdeck + 0.45, 0]} s={[0.8, 0.16, 0.3]} color="#2b2d36" line={1.5} />
      {interior ? <BoatInterior t={t} throttle={throttle} knob={knob} wheel={wheel} rpm={rpm} depth={depth} radioOn={radioOn} hs={hs} held={!!handset} mug={mug} level={level} /> : null}
    </>}
  </group></group>);
};
// coffee mug whose coffee stays world-level inside a pitched / rolled boat (level = [pitch, roll])
export const LevelMug: React.FC<{ p: V3; level?: [number, number]; s?: number; color?: string; fill?: number; wob?: number; t?: number }> = ({ p, level = [0, 0], s = 1, color = "#f4f3ee", fill = 0.82, wob = 0, t = 0 }) => {
  const H = 0.5 * s, r = 0.2 * s, y = H * fill;
  return (<group position={p}>
    <Cyl p={[0, H / 2, 0]} rt={r} rb={r * 0.92} h={H} color={color} line={2} />
    <Ring p={[0, H * 0.55, r * 0.95]} r={0.13 * s} tube={0.04 * s} color={color} rot={[0, PI / 2, PI / 2]} arc={PI} />
    <group position={[0, y, 0]} rotation={[-level[1] + Math.sin(t * 9) * wob * 0.1, 0, -level[0] + Math.cos(t * 7) * wob * 0.1]}>
      <mesh rotation={[-PI / 2, 0, 0]} userData={{ noInk: true }}><circleGeometry args={[r * 0.9, 28]} /><meshToonMaterial color="#5a3216" gradientMap={TOON_RAMP} /></mesh>
      <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.003, 0]} userData={{ noInk: true }}><ringGeometry args={[r * 0.55, r * 0.62, 28]} /><meshBasicMaterial color="#8a5a32" transparent opacity={0.6} /></mesh>
    </group>
    <Cyl p={[0, H - 0.02 * s, 0]} rt={r * 1.02} h={0.04 * s} color={color} line={1.5} />
  </group>);
};
const BoatInterior: React.FC<{ t: number; throttle: number; knob: V3; wheel: number; rpm: number; depth: number; radioOn: number; hs: V3; held: boolean; mug: boolean; level: [number, number] }> = ({ t, throttle, knob, wheel, rpm, depth, radioOn, hs, held, mug, level }) => {
  const W = BOAT.wh, F = W.floor, x1 = W.x1, piv = BOATP.throttlePivot, wc = BOATP.wheel;
  // coil cord from the radio to the handset: a sagging helix between the two points
  const cord = useMemo(() => { const a = new THREE.Vector3(BOATP.radio[0] - 0.15, BOATP.radio[1] - 0.12, BOATP.radio[2] + 0.18), b = new THREE.Vector3(hs[0], hs[1] - 0.18, hs[2]); const pts: THREE.Vector3[] = []; const n = 90, d = b.clone().sub(a), L = d.length();
    const u = d.clone().normalize(), side = new THREE.Vector3(0, 1, 0).cross(u).normalize(), up = u.clone().cross(side).normalize();
    for (let i = 0; i <= n; i++) { const k = i / n, sag = Math.sin(k * PI) * Math.min(0.9, 0.25 + L * 0.18), a2 = k * L * 26; pts.push(a.clone().addScaledVector(d, k).add(new THREE.Vector3(0, -sag, 0)).addScaledVector(side, Math.cos(a2) * 0.045).addScaledVector(up, Math.sin(a2) * 0.045)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 180, 0.016, 5, false); }, [hs[0].toFixed(3), hs[1].toFixed(3), hs[2].toFixed(3)]);
  const la = lerp(-0.62, 0.72, throttle), lit = radioOn > 0.5;
  return (<group>
    {/* floor planks + wall lining */}
    <Box p={[(W.x0 + x1) / 2, F + 0.04, 0]} s={[x1 - W.x0 - 0.2, 0.08, W.hw * 2 - 0.2]} color="#8a5a32" line={1.5} />
    {Array.from({ length: 6 }, (_, i) => <Box key={i} p={[(W.x0 + x1) / 2, F + 0.085, -W.hw + 0.5 + i * 0.7]} s={[x1 - W.x0 - 0.3, 0.01, 0.02]} color="#5a3a1a" line={0} />)}
    {/* console: cabinet, flat dash top, slanted instrument panel, overhead shelf */}
    <RBox p={[4.96, (F + 2.72) / 2, 0]} s={[1.0, 2.72 - F, W.hw * 2 - 0.3]} r={0.06} color="#6b4a2e" crease={25} />
    <Box p={[4.86, 2.74, 0]} s={[0.84, 0.06, W.hw * 2 - 0.26]} color="#3a3440" line={2} />
    
    <Box p={[5.15, 3.5, -0.85]} s={[0.7, 0.06, 1.6]} color="#6b4a2e" line={1.5} />
    {/* wheel (spokes + rim + hub), axis along x */}
    <Cyl p={[(wc[0] + 5.2) / 2, wc[1], wc[2]]} rt={0.07} h={5.2 - wc[0]} color="#2b2d36" rot={[0, 0, PI / 2]} line={1.5} />
    <group position={wc} rotation={[wheel, 0, 0]}>
      <Ring p={[0, 0, 0]} r={0.44} tube={0.06} color="#8a5a32" rot={[0, PI / 2, 0]} />
      {Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3; return <group key={i}><Rod a={[0, 0, 0]} b={[0, Math.sin(a) * 0.6, Math.cos(a) * 0.6]} r={0.03} color="#8a5a32" line={1.2} /><Ball p={[0, Math.sin(a) * 0.64, Math.cos(a) * 0.64]} r={0.055} color="#8a5a32" ink={0.02} /></group>; })}
      <Cyl p={[0, 0, 0]} rt={0.11} h={0.12} color="#d9a441" rot={[0, 0, PI / 2]} line={1.5} />
    </group>
    {/* throttle quadrant + lever (pivot axis z; 0 idle = leaning back toward the skipper, 1 full = leaning forward) */}
    <RBox p={[piv[0], (2.74 + piv[1]) / 2, piv[2]]} s={[0.5, piv[1] - 2.74 + 0.06, 0.3]} r={0.06} color="#2b2d36" />
    <group position={piv} rotation={[0, 0, -la]}><Box p={[0, 0.31, 0]} s={[0.07, 0.62, 0.07]} color="#c9ced8" line={1.5} /></group>
    <Ball p={knob} r={0.11} color="#e5233a" ink={0.025} />
    <SPlane k="throttleScale" p={[piv[0], piv[1] + 0.1, piv[2] + 0.14]} s={[0.9, 0.5]} px={[180, 100]} draw={(c, Ww, Hh) => { c.clearRect(0, 0, Ww, Hh); c.strokeStyle = "#1e1714"; c.lineWidth = 6; c.beginPath(); c.arc(Ww / 2, Hh, Hh * 0.8, PI * 1.15, PI * 1.85); c.stroke(); c.strokeStyle = "#e5233a"; c.lineWidth = 10; c.beginPath(); c.arc(Ww / 2, Hh, Hh * 0.8, PI * 1.7, PI * 1.85); c.stroke(); c.fillStyle = "#1e1714"; c.font = "900 20px Inter, Arial"; c.fillText("IDLE", 4, Hh * 0.55); c.fillText("FULL", Ww - 52, Hh * 0.55); }} />
    {/* slanted instrument panel (local +y = panel face toward the skipper, +x = up the slope): RPM (needle = rpm), oil, temp, depth sounder */}
    <group position={[5.27, 3.0, 0]} rotation={[0, 0, 0.6]}>
      <Box p={[0, 0, 0]} s={[0.6, 0.08, W.hw * 2 - 0.3]} color="#2b2d36" line={2} />
      <Gauge p={[0, 0.05, 1.0]} r={0.2} rot={[-PI / 2, 0, -PI / 2]} val={0.08 + rpm * 0.86} face="#f4f1e6" />
      <Gauge p={[0, 0.05, 0.47]} r={0.13} rot={[-PI / 2, 0, -PI / 2]} val={0.55} face="#f4f1e6" />
      <Gauge p={[0, 0.05, 1.5]} r={0.13} rot={[-PI / 2, 0, -PI / 2]} val={0.42} face="#f4f1e6" />
      {rpm > 0.85 ? <GlowS p={[0, 0.12, 1.0]} r={0.35} color="rgba(255,70,50,1)" o={0.6 * (0.6 + 0.4 * Math.sin(t * 20))} /> : null}
      <group position={[0, 0.05, -0.2]} rotation={[-PI / 2, 0, -PI / 2]}>
        <RBox p={[0, 0, -0.02]} s={[0.64, 0.46, 0.05]} r={0.04} color="#1c1b20" />
        <Screen k={"sounder" + Math.round(depth)} p={[0, 0, 0.006]} s={[0.54, 0.38]} px={[224, 160]} draw={(c, Ww, Hh) => { c.fillStyle = "#06162a"; c.fillRect(0, 0, Ww, Hh); const d = depth, deep = clamp(Math.log10(Math.max(2, d)) / 3.6);
          c.fillStyle = "#c46a2a"; c.beginPath(); c.moveTo(0, Hh); for (let x = 0; x <= Ww; x += 8) c.lineTo(x, Hh * (0.35 + 0.5 * deep) + Math.sin(x * 0.08) * 6 * (1 - deep)); c.lineTo(Ww, Hh); c.fill();
          c.fillStyle = "#ffd23a"; c.font = "900 38px Inter, Arial"; c.textAlign = "right"; c.fillText(`${Math.round(d)} m`, Ww - 10, 40); c.fillStyle = "#6fd2ff"; c.font = "800 16px Inter, Arial"; c.textAlign = "left"; c.fillText("DEPTH", 10, 22); }} />
      </group>
    </group>
    {/* compass binnacle on the dash */}
    <group position={[4.8, 2.77, 0.42]}><Cyl p={[0, 0.12, 0]} rt={0.17} rb={0.2} h={0.24} color="#1c1b20" line={1.5} /><Ball p={[0, 0.27, 0]} r={0.15} s={[1, 0.6, 1]} color="#cfe8ff" ink={0.02} /></group>
    {/* VHF radio on the shelf: body, LCD, knobs, speaker grill; handset on a hook + coil cord */}
    <group position={BOATP.radio}>
      <RBox p={[0, 0, 0]} s={[0.5, 0.3, 0.72]} r={0.04} color="#1c1b20" />
      <Screen k={"vhf" + (lit ? 1 : 0)} p={[-0.256, 0.04, 0.08]} s={[0.36, 0.14]} rot={[0, -PI / 2, 0]} px={[180, 70]} draw={(c, Ww, Hh) => { c.fillStyle = lit ? "#9bff6a" : "#3a5a3a"; c.fillRect(0, 0, Ww, Hh); c.fillStyle = "#14240e"; c.font = "900 40px Inter, Arial"; c.textBaseline = "middle"; c.fillText("CH 16", 12, Hh / 2 + 2); if (lit) { c.fillRect(Ww - 40, 14, 26, Hh - 28); } }} />
      {[-0.2, -0.08].map((z) => <Cyl key={z} p={[-0.27, -0.07, z - 0.12]} rt={0.04} h={0.05} color="#c9ced8" rot={[0, 0, PI / 2]} line={1} />)}
      <SPlane k="vhfGrill" p={[-0.256, -0.02, -0.24]} s={[0.2, 0.2]} rot={[0, -PI / 2, 0]} px={[64, 64]} draw={(c, Ww, Hh) => { c.fillStyle = "#2b2d36"; c.fillRect(0, 0, Ww, Hh); c.fillStyle = "#0b0b10"; for (let y = 6; y < Hh; y += 9) for (let x = 6; x < Ww; x += 9) { c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); } }} />
      {lit ? <GlowS p={[-0.3, 0.04, 0.08]} r={0.3} color="rgba(150,255,110,1)" o={0.5} /> : null}
    </group>
    <Box p={[BOATP.hook[0], BOATP.hook[1], BOATP.hook[2]]} s={[0.08, 0.14, 0.08]} color="#2b2d36" line={1} />
    <group position={hs} rotation={held ? [0.2, 0, -0.3] : [0, 0, 0]}><RBox p={[0, -0.1, 0]} s={[0.14, 0.36, 0.2]} r={0.05} color="#1c1b20" /><Box p={[-0.075, 0.0, 0]} s={[0.01, 0.06, 0.12]} color="#5a5d66" line={0} /></group>
    <ToonMesh geo={cord} color="#1c1b20" line={1} crease={0} />
    {/* mug on the dash */}
    {mug ? <LevelMug p={BOATP.mug} level={level} s={0.9} color="#f4f3ee" t={t} /> : null}
    {/* back wall bits: clock, chart, fire extinguisher, coat hook with an oilskin */}
    <group position={[W.x0 + 0.1, 3.1, -2.0]}><Cyl p={[0, 0, 0]} rt={0.15} h={0.6} color="#e5233a" line={1.5} /><Cyl p={[0, 0.36, 0]} rt={0.05} h={0.14} color="#1c1b20" line={1} /></group>
    <group position={[2.0, 4.6, -W.hw + 0.1]}><Box p={[0, 0, 0]} s={[0.08, 0.08, 0.1]} color="#2b2d36" line={1} /><RBox p={[0, -0.75, 0.12]} s={[0.7, 1.4, 0.2]} r={0.12} color="#ffc21a" /></group>
    <SPlane k="fbChartPin" p={[1.2, 3.9, -W.hw + 0.09]} s={[1.3, 0.9]} px={[260, 180]} draw={(c, Ww, Hh) => { c.fillStyle = "#f2e8c8"; c.fillRect(0, 0, Ww, Hh); c.strokeStyle = "#5a8ac8"; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 20 + i * 28); c.bezierCurveTo(Ww * 0.3, 10 + i * 30, Ww * 0.6, 40 + i * 24, Ww, 22 + i * 28); c.stroke(); } c.fillStyle = "#c8a46a"; c.beginPath(); c.moveTo(Ww * 0.6, 0); c.lineTo(Ww, 0); c.lineTo(Ww, Hh); c.lineTo(Ww * 0.75, Hh); c.bezierCurveTo(Ww * 0.7, Hh * 0.6, Ww * 0.55, Hh * 0.4, Ww * 0.6, 0); c.fill(); c.strokeStyle = "#1e1714"; c.lineWidth = 4; c.strokeRect(2, 2, Ww - 4, Hh - 4); }} />
    {/* overhead lamp */}
    <Cyl p={[3.0, BOAT.wh.roof - 0.12, 0]} rt={0.22} rb={0.28} h={0.14} color="#ffe9a8" line={1.5} />
  </group>);
};

/* ---------- boat on a live sea ---------- */
export type BoatPose = { p: V3; yaw: number; pitch: number; roll: number };
// boat-local point -> world (same nesting as FishingBoat: translate, yaw, then roll(x) * pitch(z))
export const boatToWorld = (b: BoatPose, q: V3, s = 1): V3 => {
  const x0 = q[0] * s, y0 = q[1] * s, z0 = q[2] * s;
  const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch), x1 = x0 * cp - y0 * sp, y1 = x0 * sp + y0 * cp, z1 = z0;           // Rz(pitch)
  const cr = Math.cos(b.roll), sr = Math.sin(b.roll), y2 = y1 * cr - z1 * sr, z2 = y1 * sr + z1 * cr, x2 = x1;              // Rx(roll)
  const cy = Math.cos(b.yaw), sy = Math.sin(b.yaw);                                                                         // Ry(yaw)
  return [b.p[0] + x2 * cy + z2 * sy, b.p[1] + y2, b.p[2] - x2 * sy + z2 * cy];
};
// float a boat at (x, z) with heading yaw on the height field fn: heave = mean of bow/stern/port/starboard, pitch + roll from their differences
export const rideSea = (fn: (x: number, z: number) => number, x: number, z: number, yaw = 0, o: { L?: number; B?: number; sink?: number; damp?: number } = {}): BoatPose => {
  const L = o.L ?? 13, B = o.B ?? 5.6, cy = Math.cos(yaw), sy = Math.sin(yaw), d = o.damp ?? 0.85;
  const at = (lx: number, lz: number) => fn(x + lx * cy + lz * sy, z - lx * sy + lz * cy);
  const hb = at(L / 2, 0), hs = at(-L / 2, 0), hp = at(0, -B / 2), hsb = at(0, B / 2);
  return { p: [x, (hb + hs + hp + hsb) / 4 - (o.sink ?? 0), z], yaw, pitch: Math.atan2(hb - hs, L) * d, roll: Math.atan2(hp - hsb, B) * d };
};
// wake: foam V arms + prop wash behind a boat moving at `speed` (u/s); fn = sea height for the foam patches
const foamTex = () => staticTex("foamBlob", [128, 64], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const x = W * (0.2 + 0.6 * hash(i)), y = H * (0.25 + 0.5 * hash(i + 9)), r = H * (0.18 + 0.2 * hash(i + 3)); const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.6, "rgba(245,252,255,.7)"); g.addColorStop(1, "rgba(245,252,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
export const Wake: React.FC<{ b: BoatPose; t: number; speed?: number; fn: (x: number, z: number) => number; k?: number; len?: number; n?: number; s?: number }> = ({ b, t, speed = 6, fn, k = 1, len = 36, n = 16, s = 1 }) => {
  if (k <= 0.02) return null; const tex = foamTex(), cy = Math.cos(b.yaw), sy = Math.sin(b.yaw);
  const items: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) for (const arm of [-1, 0, 1]) {
    const u = ((t * speed / len + i / n + arm * 0.13) % 1 + 1) % 1, lx = BOAT.stern * s - u * len, lz = arm * (0.6 + u * len * 0.34) * s + (arm === 0 ? Math.sin(i * 2.3 + t * 3) * 0.6 : 0);
    const wx = b.p[0] + lx * cy + lz * sy, wz = b.p[2] - lx * sy + lz * cy, wy = fn(wx, wz) + 0.06, o = k * (1 - u) * (arm === 0 ? 0.95 : 0.8), sc = (arm === 0 ? 2.4 + u * 3 : 1.6 + u * 2.2) * s;
    items.push(<mesh key={i + "_" + arm} position={[wx, wy, wz]} rotation={[-PI / 2, 0, b.yaw + (arm === 0 ? 0 : arm * 0.33)]} userData={{ noInk: true }}><planeGeometry args={[sc * 1.6, sc * 0.6]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} /></mesh>);
  }
  return <group>{items}</group>;
};
// spray at the bow of a moving boat (world pos from the pose)
export const BowSpray: React.FC<{ b: BoatPose; t: number; k?: number; s?: number }> = ({ b, t, k = 1, s = 1 }) => {
  if (k <= 0.02) return null; const P = boatToWorld(b, [8.6, 0.6, 0], s);
  return (<group position={P} rotation={[0, b.yaw, 0]}>
    {([1, -1] as const).map((sd) => <group key={sd} rotation={[0, sd * 0.9, 0]}><Spray p={[0, 0, 0]} t={t + sd * 0.37} k={k} n={14} spread={[2.4, 1.6]} up={3.6 * k + 0.8} seed={sd + 2} s={0.8 * s} /></group>)}
  </group>);
};

/* =============================== tsunami wall =============================== */
// cross-section (z forward, y up) of a breaking wave of height H, curl c (0 = steep ramp, 1 = full plunging lip); front base at z = 0
const waveProfile = (H: number, c: number): [number, number][] => {
  const A: [number, number][] = [[-7, 0], [-4.2, 0.26], [-2.4, 0.62], [-1.3, 0.88], [-0.6, 0.99], [-0.15, 1.02], [0.2, 0.99], [0.42, 0.9], [0.55, 0.76], [0.52, 0.64], [0.42, 0.6], [0.28, 0.66], [0.12, 0.66], [0.02, 0.55], [-0.02, 0.38], [0.04, 0.2], [0.16, 0.07], [0.42, 0]];
  const B: [number, number][] = [[-7, 0], [-4.2, 0.26], [-2.4, 0.62], [-1.3, 0.86], [-0.7, 0.96], [-0.35, 1.0], [-0.12, 0.97], [0.0, 0.9], [0.06, 0.8], [0.08, 0.72], [0.09, 0.68], [0.1, 0.62], [0.12, 0.55], [0.14, 0.45], [0.18, 0.32], [0.24, 0.2], [0.32, 0.09], [0.46, 0]];
  return A.map((a, i) => [lerp(B[i][0], a[0], c) * H, lerp(B[i][1], a[1], c) * H]);
};
const NPROF = 18, NSEG = 48;
// v10.1: water-sheet streaks + foam blotches running down the face (multiplied with the vertex colours; base grey 0.84)
let _waveTex: THREE.CanvasTexture | null = null;
const waveTex = () => { if (_waveTex) return _waveTex; const tx = staticTex("waveStreaks", [256, 256], (cx, W, Hh) => {
  cx.fillStyle = "rgb(214,214,214)"; cx.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 80; i++) { const sx = hash(i) * W, w = 2 + hash(i + 80) * 8, y0 = hash(i + 160) * Hh * 0.55, len = Hh * (0.25 + hash(i + 240) * 0.75), lite = hash(i + 320) > 0.4, rgb = lite ? "255,255,255" : "110,120,135";
    const g = cx.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.3, `rgba(${rgb},${lite ? 0.8 : 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`); cx.fillStyle = g; cx.fillRect(sx, y0, w, len); }
  for (let i = 0; i < 46; i++) { cx.fillStyle = `rgba(255,255,255,${0.25 + hash(i + 400) * 0.45})`; cx.beginPath(); cx.ellipse(hash(i + 460) * W, hash(i + 520) * Hh, 4 + hash(i + 580) * 13, 2 + hash(i + 640) * 5, 0, 0, Math.PI * 2); cx.fill(); }
}); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.needsUpdate = true; return (_waveTex = tx); };
// v10.1: filled cross-section of the wall at one crest end (for cut-away diagrams: the end sits on the cut face)
const WallCapFill: React.FC<{ x: number; z: number; y: number; H: number; c: number; t: number; wob: number; cap: WallCap }> = ({ x, z, y, H, c, t, wob, cap }) => {
  const g = useMemo(() => { const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(NPROF * 3), 3)); gg.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(NPROF * 3), 3)); gg.setIndex(new THREE.BufferAttribute(new Uint16Array((NPROF - 2) * 3), 1)); return gg; }, []);
  const hv = H * (1 + wob * Math.sin(x * 0.045 + 1.3) + wob * 0.6 * Math.sin(x * 0.11 + t * 0.7)), lead = wob * H * 0.5 * Math.sin(x * 0.03 + 0.4), prof = waveProfile(hv, c);
  const pos = g.getAttribute("position") as THREE.BufferAttribute, col = g.getAttribute("color") as THREE.BufferAttribute, ix = g.getIndex()!, cT = new THREE.Color(cap.top ?? "#5cc6e4"), cD = new THREE.Color(cap.deep ?? "#145a8a"), cF = new THREE.Color("#f4fbff"), tmp = new THREE.Color();
  prof.forEach(([pz, py], i) => { pos.setXYZ(i, x, y + py, z + pz + lead); const u = clamp(py / Math.max(0.01, hv)); tmp.copy(cD).lerp(cT, u).lerp(cF, i >= 5 && i <= 8 ? 0.55 : 0); col.setXYZ(i, tmp.r, tmp.g, tmp.b); });
  const tris = THREE.ShapeUtils.triangulateShape(prof.map(([pz, py]) => new THREE.Vector2(pz, py)), []); tris.slice(0, NPROF - 2).forEach((tr, k) => { ix.setX(k * 3, tr[0]); ix.setX(k * 3 + 1, tr[1]); ix.setX(k * 3 + 2, tr[2]); });
  for (let k = tris.length; k < NPROF - 2; k++) { ix.setX(k * 3, 0); ix.setX(k * 3 + 1, 0); ix.setX(k * 3 + 2, 0); }
  pos.needsUpdate = true; col.needsUpdate = true; ix.needsUpdate = true; g.computeBoundingSphere();
  const pts: V3[] = prof.map(([pz, py]) => [x, y + py, z + pz + lead] as V3);
  return (<group>
    <mesh geometry={g} userData={{ noInk: true }} renderOrder={3}><meshBasicMaterial vertexColors transparent opacity={cap.o ?? 0.9} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <LiveLine pts={pts} line={cap.line ?? 3.6} />
  </group>);
};
export type WallCap = { at: 0 | 1 /* which crest end: x[0] or x[1] */; top?: string; deep?: string; o?: number; line?: number };
export const TsunamiWall: React.FC<{ z: number; H: number; c?: number; x?: [number, number]; y?: number; t?: number; foam?: number; color?: string; deep?: string; tube?: string; wob?: number; mist?: number; streaks?: boolean; cap?: WallCap }> = ({ z, H, c = 1, x = [-160, 160], y = 0, t = 0, foam = 1, color = "#1f7fa3", deep = "#0d4a6a", tube = "#35b9c4", wob = 0.08, mist = 1, streaks = true, cap }) => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(), n = NPROF * (NSEG + 1); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    const idx: number[] = []; for (let j = 0; j < NSEG; j++) for (let i = 0; i < NPROF - 1; i++) { const a = j * NPROF + i, b = a + 1, cc = a + NPROF, d = cc + 1; idx.push(a, b, cc, b, d, cc); } g.setIndex(idx); return g; }, []);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, col = geo.getAttribute("color") as THREE.BufferAttribute, uva = geo.getAttribute("uv") as THREE.BufferAttribute, gain = streaks ? 1.19 : 1;
  const cDeep = new THREE.Color(deep), cMid = new THREE.Color(color), cFoam = new THREE.Color("#f4fbff"), cTube = new THREE.Color(tube), tmp = new THREE.Color();
  for (let j = 0; j <= NSEG; j++) {
    const xx = lerp(x[0], x[1], j / NSEG), hv = H * (1 + wob * Math.sin(xx * 0.045 + 1.3) + wob * 0.6 * Math.sin(xx * 0.11 + t * 0.7)), lead = wob * H * 0.5 * Math.sin(xx * 0.03 + 0.4);
    const prof = waveProfile(hv, c);
    for (let i = 0; i < NPROF; i++) { const [pz, py] = prof[i], k = j * NPROF + i; pos.setXYZ(k, xx, y + py, z + pz + lead); uva.setXY(k, xx / 11, 1 - i / (NPROF - 1) + t * 0.12);
      const hk = py / Math.max(0.01, hv), st = 0.5 + 0.5 * Math.sin(j * 1.9 + Math.sin(j * 0.7) * 2), drip = st > 0.72 ? 1 : 0;
      if (i <= 4) { tmp.copy(cDeep).lerp(cMid, clamp(hk * 1.3)).lerp(cFoam, clamp((hk - 0.86) * 6) * foam * 0.9); }
      else if (i <= 8) tmp.copy(cMid).lerp(cFoam, foam * (0.86 + 0.1 * st));                                   // foaming crest + lip top
      else if (i <= 12) tmp.copy(cMid).multiplyScalar(0.8).lerp(cFoam, foam * (0.25 + 0.6 * drip));             // lip underside, foam drips
      else if (i <= 14) tmp.copy(cTube).lerp(cFoam, foam * 0.25 * drip);                                         // bright see-through tube wall
      else if (i <= 16) tmp.copy(cMid).lerp(cDeep, 0.45 + 0.2 * (i - 15)).lerp(cFoam, foam * 0.2 * drip);       // face, darker toward the base
      else tmp.copy(cMid).lerp(cFoam, foam * 0.9);                                                               // churning toe
      tmp.multiplyScalar((0.94 + 0.12 * st) * gain); col.setXYZ(k, tmp.r, tmp.g, tmp.b); }
  }
  pos.needsUpdate = true; col.needsUpdate = true; uva.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  const { size } = useThree(); const hm = hullMaterial(worldInk(), inkW(3.2) * 0.5, [size.width, size.height]);
  const lipPts: V3[] = []; for (let j = 0; j <= NSEG; j += 2) { const xx = lerp(x[0], x[1], j / NSEG), hv = H * (1 + wob * Math.sin(xx * 0.045 + 1.3) + wob * 0.6 * Math.sin(xx * 0.11 + t * 0.7)), lead = wob * H * 0.5 * Math.sin(xx * 0.03 + 0.4), pr = waveProfile(hv, c)[8]; lipPts.push([xx, y + pr[1], z + pr[0] + lead]); }
  return (<group>
    <mesh geometry={geo} userData={{ inked: true }}><meshToonMaterial vertexColors map={streaks ? waveTex() : null} gradientMap={TOON_RAMP} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geo} material={hm} userData={{ inked: true }} />
    {cap ? <WallCapFill x={cap.at ? x[1] : x[0]} z={z} y={y} H={H} c={c} t={t} wob={wob} cap={cap} /> : null}
    {foam > 0.1 && H > 2 ? lipPts.filter((_, i) => i % 2 === 0).map((q, i) => <Spray key={i} p={q} t={t + i * 0.31} k={foam} n={7} spread={[1.6, 2.6]} up={2.4 + H * 0.06} seed={i + 1} s={0.6 + H * 0.045} />) : null}
    {mist > 0.02 && H > 2 ? lipPts.map((q, i) => <GlowS key={"m" + i} p={[q[0], y + H * 0.08, z + H * 0.45 + Math.sin(i * 2.1 + t) * 1.5]} r={H * 0.32} color="rgba(240,250,255,1)" o={0.5 * mist} />) : null}
  </group>);
};

/* =============================== harbour props =============================== */
export const SoundRings: React.FC<{ p: V3; t: number; t0?: number; period?: number; n?: number; r?: number; rot?: V3; color?: string; o?: number; arc?: number }> = ({ p, t, t0 = 0, period = 0.5, n = 3, r = 3, rot = [0, 0, 0], color = "#ffffff", o = 0.9, arc = 1.6 }) => {
  if (t < t0) return null;
  return (<group position={p} rotation={rot}>{Array.from({ length: n }, (_, i) => { const u = (((t - t0) / period + i / n) % 1); const rr = 0.25 + u * r;
    return <mesh key={i} rotation={[0, 0, PI / 2 - arc / 2]} userData={{ noInk: true }}><ringGeometry args={[rr, rr + 0.09 + u * 0.08, 32, 1, 0, arc]} /><meshBasicMaterial color={color} transparent opacity={o * (1 - u) * clamp((t - t0) / 0.15)} depthWrite={false} side={THREE.DoubleSide} /></mesh>; })}</group>);
};
// alarm siren: lattice pole, horn cluster, rotating red beacon (on = 0..1), sound arcs while sounding
export const SirenTower: React.FC<{ p: V3; t: number; on?: number; h?: number; yaw?: number; tilt?: number }> = ({ p, t, on = 0, h = 12, yaw = 0, tilt = 0 }) => {
  const spin = t * 7, blink = on * (0.55 + 0.45 * Math.max(0, Math.cos(spin)));
  return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[tilt, 0, 0]}>
    <Cyl p={[0, h / 2, 0]} rt={0.22} rb={0.32} h={h} color="#c9ced8" line={2.5} />
    {Array.from({ length: Math.floor(h / 1.4) }, (_, i) => <Box key={i} p={[0, 0.8 + i * 1.4, 0.24]} s={[0.5, 0.06, 0.06]} color="#9aa3b0" line={1} />)}
    <Box p={[0, h + 0.1, 0]} s={[1.3, 0.2, 1.3]} color="#5b636e" line={2} />
    {[0, 1, 2, 3].map((i) => { const a = i * PI / 2 + PI / 4; return <group key={i} position={[0, h + 0.85, 0]} rotation={[0, a, 0]}><group position={[0, 0, 0.55]} rotation={[PI / 2 - 0.1, 0, 0]}><Cyl p={[0, 0.3, 0]} rt={0.42} rb={0.12} h={0.75} color="#f4f3ee" line={2} /><mesh position={[0, 0.69, 0]} rotation={[PI / 2, 0, 0]}><circleGeometry args={[0.36, 24]} /><meshBasicMaterial color="#2b2d36" /></mesh></group></group>; })}
    <Cyl p={[0, h + 0.4, 0]} rt={0.2} h={0.6} color="#5b636e" line={1.5} />
    <group position={[0, h + 1.75, 0]}>
      <Cyl p={[0, -0.2, 0]} rt={0.3} h={0.14} color="#2b2d36" line={1.5} />
      <mesh><sphereGeometry args={[0.32, 18, 12, 0, PI * 2, 0, PI / 2]} /><meshToonMaterial color="#e5233a" emissive="#ff2a1a" emissiveIntensity={0.3 + blink * 1.4} gradientMap={TOON_RAMP} /></mesh>
      {on > 0 ? <><GlowS p={[Math.sin(spin) * 0.5, 0.1, Math.cos(spin) * 0.5]} r={2.2} color="rgba(255,40,30,1)" o={0.85 * blink} /><GlowS p={[0, 0.1, 0]} r={1.0} color="rgba(255,90,60,1)" o={0.6 * on} /></> : null}
    </group>
    <Box p={[0, 3.2, 0.32]} s={[1.1, 0.7, 0.06]} color="#1f5aa8" line={1.5} />
  </group></group>);
};
// standard blue tsunami-hazard sign (wave pictogram + text)
export const TsunamiSign: React.FC<{ p: V3; rot?: V3; s?: number; text?: string }> = ({ p, rot, s = 1, text = "TSUNAMI\nHAZARD ZONE" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Cyl p={[0, 1.4, -0.06]} rt={0.07} h={2.8} color="#9aa3b0" line={1.5} />
    <SPlane k={"tsunamiSign" + text} p={[0, 3.3, 0]} s={[1.9, 2.3]} px={[380, 460]} draw={(c, W, H) => { c.fillStyle = "#1f5aa8"; c.fillRect(0, 0, W, H); c.strokeStyle = "#fff"; c.lineWidth = 12; c.strokeRect(12, 12, W - 24, H - 24);
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(40, H * 0.55); c.bezierCurveTo(70, H * 0.2, W * 0.62, H * 0.12, W * 0.72, H * 0.3); c.bezierCurveTo(W * 0.6, H * 0.24, W * 0.5, H * 0.34, W * 0.58, H * 0.42); c.bezierCurveTo(W * 0.42, H * 0.38, W * 0.36, H * 0.5, W * 0.44, H * 0.55); c.closePath(); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(W * 0.62, H * 0.56); c.lineTo(W * 0.68, H * 0.44); c.lineTo(W * 0.74, H * 0.56); c.closePath(); c.fill(); c.fillRect(W * 0.66, H * 0.56, W * 0.04, 20);
      c.font = "900 46px Inter, Arial"; c.textAlign = "center"; text.split("\n").forEach((l, i) => c.fillText(l, W / 2, H * 0.72 + i * 52)); }} />
  </group>
);
export const Lighthouse: React.FC<{ p: V3; h?: number; t?: number; beam?: number; yaw?: number }> = ({ p, h = 22, t = 0, beam = 0, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Cyl p={[0, 0.6, 0]} rt={3.0} rb={3.3} h={1.2} color="#8a8f98" line={2.5} />
    {Array.from({ length: 4 }, (_, i) => <Cyl key={i} p={[0, 1.2 + (i + 0.5) * (h / 4), 0]} rt={lerp(2.2, 1.45, (i + 1) / 4)} rb={lerp(2.2, 1.45, i / 4)} h={h / 4} color={i % 2 ? "#f4f3ee" : "#d8342c"} line={2.5} />)}
    <Cyl p={[0, h + 1.35, 0]} rt={2.1} h={0.3} color="#2b2d36" line={2} />
    {Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return <Cyl key={i} p={[Math.cos(a) * 1.95, h + 1.95, Math.sin(a) * 1.95]} rt={0.03} h={0.9} color="#2b2d36" line={1} />; })}
    <Cyl p={[0, h + 2.4, 0]} rt={1.05} h={1.9} color="#fff2b0" line={2} />
    <Cyl p={[0, h + 3.6, 0]} rt={0.2} rb={1.3} h={0.8} color="#d8342c" line={2} />
    <Ball p={[0, h + 4.1, 0]} r={0.2} color="#2b2d36" ink={0.03} />
    {beam > 0 ? <GlowS p={[Math.sin(t * 2) * 1.2, h + 2.4, Math.cos(t * 2) * 1.2]} r={3.2} color="rgba(255,240,170,1)" o={0.7 * beam} /> : null}
    <Box p={[0, 2.6, 2.05]} s={[1.0, 1.9, 0.3]} color="#2b5aa0" line={2} />
  </group>
);
// concrete quay block (top at y = top), seaward face toward -z, with fenders, ladder rungs, a weed line and drain pipes
export const Quay: React.FC<{ p: V3; w: number; d?: number; top?: number; base?: number; color?: string }> = ({ p, w, d = 14, top = 2.4, base = -8, color = "#b8b2a6" }) => (
  <group position={p}>
    <Box p={[0, (top + base) / 2, d / 2]} s={[w, top - base, d]} color={color} line={2.5} />
    <Box p={[0, top - 0.12, 0.25]} s={[w, 0.24, 0.5]} color="#e8e2d2" line={2} />
    <SPlane k={"quayWeed" + w} p={[0, -0.35, -0.02]} s={[w, 1.1]} rot={[0, PI, 0]} px={[512, 32]} draw={(c, W, H) => { c.fillStyle = "#2f5a3a"; c.fillRect(0, H * 0.35, W, H * 0.65); c.fillStyle = "#3f7a4a"; for (let x = 0; x < W; x += 9) c.fillRect(x, H * (0.1 + 0.3 * hash(x)), 4, H); }} />
    {Array.from({ length: Math.floor(w / 6) }, (_, i) => { const x = -w / 2 + 3 + i * 6; return <group key={i}><Box p={[x, top - 1.2, -0.18]} s={[0.5, 2.0, 0.36]} color="#2b2d36" line={1.5} />{i % 3 === 1 ? Array.from({ length: 4 }, (_, k) => <Box key={k} p={[x + 1.6, top - 0.6 - k * 0.7, -0.08]} s={[0.9, 0.07, 0.07]} color="#8a8f98" line={1} />) : null}</group>; })}
  </group>
);
// wooden pier on pilings: deck from z0 to z1 (toward -z), width w, deck top at y = top
export const Pier: React.FC<{ p: V3; len: number; w?: number; top?: number; color?: string }> = ({ p, len, w = 4, top = 2.2, color = "#a8743e" }) => (
  <group position={p}>
    <Box p={[0, top - 0.15, -len / 2]} s={[w, 0.3, len]} color={color} line={2} />
    {Array.from({ length: Math.floor(len / 0.6) }, (_, i) => <Box key={i} p={[0, top + 0.005, -0.3 - i * 0.6]} s={[w - 0.02, 0.01, 0.04]} color="#6a4a2a" line={0} />)}
    {Array.from({ length: Math.floor(len / 4) + 1 }, (_, i) => [-1, 1].map((sd) => <Cyl key={i + "_" + sd} p={[sd * (w / 2 - 0.1), top - 4.2, -i * 4]} rt={0.24} h={8} color="#6a4a2a" line={1.8} />))}
    {Array.from({ length: Math.floor(len / 4) + 1 }, (_, i) => [-1, 1].map((sd) => <Cyl key={"c" + i + "_" + sd} p={[sd * (w / 2 - 0.1), top + 0.35, -i * 4]} rt={0.16} rb={0.2} h={0.5} color="#2b2d36" line={1.2} />))}
  </group>
);
// rubble-mound breakwater from a to b (x-z), crest at y = top
export const Breakwater: React.FC<{ a: [number, number]; b: [number, number]; top?: number; w?: number; seed?: number }> = ({ a, b, top = 3.2, w = 7, seed = 1 }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), n = Math.round(L / 1.6);
  return (<group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, yaw, 0]}>
    <Box p={[0, top / 2 - 2.5, 0]} s={[L, top + 5, w * 0.6]} color="#8d8478" line={2} />
    {Array.from({ length: n }, (_, i) => [-1, 0, 1].map((r) => { const h = hash(i * 3 + r + seed * 17); return <RBox key={i + "_" + r} p={[-L / 2 + (i + 0.5) * (L / n) + (h - 0.5) * 0.6, top - 0.5 - Math.abs(r) * 1.1 + h * 0.4, r * w * 0.33]} s={[1.6 + h * 0.6, 1.3 + h * 0.5, 1.5 + h * 0.4]} r={0.35} color={h > 0.5 ? "#a39a8c" : "#8a8276"} rot={[h * 0.5, h * 2, h * 0.3]} />; }))}
  </group>);
};
export const Bollard: React.FC<{ p: V3; s?: number; color?: string }> = ({ p, s = 1, color = "#2b2d36" }) => (
  <group position={p} scale={s}><Cyl p={[0, 0.35, 0]} rt={0.28} rb={0.34} h={0.7} color={color} line={2} /><Cyl p={[0, 0.76, 0]} rt={0.4} h={0.14} color={color} line={2} /></group>
);
export const FishCrate: React.FC<{ p: V3; color?: string; rotY?: number; fish?: boolean }> = ({ p, color = "#2f6bff", rotY = 0, fish = true }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RBox p={[0, 0.3, 0]} s={[1.3, 0.6, 0.9]} r={0.05} color={color} crease={25} />
    {[-0.4, 0, 0.4].map((x) => <Box key={x} p={[x, 0.33, 0.451]} s={[0.22, 0.12, 0.01]} color="#1c1b20" line={0} />)}
    {fish ? [-0.3, 0.05, 0.35].map((x, i) => <group key={x} position={[x, 0.62, (i - 1) * 0.18]} rotation={[0, 0.3 * (i - 1), 0.1]}><Ball p={[0, 0, 0]} r={0.16} s={[2.1, 0.7, 0.8]} color="#b9c6d6" ink={0.025} /><Box p={[-0.38, 0, 0]} s={[0.16, 0.18, 0.03]} color="#9aa8ba" line={1} /></group>) : null}
  </group>
);
export const RopeCoil: React.FC<{ p: V3; r?: number; color?: string }> = ({ p, r = 0.5, color = "#d8c9a6" }) => (
  <group position={p}>{[0, 1, 2].map((k) => <ToonMesh key={k} geo={cached("ropeTor" + r + k, () => new THREE.TorusGeometry(r - k * 0.12, 0.07, 8, 26))} color={color} p={[0, 0.08 + k * 0.1, 0]} rot={[PI / 2, 0, 0]} line={1.2} crease={0} />)}</group>
);
export const NetPile: React.FC<{ p: V3; s?: number; color?: string; float?: string }> = ({ p, s = 1, color = "#3f8a4a", float = "#ff7a1a" }) => (
  <group position={p} scale={s}>
    <Ball p={[0, 0.3, 0]} r={0.9} s={[1.6, 0.55, 1.1]} color={color} ink={0.05} /><Ball p={[0.6, 0.55, 0.2]} r={0.6} s={[1.4, 0.6, 1]} color="#357a40" ink={0.04} />
    {[[-1.0, 0.4, 0.5], [0.3, 0.8, -0.4], [1.1, 0.5, 0.6], [-0.4, 0.7, -0.6]].map((q, i) => <Ball key={i} p={q as V3} r={0.16} color={float} ink={0.025} />)}
  </group>
);
// round marker buoy with a top mark (bobs on the sea)
export const Buoy: React.FC<{ p: V3; t?: number; color?: string; s?: number; light?: boolean }> = ({ p, t = 0, color = "#e5233a", s = 1, light }) => (
  <group position={[p[0], p[1] + Math.sin(t * 2.1 + p[0]) * 0.15 * s, p[2]]} rotation={[Math.sin(t * 1.6 + p[2]) * 0.12, 0, Math.cos(t * 1.9) * 0.1]} scale={s}>
    <Cyl p={[0, 0.2, 0]} rt={0.75} rb={0.55} h={0.8} color={color} line={2} />
    <Cyl p={[0, 1.2, 0]} rt={0.12} rb={0.3} h={1.4} color={color} line={1.8} />
    <Ball p={[0, 2.05, 0]} r={0.26} color="#f4f3ee" ink={0.03} />
    {light ? <GlowS p={[0, 2.05, 0]} r={0.9} color="rgba(255,220,120,1)" o={0.5 + 0.5 * Math.max(0, Math.sin(t * 4))} /> : null}
  </group>
);
// gull: body + two flapping wings (flap = phase), heading +x
export const Gull: React.FC<{ p: V3; flap?: number; s?: number; yaw?: number; glide?: boolean }> = ({ p, flap = 0, s = 1, yaw = 0, glide }) => {
  const a = glide ? 0.15 : Math.sin(flap) * 0.75;
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    <Ball p={[0, 0, 0]} r={0.22} s={[1.9, 0.9, 0.9]} color="#f4f3ee" ink={0.025} /><Ball p={[0.38, 0.1, 0]} r={0.13} color="#f4f3ee" ink={0.02} />
    <Box p={[0.55, 0.08, 0]} s={[0.16, 0.05, 0.05]} color="#ffb030" line={1} />
    {([1, -1] as const).map((sd) => <group key={sd} position={[0, 0.06, sd * 0.12]} rotation={[sd * a, 0, 0]}><Box p={[0, 0, sd * 0.42]} s={[0.36, 0.03, 0.84]} color="#dfe3ea" line={1.2} /><Box p={[-0.08, -0.01, sd * 0.82]} s={[0.24, 0.025, 0.12]} color="#2b2d36" line={0.8} /></group>)}
  </group>);
};
export const HarborOffice: React.FC<{ p: V3; yaw?: number; color?: string; roof?: string; label?: string }> = ({ p, yaw = 0, color = "#e9dcc4", roof = "#2f6b8a", label = "HARBOR MASTER" }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box p={[0, 2.6, 0]} s={[9, 5.2, 6]} color={color} line={2.5} />
    <Box p={[0, 5.5, 0]} s={[9.8, 0.6, 6.8]} color={roof} line={2.5} />
    <SPlane k={"office" + label} p={[0, 4.4, -3.02]} s={[6.4, 0.9]} rot={[0, PI, 0]} px={[640, 90]} draw={(c, W, H) => { c.fillStyle = "#1f3b6e"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = "900 58px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 3); }} />
    {[-2.8, 0, 2.8].map((x) => <group key={x}><Box p={[x, 2.4, -3.02]} s={[1.7, 1.8, 0.06]} color="#5f86a3" line={1.5} /><Box p={[x, 2.4, -3.05]} s={[1.7, 0.08, 0.06]} color={color} line={0} /></group>)}
    <Box p={[3.8, 1.3, -3.03]} s={[1.2, 2.6, 0.08]} color="#8a4a2a" line={1.5} />
    <Cyl p={[-3.6, 6.8, 2]} rt={0.08} h={2.6} color="#c9ced8" line={1.2} />
  </group>
);
// handheld VHF radio (walkie): body, antenna, screen, PTT; held by a puppet (put it at the hand point)
export const HandRadio: React.FC<{ p: V3; rot?: V3; s?: number; lit?: number }> = ({ p, rot, s = 1, lit = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <RBox p={[0, 0, 0]} s={[0.24, 0.5, 0.14]} r={0.05} color="#1c1b20" />
    <Cyl p={[0.06, 0.45, 0]} rt={0.025} rb={0.035} h={0.42} color="#2b2d36" line={1} />
    <Box p={[0, 0.1, 0.072]} s={[0.17, 0.1, 0.01]} color={lit > 0.5 ? "#9bff6a" : "#3a5a3a"} line={0} />
    <Box p={[0, -0.1, 0.072]} s={[0.16, 0.16, 0.01]} color="#2b2d36" line={0} />
    <Box p={[-0.125, 0.02, 0]} s={[0.02, 0.16, 0.08]} color="#ffc23a" line={0} />
  </group>
);
// flying / floating wreckage chunk (planks, crates, barrels) for the surge
export const Debris: React.FC<{ p: V3; t: number; seed?: number; s?: number; kind?: 0 | 1 | 2 | 3 }> = ({ p, t, seed = 1, s = 1, kind }) => {
  const k = kind ?? (Math.floor(hash(seed) * 4) as 0 | 1 | 2 | 3), r: V3 = [t * (1 + hash(seed + 1) * 2) + seed, t * (0.5 + hash(seed + 2)) + seed * 2, t * (0.8 + hash(seed + 3)) * 0.7];
  return (<group position={p} rotation={r} scale={s}>
    {k === 0 ? <Box p={[0, 0, 0]} s={[2.4, 0.2, 0.5]} color="#a8743e" line={2} /> : k === 1 ? <FishCrate p={[0, -0.3, 0]} color={["#2f6bff", "#e5483f", "#ffc23a"][seed % 3]} fish={false} /> : k === 2 ? <Cyl p={[0, 0, 0]} rt={0.5} h={1.4} color={["#2f6bff", "#e5483f", "#2fae5a"][seed % 3]} line={2} /> : <Ball p={[0, 0, 0]} r={0.4} color="#ff7a1a" ink={0.04} />}
  </group>);
};

/* =============================== explainer: ocean cross-section =============================== */
// seabed depth profile along x for the cut-away (world y of the seabed); deep plain -> shelf -> beach
export const SECTION = { x0: -150, x1: 70, shelf: -24, coast: 40, deep: -46, z: 6 };
export const seabedY = (x: number) => {
  const S = SECTION; if (x < S.shelf - 30) return S.deep + Math.sin(x * 0.09) * 0.8;
  if (x < S.shelf) return lerp(S.deep, S.deep + 6, sstep(S.shelf - 30, S.shelf, x)) + Math.sin(x * 0.09) * 0.8;
  if (x < S.coast) return lerp(S.deep + 6, -1.2, sstep(S.shelf, S.coast - 6, x)) + Math.sin(x * 0.2) * 0.25;
  return lerp(-1.2, 7, clamp((x - S.coast) / 22));
};
const strataTex = () => staticTex("oceanStrata", [64, 512], (c, W, H) => {
  const bands = [["#d9b77a", 0.06], ["#b58a55", 0.12], ["#8a6a4a", 0.2], ["#6e5a4c", 0.24], ["#4f4a52", 0.38]] as [string, number][]; let y = 0;
  for (const [col, h] of bands) { c.fillStyle = col; c.fillRect(0, y * H, W, h * H + 1); y += h; }
  c.fillStyle = "rgba(0,0,0,.12)"; for (let i = 0; i < 40; i++) c.fillRect(hash(i) * W, hash(i + 40) * H, 6, 3);
});
// cut face of the seabed (front z = S.z): filled from the seabed profile down to yb; strata texture scrolls with depth below the floor
export const SeabedSection: React.FC<{ x?: [number, number]; yb?: number; z?: number; depthZ?: number; color?: string; bed?: (x: number) => number /* v10.1: custom profile (default seabedY) */ }> = ({ x = [SECTION.x0, SECTION.x1], yb = -60, z = SECTION.z, depthZ = 40, color = "#c9a46a", bed = seabedY }) => {
  const { front, top } = useMemo(() => {
    const n = 160, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) { const xx = lerp(x[0], x[1], i / n), yy = bed(xx); pos.push(xx, yy, z + 0.04, xx, yb, z + 0.04); uv.push(i / n, 1, i / n, 1 - (yy - yb) / 26); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    // seabed surface strip going back in -z
    const p2: number[] = [], i2: number[] = []; for (let i = 0; i <= n; i++) { const xx = lerp(x[0], x[1], i / n), yy = bed(xx); p2.push(xx, yy, z, xx, yy + 0.4 * Math.sin(xx * 0.3), z - depthZ); }
    for (let i = 0; i < n; i++) { const a = i * 2; i2.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(p2, 3)); g2.setIndex(i2); g2.computeVertexNormals();
    return { front: g, top: g2 };
  }, [x[0], x[1], yb, z, depthZ, bed]);
  const pts: V3[] = useMemo(() => Array.from({ length: 161 }, (_, i) => { const xx = lerp(x[0], x[1], i / 160); return [xx, bed(xx), z + 0.03] as V3; }), [x[0], x[1], z, bed]);
  return (<group>
    <mesh geometry={front} userData={{ noInk: true }}><meshBasicMaterial map={strataTex()} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={top} userData={{ noInk: true }}><meshToonMaterial color={color} gradientMap={TOON_RAMP} side={THREE.DoubleSide} /></mesh>
    <LiveLine pts={pts} line={3.6} />
  </group>);
};
