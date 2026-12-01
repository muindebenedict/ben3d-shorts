// "The bulb that made a warship the fastest in the navy" — 15 shots, 9:16 720x1280 30 fps, 60.29 s voiceover (trimmed). v9 style.
// S1  night drydock: frame 0 = welding-arc macro on the giant bare-metal bulb -> pull back up the towering bow "27".
// S2  low angle from the dock floor: the captain on the dock edge, fleet behind him ("sabotaging the fleet").
// S3  dawn harbour: HOURS TO TRIAL flips 04 -> 03 -> crane down to a split-level waterline cut: engineer on a raft bolts the bulb under water.
// S4  top-down flat-lay: blueprint on the chart table, a red marker circles the bulb ("disbelief"), brick paperweight.
// S5  bridge: rage peak (faceTint + steam on "insane"), captain lifts the brick paperweight and slams it ("brick"); engineer shrugs ("crawl").
// S6  telegraph macro: HOURS counter 01 -> 00 ("zero time"), the lever is slammed to FULL AHEAD ("roared").
// S7  open sea, tracking alongside the destroyer at full throttle; the bow wave starts to rise ("began to rise at the front").
// S8  bow-on, water level: the wall of water at the bow, red arrow pushing the ship back ("drags a ship backward").
// S9a outside the bridge glass: captain jumps back ("the impossible happened").  S9b split-level at the bow: the bulb trough cancels the wave ("vanished").
// S10 towing-tank lab: model WITHOUT bulb, big bow wave, MODEL ENERGY 100 -> 61 ("steals a ship's energy").
// S11 tank glass macro: model WITH bulb: orange bow wave + blue opposite wave drawn on the glass, they collide + cancel, the water goes flat.
// S12 engine room: FUEL BURN counts 100 -> 85 ("fifteen percent").  S13 bridge at sunset: sheepish captain, KNOTS 31 -> 38.
// S14 sunset: the destroyer overtakes the fleet, camera drops to the waterline -> the bulb under clear water (callback to frame 0).
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, RBox } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, PERSON_H, seg, lerp, clamp, V3, MOODS, MoodName, MoodLights, MoodSky, MoodGrade, ikFromWorld, setStyleV10, LightShafts, slamPropIK, STRIKE_IMPACT_U, easeInOutCubic } from "../style/kit";
import { Cam, Key, camAt, FaceGroup, hand, Stars, FlipCounter, Arrow3D, Callout, GlassPane, topDown, Shockwave, Mug } from "../style/extra";
import { SPlane, GlowS, Spark, Ring, ClockFace, Cloud, HandGrip, Poof, TurbulentFX } from "../style/extra2";
import { CoiledHose, OilDrum, ToolChest, FireExtinguisher, BlueprintPoster, ShopLight, Monitor, Plant, CableSpool, Workbench, Chair } from "../style/props";
import { Rod, Gauge } from "../style/vehicles";
import { Warship, SHIP, Sea, WaterCut, LiveLine, bowWaves, swell, Spray, SmokePuffs, LifeRing, Brick, Telegraph, blueprintDraw, TowTank, Carriage } from "../style/ships";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
const PI = Math.PI;

/* ---------- scene wrapper: 5 transitions + v8 mood grade ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood?: MoodName; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, mood, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} mood={mood} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; mood?: MoodName; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, mood, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.3) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {mood ? <MoodGrade mood={mood} t={t} strength={0.8} /> : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- cast ---------- */
const captain: Look = { skin: "", body: "#1d2b55", outfit: "uniform", hair: "grey", hairColor: "#dcdcdc", mustache: "#e9e9e9", hat: "#f6f6f2", hatStyle: "peaked", hatBand: "#1d2b55", badge: "#ffc23a", belt: "#15151c", torso: "bean", bodyScale: 1.08, shoe: "#15151c" };
const captainBare: Look = { ...captain, hat: undefined, hatStyle: undefined };
// costume lock (v10): ONE look per character for the whole video
const engineer: Look = { skin: "", body: "#f2ead8", outfit: "overalls", over: "#e0742a", pattern: "check", patternColor: "#3a6ab0", hair: "spiky", hairColor: "#2a1a12", hat: "#ffd23a", hatStyle: "hardhat", shoe: "#2a1a12", glasses: "shades" };
const welder = engineer;
const H = PERSON_H;
const camPos = (t: number, keys: Key[]) => camAt(t, keys).pos as V3;
const ease = Easing.inOut(Easing.cubic);
// height field helpers
const sea = (t: number, o: Parameters<typeof bowWaves>[2] = {}, sw = 0.16, shipX = 0, s = 1) => (x: number, z: number) => swell(x, z, t, sw) + bowWaves(x - shipX - SHIP.stem * s, z, { t, ...o });

/* =================== S1 0 – 3.9  welding the bulb (night drydock) =================== */
const DOCK_Y = -5;
const WELD: V3 = [29.88, -1.72, 0.98], TORCH: V3 = [29.0, -2.05, 2.2], ENG1: V3 = [28.05, -3.8, 3.05];
const Drydock: React.FC<{ t: number }> = ({ t }) => (<>
  <fog attach="fog" args={["#141a46", 45, 190]} />
  <MoodLights mood="nightMoon" />
  <MoodSky mood="nightMoon" p={[10, 30, -150]} s={[420, 200]} body={[0.62, 0.66]} />
  <Stars p={[10, 60, -148]} s={[400, 90]} t={t} />
  <Box p={[20, DOCK_Y - 0.25, 0]} s={[110, 0.5, 24]} color="#5d6270" line={2} />
  {Array.from({ length: 12 }, (_, i) => <SPlane key={i} k={"dockslab"} p={[-30 + i * 9, DOCK_Y + 0.01, 0]} s={[8.8, 24]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#666b79"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "rgba(20,20,30,.35)"; c.lineWidth = 3; c.strokeRect(2, 2, W - 4, Hh - 4); c.fillStyle = "rgba(255,210,58,.85)"; c.fillRect(0, Hh * 0.47, W, Hh * 0.025); }} />)}
  {Array.from({ length: 13 }, (_, i) => <Box key={i} p={[-24 + i * 4, DOCK_Y + 0.25, 0]} s={[1.6, 0.5, 2.6]} color="#8a6a4a" line={2} />)}
  {[-1, 1].map((sd) => <group key={sd}>
    <Box p={[20, -1.25, sd * 13.5]} s={[110, 7.5, 3]} color="#6b7080" line={2} />
    {[0, 1, 2].map((k) => <Box key={k} p={[20, DOCK_Y + 1 + k * 2, sd * (12 - 0.4 + k * 0.0)]} s={[110, 0.18, 0.8]} color="#7c8291" line={1.5} />)}
    {Array.from({ length: 8 }, (_, i) => <Cyl key={i} p={[-20 + i * 11, 3.0, sd * 12.6]} rt={0.35} rb={0.42} h={1.0} color="#2a2c33" />)}
  </group>)}
  <Box p={[66, -1.25, 0]} s={[3, 7.5, 30]} color="#596071" line={2} />
  {/* gantry crane */}
  {[-1, 1].map((sd) => <Box key={sd} p={[6, 7, sd * 12.6]} s={[1.2, 16.5, 1.2]} color="#ffc23a" line={3} />)}
  <Box p={[6, 15.6, 0]} s={[2.2, 1.6, 27]} color="#ffc23a" line={3} />
  <RBox p={[6, 14.3, 3]} s={[2.0, 1.2, 2.2]} r={0.15} color="#e5483f" />
  <Rod a={[6, 13.7, 3]} b={[6, 9.5, 3]} r={0.05} color="#2b2d36" />
  {/* floodlights */}
  {[[44, 12.4], [44, -12.4], [-8, 12.4]].map(([x, z], i) => <group key={i}><Cyl p={[x, 3 + 6, z]} rt={0.18} h={12} color="#3a3d45" /><RBox p={[x, 15.2, z - Math.sign(z) * 0.6]} s={[1.6, 0.9, 0.6]} r={0.1} color="#2b2d36" /><GlowS p={[x, 15.0, z - Math.sign(z) * 1.0]} r={3.2} color="rgba(255,236,190,1)" o={0.65} /></group>)}
  <Warship p={[0, 0, 0]} bulb={1} bulbColor="#8e969f" weld={0.6 + 0.4 * Math.abs(Math.sin(t * 31))} />
  {/* scaffold + welding kit */}
  <Box p={[29.5, -3.9, 2.85]} s={[7, 0.2, 2.0]} color="#c9a46a" line={2} />
  {[[26.2, 2.0], [26.2, 3.75], [32.8, 2.0], [32.8, 3.75]].map(([x, z], i) => <Cyl key={i} p={[x, -4.45, z]} rt={0.07} h={1.1} color="#ffc23a" line={1.5} />)}
  <Box p={[29.5, -2.9, 1.95]} s={[7, 0.08, 0.08]} color="#ffc23a" line={1.5} />
  <Cyl p={[26.0, -3.15, 2.2]} rt={0.24} h={1.3} color="#e5233a" /><Cyl p={[26.6, -3.15, 2.05]} rt={0.24} h={1.3} color="#2fae5a" />
  <Rod a={[26.0, -2.45, 2.2]} b={[28.6, -2.2, 2.1]} r={0.035} color="#e5233a" /><Rod a={[26.6, -2.45, 2.05]} b={[28.6, -2.3, 2.0]} r={0.035} color="#2fae5a" />
  <Rod a={TORCH} b={WELD} r={0.06} color="#3a3d45" />
  <Cyl p={[(TORCH[0] + WELD[0] * 2) / 3, (TORCH[1] + WELD[1] * 2) / 3, (TORCH[2] + WELD[2] * 2) / 3]} rt={0.07} h={0.2} color="#d9a441" rot={[0.8, 0, 0.6]} line={1.5} />
  <CoiledHose p={[20, DOCK_Y + 0.1, 6]} color="#2fae5a" />
  <OilDrum p={[38, DOCK_Y, 7.5]} color="#e5483f" /><OilDrum p={[39.3, DOCK_Y, 8.4]} color="#2f6bff" />
  <ToolChest p={[23, DOCK_Y, 9]} rot={[0, 0.4, 0]} />
  <CableSpool p={[42, DOCK_Y + 0.7, 4.5]} rot={[0, 0.5, 0]} />
  <SPlane k="hotwork" p={[36, 0.2, 11.98]} s={[4.4, 1.6]} rot={[0, PI, 0]} draw={(c, W, Hh) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#1e1714"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HOT WORK", W / 2, Hh / 2 + 4); c.lineWidth = 12; c.strokeRect(6, 6, W - 12, Hh - 12); }} />
  <SPlane k="dock4" p={[36, 0.6, -11.98]} s={[4.4, 1.6]} draw={(c, W, Hh) => { c.fillStyle = "#f4f3ee"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#1d2b55"; c.font = "900 60px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DRY DOCK 4", W / 2, Hh / 2 + 4); c.lineWidth = 12; c.strokeStyle = "#1d2b55"; c.strokeRect(6, 6, W - 12, Hh - 12); }} />
  {[[24, 5], [40, -6], [12, 7]].map(([x, z], i) => <SPlane key={i} k="puddle" p={[x, DOCK_Y + 0.02, z]} s={[3.2, 1.6]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "rgba(20,30,70,.6)"; c.beginPath(); c.ellipse(W / 2, Hh / 2, W / 2 - 4, Hh / 2 - 4, 0, 0, 7); c.fill(); c.fillStyle = "rgba(170,200,255,.35)"; c.fillRect(W * 0.3, Hh * 0.4, W * 0.3, 4); }} />)}
</>);
const S1keys: Key[] = [
  { t: 0, pos: [32.4, -1.25, 7.4], look: [28.35, -2.0, 1.7], fov: 48 },
  { t: 1.7, pos: [35.8, -1.4, 10.2], look: [29.3, -1.0, 1.2], fov: 48 },
  { t: 3.95, pos: [47, -2.6, 10.2], look: [28.5, 3.0, 0], fov: 54 },
];
const S1 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S1keys), fl = 0.65 + 0.35 * Math.abs(Math.sin(t * 37) * Math.sin(t * 13));
  return (<>
    <Cam t={t} keys={S1keys} />
    <Drydock t={t} />
    <pointLight position={[WELD[0] + 0.3, WELD[1] + 0.2, WELD[2] + 0.8]} color="#a8d8ff" intensity={3 * fl} distance={10} decay={1.6} />
    <GlowS p={[WELD[0] + 0.05, WELD[1], WELD[2] + 0.1]} r={0.55 + 0.3 * fl} color="rgba(190,230,255,1)" o={0.9} />
    <GlowS p={[WELD[0], WELD[1], WELD[2] + 0.1]} r={2.0} color="rgba(120,180,255,1)" o={0.22 * fl} />
    <TurbulentFX p={[WELD[0], WELD[1], WELD[2] + 0.1]} t={t} seed={7} count={26} kind="spark" spread={3.4} />
    <TurbulentFX p={[WELD[0], WELD[1] + 0.3, WELD[2]]} t={t} seed={9} count={8} kind="smoke" size={0.2} color="#8d93a0" o={0.5} />
    <Person p={ENG1} h={H} look={welder} f={f} action="weld" pose={{ mood: "focus", lightDir: 1, stance: "wide", armR: ikFromWorld(cp, ENG1, H, TORCH), armL: ikFromWorld(cp, ENG1, H, [28.6, -2.25, 2.4]), hunch: 0.15 }} />
  </>);
};

/* =================== S2 3.9 – 6.45  the captain on the dock edge =================== */
const CAPT2: V3 = [30.6, 2.5, -12.4];
const S2keys: Key[] = [{ t: 3.9, pos: [31.6, -2.3, -3.6], look: [30.8, 4.6, -12.2], fov: 50 }, { t: 6.45, pos: [31.3, -1.6, -5.2], look: [30.7, 4.4, -12.2], fov: 46 }];
const S2 = ({ t, f }: Ctx) => {
  const rage = seg(t, 4.85, 5.4);
  return (<>
    <Cam t={t} keys={S2keys} fovKick={[4.92]} />
    <Drydock t={t} />
    {[[-30, -70], [30, -95], [80, -80]].map(([x, z], i) => <Warship key={i} p={[x, 0.5, z]} s={0.9} yaw={0.2 * i} num={String(31 + i * 4)} simple={i > 0} />)}
    {[-1, 1].map((sd) => <Box key={sd} p={[30.6 + sd * 3, 3.05, -12.05]} s={[0.1, 1.1, 0.1]} color="#ffc23a" line={1.5} />)}
    <Box p={[30.6, 3.55, -12.05]} s={[6.2, 0.1, 0.1]} color="#ffc23a" line={1.5} />
    <Person p={CAPT2} h={H} look={captain} f={f} action="talk" pose={{ mood: "angry", talking: true, gesture: 0.5 + rage * 0.4, lightDir: 1, lean: -0.08, armR: rage > 0 ? [lerp(0.2, 0.42, rage), lerp(0.45, 0.62, rage)] : undefined, armRK: rage, flip: true, steam: 0 }} />
    <GlowS p={[CAPT2[0], CAPT2[1] + 2.0, CAPT2[2] - 0.6]} r={4.5} color="rgba(120,150,255,1)" o={0.28} />
  </>);
};

/* =================== S3 6.45 – 13.38  harbour at dawn: counter -> split-level bolting =================== */
const RAFT: V3 = [31.2, 0.0, 3.05], ENG3: V3 = [31.4, 0.32, 3.15];
const BOLT: V3 = [29.95, -1.3, 0.45];
const S3keys: Key[] = [
  { t: 6.45, pos: [45.5, 5.4, 13.2], look: [42.2, 4.9, 6.8], fov: 44 },
  { t: 8.9, pos: [44.5, 3.4, 15.6], look: [38.5, 2.0, 4.0], fov: 48 },
  { t: 10.6, pos: [39.2, 0.85, 15.2], look: [31.4, -0.2, 1.6], fov: 52 },
  { t: 13.4, pos: [38.2, 0.7, 13.6], look: [31.0, -0.4, 1.4], fov: 50 },
];
const S3 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S3keys), crank = t > 9.9 ? Math.sin((t - 9.9) * 5.2) : 0, bob = Math.sin(t * 1.4) * 0.06;
  const hTop: V3 = [30.85 + crank * 0.12, 1.75 + bob + Math.abs(crank) * 0.06, 2.45];
  const fn = (x: number, z: number) => swell(x, z, t, 0.12);
  return (<>
    <Cam t={t} keys={S3keys} />
    <fog attach="fog" args={["#ffb46a", 60, 260]} />
    <MoodLights mood="golden" />
    <MoodSky mood="golden" p={[20, 26, -170]} s={[460, 190]} body={[0.32, 0.4]} />
    {[[-40, 30, -140, 3], [60, 34, -150, 4], [110, 26, -140, 2.6]].map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} color="#ffe2c4" />)}
    <Sea x={[-60, 80]} z={[-70, 4.2]} nx={120} nz={60} fn={fn} t={t} color="#2b8fb5" floor={-10} cut />
    <WaterCut z={4.2} x={[-10, 90]} yb={-10} fn={fn} />
    <Box p={[35, -10.4, 0]} s={[120, 0.8, 9]} color="#c9a46a" line={2} />
    {Array.from({ length: 9 }, (_, i) => <group key={i}><Ball p={[20 + i * 4.2, -9.9, 1 + (i % 3)]} r={0.35 + (i % 2) * 0.2} color="#7d8796" ink={0.03} /><Cyl p={[18 + i * 5, -8.8, 0.5 + (i % 4) * 0.8]} rt={0.05} rb={0.12} h={2.2 + (i % 3)} color="#2f8c5a" line={1.5} rot={[0, 0, Math.sin(t + i) * 0.12]} /></group>)}
    <Warship p={[0, 0, 0]} bulb={1} bulbColor="#8e969f" bolts t={t} />
    {/* pier + trial sign + counter */}
    <Box p={[44.5, 2.2, 0]} s={[8, 0.4, 40]} color="#a8743e" line={2} />
    {Array.from({ length: 7 }, (_, i) => <Cyl key={i} p={[41, -3.8, -14 + i * 4]} rt={0.35} h={12} color="#6a4a2a" />)}
    {Array.from({ length: 7 }, (_, i) => <Cyl key={i} p={[48, -3.8, -14 + i * 4]} rt={0.35} h={12} color="#6a4a2a" />)}
    <Cyl p={[41.2, 2.85, 2]} rt={0.28} rb={0.34} h={0.9} color="#2a2c33" />
    <Rod a={[41.2, 3.0, 2]} b={[33.5, 6.2, 0.7]} r={0.05} color="#d8c9a6" />
    <FlipCounter p={[42.2, 4.95, 6.9]} rot={[0, 0.42, 0]} s={0.95} t={t} t0={6.75} from={4} to={3} label={"HOURS TO\nSPEED TRIAL"} sub="FLEET TRIALS 06:00" head="NAVAL BASE" band="#1d2b55" />
    <Cyl p={[42.2, 3.1, 6.7]} rt={0.12} h={1.6} color="#3a3d45" />
    {[-1, 1].map((sd) => <Cyl key={sd} p={[46.5, 4.6, 2 + sd * 3.4]} rt={0.1} h={4.4} color="#f4f3ee" />)}
    <SPlane k="trialbanner" p={[46.5, 6.2, 2]} s={[6.6, 1.5]} rot={[0, -PI / 2 + 0.0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#e5483f"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SPEED TRIAL TODAY", W / 2, Hh / 2 + 4); }} />
    <LifeRing p={[41.3, 3.4, -4]} rot={[0, PI / 2, 0]} />
    <OilDrum p={[45, 2.4, -6]} color="#2f6bff" /><OilDrum p={[46.2, 2.4, -5.2]} color="#ffc23a" />
    {/* raft + engineer bolting with a long T-bar wrench */}
    <group position={[RAFT[0], RAFT[1] + bob, RAFT[2]]}><Box p={[0, 0.1, 0]} s={[3.2, 0.36, 1.9]} color="#b07a44" line={2} />{[-1, 0, 1].map((k) => <Cyl key={k} p={[k * 1.1, -0.08, 0]} rt={0.24} h={1.9} color="#e5483f" rot={[PI / 2, 0, 0]} line={1.5} />)}<ToolChest p={[1.1, 0.28, -0.3]} w={0.7} h={0.6} rot={[0, -0.3, 0]} /></group>
    <Rod a={BOLT} b={hTop} r={0.06} color="#9aa3b0" />
    <Rod a={[hTop[0] - 0.55, hTop[1] + 0.02, hTop[2] + 0.1]} b={[hTop[0] + 0.55, hTop[1] - 0.02, hTop[2] - 0.1]} r={0.06} color="#c9ced8" />
    <Person p={[ENG3[0], ENG3[1] + bob, ENG3[2]]} h={H} look={engineer} f={f} action="push" actStop={13.0} pose={{ mood: t > 10 ? "grin" : "focus", lightDir: -1, stance: "wide", hunch: 0.25, flip: true,
      armR: ikFromWorld(cp, [ENG3[0], ENG3[1] + bob, ENG3[2]], H, [hTop[0] - 0.45, hTop[1], hTop[2] + 0.08], true), armL: ikFromWorld(cp, [ENG3[0], ENG3[1] + bob, ENG3[2]], H, [hTop[0] + 0.45, hTop[1], hTop[2] - 0.08], true) }} />
    {Array.from({ length: 8 }, (_, i) => { const q = ((t * 0.5 + i * 0.13) % 1); return <Ball key={i} p={[29.6 + (i % 3) * 0.4, -2.0 + q * 2.0, 0.9 + (i % 2) * 0.4]} r={0.06 + (i % 3) * 0.03} color="#e8f8ff" ink={0.02} />; })}
  </>);
};

/* =================== S4 13.38 – 16.25  blueprint flat-lay =================== */
const BPW = 8, BPD = 5.2, BULB_BP: V3 = [(0.843 - 0.5) * BPW, 1.19, (0.677 - 0.5) * BPD];
const S4 = ({ t }: Ctx) => {
  const k = seg(t, 14.85, 15.75, Easing.inOut(Easing.quad)), a = k * PI * 2;
  const keys: Key[] = [topDown(13.38, [0.6, 1.2, 0.3], 9.6, 48, 0.16), topDown(15.3, [2.0, 1.2, 0.6], 7.2, 46, 0.04), topDown(16.3, [2.4, 1.2, 0.75], 6.4, 46, -0.02)];
  const pen: V3 = [BULB_BP[0] + Math.cos(a) * 1.1, 1.6, BULB_BP[2] - Math.sin(a) * 0.75];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood="officeWarm" />
    <Box p={[0, -0.2, 0]} s={[30, 0.4, 30]} color="#3a3440" line={0} />
    <Box p={[0, 0.85, 0]} s={[11, 0.3, 8]} color="#8a5a32" line={3} />
    <SPlane k="tablewood" p={[0, 1.005, 0]} s={[10.9, 7.9]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#9a6638"; c.fillRect(0, 0, W, Hh); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(60,30,10,${0.08 + (i % 3) * 0.04})`; c.lineWidth = 2 + (i % 2); c.beginPath(); c.moveTo(0, (i / 40) * Hh); c.bezierCurveTo(W * 0.3, (i / 40) * Hh + 6, W * 0.6, (i / 40) * Hh - 6, W, (i / 40) * Hh + 3); c.stroke(); } }} />
    <SPlane k="bp-main" p={[0, 1.02, 0]} s={[BPW, BPD]} px={[1024, 666]} rot={[-PI / 2, 0, 0]} draw={blueprintDraw()} />
    {k > 0 ? <Ring p={[BULB_BP[0], 1.05, BULB_BP[2]]} r={1} tube={0.07} color="#e5233a" rot={[-PI / 2, 0, 0]} arc={Math.max(0.01, a)} /> : null}
    {k > 0 && k < 1 ? <group position={pen} rotation={[0.5, 0, -0.3]}><Cyl p={[0, 0.5, 0]} rt={0.09} h={1.2} color="#e5233a" /><Cyl p={[0, -0.12, 0]} rt={0.05} rb={0.02} h={0.2} color="#1e1714" line={1} /></group> : null}
    <Brick p={[-3.2, 1.2, -1.9]} rot={[0, 0.35, 0]} />
    <Mug p={[-3.4, 1.0, 2.6]} s={1.0} color="#f4f3ee" />
    <SPlane k="coffeering" p={[-2.5, 1.03, 2.1]} s={[0.9, 0.9]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = "rgba(110,60,20,.5)"; c.lineWidth = 7; c.beginPath(); c.arc(W / 2, Hh / 2, W * 0.38, 0.3, 5.6); c.stroke(); }} />
    <Box p={[2.8, 1.06, -2.35]} s={[4.4, 0.04, 0.45]} color="#f2e3b0" line={1.5} rot={[0, -0.12, 0]} />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} p={[0.9 + i * 0.35, 1.085, -2.2 - i * 0.042]} s={[0.02, 0.01, 0.18]} color="#1e1714" line={0} rot={[0, -0.12, 0]} />)}
    <Rod a={[3.9, 1.3, 2.4]} b={[3.1, 1.06, 1.3]} r={0.035} color="#c9ced8" /><Rod a={[3.9, 1.3, 2.4]} b={[4.6, 1.06, 1.5]} r={0.035} color="#c9ced8" />
    <Cyl p={[-1.8, 1.08, 2.9]} rt={0.05} h={1.4} color="#ffc23a" rot={[0, 0, PI / 2]} line={1.2} />
    <group position={[-4.3, 1.0, 0.4]}><Cyl p={[0, 0.25, 0]} rt={0.62} rb={0.66} h={0.5} color="#f6f6f2" /><Box p={[0, 0.2, 0.7]} s={[1.0, 0.06, 0.55]} color="#15151c" line={1.5} /><Box p={[0, 0.3, 0.6]} s={[0.7, 0.18, 0.04]} color="#ffc23a" line={1} /></group>
    <group position={[4.4, 1.15, 0.2]} rotation={[0, 0.5, 0]}>{[-1, 1].map((sd) => <Cyl key={sd} p={[0, 0, sd * 0.28]} rt={0.17} h={0.6} color="#2b2d36" rot={[0, 0, PI / 2]} />)}</group>
    <GlowS p={[-4, 6, -3]} r={7} color="rgba(255,220,150,1)" o={0.25} />
  </>);
};

/* =================== bridge set (S5, S6, S9a, S13) =================== */
const WIN_Z = -6;
const Bridge: React.FC<{ t: number; mood: MoodName; sky?: [number, number] }> = ({ t, mood, sky = [0.35, 0.5] }) => (<>
  <MoodLights mood={mood} />
  <MoodSky mood={mood} p={[0, 10, -160]} s={[420, 180]} body={sky} />
  <Sea x={[-40, 40]} z={[-110, -8]} y={-8} nx={40} nz={50} fn={(x, z) => swell(x, z, t, 0.3)} t={t} color={mood === "golden" ? "#2f86b0" : "#2a7fa8"} floor={false} far />
  {/* foredeck seen through the windows (ship heads -z) */}
  <Box p={[0, -2.2, -22]} s={[7.5, 0.4, 28]} color="#43505f" line={2} />
  <Box p={[0, -4.6, -22]} s={[7.8, 4.4, 28]} color="#4a78bd" line={2} />
  <RBox p={[0, -1.2, -17]} s={[2.4, 1.2, 2.8]} r={0.4} color="#e9eef4" />
  <Cyl p={[0, -1.15, -19.6]} rt={0.12} rb={0.18} h={4.2} color="#5b636e" rot={[PI / 2, 0, 0]} />
  <Box p={[0, -1.9, -11]} s={[3.8, 0.5, 3.6]} color="#7e8794" line={2} />
  {/* room */}
  <Box p={[0, -0.1, 2.5]} s={[18.4, 0.2, 17.4]} color="#3b4250" line={2} />
  <SPlane k="bridgefloor" p={[0, 0.005, 2.5]} s={[18, 17]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#4a5262"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "rgba(20,24,30,.35)"; c.lineWidth = 3; for (let x = 0; x < W; x += W / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.stroke(); } for (let y = 0; y < Hh; y += Hh / 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }} />
  <Box p={[0, 1.1, WIN_Z]} s={[18.4, 2.2, 0.3]} color="#c3cad3" line={2} />
  <Box p={[0, 5.3, WIN_Z]} s={[18.4, 1.4, 0.3]} color="#c3cad3" line={2} />
  {[-9, -6, -3, 0, 3, 6, 9].map((x) => <Box key={x} p={[x, 3.4, WIN_Z]} s={[0.24, 2.6, 0.34]} color="#aeb6c0" line={2} />)}
  {[-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((x) => <GlassPane key={x} p={[x, 3.4, WIN_Z + 0.02]} s={[2.76, 2.4]} />)}
  <Box p={[0, 6.05, 2.5]} s={[18.4, 0.2, 17.4]} color="#d8dde3" line={2} />
  <Box p={[0, 3.0, 11.0]} s={[18.4, 6.0, 0.3]} color="#d2d7de" line={2} />
  {[-1, 1].map((sd) => <Box key={sd} p={[sd * 9.2, 3.0, 2.5]} s={[0.3, 6.0, 17.4]} color="#c8ced6" line={2} />)}
  {/* console + instruments */}
  <RBox p={[0, 0.75, WIN_Z + 0.75]} s={[17, 1.5, 1.1]} r={0.12} color="#4a5262" crease={25} />
  {[-6.5, -2, 3.5, 7].map((x, i) => <SPlane key={x} k={"screen" + i} p={[x, 1.52, WIN_Z + 0.95]} s={[1.6, 0.9]} rot={[-1.0, 0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#0b1a14"; c.fillRect(0, 0, W, Hh); c.strokeStyle = i % 2 ? "#4aff9a" : "#ffc23a"; c.lineWidth = 3; if (i % 2) { c.beginPath(); c.arc(W / 2, Hh / 2, Hh * 0.4, 0, 7); c.stroke(); c.beginPath(); c.arc(W / 2, Hh / 2, Hh * 0.22, 0, 7); c.stroke(); c.beginPath(); c.moveTo(W / 2, Hh / 2); c.lineTo(W / 2 + Hh * 0.38, Hh * 0.2); c.stroke(); } else { c.beginPath(); for (let x = 0; x < W; x += 4) c.lineTo(x, Hh * 0.6 - Math.sin(x * 0.05) * Hh * 0.2); c.stroke(); c.fillStyle = "#ffc23a"; c.font = "800 22px Inter"; c.fillText("SPEED  KTS", 10, 26); } }} />)}
  {Array.from({ length: 10 }, (_, i) => <Cyl key={i} p={[-8 + i * 1.75, 1.52, WIN_Z + 0.4]} rt={0.07} h={0.12} color={["#e5233a", "#2fae5a", "#ffc23a"][i % 3]} line={1} />)}
  <Telegraph p={[-4.5, 0, -4.1]} />
  <group position={[1.5, 0, -4.3]}><Cyl p={[0, 1.0, 0]} rt={0.18} rb={0.3} h={2.0} color="#5b636e" /><Ring p={[0, 2.3, 0.2]} r={0.62} tube={0.07} color="#9a6a3a" />{Array.from({ length: 8 }, (_, i) => <Rod key={i} a={[0, 2.3, 0.2]} b={[Math.cos(i * PI / 4) * 0.82, 2.3 + Math.sin(i * PI / 4) * 0.82, 0.2]} r={0.035} color="#9a6a3a" line={1.5} />)}</group>
  <Chair p={[6.2, 0, -3.3]} rotY={PI} color="#2b3350" />
  {/* back wall */}
  <SPlane k="bp-wall" p={[4.2, 3.4, 10.84]} s={[3.6, 2.34]} px={[1024, 666]} rot={[0, PI, 0]} draw={blueprintDraw()} />
  <ClockFace p={[2.0, 4.7, 10.84]} r={0.55} h={6} m={0} rot={[0, PI, 0]} />
  <LifeRing p={[-6.2, 3.6, 10.8]} rot={[0, PI, 0]} r={0.6} />
  <Box p={[-3.6, 2.2, 10.84]} s={[1.9, 4.2, 0.1]} color="#8a96a8" line={2} />
  <FireExtinguisher p={[8.6, 0, 6.6]} rot={[0, -PI / 2, 0]} />
  <SPlane k="flagnavy" p={[7.2, 4.4, 10.84]} s={[1.6, 1.0]} rot={[0, PI, 0]} draw={(c, W, Hh) => { c.fillStyle = "#1d2b55"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#ffc23a"; c.beginPath(); c.arc(W / 2, Hh / 2, Hh * 0.28, 0, 7); c.fill(); c.fillStyle = "#1d2b55"; c.beginPath(); c.arc(W / 2, Hh / 2, Hh * 0.16, 0, 7); c.fill(); }} />
  {[-5, 0, 5].map((x) => <GlowS key={x} p={[x, 5.8, 0]} r={1.4} color="rgba(255,240,210,1)" o={0.35} />)}
</>);

/* =================== S5 16.25 – 21.15  rage + brick slam (v10 anticipationStrike) =================== */
const CAPT5: V3 = [-1.7, 0, 0.45], ENG5: V3 = [2.3, 0, 0.4], TABLE5: V3 = [-0.55, 0, 1.15], TTOP5 = 1.18;
const SLAM0 = 18.19, SLAMD = 1.2, SLAMI = SLAM0 + STRIKE_IMPACT_U * SLAMD; // impact frame = 18.62 ("brick")
const S5keys: Key[] = [
  { t: 16.25, pos: [0.6, 3.1, 10.0], look: [0.2, 2.45, 0.8], fov: 48 },
  { t: 17.2, pos: [-0.9, 3.15, 7.4], look: [-1.4, 2.8, 0.6], fov: 44 },
  { t: 18.2, pos: [0.0, 3.3, 9.4], look: [-0.4, 2.3, 1.0], fov: 47 },
  { t: 21.2, pos: [1.4, 3.1, 8.8], look: [1.1, 2.4, 0.8], fov: 46 },
];
// billboard-local point (FaceGroup space) -> world, for the camera at time t
const faceWorld = (P: V3, loc: V3, cam: V3): V3 => { const y = Math.atan2(cam[0] - P[0], cam[2] - P[2]); return [P[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), P[1] + loc[1], P[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
const B05: V3 = [-1.05, TTOP5 + 0.15, 1.05];
const S5 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S5keys), u = (t - SLAM0) / SLAMD, slamming = t >= SLAM0, landed = t >= SLAMI;
  const startW = faceWorld(CAPT5, hand(H, slamPropIK(0)), camPos(SLAM0, S5keys)), landW = faceWorld(CAPT5, hand(H, slamPropIK(STRIKE_IMPACT_U)), camPos(SLAMI, S5keys));
  const lift = easeInOutCubic((t - 17.75) / (SLAM0 - 17.75)), reach = seg(t, 17.45, 17.75);
  const B: V3 = [lerp(B05[0], startW[0], lift), lerp(B05[1], startW[1], lift) + Math.sin(lift * PI) * 0.25, lerp(B05[2], startW[2], lift)];
  const tint = seg(t, 16.45, 17.0) * (1 - seg(t, 19.4, 20.2)), steam = t > 16.6 && t < 18.3 ? 1 : 1 - seg(t, 18.3, 18.8);
  const shrug = seg(t, 20.15, 20.45) * (1 - seg(t, 20.9, 21.2)), bp = slamPropIK(Math.min(u, STRIKE_IMPACT_U));
  const face = { mood: "angry" as const, talking: true, lightDir: -1 as const, faceTint: tint > 0 ? "#c8102e" : undefined, steam: steam * 0.9 };
  return (<>
    <Cam t={t} keys={S5keys} fovKick={[16.69]} shakes={[[SLAMI, 0.07]]} />
    <Bridge t={t} mood="dramatic" />
    <RBox p={[TABLE5[0], TTOP5 / 2, TABLE5[2]]} s={[3.0, TTOP5, 1.3]} r={0.08} color="#7a5232" crease={25} />
    <SPlane k="bp-table" p={[TABLE5[0] + 0.2, TTOP5 + 0.005, TABLE5[2] + 0.1]} s={[2.4, 1.1]} px={[1024, 470]} rot={[-PI / 2, 0, 0.05]} draw={blueprintDraw()} />
    <Mug p={[0.55, TTOP5, 1.45]} s={0.8} color="#f4f3ee" />
    {!slamming ? <Brick p={t < 17.75 ? B05 : B} rot={[0, 0.3, 0]} /> : null}
    {landed ? <Brick p={[landW[0], TTOP5 + 0.15, landW[2]]} rot={[0, 0.3, 0]} /> : null}
    {slamming && !landed ? <FaceGroup p={CAPT5}><group position={hand(H, bp)}><Brick p={[0, 0, 0.05]} rot={[0, 0, u < 0.22 ? -0.3 - u * 3 : -0.96 + (u - 0.22) * 6.9]} /></group><HandGrip h={H} tgt={bp} dz={0.3} /></FaceGroup> : null}
    <TurbulentFX p={[landW[0], TTOP5 + 0.05, landW[2]]} t={t - SLAMI} seed={4} count={12} kind="dust" o={landed ? 1 - seg(t, SLAMI + 0.6, SLAMI + 1.2) : 0} />
    <Poof p={[landW[0], TTOP5 + 0.2, landW[2]]} t={t} t0={SLAMI} s={0.7} color="#f2e3c8" />
    {slamming
      ? <Person p={CAPT5} h={H} look={captain} f={f} action="slam" actT={t - SLAM0} actDur={SLAMD} pose={face} />
      : <Person p={CAPT5} h={H} look={captain} f={f} action="talk" pose={{ ...face, armR: reach > 0 ? ikFromWorld(cp, CAPT5, H, [B[0] - 0.22, B[1] + 0.12, B[2]]) : undefined, armRK: reach, armL: t > 17.75 ? ikFromWorld(cp, CAPT5, H, [B[0] + 0.22, B[1] + 0.12, B[2]]) : undefined, armLK: seg(t, 17.75, 17.9) }} />}
    <Person p={ENG5} h={H} look={engineer} f={f} action="talk" pose={{ talking: t > 19.8, mood: t < 18.6 ? "smirk" : t < 19.6 ? "shock" : "smirk", lightDir: -1, hipHand: shrug > 0.05 ? undefined : "both", arms: shrug > 0.05 ? "shrug" : undefined, armK: shrug, flip: true, tilt: 0.03 }} />
  </>);
};

/* =================== S6 21.15 – 23.85  telegraph slammed to FULL AHEAD =================== */
const TEL: V3 = [-4.5, 0, -4.1], CAPT6: V3 = [-6.3, 0, -2.9];
const S6keys: Key[] = [{ t: 21.15, pos: [-2.2, 2.9, 1.0], look: [-4.3, 2.3, -4.0], fov: 48 }, { t: 23.9, pos: [-2.7, 2.7, -0.1], look: [-4.4, 2.2, -4.0], fov: 44 }];
const S6 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S6keys), k = seg(t, 22.9, 23.55, Easing.in(Easing.cubic)), over = t > 23.55 ? Math.sin((t - 23.55) * 26) * Math.exp(-(t - 23.55) * 8) * 0.06 : 0;
  const lever = -k - over, a = lever * (PI / 2) * (6 / 7), knob: V3 = [TEL[0] + Math.sin(-a) * 1.3, TEL[1] + 2.0 + Math.cos(-a) * 1.3, TEL[2] + 0.5];
  const grab = seg(t, 22.3, 22.85);
  return (<>
    <Cam t={t} keys={S6keys} shakes={[[23.55, 0.045]]} fovKick={[23.55]} />
    <Bridge t={t} mood="officeWarm" />
    <FlipCounter p={[-1.9, 3.2, -5.5]} s={0.62} t={t} t0={21.3} from={1} to={0} label={"HOURS TO\nSPEED TRIAL"} sub="NO TIME LEFT" head="BRIDGE" band="#e5483f" />
    <GlowS p={[TEL[0], TEL[1] + 2.0, TEL[2] + 0.6]} r={1.8} color="rgba(255,220,140,1)" o={t > 23.55 ? 0.8 * Math.exp(-(t - 23.55) * 3) : 0} />
    <Telegraph p={[TEL[0], TEL[1], TEL[2] + 0.001]} lever={lever} />
    <Person p={CAPT6} h={H} look={captain} f={f} action={grab > 0 ? "push" : "talk"} actStop={23.55} pose={{ actK: Math.max(0.01, grab), mood: t > 23.4 ? "grin" : "angry", talking: grab <= 0, lightDir: -1, armR: grab > 0 ? ikFromWorld(cp, CAPT6, H, [knob[0], knob[1] - 0.05, knob[2]]) : undefined, armRK: grab, armL: grab > 0 ? ikFromWorld(cp, CAPT6, H, [knob[0] - 0.12, knob[1] - 0.25, knob[2]]) : undefined, armLK: grab }} />
  </>);
};

/* =================== open-sea set (S7, S8, S9b, S14) =================== */
const OpenSea: React.FC<{ t: number; mood: MoodName; fn: (x: number, z: number) => number; flow?: number; cutZ?: number; x?: [number, number]; z?: [number, number]; o?: number; sky?: [number, number]; fog?: string; color?: string; nx?: number; nz?: number }> = ({ t, mood, fn, flow = 9, cutZ, x = [-70, 90], z = [-46, 46], o = 0.86, sky = [0.3, 0.42], fog, color = "#2b8fb5", nx = 150, nz = 84 }) => (<>
  <fog attach="fog" args={[fog ?? MOODS[mood].bg, 80, 300]} />
  <MoodLights mood={mood} />
  <MoodSky mood={mood} p={[20, 30, -220]} s={[600, 260]} body={sky} />
  {[[-60, 36, -190, 4], [50, 42, -200, 5], [130, 34, -185, 3.4], [-140, 40, -200, 4]].map(([cx, cy, cz, s], i) => <Cloud key={i} p={[cx, cy, cz]} s={s} color={mood === "stormRain" ? "#9aa6bc" : "#ffe4c8"} />)}
  <Sea x={x} z={cutZ !== undefined ? [z[0], cutZ] : z} nx={nx} nz={nz} fn={fn} t={t} flow={flow} o={o} color={color} floor={-16} cut={cutZ !== undefined} />
  {cutZ !== undefined ? <><WaterCut z={cutZ} x={[x[0] + 40, x[1]]} yb={-16} fn={fn} /><Box p={[20, -16.4, cutZ - 10]} s={[160, 0.8, 22]} color="#c9a46a" line={2} /></> : null}
</>);
const ShipFX: React.FC<{ t: number; kb: number; pitch?: number; s?: number; bulb?: number; pennant?: string; x?: number }> = ({ t, kb, pitch = 0, bulb = 1, pennant, x = 0 }) => (<>
  <Warship p={[x, Math.sin(t * 1.1) * 0.12, 0]} pitch={pitch + Math.sin(t * 0.9) * 0.004} roll={Math.sin(t * 0.7) * 0.01} bulb={bulb} radar={t * 2.2} t={t} pennant={pennant} />
  <TurbulentFX p={[x - 1.5, 11.0, 0]} t={t} seed={11} count={16} kind="smoke" size={0.75} riseSpeed={1.8} spread={0.8} maxLife={2.6} wind={-7} color="#70757f" o={0.9} />
  <Spray p={[x + SHIP.stem + 0.6, 0.6, 0]} t={t} k={kb} n={22} spread={[3, 7]} up={5.5} />
  {[-1, 1].map((sd) => <Spray key={sd} p={[x - 31, 0.2, sd * 3.4]} t={t + sd} k={0.8} n={8} spread={[-4, sd * 2]} up={2.6} seed={3 + sd} />)}
</>);

/* =================== S7 23.85 – 29.85  full throttle, bow wave rising =================== */
const S7keys: Key[] = [
  { t: 23.85, pos: [-26, 5.2, 31], look: [-3, 6.5, 0], fov: 50 },
  { t: 25.2, pos: [-7, 4.2, 28], look: [8, 6.2, 0], fov: 50 },
  { t: 27.5, pos: [15, 3.4, 23], look: [25, 4.6, 0], fov: 50 },
  { t: 29.9, pos: [47, 3.2, 17], look: [33, 3.2, 0], fov: 48 },
];
const S7 = ({ t }: Ctx) => {
  const kb = lerp(0.3, 1, seg(t, 27.6, 30.0, ease));
  return (<>
    <Cam t={t} keys={S7keys} fovKick={[25.08]} />
    <OpenSea t={t} mood="golden" fn={sea(t, { kb, kt: 0 })} />
    <ShipFX t={t} kb={kb} />
  </>);
};

/* =================== S8 29.85 – 34.1  the wall of water drags the ship back =================== */
const S8keys: Key[] = [{ t: 29.85, pos: [54, 1.8, 22], look: [32, 4.6, 0], fov: 50 }, { t: 34.1, pos: [50, 1.5, 19], look: [31, 4.4, 0], fov: 48 }];
const S8 = ({ t }: Ctx) => {
  const back = -1.8 * seg(t, 32.5, 34.0, ease), arrow = seg(t, 32.55, 32.95, Easing.out(Easing.back(1.6)));
  const fn = sea(t, { kb: 1, kt: 0, amp: 3.9 }, 0.2, back);
  return (<>
    <Cam t={t} keys={S8keys} />
    <OpenSea t={t} mood="stormRain" fn={fn} color="#2f7d9c" flow={6} />
    <ShipFX t={t} kb={1.25} pitch={0.025} x={back} />
    {arrow > 0.01 ? <group position={[40 + back, 9.0, 2.5]} scale={arrow}><Arrow3D p={[0, 0, 0]} rot={[0, 0, PI / 2]} L={5} color="#e5233a" depth={0.7} /></group> : null}
    {arrow > 0.01 ? <Callout to={[36 + back, 3.2, 2]} at={[42 + back, 13.6, 4]} text="DRAG" color="#ffc23a" s={1.8} k={seg(t, 32.75, 33.2)} /> : null}
  </>);
};

/* =================== S9a 34.1 – 36.4  the impossible (outside the bridge glass) =================== */
const CAPT9: V3 = [-1.2, 0, -3.3];
const S9a = ({ t, f }: Ctx) => {
  const keys: Key[] = [{ t: 34.1, pos: [-0.6, 3.5, -10.2], look: [-1.1, 2.75, -3.0], fov: 46 }, { t: 36.4, pos: [-0.8, 3.35, -9.2], look: [-1.2, 2.7, -3.0], fov: 44 }];
  const j0 = 34.86, jt = clamp((t - j0) / 0.38), air = t > j0 && t < j0 + 0.38 ? Math.sin(jt * PI) * 0.45 : 0, sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 : t < j0 + 0.38 ? 0.12 : -0.18 * Math.max(0, 1 - (t - j0 - 0.38) / 0.2);
  const back = Easing.out(Easing.quad)(jt) * 0.7;
  return (<>
    <Cam t={t} keys={keys} />
    <Bridge t={t} mood="dramatic" />
    <GlassPane p={[-1.5, 3.4, -6.5]} s={[2.76, 2.4]} t={t} drops={70} />
    <Box p={[-1.5, 2.1, -6.5]} s={[3.2, 0.2, 0.5]} color="#aeb6c0" line={2} />
    <Person p={[CAPT9[0], CAPT9[1] + air * 0, CAPT9[2] + back]} h={H} look={captain} f={f} action="talk" pose={{ talking: true, mood: t < j0 - 0.1 ? "focus" : "shock", lightDir: -1, arms: t > j0 ? "head" : "hold", armK: t > j0 ? seg(t, j0, j0 + 0.25) : 1, air: air / H, squash: sq, sweat: t > j0 ? 0.6 : 0 }} />
    {t < j0 ? <group position={[CAPT9[0], 3.05, CAPT9[2] + 0.4]}>{[-1, 1].map((sd) => <Cyl key={sd} p={[sd * 0.2, 0, 0]} rt={0.12} h={0.4} color="#2b2d36" rot={[PI / 2, 0, 0]} />)}</group> : null}
  </>);
};

/* =================== S9b 36.4 – 39.4  the bulb's trough cancels the wave =================== */
const S9bkeys: Key[] = [{ t: 36.4, pos: [45, 0.9, 17], look: [33, -0.6, 0], fov: 52 }, { t: 39.4, pos: [43, 0.6, 15], look: [32.5, -0.9, 0], fov: 50 }];
const S9b = ({ t }: Ctx) => {
  const kt = seg(t, 36.9, 38.62, Easing.inOut(Easing.quad)), fn = sea(t, { kb: 1, kt }, 0.14);
  return (<>
    <Cam t={t} keys={S9bkeys} />
    <OpenSea t={t} mood="golden" fn={fn} cutZ={6} flow={7} sky={[0.62, 0.4]} />
    <ShipFX t={t} kb={1 - kt} />
    <Shockwave p={[SHIP.stem + 2, 0.15, 0]} t={t} t0={38.57} r={7} rgb="230,250,255" rings={3} dust={false} streaks={0} />
    {Array.from({ length: 10 }, (_, i) => { const q = ((t * 0.6 + i * 0.1) % 1); return <Ball key={i} p={[30 + (i % 5) * 1.6, -4.2 + q * 3.6, 1.2 + (i % 3) * 0.6]} r={0.08 + (i % 3) * 0.04} color="#e8f8ff" ink={0.02} />; })}
  </>);
};

/* =================== tow-tank lab (S10, S11) =================== */
const TK = { stand: 1.0, L: 26, D: 3.2, Hh: 3.0, level: 2.3, s: 0.17 };
const WL = TK.stand + TK.level; // tank water level (world y)
const RAIL_Y = TK.stand + TK.Hh + 1.6;
const tankFn = (t: number, xm: number, o: Parameters<typeof bowWaves>[2]) => (x: number, z: number) => swell(x, z, t, 0.025) + bowWaves(x - (xm + SHIP.stem * TK.s), z, { s: TK.s, t, ...o });
const Lab: React.FC<{ t: number; xm: number; fn: (x: number, z: number) => number; bulb: number }> = ({ t, xm, fn, bulb }) => (<>
  <MoodLights mood="officeWarm" />
  <Box p={[0, -0.1, 0]} s={[60, 0.2, 30]} color="#cfd5de" line={0} />
  <SPlane k="labfloor" p={[0, 0.003, 0]} s={[60, 30]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#d7dce4"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "rgba(60,70,90,.22)"; c.lineWidth = 2; for (let x = 0; x < W; x += W / 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.stroke(); } for (let y = 0; y < Hh; y += Hh / 15) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = "rgba(255,210,58,.9)"; c.fillRect(0, Hh * 0.62, W, Hh * 0.012); }} />
  <Box p={[0, 6, -5.5]} s={[60, 12, 0.3]} color="#3f6f8a" line={2} />
  <Box p={[0, 1.2, -5.3]} s={[60, 2.4, 0.2]} color="#2f566e" line={2} />
  <BlueprintPoster p={[-11, 6.2, -5.3]} s={[3.4, 2.3]} title="HULL 27 · BULB TEST" />
  <BlueprintPoster p={[11.5, 6.6, -5.3]} s={[3.0, 2.1]} title="WAVE TRAIN STUDY" />
  {[-9, 0, 9].map((x) => <ShopLight key={x} p={[x, 10.2, 0]} w={3} />)}
  <TowTank p={[0, TK.stand, 0]} L={TK.L} D={TK.D} Hh={TK.Hh} level={TK.level} />
  <Sea x={[-TK.L / 2, TK.L / 2]} z={[-TK.D / 2, TK.D / 2]} y={WL} nx={170} nz={14} fn={fn} t={t} flow={0} color="#3aa6cf" foamAt={0.16} tile={1.6} floor={false} far={false} o={0.8} />
  <WaterCut z={TK.D / 2} x={[-TK.L / 2, TK.L / 2]} y={WL} yb={TK.stand + 0.03} fn={fn} n={220} top="#7fd2ee" deep="#2a7fae" o={0.48} line={2.4} />
  <mesh position={[0, TK.stand + TK.Hh / 2, TK.D / 2 + 0.03]} userData={{ noInk: true }}><planeGeometry args={[TK.L, TK.Hh]} /><meshBasicMaterial color="#cfefff" transparent opacity={0.1} depthWrite={false} /></mesh>
  <Warship p={[xm, WL + Math.sin(t * 2.6) * 0.01, 0]} s={TK.s} bulb={bulb} radar={t * 3} t={t} />
  <Carriage p={[xm + 1.2, RAIL_Y - 0.1, 0]} D={TK.D} drop={RAIL_Y - 0.4 - (WL + 5.2 * TK.s)} />
  <Monitor p={[14.5, 1.1, -3.6]} s={1.3} screen="#0b2a3a" />
  <Workbench p={[16, 0, -4]} w={4} />
  <CableSpool p={[-15.5, 0.7, -3.2]} />
  <Plant p={[-17.5, 0, -4.4]} s={1.2} />
  <OilDrum p={[18.5, 0, 1.5]} color="#2f6bff" />
  <FireExtinguisher p={[-14, 0, -5.2]} />
</>);

/* =================== S10 39.4 – 43.85  sharp bow steals energy =================== */
const ENG10: V3 = [-4.9, 0, 3.6];
const S10keys: Key[] = [{ t: 39.4, pos: [-4.2, 6.2, 15.5], look: [-3.8, 4.2, 0], fov: 52 }, { t: 43.9, pos: [-2.6, 5.9, 14.2], look: [-2.4, 4.3, 0], fov: 50 }];
const S10 = ({ t, f }: Ctx) => {
  const xm = lerp(-8.5, -3.0, easeInOutCubic((t - 39.4) / 4.5)), stem = xm + SHIP.stem * TK.s, fn = tankFn(t, xm, { kb: 1, kt: 0, amp: 4.2 });
  const drain = seg(t, 42.35, 43.6);
  return (<>
    <Cam t={t} keys={S10keys} />
    <Lab t={t} xm={xm} fn={fn} bulb={0} />
    <FlipCounter p={[-2.4, 8.2, -5.2]} s={1.25} t={t} t0={42.4} from={100} to={61} digits={3} label={"MODEL\nENERGY"} sub="% LEFT" head="TOW TANK 1" band="#e5483f" />
    {drain > 0 && drain < 1 ? Array.from({ length: 8 }, (_, i) => { const q = ((t * 1.6 + i / 8) % 1); return <GlowS key={i} p={[lerp(xm - 1, stem + 0.3, q), WL + 0.6 + Math.sin(q * PI) * 0.8, 0.4]} r={0.32} color="rgba(255,214,60,1)" o={0.9 * Math.sin(q * PI)} />; }) : null}
    <Callout to={[stem + 0.2, WL + 0.6, TK.D / 2]} at={[stem + 2.4, WL + 2.6, TK.D / 2 + 0.6]} text="BOW WAVE" color="#ff8a3a" s={1.1} k={seg(t, 40.7, 41.2)} />
    <Person p={ENG10} h={H} look={engineer} f={f} action="talk" pose={{ mood: "smile", talking: true, gesture: 0.8, lightDir: -1, armR: t > 40.6 && t < 42.2 ? [0.42, 0.62] : undefined, armRK: seg(t, 40.6, 40.9) * (1 - seg(t, 41.9, 42.2)) }} />
  </>);
};

/* =================== S11 43.85 – 52.55  bulb wave collides + cancels =================== */
const S11 = ({ t }: Ctx) => {
  const xm = lerp(-6.0, -3.6, easeInOutCubic((t - 43.85) / 8.75)), stem = xm + SHIP.stem * TK.s;
  const kt = seg(t, 45.5, 46.6, Easing.out(Easing.cubic)), off = lerp(3.2, 0, seg(t, 48.7, 50.4, Easing.inOut(Easing.cubic)));
  const fn = tankFn(t, xm, { kb: 1, kt, trough: off, amp: 4.2 });
  const lines = 1 - seg(t, 51.4, 52.1);
  const comp = (sign: number, k: number, o: number) => Array.from({ length: 80 }, (_, i) => { const x = stem - 3 + i * 0.1, dx = x - stem - 0.9 * TK.s - o * TK.s; return [x, WL + 0.03 + sign * k * 4.2 * TK.s * Math.exp(-Math.pow(dx / (2.5 * TK.s), 2)) * 1.0, TK.D / 2 + 0.06] as V3; });
  const keys: Key[] = [
    { t: 43.85, pos: [stem + 0.2, 3.75, 6.8], look: [stem + 0.1, 3.0, 0.4], fov: 40 },
    { t: 47.6, pos: [stem + 0.9, 3.8, 7.0], look: [stem + 0.7, 3.05, 0.4], fov: 40 },
    { t: 50.6, pos: [stem + 0.6, 3.85, 7.0], look: [stem + 0.4, 3.05, 0.4], fov: 40 },
    { t: 52.6, pos: [stem - 0.6, 5.1, 9.6], look: [stem - 1.0, 3.4, 0], fov: 48 },
  ];
  return (<>
    <Cam t={t} keys={keys} />
    <Lab t={t} xm={xm} fn={fn} bulb={1} />
    {lines > 0.02 ? <LiveLine pts={comp(1, 1, 0)} color="#ff8a1a" line={5} o={lines} /> : null}
    {lines > 0.02 && kt > 0.02 ? <LiveLine pts={comp(-1, kt, off)} color="#2f6bff" line={5} o={lines} /> : null}
    <SPlane k="lblBow" p={[stem + 0.1, WL + 1.02, TK.D / 2 + 0.08]} s={[1.3, 0.3]} px={[520, 120]} o={lines} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 12; c.strokeStyle = "#1e1714"; c.strokeText("BOW WAVE", W / 2, Hh / 2 + 3); c.fillStyle = "#ff9a3a"; c.fillText("BOW WAVE", W / 2, Hh / 2 + 3); }} />
    {kt > 0.05 ? <SPlane k="lblBulb" p={[stem + 1.25 + off * TK.s, WL - 0.5, TK.D / 2 + 0.08]} s={[1.3, 0.3]} px={[520, 120]} o={lines * kt} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 12; c.strokeStyle = "#1e1714"; c.strokeText("BULB WAVE", W / 2, Hh / 2 + 3); c.fillStyle = "#6fb4ff"; c.fillText("BULB WAVE", W / 2, Hh / 2 + 3); }} /> : null}
    <Shockwave p={[stem + 0.2, WL + 0.02, 0]} t={t} t0={50.2} r={1.6} rgb="255,255,255" rings={2} dust={false} streaks={0} />
  </>);
};

/* =================== S12 52.55 – 55.45  engine room: fuel burn -15 % =================== */
const ENG12: V3 = [1.25, 0, 1.2];
const S12 = ({ t, f }: Ctx) => {
  const keys: Key[] = [{ t: 52.55, pos: [0.8, 2.4, 10.4], look: [0.4, 3.6, 0], fov: 50 }, { t: 55.5, pos: [0.4, 3.0, 8.8], look: [0.1, 3.7, 0], fov: 50 }];
  const cp = camPos(t, keys); void cp;
  return (<>
    <Cam t={t} keys={keys} fovKick={[54.15]} />
    <MoodLights mood="dramatic" />
    <pointLight position={[0, 6, 4]} color="#ffd9a0" intensity={3} distance={18} />
    <Box p={[0, -0.1, 0]} s={[30, 0.2, 20]} color="#3a4048" line={0} />
    <SPlane k="grating" p={[0, 0.005, 1]} s={[24, 12]} rot={[-PI / 2, 0, 0]} draw={(c, W, Hh) => { c.fillStyle = "#4a515b"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "rgba(15,18,22,.5)"; c.lineWidth = 2; for (let x = 0; x < W; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.stroke(); } }} />
    <Box p={[0, 5, -3.5]} s={[30, 10, 0.3]} color="#2f6a5a" line={2} />
    {[1.2, 2.6, 8.6, 9.4].map((y, i) => <Cyl key={i} p={[0, y, -2.9 + (i % 2) * 0.4]} rt={0.28 - (i % 2) * 0.08} h={30} color={["#d8342c", "#ffc23a", "#c9ced8", "#2fae5a"][i]} rot={[0, 0, PI / 2]} />)}
    {[-7, -4.5, 5, 7.5].map((x, i) => <group key={i}><Cyl p={[x, 5, -2.8]} rt={0.24} h={10} color="#8a96a8" /><Ring p={[x, 4, -2.45]} r={0.42} tube={0.07} color="#e5233a" /><Gauge p={[x, 6.3, -2.5]} r={0.38} val={0.3 + i * 0.17} /></group>)}
    {[-1, 1].map((sd) => <RBox key={sd} p={[sd * 8.5, 1.6, 0]} s={[4.4, 3.2, 3.6]} r={0.3} color="#5a7d8a" crease={25} />)}
    {[-1, 1].map((sd) => <Cyl key={sd} p={[sd * 8.5, 3.5, 0]} rt={0.5} h={0.6} color="#c9ced8" />)}
    <FlipCounter p={[-0.7, 4.6, -3.1]} s={1.2} t={t} t0={52.9} from={100} to={85} digits={3} step dur={0.085} label={"FUEL\nBURN"} sub="% OF NORMAL" head="ENGINE ROOM" band="#1f7a4a" />
    <GlowS p={[-0.7, 4.6, -2.6]} r={3.4} color="rgba(120,255,170,1)" o={0.18 + 0.25 * seg(t, 54.1, 54.4) * (1 - seg(t, 54.6, 55.3))} />
    <Person p={ENG12} h={H} look={engineer} f={f} action="talk" pose={{ talking: true, mood: t > 54.1 ? "beam" : "smirk", lightDir: -1, hipHand: "both", stance: "wide", flip: true, squash: t > 54.15 && t < 54.4 ? 0.05 : 0 }} />
    <ShopLight p={[0, 9.0, 0]} w={3} />
  </>);
};

/* =================== S13 55.45 – 57.75  sheepish captain at sunset =================== */
const CAPT13: V3 = [-1.0, 0, -2.4];
const S13 = ({ t, f }: Ctx) => {
  const keys: Key[] = [{ t: 55.45, pos: [-0.2, 3.3, 7.6], look: [-0.6, 2.7, -2.0], fov: 46 }, { t: 57.8, pos: [-0.4, 3.0, 6.4], look: [-0.8, 2.6, -2.0], fov: 46 }];
  const cp = camPos(t, keys), capW: V3 = [CAPT13[0] + 0.15, 1.75, CAPT13[2] + 0.3];
  return (<>
    <Cam t={t} keys={keys} />
    <Bridge t={t} mood="golden" sky={[0.5, 0.36]} />
    <FlipCounter p={[1.25, 4.0, -5.4]} s={0.58} t={t} t0={56.1} from={31} to={38} step dur={0.16} label={"SHIP\nSPEED"} sub="KNOTS" head="TRIAL RUN" band="#1d2b55" />
    <Person p={CAPT13} h={H} look={captainBare} f={f} action="talk" pose={{ talking: true, mood: t < 56.9 ? "gulp" : "sad", lightDir: -1, hunch: 0.25, armR: ikFromWorld(cp, CAPT13, H, [capW[0] + 0.3, capW[1], capW[2]]), armL: ikFromWorld(cp, CAPT13, H, [capW[0] - 0.3, capW[1], capW[2]]), sweat: 0.4, lookX: 0.4 }} />
    <group position={capW} rotation={[0.35, 0, 0.25]} scale={0.72}><Cyl p={[0, 0, 0]} rt={0.6} rb={0.64} h={0.45} color="#f6f6f2" /><Box p={[0, -0.2, 0.5]} s={[0.9, 0.06, 0.5]} color="#15151c" line={1.5} /><Box p={[0, 0.0, 0.62]} s={[0.6, 0.16, 0.04]} color="#ffc23a" line={1} /></group>
  </>);
};

/* =================== S14 57.75 – end  fastest ship in the navy =================== */
const S14keys: Key[] = [
  { t: 57.75, pos: [64, 16, 52], look: [6, 4, -10], fov: 52 },
  { t: 59.1, pos: [52, 5.5, 26], look: [26, 2.5, -2], fov: 52 },
  { t: 60.4, pos: [44.5, 0.75, 12.5], look: [33.5, -0.9, 0], fov: 52 },
];
const S14 = ({ t }: Ctx) => {
  const fn = sea(t, { kb: 1, kt: 1 }, 0.14);
  return (<>
    <Cam t={t} keys={S14keys} />
    <OpenSea t={t} mood="golden" fn={fn} o={0.72} sky={[0.42, 0.33]} flow={10} />
    <ShipFX t={t} kb={0.15} pennant="#ffc23a" />
    {[[-24, -30, 33], [-70, -36, 35], [-118, -30, 41]].map(([x0, z, num], i) => { const x = x0 + 30 - 32 * easeInOutCubic((t - 57.75) / 2.65); return <group key={i}><Warship p={[x, Math.sin(t + i) * 0.1, z]} s={0.9} num={String(num)} grey="#6f8fbf" simple={i > 0} radar={t * 2 + i} /><TurbulentFX p={[x - 1.4, 10.0, z]} t={t + i} seed={20 + i} count={10} kind="smoke" size={0.65} riseSpeed={1.6} spread={0.7} maxLife={2.4} wind={-3} color="#7a7f88" o={0.85} /></group>; })}
    <GlowS p={[SHIP.bulb.x + 0.5, SHIP.bulb.y + 0.4, 2.2]} r={2.4} color="rgba(255,226,140,1)" o={0.45 * seg(t, 59.6, 60.2)} />
  </>);
};

/* =================== root =================== */
export const BulbousBow: React.FC = () => {
  setStyleV10();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <BrandFonts>
        <Scene first start={0} end={3.9} bg="#141a46" mood="nightMoon">{(c) => <S1 {...c} />}</Scene>
        <Scene start={3.9} end={6.45} trans="whip" bg="#141a46" mood="nightMoon">{(c) => <S2 {...c} />}</Scene>
        <Scene start={6.45} end={13.38} bg="#ffb46a" mood="golden">{(c) => <S3 {...c} />}</Scene>
        <Scene start={13.38} end={16.25} trans="zoom" bg="#3a3440" mood="officeWarm">{(c) => <S4 {...c} />}</Scene>
        <Scene start={16.25} end={21.15} bg="#1c1424" mood="dramatic">{(c) => <S5 {...c} />}</Scene>
        <Scene start={21.15} end={23.85} trans="whip" bg="#f3dcc0" mood="officeWarm">{(c) => <S6 {...c} />}</Scene>
        <Scene start={23.85} end={29.85} trans="flash" bg="#ffb46a" mood="golden">{(c) => <S7 {...c} />}</Scene>
        <Scene start={29.85} end={34.1} bg="#3d4a63" mood="stormRain">{(c) => <S8 {...c} />}</Scene>
        <Scene start={34.1} end={36.4} trans="whip" bg="#1c1424" mood="dramatic">{(c) => <S9a {...c} />}</Scene>
        <Scene start={36.4} end={39.4} trans="iris" bg="#ffb46a" mood="golden">{(c) => <S9b {...c} />}</Scene>
        <Scene start={39.4} end={43.85} trans="zoom" bg="#f3dcc0" mood="officeWarm">{(c) => <S10 {...c} />}</Scene>
        <Scene start={43.85} end={52.55} bg="#f3dcc0" mood="officeWarm">{(c) => <S11 {...c} />}</Scene>
        <Scene start={52.55} end={55.45} trans="whip" bg="#1c1424" mood="dramatic">{(c) => <S12 {...c} />}</Scene>
        <Scene start={55.45} end={57.75} bg="#ffb46a" mood="golden">{(c) => <S13 {...c} />}</Scene>
        <Scene start={57.75} end={60.4} trans="flash" bg="#ffb46a" mood="golden">{(c) => <S14 {...c} />}</Scene>
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
void THREE; void LightShafts; void Spark; void SmokePuffs;
