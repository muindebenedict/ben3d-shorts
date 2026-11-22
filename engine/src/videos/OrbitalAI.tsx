// orbital-ai (53.1 s): "Big Tech is running out of electricity, so the next AI data center might not even be on Earth..."
// 11 scenes. Cast from figures.ts (Altman, Zuckerberg, Pichai, Huang, Nadella, Musk, Bezos), logos from logos.tsx
// (OpenAI, Meta, Google, NVIDIA, Microsoft, SpaceX, Blue Origin), space/power props from style/space.tsx.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane, Surface, INK } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Grade, seg, lerp, clamp, V3 } from "../style/kit";
import { Plant } from "../style/props";
import { Cam, Key, FaceGroup, hand, StreetLamp, Crown, SpotCone, Barrier, Building } from "../style/extra";
import { SPlane, GlowS, DustS, Poof, Bubble, ClockFace, Tree, Cloud, Pylon, Wire, Spark, HandGrip } from "../style/extra2";
import { BrandFonts, LogoBanner, LogoTexture, withHardHat } from "../style/logos";
import { figureLook, figureH } from "../style/figures";
import { OrbitalDC, Rocket, Smoke, LaunchPad, CoolingTower, Steam, ServerRack, Outlet, Plug, Bolt, Planet, Sun, Flame } from "../style/space";
import { Captions } from "../Main";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";

/* ---------- scene wrapper (5 transition kinds, as in MenVanish) ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- helpers ---------- */
const sm = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const io = Easing.inOut(Easing.sin);
const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
const toLocal = (p: V3, w: V3, cam: V3, h: number): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [lx / h, (w[1] - p[1]) / h]; };
const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
const hs = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const starField = (n: number, seed = 1) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.clearRect(0, 0, W, H); for (let i = 0; i < n; i++) { const x = hs(i * 3.1 + seed) * W, y = hs(i * 7.7 + seed * 13) * H, r = 0.8 + (i % 4) * 0.7; c.fillStyle = `rgba(255,255,245,${0.45 + 0.55 * ((i * 37) % 10) / 10})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } };
const poolTex = (rgb: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, `rgba(${rgb},.75)`); g.addColorStop(0.55, `rgba(${rgb},.28)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); };
// impact squash -> hop back -> landing squash (for bonks)
const bonk = (t: number, t0: number, back = 0.5, hgt = 0.32, dur = 0.34) => { const d = t - t0; if (d < 0) return { z: 0, air: 0, sq: 0 }; const hop = clamp((d - 0.07) / dur); const air = d > 0.07 && d < 0.07 + dur ? Math.sin(hop * PI) * hgt : 0; const sq = d < 0.07 ? -0.26 : d < 0.07 + dur ? 0.08 : -0.16 * Math.max(0, 1 - (d - 0.07 - dur) / 0.18); return { z: -back * Easing.out(Easing.quad)(hop), air, sq }; };
const starDraw = (c: CanvasRenderingContext2D, W: number, H: number) => { c.clearRect(0, 0, W, H); c.fillStyle = "#ffe14a"; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? W * 0.2 : W * 0.46; c.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); };
const DizzyStars: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => k <= 0.01 ? null : (<>{[0, 1, 2].map((i) => { const a = t * 5 + i * 2.1; return <SPlane key={i} k="dizzy" p={[p[0] + Math.cos(a) * 0.55, p[1] + Math.sin(a) * 0.12, p[2] + Math.sin(a) * 0.3]} s={[0.32 * k, 0.32 * k]} px={[64, 64]} face draw={starDraw} />; })}</>);

/* generic people */
const tech: Look = { skin: "", body: "#ff7a29", outfit: "hoodie", hair: "short", hairColor: "#2b1a12", hat: "#ffd23a", hatStyle: "hardhat", shoe: "#1b1b2a" };
const tech2: Look = { skin: "", body: "#2fbfd0", outfit: "scrubs", hair: "messy", hairColor: "#3b2416", glasses: true, shoe: "#1b1b2a" };
const astro: Look = { skin: "", body: "#f2f4f8", outfit: "spacesuit", hair: "short", hairColor: "#2b1a12", glasses: "shades", helmet: "#c9d2e2", shoe: "#9aa3b8", belt: "#9aa3b8" };
const girl: Look = { skin: "", body: "#7c4dff", outfit: "hoodie", hair: "pony", hairColor: "#2a1a12", lashes: true, shoe: "#1b1b2a" };
const crew: Look[] = [
  withHardHat({ skin: "", body: "#3f7bff", outfit: "shirt", hair: "short", hairColor: "#111", shoe: "#1b1b2a" }, "google"),
  withHardHat({ skin: "", body: "#e5233a", outfit: "hoodie", hair: "messy", hairColor: "#3b2416", shoe: "#1b1b2a" }, "meta"),
  withHardHat({ skin: "", body: "#22a867", outfit: "vest", shirt: "#f4efe2", hair: "short", hairColor: "#5a3420", shoe: "#1b1b2a" }, "openai"),
  withHardHat({ skin: "", body: "#ffc23a", outfit: "uniform", hair: "swept", hairColor: "#1b1b2a", shoe: "#1b1b2a" }, "microsoft"),
  withHardHat({ skin: "", body: "#7c4dff", outfit: "hoodie", hair: "pony", hairColor: "#111", lashes: true, shoe: "#1b1b2a" }, "amazon"),
];
const NightLights: React.FC<{ amb?: number; key1?: string; i1?: number }> = ({ amb = 1.15, key1 = "#a8c0ff", i1 = 0.9 }) => (<><ambientLight intensity={amb} /><directionalLight position={[-4, 9, 6]} intensity={i1} color={key1} /><directionalLight position={[5, 3, 4]} intensity={0.45} color="#ffd9a8" /></>);
const DayLights: React.FC<{ warm?: string; amb?: number }> = ({ warm = "#fff2d8", amb = 1.55 }) => (<><ambientLight intensity={amb} /><directionalLight position={[4, 8, 5]} intensity={1.3} color={warm} /><directionalLight position={[-5, 3, 2]} intensity={0.5} color="#9ab8ff" /></>);

/* ============ S1 0.00-5.70: the data centre blacks out, the camera looks up to an orbital data centre ============ */
const BO = 1.48;
const S1: React.FC<Ctx> = ({ t, f }) => {
  const keys: Key[] = [
    { t: 0, pos: [0.9, 1.9, 15.2], look: [0.6, 3.2, 0], fov: 52 },
    { t: 2.3, pos: [0.5, 2.0, 13.4], look: [0.4, 3.4, 0], fov: 52 },
    { t: 3.9, pos: [0.1, 3.0, 10.7], look: [0, 8.6, -6], fov: 54 },
    { t: 5.9, pos: [0, 3.8, 10.0], look: [0, 15.4, -14], fov: 56 },
  ];
  const cam = keys.length ? keys[0].pos : [0, 0, 0];
  void cam;
  const gauge = t < BO ? lerp(0.36, 0.05, sm(t / BO)) : 0;
  const lit = (x: number) => (t < BO ? 1 : clamp(1 - (t - BO - ((x + 9) / 18) * 0.42) / 0.06));
  const flick = t > BO - 0.35 && t < BO ? (Math.sin(t * 90) > 0 ? 1 : 0.55) : 1;
  const P: V3 = [-0.95, 0, 3.6], h = 3.4;
  const jb = bonk(t, BO + 0.1, 0.45, 0.4, 0.36);
  const stX = lerp(17, -0.8, seg(t, 2.1, 5.55, io));
  return (<>
    <Cam t={t} keys={keys} />
    <NightLights amb={1.05} />
    <SPlane k="s1-sky" p={[0, 40, -95]} s={[320, 170]} px={[16, 256]} draw={grad("#05061a", "#101a46", "#2a2a6e", "#4a3a7e")} />
    <SPlane k="s1-stars" p={[0, 52, -93]} s={[300, 120]} px={[1400, 560]} draw={starField(420, 3)} />
    <Ball p={[-26, 34, -88]} r={3.2} color="#fff6d8" ink={0} /><GlowS p={[-26, 34, -87]} r={10} color="rgba(255,240,210,1)" o={0.4} />
    {/* orbital data centre gliding across the sky, lit by the sun */}
    <OrbitalDC p={[stX, 24, -42]} s={0.85} rot={[0.18, -0.35, 0.05]} t={t} unfold={1} core={0.7} />
    <GlowS p={[stX, 24, -41]} r={9} color="rgba(150,210,255,1)" o={0.28 * seg(t, 2.2, 3.4)} />
    {/* ground, fence, trees, lamps */}
    <Surface p={[0, 0, -10]} s={[90, 60]} rot={[-PI / 2, 0, 0]} kind="tile" a="#262b3c" b="#22273a" unit={2.4} />
    <Box p={[0, 0.03, 1.5]} s={[30, 0.04, 0.18]} color="#ffd23a" line={0} />
    {[-6, -3, 3, 6].map((x) => <Barrier key={x} p={[x, 0, -1.4]} w={2.6} />)}
    {[-13, -9.5, 9.5, 13].map((x, i) => <Tree key={x} p={[x, 0, -3 - (i % 2) * 2]} s={1.3} leaf="#1f5a3a" />)}
    <StreetLamp p={[-5.6, 0, 2.0]} on={lit(-6) * flick} />
    <StreetLamp p={[5.6, 0, 2.0]} on={lit(6) * flick} flip />
    {/* the data centre */}
    <Box p={[0, 3, -8.5]} s={[18, 6, 5]} color="#3a4560" />
    <CanvasPlane p={[0, 2.9, -5.98]} s={[17.4, 5.2]} px={[696, 208]} draw={(c, W, H) => {
      c.fillStyle = "#2c3550"; c.fillRect(0, 0, W, H); const cols = 14, rows = 3;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const wx = -8.7 + (i + 0.5) * (17.4 / cols), k = lit(wx) * flick; const x = i * W / cols + 6, y = 20 + j * 58, w = W / cols - 12, hh = 40;
        c.fillStyle = k > 0.5 ? ((i + j) % 3 ? "#9fe6ff" : "#ffd27a") : "#141a2a"; c.fillRect(x, y, w, hh); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x, y, w, hh); }
      c.fillStyle = "#1a2032"; c.fillRect(0, H - 22, W, 22);
    }} />
    <Box p={[0, 0.8, -5.9]} s={[2.4, 1.6, 0.1]} color="#1b2130" line={3} />
    {lit(0) > 0.5 ? <GlowS p={[0, 3, -5.4]} r={9} color="rgba(120,200,255,1)" o={0.22 * flick} /> : null}
    <SPlane k="s1-sign-off" p={[0, 6.75, -5.95]} s={[8.4, 1.1]} px={[840, 110]} draw={label("AI DATA CENTER", "#141a2a", "#3a4560", 78)} />
    <SPlane k="s1-sign-on" p={[0, 6.75, -5.9]} s={[8.4, 1.1]} px={[840, 110]} o={lit(0) * flick} draw={label("AI DATA CENTER", "#10162a", "#7fe9ff", 78)} />
    {[-7, -4.5, -2, 2, 4.5].map((x) => <Cyl key={x} p={[x, 6.35, -9]} rt={0.75} h={0.7} color="#5a6580" line={2} />)}
    {/* power gauge on the roof */}
    <Box p={[4.3, 6.7, -6.6]} s={[0.12, 1.4, 0.12]} color="#5a6580" line={2} />
    <CanvasPlane p={[4.3, 8.2, -6.5]} s={[3.4, 1.7]} px={[340, 170]} draw={(c, W, H) => {
      c.fillStyle = "#10141f"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
      c.fillStyle = "#cfd8ee"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.fillText("GRID POWER", W / 2, 40);
      const bx = 34, by = 58, bw = W - 92, bh = 76; c.strokeStyle = "#cfd8ee"; c.lineWidth = 7; c.strokeRect(bx, by, bw, bh); c.fillStyle = "#cfd8ee"; c.fillRect(bx + bw + 4, by + 22, 14, 32);
      const empty = t >= BO, blinkOn = Math.sin(t * 14) > 0; c.fillStyle = gauge > 0.2 ? "#ffc23a" : "#ff3b3b"; c.fillRect(bx + 6, by + 6, (bw - 12) * gauge, bh - 12);
      if (empty && blinkOn) { c.fillStyle = "#ff3b3b"; c.font = "900 46px Inter, Arial"; c.fillText("EMPTY", W / 2, by + 54); }
    }} />
    <GlowS p={[4.3, 8.2, -6.2]} r={2.2} color="rgba(255,60,60,1)" o={t > BO ? 0.4 * (Math.sin(t * 14) > 0 ? 1 : 0.3) : 0} />
    {/* pylons + cables; spark when the grid gives out */}
    <Pylon p={[-12, 0, -16]} h={12} yaw={0.2} />
    <Pylon p={[12, 0, -18]} h={12} yaw={-0.2} />
    <Wire a={[-9.2, 9.4, -16]} b={[-8.8, 6.0, -9]} sag={0.6} color="#1b2130" r={0.05} />
    <Wire a={[9.2, 9.4, -18]} b={[8.8, 6.0, -9]} sag={0.6} color="#1b2130" r={0.05} />
    <Spark p={[-8.8, 6.1, -8.8]} t={t} t0={BO} dur={0.45} s={1.3} />
    {/* the engineer */}
    <Person p={[P[0], P[1] + jb.air, P[2] + jb.z]} sy={0} h={h} look={tech} f={f} pose={{ mood: t < BO - 0.3 ? "worry" : t < 2.6 ? "shock" : "gulp", squash: jb.sq, air: jb.air > 0 ? 1 : 0, armR: [0.2, 0.47], armRK: t < BO + 0.1 ? 1 : 1 - seg(t, BO + 0.1, BO + 0.3), arms: t > BO + 0.1 && t < 3.0 ? "head" : undefined, armK: seg(t, BO + 0.1, BO + 0.3) * (1 - seg(t, 2.8, 3.1)), armL: t > 3.0 ? [-0.26, 0.98] : undefined, armLK: seg(t, 3.0, 3.35), lookX: t > 3.0 ? -0.6 : 0.4, sweat: t > BO ? 0.6 : 0, nerv: t < BO ? 0.2 : 0.4 }} />
    {t < BO + 0.1 ? <FaceGroup p={[P[0], P[1], P[2]]}><Box p={[...(hand(h, [0.2, 0.47]).slice(0, 2) as [number, number]), 0.12] as V3} s={[0.5, 0.36, 0.05]} rot={[0, 0, 0.15]} color="#1b2130" line={2} /><GlowS p={[hand(h, [0.2, 0.47])[0], hand(h, [0.2, 0.47])[1] + 0.3, 0.3]} r={0.9} color="rgba(120,220,255,1)" o={0.45} /></FaceGroup> : null}
    {t >= BO + 0.1 ? (() => { const d = t - BO - 0.1, q = Math.min(d, 0.5); const y = Math.max(0.03, 1.6 + 2.6 * q - 9.8 * q * q * 0.5 * 1.0); return <Box p={[P[0] + 0.75 + 1.2 * q, y, P[2] + 0.3]} s={[0.5, 0.05, 0.36]} rot={[d < 0.5 ? d * 9 : 0, 0, 0]} color="#1b2130" line={2} />; })() : null}
    <DustS t={t} n={10} c={[0, 3, 0]} area={[6, 3, 3]} color="rgba(180,200,255,.5)" r={0.05} />
  </>);
};

/* ============ S2 5.70-13.40: three CEOs, three logos, one glass GRID LIMIT wall ============ */
const S2: React.FC<Ctx> = ({ t, f }) => {
  const ids = ["sam-altman", "mark-zuckerberg", "sundar-pichai"], brands = ["openai", "meta", "google"], X = [-1.45, 0, 1.45];
  const on = [6.3, 8.12, 9.8], lg = [7.25, 9.1, 10.8];
  const W0 = 11.4, HIT = 12.74, Z0 = -1.6, Z1 = 1.55;
  const keys: Key[] = [
    { t: 5.5, pos: [-1.75, 2.2, 6.3], look: [-1.45, 2.6, -1.6], fov: 50 },
    { t: 7.7, pos: [-1.2, 2.2, 6.4], look: [-1.25, 2.6, -2.0], fov: 50 },
    { t: 8.5, pos: [0.05, 2.2, 6.4], look: [0, 2.6, -2.0], fov: 50 },
    { t: 9.5, pos: [0.4, 2.2, 6.4], look: [0.25, 2.6, -2.0], fov: 50 },
    { t: 10.25, pos: [1.6, 2.2, 6.5], look: [1.4, 2.6, -2.0], fov: 50 },
    { t: 11.2, pos: [1.2, 2.5, 7.4], look: [1.0, 2.9, -1.4], fov: 52 },
    { t: 12.2, pos: [0, 2.35, 10.2], look: [0, 2.35, 0], fov: 56 },
    { t: 13.6, pos: [0, 2.3, 10.5], look: [0, 2.35, 0], fov: 56 },
  ];
  const zAt = (t2: number) => (t2 < W0 ? Z0 : t2 < HIT ? lerp(Z0, Z1, (t2 - W0) / (HIT - W0)) : Z1);
  const hitGlow = t > HIT ? Math.exp(-(t - HIT) * 3) : 0;
  return (<>
    <Cam t={t} keys={keys} impacts={[[HIT, 0.035]]} />
    <NightLights amb={1.25} key1="#d8c8ff" i1={0.8} />
    <SPlane k="s2-wall" p={[0, 5, -5.2]} s={[26, 12]} px={[16, 256]} draw={grad("#140c2e", "#24124a", "#311a5e")} />
    {[-6, -3, 0, 3, 6].map((x) => <Box key={x} p={[x * 1.6, 5, -5.1]} s={[0.12, 10, 0.1]} color="#3a2470" line={0} />)}
    <Surface p={[0, 0, -2]} s={[30, 26]} rot={[-PI / 2, 0, 0]} kind="tile" a="#2c2450" b="#271f48" unit={1.4} />
    {[-6.6, 6.6].map((x) => <Box key={x} p={[x, 7.6, -1]} s={[0.4, 0.1, 10]} color="#c9b8ff" line={0} />)}
    {/* booths: LED logo, spotlight, floor pool */}
    {X.map((x, i) => { const k = seg(t, on[i], on[i] + 0.35), kl = seg(t, lg[i], lg[i] + 0.3); return <React.Fragment key={i}>
      <LogoBanner brand={brands[i]} kind="led" layout="stack" p={[x * 2.05, 5.35, -4.7]} w={2.6} h={2.3} glow={0.2 + 0.8 * kl} t={t} />
      <GlowS p={[x * 2.05, 5.35, -4.3]} r={2.6} color={["rgba(220,230,255,1)", "rgba(80,150,255,1)", "rgba(255,210,90,1)"][i]} o={0.35 * kl} />
      <SpotCone p={[x, 8.6, zAt(t) - 0.2]} h={8.6} r={1.25} color="#fff4d8" o={0.1 * k} />
      <SPlane k="s2-pool" p={[x, 0.015, zAt(t)]} rot={[-PI / 2, 0, 0]} s={[2.6, 1.8]} px={[128, 128]} additive o={k} draw={poolTex("255,245,220")} />
    </React.Fragment>; })}
    {[-4.7, 4.7].map((x, i) => <React.Fragment key={x}><ServerRack p={[x, 0, -3.6]} t={t} seed={i + 2} yaw={i ? -PI / 2 : PI / 2} /><ServerRack p={[x, 0, -2.4]} t={t} seed={i + 4} yaw={i ? -PI / 2 : PI / 2} /></React.Fragment>)}
    <Plant p={[-3.6, 0, 0.4]} s={1.1} pot="#5a3fb0" /><Plant p={[3.6, 0, 0.4]} s={1.1} pot="#5a3fb0" />
    <Wire a={[-4.2, 0.05, -2.4]} b={[-2.2, 0.05, -4.4]} sag={0} color="#120a24" r={0.05} />
    <Wire a={[4.2, 0.05, -2.4]} b={[2.2, 0.05, -4.4]} sag={0} color="#120a24" r={0.05} />
    {/* the CEOs */}
    {ids.map((id, i) => {
      const h = figureH(id), x = X[i], k = t >= on[i];
      const b = bonk(t, HIT + i * 0.03, 0.55, 0.3, 0.34), z = zAt(t) + b.z, walking = t > W0 && t < HIT;
      const mood = t >= HIT ? (t < HIT + 0.45 ? "shock" : "gulp") : walking ? "angry" : k ? "smile" : "deadpan";
      const talking = k && t < W0 && t > on[i] && t < (on[i + 1] ?? 11.35);
      return <React.Fragment key={id}>
        <Person p={[x, b.air, z]} sy={0} h={h} look={figureLook(id)} f={f} pose={{ mood, talking, gesture: talking ? 0.8 : 0, walk: (zAt(t) - Z0) * WALK, speed: walking ? 1 : 0, squash: b.sq, air: b.air > 0 ? 1 : 0, armR: t > on[i] && t < on[i] + 0.9 ? [0.28, 0.86] : undefined, armRK: seg(t, on[i], on[i] + 0.2) * (1 - seg(t, on[i] + 0.7, on[i] + 0.9)), lookX: t < W0 ? -x * 0.2 : 0, seed: i * 7 + 3, nerv: t > HIT + 0.4 ? 0.3 : 0 }} />
        <DizzyStars p={[x, h * 0.98, z + 0.1]} t={t} k={seg(t, HIT + 0.35, HIT + 0.5)} />
      </React.Fragment>;
    })}
    {/* the glass wall between them and the power they want */}
    <mesh position={[0, 2.7, 1.72]}><planeGeometry args={[8, 5.4]} /><meshBasicMaterial color="#cfeeff" transparent opacity={0.1 + 0.12 * hitGlow} depthWrite={false} /></mesh>
    {[-4, 4].map((x) => <Box key={x} p={[x, 2.7, 1.72]} s={[0.16, 5.4, 0.16]} color="#9aa6bd" line={3} />)}
    <Box p={[0, 5.42, 1.72]} s={[8.2, 0.14, 0.16]} color="#9aa6bd" line={3} />
    <SPlane k="s2-hazard" p={[0, 0.2, 1.73]} s={[8, 0.36]} px={[800, 36]} draw={(c, W, H) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H); c.fillStyle = "#14161c"; for (let x = -H; x < W; x += 40) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 20, H); c.lineTo(x + 20 + H, 0); c.lineTo(x + H, 0); c.closePath(); c.fill(); } }} />
    <SPlane k="s2-limit" p={[0, 5.0, 1.74]} s={[3.6, 0.62]} px={[580, 100]} draw={label("GRID LIMIT", "#e5233a", "#ffffff", 64)} />
    <GlowS p={[0, 5.0, 1.9]} r={2.4} color="rgba(255,60,60,1)" o={0.15 + 0.7 * hitGlow} />
    {X.map((x, i) => <SPlane key={i} k="s2-crack" p={[x, 2.95, 1.75]} s={[1.5, 1.5]} px={[256, 256]} o={seg(t, HIT + i * 0.03, HIT + i * 0.03 + 0.05)} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 4; for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.2; let x0 = W / 2, y0 = H / 2; c.beginPath(); c.moveTo(x0, y0); for (let s2 = 0; s2 < 4; s2++) { x0 += Math.cos(a + Math.sin(k * 3 + s2) * 0.4) * W * 0.11; y0 += Math.sin(a + Math.sin(k * 3 + s2) * 0.4) * H * 0.11; c.lineTo(x0, y0); } c.stroke(); } c.beginPath(); c.arc(W / 2, H / 2, W * 0.12, 0, 7); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, W * 0.25, 0.3, 2.4); c.stroke(); }} />)}
  </>);
};

/* ============ S3 13.40-16.38: Jensen + the hungry NVIDIA GPU ============ */
const S3: React.FC<Ctx> = ({ t, f }) => {
  const id = "jensen-huang", h = figureH(id), P: V3 = [-1.3, 0, 0.4], G: V3 = [1.45, 0, -0.1];
  const keys: Key[] = [
    { t: 13.2, pos: [0.1, 2.2, 9.6], look: [0.05, 2.6, 0], fov: 48 },
    { t: 14.7, pos: [0.25, 2.15, 9.2], look: [0.25, 2.4, 0], fov: 48 },
    { t: 15.5, pos: [0.9, 1.9, 6.6], look: [1.05, 2.0, 0], fov: 48 },
    { t: 16.6, pos: [1.0, 1.9, 6.2], look: [1.1, 2.0, 0], fov: 48 },
  ];
  const B0 = 15.18, CH = 15.62;
  const jaw = t < B0 ? 0.08 + 0.04 * Math.sin(t * 6) : t < CH - 0.06 ? lerp(0.08, 0.75, seg(t, B0, B0 + 0.22)) : t < CH + 0.06 ? lerp(0.75, 0, (t - CH + 0.06) / 0.12) : 0.18 * Math.abs(Math.sin((t - CH) * 13)) * Math.exp(-(t - CH) * 2.2);
  const bk = clamp((t - B0) / (CH - B0)), bolt: V3 = [lerp(2.3, G[0], Easing.in(Easing.quad)(bk)), lerp(4.6, 1.1, Easing.in(Easing.quad)(bk)), lerp(1.9, 0.7, bk)];
  const fed = seg(t, CH, CH + 0.3), meter = clamp(0.55 + 0.25 * seg(t, 13.5, 15.0) + 0.45 * fed);
  const fan = t * (14 + 30 * fed);
  const pulse = (i: number) => (t * 1.3 + i / 4) % 1;
  return (<>
    <Cam t={t} keys={keys} fovKick={[CH]} />
    <DayLights warm="#eef6ff" amb={1.4} />
    <SPlane k="s3-back" p={[0, 6, -6]} s={[30, 16]} px={[16, 256]} draw={grad("#0b1a24", "#102a2a", "#0a1418")} />
    {[-4.5, -2.2, 2.2, 4.5].map((x, i) => <SPlane key={x} k="s3-beam" p={[x, 6, -5.9]} rot={[0, 0, (i < 2 ? 1 : -1) * 0.12]} s={[0.9, 12]} px={[32, 256]} additive draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(150,255,140,.35)"); g.addColorStop(1, "rgba(150,255,140,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />)}
    <Surface p={[0, 0, -2]} s={[30, 24]} rot={[-PI / 2, 0, 0]} kind="marble" a="#2a303c" b="#262b36" unit={1.6} />
    <SPlane k="s3-pool" p={[-0.2, 0.015, 0.2]} rot={[-PI / 2, 0, 0]} s={[6.5, 3.6]} px={[256, 256]} additive draw={poolTex("230,255,225")} />
    <Box p={[0, 0.01, 2.7]} s={[12, 0.04, 0.1]} color="#76B900" line={1} />
    <LogoBanner brand="nvidia" kind="led" layout="stack" p={[0, 5.9, -3.9]} w={4.6} h={3.9} glow={1} t={t} />
    {[-1, 1].map((sd) => <React.Fragment key={sd}>
      <Box p={[sd * 3.6, 3.6, -3.5]} s={[0.7, 7.2, 0.5]} color="#161b22" line={3} />
      <Box p={[sd * 3.6, 3.6, -3.22]} s={[0.1, 6.8, 0.04]} color="#76B900" line={0} />
      <GlowS p={[sd * 3.6, 3.6, -3.0]} r={1.8} color="rgba(118,185,0,1)" o={0.25} />
      <SpotCone p={[sd * 2.3, 9.0, 0.4]} h={9.0} r={1.7} rot={[0, 0, sd * 0.24]} color="#f0fff0" o={0.07} />
      <Box p={[sd * 2.6, 0.2, 2.2]} s={[0.8, 0.4, 0.55]} rot={[-0.3, 0, 0]} color="#2b313c" line={3} />
    </React.Fragment>)}
    <GlowS p={[-1.3, 2.1, -0.4]} r={2.0} color="rgba(190,255,170,1)" o={0.3} />
    {/* power cables feeding the GPU, pulses running in */}
    {[-0.6, 0.6].map((dx, i) => <React.Fragment key={dx}>
      <Wire a={[G[0] + dx * 2.6, 0.04, -3.2]} b={[G[0] + dx, 1.6, -0.5]} sag={-0.4} color="#0c1210" r={0.07} />
      {[0, 1, 2, 3].map((k) => { const u = pulse(k + i * 0.5); return <GlowS key={k} p={[lerp(G[0] + dx * 2.6, G[0] + dx, u), lerp(0.04, 1.6, u) + 1.6 * u * (1 - u), lerp(-3.2, -0.5, u)]} r={0.28} color="rgba(255,230,90,1)" o={0.9} />; })}
    </React.Fragment>)}
    {/* the giant GPU: fans for eyes, a grille jaw that chomps */}
    <group position={G}>
      <Box p={[0, 0.35, 0]} s={[2.7, 0.7, 1.3]} color="#1b2028" line={3} />
      <Box p={[0, 1.65, 0]} s={[2.9, 1.9, 0.8]} color="#20262e" line={3} />
      <Box p={[0, 2.62, 0]} s={[2.9, 0.08, 0.82]} color="#76B900" line={1} />
      {[-0.68, 0.68].map((x, i) => <group key={x} position={[x, 1.78, 0.42]}>
        <Cyl p={[0, 0, 0]} rt={0.52} h={0.06} rot={[PI / 2, 0, 0]} color="#2b313c" line={3} />
        {[0, 1, 2, 3, 4].map((k) => <Box key={k} p={[0, 0, 0.05]} s={[0.86, 0.12, 0.02]} rot={[0, 0, fan * (i ? -1 : 1) + k * PI / 5]} color="#5a6170" line={1} />)}
        <Ball p={[0, 0, 0.08]} r={0.13} color="#76B900" ink={0.03} />
        <Box p={[i ? -0.08 : 0.08, 0.6, 0.06]} s={[0.78, 0.16, 0.06]} rot={[0, 0, (i ? 1 : -1) * (0.32 - 0.12 * fed)]} color="#76B900" line={3} />
      </group>)}
      <Box p={[0, 0.98, 0.4]} s={[2.0, 0.5, 0.06]} color="#05070a" line={2} />
      <Box p={[0, 0.9, 0.42]} s={[1.5, 0.16, 0.02]} color="#7a1a24" line={0} />
      {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((x) => <Box key={x} p={[x, 1.17, 0.45]} s={[0.17, 0.13, 0.04]} color="#f4f4f4" line={1} />)}
      <group position={[0, 1.18 - 0.42 * jaw, 0.45]}><Box p={[0, -0.22, 0.02]} s={[2.15, 0.42, 0.1]} color="#2b313c" line={3} />{[-0.6, -0.3, 0, 0.3, 0.6].map((x) => <Box key={x} p={[x, 0.04, 0.04]} s={[0.17, 0.12, 0.05]} color="#f4f4f4" line={1} />)}</group>
      <LogoTexture brand="nvidia" p={[0.62, 0.42, 0.66]} w={1.2} tone="colorDark" />
      <GlowS p={[0, 1.4, 0.6]} r={1.8 + 1.4 * fed} color="rgba(140,255,90,1)" o={0.15 + 0.4 * fed * (0.7 + 0.3 * Math.sin(t * 20))} />
      {/* power meter on top */}
      <CanvasPlane p={[0, 3.3, 0.1]} s={[1.6, 1.0]} px={[256, 160]} draw={(c, W, H) => { c.fillStyle = "#10141c"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); c.lineWidth = 12; c.strokeStyle = "#2a3a2a"; c.beginPath(); c.arc(W / 2, H * 0.9, H * 0.6, PI, 2 * PI); c.stroke(); c.strokeStyle = meter > 0.9 ? "#ff3b3b" : "#76B900"; c.beginPath(); c.arc(W / 2, H * 0.9, H * 0.6, PI, PI + PI * Math.min(1, meter)); c.stroke(); const a = PI + PI * Math.min(1.08, meter) + (meter > 0.95 ? Math.sin(t * 40) * 0.04 : 0); c.strokeStyle = "#ffffff"; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, H * 0.9); c.lineTo(W / 2 + Math.cos(a) * H * 0.55, H * 0.9 + Math.sin(a) * H * 0.55); c.stroke(); c.fillStyle = "#cfe8c0"; c.font = "900 26px Inter, Arial"; c.textAlign = "center"; c.fillText("POWER", W / 2, 30); }} />
      <Box p={[0, 2.95, 0.1]} s={[0.12, 0.5, 0.12]} color="#5a6170" line={1} />
    </group>
    {t > B0 && t < CH ? <Bolt p={bolt} s={1.0} rot={[0, 0, 0.5 - bk * 0.5]} glow={0.9} /> : null}
    <Poof p={[G[0], 1.6, 0.8]} t={t} t0={CH + 0.05} s={0.9} color="#c8ff7a" />
    <Person p={P} h={h} look={figureLook(id)} f={f} pose={{ mood: t < CH ? "smile" : "laugh", talking: t < 15.1, armR: t > 14.5 ? [0.34, 0.58] : undefined, armRK: seg(t, 14.5, 14.8), gesture: 0.6, lookX: t > 14.5 ? 0.8 : 0.1, squash: t > CH && t < CH + 0.3 ? 0.05 * Math.sin((t - CH) * 30) : 0 }} />
    <DustS t={t} n={9} c={[0, 3.8, -1.8]} area={[3.2, 2.6, 1.2]} color="rgba(200,255,190,.5)" r={0.045} />
  </>);
};

/* ============ S4 16.38-20.25: Satya pulls the lever, the old nuclear plant wakes up ============ */
const S4: React.FC<Ctx> = ({ t, f }) => {
  const id = "satya-nadella", h = figureH(id), P: V3 = [0.15, 0, 1.3], PIV: V3 = [-0.7, 1.3, 1.15], LL = 0.95;
  const PULL = 18.12, DONE = 18.46;
  const th = t < PULL ? 0.55 - 0.06 * seg(t, PULL - 0.25, PULL) : lerp(0.55, -0.95, Easing.in(Easing.quad)(clamp((t - PULL) / (DONE - PULL))));
  const thB = t > DONE ? -0.95 + 0.08 * Math.sin((t - DONE) * 30) * Math.exp(-(t - DONE) * 8) : th;
  const handle: V3 = [PIV[0] - Math.sin(thB) * LL, PIV[1] + Math.cos(thB) * LL, PIV[2] + 0.1];
  const keys: Key[] = [
    { t: 16.1, pos: [1.3, 0.95, 6.6], look: [0, 2.7, 0], fov: 52 },
    { t: 17.9, pos: [0.9, 1.1, 6.9], look: [-0.1, 2.7, 0], fov: 52 },
    { t: 18.7, pos: [0.7, 1.9, 8.6], look: [-0.4, 3.4, -2], fov: 52 },
    { t: 20.5, pos: [0.9, 3.8, 15.5], look: [-0.8, 6.2, -10], fov: 54 },
  ];
  const camNow = keys[0].pos; void camNow;
  const reach = seg(t, 17.55, 17.85), pulled = t > DONE;
  const hl = toLocal(P, handle, [0.9, 1.5, 7.5], h), hr: [number, number] = [hl[0] + 0.05, hl[1] - 0.02];
  const steam = seg(t, 18.55, 19.7), lean = t > PULL - 0.25 && t < DONE + 0.15 ? -0.08 * Math.sin(clamp((t - PULL + 0.25) / 0.75) * PI) : 0;
  const sgn = t < 18.55 ? null : { q: Math.min(t - 18.55, 0.7) };
  const signP: V3 = sgn ? [-3.2 + 0.4 * sgn.q, Math.max(0.42, 2.7 - 0.5 * 9.8 * sgn.q * sgn.q), -2.3] : [-3.2, 2.7, -2.3];
  const signRot: V3 = sgn ? [Math.min(sgn.q * 3, 1.35), 0, sgn.q * 1.2] : [0, 0, Math.sin(t * 2) * 0.04];
  return (<>
    <Cam t={t} keys={keys} impacts={[[DONE, 0.02]]} />
    <DayLights warm="#fff0d0" />
    <SPlane k="s4-sky" p={[0, 18, -60]} s={[180, 70]} px={[32, 256]} draw={grad("#3f8fff", "#8fcaff", "#e8f4ff")} />
    <Ball p={[24, 30, -58]} r={3} color="#fff4c2" ink={0} /><GlowS p={[24, 30, -57]} r={9} color="rgba(255,240,180,1)" o={0.5} />
    <Cloud p={[-18, 20, -50]} s={2.2} /><Cloud p={[12, 24, -55]} s={2.6} /><Cloud p={[-2, 26, -58]} s={1.8} />
    <Surface p={[0, 0, -15]} s={[90, 60]} rot={[-PI / 2, 0, 0]} kind="tile" a="#a9b48a" b="#a2ad84" unit={3} />
    <Surface p={[0, 0.01, 0]} s={[12, 7]} rot={[-PI / 2, 0, 0]} kind="tile" a="#c9c3b6" b="#c1bbad" unit={1.2} />
    {/* towers + reactor */}
    <CoolingTower p={[-6, 0, -17]} h={12} r={4} />
    <CoolingTower p={[4.5, 0, -22]} h={12} r={4} />
    <Steam p={[-6, 12, -17]} t={t} k={steam} r={3.4} height={10} />
    <Steam p={[4.5, 12, -22]} t={t + 1.3} k={steam} r={3.4} height={10} />
    <Cyl p={[8.5, 2.5, -12]} rt={2.6} h={5} color="#e6e1d6" line={3} /><Ball p={[8.5, 5, -12]} r={2.6} s={[1, 0.7, 1]} color="#e6e1d6" ink={0.08} />
    <GlowS p={[8.5, 3, -9.3]} r={2.5} color="rgba(120,220,255,1)" o={0.6 * steam} />
    <Box p={[-1.2, 2.4, -10]} s={[7, 4.8, 4]} color="#d8d2c4" />
    <SPlane k="s4-win" p={[-1.2, 2.6, -7.98]} s={[6.4, 2.2]} px={[640, 220]} draw={(c, W, H) => { c.fillStyle = "#d8d2c4"; c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = "#3a4560"; c.fillRect(20 + i * 78, 20 + j * 100, 56, 70); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(20 + i * 78, 20 + j * 100, 56, 70); } }} />
    <SPlane k="s4-win-on" p={[-1.2, 2.6, -7.95]} s={[6.4, 2.2]} px={[640, 220]} o={steam} draw={(c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 3 ? "#ffd27a" : "#9fe6ff"; c.fillRect(20 + i * 78, 20 + j * 100, 56, 70); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(20 + i * 78, 20 + j * 100, 56, 70); } }} />
    <Pylon p={[14, 0, -26]} h={12} yaw={0.3} /><Pylon p={[-15, 0, -30]} h={12} yaw={-0.3} />
    {/* fence with the CLOSED sign + Microsoft banner */}
    {[-5.5, -4, -2.5, 2.5, 4, 5.5].map((x) => <Box key={x} p={[x, 1.4, -2.4]} s={[0.12, 2.8, 0.12]} color="#8d95a8" line={2} />)}
    <SPlane k="s4-mesh" p={[-4, 1.4, -2.42]} s={[3, 2.6]} px={[256, 220]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(90,100,120,.8)"; c.lineWidth = 3; for (let k = -H; k < W; k += 18) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + H, H); c.stroke(); c.beginPath(); c.moveTo(k + H, 0); c.lineTo(k, H); c.stroke(); } }} />
    <SPlane k="s4-mesh" p={[4, 1.4, -2.42]} s={[3, 2.6]} px={[256, 220]} draw={() => {}} />
    <LogoBanner brand="microsoft" kind="banner" p={[3.1, 2.1, -2.3]} w={2.9} glow={0} />
    <Box p={[-3.2, 2.85, -2.35]} s={[2.6, 0.05, 0.05]} color="#8d95a8" line={1} />
    <group position={signP} rotation={signRot}><SPlane k="s4-closed" p={[0, -0.3, 0]} s={[1.8, 0.8]} px={[360, 160]} draw={label("CLOSED", "#ffd23a", "#14161c", 76)} /></group>
    <SPlane k="s4-trefoil" p={[2.3, 3.2, 0.3]} s={[0.9, 0.9]} px={[128, 128]} draw={(c, W, H) => { c.fillStyle = "#ffd23a"; c.beginPath(); c.moveTo(W / 2, 6); c.lineTo(W - 6, H - 8); c.lineTo(6, H - 8); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = INK; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(W / 2, H * 0.62); c.arc(W / 2, H * 0.62, W * 0.24, -PI / 2 + k * 2 * PI / 3 - 0.5, -PI / 2 + k * 2 * PI / 3 + 0.5); c.closePath(); c.fill(); } c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(W / 2, H * 0.62, W * 0.06, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(W / 2, H * 0.62, W * 0.04, 0, 7); c.fill(); }} />
    <Box p={[2.3, 1.4, 0.3]} s={[0.08, 2.8, 0.08]} color="#8d95a8" line={1} />
    {[-6.5, 6.8].map((x) => <Tree key={x} p={[x, 0, 0.5]} s={1.1} />)}
    {/* control box + lever */}
    <Box p={[PIV[0], 0.65, 1.0]} s={[0.9, 1.3, 0.7]} color="#5a6580" line={3} />
    <SPlane k="s4-ctl" p={[PIV[0], 0.75, 1.36]} s={[0.78, 0.5]} px={[160, 100]} draw={label("REACTOR", "#14161c", "#ffd23a", 30, false)} />
    <GlowS p={[PIV[0] + 0.25, 1.1, 1.4]} r={0.25} color={pulled ? "rgba(80,255,140,1)" : "rgba(255,60,60,1)"} o={0.9} />
    <group position={PIV} rotation={[0, 0, thB]}><Box p={[0, LL / 2, 0.1]} s={[0.1, LL, 0.1]} color="#c9ced8" line={2} /><Ball p={[0, LL, 0.1]} r={0.15} color="#e5233a" ink={0.03} /></group>
    <Spark p={[PIV[0], 1.35, 1.5]} t={t} t0={DONE} dur={0.25} s={0.6} />
    <Person p={P} h={h} look={figureLook(id, { hardhat: "microsoft" })} f={f} pose={{ mood: t < PULL - 0.3 ? "smile" : t < DONE + 0.1 ? "grin" : "beam", talking: t < 17.5, armL: hl, armLK: reach, armR: hr, armRK: seg(t, 17.7, 17.95) * (1 - seg(t, DONE + 0.4, DONE + 0.6)), arms: t > DONE + 0.5 ? "up" : undefined, armK: seg(t, DONE + 0.5, DONE + 0.75), tilt: lean, squash: t > DONE && t < DONE + 0.2 ? -0.08 : 0, lookX: -0.5 }} />
  </>);
};

/* ============ S5 20.25-24.08: the server aisle drinks water and steams ============ */
const S5: React.FC<Ctx> = ({ t, f }) => {
  const P: V3 = [-0.5, 0, 2.2], h = 3.3;
  const keys: Key[] = [
    { t: 20.0, pos: [0.5, 2.6, 11.2], look: [0, 3.0, -6], fov: 54 },
    { t: 22.2, pos: [0.35, 2.55, 10.2], look: [-0.1, 3.0, -4], fov: 54 },
    { t: 24.3, pos: [0.2, 2.5, 9.3], look: [-0.3, 2.9, -2], fov: 54 },
  ];
  const cam: V3 = [0.25, 2.55, 8.2];
  const hl: [number, number] = [-0.3, 0.86], hr: [number, number] = [-0.06, 0.93];
  const jug = [P[0] - 0.2 * h, P[1] + 0.92 * h, P[2] + 0.15] as V3;
  const tilt = -1.05 + 0.08 * Math.sin(t * 2);
  const spout: V3 = [jug[0] - 0.52, jug[1] - 0.18, jug[2]];
  const rackTop: V3 = [-2.05, 2.62, 1.85];
  const n = Math.floor(lerp(1204880, 9873000, seg(t, 21.3, 23.1, io)) + (t - 20) * 1371);
  void cam;
  const racks = Array.from({ length: 9 }, (_, i) => 1.85 - i * 1.12);
  return (<>
    <Cam t={t} keys={keys} />
    <ambientLight intensity={1.15} /><directionalLight position={[3, 8, 6]} intensity={1.0} color="#ffb48a" /><directionalLight position={[-4, 3, 4]} intensity={0.5} color="#ff6a4a" />
    <SPlane k="s5-back" p={[0, 4, -10.5]} s={[12, 9]} px={[16, 256]} draw={grad("#3a1018", "#5a1a1a", "#2a0c12")} />
    <Surface p={[0, 0, -3]} s={[8, 20]} rot={[-PI / 2, 0, 0]} kind="tile" a="#3a2a30" b="#33252b" unit={0.9} />
    <Box p={[0, 7.2, -3]} s={[8, 0.2, 20]} color="#1b1418" line={0} />
    {/* rows of racks on both sides */}
    {racks.map((z, i) => <React.Fragment key={z}>
      <ServerRack p={[-2.3, 0, z]} t={t} seed={i} yaw={PI / 2} hot={0.8} line={2} />
      <ServerRack p={[2.3, 0, z]} t={t} seed={i + 5} yaw={-PI / 2} hot={0.8} line={2} />
    </React.Fragment>)}
    {/* water pipes + taps pouring onto the racks; every pour flashes to steam */}
    {[-2.3, 2.3].map((x) => <Cyl key={x} p={[x, 3.6, -6.2]} rt={0.14} h={12} rot={[PI / 2, 0, 0]} color="#7fa8d8" line={2} />)}
    {racks.slice(3, 9).map((z, i) => { const x = i % 2 ? 2.3 : -2.3; return <React.Fragment key={z}>
      <Cyl p={[x, 3.35, z]} rt={0.07} h={0.4} color="#7fa8d8" line={1} />
      <mesh position={[x, 2.95, z]}><cylinderGeometry args={[0.05, 0.07, 0.5, 8]} /><meshBasicMaterial color="#9fe0ff" transparent opacity={0.85} /></mesh>
      {[0, 1, 2].map((k) => { const u = (t * 0.9 + k / 3 + i * 0.21) % 1; return <Ball key={k} p={[x + (i % 2 ? -0.3 : 0.3) * u, 2.75 + u * 1.2, z + Math.sin(k + i) * 0.2]} r={0.14 + 0.22 * u} color="#f1f1f4" ink={0.03} />; })}
    </React.Fragment>; })}
    {[0, 1, 2, 3].map((k) => <GlowS key={k} p={[k % 2 ? 2 : -2, 4.3, 1 - k * 3]} r={0.6} color="rgba(255,60,40,1)" o={0.6 * (Math.sin(t * 6 + k) > 0 ? 1 : 0.3)} />)}
    <GlowS p={[0, 2, -6]} r={6} color="rgba(255,90,40,1)" o={0.25} />
    {/* gallon counter */}
    <CanvasPlane p={[0, 5.4, -10.3]} s={[5.6, 2.4]} px={[460, 200]} draw={(c, W, H) => { c.fillStyle = "#0d0f15"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = "#9fd6ff"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText("GALLONS OF WATER", W / 2, 52); c.fillStyle = "#ff5a3a"; c.font = "900 76px Inter, Arial"; c.fillText(n.toLocaleString("en-US"), W / 2, 150); }} />
    {/* wall thermometer next to the counter */}
    <group position={[3.4, 3.9, -10.2]} scale={1.6}><Box p={[0, 0.9, 0]} s={[0.5, 2.3, 0.08]} color="#f4f1ea" line={2} /><Cyl p={[0, 0.95, 0.06]} rt={0.07} h={1.7} color="#ffffff" line={1} /><Cyl p={[0, 0.85, 0.08]} rt={0.05} h={1.55} color="#e5233a" line={0} /><Ball p={[0, 0.05, 0.08]} r={0.16} color="#e5233a" ink={0.03} /></group>
    {/* the tech pours a giant jug on the nearest rack */}
    <Person p={P} h={h} look={tech2} f={f} pose={{ mood: t < 23.0 ? "worry" : "gulp", armL: hl, armR: hr, sweat: 0.9, nerv: 0.35, hunch: 0.05 }} />
    <group position={jug} rotation={[0, 0, tilt]}><Cyl p={[0, 0, 0]} rt={0.33} h={0.8} color="#9fd6ff" line={3} /><Cyl p={[0, 0.5, 0]} rt={0.11} rb={0.25} h={0.22} color="#9fd6ff" line={2} /><Cyl p={[0, -0.08, 0]} rt={0.3} h={0.5} color="#3f8fe0" line={0} /></group>
    <HandGrip h={h} tgt={hl} dz={0.4} /><HandGrip h={h} tgt={hr} dz={0.4} />
    <mesh position={[(spout[0] + rackTop[0]) / 2, (spout[1] + rackTop[1]) / 2, (spout[2] + rackTop[2]) / 2]} rotation={[0, 0, Math.atan2(rackTop[0] - spout[0], spout[1] - rackTop[1])]}><cylinderGeometry args={[0.1, 0.15, Math.hypot(spout[0] - rackTop[0], spout[1] - rackTop[1]), 10]} /><meshBasicMaterial color="#bff0ff" transparent opacity={0.95} /></mesh>
    <GlowS p={[rackTop[0], rackTop[1] + 0.1, rackTop[2] + 0.2]} r={0.8} color="rgba(160,230,255,1)" o={0.6} />
    {[0, 1, 2, 3].map((k) => { const u = (t * 1.1 + k / 4) % 1; return <Ball key={k} p={[rackTop[0] - 0.35 + Math.sin(k * 2) * 0.25, rackTop[1] + 0.15 + u * 1.3, rackTop[2] - 0.2 + Math.cos(k) * 0.2]} r={0.18 + 0.28 * u} color="#f4f4f6" ink={0.03} />; })}
    <DustS t={t} n={10} c={[0, 2.5, -2]} area={[2, 2, 5]} color="rgba(255,180,140,.6)" r={0.05} />
  </>);
};

/* ============ S6a 24.08-25.25: liftoff ============ */
const LIFT = 24.42;
const rocketY = (t: number) => (t < LIFT ? 0 : 0.5 * 26 * (t - LIFT) ** 2);
const S6a: React.FC<Ctx> = ({ t }) => {
  const y = rocketY(t);
  const keys: Key[] = [
    { t: 23.9, pos: [3.6, 2.6, 13.5], look: [0, 4.6, 0], fov: 54 },
    { t: 24.6, pos: [3.2, 3.0, 12.8], look: [0, 5.2, 0], fov: 54 },
    { t: 25.0, pos: [1.8, 6.5, 10.5], look: [0, 10.5, 0], fov: 56 },
    { t: 25.35, pos: [0.6, 11.4, 7.5], look: [0, 15.0, 0], fov: 58 },
  ];
  return (<>
    <Cam t={t} keys={keys} impacts={[[24.15, 0.02]]} />
    <DayLights warm="#ffd2a0" amb={1.4} />
    <SPlane k="s6-sky" p={[0, 25, -70]} s={[200, 90]} px={[32, 256]} draw={grad("#1a2a6e", "#4a5aa8", "#ff9a6a", "#ffcf8a")} />
    <Ball p={[-20, 6, -65]} r={4} color="#ffe2a0" ink={0} /><GlowS p={[-20, 6, -64]} r={14} color="rgba(255,200,120,1)" o={0.55} />
    <Surface p={[0, -0.05, -40]} s={[200, 60]} rot={[-PI / 2, 0, 0]} kind="plain" a="#2a5aa0" b="#2a5aa0" />
    <Surface p={[0, 0, 0]} s={[40, 24]} rot={[-PI / 2, 0, 0]} kind="tile" a="#8f8a7e" b="#88837a" unit={2.4} />
    <LaunchPad p={[0, 0, 0]} />
    <Rocket p={[0, 0.42 + y, 0]} t={t} flame={seg(t, 24.12, 24.3)} payload="servers" label="AI SERVERS" />
    <Smoke p={[0, 0.3, 0]} t={t} t0={24.14} n={18} spread={5.5} size={1.5} />
    {[-6, 6].map((x) => <group key={x}><Box p={[x, 2.5, -4]} s={[0.15, 5, 0.15]} color="#5a6072" line={2} /><Box p={[x, 5.1, -4]} s={[0.8, 0.4, 0.3]} color="#2b3142" line={2} /><GlowS p={[x, 5.1, -3.7]} r={1.4} color="rgba(255,240,200,1)" o={0.7} /></group>)}
    <Cyl p={[7.5, 3, -9]} rt={1.3} h={1.6} color="#e8eef8" line={2} /><Box p={[7.5, 1.1, -9]} s={[0.15, 2.2, 0.15]} color="#8d95a8" line={1} />
    <Building p={[-12, 0, -14]} s={[5, 5, 4]} color="#7a8098" seed={3} lit={0.4} />
    <Flame p={[0, 0.44 + y, 0]} t={t + 0.3} k={0} />
    {/* cloud layer the camera punches through */}
    {[[-3, 12.2, 4], [2.5, 12.8, 5], [0, 12.0, 6.6], [-1.5, 13.0, 8], [3, 12.4, 7.6], [-4, 13.4, 6], [1.0, 13.6, 9]].map(([x, yy, z], i) => <Cloud key={i} p={[x, yy, z]} s={1.6} />)}
  </>);
};

/* ============ S6b 25.25-27.00: in orbit; the rules (and the camera) flip ============ */
const S6b: React.FC<Ctx> = ({ t }) => {
  const u = t - 25.25, rp: V3 = [-1.6 + 1.1 * u, 0.2 + 0.7 * u, 0];
  const keys: Key[] = [
    { t: 25.05, pos: [1.8, 1.4, 11.5], look: [0, 0.8, 0], fov: 54, roll: 0 },
    { t: 25.95, pos: [1.4, 1.3, 10.6], look: [0, 1.0, 0], fov: 54, roll: 0 },
    { t: 26.8, pos: [1.1, 1.2, 10.0], look: [0, 1.2, 0], fov: 54, roll: PI },
    { t: 27.3, pos: [1.0, 1.2, 9.8], look: [0, 1.2, 0], fov: 54, roll: PI },
  ];
  return (<>
    <Cam t={t} keys={keys} />
    <DayLights warm="#fff6e0" amb={1.3} />
    <SPlane k="s6b-space" p={[0, 0, -80]} s={[200, 200]} px={[16, 256]} draw={grad("#02030c", "#070a24", "#0c1236")} />
    <SPlane k="s6b-stars" p={[0, 0, -78]} s={[180, 180]} px={[1024, 1024]} draw={starField(520, 7)} />
    <Planet p={[0, -60, -26]} r={52} rotY={t * 0.03} tilt={0.15} />
    <Sun p={[-22, 18, -60]} r={2.6} t={t} />
    <Rocket p={rp} rot={[0, 0, -1.05]} t={t} flame={0.7} payload="servers" label="AI SERVERS" s={0.85} />
    <DustS t={t} n={12} c={[0, 1, -2]} area={[8, 6, 4]} color="rgba(220,230,255,.8)" r={0.04} />
  </>);
};

/* ============ S7 27.00-36.95: the orbital data centre at work ============ */
const S7: React.FC<Ctx> = ({ t, f }) => {
  const ST: V3 = [0, 1.9, 0], SS = 0.78, rot: V3 = [0.1, -0.22 + 0.03 * Math.sin(t * 0.4), 0];
  const unfold = lerp(0.1, 1, seg(t, 29.86, 30.85, io)), rad = lerp(0.35, 1, seg(t, 33.9, 34.8, io)), radiate = seg(t, 34.4, 35.4), core = 0.25 + 0.65 * seg(t, 30.6, 31.9);
  const SUN: V3 = [-15, 12.5, -32];
  const keys: Key[] = [
    { t: 26.8, pos: [4.6, 0.9, 13.4], look: [0, 0.9, 0], fov: 50 },
    { t: 29.6, pos: [2.4, 1.5, 11.8], look: [-0.3, 1.4, 0], fov: 50 },
    { t: 31.6, pos: [-1.8, 2.4, 11.6], look: [-0.6, 2.0, 0], fov: 50 },
    { t: 33.6, pos: [-3.0, 1.6, 10.6], look: [0, 1.6, 0], fov: 50 },
    { t: 35.6, pos: [-0.6, 0.6, 13.8], look: [0, 1.4, 0], fov: 52 },
    { t: 37.2, pos: [0.6, 0.5, 14.6], look: [0, 1.4, 0], fov: 52 },
  ];
  const AP: V3 = [2.25, -0.5 + 0.18 * Math.sin(t * 1.3), 3.0], ah = 2.5;
  const flow = seg(t, 30.6, 31.0);
  const spin = seg(t, 32.0, 32.3) * (1 - seg(t, 33.5, 33.8));
  const clockAng = t * 40 * spin;
  const wingTip = (sd: number): V3 => [ST[0] + sd * (1.6 + 4.2 * unfold * 0.5) * SS, ST[1], ST[2]];
  return (<>
    <Cam t={t} keys={keys} />
    <DayLights warm="#fff6e0" amb={1.35} />
    <SPlane k="s7-space" p={[0, 0, -80]} s={[220, 220]} px={[16, 256]} draw={grad("#02030c", "#060a22", "#0b1236")} />
    <SPlane k="s7-stars" p={[0, 0, -78]} s={[200, 200]} px={[1024, 1024]} draw={starField(560, 11)} />
    <Planet p={[0, -47, -10]} r={40} rotY={t * 0.02 + 1} tilt={0.1} />
    <Sun p={SUN} r={2.3} t={t} o={1 + 0.3 * seg(t, 29.0, 29.6)} />
    {/* drifting cloud wisps clear away ("no clouds") */}
    {[[-4.2, 0.4, 5.5], [4.4, -0.6, 4.8], [-1.5, -1.6, 6.5]].map(([x, y, z], i) => <Cloud key={i} p={[x + (x > 0 ? 1 : -1) * 5 * seg(t, 27.6, 28.9, io), y - 7 * seg(t, 27.8, 29.0, Easing.in(Easing.quad)), z]} s={1.3} />)}
    <OrbitalDC p={ST} s={SS} rot={rot} t={t} unfold={unfold} rad={rad} radiate={radiate} core={core} />
    <group position={ST} rotation={rot} scale={SS}>
      <Box p={[1.25, 0.7, 0.95]} s={[1.3, 1.75, 0.12]} color="#2a3248" line={3} />
      <ClockFace p={[1.25, 0.95, 1.03]} r={0.58} h={(clockAng / 12 + 2) % 12} m={(clockAng * 4) % 60} />
      <SPlane k="s7-247" p={[1.25, 0.1, 1.03]} s={[1.2, 0.4]} px={[240, 80]} draw={label("24/7", "#10141f", "#ffd23a", 60, false)} />
      <GlowS p={[1.25, 0.8, 1.2]} r={1.3} color="rgba(255,220,90,1)" o={0.65 * spin} />
    </group>
    {/* energy streaming from the sun into the wings */}
    {flow > 0 ? [-1, 1].map((sd) => Array.from({ length: 6 }, (_, i) => { const u = (t * 0.7 + i / 6) % 1, tip = wingTip(sd); return <React.Fragment key={sd + "-" + i}><GlowS p={[lerp(SUN[0] + 1.5, tip[0], u), lerp(SUN[1] - 1, tip[1] + 0.4, u), lerp(SUN[2] + 2, tip[2], u)]} r={0.5 + 0.3 * u} color="rgba(255,220,100,1)" o={flow} /><Bolt p={[lerp(SUN[0] + 1.5, tip[0], u), lerp(SUN[1] - 1, tip[1] + 0.4, u), lerp(SUN[2] + 2, tip[2], u)]} s={0.28 + 0.2 * u} rot={[0, 0, 0.6]} glow={0} /></React.Fragment>; })) : null}
    {flow > 0 ? [-1, 1].map((sd) => <GlowS key={"w" + sd} p={[wingTip(sd)[0], wingTip(sd)[1], 0.6]} r={2.4} color="rgba(255,240,170,1)" o={0.3 * flow * (0.8 + 0.2 * Math.sin(t * 6))} />) : null}
    {/* tethered astronaut */}
    <Wire a={[AP[0] - 0.1, AP[1] + 1.1, AP[2]]} b={[1.2, 1.5, 0.6]} sag={0.4} color="#c9d2e2" r={0.025} />
    <Person p={AP} h={ah} shadow={false} look={astro} f={f} pose={{ mood: t < 35.6 ? "smile" : "laugh", air: 1, armR: t > 30.4 && t < 33.0 ? [0.3, 0.88] : undefined, armRK: seg(t, 30.4, 30.7) * (1 - seg(t, 32.7, 33.0)), arms: t > 35.5 ? "up" : undefined, armK: seg(t, 35.5, 35.8), lookX: t < 33 ? -0.8 : 0.3, tilt: 0.08 * Math.sin(t * 0.9) }} />
  </>);
};

/* ============ S8 36.95-42.30: reusable rockets land, Bezos pushes, launch cost gets slashed ============ */
const S8: React.FC<Ctx> = ({ t, f }) => {
  const SX: V3 = [-3.2, 0, -2.6], BO2: V3 = [3.05, 0, -1.1], PS = 0.75, padTop = 0.4 * PS;
  const TD = 38.62, t0 = 36.7, D = 17;
  const by = t < TD ? padTop + D * (1 - clamp((t - t0) / (TD - t0))) ** 2 : padTop;
  const legs = seg(t, 37.7, 38.2);
  const PUSH0 = 39.95, IGN = 40.3, LIFT2 = 40.55;
  const ry = t < LIFT2 ? padTop : padTop + 0.5 * 7 * (t - LIFT2) ** 2;
  const ElonP: V3 = [-1.25, 0, 1.0], BezP: V3 = [1.95, 0, -0.5];
  const keys: Key[] = [
    { t: 36.75, pos: [-1.9, 2.5, 9.6], look: [-2.2, 4.6, -2], fov: 54 },
    { t: 38.9, pos: [-1.5, 2.4, 9.3], look: [-1.9, 3.8, -2], fov: 54 },
    { t: 39.75, pos: [2.0, 2.4, 8.6], look: [2.4, 3.6, -1.5], fov: 54 },
    { t: 40.7, pos: [1.9, 2.7, 9.4], look: [2.4, 4.6, -1.5], fov: 54 },
    { t: 41.3, pos: [0.3, 3.6, 12.6], look: [0.2, 5.6, -3], fov: 56 },
    { t: 42.6, pos: [0.3, 3.7, 13.4], look: [0.2, 5.6, -3], fov: 56 },
  ];
  const camB: V3 = [2.0, 2.5, 9.0];
  const push = seg(t, PUSH0 - 0.2, PUSH0 + 0.15) * (1 - seg(t, LIFT2 + 0.25, LIFT2 + 0.45));
  const hb = toLocal(BezP, [BO2[0] - 0.45, 1.6, BO2[2] + 0.2], camB, figureH("jeff-bezos"));
  const SL0 = 40.85, SL1 = 41.2;
  return (<>
    <Cam t={t} keys={keys} impacts={[[TD, 0.03]]} />
    <DayLights warm="#ffc890" amb={1.45} />
    <SPlane k="s8-sky" p={[0, 18, -70]} s={[200, 80]} px={[32, 256]} draw={grad("#3a2a7a", "#c0508a", "#ff8a4a", "#ffc070")} />
    <Ball p={[10, 3.5, -66]} r={5} color="#ffd07a" ink={0} /><GlowS p={[10, 3.5, -65]} r={16} color="rgba(255,170,90,1)" o={0.55} />
    <Surface p={[0, -0.04, -40]} s={[200, 60]} rot={[-PI / 2, 0, 0]} kind="plain" a="#3a4a9a" b="#3a4a9a" />
    <Surface p={[0, 0, 0]} s={[40, 22]} rot={[-PI / 2, 0, 0]} kind="tile" a="#e0c49a" b="#d8bc92" unit={2.4} />
    {[-9, 9.5].map((x) => <Tree key={x} p={[x, 0, -4]} s={1.3} leaf="#2f8c5a" />)}
    <Barrier p={[-5.2, 0, 2.6]} /><Barrier p={[5.4, 0, 2.6]} />
    {/* SpaceX pad + landing booster */}
    <LaunchPad p={SX} s={PS} tower={false} />
    <Rocket p={[SX[0], by, SX[2]]} s={PS} t={t} flame={t < TD ? 0.85 : clamp(1 - (t - TD) / 0.15)} legs={legs} brand="spacex" H={8} />
    <Smoke p={[SX[0], padTop, SX[2]]} t={t} t0={TD - 0.05} n={10} spread={2.6} size={0.75} dur={0.6} life={1.1} />
    {/* Blue Origin pad + rocket that Bezos "pushes" */}
    <LaunchPad p={BO2} s={PS} />
    <Rocket p={[BO2[0], ry, BO2[2]]} s={PS} t={t} flame={seg(t, IGN, IGN + 0.2)} brand="blueorigin" band="#1f5ae8" H={8} />
    <Smoke p={[BO2[0], padTop, BO2[2]]} t={t} t0={IGN} n={10} spread={2.6} size={0.8} dur={0.8} life={1.0} />
    {/* launch cost board */}
    {[-1.9, 2.1].map((x) => <Box key={x} p={[x + 0.1, 3.4, -4.6]} s={[0.18, 6.8, 0.18]} color="#5a6072" line={2} />)}
    <CanvasPlane p={[0.1, 7.6, -4.5]} s={[5.0, 2.6]} px={[440, 230]} draw={(c, W, H) => {
      c.fillStyle = "#0d0f15"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
      c.fillStyle = "#ffd23a"; c.font = "900 40px Inter, Arial"; c.textAlign = "center"; c.fillText("LAUNCH COST", W / 2, 54);
      const fall = Math.max(0, t - 41.4), oy = 4.9 * fall * fall * 60;
      if (fall < 0.6) { c.save(); c.globalAlpha = 1 - fall / 0.6; c.fillStyle = "#ff4a3a"; c.font = "900 92px Inter, Arial"; c.translate(W / 2, 160 + oy); c.rotate(fall * 0.8); c.fillText("$$$$$", 0, 0); c.restore(); }
      const sk = clamp((t - SL0) / (SL1 - SL0)); if (sk > 0 && fall < 0.6) { c.strokeStyle = "#ffffff"; c.lineWidth = 14; c.lineCap = "round"; c.beginPath(); c.moveTo(60, 180 + oy); c.lineTo(60 + (W - 120) * sk, 100 + oy - 0 * sk); c.stroke(); }
      const ap = clamp((t - 41.55) / 0.2); if (ap > 0) { c.save(); c.fillStyle = "#3dff8a"; c.translate(W / 2, 162); const s2 = ap < 1 ? 0.4 + 0.9 * ap : 1 + 0.1 * Math.exp(-(t - 41.75) * 8) * Math.sin((t - 41.75) * 30); c.scale(s2, s2); c.font = "900 110px Inter, Arial"; c.fillText("$", 0, 0); c.restore(); }
    }} />
    <GlowS p={[0.1, 7.6, -4.2]} r={2.8} color="rgba(80,255,150,1)" o={0.4 * seg(t, 41.55, 41.8)} />
    {/* the founders */}
    <Person p={ElonP} h={figureH("elon-musk")} look={figureLook("elon-musk")} f={f} pose={{ mood: t < TD ? "smirk" : "laugh", talking: t < 38.0, arms: t > TD + 0.05 ? "up" : undefined, armK: seg(t, TD + 0.05, TD + 0.3), lookX: -0.7, squash: t > TD + 0.05 && t < TD + 0.25 ? -0.1 : 0 }} />
    <Person p={BezP} h={figureH("jeff-bezos")} look={figureLook("jeff-bezos")} f={f} pose={{ mood: t < PUSH0 ? "laugh" : t < LIFT2 + 0.3 ? "grin" : "laugh", talking: t > 39.2 && t < PUSH0, armR: hb, armRK: push, armL: [hb[0] - 0.04, hb[1] - 0.08], armLK: push, tilt: 0.14 * push, arms: t > LIFT2 + 0.45 ? "up" : undefined, armK: seg(t, LIFT2 + 0.45, LIFT2 + 0.7), lookX: 0.6 }} />
  </>);
};

/* ============ S9 42.30-46.80: the sun-powered supercomputer beams an answer straight down ============ */
const S9: React.FC<Ctx> = ({ t, f }) => {
  const GP: V3 = [-0.5, 0, 0], gh = 3.4, ph: [number, number] = [0.22, 0.56];
  const phoneW: V3 = [GP[0] + ph[0] * gh, GP[1] + ph[1] * gh, 0.08];
  const ST: V3 = [phoneW[0], 34, -0.3 - 0.35 * 0.8];
  const BM = 44.95, HITB = 45.95;
  const beam = seg(t, BM, BM + 0.25), core = 0.4 + 0.6 * seg(t, 43.2, 44.6);
  const TOP = ST[1] - 1.4 * 0.8, tipAt = (tt: number) => lerp(TOP, phoneW[1], Easing.inOut(Easing.cubic)(clamp((tt - BM) / (HITB - BM))));
  const beamLen = (TOP - tipAt(t)) / 0.8;
  const keys: Key[] = [
    { t: 42.1, pos: [3.2, 35.2, 12.5], look: [0, 33.8, 0], fov: 52 },
    { t: 44.7, pos: [2.4, 34.4, 11.0], look: [0, 33.2, 0], fov: 52 },
    ...[45.05, 45.25, 45.45, 45.65, 45.85].map((tt) => ({ t: tt, pos: [2.0, tipAt(tt + 0.05) + 1.2, 11.5] as V3, look: [0.2, tipAt(tt + 0.05) - 1.5, 0] as V3, fov: 54 })),
    { t: 46.2, pos: [1.6, 3.0, 10.5], look: [0, 2.6, 0], fov: 54 },
    { t: 47.0, pos: [1.4, 2.7, 9.8], look: [0, 2.6, 0], fov: 54 },
  ];
  
  const got = seg(t, HITB, HITB + 0.15);
  return (<>
    <Cam t={t} keys={keys} />
    <DayLights warm="#fff6e0" amb={1.3} />
    <SPlane k="s9-sky" p={[0, 18, -60]} s={[160, 90]} px={[16, 256]} draw={grad("#02030c", "#070a2a", "#0e1a52", "#1d2d7a", "#3a3a8a")} />
    <SPlane k="s9-stars" p={[0, 38, -58]} s={[160, 50]} px={[1024, 320]} draw={starField(380, 5)} />
    <Sun p={[-16, 40, -40]} r={2.4} t={t} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const u = (t * 0.9 + i / 8) % 1; return <GlowS key={i} p={[lerp(-14.5, ST[0], u), lerp(39, ST[1] + 0.5, u), lerp(-38, ST[2], u)]} r={0.3} color="rgba(255,230,120,1)" o={0.8 * seg(t, 43.2, 43.6)} />; })}
    <OrbitalDC p={ST} s={0.8} rot={[0, 0, 0]} t={t} unfold={1} core={core} beam={beam} beamLen={beamLen} rad={1} radiate={0.4} />
    {/* cloud deck between orbit and the city */}
    {[[-5, 18, -3.5], [-1.5, 18.6, -6], [3.4, 18.2, -3.5], [6, 18.8, -6], [-7, 19, -7], [5.2, 17.6, 1.5], [-4.4, 17.8, 1.8]].map(([x, y, z], i) => <Cloud key={i} p={[x, y, z]} s={1.7} />)}
    {beam > 0 && t < HITB + 0.1 ? <><GlowS p={[ST[0], tipAt(t), -0.3]} r={1.8} color="rgba(170,245,255,1)" o={0.95} /><GlowS p={[ST[0], tipAt(t), -0.2]} r={0.7} color="rgba(255,255,255,1)" o={1} /></> : null}
    {/* night city + rooftop */}
    {[[-8, -6, 9], [-3.5, -9, 12], [4, -7, 10], [8.5, -8, 13], [12, -12, 9], [-12, -11, 11]].map(([x, z, hh], i) => <Building key={i} p={[x, 0, z]} s={[3.2, hh, 3]} color={["#2b3360", "#33406e", "#263058"][i % 3]} seed={i + 2} lit={0.5} />)}
    <Box p={[0, -0.4, 0]} s={[7, 0.8, 5]} color="#3b4256" line={3} />
    <Surface p={[0, 0.01, 0]} s={[7, 5]} rot={[-PI / 2, 0, 0]} kind="tile" a="#5a6278" b="#545c72" unit={1} />
    <Box p={[2.4, 0.6, -1.4]} s={[1.2, 1.2, 1.0]} color="#7a8098" line={2} /><Cyl p={[2.4, 1.35, -1.4]} rt={0.4} h={0.3} color="#9aa3b8" line={1} />
    <Box p={[-2.8, 0.35, 1.8]} s={[0.1, 0.7, 0.1]} color="#8d95a8" line={1} /><Box p={[0, 0.7, 2.45]} s={[7, 0.08, 0.08]} color="#8d95a8" line={1} />
    <Plant p={[-2.6, 0, -1.6]} s={0.9} />
    <Person p={GP} h={gh} look={girl} f={f} pose={{ mood: got > 0.5 ? "beam" : "smile", armR: ph, lookX: 0.4, squash: t > HITB && t < HITB + 0.25 ? 0.06 * Math.sin((t - HITB) * 25) : 0 }} />
    <FaceGroup p={GP}><Box p={[hand(gh, ph)[0], hand(gh, ph)[1] + 0.15, 0.12]} s={[0.26, 0.46, 0.05]} color="#1b2130" line={2} /><Box p={[hand(gh, ph)[0], hand(gh, ph)[1] + 0.15, 0.15]} s={[0.2, 0.38, 0.01]} color={got > 0.5 ? "#8ff0ff" : "#2a3a6a"} line={0} /><HandGrip h={gh} tgt={ph} dz={0.2} /></FaceGroup>
    <GlowS p={[phoneW[0], phoneW[1] + 0.2, 0.4]} r={0.6 + 1.2 * got} color="rgba(140,240,255,1)" o={0.4 + 0.5 * got} />
    <Bubble p={[GP[0] - 0.2, 4.6, 0.3]} s={[2.4, 0.95]} text="ANSWER!" n={Math.floor(clamp((t - HITB - 0.1) / 0.4) * 8)} o={seg(t, HITB + 0.05, HITB + 0.2)} tail={0.3} />
  </>);
};

/* ============ S10 46.80-53.14: everyone fights over an outlet; the winner floats above ============ */
const S10: React.FC<Ctx> = ({ t, f }) => {
  const keys: Key[] = [
    { t: 46.6, pos: [0, 2.3, 13.4], look: [0, 2.3, 0], fov: 56 },
    { t: 49.4, pos: [0, 2.4, 12.4], look: [0, 2.5, 0], fov: 56 },
    { t: 51.2, pos: [0, 4.6, 15.5], look: [0, 9.5, -2], fov: 62 },
    { t: 53.2, pos: [0, 5.4, 18.0], look: [0, 10.6, -3], fov: 64 },
  ];
  const X = [-2.35, -1.2, 1.2, 2.35], who = [0, 1, 2, 3];
  const tug = Math.sin(t * 2.6) * 0.18;
  const ST: V3 = [0, 22, -6], win = seg(t, 49.6, 50.6);
  return (<>
    <Cam t={t} keys={keys} />
    <NightLights amb={1.2} key1="#b8c8ff" />
    <SPlane k="s10-sky" p={[0, 30, -70]} s={[180, 110]} px={[16, 256]} draw={grad("#03041a", "#0b1240", "#25226a", "#5a3a8a")} />
    <SPlane k="s10-stars" p={[0, 42, -68]} s={[170, 70]} px={[1024, 420]} draw={starField(420, 9)} />
    <Ball p={[-24, 38, -66]} r={2.6} color="#fff6d8" ink={0} /><GlowS p={[-24, 38, -65]} r={8} color="rgba(255,240,210,1)" o={0.4} />
    <OrbitalDC p={ST} s={1.0} rot={[0.15, 0.2, 0]} t={t} unfold={1} core={0.6 + 0.4 * win} rad={1} radiate={0.3} />
    <GlowS p={[ST[0], ST[1], ST[2] + 1]} r={7 + 3 * win} color="rgba(255,220,120,1)" o={0.2 + 0.35 * win} />
    <Crown p={[ST[0], ST[1] + 3.0 + 0.15 * Math.sin(t * 2), ST[2]]} s={1.4 * (0.6 + 0.4 * win)} rot={[0.15, t * 0.8, 0]} />
    <GlowS p={[ST[0], ST[1] + 3.1, ST[2] + 0.5]} r={2.2} color="rgba(255,220,90,1)" o={0.7 * win} />
    {/* street */}
    <Surface p={[0, 0, -6]} s={[60, 40]} rot={[-PI / 2, 0, 0]} kind="tile" a="#2a2f44" b="#262b3f" unit={2} />
    <Box p={[0, 1.9, -1.9]} s={[7.5, 3.8, 0.6]} color="#4a5070" />
    <SPlane k="s10-brick" p={[0, 1.9, -1.58]} s={[7.4, 3.7]} px={[512, 256]} draw={(c, W, H) => { c.fillStyle = "#5a4a6a"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(20,15,30,.6)"; c.lineWidth = 3; for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (y / 24) % 2 ? 0 : 24; x < W; x += 48) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 24); c.stroke(); } } }} />
    <Outlet p={[0, 2.25, -1.5]} s={1.25} />
    <Spark p={[0, 2.25, -1.2]} t={t} t0={47.4 + (t > 48.6 ? 1.4 : 0) + (t > 50.2 ? 1.6 : 0)} dur={0.3} s={0.7} />
    {[-5.5, 5.5].map((x, i) => <StreetLamp key={x} p={[x, 0, -0.6]} flip={i === 1} />)}
    {[-9, 9].map((x) => <Building key={x} p={[x, 0, -8]} s={[5, 9, 4]} color="#2b3360" seed={x > 0 ? 5 : 8} lit={0.5} />)}
    {/* the tug-of-war: two plugs in one outlet, two teams pulling */}
    {X.map((x, i) => {
      const side = x < 0 ? -1 : 1, near = Math.abs(x) < 2, P: V3 = [x + side * 0.1 + tug * (side < 0 ? 1 : -1) * 0.6, 0, 0.6 + (near ? 0 : 0.35)];
      const ht: [number, number] = [-side * 0.27, 0.46], hw: V3 = [P[0] + ht[0] * PERSON_H_, ht[1] * PERSON_H_, P[2] + 0.1];
      return <React.Fragment key={i}>
        <Person p={P} look={crew[who[i]]} f={f} pose={{ mood: i % 2 ? "angry" : "grin", armR: side < 0 ? ht : [ht[0] + 0.02, ht[1] - 0.04], armL: side < 0 ? [ht[0] - 0.02, ht[1] - 0.04] : ht, tilt: side * (0.16 + 0.04 * Math.sin(t * 5.2 + i)), nerv: 0.6, sweat: 0.5, seed: i * 5 }} />
        {near ? <Wire a={[side * 0.18, 2.1, -1.35]} b={hw} sag={0.25} color="#14161c" r={0.05} /> : null}
        {near ? <Plug p={[side * 0.16, 2.1, -1.25]} s={0.6} rot={[0, side * 0.3, 0]} color={side < 0 ? "#2f6bff" : "#e5233a"} /> : null}
        {!near ? <Wire a={[P[0] - side * 1.0, 1.75, P[2] - 0.2]} b={hw} sag={0.15} color="#14161c" r={0.05} /> : null}
      </React.Fragment>;
    })}
    <DustS t={t} n={8} c={[0, 1.5, 0.5]} area={[3, 1, 1]} color="rgba(255,240,160,.8)" r={0.05} />
  </>);
};
const PERSON_H_ = 3.75;

/* ---------- composition ---------- */
const CUTS = [0, 5.70, 13.40, 16.38, 20.25, 24.08, 25.25, 27.0, 36.95, 42.30, 46.80, 53.14];
const TINT = ["rgba(40,60,200,.08)", "rgba(140,60,255,.06)", "rgba(80,200,80,.05)", "rgba(255,220,160,.04)", "rgba(255,70,40,.08)", "rgba(255,150,80,.05)", "rgba(40,60,160,.06)", "rgba(40,60,160,.05)", "rgba(255,120,60,.06)", "rgba(60,120,255,.06)", "rgba(80,60,200,.08)"];
export const OrbitalAI: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const si = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile(AUDIO)} />
      <BrandFonts>
        <Scene first start={CUTS[0]} end={CUTS[1]} bg="#0b0f2a">{(c) => <S1 {...c} />}</Scene>
        <Scene start={CUTS[1]} end={CUTS[2]} bg="#1a0f36" trans="whip">{(c) => <S2 {...c} />}</Scene>
        <Scene start={CUTS[2]} end={CUTS[3]} bg="#0b1a20" trans="zoom">{(c) => <S3 {...c} />}</Scene>
        <Scene start={CUTS[3]} end={CUTS[4]} bg="#8fcaff">{(c) => <S4 {...c} />}</Scene>
        <Scene start={CUTS[4]} end={CUTS[5]} bg="#2a0c12" trans="whip">{(c) => <S5 {...c} />}</Scene>
        <Scene start={CUTS[5]} end={CUTS[6]} bg="#4a5aa8" trans="flash">{(c) => <S6a {...c} />}</Scene>
        <Scene start={CUTS[6]} end={CUTS[7]} bg="#05061a">{(c) => <S6b {...c} />}</Scene>
        <Scene start={CUTS[7]} end={CUTS[8]} bg="#05061a" trans="zoom">{(c) => <S7 {...c} />}</Scene>
        <Scene start={CUTS[8]} end={CUTS[9]} bg="#ff9a6a" trans="whip">{(c) => <S8 {...c} />}</Scene>
        <Scene start={CUTS[9]} end={CUTS[10]} bg="#05061a" trans="flash">{(c) => <S9 {...c} />}</Scene>
        <Scene start={CUTS[10]} end={CUTS[11]} bg="#0b1240" trans="iris">{(c) => <S10 {...c} />}</Scene>
        <Grade t={t} shaft={false} tint={TINT[si]} />
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
const AUDIO = "mix.wav";
void Ball; void SpotCone;
