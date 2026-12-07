// 2D stick-figure puppet v6 — "big white head" proportions (see rules/STYLE-SPEC.md §Characters).
// Canvas layout (fractions of character height T, measured up from the feet; T = 0.898 of the billboard height so hats/raised hands fit):
//   legs 0 -> 0.37 (slim curved sticks + angled stick feet) · torso capsule 0.355 -> 0.76 (top hidden under the head, ~35 % visible)
//   head oval 0.70 -> 1.00 (30 %, 1.1x wider than tall, sits straight on the torso, no neck)
// v7: signature traits (hair silhouettes, eyewear, beards, outfits, wearable brand logos, build/posture) for figures.ts caricatures.
// IK hand targets (armR / armL) keep the v3–v5 contract: [x, y] in BILLBOARD-height units (x from the body centre, y from the feet),
// so every prop placed with extra.hand() stays glued to the drawn hand. Feet stay on canvas y = 0.983 H (zero floor sinking).
// v8 (default style): warm-charcoal ink (INK8 #1e1714, thicker, round caps/joins), directional crescent shading on head + torso (Pose.lightDir),
// 2-segment IK knees + elbows, stances (stand | lean | sit | crawl | lie | dive), collar / tie-knot / lapel-notch / pocket micro-details,
// peak-beat FX (faceTint, steam, eyeFx). Pose.style = "v7" (or setPuppetStyle("v7")) reproduces the v7 drawing pixel-for-pixel.
import { drawLogo, getBrand } from "./logos";
export type Hair = "none" | "short" | "bob" | "swept" | "grey" | "long" | "pony" | "messy"
  /* v7 signature silhouettes */ | "swoop" | "pompadour" | "curly" | "curlyBig" | "wavy" | "slick" | "sidepart" | "tousled" | "buzz" | "bald" | "brushup"
  /* v8 */ | "tuft" | "bun"
  /* v9 shaded silhouettes */ | "spiky" | "afro";
export type Glasses = boolean /* true = round (v6) */ | "round" | "rect" | "wire" | "thick" | "aviator" | "shades";
import { anticipationStrike, easeOutCubic, springOver, breathSy, swayHipX, swayTorsoDeg, kneeFlexDeg, nodImpulse, workOsc, GAIT, LAG, DEG, STRIKE_IMPACT_U, Action, shiverJit } from "./motion";
export type { Action } from "./motion";
export type Look = {
  skin: string; /* kept for compatibility; heads are white in v6 (use headColor to tint) */ body: string;
  outfit?: "suit" | "leather" | "blazer" | "hoodie" | "shirt" | "labcoat" | "scrubs" | "uniform" | "vest" | "tunic" | /* v7 */ "moto" | "tee" | "sweater" | "polo" | "turtleneck" | "zipshirt" | /* v8 */ "jumpsuit" | /* v9 layered workwear */ "overalls" | "hivis" | "dress" | /* v10.1 winter */ "puffer"; tie?: string; shirt?: string;
  hair?: Hair; hairColor?: string; hairTemple?: string /* greying temples colour (brushup/slick/sidepart/tousled/pompadour/curly) */; glasses?: Glasses; glassesColor?: string; badge?: string;
  hat?: string; hatStyle?: "dome" | "brim" | "cap" | "hardhat" | "headband" | "chef" | "crown" | /* v8 */ "peaked" | /* v10.1 winter */ "beanie"; hatBand?: string; shoe?: string;
  lashes?: boolean; headset?: string; mask?: string; belt?: string; pattern?: "plaid" | "quilt" | "stripes" | /* v9 */ "tartan" | "check" | "dots" | "floral"; patternColor?: string; mustache?: string; headColor?: string;
  /* ---- v7 signature traits (figures.ts presets) ---- */
  beard?: string; beardStyle?: "stubble" | "short" | "full" | "goatee"; // beard colour + cut
  neck?: "crew" | "v" | "shawl";          // sweater neckline (shirt = colour of what shows underneath)
  tieLen?: number;                         // 1 = normal; 1.6-1.9 = oversized long tie (jacket worn open)
  lapelPin?: "flag" | string;              // tiny US-flag pin or a colour dot on the left lapel
  chain?: string;                          // neck chain colour (e.g. gold "#e9b93a")
  chestLogo?: string; chestLogoBig?: boolean; // brand id from logos.tsx printed on the chest (small left-chest or big centred)
  lanyard?: string;                        // brand id: lanyard + badge card with the logo
  hatLogo?: string; hatLogoTone?: "color" | "colorDark" | "white" | "black"; // brand id on a hardhat / cap front
  bodyScale?: number;                      // build: torso width (0.88 slim .. 1.18 broad); head follows slightly
  posture?: number;                        // -0.5 chest-out .. 0 neutral .. 0.6 hunched (adds to Pose.hunch)
  headW?: number; headH?: number;          // head shape tweak (keep within 0.94..1.08 to stay on-model)
  eyeScale?: number; browScale?: number;   // eye size (0.85..1.2), brow weight
  /* ---- v8 micro-details ---- */
  pen?: string;                            // pen clipped in the breast pocket (shirt / zipshirt / uniform / labcoat), colour of the cap
  pocketSquare?: string;                   // suit / blazer: folded pocket square in the breast pocket (colour)
  torso?: "capsule" | "bean";              // v8 body shape: bean = egg torso, narrow shoulders + round wide bottom
  lower?: string;                          // v8 two-tone: trousers / tied-down jumpsuit colour below the waist (tank-top look)
  headlamp?: string;                       // v8 headlamp band colour (lamp + glowing lens on the forehead)
  /* ---- v9 layered workwear ---- */
  over?: string;                           // v9 outer layer colour: overalls denim (default #3f63a8) / hi-vis vest (default #ff7a1a)
  trim?: string;                           // v9 reflective tape (hivis, default silver) / overalls stitching (default amber)
  /* ---- v10.1 winter ---- */
  scarf?: string;                          // knit scarf wrapped under the chin + a fringed tail that trails the body (colour; scarfStripe = stripe colour)
  scarfStripe?: string;
};
export type Arms = "down" | "up" | "hold" | "point" | "head" | "chest" | "box" | "shrug";
export type Mood = "grin" | "smile" | "shock" | "deadpan" | "worry" | "angry" | "laugh" | "gulp" | "smirk" | "focus" | "sad" | "pout" | "beam" | /* v10.1 */ "sleep" | "drowsy";
export type Pose = {
  t: number /* frame */; walk?: number /* phase radians (= distance * WALK) */; speed?: number /* 0..1 stride */; mood?: Mood;
  arms?: Arms; armK?: number; armR?: [number, number]; armL?: [number, number]; armRK?: number; armLK?: number;
  nerv?: number; sweat?: number; squash?: number; tilt?: number; lookX?: number; flip?: boolean; hunch?: number; air?: number;
  vanish?: number /* 0..1 cartoon vanish; >=1 draws nothing */;
  talking?: boolean /* animated mouth shapes, head nods/tilts, brow lifts */; blink?: boolean /* natural blinks ~0.35/s (default on) */; seed?: number;
  gesture?: number /* 0..1 talking hand beats (only arms left at "down" without IK) */;
  /* ---- v8 ---- */
  style?: PuppetStyle /* "v7" = exact legacy drawing; default from setPuppetStyle() ("v8") */;
  lightDir?: -1 | 0 | 1 /* key-light side for the crescent shading: -1 screen-left (default), 1 screen-right, 0 front/top. Match the scene key light */;
  stance?: Stance /* posture mode (v8 only). sit: hips on a seat of height `seat`; crawl / lie / dive need the wide billboard (kit Person does it) */;
  lean?: number /* radians: lean stance torso angle (+ toward the facing side, - backward; default 0.3), sit recline, crawl/dive pitch offset */;
  seat?: number /* sit: seat-top height as a fraction of the character height (default 0.2; kit.seatFrac(worldY, h) converts) */;
  faceTint?: string /* PEAK FX: colour filling the head from the chin (rage "#c8102e", fury "#7a2ad8", embarrassment "#ff6f8a") */;
  steam?: number /* PEAK FX: 0..1 ear-steam puffs + whistle jets */;
  eyeFx?: EyeFx /* PEAK FX: glowRed | glowGold | spiral | arrows (replaces the eyes) */;
  /* ---- v9 ---- */
  hipHand?: "L" | "R" | "both" /* v9: knuckles on the hip, elbow out (asymmetric working pose; the other hand can grip a part with armR/armL) */;
  /* ---- v10 kinematic action drivers (style "v10" only; see motion.ts) ---- */
  action?: Action /* idle | talk | weld | saw | hammer | work | slam | throw | pull | push | walk | run */;
  actT?: number /* seconds since the action started (slam / throw: u = actT / actDur) */; actDur?: number /* slam / throw length, s (default 1) */;
  actStop?: number /* pull / push: time (s, same clock as Pose.t / 30) when the lever / object hits its stop -> spring snap-back */; actK?: number /* 0..1 action weight */;
  /* ---- v10.1 winter ---- */
  snow?: number /* 0..1 snow piled on the head / hat top and the shoulders */; coldBreath?: number /* 0..1 breath-vapour puffs from the mouth (cold air) */;
};
export type PuppetStyle = "v7" | "v8" | /* v10 = v8 drawing + living kinematic rig */ "v10";
export type Stance = "stand" | "lean" | "sit" | "crawl" | "lie" | "dive" | "prone" | /* v9 */ "wide" | "run";
export type EyeFx = "glowRed" | "glowGold" | "spiral" | "arrows";
type P2 = [number, number];
export const INK = "#0b0d1a";   // world / canvas ink (signs, props, v7 puppets)
export const INK8 = "#1e1714";  // v8 warm-charcoal puppet ink
let STYLE: PuppetStyle = "v8";
// whole-render default (e.g. call setPuppetStyle("v7") at the top of an old video's root before re-rendering a patch); Pose.style overrides
export const setPuppetStyle = (st: PuppetStyle) => { STYLE = st; };
let K = INK8; // ink of the puppet currently being drawn (set at the start of drawPuppet)
let LD = -1;   // v9: key-light side (canvas-local) of the puppet being drawn, for hair shading
const lum = (hex?: string) => { if (!hex || hex[0] !== "#") return 1; const h = hex.length === 4 ? hex.slice(1).split("").map((ch) => ch + ch).join("") : hex.slice(1, 7); const n = parseInt(h, 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const strHash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };

export function drawPuppet(c: CanvasRenderingContext2D, W: number, H: number, look: Look, p: Pose) {
  c.clearRect(0, 0, W, H); c.save();
  const vk = p.vanish ?? 0; if (vk >= 1) { c.restore(); return; }
  const sty = p.style ?? STYLE, v8 = sty !== "v7", v10 = sty === "v10"; K = v8 ? INK8 : INK;
  const feetY = H * 0.983, T = H * 0.898, cx = W / 2;
  if (vk > 0) { c.globalAlpha = 1 - vk * vk; c.translate(cx, feetY - vk * H * 0.12); c.scale(1 - 0.85 * vk, 1 + 0.55 * vk); c.translate(-cx, -feetY); }
  if (p.flip) { c.translate(W, 0); c.scale(-1, 1); }
  const nerv = p.nerv ?? 0, sq = p.squash ?? 0, tilt = p.tilt ?? 0, air = p.air ?? 0, hunch = (p.hunch ?? 0) + (look.posture ?? 0);
  const bs = look.bodyScale ?? 1;
  const jx = nerv > 0.5 ? Math.sin(p.t * 2.9) * 0.004 * T * (nerv - 0.5) * 2 : 0;
  c.translate(cx + jx, feetY); c.rotate(tilt); c.scale(1 - sq * 0.55, 1 + sq); c.translate(-cx, -feetY);
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = K;
  const Y = (f: number) => feetY - f * T;
  const w = p.walk, amp = p.speed ?? 0, moving = w !== undefined && amp > 0;
  const seed = p.seed ?? strHash(look.body + (look.hairColor ?? "") + (look.outfit ?? ""));
  const tsec = p.t / 30;
  const breath = Math.sin(p.t * 0.12) * 0.004 * T;
  const bob = moving ? Math.abs(Math.sin(w!)) * 0.014 * T * amp : 0;
  const LW = (v8 ? 0.0185 : 0.016) * T, OL = (v8 ? 0.0165 : 0.013) * T, m = (p.mood ?? "smile") as Mood;
  const tw = 0.23 * T * bs, torsoTop = Y(0.76) - bob - breath, torsoBot = Y(0.355) - bob, hipY = Y(0.385) - bob;
  const R10 = v10 ? rigV10(p, tsec, seed) : null; // v10 living rig
  if (R10 && (R10.sx !== 1 || R10.sy !== 1)) { c.translate(cx, feetY); c.scale(R10.sx, R10.sy); c.translate(-cx, -feetY); }

  /* ---------------- v8 stances: whole-figure turn (lie / dive) + upper-body transform (sit / lean / crawl) ---------------- */
  const st: Stance = v8 ? (p.stance ?? (R10?.wide ? "wide" : "stand")) : "stand";
  const bean = v8 && look.torso === "bean", half = bean ? tw * 0.58 : tw / 2; // widest half-width of the torso
  const hipL: P2 = [cx, hipY]; let wr = 0, wpC: P2 = hipL, ub = 0, hipC: P2 = hipL, headRot = 0, headDX = 0;
  const a0 = 0.165 * T * (look.headW ?? 1) * (1 + (bs - 1) * 0.15);
  if (st === "lie") { wr = -Math.PI / 2; wpC = [cx, feetY - half - OL * 0.5]; headRot = 0.22; headDX = a0 - half - OL * 0.5; }
  if (st === "dive") { wr = Math.PI / 2 - 0.12 + (p.lean ?? 0); wpC = [cx, feetY - (0.3 + air * 0.6) * T]; headRot = -0.3; }
  if (st === "prone") { wr = Math.PI / 2 + (p.lean ?? 0); wpC = [cx, feetY - half - OL * 0.5]; headRot = -0.55; headDX = half - a0 - 0.035 * T; }
  if (st === "sit") { hipC = [cx, Y((p.seat ?? 0.2) + 0.03)]; ub = p.lean ?? -0.04; headRot = -ub * 0.5; }
  if (st === "lean") { hipC = [cx, hipY + 0.022 * T]; ub = p.lean ?? 0.3; headRot = -ub * 0.4; }
  if (st === "crawl") { hipC = [cx, Y(0.205) - bob * 0.4]; ub = 1.2 + (p.lean ?? 0); headRot = -ub * 0.86; }
  if (st === "wide") { hipC = [cx, hipY + 0.024 * T]; } // v9 planted: feet apart, hips dropped, knees bowed out
  const runLift = st === "run" && moving ? 0.016 * T * amp * Math.abs(Math.cos(w!)) : 0;
  if (st === "run") { hipC = [cx, hipY - runLift + 0.012 * T]; ub = p.lean ?? 0.2; headRot = -ub * 0.55; } // v9 run: forward lean, flight bounce
  if (R10) { hipC = [hipC[0] + R10.hipX * T, hipC[1] + (R10.hipDrop - R10.bob) * T]; ub += R10.ub; headRot += R10.headRot; }
  const gait = R10?.gait && (st === "stand") ? R10.gait : undefined;
  // U: upper-body local -> leg frame, W: leg frame -> canvas. IK targets are canvas points, so arms use toLocal().
  const uf = (x: number, y: number): P2 => { const [u, v] = rot2(x - hipL[0], y - hipL[1], ub); return [u + hipC[0], v + hipC[1]]; };
  const toLocal = (x: number, y: number): P2 => { const [a2, b2] = rot2(x - wpC[0], y - wpC[1], -wr); const [u, v] = rot2(a2 + hipL[0] - hipC[0], b2 + hipL[1] - hipC[1], -ub); return [u + hipL[0], v + hipL[1]]; };
  const toCanvas = (x: number, y: number): P2 => { const [u, v] = uf(x, y); const [a2, b2] = rot2(u - hipL[0], v - hipL[1], wr); return [a2 + wpC[0], b2 + wpC[1]]; };
  if (wr) { c.translate(wpC[0], wpC[1]); c.rotate(wr); c.translate(-hipL[0], -hipL[1]); }

  /* ---------------- legs + angled stick feet ---------------- */
  if (!v8) for (const s of [-1, 1]) {
    const ph = moving ? Math.sin(w! + (s > 0 ? Math.PI : 0)) : 0, up = moving ? Math.max(0, Math.cos(w! + (s > 0 ? Math.PI : 0))) : 0;
    const hx = cx + s * 0.05 * T * (0.7 + 0.3 * bs);
    let fx = moving ? hx + ph * 0.12 * T * amp : hx + (s > 0 ? 0.03 : -0.015) * T;
    const fy = feetY - 0.012 * T - (moving ? up * 0.06 * T * amp : 0) - air * 0.08 * T;
    if (air) fx = hx + s * 0.02 * T;
    const knee = moving ? 0.035 * T * up : s > 0 ? 0.022 * T : -0.006 * T;
    const fa = moving ? -0.35 * up : 0.07; // foot pitch
    c.strokeStyle = K; c.lineWidth = LW; c.beginPath(); c.moveTo(hx, hipY);
    c.quadraticCurveTo((hx + fx) / 2 + knee + air * 0.05 * T, (hipY + fy) / 2, fx, fy);
    c.lineTo(fx + 0.072 * T * Math.cos(fa), fy + 0.072 * T * Math.sin(fa)); c.stroke();
  }
  else for (const s of [-1, 1]) { // v8: 2-segment legs (hip -> knee -> ankle), knees solved by 2-bone IK, bending toward the facing side
    const LL = 0.188 * T, ph = moving ? Math.sin(w! + (s > 0 ? Math.PI : 0)) : 0, up = moving ? Math.max(0, Math.cos(w! + (s > 0 ? Math.PI : 0))) : 0;
    let [hx0, hy0] = uf(cx + s * 0.05 * T * (0.7 + 0.3 * bs), hipY);
    let ax: number, ay: number, fa = 0.07, pref: P2 = [1, -0.15], knee: P2 | null = null, toe: P2 | null = null;
    if (st === "lean") { ax = hx0 + (s > 0 ? 0.1 : -0.14) * T + (moving ? ph * 0.07 * T * amp : 0); ay = feetY - 0.012 * T - (moving ? up * 0.04 * T * amp : 0); fa = s > 0 ? 0.07 : -0.3; }
    else if (st === "sit") { if (feetY - 0.012 * T - hy0 < 2 * LL * 0.97) { ax = hx0 + (0.2 + s * 0.012) * T; ay = feetY - 0.012 * T; fa = 0.04; } else { ax = hx0 + (0.1 + s * 0.02) * T; ay = hy0 + 2 * LL * 0.84; fa = 0.45; } pref = [1, -0.6]; }
    else if (st === "crawl") { knee = [hx0 + 0.015 * T + ph * 0.035 * T * amp, feetY - 0.018 * T - up * 0.03 * T * amp]; ax = knee[0] - 0.17 * T; ay = feetY - 0.022 * T - up * 0.012 * T; toe = [ax - 0.058 * T, ay - 0.014 * T]; }
    else if (st === "lie") { hx0 = cx - half + LW * 0.55 + (s > 0 ? 0.016 * T : 0); hy0 = hipY; ax = hx0; ay = s > 0 ? feetY - 0.075 * T : feetY - 0.012 * T; fa = 0.12; }
    else if (st === "prone") { hx0 = cx + half - LW * 0.55 - (s > 0 ? 0 : 0.016 * T); hy0 = hipY; const kick = Math.max(0, moving ? Math.sin(w! + (s > 0 ? 0 : Math.PI)) : s > 0 ? 0.6 : 0); ax = hx0 - kick * 0.05 * T; ay = feetY - 0.012 * T - kick * 0.11 * T; fa = 1.3; pref = [-1, 0]; }
    else if (st === "dive") { ax = hx0 + (s > 0 ? 0.004 : -0.09) * T; ay = s > 0 ? feetY + 0.012 * T : feetY - 0.07 * T; fa = 0.3; }
    else if (st === "wide") { ax = hx0 + s * 0.095 * T; ay = feetY - 0.012 * T; fa = s > 0 ? 0.12 : Math.PI - 0.12; pref = [s, -0.35]; }
    else if (st === "run") { const q = (w ?? 0) + (s > 0 ? Math.PI : 0), ph2 = Math.sin(q), up2 = Math.min(1, Math.max(0, (Math.cos(q) + 0.3) / 1.3)), k2 = moving ? amp : 0;
      ax = hx0 - 0.015 * T + ph2 * 0.16 * T * k2 - up2 * 0.05 * T * k2; ay = feetY - 0.012 * T - up2 * 0.15 * T * k2 - runLift * 0.4; fa = 0.07 + 0.75 * up2 * k2; pref = [1, -0.25]; }
    else if (gait) { // v10 gait FK: hip swing, swing-phase knee bend, stance foot planted on the floor
      const q = gait.phi + (s > 0 ? Math.PI : 0), th = gait.hip * Math.sin(q) * DEG, kn = (gait.knee * Math.pow(Math.max(0, Math.cos(q)), 1.3) + 4) * DEG, floor = feetY - 0.012 * T;
      const kx0 = hx0 + LL * Math.sin(th), ky0 = hy0 + LL * Math.cos(th); ax = kx0 + LL * Math.sin(th - kn); ay = ky0 + LL * Math.cos(th - kn);
      if (Math.cos(q) <= 0 || ay > floor) { ay = floor; } else knee = [kx0, ky0]; fa = 0.07 + 0.55 * Math.max(0, Math.cos(q)); }
    else { ax = moving ? hx0 + ph * 0.12 * T * amp : hx0 + (s > 0 ? 0.03 : -0.015) * T; ay = feetY - 0.012 * T - (moving ? up * 0.06 * T * amp : 0) - air * 0.08 * T; if (air) ax = hx0 + s * 0.02 * T; fa = moving ? -0.35 * up : 0.07; }
    if (R10 && !gait && !moving && (st === "stand" || st === "wide")) ax += cx + s * 0.05 * T * (0.7 + 0.3 * bs) - hx0; // v10: feet stay planted while the hips sway / lean
    const [kx, ky] = knee ?? limb2(hx0, hy0, ax, ay, LL, LL, pref[0], pref[1]);
    c.strokeStyle = K; c.lineWidth = LW; c.beginPath(); c.moveTo(hx0, hy0); c.lineTo(kx, ky); c.lineTo(ax, ay);
    if (toe) c.lineTo(toe[0], toe[1]); else c.lineTo(ax + 0.072 * T * Math.cos(fa), ay + 0.072 * T * Math.sin(fa)); c.stroke();
  }

  c.save(); if (ub || hipC[1] !== hipL[1] || hipC[0] !== hipL[0]) { c.translate(hipC[0], hipC[1]); c.rotate(ub); c.translate(-hipL[0], -hipL[1]); }
  /* ---------------- head geometry (needed for back hair) ---------------- */
  const talk = !!p.talking;
  const syl = talk ? Math.floor(p.t / 3.4) : 0;
  const openK = talk ? [0, 0.45, 0.8, 1, 0.65, 0.35][Math.floor(hash(syl + seed) * 6)] * (R10 ? R10.mouth : 1) : 0;
  const nod = talk ? Math.sin(tsec * 5.2 + seed) * 0.004 * T * openK + Math.sin(tsec * 1.3 + seed) * 0.005 * T : 0;
  const headTilt = talk ? Math.sin(tsec * 1.1 + seed) * 0.045 : 0;
  const a = 0.165 * T * (look.headW ?? 1) * (1 + (bs - 1) * 0.15), b = 0.15 * T * (look.headH ?? 1);
  const hx = cx + hunch * 0.02 * T + (p.lookX ?? 0) * 0.008 * T + headDX, hy = Y(0.85) - bob * 0.8 - breath + hunch * 0.015 * T + nod + (R10 ? R10.headDY * T : 0);
  const hc = look.hairColor ?? "#2a1a12", hair = look.hair ?? "none", hairFill = hair === "grey" ? "#a9aab4" : hc;
  const lag = Math.sin(p.t * 0.2) * 0.006 * T + (moving ? Math.sin(w! * 2) * 0.012 * T * amp : 0) - air * 0.012 * T - (R10 ? R10.hairTilt * 0.5 * T : 0);
  const ell = (rx: number, ry: number) => { c.beginPath(); c.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2); };
  // key-light side, kept world-consistent when the puppet is mirrored
  const ld = ((p.lightDir ?? -1) as number) * (p.flip ? -1 : 1); LD = ld;

  /* ---------------- torso capsule + outfit ---------------- */
  const torsoPath = (dx = 0, dy = 0) => { if (!bean) { c.roundRect(cx - tw / 2 + dx, torsoTop + dy, tw, torsoBot - torsoTop, [0.07 * T, 0.07 * T, tw / 2, tw / 2]); return; }
    const t0 = torsoTop + dy, b0 = torsoBot + dy, x = cx + dx, Hh = b0 - t0, wT = tw * 0.4, wB = half, my = t0 + Hh * 0.6; // v8 bean / egg body
    c.moveTo(x, t0); c.bezierCurveTo(x + wT * 1.25, t0, x + wB, my - Hh * 0.32, x + wB, my); c.bezierCurveTo(x + wB, my + Hh * 0.3, x + wB * 0.6, b0, x, b0);
    c.bezierCurveTo(x - wB * 0.6, b0, x - wB, my + Hh * 0.3, x - wB, my); c.bezierCurveTo(x - wB, my - Hh * 0.32, x - wT * 1.25, t0, x, t0); c.closePath(); };
  const capsule = () => { c.beginPath(); torsoPath(); };
  c.save(); if (R10) { c.translate(cx, hipY); c.scale(1 / Math.sqrt(R10.bSy), R10.bSy); c.translate(-cx, -hipY); } // v10 chest breathing (volume-preserving)
  c.fillStyle = look.body; capsule(); c.fill();
  c.save(); capsule(); c.clip();
  drawOutfit(c, look, cx, tw, T, Y, bob + breath, p, moving ? w! : 0, amp, v8);
  if (v8 && look.lower) { const yw = Y(0.47) - bob - breath; c.fillStyle = look.lower; c.fillRect(cx - tw, yw, tw * 2, torsoBot - yw + 0.02 * T); c.strokeStyle = K; c.lineWidth = 0.008 * T; c.beginPath(); c.moveTo(cx - tw, yw); c.lineTo(cx + tw, yw); c.stroke();
    c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(cx - tw, yw, tw * 2, 0.022 * T); if (look.outfit === "jumpsuit") { c.fillStyle = look.lower; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(cx + sd * 0.028 * T, yw + 0.004 * T, 0.03 * T, 0.018 * T, sd * 0.5, 0, Math.PI * 2); c.fill(); c.stroke(); } } }
  if (!v8) {
    const g = c.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0); g.addColorStop(0, "rgba(0,0,30,.05)"); g.addColorStop(0.55, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,30,.30)");
    c.fillStyle = g; c.fillRect(cx - tw, torsoTop, tw * 2, torsoBot - torsoTop);
    c.fillStyle = "rgba(255,255,255,.24)"; c.beginPath(); c.roundRect(cx - tw * 0.37, Y(0.70) - bob, tw * 0.1, Y(0.43) - Y(0.70), tw * 0.05); c.fill(); // highlight stripe
  } else { // v8 directional crescents: soft shadow on the unlit side, clean highlight on the lit side
    const capAt = (dx: number, dy: number) => torsoPath(dx, dy);
    const cres = (dx: number, dy: number, col: string, blur: number) => { c.save(); c.filter = `blur(${blur}px)`; c.fillStyle = col; c.beginPath(); c.rect(cx - tw * 2, torsoTop - 0.2 * T, tw * 4, torsoBot - torsoTop + 0.4 * T); capAt(dx, dy); c.fill("evenodd"); c.restore(); };
    if (ld) { cres(ld * 0.34 * tw, -0.025 * T, "rgba(28,8,40,.34)", 0.011 * T); cres(-ld * 0.17 * tw, 0.03 * T, "rgba(255,248,230,.30)", 0.006 * T); }
    else { cres(0, -0.07 * T, "rgba(28,8,40,.30)", 0.011 * T); cres(0.12 * tw, 0.05 * T, "rgba(255,248,230,.18)", 0.008 * T); cres(-0.12 * tw, 0.05 * T, "rgba(255,248,230,.18)", 0.008 * T); }
  }
  c.fillStyle = "rgba(0,0,30,.09)"; c.beginPath(); c.ellipse(cx, torsoTop + 0.075 * T, 0.13 * T, 0.03 * T, 0, 0, Math.PI * 2); c.fill(); // soft contact shadow under the chin
  c.restore();
  c.lineWidth = OL; c.strokeStyle = K; capsule(); c.stroke();
  if (look.scarf) drawScarf(c, look, cx, T, Y, bob + breath, (R10 ? R10.hairTilt * 0.9 : 0) + (moving ? Math.sin(w! * 2) * 0.06 * amp : 0) + Math.sin(p.t * 0.15 + seed) * 0.03, OL); // v10.1
  if (p.snow) drawShoulderSnow(c, cx, tw, torsoTop, T, p.snow, OL); // v10.1
  if (v8 && look.outfit === "dress") drawSkirt(c, look, cx, half, T, Y(0.47) - bob - breath, Y(0.17) - bob * 0.5, moving ? w! : 0, amp, p.t, ld, OL);
  if (look.lanyard) drawLanyard(c, look.lanyard, cx, T, (f: number) => Y(f) - bob - breath * 0.5, p.t);
  if (look.badge && look.outfit !== "uniform") { const bx = cx + 0.025 * T, by = Y(0.64) - bob; c.fillStyle = "#fff"; c.lineWidth = 0.006 * T; c.fillRect(bx, by, 0.05 * T, 0.064 * T); c.strokeRect(bx, by, 0.05 * T, 0.064 * T); c.fillStyle = look.badge; c.fillRect(bx + 0.006 * T, by + 0.006 * T, 0.038 * T, 0.016 * T); c.fillStyle = "#99a"; c.fillRect(bx + 0.008 * T, by + 0.032 * T, 0.034 * T, 0.006 * T); c.fillRect(bx + 0.008 * T, by + 0.045 * T, 0.022 * T, 0.006 * T);
    if (v8) { c.fillStyle = "#c9cdd8"; c.lineWidth = 0.004 * T; c.beginPath(); c.roundRect(bx + 0.017 * T, by - 0.012 * T, 0.016 * T, 0.016 * T, 0.004 * T); c.fill(); c.stroke(); } }

  /* ---------------- head ---------------- */
  c.save(); c.translate(hx, hy); c.rotate(headTilt + headRot); c.translate(-hx, -hy);
  // back hair (behind the head)
  c.strokeStyle = K; c.lineWidth = OL * 0.85; c.fillStyle = hairFill;
  if (hair === "long" || hair === "bob") { const low = hair === "long" ? 0.17 * T : 0.06 * T, wd = hair === "long" ? 1.07 : 1.09; c.beginPath(); c.moveTo(hx - a * wd, hy - 0.02 * T); c.quadraticCurveTo(hx - a * (wd + 0.06) + lag, hy + low * 0.6, hx - a * 0.78 + lag, hy + low); c.quadraticCurveTo(hx + lag, hy + low * 0.86, hx + a * 0.78 + lag, hy + low); c.quadraticCurveTo(hx + a * (wd + 0.06) + lag, hy + low * 0.6, hx + a * wd, hy - 0.02 * T); c.ellipse(hx, hy - 0.02 * T, a * wd, b * 1.1, 0, 0, Math.PI, true); c.closePath(); c.fill(); c.stroke(); }
  if (hair === "wavy") drawWavyBack(c, hairFill, hx, hy, a, b, T, OL, lag);
  if (hair === "pony") { c.save(); c.translate(hx - a * 0.92, hy - b * 0.35); c.rotate(-0.45 + lag * 2 / T); c.beginPath(); c.ellipse(-0.035 * T, 0.06 * T, 0.042 * T, 0.09 * T, 0.25, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); }
  // the white head with soft inner edge shading
  const headCol = look.headColor ?? "#ffffff";
  c.fillStyle = headCol; ell(a, b); c.fill();
  c.save(); ell(a, b); c.clip();
  if (!v8) { const hg = c.createRadialGradient(hx - a * 0.28, hy - b * 0.32, a * 0.5, hx, hy, a * 1.08); hg.addColorStop(0, "rgba(120,130,170,0)"); hg.addColorStop(0.72, "rgba(120,130,170,0)"); hg.addColorStop(1, "rgba(110,120,165,.30)");
    c.fillStyle = hg; c.fillRect(hx - a, hy - b, a * 2, b * 2); }
  else { // v8: faint ambient tone, white lit-side crescent, soft cool shadow crescent on the unlit side
    const cres = (dx: number, dy: number, col: string, blur: number) => { c.save(); c.filter = `blur(${blur}px)`; c.fillStyle = col; c.beginPath(); c.rect(hx - a * 2, hy - b * 2, a * 4, b * 4); c.ellipse(hx + dx, hy + dy, a, b, 0, 0, Math.PI * 2); c.fill("evenodd"); c.restore(); };
    c.fillStyle = "rgba(122,100,128,.09)"; c.fillRect(hx - a * 1.2, hy - b * 1.2, a * 2.4, b * 2.4);
    if (ld) { cres(-ld * 0.15 * a, 0.09 * b, "#ffffff", 0.005 * T); cres(ld * 0.36 * a, -0.14 * b, "rgba(86,58,112,.32)", 0.013 * T); }
    else { cres(0, 0.15 * b, "#ffffff", 0.005 * T); cres(0, -0.34 * b, "rgba(86,58,112,.28)", 0.013 * T); }
  }
  if (nerv > 0.2 || m === "shock" || m === "worry" || m === "laugh") { c.fillStyle = `rgba(255,110,120,${0.16 + nerv * 0.18})`; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(hx + s * 0.1 * T + (p.lookX ?? 0) * 0.03 * T, hy + 0.04 * T, 0.03 * T, 0.016 * T, 0, 0, Math.PI * 2); c.fill(); } }
  if (p.faceTint) { // peak-beat rage/embarrassment fill rising from the chin (bubbling edge)
    c.save(); c.fillStyle = p.faceTint; c.globalAlpha = 0.26; c.fillRect(hx - a * 1.2, hy - b * 1.2, a * 2.4, b * 2.4);
    const lvl = hy - b * 0.42; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(hx - a * 1.2, hy + b * 1.3); c.lineTo(hx - a * 1.2, lvl);
    for (let i = 1; i <= 8; i++) { const x0 = hx - a * 1.2 + (i - 0.5) * a * 0.3, x1 = hx - a * 1.2 + i * a * 0.3; c.quadraticCurveTo(x0, lvl + Math.sin(i * 1.9 + p.t * 0.45) * 0.022 * T, x1, lvl + Math.sin(i * 2.3 + p.t * 0.3) * 0.006 * T); }
    c.lineTo(hx + a * 1.2, hy + b * 1.3); c.closePath(); c.fill(); c.restore(); }
  c.restore();
  c.strokeStyle = K; c.lineWidth = OL * 1.05; ell(a, b); c.stroke();
  // front hair (v10: hair + hat trail the body by 3.5 frames, pivoting on the crown)
  const ht = R10 ? R10.hairTilt : 0, hatTilt = () => { if (ht) { c.translate(hx, hy + b * 0.3); c.rotate(ht); c.translate(-hx, -(hy + b * 0.3)); } };
  c.save(); hatTilt(); drawHairFront(c, hair, hairFill, hx, hy, a, b, T, OL, seed, look.hairTemple); c.restore();
  // face
  drawFace(c, look, p, m, hx, hy, T, tsec, seed, talk, openK, a, b);
  // hats + accessories over the hair
  c.save(); hatTilt(); drawHat(c, look, hx, hy, a, b, T, OL); c.restore();
  if (p.snow) { c.save(); hatTilt(); const hs = look.hat ? look.hatStyle ?? "dome" : "none"; drawHeadSnow(c, hx, hs === "beanie" ? hy - 0.2 * T : hs === "hardhat" ? hy - 0.214 * T : hs === "cap" || hs === "peaked" ? hy - 0.2 * T : hs === "none" ? hy - b - (hair !== "none" && hair !== "bald" && hair !== "buzz" ? 0.022 * T : 0) : hy - b * 1.05, T, p.snow, OL, hs === "beanie"); c.restore(); } // v10.1
  if (look.headlamp) drawHeadlamp(c, look.headlamp, hx, hy, a, b, T, OL);
  if (look.headset) { c.strokeStyle = "#2b3350"; c.lineWidth = 0.016 * T; c.beginPath(); c.ellipse(hx, hy, a * 1.04, b * 1.06, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.strokeStyle = K; c.lineWidth = 0.007 * T; c.fillStyle = look.headset; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(hx + s * a * 0.98, hy + 0.005 * T, 0.022 * T, 0.034 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); } c.lineWidth = 0.008 * T; c.beginPath(); c.moveTo(hx + a * 0.98, hy + 0.025 * T); c.quadraticCurveTo(hx + a * 0.85, hy + 0.1 * T, hx + 0.05 * T, hy + 0.088 * T); c.stroke(); c.fillStyle = K; c.beginPath(); c.arc(hx + 0.048 * T, hy + 0.088 * T, 0.011 * T, 0, Math.PI * 2); c.fill(); }
  // sweat: drops sliding down + flung drops
  const sw = p.sweat ?? 0;
  if (sw > 0) {
    c.fillStyle = "#9bdcff"; c.strokeStyle = "#3f8fc4"; c.lineWidth = 0.004 * T;
    for (let k = 0; k < 3; k++) { const u = ((p.t * 0.035 + k / 3) % 1), x = hx + a * (0.82 + 0.08 * k) * (k % 2 ? -1 : 1), y = hy - b * 0.55 + u * b * 1.3, r = (1 - u * 0.5) * 0.017 * T * sw; c.beginPath(); c.moveTo(x, y - r * 1.6); c.quadraticCurveTo(x + r, y, x, y + r * 0.6); c.quadraticCurveTo(x - r, y, x, y - r * 1.6); c.fill(); c.stroke(); }
    if (sw > 0.6) for (let k = 0; k < 2; k++) { const u = ((p.t * 0.06 + k * 0.5) % 1), dir = k ? -1 : 1, x = hx + dir * (a + u * 0.1 * T), y = hy - b * 0.5 - Math.sin(u * Math.PI) * 0.06 * T + u * u * 0.09 * T; c.globalAlpha = 1 - u; c.beginPath(); c.arc(x, y, 0.009 * T, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
  }
  if ((p.steam ?? 0) > 0) drawSteam(c, p.steam!, hx, hy, a, T, p.t);
  if ((p.coldBreath ?? 0) > 0) drawColdBreath(c, p.coldBreath!, hx + (p.lookX ?? 0) * 0.038 * T + 0.03 * T, hy + 0.082 * T, T, tsec, seed); // v10.1
  c.restore();
  c.restore(); // breathing scale

  /* ---------------- arms (in front) + small rounded hands ---------------- */
  const mode = p.arms ?? "down", ak = p.armK ?? 1;
  const shY = R10 ? hipY + (Y(0.655) - bob - breath - hipY) * R10.bSy : Y(0.655) - bob - breath;
  for (const s of [-1, 1]) {
    const sx = cx + s * ((bean ? tw * 0.46 : tw / 2) - 0.012 * T);
    const swing = moving ? Math.sin(w! + (s > 0 ? 0 : Math.PI)) * 0.06 * T * amp : 0;
    let ex = cx + s * (half + 0.045 * T) + swing, ey = Y(0.41) - bob, bend = 0.028 * T;
    const target = (tx: number, ty: number) => { ex += (tx - ex) * ak; ey += (ty - ey) * ak; };
    if (mode === "up") target(cx + s * 0.2 * T, Y(0.99));
    if (mode === "head") { target(hx + s * a * 0.98, hy + 0.01 * T); bend = 0.05 * T; }
    if (mode === "chest") target(cx + s * 0.03 * T, Y(0.58));
    if (mode === "hold") target(cx + s * 0.1 * T, Y(0.52));
    if (mode === "box") target(cx + s * 0.16 * T, Y(0.5));
    if (mode === "shrug") target(cx + s * 0.22 * T, Y(0.62));
    if (mode === "point" && s > 0) target(cx + 0.34 * T, Y(0.66));
    const ik = s > 0 ? p.armR : p.armL, ikK = s > 0 ? (p.armRK ?? 1) : (p.armLK ?? 1);
    const gest = p.gesture ?? 0;
    if (st !== "stand" && mode === "down" && !ik && !(talk && gest > 0)) { // v8 stance rest poses for the hands
      const ph = moving ? Math.sin(w! + (s > 0 ? 0 : Math.PI)) : 0;
      if (st === "sit") { ex = cx + (s > 0 ? 0.13 : 0.06) * T; ey = hipY - (s > 0 ? 0.03 : 0.036) * T; }
      if (st === "lean") { ex = cx + (s > 0 ? 0.26 : 0.2) * T; ey = Y(s > 0 ? 0.6 : 0.56); }
      if (st === "lie") { ex = s > 0 ? cx + 0.02 * T : sx - 0.01 * T; ey = s > 0 ? Y(0.5) : Y(1.02); }
      if (st === "dive") { ex = s > 0 ? cx + 0.19 * T : cx - 0.16 * T; ey = s > 0 ? Y(0.93) : Y(0.36); }
      if (st === "prone") { const reach = moving ? Math.sin(w! + (s > 0 ? Math.PI : 0)) : s > 0 ? 0.7 : -0.2; ex = cx + half - 0.01 * T - (s > 0 ? 0 : 0.02 * T); ey = Y(0.86 + 0.1 * reach); }
      if (st === "crawl") { const [shx] = toCanvas(sx, shY); [ex, ey] = toLocal(shx + 0.02 * T + ph * 0.03 * T * amp, feetY - 0.016 * T - Math.max(0, ph) * 0.02 * T * amp); }
      if (st === "run") { const sA = moving ? Math.sin((w ?? 0) + (s > 0 ? 0 : Math.PI)) : 0; ex = cx + s * 0.02 * T + sA * 0.14 * T; ey = Y(0.49 + 0.07 * Math.max(0, sA)) - bob; }
    }
    const hipArm = v8 && !ik && mode === "down" && (p.hipHand === "both" || (p.hipHand === "R" && s > 0) || (p.hipHand === "L" && s < 0));
    if (hipArm) { ex = cx + s * (half + 0.004 * T); ey = Y(0.455) - bob; }
    if (!v10 && talk && gest > 0 && !ik && mode === "down") { // talking beat gestures: right hand rises on open syllables, left drifts
      const sw2 = Math.sin(tsec * 2.3 + seed + (s > 0 ? 0 : 1.7));
      const gx = s > 0 ? cx + 0.19 * T + sw2 * 0.02 * T : cx - 0.15 * T + sw2 * 0.015 * T, gy = s > 0 ? Y(0.5 + 0.06 * openK + 0.02 * sw2) - bob : Y(0.44 + 0.03 * sw2) - bob;
      const gk = s > 0 ? gest : gest * 0.55; ex += (gx - ex) * gk; ey += (gy - ey) * gk; bend = 0.04 * T;
    }
    if (ik) { const [tx, ty] = v8 ? toLocal(cx + ik[0] * H, (0.983 - ik[1]) * H) : [cx + ik[0] * H, (0.983 - ik[1]) * H]; ex += (tx - ex) * ikK; ey += (ty - ey) * ikK; bend = 0.03 * T; }
    let rigArm = false;
    if (R10 && !ik && mode === "down" && !hipArm) { // v10 rig hands (talk gestures, work stroke, pull / push grip, gait swing, slam arc)
      const tg = s > 0 ? R10.armR : R10.armL, isTalk = (p.action ?? (talk ? "talk" : "idle")) === "talk";
      if (gait) { const q = gait.phi + (s > 0 ? Math.PI : 0), al = -gait.arm * Math.sin(q) * DEG, el = al + gait.elbow * DEG, LA = 0.136 * T; ex = sx + LA * (Math.sin(al) + Math.sin(el)); ey = shY + LA * (Math.cos(al) + Math.cos(el)); rigArm = true; }
      else if (p.action === "slam" || p.action === "throw") { const [ix, iy] = slamHandIK(actU(p), s > 0 ? 1 : -1); [ex, ey] = toLocal(cx + ix * H, (0.983 - iy) * H); rigArm = true; }
      else if (tg) { ex = sx + (isTalk ? s : 1) * tg[0] * T; ey = shY + tg[1] * T; bend = 0.04 * T; }
    }
    if (R10 && R10.osc && s > 0) { const [ox, oy] = rot2(ex - sx, ey - shY, -R10.osc); ex = sx + ox; ey = shY + oy; } // working shoulder oscillation
    const tremble = nerv ? Math.sin(p.t * 3.1 + s) * 0.006 * T * nerv : 0; ex += tremble; ey += tremble * 0.6;
    if (!v8) {
      const mx = (sx + ex) / 2, my2 = (shY + ey) / 2; // elbow bends outward (away from the body) and slightly down
      c.strokeStyle = K; c.lineWidth = LW * 0.92; c.beginPath(); c.moveTo(sx, shY); c.quadraticCurveTo(mx + s * bend, my2 + bend * 0.35, ex, ey); c.stroke();
      c.fillStyle = K; c.beginPath(); c.ellipse(ex, ey, 0.02 * T, 0.018 * T, 0, 0, Math.PI * 2); c.fill();
    } else { // v8: upper arm + forearm with a clean elbow (outward + down), mitten hand along the forearm
      const LA = 0.136 * T, [elx, ely] = st === "prone" ? limb2(sx, shY, ex, ey, LA, LA, 1, 0.2) : hipArm ? limb2(sx, shY, ex, ey, LA, LA, s, -0.25) : (st === "run" && mode === "down" && !ik) || (rigArm && gait) ? limb2(sx, shY, ex, ey, LA, LA, -1, 0.7) : limb2(sx, shY, ex, ey, LA, LA, s, 0.55);
      c.strokeStyle = K; c.lineWidth = LW * 0.92; c.beginPath(); c.moveTo(sx, shY); c.lineTo(elx, ely); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = K; c.beginPath(); c.ellipse(ex, ey, 0.023 * T, 0.019 * T, Math.atan2(ey - ely, ex - elx), 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
  c.restore();
}

// 2-bone IK: joint between (x0,y0) and (x1,y1) for bones L1, L2; the joint bends toward (bx,by). Out of reach -> straight (stretched).
function limb2(x0: number, y0: number, x1: number, y1: number, L1: number, L2: number, bx: number, by: number): P2 {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1e-6;
  if (d >= (L1 + L2) * 0.999) { const k = L1 / (L1 + L2); return [x0 + dx * k, y0 + dy * k]; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
  let px = -uy, py = ux; if (px * bx + py * by < 0) { px = -px; py = -py; }
  return [x0 + ux * a + px * h, y0 + uy * a + py * h];
}
const rot2 = (x: number, y: number, an: number): P2 => an ? [x * Math.cos(an) - y * Math.sin(an), x * Math.sin(an) + y * Math.cos(an)] : [x, y];

/* ---------------- v10.1 winter: knit scarf (band under the chin + fringed tail that trails), snow caps, breath vapour ---------------- */
function drawScarf(c: CanvasRenderingContext2D, look: Look, cx: number, T: number, Y: (f: number) => number, dy: number, swing: number, OL: number) {
  const col = look.scarf!, st = look.scarfStripe, y = (f: number) => Y(f) - dy, yT = y(0.716), yB = y(0.652);
  c.save(); c.strokeStyle = K; c.lineWidth = OL * 0.7; c.lineJoin = "round";
  const stripes = (x0: number, x1: number, ys: number[]) => { if (!st) return; c.save(); c.fillStyle = st; for (const yy of ys) c.fillRect(x0, yy, x1 - x0, 0.011 * T); c.restore(); };
  // hanging tails (behind the band), pivot at the knot, swing = follow-through lag
  for (const [dx, len, wdt, k] of [[0.055, 0.2, 0.052, 1], [0.012, 0.15, 0.046, 0.7]] as [number, number, number, number][]) {
    c.save(); c.translate(cx + dx * T, yB - 0.006 * T); c.rotate(-0.08 - swing * k);
    c.fillStyle = col; c.beginPath(); c.moveTo(-wdt * T / 2, 0); c.lineTo(wdt * T / 2, 0); c.lineTo(wdt * T * 0.56, len * T); c.lineTo(-wdt * T * 0.44, len * T); c.closePath(); c.fill(); stripes(-wdt * T, wdt * T, [len * T * 0.62, len * T * 0.75]); c.stroke();
    c.lineWidth = 0.004 * T; for (let i = 0; i < 5; i++) { const fx = -wdt * T * 0.42 + (i / 4) * wdt * T * 0.96; c.beginPath(); c.moveTo(fx, len * T); c.lineTo(fx + 0.002 * T, len * T + 0.022 * T); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(wdt * T * 0.1, 0, wdt * T * 0.42, len * T); c.lineWidth = OL * 0.7; c.restore(); }
  // wrapped band
  const band = () => { c.beginPath(); c.moveTo(cx - 0.125 * T, yT); c.quadraticCurveTo(cx, yT + 0.03 * T, cx + 0.125 * T, yT); c.quadraticCurveTo(cx + 0.142 * T, (yT + yB) / 2, cx + 0.118 * T, yB); c.quadraticCurveTo(cx, yB + 0.032 * T, cx - 0.118 * T, yB); c.quadraticCurveTo(cx - 0.142 * T, (yT + yB) / 2, cx - 0.125 * T, yT); c.closePath(); };
  c.fillStyle = col; band(); c.fill(); c.save(); band(); c.clip(); stripes(cx - 0.15 * T, cx + 0.15 * T, [yT + 0.03 * T]); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(cx - 0.15 * T, yB - 0.006 * T, 0.3 * T, 0.04 * T);
  c.strokeStyle = "rgba(0,0,0,.16)"; c.lineWidth = 0.004 * T; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(cx + i * 0.02 * T, yT); c.lineTo(cx + i * 0.02 * T + 0.004 * T, yB + 0.03 * T); c.stroke(); } c.restore();
  c.strokeStyle = K; band(); c.stroke(); c.restore();
}
const snowPath = (c: CanvasRenderingContext2D, x0: number, x1: number, yBase: number, th: number, curve: number, seed: number) => {
  const n = 7; c.beginPath(); c.moveTo(x0, yBase);
  for (let i = 1; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, bump = Math.sin(u * Math.PI) * th * (0.75 + 0.35 * Math.sin(seed + i * 2.3)); c.quadraticCurveTo(x - (x1 - x0) / (2 * n), yBase - Math.sin((u - 0.5 / n) * Math.PI) * th * 1.15 - curve * Math.sin((u - 0.5 / n) * Math.PI), x, yBase - bump - curve * Math.sin(u * Math.PI)); }
  c.quadraticCurveTo((x0 + x1) / 2, yBase - curve * 0.95 + th * 0.12, x0, yBase); c.closePath();
};
function drawShoulderSnow(c: CanvasRenderingContext2D, cx: number, tw: number, top: number, T: number, k: number, OL: number) {
  c.save(); c.strokeStyle = K; c.lineWidth = OL * 0.45;
  for (const sd of [-1, 1]) { const xa = cx + sd * tw * 0.18, xb = cx + sd * tw * 0.52; c.fillStyle = "#f4f8ff"; snowPath(c, Math.min(xa, xb), Math.max(xa, xb), top + 0.035 * T, 0.03 * T * k, 0.012 * T, sd * 3.1); c.fill(); c.stroke();
    c.fillStyle = "rgba(140,170,230,.35)"; c.fillRect(Math.min(xa, xb), top + 0.028 * T, Math.abs(xb - xa), 0.008 * T); }
  c.restore();
}
function drawHeadSnow(c: CanvasRenderingContext2D, hx: number, topY: number, T: number, k: number, OL: number, beanie: boolean) {
  const w = (beanie ? 0.12 : 0.1) * T * (0.7 + 0.3 * k), th = 0.042 * T * k;
  c.save(); c.strokeStyle = K; c.lineWidth = OL * 0.5; c.fillStyle = "#f6f9ff"; snowPath(c, hx - w, hx + w, topY + 0.028 * T, th, 0.026 * T, 1.7); c.fill(); c.stroke();
  c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.ellipse(hx - w * 0.25, topY - th * 0.55, w * 0.25, th * 0.22, -0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(120,160,230,.28)"; c.beginPath(); c.ellipse(hx + w * 0.1, topY + 0.02 * T, w * 0.8, 0.008 * T, 0, 0, Math.PI * 2); c.fill(); c.restore();
}
function drawColdBreath(c: CanvasRenderingContext2D, k: number, mx: number, my: number, T: number, t: number, seed: number) {
  c.save();
  for (let i = 0; i < 2; i++) { const u = ((t * 0.72 + i * 0.5 + (seed % 7) * 0.13) % 1 + 1) % 1, x = mx + u * 0.15 * T, y = my - u * 0.055 * T + Math.sin(u * 5 + i) * 0.006 * T, r = (0.024 + 0.07 * u) * T, o = k * 0.75 * Math.pow(1 - u, 1.3) * Math.min(1, u * 8);
    for (const [dx, dy, rr] of [[0, 0, 1], [r * 0.45, -r * 0.25, 0.7], [-r * 0.3, r * 0.15, 0.6]] as [number, number, number][]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * rr); g.addColorStop(0, `rgba(242,248,255,${o})`); g.addColorStop(0.55, `rgba(232,242,255,${o * 0.55})`); g.addColorStop(1, "rgba(230,240,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(x + dx, y + dy, r * rr, 0, Math.PI * 2); c.fill(); } }
  c.restore();
}

/* ---------------- v8 peak FX: ear steam puffs ---------------- */
function drawSteam(c: CanvasRenderingContext2D, k: number, hx: number, hy: number, a: number, T: number, t: number) {
  c.save(); c.lineWidth = 0.0065 * T; c.strokeStyle = K;
  for (const s of [-1, 1]) {
    // whistle jets at the ear
    c.globalAlpha = Math.min(1, k * 1.4) * (0.6 + 0.4 * Math.sin(t * 1.7 + s)); c.lineWidth = 0.007 * T;
    for (const j of [-1, 0, 1]) { c.beginPath(); c.moveTo(hx + s * (a + 0.012 * T), hy + 0.004 * T + j * 0.016 * T); c.lineTo(hx + s * (a + 0.045 * T), hy - 0.004 * T + j * 0.03 * T); c.stroke(); }
    const puffs = [0, 1, 2, 3].map((i) => (t * 0.05 + i / 4 + (s > 0 ? 0.13 : 0)) % 1).sort((u, v) => v - u); // oldest first
    for (const u of puffs) {
      const x = hx + s * (a + 0.03 * T + u * 0.1 * T), y = hy - 0.01 * T - u * 0.17 * T, r = (0.016 + u * 0.032) * T * (0.6 + 0.4 * k);
      c.globalAlpha = (1 - u) * Math.min(1, k * 1.3); c.fillStyle = "#ffffff"; c.lineWidth = 0.006 * T;
      const puff = () => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.moveTo(x - s * r * 0.7 + r * 0.62, y + r * 0.35); c.arc(x - s * r * 0.7, y + r * 0.35, r * 0.62, 0, Math.PI * 2); };
      puff(); c.stroke(); puff(); c.fill(); // union: one ink silhouette around both lobes
    }
  }
  c.restore();
}

/* ---------------- v8 peak FX: special eyes ---------------- */
function drawEyeFx(c: CanvasRenderingContext2D, fx: EyeFx, x: number, y: number, er: number, s: number, T: number, t: number) {
  c.save();
  if (fx === "glowRed" || fx === "glowGold") {
    const rgb = fx === "glowRed" ? "255,42,32" : "255,196,40", R = er * 4.4;
    const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${rgb},.9)`); g.addColorStop(0.3, `rgba(${rgb},.45)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
    c.fillStyle = `rgb(${rgb})`; c.strokeStyle = K; c.lineWidth = 0.006 * T; c.beginPath(); c.ellipse(x, y, er * 1.2, er * 1.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#fffbea"; c.beginPath(); c.ellipse(x - er * 0.15, y - er * 0.25, er * 0.5, er * 0.68, 0, 0, Math.PI * 2); c.fill();
  } else if (fx === "spiral") {
    c.strokeStyle = K; c.lineWidth = 0.0075 * T; c.beginPath();
    for (let i = 0; i <= 48; i++) { const u = i / 48, an = u * Math.PI * 5.2 * s + t * 0.3 * s, r = er * 1.75 * u; const px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 1.08; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
  } else { // arrows: squeezed ">  <" eyes (pointing inward)
    c.strokeStyle = K; c.lineWidth = 0.013 * T; c.beginPath(); c.moveTo(x - s * er * 1.3, y - er * 1.15); c.lineTo(x + s * er * 1.0, y); c.lineTo(x - s * er * 1.3, y + er * 1.15); c.stroke();
  }
  c.restore();
}

/* ---------------- outfits (drawn inside the clipped capsule) ---------------- */
function drawOutfit(c: CanvasRenderingContext2D, look: Look, cx: number, tw: number, T: number, Y: (f: number) => number, dy: number, p: Pose, w: number, amp: number, v8 = false) {
  const o = look.outfit ?? "shirt", y = (f: number) => Y(f) - dy;
  c.strokeStyle = K; c.lineWidth = 0.008 * T;
  const buttons = (fs: number[], col = K) => { c.fillStyle = col; for (const f of fs) { c.beginPath(); c.arc(cx, y(f), 0.008 * T, 0, Math.PI * 2); c.fill(); } };
  const pattern = (kind: string | undefined, col: string) => {
    if (!kind) return; if (NEW_PATTERNS.includes(kind)) { patternFill(c, kind, col, cx - tw, cx + tw, y(0.82), y(0.28), T); return; }
    c.save(); c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = 0.006 * T;
    if (kind === "plaid") { for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(cx + i * 0.03 * T, y(0.8)); c.lineTo(cx + i * 0.03 * T, y(0.3)); c.stroke(); } for (let f = 0.34; f < 0.78; f += 0.04) { c.beginPath(); c.moveTo(cx - tw, y(f)); c.lineTo(cx + tw, y(f)); c.stroke(); } }
    if (kind === "quilt") { for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(cx + i * 0.04 * T - 0.25 * T, y(0.3)); c.lineTo(cx + i * 0.04 * T + 0.25 * T, y(0.8)); c.stroke(); c.beginPath(); c.moveTo(cx + i * 0.04 * T + 0.25 * T, y(0.3)); c.lineTo(cx + i * 0.04 * T - 0.25 * T, y(0.8)); c.stroke(); } }
    if (kind === "stripes") { c.lineWidth = 0.014 * T; for (let f = 0.36; f < 0.78; f += 0.05) { c.beginPath(); c.moveTo(cx - tw, y(f)); c.lineTo(cx + tw, y(f)); c.stroke(); } }
    c.restore();
  };
  const belt = (col: string) => { c.fillStyle = col; c.fillRect(cx - tw, y(0.43), tw * 2, 0.03 * T); c.strokeRect(cx - tw, y(0.43), tw * 2, 0.03 * T); c.fillStyle = "#ffc23a"; c.fillRect(cx - 0.018 * T, y(0.433), 0.036 * T, 0.036 * T); c.strokeRect(cx - 0.018 * T, y(0.433), 0.036 * T, 0.036 * T); };
  pattern(look.pattern, look.patternColor ?? "#2b1a10");
  if (o === "suit" || o === "blazer") {
    const L = look.tieLen ?? 1, open = L > 1.15; // oversized tie -> jacket worn open so the tie hangs to the hem
    c.fillStyle = look.shirt ?? "#f4f4f4"; c.beginPath(); c.moveTo(cx - 0.05 * T, y(0.74)); c.lineTo(cx + 0.05 * T, y(0.74));
    if (open) { c.lineTo(cx + 0.034 * T, y(0.3)); c.lineTo(cx - 0.034 * T, y(0.3)); } else c.lineTo(cx, y(0.55)); c.closePath(); c.fill(); c.stroke();
    if (look.tie && o === "suit") { const sway = Math.sin(p.t * 0.2) * 0.004 * T + Math.sin(w) * 0.008 * T * amp, k = 1 + (L - 1) * 0.45, bot = 0.5 - (L - 1) * 0.15; c.fillStyle = look.tie; c.beginPath(); c.moveTo(cx - 0.012 * T * k, y(0.70)); c.lineTo(cx + 0.012 * T * k, y(0.70)); c.lineTo(cx + 0.02 * T * k + sway, y(bot + 0.02)); c.lineTo(cx + sway, y(bot)); c.lineTo(cx - 0.02 * T * k + sway, y(bot + 0.02)); c.closePath(); c.fill(); c.stroke();
      if (open) { c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 0.004 * T; c.beginPath(); c.moveTo(cx + sway * 0.5, y(0.68)); c.lineTo(cx + sway, y(bot + 0.01)); c.stroke(); c.strokeStyle = K; c.lineWidth = 0.008 * T; } }
    c.fillStyle = "rgba(0,0,0,.14)"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.11 * T, y(0.75)); c.lineTo(cx + s * 0.05 * T, y(0.74)); c.lineTo(cx + s * 0.004 * T, y(0.55)); c.lineTo(cx + s * 0.06 * T, y(0.62)); c.closePath(); c.fill(); c.stroke(); }
    if (open) { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.004 * T, y(0.55)); c.lineTo(cx + s * 0.036 * T, y(0.3)); c.stroke(); } c.fillStyle = K; for (const f of [0.48, 0.42]) { c.beginPath(); c.arc(cx + 0.05 * T, y(f), 0.007 * T, 0, Math.PI * 2); c.fill(); } }
    else buttons([0.5, 0.45]);
    c.fillStyle = "rgba(255,255,255,.6)"; c.fillRect(cx - tw * 0.36, y(0.62), 0.03 * T, 0.01 * T);
    if (look.lapelPin) { const px = cx + 0.072 * T, py = y(0.668), pw = 0.034 * T, ph = 0.023 * T; c.lineWidth = 0.003 * T;
      if (look.lapelPin === "flag") { c.fillStyle = "#ffffff"; c.fillRect(px, py, pw, ph); c.fillStyle = "#c8102e"; for (let k = 0; k < 4; k++) c.fillRect(px, py + k * ph / 3.5, pw, ph / 7); c.fillStyle = "#1f3a8a"; c.fillRect(px, py, pw * 0.44, ph * 0.55); c.strokeRect(px, py, pw, ph); }
      else { c.fillStyle = look.lapelPin; c.beginPath(); c.arc(px + pw / 2, py + ph / 2, 0.011 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.lineWidth = 0.008 * T; }
    if (v8) { // crisp micro-details: lapel notches, shirt collar points, tie knot, breast-pocket welt (+ pocket square)
      c.lineWidth = 0.0055 * T; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.104 * T, y(0.726)); c.lineTo(cx + sd * 0.077 * T, y(0.708)); c.lineTo(cx + sd * 0.094 * T, y(0.69)); c.stroke(); }
      c.fillStyle = look.shirt ?? "#f4f4f4"; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.006 * T, y(0.744)); c.lineTo(cx + sd * 0.054 * T, y(0.752)); c.lineTo(cx + sd * 0.03 * T, y(0.7)); c.closePath(); c.fill(); c.stroke(); }
      if (look.tie && o === "suit") { c.fillStyle = look.tie; c.beginPath(); c.moveTo(cx - 0.019 * T, y(0.738)); c.lineTo(cx + 0.019 * T, y(0.738)); c.lineTo(cx + 0.012 * T, y(0.7)); c.lineTo(cx - 0.012 * T, y(0.7)); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.moveTo(cx + 0.004 * T, y(0.736)); c.lineTo(cx + 0.017 * T, y(0.736)); c.lineTo(cx + 0.011 * T, y(0.703)); c.lineTo(cx + 0.002 * T, y(0.703)); c.closePath(); c.fill(); }
      const px = cx + 0.052 * T, py = y(0.585);
      if (look.pocketSquare) { c.fillStyle = look.pocketSquare; c.beginPath(); c.moveTo(px + 0.006 * T, py + 0.002 * T); c.lineTo(px + 0.014 * T, py - 0.022 * T); c.lineTo(px + 0.026 * T, py - 0.006 * T); c.lineTo(px + 0.036 * T, py - 0.026 * T); c.lineTo(px + 0.046 * T, py + 0.004 * T); c.closePath(); c.fill(); c.stroke(); }
      c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 0.052 * T, py - 0.006 * T); c.lineTo(px + 0.052 * T, py + 0.006 * T); c.lineTo(px, py + 0.012 * T); c.closePath(); c.fill(); c.stroke();
      c.lineWidth = 0.008 * T; }
  } else if (o === "leather") {
    c.fillStyle = "#eceef5"; c.beginPath(); c.moveTo(cx - 0.05 * T, y(0.74)); c.lineTo(cx + 0.05 * T, y(0.74)); c.lineTo(cx, y(0.58)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#3a3d4a"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.12 * T, y(0.76)); c.lineTo(cx + s * 0.01 * T, y(0.6)); c.lineTo(cx + s * 0.016 * T, y(0.3)); c.lineTo(cx + s * 0.2 * T, y(0.3)); c.closePath(); c.fill(); c.stroke(); }
    c.strokeStyle = "#9aa0b8"; c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(cx - 0.014 * T, y(0.55)); c.lineTo(cx - 0.016 * T, y(0.36)); c.stroke();
  } else if (o === "hoodie") {
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(cx, y(0.735), 0.13 * T, 0.04 * T, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 0.006 * T; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.02 * T, y(0.7)); c.lineTo(cx + s * 0.024 * T, y(0.6)); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(cx + s * 0.024 * T, y(0.6), 0.007 * T, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = K; c.lineWidth = 0.007 * T; c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.roundRect(cx - 0.075 * T, y(0.52), 0.15 * T, 0.08 * T, 0.02 * T); c.fill(); c.stroke();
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
  } else if (o === "moto") { // zippered black leather moto jacket over a tee (asymmetric zip, wide snap lapels, sheen)
    c.fillStyle = look.shirt ?? "#121318"; c.beginPath(); c.moveTo(cx - 0.07 * T, y(0.77)); c.lineTo(cx + 0.07 * T, y(0.77)); c.lineTo(cx + 0.03 * T, y(0.57)); c.lineTo(cx - 0.035 * T, y(0.585)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#3a3e4d";
    c.beginPath(); c.moveTo(cx - 0.12 * T, y(0.775)); c.lineTo(cx - 0.035 * T, y(0.585)); c.lineTo(cx - 0.085 * T, y(0.6)); c.lineTo(cx - 0.12 * T, y(0.66)); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(cx + 0.12 * T, y(0.775)); c.lineTo(cx + 0.03 * T, y(0.57)); c.lineTo(cx + 0.095 * T, y(0.59)); c.lineTo(cx + 0.125 * T, y(0.67)); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 0.004 * T; c.beginPath(); c.moveTo(cx - 0.112 * T, y(0.765)); c.lineTo(cx - 0.042 * T, y(0.598)); c.moveTo(cx + 0.112 * T, y(0.765)); c.lineTo(cx + 0.038 * T, y(0.585)); c.stroke(); c.strokeStyle = K;
    c.fillStyle = "#c9cdd8"; c.lineWidth = 0.003 * T; for (const [sx2, sy2] of [[-0.092, 0.618], [0.1, 0.607]]) { c.beginPath(); c.arc(cx + sx2 * T, y(sy2), 0.007 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }
    const zx0 = cx - 0.035 * T, zy0 = y(0.585), zcx = cx - 0.02 * T, zcy = y(0.45), zx1 = cx + 0.03 * T, zy1 = y(0.33);
    c.strokeStyle = "#b9bfcc"; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(zx0, zy0); c.quadraticCurveTo(zcx, zcy, zx1, zy1); c.stroke();
    c.lineWidth = 0.003 * T; for (let k = 0; k < 14; k++) { const u = k / 13, px = (1 - u) * (1 - u) * zx0 + 2 * u * (1 - u) * zcx + u * u * zx1, py = (1 - u) * (1 - u) * zy0 + 2 * u * (1 - u) * zcy + u * u * zy1; c.beginPath(); c.moveTo(px - 0.006 * T, py); c.lineTo(px + 0.006 * T, py); c.stroke(); }
    c.fillStyle = "#d9dde6"; c.strokeStyle = K; c.beginPath(); c.roundRect(zx0 - 0.006 * T, zy0 + 0.004 * T, 0.012 * T, 0.03 * T, 0.004 * T); c.fill(); c.stroke();
    c.strokeStyle = "#b9bfcc"; c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(cx - 0.1 * T, y(0.56)); c.lineTo(cx - 0.066 * T, y(0.49)); c.stroke();
    c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(cx - tw, y(0.398), tw * 2, 0.034 * T); c.strokeStyle = K; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(cx - tw, y(0.398)); c.lineTo(cx + tw, y(0.398)); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 0.012 * T; c.beginPath(); c.moveTo(cx - 0.085 * T, y(0.66)); c.quadraticCurveTo(cx - 0.1 * T, y(0.55), cx - 0.09 * T, y(0.44)); c.stroke();
    c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(cx + 0.07 * T, y(0.5)); c.quadraticCurveTo(cx + 0.085 * T, y(0.45), cx + 0.08 * T, y(0.41)); c.stroke(); c.strokeStyle = K; c.lineWidth = 0.008 * T;
  } else if (o === "tee") { // crew-neck t-shirt
    c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 0.011 * T; c.beginPath(); c.ellipse(cx, y(0.73), 0.095 * T, 0.033 * T, 0, 0.05, Math.PI - 0.05); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 0.004 * T; c.beginPath(); c.ellipse(cx, y(0.738), 0.095 * T, 0.033 * T, 0, 0.05, Math.PI - 0.05); c.stroke();
    c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(cx - 0.08 * T, y(0.5)); c.quadraticCurveTo(cx - 0.05 * T, y(0.47), cx - 0.02 * T, y(0.49)); c.moveTo(cx + 0.03 * T, y(0.44)); c.quadraticCurveTo(cx + 0.06 * T, y(0.42), cx + 0.09 * T, y(0.45)); c.stroke();
    c.strokeStyle = K; c.lineWidth = 0.008 * T;
  } else if (o === "sweater") { // knit sweater: crew (shirt collar peeks), V-neck or shawl collar over a tee
    const nk = look.neck ?? "crew", sh = look.shirt;
    c.strokeStyle = "rgba(0,0,0,.07)"; c.lineWidth = 0.004 * T; for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(cx + i * 0.025 * T, y(0.78)); c.lineTo(cx + i * 0.025 * T, y(0.36)); c.stroke(); }
    c.strokeStyle = K; c.lineWidth = 0.008 * T;
    if (nk === "v") { c.fillStyle = sh ?? "#f2f2f2"; c.beginPath(); c.moveTo(cx - 0.075 * T, y(0.765)); c.lineTo(cx + 0.075 * T, y(0.765)); c.lineTo(cx, y(0.6)); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = "rgba(0,0,0,.32)"; c.lineWidth = 0.013 * T; c.beginPath(); c.moveTo(cx - 0.09 * T, y(0.775)); c.lineTo(cx, y(0.585)); c.lineTo(cx + 0.09 * T, y(0.775)); c.stroke(); }
    else if (nk === "shawl") { c.fillStyle = sh ?? "#f2f2f2"; c.beginPath(); c.moveTo(cx - 0.07 * T, y(0.77)); c.lineTo(cx + 0.07 * T, y(0.77)); c.lineTo(cx, y(0.56)); c.closePath(); c.fill(); c.stroke();
      for (const sd of [-1, 1]) { c.fillStyle = "rgba(255,255,255,.16)"; c.beginPath(); c.moveTo(cx + sd * 0.128 * T, y(0.78)); c.lineTo(cx + sd * 0.058 * T, y(0.78)); c.quadraticCurveTo(cx + sd * 0.012 * T, y(0.64), cx - sd * 0.016 * T, y(0.545)); c.lineTo(cx + sd * 0.03 * T, y(0.54)); c.quadraticCurveTo(cx + sd * 0.095 * T, y(0.66), cx + sd * 0.128 * T, y(0.78)); c.closePath(); c.fill(); c.stroke(); } }
    else { if (sh) { c.fillStyle = sh; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.008 * T, y(0.712)); c.lineTo(cx + sd * 0.066 * T, y(0.738)); c.lineTo(cx + sd * 0.042 * T, y(0.676)); c.closePath(); c.fill(); c.stroke(); } }
      c.strokeStyle = "rgba(0,0,0,.38)"; c.lineWidth = 0.016 * T; c.beginPath(); c.ellipse(cx, y(0.738), 0.102 * T, 0.036 * T, 0, 0.05, Math.PI - 0.05); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(cx - tw, y(0.398), tw * 2, 0.043 * T); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 0.004 * T; for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(cx + i * 0.015 * T, y(0.398)); c.lineTo(cx + i * 0.015 * T, y(0.355)); c.stroke(); }
    c.strokeStyle = K; c.lineWidth = 0.008 * T;
  } else if (o === "zipshirt") { // shirt-jacket (overshirt) with point collar, silver two-way zip and flap chest pockets over a tee
    c.fillStyle = look.shirt ?? "#1a2540"; c.beginPath(); c.moveTo(cx - 0.055 * T, y(0.775)); c.lineTo(cx + 0.055 * T, y(0.775)); c.lineTo(cx + 0.016 * T, y(0.684)); c.lineTo(cx - 0.016 * T, y(0.684)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.17)"; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.018 * T, y(0.69)); c.lineTo(cx + sd * 0.104 * T, y(0.758)); c.lineTo(cx + sd * 0.09 * T, y(0.655)); c.lineTo(cx + sd * 0.03 * T, y(0.664)); c.closePath(); c.fill(); c.stroke(); }
    c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 0.004 * T; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.013 * T, y(0.68)); c.lineTo(cx + sd * 0.013 * T, y(0.33)); c.stroke(); }
    c.strokeStyle = "#c7ccd8"; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(cx, y(0.684)); c.lineTo(cx, y(0.33)); c.stroke();
    c.lineWidth = 0.0028 * T; for (let f = 0.67; f > 0.34; f -= 0.022) { c.beginPath(); c.moveTo(cx - 0.006 * T, y(f)); c.lineTo(cx + 0.006 * T, y(f)); c.stroke(); }
    c.fillStyle = "#dfe3ea"; c.strokeStyle = K; c.lineWidth = 0.003 * T; for (const f of [0.668, 0.372]) { c.beginPath(); c.roundRect(cx - 0.007 * T, y(f), 0.014 * T, 0.028 * T, 0.004 * T); c.fill(); c.stroke(); }
    c.strokeStyle = K; c.lineWidth = 0.006 * T; for (const sd of [-1, 1]) { const px = cx + sd * 0.066 * T - 0.031 * T; c.strokeRect(px, y(0.62), 0.062 * T, 0.068 * T); c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(px, y(0.62), 0.062 * T, 0.02 * T); c.strokeRect(px, y(0.62), 0.062 * T, 0.02 * T); c.fillStyle = "#dfe3ea"; c.beginPath(); c.arc(px + 0.031 * T, y(0.61), 0.005 * T, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(cx - tw, y(0.385), tw * 2, 0.03 * T); c.strokeStyle = K; c.lineWidth = 0.008 * T;
  } else if (o === "jumpsuit") { // prison / mechanic one-piece: soft collar, centre seam + button row, chest number patch
    c.fillStyle = "rgba(0,0,0,.16)"; c.lineWidth = 0.006 * T; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.006 * T, y(0.738)); c.lineTo(cx + sd * 0.08 * T, y(0.752)); c.quadraticCurveTo(cx + sd * 0.074 * T, y(0.69), cx + sd * 0.028 * T, y(0.675)); c.closePath(); c.fill(); c.stroke(); }
    c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(cx, y(0.69)); c.lineTo(cx, y(0.36)); c.stroke(); c.strokeStyle = K;
    c.fillStyle = "#fff3d6"; c.lineWidth = 0.004 * T; for (const fb of [0.655, 0.6, 0.545, 0.49]) { c.beginPath(); c.arc(cx, y(fb), 0.0105 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.fillStyle = "#fffaf0"; c.lineWidth = 0.005 * T; c.fillRect(cx + 0.03 * T, y(0.64), 0.065 * T, 0.034 * T); c.strokeRect(cx + 0.03 * T, y(0.64), 0.065 * T, 0.034 * T); c.fillStyle = "#3a3436"; for (let k = 0; k < 4; k++) c.fillRect(cx + 0.038 * T + k * 0.013 * T, y(0.63), 0.008 * T, 0.014 * T); c.lineWidth = 0.008 * T;
  } else if (o === "overalls") { // v9: denim bib overalls over a (patterned) collared shirt: collar points + top buttons, straps with metal buckles, bib pocket, amber stitching
    const den = look.over ?? "#3f63a8", st2 = look.trim ?? "#e8b04a";
    c.fillStyle = "rgba(255,255,255,.3)"; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.005 * T, y(0.735)); c.lineTo(cx + sd * 0.066 * T, y(0.748)); c.lineTo(cx + sd * 0.034 * T, y(0.692)); c.closePath(); c.fill(); c.stroke(); }
    buttons([0.69], "#f4efe2"); c.strokeStyle = K; c.lineWidth = 0.004 * T; c.beginPath(); c.arc(cx, y(0.69), 0.008 * T, 0, Math.PI * 2); c.stroke();
    // straps from the bib corners over the shoulders
    c.lineWidth = 0.006 * T; for (const sd of [-1, 1]) { c.fillStyle = den; c.beginPath(); c.moveTo(cx + sd * 0.052 * T, y(0.64)); c.lineTo(cx + sd * 0.088 * T, y(0.64)); c.lineTo(cx + sd * 0.118 * T, y(0.8)); c.lineTo(cx + sd * 0.084 * T, y(0.8)); c.closePath(); c.fill(); c.stroke(); }
    // bib + waist (lower part below the waist is all denim)
    const bibT = y(0.645), waist = y(0.47);
    c.fillStyle = den; c.beginPath(); c.roundRect(cx - 0.088 * T, bibT, 0.176 * T, waist - bibT + 0.01 * T, [0.016 * T, 0.016 * T, 0, 0]); c.fill(); c.stroke();
    c.fillRect(cx - tw, waist, tw * 2, 0.5 * T); c.beginPath(); c.moveTo(cx - tw, waist); c.lineTo(cx - 0.088 * T, waist); c.moveTo(cx + 0.088 * T, waist); c.lineTo(cx + tw, waist); c.stroke();
    c.save(); c.globalAlpha = 0.07; c.strokeStyle = "#ffffff"; c.lineWidth = 0.003 * T; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(cx + i * 0.018 * T, bibT); c.lineTo(cx + i * 0.018 * T + 0.4 * T, bibT + 0.4 * T); c.stroke(); } c.restore();
    c.save(); c.strokeStyle = st2; c.lineWidth = 0.0035 * T; c.setLineDash([0.009 * T, 0.006 * T]);
    c.beginPath(); c.roundRect(cx - 0.076 * T, bibT + 0.012 * T, 0.152 * T, waist - bibT - 0.012 * T, 0.01 * T); c.stroke();
    c.beginPath(); c.moveTo(cx - tw, waist + 0.016 * T); c.lineTo(cx + tw, waist + 0.016 * T); c.stroke(); c.restore();
    c.strokeStyle = K; c.lineWidth = 0.0055 * T; c.fillStyle = "rgba(0,0,0,.13)"; c.beginPath(); c.roundRect(cx - 0.04 * T, y(0.6), 0.08 * T, 0.07 * T, [0, 0, 0.012 * T, 0.012 * T]); c.fill(); c.stroke(); // bib pocket
    c.beginPath(); c.moveTo(cx, y(0.6)); c.lineTo(cx, y(0.565)); c.stroke(); // pencil slot
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * tw * 0.98, waist + 0.03 * T); c.quadraticCurveTo(cx + sd * 0.11 * T, waist + 0.035 * T, cx + sd * 0.095 * T, waist + 0.09 * T); c.stroke(); } // hip pockets
    c.fillStyle = "#d9dde6"; c.lineWidth = 0.0045 * T; for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(cx + sd * 0.07 * T - 0.014 * T, bibT - 0.008 * T, 0.028 * T, 0.024 * T, 0.005 * T); c.fill(); c.stroke(); c.beginPath(); c.arc(cx + sd * 0.07 * T, bibT + 0.004 * T, 0.006 * T, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(cx + sd * (tw * 0.86), waist + 0.012 * T, 0.008 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.strokeStyle = K; c.lineWidth = 0.008 * T;
  } else if (o === "hivis") { // v9: hi-vis safety vest over a collared shirt: open front (shirt + collar + buttons), reflective tape bands + shoulder braces, chest pocket
    const vest = look.over ?? "#ff7a1a", tape = look.trim ?? "#d9dee8";
    c.fillStyle = vest; c.fillRect(cx - tw, y(0.85), tw * 2, 0.6 * T);
    c.fillStyle = look.body; c.beginPath(); c.moveTo(cx - 0.08 * T, y(0.8)); c.lineTo(cx + 0.08 * T, y(0.8)); c.lineTo(cx + 0.024 * T, y(0.575)); c.lineTo(cx + 0.024 * T, y(0.3)); c.lineTo(cx - 0.024 * T, y(0.3)); c.lineTo(cx - 0.024 * T, y(0.575)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.3)"; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.004 * T, y(0.738)); c.lineTo(cx + sd * 0.058 * T, y(0.752)); c.lineTo(cx + sd * 0.026 * T, y(0.69)); c.closePath(); c.fill(); c.stroke(); }
    buttons([0.66, 0.6, 0.52, 0.44], "rgba(0,0,0,.55)");
    const band = (x0: number, x1: number, yy: number, hgt: number) => { c.fillStyle = tape; c.fillRect(x0, yy, x1 - x0, hgt); c.strokeRect(x0, yy, x1 - x0, hgt); c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(x0, yy + hgt * 0.38, x1 - x0, hgt * 0.22); };
    for (const sd of [-1, 1]) { const xi = cx + sd * 0.026 * T, xo = cx + sd * tw; for (const f of [0.5, 0.415]) band(Math.min(xi, xo), Math.max(xi, xo), y(f), 0.032 * T);
      const vx = cx + sd * 0.088 * T; c.fillStyle = tape; c.beginPath(); c.moveTo(vx - 0.016 * T, y(0.84)); c.lineTo(vx + 0.016 * T, y(0.84)); c.lineTo(vx + 0.016 * T, y(0.5)); c.lineTo(vx - 0.016 * T, y(0.5)); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(vx - 0.0035 * T, y(0.84), 0.007 * T, y(0.5) - y(0.84)); }
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 0.004 * T; c.beginPath(); c.moveTo(cx - 0.028 * T, y(0.57)); c.lineTo(cx - 0.028 * T, y(0.3)); c.moveTo(cx + 0.028 * T, y(0.57)); c.lineTo(cx + 0.028 * T, y(0.3)); c.stroke(); c.strokeStyle = K;
    c.lineWidth = 0.005 * T; c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(cx + 0.045 * T, y(0.6), 0.055 * T, 0.05 * T); c.strokeRect(cx + 0.045 * T, y(0.6), 0.055 * T, 0.05 * T); c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(cx + 0.045 * T, y(0.6), 0.055 * T, 0.014 * T);
    c.lineWidth = 0.008 * T;
  } else if (o === "dress") { // v9: dress bodice (pattern from look.pattern); the flared skirt is drawn over the legs by drawSkirt
    c.fillStyle = look.shirt ?? "#fffaf0"; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx, y(0.735)); c.quadraticCurveTo(cx + sd * 0.07 * T, y(0.75), cx + sd * 0.085 * T, y(0.715)); c.quadraticCurveTo(cx + sd * 0.05 * T, y(0.68), cx, y(0.7)); c.closePath(); c.fill(); c.stroke(); }
    buttons([0.65, 0.6, 0.55], look.shirt ?? "#fffaf0"); c.lineWidth = 0.004 * T; for (const f of [0.65, 0.6, 0.55]) { c.beginPath(); c.arc(cx, y(f), 0.008 * T, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = look.belt ?? "rgba(0,0,0,.2)"; c.fillRect(cx - tw, y(0.49), tw * 2, 0.026 * T); c.lineWidth = 0.006 * T; c.strokeRect(cx - tw, y(0.49), tw * 2, 0.026 * T); c.lineWidth = 0.008 * T;
  } else if (o === "polo") {
    c.fillStyle = "rgba(255,255,255,.24)"; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.008 * T, y(0.708)); c.lineTo(cx + sd * 0.098 * T, y(0.748)); c.lineTo(cx + sd * 0.06 * T, y(0.664)); c.closePath(); c.fill(); c.stroke(); }
    c.lineWidth = 0.006 * T; c.strokeRect(cx - 0.016 * T, y(0.7), 0.032 * T, 0.095 * T); c.fillStyle = "#f4f4f4"; for (const f of [0.678, 0.632]) { c.beginPath(); c.arc(cx, y(f), 0.006 * T, 0, Math.PI * 2); c.fill(); c.stroke(); } c.lineWidth = 0.008 * T;
  } else if (o === "turtleneck") {
    c.strokeStyle = "rgba(0,0,0,.42)"; c.lineWidth = 0.008 * T; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(cx, y(0.745 - k * 0.017), 0.088 * T, 0.024 * T, 0, 0.1, Math.PI - 0.1); c.stroke(); } c.strokeStyle = K;
  } else if (o === "puffer") { // v10.1 quilted puffer jacket: horizontal baffles (highlight on top, shade at the stitch line), centre zip + pull, stand-collar lobes, hem band, welt pockets
    const step = 0.067; for (let f = 0.79; f > 0.33; f -= step) { const y0 = y(f), y1 = y(f - step), g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(255,255,255,.26)"); g.addColorStop(0.42, "rgba(255,255,255,0)"); g.addColorStop(0.8, "rgba(0,0,0,.08)"); g.addColorStop(1, "rgba(0,0,0,.30)"); c.fillStyle = g; c.fillRect(cx - tw, y0, tw * 2, y1 - y0);
      c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(cx - tw, y1 - 0.006 * T); c.quadraticCurveTo(cx, y1 + 0.01 * T, cx + tw, y1 - 0.006 * T); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(cx - tw, y(0.395), tw * 2, 0.04 * T); c.strokeStyle = K; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(cx - tw, y(0.395)); c.lineTo(cx + tw, y(0.395)); c.stroke();
    c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 0.006 * T; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * 0.05 * T, y(0.5)); c.lineTo(cx + sd * 0.085 * T, y(0.44)); c.stroke(); }
    c.strokeStyle = look.shirt ?? "#d6dbe4"; c.lineWidth = 0.007 * T; c.beginPath(); c.moveTo(cx, y(0.77)); c.lineTo(cx, y(0.36)); c.stroke();
    c.fillStyle = "#e3e7ee"; c.strokeStyle = K; c.lineWidth = 0.003 * T; c.beginPath(); c.roundRect(cx - 0.008 * T, y(0.715), 0.016 * T, 0.034 * T, 0.004 * T); c.fill(); c.stroke();
    c.lineWidth = 0.007 * T; for (const sd of [-1, 1]) { c.fillStyle = look.body; c.beginPath(); c.ellipse(cx + sd * 0.098 * T, y(0.752), 0.052 * T, 0.034 * T, sd * 0.35, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.22)"; c.beginPath(); c.ellipse(cx + sd * 0.09 * T, y(0.762), 0.03 * T, 0.012 * T, sd * 0.35, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = K; c.lineWidth = 0.008 * T;
  } else if (o === "tunic") {
    c.fillStyle = "rgba(0,0,0,.15)"; c.beginPath(); c.ellipse(cx, y(0.74), 0.09 * T, 0.03 * T, 0, 0, Math.PI * 2); c.fill();
    if (!look.pattern) pattern("quilt", "rgba(0,0,0,.6)"); belt(look.belt ?? "#5a3420");
  } else {
    c.fillStyle = "rgba(255,255,255,.35)"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 0.005 * T, y(0.725)); c.lineTo(cx + s * 0.06 * T, y(0.735)); c.lineTo(cx + s * 0.03 * T, y(0.69)); c.closePath(); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(cx, y(0.71)); c.lineTo(cx, y(0.4)); c.stroke(); buttons([0.64, 0.56, 0.48]); c.lineWidth = 0.006 * T; c.strokeRect(cx - 0.085 * T, y(0.63), 0.045 * T, 0.04 * T);
    if (v8) { c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(cx - 0.085 * T, y(0.63), 0.045 * T, 0.008 * T); }
  }
  if (v8 && look.pen) { // pen clipped in the breast pocket
    const at: Record<string, [number, number]> = { shirt: [-0.07, 0.63], zipshirt: [-0.075, 0.62], uniform: [-0.065, 0.645], labcoat: [0.06, 0.66] };
    const q = at[o] ?? at.shirt, px = cx + q[0] * T, py = y(q[1]);
    c.lineWidth = 0.0045 * T; c.fillStyle = "#e9edf5"; c.beginPath(); c.roundRect(px - 0.0055 * T, py - 0.03 * T, 0.011 * T, 0.034 * T, 0.004 * T); c.fill(); c.stroke();
    c.fillStyle = look.pen; c.beginPath(); c.roundRect(px - 0.0065 * T, py - 0.036 * T, 0.013 * T, 0.016 * T, 0.005 * T); c.fill(); c.stroke();
    c.strokeStyle = "#c9cdd8"; c.lineWidth = 0.003 * T; c.beginPath(); c.moveTo(px + 0.0065 * T, py - 0.03 * T); c.lineTo(px + 0.0065 * T, py + 0.002 * T); c.stroke(); c.strokeStyle = K; c.lineWidth = 0.008 * T; }
  if (look.belt && o !== "uniform" && o !== "tunic") belt(look.belt);
  if (look.chestLogo && getBrand(look.chestLogo)) { const tone = lum(look.body) < 0.45 ? "colorDark" : "color";
    if (look.chestLogoBig) drawLogo(c, look.chestLogo, cx - tw * 0.36, y(0.65), tw * 0.72, 0.12 * T, { variant: "full", tone });
    else drawLogo(c, look.chestLogo, cx + 0.022 * T, y(0.672), 0.07 * T, 0.042 * T, { variant: "mark", tone }); }
  if (look.chain) { // chunky neck chain hanging below the chin
    const x0 = cx - 0.1 * T, y0 = y(0.735), xc = cx, yc = y(0.575), x1 = cx + 0.1 * T, n = 17; c.lineWidth = 0.0028 * T;
    for (let k = 0; k <= n; k++) { const u = k / n, px = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * xc + u * u * x1, py = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * yc + u * u * y0;
      const tx = 2 * (1 - u) * (xc - x0) + 2 * u * (x1 - xc), ty = 2 * (1 - u) * (yc - y0) + 2 * u * (y0 - yc);
      c.save(); c.translate(px, py); c.rotate(Math.atan2(ty, tx)); c.fillStyle = look.chain; c.strokeStyle = "#6b4a0a"; c.beginPath(); c.ellipse(0, 0, 0.0115 * T, k % 2 ? 0.006 * T : 0.0085 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(-0.003 * T, -0.002 * T, 0.004 * T, 0.002 * T, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    c.strokeStyle = K; c.lineWidth = 0.008 * T; }
}

/* ---------------- v7 lanyard + badge card with a brand logo ---------------- */
function drawLanyard(c: CanvasRenderingContext2D, brandId: string, cx: number, T: number, y: (f: number) => number, t: number) {
  const b = getBrand(brandId); if (!b) return; const sw = Math.sin(t * 0.15) * 0.004 * T;
  for (const s of [-1, 1]) { const path = () => { c.beginPath(); c.moveTo(cx + s * 0.078 * T, y(0.745)); c.quadraticCurveTo(cx + s * 0.05 * T, y(0.62), cx + s * 0.008 * T + sw, y(0.566)); };
    c.strokeStyle = K; c.lineWidth = 0.02 * T; path(); c.stroke(); c.strokeStyle = b.primary; c.lineWidth = 0.013 * T; path(); c.stroke(); }
  const w = 0.092 * T, h = 0.122 * T, x = cx - w / 2 + sw, y0 = y(0.556);
  c.fillStyle = "#c9cdd8"; c.strokeStyle = K; c.lineWidth = 0.004 * T; c.fillRect(x + w / 2 - 0.012 * T, y(0.572), 0.024 * T, 0.018 * T); c.strokeRect(x + w / 2 - 0.012 * T, y(0.572), 0.024 * T, 0.018 * T);
  c.fillStyle = "#ffffff"; c.lineWidth = 0.005 * T; c.beginPath(); c.roundRect(x, y0, w, h, 0.008 * T); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.roundRect(x, y0, w, h, 0.008 * T); c.clip(); c.fillStyle = b.primary; c.fillRect(x, y0, w, 0.022 * T); c.restore();
  drawLogo(c, b, x + 0.008 * T, y0 + 0.03 * T, w - 0.016 * T, 0.05 * T, { variant: "full", tone: "color" });
  c.fillStyle = "#9aa0b0"; c.fillRect(x + 0.014 * T, y0 + 0.09 * T, w - 0.028 * T, 0.007 * T); c.fillRect(x + 0.022 * T, y0 + 0.104 * T, w - 0.044 * T, 0.006 * T);
}

/* ---------------- hair (front cap) ---------------- */
type Shp = (c: CanvasRenderingContext2D) => void;
// union of shapes with ONE ink outline around the silhouette (stroke all, then fill all on top)
function union(c: CanvasRenderingContext2D, shapes: Shp[], fill: string, OL: number) {
  c.save(); c.strokeStyle = K; c.lineWidth = OL * 1.7; c.lineJoin = "round";
  for (const sh of shapes) { c.beginPath(); sh(c); c.stroke(); }
  c.fillStyle = fill; for (const sh of shapes) { c.beginPath(); sh(c); c.fill(); }
  c.restore();
}
// hair cap: head-following arc over the top from the left temple (sideY) to the right one, back along a hairline that dips to midY
function capPath(c: CanvasRenderingContext2D, hx: number, hy: number, a: number, b: number, sideY: number, midY: number, ext = 1.03, extY = ext, lift = 0, bias = 0.55) {
  const sn = Math.max(-0.98, Math.min(0.98, (hy - lift - sideY) / (b * extY))), ph = Math.asin(sn), xl = hx - a * ext * Math.cos(ph);
  c.ellipse(hx, hy - lift, a * ext, b * extY, 0, Math.PI + ph, 2 * Math.PI - ph);
  c.quadraticCurveTo(hx + a * bias, midY, hx, midY); c.quadraticCurveTo(hx - a * bias, midY, xl, sideY); c.closePath();
}
// hair cap with a mature "M" hairline: temples at sideY, recessed corners at recY (x = +-rx*a), front centre at midY
function mCapPath(c: CanvasRenderingContext2D, hx: number, hy: number, a: number, b: number, T: number, sideY: number, recY: number, midY: number, rx = 0.52, ext = 1.04, extY = ext, lift = 0) {
  const sn = Math.max(-0.98, Math.min(0.98, (hy - lift - sideY) / (b * extY))), ph = Math.asin(sn), xl = hx - a * ext * Math.cos(ph);
  c.ellipse(hx, hy - lift, a * ext, b * extY, 0, Math.PI + ph, 2 * Math.PI - ph);
  c.quadraticCurveTo(hx + a * 0.93, recY - 0.004 * T, hx + a * rx, recY); c.quadraticCurveTo(hx + a * 0.24, midY - 0.004 * T, hx, midY);
  c.quadraticCurveTo(hx - a * 0.24, midY - 0.004 * T, hx - a * rx, recY); c.quadraticCurveTo(hx - a * 0.93, recY - 0.004 * T, xl, sideY); c.closePath();
}
const hh = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
// back layer of voluminous wavy hair (behind the head)
function drawWavyBack(c: CanvasRenderingContext2D, fill: string, hx: number, hy: number, a: number, b: number, T: number, OL: number, lag: number) {
  const sh: Shp[] = [(g) => { const low = 0.19 * T; g.moveTo(hx - a * 1.1, hy - 0.03 * T); g.quadraticCurveTo(hx - a * 1.25 + lag, hy + low * 0.6, hx - a * 0.8 + lag, hy + low); g.quadraticCurveTo(hx + lag, hy + low * 0.9, hx + a * 0.8 + lag, hy + low); g.quadraticCurveTo(hx + a * 1.25 + lag, hy + low * 0.6, hx + a * 1.1, hy - 0.03 * T); g.ellipse(hx, hy - 0.02 * T, a * 1.1, b * 1.12, 0, 0, Math.PI, true); g.closePath(); }];
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const x = hx + s * a * (1.14 + 0.05 * Math.sin(k * 2.1)) + lag * (k / 4), y = hy - 0.02 * T + k * 0.045 * T; sh.push((g) => g.arc(x, y, 0.042 * T, 0, Math.PI * 2)); }
  for (let k = 0; k < 5; k++) { const x = hx - a * 0.75 + k * a * 0.375 + lag, y = hy + 0.185 * T + Math.sin(k * 1.7) * 0.01 * T; sh.push((g) => g.arc(x, y, 0.036 * T, 0, Math.PI * 2)); }
  union(c, sh, fill, OL);
}
function drawHairFront(c: CanvasRenderingContext2D, hair: string, fill: string, hx: number, hy: number, a: number, b: number, T: number, OL: number, seed = 0, temple?: string) {
  if (hair === "none") return;
  // salt-and-pepper temples: tint the sides of a cap shape (clipped to it, so skin is never painted)
  const temples = (cap: Shp) => { if (!temple) return; c.save(); c.beginPath(); cap(c); c.clip(); c.fillStyle = temple; c.globalAlpha = 0.92;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(hx + s * a * 0.98, hy - 0.045 * T, 0.07 * T, 0.09 * T, s * 0.3, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 0.5; c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 0.004 * T; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(hx + s * a * (0.9 - k * 0.04), hy - (0.02 + k * 0.02) * T); c.lineTo(hx + s * a * (0.84 - k * 0.04), hy - (0.07 + k * 0.02) * T); c.stroke(); } c.restore(); };
  const E = (ang: number, sx: number, sy: number): [number, number] => [hx + Math.cos(ang) * a * sx, hy + Math.sin(ang) * b * sy];
  const strands = (col: string, wd: number, lines: [number, number, number, number, number, number][]) => { c.save(); c.strokeStyle = col; c.lineWidth = wd * T; c.lineCap = "round"; for (const [x0, y0, qx, qy, x1, y1] of lines) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(qx, qy, x1, y1); c.stroke(); } c.restore(); };
  const curls = (n: number, x0: number, x1: number, y0: number, y1: number, r: number) => { c.save(); c.strokeStyle = "rgba(0,0,0,.32)"; c.lineWidth = 0.0045 * T; for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * hh(seed + k * 3.1), y = y0 + (y1 - y0) * hh(seed + k * 7.3 + 1); c.beginPath(); c.arc(x, y, r * T, Math.PI * 0.15, Math.PI * 1.25); c.stroke(); } c.restore(); };
  if (hair === "curly" || hair === "curlyBig") { // short curly crop brushed forward / big unruly curls
    const big = hair === "curlyBig", sideY = hy + (big ? 0.012 : -0.018) * T, midY = hy - (big ? 0.078 : 0.074) * T, ext = big ? 1.05 : 1.03;
    const cap: Shp = (g) => capPath(g, hx, hy, a, b, sideY, midY, ext), sh: Shp[] = [cap];
    const n = big ? 14 : 11, r1 = (big ? 0.039 : 0.029) * T, a0 = big ? 0.9 : 1.04, a1 = big ? 2.1 : 1.96;
    for (let k = 0; k <= n; k++) { const [x, y] = E(Math.PI * (a0 + (a1 - a0) * k / n), big ? 1.04 : 1.0, big ? 1.06 : 1.02); sh.push((g) => g.arc(x, y, r1 * (0.88 + 0.24 * hh(seed + k)), 0, Math.PI * 2)); }
    if (big) for (let k = 0; k <= 6; k++) { const [x, y] = E(Math.PI * (1.18 + 0.64 * k / 6), 0.72, 1.14); sh.push((g) => g.arc(x, y, 0.041 * T, 0, Math.PI * 2)); }
    const m = 6; for (let k = 0; k <= m; k++) { const u = k / m - 0.5, x = hx + u * a * 1.45, y = midY + (sideY - midY) * Math.pow(Math.abs(u) * 1.44, 2) + 0.003 * T; sh.push((g) => g.arc(x, y, (big ? 0.03 : 0.024) * T, 0, Math.PI * 2)); }
    union(c, sh, fill, OL); temples(cap);
    curls(big ? 16 : 10, hx - a * 0.8, hx + a * 0.8, hy - b * (big ? 1.2 : 1.0), midY - 0.015 * T, big ? 0.016 : 0.011);
  } else if (hair === "slick") { // slicked back + side part, M hairline, smooth sheen (e.g. silver for Jensen Huang)
    const sideY = hy - 0.035 * T, recY = hy - 0.124 * T, midY = hy - 0.1 * T, px = hx - a * 0.4;
    const cap: Shp = (g) => mCapPath(g, hx, hy, a, b, T, sideY, recY, midY, 0.5, 1.045, 1.08, 0.008 * T); union(c, [cap], fill, OL); temples(cap);
    const sweep: [number, number, number, number, number, number][] = [0, 1, 2].map((k) => [px + 0.03 * T + k * 0.035 * T, midY - (0.012 + k * 0.004) * T, hx + a * (0.25 + k * 0.12), hy - b * (1.06 - k * 0.04), hx + a * (0.78 + k * 0.05), hy - b * (0.84 - k * 0.1)]);
    strands("rgba(0,0,0,.2)", 0.0055, sweep);
    strands("rgba(255,255,255,.5)", 0.006, [[px + 0.04 * T, hy - b * 1.0, hx + a * 0.2, hy - b * 1.12, hx + a * 0.62, hy - b * 0.98]]);
    strands("rgba(0,0,0,.42)", 0.006, [[px, recY + 0.004 * T, px - 0.006 * T, hy - b * 0.92, px + 0.004 * T, hy - b * 1.07]]);
    strands("rgba(0,0,0,.2)", 0.005, [[px - 0.02 * T, recY + 0.002 * T, hx - a * 0.72, hy - b * 0.9, hx - a * 0.9, hy - b * 0.6]]);
  } else if (hair === "sidepart") { // neat side part: fringe swept across to the right, visible part line
    const sideY = hy - 0.026 * T, px = hx - a * 0.42, partY = hy - 0.116 * T, ext = 1.045, extY = 1.07;
    const sn = Math.min(0.98, (hy - sideY) / (b * extY)), ph = Math.asin(sn), xl = hx - a * ext * Math.cos(ph);
    const cap: Shp = (g) => { g.ellipse(hx, hy - 0.004 * T, a * ext, b * extY, 0, Math.PI + ph, 2 * Math.PI - ph); g.quadraticCurveTo(hx + a * 0.78, hy - 0.072 * T, hx + a * 0.15, hy - 0.09 * T); g.quadraticCurveTo(hx - a * 0.16, hy - 0.098 * T, px, partY); g.quadraticCurveTo(hx - a * 0.78, hy - 0.1 * T, xl, sideY); g.closePath(); };
    union(c, [cap], fill, OL); temples(cap);
    strands("rgba(0,0,0,.5)", 0.0065, [[px, partY, px - 0.006 * T, hy - b * 0.95, px - 0.002 * T, hy - b * 1.08]]);
    strands("rgba(0,0,0,.2)", 0.005, [0, 1, 2].map((k) => [px + 0.015 * T, partY - (0.006 + k * 0.022) * T, hx + a * (0.2 + k * 0.05), hy - (0.135 + k * 0.022) * T, hx + a * (0.86 - k * 0.1), hy - (0.07 + k * 0.035) * T] as [number, number, number, number, number, number]));
    strands("rgba(255,255,255,.4)", 0.006, [[px + 0.035 * T, hy - 0.14 * T, hx + a * 0.15, hy - 0.165 * T, hx + a * 0.6, hy - 0.13 * T]]);
  } else if (hair === "tousled") { // soft short tousled crop with forward locks
    const sideY = hy - 0.025 * T, midY = hy - 0.078 * T; const cap: Shp = (g) => capPath(g, hx, hy, a, b, sideY, midY, 1.035), sh: Shp[] = [cap];
    for (const k of [-0.32, -0.1, 0.12, 0.33]) { const x0 = hx + k * a * 1.6; sh.push((g) => { g.moveTo(x0 - 0.036 * T, midY - 0.012 * T); g.quadraticCurveTo(x0 - 0.004 * T, midY + 0.008 * T, x0 + 0.014 * T, midY + 0.03 * T); g.quadraticCurveTo(x0 + 0.012 * T, midY + 0.004 * T, x0 + 0.04 * T, midY - 0.014 * T); g.closePath(); }); }
    for (const an of [1.34, 1.5, 1.63]) { const [x, y] = E(Math.PI * an, 0.98, 1.04); sh.push((g) => g.arc(x, y, 0.028 * T, 0, Math.PI * 2)); }
    union(c, sh, fill, OL); temples(cap);
    strands("rgba(0,0,0,.25)", 0.005, [[hx - a * 0.5, hy - b * 0.95, hx - a * 0.2, hy - 0.1 * T, hx - a * 0.15, midY], [hx + a * 0.2, hy - b * 1.0, hx + a * 0.35, hy - 0.11 * T, hx + a * 0.4, midY - 0.004 * T]]);
  } else if (hair === "swoop") { // big golden comb-over swoop: volume on top, front lip sweeping to the left, fluffy sides
    const sh: Shp[] = [
      (g) => capPath(g, hx, hy, a, b, hy - 0.03 * T, hy - 0.075 * T, 1.06, 1.1, 0.012 * T),
      (g) => g.ellipse(hx + 0.01 * T, hy - b * 0.74, a * 1.07, b * 0.6, 0, 0, Math.PI * 2),
      (g) => { g.moveTo(hx + a * 1.0, hy - 0.055 * T); g.bezierCurveTo(hx + a * 0.45, hy - 0.17 * T, hx - a * 0.55, hy - 0.15 * T, hx - a * 1.05, hy - 0.082 * T); g.bezierCurveTo(hx - a * 1.16, hy - 0.06 * T, hx - a * 1.02, hy - 0.034 * T, hx - a * 0.78, hy - 0.05 * T); g.bezierCurveTo(hx - a * 0.4, hy - 0.072 * T, hx + a * 0.35, hy - 0.06 * T, hx + a * 1.0, hy - 0.055 * T); g.closePath(); },
      (g) => g.ellipse(hx - a * 0.99, hy - 0.03 * T, 0.045 * T, 0.05 * T, 0.3, 0, Math.PI * 2),
      (g) => g.ellipse(hx + a * 1.0, hy - 0.035 * T, 0.05 * T, 0.056 * T, -0.3, 0, Math.PI * 2)];
    union(c, sh, fill, OL);
    strands("rgba(150,100,20,.55)", 0.005, [0, 1, 2, 3].map((k) => [hx + a * 0.85, hy - (0.12 + k * 0.016) * T, hx, hy - (0.21 - k * 0.02) * T, hx - a * (0.88 - k * 0.04), hy - (0.085 + k * 0.006) * T] as [number, number, number, number, number, number]));
    strands("rgba(255,255,255,.45)", 0.006, [[hx + a * 0.6, hy - 0.16 * T, hx - a * 0.1, hy - 0.2 * T, hx - a * 0.7, hy - 0.11 * T]]);
  } else if (hair === "pompadour") { // swept up and back with front height, M hairline (e.g. Elon Musk)
    const sideY = hy - 0.035 * T, recY = hy - 0.122 * T, midY = hy - 0.102 * T;
    const cap: Shp = (g) => mCapPath(g, hx, hy, a, b, T, sideY, recY, midY, 0.5, 1.05, 1.13, 0.012 * T);
    union(c, [cap, (g) => { g.moveTo(hx - a * 0.55, recY + 0.002 * T); g.quadraticCurveTo(hx - a * 0.2, hy - b * 1.22, hx + a * 0.62, recY - 0.004 * T); g.quadraticCurveTo(hx + a * 0.1, recY - 0.03 * T, hx - a * 0.55, recY + 0.002 * T); g.closePath(); }], fill, OL); temples(cap);
    strands("rgba(0,0,0,.3)", 0.0055, [-0.42, -0.14, 0.14, 0.42].map((u) => [hx + u * a * 1.05, midY + Math.abs(u) * 0.05 * T - 0.012 * T, hx + u * a * 1.0, hy - b * 1.12, hx + u * a * 0.55, hy - b * 1.2] as [number, number, number, number, number, number]));
    strands("rgba(255,255,255,.35)", 0.006, [[hx - a * 0.35, hy - b * 1.08, hx, hy - b * 1.27, hx + a * 0.38, hy - b * 1.16]]);
  } else if (hair === "brushup") { // short neat crop brushed up and back: soft raised front + small rounded tufts, M hairline (e.g. John Ternus)
    const sideY = hy - 0.03 * T, recY = hy - 0.112 * T, midY = hy - 0.098 * T;
    const cap: Shp = (g) => mCapPath(g, hx, hy, a, b, T, sideY, recY, midY, 0.56, 1.045, 1.1, 0.008 * T);
    const sh: Shp[] = [cap, (g) => { g.moveTo(hx - a * 0.64, recY + 0.004 * T); g.bezierCurveTo(hx - a * 0.5, hy - b * 1.4, hx + a * 0.5, hy - b * 1.42, hx + a * 0.72, recY - 0.002 * T); g.quadraticCurveTo(hx, recY - 0.03 * T, hx - a * 0.64, recY + 0.004 * T); g.closePath(); }];
    for (let k = 0; k < 5; k++) { const u = -0.36 + 0.18 * k, x = hx + u * a, y = hy - b * (1.2 - 0.25 * u * u) - 0.004 * T, ht = (0.02 + 0.005 * Math.sin(k * 2.3 + seed)) * T;
      sh.push((g) => { g.moveTo(x - 0.024 * T, y + 0.012 * T); g.quadraticCurveTo(x - 0.006 * T, y - ht, x + 0.016 * T, y - ht * 0.9); g.quadraticCurveTo(x + 0.012 * T, y - 0.002 * T, x + 0.026 * T, y + 0.012 * T); g.closePath(); }); }
    union(c, sh, fill, OL); temples(cap);
    strands("rgba(0,0,0,.28)", 0.005, [-0.45, -0.2, 0.05, 0.3].map((u) => [hx + u * a, midY - 0.006 * T, hx + u * a + 0.008 * T, hy - b * 1.08, hx + u * a + 0.028 * T, hy - b * 1.2] as [number, number, number, number, number, number]));
    strands("rgba(255,255,255,.34)", 0.006, [[hx - a * 0.42, hy - b * 1.12, hx - a * 0.05, hy - b * 1.3, hx + a * 0.4, hy - b * 1.2]]);
  } else if (hair === "tuft") { // rounded crop with a side-swept fringe and one pointed sprout on the crown
    const sideY = hy - 0.018 * T, midY = hy - 0.068 * T; const cap: Shp = (g) => capPath(g, hx, hy, a, b, sideY, midY, 1.04, 1.07, 0.004 * T, 0.62);
    const bx = hx - a * 0.04, by = hy - b * 1.02;
    const tuft: Shp = (g) => { g.moveTo(bx - 0.042 * T, by + 0.03 * T); g.bezierCurveTo(bx - 0.05 * T, by - 0.05 * T, bx - 0.01 * T, by - 0.1 * T, bx + 0.03 * T, by - 0.125 * T); g.bezierCurveTo(bx + 0.012 * T, by - 0.07 * T, bx + 0.05 * T, by - 0.03 * T, bx + 0.046 * T, by + 0.03 * T); g.closePath(); };
    const fringe: Shp = (g) => { g.moveTo(hx - a * 0.95, sideY - 0.004 * T); g.quadraticCurveTo(hx - a * 0.25, hy - 0.125 * T, hx + a * 0.6, midY + 0.01 * T); g.quadraticCurveTo(hx + a * 0.05, midY - 0.012 * T, hx - a * 0.95, sideY - 0.004 * T); g.closePath(); };
    union(c, [cap, tuft, fringe], fill, OL); temples(cap);
    strands("rgba(0,0,0,.25)", 0.005, [[hx - a * 0.6, hy - b * 0.9, hx - a * 0.1, hy - b * 1.05, hx + a * 0.5, hy - b * 0.8], [bx - 0.02 * T, by, bx, by - 0.06 * T, bx + 0.025 * T, by - 0.1 * T]]);
    strands("rgba(255,255,255,.4)", 0.006, [[hx - a * 0.45, hy - b * 1.0, hx, hy - b * 1.1, hx + a * 0.35, hy - b * 0.98]]);
  } else if (hair === "bun") { // pulled-back hair with a round top bun
    const sideY = hy - 0.03 * T, midY = hy - 0.098 * T; const cap: Shp = (g) => capPath(g, hx, hy, a, b, sideY, midY, 1.035, 1.06, 0.006 * T);
    const bun: Shp = (g) => g.arc(hx + a * 0.05, hy - b * 1.16, 0.068 * T, 0, Math.PI * 2);
    union(c, [bun, cap], fill, OL); temples(cap);
    strands("rgba(0,0,0,.2)", 0.005, [-0.6, -0.25, 0.1, 0.45].map((u) => [hx + u * a, midY - 0.004 * T, hx + u * a * 0.6, hy - b * 0.95, hx + a * 0.05 + u * 0.02 * T, hy - b * 1.08] as [number, number, number, number, number, number]));
    c.save(); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 0.005 * T; c.beginPath(); c.arc(hx + a * 0.05, hy - b * 1.16, 0.04 * T, Math.PI * 0.9, Math.PI * 1.9); c.stroke(); c.restore();
  } else if (hair === "spiky") { // v9 jagged crop: crown spikes fanning up/out + jagged fringe, shaded underside + crown highlight
    const sideY = hy - 0.022 * T, midY = hy - 0.088 * T, cap: Shp = (g) => capPath(g, hx, hy, a, b, sideY, midY, 1.04, 1.07, 0.004 * T, 0.6);
    const n = 8, spikes: Shp = (g) => { const a0 = Math.PI * 1.08, a1 = Math.PI * 1.92; const [sx0, sy0] = E(a0, 1.03, 1.0); g.moveTo(sx0, sy0);
      for (let k = 0; k < n; k++) { const u0 = (k + 0.5) / n, u1 = (k + 1) / n, an = a0 + (a1 - a0) * u0, L = 1.3 + 0.1 * Math.sin(k * 2.7 + seed) - 0.5 * Math.pow(Math.abs(u0 - 0.5), 2), lean = (u0 - 0.5) * 0.3;
        const [tx, ty] = E(an + lean, L, L * 1.02); g.lineTo(tx, ty - 0.01 * T); const [vx, vy] = E(a0 + (a1 - a0) * u1, 1.06, 1.06); g.lineTo(vx, vy); } g.closePath(); };
    const fringe: Shp = (g) => { g.moveTo(hx - a * 1.0, sideY - 0.01 * T); const m = 6; for (let k = 0; k <= m; k++) { const u = k / m, x = hx - a * 0.98 + u * a * 1.96; g.lineTo(x - 0.03 * T, midY - 0.032 * T); g.lineTo(x - 0.012 * T + (k % 2 ? 0.004 : -0.004) * T, midY + (0.016 + 0.01 * Math.sin(k * 1.9 + seed)) * T - Math.abs(u - 0.5) * 0.02 * T); }
      g.lineTo(hx + a * 1.0, sideY - 0.01 * T); g.quadraticCurveTo(hx, hy - b * 1.15, hx - a * 1.0, sideY - 0.01 * T); g.closePath(); };
    const sh = [spikes, cap, fringe]; union(c, sh, fill, OL); hairShade(c, sh, hx, hy, a, b, T, true); temples(cap);
    strands("rgba(0,0,0,.28)", 0.005, [[hx - a * 0.5, midY - 0.01 * T, hx - a * 0.55, hy - b * 1.1, hx - a * 0.75, hy - b * 1.3], [hx + a * 0.1, midY - 0.01 * T, hx + a * 0.1, hy - b * 1.15, hx + a * 0.2, hy - b * 1.38], [hx + a * 0.6, midY, hx + a * 0.65, hy - b * 1.05, hx + a * 0.95, hy - b * 1.2]]);
  } else if (hair === "afro") { // v9 textured afro: rounded volume built from curls (sides down to ear level), curly hairline, curl texture + crown highlight
    const cy = hy - 0.03 * T, R = a * 1.22, Rb = b * 1.33, sh: Shp[] = [(g) => capPath(g, hx, hy, a, b, hy - 0.01 * T, hy - 0.085 * T, 1.19, 1.28, 0.03 * T, 0.6)];
    const n = 15; for (let k = 0; k <= n; k++) { const an = Math.PI * (0.97 + 1.06 * k / n), r = (0.045 + 0.012 * hh(seed + k)) * T, x = hx + Math.cos(an) * R, y = cy + Math.sin(an) * Rb; sh.push((g) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }); }
    const m = 7; for (let k = 0; k <= m; k++) { const u = k / m - 0.5, x = hx + u * a * 1.7, y = hy - 0.092 * T + Math.pow(Math.abs(u) * 1.6, 2) * 0.06 * T; sh.push((g) => { g.moveTo(x + 0.03 * T, y); g.arc(x, y, 0.03 * T, 0, Math.PI * 2); }); }
    union(c, sh, fill, OL); hairShade(c, sh, hx, hy, a, b, T, true);
    c.save(); c.beginPath(); for (const f of sh) f(c); c.clip(); c.strokeStyle = "rgba(0,0,0,.34)"; c.lineWidth = 0.005 * T;
    for (let k = 0; k < 34; k++) { const x = hx - R + 2 * R * hh(seed + k * 3.1), y = cy - Rb + Rb * 1.2 * hh(seed + k * 7.3 + 2), r = (0.011 + 0.006 * hh(k + 9)) * T; c.beginPath(); c.arc(x, y, r, Math.PI * (0.1 + hh(k) * 0.5), Math.PI * (1.2 + hh(k) * 0.5)); c.stroke(); }
    c.strokeStyle = "rgba(255,240,220,.4)"; for (let k = 0; k < 9; k++) { const an = Math.PI * (1.25 + 0.5 * k / 8) + (LD < 0 ? -0.12 : LD > 0 ? 0.12 : 0), x = hx + Math.cos(an) * R * 0.78, y = cy + Math.sin(an) * Rb * 0.8; c.beginPath(); c.arc(x, y, 0.013 * T, Math.PI * 1.1, Math.PI * 1.8); c.stroke(); }
    c.restore();
  } else if (hair === "buzz") { // close crop: tinted cap + stipple, no outline
    c.save(); c.beginPath(); capPath(c, hx, hy, a, b, hy + 0.002 * T, hy - 0.088 * T, 1.0); c.globalAlpha = 0.45; c.fillStyle = fill; c.fill(); c.clip(); c.globalAlpha = 0.65;
    for (let k = 0; k < 90; k++) { c.beginPath(); c.arc(hx - a + 2 * a * hh(seed + k * 1.3), hy - b + b * 1.1 * hh(seed + k * 2.7 + 4), 0.0032 * T, 0, Math.PI * 2); c.fill(); } c.restore();
  } else if (hair === "bald") { // shiny dome: two cartoon gleam strokes
    c.save(); c.strokeStyle = "rgba(120,140,200,.55)"; c.lineWidth = 0.009 * T; c.lineCap = "round"; c.beginPath(); c.arc(hx - a * 0.18, hy - b * 0.18, b * 0.72, Math.PI * 1.17, Math.PI * 1.37); c.stroke(); c.beginPath(); c.arc(hx - a * 0.18, hy - b * 0.18, b * 0.72, Math.PI * 1.42, Math.PI * 1.48); c.stroke(); c.restore();
  }
  c.fillStyle = fill; c.strokeStyle = K; c.lineWidth = OL * 0.85;
  if (["curly", "curlyBig", "slick", "sidepart", "tousled", "swoop", "pompadour", "buzz", "bald", "brushup", "tuft", "bun", "spiky", "afro"].includes(hair)) return;
  if (hair === "wavy") { // front of the wavy style: soft fringe parted to one side
    union(c, [(g) => { g.ellipse(hx, hy, a * 1.04, b * 1.05, 0, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(hx + a * 0.6, hy - 0.05 * T, hx + a * 0.1, hy - 0.08 * T); g.quadraticCurveTo(hx - a * 0.5, hy - 0.1 * T, hx - a * 1.04, hy - 0.005 * T); g.closePath(); }], fill, OL);
    strands("rgba(0,0,0,.22)", 0.005, [[hx + a * 0.1, hy - 0.08 * T, hx + a * 0.3, hy - 0.14 * T, hx + a * 0.8, hy - 0.1 * T]]); return;
  }
  c.fillStyle = fill; c.strokeStyle = K; c.lineWidth = OL * 0.85;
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
  c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 0.008 * T; c.beginPath(); c.ellipse(hx, hy, a * 0.8, b * 0.82, 0, Math.PI * 1.25, Math.PI * 1.45); c.stroke(); c.strokeStyle = K;
}

/* ---------------- v9: hair shading (underside shadow + unlit-side crescent + crown highlight on the lit side), clipped to the hair shapes ---------------- */
function hairShade(c: CanvasRenderingContext2D, shapes: Shp[], hx: number, hy: number, a: number, b: number, T: number, crown: boolean) {
  c.save(); c.beginPath(); for (const f of shapes) f(c); c.clip();
  const g = c.createLinearGradient(hx, hy - b * 1.5, hx, hy + 0.02 * T); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.55, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(25,8,0,.38)"); c.fillStyle = g; c.fillRect(hx - a * 2, hy - b * 2, a * 4, b * 3);
  const side = LD || 1; c.filter = `blur(${0.01 * T}px)`; c.fillStyle = "rgba(30,10,40,.22)"; c.beginPath(); c.ellipse(hx + side * a * 1.05, hy - b * 0.4, a * 0.5, b * 1.1, 0, 0, Math.PI * 2); c.fill(); c.filter = "none";
  if (crown) { c.strokeStyle = "rgba(255,244,225,.55)"; c.lineWidth = 0.011 * T; c.lineCap = "round"; const off = -(LD || -1) * 0.25; c.beginPath(); c.ellipse(hx - (LD || -1) * a * 0.12, hy - b * 0.25, a * 0.78, b * 0.86, 0, Math.PI * (1.28 + off * 0.3), Math.PI * (1.52 + off * 0.3)); c.stroke();
    c.lineWidth = 0.006 * T; c.beginPath(); c.ellipse(hx - (LD || -1) * a * 0.12, hy - b * 0.25, a * 0.78, b * 0.86, 0, Math.PI * (1.57 + off * 0.3), Math.PI * (1.63 + off * 0.3)); c.stroke(); }
  c.restore();
}
/* ---------------- v9 fabric patterns (tartan / gingham check / polka dots / floral), filled over a rectangle (clip first) ---------------- */
const NEW_PATTERNS = ["tartan", "check", "dots", "floral"];
function patternFill(c: CanvasRenderingContext2D, kind: string, col: string, x0: number, x1: number, y0: number, y1: number, T: number) {
  c.save(); const S = 0.07 * T;
  if (kind === "tartan") { c.globalAlpha = 0.32; c.fillStyle = col; for (let x = x0 - S; x < x1; x += S) c.fillRect(x, y0, S * 0.42, y1 - y0); for (let y = y0; y < y1; y += S) c.fillRect(x0, y, x1 - x0, S * 0.42);
    c.globalAlpha = 0.5; c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 0.0035 * T; for (let x = x0 - S + S * 0.7; x < x1; x += S) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); } for (let y = y0 + S * 0.7; y < y1; y += S) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    c.globalAlpha = 0.55; c.strokeStyle = col; c.lineWidth = 0.004 * T; for (let x = x0 - S + S * 0.21; x < x1; x += S) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); } }
  if (kind === "check") { c.globalAlpha = 0.3; c.fillStyle = col; const q = S * 0.55; for (let x = x0; x < x1; x += q * 2) c.fillRect(x, y0, q, y1 - y0); for (let y = y0; y < y1; y += q * 2) c.fillRect(x0, y, x1 - x0, q); }
  if (kind === "dots") { c.fillStyle = col; let r = 0; for (let y = y0; y < y1; y += S * 0.6, r++) for (let x = x0 + (r % 2) * S * 0.35; x < x1; x += S * 0.7) { c.beginPath(); c.arc(x, y, 0.011 * T, 0, Math.PI * 2); c.fill(); } }
  if (kind === "floral") { let r = 0; for (let y = y0 + S * 0.4; y < y1; y += S * 0.9, r++) for (let x = x0 + (r % 2) * S * 0.55; x < x1; x += S * 1.1) { c.fillStyle = col; for (let k = 0; k < 5; k++) { const an = k * Math.PI * 0.4 + r; c.beginPath(); c.ellipse(x + Math.cos(an) * 0.012 * T, y + Math.sin(an) * 0.012 * T, 0.011 * T, 0.007 * T, an, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(x, y, 0.006 * T, 0, Math.PI * 2); c.fill(); c.fillStyle = "rgba(40,120,60,.7)"; c.beginPath(); c.ellipse(x + 0.022 * T, y + 0.012 * T, 0.01 * T, 0.004 * T, 0.6, 0, Math.PI * 2); c.fill(); } }
  c.restore();
}
/* ---------------- v9 overalls: denim legs-top below the torso hem are part of the torso; this adds the cuffed trouser stubs over the stick legs ---------------- */
function drawOverallLegs(c: CanvasRenderingContext2D, look: Look, cx: number, half: number, T: number, waist: number, bot: number, OL: number) {
  void waist; c.save(); c.fillStyle = look.over ?? "#3f63a8"; c.strokeStyle = K; c.lineWidth = OL * 0.8;
  for (const sd of [-1, 1]) { const x = cx + sd * 0.05 * T; c.beginPath(); c.roundRect(x - 0.032 * T, bot - 0.03 * T, 0.064 * T, 0.07 * T, 0.012 * T); c.fill(); c.stroke(); c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(x - 0.03 * T, bot + 0.022 * T, 0.06 * T, 0.012 * T); c.fillStyle = look.over ?? "#3f63a8"; }
  c.restore(); void half;
}
/* ---------------- v9 dress skirt: A-line flare from the waist over the legs, pattern, folds, shading, swaying scalloped hem ---------------- */
function drawSkirt(c: CanvasRenderingContext2D, look: Look, cx: number, half: number, T: number, top: number, hem: number, w: number, amp: number, t: number, ld: number, OL: number) {
  const sway = Math.sin(w) * 0.012 * T * amp + Math.sin(t * 0.15) * 0.003 * T, wt = half * 0.98, wb = half + 0.08 * T;
  const path = () => { c.beginPath(); c.moveTo(cx - wt, top); c.lineTo(cx + wt, top); c.quadraticCurveTo(cx + wb * 0.95, (top + hem) / 2, cx + wb + sway, hem); const n = 4; for (let k = 1; k <= n; k++) { const x1 = cx + wb + sway - (2 * wb) * k / n, xm = x1 + wb / n; c.quadraticCurveTo(xm, hem + 0.018 * T, x1, hem); } c.quadraticCurveTo(cx - wb * 0.95, (top + hem) / 2, cx - wt, top); c.closePath(); };
  c.save(); c.fillStyle = look.body; path(); c.fill(); c.save(); path(); c.clip();
  if (look.pattern) { if (NEW_PATTERNS.includes(look.pattern)) patternFill(c, look.pattern, look.patternColor ?? "#2b1a10", cx - wb - 0.05 * T, cx + wb + 0.05 * T, top, hem + 0.03 * T, T); }
  const g = c.createLinearGradient(cx - wb, 0, cx + wb, 0); const dk = "rgba(28,8,40,.26)", cl = "rgba(0,0,0,0)"; g.addColorStop(0, ld > 0 ? dk : cl); g.addColorStop(0.5, cl); g.addColorStop(1, ld > 0 ? cl : dk); c.fillStyle = g; c.fillRect(cx - wb * 1.3, top, wb * 2.6, hem - top + 0.05 * T);
  c.strokeStyle = "rgba(0,0,0,.22)"; c.lineWidth = 0.005 * T; for (const u of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(cx + u * wt * 0.8, top + 0.02 * T); c.quadraticCurveTo(cx + u * wb * 0.7, (top + hem) / 2, cx + u * wb + sway * 0.8, hem); c.stroke(); }
  c.restore(); c.strokeStyle = K; c.lineWidth = OL; path(); c.stroke(); c.restore();
}

/* ---------------- hats ---------------- */
function drawHat(c: CanvasRenderingContext2D, look: Look, hx: number, hy: number, a: number, b: number, T: number, OL: number) {
  if (!look.hat) return; const st = look.hatStyle ?? "dome"; c.fillStyle = look.hat; c.strokeStyle = K; c.lineWidth = OL * 0.9;
  if (st === "dome") { c.beginPath(); c.ellipse(hx, hy, a * 1.04, b * 1.05, 0, Math.PI * 1.03, Math.PI * 1.97); c.quadraticCurveTo(hx, hy - 0.085 * T, hx - a * 1.04, hy - b * 0.15); c.closePath(); c.fill(); c.stroke(); }
  const lb = look.hatLogo ? getBrand(look.hatLogo) : undefined;
  const logoTone = () => look.hatLogoTone ?? (lb && look.hat?.toLowerCase() === lb.hat.color.toLowerCase() ? lb.hat.tone : lum(look.hat) < 0.45 ? "colorDark" : "color");
  if (st === "hardhat") { const dome = () => { c.beginPath(); c.ellipse(hx, hy - 0.06 * T, a * 1.06, 0.15 * T, 0, Math.PI, Math.PI * 2); c.closePath(); };
    dome(); c.fill(); c.stroke(); c.beginPath(); c.roundRect(hx - a * 1.22, hy - 0.075 * T, a * 2.44, 0.026 * T, 0.012 * T); c.fill(); c.stroke();
    if (lb) { c.save(); dome(); c.clip(); c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(hx - 0.012 * T, hy - 0.215 * T, 0.024 * T, 0.04 * T); c.fillStyle = "rgba(0,0,0,.1)"; c.beginPath(); c.ellipse(hx, hy - 0.06 * T, a * 1.06, 0.15 * T, 0, Math.PI * 1.65, Math.PI * 2); c.lineTo(hx + a * 0.75, hy - 0.06 * T); c.fill();
      drawLogo(c, lb, hx - a * 0.68, hy - 0.17 * T, a * 1.36, 0.082 * T, { variant: lb.hat.variant, tone: logoTone() }); c.restore(); }
    else { c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(hx - 0.012 * T, hy - 0.2 * T, 0.024 * T, 0.12 * T); } }
  if (st === "crown") { const g0 = look.hat!, w = a * 0.92, by = hy - b * 0.8, top = hy - b - 0.1 * T, pk = [-1, -0.5, 0, 0.5, 1];
    c.beginPath(); c.moveTo(hx - w, by); pk.forEach((u, i) => { c.lineTo(hx + u * w, top + (i % 2 ? 0.018 * T : 0)); if (i < 4) c.lineTo(hx + (u + 0.25) * w, top + 0.07 * T); }); c.lineTo(hx + w, by); c.closePath(); c.fillStyle = g0; c.fill(); c.stroke();
    c.fillStyle = look.hatBand ?? "#d99a1e"; c.fillRect(hx - w, by - 0.036 * T, 2 * w, 0.036 * T); c.strokeRect(hx - w, by - 0.036 * T, 2 * w, 0.036 * T);
    [["#e5233a", 0], ["#2f8cff", -0.55], ["#2fd46a", 0.55]].forEach(([cc, u]) => { c.fillStyle = cc as string; c.beginPath(); c.arc(hx + (u as number) * w, by - 0.018 * T, 0.012 * T, 0, Math.PI * 2); c.fill(); c.lineWidth = OL * 0.5; c.stroke(); });
    c.fillStyle = "#fff3a0"; pk.forEach((u, i) => { c.beginPath(); c.arc(hx + u * w, top + (i % 2 ? 0.018 * T : 0), 0.012 * T, 0, Math.PI * 2); c.fill(); c.stroke(); }); c.lineWidth = OL * 0.9;
    if (lb) drawLogo(c, lb, hx - w * 0.5, by - 0.034 * T, w, 0.032 * T, { variant: "word", tone: "black" }); }
  if (st === "cap") { c.beginPath(); c.ellipse(hx, hy - 0.07 * T, a * 1.02, 0.13 * T, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#1b1b2a"; c.beginPath(); c.ellipse(hx + a * 0.55, hy - 0.072 * T, a * 0.75, 0.02 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); if (look.hatBand) { c.fillStyle = look.hatBand; c.fillRect(hx - a, hy - 0.1 * T, a * 2, 0.022 * T); c.strokeRect(hx - a, hy - 0.1 * T, a * 2, 0.022 * T); } c.fillStyle = "#ffc23a"; c.beginPath(); c.arc(hx, hy - (lb ? 0.196 : 0.14) * T, (lb ? 0.012 : 0.018) * T, 0, Math.PI * 2); c.fill(); c.stroke();
    if (lb) drawLogo(c, lb, hx - a * 0.55, hy - 0.178 * T, a * 1.1, 0.07 * T, { variant: lb.hat.variant, tone: logoTone() }); }
  if (st === "peaked") { // police / guard peaked cap: flat wide crown, dark band, glossy visor, gold badge
    c.beginPath(); c.moveTo(hx - a * 0.97, hy - 0.1 * T); c.lineTo(hx - a * 1.22, hy - 0.2 * T); c.quadraticCurveTo(hx - a * 0.2, hy - 0.285 * T, hx + a * 1.22, hy - 0.2 * T); c.lineTo(hx + a * 0.97, hy - 0.1 * T); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.14)"; c.beginPath(); c.moveTo(hx - a * 1.05, hy - 0.2 * T); c.quadraticCurveTo(hx - a * 0.2, hy - 0.265 * T, hx + a * 0.9, hy - 0.215 * T); c.quadraticCurveTo(hx - a * 0.2, hy - 0.24 * T, hx - a * 1.05, hy - 0.2 * T); c.fill();
    c.fillStyle = look.hatBand ?? "#15151d"; c.beginPath(); c.rect(hx - a * 0.98, hy - 0.135 * T, a * 1.96, 0.04 * T); c.fill(); c.stroke();
    c.fillStyle = "#101018"; c.beginPath(); c.ellipse(hx, hy - 0.096 * T, a * 1.0, 0.045 * T, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 0.006 * T; c.beginPath(); c.ellipse(hx, hy - 0.094 * T, a * 0.8, 0.03 * T, 0, 0.35, Math.PI - 0.35); c.stroke(); c.strokeStyle = K; c.lineWidth = OL * 0.6;
    c.fillStyle = "#e9b93a"; const bx = hx, by = hy - 0.165 * T; c.beginPath(); c.moveTo(bx, by - 0.03 * T); c.lineTo(bx + 0.024 * T, by - 0.018 * T); c.lineTo(bx + 0.02 * T, by + 0.012 * T); c.lineTo(bx, by + 0.026 * T); c.lineTo(bx - 0.02 * T, by + 0.012 * T); c.lineTo(bx - 0.024 * T, by - 0.018 * T); c.closePath(); c.fill(); c.stroke(); c.lineWidth = OL * 0.9; }
  if (st === "brim") { c.beginPath(); c.moveTo(hx - 0.13 * T, hy - 0.11 * T); c.quadraticCurveTo(hx - 0.14 * T, hy - 0.25 * T, hx - 0.04 * T, hy - 0.245 * T); c.quadraticCurveTo(hx, hy - 0.225 * T, hx + 0.04 * T, hy - 0.245 * T); c.quadraticCurveTo(hx + 0.14 * T, hy - 0.25 * T, hx + 0.13 * T, hy - 0.11 * T); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = look.hatBand ?? "#1b1b2a"; c.fillRect(hx - 0.132 * T, hy - 0.15 * T, 0.264 * T, 0.03 * T); c.strokeRect(hx - 0.132 * T, hy - 0.15 * T, 0.264 * T, 0.03 * T);
    c.fillStyle = look.hat; c.beginPath(); c.ellipse(hx, hy - 0.115 * T, 0.26 * T, 0.035 * T, -0.04, 0, Math.PI * 2); c.fill(); c.stroke(); }
  if (st === "chef") { c.beginPath(); c.roundRect(hx - a * 0.78, hy - 0.2 * T, a * 1.56, 0.11 * T, 0.01 * T); c.fill(); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const x = hx - a * 0.62 + i * a * 0.41; c.moveTo(x + 0.06 * T, hy - 0.2 * T); c.arc(x, hy - 0.235 * T, 0.062 * T, 0, Math.PI * 2); } c.fill(); c.beginPath(); for (let i = 0; i < 4; i++) { const x = hx - a * 0.62 + i * a * 0.41; c.arc(x, hy - 0.235 * T, 0.062 * T, Math.PI * 0.85, Math.PI * 2.15); } c.stroke(); c.strokeStyle = "rgba(0,0,0,.15)"; c.beginPath(); c.moveTo(hx - a * 0.2, hy - 0.19 * T); c.lineTo(hx - a * 0.2, hy - 0.1 * T); c.moveTo(hx + a * 0.25, hy - 0.19 * T); c.lineTo(hx + a * 0.25, hy - 0.1 * T); c.stroke(); }
  if (st === "beanie") { // v10.1 knit beanie: slouchy ribbed dome + fold-up ribbed cuff above the brows + fluffy pom-pom (hatBand = cuff / pom colour)
    const yB = hy - 0.068 * T, yT = hy - 0.128 * T, top = hy - 0.198 * T, cuffC = look.hatBand ?? look.hat!;
    const dome = () => { c.beginPath(); c.moveTo(hx - 0.163 * T, yT + 0.008 * T); c.bezierCurveTo(hx - 0.178 * T, yT - 0.062 * T, hx - 0.075 * T, top, hx + 0.008 * T, top); c.bezierCurveTo(hx + 0.088 * T, top + 0.002 * T, hx + 0.178 * T, yT - 0.058 * T, hx + 0.163 * T, yT + 0.008 * T); c.closePath(); };
    const cuff = () => { c.beginPath(); c.moveTo(hx - 0.168 * T, yT); c.quadraticCurveTo(hx, yT + 0.016 * T, hx + 0.168 * T, yT); c.lineTo(hx + 0.176 * T, yB); c.quadraticCurveTo(hx, yB + 0.024 * T, hx - 0.176 * T, yB); c.closePath(); };
    const shade = (fn: () => void) => { c.save(); fn(); c.clip(); const g = c.createLinearGradient(hx - 0.18 * T, 0, hx + 0.18 * T, 0); const dk = "rgba(30,10,40,.30)", lt = "rgba(255,255,255,.16)"; g.addColorStop(0, LD < 0 ? lt : dk); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, LD < 0 ? dk : lt); c.fillStyle = g; c.fillRect(hx - 0.2 * T, top - 0.02 * T, 0.4 * T, yB - top + 0.05 * T); c.restore(); };
    dome(); c.fill(); shade(dome); c.save(); dome(); c.clip(); c.strokeStyle = "rgba(0,0,0,.14)"; c.lineWidth = 0.005 * T;
    for (let i = -5; i <= 5; i++) { const x0 = hx + i * 0.03 * T; c.beginPath(); c.moveTo(x0, yT + 0.01 * T); c.quadraticCurveTo(x0 + i * 0.004 * T, yT - 0.04 * T, hx + i * 0.012 * T, top); c.stroke(); } c.restore();
    c.strokeStyle = K; dome(); c.stroke();
    c.fillStyle = cuffC; cuff(); c.fill(); shade(cuff); c.save(); cuff(); c.clip(); c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 0.0045 * T; for (let i = -8; i <= 8; i++) { const x0 = hx + i * 0.021 * T; c.beginPath(); c.moveTo(x0, yT - 0.01 * T); c.lineTo(x0 * 1 + i * 0.0006 * T, yB + 0.03 * T); c.stroke(); } c.restore();
    c.strokeStyle = K; cuff(); c.stroke();
    const px = hx + 0.008 * T, py = top - 0.032 * T, pr = 0.043 * T; c.fillStyle = cuffC; c.beginPath(); for (let i = 0; i <= 18; i++) { const an = (i / 18) * Math.PI * 2, r = pr * (i % 2 ? 0.86 : 1.06); i ? c.lineTo(px + Math.cos(an) * r, py + Math.sin(an) * r) : c.moveTo(px + r, py); } c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.3)"; c.beginPath(); c.arc(px + LD * 0.012 * T, py - 0.012 * T, pr * 0.42, 0, Math.PI * 2); c.fill(); }
  if (st === "headband") { c.save(); c.beginPath(); c.ellipse(hx, hy, a * 1.03, b * 1.04, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = look.hat; c.fillRect(hx - a * 1.1, hy - 0.09 * T, a * 2.2, 0.03 * T); c.restore(); c.beginPath(); c.moveTo(hx - a * 1.0, hy - 0.09 * T); c.quadraticCurveTo(hx, hy - 0.1 * T, hx + a * 1.0, hy - 0.09 * T); c.moveTo(hx - a * 1.01, hy - 0.06 * T); c.quadraticCurveTo(hx, hy - 0.07 * T, hx + a * 1.01, hy - 0.06 * T); c.stroke(); c.fillStyle = look.hat; c.beginPath(); c.moveTo(hx - a, hy - 0.075 * T); c.lineTo(hx - a - 0.05 * T, hy - 0.03 * T); c.lineTo(hx - a - 0.02 * T, hy - 0.02 * T); c.closePath(); c.fill(); c.stroke(); }
}

/* ---------------- face: dot / half-lid eyes, thick brows, punchy mouths ---------------- */
function drawFace(c: CanvasRenderingContext2D, look: Look, p: Pose, m: Mood, hx: number, hy: number, T: number, tsec: number, seed: number, talk: boolean, openK: number, a = 0.165 * T, b = 0.15 * T) {
  const fx = (p.lookX ?? 0) * 0.035 * T, nerv = p.nerv ?? 0;
  const ex = 0.062 * T, eyY = hy + 0.002 * T, er = 0.016 * T * (look.eyeScale ?? 1);
  const dart = nerv ? Math.sin(p.t * 0.33) * 0.008 * T * nerv : 0;
  const bph = tsec * 0.35 + hash(seed) * 3; const bfr = bph - Math.floor(bph);
  const blink = (p.blink ?? true) && (bfr < 0.036 || (hash(Math.floor(bph) + seed) > 0.8 && bfr > 0.06 && bfr < 0.09)) && m !== "shock" && m !== "laugh" && m !== "grin" && m !== "sleep" && m !== "drowsy";
  const beam = m === "beam";
  c.strokeStyle = K; c.fillStyle = K; c.lineCap = "round";
  const eye = (s: number) => {
    const x = hx + fx + dart + s * ex, yy = eyY;
    if (p.eyeFx) { drawEyeFx(c, p.eyeFx, x, yy, er, s, T, p.t); c.fillStyle = K; c.strokeStyle = K; return; }
    if (blink) { c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(x - er * 1.1, yy + er * 0.2); c.quadraticCurveTo(x, yy + er * 0.7, x + er * 1.1, yy + er * 0.2); c.stroke(); return; }
    if (m === "laugh" || m === "grin") { c.lineWidth = 0.012 * T; c.beginPath(); c.moveTo(x - er * 1.2, yy + er * 0.5); c.quadraticCurveTo(x, yy - er * 1.3, x + er * 1.2, yy + er * 0.5); c.stroke(); return; }
    if (m === "shock") { c.fillStyle = "#fff"; c.lineWidth = 0.009 * T; c.beginPath(); c.arc(x, yy, er * 1.9, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = K; c.beginPath(); c.arc(x + dart * 0.5, yy, er * 0.75, 0, Math.PI * 2); c.fill(); return; }
    if (m === "sleep") { c.lineWidth = 0.012 * T; c.beginPath(); c.moveTo(x - er * 1.25, yy + er * 0.15); c.quadraticCurveTo(x, yy + er * 1.15, x + er * 1.25, yy + er * 0.15); c.stroke(); return; } // v10.1 closed lids (sleep / unconscious)
    if (m === "drowsy") { const ry = er * 1.3, ly = yy + ry * 0.38; c.fillStyle = K; c.beginPath(); c.ellipse(x, ly, er * 0.98, ry * 0.5, 0, 0, Math.PI); c.closePath(); c.fill(); c.lineWidth = 0.012 * T; c.beginPath(); c.moveTo(x - er * 1.55, ly + er * 0.05); c.quadraticCurveTo(x, ly - er * 0.32, x + er * 1.55, ly + er * 0.05); c.stroke(); return; } // v10.1 heavy lids
    if (beam) { const rx = er * 1.02, ry = er * 1.35; c.fillStyle = K; c.beginPath(); c.ellipse(x, yy, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = look.headColor ?? "#ffffff"; c.beginPath(); c.ellipse(x, yy + ry * 1.12, rx * 1.9, ry * 0.72, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = K; return; }
    const half = m === "deadpan" || m === "smirk" || m === "angry" || m === "focus" || m === "pout";
    const rx = er * (m === "gulp" ? 0.8 : 0.95), ry = er * (m === "gulp" ? 1.1 : 1.35);
    c.fillStyle = K; c.beginPath();
    if (half) { const tiltLid = m === "angry" ? s * -0.35 : m === "smirk" && s > 0 ? -0.15 : 0; c.ellipse(x, yy + ry * 0.15, rx * 1.05, ry * 0.85, 0, -tiltLid, Math.PI - tiltLid); c.closePath(); c.fill(); c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(x - rx * 1.5, yy + ry * 0.15 + Math.sin(-tiltLid) * rx * 1.5); c.lineTo(x + rx * 1.5, yy + ry * 0.15 - Math.sin(-tiltLid) * rx * 1.5); c.stroke(); }
    else if (m === "sad") { c.ellipse(x, yy + ry * 0.2, rx, ry * 0.8, 0, -s * 0.35, Math.PI - s * 0.35); c.closePath(); c.fill(); }
    else { c.ellipse(x, yy, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
    if (look.lashes) { c.strokeStyle = K; c.lineWidth = 0.007 * T; for (let k = 0; k < 2; k++) { const an = -Math.PI / 2 + s * (0.75 + k * 0.4); c.beginPath(); c.moveTo(x + Math.cos(an) * er * 1.2, yy + Math.sin(an) * er * 1.3); c.lineTo(x + Math.cos(an) * er * 2.1, yy + Math.sin(an) * er * 2.1); c.stroke(); } }
  };
  eye(-1); eye(1);
  // thick short brows that carry the emotion: [raise, innerDown] per mood, per side
  const B: Record<Mood, [number, number, number, number]> = { smile: [0.004, -0.002, 0.004, -0.002], grin: [0.008, -0.004, 0.008, -0.004], laugh: [0.01, -0.005, 0.01, -0.005], shock: [0.022, -0.006, 0.022, -0.006], deadpan: [-0.006, 0.0, -0.006, 0.0], worry: [0.008, -0.014, 0.008, -0.014], sad: [0.004, -0.014, 0.004, -0.014], gulp: [0.01, -0.012, 0.01, -0.012], angry: [-0.004, 0.016, -0.004, 0.016], smirk: [-0.004, 0.006, 0.016, -0.008], focus: [-0.006, 0.01, -0.002, 0.008], pout: [-0.002, 0.01, -0.002, 0.01], beam: [0.012, -0.004, 0.012, -0.004], sleep: [-0.004, -0.003, -0.004, -0.003], drowsy: [0.006, -0.008, 0.006, -0.008] };
  const lift = talk ? Math.pow(Math.max(0, Math.sin(tsec * 1.9 + seed)), 4) * 0.01 * T : 0;
  c.strokeStyle = K; c.lineWidth = 0.021 * T * (look.browScale ?? 1);
  for (const s of [-1, 1]) {
    const [rs, ds] = s < 0 ? [B[m][0], B[m][1]] : [B[m][2], B[m][3]];
    const bx = hx + fx + s * ex * 1.02, by = eyY - 0.05 * T - rs * T - lift - (nerv ? Math.sin(p.t * 0.7 + s) * 0.003 * T : 0);
    const inner = bx - s * 0.028 * T, outer = bx + s * 0.03 * T;
    c.beginPath(); c.moveTo(inner, by + ds * T); c.quadraticCurveTo(bx, by - 0.006 * T + (ds * T) * 0.2, outer, by - ds * T * 0.6); c.stroke();
  }
  const mx = hx + fx * 1.1, my = hy + 0.078 * T;
  if (look.beard) drawBeard(c, look, hx + fx * 0.6, hy, a, b, T);
  if (look.glasses === true || look.glasses === "round") { c.strokeStyle = K; c.lineWidth = 0.009 * T; c.fillStyle = "rgba(190,225,255,.22)"; for (const s of [-1, 1]) { c.beginPath(); c.arc(hx + fx + s * ex, eyY, 0.036 * T, 0, Math.PI * 2); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(hx + fx - ex + 0.036 * T, eyY); c.lineTo(hx + fx + ex - 0.036 * T, eyY); c.stroke(); }
  else if (look.glasses) drawGlasses(c, look.glasses, hx + fx, hx, eyY, ex, a, T, look.glassesColor);
  // mustache (a short/full/goatee beard brings its own in the beard colour)
  const must = look.mustache ?? (look.beard && look.beardStyle !== "stubble" ? look.beard : undefined);
  if (must && !look.mustache) { c.fillStyle = must; c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 0.003 * T; c.beginPath(); c.moveTo(mx - 0.05 * T, my - 0.004 * T); c.quadraticCurveTo(mx - 0.028 * T, my - 0.03 * T, mx, my - 0.024 * T); c.quadraticCurveTo(mx + 0.028 * T, my - 0.03 * T, mx + 0.05 * T, my - 0.004 * T); c.quadraticCurveTo(mx, my - 0.014 * T, mx - 0.05 * T, my - 0.004 * T); c.closePath(); c.fill(); c.stroke(); }
  else if (must) { c.fillStyle = must; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(mx, my - 0.03 * T); c.quadraticCurveTo(mx - 0.035 * T, my - 0.045 * T, mx - 0.065 * T, my - 0.012 * T); c.quadraticCurveTo(mx - 0.03 * T, my - 0.02 * T, mx, my - 0.018 * T); c.quadraticCurveTo(mx + 0.03 * T, my - 0.02 * T, mx + 0.065 * T, my - 0.012 * T); c.quadraticCurveTo(mx + 0.035 * T, my - 0.045 * T, mx, my - 0.03 * T); c.fill(); c.stroke(); }
  if (look.mask) { c.fillStyle = look.mask; c.lineWidth = 0.007 * T; c.beginPath(); c.roundRect(mx - 0.085 * T, my - 0.04 * T, 0.17 * T, 0.075 * T, 0.02 * T); c.fill(); c.stroke(); c.lineWidth = 0.004 * T; for (const k of [-0.015, 0.005, 0.022]) { c.beginPath(); c.moveTo(mx - 0.07 * T, my + k * T); c.lineTo(mx + 0.07 * T, my + k * T); c.stroke(); } return; }
  // mouth
  c.strokeStyle = K; c.lineWidth = 0.013 * T;
  const dark = "#3a1020", tongue = "#ff6f8a";
  const openMouth = (wd: number, ht: number, teeth = false) => { c.fillStyle = dark; c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(mx - wd, my - ht * 0.15); c.quadraticCurveTo(mx, my - ht * 0.35, mx + wd, my - ht * 0.15); c.quadraticCurveTo(mx + wd * 0.9, my + ht, mx, my + ht); c.quadraticCurveTo(mx - wd * 0.9, my + ht, mx - wd, my - ht * 0.15); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = tongue; c.beginPath(); c.ellipse(mx, my + ht * 0.95, wd * 0.6, ht * 0.45, 0, 0, Math.PI * 2); c.fill(); if (teeth) { c.fillStyle = "#fff"; c.fillRect(mx - wd, my - ht * 0.4, wd * 2, ht * 0.4); } c.restore(); c.stroke(); };
  const teethBar = (wd: number, ht: number, curve: number) => { c.fillStyle = "#fff"; c.lineWidth = 0.01 * T; c.beginPath(); c.moveTo(mx - wd, my - ht / 2 - curve); c.quadraticCurveTo(mx, my - ht / 2 + curve, mx + wd, my - ht / 2 - curve); c.lineTo(mx + wd, my + ht / 2 - curve); c.quadraticCurveTo(mx, my + ht / 2 + curve, mx - wd, my + ht / 2 - curve); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 0.005 * T; c.beginPath(); c.moveTo(mx - wd, my - curve * 0.3); c.quadraticCurveTo(mx, my + curve * 0.8, mx + wd, my - curve * 0.3); for (let i = -2; i <= 2; i++) { const x = mx + i * wd * 0.38; c.moveTo(x, my - ht / 2 + curve * 0.6); c.lineTo(x, my + ht / 2 + curve * 0.6); } c.stroke(); };
  if (p.action === "shiver" && !(talk && openK > 0)) { const ch = Math.abs(Math.sin(2 * Math.PI * 11 * tsec + seed)); teethBar(0.042 * T, (0.02 + 0.012 * ch) * T, 0.003 * T); return; } // v10.1 chattering teeth
  if (m === "sleep" && !(talk && openK > 0)) { const br = 0.5 + 0.5 * Math.sin(tsec * 2.4 + seed); c.fillStyle = dark; c.lineWidth = 0.009 * T; c.beginPath(); c.ellipse(mx, my + 0.01 * T, 0.011 * T + br * 0.004 * T, 0.008 * T + br * 0.006 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); return; }
  if (m === "drowsy" && !(talk && openK > 0)) { c.lineWidth = 0.011 * T; c.beginPath(); c.moveTo(mx - 0.03 * T, my + 0.01 * T); c.quadraticCurveTo(mx, my + 0.004 * T, mx + 0.03 * T, my + 0.012 * T); c.stroke(); return; }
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
  else if (m === "beam") { const wd = 0.062 * T, ht = 0.05 * T; const d = () => { c.beginPath(); c.moveTo(mx - wd, my - 0.012 * T); c.quadraticCurveTo(mx, my + 0.002 * T, mx + wd, my - 0.012 * T); c.quadraticCurveTo(mx + wd * 0.86, my + ht, mx, my + ht); c.quadraticCurveTo(mx - wd * 0.86, my + ht, mx - wd, my - 0.012 * T); c.closePath(); };
    d(); c.fillStyle = dark; c.fill(); c.save(); d(); c.clip(); c.fillStyle = "#ffffff"; c.fillRect(mx - wd, my - 0.03 * T, wd * 2, 0.034 * T); c.fillStyle = tongue; c.beginPath(); c.ellipse(mx, my + ht * 0.95, wd * 0.5, ht * 0.35, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.strokeStyle = K; c.lineWidth = 0.011 * T; d(); c.stroke(); c.lineWidth = 0.007 * T; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mx + s * 0.066 * T, my - 0.02 * T); c.quadraticCurveTo(mx + s * 0.078 * T, my - 0.008 * T, mx + s * 0.071 * T, my + 0.006 * T); c.stroke(); } }
  else if (m === "shock") { c.fillStyle = dark; c.lineWidth = 0.011 * T; c.ellipse(mx, my + 0.01 * T, 0.026 * T, 0.038 * T, 0, 0, Math.PI * 2); c.fill(); c.save(); c.clip(); c.fillStyle = tongue; c.beginPath(); c.ellipse(mx, my + 0.045 * T, 0.02 * T, 0.016 * T, 0, 0, Math.PI * 2); c.fill(); c.restore(); c.beginPath(); c.ellipse(mx, my + 0.01 * T, 0.026 * T, 0.038 * T, 0, 0, Math.PI * 2); c.stroke(); }
  else if (m === "deadpan") { c.moveTo(mx - 0.03 * T, my + 0.006 * T); c.lineTo(mx + 0.03 * T, my + 0.006 * T); c.stroke(); }
  else if (m === "worry" || m === "sad") { const wob = nerv ? Math.sin(p.t * 1.9) * 0.004 * T : 0; c.moveTo(mx - 0.034 * T, my + 0.018 * T); c.quadraticCurveTo(mx - 0.012 * T, my - 0.004 * T + wob, mx, my + 0.008 * T); c.quadraticCurveTo(mx + 0.014 * T, my + 0.018 * T - wob, mx + 0.034 * T, my + (m === "sad" ? 0.018 : 0.004) * T); c.stroke(); }
  else if (m === "gulp") { c.fillStyle = dark; c.lineWidth = 0.009 * T; c.ellipse(mx + Math.sin(p.t * 0.9) * 0.003 * T, my + 0.008 * T, 0.012 * T, 0.016 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
  else if (m === "angry") teethBar(0.045 * T, 0.03 * T, -0.007 * T);
  else if (m === "smirk") { c.moveTo(mx - 0.04 * T, my + 0.008 * T); c.quadraticCurveTo(mx + 0.01 * T, my + 0.02 * T, mx + 0.045 * T, my - 0.014 * T); c.stroke(); c.lineWidth = 0.008 * T; c.beginPath(); c.moveTo(mx + 0.04 * T, my - 0.022 * T); c.lineTo(mx + 0.05 * T, my - 0.006 * T); c.stroke(); }
  else if (m === "pout") { c.fillStyle = dark; c.lineWidth = 0.01 * T; c.beginPath(); c.ellipse(mx, my + 0.012 * T, 0.017 * T, 0.013 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.lineWidth = 0.006 * T; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mx + s * 0.024 * T, my + 0.004 * T); c.quadraticCurveTo(mx + s * 0.03 * T, my + 0.012 * T, mx + s * 0.026 * T, my + 0.022 * T); c.stroke(); } }
  else if (m === "focus") { c.moveTo(mx - 0.032 * T, my + 0.004 * T); c.lineTo(mx + 0.03 * T, my + 0.004 * T); c.stroke(); c.fillStyle = tongue; c.lineWidth = 0.008 * T; c.beginPath(); c.ellipse(mx + 0.024 * T, my + 0.018 * T, 0.014 * T, 0.017 * T, 0.3, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(mx + 0.024 * T, my + 0.01 * T); c.lineTo(mx + 0.027 * T, my + 0.022 * T); c.stroke(); c.beginPath(); c.moveTo(mx - 0.032 * T, my + 0.004 * T); c.lineTo(mx + 0.012 * T, my + 0.004 * T); c.stroke(); }
}

/* ---------------- v7 eyewear ---------------- */
function drawGlasses(c: CanvasRenderingContext2D, kind: Exclude<Glasses, boolean>, fxh: number, hx: number, eyY: number, ex: number, a: number, T: number, color?: string) {
  const lw0 = kind === "thick" ? 0.096 : kind === "aviator" ? 0.094 : 0.088, lh0 = kind === "thick" ? 0.07 : kind === "aviator" ? 0.072 : kind === "shades" ? 0.06 : 0.058;
  const W = lw0 * T, H = lh0 * T, r = (kind === "thick" ? 0.026 : kind === "shades" ? 0.02 : 0.012) * T;
  const lw = (kind === "thick" ? 0.017 : kind === "wire" ? 0.0055 : kind === "aviator" ? 0.0065 : 0.0095) * T;
  const frame = color ?? (kind === "wire" ? "#3f4452" : kind === "aviator" ? "#b8922e" : K);
  const tint = kind === "shades" ? "#151722" : kind === "aviator" ? "rgba(70,55,40,.6)" : "rgba(190,225,255,.22)";
  c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = frame;
  c.lineWidth = Math.max(lw * 0.7, 0.005 * T); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(fxh + s * (ex + W / 2), eyY - H * 0.25); c.lineTo(hx + s * a * 0.985, eyY - H * 0.36); c.stroke(); }
  for (const s of [-1, 1]) { const x = fxh + s * ex; c.beginPath();
    if (kind === "aviator") { const xi = x - s * W / 2, xo = x + s * W / 2; c.moveTo(xi, eyY - H * 0.42); c.lineTo(xo, eyY - H * 0.46); c.quadraticCurveTo(xo + s * W * 0.04, eyY + H * 0.2, x + s * W * 0.1, eyY + H * 0.52); c.quadraticCurveTo(xi - s * W * 0.02, eyY + H * 0.5, xi, eyY - H * 0.42); c.closePath(); }
    else c.roundRect(x - W / 2, eyY - H / 2, W, H, r);
    c.fillStyle = tint; c.fill(); c.lineWidth = lw; c.stroke();
    if (kind === "shades" || kind === "aviator") { c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(x - W * 0.25, eyY - H * 0.1); c.lineTo(x - W * 0.05, eyY - H * 0.3); c.stroke(); c.strokeStyle = frame; } }
  c.lineWidth = lw; c.beginPath(); c.moveTo(fxh - ex + W / 2, eyY - H * 0.15); c.quadraticCurveTo(fxh, eyY - H * 0.42, fxh + ex - W / 2, eyY - H * 0.15); c.stroke();
  if (kind === "aviator") { c.beginPath(); c.moveTo(fxh - ex + W * 0.3, eyY - H * 0.44); c.lineTo(fxh + ex - W * 0.3, eyY - H * 0.44); c.stroke(); }
  c.restore();
}

/* ---------------- v7 beards (stubble / short / full / goatee) ---------------- */
function drawBeard(c: CanvasRenderingContext2D, look: Look, hx: number, hy: number, a: number, b: number, T: number) {
  const st = look.beardStyle ?? "short", col = look.beard!, full = st === "full";
  if (st === "goatee") { c.fillStyle = col; c.strokeStyle = K; c.lineWidth = 0.006 * T; c.beginPath(); c.ellipse(hx, hy + 0.123 * T, 0.042 * T, 0.024 * T, 0, 0, Math.PI * 2); c.fill(); c.stroke(); return; }
  const cheekY = full ? 0.035 : 0.06, inner = (g: CanvasRenderingContext2D) => { g.quadraticCurveTo(hx + a * (full ? 0.7 : 0.78), hy + cheekY * T, hx + 0.075 * T, hy + 0.09 * T); g.quadraticCurveTo(hx, hy + 0.135 * T, hx - 0.075 * T, hy + 0.09 * T); g.quadraticCurveTo(hx - a * (full ? 0.7 : 0.78), hy + cheekY * T, hx - a * 0.998, hy + 0.009 * T); };
  const region = () => { c.beginPath(); c.ellipse(hx, hy + (full ? 0.012 * T : 0), a * (full ? 1.03 : 1.0), b * (full ? 1.1 : 1.0), 0, Math.PI - 0.06, 0.06, true); inner(c); c.closePath(); };
  c.save();
  if (st === "stubble") { c.beginPath(); c.ellipse(hx, hy, a, b, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = col;
    c.globalAlpha = 0.2; c.beginPath(); c.ellipse(hx, hy + 0.056 * T, 0.064 * T, 0.017 * T, 0, 0, Math.PI * 2); c.fill(); region(); c.fill();
    c.beginPath(); c.ellipse(hx, hy + 0.056 * T, 0.064 * T, 0.017 * T, 0, 0, Math.PI * 2); region(); c.clip(); c.globalAlpha = 0.42;
    for (let k = 0; k < 260; k++) { const x = hx - a + 2 * a * hh(k * 1.7 + 3), y = hy + 0.03 * T + b * 0.85 * hh(k * 2.3 + 9); c.beginPath(); c.arc(x, y, 0.0017 * T, 0, Math.PI * 2); c.fill(); } c.restore(); return; }
  region(); c.fillStyle = col; c.fill();
  c.fillStyle = "rgba(0,0,0,.18)"; for (let k = 0; k < 40; k++) { const x = hx - a + 2 * a * hh(k * 1.9 + 5), y = hy + 0.02 * T + b * 1.1 * hh(k * 2.9 + 1); c.beginPath(); c.arc(x, y, 0.004 * T, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = K; c.lineWidth = 0.0135 * T; c.beginPath(); c.ellipse(hx, hy + (full ? 0.012 * T : 0), a * (full ? 1.03 : 1.0), b * (full ? 1.1 : 1.0), 0, Math.PI - 0.06, 0.06, true); c.stroke();
  c.lineWidth = 0.006 * T; c.beginPath(); c.moveTo(hx + a * 0.998, hy + 0.009 * T); inner(c); c.stroke();
  c.restore();
}

/* ---------------- v8 headlamp: band across the forehead + lamp housing with a glowing lens ---------------- */
function drawHeadlamp(c: CanvasRenderingContext2D, band: string, hx: number, hy: number, a: number, b: number, T: number, OL: number) {
  c.save(); c.beginPath(); c.ellipse(hx, hy, a * 1.03, b * 1.04, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = band; c.fillRect(hx - a * 1.1, hy - 0.122 * T, a * 2.2, 0.034 * T); c.restore();
  c.strokeStyle = K; c.lineWidth = OL * 0.55; for (const yy of [-0.122, -0.088]) { c.beginPath(); c.moveTo(hx - a * 0.99, hy + yy * T + 0.012 * T); c.quadraticCurveTo(hx, hy + yy * T - 0.008 * T, hx + a * 0.99, hy + yy * T + 0.012 * T); c.stroke(); }
  const g = c.createRadialGradient(hx, hy - 0.108 * T, 0, hx, hy - 0.108 * T, 0.11 * T); g.addColorStop(0, "rgba(255,244,190,.85)"); g.addColorStop(1, "rgba(255,244,190,0)"); c.fillStyle = g; c.fillRect(hx - 0.11 * T, hy - 0.22 * T, 0.22 * T, 0.22 * T);
  c.fillStyle = "#3a3d4a"; c.lineWidth = OL * 0.6; c.beginPath(); c.roundRect(hx - 0.036 * T, hy - 0.134 * T, 0.072 * T, 0.054 * T, 0.012 * T); c.fill(); c.stroke();
  c.fillStyle = "#fff6c0"; c.beginPath(); c.arc(hx, hy - 0.107 * T, 0.019 * T, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(hx - 0.006 * T, hy - 0.112 * T, 0.006 * T, 0, Math.PI * 2); c.fill();
}

/* =========================== v10 living kinematic rig (motion.ts) ===========================
   Pure function of (pose, time): alive baseline (breathing, weight-shift sway, knee flex), action drivers (talk / work / slam / pull /
   walk ...), and 3.5-frame follow-through lag for head, hair and hats. Only used when the puppet style is "v10". Lengths are fractions
   of the drawn character height T (world values from the spec are divided by WU_T = 3.37, the PERSON_H character height). */
const WU_T = 1 / 3.37;
type Rig10 = { hipX: number; hipDrop: number; bob: number; ub: number; headRot: number; headDY: number; hairTilt: number; sx: number; sy: number; bSy: number;
  armR?: P2; armL?: P2; osc: number; gait?: { phi: number; hip: number; knee: number; arm: number; elbow: number }; wide: boolean; mouth: number; armPrefBack: boolean };
const actU = (p: Pose) => Math.min(1, Math.max(0, (p.actT ?? 0) / (p.actDur ?? 1)));
// slam / throw hand arc in IK units ([x from body centre, y from feet] in billboard-height units, like Pose.armR); before squash
export function slamHandIK(u: number, hand: 1 | -1 = 1): P2 {
  const s = anticipationStrike(u), x = Math.min(1, Math.max(0, u)); let th: number;
  // backswing low behind the body (never across the face while slow), then one fast overhead arc down onto the target
  if (x <= 0.22) th = lerpN(150, 262, easeOutCubic(x / 0.22)); else if (x <= 0.36) th = lerpN(262, 500, Math.pow((x - 0.22) / 0.14, 4)); else th = 500 + (s.deg - 16) * 1.6;
  const R = 0.235, shx = 0.075, shy = 0.588, a = th * DEG;
  return [shx + R * Math.sin(a) - (hand < 0 ? 0.035 : 0), shy + R * Math.cos(a) - (hand < 0 ? 0.02 : 0)];
}
// where the drawn slam hand (and a held prop) actually is, after the volume-preserving squash about the feet
export function slamPropIK(u: number): P2 { const s = anticipationStrike(u), [x, y] = slamHandIK(u); return [x * s.scaleX, (y - 0.017) * s.scaleY + 0.017]; }
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
function rigCore(p: Pose, t: number, seed: number): Rig10 {
  const act = p.action ?? (p.talking ? "talk" : "idle"), k = p.actK ?? 1, upright = !p.stance || p.stance === "stand" || p.stance === "wide";
  const r: Rig10 = { hipX: 0, hipDrop: 0, bob: 0, ub: 0, headRot: 0, headDY: 0, hairTilt: 0, sx: 1, sy: 1, bSy: breathSy(t), osc: 0, wide: false, mouth: 1, armPrefBack: false };
  let knee = kneeFlexDeg(t), torso = upright ? swayTorsoDeg(t) : 0;
  if (upright) r.hipX = swayHipX(t) * WU_T;
  if (act === "talk" || p.talking) { // syllable mouth envelope + stressed-beat nod impulses + alternating bent-elbow gestures every 1.5 s
    r.mouth = 0.55 + 0.45 * Math.abs(Math.sin(Math.PI * 4.2 * t + seed));
    const beat = 0.62, kb = Math.floor(t / beat); let nod = 0;
    for (let j = kb - 1; j <= kb; j++) if (j >= 0 && hash(j * 3.7 + seed) > 0.35) nod += nodImpulse(t - j * beat);
    r.headDY += nod * 0.0022; r.headRot += nod * 0.25 * DEG;
    const g = p.gesture ?? 1, slot = Math.floor(t / 1.5), fr = t / 1.5 - slot, env = Math.pow(Math.sin(Math.PI * fr), 2) * g, up = slot % 2 === 0;
    const lift = (on: boolean): P2 => on ? [0.06 + 0.1 * env, 0.2 - 0.1 * env] : [0.035, 0.235];
    r.armR = lift(up); r.armL = lift(!up);
  }
  if (act === "weld" || act === "saw" || act === "hammer" || act === "work") {
    const osc = workOsc(act, t) * k, oscLag = workOsc(act, t - 0.1) * k, amp = act === "weld" ? 4 : act === "work" ? 9 : 18;
    torso += 11 * k - 0.25 * osc; knee = lerpN(knee, 14, k); r.osc = osc * DEG; r.headDY += 0.006 * (oscLag / amp) * k;
    if (act !== "weld") r.armR = [0.2 + 0.03 * Math.sin(osc * DEG), 0.12 - 0.05 * (osc / amp)];
  }
  if (act === "slam" || act === "throw") {
    const s = anticipationStrike(actU(p)); torso += s.deg * k; r.sy = lerpN(1, s.scaleY, k); r.sx = lerpN(1, s.scaleX, k); knee = lerpN(knee, 10 + Math.max(0, s.deg) * 0.6, k);
  }
  if (act === "pull" || act === "push") {
    const L = (act === "pull" ? -15 : 15) * k, ds = t - (p.actStop ?? 1e9);
    torso += ds < 0 ? L : L * (0.45 + 0.55 * springOver(ds)); knee = lerpN(knee, 18, k); r.wide = true;
    r.armR = r.armR ?? [0.24, 0.1]; r.armL = r.armL ?? [0.2, 0.13];
  }
  if (act === "shiver") { // v10.1: cold tremble, head sunk into the shoulders, self-hug (hands cross over the chest), knees pinched
    const j = shiverJit(t, seed) * k; torso += 1.5 * j; r.hipX += 0.0022 * j; r.headDY += 0.014 * k; r.headRot += 1.1 * DEG * Math.sin(2 * Math.PI * 10.3 * t + seed) * k; knee = lerpN(knee, 12, k);
    const q = 0.006 * Math.sin(2 * Math.PI * 9.1 * t + seed); r.armR = [-0.13, 0.115 + q]; r.armL = [0.135, 0.15 - q];
  }
  if ((act === "walk" || act === "run" || act === "drag") && upright) {
    const G = GAIT[act], phi = p.walk ?? 2 * Math.PI * G.f * t;
    r.gait = { phi, hip: G.hip, knee: G.knee, arm: G.arm, elbow: G.elbow }; torso = G.lean + torso * 0.3; knee = 0;
    r.bob = G.bob * WU_T * (p.walk !== undefined ? Math.abs(Math.sin(phi / 2)) : Math.abs(Math.sin(Math.PI * G.f * t))); r.hipX = 0; r.armPrefBack = true;
  }
  r.hipDrop = upright && !r.gait ? 0.373 - 0.376 * Math.cos((knee * DEG) / 2) : 0;
  r.ub = torso * DEG;
  return r;
}
function rigV10(p: Pose, t: number, seed: number): Rig10 {
  const r = rigCore(p, t, seed), d = rigCore(p, t - LAG, seed), lagTorso = d.ub - r.ub;
  r.headRot += 0.65 * lagTorso; r.hairTilt = 1.4 * lagTorso;
  const act = p.action;
  if (act === "slam" || act === "throw") { const ti = (p.actT ?? 0) - STRIKE_IMPACT_U * (p.actDur ?? 1); r.hairTilt += springOver(ti, { amp: 0.16 }); r.headRot += springOver(ti, { amp: 0.05 }); }
  if ((act === "pull" || act === "push") && p.actStop !== undefined) r.hairTilt += springOver(t - p.actStop, { amp: act === "pull" ? -0.12 : 0.12 });
  if (act === "walk" || act === "run" || act === "drag") r.hairTilt += -0.05 * Math.sin((r.gait?.phi ?? 0) * 2) * (act === "run" ? 1.6 : 1);
  return r;
}
