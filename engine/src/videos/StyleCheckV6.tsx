// v6 style checks: (1) PuppetLineup = every mood/outfit/hair/hat on one sheet (2D), (2) StyleV6 = 3 reference-comparison stills in 3D.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface, INK } from "../style/toon";
import { Look, Mood, drawPuppet } from "../style/puppet";
import { Person, Lights, Desk, Grade, V3, PERSON_H, DOOR_H, DESK_H, charHeight, frameChar } from "../style/kit";
import { WallDoor, Plant, Shelf, Frame, Monitor } from "../style/props";
import { Cam, FaceGroup, hand, Mug, StreetLamp, Bin } from "../style/extra";
import { SPlane, GlowS, Cloud, Tree, Wrench, DeskLamp, Bike, HandGrip, Loaf } from "../style/extra2";

/* ------------------------------ 2D lineup ------------------------------ */
const L: [Look, Mood, boolean?][] = [
  [{ skin: "", body: "#e5483f", outfit: "vest", shirt: "#f4efe2", pattern: "plaid", patternColor: "#7a1a10", hat: "#8a5a32", hatStyle: "brim", hair: "short", hairColor: "#3b2416" }, "smirk"],
  [{ skin: "", body: "#2f4f8f", outfit: "uniform", hat: "#1d2f66", hatStyle: "cap", hatBand: "#1b1b2a", mustache: "#3b2416", hair: "short" }, "deadpan"],
  [{ skin: "", body: "#b02a4a", outfit: "tunic", hair: "messy", hairColor: "#6b3f22", hat: "#f4efe2", hatStyle: "headband" }, "focus"],
  [{ skin: "", body: "#2d3142", outfit: "suit", tie: "#e5233a", hair: "swept", hairColor: "#1b1b2a" }, "grin"],
  [{ skin: "", body: "#f4f6fb", outfit: "labcoat", shirt: "#7a54d6", hair: "pony", hairColor: "#c4652a", lashes: true, glasses: true, badge: "#2fd46a" }, "shock"],
  [{ skin: "", body: "#22a867", outfit: "hoodie", hair: "long", hairColor: "#1a1010", lashes: true }, "laugh"],
  [{ skin: "", body: "#ffc23a", outfit: "shirt", hat: "#ffd23a", hatStyle: "hardhat", belt: "#5a3420" }, "angry"],
  [{ skin: "", body: "#7c4dff", outfit: "blazer", shirt: "#fff", hair: "bob", hairColor: "#2a1a12", lashes: true }, "worry"],
  [{ skin: "", body: "#3fbfae", outfit: "scrubs", hat: "#3fbfae", hatStyle: "dome", mask: "#bfe6ff" }, "gulp"],
  [{ skin: "", body: "#1b1b2a", outfit: "leather", hair: "grey" }, "sad"],
  [{ skin: "", body: "#ff7a29", outfit: "shirt", pattern: "stripes", patternColor: "#fff", hair: "none", headset: "#ff4fa0" }, "smile", true],
  [{ skin: "", body: "#ff4fa0", outfit: "blazer", shirt: "#ffe0a0", hair: "long", hairColor: "#c47a2a", lashes: true, glasses: true }, "smile", true],
];
export const PuppetLineup: React.FC = () => {
  const f = useCurrentFrame(); const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const cv = ref.current!; const g = cv.getContext("2d")!; g.fillStyle = "#cfe3f5"; g.fillRect(0, 0, 1440, 1280);
    const tile = document.createElement("canvas"); tile.width = 320; tile.height = 480; const tg = tile.getContext("2d")!;
    L.forEach(([look, mood, talk], i) => { drawPuppet(tg, 320, 480, look, { t: f * 7 + i * 13, mood, talking: talk, lookX: i % 3 === 0 ? 0.6 : 0, armR: i === 0 ? [0.22, 0.55] : undefined, arms: i === 4 ? "head" : i === 6 ? "chest" : undefined }); const x = (i % 6) * 240, y = Math.floor(i / 6) * 640;
      g.drawImage(tile, x - 40, y + 60, 320, 480); g.fillStyle = INK; g.font = "800 26px Inter, Arial"; g.textAlign = "center"; g.fillText(mood + (talk ? " · talking" : ""), x + 120, y + 590); });
  });
  return <AbsoluteFill style={{ background: "#cfe3f5" }}><canvas ref={ref} width={1440} height={1280} style={{ width: 1440, height: 1280 }} /></AbsoluteFill>;
};

/* ------------------------------ 3D comparison stills ------------------------------ */
const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const sign = (txt: string, bg: string, fg: string, size: number) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, W / 2, H / 2 + 3); };
const Cap: React.FC<{ text: string }> = ({ text }) => <div style={{ position: "absolute", left: 30, right: 30, top: 880, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{text}</div>;
const Shot: React.FC<{ bg: string; children: React.ReactNode; cap: string }> = ({ bg, children, cap }) => (
  <AbsoluteFill style={{ background: bg, filter: "saturate(1.32) contrast(1.07) brightness(1.02)" }}>
    <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}><color attach="background" args={[bg]} />{children}</ThreeCanvas>
    <Grade t={0} shaft={false} /><Cap text={cap} />
  </AbsoluteFill>
);

// A) hero medium shot holding a prop: builder with a giant wrench on a sunny street
const builder: Look = { skin: "", body: "#ff7a29", outfit: "vest", shirt: "#f4efe2", pattern: "stripes", patternColor: "#fff6a0", belt: "#5a3420", hat: "#ffd23a", hatStyle: "hardhat", hair: "short", hairColor: "#3b2416" };
const ShotA: React.FC<{ t: number }> = ({ t }) => {
  const P: V3 = [0, 0, 0], h = PERSON_H, fr = frameChar(P, h, 50, 0.72, 0.32, 0.55);
  const hl: [number, number] = [-0.07, 0.4], hr: [number, number] = [0.13, 0.54]; // lower hand left, upper hand right -> wrench rises up-right beside the head
  const a = hand(h, hl, 0, false, 0.2), b = hand(h, hr, 0, false, 0.2), ang = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: fr.pos, look: [fr.look[0] + 0.25, fr.look[1] + 0.15, fr.look[2]], fov: fr.fov }]} />
    <Lights warm="#fff0d0" />
    <SPlane k="skyA" p={[0, 16, -50]} s={[140, 50]} px={[32, 256]} draw={grad("#3f8fff", "#8fcaff", "#e8f4ff")} />
    <Cloud p={[-6, 11, -30]} s={1.4} /><Cloud p={[8, 13, -36]} s={1.8} />
    <Surface p={[0, 0, -10]} s={[60, 50]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#d9b88a" b="#cfae80" unit={2.2} />
    {[[-7.5, "#a8583a", 7], [-2, "#c0784a", 8.5], [3.6, "#8a5a8a", 6.5], [9, "#4a8ab0", 8]].map(([x, col, hh], i) => <group key={i} position={[x as number, 0, -9]}>
      <Box p={[0, (hh as number) / 2, 0]} s={[5.2, hh as number, 4]} color={col as string} /><Surface p={[0, (hh as number) / 2, 2.01]} s={[5.2, hh as number]} kind="brick" a={col as string} b="#00000022" unit={1.0} />
      <Box p={[0, 1.6, 2.06]} s={[1.6, 3.2, 0.1]} color="#4a2a18" line={3} /><Box p={[0, 3.6, 2.4]} s={[5.4, 0.15, 1.0]} rot={[0.25, 0, 0]} color="#fffaf0" line={3} />
      {[-1.6, 1.6].map((dx) => <Box key={dx} p={[dx, 4.8, 2.06]} s={[1.0, 1.2, 0.08]} color="#9fd4ff" line={3} />)}</group>)}
    <Tree p={[-4.5, 0, -5]} s={1.2} /><StreetLamp p={[2.8, 0, -4]} on={0} /><Bin p={[-2.8, 0, -3]} /><Bike p={[4.2, 0, -5.5]} yaw={0.3} />
    {[[-2.2, -1.5], [2.0, -2.2], [2.6, -1.4]].map(([x, z], i) => <Box key={i} p={[x, 0.45, z]} s={[0.9, 0.9, 0.9]} rot={[0, i * 0.4, 0]} color="#c0843a" />)}
    <Cyl p={[-1.6, 0.6, -2.6]} rt={0.5} h={1.2} color="#8a4a28" />
    <Person p={P} h={h} look={builder} f={4} pose={{ mood: "smirk", armR: hr, armL: hl, lookX: 0.5 }} />
    <FaceGroup p={P}><group position={[a[0], a[1], 0.2]} rotation={[0, 0, ang]}><Wrench p={[0, -0.22, 0]} L={2.3} /></group><HandGrip h={h} tgt={hl} dz={0.3} /><HandGrip h={h} tgt={hr} dz={0.3} /></FaceGroup>
  </>);
};

// B) standing next to a doorway: baker by the shop entrance (character = 80 % of the 4.2 door)
const baker: Look = { skin: "", body: "#f4efe2", outfit: "shirt", belt: "#c0843a", hat: "#ffffff", hatStyle: "chef", mustache: "#5a3420", hair: "short", hairColor: "#5a3420" };
const ShotB: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const P: V3 = [-0.55, 0, 0.35], h = PERSON_H, fr = frameChar(P, h, 50, 0.6, 0.18, 0.62);
  const DX = 1.55, DW = 2.0;
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [1.35, 2.9, 7.0], look: [0.2, 2.55, -0.4], fov: 50 }]} />
    <Lights warm="#fff2d8" />
    <SPlane k="skyB" p={[0, 16, -40]} s={[140, 50]} px={[32, 256]} draw={grad("#5aa8ff", "#cfeaff")} />
    <Surface p={[0, 0, 0]} s={[40, 30]} rot={[-Math.PI / 2, 0, 0]} kind="tile" a="#c9c2b6" b="#bdb5a8" unit={1.2} />
    <WallDoor z={-0.6} W={16} kind="brick" a="#e0a86a" b="#d49a5c" door={{ x: DX, w: DW, h: DOOR_H }} base="#7a4a2a" />
    {/* shop interior seen through the real opening */}
    <Box p={[DX, 2.3, -3.2]} s={[4, 4.6, 0.2]} color="#7a4a2a" /><Surface p={[DX, 0.01, -1.9]} s={[4, 2.6]} rot={[-Math.PI / 2, 0, 0]} kind="plank" a="#b06a3a" b="#a05e32" unit={1.0} />
    {[0.9, 1.9, 2.9].map((y, r) => <React.Fragment key={r}><Box p={[DX, y, -2.85]} s={[2.4, 0.08, 0.6]} color="#8a5a32" line={2} />{[-0.7, 0, 0.7].map((x) => <Loaf key={x} p={[DX + x, y + 0.14, -2.8]} rot={[0, 0, 0.05 * r]} L={0.62} />)}</React.Fragment>)}
    <Box p={[DX, 1.6, -2.95]} s={[2.5, 3.2, 0.1]} color="#6a3a1e" line={2} />
    <GlowS p={[DX, 3.2, -2.4]} r={1.6} color="rgba(255,220,150,1)" o={0.5} />
    {/* door frame + leaf swung open inward */}
    <Box p={[DX - DW / 2 - 0.12, DOOR_H / 2, -0.5]} s={[0.24, DOOR_H + 0.2, 0.3]} color="#5a2e18" line={3} /><Box p={[DX + DW / 2 + 0.12, DOOR_H / 2, -0.5]} s={[0.24, DOOR_H + 0.2, 0.3]} color="#5a2e18" line={3} /><Box p={[DX, DOOR_H + 0.12, -0.5]} s={[DW + 0.48, 0.24, 0.3]} color="#5a2e18" line={3} />
    <group position={[DX + DW / 2, 0, -0.65]} rotation={[0, 1.25, 0]}><Box p={[-DW / 2, DOOR_H / 2, 0]} s={[DW, DOOR_H, 0.1]} color="#2f8c5a" /><Box p={[-DW * 0.15, DOOR_H / 2, 0.08]} s={[0.1, 0.25, 0.08]} color="#ffc23a" line={2} /><Box p={[-DW / 2, DOOR_H * 0.7, 0.06]} s={[DW * 0.6, 1.0, 0.02]} color="#bfe6ff" line={2} /></group>
    <SPlane k="bakery" p={[0.2, 5.25, -0.45]} s={[3.2, 0.8]} px={[320, 80]} draw={sign("BAKERY", "#fffaf0", "#7a2a1a", 56)} />
    <Box p={[-2.9, 2.0, -0.5]} s={[2.4, 1.8, 0.1]} color="#2b3350" line={3} /><SPlane k="breadwin" p={[-2.9, 2.0, -0.44]} s={[2.2, 1.6]} px={[220, 160]} draw={(c, W, H) => { c.fillStyle = "#ffe3a0"; c.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { c.fillStyle = "#c0843a"; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.ellipse(40 + i * 46, 110, 22, 12, 0, 0, 7); c.fill(); c.stroke(); } c.fillStyle = "#8a4a28"; c.fillRect(0, 128, W, 32); }} />
    <Plant p={[3.3, 0, -0.2]} s={1.1} /><Box p={[-4.2, 0.5, -0.1]} s={[1.0, 1.0, 0.8]} color="#c0843a" />
    <Person p={P} h={h} look={baker} f={f} pose={{ mood: "smile", talking: true, lookX: 0.4, armR: [0.24, 0.5], armL: [-0.17, 0.41] }} />
    <FaceGroup p={P}><Loaf p={hand(h, [0.24, 0.5], 0, false, 0.15).map((v, i) => i === 1 ? v + 0.05 : v) as V3} rot={[0, 0, 0.55]} L={1.25} /><HandGrip h={h} tgt={[0.24, 0.5]} dz={0.32} /></FaceGroup>
  </>);
};

// C) behind a desk: clerk talking, hands on the desk
const clerk: Look = { skin: "", body: "#7c4dff", outfit: "blazer", shirt: "#fff", hair: "long", hairColor: "#3b2416", lashes: true, glasses: true, badge: "#2fd46a" };
const ShotC: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const P: V3 = [0, 0, -0.75], h = PERSON_H, ch = charHeight(h);
  const onDesk = DESK_H / h + 0.004;
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0.9, 2.75, 4.1], look: [0.05, 2.15, -0.7], fov: 50 }]} />
    <Lights warm="#fff0dc" />
    <Surface p={[0, 0, -2]} s={[16, 14]} rot={[-Math.PI / 2, 0, 0]} kind="plank" a="#8a5a3a" b="#7e5034" unit={1.6} />
    <Surface p={[0, 4, -3.2]} s={[16, 8]} kind="wood" a="#cfe0ea" b="#c4d6e2" unit={1.4} />
    <Box p={[2.6, 3.6, -3.1]} s={[2.4, 2.6, 0.1]} color="#2b3350" line={3} /><SPlane k="winC" p={[2.6, 3.6, -3.04]} s={[2.2, 2.4]} px={[220, 240]} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5aa8ff"); g.addColorStop(1, "#d8f0ff"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.75)"; for (let y = 10; y < H; y += 26) c.fillRect(0, y, W, 9); }} />
    <Shelf p={[-2.4, 0, -2.9]} w={2.6} rows={4} seed={7} wood="#5a3a2a" /><Frame p={[0.4, 4.4, -3.15]} s={[1.3, 0.95]} art={1} /><Plant p={[3.9, 0, -2.4]} s={1.2} />
    <Person p={P} h={h} look={clerk} f={f} pose={{ mood: "smile", talking: true, lookX: 0.25, armR: [0.2, onDesk], armL: [-0.21, onDesk] }} />
    <Desk p={[0, 0, 0]} w={3.8} d={1.5} top="#c0843a" leg="#8a5a32" />
    <Box p={[0, DESK_H / 2 - 0.05, 0.7]} s={[3.6, DESK_H - 0.2, 0.08]} color="#8a5a32" line={3} />
    <DeskLamp p={[-1.45, DESK_H, -0.25]} /><Monitor p={[1.25, DESK_H, -0.35]} rot={[0, -0.35, 0]} s={0.85} screen="#1d4fa0" />
    <Mug p={[0.95, DESK_H + 0.18, 0.25]} s={1.1} color="#ffc23a" />
    {[0, 1, 2].map((i) => <Box key={i} p={[-0.55 + i * 0.05, DESK_H + 0.02 + i * 0.02, 0.25]} s={[0.8, 0.02, 0.6]} rot={[0, 0.1 * i, 0]} color="#fffaf0" line={1} />)}
    <group position={[0.3, DESK_H, 0.55]}><Box p={[0, 0.1, 0]} s={[0.9, 0.2, 0.08]} rot={[-0.3, 0, 0]} color="#1b1b2a" line={2} /><SPlane k="nameC" p={[0, 0.1, 0.05]} rot={[-0.3, 0, 0]} s={[0.84, 0.16]} px={[168, 32]} draw={sign("FRONT DESK", "#ffc23a", INK, 20)} /></group>
    {void ch}
  </>);
};

export const StyleV6: React.FC = () => {
  const f = useCurrentFrame();
  if (f === 0) return <Shot bg="#8fcaff" cap="fixed">{<ShotA t={0} />}</Shot>;
  if (f === 1) return <Shot bg="#cfeaff" cap="fresh">{<ShotB t={0} f={37} />}</Shot>;
  return <Shot bg="#cfe0ea" cap="signed">{<ShotC t={0} f={52} />}</Shot>;
};
