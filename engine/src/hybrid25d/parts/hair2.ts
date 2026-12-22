// Hybrid25D cast library: extra hair + headwear, and the BACK view of every head. Same frame as parts/hair.ts (head-local px,
// +x = facing side, a / b = head half width / height, k = turn). Additive only: nothing here changes an older style.
// To add a style: a HairPart in HAIR2 (+ a line in BACK_LEN, or its own branch in drawHairBackView).
import { ink, fillInk, band, C2 } from "../draw";
import type { HeadCtx } from "../rig2d";
import { INK } from "../palette";
import { capPath, strand, HairPart, HairCols } from "./hair";
import type { HatPart } from "./hats";

export type HairStyle2 = "straight_long" | "wavy_long" | "top_bun" | "pigtails" | "buzz" | "fade_top" | "slick_back" | "spiky" | "puffs" | "high_puff" | "afro" | "locs";
export type HatKind2 = "cap_back" | "beanie_slouch" | "sun_hat" | "peaked_cap" | "visor" | "sweatband" | "hood_up" | "headscarf" | "bucket_hat";

type Circ = [number, number, number];
/** union of circles with one shared ink outline (curls, puffs) */
export const cloud = (h: HeadCtx, cs: Circ[], col: HairCols, curl = true) => {
  const { c, lw } = h;
  for (const [x, y, r] of cs) { c.beginPath(); c.arc(x, y, r + lw, 0, 7); c.fillStyle = INK; c.fill(); }
  for (const [x, y, r] of cs) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col.hair; c.fill(); }
  if (curl) for (const [x, y, r] of cs) { c.beginPath(); c.arc(x + r * 0.1, y + r * 0.12, r * 0.5, 3.7, 5.5); ink(c, lw * 0.5, col.fold); }
};
/** fill, clipped inner details, ink on top */
export const shell = (h: HeadCtx, path: () => void, col: HairCols, inside?: () => void) => {
  const { c, lw } = h; path(); c.fillStyle = col.hair; c.fill();
  if (inside) { c.save(); path(); c.clip(); inside(); c.restore(); } path(); ink(c, lw * 1.05);
};
export const shine = (h: HeadCtx, col: HairCols, y = -0.86) => { const { c, a, b } = h; c.beginPath(); c.moveTo(-0.62 * a, y * b); c.quadraticCurveTo(-0.05 * a, (y - 0.2) * b, 0.5 * a, y * b); ink(c, 0.085 * a, col.accent ?? col.fold); };

// ---------- long hair: side part curtain + panel behind the head; wave > 0 = wavy edge ----------
export const longHair = (len: number, wave: number): HairPart => ({
  top: 1.24,
  back: (h, col) => {
    const { c, a, b, k, pose, lw } = h, sw = pose.follow.hair * 0.1 * a, n = 5, L = -1.13 * a - 0.12 * a * k, R = 1.13 * a - 0.3 * a * k, yy = (i: number) => (-0.5 + ((len + 0.5) * i) / n) * b;
    c.beginPath(); c.moveTo(L * 0.8, -0.5 * b);
    for (let i = 0; i < n; i++) c.quadraticCurveTo(L - wave * a * (i % 2 ? 0.02 : 0.2), (yy(i) + yy(i + 1)) / 2, L + sw * ((i + 1) / n), yy(i + 1));
    c.quadraticCurveTo(L * 0.94 + sw, (len + 0.17) * b, L * 0.62 + sw, (len + 0.15) * b); c.quadraticCurveTo(L * 0.34, (len + 0.02) * b, L * 0.3, 0.8 * b); c.lineTo(R * 0.3, 0.8 * b); c.quadraticCurveTo(R * 0.34, (len + 0.02) * b, R * 0.62 + sw, (len + 0.15) * b); c.quadraticCurveTo(R * 0.94 + sw, (len + 0.17) * b, R + sw, len * b); // two soft falls: the neck and collar stay visible
    for (let i = n - 1; i >= 0; i--) c.quadraticCurveTo(R + wave * a * (i % 2 ? 0.02 : 0.2), (yy(i) + yy(i + 1)) / 2, i ? R + sw * (i / n) : R * 0.8, yy(i));
    c.closePath(); fillInk(c, col.fold, lw);
  },
  front: (h, col) => {
    const { c, a, b, k, pose, lw } = h, sh = -0.06 * a * k, sw = pose.follow.hair * 0.05 * a, fx = 0.14 * a * k, w = wave * 0.16 * a;
    const path = () => {
      c.beginPath(); c.moveTo(-1.1 * a + sh + sw, 0.72 * b); c.quadraticCurveTo(-1.24 * a + sh - w, 0.36 * b, -1.13 * a + sh, 0.05 * b);
      c.bezierCurveTo(-1.2 * a + sh, -0.62 * b, -0.8 * a + sh, -1.16 * b, -0.1 * a, -1.18 * b); c.bezierCurveTo(0.62 * a, -1.19 * b, 1.14 * a, -0.74 * b, 1.12 * a - fx * 0.3, 0.02 * b);
      c.quadraticCurveTo(1.18 * a - fx + w, 0.36 * b, 1.08 * a - fx + sw, 0.7 * b); c.quadraticCurveTo(0.99 * a - fx, 0.78 * b, 0.93 * a - fx * 0.6, 0.62 * b);
      c.bezierCurveTo(1.0 * a - w * 0.5, 0.1 * b, 0.88 * a, -0.4 * b, 0.34 * a, -0.62 * b); c.quadraticCurveTo(0, -0.74 * b, -0.3 * a, -0.86 * b);
      c.quadraticCurveTo(-0.72 * a, -0.62 * b, -0.88 * a, -0.16 * b); c.quadraticCurveTo(-0.96 * a + w * 0.6, 0.2 * b, -0.9 * a + sh, 0.64 * b); c.quadraticCurveTo(-0.98 * a + sh, 0.8 * b, -1.1 * a + sh + sw, 0.72 * b); c.closePath();
    };
    shell(h, path, col, () => { shine(h, col, -0.88); strand(c, [-0.3 * a, -0.86 * b, 0.6 * a, -0.86 * b, 0.98 * a, -0.2 * b], col.fold, lw * 0.6); strand(c, [-1.0 * a, 0.5 * b, -1.1 * a, 0, -0.92 * a, -0.5 * b], col.fold, lw * 0.55); });
  },
  tie: (h) => [-0.62 * h.a, -0.95 * h.b], clips: (h) => [[-0.74 * h.a, -0.55 * h.b, -0.95]],
});

export const smoothCap = (h: HeadCtx, col: HairCols, fringe: boolean) => shell(h, () => capPath(h, fringe), col, () => {
  const { c, a, b, lw } = h; shine(h, col, -0.84);
  strand(c, [0.72 * a, -0.6 * b, 0.1 * a, -1.0 * b, -0.6 * a, -0.86 * b], col.fold, lw * 0.55); strand(c, [0.3 * a, -0.62 * b, -0.2 * a, -0.92 * b, -0.8 * a, -0.6 * b], col.fold, lw * 0.5);
});
const topBun: HairPart = {
  top: 1.78,
  back: (h, col) => { // knot on the crown with a pin pushed through it
    const { c, a, b, k, lw } = h, x = -0.06 * a - 0.24 * a * k, y = -1.32 * b, pin = col.accent ?? "#E3B85A";
    band(c, () => { c.beginPath(); c.moveTo(x - 0.62 * a, y + 0.2 * a); c.lineTo(x + 0.6 * a, y - 0.2 * a); }, 0.05 * a, pin, lw * 0.6);
    c.beginPath(); c.arc(x + 0.62 * a, y - 0.21 * a, 0.085 * a, 0, 7); fillInk(c, pin, lw * 0.6);
    c.beginPath(); c.ellipse(x, y, 0.4 * a, 0.33 * a, 0, 0, 7); fillInk(c, col.hair, lw);
    c.beginPath(); c.arc(x - 0.02 * a, y + 0.06 * a, 0.23 * a, 3.4, 6.0); ink(c, lw * 0.65, col.fold); c.beginPath(); c.arc(x + 0.04 * a, y + 0.04 * a, 0.12 * a, 3.6, 6.4); ink(c, lw * 0.55, col.fold);
  },
  front: (h, col) => { smoothCap(h, col, false); const { c, a, b, k, lw } = h; for (const s of k < 0.2 ? [-1, 1] : [-1]) band(c, () => { c.beginPath(); c.moveTo(s * 0.98 * a, -0.05 * b); c.quadraticCurveTo(s * 1.08 * a, 0.2 * b, s * 0.98 * a, 0.42 * b); }, 0.05 * a, col.hair, lw * 0.6); },
};
export const braid = (h: HeadCtx, col: HairCols, x: number, y: number, len: number, tie: string, sw: number) => {
  const { c, a, b, lw } = h, n = 5;
  for (let i = n; i >= 0; i--) {
    const u = i / n, X = x + sw * u * u * 0.3 * a, Y = y + u * len * b, r = (0.2 - 0.05 * u) * a; c.beginPath();
    if (i === n) { c.moveTo(X - r * 0.6, Y - r * 0.3); c.quadraticCurveTo(X - r, Y + r * 1.3, X, Y + r * 1.9); c.quadraticCurveTo(X + r, Y + r * 1.3, X + r * 0.6, Y - r * 0.3); c.closePath(); } else c.ellipse(X, Y, r, r * 0.86, i % 2 ? 0.45 : -0.45, 0, 7);
    fillInk(c, col.hair, lw * 0.85); c.beginPath();
    if (i < n) { c.moveTo(X - r * 0.45, Y + r * (i % 2 ? -0.3 : 0.3)); c.lineTo(X + r * 0.45, Y + r * (i % 2 ? 0.3 : -0.3)); ink(c, lw * 0.45, col.fold); } else { c.ellipse(X, Y - r * 0.4, r * 0.72, r * 0.42, 0, 0, 7); fillInk(c, tie, lw * 0.7); }
  }
};
const TIE = "#E8604C", PUFF_TIE = "#F0B73A";
const pigtails: HairPart = {
  top: 1.24,
  back: (h, col) => { const { a, b, k, pose } = h, sw = pose.follow.tail, t = col.accent ?? TIE; if (k < 0.2) { braid(h, col, -1.12 * a, 0.18 * b, 1.1, t, sw); braid(h, col, 1.12 * a, 0.18 * b, 1.1, t, sw); } else braid(h, col, 0.86 * a, 0.32 * b, 0.9, t, sw); },
  front: (h, col) => { const { c, a, b, k, pose, lw } = h; smoothCap(h, { ...col, accent: undefined }, true); c.beginPath(); c.moveTo((0.02 + 0.12 * k) * a, -1.13 * b); c.quadraticCurveTo(0.16 * a * k, -0.85 * b, (0.08 + 0.1 * k) * a, -0.6 * b); ink(c, lw * 0.6); if (k >= 0.2) braid(h, col, (-0.78 - 0.1 * k) * a, 0.22 * b, 1.1, col.accent ?? TIE, pose.follow.tail); },
};

// ---------- short cuts ----------
const tightPath = (h: HeadCtx, up: number) => {
  const { c, a, b, k } = h, sh = -0.04 * a * k; c.beginPath(); c.moveTo(-1.03 * a + sh, 0.04 * b);
  if (up > 0) { c.lineTo(-1.04 * a + sh, -0.52 * b); c.quadraticCurveTo(-1.12 * a + sh, (-0.88 - up) * b, -0.76 * a + sh, (-1.0 - up) * b); for (let i = 0; i < 7; i++) { const x0 = -0.76 + i * 0.21, y = (x: number) => -1.0 - up - 0.1 * (1 - (x * x) / 0.58); c.quadraticCurveTo((x0 + 0.105) * a, (y(x0 + 0.105) - 0.1) * b, (x0 + 0.21) * a, y(x0 + 0.21) * b); } c.quadraticCurveTo(1.12 * a, (-0.88 - up) * b, 1.03 * a, -0.55 * b); } // short coily top: small bumps, soft corners
  else { c.bezierCurveTo(-1.1 * a + sh, -0.5 * b, -0.98 * a + sh, -0.98 * b, -0.4 * a, -1.08 * b); c.lineTo(0.42 * a, -1.08 * b); c.bezierCurveTo(0.98 * a, -0.98 * b, 1.08 * a, -0.55 * b, 1.02 * a, -0.08 * b); }
  c.lineTo(1.0 * a, -0.08 * b); c.lineTo(0.92 * a, -0.1 * b); c.quadraticCurveTo(0.93 * a, -0.42 * b, (0.76 + 0.04 * k) * a, -0.55 * b); c.quadraticCurveTo(0.1 * a, -0.68 * b, -0.6 * a, -0.56 * b); c.quadraticCurveTo(-0.88 * a, -0.42 * b, -0.9 * a, 0.04 * b); c.closePath();
};
const FADE0 = "rgba(255,250,244,0)", FADE1 = "rgba(255,250,244,0.62)";
const tight = (up: number): HairPart => ({ top: 1.12 + up, front: (h, col) => shell(h, () => tightPath(h, up), col, () => {
  const { c, a, b, k, lw } = h; // faded sides: hair thins toward the ears
  for (const s of k < 0.2 ? [-1, 1] : [-1]) { const g = c.createLinearGradient(0, -0.72 * b, 0, 0.02 * b); g.addColorStop(0, FADE0); g.addColorStop(1, FADE1); c.fillStyle = g; c.fillRect(s < 0 ? -1.3 * a : 0.66 * a, -0.72 * b, 0.64 * a, 0.85 * b); }
  c.globalAlpha = 0.6; for (let i = 0; i < 9; i++) { const x = (-0.7 + i * 0.18) * a, y = (-0.8 - up - 0.08 * Math.sin(i * 2.1)) * b; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.06 * a, y + 0.05 * b); ink(c, lw * 0.45, col.accent ?? col.fold); } c.globalAlpha = 1;
}) });
const slick: HairPart = { top: 1.46, front: (h, col) => {
  const { c, a, b, k, lw, pose } = h, sw = pose.follow.hair * 0.06 * a, sh = -0.06 * a * k;
  const path = () => { // tall front rolled back over a sharp side part
    c.beginPath(); c.moveTo(-1.04 * a + sh, 0.08 * b); c.bezierCurveTo(-1.26 * a + sh, -0.42 * b, -1.1 * a + sh, -1.12 * b, -0.42 * a + sw, -1.26 * b); c.bezierCurveTo(0.1 * a + sw, -1.46 * b, 0.86 * a + sw, -1.44 * b, 1.04 * a, -1.04 * b); c.quadraticCurveTo(1.14 * a, -0.78 * b, 0.98 * a, -0.6 * b);
    c.lineTo(1.0 * a, -0.12 * b); c.lineTo(0.92 * a, -0.14 * b); c.quadraticCurveTo(0.92 * a, -0.46 * b, (0.7 + 0.04 * k) * a, -0.62 * b); c.quadraticCurveTo(0.2 * a, -0.62 * b, -0.42 * a, -0.78 * b); c.quadraticCurveTo(-0.84 * a, -0.6 * b, -0.92 * a, 0.08 * b); c.closePath(); };
  shell(h, path, col, () => {
    strand(c, [0.86 * a, -0.74 * b, 0.5 * a, -1.24 * b, -0.6 * a, -1.08 * b], col.accent ?? col.fold, lw * 1.6); strand(c, [0.5 * a, -0.68 * b, 0.1 * a, -1.08 * b, -0.9 * a, -0.8 * b], col.fold, lw * 0.7); strand(c, [0.05 * a, -0.7 * b, -0.3 * a, -0.92 * b, -1.0 * a, -0.46 * b], col.fold, lw * 0.7); });
  c.beginPath(); c.moveTo(-0.42 * a, -0.78 * b); c.quadraticCurveTo(-0.62 * a, -0.94 * b, -0.92 * a, -0.98 * b); ink(c, lw * 0.8);
} };
const spiky: HairPart = { top: 1.52, front: (h, col) => {
  const { c, a, b, k, lw, pose } = h, sw = pose.follow.hair * 0.1 * a, sh = -0.05 * a * k, T: [number, number][] = [[-1.16, -0.62], [-0.86, -1.18], [-0.36, -1.42], [0.2, -1.5], [0.72, -1.32], [1.12, -0.86]], V: [number, number][] = [[-0.98, -0.82], [-0.62, -1.06], [-0.1, -1.16], [0.42, -1.14], [0.88, -0.92]];
  const path = () => { c.beginPath(); c.moveTo(-1.03 * a + sh, 0.04 * b);
    T.forEach(([x, y], i) => { const X = x * a + sh + sw, Y = y * b; c.lineTo(X - 0.05 * a, Y + 0.05 * b); c.quadraticCurveTo(X, Y - 0.02 * b, X + 0.07 * a, Y + 0.07 * b); if (V[i]) c.lineTo(V[i][0] * a + sh, V[i][1] * b); });
    for (const [x, y] of [[1.02, -0.12], [0.9, -0.34], [0.62, -0.52], [0.42, -0.36], [0.1, -0.6], [-0.2, -0.38], [-0.52, -0.6], [-0.86, -0.3], [-0.92, 0.04]]) c.lineTo(x * a, y * b); c.closePath(); };
  shell(h, path, col, () => { for (const x of [-0.6, -0.1, 0.4]) strand(c, [x * a, -1.05 * b, (x + 0.08) * a, -0.85 * b, (x + 0.22) * a, -0.7 * b], col.fold, lw * 0.6); });
} };

// ---------- textured / natural hair ----------
export const ring = (cx: number, cy: number, R: number, n: number, r: number, ph = 0): Circ[] => [[cx, cy, R], ...Array.from({ length: n }, (_, i): Circ => { const t = ph + (i / n) * Math.PI * 2; return [cx + Math.cos(t) * R * 0.9, cy + Math.sin(t) * R * 0.9, r * (0.92 + 0.08 * ((i * 7) % 3))]; })];
const puffs: HairPart = {
  top: 1.66,
  back: (h, col) => { const { a, b, k } = h; cloud(h, ring((-0.86 - 0.02 * k) * a, -1.06 * b, 0.34 * a, 9, 0.16 * a), col, false); cloud(h, ring((0.86 - 0.3 * k) * a, -1.06 * b, 0.34 * a, 9, 0.16 * a, 0.3), col, false); },
  front: (h, col) => { const { c, a, b, k, lw } = h; smoothCap(h, { ...col, accent: undefined }, true); for (const [x, y] of [[-0.62 * a, -0.92 * b], [(0.62 - 0.22 * k) * a, -0.92 * b]]) band(c, () => { c.beginPath(); c.moveTo(x - 0.14 * a, y - Math.sign(x) * -0.1 * a); c.lineTo(x + 0.14 * a, y + Math.sign(x) * -0.1 * a); }, 0.08 * a, col.accent ?? PUFF_TIE, lw * 0.6); },
};
const highPuff: HairPart = {
  top: 1.98,
  back: (h, col) => { const { a, b, k } = h; cloud(h, ring((-0.05 - 0.2 * k) * a, -1.42 * b, 0.46 * a, 11, 0.19 * a), col); },
  front: (h, col) => { const { c, a, b, k, lw } = h; smoothCap(h, { ...col, accent: undefined }, false); band(c, () => { c.beginPath(); c.moveTo((-0.34 - 0.16 * k) * a, -1.08 * b); c.quadraticCurveTo(-0.05 * a, -1.2 * b, (0.26 - 0.1 * k) * a, -1.1 * b); }, 0.1 * a, col.accent ?? PUFF_TIE, lw * 0.7); },
};
const afro: HairPart = {
  top: 1.72,
  back: (h, col) => { const { a, b, k } = h, sh = -0.08 * a * k, cs: Circ[] = [[sh, -0.36 * b, 1.16 * a]]; for (let i = 0; i <= 13; i++) { const t = Math.PI * (1.17 - i * 0.103); cs.push([Math.cos(t) * 1.2 * a + sh, -Math.sin(t) * 1.16 * b - 0.18 * b, (0.27 + 0.03 * (i % 2)) * a]); } cloud(h, cs, col, false); },
  front: (h, col) => {
    const { c, a, b, k, lw } = h, edge = (i: number) => (i === 0 ? -0.1 : i === 6 ? -0.04 : -0.58 - 0.08 * Math.sin((i / 6) * Math.PI)) * b, ex = (i: number) => (0.92 - i * 0.306) * a + (i > 0 && i < 6 ? 0.03 * a * k : 0);
    const fringe = () => { for (let i = 1; i <= 6; i++) c.quadraticCurveTo((ex(i - 1) + ex(i)) / 2, Math.min(edge(i - 1), edge(i)) - 0.16 * b, ex(i), edge(i)); };
    const path = () => { c.beginPath(); c.moveTo(-1.02 * a, -0.02 * b); c.bezierCurveTo(-1.15 * a, -0.7 * b, -0.7 * a, -1.2 * b, 0, -1.2 * b); c.bezierCurveTo(0.7 * a, -1.2 * b, 1.12 * a, -0.7 * b, 1.0 * a, -0.06 * b); c.lineTo(ex(0), edge(0)); fringe(); c.closePath(); };
    path(); c.fillStyle = col.hair; c.fill(); c.save(); path(); c.clip();
    for (let i = 0; i < 12; i++) { c.beginPath(); c.arc((-0.85 + 0.34 * (i % 6)) * a, (-0.98 + 0.22 * Math.floor(i / 6)) * b, 0.1 * a, 3.6, 5.6); ink(c, lw * 0.5, col.fold); } c.restore();
    c.beginPath(); c.moveTo(ex(0), edge(0)); fringe(); ink(c, lw * 0.9);
  },
};
const lock = (h: HeadCtx, col: HairCols, x: number, y0: number, x1: number, y1: number, w = 0.15) => {
  const { c, a, b, lw } = h; band(c, () => { c.beginPath(); c.moveTo(x * a, y0 * b); c.quadraticCurveTo((x + x1) * 0.52 * a, (y0 + y1) * 0.5 * b, x1 * a, y1 * b); }, w * a, col.hair, lw * 0.8);
  c.beginPath(); c.moveTo((x1 - 0.05) * a, (y1 - 0.1) * b); c.lineTo((x1 + 0.05) * a, (y1 - 0.13) * b); ink(c, lw * 0.8, col.accent ?? col.fold);
};
const locs: HairPart = {
  top: 1.26,
  back: (h, col) => { const { k, pose } = h, sw = pose.follow.hair * 0.08; for (let i = 0; i < 9; i++) { const x = -1.02 + i * 0.255 - 0.06 * k; lock(h, col, x * 0.95, -0.4, x * 1.06 + sw, 0.92 + 0.14 * (i % 2)); } },
  front: (h, col) => {
    const { c, a, b, k, lw, pose } = h, sw = pose.follow.hair * 0.08;
    for (const [x, x1, y1] of k < 0.2 ? [[-0.92, -1.08, 0.78], [0.92, 1.08, 0.78]] : [[-0.98, -1.1, 0.8], [-0.8, -0.86, 0.92]]) lock(h, col, x, -0.5, x1 + sw, y1);
    smoothCap(h, { ...col, accent: undefined }, true); for (let i = 0; i < 6; i++) { const x = (-0.75 + i * 0.28) * a; c.beginPath(); c.moveTo(0, -1.12 * b); c.quadraticCurveTo(x * 0.7, -0.98 * b, x, -0.62 * b); ink(c, lw * 0.6, col.fold); }
  },
};

export const HAIR2: Record<HairStyle2, HairPart> = { straight_long: longHair(1.28, 0), wavy_long: longHair(1.34, 1), top_bun: topBun, pigtails, buzz: tight(0), fade_top: tight(0.08), slick_back: slick, spiky, puffs, high_puff: highPuff, afro, locs };

// ---------- the back of the head (pose.back): hair covers the whole head down to the nape, no face ----------
const BACK_LEN: Record<string, number> = { bob: 0.98, straight_long: 1.5, wavy_long: 1.55, bun_ribbon: 0.62, top_bun: 0.6, ponytail: 0.6, pigtails: 0.62, puffs: 0.62, high_puff: 0.62, buzz: 0.6, fade_top: 0.6 };
const TOP_Y: Record<string, number> = { slick_back: 1.24, fade_top: 1.14, buzz: 1.07, spiky: 1.24 };
const SHORT = new Set(["messy_swept", "short_part", "side_sweep", "slick_back", "spiky", "buzz", "fade_top"]);
export function drawHairBackView(h0: HeadCtx, style: string, col: HairCols) {
  if (style === "none") return;
  const h: HeadCtx = { ...h0, k: 0 }, { c, a, b, lw, pose } = h, sw = pose.follow.hair * 0.06 * a, len = BACK_LEN[style] ?? 0.74, wide = len > 0.9 ? 1.14 : 1.05, topY = TOP_Y[style] ?? 1.16, tied = ["top_bun", "high_puff", "bun_ribbon", "ponytail"].includes(style), parted = style === "pigtails" || style === "puffs";
  if (style === "bald_sides") {
    const path = () => { c.beginPath(); c.moveTo(-1.05 * a, -0.22 * b); c.quadraticCurveTo(0, 0.12 * b, 1.05 * a, -0.22 * b); c.quadraticCurveTo(1.1 * a, 0.5 * b, 0.66 * a, 0.72 * b); c.quadraticCurveTo(0, 0.82 * b, -0.66 * a, 0.72 * b); c.quadraticCurveTo(-1.1 * a, 0.5 * b, -1.05 * a, -0.22 * b); c.closePath(); };
    shell(h, path, col, () => { for (let i = -3; i <= 3; i++) strand(c, [i * 0.28 * a, -0.1 * b, i * 0.29 * a, 0.3 * b, i * 0.25 * a, 0.6 * b], col.fold, lw * 0.5); }); return;
  }
  if (style === "afro" || style === "curly_round" || style === "curly_full") {
    const K = style === "afro" ? 1.2 : 1.02, cs: Circ[] = [[0, -0.2 * b, K * a]]; for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; cs.push([Math.cos(t) * K * a, Math.sin(t) * K * 0.84 * b - 0.16 * b, 0.27 * a]); }
    for (let i = 0; i < 9; i++) cs.push([(-0.6 + 0.6 * (i % 3)) * a, (-0.72 + 0.46 * Math.floor(i / 3)) * b, 0.3 * a]); cloud(h, cs, col); return;
  }
  if (SHORT.has(style)) { // cropped cuts: ears free, hair tapers to an uneven nape, neck visible
    const tuft = style === "messy_swept" || style === "spiky", spike = style === "spiky";
    const path = () => {
      c.beginPath(); c.moveTo(-0.88 * a, 0.12 * b); c.bezierCurveTo(-1.12 * a, -0.08 * b, -1.16 * a, -0.62 * b, -0.8 * a, -0.92 * b);
      if (tuft) for (let i = 0; i < 6; i++) { const x0 = -0.8 + (i * 1.6) / 6, x1 = x0 + 1.6 / 6, y = (x: number) => -topY + 0.16 + 0.12 * (x * x) / 0.64, h2 = spike ? 0.3 : 0.17, m = (x0 + x1) / 2 + 0.05; if (spike) { c.lineTo(m * a * 1.08, (y(m) - h2) * b); c.lineTo(x1 * a, i === 5 ? -0.92 * b : y(x1) * b); } else c.quadraticCurveTo(m * a * 1.05, (y(m) - h2) * b, x1 * a, i === 5 ? -0.92 * b : y(x1) * b); }
      else c.bezierCurveTo(-0.42 * a, -topY * 1.05 * b, 0.42 * a, -topY * 1.05 * b, 0.8 * a, -0.92 * b);
      c.bezierCurveTo(1.16 * a, -0.62 * b, 1.12 * a, -0.08 * b, 0.88 * a, 0.12 * b); c.quadraticCurveTo(0.84 * a, 0.42 * b, 0.6 * a, 0.62 * b);
      for (let i = 0; i < 5; i++) { const x0 = 0.6 - i * 0.24, d = tuft ? 0.16 : 0.07; c.quadraticCurveTo((x0 - 0.05) * a, (0.66 + d + 0.03 * (i % 2)) * b, (x0 - 0.24) * a, (i === 4 ? 0.62 : 0.66) * b); }
      c.quadraticCurveTo(-0.84 * a, 0.42 * b, -0.88 * a, 0.12 * b); c.closePath();
    };
    shell(h, path, col, () => {
      if (style === "buzz" || style === "fade_top") { const g = c.createLinearGradient(0, -0.3 * b, 0, 0.6 * b); g.addColorStop(0, FADE0); g.addColorStop(1, FADE1); c.fillStyle = g; c.fillRect(-1.3 * a, -0.3 * b, 2.6 * a, 1.3 * b); return; }
      c.beginPath(); c.moveTo(-0.6 * a, -0.68 * b); c.quadraticCurveTo(-0.05 * a, -0.92 * b, 0.46 * a, -0.7 * b); ink(c, 0.09 * a, col.accent ?? col.fold);
      for (let i = -2; i <= 2; i++) strand(c, [(i * 0.16 + 0.06) * a, -0.6 * b, (i * 0.3 + 0.05) * a, -0.1 * b, i * 0.24 * a, 0.5 * b], col.fold, lw * 0.6);
    }); return;
  }
  if (style === "locs") for (let i = 0; i < 9; i++) { const x = -1.0 + i * 0.25; lock(h, col, x * 0.8, -0.7, x * 1.06, 1.12 + 0.12 * (i % 2)); }
  if (style === "pigtails") for (const s of [-1, 1]) braid(h, col, s * 1.06 * a, 0.3 * b, 1.05, col.accent ?? TIE, pose.follow.tail);
  if (style === "puffs") puffs.back!(h, col);
  const path = () => {
    c.beginPath(); c.moveTo(-wide * a + sw, (len - 0.16) * b); c.bezierCurveTo(-1.2 * a, 0.2 * b, -1.22 * a, -0.72 * b, -0.72 * a, -0.98 * b); c.bezierCurveTo(-0.4 * a, -topY * 1.04 * b, 0.4 * a, -topY * 1.04 * b, 0.72 * a, -0.98 * b); c.bezierCurveTo(1.22 * a, -0.72 * b, 1.2 * a, 0.2 * b, wide * a + sw, (len - 0.16) * b);
    if (len > 0.9) { c.quadraticCurveTo(wide * a, len * b, 0.8 * a, len * b); c.quadraticCurveTo(0, (len + 0.08) * b, -0.8 * a, len * b); c.quadraticCurveTo(-wide * a, len * b, -wide * a + sw, (len - 0.16) * b); }
    else { c.quadraticCurveTo(0.76 * a, len * b, 0.4 * a, (len + 0.02) * b); c.quadraticCurveTo(0, (len + 0.14) * b, -0.4 * a, (len + 0.02) * b); c.quadraticCurveTo(-0.76 * a, len * b, -wide * a + sw, (len - 0.16) * b); } c.closePath();
  };
  shell(h, path, col, () => {
    c.beginPath(); c.moveTo(-0.66 * a, -0.72 * b); c.quadraticCurveTo(-0.1 * a, -0.98 * b, 0.5 * a, -0.74 * b); ink(c, 0.09 * a, tied || parted ? col.fold : col.accent ?? col.fold);
    for (let i = -3; i <= 3; i++) if (tied) strand(c, [i * 0.3 * a, (len + 0.02) * b, i * 0.3 * a, -0.2 * b, i * 0.05 * a, -0.86 * b], col.fold, lw * 0.5); else strand(c, [i * 0.1 * a, -0.86 * b, i * 0.36 * a, -0.2 * b, i * 0.31 * a, (len - 0.05) * b], col.fold, lw * 0.5);
    if (parted) { c.beginPath(); c.moveTo(0, -1.2 * b); c.lineTo(0, len * b); ink(c, lw * 0.7); }
    if (style === "buzz" || style === "fade_top") { const g = c.createLinearGradient(0, -0.2 * b, 0, 0.6 * b); g.addColorStop(0, FADE0); g.addColorStop(1, FADE1); c.fillStyle = g; c.fillRect(-1.3 * a, -0.2 * b, 2.6 * a, 1.1 * b); }
  });
  if (style === "top_bun" || style === "bun_ribbon") topBun.back!(h, col);
  if (style === "high_puff") highPuff.back!(h, col);
  if (style === "ponytail") {
    const s = pose.follow.tail * 0.3 * a, tail = () => { c.beginPath(); c.moveTo(-0.14 * a, -0.5 * b); c.bezierCurveTo(-0.42 * a, 0.1 * b, -0.36 * a + s, 0.9 * b, -0.05 * a + s, 1.55 * b); c.quadraticCurveTo(0.08 * a + s, 1.6 * b, 0.12 * a + s, 1.45 * b); c.bezierCurveTo(0.4 * a + s, 0.9 * b, 0.4 * a, 0.1 * b, 0.14 * a, -0.5 * b); c.closePath(); };
    shell(h, tail, col, () => strand(c, [0, -0.3 * b, -0.12 * a, 0.5 * b, 0.02 * a + s, 1.3 * b], col.fold, lw * 0.6)); c.beginPath(); c.roundRect(-0.18 * a, -0.6 * b, 0.36 * a, 0.16 * b, 0.05 * a); fillInk(c, PUFF_TIE, lw * 0.7);
  }
}

// ---------- headwear ----------
export const domeP = (c: C2, a: number, b: number, k: number, y0: number, top: number, wid = 1.08) => { const sh = -0.05 * a * k; c.beginPath(); c.moveTo(-wid * a + sh, y0); c.bezierCurveTo(-wid * a + sh, top * b * 0.66, -0.64 * a + sh, top * b, 0.02 * a, top * b); c.bezierCurveTo(0.68 * a, top * b, wid * a, top * b * 0.66, wid * a - 0.06 * a * k, y0); c.quadraticCurveTo(0, y0 + 0.1 * b, -wid * a + sh, y0); c.closePath(); };
export const inkDome = (h: HeadCtx, y0: number, top: number, wid: number, col: string, inside?: () => void) => { const { c, a, b, k, lw } = h, p = () => domeP(c, a, b, k, y0 * b, top, wid); p(); c.fillStyle = col; c.fill(); if (inside) { c.save(); p(); c.clip(); inside(); c.restore(); } p(); ink(c, lw * 1.05); };
const seams = (h: HeadCtx, col: string, top: number) => { const { c, a, b, lw } = h; for (const x of [-0.55, 0, 0.55]) { c.beginPath(); c.moveTo(0.02 * a, top * b); c.quadraticCurveTo(x * 1.2 * a, top * 0.8 * b, x * 1.3 * a, -0.4 * b); ink(c, lw * 0.5, col); } };
export const bill = (h: HeadCtx, col: string, dir: number) => { const { c, a, b, k, lw } = h; c.beginPath(); if (k < 0.2) c.ellipse(0, -0.34 * b, 0.86 * a, 0.2 * b, 0, 0, Math.PI); else c.ellipse(dir * 1.12 * a, -0.36 * b, 0.46 * a, 0.1 * b, dir * 0.22, 0, 7); c.closePath(); fillInk(c, col, lw); };
const hoodOuter = (h: HeadCtx) => { const { c, a, b, k } = h, sh = -0.1 * a * k; c.moveTo(-0.72 * a + sh, 1.14 * b); c.bezierCurveTo(-1.42 * a + sh, 0.72 * b, -1.44 * a + sh, -0.82 * b, -0.72 * a + sh, -1.18 * b); c.bezierCurveTo(-0.3 * a + sh, -1.42 * b, 0.5 * a + sh, -1.38 * b, 0.86 * a, -1.06 * b); c.bezierCurveTo(1.36 * a, -0.6 * b, (1.32 - 0.2 * k) * a, 0.7 * b, 0.68 * a, 1.14 * b); c.quadraticCurveTo(0, 1.32 * b, -0.72 * a + sh, 1.14 * b); c.closePath(); };
const scarfOuter = (h: HeadCtx) => { const { c, a, b, k } = h, sh = -0.05 * a * k; c.moveTo(-0.5 * a, 1.24 * b); c.bezierCurveTo(-1.3 * a + sh, 0.9 * b, -1.24 * a + sh, -0.96 * b, -0.2 * a, -1.16 * b); c.bezierCurveTo(0.9 * a, -1.28 * b, 1.32 * a, -0.4 * b, 1.06 * a, 0.42 * b); c.quadraticCurveTo(0.9 * a, 1.1 * b, 0.46 * a, 1.3 * b); c.quadraticCurveTo(0, 1.42 * b, -0.5 * a, 1.24 * b); c.closePath(); };
const faceHole = (h: HeadCtx, ry = 0.88, y = 0.1) => { const { c, a, b, k } = h; c.moveTo((0.9 + 0.16 * k) * a, y * b); c.ellipse(0.16 * a * k, y * b, 0.9 * a, ry * b, 0, 0, Math.PI * 2); };
export const bandAround = (h: HeadCtx, col: string, trim: string) => { const { c, a, b, k, lw } = h, path = () => { c.beginPath(); c.moveTo((-1.06 - 0.04 * k) * a, -0.42 * b); c.quadraticCurveTo(0, -0.66 * b, 1.05 * a, -0.46 * b); }; path(); ink(c, 0.26 * b + 2 * lw); path(); ink(c, 0.26 * b, col); path(); ink(c, 0.07 * b, trim); };
/** cut: hair above this height (b units, negative = up) is tucked away under the hat */
export type Hat2 = HatPart & { cut?: number; backView?: (h: HeadCtx, col: string, trim: string) => void };
const flat = (h: HeadCtx): HeadCtx => ({ ...h, k: 0 });
export const HATS2: Record<HatKind2, Hat2> = {
  cap_back: { top: 1.24, cut: -0.4, back: (h, col) => { if (h.k >= 0.2) bill(h, col, -1); },
    front: (h, col, trim) => { const { c, a, b, k, lw } = h; inkDome(h, -0.42, -1.2, 1.08, col, () => seams(h, trim, -1.2)); if (k < 0.2) { c.beginPath(); c.ellipse(0, -0.44 * b, 0.36 * a, 0.26 * b, 0, Math.PI, 0); c.closePath(); fillInk(c, "#F8F2EC", lw * 0.7); } c.beginPath(); c.moveTo(-1.06 * a, -0.45 * b); c.quadraticCurveTo(0, -0.33 * b, 1.04 * a, -0.45 * b); ink(c, lw * 2.4, trim); },
    backView: (h, col, trim) => { inkDome(flat(h), -0.3, -1.2, 1.08, col, () => seams(h, trim, -1.2)); bill(flat(h), col, 1); } },
  beanie_slouch: { top: 1.48, cut: -0.36,
    front: (h, col, trim) => { const { c, a, b, k, lw } = h; c.beginPath(); c.moveTo(-1.08 * a, -0.4 * b); c.bezierCurveTo(-1.34 * a, -0.95 * b, (-1.0 - 0.2 * k) * a, -1.5 * b, -0.3 * a, -1.44 * b); c.bezierCurveTo(0.45 * a, -1.42 * b, 1.1 * a, -1.05 * b, 1.06 * a, -0.4 * b); c.closePath(); fillInk(c, col, lw * 1.05);
      for (const x of [-0.6, -0.1, 0.4]) strand(c, [x * a, -1.26 * b, (x + 0.06) * a, -0.95 * b, (x + 0.14) * a, -0.62 * b], trim, lw * 0.6); c.beginPath(); c.roundRect((-1.12 - 0.05 * k) * a, -0.62 * b, (2.22 - 0.06 * k) * a, 0.32 * b, 0.12 * b); fillInk(c, trim, lw); for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 0.165 * a, -0.56 * b); c.lineTo(i * 0.165 * a, -0.37 * b); ink(c, lw * 0.4, col); } } },
  sun_hat: { top: 1.36, cut: -0.5, back: (h, col) => { const { c, a, b, k, lw } = h; c.beginPath(); c.ellipse(0.05 * a * k, -0.5 * b, 1.72 * a, 0.3 * b, 0, 0, 7); fillInk(c, col, lw); },
    front: (h, col, trim) => { const { c, a, b, k, lw } = h, x = 0.05 * a * k; inkDome(h, -0.56, -1.3, 0.98, col, () => { c.fillStyle = trim; c.beginPath(); c.moveTo(-1.3 * a, -0.82 * b); c.quadraticCurveTo(0, -0.68 * b, 1.3 * a, -0.82 * b); c.lineTo(1.3 * a, -0.4 * b); c.lineTo(-1.3 * a, -0.4 * b); c.fill(); });
      c.beginPath(); c.ellipse(x, -0.5 * b, 1.72 * a, 0.3 * b, 0, 0, Math.PI); c.quadraticCurveTo(x - 0.9 * a, -0.66 * b, x, -0.52 * b); c.quadraticCurveTo(x + 0.9 * a, -0.66 * b, x + 1.72 * a, -0.5 * b); c.closePath(); fillInk(c, col, lw * 1.05); c.beginPath(); c.ellipse(x, -0.52 * b, 1.45 * a, 0.2 * b, 0, 0.35, Math.PI - 0.35); ink(c, lw * 0.5, "rgba(150,104,50,0.6)"); } },
  peaked_cap: { top: 1.42, cut: -0.4,
    front: (h, col, trim) => { const { c, a, b, k, lw } = h, sh = -0.05 * a * k; c.beginPath(); c.moveTo(-1.0 * a + sh, -0.58 * b); c.bezierCurveTo(-1.42 * a + sh, -0.86 * b, -1.1 * a + sh, -1.32 * b, -0.1 * a, -1.33 * b); c.bezierCurveTo(0.95 * a, -1.33 * b, 1.4 * a, -0.98 * b, 1.02 * a, -0.58 * b); c.closePath(); fillInk(c, col, lw * 1.05); strand(c, [-0.9 * a, -1.0 * b, 0, -1.2 * b, 0.9 * a, -1.02 * b], trim, lw * 0.6);
      c.beginPath(); if (k < 0.2) c.ellipse(0, -0.42 * b, 0.92 * a, 0.18 * b, 0, 0, Math.PI); else c.ellipse((0.86 + 0.2 * k) * a, -0.38 * b, 0.56 * a, 0.12 * b, 0.16, 0, 7); c.closePath(); fillInk(c, "#2B2A3C", lw); c.beginPath(); c.roundRect(-1.05 * a + sh, -0.66 * b, (2.08 - 0.05 * k) * a, 0.26 * b, 0.08 * b); fillInk(c, trim, lw); c.beginPath(); c.arc((0.05 + 0.5 * k) * a, -0.68 * b, 0.12 * a, 0, 7); fillInk(c, "#F2C14E", lw * 0.6); },
    backView: (h, col, trim) => { const { c, a, b, lw } = h; inkDome(flat(h), -0.4, -1.32, 1.16, col); c.beginPath(); c.roundRect(-1.06 * a, -0.6 * b, 2.12 * a, 0.28 * b, 0.08 * b); fillInk(c, trim, lw); } },
  visor: { top: 1.0, front: (h, col, trim) => { const { c, a, b, k, lw } = h; c.beginPath(); if (k < 0.2) c.ellipse(0, -0.46 * b, 0.98 * a, 0.22 * b, 0, 0, Math.PI); else c.ellipse((0.9 + 0.24 * k) * a, -0.44 * b, 0.62 * a, 0.12 * b, 0.12, 0, 7); c.closePath(); fillInk(c, col, lw);
      c.beginPath(); c.moveTo((-1.08 - 0.04 * k) * a, -0.36 * b); c.quadraticCurveTo(0, -0.62 * b, 1.04 * a, -0.42 * b); c.lineTo(1.0 * a, -0.68 * b); c.quadraticCurveTo(0, -0.88 * b, (-1.1 - 0.04 * k) * a, -0.6 * b); c.closePath(); fillInk(c, trim, lw); },
    backView: (h, _c, trim) => bandAround(flat(h), trim, "#FFFFFF") },
  sweatband: { top: 1.0, front: bandAround, backView: (h, col, trim) => bandAround(flat(h), col, trim) },
  hood_up: { top: 1.44, cut: -0.72, back: (h, col) => { h.c.beginPath(); hoodOuter(h); fillInk(h.c, col, h.lw); },
    front: (h, col, trim) => { const { c, a, b, k, lw } = h; c.beginPath(); hoodOuter(h); faceHole(h); c.fillStyle = col; c.fill("evenodd"); c.beginPath(); hoodOuter(h); ink(c, lw * 1.05); const rim = () => { c.beginPath(); faceHole(h); c.closePath(); }; rim(); ink(c, 0.13 * a + 1.6 * lw); rim(); ink(c, 0.13 * a, trim); strand(c, [-0.5 * a, -1.12 * b, -1.0 * a, -0.7 * b, (-1.12 - 0.08 * k) * a, 0.1 * b], trim, lw * 0.6); },
    backView: (h, col, trim) => { const { c, a, b, lw } = h; c.beginPath(); hoodOuter(flat(h)); fillInk(c, col, lw * 1.05); c.beginPath(); c.moveTo(0, -1.3 * b); c.quadraticCurveTo(0.06 * a, 0, 0, 1.2 * b); ink(c, lw * 0.7, trim); } },
  headscarf: { top: 1.24, cut: 9, back: (h, col) => { const { c, a, b, k, lw } = h; c.beginPath(); c.ellipse(-0.06 * a * k, 1.02 * b, 0.86 * a, 0.42 * b, 0, 0, 7); fillInk(c, col, lw); },
    front: (h, col, trim) => { const { c, a, b, lw } = h; c.beginPath(); scarfOuter(h); faceHole(h, 0.8, 0.08); c.fillStyle = col; c.fill("evenodd"); c.beginPath(); scarfOuter(h); ink(c, lw * 1.05); c.beginPath(); faceHole(h, 0.8, 0.08); c.closePath(); ink(c, lw);
      strand(c, [0.7 * a, 0.78 * b, 0.1 * a, 1.26 * b, -0.7 * a, 0.9 * b], trim, lw * 0.8); strand(c, [0.5 * a, -0.84 * b, -0.5 * a, -1.1 * b, -1.02 * a, -0.3 * b], trim, lw * 0.7); },
    backView: (h, col, trim) => { const { c, a, b, lw } = h; c.beginPath(); c.moveTo(-0.62 * a, 1.3 * b); c.bezierCurveTo(-1.34 * a, 0.7 * b, -1.24 * a, -1.16 * b, 0, -1.17 * b); c.bezierCurveTo(1.24 * a, -1.16 * b, 1.34 * a, 0.7 * b, 0.62 * a, 1.3 * b); c.quadraticCurveTo(0, 1.55 * b, -0.62 * a, 1.3 * b); c.closePath(); fillInk(c, col, lw * 1.05); strand(c, [-0.9 * a, -0.4 * b, 0, 0.5 * b, 0.5 * a, 1.2 * b], trim, lw * 0.7); strand(c, [0.8 * a, -0.6 * b, 0.3 * a, 0.4 * b, -0.3 * a, 1.2 * b], trim, lw * 0.6); } },
  bucket_hat: { top: 1.26, cut: -0.4,
    front: (h, col, trim) => { const { c, a, b, k, lw } = h; inkDome(h, -0.6, -1.2, 0.98, col, () => { c.beginPath(); c.moveTo(-1.2 * a, -0.78 * b); c.quadraticCurveTo(0, -0.7 * b, 1.2 * a, -0.78 * b); ink(c, lw * 1.6, trim); }); c.beginPath(); c.moveTo(-0.96 * a, -0.68 * b); c.quadraticCurveTo(0, -0.58 * b, 0.96 * a, -0.68 * b); c.lineTo((1.34 + 0.08 * k) * a, -0.24 * b); c.quadraticCurveTo(0, -0.02 * b, -1.36 * a, -0.24 * b); c.closePath(); fillInk(c, col, lw * 1.05); c.beginPath(); c.moveTo(-1.2 * a, -0.34 * b); c.quadraticCurveTo(0, -0.14 * b, 1.2 * a, -0.34 * b); ink(c, lw * 0.55, trim); } },
};
export const HAT_COL2: Record<HatKind2, [string, string]> = { cap_back: ["#D9483A", "#FFF4E2"], beanie_slouch: ["#6E8B4E", "#54703A"], sun_hat: ["#EBCB8B", "#D9594C"], peaked_cap: ["#3D5A80", "#2C4363"], visor: ["#F4F1E8", "#2F79C2"], sweatband: ["#FF2A3D", "#FFFFFF"], hood_up: ["#7C6BB0", "#5E4F92"], headscarf: ["#3E8E8A", "#2D6C69"], bucket_hat: ["#D8B26A", "#A97F3C"] };
