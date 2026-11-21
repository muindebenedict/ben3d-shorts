// Shared scene wrapper + helpers for the "every woman vanished" video (WomenVanish).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { INK } from "../../style/toon";
import { Look } from "../../style/puppet";
import { seg, lerp, clamp, V3 } from "../../style/kit";

export const FPS = 30, LEAD = 6, TAIL = 8, WALK = 3.4, PI = Math.PI;
export type Ctx = { t: number; f: number };
export type Trans = "ghost" | "zoom" | "flash" | "whip" | "iris" | "wipe" | "drop";

/* ---------- scene wrapper: 7 transition kinds (wipe = diagonal reveal, drop = slides down from the top) ---------- */
export const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.35, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 720 : 0, ty = !first && trans === "drop" ? -(1 - ke) * 1280 : 0;
  const blur = !first && (trans === "whip" || trans === "drop") ? (1 - ke) * 14 : 0;
  let clip: string | undefined;
  if (!first && trans === "iris" && k < 1) clip = `circle(${(ke * 120).toFixed(1)}% at 50% 42%)`;
  if (!first && trans === "wipe" && k < 1) { const a = ke * 220 - 20; clip = `polygon(0% 0%, ${a.toFixed(1)}% 0%, ${(a - 60).toFixed(1)}% 100%, 0% 100%)`; }
  const solid = first || trans === "whip" || trans === "iris" || trans === "wipe" || trans === "drop";
  return (
    <AbsoluteFill style={{ opacity: solid ? 1 : k, transform: `translate(${tx}px, ${ty}px) scale(${sc})`, clipPath: clip, background: bg, filter: `saturate(1.32) contrast(1.07) brightness(1.02)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 300 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fffbea", opacity: 0.9 * Math.sin(PI * clamp(f / (LEAD + 4))) }} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- helpers ---------- */
export const yawTo = (cam: V3, p: V3) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
// puppet-local (billboard) offset -> world, and back (IK hand targets in puppet-height units)
export const toWorld = (p: V3, loc: V3, cam: V3): V3 => { const y = yawTo(cam, p); return [p[0] + loc[0] * Math.cos(y) + loc[2] * Math.sin(y), p[1] + loc[1], p[2] - loc[0] * Math.sin(y) + loc[2] * Math.cos(y)]; };
export const toLocal = (p: V3, w: V3, cam: V3, h: number, flip = false): [number, number] => { const y = yawTo(cam, p); const lx = (w[0] - p[0]) * Math.cos(y) - (w[2] - p[2]) * Math.sin(y); return [(flip ? -lx : lx) / h, (w[1] - p[1]) / h]; };
export const grad = (...cols: string[]) => (c: CanvasRenderingContext2D, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
export const label = (txt: string, bg: string, fg: string, size = 70, border = true) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (border) { c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10); } c.fillStyle = fg; c.font = `900 ${size}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const ls = txt.split("\n"); ls.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * size * 1.08 + 3)); };
// ballistic drop: start w0, velocity v, gravity g, floor y. returns pos and landing time
export const drop = (w0: V3, v: V3, g: number, floor: number, d: number) => { const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, w0[1] - floor))) / g; const q = Math.min(Math.max(0, d), tl); return { p: [w0[0] + v[0] * q, Math.max(floor, w0[1] + v[1] * q - 0.5 * g * q * q), w0[2] + v[2] * q] as V3, tl, landed: d >= tl }; };
// jump-back reaction (anticipation squash -> parabolic hop -> landing squash)
export const jumpBack = (t: number, j0: number, jd = 0.38, hgt = 0.5) => { const jt = clamp((t - j0) / jd); const air = t > j0 && t < j0 + jd ? Math.sin(jt * PI) * hgt : 0; const land = t >= j0 + jd ? Math.max(0, 1 - (t - j0 - jd) / 0.2) : 0; const sq = t < j0 - 0.12 ? 0 : t < j0 ? -0.15 * seg(t, j0 - 0.12, j0, Easing.linear) : t < j0 + jd ? 0.12 : -0.2 * land; return { air, sq, jt: Easing.out(Easing.quad)(jt) }; };
// coasting object after its pusher vanishes: x0 + v0 (1 - e^-kt) / k
export const coast = (x0: number, v0: number, k: number, d: number) => x0 + v0 * (1 - Math.exp(-k * Math.max(0, d))) / k;
// vanish ramp for a character starting at t0
export const vk = (t: number, t0: number, dur = 0.32) => seg(t, t0, t0 + dur, Easing.in(Easing.quad));

export const women: Look[] = [
  { skin: "", body: "#ff4fa0", outfit: "blazer", shirt: "#fff", hair: "long", hairColor: "#3b2416", lashes: true },
  { skin: "", body: "#7c4dff", outfit: "shirt", hair: "bob", hairColor: "#1a1010", lashes: true },
  { skin: "", body: "#2fbfd0", outfit: "hoodie", hair: "pony", hairColor: "#111", lashes: true },
  { skin: "", body: "#ffc23a", outfit: "shirt", hair: "long", hairColor: "#c47a2a", lashes: true, glasses: true },
  { skin: "", body: "#e5483f", outfit: "blazer", shirt: "#ffe0a0", hair: "bob", hairColor: "#2a1a12", lashes: true },
];
export const men: Look[] = [
  { skin: "", body: "#2d3142", outfit: "suit", tie: "#e5233a", hair: "short", hairColor: "#1b1b2a" },
  { skin: "", body: "#22a867", outfit: "hoodie", hair: "messy", hairColor: "#5a3420" },
  { skin: "", body: "#3f7bff", outfit: "shirt", hair: "swept", hairColor: "#111", glasses: true },
  { skin: "", body: "#ff7a29", outfit: "vest", shirt: "#f4efe2", pattern: "plaid", patternColor: "#7a1a10", hair: "short", hairColor: "#3b2416", mustache: "#3b2416" },
  { skin: "", body: "#8a5ad8", outfit: "leather", hair: "grey" },
];
export const nurses: Look[] = [
  { skin: "", body: "#3fbfae", outfit: "scrubs", hair: "bob", hairColor: "#2a1a12", lashes: true },
  { skin: "", body: "#ff7aa8", outfit: "scrubs", hair: "pony", hairColor: "#111", lashes: true },
  { skin: "", body: "#9a7aff", outfit: "scrubs", hair: "long", hairColor: "#c47a2a", lashes: true },
];
export const doc: Look = { skin: "", body: "#f4f6fb", outfit: "labcoat", shirt: "#3f7bff", hair: "short", hairColor: "#1b1b2a", badge: "#e5233a" };
