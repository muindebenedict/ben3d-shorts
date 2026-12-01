// v10 motion verification clip (540x960, 90 frames): the living kinematic rig + motion.ts physics.
// Left: mechanic in action "weld" (torso lean +11°, knee bend 14°, 5.5 Hz shoulder micro-recoil with -0.25x torso counter-recoil,
//       3-frame delayed head bob, hair/hat lag) + TurbulentFX sparks at the torch tip.
// Right: captain in action "slam" (anticipationStrike: wind-up -14°, quartic strike, curved overhead arm arc, scaleY 0.86 squash,
//        damped follow-through) slamming a brick on a desk: camera shake (cameraShake) + dust, hat and head trail the body.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, RBox } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, PERSON_H, V3, MoodLights, ikFromWorld, setStyleV10, slamPropIK, STRIKE_IMPACT_U, easeInOutCubic } from "../style/kit";
import { Cam, Key, camAt, FaceGroup, hand } from "../style/extra";
import { GlowS, Poof, HandGrip, TurbulentFX } from "../style/extra2";
import { Pegboard } from "../style/props";
import { Rod } from "../style/vehicles";
import { Brick } from "../style/ships";
import { BrandFonts } from "../style/logos";

const mechanic: Look = { skin: "", body: "#f2ead8", outfit: "overalls", over: "#3f63a8", pattern: "tartan", patternColor: "#b8402e", hair: "spiky", hairColor: "#6b3a1e", glasses: "shades" };
const captain: Look = { skin: "", body: "#1d2b55", outfit: "uniform", hair: "grey", hairColor: "#dcdcdc", mustache: "#e9e9e9", hat: "#f6f6f2", hatStyle: "peaked", hatBand: "#1d2b55", badge: "#ffc23a", belt: "#15151c", torso: "bean", bodyScale: 1.08 };
const H = PERSON_H, MECH: V3 = [-1.25, 0, 0], CAPT: V3 = [0.95, 0, 0];
const SLAMS = [0.25, 1.65], DUR = 1.1; // two slams, 1.1 s each
const TIP: V3 = [-2.25, 1.62, 0.25], TAIL: V3 = [-1.72, 1.78, 0.4];

export const MotionCheckV10: React.FC = () => {
  setStyleV10();
  const f = useCurrentFrame(), t = f / 30;
  const s0 = [...SLAMS].reverse().find((s) => t >= s) ?? SLAMS[0], actT = t - s0, u = actT / DUR;
  const impacts: [number, number][] = SLAMS.map((s) => [s + STRIKE_IMPACT_U * DUR, 0.06]);
  const keys: Key[] = [{ t: 0, pos: [-0.2, 2.1, 13.2], look: [-0.15, 1.8, 0], fov: 42 }, { t: 3, pos: [0.1, 2.05, 12.4], look: [-0.05, 1.8, 0], fov: 42 }];
  const cp = camAt(t, keys).pos as V3;
  // brick: carried on the slam arc until impact, then stays on the desk
  const ui = Math.min(u, STRIKE_IMPACT_U), bp = slamPropIK(ui), landed = u >= STRIKE_IMPACT_U;
  const flick = 0.6 + 0.4 * Math.abs(Math.sin(t * 41) * Math.sin(t * 17));
  return (
    <AbsoluteFill style={{ background: "#f3dcc0" }}>
      <BrandFonts>
        <ThreeCanvas width={540} height={960} camera={{ fov: 42, position: [0, 2, 13], near: 0.1, far: 200 }} gl={{ antialias: true }}>
          <color attach="background" args={["#f3dcc0"]} />
          <Cam t={t} keys={keys} shakes={impacts} />
          <MoodLights mood="officeWarm" />
          <Box p={[0, -0.1, 8]} s={[20, 0.2, 26]} color="#8a5a32" line={2} />
          <Box p={[0, 4, -2.2]} s={[20, 8.2, 0.2]} color="#3f6f8a" line={2} />
          <Box p={[0, 0.6, -2.05]} s={[20, 1.2, 0.1]} color="#2f566e" line={2} />
          <Pegboard p={[-1.6, 4.4, -2.05]} w={2.6} h={1.5} />
          {/* weld station */}
          <Cyl p={[-2.25, 0.75, 0.2]} rt={0.18} rb={0.3} h={1.5} color="#5a626d" />
          <RBox p={[-2.25, 1.62, 0.2]} s={[0.7, 0.3, 0.7]} r={0.08} color="#8e969f" />
          <Rod a={TAIL} b={TIP} r={0.05} color="#3a3d45" />
          <GlowS p={TIP} r={0.35 + 0.2 * flick} color="rgba(190,230,255,1)" o={0.95} />
          <GlowS p={TIP} r={1.2} color="rgba(120,180,255,1)" o={0.25 * flick} />
          <pointLight position={[TIP[0] + 0.3, TIP[1] + 0.3, TIP[2] + 0.6]} color="#a8d8ff" intensity={2.5 * flick} distance={5} />
          <TurbulentFX p={TIP} t={t} seed={3} count={22} kind="spark" />
          <TurbulentFX p={[TIP[0], TIP[1] + 0.2, TIP[2]]} t={t} seed={5} count={8} kind="smoke" size={0.16} color="#9aa0aa" o={0.6} />
          <Person p={MECH} h={H} look={mechanic} f={f} action="weld" pose={{ mood: "focus", flip: true, lightDir: -1, armR: ikFromWorld(cp, MECH, H, TAIL, true), armL: ikFromWorld(cp, MECH, H, [-1.95, 1.72, 0.35], true) }} />
          {/* slam desk */}
          <Box p={[2.05, 0.55, 0.15]} s={[1.3, 1.1, 1.0]} color="#7a5232" line={2.5} />
          <Box p={[2.05, 1.14, 0.15]} s={[1.45, 0.08, 1.1]} color="#9a6638" line={2} />
          {landed ? <Brick p={[CAPT[0] + slamPropIK(STRIKE_IMPACT_U)[0] * H, 1.33, 0.15]} rot={[0, 0.2, 0]} s={0.9} /> : null}
          <FaceGroup p={CAPT}>{!landed ? <><group position={hand(H, bp)}><Brick p={[0, 0, 0.05]} rot={[0, 0, (ui < 0.22 ? -0.3 - ui * 3 : -0.96 + (ui - 0.22) * 6.9)]} s={0.9} /></group><HandGrip h={H} tgt={bp} dz={0.3} /></> : null}</FaceGroup>
          {SLAMS.map((s, i) => <Poof key={i} p={[CAPT[0] + slamPropIK(STRIKE_IMPACT_U)[0] * H, 1.3, 0.3]} t={t} t0={s + STRIKE_IMPACT_U * DUR} s={0.6} color="#f2e3c8" />)}
          <Person p={CAPT} h={H} look={captain} f={f} action="slam" actT={actT} actDur={DUR} pose={{ mood: "angry", lightDir: -1, talking: u > 0.4, faceTint: u > 0.25 && u < 0.9 ? "#c8102e" : undefined }} />
        </ThreeCanvas>
        <div style={{ position: "absolute", top: 34, left: 0, right: 0, display: "flex", justifyContent: "space-around", fontFamily: "Nunito, Inter", fontWeight: 900, fontSize: 30, color: "#fff", textShadow: "0 0 6px #1e1714, 0 0 3px #1e1714" }}>
          <span>action = "weld"</span><span>action = "slam"</span>
        </div>
        <div style={{ position: "absolute", bottom: 40, left: 0, right: 0, textAlign: "center", fontFamily: "Nunito, Inter", fontWeight: 900, fontSize: 24, color: "#1e1714", opacity: 0.85 }}>
          v10 rig · u = {Math.min(1, u).toFixed(2)} · {u < 0.22 ? "anticipation" : u < 0.36 ? "strike" : u < 0.48 ? "impact squash" : "follow-through"}
        </div>
      </BrandFonts>
    </AbsoluteFill>
  );
};
void easeInOutCubic;
