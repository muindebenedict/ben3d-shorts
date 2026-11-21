// "He flooded his own basement" — 17 scenes, 9:16 720x1280 30fps, 67.3 s voiceover (trimmed).
// S1  storm rolls in, crane down, man drags a hose across the lawn to his basement window.
// S2  inside the basement: hose jet through the high window, water rises, boxes + duck float.
// S3  over-shoulder: neighbor walks up and leans over the picket fence, laughing.        S4 low-angle: "Hey genius... keep the water OUT!"
// S5  macro $10,000 tag -> pull back over the sandbag fortress -> giant pump roars on.   S6 neighbor's cosy dry carpeted basement.
// S7  wide lateral: swim ring tossed over the fence lands at the hero's feet.            S8 low macro: hero shuts the window, rain starts.
// S9  open-top car drives away in the rain.   S10 night drone: river spills, flood front swallows the street, lightning.
// S11 sunrise: neighbor's house cracks, snaps in half, caves into the mud -> truck left to the hero's house: not a crack.
// S12 soil cross-section: water soaks down, mud wall, 100 T weights, arrows push inward.  S13 empty basement walls buckle.
// S14 giant fist crushes an empty plastic bottle.   S15 orbit: filled basement, water pushes back out, balance.
// S16 neighbor hugging his saved carpet in front of the wreck.   S17 hero empties a bucket -> crane up: intact house + rainbow.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface, INK } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Lights, Grade, seg, lerp, clamp, V3, PERSON_H } from "../style/kit";
import { Shelf, Frame, Lamp, Plant, Chair, Monitor } from "../style/props";
import { Cam, Key, camAt, FaceGroup, hand, StreetLamp, Bin, Mug, Arrow3D } from "../style/extra";
import { SPlane, GlowS, DustS, Tree, Cloud, Car, BlockS, HandGrip, Poof } from "../style/extra2";
import { Tube, jetPts, WaterBox, FloodSheet, Rain, Bolt, Fence, SandbagWall, Sandbag, GenPump, SwimRing, Duck, Fist, Bottle, CarpetRoll, House, FND, BasementRoom, SoilSection, PushArrows, Weight } from "../style/extra3";
import { Captions } from "../Main";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, H = PERSON_H;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
const PI = Math.PI;

/* ---------- scene wrapper: 5 transition kinds (same as MenVanish) ---------- */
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
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 300 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#eef2ff", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- helpers ---------- */
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, Hh: number) => { const g = c.createLinearGradient(0, 0, 0, Hh); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, Hh); };
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, Hh: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, Hh); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, Hh - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, Hh / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
const drop = (w0: V3, v: V3, g: number, floor: number, d: number) => { const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, w0[1] - floor))) / g; const q = Math.min(Math.max(0, d), tl); return { p: [w0[0] + v[0] * q, Math.max(floor, w0[1] + v[1] * q - 0.5 * g * q * q), w0[2] + v[2] * q] as V3, tl, landed: d >= tl }; };
const ease = Easing.inOut(Easing.cubic);
// walk along x from x0 to x1 between t0 and t1 (eased); returns x and the walk phase (= distance * WALK, no foot sliding)
const walkX = (t: number, t0: number, t1: number, x0: number, x1: number) => { const k = ease(clamp((t - t0) / (t1 - t0))); const x = lerp(x0, x1, k); const v = t > t0 && t < t1 ? Math.abs(x1 - x0) / (t1 - t0) * 1.5 * Math.sin(PI * clamp((t - t0) / (t1 - t0))) : 0; return { x, ph: Math.abs(x - x0) * WALK, sp: clamp(v / 2.2) }; };

/* ---------- cast ---------- */
const hero: Look = { skin: "", body: "#2f9e5a", outfit: "shirt", pattern: "plaid", patternColor: "#14532d", hair: "short", hairColor: "#3b2416", hat: "#e5833a", hatStyle: "cap", shoe: "#1b1b2a" };
const nb: Look = { skin: "", body: "#ff9f2e", outfit: "shirt", belt: "#5a3420", hair: "swept", hairColor: "#e8c15a", mustache: "#c49a3a", glasses: true, shoe: "#f4f4f4" };

/* ---------- world layout ---------- */
const HA: V3 = [0, 0, 0], HB: V3 = [17, 0, 0];     // hero house, neighbor house (fronts at z = 3.5)
const FX = 8.5;                                     // fence x (between yards)
const WIN_A: V3 = [-2.0, FND * 0.48, 3.62];        // hero basement window (world)
const WIN_B: V3 = [HB[0] - 2.0, FND * 0.48, 3.62]; // neighbor basement window
type Tod = "storm" | "night" | "sunrise" | "day";
const SKY: Record<Tod, string[]> = { storm: ["#1d1f3f", "#3a3d66", "#6a6f8f", "#9aa0a8"], night: ["#05061a", "#121636", "#23285a"], sunrise: ["#3a4aa0", "#c46aa0", "#ff9a6a", "#ffd88a"], day: ["#3f8fff", "#8fcaff", "#e8f4ff"] };
const Street: React.FC<{ t: number; tod: Tod; flood?: number; front?: number; mud?: number; fall?: number; split?: number; crack?: number; sink?: number; pump?: number; winA?: number; car?: boolean; lit?: number; nbLit?: number; tag?: number }> = ({ t, tod, flood = 0, front = 99, mud = 0, fall = 0, split = 0, crack = 0, sink = 0, pump = 0, winA = 0, car = true, lit = 0, nbLit, tag = 0 }) => {
  const grass = mud > 0.5 ? ["#7a5432", "#6e4a2c"] : tod === "night" ? ["#2a5a4a", "#264f42"] : ["#5fbf5a", "#56b252"];
  const sway = tod === "storm" || tod === "night" ? Math.sin(t * 2.3) * 0.12 : 0.02 * Math.sin(t);
  return (<>
    <SPlane k={"sky" + tod} p={[6, 30, -90]} s={[300, 110]} px={[32, 256]} draw={grad(...SKY[tod])} />
    {/* far hills + back houses */}
    {[[-30, 14, "#2f7a5a"], [0, 18, "#3a8a5a"], [34, 15, "#2f7a5a"]].map(([x, r, c], i) => <Ball key={i} p={[x as number, -r as number * 0.55, -60]} r={r as number} s={[1.6, 1, 1]} color={tod === "night" ? "#1a3a3a" : (c as string)} ink={0} />)}
    {[-14, -2, 10, 22, 34].map((x, i) => <BlockS key={i} p={[x, 0, -22]} s={[8, 7 + (i % 2) * 2, 6]} color={["#c27a5a", "#8a9ad0", "#e0a86a", "#a0c0a0", "#d08a8a"][i]} seed={i + 2} lit={tod === "night" ? 0.4 : 0.1} off="rgba(30,30,60,.5)" />)}
    {[-9, 4, 12.5, 26].map((x, i) => <Tree key={i} p={[x, 0, -12 - (i % 2) * 2]} s={1.5} leaf={tod === "night" ? "#1f5a3a" : "#3fae5a"} sway={sway * 0.6} />)}
    {/* ground: lawns, sidewalk, street */}
    <Surface p={[6, 0, -8]} s={[90, 30]} rot={[-PI / 2, 0, 0]} kind="tile" a={grass[0]} b={grass[1]} unit={2.4} />
    <Surface p={[6, 0.01, 7.3]} s={[90, 1.6]} rot={[-PI / 2, 0, 0]} kind="tile" a={mud > 0.5 ? "#8a6a4a" : "#d8d2c4"} b={mud > 0.5 ? "#7e5f42" : "#ccc5b6"} unit={1.6} />
    <Surface p={[6, 0, 13]} s={[90, 10]} rot={[-PI / 2, 0, 0]} kind="plain" a={mud > 0.5 ? "#5a4434" : "#3a3f55"} b="#3a3f55" />
    <Box p={[6, 0.08, 8.15]} s={[90, 0.18, 0.18]} color="#b9b4aa" line={2} />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} p={[-26 + i * 5, 0.02, 12.5]} s={[2.2, 0.02, 0.22]} color="#ffd23a" line={0} />)}
    {/* driveway + parked car */}
    <Surface p={[-7, 0.012, 2.5]} s={[3.4, 9.5]} rot={[-PI / 2, 0, 0]} kind="tile" a="#c9c2b2" b="#beb7a6" unit={1.7} />
    {car ? <Car p={[-7, 0, 1.8]} yaw={-PI / 2} color="#2f6bff" /> : null}
    {/* river on the far left with a bridge deck */}
    <Surface p={[-19, -0.35, -2]} s={[7, 60]} rot={[-PI / 2, 0, 0]} kind="plain" a="#2f5f9f" b="#2f5f9f" />
    <Box p={[-19, 0.15, 12.5]} s={[8, 0.3, 9]} color="#8a8f9f" line={3} />
    {/* houses */}
    <House p={HA} color="#7fb8e8" roof="#33406e" door="#e5233a" win={winA} lit={lit} seed={1} />
    <House p={HB} w={9.5} color="#f2c84b" roof="#a0303a" door="#2f6bff" win={0} lit={nbLit ?? lit} split={split} crack={crack} sink={sink} seed={2} />
    {/* fence between the yards (runs along z) + back fences */}
    <Fence p={[FX, 0, 1.0]} L={11} rotY={PI / 2} />
    <Fence p={[0, 0, -5.2]} L={16} h={1.6} /><Fence p={[17, 0, -5.2]} L={16} h={1.6} />
    {/* hero yard dressing */}
    <Box p={[3.9, 0.6, 3.75]} s={[0.12, 0.12, 0.25]} color="#c0c6d4" line={2} />
    <Cyl p={[5.0, 0.45, 4.2]} rt={0.45} h={0.25} color="#2fbf5a" line={2} rot={[PI / 2, 0, 0]} />
    <Box p={[5.0, 0.25, 4.2]} s={[0.9, 0.5, 0.5]} color="#2b3350" line={2} />
    <Tree p={[-4.8, 0, -2.4]} s={1.3} sway={sway} leaf={tod === "night" ? "#1f5a3a" : "#3fae5a"} />
    <Bin p={[5.6, 0, -1.8]} color="#2f8c5a" /><Bin p={[6.6, 0, -1.8]} color="#2f6bff" />
    <group position={[-3.6, 0, 7.6]}><Cyl p={[0, 0.6, 0]} rt={0.06} h={1.2} color="#5a3420" line={2} /><Box p={[0, 1.3, 0]} s={[0.4, 0.35, 0.7]} color="#e5233a" line={3} /></group>
    {[-3.8, -2.9, 3.0, 4.2].map((x, i) => <Ball key={i} p={[x, 0.25, 4.6]} r={0.3} color={["#ff4fa0", "#ffd23a", "#ff7a29", "#c06aff"][i]} ink={0.03} />)}
    {/* neighbor yard: sandbag fortress, pump, flamingo */}
    <SandbagWall a={[HB[0] - 5.8, 5.0]} b={[HB[0] + 5.8, 5.0]} rows={5} fall={fall} />
    <SandbagWall a={[HB[0] - 5.8, -4.2]} b={[HB[0] - 5.8, 4.6]} rows={5} fall={fall} />
    <SandbagWall a={[HB[0] + 5.8, -4.2]} b={[HB[0] + 5.8, 4.6]} rows={5} fall={fall} />
    {tag > 0 ? <group position={[HB[0] - 3.2, 1.35, 5.33]} rotation={[0, 0, 0.12 * Math.sin(t * 2.5)]}><Cyl p={[0, 0.25, 0]} rt={0.015} h={0.5} color="#f4efe2" line={1} /><group scale={0.4 + 0.6 * Easing.out(Easing.back(2.5))(clamp(tag))}><SPlane k="tag10k" p={[0, -0.55, 0.02]} s={[1.6, 1.05]} px={[320, 210]} draw={(c, W, Hh) => { c.fillStyle = "#fff6d8"; c.beginPath(); c.moveTo(40, 0); c.lineTo(W, 0); c.lineTo(W, Hh); c.lineTo(40, Hh); c.lineTo(0, Hh / 2); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.fillStyle = "#e5233a"; c.font = "900 84px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$10,000", W / 2 + 18, Hh / 2 - 18); c.fillStyle = INK; c.font = "800 30px Inter, Arial"; c.fillText("SANDBAGS + PUMP", W / 2 + 18, Hh / 2 + 52); c.beginPath(); c.arc(24, Hh / 2, 8, 0, PI * 2); c.fill(); }} /></group></group> : null}
    <GenPump p={[HB[0] + 2.8, 0, 7.0]} t={t} run={pump} />
    {/* pump intake hose: from neighbor's basement window, over the sandbags, to the pump; discharge to the street drain */}
    <Tube pts={[[WIN_B[0], WIN_B[1], WIN_B[2] + 0.1], [WIN_B[0] + 0.5, 0.6, 4.3], [WIN_B[0] + 1.5, 1.75, 5.0], [WIN_B[0] + 2.6, 0.9, 6.1], [HB[0] + 2.8 + 1.55, 1.45, 7.0]]} r={0.12} color="#2b3350" />
    <Tube pts={[[HB[0] + 4.35, 0.75, 7.25], [HB[0] + 5.2, 0.35, 7.9], [HB[0] + 6.0, 0.12, 9.2], [HB[0] + 6.3, 0.1, 10.0]]} r={0.16} color="#2f6bff" />
    {pump > 0.05 ? <Tube pts={jetPts([HB[0] + 6.3, 0.12, 10.0], [0.6, 1.2, 2.2], 9.8, 0.0, 8)} r={0.1} color="#7fd0ff" o={0.75} ink={0} /> : null}
    <group position={[HB[0] - 4.2, 0, 6.3]}><Cyl p={[0, 0.6, 0]} rt={0.03} h={1.2} color="#2b3350" line={1} /><Ball p={[0, 1.4, 0]} r={0.28} s={[1.4, 1, 0.8]} color="#ff6fa8" ink={0.03} /><Cyl p={[0.25, 1.75, 0]} rt={0.05} h={0.6} color="#ff6fa8" line={1} /><Ball p={[0.3, 2.05, 0]} r={0.13} color="#ff6fa8" ink={0.03} /></group>
    <Tree p={[HB[0] + 4.5, 0, -2.5]} s={1.2} sway={sway} leaf={tod === "night" ? "#1f5a3a" : "#4fbf5a"} />
    {/* street lamps */}
    {[-11, 11.5, 26].map((x) => <StreetLamp key={x} p={[x, 0, 7.4]} on={tod === "night" ? 1 : 0} flip={x > 20} />)}
    {/* flood */}
    {flood > 0 ? <FloodSheet y={flood} x0={-26} x1={Math.min(40, front)} z0={-14} z1={22} t={t} color={tod === "night" ? "#23407a" : "#6a5a4a"} o={0.88} /> : null}
  </>);
};

/* =================== S0 2.33 – 6.45 "Hours before a massive flood... it's the only reason it survived." =================== */
const K0: Key[] = [
  { t: 2.2, pos: [-27, 17, 27], look: [-10, 0, 0], fov: 52 },
  { t: 4.3, pos: [-15, 10, 23], look: [-3, 1.5, 1], fov: 50 },
  { t: 6.6, pos: [-3.5, 4.6, 17.5], look: [0, 3.2, 1.5], fov: 50 },
];
const S0 = ({ t, f }: Ctx) => {
  const fl = Math.max(0, 1 - Math.abs(t - 3.85) * 7) + 0.6 * Math.max(0, 1 - Math.abs(t - 4.1) * 9);
  const glint = t > 5.6 ? Math.sin(PI * clamp((t - 5.6) / 0.7)) : 0;
  return (<>
    <Cam t={t} keys={K0} />
    <Lights warm={fl > 0.2 ? "#ffffff" : "#c8c4f0"} />
    <ambientLight intensity={fl * 1.4} />
    <Street t={t} tod="storm" winA={1} />
    {/* the swollen river, already lapping at its banks */}
    <FloodSheet y={-0.05 + 0.04 * Math.sin(t * 2)} x0={-22.5} x1={-15.5} z0={-30} z1={22} t={t} color="#3a5a9a" o={0.95} />
    {Array.from({ length: 10 }, (_, i) => <Cloud key={i} p={[-50 + ((i * 13 + t * 1.2) % 90), 14 + (i % 3) * 3.5, -30 - (i % 4) * 6]} s={3.4 + (i % 3)} color={["#4a4d70", "#5a5d7f", "#3d4062"][i % 3]} />)}
    <Bolt p={[-14, 15, -40]} h={24} o={fl} seed={5} />
    <GlowS p={[-14, 22, -42]} r={30} color="rgba(190,200,255,1)" o={fl * 0.7} />
    {/* flood warning sign by the bridge */}
    <group position={[-12.6, 0, 8.6]}><Cyl p={[0, 1.4, 0]} rt={0.07} h={2.8} color="#2b3350" line={2} /><SPlane k="floodwarn" p={[0, 3.1, 0.05]} s={[2.4, 1.2]} px={[400, 200]} draw={label("FLOOD\nWARNING", "#ffd23a", "#1b1b2a", 62)} /></group>
    <Person p={[4.6, 0, 4.45]} look={hero} f={f} pose={{ mood: "focus", lookX: -0.8, flip: true, armR: [0.2, 0.33], armRK: 1, seed: 1 }} />
    {glint > 0 ? <><GlowS p={[2.6, 6.3, 3.7]} r={1.3 * glint} color="rgba(255,255,230,1)" o={0.9} /><Poof p={[-2.2, 5.4, 3.8]} t={t} t0={5.62} s={0.9} color="#fff6b0" /></> : null}
  </>);
};

/* =================== S1 0 – 5.85 "Hours before a massive storm hit town, this man dragged a hose to his basement window..." =================== */
const S1T = 5.85;
const K1: Key[] = [
  { t: 0, pos: [3, 6.5, 22], look: [4, 14, -30], fov: 56 },
  { t: 1.9, pos: [3.6, 5.2, 19], look: [4, 6, -10], fov: 54 },
  { t: 3.3, pos: [5.6, 2.5, 14.5], look: [2.6, 1.75, 4.4], fov: 50 },
  { t: 4.6, pos: [2.6, 2.2, 13.2], look: [0.6, 1.55, 4.3], fov: 48 },
  { t: 5.95, pos: [0.8, 1.9, 12.2], look: [-1.0, 0.95, 4.1], fov: 48 },
];
const S1 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K1).pos;
  const w = walkX(t, 2.85, 5.0, 4.6, -0.9); const P: V3 = [w.x, 0, 4.45];
  const bend = seg(t, 5.0, 5.4, ease);
  // hand: carrying the nozzle at hip height, then reaching down into the window
  const tgtCarry: [number, number] = [0.2, 0.33];
  const tgtWin = toLocal(P, [WIN_A[0] + 0.15, WIN_A[1] + 0.12, WIN_A[2] + 0.3], cam, H, true);
  const tgt: [number, number] = [lerp(tgtCarry[0], clamp(tgtWin[0], 0.18, 0.4), bend), lerp(tgtCarry[1], Math.max(0.1, tgtWin[1]), bend)];
  const handW = toWorld(P, hand(H, tgt, 0, true, 0.12), cam);
  const inWin = t > 5.42; const noz: V3 = inWin ? [WIN_A[0] + 0.1, WIN_A[1] + 0.05, WIN_A[2] - 0.05] : handW;
  const reel: V3 = [5.0, 0.45, 4.2];
  const trail: V3 = [lerp(reel[0], P[0], 0.5), 0.06, 4.9 + 0.3 * Math.sin(P[0])];
  const hosePts: V3[] = [reel, [4.6, 0.06, 4.6], trail, [P[0] + 0.7, 0.06, 4.8], [noz[0] + (inWin ? 0.4 : 0.15), Math.max(0.08, noz[1] - 0.4), noz[2] + 0.3], noz];
  const flash = Math.max(0, 1 - Math.abs(t - 2.0) * 7) + 0.6 * Math.max(0, 1 - Math.abs(t - 2.25) * 9);
  const clouds = (t * 0.9);
  return (<>
    <Cam t={t} keys={K1} />
    <Lights warm={flash > 0.2 ? "#ffffff" : "#c8c4f0"} />
    <ambientLight intensity={flash * 1.5} />
    <Street t={t} tod="storm" winA={1} />
    {/* rolling storm clouds */}
    {Array.from({ length: 9 }, (_, i) => <Cloud key={i} p={[-40 + ((i * 13 + clouds * (1 + (i % 3) * 0.3)) % 80), 13 + (i % 3) * 3.5, -30 - (i % 4) * 6]} s={3.2 + (i % 3)} color={["#4a4d70", "#5a5d7f", "#3d4062"][i % 3]} />)}
    <Bolt p={[14, 14, -40]} h={22} o={flash} seed={3} />
    <GlowS p={[14, 22, -42]} r={30} color="rgba(190,200,255,1)" o={flash * 0.7} />
    <DustS t={t} c={[2, 2.5, 4]} area={[9, 3, 4]} color="rgba(120,200,90,.9)" fall={0} r={0.1} />
    <Tube pts={hosePts} r={0.075} color="#2fbf5a" />
    {!inWin ? <Box p={[noz[0], noz[1], noz[2] + 0.05]} s={[0.12, 0.12, 0.3]} color="#ffc23a" line={2} /> : <Box p={[noz[0], noz[1], noz[2] + 0.1]} s={[0.12, 0.12, 0.3]} color="#ffc23a" line={2} />}
    {t > 5.5 ? <GlowS p={[WIN_A[0], WIN_A[1] - 0.05, WIN_A[2] + 0.12]} r={0.35 + 0.35 * seg(t, 5.75, 6.0)} color="rgba(140,210,255,1)" o={0.7} /> : null}
    {/* "full blast": spray kicking back out of the window gap */}
    {t > 5.75 ? Array.from({ length: 10 }, (_, i) => { const u = (t * 2.6 + i / 10) % 1, a = -0.9 + (i / 9) * 1.8; return <GlowS key={i} p={[WIN_A[0] + Math.sin(a) * u * 0.9, WIN_A[1] + 0.1 + Math.sin(u * PI) * 0.45, WIN_A[2] + 0.15 + Math.cos(a) * u * 0.5]} r={0.07} color="rgba(220,245,255,1)" o={0.9 * (1 - u) * seg(t, 5.75, 6.0)} />; }) : null}
    <Person p={P} look={hero} f={f} pose={{ mood: t < 5.2 ? "focus" : "smirk", walk: w.ph, speed: w.sp, flip: true, armR: tgt, armRK: 1, hunch: bend * 0.7, lookX: bend > 0.5 ? 0.4 : -0.6, seed: 1 }} />
    {t < 5.42 ? <FaceGroup p={P}><HandGrip h={H} tgt={tgt} flip dz={0.2} /></FaceGroup> : null}
  </>);
};

/* =================== S2 5.85 – 9.55 "...and started flooding his own house." (inside the basement) =================== */
const K2: Key[] = [
  { t: 5.7, pos: [1.6, 1.0, 3.6], look: [-2.0, 2.3, -4.4], fov: 60 },
  { t: 7.4, pos: [1.3, 1.25, 3.0], look: [-1.6, 1.7, -4.4], fov: 58 },
  { t: 9.7, pos: [0.6, 1.9, 2.4], look: [-1.0, 0.6, -3.0], fov: 56 },
];
const S2 = ({ t, f }: Ctx) => {
  void f;
  const lvl = 0.95 * Easing.inOut(Easing.quad)(clamp((t - 6.1) / 3.4));
  const nozW: V3 = [-2.2, 2.72, -4.3];
  const flow = seg(t, 6.0, 6.4);
  const jet = jetPts(nozW, [0.35, 0.4, 2.4], 9.8, lvl, 10);
  const hit = jet[jet.length - 1];
  const fl = (y0: number, h: number) => Math.max(y0, lvl - h * 0.55 + 0.03 * Math.sin(t * 3 + y0 * 9)); // floats once the water reaches it
  return (<>
    <Cam t={t} keys={K2} />
    <ambientLight intensity={1.1} /><directionalLight position={[-3, 6, 3]} intensity={0.8} color="#b8d0ff" />
    <BasementRoom t={t} wall={["#8a93ab", "#7d86a0"]} win={1}>
      {/* the window: nozzle + hose poking through, grey daylight */}
      <GlowS p={[-2.2, 2.75, -4.3]} r={1.6} color="rgba(150,180,230,1)" o={0.35} />
      <Tube pts={[[-2.2, 3.2, -4.8], [-2.2, 2.95, -4.5], nozW]} r={0.075} color="#2fbf5a" />
      <Box p={[nozW[0], nozW[1], nozW[2] + 0.1]} s={[0.12, 0.12, 0.3]} color="#ffc23a" line={2} rot={[0.6, 0, 0]} />
      {flow > 0 ? <Tube pts={jet} r={0.09 * flow} color="#8fd8ff" o={0.85} ink={0} /> : null}
      {flow > 0 ? <><GlowS p={[hit[0], hit[1] + 0.15, hit[2]]} r={0.9} color="rgba(190,235,255,1)" o={0.55 + 0.2 * Math.sin(t * 30)} />
        {Array.from({ length: 8 }, (_, i) => { const u = (t * 2.2 + i / 8) % 1; const a = i * 2.4; return <GlowS key={i} p={[hit[0] + Math.cos(a) * u * 0.9, hit[1] + Math.sin(u * PI) * 0.6, hit[2] + Math.sin(a) * u * 0.9]} r={0.08} color="rgba(220,245,255,1)" o={0.9 * (1 - u)} />; })}</> : null}
      {/* stairs on the right */}
      {Array.from({ length: 8 }, (_, i) => <Box key={i} p={[4.6, 0.2 + i * 0.4, 1.8 - i * 0.55]} s={[1.4, 0.12, 0.5]} color="#a0703c" line={2} />)}
      <Box p={[3.85, 1.6, -0.2]} s={[0.08, 0.08, 4.8]} rot={[0.62, 0, 0]} color="#5a3420" line={2} />
      {/* water heater, washer, shelves */}
      <Cyl p={[-4.4, 1.2, -3.6]} rt={0.55} h={2.4} color="#e8eef8" /><Cyl p={[-4.4, 2.5, -3.6]} rt={0.12} h={0.4} color="#c0843a" line={2} />
      <Box p={[-3.3, 0.6, -3.9]} s={[1.0, 1.2, 0.9]} color="#f4f6fb" /><Cyl p={[-3.3, 0.6, -3.42]} rt={0.32} h={0.06} color="#9fd4ff" line={3} rot={[PI / 2, 0, 0]} />
      <Shelf p={[1.2, 0, -4.2]} w={3} rows={3} seed={4} wood="#6b4a32" />
      <Cyl p={[0.6, 0.3, -2.0]} rt={0.25} h={0.6} color="#e5233a" /><Cyl p={[1.1, 0.25, -2.3]} rt={0.22} h={0.5} color="#2f6bff" />
      {/* floating junk */}
      {[[-0.2, -2.4, 0.8, "#c0843a"], [1.3, -1.4, 0.6, "#d89a50"], [-2.6, -1.6, 0.7, "#b07a3a"], [2.6, -2.8, 0.9, "#c0843a"]].map(([x, z, s, c], i) => { const y = fl(0, s as number); return <Box key={i} p={[x as number + (y > 0 ? 0.08 * Math.sin(t + i) : 0), y + (s as number) / 2, z as number]} s={[s as number, (s as number) * 0.8, s as number]} rot={[0, i * 0.6 + (y > 0 ? 0.1 * Math.sin(t * 1.3 + i) : 0), y > 0.05 ? 0.06 * Math.sin(t * 2 + i) : 0]} color={c as string} line={3} />; })}
      <Duck p={[-0.6 + 0.1 * Math.sin(t), fl(0, 0.3) - 0.05, -1.4]} s={1.1} yaw={0.5 + t * 0.2} />
      <Cyl p={[-1.2, fl(0, 0.2) + 0.1, 0.9]} rt={0.35} h={0.2} color="#ffc23a" line={2} />
      <WaterBox p={[0, 0, 0]} s={[10.9, lvl, 8.9]} t={t} o={0.55} />
      {/* bulb */}
      <Cyl p={[0.5, 3.0, -1]} rt={0.015} h={0.6} color={INK} line={1} /><Ball p={[0.5, 2.62, -1]} r={0.16} color="#fff2b0" ink={0.02} /><GlowS p={[0.5, 2.62, -0.9]} r={1.5} color="rgba(255,220,140,1)" o={0.45} />
    </BasementRoom>
  </>);
};

/* =================== S3 9.55 – 12.72 "His neighbor leaned over the fence laughing." =================== */
const K3: Key[] = [
  { t: 9.4, pos: [1.2, 2.9, 13.2], look: [7.0, 2.0, 3.6], fov: 50 },
  { t: 12.9, pos: [4.4, 2.6, 11.0], look: [8.2, 2.1, 3.2], fov: 44 },
];
const NBF: V3 = [FX + 0.75, 0, 2.6]; // neighbor's spot behind the fence (his side)
const S3 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K3).pos;
  const w = walkX(t, 9.5, 10.35, 13.0, NBF[0]); const NP: V3 = [w.x, 0, NBF[2]];
  const lean = seg(t, 10.2, 10.7, ease), laugh = t > 11.55;
  const fenceTop = toLocal(NP, [FX, 1.8, NP[2]], cam, H, false);
  const bob = laugh ? Math.abs(Math.sin(t * 14)) * 0.06 : 0;
  const HP: V3 = [4.3, 0, 5.3];
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#d0ccf0" />
    <Street t={t} tod="storm" winA={1} />
    {Array.from({ length: 6 }, (_, i) => <Cloud key={i} p={[-30 + ((i * 15 + t) % 70), 15 + (i % 3) * 3, -32]} s={3.4} color={["#4a4d70", "#5a5d7f", "#3d4062"][i % 3]} />)}
    {/* hose still running into the window */}
    <Tube pts={[[5.0, 0.45, 4.2], [4.2, 0.06, 4.8], [1.5, 0.06, 5.2], [-1.2, 0.06, 4.6], [-1.85, 0.3, 4.0], [WIN_A[0] + 0.1, WIN_A[1] + 0.05, WIN_A[2] - 0.05]]} r={0.075} color="#2fbf5a" />
    <GlowS p={[WIN_A[0], WIN_A[1], WIN_A[2] + 0.12]} r={0.35} color="rgba(140,210,255,1)" o={0.6} />
    <Person p={HP} look={hero} f={f} pose={{ mood: "deadpan", lookX: 1, seed: 1 }} />
    <Person p={NP} look={nb} f={f} pose={{ mood: laugh ? "laugh" : "smirk", walk: w.ph, speed: w.sp, flip: t < 10.35, hunch: lean * 0.45, tilt: -lean * 0.08 + (laugh ? 0.05 * Math.sin(t * 7) : 0), squash: -bob, armL: [clamp(-fenceTop[0], 0.2, 0.35), fenceTop[1] + bob * 0.3], armLK: lean, arms: laugh ? "point" : undefined, armK: laugh ? seg(t, 11.55, 11.8) : 0, lookX: -1, seed: 2 }} />
  </>);
};

/* =================== S4 12.72 – 17.45 "Hey genius... you're supposed to keep the water out!" =================== */
const K4: Key[] = [
  { t: 12.6, pos: [5.0, 1.6, 8.6], look: [9.1, 2.5, 2.6], fov: 50 },
  { t: 15.2, pos: [5.6, 1.45, 7.6], look: [9.15, 2.6, 2.6], fov: 47 },
  { t: 17.6, pos: [6.0, 1.4, 7.0], look: [9.2, 2.65, 2.6], fov: 45 },
];
const S4 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K4).pos;
  const NP: V3 = [NBF[0], 0, NBF[2]];
  const fenceTop = toLocal(NP, [FX, 1.8, NP[2]], cam, H, false);
  const point = seg(t, 12.85, 13.1) * (1 - seg(t, 14.2, 14.6));
  const push = seg(t, 16.0, 16.25);
  const talk = (t > 12.75 && t < 14.7) || (t > 14.75 && t < 17.3);
  return (<>
    <Cam t={t} keys={K4} fovKick={[16.96]} />
    <Lights warm="#d8d0f0" />
    <Street t={t} tod="storm" winA={1} />
    {Array.from({ length: 6 }, (_, i) => <Cloud key={i} p={[-10 + ((i * 12 + t * 1.2) % 60), 14 + (i % 3) * 3, -30]} s={3.4} color={["#4a4d70", "#5a5d7f", "#3d4062"][i % 3]} />)}
    <Person p={NP} look={nb} f={f} pose={{ mood: t < 14.7 ? (t < 13.7 ? "grin" : "smirk") : t > 16.9 ? "laugh" : "grin", talking: talk, hunch: 0.4, tilt: -0.06, armL: [clamp(-fenceTop[0], 0.2, 0.35), fenceTop[1]], armLK: 1 - push, arms: push > 0 ? "box" : point > 0 ? "point" : undefined, armK: Math.max(point, push), lookX: -0.8, seed: 2 }} />
  </>);
};

/* =================== S5 17.45 – 23.15 "...spent ten grand on a fortress of sandbags and a giant generator pump" =================== */
const K5: Key[] = [
  { t: 17.3, pos: [13.75, 1.1, 9.5], look: [13.75, 0.85, 5.3], fov: 44 },
  { t: 19.2, pos: [13.4, 1.6, 10.2], look: [14.0, 1.0, 5.0], fov: 44 },
  { t: 20.6, pos: [10.5, 6.8, 20.5], look: [17.0, 1.4, 2.0], fov: 52 },
  { t: 22.2, pos: [22.0, 3.0, 15.5], look: [19.4, 1.6, 7.0], fov: 48 },
  { t: 23.3, pos: [22.2, 2.8, 14.4], look: [19.3, 1.7, 7.0], fov: 46 },
];
const S5 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K5).pos;
  const run = seg(t, 22.55, 22.8);
  const NP: V3 = [17.4, 0, 7.6];
  const pat = toLocal(NP, [18.9, 2.05, 7.0], cam, H, false);
  const tap = Math.max(0, Math.sin((t - 21.6) * 9)) * (t > 21.6 && t < 22.5 ? 1 : 0) * 0.03;
  return (<>
    <Cam t={t} keys={K5} impacts={[[22.6, 0.02]]} />
    <Lights warm="#d8d0f0" />
    <Street t={t} tod="storm" winA={1} pump={run} tag={Math.max(0.02, seg(t, 18.85, 19.1))} />
    {Array.from({ length: 7 }, (_, i) => <Cloud key={i} p={[-10 + ((i * 12 + t) % 70), 15 + (i % 3) * 3, -32]} s={3.6} color={["#4a4d70", "#5a5d7f", "#3d4062"][i % 3]} />)}
    <Person p={NP} look={nb} f={f} pose={{ mood: run > 0.5 ? "grin" : "smirk", armR: [clamp(pat[0], 0.25, 0.42), pat[1] + tap], armRK: seg(t, 20.8, 21.3), lookX: run > 0.5 ? -0.4 : 0.6, squash: run > 0 && run < 1 ? 0.05 : 0, seed: 2 }} />
  </>);
};

/* ---------- the neighbor's cosy, dry, carpeted basement (S6 + S13) ---------- */
const Cozy: React.FC<{ t: number; bend?: number; cracks?: number; flick?: number }> = ({ t, bend = 0, cracks = 0, flick = 1 }) => {
  const push = bend * 1.0;
  return (<BasementRoom t={t} wall={["#f0dcc0", "#e6cfb0"]} floor="carpet" win={0} bend={bend} cracks={cracks}>
    {/* sofa against the back wall (shoved forward when the wall buckles) */}
    <group position={[0.4, 0, -3.55 + push]} rotation={[bend * 0.08, bend * 0.1, 0]}>
      <Box p={[0, 0.4, 0]} s={[3.4, 0.8, 1.2]} color="#2fbfae" /><Box p={[0, 1.05, -0.5]} s={[3.4, 1.0, 0.3]} color="#2fbfae" />
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * 1.75, 0.7, 0]} s={[0.3, 0.8, 1.2]} color="#25a596" line={3} />)}
      {[-0.8, 0.8].map((x) => <Box key={x} p={[x, 0.95, 0]} s={[1.4, 0.25, 0.9]} color="#3fd8c4" line={2} />)}
      <Box p={[-0.9, 1.2, -0.2]} s={[0.6, 0.5, 0.2]} rot={[0, 0, 0.2]} color="#ffc23a" line={2} />
    </group>
    {/* coffee table + rug */}
    <Surface p={[0.4, 0.015, -1.2]} s={[4.2, 2.6]} rot={[-PI / 2, 0, 0]} kind="tile" a="#ffd36a" b="#f2c45a" unit={1.3} />
    <Box p={[0.4, 0.45, -1.3 + push * 0.4]} s={[1.8, 0.12, 0.9]} color="#8a5a32" /><Box p={[0.4, 0.2, -1.3 + push * 0.4]} s={[1.5, 0.4, 0.7]} color="#6b4224" line={2} />
    <Mug p={[0.0, 0.62, -1.2 + push * 0.4]} s={0.8} color="#e5233a" />
    {/* TV on the left */}
    <Box p={[-4.4, 0.45, -1.6]} s={[0.9, 0.9, 2.4]} color="#3a2f4a" />
    <group position={[-4.3, 1.75, -1.6]} rotation={[0, PI / 2, bend * 0.1 * Math.sin(t * 30)]}><Box p={[0, 0, -0.05]} s={[2.4, 1.4, 0.1]} color="#1b1b2a" line={3} /><SPlane k="tvgame" p={[0, 0, 0.02]} s={[2.2, 1.2]} px={[220, 120]} draw={(c, W, Hh) => { c.fillStyle = "#2fa04a"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "#fff"; c.lineWidth = 3; c.strokeRect(10, 10, W - 20, Hh - 20); c.beginPath(); c.moveTo(W / 2, 10); c.lineTo(W / 2, Hh - 10); c.stroke(); c.beginPath(); c.arc(W / 2, Hh / 2, 18, 0, PI * 2); c.stroke(); }} /></group>
    {flick > 0.5 ? <GlowS p={[-4.0, 1.75, -1.6]} r={1.6} color="rgba(120,255,160,1)" o={0.25} /> : null}
    {/* lamp, plant, pictures, shelf, gauge */}
    <Lamp p={[3.9, 0, -3.4 + push * 0.6]} h={2.5} />{flick > 0.5 ? <GlowS p={[3.9, 2.4, -3.2]} r={1.3} color="rgba(255,220,140,1)" o={0.5} /> : null}
    <Plant p={[-3.2, 0, -3.7 + push * 0.6]} s={1.1} />
    <Frame p={[-1.4, 2.3, -4.42 + bend * 1.0]} s={[1.0, 0.8]} art={1} rot={[0, 0, bend * 0.3]} />
    <Frame p={[2.4, 2.4, -4.42 + bend * 1.05]} s={[0.9, 0.7]} art={2} rot={[0, 0, -bend * 0.4]} />
    <SPlane k="gauge0" p={[4.3, 2.0, -4.42 + bend * 0.4]} s={[0.9, 0.9]} px={[180, 180]} draw={(c, W, Hh) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2, Hh / 2, W / 2 - 4, 0, PI * 2); c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.fillStyle = INK; c.font = "800 24px Inter, Arial"; c.textAlign = "center"; c.fillText("HUMIDITY", W / 2, 58); c.font = "900 52px Inter, Arial"; c.fillStyle = "#2f9e5a"; c.fillText("0%", W / 2, 118); }} />
    {/* pump intake pipe: from the window down to a sump in the corner */}
    <Tube pts={[[-2.2, 2.95, -4.5], [-2.6, 2.6, -4.2], [-4.2, 1.2, -4.1], [-4.6, 0.1, -3.9]]} r={0.1} color="#2b3350" />
    <Cyl p={[-4.6, 0.03, -3.9]} rt={0.5} h={0.06} color="#5a6078" line={2} />
    {/* hanging bulb */}
    <Cyl p={[0.6, 3.0, -1.6]} rt={0.015} h={0.6} color={INK} line={1} />
    <group position={[0.6, 3.3, -1.6]} rotation={[0, 0, bend * 0.4 * Math.sin(t * 6)]}><Ball p={[0, -0.7, 0]} r={0.15} color={flick > 0.5 ? "#fff2b0" : "#8a8a7a"} ink={0.02} /></group>
    {flick > 0.5 ? <GlowS p={[0.6, 2.6, -1.5]} r={1.4} color="rgba(255,220,140,1)" o={0.45} /> : null}
  </BasementRoom>);
};

/* =================== S6 23.15 – 25.25 "...to keep his own basement completely dry." =================== */
const K6: Key[] = [
  { t: 23.0, pos: [4.4, 3.0, 3.8], look: [-0.8, 0.6, -2.6], fov: 60 },
  { t: 25.4, pos: [3.2, 2.7, 3.6], look: [-0.4, 0.9, -3.2], fov: 56 },
];
const S6 = ({ t }: Ctx) => {
  const ok = seg(t, 24.65, 24.9);
  return (<>
    <Cam t={t} keys={K6} />
    <ambientLight intensity={1.4} /><directionalLight position={[3, 6, 4]} intensity={0.9} color="#ffe0b0" />
    <Cozy t={t} />
    {ok > 0 ? <group position={[4.3, 2.0, -4.2]} scale={0.3 + 0.7 * Easing.out(Easing.back(3))(ok)}><SPlane k="drycheck" p={[0, 0, 0]} s={[1.6, 0.6]} px={[320, 120]} draw={label("✔ DRY", "#2fd46a", "#ffffff", 72)} /></group> : null}
    <DustS t={t} c={[0, 1.6, -1]} area={[4, 1.5, 3]} color="rgba(255,230,180,.8)" r={0.04} />
  </>);
};

/* =================== S7 25.25 – 28.55 "Enjoy your indoor swimming pool! I'll be dry as a bone." =================== */
const K7: Key[] = [
  { t: 25.1, pos: [7.6, 2.8, 18.0], look: [7.3, 1.9, 3.8], fov: 50 },
  { t: 26.6, pos: [7.3, 2.6, 17.4], look: [7.1, 1.7, 4.2], fov: 50 },
  { t: 28.7, pos: [7.5, 2.5, 16.8], look: [7.3, 1.8, 4.0], fov: 49 },
];
const S7 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K7).pos;
  const NP: V3 = [NBF[0], 0, NBF[2]], HP: V3 = [5.1, 0, 5.6];
  const TR = 26.32, TF = 0.85;
  const wind = seg(t, 25.95, TR, Easing.in(Easing.quad)) * (1 - seg(t, TR, TR + 0.25));
  const hold: [number, number] = [lerp(0.28, 0.12, wind), lerp(0.62, 0.78, wind)];
  const relW = toWorld(NP, hand(H, [0.2, 0.7], 0, true, 0.2), camAt(TR, K7).pos);
  const land: V3 = [6.1, 0.11, 6.4];
  const v: V3 = [(land[0] - relW[0]) / TF, (land[1] - relW[1] + 0.5 * 9.8 * TF * TF) / TF, (land[2] - relW[2]) / TF];
  const d = t - TR; let rp: V3, rr: V3;
  if (d < 0) { rp = toWorld(NP, hand(H, hold, 0, true, 0.2), cam); rr = [0.3, 0, 0.4]; }
  else if (d < TF) { rp = [relW[0] + v[0] * d, relW[1] + v[1] * d - 4.9 * d * d, relW[2] + v[2] * d]; rr = [PI / 2 * clamp(d / TF) + d * 6, d * 3, 0]; }
  else { const b = d - TF; const hop = b < 0.3 ? Math.sin(PI * b / 0.3) * 0.18 : 0; const wob = b < 0.9 ? Math.sin(b * 26) * 0.18 * (1 - b / 0.9) : 0; rp = [land[0] - 0.2 * clamp(b / 0.4), land[1] + hop, land[2]]; rr = [PI / 2 + wob, 0, wob * 0.6]; }
  const talk1 = t > 25.3 && t < 26.7, talk2 = t > 27.1 && t < 28.2;
  const fenceTop = toLocal(NP, [FX, 1.8, NP[2]], cam, H, false);
  return (<>
    <Cam t={t} keys={K7} />
    <Lights warm="#d8d0f0" />
    <Street t={t} tod="storm" winA={1} pump={1} />
    {Array.from({ length: 6 }, (_, i) => <Cloud key={i} p={[-6 + ((i * 12 + t) % 60), 15 + (i % 3) * 3, -32]} s={3.4} color={["#4a4d70", "#5a5d7f", "#3d4062"][i % 3]} />)}
    <Tube pts={[[5.0, 0.45, 4.2], [4.2, 0.06, 4.8], [1.5, 0.06, 5.2], [-1.2, 0.06, 4.6], [-1.85, 0.3, 4.0], [WIN_A[0] + 0.1, WIN_A[1] + 0.05, WIN_A[2] - 0.05]]} r={0.075} color="#2fbf5a" />
    <SwimRing p={rp} rot={rr} r={0.5} />
    <Person p={HP} look={hero} f={f} pose={{ mood: "deadpan", lookX: d > TF - 0.3 && d < TF + 1.2 ? 0.2 : 1, hunch: d > TF && d < TF + 1.1 ? 0.25 : 0, seed: 1 }} />
    <Person p={NP} look={nb} f={f} pose={{ mood: t < TR + 0.2 ? "grin" : t < 27.05 ? "laugh" : "smirk", talking: talk1 || talk2, hunch: 0.3, flip: true, armR: hold, armRK: t < TR + 0.05 ? 1 : 1 - seg(t, TR + 0.05, TR + 0.3), arms: t > 27.05 ? "chest" : undefined, armK: seg(t, 27.05, 27.3), armL: [clamp(fenceTop[0], 0.2, 0.35), fenceTop[1]], armLK: 1, squash: wind * 0.06, lookX: -1, seed: 2 }} />
  </>);
};

/* =================== S8 28.55 – 30.62 "He didn't argue. He just shut the window..." =================== */
const K8: Key[] = [
  { t: 28.4, pos: [1.6, 1.35, 9.2], look: [-1.4, 0.85, 3.8], fov: 56 },
  { t: 30.8, pos: [1.2, 1.3, 8.6], look: [-1.5, 0.8, 3.8], fov: 54 },
];
const S8 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K8).pos;
  const P: V3 = [-1.05, 0, 4.55];
  const reach = seg(t, 29.1, 29.55, ease) * (1 - seg(t, 30.15, 30.4));
  const shut = seg(t, 29.75, 30.05, Easing.in(Easing.quad));
  const winK = lerp(1, 0.14, shut), th = winK * 1.15;
  const edge: V3 = [WIN_A[0], 0.676 - 0.44 * Math.cos(th), 3.62 + 0.44 * Math.sin(th) + 0.04];
  const tg = toLocal(P, edge, cam, H, true);
  const rest: [number, number] = [0.2, 0.33];
  const tgt: [number, number] = [lerp(rest[0], clamp(tg[0], 0.15, 0.45), reach), lerp(rest[1], Math.max(0.08, tg[1]), reach)];
  const rain = seg(t, 29.0, 30.6) * 0.45;
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#c8c8e8" />
    <Street t={t} tod="storm" winA={winK} />
    <Tube pts={[[1.5, 0.06, 5.6], [-0.2, 0.06, 5.2], [-1.2, 0.06, 4.6], [-1.85, 0.3, 4.0], [WIN_A[0] + 0.1, WIN_A[1] + 0.05, WIN_A[2] - 0.05]]} r={0.075} color="#2fbf5a" />
    <Rain t={t} c={[-1, 2, 5.5]} s={[10, 8]} o={rain} />
    <Person p={P} look={hero} f={f} pose={{ mood: "deadpan", flip: true, armR: tgt, armRK: 1, hunch: reach * 0.7, lookX: reach > 0.3 ? 0.3 : -0.5, seed: 1 }} />
  </>);
};

/* =================== S9 30.62 – 31.72 "...and drove away." =================== */
const K9: Key[] = [
  { t: 30.5, pos: [3.0, 1.4, 15.0], look: [-6.0, 1.2, 11.0], fov: 50 },
  { t: 31.9, pos: [2.6, 1.5, 14.6], look: [-9.0, 1.1, 10.8], fov: 48 },
];
const S9 = ({ t, f }: Ctx) => {
  const d = Math.max(0, t - 30.85); const cx = -3.5 - 0.5 * 9 * d * d; const CP: V3 = [cx, 0, 11.0];
  return (<>
    <Cam t={t} keys={K9} />
    <Lights warm="#c0c4e8" />
    <Street t={t} tod="storm" winA={0.14} car={false} />
    <Rain t={t} c={[-3, 2.5, 12]} s={[14, 9]} o={0.5} />
    <Car p={CP} yaw={PI} color="#2f6bff" wheelRot={(-3.5 - cx) / 0.42} />
    <Person p={[cx, -0.25, 11.45]} look={hero} f={f} shadow={false} pose={{ mood: "deadpan", lookX: -0.6, seed: 1 }} />
    {d > 0 ? [0, 1, 2, 3, 4].map((i) => { const u = (t * 3 + i / 5) % 1; return <GlowS key={i} p={[cx + 1.4 + u * 1.2, 0.25 + Math.sin(u * PI) * 0.5, 11.0 + (i % 2 ? 1 : -1) * 0.9]} r={0.18} color="rgba(200,225,255,1)" o={0.7 * (1 - u) * clamp(d * 3)} />; }) : null}
    <GlowS p={[cx + 2.1, 0.7, 11.6]} r={0.4} color="rgba(255,60,60,1)" o={0.7} /><GlowS p={[cx + 2.1, 0.7, 10.4]} r={0.4} color="rgba(255,60,60,1)" o={0.7} />
  </>);
};

/* =================== S10 31.72 – 34.78 "That night, the river swallowed the entire street." =================== */
const K10: Key[] = [
  { t: 31.6, pos: [-18, 15, 30], look: [-7, 0, 2], fov: 50 },
  { t: 34.9, pos: [5, 12.5, 30], look: [9, 0, 2], fov: 50 },
];
const S10 = ({ t }: Ctx) => {
  const rise = seg(t, 32.3, 34.4, Easing.inOut(Easing.quad));
  const front = lerp(-15.5, 42, seg(t, 32.6, 34.3, Easing.inOut(Easing.sin)));
  const lv = 0.05 + 1.15 * rise;
  const fl = Math.max(0, 1 - Math.abs(t - 32.95) * 6) + 0.5 * Math.max(0, 1 - Math.abs(t - 33.25) * 10);
  return (<>
    <Cam t={t} keys={K10} />
    <ambientLight intensity={0.75 + fl * 1.6} /><directionalLight position={[-6, 10, 6]} intensity={0.5} color="#8aa0ff" />
    <Street t={t} tod="night" car={false} pump={1} nbLit={1} lit={0} winA={0.14} flood={lv} front={front} />
    <Ball p={[-30, 34, -88]} r={4} color="#e8ecff" ink={0} /><GlowS p={[-30, 34, -86]} r={12} color="rgba(200,210,255,1)" o={0.35} />
    {Array.from({ length: 8 }, (_, i) => <Cloud key={i} p={[-40 + ((i * 13 + t * 1.5) % 90), 22 + (i % 3) * 3, -45]} s={4.5} color={["#1d2040", "#262a4f", "#181a36"][i % 3]} />)}
    <Bolt p={[-6, 18, -40]} h={26} o={fl} seed={7} />
    <FloodSheet y={lv - 0.3} x0={-22.5} x1={-15.5} z0={-30} z1={22} t={t} color="#23407a" o={0.95} />
    {/* white foam along the advancing front */}
    {front < 40 && front > -15 ? Array.from({ length: 10 }, (_, i) => <GlowS key={i} p={[front + Math.sin(i * 3 + t * 4) * 0.4, lv + 0.1, -10 + i * 3]} r={0.9} color="rgba(220,235,255,1)" o={0.55} />) : null}
    <Rain t={t} c={[-2, 6, 18]} s={[30, 22]} o={0.42} />
  </>);
};

/* =================== S11 34.78 – 43.45 sunrise: the dry house snaps + caves; the flooded house stands =================== */
const K11: Key[] = [
  { t: 34.7, pos: [13, 1.8, 26], look: [16, 9, -30], fov: 54 },
  { t: 36.4, pos: [14.2, 3.6, 23], look: [15.8, 3.2, 0], fov: 52 },
  { t: 39.9, pos: [14.6, 3.4, 22], look: [15.9, 2.6, 0], fov: 52 },
  { t: 41.4, pos: [1.8, 3.4, 20.5], look: [0.4, 3.3, 0], fov: 52 },
  { t: 43.6, pos: [1.0, 3.2, 18.8], look: [0.4, 3.4, 0], fov: 52 },
];
const SNAP = 37.52, CAVE = 38.75;
const S11 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K11).pos;
  const sunY = lerp(-2, 11, seg(t, 34.8, 37.5, Easing.out(Easing.quad)));
  const crack = seg(t, 37.1, SNAP, Easing.in(Easing.quad));
  const split = t < SNAP ? 0 : Math.min(1, Easing.out(Easing.back(1.8))(clamp((t - SNAP) / 0.45)));
  const sink = 1.9 * seg(t, CAVE, CAVE + 0.8, Easing.in(Easing.quad));
  const NP: V3 = [13.2, 0, 8.8];
  const jb = (() => { const j0 = SNAP + 0.12, jd = 0.36; const jt = clamp((t - j0) / jd); return { air: t > j0 && t < j0 + jd ? Math.sin(jt * PI) * 0.45 : 0, x: -0.6 * Easing.out(Easing.quad)(jt), sq: t > j0 - 0.1 && t < j0 ? -0.12 : t >= j0 + jd && t < j0 + jd + 0.2 ? -0.15 : 0 }; })();
  const NPj: V3 = [NP[0] + jb.x, jb.air, NP[2]];
  const cTgtL: [number, number] = [-0.25, 0.44], cTgtR: [number, number] = [0.25, 0.44];
  const HP: V3 = [1.6, 0, 7.6];
  const sip = Math.max(0, Math.sin((t - 41.6) * 1.6)) * (t > 41.6 && t < 43.5 ? 1 : 0);
  const mugT: [number, number] = [0.26, lerp(0.42, 0.66, sip)];
  return (<>
    <Cam t={t} keys={K11} impacts={[[SNAP, 0.05], [CAVE + 0.75, 0.06]]} />
    <Lights warm="#ffd0a0" />
    <Street t={t} tod="sunrise" mud={1} fall={0.55} split={split} crack={crack} sink={sink} winA={0.14} />
    <Ball p={[22, sunY, -85]} r={6} color="#ffe08a" ink={0} /><GlowS p={[22, sunY + 0.5, -82]} r={26} color="rgba(255,190,110,1)" o={0.7} />
    {[[-6, 0.4], [4, 1.2], [11, 0.9], [24, 1.6]].map(([x, z], i) => <Surface key={i} p={[x, 0.02, 6 + z]} s={[2.6 + i, 1.4]} rot={[-PI / 2, 0, 0]} kind="plain" a="#8fb0d0" b="#8fb0d0" />)}
    {/* mud splash when the house caves */}
    {t > CAVE + 0.55 ? Array.from({ length: 14 }, (_, i) => { const w0: V3 = [17 + (hashN(i) - 0.5) * 9, 0.2, 3.6 + hashN(i + 5) * 1.5]; const dr = drop(w0, [(hashN(i + 9) - 0.5) * 6, 4 + hashN(i + 2) * 4, 1.5 + hashN(i + 3) * 2.5], 16, 0.1, t - CAVE - 0.55); return <Ball key={i} p={dr.p} r={0.12 + hashN(i + 1) * 0.14} s={[1, dr.landed ? 0.3 : 1, 1]} color="#5a3a1e" ink={0.02} />; }) : null}
    {t > SNAP ? <DustS t={t} c={[17, 3, 4]} area={[5, 3, 2]} color="rgba(200,170,130,.8)" fall={0.25} r={0.15} /> : null}
    {/* neighbor watching, carpet in his arms */}
    <Person p={NPj} sy={0} look={nb} f={f} pose={{ mood: t < SNAP ? "worry" : "shock", armL: cTgtL, armR: cTgtR, armLK: 1, armRK: 1, squash: jb.sq, air: jb.air > 0 ? 1 : 0, sweat: t > SNAP ? 0.8 : 0, nerv: t > SNAP && t < 39.5 ? 0.6 : 0.2, lookX: 0.3, seed: 2 }} />
    <FaceGroup p={NPj}><CarpetRoll p={[0, 0.44 * H, 0.28]} L={2.3} r={0.3} /><HandGrip h={H} tgt={cTgtL} dz={0.6} /><HandGrip h={H} tgt={cTgtR} dz={0.6} /></FaceGroup>
    {/* hero by his intact house with a mug */}
    <Person p={HP} look={hero} f={f} pose={{ mood: "smile", armR: mugT, armRK: 1, lookX: t < 40.5 ? 1 : 0.2, seed: 1 }} />
    <FaceGroup p={HP}><Mug p={hand(H, mugT, 0, false, 0.25)} s={0.9} color="#ffffff" /><HandGrip h={H} tgt={mugT} dz={0.45} /></FaceGroup>
    {t > 42.8 ? <><GlowS p={[3.6, 4.6, 3.8]} r={0.9 * Math.sin(PI * clamp((t - 42.8) / 0.6))} color="rgba(255,255,230,1)" o={0.95} /><Poof p={[-2.5, 4.0, 3.8]} t={t} t0={42.85} s={0.8} color="#fff6b0" /></> : null}
  </>);
};
const hashN = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- cross-section diorama (S12 + S15): soil block, basement walls cut, house on top ---------- */
const CW = 6.9, CH = 3.4, XS = 5.7, YS = 7;
const Section: React.FC<{ t: number; wet?: number; mud?: number; top?: number; inner?: number; sky: string[] }> = ({ t, wet = 0, mud = 0, top = 0, inner = 0, sky }) => (<>
  <SPlane k={"secsky" + sky.join()} p={[0, 6, -40]} s={[120, 80]} px={[32, 256]} draw={grad(...sky)} />
  <SoilSection X={XS} Y={YS} Z={7} cav={[CW, CH, 7]} wet={wet} mud={mud} t={t} />
  {/* basement walls + floor (cut faces) */}
  {[-1, 1].map((sd) => <Box key={sd} p={[sd * (CW / 2 - 0.15), -CH / 2, 0.06]} s={[0.3, CH, 0.12]} color="#b9b4aa" line={3} />)}
  <Box p={[0, -CH - 0.1, 0.06]} s={[CW, 0.25, 0.12]} color="#b9b4aa" line={3} />
  <House p={[0, 0, -3.5]} w={6.8} d={7} H={4.8} color="#e8e2d4" roof="#5a6078" door="#2f6bff" />
  {/* water inside the basement (front overlay) */}
  {inner > 0.005 ? <><mesh position={[0, -CH + (inner * CH) / 2, 0.04]}><planeGeometry args={[CW - 0.6, inner * CH]} /><meshBasicMaterial color="#2f8fff" transparent opacity={0.72} depthWrite={false} /></mesh>
    <mesh position={[0, -CH + inner * CH, 0.05]}><planeGeometry args={[CW - 0.6, 0.1]} /><meshBasicMaterial color="#bfe8ff" /></mesh></> : null}
  {/* flood water lying on the ground on both sides */}
  {top > 0.01 ? [-1, 1].map((sd) => <WaterBox key={sd} p={[sd * (CW / 2 + 0.1 + (XS - CW / 2 - 0.1) / 2), 0, -3.5]} s={[(XS - CW / 2 - 0.1) * clamp(top * 1.5), 0.55 * top, 6.98]} t={t} o={0.7} />) : null}
</>);

/* =================== S12 43.45 – 51.08 "You see, when floodwater soaks the earth ... hundreds of tons of force." =================== */
const K12: Key[] = [
  { t: 43.3, pos: [0, 0.6, 27.5], look: [0, -1.6, 0], fov: 46 },
  { t: 47.6, pos: [0, 0.2, 26], look: [0, -2.0, 0], fov: 46 },
  { t: 51.3, pos: [0, -0.2, 24.5], look: [0, -2.3, 0], fov: 46 },
];
const S12 = ({ t }: Ctx) => {
  const top = seg(t, 44.05, 44.7), wet = seg(t, 44.8, 46.6, Easing.inOut(Easing.quad)), mud = seg(t, 46.3, 47.0);
  const ark = seg(t, 48.05, 48.5);
  const W0 = 49.0, wy = (dt: number) => Math.max(0.55, 10.5 - 0.5 * 120 * dt * dt);
  const k = ark * (t > 49.2 ? 1 + 0.15 * Math.max(0, 1 - (t - 49.2) * 3) : 1);
  return (<>
    <Cam t={t} keys={K12} impacts={[[49.42, 0.06]]} />
    <Lights warm="#fff0d8" />
    <Section t={t} wet={wet} mud={mud} top={top} sky={["#4f8fe8", "#9fd0ff", "#e8f6ff"]} />
    <PushArrows x={CW / 2} ys={[-0.9, -2.0, -3.0]} k={Math.min(1, k)} t={t} color="#ff5a3a" z={0.35} L={1.9} />
    {t > W0 ? [-1, 1].map((sd) => <Weight key={sd} p={[sd * 4.6, wy(t - W0), -2.2]} s={0.85} label="100 T" />) : null}
    {t > 49.4 ? [-1, 1].map((sd) => <Poof key={sd} p={[sd * 4.6, 0.6, -1]} t={t} t0={49.4} s={0.7} color="#c8a070" />) : null}
  </>);
};

/* =================== S13 51.08 – 54.7 "An empty basement has nothing to fight back, so the walls buckle" =================== */
const K13: Key[] = [
  { t: 50.9, pos: [0.3, 1.6, 4.3], look: [0.2, 1.55, -4.5], fov: 58 },
  { t: 54.9, pos: [0.2, 1.55, 2.3], look: [0.1, 1.5, -4.5], fov: 56 },
];
const S13 = ({ t }: Ctx) => {
  const creak = t > 52.3 && t < 54.2 ? 0.03 * (0.5 + 0.5 * Math.sin(t * 3)) * seg(t, 52.3, 53.2) : 0;
  const bend = Math.max(creak, 0.75 * seg(t, 54.2, 54.55, Easing.out(Easing.back(1.6))));
  const flick = t > 54.25 && t < 54.7 ? (Math.sin(t * 70) > 0 ? 1 : 0) : 1;
  return (<>
    <Cam t={t} keys={K13} impacts={[[54.3, 0.05]]} quake={t > 52.6 && t < 54.2 ? 0.004 : 0} />
    <ambientLight intensity={flick ? 1.3 : 0.7} /><directionalLight position={[3, 6, 4]} intensity={0.8} color="#ffd0b0" />
    <Cozy t={t} bend={bend} cracks={seg(t, 54.25, 54.5)} flick={flick} />
    {t > 52.4 ? <DustS t={t} c={[0, 2.6, -2.5]} area={[4, 0.8, 1.5]} color="rgba(210,190,160,.85)" fall={0.4} r={0.05} /> : null}
  </>);
};

/* =================== S14 54.7 – 57.25 "...like a fist crushing an empty plastic bottle." =================== */
const K14: Key[] = [
  { t: 54.5, pos: [2.6, 2.5, 6.8], look: [0, 2.6, 0], fov: 50 },
  { t: 57.4, pos: [2.0, 2.2, 5.6], look: [0, 2.3, 0], fov: 50 },
];
const S14 = ({ t }: Ctx) => {
  const TOP = 1.06 + 2.4 + 0.2, LOW = 1.06 + 2.4 * 0.55 + 0.2;
  const fy = t < 55.45 ? lerp(9, TOP, Easing.in(Easing.quad)(clamp((t - 54.85) / 0.6))) : lerp(TOP, LOW, Easing.out(Easing.quad)(clamp((t - 55.45) / 0.4)));
  const crush = clamp((TOP - fy) / (TOP - LOW));
  const lift = seg(t, 56.6, 57.2);
  return (<>
    <Cam t={t} keys={K14} impacts={[[55.5, 0.04]]} />
    <ambientLight intensity={1.2} /><directionalLight position={[3, 8, 5]} intensity={1.1} color="#fff0d8" /><directionalLight position={[-4, 3, 2]} intensity={0.5} color="#9ab8ff" />
    <SPlane k="studio14" p={[0, 4, -10]} s={[40, 30]} px={[32, 256]} draw={grad("#1d1450", "#4a2a8a", "#8a4ab0")} />
    <GlowS p={[0, 3, -6]} r={7} color="rgba(255,200,255,1)" o={0.25} />
    {/* table */}
    <Box p={[0, 0.95, 0]} s={[6, 0.22, 3.4]} color="#b07a3a" /><Surface p={[0, 1.065, 0]} s={[5.9, 3.3]} rot={[-PI / 2, 0, 0]} kind="plank" a="#c0884a" b="#b07a3a" unit={1.2} />
    {[[-2.7, -1.4], [2.7, -1.4], [-2.7, 1.4], [2.7, 1.4]].map(([x, z], i) => <Box key={i} p={[x, 0.42, z]} s={[0.22, 0.85, 0.22]} color="#6b4224" line={3} />)}
    <Bottle p={[0, 1.07, 0]} crush={crush} />
    <Bottle p={[-1.9, 1.07, -0.9]} s={0.85} fill={0.92} />
    {t > 55.45 ? <Poof p={[0, 2.2, 0.3]} t={t} t0={55.5} s={0.8} color="#dff4ff" /> : null}
    <Fist p={[0, fy + lift * 6, 0]} s={0.75} />
    <Shadow3 p={[0, 1.08, 0]} r={0.9 + crush * 0.3} />
  </>);
};
const Shadow3: React.FC<{ p: V3; r: number }> = ({ p, r }) => <mesh position={p} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[r, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} /></mesh>;

/* =================== S15 57.25 – 61.92 "By filling his basement first, he used the water inside to push right back out." =================== */
const K15: Key[] = [
  { t: 57.1, pos: [-11, 0.4, 22], look: [0, -2.0, 0], fov: 46 },
  { t: 62.1, pos: [9, 0.0, 22.5], look: [0, -2.2, 0], fov: 46 },
];
const S15 = ({ t, f }: Ctx) => {
  const inner = 0.93 * seg(t, 57.45, 58.7, Easing.inOut(Easing.quad));
  const inA = seg(t, 58.6, 59.1), outA = seg(t, 60.5, 60.9);
  const ok = seg(t, 61.2, 61.45);
  return (<>
    <Cam t={t} keys={K15} />
    <Lights warm="#e8fff8" />
    <Section t={t} wet={1} mud={1} top={1} inner={inner} sky={["#2fa0b0", "#8fe0e0", "#e0fff8"]} />
    <PushArrows x={CW / 2} ys={[-1.0, -2.3]} k={inA} t={t} color="#ff5a3a" z={0.35} L={2.0} />
    <PushArrows x={CW / 2 - 0.35} ys={[-1.0, -2.3]} k={outA} t={t} color="#2f8fff" out z={0.4} L={2.0} />
    {ok > 0 ? <group position={[0, -1.7, 0.6]} scale={0.3 + 0.7 * Easing.out(Easing.back(3))(ok)}><SPlane k="okbal" p={[0, 0, 0]} s={[2.4, 0.9]} px={[320, 120]} draw={label("✔ BALANCED", "#2fd46a", "#ffffff", 46)} /></group> : null}
    <Person p={[-4.6, 0, -1.2]} h={H * 0.8} look={hero} f={f} pose={{ mood: t > 60.5 ? "smirk" : "smile", arms: "chest", armK: 0.0, lookX: 0.6, seed: 1 }} />
  </>);
};

/* =================== S16 61.92 – 64.62 "His neighbor saved his carpet... and lost his house." =================== */
const K16: Key[] = [
  { t: 61.8, pos: [15.6, 2.4, 14.4], look: [15.6, 2.0, 9.0], fov: 44 },
  { t: 63.4, pos: [15.6, 2.8, 15.4], look: [15.8, 2.2, 8.5], fov: 46 },
  { t: 64.8, pos: [15.2, 7.8, 22.5], look: [16.6, 2.4, 3.0], fov: 50 },
];
const S16 = ({ t, f }: Ctx) => {
  const NP: V3 = [15.6, 0, 9.0];
  const hug = 0.03 * Math.sin(t * 2.2);
  const cL: [number, number] = [-0.25, 0.43 + hug], cR: [number, number] = [0.25, 0.43 + hug];
  return (<>
    <Cam t={t} keys={K16} />
    <Lights warm="#ffe0c0" />
    <Street t={t} tod="day" mud={1} fall={0.55} split={1} sink={1.9} winA={0.14} />
    <Cloud p={[22, 14, -40]} s={3} /><Cloud p={[2, 16, -46]} s={3.5} />
    {t > 62.45 ? <GlowS p={[NP[0] + 0.6, 1.75, NP[2] + 0.6]} r={0.6 * Math.sin(PI * clamp((t - 62.45) / 0.5))} color="rgba(255,255,220,1)" o={0.9} /> : null}
    <Person p={NP} look={nb} f={f} pose={{ mood: t < 63.55 ? "smile" : "sad", armL: cL, armR: cR, armLK: 1, armRK: 1, sweat: t > 63.6 ? 0.7 : 0, hunch: t > 63.6 ? 0.35 : 0, lookX: t < 63.55 ? 0 : -0.3, seed: 2 }} />
    <FaceGroup p={NP}><CarpetRoll p={[0, (0.43 + hug) * H, 0.28]} L={2.3} r={0.3} /><HandGrip h={H} tgt={cL} dz={0.6} /><HandGrip h={H} tgt={cR} dz={0.6} /></FaceGroup>
  </>);
};

/* =================== S17 64.62 – 67.3 "He ruined his basement... and saved everything." =================== */
const K17: Key[] = [
  { t: 64.5, pos: [0.4, 2.3, 12.0], look: [-0.6, 1.9, 5.2], fov: 48 },
  { t: 66.0, pos: [0.6, 2.5, 12.6], look: [-0.5, 2.0, 5.2], fov: 48 },
  { t: 67.4, pos: [1.6, 6.4, 25.5], look: [0, 4.6, 0], fov: 52 },
];
const S17 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K17).pos;
  const HP: V3 = [-0.6, 0, 5.4];
  const tip = seg(t, 64.8, 65.15, ease) * (1 - seg(t, 65.7, 65.95));
  const bT: [number, number] = [0.27, lerp(0.38, 0.5, tip)];
  const bW = toWorld(HP, hand(H, bT, 0, false, 0.35), cam);
  const pour = t > 64.95 && t < 65.75;
  const joy = seg(t, 66.1, 66.4);
  const bow = seg(t, 66.0, 66.9);
  return (<>
    <Cam t={t} keys={K17} />
    <Lights warm="#fff2d8" />
    <Street t={t} tod="day" mud={1} fall={0.55} split={1} sink={1.9} winA={0.14} />
    <Cloud p={[-10, 15, -40]} s={3} /><Cloud p={[12, 17, -46]} s={3.5} />
    <Ball p={[-24, 22, -80]} r={5} color="#fff2a0" ink={0} /><GlowS p={[-24, 22, -78]} r={16} color="rgba(255,240,170,1)" o={0.5} />
    {bow > 0 ? <SPlane k="rainbow" p={[0, 6, -28]} s={[44, 22]} px={[512, 256]} o={0.85 * bow} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); ["#ff3b3b", "#ff9a2e", "#ffe23a", "#3fd85a", "#3fa0ff", "#7a5aff"].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 14; c.beginPath(); c.arc(W / 2, Hh, Hh * 0.92 - i * 14, PI, 2 * PI); c.stroke(); }); }} /> : null}
    {/* bucket in hand, tipping out */}
    {joy < 0.5 ? <group position={bW} rotation={[0, 0, tip * 1.6]}><Cyl p={[0, -0.25, 0]} rt={0.32} rb={0.25} h={0.5} color="#9aa3b8" line={3} /><Cyl p={[0, -0.02, 0]} rt={0.29} h={0.03} color="#5a7ab8" line={1} /></group> : <Cyl p={[0.2, 0.25, 6.0]} rt={0.32} rb={0.25} h={0.5} color="#9aa3b8" line={3} />}
    {pour ? <Tube pts={jetPts([bW[0] + 0.3, bW[1] - 0.1, bW[2]], [1.2, 0.3, 0.6], 9.8, 0.03, 8)} r={0.08} color="#8fd8ff" o={0.85} ink={0} /> : null}
    {t > 65.1 ? <Surface p={[0.6, 0.025, 6.0]} s={[1.6 * seg(t, 65.1, 65.6), 1.0 * seg(t, 65.1, 65.6) + 0.01]} rot={[-PI / 2, 0, 0]} kind="plain" a="#8fc8f0" b="#8fc8f0" /> : null}
    <Person p={HP} look={hero} f={f} pose={{ mood: joy > 0.5 ? "laugh" : t > 65.6 ? "smirk" : "deadpan", armR: bT, armRK: 1 - joy, arms: joy > 0 ? "up" : t > 65.6 ? "shrug" : undefined, armK: joy > 0 ? joy : seg(t, 65.6, 65.9), lookX: 0.2, squash: joy > 0 && joy < 1 ? -0.06 : 0, seed: 1 }} />
  </>);
};

// voiceover opening (0-17.45 s) differs from the first script draft: scenes are re-timed to the real words via piecewise time maps
const pw = (pts: [number, number][]) => (t: number) => { let i = 0; while (i < pts.length - 2 && t > pts[i + 1][0]) i++; const [a0, b0] = pts[i], [a1, b1] = pts[i + 1]; return b0 + ((t - a0) * (b1 - b0)) / (a1 - a0); };
const mapS2 = pw([[0, 6.3], [2.33, 9.56]]), mapS1 = (t: number) => t - 5.4, mapS3 = pw([[12.27, 9.55], [14.46, 12.72]]);
const mapS4 = pw([[14.46, 12.72], [15.5, 14.7], [16.1, 15.95], [16.9, 16.9], [17.45, 17.45]]);
const S2o = ({ t, f }: Ctx) => <S2 t={mapS2(t)} f={f} />, S1o = ({ t, f }: Ctx) => <S1 t={mapS1(t)} f={f} />, S3o = ({ t, f }: Ctx) => <S3 t={mapS3(t)} f={f} />, S4o = ({ t, f }: Ctx) => <S4 t={mapS4(t)} f={f} />;
const CUTS = [0, 2.33, 6.45, 12.27, 14.46, 17.45, 23.15, 25.25, 28.55, 30.62, 31.72, 34.78, 43.45, 51.08, 54.7, 57.25, 61.92, 64.62, 67.3];
const TINT = ["rgba(40,90,200,.08)", "rgba(60,60,140,.10)", "rgba(60,60,140,.10)", "rgba(60,60,140,.08)", "rgba(60,60,140,.06)", "rgba(60,60,140,.06)", "rgba(255,170,80,.06)", "rgba(60,60,140,.06)", "rgba(40,60,140,.10)", "rgba(40,60,140,.10)", "rgba(20,30,110,.16)", "rgba(255,140,80,.06)", "rgba(80,160,255,.04)", "rgba(200,40,40,.08)", "rgba(110,40,200,.08)", "rgba(40,200,190,.05)", "rgba(255,200,140,.05)", "rgba(255,230,140,.05)"];
export const FloodBasement: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const si = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  const S = [S2o, S0, S1o, S3o, S4o, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17];
  const BG = ["#1a2238", "#3a3d66", "#3a3d66", "#3a3d66", "#3a3d66", "#3a3d66", "#4a2a1a", "#3a3d66", "#3a3d66", "#3a3d66", "#0a0c24", "#ff9a6a", "#9fd0ff", "#4a2a1a", "#2a1a50", "#8fe0e0", "#9fd0ff", "#9fd0ff"];
  const TR: Trans[] = ["ghost", "flash", "zoom", "ghost", "whip", "ghost", "iris", "ghost", "zoom", "ghost", "flash", "ghost", "iris", "zoom", "whip", "flash", "ghost", "whip"];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      {S.map((Sc, i) => <Scene key={i} first={i === 0} start={CUTS[i]} end={CUTS[i + 1]} bg={BG[i]} trans={TR[i]}>{(c) => <Sc {...c} />}</Scene>)}
      <Grade t={t} shaft={false} tint={TINT[si]} />
      <Captions />
    </AbsoluteFill>
  );
};
void Frame; void Lamp; void Plant; void Chair; void Monitor; void Mug; void Arrow3D; void Sandbag; void SwimRing; void Fist; void Bottle; void CarpetRoll; void SoilSection; void PushArrows; void Weight; void Rain; void Poof; void drop; void label; void THREE; void Cyl;
