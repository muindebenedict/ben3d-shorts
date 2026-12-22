// Hybrid25D shared 2D drawing primitives (no imports from the rig, so parts/ and rig2d.ts can both use them).
import { INK } from "./palette";
import { clamp01, lerp } from "./motion";

export type P2 = [number, number];
export type C2 = CanvasRenderingContext2D;
export const ink = (c: C2, w: number, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
export const fillInk = (c: C2, fill: string, w: number) => { c.fillStyle = fill; c.fill(); ink(c, w); };
export const poly = (c: C2, pts: P2[]) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); };
export const dot = (c: C2, x: number, y: number, r: number, col: string, lw: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); fillInk(c, col, lw); };
// stroke the same path twice: ink band then fill band (outlined ribbon / strap / string)
export const band = (c: C2, path: () => void, w: number, fill: string, lw: number) => { path(); ink(c, w + 2 * lw); path(); ink(c, w, fill); };

// outlined tube along a polyline: ink pass then fill pass (rounded caps/joins), optional cel fold band on one side
export function tube(c: C2, pts: P2[], w: number, fill: string, lw: number, fold?: string, foldSide = -1) {
  poly(c, pts); ink(c, w + 2 * lw); poly(c, pts); ink(c, w, fill);
  if (fold) {
    const off: P2[] = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [p[0] - (dy / d) * w * 0.27 * foldSide, p[1] + (dx / d) * w * 0.27 * foldSide]; });
    poly(c, off); ink(c, w * 0.42, fold); // inset band: offset 0.27w + half width 0.21w < 0.5w, stays inside the tube
  }
}
// rounded joint: straight bones p0->j->p2 with a smooth fillet of radius r at the joint (soft sleeve / trouser bend,
// never a sharp box-pipe corner). Returns a dense polyline for tube().
export function fillet(p0: P2, j: P2, p2: P2, r: number, n = 7, cap = 0.45): P2[] {
  const d1 = Math.hypot(j[0] - p0[0], j[1] - p0[1]) || 1, d2 = Math.hypot(p2[0] - j[0], p2[1] - j[1]) || 1;
  const rr = Math.min(r, d1 * cap, d2 * cap);
  const A: P2 = [j[0] - ((j[0] - p0[0]) / d1) * rr, j[1] - ((j[1] - p0[1]) / d1) * rr], B: P2 = [j[0] + ((p2[0] - j[0]) / d2) * rr, j[1] + ((p2[1] - j[1]) / d2) * rr];
  const out: P2[] = [p0, A];
  for (let i = 1; i < n; i++) { const u = i / n, v = 1 - u; out.push([v * v * A[0] + 2 * v * u * j[0] + u * u * B[0], v * v * A[1] + 2 * v * u * j[1] + u * u * B[1]]); }
  out.push(B, p2); return out;
}
/** a limb that is fuller at the shoulder / hip and slimmer at the wrist / ankle, with the fold on the shadow side (same call as tube) */
export function taperTube(c: CanvasRenderingContext2D, pts: P2[], w: number, fill: string, lw: number, fold?: string, foldSide = 1) {
  const n = pts.length, acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = acc[n - 1] || 1;
  const nor = pts.map((_p, i): P2 => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; });
  const wd = pts.map((_p, i) => { const u = acc[i] / T; return (w / 2) * (1.15 - 0.2 * u + 0.05 * Math.sin(Math.PI * u)); }), off = (k: number): P2[] => pts.map((p, i) => [p[0] + nor[i][0] * wd[i] * k, p[1] + nor[i][1] * wd[i] * k]);
  const A = off(1), B = off(-1).reverse(), t0 = Math.atan2(-nor[0][1], -nor[0][0]), t1 = Math.atan2(nor[n - 1][1], nor[n - 1][0]);
  const shape = () => { c.beginPath(); A.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.arc(pts[n - 1][0], pts[n - 1][1], wd[n - 1], t1, t1 - Math.PI, true); B.forEach((p) => c.lineTo(p[0], p[1])); c.arc(pts[0][0], pts[0][1], wd[0], t0, t0 - Math.PI, true); c.closePath(); };
  c.lineJoin = "round"; shape(); ink(c, 2 * lw); shape(); c.fillStyle = fill; c.fill();
  if (fold) { const f = off(-0.54 * foldSide); c.beginPath(); f.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); ink(c, w * 0.4, fold); }
}
// the first `len` px of a polyline (short sleeves over a skin arm)
export function headOf(pts: P2[], len: number): P2[] {
  const out: P2[] = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= len) { const u = (len - acc) / (d || 1); out.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); return out; } acc += d; out.push(pts[i]); }
  return out;
}
// analytic 2-bone IK: joint for bones L1, L2 from p0 to target; target pulled inside reach (no stretching).
// bias picks the bend side: the joint lands on the side of the p0->target line that `bias` points to.
export function ik2(p0: P2, tgt: P2, L1: number, L2: number, bias: P2): { j: P2; e: P2; reach: number } {
  let dx = tgt[0] - p0[0], dy = tgt[1] - p0[1], d = Math.hypot(dx, dy) || 1e-6;
  const max = (L1 + L2) * 0.985, min = Math.abs(L1 - L2) + 1e-3;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; } if (d < min) { dx *= min / d; dy *= min / d; d = min; }
  const e: P2 = [p0[0] + dx, p0[1] + dy];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
  const side = Math.sign(ux * bias[1] - uy * bias[0]) || 1; // which normal points along bias
  const nx = -uy * side, ny = ux * side;
  return { j: [p0[0] + ux * a + nx * h, p0[1] + uy * a + ny * h], e, reach: d / (L1 + L2) };
}

// ---------- colour helpers (deterministic, hex in / hex out) ----------
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (v: number[]) => "#" + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
export const mixHex = (a: string, b: string, t: number) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * clamp01(t))); };
export const shade = (c: string, f = 0.82) => toHex(hx(c).map((v) => v * f));            // darker cel fold
export const tint = (c: string, t = 0.25) => mixHex(c, "#FFFFFF", t);                    // lighter highlight
export const mute = (c: string, t = 0.35) => { const [r, g, b] = hx(c), y = 0.3 * r + 0.59 * g + 0.11 * b; return toHex([r, g, b].map((v) => lerp(v, y, t) * 0.97 + 255 * 0.03 * t)); };
