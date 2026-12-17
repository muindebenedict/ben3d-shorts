// Hybrid25D v1 family cast. One locked silhouette per character (hair + outfit never change between views).
// Flat fills + one cel fold band per garment, midnight-navy ink, noseless faces.
import { INK, SKIN, SON, MOTHER, FATHER } from "./palette";
import { BASE_PROP, Proportions } from "./metrics";
import { CastDef, BodyCtx, HeadCtx, ink, fillInk, P2, earX } from "./rig2d";
import { FaceSpec, FaceGeo } from "./face2d";
import { lerp } from "./motion";

type C2 = CanvasRenderingContext2D;
const P = (o: Partial<Proportions>): Proportions => ({ ...BASE_PROP, ...o });

// rounded trapezoid torso: shoulders (top) -> hem (bottom); front side bulges a little when turned
function torsoPath(c: C2, b: BodyCtx, topW: number, botW: number, flare = 0, bulge = 0.012) {
  const { H, k, sh, hemY } = b, y0 = sh[1] - 0.012 * H, r = 0.05 * H, fx = k * bulge * H;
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
const dot = (c: C2, x: number, y: number, r: number, col: string, lw: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); fillInk(c, col, lw); };

// ---------- shoes (profile drawn toward +dir; front view splays the feet outward) ----------
function sneaker(c: C2, x: number, y: number, L: number, h: number, k: number, lw: number, glow: number, pitch: number, dir: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(-pitch);
  const up = () => { c.beginPath(); c.moveTo(-0.34 * L, -0.3 * h); c.lineTo(-0.36 * L, -0.92 * h); c.quadraticCurveTo(-0.3 * L, -1.12 * h, -0.08 * L, -1.08 * h);
    c.quadraticCurveTo(0.12 * L, -0.98 * h, 0.22 * L, -0.78 * h); c.quadraticCurveTo(0.6 * L, -0.66 * h, 0.66 * L, -0.3 * h); c.closePath(); };
  up(); fillInk(c, SON.shoeUpper, lw);
  c.save(); up(); c.clip();
  c.fillStyle = SON.shoeSole; c.beginPath(); c.ellipse(0.62 * L, -0.3 * h, 0.3 * L, 0.42 * h, 0, 0, 7); c.fill(); // toe cap
  c.fillStyle = SON.shoeAccent; c.beginPath(); c.moveTo(-0.36 * L, -0.48 * h); c.quadraticCurveTo(0.05 * L, -0.42 * h, 0.4 * L, -0.62 * h); c.lineTo(0.42 * L, -0.5 * h); c.quadraticCurveTo(0.05 * L, -0.28 * h, -0.36 * L, -0.34 * h); c.fill(); // swoosh band
  c.fillStyle = SON.shoeAccent; c.fillRect(-0.4 * L, -1.2 * h, 0.5 * L, 0.18 * h); // collar
  c.restore();
  up(); ink(c, lw);
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo((0.02 + i * 0.09) * L, (-0.98 + i * 0.07) * h); c.lineTo((0.1 + i * 0.09) * L, (-0.88 + i * 0.07) * h); ink(c, lw * 0.75, SON.lace); }
  // side dial (story beats can light it up)
  const dr = 0.17 * h, dx = -0.12 * L, dy = -0.62 * h;
  if (glow > 0) { const g = c.createRadialGradient(dx, dy, 0, dx, dy, dr * 3); g.addColorStop(0, `rgba(120,255,240,${0.55 * glow})`); g.addColorStop(1, "rgba(120,255,240,0)"); c.fillStyle = g; c.beginPath(); c.arc(dx, dy, dr * 3, 0, 7); c.fill(); }
  c.beginPath(); c.arc(dx, dy, dr, 0, 7); fillInk(c, glow > 0 ? "#8FF7EC" : "#D9E4E8", lw * 0.6);
  c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + Math.cos(-1.2 + glow * 4) * dr * 0.75, dy + Math.sin(-1.2 + glow * 4) * dr * 0.75); ink(c, lw * 0.5);
  c.beginPath(); c.roundRect(-0.4 * L, -0.34 * h, 1.1 * L, 0.34 * h, 0.16 * h); fillInk(c, SON.shoeSole, lw); // thick sole
  c.beginPath(); c.moveTo(-0.36 * L, -0.12 * h); c.lineTo(0.66 * L, -0.12 * h); ink(c, lw * 0.45, "#C9D2D8");
  c.restore(); void k;
}
function flatShoe(c: C2, x: number, y: number, L: number, h: number, lw: number, col: string, pitch: number, dir: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(-pitch);
  c.beginPath(); c.moveTo(-0.3 * L, 0); c.lineTo(-0.32 * L, -0.85 * h); c.quadraticCurveTo(-0.05 * L, -1.05 * h, 0.15 * L, -0.75 * h); c.quadraticCurveTo(0.62 * L, -0.55 * h, 0.66 * L, -0.12 * h); c.quadraticCurveTo(0.66 * L, 0, 0.55 * L, 0); c.closePath();
  fillInk(c, col, lw);
  c.beginPath(); c.moveTo(-0.3 * L, -0.12 * h); c.lineTo(0.62 * L, -0.12 * h); ink(c, lw * 0.5, "#3A2218");
  c.restore();
}
function boot(c: C2, x: number, y: number, L: number, h: number, lw: number, pitch: number, dir: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(-pitch);
  c.beginPath(); c.moveTo(-0.34 * L, -0.25 * h); c.lineTo(-0.34 * L, -1.25 * h); c.quadraticCurveTo(-0.1 * L, -1.35 * h, 0.14 * L, -1.22 * h); c.lineTo(0.2 * L, -0.8 * h); c.quadraticCurveTo(0.62 * L, -0.72 * h, 0.66 * L, -0.25 * h); c.closePath();
  fillInk(c, FATHER.boot, lw);
  c.save(); c.clip(); c.fillStyle = "#6E4A30"; c.beginPath(); c.ellipse(0.5 * L, -0.4 * h, 0.22 * L, 0.3 * h, 0, 0, 7); c.fill(); c.restore();
  c.beginPath(); c.moveTo(-0.34 * L, -0.25 * h); c.lineTo(-0.34 * L, -1.25 * h); c.quadraticCurveTo(-0.1 * L, -1.35 * h, 0.14 * L, -1.22 * h); c.lineTo(0.2 * L, -0.8 * h); c.quadraticCurveTo(0.62 * L, -0.72 * h, 0.66 * L, -0.25 * h); ink(c, lw);
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.02 * L + i * 0.06 * L, (-1.12 + i * 0.13) * h); c.lineTo(0.12 * L + i * 0.06 * L, (-1.02 + i * 0.13) * h); ink(c, lw * 0.55, "#D9B98A"); }
  c.beginPath(); c.roundRect(-0.38 * L, -0.27 * h, 1.08 * L, 0.27 * h, 0.08 * h); fillInk(c, FATHER.bootSole, lw);
  c.restore();
}

// ---------- SON ----------
const sonFace: FaceSpec = { iris: SON.iris, irisGlow: SON.irisGlow, browColor: SON.hair, browW: 0.085, eyeY: 0.1, mouthY: 0.5, eyeSep: 0.38, eyeR: 0.2 };
const sonHairPath = (h: HeadCtx) => {
  const { c, a, b, k, pose } = h, sw = pose.follow.hair, sh = -0.08 * a * k;
  // spiky outer contour from the back (left) over the top to the front temple; tips get follow-through sway
  const tips: [number, number, number][] = [[178, 1.12, 0], [158, 1.27, 0.4], [136, 1.2, 0.7], [116, 1.32, 1], [94, 1.26, 1], [72, 1.33, 0.9], [50, 1.22, 0.7], [28, 1.18, 0.4], [10, 1.08, 0.2]];
  const vals: [number, number][] = [[168, 1.05], [146, 1.07], [126, 1.08], [105, 1.1], [83, 1.1], [61, 1.09], [39, 1.06], [19, 1.04]];
  const pt = (deg: number, r: number, sway = 0): P2 => { const th = (deg * Math.PI) / 180; return [a * r * Math.cos(th) + sh + sway * sw * 0.14 * a + (deg < 90 ? k * 0.05 * a * (r - 1) * 6 : 0), -b * r * Math.sin(th) * 0.97]; };
  c.beginPath(); const s0 = pt(195, 1.02); c.moveTo(s0[0], s0[1] + 0.1 * b);
  let prev = pt(tips[0][0], tips[0][1], tips[0][2]); c.lineTo(prev[0], prev[1]);
  for (let i = 0; i < vals.length; i++) { const v = pt(vals[i][0], vals[i][1]), tp = pt(tips[i + 1][0], tips[i + 1][1], tips[i + 1][2]);
    c.quadraticCurveTo((prev[0] + v[0]) / 2 + (v[0] - prev[0]) * 0.1, (prev[1] + v[1]) / 2 + 0.03 * b, v[0], v[1]); c.quadraticCurveTo((v[0] + tp[0]) / 2, (v[1] + tp[1]) / 2 - 0.05 * b, tp[0], tp[1]); prev = tp; }
  // front temple, then the fringe: pointed locks swept toward the facing side across the forehead
  const ft = 0.06 * a * k;
  c.lineTo(a * 1.0 + sh, -0.12 * b);
  c.quadraticCurveTo(a * 0.86 + ft, -0.3 * b, a * 0.72 + ft, -0.18 * b);   // lock 1 tip
  c.quadraticCurveTo(a * 0.62 + ft, -0.42 * b, a * 0.42 + ft, -0.46 * b);
  c.quadraticCurveTo(a * 0.32 + ft, -0.3 * b, a * 0.12 + ft, -0.22 * b);   // lock 2 tip (longest)
  c.quadraticCurveTo(a * 0.02 + ft, -0.5 * b, -a * 0.22 + ft, -0.52 * b);
  c.quadraticCurveTo(-a * 0.32, -0.34 * b, -a * 0.5, -0.3 * b);           // lock 3 tip
  c.quadraticCurveTo(-a * 0.62, -0.48 * b, -a * 0.86 + sh, -0.4 * b);
  c.quadraticCurveTo(-a * 0.98 + sh, -0.15 * b, -a * 0.98 + sh, 0.06 * b);
  c.closePath();
};
export const SON_CAST: CastDef = {
  id: "son", name: "The Son", scale: 0.9, face: sonFace, hemY: 0.335,
  P: P({ headTop: 1.0, chin: 0.62, headW: 0.4, shoulderY: 0.585, shoulderW: 0.13, hipY: 0.36, hipW: 0.058, thigh: 0.161, shin: 0.161, upperArm: 0.125, foreArm: 0.118, hand: 0.058, limbW: 0.08, armW: 0.074, shoeL: 0.155, shoeH: 0.072 }),
  sleeve: { fill: SON.hoodie, fold: SON.hoodieFold, cuff: SON.hoodieFold }, pants: { fill: SON.pants, fold: SON.pantsFold, cuff: "#3A4760" },
  shape: { n: 2.6, chin: 0.2 },
  drawBack: (b) => { const { c, H, k, sh, lw } = b; if (k > 0.7) return; c.beginPath(); c.ellipse(-0.035 * H * (0.4 + k), sh[1] - 0.012 * H, 0.105 * H, 0.05 * H, 0, Math.PI, 0); c.closePath(); fillInk(c, SON.hoodieFold, lw); },
  drawTorso: (b) => {
    const { c, H, k, lw, hemY } = b; const botW = 0.13 * H * (1 - 0.25 * k);
    torsoPath(c, b, b.shW * 1.1, botW, 0, 0.02); fillInk(c, SON.hoodie, lw);
    c.save(); torsoPath(c, b, b.shW * 1.1, botW, 0, 0.02); c.clip();
    foldBand(c, b, SON.hoodieFold, 0.18 + 0.12 * k);
    c.fillStyle = SON.hoodieFold; c.fillRect(-0.3 * H, hemY - 0.024 * H, 0.6 * H, 0.04 * H);            // ribbed hem
    c.beginPath(); c.moveTo(-0.3 * H, hemY - 0.024 * H); c.lineTo(0.3 * H, hemY - 0.024 * H); ink(c, lw * 0.6);
    c.fillStyle = SON.hoodieLight; c.globalAlpha = 0.5; c.fillRect(b.shW * (0.55 - 0.3 * k), b.sh[1], 0.025 * H, hemY - b.sh[1] - 0.04 * H); c.globalAlpha = 1; // lit crease
    c.restore();
    torsoPath(c, b, b.shW * 1.1, botW, 0, 0.02); ink(c, lw);
    // kangaroo pocket
    const px = 0.035 * H * k, py0 = hemY - 0.115 * H, py1 = hemY - 0.03 * H, pw0 = 0.075 * H * (1 - 0.3 * k), pw1 = 0.1 * H * (1 - 0.3 * k);
    c.beginPath(); c.moveTo(px - pw0, py0); c.lineTo(px + pw0, py0); c.lineTo(px + pw1, py1); c.lineTo(px - pw1, py1); c.closePath(); fillInk(c, SON.hoodie, lw * 0.8);
    c.beginPath(); c.moveTo(px - pw0, py0); c.quadraticCurveTo(px - pw1 * 1.05, (py0 + py1) / 2, px - pw1, py1 - 0.01 * H); c.moveTo(px + pw0, py0); c.quadraticCurveTo(px + pw1 * 1.05, (py0 + py1) / 2, px + pw1, py1 - 0.01 * H); ink(c, lw * 0.6);
  },
  drawTorsoFront: (b) => { // hood collar + drawstrings (follow-through swing)
    const { c, H, k, lw, neck, pose } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.008 * H;
    c.beginPath(); c.moveTo(cx - 0.075 * H * (1 - 0.3 * k), y - 0.01 * H); c.quadraticCurveTo(cx, y + 0.07 * H, cx + 0.075 * H * (1 - 0.2 * k), y - 0.01 * H); c.quadraticCurveTo(cx, y + 0.025 * H, cx - 0.075 * H * (1 - 0.3 * k), y - 0.01 * H); c.closePath(); fillInk(c, SON.hoodieFold, lw * 0.9);
    const sw = pose.follow.tail * 0.05 * H;
    for (const s of [-1, 1]) { if (k > 0.8 && s < 0) continue; const x0 = cx + s * 0.025 * H * (1 - 0.4 * k), y0 = y + 0.035 * H, x1 = x0 + sw + s * 0.004 * H, y1 = y0 + 0.085 * H;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sw * 0.3, (y0 + y1) / 2, x1, y1); ink(c, 0.009 * H + 2 * lw * 0.6); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sw * 0.3, (y0 + y1) / 2, x1, y1); ink(c, 0.009 * H, SON.string);
      c.beginPath(); c.roundRect(x1 - 0.008 * H, y1 - 0.004 * H, 0.016 * H, 0.022 * H, 0.005 * H); fillInk(c, "#DCE7E4", lw * 0.6); }
  },
  drawShoe: (c, x, y, L, h, k, lw, pose, pitch) => sneaker(c, x, y, L, h, k, lw, pose.sneakerGlow ?? 0, pitch, 1),
  hairFront: (h) => {
    const { c, a, b, lw } = h; sonHairPath(h); c.fillStyle = SON.hair; c.fill();
    c.save(); sonHairPath(h); c.clip(); c.beginPath(); c.moveTo(-0.75 * a, -0.82 * b); c.quadraticCurveTo(0, -1.12 * b, 0.62 * a, -0.84 * b); ink(c, 0.1 * a, SON.hairBand); // slate band
    c.restore();
    sonHairPath(h); ink(c, lw * 1.05);
  },
};

// ---------- MOTHER ----------
const motherFace: FaceSpec = { iris: MOTHER.iris, lashes: true, cheeks: "#F0A7A0", browColor: MOTHER.hairFold, browW: 0.065, eyeY: 0.14, mouthY: 0.55, eyeSep: 0.37, eyeR: 0.185 };
const motherHair = (h: HeadCtx) => {
  const { c, a, b, k } = h, sh = -0.06 * a * k;
  c.beginPath();
  c.moveTo(-1.02 * a + sh, 0.42 * b);
  c.quadraticCurveTo(-1.18 * a + sh, 0.15 * b, -1.08 * a + sh, -0.15 * b);
  c.quadraticCurveTo(-1.22 * a + sh, -0.55 * b, -0.9 * a + sh, -0.82 * b);
  c.quadraticCurveTo(-0.55 * a + sh, -1.2 * b, 0.05 * a + sh, -1.14 * b);
  c.quadraticCurveTo(0.75 * a, -1.12 * b, 1.02 * a, -0.62 * b);
  c.quadraticCurveTo(1.2 * a, -0.25 * b, 1.06 * a, 0.08 * b);
  c.quadraticCurveTo(1.15 * a, 0.3 * b, 0.98 * a, 0.42 * b);
  c.quadraticCurveTo(0.86 * a, 0.25 * b, 0.9 * a, 0.05 * b);              // wavy lock framing the face (front side)
  c.quadraticCurveTo(0.95 * a, -0.25 * b, 0.62 * a, -0.42 * b);
  c.quadraticCurveTo(0.25 * a + 0.1 * a * k, -0.68 * b, -0.18 * a, -0.62 * b); // side-swept wave across the forehead
  c.quadraticCurveTo(-0.55 * a, -0.55 * b, -0.8 * a, -0.25 * b);
  c.quadraticCurveTo(-0.92 * a, 0.05 * b, -0.82 * a, 0.3 * b);
  c.quadraticCurveTo(-0.9 * a, 0.42 * b, -1.02 * a + sh, 0.42 * b);
  c.closePath();
};
export const MOTHER_CAST: CastDef = {
  id: "mother", name: "The Mother", scale: 1.0, face: motherFace, hemY: 0.235,
  P: P({ headTop: 1.0, chin: 0.65, headW: 0.34, shoulderY: 0.61, shoulderW: 0.12, hipY: 0.37, hipW: 0.052, thigh: 0.176, shin: 0.174, upperArm: 0.13, foreArm: 0.122, hand: 0.05, limbW: 0.062, armW: 0.064, shoeL: 0.1, shoeH: 0.04 }),
  sleeve: { fill: MOTHER.coat, fold: MOTHER.coatFold, cuff: MOTHER.coatFold }, pants: { fill: MOTHER.pants, fold: MOTHER.pantsFold },
  shape: { n: 2.3, chin: 0.18 },
  hairBack: (h) => {
    const { c, a, b, k, lw } = h, bx = -0.1 * a - 0.32 * a * k;
    c.beginPath(); c.ellipse(-0.04 * a * k, 0.05 * b, a * 1.08, b * 0.62, 0, 0, 7); fillInk(c, MOTHER.hairFold, lw);
    c.beginPath(); c.arc(bx, -1.12 * b, 0.36 * a, 0, 7); fillInk(c, MOTHER.hair, lw);                 // high bun
    c.beginPath(); c.arc(bx - 0.08 * a, -1.16 * b, 0.2 * a, 3.4, 5.4); ink(c, lw * 0.6, MOTHER.hairFold);
  },
  hairFront: (h) => {
    const { c, a, b, k, lw, pose } = h, bx = -0.1 * a - 0.32 * a * k;
    motherHair(h); c.fillStyle = MOTHER.hair; c.fill();
    c.save(); motherHair(h); c.clip(); c.beginPath(); c.moveTo(-0.85 * a, -0.6 * b); c.quadraticCurveTo(-0.2 * a, -1.05 * b, 0.6 * a, -0.85 * b); ink(c, 0.09 * a, "#8A5A42");
    c.beginPath(); c.moveTo(0.6 * a, -0.4 * b); c.quadraticCurveTo(0.95 * a, -0.2 * b, 0.9 * a, 0.2 * b); ink(c, lw * 0.6, MOTHER.hairFold); c.restore();
    motherHair(h); ink(c, lw * 1.05);
    // ribbon bow at the bun base (follow-through on the tails)
    const rx = bx + 0.05 * a, ry = -0.82 * b, sw = pose.follow.tail * 0.12 * a;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx + s * 0.28 * a, ry - 0.2 * b, rx + s * 0.3 * a, ry + 0.02 * b); c.closePath(); fillInk(c, MOTHER.ribbon, lw * 0.8); }
    c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx - 0.05 * a + sw, ry + 0.2 * b, rx - 0.12 * a + sw, ry + 0.34 * b); ink(c, 0.06 * a + 2 * lw * 0.8); c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx - 0.05 * a + sw, ry + 0.2 * b, rx - 0.12 * a + sw, ry + 0.34 * b); ink(c, 0.06 * a, MOTHER.ribbon);
    c.beginPath(); c.arc(rx, ry, 0.07 * a, 0, 7); fillInk(c, MOTHER.ribbon, lw * 0.8);
    // two coral clips above the back temple
    for (const [cx, cy, r] of [[-0.78, -0.36, -1.0], [-0.66, -0.52, -0.85]] as const) { c.save(); c.translate(cx * a - 0.04 * a * k, cy * b); c.rotate(r); c.beginPath(); c.roundRect(-0.14 * a, -0.04 * a, 0.28 * a, 0.08 * a, 0.04 * a); fillInk(c, MOTHER.clip, lw * 0.7); c.restore(); }
  },
  headExtra: (h) => { // earrings at the visible lobes
    const { c, a, b, k, lw } = h;
    const xs = k < 0.2 ? [-0.98 * a, 0.98 * a] : [earX(a, k)];
    for (const x of xs) { c.beginPath(); c.arc(x, 0.36 * b, 0.07 * a, 0, 7); fillInk(c, MOTHER.earring, lw * 0.6); c.beginPath(); c.arc(x, 0.27 * b, 0.03 * a, 0, 7); c.fillStyle = MOTHER.earringGold; c.fill(); }
  },
  drawTorso: (b) => {
    const { c, H, k, lw, hemY, sh } = b; const botW = 0.15 * H * (1 - 0.25 * k);
    torsoPath(c, b, b.shW * 1.05, botW, 0.01, 0.015); fillInk(c, MOTHER.coat, lw);
    c.save(); torsoPath(c, b, b.shW * 1.05, botW, 0.01, 0.015); c.clip();
    foldBand(c, b, MOTHER.coatFold, 0.2 + 0.1 * k);
    c.globalAlpha = 0.5; const st = 0.05 * H; for (let i = -12; i < 12; i++) { c.beginPath(); c.moveTo(i * st - 0.4 * H, sh[1]); c.lineTo(i * st + 0.0 * H, sh[1] + 0.4 * H); c.moveTo(i * st + 0.4 * H, sh[1]); c.lineTo(i * st, sh[1] + 0.4 * H); ink(c, lw * 0.4, MOTHER.coatStitch); } c.globalAlpha = 1; // diamond quilting
    const px = 0.03 * H * k; c.beginPath(); c.moveTo(px + 0.012 * H, sh[1] + 0.06 * H); c.lineTo(px + 0.012 * H, hemY + 0.01 * H); ink(c, lw * 0.7);  // placket
    c.restore();
    torsoPath(c, b, b.shW * 1.05, botW, 0.01, 0.015); ink(c, lw);
    for (let i = 0; i < 4; i++) dot(c, px - 0.004 * H, sh[1] + 0.09 * H + i * 0.07 * H, 0.009 * H, MOTHER.button, lw * 0.5);
    for (const s of (k < 0.2 ? [-1, 1] : [1])) { const x = px + s * 0.07 * H * (1 - 0.3 * k) + (k >= 0.2 ? 0.01 * H : 0), y = hemY - 0.09 * H; c.beginPath(); c.moveTo(x - 0.035 * H, y); c.lineTo(x + 0.035 * H, y); c.lineTo(x + 0.03 * H, y + 0.025 * H); c.lineTo(x - 0.03 * H, y + 0.025 * H); c.closePath(); fillInk(c, MOTHER.coatFold, lw * 0.7); }
  },
  drawTorsoFront: (b) => { // wrapped scarf + hanging tail (follow-through)
    const { c, H, k, lw, neck, pose } = b, cx = neck[0] + 0.008 * H * k, y = neck[1] + 0.012 * H, sw = pose.follow.tail * 0.05 * H;
    const tail = () => { c.beginPath(); const x0 = cx + 0.02 * H + 0.02 * H * k; c.moveTo(x0 - 0.025 * H, y + 0.02 * H); c.lineTo(x0 + 0.025 * H, y + 0.02 * H); c.quadraticCurveTo(x0 + 0.03 * H + sw * 0.5, y + 0.1 * H, x0 + 0.025 * H + sw, y + 0.16 * H); c.lineTo(x0 - 0.02 * H + sw, y + 0.16 * H); c.quadraticCurveTo(x0 - 0.03 * H + sw * 0.5, y + 0.09 * H, x0 - 0.025 * H, y + 0.02 * H); c.closePath(); };
    tail(); fillInk(c, MOTHER.scarf, lw * 0.9);
    c.save(); tail(); c.clip(); c.fillStyle = MOTHER.scarfPattern; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx + 0.02 * H + 0.02 * H * k + sw * (i / 6) + (i % 2 ? 0.012 : -0.008) * H, y + 0.035 * H + i * 0.022 * H, 0.006 * H, 0, 7); c.fill(); } c.restore();
    for (let i = 0; i < 5; i++) { const x = cx + 0.002 * H + 0.02 * H * k + sw + i * 0.011 * H; c.beginPath(); c.moveTo(x, y + 0.16 * H); c.lineTo(x, y + 0.178 * H); ink(c, lw * 0.5, MOTHER.scarfPattern); }
    c.beginPath(); c.ellipse(cx, y, 0.078 * H * (1 - 0.2 * k), 0.032 * H, 0, 0, 7); fillInk(c, MOTHER.scarf, lw * 0.9); // wrap
    c.save(); c.beginPath(); c.ellipse(cx, y, 0.078 * H * (1 - 0.2 * k), 0.032 * H, 0, 0, 7); c.clip(); c.fillStyle = MOTHER.scarfPattern; for (let i = -4; i <= 4; i++) { c.beginPath(); c.arc(cx + i * 0.02 * H, y + ((i % 2) * 0.012 - 0.004) * H, 0.006 * H, 0, 7); c.fill(); } c.restore();
  },
  drawShoe: (c, x, y, L, h, k, lw, pose, pitch) => flatShoe(c, x, y, L, h, lw, MOTHER.shoe, pitch, 1),
};

// ---------- FATHER ----------
const glasses = (c: C2, g: FaceGeo, f: unknown) => {
  const lw = g.lw;
  const lens = (e: FaceGeo["eyes"][0]) => { const w = e.r * 1.05 * e.sx, hh = e.r * 0.95; c.beginPath(); c.roundRect(e.x - w, e.y - hh * 0.95, w * 2, hh * 1.9, hh * 0.55); };
  const vis = g.eyes.filter((e) => e.vis);
  for (const e of vis) { lens(e); c.fillStyle = "rgba(220,235,245,0.18)"; c.fill(); }
  for (const e of vis) { lens(e); ink(c, lw * 1.35, FATHER.glasses); }
  if (vis.length === 2) { const [e0, e1] = vis; c.beginPath(); c.moveTo(e0.x + e0.r * 1.05 * e0.sx, e0.y - e0.r * 0.3); c.quadraticCurveTo((e0.x + e1.x) / 2, e0.y - e0.r * 0.6, e1.x - e1.r * 1.05 * e1.sx, e1.y - e1.r * 0.3); ink(c, lw * 1.1, FATHER.glasses); }
  const back = vis[0], tx = back.x - back.r * 1.05 * back.sx; // temple arm toward the ear
  if (g.k > 0.2) { c.beginPath(); c.moveTo(tx, back.y - back.r * 0.5); c.lineTo(earX(g.a, g.k) + g.a * 0.08, back.y - back.r * 0.4); ink(c, lw * 1.1, FATHER.glasses); }
  else { for (const s of [-1, 1]) { const e = s < 0 ? g.eyes[0] : g.eyes[1]; c.beginPath(); c.moveTo(e.x + s * e.r * 1.05, e.y - e.r * 0.5); c.lineTo(s * g.a * 0.98, e.y - e.r * 0.35); ink(c, lw * 1.1, FATHER.glasses); } }
  // mustache: thick curved shape where a nose would sit, drooping ends
  const m = g.mouth, w = 0.42 * g.a * m.sx, y = m.y - 0.17 * g.b;
  c.beginPath(); c.moveTo(m.x - w, y + 0.12 * g.b); c.quadraticCurveTo(m.x - w * 0.9, y - 0.1 * g.b, m.x - w * 0.2, y - 0.08 * g.b); c.quadraticCurveTo(m.x, y - 0.02 * g.b, m.x + w * 0.2, y - 0.08 * g.b);
  c.quadraticCurveTo(m.x + w * 0.9, y - 0.1 * g.b, m.x + w, y + 0.12 * g.b); c.quadraticCurveTo(m.x + w * 0.55, y + 0.02 * g.b, m.x, y + 0.06 * g.b); c.quadraticCurveTo(m.x - w * 0.55, y + 0.02 * g.b, m.x - w, y + 0.12 * g.b); c.closePath();
  fillInk(c, FATHER.mustache, lw);
  void f;
};
const fatherFace: FaceSpec = { iris: FATHER.iris, lowerLid: true, foreheadLines: true, browColor: "#33383F", browW: 0.095, eyeY: 0.06, mouthY: 0.62, eyeSep: 0.38, eyeR: 0.165, overlay: glasses };
const fatherHair = (h: HeadCtx) => {
  const { c, a, b, k } = h, sh = -0.05 * a * k;
  c.beginPath();
  c.moveTo(-1.04 * a + sh, 0.02 * b);
  c.quadraticCurveTo(-1.12 * a + sh, -0.6 * b, -0.7 * a + sh, -0.95 * b);
  c.quadraticCurveTo(-0.1 * a, -1.22 * b, 0.55 * a, -1.06 * b);
  c.quadraticCurveTo(1.0 * a, -0.92 * b, 1.04 * a, -0.4 * b);
  c.lineTo(1.0 * a, -0.08 * b);
  c.quadraticCurveTo(0.9 * a, -0.35 * b, 0.72 * a + 0.05 * a * k, -0.6 * b);
  c.quadraticCurveTo(0.3 * a, -0.78 * b, -0.2 * a, -0.74 * b);   // side part
  c.quadraticCurveTo(-0.7 * a, -0.7 * b, -0.9 * a, -0.25 * b);
  c.lineTo(-0.94 * a, 0.02 * b);
  c.closePath();
};
export const FATHER_CAST: CastDef = {
  id: "father", name: "The Father", scale: 1.06, face: fatherFace, hemY: 0.335,
  P: P({ headTop: 1.0, chin: 0.67, headW: 0.31, shoulderY: 0.635, shoulderW: 0.14, hipY: 0.38, hipW: 0.058, thigh: 0.177, shin: 0.175, upperArm: 0.14, foreArm: 0.128, hand: 0.05, limbW: 0.075, armW: 0.072, shoeL: 0.115, shoeH: 0.052 }),
  sleeve: { fill: FATHER.jacket, fold: FATHER.jacketFold, cuff: FATHER.jacketFold }, pants: { fill: FATHER.pants, fold: FATHER.pantsFold },
  shape: { n: 2.7, chin: 0.12 },
  hairFront: (h) => {
    const { c, a, b, lw } = h; fatherHair(h); c.fillStyle = FATHER.hair; c.fill();
    c.save(); fatherHair(h); c.clip();
    c.fillStyle = FATHER.hairSilver; c.fillRect(-1.3 * a, -0.62 * b, 0.48 * a, 0.7 * b); c.fillRect(0.78 * a, -0.62 * b, 0.5 * a, 0.7 * b); // silver temples
    c.globalAlpha = 0.5; for (const [x0, y0, x1, y1] of [[-0.6, -0.95, 0.3, -1.0], [-0.4, -0.85, 0.5, -0.9], [-0.75, -0.75, -0.1, -0.88]]) { c.beginPath(); c.moveTo(x0 * a, y0 * b); c.quadraticCurveTo((x0 + x1) / 2 * a, (y0 + y1) / 2 * b - 0.06 * b, x1 * a, y1 * b); ink(c, lw * 0.5, FATHER.hairSilver); } c.globalAlpha = 1;
    c.restore(); fatherHair(h); ink(c, lw * 1.05);
    c.beginPath(); c.moveTo(-0.2 * a, -0.74 * b); c.quadraticCurveTo(-0.1 * a, -0.95 * b, 0.05 * a, -1.08 * b); ink(c, lw * 0.6); // part line
  },
  drawTorso: (b) => {
    const { c, H, k, lw, hemY, sh } = b; const botW = 0.14 * H * (1 - 0.25 * k);
    torsoPath(c, b, b.shW * 1.08, botW, 0, 0.012); fillInk(c, FATHER.jacket, lw);
    c.save(); torsoPath(c, b, b.shW * 1.08, botW, 0, 0.012); c.clip();
    foldBand(c, b, FATHER.jacketFold, 0.18 + 0.1 * k);
    c.fillStyle = FATHER.jacketFold; c.fillRect(-0.3 * H, hemY - 0.03 * H, 0.6 * H, 0.04 * H); c.beginPath(); c.moveTo(-0.3 * H, hemY - 0.03 * H); c.lineTo(0.3 * H, hemY - 0.03 * H); ink(c, lw * 0.6);
    const px = 0.03 * H * k; c.beginPath(); c.moveTo(px + 0.008 * H, sh[1] + 0.05 * H); c.lineTo(px + 0.008 * H, hemY); ink(c, lw * 0.7);
    c.restore();
    torsoPath(c, b, b.shW * 1.08, botW, 0, 0.012); ink(c, lw);
    for (let i = 0; i < 3; i++) dot(c, px - 0.006 * H, sh[1] + 0.1 * H + i * 0.07 * H, 0.008 * H, "#3B2A1F", lw * 0.4);
    for (const s of (k < 0.2 ? [-1, 1] : [1, -0.35])) { const x = px + s * 0.065 * H * (1 - 0.3 * k), y = sh[1] + 0.07 * H, w = 0.04 * H * (Math.abs(s) < 1 ? 0.6 : 1);
      c.beginPath(); c.roundRect(x - w, y, 2 * w, 0.065 * H, 0.008 * H); fillInk(c, FATHER.jacket, lw * 0.7);
      c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + w, y + 0.022 * H); c.quadraticCurveTo(x, y + 0.035 * H, x - w, y + 0.022 * H); c.closePath(); fillInk(c, FATHER.jacketFold, lw * 0.7); dot(c, x, y + 0.024 * H, 0.006 * H, "#3B2A1F", lw * 0.4); }
  },
  drawTorsoFront: (b) => { // forest-green collar + warm inner collar, side tool pouch
    const { c, H, k, lw, neck, hemY } = b, cx = neck[0] + 0.01 * H * k, y = neck[1] + 0.012 * H;
    c.beginPath(); c.moveTo(cx - 0.03 * H, y - 0.012 * H); c.lineTo(cx + 0.03 * H, y - 0.012 * H); c.lineTo(cx, y + 0.045 * H); c.closePath(); fillInk(c, FATHER.innerCollar, lw * 0.8);
    for (const s of [-1, 1]) { if (k > 0.8 && s < 0) continue; const ww = s < 0 ? 1 - 0.4 * k : 1; c.beginPath(); c.moveTo(cx + s * 0.028 * H * ww, y - 0.016 * H); c.lineTo(cx + s * 0.085 * H * ww, y - 0.005 * H); c.lineTo(cx + s * 0.06 * H * ww, y + 0.05 * H); c.lineTo(cx + s * 0.008 * H, y + 0.045 * H); c.closePath(); fillInk(c, FATHER.collar, lw * 0.9); }
    const px = -0.12 * H * (1 - 0.35 * k) - 0.01 * H, py = hemY - 0.04 * H; // pouch on the near hip
    c.beginPath(); c.roundRect(px - 0.035 * H, py, 0.07 * H, 0.095 * H, 0.012 * H); fillInk(c, FATHER.pouch, lw * 0.85);
    c.beginPath(); c.moveTo(px - 0.035 * H, py + 0.004 * H); c.lineTo(px + 0.035 * H, py + 0.004 * H); c.lineTo(px + 0.035 * H, py + 0.03 * H); c.quadraticCurveTo(px, py + 0.045 * H, px - 0.035 * H, py + 0.03 * H); c.closePath(); fillInk(c, FATHER.pouchFold, lw * 0.7);
    c.beginPath(); c.moveTo(px - 0.012 * H, py - 0.004 * H); c.lineTo(px - 0.014 * H, py - 0.03 * H); c.moveTo(px + 0.01 * H, py - 0.004 * H); c.lineTo(px + 0.014 * H, py - 0.035 * H); ink(c, lw * 1.2, "#9AA3AC"); // tool handles
  },
  drawShoe: (c, x, y, L, h, k, lw, pose, pitch) => boot(c, x, y, L, h, lw, pitch, 1),
};

export const CAST: Record<string, CastDef> = { son: SON_CAST, mother: MOTHER_CAST, father: FATHER_CAST };
export type CastId = "son" | "mother" | "father";
void INK; void SKIN;
