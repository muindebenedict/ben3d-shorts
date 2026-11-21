// "Every man on Earth vanished" — 10 scenes, 9:16 720x1280 30fps, 43.99 s voiceover (trimmed).
// S1  town square dawn: clock tower clicks to 6:14, crane down, every man vanishes, dropped things fall.
// S2  vertical crane up a stacked world: café (mid-sentence) -> overpass car (mid-drive) -> airliner (mid-flight).
// S3a control tower: controllers keep calling flight 214 (orbit).    S3b empty cockpit (push between seats, bank).
// S4  highway: top-down drone -> descend beside a driverless convertible scraping the rail.
// S5  noon: low angle up a pylon -> substation sparks, city blacks out -> food trucks roll to a stop.
// S6  operating room: SURGEONS ON DUTY counter rolls to 0, pull back to empty clogs + gown.
// S7  sunset: women step into the abandoned job slots under a beam carrying the world; it bends, holds.
// S8  Copenhagen canal at dusk -> fly through the lab window -> scientist opens the freezer -> rows of vials.
// S9  night: one vial outweighs the gold on a balance; pulse lights a field of cradles (future generations).
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Lights, Clock, Grade, seg, lerp, clamp, V3 } from "../style/kit";
import { Shelf, Frame, Lamp, Monitor, Chair, Cabinet, Plant } from "../style/props";
import { Cam, Key, camAt, FaceGroup, hand, Bench, Bin, StreetLamp, Hydrant, Mug, Stars, HangLamp, Extrude, Globe } from "../style/extra";
import { SPlane, GlowS, DustS, Poof, Bubble, Ring, ClockFace, Tree, Fountain, Pigeon, Briefcase, Newspaper, Car, Truck, Plane, Cloud, Pylon, Wire, Spark, TrafficLight, ORLamp, IVStand, GableHouse, Boat, Bike, Vial, Freezer, Balance, panPos, GoldBar, Cradle, BlockS } from "../style/extra2";
import { Captions } from "../Main";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
const PI = Math.PI;

/* ---------- scene wrapper: 5 transition kinds ---------- */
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

/* ---------- helpers ---------- */
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
// puppet-local (billboard) offset -> world, and back (IK hand targets in puppet-height units)
const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
// ballistic drop: start w0, velocity v, gravity g, floor y. returns pos and landing time
const drop = (w0: V3, v: V3, g: number, floor: number, d: number) => { const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, w0[1] - floor))) / g; const q = Math.min(Math.max(0, d), tl); return { p: [w0[0] + v[0] * q, Math.max(floor, w0[1] + v[1] * q - 0.5 * g * q * q), w0[2] + v[2] * q] as V3, tl, landed: d >= tl }; };
// jump-back reaction (anticipation squash -> parabolic hop -> landing squash)
const jumpBack = (t: number, j0: number, jd = 0.38, hgt = 0.5) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0, Easing.linear) : t < j0 + jd ? 0.12 : -0.2 * land; return { air, sq, jt: Easing.out(Easing.quad)(jt) }; };

const men: Look[] = [
  { skin: "#f1d0b0", body: "#2d3142", outfit: "suit", tie: "#e5233a", hair: "grey", glasses: true, shoe: "#1b1b2a" },
  { skin: "#c98e62", body: "#1d4fa0", outfit: "suit", tie: "#ffc23a", hair: "short", hairColor: "#111", shoe: "#1b1b2a" },
  { skin: "#fbe3c8", body: "#22a867", outfit: "hoodie", hair: "swept", hairColor: "#5a3420", shoe: "#1b1b2a" },
  { skin: "#8d5a3a", body: "#ff7a29", outfit: "shirt", hair: "short", hairColor: "#111", shoe: "#2b1a12" },
  { skin: "#f6d6bd", body: "#e5233a", outfit: "hoodie", hair: "short", hairColor: "#3b2a1a", shoe: "#f4f4f4" },
  { skin: "#fbe3c8", body: "#3f7bff", outfit: "blazer", shirt: "#fff", hair: "swept", hairColor: "#1b1b2a", shoe: "#1b1b2a" },
];
const women: Look[] = [
  { skin: "#fbe3c8", body: "#ff4fa0", outfit: "blazer", shirt: "#fff", hair: "long", hairColor: "#3b2416", lashes: true, shoe: "#7a1a3a" },
  { skin: "#e0b48c", body: "#7c4dff", outfit: "shirt", hair: "bob", hairColor: "#1a1010", lashes: true, shoe: "#2b3350" },
  { skin: "#a86b45", body: "#2fbfd0", outfit: "hoodie", hair: "pony", hairColor: "#111", lashes: true, shoe: "#1b1b2a" },
  { skin: "#f6d6bd", body: "#ffc23a", outfit: "shirt", hair: "long", hairColor: "#c47a2a", lashes: true, glasses: true, shoe: "#5a3420" },
  { skin: "#8d5a3a", body: "#e5483f", outfit: "blazer", shirt: "#ffe0a0", hair: "bob", hairColor: "#2a1a12", lashes: true, shoe: "#1b1b2a" },
  { skin: "#f1d0b0", body: "#22a867", outfit: "hoodie", hair: "long", hairColor: "#111", lashes: true, shoe: "#2b3350" },
];
const sci: Look = { skin: "#f6d6bd", body: "#f4f6fb", outfit: "labcoat", shirt: "#7a54d6", hair: "pony", hairColor: "#c4652a", glasses: true, lashes: true, badge: "#2fd46a", shoe: "#2b3350" };

/* =================== S1 0 – 5.69  "At exactly 6:14 AM, every man on Earth vanished." =================== */
const VAN = 4.78;
const K1: Key[] = [
  { t: 0, pos: [0, 10.6, -5.0], look: [0, 10.55, -14], fov: 46 },
  { t: 0.95, pos: [0, 10.5, -5.7], look: [0, 10.5, -14], fov: 46 },
  { t: 2.15, pos: [0.8, 8.6, 3.2], look: [0, 0.8, -2.6], fov: 52 },
  { t: 3.3, pos: [1.4, 4.2, 11.2], look: [0, 1.25, -1.6], fov: 56 },
  { t: 4.75, pos: [1.0, 3.8, 10.4], look: [0, 1.2, -1.6], fov: 56 },
  { t: 5.95, pos: [1.5, 4.1, 11.4], look: [0, 1.25, -1.8], fov: 58 },
];
const vk1 = (t: number, d: number) => seg(t, VAN + d, VAN + d + 0.32, Easing.in(Easing.quad));
const m2x = (t: number) => lerp(3.8, 1.5, seg(t, 1.4, VAN + 0.5, Easing.linear));
const m5x = (t: number) => lerp(-3.8, 2.6, seg(t, 0, VAN + 0.5, Easing.linear));
const S1 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K1).pos;
  const minute = t < 0.87 ? 13 + Math.max(0, Math.sin(t * 40)) * 0.02 : 13 + Easing.out(Easing.back(3))(clamp((t - 0.87) / 0.12));
  // men
  const P1: V3 = [-2.05, 0, 0.0], P2: V3 = [m2x(t), 0, -2.4], P3: V3 = [1.05, 0, 0.8], P4: V3 = [-1.2, 0, -3.8], P5: V3 = [m5x(t), 0, -7.2];
  const d1 = 0.0, d2 = 0.05, d3 = 0.02, d4 = 0.08, d5 = 0.11;
  // dropped things
  const tdN = VAN + 0.12, camN = camAt(tdN, K1).pos, wN = toWorld(P1, [0, 0.56 * 3.3, 0.24], camN), yawN = yawTo(camN, P1);
  const dN = t - tdN, dlN = (-1.1 + Math.sqrt(1.21 + 2.2 * (wN[1] - 0.04))) / 1.1, qN = Math.min(Math.max(dN, 0), dlN), landN = clamp(qN / dlN);
  const newsP: V3 = [wN[0] + 0.5 * qN + 0.3 * Math.sin(qN * 7) * (1 - landN), Math.max(0.04, wN[1] - (1.1 * qN + 0.55 * qN * qN)), wN[2] + 0.4 * qN];
  const tdB = VAN + d2 + 0.12, camB = camAt(tdB, K1).pos, wB = toWorld([m2x(tdB), 0, -2.4], hand(3.2, [0.21, 0.3], 0, true, 0.1).map((v, i) => i === 1 ? v - 0.25 : v) as V3, camB);
  const bc = drop(wB, [-0.75, 0.6, 0.1], 20, 0.22, t - tdB), tipB = bc.landed ? Easing.out(Easing.bounce)(clamp((t - tdB - bc.tl) / 0.35)) : 0;
  const tdM = VAN + d3 + 0.1, camM = camAt(tdM, K1).pos, wM = toWorld(P3, hand(3.2, [0.24, 0.42], 0, true, 0.14).map((v, i) => i === 1 ? v + 0.12 : v) as V3, camM);
  const mc = drop(wM, [0.15, 1.0, 0.35], 20, 0.18, t - tdM), puddle = mc.landed ? seg(t, tdM + mc.tl, tdM + mc.tl + 0.6) : 0;
  const tdP = VAN + d4 + 0.1, camP = camAt(tdP, K1).pos, wP = toWorld(P4, hand(3.0, [0.2, 0.74], 0, false, 0.12), camP);
  const pc = drop(wP, [0.1, 0.4, 0.2], 20, 0.05, t - tdP);
  // women
  const j1 = jumpBack(t, VAN + 0.3), W1: V3 = [-0.35 - 0.45 * j1.jt, j1.air, 0.6];
  const W2: V3 = [-3.0, 0, -2.6], W3: V3 = [2.8, 0, -5.0];
  const shock = t > VAN + 0.25;
  const pig: V3[] = [[0.6, 0, 2.6], [-0.9, 0, 2.2], [1.8, 0, 1.9], [-1.9, 0, 3.0]];
  return (<>
    <Cam t={t} keys={K1} fovKick={[VAN + 0.06]} />
    <Lights warm="#ffc59a" />
    <SPlane k="sky1" p={[0, 22, -80]} s={[220, 80]} px={[32, 256]} draw={grad("#2a2a7a", "#8a4aa0", "#ff8a6a", "#ffcf8a")} />
    <Ball p={[-16, 4.5 + t * 0.12, -72]} r={5} color="#ffe08a" ink={0} /><GlowS p={[-16, 5 + t * 0.12, -70]} r={18} color="rgba(255,190,110,1)" o={0.8} />
    <Surface p={[0, 0, -12]} s={[64, 64]} rot={[-PI / 2, 0, 0]} kind="tile" a="#d2a57c" b="#c4966e" unit={1.3} />
    {/* clock tower */}
    <group position={[0, 0, -14]}>
      <Box p={[0, 6.5, 0]} s={[3.6, 13, 3.6]} color="#c0704f" />
      <Surface p={[0, 6.5, 1.81]} s={[3.6, 13]} kind="brick" a="#c8785a" b="#b8684c" unit={1.2} />
      <Box p={[0, 10.6, 1.86]} s={[3.4, 3.4, 0.1]} color="#e8dcc4" line={3} />
      <ClockFace p={[0, 10.6, 1.93]} r={1.45} h={6} m={minute} />
      <Box p={[0, 13.25, 0]} s={[4.2, 0.5, 4.2]} color="#e8dcc4" />
      {[[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].map(([x, z], i) => <Box key={i} p={[x, 14.7, z]} s={[0.45, 2.4, 0.45]} color="#c0704f" line={3} />)}
      <Ball p={[0, 14.5, 0]} r={0.75} color="#ffc23a" /><Box p={[0, 16.05, 0]} s={[4.2, 0.4, 4.2]} color="#e8dcc4" />
      <Cyl p={[0, 17.8, 0]} rt={0} rb={3.0} h={3.1} color="#3fa08a" /><Ball p={[0, 19.5, 0]} r={0.25} color="#ffc23a" />
      <Box p={[0, 1.4, 1.83]} s={[1.5, 2.8, 0.1]} color="#5a2e18" line={3} /><Box p={[0, 3.2, 1.86]} s={[2.1, 0.3, 0.2]} color="#e8dcc4" line={2} />
      {[-1.2, 1.2].map((x) => <Box key={x} p={[x, 6.6, 1.86]} s={[0.6, 1.4, 0.08]} color="#2a2f5a" line={3} />)}
    </group>
    <GlowS p={[0, 10.6, -11.6]} r={2.6} color="rgba(255,220,140,1)" o={0.25} />
    {/* buildings around the square */}
    {[[-1, -3, 11, "#e0a86a"], [-1, -11.5, 15, "#c27a5a"], [-1, -20, 12, "#e4b07a"], [1, -3, 12, "#d4885a"], [1, -11.5, 16, "#e0a86a"], [1, -20, 13, "#b8704e"]].map(([s, z, hh, col], i) =>
      <BlockS key={i} p={[(s as number) * 10.8, 0, z as number]} s={[7, hh as number, 8]} color={col as string} face={(s as number) < 0 ? "+x" : "-x"} seed={i + 3} lit={0.25} off="rgba(60,30,40,.32)" />)}
    {[-11, -4.5, 4.5, 11].map((x, i) => <BlockS key={"b" + i} p={[x, 0, -27]} s={[6, 12 + (i % 2) * 5, 5]} color={["#c27a5a", "#d99a62", "#e0a86a", "#a0605a"][i]} seed={i + 9} lit={0.3} off="rgba(60,30,40,.32)" />)}
    {/* square dressing */}
    <Fountain p={[4.2, 0, -8.5]} t={t} />
    <Tree p={[-5.2, 0, -6]} s={1.2} /><Tree p={[5.6, 0, -2.5]} s={1.1} leaf="#2f9e5a" /><Tree p={[-5.6, 0, 2.2]} s={1.15} />
    <StreetLamp p={[-3.6, 0, -1.0]} on={0.7} /><StreetLamp p={[3.8, 0, -4.2]} flip on={0.7} /><StreetLamp p={[-3.6, 0, -9.5]} on={0.7} />
    <Bench p={[-4.2, 0, 0.6]} rotY={PI / 2} /><Bench p={[3.6, 0, 1.6]} rotY={-PI / 2} /><Bin p={[-3.3, 0, 1.8]} /><Hydrant p={[3.0, 0, 3.6]} />
    <group position={[-5.4, 0, -11]}><Box p={[0, 1.1, 0]} s={[1.8, 2.2, 1.3]} color="#2f8c5a" /><Box p={[0, 2.35, 0.3]} s={[2.2, 0.15, 1.9]} rot={[0.2, 0, 0]} color="#e5233a" line={3} /><SPlane k="kiosk" p={[0, 1.4, 0.67]} s={[1.5, 0.6]} px={[200, 80]} draw={label("NEWS", "#fffaf0", "#e5233a", 54)} /></group>
    {/* bunting across the square */}
    <Wire a={[-3.6, 5.6, -1.0]} b={[3.8, 5.6, -4.2]} sag={0.5} color="#2b3350" r={0.02} />
    {Array.from({ length: 9 }, (_, i) => { const u = (i + 0.5) / 9; return <SPlane key={i} k={"flag" + (i % 3)} p={[lerp(-3.6, 3.8, u), 5.6 - 4 * 0.5 * u * (1 - u) - 0.25, lerp(-1.0, -4.2, u)]} rot={[0, -0.4, Math.sin(t * 2 + i) * 0.1]} s={[0.5, 0.5]} px={[64, 64]} draw={(c, W, H) => { c.fillStyle = ["#e5233a", "#ffc23a", "#2f8cff"][i % 3]; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(3, 3); c.lineTo(W - 3, 3); c.lineTo(W / 2, H - 3); c.closePath(); c.fill(); c.stroke(); }} />; })}
    <DustS t={t} c={[0, 1.5, -1]} area={[4, 4, 3]} color="rgba(255,220,170,.9)" />
    {/* pigeons: peck, then burst into the air when the men vanish */}
    {pig.map((pp, i) => { const d = t - (VAN + 0.12 + i * 0.04); const fly = d > 0; const sd = i % 2 ? 1 : -1;
      return <Pigeon key={i} p={fly ? [pp[0] + sd * d * 1.6, d * 3.4 + d * d * 1.2, pp[2] - d * 1.8] : [pp[0], 0, pp[2]]} yaw={fly ? (sd > 0 ? 0.4 : PI - 0.4) : i * 1.3} flap={fly ? f * 1.4 : 0} s={0.75} />; })}
    {/* --- the men --- */}
    <Person p={P1} h={3.3} look={men[0]} f={f} pose={{ mood: "deadpan", armR: [0.13, 0.56], armL: [-0.13, 0.56], lookX: 0, vanish: vk1(t, d1) }} shadow={vk1(t, d1) < 0.6} />
    {t < tdN ? <FaceGroup p={P1}><Newspaper p={[0, 0.56 * 3.3, 0.24]} s={1.05} /></FaceGroup> : <Newspaper p={newsP} rot={[-PI / 2 * landN, yawN, 0.35 * Math.sin(qN * 7) * (1 - landN)]} s={1.05} />}
    <Person p={P2} h={3.2} look={men[1]} f={f} pose={{ mood: "deadpan", flip: true, walk: (3.4 - P2[0]) * WALK, speed: t < VAN + 0.5 ? 0.6 : 0, armR: [0.21, 0.3], armRK: 1, vanish: vk1(t, d2) }} shadow={vk1(t, d2) < 0.6} />
    {t < tdB ? <FaceGroup p={P2}><Briefcase p={hand(3.2, [0.21, 0.3], 0, true, 0.1).map((v, i) => i === 1 ? v - 0.25 : v) as V3} /></FaceGroup> : <Briefcase p={[bc.p[0] - 0.15 * tipB, lerp(bc.p[1], 0.09, tipB), bc.p[2]]} rot={[-PI / 2 * tipB, yawTo(camB, [m2x(tdB), 0, -2.4]), 0]} />}
    <Person p={P3} h={3.2} look={men[2]} f={f} pose={{ mood: t < VAN ? (Math.sin(t * 5) > 0 ? "grin" : "smile") : "smile", flip: true, armR: [0.24, 0.42], armL: [-0.2, 0.5 + 0.04 * Math.sin(t * 6)], armLK: 0.6, lookX: 0, vanish: vk1(t, d3) }} shadow={vk1(t, d3) < 0.6} />
    {t < tdM ? <FaceGroup p={P3}><Mug p={hand(3.2, [0.24, 0.42], 0, true, 0.14).map((v, i) => i === 1 ? v + 0.12 : v) as V3} s={1.2} /></FaceGroup> : <Mug p={mc.p} rot={[0, 0, mc.landed ? PI / 2 : -(t - tdM) * 8]} s={1.2} />}
    {puddle > 0 ? <SPlane k="pud1" p={[mc.p[0] + 0.25, 0.025, mc.p[2] + 0.1]} rot={[-PI / 2, 0, 0]} s={[1.3 * puddle + 0.01, 0.9 * puddle + 0.01]} px={[128, 96]} draw={(c, W, H) => { c.fillStyle = "#5a3214"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.45, H * 0.4, 0, 0, 7); c.fill(); c.stroke(); }} /> : null}
    <Person p={P4} h={3.0} look={men[3]} f={f} pose={{ mood: "smile", armR: [0.2, 0.74], lookX: 0.6, vanish: vk1(t, d4) }} shadow={vk1(t, d4) < 0.6} />
    {t < tdP ? <FaceGroup p={P4}><Box p={hand(3.0, [0.2, 0.74], 0, false, 0.12)} s={[0.14, 0.3, 0.05]} color="#1b1b2a" line={2} /></FaceGroup> : <Box p={pc.p} s={[0.14, 0.3, 0.05]} rot={[pc.landed ? -PI / 2 : (t - tdP) * 6, 0, 0.3]} color="#1b1b2a" line={2} />}
    <Person p={P5} h={2.9} look={men[4]} f={f} pose={{ mood: "smile", walk: (P5[0] + 3.8) * WALK * 0.75, speed: t < VAN + 0.5 ? 1 : 0, lookX: 1, vanish: vk1(t, d5) }} shadow={vk1(t, d5) < 0.6} />
    {[[P1, d1, 3.3], [P2, d2, 3.2], [P3, d3, 3.2], [P4, d4, 3.0], [P5, d5, 2.9]].map(([P, d, h], i) => <Poof key={i} p={[(P as V3)[0], (h as number) * 0.62, (P as V3)[2] + 0.2]} t={t} t0={VAN + (d as number) + 0.16} s={1.0} />)}
    {/* --- the women stay --- */}
    <Person p={W1} sy={0} h={3.2} look={women[0]} f={f} pose={{ mood: !shock ? (Math.sin(t * 4) > 0.3 ? "laugh" : "smile") : t < 5.4 ? "shock" : "worry", lookX: shock ? 1 : 1, squash: j1.sq, air: j1.air > 0 ? 1 : 0, arms: t > 5.25 ? "head" : undefined, armK: seg(t, 5.25, 5.45), nerv: shock ? 0.7 : 0, sweat: t > 5.2 ? 1 : 0, tilt: j1.air > 0 ? -0.08 : 0 }} />
    <Person p={W2} h={3.0} look={women[1]} f={f} pose={{ mood: shock ? "shock" : "smile", armR: [0.2, 0.33], armL: shock ? [-0.06, 0.7] : undefined, armLK: seg(t, VAN + 0.3, VAN + 0.5), lookX: shock ? 0.4 : -0.5, nerv: shock ? 0.6 : 0 }} />
    <FaceGroup p={W2}><Box p={hand(3.0, [0.2, 0.33], 0, false, 0.1).map((v, i) => i === 1 ? v - 0.32 : v) as V3} s={[0.55, 0.6, 0.3]} color="#ffc23a" line={2} /></FaceGroup>
    <Person p={W3} h={2.9} look={women[2]} f={f} pose={{ mood: shock ? "shock" : "deadpan", armR: [0.12, 0.55], lookX: shock ? -Math.sin(f * 0.25) : 0, nerv: shock ? 0.6 : 0, squash: t > VAN + 0.35 && t < VAN + 0.55 ? -0.06 : 0 }} />
    <FaceGroup p={W3}><Box p={hand(2.9, [0.12, 0.55], 0, false, 0.12)} s={[0.14, 0.28, 0.05]} color="#1b1b2a" line={2} /></FaceGroup>
    {void cam}
  </>);
};

/* =================== S2 5.69 – 8.98  "Mid-sentence. Mid-drive. Mid-flight." (vertical crane up) =================== */
const DT = 6.6; // overpass deck top
const K2: Key[] = [
  { t: 5.45, pos: [0.4, 2.7, 8.6], look: [0.2, 1.75, 0], fov: 54 },
  { t: 6.25, pos: [0.2, 2.8, 8.4], look: [0.1, 1.95, 0], fov: 54 },
  { t: 6.65, pos: [0.0, 5.8, 7.6], look: [-0.2, 6.6, -3], fov: 54 },
  { t: 7.1, pos: [-0.4, 8.2, 7.6], look: [-0.6, 7.4, -3], fov: 52 },
  { t: 7.5, pos: [-0.6, 11.8, 6.6], look: [-0.2, 14.2, -7], fov: 54 },
  { t: 7.95, pos: [0.4, 15.4, 3.4], look: [0.5, 15.9, -8], fov: 54 },
  { t: 9.2, pos: [2.6, 15.2, 3.8], look: [2.6, 15.6, -8], fov: 54 },
];
const SEN = 6.0, DRV = 6.92, FLY = 7.92;
const carX2 = (t: number) => -4.2 * (t - DRV);
const planeX2 = (t: number) => -5.25 + 6.2 * (t - FLY);
const S2 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K2).pos;
  const man: V3 = [1.1, 0, 0.3], wom: V3 = [-1.1, 0, 0.3];
  const vS = seg(t, SEN, SEN + 0.3, Easing.in(Easing.quad)), vD = seg(t, DRV, DRV + 0.3, Easing.in(Easing.quad)), vF = seg(t, FLY, FLY + 0.35, Easing.in(Easing.quad));
  const cx = carX2(t), cyaw = PI + 0.12 * seg(t, DRV + 0.2, DRV + 1.2) * Math.sin((t - DRV) * 2.2);
  const driver: V3 = [cx, DT + 0.85, -3.0 + 0.45];
  const px = planeX2(t), pitch = -0.08 * seg(t, FLY + 0.3, FLY + 1.4), bank = 0.12 * seg(t, FLY + 0.3, FLY + 1.4);
  const shocked = t > SEN + 0.15;
  return (<>
    <Cam t={t} keys={K2} />
    <Lights warm="#fff2d8" />
    <SPlane k="sky2" p={[0, 18, -60]} s={[200, 70]} px={[32, 256]} draw={grad("#3f8fff", "#7fc4ff", "#cfeaff")} />
    <GlowS p={[14, 22, -55]} r={10} color="rgba(255,240,200,1)" o={0.8} /><Ball p={[14, 22, -58]} r={3} color="#fff6c0" ink={0} />
    {[[-9, 13, -22, 1.6], [7, 19, -30, 2.0], [-4, 21, -40, 2.4], [10, 11, -26, 1.4], [-12, 17, -18, 1.3]].map(([x, y, z, s], i) => <Cloud key={i} p={[x + t * 0.3, y, z]} s={s} />)}
    {/* ground: street + café under the overpass */}
    <Surface p={[0, 0, -4]} s={[60, 40]} rot={[-PI / 2, 0, 0]} kind="tile" a="#cfc6b8" b="#c2b9aa" unit={1.4} />
    <Box p={[0, 2.9, -5.6]} s={[16, 5.8, 0.3]} color="#7a4a2a" />
    <Surface p={[0, 2.9, -5.44]} s={[16, 5.8]} kind="brick" a="#a8583a" b="#9a4e33" unit={1.3} />
    <SPlane k="cafewin" p={[-2.6, 2.1, -5.4]} s={[3.6, 2.6]} px={[360, 260]} frame="#2b3350" draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffe3a0"); g.addColorStop(1, "#ffb860"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "#8a4a28"; c.fillRect(0, H * 0.7, W, H * 0.3); for (let i = 0; i < 5; i++) { c.fillStyle = ["#e5233a", "#fff", "#2f8cff", "#ffc23a", "#2fd46a"][i]; c.beginPath(); c.arc(40 + i * 64, H * 0.66, 18, 0, 7); c.fill(); } c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); }} />
    <Box p={[1.8, 1.5, -5.4]} s={[1.6, 3.0, 0.12]} color="#2f8c5a" line={3} />
    <SPlane k="cafesign" p={[0, 4.3, -5.38]} s={[4.2, 0.9]} px={[420, 90]} draw={label("CAFÉ  ☕", "#2f8c5a", "#fffaf0", 64)} />
    {Array.from({ length: 8 }, (_, i) => <Box key={i} p={[-4 + i * 1.15, 3.55, -4.9]} s={[1.15, 0.12, 1.0]} rot={[0.35, 0, 0]} color={i % 2 ? "#fffaf0" : "#e5233a"} line={2} />)}
    {/* bar table + mugs */}
    <Cyl p={[0, 0.8, 0.1]} rt={0.08} h={1.6} color="#2b3350" line={2} /><Cyl p={[0, 0.05, 0.1]} rt={0.5} h={0.1} color="#2b3350" line={2} /><Cyl p={[0, 1.62, 0.1]} rt={0.75} h={0.08} color="#fffaf0" />
    <Mug p={[-0.3, 1.85, 0.2]} s={1.2} color="#e5233a" /><Mug p={[0.35, 1.85, 0.05]} s={1.2} />
    <Plant p={[-3.4, 0, -1.6]} s={1.1} /><Plant p={[3.2, 0, -2.0]} s={1.0} />
    <group position={[2.6, 0, -0.6]} rotation={[0, -0.4, 0]}><Box p={[0, 0.9, 0]} s={[0.9, 1.6, 0.08]} rot={[0.15, 0, 0]} color="#2b3350" line={3} /><SPlane k="menu" p={[0, 1.0, 0.1]} rot={[0.15, 0, 0]} s={[0.75, 1.3]} px={[100, 170]} draw={(c, W, H) => { c.fillStyle = "#1b2a24"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = "800 22px Inter, Arial"; c.textAlign = "center"; c.fillText("MENU", W / 2, 30); c.font = "600 14px Inter, Arial"; ["LATTE 4", "TEA 3", "CROISSANT", "BAGEL 2"].forEach((s, i) => c.fillText(s, W / 2, 62 + i * 26)); }} /></group>
    <Bike p={[-3.0, 0, 0.8]} yaw={0.3} color="#ff4fa0" /><Bin p={[3.6, 0, 0.4]} />
    {/* overpass */}
    <Box p={[0, DT - 0.4, -3.5]} s={[48, 0.8, 4]} color="#b9bcc8" />
    <Surface p={[0, DT + 0.01, -3.5]} s={[48, 4]} rot={[-PI / 2, 0, 0]} kind="plain" a="#4a4d5c" b="#4a4d5c" />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} p={[-22 + i * 4, DT + 0.03, -3.5]} s={[1.8, 0.02, 0.14]} color="#ffd23a" line={1} />)}
    <Box p={[0, DT + 0.45, -1.62]} s={[48, 0.12, 0.08]} color="#d8dde8" line={2} />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} p={[-13 + i * 2, DT + 0.25, -1.62]} s={[0.1, 0.5, 0.1]} color="#d8dde8" line={1} />)}
    <SPlane k="ovsign" p={[-3.4, DT - 0.4, -1.48]} s={[3.0, 0.62]} px={[300, 62]} draw={label("ROUTE 9", "#11804a", "#fff", 40)} />
    {[-6.5, 6.5].map((x) => <Box key={x} p={[x, (DT - 0.8) / 2, -3.5]} s={[1.0, DT - 0.8, 1.6]} color="#a4a8b6" />)}
    <Wire a={[-6, DT - 0.9, -1.55]} b={[6, DT - 0.9, -1.55]} sag={0.7} color="#2b3350" r={0.02} />
    {Array.from({ length: 9 }, (_, i) => { const u = (i + 0.5) / 9; return <GlowS key={i} p={[lerp(-6, 6, u), DT - 0.9 - 4 * 0.7 * u * (1 - u) - 0.1, -1.5]} r={0.22} color="rgba(255,220,140,1)" o={0.9} />; })}
    {/* mid-drive: car with a driver who vanishes, then drifts */}
    <Car p={[cx, DT, -3.0]} yaw={cyaw} color="#2f8cff" wheelRot={-(cx - 10) / 0.42} steer={t > DRV ? 0.4 * Math.sin((t - DRV) * 3) : 0} />
    <Person p={driver} h={1.45} shadow={false} look={men[5]} f={f} pose={{ mood: "smile", armR: [0.22, 0.42], armL: [-0.1, 0.42], lookX: -1, vanish: vD }} />
    <Poof p={[driver[0], driver[1] + 0.9, driver[2] + 0.2]} t={t} t0={DRV + 0.14} s={0.8} />
    {/* mid-flight */}
    <Plane p={[px, 15.6, -8]} rot={[0, 0, pitch]} t={t} pilot={vF} />
    <Poof p={[px + 5.75, 16.0, -7.0]} t={t} t0={FLY + 0.15} s={0.9} />
    {/* mid-sentence: café couple */}
    <Person p={man} h={3.0} look={men[5]} f={f} pose={{ mood: Math.sin(t * 9) > 0 ? "grin" : "smile", flip: true, lookX: 0, armR: [0.24, 0.5 + 0.05 * Math.sin(t * 7)], armRK: 0.8, vanish: vS }} shadow={vS < 0.6} />
    <Poof p={[man[0], 1.9, man[2] + 0.2]} t={t} t0={SEN + 0.15} />
    <Bubble p={[0.6, 4.0, 0.5]} s={[2.6, 1.25]} text={"So I was thinking\nwe should sta"} n={(t - 5.2) * 26} cut={t > SEN} tail={0.6} o={1 - seg(t, SEN + 0.45, SEN + 0.75)} />
    <Person p={wom} h={2.9} look={women[3]} f={f} pose={{ mood: shocked ? "shock" : "smile", lookX: 1, armR: shocked ? [0.06, 0.66] : undefined, armRK: seg(t, SEN + 0.15, SEN + 0.35), nerv: shocked ? 0.6 : 0, squash: t > SEN + 0.12 && t < SEN + 0.3 ? -0.07 : 0, sweat: t > SEN + 0.4 ? 1 : 0 }} />
    {void cam}
  </>);
};

/* =================== S3a 8.98 – 11.45  "Air traffic controllers kept calling pilots," =================== */
const K3a: Key[] = [
  { t: 8.78, pos: [-2.4, 3.3, 5.4], look: [-0.1, 1.75, -1.6], fov: 56 },
  { t: 10.1, pos: [0.3, 3.1, 5.8], look: [0.2, 1.7, -1.2], fov: 54 },
  { t: 11.65, pos: [2.0, 2.9, 4.7], look: [0.4, 1.8, -1.0], fov: 50 },
];
const S3a = ({ t, f }: Ctx) => {
  const H1: V3 = [0.8, 0, -0.6];
  const call2 = t > 10.72;
  return (<>
    <Cam t={t} keys={K3a} />
    <Lights warm="#cfe6ff" />
    <Surface p={[0, 0, -2]} s={[20, 16]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#1d2f5a" b="#1a2a52" unit={1.4} />
    {/* outside view through the slanted tower glass */}
    <SPlane k="atcview" p={[0, 4.4, -7.4]} s={[22, 8]} px={[880, 320]} draw={(c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5aa8ff"); g.addColorStop(0.55, "#ffd6a0"); g.addColorStop(0.56, "#6aa860"); g.addColorStop(1, "#4a8a48"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "#3a3d4c"; c.beginPath(); c.moveTo(0, H * 0.9); c.lineTo(W, H * 0.66); c.lineTo(W, H * 0.74); c.lineTo(0, H); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 4; c.setLineDash([24, 18]); c.beginPath(); c.moveTo(0, H * 0.95); c.lineTo(W, H * 0.7); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < 4; i++) { const x = 120 + i * 200, y = H * 0.62 + i * 6; c.fillStyle = "#f4f6fb"; c.strokeStyle = INK; c.lineWidth = 3; c.fillRect(x, y, 70, 12); c.strokeRect(x, y, 70, 12); c.fillRect(x + 22, y - 12, 10, 34); c.strokeRect(x + 22, y - 12, 10, 34); }
      c.fillStyle = "#8a96b8"; c.fillRect(W * 0.72, H * 0.4, 120, 60); c.strokeRect(W * 0.72, H * 0.4, 120, 60);
    }} />
    {Array.from({ length: 9 }, (_, i) => <Box key={i} p={[-10 + i * 2.5, 4.4, -7.2]} s={[0.22, 8, 0.22]} rot={[-0.12, 0, 0]} color="#2b3350" line={3} />)}
    <Box p={[0, 0.4, -7.0]} s={[22, 0.8, 0.6]} color="#2b3350" /><Box p={[0, 8.3, -6.6]} s={[22, 0.4, 2]} color="#14203a" />
    {Array.from({ length: 5 }, (_, i) => <GlowS key={i} p={[-6 + i * 3, 7.9, -5.6]} r={1.0} color="rgba(200,230,255,1)" o={0.5} />)}
    {/* consoles in an arc */}
    {[[-2.0, -1.8, 0.45], [0.6, -2.5, 0], [3.0, -2.0, -0.45]].map(([x, z, ry], i) => <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}><Box p={[0, 0.65, 0]} s={[2.6, 1.3, 1.2]} color="#3a4a72" /><Box p={[0, 1.33, 0.1]} s={[2.8, 0.1, 1.4]} color="#8a96b8" line={3} /><Box p={[0, 1.42, 0.35]} s={[1.3, 0.06, 0.45]} color="#1b1b2a" line={2} /></group>)}
    {/* the radar */}
    <group position={[-2.0, 1.4, -2.1]} rotation={[0, 0.45, 0]}>
      <Box p={[0, 0.9, -0.1]} s={[2.0, 1.8, 0.2]} color="#1b1f33" line={3} />
      <CanvasPlane p={[0, 0.9, 0.02]} s={[1.8, 1.6]} px={[360, 320]} draw={(c, W, H) => {
        c.fillStyle = "#03140c"; c.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2 + 6, R = 140; c.strokeStyle = "rgba(60,255,140,.35)"; c.lineWidth = 2; for (let r = 35; r <= R; r += 35) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
        const a = t * 2.6; const g = c.createConicGradient ? c.createConicGradient(a - 0.8, cx, cy) : null; if (g) { g.addColorStop(0, "rgba(60,255,140,0)"); g.addColorStop(0.12, "rgba(60,255,140,.45)"); g.addColorStop(0.13, "rgba(60,255,140,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); }
        c.strokeStyle = "#5dff9a"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke();
        const bl: [number, number, string][] = [[-60, -50, "118"], [70, -30, "402"], [40, 70, "77"], [-90, 40, "509"]]; c.font = "800 18px Inter, Arial"; for (const [x, y, s] of bl) { c.fillStyle = "#5dff9a"; c.fillRect(cx + x - 4, cy + y - 4, 8, 8); c.fillText(s, cx + x + 8, cy + y); }
        const on = Math.sin(t * 12) > -0.2; c.fillStyle = on ? "#ff3b3b" : "#6a1010"; c.beginPath(); c.arc(cx + 20, cy - 60, 9, 0, 7); c.fill(); c.font = "900 26px Inter, Arial"; c.fillText("214", cx + 34, cy - 54); c.font = "800 16px Inter, Arial"; c.fillText("NO RESPONSE", cx + 34, cy - 34);
      }} />
    </group>
    <GlowS p={[-1.9, 2.3, -1.8]} r={1.4} color="rgba(80,255,150,1)" o={0.25} />
    {/* strip board, monitors, dressing */}
    <SPlane k="strips" p={[3.2, 2.2, -2.3]} rot={[-0.3, -0.45, 0]} s={[1.6, 0.9]} px={[240, 135]} draw={(c, W, H) => { c.fillStyle = "#2b3350"; c.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { c.fillStyle = i === 1 ? "#ff6a6a" : i % 2 ? "#fff3c0" : "#d8f0ff"; c.fillRect(10, 8 + i * 25, W - 20, 20); c.fillStyle = INK; c.font = "800 15px Inter, Arial"; c.fillText(["AF118  FL320", "LX214  ???", "BA402  FL280", "DL77   FL350", "SK509  FL300"][i], 18, 23 + i * 25); } }} />
    <Monitor p={[0.2, 1.38, -2.6]} s={0.9} screen="#1d4fa0" /><Monitor p={[1.1, 1.38, -2.55]} s={0.9} screen="#123a2a" /><Monitor p={[3.6, 1.38, -1.7]} rot={[0, -0.45, 0]} s={0.9} screen="#1d4fa0" />
    <Mug p={[-1.0, 1.55, -1.3]} s={1.0} color="#ffc23a" /><Mug p={[2.6, 1.55, -1.4]} s={1.0} />
    <group position={[0.1, 1.5, -1.95]}><Cyl p={[0, 0.25, 0]} rt={0.03} h={0.5} color="#2b3350" line={1} /><Ball p={[0, 0.55, 0]} r={0.08} color="#1b1b2a" ink={0.02} /></group>
    {[-0.12, 0.12].map((x) => <Cyl key={x} p={[1.9 + x, 1.55, -1.6]} rt={0.07} h={0.3} rot={[PI / 2, 0, 0]} color="#1b1b2a" line={1} />)}
    <Clock p={[4.6, 5.6, -6.6]} r={0.55} t={t * 0.5} /><Plant p={[-4.6, 0, -4.6]} s={1.1} /><Chair p={[-3.6, 0, -0.6]} rotY={0.7} color="#2f6bff" /><Chair p={[3.9, 0, -0.4]} rotY={-0.9} color="#2f6bff" />
    <group position={[-4.4, 0, -2.2]}><Cyl p={[0, 2.7, 0]} rt={0.05} h={5.4} color="#2b3350" line={2} /><Ball p={[0, 5.5, 0]} r={0.22} color={Math.sin(t * 9) > 0 ? "#ff3b3b" : "#7a1a1a"} ink={0.03} /><GlowS p={[0, 5.5, 0.2]} r={0.9} color="rgba(255,60,60,1)" o={Math.sin(t * 9) > 0 ? 0.7 : 0.1} /></group>
    <DustS t={t} c={[0, 1.6, -2]} area={[4, 4, 2]} color="rgba(200,230,255,.8)" />
    {/* controllers (women) */}
    <Person p={[-2.9, 0, -3.3]} h={2.9} look={{ ...women[4], headset: "#ffc23a" }} f={f + 7} pose={{ mood: "worry", arms: "head", armK: 1, nerv: 0.5, sweat: 1, lookX: 1 }} />
    <Person p={[3.5, 0, -3.6]} h={2.9} look={{ ...women[5], headset: "#2fd46a" }} f={f + 3} pose={{ mood: "worry", arms: "hold", armK: 1, nerv: 0.6, lookX: -1 + Math.sin(f * 0.3) * 0.3 }} />
    <Person p={H1} h={3.3} look={{ ...women[1], headset: "#ff4fa0" }} f={f} pose={{ mood: call2 ? "worry" : t < 9.6 ? "deadpan" : "worry", nerv: call2 ? 0.75 : 0.35, sweat: call2 ? 1 : 0, lookX: -1, armR: [0.25, 0.73], armRK: 1, armL: call2 ? [-0.36, 0.6] : undefined, armLK: seg(t, 10.72, 10.95), hunch: 0.4, squash: call2 && t < 10.85 ? -0.05 : 0 }} />
    <Bubble p={[0.25, 3.8, -0.3]} s={[2.2, 1.05]} text={call2 ? "214?! COME IN!" : "FLIGHT 214,\nDO YOU COPY?"} n={call2 ? (t - 10.72) * 40 : (t - 9.45) * 28} o={call2 ? 1 : seg(t, 9.4, 9.52)} />
  </>);
};

/* =================== S3b 11.45 – 13.86  "but some cockpits were completely empty." =================== */
const K3b: Key[] = [
  { t: 11.25, pos: [-0.95, 2.95, -3.25], look: [-0.95, 1.65, 0.5], fov: 50 },
  { t: 12.45, pos: [-0.7, 2.95, -3.2], look: [-0.55, 1.6, 0.5], fov: 50 },
  { t: 13.2, pos: [0.8, 2.95, -3.2], look: [0.9, 1.6, 0.5], fov: 50 },
  { t: 13.95, pos: [0.2, 3.1, -3.9], look: [0, 1.6, 0.6], fov: 58 },
];
const S3b = ({ t, f }: Ctx) => {
  const bank = 0.05 * Math.sin((t - 11.2) * 0.9) + 0.06 * seg(t, 11.5, 13.9, Easing.inOut(Easing.sin));
  const yoke = Math.sin(t * 1.3) * 0.12 + bank * 1.5;
  return (<>
    <Cam t={t} keys={K3b} />
    <Lights warm="#dfe9ff" />
    {/* outside: sky + cloud sea, banking */}
    <group rotation={[0, 0, bank]}>
      <SPlane k="sky3b" p={[0, 0, -70]} s={[200, 120]} px={[32, 256]} draw={grad("#1f5fd8", "#5aa8ff", "#bfe2ff", "#ffffff")} />
      {Array.from({ length: 14 }, (_, i) => { const u = (t * 0.18 + i / 14) % 1; return <Cloud key={i} p={[(i % 2 ? 1 : -1) * (6 + (i * 3.7) % 10), -7 - (i % 3), lerp(-60, -12, u)]} s={2.2 + (i % 3) * 0.6} />; })}
      {Array.from({ length: 4 }, (_, i) => { const u = (t * 0.25 + i / 4) % 1; return <Cloud key={"h" + i} p={[(i % 2 ? 1 : -1) * (5 + i * 2), 2 + i, lerp(-50, -14, u)]} s={1.2} />; })}
      <GlowS p={[8, 9, -40]} r={8} color="rgba(255,250,220,1)" o={0.7} />
    </group>
    {/* cockpit shell */}
    <Box p={[0, -0.1, 0.3]} s={[4.2, 0.2, 5]} color="#5a6688" />
    <GlowS p={[0, 2.0, 0.6]} r={2.6} color="rgba(200,220,255,1)" o={0.35} />
    {[-1, 1].map((s) => <React.Fragment key={s}><Box p={[s * 2.05, 1.5, 0.4]} s={[0.12, 3.2, 4.4]} color="#7a88b0" /><SPlane k="sidewin" p={[s * 1.98, 2.35, -0.9]} rot={[0, -s * PI / 2, 0]} s={[1.2, 0.7]} px={[120, 70]} frame="#2b3350" draw={grad("#5aa8ff", "#d8f0ff")} /></React.Fragment>)}
    <Box p={[0, 3.25, 0.4]} s={[4.2, 0.12, 4.4]} color="#3a4256" />
    {/* windshield frame */}
    {[-1.95, 0, 1.95].map((x) => <Box key={x} p={[x, 2.45, -1.72]} s={[x === 0 ? 0.16 : 0.12, 1.3, 0.12]} rot={[0.35, 0, 0]} color="#2b3350" line={3} />)}
    <SPlane k="wsglass" p={[0, 2.45, -1.74]} rot={[0.35, 0, 0]} s={[3.9, 1.25]} px={[390, 125]} o={0.5} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "rgba(200,235,255,.18)"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 10; c.lineCap = "round"; for (const [x, l] of [[60, 70], [92, 40], [250, 60], [282, 34]]) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x - l * 0.5, 20 + l); c.stroke(); } }} />
    <Box p={[0, 3.08, -1.5]} s={[4.1, 0.16, 0.2]} color="#2b3350" line={3} /><Box p={[0, 1.83, -1.95]} s={[4.1, 0.1, 0.2]} color="#2b3350" line={2} />
    {/* overhead panel */}
    <Box p={[0, 3.05, -0.6]} s={[2.6, 0.22, 1.4]} color="#5a6688" />
    {Array.from({ length: 18 }, (_, i) => { const on = Math.sin(t * 3 + i * 1.7) > 0.2; return <Ball key={i} p={[-1.0 + (i % 6) * 0.4, 2.92, -1.05 + Math.floor(i / 6) * 0.4]} r={0.05} color={on ? ["#2fd46a", "#ffc23a", "#5ad8ff"][i % 3] : "#2b3350"} ink={0.01} />; })}
    {/* glare shield + instrument panel */}
    <Box p={[0, 1.78, -1.5]} s={[3.9, 0.16, 0.6]} color="#1b1f33" />
    <Box p={[0, 1.25, -1.62]} s={[3.9, 0.95, 0.3]} color="#2b3350" />
    {[-1.35, 0.55].map((x, i) => <CanvasPlane key={i} p={[x, 1.28, -1.46]} s={[0.62, 0.55]} px={[124, 110]} draw={(c, W, H) => { c.save(); c.translate(W / 2, H / 2); c.rotate(-bank * 3); c.fillStyle = "#3a8cff"; c.fillRect(-W, -H * 1.5, W * 2, H * 1.5); c.fillStyle = "#a8642a"; c.fillRect(-W, 0, W * 2, H * 1.5); c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(-W, 0); c.lineTo(W, 0); c.stroke(); c.restore(); c.strokeStyle = "#ffc23a"; c.lineWidth = 5; c.beginPath(); c.moveTo(W / 2 - 30, H / 2); c.lineTo(W / 2 - 10, H / 2); c.moveTo(W / 2 + 10, H / 2); c.lineTo(W / 2 + 30, H / 2); c.stroke(); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />)}
    {[-0.7, 1.25].map((x, i) => <SPlane key={i} k={"nd" + i} p={[x, 1.28, -1.46]} s={[0.62, 0.55]} px={[124, 110]} draw={(c, W, H) => { c.fillStyle = "#06101c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#5dff9a"; c.lineWidth = 2; for (let r = 18; r < 60; r += 18) { c.beginPath(); c.arc(W / 2, H - 10, r, PI, 2 * PI); c.stroke(); } c.strokeStyle = "#ff4fa0"; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2, H - 10); c.lineTo(W / 2 + 20, 20); c.stroke(); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />)}
    {/* radio: ATC still calling */}
    <CanvasPlane p={[-0.08, 0.92, -1.47]} s={[0.9, 0.3]} px={[240, 80]} draw={(c, W, H) => { c.fillStyle = "#0b1a10"; c.fillRect(0, 0, W, H); c.fillStyle = "#7dff9a"; c.font = "800 20px Inter, Arial"; const msg = "ATC: 214, DO YOU COPY? ... 214?   "; const off = (t * 70) % (c.measureText(msg).width); c.fillText(msg + msg, 34 - off, 50); c.fillStyle = Math.sin(t * 10) > 0 ? "#ff3b3b" : "#3a0a0a"; c.beginPath(); c.arc(16, H / 2, 9, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    {/* pedestal + throttles */}
    <Box p={[0, 0.6, -0.4]} s={[0.7, 1.2, 1.6]} color="#2b3350" />
    {[-0.15, 0.15].map((x) => <Box key={x} p={[x, 1.3, -0.6]} s={[0.08, 0.35, 0.08]} rot={[0.4, 0, 0]} color="#c9ced8" line={1} />)}
    {/* empty seats, yokes moving by themselves */}
    {[-1, 1].map((s) => <group key={s} position={[s * 0.95, 0, 0.2]}>
      <Cyl p={[0, 0.3, 0]} rt={0.12} h={0.6} color="#2b3350" line={2} /><Box p={[0, 0.72, 0]} s={[0.98, 0.24, 0.95]} color="#3a4a72" /><Box p={[0, 0.86, -0.02]} s={[0.78, 0.06, 0.78]} color="#d8c8a8" line={2} />
      <Box p={[0, 1.45, 0.48]} s={[1.0, 1.35, 0.22]} color="#3a4a72" /><Box p={[0, 1.42, 0.36]} s={[0.78, 1.1, 0.04]} color="#e8d8b8" line={2} /><Box p={[0, 2.3, 0.5]} s={[0.62, 0.34, 0.22]} color="#3a4a72" />
      {[-0.55, 0.55].map((x) => <Box key={x} p={[x, 1.1, 0.05]} s={[0.12, 0.12, 0.8]} color="#3a3a4a" line={2} />)}
      {[-0.42, 0.42].map((x) => <Box key={"b" + x} p={[x, 0.9, -0.15]} s={[0.07, 0.03, 0.6]} rot={[0, x > 0 ? -0.3 : 0.3, 0]} color="#e5233a" line={1} />)}
      <group position={[0, 0.95, -0.95]} rotation={[yoke * 0.3, 0, yoke * s]}><Box p={[0, 0.2, 0]} s={[0.08, 0.5, 0.08]} color="#3a3a4a" line={1} /><Box p={[0, 0.45, 0]} s={[0.55, 0.1, 0.1]} color="#1b1b2a" line={2} />{[-0.27, 0.27].map((x) => <Box key={x} p={[x, 0.55, 0]} s={[0.1, 0.25, 0.1]} color="#1b1b2a" line={2} />)}</group>
    </group>)}
    {/* headset left on the captain's seat, cap on the FO seat */}
    <group position={[-0.95 + Math.sin(t * 2.4) * 0.02, 2.47, 0.5]} rotation={[0, 0, Math.sin(t * 2.4) * 0.12]}><Ring p={[0, 0, 0]} r={0.36} tube={0.035} color="#1b1b2a" arc={PI} /><Cyl p={[0.36, -0.05, 0]} rt={0.13} h={0.08} rot={[0, 0, PI / 2]} color="#ffc23a" line={2} /><Cyl p={[-0.36, -0.05, 0]} rt={0.13} h={0.08} rot={[0, 0, PI / 2]} color="#ffc23a" line={2} /><Box p={[0.3, -0.25, -0.12]} s={[0.04, 0.3, 0.04]} rot={[0.6, 0, 0.4]} color="#1b1b2a" line={1} /></group>
    <group position={[0.95, 2.5, 0.48]} rotation={[0.25, -0.3, 0.12]}><Cyl p={[0, 0.08, 0]} rt={0.24} rb={0.2} h={0.16} color="#1d2f66" line={2} /><Cyl p={[0.08, 0, 0.08]} rt={0.24} h={0.03} color="#111" line={1} /><Box p={[0, 0.12, 0.2]} s={[0.12, 0.08, 0.02]} color="#ffc23a" line={1} /></group>
    {/* swinging checklist + coffee */}
    <group position={[1.85, 2.6, 0.6]} rotation={[0, -PI / 2, Math.sin(t * 2.2) * 0.12 + bank]}><Box p={[0, -0.35, 0]} s={[0.4, 0.55, 0.03]} color="#c0843a" line={2} /><SPlane k="chk" p={[0, -0.35, 0.02]} s={[0.34, 0.44]} px={[68, 88]} draw={(c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#8a8f9a"; for (let y = 10; y < H - 6; y += 10) c.fillRect(6, y, W - 12, 4); }} /></group>
    <Mug p={[1.75, 1.45, -0.6]} s={0.9} />
    {/* back wall: door, jump seat, ATC radio still calling */}
    <Box p={[0, 1.6, 2.5]} s={[4.1, 3.3, 0.12]} color="#8a96b8" />
    <Box p={[1.1, 1.3, 2.42]} s={[1.0, 2.5, 0.06]} color="#5a6688" line={3} /><Box p={[0.75, 1.3, 2.38]} s={[0.08, 0.3, 0.06]} color="#c9ced8" line={1} />
    <Box p={[-1.3, 1.0, 2.3]} s={[0.8, 0.12, 0.35]} color="#2b3350" line={2} /><Cyl p={[-1.75, 0.6, 2.3]} rt={0.12} h={0.7} color="#e5233a" line={2} />
    <CanvasPlane p={[-0.55, 2.35, 2.43]} rot={[0, PI, 0]} s={[1.3, 0.55]} px={[312, 132]} frame="#1b1b2a" draw={(c, W, H) => { c.fillStyle = "#0b1a10"; c.fillRect(0, 0, W, H); c.fillStyle = Math.sin(t * 10) > 0 ? "#ff3b3b" : "#3a0a0a"; c.beginPath(); c.arc(24, 26, 11, 0, 7); c.fill(); c.fillStyle = "#7dff9a"; c.font = "900 22px Inter, Arial"; c.fillText("ATC  ▸  INCOMING", 44, 34); c.font = "900 30px Inter, Arial"; const msg = "214, DO YOU COPY? ... 214?   "; const off = (t * 90) % c.measureText(msg).width; c.save(); c.beginPath(); c.rect(8, 50, W - 16, 70); c.clip(); c.fillText(msg + msg, 14 - off, 96); c.restore(); }} />
    {[-1, 1].map((s) => <CanvasPlane key={"sw" + s} p={[s * 1.97, 2.1, 0.9]} rot={[0, -s * PI / 2, 0]} s={[1.3, 0.9]} px={[156, 108]} frame="#2b3350" draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3f8fff"); g.addColorStop(1, "#d8f0ff"); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let k = 0; k < 3; k++) { const x = ((t * 120 * s + k * 70) % (W + 80) + W + 80) % (W + 80) - 40; c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(x, 40 + k * 22, 26, 12, 0, 0, 7); c.fill(); c.stroke(); } }} />)}
    <GlowS p={[0, 1.3, -1.2]} r={1.6} color="rgba(90,170,255,1)" o={0.18} />
    {void f}
  </>);
};
/* =================== S4 13.86 – 17.37  "Cars drifted across highways with nobody behind the wheel." =================== */
const coast = (t: number, t0: number, v0: number, k: number) => v0 * (1 - Math.exp(-k * (t - t0))) / k;
const RAIL = 0.15; const HIT = 16.2;
const heroX = (t: number) => -8 + coast(t, 13.6, 11.4, 0.6);
const heroZ = (t: number) => t < HIT ? 1.25 + 3.1 * Easing.inOut(Easing.sin)(clamp((t - 13.9) / (HIT - 13.9))) : 4.35 - 0.14 * Math.sin((t - HIT) * 13) * Math.exp(-(t - HIT) * 6);
const yawOf = (fx: (t: number) => number, fz: (t: number) => number, t: number) => -Math.atan2(fz(t + 0.03) - fz(t), Math.max(0.001, fx(t + 0.03) - fx(t)));
type CarSpec = { x: (t: number) => number; z: (t: number) => number; color: string; roof?: boolean; yaw0?: number };
const cars4: CarSpec[] = [
  { x: (t) => 2 + coast(t, 13.6, 7, 0.8), z: (t) => -3.75 + 1.3 * seg(t, 13.8, 16.6, Easing.inOut(Easing.sin)), color: "#2f6bff", roof: true },
  { x: (t) => -12 + coast(t, 13.6, 10, 0.55), z: (t) => -1.25 + 1.0 * seg(t, 14.0, 16.8, Easing.inOut(Easing.sin)), color: "#ffc928", roof: true },
  { x: () => -11.5, z: () => 3.7, color: "#2fd46a", yaw0: 0.35 },
  { x: (t) => -16 + coast(t, 13.6, 8, 0.5), z: (t) => -3.75 - 0.8 * seg(t, 14.0, 17.0, Easing.inOut(Easing.sin)), color: "#f4f6fb", roof: true },
  { x: () => 15.5, z: () => 0.9, color: "#7c4dff", roof: true, yaw0: -0.3 },
  { x: (t) => 21 + coast(t, 13.6, 3, 0.5), z: (t) => 1.25 + 0.6 * seg(t, 13.8, 17, Easing.inOut(Easing.sin)), color: "#ff7a29" },
];
const K4: Key[] = [
  { t: 13.66, pos: [-6.5, 27, 0.9], look: [-2.8, 0, 0.9], fov: 50 },
  { t: 15.0, pos: [2.0, 15.5, 7.6], look: [5.0, 1.0, 2.6], fov: 52 },
  { t: 16.05, pos: [10.2, 2.6, 4.6], look: [6.6, 1.25, 3.95], fov: 52 },
  { t: 17.55, pos: [12.0, 2.35, 3.95], look: [9.4, 1.3, 3.9], fov: 44 },
];
const S4 = ({ t, f }: Ctx) => {
  const hx = heroX(t), hz = heroZ(t), hy = yawOf(heroX, heroZ, t) * (t < HIT ? 1 : 0) + (t >= HIT ? -0.12 + 0.22 * Math.exp(-(t - HIT) * 5) * Math.cos((t - HIT) * 12) : 0);
  const jolt = t > HIT ? Math.exp(-(t - HIT) * 4) : 0;
  return (<>
    <Cam t={t} keys={K4} impacts={[[HIT, 0.025]]} />
    <Lights warm="#ffe8d0" />
    <SPlane k="sky4" p={[40, 10, -60]} rot={[0, -0.6, 0]} s={[220, 70]} px={[32, 256]} draw={grad("#6aa8ff", "#cfe6ff", "#ffd8c0")} />
    <Surface p={[0, -0.02, 0]} s={[120, 90]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#5ab85a" b="#52ad52" unit={3} />
    <Surface p={[0, 0.0, 0]} s={[120, 11]} rot={[-PI / 2, 0, 0]} kind="plain" a="#55586a" b="#55586a" />
    <Surface p={[0, 0.0, -11.5]} s={[120, 10]} rot={[-PI / 2, 0, 0]} kind="plain" a="#55586a" b="#55586a" />
    {[-2.5, 0, 2.5].map((z) => Array.from({ length: 26 }, (_, i) => <Box key={z + "," + i} p={[-50 + i * 4, 0.02, z]} s={[2, 0.02, 0.14]} color="#f4f4f4" line={0.5} />))}
    {[-5.0, 5.0].map((z) => <Box key={z} p={[0, 0.02, z]} s={[120, 0.02, 0.14]} color="#ffd23a" line={0.5} />)}
    {/* guardrails + median */}
    <Box p={[0, 0.75, 5.45]} s={[120, 0.3, 0.1]} color="#d8dde8" line={2} />{Array.from({ length: 40 }, (_, i) => <Box key={i} p={[-40 + i * 2.2, 0.4, 5.55]} s={[0.12, 0.8, 0.12]} color="#9aa3b8" line={1} />)}
    <Box p={[0, 0.45, -6.0]} s={[120, 0.9, 0.7]} color="#c9ced8" line={2} />
    <Box p={[0, 0.75, -16.8]} s={[120, 0.3, 0.1]} color="#d8dde8" line={2} />
    {[-20, -4, 12, 28].map((x) => <React.Fragment key={x}><Cyl p={[x, 4, -6]} rt={0.1} h={8} color="#9aa3b8" line={2} /><Box p={[x + 1, 7.9, -6]} s={[2.2, 0.1, 0.2]} color="#9aa3b8" line={1} /><Box p={[x + 1.9, 7.75, -6]} s={[0.6, 0.15, 0.35]} color="#fff6c0" line={1} /></React.Fragment>)}
    {/* gantry sign */}
    <group position={[20, 0, 0]}>{[-6, 6].map((z) => <Cyl key={z} p={[0, 3.6, z]} rt={0.15} h={7.2} color="#9aa3b8" line={2} />)}<Box p={[0, 7.0, 0]} s={[0.3, 0.3, 12.4]} color="#9aa3b8" line={2} />
      <SPlane k="gantry" p={[-0.2, 6.0, 0]} rot={[0, -PI / 2, 0]} s={[8, 1.7]} px={[640, 136]} draw={label("EXIT 14  ↗  CITY CENTRE", "#11804a", "#fff", 56)} /></group>
    {/* trees + hills */}
    {Array.from({ length: 12 }, (_, i) => <Tree key={i} p={[-30 + i * 6 + (i % 3), 0, 10 + (i % 2) * 2.5]} s={1.4} leaf={i % 2 ? "#2f9e5a" : "#3fae5a"} />)}
    {Array.from({ length: 12 }, (_, i) => <Tree key={"b" + i} p={[-30 + i * 6 + (i % 2) * 2, 0, -20 - (i % 3) * 2]} s={1.6} leaf={i % 2 ? "#2f9e5a" : "#4ab86a"} />)}
    {/* opposite carriageway: stopped traffic */}
    <Car p={[-6, 0, -9.0]} yaw={PI + 0.2} color="#e5233a" roof />
    <Car p={[3.5, 0, -12.5]} yaw={PI - 0.35} color="#2fbfd0" roof />
    <Truck p={[13, 0, -10]} yaw={PI + 0.1} label="FRESH" sub="FOOD CO." />
    {/* our side: driverless cars drifting */}
    {cars4.map((c, i) => { const x = c.x(t), z = c.z(t); return <Car key={i} p={[x, 0, z]} yaw={(c.yaw0 ?? 0) + (c.yaw0 === undefined ? yawOf(c.x, c.z, t) : 0)} color={c.color} roof={c.roof} wheelRot={x / 0.42} steer={Math.sin(t * 1.3 + i) * 0.4} />; })}
    <Car p={[hx, 0, hz]} yaw={hy} color="#e5233a" wheelRot={hx / 0.42} steer={0.5 * Math.sin(t * 1.7) + 1.2 * jolt * Math.sin((t - HIT) * 14)} freshener={0.35 * Math.sin(t * 5) + 0.5 * jolt * Math.sin((t - HIT) * 9)} seat="#f2e2c4" />
    <Spark p={[hx + 1.4, 0.8, 5.3]} t={t} t0={HIT} dur={0.25} s={0.5} />
    <GlowS p={[30, 4, -40]} r={16} color="rgba(255,230,200,1)" o={0.5} />
    <DustS t={t} c={[6, 1.5, 3]} area={[6, 2, 3]} color="rgba(255,250,230,.8)" />
    {void f}{void RAIL}
  </>);
};

/* =================== S5 17.37 – 21.30  "By noon, power grids began failing. Food trucks stopped moving." =================== */
const FAIL = 19.25;
const K5: Key[] = [
  { t: 17.17, pos: [-0.4, 1.4, 7.2], look: [-4.0, 12.0, -2.5], fov: 60 },
  { t: 18.3, pos: [0.4, 2.2, 8.6], look: [-0.6, 7.2, -3.5], fov: 58 },
  { t: 19.3, pos: [1.8, 3.0, 10.6], look: [3.0, 3.0, -5.0], fov: 56 },
  { t: 20.35, pos: [9.6, 2.7, 5.0], look: [0, 1.6, 1.8], fov: 54 },
  { t: 21.5, pos: [10.2, 2.5, 4.7], look: [0, 1.8, 1.8], fov: 50 },
];
const TB = 19.85, TE = 20.85, VT = 6;
const truckX = (xs: number, t: number, lag = 0) => { const tb = TB + lag, te = TE + lag; return t < tb ? xs - VT * (tb - t) - VT * (te - tb) / 2 : t < te ? xs - VT * (te - t) ** 2 / (2 * (te - tb)) : xs; };
const S5 = ({ t, f }: Ctx) => {
  const wob = t > FAIL ? 0.35 * Math.exp(-(t - FAIL) * 2.5) : 0;
  const power = t < FAIL + 0.05 ? 1 : 0;
  const P1: V3 = [-5, 0, -2.5], P2: V3 = [-5, 0, -26], PH = 13;
  const arms = (P: V3): V3[] => [[P[0] - 2.8, PH * 0.78 - 0.65, P[2]], [P[0] + 2.8, PH * 0.78 - 0.65, P[2]], [P[0] - 2.0, PH * 0.95 - 0.65, P[2]], [P[0] + 2.0, PH * 0.95 - 0.65, P[2]]];
  const a1 = arms(P1), a2 = arms(P2);
  const sub: V3[] = [[2.7, 2.95, -5], [3.5, 2.95, -5], [4.3, 2.95, -5]];
  return (<>
    <Cam t={t} keys={K5} impacts={[[FAIL, 0.02]]} />
    <Lights warm="#fff6d0" />
    <SPlane k="sky5" p={[0, 30, -70]} s={[240, 110]} px={[32, 256]} draw={grad("#1a5fe0", "#3f9bff", "#9fd6ff", "#e8f6ff")} />
    <GlowS p={[-3, 34, -28]} r={14} color="rgba(255,250,210,1)" o={0.95} /><Ball p={[-3, 34, -30]} r={2.6} color="#fffbe0" ink={0} />
    <Surface p={[0, -0.02, -30]} s={[160, 120]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#7cc85a" b="#6fbd4e" unit={6} />
    {[-40, -10, 22, 50].map((x, i) => <Ball key={i} p={[x, -6, -80]} r={30} s={[1, 0.45, 0.6]} color={i % 2 ? "#4aa84a" : "#5ab85a"} ink={0.2} />)}
    {/* city on the horizon, blacking out block by block */}
    {Array.from({ length: 9 }, (_, i) => { const off = t > FAIL + 0.25 + i * 0.09; return <BlockS key={i} p={[6 + i * 4.2, 0, -62 - (i % 2) * 3]} s={[3.6, 8 + ((i * 7) % 9), 3]} color="#6a7aa8" seed={i + 21} lit={off ? 0 : 0.6} trim="#3a4670" on="#fff3b0" off="rgba(30,40,80,.75)" />; })}
    {/* road */}
    <Surface p={[0, 0.0, 3]} s={[120, 5]} rot={[-PI / 2, 0, 0]} kind="plain" a="#55586a" b="#55586a" />
    {Array.from({ length: 24 }, (_, i) => <Box key={i} p={[-46 + i * 4, 0.02, 3]} s={[2, 0.02, 0.14]} color="#f4f4f4" line={0.5} />)}
    <Box p={[0, 0.06, 0.45]} s={[120, 0.12, 0.3]} color="#d8d2c4" line={1} /><Box p={[0, 0.06, 5.55]} s={[120, 0.12, 0.3]} color="#d8d2c4" line={1} />
    <Box p={[5.2, 0.02, 3]} s={[0.4, 0.02, 4.6]} color="#f4f4f4" line={0.5} />
    {/* pylons + cables */}
    <Pylon p={P1} h={PH} lamp={power} /><Pylon p={P2} h={PH} lamp={power} /><Pylon p={[-5, 0, -50]} h={PH} lamp={power} />
    {a1.map((a, i) => <Wire key={i} a={a} b={a2[i]} sag={1.6} wob={wob} t={t} />)}
    {a2.map((a, i) => <Wire key={"f" + i} a={a} b={[a[0], a[1], -50]} sag={1.6} wob={wob * 0.5} t={t} />)}
    {sub.map((sp, i) => <Wire key={"s" + i} a={a1[i % 2 ? 1 : 3]} b={sp} sag={1.0} wob={wob} t={t + i} />)}
    {/* substation */}
    <group position={[3.5, 0, -5]}>
      <Box p={[0, 0.15, 0]} s={[4.4, 0.3, 3]} color="#c9ced8" line={2} />
      <Box p={[0, 1.4, 0]} s={[2.6, 2.2, 1.6]} color="#8a96b0" />
      {[-1, 1].map((s) => Array.from({ length: 5 }, (_, i) => <Box key={s + "," + i} p={[-1.0 + i * 0.5, 1.4, s * 0.9]} s={[0.12, 1.8, 0.2]} color="#7a86a0" line={1} />))}
      {[-0.8, 0, 0.8].map((x) => <Cyl key={x} p={[x, 2.75, 0]} rt={0.12} rb={0.18} h={0.7} color="#e8eef8" line={2} />)}
      <SPlane k="danger" p={[0, 1.3, 0.82]} s={[1.3, 0.8]} px={[260, 160]} draw={(c, W, H) => { c.fillStyle = "#ffc23a"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = INK; c.font = "900 44px Inter, Arial"; c.textAlign = "center"; c.fillText("⚡ DANGER", W / 2, 62); c.font = "900 30px Inter, Arial"; c.fillText("HIGH VOLTAGE", W / 2, 118); }} />
    </group>
    {Array.from({ length: 12 }, (_, i) => { const a = i / 12; const x = 3.5 + Math.cos(a * PI * 2) * 3.4, z = -5 + Math.sin(a * PI * 2) * 2.4; return <Cyl key={i} p={[x, 0.9, z]} rt={0.05} h={1.8} color="#7a86a0" line={1} />; })}
    <Spark p={sub[1]} t={t} t0={FAIL} dur={0.45} s={1.2} /><Spark p={sub[2]} t={t} t0={FAIL + 0.12} dur={0.3} s={0.8} /><Spark p={a1[3]} t={t} t0={FAIL + 0.3} dur={0.3} s={0.9} />
    <GlowS p={[3.5, 3.0, -4.6]} r={6} color="rgba(190,235,255,1)" o={t > FAIL && t < FAIL + 0.15 ? 0.9 : 0} />
    {/* noon clock sign (dies with the grid) */}
    <group position={[-1.6, 0, -0.8]}><Cyl p={[0, 3.2, 0]} rt={0.1} h={6.4} color="#2b3350" line={2} />
      <CanvasPlane p={[0, 6.7, 0.12]} s={[2.2, 1.0]} px={[264, 120]} frame="#1b1b2a" draw={(c, W, H) => { c.fillStyle = "#08080e"; c.fillRect(0, 0, W, H); if (power || (t < FAIL + 0.4 && Math.sin(t * 60) > 0)) { c.fillStyle = "#ff5a3a"; c.font = "900 84px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("12:00", W / 2, H / 2 + 4); } }} /></group>
    <TrafficLight p={[5.9, 0, 0.2]} yaw={PI / 2} on={t < FAIL + 0.2 ? 1 : 0} state={0} />
    {/* fields + farm dressing */}
    {Array.from({ length: 8 }, (_, i) => <Tree key={i} p={[-14 + i * 5.5, 0, -12 - (i % 3) * 3]} s={1.3} leaf={i % 2 ? "#2f9e5a" : "#3fae5a"} />)}
    {[[-8, 8.5], [9, 9.5], [14, -2]].map(([x, z], i) => <Tree key={"n" + i} p={[x, 0, z]} s={1.2} />)}
    <group position={[12, 0, -10]}><Box p={[0, 1.6, 0]} s={[4, 3.2, 3]} color="#c0392b" /><Extrude p={[0, 3.2, 0]} depth={3.2} color="#7a2a1a" pts={[[-2.3, 0], [2.3, 0], [0, 1.8]]} /><Box p={[0, 1.1, 1.52]} s={[1.4, 2.2, 0.06]} color="#fffaf0" line={2} /></group>
    {/* food trucks rolling to a stop at the dead light */}
    {[["FRESH", "FOOD CO.", "#ff7a29", "#2fd46a", 0.6, 0], ["MILK", "DAIRY", "#2f6bff", "#5ad8ff", -6.9, 0.12], ["BREAD", "BAKERY", "#e5233a", "#ffc23a", -14.4, 0.2]].map(([lb, sb, col, art, xs, lag], i) => { const x = truckX(xs as number, t, lag as number); return <Truck key={i} p={[x, 0, 1.9]} color={col as string} label={lb as string} sub={sb as string} art={art as string} wheelRot={x / 0.5} />; })}
    <DustS t={t} c={[2, 2, -2]} area={[8, 4, 4]} color="rgba(255,250,220,.8)" />
    {void f}
  </>);
};

/* =================== S6 21.30 – 23.80  "Hospitals lost thousands of surgeons." =================== */
const K6: Key[] = [
  { t: 21.1, pos: [-2.5, 4.15, -0.9], look: [-2.6, 4.25, -6], fov: 50 },
  { t: 22.5, pos: [-1.2, 4.2, 2.6], look: [-1.4, 3.0, -4], fov: 54 },
  { t: 23.95, pos: [2.6, 3.8, 5.2], look: [0.5, 0.55, -1.2], fov: 54 },
];
const S6 = ({ t, f }: Ctx) => {
  const n = Math.round(4812 * (1 - Easing.in(Easing.quad)(clamp((t - 22.2) / 1.25))));
  const zero = n === 0;
  return (<>
    <Cam t={t} keys={K6} />
    <Lights warm="#e6fff8" />
    <Surface p={[0, 0, -1]} s={[14, 16]} rot={[-PI / 2, 0, 0]} kind="tile" a="#d9efe9" b="#cbe5de" unit={1.2} />
    <Surface p={[0, 4, -6]} s={[14, 8]} kind="tile" a="#5cbfb2" b="#53b4a7" unit={1.0} />
    <Surface p={[-6, 4, -1]} s={[16, 8]} rot={[0, PI / 2, 0]} kind="tile" a="#64c7ba" b="#5abcaf" unit={1.0} />
    <Surface p={[6, 4, -1]} s={[16, 8]} rot={[0, -PI / 2, 0]} kind="tile" a="#64c7ba" b="#5abcaf" unit={1.0} />
    <Box p={[0, 8.0, -1]} s={[12, 0.2, 16]} color="#e8f6f2" />
    {/* SURGEONS ON DUTY counter */}
    <Box p={[-2.6, 4.25, -5.95]} s={[2.7, 3.1, 0.1]} color="#1b1b2a" line={4} />
    <CanvasPlane p={[-2.6, 4.25, -5.88]} s={[2.5, 2.9]} px={[300, 348]} draw={(c, W, H) => {
      c.fillStyle = "#06121a"; c.fillRect(0, 0, W, H); c.fillStyle = "#e5233a"; c.fillRect(0, 0, W, 64); c.fillStyle = "#fff"; c.font = "900 32px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("CITY HOSPITAL", W / 2, 33);
      c.fillStyle = "#7fe8ff"; c.font = "900 38px Inter, Arial"; c.fillText("SURGEONS", W / 2, 106); c.fillText("ON DUTY", W / 2, 148);
      const blink = zero && Math.sin(t * 14) > 0; c.fillStyle = zero ? (blink ? "#ff3b3b" : "#7a1010") : "#5dff9a"; c.font = `900 ${n >= 1000 ? 92 : 120}px Inter, Arial`; c.fillText(n.toLocaleString("en-US"), W / 2, 250);
      c.strokeStyle = "rgba(255,255,255,.08)"; for (let y = 0; y < H; y += 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    }} />
    <GlowS p={[-2.6, 4.0, -5.5]} r={2.2} color={zero ? "rgba(255,40,40,1)" : "rgba(80,255,160,1)"} o={0.22} />
    <SPlane k="or3" p={[1.6, 6.3, -5.94]} s={[1.4, 0.7]} px={[200, 100]} draw={label("OR 3", "#fffaf0", "#1d6f7f", 64)} />
    <Clock p={[3.6, 6.2, -5.94]} r={0.5} t={t} />
    {/* door with porthole */}
    <Box p={[4.4, 2.0, -5.92]} s={[1.8, 4.0, 0.1]} color="#cfe9e3" line={3} /><Ball p={[4.4, 2.9, -5.86]} r={0.3} s={[1, 1, 0.1]} color="#9fd4ff" ink={0.03} />
    {/* cabinets, sink, anaesthesia, monitor, IV */}
    {[-4.8, -3.4].map((x) => <Cabinet key={x} p={[x, 0, -5.45]} w={1.3} h={2.4} color="#e8f6f2" />)}
    <Box p={[1.6, 1.0, -5.6]} s={[1.6, 0.2, 0.8]} color="#c9ced8" line={2} /><Box p={[1.6, 0.5, -5.6]} s={[1.4, 0.9, 0.7]} color="#e8f6f2" /><Cyl p={[1.6, 1.4, -5.85]} rt={0.04} h={0.6} rot={[0.6, 0, 0]} color="#9aa3b8" line={1} />
    <group position={[-3.6, 0, -2.6]}><Box p={[0, 1.2, 0]} s={[1.0, 2.4, 0.9]} color="#d8dee8" />{[0, 1, 2].map((i) => <Cyl key={i} p={[-0.25 + i * 0.25, 1.9, 0.48]} rt={0.08} h={0.08} rot={[PI / 2, 0, 0]} color={["#ffc23a", "#2fd46a", "#2f8cff"][i]} line={1} />)}<Cyl p={[0.6, 2.2, 0]} rt={0.06} h={1.2} rot={[0, 0, 0.8]} color="#9fd4ff" line={1} /></group>
    <group position={[-2.3, 0, -2.6]}><Cyl p={[0, 1.1, 0]} rt={0.05} h={2.2} color="#9aa3b8" line={2} /><Box p={[0, 2.45, 0]} s={[1.1, 0.75, 0.15]} color="#1b1b2a" line={3} />
      <CanvasPlane p={[0, 2.45, 0.09]} s={[1.0, 0.64]} px={[200, 128]} draw={(c, W, H) => { c.fillStyle = "#04120c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#5dff9a"; c.lineWidth = 4; c.beginPath(); for (let x = 0; x < W; x += 2) { const u = ((x / W) * 3 + t * 1.3) % 1; const y = H / 2 - (u > 0.45 && u < 0.5 ? 40 : u > 0.5 && u < 0.54 ? -20 : 0); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = "#5dff9a"; c.font = "800 24px Inter, Arial"; c.fillText("♥ 78", 8, 26); }} /></group>
    <IVStand p={[1.7, 0, -2.8]} />
    {/* OR table + patient (under the drape) */}
    <Cyl p={[0, 0.5, -1.4]} rt={0.25} h={1.0} color="#9aa3b8" line={2} /><Box p={[0, 0.05, -1.4]} s={[1.2, 0.1, 1.6]} color="#7a86a0" line={2} />
    <Box p={[0, 1.1, -1.4]} s={[1.3, 0.22, 3.6]} color="#2b3350" />
    <Ball p={[0, 1.4, -1.0]} r={1} s={[0.62, 0.28, 1.6]} color="#3f9fdf" ink={0.04} />
    <Ball p={[0, 1.5, -3.0]} r={0.36} color="#f1d0b0" /><Ball p={[0, 1.66, -3.15]} r={0.34} s={[1, 0.6, 1]} color="#5ab8ff" ink={0.03} />
    <ORLamp p={[0, 5.4, -1.4]} on={1} tilt={0.15} />
    <ORLamp p={[-1.6, 5.8, 0.4]} on={0.6} tilt={-0.3} />
    {/* where the surgeon stood: empty clogs, pooled gown, cap, dropped scalpel */}
    <group position={[1.35, 0, -0.9]}>
      <Ball p={[0, 0.12, 0]} r={0.75} s={[1.1, 0.22, 0.85]} color="#2fae7a" ink={0.04} /><Ball p={[0.25, 0.25, 0.1]} r={0.4} s={[1, 0.4, 0.8]} color="#29a070" ink={0.03} />
      {[-0.22, 0.22].map((x) => <Box key={x} p={[x, 0.16, 0.5]} s={[0.3, 0.3, 0.55]} color="#ff7aa8" line={2} />)}
      <Ball p={[-0.6, 0.12, 0.6]} r={0.28} s={[1, 0.45, 1]} color="#2fae7a" ink={0.03} />
      <Box p={[0.7, 0.03, 0.7]} s={[0.5, 0.03, 0.06]} rot={[0, 0.6, 0]} color="#d8dee8" line={1} />
      {[[-0.4, 0.4], [0.5, -0.4]].map(([x, z], i) => <Ball key={i} p={[x, 0.06, z]} r={0.12} s={[1.4, 0.4, 1]} color="#f4f6fb" ink={0.02} />)}
    </group>
    <group position={[-1.6, 0, 0.8]}><Cyl p={[0, 0.6, 0]} rt={0.05} h={1.2} color="#9aa3b8" line={2} /><Box p={[0, 1.25, 0]} s={[1.0, 0.06, 0.6]} color="#c9ced8" line={2} />{[0, 1, 2, 3].map((i) => <Box key={i} p={[-0.3 + i * 0.2, 1.31, 0]} s={[0.04, 0.02, 0.4]} color="#e8eef8" line={1} />)}</group>
    <Plant p={[4.9, 0, -4.6]} s={0.9} />
    <DustS t={t} c={[0, 2.5, -1]} area={[3, 3, 2]} color="rgba(230,255,250,.8)" />
    {/* the nurses who are left */}
    <Person p={[-3.9, 0, -4.2]} h={3.0} look={{ ...women[3], body: "#3fbfae", outfit: "scrubs", hat: "#3fbfae", glasses: false }} f={f + 9} pose={{ mood: "worry", arms: "head", armK: 1, nerv: 0.6, sweat: 1, lookX: 1 }} />
    <Person p={[-1.5, 0, -1.5]} h={3.2} look={{ ...women[4], body: "#3f8fdf", outfit: "scrubs", hat: "#3f8fdf", mask: "#bfe6ff" }} f={f} pose={{ mood: "worry", nerv: t > 22.4 ? 0.7 : 0.4, sweat: t > 22.6 ? 1 : 0, lookX: t < 22.6 ? 1 : -0.6, arms: "chest", armK: seg(t, 22.9, 23.2), hunch: 0.3 }} />
  </>);
};
/* =================== S7 23.80 – 28.58  "Women stepped into the abandoned jobs, and the world bent but didn't break." =================== */
const BL = 3.9, BU = 2.85, BT = 0.6, GR = 2.2;
const SLOTS = [-2.25, -0.75, 0.75, 2.25], JOBS = ["PILOT", "DRIVER", "SURGEON", "ENGINEER"];
const sagD = (t: number) => {
  if (t < 25.4) return 0.32 + 0.025 * Math.sin(t * 3.1) * (1 - seg(t, 25.0, 25.4));
  if (t < 26.75) return lerp(0.32, 0.1, seg(t, 25.4, 25.9, Easing.inOut(Easing.sin)));
  if (t < 27.6) return lerp(0.1, 0.65, Easing.inOut(Easing.sin)(clamp((t - 26.75) / 0.6)));
  const q = t - 27.6; return 0.05 + 0.6 * Math.exp(-q * 4.5) * Math.cos(q * 10);
};
const K7: Key[] = [
  { t: 23.6, pos: [-3.0, 1.3, 13.2], look: [0, 2.05, 0], fov: 58 },
  { t: 25.5, pos: [-1.2, 1.1, 11.8], look: [0, 2.0, 0], fov: 56 },
  { t: 26.9, pos: [0.5, 0.95, 10.2], look: [0, 2.3, 0], fov: 54 },
  { t: 28.75, pos: [1.7, 0.85, 10.6], look: [0, 2.5, 0], fov: 56 },
];
const S7 = ({ t, f }: Ctx) => {
  const D = sagD(t), yU = (x: number) => BU - D * (1 - (x / BL) ** 2), slope = (x: number) => 2 * D * x / (BL * BL);
  const N = 16, segL = 2 * BL / N;
  const crack = seg(t, 26.95, 27.35, Easing.out(Easing.quad));
  const gy = yU(0) + BT + GR;
  return (<>
    <Cam t={t} keys={K7} impacts={[[27.3, 0.02]]} />
    <Lights warm="#ffc0a0" />
    <SPlane k="sky7" p={[0, 24, -80]} s={[240, 90]} px={[32, 256]} draw={grad("#2a1a6a", "#8a2a8a", "#ff4a6a", "#ff9a4a", "#ffd27a")} />
    <GlowS p={[0, 4, -74]} r={26} color="rgba(255,170,90,1)" o={0.9} /><Ball p={[0, 3.5, -78]} r={6} color="#ffd27a" ink={0} />
    <Surface p={[0, 0, -20]} s={[120, 80]} rot={[-PI / 2, 0, 0]} kind="marble" a="#e8a882" b="#dc9a76" unit={2.4} />
    {Array.from({ length: 11 }, (_, i) => <BlockS key={i} p={[-30 + i * 6, 0, -48 - (i % 3) * 3]} s={[5, 7 + ((i * 5) % 9), 4]} color="#4a2a6a" seed={i + 40} lit={0.4} trim="#2a1640" on="#ffcf7a" off="rgba(20,10,40,.6)" />)}
    {/* end pillars */}
    {[-1, 1].map((s) => <group key={s} position={[s * (BL + 0.3), 0, 0]}><Box p={[0, BU / 2, 0]} s={[0.8, BU, 1.1]} color="#efe2cc" /><Box p={[0, BU - 0.12, 0]} s={[1.1, 0.24, 1.3]} color="#d8c8ac" line={3} /><Box p={[0, 0.15, 0]} s={[1.1, 0.3, 1.3]} color="#d8c8ac" line={3} /></group>)}
    {/* the beam, bending as one piece */}
    {Array.from({ length: N }, (_, i) => { const xc = -BL + (i + 0.5) * segL, a = Math.atan(slope(xc)); return <Box key={i} p={[xc, yU(xc) + BT / 2, 0]} s={[segL / Math.cos(a) + 0.04, BT, 1.0]} rot={[0, 0, a]} color={i % 2 ? "#b8743e" : "#c07a42"} line={i === 0 || i === N - 1 ? 4 : 0} />; })}
    <Box p={[0, BU + BT + 0.01, 0]} s={[0.01, 0.01, 0.01]} color="#000" line={0} />
    {/* beam outline top/bottom edges (follow the curve) */}
    {Array.from({ length: N }, (_, i) => { const xc = -BL + (i + 0.5) * segL, a = Math.atan(slope(xc)); return <React.Fragment key={"e" + i}><Box p={[xc, yU(xc), 0.5]} s={[segL / Math.cos(a) + 0.03, 0.04, 0.04]} rot={[0, 0, a]} color={INK} line={0} /><Box p={[xc, yU(xc) + BT, 0.5]} s={[segL / Math.cos(a) + 0.03, 0.04, 0.04]} rot={[0, 0, a]} color={INK} line={0} /></React.Fragment>; })}
    {SLOTS.map((x, i) => { const arrive = 23.85 + [0, 0.15, 0.08, 0.22][i] + 1.35; const lit = seg(t, arrive + 0.2, arrive + 0.5); return <React.Fragment key={i}>
      <SPlane k={"job" + i} p={[x, yU(x) + BT / 2, 0.52]} rot={[0, 0, Math.atan(slope(x))]} s={[1.3, 0.42]} px={[260, 84]} draw={label(JOBS[i], "#fffaf0", "#7a2a1a", 46)} />
      <GlowS p={[x, yU(x) + BT / 2, 0.7]} r={1.0} color="rgba(255,220,120,1)" o={0.45 * lit} /></React.Fragment>; })}
    {crack > 0 ? <CanvasPlane p={[0, yU(0) + BT / 2, 0.53]} s={[1.4, 0.58]} px={[280, 116]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = "round"; const k = crack; c.beginPath(); c.moveTo(W / 2, H); c.lineTo(W / 2 - 14, H - 40 * k); c.lineTo(W / 2 + 10, H - 70 * k); c.lineTo(W / 2 - 6, H - 100 * k); c.moveTo(W / 2 - 14, H - 40 * k); c.lineTo(W / 2 - 60 * k, H - 58 * k); c.moveTo(W / 2 + 10, H - 70 * k); c.lineTo(W / 2 + 70 * k, H - 86 * k); c.stroke(); }} /> : null}
    {/* the world riding on top */}
    <Globe p={[0, gy, 0]} r={GR} rotY={t * 0.35} />
    <GlowS p={[0, gy, 1]} r={4} color="rgba(120,190,255,1)" o={0.18} />
    {/* dressing */}
    {[-7.5, 7.5].map((x) => <React.Fragment key={x}><StreetLamp p={[x, 0, -3]} flip={x > 0} on={0.9} /><Cyl p={[x * 0.75, 2.5, -6]} rt={0.06} h={5} color="#2b3350" line={2} /><SPlane k={"ban" + x} p={[x * 0.75 + 0.5, 4.0, -6]} s={[0.9, 1.8]} px={[90, 180]} draw={(c, W, H) => { c.fillStyle = x < 0 ? "#e5233a" : "#2f6bff"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = "#ffc23a"; c.beginPath(); c.arc(W / 2, H / 2, 24, 0, 7); c.fill(); c.stroke(); }} /></React.Fragment>)}
    {[-6, 6].map((x) => <Plant key={x} p={[x, 0, 1.5]} s={1.2} pot="#c0643a" />)}
    {[-10, -4, 4, 10].map((x, i) => <Tree key={i} p={[x, 0, -12 - (i % 2) * 3]} s={1.4} leaf={i % 2 ? "#3a8a5a" : "#4a9a5a"} />)}
    {Array.from({ length: 5 }, (_, i) => <Pigeon key={i} p={[-14 + ((t * 2.2 + i * 6) % 30), 9 + (i % 3) * 1.5 + Math.sin(t * 2 + i) * 0.3, -18 - i * 2]} flap={f * 1.2 + i} s={1.4} yaw={0} />)}
    <DustS t={t} c={[0, 2, 0]} area={[5, 5, 3]} color="rgba(255,210,160,.9)" />
    {/* abandoned tools of the job, lying where the men stood */}
    <group position={[SLOTS[0] + 0.62, 0, 0.95]} rotation={[0, 0.4, 0.25]}><Cyl p={[0, 0.14, 0]} rt={0.26} rb={0.22} h={0.18} color="#1d2f66" line={2} /><Cyl p={[0.08, 0.05, 0.1]} rt={0.27} h={0.03} color="#111" line={1} /><Box p={[0, 0.18, 0.24]} s={[0.12, 0.08, 0.02]} color="#ffc23a" line={1} /></group>
    <Ring p={[SLOTS[1] + 0.6, 0.05, 0.95]} r={0.3} tube={0.05} color="#1b1b2a" rot={[-PI / 2, 0, 0]} />
    <group position={[SLOTS[2] + 0.6, 0.04, 0.95]}><Ring p={[0, 0, 0]} r={0.26} tube={0.03} color="#3a3a4a" rot={[-PI / 2, 0, 0]} arc={PI * 1.5} /><Ball p={[0.26, 0.03, 0]} r={0.09} color="#c9ced8" ink={0.02} /></group>
    <group position={[SLOTS[3] + 0.6, 0, 0.95]}><Ball p={[0, 0.02, 0]} r={0.3} s={[1, 0.85, 1]} color="#ffc23a" ink={0.03} /><Cyl p={[0, 0.02, 0]} rt={0.4} h={0.04} color="#ffc23a" line={1} /></group>
    {/* the women step in and hold the world up */}
    {SLOTS.map((x, i) => {
      const ts = 23.85 + [0, 0.15, 0.08, 0.22][i], te = ts + 1.35, k = Easing.inOut(Easing.sin)(clamp((t - ts) / (te - ts)));
      const sx = x + (i < 2 ? -3.0 : 3.0), P: V3 = [lerp(sx, x, k), 0, lerp(4.2, 0.05, k)], moving = t > ts && t < te;
      const dist = Math.hypot(P[0] - sx, P[2] - 4.2), h = 3.0;
      const ka = seg(t, te + 0.05, te + 0.4, Easing.out(Easing.back(1.4)));
      const load = (BU - yU(x)) / BU, sq = ka > 0.5 ? -load * 1.0 + (D < 0.05 ? (0.05 - D) * 0.4 : 0) : 0;
      const ty = yU(x) / (h * (1 + sq));
      const effort = t > 26.7 && t < 27.75, win = t > 27.8;
      return <Person key={i} p={P} h={h} look={women[i]} f={f + i * 11} pose={{ mood: win ? "grin" : effort ? "angry" : ka > 0.5 ? "deadpan" : "deadpan", flip: i >= 2, walk: moving ? dist * WALK : undefined, speed: moving ? 0.85 : 0,
        armR: [0.25, ty], armL: [-0.25, ty], armRK: ka, armLK: ka, squash: sq, nerv: effort ? 0.55 : 0, sweat: effort || (t > 27.6 && t < 28.2) ? 1 : 0, lookX: ka > 0.5 ? 0 : (i < 2 ? 1 : 1) }} />;
    })}
  </>);
};

/* =================== S8 28.58 – 34.80  "Until one scientist in Copenhagen opened a freezer. Inside were rows of frozen vials." =================== */
const FZ: V3 = [0.6, 0, -6.4], OPEN0 = 30.75;
const openK = (t: number) => Easing.out(Easing.cubic)(clamp((t - OPEN0) / 0.75)) * 0.95;
const handleW = (t: number): V3 => { const ph = -openK(t) * 1.9, lx = 2.15, lz = 0.28; return [FZ[0] - 1.2 + lx * Math.cos(ph) + lz * Math.sin(ph), 2.08, FZ[2] + 0.7 - lx * Math.sin(ph) + lz * Math.cos(ph)]; };
const sciX8 = (t: number) => lerp(-1.4, 2.15, Easing.inOut(Easing.sin)(clamp((t - 29.05) / 1.2))) + 0.35 * seg(t, 31.25, 31.7, Easing.inOut(Easing.sin));
const K8: Key[] = [
  { t: 28.38, pos: [-5.2, 2.8, 15.5], look: [-1.0, 3.0, -2.0], fov: 56 },
  { t: 29.4, pos: [-1.6, 2.5, 9.8], look: [0.2, 2.2, -2.0], fov: 56 },
  { t: 30.2, pos: [0.0, 2.2, 2.6], look: [0.4, 2.0, -6], fov: 54 },
  { t: 30.65, pos: [0.15, 2.15, -1.2], look: [1.0, 1.9, -6], fov: 54 },
  { t: 31.35, pos: [0.4, 2.3, -2.3], look: [1.3, 1.8, -6.4], fov: 52 },
  { t: 32.5, pos: [0.9, 2.25, -2.9], look: [0.8, 2.0, -6.4], fov: 50 },
  { t: 33.7, pos: [0.95, 2.1, -3.25], look: [0.65, 1.95, -6.5], fov: 48 },
  { t: 34.95, pos: [1.25, 2.0, -3.45], look: [0.55, 1.9, -6.5], fov: 46 },
];
const S8 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K8).pos, op = openK(t);
  const PS: V3 = [sciX8(t), 0, -5.0], h = 3.3, moving = t > 29.05 && t < 30.25;
  const reachK = seg(t, 30.3, 30.62) * (1 - seg(t, 31.0, 31.3));
  const hTgt = toLocal(PS, handleW(t), cam, h);
  const awe = t > 31.2;
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#ffd8b0" />
    <SPlane k="sky8" p={[0, 18, -60]} s={[200, 70]} px={[32, 256]} draw={grad("#0e1a4a", "#2a3a8a", "#8a5aa8", "#ff9a6a")} />
    <Ball p={[12, 20, -55]} r={2.2} color="#fff6d8" ink={0} /><GlowS p={[12, 20, -54]} r={6} color="rgba(255,240,210,1)" o={0.5} />
    {/* canal + quay */}
    <Surface p={[0, -0.6, 16]} s={[80, 28]} rot={[-PI / 2, 0, 0]} kind="plain" a="#1d4f8a" b="#1d4f8a" />
    {Array.from({ length: 16 }, (_, i) => <GlowS key={i} p={[-12 + i * 1.7 + Math.sin(t + i) * 0.3, -0.55, 4 + (i * 7) % 14]} r={0.5} color={i % 3 ? "rgba(255,210,120,1)" : "rgba(160,200,255,1)"} o={0.35 + 0.25 * Math.sin(t * 3 + i)} />)}
    <Box p={[0, -0.3, 2.6]} s={[80, 0.6, 0.4]} color="#8a8f9a" line={3} />
    <Surface p={[0, 0.0, 0.3]} s={[80, 4.6]} rot={[-PI / 2, 0, 0]} kind="tile" a="#9a8f86" b="#8f847a" unit={0.9} />
    {/* Nyhavn-style houses */}
    {[[-13.2, 8, "#2f6bff"], [-9.0, 7, "#e5483f"], [-4.85, 8.6, "#ffc23a"], [4.85, 7.6, "#ff7a29"], [9.0, 8.4, "#2fbfa0"], [13.2, 7, "#ff6aa0"]].map(([x, hh, col], i) => <GableHouse key={i} p={[x as number, 0, -4.5]} w={4.1} h={hh as number} d={5} color={col as string} seed={i + 2} lit={0.55} />)}
    {/* the lab: facade with a real open window */}
    <Box p={[-2.2, 4.5, -2.0]} s={[1.2, 9, 0.3]} color="#e8eef6" /><Box p={[2.2, 4.5, -2.0]} s={[1.2, 9, 0.3]} color="#e8eef6" />
    <Box p={[0, 0.45, -2.0]} s={[3.2, 0.9, 0.3]} color="#e8eef6" /><Box p={[0, 6.25, -2.0]} s={[3.2, 5.5, 0.3]} color="#e8eef6" />
    <Box p={[0, 9.15, -2.0]} s={[5.8, 0.3, 0.6]} color="#2b3350" line={3} />
    <Box p={[0, 0.85, -1.75]} s={[3.5, 0.12, 0.35]} color="#fffaf0" line={2} /><Box p={[0, 3.55, -1.8]} s={[3.5, 0.14, 0.25]} color="#fffaf0" line={2} />
    {[-1, 1].map((s) => <group key={s} position={[s * 1.6, 2.2, -1.85]} rotation={[0, s * -1.2 * -1, 0]}><Box p={[-s * 0.8, 0, 0]} s={[1.6, 2.6, 0.08]} color="#fffaf0" line={3} /><Box p={[-s * 0.8, 0, 0.03]} s={[1.3, 2.3, 0.02]} color="#bfe6ff" line={1} /></group>)}
    <SPlane k="cryosign" p={[0, 4.35, -1.83]} s={[3.1, 0.95]} px={[310, 95]} draw={(c, W, H) => { c.fillStyle = "#1d2f66"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = "#7fe8ff"; c.font = "900 44px Inter, Arial"; c.textAlign = "center"; c.fillText("❄ CRYO-BANK", W / 2, 46); c.fillStyle = "#fff"; c.font = "800 22px Inter, Arial"; c.fillText("KØBENHAVN", W / 2, 78); }} />
    <SPlane k="labup" p={[0, 6.9, -1.83]} s={[3.0, 3.6]} px={[150, 180]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { c.fillStyle = (r + k) % 2 ? "#cfeaff" : "#2a2f5a"; c.fillRect(18 + k * 66, 14 + r * 56, 48, 40); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(18 + k * 66, 14 + r * 56, 48, 40); } }} />
    {/* interior */}
    <Surface p={[0, 0.01, -5.8]} s={[5.6, 7.6]} rot={[-PI / 2, 0, 0]} kind="tile" a="#dfe8f0" b="#d2dce6" unit={1.0} />
    <Surface p={[0, 2.1, -9.6]} s={[5.6, 4.2]} kind="tile" a="#cfe6f4" b="#c4dcec" unit={0.8} />
    {[-1, 1].map((s) => <Surface key={s} p={[s * 2.8, 2.1, -5.8]} s={[7.6, 4.2]} rot={[0, -s * PI / 2, 0]} kind="tile" a="#d8ecf8" b="#cde2f0" unit={0.8} />)}
    <Box p={[0, 4.25, -5.8]} s={[5.6, 0.1, 7.6]} color="#eef4fa" line={0} />
    {[-4.0, -7.0].map((z) => <GlowS key={z} p={[0, 3.9, z]} r={1.6} color="rgba(220,240,255,1)" o={0.5} />)}
    <Box p={[-2.25, 1.35, -5.6]} s={[1.0, 0.12, 6.4]} color="#f4f6fb" line={3} /><Box p={[-2.25, 0.65, -5.6]} s={[0.9, 1.3, 6.2]} color="#9fb4d8" />
    <group position={[-2.25, 1.41, -3.6]}><Box p={[0, 0.06, 0]} s={[0.5, 0.12, 0.4]} color="#2b3350" line={2} /><Box p={[-0.1, 0.45, 0]} s={[0.12, 0.7, 0.12]} rot={[0, 0, 0.3]} color="#e8eef8" line={2} /><Cyl p={[0.08, 0.7, 0]} rt={0.07} h={0.4} rot={[0, 0, -0.5]} color="#2b3350" line={2} /></group>
    {[["#ff4fa0", -4.6], ["#5dff9a", -5.0], ["#5ad8ff", -5.4]].map(([col, z], i) => <group key={i} position={[-2.25, 1.41, z as number]}><Ball p={[0, 0.25, 0]} r={0.22} color={col as string} ink={0.03} /><Cyl p={[0, 0.55, 0]} rt={0.07} h={0.3} color="#dff6ff" line={1} /><GlowS p={[0, 0.25, 0.2]} r={0.5} color={col as string} o={0.4} /></group>)}
    <group position={[-2.25, 1.41, -6.4]}><Box p={[0, 0.1, 0]} s={[0.4, 0.2, 0.9]} color="#e8eef8" line={2} />{Array.from({ length: 5 }, (_, i) => <Cyl key={i} p={[0, 0.3, -0.36 + i * 0.18]} rt={0.05} h={0.4} color={["#ff4fa0", "#5ad8ff", "#ffc23a", "#5dff9a", "#7c4dff"][i]} line={1} />)}</group>
    <Monitor p={[-2.3, 1.41, -7.6]} rot={[0, PI / 2, 0]} s={0.9} screen="#1d4fa0" />
    {[1.7, 2.3].map((x, i) => <group key={i} position={[x, 0, -8.8]}><Cyl p={[0, 0.8, 0]} rt={0.32} h={1.6} color="#c9d2e0" /><Cyl p={[0, 1.7, 0]} rt={0.14} h={0.2} color="#2b3350" line={2} /></group>)}
    <Shelf p={[-1.3, 0, -9.3]} w={2.2} rows={3} seed={5} wood="#8a96b8" />
    <SPlane k="biohaz" p={[2.77, 2.6, -4.2]} rot={[0, -PI / 2, 0]} s={[0.8, 0.8]} px={[120, 120]} draw={label("☣", "#ffc23a", INK, 80)} />
    <Clock p={[2.77, 3.4, -7.0]} r={0.4} t={t} />
    <Frame p={[1.0, 3.0, -9.55]} s={[1.0, 0.8]} art={2} />
    <Freezer p={FZ} open={op} t={t} temp="-196°C" />
    {/* cold fog spilling out */}
    {Array.from({ length: 10 }, (_, i) => { const d = t - OPEN0 - 0.1 - i * 0.06; if (d <= 0) return null; return <GlowS key={i} p={[FZ[0] - 1.0 + i * 0.22 + Math.sin(i * 2) * 0.4 * d, 0.25 + 0.1 * Math.sin(d * 2 + i), -5.6 + 0.55 * Math.min(d, 2.2)]} r={Math.min(0.9, 0.45 + 0.3 * d)} color="rgba(220,245,255,1)" o={0.3 * clamp(1 - d / 2.4)} />; })}
    {op > 0 ? <GlowS p={[PS[0] - 0.2, 2.2, PS[2] + 0.3]} r={1.4} color="rgba(120,210,255,1)" o={0.35 * op} /> : null}
    {/* street outside */}
    {[-7, -2.9, 3.4, 7.2].map((x, i) => <StreetLamp key={i} p={[x, 0, 2.0]} on={1} flip={i % 2 === 1} />)}
    {[[-6.2, 1.4], [-5.2, 1.5], [6.0, 1.4]].map(([x, z], i) => <Bike key={i} p={[x, 0, z]} yaw={0.1 * i} color={["#2f8cff", "#ff4fa0", "#ffc23a"][i]} />)}
    {[-3.8, 4.2, 10].map((x) => <Cyl key={x} p={[x, 0.35, 2.3]} rt={0.14} h={0.7} color="#2b3350" line={2} />)}
    <group position={[-3.6, 0, 1.0]}><Cyl p={[0, 1.6, 0]} rt={0.06} h={3.2} color="#2b3350" line={2} /><SPlane k="kbh" p={[0, 3.1, 0.05]} s={[1.9, 0.45]} px={[380, 90]} draw={label("KØBENHAVN", "#11804a", "#fff", 50)} /></group>
    {[[-7.5, 7, "#e5233a", 0], [3.5, 9, "#2f6bff", 1], [-1.0, 13, "#ffc23a", 2]].map(([x, z, col, i]) => <Boat key={i as number} p={[x as number, -0.6, z as number]} yaw={0.1} color={col as string} bob={Math.sin(t * 1.6 + (i as number)) * 0.06} />)}
    <DustS t={t} c={[1, 1.8, -5.5]} area={[1.6, 2, 1.2]} color="rgba(200,240,255,.9)" />
    {/* the scientist */}
    <Person p={PS} h={h} look={sci} f={f} pose={{ mood: awe ? "shock" : t > 30.3 ? "deadpan" : "smile", lookX: t < 30.25 ? 1 : -1, walk: moving ? (PS[0] + 1.4) * WALK : undefined, speed: moving ? 0.8 : 0,
      armR: undefined, armL: [hTgt[0], hTgt[1]], armLK: reachK, squash: t > OPEN0 && t < OPEN0 + 0.2 ? -0.05 : 0, tilt: t > OPEN0 && t < OPEN0 + 0.35 ? 0.05 : 0, arms: awe ? "chest" : undefined, armK: seg(t, 31.3, 31.6) }} />
  </>);
};

/* =================== S9 34.80 – 44.0  "These tiny samples ... every future generation now depended on what was stored inside them." =================== */
const DAIS = 0.5, BPY = 3.6, BLL = 2.6, ROD = 1.7, PLACE = 36.8, TL = PLACE + 0.32, VS = 1.6;
const angS = (t: number) => t < PLACE ? 0.28 : -0.32 + 0.6 * Math.exp(-(t - PLACE) * 3.5) * Math.cos((t - PLACE) * 6.5);
const panW = (t: number, side: -1 | 1): V3 => { const p = panPos(angS(t), BPY, BLL, ROD, side); return [p[0], p[1] + DAIS, p[2]]; };
const PS9: V3 = [3.35, DAIS, 1.0], H9 = 3.3;
const K9: Key[] = [
  { t: 34.6, pos: [4.6, 2.55, 3.7], look: [3.75, 2.4, 1.0], fov: 40 },
  { t: 36.25, pos: [4.9, 2.9, 5.8], look: [2.6, 2.5, 0.6], fov: 46 },
  { t: 37.4, pos: [5.4, 3.3, 8.6], look: [-0.2, 2.4, 0], fov: 54 },
  { t: 39.3, pos: [4.0, 4.6, 11.0], look: [0, 2.2, 0], fov: 56 },
  { t: 41.4, pos: [1.5, 10.5, 16.5], look: [0, 1.0, -2], fov: 58 },
  { t: 44.2, pos: [0, 15.5, 21], look: [0, 0.4, -4], fov: 60 },
];
const gold0: V3[] = [[-0.4, 0.18, 0], [0, 0.18, 0.05], [0.4, 0.18, -0.05], [-0.2, 0.38, 0], [0.2, 0.38, 0], [0, 0.58, 0]];
const rings9 = [0, 1, 2, 3, 4].map((k) => { const R = 7.5 + 2.8 * k, n = Math.floor(2 * PI * R / 2.4); return Array.from({ length: n }, (_, i) => { const a = (i + (k % 2) * 0.5) / n * PI * 2; return { R, a, k, i }; }); }).flat();
const S9 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K9).pos, ang = angS(t);
  const camHold = camAt(36.2, K9).pos;
  const held = (c: V3): V3 => { const w = toWorld(PS9, [0.2 * H9, 0.52 * H9, 0.15], c); return [w[0], w[1] + 0.25, w[2]]; };
  const panTop = (tt: number): V3 => { const p = panW(tt, 1); return [p[0], p[1] + 0.08 + 0.25 * VS, p[2] + 0.05]; };
  let vial: V3; if (t < 36.2) vial = held(cam); else if (t < PLACE) { const k = Easing.inOut(Easing.sin)((t - 36.2) / (PLACE - 36.2)); const a = held(camHold), b = panTop(PLACE); vial = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * PI) * 0.35, lerp(a[2], b[2], k)]; } else vial = panTop(t);
  const handTgt = t < 36.2 ? ([0.2, 0.52] as [number, number]) : toLocal(PS9, [vial[0], vial[1] - 0.25, vial[2]], cam, H9);
  const handK = 1 - seg(t, PLACE + 0.05, PLACE + 0.45);
  const jb = jumpBack(t, PLACE + 0.25, 0.36, 0.35), P: V3 = [PS9[0] + 0.4 * jb.jt, DAIS + jb.air, PS9[2]];
  const L = panW(t, -1), Rp = panW(t, 1);
  const pulseR = 5 + 10 * (t - 39.8), pulseO = t > 39.8 && t < 41.9 ? 0.8 * (1 - (t - 39.8) / 2.1) : 0;
  const beam = seg(t, 39.4, 40.0) * (0.75 + 0.25 * Math.sin(t * 3));
  return (<>
    <Cam t={t} keys={K9} fovKick={[38.05]} />
    <Lights warm="#ffe0b0" />
    <Stars p={[0, 30, -90]} s={[260, 110]} t={t} top="#05031a" bottom="#2a1a5e" n={180} />
    <Ball p={[-30, 26, -85]} r={4} color="#fff6d8" ink={0} /><GlowS p={[-30, 26, -84]} r={12} color="rgba(255,240,210,1)" o={0.45} />
    <Surface p={[0, -0.01, -20]} s={[220, 200]} rot={[-PI / 2, 0, 0]} kind="marble" a="#1d1550" b="#191248" unit={4} />
    {/* dais */}
    <Cyl p={[0, DAIS / 2, 0]} rt={5} h={DAIS} color="#f2ece0" /><Ring p={[0, DAIS, 0]} r={5} tube={0.06} color="#ffc23a" rot={[PI / 2, 0, 0]} />
    <Surface p={[0, DAIS + 0.01, 0]} s={[7, 7]} rot={[-PI / 2, 0, 0]} kind="marble" a="#f2ece0" b="#e6dccb" unit={1.4} />
    <Balance p={[0, DAIS, 0]} ang={ang} py={BPY} L={BLL} rod={ROD} />
    {/* gold: rides the left pan, then is flung off when it stops at the top */}
    {gold0.map((g, i) => { if (t < TL) return <GoldBar key={i} p={[L[0] + g[0], L[1] + 0.08 + g[1] - 0.08, L[2] + g[2]]} rot={[0, i * 0.3, 0]} />;
      const w0: V3 = [panW(TL, -1)[0] + g[0], panW(TL, -1)[1] + g[1], g[2]]; const dr = drop(w0, [-1.0 - 0.35 * i, 2.4 + 0.5 * (i % 3), i % 2 ? 0.7 : -0.6], 18, DAIS + 0.1, t - TL); const u = clamp((t - TL) / dr.tl);
      return <GoldBar key={i} p={dr.p} rot={[PI * 2 * u, i * 0.7, (i % 2 ? 1 : -1) * PI * u]} />; })}
    {[0, 1, 2, 3].map((i) => { const w0: V3 = [panW(TL, -1)[0] + Math.sin(i * 2) * 0.4, panW(TL, -1)[1] + 0.12, Math.cos(i * 2) * 0.3]; const dr = t < TL ? null : drop(w0, [-0.6 - 0.5 * i, 3.0, (i - 1.5) * 0.5], 18, DAIS + 0.02, t - TL); return <Cyl key={"c" + i} p={dr ? dr.p : [L[0] + Math.sin(i * 2) * 0.4, L[1] + 0.12, Math.cos(i * 2) * 0.3]} rt={0.16} h={0.05} rot={[dr ? (t - TL) * 9 * (dr.landed ? 0 : 1) : 0, 0, 0]} color="#ffd23a" line={1} />; })}
    {/* the vial */}
    <Vial p={vial} s={VS} glow={0.8 + 0.4 * beam} />
    <GlowS p={[vial[0], vial[1], vial[2] + 0.2]} r={1.2 + 1.5 * beam} color="rgba(110,220,255,1)" o={0.45 + 0.3 * beam} />
    {beam > 0 ? <mesh position={[Rp[0], Rp[1] + 6, Rp[2]]}><cylinderGeometry args={[0.25, 0.6, 12, 16, 1, true]} /><meshBasicMaterial color="#7fe0ff" transparent opacity={0.22 * beam} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh> : null}
    {/* pulse ring travelling out over the field */}
    {pulseO > 0 ? <mesh position={[0, 0.06, 0]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[Math.max(0.01, pulseR - 0.35), pulseR + 0.35, 128]} /><meshBasicMaterial color="#ffd27a" transparent opacity={pulseO} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh> : null}
    {/* the cradles: every future generation */}
    {rings9.map(({ R, a, k, i }) => { const lt = 39.8 + (R - 5) / 10 + 0.03 * Math.sin(a * 7); const g = seg(t, lt, lt + 0.35); return <Cradle key={k + "-" + i} s={1.35} p={[Math.sin(a) * R, 0, Math.cos(a) * R]} yaw={a + PI / 2} rock={g > 0 ? 0.08 * Math.sin(t * 2.2 + i + k) * g : 0} line={k === 0 ? 2 : 0} glow={0.8 * g} color={g > 0.3 ? ["#ffc8de", "#c8e4ff", "#fff0a8", "#d2f5c8"][(i + k) % 4] : "#4a4680"} />; })}
    <DustS t={t} c={[0, 2, 0]} area={[6, 6, 6]} color="rgba(190,230,255,.9)" />
    {/* the scientist */}
    <Person p={P} sy={DAIS} h={H9} look={sci} f={f} pose={{ mood: t < PLACE + 0.2 ? (t < 36.0 ? "smile" : "deadpan") : t < 38.6 ? "shock" : "smile", lookX: t < 36.0 ? 1 : t < 38.6 ? -1 : -0.6, armR: handTgt, armRK: handK, arms: t > 38.6 ? "chest" : undefined, armK: seg(t, 38.6, 38.9), squash: jb.sq, air: jb.air > 0 ? 1 : 0, nerv: t > PLACE + 0.2 && t < 38.4 ? 0.35 : 0 }} />
    {void Rp}
  </>);
};

const CUTS = [0, 5.69, 8.98, 11.45, 13.86, 17.37, 21.30, 23.80, 28.58, 34.80, 44.0];
const TINT = ["rgba(255,140,90,.06)", "rgba(80,170,255,.04)", "rgba(40,90,200,.07)", "rgba(80,160,255,.05)", "rgba(255,220,180,.04)", "rgba(255,230,120,.06)", "rgba(40,200,180,.06)", "rgba(255,80,120,.07)", "rgba(60,120,255,.08)", "rgba(70,40,200,.10)"];
export const MenVanish: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const si = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <Scene first start={CUTS[0]} end={CUTS[1]} bg="#ff9a6a">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg="#7fc4ff">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg="#14203a" trans="whip">{(c) => <S3a {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg="#5aa8ff" trans="zoom">{(c) => <S3b {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg="#9fd0ff">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#9fd6ff" trans="flash">{(c) => <S5 {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg="#5cbfb2" trans="whip">{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg="#ff7a6a" trans="zoom">{(c) => <S7 {...c} />}</Scene>
      <Scene start={CUTS[8]} end={CUTS[9]} bg="#2a3a8a">{(c) => <S8 {...c} />}</Scene>
      <Scene start={CUTS[9]} end={CUTS[10]} bg="#0b0726" trans="iris">{(c) => <S9 {...c} />}</Scene>
      <Grade t={t} shaft={false} tint={TINT[si]} />
      <Captions />
    </AbsoluteFill>
  );
};
