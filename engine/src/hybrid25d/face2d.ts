// Hybrid25D v1 noseless face system. Drawn in head-local px (origin = head centre, +x = the side the character faces).
// a, b = head half width / half height. k = turn (0 front, 0.5 three-quarter, 1 side profile).
import { INK, SKIN, MOUTH_DARK, TONGUE, BLUSH_PEACH, BLUSH_RED, SWEAT, SPARK } from "./palette";
import { clamp01, lerp, smooth } from "./motion";
import { STYLE } from "./style";
import { CARD } from "./look2/card2";
import { sweat2 } from "./look2/face2";
import { drawEye3, drawMouth3, isEye3, EyeMode3, MouthMode3, MouthP, FaceFxState } from "./face3";
import { EXPR3 } from "./expr3";

export type EyeMode = "half_lid" | "wide_glossy" | "happy_arc" | "closed_soft" | "skeptical_skew" | EyeMode3;
export type MouthMode = "smirk" | "smile_closed" | "deadpan_dash" | "frown" | "talk_open_d" | "laugh_wide" | "shock_o" | MouthMode3;
export type Brow = { h: number; tilt: number; arch: number }; // h: raise (head-height units, + up); tilt rad (+ inner end up = worried, - = angry); arch: curve
export type FaceState = {
  eyes: EyeMode; lid: number; blink: number; look: [number, number];
  browA: Brow; browB: Brow; mouth: MouthMode; open: number;
  blush: number; sweat: number; sweatLow?: boolean; sparkle: number; shock: number;
  smileDy?: number; smileDeep?: number; // closed smile / smirk: drop (x head half-width) + curve depth, so it reads below a mustache
  lidTilt?: number; under?: number; pupil?: number; mouthP?: MouthP; fx?: FaceFxState; eyeSq?: number /* look v2: eyes squeezed flat for a moment while one kind changes into another */; sweatU?: number /* look v2: life of one drop, 0..1 */; // face pack 3 (face3.ts): lid slant, raised lower lid, iris size, blendable mouth, overlays
};
export const BROW_FLAT: Brow = { h: 0, tilt: 0, arch: 0.25 };
export const FACE_DEFAULT: FaceState = { eyes: "half_lid", lid: 0.42, blink: 0, look: [0, 0], browA: BROW_FLAT, browB: BROW_FLAT, mouth: "smile_closed", open: 0, blush: 0, sweat: 0, sparkle: 0, shock: 0 };

// expression presets (sheet + manifest shorthand). Partial faces merged over FACE_DEFAULT.
export const EXPR: Record<string, Partial<FaceState>> = {
  smirk: { eyes: "half_lid", lid: 0.48, mouth: "smirk", browA: { h: 0, tilt: 0, arch: 0.2 }, browB: { h: 0.035, tilt: -0.05, arch: 0.45 } },
  deadpan: { eyes: "half_lid", lid: 0.52, mouth: "deadpan_dash", browA: { h: -0.01, tilt: 0, arch: 0.05 }, browB: { h: -0.01, tilt: 0, arch: 0.05 } },
  calm: { eyes: "half_lid", lid: 0.4, mouth: "smile_closed" },
  angry: { eyes: "half_lid", lid: 0.36, mouth: "frown", browA: { h: -0.02, tilt: -0.42, arch: 0.1 }, browB: { h: -0.02, tilt: -0.42, arch: 0.1 } },
  worried: { eyes: "half_lid", lid: 0.3, mouth: "frown", browA: { h: 0.02, tilt: 0.38, arch: 0.1 }, browB: { h: 0.02, tilt: 0.38, arch: 0.1 } },
  shock: { eyes: "wide_glossy", lid: 0, mouth: "shock_o", browA: { h: 0.06, tilt: 0.1, arch: 0.5 }, browB: { h: 0.06, tilt: 0.1, arch: 0.5 }, shock: 1 },
  excited: { eyes: "wide_glossy", lid: 0, mouth: "laugh_wide", open: 1, browA: { h: 0.05, tilt: 0.05, arch: 0.5 }, browB: { h: 0.05, tilt: 0.05, arch: 0.5 }, sparkle: 1 },
  // flustered = embarrassed, not shocked: light blush hatch ticks, worried inner brows raised, a small sweat drop, wobbly smile
  flustered: { eyes: "wide_glossy", lid: 0, mouth: "smirk", blush: 0.3, sweat: 0.55, look: [-0.4, 0.2], browA: { h: 0.03, tilt: 0.34, arch: 0.12 }, browB: { h: 0.03, tilt: 0.34, arch: 0.12 } },
  happy: { eyes: "happy_arc", mouth: "laugh_wide", open: 0.7, browA: { h: 0.03, tilt: 0.05, arch: 0.45 }, browB: { h: 0.03, tilt: 0.05, arch: 0.45 } },
  content: { eyes: "closed_soft", mouth: "smile_closed", browA: { h: 0.01, tilt: 0.08, arch: 0.35 }, browB: { h: 0.01, tilt: 0.08, arch: 0.35 } },
  skeptical: { eyes: "skeptical_skew", lid: 0.45, mouth: "deadpan_dash", look: [0.6, 0], browA: { h: -0.015, tilt: -0.1, arch: 0.1 }, browB: { h: 0.05, tilt: 0.05, arch: 0.6 } },
  talk: { eyes: "half_lid", lid: 0.4, mouth: "talk_open_d", open: 0.7 },
  // v1.2 acting presets
  surprised_shy: { eyes: "half_lid", lid: 0.12, mouth: "smile_closed", look: [-0.5, 0.15], browA: { h: 0.055, tilt: 0.12, arch: 0.55 }, browB: { h: 0.06, tilt: 0.08, arch: 0.55 } },
  proud: { eyes: "half_lid", lid: 0.5, mouth: "smirk", browA: { h: 0.03, tilt: 0.04, arch: 0.4 }, browB: { h: 0.05, tilt: 0.02, arch: 0.5 }, sparkle: 0.6 },
  warm: { eyes: "half_lid", lid: 0.46, mouth: "smile_closed", browA: { h: 0.045, tilt: 0.14, arch: 0.6 }, browB: { h: 0.05, tilt: 0.12, arch: 0.6 } }, // kind half-smile: brows lifted + arched, inner ends soft (never a scowl over glasses)
  amused: { eyes: "half_lid", lid: 0.5, mouth: "smirk", browA: { h: 0.035, tilt: 0.1, arch: 0.5 }, browB: { h: 0.07, tilt: 0.02, arch: 0.65 } }, // warm deadpan: one brow up, dry smirk
  // mustache-friendly variants (v1.4): the smile sits lower, wider and deeper so it reads under a mustache at phone size,
  // brows get a soft warm lift; use them for any character with facial hair over the mouth
  warm_stache: { eyes: "half_lid", lid: 0.48, mouth: "smile_closed", smileDy: 0.085, smileDeep: 1.8, browA: { h: 0.045, tilt: 0.1, arch: 0.55 }, browB: { h: 0.05, tilt: 0.09, arch: 0.55 } },
  amused_stache: { eyes: "half_lid", lid: 0.52, mouth: "smirk", smileDy: 0.07, smileDeep: 1.45, browA: { h: 0.045, tilt: 0.12, arch: 0.55 }, browB: { h: 0.085, tilt: 0.04, arch: 0.7 } },
  beam: { eyes: "half_lid", lid: 0.22, mouth: "laugh_wide", open: 0.55, browA: { h: 0.035, tilt: 0.06, arch: 0.45 }, browB: { h: 0.035, tilt: 0.06, arch: 0.45 } }, // open-eyed big smile (blinks)
  look_up: { eyes: "half_lid", lid: 0.08, mouth: "smile_closed", look: [0.55, -1.0], browA: { h: 0.04, tilt: 0.05, arch: 0.45 }, browB: { h: 0.05, tilt: 0.05, arch: 0.5 } },
};
for (const k of Object.keys(EXPR3)) if (!EXPR[k]) EXPR[k] = EXPR3[k];
export const face = (...parts: (Partial<FaceState> | undefined)[]): FaceState => Object.assign({}, FACE_DEFAULT, ...parts.filter(Boolean));

export type FaceSpec = {
  iris: string; irisGlow?: string; lashes?: boolean; cheeks?: string; lowerLid?: boolean; foreheadLines?: boolean;
  skin?: string; freckles?: string; crowFeet?: boolean; // modular cast: per-character face colour + age / character marks
  browColor: string; browW: number; eyeY: number; mouthY: number; eyeSep: number; eyeR: number;
  overlay?: (c: CanvasRenderingContext2D, g: FaceGeo, f: FaceState) => void; // glasses, mustache (drawn after eyes, before mouth)
};
export type FaceGeo = { a: number; b: number; k: number; eyes: { x: number; y: number; sx: number; r: number; side: -1 | 1; vis: boolean }[]; mouth: { x: number; y: number; sx: number }; lw: number; bold?: number; ear?: [number, number]; flushPaint?: (c: CanvasRenderingContext2D) => void };

export const faceGeo = (a: number, b: number, k: number, spec: FaceSpec, lw: number): FaceGeo => {
  const s = spec.eyeSep, r = spec.eyeR * a, y = spec.eyeY * b;
  return {
    a, b, k, lw,
    eyes: [
      { x: (-s + (s + 0.5) * k) * a, y, sx: k < 0.9 ? 1 - 0.12 * k : 0.62, r, side: -1, vis: true },        // near eye (A)
      { x: (s + 0.34 * k) * a, y, sx: 1 - 0.56 * k, r, side: 1, vis: k < 0.75 },                           // far eye (B)
    ],
    mouth: { x: lerp(0, 0.58, k) * a, y: spec.mouthY * b, sx: 1 - 0.42 * k },
  };
};

// skin with progressive flush: ivory -> soft coral-rose head at blush 1 (eyes, brows, mouth stay crisp ink on top)
export const skinFor = (blush: number, base = SKIN) => { const t = smooth((blush - 0.62) / 0.38); return t <= 0 ? base : mix(base, BLUSH_RED, t * 0.24); };
export function mix(c1: string, c2: string, t: number) {
  const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const A = p(c1), B = p(c2);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t)).toString(16).padStart(2, "0")).join("");
}

const strokeInk = (c: CanvasRenderingContext2D, w: number, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };

export function drawFace(c: CanvasRenderingContext2D, g: FaceGeo, f: FaceState, spec: FaceSpec) {
  const { a, b, lw } = g, bl = clamp01(f.blush);
  // cheeks (always-on rosy ovals for some casts) + blush wash + ticks
  for (const e of g.eyes) {
    if (!e.vis) continue;
    const cx = e.x + e.side * 0.1 * a * e.sx, cy = e.y + 0.42 * b * 0.55 + e.r * 0.9;
    if (spec.cheeks) { c.fillStyle = spec.cheeks; c.globalAlpha = 0.45; c.beginPath(); c.ellipse(cx, cy, e.r * 0.95 * e.sx, e.r * 0.55, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
    const wash = smooth((bl - 0.3) / 0.3) * (1 - smooth((bl - 0.85) / 0.15) * 0.5);
    if (wash > 0) { const gr = c.createRadialGradient(cx, cy, 0, cx, cy, e.r * 1.5); gr.addColorStop(0, BLUSH_PEACH); gr.addColorStop(1, "rgba(243,180,154,0)");
      c.globalAlpha = wash * 0.95; c.fillStyle = gr; c.beginPath(); c.ellipse(cx, cy, e.r * 1.5 * e.sx, e.r * 0.95, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
    const ticks = smooth((bl - 0.08) / 0.22);
    if (ticks > 0) { c.globalAlpha = ticks; for (let i = -1; i <= 1; i++) { const x = cx + i * e.r * 0.45 * e.sx; c.beginPath(); c.moveTo(x - e.r * 0.12, cy + e.r * 0.25); c.lineTo(x + e.r * 0.14, cy - e.r * 0.25); strokeInk(c, lw * 0.55, bl > 0.7 ? "#C9505C" : "#D86A6A"); } c.globalAlpha = 1; }
    if (spec.freckles) { c.fillStyle = spec.freckles; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(cx + (i - 1.5) * e.r * 0.32 * e.sx, cy - e.r * 0.25 + (i % 2) * e.r * 0.22, Math.max(1.2, e.r * 0.07), 0, 7); c.fill(); } }
  }
  if (spec.foreheadLines) { c.globalAlpha = 0.55; for (const dy of [-0.52, -0.42]) { c.beginPath(); c.moveTo(g.eyes[0].x - 0.12 * a, dy * b); c.quadraticCurveTo((g.eyes[0].x + g.eyes[1].x) / 2, dy * b - 0.05 * b, g.eyes[1].x + 0.05 * a, dy * b + 0.01 * b); strokeInk(c, lw * 0.45); } c.globalAlpha = 1; }
  if (spec.crowFeet) { c.globalAlpha = 0.6; for (const e of g.eyes) { if (!e.vis) continue; const ox = e.x + e.side * e.r * 1.0 * e.sx; for (const d of [-0.35, 0, 0.35]) { c.beginPath(); c.moveTo(ox, e.y + d * e.r * 0.6); c.lineTo(ox + e.side * e.r * 0.42, e.y + d * e.r * 1.2); strokeInk(c, lw * 0.4); } } c.globalAlpha = 1; }
  for (const e of g.eyes) if (e.vis) { if (f.eyeSq === undefined) drawEye(c, e, f, spec, lw, g); else { c.save(); c.translate(0, e.y); c.scale(1, f.eyeSq); c.translate(0, -e.y); drawEye(c, e, f, spec, lw, g); c.restore(); } }
  if (CARD?.face) spec.overlay?.(c, g, f); // look v2: brows lie on the rim of the glasses
  for (const e of g.eyes) if (e.vis) drawBrow(c, e, e.side < 0 ? f.browA : f.browB, spec, g);
  if (!CARD?.face) spec.overlay?.(c, g, f);
  drawMouth(c, g, f, lw, skinFor(f.blush, spec.skin));
  if (f.sweatU !== undefined) { const q = sweat2(f.sweatU); if (q.size > 0 && q.alpha > 0) { c.save(); c.globalAlpha = q.alpha; c.translate(0, q.fall * 0.9 * b); drawSweat(c, g, 1, f.sweatLow, q.size); c.restore(); } }
  else if (f.sweat > 0) drawSweat(c, g, f.sweat, f.sweatLow);
}

function drawEye(c: CanvasRenderingContext2D, e: FaceGeo["eyes"][0], f: FaceState, spec: FaceSpec, lw: number, g: FaceGeo) {
  if (isEye3(f.eyes)) return drawEye3(c, e, f, spec, lw, skinFor(f.blush, spec.skin), g.flushPaint && (() => g.flushPaint!(c)));
  const r = e.r, rx = r * 0.78 * e.sx, ry = r, x = e.x, y = e.y;
  c.save(); c.translate(x, y);
  if (f.eyes === "happy_arc" || f.eyes === "closed_soft" || f.blink >= 0.98) {
    c.beginPath();
    if (f.eyes === "happy_arc") { c.moveTo(-rx, ry * 0.25); c.quadraticCurveTo(0, -ry * 1.1, rx, ry * 0.25); }
    else { c.moveTo(-rx * 1.05, -ry * 0.05); c.quadraticCurveTo(0, ry * 0.75, rx * 1.05, -ry * 0.05); }
    strokeInk(c, lw * 1.25); c.restore(); return;
  }
  if (f.eyes === "wide_glossy") { // tall dark glossy ovals + 2 sparkles
    c.beginPath(); c.ellipse(0, -ry * 0.05, rx * 0.9, ry * 1.12, 0, 0, 7); c.fillStyle = spec.iris; c.fill(); strokeInk(c, lw * 0.9);
    if (spec.irisGlow) { c.save(); c.clip(); const gr = c.createLinearGradient(0, 0, 0, ry); gr.addColorStop(0, "rgba(56,178,172,0)"); gr.addColorStop(1, spec.irisGlow); c.fillStyle = gr; c.fillRect(-rx, 0, rx * 2, ry * 1.2); c.restore(); }
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-rx * 0.3, -ry * 0.45, rx * 0.32, ry * 0.26, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(rx * 0.3, ry * 0.3, rx * 0.15, 0, 7); c.fill();
    c.restore(); return;
  }
  // half-lid D-eye: white sclera, big dark iris sitting low, glow, sliding upper lid bar
  let lid = Math.max(f.lid, f.blink);
  if (f.eyes === "skeptical_skew") lid = Math.max(f.blink, e.side < 0 ? 0.62 : 0.22);
  const lx = clamp01(0.5 + f.look[0] * 0.5), ly = f.look[1];
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fillStyle = "#FFFFFF"; c.fill();
  c.save(); c.clip();
  const ir = Math.min(rx * 0.82, ry * 0.7), ix = (lx - 0.5) * (rx - ir * 0.6) * 1.6, iy = ry * 0.28 + ly * ry * (ly < 0 ? 0.5 : 0.2); // v1.5: an upward look really lifts the low-set iris (eyes on a ball in the air)
  c.beginPath(); c.arc(ix, iy, ir, 0, 7); c.fillStyle = spec.iris; c.fill();
  if (spec.irisGlow) { const gr = c.createRadialGradient(ix, iy + ir * 0.75, 0, ix, iy + ir * 0.75, ir * 0.95); gr.addColorStop(0, spec.irisGlow); gr.addColorStop(1, "rgba(56,178,172,0)"); c.fillStyle = gr; c.beginPath(); c.arc(ix, iy, ir, 0, 7); c.fill(); }
  c.fillStyle = "#fff"; c.beginPath(); c.arc(ix - ir * 0.35, iy - ir * 0.32, ir * (STYLE.polish ? 0.28 : 0.22), 0, 7); c.fill();
  if (STYLE.polish) { c.beginPath(); c.arc(ix + ir * 0.4, iy + ir * 0.42, ir * 0.12, 0, 7); c.fill(); const yl = -ry + 2 * ry * clamp01(lid); c.fillStyle = "rgba(120,108,170,0.34)"; c.fillRect(-rx * 1.2, yl, rx * 2.4, ry * 0.26); } // second glint + lid shadow on the eyeball
  // upper lid: skin bar sliding down from the top (0 open .. 1 closed)
  const ly0 = -ry + 2 * ry * clamp01(lid);
  c.fillStyle = skinFor(f.blush, spec.skin); c.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ly0 + ry * 1.2);
  if (g.flushPaint) { c.save(); c.beginPath(); c.rect(-rx * 1.2, -ry * 1.2, rx * 2.4, ly0 + ry * 1.2); c.clip(); c.translate(-x, -y); g.flushPaint(c); c.restore(); }
  c.restore();
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); strokeInk(c, lw * 0.8);
  // heavy lid line (thick, slightly curved, overhanging the outer corner)
  const out = e.side < 0 ? -1 : 1, ly1 = Math.max(-ry * 0.98, ly0);
  const half = Math.sqrt(Math.max(0, 1 - (ly1 / ry) ** 2)) * rx;
  c.beginPath(); c.moveTo(-half - rx * 0.12 * (out < 0 ? 1.6 : 1), ly1 + ry * 0.04); c.quadraticCurveTo(0, ly1 - ry * 0.1, half + rx * 0.12 * (out > 0 ? 1.6 : 1), ly1 + ry * 0.04);
  strokeInk(c, lw * (STYLE.polish ? 1.75 : 1.35));
  if (spec.lashes) { const xo = out * (half + rx * 0.1); for (const d of [0, 1]) { c.beginPath(); c.moveTo(xo, ly1 + ry * 0.04); c.lineTo(xo + out * rx * (0.32 + 0.1 * d), ly1 - ry * (0.12 + 0.22 * d)); strokeInk(c, lw * 0.7); } }
  if (spec.lowerLid) { c.globalAlpha = 0.7; c.beginPath(); c.moveTo(-rx * 0.7, ry * 1.18); c.quadraticCurveTo(0, ry * 1.42, rx * 0.7, ry * 1.18); strokeInk(c, lw * 0.5); c.globalAlpha = 1; }
  c.restore();
}

function drawBrow(c: CanvasRenderingContext2D, e: FaceGeo["eyes"][0], br: Brow, spec: FaceSpec, g: FaceGeo) {
  const w = e.r * 1.05 * e.sx, y = e.y - e.r * 1.45 - br.h * g.b * 2, inner = e.side < 0 ? 1 : -1; // inner end points to the face centre
  const yi = y - br.tilt * w * 0.9, yo = y + br.tilt * w * 0.35;
  const xi = e.x + inner * w * 0.95, xo = e.x - inner * w * 1.05;
  c.beginPath(); c.moveTo(xo, yo); c.quadraticCurveTo(e.x, (yi + yo) / 2 - br.arch * w * 0.9, xi, yi);
  strokeInk(c, spec.browW * g.a * (STYLE.polish ? 1.2 : 1) * (g.bold ?? 1), spec.browColor);
}

function drawMouth(c: CanvasRenderingContext2D, g: FaceGeo, f: FaceState, lw: number, skin: string) {
  const { a } = g, m = g.mouth, w = 0.3 * a * m.sx, o = clamp01(f.open);
  const dy = (f.mouth === "smile_closed" || f.mouth === "smirk") ? (f.smileDy ?? 0) * a : 0, dp = f.smileDeep ?? 1, ww = 1 + 0.12 * (dp - 1);
  c.save(); c.translate(m.x, m.y + dy);
  // v1.5: the ink stroke always re-traces the MOUTH contour. (Before, the tongue ellipse was the current path when the
  // stroke ran, so every open mouth got a stray outlined oval hanging below the lower lip.) Tongue = clipped fill only.
  const open = (W: number, H: number, tongue: boolean) => {
    const contour = () => { c.beginPath(); c.moveTo(-W, 0); c.quadraticCurveTo(0, -H * 0.12, W, 0); c.bezierCurveTo(W * 0.9, H * 1.1, -W * 0.9, H * 1.1, -W, 0); c.closePath(); };
    contour(); c.fillStyle = MOUTH_DARK; c.fill();
    if (tongue) { c.save(); contour(); c.clip(); c.fillStyle = TONGUE; c.beginPath(); c.ellipse(W * 0.1, H * 0.95, W * 0.62, H * 0.42, 0, 0, 7); c.fill(); c.restore(); }
    contour(); strokeInk(c, lw);
  };
  switch (f.mouth) {
    case "smile_closed": c.beginPath(); c.moveTo(-w * ww, -0.02 * a * dp); c.quadraticCurveTo(0, 0.13 * a * dp, w * ww, -0.02 * a * dp); strokeInk(c, lw * (dp > 1 ? 1.25 : 1.1)); break;
    case "smirk": c.beginPath(); c.moveTo(-w * 0.9 * ww, 0.02 * a); c.quadraticCurveTo(w * 0.1, 0.1 * a * dp, w * 1.05 * ww, -0.06 * a * dp); strokeInk(c, lw * (dp > 1 ? 1.25 : 1.1));
      c.beginPath(); c.moveTo(w * 0.98 * ww, -0.1 * a * dp); c.quadraticCurveTo(w * 1.15 * ww, -0.05 * a * dp, w * 1.06 * ww, 0.0); strokeInk(c, lw * 0.8); break;
    case "deadpan_dash": c.beginPath(); c.moveTo(-w * 0.65, 0.02 * a); c.lineTo(w * 0.65, 0.02 * a); strokeInk(c, lw * 1.1); break;
    case "frown": c.beginPath(); c.moveTo(-w * 0.85, 0.07 * a); c.quadraticCurveTo(0, -0.06 * a, w * 0.85, 0.07 * a); strokeInk(c, lw * 1.1); break;
    case "talk_open_d": // 4 visemes from the openness: closed line / wide flat "ee" / open D / round "oh"
      if (o < 0.08) { c.beginPath(); c.moveTo(-w * 0.8, 0); c.quadraticCurveTo(0, 0.07 * a, w * 0.8, 0); strokeInk(c, lw * 1.1); }
      else if (o < 0.55) open(w * 1.05, 0.13 * a, false);
      else if (o < 0.86) open(w * (0.8 + 0.15 * o), 0.3 * a * o, true);
      else open(w * 0.62, 0.22 * a, true); // soft rounded "oh": a small relaxed D with the tongue, never the dark shock-O
      break;
    case "laugh_wide": open(w * 1.25, 0.34 * a * Math.max(0.5, o), true); break;
    case "shock_o": c.beginPath(); c.ellipse(0, 0.05 * a, w * 0.42, 0.13 * a, 0, 0, 7); c.fillStyle = MOUTH_DARK; c.fill(); strokeInk(c, lw); break;
    default: drawMouth3(c, g, f, lw, skin);
  }
  c.restore();
}

function drawSweat(c: CanvasRenderingContext2D, g: FaceGeo, s: number, low?: boolean, grow = 1) { // low: on the cheek, clear of any fringe (kit 3 faces)
  const { a, b } = g, x = -a * 0.82 + g.k * a * 0.35, y = (low ? b * 0.1 : -b * 0.38) + (1 - s) * -0.05 * b, r = (low ? 0.115 : 0.1) * a * grow;
  c.save(); c.translate(x, y); c.globalAlpha *= clamp01(s * 1.5);
  c.beginPath(); c.moveTo(0, -r * 1.9); c.bezierCurveTo(r * 0.6, -r * 0.8, r, -r * 0.1, r, r * 0.35); c.arc(0, r * 0.35, r, 0, Math.PI); c.bezierCurveTo(-r, -r * 0.1, -r * 0.6, -r * 0.8, 0, -r * 1.9); c.closePath();
  c.fillStyle = SWEAT; c.fill(); strokeInk(c, g.lw * 0.8);
  c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-r * 0.35, r * 0.25, r * 0.22, r * 0.32, -0.3, 0, 7); c.fill();
  c.restore();
}

// sparkle burst + shock lines around the head (drawn in head-local px, outside the silhouette)
export function drawHeadFx(c: CanvasRenderingContext2D, a: number, b: number, f: FaceState, lw: number, t: number) {
  if (f.sparkle > 0) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 0.9 - 0.08, R = (1.18 + 0.12 * Math.sin(t * 9 + i * 2)) * Math.max(a, b), s = (0.11 + 0.04 * ((i * 7) % 3)) * a * clamp01(f.sparkle * 1.3);
      const x = Math.cos(ang) * R * 1.05, y = Math.sin(ang) * R;
      c.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? s * 0.32 : s, aa = (j / 8) * Math.PI * 2; c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } c.closePath();
      c.fillStyle = SPARK; c.fill(); strokeInk(c, lw * 0.6);
    }
  }
  if (f.shock > 0) {
    c.globalAlpha = clamp01(f.shock);
    for (let i = 0; i < 7; i++) { const ang = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8, r0 = Math.max(a, b) * 1.5, r1 = r0 + 0.24 * a; // clear gap off the tallest hair silhouette
      c.beginPath(); c.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0); c.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1); strokeInk(c, lw * 0.9); }
    c.globalAlpha = 1;
  }
}
