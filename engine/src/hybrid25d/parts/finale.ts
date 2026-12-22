// Act 4-6 costume states drawn on the puppet (all opt-in through ActorTrack: coat, loopAt, socksAt): a coat of red volcano foam
// that drips off the brows, Sam's duct tape loop hanging round an elbow, and bare socks once Marcus has kicked his sneakers off.
import { fillInk, ink } from "../draw";
import { INK } from "../palette";

type C2 = CanvasRenderingContext2D;
type P2 = [number, number];
const FOAM = ["#F0452F", "#F8674C", "#FF8D70", "#E23327"], PALE = "#FFD6C6";
const h1 = (n: number) => { const v = Math.sin(n * 91.7 + 3.1) * 4375.5; return v - Math.floor(v); };
/** foam blobs: one ink pass, one colour pass, then soft highlights, so the heap reads as a single inked shape */
const heap = (c: C2, L: [number, number, number][], lw: number, seed = 0) => {
  for (const [x, y, r] of L) { c.beginPath(); c.arc(x, y, r + lw * 0.95, 0, 7); c.fillStyle = INK; c.fill(); }
  L.forEach(([x, y, r], i) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = FOAM[Math.floor(h1(i + seed) * FOAM.length)]; c.fill(); });
  L.forEach(([x, y, r], i) => { if (h1(i * 3 + seed) < 0.62) { c.beginPath(); c.arc(x - r * 0.3, y - r * 0.32, r * 0.3, 0, 7); c.fillStyle = PALE; c.fill(); } });
};
/** head frame (origin = head centre, a / b = half width / height): cap, brow dollops, drips. k 0..1 = how much foam, drip 0..1 = how far the drips have run */
export function drawFoamHead(c: C2, a: number, b: number, lw: number, k: number, drip: number) {
  if (k <= 0.01) return; const L: [number, number, number][] = [];
  for (let i = 0; i <= 12; i++) { const th = Math.PI * (1.06 - (i / 12) * 1.12), r = a * (0.24 + 0.1 * h1(i)) * (0.4 + 0.6 * k); L.push([Math.cos(th) * a * 1.0, -Math.sin(th) * b * 0.98 - r * 0.15, r]); }
  for (let i = 0; i < 7; i++) L.push([(-0.6 + i * 0.2) * a, -b * (1.08 + 0.16 * h1(i + 40) - 0.12 * Math.abs(i - 3) / 3), a * (0.24 + 0.09 * h1(i + 20)) * (0.4 + 0.6 * k)]);
  // drips: down the temples, off both eyebrows and off the chin side; each ends in a fat bead
  const D: [number, number, number, number][] = [[-0.86, -0.3, 0.72, 0.09], [-0.34, -0.42, 0.26, 0.075], [0.4, -0.42, 0.34, 0.08], [0.88, -0.25, 0.6, 0.085], [0.04, -0.62, 0.18, 0.07]];
  const run = (pass: number) => { for (const [x, y, len, w] of D) { const e = Math.max(0.04, len * k * (0.35 + 0.65 * drip)), W = w * a; c.beginPath(); c.moveTo(x * a, y * b); c.quadraticCurveTo(x * a + 0.02 * a, (y + e * 0.5) * b, x * a, (y + e) * b); ink(c, W * 2 + (pass ? 0 : lw * 1.9), pass ? "#F0452F" : INK); c.beginPath(); c.arc(x * a, (y + e) * b, W * 1.3 + (pass ? 0 : lw * 0.95), 0, 7); c.fillStyle = pass ? "#F0452F" : INK; c.fill();
      if (pass) { c.beginPath(); c.arc(x * a - W * 0.4, (y + e) * b - W * 0.4, W * 0.42, 0, 7); c.fillStyle = PALE; c.fill(); } } };
  run(0); run(1); heap(c, L, lw);
}
/** body frame: dollops on both shoulders and a splash down the chest. n = neck, sh = the two shoulders, H = figure height */
export function drawFoamBody(c: C2, n: P2, s0: P2, s1: P2, H: number, lw: number, k: number) {
  if (k <= 0.01) return; const L: [number, number, number][] = [], q = 0.4 + 0.6 * k;
  for (const [s, d] of [[s0, -1], [s1, 1]] as [P2, number][]) for (let i = 0; i < 4; i++) L.push([s[0] + d * (0.012 - i * 0.014) * H, s[1] - (0.012 + 0.012 * h1(i + d)) * H, (0.024 + 0.01 * h1(i * 3 + d)) * H * q]);
  for (let i = 0; i < 6; i++) L.push([n[0] + (h1(i) - 0.5) * 0.1 * H, n[1] + (0.05 + 0.024 * i) * H, (0.021 - 0.002 * i) * H * q]);
  heap(c, L, lw, 7);
}
/** the tape loop round an elbow, in two halves so the sleeve runs through it. j = elbow, dir = unit vector along the forearm */
export function drawTapeLoop(c: C2, half: "back" | "front", j: P2, H: number, lw: number, swing = 0) {
  const rx = 0.05 * H, ry = 0.078 * H, w = 0.02 * H; c.save(); c.translate(j[0], j[1] + ry * 0.72); c.rotate(swing);
  const arc = () => { c.beginPath(); if (half === "back") c.ellipse(0, 0, rx, ry, 0, Math.PI, 2 * Math.PI); else c.ellipse(0, 0, rx, ry, 0, -0.35, Math.PI + 0.35); };
  arc(); ink(c, w + 2 * lw, INK); arc(); const g = c.createLinearGradient(-rx, -ry, rx, ry); g.addColorStop(0, "#F1F3F6"); g.addColorStop(0.5, "#B3BBC6"); g.addColorStop(1, "#7A8390"); ink(c, w, g as unknown as string);
  if (half === "front") { c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0.5, 1.5); ink(c, w * 0.24, "#FFFFFF"); for (const q of [0.3, 1.2, 2.2]) { c.beginPath(); c.moveTo(Math.cos(q) * (rx - w * 0.4), Math.sin(q) * (ry - w * 0.4)); c.lineTo(Math.cos(q + 0.05) * (rx + w * 0.4), Math.sin(q + 0.05) * (ry + w * 0.4)); ink(c, lw * 0.4, "rgba(70,78,92,0.7)"); } }
  c.restore();
}
/** a plain white tube sock where the sneaker was: same box as drawShoe */
export function drawSock(c: C2, x: number, y: number, L: number, h: number, lw: number, pitch: number, col = "#FFFFFF") {
  c.save(); c.translate(x, y); c.rotate(-pitch); c.beginPath(); c.moveTo(-0.28 * L, -1.0 * h); c.lineTo(-0.3 * L, -0.28 * h); c.quadraticCurveTo(-0.32 * L, 0, -0.1 * L, 0); c.lineTo(0.42 * L, 0); c.quadraticCurveTo(0.6 * L, -0.02 * h, 0.58 * L, -0.3 * h); c.quadraticCurveTo(0.5 * L, -0.62 * h, 0.1 * L, -0.7 * h); c.lineTo(0.06 * L, -1.0 * h); c.closePath(); fillInk(c, col, lw);
  for (const q of [0.86, 0.7]) { c.beginPath(); c.moveTo(-0.28 * L, -q * h); c.lineTo(0.06 * L, -q * h); ink(c, lw * 0.9, "#FF1F3D"); } c.beginPath(); c.arc(-0.2 * L, -0.12 * h, 0.12 * L, Math.PI, Math.PI * 1.6); ink(c, lw * 0.5, "#C9CFDC"); c.restore();
}
