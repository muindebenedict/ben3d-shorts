// Hybrid25D hats / headwear, drawn over the hair in head-local px (same frame as parts/hair.ts).
// To add a hat (or any uniform headwear): add a HatKind, a HatPart with front (+ optional back) and its `top`
// (headroom above the head centre in b units; the canvas grows to fit), and a default colour in HAT_COL.
import { ink, fillInk, band, C2 } from "../draw";
import type { HeadCtx } from "../rig2d";

export type HatKind = "none" | "chef_toque" | "cap_visor" | "beanie" | "hard_hat" | "headset";
export type HatPart = { back?: (h: HeadCtx, col: string, trim: string) => void; front: (h: HeadCtx, col: string, trim: string) => void; top: number };
export const HAT_KINDS: HatKind[] = ["chef_toque", "cap_visor", "beanie", "hard_hat", "headset"];
export const HAT_COL: Record<HatKind, [string, string]> = { none: ["#000000", "#000000"], chef_toque: ["#FBFAF6", "#E2DED4"], cap_visor: ["#3F6FA8", "#F4F1E8"],
  beanie: ["#C8574A", "#A84538"], hard_hat: ["#F2C230", "#D9A51C"], headset: ["#2E3440", "#5B6575"] };

const domePath = (c: C2, a: number, b: number, k: number, y0: number, top: number, wid = 1.06) => {
  const sh = -0.05 * a * k; c.beginPath(); c.moveTo(-wid * a + sh, y0);
  c.bezierCurveTo(-wid * a + sh, top * b * 0.62, -0.62 * a + sh, top * b, 0.02 * a, top * b);
  c.bezierCurveTo(0.66 * a, top * b, wid * a, top * b * 0.62, wid * a - 0.06 * a * k, y0);
  c.quadraticCurveTo(0, y0 + 0.08 * b, -wid * a + sh, y0); c.closePath();
};

const toque: HatPart = { top: 2.25,
  front: (h, col, trim) => { const { c, a, b, k, lw } = h, sh = -0.04 * a * k;
    const puffs: [number, number, number][] = [[-0.55 * a + sh, -1.38 * b, 0.52 * a], [0.06 * a + sh, -1.62 * b, 0.62 * a], [0.62 * a + sh, -1.38 * b, 0.5 * a], [0.04 * a + sh, -1.2 * b, 0.62 * a]];
    for (const [x, y, r] of puffs) { c.beginPath(); c.arc(x, y, r + lw, 0, 7); c.fillStyle = "#16223B"; c.fill(); }
    for (const [x, y, r] of puffs) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
    c.beginPath(); c.arc(-0.2 * a + sh, -1.3 * b, 0.3 * a, 3.4, 4.9); ink(c, lw * 0.55, trim); c.beginPath(); c.arc(0.45 * a + sh, -1.42 * b, 0.28 * a, 3.6, 5.2); ink(c, lw * 0.55, trim);
    c.beginPath(); c.roundRect(-1.02 * a + sh, -1.0 * b, 2.02 * a - 0.04 * a * k, 0.38 * b, 0.1 * b); fillInk(c, col, lw); // pleated band
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 0.26 * a + sh, -0.95 * b); c.lineTo(i * 0.26 * a + sh, -0.68 * b); ink(c, lw * 0.45, trim); } } };

const cap: HatPart = { top: 1.2,
  front: (h, col, trim) => { const { c, a, b, k, lw } = h;
    // visor: front view = a flat crescent under the crown; turned = a bill sticking out toward the face
    c.beginPath(); if (k < 0.2) c.ellipse(0, -0.44 * b, 1.0 * a, 0.17 * b, 0, 0, Math.PI); else c.ellipse(0.78 * a + 0.32 * a * k, -0.46 * b, 0.3 * a + 0.42 * a * k, 0.1 * b, 0.08, 0, 7);
    fillInk(c, col, lw);
    domePath(c, a, b, k, -0.44 * b, -1.16, 1.06); fillInk(c, col, lw);
    c.save(); domePath(c, a, b, k, -0.44 * b, -1.16, 1.06); c.clip(); c.fillStyle = trim; c.fillRect(-0.2 * a + 0.1 * a * k, -1.3 * b, 0.4 * a, 0.9 * b); c.restore();
    domePath(c, a, b, k, -0.44 * b, -1.16, 1.06); ink(c, lw);
    c.beginPath(); c.arc(0.02 * a, -1.15 * b, 0.07 * a, 0, 7); fillInk(c, col, lw * 0.7); } };

const beanie: HatPart = { top: 1.6,
  front: (h, col, trim) => { const { c, a, b, k, lw } = h;
    c.beginPath(); c.arc(0.02 * a, -1.3 * b, 0.22 * a, 0, 7); fillInk(c, trim, lw);           // pompom
    domePath(c, a, b, k, -0.32 * b, -1.2, 1.1); fillInk(c, col, lw);
    c.save(); domePath(c, a, b, k, -0.32 * b, -1.2, 1.1); c.clip(); for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 0.2 * a, -0.5 * b); c.lineTo(i * 0.16 * a, -1.2 * b); ink(c, lw * 0.45, trim); } c.restore();
    c.beginPath(); c.roundRect(-1.12 * a - 0.05 * a * k, -0.56 * b, 2.22 * a - 0.08 * a * k, 0.3 * b, 0.12 * b); fillInk(c, trim, lw);   // ribbed cuff
    for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 0.16 * a, -0.5 * b); c.lineTo(i * 0.16 * a, -0.32 * b); ink(c, lw * 0.4, col); } } };

const hardHat: HatPart = { top: 1.3,
  front: (h, col, trim) => { const { c, a, b, k, lw } = h;
    c.beginPath(); c.ellipse(0.1 * a * k, -0.48 * b, 1.24 * a + 0.12 * a * k, 0.12 * b, 0, 0, 7); fillInk(c, col, lw);         // brim
    domePath(c, a, b, k, -0.5 * b, -1.25, 1.02); fillInk(c, col, lw);
    c.save(); domePath(c, a, b, k, -0.5 * b, -1.25, 1.02); c.clip(); c.fillStyle = trim; c.fillRect(-1.2 * a, -0.62 * b, 2.4 * a, 0.14 * b); c.restore();
    domePath(c, a, b, k, -0.5 * b, -1.25, 1.02); ink(c, lw);
    band(c, () => { c.beginPath(); c.moveTo(-0.5 * a, -1.12 * b); c.quadraticCurveTo(0.02 * a, -1.3 * b, 0.55 * a, -1.12 * b); }, 0.1 * a, trim, lw * 0.7); } };

const headset: HatPart = { top: 1.2,
  front: (h, col, trim) => { const { c, a, b, k, lw, ear, pose } = h;
    const arc = () => { c.beginPath(); if (k < 0.2) { c.moveTo(-ear.x, ear.y - 0.05 * b); c.bezierCurveTo(-1.18 * a, -1.25 * b, 1.18 * a, -1.25 * b, ear.x, ear.y - 0.05 * b); }
      else { c.moveTo(ear.x, ear.y - 0.05 * b); c.bezierCurveTo(ear.x - 0.1 * a, -1.2 * b, 0.55 * a, -1.32 * b, 0.78 * a, -0.92 * b); } };
    band(c, arc, 0.07 * a, col, lw * 0.8);
    const cup = (x: number) => { c.beginPath(); c.ellipse(x, ear.y, 0.16 * a, 0.24 * b, 0, 0, 7); fillInk(c, col, lw); c.beginPath(); c.ellipse(x, ear.y, 0.08 * a, 0.13 * b, 0, 0, 7); fillInk(c, trim, lw * 0.6); };
    if (k < 0.2) { cup(-ear.x); cup(ear.x); } else cup(ear.x);
    // mic boom from the (near) cup to the mouth corner
    const mx = k < 0.2 ? -0.42 * a : 0.15 * a + 0.4 * a * k, my = 0.58 * b, sx = k < 0.2 ? -ear.x : ear.x;
    band(c, () => { c.beginPath(); c.moveTo(sx, ear.y + 0.12 * b); c.quadraticCurveTo(sx + (mx - sx) * 0.3, my + 0.12 * b, mx, my); }, 0.035 * a, col, lw * 0.6);
    c.beginPath(); c.ellipse(mx, my, 0.07 * a, 0.055 * a, 0, 0, 7); fillInk(c, trim, lw * 0.6); void pose; } };

export const HATS: Record<HatKind, HatPart | null> = { none: null, chef_toque: toque, cap_visor: cap, beanie, hard_hat: hardHat, headset };
