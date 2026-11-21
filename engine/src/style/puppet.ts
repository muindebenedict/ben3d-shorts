// 2D stick-figure puppet v6 — "big white head" proportions (see rules/STYLE-SPEC.md §Characters).
// Canvas layout (fractions of character height T, measured up from the feet; T = 0.898 of the billboard height so hats/raised hands fit):
//   legs 0 -> 0.37 (slim curved sticks + angled stick feet) · torso capsule 0.355 -> 0.76 (top hidden under the head, ~35 % visible)
//   head oval 0.70 -> 1.00 (30 %, 1.1x wider than tall, sits straight on the torso, no neck)
// IK hand targets (armR / armL) keep the v3–v5 contract: [x, y] in BILLBOARD-height units (x from the body centre, y from the feet),
// so every prop placed with extra.hand() stays glued to the drawn hand. Feet stay on canvas y = 0.983 H (zero floor sinking).
export type Look = {
  skin: string; /* kept for compatibility; heads are white in v6 (use headColor to tint) */ body: string;
  outfit?: "suit" | "leather" | "blazer" | "hoodie" | "shirt" | "labcoat" | "scrubs" | "uniform" | "vest" | "tunic"; tie?: string; shirt?: string;
  hair?: "none" | "short" | "bob" | "swept" | "grey" | "long" | "pony" | "messy"; hairColor?: string; glasses?: boolean; badge?: string;
  hat?: string; hatStyle?: "dome" | "brim" | "cap" | "hardhat" | "headband" | "chef"; hatBand?: string; shoe?: string;
  lashes?: boolean; headset?: string; mask?: string; belt?: string; pattern?: "plaid" | "quilt" | "stripes"; patternColor?: string; mustache?: string; headColor?: string;
};
export type Arms = "down" | "up" | "hold" | "point" | "head" | "chest" | "box" | "shrug";
export type Mood = "grin" | "smile" | "shock" | "deadpan" | "worry" | "angry" | "laugh" | "gulp" | "smirk" | "focus" | "sad";
export type Pose = {
  t: number /* frame */; walk?: number /* phase radians (= distance * WALK) */; speed?: number /* 0..1 stride */; mood?: Mood;
  arms?: Arms; armK?: number; armR?: [number, number]; armL?: [number, number]; armRK?: number; armLK?: number;
  nerv?: number; sweat?: number; squash?: number; tilt?: number; lookX?: number; flip?: boolean; hunch?: number; air?: number;
  vanish?: number /* 0..1 cartoon vanish; >=1 draws nothing */;
  sit?: number /* 0..1 blend into a seated pose */; seat?: number /* seat height as a fraction of T: ~0.04 floor (knees up), ~0.26 chair (shins down) */; kneel?: boolean /* with sit: kneeling on both knees */;
  talking?: boolean /* animated mouth shapes, head nods/tilts, brow lifts */; blink?: boolean /* natural blinks ~0.35/s (default on) */; seed?: number;
};
export const INK = "#0b0d1a";
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const strHash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };

export function drawPuppet(c: CanvasRenderingContext2D, W: number, H: number, look: Look, p: Pose) {
  c.clearRect(0, 0, W, H); c.save();
  const vk = p.vanish ?? 0; if (vk >= 1) { c.restore(); return; }
  const feetY = H * 0.983, T = H * 0.898, cx = W / 2;
  if (vk > 0) { c.globalAlpha = 1 - vk * vk; c.translate(cx, feetY - vk * H * 0.12); c.scale(1 - 0.85 * vk, 1 + 0.55 * vk); c.translate(-cx, -feetY); }
  if (p.flip) { c.translate(W, 0); c.scale(-1, 1); }
  const nerv = p.nerv ?? 0, sq = p.squash ?? 0, tilt = p.tilt ?? 0, air = p.air ?? 0, hunch = p.hunch ?? 0;
  const jx = nerv > 0.5 ? Math.sin(p.t * 2.9) * 0.004 * T * (nerv - 0.5) * 2 : 0;
  c.translate(cx + jx, feetY); c.rotate(tilt); c.scale(1 - sq * 0.55, 1 + sq); c.translate(-cx, -feetY);
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = INK;
  const Y = (f: number) => feetY - f * T;
  const w = p.walk, amp = p.speed ?? 0, moving = w !== undefined && amp > 0;
  const seed = p.seed ?? strHash(look.body + (look.hairColor ?? "") + (look.outfit ?? ""));
  const tsec = p.t / 30;
  const breath = Math.sin(p.t * 0.12) * 0.004 * T;
  const sitK = p.sit ?? 0, seatF = p.seat ?? 0.04, kneel = !!p.kneel;
  const sitDrop = sitK * (kneel ? 0.21 : Math.max(0, 0.385 - seatF - 0.03)) * T; // upper body sinks onto the seat
  const bob = (moving ? Math.abs(Math.sin(w!)) * 0.014 * T * amp : 0) - sitDrop;
  const LW = 0.016 * T, OL = 0.013 * T, m = (p.mood ?? "smile") as Mood;
  const tw = 0.23 * T, torsoTop = Y(0.76) - bob - breath, torsoBot = Y(0.355) - bob, hipY = Y(0.385) - bob;

  /* ---------------- legs + angled stick feet ---------------- */
  for (const s of [-1, 1]) {
    const ph = moving ? Math.sin(w! + (s > 0 ? Math.PI : 0)) : 0, up = moving ? Math.max(0, Math.cos(w! + (s > 0 ? Math.PI : 0))) : 0;
    const hx = cx + s * 0.05 * T;
    let fx = moving ? hx + ph * 0.12 * T * amp : hx + (s > 0 ? 0.03 : -0.015) * T;
    const fy = feetY - 0.012 * T - (moving ? up * 0.06 * T * amp : 0) - air * 0.08 * T;
    if (air) fx = hx + s * 0.02 * T;
    const knee = moving ? 0.035 * T * up : s > 0 ? 0.022 * T : -0.006 * T;
    const fa = moving ? -0.35 * up : 0.07; // foot pitch
    c.strokeStyle = INK; c.lineWidth = LW;
    if (sitK > 0.01) { // seated / kneeling legs: hip -> knee -> foot as two strokes, blended from the standing leg
      const sx0 = (hx + fx) / 2 + knee, sy0 = (hipY + fy) / 2;
      const kx = kneel ? hx + s * 0.06 * T : seatF < 0.15 ? hx + s * 0.11 * T : hx + s * 0.075 * T;
      const ky = kneel ? feetY - 0.025 * T : seatF < 0.15 ? hipY - 0.13 * T : hipY + 0.035 * T;
      const kfx = kneel ? hx + s * 0.16 * T : seatF < 0.15 ? hx + s * 0.075 * T : hx + s * 0.07 * T, kfy = kneel ? feetY - 0.055 * T : feetY - 0.012 * T; // kneel: shins splay back + out from the knees
      const KX = lerpN(sx0, kx, sitK), KY = lerpN(sy0, ky, sitK), FX = lerpN(fx, kfx, sitK), FY = lerpN(fy, kfy, sitK);
      c.beginPath(); c.moveTo(hx, hipY); c.lineTo(KX, KY); c.lineTo(FX, FY);
      if (!kneel) c.lineTo(FX + s * 0.055 * T, FY + 0.01 * T); else c.lineTo(FX + s * 0.015 * T, FY - 0.035 * T);
      c.stroke(); continue;
    }
    c.beginPath(); c.moveTo(hx, hipY);
    c.quadraticCurveTo((hx + fx) / 2 + knee + air * 0.05 * T, (hipY + fy) / 2, fx, fy);
    c.lineTo(fx + 0.072 * T * Math.cos(fa), fy + 0.072 * T * Math.sin(fa)); c.stroke();
  }

  /* ---------------- head geometry (needed for back hair) ---------------- */
  const talk = !!p.talking;
  const syl = talk ? Math.floor(p.t / 3.4) : 0;
  const openK = talk ? [0, 0.45, 0.8, 1, 0.65, 0.35][Math.floor(hash(syl + seed) * 6)] : 0;
  const nod = talk ? Math.sin(tsec * 5.2 + seed) * 0.004 * T * openK + Math.sin(tsec * 1.3 + seed) * 0.005 * T : 0;
  const headTilt = talk ? Math.sin(tsec * 1.1 + seed) * 0.045 : 0;
  const a = 0.165 * T, b = 0.15 * T;
  const hx = cx + hunch * 0.02 * T + (p.lookX ?? 0) * 0.008 * T, hy = Y(0.85) - bob * 0.8 - breath + hunch * 0.015 * T + nod;
  const hc = look.hairColor ?? "#2a1a12", hair = look.hair ?? "none", hairFill = hair === "grey" ? "#a9aab4" : hc;
  const lag = Math.sin(p.t * 0.2) * 0.006 * T + (moving ? Math.sin(w! * 2) * 0.012 * T * amp : 0) - air * 0.012 * T;
  const ell = (rx: number, ry: number) => { c.beginPath(); c.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2); };

  /* ---------------- torso capsule + outfit ---------------- */
  const capsule = () => { c.beginPath(); c.roundRect(cx - tw / 2, torsoTop, tw, torsoBot - torsoTop, [0.07 * T, 0.07 * T, tw / 2, tw / 2]); };
  c.fillStyle = look.body; capsule(); c.fill();
  c.save(); capsule(); c.clip();
  drawOutfit(c, look, cx, tw, T, Y, bob + breath, p, moving ? w! : 0, amp);
  const g = c.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0); g.addColorStop(0, "rgba(0,0,30,.05)"); g.addColorStop(0.55, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,30,.30)");
  c.fillStyle = g; c.fillRect(cx - tw, torsoTop, tw * 2, torsoBot - torsoTop);
  c.fillStyle = "rgba(255,255,255,.24)"; c.beginPath(); c.roundRect(cx - tw * 0.37, Y(0.70) - bob, tw * 0.1, Y(0.43) - Y(0.70), tw * 0.05); c.fill(); // highlight stripe
  c.fillStyle = "rgba(0,0,30,.09)"; c.beginPath(); c.ellipse(cx, torsoTop + 0.075 * T, 0.13 * T, 0.03 * T, 0, 0, Math.PI * 2); c.fill(); // soft contact shadow under the chin
  c.restore();
  c.lineWidth = OL; c.strokeStyle = INK; capsule(); c.stroke();
  if (look.badge && look.outfit !== "uniform") { const bx = cx + 0.025 * T, by = Y(0.64) - bob; c.fillStyle = "#fff"; c.lineWidth = 0.006 * T; c.fillRect(bx, by, 0.05 * T, 0.064 * T); c.strokeRect(bx, by, 0.05 * T, 0.064 * T); c.fillStyle = look.badge; c.fillRect(bx + 0.006 * T, by + 0.006 * T, 0.038 * T, 0.016 * T); c.fillStyle = "#99a"; c.fillRect(bx + 0.008 * T, by + 0.032 * T, 0.034 * T, 0.006 * T); c.fillRect(bx + 0.008 * T, by + 0.045 * T, 0.022 * T, 0.006 * T); }

  /* ---------------- head ---------------- */
  c.save(); c.translate(hx, hy); c.rotate(headTilt); c.translate(-hx, -hy);
  // back hair (behind the head)
  c.strokeStyle = INK; c.lineWidth = OL * 0.85; c.fillStyle = hairFill;
  if (hair === "long" || hair === "bob") { const low = hair === "long" ? 0.17 * T : 0.06 * T, wd = hair === "long" ? 1.07 : 1.09; c.beginPath(); c.moveTo(hx - a * wd, hy - 0.02 * T); c.quadraticCurveTo(hx - a * (wd + 0.06) + lag, hy + low * 0.6, hx - a * 0.78 + lag, hy + low); c.quadraticCurveTo(hx + lag, hy + low * 0.86, hx + a * 0.78 + lag, hy + low); c.quadraticCurveTo(hx + a * (wd + 0.06) + lag, hy + low * 0.6, hx + a * wd, hy - 0.02 * T); c.ellipse(hx, hy - 0.02 * T, a * wd, b * 1.1, 0, 0, Math.PI, true); c.closePath(); c.fill(); c.stroke(); }
  if (hair === "pony") { c.save(); c.translate(hx - a * 0.92, hy - b * 0.35); c.rotate(-0.45 + lag * 2 / T); c.beginPath(); c.ellipse(-0.035 * T, 0.06 * T, 0.042 * T, 0.09 * T, 0.25, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); }
  // the white head with soft inner edge shading
  const headCol = look.headColor ?? "#ffffff";
  c.fillStyle = headCol; ell(a, b); c.fill();
  c.save(); ell(a, b); c.clip();
  const hg = c.createRadialGradient(hx - a * 0.28, hy - b * 0.32, a * 0.5, hx, hy, a * 1.08); hg.addColorStop(0, "rgba(120,130,170,0)"); hg.addColorStop(0.72, "rgba(120,130,170,0)"); hg.addColorStop(1, "rgba(110,120,165,.30)");
  c.fillStyle = hg; c.fillRect(hx - a, hy - b, a * 2, b * 2);
  if (nerv > 0.2 || m === "shock" || m === "worry" || m === "laugh") { c.fillStyle = `rgba(255,110,120,${0.16 + nerv * 0.18})`; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(hx + s * 0.1 * T + (p.lookX ?? 0) * 0.03 * T, hy + 0.04 * T, 0.03 * T, 0.016 * T, 0, 0, Math.PI * 2); c.fill(); } }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = OL * 1.05; ell(a, b); c.stroke();
  // front hair
  drawHairFront(c, hair, hairFill, hx, hy, a, b, T, OL);
  // face
  drawFace(c, look, p, m, hx, hy, T, tsec, seed, talk, openK);
  // hats + accessories over the hair
  drawHat(c, look, hx, hy, a, b, T, OL);
  if (look.headset) { c.strokeStyle = "#2b3350"; c.lineWidth = 0.016 * T; c.beginPath(); c.ellipse(hx, hy, a * 1.04, b * 1.06, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.strokeStyle = INK; c.lineWidth = 0.007 * T; c.fillStyle = look.headset; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(hx + s * a * 0.98, hy + 0.005 * T, 0.022 * T, 0.034 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); } c.lineWidth = 0.008 * T; c.beginPath(); c.moveTo(hx + a * 0.98, hy + 0.025 * T); c.quadraticCurveTo(hx + a * 0.85, hy + 0.1 * T, hx + 0.05 * T, hy + 0.088 * T); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(hx + 0.048 * T, hy + 0.088 * T, 0.011 * T, 0, Math.PI * 2); c.fill(); }
  // sweat: drops sliding down + flung drops
  const sw = p.sweat ?? 0;
  if (sw > 0) {
    c.fillStyle = "#9bdcff"; c.strokeStyle = "#3f8fc4"; c.lineWidth = 0.004 * T;
    for (let k = 0; k < 3; k++) { const u = ((p.t * 0.035 + k / 3) % 1), x = hx + a * (0.82 + 0.08 * k) * (k % 2 ? -1 : 1), y = hy - b * 0.55 + u * b * 1.3, r = (1 - u * 0.5) * 0.017 * T * sw; c.beginPath(); c.moveTo(x, y - r * 1.6); c.quadraticCurveTo(x + r, y, x, y + r * 0.6); c.quadraticCurveTo(x - r, y, x, y - r * 1.6); c.fill(); c.stroke(); }
    if (sw > 0.6) for (let k = 0; k < 2; k++) { const u = ((p.t * 0.06 + k * 0.5) % 1), dir = k ? -1 : 1, x = hx + dir * (a + u * 0.1 * T), y = hy - b * 0.5 - Math.sin(u * Math.PI) * 0.06 * T + u * u * 0.09 * T; c.globalAlpha = 1 - u; c.beginPath(); c.arc(x, y, 0.009 * T, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
  }
  c.restore();

  /* ---------------- arms (in front) + small rounded hands ---------------- */
  const mode = p.arms ?? "down", ak = p.armK ?? 1;
  const shY = Y(0.655) - bob - breath;
  for (const s of [-1, 1]) {
    const sx = cx + s * (tw / 2 - 0.012 * T);
    const swing = moving ? Math.sin(w! + (s > 0 ? 0 : Math.PI)) * 0.06 * T * amp : 0;
    let ex = cx + s * (tw / 2 + 0.045 * T) + swing, ey = Y(0.41) - bob, bend = 0.028 * T;
    const target = (tx: number, ty: number) => { ex += (tx - ex) * ak; ey += (ty - ey) * ak; };
    if (mode === "up") target(cx + s * 0.2 * T, Y(0.99));
    if (mode === "head") { target(hx + s * a * 0.98, hy + 0.01 * T); bend = 0.05 * T; }
    if (mode === "chest") target(cx + s * 0.03 * T, Y(0.58));
    if (mode === "hold") target(cx + s * 0.1 * T, Y(0.52));
    if (mode === "box") target(cx + s * 0.16 * T, Y(0.5));
    if (mode === "shrug") target(cx + s * 0.22 * T, Y(0.62));
    if (mode === "point" && s > 0) target(cx + 0.34 * T, Y(0.66));
    const ik = s > 0 ? p.armR : p.armL, ikK = s > 0 ? (p.armRK ?? 1) : (p.armLK ?? 1);
    if (ik) { const tx = cx + ik[0] * H, ty = (0.983 - ik[1]) * H; ex += (tx - ex) * ikK; ey += (ty - ey) * ikK; bend = 0.03 * T; }
    const tremble = nerv ? Math.sin(p.t * 3.1 + s) * 0.006 * T * nerv : 0; ex += tremble; ey += tremble * 0.6;
    const mx = (sx + ex) / 2, my2 = (shY + ey) / 2; // elbow bends outward (away from the body) and slightly down
    c.strokeStyle = INK; c.lineWidth = LW * 0.92; c.beginPath(); c.moveTo(sx, shY); c.quadraticCurveTo(mx + s * bend, my2 + bend * 0.35, ex, ey); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.ellipse(ex, ey, 0.02 * T, 0.018 * T, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

/* ---------------- outfits (drawn inside the clipped capsule) ---------------- */
function drawOutfit(c: CanvasRenderingContext2D, look: Look, cx: number, tw: number, T: number, Y: (f: number) => number, dy: number, p: Pose, w: number, amp: number) {
  const o = look.outfit ?? "shirt", y = (f: number) => Y(f) - dy;
  c.strokeStyle = INK; c.lineWidth = 0.008 * T;
  const buttons = (fs: number[], col = INK) => { c.fillStyle = col; for (const f of fs) { c.beginPath(); c.arc(cx, y(f), 0.008 * T, 0, Math.PI * 2); c.fill(); } };
  const pattern = (kind: string | undefined, col: string) => {
    if (!kind) return; c.save(); c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = 0.006 * T;
    if (kind === "plaid") { for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(cx + i * 0.03 * T, y(0.8)); c.lineTo(cx + i * 0.03 * T, y(0.3)); c.stroke(); } for (let f = 0.34; f < 0.78; f += 0.04) { c.beginPath(); c.moveTo(cx - tw, y(f)); c.lineTo(cx + tw, y(f)); c.stroke(); } }
    if (kind === "quilt") { for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(cx + i * 0.04 * T - 0.25 * T, y(0.3)); c.lineTo(cx + i * 0.04 * T + 0.25 * T, y(0.8)); c.stroke(); c.beginPath(); c.moveTo(cx + i * 0.04 * T + 0.25 * T, y(0.3)); c.lineTo(cx + i * 0.04 * T - 0.25 * T, y(0.8)); c.stroke(); } }
    if (kind === "stripes") { c.lineWidth = 0.014 * T; for (let f = 0.36; f < 0.78; f += 0.05) { c.beginPath(); c.moveTo(cx - tw, y(f)); c.lineTo(cx + tw, y(f)); c.stroke(); } }
    c.restore();
  };
  const belt = (col: string) => { c.fillStyle = col; c.fillRect(cx - tw, y(0.43), tw * 2, 0.03 * T); c.strokeRect(cx - tw, y(0.43), tw * 2, 0.03 * T); c.fillStyle = "#ffc23a"; c.fillRect(cx - 0.018 * T, y(0.433), 0.036 * T, 0.036 * T); c.strokeRect(cx - 0.018 * T, y(0.433), 0.036 * T, 0.036 * T); };
  pattern(look.pattern, look.patternColor ?? "#2b1a10");
  if (o === "suit" || o === "blazer") {
    c.fillStyle = look.shirt ?? "#f4f4f4"; c.beginPath(); c.moveTo(cx - 0.05 * T, y(0.74)); c.lineTo(cx + 0.05 * T, y(0.74)); c.lineTo(cx, y(0.55)); c.closePath(); c.fill(); c.stroke();
    if (look.tie && o === "suit") { const sway = Math.sin(p.t * 0.2) * 0.004 * T + Math.sin(w) * 0.008 * T * amp; c.fillStyle = look.tie; c.beginPath(); c.moveTo(cx - 0.012 * T, y(0.70)); c.lineTo(cx + 0.012 * T, y(0.70)); c.lineTo(cx + 0.02 * T + sway, y(0.52)); c.lineTo(cx + sway, y(0.5)); c.lineTo(cx - 0.02 * T + sway, y(0.52)); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.14)"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.11 * T, y(0.75)); c.lineTo(cx + s * 0.05 * T, y(0.74)); c.lineTo(cx + s * 0.004 * T, y(0.55)); c.lineTo(cx + s * 0.06 * T, y(0.62)); c.closePath(); c.fill(); c.stroke(); }
    buttons([0.5, 0.45]);
    c.fillStyle = "rgba(255,255,255,.6)"; c.fillRect(cx - tw * 0.36, y(0.62), 0.03 * T, 0.01 * T);
  } else if (o === "leather") {
    c.fillStyle = "#eceef5"; c.beginPath(); c.moveTo(cx - 0.05 * T, y(0.74)); c.lineTo(cx + 0.05 * T, y(0.74)); c.lineTo(cx, y(0.58)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#3a3d4a"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.12 * T, y(0.76)); c.lineTo(cx + s * 0.01 * T, y(0.6)); c.lineTo(cx + s * 0.016 * T, y(0.3)); c.lineTo(cx + s * 0.2 * T, y(0.3)); c.closePath(); c.fill(); c.stroke(); }
    c.strokeStyle = "#9aa0b8"; c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(cx - 0.014 * T, y(0.55)); c.lineTo(cx - 0.016 * T, y(0.36)); c.stroke();
  } else if (o === "hoodie") {
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(cx, y(0.735), 0.13 * T, 0.04 * T, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 0.006 * T; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.02 * T, y(0.7)); c.lineTo(cx + s * 0.024 * T, y(0.6)); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(cx + s * 0.024 * T, y(0.6), 0.007 * T, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = INK; c.lineWidth = 0.007 * T; c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.roundRect(cx - 0.075 * T, y(0.52), 0.15 * T, 0.08 * T, 0.02 * T); c.fill(); c.stroke();
  } else if (o === "labcoat") {
    c.fillStyle = look.shirt ?? "#7ab8ff"; c.beginPath(); c.moveTo(cx - 0.035 * T, y(0.74)); c.lineTo(cx + 0.035 * T, y(0.74)); c.lineTo(cx, y(0.6)); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(cx - 0.08 * T, y(0.75)); c.lineTo(cx - 0.004 * T, y(0.58)); c.lineTo(cx - 0.004 * T, y(0.3)); c.moveTo(cx + 0.08 * T, y(0.75)); c.lineTo(cx + 0.004 * T, y(0.58)); c.stroke();
    c.lineWidth = 0.006 * T; c.strokeRect(cx + 0.03 * T, y(0.5), 0.05 * T, 0.04 * T); c.strokeRect(cx - 0.08 * T, y(0.5), 0.05 * T, 0.04 * T); c.strokeRect(cx + 0.03 * T, y(0.66), 0.045 * T, 0.035 * T);
    c.fillStyle = "#2f6bff"; c.fillRect(cx + 0.04 * T, y(0.69), 0.008 * T, 0.035 * T); c.fillStyle = "#e5233a"; c.fillRect(cx + 0.055 * T, y(0.68), 0.008 * T, 0.028 * T);
  } else if (o === "scrubs") {
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.moveTo(cx - 0.04 * T, y(0.74)); c.lineTo(cx, y(0.64)); c.lineTo(cx + 0.04 * T, y(0.74)); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 0.006 * T; c.strokeRect(cx - 0.085 * T, y(0.62), 0.045 * T, 0.04 * T);
  } else if (o === "uniform") {
    c.lineWidth = 0.006 * T; for (const s of [-1, 1]) { c.strokeRect(cx + s * 0.055 * T - 0.025 * T, y(0.645), 0.05 * T, 0.045 * T); c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(cx + s * 0.055 * T - 0.025 * T, y(0.645), 0.05 * T, 0.014 * T); }
    c.beginPath(); c.moveTo(cx, y(0.72)); c.lineTo(cx, y(0.44)); c.stroke(); buttons([0.66, 0.6, 0.54, 0.48], "#ffc23a");
    const bx = cx - 0.06 * T, by = y(0.69); c.fillStyle = look.badge ?? "#ffc23a"; c.lineWidth = 0.005 * T; c.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.01 * T : 0.022 * T; c.lineTo(bx + Math.cos(an) * r, by + Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke();
    belt(look.belt ?? "#1b1b2a");
  } else if (o === "vest") {
    c.fillStyle = look.shirt ?? "#f4efe2"; c.beginPath(); c.moveTo(cx - 0.04 * T, y(0.76)); c.lineTo(cx + 0.04 * T, y(0.76)); c.lineTo(cx + 0.012 * T, y(0.3)); c.lineTo(cx - 0.012 * T, y(0.3)); c.closePath(); c.fill(); c.stroke();
    buttons([0.6, 0.52, 0.44], "#5a3420");
  } else if (o === "tunic") {
    c.fillStyle = "rgba(0,0,0,.15)"; c.beginPath(); c.ellipse(cx, y(0.74), 0.09 * T, 0.03 * T, 0, 0, Math.PI * 2); c.fill();
    if (!look.pattern) pattern("quilt", "rgba(0,0,0,.6)"); belt(look.belt ?? "#5a3420");
  } else {
    c.fillStyle = "rgba(255,255,255,.35)"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.005 * T, y(0.725)); c.lineTo(cx + s * 0.06 * T, y(0.735)); c.lineTo(cx + s * 0.03 * T, y(0.69)); c.closePath(); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(cx, y(0.71)); c.lineTo(cx, y(0.4)); c.stroke(); buttons([0.64, 0.56, 0.48]); c.lineWidth = 0.006 * T; c.strokeRect(cx - 0.085 * T, y(0.63), 0.045 * T, 0.04 * T);
  }
  if (look.belt && o !== "uniform" && o !== "tunic") belt(look.belt);
}

/* ---------------- hair (front cap) ---------------- */
function drawHairFront(c: CanvasRenderingContext2D, hair: string, fill: string, hx: number, hy: number, a: number, b: number, T: number, OL: number) {
  if (hair === "none") return;
  c.fillStyle = fill; c.strokeStyle = INK; c.lineWidth = OL * 0.85;
  const top = (t0: number, t1: number) => c.ellipse(hx, hy, a * 1.02, b * 1.03, 0, t0, t1);
  c.beginPath();
  if (hair === "short" || hair === "grey" || hair === "messy") {
    top(Math.PI * 1.08, Math.PI * 1.92);
    const n = hair === "messy" ? 7 : 5, edgeY = hy - 0.075 * T; const x0 = hx + a * Math.cos(Math.PI * 1.92) * 1.02, x1 = hx + a * Math.cos(Math.PI * 1.08) * 1.02;
    for (let i = 1; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, xm = x0 + (x1 - x0) * (u - 0.5 / n); c.quadraticCurveTo(xm, edgeY + (hair === "messy" ? (i % 2 ? 0.035 : -0.005) : 0.02) * T, x, edgeY - (i === n ? -0.02 * T : 0.004 * T)); }
    c.closePath(); c.fill(); c.stroke();
    if (hair === "messy") { c.beginPath(); for (let i = 0; i < 4; i++) { const x = hx - 0.06 * T + i * 0.04 * T; c.moveTo(x - 0.012 * T, hy - b * 0.98); c.lineTo(x + (i % 2 ? 0.02 : -0.01) * T, hy - b - 0.035 * T); c.lineTo(x + 0.014 * T, hy - b * 0.97); } c.fill(); c.stroke(); }
  } else if (hair === "swept") {
    top(Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(hx + 0.02 * T, hy - 0.11 * T, hx - 0.03 * T, hy - 0.06 * T); c.quadraticCurveTo(hx - 0.09 * T, hy - 0.1 * T, hx - a * 1.0, hy - 0.04 * T); c.closePath(); c.fill(); c.stroke();
  } else if (hair === "bob" || hair === "long" || hair === "pony") {
    top(Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(hx + a * 0.7, hy - 0.06 * T, hx + 0.02 * T, hy - 0.075 * T); c.quadraticCurveTo(hx - a * 0.6, hy - 0.085 * T, hx - a * 1.02, hy - 0.01 * T); c.closePath(); c.fill(); c.stroke();
    if (hair === "pony") { c.fillStyle = "#ff4fa0"; c.beginPath(); c.arc(hx - a * 0.93, hy - b * 0.4, 0.016 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }
  }
  c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 0.008 * T; c.beginPath(); c.ellipse(hx, hy, a * 0.8, b * 0.82, 0, Math.PI * 1.25, Math.PI * 1.45); c.stroke(); c.strokeStyle = INK;
}

/* ---------------- hats ---------------- */
function drawHat(c: CanvasRenderingContext2D, look: Look, hx: number, hy: number, a: number, b: number, T: number, OL: number) {
  if (!look.hat) return; const st = look.hatStyle ?? "dome"; c.fillStyle = look.hat; c.strokeStyle = INK; c.lineWidth = OL * 0.9;
  if (st === "dome") { c.beginPath(); c.ellipse(hx, hy, a * 1.04, b * 1.05, 0, Math.PI * 1.03, Math.PI * 1.97); c.quadraticCurveTo(hx, hy - 0.085 * T, hx - a * 1.04, hy - b * 0.15); c.closePath(); c.fill(); c.stroke(); }
  if (st === "hardhat") { c.beginPath(); c.ellipse(hx, hy - 0.06 * T, a * 1.06, 0.15 * T, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.roundRect(hx - a * 1.22, hy - 0.075 * T, a * 2.44, 0.026 * T, 0.012 * T); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(hx - 0.012 * T, hy - 0.2 * T, 0.024 * T, 0.12 * T); }
  if (st === "cap") { c.beginPath(); c.ellipse(hx, hy - 0.07 * T, a * 1.02, 0.13 * T, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#1b1b2a"; c.beginPath(); c.ellipse(hx + a * 0.55, hy - 0.072 * T, a * 0.75, 0.02 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); if (look.hatBand) { c.fillStyle = look.hatBand; c.fillRect(hx - a, hy - 0.1 * T, a * 2, 0.022 * T); c.strokeRect(hx - a, hy - 0.1 * T, a * 2, 0.022 * T); } c.fillStyle = "#ffc23a"; c.beginPath(); c.arc(hx, hy - 0.14 * T, 0.018 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }
  if (st === "brim") { c.beginPath(); c.moveTo(hx - 0.13 * T, hy - 0.11 * T); c.quadraticCurveTo(hx - 0.14 * T, hy - 0.25 * T, hx - 0.04 * T, hy - 0.245 * T); c.quadraticCurveTo(hx, hy - 0.225 * T, hx + 0.04 * T, hy - 0.245 * T); c.quadraticCurveTo(hx + 0.14 * T, hy - 0.25 * T, hx + 0.13 * T, hy - 0.11 * T); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = look.hatBand ?? "#1b1b2a"; c.fillRect(hx - 0.132 * T, hy - 0.15 * T, 0.264 * T, 0.03 * T); c.strokeRect(hx - 0.132 * T, hy - 0.15 * T, 0.264 * T, 0.03 * T);
    c.fillStyle = look.hat; c.beginPath(); c.ellipse(hx, hy - 0.115 * T, 0.26 * T, 0.035 * T, -0.04, 0, Math.PI * 2); c.fill(); c.stroke(); }
  if (st === "chef") { c.beginPath(); c.roundRect(hx - a * 0.78, hy - 0.2 * T, a * 1.56, 0.11 * T, 0.01 * T); c.fill(); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const x = hx - a * 0.62 + i * a * 0.41; c.moveTo(x + 0.06 * T, hy - 0.2 * T); c.arc(x, hy - 0.235 * T, 0.062 * T, 0, Math.PI * 2); } c.fill(); c.beginPath(); for (let i = 0; i < 4; i++) { const x = hx - a * 0.62 + i * a * 0.41; c.arc(x, hy - 0.235 * T, 0.062 * T, Math.PI * 0.85, Math.PI * 2.15); } c.stroke(); c.strokeStyle = "rgba(0,0,0,.15)"; c.beginPath(); c.moveTo(hx - a * 0.2, hy - 0.19 * T); c.lineTo(hx - a * 0.2, hy - 0.1 * T); c.moveTo(hx + a * 0.25, hy - 0.19 * T); c.lineTo(hx + a * 0.25, hy - 0.1 * T); c.stroke(); }
  if (st === "headband") { c.save(); c.beginPath(); c.ellipse(hx, hy, a * 1.03, b * 1.04, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = look.hat; c.fillRect(hx - a * 1.1, hy - 0.09 * T, a * 2.2, 0.03 * T); c.restore(); c.beginPath(); c.moveTo(hx - a * 1.0, hy - 0.09 * T); c.quadraticCurveTo(hx, hy - 0.1 * T, hx + a * 1.0, hy - 0.09 * T); c.moveTo(hx - a * 1.01, hy - 0.06 * T); c.quadraticCurveTo(hx, hy - 0.07 * T, hx + a * 1.01, hy - 0.06 * T); c.stroke(); c.fillStyle = look.hat; c.beginPath(); c.moveTo(hx - a, hy - 0.075 * T); c.lineTo(hx - a - 0.05 * T, hy - 0.03 * T); c.lineTo(hx - a - 0.02 * T, hy - 0.02 * T); c.closePath(); c.fill(); c.stroke(); }
}

/* ---------------- face: dot / half-lid eyes, thick brows, punchy mouths ---------------- */
function drawFace(c: CanvasRenderingContext2D, look: Look, p: Pose, m: Mood, hx: number, hy: number, T: number, tsec: number, seed: number, talk: boolean, openK: number) {
  const fx = (p.lookX ?? 0) * 0.035 * T, nerv = p.nerv ?? 0;
  const ex = 0.062 * T, eyY = hy + 0.002 * T, er = 0.016 * T;
  const dart = nerv ? Math.sin(p.t * 0.33) * 0.008 * T * nerv : 0;
  const bph = tsec * 0.35 + hash(seed) * 3; const bfr = bph - Math.floor(bph);
  const blink = (p.blink ?? true) && (bfr < 0.036 || (hash(Math.floor(bph) + seed) > 0.8 && bfr > 0.06 && bfr < 0.09)) && m !== "shock" && m !== "laugh" && m !== "grin";
  c.strokeStyle = INK; c.fillStyle = INK; c.lineCap = "round";
  const eye = (s: number) => {
    const x = hx + fx + dart + s * ex, yy = eyY;
    if (blink) { c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(x - er * 1.1, yy + er * 0.2); c.quadraticCurveTo(x, yy + er * 0.7, x + er * 1.1, yy + er * 0.2); c.stroke(); return; }
    if (m === "laugh" || m === "grin") { c.lineWidth = 0.012 * T; c.beginPath(); c.moveTo(x - er * 1.2, yy + er * 0.5); c.quadraticCurveTo(x, yy - er * 1.3, x + er * 1.2, yy + er * 0.5); c.stroke(); return; }
    if (m === "shock") { c.fillStyle = "#fff"; c.lineWidth = 0.009 * T; c.beginPath(); c.arc(x, yy, er * 1.9, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x + dart * 0.5, yy, er * 0.75, 0, Math.PI * 2); c.fill(); return; }
    const half = m === "deadpan" || m === "smirk" || m === "angry" || m === "focus";
    const rx = er * (m === "gulp" ? 0.8 : 0.95), ry = er * (m === "gulp" ? 1.1 : 1.35);
    c.fillStyle = INK; c.beginPath();
    if (half) { const tiltLid = m === "angry" ? s * -0.35 : m === "smirk" && s > 0 ? -0.15 : 0; c.ellipse(x, yy + ry * 0.15, rx * 1.05, ry * 0.85, 0, -tiltLid, Math.PI - tiltLid); c.closePath(); c.fill(); c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(x - rx * 1.5, yy + ry * 0.15 + Math.sin(-tiltLid) * rx * 1.5); c.lineTo(x + rx * 1.5, yy + ry * 0.15 - Math.sin(-tiltLid) * rx * 1.5); c.stroke(); }
    else if (m === "sad") { c.ellipse(x, yy + ry * 0.2, rx, ry * 0.8, 0, -s * 0.35, Math.PI - s * 0.35); c.closePath(); c.fill(); }
    else { c.ellipse(x, yy, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
    if (look.lashes) { c.strokeStyle = INK; c.lineWidth = 0.007 * T; for (let k = 0; k < 2; k++) { const an = -Math.PI / 2 + s * (0.75 + k * 0.4); c.beginPath(); c.moveTo(x + Math.cos(an) * er * 1.2, yy + Math.sin(an) * er * 1.3); c.lineTo(x + Math.cos(an) * er * 2.1, yy + Math.sin(an) * er * 2.1); c.stroke(); } }
  };
  eye(-1); eye(1);
  // thick short brows that carry the emotion: [raise, innerDown] per mood, per side
  const B: Record<Mood, [number, number, number, number]> = { smile: [0.004, -0.002, 0.004, -0.002], grin: [0.008, -0.004, 0.008, -0.004], laugh: [0.01, -0.005, 0.01, -0.005], shock: [0.022, -0.006, 0.022, -0.006], deadpan: [-0.006, 0.0, -0.006, 0.0], worry: [0.008, -0.014, 0.008, -0.014], sad: [0.004, -0.014, 0.004, -0.014], gulp: [0.01, -0.012, 0.01, -0.012], angry: [-0.004, 0.016, -0.004, 0.016], smirk: [-0.004, 0.006, 0.016, -0.008], focus: [-0.006, 0.01, -0.002, 0.008] };
  const lift = talk ? Math.pow(Math.max(0, Math.sin(tsec * 1.9 + seed)), 4) * 0.01 * T : 0;
  c.strokeStyle = INK; c.lineWidth = 0.021 * T;
  for (const s of [-1, 1]) {
    const [rs, ds] = s < 0 ? [B[m][0], B[m][1]] : [B[m][2], B[m][3]];
    const bx = hx + fx + s * ex * 1.02, by = eyY - 0.05 * T - rs * T - lift - (nerv ? Math.sin(p.t * 0.7 + s) * 0.003 * T : 0);
    const inner = bx - s * 0.028 * T, outer = bx + s * 0.03 * T;
    c.beginPath(); c.moveTo(inner, by + ds * T); c.quadraticCurveTo(bx, by - 0.006 * T + (ds * T) * 0.2, outer, by - ds * T * 0.6); c.stroke();
  }
  if (look.glasses) { c.strokeStyle = INK; c.lineWidth = 0.009 * T; c.fillStyle = "rgba(190,225,255,.22)"; for (const s of [-1, 1]) { c.beginPath(); c.arc(hx + fx + s * ex, eyY, 0.036 * T, 0, Math.PI * 2); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(hx + fx - ex + 0.036 * T, eyY); c.lineTo(hx + fx + ex - 0.036 * T, eyY); c.stroke(); }
  // mustache
  const mx = hx + fx * 1.1, my = hy + 0.078 * T;
  if (look.mustache) { c.fillStyle = look.mustache; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(mx, my - 0.03 * T); c.quadraticCurveTo(mx - 0.035 * T, my - 0.045 * T, mx - 0.065 * T, my - 0.012 * T); c.quadraticCurveTo(mx - 0.03 * T, my - 0.02 * T, mx, my - 0.018 * T); c.quadraticCurveTo(mx + 0.03 * T, my - 0.02 * T, mx + 0.065 * T, my - 0.012 * T); c.quadraticCurveTo(mx + 0.035 * T, my - 0.045 * T, mx, my - 0.03 * T); c.fill(); c.stroke(); }
  if (look.mask) { c.fillStyle = look.mask; c.lineWidth = 0.007 * T; c.beginPath(); c.roundRect(mx - 0.085 * T, my - 0.04 * T, 0.17 * T, 0.075 * T, 0.02 * T); c.fill(); c.stroke(); c.lineWidth = 0.004 * T; for (const k of [-0.015, 0.005, 0.022]) { c.beginPath(); c.moveTo(mx - 0.07 * T, my + k * T); c.lineTo(mx + 0.07 * T, my + k * T); c.stroke(); } return; }
  // mouth
  c.strokeStyle = INK; c.lineWidth = 0.013 * T;
  const dark = "#3a1020", tongue = "#ff6f8a";
  const openMouth = (wd: number, ht: number, teeth = false) => { c.fillStyle = dark; c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(mx - wd, my - ht * 0.15); c.quadraticCurveTo(mx, my - ht * 0.35, mx + wd, my - ht * 0.15); c.quadraticCurveTo(mx + wd * 0.9, my + ht, mx, my + ht); c.quadraticCurveTo(mx - wd * 0.9, my + ht, mx - wd, my - ht * 0.15); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = tongue; c.beginPath(); c.ellipse(mx, my + ht * 0.95, wd * 0.6, ht * 0.45, 0, 0, Math.PI * 2); c.fill(); if (teeth) { c.fillStyle = "#fff"; c.fillRect(mx - wd, my - ht * 0.4, wd * 2, ht * 0.4); } c.restore(); c.stroke(); };
  const teethBar = (wd: number, ht: number, curve: number) => { c.fillStyle = "#fff"; c.lineWidth = 0.01 * T; c.beginPath(); c.moveTo(mx - wd, my - ht / 2 - curve); c.quadraticCurveTo(mx, my - ht / 2 + curve, mx + wd, my - ht / 2 - curve); c.lineTo(mx + wd, my + ht / 2 - curve); c.quadraticCurveTo(mx, my + ht / 2 + curve, mx - wd, my + ht / 2 - curve); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(mx - wd, my - curve * 0.3); c.quadraticCurveTo(mx, my + curve * 0.8, mx + wd, my - curve * 0.3); for (let i = -2; i <= 2; i++) { const x = mx + i * wd * 0.38; c.moveTo(x, my - ht / 2 + curve * 0.6); c.lineTo(x, my + ht / 2 + curve * 0.6); } c.stroke(); };
  if (talk && openK > 0) {
    const k = openK, shape = Math.floor(hash(Math.floor(p.t / 3.4) + seed * 3) * 3);
    if (shape === 0) openMouth(0.035 * T + k * 0.012 * T, 0.012 * T + k * 0.03 * T);
    else if (shape === 1) { c.fillStyle = dark; c.lineWidth = 0.011 * T; c.beginPath(); c.ellipse(mx, my + 0.008 * T, 0.018 * T + k * 0.006 * T, 0.012 * T + k * 0.022 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    else openMouth(0.045 * T, 0.01 * T + k * 0.022 * T, true);
    return;
  }
  c.beginPath();
  if (m === "smile") { c.moveTo(mx - 0.042 * T, my - 0.004 * T); c.quadraticCurveTo(mx, my + 0.034 * T, mx + 0.042 * T, my - 0.004 * T); c.stroke(); }
  else if (m === "grin") teethBar(0.055 * T, 0.036 * T, 0.008 * T);
  else if (m === "laugh") openMouth(0.055 * T, 0.05 * T, true);
  else if (m === "shock") { c.fillStyle = dark; c.lineWidth = 0.011 * T; c.ellipse(mx, my + 0.01 * T, 0.026 * T, 0.038 * T, 0, 0, Math.PI * 2); c.fill(); c.save(); c.clip(); c.fillStyle = tongue; c.beginPath(); c.ellipse(mx, my + 0.045 * T, 0.02 * T, 0.016 * T, 0, 0, Math.PI * 2); c.fill(); c.restore(); c.beginPath(); c.ellipse(mx, my + 0.01 * T, 0.026 * T, 0.038 * T, 0, 0, Math.PI * 2); c.stroke(); }
  else if (m === "deadpan") { c.moveTo(mx - 0.03 * T, my + 0.006 * T); c.lineTo(mx + 0.03 * T, my + 0.006 * T); c.stroke(); }
  else if (m === "worry" || m === "sad") { const wob = nerv ? Math.sin(p.t * 1.9) * 0.004 * T : 0; c.moveTo(mx - 0.034 * T, my + 0.018 * T); c.quadraticCurveTo(mx - 0.012 * T, my - 0.004 * T + wob, mx, my + 0.008 * T); c.quadraticCurveTo(mx + 0.014 * T, my + 0.018 * T - wob, mx + 0.034 * T, my + (m === "sad" ? 0.018 : 0.004) * T); c.stroke(); }
  else if (m === "gulp") { c.fillStyle = dark; c.lineWidth = 0.009 * T; c.ellipse(mx + Math.sin(p.t * 0.9) * 0.003 * T, my + 0.008 * T, 0.012 * T, 0.016 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
  else if (m === "angry") teethBar(0.045 * T, 0.03 * T, -0.007 * T);
  else if (m === "smirk") { c.moveTo(mx - 0.04 * T, my + 0.008 * T); c.quadraticCurveTo(mx + 0.01 * T, my + 0.02 * T, mx + 0.045 * T, my - 0.014 * T); c.stroke(); c.lineWidth = 0.008 * T; c.beginPath(); c.moveTo(mx + 0.04 * T, my - 0.022 * T); c.lineTo(mx + 0.05 * T, my - 0.006 * T); c.stroke(); }
  else if (m === "focus") { c.moveTo(mx - 0.032 * T, my + 0.004 * T); c.lineTo(mx + 0.03 * T, my + 0.004 * T); c.stroke(); c.fillStyle = tongue; c.lineWidth = 0.008 * T; c.beginPath(); c.ellipse(mx + 0.024 * T, my + 0.018 * T, 0.014 * T, 0.017 * T, 0.3, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(mx + 0.024 * T, my + 0.01 * T); c.lineTo(mx + 0.027 * T, my + 0.022 * T); c.stroke(); c.beginPath(); c.moveTo(mx - 0.032 * T, my + 0.004 * T); c.lineTo(mx + 0.012 * T, my + 0.004 * T); c.stroke(); }
}
