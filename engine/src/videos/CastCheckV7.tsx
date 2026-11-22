// v7 casting & brand checks: CastCheck (3 verification stills), FigureHero (hero test still of EVERY figure preset, frame =
// index in FIGURES, printed by tools/cast_check.py), CastLineup (every figure preset, 2D), BrandSheet (every logo).
// Stills: cd engine && node scripts/stills.mjs "$PWD" CastCheck <out> 1 0,1,2   ·   ... FigureHero <out> 1 <index>
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface, INK } from "../style/toon";
import { drawPuppet } from "../style/puppet";
import { Person, Lights, Grade, V3 } from "../style/kit";
import { Shelf, Frame, WindowCity, Rug } from "../style/props";
import { Cam, FaceGroup, hand, SpotCone, Barrier } from "../style/extra";
import { SPlane, GlowS, Cloud, HandGrip, DustS, Wire } from "../style/extra2";
import { BrandFonts, BRANDS, drawLogo, LogoBanner, NameCard, LogoHardHat, LogoBadge, LogoScreen, BrandTicker, getBrand, glowColor } from "../style/logos";
import { FIGURES, Figure, figureLook, figureH } from "../style/figures";

const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const Cap: React.FC<{ text: string; size?: number }> = ({ text, size = 88 }) => <div style={{ position: "absolute", left: 30, right: 30, top: 880, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: size, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{text}</div>;
const Shot: React.FC<{ bg: string; children: React.ReactNode; cap?: string; capSize?: number; sub?: string; fov?: number }> = ({ bg, children, cap, capSize, sub, fov = 50 }) => (
  <AbsoluteFill style={{ background: bg, filter: "saturate(1.32) contrast(1.07) brightness(1.02)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}><color attach="background" args={[bg]} />{children}</ThreeCanvas>
    <Grade t={0} shaft={false} />{cap ? <Cap text={cap} size={capSize} /> : null}
    {sub ? <div style={{ position: "absolute", left: 40, right: 40, top: 985, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 32, lineHeight: 1.2, color: "#fff", WebkitTextStroke: "7px #000", paintOrder: "stroke fill" }}>{sub}</div> : null}
  </AbsoluteFill>
);

/* ---------- 1) AI dinner: Altman (OpenAI) · Amodei (Anthropic) · Zuckerberg (Meta) seated behind a long table with NameCards ---------- */
const TABLE_Y = 1.0, SEAT = 0.55; // seated trick: billboard lowered so hips sit at chair height; legs hidden by the tablecloth
const Glass: React.FC<{ p: V3; wine?: string }> = ({ p, wine }) => (<group position={p}><Cyl p={[0, 0.01, 0]} rt={0.09} h={0.02} color="#dfe8f2" line={1} /><Cyl p={[0, 0.13, 0]} rt={0.015} h={0.24} color="#dfe8f2" line={1} /><Cyl p={[0, 0.36, 0]} rt={0.11} rb={0.06} h={0.24} color="#e8f2ff" line={2} />{wine ? <Cyl p={[0, 0.31, 0]} rt={0.085} rb={0.06} h={0.1} color={wine} line={1} /> : null}</group>);
const Plate: React.FC<{ p: V3; food?: string }> = ({ p, food = "#e0743a" }) => (<group position={p}><Cyl p={[0, 0.02, 0]} rt={0.36} h={0.04} color="#ffffff" line={2} /><Cyl p={[0, 0.045, 0]} rt={0.26} h={0.01} color="#eef2f8" line={1} /><Ball p={[0.02, 0.09, 0]} r={0.12} s={[1.3, 0.55, 1]} color={food} ink={0.025} /><Ball p={[-0.12, 0.08, 0.06]} r={0.06} color="#3fae5a" ink={0.02} /></group>);
const Candle: React.FC<{ p: V3 }> = ({ p }) => (<group position={p}><Cyl p={[0, 0.06, 0]} rt={0.1} h={0.12} color="#c9a25a" line={2} /><Cyl p={[0, 0.32, 0]} rt={0.045} h={0.42} color="#fffaf0" line={2} /><Ball p={[0, 0.58, 0]} r={0.04} s={[0.7, 1.4, 0.7]} color="#ffd36a" ink={0.0} /><GlowS p={[0, 0.6, 0.05]} r={0.45} color="rgba(255,200,110,1)" o={0.65} /></group>);
const SeatBack: React.FC<{ p: V3; color: string }> = ({ p, color }) => (<group position={p}><Box p={[0, 1.55, 0]} s={[1.25, 1.7, 0.16]} color={color} /><Box p={[0, 2.46, 0]} s={[1.35, 0.16, 0.22]} color="#c9a25a" line={3} /></group>);
const Vase: React.FC<{ p: V3 }> = ({ p }) => (<group position={p}><Cyl p={[0, 0.16, 0]} rt={0.09} rb={0.12} h={0.32} color="#2f6bff" line={2} />{[0, 1, 2, 3, 4].map((i) => <Ball key={i} p={[Math.sin(i * 2.5) * 0.12, 0.42 + (i % 2) * 0.08, Math.cos(i * 2.5) * 0.06]} r={0.075} color={["#ffd36a", "#ff8fb0", "#ffffff"][i % 3]} ink={0.02} />)}</group>);
const Dinner: React.FC<{ f: number }> = ({ f }) => {
  const seats: { id: string; x: number; z: number; card: string; pose: Record<string, unknown> }[] = [
    { id: "sam-altman", x: -1.24, z: -0.36, card: "openai", pose: { lookX: 0.7, mood: "smile", armR: [0.2, 0], armL: [-0.21, 0] } },
    { id: "dario-amodei", x: 0, z: -0.78, card: "anthropic", pose: { talking: true, mood: "smile", armR: [0.22, 0.5], armL: [-0.2, 0] } },
    { id: "mark-zuckerberg", x: 1.24, z: -0.36, card: "meta", pose: { lookX: -0.7, mood: "deadpan", armR: [0.2, 0], armL: [-0.2, 0] } },
  ];
  return (<>
    <Cam t={0} keys={[{ t: 0, pos: [0.3, 2.8, 8.3], look: [0, 2.0, -0.5], fov: 46 }]} />
    <Lights warm="#ffe6c4" />
    <Surface p={[0, 0, -2]} s={[24, 22]} rot={[-Math.PI / 2, 0, 0]} kind="plank" a="#6b3a22" b="#5e321d" unit={1.6} />
    <Rug p={[0, 0, 0.4]} s={[7.5, 4.2]} a="#7a1f2a" b="#e0b24a" />
    <Surface p={[0, 4.5, -4.2]} s={[24, 9]} kind="wood" a="#8a5232" b="#7c4a2c" unit={1.3} />
    <WindowCity p={[0, 5.0, -4.1]} s={[3.7, 2.4]} dusk />
    <GlowS p={[0, 4.8, -3.8]} r={2.6} color="rgba(255,150,90,1)" o={0.16} />
    <BrandTicker p={[0, 3.52, -4.05]} w={3.7} h={0.3} t={2.6} speed={120} items={[{ brand: "openai", chg: 4.1, label: "OPENAI" }, { brand: "anthropic", chg: 6.3, label: "ANTHROPIC" }, { brand: "meta", chg: -1.2 }, { brand: "nvidia", chg: 2.4 }]} />
    <Frame p={[-2.45, 4.75, -4.12]} s={[0.95, 1.25]} art={1} /><LogoScreen brand="meta" p={[2.28, 4.75, -4.08]} w={0.92} h={1.15} tag="LIVE" headline="AI DINNER" glow={0.4} />
    <Shelf p={[-3.7, 0, -3.8]} w={2.0} rows={4} seed={3} wood="#4a2a18" /><Shelf p={[3.7, 0, -3.8]} w={2.0} rows={4} seed={8} wood="#4a2a18" />
    <GlowS p={[-1.2, 3.4, -0.6]} r={1.6} color="rgba(255,210,140,1)" o={0.22} /><GlowS p={[1.2, 3.4, -0.6]} r={1.6} color="rgba(255,210,140,1)" o={0.22} />
    {seats.map((st, i) => <SeatBack key={"sb" + i} p={[st.x, 0, st.z - 0.42]} color="#2b3a66" />)}
    {seats.map((st) => { const h = figureH(st.id), P: V3 = [st.x, -SEAT, st.z]; const onT = (TABLE_Y + SEAT) / h + 0.004; const ps = st.pose as { armR?: [number, number]; armL?: [number, number] };
      const armR: [number, number] | undefined = ps.armR ? [ps.armR[0], ps.armR[1] || onT] : undefined, armL: [number, number] | undefined = ps.armL ? [ps.armL[0], ps.armL[1] || onT] : undefined;
      return <Person key={st.id} p={P} h={h} shadow={false} look={figureLook(st.id)} f={f} pose={{ ...st.pose, armR, armL }} />; })}
    <Box p={[0, TABLE_Y - 0.06, 0.0]} s={[5.4, 0.12, 2.05]} color="#fbf8f1" line={3} />
    <Box p={[0, (TABLE_Y - 0.12) / 2, 1.02]} s={[5.4, TABLE_Y - 0.12, 0.05]} color="#f2ede2" line={3} />
    <Box p={[0, TABLE_Y + 0.005, 0.2]} s={[0.62, 0.01, 1.66]} color="#b3122e" line={1} />
    <Box p={[0, 0.06, 1.05]} s={[5.4, 0.12, 0.04]} color="#c9a25a" line={2} />
    {seats.map((st, i) => <React.Fragment key={"set" + i}>
      <Plate p={[st.x, TABLE_Y, 0.1]} food={["#e0743a", "#c0843a", "#e5483f"][i]} />
      <Glass p={[st.x + 0.46, TABLE_Y, -0.22]} wine={i === 1 ? undefined : "#7a0f2a"} />
      <NameCard p={[st.x, TABLE_Y, 0.66]} brand={st.card} name={FIGURES.find((F) => F.id === st.id)!.name.toUpperCase()} w={1.06} />
    </React.Fragment>)}
    <Candle p={[-0.62, TABLE_Y, -0.42]} /><Candle p={[0.62, TABLE_Y, -0.42]} />
    <Vase p={[-2.25, TABLE_Y, -0.3]} /><Vase p={[2.25, TABLE_Y, -0.3]} />
    <group position={[0.62, TABLE_Y, 0.25]}><Cyl p={[0, 0.3, 0]} rt={0.07} rb={0.1} h={0.6} color="#1d5a3a" line={2} /><Cyl p={[0, 0.66, 0]} rt={0.03} h={0.16} color="#1d5a3a" line={1} /></group>
    <group position={[-0.62, TABLE_Y, 0.25]}><Cyl p={[0, 0.07, 0]} rt={0.26} rb={0.2} h={0.14} color="#c0843a" line={2} />{[-0.1, 0.08].map((x) => <Ball key={x} p={[x, 0.17, 0]} r={0.09} s={[1.4, 0.7, 0.8]} color="#e0a060" ink={0.02} />)}</group>
  </>);
};

/* ---------- 2) Jensen Huang hero shot in front of a glowing NVIDIA LED wall, holding up a GPU ---------- */
const Gpu: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot }) => (<group position={p} rotation={rot}>
  <Box p={[0, 0, 0]} s={[1.05, 0.62, 0.05]} color="#1d2a22" line={3} />
  <Box p={[0, 0.02, 0.05]} s={[0.42, 0.34, 0.05]} color="#2b2f3a" line={2} /><Box p={[0, 0.02, 0.085]} s={[0.26, 0.2, 0.02]} color="#76B900" line={1} />
  {[-0.35, 0.35].map((x) => <Box key={x} p={[x, 0.02, 0.05]} s={[0.16, 0.34, 0.04]} color="#3a3f4c" line={1} />)}
  <Box p={[0, -0.33, 0]} s={[0.9, 0.06, 0.05]} color="#e8c06a" line={1} />
</group>);
const pool = (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); g.addColorStop(0, "rgba(255,255,245,.85)"); g.addColorStop(0.55, "rgba(220,255,220,.35)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const Keynote: React.FC<{ f: number }> = ({ f }) => {
  const id = "jensen-huang", h = figureH(id), P: V3 = [0, 0, 0];
  const hr: [number, number] = [0.27, 0.6], hl: [number, number] = [-0.26, 0.47];
  const gp = hand(h, hr, 0, false, 0.25);
  return (<>
    <Cam t={0} keys={[{ t: 0, pos: [0.4, 1.7, 7.1], look: [0.05, 2.8, -1.0], fov: 48 }]} />
    <Lights warm="#eef6ff" />
    <SPlane k="kn-back" p={[0, 6, -6]} s={[30, 16]} px={[16, 256]} draw={grad("#0b1a24", "#102a2a", "#0a1418")} />
    {[-4.5, -2.2, 2.2, 4.5].map((x, i) => <SPlane key={x} k="beam" p={[x, 6, -5.9]} rot={[0, 0, (i < 2 ? 1 : -1) * 0.12]} s={[0.9, 12]} px={[32, 256]} additive draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(150,255,140,.35)"); g.addColorStop(1, "rgba(150,255,140,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />)}
    <Surface p={[0, 0, -2]} s={[30, 24]} rot={[-Math.PI / 2, 0, 0]} kind="marble" a="#2a303c" b="#262b36" unit={1.6} />
    <SPlane k="pool" p={[0, 0.015, 0.2]} rot={[-Math.PI / 2, 0, 0]} s={[4.6, 3.2]} px={[256, 256]} additive draw={pool} />
    <Box p={[0, 0.01, 2.6]} s={[12, 0.04, 0.1]} color="#76B900" line={1} />
    <LogoBanner brand="nvidia" kind="led" layout="stack" p={[0, 5.72, -3.8]} w={4.6} h={3.9} glow={1} t={1.2} />
    {[-1, 1].map((sd) => <React.Fragment key={sd}>
      <Box p={[sd * 3.35, 3.6, -3.5]} s={[0.7, 7.2, 0.5]} color="#161b22" line={3} />
      <Box p={[sd * 3.35, 3.6, -3.22]} s={[0.1, 6.8, 0.04]} color="#76B900" line={0} />
      <GlowS p={[sd * 3.35, 3.6, -3.0]} r={1.8} color="rgba(118,185,0,1)" o={0.25} />
      <SpotCone p={[sd * 2.2, 9.0, 0.4]} h={9.0} r={1.7} rot={[0, 0, sd * 0.24]} color="#f0fff0" o={0.08} />
      <Box p={[sd * 1.9, 0.2, 1.9]} s={[0.8, 0.4, 0.55]} rot={[-0.3, 0, 0]} color="#2b313c" line={3} />
    </React.Fragment>)}
    <GlowS p={[0, 2.1, -0.7]} r={2.3} color="rgba(190,255,170,1)" o={0.38} />
    <DustS t={1.3} n={9} c={[0, 3.8, -1.8]} area={[3.2, 2.6, 1.2]} color="rgba(200,255,190,.5)" r={0.045} />
    <Person p={P} h={h} look={figureLook(id)} f={f} pose={{ mood: "smile", talking: true, armR: hr, armL: hl, lookX: 0.12 }} />
    <FaceGroup p={P}><Gpu p={[gp[0] + 0.14, gp[1] + 0.2, gp[2]]} rot={[0, 0, -0.1]} /><HandGrip h={h} tgt={hr} dz={0.32} /></FaceGroup>
    {[-1.75, 1.85].map((x, i) => <group key={x} position={[x, -0.2, 3.5 + i * 0.3]}><Ball p={[0, 0.5, 0]} r={0.36} s={[1.1, 1, 1]} color="#10151c" ink={0.02} /><Box p={[0, -0.2, 0]} s={[1.0, 0.9, 0.5]} color="#10151c" line={2} /></group>)}
  </>);
};

/* ---------- 3) data-centre build: Pichai (GOOGLE) · Zuckerberg (META) · Altman (OPENAI) in brand hard hats ---------- */
const Site: React.FC<{ f: number }> = ({ f }) => {
  const crew: { id: string; x: number; z: number; brand: string; pose: Record<string, unknown> }[] = [
    { id: "sundar-pichai", x: -1.08, z: 0.35, brand: "google", pose: { mood: "smile", armL: [-0.26, 0.78], lookX: -0.4 } },
    { id: "mark-zuckerberg", x: 0, z: -0.45, brand: "meta", pose: { mood: "deadpan", arms: "chest", armK: 0.85 } },
    { id: "sam-altman", x: 1.08, z: 0.35, brand: "openai", pose: { mood: "smile", talking: true, gesture: 0.9, lookX: -0.3 } },
  ];
  return (<>
    <Cam t={0} keys={[{ t: 0, pos: [0.15, 2.6, 9.6], look: [0, 2.1, -0.4], fov: 48 }]} />
    <Lights warm="#fff0d0" />
    <SPlane k="site-sky" p={[0, 14, -40]} s={[140, 50]} px={[32, 256]} draw={grad("#3f8fff", "#8fcaff", "#e8f4ff")} />
    <Cloud p={[-7, 13, -30]} s={1.4} /><Cloud p={[6, 15, -34]} s={1.8} />
    <Surface p={[0, 0, -8]} s={[60, 40]} rot={[-Math.PI / 2, 0, 0]} kind="marble" a="#bdb7ab" b="#b4aea2" unit={2.6} />
    {/* data hall under construction: finished concrete ground floor, red steel going up, crane */}
    <group position={[0, 0, -12]}>
      <Box p={[0, 2.6, 0]} s={[30, 5.2, 1]} color="#d5d8de" line={3} />
      {[-10, -6, -2, 2, 6, 10].map((x) => <Box key={x} p={[x, 3.0, 0.52]} s={[2.4, 0.5, 0.04]} color="#3a4252" line={2} />)}
      {[-8, -4, 0, 4, 8].map((x) => <Box key={"p" + x} p={[x, 9.0, 0]} s={[0.4, 7.6, 0.4]} color="#e5483f" line={3} />)}
      {[8.6, 12.6].map((y) => <Box key={y} p={[0, y, 0]} s={[16.6, 0.34, 0.34]} color="#e5483f" line={3} />)}
      {[-6, -2, 2, 6].map((x, i) => <Box key={"d" + x} p={[x, 10.6, -0.05]} s={[0.16, 4.8, 0.16]} rot={[0, 0, i % 2 ? 0.7 : -0.7]} color="#c03a30" line={2} />)}
      <LogoBanner brand="google" kind="banner" p={[2.3, 6.9, 0.6]} w={3.4} h={1.35} tagline="data center" />
    </group>
    <group position={[9, 0, -18]}><Box p={[0, 9, 0]} s={[0.8, 18, 0.8]} color="#ffc23a" line={3} /><Box p={[-4.5, 17.6, 0]} s={[11, 0.6, 0.6]} color="#ffc23a" line={3} /><Wire a={[-8, 17.4, 0]} b={[-8, 14.6, 0]} sag={0} /><Box p={[-8, 14.4, 0]} s={[0.5, 0.4, 0.3]} color="#20242e" line={2} /></group>
    {[-3.3, -2.3].map((x, i) => <group key={x} position={[x, 0, -4.6]}><Box p={[0, 1.4, 0]} s={[0.92, 2.8, 1.0]} color="#20242e" line={3} />{[...Array(7)].map((_, k) => <Box key={k} p={[0, 0.4 + k * 0.33, 0.51]} s={[0.72, 0.15, 0.02]} color={(k + i) % 3 ? "#2fd46a" : "#5ab8ff"} line={1} />)}</group>)}
    <SPlane k="site-sign4" p={[-3.75, 6.15, -11.4]} s={[2.4, 0.7]} px={[540, 156]} draw={(c, W, H) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = INK; c.font = "900 60px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HARD HAT AREA", W / 2, H / 2 + 4); }} />
    <Barrier p={[-2.3, 0, -3.4]} w={1.6} rotY={0.2} />
    <group position={[2.05, 0, -2.6]}><Box p={[0, 0.45, 0]} s={[1.3, 0.9, 0.9]} color="#b07a3a" line={3} /><Box p={[0, 0.45, 0.46]} s={[1.1, 0.06, 0.02]} color="#7a4a1a" line={1} /><LogoHardHat brand="meta" p={[-0.3, 0.92, 0.05]} s={0.72} rot={[0, 0.25, 0]} /><LogoHardHat brand="openai" p={[0.34, 0.92, -0.02]} s={0.72} rot={[0, -0.2, 0]} /></group>
    <group position={[-1.0, 0, 4.2]}><Box p={[0, 0.2, 0]} s={[0.72, 0.4, 0.4]} color="#e5233a" line={3} /><Box p={[0, 0.45, 0]} s={[0.4, 0.07, 0.07]} color="#2b2f3a" line={2} /><LogoBadge brand="google" p={[0.03, 0.42, 0.08]} rot={[-1.45, 0, 0.35]} s={0.75} name="VISITOR" role="site" strap={false} /></group>
    {[-1, 1].map((sd) => <group key={sd} position={[sd * 1.5, 0, 3.0]}><Cyl p={[0, 0.34, 0]} rt={0.05} rb={0.28} h={0.68} color="#ff7a29" line={2} /><Box p={[0, 0.035, 0]} s={[0.6, 0.07, 0.6]} color="#ff7a29" line={2} /><Cyl p={[0, 0.38, 0]} rt={0.14} rb={0.18} h={0.1} color="#ffffff" line={1} /></group>)}
    {crew.map((c) => <Person key={c.id} p={[c.x, 0, c.z]} h={figureH(c.id)} look={figureLook(c.id, { hardhat: c.brand })} f={f} pose={c.pose} />)}
  </>);
};

/* ---------- casting test card: hero still of ANY figure preset in front of their company's LED wall ---------- */
const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const RoleWall: React.FC<{ p: V3; text: string }> = ({ p, text }) => (<group position={p}>
  <Box p={[0, 0, -0.16]} s={[4.94, 4.24, 0.28]} color="#10131b" line={4} />
  <SPlane k={"rolewall" + text} p={[0, 0, 0]} s={[4.6, 3.9]} px={[690, 585]} draw={(c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.7); g.addColorStop(0, "#1d2a4a"); g.addColorStop(1, "#070a12"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffd36a"; for (let i = 0; i < 5; i++) { const x = W * (0.3 + i * 0.1), y = H * 0.3; c.beginPath(); for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 22; c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } c.closePath(); c.fill(); }
    c.fillStyle = "#ffffff"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "#9fc2ff"; c.shadowBlur = 24; c.fillText(text.toUpperCase(), W / 2, H * 0.55, W * 0.88); }} />
</group>);
const HeroCard: React.FC<{ fig: Figure; f: number }> = ({ fig, f }) => {
  const b = fig.brands[0] ? getBrand(fig.brands[0]) : undefined, gc = b ? glowColor(b) : "#9fc2ff", h = figureH(fig.id), P: V3 = [0, 0, 0];
  const role = fig.role.split(/[(;]/)[0].trim();
  return (<>
    <Cam t={0} keys={[{ t: 0, pos: [0.4, 1.7, 7.2], look: [0.05, 2.95, -1.0], fov: 48 }]} />
    <Lights warm="#eef6ff" />
    <SPlane k={"hero-back" + gc} p={[0, 6, -6]} s={[30, 16]} px={[16, 256]} draw={grad("#0b121c", rgba(gc, 0.18), "#080c12")} />
    {[-4.5, -2.2, 2.2, 4.5].map((x, i) => <SPlane key={x} k={"hero-beam" + gc} p={[x, 6, -5.9]} rot={[0, 0, (i < 2 ? 1 : -1) * 0.12]} s={[0.9, 12]} px={[32, 256]} additive draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(gc, 0.3)); g.addColorStop(1, rgba(gc, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />)}
    <Surface p={[0, 0, -2]} s={[30, 24]} rot={[-Math.PI / 2, 0, 0]} kind="marble" a="#2a303c" b="#262b36" unit={1.6} />
    <SPlane k="pool" p={[0, 0.015, 0.2]} rot={[-Math.PI / 2, 0, 0]} s={[4.6, 3.2]} px={[256, 256]} additive draw={pool} />
    <Box p={[0, 0.01, 2.6]} s={[12, 0.04, 0.1]} color={gc} line={1} />
    {b ? <LogoBanner brand={b.id} kind="led" layout="stack" p={[0, 6.25, -3.8]} w={4.6} h={3.9} glow={1} t={1.2} /> : <RoleWall p={[0, 6.25, -3.8]} text={role} />}
    {[-1, 1].map((sd) => <React.Fragment key={sd}>
      <Box p={[sd * 3.35, 3.6, -3.5]} s={[0.7, 7.2, 0.5]} color="#161b22" line={3} />
      <Box p={[sd * 3.35, 3.6, -3.22]} s={[0.1, 6.8, 0.04]} color={gc} line={0} />
      <GlowS p={[sd * 3.35, 3.6, -3.0]} r={1.8} color={gc} o={0.22} />
      <SpotCone p={[sd * 2.2, 9.0, 0.4]} h={9.0} r={1.7} rot={[0, 0, sd * 0.24]} color="#f0f4ff" o={0.08} />
    </React.Fragment>)}
    <GlowS p={[0, 2.1, -0.7]} r={2.3} color={gc} o={0.34} />
    <DustS t={1.3} n={8} c={[0, 3.8, -1.8]} area={[3.2, 2.6, 1.2]} color={rgba(gc, 0.5)} r={0.045} />
    <Person p={P} h={h} look={figureLook(fig.id)} f={f} pose={{ mood: fig.mood, armL: [-0.26, 0.47], lookX: 0.1 }} />
  </>);
};
export const FigureHero: React.FC = () => {
  const f = useCurrentFrame(), fig = FIGURES[Math.min(f, FIGURES.length - 1)];
  const sub = (() => { const t = fig.role.split(";")[0].trim(), open = (t.match(/\(/g) ?? []).length - (t.match(/\)/g) ?? []).length; return open > 0 ? t + ")".repeat(open) : t; })();
  return <BrandFonts><Shot bg="#0b1018" cap={fig.name} capSize={fig.name.length > 12 ? 70 : 84} sub={sub} fov={48}><HeroCard fig={fig} f={30} /></Shot></BrandFonts>;
};

export const CastCheck: React.FC = () => {
  const f = useCurrentFrame();
  return (<BrandFonts>
    {f === 0 ? <Shot bg="#3a1c18" cap="power dinner" fov={46}><Dinner f={41} /></Shot> : null}
    {f === 1 ? <Shot bg="#0b1a24" cap="keynote" fov={48}><Keynote f={20} /></Shot> : null}
    {f === 2 ? <Shot bg="#8fcaff" cap="hard hats" fov={48}><Site f={57} /></Shot> : null}
  </BrandFonts>);
};

/* ---------- 2D sheets ---------- */
export const CastLineup: React.FC = () => <BrandFonts><CastLineupInner /></BrandFonts>;
const CastLineupInner: React.FC = () => {
  const f = useCurrentFrame(); const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return; const g = cv.getContext("2d")!; g.fillStyle = "#dde9f5"; g.fillRect(0, 0, 1440, 1280);
    const tile = document.createElement("canvas"); tile.width = 320; tile.height = 480; const tg = tile.getContext("2d")!;
    FIGURES.forEach((F, i) => { const x = (i % 6) * 240, y = Math.floor(i / 6) * 640; const sc = F.scale ?? 1;
      drawPuppet(tg, 320, 480, F.look, { t: f * 7 + i * 13, mood: F.mood });
      g.drawImage(tile, x - 40 + 160 * (1 - sc), y + 60 + 480 * (1 - sc), 320 * sc, 480 * sc);
      g.fillStyle = INK; g.font = "800 24px Inter, Arial"; g.textAlign = "center"; g.fillText(F.name, x + 120, y + 585);
      if (F.brands[0]) drawLogo(g, F.brands[0], x + 40, y + 598, 160, 30, { variant: "full" }); });
  });
  return <AbsoluteFill style={{ background: "#dde9f5" }}><canvas ref={ref} width={1440} height={1280} style={{ width: 1440, height: 1280 }} /></AbsoluteFill>;
};
export const BrandSheet: React.FC = () => <BrandFonts><BrandSheetInner /></BrandFonts>;
const BrandSheetInner: React.FC = () => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return; const g = cv.getContext("2d")!; const ids = Object.keys(BRANDS), rowH = 1280 / ids.length;
    ids.forEach((id, i) => { const y = i * rowH; g.fillStyle = "#ffffff"; g.fillRect(0, y, 860, rowH); g.fillStyle = "#14161c"; g.fillRect(860, y, 580, rowH);
      drawLogo(g, id, 20, y + 10, 420, rowH - 20, { variant: "full", tone: "color" }); drawLogo(g, id, 470, y + 10, 140, rowH - 20, { variant: "mark", tone: "color" }); drawLogo(g, id, 630, y + 14, 210, rowH - 28, { variant: "word", tone: "color" });
      drawLogo(g, id, 880, y + 10, 380, rowH - 20, { variant: "full", tone: "colorDark" }); drawLogo(g, id, 1290, y + 10, 130, rowH - 20, { variant: "mark", tone: "white" });
      g.fillStyle = "#cfd5e2"; g.fillRect(0, y + rowH - 1, 1440, 1); });
  });
  return <AbsoluteFill style={{ background: "#fff" }}><canvas ref={ref} width={1440} height={1280} style={{ width: 1440, height: 1280 }} /></AbsoluteFill>;
};
