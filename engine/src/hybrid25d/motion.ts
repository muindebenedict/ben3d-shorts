// 30 fps motion discipline: pose-to-pose holds (flat tangents), snappy 4-8 frame transitions, deterministic blinks,
// walk 24f/stride, run 14f/stride, anticipation, volume-preserving squash, damped follow-through. All pure functions of t.
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const easeInOutCubic = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeOutBack = (x: number, s = 1.6) => { const t = clamp01(x) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const F = (frames: number) => frames / 30;
export const frac = (x: number) => x - Math.floor(x);
// damped spring step response: 0 -> 1 with at most ~1-2 visible overshoots
export const springStep = (t: number, freq = 4.2, damp = 0.42) => (t <= 0 ? 0 : 1 - Math.exp(-damp * freq * 2 * Math.PI * t) * Math.cos(freq * 2 * Math.PI * Math.sqrt(1 - damp * damp) * t));
// follow-through: response of a damped spring to the velocity of a driver x(t) (convolution, deterministic)
export const follow = (x: (t: number) => number, t: number, freq = 3.2, damp = 0.35, win = 0.9) => {
  let acc = 0; const dt = 1 / 60, w = 2 * Math.PI * freq;
  for (let s = 0; s < win; s += dt) { const v = (x(t - s) - x(t - s - dt)) / dt; acc += v * Math.exp(-damp * w * s) * Math.sin(w * Math.sqrt(1 - damp * damp) * s) * dt; }
  return acc;
};
// deterministic natural blinks: every 2.8-4.6 s, 4-5 frames (closing fast, opening slower). Returns lid closure 0..1
export const blinkAt = (t: number, seed: number) => {
  let t0 = 0.6 + hash(seed) * 1.5, k = 0;
  while (t0 < t - 0.2 && k < 2000) { t0 += 2.8 + 1.8 * hash(seed * 7.3 + k); k++; }
  const d = (k % 3 === 2 ? 5 : 4) / 30, u = (t - t0) / d;
  if (u < 0 || u > 1) return 0;
  return u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
};
// locomotion phase: walk 24 frames per stride (2 steps), run 14 frames per stride
export const STRIDE_F = { walk: 24, run: 14 } as const;
export const gaitPhase = (t: number, mode: "walk" | "run") => (t * 30 / STRIDE_F[mode]) * Math.PI * 2;
// jump timeline (seconds from the jump start): anticipation crouch, takeoff stretch, air, landing squash, settle
export type JumpSpec = { crouch: number; air: number; height: number };
export const jumpState = (u: number, J: JumpSpec) => {
  const c = J.crouch, a = J.air;
  if (u < 0) return { y: 0, sy: 1, crouch: 0, phase: "pre" as const };
  if (u < c) { const k = easeInOutCubic(u / c); return { y: 0, sy: 1 - 0.1 * k, crouch: k, phase: "crouch" as const }; }
  if (u < c + a) { const v = (u - c) / a, y = 4 * J.height * v * (1 - v); const st = v < 0.25 ? 1.07 - 0.07 * (v / 0.25) : v > 0.8 ? 1 + 0.04 * ((v - 0.8) / 0.2) : 1;
    return { y, sy: st, crouch: v < 0.12 ? 1 - v / 0.12 : 0, phase: "air" as const, v }; }
  const l = u - c - a, sq = 0.9 + 0.1 * springStep(l, 3.4, 0.5);
  return { y: 0, sy: sq, crouch: Math.max(0, 1 - sq) * 6 * Math.exp(-l * 6), phase: "land" as const, l };
};
// keyed pose-to-pose: hold each key, switch with an eased transition of `tr` seconds (flat tangents both ends)
export type Keyed<T> = { t: number; v: T; tr?: number }[];
export const keyedIndex = <T,>(keys: Keyed<T>, t: number) => { let i = 0; for (let j = 0; j < keys.length; j++) if (t >= keys[j].t) i = j; return i; };
/** key-to-key interpolation (each segment eased between its two keys): the travel keys of glider_ramp `run` and the `measure` overlay */
export const keyedSeg = (ks: { t: number; v: number }[] | undefined, t: number, d = 0) => { if (!ks?.length) return d; let v = ks[0].v; for (let i = 0; i < ks.length - 1; i++) if (t >= ks[i].t) v = lerp(ks[i].v, ks[i + 1].v, smooth((t - ks[i].t) / Math.max(1e-3, ks[i + 1].t - ks[i].t))); return v; };
export const keyedNum = (keys: Keyed<number>, t: number, trDefault = F(6)) => {
  if (!keys.length) return 0; const i = keyedIndex(keys, t), k = keys[i];
  if (i === 0 && t < k.t) return k.v;
  const tr = k.tr ?? trDefault, prev = i > 0 ? keys[i - 1].v : k.v;
  return lerp(prev, k.v, easeInOutCubic((t - k.t) / Math.max(1e-3, tr)));
};
// quadratic bezier arc between two 2D points with the control point bowed outward (curved gesture arcs)
export const arc2 = (a: [number, number], b: [number, number], u: number, bow = 0.25, ease: (x: number) => number = easeInOutCubic): [number, number] => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * bow, cy = my + dx * bow, s = ease(u), i = 1 - s;
  return [i * i * a[0] + 2 * i * s * cx + s * s * b[0], i * i * a[1] + 2 * i * s * cy + s * s * b[1]];
};

export const easeInCubic = (x: number) => { const t = clamp01(x); return t * t * t; };
export type EaseName = "inout" | "out" | "in" | "linear";
export const easeBy = (e: EaseName | undefined, x: number) => (e === "out" ? easeOutCubic(x) : e === "in" ? easeInCubic(x) : e === "linear" ? clamp01(x) : easeInOutCubic(x));
// periodic keyed curve (flat tangents at every key, cosine blend): keys [q, v] with q in [0,1), wraps around
export const cyc = (keys: [number, number][], q: number) => {
  const x = frac(q); let i = keys.length - 1; for (let j = 0; j < keys.length; j++) if (x >= keys[j][0]) i = j;
  const a = keys[i], b = keys[(i + 1) % keys.length], span = (b[0] <= a[0] ? b[0] + 1 : b[0]) - a[0], u = (x - a[0]) / span;
  return lerp(a[1], b[1], 0.5 - 0.5 * Math.cos(Math.PI * clamp01(u)));
};
// hip height curve per STEP (q = 0 at every heel contact), figure-height units, up = +. Walk: contact -> down (lowest,
// front knee absorbs) -> passing -> up (highest, back heel peels off) = 4 % peak-to-peak. Run: contact/down low, push-off up.
export const BOB = {
  walk: [[0, -0.016], [0.2, -0.04], [0.5, -0.012], [0.76, 0]] as [number, number][],
  run: [[0, -0.022], [0.16, -0.045], [0.4, -0.012], [0.7, -0.006]] as [number, number][],
};
// damped "settle" impulse (1-2 visible bounces): 0 at s = 0, peaks ~+1 early, rings down. For hair / ribbons / scarf /
// drawstrings after a stop or a landing (overlapping action).
export const settle = (s: number, freq = 2.6, damp = 0.32) => (s <= 0 ? 0 : Math.exp(-damp * freq * 2 * Math.PI * s) * Math.sin(freq * 2 * Math.PI * Math.sqrt(1 - damp * damp) * s) * 1.25);

// ---------- v2 timing + principles (rules/HYBRID-25D-V2-AUDIT.md) ----------
// stepped character time: characters on `step`s (1 = ones, 2 = twos, 3 = threes) while the camera stays on ones.
// The Stage feeds actors stepTime(t) and the camera t, so held drawings sit inside a smoothly moving camera.
export const stepTime = (t: number, step = 1, fps = 30) => (step <= 1 ? t : (Math.floor((t * fps) / step) * step) / fps);
// anticipation -> action -> overshoot -> settle on one 0..1 curve: dips to -back over the first `split`, then runs to 1 + over
export const anticipate = (x: number, back = 0.12, split = 0.3, over = 0.06) => {
  const u = clamp01(x); if (u < split) return -back * Math.sin((Math.PI / 2) * (u / split));
  const v = (u - split) / (1 - split); return lerp(-back, 1, easeOutBack(v, 1.0 + over * 14));
};
// overshoot ease: lands `over` past the target and settles back (easeOutBack with a chosen peak)
export const overshoot = (x: number, over = 0.08) => easeOutBack(x, 1.0 + over * 14);
// ease presets measured on the reference action: snap (strike / punch-in), heavy (big body), floaty (hair, cloth, bubbles)
export const EASES = {
  snap: (x: number) => 1 - Math.pow(1 - clamp01(x), 5),
  heavy: (x: number) => { const t = clamp01(x); return t < 0.6 ? 0.35 * Math.pow(t / 0.6, 2) : 0.35 + 0.65 * easeOutCubic((t - 0.6) / 0.4); },
  floaty: (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x)),
  settle: (x: number) => overshoot(x, 0.05),
} as const;
// volume-preserving squash & stretch from a vertical speed (m/s) and an impact flag: stretch along travel, squash on contact
export const squashStretch = (vy: number, impact = 0, maxStretch = 0.12, maxSquash = 0.18) => {
  const st = Math.min(maxStretch, Math.abs(vy) * 0.025), sq = Math.min(maxSquash, impact * maxSquash);
  const sy = (1 + st) * (1 - sq); return { sy, sx: 1 / Math.sqrt(sy) };
};
// arcs: a point thrown along a ballistic arc (pure) for gestures, props and FX: p0 -> p1 with apex height h
export const arcPath = (p0: [number, number, number], p1: [number, number, number], h: number, u: number): [number, number, number] => {
  const t = clamp01(u); return [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t) + 4 * h * t * (1 - t), lerp(p0[2], p1[2], t)];
};
// idle breathing, quantized to `levels` steps so a held character redraws only a few times per second (not every frame)
export const breathe = (t: number, seed = 1, amp = 0.007, rate = 0.27, levels = 6) => {
  const raw = Math.sin(2 * Math.PI * rate * t + hash(seed) * 6.28); return (Math.round(((raw + 1) / 2) * levels) / levels * 2 - 1) * amp;
};
