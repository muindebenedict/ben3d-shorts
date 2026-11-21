// MenVanishV6 scenes S9-S17 (16.45 - 41.55 s)
import React from "react";
import { Easing } from "remotion";
import { Box, Cyl, Ball, Surface, INK } from "../../style/toon";
import { Person, Lights, DOOR_H } from "../../style/kit";
import { Plant, Shelf, Chair } from "../../style/props";
import { Cam, Key, camAt, FaceGroup, hand, StreetLamp, Bench, Bin, SpotCone } from "../../style/extra";
import { SPlane, GlowS, DustS, Tree, Truck, Pylon, Wire, Spark, TrafficLight, IVStand, GableHouse, Boat, Vial, GoldBar, Cradle, BlockS, ClockFace, HandGrip } from "../../style/extra2";
import { Globe } from "../../style/extra";
import { CrackShell, FlapBoard, Hat3D, VaultDoor, Pedestal, GlassDome, Branch, branchTip, Substation } from "../../style/extra3";
import { Ctx, PI, H, WALK, W, SCI, toWorld, toLocal, grad, label, brakeTo, seg, lerp, clamp, V3 } from "./common";
import { Look } from "../../style/puppet";

const starField = (n: number, top: string, bottom: string) => (c: CanvasRenderingContext2D, Wd: number, Hh: number) => { grad(top, bottom)(c, Wd, Hh); for (let i = 0; i < n; i++) { const x = ((i * 7919) % 1000) / 1000 * Wd, y = ((i * 104729) % 1000) / 1000 * Hh * 0.8; c.fillStyle = `rgba(255,255,240,${0.4 + 0.6 * ((i * 37) % 10) / 10})`; c.beginPath(); c.arc(x, y, 1 + (i % 3) * 0.8, 0, 7); c.fill(); } };

/* =================== S9 16.45 – 20.22  "By noon, power grids began failing. Food trucks stopped moving." =================== */
const FAIL = 18.15;
const K9: Key[] = [
  { t: 16.25, pos: [2.6, 2.0, 9.0], look: [-1.0, 40, -25], fov: 60 },
  { t: 17.25, pos: [2.4, 2.4, 9.0], look: [-4.2, 9.5, -14], fov: 56 },
  { t: 18.25, pos: [2.2, 2.7, 8.6], look: [-3.0, 2.8, -7], fov: 54 },
  { t: 19.1, pos: [3.6, 2.9, 7.6], look: [1.9, 2.1, -9], fov: 52 },
  { t: 20.45, pos: [4.0, 2.7, 6.8], look: [1.8, 2.0, -10], fov: 52 },
];
export const S9 = ({ t }: Ctx) => {
  const dead = seg(t, FAIL + 0.1, FAIL + 0.35), lightOn = t < FAIL + 0.05 || (t < FAIL + 0.4 && Math.sin(t * 60) > 0);
  const arms: V3[] = [[-2.8, 9.9, 0], [2.8, 9.9, 0], [-2.0, 12.25, 0], [2.0, 12.25, 0]].map(([x, y]) => [-5 + x, y, -14] as V3);
  const ins: V3[] = [[-5.7, 3.4, -7], [-3.5, 3.4, -7], [-1.3, 3.4, -7], [-3.5, 3.4, -7.45]];
  const snap = seg(t, FAIL + 0.2, FAIL + 0.9, Easing.in(Easing.quad));
  const trucks = [["TACOS", "#ff7a29", "#2fd46a"], ["PIZZA", "#e5233a", "#ffc23a"], ["FRESH FRUIT", "#2f8cff", "#ff4fa0"]];
  return (<>
    <Cam t={t} keys={K9} impacts={[[FAIL + 0.05, 0.02]]} />
    <Lights warm="#fff4d0" />
    <SPlane k="sky9" p={[0, 30, -70]} s={[240, 120]} px={[32, 256]} draw={grad("#1f6fe0", "#4aa0ff", "#bfe4ff")} />
    <Ball p={[-6, 62, -36]} r={5} color="#fffbe0" ink={0} /><GlowS p={[-6, 62, -34]} r={22} color="rgba(255,250,210,1)" o={0.9} />
    <Surface p={[0, 0, -20]} s={[120, 80]} rot={[-PI / 2, 0, 0]} kind="tile" a="#c8b27a" b="#bfa870" unit={3} />
    <Box p={[1.6, 0.01, -20]} s={[5, 0.02, 80]} color="#4f5262" line={0} />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} p={[1.6, 0.04, 6 - i * 5]} s={[0.16, 0.02, 2.2]} color="#fff6c0" line={0} />)}
    <Box p={[4.6, 0.1, -20]} s={[1.0, 0.2, 80]} color="#d8d0c0" line={2} />
    {/* city skyline: blocks go dark one after another when the grid fails */}
    {Array.from({ length: 9 }, (_, i) => { const off = t > FAIL + 0.25 + i * 0.12; return <BlockS key={i} p={[-24 + i * 6, 0, -42 - (i % 2) * 3]} s={[5, 10 + ((i * 7) % 4) * 3, 4]} color={["#7a8ab8", "#9aa3c8", "#6a7aa8"][i % 3]} seed={i + 2} lit={off ? 0.0 : 0.45} />; })}
    <Pylon p={[-5, 0, -14]} h={13} lamp={Math.sin(t * 6) > 0 && !dead ? 1 : 0} /><Pylon p={[-16, 0, -30]} h={13} />
    {arms.slice(0, 3).map((a, i) => <Wire key={i} a={a} b={ins[i]} sag={0.6} wob={dead ? 0.12 * (1 - seg(t, FAIL + 0.3, FAIL + 1.4)) : 0} t={t} />)}
    <Wire a={arms[3]} b={[lerp(ins[3][0], -1.0, snap), lerp(ins[3][1], 0.1, snap), lerp(ins[3][2], -5.0, snap)]} sag={0.6 * (1 - snap)} t={t} />
    {[[-16, 9.9], [-16, 12.25]].map(([x, y], i) => <Wire key={"f" + i} a={[x - 2.8 + i * 0.8, y, -30]} b={arms[i]} sag={1.2} />)}
    <Substation p={[-3.5, 0, -7]} dead={dead} label="GRID 7" />
    {ins.slice(0, 3).map((p, i) => <Spark key={i} p={p} t={t} t0={FAIL + i * 0.14} s={1.0} />)}
    <Spark p={[-1.0, 0.3, -5.0]} t={t} t0={FAIL + 0.9} s={0.7} />
    {/* street clock at noon */}
    <group position={[-0.6, 0, -3.2]}><Cyl p={[0, 2.6, 0]} rt={0.1} h={5.2} color="#2b3350" line={2} /><Box p={[0, 5.6, 0]} s={[1.9, 1.9, 0.3]} color="#2b3350" line={3} /><ClockFace p={[0, 5.6, 0.17]} r={0.82} h={12} m={(t - 16.45) * 1.2} /></group>
    {/* dead traffic light (two heads) and the convoy braking */}
    <TrafficLight p={[4.4, 0, -4.0]} state={2} on={lightOn ? 1 : 0} /><TrafficLight p={[4.4, 0, -4.12]} yaw={PI} state={2} on={lightOn ? 1 : 0} />
    {trucks.map(([lab, col, art], i) => { const z = brakeTo(t, -10.5 - i * 7.6, 19.75 + i * 0.12, 9, 1.25), wr = z / 0.5; return <Truck key={i} p={[1.6, 0, z]} yaw={-PI / 2} color={col} label={lab} sub="& more" art={art} wheelRot={wr} />; })}
    <StreetLamp p={[5.0, 0, -9]} on={0} /><StreetLamp p={[5.0, 0, -20]} on={0} /><Tree p={[7.5, 0, -6]} s={1.3} /><Tree p={[-9, 0, -4]} s={1.4} /><Bin p={[5.2, 0, -2.5]} />
  </>);
};

/* =================== S10 20.22 – 22.55  "Hospitals lost thousands of surgeons." =================== */
const K10: Key[] = [
  { t: 20.0, pos: [0.7, 1.4, 4.3], look: [0.2, 3.8, -1.5], fov: 52 },
  { t: 21.05, pos: [0.6, 1.6, 4.8], look: [0.2, 4.1, -2], fov: 52 },
  { t: 22.75, pos: [1.1, 4.2, 12.6], look: [0.2, 4.4, -2.5], fov: 52 },
];
export const S10 = ({ t, f }: Ctx) => {
  const k = seg(t, 20.35, 22.2, Easing.inOut(Easing.quad)), n = Math.round(4812 * (1 - seg(t, 20.4, 22.0, Easing.in(Easing.quad))));
  const P: V3 = [0.45, 0, 0.7];
  return (<>
    <Cam t={t} keys={K10} />
    <Lights warm="#eafcff" />
    <Surface p={[0, 0, 2]} s={[18, 20]} rot={[-PI / 2, 0, 0]} kind="tile" a="#e8f4f2" b="#cfe8e4" unit={1.1} />
    <Surface p={[0, 5, -3.1]} s={[18, 10]} kind="plain" a="#bfe6e0" b="#bfe6e0" />
    <Box p={[0, 0.6, -3.0]} s={[18, 1.2, 0.12]} color="#2fbfa0" line={2} />
    <FlapBoard p={[0, 5.3, -2.95]} s={[10, 6.6]} cols={5} rows={12} k={k} title="SURGEONS ON DUTY" count={n.toLocaleString("en-US")} />
    {[-1, 1].map((s) => <React.Fragment key={s}>
      <Surface p={[s * 6.5, 5, 2]} s={[20, 10]} rot={[0, -s * PI / 2, 0]} kind="plain" a="#d4efe9" b="#d4efe9" />
      {[0, 4.5].map((z, i) => <React.Fragment key={z}><Box p={[s * 6.42, 2.1, z]} s={[0.1, 4.2, 2.0]} color="#2f8c8a" line={3} /><SPlane k={"or" + s + i} p={[s * 6.35, 4.6, z]} rot={[0, -s * PI / 2, 0]} s={[1.6, 0.5]} px={[160, 50]} draw={label(`OR ${i + (s > 0 ? 3 : 1)}`, "#fffaf0", "#1d4f6a", 32)} /></React.Fragment>)}
    </React.Fragment>)}
    {Array.from({ length: 4 }, (_, i) => <Chair key={i} p={[-5.2 + i * 1.15, 0, -2.1]} color="#2fbfa0" />)}
    <IVStand p={[4.4, 0, -1.6]} /><IVStand p={[5.2, 0, 0.4]} />
    <group position={[3.6, 0, 1.6]} rotation={[0, -0.4, 0]}><Box p={[0, 1.15, 0]} s={[1.4, 0.2, 3.0]} color="#e8eef8" /><Box p={[0, 1.28, 0]} s={[1.3, 0.08, 2.8]} color="#bfe9ff" line={2} />{[-1, 1].map((x) => [-1.3, 1.3].map((z) => <Cyl key={x + "," + z} p={[x * 0.6, 0.55, z]} rt={0.05} h={1.1} color="#9aa3b8" line={1} />))}</group>
    <Plant p={[-5.6, 0, 1.4]} s={1.2} />
    {[-3, 0, 3].map((x) => <GlowS key={x} p={[x, 9.6, 0]} r={2.4} color="rgba(220,255,250,1)" o={0.4} />)}
    <GlowS p={[0, 5.3, -2.5]} r={5} color="rgba(255,90,90,1)" o={0.18 * k} />
    {/* the nurse, clipboard in hand, looking up at the board */}
    <Person p={P} look={W.nurse} f={f} pose={{ mood: k > 0.35 ? "sad" : "worry", armR: [0.16, 0.5], armL: [-0.1, 0.52], lookX: 0.1, nerv: 0.4, hunch: 0.2 + 0.3 * k }} />
    <FaceGroup p={P}><Box p={hand(H, [0.03, 0.47], 0, false, 0.16)} s={[0.62, 0.8, 0.04]} rot={[0, 0, -0.15]} color="#8a5a32" line={2} /><Box p={hand(H, [0.03, 0.48], 0, false, 0.19)} s={[0.5, 0.6, 0.01]} color="#fffaf0" line={1} /><HandGrip h={H} tgt={[0.16, 0.5]} dz={0.24} /></FaceGroup>
  </>);
};

/* =================== S11 22.55 – 24.78  "Women stepped into the abandoned jobs..." =================== */
type Job = { hx: number; hat: "pilot" | "surg" | "hard"; look: Look; worn: Look; sign: string; col: string };
const JOBS: Job[] = [
  { hx: -2.3, hat: "pilot", look: { skin: "", body: "#1d2f66", outfit: "blazer", shirt: "#fff", tie: "#ffc23a", hair: "bob", hairColor: "#3b2416", lashes: true, badge: "#ffc23a" }, worn: { skin: "", body: "", hat: "#1d2f66", hatStyle: "cap", hatBand: "#ffc23a" }, sign: "PILOT", col: "#2f6bff" },
  { hx: 0.0, hat: "surg", look: { skin: "", body: "#2fbfa0", outfit: "scrubs", hair: "pony", hairColor: "#111", lashes: true }, worn: { skin: "", body: "", hat: "#2fbfa0", hatStyle: "dome" }, sign: "SURGEON", col: "#2fbfa0" },
  { hx: 2.3, hat: "hard", look: { skin: "", body: "#ff7a29", outfit: "vest", shirt: "#f4efe2", pattern: "stripes", patternColor: "#fff6a0", hair: "long", hairColor: "#c47a2a", lashes: true }, worn: { skin: "", body: "", hat: "#ffd23a", hatStyle: "hardhat" }, sign: "POWER LINES", col: "#ffc23a" },
];
const K11: Key[] = [
  { t: 22.35, pos: [-2.7, 2.75, 7.2], look: [-2.3, 2.35, -0.6], fov: 50 },
  { t: 23.6, pos: [-0.4, 2.75, 7.4], look: [-0.2, 2.35, -0.6], fov: 50 },
  { t: 24.95, pos: [2.2, 2.8, 7.6], look: [2.0, 2.4, -0.6], fov: 50 },
];
export const S11 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K11).pos;
  return (<>
    <Cam t={t} keys={K11} />
    <Lights warm="#fff0e0" />
    <Surface p={[0, 0, 1]} s={[20, 12]} rot={[-PI / 2, 0, 0]} kind="plank" a="#8a5a8a" b="#7e5080" unit={1.4} />
    <Surface p={[0, 4.5, -1.3]} s={[20, 9]} kind="wood" a="#ffd36a" b="#f4c85a" unit={1.2} />
    <Box p={[0, 3.95, -1.15]} s={[20, 0.22, 0.2]} color="#7a4a2a" line={3} />
    {[-5.6, -4.2, 4.2, 5.6].map((x) => <React.Fragment key={x}><Box p={[x, 2.4, -1.0]} s={[0.9, 2.6, 0.2]} color={x < 0 ? "#7c4dff" : "#e5483f"} line={3} /><Box p={[x, 3.75, -1.0]} s={[0.12, 0.3, 0.3]} color="#c9ced8" line={2} /></React.Fragment>)}
    {[[-6.4, 0], [6.6, 1]].map(([x, i]) => <Shelf key={i} p={[x, 0, -0.8]} w={1.6} rows={3} seed={i + 5} wood="#5a3a2a" />)}
    <Bench p={[-4.8, 0, 1.6]} /><Bench p={[4.8, 0, 1.8]} /><Plant p={[-3.5, 0, 2.6]} s={0.9} />
    <GlowS p={[0, 7.5, 0]} r={5} color="rgba(255,240,200,1)" o={0.3} />
    {JOBS.map((J, i) => {
      const d = i * 0.28, t0 = 22.5 + d, x0 = J.hx - 0.75;
      const wk = seg(t, t0, t0 + 0.6, Easing.inOut(Easing.sin)), x = x0 - 0.9 * (1 - wk), P: V3 = [x, 0, -0.25];
      const hook: V3 = [J.hx, 3.28, -0.85], head: V3 = [x, 3.2, -0.2];
      const reach = seg(t, t0 + 0.6, t0 + 0.85), lift = seg(t, t0 + 0.85, t0 + 1.3, Easing.inOut(Easing.cubic)), on = t > t0 + 1.3;
      const arc = Math.sin(lift * PI) * 0.45;
      const hatP: V3 = [lerp(hook[0], head[0], lift), lerp(hook[1], head[1], lift) + arc, lerp(hook[2], head[2], lift)];
      const grip: V3 = [hatP[0] + 0.32, hatP[1] + 0.22, hatP[2]];
      const lower = seg(t, t0 + 1.32, t0 + 1.55);
      const look: Look = on ? { ...J.look, ...J.worn, body: J.look.body } : J.look;
      return <React.Fragment key={i}>
        <SPlane k={"job" + i} p={[J.hx, 4.65, -1.18]} s={[1.9, 0.55]} px={[190, 55]} draw={label(J.sign, J.col, i === 2 ? INK : "#fff", J.sign.length > 8 ? 26 : 32)} />
        <Box p={[J.hx, 3.62, -1.0]} s={[0.12, 0.3, 0.3]} color="#c9ced8" line={2} />
        {!on ? <Hat3D kind={J.hat} p={hatP} rot={[0, 0, -0.25 * (1 - lift)]} /> : null}
        <Person p={P} look={look} f={f + i * 7} pose={{ mood: on ? "smirk" : "smile", walk: (x - x0 + 0.9) * WALK, speed: wk > 0 && wk < 1 ? 0.6 : 0, armR: toLocal(P, grip, cam), armRK: on ? 1 - lower : reach, lookX: on ? 0.3 : 0.7, seed: i * 3 }} />
      </React.Fragment>;
    })}
  </>);
};

/* =================== S12 24.78 – 27.12  "And the world bent... but didn't break." =================== */
const K12: Key[] = [
  { t: 24.6, pos: [-6.0, 1.4, 12.4], look: [0, 3.9, 0], fov: 56 },
  { t: 25.9, pos: [-0.6, 1.2, 13.4], look: [0, 3.9, 0], fov: 56 },
  { t: 27.35, pos: [5.6, 1.5, 12.2], look: [0, 3.9, 0], fov: 56 },
];
const GC: V3 = [0, 4.5, 0], GR = 3.0;
export const S12 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K12).pos;
  const bend = seg(t, 24.95, 25.5, Easing.out(Easing.cubic)) * (1 - seg(t, 26.3, 26.62, Easing.in(Easing.quad)));
  const over = t > 26.62 ? Math.exp(-(t - 26.62) * 6) * Math.sin((t - 26.62) * 22) * 0.06 : 0;
  const sy = 1 - 0.15 * bend - over, sx = 1 + 0.1 * bend + over * 0.6;
  const seal = seg(t, 26.55, 26.95), strain = bend > 0.05 && t < 26.6;
  const ang = [-0.62, 0.62, -2.45, 2.45], rad = [4.3, 4.3, 3.5, 3.5];
  return (<>
    <Cam t={t} keys={K12} impacts={[[26.6, 0.02]]} />
    <Lights warm="#ffc59a" />
    <SPlane k="sky12" p={[0, 14, -40]} s={[160, 60]} px={[32, 256]} draw={grad("#3a1a6e", "#c0408a", "#ff8a5a", "#ffd08a")} />
    <Ball p={[9, 4.5, -36]} r={4} color="#ffe08a" ink={0} /><GlowS p={[9, 5, -34]} r={16} color="rgba(255,170,110,1)" o={0.7} />
    {Array.from({ length: 8 }, (_, i) => <BlockS key={i} p={[-28 + i * 8, 0, -30 - (i % 2) * 3]} s={[6, 8 + ((i * 5) % 4) * 3, 4]} color={["#6a2a6e", "#8a3a7a", "#5a2a5e"][i % 3]} seed={i + 20} lit={0.4} off="rgba(40,10,40,.7)" />)}
    <Surface p={[0, 0, -4]} s={[60, 40]} rot={[-PI / 2, 0, 0]} kind="tile" a="#e0a070" b="#d49464" unit={1.6} />
    <Cyl p={[0, 0.7, 0]} rt={1.3} rb={1.7} h={1.4} color="#7a4a8a" />
    <group position={GC} scale={[sx, sy, sx]}>
      <Globe p={[0, 0, 0]} r={GR} rotY={1.1 + t * 0.1} tilt={0.25} />
      <CrackShell p={[0, 0, 0]} r={GR} k={1} glow={0.4 + 0.6 * bend} seal={seal} rotY={1.1 + t * 0.1} tilt={0.25} seed={5} n={8} />
    </group>
    {bend > 0.1 ? <GlowS p={[0, 4.5, 3.2]} r={3.4} color="rgba(255,120,50,1)" o={0.25 * bend} /> : null}
    {seal > 0 ? <GlowS p={[0, 4.5, 3.2]} r={4.2 * seal} color="rgba(255,255,220,1)" o={0.4 * (1 - seal)} /> : null}
    <StreetLamp p={[-6.5, 0, -3]} on={0.8} /><StreetLamp p={[6.5, 0, -3]} flip on={0.8} />
    <Tree p={[-8, 0, -7]} s={1.4} leaf="#3a8a5a" /><Tree p={[8.5, 0, -8]} s={1.5} leaf="#3a8a5a" /><Bench p={[-6, 0, 2]} rotY={0.5} />
    {ang.map((a, i) => {
      const r = rad[i], P: V3 = [Math.sin(a) * r, 0, Math.cos(a) * r];
      const lat = 2.95, rr = Math.sqrt(GR * GR - 1.55 * 1.55) * sx, att: V3 = [Math.sin(a) * rr, GC[1] - 1.55 * sy, Math.cos(a) * rr]; void lat;
      const loc = toLocal(P, att, cam), dx = loc[0], dy = loc[1] - 0.6, dl = Math.hypot(dx, dy) || 1;
      const hk: [number, number] = [dx / dl * 0.26, 0.6 + dy / dl * 0.26], hk2: [number, number] = [hk[0] * 0.62, hk[1] - 0.05];
      const hw = toWorld(P, hand(H, hk, 0, false, 0.05), cam);
      const lean = (dx > 0 ? -1 : 1) * (0.05 + 0.1 * bend);
      return <React.Fragment key={i}>
        <Wire a={hw} b={att} sag={0.03} color="#7a3a12" r={0.075} />
        <Person p={P} look={[W.pink, W.teal, W.yellow, W.purple][i]} f={f + i * 5} pose={{ mood: t > 26.6 ? (i % 2 ? "laugh" : "grin") : strain ? "angry" : "focus", armR: dx > 0 ? hk : hk2, armL: dx > 0 ? hk2 : hk, tilt: t > 26.6 ? lean * 0.3 : lean, hunch: 0.3 * bend, squash: -0.05 * bend, nerv: strain ? 0.55 : 0, sweat: strain && bend > 0.6 ? 1 : 0, seed: i }} />
      </React.Fragment>;
    })}
  </>);
};

/* =================== S13 27.12 – 28.98  "Until one scientist in Copenhagen" (Nyhavn at dusk) =================== */
const K13: Key[] = [
  { t: 26.9, pos: [-2.2, 2.9, 5.0], look: [-1.4, 3.0, -8], fov: 48 },
  { t: 28.0, pos: [-0.8, 3.1, 4.6], look: [-0.2, 3.4, -8], fov: 48 },
  { t: 29.2, pos: [0.6, 3.7, 4.4], look: [0.8, 4.0, -8], fov: 48 },
];
export const S13 = ({ t, f }: Ctx) => {
  const x = lerp(-3.6, 1.4, seg(t, 26.95, 29.2, Easing.linear)), P: V3 = [x, 1.2, -7.6];
  const houses: [number, number, string][] = [[3.0, 7.5, "#e5a03a"], [2.6, 8.6, "#d9483a"], [3.2, 7.2, "#2f8cc0"], [2.8, 8.2, "#f2d24a"], [3.0, 7.8, "#3fae8a"], [2.6, 8.8, "#e57a3a"], [3.0, 7.4, "#c0408a"]];
  let hx = -10;
  return (<>
    <Cam t={t} keys={K13} />
    <Lights warm="#ffc890" />
    <SPlane k="sky13" p={[0, 16, -40]} s={[160, 50]} px={[32, 256]} draw={grad("#1f2a6e", "#6a4aa0", "#ff9a5a")} />
    <Box p={[0, -0.4, -1]} s={[60, 0.8, 14]} color="#1f4a7a" line={0} />
    {Array.from({ length: 7 }, (_, i) => <SPlane key={i} k={"refl" + (i % 3)} p={[-9 + i * 3 + Math.sin(t * 1.4 + i) * 0.2, 0.02, -5.4 + (i % 2)]} rot={[-PI / 2, 0, 0]} s={[1.6, 0.18]} px={[64, 8]} additive o={0.6} draw={(c, Wd, Hh) => { c.fillStyle = ["#ffd770", "#ff8a6a", "#9fd4ff"][i % 3]; c.fillRect(0, 0, Wd, Hh); }} />)}
    <Box p={[0, 0.6, -9.2]} s={[60, 1.2, 3.4]} color="#9a8a7a" />
    <Surface p={[0, 1.21, -9.2]} s={[60, 3.4]} rot={[-PI / 2, 0, 0]} kind="tile" a="#8a7a6a" b="#7e6e5e" unit={0.8} />
    {houses.map(([w, h, col], i) => { const cx = hx + w / 2; hx += w + 0.05; return <GableHouse key={i} p={[cx, 1.2, -13.2]} w={w} h={h} color={col} d={4.6} seed={i + 1} lit={0.55} />; })}
    <SPlane k="cryo" p={[2.95, 3.2, -10.85]} s={[2.4, 0.5]} px={[240, 50]} draw={label("CRYO-BANK", "#2b3350", "#9fe8ff", 30)} />
    <GlowS p={[2.95, 3.2, -10.6]} r={1.2} color="rgba(140,220,255,1)" o={0.4} />
    <StreetLamp p={[-0.6, 1.2, -8.2]} on={seg(t, 27.85, 28.0)} /><StreetLamp p={[-5.2, 1.2, -8.2]} on={1} /><StreetLamp p={[4.2, 1.2, -8.2]} on={1} />
    {[[-4.5, -4.2, "#e5233a"], [1.0, -5.6, "#2f6bff"], [5.6, -4.0, "#ffc23a"]].map(([bx, bz, col], i) => <Boat key={i} p={[bx as number, 0.05, bz as number]} yaw={0.1 * i} color={col as string} bob={0.08 * Math.sin(t * 1.8 + i * 2)} mast={i !== 1} />)}
    <Boat p={[-1.2, 0.1, 0.4]} yaw={0.05} color="#2fbfa0" bob={0.1 * Math.sin(t * 1.6)} mast={false} />
    <Bench p={[-2.8, 1.2, -10.0]} /><Bin p={[2.0, 1.2, -9.8]} /><Plant p={[0.2, 1.2, -10.4]} s={0.8} />
    <Person p={P} sy={1.2} look={SCI} f={f} pose={{ mood: "focus", walk: (x + 3.6) * WALK, speed: 0.7, lookX: 0.6 }} />
  </>);
};

/* =================== S14 28.98 – 30.30  "opened a freezer." (POV from inside the walk-in freezer) =================== */
const K14: Key[] = [{ t: 28.75, pos: [0.15, 2.45, -4.4], look: [0, 2.6, 1.0], fov: 50 }, { t: 30.55, pos: [0.1, 2.5, -3.7], look: [0, 2.65, 1.0], fov: 50 }];
const DWF = 1.95;
export const S14 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K14).pos;
  const th = 1.65 * seg(t, 29.15, 29.85, Easing.out(Easing.cubic)), lit = seg(t, 29.15, 29.6);
  const edge: V3 = [1.0 - (DWF - 0.12) * Math.cos(th), 2.05, 0.1 + (DWF - 0.12) * Math.sin(th) + 0.1];
  const P: V3 = [-0.25, 0, 2.55 - 0.25 * seg(t, 29.55, 29.95)];
  const hk = clamp(1 - seg(t, 29.5, 29.65));
  return (<>
    <Cam t={t} keys={K14} />
    <ambientLight intensity={0.9 + 0.6 * lit} /><directionalLight position={[0, 3, 6]} intensity={0.4 + 1.0 * lit} color="#ffd8a8" /><directionalLight position={[0, 5, -3]} intensity={0.7} color="#9fd8ff" />
    {/* lab behind her (warm) */}
    <Surface p={[0, 0, 5]} s={[12, 10]} rot={[-PI / 2, 0, 0]} kind="tile" a="#e8e2d0" b="#ddd6c2" unit={1.0} />
    <Surface p={[0, 4.5, 8]} s={[12, 9]} kind="plain" a="#f4ead6" b="#f4ead6" />
    <SPlane k="labwin14" p={[1.6, 3.4, 7.9]} rot={[0, PI, 0]} s={[3.0, 2.4]} px={[300, 240]} frame="#2b3350" draw={(c, Wd, Hh) => { grad("#1f2a6e", "#ff9a5a")(c, Wd, Hh); const cols = ["#e5a03a", "#d9483a", "#2f8cc0", "#f2d24a", "#3fae8a"]; for (let i = 0; i < 5; i++) { c.fillStyle = cols[i]; c.strokeStyle = INK; c.lineWidth = 4; const x = i * 60, h = 120 + (i % 2) * 30; c.beginPath(); c.moveTo(x, Hh); c.lineTo(x, Hh - h); c.lineTo(x + 30, Hh - h - 40); c.lineTo(x + 60, Hh - h); c.lineTo(x + 60, Hh); c.fill(); c.stroke(); } }} />
    <Shelf p={[-2.4, 0, 7.4]} w={2.4} rows={4} seed={9} wood="#e8eef8" />
    <GlowS p={[0, 4.4, 5]} r={3} color="rgba(255,220,160,1)" o={0.5 * lit + 0.15} />
    {/* freezer interior around the camera (frosty) */}
    <Surface p={[0, 0, -3]} s={[4.8, 6]} rot={[-PI / 2, 0, 0]} kind="tile" a="#3a5078" b="#34486e" unit={0.6} />
    {[-1, 1].map((s) => <React.Fragment key={s}>
      <Surface p={[s * 2.4, 2.4, -3]} s={[6, 4.8]} rot={[0, -s * PI / 2, 0]} kind="plain" a="#4a6a98" b="#4a6a98" />
      {[0.7, 1.8, 2.9, 4.0].map((y) => <React.Fragment key={y}><Box p={[s * 2.0, y, -3.2]} s={[0.7, 0.06, 5]} color="#aeb8c8" line={2} />{[-4.8, -4.2, -3.6, -3.0, -2.4, -1.8].map((z, i) => <Vial key={z} p={[s * 1.95, y + 0.3, z]} s={1.15} cap={["#2f6bff", "#ff4fa0", "#2fd46a", "#ffc23a"][(i + Math.round(y)) % 4]} glow={0.1} />)}</React.Fragment>)}
    </React.Fragment>)}
    <Box p={[0, 4.85, -3]} s={[4.8, 0.1, 6]} color="#2b3f66" />
    {/* door frame + heavy door (hinge screen-left at x = +1.0, swings out toward her) */}
    <Box p={[1.6, 2.4, 0]} s={[1.2, 4.8, 0.4]} color="#8aa4c8" /><Box p={[-1.6, 2.4, 0]} s={[1.2, 4.8, 0.4]} color="#8aa4c8" /><Box p={[0, DOOR_H + 0.3, 0]} s={[2.2, 0.6, 0.4]} color="#8aa4c8" />
    <group position={[1.0, 0, 0.12]} rotation={[0, th, 0]}>
      <Box p={[-DWF / 2, DOOR_H / 2, 0]} s={[DWF, DOOR_H, 0.24]} color="#e8eef6" />
      <SPlane k="frostdoor" p={[-DWF / 2, DOOR_H / 2, -0.13]} rot={[0, PI, 0]} s={[DWF - 0.1, DOOR_H - 0.1]} px={[195, 420]} draw={(c, Wd, Hh) => { grad("#cfe8ff", "#9fc8f0")(c, Wd, Hh); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = (i * 37) % Wd, y = (i * 71) % Hh; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * PI / 3; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); } c.stroke(); } c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, Wd - 6, Hh - 6); }} />
      <Box p={[-DWF + 0.22, 2.05, 0.2]} s={[0.14, 0.9, 0.14]} color="#8a96b0" line={2} />
    </group>
    {/* fog spilling out once it opens */}
    {Array.from({ length: 10 }, (_, i) => { const d = t - 29.3 - i * 0.07; if (d < 0) return null; return <GlowS key={i} p={[Math.sin(i * 2.3) * 0.8, 0.5 + (i % 4) * 0.5 - d * 0.3, 0.3 + d * 1.6]} r={0.6 + d * 0.9} color="rgba(230,245,255,1)" o={0.45 * Math.max(0, 1 - d / 1.2)} />; })}
    <GlowS p={[P[0], 2.9, P[2] - 0.3]} r={1.6} color="rgba(120,210,255,1)" o={0.35 * lit} />
    <Person p={P} look={SCI} f={f} pose={{ mood: t > 29.7 ? "shock" : "focus", armR: toLocal(P, edge, cam), armRK: hk * seg(t, 28.95, 29.1), hunch: 0.3 * seg(t, 29.55, 29.95), lookX: 0, blink: false }} />
  </>);
};

/* =================== S15 30.30 – 32.96  "Inside were rows of frozen vials." =================== */
const K15: Key[] = [
  { t: 30.1, pos: [0.2, 2.3, 6.5], look: [0, 2.0, -12], fov: 54 },
  { t: 31.5, pos: [0.1, 2.0, 2.2], look: [-0.2, 2.0, -12], fov: 54 },
  { t: 33.2, pos: [-0.3, 1.9, -1.4], look: [-1.6, 2.0, -5.4], fov: 50 },
];
const rackTex = (seed: number) => (c: CanvasRenderingContext2D, Wd: number, Hh: number) => {
  c.fillStyle = "#16244a"; c.fillRect(0, 0, Wd, Hh); const rows = 5, sh = Hh / rows;
  for (let r = 0; r < rows; r++) { c.fillStyle = "#aeb8c8"; c.fillRect(0, r * sh + sh - 8, Wd, 8);
    for (let x = 10; x < Wd - 20; x += 26) { const y = r * sh + 14, cap = ["#2f6bff", "#ff4fa0", "#2fd46a", "#ffc23a"][((x / 26) | 0) * 7 % 4 + 0 * seed]; c.fillStyle = "rgba(220,245,255,.35)"; c.fillRect(x, y + 10, 16, sh - 34); c.fillStyle = "#5fd8ff"; c.fillRect(x + 2, y + sh * 0.35, 12, sh - 34 - sh * 0.35 + 10); c.fillStyle = cap; c.fillRect(x - 1, y, 18, 12); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, y + 10, 16, sh - 34); }
  }
  c.fillStyle = "rgba(255,255,255,.18)"; for (let i = 0; i < 60; i++) c.fillRect((i * 97) % Wd, (i * 53) % Hh, 3, 3);
};
export const S15 = ({ t }: Ctx) => (<>
  <Cam t={t} keys={K15} />
  <ambientLight intensity={1.3} /><directionalLight position={[0, 6, 4]} intensity={0.8} color="#bfe6ff" />
  <SPlane k="cryoend" p={[0, 3, -24]} s={[10, 8]} px={[64, 64]} draw={grad("#3a6ab0", "#9fd8ff")} />
  <Surface p={[0, 0, -6]} s={[5, 32]} rot={[-PI / 2, 0, 0]} kind="tile" a="#3a4a78" b="#34446e" unit={0.7} />
  <Box p={[0, 5.2, -6]} s={[5, 0.2, 32]} color="#1d2f5a" />
  {[-1, 1].map((s) => <React.Fragment key={s}>
    <Box p={[s * 2.0, 2.6, -6]} s={[0.8, 5.2, 32]} color="#1d2f5a" />
    <SPlane k={"rack" + s} p={[s * 1.58, 2.6, -6]} rot={[0, -s * PI / 2, 0]} s={[32, 5.0]} px={[2048, 320]} draw={rackTex(s > 0 ? 1 : 2)} />
    {[1.4, 2.4, 3.4].map((y) => [-1.2, -2.0, -2.8, -3.6, -4.4, -5.2, -6.0].map((z, i) => <Vial key={y + "," + z} p={[s * 1.45, y - 0.05, z]} s={1.2} cap={["#2f6bff", "#ff4fa0", "#2fd46a", "#ffc23a"][(i + Math.round(y)) % 4]} glow={0.12 + 0.08 * Math.sin(t * 3 + i + y)} />))}
  </React.Fragment>)}
  {Array.from({ length: 8 }, (_, i) => <GlowS key={i} p={[0, 5.0, 4 - i * 4]} r={1.4} color="rgba(190,235,255,1)" o={0.35} />)}
  <GlowS p={[0, 2.4, -20]} r={6} color="rgba(160,220,255,1)" o={0.5} />
  <DustS t={t} c={[0, 2.5, -3]} area={[1.2, 3, 5]} fall={0.25} r={0.05} color="rgba(255,255,255,.95)" />
  <DustS t={t + 3} c={[0, 0.4, -4]} area={[1.4, 0.4, 6]} r={0.5} color="rgba(220,240,255,.35)" />
</>);

/* =================== S16 32.96 – 37.45  "These tiny samples had just become humanity's most valuable resource..." =================== */
const K16: Key[] = [
  { t: 32.75, pos: [-0.55, 2.95, 4.2], look: [-0.55, 2.85, 0], fov: 46 },
  { t: 34.25, pos: [-0.5, 2.95, 4.4], look: [-0.5, 2.85, 0], fov: 46 },
  { t: 35.6, pos: [0.6, 3.7, 8.8], look: [0.3, 2.4, -0.6], fov: 50 },
  { t: 37.7, pos: [1.0, 3.4, 7.6], look: [0.7, 2.2, -0.6], fov: 50 },
];
const PED: V3 = [1.25, 0, -0.3], PEDH = 1.5;
export const S16 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K16).pos;
  const wk = seg(t, 34.6, 35.4, Easing.inOut(Easing.sin)), back = seg(t, 36.2, 36.6, Easing.inOut(Easing.sin));
  const x = -0.9 + 1.25 * wk - 0.35 * back, P: V3 = [x, 0, 0];
  const holdUp: [number, number] = [0.18, 0.76], carry: [number, number] = [0.2, 0.6];
  const vialRest: V3 = [PED[0], PEDH + 0.33, PED[2]];
  const place = seg(t, 35.4, 35.92, Easing.inOut(Easing.cubic)), placed = t > 35.92;
  const tgtUp = seg(t, 34.3, 34.6);
  const base: [number, number] = [lerp(holdUp[0], carry[0], tgtUp), lerp(holdUp[1], carry[1], tgtUp)];
  const placeTgt = toLocal(P, [vialRest[0] - 0.02, vialRest[1] + 0.05, vialRest[2]], cam);
  const armTgt: [number, number] = [lerp(base[0], placeTgt[0], place), lerp(base[1], placeTgt[1], place)];
  const armK = placed ? 1 - seg(t, 35.95, 36.25) : 1;
  const dome = seg(t, 36.25, 36.85, Easing.out(Easing.bounce));
  const spot = seg(t, 35.8, 35.95);
  const vialHand = toWorld(P, hand(H, armTgt, 0, false, 0.18), cam);
  return (<>
    <Cam t={t} keys={K16} />
    <ambientLight intensity={1.1} /><directionalLight position={[3, 7, 5]} intensity={1.1} color="#ffe2a8" /><directionalLight position={[-4, 3, 2]} intensity={0.4} color="#9ab8ff" />
    <Surface p={[0, 0, -1]} s={[16, 14]} rot={[-PI / 2, 0, 0]} kind="marble" a="#2b2244" b="#342a52" unit={1.6} />
    <Surface p={[0, 4.5, -5.2]} s={[16, 9]} kind="brick" a="#4a3a5e" b="#433454" unit={1.2} />
    <VaultDoor p={[-2.2, 0, -5.0]} r={2.4} open={0.92} />
    <GlowS p={[-2.2, 2.4, -4.6]} r={2.6} color="rgba(255,210,120,1)" o={0.2} />
    {[-1, 1].map((s) => <React.Fragment key={s}>
      <Surface p={[s * 6, 4.5, -1]} s={[14, 9]} rot={[0, -s * PI / 2, 0]} kind="brick" a="#4a3a5e" b="#433454" unit={1.2} />
      <Box p={[s * 3.6, 1.95, -3.4]} s={[1.1, 3.9, 2.8]} color="#5a3a2a" />
      {[0.9, 2.1, 3.3].map((y) => <React.Fragment key={y}><Box p={[s * 3.6, y, -3.4]} s={[1.2, 0.12, 2.9]} color="#7a4a2a" line={2} />
        {Array.from({ length: 3 }, (_, i) => <GoldBar key={i} p={[s * 3.5, y + 0.16, -4.3 + i * 0.9]} rot={[0, PI / 2, 0]} s={1.5} />)}
        {Array.from({ length: 2 }, (_, i) => <GoldBar key={"b" + i} p={[s * 3.5, y + 0.46, -3.85 + i * 0.9]} rot={[0, PI / 2, 0]} s={1.5} />)}</React.Fragment>)}
    </React.Fragment>)}
    {[[2.9, -1.4], [3.7, -0.9], [-3.4, -1.0]].map(([bx, bz], i) => <group key={i} position={[bx, 0, bz]}><Ball p={[0, 0.55, 0]} r={0.6} s={[1, 0.95, 1]} color="#c9a46a" ink={0.04} /><Cyl p={[0, 1.15, 0]} rt={0.18} rb={0.26} h={0.25} color="#a8844e" line={2} /><SPlane k="moneybag" p={[0, 0.6, 0.62]} s={[0.5, 0.5]} px={[64, 64]} draw={(c, Wd, Hh) => { c.clearRect(0, 0, Wd, Hh); c.fillStyle = "#2f8c5a"; c.font = "900 52px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", Wd / 2, Hh / 2 + 3); }} /></group>)}
    {/* pedestal + spotlight + dome on a cable */}
    <Pedestal p={PED} h={PEDH} />
    <SpotCone p={[PED[0], 8.5, PED[2]]} h={7.0} r={1.6} o={0.18 * spot} color="#fff2c0" />
    <GlowS p={[PED[0], PEDH + 0.4, PED[2] + 0.2]} r={1.4} color="rgba(255,240,190,1)" o={0.45 * spot} />
    <Cyl p={[PED[0], lerp(9, PEDH + 0.9, dome) + 2.5, PED[2]]} rt={0.02} h={5} color="#2b3350" line={1} />
    <GlassDome p={[PED[0], lerp(6.5, PEDH, dome), PED[2]]} r={0.42} h={0.85} />
    {placed ? <Vial p={vialRest} s={1.3} glow={0.6 + 0.3 * Math.sin(t * 5)} /> : <Vial p={vialHand} s={1.3} glow={0.55 + 0.3 * Math.sin(t * 5)} />}
    <GlowS p={placed ? vialRest : vialHand} r={0.9} color="rgba(120,220,255,1)" o={0.4} />
    <DustS t={t} c={[0.5, 2.5, -1]} area={[3, 3, 2]} color="rgba(255,225,160,.9)" />
    <Person p={P} look={SCI} f={f} pose={{ mood: t > 36.55 ? "smile" : t < 34.4 ? "shock" : "deadpan", walk: (x + 0.9) * WALK, flip: back > 0 && back < 1, speed: (wk > 0 && wk < 1) || (back > 0 && back < 1) ? 0.6 : 0, armR: armTgt, armRK: armK, arms: t > 36.55 ? "chest" : undefined, armK: seg(t, 36.55, 36.8), lookX: t < 34.4 ? 0.7 : 0.9, blink: t > 34.3 }} />
    {!placed ? <FaceGroup p={P}><HandGrip h={H} tgt={armTgt} dz={0.3} /></FaceGroup> : null}
  </>);
};

/* =================== S17 37.45 – 41.55  "And every future generation now depended on what was stored inside them." =================== */
const K17: Key[] = [
  { t: 37.25, pos: [0.5, 2.1, 5.3], look: [0.1, 1.9, 2.0], fov: 44 },
  { t: 38.45, pos: [0.7, 2.7, 8.4], look: [0, 3.2, -1], fov: 48 },
  { t: 40.0, pos: [1.0, 4.4, 13.6], look: [0, 5.0, -2.5], fov: 52 },
  { t: 41.8, pos: [1.2, 4.9, 16.0], look: [0, 5.4, -2.8], fov: 52 },
  { t: 42.6, pos: [1.3, 5.0, 16.9], look: [0, 5.5, -2.8], fov: 52 },
];
const TB: V3 = [0, 0, -3], LV = [[3.0, 38.11], [4.5, 38.51], [5.9, 39.21], [7.1, 39.99]] as const;
export const S17 = ({ t, f }: Ctx) => {
  const pulse = seg(t, 37.55, 38.0, Easing.inOut(Easing.quad));
  const trunk = seg(t, 37.85, 38.6, Easing.out(Easing.cubic));
  const sci: V3 = [-1.45, 0, 1.2];
  return (<>
    <Cam t={t} keys={K17} />
    <ambientLight intensity={1.15} /><directionalLight position={[2, 6, 6]} intensity={0.7} color="#c8c0ff" />
    <SPlane k="night17" p={[0, 14, -40]} s={[160, 70]} px={[1600, 700]} draw={starField(380, "#08062a", "#3a1a6e")} />
    <Ball p={[-12, 16, -36]} r={2.2} color="#fff6d0" ink={0} /><GlowS p={[-12, 16, -34]} r={8} color="rgba(255,250,220,1)" o={0.5} />
    {Array.from({ length: 12 }, (_, i) => <BlockS key={i} p={[-30 + i * 5.4, -3, -26 - (i % 3) * 2]} s={[4.6, 6 + ((i * 7) % 5) * 2, 3]} color="#2a2460" seed={i + 40} lit={0.5} off="rgba(10,8,40,.8)" />)}
    <Ball p={[0, -38, -3]} r={38} s={[1.4, 1, 1.4]} color="#2f5a4a" ink={0.15} />
    {/* vial on its pedestal (foreground), light runs down and along the root to the tree */}
    <Pedestal p={[0, 0, 2.0]} h={1.5} />
    <GlassDome p={[0, 1.5, 2.0]} r={0.42} h={0.85} />
    <Vial p={[0, 1.83, 2.0]} s={1.3} glow={0.8} />
    <GlowS p={[0, 1.9, 2.2]} r={1.3} color="rgba(120,220,255,1)" o={0.55} />
    {pulse > 0 && pulse < 1 ? <GlowS p={[0, 0.2, lerp(2.0, TB[2], pulse)]} r={1.0} color="rgba(255,230,140,1)" o={0.9} /> : null}
    {pulse > 0 ? <Box p={[0, 0.03, lerp(2.0, TB[2], pulse / 2) ]} s={[0.12, 0.04, Math.abs(TB[2] - 2.0) * pulse]} color="#ffd770" line={1} /> : null}
    {/* the tree of generations */}
    <Branch p={TB} L={7.6} r={0.42} yaw={0} pitch={0} g={trunk} color="#ffcf6a" />
    {trunk > 0 ? <GlowS p={[TB[0], 3.5 * trunk, TB[2] + 0.3]} r={3.2 * trunk} color="rgba(255,210,120,1)" o={0.35} /> : null}
    {LV.map(([y, t0], li) => { const n = 5 - (li === 3 ? 1 : 0), g = seg(t, t0 - 0.1, t0 + 0.45, Easing.out(Easing.back(1.4))), L = 3.0 - li * 0.35;
      return <React.Fragment key={li}>{Array.from({ length: n }, (_, bi) => { const yaw = bi / n * PI * 2 + li * 0.6 + 0.3, pitch = 1.0 - li * 0.08, base: V3 = [TB[0], y, TB[2]];
        const tip = branchTip(base, L, yaw, pitch, Math.min(g, 1)), cr = seg(t, t0 + 0.3, t0 + 0.6, Easing.out(Easing.back(2.2)));
        return <React.Fragment key={bi}>
          <Branch p={base} L={L} r={0.16} yaw={yaw} pitch={pitch} g={Math.min(g, 1)} color="#ffcf6a" />
          {cr > 0.02 ? <Cradle p={[tip[0], tip[1] - 0.12, tip[2]]} s={0.55 * cr} glow={0.6 * cr} rock={0.15 * Math.sin(t * 2 + bi + li)} color={["#fff6e0", "#ffd6ea", "#d6f0ff"][(bi + li) % 3]} /> : null}
        </React.Fragment>; })}</React.Fragment>; })}
    {Array.from({ length: 14 }, (_, i) => { const g = seg(t, 40.2 + (i % 5) * 0.1, 40.9 + (i % 5) * 0.1, Easing.out(Easing.back(1.6))); const a = i * 2.4, rr = 1.2 + (i % 4) * 0.7; return g > 0.01 ? <Ball key={i} p={[Math.cos(a) * rr, 7.6 + (i % 3) * 0.6, TB[2] + Math.sin(a) * rr * 0.6]} r={0.7 * g} color={["#ffd770", "#9fe87a", "#ffb0d8"][i % 3]} ink={0.05} /> : null; })}
    <DustS t={t} c={[0, 5, -3]} area={[4, 4, 2]} color="rgba(255,230,150,.95)" />
    <Person p={sci} look={SCI} f={f} pose={{ mood: "smile", arms: t > 39.2 ? "chest" : undefined, armK: seg(t, 39.2, 39.5), lookX: 0.6 }} />
    <Plant p={[2.6, 0, 1.2]} s={1.0} /><Tree p={[-6, 0, -6]} s={1.4} leaf="#2f6a5a" /><Tree p={[6.5, 0, -7]} s={1.5} leaf="#2f6a5a" />
  </>);
};
