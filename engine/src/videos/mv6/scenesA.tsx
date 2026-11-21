// MenVanishV6 scenes S1-S8 (0 - 16.45 s)
import React from "react";
import { Easing } from "remotion";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../../style/toon";
import { Person, Lights, DESK_H } from "../../style/kit";
import { Shelf, Plant, Monitor, Chair } from "../../style/props";
import { Cam, Key, camAt, FaceGroup, hand, Mug, HangLamp, Globe, StreetLamp } from "../../style/extra";
import { SPlane, GlowS, DustS, Poof, Bubble, Ring, Tree, Newspaper, Car, Plane, Cloud, HandGrip } from "../../style/extra2";
import { CrackShell, LEDSign, GrabStrap, strapRing, swing, Gantry } from "../../style/extra3";
import { Ctx, PI, H, WALK, M, W, toWorld, toLocal, grad, label, drop, jumpBack, vanishK, seg, lerp, clamp, V3 } from "./common";

const starField = (n: number, top: string, bottom: string) => (c: CanvasRenderingContext2D, Wd: number, Hh: number) => { grad(top, bottom)(c, Wd, Hh); for (let i = 0; i < n; i++) { const x = ((i * 7919) % 1000) / 1000 * Wd, y = ((i * 104729) % 1000) / 1000 * Hh; c.fillStyle = `rgba(255,255,240,${0.4 + 0.6 * ((i * 37) % 10) / 10})`; c.beginPath(); c.arc(x, y, 1 + (i % 3) * 0.8, 0, 7); c.fill(); } };

/* =================== S1 0 – 3.38  "At 6:14 AM, every man on Earth vanished" (subway carriage) =================== */
export const VAN = 2.63;
const K1: Key[] = [
  { t: 0, pos: [0.1, 4.05, 6.3], look: [0, 4.4, -10.9], fov: 13 },
  { t: 0.95, pos: [0.1, 4.0, 6.2], look: [0, 4.4, -10.9], fov: 12 },
  { t: 1.8, pos: [0.2, 3.0, 6.0], look: [0.05, 2.3, -1.4], fov: 50 },
  { t: 2.7, pos: [0.2, 2.95, 5.8], look: [0.05, 2.2, -1.2], fov: 50 },
  { t: 3.7, pos: [0.45, 2.9, 5.5], look: [0.35, 2.2, -1.0], fov: 50 },
];
const RAIL = 4.35, SL = 0.68, RX = 1.32;
const P1: V3 = [-0.56, 0, -0.5], P1b: V3 = [-1.15, 0, -3.3], P1c: V3 = [1.25, 0, -4.8], P1d: V3 = [-1.65, 0, -8.6], PW2: V3 = [-1.55, 0, -6.2];
const PHONE: [number, number] = [0.13, 0.55], CUP: [number, number] = [0.2, 0.48];
export const S1 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K1).pos;
  const sway = (z: number) => 0.05 * Math.sin(t * 2.1 + z * 0.7);
  const vk = (d: number) => vanishK(t, VAN + d);
  // M1 grips the left-rail strap; W1 the right-rail strap
  const angA = sway(P1[2]) + swing(t, VAN + 0.12, 0.5), ringA = strapRing([-RX, RAIL, P1[2]], SL, angA);
  const ikA = toLocal(P1, [ringA[0], ringA[1] - 0.1, ringA[2]], cam);
  const j = jumpBack(t, VAN + 0.3), PW1: V3 = [0.6 + 0.1 * j.jt, j.air, 0.35 + 0.15 * j.jt], rel = seg(t, VAN + 0.28, VAN + 0.42);
  const angB = sway(0.35) + swing(t, VAN + 0.36, 0.4), ringB = strapRing([RX, RAIL, 0.35], SL, angB);
  const ikB = toLocal(PW1, [ringB[0], ringB[1] - 0.1, ringB[2]], cam);
  const shock = t > VAN + 0.22;
  // dropped things (world position at the drop frame -> ballistic)
  const tdP = VAN + 0.1, wP = toWorld(P1, hand(H, PHONE, 0, false, 0.12), camAt(tdP, K1).pos), ph = drop(wP, [0.25, 0.6, 0.35], 20, 0.03, t - tdP);
  const tdN = VAN + 0.16, camN = camAt(tdN, K1).pos, wN = toWorld(P1b, [0, 0.56 * H, 0.24], camN), yawN = Math.atan2(camN[0] - P1b[0], camN[2] - P1b[2]);
  const dN = t - tdN, dlN = (-1.1 + Math.sqrt(1.21 + 2.2 * (wN[1] - 0.04))) / 1.1, qN = Math.min(Math.max(dN, 0), dlN), landN = clamp(qN / dlN);
  const newsP: V3 = [wN[0] + 0.5 * qN + 0.3 * Math.sin(qN * 7) * (1 - landN), Math.max(0.04, wN[1] - (1.1 * qN + 0.55 * qN * qN)), wN[2] + 0.4 * qN];
  const tdM = VAN + 0.13, wM = toWorld(P1c, hand(H, CUP, 0, false, 0.14).map((v, i) => i === 1 ? v + 0.12 : v) as V3, camAt(tdM, K1).pos);
  const mc = drop(wM, [0.15, 0.9, 0.35], 20, 0.18, t - tdM), puddle = mc.landed ? seg(t, tdM + mc.tl, tdM + mc.tl + 0.5) : 0;
  const straps: [number, number][] = []; for (let z = 2.6; z > -10; z -= 1.15) { if (Math.abs(z - P1[2]) > 0.5) straps.push([-RX, z]); if (Math.abs(z - 0.35) > 0.5) straps.push([RX, z]); }
  return (<>
    <Cam t={t} keys={K1} fovKick={[VAN + 0.04]} />
    <Lights warm="#ffd59a" />
    {/* outside: dawn city scrolling past both window bands */}
    {[-1, 1].map((s) => <SPlane key={s} k="subout" p={[s * 3.4, 2.75, 12 - t * 8]} rot={[0, -s * PI / 2, 0]} s={[60, 2.4]} px={[2400, 96]} draw={(c, Wd, Hh) => {
      grad("#7a4aa0", "#ff8a6a", "#ffd08a")(c, Wd, Hh);
      for (let i = 0; i < 70; i++) { const x = i * 36 + ((i * 17) % 13), bh = 30 + ((i * 53) % 50); c.fillStyle = i % 3 ? "#4a2a5e" : "#3a2050"; c.fillRect(x, Hh - bh, 30, bh); c.fillStyle = "#ffd770"; for (let yy = Hh - bh + 6; yy < Hh - 6; yy += 10) if ((i + yy) % 3) c.fillRect(x + 6, yy, 5, 5); }
      c.fillStyle = "#2a1a3a"; for (let x = 0; x < Wd; x += 160) c.fillRect(x, 0, 8, Hh);
    }} />)}
    {/* carriage shell */}
    <Surface p={[0, 0, -3]} s={[5.6, 20]} rot={[-PI / 2, 0, 0]} kind="tile" a="#5f6a8f" b="#566186" unit={0.9} />
    <Box p={[0, 5.5, -3]} s={[5.6, 0.2, 20]} color="#f3dcae" />
    {[-0.8, 0.8].map((x) => <Box key={x} p={[x, 5.37, -3]} s={[0.35, 0.08, 19]} color="#fffbe8" line={1} />)}
    {[-1, 1].map((s) => <React.Fragment key={s}>
      <Box p={[s * 2.8, 0.8, -3]} s={[0.2, 1.6, 20]} color="#f2c14a" />
      <Box p={[s * 2.8, 4.55, -3]} s={[0.2, 1.9, 20]} color="#f6d9a8" />
      {Array.from({ length: 10 }, (_, i) => <Box key={i} p={[s * 2.74, 2.75, 3.6 - i * 2.2]} s={[0.16, 2.3, 0.28]} color="#d8dde8" line={2} />)}
      {[-2.5, -7.8].map((z) => <React.Fragment key={z}><Box p={[s * 2.3, 0.55, z]} s={[0.8, 1.1, 3.2]} color="#2f6bff" /><Box p={[s * 2.62, 1.7, z]} s={[0.16, 1.3, 3.2]} color="#2f6bff" /></React.Fragment>)}
      <Cyl p={[s * RX, RAIL, -3]} rt={0.05} h={20} rot={[PI / 2, 0, 0]} color="#d8dde8" line={2} />
      {[[-1.4, "COFFEE\n2 GO", "#e5233a"], [-4.6, "CITY ZOO\nSUNDAY", "#2f9e6a"], [-8.0, "SMILE\nDENTAL", "#2f6bff"]].map(([z, txt, col], i) => <SPlane key={i} k={"ad" + s + i} p={[s * 2.68, 4.45, z as number]} rot={[0, -s * PI / 2, 0]} s={[2.2, 1.0]} px={[220, 100]} frame="#2b3350" draw={label(txt as string, col as string, "#fff", 34, false)} />)}
    </React.Fragment>)}
    {[[-1.95, -0.9], [1.95, -2.0], [-1.95, -6.2], [1.95, -8.4]].map(([x, z], i) => <Cyl key={i} p={[x, 2.75, z]} rt={0.05} h={5.5} color="#d8dde8" line={2} />)}
    {/* end wall, gangway door and the LED sign */}
    <Box p={[0, 2.75, -11]} s={[5.6, 5.5, 0.2]} color="#f2c14a" />
    <Box p={[0, 2.0, -10.88]} s={[1.6, 4.0, 0.08]} color="#9aa3b8" line={3} />
    <SPlane k="gangwin" p={[0, 2.6, -10.82]} s={[1.1, 1.4]} px={[110, 140]} draw={grad("#ffe3a0", "#ffb860")} frame="#2b3350" />
    <LEDSign p={[0, 4.62, -10.85]} s={[1.6, 0.55]} text={t < 0.3 ? "06:13" : "06:14"} sub="AM  ▸ CENTRAL" blink={t > 0.3 && t < 0.42} />
    <GlowS p={[0, 4.62, -10.6]} r={1.2} color="rgba(255,170,40,1)" o={0.35} />
    {/* sun bands sliding across the floor + ceiling glow + dust */}
    {Array.from({ length: 6 }, (_, i) => { const z = ((t * 6 + i * 3) % 18) - 14; return <SPlane key={i} k="band" p={[0, 0.03, z]} rot={[-PI / 2, 0, 0.35]} s={[1.0, 5.4]} px={[32, 64]} additive o={0.55} draw={(c, Wd, Hh) => { c.fillStyle = "rgba(255,200,120,0.6)"; c.fillRect(0, 0, Wd, Hh); }} />; })}
    {[1, -3, -7].map((z) => <GlowS key={z} p={[0, 5.0, z]} r={2.2} color="rgba(255,250,220,1)" o={0.25} />)}
    <DustS t={t} c={[0, 2.4, -2]} area={[2.2, 2.6, 4]} color="rgba(255,225,170,.9)" />
    {straps.map(([x, z], i) => <GrabStrap key={i} top={[x, RAIL, z]} L={SL} ang={sway(z)} />)}
    <GrabStrap top={[-RX, RAIL, P1[2]]} L={SL} ang={angA} />
    <GrabStrap top={[RX, RAIL, 0.35]} L={SL} ang={angB} />
    {/* --- the men --- */}
    <Person p={P1} look={M.suit} f={f} pose={{ mood: "smile", armL: ikA, armR: PHONE, lookX: 0.6, vanish: vk(0) }} shadow={vk(0) < 0.6} />
    {t < tdP ? <FaceGroup p={P1}><Box p={hand(H, PHONE, 0, false, 0.12)} s={[0.22, 0.4, 0.05]} color="#1b1b2a" line={2} /><Box p={hand(H, PHONE, 0, false, 0.15)} s={[0.17, 0.32, 0.01]} color="#5fb8ff" line={0} /><HandGrip h={H} tgt={PHONE} dz={0.18} /></FaceGroup>
      : <Box p={ph.p} s={[0.22, 0.4, 0.05]} rot={[ph.landed ? -PI / 2 : -(t - tdP) * 9, 0.4, 0]} color="#1b1b2a" line={2} />}
    <Person p={P1b} look={M.grey} f={f + 11} pose={{ mood: "deadpan", armR: [0.13, 0.56], armL: [-0.13, 0.56], vanish: vk(0.06) }} shadow={vk(0.06) < 0.6} />
    {t < tdN ? <FaceGroup p={P1b}><Newspaper p={[0, 0.56 * H, 0.24]} s={1.2} /></FaceGroup> : <Newspaper p={newsP} rot={[-PI / 2 * landN, yawN, 0.35 * Math.sin(qN * 7) * (1 - landN)]} s={1.2} />}
    <Person p={P1c} look={M.hood} f={f + 5} pose={{ mood: "grin", armR: CUP, lookX: -0.5, vanish: vk(0.03) }} shadow={vk(0.03) < 0.6} />
    {t < tdM ? <FaceGroup p={P1c}><Mug p={hand(H, CUP, 0, false, 0.14).map((v, i) => i === 1 ? v + 0.12 : v) as V3} s={1.3} color="#ff7a29" /></FaceGroup> : <Mug p={mc.p} rot={[0, 0, mc.landed ? PI / 2 : -(t - tdM) * 8]} s={1.3} color="#ff7a29" />}
    {puddle > 0 ? <SPlane k="pudS1" p={[mc.p[0] + 0.25, 0.025, mc.p[2] + 0.1]} rot={[-PI / 2, 0, 0]} s={[1.3 * puddle + 0.01, 0.9 * puddle + 0.01]} px={[128, 96]} draw={(c, Wd, Hh) => { c.fillStyle = "#5a3214"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(Wd / 2, Hh / 2, Wd * 0.45, Hh * 0.4, 0, 0, 7); c.fill(); c.stroke(); }} /> : null}
    <Person p={P1d} look={M.cap} f={f + 3} pose={{ mood: "deadpan", arms: "hold", armK: 0.6, lookX: 0.3, vanish: vk(0.09) }} shadow={vk(0.09) < 0.6} />
    {[[P1, 0], [P1b, 0.06], [P1c, 0.03], [P1d, 0.09]].map(([P, d], i) => <Poof key={i} p={[(P as V3)[0], 2.2, (P as V3)[2] + 0.25]} t={t} t0={VAN + (d as number) + 0.15} s={1.15} />)}
    {/* --- the women stay --- */}
    <Person p={PW1} sy={0} look={W.pink} f={f} pose={{ mood: shock ? (t < VAN + 0.7 ? "shock" : "worry") : "smile", talking: !shock, lookX: shock ? -0.9 : -0.4, armR: ikB, armRK: 1 - rel, arms: "head", armK: seg(t, VAN + 0.42, VAN + 0.6), squash: j.sq, air: j.air > 0 ? 1 : 0, nerv: shock ? 0.6 : 0, sweat: t > VAN + 0.55 ? 1 : 0, tilt: j.air > 0 ? 0.07 : 0 }} />
    <Person p={PW2} look={W.teal} f={f + 8} pose={{ mood: shock ? "shock" : "smile", armL: toLocal(PW2, [-1.95, 2.4, -6.2], cam), lookX: shock ? 0.8 : 0.2, nerv: shock ? 0.5 : 0 }} />
  </>);
};

/* =================== S2 3.38 – 6.18  "and the world started falling apart in seconds" (Earth cracks) =================== */
const K2: Key[] = [
  { t: 3.1, pos: [0, 0.2, 18.5], look: [0, -0.9, 0], fov: 42 },
  { t: 4.7, pos: [0.5, 0.5, 16.6], look: [0, -0.8, 0], fov: 42 },
  { t: 6.45, pos: [0.9, 0.8, 14.8], look: [0, -0.7, 0], fov: 41 },
];
const sph = (i: number, r: number): V3 => { const a = (i * 2.399) % (PI * 2), y = 0.85 * (((i * 0.618) % 1) * 2 - 1); const q = Math.sqrt(1 - y * y); return [Math.cos(a) * q * r * 0.8, y * r, Math.abs(Math.sin(a)) * q * r * 0.6 + r * 0.45]; };
export const S2 = ({ t }: Ctx) => {
  const k = seg(t, 4.3, 5.95, Easing.inOut(Easing.cubic)), glow = 0.5 + 0.5 * seg(t, 4.8, 5.4);
  const rotY = 0.6 + t * 0.22;
  return (<>
    <Cam t={t} keys={K2} impacts={[[4.86, 0.03]]} fovKick={[4.84]} />
    <ambientLight intensity={1.2} /><directionalLight position={[-6, 4, 6]} intensity={1.5} color="#fff1d8" /><directionalLight position={[6, -2, -3]} intensity={0.5} color="#7aa0ff" />
    <SPlane k="space" p={[0, 0, -60]} s={[140, 110]} px={[1400, 1100]} draw={starField(420, "#070420", "#1a1050")} />
    <GlowS p={[-26, 14, -50]} r={26} color="rgba(255,200,120,1)" o={0.55} /><Ball p={[-26, 14, -55]} r={3} color="#fff2b0" ink={0} />
    <GlowS p={[0, 0, -2]} r={5.4} color="rgba(110,170,255,1)" o={0.6} />
    <Globe p={[0, 0, 0]} r={3} rotY={rotY} tilt={0.25} />
    <CrackShell p={[0, 0, 0]} r={3} k={k} glow={glow} rotY={rotY} tilt={0.25} seed={5} n={8} />
    {/* vanish sparkles across the continents (the men disappearing everywhere) */}
    {Array.from({ length: 16 }, (_, i) => { const t0 = 3.35 + (i % 8) * 0.08 + Math.floor(i / 8) * 0.05, d = t - t0; return d > 0 && d < 0.6 ? <GlowS key={i} p={sph(i, 3.05)} r={0.35 + d * 0.6} color="rgba(255,250,200,1)" o={(1 - d / 0.6) * 0.95} /> : null; })}
    {/* magma glow + debris spalling off the cracks */}
    {k > 0.3 ? <GlowS p={[0, 0, 1.2]} r={3.6} color="rgba(255,110,40,1)" o={0.22 * glow * seg(t, 4.9, 5.6)} /> : null}
    {Array.from({ length: 14 }, (_, i) => { const t0 = 4.86 + (i % 5) * 0.12, d = t - t0; if (d < 0) return null; const b = sph(i * 3 + 7, 3.0), n = Math.hypot(b[0], b[1], b[2]), v = 1.6 + (i % 4) * 0.5; return <Ball key={i} p={[b[0] + b[0] / n * v * d, b[1] + b[1] / n * v * d, b[2] + b[2] / n * v * d]} r={0.07 + (i % 3) * 0.05} color={i % 2 ? "#c0703a" : "#3fbf5a"} ink={0.025} />; })}
    {/* a satellite drifting past for scale */}
    <group position={[4.2 - t * 0.35, 3.3, 1.5]} rotation={[0.3, t * 0.4, 0.2]}><Box p={[0, 0, 0]} s={[0.4, 0.4, 0.5]} color="#e8eef8" line={2} />{[-1, 1].map((sd) => <Box key={sd} p={[sd * 0.75, 0, 0]} s={[0.9, 0.04, 0.4]} color="#2f6bff" line={2} />)}</group>
  </>);
};

/* =================== S3 6.18 – 7.02  "Mid-sentence." (café two-shot) =================== */
const SEN = 6.31;
const K3: Key[] = [{ t: 5.95, pos: [0, 2.85, 6.5], look: [0, 2.2, 0], fov: 50 }, { t: 7.3, pos: [0.15, 2.8, 5.7], look: [0, 2.25, 0], fov: 50 }];
export const S3 = ({ t, f }: Ctx) => {
  const man: V3 = [-0.95, 0, 0], wom: V3 = [0.95, 0, 0];
  const vS = vanishK(t, SEN, 0.3), sh = t > SEN + 0.15;
  const sip = seg(t, 5.9, SEN, Easing.inOut(Easing.quad)), mugT: [number, number] = [lerp(0.22, 0.15, sip), lerp(0.42, 0.62, sip)];
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#ffd9b0" />
    <Surface p={[0, 0, -1]} s={[14, 12]} rot={[-PI / 2, 0, 0]} kind="plank" a="#8a4a28" b="#7e4224" unit={1.4} />
    <Surface p={[0, 4.5, -2.6]} s={[14, 9]} kind="brick" a="#b5523a" b="#a84a33" unit={1.1} />
    <SPlane k="cafewin3" p={[-2.4, 2.9, -2.55]} s={[2.4, 2.6]} px={[240, 260]} frame="#2b3350" draw={(c, Wd, Hh) => { grad("#ffe3a0", "#ffb860")(c, Wd, Hh); c.fillStyle = "#8a4a28"; c.fillRect(0, Hh * 0.72, Wd, Hh * 0.28); c.fillStyle = "#c0703a"; c.fillRect(20, Hh * 0.3, 60, Hh * 0.42); c.fillRect(150, Hh * 0.2, 70, Hh * 0.52); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(Wd / 2, 0); c.lineTo(Wd / 2, Hh); c.moveTo(0, Hh / 2); c.lineTo(Wd, Hh / 2); c.stroke(); }} />
    <SPlane k="menu3" p={[2.3, 3.4, -2.55]} s={[1.8, 2.0]} px={[180, 200]} frame="#5a3420" draw={(c, Wd, Hh) => { c.fillStyle = "#1b2a24"; c.fillRect(0, 0, Wd, Hh); c.fillStyle = "#fff"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.fillText("MENU", Wd / 2, 40); c.font = "700 18px Inter, Arial"; ["LATTE ....... 4", "MOCHA ...... 5", "TEA ............ 3", "CROISSANT  3"].forEach((s, i) => c.fillText(s, Wd / 2, 80 + i * 30)); }} />
    <Box p={[2.3, 1.6, -2.3]} s={[2.4, 0.12, 0.5]} color="#5a3420" line={2} />
    {[1.5, 2.0, 2.5, 3.0].map((x, i) => <Mug key={x} p={[x, 1.86, -2.3]} s={0.9} color={["#fff", "#e5233a", "#2f6bff", "#ffc23a"][i]} />)}
    <HangLamp p={[-1.6, 5.4, -0.6]} color="#e5233a" /><HangLamp p={[1.7, 5.6, -1.2]} color="#2f8c5a" />
    <Plant p={[-3.3, 0, -1.6]} s={1.2} /><Plant p={[3.4, 0, -1.4]} s={1.0} />
    <Chair p={[-1.1, 0, -0.4]} rotY={0.5} color="#2f8c5a" /><Chair p={[1.1, 0, -0.4]} rotY={-0.5} color="#2f8c5a" />
    {/* table + mugs */}
    <Cyl p={[0, 0.55, 0.75]} rt={0.08} h={1.1} color="#2b3350" line={2} /><Cyl p={[0, 0.04, 0.75]} rt={0.5} h={0.08} color="#2b3350" line={2} /><Cyl p={[0, DESK_H, 0.75]} rt={0.95} h={0.08} color="#fffaf0" />
    <Mug p={[-0.45, DESK_H + 0.22, 0.85]} s={1.2} color="#e5233a" /><Box p={[0.1, DESK_H + 0.08, 0.95]} s={[0.5, 0.05, 0.35]} color="#ffc23a" line={2} />
    <Person p={man} look={M.blaz} f={f} pose={{ mood: "grin", talking: true, armR: [0.24, 0.52 + 0.05 * Math.sin(t * 7)], armRK: 0.9, lookX: 0.8, vanish: vS }} shadow={vS < 0.6} />
    <Poof p={[man[0], 2.2, 0.3]} t={t} t0={SEN + 0.15} s={1.1} />
    <Bubble p={[-0.2, 4.2, 0.4]} s={[2.5, 1.15]} text={"So I told him\nwe should sta"} n={(t - 5.6) * 34} cut={t > SEN} tail={0.5} />
    <Person p={wom} look={W.yellow} f={f + 9} pose={{ mood: sh ? "shock" : "smile", lookX: -0.8, armR: mugT, nerv: sh ? 0.55 : 0, sweat: t > SEN + 0.4 ? 1 : 0, squash: t > SEN + 0.12 && t < SEN + 0.28 ? -0.07 : 0 }} />
    <FaceGroup p={wom}><Mug p={hand(H, mugT, 0, false, 0.2).map((v, i) => i === 1 ? v + 0.1 : v) as V3} s={1.25} /><HandGrip h={H} tgt={mugT} dz={0.32} /></FaceGroup>
  </>);
};

/* =================== S4 7.02 – 7.82  "Mid-drive." (hood-mounted shot) =================== */
const DRV = 7.15;
const K4: Key[] = [{ t: 6.8, pos: [0.35, 3.9, 7.5], look: [0.05, 3.1, 0], fov: 50 }, { t: 8.0, pos: [0.3, 3.85, 7.0], look: [0.05, 3.15, 0], fov: 50 }];
export const S4 = ({ t, f }: Ctx) => {
  const drv: V3 = [0.9, 0.75, 0], pas: V3 = [-0.9, 0.75, 0], cam = camAt(t, K4).pos;
  const vD = vanishK(t, DRV, 0.3), steer = t > DRV + 0.1 ? 0.55 * Math.sin((t - DRV) * 3.2) * seg(t, DRV + 0.1, DRV + 0.4) : 0;
  const drift = 0.9 * seg(t, DRV + 0.2, 8.0, Easing.in(Easing.quad));
  const wh: V3 = [0.9, 2.64, 1.24];
  const grabK = seg(t, 7.42, 7.66), shock = t > DRV + 0.18;
  return (<>
    <Cam t={t} keys={K4} />
    <Lights warm="#fff2d0" />
    <SPlane k="sky4" p={[0, 14, -70]} s={[200, 50]} px={[32, 256]} draw={grad("#2f8cff", "#8fd0ff", "#e6f6ff")} />
    <SPlane k="hills4" p={[0, 3, -60]} s={[200, 14]} px={[1000, 70]} draw={(c, Wd, Hh) => { c.clearRect(0, 0, Wd, Hh); c.fillStyle = "#3fae6a"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, Hh); for (let x = 0; x <= Wd; x += 20) c.lineTo(x, Hh * (0.45 + 0.25 * Math.sin(x * 0.013) + 0.1 * Math.sin(x * 0.041))); c.lineTo(Wd, Hh); c.fill(); c.stroke(); }} />
    <Surface p={[0, 0, -30]} s={[120, 80]} rot={[-PI / 2, 0, 0]} kind="tile" a="#5fbf6a" b="#57b562" unit={3} />
    <Box p={[drift, 0.01, -30]} s={[7, 0.02, 80]} color="#4a4d5c" line={0} />
    {Array.from({ length: 12 }, (_, i) => { const z = 4 - ((t * 16 + i * 4) % 48); return <Box key={i} p={[drift, 0.04, z]} s={[0.18, 0.02, 1.8]} color="#fff6c0" line={0} />; })}
    {Array.from({ length: 10 }, (_, i) => { const z = 2 - ((t * 16 + i * 7) % 70), sd = i % 2 ? 1 : -1; return <Tree key={i} p={[drift + sd * (6 + (i % 3)), 0, z]} s={1.3} leaf={i % 3 ? "#2f9e5a" : "#3fae5a"} />; })}
    <Car p={[0, 0, 0]} yaw={-PI / 2} s={2} color="#ffc23a" wheelRot={t * 16 / 0.84} steer={steer} freshener={0.3 * Math.sin(t * 5)} />
    <Person p={drv} shadow={false} look={M.drv} f={f} pose={{ mood: "smile", talking: true, armR: toLocal(drv, [wh[0] + 0.32, wh[1], wh[2]], cam), armL: toLocal(drv, [wh[0] - 0.32, wh[1], wh[2]], cam), lookX: -0.3, vanish: vD }} />
    {t < DRV + 0.1 ? <FaceGroup p={drv}>{[[0.32, 0], [-0.32, 0]].map(([dx], i) => <HandGrip key={i} h={H} tgt={toLocal(drv, [wh[0] + dx, wh[1], wh[2]], cam)} dz={1.3} />)}</FaceGroup> : null}
    <Poof p={[drv[0], 2.9, 0.4]} t={t} t0={DRV + 0.14} s={1.0} />
    <Person p={pas} shadow={false} look={W.purple} f={f + 6} pose={{ mood: shock ? "shock" : "laugh", lookX: shock ? 1 : 0.6, armR: toLocal(pas, [wh[0] - 0.3, wh[1] + 0.05, wh[2]], cam), armRK: grabK, nerv: shock ? 0.6 : 0, sweat: t > 7.4 ? 1 : 0, squash: t > DRV + 0.15 && t < DRV + 0.3 ? -0.06 : 0 }} />
  </>);
};

/* =================== S5 7.82 – 8.78  "Mid-flight." (tracking beside the cockpit) =================== */
const FLY = 7.95;
const K5: Key[] = [{ t: 7.6, pos: [6.5, 1.7, 9.8], look: [7.3, 0.5, 0], fov: 50 }, { t: 9.0, pos: [7.1, 1.5, 9.0], look: [7.7, 0.4, 0], fov: 48 }];
export const S5 = ({ t }: Ctx) => {
  const dip = -0.07 * seg(t, 8.2, 9.0, Easing.inOut(Easing.sin));
  return (<>
    <Cam t={t} keys={K5} />
    <Lights warm="#ffffff" />
    <SPlane k="sky5" p={[8, 0, -40]} s={[160, 120]} px={[32, 256]} draw={grad("#2f6bff", "#6fb4ff", "#d8f0ff")} />
    {Array.from({ length: 9 }, (_, i) => { const x = 30 - ((t * 34 + i * 9) % 80), z = -6 - (i % 3) * 6; return <Cloud key={i} p={[x, -3 + (i % 4) * 2.2, z]} s={1.4 + (i % 3) * 0.6} />; })}
    <group rotation={[0, 0, dip]}><Plane p={[0, 0, 0]} s={1.6} t={t} pilot={vanishK(t, FLY, 0.35)} /></group>
    <Poof p={[9.2, 0.8, 1.7]} t={t} t0={FLY + 0.15} s={0.65} />
    {Array.from({ length: 3 }, (_, i) => { const x = 26 - ((t * 60 + i * 13) % 40); return <Cloud key={"f" + i} p={[x, -1.6 + i * 1.8, 4.2]} s={0.8} />; })}
  </>);
};

/* =================== S6 8.78 – 10.90  "Air traffic controllers kept calling pilots..." =================== */
const K6: Key[] = [
  { t: 8.55, pos: [-0.85, 2.05, 1.7], look: [-0.9, 1.55, -0.3], fov: 46 },
  { t: 9.6, pos: [-0.3, 2.3, 3.6], look: [0.1, 2.6, -0.9], fov: 50 },
  { t: 11.1, pos: [0.25, 2.35, 4.5], look: [0.35, 2.7, -0.9], fov: 50 },
];
const CALL2 = 10.11;
export const S6 = ({ t, f }: Ctx) => {
  const P: V3 = [0.4, 0, -0.9], c2 = t > CALL2;
  return (<>
    <Cam t={t} keys={K6} />
    <Lights warm="#cfe6ff" />
    <Surface p={[0, 0, -2]} s={[16, 14]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#1d2f5a" b="#1a2a52" unit={1.4} />
    <SPlane k="atcview6" p={[0, 4.2, -7.4]} s={[22, 8.4]} px={[880, 336]} draw={(c, Wd, Hh) => {
      const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#5aa8ff"); g.addColorStop(0.55, "#ffd6a0"); g.addColorStop(0.56, "#6aa860"); g.addColorStop(1, "#4a8a48"); c.fillStyle = g; c.fillRect(0, 0, Wd, Hh);
      c.fillStyle = "#3a3d4c"; c.beginPath(); c.moveTo(0, Hh * 0.9); c.lineTo(Wd, Hh * 0.66); c.lineTo(Wd, Hh * 0.74); c.lineTo(0, Hh); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 4; c.setLineDash([24, 18]); c.beginPath(); c.moveTo(0, Hh * 0.95); c.lineTo(Wd, Hh * 0.7); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < 4; i++) { const x = 120 + i * 200, y = Hh * 0.62 + i * 6; c.fillStyle = "#f4f6fb"; c.strokeStyle = INK; c.lineWidth = 3; c.fillRect(x, y, 70, 12); c.strokeRect(x, y, 70, 12); c.fillRect(x + 22, y - 12, 10, 34); c.strokeRect(x + 22, y - 12, 10, 34); }
      c.fillStyle = "#8a96b8"; c.fillRect(Wd * 0.72, Hh * 0.4, 120, 60); c.strokeRect(Wd * 0.72, Hh * 0.4, 120, 60);
    }} />
    {Array.from({ length: 9 }, (_, i) => <Box key={i} p={[-10 + i * 2.5, 4.4, -7.1]} s={[0.22, 8.4, 0.22]} rot={[-0.12, 0, 0]} color="#2b3350" line={3} />)}
    <Box p={[0, 0.4, -6.9]} s={[22, 0.8, 0.6]} color="#2b3350" /><Box p={[0, 8.4, -6.4]} s={[22, 0.4, 2]} color="#14203a" />
    {Array.from({ length: 5 }, (_, i) => <GlowS key={i} p={[-6 + i * 3, 7.9, -5.4]} r={1.0} color="rgba(200,230,255,1)" o={0.45} />)}
    {/* the console she works at (front edge at z = 0) */}
    <Box p={[0, DESK_H / 2, 0.1]} s={[5.2, DESK_H, 1.2]} color="#3a4a72" />
    <Box p={[0, DESK_H + 0.04, 0.1]} s={[5.4, 0.08, 1.4]} color="#8a96b8" line={3} />
    <group position={[-0.95, DESK_H + 0.05, 0.15]} rotation={[-0.55, 0.15, 0]}>
      <Box p={[0, 0.5, -0.06]} s={[1.5, 1.0, 0.1]} color="#1b1f33" line={3} />
      <CanvasPlane p={[0, 0.5, 0.0]} s={[1.36, 0.88]} px={[340, 220]} draw={(c, Wd, Hh) => {
        c.fillStyle = "#03140c"; c.fillRect(0, 0, Wd, Hh); const cx = Wd / 2, cy = Hh / 2 + 4, R = 100; c.strokeStyle = "rgba(60,255,140,.35)"; c.lineWidth = 2; for (let r = 25; r <= R; r += 25) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }
        const a = t * 2.6; c.strokeStyle = "#5dff9a"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke();
        c.font = "800 15px Inter, Arial"; for (const [x, y, s] of [[-60, -40, "118"], [60, -25, "402"], [35, 55, "77"]] as [number, number, string][]) { c.fillStyle = "#5dff9a"; c.fillRect(cx + x - 4, cy + y - 4, 8, 8); c.fillText(s, cx + x + 8, cy + y); }
        const on = Math.sin(t * 12) > -0.2; c.fillStyle = on ? "#ff3b3b" : "#6a1010"; c.beginPath(); c.arc(cx + 18, cy - 48, 9, 0, 7); c.fill(); c.font = "900 24px Inter, Arial"; c.fillText("214", cx + 32, cy - 42); c.font = "800 14px Inter, Arial"; c.fillText("NO RESPONSE", cx + 32, cy - 24);
      }} />
    </group>
    <GlowS p={[-0.95, 1.7, 0.4]} r={0.9} color="rgba(80,255,150,1)" o={0.22} />
    <Monitor p={[1.35, DESK_H + 0.05, -0.05]} rot={[0, -0.25, 0]} s={0.95} screen="#1d4fa0" /><Monitor p={[2.3, DESK_H + 0.05, -0.15]} rot={[0, -0.45, 0]} s={0.9} screen="#123a2a" />
    <Mug p={[1.3, DESK_H + 0.22, 0.45]} s={1.1} color="#ffc23a" />
    <SPlane k="strips6" p={[-2.2, DESK_H + 0.08, 0.35]} rot={[-PI / 2 + 0.25, 0, 0]} s={[1.3, 0.75]} px={[240, 135]} draw={(c, Wd) => { c.fillStyle = "#2b3350"; c.fillRect(0, 0, Wd, 135); for (let i = 0; i < 5; i++) { c.fillStyle = i === 1 ? "#ff6a6a" : i % 2 ? "#fff3c0" : "#d8f0ff"; c.fillRect(10, 8 + i * 25, Wd - 20, 20); c.fillStyle = INK; c.font = "800 15px Inter, Arial"; c.fillText(["AF118  FL320", "LX214  ???", "BA402  FL280", "DL77   FL350", "SK509  FL300"][i], 18, 23 + i * 25); } }} />
    {/* back of the cab: second controller, beacon, plant, clock */}
    <Box p={[-3.2, 0.6, -3.6]} s={[2.6, 1.2, 1.0]} rot={[0, 0.4, 0]} color="#3a4a72" /><Monitor p={[-3.2, 1.2, -3.7]} rot={[0, 0.4, 0]} s={0.9} screen="#1d4fa0" />
    <Person p={[-2.9 + 0.6 * Math.sin(t * 0.9), 0, -4.6]} look={{ ...W.green, headset: "#2fd46a" }} f={f + 5} pose={{ mood: "worry", walk: Math.sin(t * 0.9) * 0.6 * WALK, speed: 0.5, flip: Math.cos(t * 0.9) < 0, arms: "head", armK: 0.8, nerv: 0.5 }} />
    <group position={[3.6, 0, -3.4]}><Cyl p={[0, 2.7, 0]} rt={0.05} h={5.4} color="#2b3350" line={2} /><Ball p={[0, 5.5, 0]} r={0.22} color={Math.sin(t * 9) > 0 ? "#ff3b3b" : "#7a1a1a"} ink={0.03} /><GlowS p={[0, 5.5, 0.2]} r={0.9} color="rgba(255,60,60,1)" o={Math.sin(t * 9) > 0 ? 0.7 : 0.1} /></group>
    <Plant p={[4.2, 0, -4.4]} s={1.1} /><Shelf p={[-4.6, 0, -5.4]} w={2.0} rows={3} seed={4} wood="#2b3350" />
    <DustS t={t} c={[0, 1.8, -2]} area={[3.5, 3, 2]} color="rgba(200,230,255,.8)" />
    {/* the controller */}
    <Person p={P} look={W.atc} f={f} pose={{ mood: c2 ? "worry" : t < 9.4 ? "focus" : "worry", talking: t > 8.95, armR: [0.24, 0.76], armL: [-0.2, DESK_H / H + 0.01], hunch: 0.35, lookX: -0.5, nerv: c2 ? 0.75 : 0.35, sweat: c2 ? 1 : 0, squash: c2 && t < CALL2 + 0.12 ? -0.05 : 0 }} />
    <Bubble p={[0.45, 4.1, -0.5]} s={[2.3, 1.0]} text={c2 ? "214?! COME IN!" : "FLIGHT 214,\nDO YOU READ?"} n={c2 ? (t - CALL2) * 40 : (t - 8.95) * 30} o={c2 ? 1 : seg(t, 8.9, 9.0)} tail={-0.1} />
  </>);
};

/* =================== S7 10.90 – 13.24  "but some cockpits were completely empty." =================== */
const K7: Key[] = [
  { t: 10.7, pos: [0.0, 2.75, 2.7], look: [0.0, 2.05, -3.0], fov: 52 },
  { t: 12.1, pos: [0.05, 2.7, 2.2], look: [0.05, 2.0, -3.0], fov: 52 },
  { t: 13.45, pos: [0.0, 4.1, 1.9], look: [0.0, 1.5, -1.7], fov: 54 },
];
const DW7 = 1.6, DZ7 = -3.0;
export const S7 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K7).pos;
  // door: rattle, push open (hand on the free edge), then swings on to its stop
  const push = seg(t, 11.15, 11.75, Easing.inOut(Easing.quad)), coast = seg(t, 11.75, 12.15, Easing.out(Easing.back(1.4)));
  const th = t < 11.15 ? 0.02 * Math.max(0, Math.sin((t - 10.95) * 40)) * (t > 10.95 ? 1 : 0) : 1.0 * push + 0.55 * coast;
  const edge: V3 = [0.8 - (DW7 - 0.06) * Math.cos(th), 2.0, DZ7 - 0.1 + (DW7 - 0.06) * Math.sin(th)];
  const walkZ = lerp(-4.25, -2.75, seg(t, 11.55, 12.45, Easing.inOut(Easing.sin))) + 0.25 * push;
  const j = jumpBack(t, 12.5, 0.32, 0.3);
  const P: V3 = [0.1, j.air, walkZ - 0.25 * j.jt];
  const handK = clamp(1 - seg(t, 11.7, 11.85)) * seg(t, 10.95, 11.15);
  const shock = t > 12.45;
  const yoke = (s: number) => 0.28 * Math.sin(t * 1.4 + s);
  return (<>
    <Cam t={t} keys={K7} />
    <Lights warm="#e4ecff" />
    {/* cockpit shell */}
    <Surface p={[0, 0, 0]} s={[5, 8]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#3a4258" b="#353c52" unit={1.0} />
    <Box p={[0, 5.4, 0]} s={[5, 0.2, 8]} color="#c9ced8" />
    {[-1, 1].map((s) => <React.Fragment key={s}>
      <Box p={[s * 2.4, 2.7, 0]} s={[0.2, 5.4, 8]} color="#c9ced8" />
      <SPlane k={"cpwin" + s} p={[s * 2.28, 3.4, 0.6]} rot={[0, -s * PI / 2, 0]} s={[2.4, 1.4]} px={[240, 140]} frame="#2b3350" draw={(c, Wd, Hh) => { grad("#3f8fff", "#bfe6ff")(c, Wd, Hh); c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(40 + i * 80, 100 - i * 20, 40, 16, 0, 0, 7); c.fill(); c.stroke(); } }} />
    </React.Fragment>)}
    {/* overhead panel */}
    <Box p={[0, 5.05, 0.4]} s={[2.4, 0.5, 2.4]} rot={[0.35, 0, 0]} color="#5a6478" />
    <SPlane k="ovh7" p={[0, 4.82, 0.95]} rot={[PI / 2 + 0.35, PI, 0]} s={[2.2, 1.8]} px={[220, 180]} draw={(c, Wd, Hh) => { c.fillStyle = "#3a4258"; c.fillRect(0, 0, Wd, Hh); for (let y = 16; y < Hh; y += 26) for (let x = 14; x < Wd; x += 24) { c.fillStyle = (x * 7 + y) % 5 ? "#e8eef8" : "#ffc23a"; c.fillRect(x, y, 10, 14); } }} />
    {/* bulkhead with the cockpit door (hinge on the right edge, opens toward the camera = away from her) */}
    <Box p={[-1.65, 2.7, DZ7]} s={[1.7, 5.4, 0.2]} color="#8a96b0" /><Box p={[1.65, 2.7, DZ7]} s={[1.7, 5.4, 0.2]} color="#8a96b0" /><Box p={[0, 4.8, DZ7]} s={[1.6, 1.2, 0.2]} color="#8a96b0" />
    <group position={[0.8, 0, DZ7 + 0.05]} rotation={[0, th, 0]}>
      <Box p={[-DW7 / 2, 2.1, 0]} s={[DW7, 4.2, 0.12]} color="#2f4a8a" /><SPlane k="crewonly" p={[-DW7 / 2, 2.9, 0.08]} s={[1.0, 0.36]} px={[200, 72]} draw={label("CREW ONLY", "#e5233a", "#fff", 30)} />
      <Box p={[-DW7 + 0.18, 2.0, 0.1]} s={[0.1, 0.32, 0.1]} color="#8a96b0" line={2} />
      <Box p={[-DW7 / 2, 3.2, 0.07]} s={[0.36, 0.36, 0.02]} color="#1b1b2a" line={2} />
    </group>
    {/* cabin beyond the door */}
    <Surface p={[0, 0.01, -5.5]} s={[4.6, 5]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#2f4a8a" b="#2a4280" unit={0.9} />
    <Box p={[0, 2.7, -7.2]} s={[4.6, 5.4, 0.2]} color="#e9e2d0" />
    <Box p={[-1.3, 1.0, -6.6]} s={[1.0, 2.0, 1.0]} color="#9aa3b8" /><Box p={[1.3, 1.0, -6.6]} s={[1.0, 2.0, 1.0]} color="#9aa3b8" />
    <GlowS p={[0, 4.6, -5.5]} r={2.2} color="rgba(255,225,170,1)" o={0.45} />
    {/* the attendant */}
    <Person p={P} sy={0} look={W.crew} f={f} pose={{ mood: shock ? (t < 12.9 ? "shock" : "worry") : "smile", walk: (walkZ + 4.25) * WALK, speed: t > 11.55 && t < 12.45 ? 0.6 : 0, armL: toLocal(P, edge, cam), armLK: handK, arms: shock ? "head" : undefined, armK: seg(t, 12.65, 12.85), squash: j.sq, air: j.air > 0 ? 1 : 0, nerv: shock ? 0.6 : 0, sweat: t > 12.8 ? 1 : 0, lookX: shock ? Math.sin(t * 9) * 0.6 : 0 }} />
    {/* empty pilot seats, yokes moving by themselves, headsets left behind */}
    {[-1, 1].map((s) => <group key={s} position={[s * 1.0, 0, -0.6]}>
      <Cyl p={[0, 0.5, 0]} rt={0.12} h={1.0} color="#2b3350" line={2} />
      <Box p={[0, 1.1, 0]} s={[1.1, 0.26, 1.0]} color="#c9a46a" /><Box p={[0, 2.2, -0.5]} s={[1.1, 2.0, 0.26]} color="#a8844e" /><Box p={[0, 2.2, -0.36]} s={[0.8, 1.6, 0.04]} color="#c9a46a" line={2} /><Box p={[0, 3.4, -0.52]} s={[0.7, 0.42, 0.22]} color="#a8844e" />
      <Box p={[-0.42, 1.25, 0.05]} s={[0.12, 0.08, 0.9]} color="#e5233a" line={1} />
      <group position={[0.15, 1.32, 0.15]}><Ring p={[0, 0, 0]} r={0.26} tube={0.04} color="#1b1b2a" arc={PI} rot={[-PI / 2 + 0.3, 0, 0.4]} /><Ball p={[-0.25, 0.02, 0.05]} r={0.1} color="#1b1b2a" ink={0.02} /><Ball p={[0.25, 0.02, -0.05]} r={0.1} color="#1b1b2a" ink={0.02} /></group>
      <Box p={[0, 0.9, 1.15]} s={[0.14, 1.8, 0.14]} color="#2b3350" line={2} />
      <group position={[0, 1.85, 1.15]} rotation={[0, 0, yoke(s)]}><Box p={[0, 0, 0]} s={[0.9, 0.12, 0.12]} color="#1b1b2a" line={2} />{[-1, 1].map((q) => <Box key={q} p={[q * 0.45, 0.15, 0]} s={[0.12, 0.42, 0.12]} color="#1b1b2a" line={2} />)}</group>
    </group>)}
    <Box p={[0, 0.65, 0.6]} s={[0.6, 1.3, 1.3]} color="#4a5468" />
    {[0, 1, 2].map((i) => <Box key={i} p={[-0.12 + i * 0.12, 1.4, 0.4 + i * 0.1]} s={[0.06, 0.3, 0.06]} color="#e8eef8" line={1} />)}
    {/* dashboard in the foreground */}
    <Box p={[0, 1.55, 2.0]} s={[4.6, 0.5, 0.9]} color="#2b3350" />
    {[-1.4, -0.45, 0.45, 1.4].map((x, i) => <React.Fragment key={x}><Box p={[x, 1.85, 1.75]} s={[0.8, 0.6, 0.06]} color="#111522" line={2} /><SPlane k={"pfd" + i} p={[x, 1.85, 1.71]} rot={[0, PI, 0]} s={[0.68, 0.48]} px={[136, 96]} draw={(c, Wd, Hh) => { const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#2f8cff"); g.addColorStop(0.5, "#2f8cff"); g.addColorStop(0.5, "#a0623a"); g.addColorStop(1, "#a0623a"); c.fillStyle = g; c.fillRect(0, 0, Wd, Hh); c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(20, Hh / 2); c.lineTo(Wd - 20, Hh / 2); c.stroke(); c.fillStyle = "#ffc23a"; c.fillRect(Wd / 2 - 18, Hh / 2 - 3, 36, 6); }} /></React.Fragment>)}
    <GlowS p={[0, 2.0, 1.6]} r={1.6} color="rgba(120,180,255,1)" o={0.18} />
  </>);
};

/* =================== S8 13.24 – 16.45  "Cars drifted across highways with nobody behind the wheel." =================== */
const K8: Key[] = [
  { t: 13.05, pos: [-1.2, 5.6, 11.0], look: [0.5, 1.7, -2.6], fov: 50 },
  { t: 14.6, pos: [-0.5, 5.4, 9.6], look: [0.6, 1.8, -2.8], fov: 50 },
  { t: 15.35, pos: [0.4, 5.6, 5.4], look: [1.0, 1.8, -1.9], fov: 48 },
  { t: 16.65, pos: [0.8, 5.5, 4.2], look: [1.2, 2.0, -2.2], fov: 46 },
];
export const S8 = ({ t, f }: Ctx) => {
  const cam = camAt(t, K8).pos, v = 16;
  const zE = -1.5 * seg(t, 13.5, 16.3, Easing.inOut(Easing.sin)), yawE = 0.07 * Math.sin((t - 13.3) * 1.3) + 0.05;
  const steer = 0.6 * Math.sin((t - 13.2) * 1.7);
  const wz = -5.6, P: V3 = [1.0, 0.75, wz - 0.9], whW: V3 = [2.24, 2.64, wz - 0.9];
  const shock = t > 14.3;
  const road = (x: number) => ((x % 48) + 48) % 48 - 24;
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#fff0d8" />
    <SPlane k="sky8" p={[0, 14, -60]} s={[200, 50]} px={[32, 256]} draw={grad("#5aa8ff", "#a8d8ff", "#f4fbff")} />
    <Surface p={[0, 0, -30]} s={[160, 80]} rot={[-PI / 2, 0, 0]} kind="tile" a="#6abf5a" b="#62b552" unit={3} />
    <Box p={[0, 0.01, -3.4]} s={[160, 0.02, 12.4]} color="#4f5262" line={0} />
    {Array.from({ length: 12 }, (_, i) => <React.Fragment key={i}><Box p={[road(i * 4 - t * v), 0.04, -2.75]} s={[1.8, 0.02, 0.16]} color="#fff6c0" line={0} /><Box p={[road(i * 4 + 2 - t * v), 0.04, -8.3]} s={[1.8, 0.02, 0.16]} color="#fff6c0" line={0} /></React.Fragment>)}
    <Box p={[0, 0.04, 2.6]} s={[160, 0.02, 0.18]} color="#ffffff" line={0} />
    {/* guard rail posts + trees + far hills streaming past (parallax) */}
    {Array.from({ length: 16 }, (_, i) => <Box key={i} p={[road(i * 3 - t * v), 0.5, 3.3]} s={[0.14, 1.0, 0.14]} color="#c9ced8" line={2} />)}
    <Box p={[0, 0.85, 3.3]} s={[160, 0.25, 0.08]} color="#d8dde8" line={2} />
    {Array.from({ length: 10 }, (_, i) => <Tree key={i} p={[road(i * 5 - t * v * 0.9), 0, -13 - (i % 3) * 2]} s={1.6} leaf={i % 2 ? "#2f9e5a" : "#3fae5a"} />)}
    <SPlane k="hills8" p={[-t * 1.2, 5, -45]} s={[220, 14]} px={[1100, 70]} draw={(c, Wd, Hh) => { c.clearRect(0, 0, Wd, Hh); c.fillStyle = "#4a9a7a"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, Hh); for (let x = 0; x <= Wd; x += 20) c.lineTo(x, Hh * (0.4 + 0.25 * Math.sin(x * 0.011) + 0.12 * Math.sin(x * 0.037))); c.lineTo(Wd, Hh); c.fill(); c.stroke(); }} />
    <Gantry p={[40 - (t - 13.24) * v, 0, -4.5]} w={16} text="CENTRAL" sub="EXIT 6  ▸ 2 km" />
    {/* the empty convertible drifting across the lane line */}
    <Car p={[0, 0, zE]} yaw={yawE} s={2} color="#e5233a" wheelRot={t * v / 0.84} steer={steer} />
    {/* woman in the next lane, staring across */}
    <Car p={[1.0, 0, wz]} s={2} color="#2f8cff" wheelRot={t * v / 0.84} roof={false} />
    <Person p={P} shadow={false} look={W.green} f={f} pose={{ mood: shock ? "shock" : "smile", armR: toLocal(P, [whW[0], whW[1] + 0.25, whW[2]], cam), armL: toLocal(P, [whW[0], whW[1] - 0.2, whW[2]], cam), lookX: shock ? -1 : 0.4, nerv: shock ? 0.6 : 0, sweat: t > 14.8 ? 1 : 0, squash: t > 14.3 && t < 14.45 ? -0.06 : 0 }} />
    <Bubble p={[1.6, 4.9, wz - 0.6]} s={[1.8, 0.9]} text={"HEY!!"} n={(t - 14.4) * 20} o={seg(t, 14.35, 14.45) * (1 - seg(t, 15.4, 15.6))} tail={-0.3} />
  </>);
};
