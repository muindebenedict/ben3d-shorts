// WomenVanish S4–S8: silent classroom, fleet loses its pilots, HEALTHCARE letters collapse at noon, stalled conveyor, overwhelmed ICU.
import React from "react";
import { Easing } from "remotion";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../../style/toon";
import { Look } from "../../style/puppet";
import { Person, Lights, Clock, seg, lerp, clamp, V3 } from "../../style/kit";
import { Plant, Shelf, Frame, Chair, Rug, Monitor } from "../../style/props";
import { Cam, Key, Globe, HangLamp, Bin, Barrier, StreetLamp } from "../../style/extra";
import { SPlane, GlowS, DustS, Tree, Plane, Cloud, ClockFace, BlockS, IVStand, Spark } from "../../style/extra2";
import { Ctx, PI, grad, label, drop, men, doc } from "./common";

/* =================== S4 14.25 – 16.30  "Classrooms went completely silent." (ceiling-corner high angle) =================== */
const K4: Key[] = [
  { t: 14.2, pos: [6.2, 8.8, 7.2], look: [-1.0, 1.2, -0.6], fov: 52 },
  { t: 16.5, pos: [5.0, 7.3, 6.0], look: [-1.4, 1.4, -0.6], fov: 50 },
];
const kids: Look[] = [
  { skin: "", body: "#ff7a29", outfit: "hoodie", hair: "messy", hairColor: "#3b2416" },
  { skin: "", body: "#2f8cff", outfit: "shirt", hair: "short", hairColor: "#111" },
  { skin: "", body: "#22a867", outfit: "shirt", pattern: "stripes", patternColor: "#fff", hair: "swept", hairColor: "#5a3420" },
  { skin: "", body: "#ffc23a", outfit: "hoodie", hair: "short", hairColor: "#1b1b2a", glasses: true },
  { skin: "", body: "#e5233a", outfit: "shirt", hair: "messy", hairColor: "#111" },
  { skin: "", body: "#7c4dff", outfit: "hoodie", hair: "short", hairColor: "#c47a2a" },
];
export const S4 = ({ t, f }: Ctx) => {
  const pen = drop([0.05, 0.98, 0.35], [0, 0.2, 0.4], 14, 0.04, t - 15.55);
  const penRoll = t < 15.55 ? -0.3 + 0.35 * seg(t, 14.3, 15.55, Easing.in(Easing.quad)) : 0.05;
  return (<>
    <Cam t={t} keys={K4} />
    <Lights warm="#fff0c8" />
    <Surface p={[0, 0, 0]} s={[12, 12]} rot={[-PI / 2, 0, 0]} kind="plank" a="#c98a52" b="#bb7c46" unit={1.6} />
    <Surface p={[0, 4.5, -5]} s={[12, 9]} kind="plain" a="#f2d98a" b="#f2d98a" /><Surface p={[0, 1.0, -4.98]} s={[12, 2]} kind="wood" a="#8a5a32" b="#7a4e2a" unit={1.2} />
    <Surface p={[-5, 4.5, 0]} s={[12, 9]} rot={[0, PI / 2, 0]} kind="plain" a="#efcf7a" b="#efcf7a" /><Surface p={[-4.98, 1.0, 0]} s={[12, 2]} rot={[0, PI / 2, 0]} kind="wood" a="#8a5a32" b="#7a4e2a" unit={1.2} />
    {/* chalkboard on the side wall: the sentence stops mid-word, the stroke slips down */}
    <Box p={[-4.92, 3.4, 0]} s={[0.1, 2.8, 6.4]} color="#6a4a2a" line={3} />
    <SPlane k="board4" p={[-4.85, 3.4, 0]} rot={[0, PI / 2, 0]} s={[6.0, 2.5]} px={[720, 300]} draw={(c, W, H) => {
      c.fillStyle = "#1f5a3c"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.08)"; c.fillRect(30, 40, 300, 30); c.fillRect(380, 200, 260, 26);
      c.fillStyle = "#f4f4ec"; c.font = "800 64px Inter, Arial"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("Today we will lea", 40, 110);
      c.strokeStyle = "#f4f4ec"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(585, 118); c.quadraticCurveTo(600, 170, 590, 250); c.stroke();
      c.font = "700 40px Inter, Arial"; c.fillText("2 + 3 = 5", 60, 220); }} />
    <Box p={[-4.75, 2.0, 0]} s={[0.3, 0.08, 6.2]} color="#6a4a2a" line={2} />
    <Box p={[-4.4, 0.06, 0.9]} s={[0.35, 0.09, 0.09]} rot={[0, 0.7, 0]} color="#ffffff" line={2} />
    <SPlane k="chalkdust" p={[-4.35, 0.02, 0.9]} rot={[-PI / 2, 0, 0]} s={[0.9, 0.6]} px={[90, 60]} draw={(c, W, H) => { c.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(W / 2 + Math.sin(i * 3) * 30, H / 2 + Math.cos(i * 5) * 16, 4 + (i % 3) * 2, 0, 7); c.fill(); } }} />
    {/* teacher's desk: empty chair, apple, glasses, books */}
    <group position={[-3.0, 0, -1.6]}><Box p={[0, 1.0, 0]} s={[1.4, 0.15, 2.6]} color="#a8683a" /><Box p={[0, 0.5, 0]} s={[1.2, 0.9, 2.4]} color="#8a5228" />
      <Ball p={[0.1, 1.27, 0.7]} r={0.17} color="#e5233a" /><Box p={[0.1, 1.2, -0.6]} s={[0.5, 0.2, 0.7]} color="#2f8cff" line={2} /><Box p={[0.1, 1.38, -0.6]} s={[0.45, 0.16, 0.65]} color="#ffc23a" line={2} />
      <SPlane k="glasses4" p={[0.2, 1.09, 0.05]} rot={[-PI / 2, 0, 0.4]} s={[0.5, 0.18]} px={[100, 36]} draw={(c, W, H) => { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(25, 18, 14, 0, 7); c.moveTo(89, 18); c.arc(75, 18, 14, 0, 7); c.moveTo(39, 18); c.lineTo(61, 18); c.stroke(); }} /></group>
    <Chair p={[-4.1, 0, -1.2]} rotY={1.1} color="#2f6bff" />
    {/* windows + light shafts on the back wall */}
    {[-1.4, 2.6].map((x) => <React.Fragment key={x}><SPlane k="win4" p={[x, 4.6, -4.95]} s={[2.4, 3.0]} px={[120, 150]} frame="#f4f4ec" draw={(c, W, H) => { grad("#6ab8ff", "#cfeaff")(c, W, H); c.fillStyle = "#4ab060"; c.beginPath(); c.arc(30, H, 50, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); }} />
      <SPlane k="shaft4" p={[x + 0.8, 2.5, -2.6]} rot={[-0.9, 0, 0.3]} s={[2.4, 5.5]} px={[64, 256]} additive draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,240,180,.3)"); g.addColorStop(1, "rgba(255,240,180,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} /></React.Fragment>)}
    <Shelf p={[4.2, 0, -4.4]} w={2.4} rows={3} seed={4} /><Globe p={[4.2, 3.9, -4.3]} r={0.5} rotY={0.4} />
    <Plant p={[-4.2, 0, -4.2]} s={1.0} /><Bin p={[-4.3, 0, 3.2]} color="#2f6bff" />
    <Frame p={[0.6, 6.6, -4.95]} s={[1.6, 1.1]} art={0} /><Frame p={[4.6, 6.6, -4.95]} s={[1.2, 1.2]} art={2} />
    <SPlane k="abc" p={[0.5, 7.9, -4.95]} s={[9, 0.7]} px={[900, 70]} draw={(c, W, H) => { const L = "ABCDEFGHIJKLM"; for (let i = 0; i < L.length; i++) { c.fillStyle = ["#e5233a", "#2f8cff", "#2fd46a", "#ffc23a"][i % 4]; c.fillRect(i * W / 13 + 3, 3, W / 13 - 6, H - 6); c.fillStyle = "#fff"; c.font = "900 46px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(L[i], i * W / 13 + W / 26, H / 2 + 2); } }} />
    <Clock p={[-4.93, 6.4, -3.4]} r={0.6} t={t} speed={1.5} />
    <Rug p={[1.4, 0, 0.2]} s={[5.2, 5.6]} a="#3a6fd8" b="#ffc23a" />
    {[0, 1, 2].map((i) => <Box key={i} p={[4.9, 1.6, -2.6 + i * 1.3]} s={[0.25, 0.9, 0.7]} color={["#e5233a", "#2fd46a", "#7c4dff"][i]} line={2} />)}
    {/* kids at their desks, frozen, staring at the empty front */}
    {kids.map((lk, i) => { const x = i % 2 ? 2.7 : 0.6, z = -2.3 + Math.floor(i / 2) * 2.3; return <React.Fragment key={i}>
      <Box p={[x - 0.85, 0.86, z]} s={[0.8, 0.1, 1.2]} color="#e8c48a" /><Box p={[x - 0.85, 0.42, z]} s={[0.1, 0.84, 1.0]} color="#9aa3b8" line={2} />
      <Person p={[x, 0, z]} h={2.5} look={lk} f={f} pose={{ mood: i === 3 ? "gulp" : i % 3 === 1 ? "worry" : "deadpan", lookX: -1, blink: true, seed: i * 7, sweat: i === 3 ? 0.5 : 0 }} /></React.Fragment>; })}
    {/* a pencil rolls off a desk: the only thing that moves */}
    <Cyl p={t < 15.55 ? [0.6 - 0.85, 0.94, -2.3 + 0.35 + penRoll] : [pen.p[0] - 0.85 + 0.6, pen.p[1], -2.3 + pen.p[2] + 0.1]} rt={0.04} h={0.5} rot={[0, 0, PI / 2]} color="#ffd23a" line={1} />
    <DustS t={t} c={[0.5, 1.5, -2]} area={[3, 3, 2]} color="rgba(255,240,200,.9)" />
  </>);
};

/* =================== S5 16.30 – 19.05  "Thousands of flights suddenly lost their pilots." =================== */
const PV = 18.1;
const K5: Key[] = [
  { t: 16.25, pos: [-7, 3.2, 27], look: [3, 2.5, -20], fov: 56 },
  { t: 17.0, pos: [-3, 2.6, 19], look: [3, 1.8, -8], fov: 54 },
  { t: 17.75, pos: [8.6, 1.5, 6.4], look: [5.7, 0.45, 0.85], fov: 42 },
  { t: 19.2, pos: [9.4, 2.0, 7.8], look: [5.4, 0.2, 0.6], fov: 44 },
];
const planeSprite = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.clearRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, W * 0.4, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.75)"); c.fillStyle = g; c.fillRect(0, H * 0.47, W * 0.42, H * 0.08);
  c.fillStyle = "#f4f6fb"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(W * 0.68, H * 0.5, W * 0.27, H * 0.08, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(W * 0.44, H * 0.46); c.lineTo(W * 0.4, H * 0.22); c.lineTo(W * 0.48, H * 0.22); c.lineTo(W * 0.56, H * 0.45); c.closePath(); c.fillStyle = "#e5233a"; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(W * 0.62, H * 0.54); c.lineTo(W * 0.56, H * 0.82); c.lineTo(W * 0.64, H * 0.82); c.lineTo(W * 0.74, H * 0.54); c.closePath(); c.fillStyle = "#d8dde8"; c.fill(); c.stroke();
};
const fleet = Array.from({ length: 34 }, (_, i) => ({ x: ((i * 37) % 60) - 26, y: ((i * 53) % 26) - 4, z: -18 - ((i * 29) % 90), s: 3 + (i % 4), d: (i % 7) * 0.06 }));
export const S5 = ({ t, f }: Ctx) => {
  const pitch = -0.16 * seg(t, PV + 0.35, 19.3, Easing.inOut(Easing.quad));
  return (<>
    <Cam t={t} keys={K5} fovKick={[PV + 0.02]} />
    <Lights warm="#ffc890" />
    <SPlane k="sky5" p={[0, 10, -130]} s={[340, 150]} px={[32, 256]} draw={grad("#2a1f6e", "#7a3a9a", "#ff7a5a", "#ffc08a")} />
    <Ball p={[30, 2, -125]} r={9} color="#ffd890" ink={0} /><GlowS p={[30, 2, -122]} r={30} color="rgba(255,170,110,1)" o={0.6} />
    {[[-20, -9, -40, 3.5], [10, -10, -30, 4], [30, -8, -60, 5], [-5, -11, -15, 3], [18, -9, -10, 2.4], [-14, -8, 4, 2.2], [6, -7, 6, 2]].map(([x, y, z, s], i) => <Cloud key={i} p={[x - (t - 16.3) * 7, y, z]} s={s} color="#ffe6d6" />)}
    {fleet.map((q, i) => { const tip = -0.35 * seg(t, PV + 0.15 + q.d, PV + 0.9 + q.d, Easing.inOut(Easing.quad)); return <SPlane key={i} k="fleet" p={[q.x + (t - 16.3) * 0.6, q.y + tip * 2, q.z]} rot={[0, 0, tip]} s={[q.s * 2, q.s]} px={[240, 120]} draw={planeSprite} />; })}
    <Plane p={[0, 0, 0]} rot={[0.04 * Math.sin(t * 1.3), 0, pitch]} color="#f4f6fb" tail="#e5233a" pilot={seg(t, PV, PV + 0.35, Easing.in(Easing.quad))} pilotHair="#1a1010" t={t} />
    <GlowS p={[5.9, 0.4, 1.0]} r={0.7} color="rgba(255,255,230,1)" o={t > PV + 0.05 && t < PV + 0.6 ? 0.9 * (1 - (t - PV - 0.05) / 0.55) : 0} />
    {void f}
  </>);
};

/* =================== S6 19.05 – 21.85  "By noon, healthcare systems were collapsing." (low angle, rooftop letters fall) =================== */
const WORD = "HEALTHCARE";
const K6: Key[] = [
  { t: 19.0, pos: [0, 2.0, 16], look: [0, 9.5, -3], fov: 58 },
  { t: 20.3, pos: [0.5, 2.0, 14.5], look: [0, 9.0, -3], fov: 58 },
  { t: 21.95, pos: [1.2, 3.4, 14.0], look: [0, 4.4, -3], fov: 58 },
];
const lf = (i: number) => 20.42 + i * 0.065 + ((i * 37) % 5) * 0.015;
export const S6 = ({ t, f }: Ctx) => {
  const lands = WORD.split("").map((_, i) => lf(i) + drop([0, 11.75, -2.8], [0, 1.0, 2.4], 26, 0.1, 0).tl);
  return (<>
    <Cam t={t} keys={K6} impacts={[[lands[0], 0.05], [lands[5], 0.04]]} />
    <Lights warm="#fffbe8" />
    <SPlane k="sky6" p={[0, 30, -70]} s={[200, 110]} px={[32, 256]} draw={grad("#1f6fff", "#5aaeff", "#bfe4ff")} />
    <Ball p={[0, 46, -40]} r={4} color="#fff3a0" ink={0} /><GlowS p={[0, 46, -38]} r={16} color="rgba(255,250,200,1)" o={0.85} />
    <Surface p={[0, 0, 0]} s={[60, 40]} rot={[-PI / 2, 0, 0]} kind="tile" a="#d9d4c8" b="#cdc8ba" unit={2} />
    <Box p={[0, 0.04, 3.5]} s={[30, 0.08, 4]} color="#4a4f63" line={1} />
    {/* the hospital */}
    <BlockS p={[0, 0, -6]} s={[13, 11, 6]} color="#f4f6fb" seed={5} lit={0.15} on="#bfe6ff" off="rgba(90,140,200,.55)" trim="#3fbfae" />
    <BlockS p={[-11, 0, -9]} s={[7, 8, 6]} color="#e8eef6" seed={8} lit={0.1} on="#bfe6ff" off="rgba(90,140,200,.55)" trim="#3fbfae" />
    <BlockS p={[11, 0, -9]} s={[7, 9, 6]} color="#e8eef6" seed={9} lit={0.1} on="#bfe6ff" off="rgba(90,140,200,.55)" trim="#3fbfae" />
    <Box p={[0, 7.6, -2.9]} s={[2.0, 2.0, 0.2]} color="#ffffff" line={4} /><Box p={[0, 7.6, -2.75]} s={[1.5, 0.45, 0.1]} color="#e5233a" line={2} /><Box p={[0, 7.6, -2.75]} s={[0.45, 1.5, 0.1]} color="#e5233a" line={2} />
    <Box p={[0, 5.3, -2.92]} s={[1.6, 1.6, 0.1]} color="#2b3350" line={3} /><ClockFace p={[0, 5.3, -2.85]} r={0.7} h={12} m={0 + (t - 19.05) * 0.3} />
    <Box p={[0, 1.6, -2.95]} s={[4.2, 3.2, 0.1]} color="#9fd4ff" line={3} /><Box p={[0, 3.45, -2.2]} s={[5.4, 0.22, 1.8]} color="#e5233a" line={3} />
    <SPlane k="er6" p={[0, 3.45, -1.28]} s={[3.6, 0.6]} px={[360, 60]} draw={label("EMERGENCY", "#e5233a", "#fff", 40, false)} />
    {/* rooftop letters: wobble, tip forward, fall, slam onto the plaza */}
    {WORD.split("").map((ch, i) => { const x = (i - 4.5) * 1.3, t0 = lf(i);
      const wob = t > 20.0 && t < t0 ? Math.sin(t * 30 + i) * 0.05 * seg(t, 20.0, t0) : 0;
      const d = drop([x, 11.75, -2.8], [(i - 4.5) * 0.12, 1.0, 2.4], 26, 0.1, t - t0);
      const spin = t < t0 ? wob : d.landed ? -PI / 2 : -Math.min(PI / 2 + PI * 2 * (i % 2), (t - t0) * (5 + (i % 3)));
      const bounce = d.landed ? Math.abs(Math.sin((t - t0 - d.tl) * 14)) * Math.exp(-(t - t0 - d.tl) * 9) * 0.4 : 0;
      return <group key={i} position={t < t0 ? [x, 11.75, -2.8] : [d.p[0], d.p[1] + bounce, d.p[2]]} rotation={[spin, 0, d.landed ? (i % 3 - 1) * 0.25 : 0]}>
        <SPlane k={"let" + ch} p={[0, 0, 0]} s={[1.15, 1.5]} px={[115, 150]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.font = "900 150px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = INK; c.strokeText(ch, W / 2, H / 2 + 8); c.fillStyle = "#e5233a"; c.fillText(ch, W / 2, H / 2 + 8); }} /></group>; })}
    {WORD.split("").map((_, i) => t > lands[i] && t < lands[i] + 0.5 ? <Spark key={"s" + i} p={[(i - 4.5) * 1.3 + (i - 4.5) * 0.12 * (lands[i] - lf(i)), 0.3, -2.8 + 2.4 * (lands[i] - lf(i))]} t={t} t0={lands[i]} dur={0.45} s={0.8} /> : null)}
    <Box p={[0, 11.2, -3.0]} s={[13.2, 0.15, 0.3]} color="#9aa3b8" line={2} />
    {/* ambulance bay */}
    {[-5.2, 5.4].map((x, i) => <group key={i} position={[x, 0, -0.6]} rotation={[0, i ? -0.25 : 0.25, 0]}>
      <Box p={[0, 1.3, 0]} s={[2.2, 2.2, 3.8]} color="#ffffff" /><Box p={[0, 0.9, 1.92]} s={[2.0, 0.25, 0.02]} color="#e5233a" line={1} />
      <Box p={[0, 2.5, 1.2]} s={[1.6, 0.2, 0.3]} color={Math.sin(t * 14 + i * 2) > 0 ? "#ff2a2a" : "#2f6bff"} line={2} />
      <GlowS p={[0, 2.7, 1.4]} r={1.2} color={Math.sin(t * 14 + i * 2) > 0 ? "rgba(255,40,40,1)" : "rgba(60,120,255,1)"} o={0.6} />
      {[-0.9, 0.9].map((z) => [-1.0, 1.0].map((xx) => <Cyl key={z + "," + xx} p={[xx, 0.35, z * 1.4]} rt={0.35} h={0.25} rot={[0, 0, PI / 2]} color="#1b1b2a" line={1} />))}</group>)}
    <Tree p={[-9, 0, -1]} s={1.3} /><Tree p={[9, 0, -1.5]} s={1.2} /><StreetLamp p={[-7.5, 0, 1.5]} on={0} /><StreetLamp p={[7.5, 0, 1.5]} on={0} flip />
    <Barrier p={[-2.8, 0, 1.6]} w={2.2} /><Barrier p={[2.8, 0, 1.6]} w={2.2} /><Bin p={[4, 0, -2.2]} />
    {void f}
  </>);
};

/* =================== S7 21.85 – 23.40  "Supply chains stalled." (high angle over a conveyor) =================== */
const TS = 22.72;
const K7: Key[] = [
  { t: 21.8, pos: [3.2, 9.6, 9.4], look: [0, 0.8, -1], fov: 50 },
  { t: 23.6, pos: [2.2, 7.6, 7.6], look: [0, 0.9, -1], fov: 50 },
];
const tags = ["FOOD", "MEDS", "MILK", "FUEL", "FOOD", "PARTS", "MEDS", "BABY", "FOOD", "MEDS"];
export const S7 = ({ t, f }: Ctx) => {
  const run = Math.min(t, TS) - 21.6, jolt = t > TS ? 0.18 * Easing.out(Easing.cubic)(clamp((t - TS) / 0.18)) : 0;
  const warn = t > TS;
  return (<>
    <Cam t={t} keys={K7} impacts={[[TS, 0.03]]} />
    <Lights warm="#ffe2b0" />
    <Surface p={[0, 0, -2]} s={[30, 24]} rot={[-PI / 2, 0, 0]} kind="tile" a="#a9adb8" b="#9ea2ad" unit={2.4} />
    <Surface p={[0, 4.5, -9]} s={[30, 9]} kind="brick" a="#8a5a4a" b="#7e5042" unit={1.4} />
    <Box p={[0, 0.02, 1.9]} s={[22, 0.04, 0.2]} color="#ffd23a" line={1} />
    {/* conveyor */}
    <Box p={[0, 1.0, 0]} s={[18, 0.28, 1.5]} color="#2b3350" />{[-1, 1].map((sd) => <Box key={sd} p={[0, 1.22, sd * 0.78]} s={[18, 0.18, 0.08]} color="#ffc23a" line={2} />)}
    {[-8, -4, 0, 4, 8].map((x) => <Box key={x} p={[x, 0.45, 0]} s={[0.25, 0.9, 1.3]} color="#5a6278" line={2} />)}
    {Array.from({ length: 22 }, (_, i) => <Box key={i} p={[-8.8 + ((i * 0.82 + run * 2.4) % 18), 1.15, 0]} s={[0.05, 0.02, 1.4]} color="#4a5270" line={0} />)}
    {/* boxes ride the belt, then jolt and tilt when it stalls; the front one tips off the end */}
    {tags.map((tg, i) => { const x = -8.2 + i * 1.75 + run * 2.4 + jolt * (1 + (i % 3) * 0.2); if (x > 9.6) return null;
      const edge = x > 8.3, fall = edge ? drop([8.6, 1.6, 0], [1.2, 0.5, 0.3], 18, 0.42, t - (TS + 0.05)) : null;
      const tilt = t > TS ? Math.sin(clamp((t - TS) / 0.35) * PI) * 0.18 : 0;
      return <group key={i} position={fall ? fall.p : [x, 1.62, 0]} rotation={[0, 0.03 * i, fall ? -clamp((t - TS) * 4) * PI / 2 : -tilt]}>
        <Box p={[0, 0, 0]} s={[1.1, 0.75, 0.95]} color="#c8935a" /><Box p={[0, 0.38, 0]} s={[0.2, 0.02, 0.96]} color="#e8c48a" line={1} />
        <SPlane k={"tag" + tg} p={[0, 0.39, 0.12]} rot={[-PI / 2, 0, 0]} s={[0.8, 0.36]} px={[160, 72]} draw={label(tg, "#fffaf0", tg === "MEDS" ? "#e5233a" : "#1d2f66", 44)} /></group>; })}
    {/* stall sign + warning beacon */}
    <group position={[0, 4.4, -2.6]}><Cyl p={[-1.6, 1.2, 0]} rt={0.02} h={2.4} color="#2b3350" line={1} /><Cyl p={[1.6, 1.2, 0]} rt={0.02} h={2.4} color="#2b3350" line={1} />
      <SPlane k={warn ? "stall1" : "stall0"} p={[0, 0, 0]} s={[3.6, 1.0]} px={[360, 100]} draw={warn ? label("STALLED", "#ffb020", "#1b1b2a", 64) : label("LINE 4  RUNNING", "#2fd46a", "#0b2a16", 44)} /></group>
    <group position={[-8.6, 0, -0.2]}><Cyl p={[0, 1.6, 0]} rt={0.1} h={3.2} color="#2b3350" line={2} /><Ball p={[0, 3.35, 0]} r={0.3} color={warn ? "#ffa020" : "#5a4a2a"} />
      {warn ? <GlowS p={[0, 3.4, 0.2]} r={1.6} color="rgba(255,160,40,1)" o={0.4 + 0.35 * Math.max(0, Math.sin(t * 14))} /> : null}</group>
    {/* racks, forklift (empty seat), truck at the dock */}
    {[-7, -1.5, 4].map((x, i) => <group key={i} position={[x, 0, -7.6]}>{[0, 1.6, 3.2, 4.8].map((y) => <Box key={y} p={[0, y + 0.1, 0]} s={[4.6, 0.12, 1.2]} color="#ff7a29" line={2} />)}{[-2.2, 2.2].map((xx) => <Box key={xx} p={[xx, 2.6, 0]} s={[0.14, 5.2, 1.2]} color="#3f6fae" line={2} />)}{[0, 1.6, 3.2].map((y, r) => [-1.5, -0.4, 0.7, 1.6].map((xx, k) => (r + k + i) % 4 === 3 ? null : <Box key={y + "," + xx} p={[xx, y + 0.62, 0]} s={[0.9, 0.9, 0.9]} color={(r + k) % 2 ? "#c8935a" : "#b8834a"} line={2} />))}</group>)}
    <group position={[-5.2, 0, -3.6]} rotation={[0, 0.5, 0]}><Box p={[0, 0.8, 0]} s={[1.6, 0.9, 1.2]} color="#ffc23a" /><Box p={[-0.4, 1.4, 0]} s={[0.5, 0.4, 0.8]} color="#2b2236" line={2} /><Box p={[0.9, 1.6, 0]} s={[0.12, 3.0, 1.0]} color="#2b3350" line={2} /><Box p={[1.3, 0.25, 0]} s={[0.9, 0.08, 0.9]} color="#5a6278" line={2} />
      {[-0.5, 0.5].map((x) => <Cyl key={x} p={[x, 0.3, 0.62]} rt={0.3} h={0.2} rot={[PI / 2, 0, 0]} color="#1b1b2a" line={1} />)}</group>
    <group position={[7.4, 0, -4.4]}><Box p={[0, 2.0, 0]} s={[3.0, 3.2, 3.6]} color="#f7f4ea" /><Box p={[0, 2.0, 1.81]} s={[2.6, 2.8, 0.02]} color="#2b2236" line={2} /><SPlane k="dock" p={[0, 4.1, 1.85]} s={[2.0, 0.5]} px={[200, 50]} draw={label("DOCK 3", "#1d2f66", "#fff", 30)} /></group>
    {[[-3, 3.2], [3.5, 3.0], [6.5, 2.4]].map(([x, z], i) => <Cyl key={i} p={[x, 0.35, z]} rt={0.05} rb={0.3} h={0.7} color="#ff7a29" line={2} />)}
    {[[-2.6, -3.4], [2.6, -3.0]].map(([x, z], i) => <Box key={i} p={[x, 0.12, z]} s={[1.4, 0.24, 1.2]} color="#b07a4a" line={2} />)}
    <HangLamp p={[-4, 7.6, -1]} color="#2f8c5a" /><HangLamp p={[4, 7.6, -1]} color="#2f8c5a" />
    {/* workers */}
    <Person p={[-2.2, 0, 1.7]} h={3.4} look={men[3]} f={f} pose={{ mood: warn ? "worry" : "deadpan", arms: warn ? "shrug" : undefined, armK: seg(t, TS + 0.1, TS + 0.35), lookX: 0.6, sweat: warn ? 0.6 : 0 }} />
    <Person p={[2.6, 0, 1.9]} h={3.4} look={men[1]} f={f} pose={{ mood: warn ? "gulp" : "smile", arms: warn ? "head" : undefined, armK: seg(t, TS + 0.2, TS + 0.45), lookX: 1, nerv: warn ? 0.6 : 0 }} />
  </>);
};

/* =================== S8 23.40 – 25.60  "Critical care units were overwhelmed." (orbit around one doctor) =================== */
const K8: Key[] = [
  { t: 23.35, pos: [-5.6, 3.6, 6.2], look: [0, 2.0, 0], fov: 52 },
  { t: 24.5, pos: [-1.0, 3.4, 7.2], look: [0, 2.0, 0], fov: 50 },
  { t: 25.8, pos: [3.6, 3.0, 5.6], look: [0, 1.9, 0], fov: 48 },
];
const beds = [-2.2, -1.3, -0.45, 0.45, 1.3, 2.2].map((a, i) => ({ a: a * 0.62 + PI, r: 4.2 + (i % 2) * 0.4, i }));
const docM: Look = { ...doc, hair: "messy", hairColor: "#3b2416", glasses: true };
export const S8 = ({ t, f }: Ctx) => {
  const over = t > 24.6;
  return (<>
    <Cam t={t} keys={K8} fovKick={[24.66]} />
    <Lights warm="#e8fff8" />
    <Surface p={[0, 0, -2]} s={[24, 22]} rot={[-PI / 2, 0, 0]} kind="tile" a="#cfe3f0" b="#c0d8e8" unit={1.4} />
    <Surface p={[0, 4.5, -8]} s={[24, 9]} kind="plain" a="#7fd0c8" b="#7fd0c8" /><Surface p={[-9, 4.5, -2]} s={[22, 9]} rot={[0, PI / 2, 0]} kind="plain" a="#72c6bd" b="#72c6bd" />
    <Box p={[0, 0.3, -7.9]} s={[24, 0.6, 0.1]} color="#3f8f88" line={2} />
    {/* BEDS FREE board */}
    <group position={[0, 5.5, -6.2]}><Cyl p={[-1.8, 1.0, 0]} rt={0.02} h={2} color="#2b3350" line={1} /><Cyl p={[1.8, 1.0, 0]} rt={0.02} h={2} color="#2b3350" line={1} />
      <Box p={[0, 0, -0.06]} s={[4.4, 1.3, 0.1]} color="#1b1b2a" line={3} />
      <SPlane k={Math.sin(t * 10) > 0 ? "bf1" : "bf0"} p={[0, 0, 0]} s={[4.2, 1.1]} px={[420, 110]} draw={(c, W, H) => { c.fillStyle = "#12151f"; c.fillRect(0, 0, W, H); c.fillStyle = "#9fb4ff"; c.font = "900 40px Inter, Arial"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("ICU BEDS FREE", 20, H / 2); c.fillStyle = Math.sin(t * 10) > 0 ? "#ff3b3b" : "#7a1a1a"; c.font = "900 84px Inter, Arial"; c.textAlign = "right"; c.fillText("0", W - 24, H / 2 + 4); }} /></group>
    {/* ring of beds, every monitor ringing */}
    {beds.map(({ a, r, i }) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return <group key={i} position={[x, 0, z]} rotation={[0, a, 0]}>
      <Box p={[0, 0.55, 0]} s={[1.4, 0.3, 2.6]} color="#f4f6fb" /><Box p={[0, 0.72, 0.35]} s={[1.3, 0.22, 1.7]} color={["#7fb4ff", "#ffb0c8", "#a8e6a0"][i % 3]} line={2} />
      <Box p={[0, 0.74, -0.95]} s={[1.0, 0.18, 0.5]} color="#ffffff" line={2} /><Ball p={[0, 1.05, -0.9]} r={0.3} color="#ffffff" />
      <Box p={[0, 1.0, -1.32]} s={[1.5, 1.0, 0.1]} color="#9aa3b8" line={2} />{[-0.6, 0.6].map((xx) => [-1.1, 1.1].map((zz) => <Cyl key={xx + "," + zz} p={[xx, 0.2, zz]} rt={0.05} h={0.4} color="#5a6278" line={1} />))}
      <group position={[0.95, 0, -1.2]}><Cyl p={[0, 0.9, 0]} rt={0.05} h={1.8} color="#9aa3b8" line={1} />
        <CanvasPlane p={[0, 2.0, 0.05]} rot={[0, PI, 0]} s={[0.9, 0.6]} px={[120, 80]} frame="#2b3350" draw={(c, W, H) => { c.fillStyle = "#0b1420"; c.fillRect(0, 0, W, H); const red = Math.sin(t * 9 + i) > 0; c.strokeStyle = red ? "#ff3b3b" : "#31d46a"; c.lineWidth = 4; c.beginPath(); for (let k = 0; k <= 40; k++) { const u = (k / 40 + t * 0.8 + i * 0.13) % 1; const spike = u > 0.45 && u < 0.52 ? (u < 0.48 ? -1 : 1) * 26 : 0; const y = H * 0.55 + spike; k ? c.lineTo(k * W / 40, y) : c.moveTo(0, y); } c.stroke(); c.fillStyle = red ? "#ff3b3b" : "#31d46a"; c.font = "900 22px Inter, Arial"; c.fillText(red ? "ALARM" : "HR 132", 8, 22); }} />
        {Math.sin(t * 9 + i) > 0 ? <GlowS p={[0, 2.0, -0.3]} r={0.8} color="rgba(255,40,40,1)" o={0.5} /> : null}</group></group>; })}
    {/* overflow: gurneys queueing at the doors */}
    <Box p={[5.5, 2.2, -7.85]} s={[3.0, 4.4, 0.1]} color="#5aa8e0" line={3} />
    {[0, 1].map((k) => <group key={k} position={[4.4 + k * 1.9, 0, -5.6 + k * 0.6]} rotation={[0, 0.2, 0]}><Box p={[0, 0.8, 0]} s={[0.9, 0.2, 2.2]} color="#f4f6fb" /><Box p={[0, 0.98, 0.3]} s={[0.85, 0.2, 1.4]} color="#ffd08a" line={2} /><Ball p={[0, 1.2, -0.75]} r={0.26} color="#ffffff" /></group>)}
    <IVStand p={[-3.2, 0, -1.2]} /><IVStand p={[3.0, 0, -1.6]} /><Plant p={[-7.8, 0, -6.8]} s={1.1} /><Monitor p={[-7.2, 1.4, -2.5]} rot={[0, PI / 2, 0]} s={1.2} screen="#1c2a5a" />
    <Box p={[-7.2, 0.7, -2.5]} s={[1.2, 1.4, 2.0]} color="#e8eef6" />
    {/* the one doctor, frantic between monitors */}
    <Person p={[0, 0, 0]} h={3.7} look={docM} f={f} pose={{ mood: over ? "gulp" : "worry", armR: [0.3, 0.55 + 0.12 * Math.sin(t * 9)], armL: [-0.3, 0.52 + 0.12 * Math.cos(t * 9)], armRK: 1, armLK: 1, lookX: Math.sin(t * 5.5), nerv: over ? 0.85 : 0.45, sweat: 1, squash: t > 24.64 && t < 24.82 ? -0.07 : 0, hunch: over ? 0.6 : 0.2 }} />
    {void lerp}
  </>);
};
