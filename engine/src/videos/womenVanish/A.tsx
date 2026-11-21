// WomenVanish S1–S3: station at 6:14 (vanish + extinction clock), "mid-" whip pan (bus stop / car / airliner), hospital corridor alarms.
import React from "react";
import { Easing } from "remotion";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../../style/toon";
import { Person, Lights, Clock, seg, lerp, clamp, V3 } from "../../style/kit";
import { Plant, Frame, Monitor, Chair } from "../../style/props";
import { Cam, Key, camAt, FaceGroup, hand, Bench, Bin, StreetLamp, Mug, SpotCone, Barrier } from "../../style/extra";
import { SPlane, GlowS, DustS, Poof, Bubble, Tree, Car, Plane, Cloud, IVStand, BlockS } from "../../style/extra2";
import { Ctx, PI, WALK, grad, label, drop, jumpBack, coast, vk, toWorld, yawTo, women, men, nurses, doc } from "./common";

/* ---------- split-flap board helpers ---------- */
const GLY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const flap = (c: CanvasRenderingContext2D, txt: string, x: number, y: number, cw: number, ch: number, col: string, scr: number, seed: number) => {
  for (let i = 0; i < txt.length; i++) {
    const cx = x + i * (cw + 4); c.fillStyle = "#20242f"; c.fillRect(cx, y, cw, ch);
    let g = txt[i]; if (scr > 0 && g !== " " && ((i * 7 + seed) % 10) / 10 < scr) g = GLY[(seed * 13 + i * 31) % GLY.length];
    c.fillStyle = col; c.font = `900 ${Math.round(ch * 0.78)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(g, cx + cw / 2, y + ch / 2 + 2);
    c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(cx, y + ch / 2 - 1.5, cw, 3);
  }
};

/* =================== S1 0 – 6.45  "At 6:14 AM, every woman on Earth vanished, and humanity's extinction clock started ticking." =================== */
const TV = 2.86;
const K1: Key[] = [
  { t: 0, pos: [0.6, 2.3, 11.5], look: [0, 3.6, -2], fov: 56 },
  { t: 2.6, pos: [0.3, 2.2, 10.6], look: [0, 3.4, -2], fov: 56 },
  { t: 3.75, pos: [0.2, 2.35, 10.2], look: [0, 3.5, -2], fov: 56 },
  { t: 5.1, pos: [0, 5.0, 6.8], look: [0, 7.1, -8.8], fov: 52 },
  { t: 6.6, pos: [0, 6.4, 5.0], look: [0, 7.25, -8.8], fov: 50 },
];
const H1 = 3.6;
const w3x = (t: number) => -5.5 + 1.3 * Math.min(t, TV + 0.12);
export const S1 = ({ t, f }: Ctx) => {
  const W1: V3 = [-1.5, 0, 1.6], M1b: V3 = [-3.3, 0, 0.8], W2: V3 = [1.6, 0, 0.6], M2: V3 = [3.3, 0, -0.8], M3: V3 = [0.2, 0, -3.6];
  const d1 = TV, d2 = TV + 0.07, d3 = TV + 0.12;
  const W3: V3 = [w3x(t), 0, -2.2];
  // coffee mug (W1) and phone (W2) fall when their holders vanish
  const tdM = d1 + 0.12, camM = camAt(tdM, K1).pos, mugLoc = hand(H1, [0.2, 0.45], 0, false, 0.14).map((v, i) => i === 1 ? v + 0.12 : v) as V3;
  const mc = drop(toWorld(W1, mugLoc, camM), [0.2, 1.2, 0.4], 20, 0.18, t - tdM), puddle = mc.landed ? seg(t, tdM + mc.tl, tdM + mc.tl + 0.6) : 0;
  const tdP = d2 + 0.12, camP = camAt(tdP, K1).pos, phLoc = hand(H1, [0.2, 0.76], 0, false, 0.12);
  const pc = drop(toWorld(W2, phLoc, camP), [0.3, 0.6, 0.3], 20, 0.04, t - tdP);
  // suitcase (W3) keeps rolling, then tips over backwards
  const sx = t < d3 ? W3[0] - 0.68 : coast(w3x(d3) - 0.68, 1.3, 1.7, t - d3), tip = Easing.out(Easing.bounce)(seg(t, d3 + 0.5, d3 + 0.95, Easing.linear));
  // men react
  const jb = jumpBack(t, TV + 0.32), M1: V3 = [M1b[0] - 0.5 * jb.jt, jb.air, M1b[2]];
  const shock = t > TV + 0.28;
  const board = (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = "#12151f"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c9a24a"; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = "#ffc23a"; c.font = "900 44px Inter, Arial"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("DEPARTURES", 30, 62);
    const flip = seg(t, 0.2, 0.34, Easing.linear), mm = t < 0.27 ? "13" : "14", sy = Math.abs(Math.cos(flip * PI));
    c.save(); c.translate(W - 175, 62); c.scale(1, flip > 0 && flip < 1 ? Math.max(0.08, sy) : 1); c.fillStyle = "#000"; c.fillRect(-150, -46, 300, 92);
    c.fillStyle = "#fff"; c.font = "900 84px Inter, Arial"; c.textAlign = "center"; c.fillText(`06:${mm}`, 0, 4); c.restore();
    c.fillStyle = "#e5233a"; c.beginPath(); c.arc(W - 345, 62, 10 * (Math.sin(t * 6) > 0 ? 1 : 0.4), 0, 7); c.fill();
    const scr = t > 4.45 && t < 5.0 ? 1 - seg(t, 4.75, 5.0, Easing.linear) : 0, sd = Math.floor(t * 30);
    if (t < 4.75) {
      const rows: [string, string, string][] = [["0620", "KYOTO", "ON TIME"], ["0624", "OSAKA", "ON TIME"], ["0631", "NAGOYA", "BOARDING"]];
      rows.forEach(([tm, ds, st], r) => { const y = 132 + r * 96; flap(c, tm, 30, y, 40, 70, "#fff", scr, sd + r * 5); flap(c, ds, 220, y, 40, 70, "#fff", scr, sd + r * 9); c.fillStyle = scr > 0.3 ? "#888" : "#31d46a"; c.font = "900 30px Inter, Arial"; c.textAlign = "right"; c.fillText(st, W - 30, y + 38); });
    } else {
      flap(c, "HUMANITY", 30, 132, 46, 72, "#ffffff", scr, sd); flap(c, "EXTINCTION", 30, 222, 46, 72, "#ff3b3b", scr, sd + 3);
      const left = Math.max(0, 359999.9 - Math.max(0, t - 5.96) * 10 * 6.5); const hh = Math.floor(left / 3600), mi = Math.floor((left % 3600) / 60), ss = Math.floor(left % 60), te = Math.floor((left * 10) % 10);
      const txt = t < 5.96 ? "--:--:--.-" : `${String(hh).padStart(2, "0")}:${String(mi).padStart(2, "0")}:${String(ss).padStart(2, "0")}.${te}`;
      const pulse = t > 5.96 ? 0.75 + 0.25 * Math.sin(t * 18) : 0.6; c.globalAlpha = pulse; flap(c, txt, 30, 318, 58, 98, "#ff3b3b", scr, sd + 7); c.globalAlpha = 1;
    }
  };
  return (<>
    <Cam t={t} keys={K1} fovKick={[0.24, 5.98]} />
    <Lights warm="#ffd2a8" />
    {/* concourse shell */}
    <Surface p={[0, 0, -2]} s={[40, 30]} rot={[-PI / 2, 0, 0]} kind="marble" a="#ead7c2" b="#dcc4ab" unit={2.0} />
    <Surface p={[0, 8, -9]} s={[40, 16]} kind="brick" a="#d9a27a" b="#cc946c" unit={1.4} />
    <Box p={[0, 0.25, -8.9]} s={[40, 0.5, 0.2]} color="#7a4a32" line={3} />
    {[-8.6, 8.6].map((x, i) => <group key={i}><SPlane k="win1" p={[x, 6.2, -8.85]} s={[4, 8]} px={[100, 200]} frame="#5a3a2a" draw={(c, W, H) => { grad("#3a3a8a", "#ff8a6a", "#ffd08a")(c, W, H); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); for (let k = 1; k < 4; k++) { c.moveTo(0, H * k / 4); c.lineTo(W, H * k / 4); } c.stroke(); }} />
      <SPlane k="shaft1" p={[x * 0.75, 3.5, -5]} s={[3.2, 10]} rot={[0, 0, x > 0 ? 0.5 : -0.5]} px={[64, 256]} additive draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,210,150,.28)"); g.addColorStop(1, "rgba(255,210,150,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} /></group>)}
    {/* the departures board */}
    <Box p={[0, 7.3, -8.95]} s={[7.5, 4.9, 0.3]} color="#2b2236" />
    <CanvasPlane p={[0, 7.3, -8.75]} s={[7, 4.4]} px={[700, 440]} draw={board} />
    <GlowS p={[0, 7.3, -8.4]} r={4.5} color={t > 5.96 ? "rgba(255,60,60,1)" : "rgba(255,220,160,1)"} o={t > 5.96 ? 0.18 + 0.08 * Math.sin(t * 18) : 0.1} />
    {[-3.2, 3.2].map((x) => <Cyl key={x} p={[x, 10.6, -8.6]} rt={0.03} h={1.8} color="#2b3350" line={1} />)}
    {/* pillars, gates, train, dressing */}
    {[[-5.6, -5.5], [5.6, -5.5], [-5.8, 2.5], [5.8, 2.5]].map(([x, z], i) => <group key={i}><Cyl p={[x, 4.5, z]} rt={0.55} h={9} color="#3fa08a" /><Cyl p={[x, 0.3, z]} rt={0.75} h={0.6} color="#c9a24a" line={3} /></group>)}
    {[-3, -1.5, 1.5, 3].map((x) => <group key={x}><Box p={[x, 0.55, -6.6]} s={[0.35, 1.1, 1.3]} color="#9aa3b8" line={3} /><Box p={[x, 1.12, -6.6]} s={[0.4, 0.08, 1.35]} color="#2b3350" line={2} /><GlowS p={[x, 1.25, -5.9]} r={0.3} color="rgba(60,255,120,1)" o={0.7} /></group>)}
    <group position={[9.2, 0, -2]}><Box p={[0, 2.0, 0]} s={[3, 3.4, 18]} color="#e9eef7" /><Box p={[-1.51, 1.1, 0]} s={[0.02, 0.35, 18]} color="#e5233a" line={1} />
      {[-6, -3, 0, 3, 6].map((z) => <Box key={z} p={[-1.52, 2.5, z]} s={[0.02, 1.0, 1.8]} color="#2a3a6a" line={3} />)}</group>
    <Box p={[6.6, 0.02, -2]} s={[0.45, 0.04, 22]} color="#ffd23a" line={2} />
    <Bench p={[-6.2, 0, -1.5]} rotY={PI / 2} /><Bin p={[-4.8, 0, 3.6]} /><Plant p={[4.6, 0, -7.6]} s={1.3} /><Plant p={[-4.6, 0, -7.6]} s={1.3} />
    <group position={[-7.6, 0, -5.6]}><Box p={[0, 1.4, 0]} s={[1.4, 2.8, 1]} color="#e5233a" /><SPlane k="vend" p={[0, 1.6, 0.51]} s={[1.1, 1.8]} px={[110, 180]} draw={(c, W, H) => { c.fillStyle = "#cfefff"; c.fillRect(0, 0, W, H); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { c.fillStyle = ["#2f8cff", "#ffc23a", "#2fd46a", "#ff7aa8"][(r + k) % 4]; c.fillRect(10 + k * 32, 12 + r * 42, 24, 30); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(10 + k * 32, 12 + r * 42, 24, 30); } }} /></group>
    <Frame p={[-4.2, 3.6, -8.85]} s={[1.6, 2.2]} art={1} /><Frame p={[4.2, 3.6, -8.85]} s={[1.6, 2.2]} art={2} />
    <group position={[3.2, 5.4, -3]}><Cyl p={[-0.8, 1.1, 0]} rt={0.02} h={2.2} color="#2b3350" line={1} /><Cyl p={[0.8, 1.1, 0]} rt={0.02} h={2.2} color="#2b3350" line={1} /><SPlane k="plat3" p={[0, 0, 0]} s={[2.4, 0.6]} px={[300, 75]} draw={label("PLATFORM 3 →", "#1d2f66", "#fff", 38)} /></group>
    <DustS t={t} c={[0, 1.0, -2]} area={[5, 5, 4]} color="rgba(255,220,170,.9)" />
    {/* --- women (vanish) --- */}
    <Person p={W1} h={H1} look={women[0]} f={f} pose={{ mood: Math.sin(t * 4) > 0.2 ? "laugh" : "smile", talking: t < d1, lookX: -1, armR: [0.2, 0.45], vanish: vk(t, d1) }} shadow={vk(t, d1) < 0.6} />
    {t < tdM ? <FaceGroup p={W1}><Mug p={mugLoc} s={1.25} color="#fff6e0" /></FaceGroup> : <Mug p={mc.p} rot={[0, 0, mc.landed ? PI / 2 : -(t - tdM) * 8]} s={1.25} color="#fff6e0" />}
    {puddle > 0 ? <SPlane k="pud" p={[mc.p[0] + 0.25, 0.025, mc.p[2] + 0.1]} rot={[-PI / 2, 0, 0]} s={[1.3 * puddle + 0.01, 0.9 * puddle + 0.01]} px={[128, 96]} draw={(c, W, H) => { c.fillStyle = "#6a3a1a"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.45, H * 0.4, 0, 0, 7); c.fill(); c.stroke(); }} /> : null}
    <Person p={W2} h={H1} look={women[1]} f={f} pose={{ mood: "smile", talking: t < d2, lookX: 0.4, armR: [0.2, 0.76], vanish: vk(t, d2) }} shadow={vk(t, d2) < 0.6} />
    {t < tdP ? <FaceGroup p={W2}><Box p={phLoc} s={[0.16, 0.32, 0.05]} color="#1b1b2a" line={2} /></FaceGroup> : <Box p={pc.p} s={[0.16, 0.32, 0.05]} rot={[pc.landed ? -PI / 2 : (t - tdP) * 7, 0, 0.4]} color="#1b1b2a" line={2} />}
    <Person p={W3} h={H1} look={women[2]} f={f} pose={{ mood: "smile", walk: (W3[0] + 5.5) * WALK, speed: 0.7, armL: [-0.2, 0.36], lookX: 0.6, vanish: vk(t, d3) }} shadow={vk(t, d3) < 0.6} />
    <group position={[sx - 0.37, 0, -2.2]} rotation={[0, 0, tip * PI * 0.47]}><group position={[0.37, 0, 0]}>
      <Box p={[0, 0.66, 0]} s={[0.74, 1.04, 0.42]} color="#ffc23a" /><Box p={[0, 0.66, 0.22]} s={[0.6, 0.06, 0.02]} color="#c08a1a" line={1} />
      <Cyl p={[0.28, 1.25, 0]} rt={0.03} h={0.24} color="#2b3350" line={1} /><Box p={[0.28, 1.37, 0]} s={[0.2, 0.06, 0.08]} color="#2b3350" line={1} />
      {[-0.25, 0.25].map((x) => <Cyl key={x} p={[x, 0.08, 0]} rt={0.08} h={0.1} rot={[PI / 2, 0, 0]} color="#1b1b2a" line={1} />)}</group></group>
    {[[W1, d1], [W2, d2], [W3, d3]].map(([P, d], i) => <Poof key={i} p={[(P as V3)[0], H1 * 0.62, (P as V3)[2] + 0.2]} t={t} t0={(d as number) + 0.16} />)}
    {/* --- men (stay, react) --- */}
    <Person p={M1} sy={0} h={H1} look={men[0]} f={f} pose={{ mood: !shock ? "smile" : "shock", lookX: shock ? 1 : 1, squash: jb.sq, air: jb.air > 0 ? 1 : 0, arms: t > TV + 0.75 ? "head" : undefined, armK: seg(t, TV + 0.75, TV + 0.95), nerv: shock ? 0.7 : 0, sweat: t > TV + 0.8 ? 1 : 0 }} />
    <Person p={M2} h={H1} look={men[1]} f={f} pose={{ mood: shock ? "shock" : "smile", lookX: shock ? -Math.sin(f * 0.2) : -0.5, arms: shock ? "shrug" : undefined, armK: seg(t, TV + 0.35, TV + 0.6), nerv: shock ? 0.6 : 0 }} />
    <Person p={M3} h={H1} look={men[3]} f={f} pose={{ mood: shock ? (t > 4.9 ? "gulp" : "shock") : "deadpan", lookX: t > 4.9 ? 0 : 0.3, arms: shock ? "chest" : undefined, armK: seg(t, TV + 0.4, TV + 0.6), sweat: t > 4.9 ? 0.8 : 0 }} />
    {void yawTo}
  </>);
};

/* =================== S2 6.45 – 9.05  "Mid-sentence. Mid-drive. Mid-flight." (whip pan right -> left) =================== */
const SEN = 6.82, DRV = 7.62, FLT = 8.42;
const K2: Key[] = [
  { t: 6.4, pos: [0.3, 3.0, 9.0], look: [-0.1, 2.75, 0], fov: 52 },
  { t: 7.12, pos: [0.0, 3.0, 8.8], look: [-0.3, 2.7, 0], fov: 52 },
  { t: 7.36, pos: [-14.6, 2.5, 6.6], look: [-16.2, 1.6, 0], fov: 50 },
  { t: 7.98, pos: [-17.4, 2.5, 6.6], look: [-19.2, 1.7, 0], fov: 50 },
  { t: 8.2, pos: [-27.6, 6.6, 3.0], look: [-29.6, 5.75, -2.4], fov: 50 },
  { t: 9.2, pos: [-27.6, 6.4, 3.6], look: [-29.4, 5.45, -2.4], fov: 50 },
];
const carX = (t: number) => -16 - 5 * (t - 7.43);
export const S2 = ({ t, f }: Ctx) => {
  const W: V3 = [-0.75, 0, 0.3], M: V3 = [0.9, 0, 0.5];
  const typed = (t - 6.42) * 24, cut = t > SEN;
  const cx = carX(t), drift = seg(t, DRV + 0.1, 8.3), cyaw = PI + 0.16 * drift * Math.sin((t - DRV) * 4.5), cz = 0.7 * drift;
  const dP: V3 = [cx, 0.62, 0.45 + cz], pP: V3 = [cx, 0.62, -0.45 + cz];
  const px = -34 + 1.2 * (t - 8.05), pitch = -0.12 * seg(t, FLT + 0.2, 9.1, Easing.inOut(Easing.quad)), bank = 0.1 * seg(t, FLT + 0.2, 9.1);
  return (<>
    <Cam t={t} keys={K2} />
    <Lights warm="#fff2d8" />
    <SPlane k="sky2" p={[-16, 18, -50]} s={[160, 70]} px={[32, 256]} draw={grad("#3f8fff", "#7fc4ff", "#d6efff")} />
    <GlowS p={[-36, 16, -45]} r={9} color="rgba(255,240,200,1)" o={0.7} />
    {/* ground: sidewalk + road */}
    <Surface p={[-9, 0, -4]} s={[38, 12]} rot={[-PI / 2, 0, 0]} kind="tile" a="#d9cbb5" b="#cdbea6" unit={1.4} />
    <Surface p={[-9, 0.005, 3.5]} s={[38, 5]} rot={[-PI / 2, 0, 0]} kind="tile" a="#4a4f63" b="#454a5d" unit={3} />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} p={[6 - i * 3.2, 0.02, 3.5]} s={[1.6, 0.03, 0.14]} color="#fff6d0" line={1} />)}
    <Box p={[-9, 0.08, 1.0]} s={[38, 0.16, 0.3]} color="#b8b0a0" line={2} />
    {[[-6, -12, 9, "#e0a86a"], [3, -12, 11, "#7a9ad8"], [-22, -12, 10, "#c27a8a"], [-14, -13, 13, "#8acaa0"]].map(([x, z, hh, col], i) => <BlockS key={i} p={[x as number, 0, z as number]} s={[7, hh as number, 4]} color={col as string} seed={i + 2} lit={0.2} off="rgba(40,40,80,.35)" />)}
    {/* A: bus stop */}
    <group position={[0, 0, -1.0]}>
      <Box p={[0, 4.4, 0]} s={[4.2, 0.18, 1.8]} color="#2f6bff" />{[-1.95, 1.95].map((x) => <Box key={x} p={[x, 2.2, -0.6]} s={[0.14, 4.4, 0.14]} color="#2b3350" line={2} />)}
      <mesh position={[0, 2.3, -0.75]}><planeGeometry args={[3.8, 3.6]} /><meshBasicMaterial color="#cfefff" transparent opacity={0.25} depthWrite={false} /></mesh>
      <SPlane k="adA" p={[1.2, 2.4, -0.7]} s={[1.3, 2.0]} px={[130, 200]} frame="#2b3350" draw={(c, W, H) => { grad("#ff7aa8", "#ffc23a")(c, W, H); c.fillStyle = "#fff"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText("SALE", W / 2, H * 0.3); c.beginPath(); c.arc(W / 2, H * 0.65, 30, 0, 7); c.fill(); }} />
      <Bench p={[-0.6, 0, -0.35]} /></group>
    <SPlane k="busS" p={[-2.6, 3.8, -0.2]} s={[0.9, 0.9]} px={[90, 90]} draw={label("BUS", "#ffc23a", "#1d2f66", 30)} /><Cyl p={[-2.6, 1.7, -0.25]} rt={0.05} h={3.4} color="#2b3350" line={1} />
    <StreetLamp p={[3.2, 0, -1.6]} on={0} /><Tree p={[-4.2, 0, -3]} s={1.1} /><Bin p={[2.4, 0, 0.0]} />
    <Person p={W} h={3.6} look={women[3]} f={f} pose={{ mood: "smile", talking: !cut, lookX: 1, armL: [-0.24, 0.55], armLK: cut ? 0 : 0.5 + 0.5 * Math.sin(t * 7), vanish: vk(t, SEN) }} shadow={vk(t, SEN) < 0.6} />
    <Poof p={[W[0], 2.2, W[2] + 0.2]} t={t} t0={SEN + 0.15} />
    <Person p={M} h={3.6} look={men[2]} f={f} pose={{ mood: t < SEN + 0.15 ? "smile" : "shock", lookX: -1, squash: t > SEN + 0.15 && t < SEN + 0.3 ? -0.08 : 0, arms: t > SEN + 0.25 ? "chest" : undefined, armK: seg(t, SEN + 0.25, SEN + 0.4), nerv: t > SEN + 0.2 ? 0.6 : 0 }} />
    <Bubble p={[-0.3, 4.35, 0.4]} s={[2.4, 1.3]} text={"So I told\nhim we sho"} n={cut ? (SEN - 6.42) * 24 : typed} cut={cut} tail={-0.3} o={1 - seg(t, 7.1, 7.3)} />
    {/* B: road, the driver vanishes, the car drifts */}
    {[-11, -15, -19, -23].map((x, i) => <Tree key={i} p={[x, 0, -2.6]} s={0.9 + (i % 2) * 0.2} />)}
    <Barrier p={[-13, 0, 6.2]} w={3} /><Barrier p={[-20, 0, 6.2]} w={3} /><StreetLamp p={[-17, 0, -1.4]} on={0} />
    <Car p={[cx, 0, cz]} yaw={cyaw} color="#ff4fa0" wheelRot={(-16 - cx) / 0.42} steer={t > DRV ? Math.sin((t - DRV) * 9) * 1.6 * drift : 0} freshener={Math.sin(t * 5) * 0.2} />
    <Person p={dP} h={2.4} look={women[4]} f={f} shadow={false} pose={{ mood: "smile", lookX: -0.6, armR: [0.18, 0.42], vanish: vk(t, DRV) }} />
    <Poof p={[dP[0], 2.2, dP[2] + 0.3]} t={t} t0={DRV + 0.15} s={0.8} />
    <Person p={pP} h={2.4} look={men[4]} f={f} shadow={false} pose={{ mood: t < DRV + 0.15 ? "smile" : "shock", lookX: t < DRV + 0.15 ? -0.6 : 0.8, arms: t > DRV + 0.2 ? "up" : undefined, armK: seg(t, DRV + 0.2, DRV + 0.35), nerv: t > DRV + 0.2 ? 0.8 : 0 }} />
    {/* C: airliner over the clouds, the pilot vanishes in the cockpit window */}
    <Surface p={[-36, 2.6, -8]} s={[30, 34]} rot={[-PI / 2, 0, 0]} kind="plain" a="#f4f8ff" b="#f4f8ff" />
    {[[-40, 3.0, -6, 2.0], [-33, 2.9, -10, 2.4], [-26, 3.1, -8, 1.8], [-30, 2.8, -1, 1.4], [-37, 2.7, 1, 1.6], [-44, 3.2, -12, 2.6]].map(([x, y, z, s], i) => <Cloud key={i} p={[x - (t - 8) * 5 + 4, y, z]} s={s} />)}
    <Plane p={[px, 5.5, -3]} s={0.7} rot={[bank, 0, pitch]} color="#f4f6fb" tail="#e5233a" pilot={seg(t, FLT, FLT + 0.35, Easing.in(Easing.quad))} t={t} pilotHair="#3b2416" />
    {t > FLT ? <Poof p={[px + 4.0, 5.85, -2.2]} t={t} t0={FLT + 0.1} s={0.45} /> : null}
  </>);
};

/* =================== S3 9.05 – 14.25  "Hospital alarms started ringing... as entire nursing shifts disappeared into thin air." =================== */
const NV = [12.62, 12.78, 12.95];
const K3: Key[] = [
  { t: 9.0, pos: [-0.7, 5.1, 1.4], look: [0.1, 6.4, -2.2], fov: 50 },
  { t: 10.4, pos: [-0.4, 3.4, 3.0], look: [0, 2.9, -6], fov: 52 },
  { t: 12.6, pos: [-0.1, 2.9, 4.0], look: [0, 2.2, -5], fov: 54 },
  { t: 14.4, pos: [0.4, 2.9, 5.2], look: [0.2, 2.0, -4], fov: 54 },
];
const nz = (t: number) => -11 + 1.15 * (t - 9.05);
export const S3 = ({ t, f }: Ctx) => {
  const H = 3.6;
  const N: V3[] = [[0, 0, Math.min(nz(t), nz(NV[0]))], [-1.35, 0, Math.min(nz(t), nz(NV[1])) - 1.2], [1.35, 0, Math.min(nz(t), nz(NV[2])) - 0.9]];
  const cartZ = t < NV[0] ? nz(t) + 0.95 : coast(nz(NV[0]) + 0.95, 1.15, 1.1, t - NV[0]), cartYaw = 0.22 * seg(t, NV[0], NV[0] + 1.2);
  const tdC = NV[1] + 0.1, camC = camAt(tdC, K3).pos, clipLoc = hand(H, [0.17, 0.48], 0, false, 0.12);
  const cc = drop(toWorld([N[1][0], 0, nz(NV[1]) - 1.2], clipLoc, camC), [0, 0.6, 1.15], 20, 0.03, t - tdC);
  const tdT = NV[2] + 0.1, camT = camAt(tdT, K3).pos, trayLoc = hand(H, [0.16, 0.42], 0, false, 0.18);
  const tc = drop(toWorld([N[2][0], 0, nz(NV[2]) - 0.9], trayLoc, camT), [0.1, 0.5, 1.15], 20, 0.03, t - tdT);
  const jb = jumpBack(t, 13.25, 0.36, 0.4), D: V3 = [1.6 + 0.3 * jb.jt, jb.air, -2.6];
  const beacon = (z: number, i: number) => <group key={i} position={[0, 6.75, z]}>
    <Cyl p={[0, 0.12, 0]} rt={0.34} h={0.24} color="#2b3350" line={2} /><Ball p={[0, -0.05, 0]} r={0.3} color="#ff2a2a" />
    <GlowS p={[0, -0.1, 0.1]} r={1.4} color="rgba(255,40,40,1)" o={0.35 + 0.3 * Math.max(0, Math.sin(t * 12 + i))} />
    <group rotation={[0, t * 7 + i, 0]}><SpotCone p={[0, -0.05, 0]} h={4.5} r={1.1} rot={[0, 0, PI / 2]} color="#ff3030" o={0.13} /></group></group>;
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#f0fff8" />
    {/* corridor shell */}
    <Surface p={[0, 0, -6]} s={[6, 40]} rot={[-PI / 2, 0, 0]} kind="tile" a="#e3f4f0" b="#cfe9e3" unit={1.2} />
    {[-3, 3].map((x) => <React.Fragment key={x}>
      <Surface p={[x, 1.1, -6]} s={[40, 2.2]} rot={[0, x < 0 ? PI / 2 : -PI / 2, 0]} kind="tile" a="#9fd8cc" b="#8fcfc2" unit={0.9} />
      <Surface p={[x, 4.6, -6]} s={[40, 4.8]} rot={[0, x < 0 ? PI / 2 : -PI / 2, 0]} kind="plain" a="#e8f6f2" b="#e8f6f2" />
      <Box p={[x * 0.98, 1.05, -6]} s={[0.12, 0.12, 40]} color="#f4f6fb" line={2} /></React.Fragment>)}
    <Box p={[0, 7.1, -6]} s={[6.2, 0.2, 40]} color="#f2f6f8" line={2} />
    {[-22, -18, -14, -10, -6, -2, 2].map((z) => <Box key={z} p={[0, 6.98, z]} s={[1.6, 0.05, 0.9]} color="#ffffff" line={2} />)}
    <Surface p={[0, 3.5, -24]} s={[6, 7]} kind="plain" a="#d2ece6" b="#d2ece6" />
    <Box p={[-0.7, 2.0, -23.9]} s={[1.3, 4.0, 0.1]} color="#7ec8ff" line={3} /><Box p={[0.7, 2.0, -23.9]} s={[1.3, 4.0, 0.1]} color="#7ec8ff" line={3} />
    <SPlane k="icu" p={[0, 4.6, -23.8]} s={[2.4, 0.7]} px={[240, 70]} draw={label("ICU", "#e5233a", "#fff", 50)} />
    {/* side doors with ward windows */}
    {[-4.5, -11, -17].map((z, i) => [-1, 1].map((sd) => <group key={z + "," + sd} position={[sd * 2.95, 0, z]} rotation={[0, -sd * PI / 2, 0]}>
      <Box p={[0, 2.1, 0]} s={[2.0, 4.2, 0.08]} color="#5aa8e0" line={3} />
      <CanvasPlane p={[0.25, 2.8, 0.06]} s={[0.8, 0.8]} px={[80, 80]} draw={(c, W, Hh) => { c.fillStyle = "#cfe8ff"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(8, 46, 64, 18); c.fillStyle = Math.sin(t * 10 + i + sd) > 0 ? "#ff3030" : "#5a0a0a"; c.fillRect(50, 12, 22, 16); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, Hh - 6); }} />
      <Box p={[-0.7, 2.0, 0.08]} s={[0.1, 0.4, 0.08]} color="#d8d8e0" line={1} /></group>))}
    {[-3, -10, -18].map((z, i) => beacon(z, i))}
    {/* nurses' station + dressing */}
    <group position={[2.35, 0, -6.6]}><Box p={[0, 0.6, 0]} s={[1.0, 1.2, 3.4]} color="#f4f6fb" /><Box p={[-0.05, 1.25, 0]} s={[1.2, 0.1, 3.6]} color="#3fbfae" line={3} />
      <Monitor p={[0.1, 1.3, -0.8]} rot={[0, -PI / 2, 0]} s={0.8} screen={Math.sin(t * 12) > 0 ? "#ff3030" : "#5a0a0a"} /><Monitor p={[0.1, 1.3, 0.8]} rot={[0, -PI / 2, 0]} s={0.8} screen={Math.sin(t * 12 + 1) > 0 ? "#ff3030" : "#5a0a0a"} /></group>
    <IVStand p={[-2.4, 0, -8.6]} /><IVStand p={[-2.4, 0, -1.0]} /><Plant p={[-2.3, 0, -14]} s={1.1} /><Chair p={[-2.3, 0, -5.8]} rotY={PI / 2} color="#3fbfae" /><Chair p={[-2.3, 0, -6.9]} rotY={PI / 2} color="#3fbfae" />
    <Clock p={[2.93, 5.4, -2.2]} r={0.55} t={t} speed={2} />
    <SPlane k="handwash" p={[-2.94, 2.6, -2.8]} rot={[0, PI / 2, 0]} s={[0.9, 1.2]} px={[90, 120]} draw={label("WASH\nHANDS", "#fff", "#2f6bff", 20)} />
    {/* nurses walking toward camera, then vanishing mid-stride */}
    <Person p={N[0]} h={H} look={nurses[0]} f={f} pose={{ mood: "worry", walk: (N[0][2] + 11) * WALK, speed: 0.55, armR: [0.15, 0.33], armL: [-0.15, 0.33], sweat: 0.5, vanish: vk(t, NV[0]) }} shadow={vk(t, NV[0]) < 0.6} />
    <Person p={N[1]} h={H} look={nurses[1]} f={f} pose={{ mood: "worry", walk: (N[1][2] + 12.2) * WALK, speed: 0.55, armR: [0.17, 0.48], lookX: 0.3, vanish: vk(t, NV[1]) }} shadow={vk(t, NV[1]) < 0.6} />
    <Person p={N[2]} h={H} look={nurses[2]} f={f} pose={{ mood: "worry", walk: (N[2][2] + 11.9) * WALK, speed: 0.55, armR: [0.16, 0.42], lookX: -0.3, vanish: vk(t, NV[2]) }} shadow={vk(t, NV[2]) < 0.6} />
    {NV.map((tv, i) => <Poof key={i} p={[N[i][0], H * 0.62, N[i][2] + 0.25]} t={t} t0={tv + 0.15} color="#bff7ff" />)}
    {/* crash cart keeps rolling */}
    <group position={[0, 0, cartZ]} rotation={[0, cartYaw, 0]}>
      <Box p={[0, 0.72, 0]} s={[1.4, 1.0, 0.8]} color="#e5233a" />{[0.45, 0.75, 1.0].map((y) => <Box key={y} p={[0, y, 0.41]} s={[1.2, 0.03, 0.02]} color={INK} line={1} />)}
      <Box p={[0, 1.26, -0.42]} s={[1.3, 0.06, 0.06]} color="#c9ced8" line={1} /><Box p={[0.2, 1.38, 0]} s={[0.6, 0.3, 0.5]} color="#ffc23a" line={2} />
      {[-0.55, 0.55].map((x) => [-0.3, 0.3].map((z) => <Cyl key={x + "," + z} p={[x, 0.1, z]} rt={0.09} h={0.08} rot={[0, 0, PI / 2]} color="#1b1b2a" line={1} />))}</group>
    {t < tdC ? <FaceGroup p={N[1]}><Box p={clipLoc} s={[0.42, 0.56, 0.04]} color="#c08a4a" line={2} /></FaceGroup> : <Box p={cc.p} s={[0.42, 0.56, 0.04]} rot={[cc.landed ? -PI / 2 : -(t - tdC) * 5, 0, 0.3]} color="#c08a4a" line={2} />}
    {t < tdT ? <FaceGroup p={N[2]}><Box p={trayLoc} s={[0.6, 0.05, 0.4]} color="#c9ced8" line={2} /></FaceGroup> : <Box p={tc.p} s={[0.6, 0.05, 0.4]} rot={[tc.landed ? 0 : (t - tdT) * 4, 0, tc.landed ? 0 : 0.6]} color="#c9ced8" line={2} />}
    {/* the doctor who is left */}
    <Person p={D} sy={0} h={H} look={doc} f={f} pose={{ mood: t < 13.1 ? "worry" : t < 13.8 ? "shock" : "gulp", lookX: t < 13.84 ? -0.8 : -Math.sin((t - 13.84) * 6), squash: jb.sq, air: jb.air > 0 ? 1 : 0, armR: t < 13.1 ? [0.18, 0.5] : undefined, arms: t > 13.7 ? "shrug" : undefined, armK: seg(t, 13.7, 13.95), nerv: t > 13.1 ? 0.7 : 0.2, sweat: t > 13.3 ? 1 : 0.3 }} />
    {t < 13.1 ? <FaceGroup p={D}><Box p={hand(H, [0.18, 0.5], 0, false, 0.12)} s={[0.4, 0.52, 0.04]} color="#fff" line={2} /></FaceGroup> : (() => { const dc = drop(toWorld([1.6, 0, -2.6], hand(H, [0.18, 0.5], 0, false, 0.12), camAt(13.1, K3).pos), [0.4, 1.4, 0.3], 20, 0.03, t - 13.1); return <Box p={dc.p} s={[0.4, 0.52, 0.04]} rot={[dc.landed ? -PI / 2 : -(t - 13.1) * 9, 0, 0.5]} color="#fff" line={2} />; })()}
    {void lerp}{void clamp}
  </>);
};
