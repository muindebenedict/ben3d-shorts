// v10 deterministic motion module: easing, springs, 12-principles action curves, impact shake, turbulent particles.
// Pure functions of time (seconds, calibrated for 30 fps): the same frame always gives the same pose, so Remotion's parallel
// renders and partial re-renders stay identical. Used by puppet.ts (v10 living rig), kit.tsx (Person `action`), extra.tsx / extra2.tsx (ImpactCam, TurbulentFX).
// RULE: never move a camera or a prop with raw linear `t`; use easeOutCubic / easeInOutCubic / springOver / anticipationStrike.

export const FPS = 30;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const DEG = Math.PI / 180;

/* ------------------------------ easing ------------------------------ */
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOutCubic = (t: number) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeInQuart = (t: number) => Math.pow(clamp01(t), 4);
// eased progress of t through [a, b]
export const ease = (t: number, a: number, b: number, fn: (x: number) => number = easeInOutCubic) => fn((t - a) / (b - a));

/* ------------------------------ springs ------------------------------ */
// damped overshoot + settle after an event dt seconds ago (dt < 0 -> 0): poses, head nods, levers, doors, hats
export type SpringOpts = { amp?: number; decay?: number; freq?: number };
export const springOver = (dt: number, { amp = 1, decay = 8, freq = 22 }: SpringOpts = {}) => (dt < 0 ? 0 : amp * Math.exp(-decay * dt) * Math.cos(freq * dt));
// value that eases from a to b over [t0, t0 + dur] and then rings around b with a damped spring (overshoot `over` x the travel)
export const springTo = (t: number, t0: number, dur: number, a: number, b: number, over = 0.12, o: SpringOpts = {}) => {
  if (t <= t0) return a; const k = (t - t0) / dur; if (k < 1) return lerp(a, b, easeOutCubic(k));
  return b + (b - a) * over * Math.sin(-(o.freq ?? 22) * (t - t0 - dur)) * Math.exp(-(o.decay ?? 8) * (t - t0 - dur));
};

/* ------------------------------ anticipation -> strike -> squash -> follow-through ------------------------------ */
export type Strike = { deg: number; scaleY: number; scaleX: number; phase: "anticipation" | "strike" | "impact" | "follow"; p: number };
// u in [0, 1] (normalised action time). deg = body/limb swing angle (negative = wind-up backward), scale = volume-preserving squash
export const anticipationStrike = (u: number, { windup = -14, strike = 16, squash = 0.86 }: { windup?: number; strike?: number; squash?: number } = {}): Strike => {
  const x = clamp01(u);
  if (x <= 0.22) { const p = x / 0.22, e = easeOutCubic(p), sy = lerp(1, 0.93, e); return { deg: lerp(0, windup, e), scaleY: sy, scaleX: 1 / Math.sqrt(sy), phase: "anticipation", p }; }
  if (x <= 0.36) { const p = (x - 0.22) / 0.14, sy = lerp(0.93, 1.04, p); return { deg: lerp(windup, strike, Math.pow(p, 4)), scaleY: sy, scaleX: 1 / Math.sqrt(sy), phase: "strike", p }; }
  if (x <= 0.48) { const p = (x - 0.36) / 0.12, sy = lerp(squash, 1.0, p); return { deg: strike, scaleY: sy, scaleX: 1 / Math.sqrt(sy), phase: "impact", p }; }
  const d = x - 0.48; return { deg: strike + 7 * Math.exp(-8 * d) * Math.cos(24 * d), scaleY: 1, scaleX: 1, phase: "follow", p: d / 0.52 };
};
export const STRIKE_IMPACT_U = 0.36; // u at the impact frame (squash starts): put the camera shake / dust / SFX here

/* ------------------------------ camera shake ------------------------------ */
// damped impact shake dt seconds after a hit (crashes, slams, explosions); zero outside [0, duration]
export const cameraShake = (dt: number, { amp = 0.045, duration = 0.28 }: { amp?: number; duration?: number } = {}) => {
  if (dt < 0 || dt > duration) return { x: 0, y: 0 };
  const e = amp * Math.exp(-9 * dt); return { x: e * Math.sin(38 * dt), y: e * Math.sin(38 * dt * 1.27 + 1.1) * 0.8 };
};
// summed shake of several impacts [time, amp]
export const shakeAt = (t: number, impacts: [number, number][], duration = 0.28) => impacts.reduce((s, [ti, a]) => { const k = cameraShake(t - ti, { amp: a, duration }); return { x: s.x + k.x, y: s.y + k.y }; }, { x: 0, y: 0 });

/* ------------------------------ turbulent particles ------------------------------ */
export type Particle = { x: number; y: number; z: number; scale: number; opacity: number; age: number; i: number };
export type ParticleOpts = { riseSpeed?: number; spread?: number; maxLife?: number; gravity?: number; rate?: number };
const h1 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// deterministic emitter at the origin: particle i is born every maxLife/count seconds (looping); position from radial drag,
// curl drift and rise (negative gravity = sparks that arc and fall). Positions in local units; add the emitter position yourself.
export const turbulentParticles = (t: number, seed: number, count: number, { riseSpeed = 1.2, spread = 1, maxLife = 1.4, gravity = 0 }: ParticleOpts = {}): Particle[] => {
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const r = (k: number) => h1(seed * 13.7 + i * 7.31 + k * 1.93);
    const life = maxLife * (0.7 + 0.3 * r(1)), born = (i / count) * maxLife + r(2) * 0.05, age = ((t - born) % life + life) % life;
    const ang = r(3) * Math.PI * 2, el = r(4) * 2 - 1, v = spread * (0.6 + 0.8 * r(5)), phase = r(6) * Math.PI * 2;
    const drag = (1 - Math.exp(-3.2 * age)) / 3.2; // integral of exp(-3.2 age): radial velocity decays
    const curl = 0.18 * Math.sin(4.5 * age + phase);
    const x = Math.cos(ang) * v * drag + curl, z = Math.sin(ang) * v * drag + 0.18 * Math.cos(4.5 * age + phase * 1.3);
    const y = el * v * drag * 0.5 + riseSpeed * age - 0.5 * gravity * age * age;
    out.push({ x, y, z, scale: 0.45 + 1.45 * (age / life), opacity: Math.pow(1 - age / life, 1.6), age, i });
  }
  return out;
};

/* ------------------------------ v10 character rig ------------------------------ */
export type Action = "idle" | "talk" | "weld" | "saw" | "hammer" | "work" | "slam" | "throw" | "pull" | "push" | "walk" | "run" | /* v10.1 winter */ "drag" | "shiver";
export const ACTIONS: Action[] = ["idle", "talk", "weld", "saw", "hammer", "work", "slam", "throw", "pull", "push", "walk", "run", "drag", "shiver"];
// alive baseline (every v10 character, every frame)
export const breathSy = (t: number) => 1 + 0.016 * Math.sin(2.4 * t);
export const swayHipX = (t: number) => 0.035 * Math.sin(1.1 * t);            // world units at PERSON_H 3.75
export const swayTorsoDeg = (t: number) => 2.2 * Math.sin(1.1 * t - 0.4);
export const kneeFlexDeg = (t: number) => 4 + 2 * Math.sin(2.2 * t);
export const LAG = 0.117; // 3.5 frames follow-through lag of head / hair / hats
// stressed-beat head-nod impulse (deg) dt seconds after a stressed syllable
export const nodImpulse = (dt: number) => (dt < 0 ? 0 : 5.5 * Math.exp(-11 * dt) * Math.cos(18 * dt));
// work-stroke shoulder oscillation (deg): weld = 5.5 Hz micro-recoil +-4, saw / hammer = 2.2 Hz +-18 stroke, work = 1.6 Hz +-9
export const workOsc = (a: Action, t: number) => a === "weld" ? 4 * Math.sin(2 * Math.PI * 5.5 * t) : a === "saw" ? 18 * Math.sin(2 * Math.PI * 2.2 * t) : a === "hammer" ? 18 * (Math.pow(Math.abs(Math.sin(Math.PI * 2.2 * t)), 0.6) * 2 - 1) : a === "work" ? 9 * Math.sin(2 * Math.PI * 1.6 * t) : 0;
export const GAIT = { walk: { f: 2.1, bob: 0.06, lean: 5, hip: 24, knee: 48, arm: 20, elbow: 25 }, run: { f: 3.4, bob: 0.13, lean: 14, hip: 42, knee: 85, arm: 38, elbow: 75 },
  /* v10.1: heavy-load haul (sled, mattress, rope over the shoulder): slow cadence, deep forward lean, short dug-in strides (hands usually on the rope via armR / armL) */
  drag: { f: 1.35, bob: 0.045, lean: 24, hip: 30, knee: 46, arm: 10, elbow: 40 } };
/* v10.1 shiver: whole-body cold tremble (8.5 + 13.7 Hz mix), hunched head, self-hug arms, chattering teeth */
export const shiverJit = (t: number, seed = 0) => Math.sin(2 * Math.PI * 8.5 * t + seed) + 0.6 * Math.sin(2 * Math.PI * 13.7 * t + seed * 1.7);
