// "Four wheels that don't touch the road" (lift axles vs. a bridge limit and Dead Man's Hairpin) — 19 shots, 9:16 720x1280 30 fps, 62.97 s.
// v10 living rig + v9 world ink + v11 rigs (style/rigs.tsx). One Look per character; hero cap + rival shades never drop.
// S1  frame 0: impact-wrench macro on a lift wheel hanging in the air -> pull back to the whole blue rig -> lens at ground level: the gap under 4 wheels.
// S2  rival between the trucks, low angle, finger twirl at the temple ("lost his mind"); floating wheels behind him.
// S3  rival laughing out of his open cab window (west-coast mirror foreground), FOV kick on "genius".
// S4  pulling out past the CANYON RUN sign, rival shouting through the passenger glass.
// S5  aerial: the canyon + aging suspension bridge, both rigs rolling toward it.  S6 rusty WEIGHT LIMIT 10 T PER AXLE sign + BRIDGE SCALE 00 -> 12.
// S7  deck-level at the expansion joint: the red rig hits the deck, the deck sags, "groaned" jolt.  S8 red beacons flash, hangers snap with sparks.
// S9  inside the blue cab: calm driver, push-in to the guarded LIFT AXLES switch, flip DOWN on "switch".
// S10 ground macro: four lift wheels slam onto the asphalt (shake + dust + shockwave peak).  S11a load arrows 3 x 13 T -> 5 x 8 T ("ten wheels").
// S11b low on the far deck: the blue rig glides past, snapped hangers dangling.  S12 rival smirks through his windshield, bridge behind him.
// S13 DEAD MAN'S HAIRPIN sign, red rig blows past.  S14 top-down: the razor-sharp cliffside U-turn.  S15 tandem axles scrub sideways, smoke + skids.
// S16 cutaway metaphor: the rival pushing a shopping cart with a jammed castor, skidding sideways.  S17 beyond the guardrail: the red rig skids at the lens,
//     stops against the dented rail (spiral-eyes peak).  S18 switch flipped back UP.  S19 lift wheels rise (callback to frame 0) -> crane up: the blue rig
//     carves cleanly around the bend past the stuck rival.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, PERSON_H, seg, lerp, clamp, V3, MOODS, MoodName, MoodLights, MoodGrade, ikFromWorld, setStyleV10, seatFrac, SceneHDRI, PBRSurface, easeInOutCubic, easeOutCubic, easeInQuart } from "../style/kit";
import { Cam, Key, camAt, FlipCounter, Arrow3D, Callout, Shockwave, topDown, Building, StreetLamp } from "../style/extra";
import { SPlane, GlowS, TurbulentFX } from "../style/extra2";
import { TireStack, OilDrum, ToolChest } from "../style/props";
import { SemiRig, SteelCoil, SuspensionBridge, RockMass, RoadRibbon, Guardrail, RoadSign, ShoppingCart, SkidMarks, SkyDome, ImpactWrench, hairpinAt, hairpinPts, rigOnPath, rigToWorld, trailerToWorld, rigPerson, rigSwitch, rigWheelRim, TR, TL, BR, Snap, P2 } from "../style/rigs";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8, PI = Math.PI;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";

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
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 900 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {mood ? <MoodGrade mood={mood} t={t} strength={0.75} /> : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- cast (continuity lock: one Look each) ---------- */
const hero: Look = { skin: "", body: "#3a6ab0", outfit: "shirt", pattern: "tartan", patternColor: "#1d2b55", hair: "short", hairColor: "#5a3a22", beard: "#5a3a22", beardStyle: "short", hat: "#2f6bff", hatStyle: "cap", shoe: "#2a1a12" };
const rival: Look = { skin: "", body: "#2b2d36", outfit: "leather", shirt: "#e5233a", hair: "slick", hairColor: "#1b1b2a", mustache: "#1b1b2a", glasses: "shades", bodyScale: 1.15, shoe: "#1b1b2a" };
const H = PERSON_H, SEAT = seatFrac(TR.seatTop - TR.floor);
const RED = { color: "#d8262f", accent: "#ffd23a", trailer: "flatbed" as const, driveAxles: 2 as const, trailerAxles: 2 as const, door: "RED HAWK", seat: "#2b2d36" };
const BLUE = { color: "#2f6bff", accent: "#f4f1e6", trailer: "box" as const, liftAxles: 2 as const, door: "BLUE MESA", brand: "BLUE MESA", sub: "HAULING CO." };
const coils = <>{[0, 1, 2].map((i) => <SteelCoil key={i} p={[-3.4 - i * 5.8, 0, 0]} />)}</>;
const camPos = (t: number, keys: Key[]) => camAt(t, keys).pos as V3;
type Pose3 = { p: V3; yaw: number; hitch: number };
// keys in rig-local space -> world (camera rides with the rig)
const rel = (keys: Key[], P: Pose3): Key[] => keys.map((k) => ({ ...k, pos: rigToWorld(P.p, P.yaw, k.pos), look: rigToWorld(P.p, P.yaw, k.look) }));
const relT = (keys: Key[], P: Pose3): Key[] => keys.map((k) => ({ ...k, pos: trailerToWorld(P.p, P.yaw, P.hitch, k.pos), look: trailerToWorld(P.p, P.yaw, P.hitch, k.look) }));
const HDRI = <SceneHDRI src="hdris/evening-road-01-puresky.hdr" intensity={0.7} />;
const Sky: React.FC<{ mood: MoodName; sun?: [number, number]; ground?: string }> = ({ mood, sun, ground }) => <SkyDome top={MOODS[mood].sky[0]} mid={MOODS[mood].sky[1]} horizon={MOODS[mood].sky[2]} sun={sun} ground={ground} />;
const sayHi = (c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, fill: string) => { c.font = `900 ${px}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = fill; c.fillText(text, x, y); };

/* ======================= world 1: desert truck stop (golden morning) ======================= */
const HERO_TS: Pose3 = { p: [0, 0, 0], yaw: 0, hitch: 0 }, RIVAL_TS0: V3 = [4, 0, 16];
const LIFT1: V3 = trailerToWorld(HERO_TS.p, 0, 0, [TL.lift[0], TR.R + TL.liftUp, -1.72 - 0.36]); // outer face of the near lift wheel hub (-z side)
const Cactus: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (<group position={p} scale={s}><Cyl p={[0, 1.6, 0]} rt={0.35} h={3.2} color="#3f9a55" line={2.5} /><Cyl p={[0.6, 2.0, 0]} rt={0.22} h={1.2} color="#3f9a55" line={2} /><Cyl p={[-0.55, 2.4, 0]} rt={0.2} h={1.0} color="#3f9a55" line={2} /><Box p={[0.35, 1.5, 0]} s={[0.6, 0.3, 0.3]} color="#3f9a55" line={2} /><Box p={[-0.3, 1.95, 0]} s={[0.5, 0.28, 0.28]} color="#3f9a55" line={2} /></group>);
const Cone: React.FC<{ p: V3 }> = ({ p }) => (<group position={p}><Cyl p={[0, 0.45, 0]} rt={0.06} rb={0.32} h={0.9} color="#ff7a1a" line={2} /><Cyl p={[0, 0.5, 0]} rt={0.2} rb={0.24} h={0.14} color="#f4f1e6" line={1} /><Box p={[0, 0.04, 0]} s={[0.75, 0.08, 0.75]} color="#ff7a1a" line={1.5} /></group>);
const TruckStop: React.FC<{ t: number; mood: MoodName; rival?: Pose3; rivalT?: number; heroLift?: number; liftSpin?: number }> = ({ t, mood, rival: rv, heroLift = 1, liftSpin }) => {
  const RV = rv ?? { p: RIVAL_TS0, yaw: 0, hitch: 0 };
  return (<>
    <fog attach="fog" args={["#f2c08e", 90, 420]} />
    <MoodLights mood={mood} />{HDRI}<Sky mood={mood} sun={[1.9, 0.12]} ground="#d9a066" />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, -0.03, 0]}><planeGeometry args={[900, 900]} /><meshToonMaterial color="#d9a066" /></mesh>
    <PBRSurface tex="textures/asphalt-02" s={[150, 64]} p={[5, 0.01, 8]} look="toon" tile={9} tint="#b8b2ac" />
    <SPlane k="ts-stalls" p={[0, 0.02, 8]} rot={[-PI / 2, 0, 0]} s={[60, 30]} px={[600, 300]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "rgba(255,240,200,.85)"; for (let x = 20; x < W; x += 60) c.fillRect(x, Hh * 0.38, 6, Hh * 0.3); c.fillRect(0, Hh * 0.36, W, 5); c.fillStyle = "rgba(40,30,30,.35)"; for (const [x, y] of [[150, 220], [420, 90], [300, 190]]) { c.beginPath(); c.ellipse(x, y, 40, 16, 0.3, 0, 7); c.fill(); } }} />
    {/* diner + pole sign + fuel canopy */}
    <group position={[-34, 0, 44]} rotation={[0, PI, 0]}><Building p={[0, 0, 0]} s={[26, 8, 12]} color="#e9b44a" seed={3} lit={0.5} trim="#a8302a" /></group>
    <RoadSign p={[-12, 0, 36]} k="ts-pole" w={7} h={5} post={11} draw={(c, W, Hh) => { c.fillStyle = "#c8102e"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#ffd23a"; c.fillRect(0, Hh * 0.62, W, Hh * 0.38); sayHi(c, "TRUCK", W / 2, Hh * 0.18, Hh * 0.2, "#fff6d8"); sayHi(c, "STOP", W / 2, Hh * 0.42, Hh * 0.22, "#fff6d8"); sayHi(c, "DIESEL · EAT", W / 2, Hh * 0.81, Hh * 0.15, "#1e1714"); }} yaw={PI} />
    <group position={[34, 0, 34]}>
      <Box p={[0, 6.6, 0]} s={[18, 0.8, 9]} color="#f4f1e6" line={3} /><Box p={[0, 6.15, 0]} s={[18.1, 0.25, 9.1]} color="#c8102e" line={2} />
      {[[-7, -3.5], [7, -3.5], [-7, 3.5], [7, 3.5]].map(([x, z], i) => <Cyl key={i} p={[x, 3.1, z]} rt={0.3} h={6.2} color="#d9dde6" line={2} />)}
      {[-4, 0, 4].map((x) => <group key={x}><Box p={[x, 1.1, 0]} s={[1.2, 2.2, 0.8]} color="#2f6bff" line={2.5} /><Box p={[x, 1.6, -0.42]} s={[0.8, 0.6, 0.04]} color="#1e1d24" line={1} /><GlowS p={[x, 1.6, -0.5]} r={0.6} color="rgba(120,220,255,1)" o={0.4} /></group>)}
      <GlowS p={[0, 5.6, 0]} r={9} color="rgba(255,240,200,1)" o={0.28} />
    </group>
    {[-26, 20, 46].map((x, i) => <StreetLamp key={i} p={[x, 0, -12]} h={9} on={0.3} />)}
    {/* mesas + cacti on the horizon */}
    <RockMass p={[-140, 22, 260]} s={[120, 60, 60]} seed={3} amp={2.5} ts={18} />
    <RockMass p={[40, 16, 300]} s={[90, 44, 50]} seed={7} amp={2.5} ts={18} />
    <RockMass p={[160, 26, -240]} s={[110, 70, 60]} seed={9} amp={2.5} ts={18} />
    <RockMass p={[-120, 18, -260]} s={[90, 50, 50]} seed={11} amp={2.5} ts={18} />
    {[[-40, 30], [52, -20], [-60, -22], [70, 46], [12, 52]].map(([x, z], i) => <Cactus key={i} p={[x, 0, z]} s={1.1 + (i % 3) * 0.2} />)}
    {/* the two rigs + clutter around the hero's floating wheels */}
    <SemiRig p={HERO_TS.p} {...BLUE} lift={heroLift} t={t} liftSpin={liftSpin} />
    <SemiRig p={RV.p} yaw={RV.yaw} hitch={RV.hitch} {...RED} cargo={coils} t={t} wheelRot={(RV.p[0] - RIVAL_TS0[0]) / TR.R} windowDown={-1} />
    <ToolChest p={[-6.4, 0, -4.6]} rot={[0, 0.3, 0]} />
    <TireStack p={[-3.5, 0, -9.5]} n={3} r={0.9} /><OilDrum p={[-3.2, 0, -6.4]} color="#d8342c" /><OilDrum p={[-2.0, 0, -7.0]} color="#2f6bff" />
    {[[-13.8, -3.6], [-7.0, -3.4], [10.5, -3.0], [12, 6.5]].map(([x, z], i) => <Cone key={i} p={[x, 0, z]} />)}
  </>);
};

/* =================== S1 0 – 4.73  impact wrench on a floating wheel -> reveal -> the gap =================== */
const HERO1: V3 = [-8.15, 0, -3.35];
const WRENCH: V3 = [LIFT1[0], LIFT1[1], LIFT1[2] - 0.06];
const S1keys: Key[] = [
  { t: 0, pos: [-8.4, 2.05, -5.55], look: [-9.6, 1.6, -2.0], fov: 44 },
  { t: 1.25, pos: [-6.8, 2.5, -7.6], look: [-9.4, 1.8, -1.8], fov: 46 },
  { t: 2.55, pos: [-26, 5.2, -21], look: [-7, 2.6, 0], fov: 46 },
  { t: 3.45, pos: [-21, 0.42, -6.2], look: [-11.4, 0.55, -1.6], fov: 44 },
  { t: 4.8, pos: [-19.6, 0.38, -5.6], look: [-11.2, 0.55, -1.6], fov: 42 },
];
const S1 = ({ t, f }: Ctx) => {
  const cp = camPos(t, S1keys), buzz = t < 1.6 ? 1 : 0, jit = buzz * 0.012 * Math.sin(t * 90);
  const grip: V3 = [WRENCH[0] + 0.0, WRENCH[1] - 0.62, WRENCH[2] - 0.5];
  return (<>
    <Cam t={t} keys={S1keys} far={800} />
    <TruckStop t={t} mood="golden" />
    <ImpactWrench p={[WRENCH[0] + jit, WRENCH[1] + jit, WRENCH[2]]} rot={[0, PI, 0]} s={1.0} spin={t * 60 * buzz} />
    {buzz ? <TurbulentFX p={[WRENCH[0], WRENCH[1], WRENCH[2] - 0.1]} t={t} seed={4} count={8} kind="dust" size={0.12} color="#e9dcc0" o={0.6} /> : null}
    <Person p={HERO1} h={H} look={hero} f={f} action="work" pose={{ mood: "focus", lightDir: -1, armR: ikFromWorld(cp, HERO1, H, grip, false), hipHand: "L", stance: "wide", lookX: -0.4 }} />
    {/* sunlight glinting through the gap under the floating wheels */}
    {[TL.lift[0], TL.lift[1]].map((x) => <GlowS key={x} p={[x + TR.fifth, 0.32, 1.8]} r={1.6} color="rgba(255,214,140,1)" o={0.55 * seg(t, 2.8, 3.6)} />)}
  </>);
};

/* =================== S2 4.73 – 7.01  rival: "he's lost his mind" =================== */
const RIV2: V3 = [-4.4, 0, 10.3];
const S2 = ({ t, f }: Ctx) => {
  const keys: Key[] = [{ t: 4.73, pos: [-1.2, 1.15, 13.3], look: [-6.4, 2.5, 6.0], fov: 50 }, { t: 7.05, pos: [-1.6, 1.0, 12.5], look: [-6.6, 2.55, 6.0], fov: 47 }];
  const tw = Math.max(0, t - 5.5), circle = seg(t, 5.35, 5.6) * (1 - seg(t, 6.7, 6.95));
  const tgt: [number, number] = [0.27 + 0.035 * Math.cos(tw * 13), 0.9 + 0.035 * Math.sin(tw * 13)];
  return (<>
    <Cam t={t} keys={keys} far={800} />
    <TruckStop t={t} mood="golden" />
    <Person p={RIV2} h={H} look={rival} f={f} action="talk" pose={{ mood: "smirk", lightDir: -1, talking: false, armL: circle > 0.05 ? tgt : undefined, armLK: circle, hipHand: "R", lookX: -0.5, tilt: 0.06 * circle }} />
  </>);
};

/* =================== S3 7.01 – 11.87  rival laughs from his open window =================== */
const RIV3 = rigToWorld(RIVAL_TS0, 0, rigPerson(-1));
const S3 = ({ t, f }: Ctx) => {
  const keys: Key[] = [{ t: 7.01, pos: [10.6, 4.9, 7.9], look: [7.6, 4.65, 14.8], fov: 42 }, { t: 11.9, pos: [9.5, 4.85, 9.4], look: [7.4, 4.75, 14.8], fov: 38 }];
  const cp = camPos(t, keys), sill: V3 = rigToWorld(RIVAL_TS0, 0, [3.9, TR.sill + 0.05, -TR.HW + 0.05]);
  const lau = t > 7.97 && t < 9.4;
  return (<>
    <Cam t={t} keys={keys} fovKick={[10.95]} far={800} />
    <TruckStop t={t} mood="officeWarm" />
    <Person p={RIV3} h={H} look={rival} f={f} action="talk" pose={{ mood: lau ? "laugh" : t > 10.9 && t < 11.5 ? "grin" : "laugh", stance: "sit", seat: SEAT, lightDir: -1, talking: true, armR: ikFromWorld(cp, RIV3, H, sill, false), squash: lau ? 0.03 * Math.sin(t * 22) : 0, lookX: -0.3 }} />
  </>);
};

/* =================== S3b 9.44 – 10.95  "floating training wheels": the raised wheel spins free =================== */
const S3b = ({ t, f }: Ctx) => {
  const keys: Key[] = [{ t: 9.44, pos: [-14.2, 0.7, -8.6], look: [-10.0, 1.3, -2.2], fov: 50 }, { t: 11.0, pos: [-13.6, 0.55, -8.0], look: [-10.0, 1.25, -2.2], fov: 46 }];
  const cp = camPos(t, keys), flick = 9.78, spin = 16 * easeOutCubic((t - flick) / 1.6) + (t > flick ? 0 : 0);
  const reach = t < flick ? seg(t, 9.44, flick) : 1 - seg(t, flick + 0.05, flick + 0.45);
  const tyreTop: V3 = trailerToWorld(HERO_TS.p, 0, 0, [TL.lift[0] + 0.75 - 1.4 * seg(t, flick - 0.08, flick + 0.12), TR.R + TL.liftUp + 0.85, -2.05]);
  return (<>
    <Cam t={t} keys={keys} far={800} shakes={[[flick, 0.02]]} />
    <TruckStop t={t} mood="golden" liftSpin={spin} />
    <Person p={HERO1} h={H} look={hero} f={f} action="idle" pose={{ mood: "smirk", lightDir: -1, armR: reach > 0.05 ? ikFromWorld(cp, HERO1, H, tyreTop, false) : undefined, armRK: reach, hipHand: "L", stance: "wide", lookX: -0.4 }} />
    {t > flick && t < flick + 1.2 ? <TurbulentFX p={trailerToWorld(HERO_TS.p, 0, 0, [TL.lift[0], 0.3, -1.9])} t={t - flick} seed={70} count={6} kind="dust" size={0.12} color="#e9dcc0" o={0.5} /> : null}
  </>);
};

/* =================== S4 11.87 – 14.11  pulling out past the CANYON RUN sign =================== */
const rivalOut = (t: number): Pose3 => ({ p: [RIVAL_TS0[0] + 3.2 * Math.pow(Math.max(0, t - 11.6), 2), 0, RIVAL_TS0[2]], yaw: 0, hitch: 0 });
const S4 = ({ t, f }: Ctx) => {
  const RV = rivalOut(t), keys: Key[] = [{ t: 11.87, pos: [44, 1.5, 24.5], look: [18, 4.4, 15.5], fov: 48 }, { t: 14.2, pos: [44.5, 1.7, 23.8], look: [26, 4.6, 15.5], fov: 48 }];
  const cp = camPos(t, keys), P = rigToWorld(RV.p, 0, rigPerson(-1));
  return (<>
    <Cam t={t} keys={keys} far={800} />
    <TruckStop t={t} mood="golden" rival={RV} heroLift={1} />
    <RoadSign p={[30, 0, 20.6]} yaw={PI / 2 - 0.25} k="canyonrun" w={5.4} h={3.2} post={5.2} posts={2} draw={(c, W, Hh) => { c.fillStyle = "#1f7a4a"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "#f4f1e6"; c.lineWidth = 12; c.strokeRect(14, 14, W - 28, Hh - 28); sayHi(c, "CANYON RUN", W / 2, Hh * 0.3, Hh * 0.2, "#f4f1e6"); sayHi(c, "BRIDGE 4 ➜", W / 2, Hh * 0.56, Hh * 0.15, "#f4f1e6"); sayHi(c, "HAIRPINS AHEAD", W / 2, Hh * 0.78, Hh * 0.12, "#ffd23a"); }} />
    <Person p={P} h={H} look={rival} f={f} action="talk" pose={{ mood: "laugh", stance: "sit", seat: SEAT, lightDir: 1, talking: true, armR: ikFromWorld(cp, P, H, rigToWorld(RV.p, 0, rigWheelRim(-1, 1)), false), lookX: 0.5 }} />
    {[1, -1].map((sd) => <TurbulentFX key={sd} p={rigToWorld(RV.p, 0, [TR.cabX0 - 0.22, 8.7, sd * (TR.HW + 0.28)])} t={t} seed={sd + 3} count={10} kind="smoke" size={0.4} color="#5a5e66" o={0.7} riseSpeed={2.2} />)}
  </>);
};

/* ======================= world 2: canyon + aging suspension bridge ======================= */
const xRival = (t: number) => (t < 28.8 ? -73 + 7 * (t - 22.4) : -73 + 7 * 6.4 + 10 * (t - 28.8));
const xHero = (t: number) => (t < 33 ? xRival(t) - 38 : xRival(33) - 38 + 7 * (t - 33));
const LANE = 2.6;
const SNAPS: Snap[] = [{ x: -32, side: 1, t0: 27.55 }, { x: -28, side: -1, t0: 27.8 }, { x: -24, side: 1, t0: 28.03 }, { x: -32, side: -1, t0: 28.25 }, { x: -20, side: -1, t0: 28.5 }];
const heroLiftBridge = (t: number) => (t < 32.72 ? 1 : 1 - easeInQuart((t - 32.72) / 0.27));
const sagFn = (t: number) => {
  const xr = xRival(t), xc = xr - 7, onR = clamp((xr + 9.5 + 64) / 18) * (1 - clamp((xc - 48) / 16));
  const groan = t >= 24.27 ? 0.45 * Math.exp(-(t - 24.27) * 1.6) * Math.sin((t - 24.27) * 13) : 0;
  const A = (0.85 + 0.55 * seg(t, 27.4, 28.7) - 0.6 * seg(t, 31, 34)) * onR + groan * onR;
  const xh = xHero(t), xhc = xh - 7, onH = clamp((xh + 9.5 + 64) / 18) * (1 - clamp((xhc - 48) / 16)), Ah = (t < 32.99 ? 0.42 : 0.1) * onH;
  return (x: number) => { const tw = 1 - 0.85 * Math.exp(-Math.pow((Math.abs(x) - BR.towerX) / 5, 2)), end = clamp((BR.half - Math.abs(x)) / 6); return (A * Math.exp(-Math.pow((x - xc) / 24, 2)) + Ah * Math.exp(-Math.pow((x - xhc) / 22, 2))) * tw * end; };
};
const onDeck = (x: number, sag: (x: number) => number): { y: number; tilt: number } => ({ y: -sag(x), tilt: Math.atan2(-(sag(x + 1) - sag(x - 1)), 2) });
const RigOnBridge: React.FC<{ x: number; t: number; sag: (x: number) => number; red?: boolean; lift?: number; switchOn?: number }> = ({ x, t, sag, red, lift = 1, switchOn = 0 }) => {
  const d = onDeck(x - 6, sag), wr = x / TR.R;
  return (<group position={[x - 6, d.y, LANE]} rotation={[0, 0, d.tilt]}>
    {red ? <SemiRig p={[6, 0, 0]} {...RED} cargo={coils} wheelRot={wr} t={t} windowDown={-1} /> : <SemiRig p={[6, 0, 0]} {...BLUE} lift={lift} wheelRot={wr} t={t} switchOn={switchOn} />}
  </group>);
};
const Canyon: React.FC<{ t: number; mood: MoodName; snaps?: boolean; alarm?: number; heroLift?: number; switchOn?: number; hideHero?: boolean }> = ({ t, mood, alarm = 0, heroLift, switchOn = 0, hideHero }) => {
  const sag = sagFn(t);
  return (<>
    <fog attach="fog" args={[mood === "dramatic" ? "#3a2434" : "#f2b78a", 110, 520]} />
    <MoodLights mood={mood} />{HDRI}<Sky mood={mood} sun={[-2.6, 0.1]} ground="#b97a4a" />
    <SuspensionBridge t={t} sag={sag} alarm={alarm} snaps={SNAPS} />
    {/* canyon walls (cliff tops at road level), canyon floor + river, far walls */}
    <RockMass p={[-100, -30.25, 0]} s={[72, 60, 320]} seed={2} flatTop />
    {[-1, 1].map((sd) => <mesh key={"top" + sd} rotation={[-PI / 2, 0, 0]} position={[sd * 300, -0.03, 0]}><planeGeometry args={[472, 900]} /><meshToonMaterial color="#c98e5c" /></mesh>)}
    <RockMass p={[100, -30.25, 0]} s={[72, 60, 320]} seed={5} flatTop />
    <RockMass p={[-300, 20, -330]} s={[200, 140, 120]} seed={12} amp={3} ts={20} />
    <RockMass p={[300, 20, 330]} s={[200, 140, 120]} seed={13} amp={3} ts={20} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, -56, 0]}><planeGeometry args={[150, 700]} /><meshToonMaterial color="#c78a5a" /></mesh>
    <mesh rotation={[-PI / 2, 0, 0]} position={[6, -55.8, 0]}><planeGeometry args={[34, 700]} /><meshToonMaterial color="#2fa6a0" /></mesh>
    {[[-30, 60], [22, -80], [-12, 140]].map(([x, z], i) => <RockMass key={i} p={[x, -52, z]} s={[14, 10, 12]} seed={20 + i} amp={1.2} ts={10} />)}
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.0, 0]}><planeGeometry args={[900, 900]} /><meshToonMaterial color="#c98e5c" transparent opacity={0} /></mesh>
    <RoadRibbon pts={[[-260, LANE - 2.6], [-63.8, LANE - 2.6]]} w={14} /><RoadRibbon pts={[[63.8, 0], [260, 0]]} w={14} />
    <Box p={[-64, -0.02, 0]} s={[0.5, 0.08, 14.2]} color="#9aa3b8" line={1.5} /><Box p={[64, -0.02, 0]} s={[0.5, 0.08, 14.2]} color="#9aa3b8" line={1.5} />
    {[-1, 1].map((sd) => <Guardrail key={sd} pts={Array.from({ length: 40 }, (_, i) => [-64 - i * 4, sd * 7.8] as P2)} />)}
    {[-1, 1].map((sd) => <Guardrail key={"r" + sd} pts={Array.from({ length: 40 }, (_, i) => [64 + i * 4, sd * 7.8] as P2)} />)}
    {/* bridge entrance: rusty weight-limit sign + BRIDGE SCALE gantry */}
    <RoadSign p={[-69, 0, 9.8]} yaw={-PI / 2} k="limit10" w={3.4} h={4.2} post={2.6} posts={2} postColor="#8a5a42" tilt={0.04} draw={(c, W, Hh) => { c.fillStyle = "#f2ead2"; c.fillRect(0, 0, W, Hh); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(150,70,30,${0.12 + (i % 5) * 0.05})`; c.beginPath(); c.ellipse((i * 53) % W, (i * 97) % Hh, 10 + (i % 7) * 4, 6 + (i % 4) * 5, 0, 0, 7); c.fill(); }
      c.strokeStyle = "#1e1714"; c.lineWidth = 16; c.strokeRect(14, 14, W - 28, Hh - 28); sayHi(c, "WEIGHT", W / 2, Hh * 0.15, Hh * 0.1, "#1e1714"); sayHi(c, "LIMIT", W / 2, Hh * 0.27, Hh * 0.1, "#1e1714"); c.fillStyle = "#c8102e"; c.beginPath(); c.arc(W / 2, Hh * 0.55, W * 0.3, 0, 7); c.fill(); c.fillStyle = "#f2ead2"; c.beginPath(); c.arc(W / 2, Hh * 0.55, W * 0.23, 0, 7); c.fill(); sayHi(c, "10T", W / 2, Hh * 0.56, Hh * 0.15, "#1e1714"); sayHi(c, "PER AXLE", W / 2, Hh * 0.86, Hh * 0.095, "#1e1714");
      for (let i = 0; i < 16; i++) { c.fillStyle = "rgba(120,50,20,.45)"; c.fillRect((i * 37) % W, 0, 3, 30 + (i % 5) * 30); } }} />
    {[-1, 1].map((sd) => <Box key={"g" + sd} p={[-66.5, 4.9, sd * 8.4]} s={[0.5, 9.8, 0.5]} color="#8a93a6" line={2.5} />)}
    <Box p={[-66.5, 9.6, 0]} s={[0.6, 0.6, 17.4]} color="#8a93a6" line={2.5} />
    <FlipCounter p={[-66.9, 7.6, LANE]} rot={[0, -PI / 2, 0]} s={1.35} t={t} t0={19.85} from={"00"} to={12} dur={0.28} label={"AXLE LOAD"} sub="TONS · LIMIT 10" head="BRIDGE SCALE" band={t > 19.85 ? "#c8102e" : "#1f7a4a"} />
    {/* rigs on the live deck */}
    <RigOnBridge x={xRival(t)} t={t} sag={sag} red />
    {hideHero ? null : <RigOnBridge x={xHero(t)} t={t} sag={sag} lift={heroLift ?? heroLiftBridge(t)} switchOn={switchOn} />}
  </>);
};
const rigPoseBridge = (x: number, t: number): Pose3 => { const d = onDeck(x - 6, sagFn(t)); return { p: [x, d.y + Math.sin(d.tilt) * 6, LANE], yaw: 0, hitch: 0 }; };

/* =================== S5 14.11 – 18.44  aerial: canyon + bridge =================== */
const S5 = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 14.11, pos: [-22, 36, 118], look: [-58, -8, 0], fov: 56 }, { t: 16.4, pos: [-44, 20, 66], look: [-84, -1, 0], fov: 52 }];
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="golden" />
    {[1, -1].map((sd) => <TurbulentFX key={sd} p={[xRival(t) + TR.cabX0 - 0.22, 8.7, LANE + sd * (TR.HW + 0.28)]} t={t} seed={sd + 7} count={8} kind="smoke" size={0.5} color="#6a5e5a" o={0.6} />)}
  </>);
};

/* =================== S5b 16.30 – 18.44  tracking beside the red rig as it rolls onto the old bridge =================== */
const S5b = ({ t }: Ctx) => {
  const P = rigPoseBridge(xRival(t), t);
  const keys = rel([{ t: 16.3, pos: [-7.5, 3.2, 8.2], look: [26, 6.5, -1], fov: 54 }, { t: 18.5, pos: [-3.5, 3.0, 7.4], look: [36, 9, 0], fov: 50 }], P);
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="golden" />
    {[1, -1].map((sd) => <TurbulentFX key={sd} p={rigToWorld(P.p, 0, [TR.cabX0 - 0.22, 8.7, sd * (TR.HW + 0.28)])} t={t} seed={sd + 11} count={10} kind="smoke" size={0.45} color="#5a5e66" o={0.65} riseSpeed={2.2} />)}
  </>);
};

/* =================== S6 18.44 – 21.25  WEIGHT LIMIT 10 T PER AXLE + scale reads 12 =================== */
const S6 = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 18.44, pos: [-83.5, 3.3, 12.6], look: [-67.5, 6.1, 6.2], fov: 46 }, { t: 21.3, pos: [-80.5, 3.8, 12.4], look: [-67.5, 6.6, 6.2], fov: 42 }];
  return (<><Cam t={t} keys={keys} far={900} fovKick={[19.22]} /><Canyon t={t} mood="golden" />
    <GlowS p={[-66.6, 7.6, LANE]} r={4} color="rgba(255,60,40,1)" o={0.35 * seg(t, 19.9, 20.2) * (0.7 + 0.3 * Math.sin(t * 12))} />
  </>);
};

/* =================== S7 21.25 – 24.99  the red rig hits the deck, steel groans =================== */
const S7 = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 21.25, pos: [-52, 1.5, -3.6], look: [-68, 2.8, 2.6], fov: 50 }, { t: 23.3, pos: [-50.5, 1.9, -4.4], look: [-60, 2.6, 2.6], fov: 52 }, { t: 25.0, pos: [-48.5, 2.6, -5.2], look: [-42, 1.8, 2.0], fov: 54 }];
  const xr = xRival(t), front = xr + 9.5;
  return (<><Cam t={t} keys={keys} far={900} shakes={[[22.45, 0.05], [24.27, 0.09]]} /><Canyon t={t} mood="dramatic" />
    {front > -64.5 && front < -60 ? <TurbulentFX p={[-64, 0.2, LANE + 1.9]} t={t} seed={9} count={12} kind="dust" size={0.3} color="#c9a07a" /> : null}
    {t > 24.27 && t < 25.2 ? [-50, -42, -36].map((x, i) => <TurbulentFX key={i} p={[x, -0.6, 7.4]} t={t - 24.27} seed={10 + i} count={6} kind="dust" size={0.25} color="#a87050" />) : null}
  </>);
};

/* =================== S8 24.99 – 28.76  red warning lights + snapping cables =================== */
const S8 = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 24.99, pos: [2, 2.6, -6.2], look: [-36, 15, 2], fov: 62 }, { t: 28.8, pos: [-2, 3.6, -6.6], look: [-30, 13, 2], fov: 60 }];
  const al = seg(t, 25.0, 25.3), pulse = Math.sin(t * 2 * PI * 2.2) > 0 ? 1 : 0.2;
  return (<><Cam t={t} keys={keys} far={900} shakes={SNAPS.map((s) => [s.t0, 0.035] as [number, number])} /><Canyon t={t} mood="dramatic" alarm={al} />
    <pointLight position={[-20, 12, 0]} color="#ff2a1a" intensity={6 * al * pulse} distance={60} decay={1.2} />
  </>);
};

/* =================== S9 28.76 – 31.38  in the blue cab: flips the LIFT AXLES switch =================== */
const S9 = ({ t, f }: Ctx) => {
  const P = rigPoseBridge(xHero(t), t);
  const keys = rel([{ t: 28.76, pos: [4.7, 5.5, 1.6], look: [3.1, 4.5, -0.95], fov: 64 }, { t: 29.7, pos: [4.6, 5.35, 1.3], look: [3.5, 4.45, -0.6], fov: 58 }, { t: 30.3, pos: [3.15, 4.72, -0.12], look: [4.25, 4.32, -0.2], fov: 44 }, { t: 31.4, pos: [3.25, 4.7, -0.14], look: [4.25, 4.32, -0.2], fov: 40 }], P);
  const cp = camPos(t, keys), on = easeOutCubic((t - 30.42) / 0.16), reach = seg(t, 29.84, 30.3);
  const D = rigToWorld(P.p, P.yaw, rigPerson(-1)), lever = rigToWorld(P.p, P.yaw, [rigSwitch[0] - 0.12, rigSwitch[1] + 0.06 - on * 0.12, rigSwitch[2]]);
  const wheel = rigToWorld(P.p, P.yaw, rigWheelRim(-1, -1));
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="officeWarm" switchOn={on} />
    <Person p={D} h={H} look={hero} f={f} action="idle" pose={{ mood: reach > 0.5 ? "focus" : "smirk", stance: "sit", seat: SEAT, lightDir: -1, armL: ikFromWorld(cp, D, H, reach > 0.02 ? lever : wheel, false), armR: ikFromWorld(cp, D, H, rigToWorld(P.p, P.yaw, rigWheelRim(-1, 1)), false), lookX: 0.4 * reach }} />
  </>);
};

/* =================== S10 31.38 – 34.74  four lift wheels SLAM onto the asphalt =================== */
const S10 = ({ t }: Ctx) => {
  const P = rigPoseBridge(xHero(t), t);
  const keys = relT([{ t: 31.38, pos: [-6.7, 1.05, -4.5], look: [-11.3, 1.5, -1.7], fov: 54 }, { t: 32.95, pos: [-7.5, 0.8, -4.2], look: [-11.2, 1.2, -1.7], fov: 52 }, { t: 34.8, pos: [-7.9, 0.95, -4.6], look: [-11.0, 1.3, -1.7], fov: 54 }], P);
  const land = 32.99, hit = (x: number) => trailerToWorld(P.p, 0, 0, [x, 0.05, -1.72]);
  return (<><Cam t={t} keys={keys} far={900} shakes={[[land, 0.11]]} /><Canyon t={t} mood="dramatic" />
    {TL.lift.map((x, i) => <React.Fragment key={x}>
      <Shockwave p={hit(x)} t={t} t0={land} r={2.6} rgb="255,236,200" rings={2} dust="#d8b48a" streaks={6} />
      {t > land ? <TurbulentFX p={hit(x)} t={t - land} seed={30 + i} count={14} kind="dust" size={0.4} color="#d9c0a0" spread={2.2} /> : null}
    </React.Fragment>)}
    {t < land ? <GlowS p={hit(TL.lift[0] - 0.75)} r={2.2} color="rgba(255,214,140,1)" o={0.35} /> : null}
  </>);
};

/* =================== S11a 34.74 – 37.78  weight spread over ten wheels =================== */
const S11a = ({ t }: Ctx) => {
  const P = rigPoseBridge(xHero(t), t);
  const keys = rel([{ t: 34.74, pos: [-26, 16, 25], look: [-5, 3.5, 0], fov: 50 }, { t: 37.8, pos: [-20, 14, 26], look: [-4, 3.2, 0], fov: 50 }], P);
  const spread = seg(t, 35.24, 35.6), many = seg(t, 36.79, 37.1);
  const axles: { x: number; trailer: boolean; lift?: boolean }[] = [{ x: TR.steerX, trailer: false }, { x: 0, trailer: false }, { x: TL.lift[0], trailer: true, lift: true }, { x: TL.lift[1], trailer: true, lift: true }, { x: TL.axle1[0], trailer: true }];
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="golden" />
    {axles.map((a, i) => { const L = a.lift ? lerp(0, 2.2, spread) : lerp(3.6, 2.2, spread), k = a.lift ? spread : 1; if (k < 0.02) return null;
      const top = a.trailer ? TL.top + 1.0 : (a.x > 4 ? 6.2 : 8.4), w = (a.trailer ? trailerToWorld(P.p, 0, 0, [a.x, top + L / 2 + 0.2, 0]) : rigToWorld(P.p, 0, [a.x, top + L / 2 + 0.2, 0]));
      return <group key={i} scale={k}><Arrow3D p={w} rot={[0, -0.75, PI]} L={L} color={spread > 0.5 ? "#35d36a" : "#e5233a"} depth={0.6} /></group>; })}
    <Callout to={trailerToWorld(P.p, 0, 0, [-6, TL.top + 0.5, 0])} at={trailerToWorld(P.p, 0, 0, [-4, TL.top + 6.5, 4])} text={spread > 0.5 ? "8 T PER AXLE" : "13 T PER AXLE"} color={spread > 0.5 ? "#35d36a" : "#ff5a4a"} s={4.6} k={seg(t, 34.9, 35.15)} />
    <Callout to={trailerToWorld(P.p, 0, 0, [-11, 1.2, 2.2])} at={trailerToWorld(P.p, 0, 0, [-12, 5.5, 9])} text="10 WHEELS" color="#ffd23a" s={4.2} k={many} />
  </>);
};

/* =================== S11b 37.78 – 39.71  gliding silently across =================== */
const S11b = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 37.78, pos: [30, 1.9, -3.8], look: [5, 3.8, 2.6], fov: 50 }, { t: 39.75, pos: [31, 2.3, -4.6], look: [20, 3.6, 2.6], fov: 52 }];
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="golden" /></>);
};

/* =================== S12a 39.71 – 41.04  safely across: red rig rolls off the bridge at the lens =================== */
const S12a = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 39.71, pos: [128, 2.0, 10.5], look: [74, 4.2, 1.5], fov: 48 }, { t: 41.1, pos: [126, 2.4, 11.5], look: [84, 4.4, 2.0], fov: 46 }];
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="golden" /></>);
};

/* =================== S12 39.71 – 44.27  rival smirks through his windshield =================== */
const S12 = ({ t, f }: Ctx) => {
  const P = rigPoseBridge(xRival(t), t);
  const keys = rel([{ t: 41.04, pos: [17.5, 6.0, -1.6], look: [3.2, 4.7, -1.05], fov: 34 }, { t: 44.3, pos: [15.2, 5.6, -1.2], look: [3.2, 4.75, -1.05], fov: 32 }], P);
  const cp = camPos(t, keys), D = rigToWorld(P.p, P.yaw, rigPerson(-1));
  return (<><Cam t={t} keys={keys} far={900} /><Canyon t={t} mood="officeWarm" />
    <Person p={D} h={H} look={rival} f={f} action="talk" pose={{ mood: t < 42.2 ? "smirk" : "grin", stance: "sit", seat: SEAT, lightDir: -1, talking: t > 42.2, armL: ikFromWorld(cp, D, H, rigToWorld(P.p, P.yaw, rigWheelRim(-1, 1)), false), armR: ikFromWorld(cp, D, H, rigToWorld(P.p, P.yaw, rigWheelRim(-1, -1)), false), tilt: 0.05 }} />
  </>);
};

/* ======================= world 3: Dead Man's Hairpin (cliffside U-turn) ======================= */
const RH = 22, RHERO = 16.8, RAIL = RH + 8.6;
const atR = (s: number) => hairpinAt(s, RH), atH = (s: number) => hairpinAt(s, RHERO);
const T_LOCK = 53.63, V0 = 9;
const sRival = (t: number) => V0 * (t - 49.6);
const LOCK = rigOnPath(sRival(T_LOCK), atR);
const D_STOP = (() => { const c = Math.cos(LOCK.yaw), s = -Math.sin(LOCK.yaw); for (let d = 0; d < 30; d += 0.05) { const b = rigToWorld([LOCK.p[0] + c * d, 0, LOCK.p[2] + s * d], LOCK.yaw, [9.6, 0, 1.2]); if (Math.hypot(b[0], b[2]) > RAIL - 0.5) return d; } return 9; })();
const T_SKID = (1.5 * D_STOP) / V0, T_HIT = T_LOCK + T_SKID;
const rivalHP = (t: number): Pose3 & { rot: number; locked: boolean } => {
  if (t < T_LOCK) { const s = sRival(t), r = rigOnPath(s, atR); return { ...r, rot: s / TR.R, locked: false }; }
  const u = clamp((t - T_LOCK) / T_SKID), d = D_STOP * (1 - Math.pow(1 - u, 1.5)), c = Math.cos(LOCK.yaw), sn = -Math.sin(LOCK.yaw);
  return { p: [LOCK.p[0] + c * d, 0, LOCK.p[2] + sn * d], yaw: LOCK.yaw - 0.08 * easeOutCubic(u), hitch: LOCK.hitch + 0.8 * easeOutCubic(u), rot: sRival(T_LOCK) / TR.R, locked: true };
};
const sHero = (t: number) => t < 50 ? V0 * (t - 49.6) - 40 : t < 53.6 ? -36.4 + 16.2 * (1 - Math.pow(1 - (t - 50) / 3.6, 2)) : t < 57.8 ? -20.2 : -20.2 + 75 * easeInOutCubic((t - 57.8) / 5.4);
const heroHP = (t: number): Pose3 => rigOnPath(sHero(t), atH);
const heroLiftHP = (t: number) => (t < 58.6 ? 0 : easeInOutCubic((t - 58.6) / 0.55));
// wheel world points of the rival's trailer tandem (outer side) + tractor drive wheels, for skid marks / smoke
const rivWheels = (P: Pose3): V3[] => [...TL.axle2.flatMap((x) => [1, -1].map((sd) => trailerToWorld(P.p, P.yaw, P.hitch, [x, 0, sd * 1.72]))), ...[0.75, -0.75].flatMap((x) => [1, -1].map((sd) => rigToWorld(P.p, P.yaw, [x, 0, sd * 1.95])))];
const skidTrail = (t: number, k: number, from: number) => { const pts: P2[] = []; for (let tt = from; tt <= t; tt += 0.06) { const w = rivWheels(rivalHP(tt))[k]; pts.push([w[0], w[2]]); } return pts; };
const Hairpin: React.FC<{ t: number; mood: MoodName; heroSwitch?: number; showHero?: boolean; showRival?: boolean; chev?: boolean }> = ({ t, mood, heroSwitch = 0, showHero = true, showRival = true, chev = true }) => {
  const RV = rivalHP(t), HP = heroHP(t), hit = t > T_HIT ? 1 : 0, dentAt = (() => { const b = rigToWorld(rivalHP(T_HIT).p, rivalHP(T_HIT).yaw, [9.6, 0, 1.2]); return Math.atan2(b[0], b[2]) * (RAIL) ; })();
  const railPts = hairpinPts(RAIL, -46, PI * RAIL + 46, 90), railS0 = -46, railDs = (PI * RAIL + 92) / 90;
  return (<>
    <fog attach="fog" args={[mood === "dramatic" ? "#4a2c3a" : "#f0b28a", 120, 620]} />
    <MoodLights mood={mood} />{HDRI}<Sky mood={mood} sun={[0.4, 0.14]} ground="#8a5a44" />
    {/* ledge (road level), inner mountain, abyss + valley far below, far canyon walls */}
    <RockMass p={[0, -45, 0]} s={[RAIL * 2 + 1.6, 90, 0]} kind="cyl" seed={4} flatTop amp={1.4} />
    <RockMass p={[-60, -45, 0]} s={[120, 90, RAIL * 2 + 1.6]} seed={6} flatTop amp={1.4} />
    <RockMass p={[-46, 13, 0]} s={[80, 26, 22]} seed={8} amp={2.0} />
    <RockMass p={[-5, 6, 0]} s={[24, 12, 0]} kind="cyl" seed={14} amp={1.6} />
    <RockMass p={[-110, 40, 0]} s={[60, 90, 70]} seed={15} amp={3} ts={18} />
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, -150, 0]}><planeGeometry args={[1600, 1600]} /><meshToonMaterial color="#b0784e" /></mesh>
    <mesh rotation={[-PI / 2, 0, 0.35]} position={[160, -149.7, 0]}><planeGeometry args={[40, 1600]} /><meshToonMaterial color="#2fa6a0" /></mesh>
    {[[260, -60, -200], [300, -40, 160], [-60, -60, 330], [-40, -60, -330]].map(([x, y, z], i) => <RockMass key={i} p={[x, y, z]} s={[120, 220, 140]} seed={30 + i} amp={3} ts={20} />)}
    <RoadRibbon pts={hairpinPts(RH, -130, PI * RH + 130, 140)} w={16} />
    <Guardrail pts={railPts} every={1} dent={hit ? { at: (dentAt - railS0) / railDs, depth: 1.1 * seg(t, T_HIT, T_HIT + 0.12), w: 2.2 } : undefined} />
    <RoadSign p={[-50, 0, RAIL + 0.4]} yaw={-PI / 2} k="deadman" w={4.6} h={4.6} post={2.6} posts={2} tilt={-0.03} draw={(c, W, Hh) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "#1e1714"; c.lineWidth = 18; c.strokeRect(12, 12, W - 24, Hh - 24);
      c.lineWidth = 30; c.lineCap = "round"; c.beginPath(); c.moveTo(W * 0.32, Hh * 0.62); c.lineTo(W * 0.32, Hh * 0.32); c.arc(W * 0.5, Hh * 0.32, W * 0.18, PI, 0); c.lineTo(W * 0.68, Hh * 0.5); c.stroke(); c.fillStyle = "#1e1714"; c.beginPath(); c.moveTo(W * 0.58, Hh * 0.47); c.lineTo(W * 0.78, Hh * 0.47); c.lineTo(W * 0.68, Hh * 0.6); c.fill();
      c.fillStyle = "#f4f1e6"; c.beginPath(); c.arc(W * 0.2, Hh * 0.2, W * 0.08, 0, 7); c.fill(); c.fillStyle = "#1e1714"; c.beginPath(); c.arc(W * 0.17, Hh * 0.2, W * 0.018, 0, 7); c.arc(W * 0.23, Hh * 0.2, W * 0.018, 0, 7); c.fill();
      c.fillStyle = "#1e1714"; c.fillRect(0, Hh * 0.68, W, Hh * 0.32); sayHi(c, "DEAD MAN'S", W / 2, Hh * 0.77, Hh * 0.1, "#ffd23a"); sayHi(c, "HAIRPIN", W / 2, Hh * 0.9, Hh * 0.12, "#ffd23a"); }} />
    <RoadSign p={[-24, 0, RAIL + 0.4]} yaw={-PI / 2} k="mph15" w={2.4} h={2.8} post={2.4} draw={(c, W, Hh) => { c.fillStyle = "#f4f1e6"; c.fillRect(0, 0, W, Hh); c.strokeStyle = "#1e1714"; c.lineWidth = 12; c.strokeRect(10, 10, W - 20, Hh - 20); sayHi(c, "SPEED", W / 2, Hh * 0.2, Hh * 0.13, "#1e1714"); sayHi(c, "LIMIT", W / 2, Hh * 0.36, Hh * 0.13, "#1e1714"); sayHi(c, "15", W / 2, Hh * 0.68, Hh * 0.36, "#1e1714"); }} />
    {chev && Array.from({ length: 9 }, (_, i) => { const a = 0.25 + i * 0.33; return <RoadSign key={i} p={[Math.sin(a) * (RAIL + 0.6), 0, Math.cos(a) * (RAIL + 0.6)]} yaw={a + PI} k="chevron" w={1.3} h={1.5} post={1.4} draw={(c, W, Hh) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#1e1714"; c.beginPath(); c.moveTo(W * 0.3, Hh * 0.15); c.lineTo(W * 0.72, Hh * 0.5); c.lineTo(W * 0.3, Hh * 0.85); c.lineTo(W * 0.45, Hh * 0.5); c.fill(); }} />; })}
    {/* skid marks + tyre smoke */}
    {t > 50.0 ? [0, 1, 2, 3].map((k) => <SkidMarks key={k} pts={skidTrail(Math.min(t, T_HIT), k, 50.0)} w={0.6} o={0.75} />) : null}
    {t > T_LOCK ? [4, 5, 6, 7].map((k) => <SkidMarks key={"d" + k} pts={skidTrail(Math.min(t, T_HIT), k, T_LOCK)} w={0.5} o={0.8} />) : null}
    {showRival ? <SemiRig p={RV.p} yaw={RV.yaw} hitch={RV.hitch} {...RED} cargo={coils} wheelRot={RV.rot} t={t} windowDown={0} steer={RV.locked ? 0.35 : 0.3 * seg(t, 49.3, 49.9)} /> : null}
    {showRival && t > 50 && t < T_HIT + 1.2 ? rivWheels(RV).slice(0, 4).map((w, i) => <TurbulentFX key={i} p={[w[0], 0.4, w[2]]} t={t + i * 0.3} seed={40 + i} count={10} kind="smoke" size={0.75} color="#ece6e0" o={0.75 * seg(t, 50, 50.6) * (1 - seg(t, T_HIT + 0.3, T_HIT + 1.2))} riseSpeed={1.6} spread={1.2} />) : null}
    {showHero ? <SemiRig p={HP.p} yaw={HP.yaw} hitch={HP.hitch} {...BLUE} lift={heroLiftHP(t)} wheelRot={sHero(t) / TR.R} t={t} switchOn={heroSwitch} steer={HP.hitch * -0.35} /> : null}
  </>);
};

/* =================== S13 44.27 – 45.62  DEAD MAN'S HAIRPIN =================== */
const S13 = ({ t }: Ctx) => {
  const keys: Key[] = [{ t: 44.27, pos: [-61, 3.6, 36.5], look: [-49.6, 5.0, 30.6], fov: 44 }, { t: 45.7, pos: [-60, 3.4, 35.8], look: [-49.6, 5.0, 30.4], fov: 40 }];
  return (<><Cam t={t} keys={keys} far={900} fovKick={[44.83]} /><Hairpin t={t} mood="golden" /></>);
};
/* =================== S14 45.62 – 48.77  top-down: razor-sharp cliffside U-turn =================== */
const S14 = ({ t }: Ctx) => {
  const keys: Key[] = [topDown(45.62, [-16, 0, 0], 165, 46, PI / 2 + 0.1), topDown(48.8, [-6, 0, 0], 140, 46, PI / 2 - 0.04)];
  return (<><Cam t={t} keys={keys} far={900} /><Hairpin t={t} mood="golden" /></>);
};
/* =================== S15 48.77 – 51.04  fixed tandem axles dragging sideways =================== */
const S15 = ({ t }: Ctx) => {
  const P = rivalHP(t);
  const keys = relT([{ t: 48.77, pos: [-11.5, 1.6, 9.5], look: [-15.7, 1.2, 1.0], fov: 52 }, { t: 51.1, pos: [-12.5, 1.2, 8.2], look: [-15.8, 1.0, 1.4], fov: 46 }], P);
  return (<><Cam t={t} keys={keys} far={900} shakes={[[50.0, 0.03], [50.4, 0.03]]} /><Hairpin t={t} mood="dramatic" showHero={false} /></>);
};
/* =================== S16 51.04 – 52.65  like a stuck shopping cart =================== */
const S16 = ({ t, f }: Ctx) => {
  const u = t - 51.04, x = 2.2 * u, side = 0.9 * easeOutCubic(u / 1.6), yaw = 0.15 + 0.55 * easeOutCubic(u / 1.4), RP: V3 = [x - 2.9, 0, -0.6 + side * 0.3];
  const keys: Key[] = [{ t: 51.04, pos: [0.2, 2.6, 8.8], look: [-0.4, 1.5, 0.2], fov: 48 }, { t: 52.7, pos: [2.6, 2.5, 8.6], look: [2.0, 1.5, 0.6], fov: 48 }];
  return (<>
    <Cam t={t} keys={keys} far={600} />
    <fog attach="fog" args={["#ffe2c0", 40, 200]} /><MoodLights mood="officeWarm" />{HDRI}<Sky mood="officeWarm" />
    <PBRSurface tex="textures/asphalt-02" s={[80, 60]} p={[0, 0.0, 0]} look="toon" tile={7} tint="#c9c2ba" />
    <SPlane k="lot-lines" p={[0, 0.02, -4]} rot={[-PI / 2, 0, 0]} s={[30, 8]} px={[600, 160]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = "rgba(255,250,235,.9)"; for (let x = 10; x < W; x += 70) c.fillRect(x, 0, 6, Hh); }} />
    <group position={[0, 0, -22]}><Building p={[0, 0, 0]} s={[40, 10, 10]} color="#f4f1e6" seed={6} lit={0.6} trim="#2f8c5a" /></group>
    <SPlane k="mart" p={[0, 9, -16.9]} s={[16, 3]} px={[640, 120]} draw={(c, W, Hh) => { c.fillStyle = "#2f8c5a"; c.fillRect(0, 0, W, Hh); sayHi(c, "SUPER MART", W / 2, Hh / 2 + 4, 80, "#fff6d8"); }} />
    <RoadSign p={[7, 0, -3.5]} k="cartret" w={2.6} h={1.4} post={2.2} draw={(c, W, Hh) => { c.fillStyle = "#2f6bff"; c.fillRect(0, 0, W, Hh); sayHi(c, "CART RETURN", W / 2, Hh / 2 + 3, Hh * 0.32, "#fff"); }} />
    {[[-6, -6, 0.3], [-3.4, -7, -0.2], [9, -8, 0.6]].map(([cx, cz, cy], i) => <ShoppingCart key={i} p={[cx, 0, cz]} yaw={cy} jam={0} s={0.95} />)}
    <ShoppingCart p={[x, 0, side]} yaw={yaw} jam={1.35 + 0.1 * Math.sin(t * 30)} spin={x / 0.17} />
    <SkidMarks pts={Array.from({ length: 12 }, (_, i) => { const uu = (u * i) / 11; return [1.1 + 2.2 * uu, 0.6 + 0.9 * easeOutCubic(uu / 1.6) + 0.7] as P2; })} w={0.1} o={0.5} />
    <Person p={RP} h={H} look={rival} f={f} action="push" pose={{ mood: "worry", lightDir: -1, walk: x * 3.4, speed: 0.6, sweat: 0.5 }} />
    <TurbulentFX p={[x + 1.1, 0.15, side + 0.7]} t={t} seed={50} count={8} kind="dust" size={0.18} color="#d9cbb5" o={0.6} />
  </>);
};
/* =================== S17 52.65 – 56.30  skidding toward the guardrail =================== */
const S17 = ({ t, f }: Ctx) => {
  const P = rivalHP(t), STOP = rivalHP(T_HIT), bump = rigToWorld(STOP.p, STOP.yaw, [9.6, 0, 0]), dir = Math.atan2(bump[2], bump[0]);
  const cpos: V3 = [Math.cos(dir) * (RAIL + 10.5), 4.4, Math.sin(dir) * (RAIL + 10.5)], look0: V3 = [bump[0] * 0.55, 3.8, bump[2] * 0.55];
  const pk: Key[] = [{ t: 52.65, pos: [cpos[0] + 2, cpos[1] + 1.2, cpos[2] + 4], look: look0, fov: 48 }, { t: 54.6, pos: cpos, look: look0, fov: 48 }, { t: 56.35, pos: [cpos[0] * 0.985, 4.2, cpos[2] * 0.985], look: look0, fov: 44 }];
  const pa = camAt(t, pk), cab = rigToWorld(P.p, P.yaw, [5.5, 3.6, -0.5]), keys: Key[] = [{ t, pos: pa.pos as V3, look: cab, fov: pa.fov }];
  const cp = camPos(t, keys), D = rigToWorld(P.p, P.yaw, rigPerson(-1)), stopped = t > T_HIT;
  return (<><Cam t={t} keys={keys} far={900} shakes={[[T_HIT, 0.1]]} /><Hairpin t={t} mood="dramatic" showHero={false} chev={false} />
    <Person p={D} h={H} look={rival} f={f} action="idle" pose={{ mood: "shock", stance: "sit", seat: SEAT, lightDir: -1, sweat: seg(t, 53.7, 54.2), nerv: t > 53.6 && !stopped ? 0.7 : 0, eyeFx: stopped ? "spiral" : undefined,
      armL: ikFromWorld(cp, D, H, rigToWorld(P.p, P.yaw, rigWheelRim(-1, 1, 0.3)), false), armR: ikFromWorld(cp, D, H, rigToWorld(P.p, P.yaw, rigWheelRim(-1, -1, 0.3)), false), squash: stopped ? 0.06 * Math.exp(-(t - T_HIT) * 6) : 0 }} />
    {t > T_HIT && t < T_HIT + 0.5 ? <GlowS p={[bump[0], 1.0, bump[2]]} r={2.5 * (1 - (t - T_HIT) / 0.5)} color="rgba(255,220,140,1)" o={1} /> : null}
    {t > T_HIT ? <TurbulentFX p={[bump[0], 0.9, bump[2]]} t={t - T_HIT} seed={60} count={14} kind="spark" /> : null}
  </>);
};
/* =================== S18 56.30 – 57.72  switch back UP =================== */
const S18 = ({ t, f }: Ctx) => {
  const P = heroHP(t);
  const keys = rel([{ t: 56.3, pos: [3.2, 4.72, -0.12], look: [4.25, 4.32, -0.2], fov: 42 }, { t: 57.75, pos: [3.0, 4.9, 0.1], look: [4.2, 4.35, -0.35], fov: 50 }], P);
  const cp = camPos(t, keys), on = 1 - easeOutCubic((t - 57.0) / 0.16);
  const D = rigToWorld(P.p, P.yaw, rigPerson(-1)), lever = rigToWorld(P.p, P.yaw, [rigSwitch[0] - 0.12, rigSwitch[1] - 0.06 + (1 - on) * 0.12, rigSwitch[2]]);
  return (<><Cam t={t} keys={keys} far={900} /><Hairpin t={t} mood="officeWarm" heroSwitch={on} />
    <Person p={D} h={H} look={hero} f={f} action="idle" pose={{ mood: t > 57.2 ? "smirk" : "focus", stance: "sit", seat: SEAT, lightDir: -1, armL: ikFromWorld(cp, D, H, lever, false), armR: ikFromWorld(cp, D, H, rigToWorld(P.p, P.yaw, rigWheelRim(-1, 1)), false) }} />
  </>);
};
/* =================== S19 57.72 – end  wheels lift (callback) -> crane up: carving the bend =================== */
const S19 = ({ t, f }: Ctx) => {
  const P = heroHP(t);
  const low = relT([{ t: 57.72, pos: [-8.0, 0.6, 4.6], look: [-11.0, 0.9, 1.7], fov: 50 }, { t: 59.3, pos: [-7.3, 0.55, 5.0], look: [-11.0, 1.1, 1.7], fov: 50 }], P);
  const air: Key[] = [{ t: 59.3, pos: [-20, 22, 60], look: [-10, 0, 10], fov: 50 }, { t: 63.2, pos: [78, 58, 22], look: [8, 0, -6], fov: 50 }];
  const a = camAt(t, low), b = camAt(t, air), k = easeInOutCubic((t - 59.25) / 1.9);
  const keys: Key[] = [{ t, pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)], look: [lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k)], fov: lerp(a.fov ?? 46, b.fov ?? 50, k) }];
  const D = rigToWorld(P.p, P.yaw, rigPerson(-1)), RV = rivalHP(t), RD = rigToWorld(RV.p, RV.yaw, rigPerson(-1));
  return (<><Cam t={t} keys={keys} far={900} /><Hairpin t={t} mood="golden" heroSwitch={0} />
    {t > 59.4 ? <><Person p={D} h={H} look={hero} f={f} action="idle" pose={{ mood: "smile", stance: "sit", seat: SEAT, lightDir: -1 }} /><Person p={RD} h={H} look={rival} f={f} action="talk" pose={{ mood: "sad", stance: "sit", seat: SEAT, lightDir: -1, talking: false, sweat: 0.4 }} /></> : null}
    {t < 59.4 ? <GlowS p={trailerToWorld(P.p, P.yaw, P.hitch, [TL.lift[0] - 0.75, 0.35, 1.8])} r={2.0} color="rgba(255,214,140,1)" o={0.55 * seg(t, 58.9, 59.3)} /> : null}
  </>);
};

/* =================== root =================== */
export const LiftAxle: React.FC = () => {
  setStyleV10();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <BrandFonts>
        <Scene first start={0} end={4.73} bg="#ffb46a" mood="golden">{(c) => <S1 {...c} />}</Scene>
        <Scene start={4.73} end={7.01} trans="whip" bg="#ffb46a" mood="golden">{(c) => <S2 {...c} />}</Scene>
        <Scene start={7.01} end={9.44} bg="#f3dcc0" mood="officeWarm">{(c) => <S3 {...c} />}</Scene>
        <Scene start={9.44} end={10.95} trans="zoom" bg="#ffb46a" mood="golden">{(c) => <S3b {...c} />}</Scene>
        <Scene start={10.95} end={11.87} trans="whip" bg="#f3dcc0" mood="officeWarm">{(c) => <S3 {...c} />}</Scene>
        <Scene start={11.87} end={14.11} trans="zoom" bg="#ffb46a" mood="golden">{(c) => <S4 {...c} />}</Scene>
        <Scene start={14.11} end={16.30} trans="flash" bg="#ffb46a" mood="golden">{(c) => <S5 {...c} />}</Scene>
        <Scene start={16.30} end={18.44} bg="#ffb46a" mood="golden">{(c) => <S5b {...c} />}</Scene>
        <Scene start={18.44} end={21.25} trans="whip" bg="#ffb46a" mood="golden">{(c) => <S6 {...c} />}</Scene>
        <Scene start={21.25} end={24.99} bg="#1c1424" mood="dramatic">{(c) => <S7 {...c} />}</Scene>
        <Scene start={24.99} end={28.76} trans="flash" bg="#1c1424" mood="dramatic">{(c) => <S8 {...c} />}</Scene>
        <Scene start={28.76} end={31.38} trans="whip" bg="#f3dcc0" mood="officeWarm">{(c) => <S9 {...c} />}</Scene>
        <Scene start={31.38} end={34.74} trans="zoom" bg="#1c1424" mood="dramatic">{(c) => <S10 {...c} />}</Scene>
        <Scene start={34.74} end={37.78} bg="#ffb46a" mood="golden">{(c) => <S11a {...c} />}</Scene>
        <Scene start={37.78} end={39.71} trans="ghost" bg="#ffb46a" mood="golden">{(c) => <S11b {...c} />}</Scene>
        <Scene start={39.71} end={41.04} trans="whip" bg="#ffb46a" mood="golden">{(c) => <S12a {...c} />}</Scene>
        <Scene start={41.04} end={44.27} trans="zoom" bg="#f3dcc0" mood="officeWarm">{(c) => <S12 {...c} />}</Scene>
        <Scene start={44.27} end={45.62} trans="whip" bg="#ffb46a" mood="golden">{(c) => <S13 {...c} />}</Scene>
        <Scene start={45.62} end={48.77} trans="zoom" bg="#ffb46a" mood="golden">{(c) => <S14 {...c} />}</Scene>
        <Scene start={48.77} end={51.04} bg="#1c1424" mood="dramatic">{(c) => <S15 {...c} />}</Scene>
        <Scene start={51.04} end={52.65} trans="iris" bg="#f3dcc0" mood="officeWarm">{(c) => <S16 {...c} />}</Scene>
        <Scene start={52.65} end={56.30} trans="whip" bg="#1c1424" mood="dramatic">{(c) => <S17 {...c} />}</Scene>
        <Scene start={56.30} end={57.72} trans="whip" bg="#f3dcc0" mood="officeWarm">{(c) => <S18 {...c} />}</Scene>
        <Scene start={57.72} end={63.1} trans="flash" bg="#ffb46a" mood="golden">{(c) => <S19 {...c} />}</Scene>
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
void Box; void LIFT1;
