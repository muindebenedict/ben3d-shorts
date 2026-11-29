// "He set his own yard on fire" — 12 beats, 9:16 720x1280 30 fps, 63.16 s voiceover (trimmed).
// One shared neighbourhood world (hero ranch house in a burned firebreak ring, the neighbour's soaked lawn over the fence,
// a dry hill behind) seen from different angles + times of day. Fire spread is a real Dijkstra sim (style/fire.tsx):
// the burned ring has no fuel, so the night front stops at it and wraps around the house.
// S1  hook: macro on the drip torch dripping fire -> pull back: hero walking his burn ring, wildfire on the hill (golden smoke)
// S2  wall of flames crests the hill (tele) -> orbit to the porch, he grabs the torch -> crane high: time-lapse ring burn
// S3  first-person: torch in our hand, neighbour leans over the picket fence laughing, "lost your mind" twirl, points
// S4  spigot MCU, three hoses burst -> crane wide: roof + lawn soaked -> drop low: water runs down the driveway at the lens
// S5a through the last flames: he shrugs, extinguisher puts out the ring    S5b door lock MCU    S5c wide: pickup evacuates
// S6  night: 50-ft flame wall tears through the neighbourhood (sim), neighbour roof catches
// S7  morning ash: rubble + neighbour in shock -> truck left -> crane up: intact house in a field of ash
// S8  explainer macro: fire is a creature that eats grass tufts to move
// S9  explainer: the front hits the black ring, a critter starves at the edge, crane up: the fire splits around the house
// S10 payoff: neighbour on his rubble in a perfect green lawn -> truck across the fence: hero with the torch, house intact
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball } from "../style/toon";
import { Look, Pose } from "../style/puppet";
import { Person, seg, lerp, clamp, V3, PERSON_H, MoodLights, MoodGrade, MOODS, MoodName, Embers } from "../style/kit";
import { Cam, Key, camAt, FaceGroup, hand, StreetLamp, Hydrant, Callout } from "../style/extra";
import { SPlane, GlowS, HandGrip, Tree, Wire } from "../style/extra2";
import { Flame, FlameRow, SmokePlume, Puff, ScorchRing, ringAt, makeFireSim, simAt, FireField, FlameCritter, DripTorch, TORCH_TIP, Extinguisher, Spigot, Hose, WaterArc, Sprinkler, WaterSheet,
  PicketFence, RanchHouse, Rubble, Pickup, Mailbox, JerryCan, BurntTree, Tufts, MittenArm, Ground, GroundDisc } from "../style/fire";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI, H = PERSON_H;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* ---------- scene wrapper ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood: MoodName; flashAt?: number[]; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, mood, flashAt = [], children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} mood={mood} flashAt={flashAt} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; mood: MoodName; flashAt: number[]; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, mood, flashAt, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.3, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const flash = flashAt.reduce((m, ft) => Math.max(m, t >= ft ? Math.exp(-(t - ft) * 7) : 0), 0);
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "flash" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, background: bg, filter: `saturate(1.3) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 55, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      <MoodGrade mood={mood} t={t} flash={flash} />
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fff3dc", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- helpers ---------- */
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
const toLocal = (p: V3, w: V3, cam: V3, h: number): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [lx / h, (w[1] - p[1]) / h]; };
const screenDir = (p: V3, q: V3, cam: V3) => toLocal(p, q, cam, 1)[0]; // >0 = q is screen-right of p
const camP = (t: number, keys: Key[]) => camAt(t, keys).pos as V3;
const sm = (a: number, b: number, t: number) => seg(t, a, b, Easing.inOut(Easing.cubic));
const lin = (a: number, b: number, t: number) => clamp((t - a) / (b - a));
const label = (txt: string, bg: string, fg: string, size = 60) => (c: CanvasRenderingContext2D, W: number, Hh: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, Hh); c.strokeStyle = "#1e1714"; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, Hh - 10); c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, Hh / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
const jumpBack = (t: number, j0: number, jd = 0.36, hgt = 0.45) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0) : t < j0 + jd ? 0.12 * Math.sin(jt * PI) : -0.15 * land; return { air, sq }; };

/* ---------- cast ---------- */
const HERO: Look = { skin: "", body: "#c8342b", outfit: "shirt", pattern: "plaid", patternColor: "#5a1410", lower: "#3a5a8a", hair: "short", hairColor: "#5a3420", beard: "#5a3420", beardStyle: "short", hat: "#3d6b3a", hatStyle: "cap", belt: "#3b2416" };
const NEIB: Look = { skin: "", body: "#7fd0ff", outfit: "polo", lower: "#e8d6a8", hair: "swept", hairColor: "#e0b860", glasses: "shades", bodyScale: 1.1, posture: -0.3, belt: "#5a3420" };

/* ---------- world layout ---------- */
const HC: V3 = [0, 0, 0];            // hero house centre (faces +z, toward the road)
const R0 = 8.2, R1 = 11.8, RM = 10;   // burned firebreak ring
const RSTART = 0.3;                    // ring burn starts here (east side, toward the neighbour) and sweeps counter-clockwise
const NX = 25, LX = -25, FX = 13.2;   // neighbour house x, left house x, fence x
const ROAD = 17;                       // road centre z (z 14..20)
const inRing = (x: number, z: number) => { const r = Math.hypot(x - HC[0], z - HC[2]); return r < R1; };
const onNeighbourLawn = (x: number, z: number) => x > FX + 0.2 && x < 37 && z > -9 && z < 14;
// night fire: dry grass burns, ring + neighbour's soaked lawn + road + house pads don't; fire comes over the hill (-z)
const SIM = makeFireSim({ x0: -38, z0: -40, x1: 50, z1: 13.6, cell: 0.5, speed: 3.6, noise: 0.5, seed: 4,
  src: (_x, z) => z < -39.4,
  fuel: (x, z) => { if (inRing(x, z)) return 0; if (onNeighbourLawn(x, z)) return 0; if (Math.abs(x - LX) < 5.5 && Math.abs(z) < 4) return 0; if (z > 13.4) return 0; return 1; } });
const T_HIT = simAt(SIM, 0.2, -12.3);       // front touches the ring (north)
const T_WRAP = simAt(SIM, 0.2, 13.0);       // front rejoins behind the house (south)

type Sky = "smoke" | "night" | "morning" | "gold";
const SKY: Record<Sky, string[]> = { smoke: ["#4a3a5a", "#b0503a", "#ff9a4a", "#ffc878"], night: ["#0a0614", "#2a0e1a", "#7a2410", "#ff6a1a"], morning: ["#6a7488", "#9aa2ae", "#c8c4ba", "#e0d4c0"], gold: ["#5a7ab8", "#e0a070", "#ffd08a", "#ffe8b0"] };
const SkyDome: React.FC<{ sky: Sky; sun?: [number, number, string, number] }> = ({ sky, sun }) => (<>
  <SPlane k={"sky9" + sky} p={[10, 30, -150]} s={[420, 160]} px={[16, 256]} draw={(c, W, Hh) => { const g = c.createLinearGradient(0, 0, 0, Hh); SKY[sky].forEach((col, i) => g.addColorStop(i / (SKY[sky].length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, Hh); }} />
  {sun ? <><mesh position={[sun[0], sun[1], -148]}><circleGeometry args={[sun[3], 40]} /><meshBasicMaterial color={sun[2]} /></mesh><GlowS p={[sun[0], sun[1], -147]} r={sun[3] * 4} color="rgba(255,190,120,1)" o={0.6} /></> : null}
</>);

type WS = { t: number; sky: Sky; ringK?: number; ash?: boolean; neighbourGone?: boolean; leftGone?: boolean; wet?: number; hillFire?: number; houseFire?: number; leftFire?: number; night?: boolean; truck?: V3 | null; truckYaw?: number; hoses?: number; noHill?: boolean };
const World: React.FC<WS> = ({ t, sky, ringK = 0, ash, neighbourGone, leftGone, wet = 0, hillFire = 0, houseFire = 0, leftFire = 0, night, truck = [3.6, 0, 9], truckYaw = -PI / 2, hoses = 0, noHill }) => {
  const dry = ash ? "ash" : "dry";
  const outTrees: [number, number, number][] = [[-16, -18, 1.3], [6, -18, 1.5], [18, -13, 1.2], [33, -8, 1.4], [-31, -9, 1.3], [-17, 9, 1.1], [41, 6, 1.2], [-40, 2, 1.4], [11, -26, 1.6], [-6, -28, 1.5]];
  return (<group>
    <SkyDome sky={sky} sun={sky === "smoke" ? [-60, 22, "#ffb47a", 7] : sky === "gold" ? [-70, 20, "#fff0c0", 8] : sky === "morning" ? [-50, 26, "#f4ecdc", 6] : undefined} />
    {/* ground */}
    <Ground kind={dry} p={[0, 0, -10]} s={[260, 200]} unit={3.2} color={night ? "#6a4a3a" : "#ffffff"} />
    <GroundDisc kind="lawn" p={[HC[0], 0.02, HC[2]]} r={R0 + 0.05} unit={3} color={night ? "#5a7a4a" : "#d8f09a"} />
    <ScorchRing c={HC} r0={R0} r1={R1} k={ringK} start={RSTART} />
    <Ground kind="lawn" p={[25.3, 0.025, 2.5]} s={[23.6, 23]} unit={2.6} color={night ? "#4a7a5a" : wet > 0 ? "#c8ffd0" : "#ffffff"} />
    {wet > 0 ? <SPlane k="lawnsheen9" p={[25.3, 0.04, 2.5]} rot={[-PI / 2, 0, 0]} s={[23.6, 23]} px={[128, 128]} o={wet * 0.4} additive draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(200,240,255,.9)"; c.beginPath(); c.ellipse(((i * 37) % 100) / 100 * W, ((i * 61) % 100) / 100 * Hh, 6, 2, 0.3, 0, 7); c.fill(); } }} /> : null}
    <Ground kind="asphalt" p={[0, 0.03, ROAD]} s={[260, 6]} unit={4} color={night ? "#8a6a6a" : "#ffffff"} />
    <SPlane k="roadlines9" p={[0, 0.045, ROAD]} rot={[-PI / 2, 0, 0]} s={[200, 0.25]} px={[1024, 4]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#ffd23a"; for (let x = 0; x < W; x += 24) c.fillRect(x, 0, 12, Hh); }} />
    <Ground kind="concrete" p={[3.6, 0.05, 8.8]} s={[2.9, 10.4]} unit={2} />
    <Ground kind="concrete" p={[29.2, 0.05, 8.8]} s={[2.9, 10.4]} unit={2} />
    <Ground kind="concrete" p={[-21.4, 0.05, 8.8]} s={[2.9, 10.4]} unit={2} />
    <Ground kind="concrete" p={[-0.8, 0.05, 9.0]} s={[1.3, 9.2]} unit={2} />
    {/* hill + wildfire on the crest */}
    {noHill ? null : <>
      <Ball p={[0, -8, -82]} r={36} s={[1.8, 0.62, 0.6]} color={ash ? "#3a3230" : night ? "#3a2420" : "#c89a4a"} ink={0.25} />
      <Ball p={[-58, -6, -95]} r={30} s={[1.4, 0.7, 0.6]} color={ash ? "#4a4240" : night ? "#2a1a1a" : "#b08a48"} ink={0.25} />
      {hillFire > 0 ? <>
        <FlameRow a={[-52, 12.8, -86]} b={[52, 12.8, -86]} n={30} h={15 * hillFire} t={t} seed={7} hf={(u) => Math.max(0.2, Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) * 2, 2)))) } glow={0.6} />
        {Array.from({ length: 9 }, (_, i) => <Puff key={i} p={[-48 + i * 12 + Math.sin(t * 0.3 + i) * 2, 40 + (i % 3) * 9 + t * 0.3, -100]} s={22 + (i % 4) * 5} color={night ? "#3a1a14" : "#a0604a"} o={0.5 * hillFire} spin={i} />)}
        <GlowS p={[0, 14, -84]} r={60} color="rgba(255,120,40,1)" o={0.5 * hillFire} />
      </> : null}
    </>}
    {/* hero house + yard (always intact) */}
    <RanchHouse p={HC} wall="#f4d9a8" roof="#a8432e" door="#2f6b8a" t={t} glow={night ? 0 : 0} seed={1} />
    <Tree p={[-6.0, 0, -4.4]} s={1.35} leaf={night ? "#2a4a2a" : "#4aa84a"} /><Tree p={[6.4, 0, -4.2]} s={1.1} leaf={night ? "#2a4a2a" : "#5ab84a"} />
    <JerryCan p={[2.4, 0.05, 4.6]} rotY={0.4} /><Mailbox p={[1.6, 0, 13.4]} color="#e5233a" />
    {[-4.2, -3.2, 2.5].map((x, i) => <Ball key={i} p={[x, 0.45, 4.1]} r={0.55} s={[1.2, 0.8, 0.9]} color={night ? "#2a4a2a" : "#3f9c3c"} ink={0.03} />)}
    {truck ? <Pickup p={truck} yaw={truckYaw} color="#3a6ab8" /> : null}
    {/* neighbour */}
    {neighbourGone ? <Rubble p={[NX, 0, 0]} t={t} /> : <RanchHouse p={[NX, 0, 0]} wall="#c4dcee" roof="#4a5260" door="#e5a83a" trim="#ffffff" wet={wet} t={t} seed={2} />}
    {houseFire > 0 ? <>
      <FlameRow a={[NX - 5.2, 6.6, 0.3]} b={[NX + 5.2, 6.6, 0.3]} n={9} h={5.5 * houseFire} t={t} seed={3} glow={0.7} />
      <FlameRow a={[NX - 4, 5.4, 3.8]} b={[NX + 4, 5.4, 3.8]} n={5} h={3 * houseFire} t={t} seed={9} glow={0.4} />
      <GlowS p={[NX, 5, 4]} r={10} color="rgba(255,120,40,1)" o={0.6 * houseFire} />
      <SmokePlume p={[NX, 9, 0]} t={t} n={7} h={18} r={3} grow={2} wind={[0.4, -0.3]} rise={0.12} color="#2a1a18" o={0.7 * houseFire} />
    </> : null}
    {ash ? null : <><Tree p={[34.5, 0, -6.5]} s={1.3} leaf={night ? "#2a4a2a" : "#3fae5a"} /><Tree p={[17.5, 0, -6.8]} s={1.15} leaf={night ? "#2a4a2a" : "#4fbe5a"} /></>}
    <Mailbox p={[27.4, 0, 13.4]} color="#2f6bff" />
    <PicketFence a={[FX, -9]} b={[FX, 13.6]} burnt={ash ? 1 : 0} />
    <PicketFence a={[FX, 13.6]} b={[27.2, 13.6]} />
    {hoses > 0 && !neighbourGone ? <>
      <Hose pts={[[20.04, 0.72, 1.0], [19.6, 0.06, 1.2], [18.8, 0.06, 3.0], [18.4, 0.06, 6.2], [20.4, 0.06, 8.2]]} />
      <Hose pts={[[20.04, 0.72, 1.0], [19.4, 0.06, 0.6], [19.2, 0.06, -1.6], [19.85, 0.06, -2.4], [19.9, 4.9, -2.4]]} color="#2a9ad8" />
      {/* ladder against the side wall for the roof sprinkler */}
      {[-2.75, -2.05].map((z) => <Box key={z} p={[19.75, 2.8, z]} s={[0.1, 5.6, 0.1]} rot={[0, 0, -0.05]} color="#c9c9d2" line={2} />)}
      {Array.from({ length: 9 }, (_, i) => <Box key={"r" + i} p={[19.74 - i * 0.015, 0.4 + i * 0.6, -2.4]} s={[0.08, 0.06, 0.7]} color="#c9c9d2" line={1} />)}
    </> : null}
    {/* left house */}
    {leftGone ? <Rubble p={[LX, 0, 0]} t={t} w={9} /> : <RanchHouse p={[LX, 0, 0]} w={9} wall="#e8c4c8" roof="#5a3a2a" door="#3a6a4a" seed={3} garage={false} />}
    {leftFire > 0 ? <><FlameRow a={[LX - 4.6, 6.4, 0.3]} b={[LX + 4.6, 6.4, 0.3]} n={8} h={6 * leftFire} t={t} seed={5} glow={0.6} /><GlowS p={[LX, 5, 4]} r={9} color="rgba(255,120,40,1)" o={0.5 * leftFire} /></> : null}
    <PicketFence a={[-FX, -9]} b={[-FX, 13.6]} color="#e8e0d0" burnt={ash ? 1 : 0} />
    {/* outer trees (burn overnight) */}
    {outTrees.map(([x, z, s], i) => ash ? <BurntTree key={i} p={[x, 0, z]} s={s} seed={i} /> : <Tree key={i} p={[x, 0, z]} s={s} leaf={night ? "#1e3a24" : ["#4aa84a", "#5aa040", "#3f9c3c"][i % 3]} />)}
    {/* street: poles + wires, lamps, hydrant, houses across the road */}
    {[-36, -12, 12, 36, 60].map((x) => <group key={x}><Cyl p={[x, 4.6, 21.2]} rt={0.16} rb={0.22} h={9.2} color={ash ? "#2a2321" : "#7a5434"} line={2} /><Box p={[x, 8.6, 21.2]} s={[2.6, 0.18, 0.18]} color={ash ? "#2a2321" : "#7a5434"} line={2} /></group>)}
    {[-36, -12, 12, 36].map((x) => <Wire key={x} a={[x, 8.7, 21.2]} b={[x + 24, 8.7, 21.2]} sag={0.8} />)}
    <StreetLamp p={[6.5, 0, 20.4]} on={night ? 1 : 0} /><StreetLamp p={[31, 0, 20.4]} on={night ? 1 : 0} /><Hydrant p={[9.5, 0, 14.6]} />
    {[[-30, "#d8c0a0", "#6a3a2a"], [-6, "#b8d0c0", "#3a4a5a"], [18, "#e8d8b0", "#8a3a2a"], [42, "#c8c0e0", "#4a4a5a"]].map(([x, wall, roof], i) => <RanchHouse key={i} p={[x as number, 0, 31]} rotY={PI} w={9} wall={wall as string} roof={roof as string} seed={10 + i} garage={i % 2 === 0} glow={night ? 0.7 : 0} />)}
  </group>);
};

/* =============================== S1  hook: torch drip -> burn ring ================================ */
const s1A = (t: number) => 3.98 + 0.105 * t; // hero angle on the ring (walking counter-clockwise ~1.05 u/s)
const S1: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir;
  const a = s1A(t), P = ringAt(HC, RM, a), P0 = ringAt(HC, RM, s1A(0));
  const keys: Key[] = [
    { t: 0, pos: [P0[0] + 3.0, 1.5, P0[2] + 3.9], look: [P0[0] + 0.7, 1.15, P0[2]], fov: 46 },
    { t: 1.8, pos: [P0[0] + 4.2, 2.3, P0[2] + 7.4], look: [P0[0] + 1.0, 2.2, P0[2] - 1.0], fov: 50 },
    { t: 3.6, pos: [P0[0] + 4.0, 3.2, P0[2] + 10.5], look: [P0[0] + 2.0, 4.2, P0[2] - 8], fov: 54 },
    { t: 7.4, pos: [2.8, 3.4, 20.5], look: [-0.5, 4.6, -8], fov: 54 },
  ];
  const cam = camP(t, keys);
  const tgt: [number, number] = [0.28, 0.4], flip = screenDir(P, ringAt(HC, RM, a + 0.05), cam) < 0;
  const ringK = (a - 0.05 - RSTART) / (2 * PI);
  const front = a - 0.04;
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} /><pointLight position={[P[0], 1.5, P[2]]} color="#ff8a3a" intensity={2.5} distance={9} decay={1} />
    <World t={t} sky="smoke" ringK={ringK} hillFire={0.75} />
    {/* burning front: radial fire line + dying flames behind it */}
    {[0, 1, 2, 3, 4, 5].map((i) => { const aa = front - i * 0.05, k = 1 - i / 6; return <FlameRow key={i} a={ringAt(HC, R0 + 0.4, aa)} b={ringAt(HC, R1 - 0.4, aa)} n={4} h={1.7 * k} t={t} seed={i * 5} glow={i === 0 ? 0.6 : 0} jitter={0.6} />; })}
    <SmokePlume p={ringAt(HC, RM, front - 0.15)} t={t} n={9} h={9} r={1.0} grow={2.6} wind={[0.5, -0.3]} rise={0.2} color="#5a4a48" o={0.6} />
    <Embers t={t} c={ringAt(HC, RM, front)} area={[4, 5, 3]} n={16} />
    <Tufts c={[P0[0] + 1.5, 0, P0[2] + 1.0]} area={[3, 2.5]} n={10} kind="dry" h={0.6} seed={2} avoid={(x, z) => { const r = Math.hypot(x, z), aa = Math.atan2(-z, x); const ang = ((aa - RSTART) % (2 * PI) + 2 * PI) % (2 * PI); return r > R0 && r < R1 && ang < (front - RSTART); }} />
    <Person p={P} h={H} look={HERO} f={f} pose={{ mood: "focus", walk: (a - s1A(0)) * RM * WALK, speed: 0.6, armR: tgt, armRK: 1, lightDir: ld, lookX: flip ? -0.5 : 0.5, flip }} />
    <FaceGroup p={P}><DripTorch p={hand(H, tgt, 0, flip, 0.12)} rot={[0, flip ? PI : 0, -0.15]} t={t} drip={1} /><HandGrip h={H} tgt={tgt} dz={0.2} flip={flip} /></FaceGroup>
  </>);
};

/* =============================== S2  hill crest -> grab torch -> time-lapse ring ================================ */
const S2: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir;
  const PH: V3 = [-1.2, 0, 6.2]; // hero in front of the porch
  const keys: Key[] = [
    { t: 7.0, pos: [-10.5, 1.8, 11], look: [-11.0, 5.2, -20], fov: 26 },
    { t: 8.9, pos: [-10, 2.0, 10.4], look: [-10.2, 5.8, -20], fov: 22 },
    { t: 9.45, pos: [-5.0, 2.7, 12.6], look: [-0.7, 2.0, 5.8], fov: 48 },
    { t: 9.55, pos: [-5.0, 2.7, 12.6], look: [-0.7, 2.0, 5.8], fov: 48 },
    { t: 9.95, pos: [-5.2, 2.9, 13.1], look: [-0.6, 2.0, 5.7], fov: 48 },
    { t: 10.4, pos: [-4.4, 3.8, 14.8], look: [-0.4, 2.2, 5.0], fov: 50 },
    { t: 12.0, pos: [14, 22, 30], look: [0, 0, 1], fov: 56 },
    { t: 14.2, pos: [13, 30, 34], look: [0, 0, 0], fov: 58 },
  ];
  const cam = camP(t, keys);
  const torchW: V3 = [PH[0] + 1.05, 0.75, PH[2] + 0.1];
  const kRing = sm(10.75, 13.6, t), aH = RSTART + kRing * 2 * PI;
  const heroP: V3 = t < 10.55 ? PH : (() => { const k0 = clamp((t - 10.55) / 0.4); const r = ringAt(HC, RM, aH); return k0 < 1 ? [lerp(PH[0], r[0], k0), 0, lerp(PH[2], r[2], k0)] as V3 : r; })();
  const lastP = ringAt(HC, RM, aH - 0.05), flip = t > 10.55 ? screenDir(heroP, ringAt(HC, RM, aH + 0.05), cam) < 0 : false;
  const grabbed = t >= 9.95;
  const reach = sm(9.62, 9.95, t) * (1 - sm(9.95, 10.3, t));
  const tgtGrab = toLocal(PH, torchW, cam, H);
  const tgt: [number, number] = t < 9.95 ? [lerp(0.2, tgtGrab[0], reach), lerp(0.3, tgtGrab[1], reach)] : [lerp(tgtGrab[0], 0.28, sm(9.95, 10.3, t)), lerp(tgtGrab[1], 0.4, sm(9.95, 10.3, t))];
  const armK = t < 9.55 ? 0 : sm(9.55, 9.75, t);
  const shock = t > 9.4 && t < 9.65;
  const front = aH - 0.04;
  void lastP;
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="smoke" ringK={kRing > 0 ? (front - RSTART) / (2 * PI) : 0} hillFire={0.3 + 0.7 * sm(7.3, 9.0, t)} />
    {kRing > 0.001 && kRing < 0.999 ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const aa = front - i * 0.12, k = 1 - i / 8; return aa > RSTART ? <FlameRow key={i} a={ringAt(HC, R0 + 0.4, aa)} b={ringAt(HC, R1 - 0.4, aa)} n={4} h={2.0 * k} t={t} seed={i * 5} glow={i < 2 ? 0.5 : 0} jitter={0.6} /> : null; }) : null}
    {kRing > 0.001 ? <SmokePlume p={ringAt(HC, RM, front - 0.3)} t={t} n={8} h={12} r={1.4} grow={2.6} wind={[0.4, -0.3]} rise={0.3} color="#5a4a48" o={0.55} /> : null}
    {kRing > 0.98 ? [0, 1, 2].map((i) => <FlameRow key={"e" + i} a={ringAt(HC, R0 + 0.4, RSTART + 0.05 + i * 0.07)} b={ringAt(HC, R1 - 0.4, RSTART + 0.05 + i * 0.07)} n={4} h={1.4 * (1 - i / 3)} t={t} seed={i * 9} glow={0} />) : null}
    {grabbed ? null : <DripTorch p={[torchW[0], torchW[1], torchW[2]]} rot={[0, 0.3, 0]} t={t} lit={0} />}
    <Person p={heroP} h={H} look={HERO} f={f} pose={{ mood: t < 9.4 ? "worry" : shock ? "shock" : t < 10.6 ? "focus" : "grin", walk: t > 10.55 ? kRing * 2 * PI * RM * WALK * 0.35 : 0, speed: t > 10.55 ? 1 : 0, stance: t > 10.6 && t < 13.5 ? "lean" : "stand", lean: 0.25,
      armR: tgt, armRK: grabbed ? 1 : armK, squash: -0.12 * reach, lightDir: ld, flip, lookX: t < 9.9 ? 0.4 : 0.6, sweat: t > 9.3 && t < 10.4 ? 0.6 : 0 }} />
    {grabbed ? <FaceGroup p={heroP}><DripTorch p={hand(H, tgt, 0, flip, 0.12)} rot={[0, flip ? PI : 0, -0.15]} t={t} lit={sm(10.1, 10.4, t)} drip={t > 10.75 && t < 13.6 ? 1 : 0} /><HandGrip h={H} tgt={tgt} dz={0.2} flip={flip} /></FaceGroup> : null}
    {/* time-lapse cue: clouds of smoke racing over */}
    {t > 10.6 ? [0, 1, 2].map((i) => <Puff key={i} p={[-30 + ((t - 10.6) * 22 + i * 18) % 70, 14 + i * 3, -20 - i * 6]} s={9 + i * 2} color="#7a5a50" o={0.35} spin={i} />) : null}
  </>);
};

/* =============================== S3  first-person POV: neighbour laughs over the fence ================================ */
const S3: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir;
  const N: V3 = [14.0, 0, 1.6];
  const keys: Key[] = [{ t: 13.7, pos: [6.6, 3.05, 3.0], look: [14.0, 2.55, 1.7], fov: 50 }, { t: 20.4, pos: [7.6, 2.95, 2.85], look: [14.0, 2.65, 1.65], fov: 47 }];
  const cam = camP(t, keys);
  const laugh = t > 14.55 && t < 16.45, twirl = sm(16.5, 16.75, t) * (1 - sm(17.45, 17.7, t)), point = sm(17.95, 18.2, t);
  const fenceL = toLocal(N, [FX, 1.48, N[2] - 0.55], cam, H), fenceR = toLocal(N, [FX, 1.48, N[2] + 0.55], cam, H);
  const ang = (t - 16.5) * 11;
  const armR: [number, number] = twirl > 0.01 ? [lerp(fenceR[0], 0.2 + Math.cos(ang) * 0.025, twirl), lerp(fenceR[1], 0.8 + Math.sin(ang) * 0.025, twirl)] : point > 0 ? [lerp(fenceR[0], -0.42, point), lerp(fenceR[1], 0.6, point)] : fenceR;
  const bob = laugh ? Math.abs(Math.sin(t * 13)) * 0.06 : 0;
  // our own hand + torch in the foreground (first person); hand lowers a touch while he talks
  const handW: V3 = [cam[0] + 1.7, cam[1] - 0.42 + 0.03 * Math.sin(t * 1.3), cam[2] + 0.24];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="smoke" ringK={0.62} hillFire={1} truck={null} />
    {[0, 1].map((i) => <FlameRow key={i} a={ringAt(HC, R0 + 0.4, RSTART + 0.62 * 2 * PI - 0.04 - i * 0.06)} b={ringAt(HC, R1 - 0.4, RSTART + 0.62 * 2 * PI - 0.04 - i * 0.06)} n={4} h={1.6} t={t} seed={i * 4} />)}
    <Hose pts={[[20.04, 0.72, 1.0], [19.6, 0.06, 1.4], [18.6, 0.06, 2.6], [19.4, 0.06, 3.6], [18.2, 0.06, 4.0], [19.2, 0.06, 2.8]]} />
    <Sprinkler p={[22, 0.03, 7]} t={t} on={0} />
    <Spigot p={[20.0, 1.1, 1.0]} rotY={-PI / 2} />
    <Person p={N} sy={0} h={H} look={NEIB} f={f} pose={{ mood: laugh ? "laugh" : point > 0.5 ? "smirk" : "grin", talking: t > 16.45, armR, armRK: 1, armL: fenceL, armLK: 1, squash: bob - 0.04, tilt: laugh ? 0.08 * Math.sin(t * 6.5) : 0, lightDir: ld, lookX: -0.7, hunch: 0.15 }} />
    {/* smoke drifting across the yard */}
    {[0, 1, 2].map((i) => <Puff key={i} p={[10.5 + ((t * 0.8 + i * 2.2) % 6), 2.4 + i * 0.5, 0.2 - i * 1.2]} s={2.2 + i * 0.6} color="#8a7a70" o={0.28} spin={i + t * 0.2} />)}
    <MittenArm from={[cam[0] + 0.5, cam[1] - 1.5, cam[2] + 0.7]} to={handW} r={0.05} sleeve="#c8342b" sleeveK={0.6} />
    <DripTorch p={handW} rot={[0, 0.5, 0.1]} t={t} s={0.75} lit={1} />
  </>);
};

/* =============================== S4  spigot -> three hoses -> soaked roof + lawn -> driveway river ================================ */
const S4: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "officeWarm", ld = MOODS[M].lightDir;
  const N0: V3 = [18.6, 0, 2.6], N1: V3 = [24.4, 0, 5.8];
  const keys: Key[] = [
    { t: 19.9, pos: [12.6, 3.0, 7.2], look: [19.4, 1.9, 1.6], fov: 44 },
    { t: 21.2, pos: [12.2, 3.2, 7.8], look: [19.3, 2.0, 1.8], fov: 46 },
    { t: 22.6, pos: [10.5, 8.5, 17], look: [23, 3.5, 1], fov: 52 },
    { t: 24.3, pos: [14.5, 9.5, 21], look: [25, 3.2, 0], fov: 54 },
    { t: 25.1, pos: [27.6, 1.1, 16.6], look: [27.3, 1.3, 6], fov: 56 },
    { t: 26.7, pos: [27.4, 0.8, 16.2], look: [27.2, 1.6, 5], fov: 56 },
  ];
  const cam = camP(t, keys);
  const walk = sm(22.1, 23.3, t), NP: V3 = [lerp(N0[0], N1[0], walk), 0, lerp(N0[2], N1[2], walk)];
  const turn = sm(20.45, 21.3, t) * PI * 3;
  const handleW: V3 = [20.0 - 0.26, 1.33, 1.0 + 0.06 * Math.sin(turn)];
  const hTurn = toLocal(NP, handleW, cam, H);
  const k1 = sm(21.3, 21.55, t), k2 = sm(21.62, 21.87, t), k3 = sm(21.9, 22.15, t);
  const nozzleT: [number, number] = [0.26, 0.5];
  const nozW = toWorld(NP, hand(H, nozzleT, 0, false, 0.3), cam);
  const armR: [number, number] = t < 21.35 ? hTurn : nozzleT;
  const waterK = sm(24.6, 25.9, t);
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="smoke" ringK={0.92} hillFire={1} wet={sm(22.6, 24.2, t)} hoses={1} truck={null} />
    <Spigot p={[20.0, 1.1, 1.0]} rotY={-PI / 2} turn={turn} />
    {/* 1: lawn sprinkler, 2: roof sprinkler on the ridge, 3: handheld at the roof */}
    <Sprinkler p={[20.4, 0.03, 8.2]} t={t} on={k1} reach={5} yaw={0.5} sweep={1.1} />
    <Sprinkler p={[22.2, 7.0, 0.2]} t={t + 0.7} on={k2} reach={4.2} yaw={-PI / 2 + 0.2} sweep={1.3} />
    <Sprinkler p={[28.2, 7.0, 0.2]} t={t + 1.4} on={k2} reach={4.2} yaw={PI / 2 + 0.2} sweep={1.3} />
    <Hose pts={[[20.04, 4.9, -2.4], [20.6, 6.2, -1.2], [22.2, 7.0, 0.2]]} color="#2a9ad8" r={0.06} />
    <Hose pts={[[22.2, 7.0, 0.2], [25.0, 7.0, 0.2], [28.2, 7.0, 0.2]]} color="#2a9ad8" r={0.06} />
    {k3 > 0 ? <WaterArc p0={nozW} v={[3.2, 7.5, -2.6]} t={t} k={k3} r={0.06} drops={10} /> : null}
    <Hose pts={[[20.04, 0.72, 1.0], [19.7, 0.06, 1.8], [NP[0] + 0.3, 0.06, NP[2] - 0.3], nozW]} color="#e5a83a" />
    {/* water running off the roof and down the driveway */}
    <WaterSheet a={[29.2, 0.06, 3.9]} b={[29.2, 0.06, 15.8]} w={2.2} k={waterK} t={t} />
    {waterK > 0 ? <WaterSheet a={[29.2, 0.07, 14.2]} b={[35, 0.07, 16.4]} w={1.4} k={sm(25.6, 26.6, t)} t={t} /> : null}
    <Person p={NP} h={H} look={NEIB} f={f} pose={{ mood: t < 21.3 ? "focus" : t < 24.5 ? "grin" : "smirk", armR, armRK: 1, armL: t > 24.6 ? [-0.1, 0.48] : undefined, armLK: t > 24.6 ? sm(24.6, 24.9, t) : 0, walk: walk * 7.4 * WALK, speed: walk > 0 && walk < 1 ? 0.6 : 0, lightDir: ld, lookX: t < 21.4 ? 0.8 : 0.3, squash: t > 20.45 && t < 21.3 ? 0.03 * Math.sin(t * 20) : 0 }} />
    <HandGrip h={H} tgt={armR} dz={0.3} />
    {[0, 1].map((i) => <Puff key={i} p={[12 + i * 9, 6 + i, -14]} s={8} color="#8a6a5a" o={0.3} spin={i} />)}
  </>);
};

/* =============================== S5a  he doesn't argue: puts out the ring ================================ */
const S5a: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir;
  const P = ringAt(HC, RM, 0.06);
  const keys: Key[] = [{ t: 26.2, pos: [7.6, 1.25, -8.6], look: [9.6, 2.1, -1.8], fov: 46 }, { t: 29.7, pos: [8.0, 1.6, -7.4], look: [9.7, 2.2, -1.7], fov: 44 }];
  const cam = camP(t, keys);
  const out = sm(27.6, 28.9, t);
  const spray = t > 27.55 && t < 29.1;
  const tR: [number, number] = [-0.22, 0.42], tL: [number, number] = [-0.32, 0.5];
  const flip = true; // facing the flames (screen-left)
  const nozW = toWorld(P, hand(H, tL, 0, false, 0.3), cam);
  const flameA = [0.2, 0.27, 0.34, 0.41];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} key={1.1} />
    <World t={t} sky="smoke" ringK={1} hillFire={1} />
    {flameA.map((aa, i) => <FlameRow key={i} a={ringAt(HC, R0 + 0.4, aa)} b={ringAt(HC, R1 - 0.4, aa)} n={4} h={2.0 * (1 - out) * (1 - i * 0.12)} t={t} seed={i * 7} glow={0.5 * (1 - out)} jitter={0.5} />)}
    {flameA.map((aa, i) => <SmokePlume key={"s" + i} p={ringAt(HC, RM, aa)} t={t} n={5} h={5} r={0.7} grow={2} wind={[0.2, -0.2]} rise={0.35} color={out > 0.3 ? "#d8d4d0" : "#5a4a48"} o={0.5 * (out > 0 ? 1 : 0.6)} seed={i} />)}
    {spray ? Array.from({ length: 10 }, (_, i) => { const u = (t * 2.4 + i / 10) % 1; return <Puff key={"x" + i} p={[nozW[0] + (P[0] - 1.5 - nozW[0]) * u * 0.3 - u * 0.6, nozW[1] - u * 1.2, nozW[2] - u * 2.6]} s={0.5 + u * 1.8} color="#ffffff" o={0.8 * (1 - u)} spin={i} />; }) : null}
    <Tufts c={[8.4, 0, -6.3]} area={[3.5, 1.5]} n={8} kind="burnt" h={0.5} seed={4} />
    <Person p={P} h={H} look={HERO} f={f} pose={{ mood: t < 27.4 ? "deadpan" : "focus", armR: tR, armRK: t < 27.3 ? 0 : sm(27.3, 27.55, t), armL: tL, armLK: t < 27.3 ? 0 : sm(27.3, 27.55, t), flip, tilt: t > 26.6 && t < 27.1 ? 0.06 * Math.sin((t - 26.6) * 18) : 0, lightDir: ld, lookX: t < 26.9 ? 0.6 : -0.6, arms: t > 26.6 && t < 27.2 ? "shrug" : undefined, armK: sm(26.6, 26.75, t) * (1 - sm(27.05, 27.25, t)) }} />
    {t > 27.3 ? <FaceGroup p={P}><Extinguisher p={hand(H, [(tR[0] + tL[0]) / 2, 0.43], 0, flip, 0.24)} rot={[0, PI, 0.25]} s={1.1} /><HandGrip h={H} tgt={tR} dz={0.36} flip={flip} /></FaceGroup> : <Extinguisher p={[P[0] + 0.7, 0.8, P[2] + 0.4]} rot={[0, 0.3, 0]} s={1.1} />}
  </>);
};

/* =============================== S5b  locks the front door ================================ */
const S5b: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir;
  const P: V3 = [0.1, 0, 5.4];
  const keys: Key[] = [{ t: 29.2, pos: [3.8, 2.8, 11.4], look: [-0.1, 2.2, 4.4], fov: 44 }, { t: 30.9, pos: [3.0, 2.6, 10.0], look: [-0.2, 2.2, 4.3], fov: 42 }];
  const cam = camP(t, keys);
  const lockW: V3 = [-0.28, 2.0, 3.66];
  const lk = toLocal(P, lockW, cam, H);
  const reach = sm(29.45, 29.68, t) * (1 - sm(30.15, 30.4, t));
  const tgt: [number, number] = [lerp(0.24, lk[0], reach), lerp(0.42, lk[1], reach)];
  const keyTurn = sm(29.72, 30.0, t) * PI / 2;
  const walkOff = sm(30.25, 30.95, t);
  const PW: V3 = [P[0] + walkOff * 3.2, 0, P[2] + walkOff * 1.2];
  const keyW = toWorld(PW, hand(H, tgt, 0, false, 0.08), cam);
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="smoke" ringK={1} hillFire={1} />
    <Box p={[-0.28, 2.0, 3.6]} s={[0.22, 0.32, 0.06]} color="#c9a04a" line={2} />
    {reach > 0.6 ? <group position={[keyW[0], keyW[1], keyW[2]]} rotation={[0, 0, keyTurn]}><Box p={[0, 0, 0]} s={[0.05, 0.26, 0.04]} color="#e9c24a" line={1} /><Ring2 /></group> : null}
    <Person p={PW} h={H} look={HERO} f={f} pose={{ mood: "deadpan", armR: tgt, armRK: reach > 0 ? 1 : 0, walk: walkOff * 3.4 * WALK, speed: walkOff > 0 && walkOff < 1 ? 0.7 : 0, lightDir: ld, lookX: t < 30.2 ? -0.7 : 0.7, flip: false }} />
    <Embers t={t} c={[0, 0, 4]} area={[8, 7, 4]} n={10} />
  </>);
};
const Ring2: React.FC = () => <mesh position={[0, 0.18, 0]}><torusGeometry args={[0.07, 0.02, 8, 16]} /><meshToonMaterial color="#e9c24a" /></mesh>;

/* =============================== S5c  evacuates ================================ */
const S5c: React.FC<Ctx> = ({ t }) => {
  const M: MoodName = "golden";
  const keys: Key[] = [{ t: 30.4, pos: [10, 16, 44], look: [-2, 2, 6], fov: 46 }, { t: 32, pos: [6, 17, 42], look: [-6, 2, 8], fov: 48 }];
  const u = lin(30.45, 31.9, t);
  const tx = lerp(4, -16, u);
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="smoke" ringK={1} hillFire={1} truck={[tx, 0, ROAD - 1.4]} truckYaw={PI} />
    {Array.from({ length: 6 }, (_, i) => { const d = (i + 1) * 1.5; return <Puff key={i} p={[tx + 2.8 + d, 0.6 + i * 0.25, ROAD - 1.4 + Math.sin(i) * 0.3]} s={1.0 + i * 0.5} color="#c8a878" o={0.55 * (1 - i / 6)} spin={i} />; })}
    <GlowS p={[tx - 2.8, 1.1, ROAD - 1.4]} r={1.2} color="rgba(255,240,180,1)" o={0.5} />
  </>);
};

/* =============================== S6  night: fifty-foot wall of flames ================================ */
const s6T = (t: number) => 3.8 + (t - 31.7) * 2.25;
const S6: React.FC<Ctx> = ({ t }) => {
  const M: MoodName = "dramatic";
  const keys: Key[] = [{ t: 31.4, pos: [5, 1.3, 24], look: [9, 10, -10], fov: 62 }, { t: 33.3, pos: [5.5, 1.1, 22.5], look: [10, 13, -8], fov: 62 }, { t: 36.3, pos: [6, 1.5, 20.5], look: [10, 8, -2], fov: 58 }];
  const st = s6T(t);
  const fireN = sm(34.5, 35.4, t), fireL = sm(33.8, 34.8, t);
  return (<>
    <Cam t={t} keys={keys} impacts={[[34.62, 0.05]]} />
    <MoodLights mood={M} />
    <pointLight position={[12, 10, -8]} color="#ff6a1a" intensity={6} distance={70} decay={1} />
    <World t={t} sky="night" ringK={1} night houseFire={fireN} leftFire={fireL} hillFire={0.8} />
    <FireField sim={SIM} t={st} flameH={13} burn={3.2} stride={4} maxFlames={190} tall={(x, z) => 0.8 + 0.7 * Math.abs(Math.sin(x * 0.3 + z * 0.1))} smokeColor="#2a1814" glow={0.45} />
    <Embers t={t} c={[12, 0, 4]} area={[40, 22, 20]} n={40} rise={0.5} r={0.14} />
    <Embers t={t + 3} c={[NX, 5, 0]} area={[10, 10, 6]} n={18} rise={0.6} r={0.1} />
  </>);
};

/* =============================== S7  morning: rubble + untouched house ================================ */
const S7: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "stormRain", ld = MOODS[M].lightDir;
  const N: V3 = [24.0, 0, 7.0];
  const keys: Key[] = [
    { t: 35.8, pos: [23.2, 2.4, 15.6], look: [24.4, 2.6, 2.5], fov: 50 },
    { t: 38.9, pos: [23.4, 2.6, 14.4], look: [24.3, 2.4, 3], fov: 46 },
    { t: 40.4, pos: [10, 4.6, 20], look: [1.5, 3, 2], fov: 52 },
    { t: 43.1, pos: [12, 26, 36], look: [0, 0, 1], fov: 58 },
  ];
  const jb = jumpBack(t, 38.55);
  const HP: V3 = [-1.0, 0, 7.4];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="morning" ringK={1} ash neighbourGone leftGone truck={null} />
    {[[-14, -8], [8, -20], [-26, 10], [38, -2], [16, -12], [-6, -24]].map(([x, z], i) => <SmokePlume key={i} p={[x, 0.2, z]} t={t} n={4} h={6} r={0.8} grow={2} wind={[0.3, 0]} rise={0.1} color="#8a8480" o={0.4} seed={i} />)}
    <Person p={N} h={H} look={NEIB} f={f} pose={{ mood: t < 37.2 ? "worry" : t < 38.5 ? "gulp" : "shock", arms: t > 38.7 ? "head" : undefined, armK: sm(38.6, 38.85, t), armR: t < 38.6 ? [0.24, 0.42] : undefined, armRK: t < 38.6 ? 1 : 0, squash: jb.sq, air: jb.air, sweat: t > 37.4 ? 0.8 : 0, nerv: t > 38.4 && t < 39.6 ? 0.6 : 0, lightDir: ld, lookX: -0.4 }} />
    {t < 38.6 ? <FaceGroup p={N}><Hose pts={[hand(H, [0.24, 0.42], 0, false, 0.15), [1.2, 0.4, 0.3], [1.8, 0.06, 0.6], [3.0, 0.06, 0.2]]} color="#5a4a40" r={0.06} /></FaceGroup> : <Hose pts={[[N[0] + 0.4, 0.06, N[2] + 0.5], [N[0] + 1.8, 0.06, N[2] + 0.6], [N[0] + 3.0, 0.06, N[2] + 0.2]]} color="#5a4a40" r={0.06} />}
    <Person p={HP} h={H} look={HERO} f={f} pose={{ mood: "smile", lightDir: ld, lookX: 0.6, arms: "chest", armK: 0.3 }} />
  </>);
};

/* =============================== S8  explainer macro: fire is alive, it eats fuel to move ================================ */
const TUFT_X = [-1.6, -0.1, 1.4, 2.9, 4.4];
const S8: React.FC<Ctx> = ({ t }) => {
  const M: MoodName = "dramatic";
  // hop schedule: eat tuft i, then hop to the next
  const hops = [43.0, 44.2, 45.05, 45.75, 46.4];
  let i = 0; while (i < hops.length - 1 && t > hops[i + 1]) i++;
  const hx = (k: number) => TUFT_X[Math.min(k, TUFT_X.length - 1)] - 0.95;
  const xAt = (tt: number) => { let j = 0; while (j < hops.length - 1 && tt > hops[j + 1]) j++; const d = tt - hops[j], hk = clamp(d / 0.3); return j === 0 ? hx(0) : lerp(hx(j - 1), hx(j), Easing.inOut(Easing.quad)(hk)); };
  const dt = t - hops[i], hopK = clamp(dt / 0.3), x = xAt(t);
  const air = hopK < 1 && i > 0 ? Math.sin(hopK * PI) * 0.5 : 0;
  const chomp = hopK >= 1 && dt < 0.7;
  const eaten = (k: number) => t > hops[k] + 0.55;
  const grow = 1 + 0.15 * Math.min(i, 3) + 0.1 * sm(43.5, 44.3, t);
  const cx = (xAt(t) + xAt(t - 0.2) + xAt(t - 0.4) + xAt(t - 0.6)) / 4;
  const keys: Key[] = [{ t: 0, pos: [cx + 0.7, 1.05 + 0.1 * sm(42.8, 46.5, t), 4.4], look: [cx + 0.35, 0.95, 0], fov: 44 }];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <pointLight position={[x, 1.2, 0.6]} color="#ff8a2a" intensity={4} distance={6} decay={1} />
    <SPlane k="s8bg" p={[2, 3, -9]} s={[40, 14]} px={[16, 128]} draw={(c, W, Hh) => { const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#140a18"); g.addColorStop(0.7, "#3a1420"); g.addColorStop(1, "#7a2a18"); c.fillStyle = g; c.fillRect(0, 0, W, Hh); }} />
    <Ground kind="dirt" p={[2, 0, -1]} s={[30, 14]} unit={2} color="#c89a6a" />
    <Ground kind="char" p={[lerp(-6, x, 0.5) - 0.2, 0.01, 0]} s={[Math.max(0.1, x + 6 - 0.6), 1.6]} unit={1.6} />
    {/* fuel tufts (eaten ones turn to charred stubs) */}
    {TUFT_X.map((tx, k) => <Tufts key={k} c={[tx, 0.02, 0]} area={[0.5, 0.4]} n={4} kind={eaten(k) ? "burnt" : "dry"} h={eaten(k) ? 0.3 : 0.95} seed={k * 3} />)}
    <Tufts c={[2, 0.02, -2.6]} area={[14, 2]} n={26} kind="dry" h={0.8} seed={9} />
    <Tufts c={[2, 0.02, 2.4]} area={[14, 1]} n={10} kind="dry" h={0.55} seed={13} />
    {[-3.5, 0.8, 5.8].map((sx, k) => <Ball key={k} p={[sx, 0.15, -1.2]} r={0.25} s={[1.4, 0.6, 1]} color="#8a7a6a" ink={0.02} />)}
    <FlameCritter p={[x, air, 0]} h={1.35 * grow} t={t} mood={chomp ? "chomp" : i === 0 && t < 43.6 ? "hungry" : "happy"} chomp={dt * 3} lookX={0.8} seed={1} />
    {chomp ? <SmokePlume p={[x + 0.6, 0.4, 0]} t={t} n={4} h={1.6} r={0.25} grow={2} wind={[0.2, 0]} rise={0.8} color="#8a7a70" o={0.5} /> : null}
    <Embers t={t} c={[x, 0.3, 0]} area={[1.4, 2, 1]} n={10} r={0.04} rise={0.7} />
  </>);
};

/* =============================== S9  explainer: ring stops the front, critter starves, fire splits ================================ */
const rate9 = (T_WRAP - T_HIT + 0.8) / (56.3 - 49.25);
const s9T = (t: number) => T_HIT + (t - 49.25) * rate9;
const S9: React.FC<Ctx> = ({ t }) => {
  const M: MoodName = "nightMoon";
  const C: V3 = [1.6, 0, -12.15]; // critter on the ring's north edge
  const keys: Key[] = [
    { t: 46.2, pos: [3.5, 2.4, -6.5], look: [0, 3, -30], fov: 54 },
    { t: 48.9, pos: [4.5, 3.2, -4.8], look: [0.5, 2.2, -20], fov: 54 },
    { t: 50.7, pos: [9, 11, 1], look: [0, 0, -12], fov: 54 },
    { t: 51.65, pos: [3.2, 0.95, -9.4], look: [1.5, 0.75, -12.3], fov: 46 },
    { t: 51.8, pos: [3.2, 0.95, -9.4], look: [1.5, 0.6, -12.3], fov: 46 },
    { t: 54.5, pos: [2.9, 0.95, -9.6], look: [1.5, 0.45, -12.3], fov: 44 },
    { t: 54.7, pos: [2.9, 1.0, -9.6], look: [1.5, 0.5, -12.3], fov: 44 },
    { t: 56.9, pos: [2, 44, 27], look: [0, 0, 1], fov: 60 },
  ];
  const st = s9T(t);
  const starve = sm(52.95, 54.6, t);
  const critterOn = t > 51.4 && t < 55.4;
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <pointLight position={[0, 6, -18]} color="#ff7a2a" intensity={4} distance={40} decay={1} />
    <World t={t} sky="night" ringK={1} night houseFire={0.8} leftFire={0.7} />
    <FireField sim={SIM} t={st} flameH={3.4 + 3.2 * sm(54.6, 56.4, t)} burn={12} stride={4} maxFlames={240} tall={(x, z) => 0.8 + 0.5 * Math.abs(Math.sin(x * 0.7 + z * 0.3))} smokeColor="#3a2a34" glow={0.4} />
    <Callout to={[0.5, 0.05, -10.0]} at={[2.6, 3.2, -8.6]} text="BURNED RING · NO FUEL" color="#ffc23a" k={sm(49.9, 50.4, t) * (1 - sm(51.3, 51.6, t))} s={1.6} />
    {critterOn ? <FlameCritter p={[C[0] + 0.25 * sm(51.6, 52.2, t), 0, C[2] + 0.3 * sm(51.6, 52.2, t)]} h={1.25} t={t} mood={t < 52.9 ? "hungry" : "starve"} k={starve} lookX={t < 52.3 ? 0.2 * Math.sin(t * 4) : -0.3} seed={2} /> : null}
    {starve > 0.85 && t < 55.6 ? <SmokePlume p={[C[0] + 0.25, 0.3, C[2] + 0.3]} t={t} n={4} h={2.2} r={0.35} grow={2} wind={[0.1, 0]} rise={0.5} color="#9a9090" o={0.7} /> : null}
    <Tufts c={[1.4, 0.02, -13.2]} area={[3, 0.8]} n={6} kind="burnt" h={0.45} seed={6} />
  </>);
};

/* =============================== S10  payoff ================================ */
const S10: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir;
  const N: V3 = [22.4, 0, 6.4], HP: V3 = [5.6, 0, 6.6];
  const keys: Key[] = [
    { t: 56.5, pos: [24.6, 2.5, 13.4], look: [22.2, 2.0, 5.6], fov: 46 },
    { t: 59.4, pos: [24.0, 2.4, 12.6], look: [22.0, 1.9, 5.8], fov: 44 },
    { t: 60.5, pos: [8.6, 2.8, 14.6], look: [5.4, 2.3, 6.2], fov: 46 },
    { t: 61.6, pos: [8.0, 3.0, 14.0], look: [5.0, 2.4, 6.0], fov: 46 },
    { t: 63.4, pos: [12, 9.5, 26], look: [2, 3.8, 2], fov: 54 },
  ];
  const cam = camP(t, keys);
  const seatY = 0.85;
  const drip = (t * 1.3) % 1;
  const hoseT: [number, number] = [0.2, 0.33];
  const nozW = toWorld(N, hand(H, hoseT, 0, false, 0.25), cam);
  const raise = sm(61.85, 62.2, t);
  const tgt: [number, number] = [lerp(0.28, 0.27, raise), lerp(0.42, 0.78, raise)];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <World t={t} sky="gold" ringK={1} ash neighbourGone leftGone truck={[3.6, 0, 9.5]} />
    {[[-14, -8], [8, -20], [38, -2], [16, -12]].map(([x, z], i) => <SmokePlume key={i} p={[x, 0.2, z]} t={t} n={4} h={6} r={0.8} grow={2} wind={[0.3, 0]} rise={0.1} color="#9a908a" o={0.32} seed={i} />)}
    {/* neighbour sits on a charred beam in his perfect green lawn, limp hose dribbling */}
    <Box p={[N[0], seatY - 0.12, N[2] - 0.15]} s={[2.6, 0.24, 0.3]} rot={[0, 0.1, 0]} color="#2a2321" line={2} />
    <Person p={[N[0], 0, N[2] + 0.05]} h={H} look={NEIB} f={f} pose={{ mood: "sad", stance: "sit", seat: seatY / (H * 0.898), armR: hoseT, armRK: 1, hunch: 0.35, lightDir: ld, lookX: -0.2, blink: true }} />
    <Hose pts={[nozW, [N[0] + 1.0, 0.1, N[2] + 0.6], [N[0] + 2.4, 0.06, N[2] + 0.2], [N[0] + 3.6, 0.06, N[2] - 1.4]]} color="#5a4a40" r={0.06} />
    <Ball p={[nozW[0] + 0.1, nozW[1] - 0.05 - drip * drip * (nozW[1]), nozW[2]]} r={0.05} s={[1, 1.5, 1]} color="#bfe8ff" ink={0.01} />
    {/* hero: torch (callback), house untouched */}
    <Person p={HP} h={H} look={HERO} f={f} pose={{ mood: t < 61.8 ? "smile" : "beam", armR: tgt, armRK: 1, lightDir: ld, lookX: -0.4, talking: false }} />
    <FaceGroup p={HP}><DripTorch p={hand(H, tgt, 0, false, 0.12)} rot={[0, 0, -0.15 + raise * 0.3]} t={t} lit={1} /><HandGrip h={H} tgt={tgt} dz={0.2} /></FaceGroup>
    <Tufts c={[HP[0] + 1, 0.03, HP[2] + 1.5]} area={[4, 2]} n={6} kind="lawn" h={0.5} seed={5} />
  </>);
};

/* =============================== master ================================ */
const CUTS = [0, 7.2, 13.95, 20.15, 26.45, 29.45, 30.65, 31.7, 36.05, 42.85, 46.5, 56.8, 63.2];
export const Backburn: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Audio src={staticFile("mix.wav")} />
    <BrandFonts>
      <Scene first start={CUTS[0]} end={CUTS[1]} bg="#ff9a4a" mood="golden">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg="#ff9a4a" mood="golden" trans="zoom">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg="#ff9a4a" mood="golden" trans="whip">{(c) => <S3 {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg="#ffc878" mood="officeWarm">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg="#ff9a4a" mood="golden" trans="whip">{(c) => <S5a {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#ff9a4a" mood="golden" trans="zoom">{(c) => <S5b {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg="#ff9a4a" mood="golden" trans="whip">{(c) => <S5c {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg="#1a0a10" mood="dramatic" trans="flash" flashAt={[34.62]}>{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[8]} end={CUTS[9]} bg="#9aa2ae" mood="stormRain">{(c) => <S7 {...c} />}</Scene>
      <Scene start={CUTS[9]} end={CUTS[10]} bg="#140a18" mood="dramatic" trans="zoom">{(c) => <S8 {...c} />}</Scene>
      <Scene start={CUTS[10]} end={CUTS[11]} bg="#0a0614" mood="nightMoon">{(c) => <S9 {...c} />}</Scene>
      <Scene start={CUTS[11]} end={CUTS[12]} bg="#ffd08a" mood="golden" trans="flash">{(c) => <S10 {...c} />}</Scene>
      <Captions />
    </BrandFonts>
  </AbsoluteFill>
);
void Cyl; void Flame; void TORCH_TIP; void THREE; void ([] as Pose[]);
