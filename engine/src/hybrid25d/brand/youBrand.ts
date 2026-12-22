// Channel art for "YOU Animated", drawn with the film's own puppet code so "You" is identical to the episode.
//   drawProfile(c, S, variant)  square avatar: close-up, thumbs up at the camera, smiling
//   drawBanner(c)               2560x1440 channel banner: "subscribe for a cookie", key content inside the 1546x423 safe strip
// Built and run by scripts/brand-art.mjs on GitHub Actions (tag `brand-*`).
import { buildCast } from "../build";
import { castPresets } from "../characters";
import { drawCharacter, POSE_DEFAULT, Pose2D } from "../rig2d";
import { face, EXPR, FaceState } from "../face2d";
import { FIG_PX } from "../metrics";
import { INK, SKIN } from "../palette";
import { setH25Style, STYLE } from "../style";
import { P2, ink, fillInk } from "../draw";

type C2 = CanvasRenderingContext2D;
const HOOD = "#EFB23C", FOLD = "#CE9227", LIGHT = "#F7C964";
const rnd = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ thumbs-up hand ------------------------------------------------------------------
// Local units: 1 = u px, origin = middle of the fist. Thumb up (-y), curled fingers toward -x, wrist leaving at +y.
// Same recipe as rig2d.drawHand: ink every part first, then fill every part, then the inner lines.
export function thumbsUp(c: C2, x: number, y: number, u: number, rot: number, lw: number, flip = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(flip, 1);
  const cap = (a: P2, b: P2, w: number, col: string, grow: number) => { c.beginPath(); c.moveTo(a[0] * u, a[1] * u); c.lineTo(b[0] * u, b[1] * u); ink(c, w * u + grow, col); };
  const F: [number, number, number, number][] = [[-0.62, -0.37, 0.36, 0.3], [-0.7, -0.05, 0.36, 0.3], [-0.65, 0.27, 0.35, 0.3], [-0.52, 0.56, 0.31, 0.3]]; // tip x, y, width, base x
  const palm = () => { c.beginPath(); c.moveTo(-0.2 * u, -0.55 * u); c.bezierCurveTo(0.1 * u, -0.72 * u, 0.62 * u, -0.66 * u, 0.74 * u, -0.28 * u);
    c.bezierCurveTo(0.84 * u, 0.05 * u, 0.8 * u, 0.5 * u, 0.6 * u, 0.74 * u); c.bezierCurveTo(0.3 * u, 0.86 * u, -0.1 * u, 0.82 * u, -0.3 * u, 0.68 * u); c.closePath(); };
  // thumb: thick base, a soft bend at the joint, round pad that leans back a little
  const thumb = () => { c.beginPath(); c.moveTo(-0.14 * u, -0.42 * u); c.bezierCurveTo(-0.2 * u, -0.78 * u, -0.2 * u, -0.98 * u, -0.13 * u, -1.24 * u);
    c.bezierCurveTo(-0.07 * u, -1.52 * u, 0.33 * u, -1.5 * u, 0.33 * u, -1.2 * u); c.bezierCurveTo(0.33 * u, -1.0 * u, 0.34 * u, -0.86 * u, 0.46 * u, -0.68 * u);
    c.bezierCurveTo(0.62 * u, -0.5 * u, 0.7 * u, -0.3 * u, 0.6 * u, -0.1 * u); c.lineTo(0 * u, -0.1 * u); c.closePath(); };
  const all = (g: number, col: string) => {
    cap([0.28, 0.5], [0.42, 1.05], 0.72, col, g);
    palm(); c.fillStyle = col; c.fill(); if (g) ink(c, g, col);
    thumb(); c.fillStyle = col; c.fill(); if (g) ink(c, g, col);
    for (const [tx, ty, w, bx] of F) cap([bx, ty], [tx, ty], w, col, g);
  };
  all(2 * lw, INK); all(0, SKIN);
  // cool shade on the side away from the light, clipped to the filled hand
  c.save(); c.beginPath(); c.rect(-2 * u, -2 * u, 4 * u, 4 * u); c.clip();
  const sh = "rgba(160,150,205,0.42)";
  c.save(); palm(); c.clip(); c.beginPath(); c.moveTo(0.86 * u, -0.7 * u); c.bezierCurveTo(0.5 * u, -0.1 * u, 0.6 * u, 0.4 * u, 0.1 * u, 0.7 * u); c.lineTo(0.9 * u, 1.1 * u); c.closePath(); c.fillStyle = sh; c.fill(); c.restore();
  c.save(); thumb(); c.clip(); c.beginPath(); c.moveTo(0.2 * u, -1.5 * u); c.bezierCurveTo(0.2 * u, -1.1 * u, 0.12 * u, -0.8 * u, 0.42 * u, -0.45 * u); c.lineTo(0.8 * u, -0.5 * u); c.lineTo(0.5 * u, -1.5 * u); c.closePath(); c.fillStyle = sh; c.fill(); c.restore();
  for (const [tx, ty, w] of F) { c.beginPath(); c.moveTo((tx + 0.02) * u, (ty + w * 0.3) * u); c.lineTo(0.2 * u, (ty + w * 0.3) * u); ink(c, w * 0.26 * u, "rgba(160,150,205,0.34)"); }
  c.restore();
  // inner lines: finger gaps, the fold where the fingertips tuck in, thumb web
  for (let i = 0; i < 3; i++) { const gy = (F[i][1] + F[i + 1][1]) / 2 + (i === 2 ? 0.02 : 0), gx = Math.min(F[i][0], F[i + 1][0]) - 0.1;
    c.beginPath(); c.moveTo((gx + 0.06) * u, gy * u); c.quadraticCurveTo(-0.2 * u, (gy + 0.035) * u, 0.14 * u, (gy - 0.01) * u); ink(c, lw * 0.82); }
  c.beginPath(); c.moveTo(-0.13 * u, -0.56 * u); c.quadraticCurveTo(0.02 * u, -0.5 * u, 0.2 * u, -0.53 * u); c.quadraticCurveTo(0.34 * u, -0.5 * u, 0.36 * u, -0.36 * u); ink(c, lw * 0.82);
  c.beginPath(); c.moveTo(-0.05 * u, -0.98 * u); c.quadraticCurveTo(0.04 * u, -0.94 * u, 0.12 * u, -0.97 * u); ink(c, lw * 0.5);
  // small highlights on the thumb pad and the first knuckles
  c.beginPath(); c.moveTo(-0.06 * u, -1.22 * u); c.quadraticCurveTo(-0.02 * u, -1.36 * u, 0.1 * u, -1.38 * u); ink(c, lw * 0.6, "#FFFFFF");
  c.restore();
}
// ribbed sleeve end + forearm coming from off-frame to the wrist (a = off-frame end, b = wrist)
export function forearm(c: C2, a: P2, b: P2, w0: number, w1: number, lw: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
  const at = (q: number, s: number, w: number): P2 => [a[0] + dx * q + nx * s * w, a[1] + dy * q + ny * s * w];
  const body = () => { const p = at(0, -1, w0 / 2), q1 = at(0.55, -1.02, (w0 + w1) / 3.7), e1 = at(0.86, -1, w1 * 0.56), e2 = at(0.86, 1, w1 * 0.56), q2 = at(0.5, 1.12, (w0 + w1) / 3.7), z = at(0, 1, w0 / 2);
    c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q1[0], q1[1], e1[0], e1[1]); c.lineTo(e2[0], e2[1]); c.quadraticCurveTo(q2[0], q2[1], z[0], z[1]); c.closePath(); };
  body(); fillInk(c, HOOD, 2 * lw); body(); c.fillStyle = HOOD; c.fill();
  c.save(); body(); c.clip();
  { const p = at(0, 0.62, w0 / 2), q = at(0.5, 0.42, w0 / 2), r = at(0.9, 0.7, w1 / 2); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], r[0], r[1]); ink(c, w0 * 0.34, FOLD); }
  { const p = at(0.1, -0.62, w0 / 2), q = at(0.5, -0.7, w0 / 2), r = at(0.8, -0.62, w1 / 2); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], r[0], r[1]); ink(c, w0 * 0.07, LIGHT); }
  for (const [q, s] of [[0.74, 1], [0.6, 1]] as const) { const p = at(q, 0.95 * s, w1 / 2), m = at(q - 0.05, 0.4 * s, w1 / 2), e = at(q - 0.02, 0.05 * s, w1 / 2); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); ink(c, lw * 0.6); }
  c.restore();
  // ribbed cuff
  const cw = w1 * 0.6, q0 = 0.84, q1 = 1.0, A = at(q0, -1, cw), B = at(q0, 1, cw), C = at(q1, 1, cw * 0.94), D = at(q1, -1, cw * 0.94), top = at(q1 + 0.03, 0, cw), bot = at(q0 - 0.035, 0, cw);
  const cuff = () => { c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(bot[0], bot[1], B[0], B[1]); c.lineTo(C[0], C[1]); c.quadraticCurveTo(top[0], top[1], D[0], D[1]); c.closePath(); };
  cuff(); fillInk(c, FOLD, 2 * lw); cuff(); c.fillStyle = FOLD; c.fill();
  for (let i = -3; i <= 3; i++) { const p = at(q0 + 0.02, i / 3.7, cw), e = at(q1 - 0.02, i / 3.7, cw * 0.95); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(e[0], e[1]); ink(c, lw * 0.42, "#8E5F12"); }
}

const you = () => buildCast(castPresets.you), sam = () => buildCast(castPresets.sam);
const pose = (o: Partial<Pose2D>, f: Partial<FaceState>): Pose2D => ({ ...POSE_DEFAULT, ...o, face: face(f) });

// ---------------------------------------------------------------------- avatar ----------------------------------------------------------------------
const DEEP = "#A8731B", SHADE = "rgba(160,150,205,0.5)", STRING = "#FFF6E0";
const curve = (c: C2, p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); };
const shapeOf = (c: C2, p: number[], fill: string, lw: number) => { curve(c, p); c.closePath(); fillInk(c, fill, lw); };
// close-up hoodie bust (2048 px space): hood back, neck, body with armhole seams, hood rolls, drawstrings
function bust(c: C2, lw: number) {
  shapeOf(c, [520, 1560, 470, 1330, 600, 1190, 800, 1180, 900, 1170, 1060, 1170, 1160, 1180, 1360, 1190, 1480, 1330, 1430, 1560], FOLD, lw); // hood hanging behind the neck
  c.save(); curve(c, [520, 1560, 470, 1330, 600, 1190, 800, 1180, 900, 1170, 1060, 1170, 1160, 1180, 1360, 1190, 1480, 1330, 1430, 1560]); c.clip(); curve(c, [560, 1520, 540, 1360, 620, 1260, 760, 1240]); ink(c, 34, HOOD); c.restore();
  const body = [640, 1470, 500, 1500, 370, 1560, 300, 1690, 240, 1810, 200, 1960, 180, 2150, 700, 2160, 1300, 2160, 1790, 2150, 1770, 1960, 1740, 1810, 1660, 1690, 1580, 1570, 1450, 1500, 1310, 1470];
  curve(c, body); c.lineTo(640, 1470); c.closePath(); fillInk(c, HOOD, lw);
  c.save(); curve(c, body); c.closePath(); c.clip();
  curve(c, [1500, 1480, 1420, 1700, 1500, 1900, 1420, 2150]); c.lineTo(1900, 2150); c.lineTo(1900, 1480); c.closePath(); c.fillStyle = FOLD; c.fill();                                                   // shadow side
  curve(c, [330, 1760, 290, 1880, 270, 1980, 262, 2080]); ink(c, 46, LIGHT);                                                                                                                      // light on the left sleeve
  curve(c, [620, 1660, 600, 1850, 640, 1990, 600, 2150]); c.lineTo(520, 2150); c.bezierCurveTo(570, 1990, 530, 1840, 560, 1700); c.closePath(); c.fillStyle = FOLD; c.fill();                      // fold under the arm
  c.fillStyle = "rgba(120,72,10,0.28)"; c.beginPath(); c.ellipse(985, 1470, 470, 190, 0, 0, 7); c.fill();                                                                                          // the head's shadow
  c.restore();
  curve(c, [540, 1640, 560, 1800, 520, 1960, 540, 2150]); ink(c, lw * 0.75);                     // armhole seam
  curve(c, [330, 1990, 400, 1960, 440, 1930, 470, 1880]); ink(c, lw * 0.55); curve(c, [350, 2050, 420, 2030, 460, 2010, 490, 1970]); ink(c, lw * 0.5);
  curve(c, [700, 1940, 740, 1900, 780, 1880, 800, 1870]); ink(c, lw * 0.5);
  // neck opening, neck, hood rolls
  shapeOf(c, [700, 1400, 760, 1600, 880, 1690, 985, 1740, 1090, 1690, 1220, 1600, 1280, 1400], DEEP, lw);
  shapeOf(c, [868, 1280, 868, 1380, 860, 1460, 850, 1510, 920, 1600, 1060, 1600, 1130, 1510, 1118, 1460, 1108, 1380, 1108, 1280], SKIN, lw);
  c.save(); curve(c, [868, 1280, 868, 1380, 860, 1460, 850, 1510, 920, 1600, 1060, 1600, 1130, 1510, 1118, 1460, 1108, 1380, 1108, 1280]); c.clip(); c.fillStyle = SHADE; c.beginPath(); c.ellipse(1000, 1320, 230, 180, 0, 0, 7); c.fill(); c.restore();
  const rollL = [600, 1330, 540, 1480, 600, 1620, 740, 1720, 830, 1780, 920, 1810, 985, 1830, 1000, 1790, 1000, 1740, 985, 1700, 900, 1660, 790, 1560, 760, 1380, 720, 1310, 640, 1300, 600, 1330];
  const mir = (p: number[]) => p.map((v, i) => (i % 2 ? v : 1970 - v));
  shapeOf(c, mir(rollL), FOLD, lw); shapeOf(c, rollL, HOOD, lw);
  c.save(); curve(c, rollL); c.clip(); curve(c, [640, 1380, 610, 1500, 680, 1610, 800, 1690]); ink(c, 26, LIGHT); curve(c, [770, 1400, 800, 1560, 890, 1660, 1000, 1720]); ink(c, 44, FOLD); c.restore(); curve(c, rollL); ink(c, lw);
  curve(c, mir([690, 1420, 690, 1520, 740, 1600, 810, 1650])); ink(c, lw * 0.5); curve(c, [690, 1450, 700, 1530, 740, 1590, 790, 1630]); ink(c, lw * 0.5);
  // eyelets + drawstrings
  for (const [x, y, x2, y2, bend] of [[838, 1742, 800, 2010, -26], [1136, 1738, 1160, 1985, 30]]) {
    const path = () => curve(c, [x, y, x + bend, y + 90, x2 - bend, y2 - 120, x2, y2]); path(); ink(c, 40 + 2 * lw * 0.8); path(); ink(c, 40, STRING);
    c.beginPath(); c.arc(x, y, 30, 0, 7); fillInk(c, "#8E5F12", lw * 0.8); c.beginPath(); c.arc(x, y + 6, 17, 0, 7); c.fillStyle = STRING; c.fill();
    c.save(); c.translate(x2, y2); c.rotate(bend * -0.004); c.beginPath(); c.roundRect(-34, -10, 68, 92, 14); fillInk(c, "#2E8C86", lw * 0.8); c.fillStyle = "rgba(255,255,255,0.4)"; c.fillRect(-20, 8, 12, 56); c.restore(); }
}
type Look = { k: number; lid: number; open: number; closed?: boolean };
const LOOKS: Record<string, Look> = { a: { k: 0, lid: 0, open: 0.76 }, b: { k: 0, lid: 0.24, open: 0.74 }, c: { k: 0, lid: 0.3, open: 0, closed: true } };
export function drawProfile(c: C2, S: number, look: keyof typeof LOOKS = "a", bg: [string, string] = ["#6FE0D2", "#17A398"]) {
  setH25Style("v2", true);
  const L = LOOKS[look], q = S / 2048; c.save(); c.scale(q, q);
  const gr = c.createRadialGradient(985, 820, 240, 1000, 960, 1300); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); c.fillStyle = gr; c.fillRect(0, 0, 2048, 2048);
  const K = 4.6, base = you(), H = FIG_PX * base.scale, P = base.P, headY = 992 - ((P.headTop + P.chin) / 2) * H, lwF = Math.max(3, 0.0066 * FIG_PX * (0.9 + 0.1 * base.scale)) * 1.15, lw = lwF * K;
  // the film's head on its own: shoulders and torso moved out of the picture, close-up face tweaks (bigger eyes, brows over the fringe, teeth)
  const f0 = base.face, spec = { ...f0, eyeR: f0.eyeR * 1.14, eyeY: f0.eyeY + 0.03, mouthY: f0.mouthY + 0.05, cheeks: undefined };
  const cast = { ...base, P: { ...P, shoulderY: -1.2 }, face: { ...spec, browColor: "rgba(0,0,0,0)" }, drawTorso: () => {}, drawTorsoFront: undefined, drawBack: undefined,
    hairFront: (h: Parameters<typeof base.hairFront>[0]) => { h.c.save(); h.c.translate(0, -0.1 * h.b); h.c.scale(1.02, 1); base.hairFront(h); h.c.restore(); }, // fringe lifted: room for the brows
    headExtra: (h: { c: C2; a: number; b: number; k: number; lw: number }) => { const { c: cc, a, b, k } = h;
      const r = spec.eyeR * a, ey = spec.eyeY * b, xs = [(-spec.eyeSep + (spec.eyeSep + 0.5) * k) * a, (spec.eyeSep + 0.34 * k) * a], sx = [1 - 0.12 * k, 1 - 0.56 * k];
      // brows: left relaxed, right lifted (the show's "obviously" look, but friendly). Solid dark strokes, like the film
      ([[-1, 1.42, 0.34, 0.1, 0.02], [1, 1.62, 0.7, 0.0, 0.2]] as const).forEach(([, up, arch, y0, y1], i) => { const w = r * 1.0 * sx[i], y = ey - r * up; cc.beginPath(); cc.moveTo(xs[i] - w, y + y0 * r); cc.quadraticCurveTo(xs[i], y - arch * w, xs[i] + w, y + y1 * r); ink(cc, 0.1 * a, "#2B1A3A"); });
      // clean upper lash line that follows the eye (close-up: no lid bar)
      if (L.lid === 0) xs.forEach((x, i) => { const rx = r * 0.78 * sx[i]; cc.beginPath(); cc.ellipse(x, ey, rx * 1.03, r * 1.0, 0, Math.PI * 1.09, Math.PI * 1.91); ink(cc, h.lw * 2.0); });
      // soft cheeks, low and outside the smile
      for (const sd of [-1, 1]) { cc.save(); cc.globalAlpha = 0.34; cc.fillStyle = "#F58E7C"; cc.beginPath(); cc.ellipse((sd * 0.66 + 0.4 * k) * a, 0.44 * b, 0.135 * a, 0.085 * b, 0, 0, 7); cc.fill(); cc.restore(); }
      if (L.closed) { const w = 0.3 * a, y = spec.mouthY * b; cc.beginPath(); cc.moveTo(-w * 0.95, y - 0.01 * a); cc.bezierCurveTo(-w * 0.4, y + 0.17 * a, w * 0.55, y + 0.17 * a, w * 1.12, y - 0.09 * a); ink(cc, h.lw * 1.35); cc.beginPath(); cc.moveTo(w * 1.0, y - 0.13 * a); cc.quadraticCurveTo(w * 1.2, y - 0.1 * a, w * 1.22, y - 0.02 * a); ink(cc, h.lw * 0.85); }
      if (!L.closed) { // upper teeth inside the open smile, then the lip line again
        const mx = 0.58 * k * a, my = spec.mouthY * b, W = 0.3 * a * (1 - 0.42 * k) * 1.25, Hh = 0.34 * a * L.open, lip = () => { cc.beginPath(); cc.moveTo(mx - W, my); cc.quadraticCurveTo(mx, my - Hh * 0.12, mx + W, my); cc.bezierCurveTo(mx + W * 0.9, my + Hh * 1.1, mx - W * 0.9, my + Hh * 1.1, mx - W, my); cc.closePath(); };
        lip(); cc.fillStyle = "#5A1F33"; cc.fill(); cc.save(); lip(); cc.clip(); cc.fillStyle = "#F07F86"; cc.beginPath(); cc.ellipse(mx + W * 0.06, my + Hh * 0.92, W * 0.62, Hh * 0.42, 0, 0, 7); cc.fill(); cc.fillStyle = "#FFFFFF"; cc.beginPath(); cc.moveTo(mx - W, my - Hh * 0.2); cc.lineTo(mx + W, my - Hh * 0.2); cc.lineTo(mx + W, my + Hh * 0.12); cc.quadraticCurveTo(mx, my + Hh * 0.34, mx - W, my + Hh * 0.12); cc.closePath(); cc.fill(); cc.restore(); lip(); ink(cc, h.lw * 1.05);
        for (const s of [-1, 1]) { cc.beginPath(); cc.moveTo(mx + s * W * 1.02, my - 0.045 * a); cc.quadraticCurveTo(mx + s * W * 1.16, my, mx + s * W * 1.02, my + 0.035 * a); ink(cc, h.lw * 0.7); } }
    } } as unknown as ReturnType<typeof buildCast>;
  c.translate(1024, 2048); c.scale(0.955, 0.955); c.translate(-1024, -2048); // headroom for the circle crop
  bust(c, lw * 0.98);
  c.save(); c.translate(985, 1385); c.rotate(0.055); c.translate(0, -((P.headTop - P.chin) / 2) * H * K); c.scale(K, K); c.translate(-384, -headY);
  c.beginPath(); c.rect(-400, -400, 1600, 992 - P.chin * H + lwF * 0.55 + 400); c.clip(); // everything above the chin line
  drawCharacter(c, cast, pose({ view: "front", headK: L.k, packOff: true, follow: { hair: 0.1, tail: 0 } }, L.closed ? { ...EXPR.warm, lid: L.lid, mouth: "none" as never, look: [0, -0.2] } : { ...EXPR.beam, lid: L.lid, open: L.open, look: [0, -0.2] }));
  c.restore();
  // the arm that comes at the camera: bigger than the body = foreshortening. Hand first, then the cuff over the wrist
  const u = 262, hx = 1580, hy = 1478, rot = 0.08;
  thumbsUp(c, hx, hy, u, rot, lw);
  forearm(c, [1900, 2420], [hx + 92, hy + 222], 520, 330, lw);
  c.restore();
}

// ---------------------------------------------------------------------- banner ----------------------------------------------------------------------
export const BANNER = { w: 2560, h: 1440, safe: { x: 507, y: 508, w: 1546, h: 423 } };
const PEN = "#2A2170";
const doodle = (c: C2, w: number, col: string, a: number, f: () => void) => { c.save(); c.globalAlpha = a; c.lineWidth = w; c.strokeStyle = col; c.fillStyle = col; c.lineCap = "round"; c.lineJoin = "round"; f(); c.restore(); };
const ln = (c: C2, p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const circ = (c: C2, x: number, y: number, r: number, a0 = 0, a1 = 6.4) => { c.beginPath(); c.ellipse(x, y, r, r * 0.97, 0.2, a0, a1); c.stroke(); };
// school-notebook sketches (origin = middle, ~±110 px)
const D: Record<string, (c: C2) => void> = {
  volcano: (c) => { ln(c, [-120, 90, -42, -50, -20, -38, 4, -54, 28, -36, 46, -50, 122, 90, -120, 90]); for (const [a, b, d, e] of [[-20, -70, -62, -128], [6, -76, 4, -146], [34, -70, 74, -124]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 8, (b + e) / 2 - 14, d, e); c.stroke(); } for (const [x, y] of [[-78, -132], [2, -166], [92, -126], [42, -150]]) circ(c, x, y, 7); c.beginPath(); c.moveTo(-24, -34); c.quadraticCurveTo(-30, 10, -48, 34); c.moveTo(14, -40); c.quadraticCurveTo(10, 20, 24, 48); c.stroke(); },
  atom: (c) => { for (const r of [0, 1.05, 2.1]) { c.beginPath(); c.ellipse(0, 0, 118, 42, r, 0, 7); c.stroke(); } c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); for (const [x, y] of [[116, 6], [-60, 102], [-52, -104]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } },
  dial: (c) => { circ(c, 0, 0, 104); for (let i = 0; i < 7; i++) { const a = Math.PI * (0.8 + (i / 6) * 1.4); ln(c, [Math.cos(a) * 84, Math.sin(a) * 84, Math.cos(a) * 100, Math.sin(a) * 100]); } ln(c, [0, 0, -54, -34]); c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.font = "700 46px Hand"; c.textAlign = "center"; c.fillText("10%", 4, 66); },
  magnet: (c) => { c.save(); c.rotate(-0.5); c.beginPath(); c.moveTo(-66, 80); c.lineTo(-66, -10); c.arc(0, -10, 66, Math.PI, 0); c.lineTo(66, 80); c.lineTo(26, 80); c.lineTo(26, -10); c.arc(0, -10, 26, 0, Math.PI, true); c.lineTo(-26, 80); c.closePath(); c.stroke(); ln(c, [-66, 44, -26, 44]); ln(c, [26, 44, 66, 44]); for (const x of [-46, 46]) { ln(c, [x - 14, 100, x - 18, 122]); ln(c, [x + 14, 100, x + 18, 122]); } c.restore(); },
  beaker: (c) => { ln(c, [-26, -104, -26, -34, -84, 78, -70, 98, 70, 98, 84, 78, 26, -34, 26, -104]); ln(c, [-38, -104, 38, -104]); c.beginPath(); c.moveTo(-60, 34); c.quadraticCurveTo(-20, 18, 6, 34); c.quadraticCurveTo(34, 48, 60, 32); c.stroke(); circ(c, -18, 62, 9); circ(c, 22, 72, 6); circ(c, 8, 4, 7); },
  sneaker: (c) => { c.beginPath(); c.moveTo(-112, 34); c.lineTo(-108, -46); c.quadraticCurveTo(-78, -30, -50, -54); c.quadraticCurveTo(-10, -4, 50, 0); c.quadraticCurveTo(112, 6, 116, 40); c.lineTo(-112, 40); c.stroke(); ln(c, [-114, 40, -112, 62, 114, 62, 118, 40]); for (const [x, y] of [[-36, -38], [-14, -20], [10, -8]]) ln(c, [x, y, x + 20, y - 18]); for (const y of [-20, 6, 32]) ln(c, [-150, y, -196 + y, y]); },
  formula: (c) => { c.font = "700 104px Hand"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("F = \u03BCN", 0, 0); ln(c, [-150, 58, 150, 50]); },
  bolt: (c) => { ln(c, [14, -100, -46, 12, -4, 8, -22, 100, 50, -24, 6, -18, 40, -100, 14, -100]); },
  bubble: (c) => { circ(c, 0, 0, 62); circ(c, 92, -46, 34); circ(c, 66, 56, 22); c.beginPath(); c.arc(-8, -8, 40, 3.4, 4.4); c.stroke(); },
  potato: (c) => { c.beginPath(); c.ellipse(0, 10, 104, 66, -0.15, 0, 7); c.stroke(); c.beginPath(); c.arc(4, 6, 36, 0, 7); c.stroke(); ln(c, [4, 6, 4, -18]); ln(c, [4, 6, 22, 14]); for (const [x, y] of [[-66, 0], [-58, 32], [68, 24], [62, -18]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } ln(c, [-90, -34, -124, -78]); ln(c, [92, -22, 128, -66]); },
};
function cookie(c: C2, x: number, y: number, r: number, lw: number) {
  c.save(); c.translate(x, y); c.rotate(-0.12);
  const path = () => { c.beginPath(); const n = 72, bx = 0.74, by = -0.7; // round biscuit with a wobbly edge and a three-tooth bite, upper right
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, w = r * (1 + 0.018 * Math.sin(a * 7) + 0.012 * Math.sin(a * 13 + 1)); let px = Math.cos(a) * w, py = Math.sin(a) * w;
      const dx = px - bx * r, dy = py - by * r, d = Math.hypot(dx, dy), R = r * 0.5; if (d < R) { const t = Math.atan2(py - by * r, px - bx * r), k = R * (0.93 + 0.09 * Math.abs(Math.sin(t * 3.2))); // push edge points onto the bite circle, on the biscuit side
        const m = Math.atan2(-by, -bx), s = ((a - Math.atan2(by, bx) + Math.PI * 3) % (Math.PI * 2)) - Math.PI, tt = m - s * 2.35; px = bx * r + Math.cos(tt) * k; py = by * r + Math.sin(tt) * k; }
      i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); };
  path(); fillInk(c, "#D9964B", 2 * lw); path(); c.fillStyle = "#D9964B"; c.fill();
  c.save(); path(); c.clip(); c.fillStyle = "#E8AE66"; c.beginPath(); c.ellipse(-0.1 * r, -0.12 * r, 0.86 * r, 0.84 * r, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,225,170,0.55)"; c.beginPath(); c.ellipse(-0.34 * r, -0.42 * r, 0.36 * r, 0.22 * r, -0.6, 0, 7); c.fill(); c.restore();
  const chips: [number, number, number, number][] = [[-0.42, -0.36, 0.15, 0.4], [0.06, -0.5, 0.12, 1.2], [-0.62, 0.1, 0.12, 0.2], [-0.12, -0.02, 0.16, 2], [0.4, 0.1, 0.14, 0.9], [-0.34, 0.5, 0.15, 1.5], [0.14, 0.52, 0.13, 0.1], [0.6, 0.42, 0.1, 2.4], [-0.02, 0.26, 0.07, 0]];
  for (const [cx, cy, cr, ro] of chips) { c.save(); c.translate(cx * r, cy * r); c.rotate(ro); c.beginPath(); c.moveTo(-cr * r, 0.3 * cr * r); c.quadraticCurveTo(-0.7 * cr * r, -1.0 * cr * r, 0.2 * cr * r, -0.85 * cr * r); c.quadraticCurveTo(1.15 * cr * r, -0.6 * cr * r, 0.95 * cr * r, 0.4 * cr * r); c.quadraticCurveTo(0, 1.1 * cr * r, -cr * r, 0.3 * cr * r); c.closePath(); fillInk(c, "#4A2A1C", lw * 0.7); c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.arc(-0.2 * cr * r, -0.35 * cr * r, 0.2 * cr * r, 0, 7); c.fill(); c.restore(); }
  path(); ink(c, lw * 1.05);
  c.restore();
  for (const [dx, dy, s] of [[0.98, -0.86, 0.075], [1.16, -0.62, 0.05], [0.84, -1.08, 0.045]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, s * r, 0, 7); fillInk(c, "#D9964B", lw * 0.7); }
}
// fat navy marker; (x, y) = the writing tip, a = direction of the body
function marker(c: C2, x: number, y: number, a: number, L: number, lw: number) {
  c.save(); c.translate(x, y); c.rotate(a); const w = L * 0.13;
  c.beginPath(); c.moveTo(0, -w * 0.12); c.lineTo(w * 0.62, -w * 0.32); c.lineTo(w * 0.62, w * 0.32); c.lineTo(0, w * 0.2); c.closePath(); fillInk(c, PEN, lw);
  c.beginPath(); c.moveTo(w * 0.6, -w * 0.4); c.lineTo(w * 1.5, -w * 0.72); c.lineTo(w * 1.5, w * 0.72); c.lineTo(w * 0.6, w * 0.4); c.closePath(); fillInk(c, "#F4F2EC", lw);
  c.beginPath(); c.roundRect(w * 1.45, -w, L, 2 * w, w * 0.3); fillInk(c, "#3A2F96", lw);
  c.save(); c.beginPath(); c.roundRect(w * 1.45, -w, L, 2 * w, w * 0.3); c.clip(); c.fillStyle = "#2A2170"; c.fillRect(0, w * 0.35, L * 1.4, w); c.fillStyle = "rgba(255,255,255,0.4)"; c.fillRect(0, -w * 0.62, L * 1.4, w * 0.22); c.fillStyle = HOOD; c.fillRect(w * 2.6, -w, w * 1.1, 2 * w); c.restore();
  c.beginPath(); c.moveTo(w * 2.6, -w); c.lineTo(w * 2.6, w); c.moveTo(w * 3.7, -w); c.lineTo(w * 3.7, w); ink(c, lw * 0.7);
  c.beginPath(); c.roundRect(w * 1.45, -w, L, 2 * w, w * 0.3); ink(c, lw); c.restore();
}
function figure(c: C2, cast: ReturnType<typeof buildCast>, p: Pose2D, x: number, y: number, h: number, rot = 0) { const K = h / (FIG_PX * cast.scale); c.save(); c.translate(x, y); c.rotate(rot); c.scale(K, K); c.translate(-384, -(cast.footY ?? 992)); drawCharacter(c, cast, p); c.restore(); }

export function drawBanner(c: C2) {
  setH25Style("v2", true); void STYLE;
  const { w: W, h: Hh } = BANNER, cy = Hh / 2;
  // graph paper
  c.fillStyle = "#FFF3D2"; c.fillRect(0, 0, W, Hh);
  const g = 48; for (let x = (W / 2) % g; x < W; x += g) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.lineWidth = 2; c.strokeStyle = "rgba(46,160,150,0.2)"; c.stroke(); } for (let y = 24; y < Hh; y += g) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.lineWidth = 2; c.strokeStyle = "rgba(46,160,150,0.2)"; c.stroke(); }
  // notebook sketches: strong above / below the strip (TV), none behind the writing
  const put: [string, number, number, number, number][] = [["volcano", 300, 250, 1.35, -0.08], ["formula", 780, 190, 1.1, -0.06], ["atom", 1280, 230, 1.15, 0.2], ["dial", 1770, 235, 1.2, 0.08], ["beaker", 2240, 250, 1.25, 0.12],
    ["sneaker", 420, 1200, 1.35, -0.06], ["magnet", 850, 1190, 1.15, 0.1], ["bubble", 1240, 1230, 1.1, 0], ["potato", 1640, 1225, 1.2, -0.05], ["bolt", 2380, 1215, 1.2, 0.15]];
  for (const [k, x, y, s, r] of put) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); doodle(c, 7, PEN, 0.5, () => D[k](c)); c.restore(); }
  // small filler marks
  for (let i = 0; i < 46; i++) { const x = rnd(i) * W, y = i % 2 ? rnd(i + 60) * 420 + 40 : 990 + rnd(i + 60) * 410; if (put.some(([, px, py]) => Math.hypot(px - x, py - y) < 210)) continue; doodle(c, 6, i % 3 ? "#2E8C86" : "#E0604C", 0.55, () => { if (i % 3 === 0) { ln(c, [x - 12, y, x + 12, y]); ln(c, [x, y - 12, x, y + 12]); } else if (i % 3 === 1) circ(c, x, y, 9); else ln(c, [x - 16, y + 6, x - 5, y - 6, x + 6, y + 6, x + 17, y - 6]); }); }
  // the line, hand-lettered inside the safe strip
  const s = "subscribe for a cookie", x0 = BANNER.safe.x + 40, x1 = 1735; let fs = 260; c.font = `${fs}px Hand`; fs *= (x1 - x0) / c.measureText(s).width; c.textBaseline = "alphabetic"; c.textAlign = "left";
  const base = cy + fs * 0.2; let x = x0; c.font = `${fs}px Hand`;
  [...s].forEach((ch, i) => { const dy = Math.sin(i * 1.7) * fs * 0.022, r = Math.sin(i * 2.3) * 0.018; c.save(); c.translate(x, base + dy); c.rotate(r); c.fillStyle = PEN; c.fillText(ch, 0, 0); c.restore(); x += c.measureText(ch).width; });
  // underline swoosh, still being drawn by the marker
  const uy = base + fs * 0.34, ux = x1 - 20; c.beginPath(); c.moveTo(x0 + 30, uy + 8); c.bezierCurveTo(x0 + 380, uy - 26, x0 + 760, uy + 26, ux, uy - 6); ink(c, fs * 0.075, PEN);
  cookie(c, 1902, cy - 4, 124, 7);
  marker(c, ux + 6, uy - 8, 0.62, 470, 6);
  // the cast at the sides: visible on desktop and TV, outside the phone strip
  figure(c, you(), pose({ view: "three_quarter", facing: 1, packOff: true, lean: -0.26, head: { tilt: -0.05, dy: 0 }, follow: { hair: -0.8, tail: -0.8 },
    armNear: { hand: [-0.17, 0.05], shape: "open_talk" }, armFar: { hand: [0.2, 0.07], shape: "open_talk" }, legNear: { foot: [0.17, 0.0], pitch: 0.32 }, legFar: { foot: [0.24, 0.05], pitch: 0.42 } }, EXPR.excited), 168, cy + 200, 368);
  for (const [a, b] of [[-70, 60], [-24, 34], [34, 66]]) doodle(c, 8, "#2E8C86", 0.9, () => ln(c, [b, cy + a, b - 92, cy + a]));
  figure(c, sam(), pose({ view: "three_quarter", facing: -1, armNear: { hand: [0.1, -0.1], shape: "fist" }, armFar: { hand: [0.12, -0.08], shape: "relaxed" } }, EXPR.skeptical), 2316, cy + 200, 368);
}
// plain banner: only the words and You, who stands inside the phone strip and smiles at them. Phones show his head and shoulders, TVs the whole boy
export function drawBannerPlain(c: C2, v: "a" | "b" = "a") {
  setH25Style("v2", true);
  const { w: W, h: Hh } = BANNER, cy = Hh / 2, g = 48;
  c.fillStyle = "#FFF3D2"; c.fillRect(0, 0, W, Hh); c.lineWidth = 2; c.strokeStyle = "rgba(46,160,150,0.17)";
  for (let x = (W / 2) % g; x < W; x += g) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.stroke(); }
  for (let y = 24; y < Hh; y += g) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  const s = "subscribe for a cookie", x0 = 872, x1 = 2016; let fs = 260; c.font = `${fs}px Hand`; fs *= (x1 - x0) / c.measureText(s).width; c.textBaseline = "alphabetic"; c.textAlign = "left"; c.font = `${fs}px Hand`;
  const base = cy + fs * 0.24; let x = x0;
  [...s].forEach((ch, i) => { c.save(); c.translate(x, base + Math.sin(i * 1.7) * fs * 0.022); c.rotate(Math.sin(i * 2.3) * 0.018); c.fillStyle = PEN; c.fillText(ch, 0, 0); c.restore(); x += c.measureText(ch).width; });
  const smile: Partial<FaceState> = v === "a" ? { ...EXPR.excited, open: 0.72, sparkle: 0, look: [0.95, 0.05] } : { ...EXPR.warm, lid: 0.1, smileDeep: 2.0, look: [0.95, 0.05] };
  figure(c, you(), pose({ view: "three_quarter", facing: 1, packOff: true, head: { tilt: 0.05, dy: 0 }, follow: { hair: 0.1, tail: 0 },
    armNear: { hand: [-0.03, -0.24], shape: "relaxed" }, armFar: v === "a" ? { hand: [0.19, -0.03], shape: "open_talk" } : { hand: [0.06, -0.24], shape: "relaxed" } }, smile), 680, 1245, 690);
}
(globalThis as unknown as { YOU_BRAND: unknown }).YOU_BRAND = { drawProfile, drawBanner, drawBannerPlain };
