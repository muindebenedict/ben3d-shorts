// v10.1 harbour kit check stills (style/harbor.tsx). HarborCheck frame = view:
// 0 boat 3/4 at sea + skipper through the windshield, 1 bow-on water-level hook framing, 2 wheelhouse interior (radio + mug macro),
// 3 starboard side-window throttle shot, 4 harbour set (quay, pier, siren, lighthouse, breakwater, GLB boat), 5 tsunami wall from the quay,
// 6 ocean cut-away explainer (deep plain -> shelf -> coast).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Look } from "../style/puppet";
import { Person, PERSON_H, V3, MOODS, MoodName, MoodLights, MoodSky, MoodGrade, ikFromWorld, setStyleV10, ModelGLB } from "../style/kit";
import { Cam, Key, camAt } from "../style/extra";
import { Cloud } from "../style/extra2";
import { Sea, WaterCut, swell, bowWaves } from "../style/ships";
import { FishingBoat, BOATP, boatToWorld, rideSea, Wake, BowSpray, TsunamiWall, SirenTower, SoundRings, TsunamiSign, Lighthouse, Quay, Pier, Breakwater, Bollard, FishCrate, NetPile, Buoy, Gull, HarborOffice, HandRadio, RopeCoil, SeabedSection, SECTION, seabedY } from "../style/harbor";
import { BrandFonts } from "../style/logos";

/* ------------------------------ cast (reusable v10.1 fishermen) ------------------------------ */
// skipper: red knit beanie, full brown beard, navy sweater under yellow oilskin bib overalls
export const skipper: Look = { skin: "", body: "#24345e", outfit: "overalls", over: "#ffc21a", trim: "#e0a10f", hair: "short", hairColor: "#5a3418", beard: "#6b3d1e", beardStyle: "full", hat: "#d8342c", hatStyle: "beanie", hatBand: "#b8261f", shoe: "#2a1a12", torso: "bean" };
// dock fisherman: grey hair + moustache, blue cap, plaid shirt under green bib overalls
export const dockHand: Look = { skin: "", body: "#c8402e", outfit: "overalls", over: "#3f7a4a", pattern: "plaid", patternColor: "#2a1a12", hair: "grey", hairColor: "#d8d8d8", mustache: "#e4e4e4", hat: "#2f5aa8", hatStyle: "cap", shoe: "#2a1a12", bodyScale: 1.06 };
// other skippers racing to shore
export const captainOrange: Look = { skin: "", body: "#8d929c", outfit: "hivis", over: "#ff7a1a", hair: "afro", hairColor: "#2a1a12", shoe: "#2a1a12" };
export const captainCap: Look = { skin: "", body: "#f4f4f2", outfit: "vest", hair: "short", hairColor: "#2a1a12", hat: "#e5233a", hatStyle: "cap", beard: "#2a1a12", beardStyle: "stubble", shoe: "#2a1a12" };

const H = PERSON_H, PI = Math.PI;
const View: React.FC<{ mood: MoodName; bg: string; children: React.ReactNode; t: number }> = ({ mood, bg, children, t }) => (
  <AbsoluteFill style={{ background: bg }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 4, 20], near: 0.1, far: 600 }} gl={{ antialias: true }}>
      <color attach="background" args={[bg]} />{children}
    </ThreeCanvas>
    <MoodGrade mood={mood} t={t} strength={0.8} />
  </AbsoluteFill>
);
const OpenSea: React.FC<{ t: number; mood: MoodName; fn: (x: number, z: number) => number; flow?: number; color?: string }> = ({ t, mood, fn, flow = 6, color = "#2b8fb5" }) => (<>
  <fog attach="fog" args={[MOODS[mood].bg, 90, 360]} />
  <MoodLights mood={mood} />
  <MoodSky mood={mood} p={[0, 40, -300]} s={[900, 320]} body={[0.62, 0.4]} />
  {[[-80, 46, -280, 5], [70, 52, -290, 6], [170, 40, -270, 4]].map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} color={mood === "stormRain" ? "#8a96ac" : "#ffe4c8"} />)}
  <Sea x={[-70, 70]} z={[-70, 50]} nx={120} nz={100} fn={fn} t={t} flow={flow} color={color} floor={-16} />
</>);

export const HarborCheck: React.FC = () => {
  setStyleV10();
  const f = useCurrentFrame(), t = 2 + f * 0.37;
  const view = f % 9;
  if (view <= 3) {
    // boat at the origin heading +x
    const speed = view === 1 ? 1 : 0.4;
    const fn = (x: number, z: number) => swell(x, z, t, view === 1 ? 0.35 : 0.2) + bowWaves(x - 9.2, z, { s: 0.32, kb: speed, t });
    const b = rideSea(fn, 0, 0, 0);
    const mood: MoodName = view === 1 ? "stormRain" : view === 0 ? "golden" : "officeWarm";
    const keys: Key[] = view === 0 ? [{ t: 0, pos: [24, 7.5, 17], look: [2, 3.6, 0], fov: 42 }]
      : view === 1 ? [{ t: 0, pos: [21, 2.2, 1.2], look: [4, 3.9, 0.6], fov: 46 }]
      : view === 2 ? [{ t: 0, pos: boatToWorld(b, [5.35, 4.25, -1.75]), look: boatToWorld(b, [3.6, 3.55, 0.4]), fov: 56 }]
      : [{ t: 0, pos: boatToWorld(b, [4.35, 4.15, 6.2]), look: boatToWorld(b, [4.1, 3.6, 0.9]), fov: 44 }];
    const cp = camAt(t, keys).pos as V3;
    const P = boatToWorld(b, BOATP.helm), flip = view === 3 ? false : false;
    const thr = view === 3 ? 0.85 : 0.2;
    const armR = ikFromWorld(cp, P, H, boatToWorld(b, view === 3 ? BOATP.throttleKnob(thr) : BOATP.wheelGrip(1)), flip);
    const armL = ikFromWorld(cp, P, H, boatToWorld(b, BOATP.wheelGrip(-1)), flip);
    return (<View mood={mood} bg={MOODS[mood].bg} t={t}>
      <Cam t={t} keys={keys} />
      <OpenSea t={t} mood={mood} fn={fn} flow={view === 1 ? 14 : 4} color={view === 1 ? "#2f6f8f" : "#2b8fb5"} />
      <FishingBoat p={b.p} yaw={b.yaw} pitch={b.pitch} roll={b.roll} t={t} throttle={thr} rpm={view === 3 ? 0.95 : 0.3} depth={view === 1 ? 180 : 14} radioOn={view === 2 ? 1 : 0} level={[b.pitch, b.roll]} flag="#2f6bff" />
      <Person p={P} h={H} look={skipper} f={f * 11} action="idle" pose={{ mood: view === 1 ? "focus" : "smirk", lightDir: MOODS[mood].lightDir, armR, armL, armRK: 1, armLK: 1, flip }} shadow={false} />
      <Wake b={b} t={t} speed={view === 1 ? 14 : 4} fn={fn} k={view === 1 ? 1 : 0.5} />
      <BowSpray b={b} t={t} k={view === 1 ? 1 : 0.3} />
    </View>);
  }
  if (view === 4) {
    const keys: Key[] = [{ t: 0, pos: [-14, 9, 30], look: [2, 3, -10], fov: 52 }];
    const fn = (x: number, z: number) => swell(x, z, t, 0.08);
    return (<View mood="golden" bg={MOODS.golden.bg} t={t}>
      <Cam t={t} keys={keys} />
      <fog attach="fog" args={[MOODS.golden.bg, 90, 380]} />
      <MoodLights mood="golden" />
      <MoodSky mood="golden" p={[0, 40, -320]} s={[900, 320]} body={[0.4, 0.38]} />
      <Sea x={[-90, 90]} z={[-120, 0]} nx={90} nz={60} fn={fn} t={t} flow={1} color="#2b8fb5" floor={-10} />
      <Quay p={[0, 0, 0]} w={160} d={30} top={2.4} />
      <Pier p={[6, 0, 0]} len={26} w={4.2} top={2.3} />
      <Breakwater a={[-90, -46]} b={[-8, -46]} top={3.4} />
      <Breakwater a={[8, -46]} b={[90, -46]} top={3.4} seed={3} />
      <Lighthouse p={[10, 3.4, -46]} h={24} t={t} />
      <SirenTower p={[-6, 2.4, 6]} t={t} on={1} h={12} />
      <SoundRings p={[-6, 15.2, 6.2]} t={t} r={6} />
      <TsunamiSign p={[-10, 2.4, 3]} rot={[0, 0.3, 0]} />
      <HarborOffice p={[-22, 2.4, 10]} />
      <ModelGLB src="models/stylized-fishing-boat.glb" p={[-6, -0.3, -14]} yaw={0.4} fit={{ length: 18 }} />
      <ModelGLB src="models/stylized-fishing-boat.glb" p={[18, -0.3, -10]} yaw={-0.9} fit={{ length: 16 }} />
      <FishingBoat p={[0.5, 0, -20]} yaw={PI / 2} t={t} hull="#f4f1e8" band="#2f8a4a" name="SEA LARK" simple />
      <FishCrate p={[4.2, 2.3, -6]} color="#2f6bff" /><FishCrate p={[4.0, 2.9, -6.1]} color="#e5483f" rotY={0.3} />
      <NetPile p={[7.6, 2.3, -10]} /><RopeCoil p={[4.6, 2.32, -14]} /><Bollard p={[7.8, 2.3, -3]} />
      <Buoy p={[-12, 0, -30]} t={t} color="#2fae5a" light /><Buoy p={[14, 0, -34]} t={t} />
      {[0, 1, 2].map((i) => <Gull key={i} p={[-4 + i * 6, 14 + i, -8 - i * 4]} flap={t * 9 + i} yaw={0.4 * i} s={1.4} />)}
      <Person p={[6, 2.3, -16]} h={H} look={dockHand} f={f * 11} action="talk" pose={{ mood: "angry", lightDir: -1, talking: true, armR: [0.18, 0.62], armRK: 1 }} />
      <HandRadio p={[6 + 0.18 * H * 0.98, 2.3 + 0.62 * H, -15.9]} s={1} />
    </View>);
  }
  if (view === 7 || view === 8) {
    const keys: Key[] = view === 7 ? [{ t: 0, pos: [90, 14, 10], look: [0, 14, -10], fov: 40 }] : [{ t: 0, pos: [14, 6, 16], look: [0, 3, 0], fov: 45 }];
    return (<View mood="officeWarm" bg="#cfe9ff" t={t}>
      <Cam t={t} keys={keys} />
      <MoodLights mood="officeWarm" />
      {view === 7 ? <TsunamiWall z={-10} H={29} c={0.85} t={t} x={[-40, 40]} /> : <><Sea x={[-40, 40]} z={[-40, 40]} nx={40} nz={40} fn={(x, z) => swell(x, z, t, 0.1)} t={t} color="#2b8fb5" floor={-10} /><ModelGLB src="models/stylized-fishing-boat.glb" p={[0, -0.4, 0]} yaw={0} fit={{ length: 18 }} hide={/^Water$/} opaque toon /></>}
    </View>);
  }
  if (view === 5) {
    const keys: Key[] = [{ t: 0, pos: [3, 4.5, 26], look: [0, 18, -20], fov: 62 }];
    return (<View mood="stormRain" bg={MOODS.stormRain.bg} t={t}>
      <Cam t={t} keys={keys} />
      <fog attach="fog" args={[MOODS.stormRain.bg, 90, 380]} />
      <MoodLights mood="stormRain" />
      <MoodSky mood="stormRain" p={[0, 60, -320]} s={[900, 360]} />
      <Sea x={[-90, 90]} z={[-120, 10]} nx={60} nz={40} fn={(x, z) => swell(x, z, t, 0.3)} t={t} flow={2} color="#2f6f8f" floor={-10} />
      <TsunamiWall z={-14} H={29} c={0.85} t={t} />
      <Quay p={[0, 0, 10]} w={160} d={30} top={2.4} />
      <Lighthouse p={[-14, 3.4, -30]} h={24} t={t} />
      <SirenTower p={[8, 2.4, 14]} t={t} on={1} h={12} />
    </View>);
  }
  // 6: ocean cut-away explainer
  const X = -60 + f * 0, fn = (x: number) => { const d = x - X; return 0.9 * Math.exp(-Math.pow(d / 16, 2)); };
  const sfn = (x: number, z: number) => fn(x) + swell(x, z, t, 0.04);
  const keys: Key[] = [{ t: 0, pos: [-40, -8, 70], look: [-40, -14, 0], fov: 50 }];
  return (<View mood="officeWarm" bg="#cfe9ff" t={t}>
    <Cam t={t} keys={keys} />
    <MoodLights mood="officeWarm" />
    <MoodSky mood="officeWarm" p={[0, 30, -200]} s={[900, 260]} />
    <Sea x={[SECTION.x0, SECTION.coast + 10]} z={[-60, SECTION.z]} nx={220} nz={20} fn={sfn} t={t} flow={1} color="#2b8fb5" floor={false} cut />
    <WaterCut z={SECTION.z} x={[SECTION.x0, SECTION.coast + 10]} yb={-60} fn={sfn} n={260} />
    <SeabedSection />
    <FishingBoat p={[X, fn(X) + 0.2, -2]} t={t} s={1} simple />
    {void seabedY}
  </View>);
};
export const HarborCheckFrames = 9;
