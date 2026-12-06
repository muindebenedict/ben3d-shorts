// "This man steered his boat straight into a massive tsunami" — 13 shots, 9:16 720x1280 30 fps, 64.8 s voiceover. v10 style.
// S1   0.00 hook: bow-on at water level, the skipper behind the windshield charging; the camera swings round to the dark wall on the horizon.
// S2   6.36 harbour: siren macro (sound arcs) -> crane down to the quay: two skippers race IN through the breakwater gap, BLUE HERON heads OUT.
// S3  12.72 pier end: the dock hand screams into his walkie, gulls burst off, BLUE HERON heads for the gap behind him.
// S4a 15.77 rage close-up: PEAK 1 faceTint + steam on "insane", points away on "turn around".
// S4b 17.94 first-person POV at the helm: the VHF radio blares, wall on the horizon, his mitt switches it off.
// S5a 20.55 through the rain-streaked starboard window: head shake "didn't turn back", throttle slammed to FULL (spring stop, RPM into the red).
// S5b 23.60 from the water outside the gap: the boat blasts through, passes the camera, whip-pan as it charges out to the open ocean.
// S6  26.73 one connected move: drawdown empties the harbour -> the wave rears over the shelf -> 50 FT wall dwarfs the lighthouse ->
//           PEAK 2 shockwave + flash + shake on "wiped" -> crane up over the flooded harbour.
// S7  35.29 deep water, golden calm: a long low hump lifts the boat gently -> push through the side window onto the level coffee.
// S8  41.60 ocean cut-away: the "giant wave" MYTH at the cut face collapses into a fast flat hump; the whole water column surges; 500 MPH / 3 FT.
// S9  48.68 the hump climbs the shelf: the floor drags the front (red arrows), the water behind piles up (blue arrows) into the monster by the town.
// S10a 58.87 wrecked harbour seen from the hill, the dock hand in shock.  S10b 61.24 sunset callback of frame 0: mug raised over the swell.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball, RBox } from "../style/toon";
import { Person, PERSON_H, seg, lerp, clamp, V3, MOODS, MoodName, MoodLights, MoodSky, MoodGrade, ikFromWorld, setStyleV10, ModelGLB, springOver, Rain } from "../style/kit";
import { Cam, Key, camAt, FaceGroup, hand, Callout, GlassPane, Shockwave, Arrow3D, StreetLamp } from "../style/extra";
import { GlowS, Cloud, GableHouse, Tree } from "../style/extra2";
import { OilDrum } from "../style/props";
import { Rod } from "../style/vehicles";
import { Sea, WaterCut, swell, bowWaves, Spray, LifeRing } from "../style/ships";
import { FishingBoat, BOAT, BOATP, BoatPose, boatToWorld, rideSea, Wake, BowSpray, TsunamiWall, SirenTower, SoundRings, TsunamiSign, Lighthouse, Quay, Pier, Breakwater, Bollard, FishCrate, NetPile, Buoy, Gull, HarborOffice, HandRadio, RopeCoil, Debris, LevelMug, SeabedSection } from "../style/harbor";
import { skipper, dockHand, captainOrange, captainCap } from "./HarborCheckV10";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";
type PMood = NonNullable<React.ComponentProps<typeof Person>["pose"]["mood"]>;
const PI = Math.PI, H = PERSON_H;
const ease = Easing.inOut(Easing.cubic);
const camPos = (t: number, keys: Key[]) => camAt(t, keys).pos as V3;
const smooth01 = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const mx3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// Catmull-Rom through keyed rows [t, v1, v2, ...]: column j at time t (clamped at the ends)
const cr = (t: number, ks: number[][], j: number) => {
  const n = ks.length; if (t <= ks[0][0]) return ks[0][j]; if (t >= ks[n - 1][0]) return ks[n - 1][j];
  let i = 0; while (i < n - 2 && t > ks[i + 1][0]) i++;
  const p0 = ks[Math.max(0, i - 1)][j], p1 = ks[i][j], p2 = ks[i + 1][j], p3 = ks[Math.min(n - 1, i + 2)][j], u = (t - ks[i][0]) / (ks[i + 1][0] - ks[i][0]);
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
};
// boat path through keyed [t, x, z]: smooth position + heading from the spline tangent (no heading pops at keys)
const pathAt = (t: number, pts: number[][]) => {
  const P = (tt: number) => [cr(tt, pts, 1), cr(tt, pts, 2)];
  const [x, z] = P(t), [x1, z1] = P(t + 0.08), [x0, z0] = P(t - 0.08);
  let dx = x1 - x0, dz = z1 - z0;
  if (Math.hypot(dx, dz) < 1e-3) { const a = t <= pts[0][0] ? pts[0] : pts[pts.length - 2], b = t <= pts[0][0] ? pts[1] : pts[pts.length - 1]; dx = b[1] - a[1]; dz = b[2] - a[2]; }
  return { x, z, yaw: Math.atan2(-dz, dx) };
};

/* ---------- scene wrapper: 5 transitions + mood grade ---------- */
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
      <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 4, 20], near: 0.1, far: 900 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f: f + from })}
      </ThreeCanvas>
      {mood ? <MoodGrade mood={mood} t={t} strength={0.8} /> : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};
// Cam pins far = 200 during render; exteriors here need the horizon + sky box (render this after <Cam>)
const FarClip: React.FC<{ far?: number }> = ({ far = 900 }) => { const { camera } = useThree(); const c = camera as THREE.PerspectiveCamera; if (c.far !== far) { c.far = far; c.updateProjectionMatrix(); } return null; };
// sky on all four sides (MoodSky is a single +z plane): each face turned to look at the centre
const SkyBox: React.FC<{ mood: MoodName; R?: number; y?: number; h?: number }> = ({ mood, R = 560, y = 250, h = 620 }) => (
  <group>{([[[0, 0, -R], 0], [[R, 0, 0], -PI / 2], [[0, 0, R], PI], [[-R, 0, 0], PI / 2]] as [V3, number][]).map(([p, ry], i) =>
    <group key={i} position={p} rotation={[0, ry, 0]}><MoodSky mood={mood} p={[0, y, 0]} s={[2 * R + 60, h]} body={[9, 9]} /></group>)}</group>
);
const SunDisc: React.FC<{ p: V3; r?: number; color?: string; glow?: string }> = ({ p, r = 15, color = "#ffe6a8", glow = "255,196,120" }) => (<group>
  <mesh position={p} userData={{ noInk: true }}><sphereGeometry args={[r, 28, 18]} /><meshBasicMaterial color={color} fog={false} /></mesh>
  <GlowS p={p} r={r * 5.5} color={`rgba(${glow},1)`} o={0.8} />
</group>);
// children in boat-local coordinates (same nesting as FishingBoat)
const OnBoat: React.FC<{ b: BoatPose; children: React.ReactNode }> = ({ b, children }) => (
  <group position={b.p} rotation={[0, b.yaw, 0]}><group rotation={[b.roll, 0, b.pitch]}>{children}</group></group>
);
const flat = (b: BoatPose): BoatPose => ({ ...b, pitch: 0, roll: 0 });

/* =================== shared: open sea around a boat at the origin heading +x =================== */
type SeaO = { a?: number; v?: number; kb?: number; hump?: (x: number, z: number) => number };
const seaFn = (t: number, o: SeaO = {}) => (x: number, z: number) => swell(x + (o.v ?? 0) * t, z, t, o.a ?? 0.2) + (o.kb ? bowWaves(x - 9.2, z, { s: 0.32, kb: o.kb, t }) : 0) + (o.hump ? o.hump(x, z) : 0);
const OpenSea: React.FC<{ t: number; mood: MoodName; sky?: MoodName; fn: (x: number, z: number) => number; flow?: number; color?: string; foamAt?: number; sun?: V3 }> = ({ t, mood, sky, fn, flow = -6, color = "#2b8fb5", foamAt = 0.9, sun }) => {
  const S = sky ?? mood, cl = S === "stormRain" ? "#7d899f" : S === "golden" ? "#ffd9b8" : "#ffffff";
  return (<>
    <FarClip />
    <fog attach="fog" args={[MOODS[S].sky[2], 120, 560]} />
    <MoodLights mood={mood} />
    <SkyBox mood={S} />
    {sun ? <SunDisc p={sun} /> : null}
    {([[-160, 70, -470, 9], [120, 84, -480, 11], [320, 62, -440, 8], [470, 70, -200, 9], [480, 80, 160, 10], [-470, 76, 120, 10], [-460, 66, -180, 9], [60, 72, 470, 10]] as number[][]).map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} color={cl} />)}
    <Sea x={[-80, 90]} z={[-80, 80]} nx={130} nz={110} fn={fn} t={t} flow={flow} color={color} floor={-16} foamAt={foamAt} />
  </>);
};
// the hero boat with its skipper at the wheel (hands on the 3D grips via ikFromWorld)
const HeroBoat: React.FC<{ t: number; f: number; b: BoatPose; cp: V3; look?: Partial<React.ComponentProps<typeof FishingBoat>>; mood?: PMood; armR?: V3 | null; armL?: V3 | null; pose?: Partial<React.ComponentProps<typeof Person>["pose"]>; action?: React.ComponentProps<typeof Person>["action"]; actStop?: number }> = ({ t, f, b, cp, look = {}, mood = "focus", armR, armL, pose = {}, action = "idle", actStop }) => {
  const P = boatToWorld(b, BOATP.helm), gR = armR === undefined ? BOATP.wheelGrip(1) : armR, gL = armL === undefined ? BOATP.wheelGrip(-1) : armL;
  return (<>
    <FishingBoat p={b.p} yaw={b.yaw} pitch={b.pitch} roll={b.roll} t={t} level={[b.pitch, b.roll]} {...look} />
    <Person p={P} h={H} look={skipper} f={f} action={action} actStop={actStop} actT={t} shadow={false}
      pose={{ mood, lightDir: -1, armR: gR ? ikFromWorld(cp, P, H, boatToWorld(b, gR)) : undefined, armL: gL ? ikFromWorld(cp, P, H, boatToWorld(b, gL)) : undefined, armRK: gR ? 1 : 0, armLK: gL ? 1 : 0, ...pose }} />
  </>);
};
// the dark tsunami line far out on the horizon (crest along z, front toward -x = toward the boat)
const HorizonWave: React.FC<{ t: number; x: number; H?: number; c?: number }> = ({ t, x, H: Hw = 15, c = 0.3 }) => (
  <group position={[x, 0, 0]} rotation={[0, -PI / 2, 0]}><TsunamiWall z={0} H={Hw} c={c} x={[-560, 560]} t={t} color="#1b5874" deep="#0a2a3e" foam={0.8} mist={0.5} wob={0.05} /></group>
);

/* =================== S1 0 – 6.36  hook: charging the wall =================== */
const S1keys: Key[] = [
  { t: 0, pos: [17.5, 4.5, 3.0], look: [4, 4.0, 0.6], fov: 38 },
  { t: 1.7, pos: [15.0, 4.2, 9.5], look: [3.5, 4.0, 0.3], fov: 46 },
  { t: 3.6, pos: [-3, 8.0, 15], look: [2, 3.5, 0], fov: 48 },
  { t: 5.2, pos: [-17, 9.8, 3], look: [30, -2, 0], fov: 44 },
  { t: 6.45, pos: [-21, 10.2, 0.8], look: [60, -5.4, 0], fov: 42 },
];
const S1 = ({ t, f }: Ctx) => {
  const fnB = seaFn(t, { a: 0.32, v: 9 }), fn = seaFn(t, { a: 0.32, v: 9, kb: 1 }), b = rideSea(fnB, 0, 0, 0), cp = camPos(t, S1keys);
  return (<>
    <Cam t={t} keys={S1keys} fovKick={[2.24]} />
    <OpenSea t={t} mood="stormRain" fn={fn} flow={-16} color="#2f6f8f" foamAt={0.42} />
    <HorizonWave t={t} x={lerp(250, 205, t / 6.4)} H={16} c={0.3} />
    <HeroBoat t={t} f={f} b={b} cp={cp} mood="focus" look={{ throttle: 1, rpm: 0.95, depth: 240, flag: "#2f6bff" }} />
    <Wake b={b} t={t} speed={14} fn={fn} k={1} />
    <BowSpray b={b} t={t} k={1} />
  </>);
};

/* =================== harbour set (S2, S3, S4a, S5b, S6, S10a) =================== */
// sea level 0, quay along x at z = 0 (top 2.4), land toward +z, basin z in [-46, 0], breakwater gap x in [-12, 12] at z = -46.
const QTOP = 2.4, PIER_X = 14, PIER_TOP = 2.3, LH: V3 = [15.5, 3.4, -46], SIREN: V3 = [-8, QTOP, 6];
const seabedHarbor = (z: number) => z > 0 ? -1 : z > -46 ? lerp(-1.0, -6, -z / 46) : lerp(-6, -14, clamp((-z - 46) / 60));
let _bedGeo: THREE.BufferGeometry | null = null;
const harborBedGeo = () => { if (_bedGeo) return _bedGeo; const g = new THREE.PlaneGeometry(260, 160, 26, 40); g.rotateX(-PI / 2); g.translate(0, 0, -78); const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, seabedHarbor(z) + Math.sin(x * 0.7 + z * 0.3) * 0.12); } g.computeVertexNormals(); return (_bedGeo = g); };
type HarborO = { t: number; mood: MoodName; fn: (x: number, z: number) => number; lvl?: number; wreck?: number; moored?: boolean; sirenOn?: number; sirenTilt?: number; clutter?: boolean };
const Harbor: React.FC<HarborO> = ({ t, mood, fn, lvl = 0, wreck = 0, moored = true, sirenOn = 0, sirenTilt = 0, clutter = true }) => {
  const water = (x: number, z: number) => fn(x, z) + lvl, cl = mood === "stormRain" ? "#7d899f" : mood === "golden" ? "#ffd9b8" : "#ffffff";
  return (<>
    <FarClip />
    <fog attach="fog" args={[MOODS[mood].sky[2], 150, 640]} />
    <MoodLights mood={mood} />
    <SkyBox mood={mood} />
    {([[-220, 90, -500, 12], [90, 110, -510, 14], [330, 86, -480, 10], [-480, 80, -120, 10], [480, 90, -160, 11]] as number[][]).map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} color={cl} />)}
    {/* sea + exposed bed (drawdown) */}
    <Sea x={[-130, 130]} z={[-260, 0]} nx={110} nz={90} fn={water} t={t} flow={1} color={mood === "stormRain" ? "#2f6f8f" : "#2b8fb5"} floor={false} />
    <mesh geometry={harborBedGeo()}><meshToonMaterial color="#7a6a52" /></mesh>
    {Array.from({ length: 22 }, (_, i) => <Ball key={i} p={[-40 + ((i * 37) % 80), seabedHarbor(-3 - (i % 7) * 2.6) + 0.15, -3 - (i % 7) * 2.6]} r={0.35 + (i % 3) * 0.2} s={[1.4, 0.6, 1]} color={i % 2 ? "#6e6a62" : "#857d70"} ink={0.03} />)}
    {/* land: quay, road, hills, houses, trees */}
    <Quay p={[0, 0, 0]} w={260} d={46} top={QTOP} base={-9} />
    <Box p={[0, QTOP + 3, 62]} s={[260, 6, 30]} color="#8fb56a" line={2} />
    <Box p={[0, QTOP + 8, 86]} s={[260, 16, 24]} color="#7aa35a" line={2} />
    <Box p={[0, QTOP + 0.02, 24]} s={[260, 0.04, 7]} color="#4a4d56" line={0} />
    {Array.from({ length: 26 }, (_, i) => <Box key={i} p={[-125 + i * 10, QTOP + 0.05, 24]} s={[4, 0.02, 0.3]} color="#f4f3ee" line={0} />)}
    {([[-60, 60, 7, 6, "#e9c46a"], [-46, 62, 6, 7, "#f4a261"], [-32, 59, 8, 5, "#e5e0d5"], [26, 60, 7, 6, "#8ecae6"], [42, 62, 6, 7, "#e76f51"], [58, 60, 8, 5, "#f4f1de"], [-20, 82, 7, 8, "#e9c46a"], [8, 84, 8, 7, "#d4a5a5"], [36, 82, 6, 9, "#a8dadc"]] as [number, number, number, number, string][]).map(([x, z, w, h, c], i) =>
      <group key={i} position={[x, QTOP + (z > 70 ? 16 : 6), z]} rotation={[0, PI, 0]}><GableHouse p={[0, 0, 0]} w={w} h={h} color={c} seed={i + 1} lit={0.3} /></group>)}
    {[-70, -38, -8, 18, 50, 74].map((x, i) => <Tree key={i} p={[x, QTOP + 6, 70 + (i % 2) * 3]} s={1.6} leaf={i % 2 ? "#3f8a4a" : "#4fa65a"} />)}
    <HarborOffice p={[-26, QTOP, 14]} yaw={0} />
    {/* breakwaters + lighthouse + channel buoys */}
    <Breakwater a={[-130, -46]} b={[-12, -46]} top={3.4} w={8} />
    <Breakwater a={[12, -46]} b={[130, -46]} top={3.4} w={8} seed={3} />
    <Lighthouse p={LH} h={24} t={t} beam={mood === "stormRain" ? 1 : 0.3} />
    <Buoy p={[-9, lvl - 0.4, -58]} t={t} color="#2fae5a" light /><Buoy p={[9, lvl - 0.4, -60]} t={t} color="#e5233a" light />
    {/* pier + moored boats (GLB, CC-BY trivial.cat) */}
    {wreck < 0.5 ? <Pier p={[PIER_X, 0, 0]} len={26} w={4.2} top={PIER_TOP} /> : <group><Pier p={[PIER_X, 0, 0]} len={9} w={4.2} top={PIER_TOP} />{Array.from({ length: 7 }, (_, i) => <Cyl key={i} p={[PIER_X + (i % 2 ? 1.9 : -1.9), -1.5, -12 - i * 2.2]} rt={0.24} h={3 + (i % 3)} color="#6a4a2a" line={1.8} />)}</group>}
    {moored ? <>
      <ModelGLB src="models/stylized-fishing-boat.glb" p={[PIER_X - 4.8, Math.max(water(PIER_X - 4.8, -6) - 0.5, -1.8), -6]} yaw={PI / 2} fit={{ length: 15 }} hide={/^Water$/} opaque toon />
      <ModelGLB src="models/stylized-fishing-boat.glb" p={[PIER_X + 4.8, Math.max(water(PIER_X + 4.8, -17) - 0.5, -3.4), -17]} yaw={-PI / 2} fit={{ length: 17 }} hide={/^Water$/} opaque toon />
      <ModelGLB src="models/stylized-fishing-boat.glb" p={[-38, Math.max(water(-38, -5) - 0.5, -1.7), -5]} yaw={0} fit={{ length: 16 }} hide={/^Water$/} opaque toon />
    </> : null}
    {/* quay clutter */}
    {Array.from({ length: 12 }, (_, i) => <Bollard key={i} p={[-56 + i * 9.5, QTOP, 0.9]} />)}
    <SirenTower p={SIREN} t={t} on={sirenOn} h={12} tilt={sirenTilt} />
    <TsunamiSign p={[1.5, QTOP, 2.6]} rot={[0, -0.15, 0]} />
    {([[-40, 7], [-4, 9], [30, 7]] as number[][]).map(([x, z], i) => <StreetLamp key={i} p={[x, QTOP, z]} h={6} on={0} />)}
    {wreck < 0.5 && clutter ? <>
      <FishCrate p={[-18, QTOP, 4]} color="#2f6bff" /><FishCrate p={[-18.2, QTOP + 0.62, 4.1]} color="#e5483f" rotY={0.2} /><FishCrate p={[-16.4, QTOP, 4.3]} color="#ffc23a" rotY={-0.3} />
      <NetPile p={[-4, QTOP, 4]} /><RopeCoil p={[6, QTOP + 0.02, 3]} /><OilDrum p={[22, QTOP, 6]} color="#e5483f" /><OilDrum p={[23.3, QTOP, 6.6]} color="#2f6bff" />
      <LifeRing p={[9, QTOP + 1.4, 1.2]} rot={[0, 0, 0]} />
    </> : null}
  </>);
};
const harborSea = (t: number, a = 0.1) => (x: number, z: number) => swell(x, z, t, a);
const MovingBoat: React.FC<{ t: number; f: number; path: number[][]; fn: (x: number, z: number) => number; cp: V3; look: Partial<React.ComponentProps<typeof FishingBoat>>; who?: typeof skipper; mood?: PMood; speed?: number; spray?: number }> = ({ t, f, path, fn, cp, look, who, mood = "worry", speed = 10, spray = 1 }) => {
  const q = pathAt(t, path), b = rideSea(fn, q.x, q.z, q.yaw), P = boatToWorld(b, BOATP.helm);
  return (<>
    <FishingBoat p={b.p} yaw={b.yaw} pitch={b.pitch + 0.03 * spray} roll={b.roll} t={t} throttle={1} rpm={0.9} {...look} />
    {who ? <Person p={P} h={H} look={who} f={f} action="idle" shadow={false} pose={{ mood, lightDir: -1, armR: ikFromWorld(cp, P, H, boatToWorld(b, BOATP.wheelGrip(1))), armL: ikFromWorld(cp, P, H, boatToWorld(b, BOATP.wheelGrip(-1))), armRK: 1, armLK: 1, sweat: mood === "worry" ? 0.5 : 0 }} /> : null}
    {spray > 0.02 ? <><Wake b={b} t={t} speed={speed} fn={fn} k={spray} /><BowSpray b={b} t={t} k={spray * 0.8} /></> : null}
  </>);
};

/* =================== S2 6.36 – 12.72  alarms; everyone races in, he heads out =================== */
const PA = [[6.36, -6, -100], [9.8, -6, -50], [12.72, -16, -14]];
const PB = [[6.36, 8, -112], [10.0, 8, -52], [12.72, 26, -36]];
const PC = [[6.36, PIER_X - 5.6, -20], [9.0, PIER_X - 5.6, -23], [10.8, 6, -29], [12.72, 2, -40]];
const S2keys: Key[] = [
  { t: 6.36, pos: [SIREN[0] + 4.2, SIREN[1] + 13.0, SIREN[2] + 7.6], look: [SIREN[0], SIREN[1] + 13.2, SIREN[2]], fov: 42 },
  { t: 8.0, pos: [2, 15, 22], look: [-2, 4, -30], fov: 48 },
  { t: 10.6, pos: [-6, 6.5, 8], look: [-2, 3, -44], fov: 50 },
  { t: 12.8, pos: [-3.5, 5.2, 4], look: [1.5, 3.2, -70], fov: 42 },
];
const S2 = ({ t, f }: Ctx) => {
  const fn = harborSea(t), cp = camPos(t, S2keys), siren = seg(t, 6.42, 6.6);
  return (<>
    <Cam t={t} keys={S2keys} fovKick={[6.5]} />
    <Harbor t={t} mood="golden" fn={fn} sirenOn={siren} />
    <SoundRings p={[SIREN[0] + 0.6, SIREN[1] + 13.2, SIREN[2] + 1.2]} t={t} t0={6.48} period={0.45} n={4} r={7} rot={[0, 0.5, 0]} color="#fff4d6" o={0.85} />
    <SoundRings p={[SIREN[0] - 0.8, SIREN[1] + 13.2, SIREN[2] + 0.4]} t={t + 0.2} t0={6.48} period={0.45} n={4} r={7} rot={[0, -0.9, 0]} color="#fff4d6" o={0.6} />
    <MovingBoat t={t} f={f} path={PA} fn={fn} cp={cp} look={{ name: "SEA LARK", band: "#2f8a4a", trim: "#2f8a4a", house: "#f4f1e8", roof: "#d8e8dc", hull: "#f4f1e8", interior: false }} who={captainCap} mood="shock" speed={12} />
    <MovingBoat t={t} f={f} path={PB} fn={fn} cp={cp} look={{ name: "NORTH STAR", band: "#c4392e", trim: "#c4392e", hull: "#2b3a5a", bottom: "#8a2a22", house: "#f6f3ea", interior: false }} who={captainOrange} mood="worry" speed={13} />
    <MovingBoat t={t} f={f} path={PC} fn={fn} cp={cp} look={{ flag: "#2f6bff" }} who={skipper} mood="focus" speed={8} spray={seg(t, 9.2, 10.6)} />
    {[0, 1, 2, 3].map((i) => { const k = clamp((t - 6.5 - i * 0.2) / 3); return <Gull key={i} p={[SIREN[0] - 14 + i * 4 + k * 10, SIREN[1] + 21 + i * 1.1 + k * 8, SIREN[2] - 24 - k * 18]} flap={t * 11 + i} yaw={0.3 + i * 0.1} s={1.5} />; })}
  </>);
};

/* =================== S3 12.72 – 15.77  the dock hand screams into his walkie =================== */
const DOCK: V3 = [PIER_X - 1.4, PIER_TOP, -22.5];
const PC3 = [[12.72, 2, -40], [15.8, 1, -46]];
const S3keys: Key[] = [{ t: 12.72, pos: [14.8, 5.0, -13], look: [8.8, 4.2, -31], fov: 46 }, { t: 15.8, pos: [14.4, 4.9, -14.2], look: [8.2, 4.3, -31], fov: 44 }];
const radioArm: [number, number] = [0.12, 0.74];
const S3 = ({ t, f }: Ctx) => {
  const fn = harborSea(t), cp = camPos(t, S3keys), scream = t > 13.85 && t < 15.1;
  return (<>
    <Cam t={t} keys={S3keys} fovKick={[13.89]} />
    <Harbor t={t} mood="officeWarm" fn={fn} sirenOn={1} />
    <MovingBoat t={t} f={f} path={PC3} fn={fn} cp={cp} look={{ flag: "#2f6bff" }} speed={4} spray={0.4} />
    {/* pier-end clutter */}
    <FishCrate p={[12.3, PIER_TOP, -18.2]} color="#2f6bff" /><FishCrate p={[12.35, PIER_TOP + 0.62, -18.1]} color="#ffc23a" rotY={0.25} /><FishCrate p={[13.2, PIER_TOP, -17.4]} color="#e5483f" rotY={-0.2} />
    <NetPile p={[15.2, PIER_TOP, -18.5]} s={0.8} /><RopeCoil p={[13.6, PIER_TOP + 0.02, -24.8]} r={0.45} />
    <Bollard p={[PIER_X + 1.7, PIER_TOP, -25.4]} s={0.8} /><Bollard p={[PIER_X - 1.7, PIER_TOP, -25.4]} s={0.8} />
    <group position={[PIER_X - 1.95, PIER_TOP, -20.5]}><Cyl p={[0, 1.0, 0]} rt={0.08} h={2.0} color="#c9ced8" line={1.5} /><LifeRing p={[0, 1.4, 0.12]} rot={[0, 0, 0]} r={0.5} /></group>
    <group position={[PIER_X + 1.2, PIER_TOP, -15]}><RBox p={[0, 0.4, 0]} s={[1.2, 0.8, 0.8]} r={0.12} color="#f4f3ee" /><Box p={[0, 0.82, 0]} s={[1.24, 0.08, 0.84]} color="#2f6bff" line={1.5} /></group>
    <Rod a={[PIER_X + 1.8, PIER_TOP, -16.5]} b={[PIER_X + 1.2, PIER_TOP + 3.6, -17.2]} r={0.03} color="#2b2d36" line={1} />
    {[0, 1, 2].map((i) => { const k = clamp((t - 12.9 - i * 0.15) / 1.6); return <Gull key={i} p={[DOCK[0] - 1 + i * 1.6 - k * 6, PIER_TOP + 1.2 + k * 7 + i * 0.4, DOCK[2] - 3 + i * 0.6 - k * 4]} flap={t * 13 + i * 2} yaw={PI + 0.4} s={1.2} glide={k <= 0} />; })}
    <Person p={DOCK} h={H} look={dockHand} f={f} action="talk" pose={{ mood: scream ? "angry" : "worry", talking: true, lightDir: -1, flip: true, lookX: -0.6, armR: radioArm, armRK: 1, gesture: 0.9, squash: scream ? 0.03 * Math.sin(t * 30) : 0 }} />
    <FaceGroup p={DOCK}><group position={hand(H, radioArm, 0, true)}><HandRadio p={[0, 0.2, 0.08]} rot={[0, 0, 0.25]} /></group></FaceGroup>
    {scream ? <SoundRings p={[DOCK[0] - 0.9, DOCK[1] + 3.0, DOCK[2] + 0.2]} t={t} t0={13.89} period={0.35} n={3} r={2.4} rot={[0, 0.6, PI]} color="#ffffff" o={0.7} /> : null}
  </>);
};

/* =================== S4a 15.77 – 17.94  "Are you insane?!" PEAK 1 =================== */
const S4akeys: Key[] = [{ t: 15.77, pos: [DOCK[0] - 1.6, 4.1, DOCK[2] + 6.4], look: [DOCK[0] - 0.4, 4.6, DOCK[2]], fov: 40 }, { t: 17.95, pos: [DOCK[0] - 1.9, 3.9, DOCK[2] + 5.4], look: [DOCK[0] - 0.6, 4.6, DOCK[2]], fov: 38 }];
const S4a = ({ t, f }: Ctx) => {
  const fn = harborSea(t, 0.14), tint = seg(t, 15.98, 16.22) * (1 - seg(t, 17.5, 17.95)), steam = t > 16.08 && t < 17.6 ? 1 : 0;
  const point = seg(t, 16.95, 17.15, Easing.out(Easing.back(1.8))), shake = t > 16.05 && t < 16.6 ? Math.sin(t * 60) * 0.02 : 0;
  return (<>
    <Cam t={t} keys={S4akeys} fovKick={[16.07]} shakes={[[16.07, 0.05]]} />
    <Harbor t={t} mood="dramatic" fn={fn} sirenOn={1} />
    <Person p={DOCK} h={H} look={dockHand} f={f} action="talk" pose={{ mood: "angry", talking: true, lightDir: -1, flip: true, armR: radioArm, armRK: 1, faceTint: tint > 0.02 ? "#c8102e" : undefined, steam: steam * 0.95,
      armL: point > 0 ? [-0.3, 0.7] : undefined, armLK: point, squash: shake, tilt: -0.04 * point, gesture: 0.6 }} />
    <FaceGroup p={DOCK}><group position={hand(H, radioArm, 0, true)}><HandRadio p={[0, 0.2, 0.08]} rot={[0, 0, 0.25]} /></group></FaceGroup>
  </>);
};

/* =================== S4b 17.94 – 20.55  first-person POV: the radio blares =================== */
const Mitt: React.FC<{ hp: V3; sh: V3 }> = ({ hp, sh }) => (<><Rod a={sh} b={hp} r={0.16} color="#24345e" line={2} /><Ball p={hp} r={0.16} color="#ffffff" ink={0.03} /></>);
const S4b = ({ t }: Ctx) => {
  const fnB = seaFn(t, { a: 0.24, v: 5 }), fn = seaFn(t, { a: 0.24, v: 5, kb: 0.6 }), b = rideSea(fnB, 0, 0, 0);
  const eye = boatToWorld(flat(b), [1.6, 4.55, 0.7]), tgt = boatToWorld(flat(b), [6.2, 3.14, -0.09]);
  const off = seg(t, 20.05, 20.3), reach = seg(t, 19.72, 20.05, ease) * (1 - seg(t, 20.32, 20.55, ease));
  const knob: V3 = [BOATP.radio[0] - 0.29, BOATP.radio[1] - 0.07, BOATP.radio[2] - 0.08];
  const gL0 = BOATP.wheelGrip(-1), hL = mx3(gL0, [knob[0] - 0.12, knob[1], knob[2]], reach), hR = BOATP.wheelGrip(1);
  const radioOn = off > 0.5 ? 0 : 1, keys: Key[] = [{ t, pos: eye, look: tgt, fov: 66 }];
  return (<>
    <Cam t={t} keys={keys} />
    <OpenSea t={t} mood="officeWarm" sky="stormRain" fn={fn} flow={-9} color="#2f6f8f" foamAt={0.5} />
    <HorizonWave t={t} x={lerp(200, 186, (t - 17.94) / 2.6)} H={15} c={0.3} />
    <FishingBoat p={b.p} yaw={b.yaw} pitch={b.pitch} roll={b.roll} t={t} throttle={0.45} rpm={0.45} depth={48} radioOn={radioOn} level={[b.pitch, b.roll]} />
    <BowSpray b={b} t={t} k={0.5} />
    <OnBoat b={b}>
      <Mitt hp={hR} sh={[1.5, 3.3, 1.35]} />
      <Mitt hp={hL} sh={[1.5, 3.3, 0.05]} />
      {radioOn ? <SoundRings p={[BOATP.radio[0] - 0.3, BOATP.radio[1] - 0.02, BOATP.radio[2] - 0.24]} t={t} t0={17.94} period={0.28} n={3} r={1.1} rot={[0, -PI / 2, 0]} color="#e8ffe0" o={0.85} arc={2.2} /> : null}
      <pointLight position={[3.4, 5.4, 0.2]} color="#ffe2b0" intensity={1.2} distance={8} />
    </OnBoat>
  </>);
};

/* =================== S5a 20.55 – 23.60  "didn't turn back" + throttle to the limit =================== */
const S5a = ({ t, f }: Ctx) => {
  const kick = seg(t, 22.5, 23.4), fnB = seaFn(t, { a: 0.22, v: lerp(4, 10, kick) }), b0 = rideSea(fnB, 0, 0, 0);
  const b: BoatPose = { ...b0, pitch: b0.pitch + 0.05 * seg(t, 22.7, 23.3) * (1 + 0.15 * springOver(t - 23.0, { amp: 1, decay: 4, freq: 9 })) };
  const fn = seaFn(t, { a: 0.22, v: lerp(4, 10, kick), kb: lerp(0.4, 1, kick) });
  const cp = boatToWorld(flat(b), [4.0, 4.3, 8.6]), keys: Key[] = [{ t, pos: cp, look: boatToWorld(flat(b), [3.95, 3.85, 0.9]), fov: lerp(42, 38, seg(t, 20.55, 23.6, ease)) }];
  // throttle: reach 21.95-22.35, wind-back, slam 22.5-22.95, spring at the stop
  const STOP = 22.95, reach = seg(t, 21.95, 22.35, ease);
  const thr = t < 22.35 ? 0.15 : t < 22.5 ? lerp(0.15, 0.06, seg(t, 22.35, 22.5)) : t < STOP ? lerp(0.06, 1, Math.pow(clamp((t - 22.5) / (STOP - 22.5)), 2.2)) : 1 - 0.05 * Math.abs(springOver(t - STOP, { amp: 1, decay: 7, freq: 26 }));
  const knob = BOATP.throttleKnob(thr), hR = mx3(BOATP.wheelGrip(1), knob, reach);
  const shake = t > 20.7 && t < 21.45 ? 0.07 * Math.sin((t - 20.7) * 22) * Math.sin(PI * (t - 20.7) / 0.75) : 0;
  return (<>
    <Cam t={t} keys={keys} shakes={[[STOP, 0.05]]} fovKick={[STOP]} />
    <OpenSea t={t} mood="dramatic" sky="stormRain" fn={fn} flow={lerp(-5, -14, kick)} color="#2f6f8f" />
    <HeroBoat t={t} f={f} b={b} cp={cp} mood={t < 21.9 ? "deadpan" : t < 23.0 ? "angry" : "grin"} armR={hR} action={t > 22.3 ? "push" : "idle"} actStop={STOP}
      look={{ throttle: thr, rpm: lerp(0.18, 0.98, seg(t, 22.6, 23.25)), depth: 22, flag: "#2f6bff" }} pose={{ tilt: shake, squash: t > STOP && t < STOP + 0.2 ? -0.04 : 0 }} />
    <OnBoat b={b}>
      <GlassPane p={[3.85, 4.1, BOAT.wh.hw + 0.1]} s={[3.1, 1.55]} t={t} drops={36} streaks />
      <GlowS p={[BOATP.throttlePivot[0], BOATP.throttlePivot[1] + 0.6, BOATP.throttlePivot[2]]} r={0.9} color="rgba(255,120,80,1)" o={0.5 * seg(t, STOP - 0.05, STOP + 0.1) * (1 - seg(t, STOP + 0.3, STOP + 0.8))} />
    </OnBoat>
    <BowSpray b={b} t={t} k={lerp(0.3, 1, kick)} />
    <Wake b={b} t={t} speed={lerp(5, 14, kick)} fn={fn} k={0.8} />
  </>);
};

/* =================== S5b 23.60 – 26.73  out through the gap, past the camera =================== */
const PC5 = [[23.6, 1, -46], [24.4, 0.6, -56], [25.3, 0, -76], [26.73, -1.5, -112]];
const S5b = ({ t, f }: Ctx) => {
  const fn = harborSea(t, 0.16), q = pathAt(t, PC5), k = seg(t, 23.6, 26.73, ease);
  const pos: V3 = [15 - 2 * k, 3.6 + 2.6 * k, -70 + 2 * k], look: V3 = [q.x, 3.8 + 0.6 * k, q.z], keys: Key[] = [{ t, pos, look, fov: lerp(46, 40, k) }];
  return (<>
    <Cam t={t} keys={keys} />
    <Harbor t={t} mood="golden" fn={fn} sirenOn={1} />
    <group position={[0, 0, -290]}><TsunamiWall z={0} H={17} c={0.25} x={[-600, 600]} t={t} color="#174d66" deep="#082436" foam={0.85} mist={0.5} wob={0.05} /></group>
    <MovingBoat t={t} f={f} path={PC5} fn={fn} cp={pos} look={{ flag: "#2f6bff", throttle: 1, rpm: 0.97 }} who={skipper} mood="grin" speed={16} spray={1.2} />
    {[0, 1].map((i) => <Gull key={i} p={[LH[0] - 6 - i * 3 - (t - 23.6) * 4, 9 + i, LH[2] - 8 - (t - 23.6) * 3]} flap={t * 10 + i} yaw={PI * 0.8} s={1.3} />)}
  </>);
};

/* =================== S6 26.73 – 35.29  the wave hits the shallow coast =================== */
const WAVE = [ // t, front z, height, curl
  [26.73, -330, 5, 0], [28.2, -190, 8, 0.04], [29.5, -112, 15, 0.22], [30.3, -84, 21, 0.42], [31.85, -56, 29, 0.74], [32.9, -30, 29.5, 0.92], [33.28, -16, 29, 1.0], [33.6, -8, 28, 1.0],
];
const HIT = 33.28;
const S6keys: Key[] = [
  { t: 26.73, pos: [-14, 26, 40], look: [0, 0, -70], fov: 52 },
  { t: 28.6, pos: [-6, 14, 24], look: [2, 6, -90], fov: 52 },
  { t: 30.3, pos: [3, 6.2, 14], look: [-1, 14, -60], fov: 58 },
  { t: 31.85, pos: [4, 5.0, 10], look: [-2, 20, -45], fov: 62 },
  { t: 33.3, pos: [4, 5.2, 11], look: [0, 22, -20], fov: 66 },
  { t: 35.35, pos: [-4, 30, 48], look: [0, 0, -20], fov: 54 },
];
const S6 = ({ t }: Ctx) => {
  const Wz = cr(t, WAVE, 1), WH = cr(t, WAVE, 2), Wc = clamp(cr(t, WAVE, 3)), after = t - HIT, cp = camPos(t, S6keys);
  const lvl = t < 30.6 ? -3.0 * seg(t, 26.8, 28.9, ease) : -3.0 + 3.0 * seg(t, 30.6, 33.0, ease);          // drawdown, then the surge arrives
  const base = (x: number, z: number) => swell(x, z, t, 0.06);
  const flood = seg(t, HIT - 0.1, HIT + 0.9, Easing.out(Easing.cubic)), fl = (x: number, z: number) => QTOP + 3.4 * flood + 0.9 * Math.sin(x * 0.3 + t * 5) * Math.sin(z * 0.25 - t * 4) + 0.5 * Math.sin((x + z) * 0.5 + t * 7);
  const tilt = 1.25 * seg(t, HIT + 0.25, HIT + 1.3, Easing.in(Easing.quad));
  const bwk = seg(t, 31.9, 32.3) * (1 - seg(t, 33.0, 33.5));                                                  // breakwater impact spray
  const moorY = (x: number, z: number, bed: number) => Math.max(base(x, z) + lvl, bed + 1.1);
  return (<>
    <Cam t={t} keys={S6keys} shakes={[[HIT, 0.18], [HIT + 0.35, 0.08], [29.6, 0.03]]} fovKick={[HIT]} />
    <Harbor t={t} mood="stormRain" fn={base} lvl={lvl} sirenOn={1} sirenTilt={tilt} />
    <Rain t={t} c={[cp[0], lvl, cp[2] - 16]} area={[46, 44, 24]} sheets={4} o={0.55} />
    {t < HIT + 0.5 ? <TsunamiWall z={Wz} H={WH} c={Wc} t={t} y={lvl} x={[-260, 260]} foam={1} mist={1} /> : null}
    {/* the two boats that ran to shore, moored along the quay (settle in the mud during the drawdown) */}
    {flood < 0.01 ? <>
      <FishingBoat p={[-22, moorY(-22, -4.3, -1.4), -4.3]} yaw={0} roll={lvl < -1.5 ? 0.1 : 0} t={t} name="SEA LARK" band="#2f8a4a" trim="#2f8a4a" roof="#d8e8dc" interior={false} />
      <FishingBoat p={[-1, moorY(-1, -4.3, -1.4), -4.3]} yaw={PI} roll={lvl < -1.5 ? -0.08 : 0} t={t} name="NORTH STAR" band="#c4392e" trim="#c4392e" hull="#2b3a5a" bottom="#8a2a22" interior={false} />
    </> : null}
    <Spray p={[LH[0] - 4, 6, -46]} t={t} k={bwk} n={26} spread={[8, 6]} up={16} seed={4} s={2.2} />
    <Spray p={[-26, 5, -46]} t={t + 0.4} k={bwk} n={22} spread={[10, 6]} up={14} seed={7} s={2.2} />
    <Callout to={[LH[0] - 3, WH * 0.98 + lvl, Wz + 1]} at={[LH[0] - 7, WH - 4 + lvl, Wz + 22]} text="50 FT" color="#ffc23a" s={8} k={seg(t, 31.1, 31.45) * (1 - seg(t, 32.8, 33.1))} />
    {/* PEAK 2: flash (root overlay) + shockwave + shake, then the flood */}
    <Shockwave p={[0, QTOP + 1.5, 0]} t={t} t0={HIT} r={22} rgb="235,250,255" rings={3} dust="#e8f4ff" streaks={16} />
    {flood > 0.01 ? <>
      <Sea x={[-130, 130]} z={[-60, 70]} nx={90} nz={60} fn={fl} t={t} flow={-12} color="#4a7f8c" foamAt={QTOP + 3.6} o={0.95} floor={false} far={false} />
      {Array.from({ length: 16 }, (_, i) => { const x = -40 + ((i * 53) % 90), z = -8 + ((i * 29) % 34) + after * 9 * (0.6 + (i % 3) * 0.2); return <Debris key={i} p={[x, fl(x, z) + 0.4 + Math.sin(t * 3 + i) * 0.4, z]} t={t} seed={i + 2} s={1 + (i % 3) * 0.4} />; })}
      <group position={[-22 + after * 4, fl(-22, -4 + after * 7) + 0.5, -4.3 + after * 7]} rotation={[after * 0.9, 0.6 + after * 0.5, 1.2 * clamp(after * 2) + after * 0.4]}><FishingBoat t={t} name="SEA LARK" band="#2f8a4a" trim="#2f8a4a" simple interior={false} /></group>
      <group position={[-1 + after * 3, fl(-1, -4 + after * 8) + 0.4, -4.3 + after * 8]} rotation={[-0.8 * clamp(after * 2) - after * 0.4, PI - 0.4, -0.5 - after * 0.7]}><FishingBoat t={t} name="NORTH STAR" band="#c4392e" trim="#c4392e" hull="#2b3a5a" bottom="#8a2a22" simple interior={false} /></group>
      {Array.from({ length: 10 }, (_, i) => <Spray key={i} p={[-50 + i * 11, fl(-50 + i * 11, 4) - 0.3, 4 + (i % 3) * 6]} t={t + i * 0.37} k={flood} n={10} spread={[4, 4]} up={7} seed={i + 9} s={1.6} />)}
    </> : null}
  </>);
};
// full-frame white flash on the impact (DOM overlay at the root)
const ImpactFlash: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => { const d = t - t0; if (d < -0.02 || d > 0.6) return null; const o = d < 0.05 ? 1 : Math.exp(-(d - 0.05) * 7); return <AbsoluteFill style={{ background: "#f4fbff", opacity: 0.85 * o }} />; };

/* =================== S7 35.29 – 41.60  deep water: the gentle hump =================== */
const humpX = (t: number) => lerp(90, -80, clamp((t - 35.29) / 6.3));
const S7 = ({ t, f }: Ctx) => {
  const hx = humpX(t), hump = (x: number) => 2.2 * Math.exp(-Math.pow((x - hx) / 26, 2));
  const fnB = seaFn(t, { a: 0.1, v: 2, hump }), fn = seaFn(t, { a: 0.1, v: 2, kb: 0.15, hump }), b = rideSea(fnB, 0, 0, 0, { damp: 1 });
  // world side camera (sees the boat rise) -> blends into a boat-attached push through the starboard window onto the mug
  const k = seg(t, 38.9, 41.3, ease), wPos: V3 = [3.5, 5.6, 34], wLook: V3 = [1, 3.4, 0];
  const lp: V3 = k < 0.5 ? mx3([4.0, 5.4, 16], [4.75, 4.85, 6.5], k * 2) : mx3([4.75, 4.85, 6.5], [5.0, 4.55, 2.6], (k - 0.5) * 2);
  const bPos = boatToWorld(flat(b), lp), bLook = boatToWorld(flat(b), [BOATP.mug[0], BOATP.mug[1] + 0.2, BOATP.mug[2]]);
  const m = smooth01((t - 38.7) / 0.9), pos = mx3(wPos, bPos, m), look = mx3(wLook, bLook, m);
  const keys: Key[] = [{ t, pos, look, fov: lerp(42, 40, m) }];
  return (<>
    <Cam t={t} keys={keys} />
    <OpenSea t={t} mood="golden" fn={fn} flow={-2} color="#2b8fb5" foamAt={9} sun={[-70, 46, -470]} />
    <HeroBoat t={t} f={f} b={b} cp={pos} mood={t > 39.6 ? "smile" : "smirk"} look={{ throttle: 0.35, rpm: 0.3, depth: 3900, flag: "#2f6bff" }} armR={t > 39 ? null : undefined} pose={{ hipHand: t > 39 ? "R" : undefined }} />
    <Wake b={b} t={t} speed={3} fn={fn} k={0.35} />
    <OnBoat b={b}><GlowS p={[BOATP.mug[0] - 0.05, BOATP.mug[1] + 0.48, BOATP.mug[2] + 0.06]} r={0.18} color="rgba(255,240,200,1)" o={0.6 * seg(t, 40.2, 40.6)} /></OnBoat>
  </>);
};

/* =================== cut-away diagram set (S8, S9): vertical scale exaggerated =================== */
const SZ = 6, DEEP = -22;
const bedD = (x: number) => x < -40 ? DEEP + Math.sin(x * 0.11) * 0.5 : x < 22 ? lerp(DEEP, -1.4, smooth01((x + 40) / 62)) + Math.sin(x * 0.25) * 0.15 : x < 27 ? lerp(-1.4, 2.4, (x - 22) / 5) : 2.4 + Math.sin(x * 0.4) * 0.12;
const DiagramTown: React.FC = () => (<group>
  {([[30, 3.4, 3.6, "#e9c46a"], [34.6, 3.0, 4.2, "#f4a261"], [39.2, 3.6, 3.4, "#8ecae6"], [43.8, 3.2, 4.0, "#e76f51"]] as [number, number, number, string][]).map(([x, w, h, c], i) => <GableHouse key={i} p={[x, 2.4, -2 - (i % 2) * 3]} w={w} h={h} color={c} d={3} seed={i + 3} lit={0.2} />)}
  {[32.3, 37, 41.5].map((x, i) => <Tree key={i} p={[x, 2.4, -7]} s={0.9} />)}
  <StreetLamp p={[28.2, 2.4, 2]} h={3.2} on={0} />
</group>);
const CutSet: React.FC<{ t: number; fn: (x: number, z: number) => number }> = ({ t, fn }) => (<>
  <FarClip />
  <MoodLights mood="officeWarm" />
  <SkyBox mood="officeWarm" />
  <fog attach="fog" args={[MOODS.officeWarm.sky[2], 240, 780]} />
  {([[-300, 60, -480, 10], [-60, 80, -500, 12], [200, 66, -470, 9]] as number[][]).map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} />)}
  <Sea x={[-170, 27]} z={[-90, SZ]} nx={250} nz={24} fn={fn} t={t} flow={-1} color="#2b8fb5" floor={false} cut o={0.92} />
  <WaterCut z={SZ} x={[-170, 27]} yb={-40} fn={fn} n={320} top="#46b4d6" deep="#0b2f55" o={0.8} line={3.6} />
  <SeabedSection x={[-170, 70]} yb={-40} bed={bedD} depthZ={130} />
  <DiagramTown />
</>);
// water-column tracers on the cut face: under the hump every dot (top to bottom) streaks forward = the whole depth surges
const Tracers: React.FC<{ eta: (x: number) => number; x: [number, number]; sp?: number; drag?: (x: number, y: number) => number }> = ({ eta, x, sp = 4, drag }) => {
  const out: React.ReactNode[] = [];
  for (let xx = Math.ceil(x[0] / sp) * sp; xx <= x[1]; xx += sp) { const bd = bedD(xx); if (bd > -2.2) continue;
    for (let y = -1.8; y > bd + 0.9; y -= 3.6) { const e = clamp(eta(xx)), dr = drag ? drag(xx, y) : 1, L = 2.4 * e * dr, cx = xx + 0.8 * e * dr, hot = dr < 0.7;
      out.push(<group key={xx + "_" + y.toFixed(1)}>
        {L > 0.25 ? <Box p={[cx - L / 2, y, SZ + 0.3]} s={[L, 0.13, 0.04]} color={hot ? "#ffb39a" : "#e8f8ff"} line={0} /> : null}
        <Ball p={[cx, y, SZ + 0.32]} r={0.2} color={hot ? "#ff8a6a" : "#ffffff"} ink={0.03} />
      </group>); } }
  return <group>{out}</group>;
};
// fact tags read at diagram scale (board just in front of the cut face)
const Tag: React.FC<{ to: V3; at: V3; text: string; k: number; color?: string; fg?: string; s?: number }> = ({ to, at, text, k, color = "#ffc23a", fg, s = 4.6 }) => <Callout to={[to[0], to[1], SZ + 0.2]} at={[at[0], at[1], SZ + 2.5]} text={text} color={color} fg={fg} s={s} k={k} />;

/* =================== S8 41.60 – 48.68  "isn't a giant wave in the deep ocean ... fast, flat, a few feet" =================== */
const BX8 = -92;
const X8k = [[41.6, -92], [44.1, -92], [45.0, -85], [46.0, -75], [47.0, -64.5], [48.68, -47]];
const S8 = ({ t }: Ctx) => {
  const X = cr(t, X8k, 1), A = 1.4 * seg(t, 43.75, 44.2), w = 7, eta = (x: number) => A * Math.exp(-Math.pow((x - X) / w, 2));
  const fn = (x: number, z: number) => eta(x) + swell(x, z, t, 0.04);
  const myth = seg(t, 42.0, 42.6, Easing.out(Easing.back(1.3))) * (1 - seg(t, 43.62, 44.08, Easing.in(Easing.cubic)));
  const bb = rideSea(fn, BX8, 2, 0, { L: 7.7, B: 2.6 });
  const push = seg(t, 41.6, 43.6, ease), mythPos: V3 = [BX8 + 4.5, 7.3, SZ + lerp(46, 43, push)], mythLook: V3 = [BX8 - 1, 7, SZ], deepPos: V3 = [X + 6, -8.5, SZ + 42], deepLook: V3 = [X + 3, -9, SZ];
  const m = smooth01((t - 43.9) / 1.1), keys: Key[] = [{ t, pos: mx3(mythPos, deepPos, m), look: mx3(mythLook, deepLook, m), fov: 44 }];
  const tagFast = seg(t, 45.3, 45.6) * (1 - seg(t, 46.6, 46.9)), tagFeet = seg(t, 47.55, 47.9), tagDeep = seg(t, 44.55, 44.85) * (1 - seg(t, 45.2, 45.45));
  return (<>
    <Cam t={t} keys={keys} fovKick={[43.67]} />
    <CutSet t={t} fn={fn} />
    {myth > 0.02 ? <group position={[BX8 - 2, 0, 0]} rotation={[0, PI / 2, 0]}><TsunamiWall z={0} H={20 * myth + 0.6} c={0.85} x={[-6, 70]} t={t} foam={1} mist={0} cap={{ at: 0, top: "#a6e6f6", deep: "#46b4d6", o: 0.82 }} /></group> : null}
    <FishingBoat p={bb.p} yaw={0} pitch={bb.pitch} roll={bb.roll} t={t} s={0.4} simple />
    <Tracers eta={(x) => (A > 0.01 ? eta(x) / A : 0)} x={[X - 26, X + 24]} />
    {tagFast > 0.01 ? Array.from({ length: 5 }, (_, i) => <Box key={i} p={[X - 9 - i * 3.2 - ((t * 30) % 3.2), 1.6 + i * 0.55, SZ + 0.3]} s={[4.2 - i * 0.5, 0.12, 0.05]} color="#ffffff" line={0} />) : null}
    <Tag to={[BX8 - 1, 19.5, 0]} at={[BX8 - 5.5, 20.5, 0]} text="MYTH" color="#e5483f" fg="#ffffff" k={seg(t, 43.15, 43.4) * myth} />
    <Tag to={[X + 2, A * 0.9, 0]} at={[X + 6, 4.6, 0]} text="500 MPH" k={tagFast} />
    <Tag to={[X, A + 0.05, 0]} at={[X + 1.5, 4.6, 0]} text="3 FT HIGH" k={tagFeet} />
    <Tag to={[X + 2, DEEP + 0.6, 0]} at={[X + 1, -7, 0]} text="2.5 MILES DEEP" color="#6fd2ff" k={tagDeep} />
  </>);
};

/* =================== S9 48.68 – 58.87  the floor slows the front, water piles up =================== */
const HK = [ // t, X, A, width, steep
  [48.68, -47, 1.4, 7, 0], [50.3, -31, 1.5, 6.8, 0.05], [51.8, -19, 1.9, 6.2, 0.15], [53.5, -7, 2.8, 5.3, 0.3], [55.1, 2, 4.4, 4.4, 0.5], [56.8, 9, 6.8, 3.6, 0.7], [58.45, 13.5, 10, 3.0, 0.85], [58.87, 14.5, 11, 2.8, 0.9],
];
const CAM9 = [[48.68, -44, -9, 42], [51.8, -16, -7.5, 40], [55.1, 6, -3.5, 36], [58.87, 13.5, 4.5, 48]];
const S9 = ({ t }: Ctx) => {
  const X = cr(t, HK, 1), A = cr(t, HK, 2), w = cr(t, HK, 3), st = clamp(cr(t, HK, 4));
  const wallK = seg(t, 56.9, 58.4, ease), eta0 = (x: number) => { const d = x - X, ww = d > 0 ? w * (1 - 0.55 * st) : w * (1 + 0.6 * st); return A * Math.exp(-Math.pow(d / ww, 2)); };
  const fn = (x: number, z: number) => eta0(x) * (1 - 0.9 * wallK) + swell(x, z, t, 0.04);
  const cx = cr(t, CAM9, 1), cy = cr(t, CAM9, 2), cd = cr(t, CAM9, 3), keys: Key[] = [{ t, pos: [cx + 3, cy + 0.5, SZ + cd], look: [cx, cy, SZ], fov: 44 }];
  const slowA = seg(t, 53.6, 54.1) * (1 - seg(t, 58.3, 58.8)), pileA = seg(t, 55.85, 56.3), upA = seg(t, 57.4, 57.8, Easing.out(Easing.back(1.6)));
  const slope = (x: number) => Math.atan2(bedD(x + 0.5) - bedD(x - 0.5), 1);
  const WH = A * (0.95 + 0.3 * wallK);
  return (<>
    <Cam t={t} keys={keys} fovKick={[50.31, 57.49]} />
    <CutSet t={t} fn={fn} />
    {wallK > 0.01 ? <group position={[X + 0.1 * WH, 0, 0]} rotation={[0, PI / 2, 0]}><TsunamiWall z={0} H={WH * wallK + 0.3} c={lerp(0.15, 1, wallK)} x={[-6, 70]} t={t} foam={1} mist={0} cap={{ at: 0, top: "#a6e6f6", deep: "#46b4d6", o: 0.82 }} /></group> : null}
    <Tracers eta={(x) => eta0(x) / Math.max(1.4, A)} x={[X - 22, Math.min(X + 16, 22)]} sp={4} drag={(x, y) => (t > 53.5 && x > X - 2 && x < X + 7 && y < bedD(x) + 4.5 ? 0.35 : 1)} />
    {/* the floor drags the front: red arrows along the seabed, pointing back */}
    {slowA > 0.01 ? [1, 3.6, 6.2].map((dx, i) => { const ax = X + dx; return <group key={i} position={[ax, bedD(ax) + 1.0, SZ + 0.6]} rotation={[0, 0, PI / 2 + slope(ax)]} scale={slowA * 0.62}><Arrow3D p={[0, 0, 0]} L={3.4} color="#e5233a" depth={0.4} /></group>; }) : null}
    {/* the water behind keeps coming: blue arrows push forward, then up */}
    {pileA > 0.01 ? [4.6, 9.4].map((dx, i) => <group key={i} position={[X - dx, Math.max(-2.2, eta0(X - dx) * 0.35 - 1.6), SZ + 0.6]} rotation={[0, 0, -PI / 2]} scale={pileA * 0.7}><Arrow3D p={[0, 0, 0]} L={3.4} color="#2f6bff" depth={0.4} /></group>) : null}
    {upA > 0.01 ? <group position={[X - 1.2, WH * 0.45, SZ + 0.7]} scale={upA * 0.8}><Arrow3D p={[0, 0, 0]} L={3.6} color="#2f6bff" depth={0.4} /></group> : null}
    <Tag to={[X + 3, bedD(X + 3) + 0.2, 0]} at={[X + 6.2, bedD(X + 3) + 9, 0]} text="FLOOR SLOWS THE FRONT" color="#ff8a6a" k={seg(t, 53.55, 53.9) * (1 - seg(t, 56.3, 56.6))} />
    <Tag to={[X - 3, WH * 0.6, 0]} at={[X - 3.5, WH + 3.2, 0]} text="WATER PILES UP" color="#6fb4ff" k={seg(t, 56.8, 57.15)} />
  </>);
};

/* =================== S10a 58.87 – 61.24  the boats that ran to shore =================== */
const WATCH: V3 = [-14.6, QTOP + 6, 51];
const S10a = ({ t, f }: Ctx) => {
  const fn = harborSea(t, 0.05);
  const keys: Key[] = [{ t: 58.87, pos: [-18, 11.4, 61], look: [-8, 4, 8], fov: 46 }, { t: 61.3, pos: [-17.6, 11.1, 59.4], look: [-6.8, 4.2, 7], fov: 43 }];
  return (<>
    <Cam t={t} keys={keys} />
    <Harbor t={t} mood="stormRain" fn={fn} wreck={1} moored={false} sirenTilt={1.25} />
    {/* crushed boats piled on the quay */}
    <group position={[-12, QTOP + 1.2, 6]} rotation={[0.25, 0.7, 0.35]} scale={[1, 0.72, 1]}><FishingBoat t={t} name="SEA LARK" band="#2f8a4a" trim="#2f8a4a" simple interior={false} /></group>
    <group position={[-4, QTOP + 4.6, 9]} rotation={[-0.9, -0.5, -0.3]}><FishingBoat t={t} name="NORTH STAR" band="#c4392e" trim="#c4392e" hull="#2b3a5a" bottom="#8a2a22" simple interior={false} /></group>
    <group position={[-26, QTOP + 2.2, 13]} rotation={[0, 0.3, 1.45]}><ModelGLB src="models/stylized-fishing-boat.glb" fit={{ length: 15 }} hide={/^Water$/} opaque toon /></group>
    {Array.from({ length: 14 }, (_, i) => <Debris key={i} p={[-32 + ((i * 41) % 40), QTOP + 0.3, 2 + ((i * 17) % 16)]} t={0.5 * i} seed={i + 5} s={1 + (i % 2) * 0.3} />)}
    {Array.from({ length: 6 }, (_, i) => <Ball key={i} p={[-30 + i * 6, QTOP + 0.02, 4 + (i % 3) * 3]} r={1.6} s={[1.6, 0.06, 1]} color="#3f7a96" ink={0} />)}
    <Rain t={t} c={[-12, 0, 30]} area={[60, 40, 30]} sheets={3} o={0.35} />
    <Person p={WATCH} h={H} look={dockHand} f={f} action="idle" pose={{ mood: "shock", lightDir: -1, arms: "head", armK: seg(t, 59.3, 59.7), sweat: 0.6, tilt: 0.04 * Math.sin(t * 2.2) }} />
  </>);
};

/* =================== S10b 61.24 – end  sunset callback of frame 0 =================== */
const S10b = ({ t, f }: Ctx) => {
  const hx = lerp(70, -60, clamp((t - 61.24) / 3.6)), hump = (x: number) => 2.0 * Math.exp(-Math.pow((x - hx) / 24, 2));
  const fnB = seaFn(t, { a: 0.12, v: 4, hump }), fn = seaFn(t, { a: 0.12, v: 4, kb: 0.5, hump }), b = rideSea(fnB, 0, 0, 0, { damp: 1 });
  const keys: Key[] = [{ t: 61.24, pos: [17.5, 4.7, 3.2], look: [4, 4.1, 0.6], fov: 38 }, { t: 64.9, pos: [19.5, 5.4, 4.2], look: [3.4, 4.5, 0.5], fov: 36 }];
  const cp = camPos(t, keys), raise = seg(t, 62.3, 62.8, Easing.out(Easing.back(1.6)));
  const mugL: V3 = [lerp(4.0, 4.1, raise), lerp(3.4, 4.55, raise), lerp(0.1, 0.25, raise)];
  return (<>
    <Cam t={t} keys={keys} />
    <OpenSea t={t} mood="golden" fn={fn} flow={-5} color="#2b8fb5" foamAt={9} sun={[-470, 52, -60]} />
    <HeroBoat t={t} f={f} b={b} cp={cp} mood={t > 62.4 ? "grin" : "smile"} armR={mugL} look={{ throttle: 0.5, rpm: 0.4, depth: 3600, mug: false, flag: "#2f6bff" }} />
    <OnBoat b={b}><LevelMug p={[mugL[0] + 0.05, mugL[1] - 0.3, mugL[2] - 0.12]} level={[b.pitch, b.roll]} s={0.9} t={t} /></OnBoat>
    <Wake b={b} t={t} speed={5} fn={fn} k={0.5} />
    <BowSpray b={b} t={t} k={0.35} />
    {[0, 1].map((i) => <Gull key={i} p={[30 - (t - 61.24) * 3, 14 + i * 2, -14 + i * 6]} flap={t * 8 + i} yaw={PI} s={1.4} glide={i === 1} />)}
  </>);
};

/* =================== root =================== */
export const TsunamiBoat: React.FC = () => {
  setStyleV10();
  const f = useCurrentFrame(), t = f / FPS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <BrandFonts>
        <Scene first start={0} end={6.36} bg={MOODS.stormRain.bg} mood="stormRain">{(c) => <S1 {...c} />}</Scene>
        <Scene start={6.36} end={12.72} trans="whip" bg={MOODS.golden.bg} mood="golden">{(c) => <S2 {...c} />}</Scene>
        <Scene start={12.72} end={15.77} bg={MOODS.officeWarm.bg} mood="officeWarm">{(c) => <S3 {...c} />}</Scene>
        <Scene start={15.77} end={17.94} trans="zoom" bg={MOODS.dramatic.bg} mood="dramatic">{(c) => <S4a {...c} />}</Scene>
        <Scene start={17.94} end={20.55} trans="whip" bg={MOODS.stormRain.bg} mood="officeWarm">{(c) => <S4b {...c} />}</Scene>
        <Scene start={20.55} end={23.6} bg={MOODS.dramatic.bg} mood="dramatic">{(c) => <S5a {...c} />}</Scene>
        <Scene start={23.6} end={26.73} trans="flash" bg={MOODS.golden.bg} mood="golden">{(c) => <S5b {...c} />}</Scene>
        <Scene start={26.73} end={35.29} trans="iris" bg={MOODS.stormRain.bg} mood="stormRain">{(c) => <S6 {...c} />}</Scene>
        <Scene start={35.29} end={41.6} trans="flash" bg={MOODS.golden.bg} mood="golden">{(c) => <S7 {...c} />}</Scene>
        <Scene start={41.6} end={48.68} trans="zoom" bg="#d8ecff" mood="officeWarm">{(c) => <S8 {...c} />}</Scene>
        <Scene start={48.68} end={58.87} bg="#d8ecff" mood="officeWarm">{(c) => <S9 {...c} />}</Scene>
        <Scene start={58.87} end={61.24} trans="whip" bg={MOODS.stormRain.bg} mood="stormRain">{(c) => <S10a {...c} />}</Scene>
        <Scene start={61.24} end={64.83} trans="iris" bg={MOODS.golden.bg} mood="golden">{(c) => <S10b {...c} />}</Scene>
        <ImpactFlash t={t} t0={HIT} />
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
