// v8 style checks. PuppetLineupV8 = stances, peak FX, crescent light sides, outfit micro-details (2D sheet).
// StyleV8 = the 3 v8 reference stills (0 warm medium close-up, 1 storm bus stop: sit + rage FX + FlipCounter + Newspaper, 2 cutaway explainer).
// FigureHeroLegacy = FigureHero drawn with setPuppetStyle("v7"): must match the v7 baseline pixel-for-pixel (regression check).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface } from "../style/toon";
import { Look, Pose, drawPuppet, setPuppetStyle, INK8 } from "../style/puppet";
import { Person, V3, PERSON_H, DESK_H, seatFrac, MoodLights, MoodGrade, MoodSky, LightShafts, Rain, Splashes, Embers, MOODS, moodTint } from "../style/kit";
import { Plant, Shelf, Frame, WindowCity, Rug } from "../style/props";
import { Cam, FaceGroup, hand, Mug, StreetLamp, Bin, Building, FlipCounter, Newspaper, MonitorHUD, ImpactCrack, CutawayBlock, Callout, GlassPane, FloorHole, VaultDoor, Shovel, FgBars, feedPuppet, Shockwave } from "../style/extra";
import { SPlane, GlowS, HandGrip, DeskLamp, Tree } from "../style/extra2";
import { FigureHero } from "./CastCheckV7";

/* ------------------------------ legacy parity ------------------------------ */
export const FigureHeroLegacy: React.FC = () => { setPuppetStyle("v7"); return <FigureHero />; };

/* ------------------------------ 2D lineup ------------------------------ */
const suit: Look = { skin: "", body: "#2d3a5a", outfit: "suit", shirt: "#ffffff", tie: "#e5233a", pocketSquare: "#ffc23a", hair: "sidepart", hairColor: "#2a1a12" };
const worker: Look = { skin: "", body: "#ff7a29", outfit: "shirt", hair: "short", hairColor: "#3b2416", pen: "#2f6bff", hat: "#ffd23a", hatStyle: "hardhat", belt: "#5a3420" };
const nerd: Look = { skin: "", body: "#f4f6fb", outfit: "labcoat", shirt: "#7a54d6", hair: "curly", hairColor: "#5a3420", glasses: "rect", pen: "#e5233a", badge: "#2fd46a" };
const teen: Look = { skin: "", body: "#22a867", outfit: "hoodie", hair: "messy", hairColor: "#1a1010" };
const woman: Look = { skin: "", body: "#7c4dff", outfit: "blazer", shirt: "#fff", hair: "bob", hairColor: "#2a1a12", lashes: true, pocketSquare: "#ff4fa0" };
// cast traits learned from the user's underground reference: bean torso, jumpsuit, two-tone tank top, tuft hair, headlamp, peaked cap, grey bun
export const prisoner: Look = { skin: "", body: "#f0892c", outfit: "jumpsuit", torso: "bean", hair: "tuft", hairColor: "#6b3f22", headlamp: "#f4f1e8" };
export const prisonerTank: Look = { skin: "", body: "#f7f7f2", outfit: "tee", torso: "bean", lower: "#f0892c", hair: "short", hairColor: "#2a1a12" };
export const guard: Look = { skin: "", body: "#8a93a3", outfit: "uniform", torso: "bean", hat: "#3a4256", hatStyle: "peaked", glasses: "aviator", mustache: "#4a3020", hair: "short", hairColor: "#4a3020", belt: "#1b1b2a", badge: "#e9b93a" };
export const granny: Look = { skin: "", body: "#8a5ab8", outfit: "blazer", shirt: "#f4efe2", torso: "bean", hair: "bun", hairColor: "#b9bcc6", glasses: "round", lashes: true };
type Tile = { look: Look; pose: Omit<Pose, "t">; label: string; wide?: boolean; seatY?: number };
const ROWS: { h: number; tiles: Tile[] }[] = [
  { h: 420, tiles: [
    { look: suit, pose: { mood: "smile", armR: [0.2, 0.52], armL: [-0.04, 0.47] }, label: "stand · light L" },
    { look: worker, pose: { mood: "focus", stance: "lean", lightDir: 1 }, label: "lean · light R" },
    { look: woman, pose: { mood: "smirk", stance: "sit", lightDir: 0 }, label: "sit · light front", seatY: 0.2 },
    { look: prisonerTank, pose: { mood: "smirk", stance: "sit", seat: 0.42, armR: [0.1, 0.5], armL: [-0.09, 0.4] }, label: "ledge · bean two-tone", seatY: 0.42 },
  ] },
  { h: 370, tiles: [
    { look: teen, pose: { mood: "gulp", stance: "crawl", walk: 1.3, speed: 1, lookX: 0.7 }, label: "crawl", wide: true },
    { look: prisoner, pose: { mood: "focus", stance: "prone", walk: 0.6, speed: 1, lookX: 0.8 }, label: "prone + headlamp", wide: true },
    { look: suit, pose: { mood: "deadpan", stance: "lie", eyeFx: "spiral" }, label: "lie (knocked flat)", wide: true },
    { look: worker, pose: { mood: "shock", stance: "dive", air: 0.4 }, label: "dive", wide: true },
  ] },
  { h: 470, tiles: [
    { look: guard, pose: { mood: "angry", faceTint: "#c8102e", steam: 1, arms: "chest", nerv: 0.6 }, label: "guard · tint + steam" },
    { look: worker, pose: { mood: "angry", faceTint: "#7a2ad8", eyeFx: "glowRed" }, label: "fury + glowRed" },
    { look: granny, pose: { mood: "beam", eyeFx: "glowGold", arms: "up" }, label: "bun · glowGold" },
    { look: prisoner, pose: { mood: "laugh", eyeFx: "arrows", arms: "head" }, label: "jumpsuit · arrows" },
    { look: nerd, pose: { mood: "worry", faceTint: "#ff6f8a", sweat: 0.8 }, label: "blush tint" },
    { look: nerd, pose: { mood: "smile", lightDir: 1, gesture: 1, talking: true }, label: "pen · badge · R" },
  ] },
];
export const PuppetLineupV8: React.FC = () => {
  setPuppetStyle("v8"); const f = useCurrentFrame(); const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!; g.fillStyle = "#f3e6d2"; g.fillRect(0, 0, 1440, 1280);
    let y0 = 0;
    ROWS.forEach((row) => {
      const n = row.tiles.length, cw = 1440 / n;
      row.tiles.forEach((tl, i) => {
        const asp = tl.wide ? 1.5 : 2 / 3, H = Math.min(row.h - 60, Math.floor(cw / asp)), Wt = Math.round(H * asp), tile = document.createElement("canvas"); tile.width = Wt; tile.height = H;
        drawPuppet(tile.getContext("2d")!, Wt, H, tl.look, { t: f * 7 + i * 13, ...tl.pose });
        const top = y0 + row.h - 54 - H, x = i * cw + (cw - Wt) / 2, feet = top + H * 0.983, T = H * 0.898;
        g.fillStyle = "rgba(30,23,20,.12)"; g.beginPath(); g.ellipse(i * cw + cw / 2, feet, tl.wide ? cw * 0.36 : cw * 0.24, 9, 0, 0, 7); g.fill();
        g.strokeStyle = "#8a6a4a"; g.lineWidth = 4; g.beginPath(); g.moveTo(i * cw + 16, feet); g.lineTo((i + 1) * cw - 16, feet); g.stroke();
        if (tl.seatY !== undefined) { const sy = feet - tl.seatY * T; g.fillStyle = "#b0703a"; g.strokeStyle = INK8; g.lineWidth = 5; g.fillRect(i * cw + cw / 2 - 70, sy, 140, 18); g.strokeRect(i * cw + cw / 2 - 70, sy, 140, 18); if (tl.seatY < 0.3) { g.fillRect(i * cw + cw / 2 - 60, sy + 18, 14, feet - sy - 18); g.strokeRect(i * cw + cw / 2 - 60, sy + 18, 14, feet - sy - 18); } else { g.fillRect(i * cw + cw / 2 - 70, sy + 18, 140, feet - sy - 18); g.strokeRect(i * cw + cw / 2 - 70, sy + 18, 140, feet - sy - 18); } }
        g.drawImage(tile, x, top);
        g.fillStyle = INK8; g.font = "800 24px Inter, Arial"; g.textAlign = "center"; g.fillText(tl.label, i * cw + cw / 2, y0 + row.h - 14);
      });
      y0 += row.h;
    });
  });
  return <AbsoluteFill style={{ background: "#f3e6d2" }}><canvas ref={ref} width={1440} height={1280} style={{ width: 1440, height: 1280 }} /></AbsoluteFill>;
};

/* ------------------------------ 3D reference stills ------------------------------ */
const Cap: React.FC<{ text: string }> = ({ text }) => <div style={{ position: "absolute", left: 30, right: 30, top: 880, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{text}</div>;
const Shot: React.FC<{ bg: string; children: React.ReactNode; cap: string; mood: keyof typeof MOODS; t: number; flash?: number }> = ({ bg, children, cap, mood, t, flash }) => (
  <AbsoluteFill style={{ background: bg, filter: "saturate(1.32) contrast(1.07) brightness(1.02)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}><color attach="background" args={[bg]} />{children}</ThreeCanvas>
    <MoodGrade mood={mood} t={t} flash={flash} /><Cap text={cap} />
  </AbsoluteFill>
);
const label = (txt: string, bg: string, fg: string, size: number, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK8; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };

// 0) warm-lit medium close-up: analyst behind a desk, key light from the window (left), foreground desk props
const analyst: Look = { skin: "", body: "#2d3a5a", outfit: "suit", shirt: "#ffffff", tie: "#c8102e", pocketSquare: "#ffc23a", hair: "sidepart", hairColor: "#2a1a12", badge: undefined };
const Shot0: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const P: V3 = [0, 0, 0], h = PERSON_H, M = "officeWarm" as const, ld = MOODS[M].lightDir;
  const mugT: [number, number] = [0.15, 0.57], palm: [number, number] = [-0.19, 0.6];
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0.75, 2.35, 6.0], look: [0.1, 1.98, 0], fov: 44 }]} />
    <MoodLights mood={M} />
    <Surface p={[0, 0, -1]} s={[16, 12]} rot={[-Math.PI / 2, 0, 0]} kind="plank" a={moodTint("#9a6a44", M)} b={moodTint("#8c5e3a", M)} unit={1.4} />
    <Surface p={[0, 4.5, -3]} s={[16, 9]} kind="wood" a={moodTint("#2f6f6a", M, 0.25)} b={moodTint("#2a6560", M, 0.25)} unit={1.5} />
    <Box p={[0, 0.25, -2.92]} s={[16, 0.5, 0.12]} color="#7a4a2a" line={3} />
    {/* window (key light source) + light shafts falling down-right across the room */}
    <Box p={[-2.35, 3.25, -2.97]} s={[2.5, 2.9, 0.1]} color="#5a3a24" line={3} /><WindowCity p={[-2.35, 3.25, -2.9]} s={[2.25, 2.65]} />
    <GlowS p={[-2.35, 3.3, -2.7]} r={2.4} color="rgba(255,226,170,1)" o={0.55} />
    <LightShafts mood={M} p={[-2.2, 4.7, -2.3]} t={t} n={3} len={8} w={1.05} spread={0.75} o={0.42} />
    <Shelf p={[2.75, 0, -2.6]} w={2.2} rows={4} seed={5} wood="#6a4026" /><Frame p={[0.75, 4.5, -2.95]} s={[1.3, 0.95]} art={0} />
    <SPlane k="q4goals" p={[0.75, 3.35, -2.94]} s={[1.3, 0.55]} px={[260, 110]} draw={label("Q4 GOALS", "#fffaf0", "#c8102e", 46)} />
    <Plant p={[-3.9, 0, -2.2]} s={1.25} /><DeskLamp p={[2.75, 2.25, -2.55]} />
    <Rug p={[0, 0, -0.6]} s={[5, 3]} a="#b0483a" b="#ffc23a" />
    {/* subject */}
    <Person p={P} h={h} look={analyst} f={f} pose={{ mood: "smirk", lookX: 0.35, lightDir: ld, armR: mugT, armL: palm, talking: false }} />
    <FaceGroup p={P}><Mug p={hand(h, mugT, 0, false, 0.2).map((v, i) => (i === 0 ? v + 0.2 : i === 1 ? v + 0.03 : v)) as V3} s={1.1} color="#fff4e0" /><HandGrip h={h} tgt={mugT} dz={0.34} /></FaceGroup>
    {/* foreground: desk edge + props close to the lens (depth layer 1); brass plaque on the desk front, below the caption line */}
    <group position={[0.1, 0, 1.4]}>
      <Box p={[0, DESK_H - 0.08, 0]} s={[4.4, 0.16, 1.5]} color="#8a5230" line={4} />
      <Surface p={[0, DESK_H / 2 - 0.08, 0.76]} s={[4.4, DESK_H - 0.16]} kind="wood" a="#6a3a20" b="#5e331c" unit={0.9} />
      {[-1.3, 1.3].map((x) => <React.Fragment key={x}><Box p={[x, 0.62, 0.78]} s={[1.1, 0.5, 0.04]} color="#74421f" line={3} /><Box p={[x, 0.62, 0.81]} s={[0.36, 0.07, 0.05]} color="#e0b04a" line={2} /></React.Fragment>)}
      <Box p={[0, 0.66, 0.79]} s={[1.15, 0.3, 0.03]} color="#c9a04a" line={3} /><SPlane k="plaque8" p={[0, 0.66, 0.815]} s={[1.05, 0.22]} px={[210, 44]} draw={label("SENIOR ANALYST", "#d8b25a", INK8, 21, false)} />
      <Mug p={[-0.9, DESK_H + 0.2, 0.35]} s={1.45} color="#e5483f" />
      <DeskLamp p={[-1.3, DESK_H, -0.3]} color="#2f6b5a" />
      {/* book stack + pen cup + succulent on the right corner */}
      {[["#2f6bff", 0.0, 0.0], ["#ffc23a", 0.05, 0.16], ["#2f9e6a", -0.03, 0.31]].map(([col, dx, y], i) => <Box key={i} p={[0.95 + (dx as number), DESK_H + 0.08 + (y as number), 0.05]} s={[0.8, 0.15, 0.55]} rot={[0, 0.15 * i - 0.1, 0]} color={col as string} line={2} />)}
      <Cyl p={[1.0, DESK_H + 0.62, 0.05]} rt={0.12} h={0.16} color="#c0643a" line={2} /><Ball p={[1.0, DESK_H + 0.78, 0.05]} r={0.13} s={[1, 0.8, 1]} color="#3fae5a" ink={0.02} />
      <Cyl p={[0.45, DESK_H + 0.17, 0.3]} rt={0.1} h={0.34} color="#3a5a9a" line={2} />{[-0.04, 0.03].map((x, i) => <Cyl key={i} p={[0.45 + x, DESK_H + 0.42, 0.3]} rt={0.014} h={0.3} color={i ? "#e5233a" : "#ffc23a"} line={1} rot={[0, 0, x * 3]} />)}
      {[0, 1, 2].map((i) => <Box key={i} p={[0.2 + i * 0.03, DESK_H + 0.02 + i * 0.025, 0.45]} s={[0.7, 0.022, 0.5]} rot={[0, 0.12 * i - 0.1, 0]} color="#fffaf0" line={1} />)}
    </group>
  </>);
};

// 1) storm bus stop: commuter sits (articulated knees) with rage faceTint + steam, soggy Newspaper, split-flap counter flipping 7 -> 0
const commuter: Look = { skin: "", body: "#4a5d7e", outfit: "suit", shirt: "#f4f4f4", tie: "#2f6bff", hair: "short", hairColor: "#2a1a12", glasses: "rect" };
const Shot1: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const M = "stormRain" as const, ld = MOODS[M].lightDir, h = PERSON_H, seatY = 0.82, P: V3 = [-0.45, 0, 0.05];
  const hr: [number, number] = [0.135, 0.52], hl: [number, number] = [-0.085, 0.53];
  const pc = hand(h, [(hr[0] + hl[0]) / 2, 0.405], 0, false, 0.22);
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0.35, 2.55, 8.7], look: [-0.25, 2.5, 0], fov: 46 }]} />
    <MoodLights mood={M} flash={0.25} />
    <MoodSky mood={M} p={[0, 14, -40]} s={[110, 50]} />
    <SPlane k="bolt8" p={[-6, 13, -39]} s={[5, 14]} px={[100, 280]} additive draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(230,240,255,1)"; c.lineWidth = 7; c.lineJoin = "round"; c.shadowColor = "#bcd4ff"; c.shadowBlur = 16; c.beginPath(); c.moveTo(W * 0.55, 0); c.lineTo(W * 0.38, H * 0.3); c.lineTo(W * 0.6, H * 0.36); c.lineTo(W * 0.3, H * 0.72); c.lineTo(W * 0.48, H * 0.76); c.lineTo(W * 0.36, H); c.stroke(); }} />
    {[[-9, 9, "#2f3a52"], [-3.6, 12, "#3a4560"], [2.6, 10, "#2c3650"], [8, 13, "#36405a"]].map(([x, hh, col], i) => <Building key={i} p={[x as number, 0, -10]} s={[5, hh as number, 4]} color={col as string} seed={i + 3} lit={0.42} trim="#1c2232" />)}
    {/* street + sidewalk + curb, wet */}
    <Surface p={[0, 0, 4]} s={[30, 8]} rot={[-Math.PI / 2, 0, 0]} kind="plain" a="#2e3442" b="#2e3442" />
    <Surface p={[0, 0.01, -2.6]} s={[30, 5.4]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a={moodTint("#8a93a6", M)} b={moodTint("#7d869a", M)} unit={1.2} />
    <Box p={[0, 0.08, 0.15]} s={[30, 0.16, 0.3]} color="#9aa3b5" line={3} />
    {[[2.2, 2.2, 2.2, 0.8], [-2.8, 3.4, 1.8, 0.6], [4.6, 1.4, 1.2, 0.5]].map(([x, z, w, d], i) => <SPlane key={i} k="puddle8" p={[x, 0.02, z]} rot={[-Math.PI / 2, 0, 0]} s={[w, d]} px={[200, 80]} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "rgba(150,175,230,.0)"); g.addColorStop(0.5, "rgba(190,210,255,.55)"); g.addColorStop(1, "rgba(150,175,230,.0)"); c.fillStyle = "#1c2232"; c.beginPath(); c.ellipse(W / 2, H / 2, W / 2 - 2, H / 2 - 2, 0, 0, 7); c.fill(); c.fillStyle = g; c.fill(); }} />)}
    {/* bus shelter: roof, posts, back glass with drops, bench */}
    <Box p={[-0.2, 3.62, -0.45]} s={[4.4, 0.18, 2.4]} color="#2b3350" line={4} /><Box p={[-0.2, 3.5, 0.72]} s={[4.4, 0.14, 0.08]} color="#ffc23a" line={2} />
    {[-2.25, 1.85].map((x) => <Box key={x} p={[x, 1.8, -1.4]} s={[0.14, 3.6, 0.14]} color="#2b3350" line={3} />)}{[-1.0, 0.6].map((x) => <Box key={"br" + x} p={[x, 3.86, -0.2]} s={[0.12, 0.34, 0.12]} color="#2b3350" line={2} />)}
    <GlassPane p={[-0.2, 1.85, -1.45]} s={[4.0, 3.3]} t={t} drops={60} tint="rgba(150,190,240,.16)" />
    <SPlane k="timetable8" p={[1.25, 2.2, -1.4]} s={[0.9, 1.25]} px={[180, 250]} draw={(c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#c8102e"; c.fillRect(0, 0, W, 46); c.fillStyle = "#fff"; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.fillText("BUS 42", W / 2, 34); c.fillStyle = INK8; c.font = "700 17px Inter, Arial"; ["07:10", "07:25", "07:40", "07:55", "08:10", "08:25"].forEach((s2, i) => c.fillText(s2 + "  ·  ON TIME", W / 2, 80 + i * 27)); c.strokeStyle = INK8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    <group position={[-0.45, 0, -0.38]}>
      <Box p={[0, seatY - 0.07, 0]} s={[2.8, 0.14, 0.72]} color="#b0703a" line={3} /><Box p={[0, seatY + 0.42, -0.36]} s={[2.8, 0.5, 0.08]} color="#b0703a" line={3} />
      {[-1.2, 1.2].map((x) => <Box key={x} p={[x, (seatY - 0.14) / 2, 0]} s={[0.1, seatY - 0.14, 0.6]} color="#2b3350" line={2} />)}
    </group>
    <Bin p={[1.35, 0, -0.5]} color="#3a6a8a" /><StreetLamp p={[1.2, 0, -4.2]} on={1} /><StreetLamp p={[-3.4, 0, -4.6]} on={1} flip />
    {/* storytelling device: split-flap counter mid-flip 7 -> 0 */}
    <FlipCounter p={[-0.2, 4.6, -0.2]} rot={[0, -0.04, 0]} s={0.64} t={t} t0={t - 0.35} from={7} to={0} digits={2} label={"DAYS SINCE\nBUS WAS ON TIME"} head="CITY TRANSIT" sub="DAYS" band="#1f5aa8" />
    {/* subject: seated, peak-beat rage */}
    <Person p={P} h={h} look={commuter} f={f} pose={{ stance: "sit", seat: seatFrac(seatY, h), mood: "angry", faceTint: "#c8102e", steam: 1, nerv: 0.55, lightDir: ld, armR: hr, armL: hl, lookX: 0.15 }} />
    <FaceGroup p={P}><Newspaper p={[pc[0], pc[1], 0.24]} rot={[0.12, 0, 0.07]} s={0.55} curl={0.14} masthead="CITY HERALD" headline="Buses now 100% on time" sub="Transit chief: best week ever" art="chartUp" date="TUESDAY · RAIN EDITION · $2" />
      <HandGrip h={h} tgt={hr} dz={0.36} /><HandGrip h={h} tgt={hl} dz={0.36} /></FaceGroup>
    <Rain t={t} c={[0.4, 0, 0.6]} area={[12, 9, 7]} sheets={4} o={0.5} />
    <Splashes t={t} c={[-0.2, 0, 2.6]} area={[6, 4]} n={20} /><Splashes t={t + 0.3} c={[-0.2, 0.02, -0.9]} area={[4, 1.5]} n={8} />
  </>);
};

// 2) cutaway explainer (golden hour): hand-dug escape tunnel along the cut face, prisoner belly-crawling with a headlamp toward the bank's brick foundation
const brick = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#b04a32"; c.fillRect(0, 0, W, H); c.strokeStyle = "#e8d6c0"; c.lineWidth = 4; for (let r = 0; r * 22 < H; r++) { c.beginPath(); c.moveTo(0, r * 22); c.lineTo(W, r * 22); c.stroke(); for (let x = (r % 2) * 22; x < W; x += 44) { c.beginPath(); c.moveTo(x, r * 22); c.lineTo(x, r * 22 + 22); c.stroke(); } } c.strokeStyle = INK8; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); };
const Shot2: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const M = "golden" as const, ld = MOODS[M].lightDir, BH = 10, D = 5, BW = 8.6, TY = 4.7, TR = 1.0;
  const tunnels = [{ a: [-3.05, 9.25] as [number, number], b: [-3.05, TY] as [number, number], r: 0.75, color: "#8a5a32" }, { a: [-3.05, TY] as [number, number], b: [2.3, TY] as [number, number], r: TR, color: "#8a5a32" }];
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [5.8, 1.2, 21.5], look: [0.4, -4.1, 0], fov: 48 }]} />
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, -14, -45]} s={[130, 90]} body={[0.22, 0.7]} />
    <CutawayBlock p={[0, -BH, 0]} s={[BW, BH, D]} top="#9a9488" seed={6} tunnels={tunnels}
      layers={[{ h: 0.5, color: "#9a958c", kind: "gravel" }, { h: 1.5, color: "#8a5a34", kind: "soil" }, { h: 2.1, color: "#d08a4a", kind: "clay" }, { h: 2.1, color: "#e3c48c", kind: "sand" }, { h: 1.8, color: "#c79a62", kind: "clay" }, { h: 2.0, color: "#6e6a78", kind: "bedrock" }]}
      holes={[{ x: 1.0, y: 8.9, r: 0.3, lining: "#3f8fff", depth: D - 0.1 }]}>
      {/* the bank's brick foundation reaching down to where the tunnel ends */}
      <SPlane k="found8" p={[2.95, BH - 2.6, D / 2 + 0.025]} s={[1.0, 5.2]} px={[100, 520]} draw={brick} />
      {/* prisoner crawling on his belly, headlamp lighting the dirt ahead; dirt piles + a bucket on a rope at the shaft foot */}
      <Person p={[-0.55, TY - TR + 0.06, D / 2 - 0.05]} h={PERSON_H} look={prisoner} f={f} pose={{ mood: "focus", stance: "prone", walk: 0.9, speed: 1, lookX: 0.8, lightDir: ld }} shadow={false} />
      <GlowS p={[1.55, TY - 0.05, D / 2 + 0.05]} r={1.4} color="rgba(255,236,170,1)" o={0.8} />
      {[-2.6, -2.15].map((x, i) => <Ball key={i} p={[x, TY - TR + 0.12, D / 2 - 0.25]} r={0.22 - i * 0.05} s={[1.4, 0.6, 1]} color="#a8743e" ink={0.03} />)}
      <Cyl p={[-3.0, TY + 2.6, D / 2 - 0.1]} rt={0.015} h={5.2} color="#d9c9a0" line={1} /><Cyl p={[-3.0, TY - 0.45, D / 2 - 0.1]} rt={0.2} rb={0.16} h={0.36} color="#8a93a6" line={2} />
      <SPlane k="staff8b" p={[BW / 2 - 0.35, BH - 2.6, D / 2 + 0.03]} s={[0.45, 5.2]} px={[60, 790]} draw={(c, W, H) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, W, H); c.fillStyle = INK8; for (let i = 0; i <= 12; i++) c.fillRect(0, i * H / 12 - 2, i % 2 ? W * 0.35 : W * 0.7, 4); c.strokeStyle = INK8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); c.save(); c.translate(W * 0.72, H * 0.5); c.rotate(-Math.PI / 2); c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("5 m", 0, 0); c.restore(); }} />
    </CutawayBlock>
    {/* street level: prison wall (left), bank (right), guard on patrol above the tunnel */}
    <Box p={[-2.9, 1.6, -0.9]} s={[2.8, 3.2, 1.6]} color="#9aa0ae" line={4} /><SPlane k="prisonsign" p={[-2.9, 2.4, -0.08]} s={[2.3, 0.5]} px={[230, 50]} draw={label("STATE PRISON", "#2b3350", "#fff", 30, false)} />
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-4.1 + i * 0.3, 3.35, -0.9]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.15, 0.02, 6, 16]} /><meshBasicMaterial color="#c9ced8" /></mesh>)}
    <Box p={[3.0, 2.3, -1.0]} s={[2.6, 4.4, 1.8]} color="#efe3c8" line={4} /><Box p={[3.0, 4.65, -1.0]} s={[2.9, 0.3, 2.0]} color="#d9c49a" line={3} />
    {[2.2, 2.75, 3.3, 3.85].map((x) => <Cyl key={x} p={[x, 1.9, 0.0]} rt={0.12} h={3.4} color="#fbf4e2" line={2} />)}<SPlane k="banksign" p={[3.0, 3.95, -0.08]} s={[2.2, 0.55]} px={[220, 55]} draw={label("BANK", "#1f3a6a", "#ffc23a", 40, false)} />
    <SPlane k="lanes8b" p={[0, 0.11, 1.3]} rot={[-Math.PI / 2, 0, 0]} s={[BW, 0.22]} px={[400, 10]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#fff6c0"; for (let x = 0; x < W; x += 40) c.fillRect(x, 0, 22, H); }} />
    <StreetLamp p={[0.6, 0.1, -0.2]} on={0.3} /><Tree p={[-1.0, 0.1, -0.6]} s={0.7} />
    <Person p={[-0.6, 0.1, 1.6]} h={PERSON_H} look={guard} f={f} pose={{ mood: "smirk", walk: 1.2, speed: 0.8, flip: true, lightDir: ld, arms: "hold", armK: 0.4 }} />
    <Callout to={[-0.2, -BH + TY + 0.75, D / 2]} at={[0.6, -BH + TY + 3.4, D / 2 + 1.6]} text="40 NIGHTS OF DIGGING" s={1.1} />
  </>);
};

// 3) bonus, reference-matched cast: moonlit cell, prisoner (bean torso, jumpsuit, tuft, headlamp) with a shovel beside a glowing floor hole; guard behind the bars
const Shot3: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const M = "nightMoon" as const, h = PERSON_H, P: V3 = [-0.55, 0, 0.2];
  const hl: [number, number] = [0.2, 0.36], hr: [number, number] = [0.25, 0.54];
  const A = hand(h, hl, 0, false, 0.25), B = hand(h, hr, 0, false, 0.25), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0.65, 2.45, 7.6], look: [0.05, 2.05, 0], fov: 46 }]} />
    <MoodLights mood={M} />
    <Surface p={[0, 0, -1]} s={[12, 10]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a={moodTint("#7a3a46", M, 0.2)} b={moodTint("#6e3440", M, 0.2)} unit={1.6} />
    {[[-6, 1.0, 0, 9], [3.4, 6, 0, 9], [1.0, 3.4, 4.4, 9]].map(([x0, x1, y0, y1], i) => <Surface key={i} p={[(x0 + x1) / 2, (y0 + y1) / 2, -3.2]} s={[x1 - x0, y1 - y0]} kind="brick" a={moodTint("#c9d2e8", M, 0.25)} b={moodTint("#b9c4de", M, 0.25)} unit={1.4} />)}
    <Surface p={[2.2, 2.5, -5.6]} s={[6, 5]} kind="brick" a={moodTint("#7f8fc0", M, 0.4)} b={moodTint("#7384b6", M, 0.4)} unit={1.4} /><Surface p={[2.2, 0.005, -4.4]} s={[6, 2.6]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#4a3a5a" b="#433452" unit={1.2} />
    <GlowS p={[2.2, 4.0, -5.4]} r={1.4} color="rgba(255,226,170,1)" o={0.55} /><Box p={[2.2, 4.25, -5.5]} s={[0.8, 0.12, 0.2]} color="#fff3c0" line={2} />
    <Surface p={[-3.6, 4.5, -1]} s={[10, 9]} rot={[0, Math.PI / 2, 0]} kind="brick" a={moodTint("#b9c4de", M, 0.3)} b={moodTint("#aab6d2", M, 0.3)} unit={1.4} />
    {[[-6, 1.0], [3.4, 6]].map(([x0, x1], i) => <Box key={i} p={[(x0 + x1) / 2, 0.5, -3.12]} s={[x1 - x0, 1.0, 0.1]} color="#2f4f8a" line={3} />)}
    {/* barred high window + moon shafts */}
    <Box p={[1.9, 5.2, -3.15]} s={[1.4, 0.9, 0.1]} color="#0d1430" line={3} /><FgBars p={[1.9, 4.75, -3.08]} w={1.3} h={0.9} n={5} r={0.03} color="#5a6278" />
    <GlowS p={[1.9, 5.2, -3.0]} r={1.2} color="rgba(170,200,255,1)" o={0.6} />
    <LightShafts mood={M} p={[1.9, 5.3, -2.9]} t={t} n={2} len={7} w={0.8} spread={0.35} o={0.32} />
    {/* bunk at the left (foreground framing) + sink + poster */}
    <group position={[-2.75, 0, -1.3]}>{[0, 1].map((k) => <Box key={k} p={[0, 1.0 + k * 1.9, 0]} s={[1.6, 0.2, 3.2]} color="#e8edf5" line={3} />)}{[0, 1].map((k) => <Box key={"m" + k} p={[0, 1.18 + k * 1.9, 0]} s={[1.5, 0.18, 3.0]} color="#3f5fa8" line={2} />)}{[[-0.75, -1.55], [0.75, -1.55], [-0.75, 1.55], [0.75, 1.55]].map(([x, z], i) => <Box key={"l" + i} p={[x, 1.7, z]} s={[0.1, 3.4, 0.1]} color="#c9ced8" line={2} />)}</group>
    <Box p={[2.6, 1.3, -2.85]} s={[0.9, 0.2, 0.6]} color="#e8edf5" line={3} /><Cyl p={[2.6, 0.65, -2.95]} rt={0.12} h={1.2} color="#c9ced8" line={2} />
    <SPlane k="calposter" p={[0.2, 3.6, -3.14]} s={[0.9, 1.2]} px={[180, 240]} draw={(c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c8102e"; c.lineWidth = 5; for (let i = 0; i < 24; i++) { const x = 18 + (i % 6) * 26, y = 30 + Math.floor(i / 6) * 48; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y + 30); c.moveTo(x + 16, y); c.lineTo(x, y + 30); c.stroke(); } c.strokeStyle = INK8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    {/* cell bars at the back right with the guard strolling past, unaware */}
    <Person p={[2.5, 0, -4.4]} h={h} look={guard} f={f} pose={{ mood: "smile", walk: 2.4, speed: 0.6, flip: true, lightDir: 1, armR: [0.17, 0.52] }} />
    <FaceGroup p={[2.5, 0, -4.4]}><Mug p={hand(h, [-0.17, 0.52], 0, false, 0.15).map((v, i) => (i === 0 ? v - 0.12 : v)) as V3} s={0.9} color="#ffffff" /></FaceGroup>
    <FgBars p={[2.2, 0, -3.15]} w={2.4} h={4.4} n={8} r={0.05} color="#7a8296" />
    {/* the hole: light from below lights the digger (lightDir 0 = from the front/under) */}
    <FloorHole p={[0.75, 0.01, 1.0]} r={0.95} t={t} />
    <Person p={P} h={h} look={prisoner} f={f} pose={{ mood: "smirk", lookX: 0.6, lightDir: 1, armR: hr, armL: hl }} />
    <FaceGroup p={P}><Shovel p={[A[0] + ux * 0.35, A[1] + uy * 0.35, 0.25]} rot={[0, 0, Math.atan2(uy, ux) - Math.PI / 2]} L={2.4} /><HandGrip h={h} tgt={hl} dz={0.36} /><HandGrip h={h} tgt={hr} dz={0.36} /></FaceGroup>
    {[[1.9, 1.6], [1.6, 2.1], [-0.2, 1.9]].map(([x, z], i) => <Ball key={i} p={[x, 0.1, z]} r={0.32 - i * 0.07} s={[1.5, 0.55, 1.2]} color="#9a6a3a" ink={0.03} />)}
    <Embers t={t} c={[0.75, 0.2, 1.0]} area={[1.4, 3, 1.4]} n={12} rgb="255,214,140" r={0.05} />
  </>);
};

export const StyleV8: React.FC = () => {
  setPuppetStyle("v8"); const f = useCurrentFrame();
  if (f === 0) return <Shot bg="#e9d2b4" cap="warm light" mood="officeWarm" t={0}><Shot0 t={0} f={41} /></Shot>;
  if (f === 1) return <Shot bg="#3d4a63" cap="zero days" mood="stormRain" t={1.2} flash={0.22}><Shot1 t={1.2} f={57} /></Shot>;
  if (f === 2) return <Shot bg="#ffb46a" cap="underground" mood="golden" t={0}><Shot2 t={0} f={23} /></Shot>;
  return <Shot bg="#141a46" cap="dig" mood="nightMoon" t={0.6}><Shot3 t={0.6} f={31} /></Shot>;
};

/* ------------------------------ PropSheetV8: render check for the in-world devices (0 security desk HUDs, 1 vault + impact) ------------------------------ */
export const PropSheetV8: React.FC = () => {
  setPuppetStyle("v8"); const f = useCurrentFrame(), t = 1.1;
  if (f === 0) return (<Shot bg="#1c2440" cap="CAM 24" mood="nightMoon" t={t}>
    <Cam t={t} keys={[{ t: 0, pos: [0, 3.1, 7.2], look: [0, 2.7, 0], fov: 50 }]} /><MoodLights mood="nightMoon" />
    <Surface p={[0, 4.5, -1.2]} s={[12, 9]} kind="tile" a="#3a4a6a" b="#34445f" unit={1.2} /><Surface p={[0, 0, 1]} s={[12, 8]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#2a2f40" b="#262a3a" unit={1.4} />
    <MonitorHUD p={[0, 4.6, -1]} s={[3.2, 1.8]} t={t} kind="cctv" label="CAM 24 · CELL BLOCK C" frame="tv" stand={false} feed={(c, W, H, tt) => { c.fillStyle = "#4a5250"; c.fillRect(0, 0, W, H); c.fillStyle = "#3a403e"; c.fillRect(0, H * 0.62, W, H * 0.38); feedPuppet(c, prisoner, { t: tt * 30, stance: "prone", mood: "focus", walk: tt * 3, speed: 1 }, W * 0.42, H * 0.86, H * 0.55); c.fillStyle = "#ffcc66"; c.beginPath(); c.arc(W * 0.6, H * 0.8, 10, 0, 7); c.fill(); }} />
    <MonitorHUD p={[-1.7, 2.35, -0.6]} s={[1.6, 0.9]} t={t} kind="rec" frame="monitor" rot={[0, 0.25, 0]} />
    <MonitorHUD p={[1.7, 2.35, -0.6]} s={[1.6, 0.9]} t={t} kind="xray" alert="CURRENCY 97%" frame="monitor" rot={[0, -0.25, 0]} />
    <Box p={[0, 0.55, 0.6]} s={[5.5, 0.2, 1.6]} color="#3a3d4a" line={3} /><Box p={[0, 0.25, 0.6]} s={[5.3, 0.5, 1.4]} color="#2b2d36" line={3} />
    <Person p={[0.2, 0, 1.9]} h={PERSON_H} look={guard} f={20} pose={{ stance: "sit", seat: seatFrac(0.9), mood: "deadpan", eyeFx: "spiral", lightDir: 0, armR: [0.15, 0.36], armL: [-0.15, 0.36] }} />
  </Shot>);
  return (<Shot bg="#2a1a10" cap="vault" mood="dramatic" t={t}>
    <Cam t={t} keys={[{ t: 0, pos: [1.2, 3.0, 9.5], look: [0, 2.3, 0], fov: 50 }]} impacts={[[t - 0.05, 0.02]]} /><MoodLights mood="dramatic" />
    <Surface p={[0, 4.5, -2.2]} s={[14, 9]} kind="marble" a="#3a2a2a" b="#46302c" unit={1.6} /><Surface p={[0, 0, 1]} s={[14, 10]} rot={[-Math.PI / 2, 0, 0]} kind="marble" a="#d9c9a8" b="#cbb894" unit={2} />
    <VaultDoor p={[0, 2.9, -2.0]} r={2.2} open={0.35} wheel={0.6} />
    <LightShafts mood="dramatic" p={[-2.5, 7, -1]} t={t} n={2} len={8} />
    <ImpactCrack p={[1.3, 0, 1.2]} t={t} t0={t - 0.35} r={1.5} />
    <Shockwave p={[1.3, 0, 1.2]} t={t} t0={t - 0.18} r={3.2} />
    <Box p={[1.3, 0.55, 1.2]} s={[1.1, 1.1, 1.0]} rot={[0.1, 0.4, 0.05]} color="#5a6070" line={4} />
    <Person p={[-1.6, 0, 1.6]} h={PERSON_H} look={prisoner} f={14} pose={{ mood: "shock", arms: "head", sweat: 0.9, lightDir: -1 }} />
  </Shot>);
};
