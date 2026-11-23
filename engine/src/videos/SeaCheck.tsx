// v8.1 sea-kit check stills: 0 storm exterior, 1 cross-section (port flooded, listing), 2 bridge devices + crew looks
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Look, setPuppetStyle } from "../style/puppet";
import { Person, MoodLights, MoodGrade, MoodSky, MOODS, MoodName, Rain } from "../style/kit";
import { Cam } from "../style/extra";
import { Sea, SeaCut, Ship, Clinometer, BigLever, DamageBoard, Helm, Telegraph, ValveWheel, WaterJet, Rock, Bubbles, Bolt, Lifeboat, Waves, FERRY } from "../style/sea";
import { Surface } from "../style/toon";

export const captain: Look = { skin: "", body: "#1c2a4a", outfit: "reefer", shirt: "#ffffff", tie: "#15151d", hat: "#f7f7f2", hatStyle: "peaked", hatBand: "#15151d", hatBraid: "#f1c24a", hair: "grey", beard: "#e9e9ee", beardStyle: "full", rankStripes: 4 };
export const officer: Look = { skin: "", body: "#ffc928", outfit: "slicker", hair: "short", hairColor: "#3b2416", torso: "bean" };
export const crewVest: Look = { skin: "", body: "#2f4f8a", outfit: "sweater", hair: "short", hairColor: "#1a1010", lifevest: "#ff6a1a" };

const Shot: React.FC<{ bg: string; mood: MoodName; t: number; children: React.ReactNode }> = ({ bg, mood, t, children }) => (
  <AbsoluteFill style={{ background: bg, filter: "saturate(1.32) contrast(1.07) brightness(1.02)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}><color attach="background" args={[bg]} />{children}</ThreeCanvas>
    <MoodGrade mood={mood} t={t} />
  </AbsoluteFill>
);
const STORM: Waves = { amp: 1.6, len: 26, speed: 1.1 };
export const SeaCheck: React.FC = () => {
  setPuppetStyle("v8"); const f = useCurrentFrame(), t = 1.3;
  if (f === 0) return (<Shot bg="#3d4a63" mood="stormRain" t={t}>
    <Cam t={t} keys={[{ t: 0, pos: [-38, 14, 95], look: [0, 6, 0], fov: 50 }]} />
    <MoodLights mood="stormRain" /><MoodSky mood="stormRain" p={[0, 20, -160]} s={[500, 160]} /><fog attach="fog" args={["#3d4a63", 80, 260]} />
    <Sea t={t} W={STORM} x={[-200, 200]} z={[-200, 140]} focus={[0, 40]} deep="#1a3a5e" crest="#4a7aa8" />
    <Ship p={[0, 0, 0]} roll={0.12} t={t} lit={0.6} />
    <Bolt p={[40, 40, -150]} s={[14, 60]} />
    <Rain t={t} c={[-20, 0, 60]} area={[60, 50, 40]} sheets={3} o={0.4} scale={2} />
  </Shot>);
  if (f === 1) return (<Shot bg="#f3dcc0" mood="officeWarm" t={t}>
    <Cam t={t} keys={[{ t: 0, pos: [0, 4, 62], look: [0, 1, 0], fov: 46 }]} />
    <MoodLights mood="officeWarm" /><MoodSky mood="officeWarm" p={[0, 20, -160]} s={[500, 160]} />
    <Sea t={t} W={{ amp: 0.4, len: 20 }} x={[-150, 150]} z={[-200, 0]} focus={[0, -5]} />
    <SeaCut t={t} W={{ amp: 0.4, len: 20 }} x={[-30, 30]} zf={0.05} depth={24} />
    <Ship p={[0, 0, 0]} roll={0.25} sink={0.8} t={t} cut={0} fill={{ port: 0.7 }} breach />
    <WaterJet p={[-10.2, -1.6, 0.4]} dir={[1, 0.15, 0]} len={4} t={t} r={0.4} />
    <Bubbles t={t} c={[-14, -14, 1]} area={[4, 12, 1]} />
    <Rock p={[-16, -18, -4]} s={[6, 8, 6]} />
  </Shot>);
  return (<Shot bg="#1c1424" mood="dramatic" t={t}>
    <Cam t={t} keys={[{ t: 0, pos: [0, 3.2, 11], look: [0, 2.6, 0], fov: 50 }]} />
    <MoodLights mood="dramatic" />
    <Surface p={[0, 4.5, -2]} s={[16, 9]} kind="plain" a="#3a4256" b="#3a4256" />
    <Surface p={[0, 0, 2]} s={[16, 10]} rot={[-Math.PI / 2, 0, 0]} kind="plank" a="#6a4a32" b="#5e4028" />
    <Clinometer p={[-3.2, 5.0, -1.9]} list={18} />
    <BigLever p={[3.2, 4.2, -1.8]} k={0.3} cover={1} lamp={1} />
    <DamageBoard p={[0.2, 5.2, -1.9]} port={1} stbd={0} t={t} />
    <Helm p={[-1.2, 2.0, 1.5]} />
    <Telegraph p={[1.6, 0, 1.2]} />
    <ValveWheel p={[4.6, 1.2, -1.8]} />
    <Person p={[-3.2, 0, 0.4]} look={captain} f={20} pose={{ mood: "deadpan", lightDir: -1, talking: true }} />
    <Person p={[0.2, 0, 0.8]} look={officer} f={20} pose={{ mood: "shock", lightDir: -1, arms: "head", sweat: 0.8 }} />
    <Person p={[3.4, 0, 0.6]} look={crewVest} f={20} pose={{ mood: "worry", lightDir: -1 }} />
    <Lifeboat p={[0, 0, 5]} rot={[0, 0.6, 0]} s={0.6} />
  </Shot>);
};
