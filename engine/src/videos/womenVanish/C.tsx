// WomenVanish S9–S13: juggling the empty roles (dolly zoom), society on a fraying rope, Tokyo lab chill, cryo hall, Earth with no womb.
import React from "react";
import * as THREE from "three";
import { Easing } from "remotion";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../../style/toon";
import { Look } from "../../style/puppet";
import { Person, Lights, seg, lerp, clamp, V3 } from "../../style/kit";
import { Plant, Monitor } from "../../style/props";
import { Cam, Key, camAt, FaceGroup, hand, Globe, StreetLamp, Bin, SpotCone } from "../../style/extra";
import { SPlane, GlowS, DustS, Spark, Ring, Vial, GableHouse, Tree, InstCyl, HandGrip } from "../../style/extra2";
import { Ctx, PI, WALK, grad, label, toLocal, men, doc } from "./common";

/* =================== S9 25.60 – 28.05  "Men scrambled to fill the empty roles..." (dolly zoom on a juggler) =================== */
const dz = (t: number) => lerp(5.2, 9.5, Easing.inOut(Easing.sin)(seg(t, 25.5, 28.2, Easing.linear)));
const HJ = 3.75, TC = 1.05;
const hatDraw = (kind: number) => kind === 0
  ? <group><Box p={[0, 0, 0]} s={[0.5, 0.22, 0.32]} color="#ffffff" line={2} /><Box p={[0, 0.02, 0.17]} s={[0.14, 0.05, 0.01]} color="#e5233a" line={0} /><Box p={[0, 0.02, 0.17]} s={[0.05, 0.14, 0.01]} color="#e5233a" line={0} /></group>
  : kind === 1 ? <group><Cyl p={[0, 0.05, 0]} rt={0.3} rb={0.24} h={0.2} color="#1d2f66" line={2} /><Box p={[0, -0.04, 0.24]} s={[0.4, 0.04, 0.2]} color="#1b1b2a" line={1} /><Box p={[0, 0.03, 0.27]} s={[0.12, 0.08, 0.02]} color="#ffc23a" line={1} /></group>
  : <group><Box p={[0, 0.1, 0]} s={[0.62, 0.05, 0.62]} rot={[0, PI / 4, 0]} color="#1b1b2a" line={2} /><Cyl p={[0, -0.02, 0]} rt={0.2} h={0.2} color="#1b1b2a" line={2} /><Box p={[0.22, 0.0, 0.0]} s={[0.03, 0.22, 0.03]} color="#ffc23a" line={0} /></group>;
export const S9 = ({ t, f }: Ctx) => {
  const d = dz(t), fov = (2 * Math.atan(5.75 / (2 * d)) * 180) / PI;
  const P: V3 = [0, 0, 0.6];
  const R: [number, number] = [0.3, 0.44], L: [number, number] = [-0.3, 0.44];
  const hatAt = (k: number): [number, number, number] => { const u = (((t - 25.4) / TC + k / 3) % 1 + 1) % 1;
    if (u < 0.72) { const v = u / 0.72; return [lerp(R[0], L[0], v), R[1] + 4 * 0.58 * v * (1 - v), v * 6]; }
    const v = (u - 0.72) / 0.28; return [lerp(L[0], R[0], v), L[1] - 0.06 * Math.sin(PI * v), 6]; };
  const bob = (ph: number) => 0.04 * Math.sin((t - 25.4) / TC * 3 * 2 * PI + ph);
  const runners = [{ x0: -6.5, v: 3.2, z: -1.9, lk: men[2] }, { x0: 6.8, v: -2.9, z: -2.3, lk: men[4] }];
  const fear = t > 27.2;
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0.25, 2.3, P[2] + d], look: [0, 1.95, P[2]], fov }]} />
    <Lights warm="#ffe0f0" />
    <Surface p={[0, 0, -2]} s={[40, 30]} rot={[-PI / 2, 0, 0]} kind="tile" a="#e7c6d6" b="#dcb8c9" unit={1.6} />
    <Surface p={[0, 6, -4]} s={[40, 12]} kind="brick" a="#c9506e" b="#bb4462" unit={1.3} />
    {/* HELP WANTED wall: flyers, some already torn off */}
    <Box p={[0, 3.6, -3.92]} s={[8.6, 4.6, 0.1]} color="#b0784a" line={4} />
    <SPlane k="hw" p={[0, 6.6, -3.85]} s={[6.4, 1.1]} px={[640, 110]} draw={label("HELP WANTED", "#ffc23a", "#1b1b2a", 84)} />
    {["NURSE", "TEACHER", "PILOT", "DOCTOR", "DRIVER", "CHEF", "PILOT", "NURSE", "MIDWIFE", "COP"].map((j, i) => { const x = -3.4 + (i % 5) * 1.7, y = 4.9 - Math.floor(i / 5) * 1.9; const torn = (i === 1 && t > 26.2) || (i === 7 && t > 26.55);
      return torn ? <SPlane key={i} k="pin" p={[x, y + 0.55, -3.84]} s={[0.25, 0.25]} px={[32, 32]} draw={(c, W, H) => { c.fillStyle = "#e5233a"; c.beginPath(); c.arc(W / 2, H / 2, 12, 0, 7); c.fill(); }} />
        : <SPlane key={i} k={"fly" + j} p={[x, y, -3.84]} rot={[0, 0, ((i * 7) % 5 - 2) * 0.04]} s={[1.4, 1.6]} px={[140, 160]} draw={(c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); c.fillStyle = "#1d2f66"; c.font = "900 26px Inter, Arial"; c.textAlign = "center"; c.fillText(j, W / 2, 50); c.save(); c.translate(W / 2, 108); c.rotate(-0.25); c.strokeStyle = "#e5233a"; c.lineWidth = 5; c.strokeRect(-56, -20, 112, 40); c.fillStyle = "#e5233a"; c.font = "900 24px Inter, Arial"; c.fillText("URGENT", 0, 9); c.restore(); }} />; })}
    <StreetLamp p={[-5.6, 0, -3.0]} on={0.5} /><StreetLamp p={[5.6, 0, -3.0]} on={0.5} flip /><Bin p={[4.6, 0, -2.6]} /><Plant p={[-4.6, 0, -3.0]} s={1.1} />
    <SpotCone p={[0, 9, 0.6]} h={9} r={2.4} color="#fff2c0" o={0.12} /><GlowS p={[0, 0.05, 0.8]} r={1.6} color="rgba(255,240,190,1)" o={0.25} />
    {/* men scrambling past, tearing flyers off the wall */}
    {runners.map((r, i) => { const x = r.x0 + r.v * (t - 25.6), dist = Math.abs(x - r.x0); const ok = t > 25.6 && Math.abs(x) < 9;
      return ok ? <React.Fragment key={i}><Person p={[x, 0, r.z]} h={3.4} look={r.lk} f={f} pose={{ mood: "worry", walk: dist * WALK * 0.8, speed: 1, flip: r.v < 0, armR: [0.24, 0.62], sweat: 0.8, tilt: r.v > 0 ? 0.08 : -0.08 }} />
        <FaceGroup p={[x, 0, r.z]}><SPlane k="flyT" p={hand(3.4, [0.24, 0.62], 0, r.v < 0, 0.1)} s={[0.6, 0.7]} px={[60, 70]} draw={label("JOB", "#fffaf0", "#e5233a", 22)} /></FaceGroup></React.Fragment> : null; })}
    {/* hero juggling three role hats */}
    <Person p={P} h={HJ} look={men[0]} f={f} pose={{ mood: fear ? "gulp" : "focus", armR: [R[0] + 0.02, R[1] + bob(0)], armL: [L[0] - 0.02, L[1] + bob(PI)], lookX: Math.sin((t - 25.4) / TC * 2 * PI) * 0.8, sweat: t > 26.6 ? 1 : 0.4, nerv: fear ? 0.65 : 0.3 }} />
    <FaceGroup p={P}>{[0, 1, 2].map((k) => { const [x, y, sp] = hatAt(k); return <group key={k} position={hand(HJ, [x, y], 0, false, 0.32)} rotation={[0.3, 0, sp * (k % 2 ? 1 : -1)]} scale={1.3}>{hatDraw(k)}</group>; })}
      <HandGrip h={HJ} tgt={[R[0] + 0.02, R[1] + bob(0)]} dz={0.34} /><HandGrip h={HJ} tgt={[L[0] - 0.02, L[1] + bob(PI)]} dz={0.34} /></FaceGroup>
    <DustS t={t} c={[0, 2, 0]} area={[3, 3, 2]} color="rgba(255,230,200,.9)" />
  </>);
};

/* =================== S10 28.05 – 30.30  "And society held on... barely." (men hold a hanging city on a fraying rope) =================== */
const SNAP = 29.72, PX = 3.0;
const K10: Key[] = [
  { t: 28.0, pos: [1.0, 2.2, 15.5], look: [0.9, 1.0, 0], fov: 58 },
  { t: 29.6, pos: [1.1, 2.3, 14.2], look: [1.0, 1.0, 0], fov: 58 },
  { t: 30.5, pos: [1.4, 1.8, 12.8], look: [1.3, 0.6, 0], fov: 57 },
];
export const S10 = ({ t, f }: Ctx) => {
  const ds = t - SNAP, sag = ds > 0 ? 0.85 * (1 - Math.exp(-ds * 7) * Math.cos(ds * 26)) : -0.08 * seg(t, 28.9, 29.4);
  const yP = -1.2 - sag, hook = yP + 2.2;
  const slip = ds > 0 ? 0.38 * (1 - Math.exp(-ds * 9)) : 0;
  const strain = t > 28.95;
  const MX = [-0.35, -1.1, -1.85, -2.6];
  const rope = (a: V3, b: V3, r = 0.07, col = "#d9b06a") => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return <Cyl p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]]} rt={r} h={L} rot={[0, 0, Math.atan2(dy, dx) - PI / 2]} color={col} line={2} />; };
  const fray = hook + 1.4;
  return (<>
    <Cam t={t} keys={K10} impacts={[[SNAP, 0.07]]} fovKick={[SNAP]} />
    <Lights warm="#ffb890" />
    <SPlane k="sky10" p={[2, 4, -40]} s={[140, 90]} px={[32, 256]} draw={grad("#3a2a8a", "#7a3a9a", "#e0607a", "#3a1a4a")} />
    <SPlane k="void10" p={[6, -14, -6]} s={[40, 26]} px={[32, 128]} draw={grad("rgba(20,8,40,0)", "#0a0418", "#000000")} />
    {/* cliff top + face */}
    <Surface p={[-6.4, 0, 0]} s={[15.2, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a="#a07a5a" b="#94704e" unit={1.8} />
    <Box p={[-6.4, -10, 0]} s={[15.2, 19.9, 13.9]} color="#7a4a3a" line={3} />
    {[[0.8, -2, 2], [1.0, -5, 1], [0.7, -8, 3]].map(([x, y, z], i) => <Box key={i} p={[x, y, z]} s={[0.8, 1.6, 1.4]} rot={[0, 0, 0.3]} color="#4a2e2e" line={2} />)}
    <Tree p={[-6.5, 0, -3]} s={1.1} leaf="#3a8a5a" /><Tree p={[-4.2, 0, -4.5]} s={0.9} leaf="#2f7a4a" />
    {/* gallows post + arm + pulleys */}
    <Cyl p={[1.0, 2.8, 0]} rt={0.18} h={5.6} color="#8a5a32" /><Box p={[2.0, 5.5, 0]} s={[2.4, 0.3, 0.3]} color="#8a5a32" />
    <Box p={[1.5, 4.6, 0]} s={[0.2, 1.6, 0.2]} rot={[0, 0, 0.8]} color="#8a5a32" line={2} />
    <Ring p={[PX, 5.32, 0.0]} r={0.22} tube={0.06} color="#9aa3b8" /><Ring p={[1.0, 1.35, 0.25]} r={0.2} tube={0.05} color="#9aa3b8" />
    {/* the rope: hands -> base pulley -> up the post -> along the arm -> down to the hook (frays above the hook) */}
    {rope([MX[3] - 0.3 + slip, 1.35, 0.25], [1.0, 1.35, 0.25])}
    {rope([1.15, 1.35, 0.0], [1.15, 5.4, 0.0])}{rope([1.15, 5.62, 0.0], [PX, 5.62, 0.0])}
    {rope([PX + 0.2, 5.32, 0.0], [PX + 0.2, fray + 0.25, 0.0])}
    {rope([PX + 0.16, fray + 0.25, 0.0], [PX + 0.16, hook, 0.0], 0.025)}
    {ds < 0 ? rope([PX + 0.25, fray + 0.25, 0.0], [PX + 0.25, hook, 0.0], 0.03) : <>{rope([PX + 0.25, fray + 0.25, 0.0], [PX + 0.25 + 0.3 * clamp(ds * 4), fray + 0.25 - 0.5 + 0.2 * clamp(ds * 4), 0.0], 0.025)}{rope([PX + 0.25, hook + 0.5 * (1 - clamp(ds * 3)), 0.0], [PX + 0.25 - 0.25 * clamp(ds * 4), hook, 0.0], 0.025)}</>}
    {t > SNAP && t < SNAP + 0.5 ? <Spark p={[PX + 0.2, fray, 0.2]} t={t} t0={SNAP} dur={0.45} s={0.7} /> : null}
    {/* hanging platform: SOCIETY */}
    <group position={[PX + 0.2, yP, 0]} rotation={[0, 0, ds > 0 ? 0.06 * Math.exp(-ds * 3) * Math.sin(ds * 9) : 0.015 * Math.sin(t * 2)]}>
      {[[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]].map(([x, z], i) => <Cyl key={i} p={[x / 2, 1.2, z]} rt={0.02} h={Math.hypot(x, 2.0)} rot={[0, 0, Math.atan2(x, 2.0)]} color="#2b3350" line={1} />)}<Box p={[0, 2.2, 0]} s={[0.12, 0.12, 2.5]} color="#2b3350" line={1} />
      <Box p={[0, 0, 0]} s={[3.6, 0.4, 2.8]} color="#6a8a4a" /><Box p={[0, -0.35, 0]} s={[3.4, 0.3, 2.6]} color="#5a3a2a" line={3} />
      <GableHouse p={[-1.0, 0.2, -0.5]} w={0.9} h={1.2} d={0.9} color="#e5483f" seed={2} /><GableHouse p={[0.1, 0.2, -0.7]} w={0.8} h={1.5} d={0.8} color="#ffc23a" seed={3} /><GableHouse p={[1.1, 0.2, -0.4]} w={0.9} h={1.0} d={0.9} color="#2f8cff" seed={4} />
      <Tree p={[-1.3, 0.2, 0.8]} s={0.35} /><Tree p={[1.3, 0.2, 0.8]} s={0.3} />
      <SPlane k="soc" p={[0, -0.05, 1.42]} s={[2.6, 0.5]} px={[260, 50]} draw={label("SOCIETY", "#fffaf0", "#1d2f66", 38)} />
      <Ball p={[0, 2.2, 0]} r={0.12} color="#9aa3b8" /></group>
    {/* the men holding on */}
    {MX.map((x, i) => { const lean = strain ? -0.2 : -0.1, sq = ds > 0 && ds < 0.25 ? -0.1 : 0;
      return <Person key={i} p={[x + slip, 0, 0.25]} h={3.5} look={men[i]} f={f} pose={{ mood: ds > 0 && ds < 0.5 ? "shock" : strain ? "angry" : "grin", tilt: lean + (ds > 0 && ds < 0.3 ? 0.12 : 0), squash: sq, armR: [0.16, 0.38], armL: [-0.06, 0.38], nerv: strain ? 0.75 : 0.3, sweat: t > 29.2 ? 1 : 0, seed: i * 3 }} />; })}
    <DustS t={t} c={[-1.5, 0.4, 0.5]} area={[2.5, 0.4, 0.8]} color="rgba(220,180,140,.8)" />
  </>);
};

/* =================== S11 30.30 – 34.30  "Until a team of geneticists in Tokyo made a chilling realization." =================== */
const CH = 32.9;
const K11: Key[] = [
  { t: 30.2, pos: [0.5, 2.9, 2.0], look: [0, 2.8, -1.5], fov: 50 },
  { t: 31.9, pos: [-2.6, 3.3, 6.8], look: [0, 2.7, -2.2], fov: 54 },
  { t: 32.85, pos: [-2.4, 3.2, 6.4], look: [0, 2.6, -2.2], fov: 54 },
  { t: 33.4, pos: [-2.9, 3.0, 3.8], look: [-1.5, 2.5, -1.3], fov: 46 },
  { t: 34.5, pos: [-2.8, 3.0, 3.6], look: [-1.5, 2.5, -1.3], fov: 46 },
];
const tokyo = (c: CanvasRenderingContext2D, W: number, H: number) => {
  grad("#0a0a2e", "#2a1a5e", "#5a2a6e")(c, W, H);
  c.fillStyle = "rgba(255,255,255,.08)"; c.beginPath(); c.moveTo(W * 0.62, H * 0.62); c.lineTo(W * 0.78, H * 0.38); c.lineTo(W * 0.94, H * 0.62); c.fill();
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,240,${0.3 + (i % 3) * 0.2})`; c.fillRect((i * 97) % W, (i * 53) % (H * 0.35), 2, 2); }
  const tx = W * 0.3; c.strokeStyle = "#ff4a3a"; c.lineWidth = 6; c.beginPath(); c.moveTo(tx - 60, H * 0.8); c.lineTo(tx, H * 0.18); c.lineTo(tx + 60, H * 0.8); for (let k = 1; k < 8; k++) { const y = H * 0.18 + k * H * 0.08, w = 60 * (k / 8); c.moveTo(tx - w, y); c.lineTo(tx + w, y); } c.stroke();
  c.fillStyle = "#ffffff"; c.fillRect(tx - 24, H * 0.44, 48, 16); c.fillStyle = "#ff4a3a"; c.beginPath(); c.arc(tx, H * 0.17, 8, 0, 7); c.fill();
  for (let i = 0; i < 26; i++) { const bw = 40 + ((i * 31) % 50), bh = H * (0.18 + ((i * 41) % 40) / 100), x = (i * 61) % W - 20; c.fillStyle = ["#141a46", "#1d1f5a", "#26205e"][i % 3]; c.fillRect(x, H - bh, bw, bh);
    for (let y = H - bh + 8; y < H - 6; y += 14) for (let xx = x + 5; xx < x + bw - 6; xx += 11) if (((xx * 7 + y * 3) | 0) % 5 > 2) { c.fillStyle = "#ffd770"; c.fillRect(xx, y, 5, 6); }
    if (i % 4 === 1) { c.fillStyle = ["#ff4fa0", "#2fe0ff", "#ffe23a", "#7c4dff"][i % 4]; c.fillRect(x + 6, H - bh + 14, bw * 0.3, 40); } }
};
export const S11 = ({ t, f }: Ctx) => {
  const frost = seg(t, CH - 0.05, CH + 0.9, Easing.out(Easing.quad)), cold = t > CH;
  const team: [V3, Look][] = [[[-1.95, 0, -1.3], { ...doc, hair: "swept", hairColor: "#111", glasses: true }], [[1.95, 0, -1.4], { ...doc, body: "#f4f6fb", shirt: "#2fd46a", hair: "grey" }], [[1.0, 0, -3.6], { ...doc, shirt: "#ff7a29", hair: "messy", hairColor: "#1b1b2a" }]];
  const hol = cold ? "#bfe9ff" : "#2fe0ff";
  return (<>
    <Cam t={t} keys={K11} fovKick={[CH + 0.02]} />
    <Lights warm={cold ? "#cfe6ff" : "#e0e8ff"} />
    <Surface p={[0, 0, -1]} s={[16, 14]} rot={[-PI / 2, 0, 0]} kind="tile" a="#24305a" b="#1f2a52" unit={1.4} />
    {/* panoramic window over night Tokyo; frost creeps in from the edges at "chilling" */}
    <SPlane k="tokyo" p={[0, 3.6, -6.3]} s={[14, 6.2]} px={[1120, 496]} draw={tokyo} />
    {frost > 0 ? <CanvasPlane p={[0, 3.6, -6.2]} s={[14, 6.2]} px={[280, 124]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); const g = c.createRadialGradient(W / 2, H / 2, W * (0.62 - 0.45 * frost), W / 2, H / 2, W * 0.7); g.addColorStop(0, "rgba(220,240,255,0)"); g.addColorStop(1, `rgba(220,240,255,${0.85 * frost})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = `rgba(255,255,255,${0.7 * frost})`; c.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const a = i * 2.4, x0 = i % 2 ? (i % 4 < 2 ? 0 : W) : (i * 37) % W, y0 = i % 2 ? (i * 23) % H : (i % 4 < 2 ? 0 : H); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * 40 * frost + (W / 2 - x0) * 0.25 * frost, y0 + Math.sin(a) * 20 * frost + (H / 2 - y0) * 0.25 * frost); c.stroke(); } }} /> : null}
    {[-7, -3.5, 0, 3.5, 7].map((x) => <Box key={x} p={[x, 3.6, -6.15]} s={[0.18, 6.4, 0.2]} color="#c9ced8" line={2} />)}
    <Box p={[0, 0.4, -6.2]} s={[14.4, 0.8, 0.3]} color="#3a4a7a" /><Box p={[0, 6.8, -6.2]} s={[14.4, 0.3, 0.3]} color="#3a4a7a" />
    <Surface p={[-7, 3.5, -1]} s={[12, 7]} rot={[0, PI / 2, 0]} kind="plain" a="#e8eef6" b="#e8eef6" />
    {/* lab dressing */}
    {[[-6.4, -4], [-6.4, -1]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Box p={[0, 0.6, 0]} s={[1.2, 1.2, 2.4]} color="#f4f6fb" /><Monitor p={[0.1, 1.2, 0]} rot={[0, PI / 2, 0]} s={1.1} screen={i ? "#1d6a5a" : "#2a3a8a"} /></group>)}
    <Box p={[5.6, 1.3, -4.6]} s={[1.6, 2.6, 1.0]} color="#e8eef6" /><SPlane k="m80" p={[5.6, 1.7, -4.08]} s={[1.2, 0.8]} px={[120, 80]} draw={label("-80°C", "#2f6bff", "#fff", 30)} />
    <Plant p={[6.2, 0, -2]} s={1.0} />
    {/* hologram table + DNA helix */}
    <Cyl p={[0, 0.6, -1.6]} rt={1.2} rb={0.9} h={1.2} color="#2b3350" /><Cyl p={[0, 1.22, -1.6]} rt={1.15} h={0.04} color={hol} line={1} />
    <GlowS p={[0, 2.8, -1.3]} r={2.4} color={cold ? "rgba(190,230,255,1)" : "rgba(40,220,255,1)"} o={0.35} />
    <group position={[0, 1.5, -1.6]} rotation={[0, t * 1.4, 0]}>
      {Array.from({ length: 16 }, (_, i) => { const a = i * 0.55, y = i * 0.17; return <React.Fragment key={i}>
        <Ball p={[Math.cos(a) * 0.55, y, Math.sin(a) * 0.55]} r={0.08} color={hol} ink={0.02} /><Ball p={[-Math.cos(a) * 0.55, y, -Math.sin(a) * 0.55]} r={0.08} color={i % 2 ? "#ff4fa0" : hol} ink={0.02} />
        <Cyl p={[0, y, 0]} rt={0.02} h={1.1} rot={[0, -a, PI / 2]} color="#e8f8ff" line={0} /></React.Fragment>; })}</group>
    {/* the team */}
    {team.map(([p, lk], i) => <Person key={i} p={p} h={3.6} look={lk} f={f} pose={{ mood: t < CH ? (i === 0 ? "focus" : "deadpan") : t < CH + 0.6 ? "shock" : "worry", talking: i === 1 && t < 32.2, lookX: (p[0] > 0 ? -0.8 : 0.8) * (t < CH ? 1 : 0.2), arms: t > CH + 0.15 ? (i === 2 ? "head" : "chest") : undefined, armK: seg(t, CH + 0.15, CH + 0.4), armR: t < CH && i === 0 ? [0.26, 0.4] : undefined, nerv: cold ? 0.7 : 0, squash: t > CH && t < CH + 0.15 ? -0.07 : 0, seed: i * 5 }} />)}
    {cold ? team.map(([p], i) => { const u = ((t - CH) * 0.9 + i * 0.33) % 1; return <GlowS key={"b" + i} p={[p[0] + 0.25 * (p[0] > 0 ? -1 : 1), 2.75 + u * 0.4, p[2] + 0.4]} r={0.25 + u * 0.35} color="rgba(235,248,255,1)" o={0.55 * (1 - u)} />; }) : null}
    <DustS t={t} c={[0, 2.5, -1.5]} area={[2, 1.5, 1]} color={cold ? "rgba(230,245,255,.9)" : "rgba(120,240,255,.9)"} fall={cold ? 0.25 : 0} />
  </>);
};

/* =================== S12 34.30 – 41.15  "They had millions of frozen samples... sperm cells... eggs... embryos..." =================== */
const ZONES = [{ name: "SPERM CELLS", col: "#5fb8ff", z0: 0, sign: -5, t: 36.7 }, { name: "EGGS", col: "#ff7ab8", z0: -20, sign: -25, t: 38.37 }, { name: "EMBRYOS", col: "#ffc23a", z0: -40, sign: -45, t: 39.6 }];
const tanks = ZONES.map((zn) => { const a: V3[] = []; for (let c = 0; c < 6; c++) for (let r = 0; r < 12; r++) for (const sd of [-1, 1]) a.push([sd * (1.9 + c * 1.7), 0, zn.z0 - 1 - r * 1.55]); return a; });
const K12: Key[] = [
  { t: 34.2, pos: [-0.4, 2.8, 13.2], look: [0.6, 1.7, 5.8], fov: 50 },
  { t: 34.75, pos: [-0.3, 3.2, 13.0], look: [0.6, 1.8, 5.4], fov: 50 },
  { t: 35.55, pos: [0, 15, 13], look: [0, 0, -22], fov: 56 },
  { t: 36.3, pos: [0, 15.5, 12], look: [0, 0, -24], fov: 56 },
  { t: 36.95, pos: [0, 5.0, 4.8], look: [0, 4.0, -5], fov: 54 },
  { t: 37.85, pos: [0.2, 4.9, 3.8], look: [0, 4.0, -5], fov: 54 },
  { t: 38.45, pos: [0.3, 4.9, -15.6], look: [0, 4.0, -25], fov: 54 },
  { t: 39.05, pos: [0.2, 4.9, -16.6], look: [0, 4.0, -25], fov: 54 },
  { t: 39.72, pos: [-0.3, 4.9, -35.6], look: [0, 4.0, -45], fov: 54 },
  { t: 41.3, pos: [-0.3, 4.6, -37.2], look: [0, 3.8, -45], fov: 52 },
];
export const S12 = ({ t, f }: Ctx) => {
  const lid = seg(t, 34.45, 34.9, Easing.out(Easing.back(1.6)));
  const tech: V3 = [-0.25, 0, 6.2], cam = camAt(t, K12).pos;
  const lidEdge: V3 = [1.2 - 0.7 * Math.cos(lid * 1.6), 1.7 + 0.7 * Math.sin(lid * 1.6), 6.0];
  const tgt = toLocal(tech, lidEdge, cam, 3.6);
  return (<>
    <Cam t={t} keys={K12} fovKick={[34.75, 36.72, 38.4, 39.62]} />
    <Lights warm="#d8ecff" />
    <Surface p={[0, 0, -22]} s={[30, 76]} rot={[-PI / 2, 0, 0]} kind="tile" a="#3a4a6a" b="#33435f" unit={1.6} />
    <Box p={[0, 0.02, -22]} s={[1.6, 0.04, 76]} color="#2fe0ff" line={1} />
    <SPlane k="wall12" p={[0, 10, -60]} s={[40, 20]} px={[32, 128]} draw={grad("#0e1430", "#1d2a5a")} />
    {[-14, 14].map((x) => <Surface key={x} p={[x, 6, -22]} s={[76, 12]} rot={[0, x < 0 ? PI / 2 : -PI / 2, 0]} kind="plain" a="#18224a" b="#18224a" />)}
    {ZONES.map((zn, i) => { const on = seg(t, zn.t - 0.15, zn.t + 0.2); return <React.Fragment key={i}>
      <InstCyl k={"tank" + i} items={tanks[i]} r={0.55} h={1.5} color="#c9d2e2" />
      <InstCyl k={"lid" + i} items={tanks[i].map((q) => [q[0], 1.5, q[2]] as V3)} r={0.42} h={0.14} color={zn.col} ink={0.03} />
      <group position={[0, 5.6, zn.sign]}><Cyl p={[-1.7, 1.3, 0]} rt={0.02} h={2.6} color="#9aa3b8" line={1} /><Cyl p={[1.7, 1.3, 0]} rt={0.02} h={2.6} color="#9aa3b8" line={1} />
        <SPlane k={"zs" + i} p={[0, 0, 0]} s={[3.8, 0.9]} px={[420, 100]} draw={label(zn.name, "#0e1430", zn.col, 60)} />
        <GlowS p={[0, 0, 0.4]} r={3.4} color={zn.col === "#5fb8ff" ? "rgba(95,184,255,1)" : zn.col === "#ff7ab8" ? "rgba(255,122,184,1)" : "rgba(255,194,58,1)"} o={0.12 + 0.4 * on} /></group>
      <GlowS p={[0, 1.6, zn.z0 - 9]} r={9} color={zn.col === "#5fb8ff" ? "rgba(95,184,255,1)" : zn.col === "#ff7ab8" ? "rgba(255,122,184,1)" : "rgba(255,194,58,1)"} o={0.1 + 0.18 * on} />
      {on > 0 ? [-1.1, -0.4, 0.3, 1.0].map((x, k) => <Vial key={k} p={[x * 0.9, 2.3 + 0.08 * Math.sin(t * 2 + k), zn.sign + 3.6]} s={1.6} liquid={zn.col} cap="#e8eef6" glow={0.6 * on} />) : null}
    </React.Fragment>; })}
    {/* cold fog along the floor */}
    {Array.from({ length: 10 }, (_, i) => <SPlane key={i} k="fog12" p={[Math.sin(i * 3) * 4 + Math.sin(t * 0.3 + i) * 0.6, 0.5, 4 - i * 6]} s={[14, 2.2]} px={[128, 32]} additive draw={(c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(200,230,255,.28)"); g.addColorStop(1, "rgba(200,230,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />)}
    {/* opening: a technician lifts one lid, fog spills out */}
    <Cyl p={[1.2, 0.8, 6.0]} rt={0.7} h={1.6} color="#d8dee8" /><Cyl p={[1.2, 1.62, 6.0]} rt={0.5} h={0.04} color="#0e1430" line={1} />
    <group position={[0.5, 1.62, 6.0]} rotation={[0, 0, lid * 1.6]}><Cyl p={[0.7, 0.07, 0]} rt={0.72} h={0.14} color="#5fb8ff" /></group>
    {lid > 0.1 ? <><GlowS p={[1.2, 2.0 + lid * 0.5, 6.2]} r={1.0 + lid * 0.8} color="rgba(220,240,255,1)" o={0.5 * lid * (1 - seg(t, 35.4, 36.2))} />{[0, 1, 2].map((k) => <Vial key={k} p={[0.95 + k * 0.25, 1.45 + 0.45 * seg(t, 34.7, 35.2), 6.1]} s={0.9} glow={0.5} />)}</> : null}
    <Person p={tech} h={3.6} look={{ ...doc, hair: "swept", hairColor: "#1b1b2a", glasses: true }} f={f} pose={{ mood: lid > 0.5 ? "deadpan" : "focus", armR: tgt, armRK: 1 - seg(t, 35.0, 35.3), lookX: 0.8 }} />
    {t < 35.2 ? <FaceGroup p={tech}><HandGrip h={3.6} tgt={tgt} dz={0.2} /></FaceGroup> : null}
    <DustS t={t} c={[0, 3, -20]} area={[8, 4, 20]} n={22} color="rgba(220,240,255,.9)" fall={0.08} />
  </>);
};

/* =================== S13 41.15 – 44.67  "And not a single human womb left on Earth to carry them." =================== */
const K13: Key[] = [
  { t: 41.1, pos: [0.15, 0.55, 2.0], look: [0, 0.35, 0], fov: 50 },
  { t: 42.5, pos: [1.6, 1.3, 6.2], look: [0, -0.4, -7], fov: 52 },
  { t: 44.8, pos: [2.2, 1.6, 9.4], look: [0, -0.6, -9], fov: 52 },
];
const stars = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#03020f"; c.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,240,${0.3 + (i % 5) * 0.14})`; c.beginPath(); c.arc((i * 7919) % W, (i * 104729) % H, 0.8 + (i % 3) * 0.7, 0, 7); c.fill(); } };
export const S13 = ({ t, f }: Ctx) => {
  const scan = seg(t, 41.35, 42.55, Easing.inOut(Easing.sin)), found = t > 42.59;
  const beat = Math.pow(Math.max(0, Math.sin(t * 5.2)), 8), dim = 1 - 0.75 * seg(t, 43.9, 44.6);
  return (<>
    <Cam t={t} keys={K13} />
    <ambientLight intensity={0.55} /><directionalLight position={[-10, 4, 6]} intensity={2.2} color="#fff4e0" />
    <SPlane k="stars13" p={[0, 0, -60]} s={[160, 120]} px={[1024, 768]} draw={stars} />
    <Globe p={[0, -1.2, -10]} r={6} rotY={t * 0.12} tilt={0.3} />
    <GlowS p={[0, -1.2, -10.5]} r={9} color="rgba(80,160,255,1)" o={0.35} />
    {scan > 0 && scan < 1 ? <group position={[0, -1.2, -10]} rotation={[0, 0, 0.3]}><Ring p={[0, 6.4 - 12.8 * scan, 0]} r={Math.max(0.3, Math.sqrt(Math.max(0, 6.4 * 6.4 - (6.4 - 12.8 * scan) ** 2)))} tube={0.05} rot={[PI / 2, 0, 0]} color="#ff4fa0" /></group> : null}
    {/* the in-world readout */}
    <CanvasPlane p={[0.1, 1.75, -0.4]} rot={[0, 0.2, 0]} s={[2.2, 1.1]} px={[300, 150]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "rgba(10,20,50,.75)"; c.fillRect(0, 0, W, H); c.strokeStyle = found ? "#ff3b3b" : "#2fe0ff"; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6);
      c.fillStyle = "#cfe8ff"; c.font = "900 24px Inter, Arial"; c.textAlign = "left"; c.fillText("HUMAN WOMBS", 18, 36);
      if (!found) { c.fillStyle = "#2fe0ff"; c.font = "800 20px Inter, Arial"; c.fillText("SCANNING EARTH...", 18, 72); c.fillStyle = "#1d2f66"; c.fillRect(18, 98, W - 36, 22); c.fillStyle = "#2fe0ff"; c.fillRect(18, 98, (W - 36) * scan, 22); }
      else { c.fillStyle = "#ff3b3b"; c.font = "900 78px Inter, Arial"; c.fillText("0", 18, 128); c.font = "900 26px Inter, Arial"; c.fillText("FOUND", 80, 120); } }} />
    {/* one embryo, glowing like a heartbeat */}
    <Vial p={[0, 0.3, 0]} s={2.2} liquid="#ffc23a" cap="#e8eef6" glow={(0.5 + 0.6 * beat) * dim} rot={[0.1, 0, 0.12 + Math.sin(t * 0.8) * 0.05]} />
    <GlowS p={[0, 0.25, 0.3]} r={0.9 + 0.5 * beat} color="rgba(255,200,90,1)" o={(0.35 + 0.35 * beat) * dim} />
    {void f}{void Box}{void Ball}{void Surface}{void THREE}
  </>);
};
