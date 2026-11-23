// "The next AI data center might not even be on Earth" — 10 scenes, 9:16 720x1280 30 fps, 53.06 s voiceover (trimmed).
// S1  dark data hall: overloaded power strip sparks (frame-0 hook), racks black out row by row, tilt up through the skylight: a satellite data centre glides by.
// S2  lateral dolly along a glass GRID LIMIT wall: Sam Altman, Mark Zuckerberg, Sundar Pichai trudge toward it with plugs; all bonk it on "wall" (peak FX #1).
// S3  golden valley: macro on Jensen Huang's hungry GPU gulping power pulses -> fly along the cable -> Satya Nadella behind a fence pulls the lever, CLOSED->OPEN, towers steam.
// S4  night dollhouse cross-section of a data centre: red-hot racks, Dev hosing them, basement water tank draining, GALLONS split-flap rolling.
// S5  dawn pad: fairing closes over racks, ignition shockwave (peak FX #2), follow the climb, camera rolls 180 deg on "flip", sky turns to space.
// S6  orbit: station above the clouds, Earth's night side sweeps beneath, rise to a top-down flat-lay: wings unfold, power pulses, 24/7 board.
// S7  orbit around the core: coolant pulses to glowing radiators that shed heat waves into space; physical Callout tags.
// S8  daylight landing zone: a booster lands on its legs behind Elon Musk (through the launch-tower lattice); Jeff Bezos shoves in the price tag; slash $$$$$ -> $.
// S9  station in front of the sun fires a beam -> camera dives down the beam through the clouds -> first-person: Dev's phone gets the answer.
// S10 golden plaza: tug-of-war over the frame-0 power strip -> crane down to a low angle: everyone looks up as the satellite floats overhead.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface, INK } from "../style/toon";
import { Look, Pose } from "../style/puppet";
import { Person, seg, lerp, clamp, V3, PERSON_H, MoodLights, MoodGrade, MoodSky, LightShafts, MOODS, MoodName, moodTint, Sign } from "../style/kit";
import { Cam, Key, camAt, FaceGroup, hand, FlipCounter, Callout, GlassPane, topDown, Building, Shockwave } from "../style/extra";
import { SPlane, GlowS, Poof, Tree, Cloud, Pylon, BlockS, HandGrip, Spark, DustS, staticTex as staticTexLocal } from "../style/extra2";
import { figureLook, figureH } from "../style/figures";
import { LogoBanner, BrandFonts } from "../style/logos";
import { Rocket, Plume, Trail, LaunchTower, OrbitalDC, Planet, StarDome, SunDisc, SpaceLights, ServerRack, PowerStrip, Plug, Cable, SteamPuffs, CoolingTower, FenceMesh, FlipSign, Lever, PriceTag, Gpu, Phone, Beam, Strut, SparkLoop, mixHex, rnd3 } from "../style/extra3";
import { astronaut } from "./OrbitPropCheck";
import { Captions } from "../Main";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
const lin = Easing.linear, sm = Easing.inOut(Easing.cubic);

/* ---------- scene wrapper: 5 transition kinds + v8 mood grade + flashes ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood?: MoodName; grade?: number; flashAt?: number[]; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, mood, grade = 1, flashAt = [], children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} mood={mood} grade={grade} flashAt={flashAt} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; mood?: MoodName; grade: number; flashAt: number[]; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, mood, grade, flashAt, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  const fl = flashAt.reduce((m, ft) => Math.max(m, t >= ft ? Math.exp(-(t - ft) * 9) : 0), 0);
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 220 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {mood ? <MoodGrade mood={mood} t={t} flash={fl} strength={grade} /> : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};
// space scenes: no colour wash, just a deep edge vignette
const SpaceVignette: React.FC<{ o?: number }> = ({ o = 0.55 }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 66% at 50% 44%, rgba(2,3,12,0) 58%, rgba(2,3,12,${o}) 100%)` }} />;

/* ---------- helpers ---------- */
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
const jumpBack = (t: number, j0: number, jd = 0.38, hgt = 0.5) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0, lin) : t < j0 + jd ? 0.12 : -0.2 * land; return { air, sq }; };
const pulse = (t: number, t0: number, d = 0.25) => (t >= t0 && t < t0 + d ? Math.sin(PI * (t - t0) / d) : 0);

// MoodLights with the key + ambient scaled (blackouts); React reserves the `key` prop so kit's MoodLights key can't be used
const DimLights: React.FC<{ mood: MoodName; dim: number }> = ({ mood, dim }) => { const L = MOODS[mood]; return (<>
  <ambientLight color={L.ambient[0]} intensity={L.ambient[1] * lerp(0.55, 1, dim)} /><hemisphereLight args={[L.hemi[0], L.hemi[1], L.hemi[2] * dim]} />
  <directionalLight position={L.key[2]} color={L.key[0]} intensity={L.key[1] * dim} /><directionalLight position={L.fill[2]} color={L.fill[0]} intensity={L.fill[1]} /><directionalLight position={L.rim[2]} color={L.rim[0]} intensity={L.rim[1]} />
</>); };

// GRID LIMIT glass wall: one cached texture (tint, streaks, three decals, hazard band); depthWrite off + drawn last
const GridGlass: React.FC<{ p: V3; s: [number, number]; xs: number[] }> = ({ p, s: sz, xs }) => {
  const tex = staticTexLocal("gridglass8|" + sz.join("x") + xs.join(","), [Math.round(sz[0] * 90), Math.round(sz[1] * 90)], (c, W, H) => {
    const k = W / sz[0]; c.fillStyle = "rgba(190,225,255,.13)"; c.fillRect(0, 0, W, H);
    c.save(); c.rotate(-0.5); for (const [x, wd, a] of [[0.06, 0.05, 0.22], [0.2, 0.015, 0.3], [0.44, 0.03, 0.16], [0.7, 0.05, 0.2], [0.9, 0.02, 0.28]]) { const gg = c.createLinearGradient(x * W, 0, (x + wd) * W, 0); gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(0.5, `rgba(255,255,255,${a})`); gg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gg; c.fillRect(x * W, -H, wd * W, H * 4); } c.restore();
    for (const x of xs) { const cx = (x + sz[0] / 2) * k, cy = (sz[1] - (4.55 - (p[1] - sz[1] / 2))) * k; c.fillStyle = "rgba(229,35,58,.9)"; c.font = `900 ${Math.round(0.5 * k)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GRID LIMIT", cx, cy); c.strokeStyle = "rgba(229,35,58,.9)"; c.lineWidth = 0.05 * k; c.strokeRect(cx - 1.55 * k, cy - 0.36 * k, 3.1 * k, 0.72 * k); }
    const hy = (sz[1] - (0.45 - (p[1] - sz[1] / 2))) * k; for (let i = -2; i < W / (0.22 * k) + 2; i++) { c.fillStyle = i % 2 ? "rgba(255,200,40,.92)" : "rgba(30,23,20,.85)"; c.beginPath(); c.moveTo(i * 0.22 * k, hy + 0.15 * k); c.lineTo((i + 1) * 0.22 * k, hy + 0.15 * k); c.lineTo((i + 2) * 0.22 * k, hy - 0.15 * k); c.lineTo((i + 1) * 0.22 * k, hy - 0.15 * k); c.closePath(); c.fill(); }
  });
  return <mesh position={p} renderOrder={20}><planeGeometry args={sz} /><meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>;
};

/* ---------- cast ---------- */
const dev: Look = { skin: "", body: "#1fa38a", outfit: "hoodie", hair: "messy", hairColor: "#2a1a12", badge: "#2f6bff", torso: "bean" };
const SAM = "sam-altman", ZUCK = "mark-zuckerberg", SUNDAR = "sundar-pichai", JENSEN = "jensen-huang", SATYA = "satya-nadella", ELON = "elon-musk", BEZOS = "jeff-bezos";

/* =============================== S1: data hall blackout -> skylight =============================== */
const S1K: Key[] = [
  { t: 0, pos: [0.95, 0.95, 5.5], look: [0.05, 0.95, 2.0], fov: 44 },
  { t: 1.35, pos: [1.3, 2.2, 8.4], look: [0, 1.85, 0.2], fov: 48 },
  { t: 2.5, pos: [1.0, 2.8, 7.6], look: [0, 2.6, 0], fov: 50 },
  { t: 3.75, pos: [0.5, 4.6, 4.2], look: [-1, 14, -20], fov: 54 },
  { t: 5.75, pos: [0.3, 5.6, 1.4], look: [-2.6, 24, -40.6], fov: 54 },
];
const S1: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "dramatic", ld = MOODS[M].lightDir;
  const black = seg(t, 0.6, 1.6, lin), em = seg(t, 1.5, 1.9);
  const rackOn = (i: number) => { const tb = 0.55 + (11 - i) * 0.085; const k = 1 - seg(t, tb, tb + 0.1, lin); const fl = t > tb - 0.25 && t < tb ? 0.55 + 0.45 * Math.sin(t * 70 + i * 3) : 1; return k * fl; };
  const jb = jumpBack(t, 1.45, 0.34, 0.06);
  const P: V3 = [0, 0, 0.4];
  const spark = 0.55 + 0.45 * Math.abs(Math.sin(t * 23)) * (t < 2.6 ? 1 : 0.4);
  const beacon = em * (0.5 + 0.5 * Math.sin(t * 6));
  const satX = lerp(20, -18, seg(t, 3.4, 5.9, lin));
  const pose: Omit<Pose, "t"> = t < 1.35 ? { mood: "gulp", sweat: 0.7, hunch: 0.15, arms: "chest", armK: 0.7, lookX: -0.25, nerv: 0.3 }
    : t < 2.0 ? { mood: "shock", arms: "head", armK: seg(t, 1.38, 1.5), squash: jb.sq, air: jb.air, sweat: 0.9 }
    : { mood: "worry", sweat: 0.6, lookX: 0.15, tilt: -0.04, arms: "chest", armK: 0.4 };
  return (<>
    <Cam t={t} keys={S1K} />
    <DimLights mood={M} dim={lerp(1, 0.4, black)} />
    <pointLight position={[0.15, 0.7, 2.7]} color="#bfe0ff" intensity={2.6 * spark} distance={6} decay={1.6} />
    <pointLight position={[4.6, 5.6, -3]} color="#ff2a2a" intensity={5 * beacon} distance={14} decay={1.4} />
    <StarDome r={140} />
    {/* hall shell */}
    <Surface p={[0, 0, -6]} s={[11, 26]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#3d4456", M)} b={moodTint("#363c4d", M)} unit={1.2} />
    <Box p={[0, 0.02, -6]} s={[1.4, 0.02, 26]} color="#2a2f3d" line={0} />
    {[-1, 1].map((sd) => <Box key={sd} p={[sd * 5.3, 3.9, -6]} s={[0.2, 7.8, 26]} color="#20242f" line={3} />)}
    <Box p={[0, 3.9, -17.2]} s={[11, 7.8, 0.2]} color="#1d212b" line={3} />
    <Box p={[-3.4, 7.75, -5.5]} s={[3.6, 0.3, 26]} color="#2a2f3a" line={3} />
    <Box p={[3.4, 7.75, -5.5]} s={[3.6, 0.3, 26]} color="#2a2f3a" line={3} />
    <Box p={[0, 7.75, 2.4]} s={[3.2, 0.3, 8]} color="#2a2f3a" line={3} />
    <Box p={[0, 7.75, -11.2]} s={[3.2, 0.3, 12]} color="#2a2f3a" line={3} />
    {[-1, 1].map((sd) => <Box key={"sx" + sd} p={[sd * 1.62, 7.95, -3.4]} s={[0.14, 0.2, 3.8]} color="#6a7286" line={2} />)}
    {[-1.6, -5.2].map((z) => <Box key={"sz" + z} p={[0, 7.95, z]} s={[3.3, 0.2, 0.14]} color="#6a7286" line={2} />)}
    <Box p={[0, 7.95, -3.4]} s={[0.08, 0.16, 3.6]} color="#6a7286" line={1} />
    <LightShafts rgb="150,180,255" p={[0, 7.6, -3.4]} t={t} n={2} len={7.2} w={1.3} tiltZ={0.12} spread={0.6} o={0.12 + 0.18 * black} />
    {/* racks: two rows facing the aisle, cable trays overhead, blackout cascade from the far end */}
    {Array.from({ length: 12 }, (_, i) => <React.Fragment key={i}>
      <ServerRack p={[-3.1, 0, 1.5 - i * 1.3]} rot={[0, PI / 2, 0]} w={1.2} h={3.6} d={1.2} t={t} seed={i + 1} on={rackOn(i)} />
      <ServerRack p={[3.1, 0, 1.5 - i * 1.3]} rot={[0, -PI / 2, 0]} w={1.2} h={3.6} d={1.2} t={t} seed={i + 13} on={rackOn(i)} />
    </React.Fragment>)}
    {[-1, 1].map((sd) => <Box key={"tray" + sd} p={[sd * 3.1, 4.4, -6]} s={[0.9, 0.12, 24]} color="#e0b04a" line={2} />)}
    {[-1, 1].map((sd) => Array.from({ length: 6 }, (_, i) => <Cyl key={sd + "c" + i} p={[sd * (2.9 + (i % 3) * 0.12), 4.15, -6]} rt={0.05} h={24} rot={[PI / 2, 0, 0]} color={["#2f6bff", "#e5233a", "#2fbf5a"][i % 3]} line={1} />))}
    <SPlane k="exit-s1" p={[0, 6.4, -17.05]} s={[1.6, 0.6]} px={[320, 120]} draw={label("EXIT", "#1f9a4a", "#ffffff", 80)} />
    <GlowS p={[0, 6.4, -16.8]} r={1.6} color="rgba(60,255,140,1)" o={0.35} />
    <SPlane k="load-s1" p={[0, 4.7, -17.05]} s={[3.4, 0.9]} px={[520, 140]} draw={label("GRID LOAD 100%", "#1a0f12", "#ff3b3b", 62)} />
    {[[4.95, 5.6, -3], [-4.95, 5.6, -9]].map((q, i) => <React.Fragment key={"bc" + i}><Ball p={q as V3} r={0.18} color={em > 0.5 ? "#ff3b3b" : "#5a1a1a"} ink={0.03} /><GlowS p={q as V3} r={2.4} color="rgba(255,40,40,1)" o={0.7 * beacon} /></React.Fragment>)}
    {/* overloaded power strip at Dev's feet (frame-0 hook) + extra tangle */}
    <PowerStrip p={[0.15, 0, 2.6]} rot={[0, 0.22, 0]} t={t} spark={t < 2.8 ? 1 : 0.6} glow={0.8} cableLen={3.2} />
    <PowerStrip p={[-1.5, 0, 3.6]} rot={[0, -0.5, 0]} n={4} t={t + 0.3} spark={0} cableLen={2.2} cableColors={["#3a2a2a", "#22252e", "#2f3a5a", "#22252e"]} />
    <GlowS p={[0.15, 0.6, 2.8]} r={0.9 * spark} color="rgba(190,225,255,1)" o={0.3} />
    <Person p={P} look={dev} f={f} pose={{ ...pose, lightDir: ld }} />
    {/* the satellite data centre seen through the skylight */}
    <OrbitalDC p={[satX, 22, -36]} rot={[0.35, 0.5 + t * 0.06, 0.25]} s={1.55} t={t} glint={1} />
    <GlowS p={[satX, 22, -36]} r={7} color="rgba(150,190,255,1)" o={0.25} />
  </>);
};

/* =============================== S2: GRID LIMIT glass wall, three CEOs =============================== */
const S2K: Key[] = [
  { t: 5.69, pos: [-7.3, 2.45, 8.4], look: [-7.5, 2.15, 0], fov: 46 },
  { t: 7.7, pos: [-6.9, 2.5, 8.2], look: [-7.1, 2.15, 0], fov: 46 },
  { t: 8.45, pos: [-0.2, 2.5, 8.2], look: [0, 2.15, 0], fov: 46 },
  { t: 9.55, pos: [0.3, 2.5, 8.2], look: [0.3, 2.15, 0], fov: 46 },
  { t: 10.3, pos: [7.3, 2.5, 8.2], look: [7.5, 2.15, 0], fov: 46 },
  { t: 11.45, pos: [7.8, 2.6, 8.0], look: [7.6, 2.2, 0.5], fov: 46 },
  { t: 12.45, pos: [11.6, 2.85, 6.5], look: [4.6, 2.25, 1.0], fov: 50 },
  { t: 13.4, pos: [11.3, 2.8, 6.2], look: [4.4, 2.3, 1.0], fov: 49 },
];
const BONK = 12.77, GLASS_Z = 2.3, CONTACT = 2.0, PACE = 0.9;
const S2CAST = [{ id: SAM, brand: "openai", x: -7.5, ts: 6.0 }, { id: ZUCK, brand: "meta", x: 0, ts: 8.05 }, { id: SUNDAR, brand: "google", x: 7.5, ts: 9.9 }];
const S2: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "officeWarm", ld = MOODS[M].lightDir, cam = camAt(t, S2K).pos;
    return (<>
    <Cam t={t} keys={S2K} impacts={[[BONK + 0.02, 0.025]]} />
    <MoodLights mood={M} />
    <Surface p={[0, 0, -2]} s={[34, 22]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#d8c6aa", M)} b={moodTint("#cdb99c", M)} unit={2} />
    <Surface p={[0, 4.5, -6.2]} s={[34, 9]} kind="brick" a={moodTint("#b25a3c", M)} b={moodTint("#a24e33", M)} unit={1.6} />
    <Box p={[0, 0.25, -6.1]} s={[34, 0.5, 0.2]} color="#5a3020" line={3} />
    {S2CAST.map((c, i) => <React.Fragment key={c.id}>
      <LogoBanner brand={c.brand} p={[c.x, 4.9, -5.95]} w={3.3} kind="led" layout="stack" t={t + i} />
      {[-2.4, 2.4].map((dx, k) => <ServerRack key={k} p={[c.x + dx, 0, -5.3]} w={1.2} h={3.5} d={1.1} t={t} seed={i * 3 + k + 2} on={0.8} />)}
      <Ball p={[c.x + 3.75, 0.5, -4.6]} r={0.5} s={[1, 0.6, 1]} color="#c0643a" ink={0.04} />
    </React.Fragment>)}
    {[-3.75, 3.75].map((x) => <React.Fragment key={x}><Cyl p={[x, 0.5, -4.6]} rt={0.7} h={1.0} color="#3a3d46" rot={[0, 0, 0]} line={2} /><Cyl p={[x, 1.02, -4.6]} rt={0.72} h={0.06} color="#e0b04a" line={1} /></React.Fragment>)}
    {[-11, -4, 4, 11].map((x, i) => <Box key={"cone" + i} p={[x, 0.35, 0.6]} s={[0.4, 0.7, 0.4]} color="#ff7a29" line={2} />)}
    {/* CEOs carry plugs toward the glass; all three reach it on "wall" */}
    {S2CAST.map((c, i) => {
      const z0 = CONTACT - PACE * (BONK - c.ts), dz = clamp(t - c.ts, 0, BONK - c.ts) * PACE, back = t > BONK ? 0.42 * Math.sin(PI * 0.5 * clamp((t - BONK) / 0.3)) : 0;
      const z = z0 + dz - back, P: V3 = [c.x, 0, z], h = figureH(c.id), moving = t > c.ts && t < BONK;
      const hr: [number, number] = [0.3, 0.66], hl: [number, number] = [-0.16, 0.36];
      const hit = t >= BONK && t < BONK + 0.55, sq = t >= BONK && t < BONK + 0.12 ? -0.28 : hit ? -0.28 * (1 - (t - BONK - 0.12) / 0.43) : 0;
      const mood = hit ? "shock" : t > c.ts + 0.6 ? (i === 1 ? "deadpan" : i === 0 ? "sad" : "worry") : "smile";
      const plugL: V3 = [hr[0] * h, hr[1] * h + 0.22, 0.2], plugW = toWorld(P, [plugL[0], plugL[1] - 0.32, plugL[2]], cam);
      return (<React.Fragment key={c.id}>
        <Person p={P} h={h} look={figureLook(c.id)} f={f} pose={{ mood, lightDir: ld, walk: dz * WALK, speed: moving ? 0.55 : 0, armR: hr, armL: hl, armLK: 0.6, squash: sq, tilt: hit ? Math.sin((t - BONK) * 30) * 0.06 * (1 - (t - BONK) / 0.55) : 0, eyeFx: t > BONK + 0.06 && t < BONK + 0.62 ? "spiral" : undefined, seed: i * 7 }} />
        <FaceGroup p={P}><Plug p={plugL} rot={[0.35, 0, PI]} s={1.4} color={["#2b2f3a", "#1f3a8a", "#3a3a3a"][i]} /><HandGrip h={h} tgt={hr} dz={0.42} /></FaceGroup>
        <Cable pts={[[plugW[0], plugW[1], plugW[2]], [plugW[0] + 0.1, plugW[1] - 1.0, plugW[2] - 0.3], [c.x + 0.9, 0.5, z - 0.6], [c.x + 0.35, 0.06, z - 1.6], [c.x + 0.6, 0.06, -4.8]]} r={0.07} color="#22252e" seg={24} />
        <Poof p={[c.x, h * 0.78, CONTACT + 0.15]} t={t} t0={BONK} s={0.55} />
      </React.Fragment>);
    })}
    {/* the glass GRID LIMIT wall (foreground framing) */}
    <GridGlass p={[0, 2.7, GLASS_Z]} s={[26, 5.4]} xs={[-7.5, 0, 7.5]} />
    {[-11.25, -3.75, 3.75, 11.25].map((x) => <Box key={"m" + x} p={[x, 2.7, GLASS_Z]} s={[0.18, 5.4, 0.18]} color="#5a6478" line={3} />)}
    <Box p={[0, 5.45, GLASS_Z]} s={[26, 0.18, 0.2]} color="#5a6478" line={3} /><Box p={[0, 0.06, GLASS_Z]} s={[26, 0.12, 0.2]} color="#5a6478" line={3} />
  </>);
};

/* =============================== S3: hungry GPU -> cable -> nuclear plant reopening =============================== */
const S3K: Key[] = [
  { t: 13.3, pos: [0.6, 2.4, 3.7], look: [0.08, 2.15, 0], fov: 40 },
  { t: 14.65, pos: [1.6, 2.5, 7.8], look: [0, 2.15, 0], fov: 46 },
  { t: 15.75, pos: [2.3, 3.6, 6.4], look: [1.5, 1.3, -6], fov: 50 },
  { t: 16.55, pos: [4.6, 6.6, -14], look: [3, 1.2, -34], fov: 52 },
  { t: 17.35, pos: [1.5, 2.55, -41.6], look: [0.2, 2.15, -52], fov: 46 },
  { t: 19.2, pos: [1.2, 3.1, -40.8], look: [0.4, 3.9, -55], fov: 50 },
  { t: 20.3, pos: [1.0, 3.5, -40.2], look: [0.4, 4.8, -56], fov: 52 },
];
const S3: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir, cam = camAt(t, S3K).pos;
  const JP: V3 = [0, 0, 0], jh = figureH(JENSEN), gL: [number, number] = [0, 0.5];
  const gpuLoc: V3 = [hand(jh, gL)[0], hand(jh, gL)[1] + 0.02, 0.36], conn = toWorld(JP, [gpuLoc[0] + 0.47, gpuLoc[1] + 0.3, gpuLoc[2]], cam);
  const SP: V3 = [0, 0, -52], sh = figureH(SATYA), lk = seg(t, 17.8, 18.22, Easing.inOut(Easing.quad));
  const LV: V3 = [1.05, 0, -52.25], ls = 1.15, rz = lerp(0.75, -0.75, lk), knob: V3 = [LV[0] - Math.sin(rz) * 1.25 * ls, LV[1] + (0.62 + Math.cos(rz) * 1.25) * ls, LV[2] + 0.38 * ls];
  const reach = seg(t, 17.35, 17.75), armR = toLocal(SP, knob, cam, sh);
  const flip = t < 18.25 ? 0 : 1 + 0.12 * Math.sin((t - 18.25) * 16) * Math.exp(-(t - 18.25) * 4) - Math.exp(-(t - 18.25) * 9);
  const steam = seg(t, 18.4, 19.6), lit = seg(t, 18.3, 18.6);
  const cablePts: V3[] = [[1.2, 0.9, -53.5], [1.6, 0.1, -50.5], [2.4, 0.1, -44], [5.5, 0.1, -32], [5.0, 0.1, -20], [2.6, 0.1, -9], [1.2, 0.1, -2.2], [0.8, 1.4, -0.6], [conn[0] + 0.1, conn[1] + 0.5, conn[2] - 0.15], conn];
  return (<>
    <Cam t={t} keys={S3K} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 28, -150]} s={[300, 120]} body={[0.62, 0.48]} />
    <Surface p={[0, 0, -40]} s={[160, 170]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#7fb04a", M)} b={moodTint("#7fb04a", M)} />
    <Surface p={[0, 0.01, -46]} s={[30, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#a89a84", M)} b={moodTint("#9c8e78", M)} unit={2} />
    {[[-30, -60, 18], [26, -70, 22], [-8, -110, 30], [40, -30, 14], [-40, -20, 12]].map(([x, z, r], i) => <Ball key={"hill" + i} p={[x, -r * 0.55, z]} r={r} s={[1.6, 1, 1]} color={i % 2 ? "#6f9e3e" : "#86b356"} ink={0.1} />)}
    {[[-4, -3], [5, -6], [-6, -16], [8, -22], [-3, -28], [9, -36], [-8, -38], [11, -12], [-12, -8]].map(([x, z], i) => <Tree key={"tr" + i} p={[x, 0, z]} s={1.2 + (i % 3) * 0.25} leaf={i % 2 ? "#3f8e4a" : "#4fae5a"} />)}
    {[[-14, -10], [-14, -30], [-14, -50]].map(([x, z], i) => <Pylon key={"py" + i} p={[x, 0, z]} h={13} />)}
    {/* Jensen + NVIDIA building */}
    <Building p={[-5.5, 0, -7]} s={[6, 5, 5]} color="#2a2d36" seed={4} lit={0.5} trim="#16181e" />
    <LogoBanner brand="nvidia" p={[-5.5, 3.6, -4.45]} w={4.4} kind="banner" t={t} />
    <Person p={JP} h={jh} look={figureLook(JENSEN)} f={f} pose={{ mood: "grin", lightDir: ld, armR: [0.17, 0.5], armL: [-0.17, 0.5], talking: t > 13.45 && t < 16.0, seed: 3 }} />
    <FaceGroup p={JP}><Gpu p={gpuLoc} s={0.62} t={t} spin={1.6} glow={0.7 + 0.3 * Math.sin(t * 9)} shake={1} /><HandGrip h={jh} tgt={[0.17, 0.5]} dz={0.55} /><HandGrip h={jh} tgt={[-0.17, 0.5]} dz={0.55} /></FaceGroup>
    <Cable pts={cablePts} r={0.16} color="#1b1c22" t={t} pulses={16} speed={0.45} pulseRgb="140,255,90" pulseR={0.9} seg={140} />
    {/* old nuclear plant: towers, reactor hall, fence + CLOSED sign, Satya at the lever */}
    <CoolingTower p={[-7, 0, -74]} R={4.4} H={13} t={t} steam={steam} rust={0.45} />
    <CoolingTower p={[6, 0, -80]} R={4.4} H={13} t={t + 1.3} steam={steam * 0.85} rust={0.45} />
    <Box p={[9, 2.6, -62]} s={[7, 5.2, 6]} color="#b8ac98" line={4} />
    <Ball p={[9, 5.2, -62]} r={2.6} s={[1, 0.7, 1]} color="#c9bfae" ink={0.07} />
    {[0, 1, 2, 3].map((i) => <Box key={"w" + i} p={[6.2 + i * 1.8, 2.6, -58.95]} s={[1.0, 1.2, 0.06]} color={lit > 0.5 ? "#ffd770" : "#3a3440"} line={2} />)}
    {lit > 0 ? <GlowS p={[9, 2.8, -58.5]} r={5} color="rgba(255,215,110,1)" o={0.4 * lit} /> : null}
    <SPlane k="plant-s3" p={[9, 4.6, -58.95]} s={[5.4, 0.8]} px={[540, 80]} draw={label("RIVERBEND NUCLEAR · EST. 1974", "#e9e2d2", "#5a3a24", 34)} />
    <Lever p={LV} k={lk} s={ls} />
    <Person p={SP} h={sh} look={figureLook(SATYA, { hardhat: true })} f={f} pose={{ mood: t < 17.7 ? "smile" : t < 18.5 ? "focus" : "beam", lightDir: ld, armR: armR, armRK: reach, armL: [-0.16, 0.42], armLK: 0.5, seed: 9 }} />
    <FenceMesh p={[0, 0, -48.4]} w={16} h={3.8} />
    <FlipSign p={[-0.72, 2.0, -48.33]} w={1.1} h={0.5} front="CLOSED" back="OPEN" flip={flip} swing={0.08 * Math.sin(t * 2)} />
  </>);
};

/* =============================== S4: dollhouse cross-section, water burned =============================== */
const S4K: Key[] = [
  { t: 20.22, pos: [0, 1.8, 16.2], look: [0, 1.7, -1], fov: 48 },
  { t: 22.2, pos: [0.2, 2.0, 14.0], look: [0, 1.9, -1], fov: 48 },
  { t: 24.15, pos: [0.4, 2.9, 11.2], look: [-0.1, 2.9, -1], fov: 47 },
];
const S4: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "nightMoon", ld = MOODS[M].lightDir;
  const lvl = lerp(3.4, 1.1, seg(t, 20.4, 24.1, lin)), heat = 0.75 + 0.25 * Math.sin(t * 3);
  const vals = ["1,240,000", "2,480,000", "3,910,000", "5,260,000"], times = [20.55, 21.4, 22.2];
  const ki = times.filter((x) => t >= x).length, cf = vals[Math.max(0, ki - 1)], ct = vals[Math.min(ki, 3)], t0 = ki === 0 ? 99 : times[ki - 1];
  const DP: V3 = [-2.55, 0, -1.0], nozzle: V3 = [-1.45, 1.95, -0.85];
  const spray = Array.from({ length: 16 }, (_, i) => { const u = ((t * 2.2 + i / 16) % 1); return [lerp(nozzle[0], 0.45, u), nozzle[1] + Math.sin(u * PI) * 0.5 - u * 0.1, lerp(nozzle[2], -2.55, u)] as V3; });
  return (<>
    <Cam t={t} keys={S4K} />
    <MoodLights mood={M} />
    <pointLight position={[-1, 4.0, -1]} color="#ffd8a0" intensity={3.2} distance={9} decay={1.3} />
    <pointLight position={[1.2, 2.2, -2.2]} color="#ff6a3a" intensity={2.2 * heat} distance={6} decay={1.4} />
    <pointLight position={[-1.2, -1.5, -0.6]} color="#bfe4ff" intensity={2.2} distance={7} decay={1.4} />
    <MoodSky mood={M} p={[0, 14, -60]} s={[160, 70]} body={[0.72, 0.7]} />
    {/* exterior ground + soil cut around the basement */}
    <Surface p={[0, 0.01, -14]} s={[60, 24]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#2f5a3a", M)} b={moodTint("#2f5a3a", M)} />
    {[-1, 1].map((sd) => <React.Fragment key={sd}><Box p={[sd * 9.4, -2.3, -2]} s={[11, 4.6, 4]} color="#6a4a32" line={3} /><Box p={[sd * 9.4, 0.06, -2]} s={[11, 0.12, 4]} color="#3f7a3a" line={2} /></React.Fragment>)}
    <Box p={[0, -4.75, -2]} s={[30, 0.5, 4]} color="#5a3e2a" line={3} />
    {[[-7.5, -12], [7, -14], [-11, -18], [12, -9]].map(([x, z], i) => <Tree key={i} p={[x, 0, z]} s={1.4} leaf="#2a5a4a" />)}
    {[[-14, -24, 8], [-6, -30, 12], [6, -28, 10], [15, -22, 7]].map(([x, z, hh], i) => <BlockS key={"b" + i} p={[x, 0, z]} s={[5, hh, 4]} color="#2c3456" seed={i + 2} lit={0.45} />)}
    {/* building shell (front cut away) */}
    <Box p={[0, -2.3, -4.1]} s={[7.8, 4.6, 0.2]} color="#7a8090" line={3} />
    <Box p={[0, 2.3, -4.1]} s={[7.8, 4.6, 0.2]} color="#3a4256" line={3} />
    {[-1, 1].map((sd) => <Box key={"sw" + sd} p={[sd * 3.95, 0.25, -2]} s={[0.2, 9.9, 4.2]} color="#8a93a6" line={3} />)}
    <Box p={[0, -0.1, -2]} s={[7.9, 0.2, 4.2]} color="#9aa3b5" line={3} />
    <Box p={[0, 4.75, -2]} s={[8.1, 0.3, 4.4]} color="#9aa3b5" line={3} />
    <Box p={[0, -4.5, -2]} s={[7.9, 0.2, 4.2]} color="#6a7080" line={3} />
    <SPlane k="dc-s4" p={[0, 5.05, 0.21]} s={[4.2, 0.42]} px={[630, 64]} draw={label("AI DATA CENTER", "#1b2240", "#9fd0ff", 40)} />
    {/* server floor: hot racks, steam, Dev hosing */}
    <Surface p={[0, 0.01, -2]} s={[7.6, 4]} rot={[-PI / 2, 0, 0]} kind="tile" a="#4a5268" b="#434a5e" unit={0.9} />
    {[-0.55, 0.6, 1.75, 2.9].map((x, i) => <ServerRack key={i} p={[x, 0, -3.3]} w={1.05} h={3.4} d={1.0} t={t} seed={i + 30} hot={heat * (i === 0 ? 1 : 0.7)} />)}
    {[-0.55, 0.6, 1.75, 2.9].map((x, i) => <SteamPuffs key={"st" + i} p={[x, 3.4, -3.2]} t={t + i * 0.7} n={5} period={1.8} rise={1.1} spread={0.25} size={0.35} />)}
    <Person p={DP} look={dev} f={f} pose={{ mood: "focus", lightDir: ld, armR: [0.3, 0.52], armL: [0.12, 0.47], sweat: 0.9, hunch: 0.1, seed: 4 }} />
    <FaceGroup p={DP}><Cyl p={[0.32 * PERSON_H, 0.52 * PERSON_H, 0.3]} rt={0.07} rb={0.1} h={0.6} rot={[0, 0, -PI / 2]} color="#e5233a" line={2} /></FaceGroup>
    <Cable pts={[[nozzle[0] - 0.5, 1.9, -0.8], [-2.4, 1.3, -0.5], [-2.9, 0.1, -0.9], [-3.6, 0.1, -2.8], [-3.6, -0.1, -3.6]]} r={0.07} color="#c8102e" seg={30} />
    {spray.map((q, i) => <GlowS key={"sp" + i} p={q} r={0.16} color="rgba(120,200,255,1)" o={0.85} />)}
    <SteamPuffs p={[0.45, 1.9, -2.5]} t={t} n={7} period={1.2} rise={1.6} spread={0.3} size={0.5} />
    {/* basement: tank with the water level dropping, pump, pipes up to the racks + roof */}
    <Box p={[-1.2, -2.25, -2.8]} s={[4.6, 3.8, 0.12]} color="#5a6274" line={2} />
    {[-1, 1].map((sd) => <Box key={"tw" + sd} p={[-1.2 + sd * 2.3, -2.25, -1.9]} s={[0.12, 3.8, 1.9]} color="#6a7286" line={2} />)}
    <Box p={[-1.2, -4.1 + lvl / 2, -1.9]} s={[4.5, lvl, 1.7]} color="#2f7de0" line={2} />
    <Box p={[-1.2, -4.1 + lvl + 0.01, -1.9]} s={[4.5, 0.03, 1.7]} color="#8fd0ff" line={1} />
    <GlassPane p={[-1.2, -2.25, -0.95]} s={[4.6, 3.8]} t={t} tint="rgba(170,215,255,.14)" />
    <SPlane k="tank-s4" p={[-1.2, -0.75, -0.93]} s={[2.6, 0.36]} px={[520, 72]} draw={label("COOLING WATER", "#e9ecf2", "#1f4fa0", 42)} />
    <Cyl p={[2.6, -3.6, -2]} rt={0.5} h={1.4} color="#3d6a8a" line={2} />
    <Cable pts={[[1.2, -3.8, -1.9], [2.2, -3.8, -2], [2.6, -2.7, -2], [3.2, -1.6, -2.4], [3.3, 0.2, -3.0], [3.3, 3.8, -3.7], [1, 4.3, -3.7], [-0.5, 4.3, -3.6]]} r={0.12} color="#2f6bff" t={t} pulses={10} speed={0.8} pulseRgb="120,200,255" pulseR={0.45} />
    <Cable pts={[[-1.0, 3.6, -3.5], [-2.2, 4.35, -3.5], [-3.4, 4.35, -3.3], [-3.6, 5.0, -2.8], [-2.6, 5.3, -2.2]]} r={0.12} color="#c8402e" t={t} pulses={6} speed={0.9} pulseRgb="255,120,60" pulseR={0.45} />
    {/* roof: cooling unit venting steam + split-flap counter */}
    <Box p={[-2.4, 5.4, -2.2]} s={[2.2, 1.0, 1.8]} color="#8a93a6" line={3} />
    <SteamPuffs p={[-2.4, 5.9, -2.2]} t={t} n={8} period={2.2} rise={4} spread={0.6} size={0.9} />
    <FlipCounter p={[0.35, 6.85, -2.1]} s={0.72} t={t} t0={t0} from={cf} to={ct} digits={9} head="COOLING" label={"WATER USED\nTODAY"} sub="GALLONS" band="#1f5aa0" />
  </>);
};

/* =============================== S5: launch, roll-flip into space =============================== */
const LIFT = 25.55, ACC = 22;
const rocketY = (t: number) => (t > LIFT ? 0.5 * ACC * (t - LIFT) ** 2 : 0);
const S5: React.FC<Ctx> = ({ t, f }) => {
  void f; const M: MoodName = "golden";
  const y = rocketY(t), thrust = seg(t, 25.18, 25.45), fair = 1 - seg(t, 24.08, 24.65, Easing.inOut(Easing.quad));
  // camera: close on the fairing -> pull back to the pad -> follow the climb with a 180 deg roll on "flip"
  const kA = camAt(t, [{ t: 24.05, pos: [3.3, 16.4, 5.9], look: [0, 16.0, 0], fov: 42 }, { t: 24.9, pos: [8.5, 6.5, 30], look: [0, 8.5, 0], fov: 48 }, { t: 25.7, pos: [8.2, 6.2, 29], look: [0, 8.8, 0], fov: 48 }]);
  const fk = seg(t, 25.75, 26.4, sm), up = y + 9;
  const pos: V3 = [lerp(kA.pos[0], 5.5, fk), lerp(kA.pos[1], up - 9, fk), lerp(kA.pos[2], 16, fk)], look: V3 = [lerp(kA.look[0], 0, fk), lerp(kA.look[1], up + 6, fk), 0];
  const roll = PI * seg(t, 25.95, 26.85, sm), space = seg(t, 25.95, 26.75);
  const bg = mixHex("#ffb46a", "#03040e", space);
  return (<>
    <color attach="background" args={[bg]} />
    <Cam t={t} keys={[{ t, pos, look, fov: lerp(kA.fov ?? 48, 52, fk), roll }]} />
    <MoodLights mood={M} flash={thrust * 0.3 * (1 - space)} />
    <MoodSky mood={M} p={[0, 30, -175]} s={[420, 180]} body={[0.7, 0.42]} />
    <StarDome r={150} o={space} />
    <Surface p={[0, 0, 0]} s={[120, 120]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#a8a294", M)} b={moodTint("#9c968a", M)} unit={3} />
    <Surface p={[0, 0.01, -60]} s={[220, 60]} rot={[-PI / 2, 0, 0]} kind="plain" a="#4a7ad0" b="#4a7ad0" />
    <Box p={[0, -0.2, 0]} s={[4, 0.5, 4]} color="#3a3d46" line={3} />
    <Box p={[0, 0.02, 6]} s={[3, 0.06, 8]} color="#2a2c33" line={2} />
    {[[-14, -4], [16, -8], [-22, -20], [24, -26]].map(([x, z], i) => <Cyl key={"tank" + i} p={[x, 2.5, z]} rt={2.2} h={5} color="#eef0f4" line={3} />)}
    {[[-30, -40, 6], [34, -44, 9], [-8, -52, 5]].map(([x, z, hh], i) => <BlockS key={"bl" + i} p={[x, 0, z]} s={[8, hh, 6]} color="#c9b9a8" seed={i + 7} lit={0.2} />)}
    <LaunchTower p={[-3.3, 0, 0]} h={17.5} arm={seg(t, 24.55, 25.1)} armY={15.2} armLen={2.4} />
    <Rocket p={[0, y, 0]} fairing={fair} thrust={thrust} t={t} label="ORBIT-1" payload={<>{[-0.32, 0.32].map((x, i) => <ServerRack key={x} p={[x, 0.08, 0]} w={0.55} h={1.55} d={0.55} t={t} seed={i + 40} />)}</>} />
    <Plume p={[0, 0, 0]} t={t} t0={25.22} k={1} spread={11} n={28} size={1.9} />
    <Shockwave p={[0, 0.15, 0]} t={t} t0={25.22} r={11} dust="#efe3cf" />
    <Trail path={(ts) => [0, rocketY(ts), 0]} t={t} t0={LIFT + 0.05} dt={0.05} n={30} size={1.1} life={1.6} />
    {thrust > 0 ? <pointLight position={[0, y + 0.5, 2]} color="#ffb060" intensity={8 * thrust} distance={30} decay={1.2} /> : null}
  </>);
};

/* =============================== S6: orbit, above the clouds, no night, top-down wings, 24/7 =============================== */
const S6K: Key[] = [
  { t: 26.95, pos: [10.5, 3.2, 14.5], look: [0, -1.5, 0], fov: 50 },
  { t: 28.4, pos: [9.5, 4.5, 13.5], look: [0, -6.5, -5], fov: 52 },
  { t: 29.7, pos: [7.0, 10.5, 12.0], look: [0, -8, -6], fov: 52 },
  topDown(30.7, [0, 0, 0], 27, 50, 0),
  topDown(31.4, [0, 0, 0.1], 26.2, 50, 0.02),
  topDown(33.7, [0, 0, 0.6], 23, 50, 0.12),
];
const S6: React.FC<Ctx> = ({ t, f }) => {
  const dep = lerp(0.3, 1, seg(t, 29.9, 31.0, Easing.out(Easing.back(1.2)))), flow = seg(t, 30.6, 31.0), nightRot = lerp(0, PI * 2, seg(t, 28.0, 30.8, Easing.inOut(Easing.sin)));
  const ax: V3 = [lerp(2.6, 9.5, seg(t, 29.3, 30.4, Easing.in(Easing.quad))), 2.2 + Math.sin(t * 1.3) * 0.15, 2.6];
  return (<>
    <Cam t={t} keys={S6K} />
    <SpaceLights sun={[-6, 12, 2]} i={2.4} />
    <StarDome r={150} />
    <SunDisc p={[-70, 80, -30]} r={5} />
    <Planet p={[0, -42, -16]} r={28} rotY={t * 0.02} nightRot={nightRot} cloudRot={t * 0.01} />
    {[[-5, -11, 2], [5, -12, -3], [-1, -12.5, -8], [8, -11.5, 1]].map((q, i) => <Cloud key={i} p={q as V3} s={0.9 + (i % 2) * 0.35} />)}
    <OrbitalDC t={t} deploy={dep} flow={flow} glint={1} />
    <FlipCounter p={[0, 4.35, 0]} rot={[-PI / 2, 0, 0]} s={0.52} t={t} t0={32.35} from={"00/0"} to={"24/7"} digits={4} head="SOLAR POWER" label={"SUNLIGHT"} sub="HOURS / DAYS" band="#d9a441" />
    <Strut a={[0, 3.6, 0]} b={[0, 4.3, 0]} r={0.08} />
    {t < 30.6 ? <Person p={ax} h={2.4} look={astronaut} f={f} shadow={false} pose={{ mood: "beam", lightDir: -1, arms: "up", armK: 0.55 + 0.2 * Math.sin(t * 5), seed: 11 }} /> : null}
  </>);
};

/* =============================== S7: radiators dump heat into space =============================== */
const S7: React.FC<Ctx> = ({ t, f }) => {
  const yaw = lerp(0.62, 1.42, seg(t, 33.6, 36.95, sm)), C: V3 = [0, -1.0, 2.4], R = 15;
  const heat = lerp(0.25, 1, seg(t, 33.8, 34.6));
  return (<>
    <Cam t={t} keys={[{ t, pos: [C[0] + Math.sin(yaw) * R, 1.6, C[2] + Math.cos(yaw) * R], look: C, fov: 52 }]} />
    <SpaceLights sun={[-8, 6, -6]} i={2.2} />
    <StarDome r={150} />
    <SunDisc p={[-60, 30, -70]} r={4} o={0.9} />
    <Planet p={[0, -48, -10]} r={28} rotY={t * 0.02} nightRot={2.4} />
    <OrbitalDC t={t} heat={heat} flow={1} />
    {[1, -1].map((sd) => <Cable key={sd} pts={[[0, -0.25, sd * 0.9], [0, -0.3, sd * 2.0], [0, -0.3, sd * 4.0], [0, -0.3, sd * 6.1]]} r={0.07} color="#7a3a2a" t={t} pulses={6} speed={0.9} pulseRgb="255,130,50" pulseR={0.5} seg={24} />)}
    <Callout to={[0, -0.4, 3.2]} at={[0.4, 2.7, 2.0]} text="RADIATORS" k={seg(t, 34.35, 34.75)} s={1.15} />
    <Callout to={[0.6, -0.9, 6.0]} at={[1.2, 3.6, 4.6]} text="HEAT → SPACE" color="#ff8a3a" k={seg(t, 35.25, 35.65)} s={1.15} />
    <Person p={[2.4, -4.3, 4.0]} h={2.3} look={astronaut} f={f} shadow={false} pose={{ mood: t > 35.3 ? "laugh" : "smile", lightDir: -1, armR: [0.24, 0.55], armL: [0.05, 0.6], seed: 12 }} />
  </>);
};

/* =============================== S8: booster lands behind Elon, Bezos pushes the price tag =============================== */
const S8K: Key[] = [
  { t: 36.93, pos: [-1.6, 2.3, 11.5], look: [2.6, 7.4, -7], fov: 56 },
  { t: 38.95, pos: [-1.2, 2.4, 11.2], look: [2.2, 3.4, -5], fov: 52 },
  { t: 39.75, pos: [5.0, 2.6, 11.5], look: [7.2, 2.9, -1], fov: 50 },
  { t: 40.75, pos: [3.2, 3.4, 15.6], look: [3.0, 3.4, -1], fov: 50 },
  { t: 42.4, pos: [3.0, 3.6, 14.0], look: [3.0, 3.7, -1], fov: 48 },
];
const LAND = 38.95;
const S8: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "officeWarm", ld = MOODS[M].lightDir, cam = camAt(t, S8K).pos;
  const u = seg(t, 36.93, LAND, lin), by = 21 * (1 - u) ** 2, legs = seg(t, 37.9, 38.6), thr = t < LAND ? 1 : 1 - seg(t, LAND, LAND + 0.25);
  const EP: V3 = [0, 0, 0], eh = figureH(ELON);
  const sx = lerp(10.5, 4.2, seg(t, 39.15, 40.45, Easing.inOut(Easing.quad))), BP: V3 = [sx + 1.45, 0, -0.6], bh = figureH(BEZOS), pushing = t > 39.1 && t < 40.5;
  const slash = seg(t, 40.72, 41.15, Easing.out(Easing.quad)), stamp = seg(t, 41.3, 41.9);
  const grab = toLocal(BP, [sx + 0.35, 1.9, -0.55], cam, bh, true);
  return (<>
    <Cam t={t} keys={S8K} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 26, -140]} s={[320, 130]} />
    <Surface p={[0, 0, -20]} s={[120, 90]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#c9c3b5", M)} b={moodTint("#bdb7a8", M)} unit={3} />
    <Surface p={[0, 0.005, -70]} s={[260, 40]} rot={[-PI / 2, 0, 0]} kind="plain" a="#3f86d8" b="#3f86d8" />
    <SPlane k="lz-s8" p={[4.5, 0.02, -10]} rot={[-PI / 2, 0, 0]} s={[10, 10]} px={[512, 512]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "#ffd23a"; c.lineWidth = 26; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 20, 0, 7); c.stroke(); c.lineWidth = 34; c.beginPath(); c.moveTo(W * 0.3, H * 0.3); c.lineTo(W * 0.7, H * 0.7); c.moveTo(W * 0.7, H * 0.3); c.lineTo(W * 0.3, H * 0.7); c.stroke(); }} />
    {[[-12, -30], [20, -34], [-26, -44]].map(([x, z], i) => <Cyl key={"tk" + i} p={[x, 3, z]} rt={2.6} h={6} color="#eef0f4" line={3} />)}
    {[[-34, -50, 7], [30, -52, 10], [8, -56, 6]].map(([x, z, hh], i) => <BlockS key={"bl" + i} p={[x, 0, z]} s={[9, hh, 6]} color="#d8cbb8" seed={i + 9} lit={0.15} />)}
    <Rocket p={[15, 0, -16]} kind="glenn" t={t} />
    <LaunchTower p={[18, 0, -16]} h={21} color="#8a93a6" />
    {/* the booster landing on its legs */}
    <Rocket p={[4.5, by, -10]} stage="booster" legs={legs} fins={1} thrust={thr} t={t} soot={0.65} />
    <Plume p={[4.5, 0, -10]} t={t} t0={LAND - 0.35} k={0.6} spread={7} n={20} size={1.4} life={1.2} />
    {/* Elon, then Bezos pushing the price-tag stand in */}
    <Person p={EP} h={eh} look={figureLook(ELON)} f={f} pose={{ mood: slash > 0.3 ? "laugh" : "smirk", lightDir: ld, lookX: 0.5, armR: t > 37.5 && t < 39.6 ? [0.34, 0.78] : undefined, armRK: seg(t, 37.5, 37.85) * (1 - seg(t, 39.3, 39.6)), talking: t > 37.1 && t < 39.0, seed: 5 }} />
    <Box p={[sx, 0.12, -0.55]} s={[2.6, 0.12, 0.7]} color="#3a3d46" line={2} />
    {[-1, 1].map((sd) => <React.Fragment key={sd}><Cyl p={[sx + sd * 1.15, 1.75, -0.55]} rt={0.06} h={3.3} color="#c9ced8" line={2} /><Ball p={[sx + sd * 1.1, 0.12, -0.25]} r={0.14} color="#22252e" ink={0.03} /><Ball p={[sx + sd * 1.1, 0.12, -0.85]} r={0.14} color="#22252e" ink={0.03} /></React.Fragment>)}
    <Cyl p={[sx, 3.4, -0.55]} rt={0.05} h={2.4} rot={[0, 0, PI / 2]} color="#c9ced8" line={2} />
    <PriceTag p={[sx, 4.45, -0.5]} s={[3.1, 1.85]} from="$$$$$" to="$" slash={slash} stamp={stamp} />
    <Person p={BP} h={bh} look={figureLook(BEZOS)} f={f} pose={{ mood: stamp > 0.5 ? "laugh" : "smile", lightDir: ld, flip: true, stance: pushing ? "lean" : "stand", lean: 0.3, walk: (10.5 - sx) * WALK, speed: pushing ? 0.7 : 0, armR: grab, armL: [grab[0] - 0.03, grab[1] + 0.05], armRK: t < 40.9 ? 1 : 1 - seg(t, 40.9, 41.2), armLK: t < 40.9 ? 1 : 1 - seg(t, 40.9, 41.2), seed: 8 }} />
    {/* foreground lattice */}
    <LaunchTower p={[-4.6, 0, 5.6]} h={20} w={1.5} color="#c8402e" />
  </>);
};

/* =============================== S9: sun-powered supercomputer beams the answer down -> first-person phone =============================== */
const S9K: Key[] = [
  { t: 42.3, pos: [3.2, 121.6, 17], look: [0, 120, 0], fov: 50 },
  { t: 44.55, pos: [2.2, 121, 13.2], look: [0, 119.6, 0], fov: 50 },
  { t: 45.1, pos: [1.6, 113, 9], look: [0, 60, 0], fov: 52 },
  { t: 45.75, pos: [0.7, 30, 4], look: [0, 0, 0], fov: 54 },
  { t: 46.28, pos: [0, 2.98, 1.3], look: [0, 1.98, -0.1], fov: 55 },
  { t: 46.9, pos: [0, 2.95, 1.26], look: [0, 1.98, -0.12], fov: 54 },
];
// space push -> tilt down the beam -> decelerating dive into the first-person POV (manual: a spline overshoots into a near-still key)
const s9cam = (t: number): Key => {
  if (t < 45.15) return camAt(t, S9K.slice(0, 3));
  const u = Easing.out(Easing.cubic)(seg(t, 45.15, 46.35, lin)), A = S9K[2], B = S9K[4];
  const mid = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  return { t, pos: mid(A.pos, B.pos, u), look: mid(A.look, B.look, Math.min(1, u * 1.15)), fov: lerp(52, 55, u) };
};
const S9: React.FC<Ctx> = ({ t, f }) => {
  void f; const k = s9cam(t), cy = k.pos[1], sky = clamp((80 - cy) / 55);
  const bg = mixHex("#03040e", "#8ec4ff", sky), grow = seg(t, 44.94, 45.55, Easing.in(Easing.quad));
  const ph: V3 = [0, 2.05, 0.12];
  return (<>
    <color attach="background" args={[bg]} />
    <Cam t={t} keys={[k]} />
    <SpaceLights sun={[0, 6, -12]} i={1.6} amb={0.6 + sky * 0.6} bounce={0.4} />
    <StarDome p={[0, 120, 0]} r={150} o={1 - sky} />
    <SunDisc p={[0, 124, -80]} r={6} o={1 - sky * 0.8} />
    <OrbitalDC p={[0, 120, 0]} rot={[0.12, 0.35, 0]} t={t} flow={1} glint={1} heat={0.4} />
    <Beam a={[0, 114.6, 0]} b={[ph[0], ph[1] + 0.05, ph[2]]} r={0.32} t={t} grow={grow} o={1 - 0.75 * seg(t, 45.9, 46.4)} />
    {/* cloud deck the camera dives through */}
    <SPlane k="deck-s9" p={[0, 60, 0]} rot={[-PI / 2, 0, 0]} s={[340, 340]} px={[1024, 1024]} o={0.92} draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 260; i++) { const x = rnd3(i + 1) * W, y = rnd3(i + 2) * H, r = 14 + rnd3(i + 3) * 46; const d = Math.hypot(x - W / 2, y - H / 2); if (d < 40) continue; c.fillStyle = `rgba(255,255,255,${0.55 + rnd3(i + 4) * 0.4})`; c.beginPath(); c.ellipse(x, y, r * 1.6, r, 0, 0, 7); c.fill(); } }} />
    {[[-5, 61, 3], [6, 60, -2], [-3, 59, -6], [4, 61.5, 5], [0, 58.5, 8], [-8, 60, -9]].map((q, i) => <Cloud key={i} p={q as V3} s={2.4 + (i % 3) * 0.6} />)}
    {/* city + street seen from Dev's eyes */}
    <Surface p={[0, 0, 0]} s={[90, 90]} rot={[-PI / 2, 0, 0]} kind="tile" a="#9aa0ac" b="#8e94a0" unit={2} />
    <Box p={[0, 0.01, -6]} s={[6, 0.02, 60]} color="#3a3d46" line={0} />
    {Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2 + 0.2, r = 14 + (i % 3) * 6; return <BlockS key={"c" + i} p={[Math.cos(a) * r, 0, Math.sin(a) * r]} s={[5, 10 + (i * 7) % 16, 5]} color={["#c9b9a8", "#a8b8d0", "#d8c0a0", "#b0c4b8"][i % 4]} seed={i + 20} lit={0.2} face={Math.abs(Math.cos(a)) > 0.7 ? (Math.cos(a) > 0 ? "-x" : "+x") : "+z"} />; })}
    {/* first-person: Dev's arms + phone */}
    <Phone p={ph} rot={[-1.0, 0, 0]} s={0.56} t={t} t0={45.85} q="Why put AI in orbit?" a="Endless sunlight, free cooling, no grid limits." cps={60} glow={grow >= 1 ? 0.5 + 0.3 * Math.sin(t * 12) : 0} case="#2f3a5a" />
    {[-1, 1].map((sd) => <React.Fragment key={sd}><Ball p={[sd * 0.27, 1.86, 0.34]} r={0.06} color="#1e1714" ink={0.008} /><Strut a={[sd * 0.27, 1.86, 0.34]} b={[sd * 0.44, 1.7, 0.85]} r={0.035} color="#1e1714" ink={0} /><Strut a={[sd * 0.44, 1.7, 0.85]} b={[sd * 0.56, 1.52, 1.3]} r={0.09} color="#1fa38a" ink={0.015} /></React.Fragment>)}
  </>);
};

/* =============================== S10: tug-of-war over the power strip -> everyone looks up =============================== */
const S10K: Key[] = [
  { t: 46.79, pos: [0.7, 4.3, 11.4], look: [0, 1.7, 0], fov: 54 },
  { t: 48.9, pos: [0.5, 3.9, 10.3], look: [0, 1.8, 0], fov: 54 },
  { t: 50.3, pos: [1.8, 1.0, 9.6], look: [-0.5, 8, -6], fov: 56 },
  { t: 51.7, pos: [2.2, 0.72, 9.4], look: [-1, 14, -9], fov: 58 },
  { t: 53.2, pos: [2.3, 0.66, 9.3], look: [-1.4, 14.6, -9.3], fov: 58 },
];
const TUG_YAW = 0.42;
const tugW = (x: number, y: number, z = 0): V3 => [x * Math.cos(TUG_YAW) + z * Math.sin(TUG_YAW), y, -x * Math.sin(TUG_YAW) + z * Math.cos(TUG_YAW)];
const S10: React.FC<Ctx> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir, cam = camAt(t, S10K).pos;
  const stop = seg(t, 50.9, 51.3), sx = (0.3 * Math.sin(t * 3.1) + 0.12 * Math.sin(t * 7.3)) * (1 - stop), ROPE = 1.5;
  const satX = lerp(15, -4.5, seg(t, 49.2, 53.4, Easing.out(Easing.quad)));
  const team = [{ id: SAM, x: -1.85, s: -1 }, { id: ZUCK, x: -3.1, s: -1 }, { id: SUNDAR, x: 1.85, s: 1 }, { id: SATYA, x: 3.1, s: 1 }];
  return (<>
    <Cam t={t} keys={S10K} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 30, -150]} s={[320, 140]} body={[0.3, 0.4]} />
    {[[-14, 20, -30], [8, 24, -34], [22, 19, -26], [-4, 27, -40]].map((q, i) => <Cloud key={"cl" + i} p={q as V3} s={2.6 + (i % 2)} color="#ffe2c4" />)}
    <Surface p={[0, 0, -10]} s={[80, 60]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#d8b48a", M)} b={moodTint("#cca67c", M)} unit={2} />
    {[[-12, -14, 9], [-5, -18, 14], [3, -20, 11], [11, -15, 8], [-17, -8, 6], [16, -9, 7]].map(([x, z, hh], i) => <BlockS key={i} p={[x, 0, z]} s={[6, hh, 5]} color={["#d89a6a", "#c97a5a", "#e0b080", "#b8805a"][i % 4]} seed={i + 30} lit={0.3} />)}
    {[[-8, -4], [8, -5], [-10, 3], [10, 2]].map(([x, z], i) => <Tree key={"t" + i} p={[x, 0, z]} s={1.3} leaf="#5a9a3a" />)}
    {[[-6.5, -2.5], [6.5, -2.5]].map(([x, z], i) => <Box key={"lamp" + i} p={[x, 2.5, z]} s={[0.15, 5, 0.15]} color="#3a3d46" line={2} />)}
    {/* the frame-0 power strip, yanked back and forth between two teams */}
    <group rotation={[0, TUG_YAW, 0]}>
      <PowerStrip p={[sx, 0, 0]} s={1.5} n={4} plugs={0} t={t} spark={1 - stop * 0.5} glow={0.8} />
      {[-1, 1].map((sd) => <Cable key={sd} pts={[[sx + sd * 1.75, 0.22, 0], [sx + sd * 1.95, 0.9, 0], [sx + sd * 2.4, ROPE, 0], [sx + sd * 3.6, ROPE - 0.05, 0], [sx + sd * 4.4, 0.7, 0.2], [sx + sd * 4.9, 0.05, 0.5]]} r={0.075} color="#22252e" seg={30} />)}
    </group>
    <DustS t={t} n={10} c={[0, 0.3, 0]} area={[8, 0.8, 2]} color="rgba(255,230,190,.8)" />
    {team.map((m, i) => {
      const P = tugW(m.x + sx, 0), h = figureH(m.id), fl = m.s > 0;
      const g1 = toLocal(P, tugW(m.x + sx - m.s * 0.42, ROPE), cam, h, fl), g2 = toLocal(P, tugW(m.x + sx + m.s * 0.05, ROPE - 0.04), cam, h, fl);
      return <Person key={m.id} p={P} h={h} look={figureLook(m.id, m.id === SATYA ? { hardhat: true } : {})} f={f} pose={{ mood: stop > 0.5 ? (i % 2 ? "shock" : "beam") : i % 2 ? "angry" : "grin", lightDir: ld, flip: fl, stance: stop > 0.6 ? "stand" : "lean", lean: -0.3, armR: g1, armL: g2, armRK: 1 - stop, armLK: 1 - stop, lookX: stop > 0.5 ? 0 : 0.6, sweat: 0.45 * (1 - stop), seed: 20 + i }} />;
    })}
    <Person p={[2.7, 0, 5.4]} look={dev} f={f} pose={{ mood: t > 50.6 ? "beam" : "smirk", lightDir: ld, arms: t > 51.2 ? "up" : "chest", armK: t > 51.2 ? seg(t, 51.2, 51.6) * 0.6 : 0.5, flip: true, seed: 33 }} />
    <OrbitalDC p={[satX, 26, -8]} rot={[0.25, 0.4 + t * 0.05, 0.15]} s={0.9} t={t} glint={1} flow={1} />
    <GlowS p={[satX, 26, -8]} r={6} color="rgba(255,226,150,1)" o={0.35 + 0.15 * Math.sin(t * 4)} />
  </>);
};

/* =============================== timeline =============================== */
const CUTS = [0, 5.69, 13.3, 20.22, 24.05, 26.95, 33.6, 36.93, 42.3, 46.79, 53.06];
export const ORBIT_AI_FRAMES = 1594;
export const OrbitAI: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Audio src={staticFile("mix.wav")} />
    <BrandFonts>
      <Scene first start={CUTS[0]} end={CUTS[1]} bg="#1c1424" mood="dramatic">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg="#f3dcc0" mood="officeWarm" trans="whip">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg="#ffb46a" mood="golden" trans="zoom">{(c) => <S3 {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg="#141a46" mood="nightMoon">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg="#ffb46a" mood="golden" grade={0.7} trans="flash">{(c) => <S5 {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#03040e">{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg="#03040e" trans="whip">{(c) => <S7 {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg="#cfe6ff" mood="officeWarm" trans="iris">{(c) => <S8 {...c} />}</Scene>
      <Scene start={CUTS[8]} end={CUTS[9]} bg="#03040e" trans="zoom">{(c) => <S9 {...c} />}</Scene>
      <Scene start={CUTS[9]} end={CUTS[10]} bg="#ffb46a" mood="golden">{(c) => <S10 {...c} />}</Scene>
      <SpaceOverlay />
      <Captions />
    </BrandFonts>
  </AbsoluteFill>
);
// vignette over the pure-space scenes (S6, S7, first half of S9)
const SpaceOverlay: React.FC = () => { const t = useCurrentFrame() / FPS; const o = (t >= CUTS[5] && t < CUTS[7]) ? 0.55 : t >= CUTS[8] && t < 45.2 ? 0.5 : 0; return o > 0 ? <SpaceVignette o={o} /> : null; };
void Sign; void Spark; void SparkLoop; void THREE;
