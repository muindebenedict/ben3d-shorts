// Hybrid25D face pack 3 (TOI study, docs/studies/toi-2026-12.md). Additive: new eye modes, a parametric mouth that can be
// BLENDED (lip sync, chewing, trembling), and face / head overlays. face2d.ts asks this file only for modes it does not know,
// so every older expression keeps its pixels. Head-local px, origin = head centre, +x = facing side.
import { MOUTH_DARK, TONGUE, SWEAT, SPARK } from "./palette";
import type { FaceGeo, FaceSpec, FaceState } from "./face2d";
import { clamp01, hash, lerp } from "./motion";
import { ink, fillInk, C2 } from "./draw";

export type EyeMode3 = "lidded" | "wide_white" | "tearful" | "begging" | "squeeze" | "dizzy" | "star" | "heart" | "x_out" | "wink" | "closed_tight" | "dot";
export type MouthMode3 = "para" | "grit" | "grin_teeth" | "wavy" | "pout" | "yell" | "tongue_out" | "whistle" | "puffed" | "bite_lip" | "side_pull" | "cat_smile" | "chew" | "sob";
/** blendable mouth: w half width, h opening, lift corners (+ smile, - sad), round 0 (D, flat top) .. 1 (oval), teeth / tongue 0..1, dx sideways pull. Units: head half width */
export type MouthP = { w: number; h: number; lift: number; round: number; teeth: number; tongue: number; dx?: number };
export const MOUTH_REST: MouthP = { w: 0.23, h: 0, lift: 0.05, round: 0, teeth: 0, tongue: 0 };
export const mixMouth = (a: MouthP, b: MouthP, u: number): MouthP => ({ w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u), lift: lerp(a.lift, b.lift, u), round: lerp(a.round, b.round, u), teeth: lerp(a.teeth, b.teeth, u), tongue: lerp(a.tongue, b.tongue, u), dx: lerp(a.dx ?? 0, b.dx ?? 0, u) });

/** overlays: every value 0..1. On the face: tears, drop, gloom, bags, vein, scratch, dirt, chill, hatch, press (cheeks squashed), snot. Around the head: orbit (dizzy stars), steam, hearts, flying (sweat drops), question, exclaim, bulb, notes, flies, stink, fume */
export type FaceFx = "tears" | "drop" | "gloom" | "bags" | "vein" | "scratch" | "dirt" | "chill" | "hatch" | "press" | "snot" | "orbit" | "steam" | "hearts" | "flying" | "question" | "exclaim" | "bulb" | "notes" | "flies" | "stink" | "fume" | "tremble";
export type FaceFxState = Partial<Record<FaceFx, number>>;
const EYES3 = new Set<string>(["lidded", "wide_white", "tearful", "begging", "squeeze", "dizzy", "star", "heart", "x_out", "wink", "closed_tight", "dot"]);
export const isEye3 = (m: string): m is EyeMode3 => EYES3.has(m);
type Eye = FaceGeo["eyes"][0];

const starPath = (c: C2, r: number, n = 5, k = 0.45) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * k : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); };
const heartPath = (c: C2, r: number) => { c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.5, -r * 0.15, -r * 0.75, -r * 1.15, 0, -r * 0.4); c.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.15, 0, r * 0.9); c.closePath(); };
const dropPath = (c: C2, x: number, y: number, r: number) => { c.beginPath(); c.moveTo(x, y - r * 1.9); c.bezierCurveTo(x + r * 0.6, y - r * 0.8, x + r, y - r * 0.1, x + r, y + r * 0.35); c.arc(x, y + r * 0.35, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.1, x - r * 0.6, y - r * 0.8, x, y - r * 1.9); c.closePath(); };

export function drawEye3(c: C2, e: Eye, f: FaceState, spec: FaceSpec, lw: number, skin: string, flushPaint?: () => void) {
  const r = e.r, rx = r * 0.8 * e.sx, ry = r, inner = e.side < 0 ? 1 : -1, mode = f.eyes as string; c.save(); c.translate(e.x, e.y);
  const done = () => c.restore(), closed = (k: number) => { c.beginPath(); c.moveTo(-rx * 1.05, -ry * 0.05); c.quadraticCurveTo(0, ry * k, rx * 1.05, -ry * 0.05); ink(c, lw * 1.3); };
  if (mode === "squeeze") { c.beginPath(); c.moveTo(-inner * rx, -ry * 0.55); c.lineTo(inner * rx * 0.75, 0.05 * ry); c.lineTo(-inner * rx, ry * 0.6); ink(c, lw * 1.5); return done(); }          // > <
  if (mode === "x_out") { c.beginPath(); c.moveTo(-rx * 0.8, -ry * 0.7); c.lineTo(rx * 0.8, ry * 0.7); c.moveTo(rx * 0.8, -ry * 0.7); c.lineTo(-rx * 0.8, ry * 0.7); ink(c, lw * 1.6); return done(); }
  if (mode === "closed_tight") { closed(0.42); for (const d of [-0.5, 0.05, 0.6]) { c.beginPath(); c.moveTo(-inner * rx * 1.08, -ry * 0.05); c.lineTo(-inner * rx * 1.5, ry * d * 0.55 - ry * 0.1); ink(c, lw * 0.6); } c.beginPath(); c.moveTo(-rx * 0.7, -ry * 0.5); c.quadraticCurveTo(0, -ry * 0.18, rx * 0.7, -ry * 0.5); ink(c, lw * 0.65); return done(); }
  if (mode === "dot") { c.beginPath(); c.ellipse(0, 0, rx * 0.34, ry * 0.4, 0, 0, 7); c.fillStyle = spec.iris; c.fill(); ink(c, lw * 0.6); return done(); }
  if (mode === "wink" && e.side < 0) { c.beginPath(); c.moveTo(-rx * 1.05, ry * 0.2); c.quadraticCurveTo(0, -ry * 0.75, rx * 1.05, ry * 0.2); ink(c, lw * 1.4); return done(); }
  if (f.blink >= 0.98 && mode !== "dizzy") { closed(0.75); return done(); }
  const ball = () => { c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); };
  if (mode === "dizzy") { ball(); c.fillStyle = "#FFFFFF"; c.fill(); ink(c, lw * 0.8); c.beginPath(); for (let i = 0; i <= 44; i++) { const q = i / 44, a = q * Math.PI * 5 * inner + (f.look[0] ?? 0) * 6.28; const x = Math.cos(a) * rx * 0.82 * q, y = Math.sin(a) * ry * 0.82 * q; i ? c.lineTo(x, y) : c.moveTo(x, y); } ink(c, lw * 0.95); return done(); }
  if (mode === "star" || mode === "heart") { c.beginPath(); c.ellipse(0, 0, rx * 1.08, ry * 1.1, 0, 0, 7); c.fillStyle = "#FFFFFF"; c.fill(); ink(c, lw * 0.85); c.save(); c.scale(e.sx, 1); mode === "star" ? starPath(c, r * 0.72) : heartPath(c, r * 0.66); fillInk(c, mode === "star" ? "#FFC93C" : "#F0567A", lw * 0.7); c.restore(); c.beginPath(); c.ellipse(-rx * 0.28, -ry * 0.38, rx * 0.17, ry * 0.14, 0, 0, 7); c.fillStyle = "#fff"; c.fill(); return done(); }
  if (mode === "tearful" || mode === "begging") { // big glossy oval, trembling highlights, a water line that fills from below
    const R = mode === "begging" ? 1.22 : 1.1, wob = (f.fx?.tremble ?? 0) * 0.06 * r, X = rx * 1.02 * R, Y = ry * 1.08 * R; c.beginPath(); c.ellipse(0, -ry * 0.02, X, Y, 0, 0, 7); c.fillStyle = spec.iris; c.fill(); ink(c, lw * 0.95); c.save(); c.clip();
    const gr = c.createLinearGradient(0, -Y, 0, Y); gr.addColorStop(0.35, "rgba(150,140,230,0)"); gr.addColorStop(1, "rgba(150,170,250,0.75)"); c.fillStyle = gr; c.fillRect(-X, -Y, 2 * X, 2 * Y);
    c.fillStyle = "rgba(190,228,255,0.9)"; c.beginPath(); c.ellipse(wob, Y * 0.86, X * 0.86, Y * 0.3, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-X * 0.3 + wob, -Y * 0.42, X * 0.36, Y * 0.28, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(X * 0.34 - wob, Y * 0.2, X * 0.2, Y * 0.15, 0, 0, 7); c.fill(); c.beginPath(); c.arc(-X * 0.3 - wob, Y * 0.44, X * 0.1, 0, 7); c.fill(); c.restore(); return done(); }
  if (mode === "wide_white") { // full round white eye, small pupil: fright. pupil 0..1 scales the dot
    const pr = Math.min(rx, ry) * (f.pupil ?? 0.34), lx = f.look[0] * rx * 0.42, ly = f.look[1] * ry * 0.4; c.beginPath(); c.ellipse(0, 0, rx * 1.12, ry * 1.16, 0, 0, 7); c.fillStyle = "#FFFFFF"; c.fill(); ink(c, lw * 1.0);
    c.beginPath(); c.ellipse(lx, ly, pr * e.sx, pr, 0, 0, 7); c.fillStyle = spec.iris; c.fill(); c.beginPath(); c.arc(lx - pr * 0.3, ly - pr * 0.35, pr * 0.24, 0, 7); c.fillStyle = "#fff"; c.fill(); return done(); }
  // "lidded" (also the open eye of a wink): upper lid with a TILT (+ = inner end up: sad, - = inner end down: glare), lower lid push-up
  const lid = clamp01(Math.max(f.lid, f.blink)), tl = (f.lidTilt ?? 0) * -inner, under = clamp01(f.under ?? 0), y0 = -ry + 2 * ry * lid, slope = Math.tan(Math.max(-0.6, Math.min(0.6, tl)));
  ball(); c.fillStyle = "#FFFFFF"; c.fill(); c.save(); c.clip();
  const ir = Math.min(rx * 0.82, ry * 0.7) * (f.pupil ?? 1), ix = clamp01(0.5 + f.look[0] * 0.5) - 0.5, X = ix * (rx - ir * 0.6) * 1.6, Y = ry * 0.24 + f.look[1] * ry * (f.look[1] < 0 ? 0.5 : 0.22);
  c.beginPath(); c.arc(X, Y, ir, 0, 7); c.fillStyle = spec.iris; c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(X - ir * 0.35, Y - ir * 0.32, ir * 0.28, 0, 7); c.fill(); c.beginPath(); c.arc(X + ir * 0.4, Y + ir * 0.42, ir * 0.12, 0, 7); c.fill();
  const lidPath = (o: number) => { c.beginPath(); c.moveTo(-rx * 1.6, y0 - slope * rx * 1.6 + o); c.lineTo(rx * 1.6, y0 + slope * rx * 1.6 + o); c.lineTo(rx * 1.6, -ry * 2.4); c.lineTo(-rx * 1.6, -ry * 2.4); c.closePath(); };
  lidPath(ry * 0.26); c.fillStyle = "rgba(120,108,170,0.34)"; c.fill(); lidPath(0); c.fillStyle = skin; c.fill(); if (flushPaint) { c.save(); lidPath(0); c.clip(); c.translate(-e.x, -e.y); flushPaint(); c.restore(); }
  if (under > 0) { c.beginPath(); c.ellipse(0, ry * (2.05 - under * 0.95), rx * 1.5, ry, 0, 0, 7); c.fillStyle = skin; c.fill(); }
  c.restore(); ball(); ink(c, lw * 0.8);
  c.save(); c.beginPath(); c.ellipse(0, 0, rx * 1.32, ry * 1.12, 0, 0, 7); c.clip(); c.beginPath(); c.moveTo(-rx * 1.2, y0 - slope * rx * 1.2 + ry * 0.03); c.quadraticCurveTo(0, y0 - ry * 0.09, rx * 1.2, y0 + slope * rx * 1.2 + ry * 0.03); ink(c, lw * 1.85); if (under > 0) { c.beginPath(); c.ellipse(0, ry * (2.05 - under * 0.95), rx * 1.5, ry, 0, Math.PI * 1.16, Math.PI * 1.84); ink(c, lw * 0.95); } c.restore();
  if (spec.lashes) { const o = -inner; for (const d of [0, 1]) { c.beginPath(); c.moveTo(o * rx * 1.08, y0 + slope * o * rx); c.lineTo(o * rx * (1.42 + 0.1 * d), y0 + slope * o * rx - ry * (0.16 + 0.22 * d)); ink(c, lw * 0.7); } }
  done();
}

/** the blendable mouth at the current origin (mouth anchor). a = head half width, sx = turn squeeze */
export function drawMouthP(c: C2, p: MouthP, a: number, sx: number, lw: number) {
  const W = p.w * a * sx, H = Math.max(0, p.h) * a, L = p.lift * a, dx = (p.dx ?? 0) * a * sx, q = clamp01(p.round); c.save(); c.translate(dx, 0);
  if (H < 0.028 * a) { c.beginPath(); c.moveTo(-W, -L * 0.45); c.quadraticCurveTo(0, L * 1.25, W, -L * 0.45); ink(c, lw * 1.12); c.restore(); return; }
  const path = () => { c.beginPath(); if (q > 0.98) { c.ellipse(0, H * 0.42, W, H * 0.6, 0, 0, 7); return; } // corners follow lift; the top lip arcs up as the mouth rounds
    const top = -H * (0.1 + 0.42 * q), yc = -L * 0.55 * (1 - q) + H * 0.36 * q; c.moveTo(-W, yc); c.bezierCurveTo(-W * (0.55 + 0.4 * q), yc + top * 1.25, W * (0.55 + 0.4 * q), yc + top * 1.25, W, yc); c.bezierCurveTo(W * (0.92 + 0.1 * q), H * 1.18, -W * (0.92 + 0.1 * q), H * 1.18, -W, yc); c.closePath(); };
  path(); c.fillStyle = MOUTH_DARK; c.fill(); c.save(); path(); c.clip();
  if (p.tongue > 0) { c.fillStyle = TONGUE; c.beginPath(); c.ellipse(W * 0.06, H * (1.16 - 0.34 * p.tongue), W * 0.68, H * 0.44, 0, 0, 7); c.fill(); }
  if (p.teeth > 0) { c.fillStyle = "#FFFFFF"; c.fillRect(-W * 1.1, -H * 0.7, 2.2 * W, H * (0.62 + 0.3 * p.teeth)); c.beginPath(); c.moveTo(-W * 1.1, -H * 0.08 + H * 0.3 * p.teeth); c.lineTo(W * 1.1, -H * 0.08 + H * 0.3 * p.teeth); ink(c, lw * 0.5); }
  c.restore(); path(); ink(c, lw); c.restore();
}
const teethBlock = (c: C2, W: number, H: number, lw: number, n: number, bend = 0) => { const path = () => { c.beginPath(); c.moveTo(-W, -H * 0.5 - bend); c.quadraticCurveTo(0, -H * 0.5 + bend, W, -H * 0.5 - bend); c.quadraticCurveTo(W * 1.12, 0, W * 0.94, H * 0.5 - bend); c.quadraticCurveTo(0, H * 0.5 + bend, -W * 0.94, H * 0.5 - bend); c.quadraticCurveTo(-W * 1.12, 0, -W, -H * 0.5 - bend); c.closePath(); };
  path(); c.fillStyle = "#FFFFFF"; c.fill(); c.save(); path(); c.clip(); c.beginPath(); c.moveTo(-W * 1.1, -bend * 0.6); c.quadraticCurveTo(0, bend * 0.8, W * 1.1, -bend * 0.6); for (let i = 1; i < n; i++) { const x = -W + (2 * W * i) / n; c.moveTo(x, -H); c.lineTo(x, H); } ink(c, lw * 0.6); c.restore(); path(); ink(c, lw * 1.05); };

/** returns false for a mode it does not know. c is translated to the mouth anchor */
export function drawMouth3(c: C2, g: FaceGeo, f: FaceState, lw: number, skin: string): boolean {
  const a = g.a, sx = g.mouth.sx, w = 0.3 * a * sx, o = clamp01(f.open), P = (p: Partial<MouthP>) => drawMouthP(c, { ...MOUTH_REST, ...p }, a, sx, lw);
  switch (f.mouth as string) {
    case "para": P(f.mouthP ?? {}); return true;
    case "grit": teethBlock(c, w * 1.02, 0.16 * a, lw, 6); return true;
    case "grin_teeth": teethBlock(c, w * 1.3, 0.19 * a, lw, 7, 0.05 * a); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * w * 1.36, -0.05 * a, 0.06 * a, s > 0 ? -0.9 : Math.PI - 0.9, s > 0 ? 0.9 : Math.PI + 0.9); ink(c, lw * 0.7); } return true;
    case "wavy": c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, x = lerp(-w * 0.95, w * 0.95, u), y = 0.035 * a * Math.sin(u * Math.PI * 5 + (f.fx?.tremble ?? 0) * 2.4); i ? c.lineTo(x, y) : c.moveTo(x, y); } ink(c, lw * 1.15); return true;
    case "pout": c.beginPath(); c.moveTo(-w * 0.5, 0.05 * a); c.quadraticCurveTo(0, -0.1 * a, w * 0.5, 0.05 * a); ink(c, lw * 1.2); c.beginPath(); c.moveTo(-w * 0.28, 0.12 * a); c.quadraticCurveTo(0, 0.16 * a, w * 0.28, 0.12 * a); ink(c, lw * 0.7); return true;
    case "yell": P({ w: 0.36, h: 0.36 + 0.16 * o, lift: -0.03, round: 0.35, teeth: 0.5, tongue: 1 }); return true;
    case "sob": P({ w: 0.3, h: 0.2 + 0.14 * o, lift: -0.1, round: 0.12, teeth: 0.15, tongue: 0.8 }); return true;
    case "tongue_out": c.beginPath(); c.moveTo(-w * 0.95, -0.02 * a); c.quadraticCurveTo(0, 0.1 * a, w * 0.95, -0.02 * a); ink(c, lw * 1.1); c.beginPath(); c.moveTo(w * 0.05, 0.035 * a); c.lineTo(w * 0.05, 0.15 * a); c.arc(w * 0.38, 0.15 * a, w * 0.33, Math.PI, 0, true); c.lineTo(w * 0.71, 0.01 * a); fillInk(c, TONGUE, lw * 0.9); c.beginPath(); c.moveTo(w * 0.38, 0.06 * a); c.lineTo(w * 0.38, 0.15 * a); ink(c, lw * 0.5); return true;
    case "whistle": P({ w: 0.075, h: 0.12, round: 1 }); return true;
    case "puffed": for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.42 * a * sx, 0.0, 0.2 * a * sx, 0.17 * a, 0, 0, 7); c.fillStyle = skin; c.fill(); c.beginPath(); c.arc(s * 0.42 * a * sx, 0, 0.2 * a * sx, s > 0 ? -1.2 : Math.PI - 1.2, s > 0 ? 1.2 : Math.PI + 1.2); ink(c, lw * 0.8); c.fillStyle = "rgba(240,130,130,0.35)"; c.beginPath(); c.ellipse(s * 0.45 * a * sx, 0, 0.11 * a * sx, 0.09 * a, 0, 0, 7); c.fill(); } P({ w: 0.08, h: 0, lift: -0.02 }); return true;
    case "bite_lip": P({ w: 0.24, h: 0, lift: -0.03 }); c.beginPath(); c.roundRect(-w * 0.34, 0, w * 0.68, 0.075 * a, 0.02 * a); fillInk(c, "#FFFFFF", lw * 0.7); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 0.075 * a); ink(c, lw * 0.45); return true;
    case "side_pull": c.beginPath(); c.moveTo(-w * 0.55, 0.03 * a); c.quadraticCurveTo(w * 0.2, 0.05 * a, w * 0.95, -0.07 * a); ink(c, lw * 1.2); c.beginPath(); c.arc(w * 1.02, -0.07 * a, 0.055 * a, -1, 1.1); ink(c, lw * 0.7); return true;
    case "cat_smile": c.beginPath(); c.moveTo(-w * 0.9, -0.01 * a); c.quadraticCurveTo(-w * 0.45, 0.12 * a, 0, 0.0); c.quadraticCurveTo(w * 0.45, 0.12 * a, w * 0.9, -0.01 * a); ink(c, lw * 1.1); return true;
    case "chew": { const s = Math.sin(o * Math.PI * 2); P({ w: 0.17, h: 0, lift: 0.02 + 0.03 * s, dx: 0.05 * s }); c.beginPath(); c.ellipse((0.36 + 0.03 * s) * a * sx, -0.01 * a, 0.15 * a * sx, 0.12 * a, 0, 0, 7); c.fillStyle = skin; c.fill(); c.beginPath(); c.arc((0.36 + 0.03 * s) * a * sx, -0.01 * a, 0.14 * a * sx, -1.3, 1.3); ink(c, lw * 0.75); return true; }
  }
  return false;
}

/** overlays ON the face (after eyes, brows, mouth; before the hair) */
export function drawFaceFx(c: C2, g: FaceGeo, f: FaceState, lw: number, t: number) {
  const x = f.fx!, { a, b } = g, eyes = g.eyes.filter((e) => e.vis), n = (k: FaceFx) => clamp01(x[k] ?? 0);
  if (n("bags")) for (const q of eyes) { const k = n("bags"); c.save(); c.globalAlpha = Math.min(1, 0.35 + 0.65 * k); for (let i = 0; i < (k > 0.66 ? 2 : 1); i++) { c.beginPath(); c.ellipse(q.x, q.y + q.r * (0.62 + 0.2 * i), q.r * (0.98 - 0.12 * i) * q.sx, q.r * (0.5 + 0.22 * k), 0, 0.12, 3.02); c.quadraticCurveTo(q.x, q.y + q.r * (0.98 + 0.2 * i), q.x + q.r * 0.9 * q.sx, q.y + q.r * 0.7); c.fillStyle = "rgba(118,98,168,0.42)"; c.fill(); } c.beginPath(); c.arc(q.x, q.y + q.r * 0.46, q.r * 0.94 * q.sx, 0.5, 2.6); ink(c, lw * 0.62, "rgba(78,60,120,0.85)"); if (k > 0.5) { c.beginPath(); c.arc(q.x, q.y + q.r * 0.66, q.r * 0.86 * q.sx, 0.7, 2.4); ink(c, lw * 0.45, "rgba(78,60,120,0.6)"); } c.restore(); }
  if (n("gloom")) { const k = n("gloom"); c.save(); c.beginPath(); c.ellipse(0, 0, a * 0.985, b * 0.985, 0, 0, 7); c.clip(); const gr = c.createLinearGradient(0, -b, 0, b * 0.35); gr.addColorStop(0, `rgba(70,72,150,${0.72 * k})`); gr.addColorStop(0.6, `rgba(86,90,170,${0.34 * k})`); gr.addColorStop(1, "rgba(86,90,170,0)"); c.fillStyle = gr; c.fillRect(-a, -b, 2 * a, 1.6 * b); c.globalAlpha = 0.7 * k; for (let i = 0; i < 9; i++) { const X = a * (-0.72 + 0.18 * i); c.beginPath(); c.moveTo(X, -b); c.lineTo(X, -b * (0.32 - 0.16 * hash(i * 3.1))); ink(c, lw * 0.55, "#3F3B84"); } c.restore(); }
  if (n("chill")) { const k = n("chill"); c.save(); c.beginPath(); c.ellipse(0, 0, a * 0.985, b * 0.985, 0, 0, 7); c.clip(); const gr = c.createLinearGradient(0, b, 0, -b * 0.2); gr.addColorStop(0, `rgba(120,190,245,${0.62 * k})`); gr.addColorStop(1, "rgba(120,190,245,0)"); c.fillStyle = gr; c.fillRect(-a, -b, 2 * a, 2 * b); c.restore(); for (const q of eyes) { c.beginPath(); c.moveTo(q.x - q.r * 0.5, q.y - q.r * 1.15); c.lineTo(q.x - q.r * 0.3, q.y - q.r * 0.9); ink(c, lw * 0.5, "#8CC8F4"); } }
  if (n("hatch")) { c.save(); c.globalAlpha = n("hatch"); for (const q of eyes) for (let i = 0; i < 4; i++) { const X = q.x + (i - 1.5) * q.r * 0.34 * q.sx, Y = q.y + q.r * 1.55; c.beginPath(); c.moveTo(X, Y - q.r * 0.3); c.lineTo(X, Y + q.r * 0.26); ink(c, lw * 0.5, "rgba(90,74,140,0.75)"); } c.restore(); }
  if (n("scratch")) { c.save(); c.globalAlpha = n("scratch"); const q = eyes[0], X = q.x - 0.02 * a, Y = q.y + 0.44 * b; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(X + i * 0.09 * a - 0.07 * a, Y - 0.1 * b); c.lineTo(X + i * 0.09 * a + 0.05 * a, Y + 0.1 * b); ink(c, lw * 0.8, "#D8566A"); } c.restore(); }
  if (n("dirt")) { c.save(); c.globalAlpha = 0.5 * n("dirt"); c.fillStyle = "#8A6E52"; for (const [X, Y, R] of [[-0.62, 0.42, 0.13], [0.5, -0.42, 0.11], [0.3, 0.7, 0.09], [-0.32, -0.62, 0.08]]) { c.beginPath(); c.ellipse(X * a, Y * b, R * a, R * b * 0.7, 0.5, 0, 7); c.fill(); } c.restore(); }
  if (n("press")) { const k = n("press"), m = g.mouth; for (const s of [-1, 1]) { const X = m.x + s * (0.5 - 0.1 * k) * a * m.sx; c.beginPath(); c.moveTo(X, m.y - 0.2 * b * k); c.quadraticCurveTo(X - s * 0.16 * a * k, m.y, X, m.y + 0.18 * b * k); ink(c, lw * 0.85); c.save(); c.globalAlpha = 0.3 * k; c.fillStyle = "#F09A96"; c.beginPath(); c.ellipse(X + s * 0.07 * a, m.y, 0.1 * a, 0.13 * b, 0, 0, 7); c.fill(); c.restore(); } }
  if (n("tears")) { const k = n("tears"); for (const q of eyes) { const o = q.side < 0 ? 0 : 0.37, w = q.r * 0.24 * q.sx * (0.6 + 0.4 * k), y0 = q.y + q.r * 0.92, y1 = Math.min(b * 0.94, y0 + (b * 0.98 - y0) * (0.4 + 0.6 * k)), X = q.x + q.side * q.r * 0.22 * q.sx; // a stream with a rounded end + a bead running down it
      c.beginPath(); c.moveTo(X - w, y0); c.quadraticCurveTo(X - w * 1.25 + q.side * w * 0.8, (y0 + y1) / 2, X - w * 0.9 + q.side * w * 1.4, y1); c.arc(X + q.side * w * 1.4, y1, w * 0.95, Math.PI, 0, true); c.quadraticCurveTo(X + w * 1.25 + q.side * w * 0.8, (y0 + y1) / 2, X + w, y0); c.closePath(); c.save(); c.globalAlpha = 0.92; fillInk(c, "#A9DBFA", lw * 0.55); c.restore();
      const u = (t * 1.1 + o) % 1, Y = lerp(y0, y1, u * u); c.beginPath(); c.ellipse(X + q.side * w * 1.2 * u, Y, w * 0.5, w * 0.95, 0, 0, 7); c.fillStyle = "rgba(255,255,255,0.9)"; c.fill(); } }
  if (n("drop")) { const q = eyes[eyes.length - 1], u = n("drop"); dropPath(c, q.x + q.side * q.r * 0.2 * q.sx, lerp(q.y + q.r * 0.9, b * 0.82, u * u), q.r * 0.26); fillInk(c, "#A9DBFA", lw * 0.6); }
  if (n("snot")) { const m = g.mouth, R = 0.1 * a * n("snot") * (0.85 + 0.15 * Math.sin(t * 4)); c.beginPath(); c.arc(m.x + R * 0.8, m.y - 0.17 * b, R, 0, 7); c.save(); c.globalAlpha = 0.85; fillInk(c, "#CDEBFA", lw * 0.6); c.restore(); c.beginPath(); c.arc(m.x + R * 0.5, m.y - 0.17 * b - R * 0.35, R * 0.2, 0, 7); c.fillStyle = "#fff"; c.fill(); }
  if (n("vein")) { const k = n("vein") * (1 + 0.12 * Math.sin(t * 14)), X = -0.58 * a, Y = -0.58 * b, R = 0.15 * a * k; c.save(); c.translate(X, Y); c.rotate(0.15); for (let i = 0; i < 4; i++) { c.save(); c.rotate((i * Math.PI) / 2); c.beginPath(); c.moveTo(R * 0.28, -R); c.quadraticCurveTo(R * 0.3, -R * 0.3, R, -R * 0.28); ink(c, lw * 1.25, "#E0394F"); c.restore(); } c.restore(); }
}

/** overlays AROUND the head (after the hair and hat) */
export function drawHeadFx3(c: C2, a: number, b: number, f: FaceState, lw: number, t: number, facing: number) {
  const x = f.fx!, n = (k: FaceFx) => clamp01(x[k] ?? 0), M = Math.max(a, b);
  const pop = (k: number) => (k < 0.6 ? (k / 0.6) * 1.18 : 1.18 - 0.18 * ((k - 0.6) / 0.4));
  if (n("orbit")) for (let i = 0; i < 5; i++) { const q = (i / 5) * Math.PI * 2 + t * 4.2, z = Math.sin(q), s = (0.13 + 0.035 * z) * a * n("orbit"); c.save(); c.translate(Math.cos(q) * a * 1.02, -b * 1.18 + z * b * 0.2); c.rotate(t * 3 + i); c.globalAlpha = z < -0.3 ? 0.55 : 1; starPath(c, s); fillInk(c, i % 2 ? "#FFE27A" : SPARK, lw * 0.65); c.restore(); }
  if (n("steam")) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3 + (s > 0 ? 0.16 : 0)) % 1, R = (0.09 + 0.15 * u) * a * n("steam"); c.save(); c.globalAlpha = (1 - u) * 0.95; c.beginPath(); c.arc(s * (1.06 + 0.42 * u) * a, -0.05 * b - 0.34 * b * u, R, 0, 7); fillInk(c, "#FFFFFF", lw * 0.6); c.restore(); }
  if (n("fume")) for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1, R = (0.1 + 0.16 * u) * a * n("fume"); c.save(); c.globalAlpha = (1 - u) * 0.6; c.beginPath(); c.arc((hash(i * 2.3) - 0.5) * 1.1 * a + 0.1 * a * Math.sin(t * 5 + i), -b * (1.05 + 0.85 * u), R, 0, 7); c.fillStyle = i % 2 ? "#5E5A78" : "#7C7896"; c.fill(); c.restore(); }
  if (n("stink")) for (let i = 0; i < 4; i++) { const X = (-0.9 + 0.6 * i) * a, u = (t * 0.55 + i * 0.27) % 1; c.save(); c.globalAlpha = 0.75 * n("stink") * Math.sin(Math.PI * u); c.beginPath(); for (let j = 0; j <= 14; j++) { const v = j / 14, Y = -b * (0.8 + 0.55 * u) - v * 0.55 * b, W = 0.09 * a * Math.sin(v * 8 + t * 5 + i); j ? c.lineTo(X + W, Y) : c.moveTo(X + W, Y); } ink(c, lw * 1.5, "#8DB83C"); c.restore(); }
  if (n("flies")) for (let i = 0; i < 3; i++) { const q = t * (3.1 + i * 0.7) + i * 2.1, X = Math.cos(q) * a * (1.1 + 0.15 * i), Y = -b * 0.75 + Math.sin(q * 1.7) * b * 0.42, wg = 0.05 * a * (0.6 + 0.4 * Math.sin(t * 60 + i)); c.save(); c.globalAlpha = n("flies"); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X + s * 0.035 * a, Y - 0.035 * a, 0.045 * a, wg, s * 0.6, 0, 7); c.fillStyle = "rgba(210,225,245,0.8)"; c.fill(); } c.beginPath(); c.ellipse(X, Y, 0.045 * a, 0.035 * a, 0, 0, 7); c.fillStyle = "#2A2440"; c.fill(); c.restore(); }
  if (n("flying")) for (let i = 0; i < 6; i++) { const u = (t * 1.7 + i / 6) % 1, q = -Math.PI * (0.12 + (0.76 * i) / 5), R = M * (1.12 + 0.5 * u), X = Math.cos(q) * R, Y = Math.sin(q) * R + 0.22 * b * u * u; c.save(); c.translate(X, Y); c.rotate(q + Math.PI / 2); c.globalAlpha = n("flying") * (1 - u * 0.85); dropPath(c, 0, 0, 0.075 * a); fillInk(c, SWEAT, lw * 0.55); c.restore(); }
  if (n("hearts")) for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i / 4) % 1, X = (0.55 + 0.25 * Math.sin(i * 2.4)) * a * (i % 2 ? 1 : -1) + 0.1 * a * Math.sin(t * 4 + i), Y = -b * (0.95 + 0.75 * u); c.save(); c.translate(X, Y); c.rotate(0.2 * Math.sin(t * 3 + i)); c.globalAlpha = n("hearts") * Math.min(1, (1 - u) * 2); heartPath(c, (0.1 + 0.07 * hash(i * 5.1)) * a * Math.min(1, u * 6)); fillInk(c, "#F0567A", lw * 0.6); c.restore(); }
  if (n("notes")) for (let i = 0; i < 3; i++) { const u = (t * 0.55 + i / 3) % 1, X = (0.9 + 0.35 * u) * a + 0.08 * a * Math.sin(t * 4 + i * 2), Y = -b * (0.55 + 0.75 * u), s = 0.09 * a; c.save(); c.translate(X, Y); if (facing < 0) c.scale(-1, 1); c.globalAlpha = n("notes") * Math.min(1, (1 - u) * 2.2) * Math.min(1, u * 6); c.beginPath(); c.moveTo(s, 0); c.lineTo(s, -s * 2.6); c.quadraticCurveTo(s * 1.9, -s * 2.2, s * 1.9, -s * 1.3); ink(c, lw * 1.0); c.beginPath(); c.ellipse(0.1 * s, 0, s, s * 0.72, -0.35, 0, 7); c.fillStyle = "#3A2A78"; c.fill(); c.restore(); }
  const sign = (k: number, ch: string, col: string, dx: number) => { const s = pop(k); c.save(); c.translate(dx * a, -b * 1.42); if (facing < 0) c.scale(-1, 1); c.rotate(0.12); c.scale(s, s); c.font = `900 ${0.72 * a}px Inter, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = lw * 3.6; c.strokeStyle = "#271B52"; c.strokeText(ch, 0, 0); c.fillStyle = col; c.fillText(ch, 0, 0); c.restore(); };
  if (n("question")) sign(n("question"), "?", "#FFFFFF", 0.62); if (n("exclaim")) sign(n("exclaim"), "!", "#FFC93C", 0.55);
  if (n("bulb")) { const s = pop(n("bulb")) * 0.2 * a; c.save(); c.translate(0.15 * a, -b * 1.52); c.save(); c.globalAlpha = 0.5; const gr = c.createRadialGradient(0, 0, 0, 0, 0, s * 3); gr.addColorStop(0, "#FFE98A"); gr.addColorStop(1, "rgba(255,233,138,0)"); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, s * 3, 0, 7); c.fill(); c.restore(); for (let i = 0; i < 7; i++) { const q = -Math.PI * (0.02 + i * 0.16); c.beginPath(); c.moveTo(Math.cos(q) * s * 1.5, Math.sin(q) * s * 1.5); c.lineTo(Math.cos(q) * s * 1.95, Math.sin(q) * s * 1.95); ink(c, lw * 0.9, "#F2B632"); } c.beginPath(); c.arc(0, 0, s, 0.75, Math.PI - 0.75, true); c.lineTo(-s * 0.4, s * 1.15); c.lineTo(s * 0.4, s * 1.15); c.closePath(); fillInk(c, "#FFE27A", lw * 0.85); c.beginPath(); c.roundRect(-s * 0.42, s * 1.12, s * 0.84, s * 0.5, s * 0.14); fillInk(c, "#A9B4C4", lw * 0.7); c.restore(); }
}
/** overlays that change with time (the puppet canvas redraws at 15 fps while one is on) */
const LIVE: FaceFx[] = ["tears", "vein", "snot", "orbit", "steam", "fume", "stink", "flies", "flying", "hearts", "notes", "tremble"];
export const fxLive = (x?: FaceFxState) => !!x && LIVE.some((k) => (x[k] ?? 0) > 0);
/** deterministic per-frame tremble offset, -1..1 */
export const shiver = (t: number, seed = 0) => 2 * hash(Math.floor(t * 30) * 1.37 + seed * 7.1) - 1;
