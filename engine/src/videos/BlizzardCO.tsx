// "He dragged his family into a blizzard" — carbon-monoxide explainer, 9:16 720x1280 30 fps, 56.37 s voiceover (trimmed). v10 style.
// S1  frame 0 = a dad hauling his sleeping family on a mattress through a blizzard, red CO alarm pulsing in the open door behind;
//     crane up on "deadly blizzard", drop back down as their eyes snap open ("woke up").
// S2  push across the fence to the neighbour's warm window: he watches with cocoa, laughing.  S3 low angle: he throws the sash up and yells.
// S4a heater-dial macro LOW -> MAX ("cranked"), pull back to the smug neighbour.  S4b blankets drop on the couch, he tapes the door shut.
// S5a the father blocks his own front door, porch thermometer -18°.  S5b the family shivers under the snow-covered duvet.
// S6a hours later: ambulance arrives.  S6b door bursts in (peak 1), collapsed family, oxygen mask on "unconscious".
// S7a the alley: drifts bury both furnace vents, exhaust chokes back.  S7b dollhouse cross-section: CO backs up and fills both houses.
// S8a "invisible, odorless": the molecule ghosts out, the neighbour sniffs and shrugs.  S8b first-person: eyelids close ("sleep").
// S9a dark living room: CO alarm macro, the dad opens a window, the gas stays ("isn't enough").  S9b reverse of frame 0: he drags them out, calls 911.
// S10 dawn: neighbour family on gurneys with oxygen; pan to the snow-covered family, frozen blue on "froze", sunrise + hug on "saved them all" (peak 2).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, RBox } from "../style/toon";
import { Look, Pose } from "../style/puppet";
import { Person, PERSON_H, seg, lerp, clamp, V3, MoodName, MoodLights, MoodSky, MoodGrade, ikFromWorld, setStyleV10, LightShafts, springOver, springTo, seatFrac } from "../style/kit";
import { Cam, Key, camAt, Callout, StreetLamp, Mug, Extrude, Shockwave } from "../style/extra";
import { SPlane, GlowS, Poof } from "../style/extra2";
import { Smartphone } from "../style/props";
import { Rod } from "../style/vehicles";
import { Snowfall, SnowGust, SnowGround, Drift, snowHeight, SnowLump, PineTree, SuburbHouse, PicketFence, Mailbox, SnowShovel, Mattress, Duvet, Thermometer, SpaceHeater, COAlarm, COHaze, COMolecule, SnowBurst, Furnace, VentHood, VentPuffs, Gurney, OxygenMask, Quilt, Icicles, WINTER_CAST, LivingRoomSet, ROOM, AmbulanceGLB } from "../style/winter";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
const PI = Math.PI;

/* ---------- scene wrapper: 5 transitions + mood grade (+ optional screen-space overlay / css filter) ---------- */
type SceneP = { start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood?: MoodName; children: (c: Ctx) => React.ReactNode; over?: (c: Ctx) => React.ReactNode; css?: (t: number) => string };
const Scene: React.FC<SceneP> = ({ start, end, first, ...rest }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} {...rest} /></Sequence>;
};
const Inner: React.FC<Omit<SceneP, "start" | "end"> & { from: number }> = ({ from, first, trans = "ghost", bg, mood, children, over, css }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.3) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}${css ? " " + css(t) : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {mood ? <MoodGrade mood={mood} t={t} strength={0.8} /> : null}
      {over ? over({ t, f }) : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- cast (continuity lock: one Look per character for the whole video) ---------- */
const C = WINTER_CAST;
const H = PERSON_H, HG = H * 0.68, HB = H * 0.6, HK = H * 0.62; // girl / boy / neighbour's kid
const camPos = (t: number, keys: Key[]) => camAt(t, keys).pos as V3;
const pulse = (t: number, t0: number, dur = 0.35) => Math.sin(PI * clamp((t - t0) / dur));
const ease = (t: number, a: number, b: number) => seg(t, a, b, Easing.inOut(Easing.cubic));

/* ---------- world: two houses side by side, picket fence between the yards, street in front ---------- */
const HS = 1.3, DAD_P: V3 = [-11, 0, 0], NB_P: V3 = [11, 0, 0];
const hw = (P: V3, l: V3): V3 => [P[0] + HS * l[0], P[1] + HS * l[1], P[2] + HS * l[2]];
const DAD_DOOR = hw(DAD_P, [3, 0.7, 4]), NB_WIN = hw(NB_P, [-3, 2.3, 4]), DAD_WIN = hw(DAD_P, [-3, 2.3, 4]);
const VENT_D = hw(DAD_P, [5.02, 1.05, -1.44]), VENT_N = hw(NB_P, [-5.02, 1.05, -1.44]);
const ROAD_Z = 25, MZ = 12;
const BASE_DRIFTS: Drift[] = [
  { a: [-17, 6.2], b: [-4.6, 6.2], h: 0.55, r: 1.2 }, { a: [4.6, 6.2], b: [17, 6.2], h: 0.55, r: 1.2 },
  { a: [0, 5.6], b: [0, 18], h: 0.5, r: 1.0 }, { a: [-30, 19.5], b: [30, 19.5], h: 0.45, r: 1.3 },
  { a: [-12, 15], b: [-9, 16.5], h: 0.35, r: 1.8 }, { a: [7, 13], b: [11, 15], h: 0.4, r: 2.0 },
];
const ventDrift = (k: number): Drift[] => [{ a: [-3.95, -6.5], b: [-3.95, 2.0], h: 0.3 + 2.0 * k, r: 1.15 }, { a: [3.95, -6.5], b: [3.95, 2.0], h: 0.3 + 2.0 * k, r: 1.15 }];
const gy = (x: number, z: number) => snowHeight(x, z, BASE_DRIFTS, 0, 0.06);

type StreetOpts = { t: number; dadDoor?: number; alarm?: number; nbLit?: number; winOpen?: number; ventK?: number; snow?: number; wind?: number; c?: V3; area?: V3; mood?: MoodName; dawn?: number; lights?: boolean; gust?: number; amb?: { x: number; lights: number }; dadWinAlarm?: number; fogNear?: number };
const Street: React.FC<StreetOpts> = ({ t, dadDoor = 0, alarm = 0, nbLit = 1, winOpen = 0, ventK = 1, snow = 1, wind = -3.2, c = [0, 0, 12], area = [40, 20, 34], mood = "blizzard", dawn = 0, lights = true, gust = 1, amb, dadWinAlarm = 0, fogNear }) => {
  const gold = mood === "golden", fogC = gold ? "#d8b8b8" : "#3a4d80";
  const alarmPulse = Math.pow(0.5 + 0.5 * Math.sin(t * 7), 3);
  return (<>
    <fog attach="fog" args={[fogC, fogNear ?? (gold ? 45 : 16), gold ? 170 : 78]} />
    <MoodLights mood={mood} />
    <MoodSky mood={mood} p={[0, 30, -90]} s={[340, 150]} body={[0.7, 0.32]} />
    <group rotation={[0, PI, 0]}><MoodSky mood={mood} p={[0, 30, -120]} s={[360, 150]} body={[0.4, 0.3]} /></group>
    <SnowGround p={[0, 0, 10]} s={[130, 100]} seg={[130, 100]} drifts={BASE_DRIFTS} tile={7} />
    {/* alley patch: fine mesh for the drifts that bury both furnace vents */}
    <SnowGround p={[0, 0.015, -2.2]} s={[9.2, 9.6]} seg={[70, 70]} drifts={[...BASE_DRIFTS, ...ventDrift(ventK)]} tile={7} />
    <SPlane k="road-snow" p={[0, 0.12, ROAD_Z + 2]} rot={[-PI / 2, 0, 0]} s={[130, 10]} px={[1024, 96]} draw={(cc, W, Hh) => { cc.fillStyle = "#c7d2e8"; cc.fillRect(0, 0, W, Hh); cc.fillStyle = "rgba(70,84,120,.55)"; [0.22, 0.34, 0.62, 0.74].forEach((y) => cc.fillRect(0, Hh * y, W, Hh * 0.06)); cc.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 80; i++) cc.fillRect((i * 97) % W, (i * 53) % Hh, 18, 3); }} />
    {/* houses */}
    <SuburbHouse k="dad" p={DAD_P} s={HS} siding="#6f8fb5" door="#c23b3b" roof="#3e3448" lit={0} doorOpen={dadDoor} alarm={alarm} vent="+x" t={t} />
    <SuburbHouse k="nb" p={NB_P} s={HS} siding="#e6c58f" door="#2f6b4f" roof="#5a3a2e" lit={nbLit} room winOpen={winOpen} winKind="casement" frost={0.3} vent="-x" porchLight={nbLit} t={t} curtains="#c8473a" />
    <SuburbHouse k="bgL" p={[-36, 0, -4]} s={HS} siding="#9a7aa8" roof="#3a3040" door="#e0a92a" lit={gold ? 0 : 0.7} icicles={false} t={t} />
    <SuburbHouse k="bgR" p={[34, 0, -6]} s={HS} siding="#8fb59a" roof="#3a4038" door="#7a2632" lit={0} icicles={false} t={t} />
    {alarm > 0 ? <COAlarm p={[DAD_DOOR[0], DAD_DOOR[1] + 3.4, DAD_DOOR[2] - 0.05]} s={0.42} t={t} alarm={alarm} ppm={386} rings={false} /> : null}
    {dadWinAlarm > 0 ? <GlowS p={[DAD_WIN[0], DAD_WIN[1], DAD_WIN[2] + 0.3]} r={2.6} color="rgba(255,40,40,1)" o={dadWinAlarm * (0.25 + 0.6 * alarmPulse)} /> : null}
    {/* neighbour's lit room interior: lamp, frame, plant */}
    {nbLit > 0 ? <><GlowS p={[NB_WIN[0] - 1.6, 4.0, 1.8]} r={1.8} color="rgba(255,200,120,1)" o={0.5} /><Cyl p={[NB_WIN[0] - 1.9, 2.6, 1.6]} rt={0.05} h={3.2} color="#8c92a8" line={1.5} /><Cyl p={[NB_WIN[0] - 1.9, 4.3, 1.6]} rt={0.32} rb={0.52} h={0.6} color="#ffe9a8" line={1.5} />
      <SPlane k="nb-frame" p={[NB_WIN[0] + 1.4, 3.6, -0.3]} s={[1.3, 1.0]} px={[130, 100]} draw={(cc, W, Hh) => { cc.fillStyle = "#8a5a2a"; cc.fillRect(0, 0, W, Hh); cc.fillStyle = "#7ab0e0"; cc.fillRect(10, 10, W - 20, Hh - 20); cc.fillStyle = "#4a8a4a"; cc.beginPath(); cc.moveTo(10, Hh - 10); cc.lineTo(W * 0.4, Hh * 0.45); cc.lineTo(W - 10, Hh - 10); cc.fill(); }} /></> : null}
    <Icicles p={[NB_WIN[0], NB_WIN[1] + 2.0, NB_WIN[2] + 0.25]} w={3.0} n={9} len={0.55} seed={7} />
    {/* yards */}
    <PicketFence a={[0, 5.6]} b={[0, 18.2]} snow={snow > 0 || gold ? 1 : 0} />
    <PicketFence a={[-24, 18.4]} b={[-9.2, 18.4]} /><PicketFence a={[-4.6, 18.4]} b={[4.0, 18.4]} /><PicketFence a={[9.4, 18.4]} b={[24, 18.4]} />
    <Mailbox p={[-3.2, gy(-3.2, 19.6), 19.6]} /><Mailbox p={[13.4, gy(13.4, 19.6), 19.6]} color="#c23b3b" />
    <SnowShovel p={[-13.2, 0.4, 7.4]} rot={[0.1, 0.3, 0.12]} />
    {[[-24, -14, 1.3], [-20, -18, 1.1], [-2, -16, 1.4], [3, -20, 1.2], [22, -15, 1.35], [27, -19, 1.1], [-28, 10, 1.0], [26, 11, 1.1], [-45, 4, 1.3], [44, 2, 1.2], [-30, 40, 1.2], [6, 44, 1.3], [32, 42, 1.1]].map(([x, z, sc], i) => <PineTree key={i} p={[x, 0, z]} s={sc * 1.6} />)}
    {[[-14.5, 13.5, 0.9], [15.5, 12.5, 1.1], [-1.4, 9, 0.6], [3, 15, 0.8]].map(([x, z, r], i) => <SnowLump key={i} p={[x, 0.1, z]} r={r} />)}
    {lights ? <><StreetLamp p={[-17, 0, 21]} h={8.5} on={gold ? 0 : 1} /><StreetLamp p={[17, 0, 21]} h={8.5} flip on={gold ? 0 : 1} />
      {!gold ? <><pointLight position={[-16.1, 8, 21]} color="#ffd690" intensity={1.6} distance={22} decay={1.2} /><pointLight position={[16.1, 8, 21]} color="#ffd690" intensity={1.6} distance={22} decay={1.2} /></> : null}</> : null}
    {amb ? <AmbulanceGLB p={[amb.x, 0.12, ROAD_Z + 1.2]} t={t} lights={amb.lights} /> : null}
    {/* weather */}
    {snow > 0 ? <Snowfall t={t} c={[c[0], c[1] - 2, c[2]]} area={area} n={Math.round(2200 * snow)} size={0.14} wind={wind} fall={2.6} swirl={0.55} o={0.95} /> : null}
    {snow > 0 && gust > 0 ? <SnowGust t={t} c={[c[0], c[1] - 1, c[2]]} area={[area[0], 10, area[2] * 0.55]} sheets={3} speed={wind < 0 ? -1.0 : 1.0} o={0.7 * gust} /> : null}
    {dawn > 0 ? <><GlowS p={[26, 12, -80]} r={60} color="rgba(255,190,110,1)" o={0.85 * dawn} /><LightShafts rgb="255,214,150" p={[16, 22, -20]} t={t} n={4} len={46} w={4} o={0.22 * dawn} tiltZ={-0.5} spread={6} /></> : null}
  </>);
};

/* ---------- the haul: mattress + sleeping family + rope + dad. axis "x" (S1, camera in front) or "z" (S9b, camera at the side) ---------- */
type HaulP = { t: number; f: number; d: number /* dad position along the axis */; cp: V3; axis?: "x" | "z"; lane?: number; wake?: number; snowK?: number; dad?: boolean; dadPose?: Partial<Pose>; famFlip?: boolean; dadFlip?: boolean; sit?: number; shiver?: number; tint?: string; famMood?: Pose["mood"]; dadAction?: Pose["action"]; quilt?: boolean };
const Haul: React.FC<HaulP> = ({ t, f, d, cp, axis = "x", lane = MZ, wake = 0, snowK = 0, dad = true, dadPose = {}, famFlip = true, dadFlip = true, sit = 0, shiver = 0, tint, famMood, dadAction = "drag", quilt = true }) => {
  const W = (along: number, across: number, y: number): V3 => (axis === "x" ? [along, y, lane + across] : [lane + across, y, along]);
  const mc = d - 0.85 - 2.1, mp = W(mc, 0, 0), my = gy(mp[0], mp[2]) + 0.02, top = my + 0.5;
  const hand = W(d - 0.05, axis === "x" ? 0.15 : -0.15, 2.75), bar = W(d - 0.85 + 0.0, 0, my + 0.3);
  const jolt = (t0: number) => (wake > 0 ? 0.18 * springOver(t - t0, { amp: 1, decay: 7, freq: 20 }) : 0);
  // lying: heads toward the dad (pillow end); hips staggered so the three faces read separately
  const fam: { look: Look; h: number; ac: number; al: number; seed: number }[] = [
    { look: C.mom, h: H, ac: -0.8, al: mc + 0.35, seed: 1 },
    { look: C.girl, h: HG, ac: 0.0, al: mc - 0.25, seed: 4 },
    { look: C.boy, h: HB, ac: 0.75, al: mc - 0.7, seed: 7 },
  ];
  const sitAl = [mc + 1.15, mc + 0.2, mc - 0.75], sitAc = [-0.55, 0.05, 0.55];
  const dp = W(d, axis === "x" ? 0.15 : -0.15, 0);
  return (<>
    <Mattress p={mp} yaw={axis === "x" ? PI : PI / 2} pillows={false} />
    {fam.map((m, i) => {
      const mood = famMood ?? (wake > 0.5 ? (i === 0 ? "shock" : "worry") : "sleep");
      if (sit > 0) { const sp = W(sitAl[i], sitAc[i], 0); return <Person key={i} p={[sp[0], my, sp[2]]} h={m.h} look={m.look} f={f + i * 17} shadow={false} action={shiver > 0 ? "shiver" : undefined} pose={{ stance: "sit", seat: seatFrac(0.5, m.h), mood, lightDir: 1, snow: snowK, coldBreath: 1, seed: m.seed, faceTint: tint, lookX: i === 0 ? -0.2 : 0.2 }} />; }
      const lp = W(m.al, m.ac, 0);
      return <Person key={i} p={[lp[0], top + jolt(5.59 + i * 0.08), lp[2]]} h={m.h} look={m.look} f={f + i * 17} shadow={false} pose={{ stance: "lie", flip: famFlip, mood, lightDir: 1, snow: snowK, coldBreath: wake > 0.5 ? 1 : 0.35, seed: m.seed, faceTint: tint }} />;
    })}
    {sit > 0 ? (quilt ? <Quilt p={W(mc + 0.2, 1.25, my + 0.5)} s={[3.8, 0.95]} th={0.4} rot={axis === "x" ? [-0.35, 0, 0] : [-0.35, PI / 2, 0]} k="haulq" /> : null)
      : <Duvet p={W(mc - 1.05, 0.05, top - 0.06)} s={[2.1, 2.75]} th={0.42} yaw={axis === "x" ? 0 : PI / 2} />}
    <Rod a={bar} b={hand} r={0.05} color="#c8a25a" />
    {dad ? <Person p={[dp[0], gy(dp[0], dp[2]), dp[2]]} h={H} look={C.dad} f={f} aspect={1.05} action={dadAction} pose={{ mood: "angry", flip: dadFlip, lightDir: 1, coldBreath: 1, snow: snowK * 0.6, armR: ikFromWorld(cp, dp, H, hand, dadFlip), armL: ikFromWorld(cp, dp, H, [hand[0] + (axis === "x" ? -0.3 : 0), hand[1] - 0.25, hand[2] + (axis === "z" ? -0.3 : 0)], dadFlip), faceTint: tint, ...dadPose }} /> : null}
  </>);
};

/* =================== S1 0 – 6.43  dragging the sleeping family out into the blizzard =================== */
const dadX1 = (t: number) => lerp(-6.2, -2.0, clamp(t / 6.43));
const S1keys: Key[] = [
  { t: 0, pos: [-7.0, 5.0, 19.4], look: [-8.0, 1.25, MZ], fov: 50 },
  { t: 2.5, pos: [-5.4, 5.1, 19.2], look: [-6.4, 1.3, MZ], fov: 50 },
  { t: 3.95, pos: [0.6, 14.5, 38], look: [-0.5, 3.8, 4], fov: 54 },
  { t: 4.7, pos: [0.2, 13.8, 37], look: [-0.8, 3.7, 4.5], fov: 54 },
  { t: 5.95, pos: [-3.2, 3.6, 18.0], look: [-4.4, 1.25, MZ], fov: 46 },
  { t: 6.6, pos: [-3.0, 3.5, 17.6], look: [-4.2, 1.25, MZ], fov: 46 },
];
const S1 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S1keys), dx = dadX1(t), wake = seg(t, 5.55, 5.75);
  return (<>
    <Cam t={t} keys={S1keys} />
    <Street t={t} dadDoor={1} alarm={1} c={[cp[0] * 0.5 - 2, 0, (cp[2] + MZ) / 2]} area={[34, 22, 30]} />
    <Haul t={t} f={f} d={dx} cp={cp} wake={wake} dadPose={{ lookX: wake > 0 ? -0.7 : 0 }} />
  </>);
};

/* =================== S2 6.43 – 10.24  the neighbour watches from his warm window =================== */
const NBI: V3 = [NB_WIN[0], 1.01, 4.3];
const S2keys: Key[] = [
  { t: 6.43, pos: [-0.8, 3.6, 14.6], look: [6.6, 3.1, 4.9], fov: 46 },
  { t: 10.3, pos: [5.7, 3.3, 10.4], look: [7.05, 3.35, 4.6], fov: 40 },
];
const NbWindow: React.FC<{ t: number; f: number; cp: V3; mood: Pose["mood"]; talking?: boolean; lean?: number; point?: number; mug?: boolean; gesture?: number }> = ({ t, f, cp, mood, talking, lean = 0, point = 0, mug = true, gesture = 0 }) => {
  const P: V3 = [NBI[0], NBI[1], lerp(NBI[2], 4.95, lean)];
  const mugP: V3 = [P[0] - 0.55, 3.05, P[2] + 0.3];
  const pt: V3 = [P[0] - 1.7, 2.5 - 0.5 * point, P[2] + 1.4];
  return (<>
    {mug ? <Mug p={[mugP[0], mugP[1] - 0.25, mugP[2]]} s={0.55} color="#c8473a" /> : null}
    {mug ? Array.from({ length: 3 }, (_, i) => <GlowS key={i} p={[mugP[0] + Math.sin(t * 2 + i) * 0.06, mugP[1] + 0.2 + ((t * 0.6 + i / 3) % 1) * 0.6, mugP[2]]} r={0.16} color="rgba(255,255,255,1)" o={0.4 * (1 - ((t * 0.6 + i / 3) % 1))} />) : null}
    <Person p={P} h={H} look={C.neighbor} f={f} shadow={false} action={talking ? "talk" : undefined} pose={{ mood, talking, lightDir: -1, lookX: -0.55, gesture, armL: mug ? ikFromWorld(cp, P, H, mugP) : undefined, armR: point > 0 ? ikFromWorld(cp, P, H, pt) : undefined }} />
  </>);
};
const S2 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S2keys), laugh = t > 9.25;
  return (<>
    <Cam t={t} keys={S2keys} />
    <Street t={t} c={[3, 0, 10]} area={[26, 18, 22]} wind={-2.6} />
    <NbWindow t={t} f={f} cp={cp} mood={laugh ? "laugh" : "smirk"} talking={laugh} gesture={laugh ? 0.6 : 0} />
  </>);
};

/* =================== S3 10.24 – 13.34  "Are you crazy?!" =================== */
const S3keys: Key[] = [
  { t: 10.24, pos: [6.1, 0.95, 10.4], look: [7.1, 3.75, 4.8], fov: 50 },
  { t: 13.4, pos: [6.5, 1.1, 9.3], look: [7.1, 3.85, 4.8], fov: 46 },
];
const S3 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S3keys), open = springTo(t, 10.24, 0.3, 0, 1, 0.1), lean = ease(t, 10.4, 10.85), pt = seg(t, 11.5, 11.8);
  return (<>
    <Cam t={t} keys={S3keys} fovKick={[10.3]} />
    <Street t={t} winOpen={open} c={[6.5, 0, 8]} area={[18, 16, 16]} wind={-3.0} />
    <GlowS p={[NB_WIN[0], NB_WIN[1], NB_WIN[2] + 0.6]} r={3.4} color="rgba(255,190,110,1)" o={0.16 * open} />
    <NbWindow t={t} f={f} cp={cp} mood={t < 11.4 ? "laugh" : "angry"} talking lean={lean} point={pt} mug={t < 10.4} gesture={0.5} />
  </>);
};

/* =================== S4a 13.34 – 16.67  "cranked up a backup indoor heater" =================== */
// macro on the dial (his hand reaches in from the right and cranks LOW -> MAX), then a high pull-back: smug neighbour beside the glowing
// heater, wife + kid on the couch above him (high camera stacks the couch above his head so no face hides another)
const HEAT = ROOM.heater, HEAT_S = 0.9, HYAW = 0.55;
const HF: V3 = [Math.sin(HYAW), 0, Math.cos(HYAW)], HR: V3 = [Math.cos(HYAW), 0, -Math.sin(HYAW)]; // heater front / heater right
const heatW = (lx: number, ly: number, lz: number): V3 => [HEAT[0] + HEAT_S * (lx * HR[0] + lz * HF[0]), HEAT_S * ly, HEAT[2] + HEAT_S * (lx * HR[2] + lz * HF[2])];
const offH = (p: V3, front: number, rgt: number, up: number): V3 => [p[0] + HF[0] * front + HR[0] * rgt, p[1] + up, p[2] + HF[2] * front + HR[2] * rgt];
const dialW = heatW(0.68, 1.6, 0.47);
// hand on the knob: follows the pointer tip as the dial turns (pointer angle = SpaceHeater's -dial*1.4PI + 0.7PI)
const dialHand = (dial: number): V3 => { const th = -dial * PI * 1.4 + PI * 0.7; return offH(dialW, 0.16, -Math.sin(th) * 0.12, Math.cos(th) * 0.12); };
const NB4: V3 = offH([dialW[0], 0, dialW[2]], 0.5, 1.05, 0); // beside the heater; his billboard sits just in front of the dial so his hand draws over the knob
const WIFE: V3 = [-0.3, 0, -3.15], KID: V3 = [1.6, 0, -3.15];
const S4akeys: Key[] = [
  { t: 13.34, pos: offH(dialW, 3.0, 0.25, 0.5), look: offH(dialW, 0, 0.12, 0.16), fov: 46 },
  { t: 14.5, pos: offH(dialW, 2.7, 0.2, 0.42), look: offH(dialW, 0, 0.1, 0.12), fov: 46 },
  { t: 14.95, pos: offH(dialW, 2.75, 0.22, 0.44), look: offH(dialW, 0, 0.1, 0.12), fov: 46 },
  { t: 16.1, pos: offH(dialW, 7.0, 0.6, 3.7), look: offH(dialW, 0, 0.9, 0.5), fov: 50 },
  { t: 16.8, pos: offH(dialW, 6.8, 0.6, 3.65), look: offH(dialW, 0, 0.9, 0.5), fov: 50 },
];
const Couchers: React.FC<{ f: number; mood?: Pose["mood"]; kidMood?: Pose["mood"]; tilt?: number; lightDir?: -1 | 0 | 1 }> = ({ f, mood = "smile", kidMood, tilt = 0, lightDir = -1 }) => (<>
  <Person p={WIFE} h={H} look={C.neighborWife} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(0.9), mood, lightDir, tilt, armR: [0.12, 0.42], armL: [-0.1, 0.42] }} />
  <Person p={KID} h={HK} look={C.neighborKid} f={f + 9} shadow={false} pose={{ stance: "sit", seat: seatFrac(0.9, HK), mood: kidMood ?? mood, lightDir, tilt: -tilt }} />
</>);
const S4a = ({ t, f }: Ctx) => {
  const cp = camPos(t, S4akeys), crank = springTo(t, 14.57, 0.32, 0, 1, 0.1), on = seg(t, 14.62, 14.9);
  const grab = ease(t, 13.45, 13.95), hold = t < 15.25, rel = ease(t, 15.25, 15.65);
  const knob = dialHand(crank), rest: V3 = [NB4[0] - 0.2, 2.2, NB4[2] + 0.3];
  const hand: V3 = hold ? [lerp(rest[0], knob[0], grab), lerp(rest[1], knob[1], grab), lerp(rest[2], knob[2], grab)] : [lerp(knob[0], rest[0], rel), lerp(knob[1], rest[1], rel), lerp(knob[2], rest[2], rel)];
  return (<>
    <Cam t={t} keys={S4akeys} />
    <MoodLights mood="officeWarm" key={0.8} />
    <LivingRoomSet t={t} k="nbroom" />
    <SpaceHeater p={HEAT} yaw={HYAW} on={on} dial={crank} s={HEAT_S} t={t} />
    {/* "MAX" flare on the crank */}
    <GlowS p={offH(dialW, 0.12, 0, 0)} r={0.5} color="rgba(255,90,60,1)" o={0.7 * pulse(t, 14.85, 0.5)} />
    <Couchers f={f} mood="smile" />
    <Person p={NB4} h={H} look={C.neighbor} f={f} action={hold || rel < 1 ? undefined : "talk"} pose={{ mood: t > 14.75 ? "grin" : "smirk", lightDir: -1, lookX: hold ? -0.5 : 0.15, hunch: hold ? 0.3 * grab : 0, armL: rel < 1 ? ikFromWorld(cp, NB4, H, hand, false) : undefined, talking: !hold && rel >= 1 }} />
  </>);
};

/* =================== S4b 16.67 – 20.27  blankets piled on, every door sealed =================== */
const DROPS = [16.67, 17.04, 17.21];
const QCOL: [string, string][] = [["#d8574a", "#f2c46a"], ["#3f63a8", "#9ec5f0"], ["#2f9a5a", "#f2ead8"]];
const S4bkeys: Key[] = [
  { t: 16.67, pos: [1.2, 2.9, 5.6], look: [0.6, 1.8, -3.0], fov: 46 },
  { t: 17.8, pos: [0.6, 2.9, 5.4], look: [-0.2, 1.8, -2.8], fov: 46 },
  { t: 18.6, pos: [-2.6, 2.8, 4.2], look: [-7.8, 2.2, -0.4], fov: 48 },
  { t: 20.4, pos: [-3.3, 2.6, 3.4], look: [-7.8, 2.0, -0.5], fov: 46 },
];
const Blankets: React.FC<{ t: number; drops?: number[] }> = ({ t, drops = DROPS }) => (<>
  {drops.map((t0, i) => { const k = clamp((t - t0) / 0.32), y0 = 1.55 + i * 0.12, y = k < 1 ? lerp(y0 + 3.4, y0, k * k) : y0, sq = k >= 1 ? 1 + 0.12 * springOver(t - t0 - 0.32, { decay: 9, freq: 26 }) : 1;
    if (t < t0) return null;
    return <group key={i} position={[0.65, y, -2.35 + i * 0.12]} scale={[1, 1 / sq, sq]}><Quilt p={[0, 0, 0]} s={[4.4, 1.25 + i * 0.12]} th={0.36} rot={[-0.32, 0, 0]} a={QCOL[i][0]} b={QCOL[i][1]} k={"blank" + i} /></group>; })}
</>);
const S4b = ({ t, f }: Ctx) => {
  const cp = camPos(t, S4bkeys);
  const walkK = ease(t, 17.95, 18.75), nx = lerp(2.6, -6.2, walkK), NB: V3 = [nx, 0, lerp(-1.2, 0.3, walkK)];
  const tape = [18.55, 18.95, 19.3].map((t0) => ease(t, t0, t0 + 0.3)), towel = ease(t, 18.25, 18.5);
  const throwT = DROPS.find((d0, i) => t >= d0 && (i === DROPS.length - 1 || t < DROPS[i + 1])) ?? 16.4;
  // door on the left wall (x = -8), centred at z = -0.5: tape strips along its edges
  const DZ = -0.5, DX = -7.86;
  return (<>
    <Cam t={t} keys={S4bkeys} />
    <MoodLights mood="officeWarm" key={0.8} />
    <LivingRoomSet t={t} k="nbroom" />
    <SpaceHeater p={HEAT} yaw={HYAW} on={1} dial={1} s={HEAT_S} t={t} />
    <Couchers f={f} mood={t < 17.3 ? "shock" : "smile"} kidMood={t < 17.3 ? "shock" : "grin"} />
    <Blankets t={t} />
    {/* sealing: rolled towel against the gap + grey duct-tape strips growing along the frame */}
    <Cyl p={[DX + 0.25, 0.18, DZ]} rt={0.18} h={2.0 * towel + 0.01} color="#7fb3e6" rot={[PI / 2, 0, 0]} line={1.5} />
    <Box p={[DX + 0.1, 4.2, DZ - 1.0 + tape[0] * 1.0]} s={[0.04, 0.24, 2.0 * tape[0] + 0.01]} color="#a8adb5" line={1} />
    <Box p={[DX + 0.1, 2.1 * tape[1] + 0.05, DZ + 1.08]} s={[0.04, 4.2 * tape[1] + 0.01, 0.24]} color="#a8adb5" line={1} />
    <Box p={[DX + 0.1, 2.1 * tape[2] + 0.05, DZ - 1.08]} s={[0.04, 4.2 * tape[2] + 0.01, 0.24]} color="#a8adb5" line={1} />
    <Person p={NB} h={H} look={C.neighbor} f={f} action={walkK > 0 && walkK < 1 ? "walk" : t < 17.6 ? "throw" : undefined} actT={t - throwT} actDur={0.45} pose={{ mood: t < 18.0 ? "grin" : "focus", lightDir: -1, flip: false, lookX: t > 18 ? -0.6 : -0.2, armR: t > 18.5 ? ikFromWorld(cp, NB, H, [DX + 0.12, 2.6 + Math.sin(t * 9) * 0.4, DZ + 1.0], false) : undefined }} />
  </>);
};

/* =================== S5a 20.27 – 24.95  the father refuses to let anyone back inside =================== */
// high yard camera: the dad blocks his own door on the porch (top of frame), the family begs below him in the snow (bottom of frame)
const DAD5: V3 = [DAD_DOOR[0], 0.92, DAD_DOOR[2] + 1.2], MOM5: V3 = [-8.2, 0, 12.4], GIRL5: V3 = [-7.0, 0, 13.6], BOY5: V3 = [-5.9, 0, 13.2];
const HAUL_D = -2.0; // where S1's haul stopped
const S5akeys: Key[] = [
  { t: 20.27, pos: [-7.0, 6.0, 20.5], look: [-7.0, 2.1, 8.6], fov: 46 },
  { t: 25.0, pos: [-7.05, 5.7, 19.7], look: [-7.05, 2.2, 8.4], fov: 46 },
];
const S5a = ({ t, f }: Ctx) => {
  const spread = springTo(t, 22.4, 0.3, 0, 1, 0.15), step = ease(t, 23.3, 24.1), shake = t > 22.5 && t < 23.4 ? Math.sin(t * 16) * 0.5 : 0;
  const mom: V3 = [lerp(MOM5[0], -7.95, step), 0, lerp(MOM5[2], 11.3, step)];
  const gust = 0.8 + 0.6 * pulse(t, 21.3, 1.0);
  return (<>
    <Cam t={t} keys={S5akeys} shakes={[[21.5, 0.025]]} />
    <Street t={t} dadDoor={0} alarm={0} dadWinAlarm={1} c={[-7, 0, 12]} area={[16, 16, 18]} wind={-4.2} gust={gust} />
    <Thermometer p={[-4.95, 3.0, 8.05]} s={0.9} temp={-18} />
    <Person p={DAD5} h={H} look={C.dad} f={f} pose={{ mood: "angry", lightDir: 1, coldBreath: 1, snow: 0.3, lookX: shake, armR: [lerp(0.1, 0.5, spread), lerp(0.25, 0.48, spread)], armL: [lerp(-0.1, -0.5, spread), lerp(0.25, 0.48, spread)], talking: t > 22.4 && t < 23.6 }} />
    <Person p={[mom[0], gy(mom[0], mom[2]), mom[2]]} h={H} look={C.mom} f={f} action={step > 0 && step < 1 ? "walk" : "shiver"} pose={{ mood: "worry", lightDir: 1, coldBreath: 1, snow: 0.35, flip: true, lookX: 0.3, armR: step > 0.3 ? [0.42, 0.52] : undefined }} />
    <Person p={[GIRL5[0], gy(GIRL5[0], GIRL5[2]), GIRL5[2]]} h={HG} look={C.girl} f={f + 7} action="shiver" pose={{ mood: "sad", lightDir: 1, coldBreath: 1, snow: 0.35, seed: 4 }} />
    <Person p={[BOY5[0], gy(BOY5[0], BOY5[2]), BOY5[2]]} h={HB} look={C.boy} f={f + 13} action="shiver" pose={{ mood: "sad", lightDir: 1, coldBreath: 1, snow: 0.35, seed: 7 }} />
  </>);
};

/* =================== S5b 24.95 – 27.31  the family shivers in the snow =================== */
const S5bkeys: Key[] = [
  { t: 24.95, pos: [-4.75, 2.85, 19.6], look: [-4.75, 1.75, 12.0], fov: 46 },
  { t: 27.4, pos: [-4.75, 2.65, 18.8], look: [-4.75, 1.7, 12.0], fov: 45 },
];
const S5b = ({ t, f }: Ctx) => {
  const cp = camPos(t, S5bkeys), sn = lerp(0.35, 1, ease(t, 25.0, 27.3));
  return (<>
    <Cam t={t} keys={S5bkeys} />
    <Street t={t} dadWinAlarm={1} c={[-5, 0, 15]} area={[12, 10, 10]} wind={-3.6} />
    <Haul t={t} f={f} d={HAUL_D} cp={cp} dad={false} sit={1} shiver={1} snowK={sn} famMood="sad" />
    <Person p={DAD5} h={H} look={C.dad} f={f} pose={{ mood: "worry", lightDir: 1, coldBreath: 1, snow: sn * 0.7, armR: [0.5, 0.48], armL: [-0.5, 0.48] }} />
  </>);
};

/* =================== S6a 27.31 – 28.85  hours later: the ambulance =================== */
// from behind the snowed-in family: the ambulance's lights sweep in along the street behind them
const S6akeys: Key[] = [
  { t: 27.31, pos: [-12.4, 4.8, 8.0], look: [10.5, 2.0, 21.5], fov: 48 },
  { t: 28.95, pos: [-12.2, 4.7, 8.3], look: [10.8, 2.0, 21.5], fov: 47 },
];
const S6a = ({ t, f }: Ctx) => {
  const cp = camPos(t, S6akeys), ax = lerp(26, 12.5, seg(t, 27.31, 28.5, Easing.out(Easing.quad)));
  return (<>
    <Cam t={t} keys={S6akeys} />
    <Street t={t} dadWinAlarm={1} c={[0, 0, 18]} area={[30, 18, 28]} wind={-2.0} snow={0.75} gust={0.6} amb={{ x: ax, lights: 1 }} />
    <Haul t={t} f={f} d={HAUL_D} cp={cp} dad={false} sit={1} shiver={1} snowK={1} famMood="sad" quilt={false} />
  </>);
};

/* =================== S6b 28.85 – 33.74  paramedics break in: the family collapsed (peak 1) =================== */
// door bursts in (snow blast + shake), two medics rush in; high floor shot: neighbour flat on the rug, medic crouched behind his head
// fits the oxygen mask on "unconscious", second medic checks the kid slumped on the couch next to his mother
const S6bkeys: Key[] = [
  { t: 28.85, pos: [-1.4, 2.5, -0.3], look: [-8, 2.3, -0.6], fov: 52 },
  { t: 30.6, pos: [-1.0, 2.6, 0.2], look: [-8, 2.2, -0.9], fov: 52 },
  { t: 31.5, pos: [1.6, 5.0, 7.8], look: [-0.3, -0.35, -0.9], fov: 48 },
  { t: 33.8, pos: [1.2, 4.6, 7.0], look: [-0.3, -0.3, -0.9], fov: 47 },
];
const NBF: V3 = [0.9, 0.02, 1.0], M1F: V3 = [-0.66, 0, 0.18], M2F: V3 = [2.45, 0, -1.85];
// head of a lying billboard (flip false = head on screen-left) for the current camera
const lieHead = (cp: V3, p: V3, h: number, flip: boolean): V3 => { const dx = cp[0] - p[0], dz = cp[2] - p[2], L = Math.hypot(dx, dz) || 1, s = (flip ? 1 : -1) * 1.35 * h / H; return [p[0] + (dz / L) * s, p[1] + 0.5 * h / H, p[2] - (dx / L) * s]; };
const path = (k: number, pts: V3[]): V3 => { const n = pts.length - 1, u = clamp(k) * n, i = Math.min(n - 1, Math.floor(u)), w = u - i; return [lerp(pts[i][0], pts[i + 1][0], w), lerp(pts[i][1], pts[i + 1][1], w), lerp(pts[i][2], pts[i + 1][2], w)]; };
const S6b = ({ t, f }: Ctx) => {
  const cp = camPos(t, S6bkeys), bang = 28.9, door = springTo(t, bang, 0.16, 0, 1, 0.18, { decay: 6, freq: 18 });
  const r1 = ease(t, 29.15, 30.3), r2 = ease(t, 29.5, 30.65), go1 = ease(t, 30.7, 31.45), go2 = ease(t, 30.8, 31.6);
  const m1: V3 = go1 > 0 ? path(go1, [[-5.2, 0, 0.3], M1F]) : path(r1, [[-9.6, 0, -0.5], [-5.2, 0, 0.3]]);
  const m2: V3 = go2 > 0 ? path(go2, [[-6.0, 0, -1.2], [-2.4, 0, 0.6], M2F]) : path(r2, [[-10.2, 0, -0.5], [-6.0, 0, -1.2]]);
  const crouch1 = go1 >= 1, crouch2 = go2 >= 1, mask = ease(t, 32.45, 32.8);
  const head = lieHead(cp, NBF, H, false), hx = cp[0] - head[0], hz = cp[2] - head[2], hl = Math.hypot(hx, hz) || 1;
  const face: V3 = [head[0] + (hx / hl) * 0.2, head[1] + 0.02, head[2] + (hz / hl) * 0.2];
  const maskAt: V3 = [lerp(M1F[0] + 0.35, face[0], mask), lerp(1.55, face[1], mask), lerp(M1F[2] + 0.45, face[2], mask)];
  const moving1 = (r1 > 0 && r1 < 1) || (go1 > 0 && go1 < 1), moving2 = (r2 > 0 && r2 < 1) || (go2 > 0 && go2 < 1);
  return (<>
    <Cam t={t} keys={S6bkeys} shakes={[[bang, 0.07]]} fovKick={[bang]} />
    <MoodLights mood="dramatic" key={0.7} />
    <LivingRoomSet t={t} k="nbroom" warm={0.25} doorOpen={door} siren={1} />
    <SpaceHeater p={HEAT} yaw={HYAW} on={1} dial={1} s={HEAT_S} t={t} />
    <COHaze t={t} c={[0, 0, -1]} area={[14, 3.6, 7]} n={36} fill={1} o={0.4} rgb="150,120,190" size={2.2} />
    <SnowBurst p={[-7.7, 1.9, -0.5]} t={t} t0={bang} dir={[1, 0, 0.08]} speed={7.5} spread={0.7} s={1.1} />
    <Shockwave p={[-7.6, 0.05, -0.5]} t={t} t0={bang} r={3.2} rgb="230,240,255" rings={1} dust="#eef4ff" streaks={8} />
    <Snowfall t={t} c={[-6.0, 0, -0.5]} area={[4.5, 5, 3]} n={200} size={0.1} wind={4} fall={1.0} o={seg(t, bang, bang + 0.1) * (1 - seg(t, 30.4, 31.2))} />
    {/* collapsed: wife + kid slumped on the couch, the neighbour flat on the rug */}
    <Person p={WIFE} h={H} look={C.neighborWife} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(0.9), mood: "sleep", lightDir: -1, tilt: 0.35, hunch: 0.5, blink: false }} />
    <Person p={KID} h={HK} look={C.neighborKid} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(0.9, HK), mood: "sleep", lightDir: -1, tilt: -0.4, hunch: 0.5, blink: false }} />
    <Blankets t={99} drops={[16.67]} />
    <Person p={NBF} h={H} look={C.neighbor} f={f} shadow={false} pose={{ stance: "lie", mood: "sleep", lightDir: -1, flip: false, blink: false }} />
    {t > 31.7 ? <OxygenMask p={maskAt} s={0.9} rot={[0, Math.atan2(cp[0] - face[0], cp[2] - face[2]), 0]} tank={[0.9, -maskAt[1] + 0.5, -0.4]} /> : null}
    <Person p={m1} h={H} look={C.medic} f={f} aspect={1.05} action={moving1 ? "run" : undefined} pose={{ mood: crouch1 ? "worry" : "shock", lightDir: -1, flip: go1 > 0, stance: crouch1 ? "sit" : undefined, seat: crouch1 ? seatFrac(0.62) : undefined, hunch: crouch1 ? 0.35 : 0, lookX: crouch1 ? -0.3 : 0, armR: crouch1 && t > 31.7 ? ikFromWorld(cp, m1, H, maskAt, go1 > 0) : undefined, armL: crouch1 && t > 31.7 ? ikFromWorld(cp, m1, H, [maskAt[0] - 0.25, maskAt[1] + 0.12, maskAt[2]], go1 > 0) : undefined }} />
    <Person p={m2} h={H} look={C.medic2} f={f + 5} aspect={1.05} action={moving2 ? "run" : undefined} pose={{ mood: crouch2 ? "worry" : "shock", lightDir: -1, flip: false, stance: crouch2 ? "sit" : undefined, seat: crouch2 ? seatFrac(0.62) : undefined, hunch: crouch2 ? 0.3 : 0, lookX: crouch2 ? -0.5 : 0, armL: crouch2 ? ikFromWorld(cp, m2, H, [KID[0] + 0.2, 1.45, KID[2] + 0.3], false) : undefined }} />
  </>);
};

/* =================== S7a 33.74 – 37.46  the alley: heavy snow buries both furnace vents =================== */
const S7akeys: Key[] = [
  { t: 33.74, pos: [1.9, 2.7, 4.6], look: [-4.4, 1.5, -1.9], fov: 46 },
  { t: 35.2, pos: [1.6, 2.6, 4.2], look: [-4.4, 1.35, -1.9], fov: 46 },
  { t: 36.25, pos: [-1.5, 2.7, 4.4], look: [4.4, 1.35, -1.9], fov: 46 },
  { t: 37.5, pos: [-1.3, 2.6, 3.8], look: [4.4, 1.35, -1.9], fov: 46 },
];
const S7a = ({ t }: Ctx) => {
  const k = ease(t, 34.1, 35.7), blocked = seg(t, 34.9, 35.6);
  return (<>
    <Cam t={t} keys={S7akeys} />
    <Street t={t} ventK={k} c={[0, 0, 2]} area={[12, 12, 12]} wind={-1.0} snow={1.3} gust={0.4} />
    <VentPuffs p={[VENT_D[0] + 1.0, VENT_D[1], VENT_D[2]]} t={t} dir={[1, 0, 0]} blocked={blocked} s={1.2} />
    <VentPuffs p={[VENT_N[0] - 1.0, VENT_N[1], VENT_N[2]]} t={t + 0.4} dir={[-1, 0, 0]} blocked={blocked} s={1.2} />
    <Callout to={[VENT_D[0] + 0.9, VENT_D[1] + 0.7, VENT_D[2]]} at={[-2.6, 3.7, -0.6]} text="FURNACE VENT" color="#ffc23a" k={seg(t, 34.3, 34.7)} s={1.1} />
    <Callout to={[VENT_N[0] - 0.9, VENT_N[1] + 0.7, VENT_N[2]]} at={[2.4, 3.7, -0.4]} text="FURNACE VENT" color="#ffc23a" k={seg(t, 36.4, 36.8)} s={1.1} />
  </>);
};

/* =================== S7b 37.46 – 40.41  cross-section: carbon monoxide backs up into both houses =================== */
const SecHouse: React.FC<{ x: number; side: 1 | -1; siding: string; wall: string; t: number; f: number; haze: number; alarm?: number; family?: boolean }> = ({ x, side, siding, wall, t, f, haze, alarm = 0, family }) => {
  const vx = x + side * 6.2; // vent wall (toward the alley at x = 0)
  const CUT = "#2b2230";
  return (<group>
    {/* back walls per floor, floors, side walls, roof; dark strips on the cut faces */}
    <Box p={[x, -1.6, -3]} s={[12, 3.2, 0.3]} color="#8a8a92" line={2} />
    <Box p={[x, 2.5, -3]} s={[12, 5, 0.3]} color={wall} line={2} />
    <Box p={[x, 7.3, -3]} s={[12, 4.6, 0.3]} color={wall} line={2} />
    {[[-3.35, 0.3], [0, 0.35], [5, 0.35], [9.6, 0.35]].map(([y, th], i) => <group key={i}><Box p={[x, y, 0]} s={[12.4, th, 6.2]} color={i === 0 ? "#6a6a72" : "#9a6a42"} line={2.5} /><Box p={[x, y, 3.12]} s={[12.45, th + 0.06, 0.06]} color={CUT} line={1} /></group>)}
    {[-1, 1].map((sd) => <group key={sd}><Box p={[x + sd * 6.1, 3.1, 0]} s={[0.4, 13, 6.2]} color={siding} line={2.5} /><Box p={[x + sd * 6.1, 3.1, 3.12]} s={[0.46, 13, 0.06]} color={CUT} line={1} /></group>)}
    <Extrude pts={[[-6.6, 0], [6.6, 0], [0, 3.8]]} depth={6.4} color={siding} p={[x, 9.8, 0]} line={3} />
    <Box p={[x, 9.8 + 3.85, 0]} s={[0.3, 0.3, 6.6]} color="#3e3448" line={2} />
    {/* basement furnace + flue out through the side wall to the vent hood */}
    <Furnace p={[x + side * 3.4, -3.2, -0.8]} s={0.72} t={t} flame={1} flueY={4.0} flueX={0.01} />
    <Cyl p={[x + side * 3.4, 0.9, -0.8]} rt={0.2} h={1.1} color="#eeeeea" line={2} />
    <Cyl p={[(x + side * 3.4 + vx) / 2, 1.4, -0.8]} rt={0.2} h={Math.abs(vx - x - side * 3.4)} color="#eeeeea" rot={[0, 0, PI / 2]} line={2} />
    <group position={[vx, 1.4, -0.8]} rotation={[0, side * PI / 2, 0]}><VentHood p={[0, 0, 0]} s={0.9} /></group>
    {/* rooms */}
    <Box p={[x - side * 2.6, 1.0, -2.2]} s={[3.6, 1.8, 1.2]} color="#5a7d9a" line={2} />
    <Frame3 p={[x + side * 1.2, 3.2, -2.83]} />
    <Box p={[x - side * 3.2, 5.9, -2.0]} s={[3.6, 0.9, 1.9]} color="#f2ead8" line={2} />
    {alarm > 0 ? <COAlarm p={[x, 4.75, -0.6]} rot={[PI / 2, 0, 0]} s={0.5} t={t} alarm={alarm} ppm={386} /> : null}
    {family ? <>
      <Person p={[x - side * 3.0, 0.2, -1.4]} h={H * 0.92} look={C.neighborWife} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(1.7, H * 0.92), mood: "sleep", lightDir: 0, tilt: 0.3 }} />
      <Person p={[x - side * 1.7, 0.2, -1.4]} h={HK * 0.92} look={C.neighborKid} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(1.7, HK * 0.92), mood: "sleep", lightDir: 0, tilt: -0.3 }} />
      <Box p={[x + side * 0.3, 0.95, -1.5]} s={[1.6, 1.5, 1.3]} color="#7a3f3a" line={2} />
      <Person p={[x + side * 0.3, 0.2, -0.95]} h={H * 0.92} look={C.neighbor} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(1.65, H * 0.92), mood: "drowsy", lightDir: 0 }} />
    </> : null}
    {/* gas: basement first, then into both floors */}
    <COHaze t={t} c={[x, -3.1, 0]} area={[11.2, 2.9, 5]} n={22} fill={clamp(haze * 3)} o={0.6} size={1.6} seed={x} />
    <COHaze t={t} c={[x, 0.25, 0]} area={[11.2, 4.4, 5]} n={30} fill={clamp(haze * 2 - 0.5)} o={0.55} size={1.8} seed={x + 3} />
    <COHaze t={t} c={[x, 5.25, 0]} area={[11.2, 4.0, 5]} n={26} fill={clamp(haze * 2 - 1)} o={0.5} size={1.8} seed={x + 7} />
  </group>);
};
const Frame3: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Box p={[0, 0, 0]} s={[1.6, 1.1, 0.08]} color="#8a5a2a" line={2} /><Box p={[0, 0, 0.05]} s={[1.36, 0.86, 0.02]} color="#7ab0e0" line={1} /></group>;
const S7bkeys: Key[] = [
  { t: 37.46, pos: [0, 2.4, 21.0], look: [0, 1.2, 0], fov: 50 },
  { t: 37.95, pos: [0.5, 2.6, 21.4], look: [0.5, 1.3, 0], fov: 50 },
  { t: 38.9, pos: [6.4, 4.2, 23.0], look: [6.5, 3.6, 0], fov: 50 },
  { t: 40.5, pos: [6.6, 3.9, 21.4], look: [6.7, 3.4, 0], fov: 50 },
];
const S7b = ({ t, f }: Ctx) => {
  const haze = ease(t, 37.5, 40.3), x = seg(t, 37.5, 37.75, Easing.out(Easing.back(2)));
  const mol: V3 = [8.2 + lerp(-3.0, 0.6, haze), lerp(-1.4, 6.6, haze), 2.7];
  return (<>
    <Cam t={t} keys={S7bkeys} />
    <fog attach="fog" args={["#141a46", 40, 120]} />
    <MoodLights mood="nightMoon" key={1.3} />
    <ambientLight intensity={0.5} color="#c8d0ff" />
    <MoodSky mood="nightMoon" p={[0, 20, -60]} s={[200, 120]} body={[0.75, 0.7]} />
    {/* bedrock under both sections (so the houses never float), earth + snow outside them, and the alley drift burying both vents */}
    <Box p={[0, -6.5, 0]} s={[52, 5.8, 6.4]} color="#4a3024" line={2} />
    <SPlane k="earthdeep" p={[0, -6.5, 3.21]} s={[52, 5.8]} px={[780, 88]} draw={(c, W, Hh) => { c.fillStyle = "#5a3a2a"; c.fillRect(0, 0, W, Hh); c.fillStyle = "rgba(25,12,8,.35)"; for (let j = 0; j < W / 5; j++) { c.beginPath(); c.arc((j * 137) % W, (j * 61) % Hh, 2 + (j % 3), 0, 7); c.fill(); } }} />
    {[[-22.2, 15.6], [0, 4.0], [22.2, 15.6]].map(([cx, w], i) => <group key={i}>
      <Box p={[cx, -1.8, 0]} s={[w, 3.6, 6.4]} color="#5a3a2a" line={2} />
      <SPlane k={"earth" + i} p={[cx, -1.8, 3.21]} s={[w, 3.6]} px={[Math.round(w * 15), 54]} draw={(c, W, Hh) => { c.fillStyle = "#6a4430"; c.fillRect(0, 0, W, Hh); c.fillStyle = "rgba(30,15,10,.35)"; for (let j = 0; j < W / 6; j++) { c.beginPath(); c.arc((j * 137) % W, (j * 61) % Hh, 2 + (j % 3), 0, 7); c.fill(); } }} />
      {i !== 1 ? <Box p={[cx, 0.3, 0]} s={[w, 0.6, 6.4]} color="#eef3ff" line={2} /> : null}
    </group>)}
    <mesh position={[0, 0, 0]} scale={[2.2, 2.7, 3.2]}><sphereGeometry args={[1, 32, 20, 0, PI * 2, 0, PI / 2]} /><meshToonMaterial color="#f2f6ff" /></mesh>
    <SecHouse x={-8.2} side={1} siding="#6f8fb5" wall="#c9d6e8" t={t} f={f} haze={haze} alarm={1} />
    <SecHouse x={8.2} side={-1} siding="#e6c58f" wall="#f1d3a2" t={t} f={f} haze={haze} family />
    {/* blocked vents: red X marks */}
    {[-1.9, 1.9].map((vx, i) => <SPlane key={i} k="xmark" p={[vx, 1.4, 3.3]} s={[1.3 * x, 1.3 * x]} px={[128, 128]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = "#1e1714"; c.lineWidth = 30; c.lineCap = "round"; c.beginPath(); c.moveTo(22, 22); c.lineTo(W - 22, Hh - 22); c.moveTo(W - 22, 22); c.lineTo(22, Hh - 22); c.stroke(); c.strokeStyle = "#e5233a"; c.lineWidth = 18; c.stroke(); }} />)}
    <COMolecule p={mol} s={0.75} rot={[0, 0, t * 0.6]} />
    <Callout to={[mol[0], mol[1] + 0.55, mol[2]]} at={[9.4, 8.6, 4.2]} text="CARBON MONOXIDE" color="#b48ad6" fg="#ffffff" k={seg(t, 38.3, 38.7)} s={1.5} />
    <Snowfall t={t} c={[0, -1, 6]} area={[40, 18, 14]} n={500} size={0.13} wind={-1} fall={2} />
  </>);
};

/* =================== S8a 40.41 – 42.17  "invisible, odorless" =================== */
const CHAIR_P: V3 = [5.0, 0, -0.9];
const S8akeys: Key[] = [
  { t: 40.41, pos: [2.6, 2.7, 3.0], look: [4.8, 2.25, -1.0], fov: 42 },
  { t: 42.3, pos: [3.1, 2.6, 2.3], look: [4.9, 2.3, -1.0], fov: 40 },
];
const S8a = ({ t, f }: Ctx) => {
  const ghost = seg(t, 40.5, 41.0), sniff = t > 41.3 && t < 41.9, shrug = seg(t, 41.6, 41.85);
  return (<>
    <Cam t={t} keys={S8akeys} />
    <MoodLights mood="officeWarm" key={0.6} />
    <LivingRoomSet t={t} k="nbroom" tvOn={1} />
    <SpaceHeater p={HEAT} yaw={HYAW} on={1} dial={1} s={HEAT_S} t={t} />
    <COHaze t={t} c={[3.6, 0, -1.4]} area={[6, 4.2, 4]} n={22} fill={1} o={0.5 * (1 - ghost)} size={1.8} />
    <COMolecule p={[4.0 + Math.sin(t) * 0.15, 3.1 + Math.sin(t * 1.3) * 0.1, 0.0]} s={0.42} rot={[0.3, t * 0.8, 0.2]} ghost={ghost} />
    <Person p={CHAIR_P} h={H} look={C.neighbor} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(0.9), mood: sniff ? "deadpan" : shrug > 0 ? "smirk" : "smile", lightDir: -1, tilt: sniff ? -0.12 + Math.sin(t * 22) * 0.03 : 0, arms: shrug > 0 ? "shrug" : undefined, armK: shrug, lookX: sniff ? -0.25 : -0.5 }} />
    <Mug p={[6.95, 1.55, -0.2]} s={0.5} color="#c8473a" />
  </>);
};

/* =================== S8b 42.17 – 44.78  first person: "puts you to sleep before you ever feel sick" =================== */
const lids = (t: number) => {
  const k1 = ease(t, 42.6, 43.0), o1 = ease(t, 43.05, 43.3), k2 = ease(t, 43.5, 44.25);
  return clamp(k1 * 0.85 - o1 * 0.55 + k2 * 0.75);
};
const S8bkeys: Key[] = [
  { t: 42.17, pos: [5.0, 2.65, -0.7], look: [-1.0, 1.7, -2.8], fov: 54, roll: 0 },
  { t: 43.3, pos: [4.95, 2.45, -0.72], look: [-1.0, 1.35, -2.6], fov: 54, roll: 0.05 },
  { t: 44.8, pos: [4.9, 2.15, -0.75], look: [-1.0, 0.95, -2.4], fov: 54, roll: 0.14 },
];
const S8b = ({ t, f }: Ctx) => (<>
  <Cam t={t} keys={S8bkeys} />
  <MoodLights mood="officeWarm" key={0.55} />
  <LivingRoomSet t={t} k="nbroom" tvOn={1} />
  <SpaceHeater p={HEAT} yaw={HYAW} on={1} dial={1} s={HEAT_S} t={t} />
  <COHaze t={t} c={[0, 0, -1.4]} area={[12, 4.6, 6]} n={30} fill={1} o={0.22} size={2.2} />
  <Couchers f={f} mood="drowsy" tilt={0.12 + 0.1 * ease(t, 43, 44.5)} lightDir={0} />
</>);
const EyeLids: React.FC<Ctx> = ({ t }) => {
  const k = lids(t), hgt = 640 * k + 4;
  return (<>
    <div style={{ position: "absolute", left: -40, right: -40, top: -20, height: hgt, background: "#0c0610", borderBottomLeftRadius: "50% 120px", borderBottomRightRadius: "50% 120px", boxShadow: "0 18px 40px 30px rgba(12,6,16,.75)" }} />
    <div style={{ position: "absolute", left: -40, right: -40, bottom: -20, height: hgt, background: "#0c0610", borderTopLeftRadius: "50% 120px", borderTopRightRadius: "50% 120px", boxShadow: "0 -18px 40px 30px rgba(12,6,16,.75)" }} />
  </>);
};

/* =================== S9a 44.78 – 47.94  CO alarm: opening a window isn't enough =================== */
const ALARM9: V3 = [0.4, 5.58, -1.6], DAD9: V3 = [2.6, 0, -3.3], SASH: V3 = [4, 1.6, -4.75];
const S9akeys: Key[] = [
  { t: 44.78, pos: [0.75, 3.9, -0.15], look: [0.42, 5.55, -1.58], fov: 46 },
  { t: 45.7, pos: [0.72, 4.0, 0.0], look: [0.42, 5.5, -1.58], fov: 46 },
  { t: 46.4, pos: [0.6, 2.8, 4.2], look: [3.4, 2.4, -4.2], fov: 50 },
  { t: 48.0, pos: [0.3, 2.8, 4.8], look: [3.2, 2.4, -4.2], fov: 50 },
];
const S9a = ({ t, f }: Ctx) => {
  const cp = camPos(t, S9akeys), open = springTo(t, 46.05, 0.35, 0, 1, 0.06), xk = seg(t, 46.85, 47.1, Easing.out(Easing.back(2.2)));
  return (<>
    <Cam t={t} keys={S9akeys} />
    <MoodLights mood="nightMoon" key={0.9} />
    <ambientLight intensity={0.25} color="#9aa8ff" />
    <LivingRoomSet t={t} k="dadroom" wall="#a9bcd4" wall2="#9bb0ca" floor="#7a5a42" warm={0} winOpen={open} couch="#6a5a8a" cushion="#7a6a9a" chair="#3f6a5a" />
    <COAlarm p={ALARM9} rot={[PI / 2, 0, 0]} s={0.55} t={t} alarm={seg(t, 44.95, 45.05)} ppm={Math.round(lerp(120, 386, seg(t, 44.8, 46)))} />
    <pointLight position={[ALARM9[0], 4.6, ALARM9[2]]} color="#ff2a3a" intensity={2.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 9), 2)} distance={14} decay={1.3} />
    <COHaze t={t} c={[1, 0, -1.6]} area={[13, 5, 6]} n={36} fill={1} o={0.48} size={2.0} />
    <Snowfall t={t} c={[4, 0.6, -3.4]} area={[2.6, 3, 3]} n={Math.round(140 * open) + 1} size={0.08} wind={0.6} fall={1.4} />
    <Person p={DAD9} h={H} look={C.dad} f={f} pose={{ mood: t < 46.9 ? "worry" : "shock", lightDir: 1, flip: true, lookX: 0.5, armR: ikFromWorld(cp, DAD9, H, [SASH[0], SASH[1] + open * 1.2, SASH[2]], true), armL: ikFromWorld(cp, DAD9, H, [SASH[0] - 0.7, SASH[1] + open * 1.2, SASH[2]], true) }} />
    <SPlane k="xbig" p={[2.6, 3.4, -2.6]} s={[2.4 * xk, 2.4 * xk]} px={[160, 160]} face draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = "#1e1714"; c.lineWidth = 34; c.lineCap = "round"; c.beginPath(); c.moveTo(26, 26); c.lineTo(W - 26, Hh - 26); c.moveTo(W - 26, 26); c.lineTo(26, Hh - 26); c.stroke(); c.strokeStyle = "#e5233a"; c.lineWidth = 20; c.stroke(); }} />
  </>);
};

/* =================== S9b 47.94 – 50.74  get outside immediately, call for help (reverse angle of frame 0) =================== */
// outgoing 911 call screen (Smartphone `draw` hook, 360x740 canvas)
const call911 = (c: CanvasRenderingContext2D, W: number, Hh: number) => {
  c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,.88)"; c.font = "700 32px Inter, Arial"; c.fillText("calling...", W / 2, 170);
  c.fillStyle = "#ffffff"; c.font = "900 150px Inter, Arial"; c.fillText("911", W / 2, 360);
  c.fillStyle = "rgba(255,255,255,.85)"; c.font = "700 28px Inter, Arial"; c.fillText("Emergency", W / 2, 420);
  c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 6; [60, 95].forEach((r) => { c.beginPath(); c.arc(W / 2, 545, r, 0, 7); c.stroke(); });
  c.fillStyle = "#e5233a"; c.beginPath(); c.arc(W / 2, Hh - 110, 54, 0, 7); c.fill();
  c.strokeStyle = "#ffffff"; c.lineWidth = 14; c.lineCap = "round"; c.beginPath(); c.arc(W / 2, Hh - 92, 28, PI * 1.18, PI * 1.82); c.stroke();
};
const dadZ9 = (t: number) => lerp(8.4, 12.8, ease(t, 47.94, 49.7));
const S9bkeys: Key[] = [
  { t: 47.94, pos: [1.4, 3.6, 9.2], look: [-7.1, 1.4, 9.6], fov: 50 },
  { t: 49.75, pos: [1.0, 3.4, 11.6], look: [-7.1, 1.6, 11.6], fov: 50 },
  { t: 50.35, pos: [-4.1, 3.2, 13.6], look: [-6.6, 3.0, 13.15], fov: 46 },
  { t: 50.9, pos: [-4.3, 3.2, 13.6], look: [-6.6, 3.0, 13.15], fov: 46 },
];
const S9b = ({ t, f }: Ctx) => {
  const cp = camPos(t, S9bkeys), z = dadZ9(t), call = seg(t, 49.75, 50.05), dad: V3 = [-7.1 + 0.15, gy(-7.0, z), z];
  // phone held out toward the camera at his screen-left, screen facing the lens so "911" reads
  const ddx = cp[0] - dad[0], ddz = cp[2] - dad[2], dl = Math.hypot(ddx, ddz) || 1, tx = ddx / dl, tz = ddz / dl;
  const phone: V3 = [dad[0] + tx * 0.85 - tz * 0.62, dad[1] + 2.95, dad[2] + tz * 0.85 + tx * 0.62];
  return (<>
    <Cam t={t} keys={S9bkeys} />
    <Street t={t} dadDoor={1} alarm={1} c={[-4, 0, 11]} area={[22, 16, 20]} wind={-3.0} />
    <Haul t={t} f={f} d={z} cp={cp} axis="z" lane={-7.1} famFlip={false} dad={call <= 0} dadFlip={false} wake={1} famMood="drowsy" />
    {call > 0 ? <>
      <Person p={dad} h={H} look={C.dad} f={f} pose={{ mood: "worry", lightDir: 1, coldBreath: 1, talking: t > 50.15, armL: ikFromWorld(cp, dad, H, [phone[0], phone[1] - 0.32, phone[2]], false), lookX: -0.35 }} />
      <Smartphone p={phone} rot={[-0.08, Math.atan2(tx, tz) + 0.12, 0.06]} s={2.3 * call} t={t} ui="call" caller="911out" draw={call911} glow={1} />
    </> : null}
  </>);
};

/* =================== S10a 50.74 – 54.28  dawn: the neighbour "kept his family warm and almost lost them" =================== */
// from the road looking back at his house: wife on a gurney with oxygen (medic at her head), the neighbour + kid huddled under a blanket
// on the kerb in front; ambulance strobes spill in from the right
const NB10: V3 = [11.3, 0.12, 24.0], KID10: V3 = [12.6, 0.12, 24.2], GUR10: V3 = [11.8, 0.12, 20.6], MED10: V3 = [13.9, 0.12, 19.6];
const S10akeys: Key[] = [
  { t: 50.74, pos: [12.2, 5.6, 31.8], look: [12.2, 1.0, 20.0], fov: 46 },
  { t: 54.4, pos: [12.2, 5.2, 30.4], look: [12.3, 1.1, 20.0], fov: 44 },
];
const S10a = ({ t, f }: Ctx) => {
  const cp = camPos(t, S10akeys), lost = t > 53.0, wifeHead = lieHead(cp, [GUR10[0], 1.85, GUR10[2]], H, true);
  const mk: V3 = [wifeHead[0], wifeHead[1] + 0.02, wifeHead[2] + 0.22];
  return (<>
    <Cam t={t} keys={S10akeys} />
    <Street t={t} mood="golden" snow={0.25} gust={0} wind={-0.8} nbLit={0} dawn={0.55} amb={{ x: 21.5, lights: 0.8 }} c={[12, 0, 24]} area={[16, 14, 16]} />
    <Gurney p={GUR10} yaw={0} />
    <Person p={[GUR10[0], 1.85, GUR10[2]]} h={H} look={C.neighborWife} f={f} shadow={false} pose={{ stance: "lie", mood: "drowsy", lightDir: -1, flip: true }} />
    <OxygenMask p={mk} s={0.85} rot={[0, Math.atan2(cp[0] - mk[0], cp[2] - mk[2]), 0]} tank={[0.7, -mk[1] + 0.62, -0.5]} />
    <Person p={MED10} h={H} look={C.medic} f={f} pose={{ mood: "worry", lightDir: -1, lookX: -0.4, hunch: 0.2, armL: ikFromWorld(cp, MED10, H, [mk[0] + 0.25, mk[1] + 0.25, mk[2]], false) }} />
    {/* kerb seat + shared blanket: the neighbour hugs his kid */}
    <Box p={[(NB10[0] + KID10[0]) / 2, 0.5, NB10[2] - 0.2]} s={[2.8, 0.76, 0.9]} color="#a9b1bf" line={2} />
    <Person p={NB10} h={H} look={C.neighbor} f={f} pose={{ stance: "sit", seat: seatFrac(0.88), mood: lost ? "sad" : "gulp", lightDir: -1, hunch: 0.35, lookX: lost ? 0.45 : -0.1, armR: [0.36, 0.42] }} />
    <Person p={KID10} h={HK} look={C.neighborKid} f={f + 9} pose={{ stance: "sit", seat: seatFrac(0.88, HK), mood: "drowsy", lightDir: -1, tilt: -0.22 }} />
    <Quilt p={[(NB10[0] + KID10[0]) / 2, 1.08, NB10[2] + 0.42]} s={[2.7, 0.62]} th={0.2} rot={[-0.5, 0, 0]} a="#d84a4a" b="#f2ead8" k="nbblanket" />
  </>);
};

/* =================== S10b 54.28 – 56.37  "He froze his... and saved them all" (peak 2) =================== */
const S10bkeys: Key[] = [
  { t: 54.28, pos: [-1.4, 3.3, 19.1], look: [-4.9, 1.7, MZ], fov: 46 },
  { t: 55.45, pos: [-1.9, 3.1, 18.0], look: [-4.9, 1.7, MZ], fov: 44 },
  { t: 56.5, pos: [-1.0, 7.0, 22.0], look: [-4.6, 2.3, 10.5], fov: 46 },
];
const S10b = ({ t, f }: Ctx) => {
  const cp = camPos(t, S10bkeys), sun = ease(t, 55.4, 56.2), thaw = clamp(1 - sun * 1.4);
  const blue = `rgba(110,170,255,${(0.95 * thaw).toFixed(2)})`;
  const happy = t > 55.5;
  return (<>
    <Cam t={t} keys={S10bkeys} />
    <Street t={t} mood="golden" snow={0.25} gust={0} wind={-0.8} nbLit={0} dawn={0.4 + 0.6 * sun} amb={{ x: 21.5, lights: 0.6 }} c={[-4, 0, 15]} area={[20, 14, 16]} />
    <Haul t={t} f={f} d={HAUL_D} cp={cp} dad={false} sit={1} shiver={happy ? 0 : 1} snowK={1} famMood={happy ? "beam" : "sad"} tint={blue} />
    <Person p={[-4.8, gy(-4.8, MZ - 1.6), MZ - 1.6]} h={H} look={C.dad} f={f} pose={{ mood: happy ? "beam" : "worry", lightDir: -1, coldBreath: 1, snow: 1, faceTint: blue, armR: happy ? [0.45, 0.42] : [0.2, 0.35], armL: happy ? [-0.45, 0.42] : [-0.2, 0.35] }} />
    {happy ? <Poof p={[-4.8, 2.6, MZ]} t={t} t0={55.5} s={1.4} color="#fff3c0" /> : null}
  </>);
};

/* =================== root =================== */
export const BlizzardCO: React.FC = () => {
  setStyleV10();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <BrandFonts>
        <Scene first start={0} end={6.43} bg="#2f4268" mood="blizzard">{(c) => <S1 {...c} />}</Scene>
        <Scene start={6.43} end={10.24} trans="whip" bg="#2f4268" mood="blizzard">{(c) => <S2 {...c} />}</Scene>
        <Scene start={10.24} end={13.34} trans="zoom" bg="#2f4268" mood="blizzard">{(c) => <S3 {...c} />}</Scene>
        <Scene start={13.34} end={16.67} trans="zoom" bg="#3a2418" mood="officeWarm">{(c) => <S4a {...c} />}</Scene>
        <Scene start={16.67} end={20.27} bg="#3a2418" mood="officeWarm">{(c) => <S4b {...c} />}</Scene>
        <Scene start={20.27} end={24.95} trans="whip" bg="#2f4268" mood="blizzard">{(c) => <S5a {...c} />}</Scene>
        <Scene start={24.95} end={27.31} bg="#2f4268" mood="blizzard">{(c) => <S5b {...c} />}</Scene>
        <Scene start={27.31} end={28.85} trans="iris" bg="#141a46" mood="nightMoon">{(c) => <S6a {...c} />}</Scene>
        <Scene start={28.85} end={33.74} trans="flash" bg="#1c1424" mood="dramatic">{(c) => <S6b {...c} />}</Scene>
        <Scene start={33.74} end={37.46} trans="whip" bg="#2f4268" mood="blizzard">{(c) => <S7a {...c} />}</Scene>
        <Scene start={37.46} end={40.41} trans="zoom" bg="#141a46" mood="nightMoon">{(c) => <S7b {...c} />}</Scene>
        <Scene start={40.41} end={42.17} trans="whip" bg="#3a2418" mood="officeWarm">{(c) => <S8a {...c} />}</Scene>
        <Scene start={42.17} end={44.78} bg="#3a2418" mood="officeWarm" over={(c) => <EyeLids {...c} />} css={(t) => `blur(${(ease(t, 42.5, 44.4) * 5).toFixed(1)}px)`}>{(c) => <S8b {...c} />}</Scene>
        <Scene start={44.78} end={47.94} trans="flash" bg="#141a46" mood="nightMoon">{(c) => <S9a {...c} />}</Scene>
        <Scene start={47.94} end={50.74} trans="whip" bg="#2f4268" mood="blizzard">{(c) => <S9b {...c} />}</Scene>
        <Scene start={50.74} end={54.28} trans="iris" bg="#ffb46a" mood="golden">{(c) => <S10a {...c} />}</Scene>
        <Scene start={54.28} end={56.37} trans="whip" bg="#ffb46a" mood="golden">{(c) => <S10b {...c} />}</Scene>
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
void Ball; void RBox; void Cyl; void SPlane; void pulse; void HB; void HG; void DAD_WIN;
