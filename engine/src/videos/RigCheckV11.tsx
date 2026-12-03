// v11 reference stills for style/rigs.tsx (frame = sheet): 0 hero rig 3/4 front (lift axles raised) · 1 rival rig + steel coils (flatbed)
// 2 lift axles down, low side macro · 3 cab interior + SwitchPanel + driver · 4 bridge aerial over the canyon · 5 hairpin top-down · 6 shopping cart
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Look } from "../style/puppet";
import { Person, PERSON_H, V3, MoodLights, MoodSky, MOODS, MoodGrade, setStyleV10, ikFromWorld, seatFrac } from "../style/kit";
import { Cam } from "../style/extra";
import { SemiRig, SteelCoil, SuspensionBridge, RockMass, RoadRibbon, Guardrail, RoadSign, ShoppingCart, hairpinPts, rigOnPath, hairpinAt, TR, rigPerson, rigSwitch, rigToWorld, BR } from "../style/rigs";
import { BrandFonts } from "../style/logos";

export const hero11: Look = { skin: "", body: "#3a6ab0", outfit: "shirt", pattern: "tartan", patternColor: "#1d2b55", hair: "short", hairColor: "#5a3a22", beard: "#5a3a22", beardStyle: "short", hat: "#2f6bff", hatStyle: "cap", shoe: "#2a1a12" };
export const rival11: Look = { skin: "", body: "#2b2d36", outfit: "leather", shirt: "#e5233a", hair: "slick", hairColor: "#1b1b2a", mustache: "#1b1b2a", glasses: "shades", bodyScale: 1.15, shoe: "#1b1b2a" };
const H = PERSON_H;
const Ground: React.FC<{ s?: number; c?: string }> = ({ s = 300, c = "#d9a066" }) => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><planeGeometry args={[s, s]} /><meshToonMaterial color={c} /></mesh>;
const coils = <>{[0, 1, 2].map((i) => <SteelCoil key={i} p={[-3.4 - i * 5.6, 0, 0]} />)}</>;

const Sheet: React.FC<{ n: number; t: number; f: number }> = ({ n, t, f }) => {
  if (n === 0) return (<><Cam t={t} keys={[{ t: 0, pos: [16, 5, 14], look: [4, 3.2, 0], fov: 46 }]} /><MoodLights mood="golden" /><MoodSky mood="golden" p={[-60, 20, -120]} s={[400, 160]} /><Ground />
    <SemiRig p={[0, 0, 0]} liftAxles={2} lift={1} door="BLUE MESA" /></>);
  if (n === 1) return (<><Cam t={t} keys={[{ t: 0, pos: [20, 7, -20], look: [-4, 3, 0], fov: 46 }]} /><MoodLights mood="golden" /><MoodSky mood="golden" p={[-60, 20, 120]} s={[400, 160]} /><Ground />
    <SemiRig p={[0, 0, 0]} color="#d8262f" accent="#ffd23a" trailer="flatbed" driveAxles={2} trailerAxles={2} cargo={coils} door="RED HAWK" /></>);
  if (n === 2) return (<><Cam t={t} keys={[{ t: 0, pos: [-5.5, 1.2, 9], look: [-11.5, 1.6, 1.7], fov: 46 }]} /><MoodLights mood="dramatic" /><Ground c="#55565d" />
    <SemiRig p={[0, 0, 0]} liftAxles={2} lift={0} /></>);
  if (n === 3) { const cam = rigToWorld([0, 0, 0], 0, [4.75, 4.95, 0.9]), look = rigToWorld([0, 0, 0], 0, [3.0, 4.45, -1.05]); const P = rigPerson(-1);
    return (<><Cam t={t} keys={[{ t: 0, pos: cam, look, fov: 52 }]} /><MoodLights mood="officeWarm" /><Ground />
      <SemiRig p={[0, 0, 0]} liftAxles={2} lift={1} switchOn={0.3} t={t} />
      <Person p={P} h={H} look={hero11} f={f} action="idle" pose={{ mood: "smirk", stance: "sit", seat: seatFrac(TR.seatTop - TR.floor), lightDir: -1, armR: ikFromWorld(cam, P, H, rigSwitch, false) }} /></>); }
  if (n === 4) return (<><Cam t={t} keys={[{ t: 0, pos: [-110, 40, 60], look: [0, -10, 0], fov: 50 }]} /><MoodLights mood="golden" /><MoodSky mood="golden" p={[120, 10, -60]} s={[500, 200]} />
    <fog attach="fog" args={["#f2b78a", 80, 200]} />
    <SuspensionBridge t={t} />
    <RockMass p={[-100, -28, 0]} s={[72, 56, 260]} seed={2} />
    <RockMass p={[100, -28, 0]} s={[72, 56, 260]} seed={5} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -55, 0]}><planeGeometry args={[140, 400]} /><meshToonMaterial color="#3aa6a0" /></mesh>
    <RoadRibbon pts={[[-160, 0], [-64, 0]]} w={14} /><RoadRibbon pts={[[64, 0], [160, 0]]} w={14} />
    <SemiRig p={[-20, 0, 2.6]} color="#d8262f" accent="#ffd23a" trailer="flatbed" driveAxles={2} trailerAxles={2} cargo={coils} /></>);
  if (n === 5) { const R = 22, rp = rigOnPath(18, (s) => hairpinAt(s, R)); return (<><Cam t={t} keys={[{ t: 0, pos: [8, 120, 0.01], look: [8, 0, 0], fov: 40, up: [0, 0, -1] }]} /><MoodLights mood="golden" />
    <RockMass p={[8, -40, 0]} s={[64, 80, 0]} kind="cyl" seed={4} flatTop />
    <RockMass p={[-40, -40, 0]} s={[100, 80, 60]} seed={6} flatTop />
    <RockMass p={[-20, 10, 0]} s={[60, 22, 28]} seed={8} />
    <RoadRibbon pts={hairpinPts(R, -60, Math.PI * R + 60)} w={12} />
    <Guardrail pts={hairpinPts(R + 6.6, -20, Math.PI * (R + 6.6) + 20, 70)} />
    <SemiRig p={rp.p} yaw={rp.yaw} hitch={rp.hitch} liftAxles={2} lift={1} /></>); }
  return (<><Cam t={t} keys={[{ t: 0, pos: [5, 5, 7], look: [0, 1.4, 0], fov: 48 }]} /><MoodLights mood="officeWarm" /><Ground c="#5a5b62" /><ShoppingCart p={[0, 0, 0]} yaw={0.4} />
    <Person p={[-2.6, 0, -0.9]} h={H} look={rival11} f={f} action="push" pose={{ mood: "worry", lightDir: -1 }} /></>);
};
export const RigCheckV11: React.FC = () => {
  setStyleV10(); const f = useCurrentFrame(), t = f / 30, bg = MOODS.golden.bg;
  return (<AbsoluteFill style={{ background: bg }}><BrandFonts>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}><color attach="background" args={[bg]} /><Sheet n={f} t={t} f={f} /></ThreeCanvas>
    <MoodGrade mood="golden" t={t} strength={0.6} />
  </BrandFonts></AbsoluteFill>);
};
void BR; void RoadSign;
