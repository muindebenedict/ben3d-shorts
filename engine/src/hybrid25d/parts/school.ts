// School-episode hero props drawn in 2D ink: the brick-heavy backpack (worn, dangling, detached + scuffed), the silver
// duct tape, and the sprite art (dog, scooter, groceries, watch arm). Shared by the rig, held props and 3D sprites.
import { ink, fillInk, band, poly, C2, P2 } from "../draw";
import { INK } from "../palette";

export const PACK = { col: "#2E8C86", shade: "#226B67", light: "#45A8A0", strap: "#2B3A4E", trim: "#F2C14E", brick: "#C2563C", brickShade: "#9C4230", scuff: "#CFE3DF" };
export const TAPE = { side: "#C9CED6", shade: "#9BA3AF", core: "#8A6A4A", hole: "#4A3A33" };

/** the bag itself, centred on x, hanging from (0, 0) = the top loop. s = height px. Square corners bulge out: bricks. */
export function drawBrickPack(c: C2, s: number, lw: number, o: { scuffed?: boolean; loop?: boolean; straps?: boolean } = {}) {
  const w = s * 0.78, y0 = s * 0.1, y1 = s;
  const body: P2[] = [[-w * 0.36, y0], [w * 0.34, y0 + s * 0.01], [w * 0.47, y0 + s * 0.2], [w * 0.43, s * 0.42], [w * 0.55, s * 0.55], [w * 0.52, s * 0.8], [w * 0.55, y1 - s * 0.05], [w * 0.4, y1], [-w * 0.42, y1], [-w * 0.56, y1 - s * 0.06], [-w * 0.5, s * 0.74], [-w * 0.55, s * 0.5], [-w * 0.42, s * 0.36], [-w * 0.48, y0 + s * 0.16]];
  if (o.straps) { band(c, () => { c.beginPath(); c.moveTo(-w * 0.4, y0 + s * 0.1); c.bezierCurveTo(-w * 0.95, s * 0.2, -w * 0.95, s * 0.85, -w * 0.45, s * 0.9); }, s * 0.065, PACK.strap, lw * 0.8); }
  if (o.loop !== false) band(c, () => { c.beginPath(); c.moveTo(-w * 0.13, y0 + s * 0.02); c.quadraticCurveTo(0, -s * 0.07, w * 0.13, y0 + s * 0.02); }, s * 0.045, PACK.strap, lw * 0.8);
  poly(c, body); c.closePath(); fillInk(c, PACK.col, lw * 1.05);
  c.save(); poly(c, body); c.closePath(); c.clip(); c.fillStyle = PACK.shade; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.3, 0); c.quadraticCurveTo(-w * 0.18, s * 0.6, -w * 0.34, s); c.lineTo(-w, s); c.closePath(); c.fill();
  c.fillStyle = PACK.shade; c.fillRect(-w, s * 0.93, 2 * w, s * 0.1); c.restore(); poly(c, body); c.closePath(); ink(c, lw * 1.05);
  // brick corners poking the cloth + one brick showing at the open zip
  c.beginPath(); c.rect(-w * 0.2, y0 - s * 0.055, w * 0.34, s * 0.1); fillInk(c, PACK.brick, lw * 0.75); c.beginPath(); c.moveTo(-w * 0.03, y0 - s * 0.055); c.lineTo(-w * 0.03, y0 + s * 0.04); ink(c, lw * 0.5, PACK.brickShade);
  band(c, () => { c.beginPath(); c.moveTo(-w * 0.38, y0 + s * 0.075); c.quadraticCurveTo(0, y0 + s * 0.005, w * 0.38, y0 + s * 0.085); }, s * 0.028, PACK.trim, lw * 0.55);
  for (const [a, b, e] of [[[w * 0.4, s * 0.47], [w * 0.28, s * 0.56], [w * 0.4, s * 0.66]], [[-w * 0.4, s * 0.42], [-w * 0.27, s * 0.5], [-w * 0.38, s * 0.6]]] as P2[][]) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); ink(c, lw * 0.6); }
  c.beginPath(); c.roundRect(-w * 0.25, s * 0.56, w * 0.5, s * 0.33, s * 0.04); fillInk(c, PACK.light, lw * 0.85); c.beginPath(); c.moveTo(-w * 0.25, s * 0.655); c.lineTo(w * 0.25, s * 0.655); ink(c, lw * 0.6);
  c.beginPath(); c.roundRect(w * 0.1, s * 0.64, w * 0.05, s * 0.07, s * 0.01); fillInk(c, PACK.trim, lw * 0.45);
  if (o.scuffed) { c.save(); poly(c, body); c.closePath(); c.clip(); // detached state: pale scrape marks + a torn patch on the sliding corner
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(w * (0.52 - i * 0.05), s * (0.99 - i * 0.012)); c.lineTo(w * (0.26 - i * 0.07), s * (0.9 - i * 0.022)); ink(c, lw * 0.55, PACK.scuff); } c.restore();
    c.beginPath(); c.moveTo(w * 0.38, s * 0.985); c.lineTo(w * 0.31, s * 0.93); c.lineTo(w * 0.42, s * 0.92); c.lineTo(w * 0.46, s * 0.86); c.lineTo(w * 0.53, s * 0.94); c.closePath(); fillInk(c, PACK.brick, lw * 0.55); }
}

/** worn on the body: panel behind the torso in turned views, straps over the shoulder in front. dy = bounce (H units) */
export function drawBrickWorn(c: C2, part: "back" | "front", k: number, shY: number, shW: number, hemY: number, H: number, lw: number, dy: number) {
  const y = shY - dy * H;
  if (part === "back") { c.save(); c.translate(k < 0.2 ? 0 : -shW * 0.95 - 0.055 * H * k, y - 0.035 * H); if (k >= 0.2) c.rotate(0.05 + dy * 2.2); drawBrickPack(c, 0.275 * H, lw); c.restore(); return; }
  const xs = k < 0.2 ? [-shW * 0.62, shW * 0.62] : [shW * 0.42];
  for (const sx of xs) { const bow = dy * 2.4 * H; band(c, () => { c.beginPath(); c.moveTo(k < 0.2 ? sx : -shW * 0.05, shY - 0.012 * H); c.quadraticCurveTo(sx * 1.22 + bow, (shY + hemY) / 2 - bow * 0.5, sx * (k < 0.2 ? 0.98 : 0.1), hemY - 0.045 * H); }, 0.026 * H, PACK.strap, lw * 0.8); }
}

export function drawTape(c: C2, r: number, lw: number) { // roll seen 3/4 on: thick silver ring, cardboard core, loose tail
  c.beginPath(); c.moveTo(r * 0.55, r * 0.75); c.lineTo(r * 1.5, r * 1.02); c.lineTo(r * 1.42, r * 1.28); c.lineTo(r * 0.3, r * 0.98); c.closePath(); fillInk(c, TAPE.shade, lw * 0.8);
  c.beginPath(); c.ellipse(r * 0.24, 0, r * 0.92, r, 0, 0, 7); fillInk(c, TAPE.shade, lw); c.beginPath(); c.ellipse(0, 0, r * 0.92, r, 0, 0, 7); fillInk(c, TAPE.side, lw);
  c.beginPath(); c.ellipse(0, 0, r * 0.74, r * 0.82, 0, 0, 7); ink(c, lw * 0.4, TAPE.shade); c.beginPath(); c.ellipse(-r * 0.2, -r * 0.2, r * 0.6, r * 0.66, 0, 3.5, 4.5); ink(c, lw * 0.9, "#FFFFFF");
  c.beginPath(); c.ellipse(0, 0, r * 0.5, r * 0.56, 0, 0, 7); fillInk(c, TAPE.core, lw * 0.8); c.beginPath(); c.ellipse(r * 0.05, 0, r * 0.38, r * 0.45, 0, 0, 7); fillInk(c, TAPE.hole, lw * 0.5);
}
export function drawSchoolProp(c: C2, kind: "duct_tape" | "brick_bag", x: number, y: number, H: number, lw: number, _t: number, rot: number) {
  c.save(); c.translate(x, y); if (kind === "duct_tape") { c.translate(0.035 * H, -0.03 * H); drawTape(c, 0.058 * H, lw * 0.9); } else { c.rotate(rot); drawBrickPack(c, 0.27 * H, lw, { scuffed: true, straps: true }); } c.restore();
}

// ---------- sprite art (item kind "sprite"): name -> logical canvas size, world height (m), draw at bottom-centre ----------
export type Art = { w: number; h: number; m: number; frames?: number; draw: (c: C2, f: number) => void };
const LW = 6;
const text = (c: C2, s: string, x: number, y: number, px: number, col: string) => { c.font = `900 ${px}px Inter, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); };
export const ART: Record<string, Art> = {
  pack: { w: 460, h: 480, m: 0.62, draw: (c) => { c.translate(250, 20); drawBrickPack(c, 448, LW, { scuffed: true, straps: true }); } },
  pack_clean: { w: 460, h: 480, m: 0.62, draw: (c) => { c.translate(250, 20); drawBrickPack(c, 448, LW, { straps: true }); } },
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
  scooter: { w: 640, h: 560, m: 1.05, draw: (c) => { c.translate(300, 552); const R = "#E05A4E", D = "#B4443B"; // moped, nose to +x; the rider puppet sits on it
    for (const x of [-190, 190]) { c.beginPath(); c.arc(x, -72, 68, 0, 7); fillInk(c, "#33323A", LW); c.beginPath(); c.arc(x, -72, 28, 0, 7); fillInk(c, "#C9CDD1", LW * 0.8); }
    band(c, () => { c.beginPath(); c.moveTo(190, -76); c.lineTo(128, -452); }, 26, "#C9CDD1", LW); c.beginPath(); c.moveTo(-262, -160); c.quadraticCurveTo(-210, -250, -90, -248); c.lineTo(-52, -126); c.lineTo(70, -122); c.lineTo(126, -330); c.quadraticCurveTo(196, -318, 172, -196); c.quadraticCurveTo(160, -86, 90, -70); c.lineTo(-96, -70); c.quadraticCurveTo(-130, -170, -262, -160); c.closePath(); fillInk(c, R, LW * 1.1);
    c.beginPath(); c.moveTo(-90, -120); c.lineTo(84, -116); c.lineTo(76, -84); c.lineTo(-90, -84); c.closePath(); fillInk(c, D, LW * 0.8); c.beginPath(); c.roundRect(-250, -286, 200, 46, 22); fillInk(c, "#4A3A33", LW); c.beginPath(); c.arc(156, -352, 26, 0, 7); fillInk(c, "#FFF0C0", LW); band(c, () => { c.beginPath(); c.moveTo(82, -470); c.lineTo(150, -450); }, 22, "#33323A", LW * 0.9); } },
  groceries: { w: 300, h: 400, m: 0.55, draw: (c) => { c.translate(150, 392); band(c, () => { c.beginPath(); c.moveTo(40, -250); c.lineTo(84, -372); }, 30, "#E0B25E", LW); for (const [x, y] of [[-60, -290], [-20, -318], [-88, -250]] as P2[]) { c.beginPath(); c.arc(x, y, 38, 0, 7); fillInk(c, "#6FAE56", LW); } c.beginPath(); c.arc(10, -268, 34, 0, 7); fillInk(c, "#E0533F", LW);
    c.beginPath(); c.moveTo(-108, -258); c.lineTo(-84, -240); c.lineTo(-56, -260); c.lineTo(-28, -240); c.lineTo(0, -260); c.lineTo(28, -240); c.lineTo(56, -260); c.lineTo(84, -240); c.lineTo(108, -258); c.lineTo(98, 0); c.lineTo(-98, 0); c.closePath(); fillInk(c, "#C79A62", LW); c.beginPath(); c.moveTo(62, -240); c.lineTo(56, -4); ink(c, LW * 0.6, "#9C7443"); } },
  arm_watch: { w: 420, h: 760, m: 0.78, draw: (c) => { c.translate(200, 760); const Y = "#EFB23C", F = "#CE9227"; // sleeve, bare wrist with the watch turned to camera, open hand
    c.beginPath(); c.moveTo(-74, 0); c.lineTo(-64, -330); c.quadraticCurveTo(0, -352, 64, -330); c.lineTo(78, 0); c.closePath(); fillInk(c, Y, LW * 1.2); c.beginPath(); c.moveTo(-60, -4); c.lineTo(-52, -326); c.lineTo(-24, -334); c.lineTo(-26, -4); c.closePath(); c.fillStyle = F; c.fill();
    c.beginPath(); c.roundRect(-46, -520, 92, 200, 22); fillInk(c, "#F8F7F4", LW * 1.2); c.beginPath(); c.roundRect(-76, -372, 152, 52, 20); fillInk(c, F, LW * 1.1);
    const fin = (a: number, L: number, x: number, y: number) => band(c, () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * L, y - Math.cos(a) * L); }, 34, "#F8F7F4", LW * 1.2);
    fin(-1.05, 78, -44, -560); fin(-0.3, 108, -34, -612); fin(-0.08, 122, -8, -622); fin(0.14, 114, 18, -616); fin(0.4, 92, 40, -600); c.beginPath(); c.ellipse(0, -570, 64, 66, 0, 0, 7); c.fillStyle = "#F8F7F4"; c.fill(); c.beginPath(); c.arc(0, -570, 64, 0.35, 2.8); ink(c, LW * 0.0001);
    c.beginPath(); c.moveTo(-46, -520); c.quadraticCurveTo(-64, -540, -65, -572); ink(c, LW * 1.2); c.beginPath(); c.moveTo(46, -520); c.quadraticCurveTo(62, -540, 63, -590); ink(c, LW * 1.2); c.beginPath(); c.moveTo(-26, -556); c.quadraticCurveTo(4, -536, 34, -562); ink(c, LW * 0.7);
    c.beginPath(); c.roundRect(-58, -470, 116, 60, 10); fillInk(c, "#2B3A4E", LW); c.beginPath(); c.roundRect(-84, -496, 168, 112, 26); fillInk(c, "#2B3A4E", LW * 1.2); c.beginPath(); c.roundRect(-70, -483, 140, 86, 14); fillInk(c, "#C9F2E4", LW * 0.7); text(c, "7:48", 0, -438, 56, INK); } },
};
