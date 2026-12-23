// Hybrid25D hand pack 4: human hands (owner's picture, December 2026). One skeleton for every shape: a broad palm, four separate fingers, a thumb with a root.
// Same frame as drawHand in rig2d.ts: origin = wrist, +x = along the forearm, L = the old hand length; everything below is written in U = 1.9 L (wrist to fingertips of the open hand).
// Local -y = the thumb side; `s` = -1 mirrors the hand. On with the style token `hands` (every fluid video); without it the old hands are drawn, so finished films stay as they are.
import { ink, C2, P2 } from "./draw";
import { INK } from "./palette";

/** grab = lies over a thing, fingers down the front, thumb on the near side, a gap where the thing is; drape = hangs over an edge, four fingers down the front (blanket, rail, table);
 *  backfist = a closed hand seen from its back: knuckles, no thumb (every near hand, raised fists); wrap = the fingers lie round a cup or a bottle, seen from their back; round = the owner's grip (bed post, tub, chair, an arm): the open hand closed round an edge, back to the camera, four short fingers over it, the thumb along the top; under = carries from below, four fingers curl up in front of the edge; palm = only the back part, for things that bring their own fingers (props3: book, bottle) */
export type HandShape4 = "round" | "under" | "grab" | "drape" | "backfist" | "wrap" | "palm";
const U4 = 1.9;
type Spec = { st?: [f: number, ang: number, len?: number, bend?: number][]; fold?: number[]; thumb?: P2[]; tw?: number; over?: boolean /* the thumb lies across the folded fingers */; web?: boolean /* fingers side by side: lines between them */; deep?: boolean /* those lines start on the back of the hand: bent knuckles */; lines?: P2[][]; flip?: boolean };
/** folded fingers seen from the palm: [y, x from, x to, width], index to little finger */
const COL: [number, number, number, number][] = [[-0.215, 0.35, 0.56, 0.165], [-0.07, 0.37, 0.59, 0.158], [0.07, 0.37, 0.578, 0.152], [0.2, 0.35, 0.54, 0.142]];
const BASE: P2[] = [[0.42, -0.2], [0.45, -0.067], [0.44, 0.066], [0.4, 0.188]], LEN = [0.42, 0.47, 0.44, 0.33], WID = [0.152, 0.156, 0.152, 0.138];
const FIST: P2[] = [[0.15, -0.15], [0.33, -0.18], [0.475, -0.05]], THENAR: P2[] = [[0.4, -0.17], [0.22, -0.09], [0.16, 0.1]];
const fan = (k: number, len = 1, bend = 0): Spec["st"] => [0, 1, 2, 3].map((i) => [i, (i - 1.35) * k, len, bend]);
const SPEC: Record<string, Spec> = {
  fist: { fold: [0, 1, 2, 3], thumb: FIST, tw: 0.17, over: true },
  back: { st: [[0, 0.06, 0.66], [1, 0.05, 0.66], [2, 0.02, 0.64], [3, -0.03, 0.7]], web: true, thumb: [[0.08, -0.15], [0.29, -0.31], [0.49, -0.33]], tw: 0.145 },
  backfist: { st: [[0, 0.1, 0.36], [1, 0.05, 0.38], [2, -0.02, 0.37], [3, -0.09, 0.42]], web: true, deep: true },
  wrap: { st: [[0, 0.03, 0.72], [1, 0.02, 0.7], [2, 0, 0.7], [3, -0.03, 0.8]], web: true, deep: true },
  drape: { st: [[0, -0.05, 0.78], [1, 0, 0.76], [2, 0.03, 0.74], [3, 0.07, 0.8]], web: true, deep: true, thumb: [[0.08, -0.14], [0.27, -0.31], [0.43, -0.36]], tw: 0.145 },
  round: { st: [[0, 0.05, 0.5], [1, 0.03, 0.5], [2, 0, 0.5], [3, -0.05, 0.56]], web: true, thumb: [[0.08, -0.15], [0.27, -0.31], [0.44, -0.33]], tw: 0.145 },
  under: {}, grab: {}, flat: {}, cup: {},
  open_talk: { st: fan(0.15), thumb: [[0.1, -0.13], [0.27, -0.36], [0.4, -0.51]], tw: 0.16, lines: [THENAR] },
  wave: { st: fan(0.2), thumb: [[0.1, -0.13], [0.24, -0.38], [0.34, -0.55]], tw: 0.16, lines: [THENAR] },
  splay: { st: fan(0.3, 1.03), thumb: [[0.1, -0.12], [0.2, -0.4], [0.24, -0.58]], tw: 0.16, lines: [THENAR] },
  palm_stop: { st: fan(0.07, 0.98), web: true, thumb: [[0.1, -0.13], [0.3, -0.36], [0.45, -0.46]], tw: 0.165, lines: [THENAR, [[0.38, 0.12], [0.3, 0.04], [0.33, -0.06]]] },
  point: { st: [[0, -0.02, 1.1]], fold: [1, 2, 3], thumb: [[0.1, -0.16], [0.3, -0.16], [0.46, -0.05]], tw: 0.16, over: true },
  count2: { st: [[0, -0.16, 1.05], [1, 0.12, 1.02]], fold: [2, 3], thumb: [[0.1, -0.12], [0.28, -0.03], [0.46, 0.08]], tw: 0.16, over: true },
  count3: { st: [[0, -0.2, 1.02], [1, 0, 1.02], [2, 0.2, 1]], fold: [3], thumb: [[0.1, -0.08], [0.26, 0.06], [0.44, 0.19]], tw: 0.155, over: true },
  crossed: { st: [[0, 0.13, 1.08], [1, -0.17, 1.02]], fold: [2, 3], thumb: [[0.1, -0.12], [0.28, -0.03], [0.46, 0.08]], tw: 0.16, over: true },
  rock: { st: [[0, -0.12, 1.05], [3, 0.16, 1.15]], fold: [1, 2], thumb: [[0.1, -0.13], [0.28, -0.09], [0.47, 0.0]], tw: 0.16, over: true },
  thumbs_up: { fold: [0, 1, 2, 3], thumb: [[0.15, -0.12], [0.24, -0.38], [0.2, -0.6]], tw: 0.18 },
  ok: { st: [[1, -0.02, 1], [2, 0.16, 1], [3, 0.34, 1.05]], thumb: [[0.09, -0.13], [0.22, -0.44], [0.52, -0.52]], tw: 0.155 },
  claw: { st: [[0, -0.5, 1.05, 1.0], [1, -0.22, 1.05, 1.0], [2, 0.06, 1.05, 1.0], [3, 0.34, 1.1, 1.0]], thumb: [[0.1, -0.12], [0.24, -0.42], [0.42, -0.42]], tw: 0.155 },
  pinch: { fold: [1, 2, 3], thumb: [[0.09, -0.15], [0.36, -0.42], [0.76, -0.39]], tw: 0.15 },
  clasp: { thumb: [[0.12, 0.14], [0.36, 0.24], [0.56, 0.16]], tw: 0.16 },
  palm: {},
};
SPEC.grip_prop = SPEC.fist; SPEC.relaxed = SPEC.back; /* a hand at rest is open and softly curled, never a fist */ SPEC.count1 = SPEC.point; SPEC.peace = SPEC.count2; SPEC.thumbs_down = { ...SPEC.thumbs_up, flip: true };
const smoothLine = (c: C2, p: P2[]) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); const n = p.length; if (n === 2) { c.lineTo(p[1][0], p[1][1]); return; } for (let i = 1; i < n - 2; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.quadraticCurveTo(p[n - 2][0], p[n - 2][1], p[n - 1][0], p[n - 1][1]); };
type Part = { p: P2[]; w: number } | { d: (c: C2) => void };
const palmPath = (c: C2) => { c.beginPath(); c.moveTo(-0.03, -0.22); c.bezierCurveTo(0.1, -0.24, 0.2, -0.29, 0.34, -0.29); c.bezierCurveTo(0.45, -0.29, 0.5, -0.24, 0.5, -0.18); c.lineTo(0.5, 0.15); c.bezierCurveTo(0.5, 0.23, 0.44, 0.27, 0.36, 0.27); c.bezierCurveTo(0.22, 0.27, 0.1, 0.24, -0.03, 0.21); c.closePath(); };
const grabPath = (c: C2) => { c.beginPath(); c.moveTo(-0.03, -0.22); c.bezierCurveTo(0.12, -0.31, 0.3, -0.37, 0.52, -0.36); c.bezierCurveTo(0.78, -0.35, 0.95, -0.22, 0.985, 0.0); c.bezierCurveTo(1.01, 0.14, 1.0, 0.3, 0.95, 0.41); c.bezierCurveTo(0.91, 0.5, 0.8, 0.48, 0.795, 0.38); c.bezierCurveTo(0.79, 0.24, 0.76, 0.135, 0.6, 0.13);
  c.bezierCurveTo(0.46, 0.125, 0.4, 0.16, 0.375, 0.27); c.bezierCurveTo(0.355, 0.38, 0.35, 0.47, 0.29, 0.55); c.bezierCurveTo(0.23, 0.63, 0.12, 0.59, 0.135, 0.49); c.bezierCurveTo(0.145, 0.38, 0.08, 0.3, -0.03, 0.23); c.closePath(); };
const flatPath = (c: C2) => { c.beginPath(); c.moveTo(-0.03, -0.19); c.bezierCurveTo(0.2, -0.22, 0.42, -0.18, 0.62, -0.13); c.lineTo(0.92, -0.075); c.bezierCurveTo(1.0, -0.055, 1.0, 0.05, 0.92, 0.065); c.lineTo(0.5, 0.13); c.bezierCurveTo(0.3, 0.2, 0.12, 0.22, -0.03, 0.2); c.closePath(); };
const fingerPts = ([f, a, len = 1, bend = 0]: [number, number, number?, number?]): P2[] => { const b = BASE[f], l = LEN[f] * len; if (!bend) return [b, [b[0] + l * Math.cos(a), b[1] + l * Math.sin(a)]]; const m: P2 = [b[0] + l * 0.55 * Math.cos(a), b[1] + l * 0.55 * Math.sin(a)]; return [b, m, [m[0] + l * 0.52 * Math.cos(a + bend), m[1] + l * 0.52 * Math.sin(a + bend)]]; };

export function drawHand4(c: C2, x: number, y: number, ang: number, L: number, shape: string, lw0: number, fill: string, s: 1 | -1 = 1, back = false) {
  const U = U4 * L, lw = lw0 / U, S = SPEC[back && (shape === "fist" || shape === "grip_prop") ? "backfist" : shape] ?? SPEC.fist; c.save(); c.translate(x, y); c.rotate(ang); c.scale(U, U * s * (S.flip ? -1 : 1));
  const all: Part[] = [], soft: Part[] = [], cols: Part[] = [], put = (q: Part, ...to: Part[][]) => { all.push(q); for (const t of to) t.push(q); };
  const paint = (q: Part, g: number, col: string) => { if ("d" in q) { q.d(c); c.fillStyle = col; c.fill(); if (g > 0) ink(c, g, col); } else { smoothLine(c, q.p); ink(c, q.w + g, col); } }, line = (p: P2[], k: number) => { smoothLine(c, p); ink(c, lw * k); };
  const thumb: Part | null = S.thumb ? { p: S.thumb, w: S.tw ?? 0.16 } : null;
  if (shape === "grab") put({ d: grabPath }, soft);
  else if (shape === "flat") { put({ d: flatPath }, soft); put({ p: [[0.1, -0.08], [0.33, -0.25], [0.54, -0.27]], w: 0.145 }, soft); }          // edge-on open hand: offering, sliding, karate
  else if (shape === "cup") { put({ p: [[0.06, 0.0], [0.4, 0.2], [0.7, 0.16], [0.93, -0.08]], w: 0.3 }, soft); put({ p: [[0.14, -0.02], [0.36, -0.18], [0.56, -0.2]], w: 0.15 }, soft); } // holds water, a chin, a small thing
  else if (shape === "under") { put({ d: palmPath }, soft); put({ p: [[0.2, 0.07], [0.77, 0.09]], w: 0.34 }, soft); for (let i = 0; i < 4; i++) put({ p: [[0.32 + i * 0.15, 0.12], [0.33 + i * 0.15, [-0.2, -0.235, -0.215, -0.15][i]]], w: 0.155 }, cols); }
  else { put({ d: palmPath }, soft); if (shape === "drape") put({ p: [[0.0, -0.005], [0.14, -0.005]], w: 0.46 }, soft); for (const f of S.st ?? []) put({ p: fingerPts(f), w: WID[f[0]] }, soft);
    if (shape === "ok") put({ p: [[0.42, -0.2], [0.68, -0.3], [0.66, -0.47], [0.54, -0.53]], w: 0.145 }, soft);
    if (shape === "pinch") put({ p: [[0.42, -0.2], [0.66, -0.2], [0.82, -0.32]], w: 0.15 }, soft);
    if (shape === "clasp") for (let i = 0; i < 4; i++) put({ p: [[0.14 + i * 0.145, -0.2 + i * 0.012], [0.27 + i * 0.145, 0.05 + i * 0.012]], w: 0.15 }, cols);
    for (const f of S.fold ?? []) { const [cy, x0, x1, w] = COL[f]; put({ p: [[x0, cy], [x1, cy]], w }, cols); }
    if (thumb) put(thumb, ...(S.over || shape === "clasp" ? [] : [soft])); }
  for (const q of all) paint(q, 2 * lw, INK); for (const q of soft) paint(q, 0, fill);
  // fingers that lie side by side, and the folded ones: each has its own edge
  if (S.web) for (let i = 0; i < 3; i++) { const a = fingerPts(S.st![i]), b = fingerPts(S.st![i + 1]), m = (u: number): P2 => [(a[0][0] + b[0][0]) / 2 + u * (Math.min(a[1][0], b[1][0]) - a[0][0]), ((a[0][1] + b[0][1]) / 2) * (1 - u) + ((a[1][1] + b[1][1]) / 2) * u]; line([m(S.deep ? -0.22 : 0.1), m(1.02)], 0.62); }
  for (const q of cols.slice().reverse()) { paint(q, 1.25 * lw, INK); paint(q, 0, fill); }
  if (thumb && (S.over || shape === "clasp")) { paint(thumb, 1.4 * lw, INK); paint(thumb, 0, fill); if (shape !== "clasp") { const [a, b] = thumb.p, w = thumb.w; paint({ p: [[a[0] - 0.06, a[1] + 0.045], [a[0] + 0.02, a[1] + 0.035], [a[0] + (b[0] - a[0]) * 0.6, a[1] + (b[1] - a[1]) * 0.6 + 0.012]], w: w + 0.012 }, 0, fill); } }
  if (thumb && !S.over && S.fold?.length === 4) { c.beginPath(); c.ellipse(0.2, -0.13, 0.08, 0.09, 0, 0, 7); c.fillStyle = fill; c.fill(); }
  for (const l of S.lines ?? []) line(l, 0.5);
  if (shape === "grab") { line([[0.945, -0.15], [0.84, -0.2], [0.7, -0.15]], 0.62); line([[0.985, 0.03], [0.87, -0.03], [0.72, 0.02]], 0.62); }
  if (shape === "flat") { line([[0.58, 0.0], [0.76, 0.005], [0.93, -0.005]], 0.5); line([[0.56, 0.065], [0.72, 0.06], [0.84, 0.045]], 0.4); }
  if (shape === "cup") line([[0.62, 0.17], [0.78, 0.1], [0.9, -0.03]], 0.45);
  c.restore(); }

const TURN = new Set(["relaxed", "fist", "backfist", "wrap", "round", "grip_prop", "open_talk", "wave", "splay", "palm_stop", "palm"]);
/** angle and side of a hand as seen on screen (a figure that faces right): `a` = direction of the forearm, `inward` = which way the body is from this arm (front view), `left` = the hand is behind the middle of the head.
 *  The thumb points to the body or the head, up on a level arm, forward on a hanging one. A grab always opens downwards and the wrist bends towards level; draped fingers hang down. */
export const handSide4 = (shape: string, a: number, rot: number, front: boolean, inward: 1 | -1, left: boolean): { a: number; s: 1 | -1 } => { let w = a + rot; const cs = Math.cos(w), sn = Math.sin(w);
  if (shape === "grab") { if (Math.abs(cs) > 0.2) { const lv = cs > 0 ? 0 : Math.PI, d = Math.atan2(Math.sin(lv - w), Math.cos(lv - w)); w += d * 0.5; return { a: w, s: cs > 0 ? 1 : -1 }; } return { a: w, s: sn > 0 ? -1 : 1 }; }
  if (shape === "under") { const lv = cs > 0 ? 0 : Math.PI, d = Math.atan2(Math.sin(lv - w), Math.cos(lv - w)); w += d * 0.8; return { a: w, s: cs > 0 ? 1 : -1 }; } // fingers always point up
  if (shape === "drape") return { a: Math.PI / 2 - 0.28 * cs, s: front ? inward : -1 };
  if (!TURN.has(shape)) return { a: w, s: 1 }; if (front) return { a: w, s: Math.abs(sn) > 0.35 ? ((sn > 0 ? inward : -inward) as 1 | -1) : cs >= 0 ? 1 : -1 }; return { a: w, s: sn < -0.6 && left ? -1 : 1 }; };
/** middle of the grip from the wrist, in L: along the hand, across it. Hands that close over a thing hold it under the knuckles, all others count from the middle of the palm */
const KNUCKLE = new Set(["grip_prop", "drape", "backfist", "wrap", "round"]);
/** hands whose wrist turns by itself / hands that may lie in front of the thing on a card of their own (pin.over) */
export const TURNS4 = new Set<string>(["grab", "drape", "under"]), LIES_OVER4 = new Set<string>(["grab", "drape", "under", "round"]);
export const palmAt4 = (shape: string): P2 => (shape === "grab" ? [0.585 * U4, 0.13 * U4] : shape === "under" ? [0.55 * U4, -0.02 * U4] : [KNUCKLE.has(shape) ? 0.8 : 0.5, 0]);
