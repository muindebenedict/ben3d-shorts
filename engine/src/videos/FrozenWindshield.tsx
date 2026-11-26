// "Boiling water on a frozen windshield" — 8 scenes, 9:16 720x1280 30fps, 48.54 s voiceover (trimmed).
// S1 hook: macro on the kettle mid-pour onto the iced windshield -> pull back to the grinning hero; a hairline tick at "destroyed".
// S2 flashback, blue dawn: porch clock 8:57 -> hero staring at his iced car (watch check, breath) -> turns to the steaming kettle in the kitchen window.
// S3 first-person from the driver's seat: the frost sheet melts away, the beaming hero appears with the kettle, sun breaks through -> "CRACK" (peak 1).
// S4 flat-lay square to the glass: the spiderweb races across the whole windshield -> swing to the hero: jump-back, kettle drops into the snow.
// S5 lab demo: a glass block on a hot plate expands (thermometer up), then frosts and shrinks; ruler + arrows show the size change.
// S6 giant cross-section: the hero stands on a two-layer glass slab and pours; the hot top layer stretches, the icy layer stays -> the slab bends.
// S7 arena: HOT vs ICE tug-of-war on a glass bar; THERMAL SHOCK board; the bar rips apart (peak 2) -> split-flap shows 3 milliseconds.
// S8 payoff: macro on the kettle in the snow -> pull back to the deflated hero holding a $500 glass bill next to the cracked car.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface } from "../style/toon";
import { Look, INK8 } from "../style/puppet";
import { Person, V3, PERSON_H, DESK_H, MoodLights, MoodGrade, MoodSky, LightShafts, Embers, MOODS, MoodName, moodTint, seg, lerp, clamp } from "../style/kit";
import { Shelf, Frame, Plant, Rug } from "../style/props";
import { Cam, Key, camAt, FaceGroup, hand, StreetLamp, Hydrant, Building, FlipCounter, Callout, Arrow3D, Shovel, Shockwave, SpotCone, Extrude } from "../style/extra";
import { SPlane, GlowS, ClockFace, Vial, HandGrip, DeskLamp, Ring } from "../style/extra2";
import { Sedan, ShieldState, shieldPoint, handWorld, Kettle, kettleSpout, WaterStream, Steam, Breath, Snowfall, Snowman, Mailbox, Thermometer, GlassBlock, Receipt, Pine } from "../style/extra3";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8, PI = Math.PI, H = PERSON_H;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
export const CUTS = [0, 5.95, 11.0, 18.55, 24.55, 29.1, 37.86, 43.7, 48.6];
// word anchors (s, from words.json)
const W = { destroyed: 4.73, late: 6.15, staring: 7.02, ice: 8.32, thought: 8.94, ultimate: 9.9, shortcut: 10.33, one: 11.26, glorious: 11.66, magic: 13.91, frost: 14.96, melted: 15.46, glass: 16.45, then: 17.19, crack: 17.95,
  giant: 18.71, spiderweb: 19.33, exploded: 20.78, entire: 22.02, front: 23.56, eyes: 23.99, you: 24.65, glassB: 25.34, expands: 25.72, heats: 26.67, shrinks: 27.55, freezes: 28.35,
  slams: 30.1, freezing: 30.92, top: 32.13, expand: 33.22, instantly: 33.85, icy: 34.97, underneath: 35.65, frozen: 36.74, solid: 37.2, violent: 38.13, tug: 38.71, thermal: 39.77, shock: 40.24, rips: 41.21, apart: 42.07, milli: 42.62,
  save: 44.24, five: 44.53, kettle: 45.43, cost: 46.42, dollar: 46.94, windshield: 47.87 };

/* ---------- scene wrapper (transitions + v8 mood grade) ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood: MoodName; flashAt?: number[]; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, mood, flashAt = [], children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} mood={mood} flashAt={flashAt} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; mood: MoodName; flashAt: number[]; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, mood, flashAt, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  const flash = flashAt.reduce((m, ft) => Math.max(m, t >= ft ? Math.exp(-(t - ft) * 7) : 0), 0);
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 260 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      <MoodGrade mood={mood} t={t} flash={flash} strength={0.85} />
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- cast ---------- */
const hero: Look = { skin: "", body: "#2d5aa8", outfit: "tunic", pattern: "quilt", belt: "#24467f", torso: "bean", lower: "#2b2f3e", hair: "messy", hairColor: "#5a3420", scarf: "#ffc23a", scarfStripe: "#e5233a" };
const prof: Look = { skin: "", body: "#f4f6fb", outfit: "labcoat", shirt: "#2f9e6a", hair: "curlyBig", hairColor: "#b9bcc6", glasses: "rect", pen: "#e5233a", badge: "#2fd46a", torso: "bean" };
const hotGuy: Look = { skin: "", body: "#e5483f", outfit: "tee", torso: "bean", lower: "#7a1f1a", hair: "tuft", hairColor: "#3b2416", headset: undefined };
const iceGuy: Look = { skin: "", body: "#8fd3ff", outfit: "hoodie", torso: "bean", lower: "#2b4a7a", hair: "short", hairColor: "#2a1a12", hat: "#f4f8ff", hatStyle: "dome", hatBand: "#2f6bff", scarf: "#2f6bff" };

/* ---------- shared yard geometry: car at the origin (front +z), hero beside the front fender ---------- */
const CS = 1.2, KS = 0.85; // hero car + kettle scale (cartoon-sized so the windshield reads)
const G: V3 = [2.6, 0, 3.0];
const HIT_UV: [number, number] = [0.86, 0.72];
const HIT = shieldPoint(HIT_UV[0], HIT_UV[1], 0.04, CS);
const POUR: [number, number] = [0.3, 0.84];
const rightOf = (k: Key | ReturnType<typeof camAt>): V3 => { const fx = k.look[0] - k.pos[0], fz = k.look[2] - k.pos[2], L = Math.hypot(fx, fz) || 1; return [-fz / L, 0, fx / L]; };
// hero pours toward HIT: flip from the camera side, hand in world space, kettle yaw toward the glass, spout tip
const pourRig = (t: number, keys: Key[], tgt: [number, number], tilt: number, p: V3 = G, aim: V3 = HIT, s = KS) => {
  const ck = camAt(t, keys), r = rightOf(ck), flip = (aim[0] - p[0]) * r[0] + (aim[2] - p[2]) * r[2] < 0;
  // billboard hands only move in the screen plane: push the held kettle along the view axis toward the target (dz)
  const yawB = Math.atan2(ck.pos[0] - p[0], ck.pos[2] - p[2]), dz = clamp(((aim[0] - p[0]) * Math.sin(yawB) + (aim[2] - p[2]) * Math.cos(yawB)) * 0.55, -0.45, 1.6);
  const hw = handWorld(p, H, tgt, ck.pos as V3, dz, flip), hk: V3 = [hw[0], hw[1] - 0.04, hw[2]];
  const yaw = Math.atan2(-(aim[2] - hk[2]), aim[0] - hk[0]);
  return { flip, hand: hk, yaw, spout: kettleSpout(hk, yaw, tilt, s), s };
};

const Pane = (txt: string, bg: string, fg: string, size: number) => (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = INK8; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };

const House: React.FC<{ p: V3; w?: number; M: MoodName; rotY?: number; lit?: number }> = ({ p, w = 12, M, rotY = 0, lit = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Surface p={[0, 2.6, 0]} s={[w, 5.2]} kind="wood" a={moodTint("#5a7fb8", M, 0.3)} b={moodTint("#5277b0", M, 0.3)} unit={0.9} />
    <Box p={[0, 0.25, 0.05]} s={[w + 0.2, 0.5, 0.2]} color="#e8ecf4" line={3} />
    <Extrude p={[0, 5.2, -1.5]} depth={3.2} color="#7a3a34" pts={[[-w / 2 - 0.6, 0], [w / 2 + 0.6, 0], [0, 3.0]]} />
    <Extrude p={[0, 5.45, -1.45]} depth={3.3} color="#f3f8ff" s={1} pts={[[-w / 2 - 0.5, 0], [-w / 2 + 0.3, 0], [0, 2.55], [w / 2 - 0.3, 0], [w / 2 + 0.5, 0], [0, 2.9]]} />
    {[-3.6, 3.6].map((x) => <React.Fragment key={x}><Box p={[x, 2.9, 0.06]} s={[2.0, 1.8, 0.1]} color="#f2f2f6" line={3} /><SPlane k={"win" + M + lit} p={[x, 2.9, 0.13]} s={[1.7, 1.5]} px={[170, 150]} draw={(c, Wd, Hd) => { const g = c.createLinearGradient(0, 0, 0, Hd); g.addColorStop(0, lit ? "#ffd98a" : "#5a6a8a"); g.addColorStop(1, lit ? "#ff9a4a" : "#3a4a6a"); c.fillStyle = g; c.fillRect(0, 0, Wd, Hd); c.strokeStyle = INK8; c.lineWidth = 7; c.strokeRect(3, 3, Wd - 6, Hd - 6); c.beginPath(); c.moveTo(Wd / 2, 0); c.lineTo(Wd / 2, Hd); c.moveTo(0, Hd / 2); c.lineTo(Wd, Hd / 2); c.stroke(); }} /><Box p={[x, 1.92, 0.25]} s={[2.2, 0.16, 0.4]} color="#f3f8ff" line={2} /></React.Fragment>)}
    {lit ? [-3.6, 3.6].map((x) => <GlowS key={"g" + x} p={[x, 2.9, 0.5]} r={1.6} color="rgba(255,200,120,1)" o={0.35 * lit} />) : null}
    <Box p={[0, 1.75, 0.08]} s={[1.8, 3.5, 0.12]} color="#c8402e" line={3} /><Ball p={[0.6, 1.75, 0.2]} r={0.08} color="#e9b93a" ink={0.02} />
    <Box p={[0, 3.75, 0.3]} s={[2.6, 0.12, 1.0]} color="#e8ecf4" line={2} /><Box p={[0, 3.86, 0.3]} s={[2.6, 0.1, 1.0]} color="#f3f8ff" line={2} />
  </group>
);

const Yard: React.FC<{ t: number; M: MoodName; snow?: number; across?: boolean }> = ({ t, M, snow = 1, across = true }) => (<>
  <Surface p={[0, 0, 0]} s={[90, 90]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#eef4ff", M, 0.25)} b="#000" />
  <Surface p={[0, 0.01, -1]} s={[5.8, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#c9d3e4", M, 0.3)} b={moodTint("#bcc7da", M, 0.3)} unit={2.2} />
  {[-1.62, 1.62].map((x) => <Surface key={x} p={[x, 0.015, 3]} s={[0.55, 12]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#7d889e", M, 0.3)} b="#000" />)}
  {/* snow mounds along the drive */}
  {[[-3.4, 2.5, 1.2], [-3.6, -1.5, 1.0], [3.6, -2.2, 1.1], [-3.2, 6.5, 0.9], [4.4, 5.8, 0.8], [-6, -3, 1.6]].map(([x, z, r], i) => <Ball key={"m" + i} p={[x, 0, z]} r={r} s={[1.7, 0.55, 1.2]} color="#f3f8ff" ink={0.03} />)}
  <House p={[-1, 0, -11]} M={M} />
  {[[-8, -6, 1.3], [8, -8, 1.5], [-10, 3, 1.2], [9.5, 1.5, 1.1], [7, -13, 1.6], [-12, -12, 1.8], [12, -4, 1.3]].map(([x, z, s], i) => <Pine key={"p" + i} p={[x, 0, z]} s={s} />)}
  <Snowman p={[-5.2, 0, 4.2]} s={1.05} />
  <Mailbox p={[4.4, 0, 8.0]} />
  <Shovel p={[3.6, 1.0, -1.2]} rot={[0.15, 0.4, 0.25]} />
  <Box p={[-3.0, 0.2, 1.0]} s={[0.8, 0.12, 1.7]} rot={[0, 0.4, 0]} color="#e5233a" line={3} />
  {Array.from({ length: 9 }, (_, i) => <Box key={"f" + i} p={[-8 + i * 2, 0.6, -7.5]} s={[0.14, 1.2, 0.14]} color="#f2f2f6" line={2} />)}
  <Box p={[0, 1.0, -7.5]} s={[16, 0.12, 0.08]} color="#f2f2f6" line={2} />
  <StreetLamp p={[5.8, 0, 9.0]} on={M === "nightMoon" ? 1 : 0.2} />
  {across ? <>
    <Surface p={[0, 0.02, 12.5]} s={[90, 5]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#6a7488", M, 0.3)} b="#000" />
    <Hydrant p={[-5.5, 0, 9.4]} />
    {[[-9, 5.5, "#c46a4a"], [-2, 7, "#5a8a6a"], [5, 6, "#b88a3a"], [12, 7.5, "#6a6aa8"]].map(([x, hh, col], i) => <group key={"b" + i} position={[x as number, 0, 20]} rotation={[0, PI, 0]}><Building p={[0, 0, 0]} s={[6, hh as number, 4]} color={col as string} seed={i + 2} lit={M === "nightMoon" ? 0.5 : 0.2} /></group>)}
    {[[-5, 17], [1.5, 16.5], [8.5, 17]].map(([x, z], i) => <Pine key={"pa" + i} p={[x, 0, z]} s={1.4} />)}
  </> : null}
  <MoodSky mood={M} p={[0, 18, -60]} s={[200, 80]} body={[0.32, 0.48]} />
  <Snowfall t={t} c={[0, 0, 2]} area={[22, 12, 18]} n={snow ? 70 : 0} r={0.06} speed={0.7} />
</>);

/* ======================= S1: hook — mid-pour macro -> pull back ======================= */
const K1: Key[] = [
  { t: 0, pos: [1.0, 3.5, 9.6], look: [1.9, 2.6, 2.2], fov: 44 },
  { t: 3.2, pos: [1.15, 3.45, 8.7], look: [1.88, 2.65, 2.1], fov: 42 },
  { t: 5.95, pos: [1.2, 3.4, 8.3], look: [1.86, 2.65, 2.1], fov: 41 },
];
const S1: React.FC<Ctx> = ({ t, f }) => {
  const M = "golden" as const, ld = MOODS[M].lightDir, hitT = 4.21; // crack lands on "instantly"
  const hit = t >= hitT, dt = t - hitT, tilt = hit ? lerp(0.78, 0.12, seg(t, hitT + 0.05, hitT + 0.35)) : 0.78;
  const arm: [number, number] = POUR;
  const R = pourRig(t, K1, arm, tilt);
  const crack = hit ? 0.14 * seg(t, hitT, hitT + 0.1, Easing.out(Easing.quad)) + 0.04 * seg(t, hitT + 0.1, 5.95) : 0;
  const st: ShieldState = { frost: 1, melt: lerp(0.08, 0.42, seg(t, 0, 5.9, Easing.inOut(Easing.quad))), wet: 1, crack, at: HIT_UV, t };
  // reaction: anticipation squash -> small hop back -> landing squash, then frozen in shock
  const squash = hit ? (dt < 0.08 ? -0.1 : dt < 0.4 ? 0.06 : dt < 0.55 ? -0.08 * (1 - (dt - 0.4) / 0.15) : 0) : 0, air = hit ? Math.sin(clamp((dt - 0.08) / 0.32) * PI) * 0.18 : 0;
  return (<>
    <Cam t={t} keys={K1} fovKick={[hitT]} impacts={[[hitT, 0.02]]} />
    <MoodLights mood={M} />
    <Yard t={t} M={M} />
    <Sedan p={[0, 0, 0]} s={CS} shield={st} snow={1} sideFrost={0.75} />
    <Person p={G} h={H} look={hero} f={f} pose={{ mood: hit ? "shock" : "grin", flip: R.flip, armR: arm, armRK: 1, lightDir: ld, stance: hit ? "stand" : "lean", lean: 0.12, lookX: hit ? 0.7 : 0.4, squash, air, nerv: hit ? 0.65 : 0, sweat: hit ? seg(t, hitT + 0.1, hitT + 0.4) * 0.8 : 0 }} />
    <Kettle p={R.hand} yaw={R.yaw} tilt={tilt} s={R.s} />
    {!hit || dt < 0.3 ? <WaterStream a={R.spout} b={HIT} t={t} r={0.06} k={hit ? 1 - seg(t, hitT, hitT + 0.3) : 1} /> : null}
    <Steam p={HIT} t={t} n={14} rate={0.9} r={0.55} rise={1.8} spread={0.5} o={0.85} />
    <Steam p={R.spout} t={t + 0.4} n={6} rate={0.8} r={0.28} rise={0.9} spread={0.2} o={0.6} />
    <Breath p={[G[0] + (R.flip ? -0.25 : 0.25), 2.75, G[2]]} t={t} dir={R.flip ? -1 : 1} />
    <LightShafts mood={M} p={[-6, 9, -4]} t={t} n={3} len={12} w={1.6} spread={2.2} o={0.3} />
  </>);
};

/* ======================= S2: dawn porch — clock -> hero staring -> kettle in the window ======================= */
const K2: Key[] = [
  { t: 5.95, pos: [-1.8, 5.1, -0.1], look: [-2.0, 5.05, -3.9], fov: 42 },
  { t: 6.9, pos: [-1.0, 4.6, 2.8], look: [-0.4, 3.9, -3.9], fov: 44 },
  { t: 8.4, pos: [2.2, 3.3, 11.2], look: [3.2, 2.2, 0.2], fov: 48 },
  { t: 9.6, pos: [1.8, 3.2, 9.0], look: [1.9, 2.7, -1.6], fov: 44 },
  { t: 11.0, pos: [2.4, 3.25, 4.9], look: [1.95, 3.05, -4.0], fov: 40 },
];
const S2: React.FC<Ctx> = ({ t, f }) => {
  const M = "nightMoon" as const, ld = MOODS[M].lightDir, P: V3 = [1.2, 0, 1.8];
  const watch = seg(t, 6.35, 6.7) * (1 - seg(t, 7.5, 7.8)), turn = t > W.thought + 0.1;
  const min = t < W.late + 0.1 ? 57 : 58;
  const st: ShieldState = { frost: 1, melt: 0, crack: 0, t };
  const idea = seg(t, W.ultimate, W.ultimate + 0.3);
  return (<>
    <Cam t={t} keys={K2} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 18, -60]} s={[200, 80]} body={[0.7, 0.62]} />
    <Surface p={[0, 0, 0]} s={[90, 90]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#dfe8ff", M, 0.35)} b="#000" />
    <Surface p={[2, 0.01, 1]} s={[6, 9]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#b8c4dc", M, 0.35)} b={moodTint("#aab6d0", M, 0.35)} unit={2} />
    {/* house front: siding wall with a real window opening into the warm kitchen */}
    <group position={[0, 0, -4]}>
      <Surface p={[-5.0, 3.5, 0]} s={[8, 7]} kind="wood" a={moodTint("#5a7fb8", M, 0.3)} b={moodTint("#5277b0", M, 0.3)} unit={0.9} />
      <Surface p={[5.7, 3.5, 0]} s={[5.4, 7]} kind="wood" a={moodTint("#5a7fb8", M, 0.3)} b={moodTint("#5277b0", M, 0.3)} unit={0.9} />
      <Surface p={[1.95, 1.0, 0]} s={[2.1, 2.0]} kind="wood" a={moodTint("#5a7fb8", M, 0.3)} b={moodTint("#5277b0", M, 0.3)} unit={0.9} />
      <Surface p={[1.95, 5.75, 0]} s={[2.1, 2.5]} kind="wood" a={moodTint("#5a7fb8", M, 0.3)} b={moodTint("#5277b0", M, 0.3)} unit={0.9} />
      {/* window frame + glass + sill with snow */}
      <Box p={[1.95, 2.0, 0.05]} s={[2.3, 0.16, 0.35]} color="#f2f2f6" line={3} /><Box p={[1.95, 4.5, 0.05]} s={[2.3, 0.16, 0.2]} color="#f2f2f6" line={3} />
      {[0.9, 3.0].map((x) => <Box key={x} p={[x, 3.25, 0.05]} s={[0.16, 2.6, 0.2]} color="#f2f2f6" line={3} />)}
      <Box p={[1.95, 3.25, 0.05]} s={[0.07, 2.4, 0.08]} color="#f2f2f6" line={2} /><Box p={[1.95, 2.15, 0.25]} s={[2.3, 0.14, 0.45]} color="#f3f8ff" line={2} />
      {/* kitchen behind the window: back wall, cabinets, stove + kettle whistling */}
      <SPlane k="kitchen81" p={[1.95, 3.2, -2.2]} s={[4.5, 4.2]} px={[450, 420]} draw={(c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ffd88a"); g.addColorStop(1, "#ff9e52"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#e9f2f0"; for (let x = 0; x < w; x += 40) for (let y = h * 0.42; y < h * 0.7; y += 40) { c.fillRect(x + 2, y + 2, 36, 36); } c.fillStyle = "#3f8a7a"; c.fillRect(0, 0, w, h * 0.3); c.strokeStyle = INK8; c.lineWidth = 6; for (let x = 0; x <= w; x += w / 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * 0.3); c.stroke(); } c.beginPath(); c.moveTo(0, h * 0.3); c.lineTo(w, h * 0.3); c.stroke(); c.fillStyle = "#e9b93a"; for (let x = w / 8; x < w; x += w / 4) c.fillRect(x - 12, h * 0.2, 24, 8); }} />
      <Box p={[1.95, 1.2, -1.1]} s={[2.6, 2.4, 1.2]} color="#e9e4dc" line={3} />
      <Box p={[1.95, 2.44, -1.1]} s={[2.7, 0.1, 1.3]} color="#2b2f3e" line={2} />
      {[1.45, 2.45].map((x) => <Ring key={x} p={[x, 2.5, -1.0]} r={0.3} tube={0.035} color="#3a3d4a" rot={[PI / 2, 0, 0]} />)}
      <GlowS p={[2.45, 2.55, -1.0]} r={0.5} color="rgba(80,140,255,1)" o={0.7} />
      <Kettle p={[2.45, 3.48, -1.0]} yaw={0.4} s={1.0} />
      <Steam p={[2.95, 3.05, -0.9]} t={t} n={12} rate={1.2} r={0.35} rise={1.4} spread={0.3} o={0.9} on={1 + idea * 0.5} />
      <GlowS p={[1.95, 3.3, -0.4]} r={2.4} color="rgba(255,190,110,1)" o={0.55 + idea * 0.35} />
      <SPlane k="wfrost81" p={[1.95, 3.25, 0.12]} s={[1.95, 2.35]} px={[195, 235]} draw={(c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75); g.addColorStop(0, "rgba(230,240,255,0)"); g.addColorStop(1, "rgba(230,240,255,.85)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }} />
      {/* door + porch light + wall clock above the door */}
      <Box p={[-2.0, 1.9, 0.08]} s={[2.0, 3.8, 0.16]} color="#c8402e" line={3} /><Box p={[-2.0, 3.9, 0.12]} s={[2.4, 0.2, 0.24]} color="#f2f2f6" line={2} />
      {[-3.12, -0.88].map((x) => <Box key={x} p={[x, 1.95, 0.1]} s={[0.2, 3.95, 0.2]} color="#f2f2f6" line={2} />)}
      <Ball p={[-1.35, 1.85, 0.25]} r={0.09} color="#e9b93a" ink={0.02} /><Box p={[-2.0, 2.6, 0.18]} s={[1.0, 0.6, 0.04]} color="#a83426" line={2} />
      <Box p={[-3.6, 3.2, 0.2]} s={[0.3, 0.45, 0.3]} color="#2b2f3e" line={2} /><GlowS p={[-3.6, 3.2, 0.45]} r={1.0} color="rgba(255,200,120,1)" o={0.8} />
      <ClockFace p={[-2.0, 5.2, 0.12]} r={0.75} h={8} m={min} />
      <Box p={[-2.0, 5.2, 0.06]} s={[1.75, 1.75, 0.08]} color="#b0703a" line={3} />
      <Box p={[-1.3, 0.15, 1.0]} s={[4.6, 0.3, 2.0]} color="#9aa3b8" line={3} /><Box p={[-1.3, 0.33, 1.0]} s={[4.6, 0.06, 2.0]} color="#f3f8ff" line={2} />
      <Box p={[0, 7.1, 0.4]} s={[16, 0.3, 1.0]} color="#7a3a34" line={3} /><Box p={[0, 7.3, 0.4]} s={[16, 0.2, 1.0]} color="#f3f8ff" line={2} />
      {Array.from({ length: 12 }, (_, i) => <Cyl key={i} p={[-7 + i * 1.3 + (i % 3) * 0.2, 6.6 + (i % 2) * 0.1, 0.85]} rt={0.06} rb={0} h={0.6 + (i % 4) * 0.2} color="#dff4ff" line={1} />)}
      <Plant p={[-3.7, 0.3, 1.2]} s={0.9} />
    </group>
    {/* iced car in the drive, front toward the house side of the frame */}
    <Sedan p={[5.6, 0, 0.6]} yaw={-0.55} s={CS} shield={st} snow={1.2} sideFrost={1} />
    <Pine p={[-7.5, 0, -2]} s={1.4} /><Pine p={[11, 0, -3]} s={1.6} /><Snowman p={[-5.2, 0, 2.8]} s={1} /><Mailbox p={[-1.2, 0, 5.8]} />
    <Person p={P} h={H} look={hero} f={f} pose={{ mood: turn ? (t > W.ultimate ? "smirk" : "focus") : "worry", flip: turn, lookX: turn ? 0.6 : 0.5, nerv: turn ? 0 : 0.35, armL: watch > 0.01 ? [0.04, 0.66] : undefined, armLK: watch, arms: turn ? "down" : "chest", armK: turn ? 0 : 0.8, lightDir: ld, blink: true }} />
    <Breath p={[P[0] + (turn ? -0.3 : 0.3), 2.75, P[2] + 0.1]} t={t} dir={turn ? -1 : 1} period={1.1} />
    <StreetLamp p={[-6.5, 0, 3.5]} on={1} />
    <Snowfall t={t} c={[0, 0, 2]} area={[20, 12, 14]} n={60} r={0.05} speed={0.6} />
  </>);
};

/* ======================= S3: driver's-seat POV — frost melts, hero appears, CRACK ======================= */
const K3: Key[] = ([
  { t: 11.0, pos: [-0.85, 2.45, -0.75], look: [2.0, 2.25, 2.9], fov: 58 },
  { t: 14.5, pos: [-0.8, 2.45, -0.55], look: [2.05, 2.3, 2.9], fov: 54 },
  { t: 17.9, pos: [-0.75, 2.46, -0.3], look: [2.1, 2.35, 2.9], fov: 48 },
  { t: 18.6, pos: [-0.75, 2.46, -0.32], look: [2.1, 2.35, 2.9], fov: 50 },
] as Key[]).map((k) => ({ ...k, pos: k.pos.map((v) => v * CS) as V3, look: [2.95, 2.85, 3.0] as V3 }))
const S3: React.FC<Ctx> = ({ t, f }) => {
  const M = "golden" as const, ld = MOODS[M].lightDir;
  const R = pourRig(t, K3, [0.14, 0.86], 0.78);
  const melt = seg(t, 11.3, 15.4, Easing.inOut(Easing.quad)), frost = 1 - seg(t, 14.2, 16.2, Easing.inOut(Easing.quad)) * 0.93;
  const crack = t < W.crack ? 0 : 0.1 * seg(t, W.crack, W.crack + 0.07) + 0.08 * seg(t, W.crack + 0.07, 18.55);
  const sun = seg(t, W.glorious - 0.2, W.glorious + 0.6), sparkle = seg(t, W.magic - 0.1, W.magic + 0.3) * (1 - seg(t, 16.3, 16.9));
  const st: ShieldState = { frost, melt, wet: 1, crack, at: HIT_UV, t };
  const mood = t >= W.crack + 0.05 ? "shock" : t > 12 ? "beam" : "grin";
  return (<>
    <Cam t={t} keys={K3} impacts={[[W.crack, 0.05]]} fovKick={[W.crack]} />
    <MoodLights mood={M} />
    <Yard t={t} M={M} snow={1} />
    <Sedan p={[0, 0, 0]} s={CS} shield={st} snow={1} sideFrost={0.85} />
    <Person p={G} h={H} look={hero} f={f} pose={{ mood, flip: R.flip, armR: POUR, armRK: 1, lightDir: ld, stance: "lean", lean: 0.12, lookX: 0.2, squash: t > W.crack ? -0.06 * Math.exp(-(t - W.crack) * 6) : 0 }} />
    <Kettle p={R.hand} yaw={R.yaw} tilt={t < W.then ? 0.78 : lerp(0.78, 0.3, seg(t, W.then, W.then + 0.5))} s={R.s} />
    {t < W.then + 0.3 ? <WaterStream a={R.spout} b={HIT} t={t} r={0.05} k={1 - seg(t, W.then, W.then + 0.3)} /> : null}
    <Steam p={HIT} t={t} n={12} rate={0.8} r={0.5} rise={1.6} spread={0.5} o={0.6 * (1 - melt * 0.4)} />
    {/* sun breaking through over the rooftops at "glorious" */}
    <GlowS p={[3.5, 7.5, 24]} r={9} color="rgba(255,214,140,1)" o={0.25 + 0.55 * sun} />
    <LightShafts mood={M} p={[3, 8, 12]} t={t} n={3} len={12} w={1.4} spread={1.8} o={0.12 + 0.3 * sun} yaw={PI} />
    {sparkle > 0.01 ? <Embers t={t} c={[0.9, 1.8, 1.2]} area={[2.6, 1.6, 0.6]} n={16} rgb="255,236,170" r={0.08} rise={0.5} o={sparkle} /> : null}
  </>);
};

/* ======================= S4: flat-lay on the glass -> spiderweb -> swing to the hero (jump-back, kettle drop) ======================= */
const SC = shieldPoint(0.5, 0.5, 0, CS);
const SN: V3 = [0, -Math.sin(-0.84), Math.cos(-0.84)]; // approx windshield normal (matches SHIELD.normal)
const K4: Key[] = [
  { t: 18.55, pos: [SC[0] + SN[0] * 6.5, SC[1] + SN[1] * 6.5, SC[2] + SN[2] * 6.5], look: SC, fov: 34, up: [0, 0.67, -0.74] },
  { t: 21.2, pos: [SC[0] + SN[0] * 7.4 + 0.4, SC[1] + SN[1] * 7.4, SC[2] + SN[2] * 7.4], look: [SC[0] + 0.2, SC[1], SC[2]], fov: 38, up: [0, 0.67, -0.74] },
  { t: 22.6, pos: [0.2, 3.3, 10.4], look: [2.2, 2.4, 2.6], fov: 46, up: [0, 1, 0] },
  { t: 24.6, pos: [0.8, 3.1, 9.4], look: [2.4, 2.5, 2.8], fov: 44, up: [0, 1, 0] },
];
const S4: React.FC<Ctx> = ({ t, f }) => {
  const M = "stormRain" as const, ld = MOODS[M].lightDir;
  const crack = lerp(0.18, 1, seg(t, W.spiderweb - 0.1, W.entire + 0.4, Easing.out(Easing.quad)));
  const st: ShieldState = { frost: 0.08, melt: 1, wet: 0.6, crack, at: HIT_UV, t };
  // hero: shock beat -> jump back with anticipation, kettle released at the top of the hop
  const t0 = 19.05, jump = seg(t, t0 + 0.12, t0 + 0.5, Easing.inOut(Easing.quad)), air = Math.sin(clamp((t - t0 - 0.12) / 0.42) * PI) * 0.55;
  const P: V3 = [G[0] + 0.55 * jump, 0, G[2] + 0.75 * jump];
  const ant = t > t0 && t < t0 + 0.12 ? -0.1 : t > t0 + 0.54 && t < t0 + 0.75 ? -0.12 * (1 - (t - t0 - 0.54) / 0.21) : 0;
  const R = pourRig(Math.min(t, t0), K4, [0.28, 0.6], 0.2);
  const rel = t0 + 0.2, kt = t - rel, holding = t < rel;
  const k0 = pourRig(rel, K4, [0.28, 0.6], 0.2).hand;
  const g = 9.8 * 1.9, vy = 2.2, vx = 0.9, vz = 0.7, land = (vy + Math.sqrt(vy * vy + 2 * g * (k0[1] - 0.38))) / g;
  const kp: V3 = holding ? R.hand : kt < land ? [k0[0] + vx * kt, k0[1] + vy * kt - 0.5 * g * kt * kt, k0[2] + vz * kt] : [k0[0] + vx * land, 0.38 + Math.abs(Math.sin((kt - land) * 9)) * 0.25 * Math.exp(-(kt - land) * 6), k0[2] + vz * land];
  const kTilt = holding ? 0.2 : Math.min(kt, land) * 7 + (kt > land ? 0 : 0);
  const restTilt = kt > land ? lerp(Math.min(kt, land) * 7, PI / 2, seg(t, rel + land, rel + land + 0.25)) : kTilt;
  const head = t > t0 + 0.4;
  return (<>
    <Cam t={t} keys={K4} />
    <MoodLights mood={M} />
    <Yard t={t} M={M} />
    <Sedan p={[0, 0, 0]} s={CS} shield={st} snow={1} sideFrost={0.85} />
    <Person p={P} h={H} look={hero} f={f} pose={{ mood: "shock", flip: R.flip, air: air, squash: ant, arms: head ? "head" : "down", armK: head ? seg(t, t0 + 0.4, t0 + 0.6) : 0, armR: holding ? [0.28, 0.6] : undefined, armRK: holding ? 1 : 0, nerv: head ? 0.6 : 0.2, sweat: head ? 0.7 : 0, lightDir: ld, lookX: -0.3 }} />
    <Kettle p={kp} yaw={R.yaw} tilt={restTilt} s={KS} />
    {!holding && kt > land ? <Steam p={[kp[0] + 0.2, 0.3, kp[2]]} t={t} n={6} rate={0.7} r={0.3} rise={0.9} o={0.5} /> : null}
    {!holding && kt > land && kt < land + 0.6 ? <Snowfall t={kt} c={[kp[0], 0, kp[2]]} area={[0.8, 0.6, 0.8]} n={10} r={0.07} speed={-0.6} /> : null}
    <Breath p={[P[0] + (R.flip ? -0.3 : 0.3), 2.75 + air * H * 0.3, P[2]]} t={t} dir={R.flip ? -1 : 1} period={0.8} />
  </>);
};

/* ======================= S5: lab demo — glass expands when heated, shrinks when frozen ======================= */
const K5: Key[] = [
  { t: 24.55, pos: [0.9, 3.6, 10.8], look: [0.3, 2.4, 0], fov: 46 },
  { t: 26.0, pos: [0.0, 2.9, 8.8], look: [-0.1, 2.0, 0], fov: 44 },
  { t: 29.2, pos: [0.2, 2.8, 8.8], look: [0.4, 2.0, 0], fov: 44 },
];
const S5: React.FC<Ctx> = ({ t, f }) => {
  const M = "officeWarm" as const, ld = MOODS[M].lightDir;
  const heat = seg(t, W.expands - 0.1, W.heats + 0.3) * (1 - seg(t, W.shrinks - 0.1, W.shrinks + 0.4)), cold = seg(t, W.shrinks - 0.1, W.freezes + 0.3);
  const sx = 1 + 0.32 * seg(t, W.expands, W.heats + 0.4, Easing.inOut(Easing.quad)) - 0.52 * seg(t, W.shrinks, W.freezes + 0.2, Easing.inOut(Easing.quad));
  const BW = 1.7, BH = 0.9, top = DESK_H + 0.22, bp: V3 = [-0.4, top + BH * (1 + (sx - 1) * 0.5) / 2, 0.1];
  const prP: V3 = [2.3, 0, -1.1];
  return (<>
    <Cam t={t} keys={K5} />
    <MoodLights mood={M} />
    <Surface p={[0, 0, 0]} s={[30, 30]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#e9e4dc", M)} b={moodTint("#d8d2c8", M)} unit={1.4} />
    <Surface p={[0, 5, -3.2]} s={[30, 10]} kind="wood" a={moodTint("#2f6f6a", M, 0.25)} b={moodTint("#2a6560", M, 0.25)} unit={1.4} />
    <Box p={[0, 0.25, -3.12]} s={[30, 0.5, 0.12]} color="#7a4a2a" line={3} />
    <SPlane k="labsign81" p={[-0.2, 5.6, -3.1]} s={[3.6, 0.9]} px={[360, 90]} draw={Pane("THERMAL LAB", "#fffaf0", "#c8102e", 52)} />
    <Box p={[-4.2, 3.6, -3.1]} s={[2.4, 2.6, 0.1]} color="#5a3a24" line={3} /><SPlane k="labwin81" p={[-4.2, 3.6, -3.0]} s={[2.2, 2.4]} px={[220, 240]} draw={(c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#9ec8ff"); g.addColorStop(1, "#e6f0ff"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 53) % w, (i * 97) % h, 3, 0, 7); c.fill(); } c.fillStyle = "#f3f8ff"; c.fillRect(0, h * 0.82, w, h); c.strokeStyle = INK8; c.lineWidth = 7; c.strokeRect(3, 3, w - 6, h - 6); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); }} />
    <LightShafts mood={M} p={[-4.0, 5.0, -2.6]} t={t} n={3} len={8} w={0.9} spread={0.7} o={0.35} />
    <Shelf p={[4.2, 0, -2.7]} w={2.4} rows={4} seed={8} wood="#6a4026" />
    {[[3.4, 2.62], [4.0, 2.62], [4.7, 2.62], [3.6, 3.55], [4.4, 3.55]].map(([x, y], i) => <Vial key={i} p={[x, y, -2.5]} s={1.2} liquid={["#5fd8ff", "#ff7a2a", "#2fd46a", "#e5233a", "#ffc23a"][i]} />)}
    <Frame p={[2.3, 4.6, -3.1]} s={[1.3, 0.95]} art={2} /><Plant p={[-6.2, 0, -2.2]} s={1.3} />
    <Box p={[-2.6, 0.6, -2.7]} s={[0.5, 1.2, 0.5]} color="#e5233a" line={3} />
    {/* lab bench */}
    <Box p={[0, DESK_H - 0.08, 0]} s={[6.4, 0.16, 2.0]} color="#3a3d4a" line={4} />
    <Surface p={[0, (DESK_H - 0.16) / 2, 1.01]} s={[6.4, DESK_H - 0.16]} kind="wood" a="#e9e4dc" b="#ddd6cc" unit={1.0} />
    {/* hot plate: coil glows with heat */}
    <Box p={[-0.4, DESK_H + 0.1, 0.1]} s={[2.4, 0.2, 1.2]} color="#2b2f3e" line={3} />
    <SPlane k="coil81" p={[-0.4, DESK_H + 0.205, 0.1]} rot={[-PI / 2, 0, 0]} s={[2.0, 1.0]} px={[200, 100]} draw={(c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "#ff5a20"; c.lineWidth = 8; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(15, 12 + i * 19); c.lineTo(w - 15, 12 + i * 19); } c.stroke(); }} o={0.15 + 0.85 * heat} />
    <GlowS p={[-0.4, DESK_H + 0.45, 0.4]} r={1.6 + heat} color="rgba(255,110,40,1)" o={heat * 0.8} />
    <Box p={[0.95, DESK_H + 0.12, 0.62]} s={[0.25, 0.12, 0.1]} color={heat > 0.5 ? "#ff3b2a" : "#5a1a14"} line={2} />
    {/* the glass block */}
    <GlassBlock p={bp} s={[BW * sx, BH * (1 + (sx - 1) * 0.5), 0.9]} heat={heat} frost={cold} />
    {cold > 0.05 ? <><Steam p={[bp[0], bp[1] + 0.2, bp[2] + 0.3]} t={t} n={8} rate={0.5} r={0.5} rise={-0.5} spread={0.9} o={0.6 * cold} /><Snowfall t={t} c={[bp[0], top, bp[2]]} area={[2.4, 2.4, 1.2]} n={18} r={0.05} speed={0.5} o={cold} /></> : null}
    {heat > 0.05 ? <Embers t={t} c={[bp[0], top, bp[2]]} area={[2, 1.6, 0.8]} n={12} rgb="255,150,80" r={0.06} o={heat} /> : null}
    {/* ruler behind the block with the original-size marks */}
    <SPlane k="ruler81" p={[-0.4, top + 1.35, -0.42]} s={[3.4, 0.42]} px={[680, 84]} draw={(c, w, h) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, w, h); c.strokeStyle = INK8; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); c.lineWidth = 3; for (let i = 0; i <= 34; i++) { const x = 10 + i * (w - 20) / 34; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, i % 5 ? h * 0.3 : h * 0.55); c.stroke(); } c.fillStyle = INK8; c.font = "800 22px Inter, Arial"; c.textAlign = "center"; for (let i = 0; i <= 6; i++) c.fillText(String(i * 5), 10 + i * 5 * (w - 20) / 34, h * 0.85); }} />
    {[-1, 1].map((sd) => <Box key={sd} p={[-0.4 + sd * BW / 2, top + 0.95, -0.4]} s={[0.04, 0.9, 0.04]} color="#c8102e" line={1} />)}
    {/* size-change arrows */}
    {heat > 0.05 ? [-1, 1].map((sd) => <Arrow3D key={"h" + sd} p={[bp[0] + sd * (BW * sx / 2 + 0.55 + 0.15 * Math.sin(t * 8)), bp[1], bp[2] + 0.3]} rot={[0, 0, -sd * PI / 2]} L={0.8 * heat} color="#ff5a3a" depth={0.12} />) : null}
    {cold > 0.05 ? [-1, 1].map((sd) => <Arrow3D key={"c" + sd} p={[bp[0] + sd * (BW * sx / 2 + 0.55), bp[1], bp[2] + 0.3]} rot={[0, 0, sd * PI / 2]} L={0.8 * cold} color="#3a9aff" depth={0.12} />) : null}
    <Thermometer p={[-2.6, DESK_H, 0.2]} h={2.0} level={lerp(0.35, 0.92, heat) * (1 - cold) + 0.08 * cold} color={cold > 0.5 ? "#3a9aff" : "#e5233a"} />
    <Callout to={[bp[0] - 0.3, bp[1] + 0.4, bp[2]]} at={[-1.7, top + 2.1, 0.6]} text="HOT: EXPANDS" color="#ff8a5a" k={heat > 0 ? seg(t, W.expands, W.expands + 0.4) * (1 - seg(t, W.shrinks - 0.2, W.shrinks)) : 0} s={0.72} />
    <Callout to={[bp[0] + 0.3, bp[1] + 0.4, bp[2]]} at={[0.9, top + 2.1, 0.6]} text="COLD: SHRINKS" color="#8fd3ff" k={seg(t, W.shrinks, W.shrinks + 0.4)} s={0.72} />
    {/* scientist behind the bench */}
    <Person p={prP} h={H} look={prof} f={f} pose={{ mood: cold > 0.5 ? "smirk" : "smile", talking: true, flip: true, armR: [0.33, 0.5], armRK: seg(t, 25.4, 25.8), lightDir: ld, lookX: 0.5 }} />
    <DeskLamp p={[2.6, DESK_H, 0.5]} />
  </>);
};

/* ======================= S6: giant cross-section — top layer stretches, icy layer stays, the slab bends ======================= */
const S6: React.FC<Ctx> = ({ t, f }) => {
  const M = "nightMoon" as const, ld = MOODS[M].lightDir;
  const Lb = 9, ht = 0.75, hb = 1.5, y0 = 2.0, N = 18;
  const hot = seg(t, W.slams, W.instantly + 0.3, Easing.inOut(Easing.quad)), exp = seg(t, W.expand - 0.2, W.solid, Easing.inOut(Easing.quad));
  const Lt = Lb * (1 + 0.09 * exp), d = (ht + hb) / 2, R = Lt - Lb > 1e-3 ? (d * Lb) / (Lt - Lb) : 1e6;
  const cyc = y0 + hb / 2; // centre line of the icy layer at x = 0
  const onArc = (s: number, rad: number): [number, number, number] => { const a = s / R; return [rad * Math.sin(a), cyc - R + rad * Math.cos(a), -a]; };
  const topAt = (x: number) => { const a = x / R; return cyc - R + (R + d + ht / 2) * Math.cos(a) - (x - (R + d + ht / 2) * Math.sin(a)) * Math.tan(a); };
  const HP: V3 = [-3.0, topAt(-3.0), 0.2];
  const aim: V3 = [-1.5, topAt(-1.5) + 0.05, 0.6];
  const K6: Key[] = [
    { t: 29.1, pos: [-1.6, HP[1] + 2.2, 7.4], look: [-2.2, HP[1] + 1.3, 0], fov: 46 },
    { t: 31.6, pos: [-0.6, 3.8, 13.2], look: [-0.5, 3.2, 0], fov: 52 },
    { t: 34.6, pos: [1.0, 2.6, 10.0], look: [0.8, 2.3, 0], fov: 50 },
    { t: 37.9, pos: [0, 3.4, 14.6], look: [0, 2.5, 0], fov: 54 },
  ];
  const Rg = pourRig(t, K6, POUR, 0.85, HP, aim, 0.8);
  const pour = t < W.slams - 0.25 ? seg(t, 29.2, W.slams - 0.25) : 1 - seg(t, W.top + 0.4, W.top + 0.8);
  return (<>
    <Cam t={t} keys={K6} impacts={[[W.slams, 0.02]]} />
    <MoodLights mood={M} />
    <SPlane k="s6bg" p={[0, 6, -14]} s={[80, 40]} px={[64, 256]} draw={(c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0b1030"); g.addColorStop(1, "#24306e"); c.fillStyle = g; c.fillRect(0, 0, w, h); }} />
    <Surface p={[0, 0, 0]} s={[60, 40]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#2a3466", M, 0.2)} b={moodTint("#243060", M, 0.2)} unit={2} />
    {/* supports */}
    {[-3.6, 3.6].map((x) => <Box key={x} p={[x, (y0 - 0.1) / 2, 0]} s={[0.6, y0 - 0.1, 2.6]} color="#5a6278" line={3} />)}
    {/* icy bottom layer (stays) + hot top layer (stretches): N segments each on concentric arcs */}
    {Array.from({ length: N }, (_, i) => { const s = (i + 0.5) / N - 0.5, [x, y, a] = onArc(s * Lb, R); return <group key={"b" + i} position={[x, y, 0]} rotation={[0, 0, a]}><mesh><boxGeometry args={[Lb / N + 0.02, hb, 3]} /><meshToonMaterial color={moodTint("#bfe6ff", M, 0.1)} transparent opacity={0.85} /></mesh></group>; })}
    {Array.from({ length: N }, (_, i) => { const s = (i + 0.5) / N - 0.5, [x, y, a] = onArc(s * Lb, R + d), heatI = clamp(hot * 1.6 - Math.abs(s * Lb - (aim[0])) / Lb * 1.2);
      const col = new THREE.Color("#cfefff").lerp(new THREE.Color("#ff6a2a"), heatI * 0.9);
      return <group key={"t" + i} position={[x, y, 0]} rotation={[0, 0, a]}><mesh><boxGeometry args={[Lt / N + 0.02, ht, 3]} /><meshToonMaterial color={col} transparent opacity={0.9} emissive={"#ff4a10"} emissiveIntensity={heatI * 0.45} /></mesh></group>; })}
    {/* ink edge lines along both layers */}
    {[[R + d + ht / 2, Lt], [R + d - ht / 2, Lt], [R + hb / 2, Lb], [R - hb / 2, Lb]].map(([rad, L], j) => Array.from({ length: N }, (_, i) => { const s0 = i / N - 0.5, s1 = (i + 1) / N - 0.5, sc = (L as number) / Lb, p0 = onArc(s0 * Lb, rad as number), p1 = onArc(s1 * Lb, rad as number); void sc; const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * (j < 2 ? Lt / Lb : 1);
      return <Box key={j + "e" + i} p={[mx * (j < 2 ? 1 : 1), my, 1.52]} s={[len + 0.01, 0.06, 0.02]} rot={[0, 0, (p0[2] + p1[2]) / 2]} color={INK8} line={0} />; }))}
    {/* end caps */}
    {[-1, 1].map((sd) => { const pb = onArc(sd * Lb / 2, R + hb / 2 + 0.0), pt = onArc(sd * Lb / 2, R + d + ht / 2); return <Box key={"cap" + sd} p={[(pb[0] + pt[0]) / 2 + sd * 0.0, (pb[1] + onArc(sd * Lb / 2, R - hb / 2)[1] + pt[1]) / 3 , 1.52]} s={[0.05, 0.05, 0.02]} color={INK8} line={0} />; })}
    {/* frost crystals inside the icy layer + glow at the stressed interface */}
    {Array.from({ length: 14 }, (_, i) => { const s = (i / 13 - 0.5) * 0.9, [x, y] = onArc(s * Lb, R + Math.sin(i * 3) * 0.5); return <SPlane key={"fx" + i} k="flakeS6" p={[x, y, 1.53]} s={[0.4, 0.4]} px={[64, 64]} draw={(c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "#ffffff"; c.lineWidth = 4; for (let k = 0; k < 3; k++) { const a = k * PI / 3; c.beginPath(); c.moveTo(w / 2 - Math.cos(a) * 26, h / 2 - Math.sin(a) * 26); c.lineTo(w / 2 + Math.cos(a) * 26, h / 2 + Math.sin(a) * 26); c.stroke(); } }} />; })}
    {Array.from({ length: 9 }, (_, i) => { const s = (i / 8 - 0.5) * 0.95, [x, y] = onArc(s * Lb, R + hb / 2 + 0.02); return <GlowS key={"st" + i} p={[x, y, 1.6]} r={0.6} color="rgba(255,90,60,1)" o={exp * (0.5 + 0.3 * Math.sin(t * 9 + i))} />; })}
    {/* stretching arrows on the hot layer */}
    {exp > 0.02 ? [-1, 1].map((sd) => { const pe = onArc(sd * (Lt / 2 + 0.9) * Lb / Lt, R + d); return <Arrow3D key={"a" + sd} p={[pe[0], pe[1], 1.4]} rot={[0, 0, -sd * PI / 2 + pe[2]]} L={1.3 * exp} color="#ff5a3a" depth={0.2} />; }) : null}
    {/* hero on the slab, pouring the kettle; water slams + steam */}
    <Person p={HP} h={H} look={hero} f={f} pose={{ mood: t > W.icy ? "worry" : "grin", flip: Rg.flip, armR: POUR, armRK: 1, lightDir: ld, stance: "lean", lean: 0.1, lookX: 0.4, nerv: t > W.frozen ? 0.3 : 0 }} />
    <Kettle p={Rg.hand} yaw={Rg.yaw} tilt={0.3 + 0.55 * pour} s={0.8} />
    {pour > 0.05 ? <WaterStream a={Rg.spout} b={aim} t={t} r={0.08} k={pour} /> : null}
    <Steam p={aim} t={t} n={14} rate={0.9} r={0.6} rise={2.2} spread={0.7} o={0.8 * hot} />
    <Thermometer p={[-4.6, 0, 1.2]} h={2.4} level={lerp(0.3, 0.95, hot)} color="#e5233a" />
    <Thermometer p={[4.6, 0, 1.2]} h={2.4} level={0.1} color="#3a9aff" />
    <Callout to={[0.5, onArc(0.5, R + d)[1] + 0.3, 1.5]} at={[-0.2, 6.0, 1.5]} text="HOT LAYER: EXPANDS" color="#ff8a5a" k={seg(t, W.top, W.top + 0.4)} s={0.9} />
    <Callout to={[3.4, onArc(3.4, R)[1], 1.5]} at={[2.6, 4.9, 2.4]} text="ICY LAYER: FROZEN" color="#8fd3ff" k={seg(t, W.icy, W.icy + 0.4)} s={0.9} />
    <Snowfall t={t} c={[0, 0, 0]} area={[20, 10, 6]} n={30} r={0.04} speed={0.3} o={0.6} />
  </>);
};

/* ======================= S7: HOT vs ICE tug-of-war on a glass bar -> rips apart ======================= */
const K7: Key[] = [
  { t: 37.86, pos: [3.4, 1.6, 13.4], look: [0.2, 2.6, 0], fov: 50 },
  { t: 41.0, pos: [2.4, 1.8, 11.8], look: [0.0, 2.6, 0], fov: 50 },
  { t: 43.8, pos: [2.8, 2.0, 13.6], look: [0.0, 2.35, 0], fov: 52 },
];
const S7: React.FC<Ctx> = ({ t, f }) => {
  const M = "dramatic" as const, ld = MOODS[M].lightDir;
  const snap = W.rips, br = t >= snap, dt = t - snap;
  const ck = camAt(t, K7);
  const pull = Math.sin(t * 7) * 0.06 * seg(t, W.violent, W.tug), sway = Math.sin(t * 2.3) * 0.12;
  const fall = (sd: number) => { const u = clamp(dt / 0.45); return br ? { x: sd * (1.9 + 0.9 * Easing.out(Easing.quad)(u)), air: Math.sin(u * PI) * 0.35, lie: u >= 1 } : { x: sd * 1.9 + sway + pull * sd, air: 0, lie: false }; };
  const L = fall(-1), Rr = fall(1);
  const PL: V3 = [L.x, 0, 0], PR: V3 = [Rr.x, 0, 0];
  const tf: [number, number] = [0.3, 0.53], tb: [number, number] = [0.12, 0.5];
  const hL = handWorld(PL, H, tf, ck.pos as V3, 0.1, false), hR = handWorld(PR, H, tf, ck.pos as V3, 0.1, true);
  const hLb = handWorld(PL, H, tb, ck.pos as V3, 0.1, false), hRb = handWorld(PR, H, tb, ck.pos as V3, 0.1, true);
  const mid: V3 = [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2, (hL[2] + hR[2]) / 2];
  const barLen = Math.hypot(hR[0] - hL[0], hR[2] - hL[2]) + 1.6, yawB = -Math.atan2(hR[2] - hL[2], hR[0] - hL[0]);
  const shardsN = 12, g = 14;
  // halves fly apart after the snap
  const landT = (2.0 + Math.sqrt(4 + 2 * g * (mid[1] - 0.17))) / g;
  const half = (sd: number) => { const u = br ? Math.min(dt, landT) : 0, base: V3 = br ? [mid[0] + sd * (barLen / 4 + 1.3 * u), Math.max(0.17, mid[1] + 2.0 * u - 0.5 * g * u * u), mid[2] + 0.6 * u] : [mid[0] + sd * barLen / 4, mid[1], mid[2]]; return { p: base, rz: br ? sd * (u / landT) * 0.25 : 0 }; };
  const A = half(-1), B = half(1);
  return (<>
    <Cam t={t} keys={K7} impacts={[[snap, 0.08]]} fovKick={[snap]} />
    <MoodLights mood={M} flash={br ? Math.exp(-dt * 8) : 0} />
    <SPlane k="s7bg" p={[0, 8, -12]} s={[60, 30]} px={[256, 128]} draw={(c, w, h) => { const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, "#5a1408"); g2.addColorStop(0.5, "#1c1424"); g2.addColorStop(1, "#0a2a5a"); c.fillStyle = g2; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(0,0,0,.35)"; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc((i * 37) % w, h * 0.78 + (i % 3) * 8, 9, 0, 7); c.fill(); } }} />
    {/* split arena floor: lava-orange HOT side, icy-blue ICE side, white centre line */}
    <Surface p={[-10, 0, 0]} s={[20, 30]} rot={[-PI / 2, 0, 0]} kind="tile" a="#c8402e" b="#b03424" unit={1.6} />
    <Surface p={[10, 0, 0]} s={[20, 30]} rot={[-PI / 2, 0, 0]} kind="tile" a="#9fd0f0" b="#8cc0e6" unit={1.6} />
    <Box p={[0, 0.02, 0]} s={[0.25, 0.04, 30]} color="#ffffff" line={2} />
    <SPlane k="floorHOT" p={[-4.6, 0.03, 3.2]} rot={[-PI / 2, 0, 0]} s={[3.4, 1.3]} px={[340, 130]} draw={(c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#ffd23a"; c.font = "900 110px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HOT", w / 2, h / 2 + 6); }} />
    <SPlane k="floorICE" p={[4.6, 0.03, 3.2]} rot={[-PI / 2, 0, 0]} s={[3.4, 1.3]} px={[340, 130]} draw={(c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#ffffff"; c.font = "900 110px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ICE", w / 2, h / 2 + 6); }} />
    <Embers t={t} c={[-5, 0, -1]} area={[8, 4, 5]} n={22} rgb="255,140,60" r={0.08} rise={0.5} />
    <Snowfall t={t} c={[5, 0, -1]} area={[8, 6, 5]} n={26} r={0.05} speed={0.5} />
    <SpotCone p={[-3, 11, 0]} h={11} r={3.2} color="#ffb070" o={0.12} /><SpotCone p={[3, 11, 0]} h={11} r={3.2} color="#a8d0ff" o={0.12} />
    {/* THERMAL SHOCK board: drops in on "thermal", digits count the milliseconds */}
    <group position={[0, lerp(12, 5.7, seg(t, W.thermal - 0.3, W.thermal + 0.15, Easing.out(Easing.back(1.4)))), -1.2]}>
      {[-1.1, 1.1].map((x) => <Box key={x} p={[x, 3.0, 0]} s={[0.05, 4.2, 0.05]} color="#3a3d4a" line={1} />)}
      <FlipCounter p={[0, 0, 0]} s={0.95} t={t} t0={W.milli} from={0} to={3} digits={3} step label={"THERMAL\nSHOCK"} head="TIME TO BREAK" sub="MILLISECONDS" band="#c8102e" dur={0.2} />
    </group>
    {/* the glass bar: hot half glows orange, icy half frosted; a stress glow at the centre before it rips */}
    <group position={A.p} rotation={[0, yawB, A.rz]}><GlassBlock p={[0, 0, 0]} s={[barLen / 2, 0.32, 0.32]} heat={0.9} o={0.7} /></group>
    <group position={B.p} rotation={[0, yawB, B.rz]}><GlassBlock p={[0, 0, 0]} s={[barLen / 2, 0.32, 0.32]} frost={0.9} o={0.7} /></group>
    {!br ? <GlowS p={mid} r={0.6 + seg(t, W.shock, snap) * 0.8} color="rgba(255,250,220,1)" o={0.3 + 0.5 * seg(t, W.shock, snap) * (0.7 + 0.3 * Math.sin(t * 30))} /> : null}
    {br && dt < 1.2 ? Array.from({ length: shardsN }, (_, i) => { const a = (i / shardsN) * PI * 2, v = 3 + (i % 4), u = dt, y = mid[1] + Math.sin(a) * v * u + 2 * u - 0.5 * g * u * u;
      return y > 0.05 ? <Extrude key={i} p={[mid[0] + Math.cos(a) * v * u, y, mid[2] + Math.sin(i * 2.1) * u * 2]} rot={[u * 9 + i, u * 7, u * 11]} depth={0.05} color={i % 2 ? "#cfefff" : "#ffb080"} line={2} s={0.6} pts={[[0, 0], [0.35, 0.1], [0.1, 0.4]]} /> : null; }) : null}
    <Shockwave p={[mid[0], 0.05, mid[2]]} t={t} t0={snap} r={5} rgb="255,244,214" />
    {/* the two teams (1 v 1) */}
    <Person p={PL} h={H} look={hotGuy} f={f} pose={L.lie ? { stance: "lie", mood: "shock", eyeFx: undefined, lightDir: ld } : { mood: "angry", stance: "lean", lean: -0.32, armR: tf, armL: tb, armRK: 1, armLK: 1, air: L.air, nerv: 0.4, sweat: 0.6, lightDir: ld, walk: t * 6, speed: 0.15 }} />
    <Person p={PR} h={H} look={iceGuy} f={f} pose={Rr.lie ? { stance: "lie", mood: "shock", flip: true, lightDir: ld } : { mood: "grin", flip: true, stance: "lean", lean: -0.32, armR: tf, armL: tb, armRK: 1, armLK: 1, air: Rr.air, nerv: 0.4, lightDir: ld, walk: t * 6 + 1, speed: 0.15 }} />
    <Breath p={[PR[0] - 0.3, 2.75, 0.1]} t={t} dir={-1} period={0.9} />
    {void hLb}{void hRb}
  </>);
};

/* ======================= S8: payoff — kettle in the snow -> deflated hero holding the $500 bill ======================= */
const K8: Key[] = [
  { t: 43.7, pos: [0.5, 2.4, 10.8], look: [0.45, 0.45, 6.6], fov: 36 },
  { t: 45.6, pos: [1.3, 2.4, 12.8], look: [2.3, 1.85, 5.2], fov: 46 },
  { t: 48.6, pos: [1.3, 2.7, 14.0], look: [2.3, 1.95, 5.0], fov: 48 },
];
const S8: React.FC<Ctx> = ({ t, f }) => {
  const M = "golden" as const, ld = MOODS[M].lightDir, P: V3 = [3.05, 0, 5.7];
  const st: ShieldState = { frost: 0.05, melt: 1, wet: 0.2, crack: 1, at: HIT_UV, t };
  const unroll = seg(t, W.dollar - 0.15, W.dollar + 0.35, Easing.out(Easing.back(1.2)));
  const hr: [number, number] = [0.42, 0.88];
  const rc = hand(H, hr, 0, true, 0.3);
  return (<>
    <Cam t={t} keys={K8} />
    <MoodLights mood={M} />
    <Yard t={t} M={M} snow={0} />
    <Sedan p={[0, 0, 0]} s={CS} shield={st} snow={1} sideFrost={0.3} />
    <Kettle p={[1.0, 0.38, 6.6]} yaw={0.15} tilt={PI / 2} s={KS} />
    <Steam p={[1.4, 0.3, 6.8]} t={t} n={5} rate={0.5} r={0.25} rise={0.7} o={0.35 * (1 - seg(t, 45, 47))} />
    <Person p={P} h={H} look={hero} f={f} pose={{ mood: "sad", hunch: 0.3, flip: true, armR: hr, armRK: 1, lightDir: ld, lookX: 0.5, nerv: 0 }} />
    <FaceGroup p={P}>
      <Receipt p={[rc[0], rc[1] + 0.1, rc[2]]} s={[1.3, 1.65]} k={lerp(0.22, 1, unroll)} head="AUTO GLASS CO." lines={unroll > 0.6 ? [["Windshield", "$420"], ["Labor", "$60"], ["Calibration", "$20"]] : [["Windshield", "$420"]]} total={unroll > 0.6 ? "$500" : ""} stamp={t > W.windshield ? "KETTLE DAMAGE" : undefined} />
      <HandGrip h={H} tgt={hr} dz={0.36} flip />
    </FaceGroup>
    <Breath p={[P[0] + 0.3, 2.7, P[2] + 0.1]} t={t} period={1.6} o={0.5} />
    <LightShafts mood={M} p={[-6, 9, -4]} t={t} n={3} len={12} w={1.6} spread={2.2} o={0.3} />
  </>);
};

export const FrozenWindshield: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Audio src={staticFile("mix.wav")} />
    <BrandFonts>
      <Scene first start={CUTS[0]} end={CUTS[1]} bg={MOODS.golden.bg} mood="golden">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg={MOODS.nightMoon.bg} mood="nightMoon" trans="whip">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg={MOODS.golden.bg} mood="golden" trans="iris" flashAt={[W.crack]}>{(c) => <S3 {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg={MOODS.stormRain.bg} mood="stormRain" trans="flash">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg={MOODS.officeWarm.bg} mood="officeWarm" trans="zoom">{(c) => <S5 {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#141a46" mood="nightMoon" trans="ghost">{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg={MOODS.dramatic.bg} mood="dramatic" trans="whip" flashAt={[W.rips]}>{(c) => <S7 {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg={MOODS.golden.bg} mood="golden" trans="iris">{(c) => <S8 {...c} />}</Scene>
      <Captions />
    </BrandFonts>
  </AbsoluteFill>
);
void Rug; void Cyl; void Shelf;
