// Face details layered on the shared noseless face2d.ts: glasses, facial hair, earrings. Drawn in head-local px.
// Glasses + facial hair run as the FaceSpec overlay (after eyes/brows, before the mouth); earrings run in headExtra.
import { ink, fillInk, C2 } from "../draw";
import type { FaceGeo, FaceState } from "../face2d";
import type { HeadCtx } from "../rig2d";

export type GlassesKind = "none" | "round" | "rect";
export type FacialHair = "none" | "mustache_curved" | "stubble" | "beard_short";

// thin frame, wide lenses: the wide_glossy sparkles must stay legible inside the lens
export function drawGlasses(c: C2, g: FaceGeo, kind: GlassesKind, col: string) {
  if (kind === "none") return;
  const lw = g.lw;
  const lens = (e: FaceGeo["eyes"][0]) => { const w = e.r * 1.28 * e.sx, hh = e.r * 1.2; c.beginPath();
    if (kind === "round") c.ellipse(e.x, e.y - e.r * 0.06, w, hh * 1.0, 0, 0, 7); else c.roundRect(e.x - w, e.y - hh * 1.02, w * 2, hh * 1.95, hh * 0.5); };
  const vis = g.eyes.filter((e) => e.vis);
  for (const e of vis) { lens(e); c.fillStyle = "rgba(220,235,245,0.14)"; c.fill(); }
  for (const e of vis) { lens(e); ink(c, lw * 0.95, col); }
  if (vis.length === 2) { const [e0, e1] = vis; c.beginPath(); c.moveTo(e0.x + e0.r * 1.28 * e0.sx, e0.y - e0.r * 0.35); c.quadraticCurveTo((e0.x + e1.x) / 2, e0.y - e0.r * 0.65, e1.x - e1.r * 1.28 * e1.sx, e1.y - e1.r * 0.35); ink(c, lw * 0.9, col); }
  const back = vis[0], tx = back.x - back.r * 1.28 * back.sx;
  if (g.k > 0.2) { const ex = (g.ear?.[0] ?? -g.a) + g.a * 0.1; c.beginPath(); c.moveTo(tx, back.y - back.r * 0.5); c.lineTo(ex, back.y - back.r * 0.35); ink(c, lw * 0.9, col); }
  else for (const s of [-1, 1]) { const e = s < 0 ? g.eyes[0] : g.eyes[1]; c.beginPath(); c.moveTo(e.x + s * e.r * 1.28, e.y - e.r * 0.5); c.lineTo(s * g.a * 0.98, e.y - e.r * 0.35); ink(c, lw * 0.9, col); }
}

export function drawFacialHair(c: C2, g: FaceGeo, kind: FacialHair, col: string) {
  const lw = g.lw, m = g.mouth, a = g.a, b = g.b;
  if (kind === "mustache_curved") { // thick curved shape where a nose would sit, drooping ends
    const w = 0.42 * a * m.sx, y = m.y - 0.17 * b;
    c.beginPath(); c.moveTo(m.x - w, y + 0.12 * b); c.quadraticCurveTo(m.x - w * 0.9, y - 0.1 * b, m.x - w * 0.2, y - 0.08 * b); c.quadraticCurveTo(m.x, y - 0.02 * b, m.x + w * 0.2, y - 0.08 * b);
    c.quadraticCurveTo(m.x + w * 0.9, y - 0.1 * b, m.x + w, y + 0.12 * b); c.quadraticCurveTo(m.x + w * 0.55, y + 0.02 * b, m.x, y + 0.06 * b); c.quadraticCurveTo(m.x - w * 0.55, y + 0.02 * b, m.x - w, y + 0.12 * b); c.closePath();
    fillInk(c, col, lw);
  }
  if (kind === "stubble") { // soft jaw shadow + a few ink specks (reads as a day's growth, never as dirt)
    c.save(); c.globalAlpha = 0.16; c.fillStyle = col; c.beginPath(); c.ellipse(m.x - 0.05 * a * g.k, m.y + 0.18 * b, 0.62 * a * m.sx + 0.1 * a * g.k, 0.32 * b, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = col; for (let i = 0; i < 9; i++) { const u = (i / 8) * 2 - 1, x = m.x + u * 0.48 * a * m.sx, y = m.y + 0.16 * b + (1 - u * u) * 0.14 * b + (i % 2) * 0.04 * b; c.beginPath(); c.arc(x, y, Math.max(1.1, lw * 0.22), 0, 7); c.fill(); }
  }
  if (kind === "beard_short") { // rounded short beard hugging the jaw; the mouth is drawn on top of it
    const w = 0.7 * a * m.sx + 0.12 * a * g.k, cx = m.x - 0.08 * a * g.k;
    c.beginPath(); c.moveTo(cx - w, m.y - 0.32 * b); c.quadraticCurveTo(cx - w * 1.02, m.y + 0.42 * b, cx, m.y + 0.5 * b); c.quadraticCurveTo(cx + w * 1.02, m.y + 0.42 * b, cx + w, m.y - 0.32 * b);
    c.quadraticCurveTo(cx + w * 0.7, m.y + 0.02 * b, cx + 0.2 * a, m.y - 0.12 * b); c.quadraticCurveTo(cx, m.y - 0.2 * b, cx - 0.2 * a, m.y - 0.12 * b); c.quadraticCurveTo(cx - w * 0.7, m.y + 0.02 * b, cx - w, m.y - 0.32 * b); c.closePath();
    fillInk(c, col, lw);
    c.beginPath(); c.ellipse(m.x, m.y + 0.03 * b, 0.26 * a * m.sx, 0.11 * b, 0, 0, 7); c.fillStyle = "#F8F7F4"; c.fill(); // lip patch keeps the mouth readable
  }
}

export function drawEarrings(h: HeadCtx, col: string, gold: string) {
  const { c, b, k, lw, ear, a } = h;
  const xs = k < 0.2 ? [-ear.x, ear.x] : [ear.x];
  for (const x of xs) { const y = ear.y + b * 0.2; c.beginPath(); c.arc(x, y + 0.04 * a, 0.07 * a, 0, 7); fillInk(c, col, lw * 0.6); c.beginPath(); c.arc(x, y - 0.04 * a, 0.03 * a, 0, 7); c.fillStyle = gold; c.fill(); }
}
export const faceOverlay = (glasses: GlassesKind, glassesCol: string, hair: FacialHair, hairCol: string) =>
  glasses === "none" && hair === "none" ? undefined : (c: C2, g: FaceGeo, f: FaceState) => { drawFacialHair(c, g, hair, hairCol); drawGlasses(c, g, glasses, glassesCol); void f; };
