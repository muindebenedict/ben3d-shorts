// Hybrid25D v1 articulated 2D canvas puppet: analytic 2-bone IK (constant bone lengths, never stretched), outlined
// tube limbs with rounded caps/joins, swappable outlined hands, held props, and the per-character draw pipeline.
// Everything is drawn facing +x; facing -1 mirrors the whole canvas. Units: figure height H (px), y up from the feet.
import { INK, SKIN, PROP, WORLD } from "./palette";
import { CANVAS_W, FOOT_Y, FIG_PX, Proportions, View, viewK } from "./metrics";
import { FaceState, FaceSpec, faceGeo, drawFace, drawHeadFx, skinFor, FACE_DEFAULT } from "./face2d";
import { lerp } from "./motion";

export type P2 = [number, number];
export type HandShape = "relaxed" | "open_talk" | "point" | "fist" | "wave" | "grip_prop";
// arm hand target relative to the shoulder in figure-height units: +x = forward (profile views) / outward (front view), +y = up
export type ArmPose = { hand: P2; shape: HandShape; rot?: number };
// foot relative to the hip's ground point: x forward, y = lift above the ground; pitch = shoe rotation (rad, + toe up)
export type LegPose = { foot: P2; pitch?: number };
export type PropKind = "basketball" | "watering_can" | "wrench" | "basket";
export type PropState = { kind: PropKind; hand?: "near" | "far"; free?: P2; rot?: number; spin?: number; pour?: number };
export type Pose2D = {
  view: View; facing: 1 | -1; t: number;
  lean: number; sy: number; hipDrop: number; seatY?: number;
  head: { tilt: number; dy: number };
  armNear: ArmPose; armFar: ArmPose; legNear: LegPose; legFar: LegPose;
  face: FaceState; prop?: PropState; follow: { hair: number; tail: number };
  sneakerGlow?: number; gloves?: boolean;
};
export const POSE_DEFAULT: Pose2D = {
  view: "three_quarter", facing: 1, t: 0, lean: 0, sy: 1, hipDrop: 0, head: { tilt: 0, dy: 0 },
  armNear: { hand: [0.05, -0.235], shape: "relaxed" }, armFar: { hand: [0.05, -0.235], shape: "relaxed" },
  legNear: { foot: [-0.012, 0] }, legFar: { foot: [0.025, 0] }, face: FACE_DEFAULT, follow: { hair: 0, tail: 0 },
};

export type BodyCtx = {
  c: CanvasRenderingContext2D; H: number; k: number; lw: number; P: Proportions; pose: Pose2D;
  sh: P2; hip: P2; neck: P2; shW: number; hipW: number; hemY: number;  // px, canvas coords (y down)
};
export type HeadCtx = { c: CanvasRenderingContext2D; a: number; b: number; k: number; lw: number; pose: Pose2D; skin: string; outline: (c: CanvasRenderingContext2D) => void };
export type CastDef = {
  id: string; name: string; scale: number; P: Proportions; face: FaceSpec;
  sleeve: { fill: string; fold: string; cuff?: string }; pants: { fill: string; fold: string; cuff?: string }; hemY: number;
  drawTorso: (b: BodyCtx) => void; drawTorsoFront?: (b: BodyCtx) => void; drawBack?: (b: BodyCtx) => void;
  drawShoe: (c: CanvasRenderingContext2D, x: number, y: number, L: number, h: number, k: number, lw: number, pose: Pose2D, pitch: number) => void;
  hairBack?: (h: HeadCtx) => void; hairFront: (h: HeadCtx) => void; headExtra?: (h: HeadCtx) => void;
  shape?: { n: number; chin: number };
};

// ---------- primitives ----------
export const ink = (c: CanvasRenderingContext2D, w: number, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
export const fillInk = (c: CanvasRenderingContext2D, fill: string, w: number) => { c.fillStyle = fill; c.fill(); ink(c, w); };
const poly = (c: CanvasRenderingContext2D, pts: P2[]) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); };
// outlined tube along a polyline: ink pass then fill pass (rounded caps/joins), optional cel fold band on one side
export function tube(c: CanvasRenderingContext2D, pts: P2[], w: number, fill: string, lw: number, fold?: string, foldSide = -1) {
  poly(c, pts); ink(c, w + 2 * lw); poly(c, pts); ink(c, w, fill);
  if (fold) {
    const off: P2[] = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [p[0] - (dy / d) * w * 0.27 * foldSide, p[1] + (dx / d) * w * 0.27 * foldSide]; });
    poly(c, off); ink(c, w * 0.42, fold); // inset band: offset 0.27w + half width 0.21w < 0.5w, stays inside the tube
  }
}
// analytic 2-bone IK: joint for bones L1, L2 from p0 to target; target pulled inside reach (no stretching).
// bias picks the bend side: the joint lands on the side of the p0->target line that `bias` points to.
export function ik2(p0: P2, tgt: P2, L1: number, L2: number, bias: P2): { j: P2; e: P2 } {
  let dx = tgt[0] - p0[0], dy = tgt[1] - p0[1], d = Math.hypot(dx, dy) || 1e-6;
  const max = (L1 + L2) * 0.985, min = Math.abs(L1 - L2) + 1e-3;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; } if (d < min) { dx *= min / d; dy *= min / d; d = min; }
  const e: P2 = [p0[0] + dx, p0[1] + dy];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
  const side = Math.sign(ux * bias[1] - uy * bias[0]) || 1; // which normal points along bias
  const nx = -uy * side, ny = ux * side;
  return { j: [p0[0] + ux * a + nx * h, p0[1] + uy * a + ny * h], e };
}

// ---------- hands (outlined union silhouette: all ink first, then all fill) ----------
export function drawHand(c: CanvasRenderingContext2D, x: number, y: number, ang: number, L: number, shape: HandShape, lw: number, fill = SKIN) {
  c.save(); c.translate(x, y); c.rotate(ang);
  type Part = { k: "e"; x: number; y: number; rx: number; ry: number; r?: number } | { k: "l"; a: P2; b: P2; w: number };
  const parts: Part[] = [];
  const finger = (ang2: number, len: number, w = 0.17 * L, base: P2 = [0.42 * L, 0]) => parts.push({ k: "l", a: base, b: [base[0] + Math.cos(ang2) * len, base[1] + Math.sin(ang2) * len], w });
  switch (shape) {
    case "relaxed": parts.push({ k: "e", x: 0.48 * L, y: 0.02 * L, rx: 0.42 * L, ry: 0.32 * L }); finger(-1.0, 0.36 * L, 0.17 * L, [0.32 * L, -0.12 * L]); break;
    case "fist": case "grip_prop": parts.push({ k: "e", x: 0.42 * L, y: 0, rx: 0.36 * L, ry: 0.34 * L }); finger(-1.3, 0.2 * L, 0.18 * L, [0.36 * L, -0.2 * L]); break;
    case "point": parts.push({ k: "e", x: 0.4 * L, y: 0.03 * L, rx: 0.34 * L, ry: 0.31 * L }); finger(0, 0.62 * L, 0.16 * L, [0.55 * L, -0.06 * L]); finger(-1.25, 0.22 * L, 0.17 * L, [0.34 * L, -0.2 * L]); break;
    case "open_talk": case "wave": {
      parts.push({ k: "e", x: 0.42 * L, y: 0, rx: 0.34 * L, ry: 0.32 * L });
      const spread = shape === "wave" ? 0.36 : 0.26;
      for (let i = 0; i < 4; i++) finger((i - 1.5) * spread, 0.46 * L - Math.abs(i - 1.2) * 0.05 * L, 0.155 * L, [0.55 * L, (i - 1.5) * 0.12 * L]);
      finger(-1.35, 0.34 * L, 0.17 * L, [0.32 * L, -0.18 * L]); break;
    }
  }
  const pass = (w: number, col: string) => { for (const p of parts) { c.beginPath();
    if (p.k === "e") { c.ellipse(p.x, p.y, p.rx + w / 2, p.ry + w / 2, 0, 0, 7); c.fillStyle = col; c.fill(); }
    else { c.moveTo(p.a[0], p.a[1]); c.lineTo(p.b[0], p.b[1]); ink(c, p.w + w, col); } } };
  pass(2 * lw, INK); pass(0, fill);
  if (shape === "fist" || shape === "grip_prop") { c.beginPath(); c.moveTo(0.6 * L, -0.12 * L); c.quadraticCurveTo(0.7 * L, 0, 0.6 * L, 0.14 * L); ink(c, lw * 0.6); }
  c.restore();
}

// ---------- held / free props (flat, outlined) ----------
export function drawProp(c: CanvasRenderingContext2D, pr: PropState, x: number, y: number, H: number, lw: number, t: number, side: "pre" | "post") {
  const r = 0.072 * H;
  if (pr.kind === "basketball" && side === "post") {
    c.save(); c.translate(x, y); c.rotate(pr.spin ?? 0);
    c.beginPath(); c.arc(0, 0, r, 0, 7); fillInk(c, PROP.ball, lw);
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.globalAlpha = 0.22; c.fillStyle = "#7A3A10"; c.beginPath(); c.arc(r * 0.35, r * 0.35, r * 0.9, 0, 7); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); ink(c, lw * 0.6);
    c.beginPath(); c.arc(-r * 1.35, 0, r * 0.95, -0.75, 0.75); ink(c, lw * 0.6); c.beginPath(); c.arc(r * 1.35, 0, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); ink(c, lw * 0.6);
    c.restore();
  }
  if (pr.kind === "wrench" && side === "post") { // held through the fist: shaft along rot
    c.save(); c.translate(x, y); c.rotate(pr.rot ?? -1.2); const L = 0.2 * H, w = 0.022 * H;
    c.beginPath(); c.roundRect(-L * 0.35, -w / 2, L, w, w / 2); fillInk(c, PROP.wrench, lw * 0.8);
    c.beginPath(); c.arc(L * 0.7, 0, w * 1.35, 0.75, Math.PI * 2 - 0.75); c.lineTo(L * 0.7 + w * 1.6, -w * 0.45); c.lineTo(L * 0.7 + w * 1.6, w * 0.45); c.closePath(); fillInk(c, PROP.wrench, lw * 0.8);
    c.beginPath(); c.arc(L * 0.7 + w * 1.55, 0, w * 0.48, 0, 7); c.fillStyle = "#FBF4E6"; c.fill(); // open jaw notch (hole shows sky-ish highlight)
    c.beginPath(); c.arc(-L * 0.35, 0, w * 1.05, 0, 7); fillInk(c, PROP.wrench, lw * 0.8); c.beginPath(); c.arc(-L * 0.35, 0, w * 0.45, 0, 7); fillInk(c, PROP.wrenchShade, lw * 0.5);
    c.beginPath(); c.moveTo(-L * 0.2, w * 0.18); c.lineTo(L * 0.5, w * 0.18); ink(c, lw * 0.5, PROP.wrenchShade);
    c.restore();
  }
  if (pr.kind === "watering_can" && side === "pre") { // hand grips the top handle; body hangs forward-down; spout to the front
    c.save(); c.translate(x, y); c.rotate(pr.pour ?? 0); const s = 0.1 * H;
    c.beginPath(); c.moveTo(s * 0.45, s * 0.75); c.lineTo(s * 1.65, -s * 0.05); c.lineTo(s * 1.72, s * 0.06); c.lineTo(s * 0.55, s * 1.0); c.closePath(); fillInk(c, PROP.can, lw * 0.8); // spout
    c.beginPath(); c.ellipse(s * 1.72, 0, s * 0.12, s * 0.2, -0.6, 0, 7); fillInk(c, PROP.canShade, lw * 0.7); // rose
    c.beginPath(); c.roundRect(-s * 0.55, s * 0.25, s * 1.15, s * 1.05, s * 0.18); fillInk(c, PROP.can, lw * 0.9); // body
    c.fillStyle = PROP.canShade; c.fillRect(-s * 0.5, s * 0.95, s * 1.05, s * 0.3);
    c.beginPath(); c.roundRect(-s * 0.55, s * 0.25, s * 1.15, s * 1.05, s * 0.18); ink(c, lw * 0.9);
    c.beginPath(); c.moveTo(-s * 0.4, s * 0.3); c.quadraticCurveTo(0, -s * 0.38, s * 0.42, s * 0.3); ink(c, s * 0.16 + 2 * lw * 0.8); c.beginPath(); c.moveTo(-s * 0.4, s * 0.3); c.quadraticCurveTo(0, -s * 0.38, s * 0.42, s * 0.3); ink(c, s * 0.16, PROP.can);
    if ((pr.pour ?? 0) < -0.25) { // water droplets from the rose
      c.fillStyle = PROP.water;
      for (let i = 0; i < 9; i++) { const u = ((t * 2.2 + i / 9) % 1), dx = s * (1.85 + u * 0.7 + (i % 3) * 0.08), dy = s * (0.05 + u * u * 1.9 + (i % 2) * 0.1);
        c.beginPath(); c.ellipse(dx, dy, s * 0.045, s * 0.08, -0.4, 0, 7); c.fill(); }
    }
    c.restore();
  }
  if (pr.kind === "basket" && side === "pre") {
    c.save(); c.translate(x, y); const s = 0.1 * H;
    c.beginPath(); c.moveTo(-s * 0.55, -s * 0.1); c.quadraticCurveTo(0, -s * 0.95, s * 0.55, -s * 0.1); ink(c, s * 0.1 + 2 * lw * 0.8); c.beginPath(); c.moveTo(-s * 0.55, -s * 0.1); c.quadraticCurveTo(0, -s * 0.95, s * 0.55, -s * 0.1); ink(c, s * 0.1, PROP.basket);
    c.beginPath(); c.moveTo(-s * 0.75, 0); c.lineTo(s * 0.75, 0); c.lineTo(s * 0.55, s * 0.85); c.lineTo(-s * 0.55, s * 0.85); c.closePath(); fillInk(c, PROP.basket, lw * 0.9);
    c.save(); c.clip(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-s, s * (0.15 + i * 0.17)); c.lineTo(s, s * (0.15 + i * 0.17)); ink(c, lw * 0.5, PROP.basketWeave); } c.restore();
    c.restore();
  }
}

// ---------- head silhouette ----------
const headPath = (c: CanvasRenderingContext2D, a: number, b: number, k: number, n: number, chin: number) => {
  c.beginPath();
  for (let i = 0; i <= 72; i++) {
    const th = (i / 72) * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th);
    let x = a * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n), y = b * Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
    if (y > 0) x *= 1 - chin * Math.pow(y / b, 2);           // narrower jaw / chin
    if (x > 0) x *= 1 - 0.07 * k; else x *= 1 + 0.03 * k;    // turned: flatter face side, fuller back of the skull
    x += -a * 0.04 * k;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
};

const mixSkin = (sk: string) => (sk === SKIN ? "#ECE5DC" : sk);
// ear x when turned (three-quarter: near the back edge; profile: a little behind the centre)
export const earX = (a: number, k: number) => lerp(-a * 0.72, -a * 0.3, Math.max(0, (k - 0.5) * 2));
// ---------- full character ----------
export function drawCharacter(c: CanvasRenderingContext2D, cast: CastDef, pose: Pose2D) {
  const H = FIG_PX * cast.scale, P = cast.P, k = viewK(pose.view), lw = Math.max(3, 0.0066 * FIG_PX * (0.9 + 0.1 * cast.scale));
  c.save();
  c.translate(CANVAS_W / 2, FOOT_Y);
  c.scale(pose.facing, 1);
  const sx = 1 / Math.sqrt(pose.sy); c.scale(sx, pose.sy); // volume-preserving squash/stretch about the feet
  const Y = (v: number) => -v * H;
  const hipX = 0, hipY = Y(pose.seatY ?? P.hipY) + pose.hipDrop * H;
  const hip: P2 = [hipX, hipY];
  // hips in view
  const hipNear = lerp(-P.hipW, -0.012, k) * H, hipFar = lerp(P.hipW, 0.02, k) * H;
  const legPts = (lp: LegPose, hx: number) => {
    const p0: P2 = [hx, hipY], ank: P2 = [hx + lp.foot[0] * H, Y(lp.foot[1] + P.shoeH * 0.62)];
    const bias: P2 = k < 0.2 ? [Math.sign(hx || 1), 0] : [1, -0.25]; // knees forward in profile, slightly out in front
    const { j, e } = ik2(p0, ank, P.thigh * H, P.shin * H, bias);
    return { p0, j, e };
  };
  const drawLeg = (lp: LegPose, hx: number) => {
    const { p0, j, e } = legPts(lp, hx);
    const L = P.shoeL * H * lerp(0.8, 1, k), h = P.shoeH * H;
    tube(c, [p0, j, e], P.limbW * H, cast.pants.fill, lw, cast.pants.fold, -1);
    if (cast.pants.cuff) { const dx = e[0] - j[0], dy = e[1] - j[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, cx = e[0] - ux * 0.012 * H, cy = e[1] - uy * 0.012 * H;
      c.beginPath(); c.moveTo(cx - uy * P.limbW * H * 0.55, cy + ux * P.limbW * H * 0.55); c.lineTo(cx + uy * P.limbW * H * 0.55, cy - ux * P.limbW * H * 0.55); ink(c, 0.013 * H + 2 * lw); c.beginPath(); c.moveTo(cx - uy * P.limbW * H * 0.5, cy + ux * P.limbW * H * 0.5); c.lineTo(cx + uy * P.limbW * H * 0.5, cy - ux * P.limbW * H * 0.5); ink(c, 0.013 * H, cast.pants.cuff); }
    if (k < 0.2) { c.save(); c.translate(e[0], Y(lp.foot[1])); c.scale(hx < 0 ? -1 : 1, 1); cast.drawShoe(c, 0, 0, L, h, k, lw, pose, lp.pitch ?? 0); c.restore(); } // front: feet splay outward
    else cast.drawShoe(c, e[0], Y(lp.foot[1]), L, h, k, lw, pose, lp.pitch ?? 0);
  };
  // upper body frame (lean about the hip)
  const shY = Y(P.shoulderY) + (hipY - Y(pose.seatY ?? P.hipY)), shW = P.shoulderW * H * (1 - 0.32 * k);
  const neck: P2 = [0.02 * H * k, shY - 0.01 * H];
  const hemY = Y(cast.hemY) + (hipY - Y(pose.seatY ?? P.hipY));
  const body: BodyCtx = { c, H, k, lw, P, pose, sh: [0, shY], hip, neck, shW, hipW: P.hipW * H, hemY };
  const shNear: P2 = [lerp(-shW, -0.55 * shW, k) - 0.004 * H, shY + 0.012 * H], shFar: P2 = [lerp(shW, 0.75 * shW, k) + 0.004 * H, shY + 0.012 * H];
  const armPts = (ap: ArmPose, s: P2, outward: number) => {
    const fx = k < 0.2 ? outward : 1; // front view: +x means outward for each arm
    const tgt: P2 = [s[0] + fx * ap.hand[0] * H, s[1] - ap.hand[1] * H];
    const bias: P2 = k < 0.2 ? [outward, 0.35] : [-1, 0.35]; // elbows out (front) / back (profile)
    const { j, e } = ik2(s, tgt, P.upperArm * H, P.foreArm * H, bias);
    return { s, j, e, ang: Math.atan2(e[1] - j[1], e[0] - j[0]) };
  };
  const drawArm = (ap: ArmPose, s: P2, outward: number, isNear: boolean) => {
    const { j, e, ang } = armPts(ap, s, outward);
    const hp: [number, number] = [e[0], e[1]];
    const gloves = pose.gloves; const hand = gloves ? "#F2C744" : SKIN;
    const pr = pose.prop && !pose.prop.free && (pose.prop.hand ?? "near") === (isNear ? "near" : "far") ? pose.prop : undefined;
    if (pr) drawProp(c, pr, hp[0] + Math.cos(ang) * P.hand * H * 0.45, hp[1] + Math.sin(ang) * P.hand * H * 0.45 + (pr.kind === "basketball" ? -0.07 * H : 0), H, lw, pose.t, "pre");
    tube(c, [s, j, e], P.armW * H, cast.sleeve.fill, lw, cast.sleeve.fold, 1);
    if (cast.sleeve.cuff) { const ux = Math.cos(ang), uy = Math.sin(ang), cx = e[0] - ux * 0.016 * H, cy = e[1] - uy * 0.016 * H, w2 = P.armW * H * 0.56;
      c.beginPath(); c.moveTo(cx - uy * w2, cy + ux * w2); c.lineTo(cx + uy * w2, cy - ux * w2); ink(c, 0.012 * H + 2 * lw); c.beginPath(); c.moveTo(cx - uy * w2 * 0.92, cy + ux * w2 * 0.92); c.lineTo(cx + uy * w2 * 0.92, cy - ux * w2 * 0.92); ink(c, 0.012 * H, cast.sleeve.cuff); }
    const hx = e[0] + Math.cos(ang) * 0.008 * H, hy = e[1] + Math.sin(ang) * 0.008 * H;
    drawHand(c, hx, hy, ang + (ap.rot ?? 0) + (ap.shape === "wave" ? -0.2 : 0), P.hand * H, ap.shape, lw * 0.9, hand);
    if (pr) drawProp(c, pr, hp[0] + Math.cos(ang) * P.hand * H * 0.45, hp[1] + Math.sin(ang) * P.hand * H * 0.45 + (pr.kind === "basketball" ? -0.07 * H : 0), H, lw, pose.t, "post");
  };

  // ---- draw order: far leg, far arm (profile), back layers, near leg, torso, arms, head, props/fx ----
  if (k >= 0.2) drawLeg(pose.legFar, hipFar);
  c.save(); c.translate(hip[0], hip[1]); c.rotate(pose.lean); c.translate(-hip[0], -hip[1]);
  if (k >= 0.2) drawArm(pose.armFar, shFar, 1, false);
  cast.drawBack?.(body);
  c.restore();
  if (k < 0.2) { drawLeg(pose.legFar, hipFar); drawLeg(pose.legNear, hipNear); } else drawLeg(pose.legNear, hipNear);
  c.save(); c.translate(hip[0], hip[1]); c.rotate(pose.lean); c.translate(-hip[0], -hip[1]);
  cast.drawTorso(body);
  // head
  const headH = (P.headTop - P.chin) * H, b = headH / 2, a = (P.headW * H) / 2;
  const hc: P2 = [neck[0] + 0.012 * H * k, Y(P.chin) - b + (hipY - Y(pose.seatY ?? P.hipY)) + pose.head.dy * H];
  c.save(); c.translate(neck[0], neck[1]); c.rotate(pose.head.tilt); c.translate(-neck[0], -neck[1]);
  // neck
  c.beginPath(); c.roundRect(neck[0] - 0.035 * H, hc[1] + b * 0.7, 0.07 * H, neck[1] - hc[1] - b * 0.7 + 0.01 * H, 0.02 * H); fillInk(c, SKIN, lw);
  c.restore();
  cast.drawTorsoFront?.(body);
  if (k < 0.2) { drawArm(pose.armFar, shFar, 1, false); drawArm(pose.armNear, shNear, -1, true); } else drawArm(pose.armNear, shNear, -1, true);
  c.save(); c.translate(neck[0], neck[1]); c.rotate(pose.head.tilt); c.translate(-neck[0], -neck[1]);
  c.translate(hc[0], hc[1]);
  const skin = skinFor(pose.face.blush), shape = cast.shape ?? { n: 2.5, chin: 0.16 };
  const outline = (cc: CanvasRenderingContext2D) => headPath(cc, a, b, k, shape.n, shape.chin);
  const hctx: HeadCtx = { c, a, b, k, lw, pose, skin, outline };
  cast.hairBack?.(hctx);
  // ears (behind the head edge in front view, inside the silhouette when turned)
  // ear: skin-shade oval with the helix rim on its BACK edge (reads as an ear, never as a third eye)
  const ear = (x: number, y: number, flip: number, turned: boolean) => { c.beginPath(); c.ellipse(x, y, a * (turned ? 0.12 : 0.15), b * 0.2, 0, 0, 7); fillInk(c, turned ? mixSkin(skin) : skin, lw);
    const bx = turned ? x - a * 0.02 : x - flip * a * 0.03; c.beginPath();
    if (turned) c.arc(bx + a * 0.035, y + b * 0.01, a * 0.07, Math.PI * 0.55, Math.PI * 1.45); else c.arc(bx, y + b * 0.01, a * 0.075, flip > 0 ? -1.1 : Math.PI - 1.1, flip > 0 ? 1.1 : Math.PI + 1.1);
    ink(c, lw * 0.55); };
  if (k < 0.2) { ear(-a * 0.98, b * 0.12, -1, false); ear(a * 0.98, b * 0.12, 1, false); }
  outline(c); fillInk(c, skin, lw * 1.05);
  if (pose.face.blush > 0.62) { c.save(); outline(c); c.clip(); const gr = c.createLinearGradient(0, b, 0, -b); gr.addColorStop(0, "rgba(200,40,50,0.35)"); gr.addColorStop(1, "rgba(200,40,50,0)"); c.globalAlpha = Math.min(1, (pose.face.blush - 0.62) / 0.38); c.fillStyle = gr; c.fillRect(-a * 1.2, -b * 1.2, a * 2.4, b * 2.4); c.restore(); outline(c); ink(c, lw * 1.05); }
  if (k >= 0.2) ear(earX(a, k), b * 0.16, 1, true);
  const g = faceGeo(a, b, k, cast.face, lw);
  drawFace(c, g, pose.face, cast.face);
  cast.hairFront(hctx);
  cast.headExtra?.(hctx);
  drawHeadFx(c, a, b, pose.face, lw, pose.t);
  c.restore();
  c.restore(); // lean
  if (pose.prop?.free) drawProp(c, pose.prop, pose.prop.free[0] * H, Y(pose.prop.free[1]), H, lw, pose.t, "post");
  c.restore();
}
export const groundTint = WORLD.cobble; // re-export convenience (shadow colour derivations)
