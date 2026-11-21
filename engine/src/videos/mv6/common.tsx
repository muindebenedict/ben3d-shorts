// Shared pieces for MenVanishV6 (scene wrapper with 5 transitions, IK/world helpers, physics helpers, cast).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { INK } from "../../style/toon";
import { Look } from "../../style/puppet";
import { seg, lerp, clamp, V3, PERSON_H, charHeight } from "../../style/kit";

export const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI;
// OFF: silent pre-roll frames before the voice (tools/voice/trim.py PAD_IN = 0.30 s). Scene times below stay in
// voice time; the composition shifts them by OFF and the first scene shows its t < 0 state during the pre-roll.
export const OFF = 9;
export const H = PERSON_H, CH = charHeight(PERSON_H);
export type Ctx = { t: number; f: number };
export type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris";

export const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const s0 = Math.round(start * FPS) - (first ? 0 : LEAD), from = first ? 0 : s0 + OFF, dur = Math.round(end * FPS) - s0 + TAIL + (first ? OFF : 0);
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from - OFF) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, blur = !first && trans === "whip" ? (1 - ke) * 14 : 0;
  const clip = !first && trans === "iris" && k < 1 ? `circle(${(ke * 120).toFixed(1)}% at 50% 42%)` : undefined;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "whip" || trans === "iris" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 50, position: [0, 2, 8], near: 0.1, far: 260 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 58%, rgba(5,8,30,.38) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ---------- world <-> puppet helpers ---------- */
export const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
export const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
export const toLocal = (p: V3, w: V3, cam: V3, h = H, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
export const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, Hh: number) => { const g = c.createLinearGradient(0, 0, 0, Hh); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, Hh); };
export const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, Hh: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, Hh); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, Hh - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, Hh / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };

/* ---------- physics ---------- */
// ballistic drop from w0 with velocity v under gravity g onto floor y
export const drop = (w0: V3, v: V3, g: number, floor: number, d: number) => { const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, w0[1] - floor))) / g; const q = Math.min(Math.max(0, d), tl); return { p: [w0[0] + v[0] * q, Math.max(floor, w0[1] + v[1] * q - 0.5 * g * q * q), w0[2] + v[2] * q] as V3, tl, landed: d >= tl }; };
// jump-back reaction: anticipation squash -> parabolic hop -> landing squash
export const jumpBack = (t: number, j0: number, jd = 0.36, hgt = 0.45) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0, Easing.linear) : t < j0 + jd ? 0.12 : -0.2 * land; return { air, sq, jt: Easing.out(Easing.quad)(jt) }; };
// vanish ramp (0..1) starting at t0
export const vanishK = (t: number, t0: number, d = 0.32) => seg(t, t0, t0 + d, Easing.in(Easing.quad));
// braking to a stop at time te at position xs with cruise speed v and brake duration T (velocity-continuous)
export const brakeTo = (t: number, xs: number, te: number, v: number, T: number) => t >= te ? xs : t >= te - T ? xs - v * (te - t) * (te - t) / (2 * T) : xs - v * (te - t - T / 2);

/* ---------- cast (v6: heads are white; skin kept only for type compatibility) ---------- */
export const M: Record<string, Look> = {
  suit: { skin: "", body: "#2d3142", outfit: "suit", tie: "#e5233a", hair: "short", hairColor: "#1b1b2a" },
  hood: { skin: "", body: "#22a867", outfit: "hoodie", hair: "messy", hairColor: "#5a3420" },
  blaz: { skin: "", body: "#3f7bff", outfit: "blazer", shirt: "#fff", hair: "swept", hairColor: "#1b1b2a" },
  cap: { skin: "", body: "#ff7a29", outfit: "shirt", hat: "#e5233a", hatStyle: "cap", hair: "short", hairColor: "#111" },
  grey: { skin: "", body: "#7a54d6", outfit: "suit", tie: "#ffc23a", hair: "grey", glasses: true, mustache: "#a9aab4" },
  plaid: { skin: "", body: "#e5483f", outfit: "vest", shirt: "#f4efe2", pattern: "plaid", patternColor: "#7a1a10", hair: "short", hairColor: "#3b2416" },
  drv: { skin: "", body: "#2f8cff", outfit: "shirt", hair: "swept", hairColor: "#3b2416", glasses: true },
};
export const W: Record<string, Look> = {
  pink: { skin: "", body: "#ff4fa0", outfit: "blazer", shirt: "#fff", hair: "long", hairColor: "#3b2416", lashes: true },
  purple: { skin: "", body: "#7c4dff", outfit: "shirt", hair: "bob", hairColor: "#1a1010", lashes: true },
  teal: { skin: "", body: "#2fbfd0", outfit: "hoodie", hair: "pony", hairColor: "#111", lashes: true },
  yellow: { skin: "", body: "#ffc23a", outfit: "shirt", hair: "long", hairColor: "#c47a2a", lashes: true, glasses: true },
  red: { skin: "", body: "#e5483f", outfit: "blazer", shirt: "#ffe0a0", hair: "bob", hairColor: "#2a1a12", lashes: true },
  green: { skin: "", body: "#22a867", outfit: "vest", shirt: "#fff", hair: "long", hairColor: "#111", lashes: true },
  crew: { skin: "", body: "#1d2f66", outfit: "blazer", shirt: "#fff", tie: "#e5233a", hair: "bob", hairColor: "#3b2416", lashes: true, badge: "#ffc23a" },
  nurse: { skin: "", body: "#2fbfa0", outfit: "scrubs", hair: "pony", hairColor: "#3b2416", lashes: true, mask: "#bfe9ff" },
  atc: { skin: "", body: "#e5483f", outfit: "blazer", shirt: "#fff", hair: "bob", hairColor: "#2a1a12", lashes: true, headset: "#ffc23a", glasses: true },
};
export const SCI: Look = { skin: "", body: "#f4f6fb", outfit: "labcoat", shirt: "#7a54d6", hair: "pony", hairColor: "#c4652a", glasses: true, lashes: true, badge: "#2fd46a" };
export { seg, lerp, clamp };
export type { V3 };
