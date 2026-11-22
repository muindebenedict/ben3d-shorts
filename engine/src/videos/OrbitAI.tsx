// "Big Tech is running out of electricity... the next mega data center might not even be on Earth" — 15 scenes, 9:16 720x1280 30fps, 66.98 s VO.
// S1  night data center: GRID POWER battery drains, brownout, CEO looks up -> crane to a station in the stars.
// S2  tiny planet: three CEOs race inside a giant glass bottle and jam in its neck (bottleneck).
// S3  hungry AI chip monster eats batteries thrown by a CEO, cables suck the city dark.
// S4  nuclear plant: FOR SALE sign gets slapped with SOLD.     S5 server hall: water tank drains, racks overheat + melt.
// S6  "AI RACE" runners slam into a POWER LIMIT wall.          S7a launch pad countdown, button, liftoff (crane follow).
// S7b orbit: fairing opens, server pops out, wings unfold.     S8 station above the clouds, night sweeps Earth, station stays lit.
// S9  sun energy streams into wings, battery 100 %, clock spins, 24/7.   S10 astronaut pulls the hose out of Earth's water, radiators vent heat.
// S11 tiny planet: booster lands, cost $$$$$$ -> $, pull back to satellite rings.   S12 workshop: chip on a hamster wheel ("faster AI").
// S13 mega orbital supercomputer, sun flare, beam of answers down to Earth.   S14 rooftop outlet fight -> crane up: station + crown overhead.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Lights, Grade, Desk, seg, lerp, clamp, V3 } from "../style/kit";
import { Shelf, Frame, Lamp, Monitor, Plant, Cabinet, WindowCity } from "../style/props";
import { Cam, Key, camAt, FaceGroup, hand, StreetLamp, Hydrant, Bench, Bin, Barrier, Crown, Mug } from "../style/extra";
import { SPlane, GlowS, DustS, Poof, Ring, ClockFace, Tree, Cloud, Pylon, Wire, Spark, Truck, BlockS, Wrench, DeskLamp } from "../style/extra2";
import { yawTo, toWorld, grad, label, drop, lob, jumpBack, sph, wirePt, StarSphere, Sun, Earth, Rocket, SolarWing, HeatRings, ServerRack, Satellite, Station, Beam, CoolingTower, WaterTank, Outlet, Plug, GlassBottle, BatteryMeter, HamsterWheel } from "../style/extra3";
import { Captions } from "../Main";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, H = 3.75, PI = Math.PI;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";

/* ---------- scene wrapper: 5 transition kinds (same grammar as MenVanish) ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 260 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- cast ---------- */
const ceoA: Look = { skin: "#f1d0b0", body: "#2d3142", outfit: "hoodie", hair: "messy", hairColor: "#2a1a12", glasses: true, shoe: "#1b1b2a" };
const ceoB: Look = { skin: "#c98e62", body: "#1d4fa0", outfit: "suit", tie: "#ffc23a", hair: "short", hairColor: "#111", shoe: "#1b1b2a" };
const ceoC: Look = { skin: "#fbe3c8", body: "#e5233a", outfit: "blazer", shirt: "#fff", hair: "long", hairColor: "#3b2416", lashes: true, shoe: "#7a1a3a" };
const tech: Look = { skin: "#a86b45", body: "#ff7a29", outfit: "vest", shirt: "#f4f4f4", hat: "#ffc23a", hatStyle: "hardhat", hair: "short", hairColor: "#111", badge: "#2fd46a", shoe: "#2b1a12" };
const eng: Look = { skin: "#f6d6bd", body: "#f4f6fb", outfit: "labcoat", shirt: "#2f8cff", hair: "pony", hairColor: "#c4652a", glasses: true, lashes: true, headset: "#2b3350", shoe: "#2b3350" };
const astro: Look = { skin: "#f6d6bd", body: "#f4f6fb", outfit: "uniform", belt: "#2b3350", badge: "#2f6bff", helmet: "#ff7a29", hair: "short", hairColor: "#3b2a1a", shoe: "#2b3350" };

const SUNP: V3 = [-14, 12, -40];
const cell = (bg: string, dot: string, n = 6) => (c: CanvasRenderingContext2D, W: number, Hh: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, Hh); const cw = W / n, ch = Hh / Math.round(n * Hh / W); for (let x = 0; x < W; x += cw) for (let y = 0; y < Hh; y += ch) { c.fillStyle = dot; c.fillRect(x + cw * 0.2, y + ch * 0.25, cw * 0.6, ch * 0.18); c.fillRect(x + cw * 0.2, y + ch * 0.55, cw * 0.6, ch * 0.18); } c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(2, 2, W - 4, Hh - 4); };
const pw = (pts: [number, number][], t: number): number => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) if (t <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], Easing.inOut(Easing.quad)((t - pts[i][0]) / (pts[i + 1][0] - pts[i][0]))); return pts[pts.length - 1][1]; };
const pw2 = (pts: [number, [number, number]][], t: number): [number, number] => [pw(pts.map(([a, b]) => [a, b[0]]), t), pw(pts.map(([a, b]) => [a, b[1]]), t)];
// energy motes flowing from the sun to target points
const SunStream: React.FC<{ t: number; from: V3; to: V3[]; n?: number; speed: number; o?: number }> = ({ t, from, to, n = 36, speed, o = 1 }) => (
  <>{Array.from({ length: n }, (_, i) => { const u = (t * speed + i / n) % 1; const tg = to[i % to.length]; const arc = Math.sin(u * PI) * 1.5; return <GlowS key={i} p={[lerp(from[0], tg[0], u), lerp(from[1], tg[1], u) + arc, lerp(from[2], tg[2], u)]} r={0.22 + 0.12 * Math.sin(i)} color="rgba(255,214,90,1)" o={o * Math.min(1, u * 6) * Math.min(1, (1 - u) * 8)} />; })}</>
);

/* =================== S1 0 – 6.30  "Big Tech is running out of electricity to power AI... next mega data center might not even be on Earth." =================== */
const K1: Key[] = [
  { t: 0, pos: [1.7, 2.3, 8.4], look: [0.7, 2.6, -2], fov: 54 },
  { t: 2.4, pos: [1.0, 2.1, 6.8], look: [0.6, 2.5, -2], fov: 52 },
  { t: 3.5, pos: [0.6, 1.9, 6.4], look: [0.3, 3.2, -2], fov: 52 },
  { t: 5.3, pos: [0.2, 1.4, 6.0], look: [1.4, 19, -20], fov: 56 },
  { t: 6.6, pos: [0.1, 1.3, 5.9], look: [1.7, 21.5, -23], fov: 54 },
];
const S1 = ({ t, f }: Ctx) => {
  const lvl = lerp(1, 0.03, seg(t, 0.25, 2.35, Easing.inOut(Easing.quad)));
  const brown = clamp(seg(t, 1.3, 2.5) * 0.72 + (t > 1.3 && t < 2.6 && Math.sin(t * 47) > 0.4 ? 0.2 : 0));
  const jb = jumpBack(t, 2.42, 0.34, 0.32), P: V3 = [0, jb.air, -0.35 * jb.jt];
  const mood = t < 1.0 ? "smile" : t < 2.35 ? "worry" : t < 3.3 ? "shock" : t < 4.3 ? "focus" : "smirk";
  const glint = 0.35 + 0.65 * Math.exp(-Math.abs(t - 5.85) * 3);
  return (<>
    <Cam t={t} keys={K1} fovKick={[2.38]} />
    <ambientLight intensity={1.05} /><directionalLight position={[-6, 10, 6]} intensity={0.9} color="#c8d4ff" /><directionalLight position={[6, 4, 4]} intensity={0.45} color="#ffb88a" />
    <SPlane k="sky1" p={[0, 60, -180]} s={[520, 300]} px={[32, 256]} draw={grad("#070b2c", "#141c55", "#3a2a7a", "#7a4a9a")} />
    <StarSphere r={150} n={700} /><StarSphere r={150} n={90} size={3.6} o={0.8} />
    <mesh position={[-24, 30, -120]}><sphereGeometry args={[3.2, 24, 16]} /><meshBasicMaterial color="#fff4d6" /></mesh><GlowS p={[-24, 30, -118]} r={11} color="rgba(255,236,190,1)" o={0.5} />
    <Surface p={[0, 0, -40]} s={[300, 300]} rot={[-PI / 2, 0, 0]} kind="tile" a="#3a4266" b="#333b5e" unit={1.6} />
    {[-30, -23, -16, -9, -2, 5, 12, 19, 26].map((x, i) => <BlockS key={i} p={[x, 0, -36 - (i % 2) * 4]} s={[6, 10 + ((i * 7) % 4) * 3, 5]} color={["#2a2f6a", "#352a6a", "#22306a"][i % 3]} seed={i + 2} lit={0.3} />)}
    {/* data center */}
    <Box p={[0, 3.5, -10]} s={[16, 7, 6]} color="#2a3366" />
    <SPlane k="dcwin" p={[0, 3.3, -6.97]} s={[15.4, 5.4]} px={[616, 216]} draw={cell("#141a3a", "#5fd8ff", 14)} />
    <mesh position={[0, 3.5, -6.93]}><planeGeometry args={[16, 7]} /><meshBasicMaterial color="#04061a" transparent opacity={brown} depthWrite={false} /></mesh>
    <SPlane k="dcsign" p={[-3.2, 8.0, -7.2]} s={[8.4, 1.3]} px={[840, 130]} o={1 - brown * 0.55} draw={label("AI DATA CENTER", "#1b1f3a", "#5fd8ff", 86)} />
    <GlowS p={[-3.2, 8.0, -6.9]} r={4.6} color="rgba(95,216,255,1)" o={0.35 * (1 - brown)} />
    {[-6, -3.5, 1.5, 4, 6.5].map((x) => <group key={x}><Cyl p={[x, 7.3, -10]} rt={0.85} h={0.6} color="#9aa3b8" /><Cyl p={[x, 7.62, -10]} rt={0.7} h={0.05} color="#2b3350" line={2} /></group>)}
    <BatteryMeter p={[3.7, 4.5, -6.85]} s={[3.2, 1.8]} level={lvl} t={t} title="GRID POWER" />
    <Pylon p={[-12, 0, -16]} h={13} /><Pylon p={[12, 0, -16]} h={13} />
    <Wire a={[-9.2, 9.8, -16]} b={[-7.5, 7, -10]} sag={0.6} r={0.05} /><Wire a={[14.8, 9.8, -16]} b={[7.5, 7, -10]} sag={0.9} r={0.05} /><Wire a={[-14.8, 9.8, -16]} b={[-40, 9, -20]} sag={1.2} r={0.05} />
    {/* street dressing */}
    <Tree p={[-6.5, 0, -3.5]} s={1.2} leaf="#2f7a5a" /><Tree p={[7, 0, -4]} s={1.1} leaf="#2a6a5a" />
    <StreetLamp p={[-4.6, 0, -1.8]} on={1} /><StreetLamp p={[5, 0, -2.4]} flip on={1} />
    <Bench p={[-3.3, 0, -4.6]} /><Bin p={[3.3, 0, -4.8]} /><Hydrant p={[-2.3, 0, -5.4]} /><Barrier p={[2.2, 0, -5.6]} />
    <Truck p={[-9.5, 0, -3.5]} yaw={0.35} color="#2f55d8" label="SERVERS" sub="AI CLOUD" />
    <group position={[7.2, 0, -6.4]}><Box p={[0, 1.0, 0]} s={[1.8, 2.0, 1.2]} color="#7a849c" /><SPlane k="hv" p={[0, 1.2, 0.62]} s={[1.3, 0.8]} px={[160, 100]} draw={label("HIGH\nVOLTAGE", "#ffd23a", "#111", 34)} /></group>
    <Wire a={[7.2, 0.05, -5.6]} b={[4, 0.05, -6.95]} sag={-0.05} r={0.06} />
    <DustS t={t} c={[0, 1.4, -1.5]} area={[4, 3, 2]} color="rgba(190,210,255,.8)" />
    {/* the station waiting up in the stars */}
    <Station p={[2, 25, -27]} s={0.6} t={t} wings={1} shine={0.3} />
    <GlowS p={[2.5, 25.5, -26.5]} r={5 * glint} color="rgba(255,250,220,1)" o={0.5 * glint} />
    {/* the CEO */}
    <Person p={P} sy={0} h={H} look={ceoA} f={f} pose={{ mood, lookX: lerp(1, 0, seg(t, 3.1, 3.4)), squash: jb.sq, air: jb.air > 0 ? 1 : 0, arms: "head", armK: seg(t, 2.5, 2.7) * (1 - seg(t, 3.2, 3.45)), armR: [0.24, 0.98], armRK: seg(t, 3.45, 3.8), sweat: t > 1.5 && t < 3.6 ? 1 : 0, nerv: t > 1.6 && t < 3.2 ? 0.65 : 0 }} />
  </>);
};

/* =================== S2 6.30 – 11.15  "the biggest tech companies on the planet are stuck in a brutal bottleneck." =================== */
const BR = 2.8, NR = 1.6;
const floorY = (z: number) => z < 1 ? 0.14 : z < 3 ? BR - lerp(BR, NR, (z - 1) / 2) + 0.14 : BR - NR + 0.14;
const RUN2 = [{ look: ceoA, x0: -1.2, xj: -0.66, zj: 1.4, d: 0 }, { look: ceoB, x0: 0.1, xj: 0, zj: 1.7, d: 0.1 }, { look: ceoC, x0: 1.25, xj: 0.66, zj: 1.4, d: 0.05 }];
const K2: Key[] = [
  { t: 6.0, pos: [11, 9.5, 22], look: [0, 1.5, -3], fov: 46 },
  { t: 8.0, pos: [5.5, 5.5, 15.5], look: [0, 2.2, -1], fov: 48 },
  { t: 9.4, pos: [1.4, 3.4, 11.5], look: [0, 2.6, 0.5], fov: 48 },
  { t: 11.4, pos: [0.25, 2.95, 9.6], look: [0, 2.7, 1.2], fov: 46 },
];
const PLANET2: V3 = [0, -60, -4];
const DECOR2: [number, number, string][] = [[-0.16, 0.08, "tree"], [-0.2, -0.06, "house"], [-0.1, 0.15, "pylon"], [-0.02, 0.13, "tree"], [-0.04, -0.12, "tree"], [-0.05, -0.15, "house"], [0.02, 0.2, "house"], [-0.25, 0.02, "tower"], [-0.12, -0.08, "tree"], [-0.13, -0.2, "pylon"], [0.06, 0.24, "tree"], [-0.3, 0.14, "house"], [0.05, -0.22, "tree"], [-0.22, -0.16, "tree"]];
const S2 = ({ t, f }: Ctx) => {
  const T0 = 6.75, V = 3.6, ZS = -7.4;
  return (<>
    <Cam t={t} keys={K2} impacts={[[9.24, 0.025]]} />
    <Lights warm="#fff2d8" />
    <StarSphere r={150} n={700} /><Sun p={[40, 30, -90]} r={4} t={t} />
    <Earth p={PLANET2} r={60} rotY={0.4 + t * 0.004} atmo={0.8} />
    {DECOR2.map(([rx, rz, k], i) => { const q = sph(PLANET2, 60, rx, rz); return <group key={i} position={q.p} rotation={q.rot}>
      {k === "tree" ? <Tree p={[0, 0, 0]} s={1.3} leaf={i % 2 ? "#2f9e5a" : "#3fae5a"} /> : k === "house" ? <BlockS p={[0, 0, 0]} s={[3, 3.5 + (i % 3), 3]} color={["#e0a86a", "#c27a5a", "#7a9ad8"][i % 3]} seed={i} lit={0.4} /> : k === "pylon" ? <Pylon p={[0, 0, 0]} h={9} /> : <CoolingTower p={[0, 0, 0]} s={0.55} t={t} />}
    </group>; })}
    {/* the bottle lying on the planet, neck toward camera */}
    <GlassBottle p={[0, BR, -9]} rot={[PI / 2, 0, 0]} R={BR} L={10} sh={2} nR={NR} nL={2.6} />
    <SPlane k="bothl" p={[-1.3, 5.45, -4.5]} rot={[-PI / 2, 0, 0.2]} s={[0.3, 8.5]} px={[16, 256]} o={0.55} draw={(c, W, Hh) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, Hh); }} />
    <SPlane k="botlbl" p={[2.83, 2.9, -4.5]} rot={[0, PI / 2, 0]} s={[3.2, 1.6]} px={[320, 160]} draw={label("POWER\nGRID", "#fffaf0", "#e5233a", 54)} />
    <Cyl p={[3.2, 0.45, 7.8]} rt={0.62} rb={0.55} h={1.1} rot={[0, 0, PI / 2 - 0.15]} color="#b9823f" />
    <group position={[-3.6, 0, 5.4]}><Cyl p={[0, 1.4, 0]} rt={0.08} h={2.8} color="#6a4a2a" line={2} /><SPlane k="sign2" p={[0, 2.5, 0.06]} s={[1.9, 0.8]} px={[190, 80]} draw={label("AI →", "#ffd23a", "#111", 46)} /></group>
    {RUN2.map((r, i) => {
      const ta = T0 + r.d + (r.zj - ZS) / V, z = Math.min(r.zj, ZS + V * Math.max(0, t - T0 - r.d)), x = lerp(r.x0, r.xj, seg(t, ta - 0.8, ta));
      const stuck = t >= ta, sq = stuck ? (t < ta + 0.12 ? 0.2 : 0.09 + 0.02 * Math.sin(t * 19 + i)) : 0;
      const p: V3 = [x, floorY(z), z];
      return <Person key={i} p={p} sy={p[1]} h={H} look={r.look} f={f} pose={{ mood: stuck ? (Math.sin(t * 6 + i) > 0 ? "grin" : "angry") : "grin", walk: (z - ZS) * WALK, speed: stuck ? 0 : 1, squash: sq, tilt: stuck ? -Math.sign(r.xj) * 0.07 : 0, nerv: stuck ? 0.8 : 0, sweat: t > ta + 0.25 ? 1 : 0, armR: stuck ? [0.22, 0.62] : undefined, armL: stuck ? [-0.22, 0.6] : undefined, armRK: seg(t, ta, ta + 0.15), armLK: seg(t, ta, ta + 0.15), lookX: stuck ? Math.sin(t * 9 + i) * 0.6 : 0, seed: i * 7 }} />;
    })}
    <Poof p={[0, 3.6, 2.2]} t={t} t0={9.24} s={0.7} color="#ffe08a" />
  </>);
};

/* =================== S3 11.15 – 15.80  "Their AI chips are so hungry that they're draining entire city power grids..." =================== */
const K3: Key[] = [
  { t: 11.0, pos: [6.5, 1.1, 8.5], look: [0.6, 3.0, -2], fov: 56 },
  { t: 13.0, pos: [3.4, 0.9, 8.6], look: [0.8, 3.2, -2], fov: 54 },
  { t: 14.3, pos: [0.5, 1.6, 10.5], look: [0, 3.8, -6], fov: 56 },
  { t: 16.0, pos: [-3.2, 3.2, 14.5], look: [0, 4.6, -12], fov: 58 },
];
const CHOMP = [12.75, 13.95], IDLE = [14.6, 15.25];
const CEO3: V3 = [3.3, 0, 0.7], MOUTH: V3 = [0, 2.45, -1.35];
const AR = { rest: [-0.18, 0.42] as [number, number], crate: [-0.2, 0.13] as [number, number], wind: [-0.04, 0.92] as [number, number], rel: [-0.36, 0.66] as [number, number] };
const throwArm = (t: number): { a: [number, number]; held: number } => {
  for (const c of CHOMP) if (t >= c - 1.3 && t < c - 0.1) {
    const a = pw2([[c - 1.3, AR.rest], [c - 0.95, AR.crate], [c - 0.62, AR.wind], [c - 0.5, AR.rel], [c - 0.1, AR.rest]], t);
    return { a, held: t >= c - 0.95 && t < c - 0.5 ? c : 0 };
  }
  return { a: AR.rest, held: 0 };
};
const chipFace = (mo: number, angry: number) => (c: CanvasRenderingContext2D, W: number, Hh: number) => {
  c.fillStyle = "#1c2a22"; c.fillRect(0, 0, W, Hh);
  c.strokeStyle = "rgba(80,230,140,.35)"; c.lineWidth = 5; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(0, 40 + i * 62); c.lineTo(30 + (i % 3) * 18, 40 + i * 62); c.lineTo(50 + (i % 3) * 18, 60 + i * 62); c.stroke(); c.beginPath(); c.moveTo(W, 60 + i * 58); c.lineTo(W - 34 - (i % 2) * 20, 60 + i * 58); c.stroke(); }
  c.fillStyle = "#4dff9a"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("AI", W / 2, Hh * 0.11);
  for (const s of [-1, 1]) { const ex = W / 2 + s * W * 0.19, ey = Hh * 0.33; c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.ellipse(ex, ey, W * 0.085, Hh * 0.075 * (1 - 0.35 * angry), 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(ex - s * W * 0.015, ey + 4, W * 0.032, 0, 7); c.fill();
    c.lineWidth = 16; c.lineCap = "round"; c.beginPath(); c.moveTo(ex + s * W * 0.11, ey - Hh * (0.1 + 0.03 * angry)); c.lineTo(ex - s * W * 0.07, ey - Hh * (0.07 - 0.02 * angry)); c.stroke(); }
  const mh = Hh * (0.04 + 0.3 * mo), my = Hh * 0.66, mw = W * 0.64;
  c.fillStyle = "#3a0a14"; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.roundRect(W / 2 - mw / 2, my - mh / 2, mw, mh, 26); c.fill();
  if (mo > 0.25) { c.fillStyle = "#ff5a7a"; c.beginPath(); c.ellipse(W / 2, my + mh * 0.32, mw * 0.25, mh * 0.2, 0, 0, 7); c.fill(); }
  c.fillStyle = "#fff"; const tn = 7; for (let i = 0; i < tn; i++) { const x0 = W / 2 - mw / 2 + 14 + i * (mw - 28) / tn, x1 = x0 + (mw - 28) / tn; const th = Math.min(34, mh * 0.45); c.beginPath(); c.moveTo(x0, my - mh / 2); c.lineTo(x1, my - mh / 2); c.lineTo((x0 + x1) / 2, my - mh / 2 + th); c.fill(); c.beginPath(); c.moveTo(x0, my + mh / 2); c.lineTo(x1, my + mh / 2); c.lineTo((x0 + x1) / 2, my + mh / 2 - th); c.fill(); }
  c.beginPath(); c.roundRect(W / 2 - mw / 2, my - mh / 2, mw, mh, 26); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, Hh - 12);
};
const CITY3 = Array.from({ length: 9 }, (_, i) => ({ x: -26 + i * 6.5, h: 9 + ((i * 7) % 5) * 2.2, d: 5 }));
const S3 = ({ t, f }: Ctx) => {
  let mo = 0; for (const c of [...CHOMP, ...IDLE]) { if (t >= c - 0.55 && t < c) mo = Math.max(mo, seg(t, c - 0.55, c - 0.18)); if (t >= c && t < c + 0.45) mo = Math.max(mo, 0.15 * Math.abs(Math.sin((t - c) * 22)) * (1 - (t - c) / 0.45)); }
  const arm = throwArm(t);
  const bats = CHOMP.map((c) => { const tr = c - 0.5; const w0 = toWorld(CEO3, hand(H, AR.rel, 0, false, 0.12), camAt(tr, K3).pos); return t >= tr && t < c ? lob(w0, MOUTH, tr, 0.5, 12, t) : null; });
  const dark = (i: number) => seg(t, 14.05 + i * 0.13, 14.35 + i * 0.13);
  const LP: V3 = [-9, 0, -14], RP: V3 = [9, 0, -14], BP: V3 = [0, 0, -20];
  const wires: [V3, V3, number][] = [[[-26, 8, -40], [LP[0] - 2.8, 8.2, LP[2]], 1.4], [[LP[0] + 2.8, 8.2, LP[2]], [-2.6, 2.2, -2.0], 1.0], [[26, 8, -40], [RP[0] + 2.8, 8.2, RP[2]], 1.4], [[RP[0] - 2.8, 8.2, RP[2]], [2.6, 2.2, -2.0], 1.0], [[0, 9, -40], [BP[0], 8.2, BP[2]], 1.2], [[0, 8.2, BP[2]], [0, 5.6, -2.2], 1.4]];
  const flow = seg(t, 13.3, 14.2) * (1 - 0.6 * seg(t, 15.2, 15.6));
  const ceoMood = t < 13.9 ? "grin" : t < 14.4 ? "smile" : "worry";
  return (<>
    <Cam t={t} keys={K3} />
    <ambientLight intensity={1.1} /><directionalLight position={[4, 8, 6]} intensity={1.0} color="#ffd8b0" /><directionalLight position={[-6, 3, 2]} intensity={0.5} color="#7ab0ff" />
    <SPlane k="sky3" p={[0, 40, -180]} s={[520, 260]} px={[32, 256]} draw={grad("#0c0a2e", "#2a1a5a", "#7a3a7a", "#ff8a5a")} />
    <StarSphere r={150} n={500} o={0.7} />
    <Surface p={[0, 0, -30]} s={[300, 300]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#1f5a4a" b="#1c5244" unit={2.4} />
    {CITY3.map((b, i) => <group key={i}><BlockS p={[b.x, 0, -42]} s={[5.6, b.h, b.d]} color={["#3a2a6a", "#2a3a7a", "#4a2a5a"][i % 3]} seed={i + 5} lit={0.55} />
      <mesh position={[b.x, b.h / 2, -42 + b.d / 2 + 0.06]}><planeGeometry args={[5.6, b.h]} /><meshBasicMaterial color="#05061a" transparent opacity={0.82 * dark(i)} depthWrite={false} /></mesh>
      <GlowS p={[b.x, b.h * 0.5, -38]} r={4.5} color="rgba(255,210,120,1)" o={0.22 * (1 - dark(i))} /></group>)}
    <Pylon p={LP} h={11} /><Pylon p={RP} h={11} /><Pylon p={BP} h={11} />
    {wires.map(([a, b, s], i) => <Wire key={i} a={a} b={b} sag={s} r={0.12} color="#151a30" />)}
    {flow > 0.01 ? wires.flatMap(([a, b, s], i) => Array.from({ length: 5 }, (_, k) => { const u = (t * 0.9 + k / 5 + i * 0.13) % 1; return <GlowS key={i + "-" + k} p={wirePt(a, b, s, u)} r={0.45} color="rgba(255,226,90,1)" o={flow * 0.95} />; })) : null}
    {/* the hungry chip */}
    <Box p={[0, 0.25, -2]} s={[7, 0.5, 3]} color="#1f7a4a" />
    <SPlane k="pcb" p={[0, 0.51, -2]} rot={[-PI / 2, 0, 0]} s={[6.8, 2.8]} px={[340, 140]} draw={(c, W, Hh) => { c.fillStyle = "#1f7a4a"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "#ffc23a"; c.lineWidth = 4; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 30, 0); c.lineTo(i * 30 + 10, Hh * 0.4); c.lineTo(i * 30 + 10, Hh); c.stroke(); } }} />
    <Box p={[0, 3.1, -2]} s={[5, 5, 0.9]} color="#1c2a22" />
    {Array.from({ length: 6 }, (_, i) => [-1, 1].map((s) => <Box key={i + "p" + s} p={[s * 2.75, 1.2 + i * 0.75, -2]} s={[0.5, 0.16, 0.35]} color="#d8b24a" line={2} />))}
    {Array.from({ length: 6 }, (_, i) => <Box key={"t" + i} p={[-1.9 + i * 0.76, 5.85, -2]} s={[0.16, 0.5, 0.35]} color="#d8b24a" line={2} />)}
    <CanvasPlane p={[0, 3.1, -1.53]} s={[4.6, 4.6]} px={[460, 460]} draw={chipFace(mo, t > 12.4 ? 1 : 0.4)} />
    <GlowS p={[0, 3.1, -1.2]} r={4} color="rgba(77,255,154,1)" o={0.18 + 0.12 * flow} />
    {/* dressing */}
    <group position={[2.45, 0, 1.1]}><Box p={[0, 0.25, 0]} s={[0.85, 0.5, 0.65]} color="#8a5a32" />{[-0.22, 0, 0.22].map((x) => <Cyl key={x} p={[x, 0.62, 0]} rt={0.12} h={0.36} color="#31d46a" line={2} />)}</group>
    {[[-5.5, 1.8], [5.8, -1.0], [-6.5, -5]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cyl p={[0, 0.7, 0]} rt={0.7} h={1.4} rot={[PI / 2, 0, 0]} color="#c08a4a" /><Cyl p={[0, 0.7, 0]} rt={0.35} h={1.45} rot={[PI / 2, 0, 0]} color="#151a30" line={2} /></group>)}
    <Tree p={[-8, 0, -6]} s={1.2} leaf="#2a7a5a" /><Tree p={[8.5, 0, -7]} s={1.3} leaf="#2f8a5a" /><Tree p={[-12, 0, -10]} s={1.1} leaf="#2a6a5a" />
    <group position={[-4.6, 0, 0.6]}><Cyl p={[0, 0.8, 0]} rt={0.06} h={1.6} color="#2b3350" line={2} /><SPlane k="danger3" p={[0, 1.6, 0.05]} s={[1.3, 0.9]} px={[160, 110]} draw={label("FEED\nME!", "#ffd23a", "#111", 40)} /></group>
    <StreetLamp p={[5.6, 0, -3.5]} flip on={1} />
    {bats.map((b, i) => b ? <Cyl key={i} p={b} rt={0.14} h={0.42} rot={[0, 0, (t - CHOMP[i]) * 9]} color="#31d46a" line={2} /> : null)}
    {/* the CEO feeding it */}
    <Person p={CEO3} h={H} look={ceoB} f={f} pose={{ mood: ceoMood, armL: arm.a, armLK: 1, lookX: t < 14.3 ? -1 : 0.6, sweat: t > 14.5 ? 1 : 0, squash: t > CHOMP[0] - 0.55 && t < CHOMP[0] - 0.45 ? -0.06 : 0 }} />
    {arm.held ? <FaceGroup p={CEO3}><Cyl p={hand(H, arm.a, 0, false, 0.14)} rt={0.14} h={0.42} color="#31d46a" line={2} /></FaceGroup> : null}
  </>);
};

/* =================== S4 15.80 – 17.50  "buying up old nuclear plants..." =================== */
const K4: Key[] = [{ t: 15.6, pos: [3.0, 1.0, 6.4], look: [-0.4, 4.4, -7], fov: 58 }, { t: 17.7, pos: [2.2, 1.3, 5.3], look: [-0.2, 3.4, -6], fov: 54 }];
const CEO4: V3 = [1.75, 0, -3.0], SLAP = 17.15;
const trefoil = (c: CanvasRenderingContext2D, W: number, Hh: number) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, Hh); c.fillStyle = INK; c.beginPath(); c.arc(W / 2, Hh / 2, W * 0.07, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 - PI / 2; c.beginPath(); c.moveTo(W / 2, Hh / 2); c.arc(W / 2, Hh / 2, W * 0.38, a - 0.5, a + 0.5); c.closePath(); c.fill(); } c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(W / 2, Hh / 2, W * 0.12, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(W / 2, Hh / 2, W * 0.07, 0, 7); c.fill(); };
const S4 = ({ t, f }: Ctx) => {
  const armL = pw2([[15.6, [-0.15, 0.42]], [16.85, [-0.08, 0.9]], [SLAP, [-0.37, 0.64]], [17.6, [-0.37, 0.62]]], t);
  const on = t >= SLAP, pop = on ? lerp(1.35, 1, Easing.out(Easing.back(2.5))(seg(t, SLAP, SLAP + 0.22, Easing.linear))) : 1;
  return (<>
    <Cam t={t} keys={K4} fovKick={[SLAP + 0.02]} impacts={[[SLAP, 0.02]]} />
    <Lights warm="#ffe0a8" />
    <SPlane k="sky4" p={[0, 40, -180]} s={[520, 260]} px={[32, 256]} draw={grad("#3f8fff", "#8fc8ff", "#ffe2a8")} />
    <Cloud p={[-14, 22, -60]} s={2.2} /><Cloud p={[16, 26, -70]} s={2.6} />
    <Surface p={[0, 0, -30]} s={[200, 200]} rot={[-PI / 2, 0, 0]} kind="tile" a="#b8a06a" b="#ab935e" unit={1.8} />
    <CoolingTower p={[-4.5, 0, -15]} s={1.15} t={t} /><CoolingTower p={[5.5, 0, -21]} s={1.0} t={t + 1.7} color="#bfc5d2" />
    <group position={[10.5, 0, -12]}><Cyl p={[0, 2, 0]} rt={3} h={4} color="#d8dde8" /><Ball p={[0, 4, 0]} r={3} s={[1, 0.8, 1]} color="#e8eef8" /></group>
    <Pylon p={[-12, 0, -22]} h={11} /><Wire a={[-14.8, 8.3, -22]} b={[-6, 6, -15]} sag={0.8} r={0.05} />
    {/* chain-link fence */}
    <SPlane k="chain" p={[0, 1.6, -4.2]} s={[20, 3.2]} px={[800, 128]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = "#5a6478"; c.lineWidth = 2.5; for (let x = -Hh; x < W + Hh; x += 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + Hh, Hh); c.stroke(); c.beginPath(); c.moveTo(x + Hh, 0); c.lineTo(x, Hh); c.stroke(); } }} />
    {[-9, -6, -3, 3, 6, 9].map((x) => <Cyl key={x} p={[x, 1.7, -4.2]} rt={0.07} h={3.4} color="#5a6478" line={2} />)}
    <Wire a={[-10, 3.3, -4.2]} b={[10, 3.3, -4.2]} sag={0.1} r={0.03} color="#5a6478" />
    <SPlane k="forsale" p={[0, 2.3, -4.08]} s={[2.6, 1.5]} px={[260, 150]} draw={label("FOR\nSALE", "#ffffff", "#1d4fa0", 52)} />
    {on ? <SPlane k="sold" p={[0.05, 2.3, -4.0]} rot={[0, 0, 0.22]} s={[2.9 * pop, 1.05 * pop]} px={[290, 105]} draw={label("SOLD!", "#e5233a", "#ffffff", 84)} /> : null}
    <SPlane k="tref" p={[-6, 2.3, -4.1]} s={[1.1, 1.1]} px={[128, 128]} draw={trefoil} />
    {[[-3.2, -2.4], [-2.4, -2.9], [-3.8, -3.2], [4.2, -2.6]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cyl p={[0, 0.6, 0]} rt={0.45} h={1.2} color="#ffc23a" /><SPlane k="tref" p={[0, 0.62, 0.46]} s={[0.55, 0.55]} px={[128, 128]} draw={trefoil} /></group>)}
    <Tree p={[-8, 0, -8]} s={1.1} /><Tree p={[8, 0, -7]} s={1.2} leaf="#2f9e5a" />
    <Truck p={[-8.5, 0, -1.5]} yaw={0.4} color="#ffc23a" label="URANIUM" sub="OLD PLANT" />
    {/* the buyer */}
    <Person p={CEO4} h={H} look={ceoC} f={f} pose={{ mood: on ? "laugh" : "smirk", armL, armLK: 1, armR: [0.24, 0.36], squash: t > SLAP - 0.05 && t < SLAP + 0.1 ? 0.08 : 0, lookX: -0.7 }} />
    <FaceGroup p={CEO4}>
      <group position={hand(H, [0.24, 0.36], 0, false, 0.12)}><Ball p={[0, -0.42, 0]} r={0.42} color="#3fae5a" /><SPlane k="dollar" p={[0, -0.42, 0.43]} s={[0.5, 0.5]} px={[64, 64]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.font = "900 54px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", W / 2, Hh / 2 + 3); }} /></group>
      {!on ? <SPlane k="sold" p={[...hand(H, armL, 0, false, 0.2)].map((v, i) => i === 1 ? v - 0.05 : v) as V3} rot={[0, 0, 0.22]} s={[1.3, 0.47]} px={[290, 105]} draw={label("SOLD!", "#e5233a", "#ffffff", 84)} /> : null}
    </FaceGroup>
  </>);
};

/* =================== S5 17.50 – 22.20  "and burning through millions of gallons of water just to keep their servers from melting." =================== */
const K5: Key[] = [
  { t: 17.3, pos: [-0.8, 2.4, 7], look: [0.4, 2.2, -4], fov: 56 },
  { t: 19.5, pos: [-0.6, 2.3, 4.6], look: [0.0, 2.5, -6], fov: 54 },
  { t: 21.0, pos: [-1.4, 2.4, 3.8], look: [1.6, 2.1, -4], fov: 52 },
  { t: 22.4, pos: [-1.2, 2.3, 2.9], look: [2.1, 2.0, -4], fov: 50 },
];
const ROWZ = [-1.5, -4, -6.5, -9];
const TECH5: V3 = [0.55, 0, -2.8];
const S5 = ({ t, f }: Ctx) => {
  const lvl = lerp(1, 0.1, seg(t, 18.3, 21.3, Easing.inOut(Easing.quad)));
  const gal = Math.floor(lerp(0, 4800000, seg(t, 18.45, 20.3, Easing.out(Easing.quad))));
  const melt = seg(t, 21.0, 22.15, Easing.inOut(Easing.quad));
  const camT = camAt(t, K5).pos, noz = toWorld(TECH5, hand(H, [0.3, 0.46], 0, false, 0.2), camT);
  const shock = t > 21.68;
  return (<>
    <Cam t={t} keys={K5} />
    <ambientLight intensity={1.25} /><directionalLight position={[3, 8, 5]} intensity={1.0} color="#ffd2b0" /><directionalLight position={[-5, 3, 2]} intensity={0.55} color="#8ac8ff" />
    <Surface p={[0, 0, -4]} s={[12, 20]} rot={[-PI / 2, 0, 0]} kind="tile" a="#dfe6ef" b="#c9d3e0" unit={1.1} />
    <Surface p={[0, 4.5, -11]} s={[12, 9]} kind="plain" a="#2a3350" b="#2a3350" />
    <Surface p={[-6, 4.5, -4]} s={[20, 9]} rot={[0, PI / 2, 0]} kind="brick" a="#3a4266" b="#343c5e" unit={1.4} />
    <Surface p={[6, 4.5, -4]} s={[20, 9]} rot={[0, -PI / 2, 0]} kind="brick" a="#3a4266" b="#343c5e" unit={1.4} />
    <CanvasPlane p={[0.8, 6.0, -10.9]} s={[5.4, 1.7]} px={[540, 170]} frame="#2b3350" draw={(c, W, Hh) => { c.fillStyle = "#0e1630"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#7fd8ff"; c.font = "900 40px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("WATER USED", W / 2, 34); c.fillStyle = "#fff"; c.font = "900 76px Inter, Arial"; c.fillText(gal.toLocaleString("en-US") + " GAL", W / 2, 112); }} />
    {ROWZ.map((z, i) => [-1, 1].map((s) => <ServerRack key={i + "," + s} p={[s * 2.6, 0, z]} rotY={-s * PI / 2} t={t} heat={0.55 + 0.35 * Math.sin(i + s) + (s > 0 && i === 1 ? 0.4 : 0)} melt={s > 0 && i === 1 ? melt : 0} seed={i * 2 + s} led={i % 2 ? "#5fd8ff" : "#4dff9a"} />))}
    {/* pipes + sprinklers */}
    {[-2.6, 2.6].map((x) => <Cyl key={x} p={[x, 4.6, -5]} rt={0.14} h={11} rot={[PI / 2, 0, 0]} color="#c9ced8" line={2} />)}
    <Cyl p={[-4.1, 4.6, -8.6]} rt={0.14} h={3} rot={[0, 0, PI / 2]} color="#c9ced8" line={2} />
    {ROWZ.flatMap((z, i) => [-2.6, 2.6].flatMap((x) => Array.from({ length: 4 }, (_, k) => { const u = (t * 1.6 + k / 4 + i * 0.3) % 1; return <GlowS key={`${x}${z}${k}`} p={[x + Math.sin(k * 2.3) * 0.4, 4.4 - u * 1.6, z + Math.cos(k * 1.7) * 0.3]} r={0.09} color="rgba(120,210,255,1)" o={0.9 * (1 - u)} />; })))}
    {ROWZ.flatMap((z, i) => [-1, 1].map((s) => { const u = (t * 0.5 + i * 0.27 + (s > 0 ? 0.5 : 0)) % 1; return <GlowS key={"st" + i + s} p={[s * 2.4, 2.7 + u * 1.8, z]} r={0.5 + u * 0.7} color="rgba(255,255,255,1)" o={0.35 * (1 - u)} />; }))}
    <WaterTank p={[-4.4, 0, -8.6]} level={lvl} r={1.3} h={4.2} />
    <Cabinet p={[4.6, 0, -10.2]} color="#5a6478" /><Plant p={[-5.2, 0, -1.5]} s={0.9} />
    <group position={[-4.8, 0, -4.8]}><Box p={[0, 0.5, 0]} s={[0.8, 1.0, 0.8]} color="#e5233a" /><SPlane k="fire" p={[0, 0.6, 0.41]} s={[0.6, 0.4]} px={[96, 64]} draw={label("FIRE", "#e5233a", "#fff", 30, false)} /></group>
    <SPlane k="hot" p={[-5.9, 3.2, -3]} rot={[0, PI / 2, 0]} s={[2.4, 1.0]} px={[240, 100]} draw={label("⚠ HOT", "#ffd23a", "#111", 54)} />
    {/* hose: tank -> floor -> hand; spray arcs onto the hot rack */}
    <Wire a={[-3.4, 0.4, -7.8]} b={[TECH5[0] - 0.3, 0.06, TECH5[2] + 0.2]} sag={-0.02} r={0.08} color="#2f8c5a" />
    <Wire a={[TECH5[0] - 0.3, 0.06, TECH5[2] + 0.2]} b={noz} sag={0.15} r={0.08} color="#2f8c5a" />
    {Array.from({ length: 14 }, (_, k) => { const u = (t * 2.2 + k / 14) % 1; const tg: V3 = [2.05, 2.0 + Math.sin(k * 1.9) * 0.5, -4 + Math.cos(k * 2.7) * 0.35]; return <GlowS key={"w" + k} p={[lerp(noz[0], tg[0], u), lerp(noz[1], tg[1], u) + Math.sin(u * PI) * 0.6, lerp(noz[2], tg[2], u)]} r={0.12} color="rgba(120,210,255,1)" o={0.95} />; })}
    <Person p={TECH5} h={H} look={tech} f={f} pose={{ mood: shock ? "shock" : t > 19.8 ? "gulp" : "worry", armR: [0.3, 0.46], armRK: 1, armL: [0.12, 0.42], armLK: 1, lookX: 1, sweat: 1, nerv: t > 20.5 ? 0.75 : 0.3, squash: shock && t < 21.85 ? -0.08 : 0 }} />
    <FaceGroup p={TECH5}><Box p={hand(H, [0.3, 0.46], 0, false, 0.2)} s={[0.34, 0.12, 0.12]} rot={[0, 0, 0.3]} color="#2b3350" line={2} /></FaceGroup>
  </>);
};

/* =================== S6 22.20 – 25.10  "On Earth, the AI race is hitting a wall." =================== */
const WX = 9, VR = 4.0, XH = WX - 0.5;
const RUN6 = [{ look: ceoA, z: 1.1, th: 24.59 }, { look: ceoB, z: 0, th: 24.68 }, { look: ceoC, z: -1.1, th: 24.76 }];
const rx6 = (t: number, th: number) => t < th ? XH - VR * (th - t) : XH - 1.1 * Easing.out(Easing.cubic)(seg(t, th, th + 0.5, Easing.linear));
const K6: Key[] = Array.from({ length: 19 }, (_, i) => { const tt = 22.0 + i * 0.2; const L = Math.min(XH, rx6(tt, RUN6[0].th)); return { t: tt, pos: [L - 3.4, 2.5, 6.6] as V3, look: [L + 2.4, 2.0, -0.3] as V3, fov: 56 }; });
const S6 = ({ t, f }: Ctx) => (<>
  <Cam t={t} keys={K6} impacts={[[24.59, 0.07]]} />
  <Lights warm="#fff0c8" />
  <SPlane k="sky6" p={[0, 40, -180]} s={[520, 260]} px={[32, 256]} draw={grad("#3f8fff", "#9fd0ff", "#e8f6ff")} />
  <Cloud p={[-6, 20, -70]} s={2.4} /><Cloud p={[20, 24, -80]} s={2.8} /><Cloud p={[40, 18, -60]} s={2} />
  <Surface p={[0, -0.01, -20]} s={[200, 200]} rot={[-PI / 2, 0, 0]} kind="tile" a="#4fb860" b="#46aa58" unit={2.4} />
  <SPlane k="track" p={[-6, 0.01, 0]} rot={[-PI / 2, 0, 0]} s={[40, 4.4]} px={[1600, 176]} draw={(c, W, Hh) => { c.fillStyle = "#c8543a"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#fff"; for (const y of [0.02, 0.33, 0.66, 0.98]) c.fillRect(0, y * Hh - 3, W, 6); }} />
  {/* stands + crowd */}
  {[0, 1, 2].map((r) => <Box key={r} p={[0, 0.6 + r * 1.2, -7 - r * 1.4]} s={[44, 1.2 + r * 2.4, 1.4]} color={["#5a6aa8", "#4a5a98", "#3a4a88"][r]} line={3} />)}
  <SPlane k="crowd6" p={[0, 4.2, -9.75]} s={[44, 3.2]} px={[1100, 80]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); const cols = ["#e5233a", "#ffc23a", "#2f8cff", "#2fd46a", "#ff7a29", "#fff"]; for (let x = 6; x < W; x += 13) for (let r = 0; r < 3; r++) { c.fillStyle = cols[(x / 13 + r * 3) % 6 | 0]; c.beginPath(); c.arc(x + r * 5, 14 + r * 24, 7, 0, 7); c.fill(); } }} />
  {/* start banner */}
  {[-2.6, 2.6].map((z) => <Cyl key={z} p={[-4, 2.4, z]} rt={0.1} h={4.8} color="#2b3350" line={2} />)}
  <SPlane k="race6" p={[-4, 4.4, 0]} rot={[0, PI / 2, 0]} s={[5.4, 1.1]} px={[540, 110]} draw={label("AI RACE", "#2f55d8", "#fff", 76)} />
  {/* the wall */}
  <Box p={[WX + 0.5, 3, 0]} s={[1, 6, 12]} color="#a8503a" />
  <Surface p={[WX - 0.01, 3, 0]} s={[12, 6]} rot={[0, -PI / 2, 0]} kind="brick" a="#c0604a" b="#b0563f" unit={1.2} />
  <SPlane k="plimit" p={[WX - 0.03, 4.4, 0]} rot={[0, -PI / 2, 0]} s={[6.4, 1.4]} px={[640, 140]} draw={label("POWER LIMIT", "#ffd23a", "#111", 88)} />
  <SPlane k="stripe6" p={[WX - 0.03, 0.4, 0]} rot={[0, -PI / 2, 0]} s={[12, 0.5]} px={[480, 20]} draw={(c, W, Hh) => { for (let x = -20; x < W; x += 40) { c.fillStyle = "#ffd23a"; c.fillRect(x, 0, 20, Hh); c.fillStyle = "#111"; c.fillRect(x + 20, 0, 20, Hh); } }} />
  {RUN6.map((r, i) => t > r.th ? <SPlane key={"cr" + i} k="crack" p={[WX - 0.04, 2.0, r.z]} rot={[0, -PI / 2, 0]} s={[1.6, 2.2]} px={[128, 176]} o={seg(t, r.th, r.th + 0.08)} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = INK; c.lineWidth = 6; for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2; c.beginPath(); c.moveTo(W / 2, Hh / 2); c.lineTo(W / 2 + Math.cos(a) * 30, Hh / 2 + Math.sin(a) * 30); c.lineTo(W / 2 + Math.cos(a + 0.3) * 60, Hh / 2 + Math.sin(a + 0.3) * 80); c.stroke(); } }} /> : null)}
  {Array.from({ length: 6 }, (_, k) => { const tb = 24.6 + k * 0.03; const d = drop([WX - 0.2, 5.6 - (k % 3) * 0.6, -1.6 + k * 0.65], [-1.2 - (k % 2), 1.2, 0.3 * Math.sin(k)], 18, 0.12, t - tb); return t > tb ? <Box key={"br" + k} p={d.p} s={[0.42, 0.22, 0.22]} rot={[0, k, d.landed ? 0 : (t - tb) * 9]} color="#c0604a" line={2} /> : null; })}
  <Bench p={[-8, 0, -4.2]} /><Bin p={[2, 0, -4.4]} color="#2f55d8" /><StreetLamp p={[4, 0, -4.6]} on={0} /><Plant p={[-1, 0, -4.5]} s={0.8} />
  {RUN6.map((r, i) => {
    const x = rx6(t, r.th), hit = t >= r.th, a = hit ? t - r.th : 0;
    const air = hit && a < 0.45 ? Math.sin(PI * a / 0.45) * 0.35 : 0, sq = hit ? (a < 0.12 ? 0.28 * (1 - a / 0.12) : a > 0.45 && a < 0.6 ? -0.15 : 0) : 0;
    const p: V3 = [x, air, r.z];
    return <React.Fragment key={i}>
      <Person p={p} sy={0} h={H} look={r.look} f={f} pose={{ mood: !hit ? (i === 1 ? "focus" : "grin") : a < 0.5 ? "shock" : "gulp", walk: x * WALK, speed: hit ? 0 : 1, squash: sq, air: air > 0 ? 1 : 0, tilt: hit ? -0.25 * seg(t, r.th, r.th + 0.3) : 0.06, nerv: hit ? 0.6 : 0, sweat: hit ? 1 : 0, lookX: hit ? Math.sin(t * 7 + i) : 1, seed: i * 5 }} />
      {hit && a > 0.35 ? Array.from({ length: 3 }, (_, k) => { const ang = t * 6 + k * 2.1; return <SPlane key={k} k="dzstar" p={[x + Math.cos(ang) * 0.55, 3.55 + Math.sin(ang) * 0.12, r.z + Math.sin(ang) * 0.35]} s={[0.28, 0.28]} px={[64, 64]} face draw={(c, W, Hh) => { c.fillStyle = "#ffd23a"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (let q = 0; q < 10; q++) { const aa = q * PI / 5 - PI / 2, rr = q % 2 ? W * 0.2 : W * 0.46; c.lineTo(W / 2 + Math.cos(aa) * rr, Hh / 2 + Math.sin(aa) * rr); } c.closePath(); c.fill(); c.stroke(); }} />; }) : null}
      <Poof p={[XH + 0.2, 2.2, r.z]} t={t} t0={r.th} s={0.5} color="#ffe08a" />
    </React.Fragment>;
  })}
</>);

/* =================== S7a 25.10 – 27.95  "You see, the second you launch those servers into orbit," =================== */
const K7a: Key[] = [
  { t: 25.0, pos: [5.2, 2.3, 9.8], look: [1.2, 3.4, -1.5], fov: 56 },
  { t: 26.6, pos: [4.4, 2.1, 8.6], look: [1.0, 3.6, -1.8], fov: 56 },
  { t: 27.4, pos: [3.6, 2.6, 10.5], look: [0.2, 8.5, -3], fov: 58 },
  { t: 28.2, pos: [3.0, 3.5, 11.5], look: [0, 14, -3], fov: 58 },
];
const LIFT = 26.75, ENG7: V3 = [3.4, 0, 1.8];
const S7a = ({ t, f }: Ctx) => {
  const ry = t < LIFT ? 0 : 0.5 * 14 * (t - LIFT) ** 2;
  const flame = seg(t, 26.45, 26.75) * (t < LIFT ? 0.6 : 1);
  const armL = pw2([[25.0, [-0.1, 0.42]], [26.15, [-0.1, 0.42]], [26.35, [-0.17, 0.36]], [26.45, [-0.17, 0.31]], [26.65, [-0.17, 0.36]], [26.9, [-0.12, 0.45]]], t);
  const cheer = t > 27.05, cd = t < 25.55 ? "3" : t < 25.95 ? "2" : t < 26.35 ? "1" : "LIFT OFF";
  const press = t > 26.4 && t < 26.55;
  return (<>
    <Cam t={t} keys={K7a} impacts={[[LIFT, 0.015]]} quake={t > 26.5 && t < 27.6 ? 0.008 * (1 - seg(t, 27.0, 27.6)) : 0} />
    <Lights warm="#ffcf9a" />
    <SPlane k="sky7" p={[0, 70, -180]} s={[520, 320]} px={[32, 256]} draw={grad("#0b1240", "#2a3f9a", "#7a7ad8", "#ffb07a")} />
    <StarSphere r={150} n={400} o={0.5} />
    <Surface p={[0, 0, -40]} s={[300, 300]} rot={[-PI / 2, 0, 0]} kind="tile" a="#8a8f9c" b="#80859a" unit={2} />
    <mesh position={[0, 0.02, -60]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[300, 50]} /><meshBasicMaterial color="#2f6ac8" /></mesh>
    <Box p={[0, 0.3, -3]} s={[5, 0.6, 5]} color="#5a6478" /><Box p={[0, 0.05, -3]} s={[2.0, 0.12, 6]} color="#2b3350" line={2} />
    {/* gantry */}
    <group position={[-2.6, 0, -3]}>
      {[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, z], i) => <Box key={i} p={[x, 6, z]} s={[0.14, 12, 0.14]} color="#e5483f" line={2} />)}
      {Array.from({ length: 10 }, (_, k) => <Box key={k} p={[0, 0.8 + k * 1.15, 0]} s={[1.1, 0.1, 1.1]} color="#e5483f" line={2} />)}
      <group position={[0.5, 8.5, 0]} rotation={[0, seg(t, 25.9, 26.4) * 1.2, 0]}><Box p={[0.9, 0, 0]} s={[1.8, 0.25, 0.4]} color="#e5483f" line={2} /></group>
    </group>
    {/* fuel spheres, tower, floods */}
    {[[-8, -10], [-11, -8]].map(([x, z], i) => <group key={i} position={[x, 0, z]}>{[-0.8, 0.8].map((q) => <Cyl key={q} p={[q, 1, 0]} rt={0.08} h={2} color="#2b3350" line={2} />)}<Ball p={[0, 3, 0]} r={1.6} color="#f4f6fb" /></group>)}
    <WaterTank p={[9, 0, -12]} level={0.8} r={1.4} h={3.4} text="H2O" />
    <StreetLamp p={[-5.2, 0, 1.2]} on={1} h={6} /><StreetLamp p={[6.4, 0, -2]} flip on={1} h={6} />
    <Barrier p={[-3.2, 0, 3.2]} /><Barrier p={[0.4, 0, 3.6]} />
    <group position={[-5.5, 0, -4]}><Cyl p={[0, 2.4, 0]} rt={0.1} h={4.8} color="#2b3350" line={2} />
      <CanvasPlane p={[0, 5.2, 0.1]} s={[3.2, 1.5]} px={[320, 150]} frame="#2b3350" draw={(c, W, Hh) => { c.fillStyle = "#0e1630"; c.fillRect(0, 0, W, Hh); c.fillStyle = cd === "LIFT OFF" ? "#31d46a" : "#ff3b3b"; c.font = `900 ${cd.length > 1 ? 66 : 110}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(cd, W / 2, Hh / 2 + 4); }} /></group>
    {/* smoke */}
    {Array.from({ length: 12 }, (_, i) => { const a0 = 26.5 + i * 0.04, age = t - a0; if (age < 0) return null; const ang = i * 2.39, rr = 1.2 + age * 2.6; return <Ball key={i} p={[Math.cos(ang) * rr, 0.7 + age * 0.4, -3 + Math.sin(ang) * rr * 0.6]} r={Math.min(2.2, 0.5 + age * 1.2)} color="#f4f2ea" ink={0.05} />; })}
    <Rocket p={[0, 0.6 + ry, -3]} t={t} flame={flame} text="AI-1" />
    <GlowS p={[0, 0.8 + ry, -2.6]} r={3.5 * flame} color="rgba(255,170,70,1)" o={0.7} />
    {/* console + engineer */}
    <Box p={[3.0, 0.55, 2.4]} s={[1.6, 1.1, 0.8]} color="#2b3350" />
    <SPlane k="cons7" p={[3.0, 0.6, 2.81]} s={[1.3, 0.6]} px={[130, 60]} draw={cell("#0e1630", "#4dff9a", 5)} />
    <Cyl p={[2.75, 1.15 - (press ? 0.04 : 0), 2.4]} rt={0.16} h={0.12} color="#ff3b3b" line={2} />
    <Person p={[ENG7[0], cheer ? Math.max(0, Math.sin((t - 27.05) * 9)) * 0.25 : 0, ENG7[2]]} sy={0} h={H} look={eng} f={f} pose={{ mood: cheer ? "laugh" : t > 26.45 ? "grin" : "focus", armL, armLK: cheer ? 0 : 1, arms: cheer ? "up" : undefined, armK: seg(t, 27.05, 27.25), lookX: t < 26.8 ? -1 : 0, squash: press ? -0.05 : 0 }} />
  </>);
};

/* =================== S7b 27.95 – 30.00  "the rules completely change." =================== */
const rx7 = (t: number) => -7 + 0.4 * (t - 27.95);
const K7b: Key[] = [{ t: 27.7, pos: [1.1, 6.3, 8.2], look: [-0.1, 5.4, 0], fov: 48 }, { t: 29.3, pos: [1.4, 6.3, 8.6], look: [0.5, 5.4, 0], fov: 48 }, { t: 30.3, pos: [2.0, 6.6, 11], look: [0.9, 5.4, 0], fov: 48 }];
const S7b = ({ t, f }: Ctx) => {
  const fair = seg(t, 28.55, 29.15, Easing.inOut(Easing.cubic)), wing = seg(t, 29.3, 29.8, Easing.out(Easing.back(1.6)));
  void f;
  return (<>
    <Cam t={t} keys={K7b} />
    <ambientLight intensity={1.2} /><directionalLight position={[-6, 6, 6]} intensity={1.3} color="#fff4e0" />
    <StarSphere r={150} n={900} /><StarSphere r={150} n={120} size={3.6} o={0.85} />
    <Sun p={[-40, 30, -90]} r={4.5} t={t} />
    <Earth p={[0, -56, -30]} r={52} rotY={1.2 + t * 0.01} />
    <Rocket p={[rx7(t), -6, 0]} rot={[0, 0, -0.55]} s={1.6} t={t} flame={0.45} fairing={fair} text="AI-1">
      <ServerRack p={[0, 7.75, 0]} t={t} w={0.9} h={1.15} d={0.8} led="#5fd8ff" />
      {[-1, 1].map((s) => <SolarWing key={s} p={[s * 0.45, 8.35, 0]} w={1.3} h={0.8} unfold={wing} dir={s as 1 | -1} />)}
    </Rocket>
    <Poof p={[0.2, 5.6, 0.5]} t={t} t0={29.33} s={0.6} color="#9fe0ff" />
  </>);
};

/* =================== S8 30.00 – 33.30  "In the right orbit, there are no clouds and no nighttime," =================== */
const EC8: V3 = [0, -46, -14];
const K8: Key[] = [
  { t: 29.8, pos: [3.5, 5.5, 9], look: [0.5, -4.5, -8], fov: 56 },
  { t: 31.7, pos: [2.5, 3.2, 9.5], look: [0.3, 1.2, -1], fov: 54 },
  { t: 33.6, pos: [-2.6, 3.0, 9.8], look: [0, 1.4, -1], fov: 52 },
];
const CLOUDS8: [number, number][] = [[0.05, 0.02], [0.12, -0.08], [-0.02, 0.1], [0.2, 0.05], [0.08, 0.16], [0.16, -0.18], [-0.08, -0.06], [0.26, -0.02], [0.02, -0.16], [0.22, 0.2], [-0.1, 0.18], [0.3, 0.12]];
const AST8: V3 = [1.1, 0.15, 0.95];
const S8 = ({ t, f }: Ctx) => {
  const night = lerp(-0.75, 0.18, seg(t, 31.4, 33.6, Easing.inOut(Easing.quad)));
  const armL = seg(t, 32.45, 32.75) > 0 ? ([-0.3, 0.88] as [number, number]) : undefined;
  return (<>
    <Cam t={t} keys={K8} />
    <ambientLight intensity={1.2} /><directionalLight position={[-6, 5, 4]} intensity={1.3} color="#fff4e0" />
    <StarSphere r={150} n={900} /><StarSphere r={150} n={120} size={3.6} o={0.85} />
    <Sun p={SUNP} r={3.5} t={t} />
    <Earth p={EC8} r={40} rotY={2 + t * 0.012} night={night} />
    {CLOUDS8.map(([rx, rz], i) => { const q = sph(EC8, 41.3, rx, rz + (t - 30) * 0.004); return <Cloud key={i} p={q.p} s={0.8 + (i % 3) * 0.25} />; })}
    <Station p={[0, 0, 0]} t={t} wings={1} shine={0.15} />
    <Person p={AST8} h={H} look={astro} f={f} pose={{ mood: t < 31.6 ? "smile" : t < 32.4 ? "smirk" : "grin", arms: t > 31.6 && t < 32.4 ? "shrug" : undefined, armK: seg(t, 31.6, 31.8) * (1 - seg(t, 32.25, 32.4)), armL, armLK: seg(t, 32.45, 32.75), lookX: t > 32.4 ? -1 : 0, seed: 3 }} />
  </>);
};

/* =================== S9 33.30 – 39.00  "meaning solar panels can pull nonstop, unfiltered energy straight from the sun, 24/7." =================== */
const K9: Key[] = [
  { t: 33.1, pos: [-7.5, 4.2, 5.5], look: [-8, 4, -8], fov: 56 },
  { t: 35.6, pos: [-3, 3.2, 8.5], look: [-1.6, 2.4, -1.5], fov: 54 },
  { t: 37.6, pos: [1.7, 2.3, 6.2], look: [1.4, 1.7, 0.6], fov: 50 },
  { t: 39.2, pos: [1.9, 2.2, 5.6], look: [1.5, 1.7, 0.6], fov: 48 },
];
const WINGPTS: V3[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => [2.55, -1.35].map((y) => [s * (5.7 + k * 4.4), y, -1.9] as V3)));
const AST9: V3 = [0.35, 0.15, 1.05];
const S9 = ({ t, f }: Ctx) => {
  const spd = t < 34.6 ? 0.25 : 0.25 + 0.6 * seg(t, 34.6, 35.2);
  const lvl = lerp(0.3, 1, seg(t, 34.7, 36.4, Easing.inOut(Easing.quad)));
  const pulse = Math.exp(-Math.abs(t - 35.85) * 4);
  const hrs = 10 + Math.max(0, t - 36.3) * 9;
  const celebrate = t > 37.85;
  return (<>
    <Cam t={t} keys={K9} />
    <ambientLight intensity={1.2} /><directionalLight position={[-6, 5, 4]} intensity={1.3} color="#fff4e0" />
    <StarSphere r={150} n={900} /><StarSphere r={150} n={120} size={3.6} o={0.85} />
    <Sun p={SUNP} r={3.5} t={t} pulse={pulse} />
    <Earth p={[6, -60, -40]} r={40} rotY={2.4 + t * 0.01} />
    <SunStream t={t} from={SUNP} to={WINGPTS} speed={spd} n={40} />
    <Station p={[0, 0, 0]} t={t} wings={1} shine={0.25 + 0.5 * pulse} />
    {/* display on the deck */}
    <Box p={[2.15, 0.65, 0.9]} s={[0.15, 1.0, 0.15]} color="#2b3350" line={2} />
    <BatteryMeter p={[2.15, 1.65, 1.0]} s={[1.7, 1.05]} level={lvl} t={t} title="SOLAR" big={celebrate ? "24/7" : undefined} />
    <ClockFace p={[2.15, 2.62, 1.0]} r={0.36} h={hrs % 12} m={(hrs % 1) * 60} />
    <Person p={AST9} h={H} look={astro} f={f} pose={{ mood: celebrate ? "laugh" : t > 35.7 ? "grin" : "smile", armR: celebrate ? undefined : [0.36, 0.55], armRK: seg(t, 36.5, 36.9), arms: celebrate ? "up" : undefined, armK: seg(t, 37.85, 38.05), lookX: t > 36.4 ? 1 : -1, seed: 3 }} />
  </>);
};

/* =================== S10 39.00 – 46.60  "instead of draining millions of gallons of Earth's drinking water, giant radiator panels vent the heat straight into the void of space." =================== */
const K10: Key[] = [
  { t: 38.8, pos: [3.4, 2.1, 7.8], look: [1.3, 1.8, 0.6], fov: 50 },
  { t: 41.8, pos: [3.0, 2.0, 7.6], look: [1.2, 1.7, 0.5], fov: 50 },
  { t: 43.8, pos: [5.5, 1.0, 14], look: [0, -1.6, -1.5], fov: 54 },
  { t: 46.8, pos: [7.5, -0.5, 18.5], look: [0, -2, -1.5], fov: 56 },
];
const AST10: V3 = [0.9, 0.15, 1.1], GL: V3 = [1.9, 0.15, 0.95], HOSE0: V3 = [-0.5, 0.9, 0.5];
const S10 = ({ t, f }: Ctx) => {
  const arm = pw2([[38.8, [0.12, 0.42]], [39.3, [0.12, 0.42]], [39.6, [0.27, 0.42]], [40.1, [0.3, 0.72]], [40.35, [0.05, 0.95]], [40.7, [0.12, 0.42]]], t);
  const camP = camAt(Math.min(t, 40.4), K10).pos, handW = toWorld(AST10, hand(H, arm, 0, false, 0.1), camP);
  const inGlass: V3 = [GL[0], GL[1] + 1.1, GL[2]];
  const end: V3 = t < 39.6 ? inGlass : t < 40.4 ? handW : (() => { const r = toWorld(AST10, hand(H, [0.05, 0.95], 0, false, 0.1), camAt(40.4, K10).pos); const q = t - 40.4; return [r[0] - 1.4 * q, r[1] + 0.9 * q, r[2] - 1.8 * q] as V3; })();
  const rad = seg(t, 42.6, 43.7, Easing.out(Easing.back(1.3))), heat = seg(t, 44.1, 44.6) * (1 - 0.5 * seg(t, 45.8, 46.6)), coreHot = 0.8 * (1 - seg(t, 44.6, 45.8));
  const shake = t > 40.7 && t < 41.6 ? Math.sin((t - 40.7) * 22) * 0.1 : 0;
  return (<>
    <Cam t={t} keys={K10} />
    <ambientLight intensity={1.2} /><directionalLight position={[-6, 5, 4]} intensity={1.3} color="#fff4e0" />
    <StarSphere r={150} n={900} /><StarSphere r={150} n={120} size={3.6} o={0.85} />
    <Sun p={SUNP} r={3.5} t={t} />
    <Earth p={[-10, -62, -70]} r={40} rotY={3 + t * 0.01} />
    <Station p={[0, 0, 0]} t={t} wings={1} rad={rad} heat={heat} coreHot={coreHot} />
    {[-1, 1].map((s) => <HeatRings key={s} p={[s * 1.55, -3.1, -1.4]} t={t} t0={44.45} s={[1.6, 3.0]} drift={-2.4} n={5} period={0.42} />)}
    {[-1, 1].map((s) => <HeatRings key={"f" + s} p={[s * 1.55, -3.1, -1.3]} t={t} t0={44.65} s={[1.6, 3.0]} drift={2.0} n={5} period={0.42} o={0.45} />)}
    {/* Earth's drinking water: a big glass the hose was dipped into */}
    <mesh position={[GL[0], GL[1] + 0.75, GL[2]]} renderOrder={10}><cylinderGeometry args={[0.48, 0.42, 1.5, 28, 1, true]} /><meshBasicMaterial color="#cdefff" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <Cyl p={[GL[0], GL[1] + 0.62, GL[2]]} rt={0.44} rb={0.4} h={1.2} color="#3fa8ff" line={2} />
    <Ring p={[GL[0], GL[1] + 1.5, GL[2]]} r={0.48} tube={0.02} color="#e8f6ff" rot={[PI / 2, 0, 0]} />
    <SPlane k="h2o" p={[GL[0], GL[1] + 0.8, GL[2] + 0.47]} s={[0.7, 0.4]} px={[140, 80]} draw={label("H2O", "#fffaf0", "#1d4fa0", 44)} />
    <Wire a={HOSE0} b={end} sag={0.35} r={0.07} color="#2f8c5a" />
    <Box p={end} s={[0.16, 0.24, 0.16]} color="#2b3350" line={2} />
    <Person p={AST10} h={H} look={astro} f={f} pose={{ mood: t < 40.6 ? "focus" : t < 41.8 ? "smirk" : t < 44.4 ? "grin" : "laugh", armR: arm, armRK: 1, tilt: shake, lookX: t < 40.6 ? 1 : 0, seed: 3, arms: t > 45.5 ? "up" : undefined, armK: seg(t, 45.5, 45.8) }} />
  </>);
};

/* =================== S11 46.60 – 52.10  "With reusable rockets dropping the cost of launches, and satellite networks already circling the globe..." =================== */
const PC: V3 = [0, -7, 0], PY = 0.37, TD = 47.95;
const K11: Key[] = [
  { t: 46.4, pos: [1.8, 2.6, 9.5], look: [0, 5.5, 0], fov: 56 },
  { t: 47.95, pos: [2.0, 2.0, 8.4], look: [0.4, 2.2, 0], fov: 54 },
  { t: 49.3, pos: [2.6, 2.4, 8.6], look: [1.0, 2.2, 0], fov: 52 },
  { t: 51.9, pos: [8, 12, 34], look: [0, -3, 0], fov: 50 },
];
const ORB = [{ r: 11, rot: [0.35, 0, 0.2] as V3, n: 9, sp: 0.35 }, { r: 12.6, rot: [-0.5, 0.6, -0.3] as V3, n: 8, sp: -0.28 }, { r: 14.2, rot: [1.1, 0.2, 0.5] as V3, n: 10, sp: 0.22 }];
const S11 = ({ t, f }: Ctx) => {
  const u = seg(t, 46.4, TD, Easing.linear), by = PY + 14.6 * (1 - u) ** 2 - (t > TD && t < TD + 0.25 ? 0.06 * Math.sin((t - TD) * 12.5) : 0);
  const flame = t < TD ? 0.85 : 0, legs = seg(t, 47.15, 47.6);
  const nD = Math.max(1, 6 - Math.floor(5 * seg(t, 48.05, 48.95, Easing.linear)));
  const cheer = t > 48.0 && t < 49.0;
  return (<>
    <Cam t={t} keys={K11} impacts={[[TD, 0.02]]} />
    <Lights warm="#fff2d8" />
    <StarSphere r={150} n={900} /><StarSphere r={150} n={120} size={3.6} o={0.85} />
    <Sun p={[-30, 20, -60]} r={3.5} t={t} />
    <Earth p={PC} r={7} rotY={t * 0.05} atmo={0.7} />
    {ORB.map((o, i) => <group key={i} rotation={o.rot} position={PC}>
      <Ring p={[0, 0, 0]} r={o.r} tube={0.025} color="#7fb0ff" rot={[PI / 2, 0, 0]} />
      {Array.from({ length: o.n }, (_, k) => { const a = k / o.n * PI * 2 + t * o.sp; return <Satellite key={k} p={[Math.cos(a) * o.r, 0, Math.sin(a) * o.r]} rot={[0, -a, 0]} s={0.75} />; })}
    </group>)}
    {[[-0.35, 0.3], [0.3, -0.4], [-0.25, -0.45], [0.42, 0.25]].map(([rx, rz], i) => { const q = sph(PC, 7, rx, rz); return <group key={i} position={q.p} rotation={q.rot}><Tree p={[0, 0, 0]} s={0.8} /></group>; })}
    <Cyl p={[0, 0.12, 0]} rt={2.7} rb={2.9} h={0.5} color="#5a6478" />
    <SPlane k="padx" p={[0, PY + 0.01, 0]} rot={[-PI / 2, 0, 0]} s={[3.2, 3.2]} px={[160, 160]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = "#ffd23a"; c.lineWidth = 10; c.beginPath(); c.arc(W / 2, Hh / 2, W * 0.42, 0, 7); c.stroke(); c.lineWidth = 16; c.beginPath(); c.moveTo(W * 0.3, Hh * 0.3); c.lineTo(W * 0.7, Hh * 0.7); c.moveTo(W * 0.7, Hh * 0.3); c.lineTo(W * 0.3, Hh * 0.7); c.stroke(); }} />
    <Rocket p={[0, by, -0.2]} rot={[0, 0, t < TD ? 0.1 * (1 - u) * Math.sin(t * 3) : 0]} s={0.55} t={t} flame={flame} legs={legs} booster text="REUSE" />
    {t > TD - 0.1 && t < TD + 1.2 ? Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2, q = t - TD + 0.1; return <Ball key={i} p={[Math.cos(a) * (0.8 + q * 2.2), PY + 0.2 + q * 0.3, -0.2 + Math.sin(a) * (0.8 + q * 2.2) * 0.6]} r={Math.max(0.01, 0.4 * (1 - q / 1.3))} color="#f4f2ea" ink={0.04} />; }) : null}
    {/* cost board */}
    <group position={[2.1, PY, -0.9]}>{[-0.9, 0.9].map((x) => <Cyl key={x} p={[x, 1.0, 0]} rt={0.06} h={2.0} color="#2b3350" line={2} />)}
      <CanvasPlane p={[0, 2.35, 0.05]} s={[2.4, 1.2]} px={[300, 150]} frame="#2b3350" draw={(c, W, Hh) => { c.fillStyle = "#0e1630"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#9fb4ff"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("LAUNCH COST", W / 2, 26); c.fillStyle = nD > 2 ? "#ff3b3b" : "#31d46a"; c.font = "900 76px Inter, Arial"; c.fillText("$".repeat(nD), W / 2, 96); if (t > 48.05) { c.fillStyle = "#31d46a"; c.beginPath(); c.moveTo(W - 34, 120); c.lineTo(W - 52, 92); c.lineTo(W - 16, 92); c.fill(); c.fillRect(W - 40, 60, 12, 34); } }} /></group>
    <Person p={[-1.9, PY, 1.1]} sy={PY} h={H} look={tech} f={f} pose={{ mood: t < TD ? "gulp" : cheer ? "laugh" : "grin", arms: cheer ? "up" : undefined, armK: seg(t, 48.0, 48.2) * (1 - seg(t, 48.85, 49.0)), armR: t > 49.0 ? [0.36, 0.6] : undefined, armRK: seg(t, 49.0, 49.3), lookX: t < TD ? 0.4 : 1, nerv: t < TD ? 0.4 : 0 }} />
  </>);
};

/* =================== S12 52.10 – 54.25  "You don't just build a faster AI." =================== */
const K12: Key[] = [{ t: 51.9, pos: [0.8, 2.5, 5.6], look: [-0.1, 1.9, 0], fov: 50 }, { t: 54.4, pos: [0.1, 2.1, 4.4], look: [-0.4, 1.8, 0], fov: 48 }];
const spd12 = (t: number) => 2 + 10 * seg(t, 52.3, 53.4);
const spin12 = (t: number) => { let a = 0; const n = 40, t0 = 51.9; for (let i = 0; i < n; i++) a += spd12(t0 + (t - t0) * (i + 0.5) / n) * (t - t0) / n; return -a; };
const CEO12: V3 = [0.25, 0, -1.25], WH: V3 = [-0.85, 1.1, 0.45], KNOB: V3 = [0.95, 1.1, 0.45];
const S12 = ({ t, f }: Ctx) => {
  const s = spd12(t), knobK = seg(t, 52.3, 53.4), shrug = t > 53.65;
  const legs = Math.sin(-spin12(t) * 6);
  return (<>
    <Cam t={t} keys={K12} />
    <Lights warm="#ffd8a8" />
    <Surface p={[0, 0, -2]} s={[16, 14]} rot={[-PI / 2, 0, 0]} kind="plank" a="#8a5a32" b="#7a4e2a" unit={1.4} />
    <Surface p={[0, 4.5, -3.2]} s={[16, 9]} kind="wood" a="#b2713d" b="#a2662f" unit={1.6} />
    <SPlane k="peg" p={[-1.2, 3.6, -3.15]} s={[3.6, 2.2]} px={[360, 220]} draw={(c, W, Hh) => { c.fillStyle = "#d9b88a"; c.fillRect(0, 0, W, Hh); c.fillStyle = "rgba(60,30,10,.5)"; for (let x = 12; x < W; x += 20) for (let y = 12; y < Hh; y += 20) { c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); } c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, Hh - 6); c.fillStyle = "#2b3350"; c.fillRect(40, 40, 14, 120); c.fillRect(30, 30, 34, 20); c.fillStyle = "#e5233a"; c.fillRect(110, 50, 70, 24); c.fillRect(170, 40, 14, 100); c.fillStyle = "#2b3350"; c.beginPath(); c.arc(260, 90, 34, 0, 7); c.fill(); c.fillStyle = "#d9b88a"; c.beginPath(); c.arc(260, 90, 18, 0, 7); c.fill(); }} />
    <Shelf p={[3.4, 0, -2.7]} w={2.4} rows={3} seed={4} /><Frame p={[1.4, 4.2, -3.15]} s={[1.3, 1.0]} art={1} />
    <WindowCity p={[-4.8, 3.6, -3.15]} s={[2.2, 2.6]} /><Lamp p={[-3.4, 0, -2.2]} /><Plant p={[4.6, 0, -0.8]} s={0.9} /><Cabinet p={[-4.6, 0, -2.4]} w={1.4} h={1.8} />
    <Desk p={[0, 0, 0.2]} w={3.8} top="#c98a4a" leg="#7a4a2a" />
    <DeskLamp p={[1.5, 1.1, -0.2]} /><Mug p={[1.2, 1.28, 0.6]} color="#2f8cff" /><Wrench p={[-1.7, 1.15, 0.7]} rot={[-PI / 2, 0, 0.6]} L={0.9} /><Monitor p={[-1.6, 1.1, -0.3]} s={0.8} screen="#2a3a7a" />
    <HamsterWheel p={WH} r={0.62} spin={spin12(t)} />
    <CanvasPlane p={[WH[0], WH[1] + 0.12 + 0.3, WH[2] + 0.05]} s={[0.5, 0.56]} px={[100, 112]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = "round"; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(W / 2 + k * 12, 70); c.lineTo(W / 2 + k * 12 + legs * k * 16, 106); c.stroke(); } c.fillStyle = "#1c2a22"; c.fillRect(18, 10, 64, 62); c.strokeRect(18, 10, 64, 62); c.fillStyle = "#4dff9a"; c.font = "900 26px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("AI", W / 2, 30); c.fillStyle = "#fff"; c.beginPath(); c.arc(38, 52, 6, 0, 7); c.arc(62, 52, 6, 0, 7); c.fill(); if (s > 7) { c.fillStyle = "#9bdcff"; c.beginPath(); c.arc(86, 18, 5, 0, 7); c.fill(); } }} />
    {s > 6 ? [0, 1, 2].map((k) => <GlowS key={k} p={[WH[0] - 0.8 - k * 0.15, WH[1] + 0.5 + Math.sin(t * 20 + k) * 0.2, WH[2]]} r={0.12} color="rgba(255,236,150,1)" o={0.8} />) : null}
    <Box p={[KNOB[0], KNOB[1] + 0.2, KNOB[2]]} s={[0.6, 0.4, 0.4]} color="#2b3350" line={2} />
    <group position={[KNOB[0], KNOB[1] + 0.47, KNOB[2]]} rotation={[0, -knobK * 2.4, 0]}><Cyl p={[0, 0, 0]} rt={0.15} h={0.14} color="#e5233a" line={2} /><Box p={[0.09, 0.08, 0]} s={[0.12, 0.03, 0.04]} color="#fff" line={1} /></group>
    <SPlane k="faster" p={[KNOB[0], KNOB[1] + 0.2, KNOB[2] + 0.21]} s={[0.56, 0.2]} px={[112, 40]} draw={label("FASTER", "#ffd23a", "#111", 24, false)} />
    <Person p={CEO12} h={H} look={ceoA} f={f} pose={{ mood: shrug ? "deadpan" : "grin", armR: shrug ? undefined : [0.19, 0.38], armRK: 1, arms: shrug ? "shrug" : undefined, armK: seg(t, 53.65, 53.85), lookX: shrug ? 0 : -1, seed: 2 }} />
  </>);
};

/* =================== S13 54.25 – 59.95  "You build a supercomputer powered by the sun itself, beaming answers straight down to Earth." =================== */
const K13: Key[] = [
  { t: 54.0, pos: [-20, 7, 40], look: [0, 0.5, 0], fov: 50 },
  { t: 56.4, pos: [-11, 4.5, 33], look: [1, 1, -1], fov: 50 },
  { t: 57.9, pos: [1, 3, 30], look: [2.5, -4, 0], fov: 52 },
  { t: 60.2, pos: [6, -3, 26], look: [3.2, -21, -6], fov: 56 },
];
const S13S = 1.8, DISH: V3 = [2.4 * S13S, -0.75 * S13S, 0.8 * S13S], HIT: V3 = [3.2, -28.2, -6.5], SUN13: V3 = [12, 16, -42];
const S13 = ({ t, f }: Ctx) => {
  void f;
  const pulse = Math.exp(-Math.abs(t - 56.7) * 3), bk = seg(t, 57.9, 58.7, Easing.in(Easing.quad));
  const bEnd: V3 = [lerp(DISH[0], HIT[0], bk), lerp(DISH[1], HIT[1], bk), lerp(DISH[2], HIT[2], bk)];
  const wings = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => [2.55, -1.35].map((y) => [s * (5.7 + k * 4.4) * S13S, y * S13S, -1.9 * S13S] as V3)));
  return (<>
    <Cam t={t} keys={K13} />
    <ambientLight intensity={1.2} /><directionalLight position={[6, 6, 4]} intensity={1.3} color="#fff4e0" />
    <StarSphere r={150} n={900} /><StarSphere r={150} n={120} size={3.6} o={0.85} />
    <Sun p={SUN13} r={5} t={t} pulse={pulse} />
    <SunStream t={t} from={SUN13} to={wings} speed={0.35 + 0.4 * pulse} n={44} />
    <Earth p={[0, -50, -10]} r={22} rotY={4 + t * 0.02} />
    <Station p={[0, 0, 0]} s={S13S} t={t} wings={1} rad={1} heat={0.2} racks shine={0.2 + 0.6 * pulse} />
    {[[-7, 3.5, -5], [8, -2.5, -6], [-9, -3, -3]].map((q, i) => <Satellite key={i} p={q as V3} rot={[0.3, t * 0.2 + i, 0]} s={1.1} />)}
    <GlowS p={DISH} r={1.4 * bk + 0.01} color="rgba(127,232,255,1)" o={0.9} />
    {bk > 0 ? <Beam a={DISH} b={bEnd} r={0.55} o={0.8} /> : null}
    {t > 58.4 ? Array.from({ length: 6 }, (_, i) => { const u = ((t - 58.4) * 0.8 + i / 6) % 1; if (u > bk) return null; return <SPlane key={i} k="ans" p={[lerp(DISH[0], HIT[0], u) + 0.9, lerp(DISH[1], HIT[1], u), lerp(DISH[2], HIT[2], u)]} s={[1.3, 1.0]} px={[130, 100]} face draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.roundRect(6, 6, W - 12, Hh - 34, 18); c.fill(); c.stroke(); c.beginPath(); c.moveTo(30, Hh - 30); c.lineTo(22, Hh - 6); c.lineTo(52, Hh - 30); c.fill(); c.stroke(); c.strokeStyle = "#2fd46a"; c.lineWidth = 12; c.beginPath(); c.moveTo(42, 38); c.lineTo(60, 54); c.lineTo(92, 22); c.stroke(); }} />; }) : null}
    {bk >= 1 ? <><GlowS p={HIT} r={3 + Math.sin(t * 8) * 0.4} color="rgba(127,232,255,1)" o={0.9} /><HeatRings p={HIT} rot={[-PI / 2 + 0.25, 0, -0.1]} t={t} t0={58.7} s={[1.4, 1.4]} drift={0.3} grow={2.4} color="#7fe8ff" period={0.35} /></> : null}
  </>);
};

/* =================== S14 59.95 – 67.07  "While everyone else is fighting over Earth's power outlets... the real winner of the AI race might be floating right above our heads." =================== */
const K14: Key[] = [
  { t: 59.8, pos: [0.5, 2.5, 7.4], look: [0, 1.9, -1.2], fov: 54 },
  { t: 62.7, pos: [0.3, 2.3, 6.6], look: [0, 2.0, -1.2], fov: 52 },
  { t: 64.3, pos: [0.2, 1.1, 7.0], look: [0.3, 9.5, -10], fov: 58 },
  { t: 67.1, pos: [0.1, 0.8, 7.4], look: [0.6, 12.5, -13], fov: 60 },
];
const OUT: V3 = [0, 1.0, -1.85];
const S14 = ({ t, f }: Ctx) => {
  const fight = t < 64.6, dx = fight ? 0.28 * Math.sin(t * 4.2) : 0;
  const A: V3 = [-1.55 + dx, 0, -1.0], B: V3 = [1.55 + dx, 0, -1.0], jc = fight ? Math.max(0, Math.sin(t * 7)) * 0.3 : 0, C: V3 = [3.0, jc, 0.1];
  const cam = camAt(t, K14).pos, hA = toWorld(A, hand(H, [0.3, 0.42], 0, false, 0.15), cam), hB = toWorld(B, hand(H, [-0.3, 0.42], 0, false, 0.15), cam);
  const sx = lerp(-17, 1.6, Easing.out(Easing.cubic)(seg(t, 62.3, 66.4, Easing.linear))), SP: V3 = [sx, 15, -14];
  const glint = Math.exp(-Math.abs(t - 63.5) * 3), look = t > 64.6;
  const mood = (i: number) => (look ? "shock" : Math.sin(t * 5 + i) > 0 ? "angry" : "grin") as "shock" | "angry" | "grin";
  return (<>
    <Cam t={t} keys={K14} />
    <ambientLight intensity={1.05} /><directionalLight position={[-5, 9, 6]} intensity={0.95} color="#c8d4ff" /><directionalLight position={[5, 3, 4]} intensity={0.5} color="#ffb88a" />
    <SPlane k="sky14" p={[0, 60, -180]} s={[520, 300]} px={[32, 256]} draw={grad("#070b2c", "#141c55", "#3a2a7a", "#7a4a9a")} />
    <StarSphere r={150} n={800} /><StarSphere r={150} n={100} size={3.6} o={0.8} />
    <mesh position={[22, 34, -120]}><sphereGeometry args={[3.2, 24, 16]} /><meshBasicMaterial color="#fff4d6" /></mesh><GlowS p={[22, 34, -118]} r={11} color="rgba(255,236,190,1)" o={0.5} />
    {[-24, -16, -8, 0, 8, 16, 24].map((x, i) => <BlockS key={i} p={[x, -12, -22 - (i % 2) * 5]} s={[6.5, 12 + 6 + ((i * 5) % 4) * 3, 5]} color={["#2a2f6a", "#352a6a", "#22306a"][i % 3]} seed={i + 11} lit={0.4} />)}
    <Surface p={[0, 0, -2]} s={[16, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a="#7a8096" b="#70768c" unit={1.4} />
    <Box p={[0, 0.5, -6.1]} s={[16, 1.0, 0.4]} color="#5a6078" /><Box p={[-7.8, 0.5, -2]} s={[0.4, 1.0, 8]} color="#5a6078" /><Box p={[7.8, 0.5, -2]} s={[0.4, 1.0, 8]} color="#5a6078" />
    {/* outlet pillar */}
    <Box p={[0, 0.7, -2.2]} s={[0.9, 1.4, 0.6]} color="#9aa3b8" />
    <Outlet p={OUT} s={0.6} />
    <Spark p={[OUT[0], OUT[1], OUT[2] + 0.2]} t={t} t0={62.35} s={0.6} />
    <Wire a={hA} b={[OUT[0] - 0.05, OUT[1] + 0.13, OUT[2] + 0.1]} sag={0.12} r={0.04} color="#151a30" />
    <Wire a={hB} b={[OUT[0] + 0.05, OUT[1] + 0.13, OUT[2] + 0.1]} sag={0.12} r={0.04} color="#151a30" />
    <Plug p={[OUT[0], OUT[1] + 0.1, OUT[2] + 0.16]} rot={[PI / 2, 0, 0]} s={0.45} />
    {/* rooftop dressing */}
    {[[-5.6, -4.6], [5.4, -4.4]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Box p={[0, 0.7, 0]} s={[1.8, 1.4, 1.2]} color="#c9ced8" /><Cyl p={[0, 1.42, 0]} rt={0.5} h={0.05} color="#2b3350" line={2} /></group>)}
    <WaterTank p={[-6.2, 1.0, -8.5]} level={0.7} r={1.2} h={2.6} text="TANK" />
    <group position={[6.2, 0, -5.2]}><Cyl p={[0, 2.5, 0]} rt={0.05} h={5} color="#2b3350" line={2} />{[3.2, 4.0, 4.6].map((y) => <Box key={y} p={[0, y, 0]} s={[1.0 - y * 0.12, 0.05, 0.05]} color="#2b3350" line={1} />)}<GlowS p={[0, 5.05, 0]} r={0.4} color="rgba(255,60,60,1)" o={Math.sin(t * 4) > 0 ? 0.9 : 0.2} /></group>
    <Cyl p={[-3.6, 1.2, -5.3]} rt={0.7} rb={0.1} h={0.35} rot={[-0.6, 0, 0.3]} color="#e8eef8" line={2} />
    <Wire a={[-7.6, 3.2, -5.9]} b={[7.6, 3.2, -5.9]} sag={0.6} r={0.025} />
    {Array.from({ length: 9 }, (_, i) => { const u = (i + 0.5) / 9; return <GlowS key={i} p={[lerp(-7.6, 7.6, u), 3.2 - 4 * 0.6 * u * (1 - u) - 0.12, -5.9]} r={0.28} color={["rgba(255,210,120,1)", "rgba(255,120,160,1)", "rgba(120,200,255,1)"][i % 3]} o={0.85} />; })}
    {[-7.6, 7.6].map((x) => <Cyl key={x} p={[x, 1.6, -5.9]} rt={0.05} h={3.2} color="#2b3350" line={2} />)}
    <Plant p={[-4.6, 0, -0.6]} s={0.8} /><Bin p={[5.3, 0, -1.2]} color="#2f55d8" />
    <group position={[-3.5, 0, 1.2]}><Box p={[0, 0.2, 0]} s={[0.9, 0.4, 0.5]} color="#e5233a" /><Box p={[0, 0.44, 0]} s={[0.5, 0.08, 0.1]} color="#2b3350" line={1} /></group>
    {/* the station passes overhead, crowned */}
    <Station p={SP} s={0.8} t={t} wings={1} rad={1} shine={0.2} />
    <Crown p={[SP[0] - 1.3, SP[1] + 2.9, SP[2]]} s={2.0} rot={[0.15, t * 0.8, 0.08]} />
    <GlowS p={[SP[0] - 1.3, SP[1] + 3.6, SP[2] + 0.5]} r={2 + 5 * glint} color="rgba(255,236,150,1)" o={0.3 + 0.6 * glint} />
    {/* the fighters */}
    <Person p={A} h={H} look={ceoA} f={f} pose={{ mood: mood(0), armR: [0.3, 0.42], armRK: fight ? 1 : 1 - seg(t, 64.6, 64.9), tilt: fight ? -0.12 - 0.06 * Math.sin(t * 4.2) : 0, sweat: 1, nerv: fight ? 0.6 : 0.3, lookX: fight ? 1 : 0, seed: 1 }} />
    <Person p={B} h={H} look={ceoB} f={f} pose={{ mood: mood(1), armL: [-0.3, 0.42], armLK: fight ? 1 : 1 - seg(t, 64.6, 64.9), tilt: fight ? 0.12 - 0.06 * Math.sin(t * 4.2) : 0, sweat: 1, nerv: fight ? 0.6 : 0.3, lookX: fight ? -1 : 0, seed: 2 }} />
    <Person p={C} sy={0} h={H} look={ceoC} f={f} pose={{ mood: mood(2), armR: look ? [0.22, 1.0] : [0.22, 0.85], armRK: 1, air: jc > 0.02 ? 1 : 0, lookX: fight ? -1 : 0, sweat: fight ? 1 : 0, seed: 4 }} />
    {!look ? <FaceGroup p={C}><Plug p={hand(H, [0.22, 0.85], 0, false, 0.15)} s={0.45} /></FaceGroup> : null}
    {fight ? [0, 1, 2].map((k) => { const ph = (t * 1.6 + k / 3) % 1; return <GlowS key={k} p={[Math.sin(k * 2.1) * 0.6 + dx, 0.3 + ph * 0.6, -1.2]} r={0.5 + ph * 0.6} color="rgba(220,220,230,1)" o={0.35 * (1 - ph)} />; }) : null}
  </>);
};

/* =================== timeline =================== */
const CUTS = [0, 6.30, 11.15, 15.80, 17.50, 22.20, 25.10, 27.95, 30.00, 33.30, 39.00, 46.60, 52.10, 54.25, 59.95, 67.07];
const TINT = ["rgba(40,60,160,.06)", "rgba(20,40,120,.05)", "rgba(120,40,120,.05)", "rgba(255,190,90,.06)", "rgba(255,80,40,.08)", "rgba(255,200,120,.04)", "rgba(255,150,90,.06)", "rgba(20,30,90,.05)", "rgba(20,30,90,.04)", "rgba(255,200,90,.05)", "rgba(255,110,50,.05)", "rgba(40,80,200,.05)", "rgba(255,170,80,.06)", "rgba(80,200,255,.05)", "rgba(40,30,120,.06)"];
export const OrbitAI: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const si = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <Scene first start={CUTS[0]} end={CUTS[1]} bg="#070b2c">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg="#0d1640" trans="whip">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg="#0c0a2e">{(c) => <S3 {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg="#3f8fff" trans="zoom">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg="#2a3350">{(c) => <S5 {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#3f8fff" trans="whip">{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg="#0b1240" trans="iris">{(c) => <S7a {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg="#03051a">{(c) => <S7b {...c} />}</Scene>
      <Scene start={CUTS[8]} end={CUTS[9]} bg="#03051a">{(c) => <S8 {...c} />}</Scene>
      <Scene start={CUTS[9]} end={CUTS[10]} bg="#03051a" trans="zoom">{(c) => <S9 {...c} />}</Scene>
      <Scene start={CUTS[10]} end={CUTS[11]} bg="#03051a">{(c) => <S10 {...c} />}</Scene>
      <Scene start={CUTS[11]} end={CUTS[12]} bg="#03051a" trans="iris">{(c) => <S11 {...c} />}</Scene>
      <Scene start={CUTS[12]} end={CUTS[13]} bg="#b2713d" trans="whip">{(c) => <S12 {...c} />}</Scene>
      <Scene start={CUTS[13]} end={CUTS[14]} bg="#03051a" trans="flash">{(c) => <S13 {...c} />}</Scene>
      <Scene start={CUTS[14]} end={CUTS[15]} bg="#070b2c" trans="whip">{(c) => <S14 {...c} />}</Scene>
      <Grade t={t} shaft={false} tint={TINT[si]} />
      <Captions />
    </AbsoluteFill>
  );
};
void yawTo; void Mug;
