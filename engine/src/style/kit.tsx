import React, { useMemo } from "react";
import { interpolate, Easing } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Box, BrickWall, Billboard, CanvasPlane, Shadow, setWorldStyle } from "./toon";
import { setPuppetStyle } from "./puppet";
// v9: toon ink outline API lives in toon.tsx (next to Box/Cyl); re-exported here so scenes can import it from the kit.
export { ToonMesh, RBox, InkGroup, rboxGeo, hullMaterial, inkEdges, setWorldStyle, worldInk, worldStyle, INK9 } from "./toon";
/* v9 = default style for every NEW video: call setStyleV9() first thing in the video's root component (sets the v8 puppets + the v9 warm,
   heavier world ink on every Box/Cyl/Ball/Ring/ToonMesh/RBox). Older comps never call it, so they stay pixel-identical. */
export const setStyleV9 = () => { setPuppetStyle("v8"); setWorldStyle("v9"); };
import { drawPuppet, Look, Pose, INK } from "./puppet";
import { AbsoluteFill } from "remotion";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t: number, a: number, b: number, e: (x: number) => number = Easing.out(Easing.cubic)) => e(clamp((t - a) / (b - a)));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export type V3 = [number, number, number];
export const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// Camera rig: eased move between two poses + handheld drift
export const Rig: React.FC<{ t: number; t0: number; t1: number; from: V3; to: V3; lookFrom: V3; lookTo: V3; fov?: number; roll?: [number, number]; ease?: (x: number) => number; hand?: number; kicks?: number[]; shakeAt?: [number, number, number] }> = ({ t, t0, t1, from, to, lookFrom, lookTo, fov = 64, roll = [0, 0], ease = Easing.inOut(Easing.cubic), hand = 0.2, kicks = [], shakeAt }) => {
  const { camera } = useThree();
  const k = ease(clamp((t - t0) / (t1 - t0)));
  const a = mix3(from, to, k), l = mix3(lookFrom, lookTo, k);
  const h = 0.018 * hand;
  let kk = 0; for (const ki of kicks) if (t > ki) kk += Math.exp(-(t - ki) * 7);
  if (shakeAt) kk += shakeAt[2] * clamp((t - shakeAt[0]) / (shakeAt[1] - shakeAt[0]));
  const sx = Math.sin(t * 61) * kk * 0.012, sy = Math.cos(t * 53) * kk * 0.012;
  camera.position.set(a[0] + Math.sin(t * 1.7) * h + sx, a[1] + Math.sin(t * 2.3 + 1) * h + sy, a[2] + Math.sin(t * 1.3) * h);
  (camera as THREE.PerspectiveCamera).fov = fov - Math.min(kk, 1.3) * 6; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.up.set(Math.sin(lerp(roll[0], roll[1], k)), Math.cos(lerp(roll[0], roll[1], k)), 0);
  camera.lookAt(l[0], l[1], l[2]); camera.updateMatrixWorld(); return null;
};

/* ---------- v6 world scale (see rules/STYLE-SPEC.md "World scale & framing") ----------
   h = billboard height. The drawn character (feet -> top of head) is CHAR_FRAC * h; hats/raised hands use the rest.
   Default PERSON_H = 3.75 -> character 3.37 units tall = 80 % of a standard 4.2 door (DOOR_H), hips (1.25) above a 1.1 desk top. */
export const CHAR_FRAC = 0.898, PERSON_H = 3.75, DOOR_H = 4.2, DESK_H = 1.1;
export const charHeight = (h: number = PERSON_H) => h * CHAR_FRAC;          // world height of the drawn character
export const hForHeight = (worldH: number) => worldH / CHAR_FRAC;           // billboard h for a wanted character height
export const doorFor = (h: number = PERSON_H, ratio = 0.8) => charHeight(h) / ratio; // door height so the character is `ratio` of it
// camera distance so a character fills `fill` (0.6–0.75 hero/medium) of the 9:16 frame height at vertical fov `fov`
export const heroDist = (h: number = PERSON_H, fov = 50, fill = 0.68) => charHeight(h) / (fill * 2 * Math.tan((fov * Math.PI) / 360));
// framing helper: camera position + look target for a frontal medium/hero shot of a character standing at p (yaw = camera orbit angle)
export const frameChar = (p: V3, h: number = PERSON_H, fov = 50, fill = 0.68, yaw = 0, camY = 0.62): { pos: V3; look: V3; fov: number } => {
  const d = heroDist(h, fov, fill), ch = charHeight(h); const lookY = p[1] + ch * 0.5;
  return { pos: [p[0] + Math.sin(yaw) * d, p[1] + ch * camY, p[2] + Math.cos(yaw) * d], look: [p[0], lookY, p[2]], fov };
};

// v8: horizontal stances (crawl / lie / dive) get a wide billboard (p = point under the hips) and a longer, fainter shadow.
export const WIDE_STANCES = ["crawl", "lie", "dive", "prone"];
export const Person: React.FC<{ p: V3; h?: number; look: Look; pose: Omit<Pose, "t"> & { t?: number }; f: number; shadow?: boolean; sy?: number }> = ({ p, h = PERSON_H, look, pose, f, shadow = true, sy }) => {
  const wide = !!pose.stance && WIDE_STANCES.includes(pose.stance) && pose.style !== "v7";
  return (<>{shadow ? <Shadow p={[p[0], sy ?? p[1], p[2]]} r={h * (wide ? 0.42 : 0.27)} o={wide && pose.stance === "dive" ? 0.3 : undefined} /> : null}
  <Billboard p={p} h={h} aspect={wide ? 1.5 : undefined} draw={(c, W, H) => drawPuppet(c, W, H, look, { ...pose, t: pose.t ?? f })} /></>);
};
/* v9: IK target for a camera-facing (yaw-only billboard) puppet whose hand must land on a 3D point W (a steering-wheel rim, a suspension
   coil-over, a door handle) that is NOT on the billboard plane: W is projected along the camera ray onto the billboard plane, so on screen
   the drawn hand sits exactly over W. P = Person p (feet), h = Person h, flip = Pose.flip. Use the result as Pose.armR / armL. */
export const ikFromWorld = (cam: V3, P: V3, h: number, W: V3, flip = false): [number, number] => {
  let nx = cam[0] - P[0], nz = cam[2] - P[2]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
  const d = [W[0] - cam[0], W[1] - cam[1], W[2] - cam[2]], s = ((P[0] - cam[0]) * nx + (P[2] - cam[2]) * nz) / (d[0] * nx + d[2] * nz || 1e-6);
  const X = [cam[0] + d[0] * s, cam[1] + d[1] * s, cam[2] + d[2] * s], lx = (X[0] - P[0]) * nz - (X[2] - P[2]) * nx;
  return [(flip ? -lx : lx) / h, (X[1] - P[1]) / h];
};
// v8 sitting: world height of the seat top a character of billboard height h sits on for Pose.seat = frac, and the inverse
export const SEAT_FRAC = 0.2;
export const seatTop = (h: number = PERSON_H, frac = SEAT_FRAC) => charHeight(h) * frac;
export const seatFrac = (seatWorldY: number, h: number = PERSON_H) => seatWorldY / charHeight(h);

export const Lights: React.FC<{ warm?: string }> = ({ warm = "#fff2d8" }) => (<><ambientLight intensity={1.55} /><directionalLight position={[4, 8, 5]} intensity={1.3} color={warm} /><directionalLight position={[-5, 3, 2]} intensity={0.5} color="#9ab8ff" /></>);

// Room shell: floor + back wall + side wall. tiles=brick|plain
export const Room: React.FC<{ wall: [string, string]; side?: [string, string]; floor: string; w?: number; d?: number; plain?: boolean }> = ({ wall, side, floor, w = 22, d = 14, plain }) => (
  <>
    <Box p={[0, -0.1, 0]} s={[w, 0.2, d * 2]} color={floor} line={2} />
    {plain ? <Box p={[0, 4, -d / 2]} s={[w, 10, 0.2]} color={wall[0]} line={2} /> : <BrickWall p={[0, 4, -d / 2]} s={[w, 10]} a={wall[0]} b={wall[1]} repeat={[w / 1.6, 10 / 1.2]} />}
    {side ? <BrickWall p={[-w / 2, 4, 0]} rot={[0, Math.PI / 2, 0]} s={[d * 2, 10]} a={side[0]} b={side[1]} repeat={[d * 2 / 1.6, 10 / 1.2]} /> : null}
  </>
);

export const Desk: React.FC<{ p: V3; w?: number; top?: string; leg?: string; d?: number }> = ({ p, w = 3.4, top = "#e9edf7", leg = "#aab7dc", d = 1.7 }) => (
  <group position={p}><Box p={[0, 1.0, 0]} s={[w, 0.2, d]} color={top} /><Box p={[-w / 2 + 0.12, 0.5, 0]} s={[0.2, 1, d - 0.1]} color={leg} /><Box p={[w / 2 - 0.12, 0.5, 0]} s={[0.2, 1, d - 0.1]} color={leg} /><Box p={[0, 0.55, -d / 2 + 0.1]} s={[w - 0.2, 0.9, 0.12]} color={leg} /></group>
);

export const Door: React.FC<{ p: V3; color?: string; open?: number; label?: string; w?: number; h?: number }> = ({ p, color = "#9fc2ee", open = 0, label, w = 2.4, h = 4.2 }) => (
  <group position={p}>
    <Box p={[-w / 2 - 0.12, h / 2, 0]} s={[0.24, h + 0.3, 0.3]} color="#fafafa" /><Box p={[w / 2 + 0.12, h / 2, 0]} s={[0.24, h + 0.3, 0.3]} color="#fafafa" /><Box p={[0, h + 0.15, 0]} s={[w + 0.48, 0.3, 0.3]} color="#fafafa" />
    <group position={[-w / 2, 0, 0.12]} rotation={[0, open * 1.25, 0]}><Box p={[w / 2, h / 2, 0]} s={[w, h, 0.14]} color={color} />
      <Box p={[w * 0.82, h * 0.48, 0.12]} s={[0.24, 0.12, 0.1]} color="#d8b24a" line={2} />
      {label ? <CanvasPlane p={[w / 2, h * 0.62, 0.09]} s={[w * 0.85, 0.7]} px={[512, 170]} draw={(c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = "#1a2a66"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 4); }} /> : null}
    </group>
  </group>
);

export const Sign: React.FC<{ p: V3; s: [number, number]; text: string; bg?: string; fg?: string; rot?: V3; size?: number; frame?: string; face?: boolean }> = ({ p, s, text, bg = "#fff", fg = "#111", rot, size = 90, frame = "#0b0d1a", face }) => (
  <CanvasPlane p={p} s={s} rot={rot} face={face} px={[Math.round(s[0] * 220), Math.round(s[1] * 220)]} frame={frame} draw={(c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = text.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.05)); }} />
);

export const Clock: React.FC<{ p: V3; r?: number; t: number; speed?: number }> = ({ p, r = 0.7, t, speed = 1 }) => (
  <CanvasPlane p={p} s={[r * 2, r * 2]} px={[300, 300]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = "#e23b3b"; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 6, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 30, 0, 7); c.fill(); c.stroke();
    c.fillStyle = INK; c.font = "800 28px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; c.fillText(String(i), W / 2 + Math.cos(a) * 98, H / 2 + Math.sin(a) * 98); }
    const hand = (a: number, l: number, wd: number, col: string) => { c.strokeStyle = col; c.lineWidth = wd; c.lineCap = "round"; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.sin(a) * l, H / 2 - Math.cos(a) * l); c.stroke(); };
    hand(t * speed * 0.3, 70, 9, INK); hand(t * speed * 3.6, 100, 6, "#e23b3b");
  }} />
);

// Calendar page: month + big day; optional circled marker
export const Calendar: React.FC<{ p: V3; month: string; day: string; s?: number; mark?: string; markK?: number; rot?: V3; face?: boolean }> = ({ p, month, day, s = 1.6, mark, markK = 0, rot, face }) => (
  <CanvasPlane p={p} s={[s, s * 1.15]} rot={rot} face={face} px={[400, 460]} frame={INK} draw={(c, W, H) => {
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.fillStyle = "#e23b3b"; c.fillRect(0, 0, W, 120); c.fillStyle = "#fff"; c.font = "900 78px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(month, W / 2, 62);
    c.fillStyle = INK; c.font = "900 220px Inter, Arial"; c.fillText(day, W / 2, 270);
    if (mark) { c.strokeStyle = "#e23b3b"; c.lineWidth = 12; c.beginPath(); c.ellipse(W / 2, 270, 170 * markK, 115 * markK, -0.06, 0, Math.PI * 2 * markK); c.stroke(); c.fillStyle = "#e23b3b"; c.font = "900 60px Inter, Arial"; c.fillText(mark, W / 2, 400); }
  }} />
);

export const ChartScreen: React.FC<{ p: V3; s: [number, number]; prog: number; up?: boolean; label?: string; shake?: number; big?: string; bigK?: number }> = ({ p, s, prog, up, label = "AI CHIPS", shake = 0, big, bigK = 1 }) => (
  <CanvasPlane p={[p[0] + shake, p[1], p[2]]} s={s} px={[Math.round(s[0] * 150), Math.round(s[1] * 150)]} frame="#2b3350" draw={(c, W, H) => {
    c.fillStyle = "#0e1630"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(120,160,255,.25)"; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, H * i / 6); c.lineTo(W, H * i / 6); c.stroke(); }
    c.fillStyle = "#9fb4ff"; c.font = `800 ${H * 0.07}px Inter, Arial`; c.textAlign = "left"; c.fillText(label, 24, H * 0.1);
    const pts: [number, number][] = [[0.04, 0.2], [0.18, 0.15], [0.3, 0.28], [0.42, 0.22], [0.55, 0.5], [0.68, 0.45], [0.8, 0.78], [0.96, 0.92]];
    const n = prog * (pts.length - 1); c.strokeStyle = up ? "#31d46a" : "#ff3b3b"; c.lineWidth = H * 0.028; c.lineJoin = "round"; c.beginPath();
    let lx = 0, ly = 0; for (let i = 0; i <= Math.floor(n); i++) { const q = pts[i]; const y = up ? 1 - q[1] : q[1]; i ? c.lineTo(q[0] * W, y * H) : c.moveTo(q[0] * W, y * H); lx = q[0] * W; ly = y * H; }
    const i0 = Math.floor(n); if (i0 < pts.length - 1) { const a = pts[i0], b = pts[i0 + 1], r = n - i0; const x = lerp(a[0], b[0], r) * W, yy = (up ? 1 - lerp(a[1], b[1], r) : lerp(a[1], b[1], r)) * H; c.lineTo(x, yy); lx = x; ly = yy; }
    c.stroke(); c.fillStyle = up ? "#31d46a" : "#ff3b3b"; c.beginPath(); c.arc(lx, ly, H * 0.04, 0, 7); c.fill();
    if (big) { c.save(); c.translate(W * 0.5, H * 0.32); c.scale(bigK, bigK); c.fillStyle = "#ff3b3b"; c.strokeStyle = "#000"; c.lineWidth = H * 0.03; c.font = `900 ${H * 0.34}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.strokeText(big, 0, 0); c.fillText(big, 0, 0); c.restore(); }
  }} />
);

// Stairs (descending steps toward +x)
export const Stairs: React.FC<{ n: number; x0: number; dx: number; dy: number; z?: number; colors?: string[] }> = ({ n, x0, dx, dy, z = 0, colors }) => (
  <>{Array.from({ length: n }, (_, i) => <Box key={i} p={[x0 + i * dx, (n - i) * dy / 2 - 0.1, z]} s={[dx, (n - i) * dy, 2.2]} color={colors ? colors[i % colors.length] : "#e5483f"} />)}</>
);

export const Chip: React.FC<{ p: V3; s?: number; glow?: string; rot?: V3 }> = ({ p, s = 1, glow = "#35d36a", rot }) => (
  <group position={p} scale={s} rotation={rot}>
    <Box p={[0, 0, 0]} s={[1.3, 0.22, 1.3]} color={glow} />
    <Box p={[0, 0.2, 0]} s={[0.8, 0.18, 0.8]} color="#1c2a22" />
    {[-0.5, -0.2, 0.2, 0.5].map((x) => <React.Fragment key={x}><Box p={[x, -0.05, 0.75]} s={[0.1, 0.1, 0.25]} color="#d8d8e0" line={2} /><Box p={[x, -0.05, -0.75]} s={[0.1, 0.1, 0.25]} color="#d8d8e0" line={2} /></React.Fragment>)}
  </group>
);

// Screen-space overlay: soft light shaft + vignette + warm/cool grade
export const Grade: React.FC<{ t: number; shaft?: boolean; tint?: string }> = ({ t, shaft = true, tint = "rgba(255,200,120,0)" }) => (
  <>
    {shaft ? <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${112 + Math.sin(t * 0.5) * 2}deg, transparent 28%, rgba(255,236,140,.22) 34%, rgba(255,236,140,.22) 52%, transparent 58%)`, mixBlendMode: "screen" }} /> : null}
    <div style={{ position: "absolute", inset: 0, background: tint }} />
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(5,8,30,.45) 100%)" }} />
  </>
);

export const CamSet: React.FC<{ t: number; pos: V3; look: V3; fov?: number; roll?: number; kicks?: number[]; hand?: number; shakeAt?: [number, number, number] }> = ({ t, pos, look, fov = 64, roll = 0, kicks = [], hand = 1, shakeAt }) => (
  <Rig t={t} t0={0} t1={1} from={pos} to={pos} lookFrom={look} lookTo={look} fov={fov} roll={[roll, roll]} kicks={kicks} hand={hand} shakeAt={shakeAt} />
);


/* =====================================================================================================
   v8 LIGHTING MOODS: one rich colour mood per scene instead of flat primary light.
   3D:  <MoodLights mood/>  <MoodSky mood/>  <LightShafts mood/>  <Rain/>  <Splashes/>  <Embers/>
   2D:  <MoodGrade mood t/> inside the scene's AbsoluteFill, above the ThreeCanvas (grade + diagonal shafts + edge vignette + flash)
   Puppets: pass pose.lightDir = MOODS[mood].lightDir so the crescent shading agrees with the key light.
   Unlit surfaces (Surface / SPlane / CanvasPlane) ignore lights: tint their colours with moodTint(hex, mood) and let MoodGrade unify the rest.
   ===================================================================================================== */
export type MoodName = "golden" | "officeWarm" | "nightMoon" | "stormRain" | "dramatic";
type LightDef = [string, number, V3];
export type LightMood = {
  bg: string; sky: [string, string, string]; ambient: [string, number]; hemi: [string, string, number]; key: LightDef; fill: LightDef; rim: LightDef;
  lightDir: -1 | 0 | 1; shaft: string; shaftO: number; shaftDeg: number; tint: [string, string]; tintO: number; vignette: string; vigO: number; sun?: [string, number]; moon?: boolean;
};
export const MOODS: Record<MoodName, LightMood> = {
  golden: { bg: "#ffb46a", sky: ["#5a6fd0", "#ff9a6a", "#ffd890"], ambient: ["#ffd2a0", 0.85], hemi: ["#ffcf8a", "#6a4a8a", 0.6], key: ["#ffb052", 1.9, [-9, 4, 6]], fill: ["#8aa0ff", 0.35, [6, 3, 4]], rim: ["#ff8a5a", 0.8, [4, 5, -8]],
    lightDir: -1, shaft: "255,214,140", shaftO: 0.2, shaftDeg: 118, tint: ["rgba(255,165,70,.5)", "rgba(130,60,150,.32)"], tintO: 0.9, vignette: "60,25,10", vigO: 0.42, sun: ["#fff0b0", 1] },
  officeWarm: { bg: "#f3dcc0", sky: ["#8ec4ff", "#cfe6ff", "#fff1d8"], ambient: ["#fff0dc", 1.15], hemi: ["#fff6e8", "#8a7060", 0.45], key: ["#ffe0b0", 1.35, [-6, 8, 5]], fill: ["#a8c4ff", 0.45, [6, 4, 4]], rim: ["#ffd8a0", 0.4, [0, 6, -8]],
    lightDir: -1, shaft: "255,236,190", shaftO: 0.16, shaftDeg: 114, tint: ["rgba(255,200,140,.36)", "rgba(110,140,255,.14)"], tintO: 0.85, vignette: "45,26,14", vigO: 0.34 },
  nightMoon: { bg: "#141a46", sky: ["#070a24", "#1b2466", "#3a3f8a"], ambient: ["#5a6ab8", 0.75], hemi: ["#7f9cff", "#1a1a40", 0.5], key: ["#c8d8ff", 1.0, [7, 9, 4]], fill: ["#ffb060", 0.35, [-5, 2, 4]], rim: ["#9ab8ff", 0.7, [-3, 6, -8]],
    lightDir: 1, shaft: "170,200,255", shaftO: 0.12, shaftDeg: 66, tint: ["rgba(60,80,200,.45)", "rgba(20,16,70,.5)"], tintO: 0.9, vignette: "4,6,26", vigO: 0.58, moon: true },
  stormRain: { bg: "#3d4a63", sky: ["#1c2232", "#3a4660", "#6a7890"], ambient: ["#7d8aa8", 0.95], hemi: ["#9aa8c8", "#2a3040", 0.5], key: ["#c8d4ff", 0.8, [-4, 9, 5]], fill: ["#5a6a8a", 0.3, [6, 3, 4]], rim: ["#b0c8ff", 0.6, [3, 6, -8]],
    lightDir: -1, shaft: "200,215,255", shaftO: 0.05, shaftDeg: 105, tint: ["rgba(90,120,170,.45)", "rgba(30,40,70,.5)"], tintO: 0.9, vignette: "6,10,22", vigO: 0.56 },
  dramatic: { bg: "#1c1424", sky: ["#0c0814", "#2a1a3a", "#4a2a4a"], ambient: ["#8a7aa8", 0.45], hemi: ["#6a5a8a", "#100818", 0.3], key: ["#ffd9a0", 2.4, [-5, 10, 4]], fill: ["#4a5aff", 0.25, [6, 2, 3]], rim: ["#ff4a6a", 1.0, [5, 5, -6]],
    lightDir: -1, shaft: "255,230,180", shaftO: 0.26, shaftDeg: 108, tint: ["rgba(255,140,60,.28)", "rgba(60,20,90,.48)"], tintO: 0.9, vignette: "10,4,16", vigO: 0.64 },
};
const hexRgb = (h: string) => { const x = h.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((ch) => ch + ch).join("") : x, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
// multiply a base colour toward the mood's ambient colour (for unlit textures / canvases), k = 0..1
export const moodTint = (hex: string, mood: MoodName, k = 0.35) => { const [r, g, b] = hexRgb(hex), [ar, ag, ab] = hexRgb(MOODS[mood].ambient[0]); const f = (v: number, a: number) => Math.round(lerp(v, (v * a) / 255, k)); return `rgb(${f(r, ar)},${f(g, ag)},${f(b, ab)})`; };

export const MoodLights: React.FC<{ mood: MoodName; flash?: number; key?: number }> = ({ mood, flash = 0, key = 1 }) => {
  const M = MOODS[mood];
  return (<>
    <ambientLight color={M.ambient[0]} intensity={M.ambient[1] + flash * 1.2} />
    <hemisphereLight args={[M.hemi[0], M.hemi[1], M.hemi[2]]} />
    <directionalLight position={M.key[2]} color={M.key[0]} intensity={M.key[1] * key + flash * 2.5} />
    <directionalLight position={M.fill[2]} color={M.fill[0]} intensity={M.fill[1]} />
    <directionalLight position={M.rim[2]} color={M.rim[0]} intensity={M.rim[1]} />
  </>);
};

// cached static canvas textures for the mood helpers (kept local so kit.tsx stays import-cycle free)
const kitTex = new Map<string, THREE.CanvasTexture>();
const kTex = (key: string, px: [number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, wrap = false) => {
  const hit = kitTex.get(key); if (hit) return hit; const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; draw(cv.getContext("2d")!, px[0], px[1]);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } kitTex.set(key, t); return t;
};
const glowTex = (rgb: string) => kTex("kglow" + rgb, [128, 128], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, W / 2); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.35, `rgba(${rgb},.45)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); });

// far sky plane (gradient + optional sun / moon) for exteriors and windows
export const MoodSky: React.FC<{ mood: MoodName; p?: V3; s?: [number, number]; body?: [number, number] /* sun/moon position in uv */ }> = ({ mood, p = [0, 14, -60], s = [160, 70], body = [0.3, 0.62] }) => {
  const M = MOODS[mood];
  const tex = kTex("ksky" + mood + body.join(","), [64, 512], (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, M.sky[0]); g.addColorStop(0.55, M.sky[1]); g.addColorStop(1, M.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  const bx = p[0] + (body[0] - 0.5) * s[0], by = p[1] + (body[1] - 0.5) * s[1];
  return (<group>
    <mesh position={p}><planeGeometry args={s} /><meshBasicMaterial map={tex} fog={false} /></mesh>
    {M.sun ? <><mesh position={[bx, by, p[2] + 0.2]}><circleGeometry args={[4.2, 40]} /><meshBasicMaterial color={M.sun[0]} fog={false} /></mesh><mesh position={[bx, by, p[2] + 0.1]}><planeGeometry args={[30, 30]} /><meshBasicMaterial map={glowTex("255,190,110")} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.85} fog={false} /></mesh></> : null}
    {M.moon ? <><mesh position={[bx, by, p[2] + 0.2]}><circleGeometry args={[3.2, 40]} /><meshBasicMaterial color="#f4f1dc" fog={false} /></mesh><mesh position={[bx + 1.1, by + 0.6, p[2] + 0.25]}><circleGeometry args={[2.7, 40]} /><meshBasicMaterial color={M.sky[1]} fog={false} /></mesh><mesh position={[bx, by, p[2] + 0.1]}><planeGeometry args={[18, 18]} /><meshBasicMaterial map={glowTex("170,190,255")} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.6} fog={false} /></mesh></> : null}
  </group>);
};

// in-world diagonal light shafts (additive soft beams) from a window / door / gap, with a slow shimmer
export const LightShafts: React.FC<{ mood?: MoodName; rgb?: string; p: V3; t?: number; n?: number; len?: number; w?: number; tiltZ?: number; yaw?: number; o?: number; spread?: number }> = ({ mood, rgb, p, t = 0, n = 3, len = 9, w = 1.1, tiltZ, yaw = 0, o, spread = 1.3 }) => {
  const M = mood ? MOODS[mood] : undefined, col = rgb ?? M?.shaft ?? "255,236,190", op = o ?? (M ? M.shaftO * 2.2 : 0.35), tz = tiltZ ?? (M && M.lightDir > 0 ? -0.55 : 0.55); // key from the left -> beams fall down-right
  const tex = kTex("kshaft" + col, [64, 256], (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(${col},.95)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const g2 = c.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, "rgba(0,0,0,1)"); g2.addColorStop(0.5, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,1)"); c.globalCompositeOperation = "destination-out"; c.fillStyle = g2; c.fillRect(0, 0, W, H); });
  return (<group position={p} rotation={[0, yaw, 0]}>
    {Array.from({ length: n }, (_, i) => { const k = n === 1 ? 0 : i / (n - 1) - 0.5, wi = w * (0.7 + 0.5 * ((i * 37) % 10) / 10);
      return <group key={i} position={[k * spread * 2, 0, -i * 0.15]} rotation={[0, 0, tz]}><mesh position={[0, -len / 2, 0]}><planeGeometry args={[wi, len]} /><meshBasicMaterial map={tex} transparent opacity={op * (0.75 + 0.25 * Math.sin(t * 0.9 + i * 2.1))} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh></group>; })}
  </group>);
};

// screen-space mood grade (put after the ThreeCanvas): colour wash, diagonal shafts, subtle edge vignette, lightning/impact flash
export const MoodGrade: React.FC<{ mood: MoodName; t: number; shafts?: boolean; flash?: number; strength?: number }> = ({ mood, t, shafts, flash = 0, strength = 1 }) => {
  const M = MOODS[mood], sh = shafts ?? M.shaftO > 0.1, d = M.shaftDeg + Math.sin(t * 0.4) * 1.5;
  return (<>
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${M.tint[0]}, ${M.tint[1]})`, mixBlendMode: "soft-light", opacity: M.tintO * strength }} />
    {sh ? <AbsoluteFill style={{ background: `linear-gradient(${d}deg, transparent 22%, rgba(${M.shaft},${M.shaftO}) 30%, transparent 37%, transparent 44%, rgba(${M.shaft},${M.shaftO * 0.7}) 50%, transparent 56%, rgba(${M.shaft},${M.shaftO * 0.45}) 62%, transparent 68%)`, mixBlendMode: "screen", opacity: strength }} /> : null}
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 64% at 50% 44%, rgba(${M.vignette},0) 58%, rgba(${M.vignette},${M.vigO * strength}) 100%)` }} />
    {flash > 0 ? <AbsoluteFill style={{ background: "#eef4ff", mixBlendMode: "screen", opacity: Math.min(1, flash) * 0.85 }} /> : null}
  </>);
};

// lightweight rain: layered streak sheets (one cached texture, scrolled per sheet) + optional ground splashes
const rainTex = () => kTex("krain", [256, 512], (c, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 90; i++) { const x = ((i * 7919) % 997) / 997 * W, y = ((i * 104729) % 991) / 991 * H, L = 26 + (i % 5) * 9; c.strokeStyle = `rgba(215,228,255,${0.35 + (i % 4) * 0.13})`; c.lineWidth = 1.6 + (i % 3) * 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x - L * 0.18, y + L); c.stroke(); if (y + L > H) { c.beginPath(); c.moveTo(x, y - H); c.lineTo(x - L * 0.18, y - H + L); c.stroke(); } } }, true);
export const Rain: React.FC<{ t: number; c: V3; area: [number, number, number]; sheets?: number; speed?: number; o?: number; scale?: number }> = ({ t, c, area, sheets = 4, speed = 1, o = 0.75, scale = 1 }) => {
  const base = rainTex();
  const texs = useMemo(() => Array.from({ length: sheets }, () => { const x = base.clone(); x.needsUpdate = true; return x; }), [base, sheets]);
  return (<group position={c}>{texs.map((tx, i) => { const k = sheets === 1 ? 0.5 : i / (sheets - 1), z = (k - 0.5) * area[2];
    tx.repeat.set((area[0] / 6) / scale, (area[1] / 9) / scale); tx.offset.set(i * 0.37, (t * speed * (1.6 + i * 0.35)) % 1);
    return <mesh key={i} position={[0, area[1] / 2, z]}><planeGeometry args={[area[0], area[1]]} /><meshBasicMaterial map={tx} transparent opacity={o * (0.55 + 0.45 * k)} depthWrite={false} side={THREE.DoubleSide} /></mesh>; })}</group>);
};
export const Splashes: React.FC<{ t: number; c: V3; area: [number, number]; n?: number; color?: string }> = ({ t, c, area, n = 18, color = "rgba(225,235,255,.9)" }) => {
  const tex = kTex("ksplash" + color, [128, 64], (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = color; g.lineWidth = 6; g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - 4, H / 2 - 4, 0, 0, Math.PI * 2); g.stroke(); });
  return (<group position={c}>{Array.from({ length: n }, (_, i) => { const u = (t * 1.7 + i * 0.618) % 1, cyc = Math.floor(t * 1.7 + i * 0.618), x = (((i * 7.3 + cyc * 3.1) % 10) / 10 - 0.5) * area[0], z = (((i * 3.7 + cyc * 5.3) % 10) / 10 - 0.5) * area[1], r = 0.08 + u * 0.32;
    return <mesh key={i} position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[r * 2, r * 2]} /><meshBasicMaterial map={tex} transparent opacity={(1 - u) * 0.8} depthWrite={false} /></mesh>; })}</group>);
};
// rising embers / sparks / dust motes (additive sprites, deterministic in t)
export const Embers: React.FC<{ t: number; c: V3; area: [number, number, number]; n?: number; rgb?: string; r?: number; rise?: number; o?: number }> = ({ t, c, area, n = 22, rgb = "255,180,90", r = 0.07, rise = 0.35, o = 0.9 }) => {
  const tex = glowTex(rgb);
  return (<group position={c}>{Array.from({ length: n }, (_, i) => { const u = (t * rise * (0.6 + (i % 5) * 0.12) + i * 0.137) % 1, x = Math.sin(i * 12.9) * area[0] / 2 + Math.sin(t * 1.3 + i) * 0.12, z = Math.cos(i * 7.7) * area[2] / 2;
    return <Sprite key={i} p={[x, u * area[1], z]} s={r * 2 * (1.2 - u * 0.5)} tex={tex} o={o * Math.sin(u * Math.PI)} />; })}</group>);
};
// camera-facing additive sprite (quaternion copied after the camera moved this frame)
export const Sprite: React.FC<{ p: V3; s: number; tex: THREE.Texture; o?: number; additive?: boolean }> = ({ p, s, tex, o = 1, additive = true }) => {
  const { camera } = useThree(); const ref = React.useRef<THREE.Mesh>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.002) return null;
  return <mesh ref={ref} position={p}><planeGeometry args={[s, s]} /><meshBasicMaterial map={tex} transparent opacity={Math.min(1, o)} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={false} /></mesh>;
};

/* =====================================================================================================
   v9 CAPTIONS: clean bold white ROUNDED sans (Nunito Black, loaded in Root.tsx) with a thick round-joined black outline + soft drop,
   1-2 words per beat, one line (auto-fit), centred on y ~69 % inside the YouTube-Shorts safe zone: clear of the bottom title/subscribe
   strip (y > ~1010) and the right-hand action column (x > ~640, y 560-1160), so the text box is offset slightly left.
   ===================================================================================================== */
export const CAPTION = { centerY: 884, left: 56, right: 112, maxSize: 100, minSize: 58, font: "Nunito, Inter, Arial", outline: 7 };
const ring = (r: number, n = 16) => Array.from({ length: n }, (_, k) => `${(Math.cos((k / n) * Math.PI * 2) * r).toFixed(2)}px ${(Math.sin((k / n) * Math.PI * 2) * r).toFixed(2)}px 0 #000`).join(",");
const CAP_SHADOW = `${ring(CAPTION.outline)},${ring(CAPTION.outline * 0.55, 10)},0 ${CAPTION.outline + 5}px 0 rgba(0,0,0,.38)`;
export const captionSize = (text: string) => clamp((CAPTION_W() * 1.72) / Math.max(1, text.length), CAPTION.minSize, CAPTION.maxSize);
const CAPTION_W = () => 720 - CAPTION.left - CAPTION.right;
export const CaptionV9: React.FC<{ text: string; pop?: number /* 0..1 pop-in progress */ }> = ({ text, pop = 1 }) => {
  const fs = captionSize(text), sc = 0.72 + 0.28 * Easing.out(Easing.back(2.4))(clamp(pop));
  return <div style={{ position: "absolute", left: CAPTION.left, right: CAPTION.right, top: CAPTION.centerY - fs * 0.62, height: fs * 1.24, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: CAPTION.font, fontWeight: 900, fontSize: fs, lineHeight: 1, color: "#fff", whiteSpace: "nowrap", letterSpacing: 0.5, WebkitTextStroke: `${CAPTION.outline * 0.9}px #000`, paintOrder: "stroke fill", textShadow: CAP_SHADOW, transform: `scale(${sc})` }}>{text}</div>;
};
