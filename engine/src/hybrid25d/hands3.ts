// Hybrid25D hand pack 3 (TOI study). Same frame as drawHand in rig2d.ts: origin = wrist, +x = along the forearm, L = hand length.
// Hands do half of the acting: a clear, big shape held 0.5 s beats three small ones. rig2d.drawHand calls this for new shapes only.
import { ink, C2, P2 } from "./draw";
import { INK } from "./palette";

export type HandShape3 = "thumbs_up" | "thumbs_down" | "ok" | "peace" | "palm_stop" | "claw" | "pinch" | "count1" | "count2" | "count3" | "flat" | "cup" | "clasp" | "crossed" | "rock" | "splay";
const SET = new Set<string>(["thumbs_up", "thumbs_down", "ok", "peace", "palm_stop", "claw", "pinch", "count1", "count2", "count3", "flat", "cup", "clasp", "crossed", "rock", "splay"]);
export const isHand3 = (s: string): s is HandShape3 => SET.has(s);
export const HAND_SHAPES3 = Array.from(SET) as HandShape3[];

type Part = { k: "e"; x: number; y: number; rx: number; ry: number } | { k: "l"; p: P2[]; w: number };
export function drawHand3(c: C2, x: number, y: number, ang: number, L: number, shape: HandShape3, lw: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(ang);
  const parts: Part[] = [], palm = (rx = 0.34, ry = 0.31, px = 0.42, py = 0) => parts.push({ k: "e", x: px * L, y: py * L, rx: rx * L, ry: ry * L });
  // straight finger from a knuckle; bent = second joint turns by `bend` rad
  const fin = (bx: number, by: number, a: number, len: number, w = 0.16, bend = 0) => { const m: P2 = [bx * L + Math.cos(a) * len * L * (bend ? 0.52 : 1), by * L + Math.sin(a) * len * L * (bend ? 0.52 : 1)];
    parts.push({ k: "l", p: bend ? [[bx * L, by * L], m, [m[0] + Math.cos(a + bend) * len * L * 0.5, m[1] + Math.sin(a + bend) * len * L * 0.5]] : [[bx * L, by * L], m], w: w * L }); };
  const row = (n: number, spread: number, len: number, w = 0.155, up = 4) => { for (let i = 0; i < n; i++) { const j = i - (n - 1) / 2; if (i < up) fin(0.55, j * 0.13, j * spread, len - Math.abs(j - 0.3) * 0.05, w); } };
  let grooves = 0, wrapThumb = false;
  switch (shape) {
    case "thumbs_up": palm(0.36, 0.33, 0.44, 0.04); fin(0.36, -0.2, -Math.PI / 2 + 0.08, 0.42, 0.2); grooves = 3; break;
    case "thumbs_down": palm(0.36, 0.33, 0.44, -0.04); fin(0.36, 0.2, Math.PI / 2 - 0.08, 0.42, 0.2); grooves = 3; break;
    case "ok": palm(); fin(0.58, 0.02, -0.1, 0.42); fin(0.56, 0.16, 0.22, 0.38); fin(0.5, 0.26, 0.5, 0.3, 0.14); fin(0.56, -0.16, -0.95, 0.36, 0.15, 1.5); fin(0.34, -0.2, -1.0, 0.4, 0.16, 0.9); break;
    case "peace": case "count2": palm(0.34, 0.32); fin(0.58, -0.1, -0.24, 0.56); fin(0.58, 0.07, 0.2, 0.56); fin(0.36, 0.1, -0.7, 0.3, 0.17); grooves = 1; break;
    case "count1": palm(0.34, 0.32); fin(0.56, -0.08, -0.06, 0.6, 0.165); fin(0.34, -0.02, 0.35, 0.3, 0.17); grooves = 2; break;
    case "count3": palm(0.34, 0.32); fin(0.57, -0.15, -0.3, 0.52); fin(0.6, 0, 0, 0.56); fin(0.57, 0.15, 0.3, 0.5); fin(0.32, -0.04, 0.5, 0.26, 0.16); break;
    case "palm_stop": palm(0.38, 0.36, 0.42); row(4, 0.13, 0.42, 0.17); fin(0.26, -0.24, -1.15, 0.34, 0.18); break;
    case "splay": palm(0.36, 0.34, 0.42); row(4, 0.42, 0.52, 0.15); fin(0.26, -0.24, -1.5, 0.42, 0.17); break;
    case "claw": palm(0.34, 0.32); for (let i = 0; i < 4; i++) { const j = i - 1.5; fin(0.55, j * 0.15, j * 0.34 - 0.2, 0.5, 0.15, 0.95); } fin(0.3, -0.2, -1.3, 0.38, 0.16, 0.9); break;
    case "pinch": palm(0.32, 0.29); fin(0.56, -0.1, -0.35, 0.46, 0.155, 0.75); fin(0.42, 0.14, 0.12, 0.44, 0.165, -0.5); fin(0.5, 0.2, 0.75, 0.24, 0.15); grooves = 0; break;
    case "flat": parts.push({ k: "l", p: [[0.24 * L, 0], [0.9 * L, 0.01 * L]], w: 0.36 * L }); fin(0.32, -0.12, -0.62, 0.3, 0.16); break;                          // edge-on open hand: offering, sliding, karate
    case "cup": parts.push({ k: "l", p: [[0.2 * L, 0.02 * L], [0.52 * L, 0.18 * L], [0.94 * L, -0.02 * L]], w: 0.26 * L }); fin(0.34, -0.06, -0.8, 0.28, 0.16); break;   // holds water, a chin, a small thing
    case "clasp": palm(0.42, 0.36, 0.42); for (let i = 0; i < 4; i++) fin(0.2 + i * 0.15, -0.22 + i * 0.02, 0.62, 0.3, 0.14); fin(0.3, 0.16, -0.2, 0.36, 0.17); break;       // hands knitted in front of the body
    case "crossed": palm(0.34, 0.32); fin(0.56, -0.04, -0.12, 0.56, 0.15); fin(0.56, 0.06, -0.3, 0.52, 0.15); fin(0.34, -0.02, 0.5, 0.26, 0.17); grooves = 1; break;
    case "rock": palm(0.34, 0.32); fin(0.56, -0.18, -0.24, 0.5); fin(0.54, 0.2, 0.26, 0.42, 0.14); fin(0.36, 0, 0.12, 0.3, 0.17); break;
  }
  const pass = (g: number, col: string) => { for (const p of parts) { c.beginPath(); if (p.k === "e") { c.ellipse(p.x, p.y, p.rx + g / 2, p.ry + g / 2, 0, 0, 7); c.fillStyle = col; c.fill(); } else { p.p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); ink(c, p.w + g, col); } } };
  pass(2 * lw, INK); pass(0, fill);
  const g = (x0: number, y0: number, x1: number, y1: number, k = 0.55) => { c.beginPath(); c.moveTo(x0 * L, y0 * L); c.quadraticCurveTo(((x0 + x1) / 2) * L, ((y0 + y1) / 2 - 0.02) * L, x1 * L, y1 * L); ink(c, lw * k); };
  for (let i = 0; i < grooves; i++) { const yy = (grooves === 3 ? [-0.1, 0.05, 0.19] : grooves === 2 ? [0.08, 0.2] : [0.2])[i]; g(0.56, yy, 0.79, yy + 0.05); }
  if (shape === "clasp") for (let i = 0; i < 3; i++) g(0.36 + i * 0.15, -0.16 + i * 0.03, 0.5 + i * 0.15, 0.04 + i * 0.02, 0.5);
  if (shape === "palm_stop" || shape === "splay") { g(0.2, 0.06, 0.52, 0.17, 0.5); g(0.26, -0.1, 0.56, -0.02, 0.4); }                                                // palm creases: the hand faces the lens
  if (shape === "flat") g(0.62, 0.06, 0.96, 0.04, 0.45);
  void wrapThumb; c.restore();
}
