// Hybrid25D hair parts. Every style is a smooth rounded silhouette (no sawtooth), drawn in head-local px:
// origin = head centre, +x = facing side, a/b = head half width/height, k = turn (0 front .. 1 profile).
// back() draws behind the head (buns, long backs, curls), front() over it. anchors: where accessories attach.
// To add a style: write back/front + anchors, add the name to HairStyle, give it a `top` (headroom, b units above centre).
import { CARD } from "../look2/card2";
import { ink, fillInk, P2, C2 } from "../draw";
import type { HeadCtx } from "../rig2d";
import { INK } from "../palette";

export type HairStyle = "messy_swept" | "bun_ribbon" | "short_part" | "bob" | "ponytail" | "curly_round" | "bald_sides" | "side_sweep" | "curly_full" | "none";
export type HairCols = { hair: string; fold: string; accent?: string };
export type HairPart = { back?: (h: HeadCtx, col: HairCols) => void; front?: (h: HeadCtx, col: HairCols) => void;
  tie?: (h: HeadCtx) => P2; clips?: (h: HeadCtx) => [number, number, number][]; top: number };
export const HAIR_STYLES: HairStyle[] = ["messy_swept", "bun_ribbon", "short_part", "bob", "ponytail", "curly_round", "bald_sides", "side_sweep"];

const shape = (c: C2, path: () => void, fill: string, lw: number) => { path(); fillInk(c, fill, lw); };
export const strand = (c: C2, pts: number[], col: string, w: number) => { c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); if (CARD?.strands !== undefined && CARD.strands < 1) { c.save(); c.globalAlpha *= CARD.strands; ink(c, w, col); c.restore(); } else ink(c, w, col); };

// ---------- messy_swept (Son): rounded tufts swept toward the facing side, soft rounded fringe locks ----------
const messyPath = (h: HeadCtx) => {
  const { c, a, b, k, pose } = h, sw = pose.follow.hair, sh = -0.08 * a * k;
  const pt = (deg: number, r: number, sway = 0): P2 => { const th = (deg * Math.PI) / 180; return [a * r * Math.cos(th) + sh + sway * sw * 0.14 * a + (deg < 90 ? k * 0.05 * a * (r - 1) * 6 : 0), -b * r * Math.sin(th) * 0.97]; };
  // valleys on the outer contour (back -> front) and the rounded bump of each tuft between them
  const V: [number, number][] = [[182, 1.05], [160, 1.11], [137, 1.15], [113, 1.17], [89, 1.17], [65, 1.15], [41, 1.1], [18, 1.04]];
  const bump = [0.13, 0.17, 0.15, 0.19, 0.16, 0.18, 0.13];
  c.beginPath(); const s0 = pt(196, 1.02); c.moveTo(s0[0], s0[1] + 0.1 * b);
  let p = pt(V[0][0], V[0][1]); c.lineTo(p[0], p[1]);
  for (let i = 0; i < V.length - 1; i++) {
    const [d0, r0] = V[i], [d1, r1] = V[i + 1], D = d0 - d1, sway = 0.3 + 0.7 * Math.sin((i / (V.length - 1)) * Math.PI);
    const c1 = pt(d0 - 0.3 * D, r0 + bump[i] * 1.15, sway), c2 = pt(d1 - 0.12 * D, r1 + bump[i] * 0.95, sway), q = pt(d1, r1); // tip leans forward = swept
    c.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], q[0], q[1]); p = q;
  }
  const ft = 0.06 * a * k;
  c.quadraticCurveTo(a * 1.06 + sh, -0.3 * b, a * 0.98 + sh, -0.1 * b); // front temple
  // fringe: three soft rounded locks hanging over the forehead, tips leaning toward the face side
  const lock = (tx: number, ty: number, vx: number, vy: number, w: number) => { c.bezierCurveTo(tx + w * 0.9, ty - 0.12 * b, tx + w * 0.55, ty + 0.02 * b, tx, ty); c.bezierCurveTo(tx - w * 0.7, ty - 0.02 * b, vx + w * 0.3, vy + 0.06 * b, vx, vy); };
  lock(a * 0.74 + ft, -0.17 * b, a * 0.46 + ft, -0.44 * b, 0.16 * a);
  lock(a * 0.2 + ft, -0.24 * b, -a * 0.14 + ft, -0.5 * b, 0.22 * a);
  lock(-a * 0.42 + ft * 0.5, -0.3 * b, -a * 0.8 + sh, -0.44 * b, 0.2 * a);
  c.bezierCurveTo(-a * 0.96 + sh, -0.3 * b, -a * 1.0 + sh, -0.1 * b, -a * 0.98 + sh, 0.06 * b);
  c.closePath();
};
const messy: HairPart = { top: 1.38,
  front: (h, col) => { const { c, a, b, k, lw } = h;
    messyPath(h); c.fillStyle = col.hair; c.fill();
    c.save(); messyPath(h); c.clip();
    if (col.accent) { c.beginPath(); c.moveTo(-0.78 * a, -0.84 * b); c.quadraticCurveTo(0, -1.14 * b, 0.64 * a, -0.86 * b); ink(c, 0.1 * a, col.accent); }
    strand(c, [-0.55 * a, -1.0 * b, 0.05 * a, -0.82 * b, 0.42 * a + 0.05 * a * k, -0.5 * b], col.fold, lw * 0.7); // soft inner flow lines
    strand(c, [-0.2 * a, -1.12 * b, 0.4 * a, -0.95 * b, 0.82 * a, -0.62 * b], col.fold, lw * 0.6);
    c.restore();
    messyPath(h); ink(c, lw * 1.05); },
  clips: (h) => [[-0.72 * h.a, -0.5 * h.b, -0.9]],
  tie: (h) => [-0.5 * h.a, -0.95 * h.b],
};

// ---------- bun_ribbon (Mother): high bun, side-swept wave, face-framing lock ----------
const bunX = (h: HeadCtx) => -0.1 * h.a - 0.32 * h.a * h.k;
const motherPath = (h: HeadCtx) => {
  const { c, a, b, k } = h, sh = -0.06 * a * k;
  c.beginPath();
  c.moveTo(-1.02 * a + sh, 0.42 * b);
  c.quadraticCurveTo(-1.18 * a + sh, 0.15 * b, -1.08 * a + sh, -0.15 * b);
  c.quadraticCurveTo(-1.22 * a + sh, -0.55 * b, -0.9 * a + sh, -0.82 * b);
  c.quadraticCurveTo(-0.55 * a + sh, -1.2 * b, 0.05 * a + sh, -1.14 * b);
  c.quadraticCurveTo(0.75 * a, -1.12 * b, 1.02 * a, -0.62 * b);
  c.quadraticCurveTo(1.2 * a, -0.25 * b, 1.06 * a, 0.08 * b);
  c.quadraticCurveTo(1.15 * a, 0.3 * b, 0.98 * a, 0.42 * b);
  c.quadraticCurveTo(0.86 * a, 0.25 * b, 0.9 * a, 0.05 * b);
  c.quadraticCurveTo(0.95 * a, -0.25 * b, 0.62 * a, -0.42 * b);
  c.quadraticCurveTo(0.25 * a + 0.1 * a * k, -0.68 * b, -0.18 * a, -0.62 * b);
  c.quadraticCurveTo(-0.55 * a, -0.55 * b, -0.8 * a, -0.25 * b);
  c.quadraticCurveTo(-0.92 * a, 0.05 * b, -0.82 * a, 0.3 * b);
  c.quadraticCurveTo(-0.9 * a, 0.42 * b, -1.02 * a + sh, 0.42 * b);
  c.closePath();
};
const bun: HairPart = { top: 1.5,
  back: (h, col) => { const { c, a, b, k, lw } = h, bx = bunX(h);
    c.beginPath(); c.ellipse(-0.04 * a * k, 0.05 * b, a * 1.08, b * 0.62, 0, 0, 7); fillInk(c, col.fold, lw);
    c.beginPath(); c.arc(bx, -1.12 * b, 0.36 * a, 0, 7); fillInk(c, col.hair, lw);
    c.beginPath(); c.arc(bx - 0.08 * a, -1.16 * b, 0.2 * a, 3.4, 5.4); ink(c, lw * 0.6, col.fold); },
  front: (h, col) => { const { c, a, b, lw } = h;
    motherPath(h); c.fillStyle = col.hair; c.fill();
    c.save(); motherPath(h); c.clip(); c.beginPath(); c.moveTo(-0.85 * a, -0.6 * b); c.quadraticCurveTo(-0.2 * a, -1.05 * b, 0.6 * a, -0.85 * b); ink(c, 0.09 * a, col.accent ?? "#8A5A42");
    c.beginPath(); c.moveTo(0.6 * a, -0.4 * b); c.quadraticCurveTo(0.95 * a, -0.2 * b, 0.9 * a, 0.2 * b); ink(c, lw * 0.6, col.fold); c.restore();
    motherPath(h); ink(c, lw * 1.05); },
  tie: (h) => [bunX(h) + 0.05 * h.a, -0.82 * h.b],
  clips: (h) => [[-0.78 * h.a - 0.04 * h.a * h.k, -0.36 * h.b, -1.0], [-0.66 * h.a - 0.04 * h.a * h.k, -0.52 * h.b, -0.85]],
};

// ---------- short_part (Father): neat side part, optional silver temples (accent) ----------
const partPath = (h: HeadCtx) => {
  const { c, a, b, k } = h, sh = -0.05 * a * k;
  c.beginPath();
  c.moveTo(-1.04 * a + sh, 0.02 * b);
  c.quadraticCurveTo(-1.12 * a + sh, -0.6 * b, -0.7 * a + sh, -0.95 * b);
  c.quadraticCurveTo(-0.1 * a, -1.22 * b, 0.55 * a, -1.06 * b);
  c.quadraticCurveTo(1.0 * a, -0.92 * b, 1.04 * a, -0.4 * b);
  c.lineTo(1.0 * a, -0.08 * b);
  c.quadraticCurveTo(0.9 * a, -0.35 * b, 0.72 * a + 0.05 * a * k, -0.6 * b);
  c.quadraticCurveTo(0.3 * a, -0.78 * b, -0.2 * a, -0.74 * b);
  c.quadraticCurveTo(-0.7 * a, -0.7 * b, -0.9 * a, -0.25 * b);
  c.lineTo(-0.94 * a, 0.02 * b);
  c.closePath();
};
const shortPart: HairPart = { top: 1.2,
  front: (h, col) => { const { c, a, b, lw } = h; partPath(h); c.fillStyle = col.hair; c.fill();
    c.save(); partPath(h); c.clip();
    if (col.accent) { c.fillStyle = col.accent; c.fillRect(-1.3 * a, -0.62 * b, 0.48 * a, 0.7 * b); c.fillRect(0.78 * a, -0.62 * b, 0.5 * a, 0.7 * b); }
    c.globalAlpha = 0.5; for (const [x0, y0, x1, y1] of [[-0.6, -0.95, 0.3, -1.0], [-0.4, -0.85, 0.5, -0.9], [-0.75, -0.75, -0.1, -0.88]]) { c.beginPath(); c.moveTo(x0 * a, y0 * b); c.quadraticCurveTo((x0 + x1) / 2 * a, (y0 + y1) / 2 * b - 0.06 * b, x1 * a, y1 * b); ink(c, lw * 0.5, col.accent ?? col.fold); } c.globalAlpha = 1;
    c.restore(); partPath(h); ink(c, lw * 1.05);
    c.beginPath(); c.moveTo(-0.2 * a, -0.74 * b); c.quadraticCurveTo(-0.1 * a, -0.95 * b, 0.05 * a, -1.08 * b); ink(c, lw * 0.6); },
  clips: (h) => [[-0.8 * h.a, -0.45 * h.b, -1.0]], tie: (h) => [-0.7 * h.a, -0.85 * h.b],
};

// ---------- bob: chin-length rounded bob with soft blunt bangs ----------
const bobPath = (h: HeadCtx) => {
  const { c, a, b, k, pose } = h, sh = -0.06 * a * k, sw = pose.follow.hair * 0.06 * a;
  c.beginPath();
  c.moveTo(-1.08 * a + sh + sw, 0.58 * b);
  c.bezierCurveTo(-1.3 * a + sh, 0.2 * b, -1.24 * a + sh, -0.7 * b, -0.7 * a + sh, -1.06 * b);
  c.bezierCurveTo(-0.3 * a, -1.26 * b, 0.6 * a, -1.2 * b, 0.95 * a, -0.8 * b);
  c.bezierCurveTo(1.22 * a, -0.45 * b, 1.18 * a - 0.1 * a * k, 0.2 * b, 1.06 * a - 0.12 * a * k + sw, 0.56 * b);
  c.quadraticCurveTo(0.96 * a - 0.1 * a * k, 0.62 * b, 0.86 * a - 0.1 * a * k, 0.5 * b);  // rounded tip of the face-side lock
  c.bezierCurveTo(0.88 * a, 0.1 * b, 0.9 * a, -0.2 * b, 0.78 * a, -0.36 * b);
  // bangs: shallow scallops across the forehead
  c.quadraticCurveTo(0.6 * a, -0.3 * b, 0.42 * a, -0.38 * b); c.quadraticCurveTo(0.2 * a, -0.3 * b, 0.0 * a, -0.4 * b); c.quadraticCurveTo(-0.22 * a, -0.32 * b, -0.44 * a, -0.42 * b);
  c.quadraticCurveTo(-0.7 * a, -0.38 * b, -0.82 * a, -0.18 * b);
  c.bezierCurveTo(-0.9 * a, 0.1 * b, -0.88 * a, 0.4 * b, -0.92 * a + sh, 0.52 * b);
  c.quadraticCurveTo(-1.0 * a + sh, 0.62 * b, -1.08 * a + sh + sw, 0.58 * b);
  c.closePath();
};
const bob: HairPart = { top: 1.25,
  back: (h, col) => { const { c, a, b, k, lw } = h; c.beginPath(); c.ellipse(-0.1 * a * k, 0.12 * b, a * 1.12, b * 0.55, 0, 0, 7); fillInk(c, col.fold, lw); },
  front: (h, col) => { const { c, a, b, lw } = h; bobPath(h); c.fillStyle = col.hair; c.fill();
    c.save(); bobPath(h); c.clip(); strand(c, [-0.6 * a, -0.95 * b, 0.1 * a, -1.1 * b, 0.7 * a, -0.8 * b], col.fold, lw * 0.6); strand(c, [-1.0 * a, -0.2 * b, -1.1 * a, 0.2 * b, -1.0 * a, 0.5 * b], col.fold, lw * 0.6); c.restore();
    bobPath(h); ink(c, lw * 1.05); },
  tie: (h) => [-0.55 * h.a, -0.98 * h.b], clips: (h) => [[-0.7 * h.a, -0.62 * h.b, -0.7]],
};

// ---------- ponytail: smooth cap, tail from the back of the crown with follow-through ----------
export const capPath = (h: HeadCtx, fringe = true) => {
  const { c, a, b, k } = h, sh = -0.05 * a * k;
  c.beginPath();
  c.moveTo(-1.02 * a + sh, 0.15 * b);
  c.bezierCurveTo(-1.18 * a + sh, -0.4 * b, -0.9 * a + sh, -1.08 * b, -0.1 * a, -1.13 * b);
  c.bezierCurveTo(0.6 * a, -1.15 * b, 1.06 * a, -0.75 * b, 1.04 * a, -0.25 * b);
  c.quadraticCurveTo(1.02 * a, -0.05 * b, 0.94 * a, 0.0 * b);
  if (fringe) { c.bezierCurveTo(0.95 * a, -0.3 * b, 0.7 * a, -0.55 * b, 0.25 * a + 0.08 * a * k, -0.58 * b); c.bezierCurveTo(-0.2 * a, -0.62 * b, -0.7 * a, -0.5 * b, -0.88 * a, -0.15 * b); }
  else c.bezierCurveTo(0.9 * a, -0.6 * b, -0.6 * a, -0.75 * b, -0.88 * a, -0.15 * b);
  c.lineTo(-0.9 * a + sh, 0.15 * b); c.closePath();
};
const tailRoot = (h: HeadCtx): P2 => [-0.55 * h.a - 0.45 * h.a * h.k, -0.72 * h.b];
const ponytail: HairPart = { top: 1.25,
  back: (h, col) => { const { c, a, b, k, lw, pose } = h, [rx, ry] = tailRoot(h), sw = pose.follow.tail * 0.25 * a;
    if (k < 0.2) { c.beginPath(); c.ellipse(-0.98 * a, 0.25 * b, 0.22 * a, 0.5 * b, 0.15, 0, 7); fillInk(c, col.fold, lw); return; }
    c.beginPath(); c.moveTo(rx + 0.1 * a, ry - 0.08 * b);
    c.bezierCurveTo(rx - 0.55 * a, ry + 0.05 * b, rx - 0.6 * a + sw, ry + 0.9 * b, rx - 0.35 * a + sw * 1.4, ry + 1.55 * b);
    c.quadraticCurveTo(rx - 0.25 * a + sw * 1.4, ry + 1.6 * b, rx - 0.18 * a + sw * 1.2, ry + 1.45 * b);
    c.bezierCurveTo(rx - 0.25 * a + sw, ry + 0.9 * b, rx - 0.12 * a, ry + 0.3 * b, rx + 0.15 * a, ry + 0.12 * b); c.closePath();
    fillInk(c, col.hair, lw); strand(c, [rx - 0.2 * a, ry + 0.2 * b, rx - 0.4 * a + sw, ry + 0.8 * b, rx - 0.3 * a + sw * 1.3, ry + 1.35 * b], col.fold, lw * 0.6); },
  front: (h, col) => { const { c, a, b, lw } = h; capPath(h); c.fillStyle = col.hair; c.fill();
    c.save(); capPath(h); c.clip(); strand(c, [0.6 * a, -0.62 * b, 0.0 * a, -1.0 * b, -0.6 * a, -0.85 * b], col.fold, lw * 0.6); c.restore();
    capPath(h); ink(c, lw * 1.05); },
  tie: tailRoot, clips: (h) => [[-0.6 * h.a, -0.6 * h.b, -0.9]],
};

// ---------- curly_round: soft cloud of round curls (union outline, one ink pass + one fill pass) ----------
const curlCircles = (h: HeadCtx, front: boolean): [number, number, number][] => {
  const { a, b, k } = h, out: [number, number, number][] = [], sh = -0.06 * a * k;
  if (!front) { for (let i = 0; i <= 9; i++) { const th = Math.PI * (1.12 - i * 0.137), r = 0.3 * a + ((i * 37) % 5) * 0.018 * a;
    out.push([Math.cos(th) * a * 1.0 + sh, -Math.sin(th) * b * 1.0, r]); } out.push([sh - 0.05 * a, -0.55 * b, 0.75 * a]); }
  else for (let i = 0; i < 5; i++) out.push([(-0.72 + i * 0.36) * a + 0.06 * a * k, -0.66 * b + (i % 2) * 0.05 * b, 0.21 * a]);
  return out;
};
const curls = (h: HeadCtx, col: HairCols, front: boolean) => { const { c, lw } = h, cs = curlCircles(h, front);
  for (const [x, y, r] of cs) { c.beginPath(); c.arc(x, y, r + lw, 0, 7); c.fillStyle = "#16223B"; c.fill(); }
  for (const [x, y, r] of cs) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col.hair; c.fill(); }
  for (const [x, y, r] of cs.slice(0, front ? 5 : 10)) { c.beginPath(); c.arc(x + r * 0.15, y + r * 0.1, r * 0.45, 3.6, 5.6); ink(c, lw * 0.5, col.fold); } };
const curly: HairPart = { top: 1.32, back: (h, col) => curls(h, col, false), front: (h, col) => curls(h, col, true),
  tie: (h) => [-0.6 * h.a, -0.95 * h.b], clips: (h) => [[-0.8 * h.a, -0.55 * h.b, -1.0]] };

// ---------- bald_sides: shiny crown, horseshoe of hair over the ears ----------
const bald: HairPart = { top: 1.02,
  front: (h, col) => { const { c, a, b, k, lw } = h;
    const patch = (s: number) => { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(-0.62 * a, -0.62 * b); c.bezierCurveTo(-0.95 * a, -0.6 * b, -1.1 * a, -0.2 * b, -1.04 * a, 0.22 * b);
      c.quadraticCurveTo(-0.96 * a, 0.3 * b, -0.88 * a, 0.18 * b); c.bezierCurveTo(-0.92 * a, -0.1 * b, -0.85 * a, -0.42 * b, -0.62 * a, -0.62 * b); c.closePath(); fillInk(c, col.hair, lw); c.restore(); };
    if (k < 0.2) { patch(1); patch(-1); } else { c.save(); c.translate(-0.06 * a * k, 0); patch(1 + 0.15 * k); c.restore(); }
    c.globalAlpha = 0.55; c.beginPath(); c.ellipse(0.15 * a + 0.1 * a * k, -0.78 * b, 0.28 * a, 0.09 * b, -0.25, 0, 7); c.fillStyle = "#FFFFFF"; c.fill(); c.globalAlpha = 1; },
  tie: (h) => [-0.8 * h.a, -0.4 * h.b], clips: () => [],
};

// ---------- side_sweep: one big smooth swoop across the forehead ----------
const sweepPath = (h: HeadCtx) => {
  const { c, a, b, k, pose } = h, sh = -0.05 * a * k, sw = pose.follow.hair * 0.08 * a;
  c.beginPath();
  c.moveTo(-1.04 * a + sh, 0.05 * b);
  c.bezierCurveTo(-1.16 * a + sh, -0.55 * b, -0.85 * a + sh, -1.12 * b, -0.1 * a, -1.16 * b);
  c.bezierCurveTo(0.6 * a, -1.2 * b, 1.15 * a + sw, -0.8 * b, 1.06 * a + sw, -0.3 * b);
  c.quadraticCurveTo(1.0 * a + sw, -0.12 * b, 0.86 * a + sw, -0.16 * b);                 // rounded swoop tip over the face-side temple
  c.bezierCurveTo(0.72 * a, -0.42 * b, 0.3 * a, -0.5 * b, -0.1 * a + 0.06 * a * k, -0.66 * b);
  c.bezierCurveTo(-0.5 * a, -0.78 * b, -0.82 * a, -0.5 * b, -0.92 * a, -0.15 * b);
  c.lineTo(-0.94 * a + sh, 0.05 * b); c.closePath();
};
const sideSweep: HairPart = { top: 1.24,
  front: (h, col) => { const { c, a, b, lw } = h; sweepPath(h); c.fillStyle = col.hair; c.fill();
    c.save(); sweepPath(h); c.clip(); strand(c, [-0.5 * a, -1.0 * b, 0.4 * a, -0.95 * b, 0.95 * a, -0.35 * b], col.fold, lw * 0.6); strand(c, [-0.2 * a, -0.78 * b, 0.4 * a, -0.7 * b, 0.8 * a, -0.25 * b], col.fold, lw * 0.5); c.restore();
    sweepPath(h); ink(c, lw * 1.05); },
  tie: (h) => [-0.7 * h.a, -0.85 * h.b], clips: (h) => [[-0.8 * h.a, -0.45 * h.b, -1.0]],
};

// ---------- curly_full: curly_round with the crown filled in, so no scalp shows between fringe and cloud in close-ups ----------
const curlyFull: HairPart = { ...curly, front: (h, col) => { const { c, a, b, k, lw } = h, sh = -0.02 * a * k, crown: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) crown.push([(-0.78 + i * 0.31) * a + sh, (-0.86 - 0.17 * Math.sin(((i + 0.5) / 6) * Math.PI)) * b, (0.25 + 0.03 * (i % 2)) * a]);
  const fringe: [number, number, number][] = Array.from({ length: 6 }, (_, i) => [(-0.86 + i * 0.335) * a + sh, (-0.6 - 0.13 * Math.sin(((i + 0.5) / 6) * Math.PI) + (i % 2) * 0.05) * b, 0.215 * a]);
  for (const [x, y, r] of [...crown, ...fringe]) { c.beginPath(); c.arc(x, y, r + lw, 0, 7); c.fillStyle = INK; c.fill(); }
  for (const [x, y, r] of [...crown, ...fringe]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col.hair; c.fill(); }
  for (const [x, y, r] of [...crown, ...fringe]) { c.beginPath(); c.arc(x + r * 0.1, y + r * 0.15, r * 0.5, 3.7, 5.5); ink(c, lw * 0.5, col.fold); } } };

export const HAIR: Record<HairStyle, HairPart> = { curly_full: curlyFull, messy_swept: messy, bun_ribbon: bun, short_part: shortPart, bob, ponytail, curly_round: curly, bald_sides: bald, side_sweep: sideSweep, none: { top: 1.0 } };

// ---------- hair accessories ----------
export type HairAccessory = "none" | "ribbon" | "clips" | "headband";
export function drawHairAccessories(h: HeadCtx, part: HairPart, acc: HairAccessory[], col: { ribbon: string; clip: string; band: string }) {
  const { c, a, b, lw, pose } = h;
  if (acc.includes("headband")) { c.beginPath(); c.moveTo(-0.95 * a - 0.05 * a * h.k, -0.45 * b); c.bezierCurveTo(-0.8 * a, -1.15 * b, 0.7 * a, -1.15 * b, 0.95 * a, -0.5 * b); ink(c, 0.1 * a + 2 * lw * 0.8); ink(c, 0.1 * a, col.band); }
  if (acc.includes("ribbon") && part.tie) { const [rx, ry] = part.tie(h), sw = pose.follow.tail * 0.12 * a;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx + s * 0.28 * a, ry - 0.2 * b, rx + s * 0.3 * a, ry + 0.02 * b); c.closePath(); fillInk(c, col.ribbon, lw * 0.8); }
    const tail = () => { c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx - 0.05 * a + sw, ry + 0.2 * b, rx - 0.12 * a + sw, ry + 0.34 * b); };
    tail(); ink(c, 0.06 * a + 2 * lw * 0.8); tail(); ink(c, 0.06 * a, col.ribbon);
    c.beginPath(); c.arc(rx, ry, 0.07 * a, 0, 7); fillInk(c, col.ribbon, lw * 0.8); }
  if (acc.includes("clips") && part.clips) for (const [cx, cy, r] of part.clips(h)) { c.save(); c.translate(cx, cy); c.rotate(r); c.beginPath(); c.roundRect(-0.14 * a, -0.04 * a, 0.28 * a, 0.08 * a, 0.04 * a); fillInk(c, col.clip, lw * 0.7); c.restore(); }
}
void shape;
