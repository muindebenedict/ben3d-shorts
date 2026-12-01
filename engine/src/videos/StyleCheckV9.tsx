// v9 style checks.
// PuppetLineupV9 = layered workwear (overalls over tartan, hi-vis over collared shirt, patterned dresses/shirts), shaded spiky/afro hair,
//                  asymmetric working poses (hand on hip + grip, wide planted stance) and the run stride cycle (2D sheet).
// StyleV9 = the 3 v9 reference stills (0 workshop mechanic + open-wheel race car, 1 through-the-windshield cab, 2 door-mirror macro).
// PropSheetV9 = vehicles + workshop clutter + smartphone render check.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Look, Pose, drawPuppet, setPuppetStyle, INK8 } from "../style/puppet";
import { setWorldStyle, Surface, Box, Cyl } from "../style/toon";
import { ThreeCanvas } from "@remotion/three";
import { ModelGLB, PBRSurface, SceneHDRI, UNITS_PER_M, Person, V3, PERSON_H, MOODS, MoodLights, MoodGrade, MoodSky, LightShafts, moodTint, seatFrac, ikFromWorld, CaptionV9, setStyleV9, MoodName } from "../style/kit";
import { Cam, Key, Building, StreetLamp } from "../style/extra";
import { GlowS, Tree, GableHouse } from "../style/extra2";
import { Plant } from "../style/props";
import { Pegboard, CoiledHose, CableSpool, BlueprintPoster, FireExtinguisher, Workbench, ToolChest, FloorMarkings, TireStack, OilDrum, ShopLight, Smartphone } from "../style/props";
import { RaceCar, raceGrip, Sedan, TruckCab, CAB, SEDAN, cabPerson, cabWheelRim, sedanSeat, vehicleToWorld, mirrorMacro, windshieldShot } from "../style/vehicles";
import { BrandFonts } from "../style/logos";

/* ------------------------------ cast (reusable v9 workwear looks) ------------------------------ */
export const mechanic: Look = { skin: "", body: "#f2ead8", outfit: "overalls", over: "#3f63a8", pattern: "tartan", patternColor: "#b8402e", hair: "spiky", hairColor: "#6b3a1e" };
export const mechanicPlain: Look = { skin: "", body: "#f2ead8", outfit: "overalls", over: "#3f63a8", hair: "spiky", hairColor: "#6b3a1e" };
export const trucker: Look = { skin: "", body: "#8d929c", outfit: "hivis", over: "#ff7a1a", hair: "afro", hairColor: "#2a1a12" };
export const crew: Look = { skin: "", body: "#f4f4f4", outfit: "hivis", over: "#d8f03a", trim: "#c9ced8", hair: "short", hairColor: "#2a1a12", hat: "#ffd23a", hatStyle: "hardhat" };
export const dressDots: Look = { skin: "", body: "#e5483f", outfit: "dress", pattern: "dots", patternColor: "#fff6e8", shirt: "#fff6e8", hair: "bob", hairColor: "#2a1a12", lashes: true, belt: "#2a1a12" };
export const dressFloral: Look = { skin: "", body: "#3a7bd5", outfit: "dress", pattern: "floral", patternColor: "#ffffff", hair: "afro", hairColor: "#3a2416", lashes: true };
export const gingham: Look = { skin: "", body: "#f7f2e6", outfit: "shirt", pattern: "check", patternColor: "#2f6bff", hair: "spiky", hairColor: "#e0b040" };

type Tile = { look: Look; pose: Omit<Pose, "t">; label: string };
const ROWS: { h: number; tiles: Tile[] }[] = [
  { h: 640, tiles: [
    { look: mechanic, pose: { mood: "smirk", hipHand: "L", armR: [0.26, 0.5], stance: "wide" }, label: "overalls · hip + grip · wide" },
    { look: trucker, pose: { mood: "grin", armR: [0.16, 0.5], armL: [-0.12, 0.5], lightDir: 1 }, label: "hi-vis · afro" },
    { look: crew, pose: { mood: "focus", hipHand: "both", stance: "wide" }, label: "hi-vis yellow · hands on hips" },
    { look: dressDots, pose: { mood: "smile", hipHand: "R", talking: true, gesture: 0.8 }, label: "dress · dots" },
  ] },
  { h: 640, tiles: [
    { look: mechanicPlain, pose: { mood: "focus", stance: "run", walk: 0.0, speed: 1 }, label: "run 0" },
    { look: mechanicPlain, pose: { mood: "focus", stance: "run", walk: 1.57, speed: 1 }, label: "run 1/4" },
    { look: gingham, pose: { mood: "grin", stance: "run", walk: 3.14, speed: 1, lightDir: 1 }, label: "run 1/2 · gingham" },
    { look: dressFloral, pose: { mood: "beam", stance: "wide", hipHand: "L", armR: [0.22, 0.72] }, label: "dress · floral · afro" },
  ] },
];
export const PuppetLineupV9: React.FC = () => {
  setPuppetStyle("v8"); setWorldStyle("v9"); const f = useCurrentFrame(); const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!; g.fillStyle = "#f3e6d2"; g.fillRect(0, 0, 1440, 1280);
    let y0 = 0;
    ROWS.forEach((row) => {
      const n = row.tiles.length, cw = 1440 / n;
      row.tiles.forEach((tl, i) => {
        const H = row.h - 60, Wt = Math.round(H * 2 / 3), tile = document.createElement("canvas"); tile.width = Wt; tile.height = H;
        drawPuppet(tile.getContext("2d")!, Wt, H, tl.look, { t: f * 7 + i * 13, ...tl.pose });
        const top = y0 + row.h - 54 - H, x = i * cw + (cw - Wt) / 2, feet = top + H * 0.983;
        g.fillStyle = "rgba(30,23,20,.12)"; g.beginPath(); g.ellipse(i * cw + cw / 2, feet, cw * 0.28, 10, 0, 0, 7); g.fill();
        g.strokeStyle = "#8a6a4a"; g.lineWidth = 4; g.beginPath(); g.moveTo(i * cw + 16, feet); g.lineTo((i + 1) * cw - 16, feet); g.stroke();
        g.drawImage(tile, x, top);
        g.fillStyle = INK8; g.font = "800 24px Inter, Arial"; g.textAlign = "center"; g.fillText(tl.label, i * cw + cw / 2, y0 + row.h - 14);
      });
      y0 += row.h;
    });
  });
  return <AbsoluteFill style={{ background: "#f3e6d2" }}><canvas ref={ref} width={1440} height={1280} style={{ width: 1440, height: 1280 }} /></AbsoluteFill>;
};

/* ------------------------------ 3D reference stills ------------------------------ */
const Shot: React.FC<{ bg: string; children: React.ReactNode; cap: string; mood: MoodName; t: number; fov?: number }> = ({ bg, children, cap, mood, t, fov = 48 }) => (
  <BrandFonts><AbsoluteFill style={{ background: bg, filter: "saturate(1.28) contrast(1.07) brightness(1.02)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov, position: [0, 2, 8], near: 0.05, far: 220 }} gl={{ antialias: true }}><color attach="background" args={[bg]} />{children}</ThreeCanvas>
    <MoodGrade mood={mood} t={t} strength={0.85} /><CaptionV9 text={cap} />
  </AbsoluteFill></BrandFonts>
);
const camOf = (k: Key) => k.pos;

// 0) workshop: mechanic (denim overalls over tartan, spiky hair) leaning in, knuckles on the hip, one hand gripping the open-wheel racer's exposed coil-over
export const WS = { car: [-1.39, 0, -0.05] as V3, yaw: -0.95, mech: [1.5, 0, 0.45] as V3 };
const workshopKey: Key = { t: 0, pos: [1.6, 2.95, 8.1], look: [0.3, 1.72, 0.3], fov: 48 };
const Shot0: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const M: MoodName = "officeWarm", ld = MOODS[M].lightDir, h = PERSON_H, flip = true;
  const grip = vehicleToWorld(WS.car, WS.yaw, raceGrip(true, -1)), armR = ikFromWorld(camOf(workshopKey), WS.mech, h, grip, flip);
  return (<>
    <Cam t={t} keys={[workshopKey]} /><MoodLights mood={M} />
    <Surface p={[0, 0, 0]} s={[20, 18]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a={moodTint("#9aa0a8", M)} b={moodTint("#929aa3", M)} unit={2.4} />
    <FloorMarkings p={[-1.6, 0, -0.9]} s={[8.5, 5.2]} rot={-0.08} />
    {/* back wall: painted block lower wall + pegboard upper wall */}
    <Surface p={[0, 1.2, -4.5]} s={[20, 2.4]} kind="brick" a={moodTint("#e9e6de", M, 0.2)} b={moodTint("#dcd8cf", M, 0.2)} unit={1.1} />
    <Surface p={[0, 5.4, -4.52]} s={[20, 6.0]} kind="wood" a={moodTint("#c8874a", M, 0.2)} b={moodTint("#bd7d42", M, 0.2)} unit={1.4} />
    <Box p={[0, 2.45, -4.45]} s={[20, 0.14, 0.12]} color="#2f5bb8" line={3} />
    <Pegboard p={[0.9, 4.15, -4.4]} w={4.6} h={2.4} />
    <BlueprintPoster p={[-2.55, 4.3, -4.42]} s={[1.9, 1.3]} />
    <FireExtinguisher p={[-4.1, 0, -4.45]} wallY={0.9} />
    <CoiledHose p={[-1.15, 3.95, -4.38]} r={0.42} />
    <Workbench p={[2.8, 0, -3.65]} w={3.6} />
    <ToolChest p={[4.75, 0, -2.4]} rot={[0, -0.6, 0]} />
    <RBoxShelf />
    <CableSpool p={[-3.9, 0.75, -2.4]} rot={[0, 0.5, 0]} r={0.75} w={0.75} />
    <TireStack p={[3.9, 0, -0.6]} n={3} r={0.5} /><OilDrum p={[-4.5, 0, -1.0]} color="#d8342c" />
    <ShopLight p={[-0.5, 6.6, -1.5]} w={3.2} chain={0.8} />
    <GlowS p={[-0.5, 6.4, -1.4]} r={2.6} color="rgba(255,240,200,1)" o={0.35} />
    <LightShafts mood={M} p={[-3.2, 7.2, -3.4]} t={t} n={3} len={8} w={0.9} spread={0.8} o={0.28} />
    {/* hero car + mechanic */}
    <RaceCar p={WS.car} yaw={WS.yaw} color="#2456c8" accent="#ffd23a" num="7" steer={0.12} />
    <Person p={WS.mech} h={h} look={mechanic} f={f} pose={{ mood: "smirk", flip, stance: "wide", hipHand: "L", armR, lightDir: ld, lookX: 0.4 }} />
  </>);
};
const RBoxShelf: React.FC = () => (<group position={[4.2, 3.25, -4.25]}><Box p={[0, 0, 0]} s={[2.2, 0.1, 0.7]} color="#7a4a2a" line={3} /><Box p={[-0.5, 0.35, 0]} s={[0.9, 0.6, 0.55]} color="#d8342c" line={3} /><Box p={[-0.5, 0.68, 0]} s={[0.4, 0.06, 0.06]} color="#2b2d36" line={2} /><Cyl p={[0.45, 0.25, 0]} rt={0.18} h={0.4} color="#2fae5a" line={2} /><Cyl p={[0.85, 0.2, 0]} rt={0.14} h={0.3} color="#ffd23a" line={2} /></group>);

// 1) through-the-windshield cab shot: hi-vis driver (afro) on the wheel, empty ribbed passenger seat, coffee cup in the console, clipboard on the dash
const Shot1: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir, h = PERSON_H, side = 1 as const;
  const key = windshieldShot(0, {}, { dist: 7.3, y: 5.3, z: 0.0, lookY: 4.55, fov: 46 }), cam = camOf(key);
  const P: V3 = cabPerson(side);
  const armL = ikFromWorld(cam, P, h, cabWheelRim(side, 1), false), armR = ikFromWorld(cam, P, h, cabWheelRim(side, -1), false);
  return (<>
    <Cam t={t} keys={[key]} /><MoodLights mood={M} /><MoodSky mood={M} p={[-40, 10, 0]} s={[1, 1]} />
    <group rotation={[0, 0, 0]}><mesh position={[-30, 12, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[160, 60]} /><meshBasicMaterial color="#ffc890" /></mesh></group>
    <Surface p={[-2, 0, 0]} s={[60, 40]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a={moodTint("#6a6a72", M)} b={moodTint("#62626a", M)} unit={3} />
    <Building p={[-16, 0, -6]} s={[6, 14, 6]} color="#c27a5a" face="+x" seed={3} /><Building p={[-16, 0, 6]} s={[6, 10, 6]} color="#5a7ac2" face="+x" seed={5} />
    <TruckCab color="#f4f4f2" seat="#2f5bb8" driver={side} freshener={Math.sin(t * 2.2) * 0.12} dualSteer={false} body="box" />
    <Person p={P} h={h} look={trucker} f={f} pose={{ mood: "grin", stance: "sit", seat: seatFrac(CAB.seatTop - CAB.floor), armL, armR, lightDir: ld, lookX: -0.3 }} />
  </>);
};

// 2) extreme door-mirror macro through the lowered front window at a passenger (street outside)
const Shot2: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const M: MoodName = "golden", ld = MOODS[M].lightDir, h = PERSON_H;
  const key = mirrorMacro(0, {}, { side: 1, back: 1.0, out: 1.0, up: 0.98, look: [0.3, 2.5, 0.6], fov: 48 });
  const S = sedanSeat(0, 1), P: V3 = [S[0] + 0.25, S[1], S[2]];
  return (<>
    <Cam t={t} keys={[key]} /><MoodLights mood={M} /><MoodSky mood={M} p={[-30, 14, -50]} s={[160, 70]} body={[0.2, 0.7]} />
    <Surface p={[0, 0, 0]} s={[60, 40]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a={moodTint("#7a7a82", M)} b={moodTint("#72727a", M)} unit={2.6} />
    <Box p={[0, 0.12, -4.2]} s={[40, 0.24, 1.2]} color="#c9c4b8" line={3} />
    {[-9, -3, 3].map((x, i) => <GableHouse key={x} p={[x, 0.24, -9]} w={5.4} h={7 + i} color={["#e5a83a", "#d8564a", "#5aa0c8"][i]} seed={i + 2} />)}
    <Tree p={[-4.5, 0.24, -5.2]} s={1.2} /><StreetLamp p={[1.5, 0.24, -4.6]} />
    <Sedan color="#d9452f" trim="#d8dde6" seat="#2b2236" windowDown={[1, 0]} plate="V9 TOON" />
    <Person p={P} h={h} look={{ skin: "", body: "#ffd23a", outfit: "dress", pattern: "floral", patternColor: "#e5483f", hair: "afro", hairColor: "#2a1a12", lashes: true }} f={f} pose={{ mood: "beam", stance: "sit", seat: seatFrac(SEDAN.seatTop - SEDAN.floor), lightDir: ld, lookX: 0.5, talking: false }} />
  </>);
};

export const StyleV9: React.FC = () => {
  setStyleV9(); const f = useCurrentFrame();
  if (f === 0) return <Shot bg="#e9d2b4" cap="Every" mood="officeWarm" t={0}><Shot0 t={0} f={41} /></Shot>;
  if (f === 1) return <Shot bg="#ffb46a" cap="Wheel" mood="golden" t={0}><Shot1 t={0.4} f={23} /></Shot>;
  return <Shot bg="#ffb46a" cap="There" mood="golden" t={0}><Shot2 t={0} f={17} /></Shot>;
};

/* ------------------------------ PropSheetV9: vehicles + clutter + phone render check ------------------------------ */
export const PropSheetV9: React.FC = () => {
  setStyleV9(); const f = useCurrentFrame();
  if (f === 0) return (<Shot bg="#d8dce4" cap="race car" mood="officeWarm" t={0}>
    <Cam t={0} keys={[{ t: 0, pos: [5.6, 4.2, 7.4], look: [0, 0.8, 0], fov: 44 }]} /><MoodLights mood="officeWarm" />
    <Surface p={[0, 0, 0]} s={[30, 30]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#a8aeb8" b="#a0a6b0" unit={2.4} />
    <RaceCar p={[0, 0, 0]} yaw={-0.35} steer={0.25} />
    <Smartphone p={[2.6, 1.2, 3.6]} rot={[-0.3, 0.6, 0]} s={6} ui="notifs" notifs={[{ app: "Pit Crew", title: "Tyres ready", body: "Bay 3 · now", color: "#2fae5a" }, { app: "Race Ctrl", title: "Quali in 5 min", body: "Grid slot P7", color: "#e5233a" }]} />
  </Shot>);
  if (f === 1) return (<Shot bg="#bfe0ff" cap="sedan" mood="golden" t={0}>
    <Cam t={0} keys={[{ t: 0, pos: [12.5, 5.6, 14.0], look: [0.3, 1.8, 0], fov: 42 }]} /><MoodLights mood="golden" />
    <Surface p={[0, 0, 0]} s={[60, 60]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#7a7a82" b="#72727a" unit={3} />
    <Sedan p={[0, 0, 0]} yaw={-0.35} color="#2f6bff" windowDown={[0.4, 0]} />
  </Shot>);
  if (f === 3) return (<Shot bg="#bfe0ff" cap="flatbed" mood="golden" t={0}>
    <Cam t={0} keys={[{ t: 0, pos: [-17, 9.5, 19], look: [-5.2, 2.6, 0], fov: 44 }]} /><MoodLights mood="golden" />
    <Surface p={[0, 0, 0]} s={[80, 80]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#7a7a82" b="#72727a" unit={3} />
    <TruckCab p={[0, 0, 0]} yaw={0} color="#e5483f" body="flatbed" driver={-1} cargo={<>{[0, 1, 2].map((i) => <ModelGLB key={i} src="models/wooden-crate-01.glb" fit={{ height: 1.5 }} p={[-1.2 - i * 2.2, 0, (i % 2 ? 0.8 : -0.6)]} yaw={i * 0.4} />)}</>} />
  </Shot>);
  if (f === 4) return (<Shot bg="#bfe0ff" cap="lorry" mood="golden" t={0}>
    <Cam t={0} keys={[{ t: 0, pos: [11, 7.5, 17.5], look: [-4.6, 3.0, 0], fov: 46 }]} /><MoodLights mood="golden" />
    <Surface p={[0, 0, 0]} s={[80, 80]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#7a7a82" b="#72727a" unit={3} />
    <TruckCab p={[0, 0, 0]} yaw={0} body="box" driver={-1} />
  </Shot>);
  return (<Shot bg="#2a2f45" cap="phone" mood="nightMoon" t={0}>
    <Cam t={0} keys={[{ t: 0, pos: [0.6, 3.05, 3.0], look: [0.05, 2.3, 0.2], fov: 46 }]} /><MoodLights mood="nightMoon" />
    <Surface p={[0, 0, 0]} s={[20, 20]} rot={[-Math.PI / 2, 0, 0]} kind="carpet" a="#3a3f6a" b="#343a62" unit={1.6} />
    <Surface p={[0, 4, -3]} s={[20, 8]} kind="wood" a="#4a3a5a" b="#443652" unit={1.6} />
    <Person p={[0, 0, 0]} h={PERSON_H} look={trucker} f={12} pose={{ mood: "shock", armR: [0.06, 0.58], armL: [-0.04, 0.55], lightDir: 1 }} />
    <Smartphone p={[0.22, 1.95, 0.45]} rot={[-0.35, 0, 0.05]} s={1.7} t={1.2} ui="notifs" notifs={[{ app: "Bank", title: "Payment declined", body: "Card ending 0042", color: "#e5233a", at: 0.2 }, { app: "Fleet", title: "Route changed", body: "Depot 4 · 18:30", color: "#2f6bff", at: 0.9 }]} glow={0.45} />
  </Shot>);
};

/* ------------------------------ AssetCheckV9: fetched Poly Haven PBR road + HDRI sky + fetched GLB car (Sketchfab, CC-BY) + crate (Poly Haven) under v9 ink ------------------------------ */
// credits (assets/CREDITS.md): "Fairheaven LT '80 - Low poly model" by Daniel Zhabotinsky (CC-BY 4.0, Sketchfab); Asphalt 02, Wooden Crate 01, Evening Road 01 (Pure Sky): Poly Haven CC0
export const AssetCheckV9: React.FC = () => {
  setStyleV9(); const f = useCurrentFrame(); void f; const M: MoodName = "golden";
  return (<BrandFonts><AbsoluteFill style={{ background: "#ffb46a", filter: "saturate(1.2) contrast(1.06)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 46, position: [0, 2, 8], near: 0.05, far: 400 }} gl={{ antialias: true }}>
      <Cam t={0} keys={[{ t: 0, pos: [5.4, 2.7, 13.2], look: [0.1, 2.0, 0], fov: 42 }]} /><MoodLights mood={M} key={0.8} />
      <SceneHDRI src="hdris/evening-road-01-puresky.hdr" background intensity={0.9} bgIntensity={0.85} rotation={1.2} />
      <PBRSurface tex="textures/asphalt-02" s={[60, 18]} p={[0, 0, 0]} tile={2 * UNITS_PER_M} />
      <PBRSurface tex="textures/asphalt-02" s={[60, 10]} p={[0, -0.02, -14]} tile={2 * UNITS_PER_M} tint="#c8c0b4" />
      {[-24, -16, -8, 0, 8, 16].map((x) => <Box key={x} p={[x, 0.012, 2.6]} s={[4, 0.02, 0.26]} color="#f4f1e6" line={1.5} />)}
      {[1, -1].map((sd) => <Box key={sd} p={[0, 0.2, sd * 9]} s={[60, 0.4, 0.5]} color="#c9c4b8" line={3} />)}
      <ModelGLB src="models/fairheaven-lt80-sedan.glb" fit={{ length: 4.7 * UNITS_PER_M }} p={[-0.4, 0, -0.8]} yaw={0.62} />
      <ModelGLB src="models/wooden-crate-01.glb" fit={{ height: 1.3 }} p={[-3.6, 0, -4.2]} yaw={0.5} />
      <ModelGLB src="models/wooden-crate-01.glb" fit={{ height: 1.3 }} p={[-3.5, 1.3, -4.3]} yaw={1.2} /><ModelGLB src="models/wooden-crate-01.glb" fit={{ height: 1.3 }} p={[-2.0, 0, -4.6]} yaw={0.1} />
      <Person p={[2.0, 0, 3.9]} h={PERSON_H} look={mechanicPlain} f={12} pose={{ mood: "grin", hipHand: "R", stance: "wide", lightDir: MOODS[M].lightDir, flip: true, armR: [0.26, 0.62] }} />
    </ThreeCanvas>
    <MoodGrade mood={M} t={0} strength={0.6} /><CaptionV9 text="Road trip" />
  </AbsoluteFill></BrandFonts>);
};
