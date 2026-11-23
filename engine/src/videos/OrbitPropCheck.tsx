// orbit-ai reference stills for the space + energy kit (style/extra3.tsx). OrbitProps frames:
// 0 launch pad (Rocket fairing open + payload racks, LaunchTower, Plume), 1 OrbitalDC over Earth, 2 data-hall props (ServerRack, PowerStrip, Socket, Gpu, Phone),
// 3 energy props (CoolingTower, FenceMesh, FlipSign, Lever, PriceTag), 4 astronaut helmet puppet + landing booster.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Surface } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, MoodLights, MoodSky, MoodGrade, MOODS, V3 } from "../style/kit";
import { Cam } from "../style/extra";
import { Rocket, Plume, LaunchTower, OrbitalDC, Planet, StarDome, SunDisc, SpaceLights, ServerRack, PowerStrip, Socket, Gpu, Phone, CoolingTower, FenceMesh, FlipSign, Lever, PriceTag, Cable, Beam } from "../style/extra3";
import { BrandFonts } from "../style/logos";

export const astronaut: Look = { skin: "", body: "#f4f6fb", outfit: "jumpsuit", belt: "#8a93a6", hair: "short", hairColor: "#3a2a20", helmet: "#c9ced8", badge: "#2f6bff" };
const Shell: React.FC<{ bg: string; children: React.ReactNode; mood?: keyof typeof MOODS; t: number }> = ({ bg, children, mood, t }) => (
  <AbsoluteFill style={{ background: bg, filter: "saturate(1.32) contrast(1.07) brightness(1.02)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}><color attach="background" args={[bg]} />{children}</ThreeCanvas>
    {mood ? <MoodGrade mood={mood} t={t} /> : null}
  </AbsoluteFill>
);
const P0: React.FC<{ t: number; f: number }> = ({ t }) => (<>
  <Cam t={t} keys={[{ t: 0, pos: [9, 6, 22], look: [0, 8, 0], fov: 50 }]} />
  <MoodLights mood="golden" /><MoodSky mood="golden" p={[0, 20, -80]} s={[220, 90]} />
  <Surface p={[0, 0, 0]} s={[80, 80]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#9a958c" b="#8e8980" unit={3} />
  <Rocket p={[0, 0, 0]} fairing={0.7} t={t} label="ORBIT-1" payload={<>{[-0.35, 0.35].map((x) => <ServerRack key={x} p={[x, 0.1, 0]} w={0.6} h={1.8} d={0.6} t={t} seed={x > 0 ? 2 : 3} />)}</>} />
  <LaunchTower p={[-3.2, 0, 0]} h={17} arm={0.3} />
  <Rocket p={[7, 0, -4]} kind="glenn" t={t} />
  <Plume p={[0, 0, 0]} t={t} t0={-0.8} />
</>);
const P1: React.FC<{ t: number; f: number }> = ({ t, f }) => (<>
  <Cam t={t} keys={[{ t: 0, pos: [10, 12, 30], look: [0, -8, 0], fov: 50 }]} />
  <SpaceLights sun={[-10, 8, 6]} /><StarDome />
  <SunDisc p={[-60, 40, -80]} r={5} />
  <Planet p={[0, -40, -14]} r={28} rotY={t * 0.02} nightRot={1.2} />
  <OrbitalDC t={t} heat={0.8} flow={1} />
  <Beam a={[0, -5, 0]} b={[0, -30, 0]} t={t} />
  <Person p={[3.2, 1.6, 2.5]} h={2.2} look={astronaut} f={f} shadow={false} pose={{ mood: "beam", arms: "up", armK: 0.5, lightDir: -1 }} />
</>);
const P2: React.FC<{ t: number; f: number }> = ({ t }) => (<>
  <Cam t={t} keys={[{ t: 0, pos: [0.8, 3.0, 8.5], look: [0, 1.6, 0], fov: 50 }]} />
  <MoodLights mood="dramatic" />
  <Surface p={[0, 0, 0]} s={[30, 30]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#3a4050" b="#343a48" unit={1.2} />
  {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, i) => <ServerRack key={x} p={[x, 0, -2.5]} t={t} seed={i + 1} on={i < 3 ? 1 : 0} hot={i === 2 ? 0.8 : 0} />)}
  <PowerStrip p={[-1, 0, 1.2]} t={t} />
  <Socket p={[2.6, 1.5, -1.9]} tag="FULL" />
  <Gpu p={[1.4, 2.2, 1.4]} t={t} glow={1} rot={[0, -0.3, 0]} />
  <Phone p={[2.6, 1.0, 2.5]} t={t} t0={-0.2} q="Is orbit cheaper?" a="Yes: solar power never sets up there, and heat radiates away." rot={[0, -0.4, 0]} s={1.1} />
  <Cable pts={[[1.4, 2.7, 1.4], [1.4, 3.6, 0.6], [-1, 3.2, -1], [-4, 0.2, -1]]} r={0.09} t={t} pulses={6} />
</>);
const P3: React.FC<{ t: number; f: number }> = ({ t }) => (<>
  <Cam t={t} keys={[{ t: 0, pos: [2, 3.5, 13], look: [0, 3.2, 0], fov: 50 }]} />
  <MoodLights mood="golden" /><MoodSky mood="golden" p={[0, 20, -80]} s={[220, 90]} />
  <Surface p={[0, 0, 0]} s={[80, 80]} rot={[-Math.PI / 2, 0, 0]} kind="plain" a="#8a7a5a" b="#8a7a5a" />
  <CoolingTower p={[-4, 0, -14]} R={3.4} H={10} t={t} steam={1} />
  <CoolingTower p={[5, 0, -18]} R={3.4} H={10} t={t + 1} steam={0.6} rust={0.4} />
  <FenceMesh p={[0, 0, 2]} w={10} />
  <FlipSign p={[0, 2.6, 2.05]} front="CLOSED" back="OPEN" flip={0.15} />
  <Lever p={[3, 0, 0]} k={0.6} />
  <PriceTag p={[-2.8, 4.5, 0]} from="$$$$$" to="$" slash={0.7} stamp={0.8} />
</>);
const P4: React.FC<{ t: number; f: number }> = ({ t, f }) => (<>
  <Cam t={t} keys={[{ t: 0, pos: [0, 4, 15], look: [0, 4.5, 0], fov: 50 }]} />
  <MoodLights mood="officeWarm" /><MoodSky mood="officeWarm" p={[0, 20, -80]} s={[220, 90]} />
  <Surface p={[0, 0, 0]} s={[80, 80]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#9a958c" b="#8e8980" unit={3} />
  <Rocket p={[2.5, 0, -3]} stage="booster" legs={1} fins={1} thrust={0.5} t={t} soot={0.6} />
  <Person p={[-1.6, 0, 1]} look={astronaut} f={f} pose={{ mood: "smile", arms: "up", armK: 0.4 }} />
  <Box p={[0, -0.05, 0]} s={[0.1, 0.1, 0.1]} color="#fff" />
</>);
export const OrbitProps: React.FC = () => {
  const f = useCurrentFrame(), t = 1.2 + f * 0.37; const A = [P0, P1, P2, P3, P4][f] ?? P0; void ([] as V3[]);
  return <BrandFonts><Shell bg={f === 1 ? "#03040e" : "#9fc4ff"} mood={f === 1 ? undefined : f === 2 ? "dramatic" : f === 4 ? "officeWarm" : "golden"} t={t}><A t={t} f={f * 11} /></Shell></BrandFonts>;
};
