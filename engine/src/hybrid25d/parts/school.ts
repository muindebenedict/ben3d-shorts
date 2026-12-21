// School-episode hero props drawn in 2D ink: the brick-heavy backpack (worn, dangling, detached + scuffed), the silver
// duct tape, and the sprite art (dog, scooter, groceries, watch arm). Shared by the rig, held props and 3D sprites.
import { ink, fillInk, band, poly, C2, P2 } from "../draw";
import { INK, SKIN } from "../palette";
import { FIG_PX, WORLD_FIG_H } from "../metrics";

export const PACK = { col: "#2E8C86", shade: "#226B67", light: "#45A8A0", strap: "#2B3A4E", trim: "#F2C14E", brick: "#C2563C", brickShade: "#9C4230", scuff: "#CFE3DF" };
export const TAPE = { side: "#C9CED6", shade: "#9BA3AF", core: "#8A6A4A", hole: "#4A3A33" };

/** the bag itself, centred on x, hanging from (0, 0) = the top loop. s = height px. Rounded nylon daypack, over-stuffed: soft
 *  square bulges from the bricks inside, zipped main lid with one brick corner showing, front pocket, side mesh pocket. */
export function drawBrickPack(c: C2, s: number, lw: number, o: { scuffed?: boolean; loop?: boolean } = {}) {
  const w = s * 0.78, y0 = s * 0.08, y1 = s, n = lw * 0.55;
  const body = () => { c.beginPath(); c.moveTo(-w * 0.2, y0); c.bezierCurveTo(-w * 0.43, y0, -w * 0.47, s * 0.2, -w * 0.47, s * 0.34); c.bezierCurveTo(-w * 0.55, s * 0.46, -w * 0.52, s * 0.62, -w * 0.52, s * 0.72); c.bezierCurveTo(-w * 0.54, s * 0.86, -w * 0.52, y1, -w * 0.4, y1);
    c.lineTo(w * 0.4, y1); c.bezierCurveTo(w * 0.53, y1, w * 0.56, s * 0.88, w * 0.53, s * 0.74); c.bezierCurveTo(w * 0.56, s * 0.6, w * 0.55, s * 0.46, w * 0.47, s * 0.34); c.bezierCurveTo(w * 0.47, s * 0.18, w * 0.42, y0, w * 0.2, y0); c.closePath(); };
  if (o.loop !== false) band(c, () => { c.beginPath(); c.moveTo(-w * 0.12, y0 + s * 0.03); c.bezierCurveTo(-w * 0.1, -s * 0.035, w * 0.1, -s * 0.035, w * 0.12, y0 + s * 0.03); }, s * 0.04, PACK.strap, lw * 0.8);
  c.save(); c.translate(w * 0.12, y0 + s * 0.02); c.rotate(-0.16); c.beginPath(); c.roundRect(-w * 0.17, -s * 0.062, w * 0.32, s * 0.12, s * 0.008); fillInk(c, PACK.brick, lw * 0.75); c.fillStyle = PACK.brickShade; c.fillRect(-w * 0.17 + n, -s * 0.012, w * 0.32 - 2 * n, s * 0.04); c.restore(); // brick poking out of the lid
  body(); fillInk(c, PACK.col, lw * 1.05);
  c.save(); body(); c.clip();
  c.fillStyle = PACK.light; c.beginPath(); c.ellipse(w * 0.2, s * 0.24, w * 0.24, s * 0.1, 0.35, 0, 7); c.fill();                                   // lit crown
  c.fillStyle = PACK.shade; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.3, 0); c.bezierCurveTo(-w * 0.42, s * 0.3, -w * 0.28, s * 0.6, -w * 0.4, s); c.lineTo(-w, s); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-w, s * 0.95); c.quadraticCurveTo(0, s * 0.9, w, s * 0.95); c.lineTo(w, s * 1.1); c.lineTo(-w, s * 1.1); c.fill();
  c.beginPath(); c.moveTo(w * 0.36, s * 0.42); c.quadraticCurveTo(w * 0.33, s * 0.52, w * 0.56, s * 0.55); c.lineTo(w * 0.6, s * 0.44); c.fill();   // cloth pulled square over the bricks
  c.restore(); body(); ink(c, lw * 1.05);
  for (const [xa, ya, xb, yb, xe, ye] of [[0.43, 0.42, 0.33, 0.45, 0.31, 0.55], [-0.44, 0.44, -0.32, 0.47, -0.31, 0.56]]) { c.beginPath(); c.moveTo(w * xa, s * ya); c.quadraticCurveTo(w * xb, s * yb, w * xe, s * ye); ink(c, n, PACK.shade); }
  const zip = (path: () => void, k: number) => { path(); ink(c, k + 1.4 * lw); path(); ink(c, k, PACK.strap); path(); c.save(); c.setLineDash([s * 0.012, s * 0.012]); c.lineCap = "butt"; c.lineWidth = k * 0.55; c.strokeStyle = PACK.trim; c.stroke(); c.restore(); };
  zip(() => { c.beginPath(); c.moveTo(-w * 0.41, s * 0.29); c.bezierCurveTo(-w * 0.36, s * 0.13, w * 0.36, s * 0.13, w * 0.41, s * 0.29); }, s * 0.022);                                                   // main lid zip
  c.beginPath(); c.roundRect(w * 0.375, s * 0.27, w * 0.045, s * 0.075, s * 0.012); fillInk(c, PACK.trim, n);
  c.beginPath(); c.moveTo(-w * 0.3, s * 0.55); c.quadraticCurveTo(0, s * 0.5, w * 0.3, s * 0.55); c.bezierCurveTo(w * 0.34, s * 0.7, w * 0.35, s * 0.86, w * 0.29, s * 0.91); c.quadraticCurveTo(0, s * 0.945, -w * 0.29, s * 0.91); c.bezierCurveTo(-w * 0.35, s * 0.86, -w * 0.34, s * 0.7, -w * 0.3, s * 0.55); c.closePath(); fillInk(c, PACK.light, lw * 0.85);
  c.fillStyle = PACK.col; c.beginPath(); c.moveTo(-w * 0.285, s * 0.8); c.quadraticCurveTo(0, s * 0.86, w * 0.29, s * 0.79); c.lineTo(w * 0.27, s * 0.895); c.quadraticCurveTo(0, s * 0.925, -w * 0.27, s * 0.895); c.closePath(); c.fill();
  zip(() => { c.beginPath(); c.moveTo(-w * 0.27, s * 0.635); c.quadraticCurveTo(0, s * 0.6, w * 0.27, s * 0.635); }, s * 0.018); c.beginPath(); c.roundRect(w * 0.2, s * 0.625, w * 0.042, s * 0.07, s * 0.012); fillInk(c, PACK.trim, n);
  c.beginPath(); c.roundRect(-w * 0.1, s * 0.71, w * 0.2, s * 0.07, s * 0.012); fillInk(c, PACK.strap, n); c.strokeStyle = "#DCE9F2"; c.lineWidth = s * 0.008; c.beginPath(); c.moveTo(-w * 0.055, s * 0.745); c.lineTo(w * 0.055, s * 0.745); c.stroke();
  if (o.scuffed) { c.save(); body(); c.clip(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(w * (0.5 - i * 0.06), s * (0.985 - i * 0.008)); c.lineTo(w * (0.3 - i * 0.07), s * (0.95 - i * 0.012)); ink(c, n, PACK.scuff); } c.restore(); }
}

/** worn on the body: panel behind the torso in turned views, straps over the shoulder in front. dy = bounce (H units) */
export function drawBrickWorn(c: C2, part: "back" | "front", k: number, shY: number, shW: number, hemY: number, H: number, lw: number, dy: number) {
  const y = shY - dy * H;
  if (part === "back") { c.save(); c.translate(k < 0.2 ? 0 : -shW * 0.95 - 0.055 * H * k, y - 0.035 * H); if (k >= 0.2) c.rotate(0.05 + dy * 2.2); drawBrickPack(c, 0.275 * H, lw); c.restore(); return; }
  const xs = k < 0.2 ? [-shW * 0.62, shW * 0.62] : [shW * 0.42];
  for (const sx of xs) { const bow = dy * 2.4 * H; band(c, () => { c.beginPath(); c.moveTo(k < 0.2 ? sx : -shW * 0.05, shY - 0.012 * H); c.quadraticCurveTo(sx * 1.22 + bow, (shY + hemY) / 2 - bow * 0.5, sx * (k < 0.2 ? 0.98 : 0.1), hemY - 0.045 * H); }, 0.026 * H, PACK.strap, lw * 0.8); }
}

export function drawTape(c: C2, r: number, lw: number) { // roll seen 3/4 on: brushed-metal ring with a bevelled rim, wound edge, cardboard core, loose tail
  const metal = (x0: number, y0: number, x1: number, y1: number) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [q, k] of [[0, "#EEF3F8"], [0.18, "#B4BDC9"], [0.34, "#FFFFFF"], [0.5, "#A7B0BE"], [0.68, "#DDE4EC"], [0.84, "#8D97A8"], [1, "#C3CBD6"]] as [number, string][]) g.addColorStop(q, k); return g; };
  c.beginPath(); c.moveTo(r * 0.5, r * 0.78); c.quadraticCurveTo(r * 1.1, r * 0.9, r * 1.55, r * 0.74); c.lineTo(r * 1.62, r * 1.06); c.quadraticCurveTo(r * 1.05, r * 1.24, r * 0.3, r * 1.02); c.closePath(); c.fillStyle = metal(r * 0.4, r * 0.7, r * 1.6, r * 1.1); c.fill(); ink(c, lw * 0.8);
  const edge = () => { c.beginPath(); c.ellipse(r * 0.34, 0, r * 0.92, r, 0, 0, 7); }; edge(); c.fillStyle = metal(0, -r, 0, r); c.fill(); ink(c, lw); c.save(); edge(); c.clip(); for (let i = 1; i < 5; i++) { c.beginPath(); c.ellipse(r * 0.068 * i, 0, r * 0.92, r, 0, -1.4, 1.4); ink(c, lw * 0.3, "#7E889A"); } c.restore();
  const face = () => { c.beginPath(); c.ellipse(0, 0, r * 0.92, r, 0, 0, 7); }; face(); c.fillStyle = metal(-r * 0.8, -r * 0.9, r * 0.8, r * 0.9); c.fill(); ink(c, lw);
  c.beginPath(); c.ellipse(0, 0, r * 0.83, r * 0.905, 0, 0, 7); ink(c, lw * 0.55, "#FFFFFF"); for (const q of [0.76, 0.68, 0.6]) { c.beginPath(); c.ellipse(0, 0, r * q * 0.92, r * q, 0, 0, 7); ink(c, lw * 0.26, "#8A94A6"); }
  c.beginPath(); c.ellipse(0, 0, r * 0.7, r * 0.77, 0, 3.6, 4.5); ink(c, lw * 1.1, "#FFFFFF"); c.beginPath(); c.ellipse(0, 0, r * 0.7, r * 0.77, 0, 0.5, 1.1); ink(c, lw * 0.8, "#FFFFFF");
  c.beginPath(); c.ellipse(0, 0, r * 0.5, r * 0.56, 0, 0, 7); fillInk(c, TAPE.core, lw * 0.8); c.beginPath(); c.ellipse(r * 0.07, 0, r * 0.38, r * 0.45, 0, 0, 7); fillInk(c, TAPE.hole, lw * 0.5);
}
/** four curled fingers over the rim of a held ring (centre 0,0, radius r) + the thumb; a0 = middle of the grip (canvas rad) */
function ringGrip(c: C2, r: number, lw: number, a0: number, skin: string) {
  const cap = (x0: number, y0: number, x1: number, y1: number, w: number) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); ink(c, w + 2 * lw * 0.85); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); ink(c, w, skin); };
  for (let i = 3; i >= 0; i--) { const a = a0 + (i - 1.5) * 0.36, k = i === 0 || i === 3 ? 0.62 : 0.52; cap(Math.cos(a) * r * 1.14, Math.sin(a) * r * 1.14, Math.cos(a) * r * k, Math.sin(a) * r * k, r * 0.27); }
}
export function drawSchoolProp(c: C2, kind: "duct_tape" | "brick_bag" | "groceries", x: number, y: number, H: number, lw: number, _t: number, rot: number) {
  c.save(); c.translate(x, y);
  if (kind === "duct_tape") { const r = 0.072 * H; c.translate(0.052 * H, -0.036 * H); drawTape(c, r, lw * 0.85); ringGrip(c, r, lw * 0.8, 2.62, SKIN); }
  else if (kind === "groceries") { const k = (ART.groceries.m / WORLD_FIG_H) * FIG_PX / ART.groceries.h; c.translate(-0.005 * H, 0.05 * H); c.scale(k, k); c.translate(-150, -392); ART.groceries.draw(c, 0); } // same metres as the flying sprite
  else { c.rotate(rot); drawBrickPack(c, 0.27 * H, lw, { scuffed: true }); }
  c.restore();
}

// ---------- sprite art (item kind "sprite"): name -> logical canvas size, world height (m), draw at bottom-centre ----------
export type Art = { w: number; h: number; m: number; frames?: number; draw: (c: C2, f: number) => void };
const LW = 6;
const text = (c: C2, s: string, x: number, y: number, px: number, col: string) => { c.font = `900 ${px}px Inter, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); };
export const ART: Record<string, Art> = {
  pack: { w: 460, h: 480, m: 0.62, draw: (c) => { c.translate(250, 20); drawBrickPack(c, 448, LW, { scuffed: true }); } },
  pack_clean: { w: 460, h: 480, m: 0.62, draw: (c) => { c.translate(250, 20); drawBrickPack(c, 448, LW); } },
  blanket: { w: 860, h: 300, m: 0.62, draw: (c) => { c.translate(430, 292); const A = "#3F6FA8", B = "#5B8AC2", F = "#335C8E"; // duvet over a sleeper lying along x, head side to -x
    const top: P2[] = [[-330, -190], [-270, -236], [-120, -246], [40, -226], [190, -196], [300, -190], [392, -120], [404, 0], [-352, 0], [-372, -90]]; poly(c, top); c.closePath(); fillInk(c, A, LW * 1.2);
    c.save(); poly(c, top); c.closePath(); c.clip(); c.fillStyle = F; c.beginPath(); c.moveTo(-400, -62); c.quadraticCurveTo(-60, -96, 420, -44); c.lineTo(420, 10); c.lineTo(-400, 10); c.closePath(); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-60, -196); c.quadraticCurveTo(40, -150, 60, -74); c.moveTo(180, -160); c.quadraticCurveTo(230, -120, 236, -66); ink(c, LW * 0.8);
    const cuff: P2[] = [[-352, -200], [-262, -250], [-196, -240], [-214, -120], [-206, 0], [-366, 0], [-388, -100]]; poly(c, cuff); c.closePath(); fillInk(c, B, LW * 1.2); poly(c, top); c.closePath(); ink(c, LW * 1.2); } },
  dog: { w: 520, h: 400, m: 0.72, frames: 2, draw: (c, f) => { const o = f === 1, B = "#C98B4E", S = "#A66E38", E = "#7A4E28"; c.translate(230, 392); // barking dog: mouth open on frame 1
    for (const [x, col] of [[-120, S], [70, S], [-85, B], [105, B]] as [number, string][]) { c.beginPath(); c.roundRect(x - 20, -140, 40, 138, 18); fillInk(c, col, LW); }
    band(c, () => { c.beginPath(); c.moveTo(-150, -190); c.quadraticCurveTo(-215, -230, o ? -190 : -225, -300); }, 24, B, LW); c.beginPath(); c.roundRect(-170, -235, 310, 130, 62); fillInk(c, B, LW);
    c.save(); c.translate(150, -240); c.rotate(o ? -0.24 : -0.05); c.beginPath(); c.roundRect(-70, -85, 140, 130, 55); fillInk(c, B, LW); if (o) { c.beginPath(); c.moveTo(30, 12); c.lineTo(128, 48); c.lineTo(100, 72); c.lineTo(22, 40); c.closePath(); fillInk(c, "#B4483E", LW); }
    c.beginPath(); c.roundRect(20, -40, 112, 54, 24); fillInk(c, "#E8C49A", LW); c.beginPath(); c.ellipse(124, -34, 17, 14, 0, 0, 7); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(18, -48, 9, 0, 7); c.fill(); c.beginPath(); c.moveTo(2, -76); c.lineTo(34, -66); ink(c, LW);
    c.beginPath(); c.moveTo(-50, -80); c.quadraticCurveTo(-112, o ? -100 : -50, -82, o ? -20 : 32); c.quadraticCurveTo(-40, 8, -24, -58); c.closePath(); fillInk(c, E, LW); c.restore(); band(c, () => { c.beginPath(); c.moveTo(82, -218); c.quadraticCurveTo(110, -175, 150, -172); }, 18, "#D8433C", LW * 0.8);
    if (o) for (const [a, r0] of [[-0.75, 0], [-0.4, 1], [-0.05, 0]] as P2[]) { const x = 238 + 6 * r0, y = -262; c.beginPath(); c.moveTo(x + 14 * Math.cos(a) - 6, y + 40 * Math.sin(a) + 30); c.lineTo(x + 44 * Math.cos(a), y + 62 * Math.sin(a) + 26); ink(c, LW * 1.1); } } },
  groceries: { w: 300, h: 400, m: 0.55, draw: (c) => { c.translate(150, 392); band(c, () => { c.beginPath(); c.moveTo(40, -250); c.lineTo(84, -372); }, 30, "#E0B25E", LW); for (const [x, y] of [[-60, -290], [-20, -318], [-88, -250]] as P2[]) { c.beginPath(); c.arc(x, y, 38, 0, 7); fillInk(c, "#6FAE56", LW); } c.beginPath(); c.arc(10, -268, 34, 0, 7); fillInk(c, "#E0533F", LW);
    c.beginPath(); c.moveTo(-108, -258); c.lineTo(-84, -240); c.lineTo(-56, -260); c.lineTo(-28, -240); c.lineTo(0, -260); c.lineTo(28, -240); c.lineTo(56, -260); c.lineTo(84, -240); c.lineTo(108, -258); c.lineTo(98, 0); c.lineTo(-98, 0); c.closePath(); fillInk(c, "#C79A62", LW); c.beginPath(); c.moveTo(62, -240); c.lineTo(56, -4); ink(c, LW * 0.6, "#9C7443"); c.fillStyle = "rgba(120,78,36,0.26)"; c.fillRect(62, -236, 32, 232); for (const [a, b, d, e] of [[-84, -190, -30, -170], [-90, -60, -20, -84], [10, -200, 52, -150]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); ink(c, LW * 0.5, "#A67C48"); } } },
  arm_watch: { w: 420, h: 760, m: 0.78, draw: (c) => { c.translate(200, 760); const Y = "#EFB23C", F = "#CE9227"; // sleeve, bare wrist with the watch turned to camera, open hand
    c.beginPath(); c.moveTo(-74, 0); c.lineTo(-64, -330); c.quadraticCurveTo(0, -352, 64, -330); c.lineTo(78, 0); c.closePath(); fillInk(c, Y, LW * 1.2); c.beginPath(); c.moveTo(-60, -4); c.lineTo(-52, -326); c.lineTo(-24, -334); c.lineTo(-26, -4); c.closePath(); c.fillStyle = F; c.fill();
    c.beginPath(); c.roundRect(-46, -520, 92, 200, 22); fillInk(c, "#F8F7F4", LW * 1.2); c.beginPath(); c.roundRect(-76, -372, 152, 52, 20); fillInk(c, F, LW * 1.1);
    const fin = (a: number, L: number, x: number, y: number) => band(c, () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * L, y - Math.cos(a) * L); }, 34, "#F8F7F4", LW * 1.2);
    fin(-1.05, 78, -44, -560); fin(-0.3, 108, -34, -612); fin(-0.08, 122, -8, -622); fin(0.14, 114, 18, -616); fin(0.4, 92, 40, -600); c.beginPath(); c.ellipse(0, -570, 64, 66, 0, 0, 7); c.fillStyle = "#F8F7F4"; c.fill(); c.beginPath(); c.arc(0, -570, 64, 0.35, 2.8); ink(c, LW * 0.0001);
    c.beginPath(); c.moveTo(-46, -520); c.quadraticCurveTo(-64, -540, -65, -572); ink(c, LW * 1.2); c.beginPath(); c.moveTo(46, -520); c.quadraticCurveTo(62, -540, 63, -590); ink(c, LW * 1.2); c.beginPath(); c.moveTo(-26, -556); c.quadraticCurveTo(4, -536, 34, -562); ink(c, LW * 0.7);
    c.beginPath(); c.roundRect(-58, -470, 116, 60, 10); fillInk(c, "#2B3A4E", LW); c.beginPath(); c.roundRect(-84, -496, 168, 112, 26); fillInk(c, "#2B3A4E", LW * 1.2); c.beginPath(); c.roundRect(-70, -483, 140, 86, 14); fillInk(c, "#C9F2E4", LW * 0.7); text(c, "7:48", 0, -438, 56, INK); } },
};
