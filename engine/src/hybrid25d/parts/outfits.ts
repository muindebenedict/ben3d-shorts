// Hybrid25D outfits: one base garment + layered overlays (uniforms), rounded sleeves on the 2-bone IK arms, and shoes.
// Torso parts draw in the rig's lean frame with BodyCtx (canvas px, y down). Colours come from the resolved spec palette.
// To add a uniform: write an Overlay (torso and/or front pass, optional sleeve override + hem), add it to OutfitOverlay and
// OVERLAYS, then list it in the parts table of rules/HYBRID-25D-V1.md. No raster images, no per-shot costume changes.
import { ink, fillInk, dot, band, C2 } from "../draw";
import type { BodyCtx, LimbMotif, Pose2D } from "../rig2d";
import { STYLE } from "../style";

export type OutfitBase = "hoodie" | "chore_jacket" | "quilted_coat" | "shirt_collared" | "tee" | "sweater" | "simple_dress";
export type OutfitOverlay = "chef_coat" | "apron" | "cardigan_vest" | "lab_coat" | "tie_lanyard" | "scarf" | "tool_pouch";
export type ShoeKind = "sneaker" | "sneaker_dial" | "flat" | "boot" | "loafer";
export const OUTFIT_BASES: OutfitBase[] = ["hoodie", "chore_jacket", "quilted_coat", "shirt_collared", "tee", "sweater", "simple_dress"];
export const OUTFIT_OVERLAYS: OutfitOverlay[] = ["chef_coat", "apron", "cardigan_vest", "lab_coat", "tie_lanyard", "scarf", "tool_pouch"];
export type Pal = { skin: string; primary: string; primaryFold: string; primaryLight: string; secondary: string; secondaryFold: string; accent: string;
  pants: string; pantsFold: string; shoes: string; tones: Record<string, string> };
export type Fit = { top: number; bot: number }; // torso top width (x shoulder half-width) / hem half-width (H units, already width-scaled)
export type Sleeve = { fill: string; fold: string; cuff?: string; short?: boolean; side?: string; bands?: string; bandN?: number; motif?: LimbMotif }; // side: stripe along the arm; bands: cross stripes / plaid; motif: a print
export type Base = { hem: number; torso: (b: BodyCtx, p: Pal, f: Fit) => void; front?: (b: BodyCtx, p: Pal) => void; back?: (b: BodyCtx, p: Pal) => void; sleeve: (p: Pal) => Sleeve; dress?: boolean; legMotif?: LimbMotif; backMotif?: (b: BodyCtx, p: Pal) => void };
// hem (H units vs the hip, negative = below): the build uses the LOWEST hem of base + overlays for the whole outfit
export type Overlay = { hem?: number; torso?: (b: BodyCtx, p: Pal, f: Fit) => void; front?: (b: BodyCtx, p: Pal) => void; back?: (b: BodyCtx, p: Pal) => void; sleeve?: (p: Pal) => Sleeve; coversFront?: boolean }; // back: cloth hanging behind the body (cape)

// rounded trapezoid torso: shoulders (top) -> hem (bottom); front side bulges a little when turned
export function torsoPath(c: C2, b: BodyCtx, topW: number, botW: number, flare = 0, bulge = 0.012, hemY = b.hemY) {
  const { H, k, sh } = b, y0 = sh[1] - 0.012 * H, r = 0.05 * H, fx = k * bulge * H;
  const xl0 = -topW, xr0 = topW + fx * 0.5, xl1 = -botW - flare * H, xr1 = botW + fx + flare * H;
  c.beginPath();
  c.moveTo(xl0 + r, y0);
  c.lineTo(xr0 - r, y0); c.quadraticCurveTo(xr0, y0, xr0 + 0.004 * H, y0 + r);
  c.quadraticCurveTo(xr0 + fx + 0.01 * H, (y0 + hemY) / 2, xr1, hemY - 0.01 * H);
  c.quadraticCurveTo(xr1, hemY + 0.008 * H, xr1 - 0.02 * H, hemY + 0.008 * H);
  c.lineTo(xl1 + 0.02 * H, hemY + 0.008 * H); c.quadraticCurveTo(xl1, hemY + 0.008 * H, xl1, hemY - 0.01 * H);
  c.quadraticCurveTo(xl0 - 0.012 * H, (y0 + hemY) / 2, xl0 - 0.004 * H, y0 + r); c.quadraticCurveTo(xl0, y0, xl0 + r, y0);
  c.closePath();
}
const foldBand = (c: C2, b: BodyCtx, col: string, w = 0.3) => { c.fillStyle = col; c.fillRect(-b.shW * 1.6, b.sh[1] - 0.05 * b.H, b.shW * (1.6 - 1 + w * 2), b.hemY - b.sh[1] + 0.08 * b.H); };
// close-up polish: tapered cloth folds pulled from the armpits and the waist
const creases = (b: BodyCtx, fold: string, tw: number, bw: number) => { const { c, H, sh, hemY } = b, h = hemY - sh[1], y = sh[1]; c.fillStyle = fold;
  for (const [x0, y0, x1, y1, w] of [[tw * 1.05, 0.2 * h, tw * 0.3, 0.4 * h, 0.011], [tw * 1.05, 0.34 * h, tw * 0.46, 0.52 * h, 0.008], [-tw * 1.05, 0.24 * h, -tw * 0.26, 0.44 * h, 0.011], [bw * 1.1, 0.8 * h, bw * 0.2, 0.68 * h, 0.01], [bw * 1.1, 0.92 * h, bw * 0.42, 0.84 * h, 0.007], [-bw * 1.1, 0.86 * h, -bw * 0.3, 0.74 * h, 0.01]]) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; c.beginPath(); c.moveTo(x0, y + y0 - w * H); c.quadraticCurveTo(mx, y + my - w * H * 0.6, x1, y + y1); c.quadraticCurveTo(mx, y + my + w * H * 1.5, x0, y + y0 + w * H); c.closePath(); c.fill(); } };
// fill + fold band + ink in one call; `inside` draws details clipped to the garment
export const garment = (b: BodyCtx, topW: number, botW: number, flare: number, bulge: number, fill: string, fold: string, foldW: number, inside?: () => void, hemY = b.hemY) => {
  const { c, lw } = b; torsoPath(c, b, topW, botW, flare, bulge, hemY); fillInk(c, fill, lw);
  c.save(); torsoPath(c, b, topW, botW, flare, bulge, hemY); c.clip(); foldBand(c, b, fold, foldW); if (STYLE.polish) creases(b, fold, topW, botW); inside?.(); c.restore();
  torsoPath(c, b, topW, botW, flare, bulge, hemY); ink(c, lw);
};
const T = (p: Pal, key: string, d: string) => p.tones[key] ?? d;

// ---------- bases ----------
const hoodie: Base = { hem: -0.025, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, cuff: p.primaryFold }),
  back: (b, p) => { const { c, H, k, sh, lw } = b; if (k > 0.7) return; c.beginPath(); c.ellipse(-0.035 * H * (0.4 + k), sh[1] - 0.012 * H, 0.105 * H * b.ws, 0.05 * H, 0, Math.PI, 0); c.closePath(); fillInk(c, p.primaryFold, lw); },
  torso: (b, p, f) => { const { c, H, k, lw, hemY } = b, botW = f.bot * H * (1 - 0.25 * k);
    garment(b, b.shW * f.top, botW, 0, 0.02, p.primary, p.primaryFold, 0.18 + 0.12 * k, () => {
      c.fillStyle = p.primaryFold; c.fillRect(-0.3 * H, hemY - 0.024 * H, 0.6 * H, 0.04 * H); c.beginPath(); c.moveTo(-0.3 * H, hemY - 0.024 * H); c.lineTo(0.3 * H, hemY - 0.024 * H); ink(c, lw * 0.6);
      c.fillStyle = p.primaryLight; c.globalAlpha = 0.5; c.fillRect(b.shW * (0.55 - 0.3 * k), b.sh[1], 0.025 * H, hemY - b.sh[1] - 0.04 * H); c.globalAlpha = 1; });
    const px = 0.035 * H * k, py0 = hemY - 0.115 * H, py1 = hemY - 0.03 * H, pw0 = 0.075 * H * b.ws * (1 - 0.3 * k), pw1 = 0.1 * H * b.ws * (1 - 0.3 * k);
    c.beginPath(); c.moveTo(px - pw0, py0); c.lineTo(px + pw0, py0); c.lineTo(px + pw1, py1); c.lineTo(px - pw1, py1); c.closePath(); fillInk(c, p.primary, lw * 0.8);
    c.beginPath(); c.moveTo(px - pw0, py0); c.quadraticCurveTo(px - pw1 * 1.05, (py0 + py1) / 2, px - pw1, py1 - 0.01 * H); c.moveTo(px + pw0, py0); c.quadraticCurveTo(px + pw1 * 1.05, (py0 + py1) / 2, px + pw1, py1 - 0.01 * H); ink(c, lw * 0.6); },
  front: (b, p) => { const { c, H, k, lw, neck, pose } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.008 * H;
    c.beginPath(); c.moveTo(cx - 0.075 * H * (1 - 0.3 * k), y - 0.01 * H); c.quadraticCurveTo(cx, y + 0.07 * H, cx + 0.075 * H * (1 - 0.2 * k), y - 0.01 * H); c.quadraticCurveTo(cx, y + 0.025 * H, cx - 0.075 * H * (1 - 0.3 * k), y - 0.01 * H); c.closePath(); fillInk(c, p.primaryFold, lw * 0.9);
    const sw = pose.follow.tail * 0.05 * H, str = T(p, "string", "#E8F1EE");
    for (const s of [-1, 1]) { if (k > 0.8 && s < 0) continue; const x0 = cx + s * 0.025 * H * (1 - 0.4 * k), y0 = y + 0.035 * H, x1 = x0 + sw + s * 0.004 * H, y1 = y0 + 0.085 * H;
      band(c, () => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sw * 0.3, (y0 + y1) / 2, x1, y1); }, 0.009 * H, str, lw * 0.6);
      c.beginPath(); c.roundRect(x1 - 0.008 * H, y1 - 0.004 * H, 0.016 * H, 0.022 * H, 0.005 * H); fillInk(c, T(p, "aglet", "#DCE7E4"), lw * 0.6); } } };

const choreJacket: Base = { hem: -0.045, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, cuff: p.primaryFold }),
  torso: (b, p, f) => { const { c, H, k, lw, hemY, sh } = b, botW = f.bot * H * (1 - 0.25 * k), px = 0.03 * H * k, btn = T(p, "button", "#3B2A1F");
    garment(b, b.shW * f.top, botW, 0, 0.012, p.primary, p.primaryFold, 0.18 + 0.1 * k, () => {
      c.fillStyle = p.primaryFold; c.fillRect(-0.3 * H, hemY - 0.03 * H, 0.6 * H, 0.04 * H); c.beginPath(); c.moveTo(-0.3 * H, hemY - 0.03 * H); c.lineTo(0.3 * H, hemY - 0.03 * H); ink(c, lw * 0.6);
      c.beginPath(); c.moveTo(px + 0.008 * H, sh[1] + 0.05 * H); c.lineTo(px + 0.008 * H, hemY); ink(c, lw * 0.7); });
    for (let i = 0; i < 3; i++) dot(c, px - 0.006 * H, sh[1] + 0.1 * H + i * 0.07 * H, 0.008 * H, btn, lw * 0.4);
    for (const s of (k < 0.2 ? [-1, 1] : [1, -0.35])) { const x = px + s * 0.065 * H * b.ws * (1 - 0.3 * k), y = sh[1] + 0.07 * H, w = 0.04 * H * (Math.abs(s) < 1 ? 0.6 : 1);
      c.beginPath(); c.roundRect(x - w, y, 2 * w, 0.065 * H, 0.008 * H); fillInk(c, p.primary, lw * 0.7);
      c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + w, y + 0.022 * H); c.quadraticCurveTo(x, y + 0.035 * H, x - w, y + 0.022 * H); c.closePath(); fillInk(c, p.primaryFold, lw * 0.7); dot(c, x, y + 0.024 * H, 0.006 * H, btn, lw * 0.4); } },
  front: (b, p) => { const { c, H, k, lw, neck } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.012 * H;
    c.beginPath(); c.moveTo(cx - 0.03 * H, y - 0.012 * H); c.lineTo(cx + 0.03 * H, y - 0.012 * H); c.lineTo(cx, y + 0.045 * H); c.closePath(); fillInk(c, T(p, "innerCollar", "#E8DCC4"), lw * 0.8);
    for (const s of [-1, 1]) { if (k > 0.8 && s < 0) continue; const ww = s < 0 ? 1 - 0.4 * k : 1; c.beginPath(); c.moveTo(cx + s * 0.028 * H * ww, y - 0.016 * H); c.lineTo(cx + s * 0.085 * H * ww, y - 0.005 * H); c.lineTo(cx + s * 0.06 * H * ww, y + 0.05 * H); c.lineTo(cx + s * 0.008 * H, y + 0.045 * H); c.closePath(); fillInk(c, p.secondary, lw * 0.9); } } };

const quilted: Base = { hem: -0.135, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, cuff: p.primaryFold }),
  torso: (b, p, f) => { const { c, H, k, lw, hemY, sh } = b, botW = f.bot * H * (1 - 0.25 * k), px = 0.03 * H * k;
    garment(b, b.shW * f.top, botW, 0.01, 0.015, p.primary, p.primaryFold, 0.2 + 0.1 * k, () => {
      c.globalAlpha = 0.5; const st = 0.05 * H; for (let i = -12; i < 12; i++) { c.beginPath(); c.moveTo(i * st - 0.4 * H, sh[1]); c.lineTo(i * st, sh[1] + 0.4 * H); c.moveTo(i * st + 0.4 * H, sh[1]); c.lineTo(i * st, sh[1] + 0.4 * H); ink(c, lw * 0.4, T(p, "stitch", p.primaryLight)); } c.globalAlpha = 1;
      c.beginPath(); c.moveTo(px + 0.012 * H, sh[1] + 0.06 * H); c.lineTo(px + 0.012 * H, hemY + 0.01 * H); ink(c, lw * 0.7); });
    for (let i = 0; i < 4; i++) dot(c, px - 0.004 * H, sh[1] + 0.09 * H + i * 0.07 * H, 0.009 * H, T(p, "button", p.accent), lw * 0.5);
    for (const s of (k < 0.2 ? [-1, 1] : [1])) { const x = px + s * 0.07 * H * b.ws * (1 - 0.3 * k) + (k >= 0.2 ? 0.01 * H : 0), y = hemY - 0.09 * H; c.beginPath(); c.moveTo(x - 0.035 * H, y); c.lineTo(x + 0.035 * H, y); c.lineTo(x + 0.03 * H, y + 0.025 * H); c.lineTo(x - 0.03 * H, y + 0.025 * H); c.closePath(); fillInk(c, p.primaryFold, lw * 0.7); } } };

export const collarPoints = (b: BodyCtx, col: string, fold: string) => { const { c, H, k, lw, neck } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.01 * H;
  for (const s of [-1, 1]) { if (k > 0.8 && s < 0) continue; const ww = s < 0 ? 1 - 0.45 * k : 1; c.beginPath(); c.moveTo(cx + s * 0.005 * H, y + 0.03 * H); c.lineTo(cx + s * 0.045 * H * ww, y - 0.014 * H); c.lineTo(cx + s * 0.06 * H * ww, y + 0.006 * H); c.lineTo(cx + s * 0.03 * H * ww, y + 0.05 * H); c.closePath(); fillInk(c, col, lw * 0.85);
    c.beginPath(); c.moveTo(cx + s * 0.012 * H, y + 0.03 * H); c.lineTo(cx + s * 0.04 * H * ww, y + 0.0 * H); ink(c, lw * 0.4, fold); } };
const shirt: Base = { hem: -0.035, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, cuff: p.primaryLight }),
  torso: (b, p, f) => { const { c, H, k, lw, hemY, sh } = b, botW = f.bot * H * (1 - 0.25 * k), px = 0.03 * H * k;
    garment(b, b.shW * f.top, botW, 0, 0.012, p.primary, p.primaryFold, 0.16 + 0.1 * k, () => { c.beginPath(); c.moveTo(px + 0.006 * H, sh[1] + 0.04 * H); c.lineTo(px + 0.006 * H, hemY + 0.01 * H); ink(c, lw * 0.6); });
    for (let i = 0; i < 4; i++) dot(c, px - 0.006 * H, sh[1] + 0.07 * H + i * 0.065 * H, 0.0065 * H, p.primaryLight, lw * 0.4);
    const x = px + 0.06 * H * b.ws * (1 - 0.3 * k), y = sh[1] + 0.07 * H; c.beginPath(); c.roundRect(x - 0.026 * H, y, 0.052 * H, 0.05 * H, 0.006 * H); fillInk(c, p.primary, lw * 0.6); c.beginPath(); c.moveTo(x - 0.026 * H, y + 0.012 * H); c.lineTo(x + 0.026 * H, y + 0.012 * H); ink(c, lw * 0.4, p.primaryFold); },
  front: (b, p) => collarPoints(b, p.primaryLight, p.primaryFold) };

export const crew = (b: BodyCtx, col: string) => { const { c, H, k, lw, neck } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.006 * H; c.beginPath(); c.ellipse(cx, y, 0.05 * H * (1 - 0.3 * k), 0.018 * H, 0, 0, Math.PI); ink(c, 0.014 * H + 2 * lw * 0.8); c.beginPath(); c.ellipse(cx, y, 0.05 * H * (1 - 0.3 * k), 0.018 * H, 0, 0, Math.PI); ink(c, 0.014 * H, col); };
const tee: Base = { hem: -0.03, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, short: true }),
  torso: (b, p, f) => { const { c, H, k, hemY } = b, botW = f.bot * H * (1 - 0.25 * k);
    garment(b, b.shW * f.top, botW, 0, 0.014, p.primary, p.primaryFold, 0.16 + 0.12 * k, () => { c.fillStyle = p.secondary; c.fillRect(-0.3 * H, b.sh[1] + 0.1 * H, 0.6 * H, 0.03 * H); c.globalAlpha = 0.35; c.fillStyle = p.primaryLight; c.fillRect(b.shW * (0.5 - 0.3 * k), b.sh[1], 0.02 * H, hemY - b.sh[1]); c.globalAlpha = 1; }); },
  front: (b, p) => crew(b, p.secondary) };

const sweater: Base = { hem: -0.03, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, cuff: p.secondary }),
  torso: (b, p, f) => { const { c, H, k, lw, hemY, sh } = b, botW = f.bot * H * (1 - 0.25 * k);
    garment(b, b.shW * f.top, botW, 0, 0.016, p.primary, p.primaryFold, 0.18 + 0.12 * k, () => {
      c.globalAlpha = 0.45; for (let i = -3; i <= 3; i++) { const x = i * 0.04 * H + 0.03 * H * k; c.beginPath(); for (let j = 0; j < 8; j++) { const yy = sh[1] + 0.02 * H + j * 0.03 * H; c.moveTo(x - 0.008 * H, yy); c.quadraticCurveTo(x, yy + 0.015 * H, x + 0.008 * H, yy); } ink(c, lw * 0.4, p.primaryLight); } c.globalAlpha = 1;
      c.fillStyle = p.secondary; c.fillRect(-0.3 * H, hemY - 0.028 * H, 0.6 * H, 0.04 * H); c.beginPath(); c.moveTo(-0.3 * H, hemY - 0.028 * H); c.lineTo(0.3 * H, hemY - 0.028 * H); ink(c, lw * 0.6);
      for (let i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(i * 0.012 * H, hemY - 0.024 * H); c.lineTo(i * 0.012 * H, hemY); ink(c, lw * 0.3, p.secondaryFold); } }); },
  front: (b, p) => crew(b, p.secondary) };

const dress: Base = { hem: -0.17, dress: true, sleeve: (p) => ({ fill: p.primary, fold: p.primaryFold, short: true }),
  torso: (b, p, f) => { const { c, H, k, lw, sh, hip } = b, botW = f.bot * H * (1 - 0.25 * k), waist = hip[1] - 0.06 * H;
    garment(b, b.shW * f.top * 0.95, botW * 0.9, 0.05, 0.012, p.primary, p.primaryFold, 0.16 + 0.1 * k, () => {
      c.fillStyle = p.secondary; c.fillRect(-0.4 * H, waist - 0.012 * H, 0.8 * H, 0.026 * H); c.beginPath(); c.moveTo(-0.4 * H, waist - 0.012 * H); c.lineTo(0.4 * H, waist - 0.012 * H); c.moveTo(-0.4 * H, waist + 0.014 * H); c.lineTo(0.4 * H, waist + 0.014 * H); ink(c, lw * 0.5);
      c.globalAlpha = 0.5; for (const x of [-0.06, 0.0, 0.07]) { c.beginPath(); c.moveTo((x + 0.02 * k) * H, waist + 0.03 * H); c.lineTo((x * 1.5 + 0.02 * k) * H, b.hemY); ink(c, lw * 0.5, p.primaryFold); } c.globalAlpha = 1; });
    void sh; },
  front: (b, p) => { const { c, H, k, lw, neck } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.004 * H; c.beginPath(); c.ellipse(cx, y, 0.055 * H * (1 - 0.3 * k), 0.03 * H, 0, 0, Math.PI); c.closePath(); fillInk(c, b.skin, lw * 0.8); crew({ ...b, neck: [neck[0], neck[1] + 0.012 * H] }, p.secondary); } };

export const BASES: Record<OutfitBase, Base> = { hoodie, chore_jacket: choreJacket, quilted_coat: quilted, shirt_collared: shirt, tee, sweater, simple_dress: dress };

// ---------- overlays ----------
const WHITE = "#FAF8F2", WHITE_F = "#E3DFD5";
const chefCoat: Overlay = { hem: -0.07, coversFront: true, sleeve: () => ({ fill: WHITE, fold: WHITE_F, cuff: WHITE_F }),
  torso: (b, p, f) => { const { c, H, k, lw, sh } = b, hem = b.hemY, botW = f.bot * H * (1 - 0.25 * k) * 1.04, px = 0.03 * H * k;
    garment(b, b.shW * f.top * 1.02, botW, 0.005, 0.014, WHITE, WHITE_F, 0.16 + 0.1 * k, () => { c.beginPath(); c.moveTo(px - 0.05 * H, sh[1] + 0.02 * H); c.quadraticCurveTo(px + 0.06 * H, sh[1] + 0.12 * H, px + 0.05 * H, hem); ink(c, lw * 0.6, WHITE_F); }, hem);
    for (const dx of [-0.03, 0.035]) for (let i = 0; i < 3; i++) dot(c, px + dx * H * (1 - 0.3 * k), sh[1] + 0.07 * H + i * 0.065 * H, 0.008 * H, T(p, "chefButton", "#2E3440"), lw * 0.4); },
  front: (b) => { const { c, H, k, lw, neck } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.006 * H; c.beginPath(); c.roundRect(cx - 0.05 * H * (1 - 0.3 * k), y - 0.016 * H, 0.1 * H * (1 - 0.3 * k), 0.028 * H, 0.01 * H); fillInk(c, WHITE, lw * 0.8); } };

const apron: Overlay = {
  front: (b, p) => { const { c, H, k, lw, sh, hip, neck } = b, px = 0.035 * H * k, w0 = 0.055 * H * b.ws * (1 - 0.3 * k), w1 = 0.09 * H * b.ws * (1 - 0.3 * k), y0 = sh[1] + 0.05 * H, y1 = hip[1] + 0.1 * H, col = T(p, "apron", p.secondary), fold = T(p, "apronFold", p.secondaryFold);
    band(c, () => { c.beginPath(); c.moveTo(px - w0 * 0.8, y0); c.quadraticCurveTo(neck[0] - 0.02 * H, neck[1] - 0.02 * H, px + w0 * 0.8, y0); }, 0.01 * H, fold, lw * 0.6);
    c.beginPath(); c.moveTo(px - w0, y0); c.lineTo(px + w0, y0); c.lineTo(px + w0 * 1.05, hip[1] - 0.06 * H); c.lineTo(px + w1, y1); c.quadraticCurveTo(px, y1 + 0.01 * H, px - w1, y1); c.lineTo(px - w0 * 1.05, hip[1] - 0.06 * H); c.closePath(); fillInk(c, col, lw * 0.9);
    c.beginPath(); c.roundRect(px - w0 * 0.9, hip[1] - 0.02 * H, w0 * 1.8, 0.05 * H, 0.008 * H); fillInk(c, col, lw * 0.6); c.beginPath(); c.moveTo(px, hip[1] - 0.02 * H); c.lineTo(px, hip[1] + 0.03 * H); ink(c, lw * 0.5);
    band(c, () => { c.beginPath(); c.moveTo(px - w0 * 1.05, hip[1] - 0.06 * H); c.lineTo(px - w0 * 1.05 - 0.05 * H * (1 - k), hip[1] - 0.058 * H); }, 0.01 * H, fold, lw * 0.6); } };

const vest: Overlay = {
  torso: (b, p, f) => { const { c, H, k, lw, sh, hemY } = b, botW = f.bot * H * (1 - 0.25 * k), px = 0.035 * H * k, col = p.secondary, fold = p.secondaryFold;
    c.save(); torsoPath(c, b, b.shW * f.top * 1.02, botW * 1.02, 0, 0.014, hemY + 0.006 * H); c.clip();
    const panel = (s: number) => { c.beginPath(); c.moveTo(px + s * 0.012 * H, sh[1] - 0.02 * H); c.lineTo(px + s * 0.03 * H, hemY - 0.02 * H); c.lineTo(px + s * 0.3 * H, hemY + 0.02 * H); c.lineTo(px + s * 0.3 * H, sh[1] - 0.05 * H); c.closePath(); };
    for (const s of [-1, 1]) { panel(s); c.fillStyle = col; c.fill(); }
    c.fillStyle = fold; c.fillRect(-b.shW * 1.6, sh[1] - 0.05 * H, b.shW * 0.9, hemY - sh[1] + 0.08 * H);
    c.restore();
    for (const s of [-1, 1]) { if (k > 0.75 && s < 0) continue; c.beginPath(); c.moveTo(px + s * 0.012 * H, sh[1] - 0.012 * H); c.lineTo(px + s * 0.03 * H, hemY - 0.02 * H); ink(c, lw * 0.8); }
    torsoPath(c, b, b.shW * f.top * 1.02, botW * 1.02, 0, 0.014, hemY + 0.006 * H); ink(c, lw);
    for (let i = 0; i < 3; i++) dot(c, px + 0.04 * H, sh[1] + 0.1 * H + i * 0.06 * H, 0.006 * H, p.accent, lw * 0.4); } };

const labCoat: Overlay = { hem: -0.2, sleeve: () => ({ fill: WHITE, fold: WHITE_F, cuff: WHITE_F }),
  torso: (b, p, f) => { const { c, H, k, lw, sh } = b, botW = f.bot * H * (1 - 0.25 * k) * 1.12, px = 0.035 * H * k, y = b.hemY;
    garment(b, b.shW * f.top * 1.04, botW, 0.02, 0.014, WHITE, WHITE_F, 0.15 + 0.1 * k, () => {
      c.beginPath(); c.moveTo(px + 0.006 * H, sh[1] + 0.12 * H); c.lineTo(px + 0.006 * H, y); ink(c, lw * 0.6, WHITE_F); }, y);
    // open V front with lapels: the base garment shows in the V
    c.beginPath(); c.moveTo(px - 0.045 * H, sh[1] - 0.012 * H); c.lineTo(px + 0.006 * H, sh[1] + 0.13 * H); c.lineTo(px + 0.05 * H, sh[1] - 0.012 * H); c.closePath(); c.fillStyle = p.primary; c.fill(); ink(c, lw * 0.8);
    for (const s of [-1, 1]) { if (k > 0.8 && s < 0) continue; c.beginPath(); c.moveTo(px + s * 0.045 * H, sh[1] - 0.012 * H); c.lineTo(px + s * 0.075 * H, sh[1] + 0.03 * H); c.lineTo(px + s * 0.012 * H, sh[1] + 0.12 * H); c.closePath(); fillInk(c, WHITE, lw * 0.8); }
    const qx = px + 0.07 * H * (1 - 0.3 * k), qy = sh[1] + 0.07 * H; c.beginPath(); c.roundRect(qx - 0.025 * H, qy, 0.05 * H, 0.045 * H, 0.005 * H); fillInk(c, WHITE, lw * 0.6);
    band(c, () => { c.beginPath(); c.moveTo(qx - 0.01 * H, qy + 0.012 * H); c.lineTo(qx - 0.01 * H, qy - 0.02 * H); }, 0.007 * H, "#3E6FB0", lw * 0.5);
    for (const s of (k < 0.2 ? [-1, 1] : [1])) { const x = px + s * 0.075 * H * (1 - 0.3 * k), yy = y - 0.08 * H; c.beginPath(); c.roundRect(x - 0.03 * H, yy, 0.06 * H, 0.05 * H, 0.006 * H); fillInk(c, WHITE, lw * 0.6); } } };

const tieLanyard: Overlay = {
  front: (b, p) => { const { c, H, k, lw, neck, sh } = b, cx = neck[0] + 0.012 * H * k, y = neck[1] + 0.03 * H, col = T(p, "tie", p.accent);
    c.beginPath(); c.moveTo(cx - 0.012 * H, y); c.lineTo(cx + 0.012 * H, y); c.lineTo(cx + 0.008 * H, y + 0.02 * H); c.lineTo(cx - 0.008 * H, y + 0.02 * H); c.closePath(); fillInk(c, col, lw * 0.6);
    c.beginPath(); c.moveTo(cx - 0.008 * H, y + 0.02 * H); c.lineTo(cx + 0.008 * H, y + 0.02 * H); c.lineTo(cx + 0.018 * H, y + 0.15 * H); c.lineTo(cx, y + 0.17 * H); c.lineTo(cx - 0.016 * H, y + 0.15 * H); c.closePath(); fillInk(c, col, lw * 0.7);
    const bx = cx - 0.045 * H * (1 - 0.6 * k), by = sh[1] + 0.13 * H, lan = T(p, "lanyard", p.secondary);
    band(c, () => { c.beginPath(); c.moveTo(cx - 0.035 * H, neck[1] + 0.005 * H); c.quadraticCurveTo(bx - 0.01 * H, by - 0.06 * H, bx, by); }, 0.006 * H, lan, lw * 0.5);
    c.beginPath(); c.roundRect(bx - 0.018 * H, by, 0.036 * H, 0.046 * H, 0.005 * H); fillInk(c, "#FFFFFF", lw * 0.6); c.fillStyle = lan; c.fillRect(bx - 0.014 * H, by + 0.005 * H, 0.028 * H, 0.01 * H); } };

const scarf: Overlay = {
  front: (b, p) => { const { c, H, k, lw, neck, pose } = b, cx = neck[0] + 0.008 * H * k, y = neck[1] + 0.012 * H, sw = pose.follow.tail * 0.05 * H, col = T(p, "scarf", p.secondary), pat = T(p, "scarfPattern", p.accent);
    const tail = () => { c.beginPath(); const x0 = cx + 0.02 * H + 0.02 * H * k; c.moveTo(x0 - 0.025 * H, y + 0.02 * H); c.lineTo(x0 + 0.025 * H, y + 0.02 * H); c.quadraticCurveTo(x0 + 0.03 * H + sw * 0.5, y + 0.1 * H, x0 + 0.025 * H + sw, y + 0.16 * H); c.lineTo(x0 - 0.02 * H + sw, y + 0.16 * H); c.quadraticCurveTo(x0 - 0.03 * H + sw * 0.5, y + 0.09 * H, x0 - 0.025 * H, y + 0.02 * H); c.closePath(); };
    tail(); fillInk(c, col, lw * 0.9);
    c.save(); tail(); c.clip(); c.fillStyle = pat; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx + 0.02 * H + 0.02 * H * k + sw * (i / 6) + (i % 2 ? 0.012 : -0.008) * H, y + 0.035 * H + i * 0.022 * H, 0.006 * H, 0, 7); c.fill(); } c.restore();
    for (let i = 0; i < 5; i++) { const x = cx + 0.002 * H + 0.02 * H * k + sw + i * 0.011 * H; c.beginPath(); c.moveTo(x, y + 0.16 * H); c.lineTo(x, y + 0.178 * H); ink(c, lw * 0.5, pat); }
    c.beginPath(); c.ellipse(cx, y, 0.078 * H * (1 - 0.2 * k), 0.032 * H, 0, 0, 7); fillInk(c, col, lw * 0.9);
    c.save(); c.beginPath(); c.ellipse(cx, y, 0.078 * H * (1 - 0.2 * k), 0.032 * H, 0, 0, 7); c.clip(); c.fillStyle = pat; for (let i = -4; i <= 4; i++) { c.beginPath(); c.arc(cx + i * 0.02 * H, y + ((i % 2) * 0.012 - 0.004) * H, 0.006 * H, 0, 7); c.fill(); } c.restore(); } };

const toolPouch: Overlay = {
  front: (b, p) => { const { c, H, k, lw, hemY } = b, px = -0.12 * H * b.ws * (1 - 0.35 * k) - 0.01 * H, py = hemY - 0.04 * H, col = T(p, "pouch", "#8A5A36"), fold = T(p, "pouchFold", "#6E4529");
    c.beginPath(); c.roundRect(px - 0.035 * H, py, 0.07 * H, 0.095 * H, 0.012 * H); fillInk(c, col, lw * 0.85);
    c.beginPath(); c.moveTo(px - 0.035 * H, py + 0.004 * H); c.lineTo(px + 0.035 * H, py + 0.004 * H); c.lineTo(px + 0.035 * H, py + 0.03 * H); c.quadraticCurveTo(px, py + 0.045 * H, px - 0.035 * H, py + 0.03 * H); c.closePath(); fillInk(c, fold, lw * 0.7);
    c.beginPath(); c.moveTo(px - 0.012 * H, py - 0.004 * H); c.lineTo(px - 0.014 * H, py - 0.03 * H); c.moveTo(px + 0.01 * H, py - 0.004 * H); c.lineTo(px + 0.014 * H, py - 0.035 * H); ink(c, lw * 1.2, "#9AA3AC"); } };

export const OVERLAYS: Record<OutfitOverlay, Overlay> = { chef_coat: chefCoat, apron, cardigan_vest: vest, lab_coat: labCoat, tie_lanyard: tieLanyard, scarf, tool_pouch: toolPouch };

// ---------- shoes (profile drawn toward +x; the rig mirrors the front-view feet outward) ----------
export type ShoeFn = (c: C2, x: number, y: number, L: number, h: number, k: number, lw: number, pose: Pose2D, pitch: number) => void;
export function shoeFor(kind: ShoeKind, p: Pal): ShoeFn {
  const upper = p.shoes, acc = T(p, "shoeAccent", p.accent), sole = T(p, "sole", "#F4F4F1");
  if (kind === "sneaker" || kind === "sneaker_dial") return (c, x, y, L, h, k, lw, pose, pitch) => {
    const glow = kind === "sneaker_dial" ? pose.sneakerGlow ?? 0 : 0;
    c.save(); c.translate(x, y); c.rotate(-pitch);
    const up = () => { c.beginPath(); c.moveTo(-0.34 * L, -0.3 * h); c.lineTo(-0.36 * L, -0.92 * h); c.quadraticCurveTo(-0.3 * L, -1.12 * h, -0.08 * L, -1.08 * h);
      c.quadraticCurveTo(0.12 * L, -0.98 * h, 0.22 * L, -0.78 * h); c.quadraticCurveTo(0.6 * L, -0.66 * h, 0.66 * L, -0.3 * h); c.closePath(); };
    up(); fillInk(c, upper, lw);
    c.save(); up(); c.clip();
    c.fillStyle = sole; c.beginPath(); c.ellipse(0.62 * L, -0.3 * h, 0.3 * L, 0.42 * h, 0, 0, 7); c.fill();
    c.fillStyle = acc; c.beginPath(); c.moveTo(-0.36 * L, -0.48 * h); c.quadraticCurveTo(0.05 * L, -0.42 * h, 0.4 * L, -0.62 * h); c.lineTo(0.42 * L, -0.5 * h); c.quadraticCurveTo(0.05 * L, -0.28 * h, -0.36 * L, -0.34 * h); c.fill();
    c.fillRect(-0.4 * L, -1.2 * h, 0.5 * L, 0.18 * h);
    c.restore();
    up(); ink(c, lw);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo((0.02 + i * 0.09) * L, (-0.98 + i * 0.07) * h); c.lineTo((0.1 + i * 0.09) * L, (-0.88 + i * 0.07) * h); ink(c, lw * 0.75, sole); }
    if (kind === "sneaker_dial") { const dr = 0.17 * h, dx = -0.12 * L, dy = -0.62 * h;
      if (glow > 0) { const g = c.createRadialGradient(dx, dy, 0, dx, dy, dr * 3); g.addColorStop(0, `rgba(120,255,240,${0.55 * glow})`); g.addColorStop(1, "rgba(120,255,240,0)"); c.fillStyle = g; c.beginPath(); c.arc(dx, dy, dr * 3, 0, 7); c.fill(); }
      c.beginPath(); c.arc(dx, dy, dr, 0, 7); fillInk(c, glow > 0 ? "#8FF7EC" : "#D9E4E8", lw * 0.6);
      c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + Math.cos(-1.2 + glow * 4) * dr * 0.75, dy + Math.sin(-1.2 + glow * 4) * dr * 0.75); ink(c, lw * 0.5); }
    c.beginPath(); c.roundRect(-0.4 * L, -0.34 * h, 1.1 * L, 0.34 * h, 0.16 * h); fillInk(c, sole, lw);
    c.beginPath(); c.moveTo(-0.36 * L, -0.12 * h); c.lineTo(0.66 * L, -0.12 * h); ink(c, lw * 0.45, "#C9D2D8");
    c.restore(); void k; };
  if (kind === "boot") return (c, x, y, L, h, k, lw, pose, pitch) => {
    c.save(); c.translate(x, y); c.rotate(-pitch);
    const sh = () => { c.beginPath(); c.moveTo(-0.34 * L, -0.25 * h); c.lineTo(-0.34 * L, -1.25 * h); c.quadraticCurveTo(-0.1 * L, -1.35 * h, 0.14 * L, -1.22 * h); c.lineTo(0.2 * L, -0.8 * h); c.quadraticCurveTo(0.62 * L, -0.72 * h, 0.66 * L, -0.25 * h); c.closePath(); };
    sh(); fillInk(c, upper, lw);
    c.save(); c.clip(); c.fillStyle = T(p, "bootLight", "#6E4A30"); c.beginPath(); c.ellipse(0.5 * L, -0.4 * h, 0.22 * L, 0.3 * h, 0, 0, 7); c.fill(); c.restore();
    sh(); ink(c, lw);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.02 * L + i * 0.06 * L, (-1.12 + i * 0.13) * h); c.lineTo(0.12 * L + i * 0.06 * L, (-1.02 + i * 0.13) * h); ink(c, lw * 0.55, "#D9B98A"); }
    c.beginPath(); c.roundRect(-0.38 * L, -0.27 * h, 1.08 * L, 0.27 * h, 0.08 * h); fillInk(c, T(p, "bootSole", "#2F241C"), lw);
    c.restore(); void k; void pose; };
  // flat / loafer
  return (c, x, y, L, h, k, lw, pose, pitch) => {
    c.save(); c.translate(x, y); c.rotate(-pitch);
    c.beginPath(); c.moveTo(-0.3 * L, 0); c.lineTo(-0.32 * L, -0.85 * h); c.quadraticCurveTo(-0.05 * L, -1.05 * h, 0.15 * L, -0.75 * h); c.quadraticCurveTo(0.62 * L, -0.55 * h, 0.66 * L, -0.12 * h); c.quadraticCurveTo(0.66 * L, 0, 0.55 * L, 0); c.closePath();
    fillInk(c, upper, lw);
    if (kind === "loafer") { c.beginPath(); c.moveTo(0.05 * L, -0.85 * h); c.quadraticCurveTo(0.3 * L, -0.95 * h, 0.42 * L, -0.6 * h); ink(c, lw * 0.6); }
    c.beginPath(); c.moveTo(-0.3 * L, -0.12 * h); c.lineTo(0.62 * L, -0.12 * h); ink(c, lw * 0.5, T(p, "welt", "#3A2218"));
    c.restore(); void k; void pose; };
}
