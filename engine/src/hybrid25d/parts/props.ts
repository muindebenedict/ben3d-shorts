// Hybrid25D hero props: flat fills, one cel shade, navy ink. Drawn at the hand in the character canvas.
// side "pre" = behind the hand (the hand grips over it), "post" = in front of the hand.
// To add a prop: add its kind to PropKind, a branch below, an ARMS preset in performance.ts if it needs a new hold, and a
// line in the prop table of rules/HYBRID-25D-V1.md.
import { PROP } from "../palette";
import { ink, fillInk, band, C2 } from "../draw";
import type { PropState } from "../rig2d";
import { BALL_R } from "../metrics";
import { drawSchoolProp } from "./school";
import { drawProp2, isProp2, PropKind2 } from "./face2";
import { drawProp3, isProp3, PropKind3 } from "./props3";

export type PropKind = "basketball" | "watering_can" | "wrench" | "basket"
  | "pan_spatula" | "clipboard" | "book_notebook" | "pointer" | "tray" | "coffee_cup" | "backpack" | "duct_tape" | "brick_bag" | "groceries" | PropKind2 | PropKind3;
export const PROP_KINDS: PropKind[] = ["basketball", "watering_can", "wrench", "basket", "pan_spatula", "clipboard", "book_notebook", "pointer", "tray", "coffee_cup", "backpack"];
const X = { pan: "#3A3F47", panRim: "#5B626C", panHandle: "#2B2F35", egg: "#FFFDF6", yolk: "#F4B43A", spat: "#D9DDE2",
  board: "#B88A5A", boardShade: "#9A7046", paper: "#FBF7EE", clip: "#AEB6BF", book: "#4F7DB0", bookShade: "#3F6893", pages: "#F5EFE0",
  stick: "#8A5E3A", tip: "#E0533F", tray: "#C9CDD2", trayShade: "#A9AEB5", cup: "#F3EBDD", sleeve: "#B9824E", lid: "#FFFFFF", coffee: "#6B4429",
  pack: "#D6694A", packShade: "#B5533A", strap: "#4A3A33" };

export function drawProp(c: C2, pr: PropState, x: number, y: number, H: number, lw0: number, t: number, side: "pre" | "post", ang = 0) {
  const lw = lw0; if (isProp3(pr.kind)) { drawProp3(c, pr.kind, x, y, H, lw, t, side, pr.rot ?? 0, pr); return; } if (isProp2(pr.kind)) { drawProp2(c, pr.kind, x, y, H, lw, t, side); return; }
  if (pr.kind === "groceries") { if (side === "pre") drawSchoolProp(c, pr.kind, x, y, H, lw, t, 0); return; } // behind the near arm: it is hugged
  if (pr.kind === "duct_tape" || pr.kind === "brick_bag") { if (side === "post") drawSchoolProp(c, pr.kind, x, y, H, lw, t, pr.rot ?? 0); return; }
  const r = 0.072 * H;
  void ang;
  if (pr.kind === "basketball" && side === "post") {
    const r = BALL_R * H, lw = lw0 * 1.1; // bigger ball: seams a touch heavier so they stay crisp
    c.save(); c.translate(x, y); c.rotate(pr.spin ?? 0);
    c.beginPath(); c.arc(0, 0, r, 0, 7); fillInk(c, PROP.ball, lw);
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.globalAlpha = 0.22; c.fillStyle = "#7A3A10"; c.beginPath(); c.arc(r * 0.35, r * 0.35, r * 0.9, 0, 7); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); ink(c, lw * 0.72);
    c.beginPath(); c.arc(-r * 1.35, 0, r * 0.95, -0.75, 0.75); ink(c, lw * 0.72); c.beginPath(); c.arc(r * 1.35, 0, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); ink(c, lw * 0.72);
    c.restore();
  }
  if (pr.kind === "wrench" && side === "post") { // held through the fist: shaft along rot
    c.save(); c.translate(x, y); c.rotate(pr.rot ?? -1.2); const L = 0.2 * H, w = 0.022 * H;
    c.beginPath(); c.roundRect(-L * 0.35, -w / 2, L, w, w / 2); fillInk(c, PROP.wrench, lw * 0.8);
    c.beginPath(); c.arc(L * 0.7, 0, w * 1.35, 0.75, Math.PI * 2 - 0.75); c.lineTo(L * 0.7 + w * 1.6, -w * 0.45); c.lineTo(L * 0.7 + w * 1.6, w * 0.45); c.closePath(); fillInk(c, PROP.wrench, lw * 0.8);
    c.beginPath(); c.arc(L * 0.7 + w * 1.55, 0, w * 0.48, 0, 7); c.fillStyle = "#FBF4E6"; c.fill();
    c.beginPath(); c.arc(-L * 0.35, 0, w * 1.05, 0, 7); fillInk(c, PROP.wrench, lw * 0.8); c.beginPath(); c.arc(-L * 0.35, 0, w * 0.45, 0, 7); fillInk(c, PROP.wrenchShade, lw * 0.5);
    c.beginPath(); c.moveTo(-L * 0.2, w * 0.18); c.lineTo(L * 0.5, w * 0.18); ink(c, lw * 0.5, PROP.wrenchShade);
    c.restore();
  }
  if (pr.kind === "watering_can" && side === "pre") { // hand grips the top handle; body hangs forward-down; spout to the front
    c.save(); c.translate(x, y); c.rotate(pr.pour ?? 0); const s = 0.1 * H;
    c.beginPath(); c.moveTo(s * 0.45, s * 0.75); c.lineTo(s * 1.65, -s * 0.05); c.lineTo(s * 1.72, s * 0.06); c.lineTo(s * 0.55, s * 1.0); c.closePath(); fillInk(c, PROP.can, lw * 0.8);
    c.beginPath(); c.ellipse(s * 1.72, 0, s * 0.12, s * 0.2, -0.6, 0, 7); fillInk(c, PROP.canShade, lw * 0.7);
    c.beginPath(); c.roundRect(-s * 0.55, s * 0.25, s * 1.15, s * 1.05, s * 0.18); fillInk(c, PROP.can, lw * 0.9);
    c.fillStyle = PROP.canShade; c.fillRect(-s * 0.5, s * 0.95, s * 1.05, s * 0.3);
    c.beginPath(); c.roundRect(-s * 0.55, s * 0.25, s * 1.15, s * 1.05, s * 0.18); ink(c, lw * 0.9);
    band(c, () => { c.beginPath(); c.moveTo(-s * 0.4, s * 0.3); c.quadraticCurveTo(0, -s * 0.38, s * 0.42, s * 0.3); }, s * 0.16, PROP.can, lw * 0.8);
    if ((pr.pour ?? 0) < -0.25) {
      c.fillStyle = PROP.water;
      for (let i = 0; i < 9; i++) { const u = ((t * 2.2 + i / 9) % 1), dx = s * (1.85 + u * 0.7 + (i % 3) * 0.08), dy = s * (0.05 + u * u * 1.9 + (i % 2) * 0.1);
        c.beginPath(); c.ellipse(dx, dy, s * 0.045, s * 0.08, -0.4, 0, 7); c.fill(); }
    }
    c.restore();
  }
  if (pr.kind === "basket" && side === "pre") {
    c.save(); c.translate(x, y); const s = 0.1 * H;
    band(c, () => { c.beginPath(); c.moveTo(-s * 0.55, -s * 0.1); c.quadraticCurveTo(0, -s * 0.95, s * 0.55, -s * 0.1); }, s * 0.1, PROP.basket, lw * 0.8);
    c.beginPath(); c.moveTo(-s * 0.75, 0); c.lineTo(s * 0.75, 0); c.lineTo(s * 0.55, s * 0.85); c.lineTo(-s * 0.55, s * 0.85); c.closePath(); fillInk(c, PROP.basket, lw * 0.9);
    c.save(); c.clip(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-s, s * (0.15 + i * 0.17)); c.lineTo(s, s * (0.15 + i * 0.17)); ink(c, lw * 0.5, PROP.basketWeave); } c.restore();
    c.restore();
  }
  if (pr.kind === "pan_spatula" && side === "post") { // frying pan by the handle, fried egg inside, spatula resting across
    c.save(); c.translate(x, y); c.rotate(pr.rot ?? 0); const s = 0.1 * H;
    band(c, () => { c.beginPath(); c.moveTo(-s * 0.15, 0); c.lineTo(s * 0.75, -s * 0.06); }, s * 0.11, X.panHandle, lw * 0.8);
    c.beginPath(); c.ellipse(s * 1.35, -s * 0.12, s * 0.68, s * 0.3, 0, 0, 7); fillInk(c, X.panRim, lw * 0.9);
    c.beginPath(); c.ellipse(s * 1.35, -s * 0.15, s * 0.56, s * 0.22, 0, 0, 7); c.fillStyle = X.pan; c.fill();
    c.beginPath(); c.ellipse(s * 1.3, -s * 0.16, s * 0.28, s * 0.12, 0.1, 0, 7); fillInk(c, X.egg, lw * 0.6);
    c.beginPath(); c.arc(s * 1.32, -s * 0.17, s * 0.075, 0, 7); fillInk(c, X.yolk, lw * 0.5);
    band(c, () => { c.beginPath(); c.moveTo(s * 1.0, -s * 0.5); c.lineTo(s * 1.55, -s * 0.18); }, s * 0.05, X.spat, lw * 0.6);
    c.beginPath(); c.roundRect(s * 1.5, -s * 0.26, s * 0.26, s * 0.14, s * 0.04); fillInk(c, X.spat, lw * 0.6);
    c.restore();
  }
  if (pr.kind === "clipboard" && side === "post") { // board held upright against the forearm, paper + clip
    c.save(); c.translate(x + 0.02 * H, y - 0.06 * H); const w = 0.11 * H, h = 0.15 * H;
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 0.012 * H); fillInk(c, X.board, lw * 0.9);
    c.fillStyle = X.boardShade; c.fillRect(w * 0.3, -h / 2 + lw, w * 0.16, h - 2 * lw);
    c.beginPath(); c.rect(-w * 0.4, -h * 0.38, w * 0.8, h * 0.82); fillInk(c, X.paper, lw * 0.6);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-w * 0.3, -h * 0.2 + i * h * 0.15); c.lineTo(w * (i % 2 ? 0.15 : 0.28), -h * 0.2 + i * h * 0.15); ink(c, lw * 0.4, "#9AA6B5"); }
    c.beginPath(); c.roundRect(-w * 0.2, -h * 0.56, w * 0.4, h * 0.12, 0.006 * H); fillInk(c, X.clip, lw * 0.7);
    c.restore();
  }
  if (pr.kind === "book_notebook" && side === "post") { // closed book held at the spine
    c.save(); c.translate(x + 0.015 * H, y - 0.01 * H); c.rotate(-0.12); const w = 0.09 * H, h = 0.12 * H;
    c.beginPath(); c.roundRect(-w * 0.45, -h / 2, w, h, 0.01 * H); fillInk(c, X.pages, lw * 0.8);
    c.beginPath(); c.roundRect(-w * 0.55, -h / 2 - 0.004 * H, w * 0.96, h + 0.008 * H, 0.012 * H); fillInk(c, X.book, lw * 0.9);
    c.fillStyle = X.bookShade; c.fillRect(-w * 0.55 + lw, -h / 2, w * 0.16, h);
    c.beginPath(); c.roundRect(-w * 0.1, -h * 0.25, w * 0.4, h * 0.16, 0.004 * H); fillInk(c, X.pages, lw * 0.5);
    c.restore();
  }
  if (pr.kind === "pointer" && side === "post") { // long teacher's pointer through the fist, along rot (default: up-forward)
    c.save(); c.translate(x, y); c.rotate(pr.rot ?? -0.5); const L = 0.42 * H;
    band(c, () => { c.beginPath(); c.moveTo(-L * 0.12, 0); c.lineTo(L, 0); }, 0.013 * H, X.stick, lw * 0.7);
    c.beginPath(); c.arc(L, 0, 0.012 * H, 0, 7); fillInk(c, X.tip, lw * 0.6);
    c.restore();
  }
  if (pr.kind === "tray" && side === "post") { // flat tray on the open palm, two cups on it (stays level)
    c.save(); c.translate(x + 0.02 * H, y - 0.03 * H); const w = 0.2 * H;
    for (const [dx, hh] of [[-0.05, 0.05], [0.04, 0.042]] as const) { const cx = dx * H; c.beginPath(); c.moveTo(cx - 0.022 * H, -0.006 * H); c.lineTo(cx - 0.018 * H, -0.006 * H - hh * H); c.lineTo(cx + 0.018 * H, -0.006 * H - hh * H); c.lineTo(cx + 0.022 * H, -0.006 * H); c.closePath(); fillInk(c, X.cup, lw * 0.7);
      c.beginPath(); c.ellipse(cx, -0.006 * H - hh * H, 0.018 * H, 0.005 * H, 0, 0, 7); fillInk(c, X.coffee, lw * 0.5); }
    c.beginPath(); c.roundRect(-w / 2, -0.008 * H, w, 0.018 * H, 0.008 * H); fillInk(c, X.tray, lw * 0.9);
    c.fillStyle = X.trayShade; c.fillRect(-w / 2 + lw, 0.002 * H, w - 2 * lw, 0.006 * H);
    c.restore();
  }
  if (pr.kind === "coffee_cup" && side === "post") { // paper cup with sleeve + lid, always upright
    c.save(); c.translate(x + 0.012 * H, y - 0.025 * H); const h = 0.07 * H, w0 = 0.022 * H, w1 = 0.03 * H;
    c.beginPath(); c.moveTo(-w0, h / 2); c.lineTo(-w1, -h / 2); c.lineTo(w1, -h / 2); c.lineTo(w0, h / 2); c.closePath(); fillInk(c, X.cup, lw * 0.8);
    c.save(); c.clip(); c.fillStyle = X.sleeve; c.fillRect(-w1, -h * 0.12, 2 * w1, h * 0.36); c.restore();
    c.beginPath(); c.moveTo(-w0, h / 2); c.lineTo(-w1, -h / 2); c.lineTo(w1, -h / 2); c.lineTo(w0, h / 2); c.closePath(); ink(c, lw * 0.8);
    c.beginPath(); c.roundRect(-w1 * 1.12, -h / 2 - 0.012 * H, w1 * 2.24, 0.014 * H, 0.005 * H); fillInk(c, X.lid, lw * 0.7);
    c.restore();
  }
}

// worn backpack (not hand-held): back panel behind the torso in turned views, straps over the shoulders in front view
export function drawBackpack(c: C2, part: "back" | "front", k: number, shY: number, shW: number, hemY: number, H: number, lw: number, col = X.pack) {
  if (part === "back" && k >= 0.2) {
    const x = -shW * 1.05 - 0.05 * H * k, y0 = shY + 0.01 * H, h = (hemY - shY) * 0.92, w = 0.085 * H;
    c.beginPath(); c.roundRect(x - w, y0, w * 1.4, h, 0.03 * H); fillInk(c, col, lw);
    c.beginPath(); c.roundRect(x - w * 0.95, y0 + h * 0.5, w * 0.8, h * 0.38, 0.018 * H); fillInk(c, X.packShade, lw * 0.8);
    c.beginPath(); c.moveTo(x - w * 0.9, y0 + h * 0.5); c.lineTo(x - w * 0.2, y0 + h * 0.5); ink(c, lw * 0.5, "#F4E6CC");
  }
  if (part === "front") { // shoulder straps
    const xs = k < 0.2 ? [-shW * 0.62, shW * 0.62] : [-shW * 0.1];
    for (const sx of xs) band(c, () => { c.beginPath(); c.moveTo(sx, shY - 0.004 * H); c.quadraticCurveTo(sx * 1.08, (shY + hemY) / 2, sx * 0.95, hemY - 0.05 * H); }, 0.022 * H, X.strap, lw * 0.8);
  }
}
