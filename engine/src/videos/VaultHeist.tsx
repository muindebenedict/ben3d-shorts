// "The guard who begged to be locked in the vault" — 12 scenes, 9:16 720x1280 30fps, 55.83 s voiceover (trimmed).
// S1  lobby night: close on the kneeling guard begging -> pull back + rise to the 10-ton round vault door, clock above it.
// S2  reverse two-shot: the manager does the "losing his mind" finger twirl, a cartoon spiral spins beside it.
// S3  the bet at the manager's desk: high angle, five bills dealt one by one, crane down, hands up, a single bill slid over.
// S4  inside the vault: pat-down (pockets inside-out, a moth flies out), tilt to the CCTV turning on, door slams shut (impact).
// S5a security room: the manager watches the wall of feeds all night, clock + moon race, push into CAM 1 / CAM 2.
// S5b inside the vault: slow push from behind the cash to the guard sitting against the door, staring at his watch.
// S6  6 AM dawn: clock close -> tilt down, wheel spins, bolts retract, door swings open, bills handed over, the manager laughs.
// S7  morning: guard smiles, nods thanks, takes off his cap and drops it on the spot (floor-level shot), walks out.
// S8  vault, two nights later: calendar flips twice, track along the shelves, a wave of poofs empties the vault, silent alarm.
// S9a CCTV rewind: security-cam view, telestrator circles: CASH (ignored) vs the WATCH.
// S9b push into the watch -> macro: the watch records the clicks of the giant time-lock gears (sound rings + waveform).
// S9c night: the crew dials the code read off the watch, bolts retract, the door opens and gold light floods out.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../style/toon";
import { Look, drawPuppet } from "../style/puppet";
import { Person, Lights, Grade, Calendar, seg, lerp, clamp, V3 } from "../style/kit";
import { WallDoor, Plant, Frame, Chair, Cabinet, Cooler, Lamp, Rug, Shaft, Monitor } from "../style/props";
import { Cam, Key, camAt, FaceGroup, hand, Bench, Bin, Mug, Stars, SpotCone } from "../style/extra";
import { SPlane, GlowS, DustS, Poof, Ring, ClockFace, Wire, HandGrip, DeskLamp, Briefcase } from "../style/extra2";
import { HolePlate, VaultDoor, CashBundle, CashStack, GoldPyramid, MoneyBag, Bill, DepositWall, SteelShelf, CCTV, FeedScreen, AlarmBell, Beacon, BigWatch, Gear } from "../style/bank";
import { Captions } from "../Main";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, H = 3.75;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris" | "rewind";
const PI = Math.PI;

/* ---------- scene wrapper: 6 transition kinds + optional DOM overlay ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode; overlay?: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children, overlay }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} overlay={overlay} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode; overlay?: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children, overlay }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && (trans === "whip" || trans === "zoom") ? (1 - ke) * (trans === "zoom" ? 8 : 14) : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  const rw = !first && trans === "rewind" ? clamp(1 - f / 20) : 0; // VHS rewind: tracking bars + jitter for ~0.6 s
  const op = first || trans === "whip" || trans === "iris" || trans === "rewind" ? 1 : k;
  return (
    <AbsoluteFill style={{ opacity: op, transform: `translateX(${tx}px) translateY(${rw > 0 ? Math.sin(f * 9) * 14 * rw : 0}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(${1.32 - rw * 0.8}) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 260 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {overlay ? overlay({ t, f }) : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
      {rw > 0 ? <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(255,255,255,${0.25 * rw}) 0 6px, transparent 6px ${40 + (f * 37) % 30}px)`, mixBlendMode: "screen" }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- helpers ---------- */
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.05)); };
const mixV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// arc between two points with a lift (for dealt bills / handed props)
const arc = (a: V3, b: V3, k: number, lift: number): V3 => { const m = mixV(a, b, k); return [m[0], m[1] + Math.sin(k * PI) * lift, m[2]]; };
// jump/flinch: anticipation squash -> hop -> landing squash
const flinch = (t: number, j0: number, jd = 0.3, hgt = 0.25) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.1 ? 0 : t < j0 ? -0.12 * seg(t, j0 - 0.1, j0, Easing.linear) : t < j0 + jd ? 0.1 : -0.16 * land; return { air, sq }; };
// walking between two points over [t0,t1]: position + walk phase (= distance * WALK, no foot sliding) + moving flag
const walkPath = (t: number, a: V3, b: V3, t0: number, t1: number, ease = Easing.inOut(Easing.sin)) => { const k = ease(clamp((t - t0) / (t1 - t0))); const d = Math.hypot(b[0] - a[0], b[2] - a[2]); return { p: mixV(a, b, k), walk: k * d * WALK, moving: t > t0 && t < t1, left: b[0] < a[0] }; };

/* ---------- cast ---------- */
const guard: Look = { skin: "", body: "#3557a8", outfit: "uniform", hat: "#1d2f66", hatStyle: "cap", hatBand: "#ffc23a", hair: "short", hairColor: "#2a1a12", badge: "#ffc23a", belt: "#1b1b2a", mustache: "#2a1a12" };
const guardNoCap: Look = { ...guard, hat: undefined, hatStyle: undefined };
const guardNight: Look = { skin: "", body: "#23263a", outfit: "leather", hair: "short", hairColor: "#2a1a12", mustache: "#2a1a12", hat: "#1b1b2a", hatStyle: "dome" };
const manager: Look = { skin: "", body: "#7a2438", outfit: "suit", tie: "#ffc23a", shirt: "#ffffff", hair: "swept", hairColor: "#1b1b2a", glasses: true };
const crewA: Look = { skin: "", body: "#1b1b2a", outfit: "hoodie", hair: "messy", hairColor: "#111", mask: "#2b2b3a" };
const crewB: Look = { skin: "", body: "#2b2236", outfit: "leather", hat: "#3a1a2a", hatStyle: "dome", hair: "none" };

/* ---------- shared set: bank lobby (z > 0) + vault wall with the round door (z = 0) + vault interior (z < 0) ---------- */
type Tone = "night" | "dawn" | "day";
type DoorState = { open?: number; bolts?: number; wheel?: number; dial?: number; gears?: number };
const DCY = 2.5, DR = 2.3;
const WHEEL: V3 = [-DR * 0.22, DCY + DR * 0.02, 0.81], DIAL: V3 = [DR * 0.52, DCY + DR * 0.14, 0.65];
const VaultWall: React.FC<{ d: DoorState; lobbyWall: [string, string]; vaultWall?: [string, string] }> = ({ d, lobbyWall, vaultWall = ["#6f7b95", "#66728a"] }) => {
  const pw = 6.2, top = DCY + pw / 2; // plate spans y -0.6 .. 5.6
  const pieces: [number, number, number, number][] = [[-11, -pw / 2, 0, 9], [pw / 2, 11, 0, 9], [-pw / 2, pw / 2, top, 9]];
  return (<>
    {pieces.map(([x0, x1, y0, y1], i) => <Surface key={"l" + i} p={[(x0 + x1) / 2, (y0 + y1) / 2, 0.23]} s={[x1 - x0, y1 - y0]} kind="tile" a={lobbyWall[0]} b={lobbyWall[1]} unit={1.5} />)}
    {pieces.map(([x0, x1, y0, y1], i) => <Surface key={"v" + i} p={[(x0 + x1) / 2, (y0 + y1) / 2, -0.23]} rot={[0, PI, 0]} s={[x1 - x0, y1 - y0]} kind="tile" a={vaultWall[0]} b={vaultWall[1]} unit={1.1} />)}
    <HolePlate p={[0, DCY, 0]} w={pw} h={pw} r={DR + 0.04} depth={0.44} color="#8f9bb3" />
    <Ring p={[0, DCY, 0.26]} r={DR + 0.2} tube={0.1} color="#c3ccdb" />
    {[[0, top + 0.12, pw + 0.5, 0.26], [-pw / 2 - 0.12, top / 2, 0.26, top + 0.2], [pw / 2 + 0.12, top / 2, 0.26, top + 0.2]].map(([x, y, w, h], i) => <Box key={"g" + i} p={[x, y, 0.3]} s={[w, h, 0.14]} color="#d9a630" line={3} />)}
    <VaultDoor p={[0, 0, 0]} r={DR} cy={DCY} {...d} />
    <Box p={[0, 0.09, 0.42]} s={[pw, 0.18, 0.4]} color="#8a96b0" line={3} />
  </>);
};
const Lobby: React.FC<{ t: number; tone: Tone; d: DoorState; clock: [number, number]; noCeil?: boolean }> = ({ t, tone, d, clock, noCeil }) => {
  const wall: [string, string] = tone === "night" ? ["#233a7a", "#20356f"] : tone === "dawn" ? ["#3a3f86", "#353a7c"] : ["#2f58a8", "#2b519c"];
  const sky = tone === "night" ? grad("#070a2a", "#1a1f5a", "#2c2a6e") : tone === "dawn" ? grad("#3a3f9a", "#ff7a8a", "#ffc27a") : grad("#4aa8ff", "#9fd6ff", "#e8f6ff");
  const lampO = tone === "night" ? 0.85 : tone === "dawn" ? 0.55 : 0.25;
  return (<>
    <Surface p={[0, 0, 8.3]} s={[24, 17]} rot={[-PI / 2, 0, 0]} kind="marble" a="#ece4d0" b="#d9ccb0" unit={2.4} />
    <Rug p={[0, 0, 7.5]} s={[3.2, 13]} a="#a0202e" b="#ffc23a" />
    <VaultWall d={d} lobbyWall={wall} />
    {/* clock + sign above the door */}
    <Box p={[0, 7.45, 0.3]} s={[1.9, 1.9, 0.12]} color="#d9a630" line={3} />
    <ClockFace p={[0, 7.45, 0.4]} r={0.8} h={clock[0]} m={clock[1]} />
    <SPlane k="vaultsign" p={[0, 6.15, 0.36]} s={[2.6, 0.55]} px={[420, 90]} draw={label("MAIN VAULT", "#0f1a3d", "#ffd23a", 58)} />
    {/* columns + sconces */}
    {[-5.2, 5.2].map((x) => <group key={x} position={[x, 0, 1.0]}><Box p={[0, 0.25, 0]} s={[1.3, 0.5, 1.3]} color="#efe6d2" /><Cyl p={[0, 4.4, 0]} rt={0.46} h={7.8} color="#f4ecda" /><Box p={[0, 8.5, 0]} s={[1.3, 0.5, 1.3]} color="#efe6d2" /><Box p={[0, 8.85, 0]} s={[1.6, 0.25, 1.6]} color="#d9a630" line={3} /></group>)}
    {[-3.9, 3.9].map((x) => <group key={x}><Box p={[x, 4.6, 0.32]} s={[0.3, 0.5, 0.18]} color="#d9a630" line={2} /><Cyl p={[x, 4.95, 0.42]} rt={0.24} rb={0.14} h={0.36} color="#ffe9a8" line={2} /><GlowS p={[x, 5.0, 0.6]} r={1.5} color="rgba(255,214,130,1)" o={lampO} /></group>)}
    {/* rope stanchions leading to the vault */}
    {[-3.6, 3.6].map((x) => <group key={x}>{[2.2, 5.0].map((z) => <group key={z} position={[x, 0, z]}><Cyl p={[0, 0.05, 0]} rt={0.28} h={0.1} color="#d9a630" line={2} /><Cyl p={[0, 0.6, 0]} rt={0.06} h={1.1} color="#d9a630" line={2} /><Ball p={[0, 1.2, 0]} r={0.1} color="#ffd23a" ink={0.03} /></group>)}
      <Wire a={[x, 1.12, 2.2]} b={[x, 1.12, 5.0]} sag={0.35} color="#a0202e" r={0.05} /></group>)}
    <Plant p={[-7.4, 0, 1.2]} s={1.2} pot="#d9a630" /><Plant p={[7.4, 0, 1.2]} s={1.2} pot="#d9a630" />
    {/* side walls: windows, teller counter, frames */}
    <Surface p={[-11, 4.5, 8]} rot={[0, PI / 2, 0]} s={[17, 9]} kind="tile" a={wall[0]} b={wall[1]} unit={1.5} />
    <Surface p={[11, 4.5, 8]} rot={[0, -PI / 2, 0]} s={[17, 9]} kind="tile" a={wall[0]} b={wall[1]} unit={1.5} />
    {[4.5, 10].map((z) => <SPlane key={z} k={"lwin" + tone} p={[-10.95, 4.6, z]} rot={[0, PI / 2, 0]} s={[3.4, 4.6]} px={[120, 160]} frame="#d9a630" draw={(c, W, Hh) => { sky(c, W, Hh); c.fillStyle = tone === "night" ? "#0e1440" : "#2a2a6a"; for (let i = 0; i < 5; i++) c.fillRect(i * 26 - 4, Hh * (0.55 + (i % 3) * 0.08), 24, Hh); c.strokeStyle = "#d9a630"; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, Hh); c.moveTo(0, Hh * 0.4); c.lineTo(W, Hh * 0.4); c.stroke(); }} />)}
    {tone === "dawn" ? <><Shaft p={[-7.5, 3.2, 4.6]} s={[2.6, 8]} rot={[0, PI / 2, 0.9]} color="255,170,140" o={0.3} /><Shaft p={[-7.5, 3.2, 10]} s={[2.6, 8]} rot={[0, PI / 2, 0.9]} color="255,170,140" o={0.3} /></> : null}
    <group position={[9.2, 0, 8]}><Box p={[0, 0.65, 0]} s={[1.4, 1.3, 7]} color="#6b3a22" /><Box p={[0, 1.36, 0]} s={[1.6, 0.12, 7.2]} color="#d9a630" line={3} />{[-2.4, 0, 2.4].map((z) => <group key={z}><SPlane k="glass" p={[0, 2.4, z]} rot={[0, -PI / 2, 0]} s={[2.2, 2.0]} px={[64, 64]} o={0.35} draw={(c, W, Hh) => { c.fillStyle = "rgba(190,230,255,.7)"; c.fillRect(0, 0, W, Hh); c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(W * 0.2, 0, W * 0.08, Hh); }} /><SPlane k="teller" p={[-0.05, 3.7, z]} rot={[0, -PI / 2, 0]} s={[1.6, 0.4]} px={[240, 60]} draw={label("TELLER", "#0f1a3d", "#ffd23a", 40)} /></group>)}</group>
    <Frame p={[-10.9, 5.4, 7.3]} rot={[0, PI / 2, 0]} s={[1.8, 1.3]} art={1} />
    <Bench p={[-8.8, 0, 7.2]} rotY={PI / 2} /><Bin p={[-8.6, 0, 3.0]} color="#d9a630" /><Cooler p={[-9.6, 0, 12.5]} />
    {/* entrance wall with real door opening (faces the vault) */}
    <group position={[0, 0, 16.8]} rotation={[0, PI, 0]}><WallDoor z={0} W={22} kind="plain" a={wall[0]} b={wall[1]} door={{ x: 0, w: 2.8, h: 4.4 }} /></group>
    <SPlane k={"street" + tone} p={[0, 3, 19]} rot={[0, PI, 0]} s={[8, 7]} px={[64, 128]} draw={sky} />
    <SPlane k="banksign" p={[0, 6.6, 16.75]} rot={[0, PI, 0]} s={[6.4, 1.1]} px={[640, 110]} draw={label("FIRST CITY BANK", "#d9a630", "#0f1a3d", 76)} />
    {[-4.6, 4.6].map((x) => <SPlane key={x} k={"bigwin" + tone} p={[x, 3.4, 16.75]} rot={[0, PI, 0]} s={[3.2, 4.2]} px={[96, 128]} frame="#d9a630" draw={(c, W, Hh) => { sky(c, W, Hh); c.strokeStyle = "#d9a630"; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, Hh); c.stroke(); }} />)}
    {/* chandelier + ceiling */}
    <group position={[0, 8.2, 7]}><Cyl p={[0, 0.5, 0]} rt={0.03} h={1} color="#d9a630" line={1} /><Ball p={[0, 0, 0]} r={0.5} color="#ffe9a8" />{Array.from({ length: 6 }, (_, i) => <Ball key={i} p={[Math.cos(i) * 0.9, -0.2, Math.sin(i) * 0.9]} r={0.18} color="#fff3c4" ink={0.03} />)}<GlowS p={[0, -0.1, 0]} r={2.6} color="rgba(255,220,150,1)" o={lampO} /></group>
    {noCeil ? null : <Surface p={[0, 9, 8]} rot={[PI / 2, 0, 0]} s={[22, 17]} kind="tile" a="#1d2a5a" b="#1a2652" unit={2} />}
    <CCTV p={[7.6, 7.6, 0.5]} yaw={-0.7} pitch={-0.45} on={1} t={t} />
    <DustS t={t} c={[0, 2.8, 4]} area={[4, 3.5, 3]} color="rgba(255,225,170,.8)" r={0.04} n={10} />
  </>);
};
// vault interior (z < 0). full = how much cash is left (1 = all, vanish handled per item by `gone`)
const CASH_SPOTS: { p: V3; kind: "stack" | "gold" | "bag" }[] = [
  ...[-3.4, -7.6].flatMap((z) => [0.29, 1.29, 2.29].flatMap((y) => [-4.7, 4.7].map((x) => ({ p: [x, y, z] as V3, kind: "stack" as const })))),
  { p: [-1.6, 0.25, -8.6], kind: "gold" }, { p: [1.6, 0.25, -8.6], kind: "gold" }, { p: [0, 0.25, -9.9], kind: "gold" },
  { p: [2.9, 0, -5.0], kind: "bag" }, { p: [3.4, 0, -4.2], kind: "bag" }, { p: [-3.0, 0, -5.6], kind: "bag" },
];
const VaultInside: React.FC<{ t: number; warm?: boolean; gone?: (i: number) => number; display?: string; armed?: boolean; noBack?: boolean }> = ({ t, warm = true, gone = () => 0, display = "$40,000,000", armed = true }) => (<>
  <Surface p={[0, 0.005, -5.65]} s={[12, 11]} rot={[-PI / 2, 0, 0]} kind="tile" a={warm ? "#8a8478" : "#5d7a86"} b={warm ? "#7d776c" : "#527080"} unit={1.2} />
  <SPlane k="hazard" p={[0, 0.02, -1.0]} rot={[-PI / 2, 0, 0]} s={[5, 0.6]} px={[400, 48]} draw={(c, W, Hh) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, Hh); c.fillStyle = INK; for (let x = -40; x < W; x += 40) { c.beginPath(); c.moveTo(x, Hh); c.lineTo(x + 20, 0); c.lineTo(x + 40, 0); c.lineTo(x + 20, Hh); c.fill(); } }} />
  <DepositWall p={[-5.98, 3.5, -5.6]} rot={[0, PI / 2, 0]} s={[10.8, 7]} seed="L" tone={warm ? "#c9a24a" : "#7fa8b8"} />
  <DepositWall p={[5.98, 3.5, -5.6]} rot={[0, -PI / 2, 0]} s={[10.8, 7]} seed="R" tone={warm ? "#c9a24a" : "#7fa8b8"} />
  <DepositWall p={[0, 3.5, -11.05]} s={[12, 7]} seed="B" tone={warm ? "#c9a24a" : "#7fa8b8"} />
  <Surface p={[0, 7, -5.6]} rot={[PI / 2, 0, 0]} s={[12, 11]} kind="tile" a="#2b3350" b="#262d48" unit={1.5} />
  {[-3.4, -7.6].flatMap((z) => [-4.7, 4.7].map((x) => <SteelShelf key={x + "" + z} p={[x, 0, z]} rotY={PI / 2} w={3.4} n={3} gap={1.0} />))}
  {[[-1.6, -8.6], [1.6, -8.6], [0, -9.9]].map(([x, z]) => <Box key={x + "" + z} p={[x, 0.12, z]} s={[2.8, 0.24, 1.0]} color="#8a5a32" line={2} />)}
  {CASH_SPOTS.map((s, i) => { const g = gone(i); if (g >= 1) return null; const sc = 1 - Easing.in(Easing.back(2))(g);
    return <group key={i} position={s.p} scale={[sc, sc, sc]}>{s.kind === "stack" ? <CashStack p={[0, 0, 0]} n={[4, 1, 2]} rotY={PI / 2} /> : s.kind === "gold" ? <GoldPyramid p={[0, 0, 0]} base={4} /> : <MoneyBag p={[0, 0, 0]} s={1.1} rotY={i} />}</group>; })}
  {CASH_SPOTS.map((s, i) => { const g = gone(i); return g > 0 && g < 1 ? <Poof key={"pf" + i} p={[s.p[0], s.p[1] + 0.4, s.p[2] + (s.p[0] > 0 ? 0 : 0)]} t={g * 0.8} t0={0} s={0.8} /> : null; })}
  {[-3, -6.2, -9.2].map((z) => <group key={z} position={[0, 6.55, z]}><Cyl p={[0, 0.3, 0]} rt={0.03} h={0.6} color="#2b3350" line={1} /><Cyl p={[0, 0, 0]} rt={0.18} rb={0.42} h={0.36} color="#2b3350" line={2} /><Ball p={[0, -0.18, 0]} r={0.16} color={warm ? "#ffe9a8" : "#cfefff"} ink={0} /><GlowS p={[0, -0.3, 0]} r={2.2} color={warm ? "rgba(255,210,130,1)" : "rgba(150,220,255,1)"} o={warm ? 0.55 : 0.35} /></group>)}
  <CCTV p={[5.5, 6.5, -10.7]} yaw={-0.55} pitch={-0.45} on={1} t={t} />
  <CCTV p={[3.6, 6.0, -0.5]} yaw={PI - 0.35} pitch={-0.5} on={1} t={t} />
  <AlarmBell p={[-3.4, 5.4, -10.98]} s={1.1} />
  <Beacon p={[-1.9, 6.6, -10.7]} on={0} />
  <SPlane k={"armed" + armed} p={[-3.4, 6.35, -10.97]} s={[1.3, 0.36]} px={[200, 56]} draw={label(armed ? "ALARM ARMED" : "ALARM OFF", "#0b1a12", "#3dff8a", 30)} />
  <Ball p={[-2.55, 5.4, -10.95]} r={0.08} color="#3dff8a" ink={0.02} /><GlowS p={[-2.55, 5.4, -10.85]} r={0.4} color="rgba(60,255,140,1)" o={0.7} />
  <CanvasPlane p={[1.9, 5.6, -10.97]} s={[3.6, 1.0]} px={[540, 150]} frame="#1b1f33" draw={(c, W, Hh) => { c.fillStyle = "#061018"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#7fa8b8"; c.font = "800 26px Inter, Arial"; c.textAlign = "left"; c.textBaseline = "top"; c.fillText("VAULT TOTAL", 18, 10); c.fillStyle = display.startsWith("$0") ? "#ff3b3b" : "#3dff8a"; c.font = "900 76px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(display, W / 2, Hh * 0.62); }} />
  <group position={[-2.3, 0, -2.5]}><Box p={[0, 0.75, 0]} s={[1.9, 0.12, 1.0]} color="#8a96b0" line={2} />{[[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]].map(([x, z], i) => <group key={i}><Box p={[x, 0.42, z]} s={[0.06, 0.66, 0.06]} color="#5d6880" line={1} /><Cyl p={[x, 0.1, z]} rt={0.1} h={0.08} rot={[PI / 2, 0, 0]} color="#1b1b2a" line={1} /></group>)}<Box p={[-0.95, 1.2, 0]} s={[0.06, 0.9, 1.0]} color="#5d6880" line={2} />{gone(99) < 1 ? <group scale={1 - Easing.in(Easing.back(2))(gone(99))}><CashStack p={[0.05, 0.82, 0]} n={[2, 2, 3]} /></group> : null}{gone(99) > 0 && gone(99) < 1 ? <Poof p={[0, 1.3, 0]} t={gone(99) * 0.8} t0={0} s={0.8} /> : null}</group>
  {void t}
</>);

/* ---------- 2D CCTV image of the vault (drawn into feed screens): guard sitting against the door ---------- */
let feedCv: HTMLCanvasElement | null = null;
const drawFeed = (c: CanvasRenderingContext2D, W: number, Hh: number, t: number, view: 0 | 1 | 2) => {
  const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#3a4a5a"); g.addColorStop(0.62, "#56687a"); g.addColorStop(0.63, "#6a7a86"); g.addColorStop(1, "#4a5a66"); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
  c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2; for (let x = 0; x < W; x += W / 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh * 0.62); c.stroke(); }
  const dx = view === 1 ? W * 0.12 : view === 2 ? -W * 0.12 : 0;
  // round door
  c.fillStyle = "#9aa8b8"; c.strokeStyle = "#1a2230"; c.lineWidth = 4; c.beginPath(); c.arc(W / 2 + dx, Hh * 0.38, Hh * 0.26, 0, 7); c.fill(); c.stroke();
  c.fillStyle = "#c8a040"; for (const [gx, gy, r] of [[-0.06, -0.05, 0.08], [0.06, -0.08, 0.05], [0.07, 0.04, 0.06]]) { c.beginPath(); c.arc(W / 2 + dx + gx * Hh, Hh * 0.38 + gy * Hh, r * Hh, 0, 7); c.fill(); }
  // cash shelves (left) + gold (right)
  for (let k = 0; k < 3; k++) { c.fillStyle = "#3d8a52"; for (let i = 0; i < 4; i++) c.fillRect(W * 0.02 + dx * 1.5 + i * W * 0.045, Hh * (0.3 + k * 0.13), W * 0.04, Hh * 0.05); c.fillStyle = "#8a96a6"; c.fillRect(W * 0.01 + dx * 1.5, Hh * (0.35 + k * 0.13), W * 0.2, Hh * 0.015); }
  c.fillStyle = "#e8c040"; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) c.fillRect(W * (0.76 + i * 0.05 + r * 0.025) + dx * 1.5, Hh * (0.6 - r * 0.045), W * 0.045, Hh * 0.04);
  // guard sitting against the door
  if (!feedCv) { feedCv = document.createElement("canvas"); feedCv.width = 160; feedCv.height = 240; }
  drawPuppet(feedCv.getContext("2d")!, 160, 240, guard, { t: t * 30, mood: "deadpan", sit: 1, armR: [0.26, 0.4], lookX: 0.6, blink: true, seed: 3 });
  const ph = Hh * 0.5; c.drawImage(feedCv, W / 2 + dx - ph / 3, Hh * 0.82 - ph, ph * 2 / 3, ph);
};

/* =================== S1 0 – 5.40  "Why did this bank guard beg his boss to lock him inside a 10-ton vault... overnight?" =================== */
const K1: Key[] = [
  { t: 0, pos: [1.9, 2.0, 7.4], look: [1.45, 1.85, 3.1], fov: 42 },
  { t: 1.6, pos: [1.75, 1.95, 7.7], look: [1.35, 1.9, 3.0], fov: 44 },
  { t: 3.0, pos: [0.4, 1.3, 12.2], look: [0.0, 3.2, 0.0], fov: 54 },
  { t: 4.4, pos: [0.2, 1.25, 12.8], look: [0.0, 3.9, 0.0], fov: 54 },
  { t: 5.6, pos: [0.15, 1.4, 12.4], look: [0.0, 4.6, 0.0], fov: 52 },
];
const S1 = ({ t, f }: Ctx) => {
  const G: V3 = [1.5, 0, 3.1], M: V3 = [-1.7, 0, 2.7];
  const beg = Math.max(0, Math.sin(t * 9)) * (t > 1.2 && t < 2.6 ? 1 : 0.35);
  return (<>
    <Cam t={t} keys={K1} fovKick={[3.03]} />
    <Lights warm="#ffd9a8" />
    <Lobby t={t} tone="night" d={{ gears: t * 0.2 }} clock={[9, 0]} />
    <Person p={G} h={H} look={guard} f={f} pose={{ mood: t < 3 ? "worry" : "gulp", talking: t < 4.9, sit: 1, kneel: true, arms: "chest", armK: 1, hunch: 0.6 + beg * 0.3, squash: -beg * 0.03, flip: true, lookX: -1, sweat: 0.7, seed: 3 }} />
    <Person p={M} h={H} look={manager} f={f} pose={{ mood: t < 3.8 ? "deadpan" : "worry", armR: [0.07, 0.5], armL: [-0.08, 0.53], lookX: 1, seed: 5 }} />
    <Briefcase p={[-2.6, 0, 2.6]} rot={[0, 0.4, 0]} />
  </>);
};

/* =================== S2 5.40 – 8.00  "The manager thought he was losing his mind." =================== */
const K2: Key[] = [
  { t: 5.2, pos: [1.9, 2.75, 1.6], look: [-0.8, 2.45, 5.6], fov: 46 },
  { t: 8.2, pos: [1.2, 2.7, 1.9], look: [-0.85, 2.55, 5.6], fov: 44 },
];
const S2 = ({ t, f }: Ctx) => {
  const M: V3 = [-0.9, 0, 5.6], G: V3 = [1.25, 0, 3.6];
  const tw = seg(t, 6.45, 6.65), cyc = (t - 6.45) * 11;
  const armR: [number, number] = [0.28 + Math.cos(cyc) * 0.035, 0.8 + Math.sin(cyc) * 0.035];
  const spin = seg(t, 6.5, 6.8);
  return (<>
    <Cam t={t} keys={K2} />
    <Lights warm="#ffcf9a" />
    <Lobby t={t} tone="night" d={{}} clock={[9, 1]} />
    <Person p={M} h={H} look={manager} f={f} pose={{ mood: t < 6.4 ? "smirk" : "deadpan", armR, armRK: tw, armL: [-0.08, 0.5], lookX: 0.8, tilt: t > 6.5 ? Math.sin(t * 3) * 0.03 : 0, seed: 5 }} />
    {spin > 0 ? <FaceGroup p={M}><SPlane k="spiral" p={[0.14 * H, 1.06 * H, 0.1]} rot={[0, 0, -t * 9]} s={[0.75 * spin, 0.75 * spin]} px={[128, 128]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); for (let a = 0; a < 18; a += 0.1) { const r = a * 3.3; c.lineTo(W / 2 + Math.cos(a) * r, Hh / 2 + Math.sin(a) * r); } c.stroke(); }} /></FaceGroup> : null}
    {spin > 0 ? [0, 1, 2].map((i) => { const a = t * 6 + i * 2.1; return <SPlane key={i} k="tinystar" p={[M[0] + 0.25 + Math.cos(a) * 0.9, 3.75 + Math.sin(a * 2) * 0.08, M[2] + Math.sin(a) * 0.5]} s={[0.28 * spin, 0.28 * spin]} px={[64, 64]} face draw={(c, W, Hh) => { c.fillStyle = "#ffd23a"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (let k = 0; k < 10; k++) { const an = -PI / 2 + k * PI / 5, r = k % 2 ? W * 0.2 : W * 0.46; c.lineTo(W / 2 + Math.cos(an) * r, Hh / 2 + Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke(); }} />; }) : null}
    <Person p={G} h={H} look={guard} f={f} pose={{ mood: "worry", sit: 1, kneel: true, arms: "chest", hunch: 0.6, lookX: -1, flip: true, sweat: 0.5, seed: 3 }} />
  </>);
};

/* =================== S3 8.00 – 14.05  "...bet him five hundred dollars ... until morning... without touching a single bill." =================== */
const K3: Key[] = [
  { t: 7.8, pos: [0.4, 6.4, 13.4], look: [0.2, 1.9, 8.3], fov: 48 },
  { t: 10.3, pos: [0.6, 6.0, 13.2], look: [0.2, 2.0, 8.3], fov: 48 },
  { t: 11.9, pos: [1.0, 2.75, 14.0], look: [0.0, 2.15, 8.2], fov: 50 },
  { t: 14.3, pos: [0.7, 2.6, 13.4], look: [0.1, 2.1, 8.2], fov: 48 },
];
const DEAL = [8.95, 9.25, 9.55, 9.8, 10.05]; // five bills land on "five hundred dollars"
const S3 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K3).pos;
  const G: V3 = [0.75, 0, 7.6], M: V3 = [-2.5, 0, 8.6];
  const deskY = 1.12;
  const dealing = t > 8.7 && t < 10.3;
  const gR: [number, number] = dealing ? [0.3, 0.42 + 0.03 * Math.sin(t * 20)] : [0.18, 0.42];
  const handW = toWorld(G, hand(H, gR, 0, false, 0.12), cam);
  const up = seg(t, 12.0, 12.3, Easing.out(Easing.back(2)));
  const slide = seg(t, 12.9, 13.5, Easing.inOut(Easing.cubic));
  const lean = seg(t, 13.15, 13.45);
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#ffe2b0" />
    <Lobby t={t} tone="night" d={{}} clock={[9, 4]} />
    {/* manager's desk */}
    <group position={[0, 0, 8.6]}>
      <Box p={[0, 1.02, 0]} s={[3.6, 0.16, 1.7]} color="#7a4428" /><Box p={[0, 0.5, -0.1]} s={[3.4, 0.94, 1.3]} color="#5e3220" />
      <Surface p={[0, 1.105, 0]} s={[3.3, 1.45]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#2f7a46" b="#2a6e40" unit={0.6} />
      <DeskLamp p={[1.35, 1.1, -0.5]} color="#2f8c5a" on={1} />
      <SPlane k="nameplate" p={[1.0, 1.25, 0.5]} rot={[-0.3, 0, 0]} s={[0.9, 0.24]} px={[220, 60]} draw={label("MANAGER", "#d9a630", INK, 36)} />
      <Monitor p={[-1.4, 1.1, -0.55]} rot={[0, 0.35, 0]} s={0.8} screen="#1c3a5a" />
      <Mug p={[-0.9, 1.22, 0.35]} s={1.0} color="#e5233a" />
      <Cyl p={[0.45, 1.25, -0.45]} rt={0.12} h={0.3} color="#2b3350" line={2} />{[0, 1].map((i) => <Box key={i} p={[0.42 + i * 0.06, 1.48, -0.45]} s={[0.03, 0.3, 0.03]} rot={[0, 0, (i - 0.5) * 0.3]} color={i ? "#2f6bff" : "#e5233a"} line={1} />)}
      {[0, 1, 2].map((i) => <Box key={i} p={[-0.3 + i * 0.03, 1.14 + i * 0.02, -0.35]} s={[0.6, 0.015, 0.8]} rot={[0, 0.1 * i, 0]} color="#f4f4f4" line={1} />)}
      <Box p={[1.55, 1.18, 0.15]} s={[0.25, 0.12, 0.25]} color="#a0202e" line={2} />
    </group>
    {/* dealt bills: fly from the guard's hand to the desk in a fan */}
    {DEAL.map((td, i) => { const land: V3 = [-0.55 + i * 0.28, deskY + 0.01 + i * 0.003, 8.95 + (i % 2) * 0.06]; const k = seg(t, td - 0.22, td, Easing.in(Easing.quad));
      if (t < td - 0.22) return null; const pp = k < 1 ? arc(handW, land, k, 0.45) : land;
      const sl = i === 2 ? slide : 0; const fp: V3 = [pp[0] + sl * 0.95, pp[1], pp[2] - sl * 0.55];
      return <Bill key={i} p={fp} rot={[0, -0.25 + i * 0.12 + (1 - k) * 2, (1 - k) * 0.6]} s={1.1} />; })}
    {t > 8.6 && t < 10.3 ? <FaceGroup p={G}><Bill p={[gR[0] * H, gR[1] * H - 0.05, 0.2]} rot={[PI / 2.4, 0, 0.3]} s={0.9} /><HandGrip h={H} tgt={gR} dz={0.26} /></FaceGroup> : null}
    <Person p={G} h={H} look={guard} f={f} pose={{ mood: t < 10.4 ? "grin" : up > 0.5 ? "smirk" : "smile", talking: t > 8.0 && t < 12.0, armR: gR, armRK: 1, arms: up > 0 ? "up" : "down", armK: up, tilt: -lean * 0.12, lookX: lean > 0 ? -0.6 : -0.8, seed: 3 }} />
    <Person p={M} h={H} look={manager} f={f} pose={{ mood: t < 12.8 ? "deadpan" : "smirk", armR: slide > 0 && slide < 1 ? [0.3, 0.33] : [0.12, 0.42], armRK: seg(t, 12.75, 12.95) * (1 - seg(t, 13.5, 13.7)), armL: [-0.08, 0.5], lookX: 1, flip: false, seed: 5 }} />
    <Chair p={[0.75, 0, 7.1]} rotY={0} color="#5e3220" />
    <Plant p={[-4.2, 0, 9.6]} s={0.9} pot="#d9a630" /><Cabinet p={[4.0, 0, 7.4]} color="#6b3a22" />
  </>);
};

/* =================== S4 14.05 – 20.75  "Thinking it was easy money, the manager searched his pockets, turned on the live cameras, and slammed the steel door shut." =================== */
const SLAM = 20.2, CAMON = 18.0;
const K4: Key[] = [
  { t: 13.8, pos: [-0.8, 2.45, -8.6], look: [-0.15, 2.0, -1.6], fov: 50 },
  { t: 16.6, pos: [-0.5, 2.3, -7.4], look: [-0.15, 1.95, -1.6], fov: 50 },
  { t: 17.2, pos: [-0.4, 2.3, -7.2], look: [0.0, 2.2, -1.5], fov: 50 },
  { t: 17.75, pos: [0.4, 2.8, -4.8], look: [3.5, 5.5, -0.6], fov: 38 },
  { t: 18.55, pos: [0.5, 2.85, -4.7], look: [3.5, 5.4, -0.6], fov: 36 },
  { t: 19.15, pos: [0.0, 2.4, -7.8], look: [0.0, 2.55, 0.0], fov: 54 },
  { t: 21.0, pos: [0.0, 2.35, -8.1], look: [0.0, 2.6, 0.0], fov: 54 },
];
const S4 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K4).pos;
  const G: V3 = [0.45, 0, -1.9];
  const mw = walkPath(t, [-0.85, 0, -1.6], [0.35, 0, 4.6], 17.35, 18.9);
  const M = mw.p;
  const pat = t > 15.9 && t < 16.9, patK = seg(t, 15.85, 16.05) * (1 - seg(t, 16.8, 17.0));
  const patY = 0.36 + Math.abs(Math.sin((t - 15.9) * 10)) * 0.08;
  const gArms = seg(t, 15.6, 15.85) * (1 - seg(t, 17.0, 17.25));
  const pockets = seg(t, 16.55, 16.75, Easing.out(Easing.back(2)));
  const moth = t - 16.7;
  const doorK = t < 19.0 ? 1 : 1 - seg(t, 19.0, SLAM, Easing.in(Easing.quad));
  const bolts = t < SLAM + 0.1 ? 1 : 1 - seg(t, SLAM + 0.1, SLAM + 0.35);
  const fl = flinch(t, SLAM + 0.02, 0.28, 0.22);
  const remote = t > 17.0 && t < 18.4;
  const mHand: [number, number] = remote ? [0.27, 0.55] : t > 18.75 && t < 19.5 ? [0.3, 0.5] : [0.12, 0.42];
  const lampFlick = t > SLAM && t < SLAM + 0.25 ? 0.4 : 1;
  return (<>
    <Cam t={t} keys={K4} impacts={[[SLAM, 0.06]]} />
    <Lights warm="#d8ecff" />
    <Lobby t={t} tone="night" d={{ open: doorK, bolts, wheel: -seg(t, SLAM + 0.15, SLAM + 0.55) * 2.2, gears: t * 0.3 }} clock={[9, 20]} />
    <VaultInside t={t} warm={false} />
    <GlowS p={[0, 2.6, 0.3]} r={3.8} color="rgba(255,220,160,1)" o={0.45 * doorK * lampFlick} />
    {/* guard: arms out for the pat-down, pockets turned inside out */}
    <Person p={G} h={H} look={guard} f={f} sy={0} pose={{ mood: t < 16.6 ? "smile" : t < SLAM ? "smirk" : "shock", armR: [0.32, 0.6], armL: [-0.32, 0.6], armRK: gArms, armLK: gArms, squash: fl.sq, air: fl.air > 0 ? 0.5 : 0, lookX: t > 18.9 ? 0.2 : -0.7, seed: 3 }} />
    {pockets > 0 ? <FaceGroup p={[G[0], fl.air, G[2]]}>{[-1, 1].map((s) => <SPlane key={s} k="pocket" p={[s * 0.13 * H, 0.33 * H - pockets * 0.08, 0.08]} s={[0.26, 0.3 * pockets + 0.01]} px={[48, 56]} draw={(c, W, Hh) => { c.fillStyle = "#f4f4f4"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(3, 3, W - 6, Hh - 6, [2, 2, 14, 14]); c.fill(); c.stroke(); }} />)}</FaceGroup> : null}
    {moth > 0 && moth < 1.6 ? <SPlane k="moth" p={[G[0] + 0.5 + moth * 0.6 + Math.sin(moth * 9) * 0.15, 1.3 + moth * 1.6, G[2] - 0.1]} rot={[0, 0, Math.sin(moth * 30) * 0.4]} s={[0.32, 0.22]} px={[64, 44]} face draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#c9b9a0"; c.strokeStyle = INK; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(W / 2 + s * 14, Hh / 2, 14, 10, s * 0.4, 0, 7); c.fill(); c.stroke(); } c.fillStyle = INK; c.fillRect(W / 2 - 3, Hh / 2 - 8, 6, 16); }} /> : null}
    {/* manager: rubs hands, pats pockets, clicks the remote, walks out, pushes the door */}
    <Person p={M} h={H} look={manager} f={f} pose={{ mood: t < 15.2 ? "smirk" : t < 17 ? "focus" : "grin", talking: t > 14.1 && t < 15.1, walk: mw.walk, speed: mw.moving ? 0.9 : 0, armR: pat ? [0.27, patY] : mHand, armRK: pat ? patK : remote ? seg(t, 17.0, 17.15) : 1, armL: t < 15.6 ? [0.02, 0.5 + 0.03 * Math.sin(t * 16)] : [-0.08, 0.45], armLK: t < 15.6 ? 1 : 0.5, lookX: 0.8, seed: 5 }} />
    {remote ? <FaceGroup p={M}><Box p={hand(H, mHand, 0, false, 0.18)} s={[0.12, 0.3, 0.06]} color="#1b1b2a" line={2} /><Ball p={[mHand[0] * H, mHand[1] * H + 0.1, 0.23]} r={0.03} color={t > CAMON - 0.1 ? "#ff3b3b" : "#5a1a1a"} ink={0} /></FaceGroup> : null}
    {t > CAMON ? <GlowS p={[3.55, 5.55, -1.25]} r={0.9 * seg(t, CAMON, CAMON + 0.15)} color="rgba(255,60,60,1)" o={0.5} /> : null}
    <CCTV p={[3.6, 6.0, -0.5]} yaw={PI - 0.35 + 0.35 * seg(t, CAMON + 0.1, CAMON + 0.6)} pitch={-0.5} on={t > CAMON ? 1 : 0} t={t} />
    {t > SLAM ? <DustS t={t - SLAM} c={[0, 0.6, -0.9]} area={[2.4, 1.4, 0.4]} color="rgba(230,235,255,.9)" r={0.08} n={12} fall={-0.3} /> : null}
  </>);
};

/* =================== S5a 20.75 – 26.90  "All night, the manager watched the security feed. The guard didn't go near the cash. He didn't touch the gold." =================== */
const K5: Key[] = [
  { t: 20.5, pos: [-4.0, 3.0, 4.6], look: [0.4, 2.2, -1.2], fov: 54 },
  { t: 22.6, pos: [-3.2, 2.9, 4.0], look: [0.6, 2.3, -1.4], fov: 52 },
  { t: 24.0, pos: [1.25, 2.75, 0.7], look: [1.25, 2.75, -2.38], fov: 46 },
  { t: 25.2, pos: [1.2, 2.72, 0.35], look: [1.25, 2.72, -2.38], fov: 44 },
  { t: 25.8, pos: [2.9, 1.95, 0.55], look: [2.9, 1.55, -2.38], fov: 40 },
  { t: 27.1, pos: [2.85, 1.85, 0.3], look: [2.9, 1.55, -2.38], fov: 38 },
];
const nightStamp = (t: number) => { const mins = 22 * 60 + Math.floor((t - 20.75) / 6.15 * 7.5 * 60); const hh = Math.floor(mins / 60) % 24, mm = mins % 60; return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
const S5a = ({ t, f }: Ctx) => {
  const M: V3 = [-1.9, 0, 0.5];
  const k = clamp((t - 20.75) / 6.15), hrs = 22 + k * 7.5;
  const lean = seg(t, 23.3, 23.9), sleepy = seg(t, 21.8, 22.4) * (1 - seg(t, 23.2, 23.4));
  const sip = t > 21.0 && t < 21.7 ? seg(t, 21.0, 21.25) * (1 - seg(t, 21.45, 21.7)) : 0;
  const mugT: [number, number] = [lerp(0.27, 0.27, sip), lerp(0.36, 0.5, sip)];
  return (<>
    <Cam t={t} keys={K5} />
    <Lights warm="#9fb8ff" />
    <Surface p={[0, 0, 1]} s={[14, 10]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#1d2a5a" b="#1a2550" unit={1.2} />
    <Surface p={[0, 4.5, -2.6]} s={[14, 9]} kind="brick" a="#22305e" b="#1e2b56" unit={1.3} />
    <Surface p={[-5, 4.5, 1]} rot={[0, PI / 2, 0]} s={[10, 9]} kind="brick" a="#22305e" b="#1e2b56" unit={1.3} />
    {/* wall of monitors */}
    <Box p={[1.4, 2.6, -2.5]} s={[5.6, 3.6, 0.15]} color="#1b1f33" line={3} />
    <FeedScreen p={[1.25, 2.75, -2.38]} s={[2.0, 1.4]} t={t} cam="CAM 1  VAULT" stamp={nightStamp(t)} draw={(c, W, Hh) => drawFeed(c, W, Hh, t, 0)} />
    <FeedScreen p={[2.9, 1.55, -2.38]} s={[1.2, 0.85]} t={t} cam="CAM 2" stamp={nightStamp(t)} px={200} draw={(c, W, Hh) => drawFeed(c, W, Hh, t, 2)} />
    {[[-0.35, 3.65], [-0.35, 2.75], [-0.35, 1.85], [2.9, 3.65], [2.9, 2.75], [1.25, 1.55]].map(([x, y], i) => <SPlane key={i} k={"stat" + i} p={[x, y, -2.38]} s={[1.2, 0.8]} frame="#1b1f33" px={[120, 80]} draw={(c, W, Hh) => { grad(["#2a3a4a", "#1a2a3a", "#3a2a2a", "#2a2a3a", "#1a3a2a", "#2a3a4a"][i], "#0a1018")(c, W, Hh); c.fillStyle = "rgba(160,255,190,.25)"; for (let y2 = 0; y2 < Hh; y2 += 4) c.fillRect(0, y2, W, 1); c.fillStyle = "#cfe"; c.font = "800 11px Inter, Arial"; c.fillText(["LOBBY", "DOOR", "ATM", "STAIRS", "GARAGE", "HALL"][i], 6, 14); c.fillStyle = "rgba(200,220,255,.5)"; c.fillRect(W * 0.3, Hh * 0.4, W * 0.4, Hh * 0.4); }} />)}
    <GlowS p={[1.3, 2.6, -1.6]} r={3.6} color="rgba(120,255,180,1)" o={0.3} />
    {/* desk + clutter */}
    <Box p={[1.0, 1.0, -1.6]} s={[5.6, 0.16, 1.4]} color="#3a4560" /><Box p={[1.0, 0.5, -1.9]} s={[5.4, 0.9, 0.9]} color="#2b3350" />
    <Box p={[0.6, 1.12, -1.4]} s={[1.3, 0.06, 0.45]} color="#1b1f33" line={2} />
    <Mug p={[2.0, 1.2, -1.3]} color="#ffc23a" /><Box p={[-0.1, 1.14, -1.3]} s={[0.9, 0.1, 0.6]} color="#ff9ad0" line={2} />
    {[0, 1, 2].map((i) => <Ball key={i} p={[-0.35 + i * 0.25, 1.24, -1.4]} r={0.11} s={[1, 0.45, 1]} color="#d99a4a" ink={0.025} />)}
    <Box p={[-1.1, 1.2, -1.5]} s={[0.3, 0.24, 0.5]} color="#1b1b2a" line={2} />
    <DeskLamp p={[3.4, 1.08, -1.6]} color="#3a4560" on={0.8} />
    <Cabinet p={[-3.6, 0, -1.8]} color="#3a4560" /><Cooler p={[4.4, 0, -1.6]} /><Lamp p={[-4.2, 0, 1.6]} h={2.4} color="#9fb8ff" />
    <SPlane k="secposter" p={[-4.95, 4.4, 0.4]} rot={[0, PI / 2, 0]} s={[1.6, 1.0]} px={[200, 125]} draw={label("SECURITY\nOFFICE", "#ffd23a", INK, 34)} />
    {/* window with the moon racing across + clock spinning */}
    <SPlane k="secwin" p={[-4.95, 4.6, 3.0]} rot={[0, PI / 2, 0]} s={[2.2, 2.0]} px={[110, 100]} frame="#3a4560" draw={grad("#05081e", "#151a4a")} />
    <Ball p={[-4.9, 4.0 + Math.sin(k * PI) * 1.0, 3.95 - k * 1.9]} r={0.22} color="#fff6c0" ink={0} />
    <GlowS p={[-4.85, 4.0 + Math.sin(k * PI) * 1.0, 3.95 - k * 1.9]} r={0.7} color="rgba(255,250,200,1)" o={0.5} />
    <ClockFace p={[-1.6, 4.8, -2.4]} r={0.55} h={Math.floor(hrs) % 12} m={(hrs % 1) * 60} />
    {/* the manager in his chair: sips coffee, nods off, then leans in */}
    <Chair p={[M[0], 0, M[2] + 0.1]} rotY={-0.6} color="#2b3350" />
    <Person p={[M[0] + lean * 0.35, 0, M[2] - lean * 0.3]} h={H} look={manager} f={f} pose={{ mood: lean > 0.3 ? "focus" : sleepy > 0.5 ? "deadpan" : "smile", sit: 1, seat: 0.27, armR: mugT, armRK: t < 23.0 ? 1 : 0.2, armL: [-0.15, 0.38], hunch: sleepy * 0.6 + lean * 0.5, tilt: sleepy * 0.08 - lean * 0.06, lookX: 1, flip: false, seed: 5 }} />
    {t < 23.0 ? <FaceGroup p={[M[0], 0, M[2]]}><Mug p={hand(H, mugT, 0, false, 0.16)} color="#e5233a" /><HandGrip h={H} tgt={mugT} dz={0.28} /></FaceGroup> : null}
    {sleepy > 0.3 ? <SPlane k="zzz" p={[M[0] + 0.7, 3.4 + (t - 21.8) * 0.4, M[2]]} s={[0.6, 0.5]} px={[96, 80]} face o={sleepy} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 6; c.font = "900 44px Inter, Arial"; c.strokeText("z", 10, 60); c.fillText("z", 10, 60); c.font = "900 30px Inter, Arial"; c.strokeText("z", 50, 30); c.fillText("z", 50, 30); }} /> : null}
  </>);
};

/* =================== S5b 26.90 – 30.35  "He just sat against the vault door... staring at his wristwatch." =================== */
const GS: V3 = [0.15, 0, -1.4]; // guard sitting against the inside of the door
const GW: [number, number] = [0.26, 0.4]; // wrist raised beside the face
const K5b: Key[] = [
  { t: 26.6, pos: [1.0, 1.8, -10.3], look: [0.1, 1.9, -1.4], fov: 50 },
  { t: 28.4, pos: [0.9, 1.85, -8.0], look: [0.25, 1.75, -1.4], fov: 46 },
  { t: 30.6, pos: [0.85, 1.95, -6.6], look: [0.45, 1.65, -1.4], fov: 42 },
];
const GuardSitting: React.FC<{ t: number; f: number; cam: V3; watchGlow?: number }> = ({ t, f, cam, watchGlow = 1 }) => (<>
  <Person p={GS} h={H} look={guard} f={f} pose={{ mood: "deadpan", sit: 1, armR: GW, armRK: 1, armL: [-0.17, 0.2], lookX: 0.7, seed: 3, blink: true }} />
  <FaceGroup p={GS}>
    <Box p={[GW[0] * H, GW[1] * H - 0.12, 0.12]} s={[0.17, 0.14, 0.05]} color="#c3ccdb" line={2} />
    <Box p={[GW[0] * H, GW[1] * H - 0.12, 0.15]} s={[0.12, 0.09, 0.01]} color="#1b1f33" line={1} />
    <Ball p={[GW[0] * H + 0.035, GW[1] * H - 0.1, 0.165]} r={0.012} color={Math.sin(t * 5) > -0.2 ? "#ff3b3b" : "#3a1010"} ink={0} />
    {watchGlow > 0 && Math.sin(t * 5) > -0.2 ? <GlowS p={[GW[0] * H + 0.035, GW[1] * H - 0.1, 0.2]} r={0.12} color="rgba(255,60,60,1)" o={0.8 * watchGlow} /> : null}
  </FaceGroup>
  {void cam}
</>);
const S5b = ({ t, f }: Ctx) => {
  const cam = camAt(t, K5b).pos;
  return (<>
    <Cam t={t} keys={K5b} />
    <Lights warm="#ffd08a" />
    <VaultInside t={t} warm />
    <VaultWall d={{ gears: Math.floor(t * 2) * 0.18 + seg((t * 2) % 1, 0, 0.15) * 0.18 }} lobbyWall={["#233a7a", "#20356f"]} />
    <GuardSitting t={t} f={f} cam={cam} />
    <GlowS p={[0, 2.4, -1.0]} r={3.2} color="rgba(255,200,110,1)" o={0.25} />
    <DustS t={t} c={[0, 2.5, -4]} area={[3.5, 3, 3]} color="rgba(255,220,150,.8)" r={0.05} n={14} />
  </>);
};

/* =================== S6 30.35 – 35.33  "At six AM, the manager opened the vault, handed over the five hundred dollars, and laughed." =================== */
const OPEN0 = 31.95, OPEN1 = 33.0;
const K6: Key[] = [
  { t: 30.1, pos: [0.25, 7.2, 4.4], look: [0.0, 7.4, 0.3], fov: 34 },
  { t: 30.95, pos: [0.3, 7.0, 4.8], look: [0.0, 7.3, 0.3], fov: 34 },
  { t: 31.7, pos: [1.6, 3.0, 9.4], look: [0.6, 2.7, 0.5], fov: 52 },
  { t: 33.4, pos: [0.9, 2.65, 11.6], look: [0.2, 2.35, 3.2], fov: 50 },
  { t: 35.6, pos: [0.7, 2.55, 10.6], look: [0.2, 2.4, 3.8], fov: 48 },
];
const S6 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K6).pos;
  const wheel = seg(t, 31.0, 31.85, Easing.inOut(Easing.cubic)) * 4.2;
  const bolts = seg(t, 31.6, 31.95);
  const open = seg(t, OPEN0, OPEN1, Easing.inOut(Easing.quad));
  const mw1 = walkPath(t, [1.75, 0, 1.75], [1.45, 0, 5.4], 31.95, 32.75);
  const mw2 = walkPath(t, [1.45, 0, 5.4], [0.85, 0, 4.7], 33.05, 33.5);
  const M = t < 33.05 ? mw1.p : mw2.p;
  const gw = walkPath(t, [0.1, 0, -1.4], [-0.75, 0, 3.7], 32.55, 33.55);
  const G = gw.p;
  const onWheel = t < 31.95;
  const wheelHand = toLocal(M, [WHEEL[0] + Math.cos(wheel + 0.3) * 1.15 * 0.5 * 2.3 / 1.15, WHEEL[1] + Math.sin(wheel + 0.3) * 0.5 * 2.3, 0.85], cam, H);
  const give = seg(t, 33.35, 33.6), xfer = 33.8;
  const mHand: [number, number] = onWheel ? [clamp(wheelHand[0], -0.34, -0.25), clamp(wheelHand[1], 0.45, 0.8)] : t < xfer ? [-0.3 * give + 0.12 * (1 - give), lerp(0.42, 0.52, give)] : [0.12, 0.42];
  const gHand: [number, number] = t < 33.5 ? [0.12, 0.42] : [lerp(0.12, 0.3, seg(t, 33.5, 33.75)), lerp(0.42, 0.52, seg(t, 33.5, 33.75))];
  const laugh = t > 34.45;
  const fan = (n: number) => Array.from({ length: n }, (_, i) => <Bill key={i} p={[0, 0, 0.01 * i]} rot={[PI / 2, 0, -0.5 + i * 0.25]} s={0.75} />);
  return (<>
    <Cam t={t} keys={K6} />
    <Lights warm="#ffc0a0" />
    <Lobby t={t} tone="dawn" d={{ open, bolts, wheel, gears: t * 0.2 }} clock={[6, 0]} />
    <VaultInside t={t} warm />
    <GlowS p={[0, 2.5, -0.6]} r={3.6 * open} color="rgba(255,200,110,1)" o={0.55 * open} />
    <Person p={M} h={H} look={manager} f={f} pose={{ mood: laugh ? "laugh" : t < 33 ? "focus" : "smile", talking: laugh, walk: t < 33.05 ? mw1.walk : mw2.walk, speed: mw1.moving || mw2.moving ? 0.8 : 0, armR: mHand, armRK: onWheel ? seg(t, 30.95, 31.1) : 1, armL: laugh ? [-0.1, 0.38] : [-0.08, 0.45], lookX: -0.8, flip: true, tilt: laugh ? -0.06 + Math.sin(t * 14) * 0.02 : 0, squash: laugh ? Math.abs(Math.sin(t * 14)) * 0.02 : 0, seed: 5 }} />
    {t > 32.8 && t < xfer ? <FaceGroup p={M}><group position={hand(H, mHand, 0, true, 0.2)}>{fan(5)}</group></FaceGroup> : null}
    <Person p={G} h={H} look={guard} f={f} pose={{ mood: t < 34.2 ? "smile" : "grin", walk: gw.walk, speed: gw.moving ? 0.8 : 0, armR: gHand, armRK: 1, lookX: 0.8, seed: 3 }} />
    {t >= xfer ? <FaceGroup p={G}><group position={hand(H, gHand, 0, false, 0.2)}>{fan(5)}</group><HandGrip h={H} tgt={gHand} dz={0.3} /></FaceGroup> : null}
  </>);
};

/* =================== S7 35.33 – 38.25  "The guard smiled... thanked him... and quit on the spot." =================== */
const QUIT = 37.15;
const K7: Key[] = [
  { t: 35.1, pos: [0.65, 2.6, 1.6], look: [0.45, 2.55, 5.0], fov: 46 },
  { t: 36.6, pos: [0.6, 2.55, 1.8], look: [0.45, 2.5, 5.0], fov: 46 },
  { t: 37.35, pos: [0.9, 0.55, 1.4], look: [0.4, 1.25, 6.4], fov: 54 },
  { t: 38.5, pos: [0.85, 0.5, 1.3], look: [0.3, 1.5, 7.0], fov: 54 },
];
const S7 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K7).pos;
  const gw = walkPath(t, [0.45, 0, 5.0], [0.2, 0, 9.5], 37.7, 39.0, Easing.in(Easing.quad));
  const G = gw.p, M: V3 = [-1.7, 0, 5.9];
  const nod = t > 36.2 && t < 36.8 ? Math.sin((t - 36.2) / 0.6 * PI) : 0;
  const lift = seg(t, 36.75, 37.0), capOff = t > 37.0;
  const capT: [number, number] = [0.27, lerp(0.95, 0.74, seg(t, 37.0, QUIT))];
  const capStart = toWorld([0.45, 0, 5.0], hand(H, [0.27, 0.74], 0, false, 0.15), camAt(QUIT, K7).pos);
  const dropT = t - QUIT, g = 16, tl = Math.sqrt((2 * (capStart[1] - 0.12)) / g);
  const vx = (0.45 - capStart[0]) / tl; // tossed so it lands right at his feet ("on the spot")
  const capP: V3 = dropT < tl ? [capStart[0] + vx * dropT, capStart[1] - 0.5 * g * dropT * dropT, capStart[2] - dropT * 0.9] : [0.45, 0.12 + Math.abs(Math.sin((dropT - tl) * 12)) * 0.12 * Math.exp(-(dropT - tl) * 7), capStart[2] - tl * 0.9];
  const capRot = clamp(dropT / tl) * PI * 2; // one full flip, lands flat
  const Cap: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot }) => <group position={p} rotation={rot}><Ball p={[0, 0, 0]} r={0.33} s={[1, 0.6, 1]} color="#1d2f66" ink={0.03} /><Box p={[0, 0.02, 0.32]} s={[0.55, 0.04, 0.3]} color="#1b1b2a" line={2} /><Box p={[0, 0.1, 0.0]} s={[0.66, 0.08, 0.66]} color="#ffc23a" line={1} /></group>;
  return (<>
    <Cam t={t} keys={K7} />
    <Lights warm="#fff2d8" />
    <Lobby t={t} tone="day" d={{ open: 1, bolts: 1 }} clock={[6, 5]} />
    <Person p={G} h={H} look={capOff ? guardNoCap : guard} f={f} pose={{ mood: t < 36.1 ? "smile" : t < 36.9 ? "grin" : "smirk", talking: t > 36.2 && t < 36.7, hunch: nod * 0.8, tilt: nod * 0.05, armR: t < 36.75 ? [0.12, 0.42] : t < QUIT ? capT : [0.12, 0.42], armRK: t < 36.75 ? 1 : t < QUIT ? lift : 1, walk: gw.walk, speed: gw.moving ? 0.9 : 0, armL: [-0.1, 0.42], lookX: gw.moving ? 0.0 : -0.6, seed: 3 }} />
    {capOff && t < QUIT ? <FaceGroup p={G}><Cap p={[capT[0] * H, capT[1] * H + 0.05, 0.12]} rot={[0.2, 0, 0.3]} /></FaceGroup> : null}
    {t >= QUIT ? <Cap p={capP} rot={[capRot, 0.4, capRot * 0.4]} /> : null}
    <Person p={M} h={H} look={manager} f={f} pose={{ mood: t < QUIT + 0.1 ? "smile" : "shock", armR: [0.14, 0.45], armL: [-0.1, 0.45], lookX: 1, nerv: t > QUIT + 0.1 ? 0.3 : 0, seed: 5 }} />
    <FaceGroup p={M}><group position={hand(H, [0.14, 0.45], 0, false, 0.2)}>{[0, 1, 2].map((i) => <Bill key={i} p={[0, 0, 0.01 * i]} rot={[PI / 2, 0, -0.3 + i * 0.3]} s={0.7} />)}</group></FaceGroup>
  </>);
};

/* =================== S8 38.25 – 44.12  "Two nights later, forty million dollars vanished from that vault without a single alarm going off." =================== */
const VAN0 = 40.85;
const K8: Key[] = [
  { t: 38.0, pos: [-3.4, 3.1, -5.2], look: [-4.2, 3.2, -0.3], fov: 44 },
  { t: 39.0, pos: [-3.3, 3.05, -5.4], look: [-4.2, 3.2, -0.3], fov: 44 },
  { t: 39.8, pos: [-2.6, 3.2, -1.0], look: [1.2, 1.8, -7.5], fov: 64 },
  { t: 41.9, pos: [0.6, 3.0, -0.9], look: [-0.6, 2.0, -8.2], fov: 62 },
  { t: 42.8, pos: [-1.4, 3.9, -6.0], look: [-3.2, 5.2, -10.9], fov: 40 },
  { t: 44.4, pos: [-1.6, 4.0, -6.4], look: [-3.2, 5.2, -10.9], fov: 38 },
];
const S8 = ({ t, f }: Ctx) => {
  const flip1 = seg(t, 38.4, 38.75), flip2 = seg(t, 38.85, 39.2);
  const day = t < 38.6 ? "14" : t < 39.05 ? "15" : "16";
  // wave of vanishing: front shelves first, gold + bags last
  const order = (i: number) => { const s = CASH_SPOTS[i]; if (!s) return 0.12; return (-s.p[2] - 3) * 0.08 + (s.kind === "gold" ? 0.12 : 0) + (i % 3) * 0.04; };
  const gone = (i: number) => clamp((t - VAN0 - order(i)) / 0.25);
  const tot = Math.round(40 * (1 - seg(t, VAN0 + 0.05, VAN0 + 1.1, Easing.inOut(Easing.cubic))));
  const page = (k: number, n: string, o: number) => o > 0 && o < 1 ? <group position={[-4.4 + o * 1.2, 3.3 + Math.sin(o * PI) * 0.8 - o * 1.4, -0.36 - o * 1.4]} rotation={[o * 1.2, PI + o * 1.5, o * 2]}><SPlane k={"pg" + n} p={[0, 0, 0]} s={[1.5, 1.7]} px={[200, 230]} draw={(c, W, Hh) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#e5233a"; c.fillRect(0, 0, W, 50); c.fillStyle = INK; c.font = "900 110px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, W / 2, 140); }} /></group> : null;
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#bfe6ff" />
    <VaultInside t={t} warm={false} gone={gone} display={`$${tot},000,000`.replace("$0,000,000", "$0")} />
    <VaultWall d={{ gears: t * 0.2 }} lobbyWall={["#233a7a", "#20356f"]} />
    <Calendar p={[-4.4, 3.3, -0.3]} rot={[0, PI, 0]} month="NOV" day={day} s={1.5} />
    <SPlane k="moonA" p={[-3.55, 4.5, -0.29]} rot={[0, PI, 0]} s={[0.5, 0.5]} px={[64, 64]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff3a0"; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(W / 2, Hh / 2, 26, 0.6, 5.7); c.arc(W / 2 + 12, Hh / 2 - 4, 20, 5.2, 1.1, true); c.closePath(); c.fill(); c.stroke(); }} />
    {page(0, "14", flip1)}{page(1, "15", flip2)}
    <DustS t={t} c={[0, 2.5, -6]} area={[4, 3, 3]} color="rgba(190,230,255,.7)" r={0.05} n={12} />
    {void f}
  </>);
};

/* =================== S9a 44.12 – 46.97  "Because the guard didn't care about the cash that night." (CCTV rewind) =================== */
const K9a: Key[] = [
  { t: 44.0, pos: [4.5, 6.0, -9.6], look: [-0.5, 1.3, -1.8], fov: 52 },
  { t: 45.7, pos: [4.5, 6.0, -9.6], look: [-0.5, 1.3, -1.8], fov: 52 },
  { t: 45.72, pos: [4.5, 6.0, -9.6], look: [0.3, 1.5, -1.6], fov: 30 },
  { t: 47.2, pos: [4.5, 6.0, -9.6], look: [0.35, 1.5, -1.6], fov: 30 },
];
const Marker: React.FC<{ p: V3; r: number; k: number; color: string; text: string; cross?: number }> = ({ p, r, k, color, text, cross = 0 }) => k <= 0 ? null : (
  <CanvasPlane p={p} s={[r * 2.6, r * 2.6]} px={[256, 256]} face draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = color; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.ellipse(W / 2, Hh / 2, W * 0.36, Hh * 0.3, -0.2, -PI / 2, -PI / 2 + PI * 2.1 * k); c.stroke();
    if (cross > 0) { c.lineWidth = 16; c.beginPath(); c.moveTo(W * 0.25, Hh * 0.3); c.lineTo(W * 0.25 + W * 0.5 * cross, Hh * 0.3 + Hh * 0.4 * cross); c.stroke(); if (cross > 0.5) { const c2 = (cross - 0.5) * 2; c.beginPath(); c.moveTo(W * 0.75, Hh * 0.3); c.lineTo(W * 0.75 - W * 0.5 * c2, Hh * 0.3 + Hh * 0.4 * c2); c.stroke(); } }
    c.font = "900 40px Inter, Arial"; c.textAlign = "center"; c.fillStyle = color; c.strokeStyle = "#000"; c.lineWidth = 8; c.strokeText(text, W / 2, Hh * 0.12); c.fillText(text, W / 2, Hh * 0.12); }} />
);
const S9a = ({ t, f }: Ctx) => {
  const cam = camAt(t, K9a).pos;
  const watchW = toWorld(GS, [GW[0] * H, GW[1] * H - 0.1, 0.2], cam);
  return (<>
    <Cam t={t} keys={K9a} />
    <Lights warm="#d8ffe8" />
    <VaultInside t={t} warm />
    <VaultWall d={{ gears: t * 0.2 }} lobbyWall={["#233a7a", "#20356f"]} />
    <GuardSitting t={t} f={f} cam={cam} />
    <Marker p={[-2.3, 1.45, -2.5]} r={0.95} k={seg(t, 44.7, 45.15)} cross={seg(t, 45.15, 45.45)} color="#ff3b3b" text="CASH" />
    <Marker p={[watchW[0], watchW[1], watchW[2] + 0.1]} r={0.32} k={seg(t, 46.0, 46.4)} color="#ffd23a" text="WATCH" />
  </>);
};
const CCTVOverlay = ({ t }: Ctx) => {
  const rw = t < 44.75; const sec = Math.floor((t - 44.12) * (rw ? -40 : 1) + 14 * 60 + 33 + 2 * 3600);
  const hh = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60), ss = sec % 60;
  const st = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")} AM`;
  return (<AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "rgba(80,255,150,.10)", mixBlendMode: "screen" }} />
    <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 2px, transparent 2px 5px)" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.6) 100%)" }} />
    <div style={{ position: "absolute", left: 36, top: 60, fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 40, color: "#fff", textShadow: "0 3px 0 #000" }}>CAM 1 · VAULT</div>
    <div style={{ position: "absolute", right: 36, top: 60, fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 40, color: "#fff", textShadow: "0 3px 0 #000" }}>{rw ? "◀◀ REWIND" : Math.sin(t * 6) > -0.2 ? "● PLAY" : "  PLAY"}</div>
    <div style={{ position: "absolute", left: 36, top: 112, fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 32, color: "#cfffe0", textShadow: "0 3px 0 #000" }}>{st}</div>
    {t > 45.7 ? <div style={{ position: "absolute", right: 36, top: 112, fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 32, color: "#ffd23a", textShadow: "0 3px 0 #000" }}>ZOOM x2</div> : null}
    {[[30, 180], [690, 180]].map(([x, y], i) => <div key={i} style={{ position: "absolute", left: x - (i ? 60 : 0), top: y, width: 60, height: 60, borderTop: "6px solid #fff", [i ? "borderRight" : "borderLeft"]: "6px solid #fff" }} />)}
  </AbsoluteFill>);
};

/* =================== S9b1 46.97 – 48.20  "While he was sitting against the door," (push into the watch) =================== */
const WL: V3 = [GW[0] * H, GW[1] * H - 0.11, 0.15];
const K9b1: Key[] = (() => {
  const p0: V3 = [1.0, 2.0, -5.6], Y = yawTo(p0, GS), D = 2.8;
  const p1: V3 = [GS[0] + Math.sin(Y) * D, 1.5, GS[2] + Math.cos(Y) * D]; const w = toWorld(GS, WL, p1);
  return [{ t: 46.8, pos: p0, look: [0.35, 1.7, -1.4], fov: 46 }, { t: 48.3, pos: p1, look: w, fov: 16 }];
})();
const S9b1 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K9b1).pos;
  return (<>
    <Cam t={t} keys={K9b1} />
    <Lights warm="#ffc890" />
    <VaultInside t={t} warm />
    <VaultWall d={{ gears: Math.floor(t * 2) * 0.18 }} lobbyWall={["#233a7a", "#20356f"]} />
    <GuardSitting t={t} f={f} cam={cam} watchGlow={1.4} />
  </>);
};

/* =================== S9b2 48.20 – 52.55  "his watch was recording the exact sound of the internal gears..." (macro) =================== */
const TICKS = [48.55, 49.05, 49.55, 50.05, 50.45, 50.75, 51.25, 51.75, 52.2];
const K9b2: Key[] = [
  { t: 48.0, pos: [-1.0, 0.4, 5.6], look: [0.0, 0.0, 0.0], fov: 42 },
  { t: 50.0, pos: [0.6, 0.6, 5.0], look: [0.1, 0.1, 0.0], fov: 40 },
  { t: 51.0, pos: [1.9, 1.0, 3.6], look: [-0.4, 0.6, -3.5], fov: 44 },
  { t: 52.8, pos: [2.4, 1.3, 2.8], look: [-0.8, 0.9, -4.0], fov: 46 },
];
const S9b2 = ({ t, f }: Ctx) => {
  const tickPhase = TICKS.filter((x) => t >= x).length;
  const tickK = (x: number) => Easing.out(Easing.back(3))(clamp((t - x) / 0.12));
  const gearA = TICKS.reduce((a, x) => a + 0.26 * tickK(x), 0);
  const rec = Math.floor((t - 48.2) * 1 + 14 * 60 + 33);
  const exact = seg(t, 50.15, 50.4);
  const drawWatch = (c: CanvasRenderingContext2D, W: number, Hh: number) => {
    c.fillStyle = "#071018"; c.fillRect(0, 0, W, Hh);
    c.fillStyle = Math.sin(t * 6) > -0.2 ? "#ff3b3b" : "#5a1010"; c.beginPath(); c.arc(42, 44, 16, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.font = "900 34px Inter, Arial"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText("REC", 66, 46);
    c.textAlign = "right"; c.font = "800 30px Inter, Arial"; c.fillStyle = "#9fe8ff"; c.fillText(`02:${String(Math.floor(rec / 60) % 60).padStart(2, "0")}:${String(rec % 60).padStart(2, "0")}`, W - 22, 46);
    // scrolling waveform with a spike per gear click
    c.strokeStyle = "#3dff8a"; c.lineWidth = 5; c.beginPath();
    for (let x = 0; x < W; x += 3) { const tt = t - (W - x) / W * 1.4; let a = Math.sin(tt * 60 + x) * 4; for (const tk of TICKS) { const d = tt - tk; if (d > 0 && d < 0.12) a += Math.sin(d * 160) * 70 * (1 - d / 0.12); } c.lineTo(x, Hh * 0.47 + a); }
    c.stroke();
    // detected click markers -> digits
    const digits = ["17", "42", "08", "63"]; c.textAlign = "center"; c.font = "900 52px Inter, Arial";
    digits.forEach((d, i) => { const tk = TICKS[1 + i * 2]; const k = clamp((t - tk) / 0.2); if (k <= 0) return; c.globalAlpha = k; c.fillStyle = i === 3 && exact > 0 ? "#ffd23a" : "#ffffff"; c.fillText(d, 56 + i * 88, Hh * 0.8); c.globalAlpha = 1; });
    c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 3; c.strokeRect(12, Hh * 0.7, W - 24, Hh * 0.2);
    if (exact > 0) { c.strokeStyle = "#ffd23a"; c.lineWidth = 6; c.strokeRect(W * 0.6, Hh * 0.25, W * 0.35 * exact, Hh * 0.42); }
  };
  return (<>
    <Cam t={t} keys={K9b2} impacts={TICKS.map((x) => [x, 0.004] as [number, number])} />
    <Lights warm="#ffcf90" />
    <SPlane k="macrobg" p={[0, 1, -9]} s={[40, 26]} px={[32, 256]} draw={grad("#0a0e22", "#1a1530", "#2a1a1a")} />
    {/* the door's inside mechanism, enormous at macro scale */}
    <Cyl p={[0, 0.6, -6.2]} rt={7.5} h={0.4} rot={[PI / 2, 0, 0]} color="#3a4560" line={3} />
    <Gear p={[-2.4, 1.8, -5.6]} r={2.2} n={18} rot={gearA} depth={0.5} />
    <Gear p={[1.7, 2.6, -5.5]} r={1.4} n={12} rot={-gearA * 1.55 + 0.15} color="#e8b04a" depth={0.5} />
    <Gear p={[2.3, -0.4, -5.6]} r={1.8} n={15} rot={gearA * 1.2 + 0.1} color="#ffd23a" depth={0.5} />
    <Gear p={[-1.0, -2.1, -5.5]} r={1.2} n={10} rot={-gearA * 1.8} color="#e8b04a" depth={0.5} />
    {[-3.2, 4.2].map((y) => <Box key={y} p={[0, y, -5.4]} s={[12, 0.6, 0.4]} color="#c3ccdb" line={4} />)}
    {/* sound rings: from each click toward the watch */}
    {TICKS.map((x, i) => { const d = t - x; if (d < 0 || d > 0.9) return null; const k = d / 0.9; const src: V3 = i % 2 ? [1.7, 2.6, -5.2] : [-2.4, 1.8, -5.2]; const pp = mixV(src, [0, 0, 0.3], k);
      return <Ring key={i} p={pp} r={0.3 + k * 1.1} tube={0.03 + 0.03 * (1 - k)} color="#9fe8ff" rot={[0, 0, 0]} />; })}
    {TICKS.map((x, i) => t > x && t < x + 0.25 ? <GlowS key={"g" + i} p={i % 2 ? [1.7, 2.6, -4.9] : [-2.4, 1.8, -4.9]} r={1.6} color="rgba(255,210,120,1)" o={0.6 * (1 - (t - x) / 0.25)} /> : null)}
    {/* forearm (stick arm at macro scale) + the watch */}
    <Cyl p={[0, -0.2, -0.35]} rt={0.38} h={7} rot={[0, 0, PI / 2 - 0.12]} color="#1b1b2a" line={3} />
    <BigWatch p={[0, 0, 0]} rot={[0, 0, -0.12]} draw={drawWatch} />
    <GlowS p={[0, 0, 0.5]} r={1.4} color="rgba(120,255,180,1)" o={0.18} />
    {void f}
  </>);
};

/* =================== S9c 52.55 – 55.90  "giving his crew the master combination from the inside." =================== */
const D_OPEN = 55.0;
const K9c: Key[] = [
  { t: 52.3, pos: [-0.3, 1.5, 12.6], look: [0.1, 2.9, 0.5], fov: 58 },
  { t: 54.6, pos: [-0.1, 1.6, 11.4], look: [0.2, 2.85, 0.5], fov: 56 },
  { t: 56.2, pos: [0.0, 1.7, 10.6], look: [0.2, 2.8, 0.5], fov: 56 },
];
const S9c = ({ t, f }: Ctx) => {
  const cam = camAt(t, K9c).pos;
  const G: V3 = [-1.45, 0, 3.6], A: V3 = [2.5, 0, 1.6], B: V3 = [-2.9, 0, 2.2];
  const steps = [53.5, 53.85, 54.2, 54.55];
  const dial = steps.reduce((a, x, i) => a + (i % 2 ? -1 : 1) * 1.6 * seg(t, x - 0.25, x, Easing.inOut(Easing.cubic)), 0);
  const wheel = seg(t, 54.6, 54.95) * 3.6, bolts = seg(t, 54.75, 55.0), open = seg(t, D_OPEN - 0.05, 55.6, Easing.inOut(Easing.quad)) * 0.6;
  const dialHand = toLocal(A, [DIAL[0] + 0.1, DIAL[1], DIAL[2] + 0.2], cam, H);
  const aHand: [number, number] = t < 54.6 ? [dialHand[0], dialHand[1] + Math.sin(dial) * 0.01] : [lerp(dialHand[0], -0.12, seg(t, 54.6, 54.9)), lerp(dialHand[1], 0.45, seg(t, 54.6, 54.9))];
  const wT: [number, number] = [-0.27, 0.55];
  const digitsN = steps.filter((x) => t > x - 0.3).length;
  const flood = open / 0.6;
  return (<>
    <Cam t={t} keys={K9c} fovKick={[D_OPEN + 0.1]} />
    <Lights warm="#8fa8ff" />
    <Lobby t={t} tone="night" d={{ open, bolts, wheel, dial, gears: t * 0.2 }} clock={[2, 14]} />
    <VaultInside t={t} warm />
    {/* flashlights */}
    <SpotCone p={[G[0] - 0.25, 2.0, G[2] - 0.2]} h={4.2} r={1.1} rot={[-1.25, 0, -0.35]} color="#fff2c0" o={0.12} />
    <SpotCone p={[B[0] + 0.3, 2.0, B[2] - 0.2]} h={4.6} r={1.2} rot={[-1.2, 0, -0.55]} color="#fff2c0" o={0.12} />
    <GlowS p={[DIAL[0], DIAL[1], 0.9]} r={1.0} color="rgba(255,240,190,1)" o={0.45} />
    {/* gold light floods out of the opening door */}
    <GlowS p={[-0.6, 2.4, 0.4]} r={2.5 + 4 * flood} color="rgba(255,196,90,1)" o={0.85 * flood} />
    {flood > 0 ? <Shaft p={[-0.4, 0.06, 3.0]} s={[3.6 * flood + 0.01, 6]} rot={[-PI / 2, 0, 0.15]} color="255,200,110" o={0.55} /> : null}
    {/* the crew: the ex-guard reads the code off his watch, A dials, B waits with the bags */}
    <Person p={G} h={H} look={guardNight} f={f} pose={{ mood: t < D_OPEN ? "focus" : "smirk", talking: t > 52.6 && t < 54.6, armR: wT, armRK: 1, armL: [-0.12, 0.42], lookX: 0.4, seed: 3 }} />
    <FaceGroup p={G}><Box p={[wT[0] * H, wT[1] * H - 0.12, 0.12]} s={[0.17, 0.14, 0.05]} color="#c3ccdb" line={2} /><GlowS p={[wT[0] * H, wT[1] * H - 0.1, 0.2]} r={0.4} color="rgba(120,255,180,1)" o={0.7} /></FaceGroup>
    <CanvasPlane p={[G[0] + 1.25, 4.2, G[2]]} s={[2.4, 0.75]} px={[400, 125]} face draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "rgba(7,16,24,.92)"; c.strokeStyle = "#3dff8a"; c.lineWidth = 6; c.beginPath(); c.roundRect(4, 4, W - 8, Hh - 8, 18); c.fill(); c.stroke(); c.fillStyle = "#3dff8a"; c.font = "900 50px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(["17", "42", "08", "63"].slice(0, digitsN).join("-") || "· · ·", W / 2, Hh / 2 + 3); }} />
    <Person p={A} h={H} look={crewA} f={f} pose={{ mood: t < D_OPEN ? "focus" : "grin", armR: aHand, armRK: seg(t, 52.7, 53.0), armL: [-0.12, 0.45], flip: true, lookX: -0.6, seed: 7 }} />
    <Person p={B} h={H} look={crewB} f={f} pose={{ mood: t < D_OPEN ? "worry" : "laugh", armR: [0.22, 0.3], armL: [-0.22, 0.3], lookX: 0.8, nerv: t < D_OPEN ? 0.3 : 0, seed: 9 }} />
    <FaceGroup p={B}>{[-1, 1].map((s) => <MoneyBag key={s} p={[s * 0.22 * H, 0.3 * H - 1.0, 0.15]} s={0.8} />)}</FaceGroup>
  </>);
};

/* =================== assembly =================== */
const CUTS = [0, 5.40, 8.00, 14.05, 20.75, 26.90, 30.35, 35.33, 38.25, 44.12, 46.97, 48.20, 52.55, 55.90];
const TINT = ["rgba(40,60,200,.06)", "rgba(255,150,80,.05)", "rgba(60,200,120,.05)", "rgba(80,170,255,.06)", "rgba(40,90,220,.10)", "rgba(255,170,60,.07)", "rgba(255,120,120,.06)", "rgba(120,200,255,.04)", "rgba(40,200,200,.08)", "rgba(40,255,140,.05)", "rgba(255,170,60,.06)", "rgba(255,120,40,.05)", "rgba(60,80,220,.10)"];
export const VaultHeist: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const si = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <Scene first start={CUTS[0]} end={CUTS[1]} bg="#101a44">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg="#101a44" trans="whip">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg="#101a44">{(c) => <S3 {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg="#1a2040" trans="zoom">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg="#0a1030" trans="iris">{(c) => <S5a {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#2a1a10">{(c) => <S5b {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg="#3a2a5a" trans="flash">{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg="#9fd6ff" trans="whip">{(c) => <S7 {...c} />}</Scene>
      <Scene start={CUTS[8]} end={CUTS[9]} bg="#0a1a22" trans="iris">{(c) => <S8 {...c} />}</Scene>
      <Scene start={CUTS[9]} end={CUTS[10]} bg="#0a1a10" trans="rewind" overlay={(c) => <CCTVOverlay {...c} />}>{(c) => <S9a {...c} />}</Scene>
      <Scene start={CUTS[10]} end={CUTS[11]} bg="#2a1a10">{(c) => <S9b1 {...c} />}</Scene>
      <Scene start={CUTS[11]} end={CUTS[12]} bg="#0a0e22" trans="zoom">{(c) => <S9b2 {...c} />}</Scene>
      <Scene start={CUTS[12]} end={CUTS[13]} bg="#050820" trans="flash">{(c) => <S9c {...c} />}</Scene>
      <Grade t={t} shaft={false} tint={TINT[si]} />
      <Captions />
    </AbsoluteFill>
  );
};
void Stars; void CashBundle; void Box; void Ball;
