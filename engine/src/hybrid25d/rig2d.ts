// Hybrid25D v1 articulated 2D canvas puppet: analytic 2-bone IK (constant bone lengths, never stretched), outlined
// tube limbs with rounded caps/joins, swappable outlined hands, held props, and the per-character draw pipeline.
// Everything is drawn facing +x; facing -1 mirrors the whole canvas. Units: figure height H (px), y up from the feet.
import { drawOnHead3, OnHead3 } from "./parts/onhead3";
import { INK, SKIN, WORLD } from "./palette";
import { CANVAS_W, FOOT_Y, CANVAS_H, FIG_PX, Proportions, View, viewK, BALL_R } from "./metrics";
import { FaceState, FaceSpec, faceGeo, drawFace, drawHeadFx, skinFor, FACE_DEFAULT, mix as mixSkin } from "./face2d";
import { clamp01, lerp } from "./motion";
import { P2, ink, fillInk, tube, fillet, taperTube, headOf, ik2 } from "./draw";
import { drawFaceFx, drawHeadFx3 } from "./face3";
import { drawHand3, isHand3, HandShape3 } from "./hands3";
import { LIES_OVER4, TURNS4, drawHand4, handSide4, HandShape4, palmAt4 } from "./hands4";
import { drawProp, PropKind } from "./parts/props";
import { TWO_HAND3, WRAP3, OVER3 } from "./parts/props3";
import { STYLE } from "./style";
import { CARD, growTube, hairCel, headRim, satin } from "./look2/card2";
import { faceGeo2 } from "./look2/face2";
import { drawStateMark, StateMark } from "./parts/face2";
import { drawFoamBody, drawFoamHead, drawSock, drawTapeLoop } from "./parts/finale";
export { ink, fillInk, tube, ik2 } from "./draw";
export type { P2 } from "./draw";
export { drawProp } from "./parts/props";
export type { PropKind } from "./parts/props";

export type HandShape = "relaxed" | "open_talk" | "point" | "fist" | "wave" | "grip_prop" | "pocket" | HandShape3 | HandShape4;
// arm hand target relative to the shoulder in figure-height units: +x = forward (profile views) / outward (front view), +y = up
export type ArmPose = { hand: P2; shape: HandShape; rot?: number; soft?: number; elbowDown?: boolean; cradle?: number; flat?: boolean; elbowFwd?: boolean; over?: boolean; elbow?: number; short?: number; bias?: P2 /* where the elbow of a reaching arm hangs: x forward (front view: outward), y down */; aim?: number /* where the fingers point, in the frame of a figure that faces right (0 = forward, PI = backward, y down): the wrist bends, whatever the forearm does */; none?: boolean /* not drawn: the arm is behind somebody else (a hug) */; len?: number /* arm drawn longer (seat3.ts: up to a fifth, to reach the wheel) */; grow?: number /* look v2 (card2.ts reach): this hand comes towards the camera, 0.5 = half as big again */; toward?: number /* look v2: metres towards the camera, the arm gets its own bent card */ }; // elbow / short: only the fluid layer sets them (front view): 0 = elbow out and up, 1 = down and in; how far the forearm reaches to the camera // over: this arm is drawn after the head (a hand that touches the face) // elbowFwd: the elbow leads (a jab), the forearm folds back over it // flat: palm pressed on a vertical surface (fingers up) // cradle 0..1: a held ball is hugged in the bent arm (drawn behind the forearm) // elbowDown: front view, forearm resting forward (on a bench/table) // soft: 0..1 relaxes the auto-straightened hanging arm (natural elbow bend in a swing)
// foot relative to the hip's ground point: x forward, y = lift above the ground; pitch = shoe rotation (rad, + toe up)
// wall 0..1 (front view): sole planted on a vertical wall; foot = [wall distance from the body axis, height]
export type LegPose = { foot: P2; pitch?: number; wall?: number };
export type PropState = { kind: PropKind; hand?: "near" | "far"; free?: P2; rot?: number; spin?: number; pour?: number;
  dribble?: number;   // basketball bounce phase 0..1 (0/1 = in the hand, 0.5 = floor contact)
  catchU?: number;   // basketball gather after a dribble: 1 = ball still under the palm (hand on top), 0 = held up in the hand
  far?: P2;          // kit 3 things held with two hands: the far palm seen from the near one (H units, x forward, y down), set by the rig
  turn?: number;     // kit 3 book: a page on its way over, 0..1
  bare?: boolean; flip?: boolean;    // kit 3 book: the figure is mirrored (set by the rig), printed words are turned back
  toFar?: number };  // basketball: 0..1 hands the ball over to the far (forward) hand: a raised shot is released outside the face
export type Pose2D = {
  view: View; facing: 1 | -1; t: number;
  lean: number; sy: number; hipDrop: number; seatY?: number;
  head: { tilt: number; dy: number };
  armNear: ArmPose; armFar: ArmPose; legNear: LegPose; legFar: LegPose;
  face: FaceState; prop?: PropState; follow: { hair: number; tail: number };
  sneakerGlow?: number; gloves?: boolean;
  only?: "hands" | "arm"; // "arm": the whole near arm (it goes round somebody who stands in front) // an extra card with nothing but the draped / grabbing hands: it lies in front of the thing they hold (Stage, pin.over)
  armsOver?: boolean; // hands in front of the face (rubbing eyes)
  packOff?: boolean; packDy?: number; // worn backpack: detached / bounce offset (figure heights, + up)
  ox?: number; // draws the whole figure shifted by ox (H units, along facing) on its canvas; the actor position compensates, so the feet stay put
  back?: boolean; // seen from behind (crowds, over-shoulder foregrounds): view "front", no face, hair / hood / backpack on the camera side
  mark?: StateMark; headTint?: { col: string; k: number }; // persistent gag mark on the cheek; whole-head emotion wash (embarrassed pink, rage red, sick green)
  coat?: { k: number; drip: number }; tapeLoop?: number; socks?: string; // Act 4+: red foam all over, Sam's tape loop on the near elbow (value = swing, rad), socks instead of shoes
  headSq?: [number, number]; // head squash / stretch about the chin (x, y scale): takes, hits, gulps
  bodyK?: number; bend?: number; hipX?: number; headFlip?: boolean; // fluid3.ts: continuous body turn (replaces viewK(view)), spine curve (rad between hips and shoulders), weight shift over the feet (H), head still facing the other way in a turn
  sh?: [number, number];      // fluid: near and far shoulder raised (+) or dropped (-), in H: breath, shrug, weight on one leg
  hairUp?: number;            // look v2 (acting2.ts): raised brows push the hair up by this much (head half heights)
  hem?: number;               // fluid: the part of a garment below the hips turns back by this angle, so it hangs and trails
  onHead?: OnHead3[]; // kit 3: things that ride on the head (parts/onhead3.ts): pizza between the teeth, a spider on the hair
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
/** a print along a finished limb (ducks on pajamas): path from the body outward, limb width, outline width */
export type LimbMotif = (c: CanvasRenderingContext2D, path: P2[], w: number, lw: number, seed: number) => void;
export type CastDef = {
  id: string; name: string; scale: number; P: Proportions; face: FaceSpec;
  sleeve: { fill: string; fold: string; cuff?: string; short?: boolean; side?: string; bands?: string; bandN?: number; motif?: LimbMotif }; pants: { fill: string; fold: string; cuff?: string; shorts?: string; side?: string; motif?: LimbMotif; trim?: boolean; hole?: string /* torn at the near knee: colour of the scrape */ }; hemY: number;
  drawTorsoBack?: (b: BodyCtx) => void; headBack?: (h: HeadCtx) => void; // back view (pose.back)
  drawTorso: (b: BodyCtx) => void; drawTorsoFront?: (b: BodyCtx) => void; drawBack?: (b: BodyCtx) => void;
  drawShoe: (c: CanvasRenderingContext2D, x: number, y: number, L: number, h: number, k: number, lw: number, pose: Pose2D, pitch: number) => void;
  hairBack?: (h: HeadCtx) => void; hairFront: (h: HeadCtx) => void; headExtra?: (h: HeadCtx) => void;
  shape?: { n: number; chin: number };
  // modular cast (optional for hand-written defs): face/hand colour, width scale, glove colour, canvas layout
  skin?: string; ws?: number; glove?: string; stoop?: number; // stoop: extra forward lean (elder archetype)
  canvasW?: number; canvasH?: number; footY?: number; top?: number; // canvas rows (default 1024) / feet row / visual top incl. hat + fx (H units)
};
export const canvasOf = (d: CastDef) => ({ w: d.canvasW ?? CANVAS_W, h: d.canvasH ?? CANVAS_H, foot: d.footY ?? FOOT_Y });

// ---------- hands (outlined union silhouette: all ink first, then all fill) ----------
// relaxed = gentle tapered palm with the fingers loosely together; fist = rounded mass with curled finger grooves + thumb wrap.
export function drawHand(c: CanvasRenderingContext2D, x: number, y: number, ang: number, L: number, shape: HandShape, lw: number, fill = SKIN, s: 1 | -1 = 1, back = false) {
  if (STYLE.hands) return drawHand4(c, x, y, ang, L, shape, lw, fill, s, back);
  if (isHand3(shape)) return drawHand3(c, x, y, ang, L, shape, lw, fill);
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
// ---------- close-up polish helpers (only when STYLE.polish) ----------
// two short pinch folds on the inside of a bent elbow / knee
function crease(c: CanvasRenderingContext2D, a: P2, j: P2, e: P2, w: number, lw: number) {
  let mx = (a[0] + e[0]) / 2 - j[0], my = (a[1] + e[1]) / 2 - j[1]; const d = Math.hypot(mx, my), L = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; if (d < L * 0.13) return; mx /= d; my /= d;
  const cx = j[0] + mx * w * 0.16, cy = j[1] + my * w * 0.16; for (const r of [-0.5, 0.42]) { const ux = mx * Math.cos(r) - my * Math.sin(r), uy = mx * Math.sin(r) + my * Math.cos(r);
    c.beginPath(); c.moveTo(cx + ux * w * 0.4, cy + uy * w * 0.4); c.quadraticCurveTo(cx + mx * w * 0.16, cy + my * w * 0.16, cx - ux * w * 0.04, cy - uy * w * 0.04); ink(c, lw * 0.5); }
}
// tee sleeve that grows out of the shoulder: flared tube with a sewn seam at the armhole, never a detached cap. The shoulder
// outline is stroked BEHIND everything already drawn, so it only shows on the outer silhouette.
function shortSleeve(c: CanvasRenderingContext2D, path: P2[], aw: number, len: number, lw: number, fill: string, fold: string) {
  const pts = headOf(path, len), n = pts.length, A: P2[] = [], B: P2[] = [], M: P2[] = []; let acc = 0;
  for (let i = 0; i < n; i++) { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; if (i) acc += Math.hypot(p[0] - a[0], p[1] - a[1]);
    const w = aw * lerp(0.54, 0.7, clamp01(acc / len)); A.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]); B.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]); M.push([p[0] - (dy / d) * w * 0.55, p[1] + (dx / d) * w * 0.55]); }
  const s = pts[0], th = Math.atan2(pts[1][1] - s[1], pts[1][0] - s[0]), cap = () => c.arc(s[0], s[1], aw * 0.54, th - Math.PI / 2, th + Math.PI / 2, true);
  const line = (P: P2[]) => { for (const p of P) c.lineTo(p[0], p[1]); }, shape = () => { c.beginPath(); c.moveTo(A[0][0], A[0][1]); line(A); line([...B].reverse()); cap(); c.closePath(); };
  shape(); c.fillStyle = fill; c.fill(); c.save(); shape(); c.clip(); c.beginPath(); c.moveTo(M[0][0], M[0][1]); line(M); ink(c, aw * 0.5, fold); c.restore();
  const h = (q: number): [P2, P2] => { const i = n - 1, u = q; return [[lerp(A[i][0], pts[0][0] + (A[0][0] - s[0]), u), lerp(A[i][1], pts[0][1] + (A[0][1] - s[1]), u)], [lerp(B[i][0], pts[0][0] + (B[0][0] - s[0]), u), lerp(B[i][1], pts[0][1] + (B[0][1] - s[1]), u)]]; };
  const [h0, h1] = h(0.13); c.beginPath(); c.moveTo(h0[0], h0[1]); c.lineTo(h1[0], h1[1]); ink(c, lw * 0.45, fold);
  c.beginPath(); cap(); ink(c, lw * 0.6, fold); c.beginPath(); c.moveTo(A[0][0], A[0][1]); line(A); line([...B].reverse()); ink(c, lw * 1.35);
  c.save(); c.globalCompositeOperation = "destination-over"; c.beginPath(); cap(); ink(c, lw * 2.4); c.restore();
}

// cross stripes / a long side stripe painted on a finished limb (cast library garments)
function limbBands(c: CanvasRenderingContext2D, path: P2[], w: number, col: string, from: number, to: number, n: number, thick: number) {
  let L = 0; const seg = path.slice(1).map((p, i) => { const d = Math.hypot(p[0] - path[i][0], p[1] - path[i][1]); L += d; return d; });
  for (let j = 0; j < n; j++) { let q = L * (n > 1 ? from + ((to - from) * j) / (n - 1) : to), i = 0; while (i < seg.length - 1 && q > seg[i]) q -= seg[i++]; const a = path[i], b = path[i + 1], d = seg[i] || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, x = a[0] + ux * q, y = a[1] + uy * q;
    c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineWidth = thick; c.strokeStyle = col; c.lineCap = "butt"; c.stroke(); }
}
function limbStripe(c: CanvasRenderingContext2D, path: P2[], off: number, w: number, col: string) { c.beginPath(); path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, x = p[0] - (dy / d) * off, y = p[1] + (dx / d) * off; i ? c.lineTo(x, y) : c.moveTo(x, y); }); ink(c, w, col); }

/** a real arm: low hand = elbow out (front view) or back (side view), hand at the chest, the mouth or higher = elbow hangs under it, never up beside the head. -1..1 = which side of the line shoulder to hand
 * and how far; around 0 the elbow points at the camera. x = away from the body's middle line for this arm, y down */
export const elbowSwing = (x: number, y: number, k: number, out: number, fwd = false) => { const m = clamp01(k * 2.5), d = Math.hypot(x, y) || 1e-6, up = clamp01(1 - (2 * y) / d), q = up * up * (3 - 2 * up), bx = fwd ? out * lerp(1, 0.6, q) : lerp(0.65, -out, m) * lerp(1, lerp(1, 0.35, m), q), by = lerp(fwd ? 0.35 : lerp(1, 0.35, m), 1, q), c = (x * by - y * bx) / (d * Math.hypot(bx, by)), w = Math.min(1, Math.abs(c) / 0.6); return Math.sign(c) * w * (2 - w); };
/** elbow and wrist of one arm. With `elbow` set the elbow slides between its two possible places instead of jumping */
export const armIK = (s: P2, tgt: P2, U: number, V: number, ap: ArmPose, k: number, out: number, bias: P2) => { if (ap.len) { U *= ap.len; V *= ap.len; }
  if (ap.bias) return swing2(s, tgt, U, V, [(k < 0.2 ? out : 1) * ap.bias[0], ap.bias[1]]);
  if (STYLE.hands) { const r = ik2(s, tgt, U, V, bias), dx = r.e[0] - s[0], dy = r.e[1] - s[1], d = Math.hypot(dx, dy) || 1e-6, a = ((r.j[0] - s[0]) * dx + (r.j[1] - s[1]) * dy) / d, h0 = Math.sqrt(Math.max(0, U * U - a * a)), lim = Math.min(0.45 * U, dy) /* never over both the shoulder and the hand */; const z0 = clamp01(1 - d / (0.55 * (U + V))), z = z0 * z0 * (3 - 2 * z0) /* close to its own shoulder: the elbow simply hangs down beside the ribs */; let h = h0 * (ap.elbow !== undefined && k < 0.2 ? ap.elbow : elbowSwing(out * dx, dy, k, out, ap.elbowFwd)) * out; if (dy * a + dx * h < lim * d && Math.abs(dx) > 1e-3 * U) h = Math.max(-h0, Math.min(h0, (lim * d - dy * a) / dx)); const m = clamp01(k * 2.5), hx = ap.elbowFwd ? 0.35 : lerp(0.5 * out, -0.35, m), hl = Math.hypot(hx, 1); return { ...r, j: [lerp(s[0] + (dx * a - dy * h) / d, s[0] + (hx / hl) * 0.92 * U, z), lerp(s[1] + (dy * a + dx * h) / d, s[1] + (0.92 * U) / hl, z)] as P2 }; }
  if (ap.elbow === undefined || k >= 0.2) return ik2(s, tgt, U, V, bias);
  const n: P2 = [out * (tgt[1] - s[1]), -out * (tgt[0] - s[0])], a = ik2(s, tgt, U, V, n), b = ik2(s, tgt, U, V, [-n[0], -n[1]]), w = ap.elbow; return { ...a, j: [lerp(a.j[0], b.j[0], w), lerp(a.j[1], b.j[1], w)] as P2 }; };
/** a point of the shoulder frame -> figure units (lean, spine curve, weight shift, facing) */
const toFigure = (pose: Pose2D, cast: CastDef, hip: P2, px: number, py: number): P2 => { let x = px - hip[0], y = py - hip[1]; const b = pose.bend ?? 0, L = pose.lean + (cast.stoop ?? 0);
  if (b) { const SL = cast.P.shoulderY - (pose.seatY ?? cast.P.hipY), [sx, sy] = spinePt(b, SL, 1), qx = x, qy = y + SL; x = sx + qx * Math.cos(b) - qy * Math.sin(b); y = sy + qx * Math.sin(b) + qy * Math.cos(b); }
  return [pose.facing * (hip[0] + x * Math.cos(L) - y * Math.sin(L) + (pose.ox ?? 0) + (pose.hipX ?? 0)), -(hip[1] + x * Math.sin(L) + y * Math.cos(L)) * pose.sy]; };
/** where the rig puts a palm: figure-height units from the feet, x to screen right, y up (straps, sparks and items attach here) */
export function handPoint(cast: CastDef, pose: Pose2D, which: "near" | "far" = "near"): P2 {
  const P = cast.P, k = pose.bodyK ?? viewK(pose.view), ws = cast.ws ?? 1, shW = P.shoulderW * ws * (1 - 0.32 * k), near = which === "near", hip: P2 = [0, -(pose.seatY ?? P.hipY) + pose.hipDrop];
  const shY = -P.shoulderY + pose.hipDrop + 0.012 - (pose.sh?.[near ? 0 : 1] ?? 0), s: P2 = [near ? lerp(-shW, -0.55 * shW, k) - 0.004 : lerp(shW, 0.75 * shW, k) + 0.004, shY], ap = near ? pose.armNear : pose.armFar, out = near ? -1 : 1;
  const { j, e } = armIK(s, [s[0] + (k < 0.2 ? out : 1) * ap.hand[0], s[1] - ap.hand[1]], P.upperArm, P.foreArm, ap, k, out, k < 0.2 ? [out, 0.35] : ap.elbowFwd ? [1, 0.12] : [-1, 0.35]), a = Math.atan2(e[1] - j[1], e[0] - j[0]);
  if (STYLE.hands) { const Lr = pose.lean + (cast.stoop ?? 0) + (pose.bend ?? 0), q = ap.aim !== undefined ? handSide4(ap.shape, a + Lr, ap.aim - a - Lr, k < 0.2, near ? 1 : -1, false) : TURNS4.has(ap.shape) ? handSide4(ap.shape, a + Lr, ap.rot ?? 0, k < 0.2, near ? 1 : -1, false) : { a: a + Lr, s: 1 }, w = q.a - Lr, [u, v] = palmAt4(ap.shape), n = v * q.s; return toFigure(pose, cast, hip, e[0] + (Math.cos(w) * u - Math.sin(w) * n) * P.hand + Math.cos(a) * 0.008, e[1] + (Math.sin(w) * u + Math.cos(w) * n) * P.hand + Math.sin(a) * 0.008); }
  return toFigure(pose, cast, hip, e[0] + Math.cos(a) * P.hand * 0.5, e[1] + Math.sin(a) * P.hand * 0.5);
}
/** two bones whose elbow hangs toward `bias`. When the hand passes the line of the bias the elbow swings through the depth of the picture (both bones look shorter), so it never snaps from one side to the other */
const swing2 = (s: P2, tgt: P2, U: number, V: number, bias: P2) => { const r = ik2(s, tgt, U, V, bias), dx = r.e[0] - s[0], dy = r.e[1] - s[1], d = Math.hypot(dx, dy) || 1e-6, bl = Math.hypot(bias[0], bias[1]) || 1, q = Math.min(1, Math.abs((dx * bias[1] - dy * bias[0]) / (d * bl)) / 0.75), w = q * (2 - q), a = lerp((d * U) / (U + V), ((r.j[0] - s[0]) * dx + (r.j[1] - s[1]) * dy) / d, w), f: P2 = [s[0] + (dx / d) * a, s[1] + (dy / d) * a], z0 = clamp01(1 - d / (0.42 * (U + V))), z = z0 * z0 * (3 - 2 * z0) /* a hand close to its own shoulder: the elbow simply hangs down */; return { ...r, j: [0, 1].map((i) => lerp(f[i] + (r.j[i] - f[i]) * w, s[i] + (bias[i] / bl) * 0.92 * U, z)) as P2 }; };
/** bends an arm so that its palm lies on T (figure heights from the feet, x to screen right, y up). The elbow hangs toward `bias` and moves smoothly with T */
export function aimPalm(cast: CastDef, pose: Pose2D, which: "near" | "far", T: P2, bias: P2, max = 1.2): ArmPose {
  const P = cast.P, k = pose.bodyK ?? viewK(pose.view), ws = cast.ws ?? 1, shW = P.shoulderW * ws * (1 - 0.32 * k), near = which === "near", hip: P2 = [0, -(pose.seatY ?? P.hipY) + pose.hipDrop], out = near ? -1 : 1, ox = k < 0.2 ? out : 1, from = near ? pose.armNear : pose.armFar;
  const s: P2 = [near ? lerp(-shW, -0.55 * shW, k) - 0.004 : lerp(shW, 0.75 * shW, k) + 0.004, -P.shoulderY + pose.hipDrop + 0.012 - (pose.sh?.[near ? 0 : 1] ?? 0)], b = pose.bend ?? 0, L = pose.lean + (cast.stoop ?? 0);
  // back from the figure to the frame of the shoulders (the way toFigure came)
  const X = pose.facing * T[0] - hip[0] - (pose.ox ?? 0) - (pose.hipX ?? 0), Y = -T[1] / pose.sy - hip[1]; let x = X * Math.cos(L) + Y * Math.sin(L), y = -X * Math.sin(L) + Y * Math.cos(L);
  if (b) { const SL = P.shoulderY - (pose.seatY ?? P.hipY), [sx, sy] = spinePt(b, SL, 1), dx = x - sx, dy = y - sy; x = dx * Math.cos(b) + dy * Math.sin(b); y = -dx * Math.sin(b) + dy * Math.cos(b) - SL; }
  const G: P2 = [hip[0] + x, hip[1] + y], span = P.upperArm + P.foreArm; let W: P2 = [...G], len = 1, miss = 9, best: [P2, number] = [W, 1], step = 0.8;
  for (let i = 0; i < 40; i++) { const d = Math.hypot(W[0] - s[0], W[1] - s[1]) / span; len = Math.max(1, Math.min(max, d / 0.975)); const { j, e } = swing2(s, W, P.upperArm * len, P.foreArm * len, [ox * bias[0], bias[1]]), a = Math.atan2(e[1] - j[1], e[0] - j[0]), q = from.aim !== undefined ? handSide4(from.shape, a + L + b, from.aim - a - L - b, k < 0.2, near ? 1 : -1, false) : TURNS4.has(from.shape) ? handSide4(from.shape, a + L + b, from.rot ?? 0, k < 0.2, near ? 1 : -1, false) : { a: a + L + b, s: 1 }, w = q.a - L - b, [u, v] = STYLE.hands ? palmAt4(from.shape) : [0.5, 0], n = v * q.s, off = STYLE.hands ? 0.008 : 0;
    const E: P2 = [G[0] - (W[0] + (Math.cos(w) * u - Math.sin(w) * n) * P.hand + Math.cos(a) * off), G[1] - (W[1] + (Math.sin(w) * u + Math.cos(w) * n) * P.hand + Math.sin(a) * off)]; const off1 = Math.hypot(...E); if (off1 < miss) { miss = off1; best = [W, len]; } else step *= 0.7; if (off1 < 1e-4) break; W = [W[0] + E[0] * step, W[1] + E[1] * step]; } [W, len] = best;
  return { ...from, hand: [ox * (W[0] - s[0]), -(W[1] - s[1])], len, bias, elbow: undefined, short: undefined };
}
/** where the rig puts an elbow (same units as handPoint): contact checks for knocks and jabs */
export function elbowPoint(cast: CastDef, pose: Pose2D, which: "near" | "far" = "near"): P2 {
  const P = cast.P, k = pose.bodyK ?? viewK(pose.view), ws = cast.ws ?? 1, shW = P.shoulderW * ws * (1 - 0.32 * k), near = which === "near", hip: P2 = [0, -(pose.seatY ?? P.hipY) + pose.hipDrop];
  const s: P2 = [near ? lerp(-shW, -0.55 * shW, k) - 0.004 : lerp(shW, 0.75 * shW, k) + 0.004, -P.shoulderY + pose.hipDrop + 0.012 - (pose.sh?.[near ? 0 : 1] ?? 0)], ap = near ? pose.armNear : pose.armFar, out = near ? -1 : 1;
  const { j } = armIK(s, [s[0] + (k < 0.2 ? out : 1) * ap.hand[0], s[1] - ap.hand[1]], P.upperArm, P.foreArm, ap, k, out, k < 0.2 ? [out, 0.35] : ap.elbowFwd ? [1, 0.12] : [-1, 0.35]);
  return toFigure(pose, cast, hip, j[0], j[1]);
}
/** a hand that is at the face lies in front of it (whole arm), unless the pose says it is behind the head */
export const atFace = (cast: CastDef, pose: Pose2D, which: "near" | "far"): boolean => { const ap = which === "near" ? pose.armNear : pose.armFar; if (ap.over !== undefined || !STYLE.hands || pose.back) return !!ap.over;
  const P = cast.P, h = handPoint(cast, pose, which), L = (pose.lean + (cast.stoop ?? 0) + (pose.bend ?? 0)) * pose.facing, drop = pose.hipDrop + (pose.seatY !== undefined ? P.hipY - pose.seatY : 0); return Math.hypot((h[0] - Math.sin(L) * 0.35) / (P.headW / 2 + 0.035), (h[1] - (P.headTop + P.chin) / 2 + drop) / ((P.headTop - P.chin) / 2 + 0.035)) < 1; };
/** where the rig draws a worn part (visible middle of it): same units as handPoint. Callout pointers attach here, so they follow the prop */
export type BodyPart = "pack" | "shoe_near" | "shoe_far";
export function partPoint(cast: CastDef, pose: Pose2D, part: BodyPart): P2 {
  const P = cast.P, k = pose.bodyK ?? viewK(pose.view), ws = cast.ws ?? 1, shW = P.shoulderW * ws * (1 - 0.32 * k);
  if (part !== "pack") { const near = part === "shoe_near", lp = near ? pose.legNear : pose.legFar, hx = near ? lerp(-P.hipW, -0.012, k) : lerp(P.hipW, 0.02, k); return [pose.facing * (hx + lp.foot[0] + (k < 0.2 ? 0 : P.shoeL * 0.22) + (pose.ox ?? 0)), lp.foot[1] + P.shoeH * 0.62]; }
  const hip: P2 = [0, -(pose.seatY ?? P.hipY) + pose.hipDrop];
  return toFigure(pose, cast, hip, k < 0.2 ? -shW : -shW * 0.95 - 0.055 * k - 0.072, -P.shoulderY + pose.hipDrop - (pose.packDy ?? 0) + 0.145);
}
// ---------- fluid body (fluid3.ts): one curved back, soft limbs ----------
/** point of the bent spine, from the hip: u = 0 hips .. 1 shoulders (above 1 it goes on straight). y is up = negative */
const spinePt = (bend: number, L: number, u: number): P2 => { if (Math.abs(bend) < 1e-4) return [0, -L * u]; const q = Math.min(1, u), a = bend * q, R = L / bend, x = R * (1 - Math.cos(a)), y = -R * Math.sin(a), r = (u - q) * L; return [x + r * Math.sin(bend), y - r * Math.cos(bend)]; };
let LAYER: HTMLCanvasElement | null = null;
/** draws a torso straight on a side canvas, then lays it along the bent spine in thin rows: every garment bends without knowing it */
function bentLayer(c: CanvasRenderingContext2D, body: BodyCtx, f: (b: BodyCtx) => void, bend: number, L: number, shW: number, hem = 0) {
  const m = c.getTransform(), q = Math.max(0.2, Math.hypot(m.c, m.d)), H = body.H, hw = Math.max(0.3 * H, shW * 2.4), up = L * 1.32, dn = Math.max(0.05 * H, body.hemY - body.hip[1] + 0.09 * H), W = Math.ceil(2 * hw * q), HH = Math.ceil((up + dn) * q);
  if (!LAYER) LAYER = document.createElement("canvas"); if (LAYER.width < W) LAYER.width = W; if (LAYER.height < HH) LAYER.height = HH;
  const l = LAYER.getContext("2d")!; l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, LAYER.width, LAYER.height); l.save(); l.setTransform(q, 0, 0, q, hw * q, up * q); l.translate(0, -body.hip[1]); (l as { h25mir?: boolean }).h25mir = !!STYLE.hands && m.a * m.d - m.b * m.c < 0; f({ ...body, c: l }); l.restore();
  const N = Math.max(12, Math.ceil(HH / 5)), rh = HH / N, lap = Math.max(1.5, STYLE.hands ? (1.3 * hw * q * (Math.abs(bend) * (rh / q / L) + Math.abs(hem) * 0.2)) : 0); // rows from the hem up; each overlaps the one below, more so on a wide body that bends (no gaps at the edge)
  for (let i = N - 1; i >= 0; i--) { const y0 = i * rh, y1 = Math.min(HH, y0 + rh + lap), mid = (y0 + rh / 2) / q - up, u = -mid / L, [x, y] = spinePt(bend, L, u), a = bend * Math.max(0, Math.min(1, u));
    const s = u < 0 && hem ? Math.min(1, mid / (0.07 * H)) : 0, q2 = hem * s * s * (3 - 2 * s); // below the hips the cloth hangs down (hem = angle back to the vertical)
    c.save(); c.translate(u < 0 ? mid * Math.sin(q2) : x, body.hip[1] + (u < 0 ? mid * Math.cos(q2) : y)); if (a || q2) c.rotate(a - q2); c.drawImage(LAYER, 0, y0, W, y1 - y0, -hw, -rh / 2 / q, 2 * hw, (y1 - y0) / q); c.restore(); }
}
/** elbow and knee as one soft curve instead of a corner: `cap` = share of each bone that belongs to the bend */
const softLimb = (a: P2, j: P2, b: P2, cap: number) => fillet(a, j, b, 1e6, 14, cap);
const softJoint = (a: P2, j: P2, b: P2, cap: number): P2 => [j[0] + ((a[0] - j[0]) * cap + (b[0] - j[0]) * cap) / 4, j[1] + ((a[1] - j[1]) * cap + (b[1] - j[1]) * cap) / 4];

// ---------- full character ----------
export function drawCharacter(c: CanvasRenderingContext2D, cast: CastDef, pose: Pose2D) {
  const H = FIG_PX * cast.scale, P = cast.P, k = pose.bodyK ?? viewK(pose.view), lw = Math.max(3, 0.0066 * FIG_PX * (0.9 + 0.1 * cast.scale)) * (STYLE.polish ? 1.15 : 1);
  const SK = cast.skin ?? SKIN, ws = cast.ws ?? 1;
  c.save();
  c.translate(canvasOf(cast).w / 2, canvasOf(cast).foot);
  c.scale(pose.facing, 1); if (pose.ox) c.translate(pose.ox * H, 0);
  const sx = 1 / Math.sqrt(pose.sy); c.scale(sx, pose.sy); // volume-preserving squash/stretch about the feet
  const Y = (v: number) => -v * H;
  const hipX = (pose.hipX ?? 0) * H, hipY = Y(pose.seatY ?? P.hipY) + pose.hipDrop * H;
  const hip: P2 = [0, hipY]; // upper-body frame; hipX moves that whole frame over the planted feet
  // hips in view
  const hipNear = lerp(-P.hipW, -0.012, k) * H, hipFar = lerp(P.hipW, 0.02, k) * H;
  const legPts = (lp: LegPose, hx: number) => {
    const p0: P2 = [hx + hipX, hipY], front = k < 0.2, wl = front ? lp.wall ?? 0 : 0;
    // front view: forward/back foot travel is depth, not screen x -> feet stay under the hips (straight legs, no () bowing)
    const ank: P2 = [hx + (front ? lp.foot[0] * 0.25 : lp.foot[0]) * H, Y(lp.foot[1] + P.shoeH * 0.62)];
    if (wl > 0) { ank[0] = lerp(ank[0], Math.sign(hx || 1) * (lp.foot[0] - P.shoeH * 0.62) * H, wl); ank[1] = lerp(ank[1], Y(lp.foot[1]), wl); }
    const bias: P2 = front ? [Math.sign(hx || 1), 0] : [1, -0.25]; // knees forward in profile
    const r = ik2(p0, ank, P.thigh * H, P.shin * H, bias);
    if (front) { // standing straight; only a deep crouch opens the knees a little
      const open = lerp(clamp01((0.93 - r.reach) / 0.2) * 0.6, 1, wl), mid: P2 = [(p0[0] + r.e[0]) / 2, (p0[1] + r.e[1]) / 2];
      return { p0, j: [lerp(mid[0], r.j[0], open), lerp(mid[1], r.j[1], open)] as P2, e: r.e };
    }
    // profile / 3-4: a leg that nearly reaches is drawn STRAIGHT (heel contact, passing, standing): no permanent bent-knee
    // squat from the 98.5 % IK clamp. Bends blend in only when the hip really drops (down position, crouch, landing).
    const L = (P.thigh + P.shin) * H, dx = ank[0] - p0[0], dy = ank[1] - p0[1], d0 = Math.hypot(dx, dy) || 1, st = smoothFlush((d0 / L - 0.9) / 0.055);
    if (st <= 0) return { p0, j: r.j, e: r.e };
    const dl = Math.min(d0, L * 0.999), eS: P2 = [p0[0] + dx / d0 * dl, p0[1] + dy / d0 * dl], fT = P.thigh / (P.thigh + P.shin), jS: P2 = [p0[0] + (eS[0] - p0[0]) * fT + 0.004 * H, p0[1] + (eS[1] - p0[1]) * fT];
    return { p0, j: [lerp(r.j[0], jS[0], st), lerp(r.j[1], jS[1], st)] as P2, e: [lerp(r.e[0], eS[0], st), lerp(r.e[1], eS[1], st)] as P2 };
  };
  const drawShoe: CastDef["drawShoe"] = pose.socks ? (cc, x, y, L, h, _k, w, _p, pitch) => drawSock(cc, x, y, L, h, w, pitch, pose.socks) : cast.drawShoe;
  const drawLeg = (lp: LegPose, hx: number) => {
    const { p0, j, e } = legPts(lp, hx);
    const L = P.shoeL * H * lerp(0.8, 1, k), h = P.shoeH * H, wl = k < 0.2 ? lp.wall ?? 0 : 0;
    const fl = !!STYLE.fluid, leg = fl ? softLimb(p0, j, e, 0.5) : fillet(p0, j, e, P.limbW * H * 0.9), lW = P.limbW * H * ws, cutLeg = !!cast.pants.trim && e[1] - j[1] > 0.7 * Math.hypot(e[0] - j[0], e[1] - j[1]);
    if (cutLeg) { c.save(); c.beginPath(); c.rect(-9e3, -9e3, 18e3, 9e3 + Y(lp.foot[1]) - 0.25 * h); c.clip(); }
    if (cast.pants.shorts) { tube(c, leg, lW * 0.8, SK, lw); const sock = headOf([...leg].reverse(), P.shin * H * 0.42).reverse(); tube(c, sock, lW * 0.86, cast.pants.shorts, lw, "#D9DCE8", -1); const sho = headOf(leg, P.thigh * H * 1.04), run = (l: P2[]) => { c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }; // wide leg with a straight open hem
      c.save(); run(sho); ink(c, 0.01); c.lineCap = "butt"; c.lineJoin = "round"; run(sho); c.lineWidth = lW * 1.24 + 2 * lw; c.strokeStyle = INK; c.stroke(); const inn = headOf(leg, P.thigh * H * 1.04 - lw); run(inn); c.lineWidth = lW * 1.24; c.strokeStyle = cast.pants.fill; c.stroke(); run(inn.map(([x, y]) => [x - lW * 0.3, y] as P2)); c.lineWidth = lW * 0.5; c.strokeStyle = cast.pants.fold; c.stroke(); c.restore(); c.beginPath(); c.arc(sho[0][0], sho[0][1], lW * 0.62, 0, 7); c.fillStyle = cast.pants.fill; c.fill(); }
    else (fl ? taperTube : tube)(c, leg, lW, cast.pants.fill, lw, cast.pants.fold, -1);
    if (cast.pants.side) limbStripe(c, cast.pants.shorts ? headOf(leg, P.thigh * H * 0.98) : leg, (k < 0.2 ? (hx < 0 ? 0.3 : -0.3) : 0.02) * lW, lW * 0.15, cast.pants.side);
    if (cast.pants.cuff) { const dx = e[0] - j[0], dy = e[1] - j[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, cx = e[0] - ux * 0.012 * H, cy = e[1] - uy * 0.012 * H, w2 = P.limbW * H * ws;
      c.beginPath(); c.moveTo(cx - uy * w2 * 0.55, cy + ux * w2 * 0.55); c.lineTo(cx + uy * w2 * 0.55, cy - ux * w2 * 0.55); ink(c, 0.013 * H + 2 * lw); c.beginPath(); c.moveTo(cx - uy * w2 * 0.5, cy + ux * w2 * 0.5); c.lineTo(cx + uy * w2 * 0.5, cy - ux * w2 * 0.5); ink(c, 0.013 * H, cast.pants.cuff); }
    if (STYLE.polish) crease(c, p0, fl ? softJoint(p0, j, e, 0.5) : j, e, P.limbW * H * ws, lw);
    cast.pants.motif?.(c, leg, lW, lw, lp === pose.legNear ? 1 : 2);
    if (cast.pants.hole && lp === pose.legNear) { const q = fl ? softJoint(p0, j, e, 0.5) : j, an = Math.atan2(e[1] - p0[1], e[0] - p0[0]) - Math.PI / 2, u = lW * 0.5; c.save(); c.translate(q[0] + 0.1 * lW, q[1] + 0.1 * lW); c.rotate(an); c.beginPath(); for (let i = 0; i <= 14; i++) { const w = (i / 14) * 6.283, rr = i % 2 ? 0.74 : 1.02; c.lineTo(Math.cos(w) * u * 0.74 * rr, Math.sin(w) * u * 1.0 * rr); } c.closePath(); c.fillStyle = SK; c.fill(); ink(c, lw * 0.8); for (const s of [-0.34, 0, 0.32]) { c.beginPath(); c.moveTo(-u * 0.3, s * u + u * 0.1); c.lineTo(u * 0.28, s * u - u * 0.06); ink(c, lw * 0.75, cast.pants.hole); } c.restore(); }
    if (cutLeg) c.restore();
    if (wl > 0) { const sd = hx < 0 ? -1 : 1; c.save(); c.translate(lerp(e[0], sd * lp.foot[0] * H, wl), Y(lp.foot[1])); c.scale(sd, 1); drawShoe(c, 0, 0, L, h, k, lw, pose, lerp(lp.pitch ?? 0, Math.PI / 2, wl)); c.restore(); }
    else if (k < 0.2) { c.save(); c.translate(e[0], Y(lp.foot[1])); c.scale(hx < 0 ? -1 : 1, 1); drawShoe(c, 0, 0, L, h, k, lw, pose, lp.pitch ?? 0); c.restore(); } // front: feet splay outward
    else drawShoe(c, e[0], Y(lp.foot[1]), L, h, k, lw, pose, lp.pitch ?? 0);
  };
  // upper body frame (lean about the hip)
  const shY = Y(P.shoulderY) + (hipY - Y(pose.seatY ?? P.hipY)), shW = P.shoulderW * H * ws * (1 - 0.32 * k);
  const neck: P2 = [0.02 * H * k, shY - 0.01 * H];
  const hemY = Y(cast.hemY) + (hipY - Y(pose.seatY ?? P.hipY));
  const body: BodyCtx = { c, H, k, lw, P, pose, sh: [0, shY], hip, neck, shW, hipW: P.hipW * H * ws, hemY, ws, skin: SK };
  // seated front view: shoulder anchors sit a touch lower and narrower so the sleeve caps never hunch up toward the chin
  const seatFront = k < 0.2 && pose.seatY !== undefined, shDy = (seatFront ? 0.026 : 0.012) * H, shIn = seatFront ? 0.008 * H : 0;
  const shNear: P2 = [lerp(-shW, -0.55 * shW, k) - 0.004 * H + shIn, shY + shDy - (pose.sh?.[0] ?? 0) * H], shFar: P2 = [lerp(shW, 0.75 * shW, k) + 0.004 * H - shIn, shY + shDy - (pose.sh?.[1] ?? 0) * H];
  // spine curve: where the shoulders end up when the back bends (origin = hip, angle grows from the hips up)
  const bend = pose.bend ?? 0, SL = hipY - shY, chestAt = spinePt(bend, SL, 1), toChest = () => { if (!bend) return; c.translate(chestAt[0], hipY + chestAt[1]); c.rotate(bend); c.translate(0, -shY); };
  const torsoLayer = (f: (b: BodyCtx) => void) => { if (!bend) f(body); else bentLayer(c, body, f, bend, SL, shW, pose.hem); };
  const armPts = (ap: ArmPose, s: P2, outward: number) => {
    const fx = k < 0.2 ? outward : 1; // front view: +x means outward for each arm
    let tgt: P2 = [s[0] + fx * ap.hand[0] * H, s[1] - ap.hand[1] * H];
    if (ap.shape === "relaxed" && ap.hand[1] < -0.19) { // hanging arm: nearly straight for every build (no flared "()" elbows)
      const dx = tgt[0] - s[0], dy = tgt[1] - s[1], d = Math.hypot(dx, dy) || 1, want = Math.max(d, (0.965 - 0.075 * (ap.soft ?? 0)) * (P.upperArm + P.foreArm) * H); tgt = [s[0] + (dx / d) * want, s[1] + (dy / d) * want]; }
    // front view: elbows always bend OUTWARD ("<  >"), never pinch in against the ribs. elbowDown = forearm reaching forward onto a
    // bench/table: the arm is foreshortened toward the camera (shorter bones), elbow out and a little down, forearm angling back in
    const fs = k < 0.2 ? (ap.short !== undefined ? 1 - 0.2 * ap.short : ap.elbowDown ? 0.8 : 1) : 1;
    const bias: P2 = k < 0.2 ? (ap.elbowDown ? [outward, 0.3] : [outward, 0.35]) : ap.elbowFwd ? [1, 0.12] : [-1, 0.35];
    const { j, e } = armIK(s, tgt, P.upperArm * H * fs, P.foreArm * H * fs, ap, k, outward, bias);
    return { s, j, e, ang: Math.atan2(e[1] - j[1], e[0] - j[0]) };
  };
  const drawArm = (ap0: ArmPose, s: P2, outward: number, isNear: boolean) => {
    const loopOn = isNear && pose.tapeLoop !== undefined;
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
    if (ap.none) return;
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
    const HK = STYLE.hands ? palmAt4("grip_prop")[0] : 0.45; // where a held thing sits in the hand
    const pp = (side: "pre" | "post") => {
      if (!(dr < 0 && pr)) return;
      const cr = pr.kind === "basketball" ? clamp01(ap.cradle ?? 0) : 0, cu = pr.kind === "basketball" ? clamp01(pr.catchU ?? 0) : 0;
      const bR = BALL_R * H, up = bR * 0.97; // ball rests on the palm: centre one radius above it
      let px = lerp(hp[0] + Math.cos(ang) * P.hand * H * HK, hp[0] - bR * 0.25, cr), py = lerp(hp[1] + Math.sin(ang) * P.hand * H * HK, hp[1] - bR * 1.14, cr) + (pr.kind === "basketball" ? -up * (1 - cr) : 0);
      const tf = pr.kind === "basketball" ? clamp01(pr.toFar ?? 0) : 0;
      if (tf > 0 && isNear) { const f = armPts(pose.armFar, shFar, 1); px = lerp(px, f.e[0] + Math.cos(f.ang) * P.hand * H * HK, tf); py = lerp(py, f.e[1] + Math.sin(f.ang) * P.hand * H * HK - up, tf); }
      if (cu > 0) { px = lerp(px, hp[0] + bR * 0.12, cu); py = lerp(py, hp[1] + bR * 0.95, cu); } // catch: the palm on top draws the ball up into the hold
      if (isNear && TWO_HAND3.has(pr.kind)) { const f = armPts(pose.armFar, shFar, 1); drawProp(c, { ...pr, flip: pose.facing < 0, far: [(f.e[0] + Math.cos(f.ang) * P.hand * H * HK - px) / H, (f.e[1] + Math.sin(f.ang) * P.hand * H * HK - py) / H] }, px, py, H, lw, pose.t, side, ang); return; }
      if (pr.kind !== "wrench" || side !== "post") { drawProp(c, STYLE.hands && (isNear || k < 0.2) && OVER3.has(pr.kind) ? { ...pr, bare: true } : pr, px, py, H, lw, pose.t, side, ang); return; }
      // wrench: the open jaw is cut as a real U slot (no pale filler dot on the tip) and inked along the bite
      const L = 0.2 * H, w = 0.022 * H, rot = pr.rot ?? -1.2, x0 = L * 0.7 + w * 0.45, sw = w * 0.32;
      const slot = (cc: CanvasRenderingContext2D) => { cc.moveTo(x0 + w * 3, -sw); cc.lineTo(x0 + sw, -sw); cc.arc(x0 + sw, 0, sw, -Math.PI / 2, Math.PI / 2, true); cc.lineTo(x0 + w * 3, sw); };
      c.save(); c.beginPath(); c.rect(px - 2 * L, py - 2 * L, 4 * L, 4 * L); c.translate(px, py); c.rotate(rot); slot(c); c.closePath();
      c.rotate(-rot); c.translate(-px, -py); c.clip("evenodd"); drawProp(c, pr, px, py, H, lw, pose.t, side, ang); c.restore();
      c.save(); c.translate(px, py); c.rotate(rot); c.beginPath(); c.moveTo(L * 0.7 + w * 1.62, -sw); c.lineTo(x0 + sw, -sw); c.arc(x0 + sw, 0, sw, -Math.PI / 2, Math.PI / 2, true); c.lineTo(L * 0.7 + w * 1.62, sw); ink(c, lw * 0.7); c.restore();
    };
    pp("pre"); if (loopOn) drawTapeLoop(c, "back", j, H, lw, pose.tapeLoop);
    if (pose.only === "hands") { if (!LIES_OVER4.has(ap.shape)) return; const Lr = pose.lean + (cast.stoop ?? 0) + (pose.bend ?? 0), q = handSide4(ap.shape, ang + Lr, ap.aim !== undefined ? ap.aim - ang - Lr : ap.rot ?? 0, k < 0.2, isNear ? 1 : -1, e[0] < neck[0]); drawHand(c, e[0] + Math.cos(ang) * 0.008 * H, e[1] + Math.sin(ang) * 0.008 * H, q.a - Lr, P.hand * H, ap.shape, lw * 0.9, hand, q.s); return; }
    const cradled = pr?.kind === "basketball" && (ap.cradle ?? 0) >= 0.5; // hug: ball first, then the forearm wraps across its lower half
    if (cradled) pp("post");
    const aw = P.armW * H * ws, fl = !!STYLE.fluid, grow = CARD?.reach ? ap.grow ?? 0 : 0, HS = P.hand * H * (1 + grow), path = fl ? softLimb(s, j, e, 0.62) : fillet(s, j, e, aw * 1.15); // rounded sleeve bend (fillet), never a sharp pipe corner
    if (cast.sleeve.short && STYLE.polish) { tube(c, path, aw * 0.86, SK, lw); shortSleeve(c, path, aw, P.upperArm * H * 0.66, lw, cast.sleeve.fill, cast.sleeve.fold); }
    else if (cast.sleeve.short) { tube(c, path, aw * 0.86, SK, lw); tube(c, headOf(path, P.upperArm * H * 0.55), aw * 1.08, cast.sleeve.fill, lw, cast.sleeve.fold, 1); }
    else if (grow) growTube(c, path, aw, grow, cast.sleeve.fill, lw, cast.sleeve.fold, 1);
    else (fl ? taperTube : tube)(c, path, aw, cast.sleeve.fill, lw, cast.sleeve.fold, 1);
    if (STYLE.polish && !cast.sleeve.short) crease(c, s, fl ? softJoint(s, j, e, 0.62) : j, e, aw, lw);
    cast.sleeve.motif?.(c, path, aw, lw, isNear ? 3 : 4);
    if (loopOn) drawTapeLoop(c, "front", j, H, lw, pose.tapeLoop);
    if (cast.sleeve.side) limbStripe(c, path, outward * (k < 0.2 ? -0.22 : 0.06) * aw, aw * 0.16, cast.sleeve.side);
    if (cast.sleeve.bands) { if (cast.sleeve.short) limbBands(c, headOf(path, P.upperArm * H * 0.62), aw * 0.5, cast.sleeve.bands, 0.34, 0.84, cast.sleeve.bandN ?? 2, aw * 0.2); else { c.save(); c.globalAlpha = 0.6; limbBands(c, path, aw * 0.47, cast.sleeve.bands, 0.12, 0.88, cast.sleeve.bandN ?? 6, aw * 0.17); c.restore(); } }
    if (cast.sleeve.cuff && !cast.sleeve.short) { const ux = Math.cos(ang), uy = Math.sin(ang), cx = e[0] - ux * 0.016 * H, cy = e[1] - uy * 0.016 * H, w2 = aw * 0.56;
      c.beginPath(); c.moveTo(cx - uy * w2, cy + ux * w2); c.lineTo(cx + uy * w2, cy - ux * w2); ink(c, 0.012 * H + 2 * lw); c.beginPath(); c.moveTo(cx - uy * w2 * 0.92, cy + ux * w2 * 0.92); c.lineTo(cx + uy * w2 * 0.92, cy - ux * w2 * 0.92); ink(c, 0.012 * H, cast.sleeve.cuff); }
    const hx = e[0] + Math.cos(ang) * 0.008 * H, hy = e[1] + Math.sin(ang) * 0.008 * H;
    if (ap.shape === "pocket") { // hand tucked into the jacket pocket: the cuff disappears under a pocket lip
      c.save(); c.translate(e[0], e[1] - 0.004 * H); c.beginPath(); c.roundRect(-aw * 0.95, -aw * 0.18, aw * 1.9, aw * 0.62, aw * 0.25); fillInk(c, cast.sleeve.fold, lw);
      c.beginPath(); c.moveTo(-aw * 0.7, aw * 0.02); c.lineTo(aw * 0.7, aw * 0.02); ink(c, lw * 0.6); c.restore();
      if (pr) pp("post"); return; }
    const gripUnder = pr?.kind === "wrench" && ap.shape === "grip_prop"; // tool shaft passes UNDER the curled fingers (fist wraps the handle)
    const seenBack = !!STYLE.hands && (isNear || k < 0.2), overIt = seenBack && !!pr && OVER3.has(pr.kind); // the palm of the near hand looks away from us: its fingers lie in front of the thing
    if (gripUnder || overIt) pp("post");
    if (ap.flat) { c.save(); c.translate(hx + outward * 0.024 * H, hy); c.scale(outward * 0.72, 1.06); drawHand(c, 0, 0, -Math.PI / 2, HS * 1.1, ap.shape, lw * 0.9, hand); c.restore(); }
    else if (STYLE.hands) { const Lr = pose.lean + (cast.stoop ?? 0) + (pose.bend ?? 0), both = pose.prop && !pose.prop.free && TWO_HAND3.has(pose.prop.kind), held = ap.shape === "fist" || ap.shape === "grip_prop", sh = held && (both || (!overIt && pr && WRAP3.has(pr.kind))) ? "palm" : held && overIt ? "wrap" : ap.shape === "grip_prop" && !pr ? "relaxed" /* nothing in it: an open hand */ : ap.shape;
      const up = sh === "fist" && Math.sin(ang + Lr + (ap.rot ?? 0)) < -0.3; // raised fists show their back
      const q = handSide4(sh, ang + Lr, (ap.aim !== undefined ? ap.aim - ang - Lr : ap.rot ?? 0) + (sh === "wave" ? -0.2 : 0), k < 0.2, isNear ? 1 : -1, e[0] < neck[0]); drawHand(c, hx, hy, q.a - Lr, HS, sh, lw * 0.9, hand, q.s, up || seenBack); }
    else drawHand(c, hx, hy, ang + (ap.rot ?? 0) + (ap.shape === "wave" ? -0.2 : 0), HS, ap.shape, lw * 0.9, hand);
    if (gripUnder || cradled || overIt) return;
    if (pr && pr.kind === "basketball" && ap.hand[1] > 0.1) late.push(() => pp("post")); // raised shot: ball stays in front of the head
    else pp("post");
  };
  const late: (() => void)[] = [], post: (() => void)[] = [];

  // ---- draw order: far leg, far arm (profile), back layers, near leg, torso, arms, head, props/fx ----
  const upper = () => { c.translate(hip[0] + hipX, hip[1]); c.rotate(pose.lean + (cast.stoop ?? 0)); c.translate(-hip[0], -hip[1]); };
  if (pose.only) { c.save(); upper(); toChest(); if (pose.only === "hands") drawArm(pose.armFar, shFar, 1, false); drawArm(pose.armNear, shNear, -1, true); c.restore(); c.restore(); return; }
  if (k >= 0.2) drawLeg(pose.legFar, hipFar);
  c.save(); upper();
  const farOver = atFace(cast, pose, "far"), nearOver = atFace(cast, pose, "near");
  if (k >= 0.2 && !(farOver && !pose.armsOver)) { c.save(); toChest(); drawArm(pose.armFar, shFar, 1, false); c.restore(); }
  const back = !!pose.back && k < 0.2;
  if (!back && cast.drawBack) torsoLayer(cast.drawBack);
  c.restore();
  if (k < 0.2) { drawLeg(pose.legFar, hipFar); drawLeg(pose.legNear, hipNear); } else drawLeg(pose.legNear, hipNear);
  c.save(); upper();
  if (back) { c.save(); toChest(); drawArm(pose.armFar, shFar, 1, false); drawArm(pose.armNear, shNear, -1, true); c.restore(); } else { torsoLayer(cast.drawTorso); if (CARD?.satin) { c.save(); toChest(); satin(c, shW, shY, hemY); c.restore(); } }
  toChest(); // from here on everything sits on the shoulders: neck, collar, arms, head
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
  if (back && bend && cast.drawTorsoBack) { c.restore(); c.save(); upper(); torsoLayer(cast.drawTorsoBack); toChest(); } else if (back) cast.drawTorsoBack?.(body); else cast.drawTorsoFront?.(body);
  if (back || pose.armsOver) { /* arms already behind the torso, or drawn after the head */ } else if (k < 0.2) { if (!farOver) drawArm(pose.armFar, shFar, 1, false); if (!nearOver) drawArm(pose.armNear, shNear, -1, true); } else if (!nearOver) drawArm(pose.armNear, shNear, -1, true);
  c.save(); c.translate(neck[0], neck[1]); c.rotate(pose.head.tilt); c.translate(-neck[0], -neck[1]);
  if (pose.headFlip) { c.translate(neck[0], 0); c.scale(-1, 1); c.translate(-neck[0], 0); } // mid-turn the head already looks to the new side
  c.translate(hc[0], hc[1]); if (pose.headSq) { c.translate(0, b * (1 - pose.headSq[1])); c.scale(pose.headSq[0], pose.headSq[1]); }
  const skin = skinFor(pose.face.blush, SK), shape = cast.shape ?? { n: 2.5, chin: 0.16 };
  const outline = (cc: CanvasRenderingContext2D) => headPath(cc, a, b, kh, shape.n, shape.chin);
  // ear anchor: front = both sides at the jaw hinge; turned = ON the back contour (half outside the silhouette),
  // at the hairline height, so it reads as an ear tucked behind the cheek line, never as a spot inside the face
  const earY = b * (kh < 0.2 ? 0.12 : 0.17), earR = a * (kh < 0.2 ? 0.15 : 0.14);
  const earCx = kh < 0.2 ? a * 0.98 : headBackX(a, b, kh, shape.n, shape.chin, earY) + earR * 0.25;
  const hctx: HeadCtx = { c, a, b, k: kh, lw, pose, skin, outline, ear: { x: earCx, y: earY, r: earR } };
  if (!back) cast.hairBack?.(hctx);
  // ears are drawn BEHIND the head fill: the face covers the inner half, the outer half is the visible ear shape
  const flush = clamp01((pose.face.blush - 0.55) / 0.45), earSkin = flush > 0 ? skinFor(0.62 + 0.38 * Math.min(1, flush * 1.6), SK) : skin; // ears warm up first
  const earShape = (x: number) => { c.beginPath(); c.ellipse(x, earY, earR, b * 0.2, 0, 0, 7); fillInk(c, earSkin, lw); };
  if (kh < 0.2) { earShape(-earCx); earShape(earCx); } else earShape(earCx);
  outline(c); fillInk(c, skin, lw * 1.05);
  if (back) { cast.headBack?.(hctx); c.restore(); for (const f of late) f(); c.restore(); for (const f of post) f(); c.restore(); return; }
  if (STYLE.crescent > 0) { // v2: soft cool crescent on the side away from the key (screen upper-left), re-inked edge
    c.save(); outline(c); c.clip(); const lx = -0.42 * a * pose.facing, gr = c.createRadialGradient(lx, -0.46 * b, a * 0.55, lx * 0.6, -0.3 * b, a * 1.9);
    gr.addColorStop(0, "rgba(0,0,0,0)"); if (STYLE.polish) { gr.addColorStop(0.6, STYLE.crescentColor + "00"); gr.addColorStop(0.66, STYLE.crescentColor + "B8"); } else gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, STYLE.crescentColor); c.globalAlpha = STYLE.crescent; c.fillStyle = gr;
    c.fillRect(-a * 1.3, -b * 1.3, a * 2.6, b * 2.6); c.restore(); outline(c); ink(c, lw * 1.05); }
  if (CARD) headRim(c, outline, a, b, pose.facing * (pose.headFlip ? -1 : 1), lw);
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
  if (CARD?.hairShadow) { hairCel(c, outline, a, b); outline(c); ink(c, lw * 1.05); }
  const flw = lw * (CARD?.bold ?? 1), g = CARD?.face ? faceGeo2(a, b, kh, cast.face, flw, pose.face.look[1] * 0.4) : faceGeo(a, b, kh, cast.face, flw); if (CARD?.bold) g.bold = CARD.bold; g.ear = [earCx, earY]; if (flush > 0) g.flushPaint = flushPaint; // eyelids get the same glow
  if (pose.headTint && pose.headTint.k > 0) { c.save(); outline(c); c.clip(); const gr = c.createLinearGradient(0, b, 0, -b); gr.addColorStop(0, pose.headTint.col); gr.addColorStop(1, pose.headTint.col + "88"); c.globalAlpha = clamp01(pose.headTint.k) * 0.72; c.fillStyle = gr; c.fillRect(-1.3 * a, -1.3 * b, 2.6 * a, 2.6 * b); c.restore(); outline(c); ink(c, lw * 1.05); }
  const edgeOn = !!CARD?.face && kh > 0.2; if (edgeOn) { c.save(); outline(c); c.clip(); } // round the edge of the head nothing sticks out
  drawFace(c, g, pose.face, cast.face); if (edgeOn) { c.restore(); outline(c); ink(c, lw * 1.05); } if (pose.face.fx) drawFaceFx(c, g, pose.face, flw, pose.t); if (pose.mark) drawStateMark(c, g, pose.mark);
  if (pose.hairUp) { c.save(); c.translate(0, -pose.hairUp * b); cast.hairFront(hctx); c.restore(); } else cast.hairFront(hctx);
  cast.headExtra?.(hctx);
  if (pose.onHead) { const m = pose.headFlip ? -1 : 1; c.save(); c.scale(m, 1); for (const q of pose.onHead) drawOnHead3(c, a, b, kh, { ...g.mouth, x: g.mouth.x * m }, q, lw, pose.t); c.restore(); } // a head that glances back is mirrored: what it holds stays on its side
  if (pose.coat) drawFoamHead(c, a, b, lw, pose.coat.k, pose.coat.drip);
  drawHeadFx(c, a, b, pose.face, lw, pose.t); if (pose.face.fx) drawHeadFx3(c, a, b, pose.face, lw, pose.t, pose.headFlip ? -pose.facing : pose.facing);
  c.restore();
  if (pose.coat) drawFoamBody(c, neck as P2, shNear, shFar, H, lw, pose.coat.k);
  if (pose.armsOver) { drawArm(pose.armFar, shFar, 1, false); drawArm(pose.armNear, shNear, -1, true); } else { if (nearOver) drawArm(pose.armNear, shNear, -1, true); if (farOver) drawArm(pose.armFar, shFar, 1, false); }
  for (const f of late) f();
  c.restore(); // lean
  for (const f of post) f();
  if (pose.prop?.free) drawProp(c, pose.prop, pose.prop.free[0] * H, Y(pose.prop.free[1]), H, lw, pose.t, "post", 0);
  c.restore();
}
export const groundTint = WORLD.cobble; // re-export convenience (shadow colour derivations)
