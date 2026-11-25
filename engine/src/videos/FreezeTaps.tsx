// "He left every tap dripping before a deadly freeze" — 13 scenes, 9:16 720x1280 30fps, 68.77 s voiceover (trimmed).
// S1  kitchen island macro: drip falls from the faucet while frost grows over the window -> pull back to the hero (hook).
// S2  night street wide: both houses in the snow; "didn't flood" -> the neighbour's windows fill with water (flash-forward tease).
// S3  thermometer macro on the porch plunges below 0 °F -> pan to the front window, the hero walks past inside.
// S4a dollhouse cut-away: hero walks into the kitchen and reaches for the tap (push toward the sink).
// S4b cut-away macro of the tap: hand turns the cross handle a quarter turn, stem rises, washer lifts off the seat, water fills the spout, steady drip.
// S4c dollhouse: both taps dripping, he walks to bed and flops in (truck right).
// S5  between the houses: hero at his sink -> camera turns to the neighbour's frosty window, he bursts out laughing.
// S6  low angle: neighbour leans out of his open window yelling, waves his water bill -> tilt down to the hero's icy spigot.
// S7a first-person POV: neighbour cranks his faucet shut (stream thins to nothing) -> whip to the door, deadbolt + chain.
// S7b neighbour sitting up in bed, smug, taps his temple under a "CERTIFIED GENIUS" frame, clicks the lamp off.
// S8  hero asleep (night time-lapse: moon arcs, clock spins, Zzz) -> dolly to the bathroom drip.
// S9  3:00 AM wall clock -> neighbour's living room: wall cracks (impact), pipe bursts, water jet floods the room, he runs in.
// S10 sunrise: neighbour's house = ice block with the roof shoved off; crane to top-down "swimming pool" -> down to the hero's shiny spigot.
// S11 explainer: giant cut-open pipe through the house wall; ice plug forms outdoors, squeezes trapped water against the
//     closed faucet, gauge into the red, the pipe bursts INDOORS (shockwave).   S12a same model, tap dripping = escape route.
// S12b neighbour shivering with his "saved 3¢" water bill -> crane out over both houses.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, Surface } from "../style/toon";
import { Look, setPuppetStyle, INK8 } from "../style/puppet";
import { Person, V3, PERSON_H, seg, lerp, clamp, MoodLights, MoodGrade, MoodSky, MOODS, moodTint, MoodName, seatFrac, LightShafts } from "../style/kit";
import { Plant, Frame, Rug, Shelf } from "../style/props";
import { Cam, Key, camAt, FaceGroup, hand, Mug, StreetLamp, ImpactCrack, Shockwave, Callout, GlassPane, Arrow3D, CutawayBlock } from "../style/extra";
import { SPlane, GlowS, HandGrip, ClockFace, Poof } from "../style/extra2";
import { ValveCutaway, valveGrip, valveLift, VALVE, Snow, GableHouse9, Icicles, Stick, FPArm, Faucet, spoutTip, Drip, Stream, Thermometer, WaterBox, IceBlock, PressureGauge, CutPipe, WaterJet, PineTree, Snowman, Mailbox, PicketFence, SnowCar, Counter, Bed, Nightstand, Sofa, Bathtub, Toilet, PedestalSink, Wardrobe, Fridge, TVSet, Spigot, HoleWall, wTex } from "../style/winter";
import { Captions } from "../Main";
import { BrandFonts } from "../style/logos";

const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI, h = PERSON_H;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";

/* ---------- scene wrapper: 5 transitions + v8 mood grade + optional room dimming ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; mood?: MoodName; flashAt?: number[]; dim?: (t: number) => number; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, mood, flashAt, dim, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} mood={mood} flashAt={flashAt} dim={dim} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; mood?: MoodName; flashAt?: number[]; dim?: (t: number) => number; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, mood, flashAt = [], dim, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  const fl = flashAt.reduce((m, ft) => Math.max(m, t >= ft ? Math.exp(-(t - ft) * 9) : 0), 0);
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 260 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {mood ? <MoodGrade mood={mood} t={t} flash={fl} /> : null}
      {dim ? <AbsoluteFill style={{ background: "rgb(8,12,40)", opacity: dim(t) }} /> : null}
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- cast ---------- */
const hero: Look = { skin: "", body: "#2f9a6a", outfit: "sweater", neck: "crew", shirt: "#f4efe2", hair: "short", hairColor: "#4a2c1a", glasses: "round" };
const nbr: Look = { skin: "", body: "#d8483a", outfit: "shirt", pattern: "plaid", patternColor: "#8a1a1a", torso: "bean", hair: "swept", hairColor: "#d9a441", mustache: "#b07a2a", belt: "#3a2418" };

/* ---------- helpers ---------- */
const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK8; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
// piecewise walk track: [time, position] keys, trapezoid speed profile per segment; returns position + walk phase (= distance * WALK) + stride
const track = (t: number, keys: [number, V3][]) => {
  let dist = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (t < t0) return { p: a, ph: dist * WALK, sp: 0 };
    if (t <= t1) { const u = (t - t0) / (t1 - t0), ac = 0.2, n = 2 * ac * (1 - ac); const e = u < ac ? u * u / n : u > 1 - ac ? 1 - (1 - u) * (1 - u) / n : (u - ac / 2) / (1 - ac); const de = u < ac ? 2 * u / n : u > 1 - ac ? 2 * (1 - u) / n : 1 / (1 - ac);
      const v = L / (t1 - t0) * de; return { p: [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)] as V3, ph: (dist + L * e) * WALK, sp: L > 0.01 ? clamp(v / 2.2, 0, 1) : 0 }; }
    dist += L;
  }
  return { p: keys[keys.length - 1][1], ph: dist * WALK, sp: 0 };
};
// jump-back reaction (anticipation squash -> hop -> landing squash)
const jumpBack = (t: number, j0: number, jd = 0.36, hgt = 0.45) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0, Easing.linear) : t < j0 + jd ? 0.12 : -0.2 * land; return { air, sq, jt: Easing.out(Easing.quad)(jt) }; };
const kf = (t: number, ks: [number, number][]) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [a, va] = ks[i], [b, vb] = ks[i + 1]; if (t <= b) { const u = (t - a) / (b - a); return lerp(va, vb, u * u * (3 - 2 * u)); } } return ks[ks.length - 1][1]; };
const starsTex = (c: CanvasRenderingContext2D, W: number, H: number) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 160; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 6271) % 991) / 991 * H * 0.8, r = 0.8 + (i % 4) * 0.6; c.fillStyle = `rgba(255,255,240,${0.45 + (i % 5) * 0.11})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } };
const snowGround = () => wTex("snowground9", [512, 512], (c, W, H) => { c.fillStyle = "#eef4ff"; c.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 6271) % 991) / 991 * H, r = 20 + (i % 6) * 14; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(160,185,230,.22)"); g.addColorStop(1, "rgba(160,185,230,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } c.fillStyle = "rgba(255,255,255,.95)"; for (let i = 0; i < 160; i++) c.fillRect(((i * 3571) % 997) / 997 * W, ((i * 2797) % 991) / 991 * H, 2, 2); }, true);
const SnowGround: React.FC<{ p?: V3; s?: [number, number]; rep?: number }> = ({ p = [0, 0, 0], s = [140, 140], rep = 14 }) => { const tx = React.useMemo(() => { const x = snowGround().clone(); x.needsUpdate = true; x.repeat.set(rep, rep); return x; }, [rep]); return <mesh position={p} rotation={[-PI / 2, 0, 0]}><planeGeometry args={s} /><meshBasicMaterial map={tx} /></mesh>; };
const frostEdge = () => wTex("frostedge9", [256, 256], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 420; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 6271) % 991) / 991 * H, e = Math.min(x, W - x, y, H - y) / (W * 0.5); if (((i * 37) % 100) / 100 < e * 1.6) continue; const L = 8 + (i % 5) * 4; c.strokeStyle = `rgba(240,250,255,${0.85 - e})`; c.lineWidth = 2; for (let k = 0; k < 6; k++) { const a = k * PI / 3 + i * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); } } const g = c.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.72); g.addColorStop(0, "rgba(230,245,255,0)"); g.addColorStop(1, "rgba(230,245,255,.75)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
// frost layer on a glass pane: k 0..1 (grows inward by scaling the opacity + a second denser layer)
const Frost: React.FC<{ p: V3; s: [number, number]; k: number; rot?: V3 }> = ({ p, s, k, rot }) => k <= 0.01 ? null : (<group position={p} rotation={rot}>
  <mesh><planeGeometry args={s} /><meshBasicMaterial map={frostEdge()} transparent opacity={clamp(k * 1.3)} depthWrite={false} /></mesh>
  {k > 0.5 ? <mesh position={[0, 0, 0.005]} scale={[0.75, 0.75, 1]}><planeGeometry args={s} /><meshBasicMaterial map={frostEdge()} transparent opacity={clamp((k - 0.5) * 2)} depthWrite={false} /></mesh> : null}
</group>);
// rising "Z z z"
const Zzz: React.FC<{ p: V3; t: number; t0: number; s?: number }> = ({ p, t, t0, s = 1 }) => { if (t < t0) return null; return <>{[0, 1, 2].map((i) => { const u = ((t - t0) * 0.55 + i / 3) % 1; return <SPlane key={i} k={"zz"} p={[p[0] + Math.sin(u * 5 + i) * 0.15 + u * 0.5 * s, p[1] + u * 1.4 * s, p[2]]} s={[0.42 * s * (0.6 + u * 0.6), 0.42 * s * (0.6 + u * 0.6)]} px={[96, 96]} face o={Math.sin(u * PI)} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.font = "900 84px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 12; c.strokeStyle = INK8; c.strokeText("Z", W / 2, H / 2); c.fillStyle = "#bcd4ff"; c.fillText("Z", W / 2, H / 2); }} />; })}</>; };
// breath vapour puffs from a mouth position (cold air), every `per` seconds
const Breath: React.FC<{ p: V3; t: number; on?: boolean; dir?: number; per?: number }> = ({ p, t, on = true, dir = -1, per = 0.55 }) => !on ? null : <>{[0, 1, 2].map((i) => { const u = ((t / per) + i / 3) % 1; return <GlowS key={i} p={[p[0] + dir * u * 0.7, p[1] + u * 0.35, p[2] + u * 0.1]} r={0.18 + u * 0.35} color="rgba(235,245,255,1)" o={0.55 * (1 - u)} />; })}</>;
// water bill paper (held prop)
const billDraw = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f6bff"; c.fillRect(0, 0, W, 54); c.fillStyle = "#fff"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText("WATER BILL", W / 2, 39); c.fillStyle = INK8; c.font = "700 20px Inter, Arial"; ["Usage ........ low", "Leaks ........ 0", "Pipes ........ ???"].forEach((l, i) => c.fillText(l, W / 2, 92 + i * 30)); c.save(); c.translate(W / 2, H * 0.74); c.rotate(-0.12); c.strokeStyle = "#1f9a4a"; c.lineWidth = 7; c.strokeRect(-110, -38, 220, 76); c.fillStyle = "#1f9a4a"; c.font = "900 40px Inter, Arial"; c.textBaseline = "middle"; c.fillText("SAVED 3¢", 0, 2); c.restore(); c.strokeStyle = INK8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); };

/* =====================================================================================================
   SET A: the street (two gable houses, gap between them), night or frozen sunrise
   ===================================================================================================== */
const HX = -5.5, NX = 5.5, HW = 7, HD = 7, HH = 5.2, RH = 2.8;
const heroHoles = { front: [{ x: -1.8, y: 0, w: 1.8, h: 4.0 }, { x: 1.5, y: 1.7, w: 2.2, h: 1.9 }], right: [{ x: -0.8, y: 1.7, w: 2.4, h: 2.0 }], left: [{ x: 0, y: 1.7, w: 2.0, h: 1.9 }] };
const nbrHoles = { front: [{ x: 1.8, y: 0, w: 1.8, h: 4.0 }, { x: -1.5, y: 1.7, w: 2.2, h: 1.9 }], left: [{ x: 0.8, y: 1.7, w: 2.4, h: 2.0 }], right: [{ x: 0, y: 1.7, w: 2.0, h: 1.9 }] };
// window dressing on an outer wall face: c = bottom-centre of the hole on the outer face, yaw = outward direction
const roomFill = (warm: string, wall: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createRadialGradient(W * 0.5, H * 0.3, 10, W * 0.5, H * 0.4, W * 0.8); g.addColorStop(0, warm); g.addColorStop(1, wall); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(60,20,10,.35)"; c.fillRect(W * 0.62, H * 0.35, W * 0.24, H * 0.3); c.fillStyle = "rgba(255,240,190,.9)"; c.beginPath(); c.moveTo(W * 0.18, H * 0.3); c.lineTo(W * 0.3, H * 0.3); c.lineTo(W * 0.34, H * 0.46); c.lineTo(W * 0.14, H * 0.46); c.closePath(); c.fill(); c.fillStyle = "rgba(40,20,10,.5)"; c.fillRect(W * 0.235, H * 0.46, W * 0.03, H * 0.54); };
const Win: React.FC<{ c: V3; yaw: number; w: number; h: number; t: number; fill?: boolean; warm?: string; wall?: string; water?: number; ice?: boolean; sash?: number; frost?: number; glass?: boolean; glow?: number; trim?: string; snowSill?: boolean; single?: boolean; casement?: number }> = ({ c, yaw, w, h: wh, t, fill = true, warm = "#ffd890", wall = "#c0703a", water = 0, ice, sash = 0, frost = 0.35, glass = true, glow = 1, trim = "#f4efe6", snowSill = true, single, casement = 0 }) => (
  <group position={c} rotation={[0, yaw, 0]}>
    <Box p={[0, wh + 0.1, 0.06]} s={[w + 0.45, 0.2, 0.2]} color={trim} line={3} />
    {[-1, 1].map((s) => <Box key={s} p={[s * (w / 2 + 0.1), wh / 2, 0.06]} s={[0.2, wh, 0.2]} color={trim} line={3} />)}
    <Box p={[0, -0.06, 0.16]} s={[w + 0.55, 0.14, 0.42]} color={trim} line={3} />
    {snowSill ? <Box p={[0, 0.04, 0.17]} s={[w + 0.45, 0.08, 0.36]} color="#f8fbff" line={2} /> : null}
    {glass && single ? <group position={[-w / 2, 0, -0.04]} rotation={[0, -casement * 1.45, 0]}><group position={[w / 2, wh / 2, 0]}>
      <GlassPane p={[0, 0, 0]} s={[w, wh]} t={t} tint="rgba(170,210,255,.10)" frame={trim} /><Frost p={[0, 0, 0.02]} s={[w, wh]} k={frost * (1 - casement * 0.6)} /></group></group> : null}
    {glass && !single ? <>
      <GlassPane p={[0, wh * 0.75, -0.1]} s={[w, wh / 2]} t={t} tint="rgba(170,210,255,.10)" />
      <group position={[0, Math.min(wh / 2, sash * wh / 2), 0]}><GlassPane p={[0, wh / 4, -0.03]} s={[w, wh / 2]} t={t} tint="rgba(170,210,255,.10)" /><Box p={[0, wh / 2 - 0.03, -0.03]} s={[w, 0.08, 0.08]} color={trim} line={2} /><Box p={[0, 0.04, -0.03]} s={[w, 0.08, 0.08]} color={trim} line={2} /></group>
      <Box p={[0, wh / 2, -0.12]} s={[0.07, wh, 0.06]} color={trim} line={2} />
      <Frost p={[0, wh / 2, -0.01]} s={[w, wh]} k={frost} />
    </> : null}
    {fill ? <SPlane k={"wfill" + warm + wall} p={[0, wh / 2, -0.75]} s={[w + 0.3, wh + 0.2]} px={[128, 128]} draw={roomFill(warm, wall)} /> : null}
    {water > 0 ? <><mesh position={[0, wh * water / 2, -0.2]}><planeGeometry args={[w + 0.3, wh * water]} /><meshBasicMaterial color="#1f6fe0" transparent opacity={0.95} /></mesh><mesh position={[0, wh * water - 0.03 + Math.sin(t * 6) * 0.03, -0.19]}><planeGeometry args={[w + 0.3, 0.09]} /><meshBasicMaterial color="#bfe8ff" /></mesh>{[0, 1, 2, 3].map((i) => { const u = (t * 0.9 + i * 0.27) % 1; return <Ball key={i} p={[-w / 3 + i * w / 4.5, wh * water * u, -0.16]} r={0.05 + (i % 2) * 0.03} color="#dff4ff" ink={0.01} />; })}</> : null}
    {ice ? <><mesh position={[0, wh / 2, -0.3]}><planeGeometry args={[w + 0.3, wh + 0.2]} /><meshBasicMaterial color="#bfe6fb" /></mesh><Icicles p={[0, -0.12, 0.3]} len={w} n={9} maxL={0.8} /></> : null}
    {glow > 0 && fill ? <GlowS p={[0, wh / 2, 0.4]} r={wh * 1.1} color="rgba(255,210,140,1)" o={0.32 * glow} /> : null}
  </group>
);
const DoorLeaf: React.FC<{ c: V3; yaw?: number; color: string; open?: number; wreath?: boolean }> = ({ c, yaw = 0, color, open = 0, wreath = true }) => (
  <group position={c} rotation={[0, yaw, 0]}>
    <group position={[-0.9, 0, -0.05]} rotation={[0, -open * 1.3, 0]}><Box p={[0.9, 2.0, 0]} s={[1.78, 4.0, 0.12]} color={color} line={3} />
      {[[0.5, 2.9], [1.3, 2.9], [0.5, 1.1], [1.3, 1.1]].map(([x, y], i) => <Box key={i} p={[x, y, 0.07]} s={[0.6, 1.2, 0.03]} color={color} line={2} />)}
      <Ball p={[1.55, 2.0, 0.12]} r={0.08} color="#e0b04a" ink={0.02} />
      {wreath ? <mesh position={[0.9, 3.1, 0.12]}><torusGeometry args={[0.36, 0.11, 8, 20]} /><meshToonMaterial color="#2e7a52" /></mesh> : null}</group>
    <Box p={[0, 4.12, 0.08]} s={[2.2, 0.24, 0.24]} color="#f4efe6" line={3} />{[-1, 1].map((s) => <Box key={s} p={[s * 1.0, 2.0, 0.08]} s={[0.2, 4.0, 0.24]} color="#f4efe6" line={3} />)}
    <Box p={[0, 0.1, 0.6]} s={[2.4, 0.2, 1.0]} color="#9aa3b5" line={3} />
  </group>
);
type StreetP = { t: number; f: number; M: MoodName; night: boolean; flood?: number; frozen?: boolean; sash?: number; snow?: number; snowC?: V3; snowA?: [number, number, number]; children?: React.ReactNode; hideHeroKitchen?: boolean; heroWinFill?: boolean; nbrWinFill?: boolean; heroFrontFill?: boolean; thermo?: number; thermoFrost?: number; spigotFrost?: number; shine?: number; iceGrow?: number };
const Street: React.FC<StreetP> = ({ t, M, night, flood = 0, frozen, sash = 0, snow = 1, snowC = [0, 0, 4], snowA = [36, 18, 16], children, heroWinFill = true, nbrWinFill = true, heroFrontFill = true, thermo = 20, thermoFrost = 0.3, spigotFrost = 0.6, shine = 0, iceGrow = 1 }) => {
  const winGlow = night ? 1 : 0.25;
  return (<>
    <MoodLights mood={M} />
    <MoodSky mood={M} p={[0, 16, -70]} s={[200, 90]} body={night ? [0.68, 0.72] : [0.3, 0.42]} />
    {night ? <SPlane k="stars9" p={[0, 26, -69]} s={[200, 60]} px={[1024, 300]} draw={starsTex} additive /> : null}
    <SnowGround />
    {/* shovelled paths + street */}
    {[HX - 1.8, NX + 1.8].map((x, i) => <Surface key={i} p={[x, 0.015, 7.5]} s={[1.7, 7.6]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#b9c4d8", M)} b="#000" />)}
    <Surface p={[0, 0.012, 13.5]} s={[90, 4.6]} rot={[-PI / 2, 0, 0]} kind="plain" a={moodTint("#7c8598", M)} b="#000" />
    {/* hero house (blue siding, red door) */}
    <GableHouse9 p={[HX, 0, 0]} w={HW} d={HD} h={HH} rh={RH} holes={heroHoles} siding={[moodTint("#7fb0d8", M, 0.3), moodTint("#76a6cd", M, 0.3)]} roof="#4a3a5a" />
    <DoorLeaf c={[HX - 1.8, 0, HD / 2 + 0.12]} color="#c8342e" />
    <Win c={[HX + 1.5, 1.7, HD / 2 + 0.15]} yaw={0} w={2.2} h={1.9} t={t} fill={heroFrontFill} glow={winGlow} frost={0.4} />
    <Win c={[HX + HW / 2 + 0.15, 1.7, 0.8]} yaw={PI / 2} w={2.4} h={2.0} t={t} fill={heroWinFill} glow={winGlow} frost={0.3} single />
    <Win c={[HX - HW / 2 - 0.15, 1.7, 0]} yaw={-PI / 2} w={2.0} h={1.9} t={t} glow={winGlow} />
    <GlowS p={[HX - 1.8, 4.5, HD / 2 + 0.6]} r={1.2} color="rgba(255,214,140,1)" o={night ? 0.7 : 0.2} />
    <Thermometer p={[HX - 0.25, 2.75, HD / 2 + 0.2]} temp={thermo} frost={thermoFrost} s={0.9} />
    <Spigot p={[HX + HW / 2 + 0.16, 1.0, 2.6]} rotY={PI / 2} s={1.3} frost={spigotFrost} shine={shine} />
    <Stick a={[HX + HW / 2 + 0.2, 0.85, 2.6]} b={[HX + HW / 2 + 0.2, 0.0, 2.6]} r={0.06} color="#d9a24a" />
    {/* neighbour house (mustard siding, green door) */}
    <GableHouse9 p={[NX, 0, 0]} w={HW} d={HD} h={HH} rh={RH} holes={nbrHoles} gable={!frozen} siding={[moodTint("#e8b84a", M, 0.3), moodTint("#dcae44", M, 0.3)]} roof="#6a2a2a"
      roofLift={frozen ? { y: -2.9, rx: 0, rz: -0.35, dz: 0, dx: 5.85 } : undefined} />
    {frozen ? <>
      <DoorLeaf c={[NX + 1.8, 0, HD / 2 + 0.12]} color="#2f8a5a" open={0.8} wreath={false} />
      <Win c={[NX - 1.5, 1.7, HD / 2 + 0.15]} yaw={0} w={2.2} h={1.9} t={t} fill={false} glass={false} ice glow={0} />
      <Win c={[NX - HW / 2 - 0.15, 1.7, 0.8]} yaw={-PI / 2} w={2.4} h={2.0} t={t} fill={false} glass={false} ice glow={0} />
      <Win c={[NX + HW / 2 + 0.15, 1.7, 0]} yaw={PI / 2} w={2.0} h={1.9} t={t} fill={false} glass={false} ice glow={0} />
      {/* the house is an ice cube: frozen up to the brim; things locked in; spills out of the door + gap window */}
      <IceBlock p={[NX, 0, 0]} s={[HW - 0.4, HH + 0.5, HD - 0.4]} seed={2} o={0.8} color="#3fb0e8" top={0.45} />
      <IceBlock p={[NX, HH + 0.5, 0]} s={[HW - 1.5, 0.75 * iceGrow, HD - 1.5]} seed={3} o={0.8} color="#3fb0e8" top={0.45} />
      {[[0, HD / 2 + 0.2, 0], [0, -HD / 2 - 0.2, 0], [-HW / 2 - 0.2, 0, PI / 2]].map(([x, z, ry], i) => <Icicles key={i} p={[NX + x, HH - 0.05, z]} len={HD - 0.6} n={12} rotY={ry} maxL={0.9} />)}
      <Sofa p={[NX + 0.6, 0, -2.0]} w={3.0} color="#d9a441" cushion="#c8902e" />
      <TVSet p={[NX + 0.4, 0, 2.3]} rotY={PI} />
      <Cyl p={[NX - 2.4, 2.6, -2.4]} rt={0.05} h={5.2} color="#2b3350" line={2} /><Cyl p={[NX - 2.4, 5.2, -2.4]} rt={0.28} rb={0.5} h={0.6} color="#ffd770" line={2} />
      <mesh position={[NX + 1.1, HH + 1.32, 0.7]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.55, 0.2, 10, 28]} /><meshToonMaterial color="#ff5a6a" /></mesh>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[NX + 1.1 + Math.cos(i * PI / 2 + 0.4) * 0.55, HH + 1.42, 0.7 + Math.sin(i * PI / 2 + 0.4) * 0.55]} rotation={[-PI / 2, 0, i * PI / 2]}><boxGeometry args={[0.2, 0.42, 0.02]} /><meshBasicMaterial color="#ffffff" /></mesh>)}
      <group position={[NX - 1.4, HH + 1.25, 1.4]}><Ball p={[0, 0.2, 0]} r={0.25} s={[1.2, 0.9, 1]} color="#ffd23a" /><Ball p={[0.18, 0.47, 0]} r={0.15} color="#ffd23a" /><Box p={[0.36, 0.45, 0]} s={[0.14, 0.06, 0.1]} color="#ff8a2a" line={1} /></group>
      {/* pool ladder hooked over the left wall */}
      <group position={[NX - HW / 2 + 0.35, 0, -1.2]}>{[-0.3, 0.3].map((z) => <React.Fragment key={z}><Cyl p={[0, HH - 0.2, z]} rt={0.05} h={1.6} color="#d8dce4" line={2} /><Stick a={[0, HH + 0.6, z]} b={[-0.75, HH + 0.6, z]} r={0.05} color="#d8dce4" /><Cyl p={[-0.75, HH + 0.1, z]} rt={0.05} h={1.0} color="#d8dce4" line={2} /></React.Fragment>)}{[HH - 0.5, HH - 0.1].map((y) => <Box key={y} p={[0, y, 0]} s={[0.12, 0.06, 0.6]} color="#d8dce4" line={1} />)}</group>
      {/* frozen waterfall out of the open front door + ice tongue out of the gap window */}
      <IceBlock p={[NX + 1.8, 0, HD / 2 + 0.9]} s={[1.6, 0.8, 1.8]} seed={4} rot={[0.15, 0, 0]} />
      <IceBlock p={[NX + 1.8, 0, HD / 2 + 2.0]} s={[2.2, 0.35, 1.8]} seed={5} />
      <IceBlock p={[NX - HW / 2 - 0.6, 0, 0.8]} s={[1.1, 1.6, 2.2]} seed={6} rot={[0, 0, 0.12]} />
      <Icicles p={[NX - HW / 2 - 0.4, 1.62, 0.8]} len={2.2} n={8} rotY={PI / 2} maxL={0.6} />
      <Spigot p={[NX - HW / 2 - 0.16, 1.0, 2.6]} rotY={-PI / 2} s={1.3} frost={1} split={1} />
    </> : <>
      <DoorLeaf c={[NX + 1.8, 0, HD / 2 + 0.12]} color="#2f8a5a" />
      <Win c={[NX - 1.5, 1.7, HD / 2 + 0.15]} yaw={0} w={2.2} h={1.9} t={t} glow={winGlow} water={flood} frost={flood > 0 ? 0.08 : 0.35} warm="#ffcf8a" wall="#8a2a3a" />
      <Win c={[NX - HW / 2 - 0.15, 1.7, 0.8]} yaw={-PI / 2} w={2.4} h={2.0} t={t} fill={nbrWinFill} glow={winGlow} water={flood} single casement={sash} frost={flood > 0 ? 0.08 : 0.3} warm="#ffcf8a" wall="#8a2a3a" />
      <Win c={[NX + HW / 2 + 0.15, 1.7, 0]} yaw={PI / 2} w={2.0} h={1.9} t={t} glow={winGlow} water={flood} frost={flood > 0 ? 0.08 : 0.35} warm="#ffcf8a" wall="#8a2a3a" />
      <GlowS p={[NX + 1.8, 4.5, HD / 2 + 0.6]} r={1.2} color="rgba(255,214,140,1)" o={night ? 0.7 : 0.2} />
      <Spigot p={[NX - HW / 2 - 0.16, 1.0, 2.6]} rotY={-PI / 2} s={1.3} frost={spigotFrost} />
    </>}
    <Stick a={[NX - HW / 2 - 0.2, 0.85, 2.6]} b={[NX - HW / 2 - 0.2, 0.0, 2.6]} r={0.06} color="#d9a24a" />
    {/* yards: snowman, mailboxes, fences, trees, lamp, car */}
    <Snowman p={[HX + 2.0, 0, 6.4]} s={1.0} rotY={0.3} />
    <Mailbox p={[HX - 3.2, 0, 10.6]} color="#2f6bff" /><Mailbox p={[NX + 3.2, 0, 10.6]} color="#e5233a" />
    <PicketFence p={[HX - 4.9, 0, 11.0]} len={3.6} /><PicketFence p={[HX + 2.1, 0, 11.0]} len={5.4} /><PicketFence p={[NX - 2.1, 0, 11.0]} len={5.4} /><PicketFence p={[NX + 4.9, 0, 11.0]} len={3.6} />
    <PicketFence p={[0, 0, -7]} len={7} rotY={PI / 2} />
    {[[-14, -9, 2.0], [-9, -11, 1.6], [-2, -12, 2.2], [3, -10, 1.5], [10, -11, 2.0], [15, -8, 1.7], [-17, 2, 1.8], [18, 3, 1.9]].map(([x, z, s], i) => <PineTree key={i} p={[x, 0, z]} s={s} />)}
    <StreetLamp p={[0, 0, 12.0]} on={night ? 1 : 0} />
    <SnowCar p={[12.5, 0, 14.2]} rotY={0.05} />
    {[[-1.0, 4.0, 1.2], [1.2, 5.0, 0.9], [-11.5, 7, 1.6], [11, 7.5, 1.4]].map(([x, z, s], i) => <Ball key={i} p={[x, 0, z]} r={0.8 * s} s={[1.6, 0.45, 1.2]} color="#f4f8ff" ink={0.03} />)}
    {snow > 0 ? <Snow t={t} c={snowC} area={snowA} sheets={4} o={0.85 * snow} wind={0.18} /> : null}
    {children}
  </>);
};
// interior cards seen through the two gap windows (hero kitchen at x -4.4 facing +x, neighbour living room at x 4.6 facing -x)
const kitchenCard = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#9fd0c8"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(30,23,20,.25)"; c.lineWidth = 2; for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, H * 0.45); c.lineTo(x, H * 0.75); c.stroke(); } for (let y = H * 0.45; y < H * 0.75; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.fillStyle = "#2f7a6a"; c.fillRect(W * 0.05, H * 0.1, W * 0.4, H * 0.25); c.fillRect(W * 0.55, H * 0.1, W * 0.4, H * 0.25); c.strokeStyle = INK8; c.lineWidth = 5; c.strokeRect(W * 0.05, H * 0.1, W * 0.4, H * 0.25); c.strokeRect(W * 0.55, H * 0.1, W * 0.4, H * 0.25); c.beginPath(); c.moveTo(W * 0.25, H * 0.1); c.lineTo(W * 0.25, H * 0.35); c.moveTo(W * 0.75, H * 0.1); c.lineTo(W * 0.75, H * 0.35); c.stroke();
  c.fillStyle = "#e8eef6"; c.fillRect(W * 0.78, H * 0.38, W * 0.2, H * 0.62); c.strokeRect(W * 0.78, H * 0.38, W * 0.2, H * 0.62); c.fillStyle = "#c9a04a"; c.fillRect(W * 0.08, H * 0.75, W * 0.84, H * 0.25); c.fillStyle = "#ffc23a"; c.beginPath(); c.arc(W * 0.3, H * 0.62, 10, 0, 7); c.fill(); c.fillStyle = "#e5483f"; c.fillRect(W * 0.4, H * 0.58, 20, 24); };
const livingCard = (c: CanvasRenderingContext2D, W: number, H: number) => { for (let x = 0; x < W; x += 32) { c.fillStyle = (x / 32) % 2 ? "#8a2a3a" : "#7a2232"; c.fillRect(x, 0, 32, H); } c.fillStyle = "#4a1a14"; c.fillRect(0, H * 0.72, W, H * 0.28);
  c.fillStyle = "#c9a04a"; c.fillRect(W * 0.12, H * 0.2, W * 0.28, H * 0.22); c.fillStyle = "#f4e6c8"; c.fillRect(W * 0.15, H * 0.235, W * 0.22, H * 0.15); c.fillStyle = "#d9a441"; c.beginPath(); c.arc(W * 0.26, H * 0.3, 14, 0, 7); c.fill(); c.strokeStyle = "#b07a2a"; c.lineWidth = 6; c.beginPath(); c.moveTo(W * 0.21, H * 0.335); c.quadraticCurveTo(W * 0.26, H * 0.31, W * 0.31, H * 0.335); c.stroke();
  c.fillStyle = "#6a4026"; c.fillRect(W * 0.6, H * 0.18, W * 0.32, H * 0.54); c.fillStyle = "#3a2216"; [0.3, 0.45, 0.6].forEach((y) => c.fillRect(W * 0.6, H * y, W * 0.32, 6)); ["#2f6bff", "#ffc23a", "#2f9e6a", "#e5233a", "#7c4dff"].forEach((col, i) => { c.fillStyle = col; c.fillRect(W * 0.62 + i * 16, H * 0.22, 12, H * 0.08); c.fillRect(W * 0.64 + i * 15, H * 0.38, 11, H * 0.07); });
  c.strokeStyle = INK8; c.lineWidth = 5; c.strokeRect(W * 0.12, H * 0.2, W * 0.28, H * 0.22); c.strokeRect(W * 0.6, H * 0.18, W * 0.32, H * 0.54); };

/* =====================================================================================================
   SET B: hero's dollhouse cut-away (kitchen | bathroom | bedroom), front wall removed
   ===================================================================================================== */
const DESK_K = 1.15;
const DK = { x0: -6.5, x1: 6.5, d1: -2.5, d2: 1.0, back: -2.0, front: 1.6, ceil: 5.0 };
const Dollhouse: React.FC<{ t: number; M: MoodName; night: boolean; kitchenOn: number; bathOn: number; lamp?: number; moonU?: number; clockH?: number; clockM?: number }> = ({ t, M, night, kitchenOn, bathOn, lamp = 1, moonU = 0.3, clockH = 11, clockM = 50 }) => {
  const kTap: V3 = [-4.6, DESK_K, -1.3], bTap: V3 = [-1.2, 1.44, -1.25];
  const kTip = spoutTip(1.0), bTip = spoutTip(0.9, "short");
  return (<>
    <MoodLights mood={M} />
    {/* outside: sky + moon arc + snow beyond the walls */}
    <SPlane k={"dhsky" + M} p={[0, 6, -14]} s={[60, 30]} px={[64, 256]} draw={night ? grad("#070a24", "#1b2466", "#3a3f8a") : grad("#1c2232", "#3a4660", "#6a7890")} />
    {night ? <SPlane k="stars9b" p={[0, 9, -13.9]} s={[60, 18]} px={[1024, 300]} draw={starsTex} additive /> : null}
    {night ? <group position={[lerp(-1.5, 6.5, moonU), 2.8 + Math.sin(moonU * PI) * 1.8, -13.5]}><mesh><circleGeometry args={[0.9, 32]} /><meshBasicMaterial color="#f4f1dc" /></mesh><GlowS p={[0, 0, 0.1]} r={2.6} color="rgba(170,190,255,1)" o={0.55} /></group> : null}
    <SnowGround p={[0, -0.01, -8]} s={[80, 16]} rep={8} />
    <Snow t={t} c={[0, 0, -6]} area={[30, 14, 6]} sheets={3} o={0.7} />
    {/* ground cut-away under the house (snow / soil / clay) with the crawlspace + supply pipe */}
    <CutawayBlock p={[0, -2.4, -4.0]} s={[22, 2.4, 11.2]} top="#f4f8ff" seed={9} layers={[{ h: 0.25, color: "#f4f8ff", kind: "sand" }, { h: 1.1, color: "#8a5a34", kind: "soil" }, { h: 1.05, color: "#b0744a", kind: "clay" }]} />
    <Box p={[0, -0.75, -0.2]} s={[13.2, 1.3, 3.6]} color="#3a2c26" line={3} />
    <SPlane k="crawl9" p={[0, -0.75, DK.front + 0.02]} s={[13.0, 1.2]} px={[650, 60]} draw={(c, W, H) => { c.fillStyle = "#2a1e1a"; c.fillRect(0, 0, W, H); c.fillStyle = "#4a3a30"; for (let x = 0; x < W; x += 80) c.fillRect(x + 30, 0, 18, H); c.strokeStyle = INK8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }} />
    <Stick a={[-6.4, -0.6, DK.front + 0.12]} b={[6.4, -0.6, DK.front + 0.12]} r={0.09} color="#d9824a" />
    {[kTap[0], bTap[0]].map((x, i) => <Stick key={i} a={[x, -0.6, DK.front + 0.12]} b={[x, -0.6, -1.7]} r={0.07} color="#d9824a" />)}
    {[kTap[0], bTap[0]].map((x, i) => <Stick key={"r" + i} a={[x, -0.6, -1.7]} b={[x, i ? 1.3 : 1.0, -1.7]} r={0.07} color="#d9824a" />)}
    {/* floor + ceiling slabs (cut), back + side walls, dividers with doorways */}
    <Surface p={[-4.5, 0.005, -0.2]} s={[4.0, 3.6]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#e8dcc4", M)} b={moodTint("#c94f3d", M)} unit={0.9} />
    <Surface p={[-0.75, 0.005, -0.2]} s={[3.5, 3.6]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#e9f2f8", M)} b={moodTint("#bcd8f0", M)} unit={0.6} />
    <Surface p={[3.75, 0.005, -0.2]} s={[5.5, 3.6]} rot={[-PI / 2, 0, 0]} kind="plank" a={moodTint("#9a6a44", M)} b={moodTint("#8c5e3a", M)} unit={1.2} />
    <Box p={[0, -0.08, -0.2]} s={[13.2, 0.16, 3.7]} color="#c9b8a2" line={3} />
    <Box p={[0, DK.ceil + 0.15, -0.2]} s={[13.2, 0.3, 3.7]} color="#efe6d6" line={3} />
    <Surface p={[-4.5, 2.5, DK.back]} s={[4.0, 5.0]} kind="tile" a={moodTint("#9fd0c8", M)} b={moodTint("#8cc4bb", M)} unit={0.8} />
    <Surface p={[-0.75, 2.5, DK.back]} s={[3.5, 5.0]} kind="tile" a={moodTint("#f4f6fb", M)} b={moodTint("#dfe8f2", M)} unit={0.6} />
    <Surface p={[3.75, 2.5, DK.back]} s={[5.5, 5.0]} kind="wood" a={moodTint("#3a6aa8", M)} b={moodTint("#335f98", M)} unit={1.1} />
    {[DK.x0 - 0.15, DK.x1 + 0.15].map((x, i) => <Box key={i} p={[x, 2.5, -0.2]} s={[0.3, 5.0, 3.7]} color="#e9e1d2" line={3} />)}
    {[DK.d1, DK.d2].map((x, i) => <React.Fragment key={i}><Box p={[x, 2.5, -1.15]} s={[0.24, 5.0, 1.7]} color="#e9e1d2" line={3} /><Box p={[x, 4.6, 0.6]} s={[0.24, 0.8, 2.0]} color="#e9e1d2" line={3} /></React.Fragment>)}
    {/* attic: gable roof section with insulation + snow */}
    <Box p={[0, DK.ceil + 0.9, -0.2]} s={[13.0, 1.3, 3.6]} color="#d9a0a0" line={3} />
    {[-1, 1].map((s) => <Box key={s} p={[s * 3.6, DK.ceil + 1.9, -0.2]} s={[7.8, 0.3, 4.0]} rot={[0, 0, -s * 0.38]} color="#4a3a5a" line={4} />)}
    {[-1, 1].map((s) => <Box key={"sn" + s} p={[s * 3.55, DK.ceil + 2.12, -0.2]} s={[7.6, 0.14, 3.9]} rot={[0, 0, -s * 0.38]} color="#f4f8ff" line={2} />)}
    <Icicles p={[-7.0, DK.ceil + 0.55, 1.6]} len={2} n={4} rotY={PI / 2} /><Icicles p={[7.0, DK.ceil + 0.55, 1.6]} len={2} n={4} rotY={PI / 2} />
    {/* kitchen: counter + sink + faucet, window, cabinets, fridge, stove, lamp */}
    <Counter p={[-4.6, 0, -0.9]} w={2.4} d={1.1} sink={0} body="#2f7a6a" />
    <Faucet p={kTap} s={1.0} cold={kitchenOn * PI / 2} />
    <Drip p={[kTap[0] + kTip[0], DESK_K + kTip[1], kTap[2] + kTip[2]]} t={t} rate={1.3} fall={kTip[1] - 0.02} on={kitchenOn > 0.5 ? 1 : 0} />
    <Fridge p={[-5.9, 0, -1.4]} h={3.4} />
    <Box p={[-4.0, 4.0, -1.8]} s={[2.4, 1.1, 0.5]} color="#2f7a6a" line={3} /><Box p={[-4.0, 4.0, -1.54]} s={[0.04, 1.0, 0.02]} color={INK8} line={1} />
    <SPlane k="dkwin" p={[-3.2, 2.6, DK.back + 0.03]} s={[0.9, 1.0]} px={[90, 100]} frame="#f4efe6" draw={grad("#1b2466", "#3a4a8a")} />
    <Plant p={[-3.5, DESK_K, -1.5]} s={0.45} /><Mug p={[-5.2, DESK_K + 0.15, -1.2]} s={0.9} color="#e5483f" />
    <Cyl p={[-4.6, 4.6, -0.6]} rt={0.02} h={0.8} color={INK8} line={1} /><Cyl p={[-4.6, 4.1, -0.6]} rt={0.12} rb={0.36} h={0.3} color="#ffc23a" line={2} /><GlowS p={[-4.6, 3.8, -0.5]} r={1.6} color="rgba(255,214,140,1)" o={0.45 * (night ? 0.8 : 1)} />
    {/* bathroom: pedestal sink + mirror, tub, toilet, towel, duck */}
    <PedestalSink p={[-1.2, 0, -0.95]} />
    <Faucet p={bTap} s={0.9} kind="short" cold={bathOn * PI / 2} />
    <Drip p={[bTap[0] + bTip[0], 1.44 + bTip[1], bTap[2] + bTip[2]]} t={t} rate={1.1} phase={0.3} fall={bTip[1] + 0.02} r={0.07} color="#8fd4ff" on={bathOn > 0.5 ? 1 : 0} />
    <SPlane k="mirror9" p={[-1.2, 2.9, DK.back + 0.04]} s={[1.0, 1.2]} px={[100, 120]} frame="#c9d2e0" draw={grad("#dff1ff", "#a9cbe6")} />
    <Bathtub p={[0.15, 0, -1.25]} L={1.4} rotY={PI / 2} /><Toilet p={[-2.0, 0, -1.4]} />
    <Box p={[-0.2, 2.5, DK.back + 0.06]} s={[0.6, 0.9, 0.04]} color="#ff9fb0" line={2} />
    {/* bedroom: bed, nightstand + lamp + clock, window with moon, wardrobe, rug, frame */}
    <Bed p={[3.2, 0, -0.85]} w={2.0} L={3.4} blanket="#2f6bff" blanketTo={0.6} />
    <Nightstand p={[1.55, 0, -1.4]} lamp={lamp} />
    <ClockFace p={[1.75, 1.42, -1.1]} r={0.2} h={clockH} m={clockM} />
    <Wardrobe p={[5.7, 0, -1.45]} />
    <Box p={[3.6, 3.0, DK.back + 0.03]} s={[1.6, 1.6, 0.08]} color="#f4efe6" line={3} />
    <mesh position={[3.6, 3.0, DK.back + 0.08]}><planeGeometry args={[1.4, 1.4]} /><meshBasicMaterial color={night ? "#141c4a" : "#7aa0d8"} transparent opacity={0.55} /></mesh>
    <Rug p={[3.4, 0.02, 0.9]} s={[3, 1.2]} a="#ffc23a" b="#e5483f" />
    <Frame p={[5.4, 3.6, DK.back + 0.04]} s={[0.9, 0.7]} art={1} />
    {lamp > 0 ? <GlowS p={[1.4, 1.8, -1.1]} r={2.2} color="rgba(255,214,140,1)" o={0.4 * lamp} /> : null}
  </>);
};

/* =====================================================================================================
   SET C: explainer lab — giant cut-open pipe through the house wall (outdoors left, kitchen right)
   ===================================================================================================== */
const PY = 4.6, PL = 13, PR = 0.5, FX = 6.95;
const Lab: React.FC<{ t: number; M: MoodName; ice: [number, number]; iceK: number; press: number; gauge: number; gShake?: number; bulge: number; rupture: number; t0burst?: number; handle?: number; drip?: number; flow?: number; tag?: boolean }> = ({ t, M, ice, iceK, press, gauge, gShake = 0, bulge, rupture, t0burst = 999, handle = 0, drip = 0, flow = 0, tag = true }) => (<>
  <MoodLights mood={M} />
  {/* outdoors (left): cold night, snow, trees; indoors (right): warm kitchen wall */}
  <SPlane k={"labsky" + M} p={[-9, 6, -6]} s={[18, 16]} px={[64, 256]} draw={grad("#0a1238", "#1f3a7a", "#5a7ab8")} />
  <SPlane k="stars9c" p={[-9, 9, -5.9]} s={[18, 8]} px={[600, 260]} draw={starsTex} additive />
  <SnowGround p={[-9, 0, -1]} s={[18, 12]} rep={3} />
  {[[-12.5, -4.5, 1.6], [-9.5, -5.2, 1.9], [-4.0, -4.6, 1.3]].map(([x, z, s], i) => <PineTree key={i} p={[x, 0, z]} s={s} />)}
  <Snowman p={[-9.2, 0, -1.6]} s={0.9} rotY={0.3} />
  <Thermometer p={[-2.0, 2.0, -0.9]} temp={-9} frost={0.9} s={1.1} />
  <Snow t={t} c={[-8, 0, 1]} area={[16, 10, 3]} sheets={3} o={0.8} />
  <GlowS p={[-5, 5, -1]} r={5} color="rgba(120,170,255,1)" o={0.18} />
  <Surface p={[6, 4, -2.4]} s={[12, 8]} kind="tile" a={moodTint("#f1d9b0", M)} b={moodTint("#e8cda0", M)} unit={0.9} />
  <Surface p={[6, 0.01, 0]} s={[12, 8]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#e8dcc4", M)} b={moodTint("#c94f3d", M)} unit={1.1} />
  <GlowS p={[6, 5, -1]} r={5} color="rgba(255,200,130,1)" o={0.2} />
  {/* the house wall section the pipe passes through: siding | insulation | drywall */}
  <Box p={[0, 3.75, -1.25]} s={[1.0, 7.5, 2.4]} color="#e9e1d2" line={4} />
  <SPlane k="wallcut9" p={[0, 3.75, -0.04]} s={[1.0, 7.5]} px={[100, 750]} draw={(c, W, H) => { c.fillStyle = "#7fb0d8"; c.fillRect(0, 0, W * 0.2, H); c.fillStyle = "#ff9fb0"; c.fillRect(W * 0.2, 0, W * 0.6, H); c.strokeStyle = "rgba(200,80,110,.6)"; c.lineWidth = 3; for (let y = 0; y < H; y += 18) { c.beginPath(); c.moveTo(W * 0.2, y); c.quadraticCurveTo(W * 0.5, y + 9, W * 0.8, y); c.stroke(); } c.fillStyle = "#f4efe6"; c.fillRect(W * 0.8, 0, W * 0.2, H); c.strokeStyle = INK8; c.lineWidth = 5; c.strokeRect(2, 2, W - 4, H - 4); c.beginPath(); c.moveTo(W * 0.2, 0); c.lineTo(W * 0.2, H); c.moveTo(W * 0.8, 0); c.lineTo(W * 0.8, H); c.stroke(); }} />
  <Box p={[0, 7.6, -1.0]} s={[1.6, 0.3, 3.0]} color="#4a3a5a" line={3} /><Box p={[0, 7.8, -1.0]} s={[1.6, 0.14, 2.9]} color="#f4f8ff" line={2} />
  {/* the pipe: underground riser (left) -> cut-open run -> big faucet (right) */}
  <Stick a={[-PL / 2, PY, 0]} b={[-PL / 2, -0.2, 0]} r={PR} color="#d9824a" />
  <Ball p={[-PL / 2, PY, 0]} r={PR} color="#d9824a" ink={0.04} />
  <Ball p={[-PL / 2, 0.05, 0.2]} r={1.1} s={[1.4, 0.35, 1.0]} color="#f4f8ff" ink={0.03} />
  <Icicles p={[-4.2, PY - PR, 0.35]} len={3.4} n={9} maxL={0.6} grow={clamp(iceK * 1.2 + 0.4)} />
  <CutPipe p={[0, PY, 0]} L={PL} r={PR} t={t} ice={ice} iceK={iceK} trap={[ice[1], PL / 2]} press={press} flow={flow} bulge={{ x: 4.9, k: bulge }} rupture={rupture} />
  <Box p={[FX, PY, 0]} s={[0.9, 1.3, 1.3]} color="#c9d2e0" line={4} />
  <Cyl p={[FX + 0.15, PY - 0.95, 0]} rt={0.2} h={0.6} color="#c9d2e0" line={3} /><Cyl p={[FX + 0.15, PY - 1.3, 0]} rt={0.24} h={0.12} color="#b8c2d2" line={3} />
  <group position={[FX, PY + 0.65, 0]} rotation={[0, handle, 0]}><Cyl p={[0, 0.2, 0]} rt={0.1} h={0.4} color="#c9d2e0" line={2} /><Box p={[0, 0.42, 0]} s={[1.0, 0.12, 0.14]} color="#dfe6f0" line={2} /><Box p={[0, 0.42, 0]} s={[0.14, 0.12, 1.0]} color="#dfe6f0" line={2} /><Cyl p={[0, 0.52, 0]} rt={0.12} h={0.1} color="#e5233a" line={2} /></group>
  {tag ? <group position={[FX + 0.5, PY + 0.55, 0.55]} rotation={[0, 0, 0.15 + Math.sin(t * 2.2) * 0.06]}><Stick a={[0, 0.5, 0]} b={[0, 0, 0]} r={0.015} color="#2b3350" ink={false} /><SPlane k="closedtag" p={[0, -0.32, 0]} s={[0.9, 0.62]} px={[180, 124]} draw={label("CLOSED", "#e5233a", "#fff", 46)} /></group> : null}
  {/* bucket on a stool under the spout */}
  <Box p={[FX + 0.15, 0.75, 0.2]} s={[1.2, 0.1, 1.2]} color="#8a5230" line={3} />{[[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([x, z], i) => <Box key={i} p={[FX + 0.15 + x, 0.36, 0.2 + z]} s={[0.1, 0.72, 0.1]} color="#8a5230" line={2} />)}
  <Cyl p={[FX + 0.15, 1.3, 0.2]} rt={0.5} rb={0.38} h={1.0} color="#2f8cff" line={3} />
  <mesh position={[FX + 0.15, 1.72, 0.2]} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[0.44, 24]} /><meshBasicMaterial color="#9fd8ff" /></mesh>
  <Drip p={[FX + 0.15, PY - 1.36, 0]} t={t} rate={2.2} fall={PY - 1.36 - 1.75} r={0.09} on={drip} />
  {/* gauge on a tee */}
  <Stick a={[3.0, PY + PR - 0.05, 0]} b={[3.0, PY + 1.15, 0]} r={0.14} color="#d9824a" />
  <PressureGauge p={[3.0, PY + 1.85, 0.12]} r={0.72} k={gauge} t={t} shake={gShake} />
  {/* kitchen dressing */}
  <SPlane k="labcal" p={[9.4, 5.4, -2.35]} s={[1.1, 1.3]} px={[110, 130]} frame={INK8} draw={label("JAN\n17", "#fffaf0", "#c8102e", 40)} />
  <Plant p={[9.6, 0, -1.6]} s={1.1} /><Fridge p={[11.3, 0, -1.6]} />
  <Cyl p={[2.0, 7.4, -0.8]} rt={0.02} h={1.2} color={INK8} line={1} /><Cyl p={[2.0, 6.75, -0.8]} rt={0.14} rb={0.42} h={0.36} color="#ffc23a" line={2} /><GlowS p={[2.0, 6.4, -0.6]} r={2.2} color="rgba(255,214,140,1)" o={0.4} />
  {rupture > 0 ? <><WaterJet p={[4.9, PY + PR + 0.1, 0.1]} dir={[0.15, 1, 0.45]} t={t} t0={t0burst} speed={7.5} spread={0.4} n={36} floor={0} r={0.09} /><Shockwave p={[4.9, PY, 0]} t={t} t0={t0burst} r={3.6} rgb="220,240,255" dust={false} /></> : null}
</>);

/* =====================================================================================================
   SCENES
   ===================================================================================================== */
// S1 0-4.55: kitchen island macro -> hero (hook)
const S1: React.FC<Ctx> = ({ t, f }) => {
  const M = "officeWarm" as const, FP: V3 = [0, DESK_K, -0.42], fs = 1.15, tip = spoutTip(fs), TIP: V3 = [FP[0] + tip[0], FP[1] + tip[1], FP[2] + tip[2]];
  const P: V3 = [0.85, 0, -0.95]; const frost = kf(t, [[0, 0.25], [3.0, 0.42], [3.75, 1.0]]), gust = seg(t, 3.6, 3.9);
  const cold = 0.35 + seg(t, 1.5, 1.9, Easing.inOut(Easing.cubic)) * 0.45; // he gives the cold handle a little more turn on "tap"
  const tipW: V3 = [FP[0] + fs * (0.32 + 0.18 * Math.sin(cold)), FP[1] + fs * 0.2, FP[2] - fs * 0.18 * Math.cos(cold)]; // back bar tip (his side)
  const handT: [number, number] = [(tipW[0] - P[0]) / h, tipW[1] / h], gripDz = tipW[2] - P[2] + 0.04;
  const look = t < 3.3 ? 0.15 : t < 3.95 ? -0.7 : 0.25, holdK = 1 - seg(t, 2.1, 2.5);
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0.95, 2.6, 3.9], look: [0.45, 2.2, -0.45], fov: 38 }, { t: 2.3, pos: [0.85, 2.8, 7.4], look: [0.45, 2.2, -0.9], fov: 46 }, { t: 4.7, pos: [0.65, 2.7, 6.3], look: [0.4, 2.3, -1.0], fov: 44 }]} fovKick={[3.68]} />
    <MoodLights mood={M} />
    {/* outside the window: blizzard night, neighbour's lit house far off */}
    <SPlane k="s1sky" p={[0, 6, -30]} s={[60, 30]} px={[64, 256]} draw={grad("#070a24", "#1b2466", "#46508e")} />
    <SnowGround p={[0, 0, -20]} s={[60, 34]} rep={6} />
    <Box p={[5.5, 2.5, -16]} s={[6, 5, 5]} color="#c49a3a" line={3} /><GlowS p={[4.5, 2.6, -13.4]} r={1.2} color="rgba(255,210,140,1)" o={0.8} /><GlowS p={[6.8, 2.6, -13.4]} r={1.2} color="rgba(255,210,140,1)" o={0.8} />
    {[[-6, -14, 1.8], [-2.5, -18, 2.2], [10, -18, 2]].map(([x, z, s], i) => <PineTree key={i} p={[x, 0, z]} s={s} />)}
    <Snow t={t} c={[0, 0, -7]} area={[14, 9, 5]} sheets={3} o={0.9 + gust * 0.1} wind={0.2 + gust * 1.2} speed={1 + gust * 1.5} />
    <Thermometer p={[-1.05, 2.85, -3.5]} temp={kf(t, [[0, 28], [3.5, 18], [3.95, -6]])} frost={frost * 0.8} s={0.7} />
    {/* back wall with window, frost growing over the glass */}
    <HoleWall p={[0, 0, -3.2]} w={16} h={8} holes={[{ x: 0, y: 1.6, w: 3.0, h: 2.5 }]} kind="tile" a={moodTint("#9fd0c8", M)} b={moodTint("#8cc4bb", M)} unit={0.7} edge="#f4efe6" />
    <Win c={[0, 1.6, -3.02]} yaw={0} w={3.0} h={2.5} t={t} fill={false} frost={frost} glow={0} snowSill={false} />
    <Surface p={[0, 0, -0.5]} s={[16, 12]} rot={[-PI / 2, 0, 0]} kind="tile" a={moodTint("#e8dcc4", M)} b={moodTint("#c94f3d", M)} unit={1.1} />
    {/* back counters, stove + kettle, cabinets, fridge, shelf, clock */}
    <Counter p={[-3.9, 0, -2.6]} w={3.6} d={1.1} body="#2f7a6a" /><Counter p={[3.9, 0, -2.6]} w={3.6} d={1.1} body="#2f7a6a" />
    {[-4.6, -3.6].map((x) => <Cyl key={x} p={[x, DESK_K + 0.03, -2.55]} rt={0.3} h={0.04} color="#2b2236" line={2} />)}
    <Ball p={[-4.6, DESK_K + 0.34, -2.55]} r={0.32} s={[1, 0.85, 1]} color="#e5483f" /><Cyl p={[-4.25, DESK_K + 0.44, -2.55]} rt={0.04} rb={0.08} h={0.3} rot={[0, 0, -0.9]} color="#e5483f" line={2} />
    {[0, 1, 2].map((i) => { const u = (t * 0.7 + i / 3) % 1; return <GlowS key={i} p={[-4.0 + u * 0.3, DESK_K + 0.65 + u * 0.9, -2.5]} r={0.2 + u * 0.3} color="rgba(255,255,255,1)" o={0.5 * (1 - u)} />; })}
    {[[-3.9, 1], [3.9, -1]].map(([x], i) => <React.Fragment key={i}><Box p={[x, 4.5, -2.85]} s={[3.4, 1.5, 0.7]} color="#2f7a6a" line={3} /><Box p={[x, 4.5, -2.49]} s={[0.04, 1.4, 0.02]} color={INK8} line={1} /><Box p={[x - 0.25, 4.1, -2.47]} s={[0.05, 0.25, 0.04]} color="#e0b04a" line={1} /><Box p={[x + 0.25, 4.1, -2.47]} s={[0.05, 0.25, 0.04]} color="#e0b04a" line={1} /></React.Fragment>)}
    <Fridge p={[6.3, 0, -2.4]} h={3.8} />
    <Plant p={[1.3, 1.6, -3.0]} s={0.4} /><Mug p={[2.9, DESK_K + 0.16, -2.5]} s={0.9} color="#ffc23a" /><Mug p={[3.4, DESK_K + 0.16, -2.6]} s={0.9} color="#2f6bff" />
    <ClockFace p={[-2.4, 4.4, -3.0]} r={0.42} h={11} m={52 + t * 0.2} />
    <Cyl p={[0.2, 6.2, -0.4]} rt={0.02} h={1.6} color={INK8} line={1} /><Cyl p={[0.2, 5.3, -0.4]} rt={0.16} rb={0.5} h={0.4} color="#ffc23a" line={2} /><GlowS p={[0.2, 4.9, -0.3]} r={2.6} color="rgba(255,214,140,1)" o={0.5 + 0.12 * Math.sin(t * 40) * gust} />
    {/* island with the dripping faucet */}
    <Counter p={[0, 0, 0]} w={3.4} d={1.3} body="#2f6f8a" sink={0} />
    <Faucet p={FP} s={fs} cold={cold} />
    <Drip p={TIP} t={t} rate={1.25} phase={0.62} fall={TIP[1] - DESK_K - 0.03} r={0.07} color="#8fd4ff" />
    <Box p={[-1.2, DESK_K + 0.06, 0.25]} s={[0.7, 0.04, 0.45]} color="#e9e2d2" line={2} /><Box p={[-1.25, DESK_K + 0.12, 0.2]} s={[0.35, 0.08, 0.22]} color="#ffd23a" line={1} />
    <Cyl p={[1.25, DESK_K + 0.2, 0.3]} rt={0.11} h={0.4} color="#2fd46a" line={2} />
    {/* hero: hand on the cold tap, knowing smirk; glances back at the window on "freeze" */}
    <Person p={P} h={h} look={hero} f={f} pose={{ mood: t < 3.95 ? "smirk" : "smile", lookX: look, lightDir: -1, armL: handT, armLK: holdK, armR: [0.2, 0.43], armRK: 0.5 * holdK }} />
    <FaceGroup p={P}>{holdK > 0.5 ? <HandGrip h={h} tgt={handT} dz={gripDz} /> : null}</FaceGroup>
  </>);
};

// S2 4.55-7.22: night street wide, the neighbour's windows flood (tease)
const S2: React.FC<Ctx> = ({ t, f }) => {
  const fl = seg(t, 6.35, 6.95, Easing.out(Easing.quad));
  return (<>
    <Cam t={t} keys={[{ t: 4.4, pos: [-17, 10, 31], look: [0.5, 3.0, 0], fov: 44 }, { t: 6.2, pos: [-14, 8.5, 27], look: [1.0, 3.0, 0], fov: 44 }, { t: 7.4, pos: [-7.5, 6.0, 21.5], look: [4.0, 2.6, 2.0], fov: 44 }]} />
    <Street t={t} f={f} M="nightMoon" night flood={fl * 0.95} thermo={14} />
  </>);
};

// S3 7.22-9.50: thermometer plunges below zero -> pan to the front window (hero walks past inside)
const S3: React.FC<Ctx> = ({ t, f }) => {
  const temp = kf(t, [[7.2, 36], [7.6, 33], [8.0, 22], [8.9, 0], [9.3, -8]]);
  const w = track(t, [[8.4, [HX - 0.4, 0, 2.55]], [9.65, [HX + 2.6, 0, 2.55]]]);
  return (<>
    <Cam t={t} keys={[{ t: 7.0, pos: [HX - 0.1, 3.05, HD / 2 + 3.0], look: [HX - 0.25, 2.95, HD / 2], fov: 40 }, { t: 8.4, pos: [HX - 0.1, 2.75, HD / 2 + 2.7], look: [HX - 0.25, 2.6, HD / 2], fov: 40 }, { t: 9.7, pos: [HX + 1.0, 3.0, HD / 2 + 6.4], look: [HX + 1.2, 2.55, HD / 2], fov: 44 }]} />
    <Street t={t} f={f} M="stormRain" night thermo={temp} thermoFrost={seg(t, 7.4, 9.2)} heroFrontFill={false} snow={1.2}>
      <SPlane k="frontroom9" p={[HX + 1.0, 2.6, 1.55]} s={[4.6, 5.0]} px={[230, 250]} draw={livingRoomHero} />
      <GlowS p={[HX + 1.5, 3.0, 2.0]} r={2.0} color="rgba(255,210,140,1)" o={0.22} />
      <Person p={w.p} h={h} look={hero} f={f} pose={{ mood: "smile", walk: w.ph, speed: w.sp, lightDir: -1, lookX: 0.4 }} shadow={false} />
    </Street>
  </>);
};
const livingRoomHero = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = "#e9b25a"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.15)"; for (let x = 0; x < W; x += 28) c.fillRect(x, 0, 10, H); c.fillStyle = "#6a4026"; c.fillRect(0, H * 0.8, W, H * 0.2); c.fillStyle = "#2f7a6a"; c.fillRect(W * 0.1, H * 0.55, W * 0.35, H * 0.25); c.fillStyle = "#c9a04a"; c.fillRect(W * 0.6, H * 0.18, W * 0.22, H * 0.16); c.fillStyle = "#7aa0d8"; c.fillRect(W * 0.62, H * 0.2, W * 0.18, H * 0.12); c.strokeStyle = INK8; c.lineWidth = 5; c.strokeRect(W * 0.6, H * 0.18, W * 0.22, H * 0.16); c.strokeRect(W * 0.1, H * 0.55, W * 0.35, H * 0.25); };

// S4a 9.50-10.80: dollhouse: he walks into the kitchen and reaches for the cold tap (camera pushes toward the sink)
const S4a: React.FC<Ctx> = ({ t, f }) => {
  const z = 0.55, w = track(t, [[9.3, [-6.2, 0, z]], [10.45, [-3.4, 0, z]]]);
  const reach = seg(t, 10.45, 10.78), tgt: [number, number] = [(-4.6 + 0.32 - w.p[0]) / h, (DESK_K + 0.25) / h];
  return (<>
    <Cam t={t} keys={[{ t: 9.3, pos: [-4.8, 2.9, 8.7], look: [-4.6, 2.2, -0.3], fov: 52 }, { t: 10.0, pos: [-4.5, 2.85, 8.3], look: [-4.4, 2.15, -0.35], fov: 52 }, { t: 11.0, pos: [-4.1, 2.4, 5.6], look: [-4.3, 1.75, -0.7], fov: 50 }]} />
    <Dollhouse t={t} M="officeWarm" night={false} kitchenOn={0} bathOn={0} lamp={1} />
    <Person p={w.p} h={h} look={hero} f={f} pose={{ mood: "smile", walk: w.ph, speed: w.sp, lightDir: -1, flip: reach > 0.05, armR: reach > 0.05 ? [-tgt[0], tgt[1]] : undefined, armRK: reach, lookX: reach > 0.05 ? 0.55 : 0.25 }} />
  </>);
};

// S4b 10.80-13.20: cut-away macro of the tap: his hand gives the cross handle a quarter turn (counter-clockwise),
// the threaded stem rises, the washer lifts off the seat, water squeezes through, fills the spout, then a steady drip
const S4b: React.FC<Ctx> = ({ t }) => {
  const M = "officeWarm" as const;
  const turn = seg(t, 10.95, 11.5, Easing.inOut(Easing.cubic)) * PI / 2;
  const grip = valveGrip(turn, 2), G: V3 = [grip[0] - 0.02, grip[1] + 0.07, grip[2] + 0.06];
  const away: V3 = [-2.0, 2.3, 1.3], appr = seg(t, 10.78, 10.95, Easing.out(Easing.quad)), back = seg(t, 11.55, 11.95, Easing.in(Easing.quad));
  const handP: V3 = back > 0 ? [lerp(G[0], away[0], back), lerp(G[1], away[1], back), lerp(G[2], away[2], back)] : [lerp(away[0], G[0], appr), lerp(away[1], G[1], appr), lerp(away[2], G[2], appr)];
  const fillU = seg(t, 11.02, 11.45), fillO = seg(t, 11.38, 11.82), rate = 1.5;
  return (<>
    <Cam t={t} keys={[{ t: 10.6, pos: [1.55, 1.0, 9.2], look: [0.62, -0.45, 0], fov: 46 }, { t: 12.0, pos: [1.5, 0.85, 8.7], look: [0.68, -0.5, 0], fov: 46 }, { t: 13.4, pos: [1.4, 0.7, 8.1], look: [0.75, -0.55, 0], fov: 46 }]} />
    <MoodLights mood={M} />
    <Surface p={[0.6, 0.2, -1.55]} s={[12, 10]} kind="tile" a={moodTint("#9fd0c8", M)} b={moodTint("#8cc4bb", M)} unit={0.8} />
    <GlowS p={[-1.2, 2.6, -1.2]} r={2.6} color="rgba(255,214,140,1)" o={0.35} />
    <Plant p={[-1.3, -0.89, -1.0]} s={0.55} /><Mug p={[2.85, -0.68, -0.9]} s={1.0} color="#e5483f" />
    <ValveCutaway t={t} turn={turn} fillU={fillU} fillO={fillO} flow={t > 11.0 ? 0.6 : 0} />
    <Drip p={[VALVE.mouth[0], VALVE.mouth[1], 0]} t={t} rate={rate} phase={-11.82 + 10 / rate} fall={VALVE.mouth[1] + 1.52} r={0.075} color="#8fd4ff" on={t > 11.82 ? 1 : 0} />
    {appr > 0 && back < 1 ? <FPArm sh={[-3.1, 2.5, 1.3]} hand={handP} sleeve="#2f9a6a" bend={0.18} r={0.055} /> : null}
    <Callout to={[0.27, valveLift(turn) + 0.05, 0.05]} at={[1.75, 1.15, 0.6]} text="WASHER LIFTS" color="#ffc23a" s={0.72} k={seg(t, 11.15, 11.4) * (1 - seg(t, 12.7, 12.9))} />
  </>);
};

// S4c 13.20-14.62: dollhouse again: both taps dripping, he heads from the bathroom door to bed and flops in, lamp off
const S4c: React.FC<Ctx> = ({ t, f }) => {
  const z = 0.55, w = track(t, [[13.15, [0.9, 0, z]], [13.75, [2.35, 0, z]]]);
  const flop = t >= 14.05, j = jumpBack(t, 13.88, 0.2, 0.55), lampOn = 1 - seg(t, 14.4, 14.5, Easing.linear);
  const camX = kf(t, [[13.0, 1.2], [14.62, 3.0]]);
  return (<>
    <CamX x={camX} />
    <Dollhouse t={t} M="officeWarm" night={false} kitchenOn={1} bathOn={1} lamp={lampOn} />
    {!flop ? <Person p={[w.p[0] + (t > 13.75 ? seg(t, 13.88, 14.05) * 0.7 : 0), j.air, w.p[2] - (t > 13.75 ? seg(t, 13.88, 14.05) * 0.9 : 0)]} h={h} look={hero} f={f} sy={0} pose={{ mood: t > 13.6 ? "beam" : "smile", walk: w.ph, speed: w.sp, lightDir: -1, squash: j.sq, lookX: 0.25 }} />
      : <Person p={[3.1, 1.12 - 0.08 * Math.sin(clamp((t - 14.05) / 0.25) * PI), -0.35]} h={h} look={hero} f={f} shadow={false} pose={{ stance: "lie", mood: "smile", lightDir: -1, squash: -0.12 * Math.max(0, 1 - (t - 14.05) / 0.25) }} />}
  </>);
};
// overrides only the camera x (keeps the S4 truck perfectly lateral with an eased profile)
const CamX: React.FC<{ x: number }> = ({ x }) => <Cam t={0} keys={[{ t: 0, pos: [x - 0.2, 2.9, 8.7], look: [x, 2.2, -0.3], fov: 52 }]} />;

// S5 14.62-17.80: hero at his sink -> turn to the neighbour's frosty window -> he bursts out laughing
const S5: React.FC<Ctx> = ({ t, f }) => {
  const laugh = t > 16.5, b = laugh ? Math.abs(Math.sin((t - 16.5) * 11)) : 0;
  const mugT: [number, number] = [0.17, 0.5];
  return (<>
    <Cam t={t} keys={[{ t: 14.4, pos: [1.4, 2.75, 1.7], look: [-3.6, 2.6, 0.7], fov: 46 }, { t: 15.05, pos: [1.3, 2.75, 1.85], look: [-3.4, 2.6, 0.7], fov: 46 }, { t: 15.45, pos: [0.2, 2.85, 3.0], look: [0.0, 2.6, -3.0], fov: 46 }, { t: 15.85, pos: [-1.2, 2.8, 2.6], look: [2.6, 2.65, 0.8], fov: 46 }, { t: 17.9, pos: [-1.0, 2.8, 2.05], look: [3.0, 2.7, 0.8], fov: 44 }]} />
    <Street t={t} f={f} M="nightMoon" night heroWinFill={false} nbrWinFill={false} snow={0.9} snowC={[0, 0, 0.6]} snowA={[10, 9, 2]}>
      {/* hero's kitchen behind his gap window */}
      <SPlane k="kcard9" p={[HX + 1.0, 2.6, 0.8]} rot={[0, PI / 2, 0]} s={[4.4, 5.2]} px={[220, 260]} draw={kitchenCard} />
      <Counter p={[HX + HW / 2 - 0.95, 0, 0.8]} w={3.0} d={1.0} rotY={-PI / 2} sink={0} body="#2f7a6a" />
      <Faucet p={[HX + HW / 2 - 0.62, DESK_K, 0.8]} rotY={-PI / 2} s={0.95} cold={0.6} />
      <Person p={[HX + HW / 2 - 1.75, 0, 0.8]} h={h} look={hero} f={f} shadow={false} pose={{ mood: "smile", lightDir: 1, armR: [0.13, 0.33], armRK: 0.8, lookX: -0.2 }} />
      <GlowS p={[HX + HW / 2 - 1.2, 4.4, 0.8]} r={1.8} color="rgba(255,214,140,1)" o={0.5} />
      {/* neighbour's living room behind his gap window */}
      <SPlane k="lcard9" p={[NX - 0.9, 2.6, 0.8]} rot={[0, -PI / 2, 0]} s={[4.6, 5.2]} px={[230, 260]} draw={livingCard} />
      <GlowS p={[NX - 1.4, 3.6, 2.0]} r={2.0} color="rgba(255,200,130,1)" o={0.5} />
      <Box p={[NX - HW / 2 + 0.4, 2.7, 2.15]} s={[0.15, 2.4, 0.5]} color="#b3122e" line={2} /><Box p={[NX - HW / 2 + 0.4, 2.7, -0.55]} s={[0.15, 2.4, 0.5]} color="#b3122e" line={2} />
      <Person p={[NX - HW / 2 + 1.15, 0, 0.75]} h={h} look={nbr} f={f} shadow={false} pose={{ mood: laugh ? "laugh" : t > 15.6 ? "smirk" : "deadpan", lightDir: -1, lookX: laugh ? 0 : -0.7, squash: laugh ? 0.025 * b : 0, tilt: laugh ? -0.05 - 0.03 * b : 0, arms: laugh ? "chest" : "down", armK: laugh ? 1 : 0, armR: laugh ? undefined : mugT, nerv: laugh ? 0.3 : 0 }} />
      {!laugh ? <FaceGroup p={[NX - HW / 2 + 1.15, 0, 0.75]}><Mug p={hand(h, mugT, 0, false, 0.25).map((v, i) => (i === 0 ? v + 0.12 : v)) as V3} s={0.9} color="#ffffff" /></FaceGroup> : null}
    </Street>
  </>);
};

// S6 17.80-22.50: low angle: neighbour leans out of the open window yelling, waves the bill -> tilt to the hero's icy spigot
const S6: React.FC<Ctx> = ({ t, f }) => {
  const P: V3 = [NX - HW / 2 + 0.12, 0, 0.75], sash = seg(t, 17.7, 18.1);
  const wave = t > 18.5 && t < 19.8, mime = t > 19.9 && t < 21.3;
  const bill: [number, number] = [-0.27 + (wave ? Math.sin(t * 16) * 0.03 : 0), 0.66 + (wave ? Math.cos(t * 16) * 0.02 : 0)];
  const twist: [number, number] = [-0.24 + Math.cos(t * 12) * 0.04, 0.6 + Math.sin(t * 12) * 0.04];
  return (<>
    <Cam t={t} keys={[{ t: 17.6, pos: [-0.9, 1.0, 3.4], look: [1.9, 3.0, 0.4], fov: 52 }, { t: 20.6, pos: [-1.0, 1.05, 3.6], look: [1.8, 2.9, 0.5], fov: 50 }, { t: 21.9, pos: [0.4, 1.5, 5.4], look: [-1.9, 1.3, 2.6], fov: 44 }, { t: 22.7, pos: [0.2, 1.45, 4.9], look: [-1.9, 1.3, 2.6], fov: 42 }]} />
    <Street t={t} f={f} M="dramatic" night sash={sash} nbrWinFill={false} spigotFrost={0.6 + seg(t, 21.3, 22.0) * 0.4} snow={0.8} snowC={[0.6, 0, 1.0]} snowA={[12, 9, 4]}>
      <SPlane k="lcard9" p={[NX - 0.9, 2.6, 0.8]} rot={[0, -PI / 2, 0]} s={[4.6, 5.2]} px={[230, 260]} draw={livingCard} />
      <GlowS p={[NX - 1.6, 3.6, 0.8]} r={2.4} color="rgba(255,200,130,1)" o={0.6} />
      <Person p={P} h={h} look={nbr} f={f} shadow={false} pose={{ stance: "lean", lean: 0.32, flip: true, mood: t < 19.9 ? "laugh" : "angry", talking: true, lightDir: 0, arms: !wave && !mime ? "point" : "down", armR: wave ? bill : mime ? twist : undefined, armL: wave ? [0.2, 0.55] : undefined, armLK: wave ? 0.5 : 0, lookX: -0.3 }} />
      {wave ? <FaceGroup p={P}><SPlane k="bill9" p={hand(h, [-bill[0] + 0.02, bill[1] + 0.06], 0, false, 0.3)} rot={[0, 0, Math.sin(t * 16) * 0.2]} s={[0.75, 0.95]} px={[300, 380]} draw={billDraw} /></FaceGroup> : null}
      <Breath p={[P[0] - 0.4, 3.2, P[2] + 0.3]} t={t} dir={-1} />
      <Icicles p={[NX - HW / 2 - 0.45, HH - 0.1, 0.8]} len={3} n={10} rotY={PI / 2} maxL={0.9} />
    </Street>
  </>);
};

// S7a 22.50-26.40: first-person POV at the neighbour's sink: crank the faucet shut, whip to the door, deadbolt + chain
const crankT = [23.15, 23.62, 24.02, 24.38, 24.8];
const S7a: React.FC<Ctx> = ({ t, f }) => {
  void f; const M = "officeWarm" as const, fs = 1.45, FP: V3 = [0, DESK_K, -1.3], tip = spoutTip(fs), TIP: V3 = [FP[0] + tip[0], FP[1] + tip[1], FP[2] + tip[2]];
  let ang = 0, flow = 1; crankT.forEach((c) => { const k = seg(t, c, c + 0.26, Easing.inOut(Easing.quad)); ang += k * 1.1; flow -= k * 0.2; });
  flow = clamp(flow); const inCrank = crankT.some((c) => t >= c && t < c + 0.26);
  const keys: Key[] = [{ t: 22.3, pos: [0.05, 3.15, 1.05], look: [0, 1.25, -1.15], fov: 54 }, { t: 25.0, pos: [0.0, 3.05, 0.95], look: [0.0, 1.35, -1.15], fov: 54 }, { t: 25.35, pos: [0.1, 3.05, 1.6], look: [2.6, 2.35, 0.3], fov: 54 }, { t: 26.6, pos: [0.0, 3.0, 1.9], look: [2.6, 2.45, 0.3], fov: 52 }];
  const cam = camAt(t, keys); const fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], fl = Math.hypot(fx, fz), F = [fx / fl, fz / fl], R = [-F[1], F[0]];
  const sh = (s: number): V3 => [cam.pos[0] + R[0] * 0.42 * s + F[0] * 0.18, cam.pos[1] - 0.62, cam.pos[2] + R[1] * 0.42 * s + F[1] * 0.18];
  const grip = (s: number): V3 => { const a = (s > 0 ? -1 : 1) * (ang % 1.1) + (s > 0 ? 0.6 : 2.5), cx = FP[0] + s * 0.32 * fs; return [cx + Math.cos(a) * 0.18 * fs, FP[1] + 0.24 * fs + (inCrank ? 0 : 0.05), FP[2] + Math.sin(a) * 0.18 * fs]; };
  const door = seg(t, 25.0, 25.35);
  const lockR: V3 = [2.48, 2.35, 0.75], chainL: V3 = [2.48, 2.85, -0.1 + seg(t, 25.6, 25.9) * 0.45];
  const hR = door > 0 ? mixV(grip(1), lockR, door) : grip(1), hL = door > 0 ? mixV(grip(-1), chainL, door) : grip(-1);
  const bolt = seg(t, 25.35, 25.5);
  return (<>
    <Cam t={t} keys={keys} />
    <MoodLights mood={M} />
    <HoleWall p={[0, 0, -1.9]} w={10} h={7} holes={[{ x: 0.2, y: 2.4, w: 2.2, h: 1.8 }]} kind="tile" a={moodTint("#f1d9b0", M)} b={moodTint("#e8cda0", M)} unit={0.8} edge="#f4efe6" />
    <Win c={[0.2, 2.4, -1.78]} yaw={0} w={2.2} h={1.8} t={t} fill={false} frost={0.75} glow={0} snowSill={false} />
    <SPlane k="s7sky" p={[0, 4, -8]} s={[16, 10]} px={[64, 256]} draw={grad("#070a24", "#1b2466", "#3a3f8a")} /><Snow t={t} c={[0, 0, -4]} area={[8, 7, 2]} sheets={2} o={0.8} />
    <Surface p={[0, 0, 0]} s={[10, 8]} rot={[-PI / 2, 0, 0]} kind="plank" a={moodTint("#7a4a2a", M)} b={moodTint("#6a4026", M)} unit={1.2} />
    <Counter p={[-0.5, 0, -1.3]} w={5.2} d={1.1} body="#8a2a2a" top="#e9e2d2" sink={0.5} />
    <Faucet p={FP} s={fs} hot={ang * 0.9} cold={ang} />
    <Stream p={TIP} t={t} fall={TIP[1] - DESK_K - 0.02} k={flow} r={0.075} />
    <Drip p={TIP} t={t} rate={1} phase={0.42 - 24.95} fall={TIP[1] - DESK_K - 0.02} r={0.06} on={t > 24.95 && t < 25.9 ? 1 : 0} />
    {/* counter clutter: soap, sponge, plates, toaster, "#1 GENIUS" mug, spice rack, towel, plant */}
    <Cyl p={[-1.3, DESK_K + 0.3, -1.45]} rt={0.12} h={0.6} color="#2fd46a" line={2} /><Box p={[-1.0, DESK_K + 0.06, -1.1]} s={[0.36, 0.12, 0.24]} color="#ffd23a" line={2} />
    {[0, 1, 2, 3].map((i) => <Cyl key={i} p={[1.35, DESK_K + 0.04 + i * 0.07, -1.35]} rt={0.36} h={0.06} color="#f4f6fb" line={2} />)}
    <Box p={[-2.3, DESK_K + 0.3, -1.45]} s={[0.8, 0.6, 0.5]} color="#c9d2e0" line={3} />
    <Mug p={[1.0, DESK_K + 0.17, -0.95]} s={1.1} color="#ffc23a" />
    <SPlane k="geniusmug" p={[1.0, DESK_K + 0.2, -0.82]} s={[0.28, 0.16]} px={[112, 64]} draw={label("#1\nGENIUS", "#ffc23a", INK8, 22, false)} />
    <Box p={[-1.4, 3.9, -1.75]} s={[1.4, 0.08, 0.3]} color="#6a4026" line={2} />{["#e5233a", "#2fd46a", "#ffc23a", "#7c4dff", "#f4f6fb"].map((col, i) => <Cyl key={i} p={[-1.9 + i * 0.25, 4.07, -1.7]} rt={0.07} h={0.26} color={col} line={2} />)}
    <Box p={[2.0, 0.75, -0.73]} s={[0.4, 0.7, 0.04]} color="#e5233a" line={2} />
    <Plant p={[0.2, 2.42, -1.75]} s={0.35} />
    {/* right wall with the door: deadbolt thumb-turn + chain */}
    <HoleWall p={[2.7, 0, 0]} rotY={-PI / 2} w={6} h={7} holes={[{ x: 0.35, y: 0, w: 1.9, h: 4.1 }]} kind="tile" a={moodTint("#f1d9b0", M)} b={moodTint("#e8cda0", M)} unit={0.8} edge="#f4efe6" />
    <Box p={[2.62, 2.05, 0.35]} s={[0.1, 4.1, 1.9]} color="#6a3a24" line={3} />
    {[[2.56, 3.0, -0.05], [2.56, 3.0, 0.75], [2.56, 1.1, -0.05], [2.56, 1.1, 0.75]].map((p, i) => <Box key={i} p={p as V3} s={[0.03, 1.2, 0.6]} color="#7a4a2e" line={2} />)}
    <Ball p={[2.52, 1.95, 1.0]} r={0.08} color="#e0b04a" ink={0.02} />
    <Box p={[2.53, 2.35, 0.95]} s={[0.04, 0.32, 0.22]} color="#e0b04a" line={2} />
    <group position={[2.49, 2.35, 0.95]} rotation={[bolt * PI / 2, 0, 0]}><Box p={[0, 0, 0]} s={[0.05, 0.18, 0.05]} color="#c9a04a" line={1} /></group>
    <Box p={[2.53, 2.35, 1.12 + bolt * 0.18]} s={[0.05, 0.08, 0.2]} color="#c9a04a" line={1} />
    <Box p={[2.53, 2.85, 0.15]} s={[0.04, 0.1, 0.6]} color="#c9d2e0" line={1} />
    <Stick a={[2.5, 2.85, chainL[2]]} b={[2.5, 2.6 + seg(t, 25.6, 25.9) * 0.22, 1.25]} r={0.018} color="#c9d2e0" ink={false} />
    {[0, 1].map((i) => <Box key={i} p={[2.58, 3.3, -0.9 + i * 0.4]} s={[0.04, 0.12, 0.12]} color="#c9a04a" line={1} />)}
    <Box p={[2.45, 2.65, -0.9]} s={[0.12, 1.3, 0.5]} color="#d8483a" line={2} />
    <Box p={[2.3, 0.3, -0.6]} s={[0.5, 0.6, 0.3]} color="#3a2418" line={2} /><Box p={[2.3, 0.3, -0.2]} s={[0.5, 0.6, 0.3]} color="#3a2418" line={2} />
    <Cyl p={[-2.5, 6.2, -0.3]} rt={0.02} h={1.6} color={INK8} line={1} /><Cyl p={[-2.5, 5.3, -0.3]} rt={0.16} rb={0.45} h={0.36} color="#e5483f" line={2} /><GlowS p={[-2.5, 4.9, -0.2]} r={2.4} color="rgba(255,214,140,1)" o={0.4} />
    {/* his arms (first person): plaid sleeves, stick forearms, mitten hands */}
    <FPArm sh={sh(1)} hand={hR} sleeve="#d8483a" bend={0.18} /><FPArm sh={sh(-1)} hand={hL} sleeve="#d8483a" bend={0.18} />
  </>);
};
const mixV = (a: V3, b: V3, k: number): V3 => { const e = k * k * (3 - 2 * k); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)]; };

// S7b 26.40-28.85: smug in bed under "CERTIFIED GENIUS", taps his temple, clicks the lamp off
const S7b: React.FC<Ctx> = ({ t, f }) => {
  const M = "dramatic" as const, seatY = 1.12, P: V3 = [-0.1, 0, -1.15];
  const lamp = 1 - seg(t, 28.42, 28.5, Easing.linear);
  const tap = t > 27.55 && t < 28.15, reach = seg(t, 28.15, 28.38) * (1 - seg(t, 28.55, 28.75));
  const tempTgt: [number, number] = [0.105, 0.69 + (tap ? Math.abs(Math.sin((t - 27.55) * 14)) * 0.012 : 0)];
  const behind: [number, number] = [0.15, 0.71], behindL: [number, number] = [-0.15, 0.71];
  const armR: [number, number] = reach > 0 ? [lerp(tempTgt[0], 0.42, reach), lerp(tempTgt[1], 0.42, reach)] : tap ? tempTgt : behind;
  return (<>
    <Cam t={t} keys={[{ t: 26.2, pos: [0.9, 2.35, 6.4], look: [0.15, 2.45, -1.2], fov: 42 }, { t: 29.0, pos: [0.6, 2.4, 4.9], look: [0.15, 2.55, -1.2], fov: 42 }]} />
    <MoodLights mood={M} />
    <HoleWall p={[0, 0, -2.3]} w={12} h={7} holes={[{ x: 3.0, y: 2.0, w: 1.6, h: 1.9 }]} kind="wood" a={moodTint("#7a2a3a", M)} b={moodTint("#6a2232", M)} unit={1.0} edge="#e9e1d2" />
    <Win c={[3.0, 2.0, -2.18]} yaw={0} w={1.6} h={1.9} t={t} fill={false} frost={0.6} glow={0} snowSill={false} />
    <SPlane k="s7bsky" p={[3, 4, -9]} s={[12, 10]} px={[64, 256]} draw={grad("#070a24", "#1b2466", "#3a3f8a")} /><mesh position={[3.4, 3.6, -8.9]}><circleGeometry args={[0.6, 30]} /><meshBasicMaterial color="#f4f1dc" /></mesh>
    <Surface p={[0, 0, 0]} s={[12, 8]} rot={[-PI / 2, 0, 0]} kind="plank" a={moodTint("#6a4026", M)} b={moodTint("#5e3820", M)} unit={1.2} />
    <Box p={[0, 0.35, -2.1]} s={[12, 0.7, 0.1]} color="#4a1a14" line={2} />
    <Bed p={[-0.1, 0, -0.35]} w={2.6} L={3.8} rotY={-PI / 2} frame="#6a3a24" blanket="#d8483a" sheet="#f4efe6" blanketTo={0.66} />
    <Person p={P} h={h} look={nbr} f={f} shadow={false} pose={{ stance: "sit", seat: seatFrac(seatY), lean: -0.08, mood: "smirk", lightDir: -1, armR, armL: behindL, lookX: tap ? 0.35 : 0.15 }} />
    <Box p={[-0.1, 1.3, 0.35]} s={[2.62, 0.36, 2.4]} color="#d8483a" line={3} />
    <Box p={[-0.1, 1.5, 0.95]} s={[2.4, 0.12, 0.08]} color="#b3122e" line={1} />
    <Nightstand p={[1.75, 0, -1.6]} lamp={lamp} lampColor="#ffd770" />
    <SPlane k="digclock" p={[1.95, 1.33, -1.25]} s={[0.42, 0.2]} px={[126, 60]} frame={INK8} draw={label("11:59", "#1e1714", "#ff4a3a", 40, false)} />
    <SPlane k="billns" p={[1.6, 1.215, -1.35]} rot={[-PI / 2, 0, 0.2]} s={[0.45, 0.58]} px={[300, 380]} draw={billDraw} />
    <Wardrobe p={[-3.6, 0, -1.7]} color="#8a5a3a" />
    <SPlane k="genius9" p={[-0.1, 4.45, -2.1]} s={[1.9, 1.3]} px={[380, 260]} frame="#c9a04a" draw={(c, W, H) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c9a04a"; c.lineWidth = 10; c.strokeRect(14, 14, W - 28, H - 28); c.fillStyle = INK8; c.textAlign = "center"; c.font = "700 30px Georgia, serif"; c.fillText("Certified", W / 2, 70); c.font = "900 66px Georgia, serif"; c.fillStyle = "#8a1a1a"; c.fillText("GENIUS", W / 2, 140); c.fillStyle = "#c9a04a"; c.beginPath(); c.arc(W * 0.8, H * 0.76, 30, 0, 7); c.fill(); c.fillStyle = "#e5233a"; c.fillRect(W * 0.78, H * 0.82, 10, 34); c.fillRect(W * 0.8, H * 0.82, 10, 30); }} />
    <Rug p={[0, 0.02, 2.2]} s={[4, 1.5]} a="#3f6fd8" b="#ffc23a" />
    <Box p={[-1.3, 0.12, 2.0]} s={[0.4, 0.15, 0.7]} color="#8a1a1a" line={2} /><Box p={[-0.8, 0.12, 2.1]} s={[0.4, 0.15, 0.7]} color="#8a1a1a" line={2} />
    {lamp > 0 ? <LightShafts mood={M} p={[1.6, 2.2, -1.4]} t={t} n={2} len={4} w={0.9} o={0.25} /> : null}
  </>);
};

// S8 28.85-32.15: hero asleep (night time-lapse) -> dolly to the bathroom drip
const S8: React.FC<Ctx> = ({ t, f }) => {
  const u = seg(t, 29.9, 32.1, Easing.inOut(Easing.sin)), hr = 11 + u * 8, closed = t > 29.85;
  return (<>
    <Cam t={t} keys={[{ t: 28.7, pos: [3.1, 2.9, 7.9], look: [2.45, 1.8, -0.6], fov: 46 }, { t: 29.9, pos: [3.0, 2.8, 7.4], look: [2.4, 1.8, -0.6], fov: 46 }, { t: 31.1, pos: [0.8, 2.3, 4.2], look: [-0.7, 1.6, -0.9], fov: 44 }, { t: 32.4, pos: [-0.9, 1.78, 0.95], look: [-1.2, 1.55, -1.0], fov: 38 }]} />
    <Dollhouse t={t} M="nightMoon" night kitchenOn={1} bathOn={1} lamp={0} moonU={0.15 + u * 0.75} clockH={hr} clockM={(hr % 1) * 60} />
    <Person p={[3.1, 1.12, -0.35]} h={h} look={hero} f={f} shadow={false} pose={{ stance: "lie", mood: closed ? "deadpan" : "smile", blink: !closed, lightDir: 1, lookX: closed ? 0 : 0.4 }} />
    <Zzz p={[2.1, 2.1, -0.3]} t={t} t0={30.1} s={0.9} />
  </>);
};

// S9 32.15-39.90: 3:00 AM -> wall cracks, the pipe bursts, water floods the living room, neighbour runs in
const S9: React.FC<Ctx> = ({ t, f }) => {
  const M = "stormRain" as const, BX = -1.0, BY = 1.6, WZ = -2.0, tb = 37.45;
  const min = t < 32.36 ? 59 : 0, hr = t < 32.36 ? 2 : 3, lvl = seg(t, 37.7, 39.9, Easing.out(Easing.quad)) * 0.85;
  const run = track(t, [[38.3, [3.9, 0, 0.6]], [38.85, [1.9, 0, 0.6]]]), jb = jumpBack(t, 39.08, 0.32, 0.4);
  return (<>
    <Cam t={t} keys={[{ t: 32.0, pos: [BX + 0.1, 4.05, WZ + 1.7], look: [BX, 4.0, WZ], fov: 40 }, { t: 32.9, pos: [BX + 0.15, 4.0, WZ + 2.1], look: [BX, 3.9, WZ], fov: 40 }, { t: 33.9, pos: [1.2, 2.6, 5.6], look: [-0.4, 2.0, -1.2], fov: 48 }, { t: 36.4, pos: [0.9, 2.5, 5.0], look: [-0.6, 1.9, -1.2], fov: 48 }, { t: 37.6, pos: [1.6, 2.5, 6.2], look: [0.0, 1.7, -0.8], fov: 50 }, { t: 40.0, pos: [2.2, 2.6, 6.6], look: [0.5, 1.6, -0.6], fov: 50 }]} impacts={[[34.01, 0.05], [35.35, 0.03], [tb, 0.07]]} fovKick={[34.01, tb]} />
    <MoodLights mood={M} flash={Math.max(t >= 34.01 ? Math.exp(-(t - 34.01) * 9) : 0, t >= tb ? Math.exp(-(t - tb) * 9) : 0) * 0.6} />
    <HoleWall p={[0, 0, WZ]} w={10} h={6} kind="wood" a={moodTint("#7a2a3a", M, 0.2)} b={moodTint("#6a2232", M, 0.2)} unit={1.0} edge="#e9e1d2" />
    <Box p={[0, 0.6, WZ + 0.12]} s={[10, 1.2, 0.1]} color="#4a2418" line={3} /><Box p={[0, 1.22, WZ + 0.15]} s={[10, 0.08, 0.14]} color="#6a3a24" line={2} />
    <HoleWall p={[3.8, 0, 0]} rotY={-PI / 2} w={6} h={6} holes={[{ x: 0.6, y: 0, w: 1.8, h: 4.0 }]} kind="wood" a={moodTint("#7a2a3a", M, 0.2)} b={moodTint("#6a2232", M, 0.2)} unit={1.0} edge="#e9e1d2" />
    <SPlane k="hall9" p={[4.6, 2.0, 0.6]} rot={[0, -PI / 2, 0]} s={[2.2, 4.2]} px={[64, 128]} draw={grad("#1a1430", "#2a2040")} />
    <HoleWall p={[-4.0, 0, 0]} rotY={PI / 2} w={6} h={6} holes={[{ x: 0.4, y: 1.8, w: 1.8, h: 2.0 }]} kind="wood" a={moodTint("#7a2a3a", M, 0.2)} b={moodTint("#6a2232", M, 0.2)} unit={1.0} edge="#e9e1d2" />
    <Win c={[-3.88, 1.8, -0.4]} yaw={PI / 2} w={1.8} h={2.0} t={t} fill={false} frost={0.85} glow={0} snowSill={false} />
    <SPlane k="s9sky" p={[-9, 4, -0.4]} rot={[0, PI / 2, 0]} s={[12, 10]} px={[64, 256]} draw={grad("#070a24", "#1b2466", "#3a3f8a")} />
    <Surface p={[0, 0, 0]} s={[10, 8]} rot={[-PI / 2, 0, 0]} kind="plank" a={moodTint("#6a4026", M)} b={moodTint("#5e3820", M)} unit={1.2} />
    <Rug p={[0.6, 0.02, 0.4]} s={[4.0, 2.4]} a="#d9a441" b="#8a2a3a" />
    {/* clock, portrait, sofa, coffee table, TV, lamp, shelf, plant, slippers */}
    <ClockFace p={[BX, 4.0, WZ + 0.2]} r={0.55} h={hr} m={min + (t < 32.36 ? seg(t, 32.0, 32.36) * 0.9 : 0)} />
    <group rotation={[0, 0, t > 34.01 ? Math.sin((t - 34.01) * 20) * Math.exp(-(t - 34.01) * 4) * 0.12 + 0.08 : 0]} position={[1.6, 3.4, WZ + 0.2]}><SPlane k="portrait9" p={[0, 0, 0]} s={[1.2, 1.4]} px={[120, 140]} frame="#c9a04a" draw={(c, W, H) => { c.fillStyle = "#f4e6c8"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(W / 2, H * 0.42, 34, 30, 0, 0, 7); c.fill(); c.strokeStyle = INK8; c.lineWidth = 4; c.stroke(); c.fillStyle = "#d9a441"; c.fillRect(W / 2 - 34, H * 0.18, 68, 14); c.strokeStyle = "#b07a2a"; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2 - 16, H * 0.5); c.quadraticCurveTo(W / 2, H * 0.46, W / 2 + 16, H * 0.5); c.stroke(); c.fillStyle = "#d8483a"; c.fillRect(W / 2 - 26, H * 0.66, 52, H * 0.34); }} /></group>
    <Sofa p={[1.7, 0, -1.4]} w={3.0} color="#d9a441" cushion="#c8902e" />
    <Box p={[1.0, 0.45, 0.6]} s={[1.8, 0.1, 0.9]} color="#6a4026" line={3} />{[[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]].map(([x, z], i) => <Box key={i} p={[1.0 + x, 0.2, 0.6 + z]} s={[0.08, 0.4, 0.08]} color="#4a2a1a" line={1} />)}
    <Cyl p={[0.8, 0.58, 0.6]} rt={0.3} rb={0.18} h={0.16} color="#2f6bff" line={2} /><Box p={[1.4, 0.53, 0.75]} s={[0.4, 0.06, 0.14]} color="#2b2236" line={1} />
    <TVSet p={[-2.8, 0, -1.4]} rotY={0.3} />
    <Cyl p={[3.2, 1.6, -1.5]} rt={0.04} h={3.2} color="#2b3350" line={2} /><Cyl p={[3.2, 3.3, -1.5]} rt={0.25} rb={0.45} h={0.5} color="#ffd770" line={2} />
    <Plant p={[-3.4, 0, 1.4]} s={1.1} />
    {/* frost patch -> cracks -> burst hole with the split pipe + water jet */}
    <SPlane k="wallfrost" p={[BX, BY, WZ + 0.18]} s={[2.2, 1.6]} px={[256, 192]} o={seg(t, 32.8, 33.9)} draw={(c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.5); g.addColorStop(0, "rgba(235,248,255,.95)"); g.addColorStop(1, "rgba(235,248,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 2; for (let i = 0; i < 50; i++) { const x = W / 2 + Math.cos(i * 2.4) * (i * 1.8), y = H / 2 + Math.sin(i * 2.4) * (i * 1.3); for (let k = 0; k < 3; k++) { const a = k * PI / 3 + i; c.beginPath(); c.moveTo(x - Math.cos(a) * 8, y - Math.sin(a) * 8); c.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); c.stroke(); } } }} />
    <ImpactCrack p={[BX, BY, WZ + 0.17]} rot={[0, 0, 0]} t={t} t0={34.01} r={1.0} seed={3} debris={7} chunk="#e9e1d2" floorY={0} />
    <ImpactCrack p={[BX + 0.1, BY - 0.05, WZ + 0.175]} rot={[0, 0, 1.2]} t={t} t0={35.35} r={1.6} seed={5} debris={6} chunk="#c9b8a2" floorY={0} />
    {t >= tb ? <><SPlane k="burst9" p={[BX, BY, WZ + 0.22]} s={[1.2, 0.95]} px={[160, 128]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#160e0a"; c.strokeStyle = INK8; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * PI * 2, r = (0.36 + (i % 2) * 0.12) * W; c.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.75); } c.closePath(); c.fill(); c.stroke(); }} />
      <Stick a={[BX - 0.55, BY - 0.02, WZ + 0.2]} b={[BX + 0.55, BY - 0.02, WZ + 0.2]} r={0.11} color="#d9824a" />
      {[-1, 1].map((s) => <mesh key={s} position={[BX + s * 0.1, BY + 0.1, WZ + 0.3]} rotation={[0.6, 0, -s * 0.7]}><coneGeometry args={[0.08, 0.3, 3]} /><meshToonMaterial color="#c8723c" /></mesh>)}
      <WaterJet p={[BX, BY, WZ + 0.35]} dir={[0.45, 0.22, 1]} t={t} t0={tb} speed={6.2} spread={0.28} n={40} floor={lvl} r={0.075} seed={2} />
      {Array.from({ length: 6 }, (_, i) => { const d = t - tb, a = i * 1.05; return d < 1.2 ? <Box key={i} p={[BX + Math.cos(a) * (0.3 + d * 2.0), Math.max(0.05, BY + 0.2 + d * 2.4 - 6 * d * d), WZ + 0.2 + d * 2.2]} s={[0.14, 0.1, 0.08]} rot={[d * 7 + i, d * 5, i]} color="#e9e1d2" line={2} /> : null; })}
    </> : null}
    <WaterBox p={[0, 0, -0.1]} s={[7.6, 3.8]} level={lvl} t={t} />
    {lvl > 0.1 ? <><Box p={[2.1, lvl + 0.06 + Math.sin(t * 3) * 0.03, 0.9]} s={[0.7, 0.16, 0.6]} rot={[0, 0.4 + t * 0.2, Math.sin(t * 2) * 0.1]} color="#c8902e" line={2} /><Box p={[-0.3, lvl + 0.05 + Math.sin(t * 3.4 + 1) * 0.03, 1.2]} s={[0.36, 0.12, 0.7]} rot={[0, -0.6 + t * 0.15, 0]} color="#8a1a1a" line={2} /><Box p={[0.4, lvl + 0.04, -0.2]} s={[0.5, 0.06, 0.36]} rot={[0, 0.8 + t * 0.1, 0]} color="#f4f6fb" line={1} /></> : null}
    {t >= 38.3 ? <Person p={[run.p[0] - jb.jt * 0.45, jb.air, run.p[2]]} h={h} look={nbr} f={f} sy={lvl} pose={{ mood: t > 39.05 ? "shock" : "worry", walk: run.ph, speed: run.sp, flip: true, lightDir: -1, squash: jb.sq, arms: t > 39.08 ? "head" : "down", sweat: t > 39.1 ? 0.9 : 0, nerv: t > 39.3 ? 0.55 : 0 }} /> : null}
  </>);
};

// S10 39.90-46.30: sunrise: the ice-cube house with its roof shoved off -> crane to top-down "swimming pool" -> down to the hero's shiny spigot
const S10: React.FC<Ctx> = ({ t, f }) => {
  const rub = Math.sin(t * 13) * 0.025, P: V3 = [HX + HW / 2 + 1.0, 0, 2.45], cloth: [number, number] = [-0.13 + rub, 0.24];
  const shine = t > 45.45 ? Math.max(0, 1 - Math.abs(t - 45.7) / 0.35) : 0;
  return (<>
    <Cam t={t} keys={[
      { t: 39.7, pos: [1.5, 1.8, 22], look: [7.0, 4.0, 0], fov: 46, up: [0, 1, 0] },
      { t: 41.1, pos: [1.5, 7.5, 17.0], look: [5.2, 3.8, 0.5], fov: 46, up: [0, 1, 0] },
      { t: 42.6, pos: [NX, 24.5, 0.5], look: [NX, 4.8, 0.2], fov: 48, up: [0, 0, -1] },
      { t: 43.6, pos: [NX - 1.0, 23.5, 1.0], look: [NX - 1.5, 4.8, 0.6], fov: 48, up: [0, 0, -1] },
      { t: 44.9, pos: [2.6, 3.4, 10.4], look: [-1.0, 1.9, 2.4], fov: 46, up: [0, 1, 0] },
      { t: 46.5, pos: [2.4, 3.0, 9.6], look: [-1.0, 1.85, 2.5], fov: 44, up: [0, 1, 0] }]} />
    <Street t={t} f={f} M="golden" night={false} frozen snow={0.15} thermo={-4} thermoFrost={0.9} spigotFrost={0} shine={shine}>
      {[0, 1, 2, 3].map((i) => { const u = (t * 0.35 + i / 4) % 1; return <GlowS key={i} p={[HX + HW * 0.22 + u * 0.6, HH + RH * 1.4 + u * 3, -HD * 0.2]} r={0.5 + u * 0.9} color="rgba(235,235,245,1)" o={0.6 * (1 - u)} />; })}
      <Person p={P} h={h} look={hero} f={f} pose={{ mood: "smile", lightDir: -1, armL: cloth, armLK: 1, lookX: -0.2 }} />
      <FaceGroup p={P}><Box p={hand(h, cloth, 0, false, 0.2)} s={[0.28, 0.2, 0.06]} rot={[0, 0, 0.3]} color="#ffc23a" line={2} /></FaceGroup>
      <Drip p={[HX + HW / 2 + 0.16 + 0.47, 1.0 - 0.21 * 1.3, 2.6]} t={t} rate={1.1} fall={1.0 - 0.21 * 1.3 - 0.05} r={0.05} />
      {shine > 0 ? <Poof p={[HX + HW / 2 + 0.6, 1.1, 2.7]} t={t} t0={45.45} s={0.5} color="#fff8c0" /> : null}
    </Street>
  </>);
};

// S11 46.30-61.00: giant cut-open pipe explainer
const S11: React.FC<Ctx> = ({ t, f }) => {
  const iceK = seg(t, 49.66, 51.5, Easing.inOut(Easing.quad)), x1 = lerp(-3.4, -2.0, seg(t, 51.85, 52.75)) + seg(t, 53.5, 58.5) * 0.35;
  const press = kf(t, [[53.5, 0.05], [56.0, 0.35], [57.1, 0.55], [58.7, 1.0]]), gauge = kf(t, [[53.5, 0.08], [56.0, 0.25], [57.1, 0.45], [58.7, 0.96], [59.95, 0.99]]);
  const bulge = seg(t, 57.6, 59.95, Easing.in(Easing.quad)), tb = 60.0, rupture = seg(t, tb, tb + 0.15);
  const w = track(t, [[53.0, [-2.4, 0, 1.7]], [54.7, [1.4, 0, 1.7]], [56.6, [1.4, 0, 1.7]], [57.3, [3.3, 0, 1.7]]]), jb = jumpBack(t, tb + 0.02, 0.36, 0.45);
  const pointIce: [number, number] = [-0.3, 0.98], pointG: [number, number] = [-0.09, 1.0];
  const armR = t < 52.9 ? pointIce : t > 57.4 && t < 59.95 ? pointG : undefined;
  return (<>
    <Cam t={t} keys={[{ t: 46.1, pos: [-1.6, 4.4, 12.8], look: [-2.0, 3.9, 0], fov: 46 }, { t: 48.6, pos: [-3.4, 4.2, 11.0], look: [-3.7, 4.0, 0], fov: 46 }, { t: 51.6, pos: [-3.1, 4.3, 10.6], look: [-3.3, 4.1, 0], fov: 46 }, { t: 53.8, pos: [-0.8, 4.3, 11.0], look: [-0.4, 4.1, 0], fov: 46 }, { t: 55.8, pos: [2.4, 4.0, 11.0], look: [2.9, 3.8, 0], fov: 46 }, { t: 57.4, pos: [3.5, 4.0, 10.6], look: [3.9, 3.5, 0], fov: 46 }, { t: 59.95, pos: [3.5, 3.9, 10.0], look: [3.9, 3.5, 0], fov: 46 }, { t: 61.2, pos: [3.3, 4.0, 11.4], look: [3.8, 3.5, 0], fov: 48 }]} impacts={[[tb, 0.08]]} fovKick={[tb]} />
    <Lab t={t} M="dramatic" ice={[-5.6, x1]} iceK={iceK} press={press} gauge={gauge} gShake={seg(t, 57.5, 58.7)} bulge={bulge} rupture={rupture} t0burst={tb} flow={t < 49.6 ? 0.3 : 0} />
    <Callout to={[-4.4, PY - 0.2, 0.2]} at={[-2.9, PY + 2.4, 1.2]} text="ICE FORMS HERE" k={seg(t, 48.45, 48.85) * (1 - seg(t, 51.3, 51.5))} s={1.0} />
    <Callout to={[-4.2, PY + 0.1, 0.2]} at={[-3.3, PY + 2.5, 1.0]} text="ICE PLUG" color="#bfe6ff" k={seg(t, 51.75, 52.1) * (1 - seg(t, 54.0, 54.2))} s={1.0} />
    {t > 51.95 && t < 53.7 ? <group position={[x1 + 0.8, PY + PR + 0.75, 0.6]} rotation={[0, 0, -PI / 2]} scale={0.42 * seg(t, 51.95, 52.15)}><Arrow3D p={[0, 0, 0]} L={3.4} color="#ffc23a" depth={0.3} /></group> : null}
    <Callout to={[3.9, PY - 0.25, 0.2]} at={[1.4, PY + 2.6, 1.0]} text="TRAPPED WATER" color="#9fd8ff" k={seg(t, 54.5, 54.9) * (1 - seg(t, 57.0, 57.2))} s={1.0} />
    <Person p={[w.p[0] - jb.jt * 0.4, jb.air, w.p[2]]} h={h} look={hero} f={f} pose={{ mood: t > tb ? "shock" : t > 57.6 ? "worry" : t < 49.6 ? "smirk" : "focus", walk: w.ph, speed: w.sp, lightDir: -1, talking: t > 46.4 && t < 57.3 && w.sp < 0.1, armR, armRK: armR ? 1 : 0, arms: t > tb ? "head" : "down", squash: jb.sq, sweat: t > 58.3 ? 0.8 : 0, nerv: t > 58.7 && t < tb ? 0.55 : 0, flip: false, lookX: t < 52.9 ? -0.6 : 0.3 }} />
  </>);
};

// S12a 61.00-64.05: same model, tap dripping: the pressure leaks out (escape route)
const S12a: React.FC<Ctx> = ({ t, f }) => {
  const iceK = seg(t, 61.0, 61.9), x1 = lerp(-3.4, -2.2, seg(t, 61.6, 62.6));
  return (<>
    <Cam t={t} keys={[{ t: 60.8, pos: [5.0, 3.2, 11.4], look: [5.0, 3.0, 0], fov: 46 }, { t: 64.2, pos: [5.1, 3.2, 10.4], look: [5.1, 3.0, 0], fov: 46 }]} />
    <Lab t={t} M="officeWarm" ice={[-5.6, x1]} iceK={iceK} press={0.08} gauge={0.1 + Math.sin(t * 3) * 0.01} bulge={0} rupture={0} handle={0.55} drip={1} flow={1.2} tag={false} />
    <Callout to={[FX + 0.15, PY - 1.45, 0.1]} at={[FX - 1.6, PY - 2.2, 1.4]} text="ESCAPE ROUTE" color="#7ff0a0" k={seg(t, 62.7, 63.1)} s={1.0} />
    <Person p={[4.3, 0, 1.7]} h={h} look={hero} f={f} pose={{ mood: t > 62.6 ? "beam" : "smile", lightDir: -1, arms: t > 63.2 ? "up" : "down", armK: seg(t, 63.2, 63.5), talking: t < 63.2, lookX: 0.4 }} />
  </>);
};

// S12b 64.05-68.77: shivering neighbour with his "saved 3¢" bill -> crane out over both houses
const S12b: React.FC<Ctx> = ({ t, f }) => {
  const P: V3 = [NX + 1.6, 0, HD / 2 + 3.4], lower = seg(t, 66.0, 66.5);
  const hr: [number, number] = [0.1, lerp(0.44, 0.36, lower)], hl: [number, number] = [-0.1, lerp(0.44, 0.36, lower)];
  const pc = hand(h, [0, lerp(0.47, 0.39, lower)], 0, false, 0.28);
  return (<>
    <Cam t={t} keys={[{ t: 63.9, pos: [NX + 1.0, 2.5, HD / 2 + 10.4], look: [NX + 1.6, 2.15, HD / 2 + 3.4], fov: 44 }, { t: 66.5, pos: [NX + 0.6, 2.8, HD / 2 + 11.0], look: [NX + 1.4, 2.4, HD / 2 + 3.0], fov: 44 }, { t: 68.9, pos: [-2.5, 13.5, 34], look: [2.2, 3.0, 0], fov: 46 }]} />
    <Street t={t} f={f} M="golden" night={false} frozen snow={0.2} thermo={-4} thermoFrost={0.9} spigotFrost={0}>
      <Person p={P} h={h} look={nbr} f={f} pose={{ mood: t < 66.6 ? "worry" : "sad", lightDir: -1, armR: hr, armL: hl, nerv: 0.62, sweat: 0.3, lookX: 0.1 }} />
      <FaceGroup p={P}><SPlane k="bill9" p={[pc[0], pc[1], pc[2]]} s={[0.66, 0.84]} px={[300, 380]} draw={billDraw} /><HandGrip h={h} tgt={hr} dz={0.34} /><HandGrip h={h} tgt={hl} dz={0.34} /></FaceGroup>
      <Breath p={[P[0] - 0.2, 3.0, P[2] + 0.3]} t={t} dir={1} per={0.8} />
      <Icicles p={[P[0] + 0.0, 2.55, P[2] + 0.12]} len={0.3} n={2} maxL={0.25} />
      <Person p={[HX - 1.8, 0, HD / 2 + 1.4]} h={h} look={hero} f={f} pose={{ mood: "smile", lightDir: -1, armR: [0.2, 0.85 + Math.sin(t * 9) * 0.04], armRK: seg(t, 66.8, 67.1), armL: [-0.15, 0.55], lookX: 0.4 }} />
      <FaceGroup p={[HX - 1.8, 0, HD / 2 + 1.4]}><Mug p={hand(h, [-0.15, 0.55], 0, false, 0.25).map((v, i) => (i === 0 ? v - 0.1 : v)) as V3} s={0.9} color="#e5483f" /></FaceGroup>
    </Street>
  </>);
};

/* =====================================================================================================
   ROOT
   ===================================================================================================== */
export const CUTS = [0, 4.55, 7.22, 9.5, 10.8, 13.2, 14.62, 17.8, 22.5, 26.4, 28.85, 32.15, 39.9, 46.3, 61.0, 64.05, 68.77];
export const FreezeTaps: React.FC = () => {
  setPuppetStyle("v8"); const f = useCurrentFrame(); void f;
  const C = CUTS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <BrandFonts>
        <Scene first start={C[0]} end={C[1]} bg="#e9d2b4" mood="officeWarm">{(c) => <S1 {...c} />}</Scene>
        <Scene start={C[1]} end={C[2]} bg="#141a46" mood="nightMoon" trans="zoom">{(c) => <S2 {...c} />}</Scene>
        <Scene start={C[2]} end={C[3]} bg="#3d4a63" mood="stormRain">{(c) => <S3 {...c} />}</Scene>
        <Scene start={C[3]} end={C[4]} bg="#3a4660" mood="officeWarm" trans="zoom">{(c) => <S4a {...c} />}</Scene>
        <Scene start={C[4]} end={C[5]} bg="#9fd0c8" mood="officeWarm" trans="iris">{(c) => <S4b {...c} />}</Scene>
        <Scene start={C[5]} end={C[6]} bg="#3a4660" mood="officeWarm">{(c) => <S4c {...c} />}</Scene>
        <Scene start={C[6]} end={C[7]} bg="#141a46" mood="nightMoon" trans="whip">{(c) => <S5 {...c} />}</Scene>
        <Scene start={C[7]} end={C[8]} bg="#1c1424" mood="dramatic">{(c) => <S6 {...c} />}</Scene>
        <Scene start={C[8]} end={C[9]} bg="#2a1a10" mood="officeWarm" trans="whip">{(c) => <S7a {...c} />}</Scene>
        <Scene start={C[9]} end={C[10]} bg="#1c1424" mood="dramatic" dim={(t) => seg(t, 28.45, 28.6) * 0.45}>{(c) => <S7b {...c} />}</Scene>
        <Scene start={C[10]} end={C[11]} bg="#141a46" mood="nightMoon" trans="iris">{(c) => <S8 {...c} />}</Scene>
        <Scene start={C[11]} end={C[12]} bg="#2a3040" mood="stormRain" flashAt={[34.01, 37.45]}>{(c) => <S9 {...c} />}</Scene>
        <Scene start={C[12]} end={C[13]} bg="#ffb46a" mood="golden" trans="flash">{(c) => <S10 {...c} />}</Scene>
        <Scene start={C[13]} end={C[14]} bg="#1c1424" mood="dramatic" trans="zoom" flashAt={[60.0]}>{(c) => <S11 {...c} />}</Scene>
        <Scene start={C[14]} end={C[15]} bg="#f3dcc0" mood="officeWarm" trans="whip">{(c) => <S12a {...c} />}</Scene>
        <Scene start={C[15]} end={C[16]} bg="#ffb46a" mood="golden">{(c) => <S12b {...c} />}</Scene>
        <Captions />
      </BrandFonts>
    </AbsoluteFill>
  );
};
