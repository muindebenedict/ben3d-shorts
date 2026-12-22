// Hybrid25D cast library: extra glasses, facial hair, age lines, state marks (scuff / swell that fades over beats) and small
// hand props. Same frames as parts/face.ts and parts/props.ts. Additive only.
import { ink, fillInk, band, dot, C2 } from "../draw";
import type { FaceGeo } from "../face2d";
import type { HeadCtx } from "../rig2d";
import { INK } from "../palette";

export type GlassesKind2 = "thin_round" | "square_thick" | "oversized" | "half_moon" | "pushed_up";
export type FacialHair2 = "goatee" | "beard_full";
export type Mark2 = "laugh_lines" | "eye_bags" | "cheek_lines" | "beauty_spot";
/** a mark that stays after a gag: k 1 = fresh, fades to 0 over later beats */
export type StateMark = { kind: "scuff" | "swell" | "bandage" | "tired"; k: number };

const LENS: Record<string, { w: number; h: number; lw: number; r: number; dy: number; fill: string }> = {
  thin_round: { w: 1.22, h: 1.16, lw: 0.6, r: 1, dy: -0.04, fill: "rgba(220,235,245,0.12)" }, square_thick: { w: 1.42, h: 1.24, lw: 1.7, r: 0.34, dy: -0.02, fill: "rgba(220,235,245,0.16)" },
  oversized: { w: 1.72, h: 1.62, lw: 1.5, r: 1, dy: 0.02, fill: "rgba(206,232,248,0.26)" }, half_moon: { w: 1.16, h: 0.72, lw: 0.8, r: 0.6, dy: 0.42, fill: "rgba(220,235,245,0.16)" } };
export function drawGlasses2(c: C2, g: FaceGeo, kind: string, col: string) {
  const L = LENS[kind]; if (!L) return; const lw = g.lw * L.lw, vis = g.eyes.filter((e) => e.vis);
  const X = (i: number) => { const e = vis[i], w = e.r * L.w * e.sx; if (vis.length < 2) return { x: e.x, w }; const o = vis[1 - i], gap = Math.abs(o.x - e.x) - w - o.r * L.w * o.sx; return { x: e.x + (gap < g.lw * 2 ? Math.sign(e.x - o.x) * (g.lw * 2 - gap) * 0.5 : 0), w }; }; // wide frames never overlap at the bridge
  const lens = (i: number) => { const e = vis[i], { x, w } = X(i), h = e.r * L.h, y = e.y + e.r * L.dy; c.beginPath(); if (L.r === 1) c.ellipse(x, y, w, h, 0, 0, 7); else c.roundRect(x - w, y - h, 2 * w, 2 * h, Math.min(w, h) * L.r); };
  vis.forEach((_, i) => { lens(i); c.fillStyle = L.fill; c.fill(); lens(i); ink(c, lw, col); });
  if (kind === "oversized") vis.forEach((e, i) => { const { x, w } = X(i); c.beginPath(); c.moveTo(x - w * 0.55, e.y - e.r * 0.75); c.lineTo(x - w * 0.2, e.y - e.r * 1.2); ink(c, g.lw * 0.9, "rgba(255,255,255,0.9)"); });
  const y0 = vis[0].y + vis[0].r * (L.dy - 0.2); if (vis.length === 2) { const a = X(0), b = X(1); c.beginPath(); c.moveTo(a.x + a.w, y0); c.quadraticCurveTo((a.x + b.x) / 2, y0 - vis[0].r * 0.25, b.x - b.w, y0); ink(c, lw, col); }
  if (g.k > 0.2) { const a = X(0); c.beginPath(); c.moveTo(a.x - a.w, y0); c.lineTo((g.ear?.[0] ?? -g.a) + g.a * 0.1, y0 + g.b * 0.04); ink(c, lw * 0.9, col); }
  else vis.forEach((_, i) => { const { x, w } = X(i), s = i ? 1 : -1; c.beginPath(); c.moveTo(x + s * w, y0); c.lineTo(s * g.a * 0.98, y0 + g.b * 0.03); ink(c, lw * 0.9, col); });
}
/** glasses parked on top of the forehead / hair (drawn after the hair) */
export function drawPushedUp(h: HeadCtx, col: string) {
  const { c, a, b, k, lw } = h, y = -0.68 * b, r = 0.25 * a, cx = 0.22 * a * k, xs = [cx - 0.33 * a, cx + 0.33 * a * (1 - 0.25 * k)];
  c.beginPath(); c.moveTo(xs[0] - r, y); c.lineTo(-1.0 * a, y + 0.14 * b); c.moveTo(xs[1] + r * (1 - 0.3 * k), y); c.lineTo(0.98 * a, y + 0.16 * b); ink(c, lw * 1.3, col);
  xs.forEach((x, i) => { c.beginPath(); c.ellipse(x, y, r * (i ? 1 - 0.3 * k : 1), r * 0.86, 0, 0, 7); c.fillStyle = "rgba(190,226,244,0.72)"; c.fill(); ink(c, lw * 1.4, col); c.beginPath(); c.moveTo(x - r * 0.4, y + r * 0.1); c.lineTo(x + r * 0.05, y - r * 0.45); ink(c, lw * 0.8, "#FFFFFF"); }); c.beginPath(); c.moveTo(xs[0] + r, y - r * 0.1); c.lineTo(xs[1] - r * (1 - 0.3 * k), y - r * 0.1); ink(c, lw * 1.2, col);
}
export function drawFacialHair2(c: C2, g: FaceGeo, kind: string, col: string) {
  const { lw, a, b, k } = g, m = g.mouth;
  if (kind === "goatee") { const w = 0.27 * a * m.sx; c.beginPath(); c.moveTo(m.x - w, m.y + 0.1 * b); c.quadraticCurveTo(m.x - w * 0.95, m.y + 0.46 * b, m.x, m.y + 0.52 * b); c.quadraticCurveTo(m.x + w * 0.95, m.y + 0.46 * b, m.x + w, m.y + 0.1 * b); c.quadraticCurveTo(m.x, m.y + 0.24 * b, m.x - w, m.y + 0.1 * b); c.closePath(); fillInk(c, col, lw * 0.9);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(m.x + s * 0.02 * a, m.y - 0.15 * b); c.quadraticCurveTo(m.x + s * 0.24 * a * m.sx, m.y - 0.2 * b, m.x + s * 0.34 * a * m.sx, m.y - 0.03 * b); ink(c, lw * 2.1, col); } }
  if (kind === "beard_full") { const L = -0.96 * a - 0.03 * a * k, R = (0.96 - 0.06 * k) * a, y0 = -0.02 * b, my = m.y;
    c.beginPath(); c.moveTo(L, y0); c.quadraticCurveTo(L * 0.98, 0.82 * b, -0.42 * a, 1.08 * b); c.quadraticCurveTo(0.02 * a, 1.24 * b, 0.46 * a, 1.08 * b); c.quadraticCurveTo(R * 0.99, 0.82 * b, R, y0); c.quadraticCurveTo(R * 0.86, 0.3 * b, m.x + 0.4 * a * m.sx, my - 0.17 * b); c.quadraticCurveTo(m.x, my - 0.3 * b, m.x - 0.4 * a * m.sx, my - 0.17 * b); c.quadraticCurveTo(L * 0.8, 0.34 * b, L, y0); c.closePath(); fillInk(c, col, lw);
    for (const [x, y] of [[-0.55, 0.62], [-0.2, 0.92], [0.2, 0.94], [0.55, 0.66]]) { c.beginPath(); c.moveTo(x * a, y * b); c.quadraticCurveTo((x + 0.02) * a, (y + 0.08) * b, (x + 0.09) * a, (y + 0.11) * b); ink(c, lw * 0.5, "rgba(255,240,220,0.4)"); }
    c.beginPath(); c.ellipse(m.x, my + 0.02 * b, 0.27 * a * m.sx, 0.11 * b, 0, 0, 7); c.fillStyle = "#F8F7F4"; c.fill(); }
}
/** age + character marks that sit on the bare face */
export function drawMarks2(c: C2, g: FaceGeo, marks: string[], col = "rgba(70,50,96,0.55)") {
  const { a, b, lw } = g, m = g.mouth;
  if (marks.includes("laugh_lines")) for (const s of g.k > 0.7 ? [-1] : [-1, 1]) { const x = m.x + s * 0.46 * a * m.sx; c.beginPath(); c.moveTo(x - s * 0.06 * a, m.y - 0.24 * b); c.quadraticCurveTo(x + s * 0.06 * a, m.y - 0.08 * b, x - s * 0.01 * a, m.y + 0.1 * b); ink(c, lw * 0.6, col); }
  if (marks.includes("eye_bags")) for (const e of g.eyes) if (e.vis) { c.beginPath(); c.arc(e.x, e.y + e.r * 0.5, e.r * 0.86 * e.sx, 0.6, 2.4); ink(c, lw * 0.55, col); }
  if (marks.includes("cheek_lines")) for (const s of [-1, 1]) { const e = g.eyes[s < 0 ? 0 : 1]; if (!e.vis) continue; for (const d of [0, 0.12]) { c.beginPath(); c.moveTo(e.x + s * e.r * 1.25, e.y + (0.1 + d) * b); c.lineTo(e.x + s * (e.r * 1.25 + 0.1 * a), e.y + (0.05 + d * 1.5) * b); ink(c, lw * 0.5, col); } }
  if (marks.includes("beauty_spot")) dot(c, m.x + 0.34 * a * m.sx, m.y - 0.04 * b, 0.022 * a, "#4A3040", 0.5);
}
/** persistent gag mark on the near cheek */
export function drawStateMark(c: C2, g: FaceGeo, s: StateMark) {
  if (s.k <= 0.01) return; const { a, b, lw } = g, e = g.eyes[0], x = e.x - 0.05 * a, y = e.y + 0.46 * b; c.save(); c.globalAlpha = Math.min(1, s.k);
  if (s.kind === "tired") for (const q of g.eyes) if (q.vis) { c.beginPath(); c.ellipse(q.x, q.y + q.r * 0.62, q.r * 0.96 * q.sx, q.r * 0.62, 0, 0.12, 3.02); c.quadraticCurveTo(q.x, q.y + q.r * 0.98, q.x + q.r * 0.9 * q.sx, q.y + q.r * 0.7); c.fillStyle = "rgba(118,98,168,0.5)"; c.fill(); c.beginPath(); c.arc(q.x, q.y + q.r * 0.46, q.r * 0.9 * q.sx, 0.55, 2.55); ink(c, lw * 0.6, "rgba(78,60,120,0.8)"); } // dark circles under both eyes
  if (s.kind === "swell") { const r = 0.2 * a * (0.7 + 0.3 * s.k); c.beginPath(); c.ellipse(x, y, r, r * 0.86, 0, 0, 7); c.fillStyle = "#F48C8C"; c.fill(); ink(c, lw * 0.6, "#C9485A"); c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.26, 0, 7); c.fillStyle = "rgba(255,255,255,0.7)"; c.fill(); }
  if (s.kind === "scuff") { c.beginPath(); c.ellipse(x, y, 0.2 * a, 0.14 * b, 0, 0, 7); c.fillStyle = "rgba(240,120,120,0.35)"; c.fill(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 0.065 * a - 0.035 * a, y + 0.07 * b); c.lineTo(x + i * 0.065 * a + 0.035 * a, y - 0.07 * b); ink(c, lw * 0.75, "#C9485A"); } }
  if (s.kind === "bandage") { c.translate(x, y); c.rotate(-0.4); c.beginPath(); c.roundRect(-0.2 * a, -0.07 * a, 0.4 * a, 0.14 * a, 0.07 * a); fillInk(c, "#EFC089", lw * 0.8); c.beginPath(); c.roundRect(-0.07 * a, -0.07 * a, 0.14 * a, 0.14 * a, 0.01 * a); fillInk(c, "#FBE3C4", lw * 0.4); }
  c.restore();
}

// ---------- small hand props ----------
export type PropKind2 = "pennant" | "phone" | "cheer_sign" | "notebook_open" | "pen" | "phone_film" | "thermos" | "scrap" | "sam_notebook";
export const isProp2 = (k: string): k is PropKind2 => k === "pennant" || k === "phone" || k === "cheer_sign" || k === "notebook_open" || k === "pen" || k === "phone_film" || k === "thermos" || k === "scrap" || k === "sam_notebook";
export function drawProp2(c: C2, kind: PropKind2, x: number, y: number, H: number, lw: number, t: number, side: "pre" | "post") {
  if (kind === "pennant" && side === "pre") { const w = Math.sin(t * 7) * 0.012 * H; c.save(); c.translate(x, y); if (x < 0) c.scale(-1, 1); c.rotate(0.12); band(c, () => { c.beginPath(); c.moveTo(0, 0.05 * H); c.lineTo(0, -0.24 * H); }, 0.012 * H, "#8A5E3A", lw * 0.8);
    const f = () => { c.beginPath(); c.moveTo(0.006 * H, -0.24 * H); c.quadraticCurveTo(0.08 * H, -0.225 * H + w, 0.15 * H, -0.18 * H + w); c.quadraticCurveTo(0.08 * H, -0.155 * H + w * 0.6, 0.006 * H, -0.12 * H); c.closePath(); }; f(); fillInk(c, "#E2503E", lw); c.save(); f(); c.clip(); c.fillStyle = "#FFE9BF"; c.fillRect(0, -0.26 * H, 0.03 * H, 0.2 * H); c.restore(); c.beginPath(); c.arc(0.062 * H, -0.182 * H + w * 0.3, 0.016 * H, 0, 7); c.fillStyle = "#FFE9BF"; c.fill(); c.restore(); }
  if (kind === "phone" && side === "post") { c.save(); c.translate(x + 0.004 * H, y - 0.03 * H); c.rotate(-0.16); c.beginPath(); c.roundRect(-0.021 * H, -0.045 * H, 0.042 * H, 0.085 * H, 0.008 * H); fillInk(c, "#3B4568", lw * 0.9); c.beginPath(); c.arc(-0.008 * H, -0.032 * H, 0.006 * H, 0, 7); c.fillStyle = "#BFE2F6"; c.fill(); c.restore(); }
  if (kind === "pen" && side === "post") { c.save(); c.translate(x, y); c.rotate(0.62); c.beginPath(); c.roundRect(-0.009 * H, -0.075 * H, 0.018 * H, 0.125 * H, 0.008 * H); fillInk(c, "#2F79C2", lw * 0.7); c.beginPath(); c.moveTo(-0.008 * H, 0.05 * H); c.lineTo(0, 0.068 * H); c.lineTo(0.008 * H, 0.05 * H); c.closePath(); fillInk(c, "#F4EFE2", lw * 0.6); c.restore(); }
  if (kind === "phone_film" && side === "post") { c.save(); c.translate(x + 0.012 * H, y - 0.035 * H); c.rotate(-0.08); c.beginPath(); c.roundRect(-0.03 * H, -0.062 * H, 0.06 * H, 0.112 * H, 0.011 * H); fillInk(c, "#2B3350", lw * 0.9); c.beginPath(); c.arc(-0.013 * H, -0.044 * H, 0.0085 * H, 0, 7); fillInk(c, "#BFE2F6", lw * 0.35); c.beginPath(); c.arc(0.013 * H, -0.044 * H, 0.005 * H, 0, 7); c.fillStyle = "#FF4B3E"; c.fill(); c.restore(); }
  if (kind === "sam_notebook") { // Sam's green notebook, closed: the same cover as the full-frame close-up (hud2 drawCover), in its 1000 x 1360 page units
    if (side !== "post") return; c.save(); c.translate(x + 0.015 * H, y - 0.012 * H); c.rotate(-0.1); const k = (0.098 * H) / 1000; c.scale(k, k); c.translate(-520, -680); const L = lw / k, R = "#D9483A", B = "#2C3A66", F = "Inter, Arial, sans-serif";
    c.beginPath(); c.roundRect(34, 26, 996, 1368, 60); fillInk(c, "#FFFDF4", L * 0.8); c.beginPath(); c.roundRect(-4, -4, 1004, 1368, 70); fillInk(c, "#4F8F5B", L * 0.95); c.fillStyle = "rgba(20,60,30,0.2)"; c.fillRect(L * 0.5, 40, 90, 1280);
    c.beginPath(); c.roundRect(120, 200, 760, 440, 26); fillInk(c, "#FFFDF4", L * 0.55); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = B; c.font = `900 92px ${F}`; c.fillText("MAGNET GLIDER", 500, 306, 690); c.fillStyle = R; c.font = `900 124px ${F}`; c.fillText("SAM + YOU", 500, 462, 690); c.beginPath(); c.moveTo(200, 566); c.lineTo(800, 560); ink(c, L * 0.42, R);
    c.save(); c.translate(660, 1040); c.rotate(-0.12); c.beginPath(); c.roundRect(-240, -100, 480, 200, 20); ink(c, L * 0.42, R); c.fillStyle = R; c.font = `900 96px ${F}`; c.fillText("2:14 a.m.", 0, 6, 420); c.restore();
    for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(1004, 120 + i * 186, 58, 24, 0, 0, 7); fillInk(c, "#C9CED6", L * 0.4); } c.restore(); return; }
  if (kind === "scrap" && side === "post") { c.save(); c.translate(x + 0.012 * H, y - 0.006 * H); c.rotate(-0.25); const w = 0.05 * H, h = 0.036 * H; c.beginPath(); c.moveTo(-w, -h); c.lineTo(w * 0.9, -h * 1.1); c.lineTo(w, h * 0.8); c.lineTo(-w * 0.8, h); c.closePath(); fillInk(c, "#C79A62", lw * 0.85); c.strokeStyle = "rgba(90,60,30,0.55)"; c.lineWidth = lw * 0.35; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-w * 0.8, i * h * 0.36); c.lineTo(w * 0.85, i * h * 0.36 - h * 0.05); c.stroke(); } c.restore(); return; } // a tiny leftover piece of booth cardboard
  if (kind === "thermos" && side === "post") { c.save(); c.translate(x + 0.01 * H, y - 0.02 * H); c.rotate(0.1); const w = 0.044 * H, h = 0.19 * H; c.beginPath(); c.roundRect(-w, -h * 0.5, 2 * w, h, 0.016 * H); fillInk(c, "#3F8FB8", lw * 0.95); c.fillStyle = "rgba(255,255,255,0.45)"; c.fillRect(-w * 0.62, -h * 0.4, w * 0.28, h * 0.76); c.beginPath(); c.roundRect(-w * 0.82, -h * 0.68, 1.64 * w, h * 0.22, 0.008 * H); fillInk(c, "#E9EDF2", lw * 0.9);
    // silver duct tape: torn ends, steel gradient, crisp ink edge, sheen and crinkles (reads before its callout lands)
    c.save(); c.translate(0, h * 0.13); c.rotate(-0.16); const tw = w * 1.2, th = h * 0.13, zz = 0.012 * H, tape = () => { c.beginPath(); c.moveTo(-tw, -th); c.lineTo(tw, -th); for (let i = 1; i <= 4; i++) c.lineTo(tw + (i % 2 ? zz : 0), -th + (th * i) / 2); for (let i = 4; i >= 0; i--) c.lineTo(-tw - (i % 2 ? zz : 0), -th + (th * i) / 2); c.closePath(); };
    const g = c.createLinearGradient(0, -th, 0, th); g.addColorStop(0, "#F1F3F6"); g.addColorStop(0.42, "#B3BBC6"); g.addColorStop(1, "#7A8390"); tape(); c.fillStyle = g; c.fill(); tape(); ink(c, lw * 1.05);
    c.beginPath(); c.moveTo(-tw * 0.9, -th * 0.42); c.lineTo(tw * 0.88, -th * 0.42); ink(c, lw * 0.7, "rgba(255,255,255,0.92)"); for (let i = 0; i < 5; i++) { const x = -tw * 0.72 + i * tw * 0.36; c.beginPath(); c.moveTo(x, -th * 0.15); c.lineTo(x + 0.007 * H, th * 0.62); ink(c, lw * 0.34, "rgba(38,46,60,0.6)"); } c.restore();
    for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i * 0.5) % 1; c.beginPath(); c.ellipse(w * (0.5 - i * 0.7), h * 0.5 + u * u * 0.16 * H, 0.0065 * H, 0.011 * H * (1 + u * 0.4), 0, 0, 7); c.globalAlpha = 1 - u * 0.6; fillInk(c, "#7FD0F0", lw * 0.4); c.globalAlpha = 1; } c.restore(); }
  if (kind === "cheer_sign" && side === "pre") { c.save(); c.translate(x, y); c.rotate(-0.05 + 0.04 * Math.sin(t * 5)); band(c, () => { c.beginPath(); c.moveTo(0, 0.05 * H); c.lineTo(0, -0.12 * H); }, 0.014 * H, "#C08A54", lw * 0.8); c.beginPath(); c.roundRect(-0.12 * H, -0.27 * H, 0.24 * H, 0.16 * H, 0.012 * H); fillInk(c, "#FFF6DE", lw); c.font = `900 ${0.086 * H}px Inter, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#D9483A"; const m = c.getTransform(); c.translate(0, -0.187 * H); if (m.a * m.d - m.b * m.c < 0) c.scale(-1, 1); c.fillText("GO!", 0, 0); c.restore(); }
  if (kind === "notebook_open" && side === "post") { c.save(); c.translate(x + 0.02 * H, y - 0.03 * H); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -0.04 * H); c.lineTo(s * 0.07 * H, -0.055 * H); c.lineTo(s * 0.07 * H, 0.03 * H); c.lineTo(0, 0.045 * H); c.closePath(); fillInk(c, "#FFFDF4", lw * 0.8); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 0.014 * H, (-0.02 + i * 0.018) * H); c.lineTo(s * 0.056 * H, (-0.031 + i * 0.018) * H); ink(c, lw * 0.4, "#8FA0C0"); } } c.restore(); }
}
void INK;
