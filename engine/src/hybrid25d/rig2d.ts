// Hybrid25D v1 articulated 2D canvas puppet: analytic 2-bone IK (constant bone lengths, never stretched), outlined
// tube limbs with rounded caps/joins, swappable outlined hands, held props, and the per-character draw pipeline.
// Everything is drawn facing +x; facing -1 mirrors the whole canvas. Units: figure height H (px), y up from the feet.
import { INK, SKIN, WORLD } from "./palette";
import { CANVAS_W, FOOT_Y, CANVAS_H, FIG_PX, Proportions, View, viewK, BALL_R } from "./metrics";
import { FaceState, FaceSpec, faceGeo, drawFace, drawHeadFx, skinFor, FACE_DEFAULT, mix as mixSkin } from "./face2d";
import { clamp01, lerp } from "./motion";
import { P2, ink, fillInk, tube, fillet, headOf, ik2 } from "./draw";
import { drawProp, PropKind } from "./parts/props";
import { STYLE } from "./style";
export { ink, fillInk, tube, ik2 } from "./draw";
export type { P2 } from "./draw";
export { drawProp } from "./parts/props";
export type { PropKind } from "./parts/props";

export type HandShape = "relaxed" | "open_talk" | "point" | "fist" | "wave" | "grip_prop" | "pocket";
// arm hand target relative to the shoulder in figure-height units: +x = forward (profile views) / outward (front view), +y = up
export type ArmPose = { hand: P2; shape: HandShape; rot?: number; soft?: number; elbowDown?: boolean; cradle?: number }; // cradle 0..1: a held ball is hugged in the bent arm (drawn behind the forearm) // elbowDown: front view, forearm resting forward (on a bench/table) // soft: 0..1 relaxes the auto-straightened hanging arm (natural elbow bend in a swing)
// foot relative to the hip's ground point: x forward, y = lift above the ground; pitch = shoe rotation (rad, + toe up)
export type LegPose = { foot: P2; pitch?: number };
export type PropState = { kind: PropKind; hand?: "near" | "far"; free?: P2; rot?: number; spin?: number; pour?: number;
  dribble?: number;   // basketball bounce phase 0..1 (0/1 = in the hand, 0.5 = floor contact)
  catchU?: number;   // basketball gather after a dribble: 1 = ball still under the palm (hand on top), 0 = held up in the hand
  toFar?: number };  // basketball: 0..1 hands the ball over to the far (forward) hand: a raised shot is released outside the face
export type Pose2D = {
  view: View; facing: 1 | -1; t: number;
  lean: number; sy: number; hipDrop: number; seatY?: number;
  head: { tilt: number; dy: number };
  armNear: ArmPose; armFar: ArmPose; legNear: LegPose; legFar: LegPose;
  face: FaceState; prop?: PropState; follow: { hair: number; tail: number };
  sneakerGlow?: number; gloves?: boolean;
  packOff?: boolean; packDy?: number; // worn backpack: detached / bounce offset (figure heights, + up)
  headK?: number; // v2: continuous head turn (0 front .. 1 profile) during a view change; the body keeps its discrete view
};
export const POSE_DEFAULT: Pose2D = {
  view: "three_quarter", facing: 1, t: 0, lean: 0, sy: 1, hipDrop: 0, head: { tilt: 0, dy: 0 },
  armNear: { hand: [0.05, -0.235], shape: "relaxed" }, armFar: { hand: [0.05, -0.235], shape: "relaxed" },
  legNear: { foot: [-0.012, 0] }, legFar: { foot: [0.025, 0] }, face: FACE_DEFAULT, follow: { hair: 0, tail: 0 },
};

export type BodyCtx = {
  c: CanvasRenderingContext2D; H: number; k: number; lw: number; P: Proportions; pose: Pose2D;
  sh: P2; hip: P2; neck: P2; shW: number; hipW: number; hemY: number;  // px, canvas coords (y down)
  ws: number; skin: string;                                            // width scale of the build, face/hand colour
};
export type HeadCtx = { c: CanvasRenderingContext2D; a: number; b: number; k: number; lw: number; pose: Pose2D; skin: string; outline: (c: CanvasRenderingContext2D) => void;
  ear: { x: number; y: number; r: number } }; // ear centre (on the back contour when turned; front view: the right ear, mirror for the left)
export type CastDef = {
  id: string; name: string; scale: number; P: Proportions; face: FaceSpec;
  sleeve: { fill: string; fold: string; cuff?: string; short?: boolean }; pants: { fill: string; fold: string; cuff?: string }; hemY: number;
  drawTorso: (b: BodyCtx) => void; drawTorsoFront?: (b: BodyCtx) => void; drawBack?: (b: BodyCtx) => void;
  drawShoe: (c: CanvasRenderingContext2D, x: number, y: number, L: number, h: number, k: number, lw: number, pose: Pose2D, pitch: number) => void;
  hairBack?: (h: HeadCtx) => void; hairFront: (h: HeadCtx) => void; headExtra?: (h: HeadCtx) => void;
  shape?: { n: number; chin: number };
  // modular cast (optional for hand-written defs): face/hand colour, width scale, glove colour, canvas layout
  skin?: string; ws?: number; glove?: string; stoop?: number; // stoop: extra forward lean (elder archetype)
  canvasH?: number; footY?: number; top?: number; // canvas rows (default 1024) / feet row / visual top incl. hat + fx (H units)
};
export const canvasOf = (d: CastDef) => ({ h: d.canvasH ?? CANVAS_H, foot: d.footY ?? FOOT_Y });

// ---------- hands (outlined union silhouette: all ink first, then all fill) ----------
// relaxed = gentle tapered palm with the fingers loosely together; fist = rounded mass with curled finger grooves + thumb wrap.
export function drawHand(c: CanvasRenderingContext2D, x: number, y: number, ang: number, L: number, shape: HandShape, lw: number, fill = SKIN) {
  c.save(); c.translate(x, y); c.rotate(ang);
  type Part = { k: "e"; x: number; y: number; rx: number; ry: number; r?: number } | { k: "l"; a: P2; b: P2; w: number } | { k: "p"; path: () => void };
  const parts: Part[] = [];
  const finger = (ang2: number, len: number, w = 0.17 * L, base: P2 = [0.42 * L, 0]) => parts.push({ k: "l", a: base, b: [base[0] + Math.cos(ang2) * len, base[1] + Math.sin(ang2) * len], w });
  const relaxedPalm = () => { c.moveTo(0.06 * L, -0.2 * L); c.bezierCurveTo(0.36 * L, -0.36 * L, 0.78 * L, -0.26 * L, 0.98 * L, -0.02 * L); // back of the hand -> fingertips
    c.bezierCurveTo(1.04 * L, 0.1 * L, 0.92 * L, 0.24 * L, 0.72 * L, 0.24 * L); c.bezierCurveTo(0.5 * L, 0.26 * L, 0.2 * L, 0.26 * L, 0.06 * L, 0.18 * L); c.closePath(); };
  switch (shape) {
    case "relaxed": parts.push({ k: "p", path: relaxedPalm }); finger(-0.95, 0.26 * L, 0.15 * L, [0.36 * L, -0.16 * L]); break;
    case "fist": case "grip_prop": parts.push({ k: "e", x: 0.44 * L, y: 0.01 * L, rx: 0.38 * L, ry: 0.35 * L }); finger(-1.15, 0.22 * L, 0.19 * L, [0.38 * L, -0.2 * L]); break;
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
    else if (p.k === "p") { p.path(); c.fillStyle = col; c.fill(); if (w > 0) ink(c, w, col); }
    else { c.moveTo(p.a[0], p.a[1]); c.lineTo(p.b[0], p.b[1]); ink(c, p.w + w, col); } } };
  pass(2 * lw, INK); pass(0, fill);
  if (shape === "fist" || shape === "grip_prop") { // curled fingers: three short grooves across the knuckle front + thumb wrap
    for (const dy of [-0.14, 0.02, 0.17]) { c.beginPath(); c.moveTo(0.58 * L, dy * L); c.quadraticCurveTo(0.74 * L, dy * L + 0.03 * L, 0.8 * L, dy * L + 0.06 * L); ink(c, lw * 0.55); }
    c.beginPath(); c.moveTo(0.3 * L, -0.24 * L); c.quadraticCurveTo(0.5 * L, -0.06 * L, 0.66 * L, -0.08 * L); ink(c, lw * 0.6);
  }
  if (shape === "relaxed") { c.beginPath(); c.moveTo(0.62 * L, 0.06 * L); c.quadraticCurveTo(0.8 * L, 0.08 * L, 0.9 * L, 0.02 * L); ink(c, lw * 0.45); } // soft finger crease
  c.restore();
}

// ---------- head silhouette ----------
const headPt = (th: number, a: number, b: number, k: number, n: number, chin: number): P2 => {
  const ct = Math.cos(th), st = Math.sin(th);
  let x = a * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n); const y = b * Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
  if (y > 0) x *= 1 - chin * Math.pow(y / b, 2);           // narrower jaw / chin
  if (x > 0) x *= 1 - 0.07 * k; else x *= 1 + 0.03 * k;    // turned: flatter face side, fuller back of the skull
  return [x - a * 0.04 * k, y];
};
const headPath = (c: CanvasRenderingContext2D, a: number, b: number, k: number, n: number, chin: number) => {
  c.beginPath();
  for (let i = 0; i <= 72; i++) { const [x, y] = headPt((i / 72) * Math.PI * 2, a, b, k, n, chin); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.closePath();
};
// x of the head's BACK contour (x < 0 side) at height y: the turned ear sits ON this edge, never inside the cheek
export const headBackX = (a: number, b: number, k: number, n: number, chin: number, y: number) => {
  let best = -a, bd = 1e9; for (let i = 0; i <= 90; i++) { const p = headPt(Math.PI / 2 + (i / 90) * Math.PI, a, b, k, n, chin), d = Math.abs(p[1] - y); if (d < bd) { bd = d; best = p[0]; } }
  return best;
};

// legacy helper (front view lobes): ear x for a turn k without the head shape -> back contour of a default head
export const earX = (a: number, k: number) => headBackX(a, a, k, 2.5, 0.16, 0.16 * a) + a * 0.05;
const smoothFlush = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
// ---------- full character ----------
export function drawCharacter(c: CanvasRenderingContext2D, cast: CastDef, pose: Pose2D) {
  const H = FIG_PX * cast.scale, P = cast.P, k = viewK(pose.view), lw = Math.max(3, 0.0066 * FIG_PX * (0.9 + 0.1 * cast.scale));
  const SK = cast.skin ?? SKIN, ws = cast.ws ?? 1;
  c.save();
  c.translate(CANVAS_W / 2, canvasOf(cast).foot);
  c.scale(pose.facing, 1);
  const sx = 1 / Math.sqrt(pose.sy); c.scale(sx, pose.sy); // volume-preserving squash/stretch about the feet
  const Y = (v: number) => -v * H;
  const hipX = 0, hipY = Y(pose.seatY ?? P.hipY) + pose.hipDrop * H;
  const hip: P2 = [hipX, hipY];
  // hips in view
  const hipNear = lerp(-P.hipW, -0.012, k) * H, hipFar = lerp(P.hipW, 0.02, k) * H;
  const legPts = (lp: LegPose, hx: number) => {
    const p0: P2 = [hx, hipY], front = k < 0.2;
    // front view: forward/back foot travel is depth, not screen x -> feet stay under the hips (straight legs, no () bowing)
    const ank: P2 = [hx + (front ? lp.foot[0] * 0.25 : lp.foot[0]) * H, Y(lp.foot[1] + P.shoeH * 0.62)];
    const bias: P2 = front ? [Math.sign(hx || 1), 0] : [1, -0.25]; // knees forward in profile
    const r = ik2(p0, ank, P.thigh * H, P.shin * H, bias);
    if (front) { // standing straight; only a deep crouch opens the knees a little
      const open = clamp01((0.93 - r.reach) / 0.2) * 0.6, mid: P2 = [(p0[0] + r.e[0]) / 2, (p0[1] + r.e[1]) / 2];
      return { p0, j: [lerp(mid[0], r.j[0], open), lerp(mid[1], r.j[1], open)] as P2, e: r.e };
    }
    // profile / 3-4: a leg that nearly reaches is drawn STRAIGHT (heel contact, passing, standing): no permanent bent-knee
    // squat from the 98.5 % IK clamp. Bends blend in only when the hip really drops (down position, crouch, landing).
    const L = (P.thigh + P.shin) * H, dx = ank[0] - p0[0], dy = ank[1] - p0[1], d0 = Math.hypot(dx, dy) || 1, st = smoothFlush((d0 / L - 0.9) / 0.055);
    if (st <= 0) return { p0, j: r.j, e: r.e };
    const dl = Math.min(d0, L * 0.999), eS: P2 = [p0[0] + dx / d0 * dl, p0[1] + dy / d0 * dl], fT = P.thigh / (P.thigh + P.shin), jS: P2 = [p0[0] + (eS[0] - p0[0]) * fT + 0.004 * H, p0[1] + (eS[1] - p0[1]) * fT];
    return { p0, j: [lerp(r.j[0], jS[0], st), lerp(r.j[1], jS[1], st)] as P2, e: [lerp(r.e[0], eS[0], st), lerp(r.e[1], eS[1], st)] as P2 };
  };
  const drawLeg = (lp: LegPose, hx: number) => {
    const { p0, j, e } = legPts(lp, hx);
    const L = P.shoeL * H * lerp(0.8, 1, k), h = P.shoeH * H;
    tube(c, fillet(p0, j, e, P.limbW * H * 0.9), P.limbW * H * ws, cast.pants.fill, lw, cast.pants.fold, -1);
    if (cast.pants.cuff) { const dx = e[0] - j[0], dy = e[1] - j[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, cx = e[0] - ux * 0.012 * H, cy = e[1] - uy * 0.012 * H, w2 = P.limbW * H * ws;
      c.beginPath(); c.moveTo(cx - uy * w2 * 0.55, cy + ux * w2 * 0.55); c.lineTo(cx + uy * w2 * 0.55, cy - ux * w2 * 0.55); ink(c, 0.013 * H + 2 * lw); c.beginPath(); c.moveTo(cx - uy * w2 * 0.5, cy + ux * w2 * 0.5); c.lineTo(cx + uy * w2 * 0.5, cy - ux * w2 * 0.5); ink(c, 0.013 * H, cast.pants.cuff); }
    if (k < 0.2) { c.save(); c.translate(e[0], Y(lp.foot[1])); c.scale(hx < 0 ? -1 : 1, 1); cast.drawShoe(c, 0, 0, L, h, k, lw, pose, lp.pitch ?? 0); c.restore(); } // front: feet splay outward
    else cast.drawShoe(c, e[0], Y(lp.foot[1]), L, h, k, lw, pose, lp.pitch ?? 0);
  };
  // upper body frame (lean about the hip)
  const shY = Y(P.shoulderY) + (hipY - Y(pose.seatY ?? P.hipY)), shW = P.shoulderW * H * ws * (1 - 0.32 * k);
  const neck: P2 = [0.02 * H * k, shY - 0.01 * H];
  const hemY = Y(cast.hemY) + (hipY - Y(pose.seatY ?? P.hipY));
  const body: BodyCtx = { c, H, k, lw, P, pose, sh: [0, shY], hip, neck, shW, hipW: P.hipW * H * ws, hemY, ws, skin: SK };
  // seated front view: shoulder anchors sit a touch lower and narrower so the sleeve caps never hunch up toward the chin
  const seatFront = k < 0.2 && pose.seatY !== undefined, shDy = (seatFront ? 0.026 : 0.012) * H, shIn = seatFront ? 0.008 * H : 0;
  const shNear: P2 = [lerp(-shW, -0.55 * shW, k) - 0.004 * H + shIn, shY + shDy], shFar: P2 = [lerp(shW, 0.75 * shW, k) + 0.004 * H - shIn, shY + shDy];
  const armPts = (ap: ArmPose, s: P2, outward: number) => {
    const fx = k < 0.2 ? outward : 1; // front view: +x means outward for each arm
    let tgt: P2 = [s[0] + fx * ap.hand[0] * H, s[1] - ap.hand[1] * H];
    if (ap.shape === "relaxed" && ap.hand[1] < -0.19) { // hanging arm: nearly straight for every build (no flared "()" elbows)
      const dx = tgt[0] - s[0], dy = tgt[1] - s[1], d = Math.hypot(dx, dy) || 1, want = Math.max(d, (0.965 - 0.075 * (ap.soft ?? 0)) * (P.upperArm + P.foreArm) * H); tgt = [s[0] + (dx / d) * want, s[1] + (dy / d) * want]; }
    // front view: elbows always bend OUTWARD ("<  >"), never pinch in against the ribs. elbowDown = forearm reaching forward onto a
    // bench/table: the arm is foreshortened toward the camera (shorter bones), elbow out and a little down, forearm angling back in
    const fs = k < 0.2 && ap.elbowDown ? 0.8 : 1;
    const bias: P2 = k < 0.2 ? (ap.elbowDown ? [outward, 0.3] : [outward, 0.35]) : [-1, 0.35];
    const { j, e } = ik2(s, tgt, P.upperArm * H * fs, P.foreArm * H * fs, bias);
    return { s, j, e, ang: Math.atan2(e[1] - j[1], e[0] - j[0]) };
  };
  const drawArm = (ap0: ArmPose, s: P2, outward: number, isNear: boolean) => {
    let ap = ap0;
    const pr0 = pose.prop && !pose.prop.free && (pose.prop.hand ?? "near") === (isNear ? "near" : "far") ? pose.prop : undefined;
    const dr0 = pr0 && pr0.kind === "basketball" && pr0.dribble !== undefined ? pr0.dribble : -1;
    let dribTop = 0, dribH = 1;
    if (dr0 >= 0) { // ball height h: 1 in the hand, 0 on the floor (fast at the floor, slow at the top = gravity-like)
      const rest = armPts(ap, s, outward).e, Lr = pose.lean + (cast.stoop ?? 0), Yr = hip[1] + (rest[0] - hip[0]) * Math.sin(Lr) + (rest[1] - hip[1]) * Math.cos(Lr);
      const r = BALL_R * H, x = Math.abs(2 * dr0 - 1), hb = 1 - (1 - x) * (1 - x), travel = (-r) - (Yr + r * 0.95); dribH = hb;
      const C = 0.6, hC = 1 - (1 - C) * (1 - C), dipC = (1 - hC) * travel; // contact zone: |2dr-1| >= C
      const dip = x >= C ? (1 - hb) * travel : dipC * (1 - 0.8 * Math.sin(Math.PI * clamp01((dr0 < 0.5 ? dr0 - (1 - C) / 2 : dr0 - (1 - C) / 2) / C)));
      dribTop = Yr + r * 0.95; ap = { ...ap, hand: [ap.hand[0], ap.hand[1] - dip / H] };
    }
    const { j, e, ang } = armPts(ap, s, outward);
    const hp: [number, number] = [e[0], e[1]];
    const hand = pose.gloves ? cast.glove ?? "#F2C744" : SK;
    const pr = pose.prop && !pose.prop.free && (pose.prop.hand ?? "near") === (isNear ? "near" : "far") ? pose.prop : undefined;
    const dr = pr && pr.kind === "basketball" && pr.dribble !== undefined ? pr.dribble : -1;
    if (dr >= 0) { // dribble: the ball leaves the palm straight DOWN in world space (undo the lean), squashes on the floor, returns
      const L = pose.lean + (cast.stoop ?? 0), dx = e[0] - hip[0], dy = e[1] - hip[1], X = hip[0] + dx * Math.cos(L) - dy * Math.sin(L), Yh = hip[1] + dx * Math.sin(L) + dy * Math.cos(L);
      const r = BALL_R * H, s2 = dribH, yc = lerp(-r, dribTop, s2), sq = Math.abs(dr - 0.5) < 0.034 ? 0.82 : Math.abs(dr - 0.5) < 0.07 ? 1.06 : 1;
      post.push(() => { c.save(); c.globalAlpha = 0.34 * (1 - 0.6 * s2); c.fillStyle = "#2A1C12"; c.beginPath(); c.ellipse(X + r * 0.1, 0, r * (1.05 - 0.4 * s2), r * 0.26, 0, 0, 7); c.fill(); c.restore();
        c.save(); c.translate(X + r * 0.12, yc + (sq < 1 ? r * 0.16 : 0)); c.scale(1 / Math.sqrt(sq) * (sq < 1 ? 1.05 : 1), sq); drawProp(c, { ...pr!, dribble: undefined }, 0, 0, H, lw, pose.t, "post", 0); c.restore(); });
    }
    const pp = (side: "pre" | "post") => {
      if (!(dr < 0 && pr)) return;
      const cr = pr.kind === "basketball" ? clamp01(ap.cradle ?? 0) : 0, cu = pr.kind === "basketball" ? clamp01(pr.catchU ?? 0) : 0;
      const bR = BALL_R * H, up = bR * 0.97; // ball rests on the palm: centre one radius above it
      let px = lerp(hp[0] + Math.cos(ang) * P.hand * H * 0.45, hp[0] - bR * 0.25, cr), py = lerp(hp[1] + Math.sin(ang) * P.hand * H * 0.45, hp[1] - bR * 1.14, cr) + (pr.kind === "basketball" ? -up * (1 - cr) : 0);
      const tf = pr.kind === "basketball" ? clamp01(pr.toFar ?? 0) : 0;
      if (tf > 0 && isNear) { const f = armPts(pose.armFar, shFar, 1); px = lerp(px, f.e[0] + Math.cos(f.ang) * P.hand * H * 0.45, tf); py = lerp(py, f.e[1] + Math.sin(f.ang) * P.hand * H * 0.45 - up, tf); }
      if (cu > 0) { px = lerp(px, hp[0] + bR * 0.12, cu); py = lerp(py, hp[1] + bR * 0.95, cu); } // catch: the palm on top draws the ball up into the hold
      if (pr.kind !== "wrench" || side !== "post") { drawProp(c, pr, px, py, H, lw, pose.t, side, ang); return; }
      // wrench: the open jaw is cut as a real U slot (no pale filler dot on the tip) and inked along the bite
      const L = 0.2 * H, w = 0.022 * H, rot = pr.rot ?? -1.2, x0 = L * 0.7 + w * 0.45, sw = w * 0.32;
      const slot = (cc: CanvasRenderingContext2D) => { cc.moveTo(x0 + w * 3, -sw); cc.lineTo(x0 + sw, -sw); cc.arc(x0 + sw, 0, sw, -Math.PI / 2, Math.PI / 2, true); cc.lineTo(x0 + w * 3, sw); };
      c.save(); c.beginPath(); c.rect(px - 2 * L, py - 2 * L, 4 * L, 4 * L); c.translate(px, py); c.rotate(rot); slot(c); c.closePath();
      c.rotate(-rot); c.translate(-px, -py); c.clip("evenodd"); drawProp(c, pr, px, py, H, lw, pose.t, side, ang); c.restore();
      c.save(); c.translate(px, py); c.rotate(rot); c.beginPath(); c.moveTo(L * 0.7 + w * 1.62, -sw); c.lineTo(x0 + sw, -sw); c.arc(x0 + sw, 0, sw, -Math.PI / 2, Math.PI / 2, true); c.lineTo(L * 0.7 + w * 1.62, sw); ink(c, lw * 0.7); c.restore();
    };
    pp("pre");
    const cradled = pr?.kind === "basketball" && (ap.cradle ?? 0) >= 0.5; // hug: ball first, then the forearm wraps across its lower half
    if (cradled) pp("post");
    const aw = P.armW * H * ws, path = fillet(s, j, e, aw * 1.15); // rounded sleeve bend (fillet), never a sharp pipe corner
    if (cast.sleeve.short) { tube(c, path, aw * 0.86, SK, lw); tube(c, headOf(path, P.upperArm * H * 0.55), aw * 1.08, cast.sleeve.fill, lw, cast.sleeve.fold, 1); }
    else tube(c, path, aw, cast.sleeve.fill, lw, cast.sleeve.fold, 1);
    if (cast.sleeve.cuff && !cast.sleeve.short) { const ux = Math.cos(ang), uy = Math.sin(ang), cx = e[0] - ux * 0.016 * H, cy = e[1] - uy * 0.016 * H, w2 = aw * 0.56;
      c.beginPath(); c.moveTo(cx - uy * w2, cy + ux * w2); c.lineTo(cx + uy * w2, cy - ux * w2); ink(c, 0.012 * H + 2 * lw); c.beginPath(); c.moveTo(cx - uy * w2 * 0.92, cy + ux * w2 * 0.92); c.lineTo(cx + uy * w2 * 0.92, cy - ux * w2 * 0.92); ink(c, 0.012 * H, cast.sleeve.cuff); }
    const hx = e[0] + Math.cos(ang) * 0.008 * H, hy = e[1] + Math.sin(ang) * 0.008 * H;
    if (ap.shape === "pocket") { // hand tucked into the jacket pocket: the cuff disappears under a pocket lip
      c.save(); c.translate(e[0], e[1] - 0.004 * H); c.beginPath(); c.roundRect(-aw * 0.95, -aw * 0.18, aw * 1.9, aw * 0.62, aw * 0.25); fillInk(c, cast.sleeve.fold, lw);
      c.beginPath(); c.moveTo(-aw * 0.7, aw * 0.02); c.lineTo(aw * 0.7, aw * 0.02); ink(c, lw * 0.6); c.restore();
      if (pr) pp("post"); return; }
    const gripUnder = pr?.kind === "wrench" && ap.shape === "grip_prop"; // tool shaft passes UNDER the curled fingers (fist wraps the handle)
    if (gripUnder) pp("post");
    drawHand(c, hx, hy, ang + (ap.rot ?? 0) + (ap.shape === "wave" ? -0.2 : 0), P.hand * H, ap.shape, lw * 0.9, hand);
    if (gripUnder || cradled) return;
    if (pr && pr.kind === "basketball" && ap.hand[1] > 0.1) late.push(() => pp("post")); // raised shot: ball stays in front of the head
    else pp("post");
  };
  const late: (() => void)[] = [], post: (() => void)[] = [];

  // ---- draw order: far leg, far arm (profile), back layers, near leg, torso, arms, head, props/fx ----
  if (k >= 0.2) drawLeg(pose.legFar, hipFar);
  c.save(); c.translate(hip[0], hip[1]); c.rotate(pose.lean + (cast.stoop ?? 0)); c.translate(-hip[0], -hip[1]);
  if (k >= 0.2) drawArm(pose.armFar, shFar, 1, false);
  cast.drawBack?.(body);
  c.restore();
  if (k < 0.2) { drawLeg(pose.legFar, hipFar); drawLeg(pose.legNear, hipNear); } else drawLeg(pose.legNear, hipNear);
  c.save(); c.translate(hip[0], hip[1]); c.rotate(pose.lean + (cast.stoop ?? 0)); c.translate(-hip[0], -hip[1]);
  cast.drawTorso(body);
  // head (kh: the head may be mid-turn while the body holds its view)
  const kh = pose.headK ?? k;
  const headH = (P.headTop - P.chin) * H, b = headH / 2, a = (P.headW * H) / 2;
  const hc: P2 = [neck[0] + 0.012 * H * kh, Y(P.chin) - b + (hipY - Y(pose.seatY ?? P.hipY)) + pose.head.dy * H];
  c.save(); c.translate(neck[0], neck[1]); c.rotate(pose.head.tilt); c.translate(-neck[0], -neck[1]);
  // neck
  // v2: the neck warms with the face (60 % of the head blush down to the collar, ~55 % at the very edge; QA pass 3: the old
  // 25 % collar end still read white in the only visible sliver above a hood): no white neck under a flushed face
  { const nf = smoothFlush((pose.face.blush - 0.55) / 0.45), ny0 = hc[1] + b * 0.7, ny1 = neck[1] + 0.01 * H;
    c.beginPath(); c.roundRect(neck[0] - 0.035 * H, ny0, 0.07 * H, ny1 - ny0, 0.02 * H);
    if (nf > 0 || pose.face.blush > 0.62) { // keyed to the RENDERED face flush (skin + flush layer ~#F2B1B6 at the chin), not skinFor alone (only 24 % red)
      const fl = clamp01((pose.face.blush - 0.55) / 0.45), top = mixSkin(SK, "#F0ACB2", 0.62 * fl), gr = c.createLinearGradient(0, ny0, 0, ny1);
      gr.addColorStop(0, mixSkin(top, "#EC6A75", 0.12 * nf)); gr.addColorStop(1, mixSkin(SK, "#F0ACB2", 0.55 * fl)); c.fillStyle = gr; c.fill(); ink(c, lw); }
    else fillInk(c, SK, lw); }
  c.restore();
  cast.drawTorsoFront?.(body);
  if (k < 0.2) { drawArm(pose.armFar, shFar, 1, false); drawArm(pose.armNear, shNear, -1, true); } else drawArm(pose.armNear, shNear, -1, true);
  c.save(); c.translate(neck[0], neck[1]); c.rotate(pose.head.tilt); c.translate(-neck[0], -neck[1]);
  c.translate(hc[0], hc[1]);
  const skin = skinFor(pose.face.blush, SK), shape = cast.shape ?? { n: 2.5, chin: 0.16 };
  const outline = (cc: CanvasRenderingContext2D) => headPath(cc, a, b, kh, shape.n, shape.chin);
  // ear anchor: front = both sides at the jaw hinge; turned = ON the back contour (half outside the silhouette),
  // at the hairline height, so it reads as an ear tucked behind the cheek line, never as a spot inside the face
  const earY = b * (kh < 0.2 ? 0.12 : 0.17), earR = a * (kh < 0.2 ? 0.15 : 0.14);
  const earCx = kh < 0.2 ? a * 0.98 : headBackX(a, b, kh, shape.n, shape.chin, earY) + earR * 0.25;
  const hctx: HeadCtx = { c, a, b, k: kh, lw, pose, skin, outline, ear: { x: earCx, y: earY, r: earR } };
  cast.hairBack?.(hctx);
  // ears are drawn BEHIND the head fill: the face covers the inner half, the outer half is the visible ear shape
  const flush = clamp01((pose.face.blush - 0.55) / 0.45), earSkin = flush > 0 ? skinFor(0.62 + 0.38 * Math.min(1, flush * 1.6), SK) : skin; // ears warm up first
  const earShape = (x: number) => { c.beginPath(); c.ellipse(x, earY, earR, b * 0.2, 0, 0, 7); fillInk(c, earSkin, lw); };
  if (kh < 0.2) { earShape(-earCx); earShape(earCx); } else earShape(earCx);
  outline(c); fillInk(c, skin, lw * 1.05);
  if (STYLE.crescent > 0) { // v2: soft cool crescent on the side away from the key (screen upper-left), re-inked edge
    c.save(); outline(c); c.clip(); const lx = -0.42 * a * pose.facing, gr = c.createRadialGradient(lx, -0.46 * b, a * 0.55, lx * 0.6, -0.3 * b, a * 1.9);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, STYLE.crescentColor); c.globalAlpha = STYLE.crescent; c.fillStyle = gr;
    c.fillRect(-a * 1.3, -b * 1.3, a * 2.6, b * 2.6); c.restore(); outline(c); ink(c, lw * 1.05); }
  const flushPaint = (cc: CanvasRenderingContext2D) => { // coral-rose glow strongest on the cheeks / lower face, fading up into the forehead
    cc.globalAlpha = smoothFlush(flush);
    const gr = cc.createRadialGradient(0, b * 0.32, a * 0.1, 0, b * 0.2, a * 1.25); gr.addColorStop(0, "rgba(236,106,117,0.5)"); gr.addColorStop(0.5, "rgba(236,106,117,0.26)"); gr.addColorStop(1, "rgba(236,106,117,0.04)");
    cc.fillStyle = gr; cc.fillRect(-a * 1.2, -b * 1.2, a * 2.4, b * 2.4);
    const lg = cc.createLinearGradient(0, -b, 0, b * 0.1); lg.addColorStop(0, "rgba(255,226,214,0.35)"); lg.addColorStop(1, "rgba(255,226,214,0)"); cc.fillStyle = lg; cc.fillRect(-a * 1.2, -b * 1.2, a * 2.4, b * 1.3);
    cc.globalAlpha = 1; };
  if (flush > 0) { c.save(); outline(c); c.clip(); flushPaint(c); c.restore(); outline(c); ink(c, lw * 1.05); } // full blush, never a flat mask
  // inner helix "C" on the visible (outer) half of each ear
  const helix = (x: number, out: number) => { c.beginPath(); c.arc(x + out * earR * 0.18, earY + b * 0.01, earR * 0.5, out > 0 ? -1.2 : Math.PI - 1.2, out > 0 ? 1.2 : Math.PI + 1.2); ink(c, lw * 0.55); };
  if (kh < 0.2) { helix(-earCx, -1); helix(earCx, 1); } else helix(earCx, -1);
  const g = faceGeo(a, b, kh, cast.face, lw); g.ear = [earCx, earY]; if (flush > 0) g.flushPaint = flushPaint; // eyelids get the same glow
  drawFace(c, g, pose.face, cast.face);
  cast.hairFront(hctx);
  cast.headExtra?.(hctx);
  drawHeadFx(c, a, b, pose.face, lw, pose.t);
  c.restore();
  for (const f of late) f();
  c.restore(); // lean
  for (const f of post) f();
  if (pose.prop?.free) drawProp(c, pose.prop, pose.prop.free[0] * H, Y(pose.prop.free[1]), H, lw, pose.t, "post", 0);
  c.restore();
}
export const groundTint = WORLD.cobble; // re-export convenience (shadow colour derivations)
