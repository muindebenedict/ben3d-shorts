// "The captain who flooded his own ship" — 14 scenes, 9:16 720x1280 30fps, 77.13 s voiceover (trimmed).
// S1  hook: macro of the captain slamming the FLOOD VALVES lever -> cut: starboard pump room, sea valves burst open.
// S2  flash-forward dawn: lifeboats full of survivors, the ship floating flat behind them.
// S3  storm: port-quarter crane down through the sea cut-away, the hull rips open on a rock (impact crack + Callout LEFT SIDE).
// S4  port hold: freezing jet through the breach, deckhand knocked back, the whole hold rolls to the left (world-fixed camera).
// S5  bridge: first officer sprints in from the rainy wing door, screams for the lifeboats; captain's raised hand freezes everyone.
// S6  low-angle captain: "open the valves on the right side" with the DAMAGE CONTROL board.
// S7  officer disbelief -> rage peak (faceTint + steam), clinometer shows the list.
// S8  captain slams the lever (side view) -> high-angle pump room flooding (callback to the hook).
// S9  night hull exterior: crew braced behind portholes as the ship sinks lower into the waves.
// S10 clinometer macro: needle stops, sweeps back to 0 -> pull back to a level bridge under the moon.
// S11 explainer: transverse cut-away model in the sea: one side floods -> lever -> capsize; rewind; counter-flood -> balanced.
// S12 boat deck (high angle): level deck, everyone in life vests boards a lifeboat, it lowers away.
// S13a what-if: dark ocean, the dry ship capsizes. S13b dawn: crane up from the captain over a ring of full lifeboats.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface } from "../style/toon";
import { Look, Pose, setPuppetStyle, Mood } from "../style/puppet";
import { Person, V3, PERSON_H, seg, lerp, clamp, MoodLights, MoodGrade, MoodSky, MoodName, MOODS, moodTint, Rain, Embers } from "../style/kit";
import { Cam, Key, camAt, FaceGroup, hand, Arrow3D, Callout, GlassPane, MonitorHUD, ImpactCrack, Mug } from "../style/extra";
import { SPlane, GlowS, HandGrip, Spark, Ring, Cloud } from "../style/extra2";
import { Sea, SeaCut, Ship, Clinometer, BigLever, DamageBoard, Helm, Telegraph, ValveWheel, WaterJet, Rock, Bubbles, Bolt, Lifeboat, Davit, Porthole, HoledWall, Waves, FERRY, seaH, seaPose, compFill, InkLine, Outline } from "../style/sea";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris" | "cut";
const W8 = "#1e1714";

/* ---------- scene wrapper: transitions + v8 mood grade (+ lightning / impact flashes) ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood: MoodName; flashAt?: number[]; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, mood, flashAt = [], children }) => {
  const lead = first || trans === "cut" ? 0 : LEAD, from = Math.round(start * FPS) - lead, dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first || trans === "cut"} trans={trans} bg={bg} mood={mood} flashAt={flashAt} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; mood: MoodName; flashAt: number[]; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, mood, flashAt, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  const fl = flashAt.reduce((m, ft) => Math.max(m, t >= ft ? Math.exp(-(t - ft) * 9) : 0), 0);
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 600 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      <MoodGrade mood={mood} t={t} flash={fl} />
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- helpers ---------- */
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
// world point -> IK hand target (puppet-height units) for a billboard at p seen from cam
const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
const camPos = (t: number, keys: Key[]) => camAt(t, keys).pos as V3;
const ease = Easing.inOut(Easing.cubic), eo = Easing.out(Easing.cubic), ei = Easing.in(Easing.quad);
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = W8; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
const jump = (t: number, t0: number, d = 0.36, hgt = 0.5) => { const u = clamp((t - t0) / d); const air = t > t0 && t < t0 + d ? Math.sin(u * PI) * hgt : 0; const land = t >= t0 + d ? Math.max(0, 1 - (t - t0 - d) / 0.2) : 0; const sq = t < t0 - 0.12 ? 0 : t < t0 ? -0.15 * clamp((t - t0 + 0.12) / 0.12) : t < t0 + d ? 0.12 : -0.2 * land; return { air, sq, u }; };
// a listing deck: puppets stay world-vertical -> in the ship-fixed camera they lean "uphill" (toward starboard) by the list angle
const listTilt = (listDeg: number, flip = false) => (flip ? -1 : 1) * listDeg * PI / 180 * 0.85;
const blink = (t: number, frozen: boolean) => !frozen;

/* ---------- cast ---------- */
const captain: Look = { skin: "", body: "#1c2a4a", outfit: "reefer", shirt: "#ffffff", tie: "#15151d", hat: "#f7f7f2", hatStyle: "peaked", hatBand: "#15151d", hatBraid: "#f1c24a", hair: "grey", beard: "#ecebe6", beardStyle: "full", rankStripes: 4 };
const capVest: Look = { ...captain, lifevest: "#ff6a1a" };
const officer: Look = { skin: "", body: "#ffc928", outfit: "slicker", hair: "short", hairColor: "#3b2416", torso: "bean" };
const helmsman: Look = { skin: "", body: "#2b3f6e", outfit: "sweater", neck: "crew", shirt: "#f4f4f4", hair: "buzz", hairColor: "#2a1a12", torso: "bean" };
const radioOp: Look = { skin: "", body: "#3a5a8a", outfit: "zipshirt", shirt: "#1a2540", hair: "bob", hairColor: "#1a1010", lashes: true, headset: "#1b1b2a" };
const deckhand: Look = { skin: "", body: "#ff7a29", outfit: "jumpsuit", torso: "bean", hat: "#c8102e", hatStyle: "dome", hair: "short", hairColor: "#2a1a12" };
const vests: Look[] = [
  { skin: "", body: "#2b3f6e", outfit: "sweater", hair: "short", hairColor: "#1a1010", lifevest: "#ff6a1a" },
  { skin: "", body: "#c8102e", outfit: "hoodie", hair: "long", hairColor: "#5a3420", lashes: true, lifevest: "#ff6a1a" },
  { skin: "", body: "#2f8c5a", outfit: "shirt", hair: "curly", hairColor: "#2a1a12", glasses: "round", lifevest: "#ff6a1a" },
  { skin: "", body: "#7c4dff", outfit: "blazer", shirt: "#fff", hair: "bob", hairColor: "#1a1010", lashes: true, lifevest: "#ff6a1a" },
  { skin: "", body: "#ff7a29", outfit: "jumpsuit", torso: "bean", hat: "#c8102e", hatStyle: "dome", hair: "short", lifevest: "#ffc23a" },
  { skin: "", body: "#4a5d7e", outfit: "tee", hair: "grey", beard: "#b9bcc6", beardStyle: "short", lifevest: "#ff6a1a" },
  { skin: "", body: "#ff4fa0", outfit: "sweater", hair: "pony", hairColor: "#c47a2a", lashes: true, lifevest: "#ff6a1a" },
  { skin: "", body: "#22a867", outfit: "hoodie", hair: "messy", hairColor: "#1a1010", lifevest: "#ff6a1a" },
  { skin: "", body: "#3a5a8a", outfit: "zipshirt", shirt: "#1a2540", hair: "bun", hairColor: "#b9bcc6", lashes: true, glasses: "round", lifevest: "#ff6a1a" },
];
const STORM: Waves = { amp: 1.9, len: 30, speed: 1.1 };
const CALM: Waves = { amp: 0.35, len: 16, speed: 0.6 };
const NIGHT: Waves = { amp: 0.9, len: 20, speed: 0.9 };

/* ====================================================================================================
   SETS
   ==================================================================================================== */
// rain streak sprites on a window: drawn once
const stormOutside = (k: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1a2236"); g.addColorStop(0.5, "#3a4a68"); g.addColorStop(1, "#5a6a88"); c.fillStyle = g; c.fillRect(0, 0, W, H); void k; };

// BRIDGE (ship frame; camera looks -z, port = screen-left). list = degrees to port (outside world + gauges + lamps follow it)
const Bridge: React.FC<{ t: number; list: number; mood: MoodName; waves?: Waves; door?: number; lever?: number; leverS?: number; cover?: number; lamp?: number; board?: [number, number]; boardT?: number; valveOn?: number; frost?: number; moonOut?: number; clinoShake?: number; flash?: number; rain?: number }> =
  ({ t, list, mood, waves = STORM, door = 0, lever = 0, leverS = 0.55, cover = 0, lamp = 0, board = [1, 0], valveOn = 0, frost = 0, moonOut = 0, clinoShake = 0, flash = 0, rain = 1 }) => {
  const r = list * PI / 180, M = mood;
  const wall = moodTint("#d9d4c6", M, 0.3), wall2 = moodTint("#bfb8a6", M, 0.3), panel = moodTint("#3a4560", M, 0.2);
  const winX = [-7.2, -4.3, -1.45, 1.45, 4.3, 7.2], wy0 = 2.35, wy1 = 4.75, ZW = -5;
  return (<>
    {/* outside world, rotated by -list about the forward axis (horizon tilts in the ship-fixed view) */}
    <group position={[0, 3.5, 0]} rotation={[0, 0, -r]}><group position={[0, -3.5, 0]}>
      <MoodSky mood={M} p={[0, 30, -260]} s={[700, 260]} body={[0.62, 0.68]} />
      {moonOut > 0 ? <GlowS p={[60, 70, -250]} r={60 * moonOut} color="rgba(190,210,255,1)" o={0.5 * moonOut} /> : null}
      <Sea t={t} W={waves} x={[-260, 260]} z={[-300, -12]} focus={[0, -40]} n={[60, 50]} y={-16} deep={M === "nightMoon" ? "#0e1d44" : "#16304e"} crest={M === "nightMoon" ? "#3a5ea8" : "#4a7aa0"} />
      {rain > 0 ? <Rain t={t} c={[0, -10, -30]} area={[90, 50, 30]} sheets={2} o={0.35 * rain} scale={2.2} /> : null}
      {flash > 0 ? <Bolt p={[-40, 30, -200]} s={[30, 110]} o={flash} seed={3} /> : null}
    </group></group>
    {/* floor + walls */}
    <Surface p={[0, 0, 0]} s={[20, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#4a5a58", M, 0.25)} b={moodTint("#435250", M, 0.25)} unit={1.4} />
    <Box p={[0, wy0 / 2, ZW]} s={[19, wy0, 0.4]} color={panel} line={3} />
    <Box p={[0, (wy1 + 7.5) / 2, ZW]} s={[19, 7.5 - wy1, 0.4]} color={wall} line={3} />
    {winX.map((x, i) => <Box key={i} p={[x, (wy0 + wy1) / 2, ZW]} s={[0.36, wy1 - wy0, 0.5]} color={wall2} line={3} />)}
    {winX.slice(0, -1).map((x, i) => <GlassPane key={"g" + i} p={[(x + winX[i + 1]) / 2, (wy0 + wy1) / 2, ZW + 0.05]} s={[winX[i + 1] - x - 0.36, wy1 - wy0]} t={t} drops={rain > 0 ? 40 : 0} tint="rgba(150,190,240,.08)" />)}
    {/* frost creeping in from the window corners ("freeze") */}
    {frost > 0 ? winX.slice(0, -1).map((x, i) => <SPlane key={"fr" + i} k="frost81" p={[(x + winX[i + 1]) / 2, (wy0 + wy1) / 2, ZW + 0.09]} s={[winX[i + 1] - x - 0.36, wy1 - wy0]} px={[256, 220]} o={frost} draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]]) { const g = c.createRadialGradient(cx, cy, 2, cx, cy, W * 0.42); g.addColorStop(0, "rgba(235,248,255,.95)"); g.addColorStop(1, "rgba(235,248,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); } c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; for (let k = 0; k < 40; k++) { const cx = k % 2 ? W : 0, cy = k % 4 < 2 ? 0 : H, a = (k * 0.7) % (PI / 2), L = 20 + (k * 13) % 50; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + (cx ? -1 : 1) * Math.cos(a) * L, cy + (cy ? -1 : 1) * Math.sin(a) * L); c.stroke(); } }} />) : null}
    {/* side walls: port (left) solid with chart + life ring, starboard (right) with the wing door */}
    <Box p={[-9.4, 3.75, 0]} s={[0.4, 7.5, 12]} color={wall} line={3} />
    <group position={[9.4, 0, 0]}>
      <Box p={[0, 3.75, -3.6]} s={[0.4, 7.5, 3.0]} color={wall} line={3} /><Box p={[0, 3.75, 3.4]} s={[0.4, 7.5, 5.2]} color={wall} line={3} /><Box p={[0, 6.0, -0.65]} s={[0.4, 3.0, 2.9]} color={wall} line={3} />
      {/* doorway (z -2.1 .. 0.8, h 4.5): outside = rain + deck light; the leaf swings inward (away from the officer coming in) */}
      <SPlane k="wingout" p={[0.6, 2.25, -0.65]} rot={[0, -PI / 2, 0]} s={[2.9, 4.5]} px={[120, 180]} draw={stormOutside("w")} />
      <group position={[-0.1, 0, 0.8]} rotation={[0, -door * 1.6, 0]}><Box p={[0, 2.25, -1.45]} s={[0.16, 4.5, 2.9]} color="#e9edf5" line={3} /><Ball p={[-0.2, 2.2, -2.5]} r={0.12} color="#c9ced8" ink={0.02} /><Porthole p={[-0.1, 3.2, -1.45]} r={0.45} rot={[0, -PI / 2, 0]} /></group>
    </group>
    {/* forward console with radar + screens + switches */}
    <Box p={[0, 0.6, ZW + 0.9]} s={[17, 1.2, 1.4]} color={moodTint("#5a6478", M, 0.2)} line={3} />
    <Box p={[0, 1.28, ZW + 0.75]} s={[17, 0.16, 1.7]} rot={[0.25, 0, 0]} color={moodTint("#3a4256", M, 0.2)} line={3} />
    <MonitorHUD p={[-3.0, 1.75, ZW + 0.5]} rot={[-0.25, 0.08, 0]} s={[1.5, 0.95]} t={t} kind="rec" frame="monitor" stand={false} label="RADAR" feed={(c, W, H, tt) => { c.fillStyle = "#04140c"; c.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2, R = H * 0.46; c.strokeStyle = "rgba(60,255,140,.45)"; c.lineWidth = 2; for (const k of [0.33, 0.66, 1]) { c.beginPath(); c.arc(cx, cy, R * k, 0, 7); c.stroke(); } const a = tt * 2.4; const g = c.createConicGradient(a, cx, cy); g.addColorStop(0, "rgba(60,255,140,.7)"); g.addColorStop(0.15, "rgba(60,255,140,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); c.fillStyle = "#7dffb0"; c.beginPath(); c.arc(cx - R * 0.42, cy + R * 0.2, 5, 0, 7); c.fill(); }} />
    <MonitorHUD p={[3.4, 1.75, ZW + 0.5]} rot={[-0.25, -0.08, 0]} s={[1.5, 0.95]} t={t} kind="rec" frame="monitor" stand={false} label="ENGINE" feed={(c, W, H) => { c.fillStyle = "#0c1830"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffcc33"; for (let i = 0; i < 6; i++) c.fillRect(20 + i * (W - 40) / 6, H - 20 - ((i * 37) % 60) - 30, (W - 40) / 6 - 10, ((i * 37) % 60) + 30); }} />
    {[-6.5, -5.6, -0.8, 0.2, 5.8, 6.6].map((x, i) => <Box key={"sw" + i} p={[x, 1.42, ZW + 0.6]} s={[0.3, 0.12, 0.3]} color={["#e5233a", "#2fd46a", "#ffc23a"][i % 3]} line={2} />)}
    <BigLever p={[6.8, 2.05, ZW + 0.95]} s={leverS} k={lever} cover={cover} lamp={lamp} />
    <Helm p={[0, 1.9, -2.6]} r={0.85} spin={Math.sin(t * 0.7) * 0.15} />
    <Telegraph p={[2.6, 0, -3.0]} />
    {/* devices on the walls / pillars */}
    <Clinometer p={[-4.3, 5.75, ZW + 0.26]} s={0.8} list={list} shake={clinoShake} t={t} />
    <DamageBoard p={[4.3, 5.85, ZW + 0.26]} s={0.62} port={board[0]} stbd={board[1]} t={t} valveOn={valveOn} />
    <SPlane k="bridgesign" p={[0, 6.6, ZW + 0.23]} s={[3.2, 0.5]} px={[320, 50]} draw={label("MV AURORA · BRIDGE", "#1f3561", "#f4f1e8", 26, false)} />
    {/* hanging lamp: hangs world-down => swings toward port by the list */}
    <group position={[0, 7.5, -1.2]} rotation={[0, 0, -r]}><Cyl p={[0, -0.6, 0]} rt={0.02} h={1.2} color={W8} line={0} /><Cyl p={[0, -1.35, 0]} rt={0.18} rb={0.5} h={0.35} color="#2f6b5a" line={2} /><GlowS p={[0, -1.6, 0]} r={1.2} color="rgba(255,226,170,1)" o={0.5} /></group>
    {/* back of the room: chart table, life ring, extinguisher, bell, coffee mug */}
    <Box p={[-6.6, 1.0, 3.2]} s={[3.4, 0.2, 2.0]} color="#8a5a32" line={3} /><Box p={[-6.6, 0.5, 3.2]} s={[3.2, 0.9, 1.8]} color="#6a4026" line={3} />
    <SPlane k="chart81" p={[-6.6, 1.12, 3.2]} rot={[-PI / 2, 0, 0.1]} s={[2.6, 1.6]} px={[260, 160]} draw={(c, W, H) => { c.fillStyle = "#e9e2c4"; c.fillRect(0, 0, W, H); c.strokeStyle = "#7aa0c8"; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, i * 20); c.lineTo(W, i * 20); c.stroke(); } c.fillStyle = "#c9b98a"; c.beginPath(); c.moveTo(0, 0); c.lineTo(90, 0); c.quadraticCurveTo(60, 70, 0, 110); c.fill(); c.strokeStyle = "#c8102e"; c.lineWidth = 4; c.beginPath(); c.moveTo(40, 150); c.lineTo(200, 40); c.stroke(); }} />
    <group position={[-9.15, 4.2, 2.4]} rotation={[0, PI / 2, 0]}><Ring p={[0, 0, 0]} r={0.6} tube={0.2} color="#ff6a1a" />{[0, 1, 2, 3].map((i) => <Box key={i} p={[Math.cos(i * PI / 2 + PI / 4) * 0.6, Math.sin(i * PI / 2 + PI / 4) * 0.6, 0]} s={[0.26, 0.26, 0.44]} rot={[0, 0, i * PI / 2 + PI / 4]} color="#f4f4f4" line={2} />)}</group>
    <Cyl p={[8.8, 0.6, 3.5]} rt={0.25} h={1.2} color="#c8102e" line={2} />
    <group position={[-8.9, 5.6, -2.6]}><Cyl p={[0, 0, 0]} rt={0.18} rb={0.32} h={0.6} color="#d9a53a" line={2} /><Box p={[0.3, 0.45, 0]} s={[0.6, 0.08, 0.08]} color="#7a4a2a" line={1} /></group>
    <Mug p={[-5.5, 1.5, ZW + 0.75]} s={0.9} color="#ffffff" />
    <SPlane k="flagsign" p={[-9.15, 2.6, -0.6]} rot={[0, PI / 2, 0]} s={[1.6, 1.0]} px={[160, 100]} draw={(c, W, H) => { const cols = ["#c8102e", "#ffffff", "#1f3a8a", "#ffc23a"]; for (let i = 0; i < 4; i++) { c.fillStyle = cols[i]; c.fillRect((i % 2) * W / 2, Math.floor(i / 2) * H / 2, W / 2, H / 2); } c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    {lamp > 0 ? <GlowS p={[6.8, 3.2, ZW + 1.4]} r={3.2} color="rgba(255,40,40,1)" o={0.35 * lamp * (0.6 + 0.4 * Math.sin(t * 14))} /> : null}
  </>);
};

// PUMP ROOM (starboard dry compartment, ship frame; camera looks -z): green machinery space, sea valves on the right (hull) wall
const VALVES: V3[] = [[8.7, 1.4, -3.6], [8.7, 1.4, -0.4], [8.7, 1.4, 2.8]];
const WaterVolume: React.FC<{ x: [number, number]; y: [number, number]; z: [number, number]; f: number; roll: number; color?: string; o?: number }> = ({ x, y, z, f, roll, color = "#2f8fe0", o = 0.72 }) => {
  const poly = compFill({ x, y }, f, roll, (y[0] + y[1]) / 2);
  const geo = React.useMemo(() => new THREE.BufferGeometry(), []);
  if (poly.length < 3) return null; const sh = new THREE.Shape(); poly.forEach(([px, py], i) => (i ? sh.lineTo(px, py) : sh.moveTo(px, py))); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: z[1] - z[0], bevelEnabled: false }); geo.copy(g); g.dispose();
  return <mesh geometry={geo} position={[0, 0, z[0]]}><meshPhongMaterial color={color} transparent opacity={o} shininess={80} depthWrite={false} side={THREE.DoubleSide} /></mesh>;
};
const PumpRoom: React.FC<{ t: number; open: number[] /* per valve 0..1 */; fill: number; list: number; M: MoodName }> = ({ t, open, fill, list, M }) => {
  const r = list * PI / 180, green = moodTint("#3f7a5a", M, 0.25), green2 = moodTint("#356a4e", M, 0.25);
  return (<>
    <Surface p={[0, 0, 0]} s={[18, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a="#8a8f96" b="#7a8088" unit={0.9} />
    <Surface p={[0, 4.5, -6]} s={[18, 9]} kind="plain" a={green} b={green2} unit={1.6} />
    <Surface p={[9, 4.5, 0]} rot={[0, -PI / 2, 0]} s={[14, 9]} kind="plain" a={green2} b={green} unit={1.6} />
    <Surface p={[-9, 4.5, 0]} rot={[0, PI / 2, 0]} s={[14, 9]} kind="plain" a={green2} b={green} unit={1.6} />
    {[-6, -2, 2, 6].map((x) => <Box key={x} p={[x, 4.5, -5.85]} s={[0.4, 9, 0.3]} color={green2} line={3} />)}
    <Box p={[0, 0.25, -5.8]} s={[18, 0.5, 0.2]} color="#e5c23a" line={2} />
    <SPlane k="stbdst" p={[8.85, 5.4, 4.2]} rot={[0, -PI / 2, 0]} s={[3.2, 0.9]} px={[460, 130]} draw={label("STBD · DRY", "rgba(0,0,0,0)", "#f4f1e8", 96, false)} />
    <SPlane k="pumpsign" p={[0, 6.4, -5.75]} s={[4.4, 0.8]} px={[440, 80]} draw={label("PUMP ROOM 2", "#ffd23a", W8, 52)} />
    {/* pipes: big horizontal runs + verticals, flanges */}
    {[[1.0, "#c9ced8"], [6.6, "#c8102e"], [7.6, "#2f6bff"]].map(([y, col], i) => <Cyl key={i} p={[0, y as number, -5.3]} rt={0.32} h={18} color={col as string} line={2} rot={[0, 0, PI / 2]} />)}
    {[-7, -3.5, 3.5].map((x, i) => <Cyl key={"v" + i} p={[x, 4, -5.3]} rt={0.25} h={8} color="#c9ced8" line={2} />)}
    {VALVES.map((v, i) => <group key={i}>
      <Cyl p={[v[0] + 0.1, v[1], v[2]]} rt={0.75} h={0.5} color="#8a93a6" line={3} rot={[0, 0, PI / 2]} />
      <Cyl p={[v[0] - 0.4, v[1] + 1.1, v[2]]} rt={0.18} h={1.6} color="#8a93a6" line={2} />
      <ValveWheel p={[v[0] - 0.4, v[1] + 1.9, v[2]]} rot={[0, -PI / 2, PI / 2]} r={0.55} spin={open[i] * 1.2} />
      <WaterJet p={[v[0] - 0.2, v[1], v[2]]} dir={[-1, 0.12, 0]} len={7} r={0.32} spread={1.9} t={t + i * 0.3} k={eo(clamp(open[i] * 2.2))} arc={0.16} color="#4aaef0" />
    </group>)}
    {/* gauges, ladder, catwalk, lamps, pump body */}
    {[[-4.5, 5.2], [-3.2, 5.2], [4.2, 3.4]].map(([x, y], i) => <group key={"ga" + i} position={[x, y, -5.7]}><Cyl p={[0, 0, 0]} rt={0.45} h={0.2} color="#e9edf5" line={2} rot={[PI / 2, 0, 0]} /><Box p={[0.1, 0.1, 0.12]} s={[0.05, 0.35, 0.03]} rot={[0, 0, -0.8 - Math.sin(t * 3 + i) * 0.2]} color="#c8102e" line={0} /></group>)}
    <group position={[-6.5, 0, -1]}><Box p={[0, 1.4, 0]} s={[2.4, 2.8, 2.4]} color="#2f6b9a" line={3} /><Cyl p={[0, 3.0, 0]} rt={0.9} h={0.6} color="#2f6b9a" line={3} /><Cyl p={[1.6, 1.8, 0]} rt={0.4} h={1.2} color="#c9ced8" line={2} rot={[0, 0, PI / 2]} /><SPlane k="pumpplate" p={[0, 1.8, 1.21]} s={[1.6, 0.5]} px={[160, 50]} draw={label("BILGE PUMP", "#e9edf5", W8, 26)} /></group>
    {[-1, 1].map((sd) => <Box key={sd} p={[-8.0 + sd * 0.45, 3.5, 3.5]} s={[0.1, 7, 0.1]} color="#ffd23a" line={2} />)}{Array.from({ length: 9 }, (_, i) => <Box key={"rg" + i} p={[-8.0, 0.6 + i * 0.75, 3.5]} s={[0.9, 0.08, 0.08]} color="#ffd23a" line={1} />)}
    {[-6, -1, 4].map((x, i) => <group key={"lp" + i} position={[x, 8.4, -2]}><Box p={[0, 0, 0]} s={[1.2, 0.25, 0.5]} color="#3a3d4a" line={2} /><GlowS p={[0, -0.3, 0]} r={2.2} color="rgba(255,190,110,1)" o={0.55} /></group>)}
    {/* rotating red alarm beacon */}
    <group position={[2.5, 7.2, -5.6]}><Cyl p={[0, 0, 0]} rt={0.3} h={0.5} color="#e5233a" line={2} /><GlowS p={[Math.sin(t * 9) * 0.6, 0, 0.3]} r={2.6} color="rgba(255,40,40,1)" o={0.6 + 0.4 * Math.sin(t * 9)} /></group>
    {/* the water: a world-level volume (ship frame => surface tilted by the list), lighter streak at the top */}
    <WaterVolume x={[-9, 9]} y={[0, 6]} z={[-6, 6]} f={fill} roll={r} />
    {fill > 0.01 ? <Embers t={t} c={[3, 0.2, 0]} area={[8, 1.2, 8]} n={14} rgb="210,240,255" r={0.12} rise={0.6} o={0.6} /> : null}
  </>);
};

/* ====================================================================================================
   S1  0 -> 3.42  "This captain deliberately flooded his own sinking ship..."
   ==================================================================================================== */
const S1a = ({ t, f }: Ctx) => {
  const M: MoodName = "dramatic", ld = MOODS[M].lightDir, h = PERSON_H, CP: V3 = [5.55, 0, -2.75], LV: V3 = [6.8, 2.05, -5 + 0.95];
  const hitT = 0.3, lk = t < hitT ? lerp(0.3, 1, ei(clamp(t / hitT))) : 1;
  const keys: Key[] = [{ t: 0, pos: [8.4, 2.5, 2.0], look: [6.1, 2.45, -3.5], fov: 44 }, { t: 1.45, pos: [8.8, 2.8, 3.2], look: [6.0, 2.6, -3.4], fov: 46 }];
  const cam = camPos(t, keys);
  const LS = 0.75, a = lerp(-0.85, 0.95, lk), knob: V3 = [LV[0], LV[1] - Math.sin(a) * 1.25 * LS, LV[2] + (0.42 + Math.cos(a) * 1.25) * LS];
  const tgt = toLocal(CP, knob, cam, h);
  return (<>
    <Cam t={t} keys={keys} impacts={[[hitT, 0.03]]} />
    <MoodLights mood={M} flash={t > hitT && t < hitT + 0.2 ? 0.6 : 0} />
    <Bridge t={t} list={18} mood={M} leverS={0.75} lever={lk} cover={1} lamp={t > hitT ? 1 : 0} board={[1, t > hitT ? 1 : 0]} valveOn={t > hitT ? 1 : 0} flash={t > hitT && t < hitT + 0.25 ? 1 : 0} />
    <Spark p={[LV[0], LV[1] - 0.4, LV[2] + 0.6]} t={t} t0={hitT} s={0.7} />
    <Person p={CP} h={h} look={captain} f={f} pose={{ mood: "angry", lightDir: ld, armR: tgt, armL: [-0.17, 0.42], squash: t < hitT ? 0.04 : -0.05 * Math.exp(-(t - hitT) * 8), lookX: 0.6, tilt: listTilt(18) }} />
  </>);
};
const S1b = ({ t }: Ctx) => {
  const M: MoodName = "dramatic", t0 = 1.42;
  const open = VALVES.map((_, i) => clamp((t - t0 - 0.04 - i * 0.12) / 0.35));
  const fill = 0.02 + 0.3 * eo(clamp((t - 1.6) / 1.8));
  const keys: Key[] = [{ t: t0, pos: [1.2, 3.0, 4.6], look: [7.6, 2.4, -0.6], fov: 50 }, { t: 3.5, pos: [-4.5, 5.6, 10.5], look: [3.0, 1.8, -1.2], fov: 56 }];
  return (<>
    <Cam t={t} keys={keys} impacts={[[t0 + 0.05, 0.02]]} />
    <MoodLights mood={M} />
    <PumpRoom t={t} open={open} fill={fill} list={14} M={M} />
  </>);
};

/* ====================================================================================================
   S2  3.42 -> 6.66  "and it's the only reason everyone on board survived."  (flash-forward, dawn)
   ==================================================================================================== */
type Seat = { look: Look; dx: number; dz: number; mood?: Mood; cheer?: number; seed?: number };
// lifeboat with seated crew; people are placed in WORLD space (billboards need world positions) from the boat's bob
const BoatCrew: React.FC<{ t: number; f: number; p: V3; yaw: number; W: Waves; seats: Seat[]; s?: number; cheerT?: number; M: MoodName; oars?: boolean }> = ({ t, f, p, yaw, W, seats, s = 1.6, cheerT = 99, M, oars }) => {
  const sp = seaPose(p[0], p[2], t, W, 7 * s, 2.6 * s), y = p[1] + sp.y - 0.25 * s, ld = MOODS[M].lightDir, h = PERSON_H;
  const seatY = y + 1.2 * 0.78 * s, floorY = y + 1.2 * 0.45 * s, sf = (seatY - floorY) / (h * 0.898); // thwart top / boat floor (feet)
  return (<>
    <Lifeboat p={[p[0], y, p[2]]} rot={[sp.pitch, yaw, sp.roll]} s={s} oars={oars ? t * 3 : undefined} />
    {seats.map((st, i) => { const c = Math.cos(yaw), sn = Math.sin(yaw), wx = p[0] + st.dx * c + st.dz * sn, wz = p[2] - st.dx * sn + st.dz * c, ch = clamp((t - cheerT - i * 0.07) / 0.25);
      const bob = Math.sin(t * 6 + i) * 0.04 * ch;
      return <Person key={i} p={[wx, floorY + bob, wz]} h={h} look={st.look} f={f + i * 7} shadow={false} pose={{ stance: "sit", seat: sf, mood: ch > 0.3 ? (i % 2 ? "laugh" : "beam") : st.mood ?? "smile", arms: ch > 0.2 ? "up" : undefined, armK: ch, lightDir: ld, lookX: Math.sin(i * 2.3) * 0.4, seed: st.seed ?? i * 3 + 1 }} />; })}
  </>);
};
const S2 = ({ t, f }: Ctx) => {
  const M: MoodName = "golden";
  const keys: Key[] = [{ t: 3.36, pos: [-2.5, 4.2, 19], look: [0.3, 2.6, 0], fov: 46 }, { t: 6.7, pos: [-0.8, 4.0, 14.5], look: [0.5, 2.9, -1], fov: 48 }];
  const seatsA: Seat[] = [{ look: vests[0], dx: -1.0, dz: 2.2 }, { look: vests[1], dx: 1.0, dz: 2.2 }, { look: vests[2], dx: -1.0, dz: -0.3 }, { look: vests[3], dx: 1.0, dz: -0.3 }, { look: vests[5], dx: 0, dz: -3.0 }];
  const seatsB: Seat[] = [{ look: vests[4], dx: -1.0, dz: 1.5 }, { look: vests[6], dx: 1.0, dz: 1.5 }, { look: vests[7], dx: 0, dz: -1.5 }];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 40, -380]} s={[900, 300]} body={[0.62, 0.46]} />
    <fog attach="fog" args={["#ffb88a", 120, 420]} />
    <Sea t={t} W={CALM} x={[-300, 300]} z={[-400, 40]} focus={[0, 10]} n={[70, 70]} deep="#33599e" crest="#8fb2e6" foam="#fff0d8" />
    <Ship p={[38, 0, -150]} yaw={-0.5} sink={2.2} t={t} lit={0.2} navLights={0.4} />
    {[[-40, -110, 0.3], [70, -95, -0.6], [-12, -70, 0.9]].map(([x, z, yw], i) => <Lifeboat key={i} p={[x, seaH(x, z, t, CALM) - 0.4, z]} rot={[0, yw, 0]} s={1.6} />)}
    <BoatCrew t={t} f={f} p={[0.5, 0, 0]} yaw={0.25} W={CALM} seats={seatsA} cheerT={5.62} M={M} />
    <BoatCrew t={t} f={f} p={[-9, 0, -16]} yaw={-0.4} W={CALM} seats={seatsB} cheerT={5.7} M={M} oars />
    {/* gulls */}
    {[0, 1].map((i) => { const x = -10 + ((t * 3 + i * 9) % 30), y = 11 + Math.sin(t * 2 + i) * 0.6, fl = Math.sin(t * 12 + i); return <group key={"g" + i} position={[x, y, -12 - i * 6]}><Box p={[-0.5, fl * 0.2, 0]} s={[1.0, 0.08, 0.3]} rot={[0, 0, 0.3 + fl * 0.4]} color="#ffffff" line={2} /><Box p={[0.5, fl * 0.2, 0]} s={[1.0, 0.08, 0.3]} rot={[0, 0, -0.3 - fl * 0.4]} color="#ffffff" line={2} /></group>; })}
  </>);
};

/* ====================================================================================================
   S3  6.66 -> 12.40  storm -> crane down through the sea cut-away -> the hull rips on a rock
   ==================================================================================================== */
const HIT3 = 9.72;
const zShip3 = (t: number) => { const v = 5; return t < HIT3 ? 18 - v * (t - 6.6) : 18 - v * (HIT3 - 6.6) - (v / 1.6) * (1 - Math.exp(-(t - HIT3) * 1.6)); };
const S3 = ({ t, f }: Ctx) => {
  void f; const M: MoodName = "stormRain";
  const zS = zShip3(t), roll = 0.06 * Math.sin(t * 1.2) + (t > HIT3 ? 0.1 * Math.exp(-(t - HIT3) * 2) * Math.sin((t - HIT3) * 9) + 0.07 * clamp((t - HIT3) / 2) : 0);
  const pitch = 0.035 * Math.sin(t * 0.9), XF = -26; // sea cut face (plane x = XF), ship centreline x = 0
  const holeZ = -24, holeY = FERRY.D * 0.34 - FERRY.D * FERRY.wl; // breach on the port hull (ship coords, y relative to the waterline)
  const HZ = zShip3(HIT3) + holeZ; // world z of the breach at the moment of impact (the rock sits there)
  const holeW: V3 = [-FERRY.B / 2 - 0.3, holeY, zS + holeZ];
  const keys: Key[] = [{ t: 6.6, pos: [-90, 40, 72], look: [0, 6, 0], fov: 46 }, { t: 8.6, pos: [-70, 9, HZ + 26], look: [-6, -2, HZ + 4], fov: 48 }, { t: 9.5, pos: [-52, -2.5, HZ + 5], look: [-11, -3.5, HZ], fov: 48 }, { t: 12.5, pos: [-46, -2.5, HZ + 3], look: [-11, -3.0, HZ], fov: 46 }];
  const fl = [8.0, HIT3];
  return (<>
    <Cam t={t} keys={keys} impacts={[[HIT3, 0.3]]} />
    <MoodLights mood={M} flash={fl.reduce((m, x) => Math.max(m, t > x ? Math.exp(-(t - x) * 8) : 0), 0)} />
    <MoodSky mood={M} p={[0, 30, -380]} s={[900, 320]} />
    <fog attach="fog" args={["#3d4a63", 110, 360]} />
    <Bolt p={[80, 70, -300]} s={[40, 150]} o={t > 8.0 && t < 8.25 ? 1 : 0} seed={2} />
    <Sea t={t} W={STORM} x={[XF, 300]} z={[-350, 140]} focus={[-5, HZ]} n={[70, 80]} deep="#163252" crest="#4f7ea6" />
    <SeaCut t={t} W={STORM} x={[-140, 100]} zf={XF} depth={45} axis="x" toward={-1} o={0.5} />
    <Ship p={[0, 0, zS]} roll={roll} pitch={pitch} t={t} lit={0.55} />
    {/* rocks rising from the deep under the port side; the big one's top meets the hull at the breach */}
    <Rock p={[-FERRY.B / 2 - 1.0, holeY - 16.5, HZ]} s={[6, 12, 6]} rot={[0.1, 0.4, 0.1]} color="#8a7f86" />
    <Rock p={[-FERRY.B / 2 - 7, -30, HZ + 14]} s={[7, 9, 7]} rot={[0, 1.4, 0.1]} seed={7} color="#6a6474" />
    <Rock p={[-FERRY.B / 2 - 4, -32, HZ - 16]} s={[8, 8, 8]} rot={[0.3, 0.2, 0]} seed={11} color="#5e5868" />
    {/* breach: crack + debris + dark hole + bubbles, pinned to the hull */}
    {t > HIT3 ? <group position={[0, 0, zS]}><group rotation={[0, 0, roll]}>
      <ImpactCrack p={[-FERRY.B / 2 - 0.15, holeY, holeZ]} rot={[0, -PI / 2, 0]} t={t} t0={HIT3} r={3.2} debris={8} chunk="#6b7590" dust="#cfe8ff" />
      <SPlane k="hole81" p={[-FERRY.B / 2 - 0.25, holeY, holeZ]} rot={[0, -PI / 2, 0]} s={[4.2 * eo(clamp((t - HIT3) / 0.15)) + 0.01, 3.0 * eo(clamp((t - HIT3) / 0.15)) + 0.01]} px={[200, 140]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#05070f"; c.strokeStyle = W8; c.lineWidth = 6; c.beginPath(); const p: [number, number][] = [[0.5, 0.05], [0.62, 0.3], [0.9, 0.22], [0.75, 0.48], [0.97, 0.7], [0.66, 0.68], [0.6, 0.95], [0.45, 0.72], [0.18, 0.9], [0.3, 0.58], [0.04, 0.45], [0.32, 0.32]]; p.forEach(([x, y], i) => (i ? c.lineTo(x * W, y * H) : c.moveTo(x * W, y * H))); c.closePath(); c.fill(); c.stroke(); }} />
      <Bubbles t={t} c={[-FERRY.B / 2 - 1.5, holeY - 1.5, holeZ]} area={[2, 7, 4]} n={20} r={0.35} rise={0.55} />
    </group></group> : null}
    <Callout to={holeW} at={[holeW[0] - 6, holeW[1] + 8.5, holeW[2] + 2]} text="LEFT SIDE" color="#ff3b3b" fg="#ffffff" s={3.6} k={seg(t, 11.0, 11.4)} />
    <Rain t={t} c={[-40, -2, HZ]} area={[60, 50, 60]} sheets={3} o={0.3} scale={2.4} />
  </>);
};

/* ====================================================================================================
   S4  12.40 -> 17.90  port hold: freezing jet through the breach; the hold rolls to the left (world-fixed camera)
   ==================================================================================================== */
const PIV: V3 = [0, 4, 0];
const roomToWorld = (x: number, y: number, r: number): [number, number] => { const yy = y - PIV[1]; return [x * Math.cos(r) - yy * Math.sin(r), x * Math.sin(r) + yy * Math.cos(r) + PIV[1]]; };
const Crate: React.FC<{ p: V3; s?: number; rot?: number; color?: string; label?: string }> = ({ p, s = 1.4, rot = 0, color = "#b47a3c", label: lb }) => (
  <group position={p} rotation={[0, 0, rot]}><Box p={[0, s / 2, 0]} s={[s, s, s]} color={color} line={3} /><Box p={[0, s / 2, s / 2 + 0.01]} s={[s * 0.9, 0.12, 0.02]} rot={[0, 0, 0.78]} color="#8a5a2a" line={1} />{lb ? <SPlane k={"cr" + lb} p={[0, s * 0.62, s / 2 + 0.03]} s={[s * 0.7, s * 0.28]} px={[140, 56]} draw={label(lb, "rgba(0,0,0,0)", W8, 40, false)} /> : null}</group>
);
const S4 = ({ t, f }: Ctx) => {
  const M: MoodName = "nightMoon", h = PERSON_H, ld = MOODS[M].lightDir;
  const r = 0.04 + 0.27 * ease(clamp((t - 15.6) / 1.9)) + Math.sin(t * 1.3) * 0.01;
  const jetK = eo(clamp((t - 12.42) / 0.35)), fill = 0.02 + 0.13 * clamp((t - 12.6) / 3) + 0.06 * clamp((t - 15.6) / 2.3);
  const steel = moodTint("#6f7c94", M, 0.25), steel2 = moodTint("#5f6b82", M, 0.25);
  // deckhand: startled jump-back at "poured", then loses footing and slides downhill (left) as the hold rolls
  const jb = jump(t, 13.78, 0.34, 0.5), slide = ease(clamp((t - 15.9) / 1.6)), lx = 2.6 - 1.2 * clamp((t - 13.78) / 0.34) - 3.2 * slide;
  const [wx, wy] = roomToWorld(lx, 0, r);
  const keys: Key[] = [{ t: 12.3, pos: [1.6, 3.2, 13.5], look: [-0.8, 2.6, -2], fov: 56, roll: 0 }, { t: 15.6, pos: [1.0, 3.2, 12.4], look: [-1.0, 2.6, -2], fov: 56, roll: 0.03 }, { t: 18.0, pos: [0.6, 3.4, 11.6], look: [-1.2, 2.5, -2], fov: 58, roll: 0.08 }];
  return (<>
    <Cam t={t} keys={keys} impacts={[[12.45, 0.03], [15.9, 0.015]]} />
    <MoodLights mood={M} />
    <group position={PIV} rotation={[0, 0, r]}><group position={[-PIV[0], -PIV[1], -PIV[2]]}>
      <Surface p={[0, 0, 0]} s={[16, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#7a6a5a", M, 0.3)} b={moodTint("#6e5f50", M, 0.3)} unit={1.2} />
      <Surface p={[0, 4.5, -7]} s={[16, 9]} kind="plain" a={steel} b={steel2} unit={1.6} />
      <Surface p={[-8, 4.5, 0]} rot={[0, PI / 2, 0]} s={[14, 9]} kind="plain" a={steel2} b={steel} unit={1.6} />
      <Surface p={[8, 4.5, 0]} rot={[0, -PI / 2, 0]} s={[14, 9]} kind="plain" a={steel2} b={steel} unit={1.6} />
      {[-5, -1.7, 1.7, 5].map((x) => <Box key={x} p={[x, 4.5, -6.85]} s={[0.4, 9, 0.3]} color={steel2} line={3} />)}
      {[-5, -2, 1, 4].map((z) => <Box key={"rb" + z} p={[-7.85, 4.5, z]} s={[0.3, 9, 0.35]} color={steel2} line={3} />)}
      <SPlane k="holdsign" p={[2.6, 6.6, -6.8]} s={[4.2, 0.8]} px={[420, 80]} draw={label("HOLD 3 · PORT", "#ffd23a", W8, 48)} />
      {/* the breach in the port (left) wall: jagged hole + freezing jet + mist + frost */}
      <SPlane k="hole4" p={[-7.8, 2.4, -2.2]} rot={[0, PI / 2, 0]} s={[2.4, 2.0]} px={[200, 160]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#0a1630"; c.strokeStyle = W8; c.lineWidth = 7; c.beginPath(); const q: [number, number][] = [[0.5, 0.04], [0.64, 0.28], [0.92, 0.2], [0.78, 0.5], [0.97, 0.74], [0.64, 0.7], [0.56, 0.96], [0.42, 0.74], [0.12, 0.88], [0.28, 0.55], [0.03, 0.42], [0.3, 0.3]]; q.forEach(([x, y], i) => (i ? c.lineTo(x * W, y * H) : c.moveTo(x * W, y * H))); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = "#cfd6e4"; c.lineWidth = 4; c.stroke(); }} />
      <WaterJet p={[-7.6, 2.4, -2.2]} dir={[1, 0.1, 0.25]} len={6.5} r={0.45} spread={2.2} t={t} k={jetK} arc={0.42} color="#6cc6ff" />
      {jetK > 0 ? <Embers t={t} c={[-5, 1.5, -2]} area={[6, 3, 4]} n={16} rgb="225,245,255" r={0.3} rise={0.25} o={0.55} /> : null}
      {[[-7.7, 4.0, -3.8], [-7.7, 0.9, -0.6], [-7.7, 3.6, -0.4]].map((q, i) => <SPlane key={"ic" + i} k="frost4" p={q as V3} rot={[0, PI / 2, 0]} s={[1.6, 1.2]} px={[160, 120]} o={jetK * 0.8} draw={(c, W, H) => { c.clearRect(0, 0, W, H); const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(235,248,255,.8)"); g.addColorStop(1, "rgba(235,248,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = "#ffffff"; c.lineWidth = 3; for (let k = 0; k < 8; k++) { const a = k * PI / 4; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a) * 40, H / 2 + Math.sin(a) * 40); c.stroke(); } }} />)}
      {/* cargo: crates (the loose ones slide downhill once the list builds), barrels, pallets, net, chain */}
      <Crate p={[4.6, 0, -4.4]} s={1.8} label="FRAGILE" /><Crate p={[4.6, 1.8, -4.4]} s={1.5} color="#c98a4a" /><Crate p={[6.4, 0, -3.2]} s={1.6} color="#a86a32" />
      <Crate p={[2.6 - 2.6 * ease(clamp((t - 16.2) / 1.4)), 0, -5.2]} s={1.5} color="#c98a4a" label="CARGO" />
      <Crate p={[-4.6, 0, -5.4]} s={1.7} color="#9a6a3a" /><Crate p={[-4.6, 1.7, -5.4]} s={1.3} color="#b47a3c" />
      {[0, 1].map((i) => { const bx = 5.6 - 4.6 * ease(clamp((t - 16.0 - i * 0.25) / 1.5)); return <group key={"bl" + i} position={[bx, 0.7, -1.2 + i * 1.6]} rotation={[PI / 2, 0, 0]}><group rotation={[0, (bx - 5.6) / 0.7, 0]}><Cyl p={[0, 0, 0]} rt={0.7} h={1.6} color={i ? "#2f6b9a" : "#c8102e"} line={3} /></group></group>; })}
      <Box p={[1.2, 0.12, 2.2]} s={[2.2, 0.24, 1.6]} color="#c9a06a" line={2} />
      <InkLine pts={[[6.5, 7.5, -2], [6.0, 5, -2.2], [6.2, 2.6, -2.1]]} w={6} color="#8a93a6" />
      {/* lamp hangs world-down (rotated back by -r), red alarm beacon */}
      <group position={[-1, 8.6, -1.5]} rotation={[0, 0, -r]}><Cyl p={[0, -0.7, 0]} rt={0.02} h={1.4} color={W8} line={0} /><Cyl p={[0, -1.55, 0]} rt={0.18} rb={0.55} h={0.4} color="#3a4256" line={2} /><GlowS p={[0, -1.85, 0]} r={1.8} color="rgba(255,226,170,1)" o={0.6} /></group>
      <group position={[3.5, 7.4, -6.7]}><Cyl p={[0, 0, 0]} rt={0.3} h={0.5} color="#e5233a" line={2} /><GlowS p={[Math.sin(t * 9) * 0.6, 0, 0.3]} r={2.6} color="rgba(255,40,40,1)" o={0.5 + 0.4 * Math.sin(t * 9)} /></group>
      <WaterVolume x={[-8, 8]} y={[0, 8]} z={[-7, 6]} f={fill} roll={r} color="#3a9ae8" o={0.5} />
    </group></group>
    <Person p={[wx, wy + jb.air, 1.4]} h={h} look={deckhand} f={f} pose={{ mood: t < 13.7 ? "worry" : "shock", arms: t > 13.7 ? (t > 15.9 ? "up" : "head") : undefined, armK: 1, squash: jb.sq, sweat: t > 13.8 ? 0.8 : 0, nerv: t > 15.9 ? 0.7 : 0, walk: slide * 3.2 * WALK, speed: t > 15.9 && t < 17.5 ? 0.8 : 0, lookX: -0.7, lightDir: ld, tilt: t > 15.9 ? -0.18 * Math.sin(t * 7) * (1 - slide * 0.5) : 0 }} />
  </>);
};

/* ====================================================================================================
   S5  17.90 -> 25.10  bridge: the first officer sprints in, screams for the lifeboats; the captain's order freezes everyone
   ==================================================================================================== */
const FREEZE = 24.05;
const S5 = ({ t, f }: Ctx) => {
  const M: MoodName = "stormRain", ld = MOODS[M].lightDir, h = PERSON_H, L = 18 + Math.sin(t * 0.8) * 1.2;
  const tf = Math.min(t, FREEZE), ff = Math.round(tf * FPS), frozen = t >= FREEZE;
  const door = eo(clamp((tf - 17.92) / 0.3));
  const oX = (tt: number) => lerp(10.6, -0.1, ease(clamp((tt - 18.05) / 1.55))), oZ = (tt: number) => lerp(-0.65, 1.6, ease(clamp((tt - 18.05) / 1.55)));
  const run = clamp((tf - 18.05) / 1.55), ox = oX(tf), oz = oZ(tf), dist = Math.hypot(10.7, 2.25) * ease(run);
  const shout = tf > 19.95 && tf < 22.2;
  const CP: V3 = [-1.9, 0, -2.3], OP: V3 = [ox, 0, oz];
  const capHand = eo(clamp((tf - 22.25) / 0.35));
  const fx = (tt: number) => lerp(10.6, 2.2, ease(clamp((tt - 18.05) / 1.55)));
  const follow: Key[] = [17.84, 18.0, 18.2, 18.4, 18.6, 18.8, 19.0, 19.2, 19.4, 19.6].map((tt) => { const x = oX(tt), k = ease(clamp((tt - 19.0) / 0.6)); return { t: tt, pos: [lerp(Math.min(x, 6.6), -0.3, k), 3.3, lerp(8.4, 10.2, k)] as V3, look: [lerp(Math.min(x + 0.3, 8.8), -0.4, k), 2.75, lerp(oZ(tt), -0.4, k)] as V3, fov: 50 }; });
  void fx; const keys: Key[] = [...follow, { t: 22.3, pos: [-0.3, 3.35, 9.8], look: [-0.4, 2.85, -0.4], fov: 48 }, { t: 25.2, pos: [-0.3, 3.25, 8.6], look: [-0.4, 2.95, -0.4], fov: 46 }];
  const frost = clamp((t - FREEZE) / 0.8);
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} flash={t > 21.2 && t < 21.5 ? 0.4 : 0} />
    <Bridge t={frozen ? FREEZE + (t - FREEZE) * 0.15 : t} list={frozen ? 18 + Math.sin(FREEZE * 0.8) * 1.2 : L} mood={M} door={door} board={[1, 0]} frost={frost} flash={t > 21.2 && t < 21.4 ? 1 : 0} />
    {/* bridge crew at the radar / radio */}
    <Person p={[-5.6, 0, -3.1]} h={h} look={helmsman} f={ff} pose={{ mood: tf > 18.2 ? "worry" : "focus", lookX: tf > 18.2 ? 0.8 : -0.2, lightDir: ld, armR: tf < 18.2 ? [0.17, 0.42] : undefined, tilt: listTilt(18), blink: !frozen }} />
    <Person p={[-7.2, 0, -1.6]} h={h} look={radioOp} f={ff + 11} pose={{ mood: tf > 20 ? "gulp" : "worry", lookX: 0.8, lightDir: ld, armL: [-0.16, 0.62], sweat: 0.4, tilt: listTilt(18), blink: !frozen }} />
    {/* the captain: calm, then raises a flat hand (the order) */}
    <Person p={CP} h={h} look={captain} f={ff} pose={{ mood: "deadpan", lookX: tf > 18.4 ? 0.7 : 0, lightDir: ld, talking: tf > 22.6 && tf < 23.9, armR: capHand > 0.01 ? [lerp(0.15, 0.22, capHand), lerp(0.4, 0.78, capHand)] : undefined, armRK: capHand, tilt: listTilt(18), blink: !frozen }} />
    {/* the first officer: bursts in, sprints, screams, points back at the lifeboats */}
    <Person p={OP} h={h} look={officer} f={ff} pose={{ mood: shout ? "angry" : tf > 22.3 ? "shock" : "worry", flip: run < 1, walk: dist * WALK, speed: run > 0 && run < 1 ? 1 : 0, lookX: -0.8, lightDir: ld, talking: shout, sweat: 0.7, nerv: shout ? 0.6 : 0.2,
      armR: shout ? [0.27, 0.62 + Math.sin(tf * 9) * 0.03] : undefined, arms: run > 0 && run < 1 ? "up" : tf > 22.3 ? "shrug" : undefined, armK: run > 0 && run < 1 ? 0.4 : 1, tilt: listTilt(18, run < 1) + (run > 0 && run < 1 ? -0.12 : 0), blink: !frozen, squash: run >= 1 ? -0.08 * Math.exp(-(tf - 19.6) * 6) : 0 }} />
    {/* frozen: a cold flash + frost (time stops for everyone but the storm) */}
    {frozen ? <GlowS p={[0.4, 3.2, 3.5]} r={6} color="rgba(200,230,255,1)" o={0.35 * Math.exp(-(t - FREEZE) * 3)} /> : null}
  </>);
};

/* ====================================================================================================
   S6  25.10 -> 28.72  low angle captain: "Open the valves on the right side... and flood the dry compartments."
   ==================================================================================================== */
const S6 = ({ t, f }: Ctx) => {
  const M: MoodName = "dramatic", ld = MOODS[M].lightDir, h = PERSON_H, CP: V3 = [3.9, 0, -3.15];
  const pt = eo(clamp((t - 26.0) / 0.3)) * (1 - eo(clamp((t - 27.0) / 0.3))), chop = eo(clamp((t - 27.1) / 0.18)) * (1 - clamp((t - 28.3) / 0.4));
  const keys: Key[] = [{ t: 25.0, pos: [2.4, 1.2, 4.6], look: [3.9, 3.55, -3.3], fov: 50, roll: -0.04 }, { t: 28.8, pos: [2.8, 1.35, 3.2], look: [3.9, 3.75, -3.3], fov: 48, roll: -0.02 }];
  return (<>
    <Cam t={t} keys={keys} fovKick={[27.1]} />
    <MoodLights mood={M} />
    <Bridge t={t} list={18} mood={M} board={[1, 0]} valveOn={t > 26.1 ? 1 : 0} flash={t > 27.1 && t < 27.3 ? 0.8 : 0} />
    <Person p={CP} h={h} look={captain} f={f} pose={{ mood: "deadpan", lightDir: ld, talking: true, lookX: pt > 0.3 ? 0.5 : 0, tilt: listTilt(18) * 0.5,
      armR: pt > 0.01 ? [lerp(0.16, 0.25, pt), lerp(0.42, 0.95, pt)] : chop > 0.01 ? [lerp(0.16, 0.3, chop), lerp(0.5, 0.45, chop)] : undefined, armRK: Math.max(pt, chop), gesture: pt < 0.05 && chop < 0.05 ? 0.6 : 0 }} />
  </>);
};

/* ====================================================================================================
   S7  28.72 -> 35.74  officer: disbelief -> "Are you insane?!" (peak: faceTint + steam) -> "drag us to the bottom"
   ==================================================================================================== */
const S7 = ({ t, f }: Ctx) => {
  const M: MoodName = "stormRain", ld = MOODS[M].lightDir, h = PERSON_H, OP: V3 = [-2.7, 0, -1.9];
  const burst = 31.3, jb = jump(t, burst, 0.3, 0.35), tint = clamp((t - 31.35) / 0.45) * (1 - clamp((t - 33.6) / 0.6)), steam = clamp((t - 31.45) / 0.2) * (1 - clamp((t - 33.4) / 0.5));
  const flail = t > burst && t < 32.3, pointG = t > 32.3 && t < 33.65, down = clamp((t - 33.75) / 0.3) * (t < 35.6 ? 1 : 0);
  const keys: Key[] = [{ t: 28.6, pos: [-1.2, 3.3, 5.6], look: [-2.7, 3.2, -1.9], fov: 44 }, { t: 31.3, pos: [-1.4, 3.3, 4.3], look: [-2.7, 3.3, -1.9], fov: 44 }, { t: 35.8, pos: [-1.6, 3.0, 4.0], look: [-2.7, 3.0, -1.9], fov: 46 }];
  const L = 19 + Math.sin(t * 0.8) * 1.5;
  return (<>
    <Cam t={t} keys={keys} fovKick={[31.45]} />
    <MoodLights mood={M} flash={t > 31.45 && t < 31.7 ? 0.6 : 0} />
    <Bridge t={t} list={L} mood={M} board={[1, 0]} clinoShake={1} flash={t > 31.45 && t < 31.65 ? 1 : 0} />
    <Person p={OP} h={h} look={officer} f={f} pose={{ mood: t < burst ? "shock" : down > 0.2 ? "shock" : "angry", lightDir: ld, talking: t > 31.1, sweat: t < burst ? 0.35 : 0.9, nerv: t < burst ? 0.2 : 0.75, squash: jb.sq,
      faceTint: tint > 0.01 ? "#c8102e" : undefined, steam: steam, blink: t < 30.0 || t > 30.4 ? true : true,
      armR: flail ? [0.25 + Math.sin(t * 14) * 0.05, 0.8 + Math.cos(t * 11) * 0.06] : pointG ? [-0.05, 0.98] : down > 0 ? [0.2, lerp(0.5, 0.25, down)] : undefined,
      armL: flail ? [-0.25 + Math.sin(t * 12 + 1) * 0.05, 0.78 + Math.sin(t * 13) * 0.06] : down > 0 ? [-0.2, lerp(0.5, 0.25, down)] : undefined, lookX: pointG ? -0.6 : 0.5, tilt: listTilt(L) }} />
    {/* the captain at the right edge (foreground framing), unmoved */}
    <Person p={[0.75, 0, 1.0]} h={h} look={captain} f={f} pose={{ mood: "deadpan", lookX: -0.8, lightDir: ld, tilt: listTilt(L) }} />
  </>);
};

/* ====================================================================================================
   S8  35.74 -> 42.72  the captain slams the switch himself -> pump room floods (high angle, callback to the hook)
   ==================================================================================================== */
const SLAM = 37.62;
const S8a = ({ t, f }: Ctx) => {
  const M: MoodName = "dramatic", ld = MOODS[M].lightDir, h = PERSON_H, LS = 0.75, LV: V3 = [6.8, 2.05, -4.05];
  const step = ease(clamp((t - 36.95) / 0.45)), CP: V3 = [lerp(4.4, 5.55, step), 0, lerp(-2.4, -2.75, step)];
  const cover = eo(clamp((t - 37.15) / 0.25)), lk = t < 37.42 ? 0 : t < SLAM ? lerp(0, -0.15, clamp((t - 37.42) / 0.13)) : lerp(-0.15, 1, eo(clamp((t - SLAM) / 0.06)));
  const keys: Key[] = [{ t: 35.6, pos: [1.6, 1.7, 7.0], look: [4.2, 2.8, -2.6], fov: 50 }, { t: 37.5, pos: [2.2, 1.75, 6.0], look: [5.0, 2.8, -2.9], fov: 50 }, { t: 39.1, pos: [2.5, 1.8, 5.4], look: [5.4, 2.8, -3.0], fov: 48 }];
  const cam = camPos(t, keys), a = lerp(-0.85, 0.95, Math.max(0, lk)), knob: V3 = [LV[0], LV[1] - Math.sin(a) * 1.25 * LS, LV[2] + (0.42 + Math.cos(a) * 1.25) * LS];
  const reach = clamp((t - 37.3) / 0.15), handUp: [number, number] = [0.22, 0.75], hk = toLocal(CP, knob, cam, h);
  const armR: [number, number] | undefined = t < 37.3 ? undefined : t < SLAM ? [lerp(0.15, handUp[0], reach), lerp(0.4, handUp[1], reach)] : hk;
  const covW: V3 = [LV[0], LV[1] + 0.85 * LS + Math.sin(cover * 1.9) * 0.6 * LS, LV[2] + 0.32 * LS + Math.cos(cover * 1.9) * 0.3 * LS], ck = toLocal(CP, covW, cam, h);
  return (<>
    <Cam t={t} keys={keys} impacts={[[SLAM, 0.04]]} fovKick={[SLAM]} />
    <MoodLights mood={M} flash={t > SLAM && t < SLAM + 0.2 ? 0.6 : 0} />
    <Bridge t={t} list={18} mood={M} leverS={LS} lever={Math.max(0, lk)} cover={cover} lamp={t > SLAM ? 1 : 0} board={[1, t > SLAM ? 1 : 0]} valveOn={t > SLAM ? 1 : 0} />
    <Spark p={[LV[0], LV[1] - 0.3, LV[2] + 0.7]} t={t} t0={SLAM} s={0.8} />
    <Person p={[2.5, 0, -1.6]} h={h} look={officer} f={f} pose={{ mood: t > SLAM ? "shock" : "angry", talking: t < SLAM, lightDir: ld, arms: t > SLAM ? "head" : "up", armK: t > SLAM ? 1 : 0.6 + 0.3 * Math.sin(t * 10), sweat: 0.9, nerv: 0.6, lookX: 0.8, tilt: listTilt(18) }} />
    <Person p={CP} h={h} look={captain} f={f} pose={{ mood: t > 37.3 ? "angry" : "deadpan", blink: t > 37.0, lookX: t > 36.9 ? 0.7 : -0.5, lightDir: ld, walk: step * 1.2 * WALK, speed: step > 0 && step < 1 ? 0.6 : 0,
      armR, armL: t > 37.1 && t < 37.6 ? ck : undefined, squash: t > 37.42 && t < SLAM ? 0.06 : t > SLAM ? -0.08 * Math.exp(-(t - SLAM) * 7) : 0, tilt: listTilt(18) }} />
  </>);
};
const S8b = ({ t }: Ctx) => {
  const M: MoodName = "dramatic";
  const open = VALVES.map((_, i) => clamp((t - 39.08 - i * 0.18) / 0.3)), fill = 0.08 + 0.42 * clamp((t - 39.3) / 3.4);
  const keys: Key[] = [{ t: 39.0, pos: [-6.0, 5.2, 3.8], look: [5.0, 1.0, -1.6], fov: 56 }, { t: 42.8, pos: [-4.6, 5.0, 3.2], look: [5.2, 1.2, -1.4], fov: 54 }];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <PumpRoom t={t} open={open} fill={fill} list={lerp(16, 11, clamp((t - 39) / 3.7))} M={M} />
  </>);
};

/* ====================================================================================================
   S9  42.72 -> 47.42  night hull: crew braced behind portholes as the ship groans and sinks lower
   ==================================================================================================== */
const S9 = ({ t, f }: Ctx) => {
  const M: MoodName = "stormRain", h = PERSON_H, GROAN = 44.75;
  const sink = 2.6 * ease(clamp((t - 44.4) / 2.8)), sway = t > GROAN ? Math.sin((t - GROAN) * 5) * 0.012 * Math.exp(-(t - GROAN) * 0.8) : 0;
  const ports = [-3.2, 0, 3.2], PY = 4.6;
  const crew: { look: Look; mood: Mood; pose?: Partial<Pose> }[] = [{ look: deckhand, mood: "sad", pose: { armR: [0.17, 0.66], armL: [-0.17, 0.66] } }, { look: radioOp, mood: "worry", pose: { arms: "chest", sweat: 0.6 } }, { look: helmsman, mood: "gulp", pose: { sweat: 0.9, nerv: 0.6 } }];
  const keys: Key[] = [{ t: 42.6, pos: [4.2, 3.0, 8.6], look: [-0.6, 2.6, 0], fov: 48 }, { t: 47.5, pos: [3.6, 1.5, 7.8], look: [-0.6, 1.2, 0], fov: 48 }];
  const cam = camPos(t, keys);
  return (<>
    <Cam t={t} keys={keys} quake={sway} />
    <MoodLights mood={M} flash={t > GROAN && t < GROAN + 0.3 ? 0.5 : 0} />
    <MoodSky mood={M} p={[0, 30, -200]} s={[500, 200]} />
    <Bolt p={[-30, 40, -150]} s={[20, 80]} o={t > GROAN && t < GROAN + 0.22 ? 1 : 0} seed={5} />
    {/* hull plating with porthole openings (moves down with the ship), corridor behind lit warm */}
    <group position={[0, -sink, 0]}>
      <HoledWall p={[0, PY, 0]} s={[30, 14]} holes={ports.map((x) => [x, 0, 0.95])} depth={0.5} color="#1f3561" />
      <SPlane k="plates9" p={[0, PY, 0.27]} s={[30, 14]} px={[1200, 560]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 4; for (let x = 0; x < W; x += 160) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 140) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = "rgba(255,255,255,.25)"; for (let x = 8; x < W; x += 40) for (let y = 8; y < H; y += 140) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } c.fillStyle = "#f4f1e8"; c.fillRect(0, H * 0.1, W, 14); for (const hx of [-3.2, 0, 3.2]) { const cx = (hx / 30 + 0.5) * W, cy = H / 2; c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(cx, cy, 0.97 / 30 * W, 0, 7); c.fill(); c.restore(); } }} />
      {ports.map((x, i) => <Porthole key={i} p={[x, PY, 0.3]} r={0.95} />)}
      <Surface p={[0, PY, -3.6]} s={[30, 10]} kind="wood" a="#8a5a32" b="#7a4e2a" unit={1.4} />
      {[-4.8, -1.6, 1.6, 4.8].map((x) => <GlowS key={x} p={[x, PY + 1.8, -3.0]} r={2.2} color="rgba(255,200,120,1)" o={0.7 + 0.2 * Math.sin(t * 11 + x)} />)}
    </group>
    {/* each face sits on the camera ray through its porthole, so it stays centred in the glass */}
    {ports.map((x, i) => { const hole: V3 = [x, PY - sink, 0], d = [hole[0] - cam[0], hole[1] - cam[1], hole[2] - cam[2]], L = Math.hypot(d[0], d[1], d[2]), k = 1.25 / L, head: V3 = [hole[0] + d[0] * k, hole[1] + d[1] * k, hole[2] + d[2] * k];
      const g = t > GROAN ? Math.sin((t - GROAN) * 5) * 0.05 * Math.exp(-(t - GROAN)) : 0;
      return <Person key={"c" + i} p={[head[0], head[1] - h * 0.898 * 0.85 - 0.1, head[2]]} h={h} look={crew[i].look} f={f + i * 9} shadow={false} pose={{ mood: crew[i].mood, lightDir: 0, lookX: [0.3, -0.2, 0.4][i], seed: i * 5 + 2, ...(crew[i].pose ?? {}), tilt: Math.sin(t * 1.3 + i) * 0.03 + g }} />; })}
    <Sea t={t} W={NIGHT} x={[-120, 120]} z={[0.35, 150]} focus={[0, 6]} n={[70, 60]} y={0.2} deep="#1a3466" crest="#6a9ad0" />
    {/* spray where the waves slap the hull */}
    {Array.from({ length: 6 }, (_, i) => { const x = -6 + i * 2.4, u = (t * 1.1 + i * 0.37) % 1, y0 = 0.2 + seaH(x, 0.6, t, NIGHT); return <GlowS key={"sp" + i} p={[x, y0 + u * 1.6, 0.6]} r={0.5 + u * 0.8} color="rgba(225,240,255,1)" o={0.6 * (1 - u)} />; })}
    <Rain t={t} c={[0, 0, 4]} area={[20, 14, 8]} sheets={3} o={0.4} />
  </>);
};
const charHeightP = (frac: number) => PERSON_H * 0.898 * frac; // world height of a point at `frac` of the character height

/* ====================================================================================================
   S10  47.42 -> 53.12  clinometer macro: the tilting stops, the needle sweeps back to 0 -> pull back, moonlight
   ==================================================================================================== */
const S10 = ({ t, f }: Ctx) => {
  const M: MoodName = "nightMoon", ld = MOODS[M].lightDir, h = PERSON_H;
  const jolt = t > 48.2 ? Math.exp(-(t - 48.2) * 4) * Math.sin((t - 48.2) * 18) * 2.5 : 0;
  const list = t < 48.2 ? 21 + Math.sin(t * 7) * 0.6 : t < 50.2 ? 22.5 + jolt : lerp(22.5, 0, ease(clamp((t - 50.25) / 2.2)));
  const shake = t < 49.34 ? 1 : 0, relief = clamp((t - 52.0) / 0.5), moon = clamp((t - 49.2) / 2.6);
  const keys: Key[] = [{ t: 47.3, pos: [-4.3, 5.62, -2.25], look: [-4.3, 5.6, -4.74], fov: 40 }, { t: 50.2, pos: [-4.2, 5.5, -1.7], look: [-4.3, 5.5, -4.74], fov: 42 }, { t: 53.2, pos: [-1.2, 4.0, 6.8], look: [-1.6, 3.4, -2.4], fov: 52 }];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <Bridge t={t} list={list} mood={M} waves={{ amp: lerp(1.6, 0.6, moon), len: 26 }} board={[1, 1]} moonOut={moon} rain={1 - moon} clinoShake={shake} />
    <Person p={[-2.8, 0, -1.9]} h={h} look={officer} f={f} pose={{ mood: relief > 0.5 ? "beam" : "shock", lightDir: ld, lookX: -0.4, sweat: 0.6 * (1 - relief), arms: relief > 0.5 ? "up" : "head", armK: relief > 0.5 ? relief : 1, tilt: listTilt(list) }} />
    <Person p={[0.8, 0, -2.6]} h={h} look={captain} f={f} pose={{ mood: relief > 0.5 ? "smirk" : "deadpan", lightDir: ld, lookX: -0.3, tilt: listTilt(list) }} />
    <Person p={[-6.2, 0, -2.4]} h={h} look={helmsman} f={f + 5} pose={{ mood: relief > 0.5 ? "laugh" : "gulp", lightDir: ld, lookX: 0.5, arms: relief > 0.5 ? "up" : "chest", armK: 1, tilt: listTilt(list) }} />
  </>);
};

/* ====================================================================================================
   S11  53.12 -> 65.22  explainer: transverse cut-away in the sea — one side floods -> lever -> capsize; rewind; counter-flood -> balanced
   ==================================================================================================== */
const s2w = (x: number, y: number, roll: number, sink: number): V3 => { const yy = y - FERRY.wl * FERRY.D; return [x * Math.cos(roll) - yy * Math.sin(roll), x * Math.sin(roll) + yy * Math.cos(roll) - sink, 0]; };
const ArcArrow: React.FC<{ p: V3; R: number; a0: number; a1: number; w?: number; color?: string; k?: number }> = ({ p, R, a0, a1, w = 1.0, color = "#ffd23a", k = 1 }) => {
  if (k <= 0.01) return null; const a = lerp(a0, a0 + (a1 - a0) * 0.999, k), n = 24, pts: [number, number][] = [], dir = Math.sign(a1 - a0);
  for (let i = 0; i <= n; i++) { const q = lerp(a0, a, i / n); pts.push([Math.cos(q) * (R + w / 2), Math.sin(q) * (R + w / 2)]); }
  pts.push([Math.cos(a) * (R + w * 1.2), Math.sin(a) * (R + w * 1.2)], [Math.cos(a + dir * 0.18) * R, Math.sin(a + dir * 0.18) * R], [Math.cos(a) * (R - w * 1.2), Math.sin(a) * (R - w * 1.2)]);
  for (let i = n; i >= 0; i--) { const q = lerp(a0, a, i / n); pts.push([Math.cos(q) * (R - w / 2), Math.sin(q) * (R - w / 2)]); }
  return <Extrude_ p={p} pts={pts} depth={0.4} color={color} />;
};
const S11 = ({ t, f }: Ctx) => {
  void f; const M: MoodName = "officeWarm";
  // story curve: port floods -> list -> capsize -> (rewind) -> stbd floods -> level, lower
  const RW0 = 62.1, RW1 = 62.62;
  const portF = 0.85 * ease(clamp((t - 54.0) / 1.7)), stbdF = t > RW1 ? 0.85 * ease(clamp((t - 62.75) / 1.8)) : 0;
  const listUp = 0.3 * ease(clamp((t - 54.2) / 1.9)), cap = t < RW0 ? ei(clamp((t - 58.6) / 2.2)) : t < RW1 ? 1 - ease(clamp((t - RW0) / (RW1 - RW0))) : 0;
  const level = ease(clamp((t - 63.5) / 1.25));
  const roll = (t < RW1 ? lerp(listUp, PI * 0.97, cap) : lerp(0.3, 0, level)) + Math.sin(t * 1.1) * 0.008, sink = lerp(0, 1.6, level) + listUp * 0.5;
  const rw = t >= RW0 && t < RW1 + 0.06;
  const W: Waves = { amp: 0.35, len: 18, speed: 0.8 };
  const H0 = { y: 0.13 * FERRY.D, top: 0.6 * FERRY.D };
  const cPort = s2w(-6.2, lerp(H0.y, H0.top, portF * 0.5), roll, sink), cStbd = s2w(6.2, lerp(H0.y, H0.top, stbdF * 0.5), roll, sink), piv = s2w(0, FERRY.wl * FERRY.D, roll, sink);
  const arrowK = seg(t, 56.3, 56.7) * (1 - seg(t, 58.6, 58.9)), leverK = seg(t, 57.3, 57.7) * (1 - seg(t, 58.6, 58.9)), bal = seg(t, 63.9, 64.3);
  const keys: Key[] = [{ t: 53.0, pos: [0, 4, 70], look: [0, 3, 0], fov: 46 }, { t: 54.9, pos: [-5, 1.5, 44], look: [-4, 0, 0], fov: 46 }, { t: 57.4, pos: [-2, 2.5, 52], look: [-2, 1, 0], fov: 46 }, { t: 59.5, pos: [0, 2, 78], look: [0, -1, 0], fov: 46 }, { t: 62.2, pos: [0, 2, 78], look: [0, -1, 0], fov: 46 }, { t: 63.2, pos: [3, 2.5, 56], look: [1.5, 0.5, 0], fov: 46 }, { t: 65.3, pos: [0, 3, 62], look: [0, 1.5, 0], fov: 46 }];
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 20, -300]} s={[800, 260]} />
    <fog attach="fog" args={["#cfe0f4", 160, 420]} />
    <Sea t={t} W={W} x={[-300, 300]} z={[-350, -0.2]} focus={[0, -6]} n={[70, 60]} deep="#2a63a8" crest="#7ab8e8" />
    <SeaCut t={t} W={W} x={[-60, 60]} zf={-0.15} depth={36} o={0.55} top="rgba(110,190,240,1)" bottom="rgba(20,60,130,1)" />
    <Ship p={[0, 0, 0]} roll={roll} sink={sink} t={t} lit={0.3} cut={0} fill={{ port: portF, stbd: stbdF }} breach valves navLights={0}>
      {/* inflow: through the breach (port), up through the opened sea valves (starboard) */}
      <WaterJet p={[-10.3, 4.1, 0.35]} dir={[1, -0.15, 0]} len={4.4} r={0.35} spread={1.8} t={t} k={clamp((t - 54.0) / 0.3) * (1 - clamp((t - 56.0) / 0.4)) * (t < RW0 ? 1 : 0)} arc={0.05} color="#4aaef0" />
      {[FERRY.B / 2 * 0.62, FERRY.B / 2 * 0.8].map((x, i) => <WaterJet key={i} p={[x, 2.4, 0.35]} dir={[-0.15, 1, 0]} len={3.2} r={0.3} spread={1.8} t={t + i} k={clamp((t - 62.75) / 0.3) * (1 - clamp((t - 64.6) / 0.4))} arc={0.25} color="#4aaef0" />)}
      {/* lever arm: from the centreline pivot to the flooded side (rotates with the ship) */}
      {leverK > 0.01 ? <Box p={[-3.6 * leverK, FERRY.wl * FERRY.D, 0.6]} s={[7.2 * leverK, 0.45, 0.3]} color="#ffd23a" line={4} /> : null}
      {bal > 0.01 ? <Box p={[0, FERRY.wl * FERRY.D, 0.6]} s={[14.4 * bal, 0.45, 0.3]} color="#2fd46a" line={4} /> : null}
      {leverK + bal > 0.01 ? <Extrude_ p={[0, FERRY.wl * FERRY.D - 0.9, 0.6]} pts={[[0, 0.75], [0.8, -0.6], [-0.8, -0.6]]} depth={0.3} color="#ff7a29" /> : null}
    </Ship>
    {/* weight arrows (always point world-down) + rotation arrow + tags */}
    {arrowK > 0.01 || bal > 0.01 ? <Arrow3D p={[cPort[0], cPort[1] - 1.0 - 1.6 * Math.max(arrowK, bal), 1.2]} rot={[0, 0, PI]} L={4.2 * Math.max(arrowK, bal)} color="#e5233a" depth={0.4} /> : null}
    {bal > 0.01 ? <Arrow3D p={[cStbd[0], cStbd[1] - 1.0 - 1.6 * bal, 1.2]} rot={[0, 0, PI]} L={4.2 * bal} color="#e5233a" depth={0.4} /> : null}
    <ArcArrow p={[piv[0], piv[1], 1.4]} R={9.5} a0={PI * 0.42} a1={PI * 0.92} w={1.0} color="#ffd23a" k={seg(t, 57.6, 58.4) * (1 - seg(t, 61.0, 61.4))} />
    <Callout to={[cPort[0], cPort[1] + 0.6, 0.5]} at={[cPort[0] - 4, cPort[1] + 12, 4]} text="ONE SIDE" color="#2f8fe0" fg="#ffffff" s={4.2} k={seg(t, 54.9, 55.3) * (1 - seg(t, 58.5, 58.8))} />
    <Callout to={[piv[0], piv[1], 1.0]} at={[piv[0] + 9, piv[1] + 13, 4]} text="GIANT LEVER" color="#ffd23a" s={4.2} k={seg(t, 57.4, 57.8) * (1 - seg(t, 58.5, 58.8))} />
    <Callout to={[0, -4, 0.5]} at={[0, 15, 4]} text="CAPSIZED" color="#e5233a" fg="#ffffff" s={4.6} k={seg(t, 60.9, 61.2) * (t < RW0 ? 1 : 0)} />
    <Callout to={[piv[0], piv[1] + 0.4, 1.0]} at={[piv[0], piv[1] + 15, 4]} text="BALANCED" color="#2fd46a" fg="#ffffff" s={4.4} k={seg(t, 64.2, 64.55)} />
    <Bubbles t={t} c={[0, -16, 2]} area={[16, 16, 2]} n={18} r={0.4} rise={0.4} o={cap > 0.8 && t < RW0 ? 0.8 : 0} />
    {rw ? <RewindFx t={t} /> : null}
  </>);
};
const Extrude_: React.FC<{ p: V3; pts: [number, number][]; depth: number; color: string }> = ({ p, pts, depth, color }) => {
  const geo = React.useMemo(() => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g; }, [JSON.stringify(pts), depth]);
  return <group position={p}><mesh geometry={geo}><meshToonMaterial color={color} /></mesh><Outline geo={geo} thick={0.08} /></group>;
};
// rewind: in-world tape streaks (horizontal bands sliding across a plane right in front of the camera's view of the model)
const RewindFx: React.FC<{ t: number }> = ({ t }) => (<group>{Array.from({ length: 5 }, (_, i) => { const y = -20 + ((t * 90 + i * 9.3) % 46); return <mesh key={i} position={[0, y, 8]}><planeGeometry args={[120, 0.35 + (i % 2) * 0.4]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} /></mesh>; })}</group>);

/* ====================================================================================================
   S12  65.22 -> 70.12  boat deck, high angle: level deck, everyone in life vests boards; the lifeboat lowers away
   ==================================================================================================== */
const S12 = ({ t, f }: Ctx) => {
  const M: MoodName = "nightMoon", ld = MOODS[M].lightDir, h = PERSON_H;
  const lower = ease(clamp((t - 69.05) / 1.4)) * 5.5, BZ = 7.0, bs = 1.5, boatY = 0.05 - lower;
  const floorB = boatY + 1.2 * 0.45 * bs, seatB = boatY + 1.2 * 0.78 * bs, sf = (seatB - floorB) / (h * 0.898);
  // boat yawed 90°: thwarts run along world x; two seats per thwart (world z = BZ ± 0.9)
  const TX = [-3.3, -0.9, 1.5, 3.6];
  const seated: { look: Look; x: number; z: number }[] = [{ look: vests[0], x: TX[0], z: BZ - 0.9 }, { look: vests[3], x: TX[0], z: BZ + 0.9 }, { look: vests[5], x: TX[3], z: BZ - 0.9 }, { look: vests[1], x: TX[3], z: BZ + 0.9 }];
  const walkers = [vests[2], vests[6], vests[7], vests[8], vests[4]], v = 2.2, GZ = 4.0;
  return (<>
    <Cam t={t} keys={[{ t: 65.1, pos: [1.2, 12.8, 19.5], look: [0, 0.2, 3.4], fov: 48 }, { t: 70.2, pos: [0.4, 12.2, 18.0], look: [0, -0.2, 3.8], fov: 48 }]} />
    <MoodLights mood={M} />
    <Sea t={t} W={NIGHT} x={[-120, 120]} z={[8.5, 140]} focus={[0, 14]} n={[60, 50]} y={-13} deep="#0e1d44" crest="#3a5ea8" />
    {/* deck, superstructure wall with windows + lit doorway, rail with a boarding gate */}
    <Surface p={[0, 0, 0]} s={[22, 9.4]} rot={[-PI / 2, 0, 0]} kind="plank" a="#a8794a" b="#9a6c40" unit={1.2} />
    <Box p={[0, -0.6, 0]} s={[22, 1.2, 9.4]} color="#f4f1e8" line={3} />
    <Box p={[-6.1, 3.2, -4.7]} s={[9.8, 6.4, 0.4]} color="#f4f1e8" line={3} /><Box p={[6.1, 3.2, -4.7]} s={[9.8, 6.4, 0.4]} color="#f4f1e8" line={3} /><Box p={[0, 5.3, -4.7]} s={[2.4, 2.2, 0.4]} color="#f4f1e8" line={3} />
    <SPlane k="doorglow" p={[0, 2.1, -5.2]} s={[2.4, 4.2]} px={[80, 140]} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffe7b0"); g.addColorStop(1, "#d89a50"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />
    {[-7.4, -3.6, 3.6, 7.4].map((x, i) => <group key={i}><Box p={[x, 3.4, -4.48]} s={[2.2, 1.5, 0.06]} color="#ffd77a" line={3} /><GlowS p={[x, 3.4, -4.2]} r={1.8} color="rgba(255,210,130,1)" o={0.4} /></group>)}
    <GlowS p={[0, 2.4, -4.0]} r={3} color="rgba(255,226,170,1)" o={0.6} />
    <SPlane k="muster2" p={[-5.4, 5.3, -4.46]} s={[3.6, 0.8]} px={[360, 80]} draw={label("MUSTER STATION B", "#2fd46a", "#ffffff", 34)} />
    <Clinometer p={[4.6, 5.3, -4.45]} s={0.55} list={Math.sin(t * 1.4) * 0.6} t={t} />
    {[[-11, -1.3], [1.3, 11]].map(([x0, x1], i) => <group key={"rl" + i}><Box p={[(x0 + x1) / 2, 1.1, 4.6]} s={[x1 - x0, 0.12, 0.12]} color="#e9edf5" line={2} />{Array.from({ length: 7 }, (_, k) => lerp(x0, x1, k / 6)).map((x) => <Box key={x} p={[x, 0.55, 4.6]} s={[0.1, 1.1, 0.1]} color="#e9edf5" line={1} />)}</group>)}
    <group position={[-6, 0.6, 4.64]}><Ring p={[0, 0, 0]} r={0.5} tube={0.16} color="#ff6a1a" /></group>
    {[-4.6, 4.8].map((x) => <group key={"dv" + x}><Davit p={[x, 0, 4.9]} side={1} h={5.5} /><Cyl p={[x + 1.8, (5.5 - 0.9 + boatY + 1.9) / 2, BZ]} rt={0.03} h={Math.max(0.1, 5.5 - 0.9 - boatY - 1.9)} color={W8} line={0} /></group>)}
    {[-8, 8].map((x) => <group key={"fl" + x} position={[x, 6.5, -4.4]}><Box p={[0, 0, 0.2]} s={[0.8, 0.4, 0.4]} color="#3a3d4a" line={2} /><GlowS p={[0, -0.2, 0.6]} r={3} color="rgba(255,226,170,1)" o={0.55} /></group>)}
    <Lifeboat p={[0.15, boatY, BZ]} rot={[0, PI / 2, 0]} s={bs} />
    {seated.map((st, i) => <Person key={"s" + i} p={[st.x, floorB, st.z]} h={h} look={st.look} f={f + i * 7} shadow={false} pose={{ stance: "sit", seat: sf, mood: i % 2 ? "worry" : "smile", lightDir: ld, lookX: -0.2, seed: i * 3 }} />)}
    {walkers.map((lk, i) => {
      const z0 = -0.6 - i * 2.2, xo = i % 2 ? 0.45 : -0.45, arrive = 65.1 + (GZ - z0) / v, stopZ = i < 2 ? GZ : GZ - (i - 1) * 1.5;
      const z = Math.min(stopZ, z0 + v * (t - 65.1)), moving = z < stopZ - 0.01;
      const boardK = i < 2 ? clamp((t - arrive - 0.1) / 0.55) : 0, tx = TX[1 + i], tz = BZ + (i ? 0.9 : -0.9);
      if (boardK >= 1) return <Person key={"w" + i} p={[tx, floorB, tz]} h={h} look={lk} f={f + i * 5} shadow={false} pose={{ stance: "sit", seat: sf, mood: "smile", lightDir: ld, lookX: -0.2 }} />;
      const hop = Math.sin(boardK * PI) * 1.1, px = lerp(xo, tx, boardK), pz = lerp(z, tz, boardK), py = lerp(0, floorB, boardK) + hop;
      return <Person key={"w" + i} p={[px, py, pz]} h={h} look={lk} f={f + i * 5} shadow={boardK < 0.5} pose={{ mood: i >= 2 && t > 69.2 ? "smile" : "worry", lightDir: ld, walk: (z - z0) * WALK, speed: moving ? 0.8 : 0, lookX: 0.2, arms: boardK > 0 ? "up" : i >= 2 && t > 69.3 ? "up" : undefined, armK: boardK > 0 ? boardK : clamp((t - 69.3) / 0.3) * 0.7, squash: boardK > 0 && boardK < 0.15 ? 0.1 : 0 }} />;
    })}
    <Rain t={t} c={[0, 0, 4]} area={[30, 16, 14]} sheets={2} o={0.22} />
  </>);
};

/* ====================================================================================================
   S13a  70.12 -> 73.78  what-if: trying to stay dry — the ship capsizes into the dark ocean
   ==================================================================================================== */
const S13a = ({ t, f }: Ctx) => {
  const M: MoodName = "dramatic", h = PERSON_H, FLIP = 71.6;
  const roll = 0.32 + (PI * 0.82 - 0.32) * ei(clamp((t - FLIP) / 1.9)), sink = 1.5 * clamp((t - FLIP) / 2);
  const W: Waves = { amp: 1.4, len: 26, speed: 1.0 };
  // people sliding off the low (port) deck edge: released at staggered times, then ballistic into the water
  const fallers = [0, 1, 2, 3].map((i) => { const tr = 72.0 + i * 0.22, zl = 8 + i * 12; const rel = s2wZ(-FERRY.B / 2, FERRY.D + 0.2, Math.min(roll, rollAt(tr)), sink, zl);
    const d = Math.max(0, t - tr), v: V3 = [-6 - i, 3, 0], p: V3 = [rel[0] + v[0] * d, Math.max(-0.5, rel[1] + v[1] * d - 0.5 * 22 * d * d), rel[2]]; return { p, d, tr, splash: p[1] <= -0.45 }; });
  return (<>
    <Cam t={t} keys={[{ t: 70.0, pos: [-34, 16, 112], look: [-4, 5, 0], fov: 44 }, { t: 73.9, pos: [-30, 11, 98], look: [-6, 2, 0], fov: 46 }]} impacts={[[73.0, 0.12]]} />
    <MoodLights mood={M} flash={t > 71.79 && t < 72.0 ? 0.7 : 0} />
    <MoodSky mood={M} p={[0, 30, -380]} s={[900, 320]} />
    <fog attach="fog" args={["#1c1424", 90, 300]} />
    <Bolt p={[-10, 60, -260]} s={[30, 130]} o={t > 71.79 && t < 72.0 ? 1 : 0} seed={4} />
    <Sea t={t} W={W} x={[-300, 300]} z={[-350, 140]} focus={[-20, 0]} n={[70, 70]} deep="#0a1024" crest="#2a3a6a" />
    <Ship p={[0, 0, 0]} yaw={0} roll={roll} sink={sink} t={t} lit={0.2} navLights={0.6} />
    {fallers.map((q, i) => q.d > 0 && !q.splash ? <Person key={i} p={q.p} h={h} look={vests[i]} f={f + i * 7} shadow={false} pose={{ stance: "dive", air: 0.3, mood: "shock", arms: "up", lightDir: -1 }} /> : null)}
    {fallers.map((q, i) => q.splash ? Array.from({ length: 6 }, (_, k) => { const u = clamp((t - q.tr - 0.45 - k * 0.04) / 0.8); return <GlowS key={i + "-" + k} p={[q.p[0] + Math.sin(k * 2.1) * 2 * u, -0.3 + Math.sin(u * PI) * 2.4 * (0.6 + (k % 3) * 0.3), q.p[2] + Math.cos(k * 1.7) * 1.5 * u]} r={1.0 + u} color="rgba(220,235,255,1)" o={0.8 * (1 - u)} />; }) : null)}
    <Rain t={t} c={[-40, 0, 0]} area={[60, 50, 60]} sheets={2} o={0.25} scale={2.4} />
  </>);
};
const rollAt = (tt: number) => 0.32 + (PI * 0.82 - 0.32) * ei(clamp((tt - 71.6) / 1.9));
const s2wZ = (x: number, y: number, roll: number, sink: number, z: number): V3 => { const q = s2w(x, y, roll, sink); return [q[0], q[1], z]; };

/* ====================================================================================================
   S13b  73.78 -> 77.13  dawn: crane up from the captain over a ring of full lifeboats around the floating ship
   ==================================================================================================== */
const S13b = ({ t, f }: Ctx) => {
  const M: MoodName = "golden", CHEER = 75.3;
  const ring: [number, number, number][] = [[0, 0, 0.1], [-16, -22, -0.6], [18, -26, 0.5], [-30, -48, 0.9], [30, -52, -0.8], [0, -70, 0.2]];
  const crew = (k: number): Seat[] => [0, 1, 2, 3].map((j) => ({ look: vests[(k * 3 + j) % vests.length], dx: j % 2 ? 1.0 : -1.0, dz: j < 2 ? 1.4 : -1.2, seed: k * 7 + j }));
  const capSeat: Seat[] = [{ look: capVest, dx: 0, dz: 2.9, mood: "smirk", seed: 99 }, { look: officer, dx: -1.0, dz: 0.4, mood: "beam" }, { look: vests[2], dx: 1.0, dz: 0.4 }, { look: vests[7], dx: 0, dz: -2.3 }];
  return (<>
    <Cam t={t} keys={[{ t: 73.7, pos: [-1.5, 4.6, 12.5], look: [0, 3.6, 2.5], fov: 44 }, { t: 75.0, pos: [-2.5, 9, 22], look: [0, 3, -6], fov: 48 }, { t: 77.2, pos: [-4, 30, 52], look: [0, 0, -40], fov: 52 }]} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 40, -420]} s={[1000, 340]} body={[0.6, 0.47]} />
    <fog attach="fog" args={["#ffb88a", 140, 460]} />
    <Sea t={t} W={CALM} x={[-300, 300]} z={[-420, 60]} focus={[0, -20]} n={[70, 70]} deep="#33599e" crest="#8fb2e6" foam="#fff0d8" />
    <Ship p={[10, 0, -120]} yaw={-0.35} sink={2.2} t={t} lit={0.2} navLights={0.3} />
    {ring.map(([x, z, yw], k) => <BoatCrew key={k} t={t} f={f} p={[x, 0, z]} yaw={yw} W={CALM} seats={k === 0 ? capSeat : crew(k)} cheerT={CHEER + k * 0.06} M={M} />)}
    {[0, 1, 2].map((i) => { const x = -14 + ((t * 3 + i * 11) % 40), y = 14 + Math.sin(t * 2 + i) * 0.6, fl = Math.sin(t * 12 + i); return <group key={"g" + i} position={[x, y, -20 - i * 8]}><Box p={[-0.5, fl * 0.2, 0]} s={[1.0, 0.08, 0.3]} rot={[0, 0, 0.3 + fl * 0.4]} color="#ffffff" line={2} /><Box p={[0.5, fl * 0.2, 0]} s={[1.0, 0.08, 0.3]} rot={[0, 0, -0.3 - fl * 0.4]} color="#ffffff" line={2} /></group>; })}
  </>);
};

/* ====================================================================================================
   ROOT
   ==================================================================================================== */
export const FloodedShip: React.FC = () => {
  setPuppetStyle("v8"); const f = useCurrentFrame(); void f;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <BrandFonts>
        <Scene first start={0} end={1.42} bg="#1c1424" mood="dramatic">{(c) => <S1a {...c} />}</Scene>
        <Scene start={1.42} end={3.42} trans="cut" bg="#1c1424" mood="dramatic">{(c) => <S1b {...c} />}</Scene>
        <Scene start={3.42} end={6.66} trans="flash" bg="#ffb46a" mood="golden">{(c) => <S2 {...c} />}</Scene>
        <Scene start={6.66} end={12.40} trans="whip" bg="#3d4a63" mood="stormRain" flashAt={[8.0, 9.72]}>{(c) => <S3 {...c} />}</Scene>
        <Scene start={12.40} end={17.90} trans="zoom" bg="#141a46" mood="nightMoon">{(c) => <S4 {...c} />}</Scene>
        <Scene start={17.90} end={25.10} trans="ghost" bg="#3d4a63" mood="stormRain" flashAt={[21.2]}>{(c) => <S5 {...c} />}</Scene>
        <Scene start={25.10} end={28.72} trans="zoom" bg="#1c1424" mood="dramatic" flashAt={[27.1]}>{(c) => <S6 {...c} />}</Scene>
        <Scene start={28.72} end={35.74} trans="whip" bg="#3d4a63" mood="stormRain" flashAt={[31.45]}>{(c) => <S7 {...c} />}</Scene>
        <Scene start={35.74} end={39.02} trans="ghost" bg="#1c1424" mood="dramatic" flashAt={[SLAM]}>{(c) => <S8a {...c} />}</Scene>
        <Scene start={39.02} end={42.72} trans="cut" bg="#1c1424" mood="dramatic">{(c) => <S8b {...c} />}</Scene>
        <Scene start={42.72} end={47.42} trans="iris" bg="#3d4a63" mood="stormRain" flashAt={[44.75]}>{(c) => <S9 {...c} />}</Scene>
        <Scene start={47.42} end={53.12} trans="ghost" bg="#141a46" mood="nightMoon">{(c) => <S10 {...c} />}</Scene>
        <Scene start={53.12} end={65.22} trans="zoom" bg="#f3dcc0" mood="officeWarm">{(c) => <S11 {...c} />}</Scene>
        <Scene start={65.22} end={70.12} trans="ghost" bg="#141a46" mood="nightMoon">{(c) => <S12 {...c} />}</Scene>
        <Scene start={70.12} end={73.78} trans="flash" bg="#1c1424" mood="dramatic" flashAt={[71.79]}>{(c) => <S13a {...c} />}</Scene>
        <Scene start={73.78} end={77.2} trans="flash" bg="#ffb46a" mood="golden">{(c) => <S13b {...c} />}</Scene>
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
